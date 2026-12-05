// web/js/sheet_renderer.js
// Renderizador puro de la Hoja Carta/A4 (The Living Parchment) desde __BEYNORA_DATA__ + QR SVG + BiDi RTL

import { t, getActiveLangMeta } from "./i18n.js";
import { renderQrSvg } from "./qr_svg.js";
import { DagClassification } from "./dag_engine.js";
import { escapeHtml, normalizeLiptQuestions } from "./inspector_ui.js";

export function formatMxnFromCents(cents, lang = null, opts = null) {
  const meta = getActiveLangMeta();
  const localeMap = { es: "es-MX", en: "en-US", "en-us": "en-US", fr: "fr-FR", "fr-fr": "fr-FR", he: "he-IL", "he-il": "he-IL" };
  const locale = (opts?.locale || meta.locale || "").replace("_", "-") || localeMap[lang] || "es-MX";
  const ccy = opts?.currency || meta.currency || "MXN";
  if (!ccy || ccy === "NONE") {
    return (cents / 100).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  const num = (cents / 100).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (ccy === "EUR") return `${num} €`;
  const sym = ccy === "ILS" ? "₪" : "$";
  return `${sym}${num}`;
}

export function renderNotarialSheet({ state, profile, dagEval, tax, jurisdictionView = null }) {
  const lang = state.lang || "es";
  const fmtOpts = jurisdictionView ? { currency: jurisdictionView.currency, locale: jurisdictionView.locale } : null;
  const fmt = (c) => formatMxnFromCents(c, lang, fmtOpts);
  const isLabor = state.ambito === "laboral";
  const isUniversal = Boolean(jurisdictionView?.isUniversal);
  const subGateCfg = isLabor
    ? (jurisdictionView?.activeSubGate || (profile?.sub_gates || []).find((g) => g.id === state.subGate) || (profile?.sub_gates || [])[0] || null)
    : null;

  const $ = (id) => document.getElementById(id);

  if ($("sheetTitle")) {
    if (isUniversal) {
      $("sheetTitle").textContent = isLabor ? t("sheetTitleUniversalLabor", lang) : t("sheetTitleUniversalSchool", lang);
    } else {
      $("sheetTitle").textContent = isLabor ? t("sheetTitleLaboral", lang) : t("sheetTitleEscolar", lang);
    }
  }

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
    const rfcLabel = t(isLabor ? "tx" : "lblSchoolGrade", lang);
    const rfcStr = state.rfc?.trim()
      ? ` · ${escapeHtml(rfcLabel)}: <span dir="ltr" class="ltr-iso">${escapeHtml(state.rfc.trim().toUpperCase())}</span>`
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
    $("sheetPromovente").textContent = prom.includes("(") ? prom : `${prom} (${standing})`;
  }

  if ($("sheetCanal")) {
    const proofText = state.canal?.trim() || t("pf", lang);
    $("sheetCanal").textContent = ` ${proofText}`;
  }

  const sheetFacts = $("sheetFacts");
  if (sheetFacts) {
    sheetFacts.className = state.hechosSanitizados?.trim() ? "section-body" : "section-body ghost";
    sheetFacts.textContent = state.hechosSanitizados?.trim() ? state.hechosSanitizados : t("factsPlaceholder", lang);
  }

  if ($("sheetMarkersList")) {
    const qs = normalizeLiptQuestions(profile?.lipt_questions);
    const rawCat = profile?.lipt_catalog?.length ? profile.lipt_catalog : (globalThis.__BEYNORA_DATA__?.profiles?.corporate_labor?.lipt_catalog || []);
    const catalog = rawCat.map((item) => {
      if (typeof item !== "string") return item;
      const [_, rawM, ...rest] = item.split("|");
      return { marker: rawM.startsWith("LIPT_") ? rawM : `LIPT_${rawM}`, label: rest.join("|") };
    });
    const labels = (state.liptMarkers || []).map((m) =>
      qs.find((q) => q.marker === m || q.id === m)?.legal_marker ||
      catalog.find((c) => c.marker === m)?.label ||
      m
    );
    if (state.liptOtherEnabled && state.liptOtherText?.trim()) {
      labels.push(`${t("chkOtherMarker", lang)}: ${state.liptOtherText.trim()}`);
    }
    const prefix = isLabor ? "LIPT-5D" : t("sheetMarkersSchool", lang);
    $("sheetMarkersList").textContent = labels.length ? `${prefix}: ${labels.join(" · ")}` : `${prefix}: ${t("nm", lang)}`;
  }

  const sheetBridge = $("sheetGoldenBridge");
  if (sheetBridge) {
    if (state.goldenBridgeAccepted === false) {
      sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(t("b0", lang))}</div><div class="golden-bridge-text">${escapeHtml(t("b1", lang))}</div>`;
    } else if (isLabor) {
      const title = profile?.golden_bridge?.bridge_title || t("b2", lang);
      const rehire = profile?.golden_bridge?.rehire_clause_text || "";
      const gardenActive = state.gardenLeaveAccepted !== false && profile?.golden_bridge?.garden_leave_enabled !== false;
      const gateExtra = subGateCfg ? ` <b>${escapeHtml(subGateCfg.primary_statute)}:</b> ${escapeHtml(subGateCfg.clause_text)}` : "";
      const isMxTax = profile?.tax_regime === "MX_LISR_93" || (!profile?.tax_regime && !isUniversal && tax && typeof tax.estimatedTaxCents === "number");
      if (tax && isMxTax) {
        const netHtml = tax.missingSalaryBasis
          ? escapeHtml(t("b4", lang))
          : `${escapeHtml(t("b3", lang))} <b dir="ltr" class="ltr-iso">${fmt(tax.projectedNetCents)}</b>`;
        let body = escapeHtml(t("b5", lang))
          .replace("{ex}", `<b dir="ltr" class="ltr-iso">${fmt(tax.exemptAmountCents)}</b>`)
          .replace("{tot}", `<b dir="ltr" class="ltr-iso">${fmt(tax.totalSettlementCents)}</b>`)
          .replace("{net}", netHtml)
          .replace("{rehire}", gardenActive && rehire ? `<b>${escapeHtml(rehire)}</b>` : "")
          .replace("{extra}", gateExtra);
        if (!gardenActive) body = body.replace(/,?\s*Garden Leave\b/i, "");
        sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(title)}</div><div class="golden-bridge-text">${body}</div>`;
      } else {
        const sheetBase = isUniversal
          ? t("bUniversalLabor", lang)
          : (subGateCfg?.bridge_sheet_text || profile?.golden_bridge?.bridge_sheet_text || t("b6", lang));
        const proposalParts = [];
        if ((state.antiguedadAnios || 0) > 0 || (state.antiguedadMeses || 0) > 0) {
          const fmtTenure = t("tenureFmt", lang);
          const tenureTxt = fmtTenure && fmtTenure !== "tenureFmt"
            ? fmtTenure.replace("{y}", String(state.antiguedadAnios || 0)).replace("{m}", String(state.antiguedadMeses || 0))
            : `${state.antiguedadAnios || 0}y ${state.antiguedadMeses || 0}m`;
          proposalParts.push(escapeHtml(tenureTxt));
        }
        if (tax && tax.totalSettlementCents > 0) {
          proposalParts.push(`<b dir="ltr" class="ltr-iso">${fmt(tax.totalSettlementCents)}</b>`);
        }
        const intlMetric = proposalParts.length ? ` (${proposalParts.join(" · ")})` : "";
        const rehireHtml = gardenActive && rehire ? ` <b>${escapeHtml(rehire)}.</b>` : "";
        const body = escapeHtml(sheetBase)
          .replace("{guidance}", intlMetric)
          .replace("{rehire}", rehireHtml)
          .replace("{extra}", gateExtra);
        sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(title)}</div><div class="golden-bridge-text">${body}${gateExtra && !sheetBase.includes("{extra}") ? gateExtra : ""}</div>`;
      }
    } else {
      const title = profile?.golden_bridge?.bridge_title || t("b7", lang);
      const body = isUniversal ? t("bUniversalSchool", lang) : (profile?.golden_bridge?.bridge_sheet_text || profile?.golden_bridge?.tax_guidance_text || t("b8", lang));
      sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(title)}</div><div class="golden-bridge-text">${escapeHtml(body)}</div>`;
    }
  }

  const fgBox = $("fiduciaryGateBox");
  if (fgBox) {
    const fg = profile?.fiduciary_gate;
    const gateBasis = subGateCfg?.oversight_basis || subGateCfg?.primary_statute || fg?.primary_statute || "";
    const gateIns = subGateCfg?.insurance_policy_type !== undefined ? subGateCfg.insurance_policy_type : (fg?.insurance_policy_type || "");
    fgBox.innerHTML = (gateBasis || gateIns)
      ? `<b>${escapeHtml(t("fiduciaryNoticeLbl"))}</b> ${escapeHtml(gateBasis)}${gateIns ? ` · ${escapeHtml(gateIns)}` : ""}`
      : "";
  }

  if ($("legalDrawerSummary")) {
    const label = isLabor && subGateCfg ? `${subGateCfg.label} (${subGateCfg.primary_statute})` : profile?.legal_drawer?.summary_label;
    if (label) $("legalDrawerSummary").textContent = `⚖️ ${label}`;
  }
  if ($("legalDrawerContent")) {
    const gateCitations = isLabor && Array.isArray(subGateCfg?.legal_citations) ? subGateCfg.legal_citations : [];
    const baseCitations = Array.isArray(profile?.legal_drawer?.citations) ? profile.legal_drawer.citations : [];
    const chosen = gateCitations.length > 0 && subGateCfg?.isolate_citations !== false
      ? gateCitations
      : [...new Set([...baseCitations, ...gateCitations])];
    $("legalDrawerContent").innerHTML = chosen.map((c) => `<li>${escapeHtml(c)}</li>`).join("");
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
