// web/js/verify_and_desk_ui.js
// UI Modo 2 (Ventanilla/Bitácora traducida), Modo 3 (Tarjeta Forense aislada) y chips SHA-256 (LCOM4=1)

import { t } from "./i18n.js";
import { escapeHtml } from "./inspector_ui.js";
import { getAnonymousTelemetrySummary } from "./telemetry.js";
import { copyTextToClipboard } from "./print_guard.js";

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
        `<span class="marker-chip"><b>${escapeHtml(f.name)}</b> · ${escapeHtml(formatFileSizeShort(f.size))} · <span class="ltr-iso" dir="ltr">${escapeHtml(f.sha256.slice(0, 12))}…</span> <button type="button" class="btn-link btn-copy-file-hash" data-copy-file="${idx}">${escapeHtml(t("verifyCopyFullHash"))}</button> <button type="button" class="chip-rm" data-rm-file="${idx}" aria-label="×">×</button></span>`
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
      return `<tr><td>${escapeHtml(e.fechaRegistro)}</td><td>${escapeHtml(translateScopeEnum(e.ambito))}</td><td>${escapeHtml(translateStatusEnum(e.resultadoRadicacion))}</td><td>${escapeHtml(translateOutcomeEnum(e.respuestaPuenteOro))} (${Number(e.diasRespuesta) || 0}d)</td><td>${escapeHtml(tenureTxt)}</td><td>${escapeHtml(taxLabel)}</td></tr>`;
    })
    .join("");
  wrap.innerHTML = `<table class="history-table"><thead><tr><th>${escapeHtml(t("historyColDate"))}</th><th>${escapeHtml(t("historyColScope"))}</th><th>${escapeHtml(t("historyColStatus"))}</th><th>${escapeHtml(t("historyColOutcome"))}</th><th>${escapeHtml(t("historyColTenure"))}</th><th>${escapeHtml(t("historyColTax"))}</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;
}

export function renderVerifyResult(containerEl, res) {
  if (!containerEl) return;
  if (!res) {
    containerEl.className = "verify-card hidden";
    containerEl.innerHTML = "";
    return;
  }
  const status = res.status || (res.ok ? "valid" : "invalid");
  const msgMap = {
    valid: t("verifyReceiptOk"),
    tampered: t("verifyReceiptTampered"),
    mismatch: t("verifySealMismatch"),
    missing_receipt: t("verifyFileNoReceipt"),
    invalid: t("verifyReceiptInvalid")
  };
  const headline = res.detail || msgMap[status] || msgMap.invalid;
  const metaLine = res.meta?.date || res.meta?.fileName || res.meta?.schema
    ? `<div class="fh mt6">${escapeHtml([res.meta.schema, res.meta.date, translateScopeEnum(res.meta.scope || "laboral"), res.meta.fileName].filter(Boolean).join(" · "))}</div>`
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

export function renderVerifyForensicPanel($, session) {
  const card = $("verifyForensicCard");
  const empty = $("verifyRightEmpty");
  if (!card) return;
  if (!session || !session.receipt) {
    card.classList.add("hidden");
    card.innerHTML = "";
    empty?.classList.remove("hidden");
    return;
  }
  empty?.classList.add("hidden");
  card.classList.remove("hidden");
  const r = session.receipt;
  const matchedSet = session.matchedFileHashes instanceof Set ? session.matchedFileHashes : new Set();
  const filesHtml = session.attachedFiles.length
    ? `<ul class="drawer-list mt6">${session.attachedFiles
        .map((f) => {
          const isMatched = matchedSet.has(f.sha256);
          const badge = isMatched ? "✓" : "•";
          return `<li class="${isMatched ? "fw6" : ""}">${badge} ${escapeHtml(f.name)} (${escapeHtml(formatFileSizeShort(f.size))}) — <span class="ltr-iso" dir="ltr">${escapeHtml(f.sha256.slice(0, 16))}…</span></li>`;
        })
        .join("")}</ul>`
    : `<p class="fh mt6">${escapeHtml(t("verifyDropFileHint"))}</p>`;
  card.innerHTML = `<div class="ch"><span>${escapeHtml(t("verifySummaryTitle"))}</span><span>${escapeHtml(t("verifySchemaBadge").replace("{schema}", session.schema || "v2"))}</span></div><p class="fh mt6">${escapeHtml(t("verifyJsonLoaded").replace("{schema}", session.schema || "v2").replace("{n}", String(session.attachedFiles.length)))}</p><div class="fh mt6"><b>${escapeHtml(t("historyColDate"))}:</b> ${escapeHtml(r.date || "-")} · <b>${escapeHtml(t("historyColScope"))}:</b> ${escapeHtml(translateScopeEnum(r.scope))}</div><div class="fh ltr-iso mt6" dir="ltr"><b>SHA-256:</b> ${escapeHtml(session.computedSha256)}</div><div class="kit-sub mt6">${escapeHtml(t("verifyAttachedCountFmt").replace("{n}", String(session.attachedFiles.length)))}</div>${filesHtml}`;
}
