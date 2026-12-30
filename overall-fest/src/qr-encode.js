// Zero-dependency ISO/IEC 18004 QR Code Model 2 generator (Byte mode, ECC Level M)
// Supports Versions 1–4 (up to 62 bytes UTF-8). Ideal for Reg ID tickets like "TS27|TS27-EV-1234567".

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    EXP[i + 255] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function polyMul(p, q) {
  const out = new Uint8Array(p.length + q.length - 1);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      out[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return out;
}

function rsGeneratorPoly(degree) {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    poly = polyMul(poly, new Uint8Array([1, EXP[i]]));
  }
  return poly;
}

function rsComputeEcc(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const rem = new Uint8Array(data.length + ecLen);
  rem.set(data, 0);
  for (let i = 0; i < data.length; i++) {
    const coef = rem[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        rem[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return rem.slice(data.length);
}

// Version specs for ECC Level M (single block for v1..v4)
const SPECS_M = [
  null,
  { size: 21, dataBytes: 16, ecBytes: 10, align: [] },
  { size: 25, dataBytes: 28, ecBytes: 16, align: [6, 18] },
  { size: 29, dataBytes: 44, ecBytes: 26, align: [6, 22] },
  { size: 33, dataBytes: 64, ecBytes: 36, align: [6, 26] },
];

// BCH(15,5) format bits for ECC Level M (00) + mask (0..7) already XORed with 0x5412
const FORMAT_BITS_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b,
  0x45f9, 0x40ce, 0x4f97, 0x4aa0,
];

function encodeCodewords(textBytes, spec) {
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  // Mode 0100 (Byte), 8-bit length (for v1..v9)
  pushBits(0b0100, 4);
  pushBits(textBytes.length, 8);
  for (const b of textBytes) pushBits(b, 8);

  const maxBits = spec.dataBytes * 8;
  const term = Math.min(4, maxBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(spec.dataBytes);
  for (let i = 0; i < bits.length / 8; i++) {
    let byte = 0;
    for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i * 8 + j];
    data[i] = byte;
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  for (let i = bits.length / 8; i < spec.dataBytes; i++) {
    data[i] = padBytes[pi % 2];
    pi++;
  }

  const ecc = rsComputeEcc(data, spec.ecBytes);
  const full = new Uint8Array(data.length + ecc.length);
  full.set(data, 0);
  full.set(ecc, data.length);
  return full;
}

function buildMatrix(codewords, spec) {
  const n = spec.size;
  const mat = Array.from({ length: n }, () => new Int8Array(n)); // 0 empty, 1 dark, -1 light
  const reserved = Array.from({ length: n }, () => new Uint8Array(n));

  const setFixed = (r, c, dark) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    mat[r][c] = dark ? 1 : -1;
    reserved[r][c] = 1;
  };

  const placeFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inBox &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFixed(r0 + dr, c0 + dc, dark);
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setFixed(6, i, i % 2 === 0);
    setFixed(i, 6, i % 2 === 0);
  }

  // Alignment patterns (skip corners where finders sit)
  if (spec.align.length) {
    for (const r of spec.align) {
      for (const c of spec.align) {
        if ((r === 6 && c === 6) || (r === 6 && c === n - 7) || (r === n - 7 && c === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setFixed(r + dr, c + dc, dark);
          }
        }
      }
    }
  }

  // Reserve format info + dark module
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      if (!reserved[8][i]) reserved[8][i] = 1;
      if (!reserved[i][8]) reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][n - 1 - i] = 1;
    reserved[n - 1 - i][8] = 1;
  }
  setFixed(n - 8, 8, true);

  // Place data bits in zig-zag columns
  const totalBits = codewords.length * 8;
  let bitIdx = 0;
  let upward = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < n; step++) {
      const row = upward ? n - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (reserved[row][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        mat[row][c] = bit ? 1 : -1;
      }
    }
    upward = !upward;
  }

  // Apply Mask 0 ((r + c) % 2 === 0) and choose best mask by simple run-length penalty
  const maskFns = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
  ];

  const writeFormat = (grid, maskIdx) => {
    const bits = FORMAT_BITS_M[maskIdx];
    const bit = (i) => ((bits >>> i) & 1) === 1;
    // Top-left horizontal & vertical
    for (let i = 0; i <= 5; i++) grid[8][i] = bit(i) ? 1 : -1;
    grid[8][7] = bit(6) ? 1 : -1;
    grid[8][8] = bit(7) ? 1 : -1;
    grid[7][8] = bit(8) ? 1 : -1;
    for (let i = 9; i < 15; i++) grid[14 - i][8] = bit(i) ? 1 : -1;
    // Top-right & bottom-left
    for (let i = 0; i < 8; i++) grid[8][n - 1 - i] = bit(i) ? 1 : -1;
    for (let i = 0; i < 7; i++) grid[n - 7 + i][8] = bit(8 + i) ? 1 : -1;
  };

  let bestGrid = null;
  let bestScore = Infinity;

  maskFns.forEach((fn, mIdx) => {
    const g = mat.map((row, r) =>
      row.map((val, c) => (reserved[r][c] ? val : fn(r, c) ? -val : val))
    );
    writeFormat(g, mIdx);
    let score = 0;
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (g[r][c] === g[r][c - 1]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (g[r][c] === g[r - 1][c]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
    }
    if (score < bestScore) {
      bestScore = score;
      bestGrid = g;
    }
  });

  return bestGrid.map((row) => Array.from(row, (v) => v === 1));
}

export function generateQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || 'TS27'));
  // Find smallest version fitting 4-bit mode + 8-bit length + bytes + terminator
  let version = 1;
  for (let v = 1; v <= 4; v++) {
    if (bytes.length + 2 <= SPECS_M[v].dataBytes) {
      version = v;
      break;
    }
  }
  const spec = SPECS_M[version];
  const maxBytes = spec.dataBytes - 2;
  const clipped = bytes.length > maxBytes ? bytes.slice(0, maxBytes) : bytes;
  const codewords = encodeCodewords(clipped, spec);
  return buildMatrix(codewords, spec);
}

export function drawQrOnCanvas(ctx, text, x, y, sizePx, fg = '#0d0d0d', bg = '#ffffff') {
  const matrix = generateQrMatrix(text);
  const n = matrix.length;
  const quiet = 2;
  const total = n + quiet * 2;
  const cell = sizePx / total;
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, sizePx, sizePx);
  ctx.fillStyle = fg;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (matrix[r][c]) {
        const px = Math.floor(x + (c + quiet) * cell);
        const py = Math.floor(y + (r + quiet) * cell);
        const pw = Math.ceil((c + quiet + 1) * cell) - Math.floor((c + quiet) * cell);
        const ph = Math.ceil((r + quiet + 1) * cell) - Math.floor((r + quiet) * cell);
        ctx.fillRect(px, py, pw, ph);
      }
    }
  }
}
