// web/js/inspector_ui.js
// Renderizado puro del Inspector (Paso 1-4, Linter + Undo, Cajas fiduciarias/legales, Kit, LCOM4=1)

import { t } from "./i18n.js";
import { escHtml, translateRuleId } from "./domain_labels.js";
import { svgIcon } from "./icons.js";

export const escapeHtml = escHtml;

export function renderEmergencyAlerts(container, hits, escape = escapeHtml) {
  if (!container) return;
  const list = Array.isArray(hits) ? hits : [];
  container.classList.toggle("hidden", !list.length);
  container.innerHTML = list
    .map((r) => `<div class="emergency-item">${svgIcon("alert")} <b>[${escape(r.term)}]</b> ${escape(r.guidance)}</div>`)
    .join("");
}

export function renderSpecialistGuide(container, guide) {
  if (!container || !guide) return;
  const qList = (guide.questions || []).map((q) => `<li>${escapeHtml(q)}</li>`).join("");
  container.innerHTML =
    `<div class="specialist-guide-card">` +
    `<div class="specialist-guide-pill"><b>${escapeHtml(guide.lblSearch)}</b> ${escapeHtml(guide.search)}</div>` +
    `<div><b>${escapeHtml(guide.lblAvoid)}</b> ${escapeHtml(guide.avoid)}</div>` +
    `<div><b>${escapeHtml(guide.lblVerify)}</b> ${escapeHtml(guide.verify)}</div>` +
    `<div class="specialist-free-box"><b>${escapeHtml(guide.lblFree)}</b> ${escapeHtml(guide.freeRoute)}</div>` +
    `<div><b>${escapeHtml(guide.lblQuestions)}</b><ul>${qList}</ul></div>` +
    `<div><b>${escapeHtml(guide.lblPack)}</b> ${escapeHtml(guide.pack)}</div>` +
    `</div>`;
}

export function renderFiduciaryAndLegalDrawer($, { profile, subGateCfg, isLabor }) {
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
    if (label) $("legalDrawerSummary").innerHTML = `${svgIcon("scale")} ${escapeHtml(label)}`;
  }
  const gBox = $("laboralTaxGuidance");
  if (gBox && subGateCfg?.tax_guidance_text) {
    gBox.dataset.ssotGuidance = subGateCfg.tax_guidance_text;
  }
  if ($("legalDrawerContent")) {
    const gateCitations = isLabor && Array.isArray(subGateCfg?.legal_citations) ? subGateCfg.legal_citations : [];
    const baseCitations = Array.isArray(profile?.legal_drawer?.citations) ? profile.legal_drawer.citations : [];
    const subId = String(subGateCfg?.id || "").toLowerCase();
    const isPublicSector = subId.includes("public") || subId.includes("federal") || subId.includes("oic");
    const isCorporateSox = subId.includes("corporate") || subId.includes("sox") || subId.includes("board");
    const safeBase = subGateCfg && !isCorporateSox
      ? baseCitations.filter((c) => !/\b(SOX|D&O)\b/i.test(String(c)))
      : baseCitations;
    const chosen = isPublicSector && gateCitations.length > 0 && subGateCfg?.isolate_citations !== false
      ? gateCitations
      : [...new Set([...safeBase, ...gateCitations])];
    $("legalDrawerContent").innerHTML = chosen.map((c) => `<li>${escapeHtml(c)}</li>`).join("");
  }
}

export function diffWordsCompact(origText, newText) {
  const a = String(origText || "").trim().split(/\s+/).filter(Boolean);
  const b = String(newText || "").trim().split(/\s+/).filter(Boolean);
  if (!a.length && !b.length) return [];
  if (a.length * b.length > 25600) {
    return origText === newText ? [{ op: "eq", text: origText }] : [{ op: "del", text: origText }, { op: "add", text: newText }];
  }
  const dp = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { ops.push({ op: "eq", text: a[i++] }); j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) ops.push({ op: "del", text: a[i++] });
    else ops.push({ op: "add", text: b[j++] });
  }
  while (i < a.length) ops.push({ op: "del", text: a[i++] });
  while (j < b.length) ops.push({ op: "add", text: b[j++] });
  return ops;
}

