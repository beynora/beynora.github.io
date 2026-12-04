// web/js/app.js — Orquestador delgado Beynora v0.8 (Sistema 1 Puro · Apple HIG · C = 0 bits)

import { calculateFiduciaryTax, DEFAULT_UMA_DAILY_CENTS } from "./tax_calculator.js";
import { sanitizeForensicText, detectRedFlags } from "./linter_forense.js";
import { evaluateDag, DagNode } from "./dag_engine.js";
import { canonicalizeAndHash, buildReceiptPayload, computeFileSha256, verifySealHash } from "./crypto_ots.js";
import { getPresetList, getPresetById } from "./presets.js";
import { initLanguageMeta, applyDomTranslations, t } from "./i18n.js";
import { renderNotarialSheet, renderSheetSeal, formatMxnFromCents } from "./sheet_renderer.js";
import { bindStealthAndPanic } from "./stealth_overlay.js";
import { recordAnonymousOutcome, downloadAnonymousTelemetryJson, purgeAllLocalData } from "./telemetry.js";
import {
  isInAppBrowser,
  estimateSheetCapacity,
  measureSheetOverflow,
  applySheetCapacityUi,
  bindPrePrintModal,
  buildMinuta15m,
  buildActaIt,
  copyTextToClipboard
} from "./print_guard.js";

const IS_QUINE_BUILD = typeof __BEYNORA_QUINE_BUILD__ !== "undefined" && __BEYNORA_QUINE_BUILD__;

