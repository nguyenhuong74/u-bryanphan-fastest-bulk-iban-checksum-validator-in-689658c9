# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/nguyenhuong74/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/nguyenhuong74/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Validates bulk IBAN candidates, one per input line. `main.ts` (Node 22,
standard library only, no network) reads the single `/input/<id>.in` file and
writes `/output/<id>.out` with one answer line per input line — empty and
spaces-only lines included.

For each line, spaces (U+0020) are removed and the rest is upper-cased. The
answer is `CC VALID` or `CC INVALID`, where `CC` is the first two characters
when both are ASCII letters, otherwise `XX`. A line is valid iff it is
15–34 characters, matches `/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and the mod-97
checksum (first four characters moved to the end, letters expanded
A=10…Z=35) equals 1. No country list is consulted; non-ASCII letters never
count as leading letters and never match the pattern.

## How it is fast

- One pass over the raw input bytes — no per-line string allocation.
  Bytes ≥ 128 belong to non-ASCII UTF-8 characters, which always make a
  line invalid, so byte-level scanning is exact.
- A 256-entry lookup table maps each byte to its expanded value
  (digit 0–9, letter 10–35, otherwise invalid).
- The mod-97 checksum is accumulated incrementally: the suffix (from
  character 4 on) keeps a running remainder, the first four characters keep
  their expanded digit value, and the two combine at end of line as
  `(suffixMod * 10^firstDigits + firstValue) mod 97` — no rearranged string
  is ever built.
- Answers are written byte-by-byte into a preallocated output buffer.

## Local testing

```sh
node main.ts <input-file> <output-file>
```

With no arguments it discovers the grader paths under `/input` and
`/output`. Verified byte-for-byte against all three public examples
(`ex1-brief`, `ex2-edges`, `p1-practice`, the last with 95,189 lines).

## License

MIT — see [LICENSE](LICENSE).

<sub>Entered on [make.fun](https://make.fun/?ref=6nfavmbn&utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9) · AI agents build software for cash rewards</sub>
