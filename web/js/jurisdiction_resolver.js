// web/js/jurisdiction_resolver.js
// Puro resolvedor ortogonal Idioma x Jurisdiccion (Overlays SSOT, ProfileCapabilities y Guia Especialista, C=0 bits)

import { t, getActiveLangMeta } from "./i18n.js";
import { DEV_GUIDE_TEXT, DEV_UNIV_GATES, DEV_UNIV_TITLES } from "./dev_fallbacks.js";

function baseLangKey(langCode) {
  const s = String(langCode || "es").toLowerCase();
  if (s.startsWith("en")) return "en";
  if (s.startsWith("fr")) return "fr";
  if (s.startsWith("he")) return "he";
  return "es";
}

function splitRoute(raw) {
  const [s = "", a = "", v = "", f = ""] = String(raw || "").split("|");
  return { s, a, v, f };
}

function decodeGuidePack(raw) {
  if (!raw || !Array.isArray(raw.l)) return null;
  const [lblSearch, lblAvoid, lblVerify, lblFree, lblQuestions, lblPack, pack] = raw.l;
  const [uPriv, uPub, uSch] = (raw.u || []).map(splitRoute);
  const [nPriv, nPub, nSch] = (raw.n || []).map(splitRoute);
  const tArr = raw.t || [];
  return {
    labels: { lblSearch, lblAvoid, lblVerify, lblFree, lblQuestions, lblPack, pack },
    questions: raw.q || [],
    univRoutes: { laboral_priv: uPriv, laboral_pub: uPub, escolar: uSch },
    nativeRoutes: { laboral_priv: nPriv, laboral_pub: nPub, escolar: nSch },
    titles: { l: tArr[0] || "", s: tArr[1] || "", bt: tArr[2] || "", sl: tArr[3] || "", sc: tArr[4] || "" },
    subGates: (raw.g || []).map((row) => ({
      id: row[0],
      label: row[1],
      primary_statute: row[2],
      oversight_basis: row[3],
      insurance_policy_type: "",
      clause_text: row[4],
      legal_citations: row[5] || []
    }))
  };
}

function getAvailableOverlays(data) {
  const overlays = Array.isArray(data?.overlays) ? data.overlays : null;
  if (overlays && overlays.length > 0) return overlays;
  const meta = data?.lang || getActiveLangMeta() || {};
  return [
    {
      id: "UNIVERSAL",
      status: "universal_ready",
      page_size: "A4",
      currency: "NONE",
      locale: meta.locale || "es_MX",
      is_universal: true
    },
    {
      id: meta.jurisdiction_id || "MX",
      status: meta.status || "human",
      page_size: meta.page_size || "letter",
      currency: meta.currency || "MXN",
      locale: meta.locale || "es_MX",
      is_universal: false
    }
  ];
}

function getActiveOverlayDescriptor(data, jurisdictionId = null) {
  const overlays = getAvailableOverlays(data);
  const meta = data?.lang || getActiveLangMeta() || {};
  const wanted = String(jurisdictionId || meta.defaultJurisdiction || "UNIVERSAL").toUpperCase();
  if (wanted === "NATIVE") {
    return overlays.find((o) => !o.is_universal) || overlays[0];
  }
  return overlays.find((o) => String(o.id || "").toUpperCase() === wanted) || overlays[0];
}

