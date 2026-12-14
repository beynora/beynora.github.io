// web/js/sheet_renderer.js
// Renderizador puro de la Hoja Carta/A4 (LCOM4=1: solo hoja imprimible + QR SVG + SHA-256, sin UI del inspector)

import { t, getActiveLangMeta } from "./i18n.js";
import { renderQrSvg } from "./qr_svg.js";
import { DagClassification } from "./dag_engine.js";
import { escapeHtml, normalizeLiptQuestions } from "./inspector_ui.js";

export function formatMxnFromCents(cents, lang = null, opts = null) {
  const meta = getActiveLangMeta();
  const localeMap = { es: "es-MX", en: "en-US", "en-us": "en-US", fr: "fr-FR", "fr-fr": "fr-FR", he: "he-IL", "he-il": "he-IL" };
  const locale = (opts?.locale || meta.locale || "").replace("_", "-") || localeMap[lang] || "es-MX";
  const ccy = opts?.currency || meta.currency || "MXN";
  const num = (cents / 100).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (!ccy || ccy === "NONE") return num;
  if (ccy === "EUR") return `${num} €`;
  const sym = ccy === "ILS" ? "₪" : "$";
  return `${sym}${num}`;
}

export function isBlankGhostState(state) {
  if (!state || state.presetId !== "BLANK") return false;
  const noText = !String(state.promovente || "").trim() &&
    !String(state.entidad || "").trim() &&
    !String(state.rfc || "").trim() &&
    !String(state.domicilio || "").trim() &&
    !String(state.hechosSanitizados || "").trim() &&
    !String(state.fecha || "").trim() &&
    !String(state.canal || "").trim();
  const noMarkers = !(state.liptMarkers?.length) && !(state.liptOtherEnabled && String(state.liptOtherText || "").trim());
  const noMoney = (Number(state.finiquitoPropuesto) || 0) === 0 && (Number(state.salarioMensual) || 0) === 0;
  return noText && noMarkers && noMoney;
}

