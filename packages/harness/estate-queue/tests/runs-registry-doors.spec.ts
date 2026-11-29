// @contract flows-bench-unwired-spell-voice
// @contract flows-card-press-names-its-row
// @contract flows-one-press-one-card
// @contract flows-param-overlay-twin
// @contract flows-runs-raw-inline-card-compose
// @contract flows-stamp-back-confirmation
// @contract cards-restore-outcome-carry
// runs-registry-doors.spec.ts — the runs seat, list, validate, status + stop: split from runs-registry.spec.ts
// (pure move — zero test-content change; the queue core is real,
// the card registry rides a structural fake).
import { describe, it, afterEach, beforeEach, beforeAll, vi } from "vitest";
import { LifecycleLatch } from "../src/lifecycleLatch.ts";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Context, Service } from "@deepseek-ai/cordis";
import { RemoteError } from "@deepseek-ai/dsh-typert-protocol";
import { ComfyUIHostService } from "@melite/comfyui-cordis";
import type { FlowResult, MergeRow, EngineJson } from "@melite/comfyui-cordis";
import { DECL as ANNY_DECL } from "../../../models/anny/src/index.ts";
import { DECL as FIT_DECL } from "../../../models/fit/src/index.ts";
import { DECL as SKIN_DECL } from "../../../models/skin/src/index.ts";
import { RunsRuntimeService, benchWiring, withStageReports, sidecarReaderFor } from "../src/runsRegistry.ts";
import { EnginesService } from "@melite/engine-contract";
import { QueueCore } from "../src/queue.ts";
import { CardArmError } from "../src/cardsRegistry.ts";
import { admissionRefusal, liftStanza } from "../src/cardsCompose.ts";
import { liftCardParams } from "../src/cardsVariant.ts";
import type { RunRecord, RunStageRow } from "../src/runsTypes.ts";
import type { RunId } from "../src/queueCore.ts";
import { FlowsSeatService, linkedStage, plainStage } from "../src/flowsData.ts";
import { draftIdOf } from "@melite/contracts/benchStage";
import { installLaneStoreOverlay } from "../../../../tests/helpers/lane-store-overlay.ts";

// THE HERMETIC STORE (the 2026-11-14 cold-split class, second seat):
// the FakeEngine compose arms below expect `completed` — the claim
// probe re-runs the REAL gate against whatever root the process
// holds, and a cold runner (or a leaked endpoint/root from a prior
// file sharing this fork) strands the weights the gate names. The
// operator's full store masked the leak green for a month. The
// overlay seeds every declared row the walk can resolve (idempotent
// per process); the stranded-dir probes below still strand — they
// set their OWN root inside the test and restore around it.
beforeAll(async () => {
  await import("../../../../tests/helpers/boot-models.ts");
  installLaneStoreOverlay();
});

let TMP = "";
afterEach(async () => {
  if (TMP !== "") {
    for (const d of TMP.split(":")) {
      // a run-seat writer can still be appending when the sweep
      // walks the tree (the battery's parallel load makes the
      // window real): ENOTEMPTY is a race, not a leak — one
      // retry after a tick, then the failure stands loud
      try {
        rmSync(d, { recursive: true, force: true });
      } catch {
        await new Promise((r) => setTimeout(r, 50));
        rmSync(d, { recursive: true, force: true });
      }
    }
    TMP = "";
  }
});
const tmp = (): string => {
  const d = mkdtempSync(join(tmpdir(), "runs-seat-"));
  TMP = TMP === "" ? d : TMP + ":" + d;
  return d;
};
const sig = (): AbortSignal => new AbortController().signal;
const dead = (): AbortSignal => {
  const c = new AbortController();
  c.abort();
  return c.signal;
};

interface Seat {
  svc: RunsRuntimeService;
  core: QueueCore;
  state: string;
  cards: Record<string, (...args: never[]) => unknown>;
}

/** The models seat as a real cordis Service: ctx.get resolves only
 *  injector-registered services, so the fake must mount the same
 *  way the lane's real ModelsService does. Serves the three DECLs
 *  the character flow's hops compose from. */
class ModelsSeatFake extends Service {
  constructor(ctx: Context) {
    super(ctx, "models");
  }
  allDecls(): unknown[] {
    return [ANNY_DECL, FIT_DECL, SKIN_DECL];
  }
}

const seat = (
  cardOver: Record<string, (...args: never[]) => unknown> = {},
  d1Doc: Record<string, unknown> = {},
): Seat => {
  const state = tmp();
  const ctx = new Context();
  new FlowsSeatService(ctx);
  const core = new QueueCore();
  // THE ROOTS MANIFEST (J12): config-named call data — own root
  // first, then whatever extras the withMaker rig arms below (the
  // retired MELITE_STATE_ROOTS env seam's stand-in).
  (ctx as unknown as { queue: unknown }).queue = {
    lifecycleLatch: new LifecycleLatch(),
    core,
    stateRoot: state,
    get stateRoots(): string[] { return [state, ...MAKER_EXTRAS]; },
  };
  // THE FAMILIES SEAT (the atom vocabulary, stroke 4): the
  // character flow's body hop is a fromFlow link into the anny
  // family's estimate stage, so the flow shim's compose reads the
  // context's models service. The fake rides a real cordis Service
  // (ctx.get resolves only injector-registered services) and serves
  // the real anny/fit/skin DECLs (their declared actions), no
  // engine, no facts file.
  new ModelsSeatFake(ctx);
  (ctx as unknown as { draftsRemote: unknown }).draftsRemote = {
    get: async (id: string): Promise<unknown> => {
      if (id === "d1") return d1Doc;
      if (id === "boom") throw new Error("transport down");
      throw new RemoteError("draft/not-found", "no doc", { draftId: id });
    },
  };
  const cards: Record<string, (...args: never[]) => unknown> = {
    // The validate arm now passes the seat's registry into the
    // inline compile (the cardGate wire, 2026-09-13): the pin
    // sweep reads objectInfo (null = the fail-open empty pin set,
    // the door's absent-pin degrade) and card= stages read
    // defsSync.
    //
    // CARD STAGES RIDE THESE FLOWS (the atom vocabulary, stroke 3 —
    // the flow-system stroke): the character flow's z-image stages,
    // garment stage, and rig hop are card= stages,
    // so the structural fake serves those cards and their family
    // rows. The fake stays structural — no engine, no facts file, no
    // compose.
    objectInfo: (): unknown => null,
    defsSync: (): unknown =>
      new Map([
        [
          "image-gen",
          {
            id: "image-gen",
            boarded: ["krea-2", "z-image", "anima", "qwen-img-21"],
            flowKinds: { inputs: {}, outputs: { default: "image" }, requiresModel: true },
            // the card gate walks the card's own schema over the
            // stage params (the wire-coercion seat); the structural
            // fake admits the body verbatim — the real card's schema
            // is exercised by the card's own suite, not here
            schema: (v: unknown): unknown => v,
          },
        ],
        [
          // image-edit rides the same bench docs as image-gen (every
          // two-stage tolerance bench wires s_0.default into s_1's
          // input_images) — the one-table cure (2026-11-01) reads the
          // card's declared table at compose time, so the fake serves
          // it the way the real registry does: the input port the
          // wires feed and the output channel the judge checks.
          "image-edit",
          {
            id: "image-edit",
            boarded: [],
            requiresModel: false,
            flowKinds: { inputs: { input_images: "image" }, outputs: { default: "image" }, requiresModel: false },
            schema: (v: unknown): unknown => v,
          },
        ],
        [
          "img-to-mesh",
          {
            id: "img-to-mesh",
            boarded: ["pixal3d", "trellis2-native"],
            flowKinds: { inputs: { input_image: "image" }, outputs: { default: "mesh" }, requiresModel: true },
            schema: (v: unknown): unknown => v,
          },
        ],
        [
          "rig",
          {
            id: "rig",
            boarded: [],
            // top-level requiresModel (the cardGate's read — pure-tool
            // cards skip the {model:} demand)
            requiresModel: false,
            flowKinds: { inputs: { mesh_glb: "mesh" }, outputs: { default: "mesh" }, requiresModel: false },
            schema: (v: unknown): unknown => v,
          },
        ],
      ]),
    modelFacts: (): unknown => ({
      "z-image": {
        id: "z-image",
        family: "z-image",
        card: "image-gen",
        defaults: {},
        lane_inputs: {},
        variants: [],
        variant_groups: [],
        outputs: [],
        mods: [],
      },
      pixal3d: {
        id: "pixal3d",
        family: "pixal3d",
        card: "img-to-mesh",
        defaults: {},
        lane_inputs: {},
        variants: [],
        variant_groups: [],
        outputs: [],
        mods: [],
      },
    }),
    resolveCardFamily: (mid: unknown): unknown => mid,
    modelMids: (): unknown => new Set<string>(),
    // the card-aware resolve voice (2026-10-08): the decls table
    // answers whether a refused mid is a CARD (empty here — the
    // ghost stays a catalog miss).
    cardDecls: (): unknown => ({}),
    composeValidateCard: async (): Promise<unknown> => null,
    // the validate walk primes the engine itself; this fake answers
    // "primed" so the walk proceeds to phase1 (both are real methods
    // on CardRegistryService — the walk no longer guards a seat that
    // might lack them).
    primeObjectInfo: async (): Promise<boolean> => true,
    // The validate walk DOES reach phase1 for a card= stage (that is
    // the one-admission law: a green compile is not a runnable
    // promise). This fake used to be a tripwire that no test crossed;
    // a test that supplies `phase1Card` through cardOver overrides
    // this, and a test that does not is not exercising a card stage.
    phase1Card: async (): Promise<unknown> => ({}),
    phase2Card: async (): Promise<unknown> => {
      throw new Error("unreached phase2");
    },
    // J12: the dangling sweep's call data — the seat's manifest
    // getter, same shape the queue seat above carries.
    stateRoots: (): string[] => [state, ...MAKER_EXTRAS],
    ...cardOver,
  };
  (ctx as unknown as { cardRegistry: unknown }).cardRegistry = cards;
  const svc = new RunsRuntimeService(ctx as unknown as Context);
  return { svc, core, state, cards };
};

const inlineBody = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  draft_id: "d1",
  test: false,
  flow_inline: { id: "x", stages: [{ id: "s", engine: "comfyui", outputs: { out: "image" } }] },
  ...over,
});

const settleWait = async (s: Seat, runId: string): Promise<RunRecord> => {
  for (let i = 0; i < 500; i++) {
    const row = s.core.runs.get(runId) as RunRecord | undefined;
    if (row !== undefined && row.status !== "queued" && !s.svc.pumping) return row;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error("pump never settled " + runId);
};

/** One macrotask boundary: every microtask already queued has run, so
 *  a start() issued before this has passed its awaits up to the held
 *  engine seat — the ordered-setup step the press walls need. */
const flush = (): Promise<void> => new Promise((r) => setImmediate(r));

/** The engine seat as a cordis-registered subclass (needComfyUI
 *  instanceof-gates the host service — a structural fake cannot
 *  cross; the override scripts executeFlow/stop per test). */
class FakeEngine extends ComfyUIHostService {
  stops: string[] = [];
  stopFails = false;
  onFlow: (
    rows: MergeRow[],
    runDir: string,
    inputNames: Record<string, Record<string, string>>,
    initials: Record<string, EngineJson>,
    opts: { shouldStop?: () => boolean; report?: (updates: Record<string, EngineJson>) => void },
  ) => Promise<FlowResult> = async (rows) => ({
    stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])),
    promptId: "p",
  });
  constructor(ctx: Context) {
    super(ctx as unknown as never, {});
  }
  override executeFlow(
    rows: MergeRow[],
    runDir: string,
    inputNames: Record<string, Record<string, string>>,
    initials: Record<string, EngineJson>,
    opts: { shouldStop?: () => boolean; report?: (updates: Record<string, EngineJson>) => void } = {},
  ): Promise<FlowResult> {
    return this.onFlow(rows, runDir, inputNames, initials, opts);
  }
  override async stopForRunDir(runDir: string): Promise<void> {
    this.stops.push(runDir);
    if (this.stopFails) throw new Error("interrupt refused");
  }
}

const WF = { workflow: { "1": { class_type: "UNETLoader", inputs: {} } } };

const engineSeat = (s: Seat): FakeEngine => {
  const ctx = (s.svc as unknown as { ctx: Context }).ctx;
  const engine = new FakeEngine(ctx);
  return engine;
};

const remote = async (fn: () => Promise<unknown>): Promise<RemoteError> => {
  try {
    await fn();
  } catch (e) {
    assert.ok(e instanceof RemoteError, "a RemoteError, got " + String(e));
    return e as RemoteError;
  }
  throw new Error("never threw");
};

/** The model-door seat with a phase1/2 compose pair: the graph rides
 *  verbatim (the wall sweeps it). Module-scope so the door walls and
 *  the wired-bench law walls share ONE seat shape. */
const modelDoorSeat = (
  graph: Record<string, unknown>,
  d1Doc: Record<string, unknown> = {},
): Seat =>
  seat(
    {
      modelFacts: (): unknown => ({ m1: {} }),
      resolveCardFamily: (): unknown => "m1",
      modelMids: (): unknown => new Set<string>(),
      phase1Card: async (): Promise<unknown> => ({ skeleton: "edit", card: "image-edit" }),
      phase2Card: async (): Promise<unknown> => ({
        graph,
        outputs: {},
        outputNodes: {},
      }),
    },
    d1Doc,
  );

/** The withMaker rig's manifest extras (the retired env seam's
 *  stand-in: the queue seat's stateRoots getter folds these in). */
let MAKER_EXTRAS: string[] = [];

describe("list", () => {
  // THE DRAFTS-SEAT DEGRADE LAWS (audits N-S3/N-S4, 2026-10-22):
  // a transient drafts outage never lies — the start arm STAMPS the
  // missing bench snapshot on the row, and a caller abort mid-probe
  // cancels the list instead of serving blanked draft_ids.
  it("a bench-doc read failure after a positive probe stamps the warning on the row (audit N-S3)", async () => {
    const s = seat();
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    let reads = 0;
    (ctx as unknown as { draftsRemote: unknown }).draftsRemote = {
      get: async (id: string): Promise<unknown> => {
        reads += 1;
        if (reads === 1 && id === "d1") return { stages: [] }; // the probe answers (content never rides — the next read is the one under test)
        throw new Error("transport down"); // the bench read that follows fails
      },
    };
    const ans = await s.svc.start(inlineBody(), sig());
    const row = s.core.runs.get(ans.run_id) as { warnings?: string[] } | undefined;
    assert.ok(row !== undefined, "the run registered");
    const warnings = Array.isArray(row.warnings) ? row.warnings : [];
    assert.ok(
      warnings.some((w) => /bench snapshot read failed/.test(w)),
      "the row names the absent bench snapshot: " + JSON.stringify(warnings),
    );
  });

  it("a caller abort mid-draft-probe cancels the list (audit N-S4 — never blanked draft_ids)", async () => {
    const s = seat();
    mkdirSync(join(s.state, "output", "run-abortprobe"), { recursive: true });
    writeFileSync(
      join(s.state, "output", "run-abortprobe", "_flow.json"),
      JSON.stringify({ status: "completed", draft_id: "d1", pipeline: "flow_inline" }),
    );
    const c = new AbortController();
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    (ctx as unknown as { draftsRemote: unknown }).draftsRemote = {
      get: (_id: string, signal: AbortSignal): Promise<unknown> => {
        signal.throwIfAborted();
        return new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        });
      },
    };
    const pending = s.svc.list("10", c.signal);
    c.abort(new Error("caller went"));
    await assert.rejects(pending, /caller went/);
  });

  it("ghost drafts ride the probe's false road (never a loud list)", async () => {
    const s = seat();
    mkdirSync(join(s.state, "output", "run-ghost"), { recursive: true });
    writeFileSync(
      join(s.state, "output", "run-ghost", "_flow.json"),
      JSON.stringify({ status: "completed", draft_id: "ghost", pipeline: "flow_inline" }),
    );
    const listed = await s.svc.list("10", sig());
    assert.equal(listed.count, 1);
    assert.equal(listed.runs.length, 1);
  });

  it("aborts, refuses junk limits (py int rides), and serves the roots", async () => {
    const s = seat();
    await assert.rejects(s.svc.list("10", dead()));
    assert.equal((await remote(() => s.svc.list("x", sig()))).code, "runs/invalid-request");
    const ans = await s.svc.start(inlineBody(), sig());
    await settleWait(s, ans.run_id);
    const listed = await s.svc.list("1_0", sig());
    assert.equal(listed.count, 1);
    assert.equal((listed.runs[0] as Record<string, unknown>)["run_id"], ans.run_id);
  });
});

