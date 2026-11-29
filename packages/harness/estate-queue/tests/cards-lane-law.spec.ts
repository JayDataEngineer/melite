// cards-lane-law.spec.ts — THE LANE ADMISSION WALLS (2026-10-10,
// the YOU_ARE_A_LIAR fix shapes 1+3+5): the DECL's parameter
// surface + relation words, judged at the bench-write seat over the
// SAME prepared params the next run composes. THE FIRST WALL is the
// operator's exact incident A state — CustomVoice with a
// design_prompt, a persona description riding a lane that never
// takes one (the Design mod's boolean law killed the name) —
// refused at bench-write, named, cured in the message ("drop it or
// switch lane"). Before this seat the state landed silently and died
// at Run (Part III incident A of the report): the form could build
// what the run refused, because nothing anywhere carried the
// model's own words for what it accepts.
//
// THE CLAIM LAW (fix shape 4's first half) rides at the bottom:
// for every family that DECLARES a surface, the card may claim
// nothing the model did not declare — and the model may declare
// nothing the card cannot carry. The words live at
// @melite/contracts/laneRelations; these walls pin the judgment.
import { assertHermeticRode } from "../../../../tests/helpers/hermetic-engine.ts";
import { LifecycleLatch } from "../src/lifecycleLatch.ts";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseSidecar } from "../src/queueSidecar.ts";
import { prepareCardParams } from "../src/cardsCompose.ts";
import { describe, it, expect, afterAll, beforeAll, vi } from "vitest";
import { installLaneStoreOverlay, restoreLaneStoreOverlay } from "../../../../tests/helpers/lane-store-overlay.ts";
import { Context } from "@deepseek-ai/cordis";
import { CardRegistryService, CardArmError, resolveCardOutputsOrThrow } from "../src/cardsRegistry.ts";
import * as composeSeat from "../src/cardsCompose.ts";
import { RUNS_ERROR_CODES } from "../src/runsErrorCodes.ts";
import { theService } from "@melite/comfyui-cordis";
import type { LaneRelations } from "@melite/contracts/laneRelations";
import { RELATION_WORDS } from "@melite/contracts/laneRelations";
import { cellRoute as qwenCellRoute, DECL as qwenDecl } from "@melite/models-qwen3-tts";
import { FlowsSeatService } from "../src/flowsData.ts";
import { ESTATE_STORE_SEATED, STORE_SEATED_SKIP } from "../../../../tests/helpers/estate-store-seat.ts";

let svc: CardRegistryService;
let bootCtx: Context;

// the boot budget is sized for the FULL battery's oversubscription
// (the 10k-test fleet's transform/import load starved a 30s boot;
// idle it settles in a fraction — the budget holds the runner, not
// the hang)
beforeAll(async () => {
  bootCtx = new Context();

  new FlowsSeatService(bootCtx);
  // J12: the registry's dangling sweep reads the queue seat's
  // stateRoots manifest (config-named call data — no env seam); the
  // boot stub pins a temp tree so the sweep never touches real runs.
  (bootCtx as unknown as { queue: unknown }).queue = {
    lifecycleLatch: new LifecycleLatch(),
    stateRoot: mkdtempSync(join(tmpdir(), "cards-boot-")),
    stateRoots: [] as string[],
  };
  svc = new CardRegistryService(bootCtx);
  await svc.prime();

  // THE HERMETIC STORE (the lane-presence cure's seat): the gate's
  // declared arms now judge every lane file, and a compose spec's
  // subject is the card, not this machine's store. The overlay
  // mirrors the runtime store and materializes the declared-home
  // rows the real store lacks; the endpoint config (the compose
  // URL + the mount leg) stays ambient. Presence judgment itself
  // stays owned by cards-lanes.spec's fixture world.
  installLaneStoreOverlay();
}, 90_000);

/** The incident A body, verbatim in shape: the operator's state —
 *  CustomVoice synthesis with a persona description riding a lane
 *  that never takes one (the Design mod's boolean law killed the
 *  name: design_prompt alone on customvoice is the wound now). */
const INCIDENT_A: Record<string, unknown> = {
  model: "qwen3-tts",
  variant: "customvoice",
  text: "The harbour lights at dusk.",
  design_prompt: "a warm, unhurried narrator with gravel in the low end",
};

afterAll(() => {
  restoreLaneStoreOverlay();
});

describe("THE INCIDENT A WALL (CustomVoice + design_prompt — the persona on the wrong lane)", () => {
  it("refuses AT WRITE TIME with the SELECTION voice — design_prompt is the design lane's field, never CustomVoice's (the canon recut); a key the lane never takes is not an authoring half", () => {
    const verdict = svc.admitStageRelations("tts", INCIDENT_A);
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      // named: the off-lane key itself, the lane, the move
      expect(verdict.error).toContain("design_prompt");
      expect(verdict.error).toContain("fires nothing on this lane");
      expect(verdict.error).toContain("qwen3-tts/customvoice");
      // cured: the message names the move (drop it or switch lane)
      expect(verdict.error).toContain("drop it or switch lane");
    }
  });

  it("THE FRICTIONLESS-AUTHORING RULING (operator 2026-11-11): the design lane saves the half — the save accepts a form being filled; the RUN press owns the complete persona", async () => {
    // THE BOOLEAN RECUT (operator 2026-10-22): the pair is dead —
    // the "half" is the persona-less design draft (nothing typed
    // yet), and the save toggle itself is statable mid-form (the
    // boolean is a knob, not a completeness claim).
    const half = { model: "qwen3-tts", variant: "voicedesign", text: "The harbour lights at dusk." } as Record<string, unknown>;
    expect(svc.admitStageRelations("tts", half),
      "personality not yet typed — mid-form, the write admits").toEqual({ ok: true });
    let runRefused: string | null = null;
    try {
      await svc.phase1Card(half, String(half["model"]));
    } catch (e) {
      runRefused = (e as Error).message;
    }
    expect(runRefused, "the run press refuses the persona-less draft, naming it").toMatch(
      /this lane requires 'design_prompt'/);
    // the save toggle rides the complete draft through the same door
    const saving = { ...half, design_prompt: "a warm, unhurried narrator", save_qvoice: true } as Record<string, unknown>;
    expect(svc.admitStageRelations("tts", saving),
      "persona stated + SAVE QVOICE on — the write holds the save intent").toEqual({ ok: true });
    const phase1 = await svc.phase1Card(saving, String(saving["model"]));
    expect(phase1.fam).toBe("qwen3-tts");
  });

  it("THE RUN-POLICY LIFT AT THE RUN SEAT (benchgen's defect sheet B6, 2026-11-28): phase1Card composes a body carrying the run's own execute_ceil_ms — the prepared params shed it for the engine, the caller's body keeps it for the start door", async () => {
    // THE BURN (MELITE-DEFECTS B6): the {model: card-id} door refused
    // execute_ceil_ms as an unknown card param. The admission gate now
    // passes a run-policy key (cards-admission-matrix T6); THIS arm
    // judges the run seat's other half — the key the gate passed must
    // not ride into the engine's compose copy (the merge plane's
    // reserved keys never reach a graph) while the body the start door
    // reads stays whole. Toggle the lift out of phase1Card and the
    // ceiling appears in the prepared params.
    const body = {
      model: "qwen3-tts", variant: "voicedesign", text: "The harbour lights at dusk.",
      design_prompt: "a warm, unhurried narrator", execute_ceil_ms: 2_700_000,
    } as Record<string, unknown>;
    const phase1 = await svc.phase1Card(body, String(body["model"]));
    expect(phase1.fam).toBe("qwen3-tts");
    expect(phase1.params["execute_ceil_ms"], "the compose copy carries the card's params without the ceiling").toBeUndefined();
    expect(phase1.params["text"], "the card's own params ride the copy untouched").toBe("The harbour lights at dusk.");
    expect(body["execute_ceil_ms"], "the start body keeps the ceiling for queueSubmit's reader").toBe(2_700_000);
  });

  it("the CURED state admits — ON THE DESIGN LANE (the signature canon recut, 2026-10-12, re-derived 2026-10-22: design_prompt is the VoiceDesign lane's own input, never CustomVoice's)", () => {
    // the persona rides the lane upstream declares it on:
    // generate_voice_design(text, instruct, language)
    const verdict = svc.admitStageRelations("tts", {
      ...INCIDENT_A,
      variant: "voicedesign",
    });
    expect(verdict).toEqual({ ok: true });
    // ...and on CustomVoice the persona is now the GUI injury itself
    // (Voice Persona & Timbre rendered where upstream takes no such
    // input) — refused in the surface's own voice
    const cvVerdict = svc.admitStageRelations("tts", {
      ...INCIDENT_A,
    });
    expect(cvVerdict.ok).toBe(false);
    if (cvVerdict.ok === false) {
      expect(cvVerdict.error).toContain("field 'design_prompt' fires nothing on this lane");
    }
  });

  it("the same wound on the 1.7B family refuses with the same voice", () => {
    const verdict = svc.admitStageRelations("tts", {
      ...INCIDENT_A,
      model: "qwen3-tts-voicedesign",
    });
    expect(verdict.ok).toBe(false);
  });
});

describe("THE SURFACE WALL (a stated field outside the lane's declaration)", () => {
  it("a persona stated on the base clone lane refuses — the clone declares no persona", () => {
    const verdict = svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "base",
      text: "clone this",
      ref_audio: "/assets/harbour.flac",
      ref_text: "clone this",
      voice: "vivian",
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.error).toContain("'voice'");
      expect(verdict.error).toContain("fires nothing");
    }
  });

  it("a delivery style stated on the 0.6B (no instruction control there) refuses", () => {
    // the small cell is pinned by COORDINATE (the B3 cure: the bare
    // family head now means the 1.7B first cell, which DOES take
    // style_instruction — the refusal arm must target the 0.6B itself)
    const verdict = svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "customvoice",
      quant: "0_6b",
      text: "read this",
      style_instruction: "whispered",
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.error).toContain("style_instruction");
  });

  it("the customvoice lane carries its declared set without refusal", () => {
    const verdict = svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "customvoice",
      text: "read this",
      voice: "vivian",
      temperature: 0.7,
      seed: 7,
    });
    expect(verdict).toEqual({ ok: true });
  });
});

describe("THE CLONE EITHER_OR WALL (one COMPLETE source)", () => {
  const base = {
    model: "qwen3-tts",
    variant: "base",
    text: "clone this",
  } as Record<string, unknown>;

  it("a BLANK clone lane admits — authoring-in-progress is never a write refusal", () => {
    expect(svc.admitStageRelations("tts", { ...base })).toEqual({ ok: true });
  });

  it("THE FRICTIONLESS-AUTHORING RULING (2026-11-11): half the reference pair SAVES at the write door — the run press names both arms", async () => {
    const half = { ...base, ref_audio: "/assets/x.flac" } as Record<string, unknown>;
    expect(svc.admitStageRelations("tts", half),
      "mid-form: the save accepts the half").toEqual({ ok: true });
    let runRefused: string | null = null;
    try {
      await svc.phase1Card(half, String(half["model"]));
    } catch (e) {
      runRefused = (e as Error).message;
    }
    expect(runRefused).toContain("ref_audio");
    expect(runRefused).toContain("ref_text");
    expect(runRefused).toContain("qvoice");
  });

  it("the full pair admits; a stated qvoice alone admits", () => {
    expect(svc.admitStageRelations("tts", {
      ...base, ref_audio: "/assets/x.flac", ref_text: "the transcript",
    })).toEqual({ ok: true });
    expect(svc.admitStageRelations("tts", {
      ...base, qvoice: "/voices/harbour.qvoice",
    })).toEqual({ ok: true });
  });

  it("a ROUTE address CLAIMS the lane it names (the fold's coverage law, extended to the variant)", () => {
    // THE RE-PIN (2026-10-12, the offered-cells wall's first
    // firing): the old arm pinned "a route address alone does not
    // name the clone lane" — written pre-fold, when
    // 'qwen3-tts-base' WAS the family head atom. The fold kept the
    // assertion green for the WRONG reason: the string became
    // base/0_6b's cell route, selection silently landed pool[0]
    // (customvoice), and customvoice's surface ALSO refuses the ref
    // pair — coincidental green while the address's own lane was
    // never composed (the krea-2-raw / z-image-base-int8 class: a
    // tool-stated route composed the WRONG WEIGHTS all-green). The
    // claimed-address law: ONE COMPLETE SOURCE, in precedence —
    // stated variant > route address > pool default.
    const verdict = svc.admitStageRelations("tts", {
      model: "qwen3-tts-base",
      text: "clone this",
      ref_audio: "/assets/x.flac",
      ref_text: "the transcript",
    });
    expect(verdict.ok, "the address names base/0_6b — the clone lane takes the pair").toBe(true);
    // the address's claim keeps its teeth: an off-surface member on
    // the CLAIMED lane still refuses, naming THAT lane (never
    // pool[0]'s)
    const off = svc.admitStageRelations("tts", {
      model: "qwen3-tts-base",
      text: "clone this",
      voice: "Chelsie",
    });
    expect(off.ok).toBe(false);
    if (!off.ok) expect(off.error).toContain("qwen3-tts/base");
    // the stated variant still OUTRANKS the address (one complete
    // source, in precedence)
    expect(svc.admitStageRelations("tts", {
      model: "qwen3-tts-base",
      variant: "base",
      text: "clone this",
      ref_audio: "/assets/x.flac",
      ref_text: "the transcript",
    })).toEqual({ ok: true });
  });

  it("the 1.7B clone lane carries the same law (variant-stated, its own route)", async () => {
    // THE FOLD (2026-10-26): ONE qwen3-tts family — variants
    // customvoice/voicedesign/base, size at the quant cell. The dead
    // qwen3-tts-voicedesign atom survives only as retained routes, so
    // the 1.7B clone lane is qwen3-tts/base (quant 1_7b stated).
    // half the pair on the 1.7B clone lane: the either_or names both arms
    const half = {
      model: "qwen3-tts",
      variant: "base",
      quant: "1_7b",
      text: "clone this",
      ref_text: "the transcript",
    } as Record<string, unknown>;
    expect(svc.admitStageRelations("tts", half).ok,
      "the 1.7B half-pair SAVES at write (the 2026-11-11 ruling)").toBe(true);
    let runRefused: string | null = null;
    try {
      await svc.phase1Card(half, String(half["model"]));
    } catch (e) {
      runRefused = (e as Error).message;
    }
    expect(runRefused, "the run press refuses the 1.7B half-pair on its own lane").toContain("qwen3-tts/base");
    // the full pair composes the 1.7B Base checkpoint
    expect(svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "base",
      quant: "1_7b",
      text: "clone this",
      ref_audio: "/assets/x.flac",
      ref_text: "the transcript",
    })).toEqual({ ok: true });
    // the route ADDRESS claims its lane (the re-pinned law):
    // 'qwen3-tts-voicedesign-base' names base/1_7b — the clone
    // lane, which takes the pair (the old expectation refused via
    // pool[0]'s surface, the coincidental green the offered-cells
    // wall killed)
    expect(svc.admitStageRelations("tts", {
      model: "qwen3-tts-voicedesign-base",
      text: "clone this",
      ref_audio: "/assets/x.flac",
      ref_text: "the transcript",
    }).ok).toBe(true);
  });
});

