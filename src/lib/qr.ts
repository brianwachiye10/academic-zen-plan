/**
 * Minimal QR Code generator (byte mode, error correction level L, versions 1-5).
 *
 * Self-contained so the docket PDF can carry a real, scannable QR code without
 * adding a dependency. Capacity: 17 / 32 / 53 / 78 / 106 bytes for v1..v5.
 * Output is a square boolean matrix (true = dark module), without the quiet zone.
 */

// Level L, single Reed-Solomon block for v1..v5: [total data codewords, EC codewords per block].
const VERSIONS: Array<{ data: number; ec: number }> = [
  { data: 19, ec: 7 },
  { data: 34, ec: 10 },
  { data: 55, ec: 15 },
  { data: 80, ec: 20 },
  { data: 108, ec: 26 },
];

// Alignment pattern centre (version >= 2 has one, bottom-right).
const ALIGNMENT_CENTER = [0, 18, 22, 26, 30];

// ---- GF(256) arithmetic, primitive polynomial 0x11D --------------------------
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();

const gfMul = (a: number, b: number): number => (a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]]);

function reedSolomon(data: number[], ecLen: number): number[] {
  // Generator polynomial of degree ecLen.
  let gen = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(gen.length + 1).fill(0);
    for (let j = 0; j < gen.length; j++) {
      next[j] ^= gen[j];
      next[j + 1] ^= gfMul(gen[j], EXP[i]);
    }
    gen = next;
  }
  const result = new Array(ecLen).fill(0);
  for (const byte of data) {
    const factor = byte ^ result[0];
    result.shift();
    result.push(0);
    for (let i = 0; i < ecLen; i++) result[i] ^= gfMul(gen[i + 1], factor);
  }
  return result;
}

const utf8 = (text: string): number[] => Array.from(new TextEncoder().encode(text));

function buildCodewords(bytes: number[], version: number): number[] {
  const { data: capacity, ec } = VERSIONS[version - 1];
  const bits: number[] = [];
  const push = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  push(0b0100, 4); // byte mode
  push(bytes.length, 8); // character count (8 bits for versions 1-9)
  bytes.forEach(b => push(b, 8));
  push(0, Math.min(4, capacity * 8 - bits.length)); // terminator
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    codewords.push(bits.slice(i, i + 8).reduce((acc, bit) => (acc << 1) | bit, 0));
  }
  for (let pad = 0; codewords.length < capacity; pad++) codewords.push(pad % 2 === 0 ? 0xec : 0x11);

  return [...codewords, ...reedSolomon(codewords, ec)];
}

// ---- Matrix construction --------------------------------------------------------

const MASKS: Array<(r: number, c: number) => boolean> = [
  (r, c) => (r + c) % 2 === 0,
  r => r % 2 === 0,
  (_r, c) => c % 3 === 0,
  (r, c) => (r + c) % 3 === 0,
  (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
];

// Format information: ECC level L (01) + mask pattern, BCH(15,5) protected, XOR 0x5412.
function formatBits(mask: number): number {
  const data = (0b01 << 3) | mask;
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
  return ((data << 10) | rem) ^ 0x5412;
}

interface Grid {
  size: number;
  modules: boolean[][];
  reserved: boolean[][];
}

function createGrid(version: number): Grid {
  const size = 17 + 4 * version;
  const modules = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const reserved = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    modules[r][c] = dark;
    reserved[r][c] = true;
  };

  // Finder patterns with separators.
  const finder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const onRing = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 && (dr === 0 || dr === 6 || dc === 0 || dc === 6);
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        set(top + dr, left + dc, onRing || inCore);
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  // Timing patterns.
  for (let i = 8; i < size - 8; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  // Alignment pattern (v2+).
  if (version >= 2) {
    const center = ALIGNMENT_CENTER[version - 1];
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        set(center + dr, center + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
      }
    }
  }

  // Reserve format areas (filled later) and the fixed dark module.
  for (let i = 0; i < 9; i++) {
    reserved[8][i] = true;
    reserved[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true;
    reserved[size - 1 - i][8] = true;
  }
  set(size - 8, 8, true);

  return { size, modules, reserved };
}

function placeData(grid: Grid, codewords: number[]): void {
  const { size, modules, reserved } = grid;
  const bits: number[] = [];
  codewords.forEach(cw => {
    for (let i = 7; i >= 0; i--) bits.push((cw >>> i) & 1);
  });

  let bitIndex = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5; // skip the vertical timing column
    for (let step = 0; step < size; step++) {
      const row = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const col = right - dc;
        if (reserved[row][col]) continue;
        modules[row][col] = bitIndex < bits.length ? bits[bitIndex] === 1 : false;
        bitIndex++;
      }
    }
    upward = !upward;
  }
}

