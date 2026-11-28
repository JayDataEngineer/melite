/**
 * TOAST POLLS RETIRED (2026-11-28 — the FLAKE-4 class closed estate-wide;
 * dev_docs/audits/flakes-2026-10-30-estate-audit.md).
 *
 * THE LAW: no test polls a toast. `vi.waitFor` / `waitFor` / `vi.waitUntil`
 * / `expect.poll` callbacks never read the toast store's `toasts` list.
 * The list is a TRANSIENT: card-base's toastStore.ts arms its own dismissal
 * clock (15 s errors, 5 s the rest), so a poll sampling it is a race under
 * the loaded gate however generous the budget — the arm that waits on a
 * slow stable state first (or re-pulls) samples after the toast is gone.
 * The motion studio's "stage drop of a GLB attaches the preview body"
 * red-flaked on exactly this (stroke 78; the first cure landed in
 * ff356e895 for four arms; this wall closes the class).
 *
 * THE CURE IS AN EDGE, NEVER A SAMPLE: await the ONE async edge the toast
 * rides and assert at once —
 *   - a fetch edge: the stub's ledger (`stubLoads().settledFor(sub)` /
 *     `reStubFetch()` — packages/motion/motion/tests/helpers.ts);
 *   - an edge the test controls: its own stub's call (a rejecting read),
 *     then `drained()`;
 *   - a synchronous push: assert right after the event;
 *   - a slow tail: the push LATCH (`latchToasts()` — a pushed toast never
 *     expires) judged after the stable state the arm already waits for.
 *
 * THE SWEEP (LAW 4 DEPTH — derived roster over a hand list): every spec
 * and test file under packages/ and tests/ (node_modules, lib, dist
 * excluded; tests/walls itself INCLUDED — a wall polling a toast is the
 * same disease), every poll call's FIRST argument extracted by a
 * string- and comment-aware paren match (a narration that names the call
 * cannot trip it; a real call cannot hide behind a multi-line callback).
 *
 * Run: npx vitest run tests/walls/ts/suites/toast-polls-retired.spec.ts
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE: string = dirname(fileURLToPath(import.meta.url));
const REPO: string = join(HERE, "..", "..", "..", "..");

const ROOTS: readonly string[] = ["packages", "tests"];
const SKIP_DIRS: ReadonlySet<string> = new Set(["node_modules", "lib", "dist", ".git", "coverage"]);
const SPEC_FILE: RegExp = /\.(spec|test)\.(ts|tsx|mts)$/;

/** Every poll primitive a toast could be sampled through. `waitFor`
 *  covers testing-library's and any same-named helper. */
const POLL_CALL: RegExp = /(?<![\w$.])(?:vi\.waitFor|vi\.waitUntil|expect\.poll|waitFor)\(/g;

interface PollRead { file: string; line: number; call: string; excerpt: string }

function specFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full: string = join(dir, entry);
    if (statSync(full).isDirectory()) specFiles(full, out);
    else if (SPEC_FILE.test(entry)) out.push(full);
  }
  return out;
}

/** The index just past the token starting at `i` when it opens a string
 *  (a template's `${` nests as code) or a comment; else -1. */
function skipToken(src: string, i: number): number {
  const ch: string = src[i]!;
  if (ch === "/" && src[i + 1] === "/") return src.indexOf("\n", i) < 0 ? src.length : src.indexOf("\n", i);
  if (ch === "/" && src[i + 1] === "*") {
    const end: number = src.indexOf("*/", i + 2);
    return end < 0 ? src.length : end + 2;
  }
  if (ch === "'" || ch === '"') {
    let j: number = i + 1;
    while (j < src.length && src[j] !== ch) {
      if (src[j] === "\\") j += 1;
      if (src[j] === "\n") return j;
      j += 1;
    }
    return j + 1;
  }
  if (ch === "`") {
    let j: number = i + 1;
    while (j < src.length) {
      if (src[j] === "\\") { j += 2; continue; }
      if (src[j] === "`") return j + 1;
      if (src[j] === "$" && src[j + 1] === "{") {
        // the interpolation is code: balance braces, strings inside it skipped
        let depth: number = 1;
        j += 2;
        while (j < src.length && depth > 0) {
          const next: number = skipToken(src, j);
          if (next >= 0) { j = next; continue; }
          if (src[j] === "{") depth += 1;
          else if (src[j] === "}") depth -= 1;
          j += 1;
        }
        continue;
      }
      j += 1;
    }
    return j;
  }
  return -1;
}

/** The first argument of the call whose `(` sits at `open`: its start
 *  index and source, found by a string- and comment-aware paren walk so
 *  a `)` inside them cannot close the call. The argument ends at the
 *  top-level comma or the call's closing `)`. */
function firstArgument(src: string, open: number): { text: string; start: number } | null {
  let depth: number = 0;
  let argStart: number = open + 1;
  let i: number = open;
  while (i < src.length) {
    const next: number = skipToken(src, i);
    if (next >= 0) { i = next; continue; }
    const ch: string = src[i]!;
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0) return { text: src.slice(argStart, i), start: argStart };
    } else if (ch === "," && depth === 1) {
      return { text: src.slice(argStart, i), start: argStart };
    }
    i += 1;
  }
  return null;
}

