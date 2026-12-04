// web/js/tax_calculator.js
// Sovereign Fiduciary Tax Oracle Mirror in JavaScript (Thimbleby & Cairns 2010: named unit params)
// Espejo isomórfico 100% exacto de crates/beynora-core/src/tax.rs en centavos enteros

export const DEFAULT_UMA_DAILY_CENTS = 11731; // UMA 2026: $117.31 MXN
export const DISCLAIMER_ART_93_95 =
  "Estimación orientativa Art. 93 Fracc. XIII y Art. 95 LISR; validar retención definitiva ante contador o CFCRL.";

function assertNonNegativeFinite(val, name) {
  if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
    throw new TypeError(`Parámetro fiscal inválido "${name}": se esperaba número finito >= 0`);
  }
}

/**
 * Calcula el desglose fiscal fiduciario conforme a los Arts. 93 Fracc. XIII y 95 de la LISR.
 * Exige objeto de parámetros nombrados en centavos enteros para impedir inversión posicional o mezcla pesos/centavos.
 *
 * @param {object} params
 * @param {number} params.settlementCents - Monto total en centavos enteros
 * @param {number} params.monthlySalaryCents - Salario mensual bruto ordinario en centavos enteros
 * @param {number} params.tenureYears - Años cumplidos (puede incluir fracción)
 * @param {number} [params.umaDailyCents=11731] - Valor diario de la UMA en centavos enteros
 */
export function calculateFiduciaryTax(params) {
  if (!params || typeof params !== "object" || Array.isArray(params)) {
    throw new TypeError("calculateFiduciaryTax requiere un objeto de parámetros nombrados { settlementCents, monthlySalaryCents, tenureYears, umaDailyCents }");
  }

  const {
    settlementCents,
    monthlySalaryCents,
    tenureYears,
    umaDailyCents = DEFAULT_UMA_DAILY_CENTS
  } = params;

  assertNonNegativeFinite(settlementCents, "settlementCents");
  assertNonNegativeFinite(monthlySalaryCents, "monthlySalaryCents");
  assertNonNegativeFinite(tenureYears, "tenureYears");
  assertNonNegativeFinite(umaDailyCents, "umaDailyCents");

  const wholeYears = Math.floor(tenureYears);
  const remainderMonths = Math.round((tenureYears - wholeYears) * 12.0);
  const effectiveYears = remainderMonths >= 6.0 ? (wholeYears + 1) : Math.max(wholeYears, 1);

  const annualExemptFactorCents = 90 * umaDailyCents;
  const exemptLimitCents = annualExemptFactorCents * effectiveYears;

  const exemptAmountCents = Math.min(settlementCents, exemptLimitCents);
  const taxableAmountCents = Math.max(0, settlementCents - exemptAmountCents);

  let baseRate = 0.14;
  if (monthlySalaryCents > 5000000) {
    baseRate = 0.22;
  } else if (monthlySalaryCents <= 2000000) {
    baseRate = 0.08;
  }

  const estimatedTaxCents = Math.round(taxableAmountCents * baseRate);
  const netSettlementCents = Math.max(0, settlementCents - estimatedTaxCents);
  const effectiveTaxRate = settlementCents > 0 ? (estimatedTaxCents / settlementCents) : 0.0;

  return {
    settlementCents,
    totalSettlementCents: settlementCents,
    effectiveYears,
    exemptLimitCents,
    exemptAmountCents,
    taxableAmountCents,
    taxableBaseCents: taxableAmountCents,
    estimatedTaxCents,
    netSettlementCents,
    projectedNetCents: netSettlementCents,
    effectiveTaxRatePercent: Math.round(effectiveTaxRate * 10000.0) / 100.0,
    disclaimer: DISCLAIMER_ART_93_95
  };
}

export function calculateFiduciaryTaxDiscrete({
  settlementCents,
  monthlySalaryCents,
  tenureYears,
  remainderMonths = 0,
  umaDailyCents = DEFAULT_UMA_DAILY_CENTS
}) {
  assertNonNegativeFinite(tenureYears, "tenureYears");
  assertNonNegativeFinite(remainderMonths, "remainderMonths");
  const tenureFloat = tenureYears + (remainderMonths / 12.0);
  return calculateFiduciaryTax({
    settlementCents,
    monthlySalaryCents,
    tenureYears: tenureFloat,
    umaDailyCents
  });
}
