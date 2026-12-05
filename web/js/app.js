// web/js/app.js — Orquestador delgado Beynora v3.2.0 (Declarative Capabilities + Orthogonal Statechart, C=0 bits)

import { calculateFiduciaryTax } from "./tax_calculator.js";
import { sanitizeForensicText, undoLinterRule, detectRedFlags, detectEmergencyTriage, evaluatePrescriptionAlert, isValidNonFutureIsoDate } from "./linter_forense.js";
import { evaluateDag } from "./dag_engine.js";
import { canonicalizeAndHash, buildReceiptPayload } from "./crypto_ots.js";
import { getPresetById } from "./presets.js";
import { initLanguageMeta, applyDomTranslations, t } from "./i18n.js";
import { renderNotarialSheet, renderSheetSeal, formatMxnFromCents } from "./sheet_renderer.js";
import { escapeHtml, renderProfileControls, renderLinterAlerts, renderEmergencyAlerts, renderSpecialistGuide, renderFiduciaryAndLegalDrawer } from "./inspector_ui.js";
import { bindLiptCatalogModal, renderExtraMarkerChips } from "./lipt_catalog_ui.js";
import { bindStealthAndPanic } from "./stealth_overlay.js";
import { purgeAllLocalData } from "./telemetry.js";
import { isInAppBrowser, estimateSheetCapacity, measureSheetOverflow, applySheetCapacityUi, setPaperGeometry } from "./print_guard.js";
import { bindEvents, resolveSubGate } from "./events_binder.js";
import { createWizardController } from "./wizard_controller.js";
import { renderEvidenceChips, renderHistoryDesk, syncDeskScopeVisibility, resolveLawyerSatelliteHref, resolveGuideAndChecksumsHrefs } from "./verify_and_desk_ui.js";
import { createVerifySession, resetVerifySession } from "./verify_controller.js";
import { bindDeskController } from "./desk_controller.js";
import { resolveJurisdictionView } from "./jurisdiction_resolver.js";
import { DEFAULT_TXT_FIELD_MAP, DEFAULT_NUM_FIELD_MAP, createInitialState, resetCaseFields, applyPresetToState } from "./state_store.js";

const $ = (id) => document.getElementById(id);

let renderSeq = 0;
let lastReceiptPayload = null;
let lastTax = null;
let wizard = null;
let state = createInitialState({});
const verifySession = createVerifySession();

const activeJurisdictionView = () => resolveJurisdictionView({ data: globalThis.__BEYNORA_DATA__, jurisdictionId: state.jurisdictionId, ambito: state.ambito, subGateId: state.subGate, paperSize: state.paperSize });
const activeProfile = () => activeJurisdictionView().profile;

function renderBannerSlot(view) {
  const slot = $("draftLegalBannerSlot");
  if (!slot) return;
  if (view.bannerMode === "draft") slot.innerHTML = `<div id="draftLegalBanner" class="webview-banner no-print" role="status">${escapeHtml(t("draftBanner", state.lang))}</div>`;
  else if (view.bannerMode === "universal") slot.innerHTML = `<div id="universalNoticeBanner" class="webview-banner no-print" role="status">${escapeHtml(t("universalBanner", state.lang))}</div>`;
  else slot.innerHTML = "";
}

function initStaticNavigation(meta) {
  const satHref = resolveLawyerSatelliteHref(meta);
  const { guideHref, sumsHref } = resolveGuideAndChecksumsHrefs(meta);
  if ($("linkLawyerSatellite")) $("linkLawyerSatellite").href = satHref;
  if ($("linkLawyerSatelliteMenu")) $("linkLawyerSatelliteMenu").href = satHref;
  if ($("linkGuidePortable")) $("linkGuidePortable").href = guideHref;
  if ($("linkGuidePortableDesk")) $("linkGuidePortableDesk").href = guideHref;
  if ($("linkSha256Sums")) $("linkSha256Sums").href = sumsHref;
  if ($("linkSha256SumsDesk")) $("linkSha256SumsDesk").href = sumsHref;
}

