// @contract infra-concrete-terms-ratchet
//
// THE BANNED ORIGIN LABEL'S RATCHET (2026-11-28 — ROADMAP drift ⑥, audit
// F4-1 "the banned token is pervasive in maintained tracked text, and
// no lexical gate exists").
//
// The law is DSH's (references/deepseek-harness/.agents/notes/
// implemented/process/2026-08-26-ban-ambiguous-origin-label.md, quoted
// into AGENTS.md as "Ban prove + nance"): maintained tracked paths and
// text carry that token in no case variant — source, tests, docs,
// scripts, identifiers, fields, exported types, filenames — because one
// label named a source of record, an artifact's trace, a restored
// carve's record and an archived tile alike. The estate carried 141
// tracked files of it, so the gate is a per-file RATCHET (the estate's
// own precedent, scripts/walls-tsc-ratchet.mjs): a file the ledger does
// not price carries zero uses, a priced file never grows, a row gone
// cleaner is lowered before the push. Each use's replacement is its
// exact local concept; one umbrella word is the same ambiguity renamed.
//
// The seat, each arm on its own firing path:
//
//   ARM 1 — THE SCANNER, pure: case variants, NFKC variants,
//     identifiers and plurals are uses; a PATH is a use of its own;
//     the excluded prefixes, a binary and a clean file count nothing.
//   ARM 2 — THE COMPARATOR IS THE SHARED LAW: a carrier no row prices
//     and a row gone stale are refused through the one comparator both
//     ratchets ride (scripts/baseline-rows.mjs).
//   ARM 3 — THE LEDGER IS HONEST: real files, positive integers,
//     sorted, one trailing newline, and no row for this seat's own
//     files (they landed under the gate, so they carry none).
//   ARM 4 — THE GATE FIRES: a probe file with one use is refused as NEW
//     by the real scanner and comparator on a fixture tree; the same
//     tree without it judges green. THE ROSTER IS EXACT: five argued
//     exclusions and no sixth (a roster that grows without a wall edit
//     is the ban relaxing itself), each load-bearing (the excluded tree
//     really carries the token — a dead exclusion is drift), each
//     excluding nothing beyond its own path.
//   ARM 5 — THE GATE IS FLAT: the ledger is EMPTY (the drain closed
//     2026-11-28 — every tracked file carries zero uses outside the
//     roster), so a new carrier anywhere is NEW; the live run is green.
//
// Run: npx vitest run tests/walls/ts/suites/concrete-terms-ratchet.spec.ts

import { describe, it, expect } from "vitest";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { BASELINE, BLOCKED_TERM, EXCLUDED_PREFIXES, ROOT, containsBlockedTerm, findViolations, isExcluded, judgeEstate, readBaseline, readTrackedSource, scanFiles, trackedFiles } from "../../../../scripts/concrete-terms-ratchet.mjs";
import { judgeCounts, renderBaseline } from "../../../../scripts/baseline-rows.mjs";

// the token is never spelled in this file: it is scanned like any other
const T: string = BLOCKED_TERM;

const VENDORED = "packages/web-kit/timeline/src/timeline/viser-timeline/";

