// crates/beynora-core/src/profile.rs
// Sovereign Declarative Profile Schema & Leymann LIPT-5D Type Oracle

use serde::{Deserialize, Serialize};

/// Tipado exhaustivo de los marcadores observables del Inventario de Terror Psicológico de Leymann (LIPT-5D).
/// Clasificados en sus 5 dimensiones ontológicas según Leymann (1990/1996) y ARB-21.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq, Hash)]
pub enum LeymannMarker {
    // Dimensión 1: Restricción de la Comunicación (LIPT 01-11)
    #[serde(rename = "LIPT_01")]
    SupervisorsRestrictSpeaking,
    #[serde(rename = "LIPT_02")]
    ColleaguesInterruptContinuously,
    #[serde(rename = "LIPT_03")]
    DegradingInstructions,
    #[serde(rename = "LIPT_04")]
    VerbalAbuseAndYelling,
    #[serde(rename = "LIPT_05")]
    ContinuousCriticismOfWork,
    #[serde(rename = "LIPT_06")]
    CriticismOfPrivateLife,
    #[serde(rename = "LIPT_07")]
    RelationalIsolation,
    #[serde(rename = "LIPT_08")]
    TerrorizingPhoneCalls,
    #[serde(rename = "LIPT_09")]
    VerbalThreats,
    #[serde(rename = "LIPT_10")]
    WrittenThreats,
    #[serde(rename = "LIPT_11")]
    RefusalOfContactAvoidance,

    // Dimensión 2: Aislamiento Social (LIPT 12-16)
    #[serde(rename = "LIPT_12")]
    ChannelExclusion,
    #[serde(rename = "LIPT_13")]
    AsymmetricRetaliation,
    #[serde(rename = "LIPT_14")]
    PhysicalRelocationAwayFromPeers,
    #[serde(rename = "LIPT_15")]
    ColleaguesForbiddenFromSpeaking,
    #[serde(rename = "LIPT_16")]
    IgnoredAsIfInvisible,

    // Dimensión 3: Desacreditación y Ataques a la Reputación (LIPT 17-31)
    #[serde(rename = "LIPT_17")]
    SlanderAndSpreadingRumors,
    #[serde(rename = "LIPT_18")]
    RidiculeOfDisabilityOrOrigin,
    #[serde(rename = "LIPT_19")]
    ImitationOfGesturesOrVoice,
    #[serde(rename = "LIPT_20")]
    AttacksOnReligiousOrPoliticalBeliefs,
    #[serde(rename = "LIPT_21")]
    MockeryOfNationality,
    #[serde(rename = "LIPT_22")]
    ForcedIntoHumiliatingTasks,
    #[serde(rename = "LIPT_23")]
    WorkJudgedWronglyAndMaliciously,
    #[serde(rename = "LIPT_24")]
    DecisionsQuestionedSystematically,
    #[serde(rename = "LIPT_25")]
    InsultingObsceneWords,
    #[serde(rename = "LIPT_26")]
    SexualInnuendoAndAdvances,
    #[serde(rename = "LIPT_27")]
    PublicReprimands,
    #[serde(rename = "LIPT_28")]
    SarcasticDerogatoryRemarks,
    #[serde(rename = "LIPT_29")]
    WithholdingCrucialInformation,
    #[serde(rename = "LIPT_30")]
    SettingUpImpossibleDeadlines,
    #[serde(rename = "LIPT_31")]
    FabricatedAccusations,

    // Dimensión 4: Degradación del Estatus Laboral (LIPT 32-39)
    #[serde(rename = "LIPT_32")]
    NoTasksAssignedEmptyDesk,
    #[serde(rename = "LIPT_33")]
    UselessMeaninglessTasks,
    #[serde(rename = "LIPT_34")]
    TasksFarBelowCompetence,
    #[serde(rename = "LIPT_35")]
    ContinuousNewDemoralizingTasks,
    #[serde(rename = "LIPT_36")]
    TasksExceedingCapabilityDesignedToFail,
    #[serde(rename = "LIPT_37")]
    DamagedEquipmentOrSabotage,
    #[serde(rename = "LIPT_38")]
    EconomicHarmOrWithheldPay,
    #[serde(rename = "LIPT_39")]
    DestructionOfPersonalProperty,

