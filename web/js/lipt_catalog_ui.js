// web/js/lipt_catalog_ui.js — Catálogo interactivo LIPT-5D / Escolar (conteo dinámico y dimensiones traducidas · LCOM4=1)

import { t } from "./i18n.js";
import { escapeHtml, normalizeLiptQuestions } from "./inspector_ui.js";
import { openDialogTopLayer, closeDialogTopLayer } from "./top_layer.js";

const DIM_KEY_MAP = Object.freeze({
  A: "dimA",
  B: "dimB",
  C: "dimC",
  D: "dimD",
  E: "dimE"
});

function normalizeCatalog(raw) {
  return (Array.isArray(raw) ? raw : []).map((item) => {
    if (typeof item === "string") {
      const [dimension, rawM, ...rest] = item.split("|");
      const marker = rawM.startsWith("LIPT_") ? rawM : `LIPT_${rawM}`;
      return { dimension, marker, label: rest.join("|") };
    }
    return item;
  });
}

function formatMarkerPrefix(marker, showCodes) {
  return showCodes ? `${marker.replace("_", "-")}: ` : "";
}

export function renderExtraMarkerChips({ wrap, profile, state, capabilities = null, onChange }) {
  if (!wrap) return;
  const showCodes = capabilities ? Boolean(capabilities.liptCodes) : state.ambito === "laboral";
  const quickSet = new Set(normalizeLiptQuestions(profile?.lipt_questions).map((q) => q.marker));
  const rawCat = profile?.lipt_catalog?.length ? profile.lipt_catalog : (globalThis.__BEYNORA_DATA__?.profiles?.corporate_labor?.lipt_catalog || []);
  const catalog = normalizeCatalog(rawCat);
  const extras = (state.liptMarkers || []).filter((m) => !quickSet.has(m));
  wrap.innerHTML = extras
    .map((m) => {
      const entry = catalog.find((x) => x.marker === m);
      const text = entry ? `${formatMarkerPrefix(m, showCodes)}${entry.label}` : m;
      return `<span class="marker-chip">${escapeHtml(text)} <button type="button" class="chip-rm" data-rm-marker="${escapeHtml(m)}" aria-label="${escapeHtml(t("liptRemoveChip"))}">×</button></span>`;
    })
    .join("");
  wrap.querySelectorAll("button[data-rm-marker]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.rmMarker;
      state.liptMarkers = state.liptMarkers.filter((x) => x !== target);
      onChange?.();
    });
  });
}

function updateModalCount(filteredLen, totalLen, state) {
  const countEl = typeof document !== "undefined" ? document.getElementById("liptSearchCount") : null;
  if (!countEl) return;
  const sel = (state?.liptMarkers || []).length + (state?.liptOtherEnabled && state?.liptOtherText?.trim() ? 1 : 0);
  countEl.textContent = t("liptModalCountFmt")
    .replace("{sel}", String(sel))
    .replace("{vis}", String(filteredLen))
    .replace("{tot}", String(totalLen));
}

function renderLiptCatalogModal({ bodyEl, query = "", profile, state, capabilities = null, onChange }) {
  if (!bodyEl) return;
  const showCodes = capabilities ? Boolean(capabilities.liptCodes) : state.ambito === "laboral";
  const rawCat = Array.isArray(profile?.lipt_catalog) && profile.lipt_catalog.length
    ? profile.lipt_catalog
    : (globalThis.__BEYNORA_DATA__?.profiles?.corporate_labor?.lipt_catalog || []);
  const catalog = normalizeCatalog(rawCat);
  const titleEl = document.querySelector("#liptCatalogModal .dlg-title");
  if (titleEl) {
    const tpl = t("liptModalTitle");
    if (tpl && tpl !== "liptModalTitle") {
      titleEl.textContent = tpl.includes("{n}")
        ? tpl.replace("{n}", String(catalog.length))
        : tpl.replace(/\(\d+\)/, `(${catalog.length})`);
    } else {
      titleEl.textContent = t("btnViewCatalogFmt").replace("{n}", String(catalog.length));
    }
  }
  const needle = String(query || "").trim().toLowerCase();
  const filtered = needle
    ? catalog.filter((item) =>
        `${showCodes ? item.marker : ""} ${item.dimension} ${item.label}`.toLowerCase().includes(needle)
      )
    : catalog;
  updateModalCount(filtered.length, catalog.length, state);

  const byDim = new Map();
  for (const item of filtered) {
    const dim = item.dimension || "A";
    if (!byDim.has(dim)) byDim.set(dim, []);
    byDim.get(dim).push(item);
  }

  let html = "";
  for (const [dim, items] of byDim.entries()) {
    const dimKey = DIM_KEY_MAP[dim];
    const dimTitle = dimKey ? t(dimKey) : dim;
    html += `<div class="lipt-dim-group"><div class="lipt-dim-title">${escapeHtml(dimTitle)}</div><div class="tl">`;
    for (const item of items) {
      const checked = state.liptMarkers.includes(item.marker);
      const codeHtml = showCodes ? `<b>${escapeHtml(item.marker.replace("_", "-"))}</b>: ` : "";
      html += `<label class="touch-check-card${checked ? " checked" : ""}"><input type="checkbox" data-cat-marker="${escapeHtml(item.marker)}" ${checked ? "checked" : ""}><span>${codeHtml}${escapeHtml(item.label)}</span></label>`;
    }
    html += `</div></div>`;
  }
  bodyEl.innerHTML = html || `<p class="fh">${escapeHtml(t("nm"))}</p>`;

  bodyEl.querySelectorAll("input[data-cat-marker]").forEach((cb) => {
    cb.addEventListener("change", () => {
      const m = cb.dataset.catMarker;
      if (cb.checked && !state.liptMarkers.includes(m)) state.liptMarkers.push(m);
      if (!cb.checked) state.liptMarkers = state.liptMarkers.filter((x) => x !== m);
      cb.closest(".touch-check-card")?.classList.toggle("checked", cb.checked);
      updateModalCount(filtered.length, catalog.length, state);
      onChange?.();
    });
  });
}

export function bindLiptCatalogModal({ $, getState, getActiveProfile, getCapabilities = null, onChange }) {
  const dlg = $("liptCatalogModal");
  const bodyEl = $("liptCatalogBody");
  const searchEl = $("liptSearchInput");
  if (!dlg || !bodyEl) return;

  const rerender = () =>
    renderLiptCatalogModal({
      bodyEl,
      query: searchEl?.value || "",
      profile: getActiveProfile(),
      state: getState(),
      capabilities: typeof getCapabilities === "function" ? getCapabilities() : null,
      onChange
    });

  const openModal = (triggerEl = null) => {
    if (searchEl) searchEl.value = "";
    rerender();
    openDialogTopLayer(dlg, triggerEl);
  };

  document.addEventListener("click", (e) => {
    const trigger = e.target?.closest?.("#btnOpenLiptCatalog");
    if (trigger) openModal(trigger);
  });
  searchEl?.addEventListener("input", rerender);
  $("btnCloseLiptModal")?.addEventListener("click", () => {
    closeDialogTopLayer(dlg);
    bodyEl.innerHTML = "";
  });
  dlg.addEventListener("close", () => {
    bodyEl.innerHTML = "";
  });
}
