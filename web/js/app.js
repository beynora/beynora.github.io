// web/js/app.js — Orquestador delgado Beynora v2.0.0 (Wizard 3x4 · Inicio limpio · C = 0 bits)

import { calculateFiduciaryTax, DEFAULT_UMA_DAILY_CENTS } from "./tax_calculator.js";
import { sanitizeForensicText, detectRedFlags, detectEmergencyTriage, evaluatePrescriptionAlert, isValidNonFutureIsoDate } from "./linter_forense.js";
import { evaluateDag, DagNode } from "./dag_engine.js";
import { canonicalizeAndHash, buildReceiptPayload, verifySealHash } from "./crypto_ots.js";
import { getPresetById } from "./presets.js";
import { initLanguageMeta, applyDomTranslations, t } from "./i18n.js";
import { renderNotarialSheet, renderSheetSeal, formatMxnFromCents } from "./sheet_renderer.js";
import { escapeHtml, renderProfileControls, renderLinterAlerts, renderEmergencyAlerts, renderSpecialistGuide } from "./inspector_ui.js";
import { bindLiptCatalogModal, renderExtraMarkerChips } from "./lipt_catalog_ui.js";
import { bindStealthAndPanic } from "./stealth_overlay.js";
import { purgeAllLocalData } from "./telemetry.js";
import { isInAppBrowser, estimateSheetCapacity, measureSheetOverflow, applySheetCapacityUi, setPaperGeometry } from "./print_guard.js";
import { bindEvents, resolveSubGate } from "./events_binder.js";
import { createWizardController } from "./wizard_controller.js";
import { renderEvidenceChips, renderHistoryDesk, renderVerifyResult, syncDeskScopeVisibility, resolveLawyerSatelliteHref } from "./verify_and_desk_ui.js";
import { resolveJurisdictionView } from "./jurisdiction_resolver.js";

const $ = (id) => document.getElementById(id);

let renderSeq = 0;
let lastReceiptPayload = null;
let lastTax = null;
let wizard = null;

const state = {
  ambito: "laboral",
  subGate: "",
  jurisdictionId: "",
  paperSize: "",
  lang: "es",
  presetId: "BLANK",
  isDemoCase: false,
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
  popperianChecks: [false, false, false, false],
  goldenBridgeAccepted: true,
  gardenLeaveAccepted: true,
  antiguedadAnios: 0,
  antiguedadMeses: 0,
  antiguedad: 0,
  salarioMensual: 0,
  finiquitoPropuesto: 0,
  umaDiariaPesos: (typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__) ? DEFAULT_UMA_DAILY_CENTS / 100 : 0,
  attachedFiles: [],
  actaFolios: "",
  actaAnexos: "",
  actaObservaciones: "",
  digestSha256: "0".repeat(64),
  esValido: false
};

const TXT_FIELD_MAP = "Promovente:promovente,Entidad:entidad,Rfc:rfc,Domicilio:domicilio,Fecha:fecha,Canal:canal,Hechos:hechosOriginales,LiptOther:liptOtherText".split(",").map((s) => s.split(":"));
const NUM_FIELD_MAP = [
  ["AntiguedadAnios", "antiguedadAnios", 0, 60],
  ["AntiguedadMeses", "antiguedadMeses", 0, 11],
  ["Salario", "salarioMensual", 0, 99999999],
  ["Finiquito", "finiquitoPropuesto", 0, 999999999],
  ["Uma", "umaDiariaPesos", 1, 99999]
];

function activeJurisdictionView() {
  return resolveJurisdictionView({
    data: globalThis.__BEYNORA_DATA__,
    jurisdictionId: state.jurisdictionId,
    ambito: state.ambito,
    subGateId: state.subGate,
    paperSize: state.paperSize
  });
}

function activeProfile() {
  return activeJurisdictionView().profile;
}

