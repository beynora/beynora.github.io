# Certificado de Paridad y Verificación Integral — Beynora v3.0.0 (Sistema 1 Universal + Overlays)

**Estado:** Ruta Crítica **v3.0.0** completada al 100% (`SLICE-117`..`SLICE-136`, Decisiones `D-106`..`D-120`, código base `de0039f`)  
**Alcance:** Sistema 1 Universal + Overlays nacionales (`MX`, `US`, `FR`, `IL`) · Ámbitos `corporate_labor` (`45` conductas LIPT) y `k12_school_bullying` (`18` conductas K-12) · GitHub Pages + Modo Portable `file://`

---

## 1. Métricas Medidas del Artefacto Quine Compilado (`dist/`)

| Quine Compilado | Raw (`<= 140,000 B`) | Gzip Nivel 9 (`<= 40,000 B`) | Nodos DOM (`<= 350`) | Dirección / Arranque |
| :--- | :---: | :---: | :---: | :--- |
| `dist/index.html` = `dist/beynora.html` | `122,171 B` | `39,887 B` | `347` | `ltr` · `MX` nativo |
| `dist/es-mx/index.html` | `122,172 B` | `39,888 B` | `347` | `ltr` · `MX` nativo |
| `dist/en-us/index.html` | `120,655 B` | `38,957 B` | `348` | `ltr` · `UNIVERSAL` (`US` opt-in) |
| `dist/fr-fr/index.html` | `121,253 B` | `38,991 B` | `348` | `ltr` · `UNIVERSAL` (`FR` opt-in) |
| `dist/he-il/index.html` | `122,316 B` | `37,799 B` | `348` | `rtl` · `UNIVERSAL` (`IL` opt-in) |

* **Invarianza Cero-Red / CSP y OPSEC:** `zero_network_verified: true` (`0` `fetch()`, `0` `data:text/css`, `0` URLs remotas, CSP `connect-src 'none'`, anti-`iframe`, `OPSEC_TRACKED_OK` sobre `git ls-files`, identidad `Betsela Core <core@beynora.invalid>` UTC).

---

## 2. Cobertura Verificada End-to-End (`v3.0.0`)

1. **Suite Rust (`cargo test --package beynora-core -j 1 -- --test-threads=1`):** `52/52` pruebas unitarias + `6/6` Golden Suite en verde (incluye `audit_multilingual_invariants`, `minify_css` UTF-8, `overlays.rs`, `detect_emergency_triage_scoped`, validación `SubGateConfig` no-MX y paridad `ReceiptPayloadV2` / JCS).
2. **Suite JS, Legibilidad y Edge Headless (`npm test`):** `22/22` pruebas en verde (paridad isomórfica, `resolveJurisdictionView` / `buildSpecialistGuide`, plazos por `sub_gate`, euro posfijo FR, omisión de guía fiscal privada en hoja impresa no-MX, Abjad HE + ES/EN/FR, PDF `1` hoja y verificación `file://` en los 4 Quines).
3. **Auditorías Estáticas y Visuales Headless:** `ortho.exe debris beynora --strict` = `0` símbolos residuales; gira visual `ergos tour` validando ausencia de mojibake, SHA-256 visible sin recorte inferior y espejo RTL íntegro.
4. **Servicio en Línea (`https://beynora.github.io/`):** GitHub Actions (`47539410295`) en verde + `HTTP 200` verificado en vivo en `/`, `/en-us/`, `/fr-fr/` y `/he-il/` con `hasSelectJurisdiction=True`.
