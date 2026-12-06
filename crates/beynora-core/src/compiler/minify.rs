// crates/beynora-core/src/compiler/minify.rs
// Minificación determinista sin dependencias para CSS, shell HTML e inlining de quine

pub(crate) fn is_css_ident_byte(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'-' || b == b'_'
}

pub(crate) fn collect_css_vars(css: &str) -> Vec<String> {
    let bytes = css.as_bytes();
    let mut vars = std::collections::BTreeSet::new();
    let mut i = 0usize;
    while i + 2 < bytes.len() {
        if bytes[i] == b'-'
            && bytes[i + 1] == b'-'
            && (bytes[i + 2].is_ascii_alphabetic() || bytes[i + 2] == b'_')
            && (i == 0 || !is_css_ident_byte(bytes[i - 1]))
        {
            let mut end = i + 2;
            while end < bytes.len() && is_css_ident_byte(bytes[end]) {
                end += 1;
            }
            if end > i + 4 {
                vars.insert(css[i..end].to_string());
            }
            i = end;
        } else {
            i += 1;
        }
    }
    let mut sorted: Vec<String> = vars.into_iter().collect();
    sorted.sort_by(|a, b| b.len().cmp(&a.len()).then_with(|| a.cmp(b)));
    sorted
}

pub(crate) fn apply_css_var_aliases(css: &str, aliases: &[(String, String)]) -> String {
    if aliases.is_empty() {
        return css.to_string();
    }
    let bytes = css.as_bytes();
    let mut out = String::with_capacity(css.len());
    let mut i = 0usize;
    while i < bytes.len() {
        if i + 2 < bytes.len()
            && bytes[i] == b'-'
            && bytes[i + 1] == b'-'
            && (i == 0 || !is_css_ident_byte(bytes[i - 1]))
        {
            let mut end = i + 2;
            while end < bytes.len() && is_css_ident_byte(bytes[end]) {
                end += 1;
            }
            let tok = &css[i..end];
            if let Some((_, short)) = aliases.iter().find(|(orig, _)| orig == tok) {
                out.push_str(short);
            } else {
                out.push_str(tok);
            }
            i = end;
            continue;
        }
        let ch = css[i..].chars().next().unwrap();
        out.push(ch);
        i += ch.len_utf8();
    }
    out
}

pub(crate) fn css_var_alias(idx: usize) -> String {
    if idx < 26 {
        format!("--{}", (b'a' + idx as u8) as char)
    } else {
        format!("--a{}", idx - 26)
    }
}

