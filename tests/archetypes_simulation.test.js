// tests/archetypes_simulation.test.js
// Suite E2E Determinista (EMET Tier 2 Sintético) de 5 Arquetipos + Matriz 4x2x2 v3.2.0 vía Edge Headless CDP

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { EDGE_PATH, parseDistHeaders, startStaticServer, launchEdgeCdp } from "./helpers/edge_cdp.js";
import { buildLawyerSummaryText } from "../web/js/print_guard.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

test("v3.2.0 Arquetipos A1-A4 (es-MX): Móvil 360x740 Fitts >=48px, Handoff WhatsApp, Modo 2+3 + Escuela K-12", async () => {
  assert.ok(fs.existsSync(EDGE_PATH), "Se requiere Microsoft Edge para simulación headless");
  const html = fs.readFileSync(path.join(ROOT, "dist", "index.html"), "utf-8");
  const headers = parseDistHeaders();
  const { server, url } = await startStaticServer(html, headers);
  const { cdp, cleanup } = await launchEdgeCdp(url);

  try {
    // Esperar hidratación inicial en #entryScreen y abrir nuevo caso laboral para validar A1 móvil
    let initReady = false;
    for (let i = 0; i < 100; i++) {
      initReady = await cdp.evalJs(`Boolean(document.getElementById('btnEntryPrepareLabor') && window.__BEYNORA_DATA__)`);
      if (initReady) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.ok(initReady, "Timeout hidratando #entryScreen inicial");
    await cdp.evalJs(`document.getElementById('btnEntryPrepareLabor').click()`);
    await new Promise((r) => setTimeout(r, 80));

    // A1: Móvil 360x740 estándar -> header N=3 targets (>=48px, <- Inicio explícito), sin dock fijo inferior, sweep-line AABB 0 traslapes, 0 barra fugada en Inicio
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 740, deviceScaleFactor: 1, mobile: true });
    await new Promise((r) => setTimeout(r, 100));
    await cdp.evalJs(`document.getElementById('btnBackToEntry')?.click?.(); document.getElementById('brandWordmark')?.click?.();`);
    await new Promise((r) => setTimeout(r, 60));
    const entryMob = await cdp.evalJs(`(() => {
      const mvb = document.querySelector('.mobile-view-bar')?.getBoundingClientRect();
      return {
        entryAttr: document.body?.getAttribute('data-entry'),
        viewBarVisible: Boolean(mvb && mvb.width > 0 && mvb.height > 0),
        hasDock: Boolean(document.getElementById('mobileModeDock'))
      };
    })()`);
    assert.equal(entryMob.entryAttr, "entry");
    assert.equal(entryMob.viewBarVisible, false, ".mobile-view-bar NO debe mostrarse en #entryScreen");
    assert.equal(entryMob.hasDock, false, "#mobileModeDock debe estar eliminado del DOM");

    await cdp.evalJs(`document.getElementById('btnEntryPrepareLabor').click()`);
    await new Promise((r) => setTimeout(r, 80));
    const mobileStd = await cdp.evalJs(`(() => {
      function sweepLineAabb(rects) {
        const sorted = rects.slice().sort((a, b) => a.left - b.left || a.top - b.top);
        const active = [];
        const collisions = [];
        for (const r of sorted) {
          for (let i = active.length - 1; i >= 0; i--) {
            if (active[i].right <= r.left + 1) active.splice(i, 1);
          }
          for (const o of active) {
            if (o.top < r.bottom - 1 && r.top < o.bottom - 1) collisions.push(o.id + "<->" + r.id);
          }
          active.push(r);
        }
        return collisions;
      }
      function inspectGroup(containerSel, itemSel, maxX) {
        const c = document.querySelector(containerSel);
        const cr = c ? c.getBoundingClientRect() : { left: 0, right: maxX };
        const rects = [];
        const outOfBounds = [];
        for (const el of document.querySelectorAll(itemSel)) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const id = el.id || el.dataset?.step || el.className;
          rects.push({ id, left: r.left, top: r.top, right: r.right, bottom: r.bottom });
          if (r.left < cr.left - 1 || r.right > Math.min(cr.right, maxX) + 1) outOfBounds.push(id);
        }
        return { count: rects.length, collisions: sweepLineAabb(rects), outOfBounds };
      }
      const inp = document.getElementById('inputPromovente');
      const hdr = document.querySelector('header.apple-toolbar');
      const popover = document.getElementById('caseMenuPopover');
      const backRect = document.getElementById('btnBackToEntry')?.getBoundingClientRect();
      const selector = 'header.apple-toolbar button, .mobile-view-bar button, #wizardStepper button, #stepPanel1 button, #stepPanel1 input';
      const small = [];
      for (const el of document.querySelectorAll(selector)) {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.height < 47.5 || r.width < 47.5) small.push({ id: el.id || el.className, w: Math.round(r.width), h: Math.round(r.height) });
      }
      return {
        firstInputTop: Math.round(inp.getBoundingClientRect().top),
        headerHeight: Math.round(hdr.getBoundingClientRect().height),
        scrollWidth: document.documentElement.scrollWidth,
        menuClosed: Boolean(popover?.classList.contains('hidden')),
        backVisibleInMob: Boolean(backRect && backRect.width >= 47.5 && backRect.height >= 47.5),
        smallTargets: small,
        hdrAabb: inspectGroup('header.apple-toolbar', 'header.apple-toolbar button', 360),
        stepperAabb: inspectGroup('#wizardStepper', '#wizardStepper button', 360),
        viewBarAabb: inspectGroup('.mobile-view-bar', '.mobile-view-bar button', 360)
      };
    })()`);
    assert.ok(mobileStd.firstInputTop <= 320, `A1 estándar #inputPromovente y=${mobileStd.firstInputTop} > 320px`);
    assert.ok(mobileStd.headerHeight <= 56, `A1 toolbar height=${mobileStd.headerHeight} > 56px`);
    assert.ok(mobileStd.scrollWidth <= 360, `A1 overflow horizontal=${mobileStd.scrollWidth}`);
    assert.equal(mobileStd.menuClosed, true, "#caseMenuPopover debe iniciar cerrado");
    assert.equal(mobileStd.backVisibleInMob, true, "Botón explícito Inicio debe estar visible y >=48px en workspace móvil");
    assert.deepEqual(mobileStd.smallTargets, [], `A1 Fitts < 48px: ${JSON.stringify(mobileStd.smallTargets)}`);
    assert.equal(mobileStd.hdrAabb.count, 3, `Cabecera móvil estricta debe tener 3 targets (hallados ${mobileStd.hdrAabb.count})`);
    assert.deepEqual(mobileStd.hdrAabb.collisions, [], `Colisión AABB cabecera móvil: ${JSON.stringify(mobileStd.hdrAabb.collisions)}`);
    assert.deepEqual(mobileStd.hdrAabb.outOfBounds, [], `Fuera de bordes en cabecera móvil: ${JSON.stringify(mobileStd.hdrAabb.outOfBounds)}`);
    assert.equal(mobileStd.stepperAabb.count, 4, `Stepper lineal debe mostrar 4 pasos`);
    assert.deepEqual(mobileStd.stepperAabb.collisions, [], `Colisión AABB stepper móvil: ${JSON.stringify(mobileStd.stepperAabb.collisions)}`);
    assert.deepEqual(mobileStd.viewBarAabb.collisions, [], `Colisión AABB .mobile-view-bar: ${JSON.stringify(mobileStd.viewBarAabb.collisions)}`);

    // A1 WebView WhatsApp UA -> #webviewBanner visible y firstInputTop <= 370px
    await cdp.send("Emulation.setUserAgentOverride", {
      userAgent: "Mozilla/5.0 (Linux; Android 13; Moto G) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.1"
    });
    await cdp.send("Page.reload");
    let reloadReady = false;
    for (let i = 0; i < 100; i++) {
      reloadReady = await cdp.evalJs(`Boolean(document.getElementById('btnEntryPrepareLabor') && !document.getElementById('webviewBanner')?.classList.contains('hidden'))`);
      if (reloadReady) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    assert.ok(reloadReady, "Timeout tras Page.reload WebView");
    await cdp.evalJs(`document.getElementById('btnEntryPrepareLabor')?.click()`);
    await new Promise((r) => setTimeout(r, 80));
    const mobileWv = await cdp.evalJs(`(() => ({
      webviewHidden: document.getElementById('webviewBanner')?.classList.contains('hidden'),
      firstInputTop: Math.round(document.getElementById('inputPromovente').getBoundingClientRect().top)
    }))()`);
    assert.equal(mobileWv.webviewHidden, false, "WhatsApp WebView debe mostrar #webviewBanner");
    assert.ok(mobileWv.firstInputTop <= 370, `A1 WebView #inputPromovente y=${mobileWv.firstInputTop} > 370px`);

    // Restaurar escritorio >= 1280px (supera breakpoint móvil 768px) para flujo de arquetipos A2-A4
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await cdp.evalJs(`document.getElementById('btnBackToEntry').click(); document.getElementById('btnEntryDemoLabor').click();`);
    await new Promise((r) => setTimeout(r, 120));

    // A2: Paso 4 handoff abogado + escalera fecha 3 niveles + Guía Especialista única en Paso 4
    await cdp.evalJs(`document.getElementById('btnStep4').click()`);
    const step4 = await cdp.evalJs(`(() => ({
      hasCopyBtn: Boolean(document.getElementById('btnCopyLawyerSummary')),
      ladderText: document.getElementById('timestampLadderNote')?.textContent || '',
      step4GuideLen: (document.getElementById('step4SpecialistGuideBody')?.textContent || '').trim().length,
      hasLegacyDrawer: Boolean(document.getElementById('specialistGuideDrawer') || document.getElementById('specialistGuideStep4'))
    }))()`);
    assert.equal(step4.hasCopyBtn, true, "Debe existir #btnCopyLawyerSummary");
    assert.ok(step4.ladderText.length > 40, "Debe mostrar nota de escalera 3 niveles");
    assert.ok(step4.step4GuideLen > 40, "Paso 4 debe exponer Guía Especialista contextual única");
    assert.equal(step4.hasLegacyDrawer, false, "No debe haber cajones heredados duplicados");

    // Verificar builder de resumen para WhatsApp/abogado
    const summaryTxt = buildLawyerSummaryText({
      state: { ambito: "laboral", fecha: "2026-10-15", promovente: "Ana", entidad: "ACME", hechosSanitizados: "Exclusión repetida.", liptMarkers: ["LIPT_01", "LIPT_12"], antiguedadAnios: 3, antiguedadMeses: 2, finiquitoPropuesto: 95000, attachedFiles: [{ name: "a.pdf", sha256: "ab".repeat(32) }] },
      view: { isUniversal: false, nativeJurisdiction: "MX", activeSubGate: { label: "PyME / STPS" } },
      digestSha256: "cd".repeat(32)
    });
    assert.ok(summaryTxt.includes("ACME") && summaryTxt.includes("SHA-256:") && !/\b(LFT|LISR)\b/.test(summaryTxt));

    // A3: Delivery Surface (Al Entregar 45s + Seguimientos) sin guía duplicada + Historial above-the-fold + Superficie Verificar autónoma
    await cdp.evalJs(`document.getElementById('btnStep4').click(); document.getElementById('btnOpenDeliverySurface').click();`);
    await new Promise((r) => setTimeout(r, 100));
    const deskCheck = await cdp.evalJs(`(() => {
      const hasDupDeskGuide = Boolean(document.getElementById('deskSpecialistGuideBody'));
      const hist = document.getElementById('historyTableWrap');
      const histTop = hist ? Math.round(hist.getBoundingClientRect().top) : 9999;
      return { hasDupDeskGuide, histTop, inDelivery: Boolean(document.getElementById('deskRightPane')) && !document.getElementById('deskRightPane').classList.contains('hidden') };
    })()`);
    assert.equal(deskCheck.inDelivery, true);
    assert.equal(deskCheck.hasDupDeskGuide, false, "Delivery no debe duplicar la Guía Especialista de Paso 4");
    assert.ok(deskCheck.histTop < 700, `Historial en Delivery debe ser visible above-the-fold (y=${deskCheck.histTop})`);

    await cdp.evalJs(`document.getElementById('btnBackToEntry').click(); document.getElementById('btnEntryVerify').click();`);
    await new Promise((r) => setTimeout(r, 80));
    const verifyInfo = await cdp.evalJs(`(() => ({
      guide: document.getElementById('verifyPlainGuide')?.textContent || '',
      satHref: document.getElementById('linkLawyerSatellite')?.getAttribute('href') || '',
      width: document.getElementById('workspaceS1')?.getBoundingClientRect()?.width || 0
    }))()`);
    assert.ok(verifyInfo.guide.length > 30, "Verificar debe explicar en 3 pasos llanos");
    assert.ok(verifyInfo.satHref.endsWith("abogados/index.html"), `Href satélite inesperado: ${verifyInfo.satHref}`);
    assert.ok(verifyInfo.width >= 1150, `Verificar debe ocupar ancho completo sin corte 1120px: width=${verifyInfo.width}`);

    // A4: Escuela K-12 (etiqueta grado/grupo polimórfica y cero 'LIPT-5D:' en hoja)
    await cdp.evalJs(`document.getElementById('btnBackToEntry').click(); document.getElementById('btnEntryPrepareSchool').click();`);
    await new Promise((r) => setTimeout(r, 80));
    await cdp.evalJs(`(() => {
      const r = document.getElementById('inputRfc');
      r.value = '3B / A.M.';
      r.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 80));
    const school = await cdp.evalJs(`(() => ({
      lblRfc: document.getElementById('lblRfc')?.textContent || '',
      dest: document.getElementById('sheetDestinatario')?.textContent || '',
      markers: document.getElementById('sheetMarkersList')?.textContent || ''
    }))()`);
    assert.ok(school.lblRfc.toLowerCase().includes("grado"), `Etiqueta escolar esperada: ${school.lblRfc}`);
    assert.ok(school.dest.includes("Grado") && school.dest.includes("3B / A.M."), `Hoja escolar debe rotular grado: ${school.dest}`);
    assert.equal(school.markers.includes("LIPT-5D:"), false, `Hoja escolar no debe imprimir LIPT-5D: ${school.markers}`);
    assert.ok(school.markers.includes("CONDUCTAS DOCUMENTADAS:"), `Prefijo escolar esperado: ${school.markers}`);
    await cdp.evalJs(`document.getElementById('btnStep4').click(); document.getElementById('btnOpenDeliverySurface').click();`);
    await new Promise((r) => setTimeout(r, 80));
    const schoolDesk = await cdp.evalJs(`({ itCount: document.querySelectorAll('#itChecklist li').length, foliosHidden: document.getElementById('deskFoliosWrap')?.classList.contains('hidden'), actaHidden: document.getElementById('btnCopyActaIt')?.classList.contains('hidden') })`);
    assert.ok(schoolDesk.itCount >= 3, `Delivery escolar debe conservar checklist de resguardo: ${schoolDesk.itCount}`);
    assert.equal(schoolDesk.foliosHidden, true, "Escolar debe ocultar folios laborales");
    assert.equal(schoolDesk.actaHidden, true, "Escolar debe ocultar btnCopyActaIt");
  } finally {
    await cleanup();
    server.closeAllConnections?.();
    server.close();
  }
});

test("v3.2.0 Arquetipo A5 + Satélites + SHA256SUMS + Matriz 4x2x2 (4 idiomas x 2 ámbitos x 2 jurisdicciones)", async () => {
  const forbiddenRe = /piso cero|zero floor|zéro réseau|puente de oro|FECHA CIERTA:/i;
  for (const rel of ["abogados/index.html", "en-us/lawyers.html", "fr-fr/avocats.html", "he-il/lawyers.html", "guia/index.html", "en-us/guide.html", "fr-fr/guide.html", "he-il/guide.html"]) {
    const p = path.join(ROOT, "dist", rel);
    assert.ok(fs.existsSync(p), `Falta satélite ${rel}`);
    const sHtml = fs.readFileSync(p, "utf-8");
    assert.ok(Buffer.byteLength(sHtml, "utf-8") <= 12_000, `Satélite ${rel} excede 12KB`);
    assert.ok(!sHtml.includes("<script"), `Satélite ${rel} no debe incluir JS`);
    assert.ok(sHtml.includes("default-src 'none'"), `Satélite ${rel} requiere CSP estricta`);
    assert.equal(forbiddenRe.test(sHtml), false, `Jerga prohibida en ${rel}`);
    if (rel.startsWith("he-il/")) assert.ok(sHtml.includes('dir="rtl"'));
  }

  const sumsPath = path.join(ROOT, "dist", "SHA256SUMS.txt");
  assert.ok(fs.existsSync(sumsPath), "Debe existir dist/SHA256SUMS.txt");
  const lines = fs.readFileSync(sumsPath, "utf-8").trim().split(/\r?\n/).filter(Boolean);
  assert.ok(lines.length >= 11, `SHA256SUMS.txt incompleto: ${lines.length} líneas`);
  for (const line of lines) {
    const [expectedHash, relFile] = line.trim().split(/\s+/);
    const actual = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "dist", relFile))).digest("hex");
    assert.equal(actual, expectedHash, `Checksum mismatch para ${relFile}`);
  }

  // Verificar builds multi-idioma EN/FR/HE sin jerga ni duplicación Universal en EN
  for (const slug of ["es-mx", "en-us", "fr-fr", "he-il"]) {
    const qHtml = fs.readFileSync(path.join(ROOT, "dist", slug, "index.html"), "utf-8");
    assert.equal(forbiddenRe.test(qHtml), false, `Jerga interna prohibida detectada en ${slug}`);
  }

  const { cdp, cleanup } = await launchEdgeCdp(pathToFileURL(path.join(ROOT, "dist", "en-us", "index.html")).href);
  try {
    for (let i = 0; i < 100; i++) {
      const ready = await cdp.evalJs(`Boolean(document.getElementById('btnEntryDemoLabor') && window.__BEYNORA_DATA__)`);
      if (ready) break;
      await new Promise((r) => setTimeout(r, 80));
    }
    await cdp.evalJs(`document.getElementById('btnEntryDemoLabor').click()`);
    await new Promise((r) => setTimeout(r, 100));
    const bridgeTxt = await cdp.evalJs(`document.getElementById('sheetGoldenBridge')?.textContent || ''`);
    const inquiryHits = (bridgeTxt.toLowerCase().match(/impartial inquiry/g) || []).length;
    const antiRetHits = (bridgeTxt.toLowerCase().match(/anti-retaliation/g) || []).length;
    assert.equal(inquiryHits, 1, `Duplicación de cláusula Universal EN detectada (inquiry=${inquiryHits}x): ${bridgeTxt}`);
    assert.equal(antiRetHits, 1, `Duplicación de cláusula Universal EN detectada (anti-retaliation=${antiRetHits}x): ${bridgeTxt}`);
  } finally {
    await cleanup();
  }

  // Matriz 4 idiomas x 2 ámbitos x 2 jurisdicciones sobre Quines compilados
  const rawKeys = ["chkOtherMarker", "lblMarkers", "lblProposal", "historyColScope", "historyColTax"];
  const mxTermsRe = /\b(LFT|LISR|CFCRL|STPS|PROFEDET|LGDNNA)\b/;
  for (const [satRel, expectedHref] of [["en-us/lawyers.html", "./index.html#verify"], ["fr-fr/avocats.html", "./index.html#verify"], ["he-il/lawyers.html", "./index.html#verify"]]) {
    const sHtml = fs.readFileSync(path.join(ROOT, "dist", satRel), "utf-8");
    assert.ok(sHtml.includes(`href="${expectedHref}"`), `Satélite ${satRel} debe enlazar a ${expectedHref}`);
  }
  for (const slug of ["es-mx", "en-us", "fr-fr", "he-il"]) {
    const qPath = path.join(ROOT, "dist", slug, "index.html");
    const qHtml = fs.readFileSync(qPath, "utf-8");
    for (const k of rawKeys) assert.equal(qHtml.includes(`>${k}<`), false, `Clave cruda '${k}' filtrada en ${slug}`);
    const { cdp, cleanup } = await launchEdgeCdp(pathToFileURL(qPath).href);
    try {
      let matrixReady = false;
      for (let i = 0; i < 100; i++) {
        matrixReady = await cdp.evalJs(`Boolean(document.getElementById('btnEntryDemoLabor') && window.__BEYNORA_DATA__)`);
        if (matrixReady) break;
        await new Promise((r) => setTimeout(r, 60));
      }
      assert.ok(matrixReady, `Timeout hidratando ${slug} en Matriz 4x2x2`);
      await cdp.evalJs(`document.getElementById('btnEntryDemoLabor').click()`);
      await new Promise((r) => setTimeout(r, 80));
      if (slug === "he-il") assert.equal(await cdp.evalJs(`document.documentElement.dir`), "rtl");
      for (const jur of ["NATIVE", "UNIVERSAL"]) {
        await cdp.evalJs(`(() => { const s=document.getElementById('selectJurisdiction'); if(s){ s.value='${jur}'; s.dispatchEvent(new Event('change',{bubbles:true})); } })()`);
        for (const scope of ["laboral", "escolar"]) {
          await cdp.evalJs(`document.getElementById('${scope === "escolar" ? "btnScopeEscolar" : "btnScopeLaboral"}')?.click()`);
          await cdp.evalJs(`document.getElementById('btnStep4')?.click(); document.getElementById('btnOpenDeliverySurface')?.click();`);
          const stateSnap = await cdp.evalJs(`({ bodyLen: document.body.textContent.length, itCount: document.querySelectorAll('#itChecklist li').length })`);
          assert.ok(stateSnap.bodyLen > 100);
          if (scope === "escolar") assert.ok(stateSnap.itCount >= 3, `${slug}/${jur}/escolar debe mostrar checklist IT`);
          await cdp.evalJs(`document.getElementById('btnBackToCedula')?.click(); document.getElementById('btnStep1')?.click();`);
          const sheetTxt = await cdp.evalJs(`document.getElementById('sheetGoldenBridge')?.textContent || ''`);
          if (slug !== "es-mx" || jur === "UNIVERSAL") assert.equal(mxTermsRe.test(sheetTxt), false, `Fuga MX en ${slug}/${jur}/${scope}`);
        }
      }
    } finally {
      await cleanup();
    }
  }
});
