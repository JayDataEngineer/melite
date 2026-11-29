// @melite/models-h3 — the film action's facts door: the resolved
// lane_inputs parse into the closed engine shape, and drift (a
// missing lane file, a blank string, a non-string) refuses loud at
// instantiate — never a silent route to a stock lane.
import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import assert from "node:assert";
import { FILM_AUDIO_RATE, film, h3DefaultLoraEntry, parseH3Facts, SILENT_TAIL_TEXT } from "../src/actions.ts";
import { filmAdmissionNotices } from "../src/timelineContract.ts";
import { schema as h3schema } from "../src/schema.ts";
import { DOC_FPS_DEFAULT, deriveWindowFamily } from "../src/timelineContract.ts";
import { RESOLUTION_SHORT_EDGE, planTierShape } from "../src/chainEdit.ts";
import { stanzaSecs } from "../src/filmMix.ts";
import { GraphBuilder, deriveDefaults, type ObjectInfoInput } from "@melite/comfyui-card-kit/graph";
import { assertWiringAgainst, deriveWiringDoc } from "@melite/comfyui-cordis/comfyui-wiring";
import { instantiateAction } from "@melite/comfyui-card-kit";
import type { ModelFacts } from "@melite/comfyui-card-kit/facts";

// THE DEFAULT-LESS CATALOG (the absent-bag default's load refusal):
// a catalog that lost the merge row must refuse loud. The filter
// keeps every other row — only the default's source is gone.
vi.mock("@melite/models-h3/mods/loras", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@melite/models-h3/mods/loras")>();
  return { ...actual, H3_LORA_ROWS: actual.H3_LORA_ROWS.filter((r) => r.id !== "h3_silver_dareties") };
});

// The window driver's model row — the interpreter's own contract
// (facts door + seed mint + segment factory, the production path).
// No variants/groups/outputs: the film window routes by lane_inputs
// alone, and the interpreter reads no variant cell on this path.
const WINDOW_MODEL: ModelFacts = {
  id: "h3",
  card: "h3-timeline",
  defaults: {},
  lane_inputs: {
    unet: "minimax_h3_hybrid_fl2va_ref2va_b30-49-int8.safetensors",
  },
  variants: [],
  variant_groups: [],
  outputs: [],
};

const LANE = {
  unet: "minimax_h3_hybrid_fl2va_ref2va_b30-49-int8.safetensors",
};

/** The serialized graph's node map — every compose-asserting arm's
 *  read shape (file scope: the walk arms and the sweep arms share it). */
type Doc = Record<string, { class_type: string, inputs: Record<string, unknown> }>;

describe("the h3 film action's facts door", () => {
  it("parses the row's unet + the package const's three lane files into the closed engine shape", () => {
    const facts = parseH3Facts(LANE);
    expect(facts).toEqual({
      unet: LANE.unet,
      clip: "qwen3vl_32b_minimax_h3_int8_convrot.safetensors",
      vae_video: "minimax_h3_video_vae_int8_convrot.safetensors",
      vae_audio: "minimax_h3_audio_vae_fp32.safetensors",
    });
  });

  it("a missing unet refuses loud, naming the key", () => {
    expect(() => parseH3Facts({ ...LANE, unet: undefined }))
      .toThrow(/lane_inputs\.unet = undefined .* non-empty string/);
  });

  it("a blank lane filename refuses loud (an empty weight is no weight)", () => {
    expect(() => parseH3Facts({ ...LANE, unet: "   " })).toThrow(/lane_inputs\.unet = "   ".*non-empty string/);
  });

  it("a non-string lane value refuses loud (never coerced)", () => {
    expect(() => parseH3Facts({ ...LANE, unet: 42 })).toThrow(/lane_inputs\.unet = 42.*non-empty string/);
  });

  it("an absent lane row refuses loud (a family that ships no lane_inputs parses no facts)", () => {
    expect(() => parseH3Facts(undefined)).toThrow(/lane_inputs\.unet = undefined .* non-empty string/);
  });

  it("the film action declares the seed sentinel (GATE S) and the video output", () => {
    expect(film.id).toBe("film");
    expect(film.inputs).toEqual([]);
    expect(film.outputs).toEqual([{ name: "video", kind: "VIDEO" }]);
    // THE DECLARED SURFACE (phase 2): the full write plane — the
    // seed row keeps the sentinel rule, the timeline's own JSON row
    // params stay off it (their validators own them).
    const seedRow = film.params.find((row) => row.name === "seed");
    expect(seedRow).toEqual({ name: "seed", type: "number", rule: "seed-sentinel" });
    expect(film.params.length).toBeGreaterThan(40);
    expect(film.params.find((row) => row.name === "steps")).toEqual({ name: "steps", type: "number", bounds: [4, 30] });
    expect(film.params.find((row) => row.name === "sla_enabled")).toEqual({ name: "sla_enabled", type: "boolean" });
    expect(film.facts).toBe(parseH3Facts);
  });
});

describe("the film build's single-window arms (no calls wrapper)", () => {
  it("THE EMPTY-BAG LAW (J1): an explicit [] composes an EMPTY stack — no loras load, no default resurrection", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      { variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42, loras: [] },
      WINDOW_MODEL, g, "run_empty_bag",
    );
    const loaders = Object.entries(g.toJSON()).filter(([, n]) => n.class_type === "LTX_lora_loader");
    expect(loaders.length).toBeGreaterThan(0);
    // the wire carries an empty stack — the catalog's default row is
    // NEVER consulted for an explicit empty bag (the mock strips the
    // catalog: reaching for the default would refuse right here)
    expect(loaders[0]![1].inputs.stack_data).toBe("[]");
  });

  it("THE ABSENT-BAG POLE: unset loras rides the family default (no catalog row refuses loud — the default has no source)", () => {
    const g = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      { variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42 },
      WINDOW_MODEL, g, "run_no_turbo",
    )).toThrow(/the lora catalog has no 'h3_silver_dareties' row/);
  });

  it("THE GHOST CHIP'S SOURCE (F34's chip half): the resolved ENTRY reads the same catalog row — a catalog that lost it refuses the entry face too, same voice", () => {
    // h3DefaultLoraEntry is the card's ghost-chip face (the adapter the
    // film will actually run); loraStackDefault is the compose wire.
    // One catalog, one refusal voice, BOTH faces — this file's
    // stripped catalog is the loss, so the entry has no source either.
    expect(() => h3DefaultLoraEntry())
      .toThrow(/the lora catalog has no 'h3_silver_dareties' row — the absent-bag default has no source; fix the catalog row id/);
  });

  it("a calls-less window marries the bag's steps (no call knobs to consult, the doc face reads the bag)", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: [{ name: "distill-8.safetensors", strength: 0.6, steps: 8 }],
      },
      WINDOW_MODEL, g, "run_nocalls_steps",
    );
    const schedulers = Object.entries(g.toJSON()).filter(([, n]) => n.class_type === "BasicScheduler");
    expect(schedulers.length).toBeGreaterThan(0);
    expect(schedulers[0]![1].inputs.steps).toBe(8);
  });
});

describe("the two-clocks law (2026-10-16 — 'the timeline bar says 5 seconds, the result is 10 seconds of mush')", () => {
  const BAG = [{ name: "distill-8.safetensors", strength: 0.6, steps: 8 }];

  it("a stale pinned fps_seconds never outlives the span — the render clock derives from the bar, every compose", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_chain",
        calls: [
          { text: "a slow push in", start_frame: 0, end_frame: 124, image: "anchor.png", knobs: { fps_seconds: 10 } },
          { text: "the crowd turns", start_frame: 124, end_frame: 243, image: "turn.png", knobs: { fps_seconds: 10 } },
        ],
        loras: BAG, seed: 42,
      },
      WINDOW_MODEL, g, "run_stale_clock",
    );
    const doc = g.toJSON() as Record<string, { class_type: string, inputs: Record<string, unknown> }>;
    // THE RENDER CLOCK, judged where it feeds the generation: every
    // ComfyMathExpression's values.a is a PrimitiveFloat link — its
    // value must state the span's own seconds (124f first window
    // = 5.167s; carried 119f + 22f seam = 141f = 5.875s),
    // never the stale 10s pin the knob carried
    const exprs = Object.entries(doc).filter(([, n]) => n.class_type === "ComfyMathExpression");
    expect(exprs.length, "one expression per window").toBe(2);
    // ORDER-BOUND (tautology sweep, 2026-10-16): the old 2-value
    // allowlist could not see a SWAP — window 1 booked at the seam's
    // seconds stayed green. Node insertion follows render order, so
    // the feeds pin per-window: first window 5.167, seam 5.875.
    const orderedFeeds = exprs.map(([, n]) => {
      const link = n.inputs["values.a"] as [string, number];
      const feed = doc[String(link[0])];
      expect(feed.class_type).toBe("PrimitiveFloat");
      return feed.inputs.value;
    });
    expect(orderedFeeds).toEqual([5.167, 5.875]);
    // NO STALE CLOCK NODE EXISTS AT ALL — a 10-second PrimitiveFloat
    // anywhere in the film is the operator's mush, refused at zero GPU
    const stale = Object.values(doc).filter(
      (n) => n.class_type === "PrimitiveFloat" && n.inputs.value === 10,
    );
    expect(stale).toEqual([]);
  });

  it("an UNSTATED fps_seconds never seeds the old schema default — the derivation owns the row for knob-less docs too", () => {
    // THE SECOND TOOTH, its own firing arm: the old schema row
    // carried .default(10) — every knob-less doc seeded a 10-second
    // clock the render obeyed (the operator's uniform-10s mush under
    // a 5-second bar). The default is dead and the compose derives
    // the row from the actual window length — this arm composes the
    // same film with NO fps_seconds knob anywhere and judges the
    // same render clock.
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_chain",
        calls: [
          { text: "a slow push in", start_frame: 0, end_frame: 124, image: "anchor.png" },
          { text: "the crowd turns", start_frame: 124, end_frame: 243, image: "turn.png" },
        ],
        loras: BAG, seed: 42,
      },
      WINDOW_MODEL, g, "run_unstated_clock",
    );
    const doc = g.toJSON() as Record<string, { class_type: string, inputs: Record<string, unknown> }>;
    const exprs = Object.entries(doc).filter(([, n]) => n.class_type === "ComfyMathExpression");
    expect(exprs.length).toBe(2);
    const feeds = exprs.map(([, n]) => {
      const link = n.inputs["values.a"] as [string, number];
      return doc[String(link[0])]!.inputs.value;
    });
    expect(feeds).toEqual([5.167, 5.875]);
  });
});

