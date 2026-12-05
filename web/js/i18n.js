// web/js/i18n.js
// Sovereign Single-Language SSOT Adapter: reads __BEYNORA_DATA__.strings in Quine builds (tree-shaken in prod)

const DEV_ES_STRINGS = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? {} : {
  suiteBadge: "v1.0.1·S1",
  btnStealth: "🕶️ Ocultar",
  btnStealthNormal: "☀️ Volver",
  btnPanic: "🗑️ Borrar",
  btnSignAndPrint: "🖨️ Imprimir",
  scopeLaboral: "🏢 Trabajo",
  scopeEscolar: "🏫 Escuela",
  factsPlaceholder: "Fecha, lugar y pruebas...",
  btnOpenFeedback: "💡 Registrar",
  integrityBadgeIncomplete: "ℹ️ Completa datos, fecha, prueba, 1 conducta y 4 preguntas.",
  integrityBadgeComplete: "✅ Lista para imprimir (1 hoja).",
  sheetHeaderBadge: "OFICIALÍA DE PARTES / FIDUCIARIO",
  sheetTitleLaboral: "CÉDULA DE PRECLUSIÓN Y REQUERIMIENTO FIDUCIARIO",
  sheetTitleEscolar: "CÉDULA DE PRECLUSIÓN Y TUTELA IN VIGILANDO",
  sheetSubtitle: "VÍA EXTRAJUDICIAL PACÍFICA — PISO CERO",
  signingClause: "\"Bajo protesta de decir verdad y sin renuncia a derechos.\"",
  stampBoxTitle: "ACUSE DE RECIBO",
  stampBoxSub: "OFICIALÍA / DIRECCIÓN",
  stampBoxSeal: "SELLO, HORA Y FIRMA",
  webviewWarning: "Navegador interno detectado: abre en Safari, Chrome o Edge para imprimir PDF.",
  capacityOk: "Cabe en 1 hoja",
  capacityCompact: "Compactado 8pt (1 hoja)",
  capacityOver: "Texto largo: acorta",
  minutaCopied: "✅ Minuta copiada.",
  minutaCopyError: "⚠️ Copia manual.",
  overflowBlocked: "⛔ Rebasa 1 hoja incluso compactado. Acorta hechos o saltos de línea.",
  verifySealMatch: "✅ Coincide con el sello SHA-256.",
  verifySealMismatch: "❌ No coincide con el sello SHA-256 (o < 12 hex).",
  actaItCopied: "✅ Acta IT copiada.",
  fileHashAttached: "✅ Hash SHA-256 añadido al campo Prueba.",
  iframeBlockedWarning: "No abrir dentro de otro sitio (iframe). Abre en pestaña propia.",
  missingSalaryIsr: "Indica sueldo",
  missingSalaryNet: "Pendiente sueldo",
  verifyReceiptOk: "✅ Recibo JSON íntegro y verificado sin red.",
  verifyReceiptTampered: "❌ Recibo alterado: su sello SHA-256 no coincide.",
  verifyReceiptInvalid: "⚠️ Archivo JSON inválido o no coincide.",
  draftBanner: "Edición revisada (es-MX).",
  errFileInv: "Archivo inválido.",
  errFileBig: "Archivo supera 25 MB.",
  rcptPrefix: "beynora-recibo",
  evTag: "SHA-256 archivo",
  lp: "Tu Nombre",
  sp: "Padre / Madre / Tutor",
  le: "Empresa",
  se: "Escuela",
  st: "Paso {n}/5",
  la: "{n} ajuste(s)",
  em: "Agresión (LIPT-42): llama al 911, pide parte médico y avisa a MP/SEP.",
  df: "⚠️ Fecha futura: verifica el día exacto antes de sellar.",
  rx: "⏳ Art. 518 LFT ({d}d): prescribe 2m. Acude a CFCRL/PROFEDET.",
  dc: "FECHA CIERTA: {d}",
  dp: "FECHA: [Pendiente]",
  rg: "CLASIFICACIÓN: {c}",
  cl: "LIPT-5D ACREDITADO (F≥1/sem, T≥6m)",
  cp: "APERCIBIMIENTO PREVENTIVO",
  tx: "RFC",
  ad: "Domicilio",
  at: "Atención",
  cc: "C.c.p.",
  rl: "Representante Legal con Poder General para Pleitos y Cobranzas",
  rs: "Dirección",
  de: "[Empresa / Escuela]",
  pl: "[Promovente]",
  ps: "[Padre / Madre / Tutor]",
  pf: "[Prueba / Testigo]",
  nm: "[Sin selección]",
  sl: "Derecho propio",
  ss: "Patria Potestad Art. 425 CCF",
  b0: "NODO 4 — PUENTE DE ORO INACTIVO:",
  b1: "Activa la salida pacífica / 24h en el panel para emitir con valor extrajudicial.",
  b2: "PUENTE DE ORO Y ACUERDO (ART. 53-I LFT):",
  b3: "neto:",
  b4: "ISR sujeto a sueldo mensual base",
  b5: "Art. 93-XIII y 95/96 LISR: {ex} exentos de {tot} ({net}), DvP ante CFCRL, Garden Leave, sin desprestigio y {rehire}.{extra} 72h.",
  b6: "{guidance} Acuerdo cooperativo ({rehire}).{extra} 72h.",
  b7: "PUENTE DE ORO ESCOLAR (ART. 1924 CCF / LGDNNA):",
  b8: "Patria Potestad (425 CCF), LGDNNA (57/59), SEP y ley estatal: resguardo 24h, no aproximación y resguardo académico. Art. 1924 CCF (in vigilando), RC y OIC SEP.",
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
  f1: "Marca al menos una conducta (LIPT-5D).",
  f2: "Completa las 4 preguntas objetivas.",
  f3: "Activa la compuerta del perfil.",
  f4: "Activa la salida pacífica / 24h para emitir."
};

export function getActiveLangMeta() {
  const compiled = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.lang : null;
  if (compiled && compiled.code) return compiled;
  return (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__)
    ? {}
    : {
        code: "es",
        direction: "ltr",
        locale: "es_MX",
        currency: "MXN",
        prescriptionWarnDays: 45,
        status: "human"
      };
}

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
