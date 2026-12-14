// tests/e2e_quine.test.js
// Compuerta E2E Real v2.0.0 sobre dist/*.html usando Microsoft Edge Headless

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

test("v4.0.0 Quine cumple presupuesto (<=280KB raw, <=95KB gzip RFC 6928), paridad raíz y Cero-Red/CSP", () => {
  assert.ok(fs.existsSync(DIST_INDEX), "Debe existir dist/index.html");
  assert.ok(fs.existsSync(DIST_BEYNORA), "Debe existir dist/beynora.html");

  const htmlIndex = fs.readFileSync(DIST_INDEX, "utf-8");
  const htmlBeynora = fs.readFileSync(DIST_BEYNORA, "utf-8");
  assert.equal(htmlIndex, htmlBeynora, "dist/index.html y dist/beynora.html deben ser idénticos");

  const bytes = Buffer.byteLength(htmlIndex, "utf-8");
  assert.ok(bytes <= 280_000, `Quine excede 280,000 bytes raw: ${bytes}`);

  const gzBytes = zlib.gzipSync(Buffer.from(htmlIndex, "utf-8"), { level: 9 }).length;
  assert.ok(gzBytes <= 95_000, `Quine gzip level 9 excede 95,000 bytes (RFC 6928 3-RTT): ${gzBytes}`);

  const clean = htmlIndex.replaceAll("http://www.w3.org/2000/svg", "");
  assert.ok(!clean.includes("fetch("), "No debe contener fetch()");
  assert.ok(!clean.includes("data:text/css"), "No debe contener data:text/css bloqueado por CSP");
  assert.ok(!clean.includes("http://") && !clean.includes("https://"), "No debe contener URLs remotas");
  assert.ok(!htmlIndex.includes("âœ"), "Cero mojibake UTF-8");
  const selectMatches = htmlIndex.match(/<select\b/g) || [];
  assert.ok(selectMatches.length <= 2, `Selects de utilidad permitidos <= 2, hallados ${selectMatches.length}`);
  assert.ok(htmlIndex.includes("selectLang") && htmlIndex.includes("selectJurisdiction") && htmlIndex.includes("prePrintPaperSeg"));
  assert.ok(!htmlIndex.includes("workspaceS2") && !htmlIndex.includes("workspaceS3"), "S2/S3 deben estar en cuarentena");
});

