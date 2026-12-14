// web/js/app.js — Coordinador puro de estado Beynora v3.4.0 (C=0 bits)

import { calculateFiduciaryTax } from "./tax_calculator.js";
import { sanitizeForensicText, undoLinterRule, restoreSuppressedRule, detectRedFlags, detectEmergencyTriage, evaluatePrescriptionAlert, isValidNonFutureIsoDate } from "./linter_forense.js";
import { evaluateDag } from "./dag_engine.js";
import { canonicalizeAndHash, buildReceiptPayload, sha256Pure } from "./crypto_ots.js";
import { getPresetById } from "./presets.js";
import { initLanguageMeta, applyDomTranslations, t } from "./i18n.js";
import { renderNotarialSheet, renderSheetSeal, isBlankGhostState, formatMxnFromCents } from "./sheet_renderer.js";
import { escapeHtml, renderProfileControls, renderEmergencyAlerts, renderFiduciaryAndLegalDrawer, renderStep2AlertsHub } from "./inspector_ui.js";
import { bindLiptCatalogModal, renderExtraMarkerChips } from "./lipt_catalog_ui.js";
import { bindStealthAndPanic } from "./stealth_overlay.js";
import { purgeAllLocalData } from "./telemetry.js";
import { isInAppBrowser, estimateSheetCapacity, measureSheetOverflow, applySheetCapacityUi, setPaperGeometry } from "./print_guard.js";
import { bindEvents, resolveSubGate } from "./events_binder.js";
import { createWizardController } from "./wizard_controller.js";
import { renderEvidenceChips, renderHistoryDesk } from "./desk_ui.js";
import { createVerifySession, resetVerifySession } from "./verify_controller.js";
import { renderVerifyForensicPanel } from "./verify_panel_ui.js";
import { bindDeskController } from "./desk_controller.js";
import { resolveSessionViewModel } from "./jurisdiction_resolver.js";
import { initStaticNavigation, syncLocaleSummary, syncCaseUi, syncEntryViewDom } from "./case_ui_sync.js";
import { svgIcon } from "./icons.js";
import { DEFAULT_TXT_FIELD_MAP, DEFAULT_NUM_FIELD_MAP, createInitialState, resetCaseFields, applyPresetToState } from "./state_store.js";

const $ = (id) => document.getElementById(id);
let renderSeq = 0, lastReceiptPayload = null, lastTax = null, wizard = null;
let state = createInitialState({});
const verifySession = createVerifySession();
const activeJurisdictionView = () => resolveSessionViewModel({ data: globalThis.__BEYNORA_DATA__, state });
const activeProfile = () => activeJurisdictionView().profile;

export function applyJurisdictionChange(nextJurisdiction, currentState = state, resolver = activeJurisdictionView) {
  currentState.isDemoCase = false;
  currentState.jurisdictionId = nextJurisdiction === "UNIVERSAL"
    ? "UNIVERSAL"
    : (globalThis.__BEYNORA_DATA__?.lang?.jurisdiction_id || "MX");
  const nextView = resolver();
  currentState.subGate = nextView.capabilities.subGates
    ? resolveSubGate(nextView.profile, currentState.subGate)
    : "";
  currentState.gardenLeaveAccepted = Boolean(
    nextView.capabilities.calc &&
    nextView.capabilities.rehire &&
    nextView.profile?.golden_bridge?.garden_leave_enabled !== false
  );
  if (!currentState.paperSize) currentState.paperSize = nextView.paperSize;
  return nextView;
}

function hydrateMountedSurface(surface) {
  const meta = globalThis.__BEYNORA_DATA__?.lang || {};
  initStaticNavigation($, meta);
  if (surface === "cedula" || surface === "delivery") {
    syncInputsFromState();
    updateScopeUi();
    renderEvidenceChips($, state, recalculateAll);
    renderHistoryDesk($, activeJurisdictionView().capabilities);
    recalculateAll();
  } else if (surface === "verify") {
    renderVerifyForensicPanel($, verifySession);
  }
}