describe("ONE CLOCK, BOTH ARMS (2026-10-16 — the single-call burn: 'it works without a keyframe, breaks when I add one' + 'the call was 90 frames, only 4 seconds came out')", () => {
  const BAG = [{ name: "distill-8.safetensors", strength: 0.6, steps: 8 }];

  // THE ESTATE'S REAL SHAPE: the door's schema() walk runs BEFORE the
  // action (fills declared defaults, stamps the explicit-keys facts)
  // — the wall rides the same sequence the run does, never the raw
  // unwalked doc (a raw doc has no default fill; judging it would
  // test a path no run ever takes).
  const composeSingle = (extra: Record<string, unknown>): Doc => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        variant: undefined,
        calls: [
          { text: "the courier steps in", start_frame: 0, end_frame: 90, ...("image" in extra ? { image: "anchor.png" } : {}) },
        ],
        loras: BAG, seed: 42,
        ...extra,
      }),
      WINDOW_MODEL, g, "run_single",
    );
    return g.toJSON() as Doc;
  };

  it("THE 400 CURE: a single-call t4r doc with NO fps_seconds composes — the clock derives at the render seat, never undefined on the wire", () => {
    // The removed .default(10) left the frozen single-window arm
    // serializing PrimitiveFloat{value: undefined} — the engine's
    // 400 Bad Request on every keyframed/guided single-call doc
    // (works without the guide: t4_open never builds the seconds
    // node). The derivation now lives at renderH3Window's own head —
    // BOTH arms, one owner.
    const doc = composeSingle({ image: "anchor.png" });
    const exprs = Object.entries(doc).filter(([, n]) => n.class_type === "ComfyMathExpression");
    expect(exprs.length, "the t4r arm builds the seconds expression").toBe(1);
    const link = exprs[0]![1].inputs["values.a"] as [string, number];
    const feed = doc[String(link[0])];
    expect(feed.class_type).toBe("PrimitiveFloat");
    expect(feed.inputs.value, "90 frames = 3.75s — the span's own seconds").toBe(3.75);
    // THE 400-KILLER CLASS, judged graph-wide: no PrimitiveFloat
    // anywhere carries undefined — that value IS the engine's refusal
    const undef = Object.values(doc).filter(
      (n) => n.class_type === "PrimitiveFloat" && typeof n.inputs.value !== "number",
    );
    expect(undef).toEqual([]);
  });

  it("THE SHORTEST LEGAL WINDOW composes — the internal seconds rail never rivals the grid law (2026-11-14, the live void-receipt burn)", () => {
    // The live press: a 22-frame opener (the grid's own minimum,
    // GRID_BASE_FRAMES) refused at pool compose phase 1 with
    // "$.fps_seconds expected number >= 1 but got 0.917" — the
    // schema's hand-picked second-count was STRICTER than the grid
    // law it sits under. 22f/24fps = 0.917s IS the shortest legal
    // clock, so the rail must admit it and the derived value must be
    // that quotient (never a clamped 1).
    const g = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        variant: undefined,
        calls: [{ text: "the shortest opener", start_frame: 0, end_frame: 22, image: "anchor.png" }],
        loras: BAG, seed: 42,
      }),
      WINDOW_MODEL, g, "run_shortest",
    );
    const doc = g.toJSON() as Doc;
    const feeds = Object.values(doc)
      .filter((n) => n.class_type === "PrimitiveFloat")
      .map((n) => n.inputs.value);
    expect(feeds, "the shortest legal window's clock rides the wire").toContain(0.917);
    expect(feeds.filter((v) => typeof v !== "number"), "no undefined clock (the 400 class)").toEqual([]);
  });

  it("THE SECONDS RAIL'S BOUNDS ARE DERIVED, not authored: every grid-legal window at every legal clock composes", () => {
    // The two laws that bound the quotient, walked at the corners
    // that a HAND-PICKED bound refuses: the grid's shortest window on
    // the fps rail's fastest clock (0.183s — below the old 1s floor)
    // and the grid's longest on its slowest (362s — above the old
    // 60s ceiling). The derived bounds admit both; a re-authored
    // second-count reds here.
    const composeCorner = (endFrame: number, fps: number): number[] => {
      const g = new GraphBuilder();
      instantiateAction(
        film,
        h3schema({
          variant: undefined,
          calls: [{ text: "a corner of the clock", start_frame: 0, end_frame: endFrame, image: "anchor.png" }],
          fps, loras: BAG, seed: 42,
        }),
        WINDOW_MODEL, g, "run_corner",
      );
      const doc = g.toJSON() as Doc;
      return Object.values(doc)
        .filter((n) => n.class_type === "PrimitiveFloat")
        .map((n) => n.inputs.value as number);
    };
    const fast = composeCorner(22, 120);
    expect(fast, "the shortest window on the fastest legal clock rides the wire").toContain(0.183);
    const slow = composeCorner(362, 1);
    expect(slow, "the longest window on the slowest legal clock rides the wire").toContain(362);
    for (const v of [...fast, ...slow]) {
      expect(typeof v === "number" && v > 0, "every corner clock is a positive number: " + String(v)).toBe(true);
    }
  });

  it("FRAMES ARE LAYER B: a stale doc-level length never outrides the single call's span (t4r seat)", () => {
    // The operator's screen: header 5.6s (the authored 90-frame span)
    // vs a stale Layer-A length knob tied to nothing. Before the
    // sole-call span lift, the frozen arm rendered the doc's length
    // — 56 here (stale but grid-legal, so it RAN): the clock feed
    // would state 2.333s. The span owns the window: 90f = 3.75s.
    const doc = composeSingle({ image: "anchor.png", length: 56 });
    const exprs = Object.entries(doc).filter(([, n]) => n.class_type === "ComfyMathExpression");
    const link = exprs[0]![1].inputs["values.a"] as [string, number];
    expect(doc[String(link[0])]!.inputs.value).toBe(3.75);
  });

  it("FRAMES ARE LAYER B, the non-reference seat: the generator's length input rides the span, not the doc row", () => {
    // t4_open (no guide, no refs): the length rides the generator
    // node directly — judged at that seat, 90 (the span's snap),
    // never the stale 56.
    const doc = composeSingle({ length: 56 });
    const gens = Object.values(doc).filter(
      (n) => /ImageToVideo|ReferenceToVideo/.test(n.class_type),
    );
    expect(gens.length).toBe(1);
    expect(gens[0]!.inputs.length).toBe(90);
  });

  it("F25 — EVERY window mux rides the join-rate door: the sound VAE's own rate never muxes raw", () => {
    // The 2026-10-30 round-3 burn: films emitted 32 kHz while the
    // extend receipt era ran 48 kHz — the window muxes wired the
    // decoded audio straight in, so the SOUND VAE's rate leaked into
    // the container and the film standard drifted silently. The law:
    // a window's CreateVideo.audio is a MeliteAudioResample leg at
    // FILM_AUDIO_RATE, for BOTH window arms (t4r with an anchor,
    // t4_open without). Judged per seat — one guarded arm would pass
    // while the other arm burned.
    for (const [arm, extra] of [["t4r", { image: "anchor.png" }], ["t4_open", {}]] as const) {
      const doc = composeSingle({ ...extra });
      const muxes = Object.values(doc).filter((n) => n.class_type === "CreateVideo");
      expect(muxes.length, arm + ": the window emits its mux").toBeGreaterThan(0);
      for (const mux of muxes) {
        const audio = mux.inputs.audio as [string, number] | undefined;
        expect(Array.isArray(audio), arm + ": the mux audio is a WIRED leg, never a bare literal").toBe(true);
        const leg = doc[String(audio![0])]!;
        expect(leg.class_type, arm + ": the leg is the join-rate door").toBe("MeliteAudioResample");
        expect(leg.inputs.sample_rate, arm + ": the leg states the film standard").toBe(FILM_AUDIO_RATE);
        expect(leg.inputs.sample_rate).toBe(48000);
        expect(Array.isArray(leg.inputs.audio), arm + ": the leg carries the decoded audio forward").toBe(true);
      }
    }
  });

  it("FPS IS LAYER A: the doc's stated fps rides every output container — and the declared default fills unstated docs", () => {
    // The old hardcoded 24 played a 90-frame window at 3.75s under a
    // 5.6s bar (the operator's 'only 4 seconds came out'). The
    // container clock is the PROJECT's — stated 16 rides 16.
    const stated = composeSingle({ image: "anchor.png", fps: 16 });
    const cv16 = Object.values(stated).filter((n) => n.class_type === "CreateVideo");
    // LENGTH GUARD (tautology sweep, 2026-10-16): an unguarded for-loop
    // over an empty filter is the vacuous-truth class — the arm would
    // pass green while judging nothing if CreateVideo ever stopped
    // riding this path
    expect(cv16.length, "the single-call compose emits output containers").toBeGreaterThan(0);
    for (const n of cv16) {
      const f = n.inputs.fps;
      if (Array.isArray(f)) {
        const src = stated[String(f[0])];
        expect(src.class_type).toBe("PrimitiveFloat");
        expect(src.inputs.value).toBe(16);
      } else {
        expect(f).toBe(16);
      }
    }
    // THE BAR-CLOCK LAW (audit f1cc1197): the seconds seat derives at
    // THE DOC'S OWN CLOCK — /24 under a stated 16 booked 3.75s while
    // the clip PLAYED 5.625s (the '4 seconds came out' burn's second
    // face). This t4r window: 90 frames at 16 = 5.625s exactly. A
    // reverted divisor reds here with the stale 3.75.
    const secs16 = Object.values(stated)
      .filter((n) => n.class_type === "PrimitiveFloat")
      .map((n) => (n.inputs as Record<string, unknown>).value);
    expect(secs16).toContain(5.625);
    // unstated: the DECLARED default (24) — the walk fills it, never
    // a silent ?? in the compose
    const unstated = composeSingle({ image: "anchor.png" });
    const cvU = Object.values(unstated).filter((m) => m.class_type === "CreateVideo");
    expect(cvU.length, "the unstated arm's container census").toBeGreaterThan(0);
    for (const n of cvU) {
      const f = n.inputs.fps;
      if (Array.isArray(f)) {
        expect(unstated[String(f[0])].inputs.value).toBe(24);
      } else {
        expect(f).toBe(24);
      }
    }
    // THE NON-REFERENCE SEAT (audit f1cc1197, 2026-10-16 — the
    // dead-store lie): a text-only window rides the ELSE arm's
    // CreateVideo, whose fps was a hardcoded 24 while the
    // `fpsInput = p.fps` "cure" sat two blocks above it, never read
    // on this path. This arm burns on that revert — the container
    // rides the doc's 16, scalar seat included.
    const textOnly = composeSingle({ prompt: "a text window", fps: 16 });
    const cvT = Object.values(textOnly).filter((m) => m.class_type === "CreateVideo");
    expect(cvT.length, "the text-only arm's container census").toBeGreaterThan(0);
    for (const n of cvT) {
      const f = n.inputs.fps;
      if (Array.isArray(f)) {
        expect(textOnly[String(f[0])].inputs.value).toBe(16);
      } else {
        expect(f).toBe(16);
      }
    }
  });

  it("THE USER'S STEPS NEVER LOSES TO THE BAG (the marriage consults the pin, BOTH arms)", () => {
    // Operator 2026-10-16: "I SET STEPS TO SIX. IT STILL DOES ONLY
    // FOUR STEPS." The distill bag carries steps:4; the marriage
    // exists to apply it when the user stated NOTHING. The
    // single-window arm consulted the walk's __steps_pinned stamp;
    // the film loop did not — every multi-call film stomped the
    // doc-level steps. One law, both arms: a stated steps (doc or
    // per-call knob) wins; the bag applies only to the unstated.
    const schedSteps = (doc: Doc): Array<unknown> =>
      Object.values(doc)
        .filter((n) => n.class_type === "BasicScheduler")
        .map((n) => n.inputs.steps);
    // film: doc-level 6, bag 4 — every window's scheduler rides 6
    const g = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        variant: undefined, steps: 6,
        calls: [
          { text: "a slow push in", start_frame: 0, end_frame: 90 },
          { text: "the crowd turns", start_frame: 90, end_frame: 175 },
        ],
        loras: [{ name: "distill-8.safetensors", strength: 0.6, steps: 4 }], seed: 1,
      }),
      WINDOW_MODEL, g, "run_steps_film",
    );
    expect(schedSteps(g.toJSON() as Doc)).toEqual([6, 6]);
    // single-call: doc-level 6 — the sole-call shape, same law
    const gs = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        variant: undefined, steps: 6,
        calls: [{ text: "a slow push in", start_frame: 0, end_frame: 90 }],
        loras: [{ name: "distill-8.safetensors", strength: 0.6, steps: 4 }], seed: 1,
      }),
      WINDOW_MODEL, gs, "run_steps_single",
    );
    expect(schedSteps(gs.toJSON() as Doc)).toEqual([6]);
    // UNSTATED: the bag applies (the marriage's lawful arm — the
    // distill's count is the point of boarding it)
    const gu = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        variant: undefined,
        calls: [{ text: "a slow push in", start_frame: 0, end_frame: 90 }],
        loras: [{ name: "distill-8.safetensors", strength: 0.6, steps: 4 }], seed: 1,
      }),
      WINDOW_MODEL, gu, "run_steps_unstated",
    );
    expect(schedSteps(gu.toJSON() as Doc)).toEqual([4]);
    // THE THIRD SHAPE (journey audit 72b1d88a finding 1, the
    // second-burn rule): the k-marked frozen multi-call doc renders
    // window k on the doc surface — its row is calls[k-1]. Before
    // the cure the row's knobs and span died unread and the bag
    // stomped a knob-pinned 6; unwalled only because no studio
    // gesture authors the shape (the agent plane does).
    const gk = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        variant: undefined, k: 2,
        calls: [
          { text: "a slow push in", start_frame: 0, end_frame: 90 },
          { text: "the crowd turns", start_frame: 90, end_frame: 175, knobs: { steps: 6 } },
        ],
        loras: [{ name: "distill-8.safetensors", strength: 0.6, steps: 4 }], seed: 1,
      }),
      WINDOW_MODEL, gk, "run_steps_kmarked",
    );
    expect(schedSteps(gk.toJSON() as Doc), "the frozen window's OWN knob steps wins over the bag").toEqual([6]);
    // the inverse-cheat guard: no knob steps on the row → the bag's
    // 4 applies (the marriage's lawful arm holds on this shape too)
    const gki = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        variant: undefined, k: 2,
        calls: [
          { text: "a slow push in", start_frame: 0, end_frame: 90 },
          { text: "the crowd turns", start_frame: 90, end_frame: 175 },
        ],
        loras: [{ name: "distill-8.safetensors", strength: 0.6, steps: 4 }], seed: 1,
      }),
      WINDOW_MODEL, gki, "run_steps_kmarked_unstated",
    );
    expect(schedSteps(gki.toJSON() as Doc)).toEqual([4]);
    // and the row's SPAN owns the window length (the lift runs for
    // the frozen window's row, same as the sole call): window 2's
    // 90→180 = 90 frames
    const gens = Object.values(gk.toJSON() as Doc)
      .filter((n) => /ImageToVideo|ReferenceToVideo/.test(n.class_type));
    expect(gens[0]!.inputs.length).toBe(90);
  });

  // THE STATED-FAMILY BYPASS (calls-stanza audit #2, 2026-10-16): a
  // doc stating variant verbatim skips the schema walk's ENTIRE
  // shot-law sweep (every row/span law guards on variant ===
  // undefined), and the film loop's old ef > sf guard then SILENTLY
  // skipped assertSpanGrid and the length lift for a reversed span —
  // the window rendered at the doc length with a span the manifest
  // booked backwards. The loop's floor now refuses LOUD: a stated
  // pair that does not advance never composes.
  it("THE STATED-FAMILY BYPASS'S LOUD FLOOR: a reversed span under a stated variant refuses — never the silent skip", () => {
    // 2+ calls rides the FILM LOOP (isFilm) — the arm whose old
    // ef > sf guard silently skipped the span laws
    expect(() => {
      const g = new GraphBuilder();
      instantiateAction(
        film,
        h3schema({
          variant: "t4_open",
          calls: [
            { text: "a slow push in", start_frame: 0, end_frame: 90 },
            { text: "the crowd turns", start_frame: 175, end_frame: 90 },
          ],
          loras: BAG, seed: 1,
        }),
        WINDOW_MODEL, g, "run_reversed_stated",
      );
    }).toThrow(/window 2: reversed span \(end_frame 90 <= start_frame 175\)/);
    // the equal-span pole (an empty window) refuses under the same
    // floor — the walk's own "reversed/empty" law, one voice
    expect(() => {
      const g = new GraphBuilder();
      instantiateAction(
        film,
        h3schema({
          variant: "t4_chain",
          calls: [
            { text: "a slow push in", start_frame: 0, end_frame: 90 },
            { text: "the crowd turns", start_frame: 45, end_frame: 45 },
          ],
          loras: BAG, seed: 1,
        }),
        WINDOW_MODEL, g, "run_empty_stated",
      );
    }).toThrow(/window 2: reversed span \(end_frame 45 <= start_frame 45\)/);
  });
});

