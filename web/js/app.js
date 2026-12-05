// web/js/app.js — Orquestador delgado Beynora v1.0.1 (Sistema 1 Puro · Apple HIG · C = 0 bits)

import { calculateFiduciaryTax, DEFAULT_UMA_DAILY_CENTS } from "./tax_calculator.js";
import { sanitizeForensicText, detectRedFlags, detectEmergencyTriage, evaluatePrescriptionAlert, isValidNonFutureIsoDate } from "./linter_forense.js";
import { evaluateDag, DagNode } from "./dag_engine.js";
import { canonicalizeAndHash, buildReceiptPayload, verifySealHash } from "./crypto_ots.js";
import { getPresetById } from "./presets.js";
import { initLanguageMeta, applyDomTranslations, t } from "./i18n.js";
import { renderNotarialSheet, renderSheetSeal, formatMxnFromCents } from "./sheet_renderer.js";
import { escapeHtml, activeProfileForScope, renderPresetPills, renderProfileControls } from "./inspector_ui.js";
import { bindStealthAndPanic } from "./stealth_overlay.js";
import { purgeAllLocalData } from "./telemetry.js";
import { isInAppBrowser, estimateSheetCapacity, measureSheetOverflow, applySheetCapacityUi } from "./print_guard.js";
import { bindEvents, resolveSubGate } from "./events_binder.js";

const $ = (id) => document.getElementById(id);

let renderSeq = 0;
let lastReceiptPayload = null;

const state = {
  ambito: "laboral",
  subGate: "",
  lang: "es",
  presetId: "G-01",
  promovente: "",
  entidad: "",
  rfc: "",
  domicilio: "",
  fecha: "",
  canal: "",
  hechosOriginales: "",
  hechosSanitizados: "",
  liptMarkers: [],
  liptOtherEnabled: false,
  liptOtherText: "",
  leymannWeekly: false,
  leymannSixMonths: false,
  popperianChecks: [true, true, true, true],
  goldenBridgeAccepted: true,
  antiguedad: 3,
  salarioMensual: 30000,
  finiquitoPropuesto: 180000,
  umaDiariaPesos: (typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__) ? DEFAULT_UMA_DAILY_CENTS / 100 : 0,
  digestSha256: "0".repeat(64),
  esValido: false
};

function activeProfile() {
  return activeProfileForScope(state.ambito);
}

document.addEventListener("DOMContentLoaded", () => {
  const meta = initLanguageMeta();
  state.lang = meta.code || "es";
  applyDomTranslations(state.lang);
  if (window.self !== window.top) {
    const ib = $("iframeBlockBanner");
    if (ib) {
      ib.textContent = `⛔ ${t("iframeBlockedWarning")}`;
      ib.classList.remove("hidden");
    }
    $("workspaceS1")?.classList.add("hidden");
    return;
  }
  if (isInAppBrowser()) {
    const wb = $("webviewBanner");
    if (wb) {
      wb.textContent = `⚠️ ${t("webviewWarning")}`;
      wb.classList.remove("hidden");
    }
  }
  renderPresetPills({ wrap: $("presetPills"), presetId: state.presetId, onSelect: loadPreset });
  bindEvents(
    $,
    state,
    activeProfile,
    syncInputsFromState,
    updateScopeUi,
    recalculateAll,
    updateVerifySealStatus,
    clearVolatileStateSync,
    () => lastReceiptPayload,
    TXT_FIELD_MAP,
    NUM_FIELD_MAP
  );
  bindStealthAndPanic({ onPanicPurge: executePanicPurge });
  loadPreset("G-01");
});

function loadPreset(id) {
  const p = getPresetById(id);
  state.presetId = p.id;
  state.ambito = p.ambito;
  const prof = activeProfile();
  state.subGate = p.ambito === "laboral" ? resolveSubGate(prof, p.subGate) : "";
  state.promovente = p.promovente;
  state.entidad = p.entidad;
  state.rfc = p.rfc;
  state.domicilio = p.domicilio || "";
  state.fecha = p.fecha;
  state.canal = p.canal;
  state.hechosOriginales = p.hechos;
  state.liptMarkers = [...(p.liptMarkers || [])];
  state.liptOtherEnabled = false;
  state.liptOtherText = "";
  state.leymannWeekly = Boolean(p.leymannWeekly);
  state.leymannSixMonths = Boolean(p.leymannSixMonths);
  const qLen = prof?.popperian_questions?.length || 4;
  const fallbackChecks = Array(qLen).fill(true);
  state.popperianChecks = [...(p.popperianChecks || fallbackChecks)].slice(0, qLen);
  while (state.popperianChecks.length < qLen) state.popperianChecks.push(true);
  state.goldenBridgeAccepted = true;
  state.antiguedad = p.antiguedad;
  state.salarioMensual = p.salarioMensual;
  state.finiquitoPropuesto = p.finiquitoPropuesto;
  const defaultUmaCents = (typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__) ? DEFAULT_UMA_DAILY_CENTS : 0;
  state.umaDiariaPesos = (prof?.golden_bridge?.uma_daily_cents || defaultUmaCents) / 100;

  document.querySelectorAll(".preset-pill").forEach((b) => b.classList.toggle("active", b.dataset.preset === p.id));
  syncInputsFromState();
  updateScopeUi();
  recalculateAll();
}

