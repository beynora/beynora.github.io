// web/js/sheet_renderer.js
// Renderizador puro de la Hoja Carta (The Living Parchment) desde __BEYNORA_DATA__ + QR SVG + Legal Drawer

import { t } from "./i18n.js";
import { renderQrSvg } from "./qr_svg.js";
import { DagClassification } from "./dag_engine.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatMxnFromCents(cents, lang = "es") {
  const locale = lang === "en" ? "en-US" : lang === "fr" ? "fr-FR" : lang === "he" ? "he-IL" : "es-MX";
  return "$" + (cents / 100).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function renderNotarialSheet({ state, profile, dagEval, tax }) {
  const lang = state.lang || "es";
  const fmt = (c) => formatMxnFromCents(c, lang);
  const isLabor = state.ambito === "laboral";

  const sheetTitle = document.getElementById("sheetTitle");
  const sheetRegime = document.getElementById("sheetRegime");
  const sheetDate = document.getElementById("sheetDate");
  const sheetDestinatario = document.getElementById("sheetDestinatario");
  const sheetPromovente = document.getElementById("sheetPromovente");
  const sheetCanal = document.getElementById("sheetCanal");
  const sheetFacts = document.getElementById("sheetFacts");
  const sheetMarkersList = document.getElementById("sheetMarkersList");
  const sheetGoldenBridge = document.getElementById("sheetGoldenBridge");
  const signingClause = document.querySelector(".signing-clause");
  const stampTitle = document.querySelector(".stamp-box-label");
  const stampSub = document.querySelector(".stamp-box-sub");
  const stampSeal = document.querySelector(".stamp-box-seal");
  const drawerSummary = document.getElementById("legalDrawerSummary");
  const drawerBody = document.getElementById("legalDrawerContent");

  if (sheetTitle) sheetTitle.textContent = isLabor ? t("sheetTitleLaboral", lang) : t("sheetTitleEscolar", lang);
  if (signingClause) signingClause.textContent = t("signingClause", lang);
  if (stampTitle) stampTitle.textContent = t("stampBoxTitle", lang);
  if (stampSub) stampSub.textContent = t("stampBoxSub", lang);
  if (stampSeal) stampSeal.textContent = t("stampBoxSeal", lang);

  if (sheetDate) sheetDate.textContent = state.fecha ? `FECHA CIERTA: ${state.fecha}` : "FECHA: [Pendiente]";

  if (sheetRegime) {
    const cls = dagEval?.classification === DagClassification.SystematicLipt5dAccredited ? "LIPT-5D ACREDITADO (F≥1/sem, T≥6m)" : "APERCIBIMIENTO PREVENTIVO";
    sheetRegime.textContent = `CLASIFICACIÓN: ${cls}`;
  }

  if (sheetDestinatario) {
    const entidad = state.entidad?.trim() || "[Empresa / Escuela]";
    const rfcStr = state.rfc?.trim() ? ` · RFC: ${state.rfc.trim().toUpperCase()}` : "";
    const domStr = state.domicilio?.trim() ? ` · Domicilio: ${state.domicilio.trim()}` : "";
    const subGateCfg = isLabor
      ? (profile?.sub_gates || []).find((g) => g.id === state.subGate) || (profile?.sub_gates || [])[0] || null
      : null;
    const auth = isLabor
      ? `Representante Legal con Poder General para Pleitos y Cobranzas (${subGateCfg?.label || profile?.recipient_authority || "RRHH / Legal"})`
      : profile?.recipient_authority || "Dirección";
    const cc = subGateCfg?.cc_authority || profile?.cc_authority || "";
    sheetDestinatario.innerHTML = `<b>${escapeHtml(entidad)}${escapeHtml(rfcStr)}</b>${escapeHtml(domStr)} — Atención: ${escapeHtml(auth)}${cc ? `<div style="font-size:9px;color:#475569">C.c.p.: ${escapeHtml(cc)}</div>` : ""}`;
  }

  if (sheetPromovente) {
    const prom = state.promovente?.trim() || (isLabor ? "[Promovente]" : "[Padre / Madre / Tutor]");
    const standing = isLabor ? "Derecho propio" : "Patria Potestad Art. 425 CCF";
    sheetPromovente.textContent = `${prom} (${standing})`;
  }

  if (sheetCanal) sheetCanal.textContent = state.canal?.trim() || "[Prueba / Testigo]";

  if (sheetFacts) {
    if (state.hechosSanitizados?.trim()) {
      sheetFacts.className = "section-body";
      sheetFacts.textContent = state.hechosSanitizados;
    } else {
      sheetFacts.className = "section-body ghost";
      sheetFacts.textContent = t("factsPlaceholder", lang);
    }
  }

  if (sheetMarkersList) {
    const qs = profile?.lipt_questions || [];
    const labels = (state.liptMarkers || []).map((m) => qs.find((q) => q.marker === m || q.id === m)?.legal_marker || m);
    if (state.liptOtherEnabled && state.liptOtherText?.trim()) {
      labels.push(`LIPT-OTHER: ${state.liptOtherText.trim()}`);
    }
    sheetMarkersList.textContent = labels.length ? `LIPT-5D: ${labels.join(" · ")}` : "LIPT-5D: [Sin selección]";
  }

  if (sheetGoldenBridge) {
    if (state.goldenBridgeAccepted === false) {
      sheetGoldenBridge.innerHTML = `<div class="golden-bridge-title">NODO 4 — PUENTE DE ORO INACTIVO:</div><div class="golden-bridge-text">Activa la propuesta de solución pacífica / medidas 24h en el panel izquierdo para emitir la Cédula con valor extrajudicial pleno.</div>`;
    } else if (isLabor && tax) {
      const subGateCfg = (profile?.sub_gates || []).find((g) => g.id === state.subGate) || (profile?.sub_gates || [])[0] || null;
      const rehire = profile?.golden_bridge?.rehire_clause_text || "Eligible for Rehire";
      const gateExtra = subGateCfg ? ` <b>${escapeHtml(subGateCfg.primary_statute)}:</b> ${escapeHtml(subGateCfg.clause_text)}` : "";
      sheetGoldenBridge.innerHTML = `<div class="golden-bridge-title">PUENTE DE ORO Y RESOLUCIÓN COOPERATIVA (ART. 53-I LFT):</div><div class="golden-bridge-text">Convenio Art. 93-XIII y 95/96 LISR: <b>${fmt(tax.exemptAmountCents)}</b> exentos de <b>${fmt(tax.totalSettlementCents)}</b> (neto: <b>${fmt(tax.projectedNetCents)}</b>), <b>Entrega contra Pago (DvP) ante CFCRL</b>, <em>Garden Leave</em>, no desprestigio y <b>${escapeHtml(rehire)}</b>.${gateExtra} Plazo: 72h.</div>`;
    } else {
      sheetGoldenBridge.innerHTML = `<div class="golden-bridge-title">PUENTE DE ORO Y RESGUARDO (ART. 1924 CCF / LGDNNA):</div><div class="golden-bridge-text">Por Patria Potestad (Art. 425 CCF), LGDNNA (57/59), SEP y Código Civil / Ley de Educación estatal: resguardo en 24h, no aproximación, cambio sin estigma y resguardo académico. Aplica Art. 1924 CCF (<em>in vigilando</em>), RC Escolar y OIC SEP.</div>`;
    }
  }

  if (drawerSummary && profile?.legal_drawer?.summary_label) {
    drawerSummary.textContent = `⚖️ ${profile.legal_drawer.summary_label}`;
  }
  if (drawerBody) {
    const citations = profile?.legal_drawer?.citations || [];
    drawerBody.innerHTML = citations.map((c) => `<li>${escapeHtml(c)}</li>`).join("");
  }
}

export function renderSheetSeal({ digestSha256, scope, fecha }) {
  const hashSpan = document.getElementById("sheetSha256");
  if (hashSpan) hashSpan.textContent = digestSha256;

  const qrBox = document.getElementById("sheetQrContainer");
  if (qrBox) {
    const qrPayload = `BEYNORA v1 | ${fecha || "0000-00-00"} | ${scope} | SHA256:${String(digestSha256 || "").slice(0, 32)}`;
    qrBox.innerHTML = renderQrSvg(qrPayload, 2);
  }
}
