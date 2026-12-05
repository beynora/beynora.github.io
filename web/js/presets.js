// web/js/presets.js
// Sovereign Presets Loader: lee window.__BEYNORA_DATA__.presets en Quine builds (tree-shaken en prod)

const recentIsoDate = (daysAgo = 5, now = new Date()) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const DEV_FALLBACK_PRESETS = (typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__) ? {} : {
  "G-01": {
    id: "G-01",
    shortLabel: "Ejemplo Trabajo",
    nombre: "G-01: Laboral",
    ambito: "laboral",
    subGate: "corporate_sox",
    promovente: "Alejandro Mendoza Ruiz",
    entidad: "Tecnologías del Norte S.A. de C.V.",
    domicilio: "",
    rfc: "TIN980412AB1",
    daysAgo: 5,
    canal: "Correo y bitácora",
    hechos: "El jefe emitió descalificaciones verbales ante el equipo y bloqueó acceso a sistemas.",
    liptMarkers: ["LIPT_12", "LIPT_03"],
    leymannWeekly: false,
    leymannSixMonths: false,
    popperianChecks: [true, true, true, true],
    antiguedad: 3,
    salarioMensual: 30000,
    finiquitoPropuesto: 180000
  },
  "G-11": {
    id: "G-11",
    shortLabel: "Ejemplo Escuela",
    nombre: "G-11: Escolar",
    ambito: "escolar",
    subGate: "",
    promovente: "Sofía Herrera León (Madre/Tutora)",
    entidad: "Instituto Valle Dorado A.C.",
    domicilio: "",
    rfc: "",
    daysAgo: 5,
    canal: "Bitácora, mensajes y testigos",
    hechos: "La escuela omite custodia ante agresiones y daño de útiles en horario escolar.",
    liptMarkers: ["LIPT_11", "LIPT_39"],
    leymannWeekly: true,
    leymannSixMonths: false,
    popperianChecks: [true, true, true, true],
    antiguedad: 0,
    salarioMensual: 0,
    finiquitoPropuesto: 0
  },
  BLANK: {
    id: "BLANK",
    shortLabel: "+ Tu Caso",
    nombre: "+ Caso en Blanco",
    ambito: "laboral",
    subGate: "corporate_sox",
    promovente: "",
    entidad: "",
    domicilio: "",
    rfc: "",
    fecha: "",
    canal: "",
    hechos: "",
    liptMarkers: [],
    leymannWeekly: false,
    leymannSixMonths: false,
    popperianChecks: [false, false, false, false],
    antiguedad: 1,
    salarioMensual: 20000,
    finiquitoPropuesto: 60000
  }
};

function getPresetsArray() {
  const compiled = typeof globalThis !== "undefined" ? globalThis.__BEYNORA_DATA__?.presets : null;
  if (Array.isArray(compiled) && compiled.length > 0) return compiled;
  if (compiled && typeof compiled === "object" && Object.keys(compiled).length > 0) {
    return Object.values(compiled);
  }
  return Object.values(DEV_FALLBACK_PRESETS);
}

export function getPresetList() {
  return getPresetsArray().map((p) => ({
    id: p.id,
    shortLabel: p.shortLabel,
    nombre: p.nombre,
    ambito: p.ambito
  }));
}

export function getPresetById(id, now = new Date()) {
  const list = getPresetsArray();
  const base = list.find((p) => p.id === id) || list.find((p) => p.id === "BLANK") || list[0] || {};
  return {
    ...base,
    fecha: typeof base.daysAgo === "number" ? recentIsoDate(base.daysAgo, now) : (base.fecha || ""),
    liptMarkers: [...(base.liptMarkers || [])],
    popperianChecks: [...(base.popperianChecks || [])]
  };
}
