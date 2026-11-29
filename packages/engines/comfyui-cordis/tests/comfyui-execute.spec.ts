// comfyui-execute.spec.ts — the execute core's every arm (TEST-2
// breadth, the deterministic census). The seams are mocked — the
// transport (sdkClient), the upload plane, the outputs plane, the
// config — so THIS file pins the real orchestration laws: the
// receipt law (no prompt_id refuses), the stop probe (stop
// interrupts, dispose clears the tick), the wait loop's verdict
// order (ComfyError rides, PollingTimeout becomes the budget
// voice, strangers become ComfyError), the history verdict's
// failed/completed/loop arms, the progress tap's fold (progress
// with/without max, foreign prompt_ids filtered, nodeless events
// dropped), and the execute faces' resolution order.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { existsSync } from "node:fs";

let interruptCalls = 0;
let qvoicePath = "";
/** Every server the transport was constructed with — the wire's own
 *  receipt (the walls audit's H3: the old empty-override arm asserted
 *  `true` and proved nothing). */
const serverSeen: string[] = [];
let loudReading: { loudness_lufs: number; peak_db: number } | null = null;
let freshReading: { reused_existing: boolean; voice_file: string } | null = null;
// THE VRAM GATE RIG (the prevent-oom law wall): stats answers shift
// off a queue then fall back; both doors count. Declared BEFORE the
// transport mock — the factory's lazy arrows read them at call time.
let vramStatsQueue: unknown[] = [];
let vramStatsFallback: unknown = { devices: [] };
let vramStatsCalls = 0;
const vramFreeBodies: unknown[] = [];
let submitCalls = 0;
/** The 4xx DIALECT RIG: the engine's refusal body rides the SDK
 *  error's own fields (status/json) — the execute core must fold that
 *  dialect into the loud voice instead of serving the bare status
 *  line. Null = the submit answers normally (every other arm). */
let submitDeath: Error | null = null;

vi.mock("../src/comfyui-transport.ts", () => ({
  // THE BOUND IS REAL HERE (2026-10-12): the salvage read rides
  // withBound — a mock that just invokes work() would leave a hung
  // engine's salvage waiting forever. Instant-settling calls (the
  // interrupt, the submit) never see the timer.
  withBound: (
    work: () => Promise<unknown>,
    boundMs?: number,
    voice?: string,
  ): Promise<unknown> =>
    new Promise((resolve, reject) => {
      const timer = setTimeout((): void => {
        reject(new Error(String(voice ?? "the call") + " did not answer within its bound"));
      }, boundMs ?? 60_000);
      work().then(
        (value: unknown) => {
          clearTimeout(timer);
          resolve(value);
        },
        (err: unknown) => {
          clearTimeout(timer);
          reject(err);
        },
      );
    }),
  sdkClient: (server: string) => ({
    server,
    ...(serverSeen.push(server), {}),
    clientId: "client-1",
    queuePrompt: async () => {
      submitCalls++;
      if (submitDeath !== null) throw submitDeath;
      return { prompt_id: "p-1" };
    },
    getSystemStats: async (): Promise<unknown> => {
      vramStatsCalls++;
      return vramStatsQueue.length > 0 ? vramStatsQueue.shift() : vramStatsFallback;
    },
    free: async (body: unknown): Promise<void> => {
      vramFreeBodies.push(body);
    },
    fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
      rawWire(route, init),
    interrupt: async () => {
      interruptCalls++;
    },
    on: (kind: string, fn: (d: unknown) => void) => {
      // THE TAP-THROW RIG (audit M-S8): a synchronous throw from the
      // tap's seat must not skip the finally (close + active drop)
      if (onThrows) throw new Error("tap died");
      (progressHooks as Record<string, Array<(d: unknown) => void>>)[kind] ??= [];
      (progressHooks as Record<string, Array<(d: unknown) => void>>)[kind].push(fn);
      return () => {};
    },
    connect: async () => {
      // THE DEAD-TAP RIG (D11): a refused socket must not take the
      // run down (progress is never load-bearing) — the tap stays
      // dead and the replay verdict withholds.
      if (connectDeath !== null) throw connectDeath;
    },
    close: () => {
      closed = true;
    },
  }),
}));

vi.mock("../src/comfyui-upload.ts", () => ({
  spliceWorkflow: (params: Record<string, unknown>) => ({ graph: params, staged: true }),
  uploadReferenced: async () => ({ graph: { k: "v" } }),
}));

vi.mock("../src/comfyui-outputs.ts", () => ({
  fetchOutputs: async () => ["/v1/assets/runs/run-1/out.png"],
  mapHistoryEntry: (entry: unknown) => (mapVerdict as (e: unknown) => { kind: string; detail?: string })(entry),
  normalizeTimeoutS: (v: unknown) => (typeof v === "number" && v > 0 ? v : 2400),
  publishOutputChannels: () => ({ image: ["/v1/assets/runs/run-1/out.png"] }),
  // THE QVOICE CHANNEL: the real collector has its own wall — here
  // it stays the identity pass-through (no qvoice rides these
  // fixtures; the "" arm is the exercised one).
  qvoicePathsOf: () => qvoicePath,
  loudnessOf: () => loudReading,
  qvoiceFreshnessOf: () => freshReading,
}));

vi.mock("../src/comfyui-config.ts", () => ({
  resolveEngineBaseUrl: () => "http://config-resolved:8188",
}));

// THE /proc/meminfo SEAM (D-35's host-swap reading): hostSwapReading
// dynamically imports node:fs/promises and reads /proc/meminfo. The
// mock passes EVERY read through to the real fs unless an arm stages
// a meminfo text or stages a read failure — so the suite's other
// arms (and writeFileAtomic) keep the real bytes.
const meminfoStaging = vi.hoisted(() => ({
  text: null as string | null,
  fail: false,
}));
vi.mock("node:fs/promises", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs/promises")>();
  return {
    ...actual,
    readFile: async (path: unknown, enc?: unknown) => {
      if (path === "/proc/meminfo") {
        if (meminfoStaging.fail) throw new Error("EIO: the read died");
        if (meminfoStaging.text !== null) return meminfoStaging.text;
      }
      return actual.readFile(path as never, enc as never);
    },
  };
});

let onThrows = false;
// THE DEAD-TAP RIG (D11): when non-null, the mocked socket refuses
// with this (thrown verbatim — a non-Error pins the warn's
// String() arm).
let connectDeath: unknown = null;
let mapVerdict: (e: unknown) => { kind: string; detail?: string } = () => ({ kind: "completed" });
const progressHooks: Record<string, Array<(d: unknown) => void>> = {};
let closed = false;

import {
  submitPrompt,
  waitTerminal,
  hookProgress,
  executeSingle,
} from "../src/comfyui-execute.ts";
import { ComfyError, activeCount } from "../src/comfyui-types.ts";
import type { Client } from "@stable-canvas/comfyui-client";

let localInterrupts = 0;

/** THE RAW-WIRE SEAM (audit P-E3's rewrite): waitTerminal polls
 *  fetchApi("/queue" | "/history") directly now — these controllables
 *  drive it. queueHasPrompt answers /queue; historyBody answers
 *  /history; wireDeath/historyDeath make the reads throw (a dead
 *  engine surfaces as a THROW, never as an empty result). */
let queueHasPrompt = true;
let historyBody: Record<string, unknown> | null = null;
let wireDeath: Error | null = null;
let historyDeath: Error | null = null;
const resetWire = (): void => {
  queueHasPrompt = true;
  historyBody = null;
  wireDeath = null;
  historyDeath = null;
};

/** The wire both client doubles ride (the vi.mock factory reaches it
 *  only through the lazy arrow below — factory time must not read
 *  these bindings). rawWireSeam lets a wall wrap it; null restores. */