const DEV_FALLBACK_PROFILES = IS_QUINE_BUILD ? {} : {
  corporate_labor: {
    id: "corporate_labor",
    tax_regime: "MX_LISR_93",
    recipient_authority: "Dirección General de Recursos Humanos y Mesa de Partes",
    cc_authority: "Comité de Auditoría y Aseguradora D&O",
    lipt_questions: [
      { id: "LIPT-12", marker: "LIPT_12", prompt: "¿Fuiste excluido de canales o reuniones indispensables?", legal_marker: "LIPT-12: Exclusión de Canales" },
      { id: "LIPT-13", marker: "LIPT_13", prompt: "¿Recibiste represalias o cambios unilaterales tras reportar?", legal_marker: "LIPT-13: Represalia Asimétrica" },
      { id: "LIPT-03", marker: "LIPT_03", prompt: "¿Recibes directivas verbales contradictorias sin respaldo escrito?", legal_marker: "LIPT-03: Directivas Contradictorias" },
      { id: "LIPT-07", marker: "LIPT_07", prompt: "¿Se instruye a colegas evitar comunicarse contigo?", legal_marker: "LIPT-07: Aislamiento Relacional" }
    ],
    golden_bridge: { uma_daily_cents: DEFAULT_UMA_DAILY_CENTS, rehire_clause_text: "Eligible for Rehire / Carta de Referencia Ejecutiva Sin Estigma" },
    sub_gates: [
      { id: "corporate_sox", label: "Corporativo SOX", primary_statute: "SOX 301/806, LFT Art. 51", cc_authority: "Comité de Auditoría y Aseguradora de Responsabilidad D&O", clause_text: "Resguardo fiduciario con notificación preventiva a póliza D&O." },
      { id: "pyme_stps", label: "PyME / STPS", primary_statute: "LFT Art. 51, NOM-035-STPS-2018 (multas 250-5000 UMAs) y CFCRL", cc_authority: "Inspección Federal del Trabajo (STPS) y CFCRL", clause_text: "Exhorto de cumplimiento NOM-035 y conciliación ante CFCRL." },
      { id: "public_oic", label: "Gobierno / OIC", primary_statute: "LGRA, LFTSE y Art. 1° Constitucional", cc_authority: "Órgano Interno de Control (OIC), ASF y CONAPRED", clause_text: "Notificación preventiva LGRA ante OIC." }
    ],
    popperian_questions: [
      "¿Se aplicaría esta medida a cualquier otro colaborador en igual puesto?",
      "¿Existen hechos verificables más allá de una diferencia ordinaria?",
      "¿La afectación recae sobre tu empleo, ingreso, salud o dignidad?",
      "¿Tienes al menos una prueba que otra persona pueda verificar?"
    ],
    legal_drawer: { summary_label: "Fundamentación Fiduciaria (LFT / LISR / D&O)", citations: ["Art. 51 y 53-I LFT", "Art. 93 Fracc. XIII, 95 y 96 LISR (90 UMAs/año)"] },
    kit_ventanilla: {
      guion_45s: "Buenos días. Entrego formalmente este escrito pacífico y solicito sello de recibido en mi copia. Gracias.",
      prebunks: ["No firmes renuncia en caliente", "No devuelvas insultos", "Documenta en 15 min", "Exige DvP ante CFCRL", "No extraigas datos confidenciales"],
      it_backup_checklist: ["Guarda recibos CFDI propios", "Anota folios/fechas", "Resguarda evidencia de bloqueo", "Cierra sesiones personales"]
    }
  },
  k12_school_bullying: {
    id: "k12_school_bullying",
    tax_regime: "NONE",
    recipient_authority: "Dirección del Plantel y Supervisión de Zona Escolar",
    cc_authority: "OIC / SEP y Aseguradora de Responsabilidad Civil Escolar",
    lipt_questions: [
      { id: "LIPT-42", marker: "LIPT_42", prompt: "¿Sufrió el alumno agresiones físicas en el plantel?", legal_marker: "LIPT-42: Agresión Física Reiterada" },
      { id: "LIPT-17", marker: "LIPT_17", prompt: "¿Se difundieron burlas o rumores en chats escolares?", legal_marker: "LIPT-17: Ciberacoso y Difamación" },
      { id: "LIPT-11", marker: "LIPT_11", prompt: "¿Omitió la dirección activar protocolos o recibir quejas?", legal_marker: "LIPT-11: Omisión de Deber de Cuidado" },
      { id: "LIPT-39", marker: "LIPT_39", prompt: "¿Se dañaron o sustrajeron útiles o pertenencias del menor?", legal_marker: "LIPT-39: Daño a Pertenencias" }
    ],
    golden_bridge: { uma_daily_cents: DEFAULT_UMA_DAILY_CENTS, rehire_clause_text: "Medidas Cautelares Inmediatas sin Estigma" },
    popperian_questions: [
      "¿Se toleraría esta omisión si afectara a otra familia del plantel?",
      "¿Existen pruebas verificables más allá de una nota pedagógica ordinaria?",
      "¿Compromete la integridad física o emocional del menor?",
      "¿Cuentas con al menos una evidencia verificable que respalde los hechos?"
    ],
    legal_drawer: { summary_label: "Patria Potestad, CCF 1924 y Marco Estatal", citations: ["Art. 425 y 1924 CCF + correlativo estatal", "LGDNNA Arts. 57/59 y Ley de Educación estatal"] },
    kit_ventanilla: {
      guion_45s: "Buenos días. En ejercicio de la patria potestad presento esta Cédula escolar y solicito sello de recibido en mi copia. Gracias.",
      prebunks: ["Pide acuse escrito", "Dirige gestiones a autoridad", "Documenta en 15 min", "Exige medidas sin estigma", "Conserva partes y capturas"],
      it_backup_checklist: ["Guarda capturas con fecha", "Pide copia de bitácoras", "Anota fechas y responsables", "Protege identidad del menor"]
    }
  }
};

const $ = (id) => document.getElementById(id);

let renderSeq = 0;

const state = {
  ambito: "laboral",
  subGate: "corporate_sox",
  lang: "es",
  presetId: "G-01",
  promovente: "",
  entidad: "",
  rfc: "",
  domicilio: "",
  fecha: "",
  canal: "",
  hechosOriginales: "",
  hechosSanitizados: "",
  liptMarkers: [],
  liptOtherEnabled: false,
  liptOtherText: "",
  leymannWeekly: false,
  leymannSixMonths: false,
  popperianChecks: [true, true, true, true],
  goldenBridgeAccepted: true,
  antiguedad: 3,
  salarioMensual: 30000,
  finiquitoPropuesto: 180000,
  umaDiariaPesos: DEFAULT_UMA_DAILY_CENTS / 100,
  digestSha256: "0".repeat(64),
  esValido: false
};