function renderBannerSlot(view) {
  const slot = $("draftLegalBannerSlot");
  if (!slot) return;
  if (view.bannerMode === "draft") {
    slot.innerHTML = `<div id="draftLegalBanner" class="webview-banner no-print" role="status">${escapeHtml(t("draftBanner", state.lang))}</div>`;
  } else if (view.bannerMode === "universal") {
    slot.innerHTML = `<div id="universalNoticeBanner" class="webview-banner no-print" role="status">${escapeHtml(t("universalBanner", state.lang))}</div>`;
  } else {
    slot.innerHTML = "";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const meta = initLanguageMeta();
  state.lang = meta.code || "es";
  state.jurisdictionId = meta.defaultJurisdiction || meta.jurisdiction_id || "UNIVERSAL";
  state.paperSize = state.jurisdictionId === "UNIVERSAL" ? "A4" : (meta.page_size || "letter");
  applyDomTranslations(state.lang);
  const langSel = $("selectLang");
  if (langSel && meta.slug) langSel.value = meta.slug;
  const jurSel = $("selectJurisdiction");
  if (jurSel) {
    const natOpt = jurSel.querySelector('option[value="NATIVE"]');
    if (natOpt) natOpt.textContent = t("jurisdictionNative", state.lang);
    jurSel.value = state.jurisdictionId === "UNIVERSAL" ? "UNIVERSAL" : "NATIVE";
  }
  const paperSel = $("selectPaperSize");
  if (paperSel) paperSel.value = state.paperSize;
  const satLink = $("linkLawyerSatellite");
  if (satLink) satLink.href = resolveLawyerSatelliteHref(meta);
  syncLocaleSummary();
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
  wizard = createWizardController({ $, getState: () => state, getActiveProfile: activeProfile });
  bindEvents({
    $,
    state,
    wizard,
    activeProfile,
    loadPreset,
    syncInputsFromState,
    updateScopeUi,
    recalculateAll,
    updateVerifySealStatus,
    clearVolatileStateSync,
    getLastReceiptPayload: () => lastReceiptPayload,
    txtFieldMap: TXT_FIELD_MAP,
    numFieldMap: NUM_FIELD_MAP,
    deskHandlers: { renderEvidenceChips, renderHistoryDesk, renderVerifyResult, isMxTax: () => activeJurisdictionView().isMxTax, getView: activeJurisdictionView, getLastTax: () => lastTax }
  });
  bindStealthAndPanic({ onPanicPurge: executePanicPurge });
  bindLiptCatalogModal({ $, getState: () => state, getActiveProfile: activeProfile, onChange: () => { syncInputsFromState(); updateScopeUi(); recalculateAll(); } });
  renderHistoryDesk($);
  wizard.setMode("prepare");
  wizard.setStep(1);
  loadPreset("BLANK");
});

function loadPreset(id) {
  const p = getPresetById(id);
  const isDemo = p.id !== "BLANK";
  state.presetId = p.id;
  state.isDemoCase = isDemo;
  state.ambito = p.ambito || "laboral";
  const prof = activeProfile();
  state.subGate = state.ambito === "laboral" ? resolveSubGate(prof, p.subGate) : "";
  state.promovente = String(p.promovente ?? "");
  state.entidad = String(p.entidad ?? "");
  state.rfc = String(p.rfc ?? "");
  state.domicilio = String(p.domicilio ?? "");
  state.fecha = String(p.fecha ?? "");
  state.canal = String(p.canal ?? "");
  state.hechosOriginales = String(p.hechos ?? "");
  state.liptMarkers = [...(p.liptMarkers || [])];
  state.liptOtherEnabled = false;
  state.liptOtherText = "";
  state.leymannWeekly = Boolean(p.leymannWeekly);
  state.leymannSixMonths = Boolean(p.leymannSixMonths);
  const qLen = prof?.popperian_questions?.length || 4;
  const fallbackChecks = Array(qLen).fill(isDemo);
  state.popperianChecks = [...(p.popperianChecks || fallbackChecks)].slice(0, qLen);
  while (state.popperianChecks.length < qLen) state.popperianChecks.push(isDemo);
  state.goldenBridgeAccepted = true;
  state.gardenLeaveAccepted = prof?.golden_bridge?.garden_leave_enabled !== false;
  const rawTenure = Number(p.antiguedad ?? 0) || 0;
  state.antiguedadAnios = Math.floor(rawTenure);
  state.antiguedadMeses = Math.min(11, Math.max(0, Math.round((rawTenure - state.antiguedadAnios) * 12)));
  state.antiguedad = state.antiguedadAnios + state.antiguedadMeses / 12;
  state.salarioMensual = Number(p.salarioMensual ?? 0) || 0;
  state.finiquitoPropuesto = Number(p.finiquitoPropuesto ?? 0) || 0;
  state.attachedFiles = [];
  const defaultUmaCents = (typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__) ? DEFAULT_UMA_DAILY_CENTS : 0;
  state.umaDiariaPesos = (prof?.golden_bridge?.uma_daily_cents || defaultUmaCents) / 100;

  $("demoCaseBanner")?.classList.toggle("hidden", !isDemo);
  syncInputsFromState();
  updateScopeUi();
  recalculateAll();
}