export function renderNotarialSheet({ state, profile, dagEval, tax, jurisdictionView = null }) {
  const lang = state.lang || "es";
  const fmtOpts = jurisdictionView ? { currency: jurisdictionView.currency, locale: jurisdictionView.locale } : null;
  const fmt = (c) => formatMxnFromCents(c, lang, fmtOpts);
  const isSchool = Boolean(jurisdictionView?.capabilities?.isSchool ?? (state.ambito === "escolar" || profile?.id === "k12_school_bullying"));
  const isLabor = !isSchool;
  const isUniversal = Boolean(jurisdictionView?.isUniversal);
  const liptCodesVisible = jurisdictionView?.capabilities ? Boolean(jurisdictionView.capabilities.liptCodes) : isLabor;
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

  const isGhost = isBlankGhostState(state);
  if (typeof document !== "undefined") {
    const docRoot = document.getElementById("cedulaDocument");
    docRoot?.querySelector(".sheet-header")?.classList.toggle("hidden", isGhost);
    docRoot?.querySelector(".sheet-footer")?.classList.toggle("hidden", isGhost);
    docRoot?.querySelectorAll(".sheet-section")?.forEach((sec) => sec.classList.toggle("hidden", isGhost));
  }
  const sheetDest = $("sheetDestinatario");
  if (sheetDest) {
    if (isGhost) {
      sheetDest.textContent = "";
    } else {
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
  }

  if ($("sheetPromovente")) {
    if (isGhost) {
      $("sheetPromovente").textContent = "";
    } else {
      const prom = state.promovente?.trim() || (isLabor ? t("pl", lang) : t("ps", lang));
      const standing = profile?.standing_label || (isLabor ? t("sl", lang) : t("ss", lang));
      $("sheetPromovente").textContent = prom.includes("(") ? prom : `${prom} (${standing})`;
    }
  }

  if ($("sheetCanal")) {
    if (isGhost) {
      $("sheetCanal").textContent = "";
    } else {
      const proofText = state.canal?.trim() || t("pf", lang);
      const files = Array.isArray(state.attachedFiles) ? state.attachedFiles : [];
      const fileDigests = files.map((f) => `${f.name} [${f.sha256.slice(0, 12)}…]`).join(", ");
      $("sheetCanal").textContent = fileDigests ? ` ${proofText} · ${fileDigests}` : ` ${proofText}`;
    }
  }

  const sheetFacts = $("sheetFacts");
  if (sheetFacts) {
    const wasFormalized = Boolean(state.hechosSanitizados && state.hechosOriginales && state.hechosSanitizados !== state.hechosOriginales);
    const formBadge = $("sheetFormalizedBadge");
    if (formBadge) {
      const showForm = !isGhost && wasFormalized;
      formBadge.classList.toggle("hidden", !showForm);
      formBadge.textContent = showForm ? t("sheetFormalizedNote", lang) : "";
    }
    if (isGhost) {
      sheetFacts.className = "section-body ghost";
      sheetFacts.removeAttribute("data-formalized");
      sheetFacts.textContent = "";
    } else {
      sheetFacts.className = state.hechosSanitizados?.trim() ? "section-body" : "section-body ghost";
      if (wasFormalized) sheetFacts.setAttribute("data-formalized", "true");
      else sheetFacts.removeAttribute("data-formalized");
      sheetFacts.textContent = state.hechosSanitizados?.trim() ? state.hechosSanitizados : t("factsPlaceholder", lang);
    }
  }

  if ($("sheetMarkersList")) {
    if (isGhost) {
      $("sheetMarkersList").textContent = "";
    } else {
      const qs = normalizeLiptQuestions(profile?.lipt_questions);
      const rawCat = profile?.lipt_catalog?.length ? profile.lipt_catalog : (globalThis.__BEYNORA_DATA__?.profiles?.corporate_labor?.lipt_catalog || []);
      const catalog = rawCat.map((item) => {
        if (typeof item !== "string") return item;
        const [_, rawM, ...rest] = item.split("|");
        return { marker: rawM.startsWith("LIPT_") ? rawM : `LIPT_${rawM}`, label: rest.join("|") };
      });
      const labels = (state.liptMarkers || []).map((m) => {
        const rawLbl = qs.find((q) => q.marker === m || q.id === m)?.legal_marker ||
          catalog.find((c) => c.marker === m)?.label ||
          m;
        return liptCodesVisible ? rawLbl : String(rawLbl).replace(/^LIPT[-_]?\d+\s*:\s*/i, "").trim();
      });
      if (state.liptOtherEnabled && state.liptOtherText?.trim()) {
        labels.push(`${t("chkOtherMarker", lang)}: ${state.liptOtherText.trim()}`);
      }
      const prefix = liptCodesVisible ? "LIPT-5D" : t("sheetMarkersSchool", lang);
      $("sheetMarkersList").textContent = labels.length ? `${prefix}: ${labels.join(" · ")}` : `${prefix}: ${t("nm", lang)}`;
    }
  }

  const sheetBridge = $("sheetGoldenBridge");
  if (sheetBridge) {
    if (isGhost) {
      sheetBridge.innerHTML = `<div class="sheet-ghost-box"><div class="sheet-ghost-title">${escapeHtml(t("ghostSheetTitle", lang))}</div><div class="golden-bridge-text">${escapeHtml(t("ghostSheetLead", lang))}</div><div class="fh mt6">${escapeHtml(t("ghostSheetHint", lang))}</div></div>`;
    } else if (state.goldenBridgeAccepted === false) {
      sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(t("b0", lang))}</div><div class="golden-bridge-text">${escapeHtml(t("b1", lang))}</div>`;
    } else if (isLabor) {
      const title = profile?.golden_bridge?.bridge_title || t("b2", lang);
      const rehire = profile?.golden_bridge?.rehire_clause_text || "";
      const gardenActive = state.gardenLeaveAccepted !== false && profile?.golden_bridge?.garden_leave_enabled !== false;
      const gateExtra = subGateCfg ? ` <b>${escapeHtml(subGateCfg.primary_statute)}:</b> ${escapeHtml(subGateCfg.clause_text)}` : "";
      const capsTax = jurisdictionView?.capabilities ? Boolean(jurisdictionView.capabilities.tax) : (subGateCfg?.tax_mode !== "GUIDANCE_ONLY");
      const isMxTax = capsTax && (profile?.tax_regime === "MX_LISR_93" || (!profile?.tax_regime && !isUniversal && tax && typeof tax.estimatedTaxCents === "number"));
      if (tax && isMxTax) {
        const rehireHtml = gardenActive && rehire ? `<b>${escapeHtml(rehire)}</b>` : "";
        let body;
        if (tax.totalSettlementCents > 0) {
          const netHtml = tax.missingSalaryBasis
            ? escapeHtml(t("b4", lang))
            : `${escapeHtml(t("b3", lang))} <b dir="ltr" class="ltr-iso">${fmt(tax.projectedNetCents)}</b>`;
          body = escapeHtml(t("b5", lang))
            .replace("{ex}", `<b dir="ltr" class="ltr-iso">${fmt(tax.exemptAmountCents)}</b>`)
            .replace("{tot}", `<b dir="ltr" class="ltr-iso">${fmt(tax.totalSettlementCents)}</b>`)
            .replace("{net}", netHtml)
            .replace("{rehire}", rehireHtml)
            .replace("{extra}", gateExtra);
        } else {
          body = escapeHtml(t("b5NoAmount", lang))
            .replace("{rehire}", rehireHtml)
            .replace("{extra}", gateExtra);
        }
        if (!gardenActive) body = body.replace(/,?\s*dispensa remunerada\b/i, "");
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
          const ccySuffix = jurisdictionView?.currency === "NONE" ? ` (${t("unitLocalCurrency") !== "unitLocalCurrency" ? t("unitLocalCurrency") : "moneda local"})` : "";
          proposalParts.push(`<b dir="ltr" class="ltr-iso">${fmt(tax.totalSettlementCents)}${escapeHtml(ccySuffix)}</b>`);
        }
        const intlMetric = proposalParts.length ? ` (${proposalParts.join(" · ")})` : "";
        const rehireHtml = gardenActive && rehire ? ` <b>${escapeHtml(rehire)}.</b>` : "";
        const rawBody = escapeHtml(sheetBase)
          .replace("{guidance}", intlMetric)
          .replace("{rehire}", rehireHtml)
          .replace("{extra}", gateExtra);
        const body = rawBody.replace(/([^\s(])\(/g, "$1 (");
        sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(title)}</div><div class="golden-bridge-text">${body}${gateExtra && !sheetBase.includes("{extra}") ? gateExtra : ""}</div>`;
      }
    } else {
      const title = profile?.golden_bridge?.bridge_title || t("b7", lang);
      const body = isUniversal ? t("bUniversalSchool", lang) : (profile?.golden_bridge?.bridge_sheet_text || profile?.golden_bridge?.tax_guidance_text || t("b8", lang));
      const schoolClause = profile?.golden_bridge?.rehire_clause_text ? ` <b>${escapeHtml(profile.golden_bridge.rehire_clause_text)}.</b>` : "";
      const cleanArt = String(profile?.golden_bridge?.statutory_article || "").replace(/^\((.*)\)$/, "$1").trim();
      const schoolArt = !isUniversal && cleanArt ? ` (${escapeHtml(cleanArt)})` : "";
      sheetBridge.innerHTML = `<div class="golden-bridge-title">${escapeHtml(title)}${schoolArt}</div><div class="golden-bridge-text">${escapeHtml(body)}${schoolClause}</div>`;
    }
  }
}

export function renderSheetSeal({ digestSha256, scope, fecha, isGhost = false }) {
  const hashSpan = document.getElementById("sheetSha256");
  const qrBox = document.getElementById("sheetQrContainer");
  if (isGhost) {
    if (hashSpan) hashSpan.textContent = "—";
    if (qrBox) {
      qrBox.innerHTML = "";
      qrBox.classList?.add("hidden");
    }
    return;
  }
  if (hashSpan) hashSpan.textContent = digestSha256;

  if (qrBox) {
    qrBox.classList?.remove("hidden");
    const qrPayload = `BEYNORA v3 | ${fecha || "0000-00-00"} | ${scope} | SHA256:${String(digestSha256 || "").slice(0, 32)}`;
    qrBox.innerHTML = renderQrSvg(qrPayload, 2);
  }
}