const TXT_FIELD_MAP = "Promovente:promovente,Entidad:entidad,Rfc:rfc,Domicilio:domicilio,Fecha:fecha,Canal:canal,Hechos:hechosOriginales,LiptOther:liptOtherText".split(",").map((s) => s.split(":"));
const NUM_FIELD_MAP = [["Antiguedad", "antiguedad", 0], ["Salario", "salarioMensual", 0], ["Finiquito", "finiquitoPropuesto", 0], ["Uma", "umaDiariaPesos", 1]];

function syncInputsFromState() {
  const setVal = (id, v) => { const el = $(id); if (el) el.value = v; };
  const setChk = (id, v) => { const el = $(id); if (el) { el.checked = v; el.closest(".touch-check-card")?.classList.toggle("checked", v); } };
  TXT_FIELD_MAP.forEach(([id, k]) => setVal("input" + id, state[k]));
  NUM_FIELD_MAP.forEach(([id, k]) => setVal("input" + id, state[k]));
  $("inputLiptOther")?.classList.toggle("hidden", !state.liptOtherEnabled);
  setChk("chkLiptOther", state.liptOtherEnabled);
  setChk("chkLeymannWeekly", state.leymannWeekly);
  setChk("chkLeymannSixMonths", state.leymannSixMonths);
  setChk("chkGoldenBridge", state.goldenBridgeAccepted);
}

function updateScopeUi() {
  const isLabor = state.ambito === "laboral";
  $("btnScopeLaboral")?.classList.toggle("active", isLabor);
  $("btnScopeEscolar")?.classList.toggle("active", !isLabor);
  $("laboralSubGate")?.classList.toggle("hidden", !isLabor);
  document.querySelectorAll(".subgate-btn").forEach((b) => b.classList.toggle("active", b.dataset.subgate === state.subGate));
  $("laboralBridgeSection")?.classList.toggle("hidden", !isLabor);
  $("escolarBridgeSection")?.classList.toggle("hidden", isLabor);

  const lblProm = $("lblPromovente");
  const lblEnt = $("lblEntidad");
  if (lblProm) lblProm.textContent = t(isLabor ? "lp" : "sp", state.lang);
  if (lblEnt) lblEnt.textContent = t(isLabor ? "le" : "se", state.lang);

  const prof = activeProfile();
  const isMxTax = isLabor && prof?.tax_regime === "MX_LISR_93";
  $("umaFieldWrap")?.classList.toggle("hidden", !isMxTax);
  $("satBreakdownWrap")?.classList.toggle("hidden", !isMxTax);
  const gBox = $("laboralTaxGuidance");
  if (gBox) {
    const txt = prof?.golden_bridge?.tax_guidance_text || "";
    gBox.textContent = (!isMxTax && isLabor) ? txt : "";
    gBox.classList.toggle("hidden", isMxTax || !txt);
  }
  const sBadge = $("sec3LaborBadge");
  if (sBadge) sBadge.classList.toggle("hidden", !isMxTax);

  const subGates = Array.isArray(prof?.sub_gates) ? prof.sub_gates : [];
  document.querySelectorAll(".subgate-btn").forEach((btn, idx) => {
    const sg = subGates[idx];
    btn.classList.toggle("hidden", !sg);
    if (sg) {
      btn.dataset.subgate = sg.id;
      btn.textContent = sg.label;
      btn.classList.toggle("active", sg.id === state.subGate);
    }
  });

  $("btnCopyActaIt")?.classList.toggle("hidden", !isLabor);
  $("fbExencionWrap")?.classList.toggle("hidden", !isMxTax);

  renderProfileControls({ profile: prof, state, onChange: recalculateAll });
}

function updateVerifySealStatus() {
  const input = $("inputVerifyHash")?.value || "";
  const out = $("verifySealResult");
  if (!out) return;
  if (!input.trim()) {
    out.textContent = "";
    return;
  }
  const res = verifySealHash(state.digestSha256, input);
  out.textContent = res.valid ? t("verifySealMatch") : t("verifySealMismatch");
}