if (typeof document !== "undefined") {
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
    initStaticNavigation($, meta);
    syncLocaleSummary($, state);
    if (window.self !== window.top) {
      const ib = $("iframeBlockBanner");
      if (ib) { ib.innerHTML = `${svgIcon("stop")} ${escapeHtml(t("iframeBlockedWarning"))}`; ib.classList.remove("hidden"); }
      return;
    }
    if (isInAppBrowser() && $("webviewBanner")) {
      $("webviewBanner").innerHTML = `${svgIcon("alert")} ${escapeHtml(t("webviewWarning"))}`;
      $("webviewBanner").classList.remove("hidden");
    }
    wizard = createWizardController({
      $,
      getState: () => state,
      getActiveProfile: activeProfile,
      getView: activeJurisdictionView,
      onSurfaceMounted: hydrateMountedSurface
    });
    bindDeskController({ $, getState: () => state, isMxTax: () => activeJurisdictionView().capabilities.tax, onHistoryChanged: () => renderHistoryDesk($, activeJurisdictionView().capabilities) });
    bindEvents({
      $,
      state,
      wizard,
      verifySession,
      activeProfile,
      loadPreset,
      applyJurisdictionChange: (nextJur) => {
        applyJurisdictionChange(nextJur);
        syncInputsFromState();
        updateScopeUi();
        recalculateAll();
      },
      syncInputsFromState,
      updateScopeUi,
      recalculateAll,
      clearVolatileStateSync,
      getLastReceiptPayload: () => lastReceiptPayload,
      txtFieldMap: DEFAULT_TXT_FIELD_MAP,
      numFieldMap: DEFAULT_NUM_FIELD_MAP,
      deskHandlers: { renderEvidenceChips, renderHistoryDesk, getView: activeJurisdictionView, getLastTax: () => lastTax }
    });
    bindStealthAndPanic({ onPanicPurge: executePanicPurge });
    bindLiptCatalogModal({ $, getState: () => state, getActiveProfile: activeProfile, getCapabilities: () => activeJurisdictionView().capabilities, onChange: () => { syncInputsFromState(); updateScopeUi(); recalculateAll(); } });
    loadPreset("BLANK");
    const wantVerify = typeof window !== "undefined" && window.location.hash === "#verify";
    if (wantVerify) {
      wizard.transitionUiState({ entryView: "workspace", mode: "verify", step: 1 });
      state.entryView = "workspace";
    } else {
      wizard.transitionUiState({ entryView: "entry", mode: "cedula", step: 1 });
      state.entryView = "entry";
    }
    syncEntryViewDom($, state);
    if (typeof window !== "undefined") {
      window.addEventListener("hashchange", () => {
        if (window.location.hash === "#verify") {
          wizard?.transitionUiState({ entryView: "workspace", mode: "verify", step: 1 });
          syncEntryViewDom($, state);
        }
      });
    }
  });
}

function loadPreset(id) {
  const p = getPresetById(id);
  applyPresetToState(state, p, activeProfile(), resolveSubGate);
  syncInputsFromState();
  updateScopeUi();
  recalculateAll();
}

function syncInputsFromState() {
  const setVal = (id, v) => { const el = $(id); if (el) el.value = v ?? ""; };
  const setChk = (id, v) => { const el = $(id); if (el) { el.checked = v; el.closest(".touch-check-card")?.classList.toggle("checked", v); } };
  DEFAULT_TXT_FIELD_MAP.forEach(([id, k]) => setVal("input" + id, state[k]));
  DEFAULT_NUM_FIELD_MAP.forEach(([id, k]) => setVal("input" + id, state[k]));
  setVal("actaFolios", state.actaFolios); setVal("actaAnexos", state.actaAnexos); setVal("actaObservaciones", state.actaObservaciones);
  $("inputLiptOther")?.classList.toggle("hidden", !state.liptOtherEnabled);
  [["chkLiptOther", "liptOtherEnabled"], ["chkLeymannWeekly", "leymannWeekly"], ["chkLeymannSixMonths", "leymannSixMonths"], ["chkGoldenBridge", "goldenBridgeAccepted"], ["chkGardenLeave", "gardenLeaveAccepted"]].forEach(([id, k]) => setChk(id, state[k]));
}

