// crates/beynora-core/src/compiler/projection.rs
// Proyección UI SSOT nombrada sin compresión posicional (D-V4-03 / DEC-03)

use crate::profile::ProfileCapabilities;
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

/// Proyecta un perfil jurisdiccional para `window.__BEYNORA_DATA__` usando propiedades nombradas
/// y `ProfileCapabilities` productivo único (sin tuplas `kv[]`/`sg[]`/`fg[]`/`ld[]` ni hacks `uma_daily_cents`).
pub fn project_ui_profile(val: &Value) -> Value {
    let keys: &[&str] = &[
        "id",
        "title",
        "tax_regime",
        "fiduciary_gate",
        "recipient_authority",
        "cc_authority",
        "standing_label",
        "prescription_warn_days",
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
    if out.get("tax_regime").and_then(|v| v.as_str()) == Some("NONE") {
        out.remove("tax_regime");
    }

    let caps = ProfileCapabilities::from_json_value(val);
    let is_school = caps.is_school;
    out.insert(
        "caps".to_string(),
        serde_json::to_value(&caps).unwrap_or_else(|_| serde_json::json!({})),
    );

    if let Some(fg) = val.get("fiduciary_gate") {
        let mut fgm = match pick_keys(
            fg,
            &[
                "gate_type",
                "primary_statute",
                "insurance_policy_type",
                "node",
                "label",
            ],
        ) {
            Value::Object(m) => m,
            _ => Map::new(),
        };
        if !fgm.contains_key("gate_type") {
            fgm.insert(
                "gate_type".to_string(),
                Value::String(if is_school {
                    "CIVIL_IN_VIGILANDO".to_string()
                } else {
                    "SOX_WHISTLEBLOWER".to_string()
                }),
            );
        }
        out.insert("fiduciary_gate".to_string(), Value::Object(fgm));
    }

    if let Some(ld) = val.get("legal_drawer") {
        let obj = if let Some(arr) = ld.as_array() {
            serde_json::json!({ "summary_label": "", "citations": arr })
        } else {
            serde_json::json!({
                "summary_label": ld.get("summary_label").and_then(|v| v.as_str()).unwrap_or(""),
                "citations": ld.get("citations").cloned().unwrap_or_else(|| serde_json::json!([]))
            })
        };
        out.insert("legal_drawer".to_string(), obj);
    }

    if let Some(kv) = val.get("kit_ventanilla") {
        let mut kvm = match pick_keys(
            kv,
            &[
                "guion_45s",
                "ruta_b_sepomex",
                "anti_emboscada_regla",
                "minuta_15m_plantilla",
                "aviso_opsec_impresion",
                "prebunks",
                "it_backup_checklist",
                "acta_it_plantilla",
            ],
        ) {
            Value::Object(m) => m,
            _ => Map::new(),
        };
        if is_school {
            kvm.remove("acta_it_plantilla");
        }
        out.insert("kit_ventanilla".to_string(), Value::Object(kvm));
    }

    if let Some(sg) = val.get("sub_gates").and_then(|v| v.as_array()) {
        let named_sg: Vec<Value> = sg
            .iter()
            .map(|g| {
                pick_keys(
                    g,
                    &[
                        "id",
                        "label",
                        "primary_statute",
                        "cc_authority",
                        "clause_text",
                        "legal_citations",
                        "prescription_warn_days",
                        "oversight_basis",
                        "insurance_policy_type",
                        "bridge_sheet_text",
                        "tax_guidance_text",
                        "isolate_citations",
                        "tax_mode",
                    ],
                )
            })
            .collect();
        out.insert("sub_gates".to_string(), Value::Array(named_sg));
    }

    if let Some(arr) = val.get("lipt_catalog").and_then(|v| v.as_array()) {
        let clean_cat: Vec<Value> = arr
            .iter()
            .filter_map(|item| {
                let dimension = item.get("dimension")?.as_str()?;
                let raw_mk = item.get("marker").or_else(|| item.get("code"))?.as_str()?;
                let marker = if raw_mk.starts_with("LIPT_") {
                    raw_mk.to_string()
                } else {
                    format!("LIPT_{}", raw_mk)
                };
                let label = item.get("label")?.as_str()?;
                Some(serde_json::json!({
                    "dimension": dimension,
                    "marker": marker,
                    "label": label
                }))
            })
            .collect();
        out.insert("lipt_catalog".to_string(), Value::Array(clean_cat));
    }

    if let Some(qs) = val.get("lipt_questions").and_then(|v| v.as_array()) {
        let named_qs: Vec<Value> = qs
            .iter()
            .filter_map(|q| {
                let id = q.get("id").and_then(|v| v.as_str()).unwrap_or("");
                let raw_mk = q.get("marker").and_then(|v| v.as_str()).unwrap_or("");
                if id.is_empty() && raw_mk.is_empty() {
                    return None;
                }
                let marker = if raw_mk.starts_with("LIPT_") || raw_mk.is_empty() {
                    raw_mk.to_string()
                } else {
                    format!("LIPT_{}", raw_mk)
                };
                Some(serde_json::json!({
                    "id": id,
                    "marker": marker,
                    "dimension": q.get("dimension").and_then(|v| v.as_str()).unwrap_or(""),
                    "prompt": q.get("prompt").and_then(|v| v.as_str()).unwrap_or(""),
                    "legal_marker": q.get("legal_marker").and_then(|v| v.as_str()).unwrap_or("")
                }))
            })
            .collect();
        out.insert("lipt_questions".to_string(), Value::Array(named_qs));
    }

    if let Some(gb) = val.get("golden_bridge") {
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
            ],
        ) {
            Value::Object(m) => m,
            _ => Map::new(),
        };
        if !caps.has_tax_engine && is_school {
            gbm.remove("exempt_umas_per_year");
        }
        if !gbm.contains_key("uma_year") {
            if let Some(root_yr) = val.get("uma_year").cloned() {
                gbm.insert("uma_year".to_string(), root_yr);
            }
        }
        out.insert("golden_bridge".to_string(), Value::Object(gbm));
    }
    Value::Object(out)
}

