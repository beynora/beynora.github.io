// web/js/app.js — Orquestador delgado Beynora v0.9 (Sistema 1 Puro · Apple HIG · C = 0 bits)

import { calculateFiduciaryTax, DEFAULT_UMA_DAILY_CENTS } from "./tax_calculator.js";
import { sanitizeForensicText, detectRedFlags, detectEmergencyTriage, evaluatePrescriptionAlert, isValidNonFutureIsoDate } from "./linter_forense.js";
import { evaluateDag, DagNode } from "./dag_engine.js";
import { canonicalizeAndHash, buildReceiptPayload, computeFileSha256, verifySealHash, verifyReceiptJsonBundle, downloadCanonicalReceiptJson } from "./crypto_ots.js";
import { getPresetById } from "./presets.js";
import { initLanguageMeta, applyDomTranslations, t } from "./i18n.js";
import { renderNotarialSheet, renderSheetSeal, formatMxnFromCents } from "./sheet_renderer.js";
import { escapeHtml, activeProfileForScope, renderPresetPills, renderProfileControls } from "./inspector_ui.js";
import { bindStealthAndPanic } from "./stealth_overlay.js";
import { recordAnonymousOutcome, downloadAnonymousTelemetryJson, purgeAllLocalData } from "./telemetry.js";
import {
  isInAppBrowser,
  estimateSheetCapacity,
  measureSheetOverflow,
  applySheetCapacityUi,
  bindPrePrintModal,
  buildMinuta15m,
  buildActaIt,
  copyTextToClipboard
} from "./print_guard.js";

const $ = (id) => document.getElementById(id);

let renderSeq = 0;
let lastReceiptPayload = null;

const state = {
  ambito: "laboral",
  subGate: "corporate_sox",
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
  umaDiariaPesos: DEFAULT_UMA_DAILY_CENTS / 100,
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
  bindEvents();
  bindStealthAndPanic({ onPanicPurge: executePanicPurge });
  loadPreset("G-01");
});

