// web/js/events_binder.js — Enlace cohesivo por superficie con delegación O(1) para montaje por modo activo (v3.4.0)

import { t } from "./i18n.js";
import { computeFileSha256, downloadCanonicalReceiptJson } from "./crypto_ots.js";
import { bindPrePrintModal, buildMinuta15m, buildActaIt, buildLawyerSummaryText, copyTextToClipboard, setPaperGeometry } from "./print_guard.js";
import { renderVerifyForensicPanel } from "./verify_panel_ui.js";
import { syncEntryViewDom } from "./case_ui_sync.js";
import { openDialogTopLayer, closeDialogTopLayer, syncOverlayInertState } from "./top_layer.js";
import { bindVerifyEvents } from "./verify_events.js";

export function resolveSubGate(prof, current) {
  const s = prof?.sub_gates || [];
  return s.some((g) => g.id === current) ? current : (s[0]?.id || "");
}

function hasActiveCaseData(state) {
  return Boolean(
    !state?.isDemoCase &&
    (String(state?.promovente || "").trim() ||
      String(state?.entidad || "").trim() ||
      String(state?.hechosOriginales || state?.hechosSanitizados || "").trim() ||
      (state?.attachedFiles || []).length > 0)
  );
}

function bindNavigationAndLocaleEvents({ $, state, wizard, activeProfile, loadPreset, applyJurisdictionChange, syncInputsFromState, updateScopeUi, recalculateAll, clearVolatileStateSync }) {
  const menuBtn = $("btnCaseMenu");
  const menuPop = $("caseMenuPopover");
  const setMenuOpen = (open) => {
    if (!menuPop) return;
    menuPop.classList.toggle("hidden", !open);
    menuBtn?.setAttribute("aria-expanded", String(Boolean(open)));
    syncOverlayInertState();
  };

  const goBackToEntry = () => {
    setMenuOpen(false);
    wizard?.transitionUiState({ entryView: "entry", mode: "cedula", step: 1 });
    syncEntryViewDom($, state);
  };

  $("btnBackToEntry")?.addEventListener("click", goBackToEntry);

  menuBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    setMenuOpen(Boolean(menuPop?.classList.contains("hidden")));
  });
  document.addEventListener("click", (e) => {
    if (menuPop && !menuPop.classList.contains("hidden") && !menuPop.contains(e.target) && e.target !== menuBtn) {
      setMenuOpen(false);
    }
  });

  ["linkGuidePortable", "linkSha256Sums"].forEach((id) => {
    $(id)?.addEventListener("click", (e) => {
      if (typeof window !== "undefined" && window.location.protocol === "file:") {
        const dlg = $("portableGuideModal");
        if (dlg) {
          e.preventDefault();
          openDialogTopLayer(dlg, e.currentTarget);
        }
      }
    });
  });
  $("btnClosePortableGuide")?.addEventListener("click", () => {
    closeDialogTopLayer($("portableGuideModal"));
  });

  const langPrefix = globalThis.__BEYNORA_DATA__?.lang?.navPrefix ?? "";
  $("selectLang")?.addEventListener("change", (e) => {
    const slug = e.target.value;
    if (!slug || typeof window === "undefined") return;
    const curSlug = globalThis.__BEYNORA_DATA__?.lang?.slug;
    if (window.location.protocol === "file:") {
      const notice = $("fileProtocolLangNotice");
      if (notice) {
        notice.textContent = t("fileProtocolLangWarn");
        notice.classList.remove("hidden");
      }
      if (curSlug) e.target.value = curSlug;
      return;
    }
    if (hasActiveCaseData(state)) {
      const msg = t("langSwitchConfirm");
      const ok = typeof window.confirm === "function"
        ? window.confirm(msg !== "langSwitchConfirm" ? msg : "Al cambiar de idioma se reiniciará la sesión actual en RAM sin guardar datos en disco. ¿Continuar?")
        : true;
      if (!ok) {
        if (curSlug) e.target.value = curSlug;
        return;
      }
    }
    window.location.href = `${langPrefix}${slug}/index.html`;
  });

  const applyPaperChoice = (nextVal) => {
    state.paperSize = nextVal === "letter" ? "letter" : "A4";
    setPaperGeometry(state.paperSize);
    setMenuOpen(false);
    updateScopeUi();
    recalculateAll();
  };

  $("prePrintPaperSeg")?.addEventListener("click", (e) => {
    const opt = e.target?.closest?.("button[data-paper-opt]")?.dataset?.paperOpt;
    if (opt) applyPaperChoice(opt);
  });

  return { setMenuOpen, openBlankScope: (scope) => {
    clearVolatileStateSync("workspace");
    state.ambito = scope;
    state.subGate = scope === "laboral" ? resolveSubGate(activeProfile(), "") : "";
    wizard?.transitionUiState({ entryView: "workspace", mode: "cedula", step: 1 });
    syncInputsFromState();
    updateScopeUi();
    recalculateAll();
  }, loadPreset };
}

