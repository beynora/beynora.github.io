import { t, getActiveLangMeta } from "./i18n.js";

// web/js/linter_forense.js
// Sovereign Forensic Lexicon Sanitizer Mirror in JavaScript (GOLD-467 & Ley IV Landry 2022)
// Lee reglas desde window.__BEYNORA_DATA__.forensicRules (SSOT compilado por Rust) o parámetro inyectado.

function resolveSsotList(customList, dataKey) {
  if (Array.isArray(customList) && customList.length > 0) return customList;
  const compiled = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.[dataKey] : null;
  if (Array.isArray(compiled) && compiled.length > 0) return compiled;
  return [];
}

const WORD_CHAR_RE = /[\p{L}\p{N}_]/u;
function isWordChar(ch) {
  return Boolean(ch && WORD_CHAR_RE.test(ch));
}

function replaceTermGlobalBoundary(text, term, replacement) {
  const lowerTerm = term.toLowerCase();
  if (!lowerTerm) return { text, replaced: false };

  const lowerText = text.toLowerCase();
  if (lowerText.length < lowerTerm.length) return { text, replaced: false };

  let searchFrom = 0;
  let lastCopied = 0;
  let out = "";
  let replaced = false;

  while (searchFrom <= lowerText.length - lowerTerm.length) {
    const pos = lowerText.indexOf(lowerTerm, searchFrom);
    if (pos === -1) break;

    const prevCh = pos > 0 ? text[pos - 1] : "";
    const endPos = pos + term.length;
    const nextCh = endPos < text.length ? text[endPos] : "";

    if (!isWordChar(prevCh) && !isWordChar(nextCh) && text.slice(pos, endPos).toLowerCase() === lowerTerm) {
      out += text.slice(lastCopied, pos) + replacement;
      lastCopied = endPos;
      searchFrom = endPos;
      replaced = true;
    } else {
      searchFrom = pos + 1;
    }
  }

  if (!replaced) return { text, replaced: false };
  return { text: out + text.slice(lastCopied), replaced: true };
}

/**
 * Sanitiza un relato de hechos con reemplazo global y fronteras de palabra Unicode.
 */
function normalizeForensicRule(r) {
  if (!Array.isArray(r)) return r;
  return { id: r[0], pattern_terms: r[1] || [], replacement: r[2] || "", statutory_basis: r[3] || "" };
}

function normalizeTermRule(r) {
  if (!Array.isArray(r)) return r;
  return { id: r[0], pattern_terms: r[1] || [], guidance: r[2] || "", scopes: Array.isArray(r[3]) ? r[3] : undefined };
}

export function sanitizeFacts(rawText, customRules = null, ignoredRuleIds = []) {
  const text = String(rawText || "");
  const ignored = ignoredRuleIds instanceof Set ? ignoredRuleIds : new Set(Array.isArray(ignoredRuleIds) ? ignoredRuleIds : []);
  const rules = resolveSsotList(customRules, "forensicRules").map(normalizeForensicRule);
  let currentText = text;
  const applied = [];
  const alerts = [];

  for (const rule of rules) {
    if (ignored.has(rule.id)) continue;
    const rawTerms = rule.pattern_terms || rule.patternTerms || [];
    const terms = [...rawTerms].sort((a, b) => b.length - a.length || a.localeCompare(b));
    let ruleTriggered = false;
    let firstMatchedOriginal = "";

    for (const term of terms) {
      const lowerOrig = text.toLowerCase();
      const origMatchPos = lowerOrig.indexOf(term.toLowerCase());
      const res = replaceTermGlobalBoundary(currentText, term, rule.replacement);
      if (res.replaced) {
        if (!ruleTriggered) {
          firstMatchedOriginal = origMatchPos !== -1 ? text.slice(origMatchPos, origMatchPos + term.length) : term;
        }
        ruleTriggered = true;
        currentText = res.text;
      }
    }
    if (ruleTriggered) {
      applied.push(rule.id);
      alerts.push({
        id: rule.id,
        matchedTerm: firstMatchedOriginal,
        replacement: rule.replacement,
        statutoryBasis: rule.statutory_basis || rule.statutoryBasis || ""
      });
    }
  }

  return {
    originalText: text,
    sanitizedText: currentText,
    rulesApplied: applied,
    alerts,
    wasModified: currentText !== text
  };
}

export function undoLinterRule(currentText, alert) {
  const txt = String(currentText || "");
  if (!alert || !alert.replacement) return txt;
  const restoreWith = alert.matchedTerm || "";
  if (!restoreWith) return txt;
  const idx = txt.indexOf(alert.replacement);
  if (idx === -1) return txt;
  return txt.slice(0, idx) + restoreWith + txt.slice(idx + alert.replacement.length);
}

