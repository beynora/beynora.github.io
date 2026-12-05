// crates/beynora-core/src/compiler/i18n_pack.rs
// Typed LanguagePack SSOT + Discovery + Static Manifest (ekovoz language.rs pattern)

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LanguagePack {
    pub code: String,
    pub slug: String,
    pub name: String,
    pub autonym: String,
    pub jurisdiction_id: String,
    pub direction: String,
    pub script: String,
    pub font_family: String,
    pub line_height_scale: f64,
    pub font_size_scale: f64,
    pub page_size: String,
    pub locale: String,
    pub currency: String,
    pub status: String,
    pub approved: bool,
    pub jurisdiction: String,
    pub prescription_warn_days: u32,
}

impl Default for LanguagePack {
    fn default() -> Self {
        Self {
            code: "es".to_string(),
            slug: "es-mx".to_string(),
            name: "Español".to_string(),
            autonym: "Español (MX)".to_string(),
            jurisdiction_id: "MX".to_string(),
            direction: "ltr".to_string(),
            script: "latin".to_string(),
            font_family: "-apple-system, BlinkMacSystemFont, SF Pro Text, Inter, sans-serif".to_string(),
            line_height_scale: 1.0,
            font_size_scale: 1.0,
            page_size: "letter".to_string(),
            locale: "es_MX".to_string(),
            currency: "MXN".to_string(),
            status: "human".to_string(),
            approved: true,
            jurisdiction: String::new(),
            prescription_warn_days: 45,
        }
    }
}

