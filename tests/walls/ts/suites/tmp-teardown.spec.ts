// tmp-teardown.spec.ts — THE TMP TREE'S TEARDOWN RETRIES THE
// ENOTEMPTY WINDOW (cured 2026-11-29, the second sighting of the flake
// the roadmap already recorded on the macos unit leg).
// @contract infra-tmp-teardown-retry
//
// THE BURN: `rmSync(dir, { recursive: true, force: true })` in a
// spec's `afterEach` throws `ENOTEMPTY: Directory not empty` when the
// door under test lands one more write between rmSync's walk and its
// rmdir. The gate goes red on a race the filesystem API was always
// meant to retry — Node's `maxRetries` covers exactly this window, and
// the bare call asks for zero retries.
//
// THE LAW: one helper (tests/helpers/tmpTree.ts) removes a spec's temp
// tree with a BOUNDED retry, and the retry is what the filesystem sees
// — a fake remover proves the options reach it, a tree that never
// empties still throws (never a silent swallow), and the REAL
// filesystem path is proven on a live temp dir so the arm cannot pass
// on the fake alone.
import { describe, it, expect } from "vitest";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { removeTmpTree } from "../../../helpers/tmpTree.ts";
import type { RemoveSync } from "../../../helpers/tmpTree.ts";

describe("the temp tree's teardown", () => {
  it("asks rmSync for the BOUNDED ENOTEMPTY retry — the options reach the remover", () => {
    const seen: Array<{ path: string; options: Record<string, unknown> }> = [];
    const fake: RemoveSync = (path, options) => { seen.push({ path, options }); };
    removeTmpTree("/tmp/spec-tree", fake);
    assert.equal(seen.length, 1, "one removal per teardown");
    assert.deepEqual(seen[0]!.options, { recursive: true, force: true, maxRetries: 10, retryDelay: 25 },
      "the recursive force removal carries Node's retry window, never a bare call");
  });

  it("a tree that never empties still THROWS — the retry is bounded, never a silent swallow", () => {
    const always: RemoveSync = () => { throw new Error("ENOTEMPTY: Directory not empty"); };
    expect(() => { removeTmpTree("/tmp/spec-tree", always); }).toThrow(/ENOTEMPTY/);
  });

  it("the REAL filesystem path removes a live tree — the arm rides the door, not the fake", () => {
    const dir = mkdtempSync(join(tmpdir(), "tmp-teardown-"));
    mkdirSync(join(dir, "nested"));
    writeFileSync(join(dir, "nested", "window.mp4"), "bytes");
    removeTmpTree(dir);
    assert.equal(existsSync(dir), false, "the spec's tree is gone");
  });
});