function syncInputsFromState() {
  const setVal = (id, v) => { const el = $(id); if (el) el.value = v ?? ""; };
  const setChk = (id, v) => { const el = $(id); if (el) { el.checked = v; el.closest(".touch-check-card")?.classList.toggle("checked", v); } };
  TXT_FIELD_MAP.forEach(([id, k]) => setVal("input" + id, state[k]));
  NUM_FIELD_MAP.forEach(([id, k]) => setVal("input" + id, state[k]));
  setVal("actaFolios", state.actaFolios);
  setVal("actaAnexos", state.actaAnexos);
  setVal("actaObservaciones", state.actaObservaciones);
  $("inputLiptOther")?.classList.toggle("hidden", !state.liptOtherEnabled);
  setChk("chkLiptOther", state.liptOtherEnabled);
  setChk("chkLeymannWeekly", state.leymannWeekly);
  setChk("chkLeymannSixMonths", state.leymannSixMonths);
  setChk("chkGoldenBridge", state.goldenBridgeAccepted);
  setChk("chkGardenLeave", state.gardenLeaveAccepted);
}

function syncLocaleSummary(view = null) {
  const chip = $("localeSettingsSummary");
  if (!chip) return;
  const meta = globalThis.__BEYNORA_DATA__?.lang || {};
  const langTag = String(meta.code || state.lang || "es").split("-")[0].toUpperCase();
  const isUniv = view ? view.isUniversal : state.jurisdictionId === "UNIVERSAL";
  const jurTag = isUniv ? "Universal" : (meta.jurisdiction_id || "MX");
  const paper = (view?.paperSize || state.paperSize || meta.page_size || "A4").toUpperCase();
  chip.textContent = isUniv ? `${langTag} · ${jurTag} · ${paper}` : `${langTag} · ${jurTag}`;
}

