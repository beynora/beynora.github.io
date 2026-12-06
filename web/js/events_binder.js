// web/js/events_binder.js — Enlace limpio de eventos DOM sin mutación cruzada de Modo 1/3 (v3.3.0)

import { t } from "./i18n.js";
import { computeFileSha256, downloadCanonicalReceiptJson } from "./crypto_ots.js";
import { bindPrePrintModal, buildMinuta15m, buildActaIt, buildLawyerSummaryText, copyTextToClipboard, setPaperGeometry } from "./print_guard.js";
import { verifyReceiptIntoSession, verifyHashInputInSession, verifyEvidenceFileInSession } from "./verify_controller.js";
import { renderVerifyResult, renderVerifyForensicPanel } from "./verify_panel_ui.js";
import { syncEntryViewDom } from "./case_ui_sync.js";

export function resolveSubGate(prof, current) {
  const s = prof?.sub_gates || [];
  return s.some((g) => g.id === current) ? current : (s[0]?.id || "");
}

export function bindEvents({
  $,
  state,
  wizard,
  verifySession,
  activeProfile,
  loadPreset,
  syncInputsFromState,
  updateScopeUi,
  recalculateAll,
  clearVolatileStateSync,
  getLastReceiptPayload,
  txtFieldMap,
  numFieldMap,
  deskHandlers = {}
}) {
  document.querySelectorAll(".mode-tab").forEach((tab) =>
    tab.addEventListener("click", () => {
      wizard?.setMode(tab.dataset.mode);
      syncEntryViewDom($, state);
    })
  );

  $("btnBackToEntry")?.addEventListener("click", () => {
    wizard?.transitionUiState({ entryView: "entry", mode: "prepare", step: 1 });
    syncEntryViewDom($, state);
  });

  const openBlankScope = (scope) => {
    clearVolatileStateSync("workspace");
    state.ambito = scope;
    state.subGate = scope === "laboral" ? resolveSubGate(activeProfile(), "") : "";
    wizard?.transitionUiState({ entryView: "workspace", mode: "prepare", step: 1 });
    syncInputsFromState();
    updateScopeUi();
    recalculateAll();
  };
  $("btnEntryPrepareLabor")?.addEventListener("click", () => openBlankScope("laboral"));
  $("btnEntryPrepareSchool")?.addEventListener("click", () => openBlankScope("escolar"));
  $("btnEntryDemoLabor")?.addEventListener("click", () => {
    loadPreset("G-01");
    wizard?.transitionUiState({ entryView: "workspace", mode: "prepare", step: 1 });
    syncEntryViewDom($, state);
  });
  $("btnEntryDemoSchool")?.addEventListener("click", () => {
    loadPreset("G-11");
    wizard?.transitionUiState({ entryView: "workspace", mode: "prepare", step: 1 });
    syncEntryViewDom($, state);
  });
  $("btnEntryVerify")?.addEventListener("click", () => {
    wizard?.transitionUiState({ entryView: "workspace", mode: "verify" });
    syncEntryViewDom($, state);
    renderVerifyForensicPanel($, verifySession);
  });

  [1, 2, 3, 4].forEach((step) =>
    $(`btnStep${step}`)?.addEventListener("click", () => wizard?.setStep(step))
  );
  $("btnStepPrev")?.addEventListener("click", () => wizard?.setStep((wizard.getStep() || 1) - 1));
  $("btnStepNext")?.addEventListener("click", () => wizard?.setStep((wizard.getStep() || 1) + 1));

  const menuBtn = $("btnCaseMenu");
  const menuPop = $("caseMenuPopover");
  const setMenuOpen = (open) => {
    if (!menuPop) return;
    menuPop.classList.toggle("hidden", !open);
    menuBtn?.setAttribute("aria-expanded", String(Boolean(open)));
  };
  menuBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = menuPop?.classList.contains("hidden");
    setMenuOpen(Boolean(isHidden));
  });
  document.addEventListener("click", (e) => {
    if (menuPop && !menuPop.classList.contains("hidden") && !menuPop.contains(e.target) && e.target !== menuBtn) {
      setMenuOpen(false);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menuPop && !menuPop.classList.contains("hidden")) {
      setMenuOpen(false);
    }
  });

  const langPrefix = globalThis.__BEYNORA_DATA__?.lang?.navPrefix ?? "";
  $("selectLang")?.addEventListener("change", (e) => {
    const slug = e.target.value;
    if (!slug || typeof window === "undefined") return;
    if (window.location.protocol === "file:") {
      const notice = $("fileProtocolLangNotice");
      if (notice) {
        notice.textContent = t("fileProtocolLangWarn");
        notice.classList.remove("hidden");
      }
      const curSlug = globalThis.__BEYNORA_DATA__?.lang?.slug;
      if (curSlug) e.target.value = curSlug;
      return;
    }
    window.location.href = `${langPrefix}${slug}/index.html`;
  });

  $("selectJurisdiction")?.addEventListener("change", (e) => {
    state.isDemoCase = false;
    state.jurisdictionId = e.target.value === "UNIVERSAL" ? "UNIVERSAL" : (globalThis.__BEYNORA_DATA__?.lang?.jurisdiction_id || "MX");
    state.subGate = state.ambito === "laboral" ? resolveSubGate(activeProfile(), state.subGate) : "";
    setMenuOpen(false);
    updateScopeUi();
    recalculateAll();
  });

  $("selectPaperSize")?.addEventListener("change", (e) => {
    state.paperSize = e.target.value === "letter" ? "letter" : "A4";
    setPaperGeometry(state.paperSize);
    setMenuOpen(false);
    updateScopeUi();
    recalculateAll();
  });

  $("btnLoadDemo")?.addEventListener("click", () => {
    const demoId = state.ambito === "escolar" ? "G-11" : "G-01";
    setMenuOpen(false);
    loadPreset(demoId);
    syncEntryViewDom($, state);
  });
  $("btnNewCase")?.addEventListener("click", () => {
    clearVolatileStateSync("workspace");
    updateScopeUi();
    recalculateAll();
  });

  [["btnScopeLaboral", "laboral"], ["btnScopeEscolar", "escolar"]].forEach(([id, scope]) =>
    $(id)?.addEventListener("click", () => {
      state.isDemoCase = false;
      state.ambito = scope;
      state.subGate = scope === "laboral" ? resolveSubGate(activeProfile(), state.subGate) : "";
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
      state.subGate = btn.dataset.subgate || resolveSubGate(activeProfile(), "");
      document.querySelectorAll(".subgate-btn").forEach((b) => b.classList.toggle("active", b === btn));
      updateScopeUi();
      recalculateAll();
    })
  );

  txtFieldMap.forEach(([id, key]) =>
    $("input" + id)?.addEventListener("input", (e) => {
      state[key] = e.target.value;
      recalculateAll();
    })
  );

  numFieldMap.forEach(([id, key, min, max = Number.MAX_SAFE_INTEGER]) =>
    $("input" + id)?.addEventListener("input", (e) => {
      const parsed = parseFloat(e.target.value);
      const val = Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : min;
      state[key] = key === "umaDiariaPesos" ? val : Math.round(val * 100) / 100;
      recalculateAll();
    })
  );

  [
    ["chkLeymannWeekly", "leymannWeekly"],
    ["chkLeymannSixMonths", "leymannSixMonths"],
    ["chkGoldenBridge", "goldenBridgeAccepted"],
    ["chkGardenLeave", "gardenLeaveAccepted"]
  ].forEach(([id, key]) =>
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
    const files = Array.from(e.target.files || []);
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
      if (status) status.textContent = `⚠️ ${err.message}`;
    } finally {
      e.target.value = "";
    }
  });

  $("btnCopySha")?.addEventListener("click", async () => {
    if (!state.esValido || !state.digestSha256) return;
    const ok = await copyTextToClipboard(state.digestSha256);
    const status = $("evidenceFileHashStatus");
    if (status && ok) status.textContent = t("shaCopied");
  });

  $("inputVerifyHash")?.addEventListener("input", (e) => {
    const out = $("verifySealResult");
    const res = verifyHashInputInSession(verifySession, e.target.value);
    renderVerifyResult(out, res);
    renderVerifyForensicPanel($, verifySession);
  });

  $("inputReceiptFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    const out = $("verifySealResult");
    if (!file || !out) return;
    try {
      const res = await verifyReceiptIntoSession(verifySession, await file.text(), $("inputVerifyHash")?.value || "");
      renderVerifyResult(out, res);
      renderVerifyForensicPanel($, verifySession);
    } catch {
      verifySession.receipt = null;
      renderVerifyResult(out, { ok: false, status: "invalid", computedSha256: "", expectedSha256: "" });
      renderVerifyForensicPanel($, verifySession);
    } finally {
      e.target.value = "";
    }
  });

  $("inputVerifyEvidenceFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    const out = $("verifySealResult");
    if (!file || !out) return;
    try {
      const res = await verifyEvidenceFileInSession(verifySession, file, $("inputVerifyHash")?.value || "");
      renderVerifyResult(out, res);
      renderVerifyForensicPanel($, verifySession);
    } catch (err) {
      verifySession.lastFileResult = { ok: false, status: "invalid", detail: `⚠️ ${err.message}` };
      renderVerifyResult(out, verifySession.lastFileResult);
      renderVerifyForensicPanel($, verifySession);
    } finally {
      e.target.value = "";
    }
  });

  $("btnDownloadReceiptJson")?.addEventListener("click", () => {
    if (state.esValido) downloadCanonicalReceiptJson(getLastReceiptPayload(), state.digestSha256);
  });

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

  ["actaFolios", "actaAnexos", "actaObservaciones"].forEach((id) =>
    $(id)?.addEventListener("input", (e) => { state[id] = e.target.value; })
  );

  [["btnCopyMinuta", buildMinuta15m, "minutaCopied"], ["btnCopyActaIt", buildActaIt, "actaItCopied"]].forEach(([btnId, builder, okKey]) =>
    $(btnId)?.addEventListener("click", async () => {
      const ok = await copyTextToClipboard(builder({ state, profile: activeProfile() }));
      const status = $("minutaCopyStatus");
      if (status) status.textContent = ok ? t(okKey) : t("minutaCopyError");
    })
  );

  $("btnCopyLawyerSummary")?.addEventListener("click", async () => {
    if (!state.esValido) return;
    const txt = buildLawyerSummaryText({
      state,
      view: deskHandlers.getView?.(),
      tax: deskHandlers.getLastTax?.(),
      digestSha256: state.digestSha256
    });
    const ok = await copyTextToClipboard(txt);
    const status = $("lawyerSummaryStatus") || $("evidenceFileHashStatus");
    if (status) status.textContent = ok ? t("lawyerSummaryCopied") : t("minutaCopyError");
  });

  $("btnMobInspector")?.addEventListener("click", () => wizard?.setMobilePane("inspector"));
  $("btnMobSheet")?.addEventListener("click", () => wizard?.setMobilePane("sheet"));

  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) clearVolatileStateSync();
  });
}
