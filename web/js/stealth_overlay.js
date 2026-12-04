// web/js/stealth_overlay.js
// Treisman-Goffman HUM-011 & Sarter-Woods Anti-Capture-Slip (ARB-BEYNORA-24 / D-19)
// Si existe un <dialog open>, Esc cierra el modal antes de activar Stealth; Shift+Esc purga RAM siempre.

import { t } from "./i18n.js";

let isOverlayActive = false;

function closeAnyOpenDialogs() {
  if (typeof document === "undefined") return;
  document.querySelectorAll("dialog[open]").forEach((dlg) => {
    if (typeof dlg.close === "function") dlg.close();
    else dlg.removeAttribute("open");
  });
}

export function setStealthOverlay(active) {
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

export function toggleStealthOverlay() {
  setStealthOverlay(!isOverlayActive);
}

export function isStealthActive() {
  return isOverlayActive;
}

export function bindStealthAndPanic({ onPanicPurge }) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const btnStealth = document.getElementById("btnStealthToggle");
  const btnExitOverlay = document.getElementById("btnExitStealthOverlay");
  const btnPanic = document.getElementById("btnPanic");
  const toolbar = document.querySelector(".apple-toolbar");

  if (btnStealth) btnStealth.addEventListener("click", toggleStealthOverlay);
  if (btnExitOverlay) btnExitOverlay.addEventListener("click", () => setStealthOverlay(false));

  if (btnPanic) {
    btnPanic.addEventListener("click", () => {
      closeAnyOpenDialogs();
      if (typeof onPanicPurge === "function") onPanicPurge();
      setStealthOverlay(true);
    });
  }

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && e.shiftKey) {
      e.preventDefault();
      closeAnyOpenDialogs();
      if (typeof onPanicPurge === "function") onPanicPurge();
      setStealthOverlay(true);
      return;
    }
    if (e.key === "Escape") {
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

  // Doble toque en esquina superior derecha para móviles (HUM-011)
  let lastTap = 0;
  if (toolbar) {
    toolbar.addEventListener("touchend", (e) => {
      const touch = e.changedTouches?.[0];
      if (!touch || touch.clientX < window.innerWidth * 0.65) return;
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
