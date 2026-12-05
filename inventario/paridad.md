# Certificado de Paridad y Verificación Integral — Beynora v3.2.0 (Sistema 1 Soberano + Satélites)

**Estado:** Ruta Crítica **v3.2.0** completada al 100% (`SLICE-151`..`SLICE-180`, Decisiones `D-135`..`D-152`, Arbitrajes `04_ARBITRAJE_EPISTEMICO`)  
**Alcance:** Sistema 1 Universal + Country Overlays (`MX`, `US`, `FR`, `IL`) · Ámbitos `corporate_labor` (`45` conductas LIPT) y `k12_school_bullying` (`18` conductas K-12) · GitHub Pages + 5 Satélites HTML + `SHA256SUMS.txt` + Modo Portable `file://`

---

## 1. Métricas Medidas del Artefacto Compilado (`dist/`)

| Artefacto Compilado | Raw (`<= 140,000 B` / `<= 12,000 B`) | Gzip Nivel 9 (`<= 48,000 B`) | Nodos DOM (`<= 420`) | Dirección / Arranque |
| :--- | :---: | :---: | :---: | :--- |
| `dist/index.html` = `dist/beynora.html` | `139,678 B` | `45,461 B` | `385` | `ltr` · `MX` nativo |
| `dist/es-mx/index.html` | `139,679 B` | `45,462 B` | `385` | `ltr` · `MX` nativo |
| `dist/en-us/index.html` | `137,450 B` | `44,240 B` | `386` | `ltr` · `UNIVERSAL` (`US` opt-in) |
| `dist/fr-fr/index.html` | `138,085 B` | `44,244 B` | `386` | `ltr` · `UNIVERSAL` (`FR` opt-in) |
| `dist/he-il/index.html` | `139,423 B` | `43,062 B` | `386` | `rtl` · `UNIVERSAL` (`IL` opt-in) |
| `dist/abogados/index.html` | `2,375 B` | `—` (`0` JS) | `<= 80` | `ltr` · Satélite Abogados ES |
| `dist/en-us/lawyers.html` | `2,165 B` | `—` (`0` JS) | `<= 80` | `ltr` · Satélite Attorneys EN (`./index.html`) |
| `dist/fr-fr/avocats.html` | `2,165 B` | `—` (`0` JS) | `<= 80` | `ltr` · Satélite Avocats FR (`./index.html`) |
| `dist/he-il/lawyers.html` | `2,394 B` | `—` (`0` JS) | `<= 80` | `rtl` · Satélite Lawyers HE (`./index.html`) |
| `dist/guia/index.html` | `2,282 B` | `—` (`0` JS) | `<= 80` | `ltr` · Guía Portable & Espejos |
| `dist/SHA256SUMS.txt` | `996 B` | `—` | `—` | Sumas SHA-256 de `dist/` |

* **Invarianza Cero-Red / CSP y OPSEC:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`, satélites con `default-src 'none'`, anti-`iframe`, `OPSEC_TRACKED_OK` sobre `git ls-files`, identidad `Betsela Core <core@beynora.invalid>` UTC).

---

## 2. Cobertura Verificada End-to-End (`v3.2.0`)

1. **Suite Rust (`cargo test --package beynora-core -j 1 -- --test-threads=1`):** `55` pruebas unitarias + `7` Golden Suite (incluye `i18n_extract`, `audit_runtime_t_keys_coverage`, `ProfileCapabilities` / `caps` declarativas, `ReceiptPayloadV3` con `attached_files[]` retrocompatible con `v2`, compactación `projection.rs`, `satellites.rs` y `audit_multilingual_invariants`).
2. **Suite JS, Legibilidad, E2E y Arquetipos EMET Tier 2 + Matriz 4×2×2 (`npm test`):** `25` subpruebas (`isomorphic_parity.js`, `webapp_features.test.js`, `readability_gate.test.js`, `e2e_quine.test.js`, `archetypes_simulation.test.js`: pliegue móvil `360x740`, `0` Fitts `< 48px`, `BLANK` a `$0.00` con botones deshabilitados, Modo 2 Ventanilla contextual, Modo 3 forense aislado con `V3_LABORAL_ATTACHED`, escuela K-12 sin `"LIPT-5D:"` ni controles laborales, satélites localizados `./index.html`, `SHA256SUMS.txt`, `file://` 4 Quines y matriz compilada `4 idiomas x 2 ámbitos x 2 jurisdicciones`). *(Verificación sintética EMET Tier 2; el piloto humano `PILOTO_N5_BITACORA.md` sigue en `0/5`).*
3. **Auditorías Estáticas y Headless (`ortho` / `ergos`):**
   - `ortho.exe debris beynora --strict`: código de salida `0` (`0` símbolos residuales).
   - `ergos.exe precheck beynora`: Ruta Crítica OK (`139,678 B` raw), Cero Fugas de Red/Plantilla, Legibilidad FH `100.0/100`, Cobertura Multi-Ruta `7/7`.
   - `ergos.exe probe beynora --persona ingeniero_apple_mac`: `22/22` elementos en `1440x900` aprobados (`>= 48px`, WCAG AAA `8.30:1`–`17.87:1`, `η_vis 1.00`, `0` fallos).
   - `ergos.exe probe beynora --persona tepehuana`: `24/24` elementos en `360x740` aprobados (`>= 48x48 px` Fitts, WCAG AAA `8.30:1`–`17.87:1`, `η_vis 1.00`, `0` fallos).
   - `ergos.exe tour` (16 actos, `ingeniero_apple_mac`): `0` errores JS en los `16` actos (nota: reportes falsos positivos en herramienta estática `ergos` documentados en backlog: ASCII en `fr-fr`, clasificación `commerce_home` y cálculo estático Cowan `9.50` incluyendo tabs/tabs segmentados).
