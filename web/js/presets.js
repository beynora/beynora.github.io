// web/js/presets.js
// BEYNORA v0.8 — Catálogo Esbelto de 3 Presets Runtime (G-01, G-11, BLANK)

const recentIsoDate = (daysAgo = 5) => new Date(Date.now() - daysAgo * 86_400_000).toISOString().slice(0, 10);

const PRESETS = {
  "G-01": {
    id: "G-01",
    shortLabel: "Ejemplo Trabajo",
    nombre: "G-01: Laboral LFT",
    ambito: "laboral",
    subGate: "corporate_sox",
    promovente: "Alejandro Mendoza Ruiz",
    entidad: "Tecnologías Industriales del Norte S.A. de C.V.",
    domicilio: "",
    rfc: "TIN980412AB1",
    fecha: recentIsoDate(5),
    canal: "Correo institucional y bitácora de juntas",
    hechos: "El jefe emitió descalificaciones verbales sin sustento ante el equipo en turno matutino, bloqueando acceso a herramientas.",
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
    nombre: "G-11: Escolar CCF",
    ambito: "escolar",
    subGate: "",
    promovente: "Sofía Herrera León (Madre y Tutora en Patria Potestad)",
    entidad: "Instituto Pedagógico Valle Dorado A.C.",
    domicilio: "",
    rfc: "",
    fecha: recentIsoDate(5),
    canal: "Bitácora, mensajes y dos testigos",
    hechos: "La escuela incurre en omisión de custodia ante agresiones físicas y daño de útiles en el patio dentro del horario escolar.",
    liptMarkers: ["LIPT_42", "LIPT_39"],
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

export function getPresetList() {
  return Object.values(PRESETS).map((p) => ({
    id: p.id,
    shortLabel: p.shortLabel,
    nombre: p.nombre,
    ambito: p.ambito
  }));
}

export function getPresetById(id) {
  return PRESETS[id] || PRESETS.BLANK;
}