describe("the refmod seat (audit 010/R1, 2026-10-18)", () => {
  const BAG = [{ name: "distill-8.safetensors", strength: 0.6, steps: 8 }];

  it("THE BOOLEAN FLIP (2026-10-16, upstream parity F1): H3SLAAttention.reference_protection rides BOOLEAN on the wire — both poles, never the enum string", () => {
    // The upstream input turned BOOLEAN (verified LIVE at the engine
    // door — optional.reference_protection: ["BOOLEAN", ...]) while
    // our schema served the three-string enum: every DEFAULT
    // compose fed 'Heavy Enforcement' into the boolean input, a
    // phase-1 refusal with the card dead on lane and every suite
    // green (no wall fixture carried H3SLAAttention — this arm is
    // that fixture). The UI vocabulary stays the enum; the compose
    // translates at the node seat: only 'Off' is false. (The bag
    // rides without a steps override — this spec's catalog mock
    // removes the absent-bag default row BY DESIGN (the loud
    // refusal arm above), and the steps arm below must see the
    // WALK's default, never a bag marriage.)
    const NO_STEPS_BAG = [{ name: "distill-8.safetensors", strength: 0.6 }];
    const slaInput = (doc: Record<string, unknown>): unknown => {
      const g = new GraphBuilder();
      instantiateAction(film, h3schema(doc), WINDOW_MODEL, g, "run_sla_bool");
      const node = Object.values(g.toJSON() as Doc).find((n) => n.class_type === "H3SLAAttention");
      if (node === undefined) throw new Error("H3SLAAttention did not compose");
      return node.inputs.reference_protection;
    };
    // unstated: the walk fills the declared default 'Heavy
    // Enforcement' — the wire speaks TRUE
    expect(slaInput({ variant: "t4_open", length: 124, prompt: "p", seed: 42, loras: NO_STEPS_BAG })).toBe(true);
    // explicit Off — the only false
    expect(slaInput({ variant: "t4_open", length: 124, prompt: "p", seed: 42, loras: NO_STEPS_BAG, sla_reference_protection: "Off" })).toBe(false);
    // Light protects (the engine's own tooltip: ON (Light))
    expect(slaInput({ variant: "t4_open", length: 124, prompt: "p", seed: 42, loras: NO_STEPS_BAG, sla_reference_protection: "Light" })).toBe(true);
    // AND the type itself — a string on this input is the burn
    const val = slaInput({ variant: "t4_open", length: 124, prompt: "p", seed: 42, loras: NO_STEPS_BAG });
    expect(typeof val).toBe("boolean");
    // THE STEPS REGOLD rides the same receipt: the walk's declared
    // default is the engine kernel's calibrated 6 (the parity
    // audit's unreceipted-drift finding; bag-less steps docs
    // compose 6 — the bag above carries NO steps row, so nothing
    // marries over the walk default)
    const g6 = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({ variant: "t4_open", length: 124, prompt: "p", seed: 42, loras: NO_STEPS_BAG }),
      WINDOW_MODEL, g6, "run_steps_regold",
    );
    const sched = Object.values(g6.toJSON() as Doc).find((n) => n.class_type === "BasicScheduler");
    expect(sched!.inputs.steps).toBe(6);
  });

  // THE VALUE SWEEP (layera-globals audit #2, 2026-10-16 — the
  // hop-5 blindness): nine sla knobs, four sharpen leaves, the interp
  // pair, and ref_image_size had real read seats but NO test in the
  // repo asserted a single one at its node input — the compose could
  // silently drop or mangle any of them with every suite green. One
  // real-door sweep: populate each knob, assert the value at the
  // named node input (the two-clocks wall's pattern).
  it("THE VALUE SWEEP: every hop-5-blind knob lands at its named node input with the stated value", () => {
    const SWEEP_BAG = [{ name: "distill-8.safetensors", strength: 0.6 }];
    // ROW A (t4r): the nine SLA knobs + ref_image_size — H3SLAAttention
    // mounts on both family arms; ref_image_size rides the r2v node
    const ga = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        variant: undefined,
        calls: [{ text: "the courier steps in", start_frame: 0, end_frame: 90, image: "anchor.png" }],
        loras: SWEEP_BAG, seed: 42,
        sla_sparsity: 0.9, sla_block_size: "64", sla_min_seq_len: 7680,
        sla_dense_last_steps: 4, sla_protect_audio: false,
        sla_dense_steps: "1-3", sla_dense_backend: "pytorch",
        sla_disable_fp16_accum: true, sla_stabilize_motion: true,
        ref_image_size: "match",
      }),
      WINDOW_MODEL, ga, "run_sweep_t4r",
    );
    const docA = ga.toJSON() as Doc;
    const sla = Object.values(docA).find((n) => n.class_type === "H3SLAAttention");
    expect(sla, "H3SLAAttention composes on the t4r arm").toBeDefined();
    expect(sla!.inputs.sparsity_ratio).toBe(0.9);
    expect(sla!.inputs.block_size).toBe("64");
    expect(sla!.inputs.min_seq_len).toBe(7680);
    expect(sla!.inputs.dense_last_steps).toBe(4);
    expect(sla!.inputs.protect_audio).toBe(false);
    expect(sla!.inputs.dense_steps).toBe("1-3");
    expect(sla!.inputs.dense_backend).toBe("pytorch");
    expect(sla!.inputs.disable_fp16_accum).toBe(true);
    // stated TRUE over the t4r arm's false fallback — the stated
    // value is the user's word, never the fallback's coincidence
    expect(sla!.inputs.stabilize_motion).toBe(true);
    const r2v = Object.values(docA).find((n) => n.class_type === "MiniMaxH3ReferenceToVideo");
    expect(r2v, "the r2v node composes on the t4r arm").toBeDefined();
    expect(r2v!.inputs.ref_image_size).toBe("match");
    // ROW B (non-t4r, master on): the stated sharpen leaves ride
    // the ImageSharpenKJ V3 combo wires (option key + the selected
    // option's dotted children); the interp pair rides its own seats
    const gb = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        variant: "t4_open", length: 124, prompt: "p", seed: 42,
        loras: SWEEP_BAG, second_pass_enabled: true,
        sharpen_enabled: true, sharpen_method: "adaptive_usm", sharpen_strength: 0.4,
        sharpen_radius: 2.5, sharpen_threshold: 0.9, sharpen_iterations: 2,
        interpolate_enabled: true, interp_model: "rife47.pth", interp_multiplier: 3,
      }),
      WINDOW_MODEL, gb, "run_sweep_post",
    );
    const docB = gb.toJSON() as Doc;
    const sharp = Object.values(docB).find((n) => n.class_type === "ImageSharpenKJ");
    expect(sharp, "the sharpen leaf composes under the master").toBeDefined();
    expect(sharp!.inputs.method).toBe("adaptive_usm");
    expect(sharp!.inputs["method.strength"]).toBe(0.4);
    expect(sharp!.inputs["method.radius"]).toBe(2.5);
    expect(sharp!.inputs["method.threshold"]).toBe(0.9);
    expect(sharp!.inputs["method.iterations"]).toBeUndefined();
    const interpLoader = Object.values(docB).find((n) => n.class_type === "FrameInterpolationModelLoader");
    expect(interpLoader!.inputs.model_name).toBe("rife47.pth");
    const interp = Object.values(docB).find((n) => n.class_type === "FrameInterpolate");
    expect(interp!.inputs.multiplier).toBe(3);
  });

  // ONE CLOCK (journey audit AUDIO-2, 2026-11-06 — the three-clock
  // split): for one unstated-fps doc the estate spoke three clocks —
  // the studio's readers fell to 16 (the timeline vocabulary's
  // default), the schema walk filled 24, the film mix's seconds math
  // hardcoded /24. A stated 16fps film now rides ONE clock through
  // every frames↔seconds seat: the stamps' ms(), the stanza
  // durations, the owner map's overlap trims, the D-M-E pins'
  // delay→frame reconverts, the gold expression's seconds→frames
  // inverse, and the container's own PrimitiveFloat.
  it("ONE CLOCK, EVERY SEAT: a stated 16fps film stamps, books, and plays at 16 — never a /24 literal", () => {
    const SWEEP_BAG_REF = [{ name: "distill-8.safetensors", strength: 0.6 }];
    const FILM16 = {
      loras: SWEEP_BAG_REF, seed: 7, fps: 16,
      calls: [
        { text: "first", start_frame: 0, end_frame: 90 },
        { text: "second", start_frame: 90, end_frame: 175 },
      ],
      audio_clips: [{ src: "/a/line.flac", start_frame: 0, dur_frames: 64, text: "Run." }],
    };
    const g = new GraphBuilder();
    instantiateAction(film, h3schema(FILM16), WINDOW_MODEL, g, "run_one_clock");
    const doc = g.toJSON() as Doc;
    // SEAT 1 — the stamps: a 64-frame dialogue slice is 4.0s at 16
    // (the /24 literal booked 2.667 — audio drift, the audit's burn)
    const slice = Object.values(doc).find((n) => n.class_type === "MeliteAudioSlice");
    expect(slice, "the dialogue pin composes").toBeDefined();
    expect(slice!.inputs.duration_seconds).toBe(4);
    // SEAT 2 — the container clock: the fps PrimitiveFloat carries 16
    const fpsFloat = Object.values(doc).find(
      (n) => n.class_type === "PrimitiveFloat" && n.inputs.value === 16,
    );
    expect(fpsFloat, "the container's clock node carries the stated 16").toBeDefined();
    // SEAT 3 — the gold inverse (the t4r length lift: an anchor call
    // with no stated length derives it FROM fps_seconds): seconds
    // booked at 16 need round(a*16), never the hardcoded *24 that
    // scaled the window by 1.5x
    const g2 = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        loras: SWEEP_BAG_REF, seed: 42, fps: 16,
        calls: [{ text: "the courier steps in", start_frame: 0, end_frame: 90, image: "anchor.png" }],
      }),
      WINDOW_MODEL, g2, "run_gold16",
    );
    const gold = Object.values(g2.toJSON() as Doc).find((n) => n.class_type === "ComfyMathExpression");
    expect(gold, "the length-lift expression composes").toBeDefined();
    expect(String(gold!.inputs.expression)).toContain("* 16");
    expect(String(gold!.inputs.expression)).not.toContain("* 24");
    // SEAT 4 — the derived default: the walk's own fill IS the const
    // (unstated docs: walk 24, readers 24, mix 24 — one clock by
    // default too)
    const walked = h3schema({ variant: "t4_open", length: 124, prompt: "p", seed: 42, loras: SWEEP_BAG_REF });
    expect(walked.fps).toBe(DOC_FPS_DEFAULT);
    expect(walked.fps).toBe(24);
    // SEAT 5 — the stanza durations (pure): the same span books
    // 90/16 at 16 and 90/24 at 24 — the divisor is the argument,
    // never a module literal
    const span = { start: 0, end: 90 } as Parameters<typeof stanzaSecs>[0][number];
    expect(stanzaSecs([span], 16)[0]).toBeCloseTo(5.625, 3);
    expect(stanzaSecs([span], 24)[0]).toBeCloseTo(3.75, 3);
    expect(stanzaSecs([span])[0]).toBeCloseTo(3.75, 3);
    // SEAT 6 — the ABSENT clock: no fps key at all and the stamps
    // ride the doc default (24 — the same clock the walk fills), a
    // 64-frame dialogue slice books 2.667s. The fallback arm of the
    // stamps' own ternary (fps missing OR non-positive → the
    // default) is THIS seat: a doc that predates the clock key must
    // not book at a foreign divisor.
    const g3 = new GraphBuilder();
    instantiateAction(
      film,
      h3schema({
        loras: SWEEP_BAG_REF, seed: 11,
        calls: [
          { text: "quiet open", start_frame: 0, end_frame: 90 },
          { text: "quiet close", start_frame: 90, end_frame: 175 },
        ],
        audio_clips: [{ src: "/a/open.flac", start_frame: 0, dur_frames: 64, text: "Open." }],
      } as Record<string, unknown>),
      WINDOW_MODEL, g3, "run_one_clock_absent",
    );
    const slice24 = Object.values(g3.toJSON() as Doc).find((n) => n.class_type === "MeliteAudioSlice");
    expect(slice24, "the absent-clock stamps still compose").toBeDefined();
    expect(slice24!.inputs.duration_seconds).toBeCloseTo(64 / 24, 3);
  });

  it("THE RAW DOOR'S CLOCK (the walk-bypass face): a doc that reaches the action with no fps key books the stamps at the DECLARED default — the ternary's fallback arm fires, never a foreign divisor", () => {
    // SEAT 6 walks first, so the walk's own fill (fps 24) makes the
    // stamps' `p.fps` a positive number before the ternary is read.
    // THIS arm bypasses the walk (the action's own raw-caller face —
    // the single-window raw arms above ride the same seam), so the
    // action door itself owns the default: a 40-frame slice from a
    // clip starting at frame 24 books 1.667 s and pins the guide at
    // round(1 s × 24) = frame 24 — both faces of the ONE CLOCK (the
    // booking here, the delay reconvert at the pin).
    const g4 = new GraphBuilder();
    instantiateAction(
      film,
      {
        loras: [{ name: "distill-8.safetensors", strength: 0.6 }], seed: 11,
        calls: [
          { text: "quiet open", start_frame: 0, end_frame: 90 },
          { text: "quiet close", start_frame: 90, end_frame: 175 },
        ],
        audio_clips: [{ src: "/a/open.flac", start_frame: 24, dur_frames: 40, text: "Open." }],
      } as Record<string, unknown>,
      WINDOW_MODEL, g4, "run_one_clock_raw",
    );
    const doc = g4.toJSON() as Doc;
    const slice = Object.values(doc).find((n) => n.class_type === "MeliteAudioSlice");
    expect(slice, "the raw doc's dialogue stamp still composes").toBeDefined();
    expect(slice!.inputs.duration_seconds).toBeCloseTo(40 / DOC_FPS_DEFAULT, 3);
    // the pin: the booked delay (1 s at the default clock) reconverts
    // at the SAME default clock — frame 24, not the /24 literal's
    // ghost nor any other divisor
    const guide = Object.values(doc).find((n) => n.class_type === "MiniMaxH3AddGuide");
    expect(guide, "the dialogue audio pin composes on the stamped (t4r) window").toBeDefined();
    expect(guide!.inputs.frame_idx).toBe(24);
  });

  it("THE ONE-CLOCK SWEEP (knobs voice): a per-call interp pin against a differently-clocked film refuses LOUD, naming the pin", () => {
    // THE SWEEP'S FIRST VOICE (actions.ts renderH3Film head): the join
    // shares one clock, so a call stating a base-rate member against
    // an interpolated film (or the reverse) refuses at compose — zero
    // GPU — naming knobs.interpolate_enabled and the repair (move the
    // pin to the film level; per-window interp is unstatable).
    const g = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      h3schema({
        loras: [{ name: "distill-8.safetensors", strength: 0.6 }], seed: 7,
        second_pass_enabled: true, interpolate_enabled: true,
        interp_model: "rife47.pth", interp_multiplier: 2,
        calls: [
          { text: "first", start_frame: 0, end_frame: 90 },
          { text: "second", start_frame: 90, end_frame: 175, knobs: { interpolate_enabled: false } },
        ],
      }),
      WINDOW_MODEL, g, "run_one_clock_knob",
    )).toThrow(/h3-timeline window 2: knobs\.interpolate_enabled = false states a base-rate member against the film's interpolated clock.*move the pin to the film level \(interpolate_enabled\)/s);
    // THE PRESENCE VOICE (the pin-voice comment's own law): the sweep
    // reads key PRESENCE, never undefined-comparison — an explicit
    // undefined pin still overrides the merge (falsy) while a
    // presence-blind check would report "no pin stated". The voice
    // spells the undefined value verbatim.
    const gu = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      h3schema({
        loras: [{ name: "distill-8.safetensors", strength: 0.6 }], seed: 7,
        second_pass_enabled: true, interpolate_enabled: true,
        interp_model: "rife47.pth", interp_multiplier: 2,
        calls: [
          { text: "first", start_frame: 0, end_frame: 90 },
          { text: "second", start_frame: 90, end_frame: 175, knobs: { interpolate_enabled: undefined } },
        ],
      }),
      WINDOW_MODEL, gu, "run_one_clock_knob_undef",
    )).toThrow(/h3-timeline window 2: knobs\.interpolate_enabled = undefined states a base-rate member against the film's interpolated clock/s);
  });

  it("THE ONE-CLOCK SWEEP (multiplier voice): a per-call interp_multiplier against a differently-rated film refuses LOUD, naming the pin", () => {
    // THE SWEEP'S SECOND VOICE: both clocks on but rated differently
    // (x3 member, x2 film) — the same one-clock law, the multiplier
    // seat. The refusal names knobs.interp_multiplier and both rates.
    const g = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      h3schema({
        loras: [{ name: "distill-8.safetensors", strength: 0.6 }], seed: 7,
        second_pass_enabled: true, interpolate_enabled: true,
        interp_model: "rife47.pth", interp_multiplier: 2,
        calls: [
          { text: "first", start_frame: 0, end_frame: 90 },
          { text: "second", start_frame: 90, end_frame: 175, knobs: { interp_multiplier: 3 } },
        ],
      }),
      WINDOW_MODEL, g, "run_one_clock_mult",
    )).toThrow(/h3-timeline window 2: knobs\.interp_multiplier = 3 states a ×3 member against the film's ×2 clock.*move the pin to the film level \(interp_multiplier\)/s);
  });

  it("THE CLIPS-STITCH LAW (frozen single-window face): audio clips ride the FILM path — a clips-carrying FROZEN doc refuses LOUD", () => {
    // A frozen (no-calls) doc has no film to mix over and no sole
    // call to promote: the clips would stitch nothing, so the build
    // refuses at the door — naming the repair (M-T1, 2026-11-20:
    // one call plus clips promotes itself; the frozen shape stays
    // refused). Blank-src rows (a cleared Music row's residue) pass
    // the door: the law judges only rows that name a source.
    const g = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: BAG,
        audio_clips: [{ src: "/a/line.flac", start_frame: 0, dur_frames: 64, text: "Run." }],
      },
      WINDOW_MODEL, g, "run_clips_stitch_single",
    )).toThrow(/audio clips ride the FILM path.*one call plus clips promotes to the film path on its own/s);
  });

  it("THE PROMOTED SILENT TAIL (M-T1, 2026-11-20): a single-call doc carrying clips rides the FILM path — the card appends the silent tail itself", () => {
    // The timeline-agent brief's first cure: a one-shot doc with a
    // Music row is a FILM (the mix needs the film path), and the
    // promotion is the card's own work — a 51 f faceless silent
    // tail window (17·3, grid-legal carried) minted after the sole
    // call. The consumer agent deletes its client-side tail stub.
    // THE SEAT LAW (defects F4/F5, cured 2026-11-25): the row reaches
    // the tail here (dur 175 = the sole call's 124 + the tail's 51),
    // so the tail is stamped and the promotion composes. A row that
    // stops at the sole call refuses by name — the wall is
    // film-door-refusals.spec.ts.
    const g = new GraphBuilder();
    const doc = {
      variant: "timeline", seed: 42, loras: BAG,
      calls: [{ text: "a wide interior holds", start_frame: 0, end_frame: 124 }],
      audio_clips: [{ src: "/a/line.flac", start_frame: 0, dur_frames: 175, text: "a low drone" }],
    } as Record<string, unknown>;
    expect(() => instantiateAction(film, doc, WINDOW_MODEL, g, "run_promoted_tail")).not.toThrow();
    // the film renders the tail as its own window, and the doc keeps
    // its sole call: the promotion pushes onto a COPY of the call list.
    const graph = g.toJSON() as Record<string, { class_type: string; inputs: Record<string, unknown> }>;
    const ids = Object.keys(graph);
    assert.ok(ids.some((id) => id.startsWith("window2_")), "the promotion appends exactly one tail window");
    const tailPrompt = ids
      .filter((id) => id.startsWith("window2_"))
      .map((id) => graph[id]!.inputs["prompt"])
      .filter((p): p is string => typeof p === "string")
      .join("\n");
    assert.ok(tailPrompt.includes(SILENT_TAIL_TEXT), "the tail window renders the dictionary-clean constant");
    const calls = doc.calls as Array<{ text: string }>;
    assert.equal(calls.length, 1, "the doc keeps its sole call — the tail rides the run's copy");
    // and the film admission notices report the promotion (the
    // run-status warn arm).
    const warns = filmAdmissionNotices(doc);
    assert.ok(warns.some((w) => w.includes("silent") && w.includes("promoted")),
      "the promotion notice names what was appended: " + warns.join(" | "));
  });

  it("THE PROMOTION REFUSES A SOLE CALL WITH NO end_frame (M-T1): no silent tail can tile after an unbounded call", () => {
    const g = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      {
        variant: "timeline", seed: 42, loras: BAG,
        calls: [{ text: "a wide interior holds", start_frame: 0 }],
        audio_clips: [{ src: "/a/line.flac", start_frame: 0, dur_frames: 64, text: "Run." }],
      },
      WINDOW_MODEL, g, "run_promoted_no_end",
    )).toThrow(/end_frame/);
  });

  it("THE UNPROMOTED DIRECT READER: a sole call with no numeric end_frame gets NO promotion notice (the compose refuses; the notice must not promise a tail it cannot tile)", () => {
    // The compose refuses this doc at the door (the arm above); the
    // NOTICE reader is what an agent previewing an unpressed doc runs,
    // and it must stay silent rather than announce a promotion whose
    // window nobody can place.
    const warns = filmAdmissionNotices({
      calls: [{ text: "a wide interior holds", start_frame: 0 }],
      audio_clips: [{ src: "/a/line.flac", start_frame: 0, dur_frames: 64, text: "Run." }],
    } as Record<string, unknown>);
    assert.ok(!warns.some((w) => w.includes("promoted")),
      "no promotion notice can ride a call whose end the compose would refuse: " + warns.join(" | "));
  });

  it("THE CLIP WITHOUT A START FRAME books the render's frame 0 (never a NaN that reads as silence)", () => {
    // The speech map's row stamp is the retime's own input: a clip
    // with no start_frame is the film's head (0), so the window reads
    // a ROW, not a silent window. A NaN fallback would satisfy
    // neither bound and the map would libel the film as silent.
    const doc = {
      variant: "timeline", seed: 7, loras: BAG,
      calls: [
        { text: "a wide interior holds", start_frame: 0, end_frame: 175 },
        { text: "the camera drifts on", start_frame: 175, end_frame: 350 },
      ],
      // no start_frame: the clip books the film's head (0) by the
      // reader's own fallback — the map must read a ROW there.
      audio_clips: [{ src: "/a/line.flac", dur_frames: 64, text: "Run." }],
    } as Record<string, unknown>;
    const warns = filmAdmissionNotices(doc);
    assert.ok(warns.some((w) => w.includes("0:row")),
      "the head window books the clip's row: " + warns.join(" | "));
    // the second window's derived number belongs to the render grid
    // (the compose's retime), so the arm judges the MAP'S SHAPE: the
    // head books a row, the unowned window books silence — a NaN
    // head would have printed 0:silent and no 0:row at all.
    assert.ok(warns.some((w) => /windows: \[0:row, 1:silent \d+f\]/.test(w)),
      "the second window (no row, no clip) is the silent one: " + warns.join(" | "));
  });

  it("ref_mods compose the loader→apply chain, stems out, wired into the guider's conditioning", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: BAG, ref_mods: ["refmods/vanellope_example.safetensors"],
      },
      WINDOW_MODEL, g, "run_refmod",
    );
    const entries = Object.entries(g.toJSON()) as Array<[string, { class_type: string, inputs: Record<string, unknown> }]>;
    const loader = entries.find(([, n]) => n.class_type === "MiniMaxH3RefModsLoader");
    const apply = entries.find(([, n]) => n.class_type === "MiniMaxH3RefModApply");
    const guider = entries.find(([, n]) => n.class_type === "BasicGuider");
    expect(loader, "the loader composes").toBeDefined();
    expect(apply, "the apply composes").toBeDefined();
    expect(guider).toBeDefined();
    // stems out: the combo eats models/refmods/ stems, '(none)' fills
    expect(loader![1].inputs.mod_1).toBe("vanellope_example");
    expect(loader![1].inputs.mod_2).toBe("(none)");
    expect(loader![1].inputs.mod_8).toBe("(none)");
    expect(loader![1].inputs.show_info).toBe(false);
    // paper parity: every filled slot rides strength 1 / copies 1
    expect(loader![1].inputs.strength_1).toBe(1);
    expect(loader![1].inputs.copies_1).toBe(1);
    expect(apply![1].inputs.retention).toBe(1);
    expect(apply![1].inputs.curve_direction).toBe("constant");
    // the wiring: loader.out(0) → apply.mods; apply.out(0) → the
    // guider's conditioning — the seat is IN the sampled chain, not
    // an orphan (the I2V marker law: orphans serialize, this runs)
    expect(apply![1].inputs.mods).toEqual([loader![0], 0]);
    expect(guider![1].inputs.conditioning).toEqual([apply![0], 0]);
  });

  it("ANY MEDIA composes the creator chain — the system bakes the pack (operator, 2026-11-06)", () => {
    // THE PRODUCTION BUILDER SHAPE (B7's arm (c) wiring-wall.spec.ts:559):
    // primed with the boot fixture's declared defaults — an unprimed
    // builder ships the extract row without its 11 defaulted
    // requireds, and the completeness wall correctly refuses
    // (missing-required) at the declared-input sweep below.
    const fixture = JSON.parse(
      readFileSync(new URL("../../../../tests/walls/fixtures/object_info.boot.json", import.meta.url), "utf8"),
    ) as Record<string, { input?: ObjectInfoInput }>;
    const g = new GraphBuilder(deriveDefaults(fixture));
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: BAG,
        ref_mods: ["/melite-media/runs/hero/vanellope.png", "/melite-media/runs/hero/turn.mp4"],
      },
      WINDOW_MODEL, g, "run_refmod_media",
    );
    const entries = Object.entries(g.toJSON()) as Array<[string, { class_type: string, inputs: Record<string, unknown> }]>;
    const extract = entries.find(([, n]) => n.class_type === "MiniMaxH3RefModExtract");
    const apply = entries.find(([, n]) => n.class_type === "MiniMaxH3RefModApply");
    const guider = entries.find(([, n]) => n.class_type === "BasicGuider");
    expect(extract, "the creator node composes").toBeDefined();
    expect(apply, "the apply composes").toBeDefined();
    // no .safetensors stem in the list ⇒ no loader at all
    expect(entries.find(([, n]) => n.class_type === "MiniMaxH3RefModsLoader")).toBeUndefined();
    // name from the first visual ref's basename; save rides true so
    // the baked pack lands in the loader dropdown for reuse
    expect(extract![1].inputs.name).toBe("vanellope");
    expect(extract![1].inputs.save).toBe(true);
    // THE VAE EDGE (2026-11-06 live burn: the engine refuses the
    // extract at run — 'connect an av_encoder (MiniMax-H3 VAE
    // loader) or a standard VAE' — both inputs schema-optional, so
    // no phase-1 judge catches it): the extract consumes the
    // family's own optimized H3 VAE (the int8-convrot video VAE the
    // film lane loads), never an unwired extract.
    const vaeLoader = entries.find(([, n]) => n.class_type === "VAELoader" && (n.inputs.vae_name as string)?.includes("minimax_h3_video_vae"));
    expect(vaeLoader, "the family's H3 video VAE loader composes").toBeDefined();
    expect(extract![1].inputs.vae, "the extract's vae input rides the family VAE (the run-time refusal seam)").toEqual([vaeLoader![0], 0]);
    // the still rides LoadImage → refs_image.ref_image_0; the video
    // rides LoadVideo → GetVideoComponents → refs_video.ref_video_0
    // (frame batch). DOTTED container.slot addressing — the autogrow
    // grammar of the r2v ref_images.ref_image_0 receipt; a BARE
    // ref_image_1 key is an undeclared input and phase 1 refused it
    // live (the 2026-10-16 boot-death burn).
    const loadImg = entries.find(([, n]) => n.class_type === "LoadImage")!;
    expect(loadImg![1].inputs.image).toBe("/melite-media/runs/hero/vanellope.png");
    expect(extract![1].inputs["refs_image.ref_image_0"]).toEqual([loadImg![0], 0]);
    const comps = entries.find(([, n]) => n.class_type === "GetVideoComponents")!;
    const loadVid = entries.find(([, n]) => n.class_type === "LoadVideo")!;
    expect(loadVid![1].inputs.file).toBe("/melite-media/runs/hero/turn.mp4");
    expect(comps![1].inputs.video).toEqual([loadVid![0], 0]);
    expect(extract![1].inputs["refs_video.ref_video_0"]).toEqual([comps![0], 0]);
    // the wiring: extract.mods → apply → the guider's conditioning
    expect(apply![1].inputs.mods).toEqual([extract![0], 0]);
    expect(guider![1].inputs.conditioning).toEqual([apply![0], 0]);
    // THE DECLARED-INPUT SWEEP (the tooth the live burn proved
    // missing, 2026-10-16): the refmod family's subgraph is judged
    // against the boot fixture's declarations — the four classes are
    // authored there from the live doc, so a bare grown-slot key
    // (ref_image_1), an invented input, or a wiring drift reds HERE,
    // hermetically, instead of at the operator's next run.
    const refModFamily = new Set([
      "MiniMaxH3RefModExtract", "MiniMaxH3RefModsLoader",
      "MiniMaxH3RefModApply", "MiniMaxH3RefModAudioExtract",
    ]);
    const subgraph = Object.fromEntries(
      entries.filter(([, n]) => refModFamily.has(n.class_type)).map(([id, n]) => [id, n]),
    );
    const doc = deriveWiringDoc(Object.fromEntries(
      Object.entries(fixture).filter(([name]) => refModFamily.has(name)),
    ));
    expect(() => assertWiringAgainst(doc.nodes, doc.inputs, "h3-timeline", subgraph)).not.toThrow();
  });

  it("a bare grown-slot key on the creator node is refused by the declared-input sweep (the 2026-10-16 live burn, hermetic)", () => {
    // RED-PROOF SEAT: the wiring the card shipped before the cure —
    // ref_image_1 bare, no container base — is run through the same
    // wall the lane rides at phase 1, and it must refuse with the
    // operator's exact error class. If the wall ever stops refusing
    // this, the hermetic tier has gone deaf to the live grammar.
    const g = new GraphBuilder();
    g.node("MiniMaxH3RefModExtract", {
      name: "vanellope", mode: "Compressed Reference", concept_type: "generic", save: true,
      ref_image_1: g.node("LoadImage", { image: "/melite-media/runs/hero/vanellope.png", upload: "image" }).out(0),
    });
    const refModFamily = new Set([
      "MiniMaxH3RefModExtract", "MiniMaxH3RefModsLoader",
      "MiniMaxH3RefModApply", "MiniMaxH3RefModAudioExtract",
    ]);
    const fixture = JSON.parse(
      readFileSync(new URL("../../../../tests/walls/fixtures/object_info.boot.json", import.meta.url), "utf8"),
    ) as Record<string, { input?: ObjectInfoInput }>;
    const doc = deriveWiringDoc(Object.fromEntries(
      Object.entries(fixture).filter(([name]) => refModFamily.has(name)),
    ));
    // judge the family subgraph only (the loader's LoadImage helper
    // nodes ride the full fixture's class set on the lane, not this
    // four-class doc — the unknown-input tooth is the Extract wiring)
    const subgraph = Object.fromEntries(
      Object.entries(g.toJSON() as Record<string, { class_type: string }>)
        .filter(([, n]) => refModFamily.has(n.class_type)),
    );
    expect(() => assertWiringAgainst(doc.nodes, doc.inputs, "h3-timeline", subgraph))
      .toThrow(/card 'h3-timeline' wired 'MiniMaxH3RefModExtract\.ref_image_1' .* the node declares no such input .* the card's compose is stale against the engine build/);
  });

  it("audio media rides its own extractor (MiniMaxH3RefModAudioExtract) on the audio VAE", () => {
    // THE PRODUCTION BUILDER SHAPE (B7's arm (c) on the audio lane):
    // primed with the boot fixture's declared defaults.
    const fixture = JSON.parse(
      readFileSync(new URL("../../../../tests/walls/fixtures/object_info.boot.json", import.meta.url), "utf8"),
    ) as Record<string, { input?: ObjectInfoInput }>;
    const g = new GraphBuilder(deriveDefaults(fixture));
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: BAG, ref_mods: ["/melite-media/runs/voice/kid.wav"],
      },
      WINDOW_MODEL, g, "run_refmod_audio",
    );
    const entries = Object.entries(g.toJSON()) as Array<[string, { class_type: string, inputs: Record<string, unknown> }]>;
    const audioExtract = entries.find(([, n]) => n.class_type === "MiniMaxH3RefModAudioExtract");
    const apply = entries.find(([, n]) => n.class_type === "MiniMaxH3RefModApply");
    expect(audioExtract, "the audio extractor composes").toBeDefined();
    expect(audioExtract![1].inputs.name).toBe("kid");
    expect(audioExtract![1].inputs.save).toBe(true);
    // THE DECLARED DEFAULTS, STATED (the 2026-10-17 live finding):
    // budget_policy + concept_type are required bare combos — the
    // fixture declares no default, so the primed builder autofills
    // nothing and the row must carry the pack signature's own values
    // (vendor/ComfyUI-MiniMaxH3Mod/nodes.py:2143) or the wall below
    // refuses at compose.
    expect(audioExtract![1].inputs.budget_policy).toBe("error");
    expect(audioExtract![1].inputs.concept_type).toBe("voice");
    const loadAudio = entries.find(([, n]) => n.class_type === "LoadAudio")!;
    expect(loadAudio![1].inputs.audio).toBe("/melite-media/runs/voice/kid.wav");
    expect(audioExtract![1].inputs.audio).toEqual([loadAudio![0], 0]);
    // the extractor rides the graph's OWN audio VAE — the VAELoader
    // pinned to the family's vae_audio lane (video VAE is the twin)
    const vaeLoaders = entries.filter(([, n]) => n.class_type === "VAELoader");
    const audioVae = vaeLoaders.find(([, n]) => n.inputs.vae_name === "minimax_h3_audio_vae_fp32.safetensors")!;
    expect(audioVae, "the audio VAE loader composes").toBeDefined();
    expect(audioExtract![1].inputs.audio_vae).toEqual([audioVae![0], 0]);
    expect(apply![1].inputs.mods).toEqual([audioExtract![0], 0]);
  });

  it("THE (c)-SHAPE ARM: the primed audio-mod compose walks the boot fixture's declared-required grammar green", () => {
    // The same production builder shape as the arm above, its OWN
    // firing path (each invariant rides its own arm — the split-brain
    // lesson). The red-proof toggle (budget_policy wired out of
    // actions.ts) reds HERE with the wall's own voice; the verbatim
    // capture lives in dev_docs/audits/journey/b7-followups-2026-10-17.md.
    const fixture = JSON.parse(
      readFileSync(new URL("../../../../tests/walls/fixtures/object_info.boot.json", import.meta.url), "utf8"),
    ) as Record<string, { input?: ObjectInfoInput }>;
    const g = new GraphBuilder(deriveDefaults(fixture));
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: BAG, ref_mods: ["/melite-media/runs/voice/kid.wav"],
      },
      WINDOW_MODEL, g, "run_refmod_audio_wall",
    );
    const entries = Object.entries(g.toJSON()) as Array<[string, { class_type: string, inputs: Record<string, unknown> }]>;
    const refModFamily = new Set([
      "MiniMaxH3RefModExtract", "MiniMaxH3RefModsLoader",
      "MiniMaxH3RefModApply", "MiniMaxH3RefModAudioExtract",
    ]);
    const doc = deriveWiringDoc(Object.fromEntries(
      Object.entries(fixture).filter(([name]) => refModFamily.has(name)),
    ));
    const subgraph = Object.fromEntries(
      entries.filter(([, n]) => refModFamily.has(n.class_type)).map(([id, n]) => [id, n]),
    );
    expect(() => assertWiringAgainst(doc.nodes, doc.inputs, "h3-timeline", subgraph)).not.toThrow();
  });

  it("mixed currency chains: stems (loader) then media (creator) through two Applies", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: BAG,
        ref_mods: ["refmods/vanellope_example.safetensors", "/melite-media/runs/hero/sheet.png"],
      },
      WINDOW_MODEL, g, "run_refmod_mixed",
    );
    const entries = Object.entries(g.toJSON()) as Array<[string, { class_type: string, inputs: Record<string, unknown> }]>;
    const loaders = entries.filter(([, n]) => n.class_type === "MiniMaxH3RefModsLoader");
    const applies = entries.filter(([, n]) => n.class_type === "MiniMaxH3RefModApply");
    const extract = entries.find(([, n]) => n.class_type === "MiniMaxH3RefModExtract");
    const guider = entries.find(([, n]) => n.class_type === "BasicGuider");
    expect(loaders.length).toBe(1);
    expect(loaders[0][1].inputs.mod_1).toBe("vanellope_example");
    expect(applies.length).toBe(2);
    // both Applies wire mods from their own source; the SECOND rides
    // the first's conditioning; the guider eats the chain's tail
    expect(applies[0][1].inputs.mods).toEqual([loaders[0][0], 0]);
    expect(applies[1][1].inputs.mods).toEqual([extract![0], 0]);
    expect(applies[1][1].inputs.conditioning).toEqual([applies[0][0], 0]);
    expect(guider![1].inputs.conditioning).toEqual([applies[1][0], 0]);
  });

  it("a non-media, non-safetensors entry refuses loud, naming the entry", () => {
    const g = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: BAG, ref_mods: ["vanellope.xyz"],
      },
      WINDOW_MODEL, g, "run_refmod_bad",
    )).toThrow(/ref_mods entries are ANY media \(image\/video\/audio — the system bakes the pack\) or pre-baked \.safetensors stems under models\/refmods\/ \(saw 'vanellope\.xyz'\)/);
  });

  it("ref_mods data URLs board by their own mime (image, video, audio) — and a foreign mime refuses loud", () => {
    // the chip-commit lane: upload chips commit data URLs and the
    // family reads the MEDIA KIND off the mime, never the file
    // extension (a renamed upload still boards the right lane)
    // each media kind rides its OWN creator lane (image → the
    // image extract, video → the video component split, audio → the
    // audio extractor) — judged on the lane's marker node, the same
    // seats the path-based arms pin
    const mk = (mime: string): string => `data:${mime};base64,QUJD`;
    const LANES = [
      ["image/png", "MiniMaxH3RefModExtract"],
      ["video/webm", "GetVideoComponents"],
      ["audio/ogg", "MiniMaxH3RefModAudioExtract"],
    ] as const;
    for (const [mime, cls] of LANES) {
      const g = new GraphBuilder();
      instantiateAction(
        film,
        {
          variant: "t4_open", length: 124, prompt: "mime push", seed: 42,
          loras: BAG, ref_mods: [mk(mime)],
        },
        WINDOW_MODEL, g, `run_refmod_data_${mime.split("/")[0]}`,
      );
      const lane = Object.values(g.toJSON() as Doc).find((n) => n.class_type === cls);
      expect(lane, `a data: ${mime} chip boards its own media lane (${cls})`).toBeDefined();
    }
    // the foreign mime (text/html) is neither image, video, nor
    // audio — it refuses with the lane's own words, never silently
    // boarding a fourth lane
    const g2 = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "mime push", seed: 42,
        loras: BAG, ref_mods: [mk("text/html")],
      },
      WINDOW_MODEL, g2, "run_refmod_data_bad",
    )).toThrow(/ref_mods entries are ANY media/);
  });

  it("more than the loader's 8 slots refuses loud, naming the cap", () => {
    const g = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: BAG,
        ref_mods: Array.from({ length: 9 }, (_, i) => `mod_${String(i)}.safetensors`),
      },
      WINDOW_MODEL, g, "run_refmod_over",
    )).toThrow(/ref_mods exceeds the loader's 8 slots \(saw 9\)/);
  });

  it("backslash, padded, and query-suffixed paths still arrive as clean stems", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 124, prompt: "a slow push in", seed: 42,
        loras: BAG,
        ref_mods: [
          "nested\\vanellope_example.safetensors",
          "  refmods/padded_example.safetensors  ",
          "refmods/queried_example.safetensors?v=2",
        ],
      },
      WINDOW_MODEL, g, "run_refmod_paths",
    );
    const entries = Object.entries(g.toJSON()) as Array<[string, { class_type: string, inputs: Record<string, unknown> }]>;
    const loader = entries.find(([, n]) => n.class_type === "MiniMaxH3RefModsLoader");
    expect(loader, "the loader composes").toBeDefined();
    expect(loader![1].inputs.mod_1).toBe("vanellope_example");
    expect(loader![1].inputs.mod_2).toBe("padded_example");
    expect(loader![1].inputs.mod_3).toBe("queried_example");
  });

  it("a mod-only film stays open: ref_mods never fires the refs-imply-r2v law", () => {
    // The schema's variant derivation (schema.ts:425): a mod spends
    // no bundle-bus slot, so ref_mods rides OUTSIDE the hasGuide
    // OR-chain — a mod-only doc derives t4_open where a
    // picture-reference doc derives t4r.
    const modOnly = h3schema({ prompt: "a slow push in", ref_mods: ["refmods/vanellope_example.safetensors"] });
    expect(modOnly.variant).toBe("t4_open");
    const picRef = h3schema({ prompt: "a slow push in", ref_images: ["ref1.png"] });
    expect(picRef.variant).toBe("t4r");
  });
});

