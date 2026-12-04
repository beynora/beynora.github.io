// web/js/presets.js
// BEYNORA v0.8 — Catálogo Esbelto de 3 Presets Runtime (G-01, G-11, BLANK)

const PRESETS = {
  "G-01": {
    id: "G-01",
    shortLabel: "Ejemplo Trabajo",
    nombre: "G-01: Mobbing Corporativo LFT (3 años)",
    ambito: "laboral",
    subGate: "corporate_sox",
    promovente: "Alejandro Mendoza Ruiz",
    entidad: "Tecnologías Industriales del Norte S.A. de C.V.",
    domicilio: "",
    rfc: "TIN980412AB1",
    fecha: "2026-10-15",
    canal: "Correo institucional y bitácora de juntas",
    hechos:
      "El superior jerárquico emitió descalificaciones verbales directas sin sustento operativo ante el equipo en turno matutino, bloqueando el acceso a herramientas de trabajo esenciales.",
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
    nombre: "G-11: Bullying Escolar (CCF 1924 / SEP)",
    ambito: "escolar",
    subGate: "corporate_sox",
    promovente: "Sofía Herrera León (Madre y Tutora en Patria Potestad)",
    entidad: "Instituto Pedagógico Valle Dorado A.C.",
    domicilio: "",
    rfc: "",
    fecha: "2026-10-12",
    canal: "Bitácora de enfermería, mensajes escolares y dos testigos",
    hechos:
      "La institución incurre en omisión documentada del deber de cuidado y vigilancia ante reiteradas agresiones físicas y patrimoniales ocurridas en el patio central dentro del horario lectivo.",
    liptMarkers: ["LIPT_42", "LIPT_39"],
    leymannWeekly: true,
    leymannSixMonths: false,
    popperianChecks: [true, true, true, true],
    antiguedad: 1,
    salarioMensual: 0,
    finiquitoPropuesto: 0
  },
  BLANK: {
    id: "BLANK",
    shortLabel: "+ Tu Caso",
    nombre: "+ Caso en Blanco (Captura Propia)",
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
