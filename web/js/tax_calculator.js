// web/js/tax_calculator.js
// Sovereign Fiduciary Tax Oracle Mirror in JavaScript (Thimbleby & Cairns 2010: named unit params)
// Espejo isomórfico 100% exacto de crates/beynora-core/src/tax.rs (Art. 93/95/96 LISR Anexo 8 RMF 2026)

export const DEFAULT_UMA_DAILY_CENTS = 11731; // UMA 2026: $117.31 MXN
const DISCLAIMER_ART_93_95 =
  "Estimación orientativa Art. 93 Fracc. XIII, Art. 95 y Art. 96 LISR (2026) solo sobre indemnización por separación (excluye aguinaldo/vacaciones proporcionales y subsidio al empleo); validar retención definitiva ante contador o CFCRL.";

/** [limitInfCents, limitSupCents, fixedFeeCents, rateBps] */
const ART96_2026_MONTHLY_BRACKETS = Object.freeze([
  [1, 84459, 0, 192],
  [84460, 716851, 1622, 640],
  [716852, 1259802, 42095, 1088],
  [1259803, 1464464, 101168, 1600],
  [1464465, 1753364, 133914, 1792],
  [1753365, 3536283, 185684, 2136],
  [3536284, 5573668, 566516, 2352],
  [5573669, 10641050, 1045709, 3000],
  [10641051, 14188066, 2565923, 3200],
  [14188067, 42564199, 3700969, 3400],
  [42564200, Infinity, 13348854, 3500]
]);

function assertNonNegativeFinite(val, name) {
  if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
    throw new TypeError(`Parámetro fiscal inválido "${name}": se esperaba número finito >= 0`);
  }
}

export function calculateMonthlyIsrArt96Cents(monthlySalaryCents) {
  assertNonNegativeFinite(monthlySalaryCents, "monthlySalaryCents");
  const cents = Math.round(monthlySalaryCents);
  if (cents <= 0) return 0;
  for (const [inf, sup, fixedFee, rateBps] of ART96_2026_MONTHLY_BRACKETS) {
    if (cents >= inf && cents <= sup) {
      const prevUpper = inf - 1;
      const excess = BigInt(cents - prevUpper);
      const marginal = Number((excess * BigInt(rateBps) + 5000n) / 10000n);
      return fixedFee + marginal;
    }
  }
  return 0;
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
  const effectiveYears = remainderMonths >= 6.0 ? (wholeYears + 1) : wholeYears;

  const annualExemptFactorCents = 90 * umaDailyCents;
  const exemptLimitCents = annualExemptFactorCents * effectiveYears;

  const exemptAmountCents = Math.min(settlementCents, exemptLimitCents);
  const taxableAmountCents = Math.max(0, settlementCents - exemptAmountCents);

  let estimatedTaxCents = 0;
  if (taxableAmountCents > 0) {
    const salInt = Math.round(monthlySalaryCents);
    const taxInt = Math.round(taxableAmountCents);
    if (salInt === 0) {
      estimatedTaxCents = calculateMonthlyIsrArt96Cents(taxInt);
    } else {
      const monthlyIsr = calculateMonthlyIsrArt96Cents(salInt);
      const salBig = BigInt(salInt);
      estimatedTaxCents = Number((BigInt(taxInt) * BigInt(monthlyIsr) + (salBig / 2n)) / salBig);
    }
  }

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