describe("the per-call mods seat (the operator's compound report, 2026-10-24)", () => {
  const BAG = [{ name: "distill-8.safetensors", strength: 0.6, steps: 8 }];
  const loaderOf = (g: GraphBuilder) => {
    const entries = Object.entries(g.toJSON()) as Array<[string, { class_type: string, inputs: Record<string, unknown> }]>;
    return entries.find(([, n]) => n.class_type === "MiniMaxH3RefModsLoader");
  };

  it("a mods-only call carries its bag: the loader wires even with zero run-level ref_mods (the bag gate)", () => {
    // THE BAG GATE: stanza.refs rides when ANY lane rides — mods
    // included. Pre-fix this stanza lost its whole bag (hasRefs
    // counted only bus lanes), the packs silently died, and the
    // operator saw "the reference seat ignored".
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 90, prompt: "a slow push in", seed: 42, loras: BAG,
        calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { mods: "refmods/call_pack.safetensors" } }],
      },
      WINDOW_MODEL, g, "run_call_mods_only",
    );
    const loader = loaderOf(g);
    expect(loader, "the per-call mod reaches the loader").toBeDefined();
    expect(loader![1].inputs.mod_1).toBe("call_pack");
    expect(loader![1].inputs.mod_2).toBe("(none)");
  });

  it("the merge law (G7 2026-11-08): a stated call lane rides WITH the declared lane — declared entries first; absent inherits", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 90, prompt: "a slow push in", seed: 42, loras: BAG,
        ref_mods: ["refmods/run_level.safetensors"],
        calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { mods: "refmods/call_pack.safetensors" } }],
      },
      WINDOW_MODEL, g, "run_call_mods_merge",
    );
    const loader = loaderOf(g);
    expect(loader, "the loader composes").toBeDefined();
    // MERGE: the declared seat never silently drops — the declared
    // entry rides slot 1, the call's own rides slot 2.
    expect(loader![1].inputs.mod_1).toBe("run_level");
    expect(loader![1].inputs.mod_2).toBe("call_pack");
  });

  it("the canon's replace arm, images lane: a stated call lane rides INSTEAD of the declared lane (film path)", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_chain", prompt: "a courier crosses the city", seed: 42, loras: BAG,
        ref_images: ["declared_one.png"],
        calls: [
          { text: "she steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { images: "call_one.png" } },
          { text: "the crowd closes behind her", start_frame: 90, end_frame: 175 },
        ],
      },
      WINDOW_MODEL, g, "run_call_images_replace",
    );
    const entries = Object.entries(g.toJSON()) as Array<[string, { class_type: string, inputs: Record<string, unknown> }]>;
    const loads = entries.filter(([, n]) => n.class_type === "LoadImage");
    const stems = loads.map(([, n]) => String(n.inputs.image));
    // window 1: the call's lane REPLACES — call_one rides, declared_one does not.
    // window 2: no call lane stated — the declared lane INHERITS.
    // One load each, per-window truth.
    expect(stems.filter((s) => s.includes("call_one"))).toHaveLength(1);
    expect(stems.filter((s) => s.includes("declared_one"))).toHaveLength(1);
  });

  it("the sole-call unpack: a single-call doc's row seats reach the window (the split-brain twin)", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 90, prompt: "a slow push in", seed: 42, loras: BAG,
        calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90, image: "anchor_one.png", refs: { images: "call_one.png", mods: "refmods/call_pack.safetensors" } }],
      },
      WINDOW_MODEL, g, "run_sole_call_unpack",
    );
    const graph = JSON.stringify(g.toJSON());
    // text, anchor, and both refs lanes ride the single window
    expect(graph.includes("anchor_one")).toBe(true);
    expect(graph.includes("call_one")).toBe(true);
    const loader = loaderOf(g);
    expect(loader, "the sole call's mods reach the loader").toBeDefined();
    expect(loader![1].inputs.mod_1).toBe("call_pack");
  });

  it("the bag gate on the FILM path: a multi-call doc's mods-only window carries its bag (the sole-call unpack cannot mask it)", () => {
    // THE GATE'S OWN RED PROOF: narrowing the film loop's gate back
    // to bus-lanes-only (hasRefs) is invisible to single-call docs —
    // the sole-call unpack sets p.refs unconditionally. This wall is
    // the one that goes red when the gate narrows again.
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_chain", prompt: "a courier crosses the city", seed: 42, loras: BAG,
        calls: [
          { text: "she steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { mods: "refmods/call_pack.safetensors" } },
          { text: "the crowd closes behind her", start_frame: 90, end_frame: 175 },
        ],
      },
      WINDOW_MODEL, g, "run_film_gate_mods",
    );
    const loaders = Object.values(g.toJSON()).filter((n) => n.class_type === "MiniMaxH3RefModsLoader");
    expect(loaders).toHaveLength(1);
    expect((loaders[0]!.inputs as Record<string, unknown>).mod_1).toBe("call_pack");
  });

  it("the canon's inherit arm: a call stating no mods lane inherits the declared ref_mods", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 90, prompt: "a slow push in", seed: 42, loras: BAG,
        ref_mods: ["refmods/run_level.safetensors"],
        calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90 }],
      },
      WINDOW_MODEL, g, "run_call_mods_inherit",
    );
    const loader = loaderOf(g);
    expect(loader).toBeDefined();
    expect(loader![1].inputs.mod_1).toBe("run_level");
  });

  it("the cap guards the UNION (G7): 9 stated call mods refuse loud; 8 declared + 1 call mod refuses too — the merged list is what's capped", () => {
    const over = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      {
        variant: "t4_open", length: 90, prompt: "a slow push in", seed: 42, loras: BAG,
        calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { mods: Array.from({ length: 9 }, (_, i) => `call_${String(i)}.safetensors`).join(", ") } }],
      },
      WINDOW_MODEL, over, "run_call_mods_over",
    )).toThrow(/ref_mods exceeds the loader's 8 slots \(saw 9\)/);

    // THE UNION IS WHAT'S CAPPED (the merge law): declared eight +
    // call one = a nine-entry merged list — over the loader's slots,
    // the door refuses LOUD (never a truncated tail composing).
    const union = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      {
        variant: "t4_open", length: 90, prompt: "a slow push in", seed: 42, loras: BAG,
        ref_mods: Array.from({ length: 8 }, (_, i) => `run_${String(i)}.safetensors`),
        calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { mods: "refmods/call_pack.safetensors" } }],
      },
      WINDOW_MODEL, union, "run_call_mods_union_over_cap",
    )).toThrow(/ref_mods exceeds the loader's 8 slots \(saw 9\)/);
  });

  it("per-call ANY MEDIA boards: the bag seat carries media through the creator chain too", () => {
    const g = new GraphBuilder();
    instantiateAction(
      film,
      {
        variant: "t4_open", length: 90, prompt: "a slow push in", seed: 42, loras: BAG,
        calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { mods: "refmods/call_sheet.png" } }],
      },
      WINDOW_MODEL, g, "run_call_mods_media",
    );
    const entries = Object.entries(g.toJSON()) as Array<[string, { class_type: string, inputs: Record<string, unknown> }]>;
    const extract = entries.find(([, n]) => n.class_type === "MiniMaxH3RefModExtract");
    expect(extract, "the per-call bag's media composes the creator").toBeDefined();
    expect(extract![1].inputs.name).toBe("call_sheet");
    expect(entries.find(([, n]) => n.class_type === "MiniMaxH3RefModsLoader")).toBeUndefined();
  });

  it("a non-media per-call entry refuses loud, naming the entry", () => {
    const g = new GraphBuilder();
    expect(() => instantiateAction(
      film,
      {
        variant: "t4_open", length: 90, prompt: "a slow push in", seed: 42, loras: BAG,
        calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { mods: "refmods/call_pack.xyz" } }],
      },
      WINDOW_MODEL, g, "run_call_mods_bad",
    )).toThrow(/ref_mods entries are ANY media \(image\/video\/audio — the system bakes the pack\) or pre-baked \.safetensors stems under models\/refmods\/ \(saw 'refmods\/call_pack\.xyz'\)/);
  });

  it("per-call mods never flip the arm: a mods-only call derives t4_open (no bundle-bus slot spent)", () => {
    // The derivation's own tier law: the schema reads the per-call
    // GUIDE aliases and the DECLARED surface — never the refs bag
    // (the compose owns each window's family). Mods ride the bag's
    // conditioning lane, so they flip nothing here either.
    const doc = h3schema({
      prompt: "a slow push in",
      calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { mods: "refmods/call_pack.safetensors" } }],
    });
    expect(doc.variant).toBe("t4_open");
    const bagImages = h3schema({
      prompt: "a slow push in",
      calls: [{ text: "the courier steps into the lantern glow", start_frame: 0, end_frame: 90, refs: { images: "ref1.png" } }],
    });
    expect(bagImages.variant).toBe("t4_open");
  });
});

