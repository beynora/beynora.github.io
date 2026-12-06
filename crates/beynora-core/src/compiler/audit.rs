// crates/beynora-core/src/compiler/audit.rs
// Auditoría determinista de presupuesto físico (<= 190 KB raw / <= 55 KB gz RFC 6928), DOM vivo (<= 240; cascarón <= 420), Cero-Red/CSP y P5 i18n

use std::fs;
use std::path::Path;

#[derive(Debug, Clone, PartialEq)]
pub struct HtmlAuditReport {
    pub size_bytes: usize,
    pub dom_nodes: usize,
    pub zero_network_verified: bool,
}

/// Cuenta los nodos de apertura reales dentro de <body> ignorando comentarios, <script> y <style>.
pub fn count_body_dom_nodes(html: &str) -> usize {
    let lower = html.to_ascii_lowercase();
    let body_start = match lower.find("<body") {
        Some(pos) => match lower.get(pos..).and_then(|s| s.find('>')) {
            Some(gt) => pos + gt + 1,
            None => 0,
        },
        None => 0,
    };
    let body_end = lower.rfind("</body>").unwrap_or(html.len());
    let slice = html.get(body_start..body_end).unwrap_or(html);
    let bytes = slice.as_bytes();
    let mut i = 0usize;
    let mut count = 0usize;

    while i < bytes.len() {
        if bytes[i] == b'<' {
            let rem = &slice[i..];
            let rem_lower = rem.to_ascii_lowercase();
            if rem.starts_with("<!--") {
                if let Some(end_c) = rem.find("-->") {
                    i += end_c + 3;
                    continue;
                }
                break;
            }
            if rem_lower.starts_with("<script") {
                if let Some(end_s) = rem_lower.find("</script>") {
                    i += end_s + 9;
                    continue;
                }
            }
            if rem_lower.starts_with("<style") {
                if let Some(end_s) = rem_lower.find("</style>") {
                    i += end_s + 8;
                    continue;
                }
            }
            if !rem.starts_with("</") && !rem.starts_with("<!") {
                if let Some(next_ch) = rem[1..].chars().next() {
                    if next_ch.is_ascii_alphabetic() {
                        count += 1;
                    }
                }
            }
        }
        i += 1;
    }
    count
}

/// Verifica tamaño en bytes, límite de nodos DOM y ausencia de red/data:text/css en el Quine.
pub fn audit_html_invariants(
    html: &str,
    max_bytes: usize,
    max_dom_nodes: usize,
) -> Result<HtmlAuditReport, String> {
    let size_bytes = html.as_bytes().len();
    if size_bytes > max_bytes {
        return Err(format!(
            "El archivo generado pesa {} bytes, excediendo el presupuesto estricto de {} bytes",
            size_bytes, max_bytes
        ));
    }

    let dom_nodes = count_body_dom_nodes(html);
    if dom_nodes > max_dom_nodes {
        return Err(format!(
            "El DOM tiene {} nodos en <body>, excediendo el presupuesto máximo de {} nodos",
            dom_nodes, max_dom_nodes
        ));
    }

    let sanitized_for_net_check = html.replace("http://www.w3.org/2000/svg", "");
    let forbidden_patterns = [
        ("http://", "URL HTTP externa"),
        ("https://", "URL HTTPS externa"),
        ("fetch(", "llamada fetch()"),
        ("XMLHttpRequest", "XMLHttpRequest"),
        ("WebSocket", "WebSocket"),
        ("data:text/css", "data:text/css bloqueado por CSP"),
    ];
    for (pat, label) in forbidden_patterns {
        if sanitized_for_net_check.contains(pat) {
            return Err(format!(
                "Violación de invariante Cero-Red / CSP detectada: {}",
                label
            ));
        }
    }

    Ok(HtmlAuditReport {
        size_bytes,
        dom_nodes,
        zero_network_verified: true,
    })
}

/// Verifica cobertura estricta 100% de claves i18n contra strings.json de referencia (P5 ekovoz).
pub fn audit_i18n_coverage(
    reference: &serde_json::Value,
    candidate: &serde_json::Value,
    lang_slug: &str,
) -> Result<f64, String> {
    let ref_obj = reference
        .as_object()
        .ok_or_else(|| "strings.json de referencia debe ser objeto JSON".to_string())?;
    let cand_obj = candidate
        .as_object()
        .ok_or_else(|| format!("strings.json de '{}' debe ser objeto JSON", lang_slug))?;
    if ref_obj.is_empty() {
        return Ok(1.0);
    }
    let mut missing = Vec::new();
    for key in ref_obj.keys() {
        match cand_obj.get(key).and_then(|v| v.as_str()) {
            Some(s) if !s.trim().is_empty() => {}
            _ => missing.push(key.as_str()),
        }
    }
    let cov = (ref_obj.len() - missing.len()) as f64 / ref_obj.len() as f64;
    if !missing.is_empty() {
        return Err(format!(
            "Cobertura i18n insuficiente para '{}' ({:.1}%): faltan claves {:?}",
            lang_slug,
            cov * 100.0,
            missing
        ));
    }
    Ok(1.0)
}

