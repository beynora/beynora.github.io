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
    Profile,
};
pub use tax::{calculate_fiduciary_tax, calculate_fiduciary_tax_discrete, FiduciaryTaxResult};
pub use crypto::{canonicalize_json, compute_canonical_sha256, hash_record};
pub use linter::{sanitize_facts, ForensicRule, SanitizeResult, FORENSIC_RULES};
pub use dag::{evaluate_dag, DagEvaluation, DagNode, DagState};
pub use compiler::{compile_quine, BuildManifest, CompilerConfig};
