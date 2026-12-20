// Fastest Bulk IBAN Checksum Validator (Node 22, standard library only).
//
// Reads the single /input/<id>.in file and writes /output/<id>.out with one
// answer line per input line: "CC VALID" or "CC INVALID", where CC is the
// first two characters after removing spaces and upper-casing (when both are
// ASCII letters), otherwise "XX". A line is a valid IBAN iff, after removing
// every U+0020 space and upper-casing, it is 15-34 characters, matches
// /^[A-Z]{2}\d{2}[A-Z0-9]+$/, and the mod-97 checksum (first four characters
// moved to the end, letters expanded A=10..Z=35) equals 1. No country list.
//
// The whole input is scanned as raw bytes in one pass. Every byte >= 128
// belongs to a non-ASCII UTF-8 character, which can never be one of the two
// leading letters and never matches the pattern, so byte-level scanning is
// exact: such a byte simply makes its line invalid (and forces XX when it is
// among the first two non-space characters). Line boundaries are LF bytes,
// which never occur inside a multibyte UTF-8 sequence.
//
// The checksum is accumulated incrementally without storing the line. The
// rearranged form is the suffix (characters from position 4 on) followed by
// the first four characters, so while scanning left to right we keep the
// running mod-97 of the suffix and the expanded digit value of the first
// four characters; at end of line they combine as
// (suffixMod * 10^firstDigits + firstValue) mod 97.
//
// Local testing override: `node main.ts <input> <output>`; with no arguments
// the grader paths under /input and /output are discovered.

import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

// Byte -> expanded value: digits 0-9, letters (either case) 10-35, else -1.
const VAL = new Int8Array(256).fill(-1);
for (let d = 0; d <= 9; d++) VAL[48 + d] = d;
for (let l = 0; l < 26; l++) {
  VAL[65 + l] = 10 + l;
  VAL[97 + l] = 10 + l;
}
// Powers of 10 mod 97, enough for the first four characters (<= 8 digits).
const POW10 = [1, 10, 3, 30, 9, 90, 27, 76, 81];

let inPath = process.argv[2];
let outPath = process.argv[3];
if (!inPath) {
  const name = readdirSync('/input').find((f) => f.endsWith('.in'));
  inPath = '/input/' + name;
  outPath = '/output/' + name.slice(0, -3) + '.out';
  mkdirSync('/output', { recursive: true });
}

const buf = readFileSync(inPath);
const len = buf.length;

// Output buffer, grown on demand. An answer line is at most 11 bytes
// ("XX INVALID\n"); typical input lines are far longer than that, so the
// input length is a comfortable starting capacity.
let out = Buffer.allocUnsafe(Math.max(1024, len));
let o = 0;

let n = 0;        // non-space characters seen on this line
let bad = false;  // pattern violated somewhere on this line
let c0 = 88;      // 'X'
let c1 = 88;      // 'X'
let firstVal = 0; // expanded digit value of the first four characters
let firstDig = 0; // how many decimal digits that expansion has
let sufMod = 0;   // running mod-97 of the suffix (position >= 4)

function finishLine() {
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 1024);
    out.copy(bigger, 0, 0, o);
    out = bigger;
  }
  const valid =
    !bad && n >= 15 && n <= 34 &&
    (sufMod * POW10[firstDig] + firstVal) % 97 === 1;
  // CC needs two leading letters; a lone leading letter is still XX.
  out[o++] = n >= 2 ? c0 : 88;
  out[o++] = n >= 2 ? c1 : 88;
  out[o++] = 32; // space
  if (valid) {
    out[o++] = 86; out[o++] = 65; out[o++] = 76; out[o++] = 73; out[o++] = 68;
  } else {
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
    out[o++] = 76; out[o++] = 73; out[o++] = 68;
  }
  out[o++] = 10; // LF
  n = 0;
  bad = false;
  c0 = 88;
  c1 = 88;
  firstVal = 0;
  firstDig = 0;
  sufMod = 0;
}

for (let i = 0; i < len; i++) {
  const b = buf[i];
  if (b === 10) { // LF: end of line
    finishLine();
    continue;
  }
  if (b === 32) continue; // spaces are removed
  const v = VAL[b];
  if (n < 2) {
    // The two leading characters must be ASCII letters to form CC.
    if (v >= 10 && !bad) {
      const up = b >= 97 ? b - 32 : b;
      if (n === 0) c0 = up; else c1 = up;
    } else {
      bad = true;
      c0 = 88;
      c1 = 88;
    }
  } else if (n < 4) {
    if (v < 0 || v >= 10) bad = true; // check digits must be digits
  } else if (v < 0) {
    bad = true;
  }
  if (v >= 0) {
    const dig = v >= 10 ? 2 : 1;
    if (n < 4) {
      firstVal = firstVal * (dig === 2 ? 100 : 10) + v;
      firstDig += dig;
    } else {
      sufMod = (sufMod * (dig === 2 ? 100 : 10) + v) % 97;
    }
  }
  n++;
}
// Every graded line ends with LF; if a final line lacks one, it still counts.
if (len > 0 && buf[len - 1] !== 10) finishLine();

writeFileSync(outPath, out.subarray(0, o));