async function recalculateAll() {
  const mySeq = ++renderSeq;
  const prof = activeProfile();
  const isLabor = state.ambito === "laboral";
  const linterRes = sanitizeForensicText(state.hechosOriginales);
  state.hechosSanitizados = linterRes.sanitized;

  const pill = $("linterPill");
  if (pill) {
    pill.classList.toggle("active", linterRes.replacementsCount > 0);
    if (linterRes.replacementsCount > 0) pill.textContent = t("la", state.lang).replace("{n}", String(linterRes.replacementsCount));
  }

  const allMarkers = [...state.liptMarkers];
  if (state.liptOtherEnabled && state.liptOtherText?.trim()) {
    allMarkers.push(`LIPT_OTHER:${state.liptOtherText.trim()}`);
  }

  const dateAlert = evaluatePrescriptionAlert({ fechaStr: state.fecha, isLabor });
  const dateBox = $("dateAlertBox");
  if (dateBox) {
    dateBox.classList.toggle("hidden", !dateAlert);
    dateBox.textContent = dateAlert ? dateAlert.message : "";
  }

  const emergencyHits = detectEmergencyTriage(state.hechosSanitizados, { selectedMarkers: allMarkers });
  const emBox = $("emergencyTriageBox");
  if (emBox) {
    emBox.classList.toggle("hidden", !emergencyHits.length);
    emBox.innerHTML = emergencyHits.map((r) => `🚨 <b>[${escapeHtml(r.term)}]</b> ${escapeHtml(r.guidance)}`).join("<br>");
  }

  const redFlags = detectRedFlags(state.hechosSanitizados);
  const rfBox = $("redFlagBox");
  if (rfBox) {
    rfBox.classList.toggle("hidden", !redFlags.length);
    rfBox.innerHTML = redFlags.map((r) => `⚠️ <b>"${escapeHtml(r.term)}"</b>: ${escapeHtml(r.guidance)}`).join("<br>");
  }

  const capacity = estimateSheetCapacity({
    hechos: state.hechosSanitizados,
    markersCount: allMarkers.length,
    isLabor
  });
  const sheetEl = $("cedulaDocument");
  let forceCompact = Boolean(capacity.shouldCompact);
  if (sheetEl) sheetEl.classList.toggle("sheet-compact", forceCompact);

  let tax = null;
  if ((typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__) && state.ambito === "laboral" && prof.tax_regime === "MX_LISR_93") {
    tax = calculateFiduciaryTax({
      settlementCents: Math.round(state.finiquitoPropuesto * 100),
      monthlySalaryCents: Math.round(state.salarioMensual * 100),
      tenureYears: state.antiguedad,
      umaDailyCents: Math.round(state.umaDiariaPesos * 100)
    });
    const setTxt = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    setTxt("lblFiscalExempt", formatMxnFromCents(tax.exemptAmountCents, state.lang));
    setTxt("lblFiscalTaxable", formatMxnFromCents(tax.taxableBaseCents, state.lang));
    setTxt(
      "lblFiscalIsr",
      tax.missingSalaryBasis
        ? t("missingSalaryIsr", state.lang)
        : `${formatMxnFromCents(tax.estimatedTaxCents, state.lang)} (${tax.effectiveTaxRatePercent}%)`
    );
    setTxt("lblFiscalNet", tax.missingSalaryBasis ? t("missingSalaryNet", state.lang) : formatMxnFromCents(tax.projectedNetCents, state.lang));
    const total = tax.totalSettlementCents || 1;
    const exemptPct = Math.round((tax.exemptAmountCents / total) * 100);
    if ($("barExempt")) $("barExempt").style.width = `${exemptPct}%`;
    if ($("barTaxable")) $("barTaxable").style.width = `${100 - exemptPct}%`;
  } else if (state.ambito === "laboral") {
    tax = {
      missingSalaryBasis: true,
      totalSettlementCents: Math.round(state.finiquitoPropuesto * 100),
      exemptAmountCents: 0
    };
  }

  const dagEval = evaluateDag({
    profileId: prof.id,
    claimantName: state.promovente,
    entityName: state.entidad,
    evidenceChannel: state.canal,
    hasCertainDate: isValidNonFutureIsoDate(state.fecha),
    factDescription: state.hechosSanitizados,
    selectedMarkers: allMarkers,
    leymannWeeklyFreq: state.leymannWeekly,
    leymannSixMonths: state.leymannSixMonths,
    popperianPassed: state.popperianChecks.every(Boolean),
    fiduciaryGateActive: true,
    goldenBridgeAccepted: state.goldenBridgeAccepted
  });

  const stepMap = {
    [DagNode.Node0ObservableFact]: 1,
    [DagNode.Node1Lipt5dMarkers]: 2,
    [DagNode.Node2PopperianFilter]: 3,
    [DagNode.Node3FiduciaryGate]: 4,
    [DagNode.Node4GoldenBridge]: 4,
    [DagNode.Node5PrintedCedula]: 5
  };
  if ($("dagProgress")) $("dagProgress").textContent = t("st", state.lang).replace("{n}", String(stepMap[dagEval.currentUnlockedNode] || 1));

  state.esValido = dagEval.canEmitCedula;
  if ($("btnSignAndPrint")) $("btnSignAndPrint").disabled = !state.esValido;
  if ($("btnDownloadReceiptJson")) $("btnDownloadReceiptJson").disabled = !state.esValido;

  const badge = $("integrityBadge");
  if (badge) {
    badge.className = state.esValido ? "integrity-status-badge ready" : "integrity-status-badge";
    badge.textContent = state.esValido ? t("integrityBadgeComplete", state.lang) : (dagEval.failFastReason || t("integrityBadgeIncomplete", state.lang));
  }

  renderNotarialSheet({ state, profile: prof, dagEval, tax });

  const payload = buildReceiptPayload({
    scope: state.ambito,
    subGate: isLabor ? state.subGate : "",
    date: state.fecha,
    claimantName: state.promovente,
    entityName: state.entidad,
    rfc: state.rfc,
    domicilio: state.domicilio,
    evidenceChannel: state.canal,
    factsDigest: state.hechosSanitizados,
    classification: dagEval.classification,
    liptMarkers: allMarkers,
    tenureYears: isLabor ? state.antiguedad : 0,
    settlementProposedCents: tax ? tax.totalSettlementCents : 0,
    exemptCents: tax ? tax.exemptAmountCents : 0,
    goldenBridgeAccepted: state.goldenBridgeAccepted
  });
  lastReceiptPayload = payload;
  const digest = await canonicalizeAndHash(payload);
  if (mySeq !== renderSeq) return;
  state.digestSha256 = digest;
  renderSheetSeal({ digestSha256: digest, scope: state.ambito, fecha: state.fecha });
  updateVerifySealStatus();

  let isRealOverflow = measureSheetOverflow(sheetEl);
  if (isRealOverflow && !forceCompact) {
    forceCompact = true;
    if (sheetEl) sheetEl.classList.add("sheet-compact");
    isRealOverflow = measureSheetOverflow(sheetEl);
  }
  applySheetCapacityUi({
    capacity,
    forceCompact,
    isRealOverflow,
    sheetEl,
    barEl: $("sheetCapacityBar"),
    labelEl: $("sheetCapacityLabel"),
    warnEl: $("prePrintOverflowWarn"),
    confirmBtnEl: $("btnConfirmPrint")
  });
}