let wireOverride: ((route: string, init?: { signal?: AbortSignal }) => Promise<unknown>) | null = null;
const rawWireSeam = (
  wrap: ((route: string, init?: { signal?: AbortSignal }) => Promise<unknown>) | null,
): void => {
  wireOverride = wrap;
};
const rawWire = (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
  wireOverride !== null
    ? wireOverride(route, init)
    : baseWire(route, init);
const baseWire = (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
  new Promise((resolve, reject) => {
    const die = (): void => reject(init?.signal?.reason ?? new Error("aborted"));
    const signal = init?.signal;
    if (signal !== undefined) {
      if (signal.aborted) return die();
      signal.addEventListener("abort", die, { once: true });
    }
    if (route.startsWith("/history")) {
      if (historyDeath !== null) return reject(historyDeath);
      return resolve({ ok: true, json: async () => historyBody ?? {} });
    }
    if (wireDeath !== null) return reject(wireDeath);
    resolve({
      ok: true,
      json: async () => (queueHasPrompt
        ? { queue_running: [{ prompt: ["x", "p-1"] }], queue_pending: [] }
        : { queue_running: [], queue_pending: [] }),
    });
  });

const fakeClient = (over: Partial<Record<string, unknown>> = {}): Client =>
  ({
    clientId: "client-1",
    queuePrompt: async () => ({ prompt_id: "p-1" }),
    interrupt: async () => {
      localInterrupts++;
    },
    fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
      rawWire(route, init),
    connect: async () => {},
    on: (kind: string, fn: (d: unknown) => void) => {
      const arr = (progressHooks as Record<string, Array<(d: unknown) => void>>)[kind] ??= [];
      arr.push(fn);
      return () => {
        const i = arr.indexOf(fn);
        if (i >= 0) arr.splice(i, 1);
      };
    },
    ...over,
  }) as unknown as Client;

describe("submitPrompt (the receipt law)", () => {
  it("THE WORKFLOW-SLOT ARM (openjutsu burn 2026-10-28): the SDK's extra_pnginfo.workflow rides an OBJECT, never null", async () => {
    // The SDK wraps opts.workflow verbatim into
    // extra_data.extra_pnginfo = {workflow: <opts.workflow>}. `null`
    // shipped {workflow: null}: the key present, so VHS_VideoCombine's
    // `.get('workflow', {})` returned null and its `.get('extra', {})
    // crashed POST-SAMPLING ('NoneType' object has no attribute 'get',
    // runs dd6b4477/3d6484224 — the whole lane red after 6 nodes
    // executed). This arm reds the day the slot goes null again.
    const seen: unknown[] = [];
    const r = await submitPrompt(fakeClient({
      queuePrompt: async (_q: number, opts: unknown) => {
        seen.push(opts);
        return { prompt_id: "p-wf" };
      },
    }), { n: {} });
    expect(r.promptId).toBe("p-wf");
    expect(seen).toHaveLength(1);
    const wf = (seen[0] as { workflow: unknown }).workflow;
    expect(wf).not.toBeNull();
    expect(typeof wf).toBe("object");
  });
  it("a string prompt_id rides back with the client id", async () => {
    const r = await submitPrompt(fakeClient(), { n: {} });
    expect(r).toEqual({ promptId: "p-1", clientId: "client-1" });
  });
  it("no prompt_id refuses (missing or non-string)", async () => {
    await expect(submitPrompt(fakeClient({ queuePrompt: async () => ({}) }), {}))
      .rejects.toThrow("no prompt_id");
    await expect(submitPrompt(fakeClient({ queuePrompt: async () => ({ prompt_id: 7 }) }), {}))
      .rejects.toThrow(ComfyError);
  });
  it("THE DEAD-ENGINE VOICE AT THE PRESS (B4b, 2026-11-27: the bare `fetch failed` burn): a refused connection is the ENGINE leaving, never a graph verdict", async () => {
    // undici's shape: TypeError("fetch failed") with the errno on
    // .cause — the SDK rides global fetch, so this is what a stopped
    // or restarting engine throws at POST /prompt.
    const cause = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:8188"), { code: "ECONNREFUSED" });
    const dead = new TypeError("fetch failed", { cause });
    const caught = await submitPrompt(fakeClient({ queuePrompt: async () => { throw dead; } }), { n: {} })
      .then(() => null, (e: unknown) => e as Error);
    expect(caught).toBeInstanceOf(ComfyError);
    expect(caught?.message).toMatch(/^engine unreachable at the press \(ECONNREFUSED\)/);
    expect(caught?.message).toMatch(/the graph never ran.*comfy_manage status names the unit's state; comfy_manage launch is the road back/);
  });
  it("a connect TIMEOUT at the press is not a dead engine (the classifier's live-signal law holds at the cause hop)", async () => {
    const slow = new TypeError("fetch failed", {
      cause: Object.assign(new Error("Connect Timeout Error"), { code: "UND_ERR_CONNECT_TIMEOUT" }),
    });
    await expect(submitPrompt(fakeClient({ queuePrompt: async () => { throw slow; } }), { n: {} }))
      .rejects.toThrow(/^fetch failed$/);
  });
  it("a dead engine whose socket error carries no errno code still gets the dead-engine voice — no code is invented beside it", async () => {
    // a kernel/socket layer that spells the refusal in prose only: the
    // classifier reads the text, and the voice carries no (ERRNO)
    const dead = new TypeError("fetch failed", { cause: new Error("connect ECONNREFUSED 127.0.0.1:8188") });
    const caught = await submitPrompt(fakeClient({ queuePrompt: async () => { throw dead; } }), { n: {} })
      .then(() => null, (e: unknown) => e as Error);
    expect(caught).toBeInstanceOf(ComfyError);
    expect(caught?.message).toMatch(/^engine unreachable at the press — the engine process is down/);
  });
  it("THE PRESS WINDOW (benchgen B12, 2026-11-29 — the post-free burn): a refused POST waits for the unit and retries ONCE — the press that would have died lands", async () => {
    // The burn: two presses ~10s after a free died `fetch failed` +
    // `comfyui is unreachable` over an engine that was mid-boot. The
    // port was closed, so the refused POST queued NOTHING — the
    // retry cannot double-execute. The health read answers at once
    // here (the base wire), so the window is short and the retry
    // lands the run instead of failing it.
    let posts = 0;
    const cause = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:8188"), { code: "ECONNREFUSED" });
    const c = fakeClient({
      queuePrompt: async () => {
        posts++;
        if (posts === 1) throw new TypeError("fetch failed", { cause });
        return { prompt_id: "p-window" };
      },
    });
    await expect(submitPrompt(c, { n: {} })).resolves.toEqual({ promptId: "p-window", clientId: "client-1" });
    expect(posts).toBe(2);
  });
  it("a retry that still finds the port closed keeps the dead-engine voice WITH the waited clause — exactly two POSTs, never a loop", async () => {
    let posts = 0;
    const cause = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:8188"), { code: "ECONNREFUSED" });
    const c = fakeClient({
      queuePrompt: async () => {
        posts++;
        throw new TypeError("fetch failed", { cause });
      },
    });
    const caught = await submitPrompt(c, { n: {} })
      .then(() => null, (e: unknown) => e as Error);
    expect(caught).toBeInstanceOf(ComfyError);
    expect(caught?.message).toMatch(/^engine unreachable at the press \(ECONNREFUSED\)/);
    expect(caught?.message).toMatch(/the press waited \d+s for the unit and the port stayed closed/);
    expect(caught?.message).toMatch(/a refused POST queues nothing — nothing ran twice/);
    expect(posts).toBe(2);
  });
  it("a retry that meets the engine's verdict speaks it verbatim — the retry meets the identical classification (WO-1 on the second press, never the window's voice)", async () => {
    // The coverage ratchet's +1 (2026-11-29): the retry's WO-1
    // escaped raw while a first press spoke the body verbatim. A
    // refused press the window saves is still the same press — a
    // 4xx on the retry is the engine's verdict on the graph, never
    // the window's, so it speaks before the transport gate exactly
    // like a first press (no waited clause — the wait is not the
    // story; the verdict is).
    class HttpError extends Error {
      status: number;
      json: unknown;
      constructor(message: string, status: number, json: unknown) {
        super(message);
        this.status = status;
        this.json = json;
      }
    }
    let posts = 0;
    const cause = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:8188"), { code: "ECONNREFUSED" });
    const c = fakeClient({
      queuePrompt: async () => {
        posts++;
        if (posts === 1) throw new TypeError("fetch failed", { cause });
        throw new HttpError(
          "Endpoint Bad Request (400 Bad Request): http://127.0.0.1:8188/prompt?clientId=x",
          400,
          {
            error: { type: "prompt_outputs_failed_validation", details: "UpscaleModelLoader value not in list" },
            node_errors: {
              "7": { errors: [{ message: "Value not in list: 'RealESRGAN_x4plus' not in []" }], dependent_outputs: ["IMAGE.0"] },
            },
          },
        );
      },
    });
    const caught = await submitPrompt(c, { n: {} })
      .then(() => null, (e: unknown) => e as Error);
    expect(posts).toBe(2);
    expect(caught).toBeInstanceOf(ComfyError);
    expect(caught?.message).toMatch(/^the engine refused the prompt — HTTP 400: prompt_outputs_failed_validation/);
    expect(caught?.message).not.toMatch(/the press waited/);
  });
  it("a retry that meets neither the transport word nor the 4xx shape passes through untouched — the window never invents a verdict", async () => {
    // The window's last door: a retry error in neither class (the
    // SDK's own voice, a coding fault) must reach the caller
    // byte-identical — exactly the WO-1 belt's pass-through, held on
    // the retry path too. Rewrapping it would bury the real fault
    // behind an engine-unreachable story that never happened.
    let posts = 0;
    const cause = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:8188"), { code: "ECONNREFUSED" });
    const stranger = new Error("sdk said so");
    const c = fakeClient({
      queuePrompt: async () => {
        posts++;
        if (posts === 1) throw new TypeError("fetch failed", { cause });
        throw stranger;
      },
    });
    const caught = await submitPrompt(c, { n: {} })
      .then(() => null, (e: unknown) => e as Error);
    expect(posts).toBe(2);
    expect(caught).toBe(stranger);
  });
  it("an engine that stays down past the window fails the run with the waited time stated — the press never hangs past its bound", async () => {
    // The health read refuses too (the whole stack is down): the
    // window expires on its bound and the voice states the wait. The
    // short test window keeps this arm fast; production rides the
    // minute bound.
    const cause = Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:8188"), { code: "ECONNREFUSED" });
    rawWireSeam(() => Promise.reject(new TypeError("fetch failed", { cause })));
    try {
      const t0 = Date.now();
      const caught = await submitPrompt(
        fakeClient({ queuePrompt: async () => { throw new TypeError("fetch failed", { cause }); } }),
        { n: {} },
        { pressWaitMs: 50 },
      ).then(() => null, (e: unknown) => e as Error);
      expect(Date.now() - t0).toBeLessThan(30_000);
      expect(caught).toBeInstanceOf(ComfyError);
      expect(caught?.message).toMatch(/^engine unreachable at the press \(ECONNREFUSED\)/);
      expect(caught?.message).toMatch(/the press waited \d+s for the unit/);
    } finally {
      rawWireSeam(null);
    }
  });
  it("THE SILENT-TRUNCATION REFUSAL (the red-box hunt, 2026-10-08): a 200 answer carrying node_errors REFUSES LOUD — the node, its message, and the outputs that would have silently vanished — never a success with half the artifacts", async () => {
    const dropped = {
      queuePrompt: async () => ({
        prompt_id: "p-2",
        node_errors: {
          "CheckpointLoaderSimple.0": {
            errors: [{ type: "value_not_in_list", message: "Value not in list", details: "ckpt_name: 'sam3.1_multiplex_fp16.safetensors' not in […]" }],
            dependent_outputs: ["SaveImage.0"],
            class_type: "CheckpointLoaderSimple",
          },
        },
      }),
    };
    await expect(submitPrompt(fakeClient(dropped), {}))
      .rejects.toThrow(/TRUNCATED graph.*CheckpointLoaderSimple\.0: Value not in list.*silently dropped outputs: SaveImage\.0/s);
  });
  it("an EMPTY node_errors object rides clean (the refusal fires only on dropped nodes)", async () => {
    const r = await submitPrompt(fakeClient({ queuePrompt: async () => ({ prompt_id: "p-3", node_errors: {} }) }), {});
    expect(r.promptId).toBe("p-3");
  });
  it("node error rows without errors or dependent outputs use the defensive voices", async () => {
    await expect(submitPrompt(fakeClient({
      queuePrompt: async () => ({
        prompt_id: "p-4",
        node_errors: {
          empty: { errors: [], dependent_outputs: [] },
          missing: { errors: [{}] },
        },
      }),
    }), {})).rejects.toThrow(/empty: validation error.*missing:/s);
  });
  it("a node error with a message and dependent output keeps both details", async () => {
    await expect(submitPrompt(fakeClient({
      queuePrompt: async () => ({
        prompt_id: "p-5",
        node_errors: { bad: { errors: [{ message: "bad value" }], dependent_outputs: ["Out.0"] } },
      }),
    }), {})).rejects.toThrow(/bad: bad value.*Out\.0/s);
  });

  // WO-1 (the 2026-10-22 input-prep audit, cured 2026-11-12): the
  // engine's /prompt 4xx body (the SDK HttpError's json field — error
  // type/details + node_errors naming the node and rejected value) is
  // folded into the refusal VERBATIM. Before the fold the run face
  // served only "HttpError: Endpoint Bad Request (400 …)": loud but
  // voiceless — the operator hunted the reason in the engine's own
  // logs while the body rode dropped on the floor.
  it("WO-1: a 4xx HttpError carrying the engine's JSON body speaks the body verbatim — never a bare status line", async () => {
    class HttpError extends Error {
      status: number;
      json: unknown;
      constructor(message: string, status: number, json: unknown) {
        super(message);
        this.status = status;
        this.json = json;
      }
    }
    // the live shape from run-408231bf458a's class: an UpscaleModelLoader
    // the roster grounded empty (options: []) answers 400 with
    // error.type + node_errors naming the node and its value
    await expect(submitPrompt(fakeClient({
      queuePrompt: async () => {
        throw new HttpError(
          "Endpoint Bad Request (400 Bad Request): http://127.0.0.1:8188/prompt?clientId=x",
          400,
          {
            error: { type: "prompt_outputs_failed_validation", details: "UpscaleModelLoader value not in list" },
            node_errors: {
              "7": { errors: [{ message: "Value not in list: 'RealESRGAN_x4plus' not in []" }], dependent_outputs: ["IMAGE.0"] },
            },
          },
        );
      },
    }), {})).rejects.toThrow(
      "the engine refused the prompt — HTTP 400: prompt_outputs_failed_validation; UpscaleModelLoader value not in list; 7: Value not in list: 'RealESRGAN_x4plus' not in [] (silently dropped outputs: IMAGE.0)",
    );
  });

  it("WO-1 belt: an HttpError with no parseable dialect answers the JSON verbatim; a NON-HttpError throw passes through untouched", async () => {
    class HttpError extends Error {
      status: number;
      json: unknown;
      constructor(message: string, status: number, json: unknown) {
        super(message);
        this.status = status;
        this.json = json;
      }
    }
    await expect(submitPrompt(fakeClient({
      queuePrompt: async () => { throw new HttpError("teapot", 418, { weird: true }); },
    }), {})).rejects.toThrow(/HTTP 418: .*weird.*true/);
    // and the pass-through: anything without the status+json shape is
    // never rewrapped (the SDK's own voice stays)
    const plain = new Error("sdk said so");
    await expect(submitPrompt(fakeClient({
      queuePrompt: async () => { throw plain; },
    }), {})).rejects.toBe(plain);
  });
});

describe("waitTerminal (verdict order + the loop)", () => {
  beforeEach(() => {
    resetWire();
    queueHasPrompt = false;
    historyBody = { "p-1": { prompt: ["x", "p-1"], status: { completed: true } } };
    mapVerdict = () => ({ kind: "completed" });
  });
  it("a completed history entry returns it", async () => {
    const c = fakeClient();
    await expect(waitTerminal(c, "p-1", Date.now() + 5000, () => false))
      .resolves.toBeTruthy();
  });
  it("a failed verdict refuses with the history detail", async () => {
    mapVerdict = () => ({ kind: "failed", detail: "node 12 errored" });
    const c = fakeClient();
    await expect(waitTerminal(c, "p-1", Date.now() + 5000, () => false))
      .rejects.toThrow("ComfyUI run failed: node 12 errored");
  });
  it("a ComfyError from a read rides untouched, interrupt first (already the estate's voice)", async () => {
    wireDeath = new ComfyError("the estate's own refusal");
    localInterrupts = 0;
    const c = fakeClient();
    await expect(waitTerminal(c, "p-1", Date.now() + 5000, () => false))
      .rejects.toThrow("the estate's own refusal");
    expect(localInterrupts).toBeGreaterThan(0);
  });
  it("a spent budget refuses the budget voice (audit P-E6: the check is OURS, before each read)", async () => {
    const c = fakeClient();
    await expect(waitTerminal(c, "p-1", Date.now() - 1, () => false))
      .rejects.toThrow("exceeded its budget");
  });
  it("a stranger error becomes a ComfyError (Error and non-Error causes)", async () => {
    wireDeath = new Error("wire died");
    const c1 = fakeClient();
    await expect(waitTerminal(c1, "p-1", Date.now() + 5000, () => false))
      .rejects.toThrow("wire died");
    wireDeath = "plain string" as unknown as Error;
    const c2 = fakeClient();
    await expect(waitTerminal(c2, "p-1", Date.now() + 5000, () => false))
      .rejects.toThrow("plain string");
  });
  it("a stranger read error carries undici's reason into the row — the errno on .cause, else the cause's message (B4b: never the bare `fetch failed`)", async () => {
    // neither reason is a dead-engine code: the live-signal law holds
    // (the loop neither counts a down streak nor names the unit), and
    // the row still says more than `fetch failed`
    wireDeath = new TypeError("fetch failed", {
      cause: Object.assign(new Error("Connect Timeout Error"), { code: "UND_ERR_CONNECT_TIMEOUT" }),
    });
    await expect(waitTerminal(fakeClient(), "p-1", Date.now() + 5000, () => false))
      .rejects.toThrow(/^fetch failed \(UND_ERR_CONNECT_TIMEOUT\)$/);
    wireDeath = new TypeError("fetch failed", { cause: new Error("socket hang up") });
    await expect(waitTerminal(fakeClient(), "p-1", Date.now() + 5000, () => false))
      .rejects.toThrow(/^fetch failed \(socket hang up\)$/);
  });
  it("a queue of strange shape holds no prompt — rows without a prompt array and a missing pending list never throw, never claim", async () => {
    // the membership read judges what is there: a row that carries no
    // prompt array names no id, and an absent list is an empty one
    const queueOf = (body: () => Record<string, unknown>): Client => fakeClient({
      fetchApi: (route: string): Promise<{ ok: boolean; json: () => Promise<unknown> }> =>
        Promise.resolve({
          ok: true,
          json: async () => (route.startsWith("/queue") ? body() : historyBody ?? {}),
        }),
    });
    const noPendingList = queueOf(() => ({ queue_running: [{ number: 1 }, "junk", { prompt: "not-an-array" }] }));
    await expect(waitTerminal(noPendingList, "p-1", Date.now() + 5000, () => false)).resolves.toBeTruthy();
    // a pending row that DOES carry the id keeps the prompt (the loop
    // turns) until the queue lets it go — the absent running list
    // never throws on the first read
    let queueReads = 0;
    const noRunningList = queueOf(() => ({ queue_pending: ++queueReads === 1 ? [{ prompt: ["x", "p-1"] }] : [] }));
    await expect(waitTerminal(noRunningList, "p-1", Date.now() + 5000, () => false)).resolves.toBeTruthy();
    expect(queueReads).toBe(2);
  });
  it("not-terminal-yet loops until the verdict lands (queue keeps the prompt, verdict goes pending once)", async () => {
    let calls = 0;
    mapVerdict = () => {
      calls++;
      return calls < 2 ? { kind: "pending" } : { kind: "completed" };
    };
    // first read: still in queue; the loop turns queueHasPrompt off
    // so the second iteration reads the terminal history
    let reads = 0;
    const c = fakeClient({
      fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((resolve) => {
          reads++;
          if (reads >= 2) queueHasPrompt = false;
          resolve({
            ok: true,
            json: async () => (route.startsWith("/history")
              ? historyBody ?? {}
              : queueHasPrompt
                ? { queue_running: [{ prompt: ["x", "p-1"] }], queue_pending: [] }
                : { queue_running: [], queue_pending: [] }),
          }) as unknown as Promise<never>;
        }),
    } as Partial<Record<string, unknown>>);
    await expect(waitTerminal(c, "p-1", Date.now() + 5000, () => false))
      .resolves.toBeTruthy();
    expect(calls).toBe(2);
  });
  it("a hung read breaches its bound and refuses loud (audit P-E3/E4: no blind spin)", async () => {
    const c = fakeClient({
      fetchApi: (_route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        }),
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 60_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        healthBoundMs: 40,
      }),
    ).rejects.toThrow(/stopped answering its queue\/history reads/);
  });
  // THE SALVAGE READ (2026-10-12): live lane 05:46 — the queue poll
  // hung its 10s bound while the engine executed the tagger in
  // 3.16s; the old path refused a COMPLETED run. These three arms
  // pin the cure: answered-completed, answered-failed, and the
  // false-diagnosis resume.
  it("a read-bound abort salvages a completed entry — finished work is never discarded", async () => {
    const c = fakeClient({
      fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((resolve, reject) => {
          if (route.startsWith("/history")) {
            resolve({ ok: true, json: async () => historyBody ?? {} } as unknown as never);
            return;
          }
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        }),
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 5_000, () => false, { readBoundMs: 40 }),
    ).resolves.toBeTruthy();
  });
  it("a salvaged FAILED entry refuses with the engine's own detail, not the bound's", async () => {
    mapVerdict = () => ({ kind: "failed", detail: "node 12 errored" });
    const c = fakeClient({
      fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((resolve, reject) => {
          if (route.startsWith("/history")) {
            resolve({ ok: true, json: async () => historyBody ?? {} } as unknown as never);
            return;
          }
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        }),
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 5_000, () => false, { readBoundMs: 40 }),
    ).rejects.toThrow("ComfyUI run failed: node 12 errored");
  });
  it("a salvage that answers not-terminal resumes polling (the diagnosis was false)", async () => {
    let queueReads = 0;
    let historyReads = 0;
    const c = fakeClient({
      fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((resolve, reject) => {
          if (route.startsWith("/history")) {
            historyReads++;
            // the salvage finds no entry yet; the resumed loop's
            // verdict read finds the terminal one
            const body = historyReads === 1 ? {} : historyBody ?? {};
            resolve({ ok: true, json: async () => body } as unknown as never);
            return;
          }
          queueReads++;
          if (queueReads === 1) {
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
            return;
          }
          resolve({
            ok: true,
            json: async () => ({ queue_running: [], queue_pending: [] }),
          } as unknown as never);
        }),
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 5_000, () => false, { readBoundMs: 40 }),
    ).resolves.toBeTruthy();
    expect(queueReads).toBe(2);
    expect(historyReads).toBe(2);
  });
  // THE CLOSE ARM'S RE-READ (WO-2, the 2026-10-22 input-prep audit):
  // run-22b930e63fa1 completed engine-side under contention while
  // BOTH the poll and the first salvage rode their 10s bounds — the
  // run face served failed-with-no-artifacts for work that landed.
  // The two arms pin the re-read: contention that clears mid-close
  // returns the completed entry; a wedged engine that never answers
  // still refuses loud (the re-read is bounded, never a hang).
  it("a refused first salvage re-reads — a completed run never serves failed (WO-2 contention)", async () => {
    let historyReads = 0;
    const c = fakeClient({
      fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((resolve, reject) => {
          if (route.startsWith("/history")) {
            historyReads++;
            if (historyReads === 1) {
              // the contention window: this salvage never answers —
              // withBound's timer refuses it, the re-read decides
              return;
            }
            resolve({ ok: true, json: async () => historyBody ?? {} } as unknown as never);
            return;
          }
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        }),
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 5_000, () => false, {
        readBoundMs: 40,
        salvageRetrySleepMs: 5,
      }),
    ).resolves.toBeTruthy();
    expect(historyReads).toBe(2);
  });
  // F8 (2026-11-12) — THE HEALTH GATE: the friction report's burn
  // had a whole-film repair window's load+track outlast the 10s
  // read bound AND every salvage bound while the engine itself kept
  // working — the driver stood the wedged diagnosis, interrupted,
  // and abandoned the run row. /system_stats answers under that
  // starvation: an answering engine is ALIVE-but-busy, polling
  // resumes, and the run settles by its own truth (or its own
  // budget) — never by the read bound. Silence is the only
  // diagnosis that stands.
  it("an engine answering health under read contention is ALIVE — polling resumes, the run completes (F8)", async () => {
    let queueReads = 0;
    let historyReads = 0;
    const c = fakeClient({
      fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((resolve, reject) => {
          if (route.startsWith("/system_stats")) {
            resolve({ ok: true, json: async () => ({ devices: [] }) } as unknown as never);
            return;
          }
          if (route.startsWith("/history")) {
            historyReads++;
            if (historyReads === 1) {
              // the salvage read rides its (grown) bound and refuses —
              // the contention window outlasts it
              init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
              return;
            }
            // the resumed loop's verdict read: the run completed
            resolve({ ok: true, json: async () => historyBody ?? {} } as unknown as never);
            return;
          }
          queueReads++;
          if (queueReads === 1) {
            // the read bound fires here: the engine is starved
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
            return;
          }
          // the resumed poll: the starved window cleared
          resolve({
            ok: true,
            json: async () => ({ queue_running: [], queue_pending: [] }),
          } as unknown as never);
        }),
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 5_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        salvageRetrySleepMs: 5,
        healthBoundMs: 40,
      }),
    ).resolves.toBeTruthy();
    expect(queueReads).toBe(2);
    expect(historyReads).toBe(2);
  });
  it("a silent engine stands the loud diagnosis even when named — the gate never saves a wedged one (F8)", async () => {
    let interrupts = 0;
    const c = fakeClient({
      fetchApi: (_route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        }),
      interrupt: async () => { interrupts++; },
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 5_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        salvageRetrySleepMs: 5,
        healthBoundMs: 40,
      }),
    ).rejects.toThrow(/stopped answering its queue\/history reads/);
    expect(interrupts).toBe(1);
  });
  it("every salvage attempt refused stands the diagnosis loud (the close stays bounded)", async () => {
    const c = fakeClient({
      fetchApi: (_route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        }),
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 5_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 2,
        salvageRetrySleepMs: 5,
        healthBoundMs: 40,
      }),
    ).rejects.toThrow(/stopped answering its queue\/history reads/);
  });
  it("a refused interrupt never masks the cause (best-effort)", async () => {
    wireDeath = new ComfyError("stopped (interrupt delivered)");
    const c = fakeClient({ interrupt: async () => { throw new Error("interrupt refused"); } });
    await expect(waitTerminal(c, "p-1", Date.now() + 5000, () => false))
      .rejects.toThrow("stopped");
  });
});