function bindMountRootDelegation(ctx, nav) {
  const { $, state, wizard, verifySession, activeProfile, loadPreset, syncInputsFromState, updateScopeUi, recalculateAll, clearVolatileStateSync, getLastReceiptPayload, txtFieldMap, numFieldMap, deskHandlers = {} } = ctx;
  const root = $("appMountRoot") || document;
  const txtMap = new Map(txtFieldMap.map(([id, key]) => [`input${id}`, key]));
  const numMap = new Map(numFieldMap.map(([id, key, min, max = Number.MAX_SAFE_INTEGER]) => [`input${id}`, { key, min, max }]));
  const chkMap = new Map([
    ["chkLeymannWeekly", "leymannWeekly"],
    ["chkLeymannSixMonths", "leymannSixMonths"],
    ["chkGoldenBridge", "goldenBridgeAccepted"],
    ["chkGardenLeave", "gardenLeaveAccepted"]
  ]);
  const actaSet = new Set(["actaFolios", "actaAnexos", "actaObservaciones"]);

  root.addEventListener("click", async (e) => {
    const stepBtn = e.target?.closest?.(".step-pill[data-step]");
    if (stepBtn) { wizard?.setStep(Number(stepBtn.dataset.step)); return; }

    const scopeBtn = e.target?.closest?.("button[data-scope-val]");
    if (scopeBtn) {
      const scope = scopeBtn.dataset.scopeVal || "laboral";
      state.isDemoCase = false;
      state.ambito = scope;
      state.subGate = scope === "laboral" ? resolveSubGate(activeProfile(), state.subGate) : "";
      state.liptMarkers = [];
      state.liptOtherEnabled = false;
      state.liptOtherText = "";
      syncInputsFromState();
      updateScopeUi();
      recalculateAll();
      return;
    }

    const subBtn = e.target?.closest?.(".subgate-btn[data-subgate]");
    if (subBtn) {
      state.subGate = subBtn.dataset.subgate || resolveSubGate(activeProfile(), "");
      document.querySelectorAll(".subgate-btn").forEach((b) => b.classList.toggle("active", b === subBtn));
      updateScopeUi();
      recalculateAll();
      return;
    }

    const btn = e.target?.closest?.("button");
    if (!btn) return;
    if (btn.dataset.entryScope) {
      nav.openBlankScope(btn.dataset.entryScope);
      return;
    }
    if (btn.dataset.entryPreset) {
      loadPreset(btn.dataset.entryPreset);
      wizard?.transitionUiState({ entryView: "workspace", mode: "cedula", step: 1 });
      syncEntryViewDom($, state);
      return;
    }
    if (btn.dataset.entryAction === "verify" || btn.id === "btnEntryVerify") {
      wizard?.transitionUiState({ entryView: "workspace", mode: "verify" });
      syncEntryViewDom($, state);
      renderVerifyForensicPanel($, verifySession);
      return;
    }
    if (btn.dataset.entryAction === "delivery" || btn.id === "btnEntryDelivery" || btn.id === "btnOpenDeliverySurface") {
      wizard?.transitionUiState({ entryView: "workspace", mode: "delivery" });
      syncEntryViewDom($, state);
      return;
    }
    switch (btn.id) {
      case "btnBackToCedula":
        wizard?.transitionUiState({ entryView: "workspace", mode: "cedula", step: 4 });
        syncEntryViewDom($, state);
        break;
      case "btnNewCase": {
        if (hasActiveCaseData(state) && typeof window !== "undefined" && typeof window.confirm === "function") {
          const msg = t("langSwitchConfirm");
          if (!window.confirm(msg !== "langSwitchConfirm" ? msg : "¿Iniciar un caso en blanco y descartar el borrador actual en memoria?")) break;
        }
        clearVolatileStateSync("workspace");
        updateScopeUi();
        recalculateAll();
        break;
      }
      case "btnStepPrev": wizard?.setStep((wizard.getStep() || 1) - 1); break;
      case "btnStepNext": wizard?.setStep((wizard.getStep() || 1) + 1); break;
      case "btnMobInspector": wizard?.setMobilePane("inspector"); break;
      case "btnMobSheet": wizard?.setMobilePane("sheet"); break;
      case "btnCopySha": {
        if (!state.esValido || !state.digestSha256) break;
        const ok = await copyTextToClipboard(state.digestSha256);
        const status = $("evidenceFileHashStatus");
        if (status && ok) status.textContent = t("shaCopied");
        break;
      }
      case "btnDownloadReceiptJson":
        if (state.esValido) downloadCanonicalReceiptJson(getLastReceiptPayload(), state.digestSha256);
        break;
      case "btnSignAndPrint": {
        if (!state.esValido) break;
        const preDlg = $("prePrintModal");
        if (preDlg) openDialogTopLayer(preDlg, btn);
        else window.print();
        break;
      }
      case "btnCopyLawyerSummary": {
        if (!state.esValido) break;
        const txt = buildLawyerSummaryText({
          state,
          view: deskHandlers.getView?.(),
          tax: deskHandlers.getLastTax?.(),
          digestSha256: state.digestSha256
        });
        const ok = await copyTextToClipboard(txt);
        const status = $("lawyerSummaryStatus") || $("evidenceFileHashStatus");
        if (status) status.textContent = ok ? t("lawyerSummaryCopied") : t("minutaCopyError");
        break;
      }
      case "btnCopyMinuta": {
        const ok = await copyTextToClipboard(buildMinuta15m({ state, profile: activeProfile() }));
        const status = $("minutaCopyStatus");
        if (status) status.textContent = ok ? t("minutaCopied") : t("minutaCopyError");
        break;
      }
      case "btnCopyActaIt": {
        const ok = await copyTextToClipboard(buildActaIt({ state, profile: activeProfile() }));
        const status = $("actaItCopyStatus") || $("minutaCopyStatus");
        if (status) status.textContent = ok ? t("actaItCopied") : t("minutaCopyError");
        break;
      }
      case "btnTaxDetailToggle": {
        const box = $("taxDetailBox");
        if (box) {
          const isOpen = box.classList.toggle("hidden") === false;
          btn.setAttribute("aria-expanded", String(isOpen));
        }
        break;
      }
      default: break;
    }
  });

  root.addEventListener("input", (e) => {
    const el = e.target;
    if (!el || !el.id) return;
    if (txtMap.has(el.id)) {
      state[txtMap.get(el.id)] = el.value;
      recalculateAll();
      return;
    }
    if (numMap.has(el.id)) {
      const cfg = numMap.get(el.id);
      const parsed = parseFloat(el.value);
      const val = Number.isFinite(parsed) ? Math.min(cfg.max, Math.max(cfg.min, parsed)) : cfg.min;
      state[cfg.key] = cfg.key === "umaDiariaPesos" ? val : Math.round(val * 100) / 100;
      recalculateAll();
      return;
    }
    if (actaSet.has(el.id)) {
      state[el.id] = el.value;
    }
  });

  root.addEventListener("change", async (e) => {
    const el = e.target;
    if (!el || !el.id) return;
    if (el.id === "selectJurisdiction") {
      if (typeof ctx.applyJurisdictionChange === "function") {
        ctx.applyJurisdictionChange(el.value);
      } else {
        state.isDemoCase = false;
        state.jurisdictionId = el.value === "UNIVERSAL" ? "UNIVERSAL" : (globalThis.__BEYNORA_DATA__?.lang?.jurisdiction_id || "MX");
        state.subGate = state.ambito === "laboral" ? resolveSubGate(activeProfile(), state.subGate) : "";
        updateScopeUi();
        recalculateAll();
      }
      return;
    }
    if (chkMap.has(el.id)) {
      state[chkMap.get(el.id)] = el.checked;
      el.closest(".touch-check-card")?.classList.toggle("checked", el.checked);
      recalculateAll();
      return;
    }
    if (el.id === "chkLiptOther") {
      state.liptOtherEnabled = el.checked;
      el.closest(".touch-check-card")?.classList.toggle("checked", el.checked);
      $("inputLiptOther")?.classList.toggle("hidden", !state.liptOtherEnabled);
      recalculateAll();
      return;
    }
    if (el.id === "inputEvidenceFile") {
      const files = Array.from(el.files || []);
      const status = $("evidenceFileHashStatus");
      if (!files.length) return;
      try {
        for (const file of files) {
          const hex = await computeFileSha256(file);
          state.attachedFiles.push({ name: file.name, size: file.size, sha256: hex });
        }
        if (status) status.textContent = t("filesAttachedFmt").replace("{n}", String(state.attachedFiles.length));
        deskHandlers.renderEvidenceChips?.($, state, recalculateAll);
        recalculateAll();
      } catch (err) {
        if (status) status.textContent = err.message;
      } finally {
        el.value = "";
      }
    }
  });
}

export function bindEvents(ctx) {
  const nav = bindNavigationAndLocaleEvents(ctx);
  bindMountRootDelegation(ctx, nav);
  bindVerifyEvents({ $: ctx.$, root: ctx.$("appMountRoot") || document, verifySession: ctx.verifySession });

  bindPrePrintModal({
    dialogEl: ctx.$("prePrintModal"),
    btnConfirmEl: ctx.$("btnConfirmPrint"),
    btnCancelEl: ctx.$("btnCancelPrint"),
    onConfirmPrint: () => window.print()
  });

  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) ctx.clearVolatileStateSync();
  });
}