describe("THE EXPORT CONFLICT WALL (an export performs nothing)", () => {
  it("an export stated with a reference clone refuses", () => {
    // THE BOOLEAN RECUT: the export is the SAVE QVOICE boolean + the
    // persona — stated beside a clone reference on the clone lane,
    // the persona is off-surface, so the door refuses in the
    // surface's own voice (the dead conflict row's "clones no
    // reference" is now this: a field the lane never takes).
    const verdict = svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "base",
      text: "clone this",
      ref_audio: "/assets/x.flac",
      ref_text: "the transcript",
      design_prompt: "a warm narrator",
      save_qvoice: true,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.error).toContain("design_prompt");
      expect(verdict.error).toContain("fires nothing on this lane");
    }
  });

  it("THE LEGACY LANES DECLARE THEIR REQUIRED FIELD (the GAP-7 shape on seven cards — the RUN refuses what compose refused)", async () => {
    // 2026-10-10, the DECL audit's gap 4: image-gen, music, sfx,
    // motion, tagger, upscale-tools and input-prep each refused
    // their core field IMPERATIVELY at compose while the bench
    // admitted the same draft. Every boarded family now declares it,
    // so the bench refuses in the field's voice first — the model-
    // less rows meet it through the intersection, the named models
    // through their own family.
    const cases: Array<[string, string]> = [
      ["image-gen", "prompt"],
      ["music", "prompt"],
      ["sfx", "prompt"],
      ["motion", "prompt"],
      ["tagger", "input_image"],
      ["upscale-tools", "input_image"],
      ["input-prep", "source"],
    ];
    for (const [card, field] of cases) {
      const board = ((svc as unknown as { defsSync?: () => Map<string, { boarded?: readonly string[] }> }).defsSync?.() ?? new Map()).get(card);
      const fams = board?.boarded ?? [];
      expect(fams.length, `${card} boards families`).toBeGreaterThan(0);
      // THE NAMED HALF (the kill): a draft that names its family
      // meets the family's own word — the run's lane now refuses
      // BEFORE compose, in the field's voice.
      // THE INCOMPLETE-DRAFT LAW (2026-10-10): the ${field}-less
      // draft is bench state at the WRITE seat (adding a card must
      // land — the operator types the field next), and the RUN seat
      // refuses it in the declared word.
      for (const fam of fams) {
        const named = svc.admitStageRelations(card, { model: fam });
        expect(named.ok, `${card}/${fam}: a ${field}-less draft is bench state`).toBe(true);
        await expect(
          svc.phase1Card({ model: fam, [field]: "" }, fam),
        ).rejects.toThrow(new RegExp(field));
        const withField = svc.admitStageRelations(card, { model: fam, [field]: "x" } as Record<string, unknown>);
        expect(withField.ok, `${card}/${fam} admits its ${field}`).toBe(true);
      }
    }
    // THE MODEL-LESS STAND-DOWN IS THE DOCUMENTED LEGACY LAW (stated
    // here so the gap is not mistaken for a hole): a family that
    // declares no params SURFACE takes no part in the model-less
    // intersection (the card's own union table authors those fields),
    // so a model-less row on these legacy cards still admits — the
    // lane it will compose is decided by the run's selection, and the
    // named half above is where the refusal lands. The families that
    // DO declare a surface (the tts and edit pair) meet their rows
    // model-lessly, as cards-lane-law pins elsewhere.
  });

  it("the design lane's persona is REQUIRED (the GAP-7 shape one lane over — the RUN refuses what compose refused)", async () => {
    // 2026-10-10, the DECL audit's gap 3: the compose seat refused a
    // design-lane row with NO persona, but the family's together
    // word fired only when a member was STATED — so that state was
    // bench-ADMITTED and run-refused. THE BOOLEAN RECUT (operator
    // 2026-10-22): the pair is dead — the design lane declares the
    // single persona word as required (it exists to export).
    const neither = svc.admitStageRelations("tts", {
      model: "qwen3-tts-voicedesign",
      variant: "voicedesign",
      text: "the sample",
    });
    // THE INCOMPLETE-DRAFT LAW (2026-10-10): the write seat admits
    // the unstated draft — a card under construction is bench
    // state — and the RUN seat refuses it in the declared word.
    expect(neither.ok).toBe(true);
    await expect(
      svc.phase1Card({
        model: "qwen3-tts-voicedesign", variant: "voicedesign", text: "the sample",
      }, "qwen3-tts-voicedesign"),
    ).rejects.toThrow(/this lane requires 'design_prompt'/);
    // the persona stated admits (the cure stands)
    const stated = svc.admitStageRelations("tts", {
      model: "qwen3-tts-voicedesign",
      variant: "voicedesign",
      text: "the sample",
      design_prompt: "a warm narrator",
    });
    expect(stated.ok).toBe(true);
  });

  it("a save stated beside a saved persona refuses (the design lane designs NEW voices — style wound too)", async () => {
    // THE BOOLEAN RECUT: the export contradiction is save intent
    // beside a stated .qvoice — the write HOLDs the contradiction
    // (no DECL row names the boolean), the RUN seat refuses it in
    // the card's own save-branch voice.
    const body = {
      model: "qwen3-tts",
      variant: "voicedesign",
      text: "read this",
      design_prompt: "a warm narrator",
      save_qvoice: true,
      qvoice: "/voices/harbour.qvoice",
    } as Record<string, unknown>;
    expect(svc.admitStageRelations("tts", body).ok,
      "the write holds the contradiction — the run owns it").toBe(true);
    await expect(
      svc.phase1Card(body, "qwen3-tts"),
    ).rejects.toThrow(/fires nothing beside the save/);
    // ...and a delivery style on the design lane refuses at the door
    // (the persona IS the lane's instruct — emotion styling rides
    // the CustomVoice performance, never the design).
    const styled = svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "voicedesign",
      text: "read this",
      design_prompt: "a warm narrator",
      style_instruction: "whispered",
    });
    expect(styled.ok).toBe(false);
    if (!styled.ok) expect(styled.error).toContain("style_instruction");
  });
});

describe("THE TOLERANCE SEAMS (what this door does NOT own)", () => {
  it("a family that declares no surface is judged by NO lane law (the legacy truth)", () => {
    // the LANE seam: a legacy family declares no surface, so no
    // surface/relation law speaks for it...
    const verdict = svc.admitStageRelations("image-gen", {
      model: "anny",
    });
    expect(verdict).toEqual({ ok: true });
  });

  it("but an UNDECLARED key refuses HERE too (2026-10-10, the behavioural audit's BROKEN-B)", () => {
    // ...while the UNDECLARED-KEY gate is universal and now runs on
    // this seat: `frobnicate` used to be ADMITTED at the bench and
    // refused only at the run door, so a write the door accepted
    // produced a run the bench could not. The bench and the run speak
    // ONE voice about a key no card declares.
    const verdict = svc.admitStageRelations("image-gen", {
      model: "anny",
      whatever_knob: "any",
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.error).toContain("whatever_knob");
      expect(verdict.error).toMatch(/unknown param|admission is the declared surface/);
    }
  });

  it("an unknown variant passes THIS door — the run door owns that voice", () => {
    const verdict = svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "not-a-variant",
      text: "x",
    });
    expect(verdict).toEqual({ ok: true });
  });

  // THE EMPTY-SELECTION LAW (2026-10-10, the operator's live bench:
  // 'bench stage "s_0": card_compose phase 1: unknown quant "" for
  // model "z-image" variant "turbo" (known: int8)') — a stated EMPTY
  // variant/quant/model is not a selection, it is a form's unchosen
  // control written as a value. The run door refuses it, so admitting
  // it is the parity law's false admit. The write seat refuses HERE
  // in the run door's own voice. A stated WRONG value still passes
  // (the tolerance above: repairable, the run names it).
  it("a stated EMPTY selection refuses at the write door, in the run door's voice", () => {
    const verdict = svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "",
      text: "x",
    });
    expect(verdict.ok).toBe(false);
    expect((verdict as { error: string }).error).toMatch(/variant/i);
  });

  it("an empty quant on a real variant refuses too (the operator's exact face)", () => {
    const verdict = svc.admitStageRelations("image-gen", {
      model: "z-image",
      variant: "turbo",
      quant: "",
      prompt: "a cat",
    });
    expect(verdict.ok).toBe(false);
    expect((verdict as { error: string }).error).toMatch(/quant/);
  });

  it("an ABSENT selection still passes (authoring tolerance — compose defaults it)", () => {
    expect(svc.admitStageRelations("tts", { model: "qwen3-tts", text: "x" })).toEqual({ ok: true });
  });

  it("a model-less row and an unknown card pass (not this seat's law)", () => {
    expect(svc.admitStageRelations("tts", { text: "x" })).toEqual({ ok: true });
    expect(svc.admitStageRelations("no-such-card", { model: "qwen3-tts" })).toEqual({ ok: true });
  });
});

