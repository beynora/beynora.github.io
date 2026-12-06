# Certificado de Paridad y Verificación Integral — Beynora v3.4.1 (Proyección Declarativa + Satélites HIG)

**Estado:** Ruta Crítica **v3.4.1** (`SLICE-199`..`SLICE-216` + cierre de auditoría en código, Decisiones `D-164`..`D-179`, Arbitraje `ARB-BEYNORA-47`)  
**Alcance:** Sistema 1 Universal + Country Overlays (`MX`, `US`, `FR`, `IL`) · Proyección Declarativa `Single-Writer` en `#appMountRoot` (`view_model.js`, `domain_labels.js`) + Paridad 100% Backend↔UI (`tax_mode`, `subGate -> DAG`, desglose ISR Art. 93/95/96, columna `Canal`, traducción humana de enums, dock móvil `#mobileModeDock`) · Presupuesto RFC 6928 `<= 55 KB` gz (`<= 190 KB` raw) · `5` Satélites HTML HIG + `SHA256SUMS.txt` + Modo Portable `file://`

---

## 1. Métricas Medidas del Artefacto Compilado (`dist/`)

| Artefacto Compilado | Raw (`<= 190,000 B` / `<= 12,000 B`) | Gzip Nivel 9 (`<= 55,000 B` RFC 6928) | Nodos DOM Estáticos | Dirección / Arranque |
| :--- | :---: | :---: | :---: | :--- |
| `dist/index.html` = `dist/beynora.html` | `171,658 B` | `54,669 B` | `110` | `ltr` · Entrada `#entryScreen` + `MX` nativo |
| `dist/es-mx/index.html` | `171,659 B` | `54,669 B` | `110` | `ltr` · Entrada `#entryScreen` + `MX` nativo |
| `dist/en-us/index.html` | `167,816 B` | `53,118 B` | `111` | `ltr` · `UNIVERSAL` (`US` opt-in) |
| `dist/fr-fr/index.html` | `168,569 B` | `53,124 B` | `111` | `ltr` · `UNIVERSAL` (`FR` opt-in) |
| `dist/he-il/index.html` | `170,201 B` | `51,974 B` | `111` | `rtl` · `UNIVERSAL` (`IL` opt-in) |
| `dist/abogados/index.html` | `2,603 B` | `1,390 B` (`0` JS) | `<= 80` | `ltr` · Satélite Abogados ES (grilla `2 col` HIG + `guia/` + CLI) |
| `dist/en-us/lawyers.html` | `2,400 B` | `1,271 B` (`0` JS) | `<= 80` | `ltr` · Satélite Attorneys EN (`./index.html` + `guia/` + CLI) |
| `dist/fr-fr/avocats.html` | `2,414 B` | `1,308 B` (`0` JS) | `<= 80` | `ltr` · Satélite Avocats FR (`./index.html` + `guia/` + CLI) |
| `dist/he-il/lawyers.html` | `2,623 B` | `1,327 B` (`0` JS) | `<= 80` | `rtl` · Satélite Lawyers HE (`./index.html` + `guia/` + CLI) |
| `dist/guia/index.html` | `2,495 B` | `1,324 B` (`0` JS) | `<= 80` | `ltr` · Guía Portable & Espejos |
| `dist/SHA256SUMS.txt` | `996 B` | `541 B` | `—` | Sumas SHA-256 de `dist/` |

* **DOM Vivo Estratificado Verificado (Edge Headless `e2e_quine.test.js`):** Inicio `#entryScreen` `<= 150` (`#workspaceS1` desmontado) · Verificar `<= 200` total (`<= 60` superficie `#workspaceS1`) · Preparar hidratado `<= 380` (`#step3CalcDrawer` colapsado en `BLANK`, abierto en demos) · Ventanilla hidratada `<= 260` (modal catálogo LIPT libera nodos DOM al cerrar).
* **Invarianza Cero-Red / CSP y OPSEC:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`, satélites con `default-src 'none'`, anti-`iframe`, `OPSEC_TRACKED_OK` sobre `git ls-files`, identidad `Betsela Core <core@beynora.invalid>` UTC).

---

## 2. Cobertura Verificada End-to-End (`v3.4.0`)

1. **Suite Rust (`cargo test --package beynora-core -j 1 -- --test-threads=1`):** unidad + Golden Suite (extractor ternario `i18n_extract`, cobertura 100% Runtime `343` claves en ES/EN/FR/HE, veto `tx:` y jerga inglesa ES en `audit.rs`, `html_i18n.rs`, proyección sin pérdidas `tax_mode`, `ProfileCapabilities`, `ReceiptPayloadV3`, satélites HIG).
2. **Suite JS, Legibilidad, E2E y Arquetipos EMET Tier 2 + Matriz 4×2×2 (`npm test` — `28/28 PASS`):** `isomorphic_parity.js`, `webapp_features.test.js`, `readability_gate.test.js` (`4/4`), `e2e_quine.test.js` (montaje declarativo en `#appMountRoot`, DOM vivo estratificado, Ghost State `BLANK` sin stubs ni QR falsos, purga RAM -> retorno limpio a `#entryScreen`, `#selectPaperSize` en `#prePrintModal`, Verificar 15+ campos aislado, `file://` 4 Quines), `archetypes_simulation.test.js` (oráculo `sweepLineAabb()` `0` traslapes `360×740`, header `<= 3` targets, `#mobileModeDock`, satélites, `SHA256SUMS.txt`). *(El piloto humano `PILOTO_N5_BITACORA.md` se mantiene veraz en `0/5`, bloqueando Ola B conforme a `D-178`).*
3. **Auditorías Estáticas y Headless (`ortho` / `ergos`):**
   - `ortho.exe debris beynora --strict`: código de salida `0` (`0` exportaciones/símbolos residuales en `51` archivos y `35` dependientes).
   - `ergos.exe tour beynora` (HTTP local sobre `dist/`, `13` actos, `ingeniero_apple_mac`): `0 JS Errors` en los `13` actos, `Δ Hamming = 21..38` sin estancamiento visual y `Fitts / Contraste = Conforme` en `act_01`..`act_11` y `act_13` (`he-il` RTL); falsos positivos conocidos en `ergos` (`fr-fr` ASCII burst e `INV-ERG-33` foto comercial en herramienta textual) documentados para backlog `betsela/ergos`.
