// crates/beynora-core/src/compiler/audit.rs
// Auditoría determinista de presupuesto físico (<= 80 KB), nodos DOM (<= 350) y Cero-Red/CSP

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
}