// (B6, timeline-calls-burn §CURES-OWED 5 / ui-truth-gap #4's walk
// leg) THE FILM-ONLY GATE'S DOOR: duck_depth_db is read in exactly
// one seat — computeFilmMix's manifest, inside the multi-window film
// tail (actions.ts) — so a single-window doc (t4_open, t4r) stating
// one composed it into NO node. The walk refuses it loud now, the
// t4r gate's sibling clause, judging the SAME contract set the
// studio rail omits (timelineContract.ts, one home). Derived
// families throughout — the arms ride the derivation, never a stated
// variant, so additive fixture growth cannot strand them.
// (Spec-match cures 3+4, timeline audit 2026-10-27 —
// H3_TIMELINE_RESERACH's diagnostic matrix.) THE NEVER-MAX DOOR: the
// spec seats ref_image_size on match ("Setting reference image scale
// to max" IS the aspect-distortion failure the matrix documents —
// the max edge warps the reference's aspect into the output frame).
// The schema union dropped the max literal; a max doc refuses LOUD
// at the schema gate, in the union's own voice. THE STAGE-3 STEP
// WINDOW: the spec's second pass runs 4–6 steps at the 0.30–0.35
// refinement denoise — the schema's steps floor is 4 and both window
// edges compose through the REAL door (the four rides a BasicScheduler
// on the wire), never a hand-wired graph.
describe("the spec's ref_image_size + step-window doors (timeline audit cures 3+4)", () => {
  it("ref_image_size \"max\" refuses loud at the schema gate — never a silent aspect warp", () => {
    expect(() => h3schema({
      prompt: "a slow push in",
      ref_images: ["ref1.png"],
      ref_image_size: "max",
    })).toThrow(/\$\.ref_image_size expected "match" but got "max"/);
  });

  it("a WxH literal refuses at the schema gate, ahead of the engine's own queue validation (F-10 live probe, 2026-10-27: the core node answers value_not_in_list \"'704x1280' not in ['match', 'max']\" — the patch-arm that once rode real runs is a phantom at the current core)", () => {
    expect(() => h3schema({
      prompt: "a slow push in",
      ref_images: ["ref1.png"],
      ref_image_size: "704x1280",
    })).toThrow(/\$\.ref_image_size expected "match" but got "704x1280"/);
    // the estate's own voice, at the gate — never the engine's raw
    // queue-time 400 the phantom arm used to die on
  });

  it("the Stage-3 step window's both edges compose through the real door (4 and 6 ride a BasicScheduler)", () => {
    // The explicit EMPTY bag (J1) is the spec's own Stage-3 shape —
    // pass 2 runs on the UN-DISTILLED base ("Distilled LoRAs at low
    // denoise predict invalid noise fields"); the door's own mock
    // strips the absent-bag default, so the bag is stated, not ridden.
    for (const steps of [4, 6]) {
      const g = new GraphBuilder();
      const walked = h3schema({
        seed: 7, steps, loras: [],
        calls: [{ text: "a text window", start_frame: 0, end_frame: 90 }],
      });
      expect(walked.steps).toBe(steps);
      instantiateAction(film, walked, WINDOW_MODEL, g, `run_stage3_steps_${steps}`);
      const sched = Object.values(g.toJSON() as Doc).find((n) => n.class_type === "BasicScheduler");
      expect(sched, `steps=${steps}: a scheduler composes`).toBeDefined();
      expect(sched!.inputs.steps).toBe(steps);
    }
  });

  it("steps below the spec's window floor refuses loud (3 is not a Stage-3 step count)", () => {
    expect(() => h3schema({ prompt: "x", steps: 3 })).toThrow(/\$\.steps expected number >= 4 but got 3/);
  });
});

