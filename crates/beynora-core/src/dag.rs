// crates/beynora-core/src/dag.rs
// Sovereign Directed Acyclic Graph (DAG) for Causal Imputation & Admissibility
// 6-Node Reactive State Machine with Krene Fail-Fast Veto & Leymann Objective Bounds (ARB-BEYNORA-17)

use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};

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
    #[serde(default)]
    pub popperian_unanswered: bool,
    pub fiduciary_gate_active: bool,
    pub golden_bridge_accepted: bool,
    pub settlement_cents: u64,
    pub monthly_salary_cents: u64,
    pub tenure_years: f64,
    #[serde(default)]
    pub incident_date: Option<String>,
    #[serde(default)]
    pub sub_gate_id: Option<String>,
    #[serde(default)]
    pub available_sub_gates: Vec<String>,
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
            popperian_unanswered: false,
            fiduciary_gate_active: true,
            golden_bridge_accepted: true,
            settlement_cents: 0,
            monthly_salary_cents: 0,
            tenure_years: 1.0,
            incident_date: None,
            sub_gate_id: None,
            available_sub_gates: Vec::new(),
        }
    }
}

fn is_leap_year(year: i32) -> bool {
    (year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)
}

fn days_in_month(year: i32, month: u32) -> u32 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => if is_leap_year(year) { 29 } else { 28 },
        _ => 0,
    }
}

pub fn utc_today_ymd() -> (i32, u32, u32) {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let days = (secs / 86_400) as i64;
    let z = days + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let y = (yoe as i64) + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = (if mp < 10 { mp + 3 } else { mp - 9 }) as u32;
    let year = (y + if m <= 2 { 1 } else { 0 }) as i32;
    (year, m, d)
}