function activeProfile() {
  const pid = state.ambito === "laboral" ? "corporate_labor" : "k12_school_bullying";
  const compiled = globalThis.__BEYNORA_DATA__?.profiles?.[pid];
  return compiled || DEV_FALLBACK_PROFILES[pid];
}

document.addEventListener("DOMContentLoaded", () => {
  const meta = initLanguageMeta();
  state.lang = meta.code || "es";
  applyDomTranslations(state.lang);
  if (isInAppBrowser()) {
    const wb = $("webviewBanner");
    if (wb) {
      wb.textContent = `⚠️ ${t("webviewWarning")}`;
      wb.classList.remove("hidden");
    }
  }
  renderPresetPills();
  bindEvents();
  bindStealthAndPanic({ onPanicPurge: executePanicPurge });
  loadPreset("G-01");
});

function renderPresetPills() {
  const wrap = $("presetPills");
  if (!wrap) return;
  wrap.innerHTML = getPresetList()
    .map((p) => `<button type="button" class="preset-pill${p.id === state.presetId ? " active" : ""}" data-preset="${p.id}">${p.shortLabel}</button>`)
    .join("");
  wrap.querySelectorAll(".preset-pill").forEach((btn) => {
    btn.addEventListener("click", () => loadPreset(btn.dataset.preset));
  });
}

function renderProfileControls() {
  const prof = activeProfile();
  const liptWrap = $("liptContainer");
  if (liptWrap) {
    liptWrap.innerHTML = (prof.lipt_questions || [])
      .map((q) => {
        const checked = state.liptMarkers.includes(q.marker);
        return `<label class="touch-check-card${checked ? " checked" : ""}"><input type="checkbox" data-lipt="${q.marker}" ${checked ? "checked" : ""}><span>${q.prompt}</span></label>`;
      })
      .join("");
    liptWrap.querySelectorAll("input[data-lipt]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const m = cb.dataset.lipt;
        if (cb.checked && !state.liptMarkers.includes(m)) state.liptMarkers.push(m);
        if (!cb.checked) state.liptMarkers = state.liptMarkers.filter((x) => x !== m);
        cb.closest(".touch-check-card")?.classList.toggle("checked", cb.checked);
        recalculateAll();
      });
    });
  }

  const popWrap = $("popperianContainer");
  if (popWrap) {
    const qs = prof.popperian_questions || [];
    popWrap.innerHTML = qs
      .map((q, idx) => {
        const checked = Boolean(state.popperianChecks[idx]);
        return `<label class="touch-check-card${checked ? " checked" : ""}"><input type="checkbox" data-pop="${idx}" ${checked ? "checked" : ""}><span>${q}</span></label>`;
      })
      .join("");
    popWrap.querySelectorAll("input[data-pop]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const i = Number(cb.dataset.pop);
        state.popperianChecks[i] = cb.checked;
        cb.closest(".touch-check-card")?.classList.toggle("checked", cb.checked);
        recalculateAll();
      });
    });
  }

  const kitList = $("kitVentanillaList");
  if (kitList && prof.kit_ventanilla) {
    const k = prof.kit_ventanilla;
    const rows = [
      k.guion_45s && `<b>Guion 45s:</b> ${k.guion_45s}`,
      k.ruta_b_sepomex && `<b>Ruta B:</b> ${k.ruta_b_sepomex}`,
      k.anti_emboscada_regla && `<b>Anti-Emboscada:</b> ${k.anti_emboscada_regla}`,
      k.minuta_15m_plantilla && `<b>Minuta 15m:</b> ${k.minuta_15m_plantilla}`,
      k.aviso_opsec_impresion && `<b>OPSEC:</b> ${k.aviso_opsec_impresion}`
    ].filter(Boolean);
    kitList.innerHTML = rows.map((r) => `<li>${r}</li>`).join("");
  }

  [["prebunkList", prof.kit_ventanilla?.prebunks], ["itChecklist", prof.kit_ventanilla?.it_backup_checklist]].forEach(([id, items]) => {
    const el = $(id);
    if (el) el.innerHTML = (items || []).map((x) => `<li>${x}</li>`).join("");
  });
}