document.addEventListener("DOMContentLoaded", () => {
  const meta = initLanguageMeta();
  state = createInitialState(meta);
  applyDomTranslations(state.lang);
  if ($("selectLang") && meta.slug) $("selectLang").value = meta.slug;
  const jurSel = $("selectJurisdiction");
  if (jurSel) {
    const natOpt = jurSel.querySelector('option[value="NATIVE"]');
    if (natOpt) natOpt.textContent = t("jurisdictionNative", state.lang);
    jurSel.value = state.jurisdictionId === "UNIVERSAL" ? "UNIVERSAL" : "NATIVE";
  }
  if ($("selectPaperSize")) $("selectPaperSize").value = state.paperSize;
  initStaticNavigation(meta);
  syncLocaleSummary();

  if (window.self !== window.top) {
    const ib = $("iframeBlockBanner");
    if (ib) { ib.textContent = `⛔ ${t("iframeBlockedWarning")}`; ib.classList.remove("hidden"); }
    $("workspaceS1")?.classList.add("hidden");
    return;
  }
  if (isInAppBrowser() && $("webviewBanner")) {
    $("webviewBanner").textContent = `⚠️ ${t("webviewWarning")}`;
    $("webviewBanner").classList.remove("hidden");
  }

  wizard = createWizardController({ $, getState: () => state, getActiveProfile: activeProfile });
  bindDeskController({ $, getState: () => state, isMxTax: () => activeJurisdictionView().capabilities.tax, onHistoryChanged: () => renderHistoryDesk($) });
  bindEvents({ $, state, wizard, verifySession, activeProfile, loadPreset, syncInputsFromState, updateScopeUi, recalculateAll, clearVolatileStateSync, getLastReceiptPayload: () => lastReceiptPayload, txtFieldMap: DEFAULT_TXT_FIELD_MAP, numFieldMap: DEFAULT_NUM_FIELD_MAP, deskHandlers: { renderEvidenceChips, renderHistoryDesk, getView: activeJurisdictionView, getLastTax: () => lastTax } });
  bindStealthAndPanic({ onPanicPurge: executePanicPurge });
  bindLiptCatalogModal({ $, getState: () => state, getActiveProfile: activeProfile, getCapabilities: () => activeJurisdictionView().capabilities, onChange: () => { syncInputsFromState(); updateScopeUi(); recalculateAll(); } });
  renderHistoryDesk($);
  wizard.setMode("prepare");
  wizard.setStep(1);
  loadPreset("BLANK");
});

function loadPreset(id) {
  const p = getPresetById(id);
  const isDemo = applyPresetToState(state, p, activeProfile(), resolveSubGate);
  $("demoCaseBanner")?.classList.toggle("hidden", !isDemo);
  syncInputsFromState();
  updateScopeUi();
  recalculateAll();
}

function syncInputsFromState() {
  const setVal = (id, v) => { const el = $(id); if (el) el.value = v ?? ""; };
  const setChk = (id, v) => { const el = $(id); if (el) { el.checked = v; el.closest(".touch-check-card")?.classList.toggle("checked", v); } };
  DEFAULT_TXT_FIELD_MAP.forEach(([id, k]) => setVal("input" + id, state[k]));
  DEFAULT_NUM_FIELD_MAP.forEach(([id, k]) => setVal("input" + id, state[k]));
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
  const chip = $("btnCaseMenu");
  const summaryEl = $("localeSettingsSummary");
  const meta = globalThis.__BEYNORA_DATA__?.lang || {};
  const langTag = String(meta.code || state.lang || "es").split("-")[0].toUpperCase();
  const isUniv = view ? view.isUniversal : state.jurisdictionId === "UNIVERSAL";
  const jurTag = isUniv ? "Universal" : (meta.jurisdiction_id || "MX");
  const paper = (view?.paperSize || state.paperSize || meta.page_size || "A4").toUpperCase();
  const badgeText = isUniv ? `${langTag} · ${jurTag} · ${paper}` : `${langTag} · ${jurTag}`;
  if (summaryEl) summaryEl.textContent = badgeText;
  if (chip) chip.setAttribute("aria-label", `${t("btnCaseMenu")} (${badgeText})`);
}

