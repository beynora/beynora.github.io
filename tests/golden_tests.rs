// tests/golden_tests.rs
// Sovereign Deterministic Golden Test Suite (N = 20 con 4 Controles Negativos + Art. 96 2026) for Beynora v0.8

use beynora_core::dag::{DagClassification, DagNode};
use beynora_core::{
    calculate_fiduciary_tax_discrete, calculate_monthly_isr_art96_cents, canonicalize_json,
    compute_canonical_sha256, detect_red_flags, evaluate_dag, sanitize_facts, DagState, Profile,
};
use serde_json::Value;
use std::collections::HashMap;
use std::fs;
use std::time::Instant;

fn read_workspace_file(rel: &str) -> String {
    let candidates = [rel.to_string(), format!("../../{}", rel), format!("../{}", rel)];
    candidates
        .iter()
        .find_map(|p| fs::read_to_string(p).ok())
        .unwrap_or_else(|| panic!("No se pudo leer {}", rel))
}

#[test]
fn test_twenty_golden_calibration_cases() {
    let json_content = read_workspace_file("tests/calibration_golden_cases.json");
    let root: Value =
        serde_json::from_str(&json_content).expect("Error al deserializar JSON de calibración");

    let mut profiles: HashMap<String, Profile> = HashMap::new();
    for (id, path) in [
        ("corporate_labor", "profiles/corporate_labor.json"),
        ("k12_school_bullying", "profiles/k12_school_bullying.json"),
    ] {
        let p: Profile = serde_json::from_str(&read_workspace_file(path))
            .expect("Perfil JSON válido");
        profiles.insert(id.to_string(), p);
    }

    let uma_daily_cents = root["uma_daily_cents"].as_u64().unwrap_or(10857);
    let cases = root["cases"].as_array().expect("cases debe ser un array");
    assert_eq!(cases.len(), 20, "Deben existir exactamente 20 casos canónicos");

    // Medir latencia sobre el núcleo determinista puro (sin I/O de disco)
    let start_compute = Instant::now();

    for case_val in cases {
        let case_id = case_val["id"].as_str().unwrap();
        let profile_id = case_val["profile_id"].as_str().unwrap();
        let inputs = &case_val["inputs"];
        let expected = &case_val["expected"];

        let prof = profiles
            .get(profile_id)
            .unwrap_or_else(|| panic!("Perfil {} no encontrado", profile_id));

        if let Some(expected_gate) = expected["fiduciary_gate"].as_str() {
            assert_eq!(
                prof.fiduciary_gate.gate_type, expected_gate,
                "Caso {}: gate esperado {} != {}",
                case_id, expected_gate, prof.fiduciary_gate.gate_type
            );
        }

        // 1. Linter Forense
        let raw_facts = inputs["raw_facts"].as_str().unwrap_or("");
        let sanitize_res = sanitize_facts(raw_facts);
        let expected_linter = expected["linter_triggered"].as_bool().unwrap_or(false);
        assert_eq!(
            sanitize_res.was_modified, expected_linter,
            "Caso {}: linter modificado={}, esperado={}",
            case_id, sanitize_res.was_modified, expected_linter
        );

        if let Some(substring) = expected["sanitized_facts_contains"].as_str() {
            assert!(
                sanitize_res.sanitized_text.contains(substring),
                "Caso {}: texto '{}' no contiene '{}'",
                case_id, sanitize_res.sanitized_text, substring
            );
        }

        // 2. Oráculo Fiscal Fiduciario (Laboral)
        if profile_id == "corporate_labor" {
            let tenure_years = inputs["tenure_years"].as_u64().unwrap();
            let tenure_months = inputs["tenure_months_remainder"].as_u64().unwrap() as u32;
            let monthly_salary = inputs["monthly_salary_cents"].as_u64().unwrap();
            let settlement = inputs["settlement_cents"].as_u64().unwrap();

            let tax_res = calculate_fiduciary_tax_discrete(
                settlement,
                monthly_salary,
                tenure_years,
                tenure_months,
                uma_daily_cents,
            );

            assert_eq!(tax_res.effective_years, expected["tenure_effective_years"].as_u64().unwrap(), "Caso {}", case_id);
            assert_eq!(tax_res.exempt_limit_cents, expected["exempt_limit_cents"].as_u64().unwrap(), "Caso {}", case_id);
            assert_eq!(tax_res.taxable_amount_cents, expected["taxable_cents"].as_u64().unwrap(), "Caso {}", case_id);
            if let Some(exp_tax) = expected["estimated_tax_cents"].as_u64() {
                assert_eq!(tax_res.estimated_tax_cents, exp_tax, "Caso {}: estimated_tax_cents", case_id);
            }
            if let Some(exp_net) = expected["net_settlement_cents"].as_u64() {
                assert_eq!(tax_res.net_settlement_cents, exp_net, "Caso {}: net_settlement_cents", case_id);
            }
        }

        // 3. Grafo Acíclico Dirigido (DAG) sin hardcodes de harness
        let claimant = inputs["claimant_name"]
            .as_str()
            .unwrap_or("Promovente Calibración");
        let channel = inputs["evidence_channel"]
            .as_str()
            .unwrap_or("Correo y bitácora");
        let dag_state = DagState {
            profile_id: profile_id.to_string(),
            claimant_name: claimant.to_string(),
            entity_name: inputs["authority_target"].as_str().unwrap_or("Entidad").to_string(),
            evidence_channel: channel.to_string(),
            has_certain_date: inputs["has_certain_date"].as_bool().unwrap_or(true),
            fact_description: sanitize_res.sanitized_text.clone(),
            selected_markers: vec![inputs["selected_marker"].as_str().unwrap().to_string()],
            leymann_weekly_freq: inputs["leymann_weekly_freq"].as_bool().unwrap_or(false),
            leymann_six_months: inputs["leymann_six_months"].as_bool().unwrap_or(false),
            popperian_passed: inputs["popperian_passed"].as_bool().unwrap_or(true),
            popperian_unanswered: inputs["popperian_unanswered"].as_bool().unwrap_or(false),
            fiduciary_gate_active: inputs["fiduciary_gate_active"].as_bool().unwrap_or(true),
            golden_bridge_accepted: inputs["golden_bridge_accepted"].as_bool().unwrap_or(true),
            incident_date: None,
            sub_gate_id: None,
            available_sub_gates: Vec::new(),
        };

        let eval = evaluate_dag(&dag_state);
        let expected_can_emit = expected["can_emit_cedula"].as_bool().unwrap_or(true);
        assert_eq!(
            eval.can_emit_cedula, expected_can_emit,
            "Caso {}: can_emit_cedula={} != esperado={} ({:?})",
            case_id, eval.can_emit_cedula, expected_can_emit, eval.fail_fast_reason
        );

        if let Some(expected_cls) = expected["classification"].as_str() {
            let actual_cls = match eval.classification {
                DagClassification::SystematicLipt5dAccredited => "SystematicLipt5dAccredited",
                DagClassification::PreventiveEarlyWarning => "PreventiveEarlyWarning",
            };
            assert_eq!(actual_cls, expected_cls, "Caso {}: clasificación", case_id);
        }

        // 4. Criptografía RFC 8785 + SHA-256
        let canonical = canonicalize_json(case_val).expect("Canonicalización fallida");
        let hash = compute_canonical_sha256(&canonical);
        assert_eq!(hash.len(), 64, "SHA-256 debe tener 64 chars hex");
    }

    let elapsed = start_compute.elapsed();
    println!(
        "\n✅ GOLDEN TEST SUITE: 20/20 casos (con controles negativos) superados en {:.2} ms",
        elapsed.as_secs_f64() * 1000.0
    );

    #[cfg(not(debug_assertions))]
    assert!(
        elapsed.as_millis() < 15,
        "La suite en release tomó {} ms (> 15 ms)",
        elapsed.as_millis()
    );
}

