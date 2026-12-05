// web/js/verify_and_desk_ui.js — UI Modo 2 (Ventanilla/Bitácora), Modo 3 (Verificador 4 estados) y chips SHA-256 (LCOM4=1)

import { t } from "./i18n.js";
import { escapeHtml } from "./inspector_ui.js";
import { getAnonymousTelemetrySummary } from "./telemetry.js";

export function resolveLawyerSatelliteHref(meta) {
  const p = meta?.navPrefix ?? "";
  const s = String(meta?.slug || "").toLowerCase();
  return p + ({ "en-us": "en-us/lawyers.html", "fr-fr": "fr-fr/avocats.html", "he-il": "he-il/lawyers.html" }[s] || "abogados/index.html");
}

export function syncDeskScopeVisibility($, ambito) {
  const isLabor = ambito === "laboral";
  $("deskItObsWrap")?.classList.toggle("hidden", !isLabor);
  $("btnCopyActaIt")?.classList.toggle("hidden", !isLabor);
}

export function renderEvidenceChips($, state, onChange) {
  const wrap = $("evidenceFileList");
  if (!wrap) return;
  const files = Array.isArray(state.attachedFiles) ? state.attachedFiles : [];
  wrap.innerHTML = files
    .map(
      (f, idx) =>
        `<span class="marker-chip"><b>${escapeHtml(f.name)}</b> (${escapeHtml(f.sha256.slice(0, 12))}…) <button type="button" class="chip-rm" data-rm-file="${idx}" aria-label="×">×</button></span>`
    )
    .join("");
  wrap.querySelectorAll("button[data-rm-file]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = Number(btn.dataset.rmFile);
      state.attachedFiles.splice(i, 1);
      const tags = state.attachedFiles.map((f) => `[${t("evTag")}: ${f.sha256.slice(0, 16)}]`).join(" ");
      const cleaned = String(state.canal || "").replace(/\s*\[[^\]\n]+:\s*[0-9a-f]{16}\]/gi, "").trim();
      state.canal = cleaned ? (tags ? `${cleaned} ${tags}` : cleaned) : tags;
      if ($("inputCanal")) $("inputCanal").value = state.canal;
      const status = $("evidenceFileHashStatus");
      if (status) {
        status.textContent = state.attachedFiles.length
          ? t("filesAttachedFmt").replace("{n}", String(state.attachedFiles.length))
          : "";
      }
      renderEvidenceChips($, state, onChange);
      onChange?.();
    });
  });
}

export function renderHistoryDesk($) {
  const { count, entries } = getAnonymousTelemetrySummary();
  const badge = $("historyCountBadge");
  const summary = $("historySummary");
  const wrap = $("historyTableWrap");
  const exportBtn = $("btnExportTelemetryDesk");
  if (badge) badge.textContent = String(count);
  if (exportBtn) exportBtn.disabled = count === 0;
  if (summary) {
    summary.textContent = count ? t("historyCountFmt").replace("{n}", String(count)) : t("historyEmpty");
  }
  if (!wrap) return;
  if (!count) {
    wrap.innerHTML = "";
    return;
  }
  const rowsHtml = entries
    .slice()
    .reverse()
    .map(
      (e) =>
        `<tr><td>${escapeHtml(e.fechaRegistro)}</td><td>${escapeHtml(e.ambito)}</td><td>${escapeHtml(e.resultadoRadicacion)}</td><td>${escapeHtml(e.respuestaPuenteOro)} (${e.diasRespuesta}d)</td></tr>`
    )
    .join("");
  wrap.innerHTML = `<table class="history-table"><thead><tr><th>${escapeHtml(t("historyColDate"))}</th><th>${escapeHtml(t("scopeLaboral"))}</th><th>${escapeHtml(t("historyColStatus"))}</th><th>${escapeHtml(t("historyColOutcome"))}</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;
}

export function renderVerifyResult(containerEl, res) {
  if (!containerEl || !res) return;
  const status = res.status || (res.ok ? "valid" : "invalid");
  const msgMap = {
    valid: t("verifyReceiptOk"),
    tampered: t("verifyReceiptTampered"),
    mismatch: t("verifySealMismatch"),
    invalid: t("verifyReceiptInvalid")
  };
  const headline = msgMap[status] || msgMap.invalid;
  const metaLine = res.meta?.date || res.meta?.fileName
    ? `<div class="fh mt6">${escapeHtml([res.meta.date, res.meta.scope, res.meta.fileName].filter(Boolean).join(" · "))}</div>`
    : "";
  const compLine = res.computedSha256
    ? `<div class="fh ltr-iso" dir="ltr"><b>SHA-256:</b> ${escapeHtml(res.computedSha256)}</div>`
    : "";
  const expLine = res.expectedSha256
    ? `<div class="fh ltr-iso" dir="ltr"><b>Ref:</b> ${escapeHtml(res.expectedSha256)}</div>`
    : "";
  containerEl.className = `verify-card status-${escapeHtml(status)}`;
  containerEl.innerHTML = `<div class="verify-title">${escapeHtml(headline)}</div>${metaLine}${compLine}${expLine}`;
}
