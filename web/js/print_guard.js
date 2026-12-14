// web/js/print_guard.js
// Guardia física de impresión a 1 hoja, detección WebView in-app (am-i-inapp-browser),
// controlador Top-Layer <dialog id="prePrintModal"> y copia rápida de Minuta 15 min.

import { t } from "./i18n.js";

const IN_APP_UA_RE = /WebView|(iPhone|iPod|iPad)(?!.*Safari\/)|Android.*(wv)|\bFB[\w_]+\/|\bInstagram|\bLine\/|\bMicroMessenger\/|\bWhatsApp/i;

export function isInAppBrowser(ua = globalThis.navigator?.userAgent || "") {
  return IN_APP_UA_RE.test(String(ua || ""));
}

const PAPER_DIMS = {
  A4: { w: 210, h: 297, maxH: 277, pageKeyword: "A4" },
  letter: { w: 215.9, h: 279.4, maxH: 259, pageKeyword: "letter" }
};

function syncPrePrintPaperLabel(paperSize = "letter") {
  if (typeof document === "undefined") return;
  const el = document.getElementById("ppItemPaper");
  if (!el) return;
  const isA4 = String(paperSize || "").toUpperCase() === "A4";
  const slug = String(globalThis.__BEYNORA_DATA__?.lang?.slug || "es-mx").toLowerCase();
  const letterWord = slug.startsWith("es") ? "Carta" : "Letter";
  const baseTxt = t("ppB2");
  if (baseTxt && baseTxt !== "ppB2") {
    el.textContent = baseTxt.replace(/\b(Carta|Letter|A4)\b/i, isA4 ? "A4" : letterWord);
  }
}

export function setPaperGeometry(paperSize = "letter") {
  const key = String(paperSize || "").toUpperCase() === "A4" ? "A4" : "letter";
  const dims = PAPER_DIMS[key];
  const wStr = `${dims.w}mm`;
  const hStr = `${dims.h}mm`;
  const maxHStr = `${dims.maxH}mm`;
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.style.setProperty("--page-w", wStr);
    root.style.setProperty("--page-h", hStr);
    root.style.setProperty("--print-max-h", maxHStr);
    syncPrePrintPaperLabel(key);
    let styleEl = document.getElementById("beynoraPaperRule");
    if (!styleEl && document.head) {
      styleEl = document.createElement("style");
      styleEl.id = "beynoraPaperRule";
      document.head.appendChild(styleEl);
    }
    if (styleEl) {
      styleEl.textContent = `@page{size:${dims.pageKeyword} portrait;margin:12mm 14mm}`;
    }
  }
  return { paperSize: key, w: wStr, h: hStr, maxH: maxHStr, pageKeyword: dims.pageKeyword };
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

