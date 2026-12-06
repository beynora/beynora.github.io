// web/js/i18n.js
// Sovereign Single-Language SSOT Adapter: reads __BEYNORA_DATA__.strings (Quine & vite serve SSOT)

export function getActiveLangMeta() {
  const compiled = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.lang : null;
  if (compiled && compiled.code) return compiled;
  return {};
}

export function t(key, _langCode = null) {
  const ssotStrings = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.strings : null;
  return ssotStrings?.[key] ?? key;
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
