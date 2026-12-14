// web/js/view_model.js — Proyector Single-Writer (State -> View), Entrada Dinámica y Orquestador de Superficies (v4.0, LCOM4=1)

import { t } from "./i18n.js";
import { escHtml } from "./domain_labels.js";
import { resolveSessionViewModel } from "./jurisdiction_resolver.js";
import { getAnonymousTelemetrySummary } from "./telemetry.js";
import { renderCedulaSurfaceHtml, renderSubGatesHtml } from "./views/cedula_surface.js";
import { renderDeliverySurfaceHtml } from "./views/delivery_surface.js";
import { renderVerifySurfaceHtml } from "./views/verify_surface.js";

const VALID_ENTRY = new Set(["entry", "workspace"]);
const VALID_MODES = new Set(["cedula", "delivery", "verify"]);
const VALID_PANES = new Set(["inspector", "sheet"]);
const MAX_REENTRY_DEPTH = 16;

function normalizeRequestedMode(rawMode) {
  if (rawMode === "verify" || rawMode === "delivery" || rawMode === "cedula") return rawMode;
  return null;
}

export function computeUiTransition(prev, patch = {}, depth = 0) {
  if (depth >= MAX_REENTRY_DEPTH) return { ...prev };
  const mappedMode = normalizeRequestedMode(patch.mode);
  const prevMode = normalizeRequestedMode(prev.mode) || "cedula";
  const nextStepRaw = patch.step !== undefined ? patch.step : prev.step;
  const next = {
    entryView: VALID_ENTRY.has(patch.entryView) ? patch.entryView : (prev.entryView || "entry"),
    mode: mappedMode && VALID_MODES.has(mappedMode) ? mappedMode : prevMode,
    mobilePane: VALID_PANES.has(patch.mobilePane) ? patch.mobilePane : (prev.mobilePane || "inspector"),
    step: nextStepRaw !== undefined ? Math.max(1, Math.min(4, Number(nextStepRaw) || 1)) : 1
  };
  if (mappedMode && patch.entryView !== "entry") {
    next.entryView = "workspace";
    if (patch.mobilePane === undefined) next.mobilePane = "inspector";
  }
  if (next.mode !== "cedula") next.mobilePane = "inspector";
  return next;
}

export function preserveFocusAndSelection(rootEl, mutateFn) {
  const doc = rootEl?.ownerDocument || (typeof document !== "undefined" ? document : null);
  const active = doc?.activeElement;
  const activeId = active && rootEl?.contains?.(active) && active.id ? active.id : null;
  let selection = null;
  if (activeId && ("selectionStart" in active)) {
    try {
      if (active.selectionStart !== null && active.selectionStart !== undefined) {
        selection = [active.selectionStart, active.selectionEnd ?? active.selectionStart, active.selectionDirection || "none"];
      }
    } catch {
      selection = null;
    }
  }
  mutateFn();
  if (!activeId || !doc) return;
  const target = doc.getElementById(activeId);
  if (target && doc.activeElement !== target && typeof target.focus === "function") {
    try { target.focus({ preventScroll: true }); } catch { target.focus(); }
    if (selection && typeof target.setSelectionRange === "function") {
      try { target.setSelectionRange(selection[0], selection[1], selection[2]); } catch {}
    }
  }
}

export function buildCurrencyLabel(view) {
  const ccy = String(view?.currency || "").toUpperCase();
  return !ccy || ccy === "NONE" ? t("unitLocalCurrency") : ccy;
}

function formatCurrencyUnit(rawUnit, ccyLbl) {
  const stripped = String(rawUnit || "").replace(/\b(MXN|USD|EUR|ILS)\b/gi, "").replace(/\s{2,}/g, " ").trim();
  return stripped ? `${ccyLbl} ${stripped}` : ccyLbl;
}

function renderEntryPrepareButtonsHtml() {
  const profiles = globalThis.__BEYNORA_DATA__?.profiles || {};
  const keys = Object.keys(profiles);
  const items = keys.length
    ? keys.map((k, idx) => {
        const isSchool = k === "k12_school_bullying";
        const isLabor = k === "corporate_labor";
        const id = isLabor ? "btnEntryPrepareLabor" : (isSchool ? "btnEntryPrepareSchool" : `btnEntryPrepare_${k}`);
        const scope = isLabor ? "laboral" : (isSchool ? "escolar" : k);
        const label = isLabor ? t("entryPrepareLabor") : (isSchool ? t("entryPrepareSchool") : (profiles[k]?.title || k));
        const cls = idx === 0 ? "btn-apple-primary" : "btn-apple-secondary";
        return { id, scope, label, cls };
      })
    : [
        { id: "btnEntryPrepareLabor", scope: "laboral", label: t("entryPrepareLabor"), cls: "btn-apple-primary" },
        { id: "btnEntryPrepareSchool", scope: "escolar", label: t("entryPrepareSchool"), cls: "btn-apple-secondary" }
      ];
  return items
    .map((it) => `<button type="button" id="${escHtml(it.id)}" data-entry-scope="${escHtml(it.scope)}" class="btn-apple ${it.cls} wf mt6">${escHtml(it.label)}</button>`)
    .join("");
}

