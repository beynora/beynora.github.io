// crates/beynora-core/src/linter.rs
// Sovereign Forensic Lexicon Sanitizer: NVC (Rosenberg), Anti-DARVO LIPT-5D & Ley IV (Landry 2022)
// Fuente Única de Verdad compilada desde profiles/forensic_rules.json (GOLD-467)

use serde::{Deserialize, Serialize};
use std::cmp::Ordering;
use std::sync::OnceLock;

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ForensicRuleOwned {
    pub id: String,
    pub lang: String,
    pub pattern_terms: Vec<String>,
    pub replacement: String,
    pub statutory_basis: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RedFlagRuleOwned {
    pub id: String,
    pub pattern_terms: Vec<String>,
    pub guidance: String,
    #[serde(default)]
    pub universal_guidance: Option<String>,
    #[serde(default)]
    pub scopes: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RedFlagMatch {
    pub id: String,
    pub term: String,
    pub guidance: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
struct ForensicRulesFile {
    rules: Vec<ForensicRuleOwned>,
    #[serde(default)]
    red_flag_terms: Vec<RedFlagRuleOwned>,
    #[serde(default)]
    emergency_triage_terms: Vec<RedFlagRuleOwned>,
}

const FORENSIC_RULES_JSON: &str = include_str!("../../../profiles/forensic_rules.json");
static PARSED_RULES_FILE: OnceLock<ForensicRulesFile> = OnceLock::new();

fn rules_file() -> &'static ForensicRulesFile {
    PARSED_RULES_FILE.get_or_init(|| {
        serde_json::from_str(FORENSIC_RULES_JSON)
            .expect("profiles/forensic_rules.json debe ser JSON válido")
    })
}

pub fn forensic_rules() -> &'static [ForensicRuleOwned] {
    rules_file().rules.as_slice()
}

pub fn red_flag_rules() -> &'static [RedFlagRuleOwned] {
    rules_file().red_flag_terms.as_slice()
}

pub fn emergency_triage_rules() -> &'static [RedFlagRuleOwned] {
    rules_file().emergency_triage_terms.as_slice()
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct SanitizeResult {
    pub original_text: String,
    pub sanitized_text: String,
    pub rules_applied: Vec<String>,
    pub was_modified: bool,
}

fn is_word_char(c: char) -> bool {
    c.is_alphanumeric() || c == '_'
}

/// Reemplaza todas las ocurrencias de `term` con fronteras de palabra y seguridad UTF-8 completa.
fn replace_term_global_boundary(text: &str, term: &str, replacement: &str) -> (String, bool) {
    let term_lower: Vec<char> = term.to_lowercase().chars().collect();
    if term_lower.is_empty() {
        return (text.to_string(), false);
    }

    let mut lower_chars: Vec<(char, usize, usize, char)> = Vec::with_capacity(text.len());
    for (byte_start, orig_ch) in text.char_indices() {
        let byte_end = byte_start + orig_ch.len_utf8();
        for lc in orig_ch.to_lowercase() {
            lower_chars.push((lc, byte_start, byte_end, orig_ch));
        }
    }

    let n = lower_chars.len();
    let m = term_lower.len();
    if n < m {
        return (text.to_string(), false);
    }

    let mut out = String::with_capacity(text.len());
    let mut last_byte_copied = 0usize;
    let mut i = 0usize;
    let mut changed = false;

    while i + m <= n {
        let mut matched = true;
        for j in 0..m {
            if lower_chars[i + j].0 != term_lower[j] {
                matched = false;
                break;
            }
        }

        if matched {
            let match_byte_start = lower_chars[i].1;
            let match_byte_end = lower_chars[i + m - 1].2;
            let left_ok = i == 0 || !is_word_char(lower_chars[i - 1].3);
            let right_ok = i + m == n || !is_word_char(lower_chars[i + m].3);

            if left_ok && right_ok && match_byte_start >= last_byte_copied {
                out.push_str(&text[last_byte_copied..match_byte_start]);
                out.push_str(replacement);
                last_byte_copied = match_byte_end;
                changed = true;
                i += m;
                continue;
            }
        }
        i += 1;
    }

    if !changed {
        return (text.to_string(), false);
    }
    out.push_str(&text[last_byte_copied..]);
    (out, true)
}