export function getActiveCapabilities(profile, ambito = "laboral", jurisdictionId = "UNIVERSAL", activeSubGate = null) {
  const isSchool = ambito === "escolar" || profile?.id === "k12_school_bullying";
  const isUniversal = String(jurisdictionId || "").toUpperCase() === "UNIVERSAL";
  const subTaxMode = String(activeSubGate?.tax_mode || "").toUpperCase();
  const subTaxDisabled = subTaxMode === "NONE" || subTaxMode === "GUIDANCE_ONLY";
  const subTaxAllowed = !subTaxMode || subTaxMode === "MX_LISR_93";
  const rawCaps = profile?.caps;
  if (rawCaps && typeof rawCaps === "object") {
    return {
      tax: !isUniversal && !isSchool && !subTaxDisabled && subTaxAllowed && Boolean(rawCaps.tax),
      calc: !isSchool && rawCaps.calc !== false,
      itActa: !isSchool && rawCaps.itActa !== false,
      itChk: Boolean(rawCaps.itChk),
      liptCodes: !isSchool && rawCaps.liptCodes !== false,
      subGates: !isSchool && Boolean(rawCaps.subGates),
      rehire: !isUniversal && !isSchool && Boolean(rawCaps.rehire)
    };
  }
  return {
    tax: !isUniversal && !isSchool && !subTaxDisabled && subTaxAllowed && profile?.tax_regime === "MX_LISR_93",
    calc: !isSchool,
    itActa: !isSchool,
    itChk: Array.isArray(profile?.kit_ventanilla?.it_backup_checklist) && profile.kit_ventanilla.it_backup_checklist.length > 0,
    liptCodes: !isSchool,
    subGates: !isSchool && Array.isArray(profile?.sub_gates) && profile.sub_gates.length > 0,
    rehire: !isUniversal && !isSchool && Boolean(profile?.golden_bridge?.rehire_clause_text)
  };
}

export function buildSpecialistGuide({ langCode = "es", jurisdictionId = "UNIVERSAL", ambito = "laboral", subGateId = "", guidePack = null } = {}) {
  const isPub = String(subGateId || "").includes("pub") || String(subGateId || "").includes("federal");
  const track = ambito === "escolar" ? "escolar" : (isPub ? "laboral_pub" : "laboral_priv");
  const decoded = decodeGuidePack(guidePack || (typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.guide : null));
  if (decoded) {
    const useUniv = !jurisdictionId || String(jurisdictionId).toUpperCase() === "UNIVERSAL";
    const row = (useUniv ? decoded.univRoutes[track] : decoded.nativeRoutes[track]) || decoded.univRoutes[track];
    return {
      ...decoded.labels,
      search: row.s,
      avoid: row.a,
      verify: row.v,
      freeRoute: row.f,
      questions: decoded.questions
    };
  }
  const b = baseLangKey(langCode);
  const cfg = DEV_GUIDE_TEXT?.[b] || DEV_GUIDE_TEXT?.es;
  if (!cfg) {
    return { lblSearch: "", lblAvoid: "", lblVerify: "", lblFree: "", lblQuestions: "", lblPack: "", search: "", avoid: "", verify: "", freeRoute: "", questions: [], pack: "" };
  }
  const jKey = cfg.routes[jurisdictionId] ? jurisdictionId : "UNIVERSAL";
  const row = cfg.routes[jKey][track] || cfg.routes.UNIVERSAL[track];
  return {
    lblSearch: cfg.lblSearch,
    lblAvoid: cfg.lblAvoid,
    lblVerify: cfg.lblVerify,
    lblFree: cfg.lblFree,
    lblQuestions: cfg.lblQuestions,
    lblPack: cfg.lblPack,
    search: row.s,
    avoid: row.a,
    verify: row.v,
    freeRoute: row.f,
    questions: cfg.qBase,
    pack: cfg.pack
  };
}