function renderEntryPresetButtonsHtml() {
  const raw = globalThis.__BEYNORA_DATA__?.presets;
  const list = Array.isArray(raw) ? raw : (raw && typeof raw === "object" ? Object.values(raw) : []);
  const demos = list.filter((p) => p && p.id && p.id !== "BLANK");
  const items = demos.length
    ? demos.map((p) => {
        const id = p.id === "G-01" ? "btnEntryDemoLabor" : (p.id === "G-11" ? "btnEntryDemoSchool" : `btnEntryDemo_${p.id}`);
        const label = p.id === "G-01" ? t("entryDemoLabor") : (p.id === "G-11" ? t("entryDemoSchool") : (p.shortLabel || p.nombre || p.id));
        return { id, presetId: p.id, label };
      })
    : [
        { id: "btnEntryDemoLabor", presetId: "G-01", label: t("entryDemoLabor") },
        { id: "btnEntryDemoSchool", presetId: "G-11", label: t("entryDemoSchool") }
      ];
  return items
    .map((it) => `<button type="button" id="${escHtml(it.id)}" data-entry-preset="${escHtml(it.presetId)}" class="btn-link">${escHtml(it.label)}</button>`)
    .join("");
}

function renderEntrySurfaceHtml() {
  const histCount = getAnonymousTelemetrySummary().count;
  const histLink = histCount > 0
    ? `<button type="button" id="btnEntryDelivery" data-entry-action="delivery" class="btn-link">${escHtml(t("secHist"))} (${histCount})</button>`
    : "";
  return `<section id="entryScreen" class="entry-screen no-print" aria-labelledby="entryTitleHeading">
    <h1 id="entryTitleHeading" class="entry-title entry-hero">${escHtml(t("entryTitle"))}</h1>
    <p class="entry-subtitle entry-hero">${escHtml(t("entrySubtitle"))}</p>
    <div class="entry-cards-grid entry-cards-grid--two">
      <article class="card entry-card">
        <h2 class="entry-card-title">${escHtml(t("entryPrepareTitle"))}</h2>
        <p class="fh">${escHtml(t("entryPrepareDesc"))}</p>
        ${renderEntryPrepareButtonsHtml()}
      </article>
      <article class="card entry-card">
        <h2 class="entry-card-title">${escHtml(t("entryVerifyTitle"))}</h2>
        <p class="fh">${escHtml(t("entryVerifyDesc"))}</p>
        <button type="button" id="btnEntryVerify" data-entry-action="verify" class="btn-apple btn-apple-secondary wf mt6">${escHtml(t("entryVerifyCta"))}</button>
      </article>
    </div>
    <div class="entry-secondary-bar">
      <span class="fh">${escHtml(t("entryDemoTitle"))}:</span>
      ${renderEntryPresetButtonsHtml()}
      ${histLink}
    </div>
  </section>`;
}

export function mountActiveSurface({ rootEl, surface, state, view, onMounted }) {
  if (!rootEl) return false;
  if (rootEl.dataset.mountedSurface === surface) return false;
  const model = view || resolveSessionViewModel({ state });
  let html = "";
  if (surface === "entry") html = renderEntrySurfaceHtml();
  else if (surface === "verify") html = renderVerifySurfaceHtml();
  else if (surface === "delivery") html = renderDeliverySurfaceHtml();
  else html = renderCedulaSurfaceHtml({ state, view: model, formatCurrencyUnit, buildCurrencyLabel });

  rootEl.innerHTML = html;
  rootEl.dataset.mountedSurface = surface;
  onMounted?.(surface);
  return true;
}

export function syncViewModelDynamicNodes({ $, state, view }) {
  const prof = view?.profile || {};
  const caps = view?.capabilities || {};
  const ccyLbl = buildCurrencyLabel(view);

  const scopeWrap = $("scopeSegGroup");
  if (scopeWrap) {
    scopeWrap.querySelectorAll("button[data-scope-val]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.scopeVal === state?.ambito);
    });
  }

  const subWrap = $("laboralSubGate");
  if (subWrap) {
    const subGates = Array.isArray(prof.sub_gates) ? prof.sub_gates : [];
    const expectedSig = subGates.map((g) => g.id).join("|");
    if (subWrap.dataset.sig !== expectedSig) {
      subWrap.innerHTML = renderSubGatesHtml(view, state);
      subWrap.dataset.sig = expectedSig;
    }
    subWrap.querySelectorAll(".subgate-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.subgate === state?.subGate);
    });
  }
  const subGateWrap = $("laboralSubGateWrap");
  if (subGateWrap) subGateWrap.classList.toggle("hidden", !caps.subGates);

  const badgeEl = $("subGateDeadlineBadge");
  if (badgeEl) {
    const warnDays = Number(view?.activeSubGate?.prescription_warn_days);
    badgeEl.textContent = caps.subGates && warnDays > 0
      ? t("subGateDeadlineFmt").replace("{d}", String(warnDays))
      : "";
  }

  const unitSalaryEl = $("unitSalaryTag");
  if (unitSalaryEl) unitSalaryEl.textContent = formatCurrencyUnit(t("unitPerMonth"), ccyLbl);
  const unitPropEl = $("unitProposalTag");
  if (unitPropEl) unitPropEl.textContent = formatCurrencyUnit(t("unitTotal"), ccyLbl);
  const sec3El = $("sec3DynamicTitle");
  if (sec3El) sec3El.textContent = caps.tax ? t("sec3LaborTitle") : t("sec3LaborTitleNoTax");
}
