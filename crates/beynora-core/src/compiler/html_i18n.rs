// crates/beynora-core/src/compiler/html_i18n.rs
// Transformación HTML en tiempo de compilación: hidratación i18n, banner de estado y navegación multilingüe (LCOM4=1)

use crate::compiler::i18n_pack::LanguagePack;

fn escape_html_attr(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

fn escape_html_text(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
}

fn read_attr_value(bytes: &[u8], start: usize) -> Option<(String, usize)> {
    if start >= bytes.len() {
        return None;
    }
    if bytes[start] == b'"' || bytes[start] == b'\'' {
        let q = bytes[start];
        let mut j = start + 1;
        while j < bytes.len() && bytes[j] != q {
            j += 1;
        }
        if j >= bytes.len() {
            return None;
        }
        let val = String::from_utf8_lossy(&bytes[start + 1..j]).to_string();
        return Some((val, j + 1));
    }
    let mut j = start;
    while j < bytes.len() && !bytes[j].is_ascii_whitespace() && bytes[j] != b'>' {
        j += 1;
    }
    Some((String::from_utf8_lossy(&bytes[start..j]).to_string(), j))
}

/// Compile-time i18n hydration: populates empty [data-i18n] tags & placeholders and removes attributes.
pub fn hydrate_html_i18n(html: &str, strings: &serde_json::Value) -> String {
    let mut work = html.to_string();
    let placeholder_pat = "data-i18n-placeholder=";
    let mut out = String::with_capacity(work.len() + 2048);
    let mut idx = 0usize;
    let b = work.as_bytes();
    while let Some(rel) = work[idx..].find(placeholder_pat) {
        let pos = idx + rel;
        out.push_str(&work[idx..pos]);
        let val_start = pos + placeholder_pat.len();
        if let Some((key, next_pos)) = read_attr_value(b, val_start) {
            let txt = strings.get(&key).and_then(|v| v.as_str()).unwrap_or(&key);
            out.push_str(&format!("placeholder=\"{}\"", escape_html_attr(txt)));
            idx = next_pos;
        } else {
            out.push_str(placeholder_pat);
            idx = val_start;
        }
    }
    out.push_str(&work[idx..]);
    work = out;

    let mut final_out = String::with_capacity(work.len() + 2048);
    let mut cursor = 0usize;
    let i18n_pat = "data-i18n=";
    while let Some(rel) = work[cursor..].find(i18n_pat) {
        let attr_pos = cursor + rel;
        let wb = work.as_bytes();
        if let Some((key, attr_end)) = read_attr_value(wb, attr_pos + i18n_pat.len()) {
            let before = &work[cursor..attr_pos];
            let trim_pos = if before.ends_with(' ') { attr_pos - 1 } else { attr_pos };
            final_out.push_str(&work[cursor..trim_pos]);
            if let Some(gt_rel) = work[attr_end..].find('>') {
                let gt_pos = attr_end + gt_rel;
                final_out.push_str(&work[attr_end..=gt_pos]);
                if work[gt_pos + 1..].starts_with("</") {
                    if let Some(txt) = strings.get(&key).and_then(|v| v.as_str()) {
                        final_out.push_str(&escape_html_text(txt));
                    }
                }
                cursor = gt_pos + 1;
                continue;
            }
        }
        final_out.push_str(&work[cursor..attr_pos + i18n_pat.len()]);
        cursor = attr_pos + i18n_pat.len();
    }
    final_out.push_str(&work[cursor..]);
    final_out
}

/// Inyecta banner legal inicial, enlace de idioma activo (`aria-current="page"`), `<html lang dir>` y payload SSOT.
pub fn inject_quine_shell_metadata(
    mut html: String,
    pack: &LanguagePack,
    strings: &serde_json::Value,
    default_jurisdiction: &str,
    nav_prefix: &str,
    ssot_json: &str,
) -> String {
    html = hydrate_html_i18n(&html, strings);
    let slot_variants = [
        "<div id=\"draftLegalBannerSlot\"></div>",
        "<div id=draftLegalBannerSlot></div>",
    ];
    let mut initial_banner_html = String::new();
    if default_jurisdiction == "UNIVERSAL" {
        if let Some(u_txt) = strings.get("universalBanner").and_then(|v| v.as_str()) {
            if !u_txt.trim().is_empty() {
                initial_banner_html = format!(
                    "<div id=universalNoticeBanner class=\"webview-banner no-print\" role=status>{}</div>",
                    escape_html_text(u_txt)
                );
            }
        }
    } else if pack.status != "human" {
        if let Some(banner_txt) = strings.get("draftBanner").and_then(|v| v.as_str()) {
            if !banner_txt.trim().is_empty() {
                initial_banner_html = format!(
                    "<div id=draftLegalBanner class=\"webview-banner no-print\" role=status>{}</div>",
                    escape_html_text(banner_txt)
                );
            }
        }
    }
    let banner_slot_filled = format!("<div id=draftLegalBannerSlot>{}</div>", initial_banner_html);
    for pat in slot_variants {
        if html.contains(pat) {
            html = html.replacen(pat, &banner_slot_filled, 1);
            break;
        }
    }

    let quoted_target = format!("href=\"{{{{LANG_NAV_PREFIX}}}}{}/index.html\"", pack.slug);
    let unquoted_target = format!("href={{{{LANG_NAV_PREFIX}}}}{}/index.html", pack.slug);
    let quoted_dir_target = format!("href=\"{{{{LANG_NAV_PREFIX}}}}{}/\"", pack.slug);
    let unquoted_dir_target = format!("href={{{{LANG_NAV_PREFIX}}}}{}/", pack.slug);
    let active_idx_attr = format!(
        "href=\"{{{{LANG_NAV_PREFIX}}}}{}/index.html\" class=active aria-current=page",
        pack.slug
    );
    let active_dir_attr = format!(
        "href=\"{{{{LANG_NAV_PREFIX}}}}{}/\" class=active aria-current=page",
        pack.slug
    );
    if html.contains(&quoted_target) {
        html = html.replacen(&quoted_target, &active_idx_attr, 1);
    } else if html.contains(&unquoted_target) {
        html = html.replacen(&unquoted_target, &active_idx_attr, 1);
    } else if html.contains(&quoted_dir_target) {
        html = html.replacen(&quoted_dir_target, &active_dir_attr, 1);
    } else if html.contains(&unquoted_dir_target) {
        html = html.replacen(&unquoted_dir_target, &active_dir_attr, 1);
    }

    let data_injection = format!(
        "<script>window.__BEYNORA_DATA__=Object.freeze({});</script>",
        ssot_json
    );
    let html_tag = format!("<html lang={} dir={}>", pack.code, pack.direction);
    html = html
        .replacen("<html lang=es>", &html_tag, 1)
        .replacen("<html lang=\"es\">", &html_tag, 1)
        .replace("</head>", &format!("{}</head>", data_injection));
    html.replace("{{LANG_NAV_PREFIX}}", nav_prefix)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_hydrate_html_i18n_attributes_and_slots() {
        let s = serde_json::json!({
            "btnPrintNow": "Print",
            "phDom": "Street & Ave"
        });
        let raw = r#"<button id=b data-i18n=btnPrintNow disabled></button><input data-i18n-placeholder="phDom">"#;
        let out = hydrate_html_i18n(raw, &s);
        assert_eq!(out, r#"<button id=b disabled>Print</button><input placeholder="Street &amp; Ave">"#);
    }
}