function loadPreset(id) {
  const p = getPresetById(id);
  state.presetId = p.id;
  state.ambito = p.ambito;
  state.subGate = p.ambito === "laboral" ? (p.subGate || "corporate_sox") : "";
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
  const qLen = activeProfile()?.popperian_questions?.length || 4;
  const fallbackChecks = Array(qLen).fill(true);
  state.popperianChecks = [...(p.popperianChecks || fallbackChecks)].slice(0, qLen);
  while (state.popperianChecks.length < qLen) state.popperianChecks.push(true);
  state.goldenBridgeAccepted = true;
  state.antiguedad = p.antiguedad;
  state.salarioMensual = p.salarioMensual;
  state.finiquitoPropuesto = p.finiquitoPropuesto;
  state.umaDiariaPesos = (activeProfile()?.golden_bridge?.uma_daily_cents || DEFAULT_UMA_DAILY_CENTS) / 100;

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

function bindEvents() {
  [["btnScopeLaboral", "laboral"], ["btnScopeEscolar", "escolar"]].forEach(([id, scope]) =>
    $(id)?.addEventListener("click", () => {
      state.ambito = scope;
      state.subGate = scope === "laboral" ? (state.subGate || "corporate_sox") : "";
      state.liptMarkers = [];
      state.liptOtherEnabled = false;
      state.liptOtherText = "";
      syncInputsFromState();
      updateScopeUi();
      recalculateAll();
    })
  );

  document.querySelectorAll(".subgate-btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.subGate = btn.dataset.subgate || "corporate_sox";
      document.querySelectorAll(".subgate-btn").forEach((b) => b.classList.toggle("active", b === btn));
      recalculateAll();
    })
  );

  TXT_FIELD_MAP.forEach(([id, key]) => $("input" + id)?.addEventListener("input", (e) => { state[key] = e.target.value; recalculateAll(); }));

  NUM_FIELD_MAP.forEach(([id, key, min]) => $("input" + id)?.addEventListener("input", (e) => {
    const val = parseFloat(e.target.value);
    state[key] = Number.isFinite(val) ? Math.max(min, val) : min;
    recalculateAll();
  }));

  [["chkLeymannWeekly", "leymannWeekly"], ["chkLeymannSixMonths", "leymannSixMonths"], ["chkGoldenBridge", "goldenBridgeAccepted"]].forEach(([id, key]) =>
    $(id)?.addEventListener("change", (e) => {
      state[key] = e.target.checked;
      e.target.closest(".touch-check-card")?.classList.toggle("checked", e.target.checked);
      recalculateAll();
    })
  );

  $("chkLiptOther")?.addEventListener("change", (e) => {
    state.liptOtherEnabled = e.target.checked;
    e.target.closest(".touch-check-card")?.classList.toggle("checked", e.target.checked);
    $("inputLiptOther")?.classList.toggle("hidden", !state.liptOtherEnabled);
    recalculateAll();
  });

  $("inputEvidenceFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    const status = $("evidenceFileHashStatus");
    if (!file) return;
    try {
      const hex = await computeFileSha256(file);
      const tag = `[SHA-256 archivo: ${hex.slice(0, 16)}]`;
      state.canal = state.canal?.trim() ? `${state.canal.replace(/\s*\[SHA-256 archivo:[^\]]*\]/g, "").trim()} ${tag}` : tag;
      if ($("inputCanal")) $("inputCanal").value = state.canal;
      if (status) status.textContent = t("fileHashAttached");
      recalculateAll();
    } catch (err) {
      if (status) status.textContent = `⚠️ ${err.message}`;
    } finally {
      e.target.value = "";
    }
  });

  $("inputVerifyHash")?.addEventListener("input", updateVerifySealStatus);
  $("inputReceiptFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    const out = $("verifySealResult");
    if (!file || !out) return;
    try {
      const res = await verifyReceiptJsonBundle(await file.text(), $("inputVerifyHash")?.value || "");
      out.textContent = res.ok ? t("verifyReceiptOk") : (res.status === "tampered" ? t("verifyReceiptTampered") : t("verifyReceiptInvalid"));
    } catch {
      out.textContent = t("verifyReceiptInvalid");
    } finally {
      e.target.value = "";
    }
  });
  $("btnDownloadReceiptJson")?.addEventListener("click", () => { if (state.esValido) downloadCanonicalReceiptJson(lastReceiptPayload, state.digestSha256); });

  $("btnSignAndPrint")?.addEventListener("click", () => {
    if (!state.esValido) return;
    const preDlg = $("prePrintModal");
    if (preDlg && typeof preDlg.showModal === "function") preDlg.showModal();
    else window.print();
  });

  bindPrePrintModal({
    dialogEl: $("prePrintModal"),
    btnConfirmEl: $("btnConfirmPrint"),
    btnCancelEl: $("btnCancelPrint"),
    onConfirmPrint: () => window.print()
  });

  [["btnCopyMinuta", buildMinuta15m, "minutaCopied"], ["btnCopyActaIt", buildActaIt, "actaItCopied"]].forEach(([btnId, builder, okKey]) =>
    $(btnId)?.addEventListener("click", async () => {
      const ok = await copyTextToClipboard(builder({ state, profile: activeProfile() }));
      const status = $("minutaCopyStatus");
      if (status) status.textContent = ok ? t(okKey) : t("minutaCopyError");
    })
  );

  const setPane = (pane) => {
    document.body.setAttribute("data-mobile-pane", pane);
    $("btnMobInspector")?.classList.toggle("btn-apple-primary", pane === "inspector");
    $("btnMobInspector")?.classList.toggle("btn-apple-secondary", pane !== "inspector");
    $("btnMobSheet")?.classList.toggle("btn-apple-primary", pane === "sheet");
    $("btnMobSheet")?.classList.toggle("btn-apple-secondary", pane !== "sheet");
  };
  $("btnMobInspector")?.addEventListener("click", () => setPane("inspector"));
  $("btnMobSheet")?.addEventListener("click", () => setPane("sheet"));

  const modal = $("feedbackModal");
  $("btnOpenFeedback")?.addEventListener("click", () => {
    if (modal && typeof modal.showModal === "function") modal.showModal();
  });
  $("btnCloseFeedback")?.addEventListener("click", () => modal?.close?.());
  $("btnExportTelemetry")?.addEventListener("click", () => downloadAnonymousTelemetryJson());
  $("btnSubmitFeedback")?.addEventListener("click", () => {
    recordAnonymousOutcome({
      ambito: state.ambito,
      antiguedad: state.antiguedad,
      resultadoRadicacion: document.querySelector('input[name="fbResultado"]:checked')?.value,
      respuestaPuenteOro: document.querySelector('input[name="fbRespuesta"]:checked')?.value,
      exencionArt93Aplicada: state.ambito === "laboral" && ($("fbExencionCheck")?.checked ?? false)
    });
    modal?.close?.();
  });

  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) clearVolatileStateSync();
  });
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
  if (state.ambito === "laboral" && prof.tax_regime === "MX_LISR_93") {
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
