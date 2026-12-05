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
    let is_school = val.get("id").and_then(|v| v.as_str()) == Some("k12_school_bullying");
    let keys: &[&str] = if is_school {
        &[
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
        ]
    } else {
        &[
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
        ]
    };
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
    if let Some(qs) = val.get("lipt_questions").and_then(|v| v.as_array()) {
        let projected = qs
            .iter()
            .map(|q| pick_keys(q, &["id", "marker", "dimension", "prompt", "legal_marker"]))
            .collect();
        out.insert("lipt_questions".to_string(), Value::Array(projected));
    }
    if let Some(gb) = val.get("golden_bridge") {
        let is_mx_tax = val.get("tax_regime").and_then(|v| v.as_str()) == Some("MX_LISR_93");
        let is_school = val.get("id").and_then(|v| v.as_str()) == Some("k12_school_bullying");
        let mut gbm = match pick_keys(
            gb,
            &[
                "uma_daily_cents",
                "uma_year",
                "garden_leave_enabled",
                "rehire_clause_text",
                "tax_guidance_text",
                "bridge_title",
                "bridge_body_html",
            ],
        ) {
            Value::Object(m) => m,
            _ => Map::new(),
        };
        if is_school {
            gbm.remove("rehire_clause_text");
        }
        if !is_mx_tax {
            gbm.remove("uma_daily_cents");
            gbm.remove("uma_year");
        } else if gbm.get("uma_daily_cents").and_then(|v| v.as_u64()) == Some(11731) {
            gbm.remove("uma_daily_cents");
        }
        out.insert("golden_bridge".to_string(), Value::Object(gbm));
    }
    Value::Object(out)
}

fn project_rule_list(val: Option<&Value>, keys: &[&str]) -> Value {
    let arr = val.and_then(|v| v.as_array()).map(|a| a.as_slice()).unwrap_or(&[]);
    Value::Array(arr.iter().map(|r| pick_keys(r, keys)).collect())
}

/// Proyecta reglas Anti-DARVO preservando `id` y `statutory_basis` para explicación bajo demanda.
pub fn project_ui_forensic_rules(val: &Value) -> (Value, Value, Value) {
    if val.is_array() {
        return (
            project_rule_list(Some(val), &["id", "pattern_terms", "replacement", "statutory_basis"]),
            Value::Array(Vec::new()),
            Value::Array(Vec::new()),
        );
    }
    (
        project_rule_list(
            val.get("rules"),
            &["id", "pattern_terms", "replacement", "statutory_basis"],
        ),
        project_rule_list(val.get("red_flag_terms"), &["id", "pattern_terms", "guidance"]),
        project_rule_list(
            val.get("emergency_triage_terms"),
            &["id", "pattern_terms", "guidance"],
        ),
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
        assert!(proj.get("legal_drawer").is_some(), "legal_drawer base debe conservarse con sub_gates");
        assert!(proj.get("fiduciary_gate").is_some(), "fiduciary_gate debe proyectarse");
        assert!(proj.get("lipt_catalog").is_some(), "lipt_catalog 5D debe proyectarse");
        assert_eq!(proj["lipt_questions"][0]["dimension"], "A");
        assert_eq!(proj["golden_bridge"]["uma_year"], 2026);
        assert_eq!(proj["golden_bridge"]["garden_leave_enabled"], true);

        let rules = serde_json::json!({
            "rules": [
                {
                    "id": "RULE_INSULT",
                    "pattern_terms": ["es un idiota"],
                    "replacement": "incurre en conducta improcedente",
                    "statutory_basis": "Art. 132-VI LFT"
                }
            ]
        });
        let (fr, _, _) = project_ui_forensic_rules(&rules);
        assert_eq!(fr[0]["id"], "RULE_INSULT");
        assert_eq!(fr[0]["statutory_basis"], "Art. 132-VI LFT");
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