describe("THE CLAIM LAW (the card claims nothing the model did not declare)", () => {
  /** Every pack field name the family's mods carry (the serialized
   *  mod contracts — schemastery toJSON: the root object node rides
   *  under its own uid key and names its fields in `dict`; the same
   *  read the form plane serves). */
  const modFieldsOf = (card: string, fam: string): Set<string> => {
    const schemas = theService().formSchemas(card, fam);
    const names = new Set<string>();
    for (const env of Object.values(schemas?.mods ?? {})) {
      const e = env as { uid?: number; refs?: Record<string, unknown> };
      const root = e.uid !== undefined
        ? (e.refs?.[String(e.uid)] as { dict?: Record<string, unknown> } | undefined)
        : undefined;
      for (const k of Object.keys(root?.dict ?? {})) names.add(k);
    }
    return names;
  };

  it("every DECLARING family's surface is carried by the card (no dead declaration)", () => {
    const facts = svc.modelFacts();
    const decls = svc.cardDecls();
    let declaringOwners = 0;
    for (const [fam, row] of Object.entries(facts)) {
      if (row.params === undefined) continue; // legacy: declares nothing
      // route rows mirror their owner's declaration (the derived
      // lens); the claim law judges each OWNER once
      const owner = svc.resolveCardFamily(fam, facts);
      if (owner !== fam) continue;
      declaringOwners += 1;
      const decl = decls[row.card];
      expect(decl, `family ${fam} names card ${row.card} — the def must exist`).toBeDefined();
      const carriable = new Set([
        ...decl.schemaNames,
        ...modFieldsOf(row.card, fam),
      ]);
      const declared = new Set<string>([
        ...row.params,
        ...row.variants.flatMap((v) => [...(v.params ?? [])]),
      ]);
      for (const name of declared) {
        expect(
          carriable.has(name),
          `family ${fam} declares '${name}' but card ${row.card} carries no such field`,
        ).toBe(true);
      }
    }
    // THE SELF-CHECK (the laws audit's MEDIUM-5e): with the feature
    // removed this loop iterates zero times and passes. The law is
    // only a law while something declares.
    expect(declaringOwners, "at least one family declares a surface (else this wall is vacuous)").toBeGreaterThan(0);
  });

  it("the tts card claims nothing its declaring families did not declare (the full-claim bind)", () => {
    const facts = svc.modelFacts();
    const decls = svc.cardDecls();
    const ttsDecl = decls["tts"];
    expect(ttsDecl).toBeDefined();
    // THE BOARDING IS ASSERTED, NOT ASSUMED (2026-10-10, the laws
    // audit's MEDIUM-5b): the law below binds the WHOLE schema only
    // while every family the card boards declares. Hardcoding the
    // family set lets a new boarding keep the test green while the
    // comment becomes false — the exact "schema validation"
    // claim the report names. So: derive the family atoms off the
    // board, assert the set, and require each to declare. THE FOLD
    // (2026-10-26): ONE qwen3-tts family — variants
    // customvoice/voicedesign/base, size at the quant cell — so the
    // union binds family ∪ variant ∪ CELL surfaces
    // (style_instruction rides the 1.7B CustomVoice cell alone).
    const boardedAtoms = (ttsDecl as { boarded: readonly string[] }).boarded
      .map((id) => (svc.resolveCardFamily(id, facts) === id ? id : svc.resolveCardFamily(id, facts)))
    expect([...new Set(boardedAtoms)].sort(), "the card's board is the one merged family").toEqual([
      "qwen3-tts",
    ]);
    const union = new Set<string>();
    for (const fam of ["qwen3-tts"]) {
      const row = facts[fam];
      expect(row, `family ${fam} in facts`).toBeDefined();
      expect(row.params, `family ${fam} declares a base surface`).toBeDefined();
      for (const name of [
        ...(row.params ?? []),
        ...row.variants.flatMap((v) => [...(v.params ?? []), ...(v.cells ?? []).flatMap((c) => [...(c.params ?? [])])]),
      ]) union.add(name);
      for (const name of modFieldsOf("tts", fam)) union.add(name);
    }
    for (const name of ttsDecl.schemaNames) {
      expect(
        union.has(name),
        `card tts claims '${name}' but no boarded family declares it`,
      ).toBe(true);
    }
  });

  it("EVERY card claims nothing its declaring families did not declare (the full-claim bind, all cards)", () => {
    // THE AUDIT'S GAP 9b: the reverse bind existed for tts alone —
    // every other card's schemaNames were trusted on faith, so a
    // card claiming a field no boarded family declares stayed green
    // through every wall. Same law, every declaring card: skip only
    // cards whose board carries no surface-declaring family (a
    // model-less card unit has no declaring family to bind). THE FOLD
    // (2026-10-26): the union binds family ∪ variant ∪ CELL surfaces
    // (the size-at-quant cell axis declares params of its own).
    // THE HIDDEN-LEGACY CARVE (the latent law, 2026-11-08): a schema
    // key the card's own face marks hidden:true (the toJSON refs
    // projection — the same read the card's own spec pins) is a
    // legacy validate-then-refuse alias, not an offered knob: exempt
    // from the union bind, and collected into the roster below. The
    // roster is PINNED — a new hidden-but-undeclared key reds here
    // until a deliberate edit reviews it (a hidden key that ADMITS
    // would be a phantom offer; the stated-size wall holds the
    // refusal half for served-but-unsurfaced keys).
    const facts = svc.modelFacts();
    const decls = svc.cardDecls();
    const defs =
      ((svc as unknown as { defsSync?: () => Map<string, { schema?: unknown; schemaCarrier?: unknown }> }).defsSync?.() ??
        new Map());
    const hiddenOf = (card: string): Set<string> => {
      const out = new Set<string>();
      const def = defs.get(card);
      const carrier = (def?.schemaCarrier ?? def?.schema) as unknown as
        | { toJSON?: () => { uid: number; refs: Record<number, { type?: string; dict?: Record<string, number>; meta?: { extra?: { hidden?: boolean } } }> } }
        | undefined;
      const json = carrier?.toJSON?.();
      if (!json) return out;
      // THE ROOT READ (2026-10-27): the carrier's root schema is the
      // one its own `uid` names — `find(object with a dict)` picked the
      // FIRST object in refs order, which for a carrier with nested
      // object rows (h3's keyframes/ref_video_trims rows) is a ROW,
      // not the root: the carve then read the wrong dict and the h3
      // card's hidden last_frame alias stayed unexempted. The widest
      // dict stays as the fallback for a carrier whose uid node is not
      // an object.
      const byUid = json.refs[json.uid];
      const root =
        byUid?.type === "object" && byUid.dict !== undefined
          ? byUid
          : Object.values(json.refs)
              .filter((n) => n.type === "object" && n.dict !== undefined)
              .sort((a, b) => Object.keys(b.dict!).length - Object.keys(a.dict!).length)[0];
      if (!root?.dict) return out;
      for (const [name, refId] of Object.entries(root.dict)) {
        if (json.refs[refId]?.meta?.extra?.hidden === true) out.add(name);
      }
      return out;
    };
    const exempted: string[] = [];
    let judged = 0;
    for (const [card, declRow] of Object.entries(decls)) {
      const boarded: readonly string[] =
        (declRow as { boarded?: readonly string[] }).boarded ?? [];
      const declaring = [
        ...new Set(boarded.map((id) => svc.resolveCardFamily(id, facts))),
      ].filter((fam) => facts[fam]?.params !== undefined);
      if (declaring.length === 0) continue;
      judged += 1;
      const union = new Set<string>();
      for (const fam of declaring) {
        const row = facts[fam]!;
        for (const name of [
          ...(row.params ?? []),
          ...row.variants.flatMap((v) => [...(v.params ?? []), ...(v.cells ?? []).flatMap((c) => [...(c.params ?? [])])]),
          // THE DOCUMENT PLANE (slice 1, the keyframe bus): a family
          // declares its studio-owned rows (calls, audio_clips,
          // keyframes) in the studio block, not the knob params —
          // the claim law reads the DECL's own words, both blocks.
          ...(row.studio?.writes ?? []).map(String),
        ]) union.add(name);
        for (const name of modFieldsOf(card, fam)) union.add(name);
      }
      const hidden = hiddenOf(card);
      for (const name of declRow.schemaNames) {
        if (union.has(name)) continue;
        if (hidden.has(name)) {
          exempted.push(`${card}:${name}`);
          continue;
        }
        expect(
          union.has(name),
          `card ${card} claims '${name}' but no boarded family declares it`,
        ).toBe(true);
      }
    }
    expect(judged, "at least one card binds against declaring families (else this wall is vacuous)").toBeGreaterThan(0);
    // THE EXEMPT ROSTER (deliberate edits touch THIS list): the h3
    // hidden last_frame alias, and the timeline brief's doc-plane
    // authoring inputs (2026-11-20) — draft (the M-T6 draft pin) and
    // speech_language (the M-T2 stamp tag): both hidden on the card
    // face (hidden:true), tool-face served, zod-defaulted — the
    // calls-precedent class, never lane vocabulary the door reads.
    // The size door surfaced the edit deliverable pair (visible_when
    // under the match toggle, ON the lanes' surfaces as run params),
    // so the claim loop above sanctions width/height — no roster, no
    // carve: served, surfaced, claimed.
    expect(exempted.sort()).toEqual([
      "h3-timeline:draft",
      "h3-timeline:last_frame",
      "h3-timeline:speech_language",
    ]);
  });

  it("relation words name only carriable fields (no dead grammar)", () => {
    const facts = svc.modelFacts();
    const decls = svc.cardDecls();
    let declaringOwners = 0;
    const namesIn = (rel: LaneRelations | undefined): string[] => {
      if (rel === undefined) return [];
      const out: string[] = [];
      for (const r of rel.requires ?? []) out.push(r.field, ...r.needs);
      for (const r of rel.conflicts ?? []) out.push(r.a, r.b);
      for (const r of rel.together ?? []) out.push(...r.fields);
      for (const r of rel.either_or ?? []) for (const g of r.groups) out.push(...g);
      // EVERY WORD (the audit's GAP 9: `at_most_one` members and
      // `required` fields were never collected — a dead
      // `required: ["nonsense"]` sailed through this wall while the
      // same typo in `requires` refused. A grammar word the wall
      // cannot see is a word nothing judges. Both words carry
      // {fields} rows, like every other word in the grammar.)
      for (const r of rel.at_most_one ?? []) out.push(...r.fields);
      for (const r of rel.required ?? []) out.push(...r.fields);
      return out;
    };
    for (const [fam, row] of Object.entries(facts)) {
      if (row.params === undefined) continue;
      const owner = svc.resolveCardFamily(fam, facts);
      if (owner !== fam) continue; // route lens mirrors the owner
      declaringOwners += 1;
      const decl = decls[row.card];
      // THE LANE-SURFACE ARM (the laws audit's MEDIUM-6): a relation
      // name must be a field the lane CAN carry — its declared
      // surface (family base ∪ the variant that declares it) or a
      // mod-pack field, which ride by design and are not
      // surface-judged. Merely being carriable is not enough: a
      // relation blessing a name no lane declares is a law that
      // contradicts the surfaces beside it.
      const laneNames = new Set<string>([
        ...(row.params ?? []),
        ...modFieldsOf(row.card, fam),
      ]);
      for (const v of row.variants) for (const n of v.params ?? []) laneNames.add(n);
      const carriable = new Set([...decl.schemaNames, ...modFieldsOf(row.card, fam)]);
      for (const name of [
        ...namesIn(row.relations),
        ...row.variants.flatMap((v) => namesIn(v.relations)),
      ]) {
        expect(
          carriable.has(name),
          `family ${fam} relates on '${name}' but nothing carries it`,
        ).toBe(true);
        // A relation may name a field the family's own surface does
        // NOT carry — that is often its POINT: the design lane's
        // required design_prompt is a VARIANT word, so a state that
        // would die at compose ("fires nothing on this lane")
        // refuses at the DOOR in the field's voice. What it may not
        // name is a field NOTHING carries —
        // so the check is: the name is in some lane surface, or it is
        // a field the CARD carries, or a mod field.
        expect(
          laneNames.has(name) || decl.schemaNames.includes(name) || modFieldsOf(row.card, fam).has(name),
          `family ${fam} relates on '${name}', which no lane surface, card field, or mod pack carries — dead grammar`,
        ).toBe(true);
      }
    }
    expect(declaringOwners, "at least one family declares (else this wall is vacuous)").toBeGreaterThan(0);
  });

  it("the tts surfaces judge the run's own states (spot: the design lane)", () => {
    // THE LANE ADDRESS (the signature canon recut, 2026-10-12): the
    // design lane is the family atom + variant 'voicedesign' — the
    // old arm addressed it by the route id, which selects the HEAD
    // lane and only admitted under the pre-canon base-surface leak.
    // THE BOOLEAN RECUT (operator 2026-10-22): no pair — the persona
    // alone is the export the lane exists for.
    // no persona stated = in progress
    expect(svc.admitStageRelations("tts", {
      model: "qwen3-tts-voicedesign", variant: "voicedesign", text: "read this",
    })).toEqual({ ok: true });
    // the persona stated = the design the lane exists for
    expect(svc.admitStageRelations("tts", {
      model: "qwen3-tts-voicedesign", variant: "voicedesign",
      text: "read this",
      design_prompt: "a warm narrator",
    })).toEqual({ ok: true });
    // THE FRICTIONLESS-AUTHORING RULING (2026-11-11): the save toggle
    // rides the complete draft — SAVED at the write door, the mint
    // names itself at the run press (the parity law's sanctioned
    // divergence, pinned there)
    expect(svc.admitStageRelations("tts", {
      model: "qwen3-tts-voicedesign", variant: "voicedesign",
      text: "read this",
      design_prompt: "a warm narrator",
      save_qvoice: true,
    })).toEqual({ ok: true });
  });
});

describe("THE RUN SEAT RIDES THE SAME DECLARATION (li-o's second voice)", () => {
  it("phase1Card refuses the incident A state the write door would have refused", async () => {
    // The restored-archive path (and any writer that predates the
    // door) reaches phase1Card unjudged: the bench door is exempt
    // for restored rows because the archive must load. The RUN seat
    // is where the declaration teaches — ONE spelling (laneVerdict),
    // so the card needs no hand-written copy of the law.
    // THE LANE VOICE, not the card's hand-written one: the tts card
    // has its own belt that refuses this state too, and an assertion
    // on /voice_name/ alone cannot tell the two apart (the audit's
    // receipt — the run seat's gate was dead and this test stayed
    // green). The DECL's voice names the lane and the law.
    await expect(
      svc.phase1Card(
        { ...INCIDENT_A },
        "qwen3-tts",
      ),
    ).rejects.toThrow(/lane 'qwen3-tts\/customvoice' refuses the state/);
  });

  it("the cured state composes phase 1 (the door and the run agree — on the lane the canon gives the persona)", async () => {
    const phase1 = await svc.phase1Card(
      { ...INCIDENT_A, model: "qwen3-tts", variant: "voicedesign" },
      "qwen3-tts",
    );
    expect(phase1.fam).toBe("qwen3-tts");
  });

  it("a legacy family composes phase 1 untouched (the run gate judges only declared lanes)", async () => {
    const phase1 = await svc.phase1Card(
      { model: "z-image", prompt: "x" },
      "z-image",
    );
    expect(phase1.fam).toBe("z-image");
  });
});

