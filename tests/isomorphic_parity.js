// tests/isomorphic_parity.js
// Automated Isomorphic Parity Test Suite between Rust Oracle and JavaScript Client
// Execution: node --test tests/isomorphic_parity.js

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  calculateFiduciaryTax,
  calculateMonthlyIsrArt96Cents
} from "../web/js/tax_calculator.js";

const calcDiscrete = ({ settlementCents, monthlySalaryCents, tenureYears, remainderMonths = 0, umaDailyCents = 11731 }) =>
  calculateFiduciaryTax({
    settlementCents,
    monthlySalaryCents,
    tenureYears: tenureYears + (remainderMonths / 12.0),
    umaDailyCents
  });
import { canonicalizeJson, computeSha256, sha256Pure, computeFileSha256, verifySealHash, buildReceiptPayload, verifyReceiptJsonBundle } from "../web/js/crypto_ots.js";
import { sanitizeFacts, detectRedFlags, detectEmergencyTriage } from "../web/js/linter_forense.js";
import { setPaperGeometry } from "../web/js/print_guard.js";
import { evaluateDag, DagClassification, DagNode } from "../web/js/dag_engine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");

if (!globalThis.__BEYNORA_DATA__) {
  const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT_DIR, rel), "utf-8"));
  const rulesRaw = readJson("profiles/forensic_rules.json");
  const corp = readJson("profiles/corporate_labor.json");
  const school = readJson("profiles/k12_school_bullying.json");
  globalThis.__BEYNORA_DATA__ = {
    lang: { code: "es", slug: "es-mx", jurisdiction_id: "MX", defaultJurisdiction: "MX", direction: "ltr", locale: "es_MX", currency: "MXN", page_size: "letter", prescriptionWarnDays: 45, status: "human" },
    strings: readJson("languages/es/strings.json"),
    presets: Object.values(readJson("languages/es/presets.json")),
    profiles: { corporate_labor: corp, k12_school_bullying: school },
    forensicRules: rulesRaw.rules || [],
    redFlagTerms: rulesRaw.red_flag_terms || [],
    emergencyTriageTerms: rulesRaw.emergency_triage_terms || [],
    guide: readJson("languages/es/guide.json")
  };
}

test("Isomorphic Fiduciary Tax Parity against Golden Cases (Named Parameters)", () => {
  const jsonPath = path.join(__dirname, "calibration_golden_cases.json");
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  const umaCents = data.uma_daily_cents || 10857;

  for (const c of data.cases) {
    if (c.profile_id !== "corporate_labor") continue;
    const inp = c.inputs;
    const exp = c.expected;

    const res = calcDiscrete({
      settlementCents: inp.settlement_cents,
      monthlySalaryCents: inp.monthly_salary_cents,
      tenureYears: inp.tenure_years,
      remainderMonths: inp.tenure_months_remainder,
      umaDailyCents: umaCents
    });

    assert.equal(res.effectiveYears, exp.tenure_effective_years, `Caso ${c.id}`);
    assert.equal(res.exemptLimitCents, exp.exempt_limit_cents, `Caso ${c.id}`);
    assert.equal(res.taxableAmountCents, exp.taxable_cents, `Caso ${c.id}`);
    assert.equal(res.estimatedTaxCents, exp.estimated_tax_cents, `Caso ${c.id} estimated_tax`);
    assert.equal(res.netSettlementCents, exp.net_settlement_cents, `Caso ${c.id} net_settlement`);
  }

  assert.equal(calculateMonthlyIsrArt96Cents(2_000_000), 238_365);
  assert.equal(calculateMonthlyIsrArt96Cents(5_000_000), 910_782);
  assert.throws(() => calculateFiduciaryTax(180000, 3, 30000), TypeError);

  const underSix = calcDiscrete({
    settlementCents: 10_000_000,
    monthlySalaryCents: 2_000_000,
    tenureYears: 0,
    remainderMonths: 4,
    umaDailyCents: 11_731
  });
  assert.equal(underSix.effectiveYears, 0);
  assert.equal(underSix.exemptLimitCents, 0);
  assert.equal(underSix.taxableAmountCents, 10_000_000);

  const atSix = calcDiscrete({
    settlementCents: 10_000_000,
    monthlySalaryCents: 2_000_000,
    tenureYears: 0,
    remainderMonths: 6,
    umaDailyCents: 11_731
  });
  assert.equal(atSix.effectiveYears, 0);
  assert.equal(atSix.exemptLimitCents, 0);
  assert.equal(calculateFiduciaryTax({ settlementCents: 10_000_000, monthlySalaryCents: 2_000_000, tenureYears: 0.46, umaDailyCents: 11_731 }).effectiveYears, 0);

  const overSix = calcDiscrete({
    settlementCents: 10_000_000,
    monthlySalaryCents: 2_000_000,
    tenureYears: 0,
    remainderMonths: 7,
    umaDailyCents: 11_731
  });
  assert.equal(overSix.effectiveYears, 1);
  assert.equal(overSix.exemptLimitCents, 90 * 11_731);

  const missingSal = calculateFiduciaryTax({ settlementCents: 10_000_000, monthlySalaryCents: 0, tenureYears: 1, umaDailyCents: 11_731 });
  assert.equal(missingSal.missingSalaryBasis, true);
  assert.equal(missingSal.estimatedTaxCents, 0);
});

