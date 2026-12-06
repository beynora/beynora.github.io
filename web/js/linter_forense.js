import { t, getActiveLangMeta } from "./i18n.js";

// web/js/linter_forense.js
// Sovereign Forensic Lexicon Sanitizer Mirror in JavaScript (GOLD-467 & Ley IV Landry 2022)
// Lee reglas desde window.__BEYNORA_DATA__.forensicRules (SSOT compilado por Rust) o parámetro inyectado.

const FALLBACK_FORENSIC_RULES = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? [] : [
  {
    id: "RULE_INSULT_SUPERVISOR",
    lang: "es",
    pattern_terms: [
      "es un incompetente",
      "es un desgraciado",
      "es un psicópata",
      "es un psicopata",
      "es un corrupto",
      "es un maldito",
      "es una maldita",
      "es una idiota",
      "es un imbécil",
      "es un imbecil",
      "es un idiota",
      "incompetente",
      "corrupto",
      "imbécil",
      "imbecil",
      "idiota",
      "psicopata",
      "psicópata",
      "maldito",
      "de mierda"
    ],
    replacement: "incurre en conducta asimétrica desprovista de justificación funcional y violatoria de la normativa interna",
    statutory_basis: "Protección contra excepciones de difamación o injuria procesal (Anti-DARVO)."
  },
  {
    id: "RULE_VERBAL_AGGRESSION",
    lang: "es",
    pattern_terms: ["me grita", "me insulta", "me humilla", "se burla de mi", "se burla de mí"],
    replacement: "emitió descalificaciones verbales directas sin sustento técnico u operativo en presencia del equipo",
    statutory_basis: "Acreditación de hostigamiento sistemático según LIPT-5D y NOM-035."
  },
  {
    id: "RULE_PRISON_THREAT",
    lang: "es",
    pattern_terms: [
      "los voy a meter a la carcel",
      "los voy a meter a la cárcel",
      "se van a refundir",
      "los voy a demandar"
    ],
    replacement: "se formaliza la reserva expresa de acciones fiduciarias e indemnizatorias en la vía legal correspondiente",
    statutory_basis: "Preservación del tono pericial y reserva formal de salida pacífica en 72h."
  },
  {
    id: "RULE_SCHOOL_NEGLIGENCE",
    lang: "es",
    pattern_terms: [
      "la escuela protege a los golpeadores",
      "a los maestros les vale",
      "encubre a chamacos delincuentes",
      "chamacos delincuentes"
    ],
    replacement: "la autoridad escolar incurre en omisión de los protocolos de deber de cuidado y custodia (culpa in vigilando)",
    statutory_basis: "Art. 1924 Código Civil Federal e infracción a lineamientos de convivencia escolar SEP."
  },
  {
    id: "RULE_ENVY_RETALIATION",
    lang: "es",
    pattern_terms: ["me quieren correr por envidia", "me corren por envidia", "me tienen envidia"],
    replacement: "se presenta una alteración asimétrica y unilateral de condiciones laborales y exclusión de canales",
    statutory_basis: "Inversión de la carga bajo presunción de represalia laboral (SOX 301 / LFT Art. 51)."
  },
  {
    id: "RULE_COLLECTIVE_DEMONIZATION",
    lang: "es",
    pattern_terms: [
      "todos son iguales",
      "es una conspiracion para destruirme",
      "es una conspiración para destruirme",
      "todos en esta empresa son corruptos",
      "todos en la escuela son complices",
      "todos en la escuela son cómplices"
    ],
    replacement: "se documentan actos específicos atribuibles a personas identificadas con fecha y canal verificables",
    statutory_basis: "Separación fáctica individualizada y veto a culpa colectiva."
  }
];

const FALLBACK_RED_FLAG_TERMS = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? [] : [
  {
    id: "RF_ABSOLUTE",
    pattern_terms: ["siempre", "nunca", "jamás", "jamas", "todo el tiempo"],
    guidance: "Evita absolutos ('siempre/nunca'): indica cuántas veces y en qué fechas ocurrió."
  },
  {
    id: "RF_DIAGNOSIS",
    pattern_terms: ["narcisista", "tóxico", "toxico", "bipolar", "loco", "enfermo mental"],
    guidance: "No uses etiquetas clínicas ni insultos: describe qué hizo o dijo exactamente."
  },
  {
    id: "RF_LEGAL_LABEL",
    pattern_terms: ["delito", "fraude", "robo", "extorsión", "extorsion"],
    guidance: "Evita calificar delitos penales: narra el hecho concreto y deja la tipificación al juzgador."
  }
];