describe("press idempotency (audit N-E1)", () => {
  it("a replayed press_key answers the FIRST run — no second mint, no second enqueue", async () => {
    const s = seat();
    const first = await s.svc.start(inlineBody({ press_key: "press-aaaa-bbbb" }), sig());
    const orderAfterFirst = s.core.order.length;
    const replay = await s.svc.start(inlineBody({ press_key: "press-aaaa-bbbb" }), sig());
    assert.equal(replay.run_id, first.run_id);
    assert.equal(s.core.order.length, orderAfterFirst);
    await settleWait(s, first.run_id);
  });

  it("THE ROW MIRROR (audit S-S7): cap eviction of a STILL-LIVE press answers its own replay — never a second mint beside the live original", async () => {
    const s = seat();
    // hold the engine: the first run stays RUNNING at its engine call
    // while 70 newer presses age its key out of the process map
    let release: (() => void) | undefined;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    engineSeat(s).onFlow = (rows) => gate.then(() => ({ stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])), promptId: "p" }));
    const first = await s.svc.start(inlineBody({ press_key: "press-held-key" }), sig());
    for (let i = 0; i < 70; i++) {
      await s.svc.start(inlineBody({ press_key: "press-noise-" + String(i).padStart(3, "0") }), sig());
    }
    // the map has aged the held key out (cap 64, 70 newer) — the
    // replay must still answer the FIRST run via the row mirror
    const replay = await s.svc.start(inlineBody({ press_key: "press-held-key" }), sig());
    assert.equal(replay.run_id, first.run_id, "the row mirror answers past the cap");
    release?.();
    for (const id of s.core.order) await settleWait(s, id);
  });

  it("THE CONCURRENT PRESS (the double-mint cure): two starts racing on ONE key answer one run — one mint, one enqueue", async () => {
    const s = seat();
    // hold the engine so the first mint is still IN FLIGHT (between
    // the reservation and rememberPress) when the twin arrives — the
    // exact window the reservation closes
    let release: (() => void) | undefined;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    engineSeat(s).onFlow = (rows) => gate.then(() => ({ stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])), promptId: "p" }));
    const [a, b] = await Promise.all([
      s.svc.start(inlineBody({ press_key: "press-race-key" }), sig()),
      s.svc.start(inlineBody({ press_key: "press-race-key" }), sig()),
    ]);
    assert.equal(b.run_id, a.run_id, "the twin rides the first mint's promise — one run_id");
    assert.equal(s.core.runs.size, 1, "one mint, never two (the enqueue list may have dequeued already)");
    release?.();
    await settleWait(s, a.run_id);
  });

  it("a CONCURRENT press whose mint REFUSES hands the twin the same refusal — and a later press may run again", async () => {
    // the refusal sits INSIDE the reserved span (the arms' card
    // compose) — a phase1 lane miss, the same voice the classification
    // walls race with
    let refuse = true;
    const s = seat({
      modelFacts: (): unknown => ({ m1: {} }),
      resolveCardFamily: (): unknown => "m1",
      modelMids: (): unknown => new Set<string>(),
      phase1Card: async (): Promise<unknown> => {
        if (refuse) {
          // the production throw site's exact shape (cardsLanes.ts
          // lanePresenceMiss): a lane_input_missing refusal carries the
          // structured artifact the popup keys on — without it the wire
          // fold refuses LOUD (runsRefusalVoices.ts laneDetailsOf) and
          // the twin identity wall would be measuring that bug instead
          throw new CardArmError(
            400,
            "lane presence: family 'm1' declares unet 'x.safetensors' but no store copy exists (folders checked: checkpoints)",
            "lane_input_missing",
            undefined,
            undefined,
            undefined,
            {
              family: "m1",
              slot: "unet",
              missing: "x.safetensors",
              folders: ["checkpoints"],
              kind: "model",
            },
          );
        }
        return { skeleton: "edit", card: "image-edit" };
      },
      // phase-2 answers the graph the compose mints (the card door's
      // second half); the engine seat's default executeFlow settles it
      phase2Card: async (): Promise<unknown> => ({
        graph: { "1": { class_type: "CheckpointLoaderSimple", inputs: { ckpt_name: "x.safetensors" } } },
        outputs: {},
        outputNodes: {},
      }),
    });
    // A CARD-BEARING body: the reserved span's card compose is what
    // refuses, and phase-1 is reached only for a `card=` stage (see
    // the seat's own note above) — a card-less inline body never calls
    // the fake at all and minted a run where this wall expected a
    // refusal (round 15: the red this test was written for).
    const pressBody = (): Record<string, unknown> => ({
      draft_id: "d1",
      test: false,
      model: "m1",
      press_key: "press-refused-key",
      params: {},
    });
    const [aVerdict, bVerdict] = await Promise.all([
      remote(() => s.svc.start(pressBody(), sig())),
      remote(() => s.svc.start(pressBody(), sig())),
    ]);
    assert.match(String((aVerdict as { message?: string }).message ?? aVerdict), /lane presence/);
    assert.equal(
      String((bVerdict as { message?: string }).message ?? bVerdict),
      String((aVerdict as { message?: string }).message ?? aVerdict),
      "the twin answers the SAME refusal, never a divergent face",
    );
    assert.equal(s.core.runs.size, 0, "nothing minted, nothing enqueued");
    // the key is spent — a LATER press runs again (the stale-key law)
    refuse = false;
    const again = await s.svc.start(pressBody(), sig());
    assert.notEqual(again.run_id, "", "the spent key runs again after the settle");
    await settleWait(s, again.run_id);
  });

  it("a DIFFERENT press key is a new run (two presses = two runs)", async () => {
    const s = seat();
    const a = await s.svc.start(inlineBody({ press_key: "press-one-key" }), sig());
    const b = await s.svc.start(inlineBody({ press_key: "press-two-key" }), sig());
    assert.notEqual(b.run_id, a.run_id);
    await settleWait(s, a.run_id);
    await settleWait(s, b.run_id);
  });

  it("a malformed press_key refuses with its field named, minting nothing", async () => {
    const s = seat();
    await assert.rejects(
      s.svc.start(inlineBody({ press_key: "short" }), sig()),
      /press_key/,
    );
    assert.equal(s.core.order.length, 0);
  });

  it("an ABORTED twin refuses on its own voice — the minter's run is never its answer (audit F1)", async () => {
    const s = seat();
    // hold the engine so the mint stays in flight while the twin waits
    let release: (() => void) | undefined;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    engineSeat(s).onFlow = (rows) => gate.then(() => ({ stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])), promptId: "p" }));
    const minter = s.svc.start(inlineBody({ press_key: "press-abort-key" }), sig());
    await flush();
    const twinCaller = new AbortController();
    const twin = s.svc.start(inlineBody({ press_key: "press-abort-key" }), twinCaller.signal);
    await flush();
    twinCaller.abort(new Error("caller went"));
    release?.();
    // the wall self-checks its own setup: a twin that had NOT been
    // waiting on the reservation would answer the minter's summary
    // here (a replay) and this rejection would never arrive
    await assert.rejects(twin, /caller went/, "the aborted twin settles on its own refusal");
    const a = await minter;
    assert.equal(s.core.runs.size, 1, "the twin's abort leaves the minter's run untouched");
    await settleWait(s, a.run_id);
  });

  it("one key names ONE press: a different body under the same key answers the minting body's run (audit F2)", async () => {
    const s = seat();
    let release: (() => void) | undefined;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    engineSeat(s).onFlow = (rows) => gate.then(() => ({ stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])), promptId: "p" }));
    const bodyWith = (prompt: string): Record<string, unknown> => ({
      draft_id: "d1",
      test: false,
      press_key: "press-body-key",
      flow_inline: { id: "x", stages: [{ id: "s", engine: "comfyui", params: { prompt }, outputs: { out: "image" } }] },
    });
    const minter = s.svc.start(bodyWith("first"), sig());
    await flush();
    const twin = s.svc.start(bodyWith("second"), sig());
    release?.();
    const [a, b] = await Promise.all([minter, twin]);
    assert.equal(b.run_id, a.run_id, "the body is not part of the key's identity");
    assert.deepEqual(b, a, "the twin answers the minting press's face verbatim");
    assert.notStrictEqual(b, a, "each caller owns the object it reads (audit F4)");
    const row = s.core.runs.get(a.run_id) as RunRecord | undefined;
    assert.ok(row !== undefined, "the run registered");
    // the compiled stage params ride the run's parallel array (RunRecord.params),
    // not the stage rows — the row's index signature is not a params home
    assert.deepEqual(
      row.params.map((p) => p["prompt"]),
      ["first"],
      "the minting body's doc is the doc that ran — never the twin's",
    );
    await settleWait(s, a.run_id);
  });

  it("a stale key whose row is gone mints anew — the mirror never resurrects a swept run (audit F6)", async () => {
    const s = seat();
    const first = await s.svc.start(inlineBody({ press_key: "press-swept-key" }), sig());
    await settleWait(s, first.run_id);
    // the row is gone (swept): the press memory's stamp now names
    // nothing, and the mirror's scan finds no row either
    assert.equal(s.core.runs.delete(first.run_id), true, "the sweep removed the row");
    const again = await s.svc.start(inlineBody({ press_key: "press-swept-key" }), sig());
    assert.notEqual(again.run_id, first.run_id, "the key is stale: a retry may run again");
    await settleWait(s, again.run_id);
  });
});