describe("THE OPERATOR'S FACE (the 2026-09-29 outage, pinned 2026-09-29)", () => {
  // The reported surface read "Generate Image: lane 'krea-2/turbo'
  // refuses the state: this lane requires 'prompt' — 'prompt' is not
  // stated — every image lane states WHAT the picture is — write the
  // prompt" AT THE RUN DOOR. The doors themselves were never the bug
  // (the typed prompt died upstream in the studio's silent bench
  // write), but the refusal arriving at the RUN door means the write
  // door's same-voice refusal was never met — because the write never
  // happened. This pins BOTH doors on the exact state the operator
  // saw: the bench-write door refuses the promptless krea-2/turbo
  // draft FIRST, in the field's voice; the run seat refuses the same
  // state with the SAME lane voice; the cured draft composes. If the
  // two doors ever diverge on this face again, this wall is red.
  const PROMPTLESS = { model: "krea-2", variant: "turbo" } as Record<string, unknown>;

  // THE INCOMPLETE-DRAFT LAW (2026-10-10, the operator's second
  // face, which OVERTURNED this arm): "I CAN'T ADD CARDS" — the add
  // door seeds the axes with no content, so a write-door
  // required-word refusal made adding an image IMPOSSIBLE ("THERE
  // SHOULD HAVE BEEN A CONTRACT, SO USERS CAN ADD CARDS"). An
  // unstated required word is the RUN door's voice; the write door
  // judges only states that can never compose. The run seat below
  // still refuses the promptless draft in the field's own voice —
  // the contract is complete, the operator hears it at the press.
  it("the write door ADMITS the promptless draft (a card under construction is bench state)", () => {
    const verdict = svc.admitStageRelations("image-gen", PROMPTLESS);
    expect(verdict, "adding an image card must land: the prompt comes next, in the drill").toEqual({ ok: true });
  });

  it("a STATED-but-wrong state still refuses at the write door (the incomplete-draft law is narrow)", () => {
    const undeclared = svc.admitStageRelations("image-gen", { ...PROMPTLESS, frobnicate: 1 });
    expect(undeclared.ok).toBe(false);
    const outOfEnvelope = svc.admitStageRelations("image-gen", { ...PROMPTLESS, steps: 5000 });
    expect(outOfEnvelope.ok, "a number outside the declared envelope can never compose — it refuses HERE").toBe(false);
  });

  it("the run seat refuses the same state in the DECL's own voice (the law's run door)", async () => {
    // THE FOUR-AGENT LAW AUDIT'S ONE VIOLATION, restored (2026-10-10):
    // the incomplete-draft filter had crept into the SHARED judge, so
    // the run seat stopped hearing the required word and the DECL
    // went decorative — enforcement survived only as the card's
    // imperative belt ('required param prompt missing or empty',
    // image-gen's own copy of the law). The filter is SEAT-SCOPED
    // now: the WRITE door admits the unstated word (the pin above),
    // the RUN seat judges the declaration — li-o's own law, "no card
    // needs a hand-written copy of the law to be safe at Run". The
    // belt stays as backstop for families that declare nothing; the
    // DECL's sentence is the voice the press meets, and it names the
    // field and the cure in one line.
    await expect(
      svc.phase1Card({ ...PROMPTLESS }, "krea-2"),
    ).rejects.toThrow(/this lane requires 'prompt'.*write the prompt/);
  });

  // THE REFUSAL CLASS CODE (2026-10-18, the replayed-refusal bug):
  // the operator opened image-gen and met the error at once — a
  // past refused press had written its refusal onto the row as a
  // terminal failure, and every later open replayed it. The run
  // seat now CODES the incomplete class distinctly, so the client
  // can keep an UNSTATED required word off the run face (bench
  // state under construction — the same class the write door's
  // incomplete-draft law admits) while a stated-wrong verdict
  // still carries as a failure. Pinned on both classes.
  it("the run seat CODES the unstated-required class (never a run face, never a replay)", async () => {
    const thrown = await svc.phase1Card({ ...PROMPTLESS }, "krea-2").then(
      () => null,
      (e: unknown) => e as CardArmError,
    );
    expect(thrown, "the promptless draft must refuse at the press").toBeInstanceOf(CardArmError);
    expect((thrown as CardArmError).code).toBe("card_compose_incomplete");
  });

  it("a stated-wrong verdict keeps the compose code (it carries as a failure)", async () => {
    const thrown = await svc.phase1Card(
      { ...PROMPTLESS, prompt: "x", frobnicate: 1 },
      "krea-2",
    ).then(
      () => null,
      (e: unknown) => e as CardArmError,
    );
    expect(thrown).toBeInstanceOf(CardArmError);
    expect((thrown as CardArmError).code).toBe("card_compose");
    expect((thrown as CardArmError).message).not.toContain("this lane requires");
  });

  it("the cured draft (prompt stated) composes phase 1 — the door and the run agree", async () => {
    const phase1 = await svc.phase1Card(
      { ...PROMPTLESS, prompt: "a red bicycle against a white wall" },
      "krea-2",
    );
    expect(phase1.fam).toBe("krea-2");
  });
});

describe("THE PARITY LAW (the write door and the run must agree, BOTH ways)", () => {
  // The one wall that matters above all: a state the door admits and
  // the run refuses is a broken promise in the one direction the
  // operator meets first (the form looked fine, the run said no); a
  // state the door refuses and the run composes is a locked door on a
  // working lane. Both are the same bug class, so both are pinned
  // from ONE table — the lane judge and the run seat, per state.
  const CASES: Array<{ name: string; params: Record<string, unknown> }> = [
    { name: "incident A (export half a pair)", params: { ...INCIDENT_A } },
    { name: "incident A cured", params: { ...INCIDENT_A, model: "qwen3-tts", variant: "voicedesign" } },
    { name: "0.6B customvoice synthesis", params: { model: "qwen3-tts", variant: "customvoice", text: "x", voice: "vivian", temperature: 0.7 } },
    { name: "0.6B base clone (variant stated)", params: { model: "qwen3-tts", variant: "base", text: "x", ref_audio: "/a.flac", ref_text: "t" } },
    { name: "base ADDRESS without a variant (synth lane, reference fires nothing)", params: { model: "qwen3-tts-base", text: "x", ref_audio: "/a.flac", ref_text: "t" } },
    { name: "1.7B customvoice with instruction", params: { model: "qwen3-tts-voicedesign", variant: "customvoice", text: "x", voice: "vivian", style_instruction: "whispered" } },
    { name: "1.7B base clone (variant stated)", params: { model: "qwen3-tts-voicedesign", variant: "base", text: "x", ref_audio: "/a.flac", ref_text: "t" } },
    { name: "a recipe variant (inherits the family base)", params: { model: "qwen3-tts", variant: "steady-read", text: "x" } },
    { name: "export beside a .qvoice", params: { model: "qwen3-tts", variant: "voicedesign", text: "x", design_prompt: "warm", save_qvoice: true, qvoice: "/v.qvoice" } },
    { name: "a legacy family is untouched", params: { model: "z-image", prompt: "x" } },
  ];

  for (const c of CASES) {
    it(c.name + ": the door's verdict IS the run's verdict", async () => {
      const door = svc.admitStageRelations("tts", c.params);
      let runRefused: string | null = null;
      try {
        await svc.phase1Card(c.params, String(c.params["model"] ?? ""));
      } catch (e) {
        runRefused = (e as Error).message;
      }
      // The run seat judges the DECL first (li-s), so a lane law
      // refusal is IDENTICAL in both places — that is the promise.
      if (!door.ok) {
        expect(runRefused, "the door refused; the run must refuse the same state").not.toBeNull();
        expect(runRefused).toContain(door.error.split(" refuses the state: ")[1] ?? "IMPOSSIBLE");
        return;
      }
      // The door admitted: the run may still refuse for a reason the
      // DECL does not own (a missing reference, a lane file) — but
      // it must NEVER refuse with THIS lane's surface/relation voice.
      if (runRefused !== null) {
        expect(runRefused, "the door admitted a state the run refused on lane grounds").not.toContain("declared surface is");
        expect(runRefused).not.toContain("ride together on this lane");
        expect(runRefused).not.toContain("refuses the state:");
      }
    });
  }

  // The save button and the run button check different things (by
  // design — the operator's 2026-11-11 ruling: "you are submitting a
  // form, not hacking the mainframe"). The save accepts a form being
  // filled: a required word not typed yet, half a pair, half an
  // alternative — all land. The run demands the form complete. This
  // arm pins exactly that class — the authoring-incomplete states —
  // so it can never ride the table above (a door-admitted lane
  // refusal there is red, correctly), and so the class can never
  // silently widen: any OTHER write-admits/run-refuses lane state is
  // the parity bug the table exists to catch.
  it("the save accepts a form being filled; the run demands it complete (an unstated word, a half pair, a half alternative)", async () => {
    // an unstated required word
    const PROMPTLESS = { model: "krea-2", variant: "turbo" } as Record<string, unknown>;
    expect(svc.admitStageRelations("image-gen", PROMPTLESS).ok).toBe(true);
    await expect(
      svc.phase1Card({ ...PROMPTLESS }, "krea-2"),
    ).rejects.toThrow(/this lane requires 'prompt'.*write the prompt/);
    // half a reference pair (the 0.6B clone lane)
    const HALF_PAIR = { model: "qwen3-tts", variant: "base", text: "x", ref_audio: "/a.flac" } as Record<string, unknown>;
    expect(svc.admitStageRelations("tts", HALF_PAIR).ok).toBe(true);
    await expect(
      svc.phase1Card({ ...HALF_PAIR }, "qwen3-tts"),
    ).rejects.toThrow(/completes none of them|ride together on this lane/);
  });
});

// ── THE PARITY LAW, PROVEN END TO END (2026-10-10, the behavioural
// audit's BROKEN-A/B/C — three holes found by writing poison through
// the LIVE lane, not by reading code) ──────────────────────────────
//
// A. AN ADDRESS THE CARD DOES NOT OFFER IS NOT OFFERED. The board
//    IS the offer: `ace-step-bf16` (a live variant route of another
//    family) is refused on the tts card — had the admission folded
//    it onto any family, the stored id would have composed the wrong
//    lane. THE FOLD (2026-10-26): qwen3-tts-voicedesign-base is
//    boarded now (the merged family's own base route), so the wall
//    pins a cross-family route instead — same law, new crime.
describe("an unoffered address is refused (the board IS the offer)", () => {
  it("a variant route the card does not board refuses, naming the offer", () => {
    const verdict = svc.admitStageModel("tts", "ace-step-bf16");
    expect(verdict.ok, "unboarded variant route ace-step-bf16 must refuse").toBe(false);
    if (!verdict.ok) {
      expect(verdict.error).toContain("ace-step-bf16");
      expect(verdict.offered).toContain("qwen3-tts");
      expect(verdict.offered).not.toContain("ace-step-bf16");
    }
  });
  it("an address the card DOES board still admits (the fix is precise)", () => {
    for (const id of ["qwen3-tts", "qwen3-tts-base", "qwen3-tts-voicedesign-design"]) {
      expect(svc.admitStageModel("tts", id).ok, id).toBe(true);
    }
  });
  // THE H3-TIMELINE WRITE REFUSAL (operator 2026-11-09, live: THE
  // WRITE DID NOT LAND — "model 'h3-timeline' is not offered by
  // card 'h3-timeline' (boards: h3; downloaded here: h3)"). THE
  // MENU OFFERED WHAT THE DOOR REFUSED: the card's tool enum offers
  // [...BOARDED, ...VARIANT_ADDRESSES] (tool.ts — the lane compose
  // addresses h3-timeline + h3-singularity), but the board carried
  // only the atom — the offered-set law (2026-09-23, the tts
  // card's own law: "the bench door and the tool enum offer the
  // SAME set") broken on this card. The board carries the offered
  // set — atoms + variant routes — so every address any face offers
  // admits at this door.
  it("the h3-timeline card admits its own offered lane addresses (the menu offered them)", () => {
    for (const id of ["h3", "h3-timeline", "h3-singularity"]) {
      expect(svc.admitStageModel("h3-timeline", id).ok, `h3-timeline admits '${id}'`).toBe(true);
    }
  });
  // THE MINTED-MODEL REGRESSION KILL (2026-10-12, the operator's
  // live refusal): a card that boards nothing is its own ROUTING
  // key (the GUI's Run press names the card id; the compose seam
  // lanes it on modelId==='' — cardsCompose's familyless arm), but
  // this check refused the very id that arm requires — "model
  // 'mask' is not offered by card 'mask' (boards: none)" — every
  // model-less card's Run died at the press. The roster is DERIVED
  // from the live defs (a future model-less card rides unasked).
  it("a model-less card admits its OWN id (the card-unit arm) — the Run press's routing key", async () => {
    const { loadCardDefs } = await import("../../../../packages/engines/comfyui-cordis/src/cardDefs.ts");
    const defs = await loadCardDefs();
    const roster = [...defs.entries()].filter(([, d]) => (d.boarded ?? []).length === 0);
    expect(roster.length > 0, "the census found model-less cards (mask, rig) — a judge over zero rows is a vacuous pass").toBe(true);
    for (const [id] of roster) {
      expect(svc.admitStageModel(id, id).ok, `card-unit alias '${id}' admits`).toBe(true);
    }
  });
  it("any OTHER id on a model-less card still refuses — the alias is the card arm, never a model offer", () => {
    const verdict = svc.admitStageModel("mask", "sam2.1_hiera_large.pt");
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.error).toContain("sam2.1_hiera_large.pt");
      expect(verdict.offered).toEqual([]);
    }
  });
});