/// Sanitiza un relato de hechos sustituyendo expresiones viscerales, injuriosas o de culpa colectiva
/// por enunciaciones asépticas periciales desde `profiles/forensic_rules.json`.
pub fn sanitize_facts(raw_text: &str) -> SanitizeResult {
    let mut current_text = raw_text.to_string();
    let mut applied = Vec::new();

    for rule in forensic_rules() {
        let mut terms: Vec<&str> = rule.pattern_terms.iter().map(|s| s.as_str()).collect();
        terms.sort_by(|a, b| match b.len().cmp(&a.len()) {
            Ordering::Equal => a.cmp(b),
            ord => ord,
        });

        let mut rule_triggered = false;
        for term in terms {
            let (next_text, replaced) =
                replace_term_global_boundary(&current_text, term, &rule.replacement);
            if replaced {
                rule_triggered = true;
                current_text = next_text;
            }
        }
        if rule_triggered {
            applied.push(rule.id.clone());
        }
    }

    SanitizeResult {
        original_text: raw_text.to_string(),
        sanitized_text: current_text.clone(),
        rules_applied: applied,
        was_modified: current_text != raw_text,
    }
}

fn contains_term_with_word_boundary(text: &str, term: &str) -> bool {
    let (_, found) = replace_term_global_boundary(text, term, "");
    found
}

fn scan_term_rules(raw_text: &str, rules: &[RedFlagRuleOwned]) -> Vec<RedFlagMatch> {
    let mut matches = Vec::new();
    for rule in rules {
        for term in &rule.pattern_terms {
            if contains_term_with_word_boundary(raw_text, term) {
                matches.push(RedFlagMatch {
                    id: rule.id.clone(),
                    term: term.clone(),
                    guidance: rule.guidance.clone(),
                });
                break;
            }
        }
    }
    matches
}

/// Detecta términos subjetivos, absolutos o calificaciones penales que debilitan un relato fáctico.
pub fn detect_red_flags(raw_text: &str) -> Vec<RedFlagMatch> {
    scan_term_rules(raw_text, red_flag_rules())
}

/// Detecta señales de violencia física, abuso sexual o amenazas graves para triaje de emergencia (Arbitraje 26).
pub fn detect_emergency_triage(raw_text: &str) -> Vec<RedFlagMatch> {
    detect_emergency_triage_scoped(raw_text, "all")
}