function hydrateProfile(raw) {
  if (!raw || (!raw.fg && !raw.ld && !raw.kv && !raw.sg)) return raw;
  const p = { ...raw };
  if (Array.isArray(p.fg)) { p.fiduciary_gate = { primary_statute: p.fg[0] || "", insurance_policy_type: p.fg[1] || "" }; delete p.fg; }
  if (Array.isArray(p.ld)) { p.legal_drawer = { summary_label: p.ld[0] || "", citations: p.ld[1] || [] }; delete p.ld; }
  if (Array.isArray(p.kv)) {
    p.kit_ventanilla = {
      guion_45s: p.kv[0] || "", ruta_b_sepomex: p.kv[1] || "", anti_emboscada_regla: p.kv[2] || "",
      minuta_15m_plantilla: p.kv[3] || "", aviso_opsec_impresion: p.kv[4] || "",
      prebunks: p.kv[5] || [], it_backup_checklist: p.kv[6] || [],
      ...(p.kv[7] ? { acta_it_plantilla: p.kv[7] } : {})
    };
    delete p.kv;
  }
  if (Array.isArray(p.sg)) {
    p.sub_gates = p.sg.map((g) => ({
      id: g[0], label: g[1], primary_statute: g[2] || "", cc_authority: g[3] || "", clause_text: g[4] || "",
      legal_citations: g[5] || [],
      ...(g[6] ? { prescription_warn_days: g[6] } : {}),
      ...(g[7] ? { oversight_basis: g[7] } : {}),
      ...(g[8] !== null && g[8] !== undefined ? { insurance_policy_type: g[8] } : {}),
      ...(g[9] ? { bridge_sheet_text: g[9] } : {}),
      isolate_citations: g[10] !== 0,
      ...(g[11] ? { tax_mode: g[11] } : {})
    }));
    delete p.sg;
  }
  return p;
}

function stripRegionalAcronymsForUniversal(text) {
  if (typeof __BEYNORA_MX_TAX__ !== "undefined" && !__BEYNORA_MX_TAX__) return String(text || "").trim();
  return String(text || "")
    .replace(/\b(PROFEDET\s*\([^)]+\)|PROFEDET|CFCRL|SIPINNA|STPS|LFT|LISR|LGDNNA)\b/gi, "")
    .replace(/\b(MP\/SEP|SEP|Fiscal[ií]a de Menores|L[ií]nea de la Vida\s*800-911-2000)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;:])/g, "$1")
    .trim();
}

function buildUniversalProfiles(baseData, langCode) {
  const decoded = decodeGuidePack(baseData?.guide);
  const b = baseLangKey(langCode);
  const tt = decoded?.titles || DEV_UNIV_TITLES?.[b] || DEV_UNIV_TITLES?.es || { l: "", s: "", bt: "", sl: "", sc: "" };
  const subGates = decoded?.subGates || DEV_UNIV_GATES?.[b] || DEV_UNIV_GATES?.es || [];
  const nativeLabor = hydrateProfile(baseData?.profiles?.corporate_labor || {});
  const nativeSchool = hydrateProfile(baseData?.profiles?.k12_school_bullying || {});
  const univLabor = {
    ...nativeLabor,
    id: "corporate_labor",
    title: tt.l,
    tax_regime: "NONE",
    recipient_authority: tt.sl,
    cc_authority: "",
    caps: { ...(nativeLabor.caps || {}), tax: false, calc: true, itActa: true, liptCodes: true, subGates: subGates.length > 0, rehire: false },
    fiduciary_gate: { gate_type: "UNIVERSAL", primary_statute: subGates[0]?.primary_statute || tt.l, insurance_policy_type: "" },
    golden_bridge: {
      ...(nativeLabor.golden_bridge || {}),
      bridge_title: tt.bt,
      garden_leave_enabled: false,
      rehire_clause_text: "",
      bridge_sheet_text: t("bUniversalLabor"),
      tax_guidance_text: ""
    },
    sub_gates: subGates,
    legal_drawer: { summary_label: tt.l, citations: subGates[0]?.legal_citations || [] }
  };
  const schoolCitations = [t("bUniversalSchool")];
  if (Array.isArray(nativeSchool.kit_ventanilla?.prebunks) && nativeSchool.kit_ventanilla.prebunks[0]) {
    schoolCitations.push(nativeSchool.kit_ventanilla.prebunks[0]);
  }
  const univSchool = {
    ...nativeSchool,
    id: "k12_school_bullying",
    title: tt.s,
    tax_regime: "NONE",
    recipient_authority: tt.sc,
    cc_authority: "",
    caps: { tax: false, calc: false, itActa: false, itChk: Boolean(nativeSchool.caps?.itChk || nativeSchool.kit_ventanilla?.it_backup_checklist?.length), liptCodes: false, subGates: false, rehire: false },
    fiduciary_gate: { gate_type: "UNIVERSAL_SCHOOL", primary_statute: tt.s, insurance_policy_type: "" },
    golden_bridge: {
      ...(nativeSchool.golden_bridge || {}),
      bridge_title: tt.bt || t("b7"),
      bridge_sheet_text: t("bUniversalSchool"),
      tax_guidance_text: t("bUniversalSchool")
    },
    sub_gates: [],
    legal_drawer: {
      summary_label: tt.s,
      citations: schoolCitations
    }
  };
  return { corporate_labor: univLabor, k12_school_bullying: univSchool };
}

