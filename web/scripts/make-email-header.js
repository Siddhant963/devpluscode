/**
 * Generates public/email/header.gif: the animated "typing code" banner used in the confirmation email.
 * Email clients ignore CSS animation, so the motion has to be a GIF. No dependencies (own pixel font + LZW).
 * Run: node scripts/make-email-header.js
 */
const fs = require("node:fs");
const path = require("node:path");

const W = 1200, H = 260; // shown at 600x130 (sharp on high-DPI screens)
// index: 0 bg, 1 teal, 2 cyan, 3 violet, 4 white, 5 muted, 6 grid, 7 unused
const PALETTE = ["0b1220", "2dd4bf", "22d3ee", "8b5cf6", "f1f5f9", "9aa8bd", "141f36", "000000"];

// 5x7 glyphs, one string per row.
const F = {
  "<": "00010 00100 01000 10000 01000 00100 00010", ">": "01000 00100 00010 00001 00010 00100 01000",
  "/": "00001 00010 00010 00100 01000 01000 10000", "+": "00000 00100 00100 11111 00100 00100 00000",
  ".": "00000 00000 00000 00000 00000 01100 01100", " ": "00000 00000 00000 00000 00000 00000 00000",
  A: "01110 10001 10001 11111 10001 10001 10001", B: "11110 10001 10001 11110 10001 10001 11110",
  C: "01110 10001 10000 10000 10000 10001 01110", D: "11110 10001 10001 10001 10001 10001 11110",
  E: "11111 10000 10000 11110 10000 10000 11111", G: "01110 10001 10000 10111 10001 10001 01111",
  I: "11111 00100 00100 00100 00100 00100 11111", L: "10000 10000 10000 10000 10000 10000 11111",
  M: "10001 11011 10101 10101 10001 10001 10001", N: "10001 11001 11001 10101 10011 10011 10001",
  O: "01110 10001 10001 10001 10001 10001 01110", R: "11110 10001 10001 11110 10100 10010 10001",
  T: "11111 00100 00100 00100 00100 00100 00100", U: "10001 10001 10001 10001 10001 10001 01110",
  V: "10001 10001 10001 10001 10001 01010 00100", W: "10001 10001 10001 10101 10101 11011 10001",
};

const TITLE = "<DEV+CODE/>";
const TAG = "LEARN. BUILD. AUTOMATE. GROW.";
const colorOfTitle = (i) => (i === 0 || i >= TITLE.length - 2 ? 3 : TITLE[i] === "+" ? 1 : 4);

function rect(px, x, y, w, h, c) {
  for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) px.fill(c, j * W + Math.max(0, x), j * W + Math.min(W, x + w));
}
function text(px, str, x, y, s, color) {
  [...str].forEach((ch, i) => {
    F[ch].split(" ").forEach((row, r) => [...row].forEach((bit, c) => {
      if (bit === "1") rect(px, x + i * 6 * s + c * s, y + r * s, s - 1, s - 1, color(i));
    }));
  });
}
function frame(typed, tagTyped, cursor) {
  const px = new Uint8Array(W * H);
  for (let x = 0; x < W; x += 40) rect(px, x, 0, 1, H, 6);
  for (let y = 0; y < H; y += 40) rect(px, 0, y, W, 1, 6);
  const s = 13, titleX = Math.round((W - (TITLE.length * 6 - 1) * s) / 2), titleY = 55;
  text(px, TITLE.slice(0, typed), titleX, titleY, s, colorOfTitle);
  const t = 5, tagX = Math.round((W - (TAG.length * 6 - 1) * t) / 2), tagY = 185;
  text(px, TAG.slice(0, tagTyped), tagX, tagY, t, () => 2);
  if (cursor) {
    if (tagTyped) rect(px, tagX + tagTyped * 6 * t, tagY, 4 * t, 7 * t, 1);
    else rect(px, titleX + typed * 6 * s, titleY, 4 * s, 7 * s, 1);
  }
  const third = W / 3;
  [1, 2, 3].forEach((c, i) => rect(px, i * third, H - 8, third, 8, c));
  return px;
}

/** GIF variable-width LZW (min code size 3 for the 8-colour palette). */
function lzw(px) {
  const MIN = 3, CLEAR = 1 << MIN, END = CLEAR + 1, out = [];
  let size = MIN + 1, next = END + 1, dict = new Map(), buf = 0, bits = 0;
  const emit = (code) => { buf |= code << bits; bits += size; while (bits >= 8) { out.push(buf & 255); buf >>>= 8; bits -= 8; } };
  emit(CLEAR);
  let cur = px[0];
  for (let i = 1; i < px.length; i++) {
    const key = cur * 8 + px[i], found = dict.get(key);
    if (found !== undefined) { cur = found; continue; }
    emit(cur);
    if (next < 4096) {
      dict.set(key, next++);
      if (next > 1 << size && size < 12) size++;
    } else { emit(CLEAR); dict = new Map(); size = MIN + 1; next = END + 1; }
    cur = px[i];
  }
  emit(cur); emit(END);
  if (bits) out.push(buf & 255);
  const blocks = [MIN];
  for (let i = 0; i < out.length; i += 255) { const b = out.slice(i, i + 255); blocks.push(b.length, ...b); }
  blocks.push(0);
  return Buffer.from(blocks);
}

const u16 = (n) => [n & 255, n >> 8];
const frames = [];
const add = (delay, ...a) => frames.push({ delay, px: frame(...a) });
// First frame is the finished banner: clients that do not animate (desktop Outlook) show only this one.
add(220, TITLE.length, TAG.length, true);
for (let i = 0; i <= TITLE.length; i++) add(11, i, 0, true);
for (let i = 2; i <= TAG.length; i += 2) add(7, TITLE.length, Math.min(i, TAG.length), true);
for (let i = 0; i < 3; i++) { add(40, TITLE.length, TAG.length, false); add(40, TITLE.length, TAG.length, true); }

const parts = [Buffer.from("GIF89a"), Buffer.from([...u16(W), ...u16(H), 0xf2, 0, 0]),
  Buffer.from(PALETTE.flatMap((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)))),
  Buffer.from([0x21, 0xff, 11]), Buffer.from("NETSCAPE2.0"), Buffer.from([3, 1, 0, 0, 0])];
for (const f of frames) {
  parts.push(Buffer.from([0x21, 0xf9, 4, 4, ...u16(f.delay), 0, 0, 0x2c, 0, 0, 0, 0, ...u16(W), ...u16(H), 0]), lzw(f.px));
}
parts.push(Buffer.from([0x3b]));
const file = path.join(__dirname, "..", "public", "email", "header.gif");
fs.mkdirSync(path.dirname(file), { recursive: true });
const gif = Buffer.concat(parts);
fs.writeFileSync(file, gif);
console.log(`${file}: ${frames.length} frames, ${Math.round(gif.length / 1024)} KB`);
