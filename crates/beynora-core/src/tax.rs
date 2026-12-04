// crates/beynora-core/src/tax.rs
// Sovereign Fiduciary Tax Oracle: Art. 93 Fracc. XIII, Art. 95 & Art. 96 LISR (Anexo 8 RMF 2026) in Integer Cents (u64/u128)
// Homologado con CTF Parity Invariance (GOLD-005 / Arbitraje 26)

use serde::{Deserialize, Serialize};

/// Tabla oficial mensual Art. 96 LISR (Anexo 8 RMF 2026):
/// (limit_inf_cents, limit_sup_cents, fixed_fee_cents, rate_bps)
pub const ART96_2026_MONTHLY_BRACKETS: &[(u64, u64, u64, u64)] = &[
    (1, 84_459, 0, 192),
    (84_460, 716_851, 1_622, 640),
    (716_852, 1_259_802, 42_095, 1088),
    (1_259_803, 1_464_464, 101_168, 1600),
    (1_464_465, 1_753_364, 133_914, 1792),
    (1_753_365, 3_536_283, 185_684, 2136),
    (3_536_284, 5_573_668, 566_516, 2352),
    (5_573_669, 10_641_050, 1_045_709, 3000),
    (10_641_051, 14_188_066, 2_565_923, 3200),
    (14_188_067, 42_564_199, 3_700_969, 3400),
    (42_564_200, u64::MAX, 13_348_854, 3500),
];

/// Calcula el ISR mensual exacto en centavos enteros conforme al Art. 96 LISR (Anexo 8 RMF 2026).
pub fn calculate_monthly_isr_art96_cents(monthly_salary_cents: u64) -> u64 {
    if monthly_salary_cents == 0 {
        return 0;
    }
    for &(limit_inf, limit_sup, fixed_fee, rate_bps) in ART96_2026_MONTHLY_BRACKETS {
        if monthly_salary_cents >= limit_inf && monthly_salary_cents <= limit_sup {
            let prev_upper = limit_inf - 1;
            let excess = (monthly_salary_cents - prev_upper) as u128;
            let marginal = (excess * (rate_bps as u128) + 5_000) / 10_000;
            return fixed_fee + (marginal as u64);
        }
    }
    0
}

pub const DISCLAIMER_ART_93_95: &str =
    "Estimación orientativa Art. 93 Fracc. XIII y Art. 95 LISR sobre indemnización por separación (excluye aguinaldo/vacaciones proporcionales y subsidio al empleo); validar retención definitiva ante contador o CFCRL.";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct FiduciaryTaxResult {
    pub settlement_cents: u64,
    pub effective_years: u64,
    pub exempt_limit_cents: u64,
    pub exempt_amount_cents: u64,
    pub taxable_amount_cents: u64,
    pub estimated_tax_cents: u64,
    pub net_settlement_cents: u64,
    pub effective_tax_rate_percent: f64,
    #[serde(default)]
    pub missing_salary_basis: bool,
}

/// Calcula el desglose fiscal fiduciario exacto conforme al Art. 93 Fracc. XIII y Art. 95 de la LISR
/// Operación 100% en centavos enteros u64 para eliminar deriva de coma flotante IEEE 754.
pub fn calculate_fiduciary_tax(
    settlement_cents: u64,
    monthly_salary_cents: u64,
    tenure_years: f64,
    uma_daily_cents: u64, // 10,857 para UMA de $108.57 MXN
) -> FiduciaryTaxResult {
    let whole_years = tenure_years.floor() as u64;
    let frac_months = (tenure_years - (whole_years as f64)) * 12.0;
    // Art. 93 Fracc. XIII LISR: toda fracción de *más de seis meses* (> 6.0) se considera año completo.
    let effective_years = if frac_months > 6.0 + 1e-9 {
        whole_years + 1
    } else {
        whole_years
    };

    // 90 veces la UMA diaria por cada año de servicio cumplido (Art. 93 Fracc. XIII LISR)
    let annual_exempt_factor_cents = 90 * uma_daily_cents;
    let exempt_limit_cents = annual_exempt_factor_cents * effective_years;

    let exempt_amount_cents = settlement_cents.min(exempt_limit_cents);
    let taxable_amount_cents = settlement_cents.saturating_sub(exempt_amount_cents);

    // Tasa efectiva real sobre el último sueldo mensual ordinario (Art. 95 + Art. 96 LISR Anexo 8 RMF 2026)
    let (estimated_tax_cents, missing_salary_basis) = if taxable_amount_cents == 0 {
        (0, false)
    } else if monthly_salary_cents == 0 {
        (0, true)
    } else {
        let monthly_isr = calculate_monthly_isr_art96_cents(monthly_salary_cents) as u128;
        let num = (taxable_amount_cents as u128) * monthly_isr + ((monthly_salary_cents as u128) / 2);
        ((num / (monthly_salary_cents as u128)) as u64, false)
    };

    let net_settlement_cents = settlement_cents.saturating_sub(estimated_tax_cents);
    let effective_tax_rate = if settlement_cents > 0 {
        (estimated_tax_cents as f64) / (settlement_cents as f64)
    } else {
        0.0
    };

    FiduciaryTaxResult {
        settlement_cents,
        effective_years,
        exempt_limit_cents,
        exempt_amount_cents,
        taxable_amount_cents,
        estimated_tax_cents,
        net_settlement_cents,
        effective_tax_rate_percent: (effective_tax_rate * 100.0 * 100.0).round() / 100.0,
        missing_salary_basis,
    }
}