/**
 * Reactiva una regla suprimida por el usuario manteniendo orden determinista (D-160).
 */
export function restoreSuppressedRule(suppressedIds = [], ruleId = "") {
  const list = Array.isArray(suppressedIds) ? suppressedIds : [];
  const target = String(ruleId || "").trim();
  if (!target) return [...list];
  return list.filter((id) => id !== target);
}

export function sanitizeForensicText(rawText, customRules = null, ignoredRuleIds = []) {
  const res = sanitizeFacts(rawText, customRules, ignoredRuleIds);
  return {
    original: res.originalText,
    sanitized: res.sanitizedText,
    replacementsCount: res.rulesApplied.length,
    rulesApplied: res.rulesApplied,
    alerts: res.alerts,
    wasModified: res.wasModified
  };
}

function scanTermRules(rawText, rules, { isUniversal = false } = {}) {
  const text = String(rawText || "");
  if (!text.trim()) return [];
  const hits = [];
  for (const rule of rules) {
    const terms = rule.pattern_terms || rule.patternTerms || [];
    const guidance = (isUniversal && (rule.universal_guidance || rule.universalGuidance))
      ? (rule.universal_guidance || rule.universalGuidance)
      : rule.guidance;
    for (const term of terms) {
      if (replaceTermGlobalBoundary(text, term, "").replaced) {
        hits.push({ id: rule.id, term, guidance });
        break;
      }
    }
  }
  return hits;
}

/**
 * Detecta alertas blandas (absolutos, diagnósticos informales, etiquetas penales) sin alterar el relato.
 */
export function detectRedFlags(rawText, customRedFlags = null, { isUniversal = false } = {}) {
  return scanTermRules(rawText, resolveSsotList(customRedFlags, "redFlagTerms").map(normalizeTermRule), { isUniversal });
}

/**
 * Detecta riesgo físico grave, violencia sexual o amenazas para triaje de emergencia (Arbitraje 26).
 * Soporta filtrado por ámbito (`"laboral"` adulto vs. `"escolar"` menor) y devuelve todas las alertas activas.
 */
export function detectEmergencyTriage(rawText, { selectedMarkers = [], ambito = null, customRules = null, isUniversal = false } = {}) {
  const allRules = resolveSsotList(customRules, "emergencyTriageTerms").map(normalizeTermRule);
  const scopedRules = ambito
    ? allRules.filter((r) => !Array.isArray(r.scopes) || r.scopes.length === 0 || r.scopes.includes("all") || r.scopes.includes(ambito))
    : allRules;
  const hits = scanTermRules(rawText, scopedRules, { isUniversal });
  if (Array.isArray(selectedMarkers) && selectedMarkers.includes("LIPT_42") && !hits.some((h) => h.id === "EM_PHYSICAL_VIOLENCE")) {
    hits.push({
      id: "EM_LIPT42_PHYSICAL",
      term: "LIPT-42",
      guidance: t("em")
    });
  }
  return hits;
}

function parseIsoCalendarUtcMs(fechaStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fechaStr || "").trim());
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.getTime();
}

export function isValidNonFutureIsoDate(fechaStr = "", now = new Date()) {
  const targetMs = parseIsoCalendarUtcMs(fechaStr);
  if (targetMs === null) return false;
  const todayMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return targetMs <= todayMs;
}

/**
 * Valida fechas futuras inválidas y alerta cercanía al plazo perentorio de prescripción configurado por jurisdicción.
 */
export function evaluatePrescriptionAlert({ fechaStr = "", isLabor = true, now = new Date(), warnDays = null } = {}) {
  const targetMs = parseIsoCalendarUtcMs(fechaStr);
  if (targetMs === null) return null;
  const todayMs = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((todayMs - targetMs) / 86_400_000);
  if (diffDays < 0) {
    return { type: "future_error", daysElapsed: diffDays, message: t("dateFutureErr") || t("df") };
  }
  const threshold = Number.isFinite(warnDays) && warnDays > 0
    ? warnDays
    : (Number(getActiveLangMeta()?.prescriptionWarnDays) || 45);
  if (isLabor && diffDays >= threshold) {
    const fmt = t("datePrescriptionWarnFmt") || t("rx");
    return {
      type: "prescription_warn",
      daysElapsed: diffDays,
      warnDays: threshold,
      message: fmt.replace("{d}", String(diffDays))
    };
  }
  return null;
}
