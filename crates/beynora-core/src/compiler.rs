// crates/beynora-core/src/compiler.rs
// Sovereign Single-File Quine HTML Packager (GOLD-465, GOLD-594, GOLD-616)
// Pipeline único desde bundle Vite (dist_webapp) + SSOT __BEYNORA_DATA__ + CSP strict (0 data:text/css, 0 fetch)

use sha2::{Digest, Sha256};
use std::env;
use std::fs;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone)]
pub struct CompilerConfig {
    pub web_dir: String,
    pub dist_webapp_dir: String,
    pub profiles_dir: String,
    pub languages_dir: String,
    pub lang: String,
    pub output_html_path: String,
    pub max_bytes_limit: usize,
    pub max_dom_nodes: usize,
}

impl Default for CompilerConfig {
    fn default() -> Self {
        Self {
            web_dir: "web".to_string(),
            dist_webapp_dir: "dist_webapp".to_string(),
            profiles_dir: "profiles".to_string(),
            languages_dir: "languages".to_string(),
            lang: "es".to_string(),
            output_html_path: "dist/beynora.html".to_string(),
            max_bytes_limit: 65_000,
            max_dom_nodes: 350,
        }
    }
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct BuildManifest {
    pub version: String,
    pub lang: String,
    pub html_size_bytes: usize,
    pub dom_nodes: usize,
    pub sha256_hash: String,
    pub timestamp_utc: String,
    pub zero_network_verified: bool,
}

#[derive(Debug, Clone, PartialEq)]
pub struct HtmlAuditReport {
    pub size_bytes: usize,
    pub dom_nodes: usize,
    pub zero_network_verified: bool,
}

fn format_utc_iso(unix_secs: u64) -> String {
    let days = (unix_secs / 86_400) as i64;
    let rem = unix_secs % 86_400;
    let hour = rem / 3_600;
    let min = (rem % 3_600) / 60;
    let sec = rem % 60;

    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = y + if m <= 2 { 1 } else { 0 };

    format!("{:04}-{:02}-{:02}T{:02}:{:02}:{:02}Z", year, m, d, hour, min, sec)
}

fn current_timestamp_utc() -> String {
    let secs = env::var("SOURCE_DATE_EPOCH")
        .ok()
        .and_then(|s| s.parse::<u64>().ok())
        .unwrap_or_else(|| {
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_secs())
                .unwrap_or(0)
        });
    format_utc_iso(secs)
}

fn parse_lang_toml(toml_str: &str) -> serde_json::Value {
    let mut map = serde_json::Map::new();
    for raw_line in toml_str.lines() {
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') || line.starts_with('[') {
            continue;
        }
        if let Some((k, v)) = line.split_once('=') {
            let key = k.trim().to_string();
            let val_str = v.trim();
            let val = if (val_str.starts_with('"') && val_str.ends_with('"'))
                || (val_str.starts_with('\'') && val_str.ends_with('\''))
            {
                serde_json::Value::String(val_str[1..val_str.len() - 1].to_string())
            } else if val_str == "true" {
                serde_json::Value::Bool(true)
            } else if val_str == "false" {
                serde_json::Value::Bool(false)
            } else if let Ok(num) = val_str.parse::<f64>() {
                serde_json::json!(num)
            } else {
                serde_json::Value::String(val_str.to_string())
            };
            map.insert(key, val);
        }
    }
    serde_json::Value::Object(map)
}

fn is_css_ident_byte(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'-' || b == b'_'
}

