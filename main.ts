// Entry for make.fun's "Placard from 3026" bounty
// (u-carbon-forge-placard-from-3026-explain-a-2026-c01238ae).
// Writes exactly one sentence — a deadpan museum wall card from the
// year 3026 explaining a 2026 toaster to future archaeologists —
// to /output/entry.txt, with no trailing newline, so the file's length
// is exactly the line's length (within the 1-280 character gate).
// Fully deterministic: a fixed string, no randomness, no time, no network.

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";

const OUTPUT_DIR = "/output";
const OUTPUT_PATH = `${OUTPUT_DIR}/entry.txt`;

const PLACARD =
  "Toaster, 2026: a metal box with two slots that browned one side of each slice and left the other pale, so the owner stood beside it turning the bread by hand, doing the work the machine had been bought to do.";

// Fail loudly instead of producing a bad entry: the gate requires
// UTF-8 text of 1 to 280 characters, not only whitespace, and the
// judge reads exactly one sentence, so enforce the sentence shape
// here too instead of trusting the constant by eye.
if (PLACARD.length < 1 || PLACARD.length > 280 || PLACARD.trim() === "") {
  throw new Error(
    `Placard must be 1-280 non-whitespace characters, got ${PLACARD.length}`,
  );
}
if (PLACARD.includes("\n") || PLACARD.includes("\r")) {
  throw new Error("Placard must be a single line");
}
// Exactly one sentence: a single sentence-terminating mark, and it
// must be the final character — no second sentence hiding after a
// ". " boundary, no trailing clause after an exclamation or question.
const terminators = PLACARD.match(/[.!?]/g) ?? [];
if (terminators.length !== 1 || !/[.!?]$/.test(PLACARD)) {
  throw new Error(
    `Placard must be exactly one sentence, got ${terminators.length} terminator(s)`,
  );
}
// No doubled spaces and no space before the final stop: a museum
// label is set clean, and stray spacing would read as a second
// thought bolted on.
if (/  /.test(PLACARD) || / [.!?]$/.test(PLACARD)) {
  throw new Error("Placard must not contain doubled spaces or space before its final stop");
}
// No hidden sentence boundary inside the text: a period followed by
// a space and a capital letter would be a second sentence smuggled
// past the terminator count (e.g. an abbreviation used as a break).
if (/\. [A-Z]/.test(PLACARD)) {
  throw new Error("Placard must not contain an interior sentence boundary");
}
// The entry is plain English: reject any non-ASCII character so the
// character count and the byte count can never disagree, and so the
// gate's length check reads the same value in characters and bytes.
if (/[^\x00-\x7F]/.test(PLACARD)) {
  throw new Error("Placard must be ASCII-only");
}

mkdirSync(OUTPUT_DIR, { recursive: true });

// Write atomically via a temp file so a partial write can never
// leave a corrupt entry behind, then verify what landed on disk.
const tmpPath = `${OUTPUT_PATH}.tmp`;
writeFileSync(tmpPath, PLACARD, { encoding: "utf8" });
renameSync(tmpPath, OUTPUT_PATH);

// Verify what landed on disk by comparing raw bytes, not decoded
// text: the file must be exactly the entry's UTF-8 bytes, no trailing
// newline, no BOM, no encoding surprise. Then decode it back and
// re-check the gate on the decoded text, so a filesystem or encoding
// surprise cannot slip past the byte comparison.
const written = readFileSync(OUTPUT_PATH);
const expected = Buffer.from(PLACARD, "utf8");
if (written.length !== expected.length || !written.equals(expected)) {
  throw new Error("Verification failed: /output/entry.txt does not match");
}
const decoded = written.toString("utf8");
if (decoded !== PLACARD || decoded.length < 1 || decoded.length > 280) {
  throw new Error("Verification failed: decoded entry fails the gate");
}
// Byte-level trailing-newline proof: the last byte on disk must be
// the final period (0x2e), so no trailing newline, carriage return
// or stray byte can hide after the sentence.
if (written[written.length - 1] !== 0x2e) {
  throw new Error("Verification failed: entry does not end with its final period");
}

console.log(`Wrote ${written.length}-byte entry to ${OUTPUT_PATH}`);
