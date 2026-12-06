# Beynora — Bitácora Empírica del Piloto Real N = 5 (RC-73 / D-74)

> **Propósito:** Validar en hardware y personas reales (`n = 5–10`, Lewis 1994: $P(5) \ge 83\%$ de defectos reales descubiertos; **compuerta empírica `D-178` / `ARB-BEYNORA-47` bloqueante para Ola B `profiles/stubs/` y `quarantine/s2_s3/` — estado actual: `0/5` corridas humanas completadas**) la comprensibilidad en lenguaje llano, tiempos de llenado ($T_0 \le 10\text{ min}$), comportamiento móvil/WebView, uso del marco Universal vs overlay país + guía especialista y salida física a `1` página `Carta`/`A4` sin recortes antes de abrir Fase 2 (`S2/S3`) o promover `draft_legal_review` a `human`.
> **Estratificación mínima (`n = 5` subgrupos):** Al menos `1` móvil pequeño WebView (`360×740`), `1` laboral Corporativo/SOX, `1` laboral PyME/STPS con salario `$0`, `1` escolar K-12 impresora física y `1` caso largo al límite de `1` hoja con Sigilo (`Alt+H`) y purga (`Shift+Esc`).
> **Política de privacidad estricta:** Prohibido anotar nombres reales, RFC, empresas, escuelas, capturas de pantalla con casos reales ni rutas personales del operador. Solo métricas agregables y fallos de UI/impresión.

---

## 1. Matriz de Corridas en Campo (`P1`..`P5`)

| Participante | Contexto simulado/real | Dispositivo + Navegador / WebView | $T_0$ (min) | ¿Completó sin ayuda? (`M-Score`) | ¿Impresión/PDF 1 hoja Carta intacta (QR + SHA-256 + sello `50x40mm`)? | Fricciones literales observadas |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`P1`** | Laboral (`corporate_sox`) | iPhone Safari | `_` | `_` | `_` | `_` |
| **`P2`** | Laboral (`pyme_stps`) | Android Chrome + prueba WebView WhatsApp | `_` | `_` | `_` | `_` |
| **`P3`** | Escolar K-12 (`k12_school_bullying`) | Android / iOS móvil + impresión física Carta | `_` | `_` | `_` | `_` |
| **`P4`** | Laboral con `salarioMensual = 0` + recibo JSON offline | Laptop Windows / macOS | `_` | `_` | `_` | `_` |
| **`P5`** | Caso largo al 90–100% + `Alt+H` / botón Ocultar sigilo + `Shift+Esc` purga | Teléfono + impresora real | `_` | `_` | `_` | `_` |

---

## 2. Esquema JSON Anónimo Local (Agregable Offline)

Guardar copias locales **fuera de Git** si se recopila telemetría exportada desde `#btnExportTelemetryDesk`, o consolidar en este formato anónimo (`C = 0 bits`):

```json
{
  "schema": "beynora.pilot_n5.v1",
  "app_version": "4.0.0",
  "runs": [
    {
      "participant_code": "P1",
      "scope": "laboral",
      "device_class": "ios_safari",
      "duration_seconds": 0,
      "completed_without_help": false,
      "printed_1_page_intact": false,
      "verified_receipt_offline": false,
      "ui_friction_tags": []
    }
  ]
}
```