pub(crate) fn minify_css(css: &str) -> String {
    let bytes = css.as_bytes();
    let mut out = String::with_capacity(css.len());
    let mut i = 0usize;
    let mut quote: Option<u8> = None;

    while i < bytes.len() {
        let b = bytes[i];
        if let Some(q) = quote {
            let ch = css[i..].chars().next().unwrap();
            out.push(ch);
            i += ch.len_utf8();
            if b == b'\\' && i < bytes.len() {
                let esc = css[i..].chars().next().unwrap();
                out.push(esc);
                i += esc.len_utf8();
            } else if b == q {
                quote = None;
            }
            continue;
        }
        if b == b'"' || b == b'\'' {
            quote = Some(b);
            out.push(b as char);
            i += 1;
            continue;
        }
        if b == b'/' && i + 1 < bytes.len() && bytes[i + 1] == b'*' {
            if let Some(end) = css[i + 2..].find("*/") {
                i += 2 + end + 2;
                continue;
            }
            break;
        }
        if b == b'#' && i + 6 < bytes.len() {
            let h = &bytes[i + 1..i + 7];
            let next_ok = bytes
                .get(i + 7)
                .map_or(true, |&nx| !nx.is_ascii_hexdigit());
            if next_ok
                && h.iter().all(|c| c.is_ascii_hexdigit())
                && h[0].eq_ignore_ascii_case(&h[1])
                && h[2].eq_ignore_ascii_case(&h[3])
                && h[4].eq_ignore_ascii_case(&h[5])
            {
                out.push('#');
                out.push((h[0] as char).to_ascii_lowercase());
                out.push((h[2] as char).to_ascii_lowercase());
                out.push((h[4] as char).to_ascii_lowercase());
                i += 7;
                continue;
            }
        }
        if b == b'0' && i + 2 < bytes.len() && bytes[i + 1] == b'p' && bytes[i + 2] == b'x' {
            let prev = out.as_bytes().last().copied();
            let next = bytes.get(i + 3).copied();
            let prev_ok = matches!(prev, Some(b':') | Some(b' ') | Some(b','));
            let next_ok = matches!(
                next,
                None | Some(b';') | Some(b'}') | Some(b')') | Some(b' ') | Some(b',')
            );
            if prev_ok && next_ok {
                out.push('0');
                i += 3;
                continue;
            }
        }
        if b.is_ascii_whitespace() {
            while i < bytes.len() && bytes[i].is_ascii_whitespace() {
                i += 1;
            }
            let prev = out.as_bytes().last().copied();
            let next = bytes.get(i).copied();
            let suppress = matches!(
                prev,
                None | Some(b'{') | Some(b'}') | Some(b';') | Some(b',') | Some(b':') | Some(b'(')
            ) || matches!(
                next,
                None | Some(b'{') | Some(b'}') | Some(b';') | Some(b',') | Some(b'!') | Some(b')')
            );
            if !suppress {
                out.push(' ');
            }
            continue;
        }
        if b == b';' {
            let mut look = i + 1;
            while look < bytes.len() && bytes[look].is_ascii_whitespace() {
                look += 1;
            }
            if bytes.get(look).copied() == Some(b'}') {
                i += 1;
                continue;
            }
        }
        if b >= 0x80 {
            let ch = css[i..].chars().next().unwrap();
            out.push(ch);
            i += ch.len_utf8();
        } else {
            out.push(b as char);
            i += 1;
        }
    }
    out
}

fn strip_safe_attr_quotes(tag: &str) -> String {
    let lower = tag.to_ascii_lowercase();
    if lower.starts_with("<meta") || tag.starts_with("</") || tag.starts_with("<!") {
        return tag.to_string();
    }
    let bytes = tag.as_bytes();
    let mut out = String::with_capacity(tag.len());
    let mut i = 0usize;
    while i < bytes.len() {
        if bytes[i] == b'=' && i + 1 < bytes.len() && bytes[i + 1] == b'"' {
            if let Some(close_rel) = tag[i + 2..].find('"') {
                let val = &tag[i + 2..i + 2 + close_rel];
                if !val.is_empty() && val.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-' || b == b'_') {
                    out.push('=');
                    out.push_str(val);
                    i = i + 2 + close_rel + 1;
                    continue;
                }
            }
        }
        let ch = tag[i..].chars().next().unwrap();
        out.push(ch);
        i += ch.len_utf8();
    }
    out
}

pub(crate) fn minify_html_shell(html: &str) -> String {
    let mut out = String::with_capacity(html.len());
    let mut i = 0usize;

    'outer: while i < html.len() {
        let rem = &html[i..];
        if rem.starts_with("<!--") {
            if let Some(end) = rem.find("-->") {
                i += end + 3;
                continue;
            }
            break;
        }
        if rem.as_bytes()[0] == b'<' {
            for tag in ["<script", "<style", "<pre", "<textarea"] {
                if rem
                    .as_bytes()
                    .get(..tag.len())
                    .map_or(false, |s| s.eq_ignore_ascii_case(tag.as_bytes()))
                    && rem
                        .as_bytes()
                        .get(tag.len())
                        .map_or(false, |b| matches!(b, b'>' | b' ' | b'\t' | b'\r' | b'\n'))
                {
                    let close_pat = format!("</{}>", &tag[1..]);
                    let rem_lower = rem.to_ascii_lowercase();
                    if let Some(close_idx) = rem_lower.find(&close_pat) {
                        let end = close_idx + close_pat.len();
                        out.push_str(&rem[..end]);
                        i += end;
                        continue 'outer;
                    }
                }
            }
            if let Some(tag_end) = rem.find('>') {
                let raw_tag = &rem[..=tag_end];
                out.push_str(&strip_safe_attr_quotes(raw_tag));
                i += tag_end + 1;
                continue;
            }
        }
        if rem.as_bytes()[0].is_ascii_whitespace() {
            let mut ws_end = 0usize;
            while ws_end < rem.len() && rem.as_bytes()[ws_end].is_ascii_whitespace() {
                ws_end += 1;
            }
            let prev = out.as_bytes().last().copied();
            let next = rem.as_bytes().get(ws_end).copied();
            if prev == Some(b'>') && next == Some(b'<') {
                // Skip inter-tag indentation/spacing
            } else if prev.is_some() && next.is_some() {
                out.push(' ');
            }
            i += ws_end;
            continue;
        }
        let ch = rem.chars().next().unwrap();
        out.push(ch);
        i += ch.len_utf8();
    }
    out.replace(" type=\"text\"", "").replace(" type=text", "")
}

