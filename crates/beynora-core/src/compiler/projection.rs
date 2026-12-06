// crates/beynora-core/src/compiler/projection.rs
// Proyección UI sin pérdidas (D-93 / LCOM4=1): perfiles, catálogo LIPT 5D, draw legal y reglas Anti-DARVO

use serde_json::{Map, Value};

pub fn pick_keys(obj: &Value, keys: &[&str]) -> Value {
    let mut m = Map::new();
    for k in keys {
        if let Some(v) = obj.get(*k) {
            m.insert((*k).to_string(), v.clone());
        }
    }
    Value::Object(m)
}

/// Proyecta un perfil jurisdiccional para el payload `window.__BEYNORA_DATA__` sin perder
/// `legal_drawer` base aunque existan `sub_gates`, ni `fiduciary_gate`, `lipt_catalog` o `uma_year`.
pub fn project_ui_profile(val: &Value) -> Value {
    let keys: &[&str] = &[
        "id",
        "tax_regime",
        "fiduciary_gate",
        "recipient_authority",
        "cc_authority",
        "standing_label",
        "sub_gates",
        "popperian_questions",
        "kit_ventanilla",
        "legal_drawer",
        "lipt_catalog",
    ];
    let mut out = match pick_keys(val, keys) {
        Value::Object(m) => m,
        _ => Map::new(),
    };
    if let Some(arr) = out.get("lipt_catalog").and_then(|v| v.as_array()) {
        let compact: Vec<Value> = arr
            .iter()
            .filter_map(|item| {
                let d = item.get("dimension")?.as_str()?;
                let mk = item.get("marker")?.as_str()?;
                let short_mk = mk.strip_prefix("LIPT_").unwrap_or(mk);
                let lbl = item.get("label")?.as_str()?;
                Some(Value::String(format!("{}|{}|{}", d, short_mk, lbl)))
            })
            .collect();
        out.insert("lipt_catalog".to_string(), Value::Array(compact));
    }
    if out.get("tax_regime").and_then(|v| v.as_str()) == Some("NONE") {
        out.remove("tax_regime");
    }
    let is_school = val.get("id").and_then(|v| v.as_str()) == Some("k12_school_bullying");
    if let Some(fg) = out.remove("fiduciary_gate") {
        let s = fg.get("primary_statute").and_then(|v| v.as_str()).unwrap_or("");
        let ins = fg.get("insurance_policy_type").and_then(|v| v.as_str()).unwrap_or("");
        out.insert("fg".to_string(), serde_json::json!([s, ins]));
    }
    if let Some(ld) = out.remove("legal_drawer") {
        let arr = if ld.is_array() {
            serde_json::json!(["", ld])
        } else {
            serde_json::json!([
                ld.get("summary_label").and_then(|v| v.as_str()).unwrap_or(""),
                ld.get("citations").cloned().unwrap_or_else(|| serde_json::json!([]))
            ])
        };
        out.insert("ld".to_string(), arr);
    }
    if let Some(kv) = out.remove("kit_ventanilla") {
        let gs = |k: &str| kv.get(k).and_then(|v| v.as_str()).unwrap_or("");
        let ga = |k: &str| kv.get(k).cloned().unwrap_or_else(|| serde_json::json!([]));
        let acta = if is_school { "" } else { gs("acta_it_plantilla") };
        let it_chk = ga("it_backup_checklist");
        out.insert("kv".to_string(), serde_json::json!([
            gs("guion_45s"), gs("ruta_b_sepomex"), gs("anti_emboscada_regla"),
            gs("minuta_15m_plantilla"), gs("aviso_opsec_impresion"),
            ga("prebunks"), it_chk, acta
        ]));
    }
// Nota arquitectónica SSOT: `fiduciary_gate.deterrence_threshold` se valida en compile-time dentro de `Profile::validate()` y no se proyecta al DOM salvo diagnóstico de modelo.
    let has_it_chk = val
        .get("kit_ventanilla")
        .and_then(|kv| kv.get("it_backup_checklist"))
        .and_then(|v| v.as_array())
        .is_some_and(|a| !a.is_empty());
    let has_sub_gates = val
        .get("sub_gates")
        .and_then(|v| v.as_array())
        .is_some_and(|a| !a.is_empty());
    let has_rehire = val
        .get("golden_bridge")
        .and_then(|gb| gb.get("rehire_clause_text"))
        .and_then(|v| v.as_str())
        .is_some_and(|s| !s.trim().is_empty());
    let is_mx_tax = val.get("tax_regime").and_then(|v| v.as_str()) == Some("MX_LISR_93");
    out.insert(
        "caps".to_string(),
        serde_json::json!({
            "tax": !is_school && is_mx_tax,
            "calc": !is_school,
            "itActa": !is_school,
            "itChk": has_it_chk,
            "liptCodes": !is_school,
            "subGates": has_sub_gates,
            "rehire": has_rehire
        }),
    );
    if let Some(sg) = out.remove("sub_gates").and_then(|v| v.as_array().cloned()) {
        let compact_sg: Vec<Value> = sg.iter().map(|g| {
            let gs = |k: &str| g.get(k).and_then(|v| v.as_str()).unwrap_or("");
            let pwd = g.get("prescription_warn_days").and_then(|v| v.as_u64()).unwrap_or(0);
            let ins = g.get("insurance_policy_type").cloned().unwrap_or(Value::Null);
            let iso = if g.get("isolate_citations").and_then(|v| v.as_bool()) == Some(false) { 0 } else { 1 };
            let tax_mode = gs("tax_mode");
            serde_json::json!([
                gs("id"), gs("label"), gs("primary_statute"), gs("cc_authority"), gs("clause_text"),
                g.get("legal_citations").cloned().unwrap_or_else(|| serde_json::json!([])),
                pwd, gs("oversight_basis"), ins, gs("bridge_sheet_text"), iso, tax_mode
            ])
        }).collect();
        out.insert("sg".to_string(), Value::Array(compact_sg));
    }
    if let Some(qs) = val.get("lipt_questions").and_then(|v| v.as_array()) {
        let projected: Vec<Value> = qs
            .iter()
            .filter_map(|q| {
                let id = q.get("id").and_then(|v| v.as_str()).unwrap_or("");
                let mk = q.get("marker").and_then(|v| v.as_str()).unwrap_or("");
                let short_mk = mk.strip_prefix("LIPT_").unwrap_or(mk);
                let dim = q.get("dimension").and_then(|v| v.as_str()).unwrap_or("");
                let prompt = q.get("prompt").and_then(|v| v.as_str()).unwrap_or("");
                let lm = q.get("legal_marker").and_then(|v| v.as_str()).unwrap_or("");
                if id.is_empty() && mk.is_empty() {
                    None
                } else {
                    Some(Value::String(format!("{}|{}|{}|{}|{}", id, short_mk, dim, prompt, lm)))
                }
            })
            .collect();
        out.insert("lipt_questions".to_string(), Value::Array(projected));
    }
    if let Some(gb) = val.get("golden_bridge") {
        let is_mx_tax = val.get("tax_regime").and_then(|v| v.as_str()) == Some("MX_LISR_93");
        let mut gbm = match pick_keys(
            gb,
            &[
                "statutory_article",
                "uma_daily_cents",
                "exempt_umas_per_year",
                "uma_year",
                "garden_leave_enabled",
                "rehire_clause_text",
                "tax_guidance_text",
                "bridge_title",
                "bridge_sheet_text",
                "bridge_body_html",
            ],
        ) {
            Value::Object(m) => m,
            _ => Map::new(),
        };
        if !is_mx_tax && is_school {
            gbm.remove("exempt_umas_per_year");
        }
        if !is_mx_tax {
            gbm.remove("uma_daily_cents");
            gbm.remove("uma_year");
        } else {
            if !gbm.contains_key("uma_year") {
                if let Some(root_yr) = val.get("uma_year").cloned() {
                    gbm.insert("uma_year".to_string(), root_yr);
                }
            }
            if gbm.get("uma_daily_cents").and_then(|v| v.as_u64()) == Some(11731) {
                gbm.remove("uma_daily_cents");
            }
        }
        out.insert("golden_bridge".to_string(), Value::Object(gbm));
    }
    Value::Object(out)
}