describe("hookProgress (the additive tap)", () => {
  it("no report fold: no tap (null)", () => {
    expect(hookProgress(fakeClient(), "p-1", undefined)).toBeNull();
  });
  it("progress events fold value/max/node + activity", () => {
    progressHooks["progress"] = [];
    progressHooks["executing"] = [];
    progressHooks["progress_text"] = [];
    const seen: unknown[] = [];
    hookProgress(fakeClient(), "p-1", (u) => seen.push(u));
    progressHooks["progress"][0]({ value: 3, max: 10, node: "12" });
    expect(seen[0]).toMatchObject({ progress: { value: 3, max: 10, node: "12" }, activity: "sampling 3/10" });
    progressHooks["progress"][0]({ value: 1, max: null, node: null });
    expect(String((seen[1] as { activity: string }).activity)).toBe("sampling 1/?");
    progressHooks["progress"][0]({ value: "x" });
    progressHooks["progress_text"][0]({ nodeId: "12", text: "loading text encoder" });
    expect(seen[2]).toEqual({ activity: "loading text encoder" });
    progressHooks["progress_text"][0]({ nodeId: "12", text: "" });
    expect(seen.length).toBe(3);
  });
  it("executing events: foreign prompt filtered, nodeless dropped, own voiced", () => {
    progressHooks["progress"] = [];
    progressHooks["executing"] = [];
    progressHooks["progress_text"] = [];
    const seen: unknown[] = [];
    hookProgress(fakeClient(), "p-1", (u) => seen.push(u));
    // a FOREIGN prompt_id is filtered; an ABSENT prompt_id is not
    // prompt-specific — it rides; a nodeless event is silent
    progressHooks["executing"][0]({ prompt_id: "other", node: "5" });
    progressHooks["executing"][0]({ prompt_id: null, node: "6" });
    progressHooks["executing"][0]({ prompt_id: undefined, node: null });
    progressHooks["executing"][0]({ prompt_id: "p-1" });
    progressHooks["executing"][0]({ prompt_id: "p-1", node: "7" });
    expect(seen.length).toBe(3);
    // THE EXECUTION-START MARKER (B16) rides before the first own node
    expect(seen[0]).toEqual({ execution: "started" });
    expect((seen[1] as { activity: string }).activity).toBe("node 6");
    expect((seen[2] as { activity: string }).activity).toBe("node 7");
  });
  it("THE QUEUE-PHASE MARKERS (benchgen's defect sheet B16): execution_start folds the marker once for OUR prompt — a foreign prompt's start and every later start are silent", () => {
    progressHooks["progress"] = [];
    progressHooks["executing"] = [];
    progressHooks["progress_text"] = [];
    progressHooks["execution_start"] = [];
    const seen: unknown[] = [];
    const tap = hookProgress(fakeClient(), "p-1", (u) => seen.push(u));
    // THIS tap's handler: earlier arms seat taps they never unhook
    const onStart = progressHooks["execution_start"].at(-1) as (d: unknown) => void;
    onStart({ prompt_id: "other", timestamp: 1 }); // a foreign film's start: not ours
    expect(seen.length).toBe(0);
    expect(tap?.tapEvents()).toBe(0);
    onStart({ prompt_id: "p-1", timestamp: 2 });
    expect(seen).toEqual([{ execution: "started" }]);
    expect(tap?.tapEvents()).toBe(1);
    onStart({ prompt_id: "p-1", timestamp: 3 }); // a second start of ours: silent
    // the node after the start carries no second marker (this tap's
    // own executing handler)
    (progressHooks["executing"].at(-1) as (d: unknown) => void)({ prompt_id: "p-1", node: "9" });
    expect(seen.length).toBe(2);
    expect((seen[1] as { activity: string }).activity).toBe("node 9");
  });
  it("THE QUEUE-PHASE MARKERS (B16): an execution_start with no prompt_id is not prompt-specific — it rides, once", () => {
    const seen: unknown[] = [];
    hookProgress(fakeClient(), "p-1", (u) => seen.push(u));
    const onStart = progressHooks["execution_start"].at(-1) as (d: unknown) => void;
    onStart({ timestamp: 4 });
    onStart({ prompt_id: null, timestamp: 5 });
    expect(seen).toEqual([{ execution: "started" }]);
  });
  it("progress is prompt-scoped when the payload states its prompt_id (B16: a shared engine's foreign film never folds onto this run's tile)", () => {
    progressHooks["progress"] = [];
    const seen: unknown[] = [];
    const tap = hookProgress(fakeClient(), "p-1", (u) => seen.push(u));
    progressHooks["progress"][0]({ value: 3, max: 10, node: "12", prompt_id: "other" });
    expect(seen.length).toBe(0);
    expect(tap?.tapEvents()).toBe(0);
    progressHooks["progress"][0]({ value: 3, max: 10, node: "12", prompt_id: "p-1" });
    progressHooks["progress"][0]({ value: 4, max: 10, node: "12" });
    expect(seen.length).toBe(2);
    expect((seen[0] as { activity: string }).activity).toBe("sampling 3/10");
  });
  it("the unhook retires the tap", () => {
    progressHooks["progress"] = [];
    progressHooks["executing"] = [];
    progressHooks["progress_text"] = [];
    const seen: unknown[] = [];
    const startHooksBefore = progressHooks["execution_start"]?.length ?? 0;
    const unhook = hookProgress(fakeClient(), "p-1", (u) => seen.push(u));
    expect(
      progressHooks["progress"].length
        + progressHooks["executing"].length
        + progressHooks["progress_text"].length,
    ).toBe(3);
    expect(progressHooks["execution_start"].length).toBe(startHooksBefore + 1); // B16: the start event
    unhook?.();
    expect(progressHooks["progress"].length).toBe(0);
    expect(progressHooks["executing"].length).toBe(0);
    expect(progressHooks["progress_text"].length).toBe(0);
    expect(progressHooks["execution_start"].length).toBe(startHooksBefore);
    expect(seen.length).toBe(0);
  });
});

