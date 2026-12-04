// web/js/i18n.js
// Sovereign i18n Adapter reading compiled language metadata from window.__BEYNORA_DATA__.lang (languages/<slug>/lang.toml)

const DEFAULT_STRINGS = {
  es: {
    btnStealth: "🕶️ Sigilo (Esc)",
    btnStealthNormal: "☀️ Volver al Caso",
    factsPlaceholder: "Describe fecha, lugar, personas presentes y acciones físicas o documentales verificables...",
    integrityBadgeIncomplete: "ℹ️ Completa personalidad jurídica, fecha cierta, canal, 1 marcador LIPT y criba Popperiana.",
    integrityBadgeComplete: "✅ Cédula pericial verificada. Lista para firma y radicación en 1 hoja Carta.",
    sheetTitleLaboral: "CÉDULA FORMAL DE PRECLUSIÓN Y REQUERIMIENTO FIDUCIARIO",
    sheetTitleEscolar: "CÉDULA FORMAL DE PRECLUSIÓN Y TUTELA ESCOLAR IN VIGILANDO",
    signingClause: '"Bajo protesta de decir verdad y sin renuncia a derechos procesales o acciones civiles directas."',
    stampBoxTitle: "ACUSE DE RECIBO",
    stampBoxSub: "OFICIALÍA DE PARTES / DIRECCIÓN",
    stampBoxSeal: "SELLO HÚMEDO, HORA Y FIRMA"
  }
};

