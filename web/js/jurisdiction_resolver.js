// web/js/jurisdiction_resolver.js
// Puro resolvedor ortogonal Idioma x Jurisdiccion (Bundle Universal + Delta Overlay) y Guia Abogado Especialista (C=0 bits)

import { t, getActiveLangMeta } from "./i18n.js";

const GUIDE_TEXT = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? null : {
  es: {
    lblSearch: "Busca:",
    lblAvoid: "Evita:",
    lblVerify: "Verifica licencia:",
    lblFree: "Rutas gratuitas oficiales:",
    lblQuestions: "5 preguntas filtro (3 min):",
    lblPack: "Entrega en cita:",
    pack: "Hoja impresa + recibo JSON SHA-256 + archivos sellados.",
    qBase: [
      "¿Representas solo a trabajadores o familias sin conflicto con la institución?",
      "Según la fecha del hecho, ¿cuál es el plazo legal más corto en esta ciudad?",
      "¿Qué normas locales conviene agregar o quitar antes de entregar el escrito?",
      "¿Alguna cláusula requiere espera obligatoria o aviso previo aquí?",
      "¿Cuáles son tus honorarios por escrito antes de actuar?"
    ],
    routes: {
      UNIVERSAL: {
        laboral_priv: { s: "Abogado laboralista defensor de trabajadores / despido y acoso", a: "Abogado generalista o de empresas", v: "Colegio de Abogados oficial de tu ciudad", f: "Inspectoría del Trabajo, Procuraduría laboral gratuita o sindicato" },
        laboral_pub: { s: "Abogado en función pública / derecho administrativo laboral", a: "Abogado civil generalista", v: "Colegio de Abogados oficial de tu ciudad", f: "Defensoría del Pueblo, Contraloría o Órgano de Ética pública" },
        escolar: { s: "Abogado en derecho educativo y responsabilidad civil escolar", a: "Abogado penal o generalista sin experiencia escolar", v: "Colegio de Abogados oficial de tu ciudad", f: "Autoridad educativa regional, Defensoría de la Niñez o asistencia legal gratuita" }
      },
      MX: {
        laboral_priv: { s: "Abogado laboralista (defensa del trabajador / CFCRL y Tribunales Laborales)", a: "Gestores informales o abogados de empresa", v: "Registro Nacional de Profesionistas (SEP)", f: "PROFEDET gratuita y Centro de Conciliación Laboral (CFCRL)" },
        laboral_pub: { s: "Abogado burocrático / administrativo (TFCA / OIC / Amparo)", a: "Abogado mercantil o laboral privado puro", v: "Registro Nacional de Profesionistas (SEP)", f: "Procuraduría de los Trabajadores al Servicio del Estado / SFP OIC" },
        escolar: { s: "Abogado en responsabilidad civil escolar (Art. 1924 CC) y amparo educativo", a: "Abogado sin litigio civil o educativo", v: "Registro Nacional de Profesionistas (SEP)", f: "Autoridad Educativa (SEP), SIPINNA o Comisión de Derechos Humanos" }
      }
    }
  },
  en: {
    lblSearch: "Search:",
    lblAvoid: "Avoid:",
    lblVerify: "Verify bar license:",
    lblFree: "Free official routes:",
    lblQuestions: "5 filter questions (3 min):",
    lblPack: "Bring to consult:",
    pack: "Printed notice + JSON SHA-256 receipt + hashed evidence.",
    qBase: [
      "Do you represent employees/families only, with no defense conflict?",
      "From my event date, what is the shortest local filing deadline?",
      "Which local statutes should be added or removed before delivery?",
      "Does any settlement clause need mandatory waiting days here (e.g. OWBPA)?",
      "Will you put fee terms or contingency rates in writing upfront?"
    ],
    routes: {
      UNIVERSAL: {
        laboral_priv: { s: "Plaintiff-side employment attorney (retaliation & workplace rights)", a: "General practitioner or corporate defense firm", v: "Official local Law Society or State Bar directory", f: "Official labor inspectorate, Legal Aid clinic, or union rep" },
        laboral_pub: { s: "Public-sector employment & civil service whistleblower counsel", a: "General civil or private-only counsel", v: "Official State Bar or Law Society registry", f: "Public Ombudsman, Inspector General, or Legal Aid" },
        escolar: { s: "Education & student civil-rights / school injury attorney", a: "Generalist with no K-12 school litigation focus", v: "Official State Bar or Law Society registry", f: "Regional education office, child helpline, or Legal Aid" }
      },
      US: {
        laboral_priv: { s: "Plaintiff-side employment lawyer (retaliation, Title VII, SOX, NLRA)", a: "Employer defense firm or general practice", v: "Your State Bar official attorney lookup", f: "EEOC (180/300d), state FEPA, NLRB, OSHA, or local Legal Aid" },
        laboral_pub: { s: "Federal EEO / MSPB / OSC whistleblower plaintiff counsel", a: "Private-sector-only HR lawyer", v: "Your State Bar official attorney lookup", f: "Agency EEO Counselor (strict 45-day deadline) & U.S. OSC" },
        escolar: { s: "Education law & Title IX / Section 504 / school tort attorney", a: "Family divorce or general civil lawyer", v: "Your State Bar official attorney lookup", f: "District Civil Rights office, U.S. OCR, Childhelp (1-800-422-4453)" }
      }
    }
  },
  fr: {
    lblSearch: "Rechercher :",
    lblAvoid: "Éviter :",
    lblVerify: "Vérifier l'inscription :",
    lblFree: "Voies gratuites officielles :",
    lblQuestions: "5 questions filtres (3 min) :",
    lblPack: "À apporter :",
    pack: "Acte imprimé + reçu JSON SHA-256 + fichiers scellés.",
    qBase: [
      "Défendez-vous exclusivement des salariés ou familles sans conflit d'intérêts ?",
      "À partir de la date des faits, quel est le délai de recours le plus court ?",
      "Quels articles locaux ajouter ou retirer avant l'envoi ?",
      "Une sortie amiable exige-t-elle un délai légal (rupture conventionnelle / rétractation) ?",
      "Fournissez-vous une convention d'honoraires écrite dès le départ ?"
    ],
    routes: {
      UNIVERSAL: {
        laboral_priv: { s: "Avocat en droit du travail — défense des salariés", a: "Avocat généraliste ou conseil employeur", v: "Annuaire officiel du Barreau ou Conseil de l'Ordre", f: "Inspection du travail, syndicat ou permanence juridique gratuite" },
        laboral_pub: { s: "Avocat en droit de la fonction publique et droit administratif", a: "Avocat uniquement privé ou civiliste", v: "Annuaire officiel du Barreau", f: "Médiateur public, Défenseur des droits ou aide juridictionnelle" },
        escolar: { s: "Avocat en droit de l'éducation et réparation du préjudice scolaire", a: "Généraliste sans pratique scolaire", v: "Annuaire officiel du Barreau", f: "Inspection académique, 3018 / 119 ou Point-Justice gratuit" }
      },
      FR: {
        laboral_priv: { s: "Avocat en droit social (défense des salariés / CPH / harcèlement)", a: "Avocat généraliste ou côté employeur", v: "Annuaire officiel CNB (Conseil National des Barreaux)", f: "Inspection du travail (DREETS), défenseur syndical ou aide juridictionnelle" },
        laboral_pub: { s: "Avocat en droit public / fonction publique (TA — délai 2 mois)", a: "Praticien exclusif du Code du travail privé", v: "Annuaire officiel CNB (spécialité droit public)", f: "Référent alerte CGFP, Défenseur des droits ou aide juridictionnelle" },
        escolar: { s: "Avocat droit administratif (Art. L911-4 C. éduc.) / préjudice scolaire", a: "Avocat non rompu à la responsabilité de l'État", v: "Annuaire officiel CNB", f: "Référent pHARe / DSDEN, Rectorat, 3018, 119 ou Point-Justice" }
      }
    }
  },
  he: {
    lblSearch: "חיפוש:",
    lblAvoid: "להימנע:",
    lblVerify: "בדיקת רישיון:",
    lblFree: "סיוע חינמי רשמי:",
    lblQuestions: "5 שאלות סינון בשיחה:",
    lblPack: "להביא לפגישה:",
    pack: "דף מודפס, קובץ JSON חתום וראיות.",
    qBase: [
      "האם המשרד מייצג עובדים או הורים בלבד ללא ניגוד עניינים?",
      "מהו מועד ההתיישנות הקצר ביותר ממועד האירוע שלי?",
      "אילו סעיפי חוק כדאי להוסיף או להוריד לפני מסירה?",
      "האם נדרשת התראה מוקדמת או שימוע חוקי לפני עזיבה?",
      "האם יינתן הסכם שכר טרחה כתוב מראש?"
    ],
    routes: {
      UNIVERSAL: {
        laboral_priv: { s: "עורך דין דיני עבודה לייצוג עובדים", a: "עורך דין כללי או מייצג מעסיקים", v: "מאגר עורכי הדין הרשמי של לשכת עוה\"ד", f: "הסיוע המשפטי הציבורי, נציבות עבודה או ארגון עובדים" },
        laboral_pub: { s: "עורך דין משפט מנהלי ושירות ציבורי", a: "עורך דין אזרחי כללי", v: "מאגר לשכת עורכי הדין הרשמי", f: "נציב תלונות הציבור או הסיוע המשפטי" },
        escolar: { s: "עורך דין דיני חינוך ונזיקין במוסדות לימוד", a: "עורך דין כללי ללא ניסיון במוסדות חינוך", v: "מאגר לשכת עורכי הדין הרשמי", f: "פיקוח משרד החינוך, מוקד סיוע לנוער או סיוע משפטי" }
      },
      IL: {
        laboral_priv: { s: "עו\"ד דיני עבודה — ייצוג עובדים, התעמרות והטרדה", a: "עו\"ד כללי או מייצג מעסיקים בלבד", v: "ספר עורכי הדין של לשכת עוה\"ד בישראל", f: "הסיוע המשפטי, קו לעובד, שי\"ל או מרכז 1202/1203" },
        laboral_pub: { s: "עו\"ד משפט מנהלי וחשיפת שחיתויות (חוק הגנה על עובדים)", a: "עו\"ד חוזים כללי ללא ניסיון בנציבות", v: "ספר עורכי הדין של לשכת עוה\"ד בישראל", f: "נציבות תלונות הציבור במשרד מבקר המדינה או הסיוע המשפטי" },
        escolar: { s: "עו\"ד נזיקין ודיני חינוך (חוזר מנכ\"ל ומוגנות)", a: "עו\"ד ללא ניסיון בתביעות נזיקין ומוסדות", v: "ספר עורכי הדין של לשכת עוה\"ד בישראל", f: "פיקוח מחוז משרד החינוך, רווחה (118) ומוקד 105 ברשת" }
      }
    }
  }
};

