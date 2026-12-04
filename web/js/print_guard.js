// web/js/print_guard.js
// Guardia física de impresión a 1 hoja, detección WebView in-app (am-i-inapp-browser),
// controlador Top-Layer <dialog id="prePrintModal"> y copia rápida de Minuta 15 min.

import { t } from "./i18n.js";

const IN_APP_UA_RE = /WebView|(iPhone|iPod|iPad)(?!.*Safari\/)|Android.*(wv)|\bFB[\w_]+\/|\bInstagram|\bLine\/|\bMicroMessenger\/|\bWhatsApp/i;

export function isInAppBrowser(ua = globalThis.navigator?.userAgent || "") {
  return IN_APP_UA_RE.test(String(ua || ""));
}

export function estimateSheetCapacity({ hechos = "", markersCount = 0, isLabor = true } = {}) {
  const text = String(hechos || "").trim();
  const textLen = Array.from(text).length;
  const lineBreaks = (text.match(/\n/g) || []).length;
  const charLoad = textLen + lineBreaks * 65 + (Number(markersCount) || 0) * 45 + (isLabor ? 320 : 280);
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

export function measureSheetOverflow(sheetEl) {
  if (!sheetEl) return false;
  if (typeof window !== "undefined" && window.innerWidth > 768 && sheetEl.clientHeight > 0) {
    return sheetEl.scrollHeight > sheetEl.clientHeight + 2;
  }
  if (typeof document === "undefined" || !document.body) return false;
  const clone = sheetEl.cloneNode(true);
  clone.removeAttribute("id");
  clone.classList.add("sheet-measure-host");
  document.body.appendChild(clone);
  try {
    return clone.clientHeight > 0 && clone.scrollHeight > clone.clientHeight + 2;
  } finally {
    document.body.removeChild(clone);
  }
}

export function applySheetCapacityUi({ capacity, forceCompact = false, isRealOverflow = false, sheetEl, barEl, labelEl, warnEl, confirmBtnEl }) {
  const hardOverflow = Boolean(isRealOverflow);
  const compactActive = Boolean(forceCompact || capacity?.shouldCompact || hardOverflow);
  if (sheetEl) {
    sheetEl.classList.toggle("sheet-compact", compactActive);
  }
  if (barEl && capacity) {
    barEl.style.width = `${hardOverflow ? 100 : capacity.pct}%`;
    barEl.classList.toggle("warn", Boolean(capacity.shouldCompact && !capacity.isOver && !hardOverflow));
    barEl.classList.toggle("over", Boolean(capacity.isOver || hardOverflow));
  }
  if (labelEl && capacity) {
    const key = hardOverflow || capacity.isOver ? "capacityOver" : capacity.shouldCompact ? "capacityCompact" : "capacityOk";
    labelEl.textContent = `${hardOverflow ? 100 : capacity.pct}% · ${t(key)}`;
  }
  if (warnEl) {
    warnEl.textContent = hardOverflow ? t("overflowBlocked") : "";
    warnEl.classList.toggle("hidden", !hardOverflow);
  }
  if (confirmBtnEl) {
    confirmBtnEl.disabled = hardOverflow;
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

export function buildActaIt({ state, profile }) {
  const base =
    profile?.kit_ventanilla?.acta_it_plantilla ||
    "Entrego equipo propiedad de la institución en buen estado para deslinde de adeudo IT: Laptop Marca/Serie [________], Teléfono/SIM [________], Credencial [________].";
  const fecha = state?.fecha?.trim() || "Fecha de hoy";
  const prom = state?.promovente?.trim() || "Promovente";
  const ent = state?.entidad?.trim() || "Institución";
  const hashPrefix = String(state?.digestSha256 || "").slice(0, 12);
  return `[Acta de Entrega Equipo IT · ${fecha}]\nEntrega: ${prom}\nRecibe: ${ent}\nReferencia Cédula SHA-256: ${hashPrefix}\n\n${base}\nRecibido conforme (Nombre, Fecha y Firma): ____________________________\n`;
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
