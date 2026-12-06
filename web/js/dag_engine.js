// web/js/dag_engine.js
// Sovereign Directed Acyclic Graph (DAG) Mirror in JavaScript (arb-17, blockingReasons + subGate)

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

function resolveNode3BlockerReason(subGateId = "", subGateLabel = "") {
  const lbl = String(subGateLabel || "").trim();
  const base = t("f3");
  if (!lbl) return base;
  return subGateId ? `${base} (${lbl})` : base;
}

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
  const subGateId = String(g("subGate", "sub_gate_id", "")).trim();
  const subGateLabel = String(g("subGateLabel", "sub_gate_label", "")).trim();
  const rawAvail = g("availableSubGates", "available_sub_gates", []);
  const availableSubGates = Array.isArray(rawAvail) ? rawAvail.filter(Boolean) : [];
  const subGateValid = availableSubGates.length === 0 || (Boolean(subGateId) && availableSubGates.includes(subGateId));

  const classification =
    leymannWeekly && leymannSixMonths
      ? DagClassification.SystematicLipt5dAccredited
      : DagClassification.PreventiveEarlyWarning;

  const blockers = [];
  if (!claimantName || !entityName || !evidenceChannel || !hasCertainDate || Array.from(factDescription).length < 15) {
    blockers.push({ node: DagNode.Node0ObservableFact, reason: t("f0") });
  }
  if (selectedMarkers.length === 0) {
    blockers.push({ node: DagNode.Node1Lipt5dMarkers, reason: t("f1") });
  }
  if (!popperianPassed) {
    blockers.push({ node: DagNode.Node2PopperianFilter, reason: t("f2") });
  }
  if (!fiduciaryGateActive || !subGateValid) {
    blockers.push({ node: DagNode.Node3FiduciaryGate, reason: resolveNode3BlockerReason(subGateId, subGateLabel) });
  }
  if (!goldenBridgeAccepted) {
    blockers.push({ node: DagNode.Node4GoldenBridge, reason: t("f4") });
  }

  if (blockers.length > 0) {
    const blockingReasons = blockers.map((b) => b.reason);
    return {
      currentUnlockedNode: blockers[0].node,
      canEmitCedula: false,
      classification,
      failFastReason: blockingReasons[0],
      blockingReasons
    };
  }

  return {
    currentUnlockedNode: DagNode.Node5PrintedCedula,
    canEmitCedula: true,
    classification,
    failFastReason: null,
    blockingReasons: []
  };
}
