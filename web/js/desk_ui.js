// web/js/desk_ui.js
// UI Modo 2 (Ventanilla/Bitácora con subGate, enlaces satélites y chips SHA-256) (LCOM4=1)

import { t } from "./i18n.js";
import { getAnonymousTelemetrySummary } from "./telemetry.js";
import { copyTextToClipboard } from "./print_guard.js";

function escHtml(s = "") {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function resolveLawyerSatelliteHref(meta) {
  const p = meta?.navPrefix ?? "";
  const s = String(meta?.slug || "").toLowerCase();
  return p + ({ "en-us": "en-us/lawyers.html", "fr-fr": "fr-fr/avocats.html", "he-il": "he-il/lawyers.html" }[s] || "abogados/index.html");
}

export function resolveGuideAndChecksumsHrefs(meta) {
  const p = meta?.navPrefix ?? "";
  return {
    guideHref: `${p}guia/index.html`,
    sumsHref: `${p}SHA256SUMS.txt`
  };
}

export function syncDeskScopeVisibility($, capsOrAmbito) {
  const isObj = capsOrAmbito && typeof capsOrAmbito === "object";
  const itActa = isObj ? Boolean(capsOrAmbito.itActa) : capsOrAmbito === "laboral";
  const itChk = isObj ? Boolean(capsOrAmbito.itChk) : true;
  $("deskItObsWrap")?.classList.toggle("hidden", !itActa);
  $("deskFoliosWrap")?.classList.toggle("hidden", !itActa);
  $("btnCopyActaIt")?.classList.toggle("hidden", !itActa);
  $("deskBackupSection")?.classList.toggle("hidden", !itChk);
}

function formatFileSizeShort(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${n} B`;
}

export function renderEvidenceChips($, state, onChange) {
  const wrap = $("evidenceFileList");
  if (!wrap) return;
  const files = Array.isArray(state.attachedFiles) ? state.attachedFiles : [];
  wrap.innerHTML = files
    .map(
      (f, idx) =>
        `<span class="marker-chip"><b>${escHtml(f.name)}</b> · ${escHtml(formatFileSizeShort(f.size))} · <span class="ltr-iso" dir="ltr">${escHtml(f.sha256.slice(0, 12))}…</span> <button type="button" class="btn-link btn-copy-file-hash" data-copy-file="${idx}">${escHtml(t("verifyCopyFullHash"))}</button> <button type="button" class="chip-rm" data-rm-file="${idx}" aria-label="×">×</button></span>`
    )
    .join("");
  wrap.querySelectorAll("button[data-copy-file]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const f = files[Number(btn.dataset.copyFile)];
      if (f?.sha256) {
        const ok = await copyTextToClipboard(f.sha256);
        const status = $("evidenceFileHashStatus");
        if (ok && status) status.textContent = t("shaCopied");
      }
    });
  });
  wrap.querySelectorAll("button[data-rm-file]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const i = Number(btn.dataset.rmFile);
      state.attachedFiles.splice(i, 1);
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

function translateScopeEnum(scope) {
  return String(scope || "").toLowerCase() === "escolar" ? t("scopeEscolar") : t("scopeLaboral");
}

function translateStatusEnum(code) {
  const map = {
    acuse_firmado: "histStatusAcuse",
    en_proceso: "histStatusCorreo",
    correo_certificado: "histStatusCorreoCert",
    negativa_recibo: "histStatusPendiente"
  };
  return t(map[code] || "histStatusPendiente");
}

function translateOutcomeEnum(code) {
  const map = {
    aceptado: "histOutAceptado",
    contraoferta: "histOutNegociando",
    silencio: "histOutIgnorado"
  };
  return t(map[code] || "histOutPendiente");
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
    .map((e) => {
      const taxLabel = e.exencionArt93Aplicada ? t("historyYes") : t("historyNo");
      const tenureTxt = Number.isFinite(Number(e.antiguedadAnios)) ? `${e.antiguedadAnios}` : "0";
      const scopeTxt = e.subGate ? `${translateScopeEnum(e.ambito)} (${e.subGate})` : translateScopeEnum(e.ambito);
      return `<tr><td>${escHtml(e.fechaRegistro)}</td><td>${escHtml(scopeTxt)}</td><td>${escHtml(translateStatusEnum(e.resultadoRadicacion))}</td><td>${escHtml(translateOutcomeEnum(e.respuestaPuenteOro))} (${Number(e.diasRespuesta) || 0}d)</td><td>${escHtml(tenureTxt)}</td><td>${escHtml(taxLabel)}</td></tr>`;
    })
    .join("");
  wrap.innerHTML = `<table class="history-table"><thead><tr><th>${escHtml(t("historyColDate"))}</th><th>${escHtml(t("historyColScope"))} / ${escHtml(t("histSubGate"))}</th><th>${escHtml(t("historyColStatus"))}</th><th>${escHtml(t("historyColOutcome"))}</th><th>${escHtml(t("historyColTenure"))}</th><th>${escHtml(t("historyColTax"))}</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;
}