describe("validate", () => {
  it("aborts; the inline arm serves 200 verbatim and folds compile refusals", async () => {
    const s = seat();
    await assert.rejects(s.svc.validate({}, dead()));
    const good = await s.svc.validate(inlineBody()["flow_inline"], sig());
    assert.equal((good as { status?: unknown; ok?: unknown })["ok"] ?? true, true);
    const bad = await remote(() => s.svc.validate({ nope: 1 }, sig()));
    assert.equal(bad.code, "runs/flow-compile");
  });

  it("card= stages compile through the seat's registry (the cardGate wire)", async () => {
    // THE NAMED-DEBT PIN (2026-09-13): the validate arm passed null
    // into the inline compile — every card= stage refused with the
    // LOUD miswire ("no CardRegistryService for cardGate") while the
    // same stage ran fine at start. The arm now threads the seat's
    // ctx.cardRegistry; a registered card validates, a ghost keeps
    // the door's registry voice.
    const defs = new Map([
      ["c", { requiresModel: false, schema: (p: unknown): unknown => p }],
    ]);
    const s = seat({ defsSync: (): unknown => defs });
    const ok = await s.svc.validate(
      inlineBody({ flow_inline: { id: "x", stages: [{ id: "s", card: "c", engine: "comfyui", params: {}, outputs: { out: "image" } }] } }),
      sig(),
    );
    assert.equal((ok as { status?: unknown; ok?: unknown })["ok"] ?? true, true);
    const ghost = await remote(() =>
      s.svc.validate(
        inlineBody({ flow_inline: { id: "x", stages: [{ id: "s", card: "ghost", engine: "comfyui", params: { model: "m" } }] } }),
        sig(),
      ),
    );
    assert.equal(ghost.code, "runs/flow-compile");
    assert.match(ghost.message, /not a registered card/);
  });

  it("a lane_inputs family validates clean under the FACTS DEGRADE — the registry plane answers (the moss-sfx lesion, 2026-10-01 finding 3)", async () => {
    // The commission's false-negative: the validate door read a
    // frozen facts file that lacked the family's lane_inputs rows
    // while the run door composed from the live registry — the two
    // doors disagreed. One plane now answers both: prepare resolves
    // a mid the facts never knew through modelMids() (the registry
    // DECL plane), and phase-1 reads lane_inputs FROM the DECL row
    // it is handed. This wall pins the worst case — modelFacts()
    // worst case — modelFacts() THROWS (the door's pinned degrade
    // answers from the catalog alone) — and the moss-sfx-shaped
    // stage still validates 200, with the family resolved through
    // the registry plane into phase-1.
    const defs = new Map([
      ["sfx", { requiresModel: true, boarded: ["moss_sfx_v2"], schema: (p: unknown): unknown => p }],
    ]);
    let phase1SawLane: unknown = "never-called";
    const s = seat({
      defsSync: (): unknown => defs,
      modelFacts: (): unknown => { throw new Error("facts file absent"); },
      resolveCardFamily: (): unknown => "moss_sfx_v2",
      modelMids: (): unknown => new Set(["moss_sfx_v2"]),
      cardDecls: (): unknown => ({}),
      composeValidateCard: async (): Promise<unknown> => null,
      phase1Card: async (body: Record<string, unknown>, mid: string): Promise<unknown> => {
        phase1SawLane = mid;
        assert.equal(mid, "moss_sfx_v2");
        assert.equal(body["model"], "moss_sfx_v2",
          "the overlaid body rode the resolved family address into phase-1");
        return {};
      },
    });
    const ok = await s.svc.validate(
      inlineBody({ flow_inline: { id: "x", stages: [{ id: "s", card: "sfx", engine: "comfyui", params: { model: "moss_sfx_v2", prompt: "drip" }, outputs: { default: "audio" } }] } }),
      sig(),
    );
    assert.equal((ok as { ok?: unknown })["ok"], true);
    assert.equal(phase1SawLane, "moss_sfx_v2",
      "phase-1 resolved the family mid through the registry plane despite the facts degrade");
  });

  it("a phase-1 LANE refusal folds into the validate answer — the doors cannot disagree (finding 3, second arm)", async () => {
    // The 2026-10-01 lesion's harm was disagreement: run refused
    // where validate said green (or the reverse). One prepare, one
    // plane: a phase-1 CardArmError (the lane presence gate's
    // voice) must surface in the validate answer, never pass.
    const defs = new Map([
      ["sfx", { requiresModel: true, boarded: ["moss_sfx_v2"], schema: (p: unknown): unknown => p }],
    ]);
    const s = seat({
      defsSync: (): unknown => defs,
      modelFacts: (): unknown => { throw new Error("facts file absent"); },
      resolveCardFamily: (): unknown => "moss_sfx_v2",
      modelMids: (): unknown => new Set(["moss_sfx_v2"]),
      cardDecls: (): unknown => ({}),
      composeValidateCard: async (): Promise<unknown> => null,
      phase1Card: async (): Promise<unknown> => {
        throw new CardArmError(400,
          "lane miss: family moss_sfx_v2 lane 'unet' — file moss_sfx_v2.safetensors not found", "lane_presence");
      },
    });
    const caught = await remote(() => s.svc.validate(
      inlineBody({ flow_inline: { id: "x", stages: [{ id: "s", card: "sfx", engine: "comfyui", params: { model: "moss_sfx_v2", prompt: "drip" }, outputs: { default: "audio" } }] } }),
      sig(),
    ));
    assert.match(String(caught.message), /lane miss.*moss_sfx_v2.*not found/,
      "the lane refusal surfaced in the validate answer");
  });

  it("an ARRAY flow_inline is refused at the compile gate (isRecord — never read as a row)", async () => {
    // inline as an ARRAY: compileFlowInline's first gate is isRecord,
    // so the array dies in the not-object voice — it never reaches the
    // curated-lane lift at all
    const defs = new Map([
      ["c", { requiresModel: false, schema: (p: unknown): unknown => p }],
    ]);
    const s = seat({ defsSync: (): unknown => defs });
    const err = await remote(() =>
      s.svc.validate(
        inlineBody({ flow_inline: [{ id: "s", card: "c", engine: "comfyui", params: {} }] }),
        sig(),
      ),
    );
    assert.match(err.message, /flow body must be a JSON object|not-object|single-stage/);
  });

  it("the flow shim keeps the door's voice (unknown names, pin sweep)", async () => {
    const s = seat();
    const unknown = await remote(() =>
      s.svc.validate({ flow: "ghost" }, sig()),
    );
    assert.equal(unknown.code, "runs/invalid-request");
    assert.match(unknown.message, /no flow named ghost in the registry/);
    // The seat's pin does not answer (objectInfo() null — the engine
    // is down or the fake has no engine), so the sweep is unjudgeable
    // and the door takes the schema-only verdict. The old degrade
    // answered a workflow_pin here, accusing a flow's stages of
    // classes the pin never claimed not to serve. The flow is
    // anny-hmr-estimator, which is a family verb with no card
    // stage, so the sweep is the only thing that can judge it
    // (image-upscale needs a card the structural fake does not serve).
    // The estimator's two initials ride real values (both REQUIRED
    // since the GPU lane's first live catch, 2026-11-14) so the
    // initial gate passes and the verdict is the sweep's own.
    const staged = tmp();
    const pic = join(staged, "pic.png");
    writeFileSync(pic, "png");
    const schemaOnly = await s.svc.validate({ flow: "anny-hmr-estimator", photo: pic, person_index: 0 }, sig());
    // The POSITIVE the commit means: a served verdict. Asserting the
    // absence of a `code` key would pass for any success, including
    // one that carried pin errors under another field.
    assert.deepEqual(
      Object.keys(schemaOnly as Record<string, unknown>).length > 0,
      true,
      "validate returned a served verdict",
    );
    assert.equal(
      (schemaOnly as Record<string, unknown>)["ok"] ?? true,
      true,
      "the unjudgeable pin serves a verdict — no refusal at all",
    );
    assert.equal(
      (schemaOnly as Record<string, unknown>)["errors"],
      undefined,
      "and it carries no sweep errors",
    );
    // The INITIAL gate is the flow arm's own voice and still refuses
    // the present-but-absent input.
    const bad = await remote(() =>
      s.svc.validate({ flow: "anny-hmr-estimator", photo: "/nonexistent.png" }, sig()),
    );
    assert.match(bad.message, /photo/);
  });

  it("a dangling from_flow link refuses at validate with the door's voice (F4, never 500-class)", async () => {
    // Round-21 flows audit F4: expandRegistryFlow's authoring
    // throws escaped both doors unwrapped — a link whose target
    // later disposed answered 500 instead of the named 400. The
    // link stays compile-time by design (register admits it — a
    // target may register later); the DOORS fold it.
    const s = seat();
    const flows = (s.svc as unknown as { ctx: Context }).ctx.get("meliteFlows") as FlowsSeatService;
    flows.register({
      id: "dangle-probe",
      description: "the F4 probe",
      stages: [linkedStage("ghost-flow", "ghost-stage", "hop", {})],
      initialValidators: {},
      tool: null,
      skillRefs: [],
    });
    const err = await remote(() => s.svc.validate({ flow: "dangle-probe" }, sig()));
    assert.equal(err.code, "runs/invalid-request");
    assert.match(err.message, /links unknown flow ghost-flow/);
  });

  it("the model arm walks strict, doors, dangling, id, resolve", async () => {
    const s = seat();
    const strict = await remote(() =>
      s.svc.validate({ model: "m", start_from: 1 }, sig()),
    );
    assert.equal(strict.code, "runs/invalid-request");
    const amb = await remote(() =>
      s.svc.validate({ model: "m", flow: "anny-hmr-estimator" }, sig()),
    );
    assert.match(amb.message, /ambiguous/);
    const dang = await remote(() =>
      s.svc.validate({ model: "m", params: { p: "/v1/assets/runs/run-x/f.png" } }, sig()),
    );
    assert.match(dang.message, /dangling artifact ref/);
    const badId = await remote(() => s.svc.validate({ model: "bad id!" }, sig()));
    assert.match(badId.message, /not a legal identifier/);
    // facts absent: the catalog alone answers (ghost resolves nowhere).
    const ghost = await remote(() => s.svc.validate({ model: "ghost-model" }, sig()));
    assert.match(ghost.message, /no model unit/);
  });

  it("resolve hits compose (refusals, 200, unmapped codes stay LOUD)", async () => {
    // The arm wraps ONE prepareCardParams: the rig's facts row must
    // carry the card the decls table answers, exactly as a real
    // facts file would.
    const base = {
      modelFacts: (): unknown => ({ m1: { card: "c" } }),
      resolveCardFamily: (): unknown => "m1",
      modelMids: (): unknown => new Set<string>(),
      cardDecls: (): unknown => ({ c: { skeleton: "" } }),
    };
    const refused = seat({
      ...base,
      composeValidateCard: async (): Promise<unknown> => ({ message: "bad seed", code: "card_compose" }),
    });
    const err = await remote(() => refused.svc.validate({ model: "m1" }, sig()));
    assert.equal(err.code, "runs/card-compose");
    assert.match(err.message, /bad seed/);

    const ok = seat(base);
    const ans = (await ok.svc.validate({ model: "m1" }, sig())) as Record<string, unknown>;
    assert.deepEqual(Object.keys(ans), ["ok", "model", "card", "cost"]);
    assert.equal(ans["model"], "m1");

    const weird = seat({
      ...base,
      composeValidateCard: async (): Promise<unknown> => ({ message: "x", code: "weird" }),
    });
    await assert.rejects(weird.svc.validate({ model: "m1" }, sig()), /unmapped answer code weird/);

    // the non-cordis arm (resolves via mids, family row absent).
    const outside = seat({ modelMids: (): unknown => new Set(["ghost-model"]) });
    const out = await remote(() => outside.svc.validate({ model: "ghost-model" }, sig()));
    assert.equal(out.code, "runs/card-compose");
    assert.match(out.message, /outside the cordis plane/);
  });

  it("THE CLAIM-TIME PRESENCE RE-PROBE (audit 2026-10-22): weights leaving between press and claim fail the claimed run with the lane voice — never an engine-side death", async () => {
    // The press-time gate lives inside phase1Card; this fake seat
    // passes it by construction. The window under test is BETWEEN the
    // door's compose and the pump's claim: the row rides fam, the
    // pump re-runs the REAL gate (fixture endpoint, empty mount), and
    // the claimed run fails LOUD with the provision-fetch voice —
    // every queued stage marked, nothing reaching the engine.
    const prevCfg = process.env["COMFYUI_ENDPOINT_CONFIG"];
    const prevSbx = process.env["INFERENCE_TEST_SANDBOX"];
    const prevRoot = process.env["MELITE_REPO_ROOT"];
    const dir = join(tmpdir(), "melite-claim-probe-" + process.pid);
    const cfgPath = join(dir, "endpoint.json");
    mkdirSync(dir, { recursive: true });
    writeFileSync(cfgPath, JSON.stringify({ url: "http://127.0.0.1:8188", model_base_path: dir }));
    process.env["COMFYUI_ENDPOINT_CONFIG"] = cfgPath;
    delete process.env["INFERENCE_TEST_SANDBOX"];
    // a dev box carries the REAL z-image weights in its runtime store
    // — the probe would answer present and the window would never
    // open. Shifting the repo root strands the probe in the empty tmp
    // mount: the weights are genuinely gone, which is the situation
    // under test.
    process.env["MELITE_REPO_ROOT"] = dir;
    try {
      const s = seat(
        {
          modelFacts: (): unknown => ({ "z-image": {} }),
          resolveCardFamily: (): unknown => "z-image",
          modelMids: (): unknown => new Set<string>(),
          phase1Card: async (): Promise<unknown> => ({
            mid: "z-image",
            fam: "z-image",
            card: "image-gen",
            spell: null,
            params: {},
          }),
          phase2Card: async (): Promise<unknown> => ({
            graph: { "9": { class_type: "EmptySD3LatentImage", inputs: {} } },
            outputs: {},
            outputNodes: { default: "9" },
          }),
        },
      );
      await import("../../../../tests/helpers/boot-models.ts");
      const ans = await s.svc.start(
        { draft_id: "d1", test: false, model: "z-image", params: {} },
        sig(),
      );
      await settleWait(s, ans.run_id);
      const rec = s.core.runs.get(ans.run_id) as unknown as Record<string, unknown>;
      assert.equal(rec["fam"], "z-image"); // the row carries the probe's key
      assert.equal(rec["status"], "failed");
      const voice = String(rec["error"]);
      assert.match(voice, /lane presence: family 'z-image'/);
      assert.match(voice, /no store copy exists/);
      assert.match(voice, /fetch it:/);
      const stages = rec["stages"] as Array<Record<string, unknown>>;
      assert.equal(stages[0]["status"], "failed");
      assert.match(String(stages[0]["error"]), /no store copy exists/);
    } finally {
      if (prevCfg === undefined) delete process.env["COMFYUI_ENDPOINT_CONFIG"];
      else process.env["COMFYUI_ENDPOINT_CONFIG"] = prevCfg;
      if (prevSbx === undefined) delete process.env["INFERENCE_TEST_SANDBOX"];
      else process.env["INFERENCE_TEST_SANDBOX"] = prevSbx;
      if (prevRoot === undefined) delete process.env["MELITE_REPO_ROOT"];
      else process.env["MELITE_REPO_ROOT"] = prevRoot;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("THE CLAIM-TIME RE-PROBE'S BENCH TWIN (audit S-S4, 2026-10-22): a bench-composed run carries the ledger — a mid-wait prune fails with the lane voice, never engine-side", async () => {
    // The bench arm fed no famsOut, so every composed stage's family
    // vanished before claim: the most common multi-stage path rode an
    // EMPTY ledger and a weights prune between press and claim let
    // the merged submit die engine-side (checkpoint-load voice,
    // unnamed) instead of with the lane voice and per-stage marks.
    const prevCfg = process.env["COMFYUI_ENDPOINT_CONFIG"];
    const prevSbx = process.env["INFERENCE_TEST_SANDBOX"];
    const prevRoot = process.env["MELITE_REPO_ROOT"];
    const dir = join(tmpdir(), "melite-bench-probe-" + process.pid);
    const cfgPath = join(dir, "endpoint.json");
    mkdirSync(dir, { recursive: true });
    writeFileSync(cfgPath, JSON.stringify({ url: "http://127.0.0.1:8188", model_base_path: dir }));
    process.env["COMFYUI_ENDPOINT_CONFIG"] = cfgPath;
    delete process.env["INFERENCE_TEST_SANDBOX"];
    process.env["MELITE_REPO_ROOT"] = dir;
    try {
      const s = seat(
        {
          modelFacts: (): unknown => ({ "z-image": {} }),
          resolveCardFamily: (): unknown => "z-image",
          modelMids: (): unknown => new Set<string>(),
          phase1Card: async (): Promise<unknown> => ({
            mid: "z-image",
            fam: "z-image",
            card: "image-gen",
            spell: null,
            params: {},
          }),
          phase2Card: async (): Promise<unknown> => ({
            graph: { "9": { class_type: "EmptySD3LatentImage", inputs: {} } },
            outputs: {},
            outputNodes: { default: "9" },
          }),
        },
        {
          // the draft door composes the whole bench (two card stages,
          // one family — the ledger must name BOTH)
          stages: [
            { id: "s_0", card: "image-gen", params: { prompt: "x" } },
            {
              id: "s_1",
              card: "image-edit",
              params: { input_images: ["$input_images"] },
              inputs: { input_images: { stage: "s_0", output: "default" } },
            },
          ],
        },
      );
      await import("../../../../tests/helpers/boot-models.ts");
      const ans = await s.svc.start({ draft_id: "d1", test: false }, sig());
      await settleWait(s, ans.run_id);
      const rec = s.core.runs.get(ans.run_id) as unknown as Record<string, unknown>;
      assert.deepEqual(rec["stageFams"], { s_0: "z-image", s_1: "z-image" },
        "the bench-composed ledger names every card stage");
      assert.equal(rec["status"], "failed");
      assert.match(String(rec["error"]), /lane presence: family 'z-image'/);
      const stages = rec["stages"] as Array<Record<string, unknown>>;
      assert.equal(stages.length, 2);
      // THE PER-ROW STATUS TRUTH (qa8 F2): the claim refusal is the
      // RUN's verdict — a two-stage bench's rows never answered, so
      // neither claims it: they read stopped and carry no borrowed
      // text (the run doc above carries the lane voice). The
      // sole-stage press keeps its own voice (the arm above).
      for (const stage of stages) {
        assert.equal(stage["status"], "stopped");
        assert.equal(stage["error"], undefined);
      }
    } finally {
      if (prevCfg === undefined) delete process.env["COMFYUI_ENDPOINT_CONFIG"];
      else process.env["COMFYUI_ENDPOINT_CONFIG"] = prevCfg;
      if (prevSbx === undefined) delete process.env["INFERENCE_TEST_SANDBOX"];
      else process.env["INFERENCE_TEST_SANDBOX"] = prevSbx;
      if (prevRoot === undefined) delete process.env["MELITE_REPO_ROOT"];
      else process.env["MELITE_REPO_ROOT"] = prevRoot;
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("THE OUTPUT-NAME LIFT (queue 12): the reserved key never meets card admission, rides the composed params, never the graph", async () => {
    // The operator's seat (2026-11-08: "there is no place for the ai
    // agent or the user through the card UI to label output names"):
    // the agent patches `output_name` onto a bench stage's params —
    // the compose door LIFTS it (STAGE_RESERVED_PARAMS) before the
    // card walk, so admission never refuses it as an undeclared card
    // param, and carries it onto the composed row beside the graph.
    // If the key ever leaves the reserved list, phase1 receives it
    // and this wall reds on the very seam that protects the seat.
    const phase1Params: unknown[] = [];
    const s = seat(
      {
        modelFacts: (): unknown => ({ "z-image": {} }),
        resolveCardFamily: (): unknown => "z-image",
        modelMids: (): unknown => new Set<string>(),
        phase1Card: async (params: unknown): Promise<unknown> => {
          phase1Params.push(params);
          return { mid: "z-image", fam: "z-image", card: "image-gen", spell: null, params: {} };
        },
        phase2Card: async (): Promise<unknown> => ({
          graph: { "9": { class_type: "EmptySD3LatentImage", inputs: {} } },
          outputs: {},
          outputNodes: { default: "9" },
        }),
      },
      { stages: [{ id: "s_0", card: "image-gen", params: { prompt: "x", output_name: "golden hour" } }] },
    );
    const engine = engineSeat(s);
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    (ctx as unknown as Record<string, unknown>)["engines"] = {
      ids: (): string[] => ["comfyui"],
      resolve: (): { executor: FakeEngine } => ({ executor: engine }),
    };
    engine.onFlow = async (rows) => ({
      stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])),
      promptId: "p",
    });
    const ans = await s.svc.start({ draft_id: "d1", test: false }, sig());
    const run = await settleWait(s, ans.run_id);
    assert.equal(run.status, "completed", "the labeled stage composes and settles");
    // 1. ADMISSION NEVER SAW THE ESTATE KEY — the lift happened
    assert.ok(phase1Params.length > 0, "the card walk ran");
    for (const p of phase1Params) {
      assert.equal(
        (p as Record<string, unknown>)["output_name"],
        undefined,
        "phase1 receives the params WITHOUT the reserved key (the lift's own evidence)",
      );
      assert.equal(
        (p as Record<string, unknown>)["prompt"],
        "x",
        "the declared card params still ride admission untouched",
      );
    }
    // 2. THE COMPOSED ROW CARRIES IT BESIDE THE GRAPH
    const stageParams = run.params[0] as Record<string, unknown>;
    assert.equal(stageParams["output_name"], "golden hour", "the composed stage's params carry the stem verbatim");
    assert.ok(typeof stageParams["workflow"] === "object", "the graph still composes");
    // 3. THE DISPLAY PLANE IS NOT THE ENGINE'S
    assert.equal(
      JSON.stringify(stageParams["workflow"]).includes("golden hour"),
      false,
      "the stem never lands inside the serialized graph",
    );
  });

  it("THE CEILING LIFT (B6, 2026-11-27): execute_ceil_ms on a bench stage's params never meets card admission, and lands as the run's executeCeilMs", async () => {
    // THE BURN (benchgen's MELITE-UPSTREAM-ISSUES B6): the fuse's own
    // cure — "state the run's own execute_ceil_ms" — named a lever
    // the bench press could not state: the key lived only on the
    // start body, and the press builds that body from the stage's
    // param bag, which card admission judged unknown. The cure is the
    // reserved list: the stage states its ceiling, the lift keeps it
    // off the card walk, the start door reads it for the whole run.
    // Toggle the key out of STAGE_RESERVED_PARAMS and phase1 receives
    // it — this wall reds on the refusal the operator hit.
    const phase1Params: unknown[] = [];
    const s = seat(
      {
        modelFacts: (): unknown => ({ "z-image": {} }),
        resolveCardFamily: (): unknown => "z-image",
        modelMids: (): unknown => new Set<string>(),
        phase1Card: async (params: unknown): Promise<unknown> => {
          phase1Params.push(params);
          return { mid: "z-image", fam: "z-image", card: "image-gen", spell: null, params: {} };
        },
        phase2Card: async (): Promise<unknown> => ({
          graph: { "9": { class_type: "EmptySD3LatentImage", inputs: {} } },
          outputs: {},
          outputNodes: { default: "9" },
        }),
      },
      { stages: [{ id: "s_0", card: "image-gen", params: { prompt: "x", execute_ceil_ms: 3_600_000 } }] },
    );
    const engine = engineSeat(s);
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    (ctx as unknown as Record<string, unknown>)["engines"] = {
      ids: (): string[] => ["comfyui"],
      resolve: (): { executor: FakeEngine } => ({ executor: engine }),
    };
    engine.onFlow = async (rows) => ({
      stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])),
      promptId: "p",
    });
    // THE PRESS SHAPE (melite-flow.ts: the bench press spreads the
    // stage's resolved bag onto the start body beside draft_id/test)
    const ans = await s.svc.start({ prompt: "x", execute_ceil_ms: 3_600_000, draft_id: "d1", test: false }, sig());
    const run = await settleWait(s, ans.run_id);
    assert.equal(run.status, "completed", "the ceiling-bearing stage composes and settles: " + String(run.error));
    assert.ok(phase1Params.length > 0, "the card walk ran");
    for (const p of phase1Params) {
      assert.equal((p as Record<string, unknown>)["execute_ceil_ms"], undefined,
        "phase1 receives the params WITHOUT the ceiling (the lift's own evidence)");
      assert.equal((p as Record<string, unknown>)["prompt"], "x", "the declared card params still ride admission untouched");
    }
    const stageParams = run.params[0] as Record<string, unknown>;
    assert.equal(stageParams["execute_ceil_ms"], 3_600_000, "the composed stage's params carry the ceiling verbatim");
    assert.equal(JSON.stringify(stageParams["workflow"]).includes("3600000"), false,
      "the ceiling never lands inside the serialized graph");
    assert.equal(run.executeCeilMs, 3_600_000, "the start door read the stage's ceiling onto the run row");
  });

  it("THE CEILING LIFT ON THE TOOL'S OWN PRESS SHAPE (B6/B7, 2026-11-28): the {model: card-id} body melite_flow {stage} sends — the row's bag spread beside draft_id/bench_stage_id, and a press-time params override — carries the ceiling to the start door on the run row", async () => {
    // THE SECOND BURN (benchgen's MELITE-DEFECTS B6, re-measured on the
    // served tree 2026-11-28 20:18 UTC): the arm above proved the
    // DRAFT door; every melite_flow press rides the MODEL door
    // (melite-flow.ts spreads the row's resolved bag onto the start
    // body with `model` set, so selectSubmitDoor picks "model"), and
    // that door refused the ceiling as an unknown card param — in
    // words naming the bench-stage seat the refusal blocked. The
    // ceiling is run policy: the compose walk lifts it (the admission
    // matrix T6 + merge-unload-boundary ARM 7c judge the predicate;
    // cards-lane-law judges the run seat's own copy); THIS arm rides
    // the REAL admission gate on the body the model door hands phase
    // 1 (the burn's exact seat) and the other half — the start body
    // keeps the key for queueSubmit's reader. Toggle the run-policy
    // skip out of admissionRefusal and the press refuses here with
    // the burn's own sentence.
    const gate: Parameters<typeof admissionRefusal>[0] = {
      cardDecls: (): unknown => ({
        "image-gen": { skeleton: "edit", boarded: ["z-image"], schemaNames: ["prompt"], admits: [], spells: [] },
      }),
    } as unknown as Parameters<typeof admissionRefusal>[0];
    const s = seat(
      {
        modelFacts: (): unknown => ({ "z-image": {} }),
        resolveCardFamily: (): unknown => "z-image",
        modelMids: (): unknown => new Set<string>(),
        phase1Card: async (params: unknown): Promise<unknown> => {
          // the real seat's own preamble (cardsRegistry.phase1Card): the
          // envelope keys lift off first (liftCardParams — model, draft_id,
          // bench_stage_id, test), then the REAL admission gate judges
          // what is left — the run-policy key included (cardsRegistry's
          // own lift of the prepared params has its own arm in
          // cards-lane-law: THE RUN-POLICY LIFT AT THE RUN SEAT)
          admissionRefusal(gate, "image-gen", "z-image", liftStanza(liftCardParams(params as Record<string, unknown>)), "1");
          return { mid: "z-image", fam: "z-image", card: "image-gen", spell: null, params: {} };
        },
        phase2Card: async (): Promise<unknown> => ({
          graph: { "9": { class_type: "EmptySD3LatentImage", inputs: {} } },
          outputs: {},
          outputNodes: { default: "9" },
        }),
      },
      { stages: [{ id: "s_0", card: "image-gen", params: { prompt: "x" } }] },
    );
    const engine = engineSeat(s);
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    (ctx as unknown as Record<string, unknown>)["engines"] = {
      ids: (): string[] => ["comfyui"],
      resolve: (): { executor: FakeEngine } => ({ executor: engine }),
    };
    engine.onFlow = async (rows) => ({
      stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])),
      promptId: "p",
    });
    // THE PRESS SHAPE (melite-flow.ts:985): the row's resolved bag
    // spread onto the body beside model/test/draft_id/bench_stage_id
    const ans = await s.svc.start({ prompt: "x", execute_ceil_ms: 2_700_000, model: "image-gen", test: false, draft_id: "d1", bench_stage_id: "s_0" }, sig());
    const run = await settleWait(s, ans.run_id);
    assert.equal(run.status, "completed", "the ceiling-bearing model-door press composes and settles: " + String(run.error));
    assert.equal(run.executeCeilMs, 2_700_000, "the model-door start body carried the ceiling onto the run row (the fuse the long film died without)");
    assert.equal(JSON.stringify(run.params).includes("2700000"), false, "the ceiling never lands inside a serialized graph");
  });

  it("THE DECLARED-KEY SPARING (queue 12's file plane): a card that DECLARES output_name walks it into admission — the stem reaches the compose", async () => {
    // The lift's own law (the arm above) holds for POLICY keys on
    // cards that do not declare them. The file plane (2026-11-10,
    // the operator's naming press) seats the stem ON the card: h3's
    // carrier declares output_name, so the reserved list must NOT
    // strip it — the walk receives it and the renderer threads it
    // into the deliverable save prefixes. If the sparing ever
    // breaks, phase1 loses the key and this wall reds on the same
    // seam the LIFT arm protects in the other direction.
    const phase1Params: unknown[] = [];
    const s = seat(
      {
        modelFacts: (): unknown => ({ "z-image": {} }),
        resolveCardFamily: (): unknown => "z-image",
        modelMids: (): unknown => new Set<string>(),
        // the DECL truth: this card DECLARES output_name (schemaNames
        // — the same projection cardAdmits judges, cardsFacts.ts)
        cardDecls: (): unknown => ({
          "image-gen": { skeleton: "edit", boarded: ["z-image"], schemaNames: ["prompt", "output_name"], admits: [], spells: [] },
        }),
        phase1Card: async (params: unknown): Promise<unknown> => {
          phase1Params.push(params);
          return { mid: "z-image", fam: "z-image", card: "image-gen", spell: null, params: {} };
        },
        phase2Card: async (): Promise<unknown> => ({
          graph: { "9": { class_type: "EmptySD3LatentImage", inputs: {} } },
          outputs: {},
          outputNodes: { default: "9" },
        }),
      },
      { stages: [{ id: "s_0", card: "image-gen", params: { prompt: "x", output_name: "golden-hour" } }] },
    );
    const engine = engineSeat(s);
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    (ctx as unknown as Record<string, unknown>)["engines"] = {
      ids: (): string[] => ["comfyui"],
      resolve: (): { executor: FakeEngine } => ({ executor: engine }),
    };
    engine.onFlow = async (rows) => ({
      stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])),
      promptId: "p",
    });
    const ans = await s.svc.start({ draft_id: "d1", test: false }, sig());
    const run = await settleWait(s, ans.run_id);
    assert.equal(run.status, "completed", "the declaring card's stage composes and settles");
    // 1. THE WALK RECEIVED THE STEM — the sparing's own evidence
    assert.ok(phase1Params.length > 0, "the card walk ran");
    for (const p of phase1Params) {
      assert.equal(
        (p as Record<string, unknown>)["output_name"],
        "golden-hour",
        "phase1 receives the params WITH the declared stem (the sparing's own evidence)",
      );
    }
    // 2. THE COMPOSED ROW CARRIES IT BESIDE THE GRAPH
    const stageParams = run.params[0] as Record<string, unknown>;
    assert.equal(stageParams["output_name"], "golden-hour", "the composed stage's params carry the stem verbatim");
    assert.ok(typeof stageParams["workflow"] === "object", "the graph still composes");
  });

  // ── THE EXTERMINATION WALLS (2026-10-10, the operator's order: NO
  //    SILENT BEHAVIOR — run 880aaa85d928 proved the seam: the bench
  //    wired input_images from s_0, the client's Run sent a
  //    single-card body, the door stamped inputNames: {} while
  //    composing a graph carrying $input_images, and the wire was
  //    silently discarded — the run died at the MERGE with a
  //    stranger's voice). The door now covers what the run will do. ──

  /** The model-door seat with a phase1/phase2 compose pair: the
   *  graph rides verbatim (the wall sweeps it). */
  const modelDoorSeat = (
    graph: Record<string, unknown>,
    d1Doc: Record<string, unknown> = {},
  ): Seat =>
    seat(
      {
        modelFacts: (): unknown => ({ m1: {} }),
        resolveCardFamily: (): unknown => "m1",
        modelMids: (): unknown => new Set<string>(),
        phase1Card: async (): Promise<unknown> => ({ skeleton: "edit", card: "image-edit" }),
        phase2Card: async (): Promise<unknown> => ({
          graph,
          outputs: {},
          outputNodes: {},
        }),
      },
      d1Doc,
    );

  it("THE CARD-DOOR SPELL GATE: a $spell in the composed graph refuses AT THE DOOR — never the merge's stranger voice", async () => {
    const s = modelDoorSeat({
      "TextEncodeQwenImage21.0": {
        class_type: "TextEncodeQwenImage21",
        inputs: { image_1: "$input_images" },
      },
    });
    const err = await remote(() =>
      s.svc.start(
        {
          draft_id: "d1",
          test: false,
          model: "m1",
          params: { input_images: ["$input_images"] },
        },
        sig(),
      ),
    );
    assert.equal(err.code, "runs/invalid-request");
    // names the spell, names the fix
    assert.match(err.message, /\$input_images/);
    assert.match(err.message, /resolves no wires/);
    // NEVER REGISTERED — nothing queues, nothing runs
    assert.equal(s.core.runs.size, 0);
  });

  // THE ONE-PRESS ONE-CARD LAW (operator, 2026-10-26: "WHEN I RUN A
  // CARD INDEPENDENTLY, OTHER CARDS RUN TOO????????"). Until today a
  // single-card start over a bench with ANY cross-wire was restaged
  // onto the whole-bench compose (the 2026-10-10 wired-bench law's
  // shape): one press executed every card on the bench — the
  // operator's live catch minted run 3e4cf0680c0b, five stages
  // composed off ONE tile press, and Run ALL amplified it N-fold.
  // The 2026-10-10 order ("no filter, no breakage — wires always
  // ride") is honored by RESOLUTION instead: the caller resolves the
  // wire to the upstream's last result before the start (the
  // client's wire-resolution law, stage-run.ts), and this door
  // composes exactly ONE card. A raw unresolved $spell is the spell
  // gate's loud refusal — never a discarded wire, never a fan-out.
  it("THE ONE-PRESS ONE-CARD LAW: a single-card start on a WIRED bench composes ONE card — never the bench run", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      {
        stages: [
          { id: "s_0", card: "image-gen", params: { prompt: "x" } },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
        ],
      },
    );
    // the caller still names the card arm (that is the GUI's press),
    // with the wire already resolved to the upstream's last result —
    // the concrete value rides the param (THE PARAM IS THE WIRE)
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x", input_images: ["/melite-media/runs/run-up-1/s_0/a.png"] } },
      sig(),
    )) as { run_id: string };
    assert.ok(typeof ans.run_id === "string" && ans.run_id !== "", "the pressed card RAN");
    assert.equal(s.core.runs.size, 1, "one run registered");
    const row = s.core.runs.get(ans.run_id) as unknown as {
      stages: Array<{ id: string }>;
      inputNames?: Record<string, Record<string, string>>;
    };
    // THE FAN-OUT KILL: exactly ONE stage composed. The restage this
    // arm replaces composed BOTH bench stages here — this count is
    // the red arm (toggle the cure out and this asserts 2 ≠ 1).
    assert.equal(row.stages.length, 1, "ONE stage composed — the pressed card alone, the wired sibling untouched");
    // and the one stage carries an EMPTY edge map (the card arm's
    // own inputNames: {} stamp): the wire rode as the resolved
    // param, not a FromStage link (a link here would name a stage
    // this run never composed)
    const stage = row.stages[0] as { id: string };
    assert.deepEqual(
      row.inputNames?.[stage.id] ?? {},
      {},
      "no stage-input edges on the single-card run — the wire rode resolved in params",
    );
  });
  it("THE CARD PLANE'S CLASSIFICATION survives the door split (one voice per refusal, wired or not)", async () => {
    // The bench arm used to collapse every card refusal into
    // runs/invalid-request while the card arm preserved the code, so
    // the same lane_input_missing — the one carrying the provision
    // fetch URL — arrived under a different code depending on which
    // arm composed it. Under the one-press one-card law every
    // model-door press takes the card arm, so the classification is
    // the card plane's own WHATEVER the bench's wiring — the same
    // refusal for the wired and the unwired bench is the one-voice
    // proof.
    const facts = {
      modelFacts: (): unknown => ({ m1: {} }),
      resolveCardFamily: (): unknown => "m1",
      modelMids: (): unknown => new Set<string>(),
      phase1Card: async (): Promise<unknown> => {
        throw new CardArmError(
          400,
          "lane presence: family 'z-image' declares checkpoint 'x.safetensors' but no store copy exists — fetch it: https://example/x",
          "lane_input_missing",
          undefined,
          undefined,
          undefined,
          { family: "z-image", slot: "checkpoint", missing: "x.safetensors", folders: ["checkpoints"], fetchUrl: "https://example/x", kind: "model" },
        );
      },
    };
    const wired = seat(facts, {
      // a WIRED bench (a cross-link): the one-press one-card law's
      // exact shape — the wiring must not change the refusal's voice
      stages: [
        { id: "s_0", card: "image-gen", params: { prompt: "x" } },
        {
          id: "s_1",
          card: "image-edit",
          params: { input_images: ["$input_images"] },
          inputs: { input_images: { stage: "s_0", output: "default" } },
        },
      ],
    });
    const err = await remote(() =>
      wired.svc.start({ draft_id: "d1", test: false, model: "image-gen" }, sig()),
    );
    assert.equal(err.code, "runs/lane-input-missing", "the card plane's own code, not a generic collapse");
    assert.match(err.message, /fetch it: https:\/\/example\/x/);
    // THE EVIDENCE RIDES TOO: the card plane's own details survive
    // the door (family, slot, the fetch URL an operator can press) —
    // a lane_input_missing with no actionable fields is a refusal
    // nobody can act on.
    const details = (err as unknown as { details?: Record<string, unknown> }).details ?? {};
    assert.equal(details["family"], "z-image");
    assert.equal(details["fetch_url"], "https://example/x");
    // THE ONE-VOICE PROOF: the same press over an UNWIRED bench
    // refuses with the same code and the same details — the bench's
    // wiring never reclassifies a card refusal.
    const unwired = seat(facts, { stages: [{ id: "s_0", card: "image-gen", params: { prompt: "x" } }] });
    const err2 = await remote(() =>
      unwired.svc.start({ draft_id: "d1", test: false, model: "image-gen" }, sig()),
    );
    assert.equal(err2.code, err.code, "one code whatever the wiring");
    assert.deepEqual(
      (err2 as unknown as { details?: Record<string, unknown> }).details,
      details,
      "one details bag whatever the wiring",
    );
  });

  it("THE MODEL DOOR OVER A WIRED BENCH: the raw-spell press refuses loud — the wire is never silently discarded", async () => {
    // The other half of the 2026-10-10 order ("no breakage — the
    // wires always ride"): a caller that did NOT resolve the wire
    // (a raw $spell in the params, the API shape the GUI never sends
    // but any other caller might) gets the spell gate's OWN refusal
    // — the spell named, the fix named, nothing registered. This is
    // the honest replacement for the restage: one card, and an
    // unresolved wire STOPS SPOKEN rather than fanning the bench out
    // or dropping the wire on the floor.
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      {
        stages: [
          { id: "s_0", card: "image-gen", params: { prompt: "x" } },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
        ],
      },
    );
    // the raw spell rides — this caller resolved nothing
    const err = await remote(() =>
      s.svc.start(
        { draft_id: "d1", test: false, model: "m1", params: { input_images: ["$input_images"] } },
        sig(),
      ),
    );
    assert.match(err.message, /\$input_images/, "the spell is named");
    assert.equal(s.core.runs.size, 0, "nothing registered — never a doomed run");
  });

  it("THE DRAFT DOOR: the familyless bench arm's {test, draft_id} press composes the whole bench — never 'no flow selected'", async () => {
    // The af-move commission's wedge (2026-10-09): the tool's bench
    // walk presses a familyless stage with the draft body ALONE (a
    // model key would select the card arm and hit the board check),
    // and the door gate refused the shape before the wired-bench law
    // could answer. The draft body over a live bench IS the bench
    // door: the whole bench composes as one merged run, wires riding.
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      {
        stages: [
          { id: "s_0", card: "image-gen", params: { prompt: "x" } },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
        ],
      },
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false },
      sig(),
    )) as { run_id: string };
    assert.ok(typeof ans.run_id === "string" && ans.run_id !== "", "the draft press RAN the bench");
    await settleWait(s, ans.run_id);
    const doc = JSON.parse(
      readFileSync(join(s.state, "output", ans.run_id, "_flow.json"), "utf8"),
    ) as Record<string, unknown>;
    assert.equal(doc["stage_ids"], "s_0,s_1", "every stage composed, wires riding");
    // THE WIRE RIDES (the 2026-10-10 order's true home): the merged
    // bench run's input map is what the worker links (s_0.default
    // into the consuming stage) — the bench's edge is a real link on
    // the one door that composes the bench.
    const row = s.core.runs.get(ans.run_id) as unknown as {
      inputNames?: Record<string, Record<string, string>>;
    };
    assert.deepEqual(
      row.inputNames,
      { s_0: {}, s_1: { input_images: "s_0.default" } },
      "THE WIRE RIDES as a stage input on the draft-door bench run",
    );
  });

  it("THE STAGE-ID DIGEST: a settled bench run names the stages it composed — on disk ahead of the payloads, on the row as an array", async () => {
    // Commission 015 §6 finding 6: per-stage last_run needs the run
    // to name its membership. The digest is DERIVED from the very
    // stages the doc stores (digest and array can never disagree),
    // rides with the identity scalars so the list row's 8191-byte
    // window always reaches it, and projects CSV-on-disk to
    // array-on-the-row.
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      {
        stages: [
          { id: "s_0", card: "image-gen", params: { prompt: "x" } },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
        ],
      },
    );
    // The bench run is the digest's subject — the press is the
    // DRAFT door (the one-press one-card law keeps the model door at
    // a single card, which names its own single stage).
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false },
      sig(),
    )) as { run_id: string };
    await settleWait(s, ans.run_id);
    const raw = readFileSync(join(s.state, "output", ans.run_id, "_flow.json"), "utf8");
    const doc = JSON.parse(raw) as Record<string, unknown>;
    assert.equal(doc["stage_ids"], "s_0,s_1");
    assert.ok(
      raw.indexOf('"stage_ids"') < raw.indexOf('"graph"'),
      "the digest rides ahead of every payload — the 8191-byte window must always reach it",
    );
    const listed = await s.svc.list("1_0", sig());
    assert.deepEqual(
      (listed.runs[0] as Record<string, unknown>)["stage_ids"],
      ["s_0", "s_1"],
    );
  });

  // THE SELF-WIRE DISCRIMINATION (2026-10-10, the operator's live
  // report: a persisted bench carried input_images <- s_0.default —
  // the STAGE'S OWN output feeding its own input, a cycle born
  // before the bench door's bench/self-wire law landed. The generic
  // "no FromStage links" voice hid the crime and read as nonsense.
  // The door names the cycle.)
  it("THE SELF-WIRE ARM: a stage wired to ITSELF refuses as bench/self-wire — the crime named, not the generic voice", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      {
        stages: [
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_1", output: "default" } },
          },
        ],
      },
    );
    const err = await remote(() =>
      s.svc.start(
        { draft_id: "d1", test: false, model: "m1", params: { prompt: "x" } },
        sig(),
      ),
    );
    assert.equal(err.code, "runs/invalid-request");
    assert.match(err.message, /SELF-WIRE/);
    assert.match(err.message, /cycle composes nothing/);
    // the cure is IN the message
    assert.match(err.message, /rewire the input/);
    assert.equal(s.core.runs.size, 0);
  });

  // THE CROSS-WIRE PROMOTION, one-stage edge (batch-4 closure,
  // 2026-10-14): a wire naming ANOTHER stage — even one whose target
  // row is absent — promotes the start to the bench run before the
  // card arm composes (a bench with wires is a flow, whatever the
  // caller named). The dead cross arms this pins the SHAPE of: the
  // discard gate below can only ever see self-wires, and its
  // unreachable generic refusal was deleted, not covered.
  // THE CROSS-WIRE EDGE, one-stage shape (the 2026-10-14 closure's
  // arm, re-homed under the one-press one-card law): a wire naming
  // ANOTHER stage — even one whose target row is absent — takes the
  // CARD arm like any other press. The dead cross-wire neither fans
  // the bench out nor reaches the self-wire gate; the pressed card
  // composes alone, and a raw $spell would be the spell gate's own
  // refusal.
  it("a one-stage bench wired CROSS takes the card arm — one card, never a promotion, never the discard gate", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      {
        stages: [
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
        ],
      },
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x", input_images: ["/melite-media/runs/run-up-1/s_0/a.png"] } },
      sig(),
    )) as { run_id: string };
    assert.ok(typeof ans.run_id === "string" && ans.run_id !== "", "the pressed card RAN");
    assert.equal(s.core.runs.size, 1, "one run registered — the card, not a promotion");
    const row = s.core.runs.get(ans.run_id) as unknown as { stages: unknown[] };
    assert.equal(row.stages.length, 1, "one stage — the card arm, no bench compose");
  });

  // The walker's skip arms: a bench may carry carded stages whose
  // `inputs` are malformed (a string, an array) beside a real wire —
  // both wire passes skip the malformed rows without touching the
  // real wire's verdict. Under the one-press one-card law the press
  // takes the card arm: the malformed rows and the dead wire are the
  // bench's business, not this press's — one card composes.
  it("malformed stage inputs skip clean in both wire passes — the pressed card still registers alone", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      {
        stages: [
          { id: "s_x", card: "image-edit", params: { prompt: "x" }, inputs: "nope" },
          { id: "s_y", card: "image-edit", params: { prompt: "x" }, inputs: ["no"] },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_x", output: "default" } },
          },
        ],
      },
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x", input_images: ["/melite-media/runs/run-up-1/s_0/a.png"] } },
      sig(),
    )) as { run_id: string };
    assert.ok(typeof ans.run_id === "string" && ans.run_id !== "", "the pressed card RAN");
    assert.equal(s.core.runs.size, 1);
    const row = s.core.runs.get(ans.run_id) as unknown as { stages: unknown[] };
    assert.equal(row.stages.length, 1, "one stage — the malformed rows compose nothing, fan out nothing");
  });

  it("CLEAN SINGLE-CARD: no spells, no wires — the walls never false-alarm, the run registers", async () => {
    const s = modelDoorSeat({
      SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } },
    });
    const ans = await s.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "a cat" } },
      sig(),
    );
    assert.match(ans.run_id, /^run-/);
  });

  it("prepare failures fold CardArmErrors and rethrow the rest", async () => {
    // prepareCardParams owns the arms, so a prepare-leg CardArmError
    // is what folds and a raw prepare-leg error is what stays loud.
    // resolveCardFamily is the leg the rig can stub after the
    // resolves short-circuit.
    const arm = seat({
      modelFacts: (): unknown => ({ m1: { card: "c" } }),
      resolveCardFamily: (): unknown => {
        throw new CardArmError(400, "overlay bad", "card_compose");
      },
    });
    assert.equal(
      (await remote(() => arm.svc.validate({ model: "m1" }, sig()))).code,
      "runs/card-compose",
    );
    const loud = seat({
      modelFacts: (): unknown => ({ m1: { card: "c" } }),
      resolveCardFamily: (): unknown => {
        throw new Error("overlay exploded");
      },
    });
    await assert.rejects(loud.svc.validate({ model: "m1" }, sig()), /overlay exploded/);
  });
});