function updateScopeUi() {
  const view = activeJurisdictionView();
  const prof = view.profile;
  const caps = view.capabilities;

  $("demoCaseBanner")?.classList.toggle("hidden", !state.isDemoCase);
  $("btnScopeLaboral")?.classList.toggle("active", caps.calc);
  $("btnScopeEscolar")?.classList.toggle("active", !caps.calc);
  $("laboralSubGate")?.classList.toggle("hidden", !caps.subGates);
  $("laboralBridgeSection")?.classList.toggle("hidden", !caps.calc);
  $("escolarBridgeSection")?.classList.toggle("hidden", caps.calc);

  if ($("lblPromovente")) $("lblPromovente").textContent = t(caps.calc ? "lp" : "sp", state.lang);
  if ($("lblEntidad")) $("lblEntidad").textContent = t(caps.calc ? "le" : "se", state.lang);
  if ($("lblRfc")) $("lblRfc").textContent = t(caps.calc ? "lblRfc" : "lblSchoolGrade", state.lang);

  const catLen = Array.isArray(prof?.lipt_catalog) ? prof.lipt_catalog.length : 0;
  if ($("btnOpenLiptCatalog") && catLen > 0) $("btnOpenLiptCatalog").textContent = t("btnViewCatalogFmt").replace("{n}", String(catLen));
  if ($("selectPaperSize")) { $("selectPaperSize").classList.toggle("hidden", !view.isUniversal); $("selectPaperSize").value = view.paperSize; }
  syncLocaleSummary(view);
  if (view.isUniversal || state.paperSize) setPaperGeometry(view.paperSize);
  renderBannerSlot(view);

  $("salarioFieldWrap")?.classList.toggle("hidden", !caps.tax);
  $("umaFieldWrap")?.classList.toggle("hidden", !caps.tax);
  $("satBreakdownWrap")?.classList.toggle("hidden", !caps.tax);
  $("chkGardenLeaveWrap")?.classList.toggle("hidden", !caps.calc || !caps.rehire || prof?.golden_bridge?.garden_leave_enabled === false);
  const umaYrEl = $("taxUmaYearBadge");
  if (umaYrEl) {
    const yr = prof?.golden_bridge?.uma_year || 2026;
    umaYrEl.classList.toggle("hidden", !caps.tax);
    umaYrEl.textContent = caps.tax ? t("lblUmaYearFmt").replace("{year}", String(yr)) : "";
  }
  const gBox = $("laboralTaxGuidance");
  if (gBox) {
    const txt = prof?.golden_bridge?.tax_guidance_text || "";
    gBox.textContent = (!caps.tax && caps.calc) ? txt : "";
    gBox.classList.toggle("hidden", caps.tax || !txt);
  }
  $("sec3LaborBadge")?.classList.toggle("hidden", !caps.tax);

  const subGates = Array.isArray(prof?.sub_gates) ? prof.sub_gates : [];
  if (caps.subGates && subGates.length && !subGates.some((g) => g.id === state.subGate)) state.subGate = subGates[0].id;
  document.querySelectorAll(".subgate-btn").forEach((btn, idx) => {
    const sg = subGates[idx];
    btn.classList.toggle("hidden", !sg || !caps.subGates);
    if (sg) { btn.dataset.subgate = sg.id; btn.textContent = sg.label; btn.classList.toggle("active", sg.id === state.subGate); }
  });

  syncDeskScopeVisibility($, caps);
  $("fbExencionWrap")?.classList.toggle("hidden", !caps.tax);
  renderSpecialistGuide($("specialistGuideStep4Body"), view.specialistGuide);
  renderSpecialistGuide($("deskSpecialistGuideBody"), view.specialistGuide);
  renderProfileControls({ profile: prof, state, capabilities: caps, onChange: () => { renderExtraMarkerChips({ wrap: $("liptExtraChips"), profile: prof, state, capabilities: caps, onChange: recalculateAll }); recalculateAll(); } });
  renderExtraMarkerChips({ wrap: $("liptExtraChips"), profile: prof, state, capabilities: caps, onChange: () => { updateScopeUi(); recalculateAll(); } });
}

