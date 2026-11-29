// bench-mint-nonce.spec.ts — THE MINT'S NONCE (B15, benchgen's defect
// sheet, 2026-11-28): an add_stage whose answer outlived the client's
// bound landed anyway (the seat keeps going), and the agent's retry
// minted a second twin. A stated nonce makes the add-stage door
// IDEMPOTENT: the first mint stamps the nonce on its stored row; a
// retry carrying the same nonce gets that row's id and writes NOTHING
// (no rev move, no change wave) — judged before the CAS word, because
// the retry is a read of "what did I mint", not a write. Only a LIVE
// row answers; an archived row (or none) mints fresh. The nonce
// grammar refuses loud; an absent nonce mints unconditionally (the
// pre-existing law, pinned).
//
// @contract infra-agent-flow-mint-idempotent
import { describe, test } from "vitest";
import assert from "node:assert/strict";
import { sig, bootCtx } from "./bench-helpers.ts";
import { onBenchChange } from "../src/bench.ts";
import { BenchRemoteService } from "../src/remote.ts";

/** A registry-less rig's seat stub (admission drops out; the arm
 *  judges the nonce seam alone). */
function stubRegistry(ctx: { provide: (n: string, v: unknown) => void }): void {
  ctx.provide("cardRegistry", {
    resolveStageParams: (body: Record<string, unknown>): Record<string, unknown> => ({ ...body }),
    admitStageModel: (): { ok: true } => ({ ok: true }),
  });
}

type Row = Record<string, unknown>;

describe("the add-stage nonce (B15 — the mint is idempotent under a stated key)", () => {
  test("ARM 1 — the SAME nonce twice: the second press gets the FIRST mint's id, idempotent, nothing written", async () => {
    const { ctx } = await bootCtx();
    stubRegistry(ctx);
    const bench = new BenchRemoteService(ctx);
    await bench.ensure({ session: "nonce-1" }, sig);
    const first = await bench.addStage("nonce-1", { card: "image-gen", params: { prompt: "a" }, nonce: "scene3:take2", expect_rev: 0 }, sig);
    assert.equal(first.stage, "s_0");
    assert.equal(first.rev, 1);
    assert.equal(first.idempotent, undefined, "the FIRST mint is a mint");
    const waves: string[] = [];
    const off = onBenchChange((session) => { waves.push(session); });
    // the retry carries a STALE rev on purpose: the nonce answer is
    // judged before the CAS word, so a moved bench is no refusal
    const again = await bench.addStage("nonce-1", { card: "image-gen", params: { prompt: "a" }, nonce: "scene3:take2", expect_rev: 0 }, sig);
    off();
    assert.equal(again.stage, "s_0", "the SAME id — never a second twin");
    assert.equal(again.idempotent, true);
    assert.equal(again.rev, 1, "the bench's current rev — nothing moved");
    const served = await bench.get("nonce-1", sig);
    assert.equal((served.stages as Row[]).length, 1, "ONE row on the bench");
    assert.equal(rowOf(served, "s_0")["mint_nonce"], "scene3:take2", "the stored row carries its nonce");
    assert.equal((served as { rev?: unknown }).rev, 1);
    assert.deepEqual(waves, [], "an idempotent answer is no change — no wave");
  });

  test("ARM 2 — DIFFERENT nonces are different mints: two rows, two rev moves, each stamped with its own nonce", async () => {
    const { ctx } = await bootCtx();
    stubRegistry(ctx);
    const bench = new BenchRemoteService(ctx);
    await bench.ensure({ session: "nonce-2" }, sig);
    await bench.addStage("nonce-2", { card: "image-gen", params: { prompt: "a" }, nonce: "n-1", expect_rev: 0 }, sig);
    const second = await bench.addStage("nonce-2", { card: "image-gen", params: { prompt: "a" }, nonce: "n-2", expect_rev: 1 }, sig);
    assert.equal(second.stage, "s_1");
    assert.equal(second.idempotent, undefined);
    assert.equal(second.rev, 2);
    const served = await bench.get("nonce-2", sig);
    assert.deepEqual((served.stages as Row[]).map((r) => [r["id"], r["mint_nonce"]]), [["s_0", "n-1"], ["s_1", "n-2"]]);
  });

  test("ARM 3 — an ARCHIVED row's nonce answers nothing: the same nonce on a spent row mints fresh", async () => {
    const { ctx } = await bootCtx();
    stubRegistry(ctx);
    const bench = new BenchRemoteService(ctx);
    await bench.ensure({ session: "nonce-3" }, sig);
    await bench.addStage("nonce-3", { card: "image-gen", params: { prompt: "a" }, nonce: "n-1", expect_rev: 0 }, sig);
    await bench.archive("nonce-3", { stage: "s_0", expect_rev: 1 }, sig);
    const fresh = await bench.addStage("nonce-3", { card: "image-gen", params: { prompt: "a" }, nonce: "n-1", expect_rev: 2 }, sig);
    assert.equal(fresh.stage, "s_1", "the archived row is spent — the nonce mints a NEW row");
    assert.equal(fresh.idempotent, undefined);
  });

  test("ARM 4 — a junk nonce refuses loud (bench/bad-body) and nothing lands", async () => {
    const { ctx } = await bootCtx();
    stubRegistry(ctx);
    const bench = new BenchRemoteService(ctx);
    await bench.ensure({ session: "nonce-4" }, sig);
    // (null is the wire's absent — jsonClean's collapse — and reads as
    // no nonce, the door's tolerance for every optional key)
    for (const junk of ["", "has space!", "x".repeat(65), 42]) {
      await assert.rejects(
        bench.addStage("nonce-4", { card: "image-gen", params: { prompt: "a" }, nonce: junk, expect_rev: 0 } as never, sig),
        (e: unknown) => {
          const err = e as { code?: string; message?: string };
          assert.equal(err.code, "bench/bad-body", "junk nonce ' + JSON.stringify(junk) + ' refuses by code");
          assert.match(String(err.message), /nonce must be 1-64 chars of \[A-Za-z0-9_.:-\]/);
          return true;
        },
      );
    }
    const served = await bench.get("nonce-4", sig);
    assert.deepEqual(served.stages, [], "nothing landed");
  });

  test("ARM 5 — NO nonce mints unconditionally (the pre-existing law): two identical presses are two rows", async () => {
    const { ctx } = await bootCtx();
    stubRegistry(ctx);
    const bench = new BenchRemoteService(ctx);
    await bench.ensure({ session: "nonce-5" }, sig);
    const a = await bench.addStage("nonce-5", { card: "image-gen", params: { prompt: "a" }, expect_rev: 0 }, sig);
    const b = await bench.addStage("nonce-5", { card: "image-gen", params: { prompt: "a" }, expect_rev: 1 }, sig);
    assert.deepEqual([a.stage, b.stage], ["s_0", "s_1"]);
    assert.equal(a.idempotent, undefined);
    assert.equal(b.idempotent, undefined);
    const served = await bench.get("nonce-5", sig);
    assert.equal(rowOf(served, "s_0")["mint_nonce"], undefined, "an unstated nonce stamps nothing");
  });
});

function rowOf(served: { stages: unknown }, id: string): Row {
  const row = (served.stages as Row[]).find((r) => r["id"] === id);
  assert.ok(row, `stage ${id} must be on the served bench`);
  return row!;
}