describe("the walk's film-only gate (duck_depth_db)", () => {  it("a single-window doc carrying duck_depth_db refuses with the film-only voice (derived t4_open)", () => {
    expect(() => h3schema({
      prompt: "a slow push in",
      duck_depth_db: -20,
      calls: [{ text: "a slow push in", start_frame: 0, end_frame: 90 }],
    })).toThrow(/h3_window\(t4_open\): film-only inject keys: duck_depth_db/);
  });

  it("the same refusal on the guided single-window lane (derived t4r — the t4r gate's set does not cover it)", () => {
    expect(() => h3schema({
      prompt: "a slow push in",
      ref_images: ["ref1.png"],
      duck_depth_db: -20,
    })).toThrow(/h3_window\(t4r\): film-only inject keys: duck_depth_db/);
  });

  it("THE REFUSAL STATES THE CURE: the walk names the suite's gesture, the same words the bench door mirrors", () => {
    // B26 (the benchgen sheet 2026-11-28/29): a spec shortened to one
    // silent window was refused for a key that is inert there, and the
    // voice named the KEY only. The gate stays a refusal — ignoring a
    // stated key would be the silent no-op the gate was built to kill
    // (the burn: "the operator set a duck depth the mix desk never
    // saw") — but a refusal that does not state its gesture costs a
    // round trip per press. The estate's bench door has long mirrored
    // this voice VERBATIM in its own stub
    // (packages/estate/drafts/tests/bench-family-admission.spec.ts);
    // this arm pins the real clause those words claim to mirror, so
    // the mirror can never drift from the walk.
    let message = "";
    try {
      h3schema({
        prompt: "a slow push in",
        duck_depth_db: -20,
        calls: [{ text: "a slow push in", start_frame: 0, end_frame: 90 }],
      });
    } catch (e) {
      message = (e as Error).message;
    }
    assert.match(message, /^h3_window\(t4_open\): film-only inject keys: duck_depth_db — /,
      "the key and its dash survive (the door's shape): " + message);
    assert.ok(message.includes("no audio row rides this doc, so no mix desk is composed to read it"),
      "the voice states the TRUE reason the key is inert (B26: the row, never the family): " + message);
    assert.ok(message.includes("seat the audio row the dial shapes, or null the named key at the patch door"),
      "the voice states both gestures in one sentence — the row is the gesture (a second window without rows reads no duck): " + message);
  });

  it("B26 — a t4_chain film with NO rows and a stated duck REFUSES: the silent no-op the gate was built to kill, live on the chain lane until the row-predicate cure", () => {
    // The old gate judged the family — t4_chain admitted the knob
    // unconditionally, though computeFilmMix has nothing to duck over
    // a row-less film: the operator set a depth the mix desk never saw,
    // the exact burn of ui-truth-gap #4, on the one lane the gate
    // trusted. The knob's reader is the ROW, on every lane.
    expect(() => h3schema({
      loras: [{ name: "distill-8.safetensors", strength: 0.6 }], seed: 7,
      duck_depth_db: -20,
      calls: [
        { text: "first", start_frame: 0, end_frame: 90 },
        { text: "second", start_frame: 90, end_frame: 175 },
      ],
    })).toThrow(/h3_window\(t4_chain\): film-only inject keys: duck_depth_db — no audio row rides this doc/);
  });

  it("B26 — a one-call doc WITH rows and a stated duck ADMITS, and the promotion's mix reads the depth (the old refusal was false since the M-T1 promotion)", () => {
    // A single call plus rows rides the film path (the dispatch appends
    // the silent tail and renders renderH3Film — computeFilmMix reads
    // duck_depth_db there), so the knob FIRES on this shape; the old
    // family predicate refused it as "read only inside the
    // multi-window film boundary", a sentence the promotion had made
    // untrue. The walk admits; the graph carries the depth.
    const walked = h3schema({
      loras: [{ name: "distill-8.safetensors", strength: 0.6 }], seed: 7,
      prompt: "a slow push in",
      duck_depth_db: -20,
      calls: [{ text: "a slow push in", start_frame: 0, end_frame: 90 }],
      // the row reaches across the promoted tail (90 + 51 = 141): the
      // TAIL-STAMP law (F4/F5) — a seatless tail refuses before any mix
      audio_clips: [{ src: "/a/line.flac", start_frame: 0, dur_frames: 141, text: "Run." }],
    });
    expect(walked.duck_depth_db).toBe(-20);
    const g = new GraphBuilder();
    instantiateAction(film, walked, WINDOW_MODEL, g, "run_b26_promoted_duck");
    const mix = Object.values(g.toJSON() as Doc).find((n) => n.class_type === "MeliteFilmAudioMix");
    expect(mix, "the promoted one-call film composes the mix").toBeDefined();
    expect(mix!.inputs.duck_db).toBe(-20);
  });

  it("B26 — a row with a BLANK src is no row (the promotion's own grammar): the duck still refuses, the mix is never composed over nothing", () => {
    expect(() => h3schema({
      prompt: "a slow push in",
      duck_depth_db: -20,
      calls: [{ text: "a slow push in", start_frame: 0, end_frame: 90 }],
      audio_clips: [{ src: "   ", start_frame: 0, dur_frames: 64, text: "Run." }],
    })).toThrow(/h3_window\(t4_open\): film-only inject keys: duck_depth_db — no audio row rides this doc/);
  });

  it("a t4_chain film carries duck_depth_db legally — the mix desk composes the stated depth", () => {
    const g = new GraphBuilder();
    const walked = h3schema({
      loras: [{ name: "distill-8.safetensors", strength: 0.6 }], seed: 7,
      duck_depth_db: -20,
      calls: [
        { text: "first", start_frame: 0, end_frame: 90 },
        { text: "second", start_frame: 90, end_frame: 175 },
      ],
      audio_clips: [{ src: "/a/line.flac", start_frame: 0, dur_frames: 64, text: "Run." }],
    });
    expect(walked.variant).toBe("t4_chain");
    expect(walked.duck_depth_db).toBe(-20);
    instantiateAction(film, walked, WINDOW_MODEL, g, "run_b6_film_duck");
    const mix = Object.values(g.toJSON() as Doc).find((n) => n.class_type === "MeliteFilmAudioMix");
    expect(mix, "the film mix composes on the clips arm").toBeDefined();
    expect(mix!.inputs.duck_db).toBe(-20);
  });
});

