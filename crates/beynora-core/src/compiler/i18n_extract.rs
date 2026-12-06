// crates/beynora-core/src/compiler/i18n_extract.rs
// Extractor estático determinista de claves t("...") / t(cond ? "a" : "b") / tx("...") en web/js/*.js (D-136 / LCOM4=1)

use std::collections::BTreeSet;
use std::fs;
use std::path::Path;

fn is_valid_key_token(s: &str) -> bool {
    !s.is_empty() && s.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'_')
}

fn is_comparison_before(src: &[u8], quote_pos: usize) -> bool {
    let mut k = quote_pos;
    while k > 0 && src[k - 1].is_ascii_whitespace() {
        k -= 1;
    }
    k >= 2 && (src[k - 2..k] == *b"==" || src[k - 2..k] == *b"!=")
}

fn is_comparison_after(src: &[u8], end_quote_pos: usize) -> bool {
    let mut k = end_quote_pos + 1;
    while k < src.len() && src[k].is_ascii_whitespace() {
        k += 1;
    }
    k + 1 < src.len() && (src[k..k + 2] == *b"==" || src[k..k + 2] == *b"!=")
}

/// Extrae de una cadena JS todas las invocaciones `t(...)` y `tx(...)`, incluyendo ternarios `t(cond ? "k1" : "k2")`.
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
            let fn_end = if i + 1 < len && bytes[i + 1] == b'x' { i + 2 } else { i + 1 };
            if prev_ok {
                let mut j = fn_end;
                while j < len && bytes[j].is_ascii_whitespace() {
                    j += 1;
                }
                if j < len && bytes[j] == b'(' {
                    j += 1;
                    let arg_start = j;
                    let mut depth = 1usize;
                    let mut p = arg_start;
                    let mut has_ternary = false;
                    let mut first_arg_end = None;
                    while p < len && depth > 0 {
                        let ch = bytes[p];
                        if ch == b'"' || ch == b'\'' {
                            p += 1;
                            while p < len && bytes[p] != ch {
                                if bytes[p] == b'\\' {
                                    p += 1;
                                }
                                p += 1;
                            }
                            if p < len {
                                p += 1;
                            }
                            continue;
                        }
                        if ch == b'(' || ch == b'[' || ch == b'{' {
                            depth += 1;
                        } else if ch == b')' || ch == b']' || ch == b'}' {
                            depth -= 1;
                            if depth == 0 && ch == b')' {
                                first_arg_end = Some(p);
                                break;
                            }
                        } else if depth == 1 && ch == b',' {
                            first_arg_end = Some(p);
                            break;
                        } else if depth == 1 && ch == b'?' {
                            has_ternary = true;
                        }
                        p += 1;
                    }
                    if let Some(arg_end) = first_arg_end {
                        if !has_ternary {
                            let mut q = arg_start;
                            while q < arg_end && bytes[q].is_ascii_whitespace() {
                                q += 1;
                            }
                            if q < arg_end && (bytes[q] == b'"' || bytes[q] == b'\'') {
                                let quote = bytes[q];
                                let start = q + 1;
                                let mut k = start;
                                while k < arg_end && bytes[k] != quote {
                                    k += 1;
                                }
                                if k < arg_end {
                                    if let Some(key) = source.get(start..k) {
                                        if is_valid_key_token(key) {
                                            keys.insert(key.to_string());
                                        }
                                    }
                                    i = k + 1;
                                    continue;
                                }
                            }
                        } else {
                            let mut q = arg_start;
                            let mut seen_qmark = false;
                            while q < arg_end {
                                let ch = bytes[q];
                                if ch == b'?' {
                                    seen_qmark = true;
                                    q += 1;
                                    continue;
                                }
                                if ch == b'"' || ch == b'\'' {
                                    let q_pos = q;
                                    let start = q + 1;
                                    let mut k = start;
                                    while k < arg_end && bytes[k] != ch {
                                        if bytes[k] == b'\\' {
                                            k += 1;
                                        }
                                        k += 1;
                                    }
                                    if seen_qmark && k < arg_end && !is_comparison_before(bytes, q_pos) && !is_comparison_after(bytes, k) {
                                        if let Some(key) = source.get(start..k) {
                                            if is_valid_key_token(key) {
                                                keys.insert(key.to_string());
                                            }
                                        }
                                    }
                                    q = k.saturating_add(1);
                                    continue;
                                }
                                q += 1;
                            }
                            i = arg_end + 1;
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

fn collect_js_paths_recursive(dir: &Path, out: &mut Vec<std::path::PathBuf>) -> Result<(), String> {
    let entries = fs::read_dir(dir)
        .map_err(|e| format!("Error leyendo {}: {}", dir.display(), e))?;
    for entry in entries.flatten() {
        let p = entry.path();
        if p.is_dir() {
            collect_js_paths_recursive(&p, out)?;
        } else if p.extension().and_then(|e| e.to_str()) == Some("js") {
            out.push(p);
        }
    }
    Ok(())
}

/// Escanea todos los `.js` en `js_dir` y sus subdirectorios en orden determinista y retorna claves únicas ordenadas.
pub fn extract_js_t_keys(js_dir: &Path) -> Result<Vec<String>, String> {
    if !js_dir.exists() {
        return Ok(Vec::new());
    }
    let mut paths = Vec::new();
    collect_js_paths_recursive(js_dir, &mut paths)?;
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

    #[test]
    fn test_extracts_ternary_and_tx_keys_without_condition_noise() {
        let js = r#"
          const x = t(state.mode === "desk" ? "histStatusAcuse" : "histStatusPendiente");
          const y = tx(isSchool ? 'sheetTitleEscolar' : 'sheetTitleLaboral');
          const z = tx("lblRfc");
        "#;
        let keys = extract_t_keys_from_source(js);
        assert!(keys.contains(&"histStatusAcuse".to_string()));
        assert!(keys.contains(&"histStatusPendiente".to_string()));
        assert!(keys.contains(&"sheetTitleEscolar".to_string()));
        assert!(keys.contains(&"sheetTitleLaboral".to_string()));
        assert!(keys.contains(&"lblRfc".to_string()));
        assert!(!keys.contains(&"desk".to_string()));
    }
}