function loadPreset(id) {
  const p = getPresetById(id);
  state.presetId = p.id;
  state.ambito = p.ambito;
  state.subGate = p.subGate || "corporate_sox";
  state.promovente = p.promovente;
  state.entidad = p.entidad;
  state.rfc = p.rfc;
  state.domicilio = p.domicilio || "";
  state.fecha = p.fecha;
  state.canal = p.canal;
  state.hechosOriginales = p.hechos;
  state.liptMarkers = [...(p.liptMarkers || [])];
  state.liptOtherEnabled = false;
  state.liptOtherText = "";
  state.leymannWeekly = Boolean(p.leymannWeekly);
  state.leymannSixMonths = Boolean(p.leymannSixMonths);
  const qLen = activeProfile()?.popperian_questions?.length || 4;
  const fallbackChecks = Array(qLen).fill(true);
  state.popperianChecks = [...(p.popperianChecks || fallbackChecks)].slice(0, qLen);
  while (state.popperianChecks.length < qLen) state.popperianChecks.push(true);
  state.goldenBridgeAccepted = true;
  state.antiguedad = p.antiguedad;
  state.salarioMensual = p.salarioMensual;
  state.finiquitoPropuesto = p.finiquitoPropuesto;
  state.umaDiariaPesos = (activeProfile()?.golden_bridge?.uma_daily_cents || DEFAULT_UMA_DAILY_CENTS) / 100;

  document.querySelectorAll(".preset-pill").forEach((b) => b.classList.toggle("active", b.dataset.preset === p.id));
  syncInputsFromState();
  updateScopeUi();
  recalculateAll();
}

function syncInputsFromState() {
  const setVal = (id, v) => { const el = $(id); if (el) el.value = v; };
  const setChk = (id, v) => { const el = $(id); if (el) { el.checked = v; el.closest(".touch-check-card")?.classList.toggle("checked", v); } };
  [["inputPromovente", state.promovente], ["inputEntidad", state.entidad], ["inputRfc", state.rfc],
   ["inputDomicilio", state.domicilio], ["inputFecha", state.fecha], ["inputCanal", state.canal],
   ["inputHechos", state.hechosOriginales], ["inputLiptOther", state.liptOtherText],
   ["inputAntiguedad", state.antiguedad], ["inputSalario", state.salarioMensual],
   ["inputFiniquito", state.finiquitoPropuesto], ["inputUma", state.umaDiariaPesos]]
    .forEach(([id, v]) => setVal(id, v));
  $("inputLiptOther")?.classList.toggle("hidden", !state.liptOtherEnabled);
  setChk("chkLiptOther", state.liptOtherEnabled);
  setChk("chkLeymannWeekly", state.leymannWeekly);
  setChk("chkLeymannSixMonths", state.leymannSixMonths);
  setChk("chkGoldenBridge", state.goldenBridgeAccepted);
}

function updateScopeUi() {
  const isLabor = state.ambito === "laboral";
  $("btnScopeLaboral")?.classList.toggle("active", isLabor);
  $("btnScopeEscolar")?.classList.toggle("active", !isLabor);
  $("laboralSubGate")?.classList.toggle("hidden", !isLabor);
  document.querySelectorAll(".subgate-btn").forEach((b) => b.classList.toggle("active", b.dataset.subgate === state.subGate));
  $("laboralBridgeSection")?.classList.toggle("hidden", !isLabor);
  $("escolarBridgeSection")?.classList.toggle("hidden", isLabor);

  const lblProm = $("lblPromovente");
  const lblEnt = $("lblEntidad");
  if (lblProm) lblProm.textContent = isLabor ? "Tu Nombre" : "Padre / Madre / Tutor";
  if (lblEnt) lblEnt.textContent = isLabor ? "Empresa" : "Escuela";

  renderProfileControls();
}

function updateVerifySealStatus() {
  const input = $("inputVerifyHash")?.value || "";
  const out = $("verifySealResult");
  if (!out) return;
  if (!input.trim()) {
    out.textContent = "";
    return;
  }
  const res = verifySealHash(state.digestSha256, input);
  out.textContent = res.valid ? t("verifySealMatch") : t("verifySealMismatch");
}

