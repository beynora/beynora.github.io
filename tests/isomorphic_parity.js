// tests/isomorphic_parity.js
// Automated Isomorphic Parity Test Suite between Rust Oracle and JavaScript Client
// Execution: node --test tests/isomorphic_parity.js

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { calculateFiduciaryTax, calculateFiduciaryTaxDiscrete } from "../web/js/tax_calculator.js";
import { canonicalizeJson, computeSha256, sha256Pure } from "../web/js/crypto_ots.js";
import { sanitizeFacts } from "../web/js/linter_forense.js";
import { evaluateDag, DagClassification } from "../web/js/dag_engine.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test("Isomorphic Fiduciary Tax Parity against Golden Cases (Named Parameters)", () => {
  const jsonPath = path.join(__dirname, "calibration_golden_cases.json");
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  const umaCents = data.uma_daily_cents || 10857;

  for (const c of data.cases) {
    if (c.profile_id !== "corporate_labor") continue;
    const inp = c.inputs;
    const exp = c.expected;

    const res = calculateFiduciaryTaxDiscrete({
      settlementCents: inp.settlement_cents,
      monthlySalaryCents: inp.monthly_salary_cents,
      tenureYears: inp.tenure_years,
      remainderMonths: inp.tenure_months_remainder,
      umaDailyCents: umaCents
    });

    assert.equal(res.effectiveYears, exp.tenure_effective_years, `Caso ${c.id}`);
    assert.equal(res.exemptLimitCents, exp.exempt_limit_cents, `Caso ${c.id}`);
    assert.equal(res.taxableAmountCents, exp.taxable_cents, `Caso ${c.id}`);
  }

  assert.throws(() => calculateFiduciaryTax(180000, 3, 30000), TypeError);
});

test("Isomorphic Forensic Linter Parity (Global, Boundaries, Ley IV Demonization)", () => {
  const raw = "Mi jefe es un IDIOTA, otro es idiota y dicen que todos son iguales.";
  const res = sanitizeFacts(raw);
  assert.equal(res.wasModified, true);
  assert.ok(!res.sanitizedText.toLowerCase().includes("idiota"));
  assert.ok(res.sanitizedText.includes("actos específicos atribuibles a personas identificadas"));

  const safe = sanitizeFacts("Análisis de anticorrupto preventivo en acta.");
  assert.equal(safe.wasModified, false);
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
});

test("Isomorphic RFC 8785 UTF-16 JCS & Pure-JS SHA-256 Fallback Parity", async () => {
  const obj = { "\uE000": 1, "\uD83D\uDE00": 2, a: { y: "test", b: 10 } };
  const canonical = canonicalizeJson(obj);
  assert.ok(canonical.indexOf("😀") < canonical.indexOf("\uE000"));

  const pure = sha256Pure("hello world");
  const web = await computeSha256("hello world");
  assert.equal(pure, "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9");
  assert.equal(web, pure);
});
