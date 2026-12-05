// web/js/i18n.js
// Sovereign Single-Language SSOT Adapter: reads __BEYNORA_DATA__.strings in Quine builds (tree-shaken in prod)

const DEV_ES_STRINGS = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? {} : {
  modePrepare: "Preparar",
  modeDesk: "Ventanilla",
  modeVerify: "Verificar",
  btnStealth: "Ocultar",
  btnStealthNormal: "Volver",
  btnPanic: "Borrar",
  btnSignAndPrint: "Imprimir 1 hoja",
  scopeLaboral: "Trabajo",
  scopeEscolar: "Escuela",
  demoActiveBanner: "Ejemplo ilustrativo cargado. Sustituye con tus datos reales o inicia en blanco.",
  btnLoadDemo: "Ver ejemplo",
  btnNewCase: "Caso en blanco",
  step1Title: "Datos",
  step2Title: "Hechos",
  step3Title: "Acuerdo",
  step4Title: "Sellar",
  anchorStepFmt: "{scope} · Paso {step}/4 · {status}",
  anchorScopeLabor: "Trabajo",
  anchorScopeSchool: "Escuela",
  anchorReady: "Lista",
  anchorBlocked: "En curso",
  btnStepPrev: "Anterior",
  btnStepNext: "Siguiente",
  btnOpenLiptCatalog: "Ver catálogo (45)",
  factsPlaceholder: "Fecha, lugar y pruebas...",
  btnOpenFeedback: "Registrar resultado",
  integrityBadgeIncomplete: "Completa datos, fecha, prueba, 1 conducta y 4 preguntas.",
  integrityBadgeComplete: "Lista para imprimir (1 hoja).",
  sheetHeaderBadge: "OFICIALÍA DE PARTES / FIDUCIARIO",
  sheetTitleLaboral: "CÉDULA DE PRECLUSIÓN Y REQUERIMIENTO FIDUCIARIO",
  sheetTitleEscolar: "CÉDULA DE PRECLUSIÓN Y TUTELA IN VIGILANDO",
  sheetSubtitle: "VÍA EXTRAJUDICIAL PACÍFICA — SIN RED",
  signingClause: "\"Bajo protesta de decir verdad y sin renuncia a derechos.\"",
  stampBoxTitle: "ACUSE DE RECIBO",
  stampBoxSub: "OFICIALÍA / DIRECCIÓN",
  stampBoxSeal: "SELLO, HORA Y FIRMA",
  webviewWarning: "Navegador interno detectado: abre en Safari, Chrome o Edge para imprimir PDF.",
  capacityOk: "Cabe en 1 hoja",
  capacityCompact: "Compactado 8pt (1 hoja)",
  capacityOver: "Texto largo: acorta",
  minutaCopied: "Minuta copiada.",
  minutaCopyError: "Copia manual.",
  overflowBlocked: "Rebasa 1 hoja incluso compactado. Acorta hechos.",
  verifySealMatch: "Coincide con el sello SHA-256.",
  verifySealMismatch: "No coincide con el sello SHA-256.",
  actaItCopied: "Acta IT copiada.",
  fileHashAttached: "Hash SHA-256 añadido al campo Prueba.",
  iframeBlockedWarning: "No abrir dentro de otro sitio (iframe). Abre en pestaña propia.",
  missingSalaryIsr: "Indica sueldo",
  missingSalaryNet: "Pendiente sueldo",
  verifyReceiptOk: "Recibo JSON íntegro y verificado sin red.",
  verifyReceiptTampered: "Recibo alterado: su sello SHA-256 no coincide.",
  verifyReceiptInvalid: "Archivo JSON inválido o no coincide.",
  draftBanner: "Edición revisada (es-MX).",
  errFileInv: "Archivo inválido.",
  errFileBig: "Archivo supera 25 MB.",
  rcptPrefix: "beynora-recibo",
  evTag: "SHA-256 archivo",
  lp: "Tu Nombre",
  sp: "Padre / Madre / Tutor",
  le: "Empresa",
  se: "Escuela",
  lblRfc: "ID / Referencia",
  lblDom: "Domicilio (opcional)",
  phDom: "Calle, col.",
  lblDate: "Fecha",
  lblProof: "Prueba",
  phProof: "Correo/chat",
  lblSealFile: "Sellar archivo(s) SHA-256 (≤25 MB)",
  lblYears: "Años completos",
  lblMonths: "Meses (0–11)",
  tenureRoundBadge: "Fracción > 6 meses: sube a {y} año(s) efectivos.",
  taxCapUmaFmt: "Tope exento: {y} año(s) × 90 UMAs ({cap})",
  taxUmaYearFmt: "UMA {year}",
  whyToggle: "¿Por qué?",
  statutoryBasisLbl: "Base legal:",
  matchedTermLbl: "Término:",
  noAlertsOk: "Sin frases riesgosas detectadas.",
  liptModalTitle: "Catálogo completo de conductas (45)",
  liptSearchPh: "Buscar conducta o dimensión...",
  btnCopySha: "Copiar SHA-256",
  shaCopied: "SHA-256 copiado.",
  filesAttachedFmt: "{n} archivo(s) sellado(s).",
  chkGardenLeave: "Incluir cláusula de dispensa / no estigma",
  lblActaFolios: "Folios",
  lblActaAnexos: "Anexos",
  lblActaObs: "Observaciones IT",
  btnExportHist: "Exportar JSON",
  btnClearHist: "Limpiar",
  historyEmpty: "Sin registros locales aún.",
  historyCountFmt: "{n} registro(s) anónimo(s).",
  verifyInputLbl: "Sello SHA-256 o QR (≥12 hex)",
  btnLoadReceipt: "Verificar recibo JSON",
  btnCompareEvidence: "Comparar archivo contra sello",
  mobilePrintGuide: "En móvil: guarda como PDF o pasa el archivo a USB para imprimir 2 tantos en papelería.",
  purgeModalTitle: "¿Borrar toda la sesión?",
  purgeModalBody: "Se limpiarán los campos e historial local. Usa Shift+Esc en cualquier momento para borrado inmediato.",
  btnConfirmPurge: "Sí, borrar todo",
  fbDaysLbl: "Días a respuesta",
  st: "Paso {n}/5",
  la: "{n} ajuste(s)",
  em: "Agresión física: prioriza 911 y parte médico.",
  df: "Fecha futura: verifica el día exacto.",
  rx: "Han pasado {d} días: verifica plazo legal.",
  dc: "FECHA DE HECHOS: {d}",
  dp: "FECHA: [Pendiente]",
  rg: "CLASIFICACIÓN: {c}",
  cl: "PATRÓN ACREDITADO (F≥1/sem, T≥6m)",
  cp: "APERCIBIMIENTO PREVENTIVO",
  tx: "ID",
  ad: "Domicilio",
  at: "Atención",
  cc: "C.c.p.",
  rl: "Representante Legal",
  rs: "Dirección",
  de: "[Empresa / Escuela]",
  pl: "[Promovente]",
  ps: "[Padre / Madre / Tutor]",
  pf: "[Prueba / Testigo]",
  nm: "[Sin selección]",
  sl: "Derecho propio",
  ss: "Tutor legal",
  b0: "PROPUESTA DE SALIDA INACTIVA:",
  b1: "Activa la salida pacífica / 24h en el paso 3.",
  b2: "ACUERDO PACÍFICO:",
  b3: "neto:",
  b4: "ISR sujeto a sueldo mensual base",
  b5: "Exento {ex} de {tot} ({net}), pago contra entrega y {rehire}.{extra} 72h.",
  b6: "{guidance} Acuerdo cooperativo ({rehire}).{extra} 72h.",
  b7: "RESGUARDO ESCOLAR 24H:",
  b8: "Tutela educativa y protección inmediata al menor sin estigma.",
  k0: "Guion 45s",
  k1: "Ruta B",
  k2: "Anti-Emboscada",
  k3: "Minuta 15m",
  k4: "OPSEC",
  dt: "Hoy",
  dm: "Promovente",
  dn: "Institución",
  mt: "Minuta 15m",
  mp: "Promovente",
  me: "Entidad",
  md: "Consto acuerdos por escrito sin renuncia.",
  ag: "Acta IT",
  al: "Entrega",
  ac: "Recibe",
  as: "Recibido (Nombre, Fecha y Firma): ________________",
  af: "Entrego equipo IT: Laptop [____], SIM [____], Credencial [____].",
  f0: "Falta promovente, entidad, prueba, fecha válida o hechos (>=15).",
  f1: "Marca al menos una conducta.",
  f2: "Completa las 4 preguntas objetivas.",
  f3: "Activa la compuerta del perfil.",
  f4: "Activa la salida pacífica / 24h para emitir.",
  selectLangLbl: "Idioma",
  selectJurisdictionLbl: "País / Marco",
  selectPaperLbl: "Papel",
  jurisdictionUniversal: "Universal (Global)",
  jurisdictionNative: "México (Marco local)",
  universalBanner: "Registro fáctico universal (Common Law / Civil Law) — confirma plazos de tu ciudad con un especialista.",
  sheetTitleUniversalLabor: "CONSTANCIA DE HECHOS Y PRESERVACIÓN DE DERECHOS",
  sheetTitleUniversalSchool: "NOTIFICACIÓN DE HECHOS Y DEBER DE CUSTODIA ESCOLAR",
  bUniversalLabor: "Aviso formal por escrito con reserva de derechos y respuesta en 72h.{guidance}{rehire}{extra}",
  bUniversalSchool: "Solicitud de plan escrito de protección escolar en 24h, supervisión efectiva y continuidad académica sin estigma.",
  tenureFmt: "{y} a {m} m",
  badgeDesk45s: "45 seg",
  specialistGuideTitle: "Cómo elegir abogado especialista en tu ciudad",
  suiteBadge: "v3.1.0",
  btnCopyLawyerSummary: "Copiar resumen para abogado",
  lawyerSummaryCopied: "Resumen copiado. Pégalo en WhatsApp o correo.",
  timestampLadderNote: "SHA-256 prueba integridad. Fija fecha: 1) 2 copias selladas, 2) reenvíatelo hoy por correo, 3) notario u OTS.",
  verifyPlainGuide: "Valida en 3 pasos: 1) Carga recibo JSON. 2) Verifica integridad. 3) Compara tu foto o PDF contra el sello.",
  linkLawyerSatelliteLbl: "Guía para tu abogado",
  lblSchoolGrade: "Grado / grupo / iniciales",
  sheetMarkersSchool: "CONDUCTAS DOCUMENTADAS",
  btnJumpSpecialist: "Ver guía de abogado (Paso 4)"
};

