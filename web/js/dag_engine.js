// web/js/dag_engine.js
// Sovereign Directed Acyclic Graph (DAG) Mirror in JavaScript (arb-17)

import { t } from "./i18n.js";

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

export function evaluateDag(state) {
  const s = state || {};
  const g = (a, b, f = "") => s[a] ?? s[b] ?? f;
  const claimantName = String(g("claimantName", "claimant_name")).trim();
  const entityName = String(g("entityName", "entity_name")).trim();
  const evidenceChannel = String(g("evidenceChannel", "evidence_channel")).trim();
  const hasCertainDate = Boolean(g("hasCertainDate", "has_certain_date", false));
  const factDescription = String(g("factDescription", "fact_description")).trim();
  const rawMarkers = g("selectedMarkers", "selected_markers", []);
  const selectedMarkers = Array.isArray(rawMarkers) ? rawMarkers : [];
  const leymannWeekly = Boolean(g("leymannWeeklyFreq", "leymann_weekly_freq", false));
  const leymannSixMonths = Boolean(g("leymannSixMonths", "leymann_six_months", false));
  const popperianPassed = Boolean(g("popperianPassed", "popperian_passed", true));
  const fiduciaryGateActive = Boolean(g("fiduciaryGateActive", "fiduciary_gate_active", true));
  const goldenBridgeAccepted = Boolean(g("goldenBridgeAccepted", "golden_bridge_accepted", true));

  const classification =
    leymannWeekly && leymannSixMonths
      ? DagClassification.SystematicLipt5dAccredited
      : DagClassification.PreventiveEarlyWarning;

  const fail = (node, key) => ({ currentUnlockedNode: node, canEmitCedula: false, classification, failFastReason: t(key) });

  if (!claimantName || !entityName || !evidenceChannel || !hasCertainDate || Array.from(factDescription).length < 15) {
    return fail(DagNode.Node0ObservableFact, "f0");
  }
  if (selectedMarkers.length === 0) {
    return fail(DagNode.Node1Lipt5dMarkers, "f1");
  }
  if (!popperianPassed) {
    return fail(DagNode.Node2PopperianFilter, "f2");
  }
  if (!fiduciaryGateActive) {
    return fail(DagNode.Node3FiduciaryGate, "f3");
  }
  if (!goldenBridgeAccepted) {
    return fail(DagNode.Node4GoldenBridge, "f4");
  }

  return {
    currentUnlockedNode: DagNode.Node5PrintedCedula,
    canEmitCedula: true,
    classification,
    failFastReason: null
  };
}
