// crates/beynora-core/src/compiler/mod.rs
// Sovereign Single-File Multi-Quine HTML Packager v1.0 (GOLD-465, GOLD-594, GOLD-616, GOLD-728)

pub mod audit;
pub mod i18n_pack;
pub mod minify;

pub use audit::{
    audit_css_logical_properties, audit_html_invariants, audit_i18n_coverage,
    audit_jurisdiction_anti_leak, count_body_dom_nodes, HtmlAuditReport,
};
pub use i18n_pack::{
    discover_complete_packs, hydrate_html_i18n, load_language_pack, project_runtime_strings,
    project_ui_presets, resolve_pack_dir, write_lang_manifest, LangManifestEntry, LanguagePack,
};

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
        .unwrap_or_else(|| SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0));
    format_utc_iso(secs)
}

fn pick_keys(obj: &serde_json::Value, keys: &[&str]) -> serde_json::Value {
    let mut m = serde_json::Map::new();
    for k in keys {
        if let Some(v) = obj.get(*k) {
            m.insert((*k).to_string(), v.clone());
        }
    }
    serde_json::Value::Object(m)
}

fn project_ui_profile(val: &serde_json::Value) -> serde_json::Value {
    let mut out = match pick_keys(
        val,
        &[
            "id",
            "tax_regime",
            "recipient_authority",
            "cc_authority",
            "standing_label",
            "sub_gates",
            "popperian_questions",
            "kit_ventanilla",
            "legal_drawer",
        ],
    ) {
        serde_json::Value::Object(m) => m,
        _ => serde_json::Map::new(),
    };
    if let Some(qs) = val.get("lipt_questions").and_then(|v| v.as_array()) {
        let projected = qs.iter().map(|q| pick_keys(q, &["marker", "prompt", "legal_marker"])).collect();
        out.insert("lipt_questions".to_string(), serde_json::Value::Array(projected));
    }
    if let Some(gb) = val.get("golden_bridge") {
        let mut gbm = match pick_keys(
            gb,
            &[
                "uma_daily_cents",
                "rehire_clause_text",
                "tax_guidance_text",
                "bridge_title",
                "bridge_body_html",
            ],
        ) {
            serde_json::Value::Object(m) => m,
            _ => serde_json::Map::new(),
        };
        if !gbm.contains_key("uma_daily_cents") {
            gbm.insert("uma_daily_cents".to_string(), serde_json::json!(11731));
        }
        out.insert("golden_bridge".to_string(), serde_json::Value::Object(gbm));
    }
    serde_json::Value::Object(out)
}

fn project_rule_list(val: Option<&serde_json::Value>, keys: &[&str]) -> serde_json::Value {
    let arr = val.and_then(|v| v.as_array()).map(|a| a.as_slice()).unwrap_or(&[]);
    serde_json::Value::Array(arr.iter().map(|r| pick_keys(r, keys)).collect())
}

fn project_ui_forensic_rules(val: &serde_json::Value) -> (serde_json::Value, serde_json::Value, serde_json::Value) {
    if val.is_array() {
        return (
            project_rule_list(Some(val), &["id", "pattern_terms", "replacement"]),
            serde_json::Value::Array(Vec::new()),
            serde_json::Value::Array(Vec::new()),
        );
    }
    (
        project_rule_list(val.get("rules"), &["id", "pattern_terms", "replacement"]),
        project_rule_list(val.get("red_flag_terms"), &["id", "pattern_terms", "guidance"]),
        project_rule_list(val.get("emergency_triage_terms"), &["id", "pattern_terms", "guidance"]),
    )
}