test("Isomorphic Forensic Linter Parity (Global, Boundaries, Ley IV Demonization)", () => {
  const raw = "Mi jefe es un IDIOTA, otro es idiota y dicen que todos son iguales.";
  const res = sanitizeFacts(raw);
  assert.equal(res.wasModified, true);
  assert.ok(!res.sanitizedText.toLowerCase().includes("idiota"));
  assert.ok(!res.sanitizedText.includes("es un incurre en"), "Sin artículo colgante tras reemplazo compuesto");
  assert.ok(res.sanitizedText.includes("actos específicos atribuibles a personas identificadas"));
  assert.ok(Array.isArray(res.alerts) && res.alerts.length >= 2);
  assert.ok(res.alerts[0].statutoryBasis.length > 0);

  const safe = sanitizeFacts("Análisis de anticorrupto preventivo en acta.");
  assert.equal(safe.wasModified, false);

  const rf = detectRedFlags("El director siempre es narcisista y comete delito.");
  assert.deepEqual(rf.map((x) => x.id), ["RF_ABSOLUTE", "RF_DIAGNOSIS", "RF_LEGAL_LABEL"]);
});

test("Isomorphic DAG Engine Parity across Positive and Negative Controls", () => {
  const jsonPath = path.join(__dirname, "calibration_golden_cases.json");
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));

  for (const c of data.cases) {
    const inp = c.inputs;
    const exp = c.expected;
    const linted = sanitizeFacts(inp.raw_facts);

    const evalRes = evaluateDag({
      profileId: c.profile_id,
      claimantName: "Promovente",
      entityName: inp.authority_target,
      evidenceChannel: "Correo y bitácora",
      hasCertainDate: inp.has_certain_date ?? true,
      factDescription: linted.sanitizedText,
      selectedMarkers: [inp.selected_marker],
      leymannWeeklyFreq: inp.leymann_weekly_freq ?? false,
      leymannSixMonths: inp.leymann_six_months ?? false,
      popperianPassed: inp.popperian_passed ?? true,
      fiduciaryGateActive: true
    });

    assert.equal(evalRes.canEmitCedula, exp.can_emit_cedula ?? true, `Caso ${c.id}`);
    if (exp.classification) {
      assert.equal(evalRes.classification, exp.classification, `Caso ${c.id}`);
    }
  }

  const acc = evaluateDag({
    claimantName: "Ana",
    entityName: "Corp",
    evidenceChannel: "Correo",
    hasCertainDate: true,
    factDescription: "Exclusión sistemática de canales durante siete meses.",
    selectedMarkers: ["LIPT_12"],
    leymannWeeklyFreq: true,
    leymannSixMonths: true,
    popperianPassed: true
  });
  assert.equal(acc.classification, DagClassification.SystematicLipt5dAccredited);

  const shortUtf8 = evaluateDag({
    claimantName: "Ana",
    entityName: "Corp",
    evidenceChannel: "Correo",
    hasCertainDate: true,
    factDescription: "ñ".repeat(14),
    selectedMarkers: ["LIPT_12"]
  });
  assert.equal(shortUtf8.currentUnlockedNode, DagNode.Node0ObservableFact);
  assert.equal(shortUtf8.canEmitCedula, false);

  const noBridge = evaluateDag({
    claimantName: "Ana",
    entityName: "Corp",
    evidenceChannel: "Correo",
    hasCertainDate: true,
    factDescription: "ñ".repeat(15),
    selectedMarkers: ["LIPT_12"],
    goldenBridgeAccepted: false
  });
  assert.equal(noBridge.currentUnlockedNode, DagNode.Node4GoldenBridge);
  assert.equal(noBridge.canEmitCedula, false);
  assert.equal(noBridge.blockingReasons.length, 1);

  const badGate = evaluateDag({
    claimantName: "Ana",
    entityName: "Corp",
    evidenceChannel: "Correo",
    hasCertainDate: true,
    factDescription: "Hechos verificables en minuta oficial.",
    selectedMarkers: ["LIPT_12"],
    subGate: "non_existent",
    availableSubGates: ["corporate_sox", "public_oic"]
  });
  assert.equal(badGate.canEmitCedula, false);
  assert.equal(badGate.currentUnlockedNode, DagNode.Node3FiduciaryGate);
  assert.deepEqual(acc.nodeCompleted, [true, true, true, true, true]);
  assert.deepEqual(noBridge.nodeCompleted, [true, true, true, true, false]);

  const unans = evaluateDag({
    claimantName: "Ana",
    entityName: "Corp",
    evidenceChannel: "Correo",
    hasCertainDate: true,
    factDescription: "Hechos verificables con evidencia.",
    selectedMarkers: ["LIPT_12"],
    popperianPassed: false,
    popperianUnanswered: true
  });
  assert.equal(unans.canEmitCedula, false);
  assert.equal(unans.popperianUnanswered, true);
  assert.equal(unans.nodeCompleted[2], false);
  assert.notEqual(unans.failFastReason, evaluateDag({
    claimantName: "Ana",
    entityName: "Corp",
    evidenceChannel: "Correo",
    hasCertainDate: true,
    factDescription: "Hechos verificables con evidencia.",
    selectedMarkers: ["LIPT_12"],
    popperianPassed: false,
    popperianUnanswered: false
  }).failFastReason);
});