describe("THE RUN SEAT COMPOSES THE RESOLVED ADDRESS (BROKEN-C)", () => {
  it("a base variant resolves to the CLONE route, not the family head", () => {
    // the defect: the variant coordinate is CONSUMED at the lift
    // (`model` is an envelope key), so composeOnce was handed the
    // family ATOM and the engine composed the head lane's facts row —
    // a bench-ADMITTED clone state then refused at Run with "fires
    // nothing outside the Base variant". The prepared card now
    // carries the address the engine must compose.
    const base = prepareCardParams(
      svc,
      { variant: "base", text: "clone this", ref_audio: "/a.flac", ref_text: "t" },
      "qwen3-tts",
      "test",
    );
    expect(base.modelId, "the base variant re-points the engine at the clone route").toBe("qwen3-tts-voicedesign-base");
    // THE B3 CURE (2026-11-12 tts dossier): a head-lane pick composes
    // the FIRST declared cell's address — the head id is not a pin
    // (it merely happens to be the 0.6B cell's route; the agent doc
    // promises "ALWAYS the 1.7B cell" and the DECL leads with it).
    const head = prepareCardParams(svc, { variant: "customvoice", text: "speak" }, "qwen3-tts", "test");
    expect(head.modelId).toBe("qwen3-tts-voicedesign");
    // a route ADDRESS with no variant composes ITS OWN cell (the
    // re-pinned direction, 2026-10-12: the old arm pinned pool[0]'s
    // ladder-first cell — 'qwen3-tts-base' composed CUSTOMVOICE/1_7b
    // while the address names base/0_6b, the wrong-weights class the
    // offered-cells wall fired on across the fleet; the pin reads
    // the address off the live DECL, never a frozen literal — a
    // rename reds here, not silently)
    const addressed = prepareCardParams(svc, { text: "speak" }, "qwen3-tts-base", "test");
    expect(addressed.modelId).toBe(qwenCellRoute(qwenDecl, "base", "0_6b"));
  });
});

// ── THE STYLED-SAVE REFUSAL (the bypass audit's HIGH-4, recut) ──
// The 0.6B cell takes NO instruction control (upstream's small
// generate_custom_voice has no instruct input). So a styled save on
// the small cell refuses at the door in the surface's own voice:
// the form never builds what the run refuses — the exact failure
// the whole shape exists to kill.
describe("an export is styled on its performances, not while it is designed", () => {
  it("the 0.6B lane refuses a styled save (no instruction control on the small cell)", () => {
    const verdict = svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "customvoice",
      quant: "0_6b",
      text: "x",
      voice: "vivian",
      save_qvoice: true,
      style_instruction: "whispered",
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.error).toContain("style_instruction");
      expect(verdict.error).toContain("fires nothing on this lane");
    }
  });
  it("a style on its own composes (the conflict is the EXPORT's, not the style's)", () => {
    expect(svc.admitStageRelations("tts", {
      model: "qwen3-tts",
      variant: "customvoice",
      text: "x",
      voice: "vivian",
    }).ok).toBe(true);
  });
});

// ── THE SIDECAR HAS A READ CONTRACT TOO (the bypass audit's HIGH-5) ──
// The sidecar had a WRITER contract and no reader contract: six
// readers JSON.parsed `_flow.json` and `as`-cast it, so a hand-edited
// or truncated doc loaded rows nothing could find by id. This is the
// one parse, and it judges the shape without rebuilding the row (a
// refusal settle carries the old sidecar's own faces forward).
describe("THE SIDECAR'S READ CONTRACT", () => {
  it("a well-formed doc parses and keeps its fields", () => {
    const parsed = parseSidecar({
      status: "queued", pipeline: "flow_card", created_at: 7,
      stages: [{ id: "s", status: "queued" }], skipped_stages: ["x"],
    });
    expect(parsed).not.toBeNull();
    expect(parsed!.pipeline).toBe("flow_card");
    expect(parsed!.stages).toHaveLength(1);
    // verbatim: the settle's own faces ride
    expect((parsed!.request as Record<string, unknown>)["skipped_stages"]).toEqual(["x"]);
  });
  it("a stage without an id refuses (it can never be found by key)", () => {
    expect(parseSidecar({ stages: [{ name: "s" }] })).toBeNull();
    expect(parseSidecar({ stages: [null] })).toBeNull();
    expect(parseSidecar({ stages: [{ id: "" }] })).toBeNull();
    expect(parseSidecar({ stages: "bad" })).toBeNull();
  });
  it("a non-doc refuses (null, an array, a scalar)", () => {
    for (const junk of [null, [], 4, "x", undefined]) {
      expect(parseSidecar(junk), JSON.stringify(junk)).toBeNull();
    }
  });
  it("a doc with NO stages is legal (a run that has not staged yet)", () => {
    expect(parseSidecar({ status: "queued" })).not.toBeNull();
    expect(parseSidecar({ stages: [] })).not.toBeNull();
  });
  it("CONTENT typing: present-but-non-string pipeline/status quarantines (strictness fix 7)", () => {
    expect(parseSidecar({ pipeline: 42 })).toBeNull();
    expect(parseSidecar({ status: 42 })).toBeNull();
    // absent keys stay legal (found-ness is the file-era convention)
    expect(parseSidecar({ stages: [{ id: "s" }] })).not.toBeNull();
  });
  it("a nested request record is what request returns (the check is live, not theater)", () => {
    const parsed = parseSidecar({ request: { card: "x" }, stages: [] });
    expect(parsed!.request).toEqual({ card: "x" });
    expect(parseSidecar({ request: 42 })).toBeNull();
    expect(parseSidecar({ request: "x" })).toBeNull();
  });
});

// ── THE PARITY LAW, EXTENDED BY THE LIVE RE-CHECK (2026-10-10) ────
// The re-check wrote poison through the deployed lane and found the
// three fixes only HALF landed: the bench refused what the run seat
// composed, and one strip made a model-less row skip the key gate.
// Both are closed here, and both are walls now.
describe("THE RE-CHECK'S TWO BYPASSES ARE CLOSED", () => {
  it("the run seat refuses an unoffered address exactly as the bench does", () => {
    // BYPASS 1 (merged truth, 2026-10-26): `ace-step-bf16` — a live
    // variant route no tts board names — refuses at the bench while
    // the board check rides phase1 all the same. The board check now
    // rides phase1.
    const bench = svc.admitStageModel("tts", "ace-step-bf16");
    expect(bench.ok, "run seat must refuse ace-step-bf16 exactly as the bench does").toBe(false);
    const src = readFileSync(new URL("../src/cardsRegistry.ts", import.meta.url), "utf8");
    const phase1 = src.slice(src.indexOf("async phase1Card("));
    // THE METHOD BODY, not a character budget (round-6 audit): the old
    // 2000-char window was a proxy for "phase1Card's body" and a
    // five-line insert above the board check pushed `admitStageModel`
    // out of it — the law still held, the window had drifted. Cut at
    // the next member instead.
    const body = phase1.slice(0, phase1.search(/\n  (?:async |private |public |\/\*\*)/));
    expect(body).toContain("admitStageModel");
  });

  it("a variant's OWN route composes (the board admits the route's family)", () => {
    // BYPASS 2: `{model: qwen3-tts-voicedesign, variant: base}` was
    // admitted at the bench and then refused by the engine's
    // not-boarded gate, in a voice the bench never spoke. A route is
    // resolved by its DECL, not offered as a model key, so the board
    // admits the route's OWNING FAMILY.
    expect(svc.admitStageModel("tts", "qwen3-tts-voicedesign").ok).toBe(true);
    const base = prepareCardParams(svc, { variant: "base", text: "clone" }, "qwen3-tts-voicedesign", "t");
    expect(base.modelId).toBe("qwen3-tts-voicedesign-base");
    const engine = readFileSync(
      new URL("../../../engines/comfyui-cordis/src/service.ts", import.meta.url),
      "utf8",
    );
    expect(engine).toMatch(/boarded\.includes\(owner\)/);
  });

  it("the undeclared-key gate does NOT inherit the model-less tolerance", () => {
    // BYPASS 3: the contract's self-naming strip removes
    // `model: 'anny'` at store, so the row became model-less, the
    // lane path stood down, and `patch {frobnicate}` landed. A key no
    // card declares needs no family to judge.
    const src = readFileSync(new URL("../src/cardsRegistry.ts", import.meta.url), "utf8");
    // the model-less arm has its OWN key-gate seat, before the
    // tolerance returns — that is the whole fix
    const arm = src.slice(src.indexOf('if (typeof mid !== "string" || mid === "") {'), src.indexOf("let prep: PreparedCard;"));
    expect(arm, "the model-less arm judges keys before standing down").toContain("admissionRefusal");
    // THE TOLERANCE IS GONE (the audit's GAP 7): the model-less arm
    // used to bare-return null, so a draft tts row without `text`
    // (required by every family the card boards) was bench-admitted
    // while the form refused it. The arm now returns the DRAFT
    // INTERSECTION verdict — the words every boarded declaring
    // family agrees on — so the pin holds the call, not a blanket
    // tolerance. (The familyless card still stands down: the
    // verdict returns null when nothing declares.) The call carries
    // the SEAT param (the law audit's fix): only the write door's
    // caller passes admitIncomplete=true — every other seat judges
    // the declaration strict.
    // ONE-FACTS-READ threads the door's table through the draft
    // verdict too (round-22 audit Q3b) — the pin holds the call
    // with the facts seat riding last.
    expect(arm).toContain("return this.modellessDraftVerdict(card, params, admitIncomplete, factsArg);");
  });
});