describe("status + stop", () => {
  // The fixture brands at its construction door (the run-id type's
  // own law): call sites pass arbitrary labels, the helper mints the
  // brand once, where the row is built.
  const live = (s: Seat, over: Partial<Omit<RunRecord, "runId">> & { runId?: string } = {}): string => {
    const row: RunRecord = {
      status: "queued",
      stages: [],
      skippedStages: [],
      artifacts: [],
      error: "",
      draftId: draftIdOf("d1"),
      dir: join(s.state, "output", over.runId ?? "run-live"),
      testFlag: false,
      stopFlag: false,
      params: [],
      createdAt: 1,
      pipeline: "flow_inline",
      graphRows: [],
      outputNodes: [],
      initials: {},
      ...over,
      runId: (over.runId ?? "run-live") as RunId,
    };
    (s.core.runs as Map<string, RunRecord>).set(row.runId, row);
    return row.runId;
  };
  it("aborts; unknowns throw the door's voice", async () => {
    const s = seat();
    await assert.rejects(s.svc.status("run-x", dead()));
    await assert.rejects(s.svc.stop("run-x", dead()));
    assert.equal((await remote(() => s.svc.status("run-x", sig()))).code, "runs/unknown-run");
    // §23 NAME-THE-ROOT: the miss names the tree it searched (a
    // two-roots box stays debuggable — the operator sees WHICH root
    // answered, never a bare unknown)
    const miss = await remote(() => s.svc.status("run-x", sig()));
    assert.ok(miss.message.includes('(searched ' + s.state + ')'), miss.message);
    assert.equal((await remote(() => s.svc.stop("run-x", sig()))).code, "runs/run-unknown");
  });

  it("THE ATTRIBUTION DOOR (D3-07): a stamp-miss mark rides the live row, the status door, AND the durable sidecar — and a landed re-stamp clears it", async () => {
    const s = seat();
    // the run dir must exist for the persist (the registration seat
    // normally creates it; this arm mints the row directly)
    const id = live(s, { runId: "run-attr", status: "completed" });
    mkdirSync(join(s.state, "output", "run-attr"), { recursive: true });
    // the miss mark: the stamp-back died at its bound on the bench
    // plane — the RUNS plane carries the fact instead
    const marked = await s.svc.attribute(id, "missed", sig());
    assert.equal(marked["attribution"], "missed", "the door answers the mark it set");
    const got = await s.svc.status(id, sig());
    assert.equal(got["attribution"], "missed",
      "status answers the miss — run_status can say 'completed — NOT shown on the tab', never a bare done");
    // THE DURABLE HALF: the sidecar carries the mark (the identity
    // prefix), so a registry reload serves the miss from disk
    const disk = JSON.parse(readFileSync(join(s.state, "output", "run-attr", "_flow.json"), "utf8")) as Record<string, unknown>;
    assert.equal(disk["attribution"], "missed", "the durable row keeps the miss the tab never showed");
    // THE CLEAR (a landed re-stamp): value '' unstamps — the row and
    // the disk both drop the key, never a stale miss after a re-stamp
    await s.svc.attribute(id, "", sig());
    const cleared = await s.svc.status(id, sig());
    assert.equal("attribution" in cleared, false, "a landed re-stamp clears the mark");
    const diskCleared = JSON.parse(readFileSync(join(s.state, "output", "run-attr", "_flow.json"), "utf8")) as Record<string, unknown>;
    assert.equal("attribution" in diskCleared, false, "the durable row drops the mark with it");
    // the unknown-run refusal speaks the door's own voice (the same
    // searched-trees law as stop)
    assert.equal((await remote(() => s.svc.attribute("run-x", "missed", sig()))).code, "runs/run-unknown");
    await assert.rejects(s.svc.attribute(id, "missed", dead()));
  });

  it("status serves source and export stamps while empty stamps stay absent", async () => {
    const s = seat();
    const id = live(s, {
      runId: "run-status-stamps",
      sourceEcho: { refs: [{ url: "/x", file: "/tmp/x" }] },
      exportName: "Cherry_17",
      exportPath: "/voices/Cherry_17.qvoice",
      variant: "customvoice",
    });
    const got = await s.svc.status(id, sig());
    assert.deepEqual(got["source_echo"], { refs: [{ url: "/x", file: "/tmp/x" }] });
    assert.equal(got["export_name"], "Cherry_17");
    assert.equal(got["export_path"], "/voices/Cherry_17.qvoice");
    assert.equal(got["variant"], "customvoice");

    const emptyId = live(s, {
      runId: "run-status-empty-stamps",
      exportName: "",
      exportPath: "",
    });
    const empty = await s.svc.status(emptyId, sig());
    assert.equal("export_name" in empty, false);
    assert.equal("export_path" in empty, false);
  });

  it("status serves the loudness + freshness stamps while unmetered runs stay bare (the compact chip's data)", async () => {
    const s = seat();
    const id = live(s, {
      runId: "run-status-loud",
      loudness: { loudness_lufs: -24.72274663827507, peak_db: -6.366579627483562 },
      voiceFreshness: { reused_existing: true, voice_file: "harbour_2.qvoice" },
    });
    const got = await s.svc.status(id, sig());
    assert.deepEqual(got["loudness"], { loudness_lufs: -24.72274663827507, peak_db: -6.366579627483562 });
    assert.deepEqual(got["voice_freshness"], { reused_existing: true, voice_file: "harbour_2.qvoice" });

    const bareId = live(s, { runId: "run-status-bare" });
    const bare = await s.svc.status(bareId, sig());
    assert.equal("loudness" in bare, false);
    assert.equal("voice_freshness" in bare, false);
  });

  it("status serves the row (log tail rides along on request)", async () => {
    const s = seat();
    const id = live(s, { error: "bad", stages: [{ id: "s", name: "s", index: 0, status: "failed", outputs: {}, expected: {} }] });
    const got = await s.svc.status(id, sig());
    assert.equal(got["queue_position"], 0);
    assert.equal(got["draft_id"], "d1");
    const logged = await s.svc.status(id, sig(), true);
    assert.match(String(logged["log_tail"]), /run: queued/);
  });

  it("THE EXACT-STRING LAW, SERVED (W-11, friction3 line 88): the status row's error is byte-equal to run.error — never a ledger-style cut", async () => {
    // the ledger echoes the refusal at 400 chars (documented cap);
    // run_status's row is the operator's full-text door ("on
    // failures, go to run_status first"). The served row copies
    // run.error verbatim — this arm reds the day a slice sneaks
    // between the record and the door.
    const s = seat();
    const long = "ComfyError: ComfyUI run failed: TypeError: create_causal_mask() got an unexpected keyword argument 'input_embeds'. Did you mean 'inputs_embeds'? " + "at motion::KimodoTextToPose.0 ".repeat(30);
    assert.ok(long.length > 400);
    const id = live(s, { status: "failed", error: long, stages: [{ id: "s", name: "s", index: 0, status: "failed", outputs: {}, expected: {} }] });
    const got = await s.svc.status(id, sig());
    assert.equal(got["error"], long);
  });

  it("THE COMPOSE ECHO, SERVED (the audit's C): a film run's status carries compose_echo; a non-film run omits the key", async () => {
    const echo = { seam: "carry,cut", calls: 2, benchRev: 17 };
    const filmed = seat();
    const filmId = live(filmed, { pipeline: "h3", composeEcho: echo });
    assert.deepEqual((await filmed.svc.status(filmId, sig()))["compose_echo"], echo);
    const plain = seat();
    const plainId = live(plain, { pipeline: "m" });
    assert.equal("compose_echo" in await plain.svc.status(plainId, sig()), false);
  });

  it("THE REPLAY FLAG, SERVED (D11): a replay-suspect run's live status carries replay_suspect; a clean run omits the key", async () => {
    const suspect = seat();
    const suspectId = live(suspect, { runId: "run-status-replay", replaySuspect: true });
    assert.equal((await suspect.svc.status(suspectId, sig()))["replay_suspect"], true);
    const clean = seat();
    const cleanId = live(clean, { runId: "run-status-clean" });
    assert.equal("replay_suspect" in await clean.svc.status(cleanId, sig()), false);
  });

  it("THE DISK FALLBACK (agent-debt F-5): a run unknown to memory answers from its on-disk _flow.json, marked from_disk — never fabricated", async () => {
    // The maker-test lane: status answered runs/unknown-run (or
    // "? — 0/0 stage(s)" husks) for runs whose _flow.json on disk
    // held status completed + full rows. The live map is the queue's
    // cache; the run tree is the durable record.
    const s = seat();
    const runId = "run-f5disk123456-00000001";
    const dir = join(s.state, "output", runId);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "_flow.json"), JSON.stringify({
      run_id: runId, status: "completed", draft_id: "d1",
      stages: [{ id: "s1", status: "completed" }],
      skipped_stages: [], artifacts: ["run.png"], error: "",
    }));
    const got = await s.svc.status(runId, sig());
    assert.equal(got["status"], "completed");
    assert.equal(got["from_disk"], true);
     assert.deepEqual(got["stages"], [{
       id: "s1",
       status: "completed",
       url: "run.png",
       gallery: [{ name: "run.png" }],
     }]);
    assert.deepEqual(got["artifacts"], ["run.png"]);
  });

  // THE ONE WIRE SPELLING (previews class-1 audit F1, 2026-11-12):
  // the sidecar persists the identity stamp snake (bench_stage_id);
  // the wire contract is camel (benchStageId — the client's restore
  // join reads ONLY camel). Before this law the disk-served row
  // carried a stamp the join could never read: 31 stamped runs on
  // this estate, zero readable after a restart — the operator's
  // reload-from-history burn healed positionally or not at all. The
  // serve door maps; the disk format never changes under stored rows.
  it("a disk-served stage's identity stamp answers in the WIRE spelling (benchStageId), keeping the sidecar's own snake field", async () => {
    const s = seat();
    const runId = "run-f1stamp0000-00000001";
    const dir = join(s.state, "output", runId);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "_flow.json"), JSON.stringify({
      run_id: runId, status: "completed", draft_id: "bench-main",
      stages: [{ id: "edit", bench_stage_id: "s_0", status: "completed" }],
      skipped_stages: [], artifacts: ["run.png"], error: "",
    }));
    const got = await s.svc.status(runId, sig());
    assert.equal(got["from_disk"], true);
    const stages = got["stages"] as Array<Record<string, unknown>>;
    assert.equal(stages[0]?.["benchStageId"], "s_0",
      "the wire answers the stamp in the spelling the client joins (camel)");
    assert.equal(stages[0]?.["bench_stage_id"], "s_0",
      "the sidecar's own field rides verbatim — the disk format never changes");
    // a stage already carrying the wire spelling maps nothing (never
    // overwritten by the snake field — the wire wins its own name)
    const runId2 = "run-f1stamp0000-00000002";
    const dir2 = join(s.state, "output", runId2);
    mkdirSync(dir2, { recursive: true });
    writeFileSync(join(dir2, "_flow.json"), JSON.stringify({
      run_id: runId2, status: "completed", draft_id: "bench-main",
      stages: [{ id: "edit", benchStageId: "wire-id", bench_stage_id: "disk-id", status: "completed" }],
      skipped_stages: [], artifacts: ["run.png"], error: "",
    }));
    const got2 = await s.svc.status(runId2, sig());
    const stages2 = (got2["stages"] as Array<Record<string, unknown>>);
    assert.equal(stages2[0]?.["benchStageId"], "wire-id",
      "an existing wire spelling is never overwritten by the disk field");
  });

  // THE STAMP SURVIVES EVERY EXIT (previews fold audit F1, 2026-11-12):
  // the zero-media-names exit (the lone stamped stage's artifacts all
  // filter out — sidecar names, non-vocab extensions) once returned
  // the ORIGINAL row, silently discarding the adapter's mapping. The
  // stamp is not the hero path's coat-tail: it rides every exit.
  it("a stamped stage whose artifacts filter to ZERO media names still answers the stamp in the wire spelling", async () => {
    const s = seat();
    const runId = "run-f1zero000000-00000001";
    const dir = join(s.state, "output", runId);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "_flow.json"), JSON.stringify({
      run_id: runId, status: "completed", draft_id: "bench-main",
      stages: [{ id: "edit", bench_stage_id: "s_0", status: "completed" }],
      skipped_stages: [],
      // every artifact filters out: the harness's own sidecar by
      // name, and a non-vocab extension — names.length === 0
      artifacts: ["_request.json", "notes.xyz"], error: "",
    }));
    const got = await s.svc.status(runId, sig());
    assert.equal(got["from_disk"], true);
    const stages = got["stages"] as Array<Record<string, unknown>>;
    assert.equal(stages[0]?.["benchStageId"], "s_0",
      "the stamp answers camel even when the hero/gallery path never runs");
    assert.equal(stages[0]?.["bench_stage_id"], "s_0",
      "the sidecar's own field rides verbatim on this exit too");
  });

  it("disk fallback refuses a sidecar whose status is not ours (T3: the durable boundary judges it)", async () => {
    // A hand-edited or foreign _flow.json serving "banana" as a run
    // status is not a row we serve — the same verdict as
    // unparseable (undefined), never a fabricated status, never a
    // fold. The refusal names the roots it searched, so the
    // operator sees which trees answered; every one of the six
    // vocabulary spellings still serves from disk.
    const s = seat();
    const runId = "run-t3badst123456-00000001";
    const dir = join(s.state, "output", runId);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "_flow.json"), JSON.stringify({
      run_id: runId, status: "banana", draft_id: "d1",
      stages: [{ id: "s1", status: "completed" }],
      skipped_stages: [], artifacts: ["run.png"], error: "",
    }));
    const err = await remote(() => s.svc.status(runId, sig()));
    assert.equal(err.code, "runs/unknown-run");
    assert.match(err.message, /run-t3badst123456-00000001/);
    for (const st of ["queued", "running", "completed", "failed", "stopped", "stopping"]) {
      writeFileSync(join(dir, "_flow.json"), JSON.stringify({
        run_id: runId, status: st, draft_id: "d1",
        stages: [{ id: "s1", status: "completed" }],
        skipped_stages: [], artifacts: ["run.png"], error: "",
      }));
      const got = await s.svc.status(runId, sig());
      assert.equal(got["status"], st);
      assert.equal(got["from_disk"], true);
    }
  });

  it("disk fallback reconstructs a film hero from legacy H3 artifacts", async () => {
    const s = seat();
    const runId = "run-f5h3disk123456-00000005";
    const dir = join(s.state, "output", runId);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "_flow.json"), JSON.stringify({
      run_id: runId,
      status: "completed",
      stages: [{ id: "h3-film", status: "completed" }],
      artifacts: [
        `${dir}/h3-film/h3_t4_w1_00001_.mp4`,
        `${dir}/h3-film/h3_t4_film_audio_00001.flac`,
        `${dir}/h3-film/h3_t4_film_00002_.mp4`,
      ],
    }));
    const got = await s.svc.status(runId, sig());
    const stage = (got["stages"] as Array<Record<string, unknown>>)[0]!;
    assert.equal(stage["url"], "h3-film/h3_t4_film_00002_.mp4");
    assert.deepEqual(stage["gallery"], [
      { name: "h3-film/h3_t4_w1_00001_.mp4" },
      { name: "h3-film/h3_t4_film_audio_00001.flac" },
      { name: "h3-film/h3_t4_film_00002_.mp4" },
    ]);
  });

  it("disk enrichment refuses malformed rows and preserves explicit presentation", async () => {
    const s = seat();
    const write = (runId: string, row: Record<string, unknown>): void => {
      const dir = join(s.state, "output", runId);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, "_flow.json"), JSON.stringify(row));
    };
    const multi = "run-multi-stage-00000001";
    write(multi, { status: "completed", stages: [{ id: "a" }, { id: "b" }], artifacts: ["a.mp4"] });
    assert.deepEqual((await s.svc.status(multi, sig()))["stages"], [{ id: "a" }, { id: "b" }]);

    const empty = "run-empty-artifact-00000001";
    write(empty, { status: "completed", stages: [{ id: "a" }], artifacts: [] });
    assert.deepEqual((await s.svc.status(empty, sig()))["stages"], [{ id: "a" }]);

    const badStage = "run-bad-stage-00000001";
    write(badStage, { status: "completed", stages: [null], artifacts: ["a.mp4"] });
    assert.deepEqual((await s.svc.status(badStage, sig()))["stages"], [null]);

    const badName = "run-bad-name-00000001";
    write(badName, { status: "completed", stages: [{ id: "a" }], artifacts: ["notes.txt", 4, ""] });
    // THE TEXT-STROKE LAW (the 2026-10-24 tagger repair: txt IS a
    // text kind): the lone valid name enriches (url + gallery) while
    // the malformed entries (4, "") ride no row — junk is dropped,
    // never rowed, never fatal.
    assert.deepEqual((await s.svc.status(badName, sig()))["stages"], [{
      id: "a", url: "notes.txt", gallery: [{ name: "notes.txt" }],
    }]);

    const badArrays = "run-bad-arrays-00000001";
    write(badArrays, { status: "completed", stages: "bad", artifacts: "bad" });
    const badArrayRow = await s.svc.status(badArrays, sig());
    assert.equal(badArrayRow["stages"], "bad");
    assert.equal(badArrayRow["artifacts"], "bad");

    const explicit = "run-explicit-stage-00000001";
    write(explicit, {
      status: "completed",
      stages: [{ id: "a", url: "custom.mp4", gallery: [{ name: "custom.png" }] }],
      artifacts: ["h3_t4_film_00001_.mp4"],
    });
    assert.deepEqual((await s.svc.status(explicit, sig()))["stages"], [{
      id: "a", url: "custom.mp4", gallery: [{ name: "custom.png" }],
    }]);
  });

  it("a terminal husk in memory defers to a richer disk row; a queued-empty row stays live; unknown with no disk still refuses", async () => {
    const s = seat();
    // THE HUSK: completed in memory yet zero stages + zero artifacts
    // — the queue settled before the executor's rows landed. Disk
    // holds the rich row; status serves it (marked).
    const huskId = "run-f5husk123456-00000002";
    const dir = join(s.state, "output", huskId);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "_flow.json"), JSON.stringify({
      run_id: huskId, status: "completed", draft_id: "d1",
      stages: [{ id: "s1", status: "completed" }], skipped_stages: [],
      artifacts: ["film.mp4"], error: "",
    }));
    live(s, { runId: huskId, status: "completed", dir });
    const got = await s.svc.status(huskId, sig());
    assert.equal(got["from_disk"], true);
    assert.equal((got["stages"] as unknown[]).length, 1);

    // A genuinely-empty QUEUED row is legitimate (nothing yet) — stays live.
    const q = live(s, { runId: "run-f5queued1234-00000003" });
    const liveAns = await s.svc.status(q, sig());
    assert.equal(liveAns["from_disk"], undefined);
    assert.equal(liveAns["status"], "queued");

    // Unknown + no disk row → the door's refusal, unchanged.
    assert.equal((await remote(() => s.svc.status("run-f5none123456-00000004", sig()))).code, "runs/unknown-run");
  });

  it("a settled disk row without an error key resyncs status and adopts nothing", async () => {
    // THE SETTLED-TRUTH DOOR's error-less face (the stuck-run cure's
    // quiet half): a clean settle wrote NO error key — the durable
    // boundary carries only what the run said. The live row still
    // claiming running over that tree resyncs to the settled
    // verdict, and the live error text stands (nothing to adopt).
    const s = seat();
    const id = "run-f5noerr1234567-00000006";
    const dir = join(s.state, "output", id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "_flow.json"), JSON.stringify({
      run_id: id, status: "completed", draft_id: "d1",
      stages: [{ id: "s1", status: "completed" }], skipped_stages: [],
      artifacts: ["film.mp4"],
    }));
    live(s, { runId: id, status: "running", dir, error: "stale worker text" });
    const got = await s.svc.status(id, sig());
    assert.equal(got["status"], "completed");
    assert.equal(got["from_disk"], true);
    const row = s.core.runs.get(id) as RunRecord;
    assert.equal(row.status, "completed", "the live row now reads the settled verdict");
    assert.equal(row.error, "stale worker text", "no error key on disk adopts nothing");
  });

  it("terminal empty rows stay live when disk is absent or has no usable arrays", async () => {
    const s = seat();
    const noDisk = live(s, { runId: "run-terminal-no-disk", status: "completed" });
    const liveNoDisk = await s.svc.status(noDisk, sig());
    assert.equal(liveNoDisk["from_disk"], undefined);

    const malformedId = "run-terminal-malformed";
    const malformedDir = join(s.state, "output", malformedId);
    mkdirSync(malformedDir, { recursive: true });
    writeFileSync(join(malformedDir, "_flow.json"), JSON.stringify({
      status: "completed",
      stages: "not-an-array",
      artifacts: "not-an-array",
    }));
    live(s, { runId: malformedId, dir: malformedDir, status: "completed" });
    const malformed = await s.svc.status(malformedId, sig());
    assert.equal(malformed["from_disk"], undefined);
  });

  it("THE LIVE-ROW PLAN (efficiency Fix 2): a queued/running row with no stage rows projects its registered plan + card + age — never a bare 0/0", async () => {
    const s = seat();
    const q = live(s, {
      runId: "run-f2plan123456-00000005",
      status: "running",
      cardId: "h3-timeline",
      pipeline: "h3",
      createdAt: Date.now() / 1000 - 100,
      graphRows: [{
        id: "h3-film", type: "comfyui", input_from: [], input_names: {},
        outputs: {}, params: { workflow: { fat: "50KB of prompt JSON must never ride status" } },
      }],
    });
    const got = await s.svc.status(q, sig());
    assert.equal(got["status"], "running");
    assert.equal(got["from_disk"], undefined);
    assert.deepEqual(got["planned_stages"], [{ id: "h3-film", engine: "comfyui" }]);
    assert.equal(got["card"], "h3-timeline");
    assert.ok(typeof got["run_age_s"] === "number" && (got["run_age_s"] as number) >= 90);
    // a row WITH stage rows carries no plan (the stages are the truth)
    const w = live(s, {
      runId: "run-f2staged12345-00000006",
      status: "running",
      stages: [{ id: "s1", status: "running" } as RunStageRow],
    });
    const staged = await s.svc.status(w, sig());
    assert.equal(staged["planned_stages"], undefined);
  });

  it("status rewrites absolute artifact paths to route-relative (never a leading /)", async () => {
    // Stroke-82 fix (e): the executor harvests ABSOLUTE disk paths
    // into run.artifacts — serving them raw hands the browser
    // strings the media route cannot answer (a leading-/ path rides
    // toRunMediaUrl verbatim). status() rewrites each absolute path
    // against the run's out root; bare relatives pass through.
    const s = seat();
    const runId = "run-abcdef123456-7890abcd";
    const dir = join(s.state, "output", runId);
    mkdirSync(join(dir, "stage"), { recursive: true });
    const absTop = join(dir, "o.png");
    const absNested = join(dir, "stage", "v.mp4");
    writeFileSync(absTop, "img");
    writeFileSync(absNested, "vid");
    (s.core.runs as Map<string, RunRecord>).set(runId, {
      runId: runId as RunId,
      status: "completed",
      stages: [{ id: "s", name: "s", index: 0, status: "completed", outputs: {}, expected: {} }],
      skippedStages: [],
      artifacts: [absTop, absNested, "note.png"],
      error: "",
      draftId: draftIdOf("d1"),
      dir,
      testFlag: false,
      stopFlag: false,
      params: [],
      createdAt: 1,
      pipeline: "flow_inline",
      graphRows: [],
      outputNodes: [],
      initials: {},
    });
    const got = await s.svc.status(runId, sig());
    const arts = got["artifacts"] as string[];
    assert.equal(arts.length, 3);
    for (const a of arts) {
      assert.equal(typeof a, "string");
      assert.ok(a !== "", "no empty artifact rides the payload");
      assert.ok(!a.startsWith("/"), "route-relative, never absolute: " + a);
      assert.ok(!a.includes("/tmp"), "no disk root leaks: " + a);
    }
    // The strict branch: in-tree absolute paths rewrite under the run id.
    assert.match(arts[0] as string, /^run-[0-9a-f]+-[A-Za-z0-9_-]+\//);
    // THE RUN-DIR RELATIVE (024's self-critique #2): exactly one
    // run-id segment — the out-root-relative join doubled it
    // (`<run>/<run>/…`, a path that exists nowhere) until the
    // relativize moved onto the run dir.
    assert.equal(arts[0], runId + "/o.png");
    assert.equal(arts[1], runId + "/stage/v.mp4");
    // The bare relative passes through verbatim.
    assert.equal(arts[2], "note.png");
  });

  it("stop flags live runs (no seat: the flag is the authority); terminal rows refuse LOUD (the stuck-run cure, 2026-11-09)", async () => {
    const s = seat();
    const id = live(s);
    const ans = await s.svc.stop(id, sig());
    assert.deepEqual(ans, { run_id: id, status: "stopping" });
    assert.equal((s.core.runs.get(id) as RunRecord).stopFlag, true);
    const done = live(s, { runId: "run-done", status: "completed" });
    // THE LOUD REFUSAL (cards-run-row-truth): the old
    // `{error: "cannot stop run in state …"}` payload resolved as
    // success at every unwrapping client — the no-op press the burn
    // named. A settled row refuses with its own wire code.
    await assert.rejects(
      s.svc.stop(done, sig()),
      (e: unknown): boolean => {
        assert.ok(e instanceof RemoteError, "a RemoteError, not a payload");
        assert.equal((e as RemoteError).code, "runs/already-settled");
        assert.match((e as RemoteError).message, /completed/);
        return true;
      },
    );
  });

  it("THE REPORT SIDECAR MOUNT (2026-10-17): a run dir's <stem>.report.json rides the status stage INLINE, contract-judged", async () => {
    const s = seat();
    const runId = "run-rig-report";
    const dir = join(s.state, "output", runId);
    mkdirSync(join(dir, "3D"), { recursive: true });
    // The writer's own body (the withStageReports fold in runsRegistry.ts): a finished bench report entry, never a rig tuple.
    const report = { kind: "report", status: "fail", title: "Rig validation",
      chips: ["CRITICAL 1"], rows: { passed: false, critical_count: 1 } };
    writeFileSync(join(dir, "3D", "rigged.report.json"), JSON.stringify(report));
    const stage: RunStageRow = {
      id: "st1", name: "rig", index: 0, status: "completed",
      url: "rigged.glb", gallery: [{ name: "3D/rigged.glb" }] as never,
      outputs: {}, expected: {},
    };
    live(s, { runId, status: "completed", stages: [stage] });
    const got = await s.svc.status(runId, sig());
    const stages = got["stages"] as Array<Record<string, unknown>>;
    assert.deepEqual(stages[0]["reports"], { rigged: report });
    // a clean run's row never grows the key
    const bare = live(s, { runId: "run-rig-bare", status: "completed",
      stages: [{ id: "st1", name: "rig", index: 0, status: "completed", gallery: [{ name: "a.png" }] as never, outputs: {}, expected: {} }] });
    const bareRow = await s.svc.status(bare, sig());
    assert.equal("reports" in (bareRow["stages"] as Array<Record<string, unknown>>)[0], false);
  });

  it("the mount refuses loud: non-JSON and contract-unlawful sidecars warn + skip; an existing key wins", async () => {
    const s = seat();
    const runId = "run-rig-loud";
    const dir = join(s.state, "output", runId);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "broken.report.json"), "{not json");
    // a rig TUPLE is not a report entry — the contract refuses it
    writeFileSync(join(dir, "tuple.report.json"), JSON.stringify([true, [], { bones: 2 }]));
    const stage: RunStageRow = {
      id: "st1", name: "rig", index: 0, status: "completed",
      gallery: [{ name: "broken.glb" }, { name: "tuple.glb" }, { name: "kept.glb" }] as never,
      reports: { kept: { kind: "report", status: "pass" } } as never,
      outputs: {}, expected: {},
    };
    live(s, { runId, status: "completed", stages: [stage] });
    const got = await s.svc.status(runId, sig());
    const stages = got["stages"] as Array<Record<string, unknown>>;
    assert.deepEqual(stages[0]["reports"], { kept: { kind: "report", status: "pass" } });
    const warnings = got["warnings"] as string[];
    assert.equal(warnings.length, 2);
    assert.match(warnings[0], /broken\.report\.json is not JSON/);
    assert.match(warnings[1], /tuple\.report\.json refused by the bench result contract/);
  });
});