const DEV_UNIV_GATES = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? null : {
  es: [
    { id: "univ_corp", label: "Empresa / Corporativo", primary_statute: "Invariantes Probatorios Universales", oversight_basis: "Dirección / Cumplimiento / Auditoría", insurance_policy_type: "", clause_text: "Preservación de evidencias, investigación imparcial y cese de represalias.", legal_citations: ["Fijación cronológica de hechos y acuse físico.", "Deber de preservación documental y no represalia.", "Verifique los plazos legales locales con un especialista."] },
    { id: "univ_smb", label: "PyME / Negocio Local", primary_statute: "Registro Probatorio Objetivo", oversight_basis: "Dirección / Representación Legal", insurance_policy_type: "", clause_text: "Constancia fehaciente de hechos y solicitud de solución pacífica.", legal_citations: ["Cronología verificable y resguardo de pruebas.", "Tono factual sin calificaciones penales ni difamatorias.", "Verifique los plazos legales locales con un especialista."] },
    { id: "univ_pub", label: "Sector Público", primary_statute: "Integridad y Control Administrativo", oversight_basis: "Órgano Interno / Defensoría / Control Público", insurance_policy_type: "", clause_text: "Escrito con fecha cierta ante instancia administrativa competente.", legal_citations: ["Registro escrito con sello oficial de recepción.", "Protección contra represalias y conservación de expediente.", "Verifique los plazos administrativos locales (suelen ser breves)."] }
  ],
  en: [
    { id: "univ_corp", label: "Enterprise / Corp", primary_statute: "Universal Evidentiary Record", oversight_basis: "Management / HR / Internal Compliance", insurance_policy_type: "", clause_text: "Evidence preservation hold, impartial inquiry and anti-retaliation notice.", legal_citations: ["Contemporaneous dated record and signed receipt.", "Duty to preserve relevant logs and prevent retaliation.", "Confirm local statutory deadlines with a specialist attorney."] },
    { id: "univ_smb", label: "Private / SMB", primary_statute: "Contemporaneous Written Notice", oversight_basis: "Management / Legal Representative", insurance_policy_type: "", clause_text: "Factual preservation record requesting prompt written resolution.", legal_citations: ["Verifiable chronology and chain-of-custody hash.", "Objective non-defamatory tone admissible across jurisdictions.", "Confirm local statutory deadlines with a specialist attorney."] },
    { id: "univ_pub", label: "Public Sector", primary_statute: "Public Administration Notice", oversight_basis: "Internal Oversight / Inspector / Ombudsman", insurance_policy_type: "", clause_text: "Dated written submission for administrative oversight and protection.", legal_citations: ["Official stamped filing establishing actual notice.", "Preservation of administrative record without retaliation.", "Confirm short administrative appeal limits in your jurisdiction."] }
  ],
  fr: [
    { id: "univ_corp", label: "Entreprise / Groupe", primary_statute: "Constat Factuel Universel", oversight_basis: "Direction / RH / Conformité interne", insurance_policy_type: "", clause_text: "Conservation des preuves, examen impartial et prévention des représailles.", legal_citations: ["Chronologie datée et récépissé de dépôt.", "Devoir de conservation des preuves numériques.", "Vérifiez les délais légaux de votre pays avec un avocat."] },
    { id: "univ_smb", label: "PME / Local", primary_statute: "Écrit Probatoire Objectif", oversight_basis: "Direction / Représentant légal", insurance_policy_type: "", clause_text: "Mise en évidence factuelle et demande de mesure de protection écrite.", legal_citations: ["Faits vérifiables sans qualification diffamatoire.", "Préservation sous empreinte SHA-256 et horodatage.", "Vérifiez les délais légaux de votre pays avec un avocat."] },
    { id: "univ_pub", label: "Secteur Public", primary_statute: "Signalement Administratif", oversight_basis: "Contrôle interne / Médiateur / Référent", insurance_policy_type: "", clause_text: "Dépôt écrit daté aux fins de protection et d'enquête administrative.", legal_citations: ["Date certaine et accusé de réception administratif.", "Garantie contre toute mesure défavorable après signalement.", "Vérifiez les délais administratifs (souvent courts)."] }
  ],
  he: [
    { id: "univ_corp", label: "חברה / תאגיד", primary_statute: "תיעוד ראייתי אוניברסלי", oversight_basis: "הנהלה / משאבי אנוש / ציות", insurance_policy_type: "", clause_text: "שמירת ראיות, בירור ענייני והגנה מפני התנכלות.", legal_citations: ["תיעוד כרונולוגי בזמן אמת ואישור מסירה.", "חובת שימור תכתובות ויומני מערכת.", "יש לאמת מועדי התיישנות מקומיים עם עו\"ד מומחה."] },
    { id: "univ_smb", label: "עסק פרטי", primary_statute: "מסמך עובדתי אובייקטיבי", oversight_basis: "הנהלה / נציג משפטי", insurance_policy_type: "", clause_text: "תיעוד מדויק ובקשה בכתב לצעדי מניעה.", legal_citations: ["עובדות מאומתות ללא לשון הרע או תוויות.", "חתימת SHA-256 מקומית לתיעוד שלמות הקבצים.", "יש לאמת מועדים מקומיים עם עו\"ד מומחה."] },
    { id: "univ_pub", label: "מגזר ציבורי", primary_statute: "פנייה מנהלית רשמית", oversight_basis: "ביקורת פנים / נציב תלונות", insurance_policy_type: "", clause_text: "מסירה בכתב עם תאריך ודאי להגנה ובירור.", legal_citations: ["אישור מסירה רשמי והימנעות מנקמנות.", "שמירת הרשומות והמסמכים לבדיקה מוסדית.", "יש לבדוק מועדי הגשה קצרים בדין המקומי."] }
  ]
};