    // Dimensión 5: Amenazas a la Salud Física y Violencia (LIPT 40-45)
    #[serde(rename = "LIPT_40")]
    PhysicallyDemandingPunishmentWork,
    #[serde(rename = "LIPT_41")]
    PhysicalViolenceThreats,
    #[serde(rename = "LIPT_42")]
    UseOfPhysicalViolence,
    #[serde(rename = "LIPT_43")]
    CausingPhysicalIllnessOrHarm,
    #[serde(rename = "LIPT_44")]
    DegradingEvaluationByIncompetentProxy,
    #[serde(rename = "LIPT_45")]
    SexualAssaultOrAggression,

    #[serde(rename = "LIPT_OTHER")]
    OtherObservable(String),
}

/// Pregunta observable orientada a hechos fácticos (sin carga emocional)
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LiptQuestion {
    pub id: String,                     // Ej: "LIPT-12", "LIPT-13"
    pub marker: LeymannMarker,          // Identificador algebraico
    pub dimension: String,              // Dimensión ontológica
    pub prompt: String,                 // Texto formulado en lenguaje llano (Cowan <= 3)
    pub legal_marker: String,           // Código procesal impreso en la Cédula
}

/// Entrada del catálogo completo LIPT-5D (45 conductas en 5 dimensiones A–E)
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LiptCatalogEntry {
    pub marker: LeymannMarker,
    pub dimension: String,
    pub label: String,
}

/// Configuración de la compuerta fiduciaria y seguro civil
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct FiduciaryGateConfig {
    pub gate_type: String,              // "SOX_WHISTLEBLOWER" | "CIVIL_IN_VIGILANDO"
    pub primary_statute: String,        // Fundamento legal coercitivo
    pub insurance_policy_type: String,  // "Póliza D&O" | "Póliza RC Escolar"
    pub deterrence_threshold: f64,      // Umbral disuasorio Nagin (2013) >= 0.70
}

/// Parámetros del Puente de Oro para resolución cooperativa (Sun Tzu / Munger IC >= 0.80)
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct GoldenBridgeConfig {
    pub mechanism: String,              // "MUTUAL_AGREEMENT_SETTLEMENT"
    pub statutory_article: String,      // Ej. "Art. 53 Fracc. I LFT" o "Convenio Extrajudicial"
    #[serde(default)]
    pub uma_daily_cents: u64,           // Valor diario UMA en centavos enteros u64 (ej. 10857)
    #[serde(default)]
    pub exempt_umas_per_year: f64,      // Límite anual exento (90.0 en México)
    pub rehire_clause_text: String,     // Declaración de elegibilidad laboral
    pub garden_leave_enabled: bool,     // Cláusula de dispensa con goce de sueldo íntegro
    #[serde(default)]
    pub bridge_title: Option<String>,
    #[serde(default)]
    pub bridge_sheet_text: Option<String>,
    #[serde(default)]
    pub tax_guidance_text: Option<String>,
}

/// Sub-compuerta fiduciaria declarativa por tipo de institución (SOX / PyME STPS / Gobierno OIC)
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct SubGateConfig {
    pub id: String,
    pub label: String,
    pub primary_statute: String,
    pub cc_authority: String,
    pub clause_text: String,
    #[serde(default)]
    pub legal_citations: Vec<String>,
    #[serde(default)]
    pub prescription_warn_days: Option<u32>,
    #[serde(default)]
    pub oversight_basis: Option<String>,
    #[serde(default)]
    pub insurance_policy_type: Option<String>,
    #[serde(default)]
    pub tax_mode: Option<String>,
    #[serde(default)]
    pub bridge_sheet_text: Option<String>,
    #[serde(default)]
    pub tax_guidance_text: Option<String>,
}

/// Contenido jurídico colapsable para el Legal Drawer (<details>)
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LegalDrawerContent {
    pub summary_label: String,
    pub citations: Vec<String>,
}