function updateScopeUi() {
  const view = activeJurisdictionView(), prof = view.profile, caps = view.capabilities;
  syncCaseUi({ $, state, view });
  renderProfileControls({ profile: prof, state, capabilities: caps, onChange: () => { renderExtraMarkerChips({ wrap: $("liptExtraChips"), profile: prof, state, capabilities: caps, onChange: recalculateAll }); recalculateAll(); } });
  renderExtraMarkerChips({ wrap: $("liptExtraChips"), profile: prof, state, capabilities: caps, onChange: () => { updateScopeUi(); recalculateAll(); } });
}

async function recalculateAll() {
  const mySeq = ++renderSeq, view = activeJurisdictionView(), prof = view.profile, caps = view.capabilities;
  state.antiguedad = (Number(state.antiguedadAnios) || 0) + (Math.min(11, Number(state.antiguedadMeses) || 0) / 12);
  const linterRes = sanitizeForensicText(state.hechosOriginales, null, state.linterSuppressedIds);
  state.hechosSanitizados = linterRes.sanitized;
  const allMarkers = [...state.liptMarkers];
  if (state.liptOtherEnabled && state.liptOtherText?.trim()) allMarkers.push(`LIPT_OTHER:${state.liptOtherText.trim()}`);
  const dateAlert = evaluatePrescriptionAlert({ fechaStr: state.fecha, isLabor: !caps.isSchool, warnDays: view.prescriptionWarnDays });
  if ($("dateAlertBox")) { $("dateAlertBox").classList.toggle("hidden", !dateAlert); $("dateAlertBox").classList.toggle("date-future-error", dateAlert?.type === "future_error"); $("dateAlertBox").textContent = dateAlert ? dateAlert.message : ""; }
  renderEmergencyAlerts($("emergencyTriageBox"), detectEmergencyTriage(state.hechosSanitizados, { selectedMarkers: allMarkers, ambito: state.ambito, customRules: view.emergencyRules, isUniversal: view.isUniversal }), escapeHtml);
  renderStep2AlertsHub($, {
    alerts: linterRes.alerts || [],
    redFlags: detectRedFlags(state.hechosSanitizados, null, { isUniversal: view.isUniversal }),
    suppressedIds: state.linterSuppressedIds,
    originalText: state.hechosOriginales,
    sanitizedText: state.hechosSanitizados,
    onRestoreRule: (a) => { if (!state.linterSuppressedIds.includes(a.id)) state.linterSuppressedIds.push(a.id); state.hechosSanitizados = undoLinterRule(state.hechosSanitizados, a); recalculateAll(); },
    onRestoreAll: (alertsList) => { (alertsList || []).forEach((a) => { if (a?.id && !state.linterSuppressedIds.includes(a.id)) state.linterSuppressedIds.push(a.id); }); recalculateAll(); },
    onReenableRule: (ruleId) => { state.linterSuppressedIds = restoreSuppressedRule(state.linterSuppressedIds, ruleId); recalculateAll(); }
  });
  const capacity = estimateSheetCapacity({ hechos: state.hechosSanitizados, markersCount: allMarkers.length, isLabor: !caps.isSchool });
  const sheetEl = $("cedulaDocument"); let forceCompact = Boolean(capacity.shouldCompact);
  sheetEl?.classList.toggle("sheet-compact", forceCompact);
  if ($("tenureRoundBadge")) { const rUp = caps.tax && state.antiguedadMeses > 6; $("tenureRoundBadge").classList.toggle("hidden", !rUp); $("tenureRoundBadge").textContent = rUp ? t("tenureRoundBadge").replace("{y}", String(state.antiguedadAnios + 1)) : ""; }
  let tax = null;
  if ((typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__) && caps.tax) {
    const exemptUmas = Number.isFinite(Number(prof?.golden_bridge?.exempt_umas_per_year)) ? Number(prof.golden_bridge.exempt_umas_per_year) : 90;
    const umaDailyCents = Math.round(state.umaDiariaPesos * 100) || Number(prof?.golden_bridge?.uma_daily_cents) || 11731;
    const umaYear = Number(prof?.golden_bridge?.uma_year) || 2026;
    tax = calculateFiduciaryTax({ settlementCents: Math.round(state.finiquitoPropuesto * 100), monthlySalaryCents: Math.round(state.salarioMensual * 100), tenureYears: state.antiguedad, umaDailyCents, exemptUmasPerYear: exemptUmas, umaYear });
    const setTxt = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    setTxt("lblFiscalExempt", formatMxnFromCents(tax.exemptAmountCents, state.lang)); setTxt("lblFiscalTaxable", formatMxnFromCents(tax.taxableBaseCents, state.lang));
    setTxt("lblFiscalIsr", tax.missingSalaryBasis ? t("missingSalaryIsr", state.lang) : `${formatMxnFromCents(tax.estimatedTaxCents, state.lang)} (${tax.effectiveTaxRatePercent}%)`);
    setTxt("lblFiscalNet", tax.missingSalaryBasis ? t("missingSalaryNet", state.lang) : formatMxnFromCents(tax.projectedNetCents, state.lang));
    setTxt("lblFiscalRate", `${t("lblEffRate", state.lang)}: ${tax.missingSalaryBasis ? "—" : `${tax.effectiveTaxRatePercent}%`}`);
    setTxt("lblFiscalEffYears", `${t("lblEffYears", state.lang)}: ${tax.effectiveYears ?? 0}`);
    setTxt("taxCapMeta", t("taxCapUmaFmt").replace("{y}", String(tax.effectiveYears ?? state.antiguedadAnios)).replace("{cap}", formatMxnFromCents(tax.exemptLimitCents ?? 0, state.lang)));
    const detailEl = $("taxDetailBox");
    if (detailEl) {
      if (tax.missingSalaryBasis) {
        detailEl.textContent = `${tax.effectiveYears} × ${tax.exemptUmasPerYear} UMAs = ${formatMxnFromCents(tax.exemptLimitCents, state.lang)} · ${t("missingSalaryIsr", state.lang)}`;
      } else {
        detailEl.innerHTML = [
          `<div><b>Art. 93-XIII:</b> ${tax.effectiveYears} × ${tax.exemptUmasPerYear} UMAs = ${escapeHtml(formatMxnFromCents(tax.exemptLimitCents, state.lang))} (${escapeHtml(t("lblTaxEx"))}: ${escapeHtml(formatMxnFromCents(tax.exemptAmountCents, state.lang))})</div>`,
          `<div><b>Art. 96:</b> ${escapeHtml(formatMxnFromCents(tax.bracketInfCents || 0, state.lang))}+ · ${tax.marginalRatePct || 0}% · ${escapeHtml(formatMxnFromCents(tax.fixedFeeCents || 0, state.lang))} → ${escapeHtml(formatMxnFromCents(tax.monthlyIsrCents || 0, state.lang))}/m</div>`,
          `<div><b>Art. 95:</b> ${tax.effectiveTaxRatePercent}% → ${escapeHtml(formatMxnFromCents(tax.estimatedTaxCents, state.lang))}</div>`
        ].join("");
      }
    }
    const pct = Math.round((tax.exemptAmountCents / (tax.totalSettlementCents || 1)) * 100);
    if ($("barExempt")) $("barExempt").style.width = `${pct}%`; if ($("barTaxable")) $("barTaxable").style.width = `${100 - pct}%`;
  } else if (caps.calc) tax = { missingSalaryBasis: true, totalSettlementCents: Math.round(state.finiquitoPropuesto * 100), exemptAmountCents: 0 };
  lastTax = tax;
  const hasValidDate = isValidNonFutureIsoDate(state.fecha), availGates = (prof?.sub_gates || []).map((g) => g.id);
  const fiduciaryActive = !caps.subGates || Boolean(view.activeSubGate);
  const popUnanswered = Array.isArray(state.popperianChecks) && state.popperianChecks.some((v) => v === null || v === undefined);
  const popPassed = !popUnanswered && Array.isArray(state.popperianChecks) && state.popperianChecks.every((v) => v === true);
  const dagEval = evaluateDag({ profileId: prof.id, claimantName: state.promovente, entityName: state.entidad, evidenceChannel: state.canal, hasCertainDate: hasValidDate, factDescription: state.hechosSanitizados, selectedMarkers: allMarkers, leymannWeeklyFreq: state.leymannWeekly, leymannSixMonths: state.leymannSixMonths, popperianPassed: popPassed, popperianUnanswered: popUnanswered, fiduciaryGateActive: fiduciaryActive, goldenBridgeAccepted: state.goldenBridgeAccepted, subGate: caps.subGates ? state.subGate : "", subGateLabel: view.activeSubGate?.label || "", availableSubGates: caps.subGates ? availGates : [] });
  state.esValido = dagEval.canEmitCedula;
  ["btnSignAndPrint", "btnDownloadReceiptJson", "btnCopySha", "btnCopyLawyerSummary"].forEach((id) => { const el = $(id); if (el) { el.disabled = !state.esValido; el.setAttribute("aria-disabled", String(!state.esValido)); el.title = state.esValido ? "" : t("btnCopyDisabledHint"); } });
  wizard?.syncReadiness({ state, dagEval, hasValidDate });
  renderFiduciaryAndLegalDrawer($, { profile: prof, subGateCfg: view.activeSubGate, isLabor: !caps.isSchool });
  renderNotarialSheet({ state, profile: prof, dagEval, tax, jurisdictionView: view });
  const normalizedFactsForDigest = String(state.hechosSanitizados || "").replace(/\r\n/g, "\n").trim();
  const factsDigestHex = normalizedFactsForDigest ? sha256Pure(normalizedFactsForDigest) : "";
  const payload = buildReceiptPayload({ schema: "beynora.receipt.v3", jurisdictionId: view.jurisdictionId, scope: state.ambito, subGate: caps.subGates ? state.subGate : "", date: state.fecha, claimantName: state.promovente, entityName: state.entidad, rfc: state.rfc, domicilio: state.domicilio, evidenceChannel: state.canal, factsDigest: factsDigestHex, classification: dagEval.classification, liptMarkers: allMarkers, tenureYears: caps.calc ? state.antiguedad : 0, settlementProposedCents: tax ? tax.totalSettlementCents : 0, exemptCents: tax ? tax.exemptAmountCents : 0, goldenBridgeAccepted: state.goldenBridgeAccepted, gardenLeaveAccepted: state.gardenLeaveAccepted, attachedFiles: state.attachedFiles });
  lastReceiptPayload = payload;
  const digest = await canonicalizeAndHash(payload);
  if (mySeq !== renderSeq) return;
  state.digestSha256 = digest;
  renderSheetSeal({ digestSha256: digest, scope: state.ambito, fecha: state.fecha, isGhost: isBlankGhostState(state) || !state.esValido });
  let isRealOverflow = measureSheetOverflow(sheetEl);
  if (isRealOverflow && !forceCompact) { forceCompact = true; sheetEl?.classList.add("sheet-compact"); isRealOverflow = measureSheetOverflow(sheetEl); }
  applySheetCapacityUi({ capacity, forceCompact, isRealOverflow, sheetEl, barEl: $("sheetCapacityBar"), labelEl: $("sheetCapacityLabel"), warnEl: $("prePrintOverflowWarn"), confirmBtnEl: $("btnConfirmPrint") });
}