// ── THE LANE LAWS RUN AT EVERY SEAT (the work audit's CRITICAL) ────
// A THIRD half-landed fix, and the exact one phase1's own comment
// warns about: the validate arm judged the OVERLAID params, where
// `model` is an envelope key — so the model-less tolerance stood the
// whole judgment down and the surface/relation laws never ran at
// validate. An export conflict answered ok:true there while the bench
// and the start door both refused it.
describe.skipIf(!ESTATE_STORE_SEATED)("THE LANE LAWS AT THE VALIDATE SEAT (" + STORE_SEATED_SKIP + ")", () => {
  it("the save contradiction refuses THROUGH composeValidateCard (not only at the run press)", async () => {
    // the same state the run press refuses (a save beside a saved
    // persona — the door HOLDS it, the compose seat refuses it),
    // sent to the door that composes
    const refused = await svc.composeValidateCard(
      "tts",
      "qwen3-tts",
      { model: "qwen3-tts", variant: "voicedesign", text: "x", design_prompt: "warm", save_qvoice: true, qvoice: "/v.qvoice" },
      "qwen3-tts",
      { model: "qwen3-tts", variant: "voicedesign", text: "x", design_prompt: "warm", save_qvoice: true, qvoice: "/v.qvoice" },
    );
    expect(refused).not.toBeNull();
    expect(refused?.message).toMatch(/fires nothing beside the save/);
  });

  it("a lawful state answers null through the same door (the happy path stays walled)", async () => {
    expect(
      await svc.composeValidateCard(
        "tts",
        "qwen3-tts",
        { model: "qwen3-tts", text: "speak" },
        "qwen3-tts",
        { model: "qwen3-tts", text: "speak" },
      ),
    ).toBeNull();
  });

  it("a missing facts file degrades through the whole arm — one table, no raw escape (round-22 audit Q3b)", async () => {
    // ONE-FACTS-READ: the door degrades its one read to {} by
    // policy and threads it here — the internal prepare, the
    // admission gates and the lane verdict all judge the SAME
    // degraded table. Before the thread, the internal prepare
    // re-read strict and the missing file escaped raw past the
    // door (a 500 where the door's own first prepare had already
    // answered degraded). The wall pins the one-table property
    // directly: the seat's answer EQUALS the door-side degraded
    // prepare's refusal, word for word — two judges, one table,
    // one voice, never a second strict read beside the degraded
    // first.
    const body = { model: "qwen3-tts", text: "speak" };
    let doorVoice = "";
    try {
      prepareCardParams(svc, { ...body }, "qwen3-tts", "1", {});
    } catch (e) {
      doorVoice = (e as Error).message;
    }
    expect(doorVoice).toMatch(/outside the cordis plane/);
    const strict = svc.modelFacts.bind(svc);
    (svc as unknown as { modelFacts: unknown }).modelFacts = (): Record<string, unknown> => {
      throw new Error("ENOENT: no such file or directory, open 'model-facts.json'");
    };
    try {
      const refused = await svc.composeValidateCard(
        "tts",
        "qwen3-tts",
        { ...body },
        "qwen3-tts",
        { ...body },
        {},
      );
      expect(refused?.message).toBe(doorVoice);
    } finally {
      (svc as unknown as { modelFacts: unknown }).modelFacts = strict;
    }
  });

  it("an UNSTATED required word refuses at the validate seat too — the DECL is not decorative here (the law audit's F3)", async () => {
    // The incomplete-draft filter is seat-scoped: it admits at the
    // WRITE door only. Validate composes — it judges the declaration
    // strict, in the lane's own sentence, exactly like the run seat.
    const refused = await svc.composeValidateCard(
      "image-gen",
      "krea-2",
      { model: "krea-2", variant: "turbo" },
      "krea-2",
      { model: "krea-2", variant: "turbo" },
    );
    expect(refused).not.toBeNull();
    // ONE CODE SET, BOTH SEATS (wire-chain F1, 2026-10-20): the
    // validate seat once answered its own `lane_refusal` spelling —
    // a code RUNS_ERROR_CODES never tabled, so the runs validate
    // door's unmapped-code guard LOUD-threw and crashed on the very
    // refusal it existed to answer. The verdict now rides the same
    // incomplete-distinct code the run seat throws; the door maps
    // it to runs/card-compose-incomplete and the client heals.
    expect(refused?.code).toBe("card_compose_incomplete");
    expect(refused?.message).toMatch(/this lane requires 'prompt'/);
  });

  it("the table walks the union — the validate seat's answer codes are RUNS_ERROR_CODES keys (wire-chain F1's wall)", async () => {
    // The compile-time wall: the seat's return type IS the table's
    // key union (cardsRegistry's signature), so an untabled code
    // fails typecheck at the producer. This arm pins that the
    // runtime answers stay inside the table — the wall cannot be
    // unwired without failing here first.
    const refused = await svc.composeValidateCard(
      "image-gen",
      "krea-2",
      { model: "krea-2", variant: "turbo" },
      "krea-2",
      { model: "krea-2", variant: "turbo" },
    );
    const tabled: readonly string[] = Object.keys(RUNS_ERROR_CODES);
    expect(tabled).toContain(refused?.code as string);
    expect(tabled).not.toContain("lane_refusal");
  });

  it("the seat judges the BODY, never the overlay (the rule in source)", () => {
    const src = readFileSync(new URL("../src/cardsRegistry.ts", import.meta.url), "utf8");
    // the arm's lane call takes the raw body, exactly as phase1's
    // does — the DETAILED verdict since F1 (the incomplete class
    // codes distinctly here too)
    // ONE-FACTS-READ (round-22 audit Q3b): the lane call
    // threads the door's one facts read last — the BODY rule is
    // unchanged (rawBody ?? params still rides, never the overlay).
    expect(src).toContain("this.laneVerdictDetailed(card, rawBody ?? params, false, factsArg)");
    expect(src).toContain("this.laneVerdictDetailed(prep.card, body)");
  });
});

// ── THE `required` WORD, USED (2026-10-10, the design audit's Q2) ──
// The vocabulary could not say "this lane needs words", so the tts
// card carried the law in imperative code the bench never saw. It is
// a declaration now — and the first DECL to use a word that did not
// exist before this commit.
describe("THE REQUIRED WORD ON A REAL LANE", () => {
  it("a tts state with no text is bench state; the RUN seat refuses it, naming the field", async () => {
    // THE INCOMPLETE-DRAFT LAW (2026-10-10): an unstated required
    // word is the run door's voice; the write door judges only
    // states that can never compose.
    const verdict = svc.admitStageRelations("tts", { model: "qwen3-tts", text: "" });
    expect(verdict.ok).toBe(true);
    await expect(
      svc.phase1Card({ model: "qwen3-tts", text: "" }, "qwen3-tts"),
    ).rejects.toThrow(/text/);
  });

  it("a tts state WITH text is unaffected (the word judges only what it names)", () => {
    expect(svc.admitStageRelations("tts", { model: "qwen3-tts", text: "hello" }).ok).toBe(true);
  });

  it("the MODEL-LESS draft row meets the same word AT THE RUN SEAT (the audit's GAP 7: the form, the run, and now the bench in one voice)", async () => {
    // no model at all — the draft intersection judges the words
    // every boarded declaring family states; `required: text` is
    // one on both tts families, so the draft refuses exactly the
    // state the form refuses.
    // THE INCOMPLETE-DRAFT LAW (2026-10-10): the model-less row with
    // no text is bench state too — the words ride the run door, which
    // composes the card's own default family and refuses the same
    // state the form refuses.
    const no = svc.admitStageRelations("tts", { text: "" });
    expect(no.ok).toBe(true);
    await expect(
      svc.phase1Card({ text: "" }, "qwen3-tts"),
    ).rejects.toThrow(/text/);
    const yes = svc.admitStageRelations("tts", { text: "hello" });
    expect(yes.ok).toBe(true);
    // a family whose families agree on nothing extra stays tolerant:
    // an unknown key on a model-less row still hits the key gate's
    // voice, not a family word
    const famless = svc.admitStageRelations("mask-studio", {});
    expect(famless.ok).toBe(true);
  });

  it("the intersection AGREES BY MEMBERS, not by prose — differing CURE text does not empty a word (the audit, 2026-09-28)", () => {
    // The row key deliberately drops `cure` (a family may word its
    // cure differently and the words must still agree), and that
    // exclusion was UNPINNED: the audit removed `delete row["cure"]`
    // and 69/69 stayed green, because the only cure-divergent row in
    // the estate is unreachable behind the undeclared-key gate. So
    // the law is driven over the KEY ITSELF, on the real function,
    // with the one input that distinguishes it: two families
    // stating the same word with different cure prose.
    //
    // The law: the key is the row MINUS cure (with arrays sorted),
    // so differing prose cannot empty a word two families declared.
    const src = readFileSync(
      new URL("../src/cardsRegistry.ts", import.meta.url),
      "utf8",
    );
    // the exclusion is IN the source (the row key is private, so the
    // honest pin is: it is there, it deletes the cure, and it is the
    // ONLY thing it deletes)
    const keyBody = src.match(/const rowKey = \(r: unknown\): string => \{([\s\S]*?)\n {4}\};/);
    expect(keyBody, "the row key exists where this arm reads it").not.toBeNull();
    const body = keyBody![1] as string;
    const deletes = [...body.matchAll(/delete row\["([^"]+)"\]/g)].map((m) => m[1]!);
    expect(deletes, `the row key excludes exactly the cure prose (saw ${JSON.stringify(deletes)})`)
      .toEqual(["cure"]);
    // and the members are what bind: the row's own verbatim JSON is
    // NEVER the key (that is the bug the exclusion fixed — a
    // verbatim key empties the intersection the moment two families
    // word their cures differently). The only stringify of the raw
    // value left is the non-object branch, which has no members.
    const rawKey = body.replace(/if \(r === null \|\| typeof r !== "object"\) return JSON\.stringify\(r\);/, "");
    expect(rawKey, "the row key is never the row's verbatim JSON").not.toMatch(/JSON\.stringify\(r\)/);
    // the sort is there too (a family's array order is not a
    // disagreement)
    expect(body).toMatch(/\.sort\(\)/);
  });

  it("the sibling disagreement is DEAD — the word is gone, and the named lane refuses what the unnamed draft holds (image-edit, size door 2026-11-12)", async () => {
    // The old pin judged the `together: [width, height]` intersection:
    // NEITHER lane owns a stated size as a param anymore, so there is
    // no together row to intersect — the relation is retired from both
    // DECLs. What remains is the seat boundary: the write seat
    // judges NAMED lanes, and a model-less draft names none (its
    // legacy size rides the stored row under the migration law —
    // old drafts keep loading); naming the lane refuses
    // field-named, at the write seat AND at the run seat, with the
    // flip in the voice (the deliverable-size law — the surface
    // sanctions the axis, the size law refuses the VALUE with the
    // fix).
    const base = { prompt: "make it warmer", image1: "x.png" };
    const row = svc.admitStageRelations("image-edit", { ...base, width: 1024 });
    expect(row.ok).toBe(true);
    const fam = svc.admitStageRelations("image-edit", { ...base, model: "qwen-img-edit-21", width: 1024 });
    expect(fam.ok).toBe(false);
    if (!fam.ok) expect(fam.error).toContain("flip match_input_resolution to false");
    // the downstream pin that keeps the model-less admit honest: the
    // same state refuses at the RUN seat the moment the lane is
    // named — and the run seat voices the FIX (the deliverable-size
    // law's flip: the toggle owns the render's size), not the
    // surface echo.
    await expect(
      svc.phase1Card({ ...base, width: 1024 }, "qwen-img-edit-21"),
    ).rejects.toThrow("flip match_input_resolution to false");
  });

  it("the edit compose law is a DECL now — prompt-less and anchor-less drafts refuse at the RUN seat (the GAP-7 shape, killed)", async () => {
    // 2026-10-10, the DECL audit's row 2: compose has refused a
    // prompt-less or anchor-less edit imperatively since the merge,
    // while the bench admitted the same drafts — a state the form
    // could build and the run refused. Both edit families now state
    // the rows verbatim (member-wise agreement), so the MODEL-LESS
    // draft meets them through the intersection, and a NAMED model
    // meets its own family's words — the same voice compose speaks,
    // before the run.
    // THE INCOMPLETE-DRAFT LAW (2026-10-10): both drafts are bench
    // state; the RUN seat refuses each in the declared word — the
    // same voice compose has always spoken, at the press.
    // the family comes from the card's OWN boarding (a hardcoded id
    // rots the moment the edit families are re-slotted — the run
    // seat answered 'no facts row' for a retired id)
    const editFam = ((svc as unknown as { defsSync?: () => Map<string, { boarded?: readonly string[] }> }).defsSync?.() ?? new Map())
      .get("image-edit")?.boarded?.[0] ?? "";
    expect(editFam, "image-edit boards a family").not.toBe("");
    const bare = svc.admitStageRelations("image-edit", {});
    expect(bare.ok).toBe(true);
    await expect(svc.phase1Card({}, editFam)).rejects.toThrow(/prompt/);
    const anchorless = svc.admitStageRelations("image-edit", { prompt: "make it warmer" });
    expect(anchorless.ok).toBe(true);
    await expect(
      svc.phase1Card({ prompt: "make it warmer" }, editFam),
    ).rejects.toThrow(/input_images|image1|anchor/i);
    // the legacy vocabulary is a legal anchor (the merge's own law)
    const legacy = svc.admitStageRelations("image-edit", { prompt: "make it warmer", image1: "x.png" });
    expect(legacy.ok).toBe(true);
    // the named model meets its own family's words — at the run
    const fam = svc.admitStageRelations("image-edit", { model: editFam, prompt: "warm" });
    expect(fam.ok).toBe(true);
    await expect(
      svc.phase1Card({ model: editFam, prompt: "warm" }, editFam),
    ).rejects.toThrow(/input_images|image1|anchor/i);
  });

  it("tts siblings AGREE on the persona/style split — the model-less draft holds both, every named lane refuses its off-lane half (the DECL audit's row 5, recut)", () => {
    // THE BOOLEAN RECUT (operator 2026-10-22): the family-level
    // conflict row is dead — the split lives in the lane surfaces.
    // No lane selected: nothing to contradict, so the model-less
    // draft holds BOTH halves (mid-form, the lane is picked next).
    const held = svc.admitStageRelations("tts", {
      design_prompt: "a warm narrator",
      style_instruction: "speak warmly",
      text: "hello",
    });
    expect(held.ok).toBe(true);
    // ...but the persona alone stays legal ON THE DESIGN LANE, the
    // only surface the signature canon gives it (a bare family atom
    // selects the head/customvoice lane, where it refuses).
    const exportOnly = svc.admitStageRelations("tts", {
      model: "qwen3-tts-voicedesign",
      variant: "voicedesign",
      design_prompt: "a warm narrator",
      text: "hello",
    });
    expect(exportOnly.ok).toBe(true);
    // and each named lane refuses its off-lane half in its own voice
    const designStyled = svc.admitStageRelations("tts", {
      model: "qwen3-tts-voicedesign",
      variant: "voicedesign",
      design_prompt: "a warm narrator",
      style_instruction: "speak warmly",
      text: "hello",
    });
    expect(designStyled.ok).toBe(false);
    if (!designStyled.ok) expect(designStyled.error).toContain("style_instruction");
  });

  it("the boot gate READS the vocabulary (a hand list is how a legal declaration used to refuse)", () => {
    // The first cut of the new words booted REFUSED: the drift gate
    // enumerated the vocabulary separately and did not know `required`.
    // The second cut listed all six — and was still a SECOND list, so
    // a seventh word would land in the grammar and bind in no gate.
    // The gate now READS the declared wrapper's own dict, and the
    // seats that enumerate the words derive one key list. This pin
    // holds the derivation (the old one held the list's existence).
    const src = readFileSync(
      new URL("../../../engines/comfyui-cordis/src/models/service.ts", import.meta.url),
      "utf8",
    );
    const gate = src.slice(src.indexOf("function relationRowSchemas"));
    expect(gate, "the gate reads the grammar's own dict").toContain(".dict");
    expect(gate, "the gate takes each word's ROW schema (the array's element)").toContain(".inner");
    expect(gate, "and no longer retypes the words").not.toMatch(/requires:\s*Param/);
    // the derived list covers every word the floor declares, and the
    // floor's list is the only enumeration left
    expect(Object.keys(RELATION_WORDS).sort()).toEqual(
      ["at_most_one", "conflicts", "either_or", "required", "requires", "together"],
    );
    const registry = readFileSync(
      new URL("../src/cardsRegistry.ts", import.meta.url),
      "utf8",
    );
    expect(registry, "the model-less intersection derives its words too").toContain("RELATION_WORDS");
    expect(registry, "and no longer names them").not.toMatch(/"requires",\s*"conflicts"/);
  });
});

describe("THE STATED-SIZE WALL (the size door, 2026-11-12 — a stated pair SIZES THE RENDER on the 2.1 lane)", () => {
  // The range rule died with the law it guarded, and the latent law
  // died with the never-lie guard: under the ground-truth cure a
  // stated pair sizes the render itself (the 2.1 lane derives the
  // encoder budget from w·h and samples an exact w×h latent; the
  // legacy lanes keep their post-decode tails). The lanes surface
  // the pair, so the surface sanctions it — and the SHARED size law
  // judges the VALUES: match ON + stated refuses with the flip in
  // the voice, and the lawful pair admits at the write seat. The
  // old probe values below are kept (same numbers) with the law's
  // new voice: a regression to range or latent language reds.
  it("match ON (the default — unstated toggle included) + a stated pair refuses AT WRITE TIME, with the flip in the voice", () => {
    const verdict = svc.admitStageRelations("image-edit", {
      model: "qwen-img-edit-21",
      prompt: "make it night",
      image1: "x.png",
      width: 1328,
      height: 1328,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.error).toContain("'width'");
      expect(verdict.error).toContain("flip match_input_resolution to false");
    }
  });

  it("an explicit match ON + a stated axis refuses the same way (the old floor probe: -50 names the flip, not the floor)", () => {
    const verdict = svc.admitStageRelations("image-edit", {
      model: "qwen-img-edit-21",
      prompt: "make it night",
      image1: "x.png",
      match_input_resolution: true,
      width: -50,
      height: 1024,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.error).toContain("'width'");
      expect(verdict.error).toContain("flip match_input_resolution to false");
      expect(verdict.error).not.toContain("fires nothing on this lane");
    }
  });

  it("the lawful resize ADMITS at write time (match OFF + both axes — the operator's order)", () => {
    for (const params of [
      { model: "qwen-img-edit-21", prompt: "make it night", image1: "x.png", match_input_resolution: false, width: 832, height: 1216 },
      { model: "fibo2-edit", prompt: "make it night", image1: "x.png", match_input_resolution: false, width: 1024, height: 1024 },
    ]) {
      expect(svc.admitStageRelations("image-edit", params)).toEqual({ ok: true });
    }
  });

  it("flip-then-type admits (match OFF with neither axis — the card stays runnable while the numbers are empty)", () => {
    expect(
      svc.admitStageRelations("image-edit", {
        model: "qwen-img-edit-21",
        prompt: "make it night",
        image1: "x.png",
        match_input_resolution: false,
      }),
    ).toEqual({ ok: true });
  });

  it("a lone axis under OFF ADMITS at the write seat and REFUSES at the run seat (the frictionless-authoring extension, 2026-11-15)", async () => {
    // THE WRITE-SEAT CURE (the operator's image-edit burn: width 2024
    // typed, height still empty, and the bench refused the keystroke —
    // so NEITHER axis landed and the shown card was never the judged
    // one). A form is written one key at a time: the write seat admits
    // the half, the STRICT run seat still refuses it (a half pair never
    // composes).
    const half = {
      model: "qwen-img-edit-21",
      prompt: "make it night",
      image1: "x.png",
      match_input_resolution: false,
      width: 1328,
    }
    expect(svc.admitStageRelations("image-edit", half)).toEqual({ ok: true })
    await expect(
      svc.phase1Card(half, "qwen-img-edit-21"),
    ).rejects.toThrow(/state both width and height/)
  });

  it("the SEQUENTIAL journey: the operator's exact keystroke order lands (flip, width, height) and the whole pair composes (W4)", async () => {
    // THE JOURNEY WALL (the image-edit burn, 2026-11-15): the report's
    // W4 — the DRILL writes ONE key per door write, the door judges
    // the MERGED stored row. Replayed at the real registry seat, in
    // the operator's order, so the deadlock can never come back green:
    // typed-but-not-yet-paired is a WRITE-SEAT state now, and only
    // the strict run seat still demands the whole pair.
    const stored: Record<string, unknown> = {
      model: "qwen-img-edit-21",
      prompt: "four direction view",
      image1: "x.png",
      match_input_resolution: true,
    }
    // 0) a width typed while match is still ON: still a REAL mistake —
    //    refused at the write seat with the flip voice.
    const onStated = svc.admitStageRelations("image-edit", { ...stored, width: 2024 })
    expect(onStated.ok).toBe(false)
    if (!onStated.ok) expect(onStated.error).toContain("flip match_input_resolution to false")
    // 1) the flip lands (OFF with neither axis is the lawful identity)
    expect(svc.admitStageRelations("image-edit", { ...stored, match_input_resolution: false })).toEqual({ ok: true })
    stored.match_input_resolution = false
    // 2) WIDTH ALONE LANDS — the cure's whole point (no half deadlock)
    expect(svc.admitStageRelations("image-edit", { ...stored, width: 2024 })).toEqual({ ok: true })
    stored.width = 2024
    // 3) HEIGHT ALONE LANDS too; the merged row now holds the pair
    expect(svc.admitStageRelations("image-edit", { ...stored, height: 1024 })).toEqual({ ok: true })
    stored.height = 1024
    // 4) the whole pair passes the strict RUN seat (a half never would)
    await expect(svc.phase1Card(stored, "qwen-img-edit-21")).resolves.toBeTruthy()
  })

  it("match OFF demands integers >= 16 (the old ceiling probe 4096 passes whole — the input-prep laws own the domain)", () => {
    const fractional = svc.admitStageRelations("image-edit", {
      model: "qwen-img-edit-21",
      prompt: "make it night",
      image1: "x.png",
      match_input_resolution: false,
      width: 1024.5,
      height: 768,
    });
    expect(fractional.ok).toBe(false);
    if (!fractional.ok) expect(fractional.error).toContain("must be integers");
    const tiny = svc.admitStageRelations("image-edit", {
      model: "qwen-img-edit-21",
      prompt: "make it night",
      image1: "x.png",
      match_input_resolution: false,
      width: -50,
      height: 1024,
    });
    expect(tiny.ok).toBe(false);
    if (!tiny.ok) expect(tiny.error).toContain("at least 16px");
    expect(
      svc.admitStageRelations("image-edit", {
        model: "qwen-img-edit-21",
        prompt: "make it night",
        image1: "x.png",
        match_input_resolution: false,
        width: 4096,
        height: 4096,
      }),
    ).toEqual({ ok: true });
  });

  it("a legacy draft on the removed edit lane refuses LOUD at the run door (the removal posture, operator 2026-11-09)", () => {
    // THE REMOVAL (the family package is deleted — "too old"): the
    // write seat's selection-tolerance still admits the address (an
    // old draft keeps its words; ok:true), and the RUN door voices
    // the refusal loud in the unknown-model voice — nothing serves
    // the id: no catalog row, no family route. The dead lane never
    // silently re-composes onto a living family.
    const verdict = svc.admitStageRelations("image-edit", {
      model: "qwen-img-edit-2511",
      prompt: "make it night",
      image1: "x.png",
      width: 1024,
      height: 1024,
    });
    expect(verdict).toEqual({ ok: true });
    expect(() =>
      prepareCardParams(
        svc,
        { model: "qwen-img-edit-2511", prompt: "make it night", image1: "x.png", width: 1024, height: 1024 },
        "qwen-img-edit-2511",
        "run",
      ),
    ).toThrow(/no model unit for model: qwen-img-edit-2511 .*no family declares route/s);
  });

  it("the edit-tuning pair on the 2.1 family refuses on the SURFACE (no served lane owns it)", () => {
    const verdict = svc.admitStageRelations("image-edit", {
      model: "qwen-img-edit-21",
      prompt: "make it night",
      image1: "x.png",
      double_reference: true,
    });
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) {
      expect(verdict.error).toContain("double_reference");
      // (2026-11-09) the rows died with the removed lane — the
      // declared-surface voice owns the refusal now (the schema
      // itself no longer declares the knob)
      expect(verdict.error).toContain("unknown param");
    }
  });
});