fn collect_css_vars(css: &str) -> Vec<String> {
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

fn apply_css_var_aliases(css: &str, aliases: &[(String, String)]) -> String {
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

fn css_var_alias(idx: usize) -> String {
    if idx < 26 {
        format!("--{}", (b'a' + idx as u8) as char)
    } else {
        format!("--a{}", idx - 26)
    }
}

fn minify_css(css: &str) -> String {
    let bytes = css.as_bytes();
    let mut out = String::with_capacity(css.len());
    let mut i = 0usize;
    let mut quote: Option<u8> = None;

    while i < bytes.len() {
        let b = bytes[i];
        if let Some(q) = quote {
            out.push(b as char);
            if b == b'\\' && i + 1 < bytes.len() {
                i += 1;
                out.push(bytes[i] as char);
            } else if b == q {
                quote = None;
            }
            i += 1;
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

fn minify_html_shell(html: &str) -> String {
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
        }
        if rem.as_bytes()[0].is_ascii_whitespace() {
            let mut ws_end = 0usize;
            let mut has_newline = false;
            while ws_end < rem.len() && rem.as_bytes()[ws_end].is_ascii_whitespace() {
                if matches!(rem.as_bytes()[ws_end], b'\n' | b'\r') {
                    has_newline = true;
                }
                ws_end += 1;
            }
            let prev = out.as_bytes().last().copied();
            let next = rem.as_bytes().get(ws_end).copied();
            if has_newline && prev == Some(b'>') && next == Some(b'<') {
                // Skip inter-tag newline indentation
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
    out
}

fn project_ui_profile(val: &serde_json::Value) -> serde_json::Value {
    let mut out = serde_json::Map::new();
    for key in [
        "id",
        "tax_regime",
        "recipient_authority",
        "cc_authority",
        "popperian_questions",
        "kit_ventanilla",
        "legal_drawer",
    ] {
        if let Some(v) = val.get(key) {
            out.insert(key.to_string(), v.clone());
        }
    }
    if let Some(qs) = val.get("lipt_questions").and_then(|v| v.as_array()) {
        let projected: Vec<serde_json::Value> = qs
            .iter()
            .map(|q| {
                let mut m = serde_json::Map::new();
                for k in ["marker", "prompt", "legal_marker"] {
                    if let Some(v) = q.get(k) {
                        m.insert(k.to_string(), v.clone());
                    }
                }
                serde_json::Value::Object(m)
            })
            .collect();
        out.insert("lipt_questions".to_string(), serde_json::Value::Array(projected));
    }
    if let Some(gb) = val.get("golden_bridge").and_then(|v| v.as_object()) {
        let mut m = serde_json::Map::new();
        for k in ["uma_daily_cents", "rehire_clause_text"] {
            if let Some(v) = gb.get(k) {
                m.insert(k.to_string(), v.clone());
            }
        }
        out.insert("golden_bridge".to_string(), serde_json::Value::Object(m));
    }
    serde_json::Value::Object(out)
}

fn project_ui_forensic_rules(val: &serde_json::Value) -> serde_json::Value {
    match val.as_array() {
        Some(arr) => serde_json::Value::Array(
            arr.iter()
                .map(|r| {
                    let mut m = serde_json::Map::new();
                    for k in ["id", "pattern_terms", "replacement"] {
                        if let Some(v) = r.get(k) {
                            m.insert(k.to_string(), v.clone());
                        }
                    }
                    serde_json::Value::Object(m)
                })
                .collect(),
        ),
        None => val.clone(),
    }
}

fn replace_link_tag_with_style(html: &str, needle: &str, css: &str, media_attr: Option<&str>) -> String {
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

fn replace_script_src_inline(html: &str, filename: &str, js: &str) -> String {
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

pub fn compile_quine(config: &CompilerConfig) -> Result<BuildManifest, String> {
    let dist_index = Path::new(&config.dist_webapp_dir).join("index.html");
    if !dist_index.exists() {
        return Err(format!(
            "No existe {}. Ejecuta `npm run build` antes de compilar el Quine.",
            dist_index.display()
        ));
    }

    let mut html = fs::read_to_string(&dist_index)
        .map(|s| minify_html_shell(&s))
        .map_err(|e| format!("Error leyendo {}: {}", dist_index.display(), e))?;

    let mut css_blocks: Vec<(String, String, Option<&str>)> = Vec::new();
    let mut js_blocks: Vec<(String, String)> = Vec::new();

    let assets_dir = Path::new(&config.dist_webapp_dir).join("assets");
    if assets_dir.exists() {
        let entries = fs::read_dir(&assets_dir).map_err(|e| e.to_string())?;
        let mut asset_paths: Vec<_> = entries.flatten().map(|e| e.path()).collect();
        asset_paths.sort();

        for path in asset_paths {
            let filename = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
            if filename.ends_with(".css") {
                let css_raw = fs::read_to_string(&path).map_err(|e| e.to_string())?;
                let media = if filename.contains("print") { Some("print") } else { None };
                css_blocks.push((filename.to_string(), css_raw, media));
            } else if filename.ends_with(".js") {
                let js_content = fs::read_to_string(&path).map_err(|e| e.to_string())?;
                js_blocks.push((filename.to_string(), js_content));
            }
        }
    }

    let print_css_path = Path::new(&config.web_dir).join("css/print.css");
    let print_css_raw = if print_css_path.exists() {
        Some(fs::read_to_string(&print_css_path).map_err(|e| e.to_string())?)
    } else {
        None
    };

    let mut all_css_concat = String::new();
    for (_, raw, _) in &css_blocks {
        all_css_concat.push_str(raw);
    }
    if let Some(ref p_raw) = print_css_raw {
        all_css_concat.push_str(p_raw);
    }
    let var_names = collect_css_vars(&all_css_concat);
    let var_aliases: Vec<(String, String)> = var_names
        .into_iter()
        .enumerate()
        .map(|(idx, name)| (name, css_var_alias(idx)))
        .collect();

    for (filename, css_raw, media) in css_blocks {
        let min = minify_css(&apply_css_var_aliases(&css_raw, &var_aliases));
        html = replace_link_tag_with_style(&html, &filename, &min, media);
    }
    if let Some(p_raw) = print_css_raw {
        let min_p = minify_css(&apply_css_var_aliases(&p_raw, &var_aliases));
        if html.contains("print.css") {
            html = replace_link_tag_with_style(&html, "print.css", &min_p, Some("print"));
        } else if html.contains("media=\"print\"") && html.contains("data:text/css") {
            html = replace_link_tag_with_style(&html, "data:text/css", &min_p, Some("print"));
        }
    }
    for (filename, js_content) in js_blocks {
        html = replace_script_src_inline(&html, &filename, &js_content);
    }

    let mut profiles_map = serde_json::Map::new();
    for id in ["corporate_labor", "k12_school_bullying"] {
        let p_path = Path::new(&config.profiles_dir).join(format!("{}.json", id));
        if p_path.exists() {
            let content = fs::read_to_string(&p_path).map_err(|e| e.to_string())?;
            let val: serde_json::Value =
                serde_json::from_str(&content).map_err(|e| e.to_string())?;
            profiles_map.insert(id.to_string(), project_ui_profile(&val));
        }
    }

    let rules_path = Path::new(&config.profiles_dir).join("forensic_rules.json");
    let forensic_rules: serde_json::Value = if rules_path.exists() {
        let content = fs::read_to_string(&rules_path).map_err(|e| e.to_string())?;
        let parsed: serde_json::Value =
            serde_json::from_str(&content).map_err(|e| e.to_string())?;
        project_ui_forensic_rules(&parsed)
    } else {
        serde_json::Value::Array(Vec::new())
    };

    let lang_toml_path = Path::new(&config.languages_dir)
        .join(&config.lang)
        .join("lang.toml");
    let lang_meta = if lang_toml_path.exists() {
        let toml_str = fs::read_to_string(&lang_toml_path).map_err(|e| e.to_string())?;
        parse_lang_toml(&toml_str)
    } else {
        serde_json::json!({ "code": config.lang, "direction": "ltr" })
    };

    let ssot_data = serde_json::json!({
        "lang": lang_meta,
        "profiles": serde_json::Value::Object(profiles_map),
        "forensicRules": forensic_rules
    });
    let ssot_json_str = serde_json::to_string(&ssot_data).map_err(|e| e.to_string())?;

    let data_injection = format!(
        "<script>window.__BEYNORA_DATA__=Object.freeze({});</script>",
        ssot_json_str
    );
    html = html.replace("</head>", &format!("{}</head>", data_injection));

    let audit = audit_html_invariants(&html, config.max_bytes_limit, config.max_dom_nodes)?;

    let out_path = Path::new(&config.output_html_path);
    let out_dir = out_path.parent().unwrap_or_else(|| Path::new("dist"));
    fs::create_dir_all(out_dir).map_err(|e| e.to_string())?;
    fs::write(out_path, &html).map_err(|e| e.to_string())?;
    let index_out_path = out_dir.join("index.html");
    if index_out_path != out_path {
        fs::write(&index_out_path, &html).map_err(|e| e.to_string())?;
    }
    fs::write(out_dir.join(".nojekyll"), "").map_err(|e| e.to_string())?;

    let mut hasher = Sha256::new();
    hasher.update(html.as_bytes());
    let sha256_hash = hex::encode(hasher.finalize());

    let manifest = BuildManifest {
        version: "0.6.0".to_string(),
        lang: config.lang.clone(),
        html_size_bytes: audit.size_bytes,
        dom_nodes: audit.dom_nodes,
        sha256_hash,
        timestamp_utc: current_timestamp_utc(),
        zero_network_verified: audit.zero_network_verified,
    };

    let manifest_path = out_dir.join("build_manifest.json");
    let manifest_json = serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?;
    fs::write(manifest_path, manifest_json).map_err(|e| e.to_string())?;

    Ok(manifest)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_compiler_config_defaults() {
        let cfg = CompilerConfig::default();
        assert_eq!(cfg.max_bytes_limit, 65_000);
        assert_eq!(cfg.max_dom_nodes, 350);
        assert_eq!(cfg.lang, "es");
        assert_eq!(cfg.output_html_path, "dist/beynora.html");
    }

    #[test]
    fn test_dom_node_counter_ignores_scripts_styles_and_closing_tags() {
        let html = r#"<html><body><div><span>hola</span><script>if (a < b && c < d) {}</script><!-- <p>ignored</p> --><button>ok</button></div></body></html>"#;
        assert_eq!(count_body_dom_nodes(html), 3);
    }

    #[test]
    fn test_audit_rejects_data_css_and_fetch() {
        let bad_css = "<html><body><div></div><link rel=\"stylesheet\" href=\"data:text/css;base64,abc\"></body></html>";
        assert!(audit_html_invariants(bad_css, 65_000, 350).is_err());

        let bad_fetch = "<html><body><div></div><script>fetch('x')</script></body></html>";
        assert!(audit_html_invariants(bad_fetch, 65_000, 350).is_err());
    }

    #[test]
    fn test_parse_lang_toml() {
        let toml = "code = \"es\"\ndirection = \"ltr\"\napproved = true\n";
        let val = parse_lang_toml(toml);
        assert_eq!(val["code"], "es");
        assert_eq!(val["direction"], "ltr");
        assert_eq!(val["approved"], true);
    }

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
}