fn contains_token_word(haystack: &str, token: &str) -> bool {
    let bytes = haystack.as_bytes();
    let t_len = token.len();
    let mut from = 0usize;
    while let Some(rel) = haystack[from..].find(token) {
        let pos = from + rel;
        let prev_ok = pos == 0 || !(bytes[pos - 1].is_ascii_alphanumeric() || bytes[pos - 1] == b'_');
        let end = pos + t_len;
        let next_ok = end >= bytes.len() || !(bytes[end].is_ascii_alphanumeric() || bytes[end] == b'_');
        if prev_ok && next_ok {
            return true;
        }
        from = pos + 1;
    }
    false
}

/// Veto determinista P5 anti-fuga: prohíbe siglas estatutarias mexicanas en compilaciones no-MX.
pub fn audit_jurisdiction_anti_leak(html: &str, jurisdiction_id: &str) -> Result<(), String> {
    if jurisdiction_id.eq_ignore_ascii_case("MX") {
        return Ok(());
    }
    for term in ["LFT", "LISR", "CFCRL", "STPS", "PROFEDET", "LGDNNA"] {
        if contains_token_word(html, term) {
            return Err(format!(
                "Fuga jurisdiccional MX detectada en build '{}': término prohibido '{}'",
                jurisdiction_id, term
            ));
        }
    }
    Ok(())
}

fn strip_script_blocks(html: &str) -> String {
    let lower = html.to_ascii_lowercase();
    let mut out = String::with_capacity(html.len());
    let mut idx = 0usize;
    while let Some(rel) = lower[idx..].find("<script") {
        let start = idx + rel;
        out.push_str(&html[idx..start]);
        if let Some(end_rel) = lower[start..].find("</script>") {
            idx = start + end_rel + 9;
        } else {
            return out;
        }
    }
    out.push_str(&html[idx..]);
    out
}

/// Veto determinista anti-Letter en compilaciones declaradas como A4 (`fr-fr`, `he-il`).
pub fn audit_paper_geometry_anti_letter(html: &str, page_size: &str) -> Result<(), String> {
    if !page_size.eq_ignore_ascii_case("A4") {
        return Ok(());
    }
    let non_script_lower = strip_script_blocks(html).to_ascii_lowercase();
    for forbidden in ["215.9mm", "279.4mm", "size:letter"] {
        if non_script_lower.contains(forbidden) {
            return Err(format!(
                "Contaminación Letter ('{}') detectada en build A4",
                forbidden
            ));
        }
    }
    Ok(())
}