/// Validates strict `YYYY-MM-DD` Gregorian calendar date not exceeding `today_ymd` (zero external crates).
pub fn is_valid_non_future_iso_date(date_str: &str, today_ymd: (i32, u32, u32)) -> bool {
    let s = date_str.trim();
    if !s.is_ascii() {
        return false;
    }
    let b = s.as_bytes();
    if b.len() != 10 || b.get(4) != Some(&b'-') || b.get(7) != Some(&b'-') {
        return false;
    }
    let Some(Ok(year)) = s.get(0..4).map(str::parse::<i32>) else { return false; };
    let Some(Ok(month)) = s.get(5..7).map(str::parse::<u32>) else { return false; };
    let Some(Ok(day)) = s.get(8..10).map(str::parse::<u32>) else { return false; };
    if !(1..=12).contains(&month) || year < 1900 {
        return false;
    }
    let max_d = days_in_month(year, month);
    if day == 0 || day > max_d {
        return false;
    }
    (year, month, day) <= today_ymd
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct DagEvaluation {
    pub current_unlocked_node: DagNode,
    pub can_emit_cedula: bool,
    pub classification: DagClassification,
    pub fail_fast_reason: Option<String>,
    #[serde(default)]
    pub blocking_reasons: Vec<String>,
    #[serde(default)]
    pub node_completed: [bool; 5],
    #[serde(default)]
    pub popperian_unanswered: bool,
}

/// Evalúa el grafo acíclico dirigido usando la fecha UTC actual.
pub fn evaluate_dag(state: &DagState) -> DagEvaluation {
    evaluate_dag_on_date(state, utc_today_ymd())
}

/// Evalúa el grafo acíclico dirigido contra una fecha de referencia determinista (Ley del Veto Inmediato).
pub fn evaluate_dag_on_date(state: &DagState, today_ymd: (i32, u32, u32)) -> DagEvaluation {
    let classification = if state.leymann_weekly_freq && state.leymann_six_months {
        DagClassification::SystematicLipt5dAccredited
    } else {
        DagClassification::PreventiveEarlyWarning
    };

    let date_ok = state.has_certain_date
        && match state.incident_date.as_deref() {
            Some(d) => is_valid_non_future_iso_date(d, today_ymd),
            None => true,
        };

    let sub_gate_valid = if state.available_sub_gates.is_empty() {
        true
    } else {
        match state.sub_gate_id.as_deref().map(str::trim) {
            Some(id) if !id.is_empty() => state.available_sub_gates.iter().any(|g| g == id),
            _ => false,
        }
    };

    let node0_ok = !state.claimant_name.trim().is_empty()
        && !state.entity_name.trim().is_empty()
        && !state.evidence_channel.trim().is_empty()
        && date_ok
        && state.fact_description.trim().chars().count() >= 15;
    let node1_ok = !state.selected_markers.is_empty();
    let node2_ok = state.popperian_passed && !state.popperian_unanswered;
    let node3_ok = state.fiduciary_gate_active && sub_gate_valid;
    let node4_ok = state.golden_bridge_accepted;
    let node_completed = [node0_ok, node1_ok, node2_ok, node3_ok, node4_ok];

    let mut blocking_nodes: Vec<(DagNode, String)> = Vec::new();
    if !node0_ok {
        blocking_nodes.push((
            DagNode::Node0ObservableFact,
            "Para que este documento tenga valor fiduciario pleno, indica promovente/tutor, entidad destinataria, canal comprobable, fecha cierta y hechos objetivos (>= 15 caracteres).".to_string(),
        ));
    }
    if !node1_ok {
        blocking_nodes.push((
            DagNode::Node1Lipt5dMarkers,
            "Selecciona al menos una conducta observable (LIPT-5D) para tipificar la contingencia.".to_string(),
        ));
    }
    if !node2_ok {
        let pop_msg = if state.popperian_unanswered {
            "Responde las 4 preguntas objetivas para continuar."
        } else {
            "La criba de doble rasero no se satisfizo; la conducta aparenta ser un criterio general y no un trato hostil asimétrico."
        };
        blocking_nodes.push((DagNode::Node2PopperianFilter, pop_msg.to_string()));
    }
    if !node3_ok {
        let msg = if !sub_gate_valid {
            "Selecciona una vía fiduciaria (sub_gate) válida para el perfil activo."
        } else {
            "La compuerta fiduciaria del perfil debe permanecer activa para generar el apercibimiento."
        };
        blocking_nodes.push((DagNode::Node3FiduciaryGate, msg.to_string()));
    }
    if !node4_ok {
        blocking_nodes.push((
            DagNode::Node4GoldenBridge,
            "Activa la propuesta de salida pacífica (Puente de Oro / Medidas Cautelares) para emitir la Cédula.".to_string(),
        ));
    }

    if let Some((first_node, _)) = blocking_nodes.first() {
        let first_node = *first_node;
        let blocking_reasons: Vec<String> = blocking_nodes.into_iter().map(|(_, msg)| msg).collect();
        let fail_fast_reason = blocking_reasons.first().cloned();
        return DagEvaluation {
            current_unlocked_node: first_node,
            can_emit_cedula: false,
            classification,
            fail_fast_reason,
            blocking_reasons,
            node_completed,
            popperian_unanswered: state.popperian_unanswered,
        };
    }

    // Nodo 5: Cédula desbloqueada
    DagEvaluation {
        current_unlocked_node: DagNode::Node5PrintedCedula,
        can_emit_cedula: true,
        classification,
        fail_fast_reason: None,
        blocking_reasons: Vec::new(),
        node_completed,
        popperian_unanswered: false,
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

    #[test]
    fn test_gregorian_iso_date_and_future_veto() {
        let today = (2026, 12, 4);
        assert!(is_valid_non_future_iso_date("2024-02-29", today));
        assert!(!is_valid_non_future_iso_date("2025-02-29", today));
        assert!(!is_valid_non_future_iso_date("2026-12-05", today));
        assert!(!is_valid_non_future_iso_date("2026-02-30", today));
        assert!(!is_valid_non_future_iso_date("2026-12", today));

        let mut state = DagState::default();
        state.has_certain_date = true;
        state.fact_description = "Exclusión sistemática comprobada con minuta.".to_string();
        state.selected_markers = vec!["LIPT_12".to_string()];
        state.incident_date = Some("2026-12-10".to_string());
        let future_eval = evaluate_dag_on_date(&state, today);
        assert_eq!(future_eval.current_unlocked_node, DagNode::Node0ObservableFact);
        assert!(!future_eval.can_emit_cedula);

        state.incident_date = Some("2026-12-01".to_string());
        let ok_eval = evaluate_dag_on_date(&state, today);
        assert!(ok_eval.can_emit_cedula);
        assert!(ok_eval.blocking_reasons.is_empty());

        let mut multi = DagState::default();
        multi.available_sub_gates = vec!["corporate_sox".to_string()];
        multi.sub_gate_id = Some("invalido".to_string());
        let multi_eval = evaluate_dag_on_date(&multi, today);
        assert!(!multi_eval.can_emit_cedula);
        assert!(multi_eval.blocking_reasons.len() >= 3);
    }
}
