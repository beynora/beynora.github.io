// web/js/presets.js
// BEYNORA v0.6 — Catálogo Canónico de Presets y Casos Modelo (Onboarding 1-Clic)

export const PRESETS = {
  "G-01": {
    id: "G-01",
    shortLabel: "G-01 Laboral",
    nombre: "G-01: Mobbing Corporativo LFT (3 años)",
    ambito: "laboral",
    promovente: "Alejandro Mendoza Ruiz",
    entidad: "Tecnologías Industriales del Norte S.A. de C.V.",
    rfc: "TIN980412AB1",
    fecha: "2026-10-15",
    canal: "Correo institucional y bitácora de juntas",
    hechos:
      "El superior jerárquico emitió descalificaciones verbales directas sin sustento operativo ante el equipo en turno matutino, bloqueando el acceso a herramientas de trabajo esenciales.",
    liptMarkers: ["LIPT_12", "LIPT_03"],
    leymannWeekly: false,
    leymannSixMonths: false,
    popperianChecks: [true, true, true],
    antiguedad: 3,
    salarioMensual: 30000,
    finiquitoPropuesto: 180000
  },
  "G-02": {
    id: "G-02",
    shortLabel: "G-02 SOX",
    nombre: "G-02: Retaliación Directiva SOX (5 años 7 meses)",
    ambito: "laboral",
    promovente: "Elena Morales Vázquez",
    entidad: "Grupo Financiero Atlántico S.A.B.",
    rfc: "GFA050120CD9",
    fecha: "2026-09-30",
    canal: "Folio de canal ético SOX y aviso de remoción por correo",
    hechos:
      "Se presenta una alteración asimétrica y unilateral de condiciones laborales y exclusión sistemática de canales corporativos tras haber señalado inconsistencias de control interno.",
    liptMarkers: ["LIPT_13", "LIPT_12"],
    leymannWeekly: true,
    leymannSixMonths: true,
    popperianChecks: [true, true, true],
    antiguedad: 5.583333,
    salarioMensual: 50000,
    finiquitoPropuesto: 400000
  },
  "G-11": {
    id: "G-11",
    shortLabel: "G-11 Escolar",
    nombre: "G-11: Bullying Escolar Privado (Art. 1924 CCF)",
    ambito: "escolar",
    promovente: "Sofía Herrera León (Madre y Tutora en Patria Potestad)",
    entidad: "Instituto Pedagógico Valle Dorado A.C.",
    rfc: "",
    fecha: "2026-10-12",
    canal: "Bitácora de enfermería, mensajes escolares y dos testigos",
    hechos:
      "La institución incurre en omisión documentada del deber de cuidado y vigilancia ante reiteradas agresiones físicas y patrimoniales ocurridas en el patio central dentro del horario lectivo.",
    liptMarkers: ["LIPT_42", "LIPT_39"],
    leymannWeekly: true,
    leymannSixMonths: false,
    popperianChecks: [true, true, true],
    antiguedad: 1,
    salarioMensual: 0,
    finiquitoPropuesto: 0
  },
  "G-12": {
    id: "G-12",
    shortLabel: "G-12 OIC/SEP",
    nombre: "G-12: Omisión Docente Escuela Pública (OIC/SEP)",
    ambito: "escolar",
    promovente: "Carlos Jiménez Ortega (Padre y Tutor Legal)",
    entidad: "Escuela Secundaria Federal No. 14",
    rfc: "",
    fecha: "2026-10-08",
    canal: "Capturas de chat escolar y citatorio ignorado",
    hechos:
      "El personal directivo y docente normalizó la exclusión sistemática y la intimidación continua del menor en el aula, desatendiendo los requerimientos escritos de los tutores legales.",
    liptMarkers: ["LIPT_17", "LIPT_11"],
    leymannWeekly: true,
    leymannSixMonths: true,
    popperianChecks: [true, true, true],
    antiguedad: 1,
    salarioMensual: 0,
    finiquitoPropuesto: 0
  },
  BLANK: {
    id: "BLANK",
    shortLabel: "+ Blanco",
    nombre: "+ Caso en Blanco (Captura Propia)",
    ambito: "laboral",
    promovente: "",
    entidad: "",
    rfc: "",
    fecha: "",
    canal: "",
    hechos: "",
    liptMarkers: [],
    leymannWeekly: false,
    leymannSixMonths: false,
    popperianChecks: [false, false, false],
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