fn project_forensic_rules_list(val: Option<&Value>) -> Value {
    let arr = val.and_then(|v| v.as_array()).map(|a| a.as_slice()).unwrap_or(&[]);
    Value::Array(
        arr.iter()
            .filter_map(|r| {
                let id = r.get("id")?.clone();
                let mut obj = Map::new();
                obj.insert("id".to_string(), id);
                obj.insert(
                    "pattern_terms".to_string(),
                    r.get("pattern_terms").cloned().unwrap_or_else(|| Value::Array(vec![])),
                );
                obj.insert(
                    "replacement".to_string(),
                    r.get("replacement").cloned().unwrap_or_else(|| Value::String(String::new())),
                );
                obj.insert(
                    "statutory_basis".to_string(),
                    r.get("statutory_basis").cloned().unwrap_or_else(|| Value::String(String::new())),
                );
                Some(Value::Object(obj))
            })
            .collect(),
    )
}

fn project_term_rules_list(val: Option<&Value>, with_scopes: bool) -> Value {
    let arr = val.and_then(|v| v.as_array()).map(|a| a.as_slice()).unwrap_or(&[]);
    Value::Array(
        arr.iter()
            .filter_map(|r| {
                let id = r.get("id")?.clone();
                let mut obj = Map::new();
                obj.insert("id".to_string(), id);
                obj.insert(
                    "pattern_terms".to_string(),
                    r.get("pattern_terms").cloned().unwrap_or_else(|| Value::Array(vec![])),
                );
                obj.insert(
                    "guidance".to_string(),
                    r.get("guidance").cloned().unwrap_or_else(|| Value::String(String::new())),
                );
                if let Some(ug) = r.get("universal_guidance") {
                    obj.insert("universal_guidance".to_string(), ug.clone());
                }
                if with_scopes {
                    if let Some(scopes) = r.get("scopes") {
                        obj.insert("scopes".to_string(), scopes.clone());
                    }
                }
                Some(Value::Object(obj))
            })
            .collect(),
    )
}