function updateScopeUi() {
  const isLabor = state.ambito === "laboral";
  $("btnScopeLaboral")?.classList.toggle("active", isLabor);
  $("btnScopeEscolar")?.classList.toggle("active", !isLabor);
  $("laboralSubGate")?.classList.toggle("hidden", !isLabor);
  document.querySelectorAll(".subgate-btn").forEach((b) => b.classList.toggle("active", b.dataset.subgate === state.subGate));
  $("laboralBridgeSection")?.classList.toggle("hidden", !isLabor);
  $("escolarBridgeSection")?.classList.toggle("hidden", isLabor);

  if ($("lblPromovente")) $("lblPromovente").textContent = t(isLabor ? "lp" : "sp", state.lang);
  if ($("lblEntidad")) $("lblEntidad").textContent = t(isLabor ? "le" : "se", state.lang);
  if ($("lblRfc")) $("lblRfc").textContent = t(isLabor ? "lblRfc" : "lblSchoolGrade", state.lang);

  const view = activeJurisdictionView();
  const prof = view.profile;
  const isMxTax = view.isMxTax;
  const paperSel = $("selectPaperSize");
  if (paperSel) {
    paperSel.classList.toggle("hidden", !view.isUniversal);
    paperSel.value = view.paperSize;
  }
  syncLocaleSummary(view);
  if (view.isUniversal || state.paperSize) setPaperGeometry(view.paperSize);
  renderBannerSlot(view);

  $("salarioFieldWrap")?.classList.toggle("hidden", !isMxTax);
  $("umaFieldWrap")?.classList.toggle("hidden", !isMxTax);
  $("satBreakdownWrap")?.classList.toggle("hidden", !isMxTax);
  $("chkGardenLeaveWrap")?.classList.toggle("hidden", !isLabor || prof?.golden_bridge?.garden_leave_enabled === false);
  const gBox = $("laboralTaxGuidance");
  if (gBox) {
    const txt = prof?.golden_bridge?.tax_guidance_text || "";
    gBox.textContent = (!isMxTax && isLabor) ? txt : "";
    gBox.classList.toggle("hidden", isMxTax || !txt);
  }
  $("sec3LaborBadge")?.classList.toggle("hidden", !isMxTax);

  const subGates = Array.isArray(prof?.sub_gates) ? prof.sub_gates : [];
  if (isLabor && subGates.length && !subGates.some((g) => g.id === state.subGate)) {
    state.subGate = subGates[0].id;
  }
  document.querySelectorAll(".subgate-btn").forEach((btn, idx) => {
    const sg = subGates[idx];
    btn.classList.toggle("hidden", !sg);
    if (sg) {
      btn.dataset.subgate = sg.id;
      btn.textContent = sg.label;
      btn.classList.toggle("active", sg.id === state.subGate);
    }
  });

  syncDeskScopeVisibility($, state.ambito);
  $("fbExencionWrap")?.classList.toggle("hidden", !isMxTax);
  renderSpecialistGuide($("specialistGuideStep4Body"), view.specialistGuide);
  renderProfileControls({ profile: prof, state, onChange: () => { renderExtraMarkerChips({ wrap: $("liptExtraChips"), profile: prof, state, onChange: recalculateAll }); recalculateAll(); } });
  renderExtraMarkerChips({ wrap: $("liptExtraChips"), profile: prof, state, onChange: () => { updateScopeUi(); recalculateAll(); } });
}

function updateVerifySealStatus() {
  const input = $("inputVerifyHash")?.value || "";
  const out = $("verifySealResult");
  if (!out) return;
  if (!input.trim()) {
    out.textContent = "";
    out.classList.add("hidden");
    return;
  }
  const res = verifySealHash(state.digestSha256, input);
  out.classList.remove("hidden");
  out.textContent = res.valid ? t("verifySealMatch") : t("verifySealMismatch");
}

