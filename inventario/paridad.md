# Certificado de Paridad y Verificación Integral — Beynora v5.0.0 (Single-SSOT + Flujo 4 Pasos / Entrega + Apple HIG)

**Estado:** Ruta Crítica **v5.0.0** (`SLICE-V5A-01..15` + `SLICE-V5B-01..14`, `D-V5-01..16`, `ARB-BEYNORA-49`)  
**Alcance:** Sistema 1 Universal + Country Overlays (`MX`, `US`, `FR`, `IL`) · Proyección Declarativa `Single-Writer` en `#appMountRoot` (`view_model.js`, `cedula_surface.js`, `delivery_surface.js`, `verify_surface.js`, `domain_labels.js`) + Paridad 100% Backend↔UI (`tax_mode`, `subGate -> DAG`, desglose ISR Art. 93/95/96 colapsable sin `<details>` anidados, purga de PII `canal`, `facts_digest` SHA-256 en Verificador, traducción humana sin jerga interna, pantalla `>= 12px` sin `transform: scale`) · Presupuesto RFC 6928 `<= 95 KB` gz (`<= 280 KB` raw) · `5` Satélites HTML HIG + `SHA256SUMS.txt` + Modo Portable `file://`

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

* **DOM Vivo Estratificado Verificado (Edge Headless `e2e_quine.test.js`):** Inicio `#entryScreen` `<= 150` (`#workspaceS1` desmontado) · Verificar `<= 200` total (`<= 60` superficie `#workspaceS1`) · Mi Cédula Pasos 1–4 / Entrega hidratado `<= 550` (`#step3CalcDrawer` y `#taxDetailBox` colapsados en `BLANK`, abiertos bajo demanda).
* **Invarianza Cero-Red / CSP y OPSEC:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`, satélites con `default-src 'none'`, anti-`iframe`, `OPSEC_TRACKED_OK` sobre `git ls-files`, identidad `Betsela Core <core@beynora.invalid>` UTC).

---

## 2. Cobertura Verificada End-to-End (`v5.0.0`)

1. **Suite Rust (`cargo test --package beynora-core -j 1 -- --test-threads=1`):** unidad + Golden Suite (extractor ternario `i18n_extract`, cobertura 100% Runtime `368` claves en ES/EN/FR/HE, veto `tx:` y jerga inglesa ES en `audit.rs`, `html_i18n.rs`, proyección sin pérdidas `tax_mode`, `ProfileCapabilities`, `ReceiptPayloadV3`, satélites HIG).
2. **Suite JS, Legibilidad, E2E y Arquetipos EMET Tier 2 + Matriz 4×2×2 (`npm test`):** `isomorphic_parity.js`, `webapp_features.test.js`, `readability_gate.test.js` (`4/4` idiomas sin jerga interna), `e2e_quine.test.js` (montaje declarativo `cedula`/`delivery`/`verify` en `#appMountRoot`, DOM vivo estratificado, Ghost State `BLANK` sin stubs ni encabezado/pie prematuro ni QR falsos, purga RAM -> retorno limpio a `#entryScreen`, `#prePrintPaperSeg` sincronizado con `#ppItemPaper` en `#prePrintModal`, tipografía en pantalla `>= 12px`, Verificar `facts_digest` + `<details>` CLI, `file://` 4 Quines), `archetypes_simulation.test.js` (oráculo `sweepLineAabb()` `0` traslapes `360×740`, header `<= 3` targets, `#siteHeader.inert` en `<dialog>`, satélites `./index.html#verify`, `SHA256SUMS.txt`). *(El piloto humano `PILOTO_N5_BITACORA.md` se mantiene veraz en `0/5`, bloqueando Fase 2 conforme a `D-178`).*
3. **Auditorías Estáticas y Headless (`ortho` / `ergos`):**
   - `ortho.exe debris --unused-exports --strict web/js`: `0` exportaciones residuales.
   - `ergos.exe tour beynora`: recorrido v5 actualizado (Entrada -> Pasos 1–4 -> Entrega `#btnOpenDeliverySurface` -> Verificador -> `#caseMenuPopover` -> LIPT-5D -> Sigilo neutro -> `en-us`/`fr-fr`/`he-il` RTL) con `0` errores JS.