describe("withStageReports + sidecarReaderFor (the pure decorate, function-grain)", () => {
  const rep = (status: string): Record<string, unknown> =>
    ({ kind: "report", status, title: "Rig validation" });
  const withDir = (
    fn: (dir: string) => void,
  ): { row: Record<string, unknown>; dir: string } => {
    const dir = tmp();
    fn(dir);
    return { row: { run_id: "run-p", stages: [{ id: "s", gallery: [{ name: "3D/foo.glb" }] }] }, dir };
  };

  it("derives <stem>.report.json siblings from gallery names and the hero url (run-id prefix stripped)", () => {
    const { row, dir } = withDir((d) => {
      mkdirSync(join(d, "3D"), { recursive: true });
      writeFileSync(join(d, "3D", "foo.report.json"), JSON.stringify(rep("pass")));
    });
    row["stages"] = [{ id: "s", url: "run-p/3D/foo.glb", gallery: [{ name: "3D/foo.glb" }] }];
    const out = withStageReports(row, sidecarReaderFor(dir));
    assert.deepEqual((out["stages"] as Array<Record<string, unknown>>)[0]["reports"], { foo: rep("pass") });
  });

  it("the reader answers null for absent sidecars; a stage without candidates passes through untouched", () => {
    const read = sidecarReaderFor(tmp());
    assert.equal(read("nope.report.json"), null);
    const row = { run_id: "r", stages: [{ id: "s", gallery: [] }] };
    assert.equal(withStageReports(row as never, read), row);
  });

  it("prior warnings ride along; a skipped-only mount still warns", () => {
    const dir = tmp();
    writeFileSync(join(dir, "bad.report.json"), "~~");
    const out = withStageReports(
      { run_id: "r", warnings: ["existing"], stages: [{ id: "s", gallery: [{ name: "bad.glb" }] }] },
      sidecarReaderFor(dir),
    );
    assert.deepEqual(out["warnings"], ["existing", "report sidecar bad.report.json is not JSON — skipped"]);
  });

  it("junk gallery entries contribute no candidates (the sidecar tolerance, the 298/303/305 arm)", () => {
    // THE GALLERY TOLERANCE: the candidate fold reads the stage's
    // gallery bag as it stands — a null row, a bare-string row, an
    // empty-named row, and a dir-named row (no stem) each contribute
    // NOTHING, never throw. The row passes through untouched and no
    // sidecar is read.
    const dir = tmp();
    const seen: string[] = [];
    const read = (name: string): string | null => {
      seen.push(name);
      return null;
    };
    const row = {
      run_id: "run-p",
      stages: [{ id: "s", gallery: [null, "bare-string", { name: "" }, { name: "foo/" }] }],
    };
    const out = withStageReports(row as never, read);
    assert.equal(out, row);
    assert.deepEqual(seen, [], "no candidate, no read");
  });

  it("a hero url carrying the run-id prefix strips to the run-relative name (the 312 arm)", () => {
    // THE RUN-ID PREFIX STRIP: a stage url of `<run-id>/<rel>`
    // (the status door's own spelling) strips the `/<run-id>/` marker
    // before the sibling lookup — the sidecar beside the hero is
    // found by its run-relative name. The existing hero arm pins the
    // unprefixed half; this arm pins the prefixed half.
    const rep = (status: string): Record<string, unknown> =>
      ({ kind: "report", status, title: "Rig validation" });
    const dir = tmp();
    mkdirSync(join(dir, "3D"), { recursive: true });
    writeFileSync(join(dir, "3D", "foo.report.json"), JSON.stringify(rep("pass")));
    const row = {
      run_id: "run-p",
      stages: [{ id: "s", url: "http://x/run-p/3D/foo.glb", gallery: [] }],
    };
    const out = withStageReports(row as never, sidecarReaderFor(dir));
    assert.deepEqual((out["stages"] as Array<Record<string, unknown>>)[0]?.["reports"], { foo: rep("pass") });
  });
});