describe("concrete-terms-ratchet — the banned origin label only ever falls", () => {
  it("ARM 1a — THE SCANNER: every case variant is a use, reported per line", () => {
    const text: string = [
      `// the ${T} law`,
      "const clean = 1;",
      `// THE ${T.toUpperCase()} FACE`,
      `// ${T[0]!.toUpperCase()}${T.slice(1)} rides the row`,
      "",
    ].join("\n");
    expect(findViolations("a.ts", text)).toEqual({ file: "a.ts", pathHits: 0, lines: [1, 3, 4] });
  });

  it("ARM 1b — THE SCANNER: an NFKC variant (fullwidth letters) normalizes into the token", () => {
    const wide: string = String.fromCodePoint(...[...T].map((c) => c.charCodeAt(0) + 0xfee0));
    expect(wide).not.toContain(T);
    expect(containsBlockedTerm(wide)).toBe(true);
    expect(findViolations("a.ts", `// ${wide}`).lines).toEqual([1]);
  });

  it("ARM 1c — THE SCANNER: identifiers and plurals carry the token too (the law binds names, not prose only)", () => {
    expect(findViolations("a.ts", `export const render${T[0]!.toUpperCase()}${T.slice(1)}Of = 1`).lines).toEqual([1]);
    expect(findViolations("a.ts", `// the ${T}s of the row`).lines).toEqual([1]);
  });

  it("ARM 1d — THE SCANNER: a PATH carrying the token is one use of its own, binary or not", () => {
    expect(findViolations(`tests/${T}.spec.ts`, null)).toEqual({ file: `tests/${T}.spec.ts`, pathHits: 1, lines: [] });
    expect(findViolations("tests/clean.spec.ts", null)).toEqual({ file: "tests/clean.spec.ts", pathHits: 0, lines: [] });
  });

  it("ARM 1e — THE SCANNER: the excluded prefixes and a clean file count nothing; a binary carries no text; a symlink reads its target", () => {
    const dir: string = mkdtempSync(join(tmpdir(), "concrete-terms-"));
    try {
      mkdirSync(join(dir, "pkg"));
      writeFileSync(join(dir, "pkg", "clean.ts"), "export const clean = 1;\n");
      writeFileSync(join(dir, "pkg", "blob.bin"), Buffer.alloc(64, 1));
      writeFileSync(join(dir, "pkg", "blob.zero"), Buffer.concat([Buffer.from([0]), Buffer.alloc(64, 1)]));
      symlinkSync(`../elsewhere/${T}.ts`, join(dir, "pkg", "link.ts"));
      const counts = scanFiles(dir, ["pkg/clean.ts", "pkg/blob.bin", "pkg/blob.zero", "pkg/link.ts", `${VENDORED}index.ts`]);
      expect(counts["pkg/clean.ts"]).toBe(0);
      expect(counts["pkg/blob.bin"], "a binary without the token reads as text and is clean").toBe(0);
      expect(counts["pkg/blob.zero"], "a binary (NUL in its first 8 KiB) carries no maintained text").toBe(0);
      expect(counts["pkg/link.ts"], "the symlink's target carries the token").toBe(1);
      expect(counts[`${VENDORED}index.ts`], "an excluded path has no use at all").toBe(0);
      expect(isExcluded(`${VENDORED}index.ts`)).toBe(true);
      // each exclusion excludes exactly its own path
      expect(isExcluded("tests/walls/fixtures/object_info.boot.json"), "the census-derived fixture").toBe(true);
      expect(isExcluded("tests/walls/fixtures/shipped-graph-seed.flow.json"), "a sibling fixture is NOT excluded").toBe(false);
      expect(isExcluded("vendor/cordis_plugins/README.md"), "the vendored plugins' tree").toBe(true);
      expect(isExcluded("vendorx/README.md"), "a prefix is a path, not a string start").toBe(false);
      expect(isExcluded("packages/engines/x/src/a.ts")).toBe(false);
      expect(readTrackedSource(dir, "pkg/absent.ts")).toBeNull();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("ARM 2a — THE SHARED COMPARATOR: a carrier no row prices is refused as NEW", () => {
    const v = judgeCounts({ "packages/x/src/a.ts": 2, "packages/x/src/priced.ts": 3 }, { "packages/x/src/priced.ts": 3 });
    expect(v.ok).toBe(false);
    expect(v.fresh).toEqual([["packages/x/src/a.ts", 2]]);
    expect(v.grew).toEqual([]);
    expect(v.stale).toEqual([]);
  });

  it("ARM 2b — THE SHARED COMPARATOR: a row gone cleaner is refused as STALE until lowered; the exact row passes", () => {
    expect(judgeCounts({ "a.ts": 1 }, { "a.ts": 3 }).stale).toEqual([["a.ts", 3, 1]]);
    expect(judgeCounts({ "a.ts": 3 }, { "a.ts": 3 })).toEqual({ ok: true, fresh: [], grew: [], stale: [], priced: 1 });
  });

  it("ARM 3 — THE LEDGER IS HONEST: real files, positive integers, sorted, one trailing newline; this seat's own files carry no row and no use", () => {
    const baseline = readBaseline(); // refuses a ghost row and a non-positive row itself
    const keys = Object.keys(baseline);
    expect(keys).toEqual([...keys].sort());
    expect(readFileSync(BASELINE, "utf8")).toBe(renderBaseline(baseline));
    for (const [file, count] of Object.entries(baseline)) {
      expect(Number.isInteger(count) && count > 0, `${file}: ${count}`).toBe(true);
      expect(isExcluded(file), `${file} is excluded — a row nobody can lower`).toBe(false);
    }
    // THE NEW-FILE LAW, judged on the files this seat authored: they
    // landed under the gate, so they carry none — and none spells the
    // token (the gate assembles it; so does this spec).
    for (const mine of [
      "scripts/concrete-terms-ratchet.mjs",
      "scripts/baseline-rows.mjs",
      "scripts/walls-tsc-ratchet.mjs",
      "tests/walls/ts/suites/concrete-terms-ratchet.spec.ts",
    ]) {
      expect(baseline[mine], `${mine} is priced — a file authored under the gate carries none`).toBeUndefined();
      expect(containsBlockedTerm(readFileSync(join(ROOT, mine), "utf8")), `${mine} spells the token`).toBe(false);
    }
    // a row is keyed by path, so no tracked path may carry the token:
    // its row would carry it in turn
    expect(trackedFiles(ROOT).filter((f) => containsBlockedTerm(f))).toEqual([]);
  });

  it("ARM 4 — THE GATE FIRES: a probe file with one use is refused as NEW by the real scanner on a fixture tree; without it the tree judges green; growth in a priced file is refused too", () => {
    const texts = new Map<string, string>([
      ["packages/y/src/clean.ts", "export const clean = 1;\n"],
      ["packages/y/src/priced.ts", `// ${T} of the row\n// another ${T}\n`],
    ]);
    const reader = (_root: string, file: string): string | null => texts.get(file) ?? null;
    const baseline = { "packages/y/src/priced.ts": 2 };
    const files = [...texts.keys()];
    expect(judgeCounts(scanFiles(ROOT, files, reader), baseline)).toEqual({ ok: true, fresh: [], grew: [], stale: [], priced: 1 });
    texts.set("packages/y/src/probe.ts", `// a new carrier: the ${T}\n`);
    const fired = judgeCounts(scanFiles(ROOT, [...files, "packages/y/src/probe.ts"], reader), baseline);
    expect(fired.ok).toBe(false);
    expect(fired.fresh).toEqual([["packages/y/src/probe.ts", 1]]);
    texts.set("packages/y/src/priced.ts", `// ${T}\n// ${T}\n// ${T}\n`);
    expect(judgeCounts(scanFiles(ROOT, files, reader), baseline).grew).toEqual([["packages/y/src/priced.ts", 2, 3]]);
  });

  it("ARM 4b — THE ROSTER IS EXACT AND LOAD-BEARING: discovery sees every tracked area; five argued exclusions, no sixth; each excluded tree really carries the token; each excludes nothing beyond its own path", () => {
    const files = trackedFiles(ROOT);
    expect(files.length).toBeGreaterThan(1000);
    expect(files).toContain("AGENTS.md");
    expect(files.some((f) => f.startsWith("packages/"))).toBe(true);
    expect(files.some((f) => f.startsWith("tests/walls/ts/suites/"))).toBe(true);
    // THE ROSTER, each row argued (a sixth exclusion is a wall edit, never
    // a quiet widening):
    //   the census-derived boot fixture — an upstream node author's
    //     tooltip, re-harvested by command (a hand edit reds
    //     boot-fixture-derivation ARM FORMAT);
    //   vendor/ — another procedure's tree (DSH excludes it too);
    //   the vendored viser-timeline, src + its lib twin — its own sync
    //     procedure owns its text;
    //   this gate's own ledger — a row's key is a path, so a priced
    //     carrier's row would carry the token in turn.
    expect([...EXCLUDED_PREFIXES]).toEqual([
      "tests/walls/fixtures/object_info.boot.json",
      "vendor/",
      "packages/web-kit/timeline/src/timeline/viser-timeline/",
      "packages/web-kit/timeline/lib/timeline/viser-timeline/",
      relative(ROOT, BASELINE),
    ]);
    for (const prefix of EXCLUDED_PREFIXES) {
      expect(existsSync(join(ROOT, prefix)), `exclusion ${prefix} names nothing — drift`).toBe(true);
    }
    // load-bearing: without the exclusion the estate would carry the token
    // there (a dead exclusion is drift — delete it)
    for (const prefix of EXCLUDED_PREFIXES) {
      if (prefix === relative(ROOT, BASELINE)) continue;
      const under = files.filter((f) => f.startsWith(prefix));
      expect(under.length, `exclusion ${prefix} covers no tracked file`).toBeGreaterThan(0);
      // read WITHOUT the exclusion (the scanner applies it): the token
      // is really there, so the exclusion is load-bearing
      const uses = under.reduce((sum, f) => {
        const text = readTrackedSource(ROOT, f) ?? "";
        return sum + (containsBlockedTerm(f) ? 1 : 0) + text.split(/\r?\n/u).filter(containsBlockedTerm).length;
      }, 0);
      expect(uses, `exclusion ${prefix} carries no use — a dead exclusion`).toBeGreaterThan(0);
    }
    expect(isExcluded("scripts/concrete-terms-ratchet.mjs"), "the gate's own script is judged like every other file").toBe(false);
  });

  it("ARM 5 — THE GATE IS FLAT: the ledger is empty (the drain closed), so any carrier anywhere is NEW; the live run is green", async () => {
    expect(readBaseline(), "a priced row is debt — the drain closed 2026-11-28; lower it, never seat one").toEqual({});
    const { verdict, lines } = await judgeEstate();
    expect(verdict.ok, lines.join("\n")).toBe(true);
  }, 120_000);
});