// ── THE OVERLAP LAW (li-aq.3, the design audit's F7): the card
// schema and the DECL bounds are two owners of value domains — the
// card's authoring floor and the model's own truth. On overlap the
// EFFECTIVE domain is the INTERSECTION, and whichever seat sees the
// state first voices the refusal — the ORDER is path-shaped (the
// single-card path judges the lane at admission before the schema
// parse at compose; the flow gate parses schemas at construction),
// but the LAW is order-free: NO path ever admits a state that
// violates either.
describe("THE OVERLAP LAW (schema ∩ lane — no path admits a both-violating state)", () => {
  it("a state violating BOTH owners refuses (whichever voice finds it first)", async () => {
    const verdict = await svc.admitStageRelations("image-edit", {
      model: "qwen-img-edit-21",
      prompt: "x",
      image1: "x.png",
      steps: 999,   // the card schema's own ceiling (1..50)
      width: -50,   // a stated axis under the default match ON (the deliverable law — the value is incidental, the size law refuses with the flip; the envelope voices first)
      height: 1024,
    });
    expect(verdict.ok, "the lane seat refuses the state outright").toBe(false);
    // THE VOICE IS THE ENVELOPE'S — seat order, not preference
    // (the E2-8 drain): laneVerdictCore judges prepare (the envelope
    // refusal — the GAP-1 cure's seat, same voice as the run door)
    // BEFORE the lane words, so a state violating both arrives in
    // the envelope's words. The width voice keeps its own pin (the
    // deliverable-law arms) — this arm pins the deterministic FIRST
    // voice: steps 999 is outside the base envelope [8, 30], married
    // to steps 25.
    expect(String(!verdict.ok ? verdict.error : undefined)).toContain("route envelope");
    // and the schema's own seat refuses the steps half
    // THE SCHEMA'S HALF of the same state is pinned at the card's
    // own compose gate (packages/image/image-edit/tests/card.spec.ts
    // "THE SCHEMA GATE" — steps 999 refuses /steps|999|between|range/)
    // — the two pins together are the law: no path admits a state
    // either owner refuses, whichever voice arrives first.
  });

  it("a lane-legal state inside the schema's domain admits at both seats", async () => {
    // Lane-legal means NO stated size under the default match ON
    // (the deliverable law): the lane runs the source frame, so the
    // legal state carries steps inside the schema's domain and
    // leaves geometry to the source frame.
    // THE FLIP-PARITY CURE (2026-11-12): the UNSTATED lane is the
    // turbo envelope [4,8]; the base [8,30] is a deliberate pick.
    const verdict = await svc.admitStageRelations("image-edit", {
      model: "qwen-img-edit-21",
      prompt: "x",
      image1: "x.png",
      steps: 8,
    });
    expect(verdict.ok).toBe(true);
    const verdictBase = await svc.admitStageRelations("image-edit", {
      model: "qwen-img-edit-21",
      variant: "base",
      prompt: "x",
      image1: "x.png",
      steps: 20,
    });
    expect(verdictBase.ok).toBe(true);
  });
});

