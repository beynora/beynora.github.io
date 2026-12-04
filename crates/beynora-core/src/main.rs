// crates/beynora-core/src/main.rs
// Sovereign CLI Chasis for Beynora v0.8 (Apple HIG & Quine Monolítico SSOT)

use beynora_core::compiler::audit_html_invariants;
use beynora_core::{compile_quine, CompilerConfig};
use std::env;
use std::fs;
use std::path::Path;

fn parse_lang_arg(args: &[String]) -> String {
    for i in 0..args.len() {
        if args[i] == "--lang" {
            if let Some(val) = args.get(i + 1) {
                return val.clone();
            }
        } else if let Some(val) = args[i].strip_prefix("--lang=") {
            return val.to_string();
        }
    }
    "es".to_string()
}

fn available_complete_languages(languages_dir: &str) -> Vec<String> {
    let mut langs = Vec::new();
    if let Ok(entries) = fs::read_dir(languages_dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if p.is_dir() && p.join("strings.json").exists() {
                if let Some(name) = p.file_name().and_then(|n| n.to_str()) {
                    langs.push(name.to_string());
                }
            }
        }
    }
    langs.sort();
    langs
}

fn main() {
    let args: Vec<String> = env::args().collect();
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

    println!("\n🛡️  BEYNORA v0.8 — CHASIS SOBERANO EN SILICIO (lang={})", lang);
    println!("===========================================================");

    let lang_strings_path = Path::new(languages_dir).join(&lang).join("strings.json");
    if !lang_strings_path.exists() {
        let supported = available_complete_languages(languages_dir);
        eprintln!(
            "❌ Idioma '{}' no soportado en esta build single-language (falta {}). Idiomas completos disponibles: {:?}",
            lang,
            lang_strings_path.display(),
            supported
        );
        std::process::exit(1);
    }

    let config = CompilerConfig {
        web_dir: web_dir.to_string(),
        dist_webapp_dir: dist_webapp_dir.to_string(),
        profiles_dir: profiles_dir.to_string(),
        languages_dir: languages_dir.to_string(),
        lang,
        output_html_path: format!("{}/beynora.html", output_dir),
        max_bytes_limit: 80_000,
        max_dom_nodes: 350,
    };

    if has_audit_flag {
        println!("Auditoría de Presupuestos de Silicio y Físicos:");
        let out_file = Path::new(&config.output_html_path);
        if !out_file.exists() {
            println!("Compilando Quine HTML para auditoría...");
            if let Err(e) = compile_quine(&config) {
                eprintln!("❌ Error de compilación: {}", e);
                std::process::exit(1);
            }
        }

        let index_file = Path::new(output_dir).join("index.html");
        if !index_file.exists() {
            eprintln!("❌ Falta {} para despliegue Cloudflare Pages raíz.", index_file.display());
            std::process::exit(1);
        }

        let content = fs::read_to_string(out_file).expect("No se pudo leer dist/beynora.html");
        match audit_html_invariants(&content, config.max_bytes_limit, config.max_dom_nodes) {
            Ok(report) => {
                println!(
                    "   📦 Tamaño de Archivo: {} / {} bytes ({:.2} KB)",
                    report.size_bytes,
                    config.max_bytes_limit,
                    report.size_bytes as f64 / 1024.0
                );
                println!(
                    "   🏷️  Nodos DOM reales en <body>: {} / {}",
                    report.dom_nodes, config.max_dom_nodes
                );
                println!("   🌐 Invarianza Cero-Red y CSP: ✅ CUMPLIDA (0 fugas, 0 data:text/css, 0 fetch)");
                if report.size_bytes >= 72_000 {
                    println!("   ⚠️  Alerta informativa: tamaño >= 72 KB (límite duro 80 KB / cable gzip <= 21 KB).");
                }
                println!("\n✅ AUDITORÍA DE PRESUPUESTOS SUPERADA CON ÉXITO.");
                return;
            }
            Err(err) => {
                eprintln!("❌ Auditoría fallida: {}", err);
                std::process::exit(1);
            }
        }
    }

    println!("Compilando Quine HTML independiente de costo $0/mes...");
    match compile_quine(&config) {
        Ok(manifest) => {
            println!("✅ Compilación Exitosa:");
            println!("   - Archivo Quine: {}", config.output_html_path);
            println!("   - Archivo Raíz:  {}/index.html", output_dir);
            println!(
                "   - Tamaño:        {} bytes ({:.2} KB)",
                manifest.html_size_bytes,
                manifest.html_size_bytes as f64 / 1024.0
            );
            println!("   - Nodos DOM:     {}", manifest.dom_nodes);
            println!("   - SHA-256:       {}", manifest.sha256_hash);
            println!(
                "   - Cero-Red/CSP:  {}",
                if manifest.zero_network_verified { "Verificada" } else { "Fallida" }
            );
            if manifest.html_size_bytes >= 72_000 {
                println!(
                    "   ⚠️  Alerta informativa: tamaño {} B >= 72,000 B (techo duro {} B).",
                    manifest.html_size_bytes, config.max_bytes_limit
                );
            }
        }
        Err(e) => {
            eprintln!("❌ Error al compilar Quine: {}", e);
            std::process::exit(1);
        }
    }
}