#[test]
fn test_all_declarative_profiles_validation() {
    let profile_paths = [
        "profiles/corporate_labor.json",
        "profiles/k12_school_bullying.json",
        "profiles/stubs/border_consular.json",
        "profiles/stubs/hospital_residency.json",
        "profiles/stubs/commercial_gpa.json",
    ];

    for path_str in profile_paths {
        let content = read_workspace_file(path_str);
        let profile: Profile = serde_json::from_str(&content)
            .unwrap_or_else(|e| panic!("Error deserializando {}: {}", path_str, e));
        assert!(
            profile.validate().is_ok(),
            "Perfil {} falló validación: {:?}",
            path_str,
            profile.validate().err()
        );
    }
}

#[test]
fn test_v07_art96_red_flags_and_golden_bridge_invariants() {
    assert_eq!(calculate_monthly_isr_art96_cents(2_000_000), 238_365);
    assert_eq!(calculate_monthly_isr_art96_cents(5_000_000), 910_782);

    let rf = detect_red_flags("El jefe siempre actúa como narcisista y eso es delito.");
    assert_eq!(rf.len(), 3);

    let mut d = DagState::default();
    d.has_certain_date = true;
    d.selected_markers = vec!["LIPT_12".to_string()];
    d.fact_description = "ó".repeat(14);
    assert_eq!(evaluate_dag(&d).current_unlocked_node, DagNode::Node0ObservableFact);

    d.fact_description = "ó".repeat(15);
    d.golden_bridge_accepted = false;
    assert_eq!(evaluate_dag(&d).current_unlocked_node, DagNode::Node4GoldenBridge);
}

