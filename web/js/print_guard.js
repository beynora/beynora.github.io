// web/js/print_guard.js
// Guardia física de impresión a 1 hoja, detección WebView in-app (am-i-inapp-browser),
// controlador Top-Layer <dialog id="prePrintModal"> y copia rápida de Minuta 15 min.

import { t } from "./i18n.js";

const IN_APP_UA_RE = /WebView|(iPhone|iPod|iPad)(?!.*Safari\/)|Android.*(wv)|\bFB[\w_]+\/|\bInstagram|\bLine\/|\bMicroMessenger\/|\bWhatsApp/i;

export function isInAppBrowser(ua = globalThis.navigator?.userAgent || "") {
  return IN_APP_UA_RE.test(String(ua || ""));
}

export function estimateSheetCapacity({ hechos = "", markersCount = 0, isLabor = true } = {}) {
  const textLen = Array.from(String(hechos || "").trim()).length;
  const charLoad = textLen + (Number(markersCount) || 0) * 45 + (isLabor ? 320 : 280);
  const maxChars = 1450;
  const compactAt = 820;
  const pct = Math.min(100, Math.round((charLoad / maxChars) * 100));
  return {
    charLoad,
    pct,
    shouldCompact: charLoad >= compactAt,
    isOver: charLoad > maxChars
  };
}

export function applySheetCapacityUi({ capacity, sheetEl, barEl, labelEl }) {
  if (sheetEl) {
    sheetEl.classList.toggle("sheet-compact", Boolean(capacity?.shouldCompact));
  }
  if (barEl && capacity) {
    barEl.style.width = `${capacity.pct}%`;
    barEl.classList.toggle("warn", capacity.shouldCompact && !capacity.isOver);
    barEl.classList.toggle("over", capacity.isOver);
  }
  if (labelEl && capacity) {
    const key = capacity.isOver ? "capacityOver" : capacity.shouldCompact ? "capacityCompact" : "capacityOk";
    labelEl.textContent = `${capacity.pct}% · ${t(key)}`;
  }
}

export function bindPrePrintModal({ dialogEl, btnConfirmEl, btnCancelEl, onConfirmPrint }) {
  if (!dialogEl) return;
  if (btnCancelEl) {
    btnCancelEl.addEventListener("click", () => dialogEl.close());
  }
  if (btnConfirmEl) {
    btnConfirmEl.addEventListener("click", () => {
      dialogEl.close();
      if (typeof onConfirmPrint === "function") onConfirmPrint();
    });
  }
}

export function buildMinuta15m({ state, profile }) {
  const base =
    profile?.kit_ventanilla?.minuta_15m_plantilla ||
    "Hago constar por escrito los acuerdos y posturas tratadas en esta reunión sin renuncia a mis derechos.";
  const fecha = state?.fecha?.trim() || "Fecha de hoy";
  const prom = state?.promovente?.trim() || "Promovente";
  const ent = state?.entidad?.trim() || "Institución";
  const hashPrefix = String(state?.digestSha256 || "").slice(0, 12);
  return `[Minuta 15 min · ${fecha}]\nPromovente: ${prom}\nEntidad: ${ent}\nReferencia Cédula SHA-256: ${hashPrefix}\n\n${base}\n`;
}

export async function copyTextToClipboard(text) {
  const str = String(text || "");
  if (!str) return false;
  try {
    if (globalThis.navigator?.clipboard?.writeText) {
      await globalThis.navigator.clipboard.writeText(str);
      return true;
    }
  } catch {
    // Fallback abajo
  }
  if (typeof document === "undefined") return false;
  const ta = document.createElement("textarea");
  ta.value = str;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}