export function detectLangSlugFromLocation(pathname = null) {
  const path = String(
    pathname ?? (typeof window !== "undefined" ? window.location?.pathname || window.location?.href || "" : "")
  ).toLowerCase();
  if (path.includes("/en-us/") || path.endsWith("/en-us")) return "en-us";
  if (path.includes("/fr-fr/") || path.endsWith("/fr-fr")) return "fr-fr";
  if (path.includes("/he-il/") || path.endsWith("/he-il")) return "he-il";
  return "es-mx";
}

export function getActiveLangMeta() {
  const compiled = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.lang : null;
  if (compiled && compiled.code) return compiled;
  if (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) return {};
  const slug = detectLangSlugFromLocation();
  const map = DEV_LANG_META;
  return map[slug] || map["es-mx"];
}

const DEV_LANG_META = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? {} : {
  "es-mx": { code: "es", direction: "ltr", locale: "es_MX", currency: "MXN", prescriptionWarnDays: 45, status: "human" },
  "en-us": { code: "en-us", direction: "ltr", locale: "en_US", currency: "USD", prescriptionWarnDays: 180, status: "draft_legal_review" },
  "fr-fr": { code: "fr-fr", direction: "ltr", locale: "fr_FR", currency: "EUR", prescriptionWarnDays: 365, status: "draft_legal_review" },
  "he-il": { code: "he-il", direction: "rtl", locale: "he_IL", currency: "ILS", prescriptionWarnDays: 365, status: "draft_legal_review" }
};

export const getPackConfig = getActiveLangMeta;

export function t(key, _langCode = null) {
  const ssotStrings = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.strings : null;
  return ssotStrings?.[key] || DEV_ES_STRINGS[key] || key;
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

export function applyDomTranslations(_langCode = null) {
  if ((typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) || typeof document === "undefined") return;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) el.setAttribute("placeholder", t(key));
  });
}
