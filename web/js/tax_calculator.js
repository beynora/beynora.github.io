// web/js/tax_calculator.js
// Sovereign Fiduciary Tax Oracle Mirror in JavaScript (Thimbleby & Cairns 2010: named unit params)
// Espejo isomórfico 100% exacto de crates/beynora-core/src/tax.rs (Art. 93/95/96 LISR Anexo 8 RMF 2026)

export const DEFAULT_UMA_DAILY_CENTS = 11731;
const DEFAULT_UMA_YEAR = 2026;
const DISCLAIMER_ART_93_95 =
  (typeof __BEYNORA_MX_TAX__ !== "undefined" && !__BEYNORA_MX_TAX__)
    ? ""
    : "Art. 93-XIII y 95 LISR orientativo; validar CFCRL.";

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
    throw new TypeError(`Inválido: ${name}`);
  }
}

function calculateMonthlyIsrBracket(monthlySalaryCents) {
  assertNonNegativeFinite(monthlySalaryCents, "monthlySalaryCents");
  const cents = Math.round(monthlySalaryCents);
  if (cents <= 0) {
    return { limitInfCents: 0, limitSupCents: 0, fixedFeeCents: 0, rateBps: 0, marginalRatePct: 0, excessCents: 0, marginalCents: 0, monthlyIsrCents: 0 };
  }
  for (const [inf, sup, fixedFee, rateBps] of ART96_2026_MONTHLY_BRACKETS) {
    if (cents >= inf && cents <= sup) {
      const prevUpper = inf - 1;
      const excessCents = cents - prevUpper;
      const marginalCents = Number((BigInt(excessCents) * BigInt(rateBps) + 5000n) / 10000n);
      return {
        limitInfCents: inf,
        limitSupCents: sup,
        fixedFeeCents: fixedFee,
        rateBps,
        marginalRatePct: rateBps / 100,
        excessCents,
        marginalCents,
        monthlyIsrCents: fixedFee + marginalCents
      };
    }
  }
  return { limitInfCents: 0, limitSupCents: 0, fixedFeeCents: 0, rateBps: 0, marginalRatePct: 0, excessCents: 0, marginalCents: 0, monthlyIsrCents: 0 };
}

export function calculateMonthlyIsrArt96Cents(monthlySalaryCents) {
  return calculateMonthlyIsrBracket(monthlySalaryCents).monthlyIsrCents;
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
 * @param {number} [params.exemptUmasPerYear=90] - UMAs exentas por año según proyección de perfil
 */
export function calculateFiduciaryTax(params) {
  if (!params || typeof params !== "object" || Array.isArray(params)) {
    throw new TypeError("Se requiere objeto {settlementCents,monthlySalaryCents,tenureYears,umaDailyCents}");
  }

  const {
    settlementCents,
    monthlySalaryCents,
    tenureYears,
    umaDailyCents = DEFAULT_UMA_DAILY_CENTS,
    exemptUmasPerYear = 90,
    umaYear = DEFAULT_UMA_YEAR
  } = params;

  assertNonNegativeFinite(settlementCents, "settlementCents");
  assertNonNegativeFinite(monthlySalaryCents, "monthlySalaryCents");
  assertNonNegativeFinite(tenureYears, "tenureYears");
  assertNonNegativeFinite(umaDailyCents, "umaDailyCents");
  assertNonNegativeFinite(exemptUmasPerYear, "exemptUmasPerYear");

  const wholeYears = Math.floor(tenureYears);
  const fracMonths = (tenureYears - wholeYears) * 12.0;
  // Art. 93 Fracc. XIII LISR: fracción de más de seis meses (> 6.0) cuenta como año completo.
  const effectiveYears = fracMonths > 6.0 + 1e-9 ? (wholeYears + 1) : wholeYears;

  const annualExemptFactorCents = Math.round(exemptUmasPerYear) * umaDailyCents;
  const exemptLimitCents = annualExemptFactorCents * effectiveYears;

  const exemptAmountCents = Math.min(settlementCents, exemptLimitCents);
  const taxableAmountCents = Math.max(0, settlementCents - exemptAmountCents);

  const salInt = Math.round(monthlySalaryCents);
  const bracket = salInt > 0 ? calculateMonthlyIsrBracket(salInt) : null;
  const monthlyIsrCents = salInt > 0 ? calculateMonthlyIsrArt96Cents(salInt) : 0;
  let estimatedTaxCents = 0;
  let missingSalaryBasis = false;
  if (taxableAmountCents > 0) {
    const taxInt = Math.round(taxableAmountCents);
    if (salInt === 0) {
      missingSalaryBasis = true;
    } else {
      const salBig = BigInt(salInt);
      estimatedTaxCents = Number((BigInt(taxInt) * BigInt(monthlyIsrCents) + (salBig / 2n)) / salBig);
    }
  }

  const netSettlementCents = Math.max(0, settlementCents - estimatedTaxCents);
  const effectiveTaxRate = settlementCents > 0 ? (estimatedTaxCents / settlementCents) : 0.0;

  return {
    settlementCents,
    totalSettlementCents: settlementCents,
    effectiveYears,
    umaYear: Number.isFinite(Number(umaYear)) ? Number(umaYear) : DEFAULT_UMA_YEAR,
    exemptUmasPerYear: Math.round(exemptUmasPerYear),
    cap90UmaCents: exemptLimitCents,
    exemptLimitCents,
    exemptAmountCents,
    taxableAmountCents,
    taxableBaseCents: taxableAmountCents,
    monthlyIsrCents,
    bracketInfCents: bracket?.limitInfCents || 0,
    fixedFeeCents: bracket?.fixedFeeCents || 0,
    marginalRatePct: bracket?.marginalRatePct || 0,
    estimatedTaxCents,
    netSettlementCents,
    projectedNetCents: netSettlementCents,
    effectiveTaxRatePercent: Math.round(effectiveTaxRate * 10000.0) / 100.0,
    missingSalaryBasis,
    disclaimer: DISCLAIMER_ART_93_95
  };
}
