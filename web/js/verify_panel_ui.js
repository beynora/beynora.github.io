// web/js/verify_panel_ui.js
// Verificador Simétrico Aislado del Modo 3: reconstruye los 15+ campos de ReceiptPayloadV2/V3 y match 1:1 de adjuntos (LCOM4=1)

import { t } from "./i18n.js";
import { formatMxnFromCents } from "./sheet_renderer.js";
import { buildVerifyCliCommand } from "./verify_controller.js";
import { svgIcon } from "./icons.js";
import {
  escHtml,
  formatFileSizeShort,
  translateScopeEnum,
  translateClassification,
  translateSchemaName,
  translateSubGate,
  translateLiptMarkers
} from "./domain_labels.js";

function kvRow(label, val, ltr = false) {
  const safeVal = val === undefined || val === null || String(val).trim() === "" ? "—" : String(val);
  const cls = ltr ? "vf-val ltr-iso" : "vf-val";
  const dirAttr = ltr ? ' dir="ltr"' : "";
  return `<div class="vf-row"><span class="vf-key">${escHtml(label)}</span><span class="${cls}"${dirAttr}>${escHtml(safeVal)}</span></div>`;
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
    ? `<div class="fh mt6">${escHtml([translateSchemaName(res.meta.schema), res.meta.date, translateScopeEnum(res.meta.scope || "laboral"), res.meta.fileName].filter((x) => x && x !== "—").join(" · "))}</div>`
    : "";
  const compLine = res.computedSha256
    ? `<div class="fh ltr-iso" dir="ltr"><b>SHA-256:</b> ${escHtml(res.computedSha256)}</div>`
    : "";
  const expLine = res.expectedSha256
    ? `<div class="fh ltr-iso" dir="ltr"><b>Ref:</b> ${escHtml(res.expectedSha256)}</div>`
    : "";
  const iconName = status === "valid" ? "check" : (status === "tampered" || status === "mismatch" ? "cross" : "alert");
  containerEl.className = `verify-card status-${escHtml(status)}`;
  containerEl.innerHTML = `<div class="verify-title">${svgIcon(iconName)} ${escHtml(headline)}</div>${metaLine}${compLine}${expLine}`;
}

