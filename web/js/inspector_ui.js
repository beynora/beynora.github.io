// web/js/inspector_ui.js
// Renderizado del Inspector Apple HIG leyendo exclusivamente __BEYNORA_DATA__.profiles (Cero duplicación DEBRIS-BEY-04)

import { t } from "./i18n.js";

export function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function activeProfileForScope(ambito) {
  const pid = ambito === "laboral" ? "corporate_labor" : "k12_school_bullying";
  return globalThis.__BEYNORA_DATA__?.profiles?.[pid] || {};
}

export function renderLinterAlerts(container, alerts) {
  if (!container) return;
  if (!Array.isArray(alerts) || !alerts.length) {
    container.innerHTML = "";
    container.classList.add("hidden");
    return;
  }
  container.classList.remove("hidden");
  container.innerHTML = alerts
    .map(
      (a, idx) =>
        `<div class="linter-alert-card"><div class="linter-alert-row"><span><b>"${escapeHtml(a.matchedTerm)}"</b> → ${escapeHtml(a.replacement)}</span><button type="button" class="btn-link linter-why-btn" data-why-idx="${idx}" aria-expanded="false">${escapeHtml(t("whyToggle"))}</button></div><div class="linter-why-body hidden" id="linterWhy${idx}"><b>${escapeHtml(t("statutoryBasisLbl"))}</b> ${escapeHtml(a.statutoryBasis || "")}</div></div>`
    )
    .join("");
  container.querySelectorAll(".linter-why-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const box = document.getElementById(`linterWhy${btn.dataset.whyIdx}`);
      if (!box) return;
      const open = box.classList.toggle("hidden") === false;
      btn.setAttribute("aria-expanded", String(open));
    });
  });
}

export function renderProfileControls({ profile, state, onChange }) {
  const $ = (id) => document.getElementById(id);
  const liptWrap = $("liptContainer");
  if (liptWrap) {
    liptWrap.innerHTML = (profile?.lipt_questions || [])
      .map((q) => {
        const checked = state.liptMarkers.includes(q.marker);
        return `<label class="touch-check-card${checked ? " checked" : ""}"><input type="checkbox" data-lipt="${escapeHtml(q.marker)}" ${checked ? "checked" : ""}><span>${escapeHtml(q.prompt)}</span></label>`;
      })
      .join("");
    liptWrap.querySelectorAll("input[data-lipt]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const m = cb.dataset.lipt;
        if (cb.checked && !state.liptMarkers.includes(m)) state.liptMarkers.push(m);
        if (!cb.checked) state.liptMarkers = state.liptMarkers.filter((x) => x !== m);
        cb.closest(".touch-check-card")?.classList.toggle("checked", cb.checked);
        onChange();
      });
    });
  }

  const popWrap = $("popperianContainer");
  if (popWrap) {
    popWrap.innerHTML = (profile?.popperian_questions || [])
      .map((q, idx) => {
        const checked = Boolean(state.popperianChecks[idx]);
        return `<label class="touch-check-card${checked ? " checked" : ""}"><input type="checkbox" data-pop="${idx}" ${checked ? "checked" : ""}><span>${escapeHtml(q)}</span></label>`;
      })
      .join("");
    popWrap.querySelectorAll("input[data-pop]").forEach((cb) => {
      cb.addEventListener("change", () => {
        state.popperianChecks[Number(cb.dataset.pop)] = cb.checked;
        cb.closest(".touch-check-card")?.classList.toggle("checked", cb.checked);
        onChange();
      });
    });
  }

  const kitList = $("kitVentanillaList");
  if (kitList && profile?.kit_ventanilla) {
    const k = profile.kit_ventanilla;
    const rows = [
      k.guion_45s && [t("k0"), k.guion_45s],
      k.ruta_b_sepomex && [t("k1"), k.ruta_b_sepomex],
      k.anti_emboscada_regla && [t("k2"), k.anti_emboscada_regla],
      k.minuta_15m_plantilla && [t("k3"), k.minuta_15m_plantilla],
      k.aviso_opsec_impresion && [t("k4"), k.aviso_opsec_impresion]
    ].filter(Boolean);
    kitList.innerHTML = rows.map(([lbl, val]) => `<li><b>${escapeHtml(lbl)}:</b> ${escapeHtml(val)}</li>`).join("");
  }

  [["prebunkList", profile?.kit_ventanilla?.prebunks], ["itChecklist", profile?.kit_ventanilla?.it_backup_checklist]].forEach(([id, items]) => {
    const el = $(id);
    if (el) el.innerHTML = (items || []).map((x) => `<li>${escapeHtml(x)}</li>`).join("");
  });
}
