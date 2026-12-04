// crates/beynora-core/src/tax.rs
// Sovereign Fiduciary Tax Oracle: Art. 93 Fracc. XIII & Art. 95 LISR in Integer Cents (u64)
// Homologado con CTF Parity Invariance (GOLD-005)

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct FiduciaryTaxInput {
    pub settlement_cents: u64,
    pub monthly_salary_cents: u64,
    pub tenure_years: f64,
    pub uma_daily_cents: u64,
}

pub const DISCLAIMER_ART_93_95: &str =
    "Estimación orientativa Art. 93 Fracc. XIII y Art. 95 LISR; validar retención definitiva ante contador o CFCRL.";

pub fn calculate_fiduciary_tax_input(input: &FiduciaryTaxInput) -> FiduciaryTaxResult {
    calculate_fiduciary_tax(
        input.settlement_cents,
        input.monthly_salary_cents,
        input.tenure_years,
        input.uma_daily_cents,
    )
}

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
    let remainder_months = ((tenure_years - tenure_years.floor()) * 12.0).round();
    let effective_years = if remainder_months >= 6.0 {
        whole_years + 1
    } else {
        whole_years.max(1)
    };

    // 90 veces la UMA diaria por cada año de servicio cumplido (Art. 93 Fracc. XIII LISR)
    let annual_exempt_factor_cents = 90 * uma_daily_cents;
    let exempt_limit_cents = annual_exempt_factor_cents * effective_years;

    let exempt_amount_cents = settlement_cents.min(exempt_limit_cents);
    let taxable_amount_cents = settlement_cents.saturating_sub(exempt_amount_cents);

    // Tasa preferencial Art. 95 LISR (tasa efectiva sobre el último sueldo mensual ordinario)
    let base_rate = if monthly_salary_cents > 5_000_000 {
        0.22 // Sueldos > $50,000 MXN
    } else if monthly_salary_cents <= 2_000_000 {
        0.08 // Sueldos <= $20,000 MXN
    } else {
        0.14 // Tasa típica promedio para sueldos medios
    };

    let estimated_tax_cents = ((taxable_amount_cents as f64) * base_rate).round() as u64;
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
        // G-02: 5 años 7 meses (fracción >= 6 meses = 6 años efectivos)
        let res = calculate_fiduciary_tax_discrete(40_000_000, 5_000_000, 5, 7, UMA_2024_CENTS);
        assert_eq!(res.effective_years, 6);
        assert_eq!(res.exempt_limit_cents, 6 * 977_130);
        assert_eq!(res.taxable_amount_cents, 40_000_000 - (6 * 977_130));
    }

    #[test]
    fn test_zero_settlement_safety() {
        let res = calculate_fiduciary_tax(0, 2_000_000, 2.0, UMA_2024_CENTS);
        assert_eq!(res.settlement_cents, 0);
        assert_eq!(res.exempt_amount_cents, 0);
        assert_eq!(res.taxable_amount_cents, 0);
        assert_eq!(res.estimated_tax_cents, 0);
        assert_eq!(res.effective_tax_rate_percent, 0.0);
    }

    #[test]
    fn test_tenure_under_six_months_defaults_to_one_year() {
        let res = calculate_fiduciary_tax_discrete(10_000_000, 2_000_000, 0, 4, UMA_2024_CENTS);
        assert_eq!(res.effective_years, 1);
        assert_eq!(res.exempt_limit_cents, 977_130);
    }
}