async function recalculateAll() {
  const mySeq = ++renderSeq;
  const view = activeJurisdictionView();
  const prof = view.profile;
  const isLabor = state.ambito === "laboral";
  state.antiguedad = (Number(state.antiguedadAnios) || 0) + (Math.min(11, Number(state.antiguedadMeses) || 0) / 12);

  const linterRes = sanitizeForensicText(state.hechosOriginales);
  state.hechosSanitizados = linterRes.sanitized;

  const pill = $("linterPill");
  if (pill) {
    pill.classList.toggle("active", linterRes.replacementsCount > 0);
    pill.textContent = linterRes.replacementsCount > 0 ? t("la", state.lang).replace("{n}", String(linterRes.replacementsCount)) : "";
  }
  if (typeof renderLinterAlerts === "function") {
    renderLinterAlerts($("linterAlertsList"), linterRes.alerts || []);
  }

  const allMarkers = [...state.liptMarkers];
  if (state.liptOtherEnabled && state.liptOtherText?.trim()) {
    allMarkers.push(`LIPT_OTHER:${state.liptOtherText.trim()}`);
  }

  const dateAlert = evaluatePrescriptionAlert({ fechaStr: state.fecha, isLabor, warnDays: view.prescriptionWarnDays });
  const dateBox = $("dateAlertBox");
  if (dateBox) {
    dateBox.classList.toggle("hidden", !dateAlert);
    dateBox.textContent = dateAlert ? dateAlert.message : "";
  }

  const emergencyHits = detectEmergencyTriage(state.hechosSanitizados, { selectedMarkers: allMarkers, ambito: state.ambito, customRules: view.emergencyRules });
  renderEmergencyAlerts($("emergencyTriageBox"), emergencyHits, escapeHtml);

  const redFlags = detectRedFlags(state.hechosSanitizados);
  const rfBox = $("redFlagBox");
  if (rfBox) {
    rfBox.classList.toggle("hidden", !redFlags.length);
    rfBox.innerHTML = redFlags.map((r) => `⚠️ <b>"${escapeHtml(r.term)}"</b>: ${escapeHtml(r.guidance)}`).join("<br>");
  }

  const capacity = estimateSheetCapacity({ hechos: state.hechosSanitizados, markersCount: allMarkers.length, isLabor });
  const sheetEl = $("cedulaDocument");
  let forceCompact = Boolean(capacity.shouldCompact);
  if (sheetEl) sheetEl.classList.toggle("sheet-compact", forceCompact);

  const roundBadge = $("tenureRoundBadge");
  if (roundBadge) {
    const roundedUp = view.isMxTax && state.antiguedadMeses > 6;
    roundBadge.classList.toggle("hidden", !roundedUp);
    roundBadge.textContent = roundedUp ? t("tenureRoundBadge").replace("{y}", String(state.antiguedadAnios + 1)) : "";
  }

  let tax = null;
  if ((typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__) && view.isMxTax) {
    tax = calculateFiduciaryTax({
      settlementCents: Math.round(state.finiquitoPropuesto * 100),
      monthlySalaryCents: Math.round(state.salarioMensual * 100),
      tenureYears: state.antiguedad,
      umaDailyCents: Math.round(state.umaDiariaPesos * 100)
    });
    const setTxt = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    setTxt("lblFiscalExempt", formatMxnFromCents(tax.exemptAmountCents, state.lang));
    setTxt("lblFiscalTaxable", formatMxnFromCents(tax.taxableBaseCents, state.lang));
    setTxt("lblFiscalIsr", tax.missingSalaryBasis ? t("missingSalaryIsr", state.lang) : `${formatMxnFromCents(tax.estimatedTaxCents, state.lang)} (${tax.effectiveTaxRatePercent}%)`);
    setTxt("lblFiscalNet", tax.missingSalaryBasis ? t("missingSalaryNet", state.lang) : formatMxnFromCents(tax.projectedNetCents, state.lang));
    setTxt("taxCapMeta", t("taxCapUmaFmt").replace("{y}", String(tax.effectiveYears ?? state.antiguedadAnios)).replace("{cap}", formatMxnFromCents(tax.exemptLimitCents ?? 0, state.lang)));
    const total = tax.totalSettlementCents || 1;
    const exemptPct = Math.round((tax.exemptAmountCents / total) * 100);
    if ($("barExempt")) $("barExempt").style.width = `${exemptPct}%`;
    if ($("barTaxable")) $("barTaxable").style.width = `${100 - exemptPct}%`;
  } else if (isLabor) {
    tax = { missingSalaryBasis: true, totalSettlementCents: Math.round(state.finiquitoPropuesto * 100), exemptAmountCents: 0 };
  }
  lastTax = tax;

  const hasValidDate = isValidNonFutureIsoDate(state.fecha);
  const dagEval = evaluateDag({
    profileId: prof.id,
    claimantName: state.promovente,
    entityName: state.entidad,
    evidenceChannel: state.canal,
    hasCertainDate: hasValidDate,
    factDescription: state.hechosSanitizados,
    selectedMarkers: allMarkers,
    leymannWeeklyFreq: state.leymannWeekly,
    leymannSixMonths: state.leymannSixMonths,
    popperianPassed: state.popperianChecks.every(Boolean),
    fiduciaryGateActive: true,
    goldenBridgeAccepted: state.goldenBridgeAccepted
  });

  const stepMap = { [DagNode.Node0ObservableFact]: 1, [DagNode.Node1Lipt5dMarkers]: 2, [DagNode.Node2PopperianFilter]: 3, [DagNode.Node3FiduciaryGate]: 4, [DagNode.Node4GoldenBridge]: 4, [DagNode.Node5PrintedCedula]: 5 };
  if ($("dagProgress")) $("dagProgress").textContent = t("st", state.lang).replace("{n}", String(stepMap[dagEval.currentUnlockedNode] || 1));

  state.esValido = dagEval.canEmitCedula;
  if ($("btnSignAndPrint")) $("btnSignAndPrint").disabled = !state.esValido;
  if ($("btnDownloadReceiptJson")) $("btnDownloadReceiptJson").disabled = !state.esValido;
  const badge = $("integrityBadge");
  if (badge) {
    badge.className = state.esValido ? "integrity-status-badge ready" : "integrity-status-badge";
    badge.textContent = state.esValido ? t("integrityBadgeComplete", state.lang) : (dagEval.failFastReason || t("integrityBadgeIncomplete", state.lang));
  }
  wizard?.syncReadiness({ state, dagEval, hasValidDate });
  renderNotarialSheet({ state, profile: prof, dagEval, tax, jurisdictionView: view });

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
    sheetEl?.classList.add("sheet-compact");
    isRealOverflow = measureSheetOverflow(sheetEl);
  }
  applySheetCapacityUi({ capacity, forceCompact, isRealOverflow, sheetEl, barEl: $("sheetCapacityBar"), labelEl: $("sheetCapacityLabel"), warnEl: $("prePrintOverflowWarn"), confirmBtnEl: $("btnConfirmPrint") });
}