function renderWordDiffHtml(origText, newText) {
  return diffWordsCompact(origText, newText)
    .map((sp) => {
      const safe = escapeHtml(sp.text);
      if (sp.op === "del") return `<del class="linter-diff-del">${safe}</del>`;
      if (sp.op === "add") return `<ins class="linter-diff-add">${safe}</ins>`;
      return safe;
    })
    .join(" ");
}

export function renderStep2AlertsHub($, { alerts = [], redFlags = [], suppressedIds = [], originalText = "", sanitizedText = "", onRestoreRule = null, onRestoreAll = null, onReenableRule = null }) {
  const pillWrap = $("linterInlinePillWrap");
  const drawer = $("step2AlertsDrawer");
  const summary = $("step2AlertsSummary");
  const undoWrap = $("linterUndoChipWrap");
  const alertsList = $("linterAlertsList");
  const rfBox = $("redFlagBox");
  const totalCount = alerts.length + redFlags.length + suppressedIds.length;
  if (pillWrap) {
    pillWrap.classList.toggle("hidden", alerts.length === 0);
    if (alerts.length > 0) {
      const msg = escapeHtml(t("linterPillFmt").replace("{n}", String(alerts.length)));
      pillWrap.innerHTML = `<div class="linter-inline-pill"><span class="linter-pill-msg">${msg}</span><span class="linter-actions-inline"><button type="button" class="btn-link" data-action="toggle-linter-diff">${escapeHtml(t("linterViewChanges"))}</button>${typeof onRestoreAll === "function" ? `<button type="button" class="btn-link" data-action="restore-all-linter">${escapeHtml(t("linterRestoreAll"))}</button>` : ""}</span></div>`;
      pillWrap.querySelector('[data-action="toggle-linter-diff"]')?.addEventListener("click", () => {
        if (drawer) drawer.open = !drawer.open;
      });
      pillWrap.querySelector('[data-action="restore-all-linter"]')?.addEventListener("click", () => {
        onRestoreAll?.(alerts);
      });
    } else {
      pillWrap.innerHTML = "";
    }
  }
  if (drawer) {
    drawer.classList.toggle("hidden", totalCount === 0);
  }
  if (summary) {
    summary.textContent = t("alertsSummaryFmt").replace("{n}", String(alerts.length + redFlags.length));
  }
  if (undoWrap) {
    undoWrap.classList.toggle("hidden", suppressedIds.length === 0);
    undoWrap.innerHTML = suppressedIds
      .map((id) => `<button type="button" class="btn-link" data-reenable-rule="${escapeHtml(id)}">${svgIcon("undo")} ${escapeHtml(t("linterUndoChip"))}: ${escapeHtml(translateRuleId(id))}</button>`)
      .join("");
    if (typeof onReenableRule === "function") {
      undoWrap.querySelectorAll("button[data-reenable-rule]").forEach((btn) => {
        btn.addEventListener("click", () => onReenableRule(btn.dataset.reenableRule));
      });
    }
  }
  renderLinterAlerts(alertsList, alerts, onRestoreRule, originalText, sanitizedText);
  if (rfBox) {
    rfBox.classList.toggle("hidden", !redFlags.length);
    rfBox.innerHTML = redFlags.map((r) => `${svgIcon("alert")} <b>"${escapeHtml(r.term)}"</b>: ${escapeHtml(r.guidance)}`).join("<br>");
  }
}