/// Kit de Ventanilla Eipen para entrega física y contingencias
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Default)]
pub struct KitVentanilla {
    #[serde(default)]
    pub guion_45s: String,
    #[serde(default)]
    pub ruta_b_sepomex: String,
    #[serde(default)]
    pub anti_emboscada_regla: String,
    #[serde(default)]
    pub minuta_15m_plantilla: String,
    #[serde(default)]
    pub acta_it_plantilla: String,
    #[serde(default)]
    pub aviso_opsec_impresion: String,
    #[serde(default)]
    pub prebunks: Vec<String>,
    #[serde(default)]
    pub it_backup_checklist: Vec<String>,
}

fn default_tax_regime() -> String {
    "NONE".to_string()
}

fn default_uma_year() -> u32 {
    2026
}

/// Perfil procesal completo y desacoplado
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Profile {
    pub id: String,                     // "corporate_labor" | "k12_school_bullying"
    pub schema_version: String,          // "0.5.0"
    pub title: String,                  // Título formal legible
    pub jurisdiction_code: String,       // "MX-FED"
    #[serde(default = "default_tax_regime")]
    pub tax_regime: String,             // "MX_LISR_93" | "NONE"
    #[serde(default = "default_uma_year")]
    pub uma_year: u32,
    pub recipient_authority: String,    // Mesa de partes o representante legal
    pub cc_authority: String,           // Órgano fiduciario o de auditoría
    pub lipt_questions: Vec<LiptQuestion>,
    pub fiduciary_gate: FiduciaryGateConfig,
    pub golden_bridge: GoldenBridgeConfig,
    pub legal_drawer: LegalDrawerContent,
    #[serde(default)]
    pub popperian_questions: Vec<String>,
    #[serde(default)]
    pub sub_gates: Vec<SubGateConfig>,
    #[serde(default)]
    pub kit_ventanilla: Option<KitVentanilla>,
    #[serde(default)]
    pub lipt_catalog: Vec<LiptCatalogEntry>,
}

/// Contrato único de capacidades derivadas declarativamente del perfil (INV-BEY-01).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ProfileCapabilities {
    #[serde(rename = "tax")]
    pub has_tax_engine: bool,
    #[serde(rename = "calc")]
    pub has_settlement_calc: bool,
    #[serde(rename = "itActa")]
    pub has_it_acta: bool,
    #[serde(rename = "itChk")]
    pub has_it_backup_checklist: bool,
    #[serde(rename = "liptCodes")]
    pub has_lipt_codes: bool,
    #[serde(rename = "subGates")]
    pub has_sub_gates: bool,
    #[serde(rename = "rehire")]
    pub has_rehire_clause: bool,
    #[serde(rename = "isSchool")]
    pub is_school: bool,
}

impl ProfileCapabilities {
    /// Derivación determinista compartida entre compilación (`Value`) y modelo tipado (`Profile`).
    pub fn derive_fields(
        id: &str,
        tax_regime: &str,
        has_it_backup_checklist: bool,
        has_sub_gates: bool,
        rehire_clause_text: &str,
    ) -> Self {
        let is_school = id == "k12_school_bullying";
        Self {
            has_tax_engine: !is_school && tax_regime == "MX_LISR_93",
            has_settlement_calc: !is_school,
            has_it_acta: !is_school,
            has_it_backup_checklist,
            has_lipt_codes: !is_school,
            has_sub_gates,
            has_rehire_clause: !is_school && !rehire_clause_text.trim().is_empty(),
            is_school,
        }
    }

    pub fn from_json_value(val: &serde_json::Value) -> Self {
        let id = val.get("id").and_then(|v| v.as_str()).unwrap_or("");
        let tax_regime = val.get("tax_regime").and_then(|v| v.as_str()).unwrap_or("");
        let has_chk = val
            .get("kit_ventanilla")
            .and_then(|kv| kv.get("it_backup_checklist"))
            .and_then(|v| v.as_array())
            .is_some_and(|a| !a.is_empty());
        let has_sg = val
            .get("sub_gates")
            .and_then(|v| v.as_array())
            .is_some_and(|a| !a.is_empty());
        let rehire = val
            .get("golden_bridge")
            .and_then(|gb| gb.get("rehire_clause_text"))
            .and_then(|v| v.as_str())
            .unwrap_or("");
        Self::derive_fields(id, tax_regime, has_chk, has_sg, rehire)
    }
}