pub(crate) fn replace_link_tag_with_style(
    html: &str,
    needle: &str,
    css: &str,
    media_attr: Option<&str>,
) -> String {
    let mut out = String::with_capacity(html.len() + css.len());
    let mut rest = html;
    let style_open = match media_attr {
        Some(m) => format!("<style media=\"{}\">", m),
        None => "<style>".to_string(),
    };

    while let Some(start) = rest.find("<link") {
        let after_start = &rest[start..];
        if let Some(end_rel) = after_start.find('>') {
            let tag = &after_start[..=end_rel];
            if tag.contains(needle) {
                out.push_str(&rest[..start]);
                out.push_str(&style_open);
                out.push_str(css);
                out.push_str("</style>");
                rest = &after_start[end_rel + 1..];
                continue;
            }
            out.push_str(&rest[..start + end_rel + 1]);
            rest = &after_start[end_rel + 1..];
        } else {
            break;
        }
    }
    out.push_str(rest);
    out
}

pub(crate) fn replace_script_src_inline(html: &str, filename: &str, js: &str) -> String {
    let mut out = String::with_capacity(html.len() + js.len());
    let mut rest = html;

    while let Some(start) = rest.find("<script") {
        let after_start = &rest[start..];
        if let Some(close_tag) = after_start.find("</script>") {
            let end_idx = close_tag + "</script>".len();
            let block = &after_start[..end_idx];
            if block.contains(filename) {
                out.push_str(&rest[..start]);
                out.push_str("<script type=\"module\">");
                out.push_str(js);
                out.push_str("</script>");
                rest = &after_start[end_idx..];
                continue;
            }
            out.push_str(&rest[..start + end_idx]);
            rest = &after_start[end_idx..];
        } else {
            break;
        }
    }
    out.push_str(rest);
    out
}

