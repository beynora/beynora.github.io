// tests/helpers/edge_cdp.js
// Utilidades CDP headless sobre Microsoft Edge para compuerta E2E de Beynora v0.9

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import http from "node:http";
import net from "node:net";
import crypto from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..", "..");
const DIST_HEADERS = path.join(ROOT, "dist", "_headers");
export const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

export function parseDistHeaders() {
  const raw = fs.readFileSync(DIST_HEADERS, "utf-8");
  const headers = { "Content-Type": "text/html; charset=utf-8" };
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed === "/*") continue;
    const idx = trimmed.indexOf(":");
    if (idx > 0) headers[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
  }
  return headers;
}

export function startStaticServer(html, headers) {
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
      if (opcode === 0x8) { this.socket.end(); return; }
      if (opcode === 0x9) { this._sendRawFrame(0xA, payload); continue; }
      if (opcode === 0x1 || opcode === 0x0) {
        if (opcode === 0x1) this.fragChunks = [payload];
        else this.fragChunks.push(payload);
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

export async function launchEdgeCdp(targetUrl) {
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
  const cleanup = async () => {
    if (cdp) {
      await Promise.race([
        cdp.send("Browser.close").catch(() => {}),
        new Promise((r) => setTimeout(r, 1500))
      ]);
      cdp.close();
    }
    try { proc.kill("SIGKILL"); } catch {}
    killEdgeTree(proc.pid);
    try { proc.unref(); } catch {}
    try { fs.rmSync(userDir, { recursive: true, force: true }); } catch {}
  };

  try {
    const portFile = path.join(userDir, "DevToolsActivePort");
    let port = 0;
    for (let i = 0; i < 100; i++) {
      if (fs.existsSync(portFile)) {
        try {
          const lines = fs.readFileSync(portFile, "utf-8").trim().split(/\r?\n/);
          const parsed = Number((lines[0] || "").trim());
          if (parsed > 0) { port = parsed; break; }
        } catch {}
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
      if (page) { pageWsUrl = page.webSocketDebuggerUrl; break; }
      await new Promise((r) => setTimeout(r, 100));
    }
    assert.ok(pageWsUrl, "No se encontró target page en Edge CDP");

    cdp = new MiniCdpClient(pageWsUrl);
    await cdp.connect();
    await cdp.send("Runtime.enable");
    await cdp.send("Log.enable");
    return { cdp, cleanup };
  } catch (err) {
    await cleanup();
    throw err;
  }
}
