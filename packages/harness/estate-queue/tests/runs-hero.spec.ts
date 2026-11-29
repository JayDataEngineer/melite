// runs-hero.spec.ts — THE DECLARED HERO (the mask hero defect,
// 2026-10-09): the history/preview hero is gallery[0] (engine
// completion order) — a card that saves secondary same-kind
// artifacts (the mask card's manifest photo beside mask_combined)
// declares its product stem on the DECL (primaryFile) and the
// match moves first. Pure arms only (declaredPrimaryFirst); the
// runOne glue reads the run's cardId against the cached defs.
import { describe, it, vi } from "vitest";
import { LifecycleLatch } from "../src/lifecycleLatch.ts";
import assert from "node:assert/strict";
import { Context } from "@deepseek-ai/cordis";
import { ComfyUIHostService } from "@melite/comfyui-cordis";
import type { EngineJson, FlowResult, MergeRow } from "@melite/comfyui-cordis";
import type { EngineStageRow } from "@melite/engine-contract";
import type { RunRecord } from "../src/runsTypes.ts";
import type { RunId } from "../src/queueCore.ts";
import { declaredPrimaryFirst, runOne, startExecuteClock } from "../src/runsExecute.ts";
import { draftIdOf } from "@melite/contracts/benchStage";

class FakeEngine extends ComfyUIHostService {
  onFlow: (
    rows: MergeRow[],
    runDir: string,
    inputNames: Record<string, Record<string, string>>,
    initials: Record<string, EngineJson>,
    opts: { shouldStop?: () => boolean; report?: (updates: Record<string, EngineJson>) => void },
  ) => Promise<FlowResult> = async () => ({ stages: {}, promptId: "p" });

  constructor(ctx: Context) {
    super(ctx, {});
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
}

const runWithCard = (cardId: string): RunRecord => ({
  // The fixture brands at its construction door; the id is a fixed
  // label, never minted.
  runId: "run-hero-00000000-00000000" as RunId,
  status: "queued",
  stages: [{ id: "s", name: "s", index: 0, status: "pending", outputs: {}, expected: {} }],
  skippedStages: [],
  artifacts: [],
  error: "",
  draftId: draftIdOf("d"),
  dir: "/tmp/run-hero",
  testFlag: false,
  stopFlag: false,
  params: [{ workflow: { "1": { class_type: "X", inputs: {} } } }],
  outputNodes: [{}],
  initials: {},
  createdAt: 1,
  pipeline: "flow_inline",
  graphRows: [],
  cardId,
});

describe("declaredPrimaryFirst (the declared hero)", () => {
  it("the declared stem moves first (the mask shape: manifest finished first, product leads)", () => {
    const out = declaredPrimaryFirst(
      ["mask/mask_manifest_00001_.png", "mask/mask_combined_00001_.png", "mask/instance_00001_.png"],
      "mask_combined",
    );
    assert.equal(out[0], "mask/mask_combined_00001_.png", "mask_combined leads the gallery");
    assert.deepEqual(
      [...out].sort(),
      ["mask/mask_combined_00001_.png", "mask/instance_00001_.png", "mask/mask_manifest_00001_.png"].sort(),
      "the reorder drops nothing",
    );
  });

  it("no stem (or an empty stem) keeps engine order (inline flows + undeclared cards)", () => {
    const names = ["b.png", "a.png"];
    assert.deepEqual(declaredPrimaryFirst(names, undefined), names, "undefined = engine order");
    assert.deepEqual(declaredPrimaryFirst(names, ""), names, "empty = engine order");
  });

  it("no match keeps engine order (never a reorder into nothing)", () => {
    const names = ["mask/mask_manifest_00001_.png", "mask/instance_00001_.png"];
    assert.deepEqual(declaredPrimaryFirst(names, "mask_combined"), names, "a missing hero changes nothing");
  });

  it("an exact or extension stem matches (stem + counter is the engine shape)", () => {
    assert.deepEqual(declaredPrimaryFirst(["b.png", "hero.png"], "hero"), ["hero.png", "b.png"], "exact stem");
    assert.deepEqual(declaredPrimaryFirst(["b.png", "herox_00001_.png"], "hero"), ["b.png", "herox_00001_.png"], "the underscore boundary holds (a longer stem never steals the hero)");
  });

  it("a same-stem figure never steals the product hero", () => {
    const out = declaredPrimaryFirst(
      ["mask/mask_figure_2_00001_.png", "mask/mask_combined_00001_.png"],
      "mask_combined",
    );
    assert.equal(out[0], "mask/mask_combined_00001_.png", "mask_figure_2 starts with mask_ but not mask_combined_");
  });

  it("THE AUDIT'S G8: a stem-sharing LONGER name (the union) never steals the hero — the counter must be digits", () => {
    const out = declaredPrimaryFirst(
      ["mask/mask_combined_union_00001_.png", "mask/mask_figure_1_00001_.png", "mask/mask_combined_00001_.png"],
      "mask_combined",
    );
    assert.equal(out[0], "mask/mask_combined_00001_.png", "mask_combined_union shares the stem but the char after 'mask_combined_' is 'u', not a digit — the exact product stays the hero even ordered LAST");
    assert.equal(out[1], "mask/mask_combined_union_00001_.png", "the union rides beside, never above");
    // and the digit rule still catches the engine counter shape
    const digits = declaredPrimaryFirst(["a.png", "mask/mask_combined_00002_.png"], "mask_combined");
    assert.equal(digits[0], "mask/mask_combined_00002_.png", "stem + digit counter still matches");
  });

  it("THE LIVE SEAM-PROOF'S CATCH (2026-10-09): HARVEST-PREFIXED names — a subfoldered save prefix makes the artifact 'SaveImage.1_mask_combined_00001_.png' — the stem is a bounded TOKEN, never a basename prefix", () => {
    const names = [
      "SaveImage.0_instance_00001_.png",
      "SaveImage.0_instance_00002_.png",
      "SaveImage.1_mask_combined_00001_.png",
    ];
    const out = declaredPrimaryFirst(names, "mask_combined");
    assert.equal(out[0], "SaveImage.1_mask_combined_00001_.png", "the productId leads even from behind a nodeId harvest prefix — engine order alone put the crops first (the defect the seam-proof caught live)");
    // the union stays rejected in the prefixed shape too
    const union = declaredPrimaryFirst(
      ["SaveImage.2_mask_combined_union_00001_.png", "SaveImage.1_mask_combined_00001_.png"],
      "mask_combined",
    );
    assert.equal(union[0], "SaveImage.1_mask_combined_00001_.png", "prefixed union never steals");
    // stem as a bare token still matches (no prefix, no counter)
    assert.equal(declaredPrimaryFirst(["x.png", "mask_combined.png"], "mask_combined")[0], "mask_combined.png", "bare stem + ext");
  });
});

describe("runOne declared-card artifact ordering", () => {
  it("a semantic output binding leads the gallery over engine completion order", async () => {
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    const engine = new FakeEngine(ctx);
    engine.onFlow = async () => ({
      stages: {
        s: {
          outputs: { default: "/tmp/run-hero/film.mp4" },
          artifacts: ["/tmp/run-hero/mix.flac", "/tmp/run-hero/window.mp4", "/tmp/run-hero/film.mp4"],
        },
      },
      promptId: "p",
    });
    const run = runWithCard("h3-timeline");
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "completed");
    assert.equal(run.stages[0]?.url, "film.mp4");
    assert.equal((run.stages[0]?.gallery as Array<{ name: string }>)[0]?.name, "film.mp4");
  });

  it("reads the card declaration when a run carries a card id", async () => {
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    const engine = new FakeEngine(ctx);
    engine.onFlow = async () => ({
      stages: {
        s: {
          outputs: {},
          artifacts: ["mask_manifest_00001_.png", "mask_combined_00001_.png"],
        },
      },
      promptId: "p",
    });
    const run = runWithCard("mask");
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "completed");
    assert.equal(run.stages[0]?.url, "mask_combined_00001_.png");
  });
});