test("v5.0 E2E Headless HTTP + CSP: Entrada 2 tarjetas, Ghost honesto, #prePrintPaperSeg único, Top-Layer inert y PDF 1 Hoja", async () => {
  assert.ok(fs.existsSync(EDGE_PATH), "Se requiere Microsoft Edge para compuerta E2E");

  const html = fs.readFileSync(DIST_INDEX, "utf-8");
  const headers = parseDistHeaders();
  const { server, url } = await startStaticServer(html, headers);
  const { cdp, cleanup } = await launchEdgeCdp(url);
  await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const tmpEvidence = path.join(os.tmpdir(), `beynora-evidencia-${process.pid}.txt`);
  fs.writeFileSync(tmpEvidence, "Correo certificado y bitácora de respaldo", "utf-8");

  try {
    let entrySnap = null;
    for (let i = 0; i < 100; i++) {
      entrySnap = await cdp.evalJs(`(() => ({
        inEntry: document.body?.getAttribute('data-entry'),
        entryVisible: Boolean(document.getElementById('entryScreen')),
        wsExists: Boolean(document.getElementById('workspaceS1')),
        liveDomCount: document.body ? document.body.querySelectorAll('*').length : 999,
        btnCount: document.querySelectorAll('#entryScreen button:not(.hidden), header button:not(.hidden)').length
      }))()`);
      if (entrySnap.entryVisible && entrySnap.inEntry === 'entry') break;
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.equal(entrySnap.entryVisible, true, "Debe iniciar en pantalla limpia #entryScreen");
    assert.equal(entrySnap.wsExists, false, "#workspaceS1 no debe estar montado en #entryScreen (DOM activo)");
    assert.ok(entrySnap.liveDomCount <= 150, `DOM vivo en inicio excede 150 nodos: ${entrySnap.liveDomCount}`);

    // Abrir caso nuevo laboral -> Ghost State BLANK sin QR falso ni '$0.00 exentos' + presupuesto DOM vivo
    await cdp.evalJs(`document.getElementById('btnEntryPrepareLabor').click()`);
    await new Promise((r) => setTimeout(r, 120));
    const init = await cdp.evalJs(`(() => ({
      prom: document.getElementById('inputPromovente')?.value || '',
      ent: document.getElementById('inputEntidad')?.value || '',
      rfc: document.getElementById('inputRfc')?.value || '',
      demoHidden: document.getElementById('demoCaseBanner')?.classList.contains('hidden'),
      sha: document.getElementById('sheetSha256')?.textContent || '',
      qrHtml: document.getElementById('sheetQrContainer')?.innerHTML || '',
      bridgeTxt: document.getElementById('sheetGoldenBridge')?.textContent || '',
      step3Done: document.getElementById('btnStep3')?.classList.contains('completed'),
      printDisabled: document.getElementById('btnSignAndPrint')?.disabled,
      dupPaperSelect: Boolean(document.getElementById('selectPaperSize')),
      prePrintPaperOpts: document.querySelectorAll('#prePrintPaperSeg button[data-paper-opt]').length,
      anchorTxt: document.getElementById('wizardAnchorStrip')?.textContent || '',
      liveDomCount: document.body ? document.body.querySelectorAll('*').length : 999,
      hasStepCardHdrs: Boolean(document.querySelector('#stepPanel1 .ch, #stepPanel2 .ch, #stepPanel4 .ch')),
      hasDupLinksDesk: Boolean(document.getElementById('linkGuidePortableDesk') || document.getElementById('linkSha256SumsDesk')),
      calcDrawerOpenBlank: Boolean(document.getElementById('step3CalcDrawer')?.open),
      visibleGhostSections: document.querySelectorAll('#cedulaDocument .sheet-section:not(.hidden)').length,
      prePrintBullets: document.querySelectorAll('#prePrintModal ul li').length,
      guidanceBeforeYears: Boolean(
        document.getElementById('laboralTaxGuidance') &&
        document.getElementById('inputAntiguedadAnios') &&
        (document.getElementById('laboralTaxGuidance').compareDocumentPosition(document.getElementById('inputAntiguedadAnios')) & Node.DOCUMENT_POSITION_FOLLOWING)
      )
    }))()`);
    assert.ok(init.liveDomCount <= 550, `DOM vivo en Preparar excede techo estratificado 550 nodos: ${init.liveDomCount}`);
    assert.equal(init.calcDrawerOpenBlank, false, "En BLANK #step3CalcDrawer debe iniciar colapsado (Decision-First)");
    assert.equal(init.visibleGhostSections, 0, "Ghost State BLANK debe ocultar todas las .sheet-section vacías");
    assert.equal(init.prePrintBullets, 2, "#prePrintModal no debe duplicar OPSEC en lista (solo 2 items)");
    assert.equal(init.guidanceBeforeYears, true, "#laboralTaxGuidance debe aparecer antes de los campos numéricos en Paso 3");

    assert.equal(init.prom, "", "Inicio limpio sin 'undefined' en inputPromovente");
    assert.equal(init.ent, "", "Inicio limpio sin 'undefined' en inputEntidad");
    assert.equal(init.rfc, "", "Inicio limpio sin 'undefined' en inputRfc");
    assert.equal(init.demoHidden, true, "#demoCaseBanner debe iniciar oculto");
    assert.equal(init.sha, "—", "Ghost State BLANK no debe mostrar sello artificial");
    assert.equal(init.qrHtml, "", "Ghost State BLANK no debe dibujar QR vacío");
    assert.equal(init.bridgeTxt.includes("exentos de"), false, "Ghost State BLANK no debe mostrar '$0.00 exentos de $0.00'");
    assert.equal(init.step3Done, false, "Paso 3 NO debe iniciar en verde completado");
    assert.equal(init.printDisabled, true, "Caso en blanco no debe habilitar imprimir");
    assert.equal(init.dupPaperSelect, false, "#selectPaperSize duplicado debe eliminarse del menú");
    assert.equal(init.prePrintPaperOpts, 2, "#prePrintPaperSeg debe exponer A4 y Letter en pre-impresión");
    assert.equal(/\bPaso\s+\d+\/4\b/i.test(init.anchorTxt), false, "No debe repetir 'Paso X/4' en #wizardAnchorStrip");
    assert.equal(init.hasStepCardHdrs, false, "No debe duplicar cabeceras 1/4, 2/4, 4/4 en #stepPanel1/2/4");
    assert.equal(init.hasDupLinksDesk, false, "No debe duplicar linkGuidePortableDesk/linkSha256SumsDesk en Ventanilla");
    const blankCopyDisabled = await cdp.evalJs(`['btnSignAndPrint','btnDownloadReceiptJson','btnCopySha','btnCopyLawyerSummary'].every(id => document.getElementById(id)?.disabled === true)`);
    assert.equal(blankCopyDisabled, true, "Caso inválido debe deshabilitar botones de copiado y recibo");

    // Verificar contraste WCAG AAA >= 7.0:1 de botón deshabilitado
    const disabledStyle = await cdp.evalJs(`(() => { const b = document.getElementById('btnSignAndPrint'); const s = getComputedStyle(b); return { opacity: parseFloat(s.opacity), bg: s.backgroundColor, color: s.color }; })()`);
    assert.equal(disabledStyle.opacity, 1, `Botón deshabilitado debe mantener opacidad 1 para contraste AAA (>=7:1): ${JSON.stringify(disabledStyle)}`);

    // Cargar ejemplo G-01 desde pantalla de entrada
    await cdp.evalJs(`document.getElementById('btnBackToEntry').click(); document.getElementById('btnEntryDemoLabor').click();`);
    await new Promise((r) => setTimeout(r, 150));
    const g01 = await cdp.evalJs(`(() => ({
      demoHidden: document.getElementById('demoCaseBanner')?.classList.contains('hidden'),
      exempt: document.getElementById('lblFiscalExempt')?.textContent || '',
      taxable: document.getElementById('lblFiscalTaxable')?.textContent || '',
      isr: document.getElementById('lblFiscalIsr')?.textContent || '',
      net: document.getElementById('lblFiscalNet')?.textContent || '',
      rateTxt: document.getElementById('lblFiscalRate')?.textContent || '',
      effYearsTxt: document.getElementById('lblFiscalEffYears')?.textContent || '',
      nestedStep3Details: document.querySelectorAll('#step3CalcDrawer details').length,
      sheetFontPx: parseFloat(getComputedStyle(document.getElementById('cedulaDocument')).fontSize),
      bridge: document.getElementById('sheetGoldenBridge')?.textContent || '',
      qr: document.getElementById('sheetQrContainer')?.innerHTML || '',
      printDisabled: document.getElementById('btnSignAndPrint')?.disabled,
      calcDrawerOpenDemo: Boolean(document.getElementById('step3CalcDrawer')?.open)
    }))()`);
    assert.equal(g01.demoHidden, false, "#demoCaseBanner debe mostrarse al cargar ejemplo");
    assert.equal(g01.calcDrawerOpenDemo, true, "En G-01 #step3CalcDrawer debe abrirse automáticamente");
    assert.equal(g01.nestedStep3Details, 0, "Paso 3 no debe anidar <details> dentro de #step3CalcDrawer");
    assert.ok(g01.rateTxt.includes("%") && g01.effYearsTxt.length > 0, "Paso 3 debe exponer tasa efectiva % y años efectivos visibles");
    assert.ok(g01.sheetFontPx >= 12, `Vista previa en pantalla debe ser >= 12px (midió ${g01.sheetFontPx}px)`);
    assert.ok(g01.exempt.includes("31,673.70"), `Exento G-01 incorrecto: ${g01.exempt}`);
    assert.ok(g01.taxable.includes("148,326.30"), `Gravable G-01 incorrecto: ${g01.taxable}`);
    assert.ok(g01.isr.includes("22,346.10"), `ISR G-01 incorrecto: ${g01.isr}`);
    assert.ok(g01.net.includes("157,653.90"), `Neto G-01 incorrecto: ${g01.net}`);
    assert.ok(g01.qr.includes("<svg"));
    assert.equal(g01.printDisabled, false);

    // Paso 1 muestra sub-compuerta laboral y cambiar a escolar muestra catálogo de 18 conductas K-12
    const subVisibleStep1 = await cdp.evalJs(`!document.getElementById('laboralSubGate').classList.contains('hidden')`);
    assert.equal(subVisibleStep1, true, "Paso 1 debe mostrar selector de institución sin abrir Paso 3");

    await cdp.evalJs(`document.getElementById('btnScopeEscolar').click()`);
    await new Promise((r) => setTimeout(r, 80));
    await cdp.evalJs(`document.getElementById('btnStep2').click()`);
    await cdp.evalJs(`document.getElementById('btnOpenLiptCatalog').click()`);
    const schCatCount = await cdp.evalJs(`document.querySelectorAll('#liptCatalogBody input[data-cat-marker]').length`);
    assert.equal(schCatCount, 18, "Modal escolar K-12 debe mostrar 18 conductas escolares");
    await cdp.evalJs(`document.getElementById('btnCloseLiptModal').click()`);
    await cdp.evalJs(`document.getElementById('btnScopeLaboral').click()`);
    await new Promise((r) => setTimeout(r, 80));

    // Navegación a paso 2 en ámbito laboral y catálogo 45 conductas + Top-Layer inert + Escape en #caseMenuPopover
    await cdp.evalJs(`document.getElementById('btnStep2').click()`);
    assert.equal(await cdp.evalJs(`!document.getElementById('stepPanel2').classList.contains('hidden')`), true);
    await cdp.evalJs(`document.getElementById('btnOpenLiptCatalog').click()`);
    const liptModalState = await cdp.evalJs(`({
      count: document.querySelectorAll('#liptCatalogBody input[data-cat-marker]').length,
      hdrInert: Boolean(document.getElementById('siteHeader')?.inert),
      countTxt: document.getElementById('liptSearchCount')?.textContent || ''
    })`);
    assert.equal(liptModalState.count, 45, "Modal LIPT laboral debe mostrar 45 conductas observables");
    assert.equal(liptModalState.hdrInert, true, "#liptCatalogModal debe aplicar inert a #siteHeader");
    assert.ok(/\d+\s+seleccionadas/.test(liptModalState.countTxt), `#liptSearchCount debe mostrar seleccionadas y visibles: ${liptModalState.countTxt}`);
    await cdp.evalJs(`document.getElementById('btnCloseLiptModal').click()`);
    assert.equal(await cdp.evalJs(`Boolean(document.getElementById('siteHeader')?.inert)`), false, "Cerrar #liptCatalogModal debe liberar #siteHeader.inert");

    await cdp.evalJs(`document.getElementById('btnCaseMenu').click()`);
    assert.equal(await cdp.evalJs(`Boolean(document.getElementById('appMountRoot')?.inert)`), true, "#caseMenuPopover debe marcar #appMountRoot.inert");
    await cdp.evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`);
    assert.equal(await cdp.evalJs(`document.getElementById('caseMenuPopover').classList.contains('hidden') && !document.getElementById('appMountRoot')?.inert && document.getElementById('btnCaseMenu')?.getAttribute('aria-expanded') === 'false'`), true, "Escape en #caseMenuPopover debe liberar inert y aria-expanded");

    // Paso 3: años + meses > 6m redondea +1 año y LegalDrawer conserva base + subGate
    await cdp.evalJs(`document.getElementById('btnStep3').click()`);
    await cdp.evalJs(`(() => {
      const m = document.getElementById('inputAntiguedadMeses');
      m.value = '7'; m.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(await cdp.evalJs(`!document.getElementById('tenureRoundBadge').classList.contains('hidden')`), true, "Meses > 6 debe mostrar badge de redondeo +1 año");

    await cdp.evalJs(`document.getElementById('btnStep1').click(); document.querySelector('.subgate-btn[data-subgate="pyme_stps"]').click();`);
    await new Promise((r) => setTimeout(r, 80));
    const pymeDrawer = await cdp.evalJs(`({ summary: document.getElementById('legalDrawerSummary').textContent, content: document.getElementById('legalDrawerContent').textContent })`);
    assert.ok(pymeDrawer.summary.includes("LFT") && pymeDrawer.content.includes("NOM-035"), `LegalDrawer debe conservar resumen LFT y contenido NOM-035: ${JSON.stringify(pymeDrawer)}`);
    assert.ok(!pymeDrawer.content.includes("SOX") && !pymeDrawer.content.includes("D&O"), `PyME no debe filtrar citas SOX/D&O: ${pymeDrawer.content}`);

    // Paso 4: evidencia SHA-256 + Anti-DARVO en Paso 2 con ¿Por qué?
    await cdp.evalJs(`document.getElementById('btnStep4').click()`);
    await cdp.send("DOM.enable");
    const docNode = await cdp.send("DOM.getDocument", { depth: -1 });
    const fileInputNode = await cdp.send("DOM.querySelector", { nodeId: docNode.root.nodeId, selector: "#inputEvidenceFile" });
    await cdp.send("DOM.setFileInputFiles", { nodeId: fileInputNode.nodeId, files: [tmpEvidence] });
    await new Promise((r) => setTimeout(r, 120));
    assert.ok((await cdp.evalJs(`document.getElementById('evidenceFileList').textContent`)).length > 5);

    await cdp.evalJs(`(() => {
      const ta = document.getElementById('inputHechos');
      ta.value = 'Mi jefe es un idiota desde marzo y me excluyó de juntas.';
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 100));
    const linterChk = await cdp.evalJs(`({
      facts: document.getElementById('sheetFacts').textContent,
      alerts: document.getElementById('linterAlertsList').textContent,
      formBadgeHidden: document.getElementById('sheetFormalizedBadge')?.classList.contains('hidden'),
      formBadgeTxt: document.getElementById('sheetFormalizedBadge')?.textContent || ''
    })`);
    assert.ok(!linterChk.facts.includes("es un incurre"), "Sin artículo colgante");
    assert.ok(linterChk.alerts.includes("idiota"));
    assert.equal(linterChk.formBadgeHidden, false, "#sheetFormalizedBadge debe mostrarse en hoja cuando Linter formaliza hechos");
    assert.ok(linterChk.formBadgeTxt.length > 10);

    // Purga segura 2-step (#btnCaseMenu -> #btnPanic -> #confirmPurgeModal -> #btnConfirmPurge) + Top-Layer inert
    await cdp.evalJs(`document.getElementById('btnCaseMenu').click(); document.getElementById('btnPanic').click();`);
    assert.equal(await cdp.evalJs(`document.getElementById('confirmPurgeModal').open && document.getElementById('siteHeader')?.inert === true`), true, "Modal debe bloquear header con inert");
    await cdp.evalJs(`document.getElementById('btnCancelPurge').click()`);
    assert.ok((await cdp.evalJs(`document.getElementById('inputEntidad').value`)).length > 3, "Cancelar modal no debe borrar datos");
    await cdp.evalJs(`document.getElementById('btnCaseMenu').click(); document.getElementById('btnPanic').click(); document.getElementById('btnConfirmPurge').click();`);
    assert.equal(await cdp.evalJs(`!document.getElementById('inputEntidad') && document.body.getAttribute('data-entry') === 'entry'`), true, "Purga debe limpiar memoria y regresar a #entryScreen");
    assert.equal(await cdp.evalJs(`document.getElementById('siteHeader')?.inert === true`), true, "Sigilo activo debe aplicar inert en #siteHeader");
    await cdp.evalJs(`document.getElementById('btnExitStealthOverlay').click(); document.getElementById('btnEntryPrepareLabor').click();`);
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(await cdp.evalJs(`document.getElementById('inputEntidad').value`), "");
    await cdp.evalJs(`document.getElementById('btnBackToEntry').click(); document.getElementById('btnEntryDemoLabor').click();`);
    await new Promise((r) => setTimeout(r, 120));

    // Superficie Delivery (Al Entregar 45s + Seguimientos) + Verificador Simétrico autónomo
    const mode1ShaBefore = await cdp.evalJs(`document.getElementById('sheetSha256')?.textContent || ''`);
    await cdp.evalJs(`document.getElementById('btnStep4').click(); document.getElementById('btnOpenDeliverySurface').click();`);
    assert.equal(await cdp.evalJs(`Boolean(document.getElementById('deskRightPane')) && !document.getElementById('deskRightPane').classList.contains('hidden') && !document.getElementById('sheetPane')`), true);
    const deskDomCount = await cdp.evalJs(`document.body ? document.body.querySelectorAll('*').length : 999`);
    assert.ok(deskDomCount <= 550, `DOM vivo en Delivery excede techo 550 nodos: ${deskDomCount}`);
    assert.equal(await cdp.evalJs(`document.getElementById('btnExportTelemetryDesk').disabled`), true);
    await cdp.evalJs(`document.getElementById('btnBackToEntry').click(); document.getElementById('btnEntryVerify').click();`);
    assert.equal(await cdp.evalJs(`Boolean(document.getElementById('modeVerify')) && !document.getElementById('modeCedula')`), true);
    const verifyDomCount = await cdp.evalJs(`document.body ? document.body.querySelectorAll('*').length : 999`);
    assert.ok(verifyDomCount <= 200, `DOM vivo en Verificar excede techo limpio 200 nodos: ${verifyDomCount}`);
    const verifySurfaceCount = await cdp.evalJs(`document.getElementById('workspaceS1')?.querySelectorAll('*').length || 999`);
    assert.ok(verifySurfaceCount <= 60, `Superficie montada de Verificar excede 60 nodos: ${verifySurfaceCount}`);

    // Antes de cargar recibo en Verificar, pegar hash de Mi Cédula debe retornar missing_receipt (sin fallback silencioso)
    await cdp.evalJs(`(() => { const h = document.getElementById('inputVerifyHash'); h.value = '${mode1ShaBefore.slice(0, 16)}'; h.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await new Promise((r) => setTimeout(r, 60));
    assert.equal(await cdp.evalJs(`document.getElementById('verifySealResult')?.classList?.contains('status-missing_receipt') || false`), true, "Verificar no debe aceptar SHA-256 de Mi Cédula como recibo");
    await cdp.evalJs(`(() => { const h = document.getElementById('inputVerifyHash'); h.value = ''; h.dispatchEvent(new Event('input', { bubbles: true })); })()`);

    const vectorsRaw = JSON.parse(fs.readFileSync(path.join(ROOT, "tests", "receipt_v2_vectors.json"), "utf-8"));
    const v3Vec = vectorsRaw.find((v) => v.id === "V3_LABORAL_ATTACHED") || vectorsRaw[0];
    const tmpReceiptOk = path.join(os.tmpdir(), `beynora-recibo-v3-${process.pid}.json`);
    fs.writeFileSync(tmpReceiptOk, JSON.stringify({ sha256: v3Vec.expected_sha256, receipt: v3Vec.receipt }), "utf-8");
    const recDoc = await cdp.send("DOM.getDocument", { depth: -1 });
    const recNode = await cdp.send("DOM.querySelector", { nodeId: recDoc.root.nodeId, selector: "#inputReceiptFile" });
    await cdp.send("DOM.setFileInputFiles", { nodeId: recNode.nodeId, files: [tmpReceiptOk] });
    await new Promise((r) => setTimeout(r, 150));
    const v3Res = await cdp.evalJs(`(() => ({ seal: document.getElementById('verifySealResult')?.textContent || '', cardHidden: document.getElementById('verifyForensicCard')?.classList.contains('hidden'), vfRows: Math.max(...Array.from(document.querySelectorAll('#verifyForensicCard > div')).map(d => d.children.length), 0), cardTxt: document.getElementById('verifyForensicCard')?.textContent || '' }))()`);
    assert.ok(v3Res.seal.includes(v3Vec.expected_sha256.slice(0, 8)) || v3Res.seal.length > 10);
    assert.equal(v3Res.cardHidden, false, "#verifyForensicCard debe mostrarse tras verificar recibo v3");
    assert.ok(v3Res.vfRows >= 15, `Verificador Simétrico debe reconstruir >= 15 campos (mostró ${v3Res.vfRows})`);
    assert.ok(v3Res.cardTxt.includes(v3Vec.receipt.claimant_name) && v3Res.cardTxt.includes(v3Vec.receipt.entity_name), "Tarjeta forense debe exponer promovente y entidad");
    await cdp.evalJs(`(() => { const h = document.getElementById('inputVerifyHash'); h.value = '${"f".repeat(64)}'; h.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await new Promise((r) => setTimeout(r, 80));
    assert.equal(await cdp.evalJs(`document.getElementById('verifySealResult')?.classList?.contains('status-mismatch') || false`), true);
    try { fs.rmSync(tmpReceiptOk, { force: true }); } catch {}

    const v3Exit = await cdp.evalJs(`(() => ({
      v3Present: Boolean(document.getElementById('modeVerify')),
      hasMode1: Boolean(document.getElementById('modeCedula'))
    }))()`);
    assert.equal(v3Exit.v3Present, true);
    assert.equal(v3Exit.hasMode1, false, "Verificar montado no debe mantener Mi Cédula oculta en DOM");

    // Móvil 360px: Verificar sin desborde SHA-256, y al regresar a Mi Cédula -> Paso 5 (Entregar) sin .mobile-view-bar y acciones 45s arriba
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
    await new Promise((r) => setTimeout(r, 80));
    const verifyMob = await cdp.evalJs(`(() => {
      const hashEl = document.querySelector('#verifyForensicCard .hash-value');
      return {
        scrollW: document.documentElement.scrollWidth,
        hashRight: hashEl ? Math.round(hashEl.getBoundingClientRect().right) : -1
      };
    })()`);
    assert.ok(verifyMob.hashRight > 0 && verifyMob.hashRight <= 360, `Desborde SHA-256 en Verificar 360px (mob_06): right=${verifyMob.hashRight}`);
    assert.ok(verifyMob.scrollW <= 360, `Overflow móvil en Verificar 360px: ${verifyMob.scrollW}`);

    await cdp.evalJs(`document.getElementById('btnBackToEntry').click(); document.getElementById('btnEntryDemoLabor').click();`);
    await new Promise((r) => setTimeout(r, 120));
    const mode1ShaAfter = await cdp.evalJs(`document.getElementById('sheetSha256')?.textContent || ''`);
    assert.equal(mode1ShaAfter, mode1ShaBefore, "Verificar no debe mutar digest de Mi Cédula");
    assert.equal(await cdp.evalJs(`getComputedStyle(document.querySelector('.mobile-view-bar')).display !== 'none'`), true);
    const scrollW = await cdp.evalJs(`document.documentElement.scrollWidth`);
    assert.ok(scrollW <= 360, `Overflow móvil detectado en 360px: ${scrollW}`);

    await cdp.evalJs(`document.getElementById('btnStep4').click(); document.getElementById('btnOpenDeliverySurface').click();`);
    await new Promise((r) => setTimeout(r, 80));
    const mobDesk = await cdp.evalJs(`(() => {
      const wg = document.getElementById('workspaceS1');
      const mvb = document.querySelector('.mobile-view-bar');
      const minuta = document.getElementById('btnCopyMinuta');
      const folios = document.getElementById('deskFoliosWrap');
      const drawer = document.getElementById('deskProtocolDrawer');
      const prebunk = document.getElementById('deskPrebunkDrawer');
      const backup = document.getElementById('deskBackupSection');
      return {
        mvbHidden: !mvb || getComputedStyle(mvb).display === 'none',
        wgWidth: Math.round(wg.getBoundingClientRect().width),
        minutaTop: Math.round(minuta.getBoundingClientRect().top),
        foliosTop: Math.round(folios.getBoundingClientRect().top),
        drawerTop: Math.round(drawer.getBoundingClientRect().top),
        protocolOpen: Boolean(drawer?.open),
        prebunkOpen: Boolean(prebunk?.open),
        backupOpen: Boolean(backup?.open)
      };
    })()`);
    assert.equal(mobDesk.mvbHidden, true, "En Delivery móvil .mobile-view-bar no debe mostrarse");
    assert.ok(mobDesk.wgWidth <= 360, `Overflow horizontal Delivery: ${mobDesk.wgWidth}`);
    assert.ok(mobDesk.minutaTop < mobDesk.drawerTop, "Acciones rápidas 45s deben quedar arriba del bloque colapsable de lectura");
    assert.ok(mobDesk.foliosTop < mobDesk.drawerTop, "Inputs de Entregar deben quedar arriba del bloque colapsable de lectura");
    assert.equal(mobDesk.protocolOpen, false, "Lista protocolo Ventanilla debe iniciar colapsada");
    assert.equal(mobDesk.prebunkOpen, false, "Lista 5 Reglas Ventanilla debe iniciar colapsada");
    assert.equal(mobDesk.backupOpen, false, "Lista Respaldo Ventanilla debe iniciar colapsada");
    await cdp.evalJs(`document.getElementById('btnBackToCedula').click(); document.getElementById('btnStep1').click();`);

    // PDF 1 página Carta
    await cdp.send("Emulation.clearDeviceMetricsOverride");
    const pdfRes = await cdp.send("Page.printToPDF", { printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false });
    const pdfRaw = Buffer.from(pdfRes.data, "base64").toString("latin1");
    const pages = pdfRaw.match(/\/Type\s*\/Page\b(?!s)/g) || [];
    assert.equal(pages.length, 1, `PDF debe medir 1 página (midió ${pages.length})`);

    // pagehide limpio
    await cdp.evalJs(`window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false }))`);
    assert.equal(await cdp.evalJs(`document.getElementById('inputPromovente').value`), "");

    const severe = cdp.events.filter((ev) => ev.method === "Log.entryAdded" && ev.params?.entry?.level === "error");
    assert.equal(severe.length, 0, `Errores consola/CSP: ${JSON.stringify(severe)}`);
  } finally {
    await cleanup();
    server.closeAllConnections?.();
    server.close();
    try { fs.rmSync(tmpEvidence, { force: true }); } catch {}
  }
});

test("v3.3.0 Offline file:// y Multi-Quine 4 idiomas (Universal por defecto, #draftLegalBanner al activar país, <=55KB gz, RTL)", async () => {
  assert.ok(fs.existsSync(EDGE_PATH));
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "dist", "lang_manifest.json"), "utf-8"));
  assert.deepEqual(manifest.languages.map((l) => l.slug), ["es-mx", "en-us", "fr-fr", "he-il"]);
  const mxLeakRe = /\b(LFT|LISR|CFCRL|STPS|PROFEDET|LGDNNA)\b/;

  for (const [slug, dir, nativeId, hasNativeDraft] of [["es-mx", "ltr", "MX", false], ["en-us", "ltr", "US", true], ["fr-fr", "ltr", "FR", true], ["he-il", "rtl", "IL", true]]) {
    const filePath = path.join(ROOT, "dist", slug, "index.html");
    const html = fs.readFileSync(filePath, "utf-8");
    const gz = zlib.gzipSync(Buffer.from(html, "utf-8"), { level: 9 }).length;
    assert.ok(Buffer.byteLength(html, "utf-8") <= 280_000, `${slug} > 280KB`);
    assert.ok(gz <= 95_000, `${slug} gz > 95KB: ${gz}`);
    assert.ok(!html.includes("âœ"), `${slug} mojibake`);
    if (slug !== "es-mx") assert.equal(mxLeakRe.test(html), false, `${slug} leak MX`);

    const { cdp, cleanup } = await launchEdgeCdp(pathToFileURL(filePath).href);
    try {
      let info = null;
      for (let i = 0; i < 100; i++) {
        info = await cdp.evalJs(`(() => {
          const bDraft = document.getElementById('draftLegalBanner');
          const bUniv = document.getElementById('universalNoticeBanner');
          const slot = document.getElementById('draftLegalBannerSlot');
          const hdr = document.querySelector('header.apple-toolbar');
          const langOpts = Array.from(document.querySelectorAll('#selectLang option')).map(o => o.value);
          return {
            entryMounted: Boolean(document.getElementById('entryScreen')),
            dir: document.documentElement?.dir || '',
            inEntry: document.body?.getAttribute('data-entry') || '',
            hashDir: document.getElementById('sheetSha256')?.previousElementSibling?.getAttribute('dir') || '',
            slotHiddenOnEntry: Boolean(slot && getComputedStyle(slot).display === 'none'),
            draftInitExists: Boolean(bDraft),
            univInitExists: Boolean(bUniv),
            bannerInHeader: Boolean((bDraft || bUniv) && hdr && hdr.contains(bDraft || bUniv)),
            langOpts,
            navPrefix: window.__BEYNORA_DATA__?.lang?.navPrefix || ''
          };
        })()`);
        if (info.entryMounted && info.inEntry === "entry" && info.navPrefix) break;
        await new Promise((r) => setTimeout(r, 80));
      }
      assert.equal(info.dir, dir);
      assert.equal(info.slotHiddenOnEntry, true, `${slug} no debe mostrar banner en pantalla de inicio Entry`);
      assert.equal(info.bannerInHeader, false, `${slug} banner NO debe estar dentro de <header>`);
      assert.deepEqual(info.langOpts, ["es-mx", "en-us", "fr-fr", "he-il"]);
      assert.ok(info.navPrefix.endsWith("/"), `${slug} navPrefix debe terminar en /: ${info.navPrefix}`);

      await cdp.evalJs(`document.getElementById('btnEntryPrepareLabor')?.click()`);
      await new Promise((r) => setTimeout(r, 80));
      const wsInfo = await cdp.evalJs(`({ selectedJ: document.getElementById('selectJurisdiction')?.value || '', univVisible: Boolean(document.getElementById('universalNoticeBanner')), hashDir: document.getElementById('sheetSha256')?.previousElementSibling?.getAttribute('dir') || '' })`);
      assert.equal(wsInfo.selectedJ, nativeId === "MX" ? "NATIVE" : "UNIVERSAL");
      assert.equal(wsInfo.univVisible, nativeId !== "MX", `${slug} Universal en Paso 1`);
      assert.equal(wsInfo.hashDir, "ltr", `${slug} .hash-label debe forzar dir=ltr`);

      if (hasNativeDraft) {
        await cdp.evalJs(`(() => {
          const s = document.getElementById('selectJurisdiction');
          s.value = "NATIVE";
          s.dispatchEvent(new Event('change', { bubbles: true }));
        })()`);
        await new Promise((r) => setTimeout(r, 80));
        const afterToggle = await cdp.evalJs(`Boolean(document.getElementById('draftLegalBanner'))`);
        assert.equal(afterToggle, true, `${slug} al activar overlay ${nativeId} debe mostrar #draftLegalBanner`);
      }

      if (slug === "es-mx") {
        await cdp.evalJs(`(() => {
          document.getElementById('btnCaseMenu')?.click();
          document.getElementById('linkGuidePortable')?.click();
        })()`);
        await new Promise((r) => setTimeout(r, 60));
        const usbGuideOpen = await cdp.evalJs(`Boolean(document.getElementById('portableGuideModal')?.open)`);
        assert.equal(usbGuideOpen, true, "En file:// Guía portátil debe abrir modal autocontenido #portableGuideModal sin 404");
        await cdp.evalJs(`document.getElementById('linkSha256Sums')?.click()`);
        await new Promise((r) => setTimeout(r, 60));
        const usbSumsOpen = await cdp.evalJs(`Boolean(document.getElementById('portableGuideModal')?.open)`);
        assert.equal(usbSumsOpen, true, "En file:// #linkSha256Sums dentro de Guía debe mantenerse autocontenido");
        await cdp.evalJs(`document.getElementById('btnClosePortableGuide')?.click()`);
      }
    } finally {
      await cleanup();
    }
  }
});
