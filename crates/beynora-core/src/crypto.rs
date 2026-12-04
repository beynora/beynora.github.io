// crates/beynora-core/src/crypto.rs
// Sovereign Deterministic Cryptographic Oracle: RFC 8785 (JCS UTF-16) & SHA-256
// Bit-for-bit parity with client WebCrypto & pure-JS fallback in RAM (GOLD-734)

use sha2::{Digest, Sha256};

fn cmp_utf16(a: &str, b: &str) -> std::cmp::Ordering {
    a.encode_utf16().cmp(b.encode_utf16())
}

/// Canonicaliza un valor `serde_json::Value` conforme a RFC 8785 (JSON Canonicalization Scheme - JCS).
/// Garantiza:
/// 1. Claves de objetos ordenadas lexicográficamente por sus unidades de código UTF-16.
/// 2. Cero espacios en blanco redundantes.
/// 3. Formato determinista y unívoco.
pub fn canonicalize_json(value: &serde_json::Value) -> Result<String, String> {
    match value {
        serde_json::Value::Null => Ok("null".to_string()),
        serde_json::Value::Bool(b) => Ok(if *b { "true".to_string() } else { "false".to_string() }),
        serde_json::Value::Number(n) => Ok(n.to_string()),
        serde_json::Value::String(s) => {
            serde_json::to_string(s).map_err(|e| format!("Error serializando string: {}", e))
        }
        serde_json::Value::Array(arr) => {
            let mut out = String::from("[");
            for (i, elem) in arr.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                out.push_str(&canonicalize_json(elem)?);
            }
            out.push(']');
            Ok(out)
        }
        serde_json::Value::Object(map) => {
            // RFC 8785 §3.2.3: ordena las claves por unidades de código UTF-16
            let mut sorted: Vec<(&String, &serde_json::Value)> = map.iter().collect();
            sorted.sort_by(|(a, _), (b, _)| cmp_utf16(a, b));
            let mut out = String::from("{");
            for (i, (key, val)) in sorted.iter().enumerate() {
                if i > 0 {
                    out.push(',');
                }
                out.push_str(&serde_json::to_string(key).map_err(|e| e.to_string())?);
                out.push(':');
                out.push_str(&canonicalize_json(val)?);
            }
            out.push('}');
            Ok(out)
        }
    }
}

/// Calcula el hash SHA-256 inmutable de una cadena JSON canonicalizada.
/// Retorna 64 caracteres hexadecimales en minúsculas.
pub fn compute_canonical_sha256(canonical_json: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(canonical_json.as_bytes());
    hex::encode(hasher.finalize())
}

/// Helper para serializar, canonicalizar y hashear cualquier estructura de datos en un solo paso
pub fn hash_record<T: serde::Serialize>(record: &T) -> Result<(String, String), String> {
    let val = serde_json::to_value(record).map_err(|e| e.to_string())?;
    let canonical = canonicalize_json(&val)?;
    let hash = compute_canonical_sha256(&canonical);
    Ok((canonical, hash))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_rfc_8785_key_sorting() {
        // Objeto desordenado
        let raw = r#"{"b": 2, "a": 1, "c": {"y": true, "x": false}}"#;
        let val: serde_json::Value = serde_json::from_str(raw).unwrap();
        let canonical = canonicalize_json(&val).unwrap();
        assert_eq!(canonical, r#"{"a":1,"b":2,"c":{"x":false,"y":true}}"#);
    }

    #[test]
    fn test_sha256_known_vector() {
        let input = "hello world";
        let hash = compute_canonical_sha256(input);
        // SHA-256("hello world")
        assert_eq!(
            hash,
            "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9"
        );
    }

    #[test]
    fn test_empty_object_and_array_canonicalization() {
        let obj: serde_json::Value = serde_json::from_str("{}").unwrap();
        assert_eq!(canonicalize_json(&obj).unwrap(), "{}");

        let arr: serde_json::Value = serde_json::from_str("[]").unwrap();
        assert_eq!(canonicalize_json(&arr).unwrap(), "[]");
    }

    #[test]
    fn test_rfc_8785_utf16_code_unit_ordering() {
        // U+1F600 (UTF-16 surrogate: 0xD83D 0xDE00) debe ir ANTES que U+E000 (0xE000) en UTF-16,
        // aunque en UTF-8 U+E000 sea menor que U+1F600.
        let raw = "{\"\\uE000\":1,\"\\uD83D\\uDE00\":2}";
        let val: serde_json::Value = serde_json::from_str(raw).unwrap();
        let canonical = canonicalize_json(&val).unwrap();
        let pos_emoji = canonical.find("😀").unwrap();
        let pos_pua = canonical.find('\u{E000}').unwrap();
        assert!(pos_emoji < pos_pua, "JCS exige orden UTF-16");
    }
}
