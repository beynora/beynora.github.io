// crates/beynora-core/src/compiler/satellites.rs
// Emisor estático de satélites informativos (abogados / guía offline) y manifiesto SHA256SUMS.txt (C = 0 bits)

use crate::compiler::audit::{
    audit_html_invariants, audit_jurisdiction_anti_leak, audit_multilingual_invariants,
};
use crate::compiler::i18n_pack::LangManifestEntry;
use sha2::{Digest, Sha256};
use std::fs;
use std::path::Path;

struct SatelliteSpec {
    rel_path: &'static str,
    lang: &'static str,
    dir: &'static str,
    jur: &'static str,
    title: &'static str,
    lead: &'static str,
    verify_href: &'static str,
    quine_href: &'static str,
    sums_href: &'static str,
    cross_href: &'static str,
    verify_lbl: &'static str,
    download_lbl: &'static str,
    download_name: &'static str,
    sums_lbl: &'static str,
    cross_lbl: &'static str,
    sections: &'static [(&'static str, &'static str)],
}

const SAT_STYLE: &str = "body{font-family:system-ui,-apple-system,sans-serif;max-width:740px;margin:24px auto;padding:0 16px;line-height:1.55;color:#111820;background:#F8FAFC}h1{font-size:1.35rem;margin-bottom:6px}h2{font-size:1.05rem;margin:18px 0 6px}section{background:#fff;border:1px solid #CBD5E1;border-radius:10px;padding:12px 14px;margin-top:12px;border-inline-start:4px solid #004494}.acts{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:14px 0}@media(max-width:560px){.acts{grid-template-columns:1fr}}.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 14px;border-radius:10px;text-decoration:none;font-weight:700;font-size:.92rem;text-align:center;background:#004494;color:#fff}.btn2{background:#E2E8F0;color:#0F172A}";

