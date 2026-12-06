// web/js/case_ui_sync.js
// Sincronización declarativa del espacio de trabajo centrado en el documento y menú SSOT (LCOM4=1)

import { t } from "./i18n.js";
import { escapeHtml, renderSpecialistGuide } from "./inspector_ui.js";
import { setPaperGeometry } from "./print_guard.js";
import { syncDeskScopeVisibility, resolveLawyerSatelliteHref, resolveGuideAndChecksumsHrefs } from "./desk_ui.js";
import { preserveFocusAndSelection, syncViewModelDynamicNodes } from "./view_model.js";

function renderBannerSlot($, view, lang) {
  const slot = $("draftLegalBannerSlot");
  if (!slot) return;
  if (view.bannerMode === "draft") slot.innerHTML = `<div id="draftLegalBanner" class="webview-banner no-print" role="status">${escapeHtml(t("draftBanner", lang))}</div>`;
  else if (view.bannerMode === "universal") slot.innerHTML = `<div id="universalNoticeBanner" class="webview-banner no-print" role="status">${escapeHtml(t("universalBanner", lang))}</div>`;
  else slot.innerHTML = "";
}

export function initStaticNavigation($, meta) {
  const satHref = resolveLawyerSatelliteHref(meta);
  const { guideHref, sumsHref } = resolveGuideAndChecksumsHrefs(meta);
  if ($("linkLawyerSatellite")) $("linkLawyerSatellite").href = satHref;
  if ($("linkGuidePortable")) $("linkGuidePortable").href = guideHref;
  if ($("linkSha256Sums")) $("linkSha256Sums").href = sumsHref;
}

export function syncEntryViewDom($, state) {
  const inEntry = state?.entryView === "entry";
  if (typeof document !== "undefined") {
    document.body.setAttribute("data-entry", inEntry ? "entry" : "workspace");
  }
  $("entryScreen")?.classList.toggle("hidden", !inEntry);
  $("workspaceS1")?.classList.toggle("hidden", inEntry);
  $("modeSwitchTabs")?.classList.toggle("hidden", inEntry);
  $("mobileModeDock")?.classList.toggle("hidden", inEntry);
  $("btnBackToEntry")?.classList.toggle("hidden", inEntry);
  syncOverlayInertState();
}

export function syncOverlayInertState() {
  if (typeof document === "undefined") return;
  const hasDialog = Boolean(document.querySelector("dialog[open]"));
  const stealthActive = Boolean(document.getElementById("stealthTerminalOverlay")?.classList.contains("active"));
  const blocked = hasDialog || stealthActive;
  const ws = document.getElementById("workspaceS1");
  const dock = document.getElementById("mobileModeDock");
  if (ws) ws.inert = blocked;
  if (dock) dock.inert = blocked;
}

export function syncLocaleSummary($, state, view = null) {
  const chip = $("btnCaseMenu");
  const summaryEl = $("localeSettingsSummary");
  const meta = globalThis.__BEYNORA_DATA__?.lang || {};
  const langTag = String(meta.code || state.lang || "es").split("-")[0].toUpperCase();
  const isUniv = view ? view.isUniversal : state.jurisdictionId === "UNIVERSAL";
  const jurTag = isUniv ? "Universal" : (meta.jurisdiction_id || "MX");
  const paper = (state.paperSize || view?.paperSize || meta.page_size || "A4").toUpperCase();
  const badgeText = `${langTag} · ${jurTag} · ${paper}`;
  if (summaryEl) summaryEl.textContent = badgeText;
  if (chip) chip.setAttribute("aria-label", `${t("btnCaseMenu")} (${badgeText})`);
}

export function syncCaseUi({ $, state, view }) {
  const prof = view.profile;
  const caps = view.capabilities;
  const mountRoot = $("appMountRoot");

  preserveFocusAndSelection(mountRoot, () => {
    syncEntryViewDom($, state);
    $("demoCaseBanner")?.classList.toggle("hidden", !state.isDemoCase);
    $("laboralBridgeSection")?.classList.toggle("hidden", !caps.calc);
    $("escolarBridgeSection")?.classList.toggle("hidden", caps.calc);

    if ($("lblPromovente")) $("lblPromovente").textContent = t(caps.calc ? "lp" : "sp", state.lang);
    if ($("lblEntidad")) $("lblEntidad").textContent = t(caps.calc ? "le" : "se", state.lang);
    if ($("lblRfc")) $("lblRfc").textContent = t(caps.calc ? "lblRfc" : "lblSchoolGrade", state.lang);

    const catLen = Array.isArray(prof?.lipt_catalog) ? prof.lipt_catalog.length : 0;
    if ($("btnOpenLiptCatalog") && catLen > 0) $("btnOpenLiptCatalog").textContent = t("btnViewCatalogFmt").replace("{n}", String(catLen));

    const paperSel = $("selectPaperSize");
    if (paperSel) {
      paperSel.classList.remove("hidden");
      paperSel.disabled = false;
      paperSel.value = state.paperSize || view.paperSize || "letter";
    }
    syncLocaleSummary($, state, view);
    setPaperGeometry(state.paperSize || view.paperSize);
    renderBannerSlot($, view, state.lang);

    $("salarioFieldWrap")?.classList.toggle("hidden", !caps.tax);
    $("umaFieldWrap")?.classList.toggle("hidden", !caps.tax);
    $("satBreakdownWrap")?.classList.toggle("hidden", !caps.tax);
    $("chkGardenLeaveWrap")?.classList.toggle("hidden", !caps.calc || !caps.rehire || prof?.golden_bridge?.garden_leave_enabled === false);

    const umaYrEl = $("taxUmaYearBadge");
    if (umaYrEl) {
      const yr = prof?.golden_bridge?.uma_year || 2026;
      umaYrEl.classList.toggle("hidden", !caps.tax);
      umaYrEl.textContent = caps.tax ? t("lblUmaYearFmt").replace("{year}", String(yr)) : "";
    }
    const gBox = $("laboralTaxGuidance");
    if (gBox) {
      const txt = prof?.golden_bridge?.tax_guidance_text || "";
      gBox.textContent = (!caps.tax && caps.calc) ? txt : "";
      gBox.classList.toggle("hidden", caps.tax || !txt);
    }
    $("sec3LaborBadge")?.classList.toggle("hidden", !caps.tax);

    const subGates = Array.isArray(prof?.sub_gates) ? prof.sub_gates : [];
    if (caps.subGates && subGates.length && !subGates.some((g) => g.id === state.subGate)) state.subGate = subGates[0].id;
    const calcDrawer = $("step3CalcDrawer");
    if (calcDrawer && (state.isDemoCase || (Number(state.finiquitoPropuesto) || 0) > 0 || (Number(state.salarioMensual) || 0) > 0)) {
      calcDrawer.open = true;
    }
    syncViewModelDynamicNodes({ $, state, view });

    syncDeskScopeVisibility($, caps);
    $("fbExencionWrap")?.classList.toggle("hidden", !caps.tax);
    renderSpecialistGuide($("deskSpecialistGuideBody"), view.specialistGuide);
    if ($("deskGuion45sText")) $("deskGuion45sText").textContent = prof?.kit_ventanilla?.guion_45s || "";
    if ($("deskAntiAmbushText")) $("deskAntiAmbushText").textContent = prof?.kit_ventanilla?.anti_emboscada_regla || "";
    if ($("deskRutaBText")) $("deskRutaBText").textContent = prof?.kit_ventanilla?.ruta_b_sepomex || "";
    syncOverlayInertState();
  });
}