function bindEvents() {
  [["btnScopeLaboral", "laboral"], ["btnScopeEscolar", "escolar"]].forEach(([id, scope]) =>
    $(id)?.addEventListener("click", () => { state.ambito = scope; state.liptMarkers = []; updateScopeUi(); recalculateAll(); })
  );

  document.querySelectorAll(".subgate-btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      state.subGate = btn.dataset.subgate || "corporate_sox";
      document.querySelectorAll(".subgate-btn").forEach((b) => b.classList.toggle("active", b === btn));
      recalculateAll();
    })
  );

  [["inputPromovente", "promovente"], ["inputEntidad", "entidad"], ["inputRfc", "rfc"],
   ["inputDomicilio", "domicilio"], ["inputFecha", "fecha"], ["inputCanal", "canal"],
   ["inputHechos", "hechosOriginales"], ["inputLiptOther", "liptOtherText"]]
    .forEach(([id, key]) => $(id)?.addEventListener("input", (e) => { state[key] = e.target.value; recalculateAll(); }));

  [["inputAntiguedad", "antiguedad", 0], ["inputSalario", "salarioMensual", 0],
   ["inputFiniquito", "finiquitoPropuesto", 0], ["inputUma", "umaDiariaPesos", 1]]
    .forEach(([id, key, min]) => $(id)?.addEventListener("input", (e) => {
      const val = parseFloat(e.target.value);
      state[key] = Number.isFinite(val) ? Math.max(min, val) : min;
      recalculateAll();
    }));

  [["chkLeymannWeekly", "leymannWeekly"], ["chkLeymannSixMonths", "leymannSixMonths"], ["chkGoldenBridge", "goldenBridgeAccepted"]].forEach(([id, key]) =>
    $(id)?.addEventListener("change", (e) => {
      state[key] = e.target.checked;
      e.target.closest(".touch-check-card")?.classList.toggle("checked", e.target.checked);
      recalculateAll();
    })
  );

  $("chkLiptOther")?.addEventListener("change", (e) => {
    state.liptOtherEnabled = e.target.checked;
    e.target.closest(".touch-check-card")?.classList.toggle("checked", e.target.checked);
    $("inputLiptOther")?.classList.toggle("hidden", !state.liptOtherEnabled);
    recalculateAll();
  });

  $("inputEvidenceFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    const status = $("evidenceFileHashStatus");
    if (!file) return;
    try {
      const hex = await computeFileSha256(file);
      const tag = `[SHA-256 archivo: ${hex.slice(0, 16)}]`;
      state.canal = state.canal?.trim() ? `${state.canal.replace(/\s*\[SHA-256 archivo:[^\]]*\]/g, "").trim()} ${tag}` : tag;
      if ($("inputCanal")) $("inputCanal").value = state.canal;
      if (status) status.textContent = t("fileHashAttached");
      recalculateAll();
    } catch (err) {
      if (status) status.textContent = `⚠️ ${err.message}`;
    } finally {
      e.target.value = "";
    }
  });

  $("inputVerifyHash")?.addEventListener("input", updateVerifySealStatus);

  $("btnSignAndPrint")?.addEventListener("click", () => {
    if (!state.esValido) return;
    const preDlg = $("prePrintModal");
    if (preDlg && typeof preDlg.showModal === "function") preDlg.showModal();
    else window.print();
  });

  bindPrePrintModal({
    dialogEl: $("prePrintModal"),
    btnConfirmEl: $("btnConfirmPrint"),
    btnCancelEl: $("btnCancelPrint"),
    onConfirmPrint: () => window.print()
  });

  [["btnCopyMinuta", buildMinuta15m, "minutaCopied"], ["btnCopyActaIt", buildActaIt, "actaItCopied"]].forEach(([btnId, builder, okKey]) =>
    $(btnId)?.addEventListener("click", async () => {
      const ok = await copyTextToClipboard(builder({ state, profile: activeProfile() }));
      const status = $("minutaCopyStatus");
      if (status) status.textContent = ok ? t(okKey) : t("minutaCopyError");
    })
  );

  const setPane = (pane) => {
    document.body.setAttribute("data-mobile-pane", pane);
    $("btnMobInspector")?.classList.toggle("btn-apple-primary", pane === "inspector");
    $("btnMobInspector")?.classList.toggle("btn-apple-secondary", pane !== "inspector");
    $("btnMobSheet")?.classList.toggle("btn-apple-primary", pane === "sheet");
    $("btnMobSheet")?.classList.toggle("btn-apple-secondary", pane !== "sheet");
  };
  $("btnMobInspector")?.addEventListener("click", () => setPane("inspector"));
  $("btnMobSheet")?.addEventListener("click", () => setPane("sheet"));

  const modal = $("feedbackModal");
  $("btnOpenFeedback")?.addEventListener("click", () => {
    if (modal && typeof modal.showModal === "function") modal.showModal();
  });
  $("btnCloseFeedback")?.addEventListener("click", () => modal?.close?.());
  $("btnExportTelemetry")?.addEventListener("click", () => downloadAnonymousTelemetryJson());
  $("btnSubmitFeedback")?.addEventListener("click", () => {
    recordAnonymousOutcome({
      ambito: state.ambito,
      antiguedad: state.antiguedad,
      resultadoRadicacion: document.querySelector('input[name="fbResultado"]:checked')?.value,
      respuestaPuenteOro: document.querySelector('input[name="fbRespuesta"]:checked')?.value,
      exencionArt93Aplicada: $("fbExencionCheck")?.checked ?? true
    });
    modal?.close?.();
  });

  window.addEventListener("pagehide", clearVolatileState);
}