use beynora_core::crypto::ReceiptPayloadV2;
use beynora_core::linter::detect_emergency_triage;

#[test]
fn test_v08_art93_under_six_months_and_sub_gates() {
    let under_six = calculate_fiduciary_tax_discrete(10_000_000, 2_000_000, 0, 4, 11_731);
    assert_eq!(under_six.effective_years, 0);
    assert_eq!(under_six.exempt_limit_cents, 0);
    assert_eq!(under_six.taxable_amount_cents, 10_000_000);

    // Art. 93-XIII estricto: fracción > 6 meses (6 exactos = 0; 7 = 1)
    let at_six = calculate_fiduciary_tax_discrete(10_000_000, 2_000_000, 0, 6, 11_731);
    assert_eq!(at_six.effective_years, 0);
    assert_eq!(at_six.exempt_limit_cents, 0);

    let over_six = calculate_fiduciary_tax_discrete(10_000_000, 2_000_000, 0, 7, 11_731);
    assert_eq!(over_six.effective_years, 1);
    assert_eq!(over_six.exempt_limit_cents, 90 * 11_731);

    let missing_sal = calculate_fiduciary_tax_discrete(10_000_000, 0, 1, 0, 11_731);
    assert!(missing_sal.missing_salary_basis);
    assert_eq!(missing_sal.estimated_tax_cents, 0);

    let labor: Profile = serde_json::from_str(&read_workspace_file("profiles/corporate_labor.json"))
        .expect("Perfil corporate_labor.json válido");
    let school: Profile = serde_json::from_str(&read_workspace_file("profiles/k12_school_bullying.json"))
        .expect("Perfil k12_school_bullying.json válido");
    assert_eq!(labor.schema_version, "0.9.1");
    assert_eq!(school.schema_version, "1.0.0");
    assert_eq!(labor.sub_gates.len(), 3);
    assert_eq!(labor.sub_gates[0].id, "corporate_sox");
    assert_eq!(labor.sub_gates[1].id, "pyme_stps");
    assert_eq!(labor.sub_gates[2].id, "public_oic");
    assert!(!labor.sub_gates[1].clause_text.contains("SOX"));
    assert!(!labor.sub_gates[1].clause_text.contains("D&O"));
    assert!(labor.sub_gates[1].legal_citations.iter().all(|c| !c.contains("SOX") && !c.contains("D&O")));
    assert!(labor.sub_gates[2].legal_citations.iter().all(|c| !c.contains("SOX") && !c.contains("D&O")));
    let kit = labor.kit_ventanilla.expect("kit_ventanilla presente");
    assert!(kit.acta_it_plantilla.contains("Laptop"));
}

#[test]
fn test_v091_emergency_triage_and_receipt_v2() {
    let em = detect_emergency_triage("Recibí una amenaza de muerte y agresión física en planta.");
    assert!(!em.is_empty());
    let clean = detect_emergency_triage("Me excluyeron de las minutas de seguimiento de noviembre.");
    assert!(clean.is_empty());

    let receipt = ReceiptPayloadV2 {
        schema: "beynora.receipt.v2".to_string(),
        scope: "laboral".to_string(),
        sub_gate: "corporate_sox".to_string(),
        date: "2026-10-15".to_string(),
        claimant_name: "Ana".to_string(),
        entity_name: "Corp".to_string(),
        rfc: "ABC010101AA1".to_string(),
        domicilio: "Reforma 10".to_string(),
        evidence_channel: "Correo".to_string(),
        facts_digest: "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9".to_string(),
        classification: "SystematicLipt5dAccredited".to_string(),
        lipt_markers: vec!["LIPT_12".to_string()],
        tenure_tenths: 30,
        settlement_proposed_cents: 18_000_000,
        exempt_cents: 3_167_370,
        golden_bridge_accepted: true,
    };
    let h = beynora_core::crypto::canonical_receipt_v2_sha256(&receipt).expect("SHA receipt v2");
    assert_eq!(h.len(), 64);
}