/// Compiles Vite bundle + LanguagePack SSOT into a self-contained single-file HTML Quine.
pub fn compile_quine(config: &CompilerConfig) -> Result<BuildManifest, String> {
    let dist_index = Path::new(&config.dist_webapp_dir).join("index.html");
    if !dist_index.exists() {
        return Err(format!(
            "No existe {}. Ejecuta `npm run build` antes de compilar el Quine.",
            dist_index.display()
        ));
    }

    let assets = load_language_pack(
        Path::new(&config.languages_dir),
        &config.lang,
        Path::new(&config.profiles_dir),
    )?;
    let pack = &assets.pack;
    audit_css_logical_properties(&Path::new(&config.web_dir).join("css"))?;

    let ref_strings_path = resolve_pack_dir(Path::new(&config.languages_dir), "es").join("strings.json");
    if ref_strings_path.exists() {
        let ref_val: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&ref_strings_path).map_err(|e| e.to_string())?)
                .map_err(|e| e.to_string())?;
        audit_i18n_coverage(&ref_val, &assets.strings, &pack.slug)?;
    }

    let mut html = fs::read_to_string(&dist_index)
        .map(|s| minify_html_shell(&s))
        .map_err(|e| format!("Error leyendo {}: {}", dist_index.display(), e))?;

    let mut css_blocks: Vec<(String, String, Option<&str>)> = Vec::new();
    let mut js_blocks: Vec<(String, String)> = Vec::new();
    let assets_dir = Path::new(&config.dist_webapp_dir).join("assets");
    if assets_dir.exists() {
        let mut paths: Vec<_> = fs::read_dir(&assets_dir)
            .map_err(|e| e.to_string())?
            .flatten()
            .map(|e| e.path())
            .collect();
        paths.sort();
        for path in paths {
            let name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
            if name.ends_with(".css") {
                let media = if name.contains("print") { Some("print") } else { None };
                css_blocks.push((name.to_string(), fs::read_to_string(&path).map_err(|e| e.to_string())?, media));
            } else if name.ends_with(".js") {
                js_blocks.push((name.to_string(), fs::read_to_string(&path).map_err(|e| e.to_string())?));
            }
        }
    }

    let has_vite_print = css_blocks.iter().any(|(_, _, m)| *m == Some("print"));
    let print_css_raw = if !has_vite_print {
        let p = Path::new(&config.web_dir).join("css/print.css");
        if p.exists() { Some(fs::read_to_string(&p).map_err(|e| e.to_string())?) } else { None }
    } else {
        None
    };

    let mut all_css = String::new();
    for (_, raw, _) in &css_blocks {
        all_css.push_str(raw);
    }
    if let Some(ref pr) = print_css_raw {
        all_css.push_str(pr);
    }
    let var_aliases: Vec<(String, String)> = collect_css_vars(&all_css)
        .into_iter()
        .enumerate()
        .map(|(i, n)| (n, css_var_alias(i)))
        .collect();

    let patch_print_page = |css: String| -> String {
        let target = format!("size:{} portrait", pack.page_size);
        css.replace("size:letter portrait", &target)
            .replace("size: letter portrait", &target)
    };

    for (name, raw, media) in css_blocks {
        let prepared = patch_print_page(apply_css_var_aliases(&raw, &var_aliases));
        html = replace_link_tag_with_style(&html, &name, &minify_css(&prepared), media);
    }
    if let Some(pr) = print_css_raw {
        let min_p = minify_css(&patch_print_page(apply_css_var_aliases(&pr, &var_aliases)));
        if html.contains("print.css") {
            html = replace_link_tag_with_style(&html, "print.css", &min_p, Some("print"));
        } else if html.contains("media=print") || html.contains("media=\"print\"") {
            html = replace_link_tag_with_style(&html, "data:text/css", &min_p, Some("print"));
        }
    }
    for (name, js) in js_blocks {
        html = replace_script_src_inline(&html, &name, &js);
    }

    let mut profiles_map = serde_json::Map::new();
    for id in ["corporate_labor", "k12_school_bullying"] {
        let p_path = assets.profiles_dir.join(format!("{}.json", id));
        if p_path.exists() {
            let content = fs::read_to_string(&p_path).map_err(|e| e.to_string())?;
            let parsed_profile: crate::profile::Profile =
                serde_json::from_str(&content).map_err(|e| format!("Perfil inválido {}: {}", p_path.display(), e))?;
            parsed_profile.validate()?;
            let val: serde_json::Value = serde_json::from_str(&content).map_err(|e| e.to_string())?;
            profiles_map.insert(id.to_string(), project_ui_profile(&val));
        }
    }

    let rules_path = assets.profiles_dir.join("forensic_rules.json");
    let (forensic_rules, red_flag_terms, emergency_triage_terms) = if rules_path.exists() {
        let val: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&rules_path).map_err(|e| e.to_string())?)
                .map_err(|e| e.to_string())?;
        project_ui_forensic_rules(&val)
    } else {
        (serde_json::json!([]), serde_json::json!([]), serde_json::json!([]))
    };

    let lang_meta = serde_json::json!({
        "code": pack.code,
        "direction": pack.direction,
        "locale": pack.locale,
        "currency": pack.currency
    });
    let ssot_data = serde_json::json!({
        "lang": lang_meta,
        "strings": project_runtime_strings(&assets.strings),
        "presets": project_ui_presets(&assets.presets),
        "profiles": serde_json::Value::Object(profiles_map),
        "forensicRules": forensic_rules,
        "redFlagTerms": red_flag_terms,
        "emergencyTriageTerms": emergency_triage_terms
    });
    html = hydrate_html_i18n(&html, &assets.strings);
    let data_injection = format!(
        "<script>window.__BEYNORA_DATA__=Object.freeze({});</script>",
        serde_json::to_string(&ssot_data).map_err(|e| e.to_string())?
    );
    let html_tag = format!("<html lang={} dir={}>", pack.code, pack.direction);
    html = html
        .replacen("<html lang=es>", &html_tag, 1)
        .replacen("<html lang=\"es\">", &html_tag, 1)
        .replace("</head>", &format!("{}</head>", data_injection));

    let out_path = Path::new(&config.output_html_path);
    let out_dir = out_path.parent().unwrap_or_else(|| Path::new("dist"));
    let is_root_copy = out_path.file_name().and_then(|n| n.to_str()) == Some("beynora.html")
        || out_dir.file_name().and_then(|n| n.to_str()) == Some("dist");
    html = html.replace("{{LANG_NAV_PREFIX}}", if is_root_copy { "./" } else { "../" });

    let audit = audit_html_invariants(&html, config.max_bytes_limit, config.max_dom_nodes)?;
    audit_jurisdiction_anti_leak(&html, &pack.jurisdiction_id)?;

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
        version: env!("CARGO_PKG_VERSION").to_string(),
        lang: pack.slug.clone(),
        html_size_bytes: audit.size_bytes,
        dom_nodes: audit.dom_nodes,
        sha256_hash,
        timestamp_utc: current_timestamp_utc(),
        zero_network_verified: audit.zero_network_verified,
    };

    let manifest_json = serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?;
    fs::write(out_dir.join("build_manifest.json"), manifest_json).map_err(|e| e.to_string())?;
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
}