// THE LANE-LAW RETIREMENT (2026-11-15 — the operator's gate-11 burn:
// the compose gate refused a lawful Final-Cut doc with four
// unactionable lines, because the t4r render arm wired NO post chain
// and every court in the estate refused the doc instead). The walk no
// longer refuses a finish key on a derived-t4r doc, and the contract
// module no longer exports the dead-key set or its refusal voice.
// These arms pin the retirement BOTH ways: the burn shape ADMITS and
// the chain FIRES, and the deleted machinery stays deleted — a
// reintroduced refusal face reds the contract arm.
describe("THE T4R FINISH DOC — the lane-law retirement (2026-11-15)", () => {
  const STAMPED_GUIDE = {
    image: "anchor.png",
    seed: 4242,
    loras: [],
    second_pass_enabled: true,
    sr_switch: true,
    sharpen_enabled: true,
    interpolate_enabled: true,
    calls: [{ text: "a slow push in", start_frame: 0, end_frame: 90 }],
  };

  it("the four-key burn shape admits through the walk and composes the whole post chain on the t4r arm", () => {
    const walked = h3schema({ ...STAMPED_GUIDE });
    expect(deriveWindowFamily(walked as Record<string, unknown>), "the guide seat derives t4r").toBe("t4r");
    const g = new GraphBuilder();
    instantiateAction(film, walked, WINDOW_MODEL, g, "run_t4r_finish_chain");
    const classes = new Set(Object.values(g.toJSON() as Doc).map((n) => n.class_type));
    for (const c of ["SeedVR2VideoUpscaler", "ImageSharpenKJ", "FrameInterpolate"]) {
      expect(classes.has(c), `${c} fires on the t4r arm — the 2026-11-15 chain hoist is the cure`).toBe(true);
    }
  });

  it("the doc's own gates still own the chain — a bare guided doc composes no post node", () => {
    const walked = h3schema({
      image: "anchor.png",
      seed: 4242,
      loras: [],
      calls: [{ text: "a slow push in", start_frame: 0, end_frame: 90 }],
    });
    const g = new GraphBuilder();
    instantiateAction(film, walked, WINDOW_MODEL, g, "run_t4r_plain");
    const classes = new Set(Object.values(g.toJSON() as Doc).map((n) => n.class_type));
    for (const c of ["SeedVR2VideoUpscaler", "ImageSharpenKJ", "FrameInterpolate"]) {
      expect(classes.has(c), `${c} stays absent with the doc's own gates off`).toBe(false);
    }
  });

  it("the dead-key machinery is deleted, not bypassed — no t4r dead set, no refusal voice, empty law", async () => {
    const contract = await import("../src/timelineContract.ts");
    expect(Object.keys(contract), "the T4_ONLY_KEYS export is gone").not.toContain("T4_ONLY_KEYS");
    expect(Object.keys(contract), "the refusal voice is gone").not.toContain("t4rInjectRefusal");
    expect(contract.FAMILY_LAW.deadKeys, "no lane refuses any key").toEqual({});
  });
});