#[test]
fn test_v101_multilang_profiles_packs_and_geometry_guard() {
    use beynora_core::compiler::{
        audit_paper_geometry_anti_letter, discover_complete_packs, load_language_pack,
        project_ui_presets,
    };
    use beynora_core::crypto::verify_receipt_json_bundle;
    use beynora_core::dag::is_valid_non_future_iso_date;
    use std::path::Path;

    let lang_dir = if Path::new("languages").exists() {
        Path::new("languages")
    } else {
        Path::new("../../languages")
    };
    let prof_dir = if Path::new("profiles").exists() {
        Path::new("profiles")
    } else {
        Path::new("../../profiles")
    };

    let packs = discover_complete_packs(lang_dir).expect("discover 4 complete packs");
    let slugs: Vec<&str> = packs.iter().map(|p| p.slug.as_str()).collect();
    assert_eq!(slugs, vec!["es-mx", "en-us", "fr-fr", "he-il"]);
    for pack in &packs {
        assert!(pack.prescription_warn_days >= 45, "warn days missing on {}", pack.slug);
        let assets = load_language_pack(lang_dir, &pack.slug, prof_dir).expect("load pack");
        let presets = project_ui_presets(&assets.presets);
        let arr = presets.as_array().expect("ordered array");
        assert_eq!(arr[0]["id"], "G-01", "first preset must be G-01 in {}", pack.slug);
        assert_eq!(arr.last().unwrap()["id"], "BLANK", "BLANK must be last in {}", pack.slug);

        for pname in ["corporate_labor.json", "k12_school_bullying.json"] {
            let p_path = if pack.slug == "es-mx" {
                format!("profiles/{}", pname)
            } else {
                format!("languages/{}/profiles/{}", pack.slug, pname)
            };
            let prof: Profile = serde_json::from_str(&read_workspace_file(&p_path))
                .unwrap_or_else(|e| panic!("JSON inválido {}: {}", p_path, e));
            assert!(prof.validate().is_ok(), "Perfil inválido {}", p_path);
            let expected_cat = if pname == "k12_school_bullying.json" { 18 } else { 45 };
            assert_eq!(prof.lipt_catalog.len(), expected_cat, "Catálogo 5D incompleto en {}", p_path);
        }
    }

    assert!(audit_paper_geometry_anti_letter("<html><style>@page{size:A4 portrait}</style></html>", "A4").is_ok());
    assert!(audit_paper_geometry_anti_letter("<html><style>.s{width:215.9mm}</style></html>", "A4").is_err());

    assert!(is_valid_non_future_iso_date("2024-02-29", (2026, 12, 4)));
    assert!(!is_valid_non_future_iso_date("2025-02-29", (2026, 12, 4)));

    let vectors_raw = read_workspace_file("tests/receipt_v2_vectors.json");
    let vecs: Value = serde_json::from_str(&vectors_raw).expect("vectors json");
    let b = serde_json::json!({
        "sha256": vecs[0]["expected_sha256"],
        "receipt": vecs[0]["receipt"]
    })
    .to_string();
    assert!(verify_receipt_json_bundle(&b, None).is_ok());
}