describe("the queue-phase markers (benchgen's defect sheet B16 — the poll side)", () => {
  it("the /queue read reports the prompt QUEUED once and RUNNING once, in order — the socket-less backstop", async () => {
    let reads = 0;
    rawWireSeam((route, init) => {
      if (route.startsWith("/queue")) {
        reads++;
        const body = reads === 1
          ? { queue_running: [], queue_pending: [{ prompt: ["x", "p-1"] }] }
          : reads === 2
            ? { queue_running: [{ prompt: ["x", "p-1"] }], queue_pending: [] }
            : { queue_running: [], queue_pending: [] };
        return Promise.resolve({ ok: true, json: async () => body });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ "p-1": { prompt: ["x", "p-1"], status: { completed: true } } }),
      });
    });
    const phases: string[] = [];
    try {
      const entry = await waitTerminal(fakeClient(), "p-1", Date.now() + 10_000, () => false, {
        onQueued: (): void => {
          phases.push("queued");
        },
        onExecutionStart: (): void => {
          phases.push("started");
        },
      });
      expect(entry["status"]).toEqual({ completed: true });
      expect(reads).toBeGreaterThanOrEqual(3);
    } finally {
      rawWireSeam(null);
    }
    expect(phases).toEqual(["queued", "started"]);
  });
  it("a prompt that starts at once (first read running) reports no queued phase", async () => {
    let reads = 0;
    const phases: string[] = [];
    rawWireSeam((route, init) => {
      if (route.startsWith("/queue")) {
        reads++;
        return Promise.resolve({
          ok: true,
          json: async () => (reads === 1
            ? { queue_running: [{ prompt: ["x", "p-1"] }], queue_pending: [] }
            : { queue_running: [], queue_pending: [] }),
        });
      }
      return Promise.resolve({
        ok: true,
        json: async () => ({ "p-1": { prompt: ["x", "p-1"], status: { completed: true } } }),
      });
    });
    try {
      await waitTerminal(fakeClient(), "p-1", Date.now() + 10_000, () => false, {
        onQueued: (): void => {
          phases.push("queued");
        },
        onExecutionStart: (): void => {
          phases.push("started");
        },
      });
    } finally {
      rawWireSeam(null);
    }
    expect(phases).toEqual(["started"]);
  });
});

