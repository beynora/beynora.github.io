// crates/beynora-core/src/lib.rs
// Sovereign Deterministic Fiduciary Oracle for Beynora (Rust 2024)

pub mod profile;
pub mod tax;
pub mod crypto;
pub mod linter;
pub mod dag;
pub mod compiler;

pub use profile::{
    FiduciaryGateConfig, GoldenBridgeConfig, LegalDrawerContent, LeymannMarker, LiptQuestion,
    Profile, SubGateConfig,
};
pub use tax::{
    calculate_fiduciary_tax, calculate_fiduciary_tax_discrete, calculate_monthly_isr_art96_cents,
    FiduciaryTaxResult,
};
pub use crypto::{canonicalize_json, compute_canonical_sha256};
pub use linter::{detect_red_flags, sanitize_facts, ForensicRule, RedFlagMatch, SanitizeResult, FORENSIC_RULES};
pub use dag::{evaluate_dag, DagEvaluation, DagNode, DagState};
pub use compiler::{compile_quine, BuildManifest, CompilerConfig};