const SATELLITES: &[SatelliteSpec] = &[
    SatelliteSpec {
        rel_path: "abogados/index.html",
        lang: "es",
        dir: "ltr",
        jur: "MX",
        title: "Beynora — Nota Técnica para Abogados y RR. HH.",
        lead: "Herramienta local de documentación factual sin red ni nube. No sustituye asesoría jurídica ni firma electrónica avanzada.",
        verify_href: "../index.html#verify",
        quine_href: "../beynora.html",
        sums_href: "../SHA256SUMS.txt",
        cross_href: "../guia/index.html",
        verify_lbl: "Abrir herramienta / Verificar recibo",
        download_lbl: "Descargar archivo único (beynora.html)",
        download_name: "beynora.html",
        sums_lbl: "Ver SHA256SUMS.txt",
        cross_lbl: "Guía USB offline y espejos",
        sections: &[
            ("1. Qué prueba y qué NO prueba el sello SHA-256", "El recibo JSON canónico RFC 8785 acredita integridad: demuestra que el relato, la fecha declarada y los hashes de archivos anexos no fueron alterados desde su generación."),
            ("2. Escalera de fecha en 3 niveles", "Un SHA-256 local no constituye fecha cierta ante terceros por sí solo. El cliente puede fijar fecha mediante: (a) acuse físico sellado y fechado al entregar 2 tantos, (b) reenvío por correo en la fecha del evento, o (c) fe pública / sello de tiempo autorizado."),
            ("3. Verificación sin conexión", "Abra el archivo HTML portable o el modo Verificar en Beynora, cargue el recibo JSON o los archivos originales y confirme la coincidencia exacta en 0 ms sin conexión (o use --verify-receipt en consola local)."),
        ],
    },
    SatelliteSpec {
        rel_path: "en-us/lawyers.html",
        lang: "en",
        dir: "ltr",
        jur: "US",
        title: "Beynora — Technical Brief for Attorneys & HR",
        lead: "Zero-network local documentation utility. Not legal counsel and not an official statutory court e-signature.",
        verify_href: "./index.html#verify",
        quine_href: "./index.html",
        sums_href: "../SHA256SUMS.txt",
        cross_href: "./guide.html",
        verify_lbl: "Open tool / Verify receipt",
        download_lbl: "Download localized portable HTML",
        download_name: "beynora-en-us.html",
        sums_lbl: "View SHA256SUMS.txt",
        cross_lbl: "Offline USB guide & mirrors",
        sections: &[
            ("1. What the SHA-256 receipt proves", "The RFC 8785 canonical JSON receipt proves data integrity from creation time across facts, declared date, and attached file hashes."),
            ("2. Three-level date ladder", "A local hash alone is not third-party proof of filing time. Date fixing uses: (a) signed/stamped physical duplicate delivery, (b) same-day self-emailed archive, or (c) notary or third-party timestamp."),
            ("3. Offline verification", "Switch to Verify mode inside the local HTML file and drop the JSON receipt or evidence file to check exact parity offline (or pass --verify-receipt in the local verifier CLI)."),
        ],
    },
    SatelliteSpec {
        rel_path: "fr-fr/avocats.html",
        lang: "fr",
        dir: "ltr",
        jur: "FR",
        title: "Beynora — Note Technique Avocats & RH",
        lead: "Outil local sans réseau ni serveur. Ne remplace pas un avocat ni une signature électronique qualifiée.",
        verify_href: "./index.html#verify",
        quine_href: "./index.html",
        sums_href: "../SHA256SUMS.txt",
        cross_href: "./guide.html",
        verify_lbl: "Ouvrir l'outil / Vérifier un reçu",
        download_lbl: "Télécharger la copie portable (FR)",
        download_name: "beynora-fr-fr.html",
        sums_lbl: "Voir SHA256SUMS.txt",
        cross_lbl: "Guide USB hors ligne et miroirs",
        sections: &[
            ("1. Portée de l'empreinte SHA-256", "Le reçu JSON canonique RFC 8785 garantit l'intégrité du récit, de la date déclarée et des empreintes de pièces jointes."),
            ("2. Échelle de date à 3 niveaux", "Une empreinte locale ne vaut pas date certaine opposable seule : utilisez (a) le récépissé papier daté et tamponné, (b) l'envoi par courriel le jour même, ou (c) un horodatage certifié ou commissaire de justice."),
            ("3. Contrôle hors ligne", "Ouvrez le mode Vérifier dans l'outil local pour contrôler le reçu JSON ou toute pièce originale hors ligne (ou exécutez --verify-receipt en ligne de commande locale)."),
        ],
    },
    SatelliteSpec {
        rel_path: "he-il/lawyers.html",
        lang: "he",
        dir: "rtl",
        jur: "IL",
        title: "Beynora — תדריך טכני לעורכי דין ומשאבי אנוש",
        lead: "כלי תיעוד מקומי ללא רשת. אינו מהווה ייעוץ משפטי או חתימה אלקטרונית מאושרת.",
        verify_href: "./index.html#verify",
        quine_href: "./index.html",
        sums_href: "../SHA256SUMS.txt",
        cross_href: "./guide.html",
        verify_lbl: "פתח כלי / אימות קבלה",
        download_lbl: "הורד עותק נייד בעברית",
        download_name: "beynora-he-il.html",
        sums_lbl: "צפה בקובץ SHA256SUMS.txt",
        cross_lbl: "מדריך USB לא מקוון",
        sections: &[
            ("1. מה מוכיחה חתימת SHA-256", "קובץ ה-JSON הקנוני (RFC 8785) מוכיח שלמות תוכן מרגע היצירה עבור העובדות, התאריך ותמציות הקבצים המצורפים."),
            ("2. מדרג תאריך ב-3 רמות", "חתימה מקומית לבדה אינה הוכחת זמן חיצונית. ניתן לעגן תאריך באמצעות: עותק נייר חתום, משלוח דוא\"ל עצמי באותו יום, או אימות נוטריוני."),
            ("3. בדיקה לא מקוונת", "עבור ללשונית אימות בקובץ המקומי וטען את קובץ ה-JSON או הראיה לבדיקה ללא רשת (או הרץ --verify-receipt בכלי המקומי)."),
        ],
    },
    SatelliteSpec {
        rel_path: "guia/index.html",
        lang: "es",
        dir: "ltr",
        jur: "MX",
        title: "Beynora — Guía Portable Offline y Espejos Soberanos",
        lead: "Copia portátil en un solo archivo y verificación criptográfica sin depender de ningún proveedor único en la nube.",
        verify_href: "../index.html",
        quine_href: "../beynora.html",
        sums_href: "../SHA256SUMS.txt",
        cross_href: "../abogados/index.html",
        verify_lbl: "Abrir Beynora ahora",
        download_lbl: "Descargar beynora.html (archivo único)",
        download_name: "beynora.html",
        sums_lbl: "Descargar SHA256SUMS.txt",
        cross_lbl: "Nota técnica para abogados y RR. HH.",
        sections: &[
            ("1. Copia en USB o teléfono (0 bits de red)", "Descarga beynora.html con clic derecho o desde el botón superior. Ábrelo desde cualquier USB o almacenamiento local con doble clic incluso sin Wi-Fi ni datos."),
            ("2. Verifica la autenticidad con SHA256SUMS.txt", "En Windows PowerShell ejecuta: Get-FileHash beynora.html -Algorithm SHA256. En Linux/macOS: sha256sum -c SHA256SUMS.txt. El resumen debe coincidir byte a byte."),
            ("3. Espejos estáticos y auto-hospedaje", "Cualquier organización, sindicato o despacho puede publicar la carpeta dist/ completa en su intranet, GitHub Pages, Codeberg Pages o servidor estático NGINX/Apache sin base de datos ni backend."),
        ],
    },
    SatelliteSpec {
        rel_path: "en-us/guide.html",
        lang: "en",
        dir: "ltr",
        jur: "US",
        title: "Beynora — Portable Offline USB Guide & Mirrors",
        lead: "Single-file offline documentation notice builder and local SHA-256 verification without relying on cloud storage.",
        verify_href: "./index.html",
        quine_href: "./index.html",
        sums_href: "../SHA256SUMS.txt",
        cross_href: "./lawyers.html",
        verify_lbl: "Open Beynora (EN) now",
        download_lbl: "Download localized portable HTML",
        download_name: "beynora-en-us.html",
        sums_lbl: "Download SHA256SUMS.txt",
        cross_lbl: "Technical brief for attorneys & HR",
        sections: &[
            ("1. Save to USB or phone offline", "Save the single HTML edition via the button above. Open it offline from any USB drive or local folder via double-click."),
            ("2. Verify checksums with SHA256SUMS.txt", "In Windows PowerShell run: Get-FileHash index.html -Algorithm SHA256. On Linux/macOS run: sha256sum -c SHA256SUMS.txt."),
            ("3. Static hosting & self-mirrors", "Any clinic, union, or law office may mirror dist/ on static intranet hosting, GitHub Pages, or NGINX/Apache without any backend."),
        ],
    },
    SatelliteSpec {
        rel_path: "fr-fr/guide.html",
        lang: "fr",
        dir: "ltr",
        jur: "FR",
        title: "Beynora — Guide Portable Hors Ligne et Miroirs",
        lead: "Copie autonome en un fichier unique avec vérification locale SHA-256 sans dépendance nuagique.",
        verify_href: "./index.html",
        quine_href: "./index.html",
        sums_href: "../SHA256SUMS.txt",
        cross_href: "./avocats.html",
        verify_lbl: "Ouvrir Beynora (FR)",
        download_lbl: "Télécharger la copie portable (FR)",
        download_name: "beynora-fr-fr.html",
        sums_lbl: "Télécharger SHA256SUMS.txt",
        cross_lbl: "Note technique pour avocats et RH",
        sections: &[
            ("1. Copie sur clé USB hors ligne", "Téléchargez l'édition HTML autonome ci-dessus puis ouvrez-la par double clic sur clé USB ou téléphone sans connexion."),
            ("2. Contrôle d'intégrité SHA256SUMS.txt", "Sous Windows PowerShell : Get-FileHash index.html -Algorithm SHA256. Sous Linux/macOS : sha256sum -c SHA256SUMS.txt."),
            ("3. Miroirs statiques et auto-hébergement", "Toute organisation peut publier dist/ sur intranet, GitHub Pages ou serveur statique NGINX/Apache sans base de données."),
        ],
    },
    SatelliteSpec {
        rel_path: "he-il/guide.html",
        lang: "he",
        dir: "rtl",
        jur: "IL",
        title: "Beynora — מדריך נייד לא מקוון",
        lead: "קובץ HTML יחיד ועצמאי לבניית תיעוד ואימות SHA-256 מקומי ללא שרת או רשת.",
        verify_href: "./index.html",
        quine_href: "./index.html",
        sums_href: "../SHA256SUMS.txt",
        cross_href: "./lawyers.html",
        verify_lbl: "פתח את הכלי (עברית)",
        download_lbl: "הורד עותק נייד בעברית",
        download_name: "beynora-he-il.html",
        sums_lbl: "הורד SHA256SUMS.txt",
        cross_lbl: "תדריך טכני לעורכי דין",
        sections: &[
            ("1. שמירה לכונן USB ללא חיבור רשת", "שמור את המהדורה העצמאית בלחיצה כפולה על הכפתור מעל ופתח מכל התקן USB מקומי גם ללא אינטרנט."),
            ("2. אימות SHA256SUMS.txt", "ב-Windows PowerShell הרץ: Get-FileHash index.html -Algorithm SHA256. בלינוקס או macOS הרץ: sha256sum -c SHA256SUMS.txt."),
            ("3. שרת סטטי עצמאי", "כל ארגון או משרד יכול לארח את תיקיית dist/ על שרת סטטי פנימי ללא בסיס נתונים."),
        ],
    },
];