/// Veto determinista v3.0.0 multi-idioma: cero mojibake, cero Ley/Loi IV, euro postfijo en FR y RTL limpio.
pub fn audit_multilingual_invariants(html: &str, lang_slug: &str, direction: &str) -> Result<(), String> {
    for bad in ["âœ", "Ã©", "Ã¨", "Ã ", "Ã¡", "Ã³", "Ãº", "Ã±"] {
        if html.contains(bad) {
            return Err(format!("Mojibake UTF-8 '{}' detectado en build '{}'", bad, lang_slug));
        }
    }
    for bad_law in ["Ley IV", "Loi IV"] {
        if html.contains(bad_law) {
            return Err(format!("Referencia apócrifa '{}' detectada en build '{}'", bad_law, lang_slug));
        }
    }
    let lower_html = html.to_lowercase();
    for bad_jargon in ["piso cero", "zero floor", "zéro réseau", "puente de oro"] {
        if lower_html.contains(bad_jargon) {
            return Err(format!("Jerga interna prohibida '{}' detectada en build '{}'", bad_jargon, lang_slug));
        }
    }
    if html.contains("FECHA CIERTA:") {
        return Err(format!("Encabezado sobreafirmado 'FECHA CIERTA:' detectado en build '{}'", lang_slug));
    }
    let non_script_visible = strip_script_blocks(html);
    let nsb = non_script_visible.as_bytes();
    let mut tx_from = 0usize;
    while let Some(rel) = non_script_visible[tx_from..].find("tx:") {
        let pos = tx_from + rel;
        let prev_ok = pos == 0 || !nsb[pos - 1].is_ascii_alphanumeric() && nsb[pos - 1] != b'_';
        if prev_ok {
            return Err(format!(
                "Fuga cruda de clave i18n ('tx:') detectada en superficie visible '{}'",
                lang_slug
            ));
        }
        tx_from = pos + 3;
    }
    if lang_slug.eq_ignore_ascii_case("es-mx") {
        let lower_visible = non_script_visible.to_lowercase();
        if contains_token_word(&lower_visible, "dvp") {
            return Err("Jerga inglesa prohibida 'DvP' detectada en build 'es-mx'".to_string());
        }
        for bad_es in ["garden leave", "eligible for rehire"] {
            if lower_html.contains(bad_es) {
                return Err(format!(
                    "Jerga inglesa prohibida '{}' detectada en build 'es-mx'",
                    bad_es
                ));
            }
        }
    }
    if lang_slug.eq_ignore_ascii_case("fr-fr") {
        for digit in '1'..='9' {
            let pat = format!("€{}", digit);
            if html.contains(&pat) {
                return Err(format!("Formato euro prefijo prohibido '{}' en fr-fr", pat));
            }
        }
    }
    if direction.eq_ignore_ascii_case("rtl") {
        let non_script = strip_script_blocks(html);
        if non_script.contains("freq\">=") || non_script.contains("duration\">=") || non_script.contains(" (>= ") {
            return Err("Operador ASCII '>= ' sin aislar detectado en superficie visible RTL".to_string());
        }
    }
    Ok(())
}

/// Audita que todas las claves `t("...")` extraídas de `web/js/*.js` existan en `runtime_strings` (fail-closed P5/D-136).
pub fn audit_runtime_t_keys_coverage(
    js_keys: &[String],
    runtime_strings: &serde_json::Value,
    full_strings: &serde_json::Value,
    is_mx: bool,
    lang_slug: &str,
) -> Result<(), String> {
    let runtime_obj = runtime_strings
        .as_object()
        .ok_or_else(|| "runtime_strings debe ser objeto JSON".to_string())?;
    let full_obj = full_strings
        .as_object()
        .ok_or_else(|| format!("strings.json completo de '{}' debe ser objeto JSON", lang_slug))?;
    let mut missing = Vec::new();
    for key in js_keys {
        let excluded = !is_mx
            && matches!(
                key.as_str(),
                "b2" | "b3"
                    | "b4"
                    | "b5"
                    | "missingSalaryIsr"
                    | "missingSalaryNet"
                    | "tenureRoundBadge"
                    | "taxCapUmaFmt"
            )
            || (is_mx && matches!(key.as_str(), "b6" | "draftBanner"));
        if excluded {
            continue;
        }
        let in_full = full_obj.get(key).and_then(|v| v.as_str()).is_some_and(|s| !s.trim().is_empty());
        let in_runtime = runtime_obj.get(key).and_then(|v| v.as_str()).is_some_and(|s| !s.trim().is_empty());
        if !in_full || !in_runtime {
            missing.push(key.as_str());
        }
    }
    if !missing.is_empty() {
        return Err(format!(
            "Claves t(...) usadas en JS ausentes en runtime strings de '{}': {:?}",
            lang_slug, missing
        ));
    }
    Ok(())
}

/// Audita que todo CSS fuente use propiedades lógicas RTL-compatibles en lugar de izquierda/derecha física.
pub fn audit_css_content_logical(css: &str, label: &str) -> Result<(), String> {
    let lower = css.to_ascii_lowercase();
    for forbidden in [
        "border-left",
        "border-right",
        "padding-left",
        "padding-right",
        "margin-left",
        "margin-right",
    ] {
        if lower.contains(forbidden) {
            return Err(format!(
                "Propiedad CSS física prohibida '{}' en {}",
                forbidden, label
            ));
        }
    }
    Ok(())
}