function clearVolatileStateSync(nextEntryView = "workspace") {
  renderSeq++; lastReceiptPayload = null; lastTax = null;
  resetVerifySession(verifySession);
  document.querySelectorAll("dialog[open]").forEach((d) => d.close?.());
  resetCaseFields(state, { entryView: nextEntryView });
  ["evidenceFileHashStatus", "inputVerifyHash", "verifySealResult", "minutaCopyStatus", "lawyerSummaryStatus"].forEach((id) => { const el = $(id); if (el) { if ("value" in el) el.value = ""; el.textContent = ""; } });
  if ($("evidenceFileList")) $("evidenceFileList").innerHTML = ""; if ($("liptExtraChips")) $("liptExtraChips").innerHTML = "";
  ["btnSignAndPrint", "btnDownloadReceiptJson", "btnCopySha", "btnCopyLawyerSummary"].forEach((id) => { if ($(id)) $(id).disabled = true; });
  if ($("sheetSha256")) $("sheetSha256").textContent = "—";
  setPaperGeometry(state.paperSize);
  syncEntryViewDom($, state);
  wizard?.transitionUiState({ entryView: nextEntryView, mode: nextEntryView === "entry" ? "cedula" : wizard.getMode(), step: 1 });
  syncInputsFromState();
}

function executePanicPurge() {
  purgeAllLocalData();
  clearVolatileStateSync("entry");
  updateScopeUi();
  recalculateAll();
}
