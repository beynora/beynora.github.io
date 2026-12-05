// web/js/stealth_overlay.js
// Treisman-Goffman HUM-011 & Sarter-Woods Anti-Capture-Slip (ARB-BEYNORA-24 / D-95)
// #btnPanic vive dentro del menú #caseMenuPopover separado de #btnStealthToggle; #brandWordmark siempre visible en móvil.

import { t } from "./i18n.js";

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
  }
  if (btn) {
    btn.textContent = isOverlayActive ? t("btnStealthNormal") : t("btnStealth");
  }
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
  const stealthBrand = document.getElementById("brandWordmark") || document.querySelector(".suite-brand");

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
    });
  }

  btnCancelPurge?.addEventListener("click", () => {
    if (typeof confirmModal?.close === "function") confirmModal.close();
    else confirmModal?.removeAttribute("open");
  });
  btnConfirmPurge?.addEventListener("click", runImmediatePurge);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && e.shiftKey) {
      e.preventDefault();
      runImmediatePurge();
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
        }
        return;
      }
      toggleStealthOverlay();
    }
  });

  // Doble toque en #brandWordmark (siempre visible en 360px y escritorio) sin colisionar con acciones primarias
  let lastTap = 0;
  if (stealthBrand) {
    stealthBrand.addEventListener("touchend", (e) => {
      const now = Date.now();
      if (now - lastTap < 350) {
        e.preventDefault();
        toggleStealthOverlay();
        lastTap = 0;
      } else {
        lastTap = now;
      }
    });
  }
}