fn compact_forensic_rules(val: Option<&Value>) -> Value {
    let arr = val.and_then(|v| v.as_array()).map(|a| a.as_slice()).unwrap_or(&[]);
    Value::Array(
        arr.iter()
            .filter_map(|r| {
                let id = r.get("id")?.clone();
                let terms = r.get("pattern_terms").cloned().unwrap_or_else(|| Value::Array(vec![]));
                let rep = r.get("replacement").cloned().unwrap_or_else(|| Value::String(String::new()));
                let basis = r.get("statutory_basis").cloned().unwrap_or_else(|| Value::String(String::new()));
                Some(Value::Array(vec![id, terms, rep, basis]))
            })
            .collect(),
    )
}

fn compact_term_rules(val: Option<&Value>, with_scopes: bool) -> Value {
    let arr = val.and_then(|v| v.as_array()).map(|a| a.as_slice()).unwrap_or(&[]);
    Value::Array(
        arr.iter()
            .filter_map(|r| {
                let id = r.get("id")?.clone();
                let terms = r.get("pattern_terms").cloned().unwrap_or_else(|| Value::Array(vec![]));
                let guidance = r.get("guidance").cloned().unwrap_or_else(|| Value::String(String::new()));
                let mut tuple = vec![id, terms, guidance];
                if with_scopes {
                    if let Some(scopes) = r.get("scopes") {
                        tuple.push(scopes.clone());
                    }
                }
                Some(Value::Array(tuple))
            })
            .collect(),
    )
}

