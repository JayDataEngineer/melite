#!/usr/bin/env node
// concrete-terms-ratchet.mjs — THE BANNED ORIGIN LABEL'S RATCHET.
//
// The DSH rule (references/deepseek-harness/.agents/notes/implemented/
// process/2026-08-26-ban-ambiguous-origin-label.md, quoted into this
// repo's AGENTS.md as "Ban prove + nance"): maintained tracked paths
// and text must not carry that token in any case variant — source,
// tests, docs, scripts, identifiers, fields, exported types and
// filenames — because one label had accumulated unrelated meanings (a
// source of record, an artifact's trace, a restored carve's record, an
// archived tile) and no reader could tell the recorded fact from the
// label. Each use is replaced by its EXACT local concept; one umbrella
// word (origin, source) is the same ambiguity under a new name.
//
// The estate carried 141 tracked files / 278 lines of it when this
// gate was seated (2026-11-28; ROADMAP drift ⑥), so the gate is a
// RATCHET — the estate's own precedent (scripts/walls-tsc-ratchet.mjs,
// scripts/coverage-baseline.ts: owned debt priced per file, never a
// number nobody may lower):
//
//   NEW CARRIER        → red. A tracked file the baseline does not
//                        price carries zero uses or the push does not
//                        land.
//   GROWTH             → red. A priced file carries no use above its
//                        row.
//   STALE ROW          → red. A row whose file now carries FEWER uses
//                        is lowered before the push lands
//                        (`node scripts/concrete-terms-ratchet.mjs
//                        --write-baseline`): the baseline only shrinks.
//
// THE LEDGER IS EMPTY (the drain closed the day the gate was seated):
// the gate is FLAT — every tracked file outside the roster carries
// zero uses, so any carrier anywhere is NEW. The comparator stays the
// shared one (a priced row is debt the wall reds on sight; the drain
// never re-opens). The wall pins the empty ledger
// (tests/walls/ts/suites/concrete-terms-ratchet.spec.ts ARM 5).
//
// The scan is DSH's (scripts/verify-concrete-terms.ts): every tracked
// path and every text line, NFKC-normalized, case-insensitive; a PATH
// carrying the token is one use of its own. THE ROSTER — exclusions
// are argued one by one and the wall pins the exact list: the
// census-derived boot fixture (an upstream node author's tooltip,
// re-harvested by command — a hand edit reds the fixture wall), the
// vendor/ tree (another procedure's text — DSH excludes it too), the
// vendored viser-timeline src + lib twin (its own sync procedure owns
// its text), and this gate's own ledger (a row's key is a path, so a
// priced carrier's row would carry the token in turn). The scanner
// takes its roster and reader as parameters so the wall fires it on a
// fixture tree without touching the index; the live run is `git
// ls-files`.
//
//   node scripts/concrete-terms-ratchet.mjs                   judge (exit 1 red)
//   node scripts/concrete-terms-ratchet.mjs --write-baseline   lower the rows