const DEV_UNIV_TITLES = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? null : {
  es: { l: "Trabajo (Invariantes Universales)", s: "Escuela (Deber de Custodia)", bt: "SOLICITUD DE PRESERVACIÓN Y PROTECCIÓN:", sl: "Dirección / Cumplimiento", sc: "Supervisión Escolar" },
  en: { l: "Workplace (Universal Record)", s: "School (Duty of Care)", bt: "EVIDENCE PRESERVATION & PROTECTIVE NOTICE:", sl: "Management / HR / Compliance", sc: "School Leadership" },
  fr: { l: "Travail (Constat Universel)", s: "Établissement Scolaire (Protection)", bt: "CONSERVATION DES PREUVES ET PROTECTION :", sl: "Direction / RH / Conformité", sc: "Direction d'établissement" },
  he: { l: "עבודה (תיעוד אוניברסלי)", s: "חינוך (חובת השגחה)", bt: "שימור ראיות והגנה פורמלית:", sl: "הנהלה / משאבי אנוש", sc: "הנהלת המוסד" }
};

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
  const cfg = GUIDE_TEXT?.[b] || GUIDE_TEXT?.es;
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
      isolate_citations: g[10] !== 0
    }));
    delete p.sg;
  }
  return p;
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
    title: tt.l,
    tax_regime: "NONE",
    recipient_authority: tt.sl,
    cc_authority: "",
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
  const univSchool = {
    ...nativeSchool,
    title: tt.s,
    tax_regime: "NONE",
    recipient_authority: tt.sc,
    cc_authority: "",
    fiduciary_gate: { gate_type: "UNIVERSAL_SCHOOL", primary_statute: tt.s, insurance_policy_type: "" },
    golden_bridge: {
      ...(nativeSchool.golden_bridge || {}),
      bridge_title: t("b7"),
      bridge_sheet_text: t("bUniversalSchool"),
      tax_guidance_text: t("bUniversalSchool")
    },
    legal_drawer: {
      summary_label: tt.s,
      citations: subGates[0]?.legal_citations || []
    }
  };
  return { corporate_labor: univLabor, k12_school_bullying: univSchool };
}