/// Filtra triaje de emergencia por ámbito (`"laboral"` adulto vs. `"escolar"` menor) devolviendo todas las coincidencias activas.
pub fn detect_emergency_triage_scoped(raw_text: &str, scope: &str) -> Vec<RedFlagMatch> {
    let filtered: Vec<RedFlagRuleOwned> = emergency_triage_rules()
        .iter()
        .filter(|r| {
            scope.eq_ignore_ascii_case("all")
                || r.scopes.is_empty()
                || r.scopes.iter().any(|s| s == "all" || s.eq_ignore_ascii_case(scope))
        })
        .cloned()
        .collect();
    scan_term_rules(raw_text, &filtered)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_sanitization_removes_multiple_insults_globally() {
        let raw = "Mi jefe es un IDIOTA y otro departamento tiene otro idiota y un psicópata.";
        let res = sanitize_facts(raw);
        assert!(res.was_modified);
        assert!(!res.sanitized_text.to_lowercase().contains("idiota"));
        assert!(!res.sanitized_text.to_lowercase().contains("psicópata"));
        assert_eq!(res.rules_applied[0], "RULE_INSULT_SUPERVISOR");
    }

    #[test]
    fn test_word_boundary_prevents_false_substring_match() {
        let raw = "El documento describe un caso de anticorrupto preventivo sin insultos.";
        let res = sanitize_facts(raw);
        assert!(!res.was_modified);
        assert_eq!(res.sanitized_text, raw);
    }

    #[test]
    fn test_utf8_casefold_safety_no_panic() {
        let raw = "İstanbul y el supervisor es un PSICÓPATA en la reunión.";
        let res = sanitize_facts(raw);
        assert!(res.was_modified);
        assert!(res.sanitized_text.contains("incurre en conducta asimétrica"));
    }

    #[test]
    fn test_collective_demonization_rule_ley_iv() {
        let raw = "La gerencia dice que todos son iguales y que es una conspiración para destruirme.";
        let res = sanitize_facts(raw);
        assert!(res.was_modified);
        assert!(res.rules_applied.contains(&"RULE_COLLECTIVE_DEMONIZATION".to_string()));
        assert!(res.sanitized_text.contains("actos específicos atribuibles a personas identificadas"));
    }

    #[test]
    fn test_neutral_text_is_unmodified() {
        let raw = "El supervisor me dio instrucciones contradictorias el dia 12 de marzo a las 10:00 hrs.";
        let res = sanitize_facts(raw);
        assert!(!res.was_modified);
        assert_eq!(res.sanitized_text, raw);
        assert!(res.rules_applied.is_empty());
    }

    #[test]
    fn test_school_negligence_sanitization() {
        let raw = "El director encubre a chamacos delincuentes en el patio.";
        let res = sanitize_facts(raw);
        assert!(res.was_modified);
        assert!(res.sanitized_text.contains("omisión de los protocolos"));
    }

    #[test]
    fn test_ssot_forensic_rules_ids_cover_core_taxonomy() {
        let json_ids: Vec<&str> = forensic_rules().iter().map(|r| r.id.as_str()).collect();
        let expected_ids = vec![
            "RULE_INSULT_SUPERVISOR",
            "RULE_VERBAL_AGGRESSION",
            "RULE_PRISON_THREAT",
            "RULE_SCHOOL_NEGLIGENCE",
            "RULE_ENVY_RETALIATION",
            "RULE_COLLECTIVE_DEMONIZATION",
        ];
        assert_eq!(json_ids, expected_ids);
    }

    #[test]
    fn test_detect_red_flags_detects_absolutes_diagnosis_and_legal_labels() {
        let hits = detect_red_flags("El jefe siempre actúa como un narcisista y eso es delito.");
        let ids: Vec<&str> = hits.iter().map(|h| h.id.as_str()).collect();
        assert_eq!(ids, vec!["RF_ABSOLUTE", "RF_DIAGNOSIS", "RF_LEGAL_LABEL"]);

        let clean = detect_red_flags("El 14 de octubre a las 09:00 hrs cerró acceso al sistema.");
        assert!(clean.is_empty());
    }

    #[test]
    fn test_detect_emergency_triage_triggers_and_ignores_clean_text() {
        let hits = detect_emergency_triage("Hubo amenaza de muerte y lesión física en la salida.");
        let ids: Vec<&str> = hits.iter().map(|h| h.id.as_str()).collect();
        assert_eq!(ids, vec!["EM_PHYSICAL_VIOLENCE", "EM_SEVERE_THREAT"]);

        let clean = detect_emergency_triage("Me excluyeron de la junta semanal de equipo.");
        assert!(clean.is_empty());
    }

    #[test]
    fn test_compound_insult_grammar_no_dangling_article() {
        let raw = "Mi jefe es un idiota y es un psicópata frente al equipo.";
        let res = sanitize_facts(raw);
        assert!(res.was_modified);
        assert!(
            !res.sanitized_text.contains("es un incurre en"),
            "No debe dejar artículo colgante: {}",
            res.sanitized_text
        );
        assert!(res.sanitized_text.starts_with("Mi jefe incurre en conducta"));
    }

    #[test]
    fn test_detect_emergency_triage_scoped_isolates_school_and_labor() {
        let school = detect_emergency_triage_scoped("Reporto acoso sexual en escuela.", "escolar");
        let school_ids: Vec<&str> = school.iter().map(|h| h.id.as_str()).collect();
        assert!(school_ids.contains(&"EM_CHILD_ABUSE"));
        assert!(!school_ids.contains(&"EM_SEXUAL_ABUSE"));

        let labor = detect_emergency_triage_scoped("Reporto acoso sexual en planta.", "laboral");
        let labor_ids: Vec<&str> = labor.iter().map(|h| h.id.as_str()).collect();
        assert!(labor_ids.contains(&"EM_SEXUAL_ABUSE"));
        assert!(!labor_ids.contains(&"EM_CHILD_ABUSE"));
    }
}
