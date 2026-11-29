// @contract gates-free-warmed-chain
// free-warmed-chain.spec.ts — THE FREE DOOR CHAINS THE WARMED-SEAT
// RELEASE (qa8 F42).
//
// THE BURN: `comfy_manage free` answered "free issued (next worker
// iteration)" while the engine's resident cache (8.35 GB) never
// dropped — verified across 3 waits + nvidia-smi; only a real
// restart cleared. THE TRACE: the estate's free door posted ONLY
// native `/free`, which evicts ComfyUI-core-tracked models; the
// qwen3 torch engine's process-wide warmed handles (~4.3 GB per
// variant) are the AUDIO PACK's engine-owned seats, invisible to
// /free. The pack's release door (vendored e4e4c13: POST
// /audiocore/release_warmed, firing the same release_warmed_handles()
// the Unload node fires) was seated with its own pointer — "the free
// door chains it after native /free" — and the estate never chained
// it. ESTATE-SIDE DEFECT: the release door failed to make the
// complete call; the engine never ignored a correct one.
//
// THE LAW: free posts native /free FIRST (the core eviction, the
// failure verdict rides it), then the warmed-seat chain, and the
// envelope ANSWERS WITH THE COUNT — never the silent no-op face. A
// lane that does not carry the audio pack names itself in the
// answer; the free verdict still lands (native eviction happened).
import { describe, it, expect, afterEach, afterAll } from "vitest";
import assert from "node:assert/strict";
import { dispatchManage } from "../src/managePlane.ts";
import type { ManageCtx } from "../src/managePlane.ts";
import { LifecycleLatch } from "../src/lifecycleLatch.ts";
import { fakeSystemd, SYSTEMD_FAKE_SEATS } from "./systemd-fake.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const json = (value: unknown, status = 200): Response => new Response(JSON.stringify(value), { status });
const ctx = (): ManageCtx =>
  ({
    latch: new LifecycleLatch(),
    repoRoot: "",
    stateRoots: [],
    comfyUnit: "melite-comfyui.service",
    autoProvision: false,
    engineQuiesceMs: 0,
    endpoint: () => ({ provision: "managed", url: "http://engine:8188" }),
    models: { allDecls: () => [] },
    timeout: () => () => {},
  }) as unknown as ManageCtx;

describe("the free door chains the warmed-seat release (F42)", () => {
  it("free posts native /free AND the pack's /audiocore/release_warmed, and the answer carries the released count", async () => {
    const calls: string[] = [];
    globalThis.fetch = (async (url: unknown) => {
      const u = String(url);
      calls.push(u);
      if (u.endsWith("/free")) return json({});
      if (u.endsWith("/audiocore/release_warmed")) return json({ released: 3 });
      return json({});
    }) as typeof fetch;
    const [code, env] = await dispatchManage({ action: "free" }, ctx());
    assert.equal(code, 200);
    assert.deepEqual(
      calls.slice(0, 2),
      ["http://engine:8188/free", "http://engine:8188/audiocore/release_warmed"],
      "the chain fires BOTH doors — native eviction first, the warmed seats after",
    );
    // B12 (2026-11-29): the post-free /system_stats probe fires
    // after the chain (the free's own witness — the SDK stamps its
    // clientId query, so the route is judged by prefix).
    assert.equal(calls.length, 3, "the chain plus exactly the post-free probe: " + JSON.stringify(calls));
    assert.ok(
      calls[2]!.startsWith("http://engine:8188/system_stats"),
      "the third call is the post-free reachability probe: " + String(calls[2]),
    );
    assert.match(env.detail ?? "", /free issued/, "the native verdict lands");
    assert.match(env.detail ?? "", /released 3 handle\(s\)/, "the envelope answers with the count — never a silent no-op face");
  });

  it("a lane without the audio pack still frees — the chain names itself in the answer", async () => {
    globalThis.fetch = (async (url: unknown) => {
      const u = String(url);
      if (u.endsWith("/free")) return json({});
      return json({ error: "not found" }, 404);
    }) as typeof fetch;
    const [code, env] = await dispatchManage({ action: "free" }, ctx());
    assert.equal(code, 200, "the free verdict survives a missing pack door");
    assert.match(env.detail ?? "", /free issued/);
    assert.match(env.detail ?? "", /warmed-seat chain unavailable/, "the miss names itself — never silence");
  });

  it("a native /free failure refuses loud and never reaches the chain (the core eviction is the verdict's own seat)", async () => {
    const calls: string[] = [];
    globalThis.fetch = (async (url: unknown) => {
      const u = String(url);
      calls.push(u);
      if (u.endsWith("/free")) return json({ error: "engine down" }, 500);
      return json({});
    }) as typeof fetch;
    const [code, env] = await dispatchManage({ action: "free" }, ctx());
    assert.equal(code, 502, "a failed native free answers as the mapped rail refusal");
    assert.equal(env.ok, false);
    assert.match(env.detail ?? "", /engine down/);
    assert.deepEqual(calls, ["http://engine:8188/free"], "the chain never fires past a failed native free");
  });
});

// THE SPEC OWNS ITS SYSTEMD (the settle wall's S1 idiom): the free's
// restart-vs-unload judgment reads the unit's own start before and
// after the free — a real systemd would leak the test box's boot
// into the row. The fake seats the stated start; every arm
// consulting it is gated on SYSTEMD_FAKE_SEATS.
const systemd = fakeSystemd();
afterAll(() => systemd.rm());

