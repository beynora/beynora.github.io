// crates/beynora-core/src/main.rs
// Sovereign CLI Chasis for Beynora (Apple HIG & Multi-Quine SSOT)

use beynora_core::compiler::{
    audit_html_invariants, discover_complete_packs, emit_satellites_and_checksums,
    load_language_pack, write_lang_manifest, LangManifestEntry,
};
use beynora_core::crypto::verify_receipt_json_bundle;
use beynora_core::{compile_quine, CompilerConfig};
use std::env;
use std::fs;
use std::path::Path;

fn parse_flag_value(args: &[String], flag: &str) -> Option<String> {
    let eq_prefix = format!("{}=", flag);
    for i in 0..args.len() {
        if args[i] == flag {
            return args.get(i + 1).cloned();
        } else if let Some(val) = args[i].strip_prefix(&eq_prefix) {
            return Some(val.to_string());
        }
    }
    None
}

fn parse_lang_arg(args: &[String]) -> String {
    parse_flag_value(args, "--lang").unwrap_or_else(|| "es".to_string())
}

fn compile_pack(
    web_dir: &str,
    dist_webapp_dir: &str,
    profiles_dir: &str,
    languages_dir: &str,
    output_dir: &str,
    lang_code: &str,
) -> Result<(LangManifestEntry, usize), String> {
    let loaded = load_language_pack(Path::new(languages_dir), lang_code, Path::new(profiles_dir))?;
    let slug = loaded.pack.slug.clone();
    let cfg = CompilerConfig {
        web_dir: web_dir.to_string(),
        dist_webapp_dir: dist_webapp_dir.to_string(),
        profiles_dir: profiles_dir.to_string(),
        languages_dir: languages_dir.to_string(),
        lang: lang_code.to_string(),
        output_html_path: format!("{}/{}/index.html", output_dir, slug),
        max_bytes_limit: 190_000,
        max_dom_nodes: 420,
    };
    let manifest = compile_quine(&cfg)?;
    if slug == "es-mx" {
        let mut root_cfg = cfg;
        root_cfg.output_html_path = format!("{}/beynora.html", output_dir);
        compile_quine(&root_cfg)?;
    }
    let entry = LangManifestEntry {
        code: loaded.pack.code,
        slug: slug.clone(),
        autonym: loaded.pack.autonym,
        direction: loaded.pack.direction,
        locale: loaded.pack.locale,
        page_size: loaded.pack.page_size,
        currency: loaded.pack.currency,
        jurisdiction_id: loaded.pack.jurisdiction_id,
        status: loaded.pack.status,
        coverage: 1.0,
        path: if slug == "es-mx" { "/".to_string() } else { format!("/{}/", slug) },
        html_size_bytes: manifest.html_size_bytes,
        dom_nodes: manifest.dom_nodes,
        sha256: manifest.sha256_hash,
    };
    Ok((entry, manifest.html_size_bytes))
}

