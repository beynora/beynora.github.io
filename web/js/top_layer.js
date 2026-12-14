// web/js/top_layer.js
// Gestor Top-Layer unificado (<dialog>, popovers y overlay Sigilo con inert simétrico sobre header y #appMountRoot, GOLD-747)

let lastTriggerEl = null;

function resolveHeaderEl(doc) {
  return doc.getElementById("siteHeader") || doc.querySelector("header.site-header");
}

export function syncOverlayInertState() {
  if (typeof document === "undefined") return false;
  const hasDialog = Boolean(document.querySelector("dialog[open]"));
  const stealthEl = document.getElementById("stealthTerminalOverlay");
  const stealthActive = Boolean(stealthEl?.classList.contains("active"));
  const popEl = document.getElementById("caseMenuPopover");
  const popOpen = Boolean(popEl && !popEl.classList.contains("hidden"));
  const blockedByOverlay = hasDialog || stealthActive;

  const mountRoot = document.getElementById("appMountRoot");
  if (mountRoot) {
    mountRoot.inert = blockedByOverlay || popOpen;
    if (blockedByOverlay) mountRoot.setAttribute("aria-hidden", "true");
    else mountRoot.removeAttribute("aria-hidden");
  }

  const ws = document.getElementById("workspaceS1");
  if (ws) ws.inert = blockedByOverlay;

  const hdr = resolveHeaderEl(document);
  if (hdr) {
    hdr.inert = blockedByOverlay;
    if (blockedByOverlay) hdr.setAttribute("aria-hidden", "true");
    else hdr.removeAttribute("aria-hidden");
  }
  return blockedByOverlay;
}

export function closeCaseMenuPopover() {
  if (typeof document === "undefined") return;
  const pop = document.getElementById("caseMenuPopover");
  const btn = document.getElementById("btnCaseMenu");
  if (pop && !pop.classList.contains("hidden")) {
    pop.classList.add("hidden");
  }
  btn?.setAttribute("aria-expanded", "false");
  syncOverlayInertState();
}

export function openDialogTopLayer(dialogEl, triggerEl = null) {
  if (!dialogEl) return;
  closeCaseMenuPopover();
  if (typeof document !== "undefined") {
    lastTriggerEl = triggerEl || document.activeElement || null;
  }
  if (typeof dialogEl.showModal === "function") {
    if (!dialogEl.open) dialogEl.showModal();
  } else {
    dialogEl.setAttribute("open", "true");
  }
  if (!dialogEl.dataset.topLayerBound) {
    dialogEl.dataset.topLayerBound = "1";
    dialogEl.addEventListener("close", () => {
      syncOverlayInertState();
      if (lastTriggerEl && typeof lastTriggerEl.focus === "function" && lastTriggerEl.isConnected) {
        try { lastTriggerEl.focus({ preventScroll: true }); } catch { lastTriggerEl.focus(); }
      }
    });
  }
  syncOverlayInertState();
}

export function closeDialogTopLayer(dialogEl) {
  if (!dialogEl) return;
  if (typeof dialogEl.close === "function") {
    if (dialogEl.open) dialogEl.close();
  } else {
    dialogEl.removeAttribute("open");
    syncOverlayInertState();
  }
}