fn render_satellite_html(spec: &SatelliteSpec) -> String {
    let body_secs: String = spec
        .sections
        .iter()
        .map(|(h, p)| format!("<section><h2>{}</h2><p>{}</p></section>", h, p))
        .collect();
    format!(
        "<!DOCTYPE html><html lang=\"{}\" dir=\"{}\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\"><meta name=\"referrer\" content=\"no-referrer\"><title>{}</title><style>{}</style></head><body><main><h1>{}</h1><p>{}</p><div class=\"acts\"><a class=\"btn\" href=\"{}\">{}</a><a class=\"btn btn2\" href=\"{}\" download=\"{}\">{}</a><a class=\"btn btn2\" href=\"{}\">{}</a><a class=\"btn btn2\" href=\"{}\">{}</a></div>{}</main></body></html>",
        spec.lang,
        spec.dir,
        spec.title,
        SAT_STYLE,
        spec.title,
        spec.lead,
        spec.verify_href,
        spec.verify_lbl,
        spec.quine_href,
        spec.download_name,
        spec.download_lbl,
        spec.sums_href,
        spec.sums_lbl,
        spec.cross_href,
        spec.cross_lbl,
        body_secs
    )
}

fn sha256_file_hex(path: &Path) -> Result<String, String> {
    let bytes = fs::read(path).map_err(|e| format!("No se pudo leer {} para SHA256SUMS: {}", path.display(), e))?;
    let mut hasher = Sha256::new();
    hasher.update(&bytes);
    Ok(hex::encode(hasher.finalize()))
}