export function resolveJurisdictionView({ data, jurisdictionId = null, ambito = "laboral", subGateId = "", paperSize = null } = {}) {
  const meta = data?.lang || getActiveLangMeta() || {};
  const nativeJurisdiction = meta.jurisdiction_id || "MX";
  const effectiveJ = String(jurisdictionId || meta.defaultJurisdiction || "UNIVERSAL").toUpperCase();
  const isUniversal = effectiveJ === "UNIVERSAL";
  const langCode = meta.code || "es";
  const profiles = isUniversal ? buildUniversalProfiles(data, langCode) : (data?.profiles || {});
  const profile = hydrateProfile(ambito === "laboral" ? (profiles.corporate_labor || {}) : (profiles.k12_school_bullying || {}));
  const subGates = Array.isArray(profile.sub_gates) ? profile.sub_gates : [];
  const activeSubGate = ambito === "laboral"
    ? (subGates.find((g) => g.id === subGateId) || subGates[0] || null)
    : null;
  const isMxTax = !isUniversal && ambito === "laboral" && profile.tax_regime === "MX_LISR_93";
  const resolvedStatus = isUniversal ? "universal_ready" : (meta.status || "draft_legal_review");
  const resolvedPaper = paperSize || (isUniversal ? "A4" : (meta.page_size || "letter"));
  const warnDays = Number(activeSubGate?.prescription_warn_days)
    || Number(profile.prescription_warn_days)
    || (isUniversal ? 60 : Number(meta.prescriptionWarnDays))
    || 45;
  const universalEmergencyRules = isUniversal
    ? (data?.emergencyTriageTerms || []).map((r) =>
        Array.isArray(r) ? [r[0], r[1], t("em"), r[3]] : { ...r, guidance: t("em") }
      )
    : (data?.emergencyTriageTerms || null);

  return {
    jurisdictionId: effectiveJ,
    nativeJurisdiction,
    isUniversal,
    isMxTax,
    status: resolvedStatus,
    bannerMode: isUniversal ? "universal" : (resolvedStatus === "human" ? "none" : "draft"),
    paperSize: resolvedPaper,
    currency: isUniversal ? "NONE" : (meta.currency || "MXN"),
    locale: meta.locale || "es_MX",
    profile,
    activeSubGate,
    prescriptionWarnDays: warnDays,
    emergencyRules: universalEmergencyRules,
    specialistGuide: buildSpecialistGuide({ langCode, jurisdictionId: effectiveJ, ambito, subGateId: activeSubGate?.id || subGateId, guidePack: data?.guide })
  };
}
