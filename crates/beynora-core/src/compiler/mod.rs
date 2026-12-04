// crates/beynora-core/src/compiler/mod.rs
// Sovereign Single-File Quine HTML Packager v0.9 (GOLD-465, GOLD-594, GOLD-616)
// Pipeline único desde bundle Vite (dist_webapp) + SSOT __BEYNORA_DATA__ (incluyendo strings.json por idioma)

pub mod audit;
pub mod minify;

pub use audit::{audit_html_invariants, count_body_dom_nodes, HtmlAuditReport};

use minify::{
    apply_css_var_aliases, collect_css_vars, css_var_alias, minify_css, minify_html_shell,
    replace_link_tag_with_style, replace_script_src_inline,
};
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
            max_bytes_limit: 80_000,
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

pub(crate) fn parse_lang_toml(toml_str: &str) -> serde_json::Value {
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

fn project_ui_profile(val: &serde_json::Value) -> serde_json::Value {
    let mut out = serde_json::Map::new();
    for key in [
        "id",
        "tax_regime",
        "recipient_authority",
        "cc_authority",
        "sub_gates",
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

fn project_rules_array(arr: &[serde_json::Value]) -> serde_json::Value {
    serde_json::Value::Array(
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
    )
}

fn project_red_flags_array(arr: &[serde_json::Value]) -> serde_json::Value {
    serde_json::Value::Array(
        arr.iter()
            .map(|r| {
                let mut m = serde_json::Map::new();
                for k in ["id", "pattern_terms", "guidance"] {
                    if let Some(v) = r.get(k) {
                        m.insert(k.to_string(), v.clone());
                    }
                }
                serde_json::Value::Object(m)
            })
            .collect(),
    )
}

fn project_ui_forensic_rules(val: &serde_json::Value) -> (serde_json::Value, serde_json::Value, serde_json::Value) {
    if let Some(arr) = val.as_array() {
        return (
            project_rules_array(arr),
            serde_json::Value::Array(Vec::new()),
            serde_json::Value::Array(Vec::new()),
        );
    }
    let rules = val
        .get("rules")
        .and_then(|v| v.as_array())
        .map(|a| project_rules_array(a))
        .unwrap_or_else(|| serde_json::Value::Array(Vec::new()));
    let red_flags = val
        .get("red_flag_terms")
        .and_then(|v| v.as_array())
        .map(|a| project_red_flags_array(a))
        .unwrap_or_else(|| serde_json::Value::Array(Vec::new()));
    let emergency_triage = val
        .get("emergency_triage_terms")
        .and_then(|v| v.as_array())
        .map(|a| project_red_flags_array(a))
        .unwrap_or_else(|| serde_json::Value::Array(Vec::new()));
    (rules, red_flags, emergency_triage)
}

/// Compila el bundle Vite + SSOT JSON/TOML en el Quine monolítico autosuficiente dist/beynora.html.
pub fn compile_quine(config: &CompilerConfig) -> Result<BuildManifest, String> {
    let dist_index = Path::new(&config.dist_webapp_dir).join("index.html");
    if !dist_index.exists() {
        return Err(format!(
            "No existe {}. Ejecuta `npm run build` antes de compilar el Quine.",
            dist_index.display()
        ));
    }

    let strings_path = Path::new(&config.languages_dir)
        .join(&config.lang)
        .join("strings.json");
    if !strings_path.exists() {
        return Err(format!(
            "Idioma '{}' sin paquete runtime completo: falta {}",
            config.lang,
            strings_path.display()
        ));
    }
    let strings_raw = fs::read_to_string(&strings_path)
        .map_err(|e| format!("Error leyendo {}: {}", strings_path.display(), e))?;
    let lang_strings: serde_json::Value = serde_json::from_str(&strings_raw)
        .map_err(|e| format!("JSON inválido en {}: {}", strings_path.display(), e))?;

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

    let has_vite_print_css = css_blocks.iter().any(|(_, _, media)| *media == Some("print"));
    let print_css_raw = if !has_vite_print_css {
        let print_css_path = Path::new(&config.web_dir).join("css/print.css");
        if print_css_path.exists() {
            Some(fs::read_to_string(&print_css_path).map_err(|e| e.to_string())?)
        } else {
            None
        }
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
    let (forensic_rules, red_flag_terms, emergency_triage_terms) = if rules_path.exists() {
        let content = fs::read_to_string(&rules_path).map_err(|e| e.to_string())?;
        let parsed: serde_json::Value =
            serde_json::from_str(&content).map_err(|e| e.to_string())?;
        project_ui_forensic_rules(&parsed)
    } else {
        (
            serde_json::Value::Array(Vec::new()),
            serde_json::Value::Array(Vec::new()),
            serde_json::Value::Array(Vec::new()),
        )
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
        "strings": lang_strings,
        "profiles": serde_json::Value::Object(profiles_map),
        "forensicRules": forensic_rules,
        "redFlagTerms": red_flag_terms,
        "emergencyTriageTerms": emergency_triage_terms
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
        version: "0.9.1".to_string(),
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
        assert_eq!(cfg.max_bytes_limit, 80_000);
        assert_eq!(cfg.max_dom_nodes, 350);
        assert_eq!(cfg.lang, "es");
        assert_eq!(cfg.output_html_path, "dist/beynora.html");
    }

    #[test]
    fn test_parse_lang_toml() {
        let toml = "code = \"es\"\ndirection = \"ltr\"\napproved = true\n";
        let val = parse_lang_toml(toml);
        assert_eq!(val["code"], "es");
        assert_eq!(val["direction"], "ltr");
        assert_eq!(val["approved"], true);
    }
}
