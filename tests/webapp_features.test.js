/**
 * BEYNORA v0.6 — Automated Test Suite: Sistema 1 Features (Sin S2/S3 en cuarentena)
 * Ejecutable vía: node --test tests/webapp_features.test.js
 */

import test from "node:test";
import assert from "node:assert/strict";

import { getPresetList, getPresetById } from "../web/js/presets.js";
import { sanitizeForensicText } from "../web/js/linter_forense.js";
import { encodeQrMatrix, renderQrSvg } from "../web/js/qr_svg.js";
import { t } from "../web/js/i18n.js";
import * as telemetry from "../web/js/telemetry.js";

test("Presets Catalog: Todos los casos dorados incluyen personalidad jurídica y cotas DAG", () => {
  const list = getPresetList();
  assert.equal(list.length, 5);

  const g01 = getPresetById("G-01");
  assert.equal(g01.ambito, "laboral");
  assert.ok(g01.promovente.length > 0);
  assert.ok(g01.entidad.length > 0);
  assert.ok(g01.canal.length > 0);
  assert.ok(Array.isArray(g01.liptMarkers) && g01.liptMarkers.length >= 1);
  assert.deepEqual(g01.popperianChecks, [true, true, true]);

  const g11 = getPresetById("G-11");
  assert.equal(g11.ambito, "escolar");
  assert.equal(g11.finiquitoPropuesto, 0);

  const blank = getPresetById("BLANK");
  assert.equal(blank.fecha, "");
  assert.equal(blank.liptMarkers.length, 0);
});

test("QR SVG Offline GF(256): Genera matriz 33x33 (V4) y 37x37 (V5) con SVG vectorial limpio", () => {
  const shortUri = "beynora://v1/laboral/2026-10-15/8f4e2a9b1c0d3e4f5a6b7c8d9e0f1a2b";
  const m4 = encodeQrMatrix(shortUri);
  assert.equal(m4.length, 33);
  assert.equal(m4[0].length, 33);
  // Dark module en (size - 8, 8) = (25, 8)
  assert.equal(m4[25][8], true);

  const longUri = "beynora://v1/corporate_labor/2026-10-15/8f4e2a9b1c0d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b9c0d";
  const m5 = encodeQrMatrix(longUri);
  assert.equal(m5.length, 37);
  assert.equal(m5[29][8], true);

  const svg = renderQrSvg(shortUri);
  assert.ok(svg.startsWith("<svg "));
  assert.ok(svg.includes('<path d="M'));
  assert.ok(!svg.includes("http://") && !svg.includes("https://"));
});

test("Telemetry RAM-Only: Sin persistencia de borradores sensibles en localStorage", () => {
  assert.equal(typeof telemetry.saveLocalCase, "undefined");
  assert.equal(typeof telemetry.recordAnonymousOutcome, "function");
  assert.equal(typeof telemetry.exportAnonymousTelemetry, "function");
  assert.equal(typeof telemetry.purgeAllLocalData, "function");
});

test("Linter Forense: Neutraliza múltiples reglas incluyendo envidia y demonización Ley IV", () => {
  const input = "El supervisor es un desgraciado, me quieren correr por envidia y todos son iguales.";
  const res = sanitizeForensicText(input);
  assert.equal(res.replacementsCount, 3);
  assert.ok(!res.sanitized.includes("desgraciado"));
  assert.ok(!res.sanitized.includes("envidia"));
  assert.ok(res.sanitized.includes("actos específicos atribuibles a personas identificadas"));
});

test("i18n Adapter SSOT: Claves esenciales disponibles en ES/EN/FR/HE", () => {
  for (const lang of ["es", "en", "fr", "he"]) {
    assert.ok(t("sheetTitleLaboral", lang).length > 5);
    assert.ok(t("stampBoxTitle", lang).length > 3);
    assert.ok(t("btnStealth", lang).length > 3);
  }
});