// ── THE OUTPUT-RESOLUTION SEAM (round-22 compose audit Q4a) ────
// VALIDATE-RESOLVES-OUTPUTS: validate composed the phase-1 graph
// and discarded it, so every phase-2 output refusal answered
// validate-green/start-refuse on the binding cards (4 of 10 seed
// flows reachable). The seat resolves over its graph through the
// shared seam now — same params, same graph, same refusal. These
// arms drive the seam directly (synthetic defs + hand graphs, no
// engine): the four refusal classes the audit's probe proved,
// the two Q5a catch-all shapes, the happy path, and the unknown
// card. The seat's wiring rides the same fold its compose arm
// does — a CardArmError becomes this seat's verdict.
describe("THE OUTPUT-RESOLUTION SEAM AT BOTH SEATS", () => {
  const oneBinding = (over?: {
    channel?: string;
    node?: string;
    nodeClass?: string;
    when?: (params: Record<string, unknown>) => boolean;
  }) => ({
    id: "probe",
    flowKinds: { inputs: {}, outputs: { wav: "audio" }, requiresModel: false },
    flowOutputBindings: [
      {
        channel: over?.channel ?? "wav",
        node: over?.node ?? "SaveAudio.0",
        nodeClass: over?.nodeClass ?? "SaveAudio",
        ...(over?.when !== undefined ? { when: over.when } : {}),
      },
    ],
  });
  const defsOf = (
    def: Pick<
      { id: string; flowKinds: { inputs: Record<string, string>; outputs: Record<string, string>; requiresModel: boolean }; flowOutputBindings?: readonly { channel: string; node: string; nodeClass: string; when?: (params: Record<string, unknown>) => boolean }[] },
      "id" | "flowKinds" | "flowOutputBindings"
    >,
  ) => new Map([["probe", def]]);

  it("a missing selected node refuses with the run seat's voice", () => {
    let refusal: CardArmError | null = null;
    try {
      resolveCardOutputsOrThrow(defsOf(oneBinding()), "probe", {}, {});
    } catch (e) {
      refusal = e as CardArmError;
    }
    expect(refusal?.code).toBe("card_compose");
    expect(refusal?.message).toBe(
      "flow-output: card 'probe' output 'wav' expects SaveAudio.0 as SaveAudio, got missing",
    );
  });

  it("a class-mismatched node refuses naming the found class", () => {
    let refusal: CardArmError | null = null;
    try {
      resolveCardOutputsOrThrow(
        defsOf(oneBinding()),
        "probe",
        {},
        { "SaveAudio.0": { class_type: "Wrong" } },
      );
    } catch (e) {
      refusal = e as CardArmError;
    }
    expect(refusal?.code).toBe("card_compose");
    expect(refusal?.message).toContain("got Wrong");
  });

  it("a binding on an undeclared channel refuses", () => {
    let refusal: CardArmError | null = null;
    try {
      resolveCardOutputsOrThrow(defsOf(oneBinding({ channel: "ghost" })), "probe", {}, {});
    } catch (e) {
      refusal = e as CardArmError;
    }
    expect(refusal?.code).toBe("card_compose");
    expect(refusal?.message).toContain("binds undeclared output 'ghost'");
  });

  it("two producers on one channel refuse", () => {
    const def = oneBinding();
    let refusal: CardArmError | null = null;
    try {
      resolveCardOutputsOrThrow(
        defsOf({ ...def, flowOutputBindings: [...def.flowOutputBindings, ...def.flowOutputBindings] }),
        "probe",
        {},
        { "SaveAudio.0": { class_type: "SaveAudio" } },
      );
    } catch (e) {
      refusal = e as CardArmError;
    }
    expect(refusal?.code).toBe("card_compose");
    expect(refusal?.message).toContain("more than one producer");
  });

  it("a throwing when maps to the flow-output voice (the Q5a shape)", () => {
    let refusal: CardArmError | null = null;
    try {
      resolveCardOutputsOrThrow(
        defsOf(
          oneBinding({
            when: () => {
              throw new Error("predicate blew up");
            },
          }),
        ),
        "probe",
        {},
        {},
      );
    } catch (e) {
      refusal = e as CardArmError;
    }
    expect(refusal?.code).toBe("card_compose");
    expect(refusal?.message).toBe("flow-output: probe: predicate blew up");
  });

  it("a flowKinds-less def maps through the catch-all (the Q5a shape)", () => {
    // The `as never` is the wall's POINT (cards-facts.spec.ts:50
    // precedent): registerCard pre-refuses kindless defs, so this
    // input is outside the type's domain BY DESIGN — the wall pins
    // the seam's catch-all mapping for the theoretically-
    // unreachable shape, not a reachable voice. The contract voice
    // (`declares no flowKinds contract`) lives in the engine's
    // assertFlowContract; the seam speaks the seam's voice.
    let refusal: CardArmError | null = null;
    try {
      resolveCardOutputsOrThrow(
        defsOf({ id: "probe", flowKinds: undefined as never, flowOutputBindings: oneBinding().flowOutputBindings }),
        "probe",
        {},
        {},
      );
    } catch (e) {
      refusal = e as CardArmError;
    }
    expect(refusal?.code).toBe("card_compose");
    expect(refusal?.message?.startsWith("flow-output: probe:")).toBe(true);
  });

  it("the bound graph resolves silent with the outputs", () => {
    const flow = resolveCardOutputsOrThrow(
      defsOf(oneBinding()),
      "probe",
      {},
      { "SaveAudio.0": { class_type: "SaveAudio" } },
    );
    expect(flow).toEqual({ outputs: { wav: "audio" }, outputNodes: { wav: "SaveAudio.0" } });
  });

  it("an unknown card refuses the unknown-card voice", () => {
    let refusal: CardArmError | null = null;
    try {
      resolveCardOutputsOrThrow(new Map(), "nope", {}, {});
    } catch (e) {
      refusal = e as CardArmError;
    }
    expect(refusal?.code).toBe("card_compose");
    expect(refusal?.message).toBe("unknown card nope");
  });

  it("the seat resolves through the seam (the rule in source)", () => {
    const src = readFileSync(new URL("../src/cardsRegistry.ts", import.meta.url), "utf8");
    expect(src).toContain("resolveCardOutputsOrThrow(this.defsSync(), prep.card, prep.params, graph);");
    expect(src).toContain("const flow = resolveCardOutputsOrThrow(this.defsSync(), p1.card, p1.params, graph);");
  });
});

// F2 — VALIDATE PREDICTS START ON OUTPUT RESOLUTION (flows-registry
// audit F2, closed by Q4a's seam): validate walked phase1Card only
// while start walked phase1+phase2, so a phase-2 output refusal
// answered validate-green/start-refuse on the binding cards. The
// validate seat now resolves its phase-1 graph through the shared
// seam — same params, same graph, same refusal. This arm drives
// BOTH doors on one lawful body over the tts card (its
// default-channel binding selects SaveAudio.0, absent from the
// mocked phase-1 graph) and pins the voices identical: the
// validate verdict EQUALS the start throw, word for word — two
// doors, one refusal. Neuter the validate seat's seam call and
// this arm reds (validate answers null while start still throws).
describe.skipIf(!ESTATE_STORE_SEATED)("F2 — THE DOORS AGREE ON OUTPUT RESOLUTION (" + STORE_SEATED_SKIP + ")", () => {
  const body = { model: "qwen3-tts", text: "speak" };

  it("validate's verdict is start's throw, verbatim", async () => {
    // the real engine graph satisfies the tts binding, so the
    // refusal needs a node-less graph: pin the compose seat's
    // graph per-test (the spy rides vitest's proxied import —
    // the seats read the same stub) and restore after.
    const graph = vi.spyOn(composeSeat, "composeOnce").mockResolvedValue({ graph: true } as never);
    try {
      const verdict = await svc.composeValidateCard(
        "tts",
        "qwen3-tts",
        { ...body },
        "qwen3-tts",
        { ...body },
      );
      expect(verdict).not.toBeNull();
      expect(verdict?.message).toMatch(/expects SaveAudio\.0 as SaveAudio, got missing/);
      const p1 = await svc.phase1Card({ ...body }, "qwen3-tts");
      let thrown = "";
      try {
        await svc.phase2Card(p1, "run-aaaa1111-bb22cc33");
      } catch (e) {
        thrown = (e as Error).message;
      }
      expect(thrown).toBe(verdict?.message);
    } finally {
      graph.mockRestore();
    }
  });
});

describe("THE SWITCH WEDGES (operator 2026-11-05 — REAL registry, REAL DECLs, no mocks)", () => {
  // Two live wedges, one seat (laneMigrate):
  // (1) a cross-family switch with a model-less prior: the stage's
  // family is spec-implied; the seat drops the departed surface's
  // knobs so the write never refuses stale carries. (The arm's
  // original object — the removed edit lane's tuning pair — died
  // with that family, operator 2026-11-09; the drop law itself
  // stays pinned live on the tts families at the stuck-switch wall
  // above and in card-base's departed-surface null-set law.)
  // (2) a recipe switch that re-points the family: the held `loras`
  // rider is in no lane surface, so no surface-keyed rule can drop
  // it — the taken sets (surface + card statics + the absorbed mod
  // fold) judge it. (Comment corrected 2026-11-06, finding 4: the
  // fold DOES boot in this spec's fiber after prime() — the arms'
  // voice_name substrate rides the live fold, whose health is also
  // pinned on-card at walls/mod-interlock.spec.ts:96; the rider
  // rule's own literal-set arms ride laneStaleCarry.)
  const EDIT_21: Record<string, unknown> = {
    model: "qwen-img-edit-21",
    variant: "base",
    quant: "bf16",
    prompt: "turn the sky crimson at dusk",
  };

  it("authored state still refuses: a member no lane declares survives the migration and fires downstream", () => {
    const prior: Record<string, unknown> = {
      variant: "standard",
      quant: "int8",
      prompt: "turn the sky crimson at dusk",
      };
    const next = { ...EDIT_21, invented_member_xyz: 1 };
    const migrated = svc.laneMigrate("image-edit", next, prior);
    expect(migrated.invented_member_xyz).toBe(1);
    const verdict = svc.admitStageRelations("image-edit", migrated);
    expect(verdict.ok).toBe(false);
    if (!verdict.ok) expect(verdict.error).toContain("invented_member_xyz");
  });

  it("a same-lane patch is untouched (the seat never softens the lane it stays on)", () => {
    const prior: Record<string, unknown> = {
      model: "qwen-img-edit-21",
      variant: "base",
      quant: "bf16",
      prompt: "turn the sky crimson at dusk",
      };
    const next = { ...prior, cfg: 3 };
    const migrated = svc.laneMigrate("image-edit", next, prior);
    expect(migrated).toBe(next);
  });

  it("a same-family variant switch that moves no surface is a no-op (the guard's variant half)", () => {
    const prior: Record<string, unknown> = {
      model: "qwen-img-edit-21",
      variant: "base",
      quant: "bf16",
      prompt: "turn the sky crimson at dusk",
      steps: 25,
    };
    const next: Record<string, unknown> = {
      model: "qwen-img-edit-21",
      variant: "turbo",
      quant: "bf16",
      prompt: "turn the sky crimson at dusk",
      steps: 25,
    };
    const migrated = svc.laneMigrate("image-edit", next, prior);
    expect(migrated).toBe(next);
  });

  it("a same-variant quant switch that moves no surface is a no-op (the guard's quant half)", () => {
    const prior: Record<string, unknown> = {
      model: "qwen-img-edit-21",
      variant: "base",
      quant: "bf16",
      prompt: "turn the sky crimson at dusk",
      steps: 25,
    };
    const next: Record<string, unknown> = {
      model: "qwen-img-edit-21",
      variant: "base",
      quant: "int8_convrot",
      prompt: "turn the sky crimson at dusk",
      steps: 25,
    };
    const migrated = svc.laneMigrate("image-edit", next, prior);
    expect(migrated).toBe(next);
  });

  it("a card-addressed prior stands aside (the tolerance law: fam '' is the model-less marker)", () => {
    const prior: Record<string, unknown> = {
      model: "image-edit",
      prompt: "turn the sky crimson at dusk",
    };
    const next = { ...EDIT_21, use_stock_nodes: false };
    const migrated = svc.laneMigrate("image-edit", next, prior);
    // untouched: the seat never misreads a familyless prior's words
    // as some other lane's (its refusal, if any, is the admission's
    // own voice, exactly as before this seat changed)
    expect(migrated).toBe(next);
  });

  it("a prior the facts do not know at all stands aside (the tolerance law's own shape)", () => {
    // A stored row addressing a fully removed mid — the edit lane
    // the operator ordered deleted (2026-11-09), kept here as the
    // REAL retired id, not a fictional spelling: prepareCardParams
    // refuses "no model unit", the catch finds no facts row under
    // the retired id, and the seat stands aside exactly as before —
    // the merged view passes through untouched and the admission
    // judges it with its own voice. (The retired id names no live
    // unit by construction: the law is the unknown-prior shape.)
    const prior: Record<string, unknown> = {
      model: "qwen-img-edit-2511",
      variant: "standard",
      quant: "int8",
      prompt: "turn the sky crimson at dusk",
    };
    const next = { ...EDIT_21 };
    const migrated = svc.laneMigrate("image-edit", next, prior);
    expect(migrated).toBe(next);
  });

  it("an unknown card reseats to null (the family seat never throws)", () => {
    // reseatStageFamily's contract: a card no def declares has no
    // family to derive — the seat answers null, never a refusal.
    expect(svc.reseatStageFamily("no-such-card", {}, {})).toBeNull();
  });
});

describe("the hermetic engine (the gate-37 flake cure: no live socket on the boot path)", () => {
  it("every prime rode the mock", () => {
    assertHermeticRode();
  });
});