import { existsSync, lstatSync, readFileSync, readlinkSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { judgeCounts, readBaselineRows, renderBaseline } from "./baseline-rows.mjs";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const BASELINE = join(ROOT, "scripts/concrete-terms-baseline.json");
/** Assembled, never spelled: this file is scanned like any other. */
export const BLOCKED_TERM = "prove" + "nance";
/** Repo-relative prefixes whose text another procedure owns. */
export const EXCLUDED_PREFIXES = Object.freeze([
  // a census-derived capture of the engine's own object_info: the
  // token is an upstream node author's tooltip, re-harvested by command
  // (boot-fixture-derivation ARM 1 reds a hand edit)
  "tests/walls/fixtures/object_info.boot.json",
  "vendor/",
  "packages/web-kit/timeline/src/timeline/viser-timeline/",
  "packages/web-kit/timeline/lib/timeline/viser-timeline/",
  "scripts/concrete-terms-baseline.json",
]);

/** @param {string} file @returns {boolean} */
export function isExcluded(file) {
  return EXCLUDED_PREFIXES.some((prefix) => file.startsWith(prefix));
}

/** @param {string} value @returns {boolean} */
export function containsBlockedTerm(value) {
  return value.normalize("NFKC").toLowerCase().includes(BLOCKED_TERM);
}

/**
 * The uses of the blocked term in one tracked file: one for a path
 * that carries it, one per line that carries it.
 * @param {string} file repository-relative path
 * @param {string | null} source text, a symlink's target, or null for a binary / absent file
 * @returns {{file: string, pathHits: number, lines: number[]}}
 */
export function findViolations(file, source) {
  if (isExcluded(file)) return { file, pathHits: 0, lines: [] };
  const pathHits = containsBlockedTerm(file) ? 1 : 0;
  const lines = [];
  if (source !== null) {
    for (const [index, line] of source.split(/\r?\n/u).entries()) {
      if (containsBlockedTerm(line)) lines.push(index + 1);
    }
  }
  return { file, pathHits, lines };
}

/**
 * Read one tracked file without following a symlink to its target.
 * A binary (a NUL byte in its first 8 KiB) carries no maintained text.
 * @param {string} repoRoot
 * @param {string} file repository-relative path
 * @returns {string | null}
 */
export function readTrackedSource(repoRoot, file) {
  const path = join(repoRoot, file);
  const stat = lstatSync(path, { throwIfNoEntry: false });
  if (stat === undefined) return null;
  if (stat.isSymbolicLink()) return readlinkSync(path);
  if (!stat.isFile()) return null;
  const buf = readFileSync(path);
  if (buf.subarray(0, 8192).includes(0)) return null;
  return buf.toString("utf8");
}

/**
 * Scan a roster into per-file use counts (zero for a clean file).
 * @param {string} repoRoot
 * @param {string[]} files repository-relative paths
 * @param {(repoRoot: string, file: string) => string | null} [readSource]
 * @returns {Record<string, number>}
 */
export function scanFiles(repoRoot, files, readSource = readTrackedSource) {
  const counts = {};
  for (const file of files) {
    const v = findViolations(file, readSource(repoRoot, file));
    counts[file] = v.pathHits + v.lines.length;
  }
  return counts;
}

/**
 * The live roster: every tracked path, repo-relative with `/`
 * separators, guarded against a discovery that omitted the estate.
 * @param {string} repoRoot
 * @returns {string[]}
 */
export function trackedFiles(repoRoot) {
  const files = execFileSync("git", ["ls-files", "-z"], { cwd: repoRoot, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
    .split("\0")
    .filter((file) => file !== "");
  if (!files.includes("AGENTS.md") || !files.some((f) => f.startsWith("packages/")) || !files.some((f) => f.startsWith("tests/"))) {
    throw new Error("concrete-terms-ratchet: tracked-file discovery omitted a required repository area");
  }
  return files;
}

/** @returns {Record<string, number>} */
export function readBaseline() {
  return readBaselineRows(BASELINE, ROOT, "concrete-terms");
}

/**
 * One judged run — the CLI and the wall's live arm share it.
 * @returns {Promise<{verdict: ReturnType<typeof judgeCounts>, lines: string[], counts: Record<string, number>}>}
 */
export async function judgeEstate() {
  const counts = scanFiles(ROOT, trackedFiles(ROOT));
  const verdict = judgeCounts(counts, readBaseline());
  const lines = [];
  for (const [file, count] of verdict.fresh) lines.push(`  NEW ${file}: ${count} use(s), no baseline row — a new file carries none`);
  for (const [file, row, count] of verdict.grew) lines.push(`  GREW ${file}: ${count} uses, row ${row}`);
  for (const [file, row, count] of verdict.stale) lines.push(`  STALE ${file}: ${count} uses, row ${row} — lower the row: node scripts/concrete-terms-ratchet.mjs --write-baseline`);
  return { verdict, lines, counts };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--write-baseline")) {
    const counts = scanFiles(ROOT, trackedFiles(ROOT));
    const seated = Object.keys(counts).filter((f) => counts[f] > 0);
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    // THE FIRST SEATING is the one write with no tracked rows to judge
    // against: the whole measured census lands, reviewed in the diff.
    if (!existsSync(BASELINE)) {
      writeFileSync(BASELINE, renderBaseline(counts));
      console.log(`concrete-terms-baseline: seated, ${seated.length} rows, ${total} uses priced`);
    } else {
      const before = readBaseline();
      // every later write only lowers: a row above the tracked one is
      // growth the judge must red, never a regen's to launder
      const grown = Object.entries(counts).filter(([f, c]) => c > (before[f] ?? 0));
      if (grown.length > 0) {
        for (const [f, c] of grown) console.error(`  GREW ${f}: ${c} uses, tracked row ${before[f] ?? "none"} — a regen does not seat growth`);
        process.exit(1);
      }
      writeFileSync(BASELINE, renderBaseline(counts));
      console.log(`concrete-terms-baseline: lowered, ${seated.length} rows, ${total} uses priced`);
    }
  } else {
    const { verdict, lines, counts } = await judgeEstate();
    if (verdict.ok) console.log(`concrete terms: ${Object.values(counts).reduce((a, b) => a + b, 0)} uses, every file at or under its row`);
    else for (const l of lines) console.log(l);
    process.exit(verdict.ok ? 0 : 1);
  }
}
