// web/js/presets.js
// Sovereign Presets Loader: lee window.__BEYNORA_DATA__.presets (SSOT en dev y Quine)

const recentIsoDate = (daysAgo = 5, now = new Date()) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function getPresetsArray() {
  const compiled = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.presets : null;
  if (Array.isArray(compiled) && compiled.length > 0) return compiled;
  if (compiled && typeof compiled === "object" && Object.keys(compiled).length > 0) {
    return Object.entries(compiled).map(([id, obj]) => ({ id, ...obj }));
  }
  return [];
}

export function getPresetById(id, now = new Date()) {
  const list = getPresetsArray();
  const base = list.find((p) => p.id === id) || list.find((p) => p.id === "BLANK") || list[0] || {};
  return {
    ...base,
    antiguedad: Number(base.antiguedad ?? 0) || 0,
    salarioMensual: Number(base.salarioMensual ?? 0) || 0,
    finiquitoPropuesto: Number(base.finiquitoPropuesto ?? 0) || 0,
    attachedFiles: [],
    fecha: typeof base.daysAgo === "number" ? recentIsoDate(base.daysAgo, now) : (base.fecha || ""),
    liptMarkers: [...(base.liptMarkers || [])],
    popperianChecks: [...(base.popperianChecks || [])]
  };
}