/** The source with every string body and comment blanked (same length,
 *  so indices carry over): a call NAMED in prose or inside a string is
 *  not a call. A template's interpolation stays — it is code. */
function masked(src: string): string {
  const out: string[] = src.split("");
  const blank = (from: number, to: number): void => {
    for (let k: number = from; k < to && k < src.length; k += 1) if (src[k] !== "\n") out[k] = " ";
  };
  let i: number = 0;
  while (i < src.length) {
    if (src[i] === "`") {
      // the template: blank its literal runs, walk its interpolations as code
      let j: number = i + 1;
      while (j < src.length) {
        if (src[j] === "\\") { blank(j, j + 2); j += 2; continue; }
        if (src[j] === "`") { blank(j, j + 1); i = j + 1; break; }
        if (src[j] === "$" && src[j + 1] === "{") {
          blank(j - 0, j + 2);
          let depth: number = 1;
          j += 2;
          while (j < src.length && depth > 0) {
            const inner: number = skipToken(src, j);
            if (inner >= 0 && src[j] !== "`") { blank(j, inner); j = inner; continue; }
            if (src[j] === "{") depth += 1;
            else if (src[j] === "}") depth -= 1;
            j += 1;
          }
          continue;
        }
        blank(j, j + 1);
        j += 1;
      }
      if (j >= src.length) { blank(i, src.length); i = src.length; }
      continue;
    }
    const next: number = skipToken(src, i);
    if (next >= 0) { blank(i, next); i = next; continue; }
    i += 1;
  }
  return out.join("");
}

function pollReads(src: string): Array<{ line: number; call: string; excerpt: string }> {
  const reads: Array<{ line: number; call: string; excerpt: string }> = [];
  const code: string = masked(src);
  for (const m of code.matchAll(POLL_CALL)) {
    const open: number = m.index! + m[0].length - 1;
    const arg = firstArgument(src, open);
    if (arg === null) continue;
    // judged on the MASKED argument: a `toasts` inside a string the
    // callback builds is not a read of the store
    const argCode: string = code.slice(arg.start, arg.start + arg.text.length);
    if (!/\btoasts\b/.test(argCode)) continue;
    const line: number = src.slice(0, m.index).split("\n").length;
    const at: number = argCode.search(/\btoasts\b/);
    reads.push({
      line,
      call: m[0].slice(0, -1),
      excerpt: argCode.slice(Math.max(0, at - 40), at + 40).replace(/\s+/g, " ").trim(),
    });
  }
  return reads;
}

function toastPolls(): PollRead[] {
  const reads: PollRead[] = [];
  for (const root of ROOTS) {
    for (const file of specFiles(join(REPO, root))) {
      const src: string = readFileSync(file, "utf8");
      for (const r of pollReads(src)) {
        reads.push({ file: relative(REPO, file).split(sep).join("/"), ...r });
      }
    }
  }
  return reads;
}

describe("toast polls retired (the FLAKE-4 class, estate-wide)", () => {
  it("no poll callback reads the toast store's transient list", () => {
    const reads: PollRead[] = toastPolls();
    const roster: string = reads.map((r) => `  ${r.file}:${r.line} ${r.call}(… ${r.excerpt} …)`).join("\n");
    expect(reads, `toast polls survive — await the edge the toast rides and assert at once (helpers.ts: settledFor / reStubFetch / latchToasts / drained):\n${roster}`).toEqual([]);
  });

  it("the sweep sees the estate's spec plane (the roster is derived, not empty by accident)", () => {
    const files: string[] = specFiles(join(REPO, "packages")).concat(specFiles(join(REPO, "tests")));
    expect(files.length, "the spec plane vanished").toBeGreaterThan(1000);
    expect(files.map((f) => relative(REPO, f).split(sep).join("/")).some((f) => f.startsWith("packages/motion/motion/tests/")), "the motion studio specs fell out of the sweep").toBe(true);
  });

  it("the scanner itself is judge-proof: a toast read inside a poll callback is found, narration and strings outside it are not", () => {
    const src: string = [
      "// a comment naming vi.waitFor(() => useToastStore.getState().toasts) is narration",
      "const s = \"vi.waitFor(() => toasts.some(f))\";",
      "await vi.waitFor(() => {",
      "  const hit = useToastStore.getState().toasts.some((t) => t.id > 0)",
      "  if (!hit) throw new Error('x')",
      "}, { timeout: 10 })",
      "await waitFor(() => expect(x).toBe(1))",
      "await expect.poll(() => store.toasts.length).toBe(3)",
      "await vi.waitFor(() => `x${toasts.length}y`)",
      "await vi.waitFor(() => `a string ${'toasts'} inside`)",
    ].join("\n");
    // lines 3-6 (the real read), 8 (expect.poll over toasts), 9 (a template
    // interpolation is code); the comment on 1, the strings on 2 and 10 are not calls
    expect(pollReads(src).map((r) => r.line)).toEqual([3, 8, 9]);
  });
});