impl Profile {
    /// Deriva capacidades observables para que la UI no bifurque por heurísticas ad-hoc.
    #[cfg(test)]
    pub(crate) fn derive_capabilities(&self) -> ProfileCapabilities {
        let has_chk = self
            .kit_ventanilla
            .as_ref()
            .is_some_and(|kv| !kv.it_backup_checklist.is_empty());
        ProfileCapabilities::derive_fields(
            &self.id,
            &self.tax_regime,
            has_chk,
            !self.sub_gates.is_empty(),
            &self.golden_bridge.rehire_clause_text,
        )
    }

    /// Valida que el perfil cumpla los límites de validez de silicio y primeros principios
    pub fn validate(&self) -> Result<(), String> {
        if self.lipt_questions.is_empty() {
            return Err("El perfil debe contener al menos 1 pregunta LIPT observable".to_string());
        }
        if self.fiduciary_gate.deterrence_threshold < 0.70 {
            return Err(format!(
                "El umbral de disuasión fiduciaria {} es inferior al mínimo Nagin 2013 (0.70)",
                self.fiduciary_gate.deterrence_threshold
            ));
        }
        if self.tax_regime.eq_ignore_ascii_case("MX_LISR_93") && self.golden_bridge.uma_daily_cents == 0 {
            return Err("El valor de la UMA en centavos no puede ser cero en régimen MX_LISR_93".to_string());
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_leymann_marker_serialization() {
        let marker = LeymannMarker::ChannelExclusion;
        let json = serde_json::to_string(&marker).unwrap();
        assert_eq!(json, "\"LIPT_12\"");

        let deserialized: LeymannMarker = serde_json::from_str(&json).unwrap();
        assert_eq!(deserialized, LeymannMarker::ChannelExclusion);
    }

    #[test]
    fn test_profile_deserialization_and_validation() {
        let profile_json = r#"{
            "id": "corporate_labor_test",
            "schema_version": "0.5.0",
            "title": "Perfil de Prueba Laboral",
            "jurisdiction_code": "MX-FED",
            "recipient_authority": "Dirección General de Recursos Humanos",
            "cc_authority": "Comité de Auditoría y Prácticas Societarias (D&O)",
            "lipt_questions": [
                {
                    "id": "LIPT-12",
                    "marker": "LIPT_12",
                    "dimension": "Aislamiento Social",
                    "prompt": "¿Ha sido excluido de canales operativos?",
                    "legal_marker": "LIPT-12: Exclusión de comunicaciones"
                }
            ],
            "fiduciary_gate": {
                "gate_type": "SOX_WHISTLEBLOWER",
                "primary_statute": "Art. 51 LFT / SOX Sec. 301",
                "insurance_policy_type": "Póliza D&O",
                "deterrence_threshold": 0.75
            },
            "golden_bridge": {
                "mechanism": "MUTUAL_AGREEMENT_SETTLEMENT",
                "statutory_article": "Art. 53 Fracc. I LFT",
                "uma_daily_cents": 10857,
                "exempt_umas_per_year": 90.0,
                "rehire_clause_text": "Eligible for Rehire",
                "garden_leave_enabled": true
            },
            "legal_drawer": {
                "summary_label": "Fundamentación Fiduciaria",
                "citations": ["Ley Federal del Trabajo Art. 51", "Ley del ISR Art. 93 Fracc. XIII"]
            }
        }"#;

        let profile: Profile = serde_json::from_str(profile_json).expect("Error al deserializar perfil");
        assert_eq!(profile.id, "corporate_labor_test");
        assert_eq!(profile.lipt_questions.len(), 1);
        assert_eq!(profile.lipt_questions[0].marker, LeymannMarker::ChannelExclusion);
        assert!(profile.golden_bridge.garden_leave_enabled);
        assert!(profile.validate().is_ok());
    }

    #[test]
    fn test_profile_validation_rejects_subthreshold_deterrence() {
        let invalid_json = r#"{
            "id": "invalid_test",
            "schema_version": "0.5.0",
            "title": "Perfil Inválido",
            "jurisdiction_code": "MX-FED",
            "recipient_authority": "Ventanilla",
            "cc_authority": "Auditor",
            "lipt_questions": [{
                "id": "LIPT-01",
                "marker": "LIPT_01",
                "dimension": "Comunicación",
                "prompt": "Test",
                "legal_marker": "LIPT-01"
            }],
            "fiduciary_gate": {
                "gate_type": "SOX",
                "primary_statute": "LFT",
                "insurance_policy_type": "D&O",
                "deterrence_threshold": 0.50
            },
            "golden_bridge": {
                "mechanism": "MUTUAL",
                "statutory_article": "Art. 53",
                "uma_daily_cents": 10857,
                "exempt_umas_per_year": 90.0,
                "rehire_clause_text": "Rehire",
                "garden_leave_enabled": false
            },
            "legal_drawer": {
                "summary_label": "Drawer",
                "citations": []
            }
        }"#;

        let profile: Profile = serde_json::from_str(invalid_json).unwrap();
        assert!(profile.validate().is_err());
    }

