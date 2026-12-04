// web/js/i18n.js
// Sovereign Single-Language SSOT Adapter v0.8: lee strings de window.__BEYNORA_DATA__.strings (languages/<lang>/strings.json)

const DEV_ES_STRINGS = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? {} : {
  suiteBadge: "v0.8·S1",
  btnStealth: "🕶️ Ocultar (Esc)",
  btnStealthNormal: "☀️ Volver al Caso",
  btnPanic: "🗑️ Borrar Todo",
  btnSignAndPrint: "🖨️ Revisar e Imprimir",
  scopeLaboral: "🏢 Trabajo (LFT/SOX)",
  scopeEscolar: "🏫 Escuela (CCF/SEP)",
  factsPlaceholder: "Describe fecha, lugar, quién estuvo presente y hechos comprobables...",
  btnOpenFeedback: "💡 Registrar Resultado",
  integrityBadgeIncomplete: "ℹ️ Completa tu nombre, empresa o escuela, fecha, prueba, 1 conducta y las 4 preguntas.",
  integrityBadgeComplete: "✅ Documento completo y listo para imprimir en 1 hoja Carta.",
  sheetHeaderBadge: "OFICIALÍA DE PARTES / INSTRUMENTO ADMINISTRATIVO FIDUCIARIO",
  sheetTitleLaboral: "CÉDULA FORMAL DE PRECLUSIÓN Y REQUERIMIENTO FIDUCIARIO",
  sheetTitleEscolar: "CÉDULA FORMAL DE PRECLUSIÓN Y TUTELA ESCOLAR IN VIGILANDO",
  sheetSubtitle: "VÍA EXTRAJUDICIAL PACÍFICA — ESTÁNDAR PROCESAL EN PISO CERO",
  signingClause: '"Bajo protesta de decir verdad y sin renuncia a derechos procesales o acciones civiles directas."',
  stampBoxTitle: "ACUSE DE RECIBO",
  stampBoxSub: "OFICIALÍA DE PARTES / DIRECCIÓN",
  stampBoxSeal: "SELLO HÚMEDO, HORA Y FIRMA",
  webviewWarning: "Estás dentro del navegador interno de una app. Abre este enlace en Safari, Chrome o Edge para poder imprimir o guardar tu PDF sin bloqueos.",
  capacityOk: "Cabe cómodo en 1 hoja",
  capacityCompact: "Auto-compactado a 8pt para caber en 1 hoja",
  capacityOver: "Texto muy largo: acorta el relato para asegurar 1 sola hoja",
  minutaCopied: "✅ Minuta de 15 min copiada al portapapeles.",
  minutaCopyError: "⚠️ No se pudo copiar automático: selecciona el texto manualmente.",
  overflowBlocked: "⛔ El texto rebasa 1 hoja aunque está compactado. Acorta los hechos o saltos de línea antes de imprimir para no cortar el QR ni el sello.",
  verifySealMatch: "✅ Coincide con el sello SHA-256 de este documento.",
  verifySealMismatch: "❌ No coincide con el sello SHA-256 actual (o faltan hexadecimales >= 12).",
  actaItCopied: "✅ Acta entrega IT copiada.",
  fileHashAttached: "✅ Hash SHA-256 calculado en RAM y añadido al canal probatorio."
};

function getActiveLangMeta() {
  const compiled = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.lang : null;
  if (compiled && compiled.code) return compiled;
  return { code: "es", direction: "ltr", locale: "es_MX" };
}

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
  if (typeof document === "undefined") return;
  const active = getActiveLangMeta().code || "es";
  if (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__ && active === "es") return;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (key) el.setAttribute("placeholder", t(key));
  });
}