function clearVolatileStateSync() {
  renderSeq++;
  lastReceiptPayload = null;
  document.querySelectorAll("dialog[open]").forEach((d) => d.close?.());
  Object.assign(state, {
    promovente: "", entidad: "", rfc: "", domicilio: "", fecha: "", canal: "",
    hechosOriginales: "", hechosSanitizados: "", liptMarkers: [],
    liptOtherEnabled: false, liptOtherText: "",
    leymannWeekly: false, leymannSixMonths: false, popperianChecks: [false, false, false, false],
    goldenBridgeAccepted: true, antiguedad: 0, salarioMensual: 0, finiquitoPropuesto: 0,
    digestSha256: "0".repeat(64), esValido: false
  });
  if ($("evidenceFileHashStatus")) $("evidenceFileHashStatus").textContent = "";
  if ($("inputVerifyHash")) $("inputVerifyHash").value = "";
  if ($("verifySealResult")) $("verifySealResult").textContent = "";
  if ($("minutaCopyStatus")) $("minutaCopyStatus").textContent = "";
  if ($("btnSignAndPrint")) $("btnSignAndPrint").disabled = true;
  if ($("btnDownloadReceiptJson")) $("btnDownloadReceiptJson").disabled = true;
  "sheetPromovente,sheetDestinatario,sheetCanal,sheetFacts,sheetMarkersList,sheetGoldenBridge,sheetQrContainer".split(",").forEach((id) => {
    const el = $(id);
    if (el) el.innerHTML = "";
  });
  if ($("sheetSha256")) $("sheetSha256").textContent = "0".repeat(64);
  "dateAlertBox,emergencyTriageBox,redFlagBox".split(",").forEach((id) => $(id)?.classList.add("hidden"));
  $("linterPill")?.classList.remove("active");
  syncInputsFromState();
}

function executePanicPurge() {
  purgeAllLocalData();
  clearVolatileStateSync();
  updateScopeUi();
  recalculateAll();
}
