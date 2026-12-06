// web/js/stealth_overlay.js
// Treisman-Goffman HUM-011 & Sarter-Woods Anti-Capture-Slip (ARB-BEYNORA-24 / D-05.B / ARB-BEYNORA-47)
// Sin disparo accidental de Sigilo con Esc simple en escritorio; atajo intencional Alt+H / Ctrl+Shift+H + botón Ocultar d=1 + Shift+Esc purga.

import { t } from "./i18n.js";
import { syncOverlayInertState } from "./case_ui_sync.js";

let isOverlayActive = false;

function closeAnyOpenDialogs() {
  if (typeof document === "undefined") return;
  document.querySelectorAll("dialog[open]").forEach((dlg) => {
    if (typeof dlg.close === "function") dlg.close();
    else dlg.removeAttribute("open");
  });
}

function setStealthOverlay(active) {
  isOverlayActive = Boolean(active);
  if (typeof document === "undefined") return;
  const overlay = document.getElementById("stealthTerminalOverlay");
  const btn = document.getElementById("btnStealthToggle");
  if (overlay) {
    overlay.classList.toggle("active", isOverlayActive);
    overlay.setAttribute("aria-hidden", String(!isOverlayActive));
    const topLbl = overlay.querySelector(".stealth-top-bar span");
    const preLog = overlay.querySelector(".stealth-log");
    if (topLbl) topLbl.textContent = t("stealthOverlayTitle");
    if (preLog) preLog.textContent = t("stealthOverlayHint");
  }
  if (btn) {
    btn.textContent = isOverlayActive ? t("btnStealthNormal") : t("btnStealth");
  }
  syncOverlayInertState();
}

function toggleStealthOverlay() {
  setStealthOverlay(!isOverlayActive);
}

export function bindStealthAndPanic({ onPanicPurge }) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const btnStealth = document.getElementById("btnStealthToggle");
  const btnExitOverlay = document.getElementById("btnExitStealthOverlay");
  const btnPanic = document.getElementById("btnPanic");
  const confirmModal = document.getElementById("confirmPurgeModal");
  const btnConfirmPurge = document.getElementById("btnConfirmPurge");
  const btnCancelPurge = document.getElementById("btnCancelPurge");

  const runImmediatePurge = () => {
    closeAnyOpenDialogs();
    document.getElementById("caseMenuPopover")?.classList.add("hidden");
    if (typeof onPanicPurge === "function") onPanicPurge();
    setStealthOverlay(true);
  };

  if (btnStealth) btnStealth.addEventListener("click", toggleStealthOverlay);
  if (btnExitOverlay) btnExitOverlay.addEventListener("click", () => setStealthOverlay(false));

  if (btnPanic) {
    btnPanic.addEventListener("click", () => {
      document.getElementById("caseMenuPopover")?.classList.add("hidden");
      if (confirmModal && typeof confirmModal.showModal === "function") {
        confirmModal.showModal();
      } else if (confirmModal) {
        confirmModal.setAttribute("open", "true");
      } else {
        runImmediatePurge();
      }
      syncOverlayInertState();
    });
  }

  btnCancelPurge?.addEventListener("click", () => {
    if (typeof confirmModal?.close === "function") confirmModal.close();
    else confirmModal?.removeAttribute("open");
    syncOverlayInertState();
  });
  btnConfirmPurge?.addEventListener("click", runImmediatePurge);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && e.shiftKey) {
      e.preventDefault();
      runImmediatePurge();
      return;
    }
    if ((e.altKey || (e.ctrlKey && e.shiftKey)) && String(e.key || "").toLowerCase() === "h") {
      e.preventDefault();
      toggleStealthOverlay();
      return;
    }
    if (e.key === "Escape") {
      const menuPop = document.getElementById("caseMenuPopover");
      if (menuPop && !menuPop.classList.contains("hidden")) {
        menuPop.classList.add("hidden");
        return;
      }
      const openDialog = document.querySelector("dialog[open]");
      if (openDialog) {
        if (!e.isTrusted && typeof openDialog.close === "function") {
          openDialog.close();
          syncOverlayInertState();
        }
        return;
      }
      if (isOverlayActive) {
        setStealthOverlay(false);
      }
    }
  });
}
