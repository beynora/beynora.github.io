// web/js/dag_engine.js
// Sovereign Directed Acyclic Graph (DAG) Mirror in JavaScript
// Espejo isomórfico 100% exacto de crates/beynora-core/src/dag.rs (ARB-BEYNORA-17)

export const DagNode = Object.freeze({
  Node0ObservableFact: "Node0ObservableFact",
  Node1Lipt5dMarkers: "Node1Lipt5dMarkers",
  Node2PopperianFilter: "Node2PopperianFilter",
  Node3FiduciaryGate: "Node3FiduciaryGate",
  Node4GoldenBridge: "Node4GoldenBridge",
  Node5PrintedCedula: "Node5PrintedCedula"
});

export const DagClassification = Object.freeze({
  SystematicLipt5dAccredited: "SystematicLipt5dAccredited",
  PreventiveEarlyWarning: "PreventiveEarlyWarning"
});

/**
 * Evalúa el grafo acíclico dirigido y aplica el Veto Inmediato (Fail-Fast de Krene).
 *
 * @param {object} state
 * @returns {{ currentUnlockedNode: string, canEmitCedula: boolean, classification: string, failFastReason: string|null }}
 */
export function evaluateDag(state) {
  const s = state || {};
  const claimantName = String(s.claimantName ?? s.claimant_name ?? "").trim();
  const entityName = String(s.entityName ?? s.entity_name ?? "").trim();
  const evidenceChannel = String(s.evidenceChannel ?? s.evidence_channel ?? "").trim();
  const hasCertainDate = Boolean(s.hasCertainDate ?? s.has_certain_date);
  const factDescription = String(s.factDescription ?? s.fact_description ?? "").trim();
  const selectedMarkers = Array.isArray(s.selectedMarkers ?? s.selected_markers)
    ? (s.selectedMarkers ?? s.selected_markers)
    : [];
  const leymannWeekly = Boolean(s.leymannWeeklyFreq ?? s.leymann_weekly_freq);
  const leymannSixMonths = Boolean(s.leymannSixMonths ?? s.leymann_six_months);
  const popperianPassed = Boolean(s.popperianPassed ?? s.popperian_passed ?? true);
  const fiduciaryGateActive = Boolean(s.fiduciaryGateActive ?? s.fiduciary_gate_active ?? true);
  const goldenBridgeAccepted = Boolean(s.goldenBridgeAccepted ?? s.golden_bridge_accepted ?? true);

  const classification =
    leymannWeekly && leymannSixMonths
      ? DagClassification.SystematicLipt5dAccredited
      : DagClassification.PreventiveEarlyWarning;

  if (!claimantName || !entityName || !evidenceChannel || !hasCertainDate || Array.from(factDescription).length < 15) {
    return {
      currentUnlockedNode: DagNode.Node0ObservableFact,
      canEmitCedula: false,
      classification,
      failFastReason:
        "Para que este documento tenga valor fiduciario pleno, indica promovente/tutor, entidad destinataria, canal comprobable, fecha cierta y hechos objetivos (>= 15 caracteres)."
    };
  }

  if (selectedMarkers.length === 0) {
    return {
      currentUnlockedNode: DagNode.Node1Lipt5dMarkers,
      canEmitCedula: false,
      classification,
      failFastReason:
        "Selecciona al menos una conducta observable (LIPT-5D) para tipificar la contingencia."
    };
  }

  if (!popperianPassed) {
    return {
      currentUnlockedNode: DagNode.Node2PopperianFilter,
      canEmitCedula: false,
      classification,
      failFastReason:
        "La criba de doble rasero no se satisfizo; la conducta aparenta ser un criterio general y no un trato hostil asimétrico."
    };
  }

  if (!fiduciaryGateActive) {
    return {
      currentUnlockedNode: DagNode.Node3FiduciaryGate,
      canEmitCedula: false,
      classification,
      failFastReason:
        "La compuerta fiduciaria del perfil debe permanecer activa para generar el apercibimiento."
    };
  }

  if (!goldenBridgeAccepted) {
    return {
      currentUnlockedNode: DagNode.Node4GoldenBridge,
      canEmitCedula: false,
      classification,
      failFastReason:
        "Activa la propuesta de salida pacífica (Puente de Oro / Medidas Cautelares) para emitir la Cédula."
    };
  }

  return {
    currentUnlockedNode: DagNode.Node5PrintedCedula,
    canEmitCedula: true,
    classification,
    failFastReason: null
  };
}