test("Isomorphic RFC 8785 UTF-16 JCS & Pure-JS SHA-256 Fallback Parity", async () => {
  const obj = { "\uE000": 1, "\uD83D\uDE00": 2, a: { y: "test", b: 10 } };
  const canonical = canonicalizeJson(obj);
  assert.ok(canonical.indexOf("😀") < canonical.indexOf("\uE000"));

  const pure = sha256Pure("hello world");
  const web = await computeSha256("hello world");
  assert.equal(pure, "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9");
  assert.equal(web, pure);

  const mockFile = { size: 11, arrayBuffer: async () => new TextEncoder().encode("hello world").buffer };
  assert.equal(await computeFileSha256(mockFile), pure);
  await assert.rejects(
    computeFileSha256({ size: 26 * 1024 * 1024, arrayBuffer: async () => new ArrayBuffer(0) }),
    RangeError
  );

  assert.equal(verifySealHash(pure, pure).valid, true);
  assert.equal(verifySealHash(pure, `BEYNORA v1 | 2026-10-15 | laboral | SHA256:${pure.slice(0, 32)}`).valid, true);
  assert.equal(verifySealHash(pure, `BEYNORA v2 | 2026-10-15 | laboral | SHA256:${pure.slice(0, 32)}`).valid, true);
  assert.equal(verifySealHash(pure, "b94d27").valid, false);
  assert.equal(verifySealHash(pure, "f".repeat(32)).valid, false);

  const pBase = buildReceiptPayload({
    schema: "beynora.receipt.v3",
    jurisdictionId: "MX",
    scope: "laboral",
    subGate: "corporate_sox",
    date: "2026-10-15",
    claimantName: "Ana",
    entityName: "Corp",
    rfc: "ABC010101AA1",
    domicilio: "Reforma 10",
    evidenceChannel: "Correo",
    factsDigest: pure,
    classification: "SystematicLipt5dAccredited",
    liptMarkers: ["LIPT_12"],
    tenureYears: 3,
    settlementProposedCents: 18000000,
    exemptCents: 3167370,
    goldenBridgeAccepted: true,
    gardenLeaveAccepted: true,
    attachedFiles: [{ name: "prueba.pdf", size: 2048, sha256: pure }]
  });
  assert.equal(pBase.schema, "beynora.receipt.v3");
  assert.equal(pBase.tenure_tenths, 30);
  assert.equal(pBase.attached_files.length, 1);
  const pV2 = buildReceiptPayload({ ...pBase, schema: "beynora.receipt.v2", subGate: "corporate_sox", claimantName: "Ana", entityName: "Corp", evidenceChannel: "Correo", factsDigest: pure, liptMarkers: ["LIPT_12"], tenureYears: 3, settlementProposedCents: 18000000, exemptCents: 3167370 });
  assert.equal(pV2.schema, "beynora.receipt.v2");

  const sharedVecs = JSON.parse(fs.readFileSync(path.join(__dirname, "receipt_v2_vectors.json"), "utf-8"));
  assert.ok(sharedVecs.some((v) => v.receipt.schema === "beynora.receipt.v3"));
  for (const vec of sharedVecs) {
    const verified = await verifyReceiptJsonBundle(JSON.stringify({ sha256: vec.expected_sha256, receipt: vec.receipt }));
    assert.equal(verified.ok, true, `Vector ${vec.id} parity failed`);
    assert.equal(verified.computedSha256, vec.expected_sha256);
  }
  const pOtherGate = buildReceiptPayload({ ...pBase, scope: "laboral", subGate: "public_oic", date: "2026-10-15", claimantName: "Ana", entityName: "Corp", rfc: "XYZ990101BB2", domicilio: "Centro 20", evidenceChannel: "Correo", factsDigest: pure, classification: "SystematicLipt5dAccredited", liptMarkers: ["LIPT_12"], tenureYears: 3, settlementProposedCents: 18000000, exemptCents: 3167370, goldenBridgeAccepted: true });
  assert.notEqual(canonicalizeJson(pBase), canonicalizeJson(pOtherGate));

  const ssotRules = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "profiles", "forensic_rules.json"), "utf-8"));
  const tri = detectEmergencyTriage("Reporto acoso sexual", { ambito: "escolar", rules: ssotRules.emergency_triage_terms });
  assert.ok(tri.some((a) => a.id === "EM_CHILD_ABUSE"));
  assert.ok(!tri.some((a) => a.id === "EM_SEXUAL_ABUSE"));
  const triFallback = detectEmergencyTriage("Reporto acoso sexual", { ambito: "escolar" });
  assert.ok(triFallback.some((a) => a.id === "EM_CHILD_ABUSE"));
  assert.equal(setPaperGeometry("A4").pageKeyword, "A4");
  assert.equal(setPaperGeometry("letter").pageKeyword, "letter");

  // v3.3 Paridad: exemptUmasPerYear dinámico y bloqueo sub_gate en f3
  const taxDyn = calculateFiduciaryTax({
    settlementCents: 10_000_000,
    monthlySalaryCents: 2_000_000,
    tenureYears: 1,
    umaDailyCents: 11_731,
    exemptUmasPerYear: 45
  });
  assert.equal(taxDyn.exemptLimitCents, 45 * 11_731);
  assert.equal(taxDyn.exemptUmasPerYear, 45);
});
