// baseline-rows.mjs — THE RATCHETS' SHARED LEDGER LAW.
//
// Two estate gates price owned debt per file and only ever lower it —
// scripts/walls-tsc-ratchet.mjs (the walls tier's type errors) and
// scripts/concrete-terms-ratchet.mjs (the banned origin label's uses).
// The comparator, the ledger's reader and its renderer are ONE
// implementation here, so both gates refuse the same three moves the
// same way and a third ratchet seats without a third copy:
//
//   NEW   an erring file no row prices      → red
//   GREW  a count above the row             → red
//   STALE a row above the measured count   → red, lower it before the push
//
// Rows are positive integers keyed by repo-relative path, sorted, one
// trailing newline (the file-end law); a clean file has no row.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * THE LAW. Three refusals, each reported on its own list so a red
 * names its class: `fresh` (an erring file no row prices), `grew`
 * (above the row), `stale` (below the row — lower it). Files the
 * baseline prices at zero are ordinary rows: a single finding is growth.
 * @param {Record<string, number>} actual
 * @param {Record<string, number>} baseline
 * @returns {{ok: boolean, fresh: Array<[string, number]>, grew: Array<[string, number, number]>, stale: Array<[string, number, number]>, priced: number}}
 */
export function judgeCounts(actual, baseline) {
  const fresh = [];
  const grew = [];
  const stale = [];
  for (const [file, count] of Object.entries(actual)) {
    if (count === 0) continue;
    if (!(file in baseline)) fresh.push([file, count]);
    else if (count > baseline[file]) grew.push([file, baseline[file], count]);
  }
  for (const [file, row] of Object.entries(baseline)) {
    const count = actual[file] ?? 0;
    if (count < row) stale.push([file, row, count]);
  }
  const priced = Object.keys(baseline).filter((f) => (actual[f] ?? 0) > 0).length;
  return { ok: fresh.length === 0 && grew.length === 0 && stale.length === 0, fresh, grew, stale, priced };
}

/**
 * The tracked rows, validated: every key a file that exists, every
 * value a positive integer (a zero row is a stale row).
 * @param {string} baselinePath absolute path of the ledger
 * @param {string} root repo root the rows are relative to
 * @param {string} label the gate's name, for the refusals
 * @returns {Record<string, number>}
 */
export function readBaselineRows(baselinePath, root, label) {
  if (!existsSync(baselinePath)) throw new Error(`${label}-baseline: no ledger at ${baselinePath} — seat it: node scripts/${label}-ratchet.mjs --write-baseline`);
  const raw = JSON.parse(readFileSync(baselinePath, "utf8"));
  const out = {};
  for (const [file, count] of Object.entries(raw)) {
    if (!Number.isInteger(count) || count <= 0) throw new Error(`${label}-baseline: row '${file}' carries ${count} — a row is a positive integer (a clean file has no row)`);
    if (!existsSync(join(root, file))) throw new Error(`${label}-baseline: row '${file}' names no file — a ghost row is a ratchet nobody can lower`);
    out[file] = count;
  }
  return out;
}

/**
 * The rows sorted by key, one trailing newline (the file-end law).
 * @param {Record<string, number>} counts
 * @returns {string}
 */
export function renderBaseline(counts) {
  const rows = Object.fromEntries(Object.keys(counts).filter((f) => counts[f] > 0).sort().map((f) => [f, counts[f]]));
  return JSON.stringify(rows, null, 2) + "\n";
}