describe("the engine-loss arm (roadmap §21: settle fast, never sit the deadline)", () => {
  const refused = (): Error =>
    Object.assign(new Error("connect ECONNREFUSED 127.0.0.1:8188"), { code: "ECONNREFUSED" });
  beforeEach(() => {
    resetWire();
    queueHasPrompt = false;
    historyBody = { "p-1": { prompt: ["x", "p-1"], status: { completed: true } } };
    mapVerdict = () => ({ kind: "completed" });
  });
  it("a dead engine settles LOUD with the sanctioned recovery (audit P-E3: the raw read THROWS — never a swallowed empty)", async () => {
    wireDeath = refused();
    localInterrupts = 0;
    const started = Date.now();
    const c = fakeClient();
    await expect(waitTerminal(c, "p-1", Date.now() + 60_000, () => false, { streak: 3, minMs: 0 }))
      .rejects.toThrow(/engine unreachable.*restart \+ rerun sanctioned/);
    expect(Date.now() - started).toBeLessThan(5000);
    expect(localInterrupts).toBeGreaterThan(0);
  });
  it("a lone transport failure then success never settles (transient tolerance)", async () => {
    let n = 0;
    const c = fakeClient({
      fetchApi: (route: string): Promise<unknown> => {
        n++;
        if (n === 1) return Promise.reject(refused());
        return Promise.resolve({
          ok: true,
          json: async () => (route.startsWith("/history")
            ? historyBody ?? {}
            : { queue_running: [], queue_pending: [] }),
        }) as unknown as Promise<never>;
      },
    });
    await expect(waitTerminal(c, "p-1", Date.now() + 5000, () => false, { streak: 3, minMs: 0 }))
      .resolves.toBeTruthy();
    expect(n).toBeGreaterThan(1);
  });
  it("a dead history read feeds the same streak", async () => {
    historyDeath = refused();
    const c = fakeClient();
    await expect(waitTerminal(c, "p-1", Date.now() + 5000, () => false, { streak: 2, minMs: 0 }))
      .rejects.toThrow(/engine unreachable/);
  });
  it("a sick engine (timeout, no transport code) keeps the generic voice — never the engine-loss settle", async () => {
    wireDeath = new Error("socket timed out");
    const c = fakeClient();
    await expect(waitTerminal(c, "p-1", Date.now() + 5000, () => false, { streak: 1, minMs: 0 }))
      .rejects.toThrow("socket timed out");
  });
});

