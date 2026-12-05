// crates/beynora-core/src/crypto.rs
// Sovereign Deterministic Cryptographic Oracle: RFC 8785 (JCS UTF-16) & SHA-256
// Bit-for-bit parity with client WebCrypto & pure-JS fallback in RAM (GOLD-734)

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReceiptPayloadV2 {
    pub schema: String,
    pub scope: String,
    pub sub_gate: String,
    pub date: String,
    pub claimant_name: String,
    pub entity_name: String,
    pub rfc: String,
    pub domicilio: String,
    pub evidence_channel: String,
    pub facts_digest: String,
    pub classification: String,
    pub lipt_markers: Vec<String>,
    pub tenure_tenths: u64,
    pub settlement_proposed_cents: u64,
    pub exempt_cents: u64,
    pub golden_bridge_accepted: bool,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AttachedFileDigest {
    pub name: String,
    pub size: u64,
    pub sha256: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct ReceiptPayloadV3 {
    pub schema: String,
    pub jurisdiction_id: String,
    pub scope: String,
    pub sub_gate: String,
    pub date: String,
    pub claimant_name: String,
    pub entity_name: String,
    pub rfc: String,
    pub domicilio: String,
    pub evidence_channel: String,
    pub facts_digest: String,
    pub classification: String,
    pub lipt_markers: Vec<String>,
    pub tenure_tenths: u64,
    pub settlement_proposed_cents: u64,
    pub exempt_cents: u64,
    pub golden_bridge_accepted: bool,
    pub garden_leave_accepted: bool,
    pub attached_files: Vec<AttachedFileDigest>,
}

/// Canonicaliza y calcula SHA-256 determinista del recibo v2 en aritmética entera (sin flotantes IEEE-754).
pub fn canonical_receipt_v2_sha256(receipt: &ReceiptPayloadV2) -> Result<String, String> {
    let val = serde_json::to_value(receipt).map_err(|e| format!("Error serializando receipt.v2: {}", e))?;
    let canonical = canonicalize_json(&val)?;
    Ok(compute_canonical_sha256(&canonical))
}

/// Canonicaliza y calcula SHA-256 determinista del recibo v3 (con anexos SHA-256 completos de 64 hex).
pub fn canonical_receipt_v3_sha256(receipt: &ReceiptPayloadV3) -> Result<String, String> {
    let val = serde_json::to_value(receipt).map_err(|e| format!("Error serializando receipt.v3: {}", e))?;
    let canonical = canonicalize_json(&val)?;
    Ok(compute_canonical_sha256(&canonical))
}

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

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ReceiptVerificationReport {
    pub computed_sha256: String,
    pub declared_sha256: Option<String>,
    pub schema: String,
    pub attached_files: Vec<AttachedFileDigest>,
}

fn normalize_expected_hex(candidate: &str) -> Option<String> {
    let trimmed = candidate.trim();
    if trimmed.is_empty() {
        return None;
    }
    let hex_part = trimmed
        .rsplit("SHA256:")
        .next()
        .unwrap_or(trimmed)
        .split('|')
        .next()
        .unwrap_or(trimmed);
    let cleaned: String = hex_part
        .chars()
        .filter(|c| !c.is_ascii_whitespace())
        .collect::<String>()
        .to_ascii_lowercase();
    if (12..=64).contains(&cleaned.len()) && cleaned.chars().all(|c| c.is_ascii_hexdigit()) {
        Some(cleaned)
    } else {
        Some(String::new())
    }
}

/// Verifica offline un recibo JSON (`{ sha256, receipt }` o `beynora.receipt.v2` directo) contra RFC 8785 + SHA-256.
pub fn verify_receipt_json_bundle(
    raw_json: &str,
    expected_hash_or_qr: Option<&str>,
) -> Result<ReceiptVerificationReport, String> {
    let parsed: serde_json::Value =
        serde_json::from_str(raw_json).map_err(|e| format!("JSON inválido: {}", e))?;

    let (declared_sha256, receipt_val) = if let Some(inner) = parsed.get("receipt") {
        let decl = parsed
            .get("sha256")
            .and_then(|v| v.as_str())
            .map(|s| s.trim().to_ascii_lowercase())
            .filter(|s| !s.is_empty());
        (decl, inner.clone())
    } else {
        (None, parsed)
    };

    let schema_hint = receipt_val
        .get("schema")
        .and_then(|v| v.as_str())
        .unwrap_or("");
    let (schema, computed_sha256, attached_files) = if schema_hint == "beynora.receipt.v3" {
        let receipt: ReceiptPayloadV3 = serde_json::from_value(receipt_val)
            .map_err(|e| format!("Esquema beynora.receipt.v3 inválido: {}", e))?;
        for f in &receipt.attached_files {
            if f.sha256.len() != 64 || !f.sha256.chars().all(|c| c.is_ascii_hexdigit() && !c.is_ascii_uppercase()) {
                return Err(format!("Hash de archivo anexo inválido en recibo v3 ('{}')", f.name));
            }
        }
        let hash = canonical_receipt_v3_sha256(&receipt)?;
        (receipt.schema, hash, receipt.attached_files)
    } else if schema_hint == "beynora.receipt.v2" {
        let receipt: ReceiptPayloadV2 = serde_json::from_value(receipt_val)
            .map_err(|e| format!("Esquema beynora.receipt.v2 inválido: {}", e))?;
        let hash = canonical_receipt_v2_sha256(&receipt)?;
        (receipt.schema, hash, Vec::new())
    } else {
        return Err(format!("Esquema inesperado '{}'", schema_hint));
    };

    if let Some(ref decl) = declared_sha256 {
        if decl != &computed_sha256 {
            return Err(format!(
                "Recibo alterado: sha256 declarado {} != calculado {}",
                decl, computed_sha256
            ));
        }
    }

    if let Some(cand_raw) = expected_hash_or_qr {
        if let Some(cand) = normalize_expected_hex(cand_raw) {
            if cand.is_empty() || !computed_sha256.starts_with(&cand) {
                return Err("El hash esperado / QR no coincide con el recibo calculado".to_string());
            }
        }
    }

    Ok(ReceiptVerificationReport {
        computed_sha256,
        declared_sha256,
        schema,
        attached_files,
    })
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

    #[test]
    fn test_receipt_payload_v2_deterministic_jcs_sha256() {
        let base = ReceiptPayloadV2 {
            schema: "beynora.receipt.v2".to_string(),
            scope: "laboral".to_string(),
            sub_gate: "corporate_sox".to_string(),
            date: "2026-12-01".to_string(),
            claimant_name: "Ana Ruiz".to_string(),
            entity_name: "Empresa SA".to_string(),
            rfc: "EMP010101AA1".to_string(),
            domicilio: "Av. Central 10".to_string(),
            evidence_channel: "Correo".to_string(),
            facts_digest: "abc123".to_string(),
            classification: "SystematicLipt5dAccredited".to_string(),
            lipt_markers: vec!["LIPT_12".to_string()],
            tenure_tenths: 30,
            settlement_proposed_cents: 18_000_000,
            exempt_cents: 3_167_370,
            golden_bridge_accepted: true,
        };
        let mut alt = base.clone();
        alt.sub_gate = "public_oic".to_string();
        let h1 = canonical_receipt_v2_sha256(&base).unwrap();
        let h2 = canonical_receipt_v2_sha256(&base).unwrap();
        let h3 = canonical_receipt_v2_sha256(&alt).unwrap();
        assert_eq!(h1, h2);
        assert_eq!(h1.len(), 64);
        assert_ne!(h1, h3);
    }

    #[derive(Deserialize)]
    struct SharedReceiptVector {
        id: String,
        receipt: serde_json::Value,
        expected_sha256: String,
    }

    #[test]
    fn test_receipt_payload_v2_shared_rust_js_vectors() {
        let raw = include_str!("../../../tests/receipt_v2_vectors.json");
        let vectors: Vec<SharedReceiptVector> = serde_json::from_str(raw).expect("JSON de vectores válido");
        assert!(vectors.len() >= 3);
        for vec in vectors {
            let schema = vec.receipt.get("schema").and_then(|v| v.as_str()).unwrap_or("");
            let actual = if schema == "beynora.receipt.v3" {
                let typed: ReceiptPayloadV3 = serde_json::from_value(vec.receipt.clone()).unwrap();
                canonical_receipt_v3_sha256(&typed).unwrap()
            } else {
                let typed: ReceiptPayloadV2 = serde_json::from_value(vec.receipt.clone()).unwrap();
                canonical_receipt_v2_sha256(&typed).unwrap()
            };
            assert_eq!(actual, vec.expected_sha256, "Divergencia Rust<->JS en vector {}", vec.id);

            let bundle = serde_json::json!({
                "sha256": vec.expected_sha256,
                "receipt": vec.receipt
            })
            .to_string();
            let rep = verify_receipt_json_bundle(&bundle, Some(&format!("BEYNORA v2 | SHA256:{}", &vec.expected_sha256[..16]))).unwrap();
            assert_eq!(rep.computed_sha256, vec.expected_sha256);

            let tampered = bundle.replace("2026-12-01", "2099-01-01");
            assert!(verify_receipt_json_bundle(&tampered, None).is_err());
        }
        assert!(verify_receipt_json_bundle("{invalid", None).is_err());

        let v3 = ReceiptPayloadV3 {
            schema: "beynora.receipt.v3".to_string(),
            jurisdiction_id: "MX".to_string(),
            scope: "laboral".to_string(),
            sub_gate: "corporate_sox".to_string(),
            date: "2026-12-01".to_string(),
            claimant_name: "Ana Ruiz".to_string(),
            entity_name: "Empresa SA".to_string(),
            rfc: "EMP010101AA1".to_string(),
            domicilio: "Av. Central 10".to_string(),
            evidence_channel: "Correo".to_string(),
            facts_digest: "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9".to_string(),
            classification: "SystematicLipt5dAccredited".to_string(),
            lipt_markers: vec!["LIPT_12".to_string()],
            tenure_tenths: 30,
            settlement_proposed_cents: 18_000_000,
            exempt_cents: 3_167_370,
            golden_bridge_accepted: true,
            garden_leave_accepted: true,
            attached_files: vec![AttachedFileDigest {
                name: "correo.eml".to_string(),
                size: 1024,
                sha256: "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9".to_string(),
            }],
        };
        let v3_hash = canonical_receipt_v3_sha256(&v3).unwrap();
        let v3_bundle = serde_json::json!({ "sha256": v3_hash, "receipt": v3 }).to_string();
        let v3_rep = verify_receipt_json_bundle(&v3_bundle, None).unwrap();
        assert_eq!(v3_rep.schema, "beynora.receipt.v3");
        assert_eq!(v3_rep.attached_files.len(), 1);
    }
}
