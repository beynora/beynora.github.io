// crates/beynora-core/src/dag.rs
// Sovereign Directed Acyclic Graph (DAG) for Causal Imputation & Admissibility
// 6-Node Reactive State Machine with Krene Fail-Fast Veto & Leymann Objective Bounds (ARB-BEYNORA-17)

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, Deserialize)]
pub enum DagNode {
    Node0ObservableFact,     // Personalidad jurídica, fecha cierta, canal comprobable, hechos
    Node1Lipt5dMarkers,      // Selección de marcadores observables de Leymann + cotas objetivas
    Node2PopperianFilter,    // Criba de doble rasero
    Node3FiduciaryGate,      // Compuerta institucional (D&O / CCF 1924)
    Node4GoldenBridge,       // Convenio fiduciario / Medidas cautelares
    Node5PrintedCedula,      // Emisión de hoja única Carta con QR + SHA-256
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DagClassification {
    SystematicLipt5dAccredited,
    PreventiveEarlyWarning,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct DagState {
    pub profile_id: String,
    #[serde(default)]
    pub claimant_name: String,
    #[serde(default)]
    pub entity_name: String,
    #[serde(default)]
    pub evidence_channel: String,
    pub has_certain_date: bool,
    pub fact_description: String,
    pub selected_markers: Vec<String>,
    #[serde(default)]
    pub leymann_weekly_freq: bool,
    #[serde(default)]
    pub leymann_six_months: bool,
    pub popperian_passed: bool,
    pub fiduciary_gate_active: bool,
    pub golden_bridge_accepted: bool,
    pub settlement_cents: u64,
    pub monthly_salary_cents: u64,
    pub tenure_years: f64,
}

impl Default for DagState {
    fn default() -> Self {
        Self {
            profile_id: "corporate_labor".to_string(),
            claimant_name: "Promovente Titular".to_string(),
            entity_name: "Entidad Destinataria".to_string(),
            evidence_channel: "Correo institucional".to_string(),
            has_certain_date: false,
            fact_description: String::new(),
            selected_markers: Vec::new(),
            leymann_weekly_freq: false,
            leymann_six_months: false,
            popperian_passed: true,
            fiduciary_gate_active: true,
            golden_bridge_accepted: true,
            settlement_cents: 0,
            monthly_salary_cents: 0,
            tenure_years: 1.0,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct DagEvaluation {
    pub current_unlocked_node: DagNode,
    pub can_emit_cedula: bool,
    pub classification: DagClassification,
    pub fail_fast_reason: Option<String>,
}

/// Evalúa el grafo acíclico dirigido y aplica la Ley del Veto Inmediato (Fail-Fast de Krene)
pub fn evaluate_dag(state: &DagState) -> DagEvaluation {
    let classification = if state.leymann_weekly_freq && state.leymann_six_months {
        DagClassification::SystematicLipt5dAccredited
    } else {
        DagClassification::PreventiveEarlyWarning
    };

    // Nodo 0: Personalidad jurídica mínima, fecha cierta, canal comprobable y hechos observables (>= 15 chars UTF-8)
    if state.claimant_name.trim().is_empty()
        || state.entity_name.trim().is_empty()
        || state.evidence_channel.trim().is_empty()
        || !state.has_certain_date
        || state.fact_description.trim().chars().count() < 15
    {
        return DagEvaluation {
            current_unlocked_node: DagNode::Node0ObservableFact,
            can_emit_cedula: false,
            classification,
            fail_fast_reason: Some(
                "Para que este documento tenga valor fiduciario pleno, indica promovente/tutor, entidad destinataria, canal comprobable, fecha cierta y hechos objetivos (>= 15 caracteres)."
                    .to_string(),
            ),
        };
    }

    // Nodo 1: Debe haber al menos un marcador LIPT-5D seleccionado
    if state.selected_markers.is_empty() {
        return DagEvaluation {
            current_unlocked_node: DagNode::Node1Lipt5dMarkers,
            can_emit_cedula: false,
            classification,
            fail_fast_reason: Some(
                "Selecciona al menos una conducta observable (LIPT-5D) para tipificar la contingencia."
                    .to_string(),
            ),
        };
    }

    // Nodo 2: Criba Popperiana de doble rasero
    if !state.popperian_passed {
        return DagEvaluation {
            current_unlocked_node: DagNode::Node2PopperianFilter,
            can_emit_cedula: false,
            classification,
            fail_fast_reason: Some(
                "La criba de doble rasero no se satisfizo; la conducta aparenta ser un criterio general y no un trato hostil asimétrico."
                    .to_string(),
            ),
        };
    }

    // Nodo 3: Compuerta fiduciaria institucional
    if !state.fiduciary_gate_active {
        return DagEvaluation {
            current_unlocked_node: DagNode::Node3FiduciaryGate,
            can_emit_cedula: false,
            classification,
            fail_fast_reason: Some(
                "La compuerta fiduciaria del perfil debe permanecer activa para generar el apercibimiento."
                    .to_string(),
            ),
        };
    }

    // Nodo 4: Puente de Oro / Medidas cautelares activadas
    if !state.golden_bridge_accepted {
        return DagEvaluation {
            current_unlocked_node: DagNode::Node4GoldenBridge,
            can_emit_cedula: false,
            classification,
            fail_fast_reason: Some(
                "Activa la propuesta de salida pacífica (Puente de Oro / Medidas Cautelares) para emitir la Cédula."
                    .to_string(),
            ),
        };
    }

    // Nodo 5: Cédula desbloqueada
    DagEvaluation {
        current_unlocked_node: DagNode::Node5PrintedCedula,
        can_emit_cedula: true,
        classification,
        fail_fast_reason: None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_fail_fast_when_missing_date() {
        let mut state = DagState::default();
        state.has_certain_date = false;
        state.fact_description = "Ocurrió un incidente verbal grave en oficina.".to_string();
        state.selected_markers = vec!["LIPT_03".to_string()];

        let eval = evaluate_dag(&state);
        assert_eq!(eval.current_unlocked_node, DagNode::Node0ObservableFact);
        assert!(!eval.can_emit_cedula);
        assert!(eval.fail_fast_reason.is_some());
    }

    #[test]
    fn test_fail_fast_when_missing_entity_or_claimant() {
        let mut state = DagState::default();
        state.has_certain_date = true;
        state.entity_name = " ".to_string();
        state.fact_description = "El día 10 de octubre de 2026 se me excluyó.".to_string();
        state.selected_markers = vec!["LIPT_12".to_string()];

        let eval = evaluate_dag(&state);
        assert_eq!(eval.current_unlocked_node, DagNode::Node0ObservableFact);
        assert!(!eval.can_emit_cedula);
    }

    #[test]
    fn test_fail_fast_when_missing_facts() {
        let mut state = DagState::default();
        state.has_certain_date = true;
        state.fact_description = "   ".to_string();
        state.selected_markers = vec!["LIPT_03".to_string()];

        let eval = evaluate_dag(&state);
        assert_eq!(eval.current_unlocked_node, DagNode::Node0ObservableFact);
        assert!(!eval.can_emit_cedula);
    }

    #[test]
    fn test_fail_fast_when_missing_lipt_markers() {
        let mut state = DagState::default();
        state.has_certain_date = true;
        state.fact_description = "El día 10 de octubre de 2026 el supervisor gritó.".to_string();
        state.selected_markers = vec![];

        let eval = evaluate_dag(&state);
        assert_eq!(eval.current_unlocked_node, DagNode::Node1Lipt5dMarkers);
        assert!(!eval.can_emit_cedula);
    }

    #[test]
    fn test_fail_fast_when_popperian_rejected() {
        let mut state = DagState::default();
        state.has_certain_date = true;
        state.fact_description = "Disputa ordinaria de bono anual aplicada a todo el equipo.".to_string();
        state.selected_markers = vec!["LIPT_38".to_string()];
        state.popperian_passed = false;

        let eval = evaluate_dag(&state);
        assert_eq!(eval.current_unlocked_node, DagNode::Node2PopperianFilter);
        assert!(!eval.can_emit_cedula);
    }

    #[test]
    fn test_fail_fast_when_fiduciary_gate_inactive() {
        let mut state = DagState::default();
        state.has_certain_date = true;
        state.fact_description = "Exclusión de reuniones operativas semanales.".to_string();
        state.selected_markers = vec!["LIPT_12".to_string()];
        state.fiduciary_gate_active = false;

        let eval = evaluate_dag(&state);
        assert_eq!(eval.current_unlocked_node, DagNode::Node3FiduciaryGate);
        assert!(!eval.can_emit_cedula);
    }

    #[test]
    fn test_dag_classification_preventive_vs_accredited() {
        let mut state = DagState::default();
        state.has_certain_date = true;
        state.fact_description = "El día 10 de octubre de 2026 se me notificó la exclusión del canal operativo.".to_string();
        state.selected_markers = vec!["LIPT_12".to_string()];

        let preventive = evaluate_dag(&state);
        assert!(preventive.can_emit_cedula);
        assert_eq!(preventive.classification, DagClassification::PreventiveEarlyWarning);

        state.leymann_weekly_freq = true;
        state.leymann_six_months = true;
        let accredited = evaluate_dag(&state);
        assert!(accredited.can_emit_cedula);
        assert_eq!(accredited.classification, DagClassification::SystematicLipt5dAccredited);
    }

    #[test]
    fn test_utf8_char_count_and_golden_bridge_gate() {
        let mut state = DagState::default();
        state.has_certain_date = true;
        state.selected_markers = vec!["LIPT_03".to_string()];

        // 14 'ñ' = 28 bytes UTF-8 pero < 15 caracteres reales -> debe detenerse en Nodo 0
        state.fact_description = "ñ".repeat(14);
        let short_utf8 = evaluate_dag(&state);
        assert_eq!(short_utf8.current_unlocked_node, DagNode::Node0ObservableFact);
        assert!(!short_utf8.can_emit_cedula);

        // 15 'ñ' -> pasa Nodo 0; con golden_bridge_accepted = false -> detiene en Nodo 4
        state.fact_description = "ñ".repeat(15);
        state.golden_bridge_accepted = false;
        let no_bridge = evaluate_dag(&state);
        assert_eq!(no_bridge.current_unlocked_node, DagNode::Node4GoldenBridge);
        assert!(!no_bridge.can_emit_cedula);
    }
}