export function resolveJurisdictionView({ data, jurisdictionId = null, ambito = "laboral", subGateId = "", paperSize = null } = {}) {
  const meta = data?.lang || getActiveLangMeta() || {};
  const nativeJurisdiction = meta.jurisdiction_id || "MX";
  const overlay = getActiveOverlayDescriptor(data, jurisdictionId);
  const effectiveJ = String(overlay?.id || jurisdictionId || meta.defaultJurisdiction || "UNIVERSAL").toUpperCase();
  const isUniversal = Boolean(overlay?.is_universal ?? (effectiveJ === "UNIVERSAL"));
  const langCode = meta.code || "es";
  const profiles = isUniversal ? buildUniversalProfiles(data, langCode) : (data?.profiles || {});
  const profile = hydrateProfile(ambito === "laboral" ? (profiles.corporate_labor || {}) : (profiles.k12_school_bullying || {}));
  const subGates = Array.isArray(profile.sub_gates) ? profile.sub_gates : [];
  const activeSubGate = ambito === "laboral"
    ? (subGates.find((g) => g.id === subGateId) || subGates[0] || null)
    : null;
  const capabilities = getActiveCapabilities(profile, ambito, effectiveJ, activeSubGate);
  const isMxTax = capabilities.tax;
  const resolvedStatus = overlay?.status || (isUniversal ? "universal_ready" : (meta.status || "draft_legal_review"));
  const resolvedPaper = paperSize || overlay?.page_size || (isUniversal ? "A4" : (meta.page_size || "letter"));
  const warnDays = Number(activeSubGate?.prescription_warn_days)
    || Number(profile.prescription_warn_days)
    || (isUniversal ? 60 : Number(meta.prescriptionWarnDays))
    || 45;
  const universalEmergencyRules = isUniversal
    ? (data?.emergencyTriageTerms || []).map((r) => {
        if (Array.isArray(r)) {
          return [r[0], r[1], stripRegionalAcronymsForUniversal(r[2]) || t("em"), r[3]];
        }
        return { ...r, guidance: stripRegionalAcronymsForUniversal(r.guidance) || t("em") };
      })
    : (data?.emergencyTriageTerms || null);

  return {
    jurisdictionId: effectiveJ,
    nativeJurisdiction,
    overlay,
    isUniversal,
    isMxTax,
    capabilities,
    status: resolvedStatus,
    bannerMode: isUniversal ? "universal" : (resolvedStatus === "human" ? "none" : "draft"),
    paperSize: resolvedPaper,
    currency: overlay?.currency || (isUniversal ? "NONE" : (meta.currency || "MXN")),
    locale: overlay?.locale || meta.locale || "es_MX",
    profile,
    activeSubGate,
    prescriptionWarnDays: warnDays,
    emergencyRules: universalEmergencyRules,
    specialistGuide: buildSpecialistGuide({ langCode, jurisdictionId: effectiveJ, ambito, subGateId: activeSubGate?.id || subGateId, guidePack: data?.guide })
  };
}