export function renderVerifyForensicPanel($, session) {
  const card = $("verifyForensicCard");
  const empty = $("verifyRightEmpty");
  const compareWrap = $("verifyFactsCompareWrap");
  if (!card) return;
  if (!session || !session.receipt) {
    compareWrap?.classList.add("hidden");
    card.classList.add("hidden");
    card.innerHTML = "";
    if (empty) {
      empty.classList.remove("hidden");
      const emptyBody = empty.querySelector("p");
      if (emptyBody && session?.lastResult && !session.lastResult.ok) {
        emptyBody.textContent = t("vfEmptyIsolated");
      } else if (emptyBody) {
        emptyBody.textContent = t("verifyRightEmptyBody");
      }
    }
    return;
  }
  empty?.classList.add("hidden");
  card.classList.remove("hidden");
  const r = session.receipt;
  const matchedSet = session.matchedFileHashes instanceof Set ? session.matchedFileHashes : new Set();
  const lastMismatchName = session.lastFileResult && session.lastFileResult.status === "mismatch"
    ? String(session.lastFileResult.meta?.fileName || "")
    : "";
  const markersTxt = translateLiptMarkers(r.lipt_markers, r.scope);
  const tenureYears = Number.isFinite(Number(r.tenure_tenths)) ? `${(Number(r.tenure_tenths) / 10).toFixed(1)} a` : "0.0 a";
  const jCurMap = { MX: { currency: "MXN", locale: "es-MX" }, US: { currency: "USD", locale: "en-US" }, FR: { currency: "EUR", locale: "fr-FR" }, IL: { currency: "ILS", locale: "he-IL" } };
  const ccyOpts = jCurMap[String(r.jurisdiction_id || "MX").toUpperCase()] || null;
  const proposedTxt = formatMxnFromCents(Number(r.settlement_proposed_cents) || 0, null, ccyOpts);
  const exemptTxt = formatMxnFromCents(Number(r.exempt_cents) || 0, null, ccyOpts);
  const yesNo = (b) => (b ? t("historyYes") : t("historyNo"));
  const rawDigest = String(r.facts_digest || "").trim();
  const isHexDigest = /^[0-9a-f]{64}$/i.test(rawDigest);
  compareWrap?.classList.toggle("hidden", !rawDigest);
  const factsLabel = isHexDigest ? t("vfFactsDigest") : t("vfFactsSealedText");

  const fieldsHtml = [
    kvRow(t("vfClaimant"), r.claimant_name),
    kvRow(t("vfEntity"), r.entity_name),
    kvRow(t("vfRfc"), r.rfc, true),
    kvRow(t("vfDomicilio"), r.domicilio),
    kvRow(t("vfChannel"), r.evidence_channel),
    kvRow(factsLabel, rawDigest, isHexDigest),
    kvRow(t("vfClassification"), translateClassification(r.classification)),
    kvRow(t("vfMarkers"), markersTxt),
    kvRow(t("vfJurisdiction"), r.jurisdiction_id || "MX"),
    kvRow(t("vfSubGate"), translateSubGate(r.sub_gate)),
    kvRow(t("vfTenure"), tenureYears),
    kvRow(t("vfProposed"), proposedTxt),
    kvRow(t("vfExempt"), exemptTxt),
    kvRow(t("vfGoldenBridge"), yesNo(r.golden_bridge_accepted)),
    kvRow(t("vfGardenLeave"), yesNo(r.garden_leave_accepted))
  ].join("");

  const filesHtml = session.attachedFiles.length
    ? `<ul class="drawer-list mt6">${session.attachedFiles
        .map((f) => {
          const isMatched = matchedSet.has(f.sha256);
          const isExplicitMiss = !isMatched && lastMismatchName && lastMismatchName === f.name;
          const statusLbl = isMatched
            ? `✓ ${t("vfAttachMatched")}`
            : (isExplicitMiss ? `✗ ${t("vfAttachMismatch")}` : t("vfAttachPending"));
          return `<li class="${isMatched ? "fw6" : ""}"><span>${escHtml(statusLbl)}</span> · ${escHtml(f.name)} (${escapeSize(f.size)}) — <span class="ltr-iso" dir="ltr">${escHtml(f.sha256.slice(0, 16))}…</span></li>`;
        })
        .join("")}</ul>`
    : `<p class="fh mt6">${escapeHtmlInline(t("verifyDropFileHint"))}</p>`;

  const schemaLabel = translateSchemaName(session.schema || "v2");
  const cliCmd = buildVerifyCliCommand(session.receiptFileName);
  card.innerHTML = `<div class="ch"><span>${escHtml(t("verifySummaryTitle"))}</span><span>${escHtml(schemaLabel)}</span></div><p class="fh mt6">${escHtml(t("verifyJsonLoaded").replace("{schema}", schemaLabel).replace("{n}", String(session.attachedFiles.length)))}</p><div class="fh mt6"><b>${escHtml(t("historyColDate"))}:</b> ${escHtml(r.date || "-")} · <b>${escHtml(t("historyColScope"))}:</b> ${escHtml(translateScopeEnum(r.scope))}</div><div class="fh ltr-iso hash-value mt6" dir="ltr"><b class="hash-label" dir="ltr">SHA-256:</b> ${escHtml(session.computedSha256)}</div><div class="vf-grid mt6">${fieldsHtml}</div><div class="kit-sub mt6">${escHtml(t("vfAttachments"))} (${session.attachedFiles.length})</div>${filesHtml}<details class="legal-drawer mt6"><summary>${escHtml(t("verifyCliLbl"))}</summary><div class="verify-cli-box mt6"><div class="fl-row"><code id="verifyCliCmdText" class="ltr-iso" dir="ltr">${escHtml(cliCmd)}</code><button type="button" id="btnCopyVerifyCli" class="btn-apple btn-apple-secondary btn-compact">${escHtml(t("verifyCliCopy"))}</button></div><div id="verifyCliCopyStatus" class="fh" role="status"></div></div></details>`;
}

function escapeSize(bytes) {
  return escHtml(formatFileSizeShort(bytes));
}
function escapeHtmlInline(s) {
  return escHtml(s);
}
