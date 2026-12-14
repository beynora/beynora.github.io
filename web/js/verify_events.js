// web/js/verify_events.js
// Manejadores de eventos aislados de la superficie Verificar (#modeVerify, D-V5-07 / GOLD-466)

import { t } from "./i18n.js";
import { copyTextToClipboard } from "./print_guard.js";
import {
  verifyReceiptIntoSession,
  verifyHashInputInSession,
  verifyEvidenceFilesBatchInSession,
  compareFactsTextInSession,
  buildVerifyCliCommand
} from "./verify_controller.js";
import { renderVerifyResult, renderVerifyForensicPanel } from "./verify_panel_ui.js";

export function bindVerifyEvents({ $, root, verifySession }) {
  const runVerifyEvidenceBatch = async (files) => {
    const out = $("verifySealResult");
    if (!files?.length || !out) return;
    try {
      const res = await verifyEvidenceFilesBatchInSession(verifySession, files, $("inputVerifyHash")?.value || "");
      renderVerifyResult(out, res.lastResult || res);
      renderVerifyForensicPanel($, verifySession);
    } catch (err) {
      verifySession.lastFileResult = { ok: false, status: "invalid", detail: err.message };
      renderVerifyResult(out, verifySession.lastFileResult);
      renderVerifyForensicPanel($, verifySession);
    }
  };

  root.addEventListener("click", async (e) => {
    const btn = e.target?.closest?.("button");
    if (btn?.id !== "btnCopyVerifyCli") return;
    const ok = await copyTextToClipboard(buildVerifyCliCommand(verifySession.receiptFileName));
    const status = $("verifyCliCopyStatus");
    if (status) status.textContent = ok ? t("verifyCliCopied") : t("minutaCopyError");
  });

  root.addEventListener("input", (e) => {
    const el = e.target;
    if (!el || !el.id) return;
    if (el.id === "inputVerifyHash") {
      const out = $("verifySealResult");
      const res = verifyHashInputInSession(verifySession, el.value);
      renderVerifyResult(out, res);
      renderVerifyForensicPanel($, verifySession);
      return;
    }
    if (el.id === "inputVerifyFactsCompare") {
      const box = $("verifyFactsCompareResult");
      if (!box) return;
      const res = compareFactsTextInSession(verifySession, el.value);
      box.classList.toggle("hidden", !res);
      box.textContent = res ? res.detail : "";
    }
  });

  root.addEventListener("dragover", (e) => {
    const dz = e.target?.closest?.("#verifyEvidenceDropzone");
    if (!dz) return;
    e.preventDefault();
    dz.classList.add("drag-over");
  });

  root.addEventListener("dragleave", (e) => {
    const dz = e.target?.closest?.("#verifyEvidenceDropzone");
    if (dz) dz.classList.remove("drag-over");
  });

  root.addEventListener("drop", async (e) => {
    const dz = e.target?.closest?.("#verifyEvidenceDropzone");
    if (!dz) return;
    e.preventDefault();
    dz.classList.remove("drag-over");
    await runVerifyEvidenceBatch(e.dataTransfer?.files);
  });

  root.addEventListener("change", async (e) => {
    const el = e.target;
    if (!el || !el.id) return;
    if (el.id === "inputReceiptFile") {
      const file = el.files?.[0];
      const out = $("verifySealResult");
      if (!file || !out) return;
      try {
        const res = await verifyReceiptIntoSession(verifySession, await file.text(), $("inputVerifyHash")?.value || "", file.name);
        renderVerifyResult(out, res);
        renderVerifyForensicPanel($, verifySession);
      } catch {
        verifySession.receipt = null;
        renderVerifyResult(out, { ok: false, status: "invalid", computedSha256: "", expectedSha256: "" });
        renderVerifyForensicPanel($, verifySession);
      } finally {
        el.value = "";
      }
      return;
    }
    if (el.id === "inputVerifyEvidenceFile") {
      try {
        await runVerifyEvidenceBatch(el.files);
      } finally {
        el.value = "";
      }
    }
  });
}
