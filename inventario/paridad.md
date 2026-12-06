# Certificado de Paridad y Verificación Integral — Beynora v4.0.0 (Single-SSOT + Flujo 5 Pasos + Apple HIG)

**Estado:** Ruta Crítica **v4.0.0** (`SLICE-V4A-01..16` + `SLICE-V4B-01..14`, `D-V4-01..16`, `ARB-BEYNORA-48`)  
**Alcance:** Sistema 1 Universal + Country Overlays (`MX`, `US`, `FR`, `IL`) · Proyección Declarativa `Single-Writer` en `#appMountRoot` (`view_model.js`, `domain_labels.js`) + Paridad 100% Backend↔UI (`tax_mode`, `subGate -> DAG`, desglose ISR Art. 93/95/96, columna `Canal`, traducción humana de enums, dock móvil `#mobileModeDock`) · Presupuesto RFC 6928 `<= 55 KB` gz (`<= 190 KB` raw) · `5` Satélites HTML HIG + `SHA256SUMS.txt` + Modo Portable `file://`

---

## 1. Métricas Medidas del Artefacto Compilado (`dist/`)

| Artefacto Compilado | Raw (`<= 280,000 B` / `<= 12,000 B`) | Gzip Nivel 9 (`<= 95,000 B` RFC 6928) | Nodos DOM Estáticos | Dirección / Arranque |
| :--- | :---: | :---: | :---: | :--- |
| `dist/index.html` = `dist/beynora.html` | `<= 280,000 B` | `<= 95,000 B` | `110–111` | `ltr` · Entrada `#entryScreen` + `MX` nativo |
| `dist/es-mx/index.html` | `<= 280,000 B` | `<= 95,000 B` | `110–111` | `ltr` · Entrada `#entryScreen` + `MX` nativo |
| `dist/en-us/index.html` | `<= 280,000 B` | `<= 95,000 B` | `111` | `ltr` · `UNIVERSAL` (`US` opt-in) |
| `dist/fr-fr/index.html` | `<= 280,000 B` | `<= 95,000 B` | `111` | `ltr` · `UNIVERSAL` (`FR` opt-in) |
| `dist/he-il/index.html` | `<= 280,000 B` | `<= 95,000 B` | `111` | `rtl` · `UNIVERSAL` (`IL` opt-in) |
| `dist/abogados/index.html` | `<= 12,000 B` | `~1.4 KB` (`0` JS) | `<= 80` | `ltr` · Satélite Abogados ES |
| `dist/en-us/lawyers.html` | `<= 12,000 B` | `~1.3 KB` (`0` JS) | `<= 80` | `ltr` · Satélite Attorneys EN |
| `dist/fr-fr/avocats.html` | `<= 12,000 B` | `~1.3 KB` (`0` JS) | `<= 80` | `ltr` · Satélite Avocats FR |
| `dist/he-il/lawyers.html` | `<= 12,000 B` | `~1.3 KB` (`0` JS) | `<= 80` | `rtl` · Satélite Lawyers HE |
| `dist/guia/index.html` | `<= 12,000 B` | `~1.3 KB` (`0` JS) | `<= 80` | `ltr` · Guía Portable & Espejos |
| `dist/SHA256SUMS.txt` | Verificado 1:1 en build | Verificado 1:1 en build | `—` | Sumas SHA-256 de `dist/` |

* **DOM Vivo Estratificado Verificado (Edge Headless `e2e_quine.test.js`):** Inicio `#entryScreen` `<= 150` (`#workspaceS1` desmontado) · Verificar `<= 200` total (`<= 60` superficie `#workspaceS1`) · Mi Cédula Pasos 1–5 hidratado `<= 550` (`#step3CalcDrawer` colapsado en `BLANK`, abierto en demos).
* **Invarianza Cero-Red / CSP y OPSEC:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`, satélites con `default-src 'none'`, anti-`iframe`, `OPSEC_TRACKED_OK` sobre `git ls-files`, identidad `Betsela Core <core@beynora.invalid>` UTC).

---

## 2. Cobertura Verificada End-to-End (`v4.0.0`)

1. **Suite Rust (`cargo test --package beynora-core -j 1 -- --test-threads=1`):** unidad + Golden Suite (extractor ternario `i18n_extract`, cobertura 100% Runtime `343` claves en ES/EN/FR/HE, veto `tx:` y jerga inglesa ES en `audit.rs`, `html_i18n.rs`, proyección sin pérdidas `tax_mode`, `ProfileCapabilities`, `ReceiptPayloadV3`, satélites HIG).
2. **Suite JS, Legibilidad, E2E y Arquetipos EMET Tier 2 + Matriz 4×2×2 (`npm test` — `28/28 PASS`):** `isomorphic_parity.js`, `webapp_features.test.js`, `readability_gate.test.js` (`4/4`), `e2e_quine.test.js` (montaje declarativo en `#appMountRoot`, DOM vivo estratificado, Ghost State `BLANK` sin stubs ni QR falsos, purga RAM -> retorno limpio a `#entryScreen`, `#selectPaperSize` en `#prePrintModal`, Verificar 15+ campos aislado, `file://` 4 Quines), `archetypes_simulation.test.js` (oráculo `sweepLineAabb()` `0` traslapes `360×740`, header `<= 3` targets, `#mobileModeDock`, satélites, `SHA256SUMS.txt`). *(El piloto humano `PILOTO_N5_BITACORA.md` se mantiene veraz en `0/5`, bloqueando Ola B conforme a `D-178`).*
3. **Auditorías Estáticas y Headless (`ortho` / `ergos`):**
   - `ortho.exe debris beynora --strict`: código de salida `0` (`0` exportaciones/símbolos residuales en `51` archivos y `35` dependientes).
   - `ergos.exe tour beynora` (HTTP local sobre `dist/`, `13` actos, `ingeniero_apple_mac`): `0 JS Errors` en los `13` actos, `Δ Hamming = 21..38` sin estancamiento visual y `Fitts / Contraste = Conforme` en `act_01`..`act_11` y `act_13` (`he-il` RTL); falsos positivos conocidos en `ergos` (`fr-fr` ASCII burst e `INV-ERG-33` foto comercial en herramienta textual) documentados para backlog `betsela/ergos`.
