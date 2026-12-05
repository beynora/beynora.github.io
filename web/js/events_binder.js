// web/js/events_binder.js — Enlace de eventos DOM del Wizard Beynora v2.0.0

import { t } from "./i18n.js";
import { computeFileSha256, verifyReceiptJsonBundle, compareFileToSeal, downloadCanonicalReceiptJson } from "./crypto_ots.js";
import { bindPrePrintModal, buildMinuta15m, buildActaIt, buildLawyerSummaryText, copyTextToClipboard, setPaperGeometry } from "./print_guard.js";
import { recordAnonymousOutcome, downloadAnonymousTelemetryJson, purgeAllLocalData } from "./telemetry.js";

export function resolveSubGate(prof, current) {
  const s = prof?.sub_gates || [];
  return s.some((g) => g.id === current) ? current : (s[0]?.id || "");
}

export function defaultSubGate(prof) {
  return resolveSubGate(prof, "");
}

export function bindEvents({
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
  getLastReceiptPayload,
  txtFieldMap,
  numFieldMap,
  deskHandlers = {}
}) {
  document.querySelectorAll(".mode-tab").forEach((tab) =>
    tab.addEventListener("click", () => wizard?.setMode(tab.dataset.mode))
  );

  [1, 2, 3, 4].forEach((step) =>
    $(`btnStep${step}`)?.addEventListener("click", () => wizard?.setStep(step))
  );
  $("btnStepPrev")?.addEventListener("click", () => wizard?.setStep((wizard.getStep() || 1) - 1));
  $("btnStepNext")?.addEventListener("click", () => wizard?.setStep((wizard.getStep() || 1) + 1));

  const langPrefix = globalThis.__BEYNORA_DATA__?.lang?.navPrefix ?? "";
  $("selectLang")?.addEventListener("change", (e) => {
    const slug = e.target.value;
    if (slug && typeof window !== "undefined") {
      window.location.href = `${langPrefix}${slug}/index.html`;
    }
  });
  $("selectJurisdiction")?.addEventListener("change", (e) => {
    state.jurisdictionId = e.target.value === "UNIVERSAL" ? "UNIVERSAL" : (globalThis.__BEYNORA_DATA__?.lang?.jurisdiction_id || "MX");
    state.subGate = state.ambito === "laboral" ? resolveSubGate(activeProfile(), state.subGate) : "";
    $("localeSettingsDrawer")?.removeAttribute("open");
    updateScopeUi();
    recalculateAll();
  });
  $("selectPaperSize")?.addEventListener("change", (e) => {
    state.paperSize = e.target.value === "letter" ? "letter" : "A4";
    setPaperGeometry(state.paperSize);
    $("localeSettingsDrawer")?.removeAttribute("open");
    updateScopeUi();
    recalculateAll();
  });
  $("btnJumpSpecialistGuide")?.addEventListener("click", () => {
    wizard?.setMode("prepare");
    wizard?.setStep(4);
    const d = $("specialistGuideStep4");
    if (d) {
      d.open = true;
      d.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
    }
  });

  $("btnLoadDemo")?.addEventListener("click", () => {
    const demoId = state.ambito === "escolar" ? "G-11" : "G-01";
    loadPreset(demoId);
  });
  $("btnNewCase")?.addEventListener("click", () => {
    clearVolatileStateSync();
    updateScopeUi();
    recalculateAll();
  });

  [["btnScopeLaboral", "laboral"], ["btnScopeEscolar", "escolar"]].forEach(([id, scope]) =>
    $(id)?.addEventListener("click", () => {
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
      state.subGate = btn.dataset.subgate || defaultSubGate(activeProfile());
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
      const tags = state.attachedFiles.map((f) => `[${t("evTag")}: ${f.sha256.slice(0, 16)}]`).join(" ");
      const cleaned = String(state.canal || "").replace(/\s*\[[^\]\n]+:\s*[0-9a-f]{16}\]/gi, "").trim();
      state.canal = cleaned ? `${cleaned} ${tags}` : tags;
      if ($("inputCanal")) $("inputCanal").value = state.canal;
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
    if (!state.digestSha256) return;
    const ok = await copyTextToClipboard(state.digestSha256);
    const status = $("evidenceFileHashStatus");
    if (status && ok) status.textContent = t("shaCopied");
  });

  $("inputVerifyHash")?.addEventListener("input", updateVerifySealStatus);
  $("inputReceiptFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    const out = $("verifySealResult");
    if (!file || !out) return;
    try {
      const res = await verifyReceiptJsonBundle(await file.text(), $("inputVerifyHash")?.value || "");
      out.classList.remove("hidden");
      if (deskHandlers.renderVerifyResult) deskHandlers.renderVerifyResult(out, res);
      else out.textContent = res.ok ? t("verifyReceiptOk") : (res.status === "tampered" ? t("verifyReceiptTampered") : t("verifyReceiptInvalid"));
    } catch {
      out.classList.remove("hidden");
      out.textContent = t("verifyReceiptInvalid");
    } finally {
      e.target.value = "";
    }
  });

  $("inputVerifyEvidenceFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    const out = $("verifySealResult");
    if (!file || !out) return;
    try {
      const res = await compareFileToSeal(file, $("inputVerifyHash")?.value || state.digestSha256);
      out.classList.remove("hidden");
      if (deskHandlers.renderVerifyResult) deskHandlers.renderVerifyResult(out, res);
      else out.textContent = res.ok ? t("verifySealMatch") : t("verifySealMismatch");
    } catch (err) {
      out.classList.remove("hidden");
      out.textContent = `⚠️ ${err.message}`;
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
  const syncRadioCards = () => {
    modal?.querySelectorAll('input[type="radio"]').forEach((r) => {
      r.closest(".touch-check-card")?.classList.toggle("checked", r.checked);
    });
  };
  modal?.querySelectorAll('input[type="radio"]').forEach((r) =>
    r.addEventListener("change", syncRadioCards)
  );
  $("btnOpenFeedback")?.addEventListener("click", () => {
    syncRadioCards();
    modal?.showModal?.();
  });
  $("btnCloseFeedback")?.addEventListener("click", () => modal?.close?.());
  $("btnExportTelemetry")?.addEventListener("click", () => downloadAnonymousTelemetryJson());
  $("btnExportTelemetryDesk")?.addEventListener("click", () => downloadAnonymousTelemetryJson());
  $("btnClearHistory")?.addEventListener("click", () => {
    purgeAllLocalData();
    deskHandlers.renderHistoryDesk?.($);
  });
  $("btnSubmitFeedback")?.addEventListener("click", () => {
    const isMxRegime = Boolean(deskHandlers.isMxTax ? deskHandlers.isMxTax() : (activeProfile()?.tax_regime === "MX_LISR_93"));
    recordAnonymousOutcome({
      ambito: state.ambito,
      antiguedad: state.antiguedad,
      diasRespuesta: Number($("fbDiasRespuesta")?.value || 3) || 0,
      resultadoRadicacion: document.querySelector('input[name="fbResultado"]:checked')?.value,
      respuestaPuenteOro: document.querySelector('input[name="fbRespuesta"]:checked')?.value,
      exencionArt93Aplicada: state.ambito === "laboral" && isMxRegime && ($("fbExencionCheck")?.checked ?? false)
    });
    deskHandlers.renderHistoryDesk?.($);
    modal?.close?.();
  });

  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) clearVolatileStateSync();
  });
}