function renderLinterAlerts(container, alerts, onRestore = null, originalText = "", sanitizedText = "") {
  if (!container) return;
  if (!Array.isArray(alerts) || !alerts.length) {
    container.innerHTML = "";
    container.classList.add("hidden");
    return;
  }
  container.classList.remove("hidden");
  const diffHtml = originalText && sanitizedText && originalText !== sanitizedText
    ? `<div class="linter-diff-preview fh">${renderWordDiffHtml(originalText, sanitizedText)}</div>`
    : "";
  container.innerHTML = diffHtml + alerts
    .map(
      (a, idx) => {
        const changeTxt = diffHtml ? "" : ` → ${escapeHtml(a.replacement)}`;
        return `<div class="linter-alert-card"><div class="linter-alert-row"><span><b>"${escapeHtml(a.matchedTerm)}"</b>${changeTxt}</span><span class="linter-actions-inline">${typeof onRestore === "function" ? `<button type="button" class="btn-link linter-restore-btn" data-restore-idx="${idx}">${escapeHtml(t("btnRestorePhrase"))}</button>` : ""}<button type="button" class="btn-link linter-why-btn" data-why-idx="${idx}" aria-expanded="false">${escapeHtml(t("whyToggle"))}</button></span></div><div class="linter-why-body hidden" id="linterWhy${idx}"><b>${escapeHtml(t("statutoryBasisLbl"))}</b> ${escapeHtml(a.statutoryBasis || "")}</div></div>`;
      }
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
  if (typeof onRestore === "function") {
    container.querySelectorAll(".linter-restore-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const alertItem = alerts[Number(btn.dataset.restoreIdx)];
        if (alertItem) onRestore(alertItem);
      });
    });
  }
}

export function normalizeLiptQuestions(raw) {
  return (Array.isArray(raw) ? raw : []).map((q) => {
    if (typeof q === "string") {
      const [id = "", rawM = "", dimension = "A", prompt = "", ...rest] = q.split("|");
      const marker = rawM.startsWith("LIPT_") ? rawM : `LIPT_${rawM}`;
      return { id, marker, dimension, prompt, legal_marker: rest.join("|") };
    }
    return q;
  });
}

export function renderProfileControls({ profile, state, onChange }) {
  const $ = (id) => document.getElementById(id);
  const liptWrap = $("liptContainer");
  if (liptWrap) {
    liptWrap.innerHTML = normalizeLiptQuestions(profile?.lipt_questions)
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

  const liptCountBadge = $("liptSelectedCountBadge");
  if (liptCountBadge) {
    const count = (state.liptMarkers || []).length + (state.liptOtherEnabled && state.liptOtherText?.trim() ? 1 : 0);
    liptCountBadge.textContent = count > 0 ? `(${count})` : "";
  }

  const popWrap = $("popperianContainer");
  if (popWrap) {
    const yesLbl = escapeHtml(t("popYes"));
    const noLbl = escapeHtml(t("popNo"));
    popWrap.innerHTML = (profile?.popperian_questions || [])
      .map((q, idx) => {
        const val = state.popperianChecks[idx];
        const statusCls = val === true ? " pop-yes" : (val === false ? " pop-no" : "");
        return `<div class="touch-check-card pop-tri-card${statusCls}">
          <span class="pop-q-text">${escapeHtml(q)}</span>
          <div class="seg pop-tri-seg" role="group" aria-label="${escapeHtml(q)}">
            <button type="button" class="${val === true ? "active" : ""}" data-pop-idx="${idx}" data-pop-val="true" aria-pressed="${val === true}">${yesLbl}</button>
            <button type="button" class="${val === false ? "active" : ""}" data-pop-idx="${idx}" data-pop-val="false" aria-pressed="${val === false}">${noLbl}</button>
          </div>
        </div>`;
      })
      .join("");
    popWrap.querySelectorAll("button[data-pop-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.popIdx);
        const nextVal = btn.dataset.popVal === "true";
        state.popperianChecks[idx] = state.popperianChecks[idx] === nextVal ? null : nextVal;
        renderProfileControls({ profile, state, onChange });
        onChange();
      });
    });
  }

  const kitList = $("kitVentanillaList");
  if (kitList && profile?.kit_ventanilla) {
    const k = profile.kit_ventanilla;
    const rows = [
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
