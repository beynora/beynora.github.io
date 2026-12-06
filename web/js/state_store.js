// web/js/state_store.js
// Contenedor único de estado volátil en RAM y mutadores puros (LCOM4=1, INV-BEY-01)

import { DEFAULT_UMA_DAILY_CENTS } from "./tax_calculator.js";

export const DEFAULT_TXT_FIELD_MAP = "Promovente:promovente,Entidad:entidad,Rfc:rfc,Domicilio:domicilio,Fecha:fecha,Canal:canal,Hechos:hechosOriginales,LiptOther:liptOtherText".split(",").map((s) => s.split(":"));
export const DEFAULT_NUM_FIELD_MAP = [
  ["AntiguedadAnios", "antiguedadAnios", 0, 60],
  ["AntiguedadMeses", "antiguedadMeses", 0, 11],
  ["Salario", "salarioMensual", 0, 99999999],
  ["Finiquito", "finiquitoPropuesto", 0, 999999999],
  ["Uma", "umaDiariaPesos", 1, 99999]
];

function defaultUmaPesos() {
  return (typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__)
    ? DEFAULT_UMA_DAILY_CENTS / 100
    : 0;
}

function blankMutableSlice() {
  return {
    presetId: "BLANK", isDemoCase: false, step3Visited: false, entryView: "entry",
    promovente: "", entidad: "", rfc: "", domicilio: "",
    fecha: "", canal: "", hechosOriginales: "", hechosSanitizados: "", linterSuppressedIds: [],
    liptMarkers: [], liptOtherEnabled: false, liptOtherText: "", leymannWeekly: false,
    leymannSixMonths: false, popperianChecks: [null, null, null, null],
    goldenBridgeAccepted: true, gardenLeaveAccepted: true, antiguedadAnios: 0,
    antiguedadMeses: 0, antiguedad: 0, salarioMensual: 0, finiquitoPropuesto: 0,
    attachedFiles: [], actaFolios: "", actaAnexos: "", actaObservaciones: "",
    digestSha256: "0".repeat(64), esValido: false
  };
}

export function createInitialState(meta = {}) {
  const jurId = meta.defaultJurisdiction || meta.jurisdiction_id || "UNIVERSAL";
  return {
    ambito: "laboral",
    subGate: "",
    jurisdictionId: jurId,
    paperSize: jurId === "UNIVERSAL" ? "A4" : (meta.page_size || "letter"),
    lang: meta.code || "es",
    umaDiariaPesos: defaultUmaPesos(),
    ...blankMutableSlice()
  };
}

export function resetCaseFields(state, { entryView = "workspace" } = {}) {
  Object.assign(state, blankMutableSlice());
  state.entryView = entryView;
  return state;
}

export function applyPresetToState(state, preset, profile, subGateResolver) {
  const isDemo = preset.id !== "BLANK";
  state.presetId = preset.id;
  state.isDemoCase = isDemo;
  state.step3Visited = isDemo;
  state.entryView = "workspace";
  state.ambito = preset.ambito || "laboral";
  state.subGate = state.ambito === "laboral" ? subGateResolver(profile, preset.subGate) : "";
  state.promovente = String(preset.promovente ?? "");
  state.entidad = String(preset.entidad ?? "");
  state.rfc = String(preset.rfc ?? "");
  state.domicilio = String(preset.domicilio ?? "");
  state.fecha = String(preset.fecha ?? "");
  state.canal = String(preset.canal ?? "");
  state.hechosOriginales = String(preset.hechos ?? "");
  state.linterSuppressedIds = [];
  state.liptMarkers = [...(preset.liptMarkers || [])];
  state.liptOtherEnabled = false;
  state.liptOtherText = "";
  state.leymannWeekly = Boolean(preset.leymannWeekly);
  state.leymannSixMonths = Boolean(preset.leymannSixMonths);
  const qLen = profile?.popperian_questions?.length || 4;
  if (!isDemo && (!Array.isArray(preset.popperianChecks) || preset.popperianChecks.every((v) => v === false || v === null))) {
    state.popperianChecks = Array(qLen).fill(null);
  } else {
    const srcChecks = Array.isArray(preset.popperianChecks) ? preset.popperianChecks : Array(qLen).fill(isDemo);
    state.popperianChecks = srcChecks.slice(0, qLen).map((v) => (v === true ? true : (v === false ? false : null)));
    while (state.popperianChecks.length < qLen) state.popperianChecks.push(isDemo ? true : null);
  }
  state.goldenBridgeAccepted = true;
  state.gardenLeaveAccepted = profile?.golden_bridge?.garden_leave_enabled !== false;
  const rawTenure = Number(preset.antiguedad ?? 0) || 0;
  state.antiguedadAnios = Math.floor(rawTenure);
  state.antiguedadMeses = Math.min(11, Math.max(0, Math.round((rawTenure - state.antiguedadAnios) * 12)));
  state.antiguedad = state.antiguedadAnios + state.antiguedadMeses / 12;
  state.salarioMensual = Number(preset.salarioMensual ?? 0) || 0;
  state.finiquitoPropuesto = Number(preset.finiquitoPropuesto ?? 0) || 0;
  state.attachedFiles = [];
  const defaultCents = (typeof __BEYNORA_MX_TAX__ === "undefined" || __BEYNORA_MX_TAX__) ? DEFAULT_UMA_DAILY_CENTS : 0;
  state.umaDiariaPesos = (profile?.golden_bridge?.uma_daily_cents || defaultCents) / 100;
  return isDemo;
}