pub fn audit_css_logical_properties(css_dir: &Path) -> Result<(), String> {
    if !css_dir.exists() {
        return Ok(());
    }
    let mut paths: Vec<_> = fs::read_dir(css_dir)
        .map_err(|e| e.to_string())?
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.extension().and_then(|e| e.to_str()) == Some("css"))
        .collect();
    paths.sort();
    for p in paths {
        let raw = fs::read_to_string(&p).map_err(|e| e.to_string())?;
        audit_css_content_logical(&raw, &p.display().to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_dom_node_counter_ignores_scripts_styles_and_closing_tags() {
        let html = r#"<html><body><div><span>hola</span><script>if (a < b && c < d) {}</script><!-- <p>ignored</p> --><button>ok</button></div></body></html>"#;
        assert_eq!(count_body_dom_nodes(html), 3);
    }

    #[test]
    fn test_audit_rejects_data_css_and_fetch() {
        let bad_css = "<html><body><div></div><link rel=\"stylesheet\" href=\"data:text/css;base64,abc\"></body></html>";
        assert!(audit_html_invariants(bad_css, 80_000, 350).is_err());

        let bad_fetch = "<html><body><div></div><script>fetch('x')</script></body></html>";
        assert!(audit_html_invariants(bad_fetch, 80_000, 350).is_err());
    }

    #[test]
    fn test_i18n_coverage_and_anti_leak_gates() {
        let r = serde_json::json!({ "a": "Uno", "b": "Dos" });
        assert_eq!(audit_i18n_coverage(&r, &serde_json::json!({ "a": "One", "b": "Two" }), "en-us").unwrap(), 1.0);
        assert!(audit_i18n_coverage(&r, &serde_json::json!({ "a": "One" }), "en-us").is_err());

        assert!(audit_jurisdiction_anti_leak("<p>Title VII / EEOC</p>", "US").is_ok());
        assert!(audit_jurisdiction_anti_leak("if(r==='MX_LISR_93'){}", "US").is_ok());
        assert!(audit_jurisdiction_anti_leak("<p>Art. 51 LFT</p>", "US").is_err());
        assert!(audit_jurisdiction_anti_leak("<p>Art. 93 LISR</p>", "US").is_err());
        assert!(audit_jurisdiction_anti_leak("<p>Art. 51 LFT</p>", "MX").is_ok());
        assert!(audit_css_content_logical(".box{border-inline-start:4px solid #000}", "test.css").is_ok());
        assert!(audit_css_content_logical(".box{border-left:4px solid #000}", "test.css").is_err());
        assert!(audit_paper_geometry_anti_letter("@page{size:A4 portrait}.s{width:210mm}", "A4").is_ok());
        assert!(audit_paper_geometry_anti_letter(".s{width:215.9mm}", "A4").is_err());
        assert!(audit_paper_geometry_anti_letter("<script>const x='size:letter';</script><style>@page{size:A4 portrait}</style>", "A4").is_ok());
        assert!(audit_paper_geometry_anti_letter(".s{width:215.9mm}", "letter").is_ok());

        assert!(audit_multilingual_invariants("<p>1 250,00 €</p>", "fr-fr", "ltr").is_ok());
        assert!(audit_multilingual_invariants("<p>€22,000</p>", "fr-fr", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>✓ Listo</p>", "es-mx", "ltr").is_ok());
        assert!(audit_multilingual_invariants("<p>âœ“</p>", "en-us", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>Ley IV</p>", "es-mx", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>לפחות פעם בשבוע</p>", "he-il", "rtl").is_ok());
        assert!(audit_multilingual_invariants("<label id=\"freq\">= 1</label>", "he-il", "rtl").is_err());
        assert!(audit_multilingual_invariants("<p>PISO CERO</p>", "es-mx", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>ZERO FLOOR</p>", "en-us", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>ZÉRO RÉSEAU</p>", "fr-fr", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>PUENTE DE ORO</p>", "es-mx", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>FECHA CIERTA: 2026-10-15</p>", "es-mx", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>FECHA DE HECHOS: 2026-10-15</p>", "es-mx", "ltr").is_ok());
        assert!(audit_multilingual_invariants("<p>tx: 1234</p>", "es-mx", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>DvP ante CFCRL</p>", "es-mx", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>Con cláusula Garden Leave</p>", "es-mx", "ltr").is_err());
        assert!(audit_multilingual_invariants("<p>Eligible for Rehire</p>", "es-mx", "ltr").is_err());

        let js_keys = vec!["chkOtherMarker".to_string(), "lblMarkers".to_string()];
        let good_rt = serde_json::json!({ "chkOtherMarker": "Otra conducta", "lblMarkers": "Conductas" });
        let bad_rt = serde_json::json!({ "lblMarkers": "Conductas" });
        assert!(audit_runtime_t_keys_coverage(&js_keys, &good_rt, &good_rt, true, "es-mx").is_ok());
        assert!(audit_runtime_t_keys_coverage(&js_keys, &bad_rt, &good_rt, true, "es-mx").is_err());
    }
}
