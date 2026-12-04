# Certificado de Paridad y Verificación Integral — Beynora v0.6 (Sistema 1)

**Estado:** Verificado en verde al 100% (`SLICE-01` .. `SLICE-16`)  
**Fecha de Emisión (UTC):** `2026-12-04T18:37:15Z`  
**Alcance:** Sistema 1 Bipolar (`corporate_labor` + `k12_school_bullying`) · Cuarentena S2/S3 activa (`WIP = 1`) · GitHub Pages + `file://`

---

## 1. Métricas del Artefacto Quine Compilado (`dist/`)

* **Artefactos idénticos generados:** `dist/beynora.html` y `dist/index.html` (+ `dist/.nojekyll`, `dist/_headers`)
* **Tamaño observado:** `64,703` bytes (`63.19 KB` <= presupuesto estricto `65,000` bytes)
* **Nodos DOM reales en `<body>`:** `190` / `350`
* **Invarianza Cero-Red / CSP:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, `<meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline'; connect-src 'none'; img-src 'self' data:;">` en `<head>`)
* **SHA-256 (`dist/build_manifest.json`):** `98a287fbdf5f9ee3c5219c6ca6d6c23eba1f2c855a16705ae3908af2542cb595`

---

## 2. Evidencia de Pruebas y Compuertas Ejecutadas

| Compuerta / Suite | Comando Ejecutado | Resultado Observado |
| :--- | :--- | :--- |
| Build WebApp + Quine Rust | `npm run build` -> `cargo run -- --build-quine --lang es` -> `--audit-budget --lang es` | `exit 0` (`64,703 B`, `190` DOM, `.nojekyll` + Cero-Red/CSP OK) |
| Unit + Golden Tests Rust (`N=20`) | `cargo test --package beynora-core -j 1 -- --test-threads=1` | `31 passed; 0 failed` (`--lib`) + `2 passed; 0 failed` (`golden_tests`: 20 casos golden incl. 4 controles negativos `G-09`, `G-10`, `G-19`, `G-20`) |
| JS Paridad + Features + E2E Edge Headless | `npm test` (`isomorphic_parity.js`, `webapp_features.test.js`, `e2e_quine.test.js`) | `12 passed; 0 failed` (`9.53s`; CSP HTTP + `<meta>`, G-01 en DOM, Escolar sin LISR, Fail-Fast, `Esc` sigilo vs `Shift+Esc` purga, móvil `375px`, `file://` con `sha256Pure` y PDF `1` hoja Carta vía CDP) |

---

## 3. Invariantes Sellados

1. **Paridad Matemática y Fiscal:** Firma de objeto nombrado en `tax_calculator.js` + aritmética entera en centavos + UMA 2026 (`11,731` centavos) idéntica a `tax.rs`.
2. **Paridad Criptográfica y Linter:** RFC 8785 §3.2.3 UTF-16 code units + `sha256Pure` sin `crypto.subtle` + 6 reglas SSOT (`profiles/forensic_rules.json`) con fronteras de palabra UTF-8 y Ley IV.
3. **Privacidad Piso Cero:** Borradores sensibles únicamente en RAM volátil (`saveLocalCase` eliminado), `Esc` no destructivo en 0 ms y `Shift+Esc` destructivo.
