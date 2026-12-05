// web/js/events_binder.js — Enlace de eventos DOM del Inspector Socrático Beynora v1.0.1

import { t } from "./i18n.js";
import { computeFileSha256, verifyReceiptJsonBundle, downloadCanonicalReceiptJson } from "./crypto_ots.js";
import { bindPrePrintModal, buildMinuta15m, buildActaIt, copyTextToClipboard } from "./print_guard.js";
import { recordAnonymousOutcome, downloadAnonymousTelemetryJson } from "./telemetry.js";

export function resolveSubGate(prof, current) {
  const s = prof?.sub_gates || [];
  return s.some((g) => g.id === current) ? current : (s[0]?.id || "");
}

export function defaultSubGate(prof) {
  return resolveSubGate(prof, "");
}

export function bindEvents(
  $,
  state,
  activeProfile,
  syncInputsFromState,
  updateScopeUi,
  recalculateAll,
  updateVerifySealStatus,
  clearVolatileStateSync,
  getLastReceiptPayload,
  TXT_FIELD_MAP,
  NUM_FIELD_MAP
) {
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
      recalculateAll();
    })
  );

  TXT_FIELD_MAP.forEach(([id, key]) =>
    $("input" + id)?.addEventListener("input", (e) => {
      state[key] = e.target.value;
      recalculateAll();
    })
  );

  NUM_FIELD_MAP.forEach(([id, key, min]) =>
    $("input" + id)?.addEventListener("input", (e) => {
      const val = parseFloat(e.target.value);
      state[key] = Number.isFinite(val) ? Math.max(min, val) : min;
      recalculateAll();
    })
  );

  [
    ["chkLeymannWeekly", "leymannWeekly"],
    ["chkLeymannSixMonths", "leymannSixMonths"],
    ["chkGoldenBridge", "goldenBridgeAccepted"]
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
    const file = e.target.files?.[0];
    const status = $("evidenceFileHashStatus");
    if (!file) return;
    try {
      const hex = await computeFileSha256(file);
      const tag = `[${t("evTag")}: ${hex.slice(0, 16)}]`;
      const cleaned = String(state.canal || "").replace(/\s*\[[^\]\n]+:\s*[0-9a-f]{16}\]/gi, "").trim();
      state.canal = cleaned ? `${cleaned} ${tag}` : tag;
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
      out.textContent = res.ok
        ? t("verifyReceiptOk")
        : (res.status === "tampered" ? t("verifyReceiptTampered") : t("verifyReceiptInvalid"));
    } catch {
      out.textContent = t("verifyReceiptInvalid");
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

  [
    ["btnCopyMinuta", buildMinuta15m, "minutaCopied"],
    ["btnCopyActaIt", buildActaIt, "actaItCopied"]
  ].forEach(([btnId, builder, okKey]) =>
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
    const isMxRegime = activeProfile()?.tax_regime === "MX_LISR_93";
    recordAnonymousOutcome({
      ambito: state.ambito,
      antiguedad: state.antiguedad,
      resultadoRadicacion: document.querySelector('input[name="fbResultado"]:checked')?.value,
      respuestaPuenteOro: document.querySelector('input[name="fbRespuesta"]:checked')?.value,
      exencionArt93Aplicada: state.ambito === "laboral" && isMxRegime && ($("fbExencionCheck")?.checked ?? false)
    });
    modal?.close?.();
  });

  window.addEventListener("pagehide", (e) => {
    if (!e.persisted) clearVolatileStateSync();
  });
}
