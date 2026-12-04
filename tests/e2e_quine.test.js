// tests/e2e_quine.test.js
// Compuerta E2E Real sobre dist/index.html usando Microsoft Edge Headless (GOLD-318, ARB-BEYNORA-22)
// Verifica: presupuesto/Cero-Red, CSP real de dist/_headers, montos G-01 en DOM, Escolar sin LISR,
// Fail-Fast, Esc no destructivo vs Shift+Esc purga, móvil 375px, file:// y PDF exacto de 1 página.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import net from "node:net";
import crypto from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const DIST_INDEX = path.join(ROOT, "dist", "index.html");
const DIST_BEYNORA = path.join(ROOT, "dist", "beynora.html");
const DIST_HEADERS = path.join(ROOT, "dist", "_headers");
const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

function parseDistHeaders() {
  const raw = fs.readFileSync(DIST_HEADERS, "utf-8");
  const headers = { "Content-Type": "text/html; charset=utf-8" };
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed === "/*") continue;
    const idx = trimmed.indexOf(":");
    if (idx > 0) {
      headers[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
    }
  }
  return headers;
}

function startStaticServer(html, headers) {
  return new Promise((resolve) => {
    const server = http.createServer((_req, res) => {
      res.writeHead(200, headers);
      res.end(html);
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}/` });
    });
  });
}

class MiniCdpClient {
  constructor(wsUrl) {
    this.url = new URL(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.buffer = Buffer.alloc(0);
    this.fragChunks = [];
  }

  connect() {
    return new Promise((resolve, reject) => {
      const key = crypto.randomBytes(16).toString("base64");
      this.socket = net.createConnection(Number(this.url.port), this.url.hostname, () => {
        const req = [
          `GET ${this.url.pathname} HTTP/1.1`,
          `Host: ${this.url.host}`,
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Key: ${key}`,
          "Sec-WebSocket-Version: 13",
          "",
          ""
        ].join("\r\n");
        this.socket.write(req);
      });

      let upgraded = false;
      this.socket.on("data", (chunk) => {
        this.buffer = Buffer.concat([this.buffer, chunk]);
        if (!upgraded) {
          const endIdx = this.buffer.indexOf("\r\n\r\n");
          if (endIdx === -1) return;
          upgraded = true;
          this.buffer = this.buffer.subarray(endIdx + 4);
          resolve();
        }
        this._drainFrames();
      });
      this.socket.on("error", reject);
    });
  }

  _drainFrames() {
    while (this.buffer.length >= 2) {
      const b0 = this.buffer[0];
      const b1 = this.buffer[1];
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (this.buffer.length < 4) return;
        len = this.buffer.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (this.buffer.length < 10) return;
        len = Number(this.buffer.readBigUInt64BE(2));
        offset = 10;
      }
      if (this.buffer.length < offset + len) return;
      const payload = this.buffer.subarray(offset, offset + len);
      this.buffer = this.buffer.subarray(offset + len);

      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      if (opcode === 0x8) {
        this.socket.end();
        return;
      }
      if (opcode === 0x9) {
        this._sendRawFrame(0xA, payload);
        continue;
      }
      if (opcode === 0x1 || opcode === 0x0) {
        if (opcode === 0x1) {
          this.fragChunks = [payload];
        } else {
          this.fragChunks.push(payload);
        }
        if (!fin) continue;
        const fullPayload = this.fragChunks.length === 1 ? this.fragChunks[0] : Buffer.concat(this.fragChunks);
        this.fragChunks = [];
        const msg = JSON.parse(fullPayload.toString("utf-8"));
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve, reject } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        } else if (msg.method) {
          this.events.push(msg);
        }
      }
    }
  }

  _sendRawFrame(opcode, payloadBuf) {
    const mask = crypto.randomBytes(4);
    const len = payloadBuf.length;
    let header;
    if (len < 126) {
      header = Buffer.alloc(6);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | len;
      mask.copy(header, 2);
    } else {
      header = Buffer.alloc(8);
      header[0] = 0x80 | opcode;
      header[1] = 0x80 | 126;
      header.writeUInt16BE(len, 2);
      mask.copy(header, 4);
    }
    const masked = Buffer.alloc(len);
    for (let i = 0; i < len; i++) masked[i] = payloadBuf[i] ^ mask[i & 3];
    this.socket.write(Buffer.concat([header, masked]));
  }

  send(method, params = {}) {
    const id = this.nextId++;
    const json = Buffer.from(JSON.stringify({ id, method, params }), "utf-8");
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this._sendRawFrame(0x1, json);
    });
  }

  async evalJs(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(`JS Exception: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  close() {
    try { this.socket.destroy(); } catch {}
  }
}

function killEdgeTree(pid) {
  if (!pid) return;
  try {
    execFileSync("taskkill", ["/PID", String(pid), "/T", "/F"], { stdio: "ignore" });
  } catch {}
}

async function launchEdgeCdp(targetUrl) {
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), "beynora-edge-"));
  const proc = spawn(
    EDGE_PATH,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDir}`,
      targetUrl
    ],
    { stdio: "ignore" }
  );

  let cdp = null;
  try {
    const portFile = path.join(userDir, "DevToolsActivePort");
    let port = 0;
    for (let i = 0; i < 100; i++) {
      if (fs.existsSync(portFile)) {
        const lines = fs.readFileSync(portFile, "utf-8").trim().split(/\r?\n/);
        const parsed = Number((lines[0] || "").trim());
        if (parsed > 0) {
          port = parsed;
          break;
        }
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.ok(port > 0, "Timeout esperando DevToolsActivePort de Edge");

    let pageWsUrl = null;
    for (let i = 0; i < 30; i++) {
      const targets = await new Promise((resolve, reject) => {
        http.get(`http://127.0.0.1:${port}/json/list`, (res) => {
          let body = "";
          res.on("data", (d) => (body += d));
          res.on("end", () => resolve(JSON.parse(body)));
        }).on("error", reject);
      }).catch(() => []);
      const page = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl);
      if (page) {
        pageWsUrl = page.webSocketDebuggerUrl;
        break;
      }
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.ok(pageWsUrl, "No se encontró target page en Edge CDP");

    cdp = new MiniCdpClient(pageWsUrl);
    await cdp.connect();
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");

    const cleanup = () => {
      cdp.close();
      killEdgeTree(proc.pid);
      try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
    };

    return { cdp, cleanup };
  } catch (err) {
    cdp?.close();
    killEdgeTree(proc.pid);
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
    throw err;
  }
}

test("Artefacto Quine cumple presupuesto (<=80KB), paridad raíz y Cero-Red/CSP", () => {
  assert.ok(fs.existsSync(DIST_INDEX), "Debe existir dist/index.html");
  assert.ok(fs.existsSync(DIST_BEYNORA), "Debe existir dist/beynora.html");

  const htmlIndex = fs.readFileSync(DIST_INDEX, "utf-8");
  const htmlBeynora = fs.readFileSync(DIST_BEYNORA, "utf-8");
  assert.equal(htmlIndex, htmlBeynora, "dist/index.html y dist/beynora.html deben ser idénticos");

  const bytes = Buffer.byteLength(htmlIndex, "utf-8");
  assert.ok(bytes <= 80_000, `Quine excede 80,000 bytes: ${bytes}`);

  const clean = htmlIndex.replaceAll("http://www.w3.org/2000/svg", "");
  assert.ok(!clean.includes("fetch("), "No debe contener fetch()");
  assert.ok(!clean.includes("data:text/css"), "No debe contener data:text/css bloqueado por CSP");
  assert.ok(!clean.includes("http://") && !clean.includes("https://"), "No debe contener URLs remotas");
  assert.ok(!htmlIndex.includes("<select"), "No debe contener <select> (UI-5)");
  assert.ok(!htmlIndex.includes("workspaceS2") && !htmlIndex.includes("workspaceS3"), "S2/S3 deben estar en cuarentena");
});

test("E2E Headless HTTP + CSP Real: G-01, Escolar, Fail-Fast, Esc HUM-011, Móvil 375px y PDF 1 Página", async () => {
  assert.ok(fs.existsSync(EDGE_PATH), "Se requiere Microsoft Edge para compuerta E2E GOLD-318");

  const html = fs.readFileSync(DIST_INDEX, "utf-8");
  const headers = parseDistHeaders();
  const { server, url } = await startStaticServer(html, headers);
  const { cdp, cleanup } = await launchEdgeCdp(url);

  try {
    // Esperar hidratación inicial de G-01 y digest SHA-256
    let g01 = null;
    for (let i = 0; i < 20; i++) {
      g01 = await cdp.evalJs(`(() => ({
        exempt: document.getElementById('lblFiscalExempt')?.textContent || '',
        taxable: document.getElementById('lblFiscalTaxable')?.textContent || '',
        net: document.getElementById('lblFiscalNet')?.textContent || '',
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
    assert.ok(g01.net.includes("157,653.90"), `Neto G-01 incorrecto: ${g01.net}`);
    assert.match(g01.sha, /^[0-9a-f]{64}$/);
    assert.notEqual(g01.sha, "0".repeat(64));
    assert.ok(g01.qr.includes("<svg") && g01.qr.includes("<path"));
    assert.ok(g01.bridge.includes("Eligible for Rehire"));
    assert.equal(g01.drawer, 1);

    // Verificar Escolar oculta calculadora LISR
    await cdp.evalJs(`document.getElementById('btnScopeEscolar').click()`);
    const schoolState = await cdp.evalJs(`({
      laborHidden: document.getElementById('laboralBridgeSection').classList.contains('hidden'),
      schoolVisible: !document.getElementById('escolarBridgeSection').classList.contains('hidden')
    })`);
    assert.equal(schoolState.laborHidden, true);
    assert.equal(schoolState.schoolVisible, true);

    // Fail-Fast en caso en blanco
    await cdp.evalJs(`document.querySelector('[data-preset="BLANK"]').click()`);
    const blankDisabled = await cdp.evalJs(`document.getElementById('btnSignAndPrint').disabled`);
    assert.equal(blankDisabled, true);

    // Volver a G-01 y probar Esc (oculta sin borrar) vs Shift+Esc (purga RAM)
    await cdp.evalJs(`document.querySelector('[data-preset="G-01"]').click()`);
    await new Promise((r) => setTimeout(r, 120));
    await cdp.evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`);
    const afterEsc = await cdp.evalJs(`({
      overlay: document.getElementById('stealthTerminalOverlay').classList.contains('active'),
      entidad: document.getElementById('inputEntidad').value
    })`);
    assert.equal(afterEsc.overlay, true);
    assert.ok(afterEsc.entidad.length > 5, "Esc NO debe borrar los datos del caso");

    await cdp.evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', shiftKey: true }))`);
    const afterShiftEsc = await cdp.evalJs(`document.getElementById('inputEntidad').value`);
    assert.equal(afterShiftEsc, "", "Shift+Esc debe purgar la RAM");

    // Verificar viewport móvil 375x667 sin overflow horizontal
    await cdp.evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); document.querySelector('[data-preset="G-01"]').click();`);
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 375,
      height: 667,
      deviceScaleFactor: 1,
      mobile: true
    });
    const scrollWidth = await cdp.evalJs(`document.documentElement.scrollWidth`);
    assert.ok(scrollWidth <= 375, `Overflow móvil detectado: scrollWidth=${scrollWidth}`);

    // Verificar 0 errores de consola o CSP
    const severeLogs = cdp.events.filter(
      (ev) => ev.method === "Log.entryAdded" && ev.params?.entry?.level === "error"
    );
    assert.equal(severeLogs.length, 0, `Errores CSP/Consola detectados: ${JSON.stringify(severeLogs)}`);

    // Verificar v0.8: autocomplete=off, Red-Flag, <dialog prePrintModal> + Esc guard, geometría visible de pie, sub_gates, LIPT_OTHER, Nodo 4, Acta IT y pagehide
    const autoOffMissing = await cdp.evalJs(`Array.from(document.querySelectorAll('#inputPromovente,#inputEntidad,#inputRfc,#inputDomicilio,#inputFecha,#inputCanal,#inputHechos,#inputLiptOther,#inputVerifyHash,#inputAntiguedad,#inputSalario,#inputFiniquito,#inputUma')).filter(el => el.getAttribute('autocomplete') !== 'off').length`);
    assert.equal(autoOffMissing, 0, "Todos los inputs sensibles deben tener autocomplete='off'");

    // Disparar Red-Flag visual y narrativa larga (>1000 chars -> .sheet-compact)
    await cdp.evalJs(`(() => {
      const ta = document.getElementById('inputHechos');
      ta.value = 'El supervisor siempre actúa como narcisista el 10 de octubre en sala B. ' + 'Hecho verificable en correo y bitácora del equipo. '.repeat(22);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 140));
    await cdp.send("Emulation.clearDeviceMetricsOverride");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1200, deviceScaleFactor: 1, mobile: false });
    const v08Geom = await cdp.evalJs(`(() => {
      const doc = document.getElementById('cedulaDocument');
      const dRect = doc.getBoundingClientRect();
      const ids = ['#sheetSha256', '#sheetQrContainer', '.physical-stamp-box'];
      const footerInside = ids.every((sel) => {
        const el = document.querySelector(sel);
        const r = el.getBoundingClientRect();
        return r.height > 0 && r.bottom <= dRect.bottom + 2;
      });
      return {
        rfVisible: !document.getElementById('redFlagBox').classList.contains('hidden'),
        rfText: document.getElementById('redFlagBox').textContent,
        compact: doc.classList.contains('sheet-compact'),
        capWidth: document.getElementById('sheetCapacityBar').style.width,
        scrollOk: doc.scrollHeight <= doc.clientHeight + 2,
        footerInside
      };
    })()`);
    assert.equal(v08Geom.rfVisible, true, "Debe mostrar alerta Red-Flag");
    assert.ok(v08Geom.rfText.includes("siempre"), "Red-Flag debe mencionar término");
    assert.equal(v08Geom.compact, true, "Narrativa larga debe activar .sheet-compact");
    assert.ok(parseInt(v08Geom.capWidth, 10) >= 60);
    assert.equal(v08Geom.scrollOk, true, "Narrativa larga bajo .sheet-compact no debe desbordar scrollHeight");
    assert.equal(v08Geom.footerInside, true, "SHA-256, QR y caja de sello deben quedar dentro de la hoja");

    // Verificar PDF impreso en exactamente 1 página Carta vía CDP Page.printToPDF incluso con narrativa larga (.sheet-compact)
    await cdp.send("Emulation.clearDeviceMetricsOverride");
    const pdfRes = await cdp.send("Page.printToPDF", {
      printBackground: true,
      preferCSSPageSize: true,
      displayHeaderFooter: false
    });
    const pdfRaw = Buffer.from(pdfRes.data, "base64").toString("latin1");
    const pageMatches = pdfRaw.match(/\/Type\s*\/Page\b(?!s)/g) || [];
    assert.equal(pageMatches.length, 1, `El PDF con narrativa larga debe medir exactamente 1 página (midió ${pageMatches.length})`);

    // Probar bloqueo de impresión por desbordamiento extremo real con muchos saltos de línea
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 1200, deviceScaleFactor: 1, mobile: false });
    await cdp.evalJs(`(() => {
      const ta = document.getElementById('inputHechos');
      ta.value = ('Línea probatoria verificable.' + String.fromCharCode(10)).repeat(52);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 120));
    const overBlock = await cdp.evalJs(`({
      warnVisible: !document.getElementById('prePrintOverflowWarn').classList.contains('hidden'),
      confirmDisabled: document.getElementById('btnConfirmPrint').disabled
    })`);
    assert.equal(overBlock.warnVisible, true, "Desbordamiento extremo debe mostrar aviso en prePrintModal");
    assert.equal(overBlock.confirmDisabled, true, "Desbordamiento extremo debe deshabilitar #btnConfirmPrint");

    // Restaurar G-01 y probar sub_gates (PyME STPS sin SOX/D&O), LIPT_OTHER, Nodo 4, verificador offline, Acta IT y pagehide
    await cdp.evalJs(`document.querySelector('[data-preset="G-01"]').click()`);
    await new Promise((r) => setTimeout(r, 100));
    await cdp.evalJs(`document.querySelector('.subgate-btn[data-subgate="pyme_stps"]').click()`);
    const pymeSheet = await cdp.evalJs(`({
      dest: document.getElementById('sheetDestinatario').textContent,
      bridge: document.getElementById('sheetGoldenBridge').textContent
    })`);
    assert.ok(pymeSheet.dest.includes("Representante Legal con Poder General para Pleitos y Cobranzas"));
    assert.ok(pymeSheet.dest.includes("STPS") && pymeSheet.bridge.includes("NOM-035"));
    assert.ok(!pymeSheet.dest.includes("SOX") && !pymeSheet.bridge.includes("SOX"));
    assert.ok(!pymeSheet.dest.includes("D&O") && !pymeSheet.bridge.includes("D&O"));

    await cdp.evalJs(`(() => {
      const cb = document.getElementById('chkLiptOther');
      cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true }));
      const inp = document.getElementById('inputLiptOther');
      inp.value = 'Bloqueo de accesos externos'; inp.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    assert.ok((await cdp.evalJs(`document.getElementById('sheetMarkersList').textContent`)).includes("LIPT-OTHER: Bloqueo de accesos externos"));

    await cdp.evalJs(`(() => {
      const g = document.getElementById('chkGoldenBridge');
      g.checked = false; g.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    assert.equal(await cdp.evalJs(`document.getElementById('btnSignAndPrint').disabled`), true);
    assert.equal(await cdp.evalJs(`document.getElementById('dagProgress').textContent`), "Paso 4/5");
    await cdp.evalJs(`(() => {
      const g = document.getElementById('chkGoldenBridge');
      g.checked = true; g.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await new Promise((r) => setTimeout(r, 100));
    assert.equal(await cdp.evalJs(`document.getElementById('btnSignAndPrint').disabled`), false);
    assert.equal(await cdp.evalJs(`document.getElementById('dagProgress').textContent`), "Paso 5/5");

    await cdp.evalJs(`(() => {
      const sha = document.getElementById('sheetSha256').textContent;
      const v = document.getElementById('inputVerifyHash');
      v.value = sha.slice(0, 16); v.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    assert.ok((await cdp.evalJs(`document.getElementById('verifySealResult').textContent`)).includes("Coincide"));

    await cdp.evalJs(`document.getElementById('btnCopyActaIt').click()`);
    await new Promise((r) => setTimeout(r, 60));
    assert.ok((await cdp.evalJs(`document.getElementById('minutaCopyStatus').textContent`)).length > 0);
    await cdp.send("Emulation.clearDeviceMetricsOverride");

    // Probar <dialog id="prePrintModal"> + Esc guard (Esc cierra dialog sin activar Stealth; segundo Esc sí activa Stealth)
    await cdp.evalJs(`document.getElementById('btnSignAndPrint').click()`);
    const modalOpened = await cdp.evalJs(`({
      dlgOpen: document.getElementById('prePrintModal').open,
      stealth: document.getElementById('stealthTerminalOverlay').classList.contains('active')
    })`);
    assert.equal(modalOpened.dlgOpen, true, "Debe abrir <dialog id='prePrintModal'>");
    assert.equal(modalOpened.stealth, false);

    await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await new Promise((r) => setTimeout(r, 60));
    const afterFirstEsc = await cdp.evalJs(`({
      dlgOpen: document.getElementById('prePrintModal').open,
      stealth: document.getElementById('stealthTerminalOverlay').classList.contains('active')
    })`);
    assert.equal(afterFirstEsc.dlgOpen, false, "Primer Esc debe cerrar el <dialog>");
    assert.equal(afterFirstEsc.stealth, false, "Primer Esc no debe activar Stealth sobre <dialog>");

    await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    await new Promise((r) => setTimeout(r, 60));
    const afterSecondEsc = await cdp.evalJs(`document.getElementById('stealthTerminalOverlay').classList.contains('active')`);
    assert.equal(afterSecondEsc, true, "Segundo Esc debe activar Stealth");
    await cdp.evalJs(`document.getElementById('btnExitStealthOverlay').click()`);

    // Probar botón Minuta 15 min
    await cdp.evalJs(`document.getElementById('btnCopyMinuta').click()`);
    await new Promise((r) => setTimeout(r, 80));
    const minutaStatus = await cdp.evalJs(`document.getElementById('minutaCopyStatus').textContent`);
    assert.ok(minutaStatus.length > 0, "Clic en #btnCopyMinuta debe informar estado");

    // Verificar D-28: pagehide limpia RAM pero preserva localStorage anónimo; Shift+Esc sí borra localStorage
    await cdp.evalJs(`document.getElementById('btnOpenFeedback').click(); document.getElementById('btnSubmitFeedback').click();`);
    const beforeHide = await cdp.evalJs(`localStorage.getItem('beynora_anonymous_telemetry_v1')`);
    assert.ok(beforeHide && beforeHide.length > 2, "Telemetría local debe haberse guardado antes de pagehide");
    await cdp.evalJs(`window.dispatchEvent(new Event('pagehide'))`);
    const afterHide = await cdp.evalJs(`({
      promovente: document.getElementById('inputPromovente').value,
      tel: localStorage.getItem('beynora_anonymous_telemetry_v1')
    })`);
    assert.equal(afterHide.promovente, "", "pagehide debe limpiar RAM");
    assert.ok(afterHide.tel && afterHide.tel.length > 2, "pagehide NO debe borrar localStorage anónimo");
    await cdp.evalJs(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', shiftKey: true }))`);
    assert.equal(await cdp.evalJs(`localStorage.getItem('beynora_anonymous_telemetry_v1')`), null, "Shift+Esc sí debe purgar localStorage");

    // Emular UA WhatsApp in-app y recargar para verificar #webviewBanner visible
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
    cleanup();
    server.closeAllConnections?.();
    server.close();
  }
});

test("E2E Modo Offline file://: Calcula SHA-256 real sin crypto.subtle (sha256Pure fallback)", async () => {
  assert.ok(fs.existsSync(EDGE_PATH));
  const fileUrl = pathToFileURL(DIST_INDEX).href;
  const { cdp, cleanup } = await launchEdgeCdp(fileUrl);
  try {
    let sha = "";
    for (let i = 0; i < 20; i++) {
      sha = await cdp.evalJs(`document.getElementById('sheetSha256')?.textContent || ''`);
      if (sha && !/^0+$/.test(sha)) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.match(sha, /^[0-9a-f]{64}$/);
    assert.notEqual(sha, "0".repeat(64), "En file:// debe calcular SHA-256 real");
  } finally {
    cleanup();
  }
});
