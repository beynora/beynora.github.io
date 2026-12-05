// tests/e2e_quine.test.js
// Compuerta E2E Real sobre dist/index.html usando Microsoft Edge Headless (v0.9)

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import zlib from "node:zlib";
import { fileURLToPath, pathToFileURL } from "node:url";
import { EDGE_PATH, parseDistHeaders, startStaticServer, launchEdgeCdp } from "./helpers/edge_cdp.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const DIST_INDEX = path.join(ROOT, "dist", "index.html");
const DIST_BEYNORA = path.join(ROOT, "dist", "beynora.html");

test("Artefacto Quine cumple presupuesto (<=80KB raw, <=27KB gzip), paridad raíz y Cero-Red/CSP", () => {
  assert.ok(fs.existsSync(DIST_INDEX), "Debe existir dist/index.html");
  assert.ok(fs.existsSync(DIST_BEYNORA), "Debe existir dist/beynora.html");

  const htmlIndex = fs.readFileSync(DIST_INDEX, "utf-8");
  const htmlBeynora = fs.readFileSync(DIST_BEYNORA, "utf-8");
  assert.equal(htmlIndex, htmlBeynora, "dist/index.html y dist/beynora.html deben ser idénticos");

  const bytes = Buffer.byteLength(htmlIndex, "utf-8");
  assert.ok(bytes <= 80_000, `Quine excede 80,000 bytes: ${bytes}`);

  const gzBytes = zlib.gzipSync(Buffer.from(htmlIndex, "utf-8"), { level: 9 }).length;
  assert.ok(gzBytes <= 27_000, `Quine gzip level 9 excede 27,000 bytes: ${gzBytes}`);

  const clean = htmlIndex.replaceAll("http://www.w3.org/2000/svg", "");
  assert.ok(!clean.includes("fetch("), "No debe contener fetch()");
  assert.ok(!clean.includes("data:text/css"), "No debe contener data:text/css bloqueado por CSP");
  assert.ok(!clean.includes("http://") && !clean.includes("https://"), "No debe contener URLs remotas");
  assert.ok(!htmlIndex.includes("<select"), "No debe contener <select> (UI-5)");
  assert.ok(!htmlIndex.includes("workspaceS2") && !htmlIndex.includes("workspaceS3"), "S2/S3 deben estar en cuarentena");
});

