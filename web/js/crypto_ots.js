// web/js/crypto_ots.js
// Sovereign Deterministic Cryptographic Module in RAM (RFC 8785 JCS UTF-16 + WebCrypto + Pure-JS FIPS 180-4 fallback)
// Garantiza digest real en https:// y file:// / content:// (Zero-Network Invariant C = 0 bits)

import { t } from "./i18n.js";

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function rotr(x, n) {
  return (x >>> n) | (x << (32 - n));
}

/**
 * Implementación FIPS 180-4 pura en JavaScript para contextos sin `crypto.subtle` (file://).
 */
export function sha256Pure(input) {
  const bytes = input instanceof Uint8Array ? input : new TextEncoder().encode(String(input));
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, "0"))
    .join("");
}

/**
 * Canonicaliza un objeto JS conforme a RFC 8785 (ordenamiento UTF-16 exacto).
 */
export function canonicalizeJson(obj) {
  if (obj === null || obj === undefined) return "null";
  if (typeof obj === "boolean") return obj ? "true" : "false";
  if (typeof obj === "number") return Number.isFinite(obj) ? obj.toString() : "null";
  if (typeof obj === "string") return JSON.stringify(obj);
  if (Array.isArray(obj)) {
    return "[" + obj.map(canonicalizeJson).join(",") + "]";
  }
  if (typeof obj === "object") {
    const keys = Object.keys(obj).filter((k) => obj[k] !== undefined).sort();
    const parts = keys.map((k) => JSON.stringify(k) + ":" + canonicalizeJson(obj[k]));
    return "{" + parts.join(",") + "}";
  }
  return "null";
}

async function sha256Bytes(bytes) {
  if (typeof globalThis !== "undefined" && globalThis.crypto && globalThis.crypto.subtle) {
    try {
      const hashBuffer = await globalThis.crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      return sha256Pure(bytes);
    }
  }
  return sha256Pure(bytes);
}

/**
 * Calcula SHA-256 usando WebCrypto cuando está disponible, o fallback puro en `file://`.
 */
export async function computeSha256(canonicalString) {
  return sha256Bytes(new TextEncoder().encode(canonicalString));
}

export function buildReceiptPayload({
  scope,
  subGate = "",
  date,
  claimantName,
  entityName,
  rfc = "",
  domicilio = "",
  evidenceChannel,
  factsDigest,
  classification,
  liptMarkers,
  tenureYears,
  settlementProposedCents,
  exemptCents,
  goldenBridgeAccepted = true
}) {
  return {
    schema: "beynora.receipt.v2",
    scope,
    sub_gate: subGate || "",
    date,
    claimant_name: claimantName,
    entity_name: entityName,
    rfc: String(rfc || "").trim().toUpperCase(),
    domicilio: String(domicilio || "").trim(),
    evidence_channel: evidenceChannel,
    facts_digest: factsDigest,
    classification,
    lipt_markers: liptMarkers,
    tenure_tenths: Math.max(0, Math.round((Number(tenureYears) || 0) * 10)),
    settlement_proposed_cents: settlementProposedCents,
    exempt_cents: exemptCents,
    golden_bridge_accepted: Boolean(goldenBridgeAccepted)
  };
}

export function downloadCanonicalReceiptJson(payload, sha256) {
  if (!payload || typeof document === "undefined" || typeof Blob === "undefined") return false;
  const blob = new Blob([JSON.stringify({ sha256, canonical_jcs: canonicalizeJson(payload), receipt: payload }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${t("rcptPrefix")}-${payload.date || "s1"}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return true;
}

export async function canonicalizeAndHash(obj) {
  const canonical = canonicalizeJson(obj);
  return await computeSha256(canonical);
}

const MAX_LOCAL_FILE_BYTES = 25 * 1024 * 1024;

export async function computeFileSha256(file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new TypeError(t("errFileInv"));
  }
  const size = Number(file.size || 0);
  if (size > MAX_LOCAL_FILE_BYTES) {
    throw new RangeError(t("errFileBig"));
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  return sha256Bytes(bytes);
}

export function verifySealHash(docSha, candidate) {
  const docHex = String(docSha || "").trim().toLowerCase();
  const raw = String(candidate || "").trim();
  const qrMatch = raw.match(/SHA256\s*:\s*([0-9a-f]+)/i);
  const candHex = (qrMatch ? qrMatch[1] : raw).replace(/\s+/g, "").toLowerCase();
  const validFormat = /^[0-9a-f]{12,64}$/.test(candHex) && /^[0-9a-f]{64}$/.test(docHex);
  return {
    valid: validFormat && docHex.startsWith(candHex),
    normalizedCandidate: candHex
  };
}

export async function verifyReceiptJsonBundle(rawJsonText, expectedHashOrQr = "") {
  let parsed;
  try {
    parsed = JSON.parse(String(rawJsonText || ""));
  } catch {
    return { ok: false, status: "invalid", computedSha256: "", declaredSha256: "", expectedSha256: "", meta: null };
  }
  const receipt = parsed?.receipt && typeof parsed.receipt === "object"
    ? parsed.receipt
    : (parsed?.schema === "beynora.receipt.v2" ? parsed : null);
  if (!receipt || receipt.schema !== "beynora.receipt.v2") {
    return { ok: false, status: "invalid", computedSha256: "", declaredSha256: "", expectedSha256: "", meta: null };
  }
  const computedSha256 = await canonicalizeAndHash(receipt);
  const declaredSha256 = String(parsed?.sha256 || "").trim().toLowerCase();
  const meta = {
    schema: receipt.schema,
    scope: receipt.scope || "",
    date: receipt.date || ""
  };
  if (declaredSha256 && computedSha256 !== declaredSha256) {
    return { ok: false, status: "tampered", computedSha256, declaredSha256, expectedSha256: declaredSha256, meta };
  }
  if (String(expectedHashOrQr || "").trim()) {
    const res = verifySealHash(computedSha256, expectedHashOrQr);
    if (!res.valid) {
      return { ok: false, status: "mismatch", computedSha256, declaredSha256, expectedSha256: res.normalizedCandidate, meta };
    }
    return { ok: true, status: "valid", computedSha256, declaredSha256, expectedSha256: res.normalizedCandidate, meta };
  }
  return { ok: true, status: "valid", computedSha256, declaredSha256, expectedSha256: declaredSha256, meta };
}

export async function compareFileToSeal(file, expectedHashOrQr = "") {
  const computedSha256 = await computeFileSha256(file);
  const cand = String(expectedHashOrQr || "").trim();
  if (!cand) {
    return { ok: true, status: "valid", computedSha256, expectedSha256: "", meta: { fileName: file?.name || "" } };
  }
  const res = verifySealHash(computedSha256, cand);
  return {
    ok: res.valid,
    status: res.valid ? "valid" : "mismatch",
    computedSha256,
    expectedSha256: res.normalizedCandidate,
    meta: { fileName: file?.name || "" }
  };
}
