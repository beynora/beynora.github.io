// web/js/case_ui_sync.js
// Sincronización declarativa del espacio de trabajo centrado en el documento y menú SSOT (LCOM4=1)

import { t } from "./i18n.js";
import { escapeHtml, renderSpecialistGuide } from "./inspector_ui.js";
import { svgIcon } from "./icons.js";
import { setPaperGeometry, syncPrePrintOpsecNote } from "./print_guard.js";
import { syncDeskScopeVisibility, resolveLawyerSatelliteHref, resolveGuideAndChecksumsHrefs } from "./desk_ui.js";
import { preserveFocusAndSelection, syncViewModelDynamicNodes } from "./view_model.js";
import { syncOverlayInertState as applyTopLayerInert } from "./top_layer.js";

function renderBannerSlot($, view, lang) {
  const slot = $("draftLegalBannerSlot");
  if (!slot) return;
  if (view.bannerMode === "draft") slot.innerHTML = `<div class="jurisdiction-badge-bar no-print"><span id="draftLegalBanner" class="jurisdiction-badge jurisdiction-badge--draft" role="status">${svgIcon("alert")} ${escapeHtml(t("draftBanner", lang))}</span></div>`;
  else if (view.bannerMode === "universal") slot.innerHTML = `<div class="jurisdiction-badge-bar no-print"><span id="universalNoticeBanner" class="jurisdiction-badge" role="status">${svgIcon("shield")} ${escapeHtml(t("universalBanner", lang))}</span></div>`;
  else slot.innerHTML = "";
}

export function initStaticNavigation($, meta) {
  const satHref = resolveLawyerSatelliteHref(meta);
  const { guideHref, sumsHref } = resolveGuideAndChecksumsHrefs(meta);
  if ($("linkLawyerSatellite")) $("linkLawyerSatellite").href = satHref;
  if ($("linkGuidePortable")) $("linkGuidePortable").href = guideHref;
  if ($("linkSha256Sums")) $("linkSha256Sums").href = sumsHref;
  const langSel = $("selectLang");
  const avail = Array.isArray(meta?.availableLangs) ? meta.availableLangs : [];
  if (langSel && avail.length) {
    langSel.innerHTML = avail
      .map((item) => `<option value="${escapeHtml(item.slug)}">${escapeHtml(item.autonym || item.slug)}</option>`)
      .join("");
    if (meta.slug) langSel.value = meta.slug;
  }
}

export function syncEntryViewDom($, state) {
  const inEntry = state?.entryView === "entry";
  if (typeof document !== "undefined") {
    document.body.setAttribute("data-entry", inEntry ? "entry" : "workspace");
  }
  $("draftLegalBannerSlot")?.classList.toggle("hidden", inEntry);
  $("entryScreen")?.classList.toggle("hidden", !inEntry);
  $("workspaceS1")?.classList.toggle("hidden", inEntry);
  $("btnBackToEntry")?.classList.toggle("hidden", inEntry);
  $("brandWordmark")?.classList.toggle("workspace-hide-mobile", !inEntry);
  syncOverlayInertState();
}