// ── THE WIRING FENCE (2026-10-10, the operator's law: ON SUBMIT IS
// A HACK — the wall lives in the run seat's pre-flight, on the rows
// it built, before ANY engine action; never an opt threaded through
// one submit call). The behavioural proof: a graph naming a
// class_type the engine's own /object_info does not declare fails
// the run AT THE SEAT — the engine is never called. The doc is
// CONTEXT STATE (the second reseat): each test arms the wiring
// service on its OWN context — no module global, nothing leaks,
// and the fence's ungated walk (the audit's finding: the first cut
// walked only the seat-less path) is proven on the run seat
// itself.
describe("runOne's wiring fence (the schema plane, not a submit opt)", () => {
  it("an unknown class_type fails the run pre-submit, in the wall's voice, never reaching the engine", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    // arm the doc WITHOUT the run's class_type ("X")
    const wiring = new ComfyUIWiringService(ctx);
    wiring.arm(new Set(["KSampler"]), new Map());
    const engine = new FakeEngine(ctx);
    let submitted = 0;
    engine.onFlow = async () => {
      submitted++;
      return { stages: {}, promptId: "p" };
    };
    const run = runWithCard("flow_inline");
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "failed", "the run fails at the fence");
    assert.equal(submitted, 0, "the engine was NEVER called — the refusal predates any action");
    assert.ok(
      String(run.error).includes("X"),
      "the refusal names the undeclared class_type: " + String(run.error),
    );
    assert.ok(
      String(run.stages[0]?.error ?? "").includes("X"),
      "the stage row carries the wall's voice",
    );
  });

  it("a declared class_type passes the fence and submits (the wall stands down for truth)", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    const wiring = new ComfyUIWiringService(ctx);
    wiring.arm(new Set(["X"]), new Map());
    const engine = new FakeEngine(ctx);
    let submitted = 0;
    engine.onFlow = async () => {
      submitted++;
      return { stages: { s: { outputs: {}, artifacts: [] } }, promptId: "p" };
    };
    const run = runWithCard("flow_inline");
    await runOne(run, ctx, () => undefined);
    assert.equal(submitted, 1, "the submit happened");
    assert.equal(run.status, "completed");
  });

  it("unarmed (no doc) the fence stands down — the standing law", async () => {
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    const engine = new FakeEngine(ctx);
    let submitted = 0;
    engine.onFlow = async () => {
      submitted++;
      return { stages: { s: { outputs: {}, artifacts: [] } }, promptId: "p" };
    };
    const run = runWithCard("flow_inline");
    await runOne(run, ctx, () => undefined);
    assert.equal(submitted, 1, "no doc, no judgment — the submit proceeds");
    assert.equal(run.status, "completed");
  });
});