/// Variante con años y meses enteros directos
pub fn calculate_fiduciary_tax_discrete(
    settlement_cents: u64,
    monthly_salary_cents: u64,
    tenure_years: u64,
    remainder_months: u32,
    uma_daily_cents: u64,
) -> FiduciaryTaxResult {
    let tenure_float = (tenure_years as f64) + ((remainder_months as f64) / 12.0);
    calculate_fiduciary_tax(settlement_cents, monthly_salary_cents, tenure_float, uma_daily_cents)
}

#[cfg(test)]
mod tests {
    use super::*;

    const UMA_2024_CENTS: u64 = 10857; // $108.57 MXN

    #[test]
    fn test_case_g01_workplace_3_years() {
        // G-01: 3 años exactos, $30,000 salario, $180,000 liquidación
        let res = calculate_fiduciary_tax(18_000_000, 3_000_000, 3.0, UMA_2024_CENTS);
        assert_eq!(res.effective_years, 3);
        // Exención anual = 90 * 10857 = 977130 centavos ($9,771.30 MXN)
        // 3 años = 3 * 977130 = 2931390 centavos ($29,313.90 MXN)
        assert_eq!(res.exempt_limit_cents, 2_931_390);
        assert_eq!(res.exempt_amount_cents, 2_931_390);
        assert_eq!(res.taxable_amount_cents, 15_068_610);
    }

    #[test]
    fn test_case_g02_workplace_5_years_7_months_rounds_up() {
        // G-02: 5 años 7 meses (fracción > 6 meses = 6 años efectivos)
        let res = calculate_fiduciary_tax_discrete(40_000_000, 5_000_000, 5, 7, UMA_2024_CENTS);
        assert_eq!(res.effective_years, 6);
        assert_eq!(res.exempt_limit_cents, 6 * 977_130);
        assert_eq!(res.taxable_amount_cents, 40_000_000 - (6 * 977_130));
        assert!(!res.missing_salary_basis);
    }

    #[test]
    fn test_zero_settlement_safety() {
        let res = calculate_fiduciary_tax(0, 2_000_000, 2.0, UMA_2024_CENTS);
        assert_eq!(res.settlement_cents, 0);
        assert_eq!(res.exempt_amount_cents, 0);
        assert_eq!(res.taxable_amount_cents, 0);
        assert_eq!(res.estimated_tax_cents, 0);
        assert_eq!(res.effective_tax_rate_percent, 0.0);
        assert!(!res.missing_salary_basis);
    }

    #[test]
    fn test_tenure_under_or_equal_six_months_has_zero_exempt_years() {
        let res = calculate_fiduciary_tax_discrete(10_000_000, 2_000_000, 0, 4, UMA_2024_CENTS);
        assert_eq!(res.effective_years, 0);
        assert_eq!(res.exempt_limit_cents, 0);
        assert_eq!(res.taxable_amount_cents, 10_000_000);

        // 0.46 años (~5.52 meses) y 6 meses exactos (0.50) no exceden 6 meses (Art. 93-XIII estricto)
        assert_eq!(calculate_fiduciary_tax(10_000_000, 2_000_000, 0.46, UMA_2024_CENTS).effective_years, 0);
        let at_six = calculate_fiduciary_tax_discrete(10_000_000, 2_000_000, 0, 6, UMA_2024_CENTS);
        assert_eq!(at_six.effective_years, 0);
        assert_eq!(at_six.exempt_limit_cents, 0);

        let over_six = calculate_fiduciary_tax_discrete(10_000_000, 2_000_000, 0, 7, UMA_2024_CENTS);
        assert_eq!(over_six.effective_years, 1);
        assert_eq!(over_six.exempt_limit_cents, 977_130);
    }

    #[test]
    fn test_missing_salary_basis_does_not_fabricate_isr() {
        let res = calculate_fiduciary_tax(10_000_000, 0, 1.0, 11_731);
        assert_eq!(res.estimated_tax_cents, 0);
        assert!(res.missing_salary_basis);
    }

    #[test]
    fn test_art96_2026_brackets_and_boundaries() {
        assert_eq!(calculate_monthly_isr_art96_cents(0), 0);
        // Tramo 1 superior (844.59 * 1.92% = 16.216 -> 1622 centavos)
        assert_eq!(calculate_monthly_isr_art96_cents(84_459), 1_622);
        // Tramo 2 inferior exacto (844.60 -> 16.22 + 0.01*6.40% = 1622 centavos)
        assert_eq!(calculate_monthly_isr_art96_cents(84_460), 1_622);
        // $20,000.00 MXN -> Tramo 6: 1856.84 + (20000 - 17533.64)*21.36% = $2,383.65
        assert_eq!(calculate_monthly_isr_art96_cents(2_000_000), 238_365);
        // $30,000.00 MXN -> Tramo 6: 1856.84 + (30000 - 17533.64)*21.36% = $4,519.65
        assert_eq!(calculate_monthly_isr_art96_cents(3_000_000), 451_965);
        // $50,000.00 MXN -> Tramo 7: 5665.16 + (50000 - 35362.83)*23.52% = $9,107.82
        assert_eq!(calculate_monthly_isr_art96_cents(5_000_000), 910_782);
        // Frontera Tramo 10/11 ($425,642.00)
        assert_eq!(calculate_monthly_isr_art96_cents(42_564_200), 13_348_854);

        // G-01 UMA 2026 ($117.31): $180k finiquito, $30k salario, 3 años
        let g01 = calculate_fiduciary_tax(18_000_000, 3_000_000, 3.0, 11_731);
        assert_eq!(g01.exempt_amount_cents, 3_167_370);
        assert_eq!(g01.taxable_amount_cents, 14_832_630);
        assert_eq!(g01.estimated_tax_cents, 2_234_610);
        assert_eq!(g01.net_settlement_cents, 15_765_390);
    }
}