describe("the stop probe (250ms tick)", () => {
  beforeEach(() => {
    resetWire();
    historyBody = { "p-1": { prompt: ["x", "p-1"], status: { completed: true } } };
  });
  it("a true shouldStop verdict rejects with the interrupt voice", async () => {
    const c = fakeClient();
    const p = waitTerminal(c, "p-1", Date.now() + 10000, () => true);
    // the probe fires within one 250ms tick
    await expect(p).rejects.toThrow("stopped (interrupt delivered)");
  });
});

describe("connect refused (progress never load-bearing)", () => {
  it("a refused socket stays silent — the tap still works", () => {
    const seen: unknown[] = [];
    progressHooks["progress"] = [];
    progressHooks["executing"] = [];
    progressHooks["progress_text"] = [];
    const c = fakeClient({ connect: () => Promise.reject(new Error("no ws")) });
    const unhook = hookProgress(c, "p-1", (u) => seen.push(u));
    expect(unhook).toBeTruthy(); // the hook exists even if connect refuses
    unhook?.();
  });
  it("the tap reports its own liveness: dead before the socket seats, alive after, dead on refusal (D11)", async () => {
    const live = hookProgress(fakeClient(), "p-1", () => {});
    expect(live?.tapAlive()).toBe(false); // the socket has not seated yet
    await Promise.resolve();
    await Promise.resolve();
    expect(live?.tapAlive()).toBe(true);
    live?.();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const dead = hookProgress(
        fakeClient({ connect: () => Promise.reject(new Error("no ws")) }),
        "p-1",
        () => {},
      );
      await Promise.resolve();
      await Promise.resolve();
      expect(dead?.tapAlive()).toBe(false);
      // THE VOICED TAP (D11): the refusal rides the lane log — never
      // silent again.
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("progress tap unavailable"),
        expect.anything(),
      );
      dead?.();
    } finally {
      warn.mockRestore();
    }
  });
  it("the tap counts folded engine events only — dropped events never count (D11)", () => {
    progressHooks["progress"] = [];
    progressHooks["executing"] = [];
    progressHooks["progress_text"] = [];
    const seen: unknown[] = [];
    const tap = hookProgress(fakeClient(), "p-1", (u) => seen.push(u));
    expect(tap?.tapEvents()).toBe(0);
    progressHooks["progress"][0]({ value: 3, max: 10, node: "12" });
    expect(tap?.tapEvents()).toBe(1);
    progressHooks["progress"][0]({ value: "x" }); // dropped: no number
    progressHooks["executing"][0]({ prompt_id: "other", node: "5" }); // dropped: foreign
    progressHooks["executing"][0]({ prompt_id: null, node: null }); // dropped: nodeless
    expect(tap?.tapEvents()).toBe(1);
    progressHooks["executing"][0]({ prompt_id: "p-1", node: "7" });
    progressHooks["progress_text"][0]({ nodeId: "7", text: "" }); // dropped: empty
    expect(tap?.tapEvents()).toBe(2);
    expect(seen.length).toBe(3); // the own node rode behind its execution-start marker (B16)
    progressHooks["progress_text"][0]({ nodeId: "7", text: "loading" });
    expect(tap?.tapEvents()).toBe(3);
    expect(seen.length).toBe(4);
    tap?.();
  });
  it("a non-Error refusal still voices (the warn's String() arm — D11)", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const tap = hookProgress(
        fakeClient({ connect: () => Promise.reject("hung up") }),
        "p-1",
        () => {},
      );
      await Promise.resolve();
      await Promise.resolve();
      expect(tap?.tapAlive()).toBe(false);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("progress tap unavailable"),
        "hung up",
      );
      tap?.();
    } finally {
      warn.mockRestore();
    }
  });
});