// ── THE SEAT-PATH FENCE (2026-10-10, the operator's live face:
// "Error: card 'flow' built node 'workflow' with no class_type —
// the graph is not addressable" — "can't run cards.... the entire
// contract has been violated as it allowed me to make a card that
// could not run"). Production ALWAYS takes the seat path (the
// engines seat — the same dispatch the doors spec pins), and the
// fence's first cut walked that path's RAW stage params: the
// compiled ENVELOPE {workflow, output_nodes}, not the graph. The
// envelope's own 'workflow' key judged as a PHANTOM NODE, so an
// armed doc refused every seat-path run — a card that COULD run,
// killed by a wall judging its own envelope — and the refusal named
// a card the same cut INVENTED (the stage row carries no card; the
// fallback guessed 'flow'). The pins below drive the real seat path
// with the envelope a compiled card run actually carries.
describe("runOne's wiring fence on the SEAT path (production's path)", () => {
  /** ctx with the REAL 'engines' seat (the contract's own service —
   * ctx.get reads the isolate registry, so a literal assignment is
   * invisible) carrying ONE fake comfyui record whose executor
   * counts its executeStages calls: exactly the dispatch production
   * resolves, stroke 53's law. */
  const seatCtx = async (): Promise<{ ctx: Context; calls: { n: number } }> => {
    const { EnginesService } = await import("@melite/engine-contract");
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    const seat = new EnginesService(ctx);
    const calls = { n: 0 };
    seat.register("comfyui", {
      executor: {
        executeStages: async (): Promise<{
          stages: Array<{ stageId: string; outputs: Record<string, EngineJson>; artifacts: string[] }>;
          replaySuspect?: boolean;
        }> => {
          calls.n++;
          return { stages: [{ stageId: "s", outputs: {}, artifacts: [] }] };
        },
      },
    });
    return { ctx, calls };
  };

  it("THE OPERATOR'S FACE, CURED: an envelope-params card run on the seat path SUBMITS against an armed doc", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const { ctx, calls } = await seatCtx();
    // armed WITH the run's class ("X") — the wall stands for truth
    const wiring = new ComfyUIWiringService(ctx);
    wiring.arm(new Set(["X"]), new Map());
    const run = runWithCard("flow_inline");
    await runOne(run, ctx, () => undefined);
    assert.equal(calls.n, 1, "the seat executor submitted — the envelope is not a graph, its 'workflow' key is not a node");
    assert.equal(run.status, "completed", "a card that CAN run, runs");
    assert.equal(run.error, "", "no phantom-node refusal");
  });

  it("the seat path's refusal names the UNDECLARED CLASS, not the envelope's own keys — and never reaches the executor", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const { ctx, calls } = await seatCtx();
    const wiring = new ComfyUIWiringService(ctx);
    wiring.arm(new Set(["KSampler"]), new Map());
    const run = runWithCard("flow_inline");
    await runOne(run, ctx, () => undefined);
    assert.equal(calls.n, 0, "the engine was NEVER called — the refusal predates any action");
    assert.equal(run.status, "failed");
    assert.ok(
      String(run.error).includes("wired node class 'X'"),
      "the refusal names the undeclared class: " + String(run.error),
    );
    assert.ok(
      !String(run.error).includes("no class_type"),
      "the phantom-node face is dead: " + String(run.error),
    );
  });

  it("the refusal names the run's REAL card (the record's cardId), never an invented one", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const { ctx, calls } = await seatCtx();
    const wiring = new ComfyUIWiringService(ctx);
    wiring.arm(new Set(["KSampler"]), new Map());
    // cardId is registration's own law: stamped for card runs, never
    // a guess — the fixture's stage row carries none, exactly like a
    // real compiled run.
    const run = runWithCard("image-gen");
    await runOne(run, ctx, () => undefined);
    assert.equal(calls.n, 0);
    assert.ok(
      String(run.error).includes("card 'image-gen'"),
      "the wall names the record's card: " + String(run.error),
    );
    assert.ok(
      !String(run.error).includes("card 'flow'"),
      "the invented card name is dead: " + String(run.error),
    );
  });

  it("a seat-path stage whose params carry no graph refuses in the splice's own voice, pre-submit", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const { ctx, calls } = await seatCtx();
    const wiring = new ComfyUIWiringService(ctx);
    wiring.arm(new Set(["X"]), new Map());
    const run: RunRecord = {
      ...runWithCard("flow_inline"),
      params: [{ prompt: "typed words with nowhere to compose" }],
    };
    await runOne(run, ctx, () => undefined);
    assert.equal(calls.n, 0, "no submit for a graphless stage");
    assert.equal(run.status, "failed");
    assert.ok(
      String(run.error).includes("compose must emit the graph"),
      "the splice's own voice: " + String(run.error),
    );
  });

  it("a seat-path stage with NO params row refuses in the compose voice, not a raw TypeError (the F-1 audit)", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const { ctx, calls } = await seatCtx();
    const wiring = new ComfyUIWiringService(ctx);
    wiring.arm(new Set(["X"]), new Map());
    const run: RunRecord = {
      ...runWithCard("flow_inline"),
      params: [undefined as unknown as Record<string, EngineJson>],
    };
    await runOne(run, ctx, () => undefined);
    assert.equal(calls.n, 0);
    assert.equal(run.status, "failed");
    assert.ok(
      String(run.error).includes("compose must emit the graph"),
      "no TypeError face — the compose voice: " + String(run.error),
    );
    assert.ok(
      !String(run.error).includes("Cannot read properties"),
      "the raw TypeError is dead: " + String(run.error),
    );
  });

  it("a FOREIGN engine's stage is not a comfy graph — armed, the wall never judges its tool params (HOLE 2)", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const { EnginesService } = await import("@melite/engine-contract");
    const { ctx } = await seatCtx();
    // a second executor on the shared 'engines' seat — the mcp lane's
    // own dispatch, exactly the audit's probe shape
    // InstanceType spelling: the tier's tsc (5.7) refuses the bare
    // class-as-type through the dynamic import (TS2749); 5.9 takes
    // it — this spelling is legal on both, and the wall is the law.
    const seat = ctx.get("engines") as InstanceType<typeof EnginesService>;
    let foreign = 0;
    seat.register("mcp:blender", {
      executor: {
        executeStages: async (): Promise<{
          stages: Array<{ stageId: string; outputs: Record<string, EngineJson>; artifacts: string[] }>;
        }> => {
          foreign++;
          return { stages: [{ stageId: "s", outputs: {}, artifacts: [] }] };
        },
      },
    });
    // ARMED with a class the tool params will never name — the wall
    // is live and would refuse any phantom walk
    const wiring = new ComfyUIWiringService(ctx);
    wiring.arm(new Set(["X"]), new Map());
    const run: RunRecord = {
      ...runWithCard("mcp:blender"),
      stages: [
        {
          id: "s",
          name: "s",
          index: 0,
          status: "pending",
          outputs: {},
          expected: {},
          engine: "mcp:blender",
        },
      ],
      params: [
        { tool: "blender.render", scene: "hero", options: { samples: 8 } },
      ],
    };
    await runOne(run, ctx, () => undefined);
    assert.equal(foreign, 1, "the foreign executor ran — its tool params are not a graph");
    assert.equal(run.status, "completed");
    assert.equal(run.error, "");
  });

  it("UNARMED, the splice stands down WITH the wall — no compose refusal from a fence forbidden to judge (HOLE 2)", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const { ctx, calls } = await seatCtx();
    // mounted, NEVER armed: the doc-owner's fetch failed — judgment
    // is forbidden, and the pre-fix splice refused anyway
    new ComfyUIWiringService(ctx);
    const run: RunRecord = {
      ...runWithCard("flow_inline"),
      params: [{ prompt: "typed words with nowhere to compose" }],
    };
    await runOne(run, ctx, () => undefined);
    assert.equal(calls.n, 1, "the seat executor submitted — the unarmed fence judged nothing");
    assert.equal(run.status, "completed");
    assert.equal(run.error, "");
  });
});