describe("film admission warn (F-6b)", () => {
  const GIB = 1024 ** 3;
  // Every arm pins its own endpoint config (a valid absolute URL
  // the stubbed fetch answers) — never the repo's data file.
  beforeEach(() => {
    const good = join(tmp(), "endpoint.json");
    writeFileSync(good, JSON.stringify({ url: "http://stubbed-engine" }));
    process.env["COMFYUI_ENDPOINT_CONFIG"] = good;
  });
  afterEach(() => {
    delete process.env["COMFYUI_ENDPOINT_CONFIG"];
  });
  const filmBody = (): Record<string, unknown> => ({
    draft_id: "d1",
    test: false,
    model: "h3-timeline",
    calls: [
      { start_frame: 0, end_frame: 124 },
      { start_frame: 124, end_frame: 243 },
      { start_frame: 243, end_frame: 362 },
    ],
    width: 1344,
    height: 768,
  });
  // The drafts doc rides the STAGES-LESS shape ({}): the door's
  // benchDoc spread materializes `stages: undefined` onto it, and the
  // malformed-stages voice (P7 B3) reads present-undefined as the
  // absent shape it echoes — silent. A genuinely malformed list
  // still warns; the runs-start wall pins both legs.
  const filmSeat = (): Seat => seat({
    phase1Card: (async (): Promise<unknown> => ({ card: "h3-timeline", skeleton: "s" })) as never,
    phase2Card: (async (): Promise<unknown> => ({ graph: {} })) as never,
  });
  const stubMem = (free: number, total: number): void => {
    vi.stubGlobal("fetch", async (url: unknown) => {
      // Mirror the real fetch: a baseless relative URL (the config
      // arm's "" + '/system_stats') throws — the stub answers only
      // absolute URLs.
      if (typeof url !== "string" || !url.startsWith("http")) throw new Error("no base");
      return {
        json: async () => ({ devices: [{ name: "cuda:0", vram_free: free, vram_total: total }] }),
      };
    });
  };

  it("THE SNAPSHOT-COERCION LAW (BRIEF14 finding #2 — the stringified persisted snapshot): the card door's sidecar carries the numbers the card received, never dsh's stringly encoding; the raw body still rides _request.json verbatim", async () => {
    stubMem(20 * GIB, 24.5 * GIB);
    try {
      const s = seat({
        phase1Card: (async (): Promise<unknown> => ({ card: "h3-timeline", skeleton: "s" })) as never,
        phase2Card: (async (): Promise<unknown> => ({ graph: {} })) as never,
        defsSync: (): unknown => new Map([
          ["h3-timeline", {
            schemaCarrier: { dict: { dur_frames: { type: "number" }, seed: { type: "number" } } },
          }],
        ]),
      }, {
        intent: "h3-timeline",
        stages: [{ id: "s_0", card: "h3-timeline", params: { dur_frames: "110", prompt: "kept" } }],
      });
      const ans = await s.svc.start({
        ...filmBody(),
        dur_frames: "110",
        seed: "42",
        prompt: "kept a string",
      }, sig());
      await settleWait(s, ans.run_id);
      // the run record's snapshot: declared numerics are numbers
      // The registry row has no overlap with a plain record, so
      // the snapshot face is read via unknown (type-only).
      const rec = s.core.runs.get(ans.run_id) as unknown as Record<string, unknown>;
      const snap = rec["cardSnapshot"] as { params: Record<string, unknown> };
      assert.equal(snap.params["dur_frames"], 110);
      assert.strictEqual(typeof snap.params["dur_frames"], "number");
      assert.equal(snap.params["seed"], 42);
      assert.equal(snap.params["prompt"], "kept a string");
      // the persisted sidecar (_flow.json) carries the typed truth
      const flow = JSON.parse(readFileSync(join(s.state, "output", ans.run_id, "_flow.json"), "utf8")) as Record<string, unknown>;
      const flowSnap = flow["card_snapshot"] as { params: Record<string, unknown> };
      assert.strictEqual(typeof flowSnap.params["dur_frames"], "number");
      // the BENCH snapshot rides the same law per stage: each row's
      // params coerce through its own card's carrier
      const benchSnap = flow["bench_snapshot"] as { stages: Array<{ params: Record<string, unknown> }> };
      assert.strictEqual(benchSnap.stages[0]?.params["dur_frames"], 110);
      assert.equal(benchSnap.stages[0]?.params["prompt"], "kept");
      // _request.json rides the SAME coerced body (the door feeds
      // both seats): the request sidecar itself now proves type
      // integrity — the finding's exact complaint — while the
      // structure/seam evidence (the compose echo's law) is
      // unchanged by the numeric fill.
      const req = JSON.parse(readFileSync(join(s.state, "output", ans.run_id, "_request.json"), "utf8")) as Record<string, unknown>;
      assert.strictEqual(req["dur_frames"], 110);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("a pressured engine warns on the run (the warn rides run_status)", async () => {
    stubMem(0.8 * GIB, 24.5 * GIB);
    try {
      const s = filmSeat();
      const ans = await s.svc.start(filmBody(), sig());
      const row = await s.svc.status(ans.run_id, sig());
      const warnings = row["warnings"] as string[];
      assert.equal(warnings.length, 1);
      assert.match(warnings[0] as string, /film admission/);
      assert.match(warnings[0] as string, /0\.8 of 24\.5 GiB free/);
      assert.match(warnings[0] as string, /3-window film/);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("headroom stays quiet; a dead stats read never blocks admission", async () => {
    stubMem(20 * GIB, 24.5 * GIB);
    try {
      const s = filmSeat();
      const ans = await s.svc.start(filmBody(), sig());
      assert.deepEqual((await s.svc.status(ans.run_id, sig()))["warnings"], []);
    } finally {
      vi.unstubAllGlobals();
    }
    vi.stubGlobal("fetch", async () => {
      throw new Error("engine down");
    });
    try {
      const s = filmSeat();
      const ans = await s.svc.start(filmBody(), sig());
      assert.equal(ans.status, "queued");
      assert.deepEqual((await s.svc.status(ans.run_id, sig()))["warnings"], []);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("an unreadable endpoint config skips the warn (admission never blocks on config)", async () => {
    const dir = tmp();
    const bad = join(dir, "endpoint.json");
    writeFileSync(bad, "{ not json");
    process.env["COMFYUI_ENDPOINT_CONFIG"] = bad;
    stubMem(0.8 * GIB, 24.5 * GIB);
    try {
      const s = filmSeat();
      const ans = await s.svc.start(filmBody(), sig());
      assert.equal(ans.status, "queued");
      assert.deepEqual((await s.svc.status(ans.run_id, sig()))["warnings"], []);
    } finally {
      delete process.env["COMFYUI_ENDPOINT_CONFIG"];
      vi.unstubAllGlobals();
    }
  });

  it("non-film cards never warn (the calls shape is the film lane's)", async () => {
    stubMem(0.8 * GIB, 24.5 * GIB);
    try {
      // the stages-less drafts shape — see filmSeat (the
      // malformed-stages voice reads the door's materialized
      // `stages: undefined` as absent, silent)
      const s = seat({
        phase1Card: (async (): Promise<unknown> => ({ card: "tts", skeleton: "s" })) as never,
        phase2Card: (async (): Promise<unknown> => ({ graph: {} })) as never,
      });
      const ans = await s.svc.start({ draft_id: "d1", test: false, model: "tts", text: "hi" }, sig());
      assert.deepEqual((await s.svc.status(ans.run_id, sig()))["warnings"], []);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("an h3 body with no computable spans never warns (nothing to warn about)", async () => {
    stubMem(0.8 * GIB, 24.5 * GIB);
    try {
      const s = filmSeat();
      const ans = await s.svc.start({ draft_id: "d1", test: false, model: "h3-timeline" }, sig());
      assert.deepEqual((await s.svc.status(ans.run_id, sig()))["warnings"], []);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("the multi-stage boundary (2026-09-25 — curated lane lifts the length gate; card flows stay validate-only)", () => {
  it("a HAND-AUTHORED multi-stage flow_inline still refuses, now naming the curated exception", async () => {
    const s = seat();
    const err = await remote(() =>
      s.svc.start(
        inlineBody({
          flow_inline: {
            id: "hand-authored",
            stages: [
              { id: "a", engine: "comfyui", outputs: { out: "image" } },
              { id: "b", engine: "comfyui", outputs: { out: "image" } },
            ],
          },
        }),
        sig(),
      ),
    );
    assert.equal(err.code, "runs/preview-scope");
    assert.match(err.message, /single-stage flow_inline runs only \(2 stages\)/);
    assert.match(err.message, /curated registry flows except/);
  });

  it("the curated-lane MECHANIC: an inline doc whose id names a registry flow passes the length gate (drives 2 merged rows)", async () => {
    // NOT a claim about image-upscale's own stages (they are card=
    // stages and refuse at the card gate, walled below) — this pins
    // the gate mechanic itself: the id-name check is what lifts the
    // single-stage policy for curated docs, and the merged worker
    // receives BOTH rows with the cross-stage wiring intact.
    const s = seat();
    const engine = engineSeat(s);
    // the engines SEAT (stroke 53's dispatch law — runOne reads
    // ctx.get("engines").resolve(id).executor, never a raw inject)
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    (ctx as unknown as Record<string, unknown>)["engines"] = {
      ids: (): string[] => ["comfyui"],
      resolve: (): { executor: FakeEngine } => ({ executor: engine }),
    };
    let seenRows: MergeRow[] | null = null;
    let seenNames: Record<string, Record<string, string>> | null = null;
    // The worker's write is invisible to CFA (a direct read narrows
    // to never), so the count rides a reader — declared-type reads
    // inside a closure narrow honestly.
    const seenRowCount = (): number => (seenRows === null ? 0 : seenRows.length);
    engine.onFlow = async (rows, _dir, inputNames): Promise<FlowResult> => {
      seenRows = rows;
      seenNames = inputNames;
      return { stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])), promptId: "p2" };
    };
    const r = (await s.svc.start(
      inlineBody({
        flow_inline: {
          id: "image-upscale",
          stages: [
            { id: "make", engine: "comfyui", params: WF, outputs: { image: "image" } },
            { id: "polish", engine: "comfyui", params: WF, outputs: { image: "image" }, inputs: { image: { stage: "make", output: "image" } } },
          ],
        },
      }),
      sig(),
    )) as { run_id?: string };
    const run = await settleWait(s, String(r["run_id"]));
    assert.equal(run.status, "completed", "the 2-stage curated doc drives the merged worker");
    assert.equal(run.stages.length, 2);
    assert.deepEqual(run.stages.map((st) => st.id), ["make", "polish"]);
    assert.equal(seenRowCount(), 2, "BOTH rows land in the one merged submit");
    assert.equal(
      seenNames !== null && seenNames["polish"] !== undefined ? seenNames["polish"]["image"] : "",
      "make.image",
      "the cross-stage wiring rides inputNames",
    );
  });

  it("THE ONE-EXECUTOR LAW: a curated doc naming two DIFFERENT engines refuses at claim, never mis-dispatched mid-flight", async () => {
    // runsExecute's mixed-engines refusal (the seat submits every row
    // to ONE executor — the first stage's engine): the curated lane
    // lifts the LENGTH gate, not the one-executor law. The real
    // engines seat carries comfyui (the host row registered it); the
    // arm registers 'craft' on the SAME seat so the START door's
    // membership check passes and the refusal under test is the
    // claim-time mixed voice itself — a flow that would otherwise
    // submit half its rows to the wrong executor.
    const s = seat();
    const engine = engineSeat(s);
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    // mount the real seat when this fiber carries none (the host row
    // injects 'engines' on its own fiber — the rig's bare ctx starts
    // with the default [comfyui] voice), then register the second
    // lawful id so the START membership check passes
    let engines = ctx.get("engines") as EnginesService | undefined;
    if (engines === undefined) engines = new EnginesService(ctx);
    engines.register("craft", {
      executor: {
        executeStages: async () => ({ stages: [], engineRef: undefined }),
      },
    });
    engine.onFlow = async (rows): Promise<FlowResult> =>
      ({ stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])), promptId: "p" });
    const r = (await s.svc.start(
      inlineBody({
        flow_inline: {
          id: "image-upscale",
          stages: [
            { id: "make", engine: "comfyui", params: WF, outputs: { image: "image" } },
            { id: "polish", engine: "craft", params: WF, outputs: { image: "image" }, inputs: { image: { stage: "make", output: "image" } } },
          ],
        },
      }),
      sig(),
    )) as { run_id?: string };
    const run = await settleWait(s, String(r["run_id"]));
    assert.equal(run.status, "failed");
    assert.match(run.error, /runs\/mixed-engines/);
    assert.match(run.error, /comfyui \+ craft/);
    assert.match(run.error, /one executor/);
  });

  it("the registry's CARD flows RUN on the {flow:} door (2026-10-04: the card stages compose)", async () => {
    // The VALIDATE-ONLY stamp is GONE. A registry row projects with
    // its `card` references intact and the inline compiler refuses
    // those, so every card flow (image-upscale and its kin; the
    // wrapper rows retired 2026-11-14) could validate but never start —
    // an app calling a named flow got 400 runs/preview-scope. The
    // start door now composes them through the SAME card walk the
    // bench run uses, so the compiler only ever sees compiled stages.
    const graph = { nodes: [{ id: "1", class_type: "SaveImage" }] };
    const s = seat({
      modelFacts: (): unknown => ({ m1: {} }),
      resolveCardFamily: (): unknown => "m1",
      modelMids: (): unknown => new Set<string>(),
      phase1Card: async (body: Record<string, unknown>): Promise<unknown> => ({
        skeleton: "up",
        card: String(body["card"] ?? ""),
        // the composed stage keeps the row's own params, so the card
        // arm's admission sees exactly what the flow declared
        params: body["params"] ?? {},
      }),
      phase2Card: async (): Promise<unknown> => ({
        graph,
        outputs: {},
        outputNodes: {},
      }),
    });
    const engine = engineSeat(s);
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    (ctx as unknown as Record<string, unknown>)["engines"] = {
      ids: (): string[] => ["comfyui"],
      resolve: (): { executor: FakeEngine } => ({ executor: engine }),
    };
    let seenRows: MergeRow[] | null = null;
    // the worker's write is invisible to CFA (a direct read narrows to
    // never), so the count rides a reader — the curated-lane arm's law
    const seenRowCount = (): number => (seenRows === null ? 0 : seenRows.length);
    engine.onFlow = async (rows): Promise<FlowResult> => {
      seenRows = rows;
      return { stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])), promptId: "p1" };
    };
    const r = (await s.svc.start(
      { draft_id: "d1", test: false, flow: "image-upscale" },
      sig(),
    )) as { run_id?: string };
    const run = await settleWait(s, String(r["run_id"]));
    assert.equal(run.status, "completed", "the named card flow RUNS");
    // both registry stages ran as ONE merged submit
    assert.equal(seenRowCount(), 2, "BOTH stages land in the one merged submit");
    const stages = run.stages.map((st) => st.id);
    assert.deepEqual(stages, ["make", "polish"]);
  });

    it("a card flow whose row renames the card's output channel renames the node bindings with it", async () => {
      // THE RECEIPT-GATE CURE (run-9f8bd60f8cb8): the rig row spells
      // outputs {body: "mesh"} over the card's own {default: "mesh"};
      // the compiled stage kept output_nodes {default: …} — the merged
      // worker bound the artifact under "default", the unbound sweep
      // published "body", and the receipt gate refused "default"
      // although the GLB sat fetched on disk. The rename follows the
      // bindings, so the merge row carries {body: …}.
      const graph = { nodes: [{ id: "1", class_type: "SaveImage" }] };
      const seen: Array<Record<string, unknown>> = [];
      const s = seat({
        modelFacts: (): unknown => ({ m1: {} }),
        resolveCardFamily: (): unknown => "m1",
        modelMids: (): unknown => new Set<string>(),
        phase1Card: async (body: Record<string, unknown>): Promise<unknown> => ({
          skeleton: "up",
          card: String(body["card"] ?? ""),
          params: body["params"] ?? {},
          outputs: { default: "mesh" },
        }),
        phase2Card: async (): Promise<unknown> => ({
          graph,
          outputs: { default: "mesh" },
          outputNodes: { default: "7" },
        }),
      });
      const engine = engineSeat(s);
      const ctx = (s.svc as unknown as { ctx: Context }).ctx;
      (ctx as unknown as Record<string, unknown>)["engines"] = {
        ids: (): string[] => ["comfyui"],
        resolve: (): { executor: FakeEngine } => ({ executor: engine }),
      };
      engine.onFlow = async (rows): Promise<FlowResult> => {
        for (const r of rows) seen.push({ outputNodes: r.outputNodes, outputs: r.outputs });
        return { stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])), promptId: "p1" };
      };
      const glbPath = join(tmpdir(), `receipt-gate-${Date.now()}-${process.pid}.glb`);
      writeFileSync(glbPath, "glb");
      // (re-homed 2026-11-14 from the retired body-to-somax wrapper —
      // character-factory's rig stage carries the same rename: the
      // rig card's {default: "mesh"} serves as the row's {body: "mesh"})
      const r = (await s.svc.start(
        { draft_id: "d1", test: false, flow: "character-factory", mesh: glbPath, prompt: "a test character" },
        sig(),
      )) as { run_id?: string };
      const run = await settleWait(s, String(r["run_id"]));
      assert.equal(run.status, "completed", "the renamed run completes its receipt");
      const rigRow = seen.find(
        (row) => Object.keys((row as Record<string, unknown>)["outputNodes"] as Record<string, unknown> ?? {}).includes("body"),
      );
      assert.ok(rigRow !== undefined, "the rig stage's merge row is present");
      assert.deepEqual(
        (rigRow as Record<string, unknown>)["outputNodes"],
        { body: "7" },
        "the binding rides the row's channel name, not the card's",
      );
    });

  it("a card flow whose card compose refuses names the FLOW stage and keeps the card plane's evidence", async () => {
    const s = seat({
      modelFacts: (): unknown => ({ m1: {} }),
      resolveCardFamily: (): unknown => "m1",
      modelMids: (): unknown => new Set<string>(),
      phase1Card: async (): Promise<unknown> => {
        throw new CardArmError(
          400,
          "lane presence: family 'z-image' declares checkpoint 'x.safetensors' but no store copy exists — fetch it: https://example/x",
          "lane_input_missing",
          undefined,
          undefined,
          undefined,
          { family: "z-image", slot: "checkpoint", missing: "x.safetensors", folders: ["checkpoints"], fetchUrl: "https://example/x", kind: "model" },
        );
      },
      phase2Card: async (): Promise<unknown> => {
        throw new Error("unreached phase2");
      },
    });
    const err = await remote(() =>
      s.svc.start({ draft_id: "d1", test: false, flow: "image-upscale" }, sig()),
    );
    assert.match(err.message, /flow stage "make"/, "the flow's own stage is named");
    assert.match(err.message, /fetch it: https:\/\/example\/x/, "the card plane's actionable message rides whole");
    assert.equal(err.code, "runs/lane-input-missing", "the card plane's own code classifies it, not a flows-only code");
  });

  // THE FLOW PARAMS OVERRIDE DOOR (the af-move commission, 2026-10-09):
  // the maker's `file_format: "fbx"` rode top-level and died silently
  // (run-6cb3a8e094fc) — the template's params were final, so the FBX
  // export was unreachable from the flow door. The door overlays
  // body params onto the expanded stages, admitted by the cards'
  // declared surface (CardDeclRow.admits): flat = exactly one
  // admitting stage; {stage_id: {…}} = that stage, keys admitted.
  describe("the flow params override door", () => {
    const phase1SeesDecls = (decls: Record<string, { admits: readonly string[]; schemaNames?: readonly string[] }>) => {
      const bodies: Array<Record<string, unknown>> = [];
      const graph = { nodes: [{ id: "1", class_type: "SaveImage" }] };
      const s = seat({
        cardDecls: (): unknown =>
          Object.fromEntries(Object.entries(decls).map(([card, d]) => [card, { schemaNames: [], ...d }])),
        modelFacts: (): unknown => ({ m1: {} }),
        resolveCardFamily: (): unknown => "m1",
        modelMids: (): unknown => new Set<string>(),
        phase1Card: async (body: Record<string, unknown>): Promise<unknown> => {
          bodies.push({ ...body });
          return { skeleton: "up", card: String(body["card"] ?? ""), params: body["params"] ?? {} };
        },
        phase2Card: async (): Promise<unknown> => ({ graph, outputs: {}, outputNodes: {} }),
      });
      const engine = engineSeat(s);
      const ctx = (s.svc as unknown as { ctx: Context }).ctx;
      (ctx as unknown as Record<string, unknown>)["engines"] = {
        ids: (): string[] => ["comfyui"],
        resolve: (): { executor: FakeEngine } => ({ executor: engine }),
      };
      engine.onFlow = async (rows): Promise<FlowResult> => ({
        stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])),
        promptId: "p1",
      });
      return { s, bodies };
    };
    const phase1SeesBodies = (admits: Record<string, readonly string[]>) =>
      phase1SeesDecls(Object.fromEntries(Object.entries(admits).map(([card, a]) => [card, { admits: a }])));

    it("a flat value overlays the one admitting stage's params (and only it)", async () => {
      const { s, bodies } = phase1SeesBodies({
        "image-gen": ["prompt", "seed", "model"],
        "upscale-tools": ["scale", "file_format"],
      });
      const r = (await s.svc.start(
        { draft_id: "d1", test: false, flow: "image-upscale", params: { file_format: "fbx" } },
        sig(),
      )) as { run_id?: string };
      await settleWait(s, String(r["run_id"]));
      const byCard = Object.fromEntries(bodies.map((b) => [String(b["card"]), b]));
      assert.equal(
        (byCard["upscale-tools"] as Record<string, unknown>)["file_format"],
        "fbx",
        "the override lands on the admitting stage",
      );
      assert.equal(
        "file_format" in (byCard["image-gen"] as Record<string, unknown>),
        false,
        "the non-admitting stage rides the template verbatim",
      );
    });

    it("THE SHARED ADMISSION SURFACE (audit J-E2): a knob the admits row omits still admits at the override door", async () => {
      const { s, bodies } = phase1SeesDecls({
        "image-gen": { admits: [], schemaNames: ["prompt", "seed"] },
        "upscale-tools": { admits: ["scale"] },
      });
      const r = (await s.svc.start(
        { draft_id: "d1", test: false, flow: "image-upscale", params: { make: { seed: 7 } } },
        sig(),
      )) as { run_id?: string };
      await settleWait(s, String(r["run_id"]));
      const byCard = Object.fromEntries(bodies.map((b) => [String(b["card"]), b]));
      assert.equal(
        (byCard["image-gen"] as Record<string, unknown>)["seed"], 7,
        "the declared knob rides the override — compose and start judge ONE surface",
      );
    });

    it("THE SHARED ADMISSION SURFACE (audit J-E2): a prefix* admit row admits its prefixed keys", async () => {
      const { s, bodies } = phase1SeesDecls({
        "image-gen": { admits: ["file_*"] },
        "upscale-tools": { admits: [] },
      });
      const r = (await s.svc.start(
        { draft_id: "d1", test: false, flow: "image-upscale", params: { file_format: "fbx" } },
        sig(),
      )) as { run_id?: string };
      await settleWait(s, String(r["run_id"]));
      const byCard = Object.fromEntries(bodies.map((b) => [String(b["card"]), b]));
      assert.equal(
        (byCard["image-gen"] as Record<string, unknown>)["file_format"], "fbx",
        "the wildcard admit row admits the prefix at BOTH doors",
      );
    });

    it("N1 — the declared twin pins BOTH stages: a flat params.seed stamps make + polish, so the stated seed reaches both samplers", async () => {
      // N1 (2026-11-15): the flow door's seed never reached the
      // sampler — same flow, same seed, randomized takes. The row
      // declares the twin (tool.overlays seed → make + seed →
      // polish); the flat shape now stamps BOTH through the
      // declared semantic instead of refusing as ambiguous, on the
      // real image-upscale row with both cards admitting seed.
      const { s, bodies } = phase1SeesDecls({
        "image-gen": { admits: [], schemaNames: ["prompt", "seed", "model"] },
        "upscale-tools": { admits: [], schemaNames: ["seed", "resolution"] },
      });
      const r = (await s.svc.start(
        { draft_id: "d1", test: false, flow: "image-upscale", params: { seed: 73070 } },
        sig(),
      )) as { run_id?: string };
      await settleWait(s, String(r["run_id"]));
      const byCard = Object.fromEntries(bodies.map((b) => [String(b["card"]), b]));
      assert.equal(
        (byCard["image-gen"] as Record<string, unknown>)["seed"], 73070,
        "the make stage carries the stated seed — the take reproduces",
      );
      assert.equal(
        (byCard["upscale-tools"] as Record<string, unknown>)["seed"], 73070,
        "the polish stage carries the same stated seed — no per-stage mint",
      );
    });

    it("N1 — a top-level seed on a {flow:} press refuses LOUD naming params, never mints behind the dead knob", async () => {
      // N1's other half: _request.json carried seed: 73070 at the
      // top while both stages minted fresh — the knob died silently
      // wearing a promise. The door refuses before any run
      // registers, with the corrected spelling.
      const { s } = phase1SeesDecls({
        "image-gen": { admits: [], schemaNames: ["prompt", "seed", "model"] },
        "upscale-tools": { admits: [], schemaNames: ["seed", "resolution"] },
      });
      const err = await remote(() =>
        s.svc.start(
          { draft_id: "d1", test: false, flow: "image-upscale", seed: 73070 },
          sig(),
        ),
      );
      assert.match(err.message, /top-level.*"seed"/s);
      assert.match(err.message, /inside params \(\{seed: N\}\)/);
    });

    it("N1 shared law — validate rides the same twin: a flat params.seed passes the overlay, a top-level seed refuses", async () => {
      // F1 shared law: both doors ride applyFlowParamsOverride at
      // the same seam, so both must agree on the twin. Validate
      // with the flat seed must NOT hear ambiguous; with the
      // top-level seed it must hear the params spelling.
      // validate runs the card gate too, so its seat carries
      // BOTH the admission rows (the overlay's read) and the defs
      // (the gate's read) — same flow, same seed, same twin.
      const defs = new Map([
        ["image-gen", { requiresModel: false, schema: (p: unknown): unknown => p }],
        ["upscale-tools", { requiresModel: false, schema: (p: unknown): unknown => p }],
      ]);
      const v = seat({
        cardDecls: (): unknown => ({
          "image-gen": { boarded: ["m1"], schemaNames: ["prompt", "seed", "model"] },
          "upscale-tools": { boarded: ["m1"], schemaNames: ["seed", "resolution"] },
        }),
        defsSync: (): unknown => defs,
      });
      const ok = await v.svc.validate(
        { draft_id: "d1", test: false, flow: "image-upscale", params: { seed: 73070 } },
        sig(),
      );
      assert.equal((ok as { status?: unknown; ok?: unknown })["ok"] ?? true, true);
      const err = await remote(() =>
        v.svc.validate(
          { draft_id: "d1", test: false, flow: "image-upscale", seed: 73070 },
          sig(),
        ),
      );
      assert.match(err.message, /top-level.*"seed"/s);
    });

    it("a flat key two stages admit refuses AMBIGUOUS before any run registers", async () => {
      const { s } = phase1SeesBodies({
        "image-gen": ["file_format"],
        "upscale-tools": ["file_format"],
      });
      const err = await remote(() =>
        s.svc.start(
          { draft_id: "d1", test: false, flow: "image-upscale", params: { file_format: "fbx" } },
          sig(),
        ),
      );
      assert.match(err.message, /admitted by 2 stages .*ambiguous/s);
      assert.match(err.message, /"make", "polish"/, "both stages are named");
    });

    it("a flat key no stage admits names the key and teaches the targeted spelling", async () => {
      const { s } = phase1SeesBodies({
        "image-gen": ["prompt"],
        "upscale-tools": ["scale"],
      });
      const err = await remote(() =>
        s.svc.start(
          { draft_id: "d1", test: false, flow: "image-upscale", params: { file_format: "fbx" } },
          sig(),
        ),
      );
      assert.match(err.message, /no stage of flow image-upscale admits param "file_format"/);
      assert.match(err.message, /\{stage_id: \{file_format: …\}\}/);
    });

    it("a stage-targeted object rides that stage (keys admitted), unknown stage or key refuses loud", async () => {
      const { s, bodies } = phase1SeesBodies({
        "image-gen": ["prompt", "seed"],
        "upscale-tools": ["scale"],
      });
      const r = (await s.svc.start(
        { draft_id: "d1", test: false, flow: "image-upscale", params: { make: { seed: 7 } } },
        sig(),
      )) as { run_id?: string };
      await settleWait(s, String(r["run_id"]));
      const byCard = Object.fromEntries(bodies.map((b) => [String(b["card"]), b]));
      assert.equal((byCard["image-gen"] as Record<string, unknown>)["seed"], 7);

      const noStage = await remote(() =>
        s.svc.start(
          { draft_id: "d1", test: false, flow: "image-upscale", params: { s_9: { seed: 7 } } },
          sig(),
        ),
      );
      assert.match(noStage.message, /"s_9" names no stage of flow image-upscale/);

      const noKey = await remote(() =>
        s.svc.start(
          { draft_id: "d1", test: false, flow: "image-upscale", params: { make: { qvoice: "x" } } },
          sig(),
        ),
      );
      assert.match(noKey.message, /card "image-gen" does not admit param "qvoice"/);
    });
  });
});

describe("cross-roots manifest (§23)", () => {
  const richDoc = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
    status: "completed",
    draft_id: "d1",
    pipeline: "h3-timeline",
    stages: [{ id: "s", status: "completed" }],
    artifacts: ["film.mp4"],
    ...extra,
  });
  const plant = (root: string, runId: string, doc: Record<string, unknown>): void => {
    mkdirSync(join(root, "output", runId), { recursive: true });
    writeFileSync(join(root, "output", runId, "_flow.json"), JSON.stringify(doc));
  };
  const withMaker = (fn: (maker: string) => Promise<void>): (() => Promise<void>) => async () => {
    const maker = tmp();
    MAKER_EXTRAS = [maker];
    try {
      await fn(maker);
    } finally {
      MAKER_EXTRAS = [];
    }
  };

  it("status resolves a run living only on the second root (names its root)", withMaker(async (maker) => {
    const s = seat();
    plant(maker, "run-maker1", richDoc());
    const got = await s.svc.status("run-maker1", sig());
    assert.equal(got["from_disk"], true);
    assert.equal(got["served_from"], maker);
  }));

  const liveRow = (s: Seat): string => {
    const row: RunRecord = {
      // The fixture brands at its construction door (arbitrary label).
      runId: "run-live" as RunId,
      status: "queued",
      stages: [],
      skippedStages: [],
      artifacts: [],
      error: "",
      draftId: draftIdOf("d1"),
      dir: join(s.state, "output", "run-live"),
      testFlag: false,
      stopFlag: false,
      params: [],
      createdAt: 1,
      pipeline: "flow_inline",
      graphRows: [],
      outputNodes: [],
      initials: {},
    };
    (s.core.runs as Map<string, RunRecord>).set(row.runId, row);
    return row.runId;
  };

  it("own root wins the collision; live rows name the seat root", withMaker(async (maker) => {
    const s = seat();
    plant(s.state, "run-both1", richDoc({ pipeline: "own-pipe" }));
    plant(maker, "run-both1", richDoc({ pipeline: "maker-pipe" }));
    const got = await s.svc.status("run-both1", sig());
    assert.equal(got["served_from"], s.state);
    const id = liveRow(s);
    assert.equal((await s.svc.status(id, sig()))["served_from"], s.state);
  }));

  it("misses name every searched root (status + stop)", withMaker(async (maker) => {
    const s = seat();
    const miss = await remote(() => s.svc.status("run-x", sig()));
    assert.ok(miss.message.includes(s.state), miss.message);
    assert.ok(miss.message.includes(maker), miss.message);
    const stopMiss = await remote(() => s.svc.stop("run-x", sig()));
    assert.equal(stopMiss.code, "runs/run-unknown");
    assert.ok(stopMiss.message.includes(maker), stopMiss.message);
  }));

  it("list unions both roots; every row names its root; own wins collisions", withMaker(async (maker) => {
    const s = seat();
    plant(s.state, "run-own1", richDoc());
    plant(maker, "run-mk1", richDoc());
    plant(s.state, "run-both2", richDoc({ pipeline: "own-pipe" }));
    plant(maker, "run-both2", richDoc({ pipeline: "maker-pipe" }));
    const listed = await s.svc.list("50", sig());
    // The scan total counts every dir in every tree (the collision
    // exists on both); the SERVED rows dedupe to one per run-id.
    assert.equal(listed.count, 4);
    assert.equal(listed.runs.length, 3);
    const byId = new Map(listed.runs.map((r) => [r["run_id"], r]));
    assert.equal(byId.get("run-own1")?.["served_from"], s.state);
    assert.equal(byId.get("run-mk1")?.["served_from"], maker);
    assert.equal(byId.get("run-both2")?.["served_from"], s.state);
  }));
});