#[test]
fn test_v320_capabilities_school_checklist_oic_and_runtime_t_keys() {
    use beynora_core::compiler::{
        audit_runtime_t_keys_coverage, discover_complete_packs, extract_js_t_keys,
        load_language_pack, project_runtime_strings_auto, project_ui_profile,
        validate_public_subgates_fail_closed,
    };
    use std::path::Path;

    let lang_dir = if Path::new("languages").exists() {
        Path::new("languages")
    } else {
        Path::new("../../languages")
    };
    let prof_dir = if Path::new("profiles").exists() {
        Path::new("profiles")
    } else {
        Path::new("../../profiles")
    };
    let js_dir = if Path::new("web/js").exists() {
        Path::new("web/js")
    } else {
        Path::new("../../web/js")
    };

    let extracted = extract_js_t_keys(js_dir).expect("extract js t keys");
    assert!(extracted.contains(&"chkOtherMarker".to_string()));
    assert!(extracted.contains(&"lblMarkers".to_string()));
    assert!(extracted.contains(&"lblFacts".to_string()));

    let packs = discover_complete_packs(lang_dir).expect("4 packs");
    for pack in &packs {
        let assets = load_language_pack(lang_dir, &pack.slug, prof_dir).expect("load pack");
        let is_mx = pack.jurisdiction_id.eq_ignore_ascii_case("MX");
        let rt = project_runtime_strings_auto(&assets.strings, &extracted, is_mx);
        audit_runtime_t_keys_coverage(&extracted, &rt, &assets.strings, is_mx, &pack.slug)
            .expect("100% runtime t() key coverage");

        let school_path = if pack.slug == "es-mx" {
            "profiles/k12_school_bullying.json".to_string()
        } else {
            format!("languages/{}/profiles/k12_school_bullying.json", pack.slug)
        };
        let school_val: Value = serde_json::from_str(&read_workspace_file(&school_path)).unwrap();
        let proj = project_ui_profile(&school_val);
        let chk = proj["kit_ventanilla"]["it_backup_checklist"]
            .as_array()
            .expect("school it_backup_checklist projected");
        assert!(!chk.is_empty(), "school checklist empty in {}", pack.slug);
        assert_eq!(proj["caps"]["itChk"], true);
        assert_eq!(proj["caps"]["itActa"], false);
        assert_eq!(proj["caps"]["liptCodes"], false);
        assert_eq!(proj["caps"]["isSchool"], true);
    }

    let bad_oic = serde_json::json!({
        "sub_gates": [{ "id": "public_oic", "clause_text": "SOX whistleblower" }]
    });
    assert!(validate_public_subgates_fail_closed(&bad_oic, "es-mx").is_err());
}

#[test]
fn test_v330_lossless_projection_ternary_extract_and_tx_veto() {
    use beynora_core::compiler::{audit_multilingual_invariants, project_ui_profile};
    use beynora_core::compiler::i18n_extract::extract_t_keys_from_source;

    // 1. Veto contra fuga tx: y jerga inglesa en es-mx
    assert!(audit_multilingual_invariants("<p>tx: 123</p>", "es-mx", "ltr").is_err());
    assert!(audit_multilingual_invariants("<p>Entrega DvP ante CFCRL</p>", "es-mx", "ltr").is_err());
    assert!(audit_multilingual_invariants("<p>Con Garden Leave activo</p>", "es-mx", "ltr").is_err());

    // 2. Extractor ternario + tx(...)
    let keys = extract_t_keys_from_source(r#"const k = t(cond ? "histStatusAcuse" : "histStatusPendiente"); const r = tx("lblRfc");"#);
    assert!(keys.contains(&"histStatusAcuse".to_string()));
    assert!(keys.contains(&"histStatusPendiente".to_string()));
    assert!(keys.contains(&"lblRfc".to_string()));

    // 3. Proyección sin pérdidas K-12 rehire_clause_text y statutory_article
    let k12: Value = serde_json::from_str(&read_workspace_file("profiles/k12_school_bullying.json")).unwrap();
    let proj = project_ui_profile(&k12);
    assert_eq!(proj["golden_bridge"]["rehire_clause_text"], "Resguardo Inmediato sin Estigma");
    assert_eq!(proj["golden_bridge"]["statutory_article"], "SEP / LGDNNA y Ley Estatal");
    assert_eq!(proj["caps"]["rehire"], false);
    assert_eq!(proj["caps"]["isSchool"], true);

    // 4. v5.0: public_oic proyecta tax_guidance_text, oculta deterrence_threshold y exporta availableLangs[].autonym
    let corp: Value = serde_json::from_str(&read_workspace_file("profiles/corporate_labor.json")).unwrap();
    let corp_proj = project_ui_profile(&corp);
    assert!(corp_proj["fiduciary_gate"].get("deterrence_threshold").is_none());
    let oic = corp_proj["sub_gates"]
        .as_array()
        .unwrap()
        .iter()
        .find(|g| g["id"] == "public_oic")
        .expect("public_oic present");
    assert!(oic["tax_guidance_text"].as_str().unwrap_or("").contains("OIC"));

    let lang_dir = if std::path::Path::new("languages").exists() { std::path::Path::new("languages") } else { std::path::Path::new("../../languages") };
    let packs = beynora_core::compiler::discover_complete_packs(lang_dir).expect("4 packs");
    let avail = beynora_core::compiler::build_available_langs_json(&packs, &packs[0]);
    let arr = avail.as_array().unwrap();
    assert!(arr.iter().any(|x| x["autonym"] == "Español (MX)"));
    assert!(arr.iter().any(|x| x["autonym"] == "עברית (IL)" && x["dir"] == "rtl"));
}