// ── THE CARD-LABEL PREFERENCE CHAIN (2026-10-16, the coverage
// queue's runsExecute batch): both row builders read the SAME chain
// — the stage's own card, then the record's cardId, then nothing (the
// merged rows) or the stage id (the fence's name). A stage whose
// `card` is PRESENT BUT EMPTY is the chain's middle case: it is not
// the stage's own card, so the record's cardId answers. The arms
// below pin the empty-string leg on BOTH builders and the fence's
// last leg (a card-less record + a card-less stage = the stage id).
describe("runOne's card-label chain (the stage's own card, the empty stage card)", () => {
  /** A stage row carrying its composer name — "" is the cleared
   *  picker, a name is the stage's own card. */
  const stageWithCard = (card: string): RunRecord["stages"][number] => ({
    id: "s",
    name: "s",
    index: 0,
    status: "pending",
    outputs: {},
    expected: {},
    card,
  });

  /** The seat path with a capturing executor: the rows the run seat
   *  built are what the chain is read from. */
  const captureSeat = async (): Promise<{ ctx: Context; seen: EngineStageRow[] }> => {
    const { EnginesService } = await import("@melite/engine-contract");
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    const seat = new EnginesService(ctx);
    const seen: EngineStageRow[] = [];
    seat.register("comfyui", {
      executor: {
        executeStages: async (rows: EngineStageRow[]): Promise<{
          stages: Array<{ stageId: string; outputs: Record<string, EngineJson>; artifacts: string[] }>;
        }> => {
          seen.push(...rows);
          return { stages: [{ stageId: "s", outputs: {}, artifacts: [] }] };
        },
      },
    });
    return { ctx, seen };
  };

  it("the MERGED row builder: the stage's OWN card leads the record's cardId", async () => {
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    const engine = new FakeEngine(ctx);
    let seen: MergeRow[] = [];
    engine.onFlow = async (rows) => {
      seen = rows;
      return { stages: { s: { outputs: {}, artifacts: [] } }, promptId: "p" };
    };
    const run: RunRecord = {
      ...runWithCard("h3-timeline"),
      stages: [stageWithCard("mask")],
    };
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "completed");
    assert.equal(
      seen[0]?.card,
      "mask",
      "the stage's own composer names the graph — the record's cardId is the fallback, never the lead",
    );
  });

  it("the MERGED row builder: an empty stage card falls through to the run's cardId", async () => {
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    const engine = new FakeEngine(ctx);
    let seen: MergeRow[] = [];
    engine.onFlow = async (rows) => {
      seen = rows;
      return { stages: { s: { outputs: {}, artifacts: [] } }, promptId: "p" };
    };
    const run: RunRecord = {
      ...runWithCard("h3-timeline"),
      stages: [stageWithCard("")],
    };
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "completed");
    assert.equal(
      seen[0]?.card,
      "h3-timeline",
      "the record's card answers — an empty stage card names no composer",
    );
  });

  it("the SEAT row builder: the stage's OWN card leads the run's cardId", async () => {
    const { ctx, seen } = await captureSeat();
    const run: RunRecord = {
      ...runWithCard("h3-timeline"),
      stages: [stageWithCard("mask")],
    };
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "completed");
    assert.equal(
      seen[0]?.card,
      "mask",
      "the adapter's walk voice names the stage's own card first",
    );
  });

  it("the SEAT row builder: an empty stage card falls through to the run's cardId (the same chain, the other builder)", async () => {
    const { ctx, seen } = await captureSeat();
    const run: RunRecord = {
      ...runWithCard("h3-timeline"),
      stages: [stageWithCard("")],
    };
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "completed");
    assert.equal(
      seen[0]?.card,
      "h3-timeline",
      "the adapter's walk voice names the record's card, not the empty stage field",
    );
  });

  it("the FENCE's last name: a card-less record on a card-less stage names the STAGE ID", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = new Context();
    // J12: the engine submit threads the queue seat's stateRoots
    // manifest (config-named call data — no env seam); the hero rig
    // pins an empty manifest (no chained refs ride these runs).
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    // armed WITHOUT the run's class ("X") — the fence refuses, and the
    // refusal names whoever composed the graph
    const wiring = new ComfyUIWiringService(ctx);
    wiring.arm(new Set(["KSampler"]), new Map());
    const engine = new FakeEngine(ctx);
    let submitted = 0;
    engine.onFlow = async () => {
      submitted++;
      return { stages: { s: { outputs: {}, artifacts: [] } }, promptId: "p" };
    };
    // registration's own law: cardId absent for an inline/flow run —
    // and the stage row carries NO card key at all (the fence's chain
    // is nullish-based, so an absent key falls through; it falls
    // through to the stage id, never to a guess)
    const run: RunRecord = {
      ...runWithCard("unused"),
      cardId: undefined,
      stages: [{ id: "s", name: "s", index: 0, status: "pending", outputs: {}, expected: {} }],
    };
    await runOne(run, ctx, () => undefined);
    assert.equal(submitted, 0, "the refusal predates any engine action");
    assert.equal(run.status, "failed");
    assert.ok(
      String(run.error).includes("card 's'"),
      "the wall names the stage id when neither card answers: " + String(run.error),
    );
  });
});