async function recalculateAll() {
  const mySeq = ++renderSeq;
  const prof = activeProfile();
  const linterRes = sanitizeForensicText(state.hechosOriginales);
  state.hechosSanitizados = linterRes.sanitized;

  const pill = $("linterPill");
  if (pill) {
    pill.classList.toggle("active", linterRes.replacementsCount > 0);
    if (linterRes.replacementsCount > 0) pill.textContent = `✨ ${linterRes.replacementsCount} ajuste(s) forense(s)`;
  }

  const redFlags = detectRedFlags(state.hechosSanitizados);
  const rfBox = $("redFlagBox");
  if (rfBox) {
    rfBox.classList.toggle("hidden", !redFlags.length);
    rfBox.innerHTML = redFlags.map((r) => `⚠️ <b>"${r.term}"</b>: ${r.guidance}`).join("<br>");
  }

  const allMarkers = [...state.liptMarkers];
  if (state.liptOtherEnabled && state.liptOtherText?.trim()) {
    allMarkers.push(`LIPT_OTHER:${state.liptOtherText.trim()}`);
  }

  const capacity = estimateSheetCapacity({
    hechos: state.hechosSanitizados,
    markersCount: allMarkers.length,
    isLabor: state.ambito === "laboral"
  });
  const sheetEl = $("cedulaDocument");
  if (sheetEl) sheetEl.classList.toggle("sheet-compact", Boolean(capacity.shouldCompact));

  let tax = null;
  if (state.ambito === "laboral" && prof.tax_regime === "MX_LISR_93") {
    tax = calculateFiduciaryTax({
      settlementCents: Math.round(state.finiquitoPropuesto * 100),
      monthlySalaryCents: Math.round(state.salarioMensual * 100),
      tenureYears: state.antiguedad,
      umaDailyCents: Math.round(state.umaDiariaPesos * 100)
    });
    const setTxt = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    setTxt("lblFiscalExempt", formatMxnFromCents(tax.exemptAmountCents, state.lang));
    setTxt("lblFiscalTaxable", formatMxnFromCents(tax.taxableBaseCents, state.lang));
    setTxt("lblFiscalNet", formatMxnFromCents(tax.projectedNetCents, state.lang));

    const total = tax.totalSettlementCents || 1;
    const exemptPct = Math.round((tax.exemptAmountCents / total) * 100);
    const barEx = $("barExempt");
    const barTx = $("barTaxable");
    if (barEx) barEx.style.width = `${exemptPct}%`;
    if (barTx) barTx.style.width = `${100 - exemptPct}%`;
  }

  const dagEval = evaluateDag({
    profileId: prof.id,
    claimantName: state.promovente,
    entityName: state.entidad,
    evidenceChannel: state.canal,
    hasCertainDate: Boolean(state.fecha && state.fecha.trim().length >= 8),
    factDescription: state.hechosSanitizados,
    selectedMarkers: allMarkers,
    leymannWeeklyFreq: state.leymannWeekly,
    leymannSixMonths: state.leymannSixMonths,
    popperianPassed: state.popperianChecks.every(Boolean),
    fiduciaryGateActive: true,
    goldenBridgeAccepted: state.goldenBridgeAccepted
  });

  const stepMap = {
    [DagNode.Node0ObservableFact]: 1,
    [DagNode.Node1Lipt5dMarkers]: 2,
    [DagNode.Node2PopperianFilter]: 3,
    [DagNode.Node3FiduciaryGate]: 4,
    [DagNode.Node4GoldenBridge]: 4,
    [DagNode.Node5PrintedCedula]: 5
  };
  if ($("dagProgress")) $("dagProgress").textContent = `Paso ${stepMap[dagEval.currentUnlockedNode] || 1}/5`;

  state.esValido = dagEval.canEmitCedula;
  const btnSign = $("btnSignAndPrint");
  if (btnSign) btnSign.disabled = !state.esValido;

  const badge = $("integrityBadge");
  if (badge) {
    badge.className = state.esValido ? "integrity-status-badge ready" : "integrity-status-badge";
    badge.textContent = state.esValido ? t("integrityBadgeComplete", state.lang) : (dagEval.failFastReason || t("integrityBadgeIncomplete", state.lang));
  }

  renderNotarialSheet({ state, profile: prof, dagEval, tax });

  let isRealOverflow = measureSheetOverflow(sheetEl);
  if (isRealOverflow && sheetEl && !sheetEl.classList.contains("sheet-compact")) {
    sheetEl.classList.add("sheet-compact");
    isRealOverflow = measureSheetOverflow(sheetEl);
  }
  applySheetCapacityUi({
    capacity,
    isRealOverflow,
    sheetEl,
    barEl: $("sheetCapacityBar"),
    labelEl: $("sheetCapacityLabel"),
    warnEl: $("prePrintOverflowWarn"),
    confirmBtnEl: $("btnConfirmPrint")
  });

  const payload = buildReceiptPayload({
    scope: state.ambito,
    date: state.fecha,
    claimantName: state.promovente,
    entityName: state.entidad,
    evidenceChannel: state.canal,
    factsDigest: state.hechosSanitizados,
    classification: dagEval.classification,
    liptMarkers: allMarkers,
    tenureYears: state.antiguedad,
    settlementProposedCents: tax ? tax.totalSettlementCents : 0,
    exemptCents: tax ? tax.exemptAmountCents : 0
  });
  const digest = await canonicalizeAndHash(payload);
  if (mySeq !== renderSeq) return;
  state.digestSha256 = digest;
  renderSheetSeal({ digestSha256: digest, scope: state.ambito, fecha: state.fecha });
  updateVerifySealStatus();
}

function clearVolatileState() {
  renderSeq++;
  Object.assign(state, {
    promovente: "", entidad: "", rfc: "", domicilio: "", fecha: "", canal: "",
    hechosOriginales: "", hechosSanitizados: "", liptMarkers: [],
    liptOtherEnabled: false, liptOtherText: "",
    leymannWeekly: false, leymannSixMonths: false, popperianChecks: [false, false, false, false],
    goldenBridgeAccepted: true, antiguedad: 0, salarioMensual: 0, finiquitoPropuesto: 0,
    digestSha256: "0".repeat(64), esValido: false
  });
  if ($("evidenceFileHashStatus")) $("evidenceFileHashStatus").textContent = "";
  if ($("inputVerifyHash")) $("inputVerifyHash").value = "";
  syncInputsFromState();
  updateScopeUi();
  recalculateAll();
}

function executePanicPurge() {
  purgeAllLocalData();
  clearVolatileState();
}