/// Emite las 5 páginas satélite HTML puras (CSP strictest, 0 JS, <=12 KB) y `dist/SHA256SUMS.txt`.
pub fn emit_satellites_and_checksums(
    out_dir: &Path,
    entries: &[LangManifestEntry],
) -> Result<Vec<String>, String> {
    let mut emitted = Vec::new();
    for spec in SATELLITES {
        let html = render_satellite_html(spec);
        audit_html_invariants(&html, 12_000, 80)?;
        audit_jurisdiction_anti_leak(&html, spec.jur)?;
        audit_multilingual_invariants(&html, spec.lang, spec.dir)?;
        let target = out_dir.join(spec.rel_path);
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        }
        fs::write(&target, &html).map_err(|e| e.to_string())?;
        emitted.push(spec.rel_path.to_string());
    }

    let mut rel_paths: Vec<String> = vec![
        "beynora.html".to_string(),
        "index.html".to_string(),
        "lang_manifest.json".to_string(),
    ];
    for e in entries {
        rel_paths.push(format!("{}/index.html", e.slug));
    }
    for s in SATELLITES {
        rel_paths.push(s.rel_path.to_string());
    }
    rel_paths.sort();
    rel_paths.dedup();

    let mut sum_lines = Vec::with_capacity(rel_paths.len());
    for rel in &rel_paths {
        let full = out_dir.join(rel);
        if full.exists() {
            let digest = sha256_file_hex(&full)?;
            sum_lines.push(format!("{}  {}", digest, rel));
        }
    }
    let body = format!("{}\n", sum_lines.join("\n"));
    fs::write(out_dir.join("SHA256SUMS.txt"), body).map_err(|e| e.to_string())?;
    Ok(emitted)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_all_satellites_pass_csp_size_dom_rtl_and_anti_leak() {
        for spec in SATELLITES {
            let html = render_satellite_html(spec);
            assert!(!html.contains("<script"), "Satélite {} no debe incluir JS", spec.rel_path);
            assert!(html.contains("default-src 'none'"));
            assert!(!html.contains("C = 0 bits"), "Satélite {} no debe mostrar jerga técnica", spec.rel_path);
            if spec.lang != "es" {
                assert!(!html.contains("../beynora.html"), "Satélite no-ES {} no debe descargar edición ES", spec.rel_path);
            }
            let rep = audit_html_invariants(&html, 12_000, 80).expect("invariants");
            assert!(rep.size_bytes <= 12_000);
            audit_jurisdiction_anti_leak(&html, spec.jur).expect("anti leak");
            audit_multilingual_invariants(&html, spec.lang, spec.dir).expect("multilingual");
        }
    }
}