describe("executeSingle (the non-plugin face)", () => {
  beforeEach(() => {
    resetWire();
    queueHasPrompt = false;
    connectDeath = null;
    historyBody = { "p-1": { prompt: ["x", "p-1"], status: { completed: true } } };
  });
  it("rides the inner path, resolves the server, closes the client, clears active", async () => {
    closed = false;
    const r = await executeSingle(
      "/tmp/run-1",
      { timeout_s: 10 },
      {},
      { report: () => {} },
      "http://override:8188",
    );
    expect(r.promptId).toBe("p-1");
    expect(r.artifacts).toEqual(["/v1/assets/runs/run-1/out.png"]);
    expect((r.outputs as Record<string, unknown>)["prompt_id"]).toBe("p-1");
    expect((r.outputs as Record<string, unknown>)["image"]).toBeTruthy();
    expect(closed).toBe(true);
  });
  it("a synchronous throw from the progress tap still closes the client and clears active (audit M-S8 — the tap sits inside the fence)", async () => {
    closed = false;
    onThrows = true;
    try {
      await expect(
        executeSingle("/tmp/run-tap-died", { timeout_s: 10 }, {}, { report: () => {} }, "http://override:8188"),
      ).rejects.toThrow(/tap died/u);
      expect(closed).toBe(true);
      expect(activeCount()).toBe(0);
    } finally {
      onThrows = false;
    }
  });
  it("a slow run rides ticks with the DEFAULT no-stop verdict (the ?? closure runs)", async () => {
    // the mocked engine holds the prompt past one 250ms read tick
    // before completing: the probe's default false verdict must NOT
    // reject while the run is still queued.
    let reads = 0;
    rawWireSeam((route, init) => {
      reads++;
      if (route.startsWith("/queue") && reads >= 2) queueHasPrompt = false;
      return baseWire(route, init);
    });
    try {
      const r = await executeSingle("/tmp/run-slow", {}, {}, {});
      expect(r.promptId).toBe("p-1");
      expect(reads).toBeGreaterThanOrEqual(2);
    } finally {
      rawWireSeam(null);
    }
  });
  it("an empty override falls to the CONFIG-RESOLVED server (the walls audit's H3 — `expect(true)` proved nothing)", async () => {
    // The old arm ran the call and asserted true: an empty override
    // passed VERBATIM to the SDK (or the config resolution was
    // dropped) and the arm stayed green. The transport mock's own
    // receipt is the oracle: the server the seat handed the SDK must
    // be the config's endpoint, never the empty string.
    serverSeen.length = 0;
    await executeSingle("/tmp/run-2", {}, {}, {}, "");
    expect(serverSeen.length, "the transport was constructed").toBeGreaterThan(0);
    for (const server of serverSeen) {
      expect(server, "the empty override never reached the SDK verbatim").not.toBe("");
    }
    // and a NON-empty override DOES reach it (the other half: the
    // receipt is live, not a formality)
    serverSeen.length = 0;
    await executeSingle("/tmp/run-3", {}, {}, {}, "http://override:8188");
    expect(serverSeen).toContain("http://override:8188");
  });
  it("carries a non-empty engine qvoice path into the result", async () => {
    qvoicePath = "/mnt/data/models/audio/voices/demo.qvoice";
    try {
      const r = await executeSingle("/tmp/run-qvoice", {}, {}, {}, "http://override:8188");
      expect((r.outputs as Record<string, unknown>)["qvoice_path"]).toBe(qvoicePath);
    } finally {
      qvoicePath = "";
    }
  });
  it("stamps the engine's loudness reading onto the outputs (the MeliteLoudness receipt seat)", async () => {
    loudReading = { loudness_lufs: -20.0, peak_db: -16.3 };
    try {
      const r = await executeSingle("/tmp/run-loud", {}, {}, {}, "http://override:8188");
      expect((r.outputs as Record<string, unknown>)["loudness"]).toEqual(loudReading);
    } finally {
      loudReading = null;
    }
  });
  it("stamps the voice freshness receipt onto the outputs (the loudness sibling — reused_existing never thrown away again)", async () => {
    freshReading = { reused_existing: false, voice_file: "tide_meter_14_harbour_watchman_2.qvoice" };
    try {
      const r = await executeSingle("/tmp/run-fresh", {}, {}, {}, "http://override:8188");
      expect((r.outputs as Record<string, unknown>)["voice_freshness"]).toEqual(freshReading);
    } finally {
      freshReading = null;
    }
  });
  it("a seated tap that folded nothing marks the run replay-suspect (D11 — the memo'd-output verdict)", async () => {
    // the mocked engine completes with NO ws events at all: the
    // verdict must read suspect, never clean-by-silence.
    const r = await executeSingle(
      "/tmp/run-replay",
      { timeout_s: 10 },
      {},
      { report: () => {} },
      "http://override:8188",
    );
    expect(r.promptId).toBe("p-1");
    expect(r.replaySuspect).toBe(true);
  });
  it("one folded engine event clears the replay verdict (D11 — execution voiced itself)", async () => {
    // the event arrives MID-RUN: the seam fires the tap's newest
    // progress hook on the first queue read, before settlement.
    progressHooks["progress"] = [];
    progressHooks["executing"] = [];
    progressHooks["progress_text"] = [];
    let fired = false;
    rawWireSeam((route, init) => {
      if (!fired) {
        fired = true;
        progressHooks["progress"][0]({ value: 1, max: 2, node: "1" });
      }
      return baseWire(route, init);
    });
    try {
      const r = await executeSingle(
        "/tmp/run-voiced",
        { timeout_s: 10 },
        {},
        { report: () => {} },
        "http://override:8188",
      );
      expect(fired).toBe(true);
      expect(r.replaySuspect).toBe(false);
    } finally {
      rawWireSeam(null);
    }
  });
  it("a dead tap withholds the verdict on the single path too (D11 — silence without a witness is never a claim)", async () => {
    // the socket refuses, the run still settles on the polls
    // (progress is never load-bearing — proven here, not assumed),
    // and the verdict stays down: a dead tap never suspects.
    connectDeath = new Error("no ws");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const r = await executeSingle(
        "/tmp/run-dead-tap",
        { timeout_s: 10 },
        {},
        { report: () => {} },
        "http://override:8188",
      );
      expect(r.promptId).toBe("p-1");
      expect(r.replaySuspect).toBe(false);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("progress tap unavailable"),
        expect.anything(),
      );
    } finally {
      warn.mockRestore();
    }
  });
});

describe("executeSingle × THE VRAM HEADROOM GATE (the prevent-oom law, 2026-10-23)", () => {
  const MB = 1024 * 1024;
  const stats = (freeMb: number): unknown => ({
    devices: [{ name: "cuda:0", vram_total: 25_600 * MB, vram_free: freeMb * MB }],
  });
  beforeEach(() => {
    resetWire();
    queueHasPrompt = false;
    connectDeath = null;
    historyBody = { "p-1": { prompt: ["x", "p-1"], status: { completed: true } } };
    vramStatsQueue = [];
    vramStatsFallback = stats(20_000);
    vramStatsCalls = 0;
    vramFreeBodies.length = 0;
    submitCalls = 0;
  });
  it("no vram_budget_mb knob: the gate stays silent — getSystemStats never called, the run submits (back-compat law)", async () => {
    const r = await executeSingle("/tmp/run-no-vram", { timeout_s: 10 }, {}, {}, "http://override:8188");
    expect(r.promptId).toBe("p-1");
    expect(vramStatsCalls).toBe(0);
    expect(vramFreeBodies).toHaveLength(0);
  });
  it("a declared budget headroom proves: the run submits, /free never fired", async () => {
    const r = await executeSingle(
      "/tmp/run-vram-ok",
      { timeout_s: 10, vram_budget_mb: 15500 },
      {},
      {},
      "http://override:8188",
    );
    expect(r.promptId).toBe("p-1");
    expect(vramFreeBodies).toHaveLength(0);
    expect(submitCalls).toBe(1);
  });
  it("a budget the engine cannot prove REFUSES BEFORE SUBMIT — queuePrompt never reached, /free NEVER fired (ComfyUI manages VRAM auto; the estate never evicts)", async () => {
    vramStatsFallback = stats(9_000);
    await expect(
      executeSingle("/tmp/run-vram-refuse", { timeout_s: 10, vram_budget_mb: 15500 }, {}, {}, "http://override:8188"),
    ).rejects.toThrow(/refusing rather than OOM at run time.*9000 MiB free.*15500 MiB/s);
    expect(submitCalls, "the refusal fires BEFORE the engine queues anything").toBe(0);
    expect(vramFreeBodies, "the never-evicts law").toHaveLength(0);
  });
});

