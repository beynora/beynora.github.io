/**
 * BEYNORA v0.8 — Automated Test Suite: Sistema 1 Features
 * Ejecutable vía: node --test tests/webapp_features.test.js
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { getPresetById } from "../web/js/presets.js";
import { sanitizeForensicText, undoLinterRule, restoreSuppressedRule, detectRedFlags, detectEmergencyTriage, evaluatePrescriptionAlert, isValidNonFutureIsoDate } from "../web/js/linter_forense.js";
import { evaluateDag } from "../web/js/dag_engine.js";
import { calculateFiduciaryTax } from "../web/js/tax_calculator.js";
import { renderNotarialSheet, renderSheetSeal, isBlankGhostState, formatMxnFromCents } from "../web/js/sheet_renderer.js";
import { encodeQrMatrix, renderQrSvg } from "../web/js/qr_svg.js";
import { t } from "../web/js/i18n.js";
import * as telemetry from "../web/js/telemetry.js";
import { canonicalizeAndHash, verifyReceiptJsonBundle, computeFileSha256, sha256Pure } from "../web/js/crypto_ots.js";
import { isInAppBrowser, estimateSheetCapacity, buildMinuta15m, buildActaIt, buildLawyerSummaryText, setPaperGeometry } from "../web/js/print_guard.js";
import { resolveSubGate } from "../web/js/events_binder.js";
import { applyPresetToState } from "../web/js/state_store.js";
import { resolveSessionViewModel, buildSpecialistGuide, getActiveCapabilities } from "../web/js/jurisdiction_resolver.js";
import { createVerifySession, verifyReceiptIntoSession, verifyHashInputInSession, verifyEvidenceFileInSession, verifyEvidenceFilesBatchInSession, compareFactsTextInSession, buildVerifyCliCommand } from "../web/js/verify_controller.js";
import { renderHistoryDesk } from "../web/js/desk_ui.js";
import { diffWordsCompact } from "../web/js/inspector_ui.js";
import { createInitialState } from "../web/js/state_store.js";
import { deriveStepReadinessFromDag } from "../web/js/wizard_controller.js";
import { translateClassification, translateSchemaName, translateSubGate, translateRuleId, translateLiptMarkers } from "../web/js/domain_labels.js";
import { computeUiTransition, preserveFocusAndSelection, buildCurrencyLabel, syncViewModelDynamicNodes } from "../web/js/view_model.js";
import { applyJurisdictionChange } from "../web/js/app.js";

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if (!globalThis.__BEYNORA_DATA__) {
  const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT_DIR, rel), "utf-8"));
  const rulesRaw = readJson("profiles/forensic_rules.json");
  globalThis.__BEYNORA_DATA__ = {
    lang: { code: "es", slug: "es-mx", jurisdiction_id: "MX", defaultJurisdiction: "MX", direction: "ltr", locale: "es_MX", currency: "MXN", page_size: "letter", prescriptionWarnDays: 45, status: "human" },
    strings: readJson("languages/es/strings.json"),
    presets: Object.values(readJson("languages/es/presets.json")),
    profiles: {
      corporate_labor: { ...readJson("profiles/corporate_labor.json"), caps: { tax: true, calc: true, itActa: true, itChk: true, liptCodes: true, subGates: true, rehire: true, isSchool: false } },
      k12_school_bullying: { ...readJson("profiles/k12_school_bullying.json"), caps: { tax: false, calc: false, itActa: false, itChk: true, liptCodes: false, subGates: false, rehire: false, isSchool: true } }
    },
    forensicRules: rulesRaw.rules || [],
    redFlagTerms: rulesRaw.red_flag_terms || [],
    emergencyTriageTerms: rulesRaw.emergency_triage_terms || [],
    guide: readJson("languages/es/guide.json")
  };
}

const VECTORS_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "receipt_v2_vectors.json");

test("Presets Esbeltos (3): G-01, G-11 y BLANK con 4 preguntas Popperianas", () => {
  assert.equal(getPresetById("G-01").id, "G-01");
  assert.equal(getPresetById("G-11").id, "G-11");
  assert.equal(getPresetById("BLANK").id, "BLANK");

  const g01 = getPresetById("G-01");
  assert.equal(g01.ambito, "laboral");
  assert.deepEqual(g01.popperianChecks, [true, true, true, true]);
  assert.equal(evaluatePrescriptionAlert({ fechaStr: g01.fecha, isLabor: true }), null);

  const g11 = getPresetById("G-11");
  assert.equal(g11.ambito, "escolar");
  assert.equal(g11.subGate, "");
  assert.deepEqual(g11.liptMarkers, ["LIPT_11", "LIPT_39"]);
  assert.equal(detectEmergencyTriage(g11.hechos, { selectedMarkers: g11.liptMarkers }).length, 0);
  assert.equal(g11.antiguedad, 0);
  assert.equal(g11.finiquitoPropuesto, 0);
  assert.deepEqual(g11.popperianChecks, [true, true, true, true]);

  const g01Future = getPresetById("G-01", new Date("2026-12-01T12:00:00Z"));
  const g01Later = getPresetById("G-01", new Date("2026-12-10T12:00:00Z"));
  assert.notEqual(g01Future.fecha, g01Later.fecha);

  const blank = getPresetById("BLANK");
  assert.equal(blank.fecha, "");
  assert.equal(blank.antiguedad, 0);
  assert.equal(blank.salarioMensual, 0);
  assert.equal(blank.finiquitoPropuesto, 0);
  assert.equal(blank.liptMarkers.length, 0);
  const stBlank = createInitialState({ code: "es", defaultJurisdiction: "MX" });
  applyPresetToState(stBlank, blank, globalThis.__BEYNORA_DATA__.profiles.corporate_labor, resolveSubGate);
  assert.deepEqual(stBlank.popperianChecks, [null, null, null, null]);
});

test("QR SVG Offline GF(256): Genera matriz V4/V5 limpia con payload texto plano auto-legible", () => {
  const shortText = "BEYNORA v2 | 2026-10-15 | laboral | SHA256:8f4e2a9b1c0d3e4f5a6b7c8d9e0f1a2b";
  const m4 = encodeQrMatrix(shortText);
  assert.equal(m4.length, 33);
  assert.equal(m4[25][8], true);

  const longText = "BEYNORA v1 | corporate_labor | 2026-10-15 | SHA256:8f4e2a9b1c0d3e4f5a6b7c8d9e0f1a2b";
  const m5 = encodeQrMatrix(longText);
  assert.equal(m5.length, 37);
  assert.equal(m5[29][8], true);

  const svg = renderQrSvg(shortText);
  assert.ok(svg.startsWith("<svg "));
  assert.ok(svg.includes('<path d="M'));
  assert.ok(!svg.includes("http://") && !svg.includes("https://"));
});

test("Telemetry RAM-Only: Sin persistencia de borradores sensibles", () => {
  assert.equal(typeof telemetry.saveLocalCase, "undefined");
  assert.equal(typeof telemetry.recordAnonymousOutcome, "function");
  assert.equal(typeof telemetry.exportAnonymousTelemetry, "function");
  assert.equal(typeof telemetry.purgeAllLocalData, "function");
});

test("Linter Forense y Red-Flags: Neutraliza reglas y alerta términos débiles", () => {
  const input = "El supervisor es un desgraciado, me quieren correr por envidia y todos son iguales.";
  const res = sanitizeForensicText(input);
  assert.equal(res.replacementsCount, 3);
  assert.ok(!res.sanitized.includes("desgraciado"));
  assert.ok(res.sanitized.includes("actos específicos atribuibles a personas identificadas"));

  const rf = detectRedFlags("Siempre actúa como narcisista.");
  assert.equal(rf.length, 2);
});

test("i18n SSOT ES y PrintGuard (WebView, Capacidad 1 Hoja, Minuta 15m)", () => {
  assert.ok(t("sheetTitleLaboral").length > 5);
  assert.ok(t("stampBoxTitle").length > 3);
  assert.ok(t("btnStealth").length > 3);
  assert.ok(t("webviewWarning").length > 10);
  assert.ok(t("iframeBlockedWarning").length > 5);
  assert.ok(t("missingSalaryIsr").length > 3);

  assert.equal(isInAppBrowser("Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Mobile/15E148 WhatsApp/24.1"), true);
  assert.equal(isInAppBrowser("Mozilla/5.0 (Linux; Android 13; Pixel 7 wv) AppleWebKit/537.36 Instagram"), true);
  assert.equal(isInAppBrowser("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36"), false);

  const capShort = estimateSheetCapacity({ hechos: "Incidente breve", markersCount: 1, isLabor: true });
  const capLong = estimateSheetCapacity({ hechos: "A".repeat(950), markersCount: 2, isLabor: true });
  const capNewlines = estimateSheetCapacity({ hechos: "Hecho.\n".repeat(12), markersCount: 1, isLabor: true });
  assert.equal(capShort.shouldCompact, false);
  assert.equal(capLong.shouldCompact, true);
  assert.equal(capNewlines.shouldCompact, true);

  const minuta = buildMinuta15m({
    state: { fecha: "2026-10-15", promovente: "Ana Ruiz", entidad: "Empresa X", digestSha256: "abcdef1234567890" },
    profile: { kit_ventanilla: { minuta_15m_plantilla: "No he renunciado." } }
  });
  assert.ok(minuta.includes("Ana Ruiz") && minuta.includes("No he renunciado."));

  const actaIt = buildActaIt({
    state: { fecha: "2026-10-15", promovente: "Ana Ruiz", entidad: "Empresa X", digestSha256: "abcdef1234567890" },
    profile: {}
  });
  assert.ok(actaIt.includes("Ana Ruiz") && actaIt.includes("Empresa X") && actaIt.includes("Laptop"));
});

test("v0.9 Triage de Emergencia, Prescripción Art. 518 LFT y Guardia Monotónica renderSeq", () => {
  const em = detectEmergencyTriage("Hubo amenaza de muerte ayer.", { selectedMarkers: ["LIPT_42"] });
  assert.ok(em.some((e) => e.id === "EM_LIPT42_PHYSICAL"));
  assert.ok(em.some((e) => e.id === "EM_SEVERE_THREAT"));
  assert.ok(detectEmergencyTriage("Hubo golpeó y fractura grave.").some((e) => e.id === "EM_PHYSICAL_VIOLENCE"));
  assert.equal(detectEmergencyTriage("Exclusión de juntas semanales.").length, 0);

  const rxPast = evaluatePrescriptionAlert({
    fechaStr: "2026-01-10",
    isLabor: true,
    now: new Date("2026-03-10T12:00:00Z")
  });
  assert.equal(rxPast?.type, "prescription_warn");
  assert.ok(rxPast.daysElapsed >= 45);

  const rxFuture = evaluatePrescriptionAlert({
    fechaStr: "2027-01-10",
    isLabor: true,
    now: new Date("2026-12-04T12:00:00Z")
  });
  assert.equal(rxFuture?.type, "future_error");

  const rxSchool = evaluatePrescriptionAlert({
    fechaStr: "2026-01-10",
    isLabor: false,
    now: new Date("2026-12-04T12:00:00Z")
  });
  assert.equal(rxSchool, null);

  let renderSeq = 0;
  let committed = "";
  const commitIfCurrent = (seq, digest) => {
    if (seq !== renderSeq) return false;
    committed = digest;
    return true;
  };
  const s1 = ++renderSeq;
  const s2 = ++renderSeq;
  assert.equal(commitIfCurrent(s1, "stale_digest"), false);
  assert.equal(commitIfCurrent(s2, "fresh_digest"), true);
  assert.equal(committed, "fresh_digest");
});

test("v0.9.2 D-60 & D-61: Abstención neto sin salario base y veto de fechas futuras/inválidas en DAG", () => {
  const taxNoSal = calculateFiduciaryTax({
    settlementCents: 18_000_000,
    monthlySalaryCents: 0,
    tenureYears: 3,
    umaDailyCents: 11731
  });
  assert.equal(taxNoSal.missingSalaryBasis, true);

  const ids = new Map([["sheetGoldenBridge", { innerHTML: "" }]]);
  const prevDoc = globalThis.document;
  globalThis.document = {
    getElementById: (id) => ids.get(id) || null,
    querySelector: () => null
  };
  try {
    renderNotarialSheet({
      state: { ambito: "laboral", lang: "es", fecha: "2026-12-01", hechosSanitizados: "Hecho verificable", liptMarkers: ["LIPT_12"], goldenBridgeAccepted: true },
      profile: { golden_bridge: { rehire_clause_text: "Eligible for Rehire" } },
      dagEval: { classification: "PreventiveEarlyWarning" },
      tax: taxNoSal
    });
  } finally {
    globalThis.document = prevDoc;
  }
  const bridgeHtml = ids.get("sheetGoldenBridge").innerHTML;
  assert.ok(bridgeHtml.includes("ISR sujeto a sueldo mensual base"), "Debe aclarar ISR sujeto a sueldo");
  assert.ok(!bridgeHtml.includes("neto:"), "No debe imprimir neto 100% bruto cuando falta salario");
  assert.equal(formatMxnFromCents(10000, "es"), "$100.00");

  const refNow = new Date("2026-12-04T12:00:00Z");
  assert.equal(isValidNonFutureIsoDate("2026-12-04", refNow), true);
  assert.equal(isValidNonFutureIsoDate("2026-12-05", refNow), false);
  assert.equal(isValidNonFutureIsoDate("2026-02-30", refNow), false);
  assert.equal(isValidNonFutureIsoDate("2026-12", refNow), false);

  const futureDag = evaluateDag({
    claimantName: "Ana Ruiz",
    entityName: "Empresa SA",
    evidenceChannel: "Correo",
    hasCertainDate: isValidNonFutureIsoDate("2027-01-15", refNow),
    factDescription: "Suspensión unilateral sin causa registrada en minuta.",
    selectedMarkers: ["LIPT_12"],
    popperianPassed: true,
    goldenBridgeAccepted: true
  });
  assert.equal(futureDag.canEmitCedula, false);
});

test("v0.9.2 D-62 & D-64: Paridad hexadecimal compartida Rust<->JS y verificador offline JSON", async () => {
  const vectors = JSON.parse(fs.readFileSync(VECTORS_PATH, "utf-8"));
  assert.ok(vectors.length >= 2);
  for (const v of vectors) {
    const actual = await canonicalizeAndHash(v.receipt);
    assert.equal(actual, v.expected_sha256, `Divergencia en vector ${v.id}`);
  }

  const v0 = vectors[0];
  const validBundle = JSON.stringify({ sha256: v0.expected_sha256, receipt: v0.receipt });
  const okRes = await verifyReceiptJsonBundle(validBundle, `BEYNORA v2 | 2026-12-01 | laboral | SHA256:${v0.expected_sha256.slice(0, 32)}`);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.status, "valid");

  const tamperedReceipt = { ...v0.receipt, settlement_proposed_cents: v0.receipt.settlement_proposed_cents + 100 };
  const tamperedRes = await verifyReceiptJsonBundle(JSON.stringify({ sha256: v0.expected_sha256, receipt: tamperedReceipt }));
  assert.equal(tamperedRes.ok, false);
  assert.equal(tamperedRes.status, "tampered");

  const mismatchRes = await verifyReceiptJsonBundle(validBundle, "abcdef1234567890");
  assert.equal(mismatchRes.ok, false);
  assert.equal(mismatchRes.status, "mismatch");

  const invalidRes = await verifyReceiptJsonBundle("{not-json");
  assert.equal(invalidRes.ok, false);
  assert.equal(invalidRes.status, "invalid");
});

test("v1.0.0 SLICE-76: Régimen fiscal declarativo no-MX y formato moneda multi-país", () => {
  const prevData = globalThis.__BEYNORA_DATA__;
  const prevDoc = globalThis.document;
  globalThis.__BEYNORA_DATA__ = {
    lang: { code: "en-us", locale: "en_US", currency: "USD" }
  };
  assert.equal(formatMxnFromCents(125000, "en-us"), "$1,250.00");
  globalThis.__BEYNORA_DATA__ = {
    lang: { code: "fr-fr", locale: "fr_FR", currency: "EUR" }
  };
  const frFmt = formatMxnFromCents(125000, "fr-fr");
  assert.ok(frFmt.endsWith("€") && !frFmt.startsWith("€"), `EUR FR debe ir posfijo: ${frFmt}`);

  const bridgeBox = { innerHTML: "" };
  const fgBox = { innerHTML: "" };
  globalThis.document = {
    getElementById: (id) => (id === "sheetGoldenBridge" ? bridgeBox : id === "fiduciaryGateBox" ? fgBox : null),
    querySelector: () => null
  };
  try {
    renderNotarialSheet({
      state: { ambito: "laboral", lang: "en-us", fecha: "2026-12-01", hechosSanitizados: "Written retaliation notice.", liptMarkers: ["LIPT_12"], goldenBridgeAccepted: true, gardenLeaveAccepted: false },
      profile: {
        tax_regime: "US_IRC_104_GUIDANCE",
        golden_bridge: {
          bridge_title: "PRESERVATION, ANTI-RETALIATION & RESOLUTION:",
          rehire_clause_text: "Neutral Reference clause",
          garden_leave_enabled: true,
          bridge_sheet_text: "Demand anti-retaliation hold preserving EEOC/SEC/NLRB rights.{guidance}{rehire}",
          tax_guidance_text: "Private guidance (not printed): Confirm IRC §104(a)(2) tax treatment with counsel."
        }
      },
      dagEval: { classification: "PreventiveEarlyWarning" },
      tax: { missingSalaryBasis: true, totalSettlementCents: 18_000_000, exemptAmountCents: 0 }
    });
  } finally {
    globalThis.document = prevDoc;
    globalThis.__BEYNORA_DATA__ = prevData;
  }
  assert.ok(bridgeBox.innerHTML.includes("EEOC/SEC/NLRB"));
  assert.ok(!bridgeBox.innerHTML.includes("IRC §104(a)(2)"), "Guía fiscal privada no debe imprimirse en hoja");
  assert.ok(!bridgeBox.innerHTML.includes("Neutral Reference"), "Desmarcar Rehire/Garden Leave debe omitir cláusula");
  assert.ok(!bridgeBox.innerHTML.includes("LFT") && !bridgeBox.innerHTML.includes("LISR") && !bridgeBox.innerHTML.includes("CFCRL"));
});

test("v3.0.0 Universal vs Overlay, Plazos por subGate, Triage Scoped y Guía Especialista", () => {
  const prevData = globalThis.__BEYNORA_DATA__;
  try {
    const langRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "languages");
    const usLab = JSON.parse(fs.readFileSync(path.join(langRoot, "en-us", "profiles", "corporate_labor.json"), "utf-8"));
    const strEn = JSON.parse(fs.readFileSync(path.join(langRoot, "en-us", "strings.json"), "utf-8"));
    const guideEn = JSON.parse(fs.readFileSync(path.join(langRoot, "en-us", "guide.json"), "utf-8"));
    const guideFr = JSON.parse(fs.readFileSync(path.join(langRoot, "fr-fr", "guide.json"), "utf-8"));
    const guideHe = JSON.parse(fs.readFileSync(path.join(langRoot, "he-il", "guide.json"), "utf-8"));
    const mockData = {
      lang: { code: "en-us", slug: "en-us", jurisdiction_id: "US", defaultJurisdiction: "UNIVERSAL", status: "draft_legal_review", page_size: "letter", locale: "en_US", currency: "USD", prescriptionWarnDays: 150 },
      strings: strEn,
      guide: guideEn,
      profiles: { corporate_labor: usLab, k12_school_bullying: {} },
      emergencyTriageTerms: [
        { id: "EM_SEXUAL_ABUSE", scopes: ["laboral"], pattern_terms: ["sexual harassment"], guidance: "EEOC / 911" },
        { id: "EM_CHILD_ABUSE", scopes: ["escolar"], pattern_terms: ["sexual harassment"], guidance: "Childhelp / 911" },
        { id: "EM_SEVERE_THREAT", scopes: ["all"], pattern_terms: ["death threat"], guidance: "Call 911" }
      ]
    };
    globalThis.__BEYNORA_DATA__ = mockData;

    const vUniv = resolveSessionViewModel({ data: mockData, ambito: "laboral" });
    assert.equal(vUniv.isUniversal, true);
    assert.equal(vUniv.status, "universal_ready");
    assert.equal(vUniv.paperSize, "A4");
    assert.equal(vUniv.prescriptionWarnDays, 60);
    assert.ok(!JSON.stringify(vUniv.profile.sub_gates).includes("SOX"));

    const vUsFed = resolveSessionViewModel({ data: mockData, jurisdictionId: "US", ambito: "laboral", subGateId: "federal_merit" });
    assert.equal(vUsFed.isUniversal, false);
    assert.equal(vUsFed.prescriptionWarnDays, 35);
    assert.equal(vUsFed.activeSubGate.insurance_policy_type, "");
    assert.equal(vUsFed.bannerMode, "draft");

    const rxFed = evaluatePrescriptionAlert({ fechaStr: "2026-10-25", isLabor: true, now: new Date("2026-12-04T12:00:00Z"), warnDays: vUsFed.prescriptionWarnDays });
    assert.equal(rxFed?.type, "prescription_warn");
    assert.equal(rxFed?.warnDays, 35);

    const triLabor = detectEmergencyTriage("Death threat and sexual harassment reported.", { ambito: "laboral", rules: mockData.emergencyTriageTerms });
    assert.deepEqual(triLabor.map((x) => x.id), ["EM_SEXUAL_ABUSE", "EM_SEVERE_THREAT"]);

    const triSchool = detectEmergencyTriage("Sexual harassment in class.", { ambito: "escolar", rules: mockData.emergencyTriageTerms });
    assert.deepEqual(triSchool.map((x) => x.id), ["EM_CHILD_ABUSE"]);

    const gUsPub = buildSpecialistGuide({ langCode: "en-us", jurisdictionId: "US", ambito: "laboral", subGateId: "federal_merit" });
    assert.ok(gUsPub.freeRoute.includes("45-day"));
    const gFrSch = buildSpecialistGuide({ langCode: "fr-fr", jurisdictionId: "FR", ambito: "escolar", guidePack: guideFr });
    assert.ok(gFrSch.freeRoute.includes("3018"));
    const gIlPriv = buildSpecialistGuide({ langCode: "he-il", jurisdictionId: "IL", ambito: "laboral", guidePack: guideHe });
    assert.ok(gIlPriv.freeRoute.includes("1202/1203"));

    const paperA4 = setPaperGeometry("A4");
    assert.equal(paperA4.w, "210mm");
    const paperLetter = setPaperGeometry("letter");
    assert.equal(paperLetter.w, "215.9mm");
  } finally {
    globalThis.__BEYNORA_DATA__ = prevData;
  }
});

test("v1.0.1 SLICE-81/85/86: Presets en arreglo ordenado, defaultSubGate FR/HE, prescriptionWarnDays multi-país y errores localizados", async () => {
  const prevData = globalThis.__BEYNORA_DATA__;
  try {
    globalThis.__BEYNORA_DATA__ = {
      lang: { code: "fr-fr", locale: "fr_FR", currency: "EUR", prescriptionWarnDays: 300, status: "draft_legal_review" },
      strings: { errFileInv: "Fichier invalide.", errFileBig: "Le fichier dépasse 25 Mo.", rx: "Délai ({d}j)" },
      presets: [
        { id: "G-01", shortLabel: "Travail", ambito: "laboral" },
        { id: "G-11", shortLabel: "École", ambito: "escolar" },
        { id: "BLANK", shortLabel: "+ Cas vierge", ambito: "laboral" }
      ]
    };
    assert.equal(getPresetById("G-01").shortLabel, "Travail");
    assert.equal(getPresetById("G-11").shortLabel, "École");
    assert.equal(getPresetById("BLANK").shortLabel, "+ Cas vierge");
    const s1 = {};
    applyPresetToState(s1, { id: "BLANK", ambito: "laboral" }, { sub_gates: [{ id: "enterprise_cse" }, { id: "pme_inspection" }] }, resolveSubGate);
    assert.equal(s1.subGate, "enterprise_cse");
    const s2 = {};
    applyPresetToState(s2, { id: "BLANK", ambito: "laboral" }, { sub_gates: [{ id: "corp_board" }] }, resolveSubGate);
    assert.equal(s2.subGate, "corp_board");

    // 100 días < umbral FR (300d): sin alerta; 320 días >= 300d: activa alerta localizada FR
    const okFr = evaluatePrescriptionAlert({ fechaStr: "2026-08-26", isLabor: true, now: new Date("2026-12-04T12:00:00Z") });
    assert.equal(okFr, null);
    const warnFr = evaluatePrescriptionAlert({ fechaStr: "2026-01-10", isLabor: true, now: new Date("2026-12-04T12:00:00Z") });
    assert.equal(warnFr?.type, "prescription_warn");
    assert.equal(warnFr?.warnDays, 300);

    await assert.rejects(() => computeFileSha256(null), { message: "Fichier invalide." });
  } finally {
    globalThis.__BEYNORA_DATA__ = prevData;
  }
});

test("v2.0.0 Paridad UI: Acta IT editable, resumen anónimo y catálogo 45 conductas", () => {
  const actaCustom = buildActaIt({
    state: { fecha: "2026-10-15", promovente: "Ana", entidad: "Corp", digestSha256: "abc123456789", actaFolios: "4 hojas", actaAnexos: "2 USB", actaObservaciones: "Todo intacto" },
    profile: {}
  });
  assert.ok(actaCustom.includes("4 hojas") && actaCustom.includes("2 USB") && actaCustom.includes("Todo intacto"));

  assert.equal(typeof telemetry.getAnonymousTelemetrySummary, "function");
  const summary = telemetry.getAnonymousTelemetrySummary();
  assert.equal(summary.count, 0);

  const profPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "profiles", "corporate_labor.json");
  const corp = JSON.parse(fs.readFileSync(profPath, "utf-8"));
  assert.equal(corp.lipt_catalog.length, 45);
});

test("v3.2.0 Fase A: Modo 3 aislado (v3 attached_files), undo Linter, buildLawyerSummaryText sin claves crudas y Capabilities", async () => {
  const res = sanitizeForensicText("El supervisor es un idiota ante todos.");
  assert.equal(res.wasModified, true);
  const restored = undoLinterRule(res.sanitized, res.alerts[0]);
  assert.ok(restored.includes("es un idiota"));

  const sumTxt = buildLawyerSummaryText({
    state: {
      ambito: "laboral",
      promovente: "Ana",
      entidad: "Corp",
      fecha: "2026-12-01",
      canal: "Correo",
      hechosSanitizados: "Hechos verificables completos",
      liptMarkers: ["LIPT_12"],
      leymannWeekly: true,
      antiguedadAnios: 3,
      antiguedadMeses: 2,
      finiquitoPropuesto: 120000,
      attachedFiles: [{ name: "a.pdf", size: 100, sha256: "a".repeat(64) }],
      digestSha256: "b".repeat(64)
    },
    view: { isUniversal: false, nativeJurisdiction: "MX", currency: "MXN", locale: "es_MX", capabilities: { tax: true } },
    tax: { missingSalaryBasis: false, exemptAmountCents: 3_000_000, projectedNetCents: 11_000_000, totalSettlementCents: 12_000_000 }
  });
  for (const rawKey of ["lblMarkers", "chkFreqWeek", "lblFacts", "lblProof", "lblYears", "lblProposal", "tenureFmt", "filesAttachedFmt"]) {
    assert.ok(!sumTxt.includes(rawKey), `Clave cruda ${rawKey} filtrada en resumen abogado`);
  }

  const fileBytes = new TextEncoder().encode("hello world");
  const fileHash = "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9";
  const vectors = JSON.parse(fs.readFileSync(VECTORS_PATH, "utf-8"));
  const v3Vec = vectors.find((v) => v.receipt.schema === "beynora.receipt.v3");
  assert.ok(v3Vec);
  const session = createVerifySession();
  const rLoad = await verifyReceiptIntoSession(session, JSON.stringify({ sha256: v3Vec.expected_sha256, receipt: v3Vec.receipt }));
  assert.equal(rLoad.ok, true);
  assert.equal(session.attachedFiles.length, 1);

  const matchRes = await verifyEvidenceFileInSession(session, { name: "correo.eml", size: 11, arrayBuffer: async () => fileBytes.buffer });
  assert.equal(matchRes.ok, true);
  const missRes = await verifyEvidenceFileInSession(session, { name: "otro.eml", size: 4, arrayBuffer: async () => new TextEncoder().encode("diff").buffer });
  assert.equal(missRes.ok, false);
  assert.equal(missRes.status, "mismatch");

  const blankSession = createVerifySession();
  const noReceiptRes = await verifyEvidenceFileInSession(blankSession, { name: "x.pdf", size: 11, arrayBuffer: async () => fileBytes.buffer });
  assert.equal(noReceiptRes.ok, false);
  assert.equal(noReceiptRes.status, "missing_receipt");
  assert.notEqual(noReceiptRes.computedSha256, "");
  assert.equal(fileHash.length, 64);

  const capsUnivSchool = getActiveCapabilities({ caps: { tax: true, calc: false, itActa: false, itChk: true, liptCodes: false, subGates: false, rehire: false, isSchool: true } }, "escolar", "UNIVERSAL");
  assert.deepEqual(capsUnivSchool, { tax: false, calc: false, itActa: false, itChk: true, liptCodes: false, subGates: false, rehire: false, isSchool: true });
});

test("v3.3.0 Ghost State BLANK honesto, Modo 3 sin fallback a Modo 1, Linter restore y anti-pseudorreplicación", () => {
  const st = createInitialState({ code: "es", defaultJurisdiction: "MX" });
  assert.equal(st.entryView, "entry");
  assert.equal("step3Visited" in st, false, "step3Visited legacy v4 debe estar eliminado");
  assert.equal(isBlankGhostState(st), true);

  assert.deepEqual(st.popperianChecks, [null, null, null, null]);

  const readinessBlank = deriveStepReadinessFromDag({
    state: st,
    dagEval: { canEmitCedula: false, blockingReasons: ["x"], nodeCompleted: [false, false, false, true, true], popperianUnanswered: true },
    hasValidDate: false
  });
  assert.deepEqual(readinessBlank.stepsDone, [false, false, false, false], "BLANK no debe marcar Paso 3 en verde");
  assert.equal(readinessBlank.completedCount, 0);

  const g01ReadyDag = evaluateDag({
    claimantName: "Ana",
    entityName: "Corp",
    evidenceChannel: "Correo",
    hasCertainDate: true,
    factDescription: "Hechos verificables en acta oficial.",
    selectedMarkers: ["LIPT_12"],
    popperianPassed: true,
    popperianUnanswered: false
  });
  const readinessComplete = deriveStepReadinessFromDag({
    state: { promovente: "Ana", entidad: "Corp" },
    dagEval: g01ReadyDag,
    hasValidDate: true
  });
  assert.deepEqual(readinessComplete.stepsDone, [true, true, true, true], "DAG completo debe marcar 4/4 directamente sin banderas artificiales");
  assert.equal(readinessComplete.completedCount, 4);

  // Modo 3 sin recibo jamás acepta SHA-256 de Modo 1
  const s3 = createVerifySession();
  const isoRes = verifyHashInputInSession(s3, "a".repeat(32), "a".repeat(64));
  assert.equal(isoRes.ok, false);
  assert.equal(isoRes.status, "missing_receipt");

  // Reactivar ajuste de linter de forma reversible
  const nextSup = restoreSuppressedRule(["RULE_A", "RULE_B"], "RULE_A");
  assert.deepEqual(nextSup, ["RULE_B"]);

  // Telemetría excluye isDemo en mock localStorage
  const store = new Map();
  const prevLs = globalThis.localStorage;
  globalThis.localStorage = {
    get length() { return store.size; },
    key: (i) => Array.from(store.keys())[i] ?? null,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k)
  };
  try {
    const rDemo = telemetry.recordAnonymousOutcome({ ambito: "laboral", subGate: "corporate_sox", canal: "Correo", isDemo: true });
    assert.equal(rDemo.excludedDemo, true);
    assert.equal(telemetry.getAnonymousTelemetrySummary().count, 0);

    const rReal = telemetry.recordAnonymousOutcome({ ambito: "laboral", subGate: "pyme_stps", canal: "correo@privado.com", isDemo: false });
    assert.equal(rReal.excludedDemo, false);
    const sum = telemetry.getAnonymousTelemetrySummary();
    assert.equal(sum.count, 1);
    assert.equal(sum.entries[0].subGate, "pyme_stps");
    assert.equal("canal" in sum.entries[0], false, "Telemetría no debe persistir PII en canal");
  } finally {
    globalThis.localStorage = prevLs;
  }

  // renderSheetSeal con isGhost=true deja '—' y limpia QR
  const mockEls = new Map([["sheetSha256", { textContent: "abc" }], ["sheetQrContainer", { innerHTML: "<svg></svg>" }]]);
  const prevDoc = globalThis.document;
  globalThis.document = { getElementById: (id) => mockEls.get(id) || null };
  try {
    renderSheetSeal({ digestSha256: "f".repeat(64), scope: "laboral", fecha: "", isGhost: true });
  } finally {
    globalThis.document = prevDoc;
  }
  assert.equal(mockEls.get("sheetSha256").textContent, "—");
  assert.equal(mockEls.get("sheetQrContainer").innerHTML, "");

  // Borrador parcial MX con monto propuesto 0 no debe mostrar "$0.00 exentos de $0.00"
  const bridgeZeroEl = { innerHTML: "" };
  globalThis.document = {
    getElementById: (id) => (id === "sheetGoldenBridge" ? bridgeZeroEl : null),
    querySelector: () => null
  };
  try {
    renderNotarialSheet({
      state: { presetId: "BLANK", ambito: "laboral", lang: "es", promovente: "Ana", hechosSanitizados: "", liptMarkers: [], goldenBridgeAccepted: true, gardenLeaveAccepted: true, finiquitoPropuesto: 0, salarioMensual: 0 },
      profile: { tax_regime: "MX_LISR_93", golden_bridge: { rehire_clause_text: "Sin estigma" } },
      dagEval: { classification: "PreventiveEarlyWarning" },
      tax: { missingSalaryBasis: true, totalSettlementCents: 0, exemptAmountCents: 0 }
    });
  } finally {
    globalThis.document = prevDoc;
  }
  assert.equal(bridgeZeroEl.innerHTML.includes("exentos de"), false, "Borrador parcial con 0 no debe imprimir '$0.00 exentos de'");
  assert.equal(bridgeZeroEl.innerHTML.includes("$0.00"), false, "Borrador parcial con 0 no debe imprimir '$0.00'");
  assert.ok(bridgeZeroEl.innerHTML.includes("monto sujeto a liquidación"), "Debe usar redacción sin monto b5NoAmount");
});

test("v3.4.0 domain_labels, view_model Single-Writer, preservación de foco y sync UNIVERSAL<->NATIVE", () => {
  assert.equal(translateClassification("SystematicLipt5dAccredited").includes("Systematic"), false);
  assert.equal(translateSchemaName("beynora.receipt.v3").includes("BEYNORA.RECEIPT"), false);
  assert.equal(translateRuleId("RULE_INSULT_SUPERVISOR", "ad_hominem").includes("RULE_"), false);
  assert.equal(translateSubGate("corporate_sox").includes("_"), false);
  const mkHuman = translateLiptMarkers(["LIPT_12"], "laboral", { corporate_labor: { lipt_questions: ["q1|12|A|Aislamiento sistemático|m"] } });
  assert.ok(mkHuman.includes("Aislamiento"));

  const t1 = computeUiTransition({ entryView: "entry", mode: "cedula", mobilePane: "inspector", step: 1 }, { mode: "delivery", mobilePane: "sheet" });
  assert.equal(t1.entryView, "workspace");
  assert.equal(t1.mobilePane, "inspector", "En delivery mobilePane debe volver a inspector");
  const t2 = computeUiTransition(t1, { mode: "cedula", step: 3 });
  assert.equal(t2.step, 3);

  let focused = false;
  let selArgs = null;
  const mockInput = {
    id: "inputPromovente",
    selectionStart: 3,
    selectionEnd: 5,
    selectionDirection: "forward",
    focus: () => { focused = true; },
    setSelectionRange: (...a) => { selArgs = a; }
  };
  const fakeDoc = {
    activeElement: mockInput,
    getElementById: (id) => (id === "inputPromovente" ? mockInput : null)
  };
  const fakeRoot = {
    ownerDocument: fakeDoc,
    contains: (el) => el === mockInput
  };
  preserveFocusAndSelection(fakeRoot, () => {
    fakeDoc.activeElement = null;
  });
  assert.equal(focused, true);
  assert.deepEqual(selArgs, [3, 5, "forward"]);

  assert.equal(buildCurrencyLabel({ currency: "NONE" }), "Moneda local");
  assert.equal(buildCurrencyLabel({ currency: "USD" }), "USD");

  const st = { isDemoCase: true, jurisdictionId: "UNIVERSAL", subGate: "", gardenLeaveAccepted: false, paperSize: "A4" };
  applyJurisdictionChange("NATIVE", st, () => ({
    capabilities: { calc: true, subGates: true, rehire: true },
    profile: { sub_gates: [{ id: "private_eeoc" }], golden_bridge: { garden_leave_enabled: true } },
    paperSize: "letter"
  }));
  assert.equal(st.gardenLeaveAccepted, true, "Cambiar a NATIVE US debe resincronizar gardenLeaveAccepted");
  assert.equal(st.subGate, "private_eeoc");

  const mxProf = { tax_regime: "MX_LISR_93", caps: { tax: true, calc: true, itActa: true, subGates: true } };
  assert.equal(getActiveCapabilities(mxProf, "laboral", "MX", { tax_mode: "NONE" }).tax, false, "tax_mode NONE debe apagar motor fiscal");
  assert.equal(getActiveCapabilities(mxProf, "laboral", "MX", { tax_mode: "GUIDANCE_ONLY" }).tax, false, "tax_mode GUIDANCE_ONLY debe apagar motor fiscal");
  assert.equal(getActiveCapabilities(mxProf, "laboral", "MX", { tax_mode: "MX_LISR_93" }).tax, true, "tax_mode MX_LISR_93 debe mantener motor fiscal");

  const domTags = { unitSalaryTag: { textContent: "" }, unitProposalTag: { textContent: "" } };
  syncViewModelDynamicNodes({
    $: (id) => domTags[id] || null,
    state: { ambito: "laboral", subGate: "" },
    view: { currency: "NONE", profile: {}, capabilities: { calc: true, tax: false, subGates: false } }
  });
  assert.equal(domTags.unitSalaryTag.textContent.includes("MXN"), false, "UNIVERSAL no debe filtrar MXN en salario");
  assert.equal(domTags.unitProposalTag.textContent.includes("MXN"), false, "UNIVERSAL no debe filtrar MXN en total");
});

test("v4.0.0 Fase B1+B2: Batch multi-archivo, comparador relato exacto, CLI, diffWordsCompact, fail-closed y public_oic GUIDANCE_ONLY", async () => {
  const vectors = JSON.parse(fs.readFileSync(VECTORS_PATH, "utf-8"));
  const v3Vec = vectors.find((v) => v.receipt.schema === "beynora.receipt.v3");
  assert.ok(v3Vec);

  const session = createVerifySession();
  const rLoad = await verifyReceiptIntoSession(session, JSON.stringify({ sha256: v3Vec.expected_sha256, receipt: v3Vec.receipt }), "", "recibo_caso.json");
  assert.equal(rLoad.ok, true);
  assert.equal(buildVerifyCliCommand(session.receiptFileName), 'beynora-core --verify-receipt "recibo_caso.json"');

  const okBytes = new TextEncoder().encode("hello world");
  const badBytes = new TextEncoder().encode("tampered-file");
  const batchRes = await verifyEvidenceFilesBatchInSession(session, [
    { name: "correo.eml", size: 11, arrayBuffer: async () => okBytes.buffer },
    { name: "otro.pdf", size: 13, arrayBuffer: async () => badBytes.buffer }
  ]);
  assert.equal(batchRes.total, 2);
  assert.equal(batchRes.matchedCount, 1);
  assert.equal(batchRes.mismatchedCount, 1);
  assert.equal(batchRes.ok, false);
  assert.equal(session.matchedFileHashes.size, 1);

  const factsExact = compareFactsTextInSession(session, `  ${v3Vec.receipt.facts_digest} \r\n`);
  assert.equal(factsExact.ok, true);
  assert.equal(factsExact.status, "exact_match");
  const factsBad = compareFactsTextInSession(session, "Relato adulterado");
  assert.equal(factsBad.ok, false);
  assert.equal(factsBad.status, "mismatch");

  const tampered = JSON.parse(JSON.stringify(v3Vec.receipt));
  tampered.claimant_name = "Nombre Alterado";
  const failRes = await verifyReceiptIntoSession(session, JSON.stringify({ sha256: v3Vec.expected_sha256, receipt: tampered }));
  assert.equal(failRes.ok, false);
  const corruptRes = await verifyReceiptIntoSession(session, "{not-valid-json");
  assert.equal(corruptRes.ok, false);

  const diffOps = diffWordsCompact("Mi jefe es un idiota hoy", "Mi jefe incurre en conducta hoy");
  assert.ok(diffOps.some((o) => o.op === "del" && o.text === "idiota"));
  assert.ok(diffOps.some((o) => o.op === "add" && o.text === "conducta"));

  const corpProf = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, "profiles", "corporate_labor.json"), "utf-8"));
  const oicGate = corpProf.sub_gates.find((g) => g.id === "public_oic");
  assert.equal(oicGate.tax_mode, "GUIDANCE_ONLY");
  assert.equal(getActiveCapabilities(corpProf, "laboral", "MX", oicGate).tax, false);
});

test("v5.0 Ola A: SessionViewModel único, public_oic sin LISR/CFCRL en hoja, facts_digest SHA-256 OPSEC y purga PII", async () => {
  const viewOic = resolveSessionViewModel({
    state: { ambito: "laboral", jurisdictionId: "MX", subGate: "public_oic", lang: "es" }
  });
  assert.equal(viewOic.capabilities.tax, false);
  assert.equal(viewOic.activeSubGate.id, "public_oic");

  const bridgeOicEl = { innerHTML: "" };
  const prevDoc = globalThis.document;
  globalThis.document = {
    getElementById: (id) => (id === "sheetGoldenBridge" ? bridgeOicEl : null),
    querySelector: () => null
  };
  try {
    renderNotarialSheet({
      state: {
        presetId: "BLANK",
        ambito: "laboral",
        subGate: "public_oic",
        lang: "es",
        promovente: "Lucía Pérez",
        entidad: "Secretaría Estatal",
        hechosSanitizados: "Hechos documentados en bitácora.",
        liptMarkers: ["LIPT_12"],
        goldenBridgeAccepted: true,
        gardenLeaveAccepted: true,
        finiquitoPropuesto: 50000,
        salarioMensual: 20000
      },
      profile: viewOic.profile,
      dagEval: { classification: "PreventiveEarlyWarning" },
      tax: { missingSalaryBasis: false, totalSettlementCents: 5000000, exemptAmountCents: 0, estimatedTaxCents: 1000000 },
      jurisdictionView: viewOic
    });
  } finally {
    globalThis.document = prevDoc;
  }
  assert.equal(bridgeOicEl.innerHTML.includes("LISR"), false, "public_oic no debe imprimir LISR en hoja");
  assert.equal(bridgeOicEl.innerHTML.includes("CFCRL"), false, "public_oic no debe imprimir CFCRL en hoja");
  assert.ok(bridgeOicEl.innerHTML.includes("OIC"), "public_oic debe usar vía institucional OIC");

  const plainFacts = "El 10 de noviembre me negaron acceso sin oficio.";
  const hexFacts = sha256Pure(plainFacts);
  const hashSess = { receipt: { schema: "beynora.receipt.v3", facts_digest: hexFacts } };
  assert.equal(compareFactsTextInSession(hashSess, `  ${plainFacts}\r\n`).status, "exact_match");
  assert.equal(compareFactsTextInSession(hashSess, "Texto alterado").status, "mismatch");

  const store = new Map();
  const prevLs = globalThis.localStorage;
  store.set("beynora_anonymous_telemetry_v1", JSON.stringify([{ ambito: "laboral", subGate: "public_oic", canal: "secreto@mail.com", diasRespuesta: 4 }]));
  globalThis.localStorage = {
    get length() { return store.size; },
    key: (i) => Array.from(store.keys())[i] ?? null,
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k)
  };
  const tableEl = { innerHTML: "" };
  try {
    const cleanSum = telemetry.getAnonymousTelemetrySummary();
    assert.equal("canal" in cleanSum.entries[0], false, "Debe purgar canal legacy almacenado");
    renderHistoryDesk((id) => (id === "historyTableWrap" ? tableEl : null), { tax: false });
  } finally {
    globalThis.localStorage = prevLs;
  }
  assert.equal(tableEl.innerHTML.includes("secreto@mail.com"), false, "Tabla historial jamás debe mostrar canal PII");
  assert.equal(tableEl.innerHTML.includes("Exención"), false, "Tabla historial debe ocultar Exención si !caps.tax");
});
