// web/js/domain_labels.js — Formateadores puros de dominio, seguridad y utilidades compartidas (LCOM4=1)

import { t } from "./i18n.js";

export function escHtml(str = "") {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function formatFileSizeShort(bytes = 0) {
  const n = Number(bytes) || 0;
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${n} B`;
}

export function translateScopeEnum(scope) {
  return String(scope || "").toLowerCase() === "escolar" ? t("scopeEscolar") : t("scopeLaboral");
}

export function translateClassification(code) {
  const raw = String(code || "").trim();
  const norm = raw.toLowerCase();
  if (!raw) return "—";
  if (norm === "systematiclipt5daccredited") return t("clsSystematic");
  if (norm === "isolatedincident" || norm === "isolated") return t("clsIsolated");
  if (norm === "insufficient" || norm === "incomplete") return t("clsInsufficient");
  return raw;
}

export function translateSchemaName(schema) {
  const raw = String(schema || "").trim().toLowerCase();
  if (!raw || raw === "v2") return t("schemaV2Human");
  if (raw === "v3") return t("schemaV3Human");
  if (raw.includes("beynora.receipt")) return t("schemaReceiptHuman");
  return String(schema);
}

export function translateSubGate(subGateId, profiles = null) {
  const id = String(subGateId || "").trim();
  if (!id) return "—";
  const allProfiles = profiles || globalThis.__BEYNORA_DATA__?.profiles || {};
  for (const prof of Object.values(allProfiles)) {
    const found = (prof?.sub_gates || []).find((g) => g.id === id);
    if (found?.label) return found.label;
  }
  const map = {
    corporate_sox: t("sgCorporate"),
    pyme_stps: t("sgPyme"),
    public_oic: t("sgPublic"),
    univ_corp: "Empresa / Corporativo",
    univ_smb: "PyME / Negocio Local",
    univ_pub: "Sector Público"
  };
  return map[id] || id.replace(/_/g, " ");
}

export function translateLiptMarkers(markers = [], scope = "laboral", profiles = null) {
  const list = Array.isArray(markers) ? markers : [];
  if (!list.length) return "—";
  const allProfiles = profiles || globalThis.__BEYNORA_DATA__?.profiles || {};
  const profKey = String(scope || "").toLowerCase() === "escolar" ? "k12_school_bullying" : "corporate_labor";
  const prof = allProfiles[profKey] || allProfiles.corporate_labor || {};
  const qList = Array.isArray(prof.lipt_questions) ? prof.lipt_questions : [];
  const catList = Array.isArray(prof.lipt_catalog) ? prof.lipt_catalog : [];

  const lookupLabel = (code) => {
    const shortCode = code.replace(/^LIPT_/, "");
    for (const q of qList) {
      if (typeof q === "string") {
        const parts = q.split("|");
        if (parts[1] === code || parts[1] === shortCode) return parts[3] || parts[4] || "";
      }
      if (q && typeof q === "object" && q.marker === code && q.label) return q.label;
    }
    for (const c of catList) {
      if (typeof c === "string") {
        const [, rawM, ...rest] = c.split("|");
        const norm = rawM?.startsWith("LIPT_") ? rawM : `LIPT_${rawM}`;
        if (norm === code) return rest.join("|");
      } else if (c && typeof c === "object" && c.marker === code && c.label) {
        return c.label;
      }
    }
    return "";
  };

  return list
    .map((m) => {
      const code = String(m || "").trim();
      const human = lookupLabel(code);
      return human ? `${code.replace("_", "-")} (${human})` : code.replace("_", "-");
    })
    .join(", ");
}

export function translateRuleId(ruleId, category = "") {
  const raw = String(ruleId || "").trim();
  const cat = String(category || "").trim();
  if (!raw) return cat || "Ajuste preventivo";
  const norm = raw.toUpperCase();
  if (norm.includes("INSULT") || norm.includes("AD_HOMINEM") || cat === "ad_hominem") {
    return t("ruleInsultHuman");
  }
  if (norm.includes("DEFAM") || cat === "unverified_crime") {
    return t("ruleDefamHuman");
  }
  if (norm.includes("SELF_INCRIM") || cat === "self_incrimination") {
    return t("ruleSelfIncrimHuman");
  }
  return cat ? cat.replace(/_/g, " ") : raw.replace(/^RULE_/i, "").replace(/_/g, " ").toLowerCase();
}