// ── THE ONE-PRESS ONE-CARD LAW, EVERY ARM (operator, 2026-10-26:
// "WHEN I RUN A CARD INDEPENDENTLY, OTHER CARDS RUN TOO????????",
// superseding the 2026-10-10 restage shape while keeping its
// invariant — "there is ALWAYS FromStage links ... NO BREAKAGE FROM
// THIS. EVER." — as RESOLUTION: the wire rides the resolved param,
// and the bench composes only on the draft door). These pin that the
// single-card press stays single whatever the bench carries, and the
// draft-door bench run is REAL — every stage composed, every wire
// riding into the merged doc — identical whoever authored it.
describe("the one-press one-card law — the press is one card, and the draft-door bench run is real", () => {
  const wiredBench = {
    stages: [
      { id: "s_0", card: "image-gen", params: { model: "m1", prompt: "a harbour" } },
      {
        id: "s_1",
        card: "image-edit",
        // the spell + the edge: how a FromStage link is stored
        params: { model: "m1", input_images: ["$input_images"] },
        inputs: { input_images: { stage: "s_0", output: "default" } },
        outputs: { default: "image" },
      },
    ],
  };

  it("a single-card press over the wired bench composes ONE card — the fan-out is dead", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      wiredBench,
    );
    // the GUI's press shape: the wire already resolved to the
    // upstream's last result (THE PARAM IS THE WIRE)
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x", input_images: ["/melite-media/runs/run-up-1/s_0/a.png"] } },
      sig(),
    )) as { run_id: string };
    assert.ok(ans.run_id !== "", "the pressed card ran");
    const row = s.core.runs.get(ans.run_id) as unknown as {
      stages: Array<{ id: string; input_names?: Record<string, string> }>;
      inputNames?: Record<string, Record<string, string>>;
    };
    // THE FAN-OUT KILL, second seat: exactly one stage (the restage
    // composed BOTH — the red arm's count)
    assert.equal(row.stages.length, 1, "ONE stage — the wired sibling did not run");
    // and the one stage carries an EMPTY edge map (inputNames: {}),
    // the card arm's own stamp: the wire rode resolved in params,
    // never a FromStage link naming a stage this run never composed
    const sid = (row.stages[0] as { id: string }).id;
    assert.deepEqual(
      row.inputNames?.[sid] ?? {},
      {},
      "no stage-input edges — the resolved param is the wire",
    );
  });

  it("the DRAFT-DOOR press over the same bench composes every stage with every wire riding", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      wiredBench,
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false },
      sig(),
    )) as { run_id: string };
    assert.ok(ans.run_id !== "", "the bench ran on its own door");
    const row = s.core.runs.get(ans.run_id) as unknown as {
      stages: Array<{ id: string }>;
      inputNames?: Record<string, Record<string, string>>;
    };
    assert.equal(row.stages.length, 2, "BOTH stages are in the one run — the bench door composes the bench");
    // THE MERGE READS input_names (stage → {channel: "stage.output"}) —
    // the compiled edge map, which is where a FromStage link becomes a
    // link. Assert THAT, not the bench's storage shape: the bench row
    // is the input, the run's input_names is the wire.
    assert.deepEqual(
      row.inputNames,
      { s_0: {}, s_1: { input_images: "s_0.default" } },
      "THE WIRE RIDES — the run's input map is what the merged worker links " +
      "(s_0.default into the consuming stage), so the bench's edge is a real link, not a discarded row",
    );
  });

  it("an UNWIRED bench takes the single-card arm too (the card arm is the model door's only shape now)", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      { stages: [{ id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } }] },
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x" } },
      sig(),
    )) as { run_id: string };
    assert.ok(ans.run_id !== "", "the clean single-card run still registers");
    const row = s.core.runs.get(ans.run_id) as unknown as { stages: unknown[] };
    assert.equal(row.stages.length, 1, "one stage — the card arm, unchanged");
  });

  it("a SELF-wire is still named as the cycle it is (a cycle composes nothing, in any arm)", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: {} } },
      {
        stages: [{
          id: "s_1", card: "image-edit",
          params: { model: "m1", input_images: ["$input_images"] },
          inputs: { input_images: { stage: "s_1", output: "default" } },
        }],
      },
    );
    const err = await remote(() =>
      s.svc.start({ draft_id: "d1", test: false, model: "m1", params: { prompt: "x" } }, sig()),
    );
    assert.equal(err.code, "runs/invalid-request");
    assert.match(err.message, /SELF-WIRE/);
    assert.equal(s.core.runs.size, 0);
  });

  it("THE ENGINE IS DERIVED, NOT AUTHORED: a card stage with no engine composes (one schema for the whole bench)", async () => {
    // the same stage a hand-authored body would send: a card, params,
    // no engine. It must compose exactly like the GUI's row.
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      { stages: [{ id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } }] },
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x" } },
      sig(),
    )) as { run_id: string };
    assert.ok(ans.run_id !== "", "an engine-less card stage composes — the door derives the card plane's engine");
  });

  // ── F21 — the claimed bench stage is JUDGED, never trusted (the
  //    benchStageIdOf contract): a claim must name a row of the very
  //    draft the press read, because the settle mirror addresses the
  //    draft row by that id — a stale claim would stamp a row nobody
  //    pressed. The ONE exception is a failed snapshot read: no doc,
  //    nothing to judge against, the claim rides (the row names the
  //    absent snapshot so the wand knows to restore). ──────────────
  it("a bench_stage_id naming NO row of the draft refuses at the door, and mints nothing", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      { stages: [{ id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } }] },
    );
    const err = await remote(() =>
      s.svc.start(
        { draft_id: "d1", test: false, model: "m1", params: { prompt: "x" }, bench_stage_id: "s_9" },
        sig(),
      ),
    );
    assert.equal(err.code, "runs/invalid-request");
    assert.match(err.message, /bench_stage_id "s_9" names no stage row of draft "d1"/);
    assert.equal(s.core.runs.size, 0, "a foreign claim never mints a run");
  });

  it("the claim BINDS when the doc knows the row; a failed snapshot read TRUSTS it and names the absence", async () => {
    const bound = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      { stages: [{ id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } }] },
    );
    const ans = (await bound.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x" }, bench_stage_id: "s_0" },
      sig(),
    )) as { run_id: string };
    const row = bound.core.runs.get(ans.run_id) as unknown as {
      stages: Array<{ benchStageId?: string }>;
    };
    assert.equal(row.stages[0]?.benchStageId, "s_0",
      "the press's claim is the draft row the settle mirror addresses");
    // THE OUTAGE: the existence probe answers, the SNAPSHOT read fails —
    // there is no doc to judge the claim against, so it rides verbatim
    const dark = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      { stages: [{ id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } }] },
    );
    const ctx = (dark.svc as unknown as { ctx: Context }).ctx;
    const drafts = (ctx as unknown as {
      draftsRemote: { get: (id: string, signal: AbortSignal) => Promise<unknown> };
    }).draftsRemote;
    const real = drafts.get.bind(drafts);
    let calls = 0;
    drafts.get = async (id: string, signal: AbortSignal): Promise<unknown> => {
      calls += 1;
      if (calls > 1) throw new Error("transport down");
      return await real(id, signal);
    };
    const darkAns = (await dark.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x" }, bench_stage_id: "s_7" },
      sig(),
    )) as { run_id: string };
    const darkRow = dark.core.runs.get(darkAns.run_id) as unknown as {
      stages: Array<{ benchStageId?: string }>;
      warnings?: string[];
    };
    assert.equal(darkRow.stages[0]?.benchStageId, "s_7",
      "with no snapshot the claim is trusted, never silently dropped");
    assert.ok(
      (darkRow.warnings ?? []).some((w) => /bench snapshot read failed/.test(w)),
      "the row names the absent snapshot: " + JSON.stringify(darkRow.warnings),
    );
  });

  it("a claim over a STAGELESS doc refuses — a doc with no rows names nothing", async () => {
    // benchStageIdOf's non-array face: a fresh draft whose doc never
    // materialized stage rows ({} — the seat's own default) carries
    // no membership ledger, so ANY claim is foreign and refuses
    // naming the stage, and nothing mints.
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
    );
    const err = await remote(() =>
      s.svc.start(
        { draft_id: "d1", test: false, model: "m1", params: { prompt: "x" }, bench_stage_id: "s_9" },
        sig(),
      ),
    );
    assert.equal(err.code, "runs/invalid-request");
    assert.match(err.message, /bench_stage_id "s_9" names no stage row of draft "d1"/);
    assert.equal(s.core.runs.size, 0, "a claim over a stageless doc never mints a run");
  });

  it("a single ID-LESS row answers the card skeleton — the positional fallback's own spelling", async () => {
    // benchStageIdOf's unclaimed face: one bench row with no id
    // string is exactly one candidate — no claim needed, no
    // ambiguity — so the row is stamped the composed skeleton, the
    // same namespace the digest minted before the claim law.
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      { stages: [{ card: "image-gen", params: { model: "m1", prompt: "x" } }] },
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x" } },
      sig(),
    )) as { run_id: string };
    const row = s.core.runs.get(ans.run_id) as unknown as {
      stages: Array<{ benchStageId?: string }>;
    };
    assert.equal(row.stages[0]?.benchStageId, "edit",
      "an id-less single row is stamped the composed skeleton");
  });

  it("a snapshot outage that rejects with a BARE STRING still voices — the claim rides, the warning names it", async () => {
    // The dark arm's transport twin: some lanes reject with a bare
    // string (a fetch shim's own voice, never an Error instance) —
    // the snapshot warning stringifies the value itself, never
    // "[object Object]", and the unjudgeable claim still rides.
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      { stages: [{ id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } }] },
    );
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    const drafts = (ctx as unknown as {
      draftsRemote: { get: (id: string, signal: AbortSignal) => Promise<unknown> };
    }).draftsRemote;
    const real = drafts.get.bind(drafts);
    let calls = 0;
    drafts.get = async (id: string, signal: AbortSignal): Promise<unknown> => {
      calls += 1;
      if (calls > 1) throw "transport down";
      return await real(id, signal);
    };
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false, model: "m1", params: { prompt: "x" }, bench_stage_id: "s_7" },
      sig(),
    )) as { run_id: string };
    const row = s.core.runs.get(ans.run_id) as unknown as {
      stages: Array<{ benchStageId?: string }>;
      warnings?: string[];
    };
    assert.equal(row.stages[0]?.benchStageId, "s_7",
      "with no snapshot the claim is trusted, never silently dropped");
    assert.ok(
      (row.warnings ?? []).some((w) => /bench snapshot read failed.*transport down/.test(w)),
      "the warning voices the bare-string rejection itself: " + JSON.stringify(row.warnings),
    );
  });
});

