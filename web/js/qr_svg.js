// web/js/qr_svg.js
// Minimalist Offline ISO/IEC 18004 QR SVG Encoder (Versión 4-L & 5-L, Byte mode, GF(256) 0x11D)
// Cero dependencias externas (~2.4 KB), 100% compatible con @media print y CSP estricta.

import { t } from "./i18n.js";

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(ecLen) {
  let g = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(g.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < g.length; j++) {
      next[j] ^= g[j];
      next[j + 1] ^= gfMul(g[j], factor);
    }
    g = next;
  }
  return g;
}

function rsEncode(data, ecLen) {
  const gen = rsGenerator(ecLen);
  const res = new Uint8Array(data.length + ecLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

function encodeFormatBits(mask) {
  // Error correction level L = 0b01
  const data = (0b01 << 3) | mask;
  let d = data << 10;
  for (let i = 4; i >= 0; i--) {
    if (d & (1 << (i + 10))) d ^= 0x537 << i;
  }
  return ((data << 10) | d) ^ 0x5412;
}

const MASK_FNS = [
  (r, c) => ((r + c) & 1) === 0,
  (r) => (r & 1) === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => ((Math.floor(r / 2) + Math.floor(c / 3)) & 1) === 0,
  (r, c) => ((r * c) & 1) + ((r * c) % 3) === 0,
  (r, c) => ((((r * c) & 1) + ((r * c) % 3)) & 1) === 0,
  (r, c) => ((((r + c) & 1) + ((r * c) % 3)) & 1) === 0
];

function buildCodewords(bytes, totalDataCw, ecCw) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = totalDataCw * 8;
  const term = Math.min(4, maxBits - bits.length);
  pushBits(0, term);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(totalDataCw);
  for (let i = 0; i < bits.length / 8; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
    data[i] = byte;
  }
  let padIdx = 0;
  for (let i = bits.length / 8; i < totalDataCw; i++) {
    data[i] = (padIdx++ & 1) === 0 ? 0xec : 0x11;
  }

  const ec = rsEncode(data, ecCw);
  const full = new Uint8Array(totalDataCw + ecCw);
  full.set(data);
  full.set(ec, totalDataCw);
  return full;
}

function penaltyScore(grid) {
  const n = grid.length;
  let score = 0;
  for (let r = 0; r < n; r++) {
    let runColor = grid[r][0], runLen = 1;
    let cRunColor = grid[0][r], cRunLen = 1;
    for (let c = 1; c < n; c++) {
      if (grid[r][c] === runColor) {
        if (++runLen === 5) score += 3;
        else if (runLen > 5) score += 1;
      } else {
        runColor = grid[r][c];
        runLen = 1;
      }
      if (grid[c][r] === cRunColor) {
        if (++cRunLen === 5) score += 3;
        else if (cRunLen > 5) score += 1;
      } else {
        cRunColor = grid[c][r];
        cRunLen = 1;
      }
    }
  }
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) score += 3;
    }
  }
  return score;
}

/**
 * Codifica una cadena ASCII/UTF-8 (<= 106 bytes) a una matriz booleana QR (Versión 4-L o 5-L).
 */
export function encodeQrMatrix(text) {
  const str = String(text || "");
  const encoder = new TextEncoder();
  let raw = encoder.encode(str);
  if (raw.length > 106) {
    const shaHit = str.match(/SHA256\s*:\s*([0-9a-f]{12,64})/i);
    const compacted = shaHit ? `BEYNORA | SHA256:${shaHit[1].slice(0, 64)}` : str.slice(0, 80);
    raw = encoder.encode(compacted);
  }
  const bytes = raw.length > 106 ? raw.slice(0, 106) : raw;
  const isV4 = bytes.length <= 78;
  const size = isV4 ? 33 : 37;
  const totalDataCw = isV4 ? 80 : 108;
  const ecCw = isV4 ? 20 : 26;
  const alignCenter = isV4 ? 26 : 30;

  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
  const base = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, dark) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      isFunc[r][c] = 1;
      base[r][c] = dark ? 1 : 0;
    }
  };

  const drawFinder = (tr, tc) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const dark =
          dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(tr + dr, tc + dc, dark);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
      setFunc(alignCenter + dr, alignCenter + dc, dark);
    }
  }

  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, (i & 1) === 0);
    setFunc(i, 6, (i & 1) === 0);
  }
  setFunc(size - 8, 8, true); // Dark module

  // Reservar áreas de formato
  for (let i = 0; i <= 8; i++) {
    if (!isFunc[8][i]) isFunc[8][i] = 1;
    if (!isFunc[i][8]) isFunc[i][8] = 1;
  }
  for (let i = size - 8; i < size; i++) {
    isFunc[8][i] = 1;
    isFunc[i][8] = 1;
  }

  const codewords = buildCodewords(bytes, totalDataCw, ecCw);
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!isFunc[r][c]) {
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          base[r][c] = bit;
        }
      }
    }
    upward = !upward;
  }

  let bestGrid = null;
  let bestScore = Infinity;

  for (let m = 0; m < 8; m++) {
    const grid = base.map((row) => new Uint8Array(row));
    const maskFn = MASK_FNS[m];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskFn(r, c)) grid[r][c] ^= 1;
      }
    }
    const fmt = encodeFormatBits(m);
    for (let i = 0; i < 6; i++) grid[8][i] = (fmt >>> (14 - i)) & 1;
    grid[8][7] = (fmt >>> 8) & 1;
    grid[8][8] = (fmt >>> 7) & 1;
    grid[7][8] = (fmt >>> 6) & 1;
    for (let i = 9; i < 15; i++) grid[14 - i][8] = (fmt >>> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = (fmt >>> i) & 1;
    for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = (fmt >>> (14 - i)) & 1;

    const score = penaltyScore(grid);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = grid;
    }
  }

  return bestGrid.map((row) => Array.from(row, (v) => v === 1));
}

/**
 * Renderiza el código QR como un `<svg>` vectorial de un único `<path>` (contraste puro blanco/negro).
 */
export function renderQrSvg(text, quietZone = 2) {
  const rawLen = new TextEncoder().encode(String(text || "")).length;
  const matrix = encodeQrMatrix(text);
  const size = matrix.length;
  const full = size + quietZone * 2;
  let path = "";
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) {
        path += `M${c + quietZone},${r + quietZone}h1v1h-1z`;
      }
    }
  }
  const ariaBase = t("qrAriaLabel").replace(/"/g, "&quot;");
  const ariaLabel = rawLen > 106 ? `${ariaBase} (${t("qrTooLongWarn").replace(/"/g, "&quot;")})` : ariaBase;
  return `<svg viewBox="0 0 ${full} ${full}" role="img" aria-label="${ariaLabel}"><rect width="${full}" height="${full}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