function clearVolatileStateSync() {
  renderSeq++;
  lastReceiptPayload = null;
  lastTax = null;
  document.querySelectorAll("dialog[open]").forEach((d) => d.close?.());
  Object.assign(state, {
    presetId: "BLANK", isDemoCase: false, promovente: "", entidad: "", rfc: "", domicilio: "", fecha: "", canal: "",
    hechosOriginales: "", hechosSanitizados: "", liptMarkers: [], liptOtherEnabled: false, liptOtherText: "",
    leymannWeekly: false, leymannSixMonths: false, popperianChecks: [false, false, false, false],
    goldenBridgeAccepted: true, gardenLeaveAccepted: true, antiguedadAnios: 0, antiguedadMeses: 0, antiguedad: 0,
    salarioMensual: 0, finiquitoPropuesto: 0, attachedFiles: [], actaFolios: "", actaAnexos: "", actaObservaciones: "",
    digestSha256: "0".repeat(64), esValido: false
  });
  ["evidenceFileHashStatus", "inputVerifyHash", "verifySealResult", "minutaCopyStatus", "lawyerSummaryStatus"].forEach((id) => {
    const el = $(id);
    if (el) { if ("value" in el) el.value = ""; el.textContent = ""; }
  });
  if ($("evidenceFileList")) $("evidenceFileList").innerHTML = "";
  if ($("liptExtraChips")) $("liptExtraChips").innerHTML = "";
  if ($("btnSignAndPrint")) $("btnSignAndPrint").disabled = true;
  if ($("btnDownloadReceiptJson")) $("btnDownloadReceiptJson").disabled = true;
  "sheetPromovente,sheetDestinatario,sheetCanal,sheetFacts,sheetMarkersList,sheetGoldenBridge,sheetQrContainer".split(",").forEach((id) => { const el = $(id); if (el) el.innerHTML = ""; });
  if ($("sheetSha256")) $("sheetSha256").textContent = "0".repeat(64);
  "dateAlertBox,emergencyTriageBox,redFlagBox,demoCaseBanner,linterAlertsList,verifySealResult".split(",").forEach((id) => $(id)?.classList.add("hidden"));
  $("linterPill")?.classList.remove("active");
  wizard?.setMode("prepare");
  wizard?.setStep(1);
  syncInputsFromState();
}

function executePanicPurge() {
  purgeAllLocalData();
  clearVolatileStateSync();
  renderHistoryDesk($);
  updateScopeUi();
  recalculateAll();
}
