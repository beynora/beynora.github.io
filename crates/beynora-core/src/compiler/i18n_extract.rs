// crates/beynora-core/src/compiler/i18n_extract.rs
// Extractor estático determinista de claves t("...") / t('...') en web/js/*.js (D-136 / LCOM4=1)

use std::collections::BTreeSet;
use std::fs;
use std::path::Path;

/// Extrae de una cadena JS todas las invocaciones literales `t("clave")` o `t('clave')`.
pub fn extract_t_keys_from_source(source: &str) -> Vec<String> {
    let bytes = source.as_bytes();
    let len = bytes.len();
    let mut keys = BTreeSet::new();
    let mut i = 0usize;

    while i < len {
        if bytes[i] == b't' {
            let prev_ok = i == 0 || {
                let p = bytes[i - 1];
                !p.is_ascii_alphanumeric() && p != b'_' && p != b'.' && p != b'$'
            };
            if prev_ok {
                let mut j = i + 1;
                while j < len && bytes[j].is_ascii_whitespace() {
                    j += 1;
                }
                if j < len && bytes[j] == b'(' {
                    j += 1;
                    while j < len && bytes[j].is_ascii_whitespace() {
                        j += 1;
                    }
                    if j < len && (bytes[j] == b'"' || bytes[j] == b'\'') {
                        let quote = bytes[j];
                        let start = j + 1;
                        let mut k = start;
                        while k < len && (bytes[k].is_ascii_alphanumeric() || bytes[k] == b'_') {
                            k += 1;
                        }
                        if k > start && k < len && bytes[k] == quote {
                            if let Some(key) = source.get(start..k) {
                                keys.insert(key.to_string());
                            }
                            i = k + 1;
                            continue;
                        }
                    }
                }
            }
        }
        i += 1;
    }

    keys.into_iter().collect()
}

/// Escanea todos los `.js` en `js_dir` (sin recursión oculta, orden determinista) y retorna claves únicas ordenadas.
pub fn extract_js_t_keys(js_dir: &Path) -> Result<Vec<String>, String> {
    if !js_dir.exists() {
        return Ok(Vec::new());
    }
    let mut paths: Vec<_> = fs::read_dir(js_dir)
        .map_err(|e| format!("Error leyendo {}: {}", js_dir.display(), e))?
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.extension().and_then(|e| e.to_str()) == Some("js"))
        .collect();
    paths.sort();

    let mut all = BTreeSet::new();
    for path in paths {
        let src = fs::read_to_string(&path)
            .map_err(|e| format!("Error leyendo {}: {}", path.display(), e))?;
        for k in extract_t_keys_from_source(&src) {
            all.insert(k);
        }
    }
    Ok(all.into_iter().collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_extracts_critical_runtime_t_keys_without_false_positives() {
        let js = r#"
          const a = t("chkOtherMarker");
          const b = t('lblMarkers', { n: 1 });
          const c = format("ignoredKey");
          const d = obj.t("notGlobal");
          const e = [t("chkFreqWeek"), t("lblFacts"), t("lblProof"), t("lblYears"), t("lblProposal")];
        "#;
        let keys = extract_t_keys_from_source(js);
        assert!(keys.contains(&"chkOtherMarker".to_string()));
        assert!(keys.contains(&"lblMarkers".to_string()));
        assert!(keys.contains(&"chkFreqWeek".to_string()));
        assert!(keys.contains(&"lblFacts".to_string()));
        assert!(keys.contains(&"lblProof".to_string()));
        assert!(keys.contains(&"lblYears".to_string()));
        assert!(keys.contains(&"lblProposal".to_string()));
        assert!(!keys.contains(&"ignoredKey".to_string()));
        assert!(!keys.contains(&"notGlobal".to_string()));
    }
}