const EXTRA_STRINGS = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? {} : {
  es_static: {
    suiteBadge: "v0.6 HIG · S1",
    btnPanic: "🗑️ Purgar RAM",
    btnSignAndPrint: "🖨️ Firmar e Imprimir",
    scopeLaboral: "🏢 Laboral (LFT/SOX)",
    scopeEscolar: "🏫 Escolar (CCF 1924)",
    btnOpenFeedback: "💡 Registrar Resultado de este Caso",
    sheetHeaderBadge: "OFICIALÍA DE PARTES / INSTRUMENTO ADMINISTRATIVO FIDUCIARIO",
    sheetSubtitle: "VÍA EXTRAJUDICIAL PACÍFICA — ESTÁNDAR PROCESAL EN PISO CERO"
  },
  en: {
    suiteBadge: "v0.6 HIG · S1",
    btnStealth: "🕶️ Stealth (Esc)",
    btnStealthNormal: "☀️ Resume Case",
    btnPanic: "🗑️ Purge RAM",
    btnSignAndPrint: "🖨️ Sign & Print",
    scopeLaboral: "🏢 Workplace (SOX/Labor)",
    scopeEscolar: "🏫 School (Duty of Care)",
    factsPlaceholder: "Describe date, location, persons present, and verifiable actions or documents...",
    btnOpenFeedback: "💡 Record Case Outcome",
    integrityBadgeIncomplete: "ℹ️ Complete legal standing, certain date, evidence channel, 1 LIPT marker and Popperian check.",
    integrityBadgeComplete: "✅ Forensic deed verified. Ready to sign and file on 1 Letter page.",
    sheetHeaderBadge: "OFFICIAL FILING REGISTRY / FIDUCIARY ADMINISTRATIVE DEED",
    sheetTitleLaboral: "FORMAL NOTICE OF ESTOPPEL AND FIDUCIARY DEMAND",
    sheetTitleEscolar: "FORMAL NOTICE OF ESTOPPEL AND SCHOOL TUTELAGE (IN VIGILANDO)",
    sheetSubtitle: "PEACEFUL EXTRAJUDICIAL PROCEDURE — GROUND FLOOR STANDARD",
    signingClause: '"Under solemn declaration of truth without waiver of procedural rights or direct civil actions."',
    stampBoxTitle: "PROOF OF RECEIPT",
    stampBoxSub: "FILING REGISTRY / MANAGEMENT",
    stampBoxSeal: "OFFICIAL STAMP, TIME & SIGNATURE"
  },
  fr: {
    suiteBadge: "v0.6 HIG · S1",
    btnStealth: "🕶️ Furtivité (Esc)",
    btnStealthNormal: "☀️ Reprendre",
    btnPanic: "🗑️ Purger RAM",
    btnSignAndPrint: "🖨️ Signer et Imprimer",
    scopeLaboral: "🏢 Travail (Droit Social)",
    scopeEscolar: "🏫 Scolaire (Responsabilité)",
    factsPlaceholder: "Décrivez la date, le lieu, les personnes présentes et les faits matériels vérifiables...",
    btnOpenFeedback: "💡 Enregistrer l'Issue",
    integrityBadgeIncomplete: "ℹ️ Renseignez identité, date certaine, canal, 1 marqueur LIPT et filtre poppérien.",
    integrityBadgeComplete: "✅ Acte certifié. Prêt pour signature et dépôt en 1 page.",
    sheetHeaderBadge: "GREFFE OFFICIEL / INSTRUMENT ADMINISTRATIF FIDUCIAIRE",
    sheetTitleLaboral: "ACTE FORMEL DE FORCLUSION ET MISE EN DEMEURE FIDUCIAIRE",
    sheetTitleEscolar: "ACTE FORMEL DE FORCLUSION ET PROTECTION SCOLAIRE (IN VIGILANDO)",
    sheetSubtitle: "PROCÉDURE EXTRAJUDICIAIRE PACIFIQUE — NORME AU PLANCHER ZÉRO",
    signingClause: '"Sous déclaration solennelle de vérité, sans renonciation aux voies de droit ni aux recours civils."',
    stampBoxTitle: "ACCUSÉ DE RÉCEPTION",
    stampBoxSub: "GREFFE / DIRECTION",
    stampBoxSeal: "TAMPON HUMIDE, HEURE ET SIGNATURE"
  },
  he: {
    suiteBadge: "v0.6 HIG · S1",
    btnStealth: "🕶️ הסוואה (Esc)",
    btnStealthNormal: "☀️ חזרה למקרה",
    btnPanic: "🗑️ ניקוי זיכרון",
    btnSignAndPrint: "🖨️ חתימה והדפסה",
    scopeLaboral: "🏢 עבודה ותעסוקה",
    scopeEscolar: "🏫 בתי ספר וחינוך",
    factsPlaceholder: "תאר תאריך, מקום, נוכחים ופעולות עובדתיות או תיעודיות הניתנות לאימות...",
    btnOpenFeedback: "💡 רישום תוצאת מקרה",
    integrityBadgeIncomplete: "ℹ️ הזן פרטים מזהים, תאריך ודאי, ערוץ ראיה, סמן LIPT אחד ובקרת סינון.",
    integrityBadgeComplete: "✅ המסמך אומת בתקן מומחים. מוכן לחתימה והדפסה בעמוד אחד.",
    sheetHeaderBadge: "לשכת רישום רשמית / מסמך מנהלי ונאמנותי מחייב",
    sheetTitleLaboral: "הודעה רשמית על מניעות ודרישת נאמנות משפטית",
    sheetTitleEscolar: "הודעה רשמית על חובת השגחה ואחריות מוסדית",
    sheetSubtitle: "הליך שלום מחוץ לכותלי בית המשפט — תקן פרוצדורלי מחייב",
    signingClause: '"בהצהרה חגיגית על אמיתות הדברים וללא ויתור על זכויות או סעדים משפטיים ישירים."',
    stampBoxTitle: "אישור מסירה רשמי",
    stampBoxSub: "לשכת קבלה / הנהלה",
    stampBoxSeal: "חותמת רשמית, שעה וחתימה"
  }
};

export function getActiveLangMeta() {
  const compiled = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.lang : null;
  if (compiled && compiled.code) return compiled;
  return { code: "es", direction: "ltr", locale: "es_MX" };
}

export function t(key, langCode = null) {
  const code = langCode || getActiveLangMeta().code || "es";
  const dict = DEFAULT_STRINGS[code] || EXTRA_STRINGS[code] || DEFAULT_STRINGS.es;
  return dict[key] || DEFAULT_STRINGS.es[key] || (code === "es" && EXTRA_STRINGS.es_static?.[key]) || key;
}

export function initLanguageMeta() {
  const meta = getActiveLangMeta();
  if (typeof document !== "undefined") {
    document.documentElement.lang = meta.code || "es";
    document.documentElement.dir = meta.direction || "ltr";
    document.body.classList.toggle("rtl-layout", meta.direction === "rtl");
  }
  return meta;
}

export function applyDomTranslations(langCode = null) {
  if (typeof document === "undefined") return;
  const active = langCode || getActiveLangMeta().code || "es";
  if (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__ && active === "es") return;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(key, langCode);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) el.setAttribute("placeholder", t(key, langCode));
  });
}