pub(crate) fn alias_safe_css_classes(html: &str) -> String {
    const RESERVED: &[&str] = &[
        "apple-toolbar",
        "mobile-view-bar",
        "mobile-mode-dock",
        "case-utility-bar",
        "subgate-btn",
        "locale-drawer",
        "toolbar-select",
        "mode-tab",
        "step-pill",
        "step-panel",
        "step-nav-footer",
        "case-menu-popover",
        "entry-screen",
        "verify-card",
        "right-pane-panel",
        "hash-value",
        "rtl-layout",
        "ltr-iso",
        "no-print",
        "webview-banner",
    ];
    let lower = html.to_ascii_lowercase();
    let mut cands = std::collections::BTreeSet::new();
    let mut idx = 0usize;
    while let Some(rel) = lower[idx..].find("<style") {
        let s_start = idx + rel;
        let Some(gt_rel) = lower[s_start..].find('>') else { break };
        let body_start = s_start + gt_rel + 1;
        let Some(end_rel) = lower[body_start..].find("</style>") else { break };
        let css = &html[body_start..body_start + end_rel];
        let b = css.as_bytes();
        let mut i = 0usize;
        while i < b.len() {
            if b[i] == b'.' && (i == 0 || !is_css_ident_byte(b[i - 1])) {
                if let Some(&first) = b.get(i + 1) {
                    if first.is_ascii_lowercase() {
                        let mut end = i + 2;
                        while end < b.len()
                            && (b[end].is_ascii_lowercase() || b[end].is_ascii_digit() || b[end] == b'-')
                        {
                            end += 1;
                        }
                        let cls = &css[i + 1..end];
                        if cls.len() >= 6
                            && cls.contains('-')
                            && !cls.starts_with("status-")
                            && !cls.starts_with("webkit-")
                            && !cls.starts_with("moz-")
                            && !RESERVED.contains(&cls)
                        {
                            cands.insert(cls.to_string());
                        }
                        i = end;
                        continue;
                    }
                }
            }
            i += 1;
        }
        idx = body_start + end_rel + 8;
    }
    let mut sorted: Vec<String> = cands.into_iter().collect();
    sorted.sort_by(|a, b| b.len().cmp(&a.len()).then_with(|| a.cmp(b)));

    let mut out = html.to_string();
    let mut next_alias = 0usize;
    for cls in sorted {
        let bytes = out.as_bytes();
        let clen = cls.len();
        let mut match_positions = Vec::new();
        let mut from = 0usize;
        while let Some(rel) = out[from..].find(&cls) {
            let pos = from + rel;
            let prev_ok = pos == 0 || !is_css_ident_byte(bytes[pos - 1]);
            let next_ok = pos + clen >= bytes.len() || !is_css_ident_byte(bytes[pos + clen]);
            if prev_ok && next_ok {
                match_positions.push(pos);
            }
            from = pos + clen;
        }
        if match_positions.len() < 2 {
            continue;
        }
        let alias = format!("_c{}", next_alias);
        next_alias += 1;
        let mut rebuilt = String::with_capacity(out.len());
        let mut cursor = 0usize;
        for pos in match_positions {
            rebuilt.push_str(&out[cursor..pos]);
            rebuilt.push_str(&alias);
            cursor = pos + clen;
        }
        rebuilt.push_str(&out[cursor..]);
        out = rebuilt;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_css_minification_and_var_aliasing() {
        let raw = ":root { --apple-bg-base: #FFFFFF; --apple-bg: #112233; } body { margin: 0px 10px; background: var(--apple-bg-base); color: var(--apple-bg); }";
        let vars = collect_css_vars(raw);
        let aliases: Vec<(String, String)> = vars
            .into_iter()
            .enumerate()
            .map(|(i, v)| (v, css_var_alias(i)))
            .collect();
        let out = minify_css(&apply_css_var_aliases(raw, &aliases));
        assert!(out.contains("#fff"));
        assert!(out.contains("#123"));
        assert!(out.contains("margin:0 10px"));
        assert!(out.contains("--a:#fff"));
        assert!(out.contains("var(--a)"));
        assert!(!out.contains("--apple-bg-base"));
    }

    #[test]
    fn test_minify_html_shell_preserves_meta_and_strips_safe_attr_quotes() {
        let html = r#"<head><meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'"></head><body>  <div class="card">  <input id="inputPromovente" class="inp" autocomplete="off">  </div></body>"#;
        let out = minify_html_shell(html);
        assert!(out.contains(r#"<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'">"#));
        assert!(out.contains("<div class=card><input id=inputPromovente class=inp autocomplete=off></div>"));
    }

    #[test]
    fn test_minify_css_preserves_utf8_in_quotes() {
        let raw = ".touch-check-card.checked::before{content:\"✓ — עברית\";color:#ffffff}";
        let out = minify_css(raw);
        assert!(out.contains("content:\"✓ — עברית\""), "UTF-8 dentro de comillas no debe corromperse: {}", out);
        assert!(!out.contains("â"), "No debe generar mojibake: {}", out);
        assert!(out.contains("#fff"));
    }

    #[test]
    fn test_alias_safe_css_classes_preserves_reserved_and_rewrites_safe() {
        let html = r#"<style>.touch-check-card{font-family:sans-serif}.apple-toolbar{display:flex}.status-valid{color:green}</style><body><header class="apple-toolbar"></header><label class="touch-check-card"></label><script>const c=`touch-check-card${x}`;</script></body>"#;
        let out = alias_safe_css_classes(html);
        assert!(out.contains("._c0{font-family:sans-serif}"));
        assert!(out.contains("class=\"_c0\""));
        assert!(out.contains("`_c0${x}`"));
        assert!(out.contains("apple-toolbar"));
        assert!(out.contains("status-valid"));
        assert!(out.contains("sans-serif"));
    }
}