export function syncPrePrintOpsecNote(el, opsecText) {
  if (!el) return;
  const txt = String(opsecText || "").trim();
  el.classList.toggle("hidden", !txt);
  el.textContent = txt ? `${t("prePrintOpsecLbl")}: ${txt}` : "";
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

function docMeta(state) {
  return {
    fecha: state?.fecha?.trim() || t("dt"),
    prom: state?.promovente?.trim() || t("dm"),
    ent: state?.entidad?.trim() || t("dn"),
    hash: String(state?.digestSha256 || "").slice(0, 12)
  };
}

export function buildMinuta15m({ state, profile }) {
  const m = docMeta(state);
  const base = profile?.kit_ventanilla?.minuta_15m_plantilla || t("md");
  return `[${t("mt")} · ${m.fecha}]\n${t("mp")}: ${m.prom}\n${t("me")}: ${m.ent}\nSHA-256: ${m.hash}\n\n${base}\n`;
}

export function buildActaIt({ state, profile }) {
  const m = docMeta(state);
  const base = profile?.kit_ventanilla?.acta_it_plantilla || t("af");
  const extras = [];
  if (state?.actaFolios?.trim()) extras.push(`${t("lblActaFolios")}: ${state.actaFolios.trim()}`);
  if (state?.actaAnexos?.trim()) extras.push(`${t("lblActaAnexos")}: ${state.actaAnexos.trim()}`);
  if (state?.actaObservaciones?.trim()) extras.push(`${t("lblActaObs")}: ${state.actaObservaciones.trim()}`);
  const extraBlock = extras.length ? `${extras.join(" | ")}\n` : "";
  return `[${t("ag")} · ${m.fecha}]\n${t("al")}: ${m.prom}\n${t("ac")}: ${m.ent}\nSHA-256: ${m.hash}\n\n${base}\n${extraBlock}${t("as")}\n`;
}

function formatSummaryMoney(cents, view) {
  const meta = view || {};
  const locale = String(meta.locale || "es-MX").replace("_", "-");
  const ccy = meta.currency || "MXN";
  const num = (Math.max(0, Number(cents) || 0) / 100).toLocaleString(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  if (!ccy || ccy === "NONE") return num;
  if (ccy === "EUR") return `${num} €`;
  const sym = ccy === "ILS" ? "₪" : "$";
  return `${sym}${num}`;
}

export function buildLawyerSummaryText({ state = {}, view = null, tax = null, digestSha256 = "" } = {}) {
  const isLabor = (state.ambito || "laboral") === "laboral";
  const jur = view?.isUniversal ? "Universal" : (view?.nativeJurisdiction || view?.jurisdictionId || "");
  const m = docMeta(state);
  const auth = view?.activeSubGate?.label || view?.profile?.recipient_authority || "";
  const nMark = (state.liptMarkers || []).length + (state.liptOtherEnabled && state.liptOtherText?.trim() ? 1 : 0);
  const facts = String(state.hechosSanitizados || state.hechosOriginales || "").replace(/\s+/g, " ").trim().slice(0, 160);
  const files = Array.isArray(state.attachedFiles) ? state.attachedFiles : [];
  const lines = [
    `[BEYNORA] ${t(isLabor ? "scopeLaboral" : "scopeEscolar")} (${jur}) · ${m.fecha}`,
    `${t("mp")}: ${m.prom} | ${t("me")}: ${m.ent}${auth ? ` | ${auth}` : ""}`,
    `${t("lblMarkers")}: ${nMark}${state.leymannWeekly ? ` (${t("chkFreqWeek")})` : ""}`,
    facts && `${t("lblFacts")}: ${facts}`,
    `${t("lblProof")}: ${state.canal?.trim() || "-"} · ${t("filesAttachedFmt").replace("{n}", String(files.length))}`
  ].filter(Boolean);
  if (isLabor && (state.antiguedadAnios || state.antiguedadMeses || state.finiquitoPropuesto || tax?.totalSettlementCents)) {
    const yrs = state.antiguedadAnios || 0;
    const mos = state.antiguedadMeses || 0;
    const tenureTxt = t("tenureFmt").replace("{y}", String(yrs)).replace("{m}", String(mos));
    const propCents = state.finiquitoPropuesto ? Math.round(Number(state.finiquitoPropuesto) * 100) : (tax?.totalSettlementCents || 0);
    const propMoney = formatSummaryMoney(propCents, view);
    let taxNote = "";
    if (view?.capabilities?.tax && tax && !tax.missingSalaryBasis) {
      taxNote = ` | ${t("lblTaxEx")}: ${formatSummaryMoney(tax.exemptAmountCents, view)} · ${t("lblTaxNet")}: ${formatSummaryMoney(tax.projectedNetCents, view)}`;
    }
    lines.push(`${t("lblYears")}: ${tenureTxt} | ${t("lblProposal")}: ${propMoney}${taxNote}`);
  }
  lines.push(`SHA-256: ${String(digestSha256 || state.digestSha256 || "").slice(0, 16)}...`);
  return lines.join("\n");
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
  ta.style.insetInlineStart = "-9999px";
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