fn main() {
    let args: Vec<String> = env::args().collect();
    if let Some(receipt_path) = parse_flag_value(&args, "--verify-receipt") {
        let expected = parse_flag_value(&args, "--expected");
        let raw = fs::read_to_string(&receipt_path).unwrap_or_else(|e| {
            eprintln!("❌ No se pudo leer {}: {}", receipt_path, e);
            std::process::exit(1);
        });
        match verify_receipt_json_bundle(&raw, expected.as_deref()) {
            Ok(rep) => {
                println!(
                    "✅ RECIBO VÁLIDO ({}): sha256={} (anexos={})",
                    rep.schema, rep.computed_sha256, rep.attached_files.len()
                );
                return;
            }
            Err(err) => {
                eprintln!("❌ VERIFICACIÓN FALLIDA: {}", err);
                std::process::exit(1);
            }
        }
    }

    let has_audit_flag = args.iter().any(|a| a == "--audit-budget" || a == "--audit");
    let _has_build_flag = args.iter().any(|a| a == "--build-quine" || a == "--build");
    let lang = parse_lang_arg(&args);

    let (web_dir, dist_webapp_dir, profiles_dir, languages_dir, output_dir) =
        if Path::new("web").exists() {
            ("web", "dist_webapp", "profiles", "languages", "dist")
        } else if Path::new("beynora/web").exists() {
            (
                "beynora/web",
                "beynora/dist_webapp",
                "beynora/profiles",
                "beynora/languages",
                "beynora/dist",
            )
        } else if Path::new("../../web").exists() {
            (
                "../../web",
                "../../dist_webapp",
                "../../profiles",
                "../../languages",
                "../../dist",
            )
        } else {
            ("../web", "../dist_webapp", "../profiles", "../languages", "../dist")
        };

    println!("\n🛡️  BEYNORA v{} — CHASIS SOBERANO EN SILICIO (lang={})", env!("CARGO_PKG_VERSION"), lang);
    println!("===========================================================");

    if lang.eq_ignore_ascii_case("all") {
        let packs = discover_complete_packs(Path::new(languages_dir)).unwrap_or_else(|e| {
            eprintln!("❌ Error descubriendo paquetes: {}", e);
            std::process::exit(1);
        });
        if packs.is_empty() {
            eprintln!("❌ No hay paquetes aprobados en {}", languages_dir);
            std::process::exit(1);
        }
        let mut entries = Vec::new();
        for p in &packs {
            let arg = if p.slug == "es-mx" { "es" } else { p.slug.as_str() };
            match compile_pack(web_dir, dist_webapp_dir, profiles_dir, languages_dir, output_dir, arg) {
                Ok((entry, bytes)) => {
                    println!(
                        "✅ [{}] {}/index.html — {} B ({:.2} KB), {} DOM, dir={}",
                        entry.slug, output_dir, bytes, bytes as f64 / 1024.0, entry.dom_nodes, entry.direction
                    );
                    if has_audit_flag {
                        let html = fs::read_to_string(format!("{}/{}/index.html", output_dir, entry.slug))
                            .expect("read compiled quine");
                        if let Err(err) = audit_html_invariants(&html, 190_000, 420) {
                            eprintln!("❌ Auditoría [{}] fallida: {}", entry.slug, err);
                            std::process::exit(1);
                        }
                    }
                    entries.push(entry);
                }
                Err(e) => {
                    eprintln!("❌ Error compilando '{}': {}", p.slug, e);
                    std::process::exit(1);
                }
            }
        }
        if let Err(e) = write_lang_manifest(Path::new(output_dir), &entries) {
            eprintln!("❌ Error escribiendo lang_manifest.json: {}", e);
            std::process::exit(1);
        }
        let satellites = emit_satellites_and_checksums(Path::new(output_dir), &entries).unwrap_or_else(|e| {
            eprintln!("❌ Error emitiendo satélites / SHA256SUMS.txt: {}", e);
            std::process::exit(1);
        });
        println!(
            "\n✅ MULTI-QUINE COMPLETADO: {} idiomas + {} satélites + lang_manifest.json + SHA256SUMS.txt",
            entries.len(),
            satellites.len()
        );
        return;
    }

    let (entry, _) = compile_pack(web_dir, dist_webapp_dir, profiles_dir, languages_dir, output_dir, &lang)
        .unwrap_or_else(|e| {
            eprintln!("❌ Error compilando Quine '{}': {}", lang, e);
            std::process::exit(1);
        });
    println!(
        "✅ Compilación Exitosa [{}]: {} B ({:.2} KB), {} DOM, SHA-256={}",
        entry.slug,
        entry.html_size_bytes,
        entry.html_size_bytes as f64 / 1024.0,
        entry.dom_nodes,
        entry.sha256
    );
    if has_audit_flag {
        let out_file = format!("{}/{}/index.html", output_dir, entry.slug);
        let content = fs::read_to_string(&out_file).expect("read compiled quine");
        match audit_html_invariants(&content, 190_000, 420) {
            Ok(report) => println!("   📦 Audit OK: {} B, {} DOM, C=0 bits", report.size_bytes, report.dom_nodes),
            Err(err) => {
                eprintln!("❌ Auditoría fallida: {}", err);
                std::process::exit(1);
            }
        }
    }
}
