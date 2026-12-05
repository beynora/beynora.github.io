# Certificado de Paridad y Verificación Integral — Beynora v3.1.0 (Sistema 1 Soberano + Satélites)

**Estado:** Ruta Crítica **v3.1.0** completada al 100% (`SLICE-137`..`SLICE-150`, Decisiones `D-121`..`D-134`, Arbitrajes `42`–`43`)  
**Alcance:** Sistema 1 Universal + Country Overlays (`MX`, `US`, `FR`, `IL`) · Ámbitos `corporate_labor` (`45` conductas LIPT) y `k12_school_bullying` (`18` conductas K-12) · GitHub Pages + 5 Satélites HTML + `SHA256SUMS.txt` + Modo Portable `file://`

---

## 1. Métricas Medidas del Artefacto Compilado (`dist/`)

| Artefacto Compilado | Raw (`<= 140,000 B` / `<= 12,000 B`) | Gzip Nivel 9 (`<= 40,000 B`) | Nodos DOM (`<= 350`) | Dirección / Arranque |
| :--- | :---: | :---: | :---: | :--- |
| `dist/index.html` = `dist/beynora.html` | `121,160 B` | `39,850 B` | `348` | `ltr` · `MX` nativo |
| `dist/es-mx/index.html` | `121,161 B` | `39,851 B` | `348` | `ltr` · `MX` nativo |
| `dist/en-us/index.html` | `119,426 B` | `38,871 B` | `349` | `ltr` · `UNIVERSAL` (`US` opt-in) |
| `dist/fr-fr/index.html` | `120,016 B` | `38,884 B` | `349` | `ltr` · `UNIVERSAL` (`FR` opt-in) |
| `dist/he-il/index.html` | `121,137 B` | `37,624 B` | `349` | `rtl` · `UNIVERSAL` (`IL` opt-in) |
| `dist/abogados/index.html` | `2,361 B` | `—` (`0` JS) | `<= 80` | `ltr` · Satélite Abogados ES |
| `dist/en-us/lawyers.html` | `2,167 B` | `—` (`0` JS) | `<= 80` | `ltr` · Satélite Attorneys EN |
| `dist/fr-fr/avocats.html` | `2,172 B` | `—` (`0` JS) | `<= 80` | `ltr` · Satélite Avocats FR |
| `dist/he-il/lawyers.html` | `2,402 B` | `—` (`0` JS) | `<= 80` | `rtl` · Satélite Lawyers HE |
| `dist/guia/index.html` | `2,282 B` | `—` (`0` JS) | `<= 80` | `ltr` · Guía Portable & Espejos |
| `dist/SHA256SUMS.txt` | `996 B` | `—` | `—` | Sumas SHA-256 de `dist/` |

* **Invarianza Cero-Red / CSP y OPSEC:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`, satélites con `default-src 'none'`, anti-`iframe`, `OPSEC_TRACKED_OK` sobre `git ls-files`, identidad `Betsela Core <core@beynora.invalid>` UTC).

---

## 2. Cobertura Verificada End-to-End (`v3.1.0`)

1. **Suite Rust (`cargo test --package beynora-core --no-fail-fast -j 1 -- --test-threads=1`):** `54/54` pruebas unitarias + `6/6` Golden Suite en verde (incluye compactación en tuplas/cadenas `projection.rs`, aliasing CSS seguro `minify.rs`, `satellites.rs`, `audit_multilingual_invariants` con veto Unicode de jerga interna y `ReceiptPayloadV2` / JCS).
2. **Suite JS, Legibilidad, E2E y 5 Arquetipos EMET Tier 2 (`npm test`):** `24/24` subpruebas en verde (incluye `tests/archetypes_simulation.test.js` sobre Edge CDP: pliegue móvil `360x740` `<= 320px` estándar y `<= 370px` WhatsApp WebView, `0` Fitts `< 48px`, `#btnCopyLawyerSummary`, escalera de fecha 3 niveles, Modo 3 + 5 satélites + `SHA256SUMS.txt`, escuela K-12 con `#lblRfc` polimórfico y sin `"LIPT-5D:"`, y cero jerga interna / cero duplicación Universal EN). *(Verificación sintética EMET Tier 2; el piloto humano `PILOTO_N5_BITACORA.md` sigue en `0/5`).*
3. **Auditorías Estáticas y Headless:**
   - `ortho.exe debris beynora --strict`: código de salida `0`.
   - `ergos.exe probe beynora --persona tepehuana`: `27/27` elementos evaluados en `360x740` aprobados (`>= 48x48 px` Fitts y contraste WCAG AAA `8.20:1`–`17.87:1`), **`0` fallos**.
   - `ergos.exe cowan-score`: reducido de `11.50` -> `9.50` (`Inputs: 3, Botones: 13`; gavetas `10.50` -> `8.50`).