// ── THE WIRE CENSUS (benchWiring, the pure projection): the door's
//    self-wire and cross-wire discrimination reads THIS fold, so its
//    own tolerances are law — junk rows, junk inputs, and entries
//    that are not stage wires contribute NOTHING, and a wire's label
//    carries the output port only when it names one. ──────────────

describe("benchWiring (the pure wire census)", () => {
  it("junk rows and junk inputs contribute nothing, never throw", () => {
    const w = benchWiring({
      stages: [
        null,
        "a bare string row",
        { id: "s_0" },
        { id: "s_1", inputs: null },
        { id: "s_2", inputs: "junk" },
        { id: "s_3", inputs: ["array"] },
        { id: "s_4", inputs: {} },
      ],
    });
    assert.deepEqual(w, { cross: [], self: [] });
  });

  it("entries that are not stage wires are skipped, never guessed", () => {
    const w = benchWiring({
      stages: [
        {
          id: "s_0",
          inputs: {
            a: null,
            b: "a string binding",
            c: 42,
            d: { weird: true },
            e: { stage: 42, output: "x" },
          },
        },
      ],
    });
    assert.deepEqual(w, { cross: [], self: [] });
  });

  it("a wire's label names the output port only when it carries one, and self/cross split by target", () => {
    const w = benchWiring({
      stages: [
        {
          id: "s_1",
          inputs: {
            with_port: { stage: "s_0", output: "default" },
            bare: { stage: "s_0" },
            own: { stage: "s_1" },
          },
        },
      ],
    });
    assert.deepEqual(w.cross, ["with_port <- s_0.default", "bare <- s_0"]);
    assert.deepEqual(w.self, ["own <- s_1"]);
  });

  it("a bench without a stages array carries no wires (the non-array fallback, the 453 arm)", () => {
    // THE NON-ARRAY FALLBACK: benchWiring reads the bench doc as it
    // stands — a doc with no stages array (an emptied bench, a
    // hand-written doc without stages) declares no wire, never throws.
    // The junk-rows arm pins the array half; this arm pins the
    // non-array half.
    assert.deepEqual(benchWiring({}), { cross: [], self: [] });
    assert.deepEqual(benchWiring({ stages: "junk" }), { cross: [], self: [] });
  });
});

// ── THE UPSCALE RESOLVER'S OWN TOLERANCES (resolveUpscaleChainRunIds,
//    the 2387 arm): a non-object upscale entry (null, a bare store
//    spelling, an array) is byte-untouched — only an id-grammar
//    chain_run string ever reaches the registry. ────────────────────

describe("the upscale chain-run resolver's tolerances", () => {
  it("non-object upscale entries pass through byte-untouched, never a registry read", () => {
    const s = seat();
    const bag = [null, "plain-store", 42, ["array"]];
    const out = s.svc.resolveUpscaleChainRunIds({ params: { upscale: bag } } as never);
    assert.deepEqual(out.params?.["upscale"], bag);
  });
});

// ── THE BENCH COMPOSE'S OWN TOLERANCES (composeBenchStages through
//    the start door): a junk row among the stages is skipped (the
//    good stages still compose), an id-less row is MINTED the
//    positional spelling, an array-shaped params bag reads as empty,
//    and a row that names no card REFUSES naming the stage. ────────

describe("the bench compose's tolerances", () => {
  it("a familyless stage composes by its OWN card id — the stroke-3 walk (the rig hop, af-move 2026-10-09)", async () => {
    // THE RIG HOP'S STOP (the af-move commission, 2026-10-09): the
    // rig stage (character-factory) carries NO model key — mode auto IS the
    // family selection. The compose's old mid fallback (`?? ""`)
    // handed phase-1 an empty address ("model id \"\" is not a legal
    // identifier"); the cure mirrors the validate walk: mid = the
    // card id, the body verbatim — an injected model key would hit
    // the board check before the familyless card-unit arm resolved.
    const saw: Array<{ mid: unknown; bodyModel: unknown }> = [];
    const s = seat(
      {
        phase1Card: async (body: Record<string, unknown>, mid: string): Promise<unknown> => {
          saw.push({ mid, bodyModel: body["model"] });
          return { skeleton: "edit", card: "image-edit" };
        },
        phase2Card: async (): Promise<unknown> => ({
          graph: { "1": { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
          outputs: {},
          outputNodes: {},
        }),
      },
      {
        stages: [
          { id: "s_0", card: "image-gen", params: { model: "z-image", prompt: "x" } },
          {
            id: "s_1",
            card: "rig",
            params: { mode: "auto" },
          },
        ],
      },
    );
    // the draft door (the bench walk's own press — the one-press
    // one-card law keeps single-card presses off the bench compose)
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false },
      sig(),
    )) as { run_id: string };
    assert.ok(ans.run_id !== "", "the familyless stage composes — the run registered");
    assert.equal(s.core.runs.size, 1);
    // THE WALK'S SHAPE: the familyed stage rides its named model; the
    // familyless one composes under its card id with NO model key in
    // the body (the board check never fires).
    assert.deepEqual(saw, [
      { mid: "z-image", bodyModel: "z-image" },
      { mid: "rig", bodyModel: undefined },
    ]);
  });

  it("a junk row is skipped; the good stage composes and the run registers", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      {
        stages: [
          null,
          "junk row",
          { id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
        ],
      },
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false },
      sig(),
    )) as { run_id: string };
    assert.ok(ans.run_id !== "", "the junk rows cost nothing — the bench ran");
    assert.equal(s.core.runs.size, 1);
  });

  it("an id-less row and an array-shaped params bag both ride (minted id, empty params)", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      {
        stages: [
          // the bench compose mints the id and empties the junk
          // params bag (the draft door is this walk's own press)
          { id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } },
          {
            card: "image-edit",
            params: ["array-shaped"],
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
        ],
      },
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false },
      sig(),
    )) as { run_id: string };
    assert.ok(ans.run_id !== "", "the minted id and emptied params compose");
    assert.equal(s.core.runs.size, 1);
  });

  it("a stage that names no card REFUSES naming the stage — the bench composes card stages only", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      {
        stages: [
          { id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
          { id: "s_2", params: { tool: "mcp-row" } },
        ],
      },
    );
    const err = await remote(() =>
      s.svc.start({ draft_id: "d1", test: false }, sig()),
    );
    assert.equal(err.code, "runs/invalid-request");
    assert.match(err.message, /bench stage "s_2" names no card/);
    assert.match(err.message, /belongs in a flow, not the bench/);
    assert.equal(s.core.runs.size, 0);
  });

  it("a row whose card is not a string REFUSES the same way (never coerced)", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      {
        stages: [
          // the bench compose reads the junk row (the draft door is
          // this walk's own press)
          { id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
          { id: "s_2", card: 42, params: { tool: "coerced" } },
        ],
      },
    );
    const err = await remote(() =>
      s.svc.start({ draft_id: "d1", test: false }, sig()),
    );
    assert.equal(err.code, "runs/invalid-request");
    assert.match(err.message, /bench stage "s_2" names no card/);
  });

  it("a junk row in a hand-authored flow_inline is skipped by the derive, then REFUSED by the compile gate — never a half flow", async () => {
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
    );
    const err = await remote(() =>
      s.svc.start(
        inlineBody({
          flow_inline: {
            id: "x",
            stages: [
              null,
              "junk row",
              { id: "s", card: "image-gen", engine: "comfyui", params: {} },
            ],
          },
        }),
        sig(),
      ),
    );
    assert.equal(err.code, "runs/invalid-request");
    assert.equal(s.core.runs.size, 0, "the junk row costs the whole flow its start");
  });
});

describe("the bench compose's unwired-spell refusal (the $image burn, 2026-10-20)", () => {
  it("ARM 1 — an unwired $spell in a bench stage's params REFUSES at the bench seat, naming the stage and the spell", async () => {
    // THE BURN (verbatim class): bench stage s_1 carried image "$image"
    // with no inputs edge feeding it; the seat composed it verbatim and a
    // card guard misdiagnosed it (h3's stated-variant voice for an
    // unwired image). The seat must refuse what the merge cannot resolve —
    // in its own voice, before any compose runs.
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      {
        stages: [
          { id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"], image: "$image" },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
        ],
      },
    );
    const err = await remote(() =>
      s.svc.start({ draft_id: "d1", test: false }, sig()),
    );
    assert.equal(err.code, "runs/invalid-request");
    assert.match(err.message, /bench stage "s_1"/);
    assert.match(err.message, /\$image/);
    assert.equal(s.core.runs.size, 0, "the unwired spell registers nothing");
  });

  it("ARM 2 — a spell the inputs bag feeds still rides (the wire, not the text, is the promise)", async () => {
    // THE EXEMPT TWIN: every $spell here names a wired input, so the
    // merge can resolve it — the seat must compose, never refuse.
    const s = modelDoorSeat(
      { SaveImage: { class_type: "SaveImage", inputs: { filename_prefix: "gen" } } },
      {
        stages: [
          { id: "s_0", card: "image-gen", params: { model: "m1", prompt: "x" } },
          {
            id: "s_1",
            card: "image-edit",
            params: { input_images: ["$input_images"] },
            inputs: { input_images: { stage: "s_0", output: "default" } },
          },
        ],
      },
    );
    const ans = (await s.svc.start(
      { draft_id: "d1", test: false },
      sig(),
    )) as { run_id: string };
    assert.ok(ans.run_id !== "", "the wired spell composes — the bench ran");
    assert.equal(s.core.runs.size, 1);
  });
});

describe("the declared initials ride the run", () => {
  it("an initial the extractor refuses stops the run before any stage composes", async () => {
    // THE GATE-BLESSED INITIALS: the extractor walks the flow's own
    // initialValidators and refuses a value the kind cannot hold (a
    // photo must be a path string or {path}). The refusal is the
    // flow's own voice, carried at loc body — the run never reaches
    // the merge that would resolve the $spell over this key.
    const s = seat();
    const err = await remote(() =>
      s.svc.start(
        { draft_id: "d1", test: false, flow: "anny-hmr-estimator", photo: 7 },
        sig(),
      ),
    );
    assert.equal(err.code, "runs/invalid-request");
    assert.match(err.message, /initial "photo"/);
    assert.match(err.message, /must be a file path string/);
    const details = (err as unknown as { details?: Record<string, unknown> }).details ?? {};
    assert.equal(details["loc"], "body", "the refusal rides the body, not a stage");
    assert.equal(s.core.runs.size, 0);
  });
});

// THE PARITY JUDGE (audits F-S4/S5 — the kinds split, closed): the
// replayed doc's compiled rows judge the SAME kind lattice validate
// ran, over the SAME wire shape — projected, never re-derived. A
// card= stage never reaches the judge (the gateway refuses the
// shape before it), so the card-port halves ride their own doors.
describe("the parity judge (audits F-S4/S5)", () => {
  /** The probe flow: the multi-stage gate lifts on the doc's id
   *  naming a registry flow, so every wall presses under a
   *  registered name (the decl itself stays a legal craft row —
   *  the walls' docs carry their own raw stages). */
  const withProbe = async (): Promise<Seat> => {
    const s = seat();
    const flows = (s.svc as unknown as { ctx: Context }).ctx.get("meliteFlows") as FlowsSeatService;
    flows.register({
      id: "judge-probe",
      description: "the parity judge probe",
      stages: [
        plainStage({ id: "anchor", engine: "craft", description: "the legal name-bearing row", inputs: {}, params: {} }),
      ],
      initialValidators: {},
      tool: null,
      skillRefs: [],
    });
    return s;
  };

  it("a kind-contradicted durable doc refuses AT START with the lattice voice", async () => {
    const s = await withProbe();
    await assert.rejects(
      s.svc.start(inlineBody({
        flow_inline: {
          id: "judge-probe",
          stages: [
            { id: "make", engine: "comfyui", params: WF, outputs: { image: "image" } },
            { id: "polish", engine: "comfyui", params: WF, outputs: { image: "image" }, inputs: { image: { stage: "make", output: "image" } }, expected: { image: "mesh" } },
          ],
        },
      }), sig()),
      (e: unknown) => {
        assert.ok(e instanceof RemoteError);
        assert.match((e as RemoteError).message, /expected mesh, got image from stage "make"/);
        return true;
      },
    );
    assert.equal(s.core.order.length, 0, "the refused press never enqueues");
  });

  it("an upstream output the doc never declares refuses (the link half, not just kinds)", async () => {
    const s = await withProbe();
    await assert.rejects(
      s.svc.start(inlineBody({
        flow_inline: {
          id: "judge-probe",
          stages: [
            { id: "make", engine: "comfyui", params: WF, outputs: { image: "image" } },
            { id: "polish", engine: "comfyui", params: WF, outputs: { image: "image" }, inputs: { image: { stage: "make", output: "latent" } }, expected: { image: "image" } },
          ],
        },
      }), sig()),
      (e: unknown) => {
        assert.ok(e instanceof RemoteError);
        assert.match((e as RemoteError).message, /has no output named "latent"/);
        return true;
      },
    );
  });

  it("a kind-consistent doc drives — the judge never refuses the legal wire", async () => {
    const s = await withProbe();
    const ans = await s.svc.start(inlineBody({
      flow_inline: {
        id: "judge-probe",
        stages: [
          { id: "make", engine: "comfyui", params: WF, outputs: { image: "image" } },
          { id: "polish", engine: "comfyui", params: WF, outputs: { image: "image" }, inputs: { image: { stage: "make", output: "image" } }, expected: { image: "image" } },
        ],
      },
    }), sig());
    assert.ok(ans.run_id.length > 0, "the consistent doc enqueues");
  });

  it("the single-stage bench doc (no expected, declared outputs) still drives", async () => {
    const s = seat();
    // the engine seat: the wall pins the doc DRIVING (settled
    // completed), not just enqueueing
    const engine = engineSeat(s);
    const ctx = (s.svc as unknown as { ctx: Context }).ctx;
    (ctx as unknown as Record<string, unknown>)["engines"] = {
      ids: (): string[] => ["comfyui"],
      resolve: (): { executor: FakeEngine } => ({ executor: engine }),
    };
    engine.onFlow = async (rows): Promise<FlowResult> => ({
      stages: Object.fromEntries(rows.map((r) => [r.stageId, { outputs: {}, artifacts: [] }])),
      promptId: "pb",
    });
    // the doc carries its own inline workflow (a params-less stage
    // fails at the engine's compose — not this wall's subject) and
    // declares its own output channel (the one-table cure, 2026-11-01:
    // the engine registry names engines, never their outputs).
    const ans = await s.svc.start(inlineBody({ flow_inline: { id: "x", stages: [{ id: "s", engine: "comfyui", params: WF, outputs: { out: "image" } }] } }), sig());
    await settleWait(s, ans.run_id);
    assert.equal(s.core.runs.get(ans.run_id)?.status, "completed");
  });
});