const FALLBACK_EMERGENCY_TRIAGE = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? [] : [
  {
    id: "EM_PHYSICAL_VIOLENCE",
    scopes: ["all"],
    pattern_terms: ["golpeó", "golpeo", "golpiza", "fractura", "lesión física", "lesion fisica", "sangre", "arma", "cuchillo", "navaja"],
    guidance: "Riesgo físico detectado: acude de inmediato a emergencias (911) o atención médica y solicita parte de lesiones."
  },
  {
    id: "EM_SEXUAL_ABUSE",
    scopes: ["laboral"],
    pattern_terms: ["abuso sexual", "acoso sexual", "tocamientos", "violación", "violacion", "agresión sexual", "agresion sexual"],
    guidance: "Posible violencia sexual: denuncia ante Ministerio Público / Fiscalía (911) y solicita apoyo (Línea de la Vida 800-911-2000)."
  },
  {
    id: "EM_CHILD_ABUSE",
    scopes: ["escolar"],
    pattern_terms: ["abuso sexual", "acoso sexual", "tocamientos", "violación", "violacion", "agresión sexual", "agresion sexual"],
    guidance: "Posible violencia contra menor: llama al 911 / Fiscalía de Menores, solicita atención médica y avisa a SEP / SIPINNA."
  },
  {
    id: "EM_SEVERE_THREAT",
    scopes: ["all"],
    pattern_terms: ["amenaza de muerte", "me va a matar", "te voy a matar", "secuestro", "extorsión armada"],
    guidance: "Amenaza grave detectada: prioriza tu integridad física al 911 / Fiscalía y asesórate gratis en PROFEDET (800-911-7877)."
  }
];

function resolveSsotList(customList, dataKey, fallback) {
  if (Array.isArray(customList) && customList.length > 0) return customList;
  const compiled = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.[dataKey] : null;
  if (Array.isArray(compiled) && compiled.length > 0) return compiled;
  return fallback;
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
  const rules = resolveSsotList(customRules, "forensicRules", FALLBACK_FORENSIC_RULES).map(normalizeForensicRule);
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

function scanTermRules(rawText, rules) {
  const text = String(rawText || "");
  if (!text.trim()) return [];
  const hits = [];
  for (const rule of rules) {
    const terms = rule.pattern_terms || rule.patternTerms || [];
    for (const term of terms) {
      if (replaceTermGlobalBoundary(text, term, "").replaced) {
        hits.push({ id: rule.id, term, guidance: rule.guidance });
        break;
      }
    }
  }
  return hits;
}

/**
 * Detecta alertas blandas (absolutos, diagnósticos informales, etiquetas penales) sin alterar el relato.
 */
export function detectRedFlags(rawText, customRedFlags = null) {
  return scanTermRules(rawText, resolveSsotList(customRedFlags, "redFlagTerms", FALLBACK_RED_FLAG_TERMS).map(normalizeTermRule));
}

/**
 * Detecta riesgo físico grave, violencia sexual o amenazas para triaje de emergencia (Arbitraje 26).
 * Soporta filtrado por ámbito (`"laboral"` adulto vs. `"escolar"` menor) y devuelve todas las alertas activas.
 */
export function detectEmergencyTriage(rawText, { selectedMarkers = [], ambito = null, customRules = null } = {}) {
  const allRules = resolveSsotList(customRules, "emergencyTriageTerms", FALLBACK_EMERGENCY_TRIAGE).map(normalizeTermRule);
  const scopedRules = ambito
    ? allRules.filter((r) => !Array.isArray(r.scopes) || r.scopes.length === 0 || r.scopes.includes("all") || r.scopes.includes(ambito))
    : allRules;
  const hits = scanTermRules(rawText, scopedRules);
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
