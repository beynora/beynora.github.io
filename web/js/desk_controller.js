// web/js/desk_controller.js
// Controlador del Modo 2 (Ventanilla, seguimiento local en 2 pasos, confirmación de borrado e historial, LCOM4=1)

import { recordAnonymousOutcome, downloadAnonymousTelemetryJson, purgeAllLocalData } from "./telemetry.js";

export function bindDeskController({ $, getState, isMxTax, onHistoryChanged }) {
  const modal = $("feedbackModal");
  const root = $("appMountRoot") || document;
  const syncRadioCards = () => {
    modal?.querySelectorAll('input[type="radio"]').forEach((r) => {
      r.closest(".touch-check-card")?.classList.toggle("checked", r.checked);
    });
  };
  modal?.querySelectorAll('input[type="radio"]').forEach((r) =>
    r.addEventListener("change", syncRadioCards)
  );

  root.addEventListener("click", (e) => {
    const btn = e.target?.closest?.("button");
    if (!btn) return;
    if (btn.id === "btnOpenFeedback") {
      const state = getState();
      const isDemo = Boolean(state?.isDemoCase);
      const demoNote = $("demoTelemetryNote");
      demoNote?.classList.toggle("hidden", !isDemo);
      const submitBtn = $("btnSubmitFeedback");
      if (submitBtn) submitBtn.disabled = isDemo;
      syncRadioCards();
      modal?.showModal?.();
      return;
    }
    if (btn.id === "btnExportTelemetryDesk") {
      downloadAnonymousTelemetryJson();
      return;
    }
    if (btn.id === "btnClearHistory") {
      const clearBtn = $("btnClearHistory");
      const confirmWrap = $("clearHistoryConfirmWrap");
      if (confirmWrap) {
        confirmWrap.classList.remove("hidden");
        clearBtn?.classList.add("hidden");
      } else {
        purgeAllLocalData();
        onHistoryChanged?.();
      }
      return;
    }
    if (btn.id === "btnClearHistoryCancel") {
      $("clearHistoryConfirmWrap")?.classList.add("hidden");
      $("btnClearHistory")?.classList.remove("hidden");
      return;
    }
    if (btn.id === "btnClearHistoryConfirm") {
      purgeAllLocalData();
      $("clearHistoryConfirmWrap")?.classList.add("hidden");
      $("btnClearHistory")?.classList.remove("hidden");
      onHistoryChanged?.();
    }
  });

  $("btnCloseFeedback")?.addEventListener("click", () => modal?.close?.());

  $("btnSubmitFeedback")?.addEventListener("click", () => {
    const state = getState();
    if (state?.isDemoCase) return;
    const mxTaxActive = Boolean(typeof isMxTax === "function" ? isMxTax() : false);
    recordAnonymousOutcome({
      ambito: state.ambito,
      subGate: state.subGate || "",
      canal: state.canal || "",
      isDemo: Boolean(state.isDemoCase),
      antiguedad: state.antiguedad,
      diasRespuesta: Number($("fbDiasRespuesta")?.value || 3) || 0,
      resultadoRadicacion: document.querySelector('input[name="fbResultado"]:checked')?.value,
      respuestaPuenteOro: document.querySelector('input[name="fbRespuesta"]:checked')?.value,
      exencionArt93Aplicada: state.ambito === "laboral" && mxTaxActive && ($("fbExencionCheck")?.checked ?? false)
    });
    onHistoryChanged?.();
    modal?.close?.();
  });
}
