# Beynora — Protocolo de Campo Piloto (N = 5 Usuarios Soberanos · v3.4.0)

> **Regla de Estacionamiento ($WIP = 1$ / Compuerta `D-178` / `ARB-BEYNORA-47`):** Ninguna expansión hacia Ola B (`profiles/stubs/` ni `quarantine/s2_s3/`) se desbloquea hasta completar el piloto humano real `N = 5` en `PILOTO_N5_BITACORA.md` con `100%` de emisión válida en `1` hoja física (`Carta` o `A4`).

---

## 1. Diseño de Muestra Mínima (5 Casos Reales)
- **3 casos laborales (`corporate_labor`):** `1` en vía Corporativo SOX (`corporate_sox`), `1` en vía PyME / STPS (`pyme_stps`) y `1` en vía Gobierno / OIC (`public_oic`).
- **2 casos escolares K-12 (`k12_school_bullying`):** Padre/Madre/Tutor con invocación de Patria Potestad (Art. 425 CCF) y resguardo 24h (Art. 1924 CCF / LGDNNA).

## 2. Protocolo Paso a Paso (Cero Nube, OPSEC Estricta)
1. **Entrega offline o URL HTTPS:** Abrir `https://beynora.github.io/` (o `/en-us/`, `/fr-fr/`, `/he-il/`) o copia local `beynora.html` en Chrome/Safari/Edge (evitar visores in-app de WhatsApp/Instagram; verificar ausencia de `#iframeBlockBanner`).
2. **Medición de energía de activación ($T_0 \le 10\text{ min}$):** Cronometrar desde inicio limpio (`BLANK`) mediante `#btnEntryPrepareLabor` / `#btnEntryPrepareSchool` —incluyendo selección visible de institución (`sub_gate`) o ámbito escolar (`18` conductas K-12), selección de papel en `#prePrintModal` antes de imprimir y conmutador Universal/Overlay si aplica— hasta vista previa y guía de abogado especialista en el Paso 4 sin ayuda técnica externa (sin entrar por los botones de ejemplo de inicio).
3. **Verificación de salvaguardas clínicas/legales:**
   - Si aparece `#emergencyTriageBox` (riesgo físico/amenaza grave filtrado por ámbito), confirmar que el usuario entiende el canal `911`/autoridad local y decide libremente continuar o buscar resguardo inmediato.
   - Si aparece `#dateAlertBox` (plazo legal del país/`sub_gate` o fecha futura), verificar corrección o priorización urgente con la ruta gratuita oficial / abogado especialista.
4. **Control físico de 1 hoja (`Carta`/`A4`):** Confirmar que `#prePrintOverflowWarn` permanece apagado, imprimir en PDF/papel y corroborar visualmente QR legible, `SHA-256` completo (sin recorte inferior) y recuadro de acuse `50 x 40 mm` dentro de la página 1.
5. **Purga post-sesión, Sigilo seguro y registro anónimo:** Probar resguardo temporal con `#btnStealthToggle` o atajo intencional `Alt+H` / `Ctrl+Shift+H` (`Esc` simple cierra diálogos o sale del overlay sin disparar sigilo accidental), registrar resultado únicamente con el modal `#feedbackModal` (`localStorage` anónimo sin nombres/hechos; deshabilitado en ejemplos) y confirmar limpieza de RAM al cerrar pestaña o pulsar `Shift+Esc`.

## 3. Criterio de Aprobación del Piloto
- `5/5` casos completados en `<= 10 minutos` por usuarios reales en móvil o escritorio.
- `0` desbordamientos a 2 páginas al imprimir.
- `0` confusiones sobre cálculo fiscal orientativo vs CFCRL o sobre ausencia de cláusulas SOX/D&O en PyME/OIC/Escolar.