// ── THE HUNG-RUN FUSE (audit 2026-10-22, the serial-queue ERROR):
// a never-settling engine call held the pump's activeId forever —
// the claim-release law covers throws, not hangs, so every later
// run stranded behind it silently. The fuse (raceExecuteFuse over
// the queue config's executeCeilMs) fails the run runs/execute-hung
// and settles it, exactly like a throwing engine.
describe("runOne's hung-run fuse (executeCeilMs)", () => {
  const hungCtx = async (
    // the seat's full signature: the clock arms below read the
    // report fold off the fourth argument
    executor: (
      rows?: readonly unknown[],
      dir?: string,
      names?: unknown,
      options?: { report(updates: Record<string, unknown>): void },
    ) => Promise<{ stages: Array<{ stageId: string; outputs: Record<string, EngineJson>; artifacts: string[] }> }>,
    executeCeilMs: number | undefined,
  ): Promise<Context> => {
    const { EnginesService } = await import("@melite/engine-contract");
    const ctx = new Context();
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[], executeCeilMs };
    const seat = new EnginesService(ctx);
    seat.register("comfyui", { executor: { executeStages: executor } });
    return ctx;
  };

  it("a never-settling executor fails the run runs/execute-hung at the ceiling — the queue is never stranded", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = await hungCtx((): Promise<{ stages: [] }> => new Promise(() => {}), 25);
    new ComfyUIWiringService(ctx).arm(new Set(["X"]), new Map());
    const run = runWithCard("flow_inline");
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "failed", "the hung call is a failure, not an eternal run");
    assert.ok(
      String(run.error).includes("runs/execute-hung:"),
      "the voice names the hung call: " + String(run.error),
    );
    assert.ok(
      String(run.error).includes("25ms"),
      "the voice renders the ceiling: " + String(run.error),
    );
    assert.ok(
      String(run.error).includes("executeCeilMs"),
      "the voice names the config that raises or disables the ceiling: " + String(run.error),
    );
  });

  it("an undefined ceiling (the minimal fake-seat face) disables the fuse — a normal executor still completes", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = await hungCtx(async () => ({ stages: [{ stageId: "s", outputs: {}, artifacts: [] }] }), undefined);
    new ComfyUIWiringService(ctx).arm(new Set(["X"]), new Map());
    const run = runWithCard("flow_inline");
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "completed", "no ceiling, no fuse — the run settles on the executor's own term");
  });

  // ── THE PER-RUN CEILING (the F8 burn, 2026-10-30): a whole-film
  // window loop outlasts the deployment's 30-min default and the
  // fuse killed a run whose engine was still finishing windows.
  // The start body's own `execute_ceil_ms` overrides the config:
  // a raised ceiling lets the long executor finish, `<= 0` disables
  // the fuse for this run alone, and the config still governs runs
  // that state nothing.
  it("a raised per-run ceiling outlasts the config default (the long executor completes)", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    // the config says 25ms; the run states 250ms; the executor takes ~60ms
    const ctx = await hungCtx(
      () => new Promise((resolve) => setTimeout(() => {
        resolve({ stages: [{ stageId: "s", outputs: {}, artifacts: [] }] });
      }, 60)),
      25,
    );
    new ComfyUIWiringService(ctx).arm(new Set(["X"]), new Map());
    const run = { ...runWithCard("flow_inline"), executeCeilMs: 250 };
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "completed", "the run's own ceiling wins over the config default");
  });

  it("`execute_ceil_ms: 0` disables the fuse for that run — the slow executor still completes", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = await hungCtx(
      () => new Promise((resolve) => setTimeout(() => {
        resolve({ stages: [{ stageId: "s", outputs: {}, artifacts: [] }] });
      }, 60)),
      25,
    );
    new ComfyUIWiringService(ctx).arm(new Set(["X"]), new Map());
    const run = { ...runWithCard("flow_inline"), executeCeilMs: 0 };
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "completed", "the disabled lever arms no timer for this run");
  });

  it("the run's own ceiling can TIGHTEN a loose config (it is the ceiling, not a floor)", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = await hungCtx((): Promise<{ stages: [] }> => new Promise(() => {}), 10_000);
    new ComfyUIWiringService(ctx).arm(new Set(["X"]), new Map());
    const run = { ...runWithCard("flow_inline"), executeCeilMs: 25 };
    await runOne(run, ctx, () => undefined);
    assert.equal(run.status, "failed");
    assert.ok(String(run.error).includes("25ms"), "the voice renders the run's own ceiling: " + String(run.error));
    // B6: the cure the voice names must be a lever the press can
    // state — the run-13c73da4e0cf burn named `execute_ceil_ms` with
    // no seat on a stage row; it is the fourth STAGE_RESERVED_PARAMS
    // key now, and the voice says where to put it. B6/B7 (2026-11-28):
    // the key is RUN POLICY — the voice names both seats (the bench
    // stage's params, the press body itself) because the lone-card
    // door no longer refuses it.
    assert.match(String(run.error), /put it on the bench stage's params/, "the fuse voice names the seat: " + String(run.error));
    assert.match(String(run.error), /or on the press body itself/, "the fuse voice names the model-door seat");
    assert.match(String(run.error), /a run-policy key/, "the fuse voice names the key's class");
  });

  // ── THE EXECUTION CLOCK (benchgen's defect sheet B16, 2026-11-28):
  // the fuse started at SUBMIT, so on a shared engine every minute
  // our prompt waited behind another lane's film was a minute of our
  // own ceiling — a 25-minute film pressed behind two 10-minute
  // foreign films died at the fuse with its first frame unrendered.
  // The engine's queue-phase markers re-arm the ceiling: the queue
  // wait is bounded by one ceiling, the execution gets its own, and
  // the voice names where the clock stood.
  type SeatOptions = { report(updates: Record<string, unknown>): void };
  const clockCtx = (
    onSeat: (options: SeatOptions) => void,
    executeCeilMs: number,
  ): Promise<Context> =>
    hungCtx(
      (...seat: unknown[]): Promise<{ stages: [] }> => {
        const options = seat[3] as SeatOptions | undefined;
        if (options !== undefined) onSeat(options);
        return new Promise(() => {});
      },
      executeCeilMs,
    );
  const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

  it("THE EXECUTION CLOCK: a prompt that waits in the engine's queue spends NONE of its execution ceiling — each phase re-arms the whole ceiling and the voice names the excluded wait", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = await clockCtx((options): void => {
      setTimeout((): void => options.report({ execution: "queued" }), 20);
      setTimeout((): void => options.report({ execution: "started" }), 120);
    }, 200);
    new ComfyUIWiringService(ctx).arm(new Set(["X"]), new Map());
    const run = { ...runWithCard("flow_inline"), executeCeilMs: 200 };
    const t0 = Date.now();
    await runOne(run, ctx, () => undefined);
    const elapsed = Date.now() - t0;
    assert.equal(run.status, "failed", "a start never disarms the fuse — the hung call still fails");
    assert.ok(String(run.error).includes("200ms"), "the voice renders the ceiling: " + String(run.error));
    assert.match(
      String(run.error),
      /after 1\d\dms of engine queue wait \(the clock starts at the engine's execution start\)/,
      "the voice names the excluded wait: " + String(run.error),
    );
    // submit + 200 and queued(20) + 200 both stood BEFORE the start
    // (120): surviving them is the cure — the start swapped in a
    // fresh 200ms, so the run died at ~320ms
    assert.ok(elapsed >= 310, "the run outlived the submit- and queue-armed deadlines — the start's fresh ceiling held (" + String(elapsed) + "ms)");
  });

  it("THE EXECUTION CLOCK: queued behind a hung foreign prompt, the queue wait is bounded by ONE ceiling — the voice names the queue", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = await clockCtx((options): void => {
      setTimeout((): void => options.report({ execution: "queued" }), 20);
    }, 200);
    new ComfyUIWiringService(ctx).arm(new Set(["X"]), new Map());
    const run = runWithCard("flow_inline");
    const t0 = Date.now();
    await runOne(run, ctx, () => undefined);
    const elapsed = Date.now() - t0;
    assert.equal(run.status, "failed", "the queue allowance is one ceiling, never an unbounded wait");
    assert.match(
      String(run.error),
      /while waiting in the engine's queue \(the queue wait is bounded by one ceiling — another lane's prompts sit ahead of ours; press on an emptier engine or raise the ceiling\)/,
      "the queue voice: " + String(run.error),
    );
    assert.ok(elapsed >= 215, "the queued phase re-armed: 20ms queue + 200ms ceiling (" + String(elapsed) + "ms)");
  });

  it("THE EXECUTION CLOCK: no marker keeps the submit clock; a late one (after the refusal) changes nothing", async () => {
    const { ComfyUIWiringService } = await import("@melite/comfyui-cordis");
    const ctx = await clockCtx((options): void => {
      setTimeout((): void => options.report({ execution: "started" }), 600);
    }, 200);
    new ComfyUIWiringService(ctx).arm(new Set(["X"]), new Map());
    const run = runWithCard("flow_inline");
    const t0 = Date.now();
    await runOne(run, ctx, () => undefined);
    assert.ok(Date.now() - t0 < 600, "no marker before the ceiling: the submit clock fired on time");
    assert.equal(run.status, "failed");
    assert.ok(!String(run.error).includes("engine queue"), "no marker, no queue words: " + String(run.error));
    // the late marker lands on a settled race — a no-op, never a throw
    await sleep(500);
    assert.equal(run.status, "failed");
  });

  it("THE CLOCK ITSELF: each phase counts once, phase() walks submit → queued → started, waitedMs freezes at the start, onRearm replays passed phases and honours unsubscribe", async () => {
    const clock = startExecuteClock();
    assert.equal(clock.phase(), "submit");
    assert.equal(clock.waitedMs() < 5, true, "before the start the wait reads zero");
    const seen: string[] = [];
    const offGone = clock.onRearm((phase): void => {
      seen.push("gone:" + phase);
    });
    offGone();
    clock.onRearm((phase): void => {
      seen.push(phase);
    });
    clock.started(); // a start without a queued phase is lawful
    clock.queued(); // silent once started
    clock.started(); // idempotent
    assert.deepEqual(seen, ["started"], "one start, one notification; a queued after start and a second start are silent");
    assert.equal(clock.phase(), "started");
    const waited = clock.waitedMs();
    await sleep(15);
    assert.equal(clock.waitedMs(), waited, "the wait is frozen at the start, never re-read");
    const late: string[] = [];
    clock.onRearm((phase): void => {
      late.push(phase);
    });
    assert.deepEqual(late, ["started"], "a late observer catches up on passed phases at once");
    // the full walk on a fresh clock
    const c2 = startExecuteClock();
    const walk: string[] = [];
    c2.onRearm((phase): void => {
      walk.push(c2.phase());
    });
    c2.queued();
    c2.started();
    assert.deepEqual(walk, ["queued", "started"], "each phase change notifies with the clock already in the new phase");
  });
});

