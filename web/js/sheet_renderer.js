// web/js/sheet_renderer.js
// Renderizador puro de la Hoja Carta/A4 (The Living Parchment) desde __BEYNORA_DATA__ + QR SVG + BiDi RTL

import { t, getActiveLangMeta } from "./i18n.js";
import { renderQrSvg } from "./qr_svg.js";
import { DagClassification } from "./dag_engine.js";
import { escapeHtml } from "./inspector_ui.js";

export function formatMxnFromCents(cents, lang = null) {
  const meta = getActiveLangMeta();
  const localeMap = { es: "es-MX", en: "en-US", "en-us": "en-US", fr: "fr-FR", "fr-fr": "fr-FR", he: "he-IL", "he-il": "he-IL" };
  const locale = (meta.locale || "").replace("_", "-") || localeMap[lang] || "es-MX";
  const ccy = meta.currency || "MXN";
  const sym = ccy === "EUR" ? "€" : ccy === "ILS" ? "₪" : "$";
  return sym + (cents / 100).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function renderNotarialSheet({ state, profile, dagEval, tax }) {
  const lang = state.lang || "es";
  const fmt = (c) => formatMxnFromCents(c, lang);
  const isLabor = state.ambito === "laboral";
  const subGateCfg = isLabor
    ? (profile?.sub_gates || []).find((g) => g.id === state.subGate) || (profile?.sub_gates || [])[0] || null
    : null;

  const $ = (id) => document.getElementById(id);

  if ($("sheetTitle")) $("sheetTitle").textContent = isLabor ? t("sheetTitleLaboral", lang) : t("sheetTitleEscolar", lang);

  if ($("sheetDate")) {
    $("sheetDate").textContent = state.fecha ? t("dc", lang).replace("{d}", state.fecha) : t("dp", lang);
  }

  if ($("sheetRegime")) {
    const cls = dagEval?.classification === DagClassification.SystematicLipt5dAccredited ? t("cl", lang) : t("cp", lang);
    $("sheetRegime").textContent = t("rg", lang).replace("{c}", cls);
  }

  const sheetDest = $("sheetDestinatario");
  if (sheetDest) {
    const entidad = state.entidad?.trim() || t("de", lang);
    const rfcStr = state.rfc?.trim()
      ? ` · ${escapeHtml(t("tx", lang))}: <span dir="ltr" class="ltr-iso">${escapeHtml(state.rfc.trim().toUpperCase())}</span>`
      : "";
    const domStr = state.domicilio?.trim() ? ` · ${escapeHtml(t("ad", lang))}: ${escapeHtml(state.domicilio.trim())}` : "";
    const authBase = subGateCfg?.label || profile?.recipient_authority || t("rs", lang);
    const auth = isLabor ? `${t("rl", lang)} (${authBase})` : authBase;
    const cc = subGateCfg?.cc_authority || profile?.cc_authority || "";
    sheetDest.innerHTML = `<b>${escapeHtml(entidad)}</b>${rfcStr}${domStr} — ${escapeHtml(t("at", lang))}: ${escapeHtml(auth)}${cc ? `<div style="font-size:9px;color:#475569">${escapeHtml(t("cc", lang))}: ${escapeHtml(cc)}</div>` : ""}`;
  }

  if ($("sheetPromovente")) {
    const prom = state.promovente?.trim() || (isLabor ? t("pl", lang) : t("ps", lang));
    const standing = profile?.standing_label || (isLabor ? t("sl", lang) : t("ss", lang));
    $("sheetPromovente").textContent = `${prom} (${standing})`;
  }

  if ($("sheetCanal")) $("sheetCanal").textContent = state.canal?.trim() || t("pf", lang);

  const sheetFacts = $("sheetFacts");
  if (sheetFacts) {
    sheetFacts.className = state.hechosSanitizados?.trim() ? "section-body" : "section-body ghost";
    sheetFacts.textContent = state.hechosSanitizados?.trim() ? state.hechosSanitizados : t("factsPlaceholder", lang);
  }

  if ($("sheetMarkersList")) {
    const qs = profile?.lipt_questions || [];
    const labels = (state.liptMarkers || []).map((m) => qs.find((q) => q.marker === m || q.id === m)?.legal_marker || m);
    if (state.liptOtherEnabled && state.liptOtherText?.trim()) {
      labels.push(`LIPT-OTHER: ${state.liptOtherText.trim()}`);
    }
    $("sheetMarkersList").textContent = labels.length ? `LIPT-5D: ${labels.join(" · ")}` : `LIPT-5D: ${t("nm", lang)}`;
  }

  const sheetBridge = $("sheetGoldenBridge");
  if (sheetBridge) {
    if (state.goldenBridgeAccepted === false) {
      sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(t("b0", lang))}</div><div class="golden-bridge-text">${escapeHtml(t("b1", lang))}</div>`;
    } else if (isLabor) {
      const title = profile?.golden_bridge?.bridge_title || t("b2", lang);
      const rehire = profile?.golden_bridge?.rehire_clause_text || "Eligible for Rehire";
      const gateExtra = subGateCfg ? ` <b>${escapeHtml(subGateCfg.primary_statute)}:</b> ${escapeHtml(subGateCfg.clause_text)}` : "";
      const isMxTax = profile?.tax_regime === "MX_LISR_93" || (!profile?.tax_regime && tax && typeof tax.estimatedTaxCents === "number");
      if (tax && isMxTax) {
        const netHtml = tax.missingSalaryBasis
          ? escapeHtml(t("b4", lang))
          : `${escapeHtml(t("b3", lang))} <b dir="ltr" class="ltr-iso">${fmt(tax.projectedNetCents)}</b>`;
        const body = escapeHtml(t("b5", lang))
          .replace("{ex}", `<b dir="ltr" class="ltr-iso">${fmt(tax.exemptAmountCents)}</b>`)
          .replace("{tot}", `<b dir="ltr" class="ltr-iso">${fmt(tax.totalSettlementCents)}</b>`)
          .replace("{net}", netHtml)
          .replace("{rehire}", `<b>${escapeHtml(rehire)}</b>`)
          .replace("{extra}", gateExtra);
        sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(title)}</div><div class="golden-bridge-text">${body}</div>`;
      } else {
        const guidance = profile?.golden_bridge?.tax_guidance_text || "";
        const body = escapeHtml(t("b6", lang))
          .replace("{guidance}", escapeHtml(guidance))
          .replace("{rehire}", `<b>${escapeHtml(rehire)}</b>`)
          .replace("{extra}", gateExtra);
        sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(title)}</div><div class="golden-bridge-text">${body}</div>`;
      }
    } else {
      const title = profile?.golden_bridge?.bridge_title || t("b7", lang);
      const body = profile?.golden_bridge?.tax_guidance_text || t("b8", lang);
      sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(title)}</div><div class="golden-bridge-text">${escapeHtml(body)}</div>`;
    }
  }

  if ($("legalDrawerSummary")) {
    const label = isLabor && subGateCfg ? `${subGateCfg.label} (${subGateCfg.primary_statute})` : profile?.legal_drawer?.summary_label;
    if (label) $("legalDrawerSummary").textContent = `⚖️ ${label}`;
  }
  if ($("legalDrawerContent")) {
    const citations = (isLabor && Array.isArray(subGateCfg?.legal_citations) && subGateCfg.legal_citations.length)
      ? subGateCfg.legal_citations
      : (profile?.legal_drawer?.citations || []);
    $("legalDrawerContent").innerHTML = citations.map((c) => `<li>${escapeHtml(c)}</li>`).join("");
  }
}

export function renderSheetSeal({ digestSha256, scope, fecha }) {
  const hashSpan = document.getElementById("sheetSha256");
  if (hashSpan) hashSpan.textContent = digestSha256;

  const qrBox = document.getElementById("sheetQrContainer");
  if (qrBox) {
    const qrPayload = `BEYNORA v2 | ${fecha || "0000-00-00"} | ${scope} | SHA256:${String(digestSha256 || "").slice(0, 32)}`;
    qrBox.innerHTML = renderQrSvg(qrPayload, 2);
  }
}