describe("the free answer names restart-vs-unload (benchgen B12, 2026-11-29)", () => {
  // THE BURN: `comfy_manage free` answered the bare "free issued
  // (next worker iteration)" while the engine left — two presses
  // ~10s later died `fetch failed` + `comfyui is unreachable`, and
  // the operator pressed blind into a booting engine. The answer
  // now names which path the free took (the unit census before and
  // after — a moved boot is a restart under the free) plus the
  // post-free /system_stats word, and the data carries the judgment
  // for the agent to read.
  const freeStub = (systemStats: (u: string) => Response): typeof fetch =>
    (async (url: unknown) => {
      const u = String(url).split("?")[0] ?? "";
      if (u.endsWith("/free")) return json({});
      if (u.endsWith("/audiocore/release_warmed")) return json({ released: 2 });
      if (u.endsWith("/system_stats")) return systemStats(u);
      return json({});
    }) as typeof fetch;
  const statsUp = (): Response => json({ system: { comfyui_version: "9.9.9-test" } });

  it.skipIf(!SYSTEMD_FAKE_SEATS)("the stayed-up path: the same boot before and after, the probe's word, the judgment in data", async () => {
    systemd.seat(Date.now() - 3_600_000);
    globalThis.fetch = freeStub(statsUp);
    const [code, env] = await dispatchManage({ action: "free" }, ctx());
    assert.equal(code, 200);
    assert.match(env.detail ?? "", /free issued \(next worker iteration\)/, "the native verdict still lands");
    assert.match(env.detail ?? "", /stayed up through the free/, "the unload path is NAMED — never the bare issue");
    assert.match(env.detail ?? "", /same boot/, "the steady boot is stated");
    assert.match(env.detail ?? "", /released 2 handle\(s\)/, "the warmed count still answers");
    assert.match(env.detail ?? "", /queues normally/, "the road back for a live engine");
    const data = env.data as Record<string, unknown>;
    assert.equal(data["free_restarted"], false, "the judgment rides data for the agent");
    assert.equal(data["post_free_reachable"], true, "the probe's word rides data");
    const before = data["engine_boot_before"] as Record<string, unknown>;
    const after = data["engine_boot_after"] as Record<string, unknown>;
    assert.equal(before["known"], true, "the before-boot is the unit's own word: " + JSON.stringify(before));
    assert.equal(before["boot_at"], after["boot_at"], "no boot moved under the free");
  });

  it.skipIf(!SYSTEMD_FAKE_SEATS)("the restarted path: a boot that moves under the free is NAMED with the road back", async () => {
    systemd.seat(Date.now() - 3_600_000);
    globalThis.fetch = (async (url: unknown) => {
      const u = String(url).split("?")[0] ?? "";
      if (u.endsWith("/free")) {
        // THE RESTART UNDER THE FREE: the boot moves while /free
        // runs — the after-census reads the new process start.
        systemd.seat(Date.now() - 5_000);
        return json({});
      }
      if (u.endsWith("/audiocore/release_warmed")) return json({ released: 0 });
      if (u.endsWith("/system_stats")) return statsUp();
      return json({});
    }) as typeof fetch;
    const [code, env] = await dispatchManage({ action: "free" }, ctx());
    assert.equal(code, 200);
    assert.match(env.detail ?? "", /RESTARTED under the free/, "the restart path is NAMED — never the bare issue");
    assert.match(env.detail ?? "", /unit boot moved/, "the boot move is stated, both ends");
    assert.match(env.detail ?? "", /queues normally/, "the probe says back — the press can land");
    const data = env.data as Record<string, unknown>;
    assert.equal(data["free_restarted"], true, "the judgment rides data for the agent");
    const before = data["engine_boot_before"] as Record<string, unknown>;
    const after = data["engine_boot_after"] as Record<string, unknown>;
    assert.notEqual(before["boot_at"], after["boot_at"], "the move is in the rows, not just the voice");
  });

  it.skipIf(!SYSTEMD_FAKE_SEATS)("the still-coming-back path: an unreachable probe states the wait — never a blind press", async () => {
    systemd.seat(Date.now() - 3_600_000);
    globalThis.fetch = (async (url: unknown) => {
      const u = String(url).split("?")[0] ?? "";
      if (u.endsWith("/free")) return json({});
      if (u.endsWith("/audiocore/release_warmed")) return json({ released: 1 });
      if (u.endsWith("/system_stats")) throw new Error("connect ECONNREFUSED 127.0.0.1:8188");
      return json({});
    }) as typeof fetch;
    const [code, env] = await dispatchManage({ action: "free" }, ctx());
    assert.equal(code, 200, "the free verdict still lands — the probe is a witness, never the verdict");
    assert.match(env.detail ?? "", /stayed up through the free/);
    assert.match(env.detail ?? "", /still coming back/, "the unreachability is NAMED");
    assert.match(env.detail ?? "", /waits for the unit/, "the press-window promise rides the answer");
    const data = env.data as Record<string, unknown>;
    assert.equal(data["free_restarted"], false);
    assert.equal(data["post_free_reachable"], false, "the probe's word rides data");
  });
});