// ── THE REPLAY STAMP (D11, 2026-10-11): the executor's seated tap
// folded zero engine events before settlement — the engine served
// memo'd outputs without executing. The run still completes, but
// the row tells the truth (replaySuspect + a voiced warn); an
// executor that never witnessed withholds the verdict (absent,
// never clean). Both paths — legacy and seat — forward, never
// re-derive.
describe("runOne's replay stamp (D11)", () => {
  const legacyCtx = (): { ctx: Context; engine: FakeEngine } => {
    const ctx = new Context();
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    return { ctx, engine: new FakeEngine(ctx) };
  };

  /** Self-contained seat rig (the fence describe's seatCtx is
   *  describe-scoped — this describe seats its own, same law): the
   *  REAL 'engines' seat with one fake comfyui record; the verdict
   *  arm rides the outcome when armed. */
  const verdictSeatCtx = async (
    verdict?: boolean,
  ): Promise<{ ctx: Context; calls: { n: number } }> => {
    const { EnginesService } = await import("@melite/engine-contract");
    const ctx = new Context();
    (ctx as unknown as { queue: unknown }).queue = { lifecycleLatch: new LifecycleLatch(), stateRoots: [] as string[] };
    const seat = new EnginesService(ctx);
    const calls = { n: 0 };
    seat.register("comfyui", {
      executor: {
        executeStages: async (): Promise<{
          stages: Array<{ stageId: string; outputs: Record<string, EngineJson>; artifacts: string[] }>;
          replaySuspect?: boolean;
        }> => {
          calls.n++;
          return {
            stages: [{ stageId: "s", outputs: {}, artifacts: [] }],
            ...(verdict === true ? { replaySuspect: true as const } : {}),
          };
        },
      },
    });
    return { ctx, calls };
  };

  it("the legacy path stamps the executor's verdict and voices it (the run still completes)", async () => {
    const { ctx, engine } = legacyCtx();
    engine.onFlow = async () => ({
      stages: { s: { outputs: {}, artifacts: [] } },
      promptId: "p",
      replaySuspect: true,
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const run = runWithCard("flow_inline");
      await runOne(run, ctx, () => undefined);
      assert.equal(run.status, "completed", "a replayed run completes — the harvest is what the engine said");
      assert.equal(run.replaySuspect, true, "the verdict rides the row");
      assert.equal(warn.mock.calls.length, 1, "the verdict is voiced exactly once");
      assert.match(
        String(warn.mock.calls[0]?.[0] ?? ""),
        /no engine progress events/,
        "the voice names the missing fold: " + String(warn.mock.calls[0]?.[0] ?? ""),
      );
    } finally {
      warn.mockRestore();
    }
  });

  it("the legacy path withholds the stamp when the executor never witnessed (absent, never clean)", async () => {
    const { ctx, engine } = legacyCtx();
    engine.onFlow = async () => ({
      stages: { s: { outputs: {}, artifacts: [] } },
      promptId: "p",
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const run = runWithCard("flow_inline");
      await runOne(run, ctx, () => undefined);
      assert.equal(run.status, "completed");
      assert.equal(run.replaySuspect, undefined, "no witness, no verdict");
      assert.equal(warn.mock.calls.length, 0, "nothing voiced");
    } finally {
      warn.mockRestore();
    }
  });

  it("the seat path stamps the executor's verdict and voices it (production's path)", async () => {
    const { ctx, calls } = await verdictSeatCtx(true);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const run = runWithCard("flow_inline");
      await runOne(run, ctx, () => undefined);
      assert.equal(calls.n, 1, "the seat executor submitted");
      assert.equal(run.status, "completed");
      assert.equal(run.replaySuspect, true, "the verdict rides the row");
      assert.equal(warn.mock.calls.length, 1, "the verdict is voiced exactly once");
    } finally {
      warn.mockRestore();
    }
  });

  it("the seat path withholds the stamp when the executor never witnessed", async () => {
    const { ctx, calls } = await verdictSeatCtx();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const run = runWithCard("flow_inline");
      await runOne(run, ctx, () => undefined);
      assert.equal(calls.n, 1, "the seat executor submitted");
      assert.equal(run.status, "completed");
      assert.equal(run.replaySuspect, undefined, "no witness, no verdict");
      assert.equal(warn.mock.calls.length, 0, "nothing voiced");
    } finally {
      warn.mockRestore();
    }
  });
});
