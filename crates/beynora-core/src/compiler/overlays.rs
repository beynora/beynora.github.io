// crates/beynora-core/src/compiler/overlays.rs
// Validación y proyección de Overlays Jurisdiccionales delta + Compuerta Fail-Closed por vía pública (SLICE-124)

use crate::compiler::i18n_pack::LanguagePack;
use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct OverlayDescriptor {
    pub id: String,
    pub status: String,
    pub page_size: String,
    pub currency: String,
    pub locale: String,
    pub is_universal: bool,
}

const PUBLIC_SUBGATE_IDS: &[&str] = &["federal_merit", "public_referent", "public_ombud", "univ_pub", "public_oic"];
const FORBIDDEN_PUBLIC_PRIVATE_TERMS: &[&str] = &[
    "SOX",
    "D&O Liability",
    "Responsabilité Civile Dirigeants",
    "CGI art. 80",
    "Code du travail L1152",
    "C. trav. L1152",
    "סעיף 9(7א)",
    "ס' 9(7א)",
];

/// Compuerta fail-closed (patrón `legal/gate.py`): ninguna vía del sector público puede contener citas o seguros privados.
pub fn validate_public_subgates_fail_closed(corporate_profile: &Value, pack_slug: &str) -> Result<(), String> {
    let sub_gates = match corporate_profile.get("sub_gates").and_then(|v| v.as_array()) {
        Some(arr) => arr,
        None => return Ok(()),
    };
    for gate in sub_gates {
        let id = gate.get("id").and_then(|v| v.as_str()).unwrap_or("");
        if !PUBLIC_SUBGATE_IDS.iter().any(|p| p.eq_ignore_ascii_case(id)) {
            continue;
        }
        let serialized = gate.to_string();
        for forbidden in FORBIDDEN_PUBLIC_PRIVATE_TERMS {
            if serialized.contains(forbidden) {
                return Err(format!(
                    "Fail-closed overlay veto en '{}' sub_gate '{}': término privado prohibido '{}'",
                    pack_slug, id, forbidden
                ));
            }
        }
    }
    Ok(())
}

/// Construye descriptores de disponibilidad por Quine (Universal por defecto fuera de es-MX + Overlay nativo opt-in).
pub fn build_quine_overlay_meta(pack: &LanguagePack) -> (String, Vec<OverlayDescriptor>) {
    let default_jurisdiction = if pack.slug == "es-mx" {
        pack.jurisdiction_id.clone()
    } else {
        "UNIVERSAL".to_string()
    };
    let universal = OverlayDescriptor {
        id: "UNIVERSAL".to_string(),
        status: "universal_ready".to_string(),
        page_size: "A4".to_string(),
        currency: "NONE".to_string(),
        locale: pack.locale.clone(),
        is_universal: true,
    };
    let native = OverlayDescriptor {
        id: pack.jurisdiction_id.clone(),
        status: pack.status.clone(),
        page_size: pack.page_size.clone(),
        currency: pack.currency.clone(),
        locale: pack.locale.clone(),
        is_universal: false,
    };
    (default_jurisdiction, vec![universal, native])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_fail_closed_rejects_private_terms_in_public_subgate() {
        let bad = serde_json::json!({
            "sub_gates": [
                { "id": "public_referent", "legal_citations": ["CGI art. 80 duodecies"] }
            ]
        });
        assert!(validate_public_subgates_fail_closed(&bad, "fr-fr").is_err());

        let good = serde_json::json!({
            "sub_gates": [
                { "id": "public_referent", "legal_citations": ["CGFP L133-2 & Sapin II."] }
            ]
        });
        assert!(validate_public_subgates_fail_closed(&good, "fr-fr").is_ok());

        let bad_oic = serde_json::json!({
            "sub_gates": [
                { "id": "public_oic", "insurance_policy_type": "Póliza D&O Liability" }
            ]
        });
        assert!(validate_public_subgates_fail_closed(&bad_oic, "es-mx").is_err());
    }

    #[test]
    fn test_overlay_meta_defaults_universal_for_intl_and_mx_for_es_mx() {
        let mut mx = LanguagePack::default();
        mx.slug = "es-mx".to_string();
        let (def_mx, list_mx) = build_quine_overlay_meta(&mx);
        assert_eq!(def_mx, "MX");
        assert_eq!(list_mx.len(), 2);

        let mut us = LanguagePack::default();
        us.slug = "en-us".to_string();
        us.jurisdiction_id = "US".to_string();
        us.status = "draft_legal_review".to_string();
        let (def_us, _) = build_quine_overlay_meta(&us);
        assert_eq!(def_us, "UNIVERSAL");
    }
}
