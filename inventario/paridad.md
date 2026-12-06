# Certificado de Paridad y Verificación Integral — Beynora v3.3.0 (Documento Centrado + Satélites HIG)

**Estado:** Ruta Crítica **v3.3.0** (`SLICE-181`..`SLICE-198`, Decisiones `D-150`..`D-163`, Arbitraje `ARB-BEYNORA-46`)  
**Alcance:** Sistema 1 Universal + Country Overlays (`MX`, `US`, `FR`, `IL`) · Espacio centrado en el documento (`#entryScreen` 3 Intenciones + Ghost State `BLANK` + Verificador Simétrico 15+ campos + Proyección sin pérdidas) · Presupuesto RFC 6928 `<= 55 KB` gz (`<= 190 KB` raw) · `5` Satélites HTML HIG + `SHA256SUMS.txt` + Modo Portable `file://`

---

## 1. Métricas Medidas del Artefacto Compilado (`dist/`)

| Artefacto Compilado | Raw (`<= 190,000 B` / `<= 12,000 B`) | Gzip Nivel 9 (`<= 55,000 B` RFC 6928) | Nodos DOM (`<= 420`) | Dirección / Arranque |
| :--- | :---: | :---: | :---: | :--- |
| `dist/index.html` = `dist/beynora.html` | `152,250 B` | `48,944 B` | `415` | `ltr` · Entrada `#entryScreen` + `MX` nativo |
| `dist/es-mx/index.html` | `152,251 B` | `48,945 B` | `415` | `ltr` · Entrada `#entryScreen` + `MX` nativo |
| `dist/en-us/index.html` | `149,646 B` | `47,638 B` | `416` | `ltr` · `UNIVERSAL` (`US` opt-in) |
| `dist/fr-fr/index.html` | `150,343 B` | `47,669 B` | `416` | `ltr` · `UNIVERSAL` (`FR` opt-in) |
| `dist/he-il/index.html` | `152,006 B` | `46,456 B` | `416` | `rtl` · `UNIVERSAL` (`IL` opt-in) |
| `dist/abogados/index.html` | `2,538 B` | `1,366 B` (`0` JS) | `<= 80` | `ltr` · Satélite Abogados ES (grilla HIG + `guia/`) |
| `dist/en-us/lawyers.html` | `2,328 B` | `1,247 B` (`0` JS) | `<= 80` | `ltr` · Satélite Attorneys EN (`./index.html` + `guia/`) |
| `dist/fr-fr/avocats.html` | `2,332 B` | `1,277 B` (`0` JS) | `<= 80` | `ltr` · Satélite Avocats FR (`./index.html` + `guia/`) |
| `dist/he-il/lawyers.html` | `2,560 B` | `1,304 B` (`0` JS) | `<= 80` | `rtl` · Satélite Lawyers HE (`./index.html` + `guia/`) |
| `dist/guia/index.html` | `2,459 B` | `1,313 B` (`0` JS) | `<= 80` | `ltr` · Guía Portable & Espejos |
| `dist/SHA256SUMS.txt` | `996 B` | `539 B` | `—` | Sumas SHA-256 de `dist/` |

* **Invarianza Cero-Red / CSP y OPSEC:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`, satélites con `default-src 'none'`, anti-`iframe`, `OPSEC_TRACKED_OK` sobre `git ls-files`, identidad `Betsela Core <core@beynora.invalid>` UTC).

---

## 2. Cobertura Verificada End-to-End (`v3.3.0`)

1. **Suite Rust (`cargo test --package beynora-core -j 1 -- --test-threads=1`):** unidad + Golden Suite (incluye extractor ternario `i18n_extract`, veto `tx:` y jerga inglesa ES en `audit.rs`, `html_i18n.rs`, proyección sin pérdidas K-12/laboral, `ProfileCapabilities`, `ReceiptPayloadV3`, satélites HIG).
2. **Suite JS, Legibilidad, E2E y Arquetipos EMET Tier 2 + Matriz 4×2×2 (`npm test`):** `isomorphic_parity.js`, `webapp_features.test.js`, `readability_gate.test.js`, `e2e_quine.test.js`, `archetypes_simulation.test.js` (entrada `#entryScreen` 3 intenciones, Ghost State `BLANK` sin QR/montos falsos, Verificador Simétrico 15+ campos sin fallback a Modo 1, `#selectPaperSize` visible, móvil `360x740` Ventanilla/Verificar scrollable con acciones 45s arriba, contraste AAA `>= 7.0:1`, `he-il` `.hash-label` LTR, satélites, `SHA256SUMS.txt`, `file://` 4 Quines). *(El piloto humano `PILOTO_N5_BITACORA.md` se mantiene veraz en `0/5`).*
3. **Auditorías Estáticas y Headless (`ortho` / `ergos`):**
   - `ortho.exe debris beynora --strict`: código de salida `0` (`0` símbolos residuales).
   - `ergos.exe precheck beynora`: Ruta Crítica OK (`139,678 B` raw), Cero Fugas de Red/Plantilla, Legibilidad FH `100.0/100`, Cobertura Multi-Ruta `7/7`.
   - `ergos.exe probe beynora --persona ingeniero_apple_mac`: `22/22` elementos en `1440x900` aprobados (`>= 48px`, WCAG AAA `8.30:1`–`17.87:1`, `η_vis 1.00`, `0` fallos).
   - `ergos.exe probe beynora --persona tepehuana`: `24/24` elementos en `360x740` aprobados (`>= 48x48 px` Fitts, WCAG AAA `8.30:1`–`17.87:1`, `η_vis 1.00`, `0` fallos).
   - `ergos.exe tour` (16 actos, `ingeniero_apple_mac`): `0` errores JS en los `16` actos (nota: reportes falsos positivos en herramienta estática `ergos` documentados en backlog: ASCII en `fr-fr`, clasificación `commerce_home` y cálculo estático Cowan `9.50` incluyendo tabs/tabs segmentados).