pub struct LoadedLanguageAssets {
    pub pack: LanguagePack,
    pub strings: serde_json::Value,
    pub profiles_dir: PathBuf,
    pub presets: serde_json::Value,
    pub guide: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LangManifestEntry {
    pub code: String,
    pub slug: String,
    pub autonym: String,
    pub direction: String,
    pub locale: String,
    pub page_size: String,
    pub currency: String,
    pub jurisdiction_id: String,
    pub status: String,
    pub coverage: f64,
    pub path: String,
    pub html_size_bytes: usize,
    pub dom_nodes: usize,
    pub sha256: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LangManifest {
    pub version: String,
    pub default_slug: String,
    pub languages: Vec<LangManifestEntry>,
}

/// Parses key = value lines from lang.toml without external crates.
pub(crate) fn parse_lang_toml_map(toml_str: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    for raw_line in toml_str.lines() {
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') || line.starts_with('[') {
            continue;
        }
        if let Some((k, v)) = line.split_once('=') {
            let key = k.trim().to_string();
            let mut val_str = v.trim();
            if (val_str.starts_with('"') && val_str.ends_with('"'))
                || (val_str.starts_with('\'') && val_str.ends_with('\''))
            {
                if val_str.len() >= 2 {
                    val_str = &val_str[1..val_str.len() - 1];
                }
            }
            map.insert(key, val_str.to_string());
        }
    }
    map
}

pub fn parse_language_pack(toml_str: &str, dir_name: &str) -> Result<LanguagePack, String> {
    let m = parse_lang_toml_map(toml_str);
    let get = |k: &str, d: &str| m.get(k).cloned().unwrap_or_else(|| d.to_string());
    let code = get("code", dir_name).to_ascii_lowercase();
    let slug = get("slug", &code).to_ascii_lowercase();
    let direction = get("direction", "ltr").to_ascii_lowercase();
    if direction != "ltr" && direction != "rtl" {
        return Err(format!("Dirección inválida '{}' en lang.toml de '{}'", direction, dir_name));
    }
    let page_size = get("page_size", "letter");
    if page_size != "letter" && page_size != "A4" {
        return Err(format!("page_size inválido '{}' en lang.toml de '{}'", page_size, dir_name));
    }
    let approved = m.get("approved").map(|s| s == "true").unwrap_or(false);
    let prescription_warn_days = match m.get("prescription_warn_days") {
        Some(s) => {
            let n: u32 = s.trim().parse().map_err(|_| {
                format!("prescription_warn_days inválido '{}' en lang.toml de '{}'", s, dir_name)
            })?;
            if n == 0 {
                return Err(format!("prescription_warn_days debe ser > 0 en lang.toml de '{}'", dir_name));
            }
            n
        }
        None => 45,
    };
    let parse_scale = |key: &str, default: f64| -> Result<f64, String> {
        match m.get(key) {
            Some(s) => {
                let v: f64 = s.trim().parse().map_err(|_| {
                    format!("{} inválido '{}' en lang.toml de '{}'", key, s, dir_name)
                })?;
                if !v.is_finite() || v <= 0.0 || v > 3.0 {
                    return Err(format!("{} fuera de rango '{}' en lang.toml de '{}'", key, s, dir_name));
                }
                Ok(v)
            }
            None => Ok(default),
        }
    };
    let line_height_scale = parse_scale("line_height_scale", 1.0)?;
    let font_size_scale = parse_scale("font_size_scale", 1.0)?;
    Ok(LanguagePack {
        code,
        slug,
        name: get("name", dir_name),
        autonym: get("autonym", dir_name),
        jurisdiction_id: get("jurisdiction_id", "MX").to_ascii_uppercase(),
        direction,
        script: get("script", "latin"),
        font_family: get(
            "font_family",
            "-apple-system, BlinkMacSystemFont, SF Pro Text, Inter, sans-serif",
        ),
        line_height_scale,
        font_size_scale,
        page_size,
        locale: get("locale", "es_MX"),
        currency: get("currency", "MXN"),
        status: get("status", "draft_legal_review"),
        approved,
        jurisdiction: get("jurisdiction", ""),
        prescription_warn_days,
    })
}

pub fn resolve_pack_dir(languages_dir: &Path, requested: &str) -> PathBuf {
    let req = requested.trim().to_ascii_lowercase();
    let direct = languages_dir.join(&req);
    if direct.exists() {
        return direct;
    }
    if req == "es-mx" {
        let es_dir = languages_dir.join("es");
        if es_dir.exists() {
            return es_dir;
        }
    }
    direct
}

pub fn discover_complete_packs(languages_dir: &Path) -> Result<Vec<LanguagePack>, String> {
    let mut packs = Vec::new();
    let entries = fs::read_dir(languages_dir)
        .map_err(|e| format!("No se pudo leer {}: {}", languages_dir.display(), e))?;
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_dir() {
            continue;
        }
        let dir_name = path.file_name().and_then(|n| n.to_str()).unwrap_or("");
        if dir_name.is_empty() || dir_name == "stubs" || dir_name.starts_with('.') {
            continue;
        }
        let toml_path = path.join("lang.toml");
        let strings_path = path.join("strings.json");
        if !toml_path.exists() || !strings_path.exists() {
            continue;
        }
        let toml_str = fs::read_to_string(&toml_path).map_err(|e| e.to_string())?;
        let pack = parse_language_pack(&toml_str, dir_name)?;
        if pack.approved {
            packs.push(pack);
        }
    }
    packs.sort_by(|a, b| {
        let rank = |s: &str| if s == "es-mx" { 0 } else { 1 };
        rank(&a.slug).cmp(&rank(&b.slug)).then(a.slug.cmp(&b.slug))
    });
    Ok(packs)
}

pub fn load_language_pack(
    languages_dir: &Path,
    requested_lang: &str,
    default_profiles_dir: &Path,
) -> Result<LoadedLanguageAssets, String> {
    let pack_dir = resolve_pack_dir(languages_dir, requested_lang);
    let strings_path = pack_dir.join("strings.json");
    if !strings_path.exists() {
        return Err(format!(
            "Idioma '{}' sin paquete runtime completo: falta {}",
            requested_lang,
            strings_path.display()
        ));
    }
    let strings_raw = fs::read_to_string(&strings_path)
        .map_err(|e| format!("Error leyendo {}: {}", strings_path.display(), e))?;
    let strings: serde_json::Value = serde_json::from_str(&strings_raw)
        .map_err(|e| format!("JSON inválido en {}: {}", strings_path.display(), e))?;

    let toml_path = pack_dir.join("lang.toml");
    let dir_name = pack_dir
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or(requested_lang);
    let pack = if toml_path.exists() {
        let toml_str = fs::read_to_string(&toml_path).map_err(|e| e.to_string())?;
        parse_language_pack(&toml_str, dir_name)?
    } else {
        LanguagePack::default()
    };

    let pack_profiles_dir = pack_dir.join("profiles");
    let profiles_dir = if pack_profiles_dir.exists() {
        pack_profiles_dir
    } else {
        default_profiles_dir.to_path_buf()
    };

    let presets_path = pack_dir.join("presets.json");
    let presets = if presets_path.exists() {
        let p_raw = fs::read_to_string(&presets_path)
            .map_err(|e| format!("Error leyendo {}: {}", presets_path.display(), e))?;
        serde_json::from_str(&p_raw)
            .map_err(|e| format!("JSON inválido en {}: {}", presets_path.display(), e))?
    } else {
        serde_json::json!({})
    };

    let guide_path = pack_dir.join("guide.json");
    let guide = if guide_path.exists() {
        let g_raw = fs::read_to_string(&guide_path)
            .map_err(|e| format!("Error leyendo {}: {}", guide_path.display(), e))?;
        serde_json::from_str(&g_raw)
            .map_err(|e| format!("JSON inválido en {}: {}", guide_path.display(), e))?
    } else {
        serde_json::Value::Null
    };

    Ok(LoadedLanguageAssets {
        pack,
        strings,
        profiles_dir,
        presets,
        guide,
    })
}

pub fn write_lang_manifest(out_dir: &Path, entries: &[LangManifestEntry]) -> Result<(), String> {
    let manifest = LangManifest {
        version: env!("CARGO_PKG_VERSION").to_string(),
        default_slug: "es-mx".to_string(),
        languages: entries.to_vec(),
    };
    let json = serde_json::to_string_pretty(&manifest).map_err(|e| e.to_string())?;
    fs::write(out_dir.join("lang_manifest.json"), json).map_err(|e| e.to_string())
}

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

pub(crate) fn is_runtime_key_excluded_for_regime(key: &str, is_mx: bool) -> bool {
    if !is_mx
        && matches!(
            key,
            "b2" | "b3"
                | "b4"
                | "b5"
                | "missingSalaryIsr"
                | "missingSalaryNet"
                | "tenureRoundBadge"
                | "taxCapUmaFmt"
        )
    {
        return true;
    }
    if is_mx && matches!(key, "b6" | "draftBanner") {
        return true;
    }
    false
}

/// Proyecta claves dinámicas + todas las claves `t("...")` extraídas automáticamente desde `web/js/*.js`.
pub fn project_runtime_strings_auto(
    strings: &serde_json::Value,
    extracted_js_keys: &[String],
    is_mx: bool,
) -> serde_json::Value {
    // Únicamente claves construidas dinámicamente en JS (t(prefix + idx), mapas, etc.) + mínimos de compatibilidad test.
    const DYNAMIC_RUNTIME_KEYS: &[&str] = &[
        "btnStealth", "btnStealthNormal",
        "lp", "sp", "le", "se", "pl", "ps", "sl", "ss",
        "scopeLaboral", "scopeEscolar", "lblRfc", "lblSchoolGrade",
        "sheetTitleLaboral", "sheetTitleEscolar", "sheetTitleUniversalLabor", "sheetTitleUniversalSchool",
        "b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8",
        "k0", "k1", "k2", "k3", "k4",
        "f0", "f1", "f2", "f3", "f4",
        "dimA", "dimB", "dimC", "dimD", "dimE",
        "histStatusAcuse", "histStatusCorreo", "histStatusCorreoCert", "histStatusPendiente",
        "histOutAceptado", "histOutNegociando", "histOutIgnorado", "histOutPendiente",
        "historyYes", "historyNo",
        "capacityOk", "capacityCompact", "capacityOver",
        "minutaCopied", "actaItCopied",
        "verifyReceiptOk", "verifyReceiptTampered", "verifyReceiptInvalid", "verifySealMismatch", "verifyFileNoReceipt",
        "draftBanner", "universalBanner", "jurisdictionNative", "bUniversalLabor", "bUniversalSchool",
    ];
    let mut keys: std::collections::BTreeSet<&str> = DYNAMIC_RUNTIME_KEYS.iter().copied().collect();
    for k in extracted_js_keys {
        keys.insert(k.as_str());
    }
    let mut out = serde_json::Map::new();
    for k in keys {
        if is_runtime_key_excluded_for_regime(k, is_mx) {
            continue;
        }
        if let Some(v) = strings.get(k) {
            out.insert(k.to_string(), v.clone());
        }
    }
    serde_json::Value::Object(out)
}

#[cfg(test)]
fn project_runtime_strings_for_regime(strings: &serde_json::Value, is_mx: bool) -> serde_json::Value {
    project_runtime_strings_auto(strings, &[], is_mx)
}

fn preset_sort_rank(id: &str) -> (u8, &str) {
    match id {
        "G-01" => (0, id),
        "G-11" => (1, id),
        "BLANK" => (3, id),
        _ => (2, id),
    }
}

pub fn project_ui_presets(presets: &serde_json::Value) -> serde_json::Value {
    let mut entries: Vec<(String, &serde_json::Value)> = if let Some(obj) = presets.as_object() {
        obj.iter().map(|(k, v)| (k.clone(), v)).collect()
    } else if let Some(arr) = presets.as_array() {
        arr.iter()
            .filter_map(|v| {
                v.get("id")
                    .and_then(|s| s.as_str())
                    .map(|id| (id.to_string(), v))
            })
            .collect()
    } else {
        return serde_json::json!([]);
    };
    entries.sort_by(|(a, _), (b, _)| preset_sort_rank(a).cmp(&preset_sort_rank(b)));

    let mut out = Vec::with_capacity(entries.len());
    for (id, pval) in entries {
        let mut m = serde_json::Map::new();
        m.insert("id".to_string(), serde_json::json!(id));
        for k in ["ambito", "daysAgo", "liptMarkers", "popperianChecks"] {
            if let Some(v) = pval.get(k) {
                m.insert(k.to_string(), v.clone());
            }
        }
        for k in ["subGate", "promovente", "entidad", "rfc", "canal", "hechos", "domicilio", "fecha"] {
            if let Some(v) = pval.get(k).and_then(|s| s.as_str()) {
                m.insert(k.to_string(), serde_json::json!(v));
            }
        }
        for k in ["leymannWeekly", "leymannSixMonths"] {
            if pval.get(k).and_then(|b| b.as_bool()) == Some(true) {
                m.insert(k.to_string(), serde_json::json!(true));
            }
        }
        for k in ["antiguedad", "salarioMensual", "finiquitoPropuesto"] {
            if let Some(n) = pval.get(k).and_then(|v| v.as_f64()) {
                if n != 0.0 {
                    m.insert(k.to_string(), serde_json::json!(n));
                }
            }
        }
        out.push(serde_json::Value::Object(m));
    }
    serde_json::Value::Array(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_language_pack_defaults_and_rtl() {
        let toml = "code = \"he-il\"\nslug = \"he-il\"\nautonym = \"עברית\"\njurisdiction_id = \"IL\"\ndirection = \"rtl\"\npage_size = \"A4\"\nlocale = \"he_IL\"\ncurrency = \"ILS\"\nstatus = \"draft_legal_review\"\napproved = true\n";
        let pack = parse_language_pack(toml, "he-il").expect("valid he-il toml");
        assert_eq!(pack.direction, "rtl");
        assert_eq!(pack.page_size, "A4");
        assert_eq!(pack.jurisdiction_id, "IL");
        assert!(pack.approved);
    }

    #[test]
    fn test_rejects_invalid_direction() {
        let res = parse_language_pack("direction = \"ttb\"\n", "xx");
        assert!(res.is_err());
    }

    #[test]
    fn test_hydrate_html_i18n_and_projection() {
        let s = serde_json::json!({
            "btnPrintNow": "Print",
            "phDom": "Street & Ave",
            "btnStealth": "Hide",
            "b5": "Art 93"
        });
        let raw = r#"<button id=b data-i18n=btnPrintNow disabled></button><input data-i18n-placeholder="phDom">"#;
        let out = hydrate_html_i18n(raw, &s);
        assert_eq!(out, r#"<button id=b disabled>Print</button><input placeholder="Street &amp; Ave">"#);
        let proj = project_runtime_strings_for_regime(&s, true);
        assert!(proj.get("btnStealth").is_some());
        assert!(proj.get("btnPrintNow").is_none());
        assert!(proj.get("b5").is_some());
        let proj_intl = project_runtime_strings_for_regime(&s, false);
        assert!(proj_intl.get("b5").is_none());
    }

    #[test]
    fn test_project_ui_presets_orders_g01_before_blank() {
        let raw = serde_json::json!({
            "BLANK": { "id": "BLANK", "shortLabel": "Blank", "ambito": "laboral" },
            "G-11": { "id": "G-11", "shortLabel": "School", "ambito": "escolar" },
            "G-01": { "id": "G-01", "shortLabel": "Work", "ambito": "laboral" }
        });
        let arr = project_ui_presets(&raw);
        let items = arr.as_array().expect("presets must serialize as ordered array");
        assert_eq!(items[0]["id"], "G-01");
        assert_eq!(items[1]["id"], "G-11");
        assert_eq!(items[2]["id"], "BLANK");
    }
}
