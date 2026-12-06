// web/js/verify_controller.js
// Controlador forense aislado del Modo 3 (sesión propia, cero cruce con state.digestSha256 del Modo 1, LCOM4=1)

import { t } from "./i18n.js";
import { verifyReceiptJsonBundle, verifySealHash, computeFileSha256, compareFileToSeal } from "./crypto_ots.js";

export function createVerifySession() {
  return {
    status: "idle",
    schema: "",
    computedSha256: "",
    declaredSha256: "",
    receipt: null,
    attachedFiles: [],
    matchedFileHashes: new Set(),
    mismatchedFileHashes: new Set(),
    fileCheckDetails: {},
    lastResult: null,
    lastFileResult: null
  };
}

export function resetVerifySession(session) {
  session.status = "idle";
  session.schema = "";
  session.computedSha256 = "";
  session.declaredSha256 = "";
  session.receipt = null;
  session.attachedFiles = [];
  session.matchedFileHashes = new Set();
  session.mismatchedFileHashes = new Set();
  session.fileCheckDetails = {};
  session.lastResult = null;
  session.lastFileResult = null;
  return session;
}

export async function verifyReceiptIntoSession(session, rawJsonText, expectedHashOrQr = "") {
  const res = await verifyReceiptJsonBundle(rawJsonText, expectedHashOrQr);
  session.lastResult = res;
  session.lastFileResult = null;
  session.matchedFileHashes = new Set();
  session.mismatchedFileHashes = new Set();
  session.fileCheckDetails = {};
  if (res.ok && res.receipt) {
    session.status = "valid";
    session.schema = res.meta?.schema || res.receipt.schema || "";
    session.computedSha256 = res.computedSha256;
    session.declaredSha256 = res.declaredSha256;
    session.receipt = res.receipt;
    session.attachedFiles = Array.isArray(res.attachedFiles) ? res.attachedFiles : [];
  } else {
    session.status = res.status || "invalid";
    session.schema = res.meta?.schema || "";
    session.computedSha256 = res.computedSha256 || "";
    session.declaredSha256 = res.declaredSha256 || "";
    session.receipt = null;
    session.attachedFiles = [];
  }
  return res;
}

export function verifyHashInputInSession(session, rawExpectedInput) {
  const cand = String(rawExpectedInput || "").trim();
  if (!cand) {
    session.lastResult = null;
    return null;
  }
  // Aislamiento estricto Modo 3 (GOLD-466/698): jamás hacer fallback silencioso a state.digestSha256 del Modo 1.
  const referenceSha = session.computedSha256;
  if (!referenceSha) {
    const isHexRef = cand.length >= 12;
    const msg = isHexRef && t("verifySealReadyForFile") !== "verifySealReadyForFile"
      ? t("verifySealReadyForFile")
      : t("verifyFileNoReceipt");
    const missing = { ok: false, status: "missing_receipt", computedSha256: "", expectedSha256: cand, detail: msg, meta: null };
    session.lastResult = missing;
    return missing;
  }
  const check = verifySealHash(referenceSha, cand);
  const res = {
    ok: check.valid,
    status: check.valid ? "valid" : "mismatch",
    computedSha256: referenceSha,
    expectedSha256: check.normalizedCandidate,
    meta: session.receipt
      ? { schema: session.schema, date: session.receipt.date, scope: session.receipt.scope, attachedCount: session.attachedFiles.length }
      : { date: "", scope: "" }
  };
  session.lastResult = res;
  return res;
}

export async function verifyEvidenceFileInSession(session, file, expectedHashOrQr = "") {
  if (session.receipt && session.attachedFiles.length > 0) {
    const fileSha = await computeFileSha256(file);
    const matched = session.attachedFiles.find((f) => f.sha256 === fileSha);
    if (matched) {
      session.matchedFileHashes.add(fileSha);
      const res = {
        ok: true,
        status: "valid",
        computedSha256: fileSha,
        expectedSha256: matched.sha256,
        detail: t("verifyFileMatched").replace("{name}", matched.name),
        meta: { fileName: file?.name || matched.name, matchedEntry: matched.name, date: session.receipt.date, scope: session.receipt.scope }
      };
      session.lastFileResult = res;
      session.lastResult = res;
      return res;
    }
    const miss = {
      ok: false,
      status: "mismatch",
      computedSha256: fileSha,
      expectedSha256: "",
      detail: t("verifyFileNotInReceipt"),
      meta: { fileName: file?.name || "", date: session.receipt.date, scope: session.receipt.scope }
    };
    session.mismatchedFileHashes?.add(fileSha);
    session.fileCheckDetails[file?.name || ""] = { status: "mismatch", fileSha };
    session.lastFileResult = miss;
    session.lastResult = miss;
    return miss;
  }

  const cand = String(expectedHashOrQr || "").trim();
  if (!cand) {
    const fileSha = await computeFileSha256(file);
    const noRef = {
      ok: false,
      status: "missing_receipt",
      computedSha256: fileSha,
      expectedSha256: "",
      detail: t("verifyFileNoReceipt"),
      meta: { fileName: file?.name || "" }
    };
    session.lastFileResult = noRef;
    session.lastResult = noRef;
    return noRef;
  }

  const res = await compareFileToSeal(file, cand);
  session.lastFileResult = res;
  session.lastResult = res;
  return res;
}