/// Proyecta reglas Anti-DARVO en tuplas compactas preservando `id` y `statutory_basis` para explicación bajo demanda.
pub fn project_ui_forensic_rules(val: &Value) -> (Value, Value, Value) {
    if val.is_array() {
        return (
            compact_forensic_rules(Some(val)),
            Value::Array(Vec::new()),
            Value::Array(Vec::new()),
        );
    }
    (
        compact_forensic_rules(val.get("rules")),
        compact_term_rules(val.get("red_flag_terms"), false),
        compact_term_rules(val.get("emergency_triage_terms"), true),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::compiler::i18n_pack::project_ui_presets;

    #[test]
    fn test_lossless_profile_and_forensic_projection() {
        let profile = serde_json::json!({
            "id": "corporate_labor",
            "tax_regime": "MX_LISR_93",
            "fiduciary_gate": { "node": 3, "label": "Fiduciario" },
            "sub_gates": [{ "id": "CORPORATE", "legal_drawer": ["LFT 47"] }],
            "legal_drawer": ["LFT 132", "NOM-035"],
            "lipt_questions": [
                { "id": "Q1", "marker": "LIPT-01", "dimension": "A", "prompt": "Grado", "legal_marker": "A1" }
            ],
            "lipt_catalog": [
                { "code": "LIPT-01", "dimension": "A", "label": "Interrupción" }
            ],
            "golden_bridge": {
                "uma_daily_cents": 11731,
                "uma_year": 2026,
                "garden_leave_enabled": true,
                "rehire_clause_text": "Sin reinstalación"
            }
        });
        let proj = project_ui_profile(&profile);
        assert!(proj.get("ld").is_some(), "legal_drawer base debe conservarse con sub_gates");
        assert!(proj.get("fg").is_some(), "fiduciary_gate debe proyectarse");
        assert!(proj["caps"]["rehire"].as_bool() == Some(true));

        let school_profile = serde_json::json!({
            "id": "k12_school_bullying",
            "tax_regime": "NONE",
            "golden_bridge": {
                "statutory_article": "SEP / LGDNNA",
                "exempt_umas_per_year": 0,
                "rehire_clause_text": "Resguardo Inmediato sin Estigma"
            }
        });
        let sproj = project_ui_profile(&school_profile);
        assert_eq!(sproj["golden_bridge"]["rehire_clause_text"], "Resguardo Inmediato sin Estigma");
        assert_eq!(sproj["golden_bridge"]["statutory_article"], "SEP / LGDNNA");
        assert!(sproj["caps"]["rehire"].as_bool() == Some(true));
        assert!(proj.get("sg").is_some(), "sub_gates debe compactarse");
        assert!(proj.get("lipt_catalog").is_some(), "lipt_catalog 5D debe proyectarse");
        assert_eq!(proj["lipt_questions"][0], "Q1|LIPT-01|A|Grado|A1");
        assert_eq!(proj["golden_bridge"]["uma_year"], 2026);
        assert_eq!(proj["golden_bridge"]["garden_leave_enabled"], true);
        assert_eq!(proj["caps"]["tax"], true);
        assert_eq!(proj["caps"]["liptCodes"], true);

        let school_with_root_and_chk = serde_json::json!({
            "id": "k12_school_bullying",
            "uma_year": 2026,
            "kit_ventanilla": {
                "guion_45s": "Guion escolar",
                "it_backup_checklist": ["Copia de mensajes", "Foto de libreta"],
                "acta_it_plantilla": "NO_USAR"
            },
            "golden_bridge": { "garden_leave_enabled": false, "rehire_clause_text": "NO_USAR" }
        });
        let school_proj = project_ui_profile(&school_with_root_and_chk);
        assert_eq!(school_proj["kv"][6][0], "Copia de mensajes");
        assert_eq!(school_proj["kv"][7], "");
        assert_eq!(school_proj["caps"]["itChk"], true);
        assert_eq!(school_proj["caps"]["itActa"], false);
        assert_eq!(school_proj["caps"]["liptCodes"], false);

        let root_uma_labor = serde_json::json!({
            "id": "corporate_labor",
            "tax_regime": "MX_LISR_93",
            "uma_year": 2027,
            "golden_bridge": { "uma_daily_cents": 12000, "garden_leave_enabled": true }
        });
        let labor_proj = project_ui_profile(&root_uma_labor);
        assert_eq!(labor_proj["golden_bridge"]["uma_year"], 2027);

        let rules = serde_json::json!({
            "rules": [
                {
                    "id": "RULE_INSULT",
                    "pattern_terms": ["es un idiota"],
                    "replacement": "incurre en conducta improcedente",
                    "statutory_basis": "Art. 132-VI LFT"
                }
            ],
            "red_flag_terms": [
                { "id": "RF_ABSOLUTE", "pattern_terms": ["siempre"], "guidance": "Especifica fechas" }
            ],
            "emergency_triage_terms": [
                { "id": "EM_PHYS", "scopes": ["all"], "pattern_terms": ["golpe"], "guidance": "911" }
            ]
        });
        let (fr, rf, em) = project_ui_forensic_rules(&rules);
        assert_eq!(fr[0][0], "RULE_INSULT");
        assert_eq!(fr[0][3], "Art. 132-VI LFT");
        assert_eq!(rf[0][0], "RF_ABSOLUTE");
        assert_eq!(em[0][0], "EM_PHYS");
        assert_eq!(em[0][3][0], "all");
    }

    #[test]
    fn test_blank_preset_preserves_empty_strings_instead_of_undefined() {
        let presets = serde_json::json!({
            "BLANK": {
                "shortLabel": "En blanco",
                "ambito": "LABORAL",
                "subGate": "",
                "promovente": "",
                "entidad": "",
                "rfc": "",
                "canal": "",
                "hechos": "",
                "domicilio": "",
                "fecha": ""
            }
        });
        let projected = project_ui_presets(&presets);
        let blank = &projected.as_array().unwrap()[0];
        assert_eq!(blank["id"], "BLANK");
        assert_eq!(blank["promovente"], "");
        assert_eq!(blank["entidad"], "");
        assert_eq!(blank["rfc"], "");
        assert_eq!(blank["hechos"], "");
    }
}