/// Proyecta reglas Anti-DARVO, alertas blandas y triaje con contratos JSON nombrados SSOT.
pub fn project_ui_forensic_rules(val: &Value) -> (Value, Value, Value) {
    if val.is_array() {
        return (
            project_forensic_rules_list(Some(val)),
            Value::Array(Vec::new()),
            Value::Array(Vec::new()),
        );
    }
    (
        project_forensic_rules_list(val.get("rules")),
        project_term_rules_list(val.get("red_flag_terms"), false),
        project_term_rules_list(val.get("emergency_triage_terms"), true),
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
            "fiduciary_gate": { "node": 3, "label": "Fiduciario", "gate_type": "SOX_WHISTLEBLOWER", "deterrence_threshold": 0.85 },
            "sub_gates": [{ "id": "CORPORATE", "legal_citations": ["LFT 47"], "tax_guidance_text": "Guía OIC sin ISR" }],
            "legal_drawer": ["LFT 132", "NOM-035"],
            "lipt_questions": [
                { "id": "Q1", "marker": "LIPT_01", "dimension": "A", "prompt": "Grado", "legal_marker": "A1" }
            ],
            "lipt_catalog": [
                { "code": "01", "dimension": "A", "label": "Interrupción" }
            ],
            "golden_bridge": {
                "uma_daily_cents": 11731,
                "uma_year": 2026,
                "garden_leave_enabled": true,
                "rehire_clause_text": "Sin reinstalación",
                "bridge_body_html": "<div>IGNORED</div>"
            }
        });
        let proj = project_ui_profile(&profile);
        assert_eq!(proj["legal_drawer"]["citations"][0], "LFT 132");
        assert_eq!(proj["fiduciary_gate"]["gate_type"], "SOX_WHISTLEBLOWER");
        assert!(proj["fiduciary_gate"].get("deterrence_threshold").is_none());
        assert_eq!(proj["caps"]["rehire"], true);
        assert_eq!(proj["caps"]["isSchool"], false);
        assert!(proj["golden_bridge"].get("bridge_body_html").is_none());
        assert_eq!(proj["golden_bridge"]["uma_daily_cents"], 11731);
        assert_eq!(proj["golden_bridge"]["uma_year"], 2026);
        assert_eq!(proj["golden_bridge"]["garden_leave_enabled"], true);
        assert_eq!(proj["sub_gates"][0]["id"], "CORPORATE");
        assert_eq!(proj["sub_gates"][0]["tax_guidance_text"], "Guía OIC sin ISR");
        assert_eq!(proj["lipt_catalog"][0]["marker"], "LIPT_01");
        assert_eq!(proj["lipt_questions"][0]["id"], "Q1");
        assert_eq!(proj["caps"]["tax"], true);
        assert_eq!(proj["caps"]["liptCodes"], true);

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
        assert_eq!(sproj["caps"]["rehire"], false);
        assert_eq!(sproj["caps"]["isSchool"], true);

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
        assert_eq!(school_proj["kit_ventanilla"]["it_backup_checklist"][0], "Copia de mensajes");
        assert!(school_proj["kit_ventanilla"].get("acta_it_plantilla").is_none());
        assert_eq!(school_proj["caps"]["itChk"], true);
        assert_eq!(school_proj["caps"]["itActa"], false);
        assert_eq!(school_proj["caps"]["liptCodes"], false);
        assert_eq!(school_proj["caps"]["rehire"], false);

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
                { "id": "EM_PHYS", "scopes": ["all"], "pattern_terms": ["golpe"], "guidance": "911", "universal_guidance": "911 universal" }
            ]
        });
        let (fr, rf, em) = project_ui_forensic_rules(&rules);
        assert_eq!(fr[0]["id"], "RULE_INSULT");
        assert_eq!(fr[0]["statutory_basis"], "Art. 132-VI LFT");
        assert_eq!(rf[0]["id"], "RF_ABSOLUTE");
        assert_eq!(em[0]["id"], "EM_PHYS");
        assert_eq!(em[0]["universal_guidance"], "911 universal");
        assert_eq!(em[0]["scopes"][0], "all");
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