function applyMask(grid: Grid, mask: number): boolean[][] {
  const { size, modules, reserved } = grid;
  const out = modules.map(row => row.slice());
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!reserved[r][c] && MASKS[mask](r, c)) out[r][c] = !out[r][c];
    }
  }

  const bits = formatBits(mask);
  const bit = (i: number) => ((bits >>> i) & 1) === 1;
  // Copy around the top-left finder.
  for (let i = 0; i <= 5; i++) out[i][8] = bit(i);
  out[7][8] = bit(6);
  out[8][8] = bit(7);
  out[8][7] = bit(8);
  for (let i = 9; i < 15; i++) out[8][14 - i] = bit(i);
  // Second copy split between the other two finders.
  for (let i = 0; i < 8; i++) out[8][size - 1 - i] = bit(i);
  for (let i = 8; i < 15; i++) out[size - 15 + i][8] = bit(i);
  out[size - 8][8] = true; // dark module
  return out;
}

function penalty(m: boolean[][]): number {
  const n = m.length;
  let score = 0;

  // Rule 1: runs of 5+ same-colour modules in rows and columns.
  for (let pass = 0; pass < 2; pass++) {
    for (let a = 0; a < n; a++) {
      let run = 1;
      for (let b = 1; b < n; b++) {
        const cur = pass === 0 ? m[a][b] : m[b][a];
        const prev = pass === 0 ? m[a][b - 1] : m[b - 1][a];
        if (cur === prev) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else {
          run = 1;
        }
      }
    }
  }

  // Rule 2: 2x2 blocks.
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      if (m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) score += 3;
    }
  }

  // Rule 3: finder-like 1:1:3:1:1 patterns.
  const pattern = [true, false, true, true, true, false, true, false, false, false, false];
  const reversed = [...pattern].reverse();
  const matches = (get: (i: number) => boolean, p: boolean[]) => p.every((v, i) => get(i) === v);
  for (let a = 0; a < n; a++) {
    for (let b = 0; b <= n - 11; b++) {
      if (matches(i => m[a][b + i], pattern) || matches(i => m[a][b + i], reversed)) score += 40;
      if (matches(i => m[b + i][a], pattern) || matches(i => m[b + i][a], reversed)) score += 40;
    }
  }

  // Rule 4: dark/light balance.
  const dark = m.reduce((sum, row) => sum + row.filter(Boolean).length, 0);
  score += Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
  return score;
}

/** Encodes text (UTF-8) as a QR matrix. Throws if it doesn't fit in version 5-L (106 bytes). */
export function generateQrMatrix(text: string): boolean[][] {
  const bytes = utf8(text);
  const version = VERSIONS.findIndex(v => bytes.length <= v.data - 2) + 1; // 4 mode + 8 count bits + terminator ~ 2 bytes overhead
  if (version === 0) throw new Error(`QR payload too long (${bytes.length} bytes)`);

  const grid = createGrid(version);
  placeData(grid, buildCodewords(bytes, version));

  let best: boolean[][] | null = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const candidate = applyMask(grid, mask);
    const score = penalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best as boolean[][];
}