test("E2E Headless HTTP + CSP Real: G-01, Evidencia, SubGates, Triage, Móvil 375px, Pagehide y PDF 1 Página", async () => {
  assert.ok(fs.existsSync(EDGE_PATH), "Se requiere Microsoft Edge para compuerta E2E");

  const html = fs.readFileSync(DIST_INDEX, "utf-8");
  const headers = parseDistHeaders();
  const { server, url } = await startStaticServer(html, headers);
  const { cdp, cleanup } = await launchEdgeCdp(url);
  const tmpEvidence = path.join(os.tmpdir(), `beynora-evidencia-${process.pid}.txt`);
  fs.writeFileSync(tmpEvidence, "Correo certificado y bitácora de respaldo", "utf-8");

  try {
    let g01 = null;
    for (let i = 0; i < 40; i++) {
      g01 = await cdp.evalJs(`(() => ({
        exempt: document.getElementById('lblFiscalExempt')?.textContent || '',
        taxable: document.getElementById('lblFiscalTaxable')?.textContent || '',
        isr: document.getElementById('lblFiscalIsr')?.textContent || '',
        net: document.getElementById('lblFiscalNet')?.textContent || '',
        dateAlertHidden: document.getElementById('dateAlertBox')?.classList.contains('hidden'),
        sha: document.getElementById('sheetSha256')?.textContent || '',
        qr: document.getElementById('sheetQrContainer')?.innerHTML || '',
        bridge: document.getElementById('sheetGoldenBridge')?.textContent || '',
        drawer: document.querySelectorAll('details.legal-drawer').length
      }))()`);
      if (g01.sha && !/^0+$/.test(g01.sha) && g01.exempt.includes("31,673.70")) break;
      await new Promise((r) => setTimeout(r, 100));
    }

    assert.ok(g01.exempt.includes("31,673.70"), `Exento G-01 incorrecto: ${g01.exempt}`);
    assert.ok(g01.taxable.includes("148,326.30"), `Gravable G-01 incorrecto: ${g01.taxable}`);
    assert.ok(g01.isr.includes("22,346.10") && g01.isr.includes("12.41%"), `ISR G-01 incorrecto: ${g01.isr}`);
    assert.ok(g01.net.includes("157,653.90"), `Neto G-01 incorrecto: ${g01.net}`);
    assert.equal(g01.dateAlertHidden, true, "Preset inicial G-01 no debe disparar alerta Art. 518 al cargar");
    assert.match(g01.sha, /^[0-9a-f]{64}$/);
    assert.notEqual(g01.sha, "0".repeat(64));
    assert.ok(g01.qr.includes("<svg") && g01.qr.includes("<path"));
    assert.ok(g01.bridge.includes("Eligible for Rehire"));
    assert.equal(g01.drawer, 1);

    // Fitts sub-compuerta >= 44px
    const subGateHeight = await cdp.evalJs(`document.querySelector('.subgate-btn').getBoundingClientRect().height`);
    assert.ok(subGateHeight >= 44, `Subgate button height debe ser >= 44px (midió ${subGateHeight})`);

    // Sellar archivo real vía CDP DOM.setFileInputFiles en #inputEvidenceFile
    await cdp.send("DOM.enable");
    const docNode = await cdp.send("DOM.getDocument", { depth: -1 });
    const fileInputNode = await cdp.send("DOM.querySelector", {
      nodeId: docNode.root.nodeId,
      selector: "#inputEvidenceFile"
    });
    assert.ok(fileInputNode?.nodeId > 0, "Debe existir #inputEvidenceFile");
    await cdp.send("DOM.setFileInputFiles", { nodeId: fileInputNode.nodeId, files: [tmpEvidence] });
    let evStatus = "";
    for (let i = 0; i < 20; i++) {
      evStatus = await cdp.evalJs(`document.getElementById('evidenceFileHashStatus')?.textContent || ''`);
      if (evStatus.includes("SHA-256")) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.ok(evStatus.includes("SHA-256"), "Debe reportar hash local en #evidenceFileHashStatus");
    assert.ok((await cdp.evalJs(`document.getElementById('inputCanal').value`)).includes("[SHA-256 archivo:"));

    // D-60: salarioMensual = 0 debe mostrar "Pendiente sueldo" y abstenerse de neto 100% en Cédula
    await cdp.evalJs(`(() => {
      const s = document.getElementById('inputSalario');
      s.value = '0'; s.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 80));
    const zeroSal = await cdp.evalJs(`({
      net: document.getElementById('lblFiscalNet')?.textContent || '',
      isr: document.getElementById('lblFiscalIsr')?.textContent || '',
      bridge: document.getElementById('sheetGoldenBridge')?.textContent || ''
    })`);
    assert.ok(zeroSal.net.includes("Pendiente sueldo"), `Neto sin salario debe abstenerse: ${zeroSal.net}`);
    assert.ok(zeroSal.isr.includes("sueldo"), `ISR debe avisar sueldo: ${zeroSal.isr}`);
    assert.ok(zeroSal.bridge.includes("ISR sujeto a sueldo mensual base") && !zeroSal.bridge.includes("neto:"), "Hoja Carta no debe imprimir neto 100% sin salario");

    // D-61: Fecha futura debe bloquear impresión y descarga de recibo
    await cdp.evalJs(`(() => {
      const d = document.getElementById('inputFecha');
      d.value = '2027-05-01'; d.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 80));
    const futureGate = await cdp.evalJs(`({
      signDisabled: document.getElementById('btnSignAndPrint').disabled,
      dlDisabled: document.getElementById('btnDownloadReceiptJson').disabled,
      dateText: document.getElementById('dateAlertBox').textContent
    })`);
    assert.equal(futureGate.signDisabled, true, "Fecha futura debe bloquear #btnSignAndPrint");
    assert.equal(futureGate.dlDisabled, true, "Fecha futura debe bloquear #btnDownloadReceiptJson");
    assert.ok(futureGate.dateText.includes("futura"));

    // D-67: Preset Escolar G-11 abre limpio sin falso 911 y activa 911 al marcar LIPT_42
    await cdp.evalJs(`document.querySelector('[data-preset="G-11"]').click()`);
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(await cdp.evalJs(`document.getElementById('emergencyTriageBox').classList.contains('hidden')`), true, "G-11 no debe disparar alerta 911 al abrir");
    await cdp.evalJs(`(() => {
      const cb = document.querySelector('#liptContainer input[data-lipt="LIPT_42"]');
      if (cb) { cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true })); }
    })()`);
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(await cdp.evalJs(`document.getElementById('emergencyTriageBox').classList.contains('hidden')`), false, "Marcar LIPT_42 en escolar debe activar triage 911");

    // Cambio de ámbito reinicia LIPT_OTHER y Escolar oculta calculadora LISR
    await cdp.evalJs(`document.querySelector('[data-preset="G-01"]').click()`);
    await new Promise((r) => setTimeout(r, 80));
    await cdp.evalJs(`(() => {
      const cb = document.getElementById('chkLiptOther');
      cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true }));
      const inp = document.getElementById('inputLiptOther');
      inp.value = 'Conducta laboral temporal'; inp.dispatchEvent(new Event('input', { bubbles: true }));
      document.getElementById('btnScopeEscolar').click();
    })()`);
    const schoolState = await cdp.evalJs(`({
      laborHidden: document.getElementById('laboralBridgeSection').classList.contains('hidden'),
      schoolVisible: !document.getElementById('escolarBridgeSection').classList.contains('hidden'),
      actaItHidden: document.getElementById('btnCopyActaIt').classList.contains('hidden'),
      exencionHidden: document.getElementById('fbExencionWrap').classList.contains('hidden'),
      otherChecked: document.getElementById('chkLiptOther').checked,
      otherVal: document.getElementById('inputLiptOther').value
    })`);
    assert.equal(schoolState.laborHidden, true);
    assert.equal(schoolState.schoolVisible, true);
    assert.equal(schoolState.actaItHidden, true, "Escolar debe ocultar #btnCopyActaIt");
    assert.equal(schoolState.exencionHidden, true, "Escolar debe ocultar #fbExencionWrap");
    assert.equal(schoolState.otherChecked, false, "Cambio de ámbito debe limpiar #chkLiptOther");
    assert.equal(schoolState.otherVal, "", "Cambio de ámbito debe limpiar #inputLiptOther");

    // Fail-Fast en caso en blanco
    await cdp.evalJs(`document.querySelector('[data-preset="BLANK"]').click()`);
    assert.equal(await cdp.evalJs(`document.getElementById('btnSignAndPrint').disabled`), true);

    // Esc (oculta sin borrar) vs Shift+Esc (purga RAM)
    await cdp.evalJs(`document.querySelector('[data-preset="G-01"]').click()`);
    await new Promise((r) => setTimeout(r, 100));
    await cdp.evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    const afterEsc = await cdp.evalJs(`({
      overlay: document.getElementById('stealthTerminalOverlay').classList.contains('active'),
      entidad: document.getElementById('inputEntidad').value
    })`);
    assert.equal(afterEsc.overlay, true);
    assert.ok(afterEsc.entidad.length > 5, "Esc NO debe borrar los datos del caso");
    await cdp.evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', shiftKey: true }))`);
    assert.equal(await cdp.evalJs(`document.getElementById('inputEntidad').value`), "", "Shift+Esc debe purgar la RAM");

    // Viewport móvil 375x667: cero overflow horizontal + bloqueo por desbordamiento usando .sheet-measure-host
    await cdp.evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); document.querySelector('[data-preset="G-01"]').click();`);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 667, deviceScaleFactor: 1, mobile: true });
    const scrollWidth = await cdp.evalJs(`document.documentElement.scrollWidth`);
    assert.ok(scrollWidth <= 375, `Overflow móvil detectado: scrollWidth=${scrollWidth}`);

    await cdp.evalJs(`(() => {
      const ta = document.getElementById('inputHechos');
      ta.value = ('Línea móvil verificable.' + String.fromCharCode(10)).repeat(52);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 120));
    const mobOverflow = await cdp.evalJs(`({
      warn: !document.getElementById('prePrintOverflowWarn').classList.contains('hidden'),
      disabled: document.getElementById('btnConfirmPrint').disabled
    })`);
    assert.equal(mobOverflow.warn, true, "Móvil 375px debe medir overflow vía .sheet-measure-host");
    assert.equal(mobOverflow.disabled, true, "Móvil 375px debe bloquear #btnConfirmPrint ante desbordamiento");
    await cdp.evalJs(`document.querySelector('[data-preset="G-01"]').click()`);
    await new Promise((r) => setTimeout(r, 100));

    // Autocomplete=off, Triage de emergencia, Prescripción Art. 518 LFT y .sheet-compact sin reversión
    const autoOffMissing = await cdp.evalJs(`Array.from(document.querySelectorAll('#inputPromovente,#inputEntidad,#inputRfc,#inputDomicilio,#inputFecha,#inputCanal,#inputHechos,#inputLiptOther,#inputVerifyHash,#inputAntiguedad,#inputSalario,#inputFiniquito,#inputUma')).filter(el => el.getAttribute('autocomplete') !== 'off').length`);
    assert.equal(autoOffMissing, 0, "Todos los inputs sensibles deben tener autocomplete='off'");

    await cdp.send("Emulation.clearDeviceMetricsOverride");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1200, deviceScaleFactor: 1, mobile: false });
    await cdp.evalJs(`(() => {
      const d = document.getElementById('inputFecha');
      d.value = '2026-01-15';
      d.dispatchEvent(new Event('input', { bubbles: true }));
      const ta = document.getElementById('inputHechos');
      ta.value = 'El supervisor siempre actúa como narcisista con amenaza de muerte el 15 de enero en sala B. ' + 'Hecho verificable en correo y bitácora del equipo. '.repeat(20);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 140));

    const v09TriageAndGeom = await cdp.evalJs(`(() => {
      const doc = document.getElementById('cedulaDocument');
      const dRect = doc.getBoundingClientRect();
      const footerInside = ['#sheetSha256', '#sheetQrContainer', '.physical-stamp-box'].every((sel) => {
        const r = document.querySelector(sel).getBoundingClientRect();
        return r.height > 0 && r.bottom <= dRect.bottom + 2;
      });
      return {
        rfVisible: !document.getElementById('redFlagBox').classList.contains('hidden'),
        rfText: document.getElementById('redFlagBox').textContent,
        emVisible: !document.getElementById('emergencyTriageBox').classList.contains('hidden'),
        emText: document.getElementById('emergencyTriageBox').textContent,
        dateVisible: !document.getElementById('dateAlertBox').classList.contains('hidden'),
        dateText: document.getElementById('dateAlertBox').textContent,
        compact: doc.classList.contains('sheet-compact'),
        stampHeight: document.querySelector('.physical-stamp-box').getBoundingClientRect().height,
        capWidth: document.getElementById('sheetCapacityBar').style.width,
        scrollOk: doc.scrollHeight <= doc.clientHeight + 2,
        footerInside
      };
    })()`);
    assert.equal(v09TriageAndGeom.rfVisible, true);
    assert.ok(v09TriageAndGeom.rfText.includes("siempre"));
    assert.equal(v09TriageAndGeom.emVisible, true, "Debe activar #emergencyTriageBox ante riesgo físico");
    assert.ok(v09TriageAndGeom.emText.includes("911"));
    assert.equal(v09TriageAndGeom.dateVisible, true, "Debe activar #dateAlertBox por plazo Art. 518 LFT");
    assert.ok(v09TriageAndGeom.dateText.includes("518"));
    assert.equal(v09TriageAndGeom.compact, true);
    assert.ok(v09TriageAndGeom.stampHeight >= 135, `Caja 50x40mm no debe encogerse bajo .sheet-compact (midió ${v09TriageAndGeom.stampHeight}px)`);
    assert.ok(parseInt(v09TriageAndGeom.capWidth, 10) >= 60);
    assert.equal(v09TriageAndGeom.scrollOk, true);
    assert.equal(v09TriageAndGeom.footerInside, true);

    // No-reversión de .sheet-compact ante edición menor
    await cdp.evalJs(`(() => {
      const rfc = document.getElementById('inputRfc');
      rfc.value = 'ABC010101XYZ'; rfc.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    assert.equal(await cdp.evalJs(`document.getElementById('cedulaDocument').classList.contains('sheet-compact')`), true);

    await cdp.send("Emulation.setEmulatedMedia", { media: "print" });
    const v09PrintGeom = await cdp.evalJs(`(() => {
      const doc = document.getElementById('cedulaDocument');
      const dRect = doc.getBoundingClientRect();
      const footerInside = ['#sheetSha256', '#sheetQrContainer', '.physical-stamp-box'].every((sel) => {
        const r = document.querySelector(sel).getBoundingClientRect();
        return r.height > 0 && r.bottom <= dRect.bottom + 2;
      });
      return {
        compact: doc.classList.contains('sheet-compact'),
        stampHeight: document.querySelector('.physical-stamp-box').getBoundingClientRect().height,
        scrollOk: doc.scrollHeight <= doc.clientHeight + 2,
        footerInside
      };
    })()`);
    await cdp.send("Emulation.setEmulatedMedia", { media: "" });
    assert.equal(v09PrintGeom.compact, true, "Debe mantenerse .sheet-compact bajo @media print");
    assert.ok(v09PrintGeom.stampHeight >= 140, `Sello 50x40mm bajo print midió ${v09PrintGeom.stampHeight}px`);
    assert.equal(v09PrintGeom.scrollOk, true, "Sin desborde vertical bajo @media print");
    assert.equal(v09PrintGeom.footerInside, true, "Pie completo dentro de 1 hoja bajo @media print");

    // PDF de 1 página Carta vía CDP Page.printToPDF
    await cdp.send("Emulation.clearDeviceMetricsOverride");
    const pdfRes = await cdp.send("Page.printToPDF", {
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false
    });
    const pdfRaw = Buffer.from(pdfRes.data, "base64").toString("latin1");
    const pageMatches = pdfRaw.match(/\/Type\s*\/Page\b(?!s)/g) || [];
    assert.equal(pageMatches.length, 1, `El PDF debe medir 1 página (midió ${pageMatches.length})`);

    // Restaurar G-01 y validar sub_gates (pyme_stps + public_oic sin SOX/D&O), LegalDrawer, domicilio y sensibilidad SHA-256 v2
    await cdp.evalJs(`document.querySelector('[data-preset="G-01"]').click()`);
    await new Promise((r) => setTimeout(r, 100));
    const shaBase = await cdp.evalJs(`document.getElementById('sheetSha256').textContent`);

    await cdp.evalJs(`(() => {
      const r = document.getElementById('inputRfc'); r.value = 'RFC990101AA1'; r.dispatchEvent(new Event('input', { bubbles: true }));
      const dom = document.getElementById('inputDomicilio'); dom.value = 'Av. Reforma 100'; dom.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 100));
    const shaWithRfcDom = await cdp.evalJs(`document.getElementById('sheetSha256').textContent`);
    assert.notEqual(shaWithRfcDom, shaBase, "receipt.v2 debe cambiar SHA-256 al modificar RFC/domicilio");

    await cdp.evalJs(`document.querySelector('.subgate-btn[data-subgate="pyme_stps"]').click()`);
    await new Promise((r) => setTimeout(r, 80));
    const pymeSheet = await cdp.evalJs(`({
      dest: document.getElementById('sheetDestinatario').textContent,
      bridge: document.getElementById('sheetGoldenBridge').textContent,
      drawer: document.getElementById('legalDrawerContent').textContent
    })`);
    assert.ok(pymeSheet.dest.includes("Representante Legal con Poder General para Pleitos y Cobranzas"));
    assert.ok(pymeSheet.dest.includes("STPS") && pymeSheet.bridge.includes("NOM-035"));
    assert.ok(!pymeSheet.dest.includes("SOX") && !pymeSheet.bridge.includes("SOX") && !pymeSheet.drawer.includes("SOX"));
    assert.ok(!pymeSheet.dest.includes("D&O") && !pymeSheet.bridge.includes("D&O") && !pymeSheet.drawer.includes("D&O"));

    await cdp.evalJs(`document.querySelector('.subgate-btn[data-subgate="public_oic"]').click()`);
    await new Promise((r) => setTimeout(r, 80));
    const oicSheet = await cdp.evalJs(`({
      dest: document.getElementById('sheetDestinatario').textContent,
      drawer: document.getElementById('legalDrawerContent').textContent,
      sha: document.getElementById('sheetSha256').textContent
    })`);
    assert.ok(oicSheet.dest.includes("Av. Reforma 100"), "Debe renderizar #inputDomicilio en hoja");
    assert.ok(oicSheet.drawer.includes("OIC") || oicSheet.drawer.includes("LGSRA"));
    assert.ok(!oicSheet.drawer.includes("SOX") && !oicSheet.drawer.includes("D&O"));
    assert.notEqual(oicSheet.sha, shaWithRfcDom, "receipt.v2 debe cambiar SHA-256 al cambiar subGate");

    // D-62: Verificador offline de archivo JSON (válido y alterado) en #inputReceiptFile
    const shaForJson = await cdp.evalJs(`document.getElementById('sheetSha256').textContent`);
    const vectorsRaw = JSON.parse(fs.readFileSync(path.join(ROOT, "tests", "receipt_v2_vectors.json"), "utf-8"));
    const tmpReceiptOk = path.join(os.tmpdir(), `beynora-recibo-ok-${process.pid}.json`);
    const tmpReceiptBad = path.join(os.tmpdir(), `beynora-recibo-bad-${process.pid}.json`);
    fs.writeFileSync(tmpReceiptOk, JSON.stringify({ sha256: vectorsRaw[0].expected_sha256, receipt: vectorsRaw[0].receipt }), "utf-8");
    fs.writeFileSync(tmpReceiptBad, JSON.stringify({ sha256: "f".repeat(64), receipt: vectorsRaw[0].receipt }), "utf-8");
    const receiptDocNode = await cdp.send("DOM.getDocument", { depth: -1 });
    const receiptInputNode = await cdp.send("DOM.querySelector", { nodeId: receiptDocNode.root.nodeId, selector: "#inputReceiptFile" });
    assert.ok(receiptInputNode?.nodeId > 0, "Debe existir #inputReceiptFile");
    await cdp.evalJs(`document.getElementById('inputVerifyHash').value = '';`);
    await cdp.send("DOM.setFileInputFiles", { nodeId: receiptInputNode.nodeId, files: [tmpReceiptOk] });
    let sealOkTxt = "";
    for (let i = 0; i < 30; i++) {
      sealOkTxt = await cdp.evalJs(`document.getElementById('verifySealResult').textContent`);
      if (sealOkTxt.includes("verificado")) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.ok(sealOkTxt.includes("verificado"), `Debe validar recibo JSON íntegro offline (midió '${sealOkTxt}')`);
    await cdp.send("DOM.setFileInputFiles", { nodeId: receiptInputNode.nodeId, files: [tmpReceiptBad] });
    let sealBadTxt = "";
    for (let i = 0; i < 30; i++) {
      sealBadTxt = await cdp.evalJs(`document.getElementById('verifySealResult').textContent`);
      if (sealBadTxt.includes("alterado")) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.ok(sealBadTxt.includes("alterado"), `Debe detectar recibo JSON manipulado (midió '${sealBadTxt}')`);
    try { fs.rmSync(tmpReceiptOk, { force: true }); fs.rmSync(tmpReceiptBad, { force: true }); } catch {}

    // Verificador offline, Acta IT, <dialog prePrintModal> + doble Esc, Minuta 15m
    await cdp.evalJs(`(() => {
      const v = document.getElementById('inputVerifyHash');
      v.value = document.getElementById('sheetSha256').textContent.slice(0, 16);
      v.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    assert.ok((await cdp.evalJs(`document.getElementById('verifySealResult').textContent`)).includes("Coincide"));
    await cdp.evalJs(`document.getElementById('btnCopyActaIt').click()`);
    await new Promise((r) => setTimeout(r, 50));
    assert.ok((await cdp.evalJs(`document.getElementById('minutaCopyStatus').textContent`)).length > 0);

    await cdp.evalJs(`document.getElementById('btnSignAndPrint').click()`);
    assert.equal(await cdp.evalJs(`document.getElementById('prePrintModal').open`), true);
    await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(await cdp.evalJs(`document.getElementById('prePrintModal').open`), false);
    assert.equal(await cdp.evalJs(`document.getElementById('stealthTerminalOverlay').classList.contains('active')`), false);
    await cdp.evalJs(`document.getElementById('btnCopyMinuta').click()`);
    await new Promise((r) => setTimeout(r, 60));

    // pagehide con persisted=true preserva RAM; persisted=false limpia RAM + DOM visible de Hoja Carta y cierra diálogos
    await cdp.evalJs(`document.getElementById('btnOpenFeedback').click(); document.getElementById('btnSubmitFeedback').click(); document.getElementById('btnOpenFeedback').click();`);
    await cdp.evalJs(`window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true }))`);
    assert.ok((await cdp.evalJs(`document.getElementById('inputPromovente').value`)).length > 2, "bfcache persisted=true debe preservar RAM");
    await cdp.evalJs(`window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))`);
    const postHide = await cdp.evalJs(`({
      inputProm: document.getElementById('inputPromovente').value,
      sheetProm: document.getElementById('sheetPromovente').textContent,
      sheetDest: document.getElementById('sheetDestinatario').textContent,
      sheetFacts: document.getElementById('sheetFacts').textContent,
      fbOpen: document.getElementById('feedbackModal').open,
      tel: localStorage.getItem('beynora_anonymous_telemetry_v1')
    })`);
    assert.equal(postHide.inputProm, "", "pagehide persisted=false debe limpiar RAM");
    assert.equal(postHide.sheetProm, "", "pagehide debe limpiar #sheetPromovente en DOM");
    assert.equal(postHide.sheetDest, "", "pagehide debe limpiar #sheetDestinatario en DOM");
    assert.equal(postHide.sheetFacts, "", "pagehide debe limpiar #sheetFacts en DOM");
    assert.equal(postHide.fbOpen, false, "pagehide debe cerrar <dialog open>");
    assert.ok(postHide.tel?.length > 2);
    await cdp.evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', shiftKey: true }))`);
    assert.equal(await cdp.evalJs(`localStorage.getItem('beynora_anonymous_telemetry_v1')`), null);

    // 0 errores de consola o CSP + UA WhatsApp muestra #webviewBanner
    const severeLogs = cdp.events.filter((ev) => ev.method === "Log.entryAdded" && ev.params?.entry?.level === "error");
    assert.equal(severeLogs.length, 0, `Errores CSP/Consola detectados: ${JSON.stringify(severeLogs)}`);

    await cdp.send("Emulation.setUserAgentOverride", {
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 WhatsApp/24.1"
    });
    await cdp.send("Page.reload", { ignoreCache: true });
    let bannerVisible = false;
    for (let i = 0; i < 20; i++) {
      bannerVisible = await cdp.evalJs(`!document.getElementById('webviewBanner')?.classList.contains('hidden')`);
      if (bannerVisible) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.equal(bannerVisible, true, "UA de WhatsApp debe mostrar #webviewBanner");
  } finally {
    await cleanup();
    server.closeAllConnections?.();
    server.close();
    try { fs.rmSync(tmpEvidence, { force: true }); } catch {}
  }
});

test("E2E Modo Offline file://: Calcula SHA-256 real sin crypto.subtle (sha256Pure fallback)", async () => {
  assert.ok(fs.existsSync(EDGE_PATH));
  const { cdp, cleanup } = await launchEdgeCdp(pathToFileURL(DIST_INDEX).href);
  try {
    let sha = "";
    for (let i = 0; i < 50; i++) {
      sha = await cdp.evalJs(`document.getElementById('sheetSha256')?.textContent || ''`);
      if (sha && !/^0+$/.test(sha)) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.match(sha, /^[0-9a-f]{64}$/);
    assert.notEqual(sha, "0".repeat(64));
  } finally {
    await cleanup();
  }
});

test("v1.0.0 Multi-Quine SLICE-79: 4 idiomas <=80KB/<=27KB gzip, 0 fugas MX y lang_manifest.json", () => {
  const manifestPath = path.join(ROOT, "dist", "lang_manifest.json");
  assert.ok(fs.existsSync(manifestPath), "Debe existir dist/lang_manifest.json");
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf-8"));
  assert.deepEqual(manifest.languages.map((l) => l.slug), ["es-mx", "en-us", "fr-fr", "he-il"]);
  const mxLeakRe = /\b(LFT|LISR|CFCRL|STPS|PROFEDET|LGDNNA)\b/;

  for (const slug of ["es-mx", "en-us", "fr-fr", "he-il"]) {
    const p = path.join(ROOT, "dist", slug, "index.html");
    assert.ok(fs.existsSync(p), `Debe existir ${p}`);
    const html = fs.readFileSync(p, "utf-8");
    const rawBytes = Buffer.byteLength(html, "utf-8");
    const gzBytes = zlib.gzipSync(Buffer.from(html, "utf-8"), { level: 9 }).length;
    assert.ok(rawBytes <= 80_000, `${slug} excede 80,000 B: ${rawBytes}`);
    assert.ok(gzBytes <= 27_000, `${slug} gzip level 9 excede 27,000 B: ${gzBytes}`);
    const netClean = html.replaceAll("http://www.w3.org/2000/svg", "");
    assert.ok(!netClean.includes("fetch(") && !netClean.includes("http://") && !netClean.includes("https://"), `${slug} fuga red`);
    assert.ok(!html.includes("<select"), `${slug} no debe tener <select>`);
    if (slug !== "es-mx") {
      assert.equal(mxLeakRe.test(html), false, `${slug} no debe contener estatutos mexicanos`);
    }
  }
});

test("v1.0.1 E2E Edge 4-Quine: Presets, Scope->SubGate, Fitts >=44px, DraftBanner, Print Letter/A4 y Modo Dual _headers", async () => {
  assert.ok(fs.existsSync(EDGE_PATH));
  const headers = parseDistHeaders();
  assert.ok(headers["Content-Security-Policy"]?.includes("connect-src 'none'"), "_headers debe incluir CSP connect-src 'none'");
  assert.ok(headers["X-Frame-Options"], "_headers debe incluir X-Frame-Options");
  assert.ok(headers["X-Content-Type-Options"], "_headers debe incluir X-Content-Type-Options");

  const specs = [
    { slug: "es-mx", dir: "ltr", pageFmt: "letter", hasBanner: false, assertToken: "CFCRL" },
    { slug: "en-us", dir: "ltr", pageFmt: "letter", hasBanner: true, assertToken: "IRC" },
    { slug: "fr-fr", dir: "ltr", pageFmt: "A4", hasBanner: true, assertToken: "CGI" },
    { slug: "he-il", dir: "rtl", pageFmt: "A4", hasBanner: true, assertToken: null }
  ];

  for (const check of specs) {
    const html = fs.readFileSync(path.join(ROOT, "dist", check.slug, "index.html"), "utf-8");
    if (check.pageFmt === "A4") {
      assert.ok(!html.includes("215.9mm") && !html.includes("279.4mm"), `${check.slug} A4 no debe contener literales Letter`);
    }

    const { server, url } = await startStaticServer(html, headers);
    const { cdp, cleanup } = await launchEdgeCdp(url);
    try {
      let domState = null;
      for (let i = 0; i < 50; i++) {
        domState = await cdp.evalJs(`(() => {
          const root = document.documentElement;
          const shaEl = document.getElementById('sheetSha256');
          const pills = Array.from(document.querySelectorAll('.preset-pill'));
          const langLinks = Array.from(document.querySelectorAll('.lang-switch a'));
          const currentLinks = langLinks.filter(a => a.getAttribute('aria-current') === 'page');
          return {
            lang: root?.lang || '',
            dir: root?.dir || '',
            rootCompDir: root ? getComputedStyle(root).direction : '',
            shaDirAttr: shaEl?.getAttribute('dir') || '',
            shaCompDir: shaEl ? getComputedStyle(shaEl).direction : '',
            sha: shaEl?.textContent || '',
            bridge: document.getElementById('sheetGoldenBridge')?.textContent || '',
            firstPreset: pills[0]?.dataset?.preset || '',
            lastPreset: pills[pills.length - 1]?.dataset?.preset || '',
            bannerExists: Boolean(document.getElementById('draftLegalBanner')),
            bannerVisible: Boolean(document.getElementById('draftLegalBanner')?.offsetHeight > 0),
            langTargetsOk: langLinks.length === 4 && langLinks.every(a => { const r = a.getBoundingClientRect(); return r.height >= 44 && r.width >= 44; }),
            currentCount: currentLinks.length,
            currentActive: currentLinks[0]?.classList.contains('active') || false,
            bodyFont: getComputedStyle(document.body).fontFamily || ''
          };
        })()`);
        if (domState && domState.sha && !/^0+$/.test(domState.sha) && domState.bridge.length > 10) break;
        await new Promise((r) => setTimeout(r, 100));
      }
      assert.equal(domState.dir, check.dir);
      assert.equal(domState.rootCompDir, check.dir);
      assert.equal(domState.shaDirAttr, "ltr");
      assert.equal(domState.shaCompDir, "ltr", `${check.slug} #sheetSha256 debe aislarse en LTR`);
      assert.match(domState.sha, /^[0-9a-f]{64}$/);
      assert.equal(domState.firstPreset, "G-01", `${check.slug} primer preset debe ser G-01`);
      assert.equal(domState.lastPreset, "BLANK", `${check.slug} BLANK debe quedar al final`);
      assert.equal(domState.bannerExists, check.hasBanner, `${check.slug} #draftLegalBanner presencia incorrecta`);
      if (check.hasBanner) assert.equal(domState.bannerVisible, true, `${check.slug} banner debe ser visible`);
      assert.equal(domState.langTargetsOk, true, `${check.slug} .lang-switch a debe medir >=44x44px`);
      assert.equal(domState.currentCount, 1, `${check.slug} debe marcar exactamente 1 enlace aria-current=page`);
      assert.equal(domState.currentActive, true);
      if (check.slug === "he-il") {
        assert.ok(domState.bodyFont.includes("Arial Hebrew"), `he-il debe inyectar Arial Hebrew (midió ${domState.bodyFont})`);
      }
      if (check.assertToken) assert.ok(domState.bridge.includes(check.assertToken));

      // Transición Laboral -> Escolar -> Laboral no debe caer en corporate_sox fuera de es-mx
      await cdp.evalJs(`(() => {
        document.getElementById('btnScopeEscolar').click();
        document.getElementById('btnScopeLaboral').click();
      })()`);
      let subAfter = { firstId: "", activeId: "" };
      for (let i = 0; i < 25; i++) {
        subAfter = await cdp.evalJs(`(() => {
          const btns = Array.from(document.querySelectorAll('.subgate-btn'));
          const active = document.querySelector('.subgate-btn.active');
          return { firstId: btns[0]?.dataset?.subgate || '', activeId: active?.dataset?.subgate || '' };
        })()`);
        if (subAfter.firstId && subAfter.activeId === subAfter.firstId) break;
        await new Promise((r) => setTimeout(r, 60));
      }
      assert.ok(subAfter.firstId.length > 0);
      assert.equal(subAfter.activeId, subAfter.firstId, `${check.slug} reentrada a Laboral debe activar el primer subgate válido`);
      if (check.slug === "fr-fr" || check.slug === "he-il") {
        assert.notEqual(subAfter.activeId, "corporate_sox", `${check.slug} no debe heredar corporate_sox`);
      }

      const severe = cdp.events.filter((ev) => ev.method === "Log.entryAdded" && ev.params?.entry?.level === "error");
      assert.equal(severe.length, 0, `${check.slug} errores consola/CSP: ${JSON.stringify(severe)}`);

      await cdp.send("Emulation.setEmulatedMedia", { media: "print" });
      const printOverflow = await cdp.evalJs(`(() => { const d = document.getElementById('cedulaDocument'); return d.scrollHeight <= d.clientHeight + 2; })()`);
      await cdp.send("Emulation.setEmulatedMedia", { media: "" });
      assert.equal(printOverflow, true, `${check.slug} desbordamiento bajo media:print`);

      const pdfRes = await cdp.send("Page.printToPDF", {
        printBackground: true,
        preferCSSPageSize: true,
        displayHeaderFooter: false
      });
      const pdfRaw = Buffer.from(pdfRes.data, "base64").toString("latin1");
      const pages = pdfRaw.match(/\/Type\s*\/Page\b(?!s)/g) || [];
      assert.equal(pages.length, 1, `${check.slug} (${check.pageFmt}) PDF debe medir 1 página (midió ${pages.length})`);
    } finally {
      await cleanup();
      server.closeAllConnections?.();
      server.close();
    }
  }

  // Modo dual sin HTTP _headers (simula espejo GitHub Pages): CSP <meta> connect-src 'none' activo y 0 errores
  const frHtml = fs.readFileSync(path.join(ROOT, "dist", "fr-fr", "index.html"), "utf-8");
  const { server: plainSrv, url: plainUrl } = await startStaticServer(frHtml, { "Content-Type": "text/html; charset=utf-8" });
  const { cdp: plainCdp, cleanup: plainClean } = await launchEdgeCdp(plainUrl);
  try {
    let cspMeta = "";
    for (let i = 0; i < 30; i++) {
      cspMeta = await plainCdp.evalJs(`document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || ''`);
      if (cspMeta) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.ok(cspMeta.includes("connect-src 'none'"), "Espejo sin _headers conserva <meta> CSP connect-src 'none'");
    const severePlain = plainCdp.events.filter((ev) => ev.method === "Log.entryAdded" && ev.params?.entry?.level === "error");
    assert.equal(severePlain.length, 0);
  } finally {
    await plainClean();
    plainSrv.closeAllConnections?.();
    plainSrv.close();
  }
});
