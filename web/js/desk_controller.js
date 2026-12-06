// web/js/desk_controller.js
// Controlador del Modo 2 (Ventanilla, seguimiento local en 2 pasos, confirmación de borrado e historial, LCOM4=1)

import { recordAnonymousOutcome, downloadAnonymousTelemetryJson, purgeAllLocalData } from "./telemetry.js";

export function bindDeskController({ $, getState, isMxTax, onHistoryChanged }) {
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
    const state = getState();
    const demoNote = $("demoTelemetryNote");
    demoNote?.classList.toggle("hidden", !state?.isDemoCase);
    syncRadioCards();
    modal?.showModal?.();
  });
  $("btnCloseFeedback")?.addEventListener("click", () => modal?.close?.());
  $("btnExportTelemetryDesk")?.addEventListener("click", () => downloadAnonymousTelemetryJson());

  const clearBtn = $("btnClearHistory");
  const confirmWrap = $("clearHistoryConfirmWrap");
  const hideConfirm = () => {
    confirmWrap?.classList.add("hidden");
    clearBtn?.classList.remove("hidden");
  };
  clearBtn?.addEventListener("click", () => {
    if (confirmWrap) {
      confirmWrap.classList.remove("hidden");
      clearBtn.classList.add("hidden");
    } else {
      purgeAllLocalData();
      onHistoryChanged?.();
    }
  });
  $("btnClearHistoryCancel")?.addEventListener("click", hideConfirm);
  $("btnClearHistoryConfirm")?.addEventListener("click", () => {
    purgeAllLocalData();
    hideConfirm();
    onHistoryChanged?.();
  });

  $("btnSubmitFeedback")?.addEventListener("click", () => {
    const state = getState();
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