    #[test]
    fn test_non_mx_profile_without_uma_and_mx_zero_uma_validation() {
        let non_mx_json = r#"{
            "id": "corporate_labor",
            "schema_version": "1.0.0",
            "title": "Workplace US",
            "jurisdiction_code": "US-FED",
            "tax_regime": "US_IRC_104_GUIDANCE",
            "recipient_authority": "HR",
            "cc_authority": "Audit Committee",
            "lipt_questions": [{
                "id": "LIPT-12",
                "marker": "LIPT_12",
                "dimension": "Isolation",
                "prompt": "Excluded?",
                "legal_marker": "LIPT-12"
            }],
            "fiduciary_gate": {
                "gate_type": "SOX_WHISTLEBLOWER",
                "primary_statute": "Title VII",
                "insurance_policy_type": "EPLI",
                "deterrence_threshold": 0.75
            },
            "golden_bridge": {
                "mechanism": "MUTUAL_AGREEMENT_SETTLEMENT",
                "statutory_article": "EEOC",
                "rehire_clause_text": "Neutral Reference",
                "garden_leave_enabled": true,
                "bridge_sheet_text": "Preservation demand"
            },
            "sub_gates": [{
                "id": "federal_merit",
                "label": "Federal / OSC",
                "primary_statute": "WPA",
                "cc_authority": "OSC",
                "clause_text": "Hold",
                "prescription_warn_days": 35,
                "oversight_basis": "WPA 5 U.S.C. 2302",
                "insurance_policy_type": ""
            }],
            "legal_drawer": {
                "summary_label": "Title VII",
                "citations": []
            }
        }"#;
        let non_mx: Profile = serde_json::from_str(non_mx_json).expect("Perfil no-MX válido sin uma_daily_cents");
        assert!(non_mx.validate().is_ok());
        assert_eq!(non_mx.sub_gates[0].prescription_warn_days, Some(35));
        let caps = non_mx.derive_capabilities();
        assert!(!caps.has_tax_engine);
        assert!(caps.has_settlement_calc);
        assert!(caps.has_sub_gates);

        let mx_zero_json = non_mx_json.replace("\"US_IRC_104_GUIDANCE\"", "\"MX_LISR_93\"");
        let mx_zero: Profile = serde_json::from_str(&mx_zero_json).unwrap();
        assert!(mx_zero.validate().is_err());
    }

    #[test]
    fn test_golden_cases_json_integrity() {
        let golden_cases_path = std::path::Path::new("../../tests/calibration_golden_cases.json");
        if golden_cases_path.exists() {
            let content = std::fs::read_to_string(golden_cases_path).expect("No se pudo leer golden cases json");
            let val: serde_json::Value = serde_json::from_str(&content).expect("JSON no válido");
            let cases = val.get("cases").and_then(|c| c.as_array()).expect("No array de cases");
            assert_eq!(cases.len(), 20, "Deben existir exactamente 20 casos canónicos");
        }
    }
}