describe("the walk's route-master gate (F44 — the dead-route burn run-d96317409da9: `upscale_route: latent_2x` alone admitted, armed no node, and the ledger's graph_receipt dropped the key)", () => {
  // THE WALK-GATE FAMILY IDIOM (the film-only gate above): the wall
  // rides the same sequence the run takes — the schema() walk BEFORE
  // the action — never the raw unwalked doc.
  //
  // THE INVARIANT (canon axis 1): a stated `upscale_route:
  // "latent_2x"` composes the MinimaxH3LatentUpscaler3DRefineHandoff
  // ONLY behind its master (`second_pass_enabled: true` — actions.ts
  // upscaleOn is the key's one consumer); the sub-gate stated beside
  // an absent, false, or nulled master fires nothing, so the walk
  // refuses it loud instead of admitting an inert knob (the
  // misconfiguration law: fail loud, never silently serve the base
  // tier while the doc says latent_2x). Since the lane-law retirement
  // (2026-11-15) the gate speaks the SAME voice on every lane —
  // the t4r arm mounts the same handoff.

  it("THE BURN SHAPE: the F44 doc (guided single call + route, no master) refuses with the route-master voice on the derived-t4r lane too", () => {
    // the exact run-d96317409da9 shape: image guide (derived t4r),
    // `upscale_route: latent_2x`, no `second_pass_enabled`.
    expect(() => h3schema({
      image: "ninja_single.png",
      seed: 4242,
      upscale_route: "latent_2x",
      calls: [{ text: "a ninja girl leaps across rooftops at dusk", start_frame: 0, end_frame: 39 }],
    })).toThrow(/h3_window\(t4r\): upscale_route 'latent_2x' fires nothing without its master/);
  });

  it("THE BURN SHAPE, OPEN LANE: the same route-alone doc on t4_open refuses with the route-master voice", () => {
    expect(() => h3schema({
      seed: 4242,
      upscale_route: "latent_2x",
      calls: [{ text: "a ninja girl leaps across rooftops at dusk", start_frame: 0, end_frame: 39 }],
    })).toThrow(
      /h3_window\(t4_open\): upscale_route 'latent_2x' fires nothing without its master — the latent handoff \(MinimaxH3LatentUpscaler3DRefineHandoff\) composes only behind second_pass_enabled=true/,
    );
  });

  it("an explicitly FALSE master refuses with the same voice — off is off, on every lane spelling", () => {
    expect(() => h3schema({
      seed: 42,
      second_pass_enabled: false,
      upscale_route: "latent_2x",
      calls: [{ text: "a text window", start_frame: 0, end_frame: 90 }],
    })).toThrow(/h3_window\(t4_open\): upscale_route 'latent_2x' fires nothing without its master/);
  });

  it("a NULLED master refuses on the open lane (the ONE NULL LAW: null is unstated — the F25 patch shape cannot smuggle the route through)", () => {
    expect(() => h3schema({
      seed: 42,
      second_pass_enabled: null,
      upscale_route: "latent_2x",
      calls: [{ text: "a text window", start_frame: 0, end_frame: 90 }],
    })).toThrow(/upscale_route 'latent_2x' fires nothing without its master/);
  });

  it("a NULLED master on the guided lane refuses with the route-master voice (same gate, every lane)", () => {
    expect(() => h3schema({
      image: "anchor.png",
      seed: 42,
      second_pass_enabled: null,
      upscale_route: "latent_2x",
      calls: [{ text: "a guided window", start_frame: 0, end_frame: 90 }],
    })).toThrow(/h3_window\(t4r\): upscale_route 'latent_2x' fires nothing without its master/);
  });

  it("THE WIRED PAIR ADMITS: master true + route latent_2x composes the handoff (the route stays alive — the over-refusal guard)", () => {
    const g = new GraphBuilder();
    const walked = h3schema({
      seed: 42, loras: [],
      second_pass_enabled: true,
      upscale_route: "latent_2x",
      upscale_model: "minimax_h3_latent_upscaler_3d_bf16.safetensors",
      calls: [{ text: "a text window", start_frame: 0, end_frame: 90 }],
    });
    instantiateAction(film, walked, WINDOW_MODEL, g, "run_f44_wired_pair");
    const handoff = Object.values(g.toJSON() as Doc).find(
      (n) => n.class_type === "MinimaxH3LatentUpscaler3DRefineHandoff",
    );
    expect(handoff, "the armed pair composes the handoff node").toBeDefined();
    expect(handoff!.inputs.model_name).toBe("minimax_h3_latent_upscaler_3d_bf16.safetensors");
    expect(handoff!.inputs.lock_audio).toBe(true);
  });

  it("the route OFF or unstated admits byte-stable — the default law never crosses this gate", () => {
    for (const route of [undefined, "off"] as const) {
      const g = new GraphBuilder();
      const walked = h3schema({
        seed: 42, loras: [],
        ...(route !== undefined ? { upscale_route: route } : {}),
        calls: [{ text: "a text window", start_frame: 0, end_frame: 90 }],
      });
      instantiateAction(film, walked, WINDOW_MODEL, g, `run_f44_off_${String(route)}`);
      const handoff = Object.values(g.toJSON() as Doc).find(
        (n) => n.class_type === "MinimaxH3LatentUpscaler3DRefineHandoff",
      );
      expect(handoff, `route ${String(route)}: the plain pass composes, no handoff`).toBeUndefined();
    }
  });

  it("THE GUIDED WIRED PAIR ADMITS AND FIRES: master + route on a t4r doc composes the handoff (the lane no longer preempts)", () => {
    const g = new GraphBuilder();
    const walked = h3schema({
      image: "anchor.png",
      seed: 42,
      loras: [],
      second_pass_enabled: true,
      upscale_route: "latent_2x",
      calls: [{ text: "a guided window", start_frame: 0, end_frame: 90 }],
    });
    expect(deriveWindowFamily(walked as Record<string, unknown>)).toBe("t4r");
    instantiateAction(film, walked, WINDOW_MODEL, g, "run_f44_guided_pair");
    const handoff = Object.values(g.toJSON() as Doc).find(
      (n) => n.class_type === "MinimaxH3LatentUpscaler3DRefineHandoff",
    );
    expect(handoff, "the guided lane composes the same handoff").toBeDefined();
  });
});

// THE LANE-LAW RETIREMENT reaches the refine quartet (2026-11-15):
// the rider's four seats were the last "lane-dead by derivation"
// family — refused on a derived-t4r doc because the master itself was
// lane-dead. With the chain mounted on every arm, the quartet states
// lawfully on t4r like it does on the open lane; each member alone
// admits (a modifier of an absent pick composes nothing — the same
// law the open lane already had), and the wired pick fires the rider.
describe("the t4r lane honors the refine quartet (lane-law retirement, 2026-11-15)", () => {
  const GUIDED = {
    image: "anchor.png",
    seed: 42,
    loras: [],
    calls: [{ text: "a guided window", start_frame: 0, end_frame: 90 }],
  };
  for (const key of ['refine_lora', 'refine_strength', 'refine_steps', 'refine_denoise'] as const) {
    it(`a guided doc stating ${key} alone admits — no lane dead-letter remains`, () => {
      const walked = h3schema({
        ...GUIDED,
        [key]: key === 'refine_lora' ? 'h3_taomate_3step' : key === 'refine_denoise' ? 0.35 : 1,
      });
      expect(deriveWindowFamily(walked as Record<string, unknown>)).toBe("t4r");
    });
  }

  it("the wired quartet fires the T3 rider on the t4r arm (master + refiner, two schedulers)", () => {
    const g = new GraphBuilder();
    const walked = h3schema({
      ...GUIDED,
      second_pass_enabled: true,
      refine_lora: "h3_taomate_3step",
    });
    instantiateAction(film, walked, WINDOW_MODEL, g, "run_refine_t4r_wired");
    const riders = Object.values(g.toJSON() as Doc).filter(
      (n) => n.class_type === "SamplerCustomAdvanced",
    );
    expect(riders, "the armed pair composes the rider beside the main sampler").toHaveLength(2);
  });
});

describe("the sr floor is the native canvas (GAPS-6/F16 — the 720p rung sat below the film's own height)", () => {
  // THE DERIVED FLOOR (canon axis 4): the bound is read off plan
  // geometry — the 768p tier resolves the film's own shape
  // (1344×768, the F34 plan canvas), and the walk's floor IS that
  // shape's height. No literal 768 anywhere in these arms: a plan
  // move of the canvas moves the floor or reds here first.
  const NATIVE = planTierShape(1344, 768, RESOLUTION_SHORT_EDGE['768p']);
  it("the 768p tier resolves the film's own canvas", () => {
    expect(NATIVE).toEqual({ width: 1344, height: 768 });
  });
  it("a sub-native target refuses naming the derived floor — 720 is a downscale in the upscale seat", () => {
    expect(() => h3schema({ prompt: "x", sr_resolution: 720 }))
      .toThrow(`$.sr_resolution expected number >= ${NATIVE.height} but got 720`);
  });
  it("the floor itself admits, and every previously-served rung stays on the grid (the ladder survives the floor move)", () => {
    for (const rung of [NATIVE.height, 1080, 1440, 1800, 2160]) {
      expect(() => h3schema({ prompt: "x", sr_resolution: rung })).not.toThrow();
    }
  });
  it("the family door's film row floors at the same derived height — one floor, two spellings", () => {
    const row = (film.params as ReadonlyArray<{ name: string; bounds?: [number, number] }>)
      .find((p) => p.name === "sr_resolution");
    expect(row?.bounds?.[0]).toBe(NATIVE.height);
  });
});

  it("the wired quartet admits on the open lane — master + refiner compose the T3 rider (the over-refusal guard)", () => {
    const g = new GraphBuilder();
    const walked = h3schema({
      seed: 42, loras: [],
      second_pass_enabled: true,
      refine_lora: "h3_taomate_3step",
      calls: [{ text: "a text window", start_frame: 0, end_frame: 90 }],
    });
    instantiateAction(film, walked, WINDOW_MODEL, g, "run_refine_t4_open_wired");
    const riders = Object.values(g.toJSON() as Doc).filter(
      (n) => n.class_type === "SamplerCustomAdvanced",
    );
    expect(riders, "the armed pair composes the T3 rider's two schedulers").toHaveLength(2);
  });