export function syncOverlayInertState() {
  return applyTopLayerInert();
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
    const isLabor = !caps.isSchool;
    $("laboralBridgeSection")?.classList.toggle("hidden", !isLabor);
    $("escolarBridgeSection")?.classList.toggle("hidden", !caps.isSchool);

    if ($("lblPromovente")) $("lblPromovente").textContent = t(isLabor ? "lp" : "sp", state.lang);
    if ($("lblEntidad")) $("lblEntidad").textContent = t(isLabor ? "le" : "se", state.lang);
    if ($("lblRfc")) $("lblRfc").textContent = t(isLabor ? "lblRfc" : "lblSchoolGrade", state.lang);

    const catLen = Array.isArray(prof?.lipt_catalog) ? prof.lipt_catalog.length : 0;
    if ($("btnOpenLiptCatalog") && catLen > 0) $("btnOpenLiptCatalog").textContent = t("btnViewCatalogFmt").replace("{n}", String(catLen));

    const paperVal = state.paperSize || view.paperSize || "letter";
    const jurSel = $("selectJurisdiction");
    if (jurSel) {
      const natOpt = jurSel.querySelector('option[value="NATIVE"]');
      if (natOpt) natOpt.textContent = t("jurisdictionNative", state.lang);
      jurSel.value = view.isUniversal ? "UNIVERSAL" : "NATIVE";
    }
    $("prePrintPaperSeg")?.querySelectorAll("button[data-paper-opt]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.paperOpt === paperVal);
    });
    syncLocaleSummary($, state, view);
    setPaperGeometry(state.paperSize || view.paperSize);
    renderBannerSlot($, view, state.lang);

    $("salarioFieldWrap")?.classList.toggle("hidden", !caps.tax);
    $("umaFieldWrap")?.classList.toggle("hidden", !caps.tax);
    $("satBreakdownWrap")?.classList.toggle("hidden", !caps.tax);
    $("chkGardenLeaveWrap")?.classList.toggle("hidden", caps.isSchool || !caps.rehire || prof?.golden_bridge?.garden_leave_enabled === false);

    const umaYrEl = $("taxUmaYearBadge");
    if (umaYrEl) {
      const yr = prof?.golden_bridge?.uma_year || 2026;
      umaYrEl.classList.toggle("hidden", !caps.tax);
      umaYrEl.textContent = caps.tax ? t("lblUmaYearFmt").replace("{year}", String(yr)) : "";
    }
    const gBox = $("laboralTaxGuidance");
    if (gBox) {
      const fallbackTxt = view.activeSubGate?.tax_mode === "GUIDANCE_ONLY"
        ? t("taxGuidanceOic", state.lang)
        : t("taxGuidanceGeneric", state.lang);
      const txt = view.activeSubGate?.tax_guidance_text || prof?.golden_bridge?.tax_guidance_text || fallbackTxt;
      gBox.textContent = (!caps.tax && caps.calc) ? txt : "";
      gBox.classList.toggle("hidden", caps.tax || !caps.calc || !txt);
    }
    $("sec3LaborBadge")?.classList.toggle("hidden", !caps.tax);
    syncPrePrintOpsecNote($("prePrintOpsecNote"), prof?.kit_ventanilla?.aviso_opsec_impresion);

    const subGates = Array.isArray(prof?.sub_gates) ? prof.sub_gates : [];
    if (caps.subGates && subGates.length && !subGates.some((g) => g.id === state.subGate)) state.subGate = subGates[0].id;
    const calcDrawer = $("step3CalcDrawer");
    if (calcDrawer && (state.isDemoCase || (Number(state.finiquitoPropuesto) || 0) > 0 || (Number(state.salarioMensual) || 0) > 0)) {
      calcDrawer.open = true;
    }
    syncViewModelDynamicNodes({ $, state, view });

    syncDeskScopeVisibility($, caps);
    $("fbExencionWrap")?.classList.toggle("hidden", !caps.tax);
    const fbBtn = $("btnOpenFeedback");
    if (fbBtn) {
      fbBtn.disabled = Boolean(state.isDemoCase);
      fbBtn.setAttribute("aria-disabled", String(Boolean(state.isDemoCase)));
    }
    $("demoFeedbackHint")?.classList.toggle("hidden", !state.isDemoCase);
    renderSpecialistGuide($("step4SpecialistGuideBody"), view.specialistGuide);
    if ($("deskGuion45sText")) $("deskGuion45sText").textContent = prof?.kit_ventanilla?.guion_45s || "";
    if ($("deskAntiAmbushText")) $("deskAntiAmbushText").textContent = prof?.kit_ventanilla?.anti_emboscada_regla || "";
    if ($("deskRutaBText")) $("deskRutaBText").textContent = prof?.kit_ventanilla?.ruta_b_sepomex || "";
    syncOverlayInertState();
  });
}