async function recalculateAll() {
  const mySeq = ++renderSeq;
  const view = activeJurisdictionView();
  const prof = view.profile;
  const caps = view.capabilities;
  state.antiguedad = (Number(state.antiguedadAnios) || 0) + (Math.min(11, Number(state.antiguedadMeses) || 0) / 12);

  const linterRes = sanitizeForensicText(state.hechosOriginales, null, state.linterSuppressedIds);
  state.hechosSanitizados = linterRes.sanitized;
  const pill = $("linterPill");
  if (pill) {
    pill.classList.toggle("active", linterRes.replacementsCount > 0);
    pill.textContent = linterRes.replacementsCount > 0 ? t("la", state.lang).replace("{n}", String(linterRes.replacementsCount)) : "";
  }
  renderLinterAlerts($("linterAlertsList"), linterRes.alerts || [], (alertItem) => {
    if (!state.linterSuppressedIds.includes(alertItem.id)) state.linterSuppressedIds.push(alertItem.id);
    state.hechosSanitizados = undoLinterRule(state.hechosSanitizados, alertItem);
    recalculateAll();
  });

  const allMarkers = [...state.liptMarkers];
  if (state.liptOtherEnabled && state.liptOtherText?.trim()) allMarkers.push(`LIPT_OTHER:${state.liptOtherText.trim()}`);

  const dateAlert = evaluatePrescriptionAlert({ fechaStr: state.fecha, isLabor: caps.calc, warnDays: view.prescriptionWarnDays });
  const dateBox = $("dateAlertBox");
  if (dateBox) {
    dateBox.classList.toggle("hidden", !dateAlert);
    dateBox.classList.toggle("date-future-error", dateAlert?.type === "future_error");
    dateBox.textContent = dateAlert ? dateAlert.message : "";
  }

  renderEmergencyAlerts($("emergencyTriageBox"), detectEmergencyTriage(state.hechosSanitizados, { selectedMarkers: allMarkers, ambito: state.ambito, customRules: view.emergencyRules }), escapeHtml);
  const redFlags = detectRedFlags(state.hechosSanitizados);
  if ($("redFlagBox")) {
    $("redFlagBox").classList.toggle("hidden", !redFlags.length);
    $("redFlagBox").innerHTML = redFlags.map((r) => `⚠️ <b>"${escapeHtml(r.term)}"</b>: ${escapeHtml(r.guidance)}`).join("<br>");
  }

  const capacity = estimateSheetCapacity({ hechos: state.hechosSanitizados, markersCount: allMarkers.length, isLabor: caps.calc });
  const sheetEl = $("cedulaDocument");
  let forceCompact = Boolean(capacity.shouldCompact);
  sheetEl?.classList.toggle("sheet-compact", forceCompact);

  const roundBadge = $("tenureRoundBadge");
  if (roundBadge) {
    const roundedUp = caps.tax && state.antiguedadMeses > 6;
    roundBadge.classList.toggle("hidden", !roundedUp);
    roundBadge.textContent = roundedUp ? t("tenureRoundBadge").replace("{y}", String(state.antiguedadAnios + 1)) : "";
  }

  let tax = null;
  if ((typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__) && caps.tax) {
    tax = calculateFiduciaryTax({ settlementCents: Math.round(state.finiquitoPropuesto * 100), monthlySalaryCents: Math.round(state.salarioMensual * 100), tenureYears: state.antiguedad, umaDailyCents: Math.round(state.umaDiariaPesos * 100) });
    const setTxt = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    setTxt("lblFiscalExempt", formatMxnFromCents(tax.exemptAmountCents, state.lang));
    setTxt("lblFiscalTaxable", formatMxnFromCents(tax.taxableBaseCents, state.lang));
    setTxt("lblFiscalIsr", tax.missingSalaryBasis ? t("missingSalaryIsr", state.lang) : `${formatMxnFromCents(tax.estimatedTaxCents, state.lang)} (${tax.effectiveTaxRatePercent}%)`);
    setTxt("lblFiscalNet", tax.missingSalaryBasis ? t("missingSalaryNet", state.lang) : formatMxnFromCents(tax.projectedNetCents, state.lang));
    setTxt("taxCapMeta", t("taxCapUmaFmt").replace("{y}", String(tax.effectiveYears ?? state.antiguedadAnios)).replace("{cap}", formatMxnFromCents(tax.exemptLimitCents ?? 0, state.lang)));
    if ($("taxDetailBox")) $("taxDetailBox").textContent = tax.missingSalaryBasis ? "" : `${t("lblTaxEst")}: ${formatMxnFromCents(tax.monthlyIsrCents || 0, state.lang)}/m`;
    const total = tax.totalSettlementCents || 1;
    const exemptPct = Math.round((tax.exemptAmountCents / total) * 100);
    if ($("barExempt")) $("barExempt").style.width = `${exemptPct}%`;
    if ($("barTaxable")) $("barTaxable").style.width = `${100 - exemptPct}%`;
  } else if (caps.calc) {
    tax = { missingSalaryBasis: true, totalSettlementCents: Math.round(state.finiquitoPropuesto * 100), exemptAmountCents: 0 };
  }
  lastTax = tax;

  const hasValidDate = isValidNonFutureIsoDate(state.fecha);
  const availGates = (prof?.sub_gates || []).map((g) => g.id);
  const dagEval = evaluateDag({ profileId: prof.id, claimantName: state.promovente, entityName: state.entidad, evidenceChannel: state.canal, hasCertainDate: hasValidDate, factDescription: state.hechosSanitizados, selectedMarkers: allMarkers, leymannWeeklyFreq: state.leymannWeekly, leymannSixMonths: state.leymannSixMonths, popperianPassed: state.popperianChecks.every(Boolean), fiduciaryGateActive: true, goldenBridgeAccepted: state.goldenBridgeAccepted, subGate: caps.subGates ? state.subGate : "", availableSubGates: caps.subGates ? availGates : [] });

  state.esValido = dagEval.canEmitCedula;
  ["btnSignAndPrint", "btnDownloadReceiptJson", "btnCopySha", "btnCopyLawyerSummary"].forEach((id) => {
    const el = $(id);
    if (!el) return;
    el.disabled = !state.esValido;
    el.setAttribute("aria-disabled", String(!state.esValido));
    el.title = state.esValido ? "" : t("btnCopyDisabledHint");
  });

  wizard?.syncReadiness({ state, dagEval, hasValidDate });
  renderFiduciaryAndLegalDrawer($, { profile: prof, subGateCfg: view.activeSubGate, isLabor: caps.calc });
  renderNotarialSheet({ state, profile: prof, dagEval, tax, jurisdictionView: view });

  const payload = buildReceiptPayload({ schema: "beynora.receipt.v3", jurisdictionId: view.jurisdictionId, scope: state.ambito, subGate: caps.subGates ? state.subGate : "", date: state.fecha, claimantName: state.promovente, entityName: state.entidad, rfc: state.rfc, domicilio: state.domicilio, evidenceChannel: state.canal, factsDigest: state.hechosSanitizados, classification: dagEval.classification, liptMarkers: allMarkers, tenureYears: caps.calc ? state.antiguedad : 0, settlementProposedCents: tax ? tax.totalSettlementCents : 0, exemptCents: tax ? tax.exemptAmountCents : 0, goldenBridgeAccepted: state.goldenBridgeAccepted, gardenLeaveAccepted: state.gardenLeaveAccepted, attachedFiles: state.attachedFiles });
  lastReceiptPayload = payload;
  const digest = await canonicalizeAndHash(payload);
  if (mySeq !== renderSeq) return;
  state.digestSha256 = digest;
  renderSheetSeal({ digestSha256: digest, scope: state.ambito, fecha: state.fecha });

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
  resetVerifySession(verifySession);
  document.querySelectorAll("dialog[open]").forEach((d) => d.close?.());
  resetCaseFields(state);
  ["evidenceFileHashStatus", "inputVerifyHash", "verifySealResult", "minutaCopyStatus", "lawyerSummaryStatus"].forEach((id) => {
    const el = $(id);
    if (el) { if ("value" in el) el.value = ""; el.textContent = ""; }
  });
  if ($("evidenceFileList")) $("evidenceFileList").innerHTML = "";
  if ($("liptExtraChips")) $("liptExtraChips").innerHTML = "";
  ["btnSignAndPrint", "btnDownloadReceiptJson", "btnCopySha", "btnCopyLawyerSummary"].forEach((id) => { if ($(id)) $(id).disabled = true; });
  "sheetPromovente,sheetDestinatario,sheetCanal,sheetFacts,sheetMarkersList,sheetGoldenBridge,sheetQrContainer".split(",").forEach((id) => { const el = $(id); if (el) el.innerHTML = ""; });
  if ($("sheetSha256")) $("sheetSha256").textContent = "0".repeat(64);
  "dateAlertBox,emergencyTriageBox,redFlagBox,demoCaseBanner,linterAlertsList,verifySealResult,verifyForensicCard".split(",").forEach((id) => $(id)?.classList.add("hidden"));
  $("verifyRightEmpty")?.classList.remove("hidden");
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
