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

  if (sheetDate) {
    sheetDate.textContent = state.fecha ? `FECHA CIERTA: ${state.fecha}` : "FECHA CIERTA: [Pendiente]";
  }

  if (sheetRegime) {
    const clsLabel =
      dagEval?.classification === DagClassification.SystematicLipt5dAccredited
        ? "LIPT-5D ACREDITADO (F≥1/sem, T≥6m)"
        : "APERCIBIMIENTO PREVENTIVO TEMPRANO";
    sheetRegime.textContent = `CLASIFICACIÓN: ${clsLabel}`;
  }

  if (sheetDestinatario) {
    const entidad = state.entidad?.trim() || "[Razón Social / Plantel Escolar]";
    const rfcStr = state.rfc?.trim() ? ` · RFC: ${state.rfc.trim().toUpperCase()}` : "";
    const auth = profile?.recipient_authority || (isLabor ? "Representante Legal / RRHH" : "Dirección Escolar");
    const cc = profile?.cc_authority || "";
    sheetDestinatario.innerHTML = `<strong>${escapeHtml(entidad)}${escapeHtml(rfcStr)}</strong> — Atención: ${escapeHtml(auth)}${cc ? `<div style="font-size:9px;color:#475569;">C.c.p.: ${escapeHtml(cc)}</div>` : ""}`;
  }

  if (sheetPromovente) {
    const prom = state.promovente?.trim() || (isLabor ? "[Nombre del Promovente]" : "[Padre / Madre / Tutor en Patria Potestad]");
    const standing = isLabor
      ? "Por propio derecho laboral"
      : "En ejercicio originario de la Patria Potestad (Art. 425 CCF)";
    sheetPromovente.textContent = `${prom} (${standing})`;
  }

  if (sheetCanal) {
    sheetCanal.textContent = state.canal?.trim() || "[Canal comprobable: correo, bitácora, mensajería]";
  }

  if (sheetFacts) {
    if (state.hechosSanitizados && state.hechosSanitizados.trim().length > 0) {
      sheetFacts.className = "section-body";
      sheetFacts.textContent = state.hechosSanitizados;
    } else {
      sheetFacts.className = "section-body ghost";
      sheetFacts.textContent = t("factsPlaceholder", lang);
    }
  }

  if (sheetMarkersList) {
    const questions = profile?.lipt_questions || [];
    const labels = (state.liptMarkers || []).map((m) => {
      const q = questions.find((item) => item.marker === m || item.id === m);
      return q ? q.legal_marker : m;
    });
    sheetMarkersList.textContent = labels.length > 0 ? `Marcadores LIPT-5D: ${labels.join(" · ")}` : "Marcadores LIPT-5D: [Sin selección]";
  }

  if (sheetGoldenBridge) {
    if (isLabor && tax) {
      const rehire = profile?.golden_bridge?.rehire_clause_text || "Eligible for Rehire";
      sheetGoldenBridge.innerHTML = `
        <div class="golden-bridge-title">PUENTE DE ORO Y RESOLUCIÓN FIDUCIARIA COOPERATIVA (ART. 53-I LFT):</div>
        <div class="golden-bridge-text">
          Se propone suscribir convenio de terminación voluntaria con exención de 90 UMAs/año (Art. 93 Fracc. XIII LISR) por <strong>${fmt(tax.exemptAmountCents)}</strong> sobre finiquito propuesto de <strong>${fmt(tax.totalSettlementCents)}</strong> (neto estimado: <strong>${fmt(tax.projectedNetCents)}</strong>), dispensa de asistencia con goce íntegro de sueldo (<em>Garden Leave</em>), no desprestigio mutuo y constancia expresa <strong>${escapeHtml(rehire)}</strong>. Plazo de respuesta: 72 horas.
        </div>`;
    } else {
      sheetGoldenBridge.innerHTML = `
        <div class="golden-bridge-title">PUENTE DE ORO Y MEDIDAS CAUTELARES INMEDIATAS (ART. 1924 CCF):</div>
        <div class="golden-bridge-text">
          En ejercicio de la Patria Potestad (Art. 425 CCF), se requiere implementar salvaguarda física en 24 horas: no aproximación de agresores, reasignación de grupo sin estigma y resguardo de historial académico. Ante omisión, subsiste responsabilidad civil objetiva <em>in vigilando</em> (Art. 1924 CCF) y aviso a aseguradora de RC Escolar / OIC SEP.
        </div>`;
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
    const uri = `beynora://v1/${scope}/${fecha || "0000-00-00"}/${String(digestSha256 || "").slice(0, 32)}`;
    qrBox.innerHTML = renderQrSvg(uri, 2);
  }
}