describe("THE KILL IS NAMED (defect board D-17, 2026-11-18: 'An out-of-memory kill is reported to the caller as a read timeout' — run-9d147f6fc37e, 46.1 GB peak, journal oom-kill / status=9/KILL, caller saw 'stopped answering its queue/history reads')", () => {
  // The burn's shape: the queue/history reads RIDE their bound while
  // the engine dies (swapping starves the reads first), every salvage
  // re-read refuses too, and the health probe then meets a port that
  // REFUSES outright — the process is gone. The old message named the
  // reader; the cure names the cause and the lever.
  const hangUntilAbort = (init?: { signal?: AbortSignal }): Promise<unknown> =>
    new Promise((_resolve, reject) => {
      // never settles on its own — only the read bound's abort
      // rejects it (the harness mirror of a starved read)
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
    });

  it("a refused port after the bound names the kill, the journal's words, and the less-work levers", async () => {
    const c = fakeClient({
      fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> => {
        if (route.startsWith("/system_stats")) {
          return Promise.reject(new Error("connect ECONNREFUSED 127.0.0.1:8188"));
        }
        return hangUntilAbort(init);
      },
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 60_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        healthBoundMs: 40,
      }),
    ).rejects.toThrow(
      /ENGINE UNIT-DOWN.*stopped answering its queue\/history reads.*REFUSES connections — the process has died.*oom-kill \/ status=9\/KILL.*THE UNIT FIRST: a fresh engine boot.*LESS WORK PER GENERATION — shorter windows, fewer armed arms, a lower resolution tier/s,
    );
  });

  it("a silent engine (not even a refusal) names the wedge — the levers ride the same sentence", async () => {
    const c = fakeClient({
      fetchApi: (_route: string, init?: { signal?: AbortSignal }): Promise<unknown> => hangUntilAbort(init),
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 60_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        healthBoundMs: 40,
      }),
    ).rejects.toThrow(
      /ENGINE UNIT-DOWN.*wedged or swapping to death.*THE UNIT FIRST: a fresh engine boot.*LESS WORK PER GENERATION — shorter windows, fewer armed arms, a lower resolution tier/s,
    );
  });

  // The host figures come from /proc/meminfo — a Linux-only read. On
  // macOS/Windows the clause cannot exist, so the arm self-skips there
  // (the estate's host-fact self-skip law); it still fires on every
  // Linux seat, where the estate actually runs.
  const HAS_PROC_MEMINFO = existsSync("/proc/meminfo");
  it.skipIf(!HAS_PROC_MEMINFO)("D-35: the refusal reports the ENGINE event with the host swap reading — the unit lever BEFORE the doc lecture", async () => {
    // The board burn (run-52ef3b0f106c): an engine up 2.4 days died
    // under 56 GB of host swap and the caller got the memory
    // lecture — then fixed it with comfy_manage launch, exactly the
    // lever the message never named. The refusal now leads with the
    // unit-down state and the host's own figures (/proc/meminfo —
    // the board's "available is the only honest headroom").
    const c = fakeClient({
      fetchApi: (_route: string, init?: { signal?: AbortSignal }): Promise<unknown> =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        }),
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 60_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        healthBoundMs: 40,
      }),
    ).rejects.toThrow(
      /ENGINE UNIT-DOWN:.*host: (swap .+ GB used)?.*available .+ GB \(the honest headroom\).*comfy_manage launch/s,
    );
  });

  it("the wait is voiced on the lane log: how long the diagnosis stood and what /system_stats said", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const c = fakeClient({
        fetchApi: (_route: string, init?: { signal?: AbortSignal }): Promise<unknown> => hangUntilAbort(init),
      } as Partial<Record<string, unknown>>);
      await expect(
        waitTerminal(c, "p-1", Date.now() + 60_000, () => false, {
          readBoundMs: 40,
          salvageAttempts: 1,
          healthBoundMs: 40,
        }),
      ).rejects.toThrow(/stopped answering its queue\/history reads/);
      const voiced = warn.mock.calls.map((args) => String(args[0])).join("\n");
      expect(voiced).toMatch(/read-bound diagnosis stood after \d+ms of refused reads/);
      expect(voiced).toMatch(/1 salvage re-reads \+ the \/system_stats health probe — \/system_stats said nothing/);
    } finally {
      warn.mockRestore();
    }
  });

  // ── THE HOST FIGURES' ARMS (the D-35 reading's every face): the
  //    /proc/meminfo seam rides the staged fs mock — a host that
  //    publishes nothing, a read that fails, and swap under half each
  //    get an honest sentence, never a fabricated figure. ──
  const dyingEngine = (): Client =>
    fakeClient({
      // the queue/history reads hang to their bound (the wedged read);
      // /system_stats refuses outright — the dead process's shape.
      fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> => {
        if (route.startsWith("/system_stats")) {
          return Promise.reject(new Error("connect ECONNREFUSED 127.0.0.1:8188"));
        }
        return hangUntilAbort(init);
      },
    } as Partial<Record<string, unknown>>);

  it("a host that publishes no meminfo figures omits the host line — the refusal never fabricates", async () => {
    meminfoStaging.text = "MemTotal:       32758612 kB\n";
    try {
      const err = await waitTerminal(dyingEngine(), "p-1", Date.now() + 60_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        healthBoundMs: 40,
      }).then(
        (): Error => { throw new Error("the wait settled — the diagnosis never stood"); },
        (e: unknown) => e as Error,
      );
      expect(err.message).toMatch(/ENGINE UNIT-DOWN.*THE UNIT FIRST: a fresh engine boot/s);
      expect(err.message).not.toMatch(/host:/);
      expect(err.message).not.toMatch(/the honest headroom/);
    } finally {
      meminfoStaging.text = null;
    }
  });

  it("a failed meminfo read degrades to the same host-less refusal — the error path never throws", async () => {
    meminfoStaging.fail = true;
    try {
      const err = await waitTerminal(dyingEngine(), "p-1", Date.now() + 60_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        healthBoundMs: 40,
      }).then(
        (): Error => { throw new Error("the wait settled — the diagnosis never stood"); },
        (e: unknown) => e as Error,
      );
      expect(err.message).toMatch(/ENGINE UNIT-DOWN.*THE UNIT FIRST: a fresh engine boot/s);
      expect(err.message).not.toMatch(/host:/);
    } finally {
      meminfoStaging.fail = false;
    }
  });

  it("swap under half speaks used GBs without the stale-whitespace voice", async () => {
    meminfoStaging.text = [
      "MemTotal:       32758612 kB",
      "SwapTotal:       8388608 kB",
      "SwapFree:        7864320 kB",
      "MemAvailable:   24117248 kB",
      "",
    ].join("\n");
    try {
      const err = await waitTerminal(dyingEngine(), "p-1", Date.now() + 60_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        healthBoundMs: 40,
      }).then(
        (): Error => { throw new Error("the wait settled — the diagnosis never stood"); },
        (e: unknown) => e as Error,
      );
      expect(err.message).toMatch(/host: swap 0\.5\/8\.0 GB used, available 23\.0 GB \(the honest headroom\)/);
      expect(err.message).not.toMatch(/over half/);
    } finally {
      meminfoStaging.text = null;
    }
  });

  it("a policy that states no salvage/health knobs rides the defaults — the lane log voices the standing attempt count", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await expect(
        waitTerminal(dyingEngine(), "p-1", Date.now() + 60_000, () => false, {
          readBoundMs: 40,
          salvageRetrySleepMs: 1, // only the two unstated knobs ride their defaults
        }),
      ).rejects.toThrow(/ENGINE UNIT-DOWN.*REFUSES connections — the process has died/s);
      const voiced = warn.mock.calls.map((args) => String(args[0])).join("\n");
      expect(voiced).toMatch(/3 salvage re-reads \+ the \/system_stats health probe — \/system_stats said nothing/);
    } finally {
      warn.mockRestore();
    }
  });

  it("a busy engine still resumes — the named-kill arm never fires on a live one (the F8 control)", async () => {
    // /system_stats answers (alive-but-busy) while the queue read
    // rides its bound once: polling resumes, the run settles.
    let reads = 0;
    const c = fakeClient({
      fetchApi: (route: string, init?: { signal?: AbortSignal }): Promise<unknown> => {
        if (route.startsWith("/system_stats")) {
          return Promise.resolve({ ok: true, json: async () => ({}) } as unknown as never);
        }
        reads++;
        if (reads === 1) return hangUntilAbort(init);
        return Promise.resolve({
          ok: true,
          json: async () => ({ queue_running: [], queue_pending: [], "p-1": { status: "completed" } }),
        } as unknown as never);
      },
    } as Partial<Record<string, unknown>>);
    await expect(
      waitTerminal(c, "p-1", Date.now() + 60_000, () => false, {
        readBoundMs: 40,
        salvageAttempts: 1,
        healthBoundMs: 500,
      }),
    ).resolves.toBeTruthy();
  });
  it("an engine 4xx on submit surfaces the engine dialect (type + details, then a string error) — never the bare status line", async () => {
    submitDeath = Object.assign(new Error("Endpoint Bad Request (400)"), {
      status: 400,
      json: {
        error: { type: "prompt_outputs_failed_validation", details: "Prompt outputs failed validation" },
        node_errors: {
          "7": { class_type: "EmptyLatentImage", errors: [{ message: "value 4096 greater than max 2048", details: "" }] },
        },
      },
    });
    try {
      await expect(
        executeSingle("/tmp/run-exec-4xx-object", { timeout_s: 10 }, {}, {}, "http://override:8188"),
      ).rejects.toThrow(/the engine refused the prompt — HTTP 400: prompt_outputs_failed_validation; Prompt outputs failed validation/);
    } finally {
      submitDeath = null;
    }

    submitDeath = Object.assign(new Error("Endpoint Bad Request (400)"), {
      status: 400,
      json: { error: "prompt invalidation failed" },
    });
    try {
      await expect(
        executeSingle("/tmp/run-exec-4xx-string", { timeout_s: 10 }, {}, {}, "http://override:8188"),
      ).rejects.toThrow(/the engine refused the prompt — HTTP 400: prompt invalidation failed/);
    } finally {
      submitDeath = null;
    }
  });
});
