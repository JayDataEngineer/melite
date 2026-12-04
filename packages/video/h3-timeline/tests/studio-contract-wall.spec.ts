/**
 * studio-contract-wall.spec.ts — THE LAYER A/B CONTRACT WALL (goal
 * part 3, 2026-09-17). The studio's serialization vocabulary is a
 * GUEST of the card's declared surface: every key serializeLayerA
 * can emit, and every CALL_KNOB_KEYS entry, must be a name the
 * card's params schema DECLARES (or an explicitly-admitted
 * non-knob carrier: the mod bag, the NLE clips, the doc-local
 * clock). A key the card never declared is a fiction the UI can
 * author and the run door would silently drop — this wall refuses
 * it at test time (the compose path bypasses the admission gate, so
 * the TEST is the wall).
 */
// THE HERMETIC ENGINE, FIRST IMPORT (the boot-models first-import
// law: the object_info mock registers before the estate barrel's
// first evaluation), then the lazy models boot — the R2 door arm
// below drives the studio's own emit through the REAL estate walk
// (CardRegistryService.phase1Card), and that boot never dials the
// live engine.
import { assertHermeticRode } from "../../../../tests/helpers/hermetic-engine.ts"
import "../../../../tests/helpers/boot-models.ts"
import { describe, expect, it, beforeAll, afterAll } from "vitest"
import { act, renderHook } from "@testing-library/react"
import type { CardStage } from "@melite/contracts"
import { carrier } from "@melite/models-h3/schema"
import { BOARDED, VARIANT_ADDRESSES } from "../src/card.ts"
import { emitParamsSpec } from "@melite/comfyui-card-kit/params-emit"
import { serializeLayerA, hydrateLayerA, LAYERA_KEY_UNIVERSE } from "../src/ui/studio/docHydrate.ts"
import { useShownDoc } from "../src/ui/studio/useShownDoc.ts"
import { CALL_KNOB_KEYS, mergeDocLayers } from "../src/ui/studio/docModel.ts"
import { film } from "@melite/models-h3/actions"
import { schema as h3schemaFn } from "@melite/models-h3/schema"
import { deriveWindowFamily } from "@melite/contracts/timelineContract"
import { DECL as h3Decl } from "@melite/models-h3"
import { GraphBuilder } from "@melite/comfyui-card-kit/graph"
import { instantiateAction } from "@melite/comfyui-card-kit"
import type { ModelFacts } from "@melite/comfyui-card-kit/facts"
import { Context } from "@deepseek-ai/cordis"
// TYPE-ONLY side-effect import: the registry's stateRoots() derefs
// Context.queue — the member is declared by estate-queue's service.ts
// module augmentation, one import downstream of cardsRegistry, so the
// client-face program needs this module for the deref to typecheck.
import type {} from "../../../../packages/harness/estate-queue/src/service.ts"
import { CardRegistryService } from "../../../../packages/harness/estate-queue/src/cardsRegistry.ts"
import { installLaneStoreOverlay, restoreLaneStoreOverlay } from "../../../../tests/helpers/lane-store-overlay.ts"
import { formSpecArm } from "../../../../packages/harness/melite-tools/src/discovery.ts"
import { omitFilmRecipeRow } from "../src/ui/studio/omitLaneRecipe.ts"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { LAWFUL_TEXT, LAWFUL_TEXT_CARRIED } from "./lawfulText.ts";

/** The card's declared surface: the params schema's own names (the
 * same walk the freshness gate trusts). The model knob rides the
 * TOOL's enum (BOARDED + the folded lanes' variant addresses — one
 * source of truth with tool.ts; a bare single-family board serves
 * no picker, but the studio doc still writes the model id and the
 * run door still consumes it). */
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
}

const SURFACE = new Set(Object.keys(emitParamsSpec(carrier as never, [...BOARDED, ...VARIANT_ADDRESSES])))

/** THE DECLARED SET (the B1-1 cure, 2026-10-20): every key the
 * schema's root dict names, hidden rows included — hidden removes a
 * row from the SERVED face (FRAMES ARE LAYER B: the timeline's span
 * owns the window length, the row must not serve as its rival),
 * never from the DECLARED truth: the compose still reads p.length,
 * CALL_KNOB_KEYS still pins it per call, and the studio carries it
 * display-owned. Serialization-emission and knob-vocabulary arms
 * judge against DECLARED, never SURFACE alone. */
const DECLARED = new Set(Object.keys(
  (((carrier as unknown as { toJSON(): unknown }).toJSON() as unknown as {
    uid: number
    refs: Record<string, { dict?: Record<string, number> }>
  }).refs[String(
    ((carrier as unknown as { toJSON(): unknown }).toJSON() as unknown as { uid: number }).uid,
  )]?.dict) ?? {},
))

/** Non-knob carriers the card admits OUTSIDE the params schema — the
 * mod plane (params.loras, resolved against the family catalog at
 * compose), the NLE audio clips (stitch consumes), the audio
 * stem (legacy round-trip only), and the clock (fps, R2
 * 2026-10-27: a card doc key — card.ts's own list owns it, a STATED
 * clock round-trips, an absent one never pins). Each is a deliberate
 * admission, listed once here, never a wildcard. */
const ADMITS = new Set(["loras", "edit", "reshoot", "audio_clips", "audio_stem", "fps", "quant"])

const LAYER_A_ALL_KEYS: string[] = [
  "seed", "shift_video", "shift_audio", "steps", "denoise", "width", "height",
  "sampler_name", "sched_name",
  "refine_lora", "refine_strength", "refine_steps", "refine_denoise",
  "upscale_route", "upscale_model",
  "persist_latent",
  "second_pass_enabled",
  "attention_backend",
  "sla_enabled",
  "sla_sparsity", "sla_block_size", "sla_min_seq_len", "sla_dense_last_steps",
  "sla_dense_steps", "sla_dense_backend", "sla_reference_protection",
  "sla_protect_audio", "sla_stabilize_motion", "sla_disable_fp16_accum",
  "sharpen_enabled", "sharpen_method", "sharpen_strength",
  "sharpen_radius", "sharpen_threshold", "sharpen_iterations",
  "interpolate_enabled", "interp_model", "interp_multiplier",
  "sr_switch", "sr_model", "sr_resolution", "sr_color_correction",
  "ref_image_size", "model", "audio_stem", "loras", "audio_clips",
  // THE OPERATOR-AUTHORED MOD BAGS (the dead-Add cure, 2026-11-09):
  // writable Layer A seats — the modleaf journey's own wall owns
  // their write law; here they own their writer-fixture rows.
  "edit", "reshoot",
  "ref_images", "ref_videos", "ref_audios", "ref_mods",
  "ref_video_trims", "duck_depth_db",
  // THE QUANT AXIS STAMP (the dead-click cure): the Quant group's
  // cell key — admitted (not declared: the axis stamps ride the
  // family's variant cells, the bench door's own admits list).
  "quant",
  // THE BAKE'S STATED DIALS (study §5/§7.2; value-arms ARMs 13/14)
  "refmod_mode", "refmod_pool", "refmod_identity", "refmod_save",
  // THE OUTPUT-NAME FILE SEAT (queue 12's file plane): the
  // deliverable slug — served, hydrated, emitted by the generic
  // loop; presence + orphan arms both judge it here
  "output_name",
]

/** A maximally-populated Layer A (every value non-default, every
 * enum a lawful member) — the shared body of the presence walls:
 * the two-directional arm below and the served-surface arm. */
function populatedMax(): Record<string, unknown> {
  const populated: Record<string, unknown> = {}
  for (const key of LAYER_A_ALL_KEYS) {
    if (key === "loras") populated.loras = [{ id: "x", strength: 0.5 }]
    else if (key === "edit") populated.edit = [{ mask_source: "region", region_prompt: "fix the handle" }]
    else if (key === "reshoot") populated.reshoot = [{ source_clip: "sources/take3.mp4", orbit: 45 }]
    else if (key === "audio_clips") populated.audio_clips = [{ id: "a", name: "a", src: "data:audio/x", start_frame: 0, dur_frames: 24 }]
    // THE DECLARED REFERENCE SURFACE (2026-09-23): card-level refs
    // populate as the schema holds them (string arrays)
    else if (key === "ref_images" || key === "ref_videos" || key === "ref_audios" || key === "ref_mods") populated[key] = ["https://u/d.png"]
    else if (key === "ref_video_trims") populated.ref_video_trims = [{ start_time: 0, duration: 2 }]
    else if (key === "duck_depth_db") populated.duck_depth_db = -14
    // the bake's stated dials: the non-default members (mode Full,
    // pool 32, identity 1000) and save's false pole (absent = on)
    else if (key === "refmod_mode") populated[key] = "Full Reference"
    // THE QUANT AXIS STAMP (the dead-click cure, 2026-11-13): the
    // singularity cell's stamp — a REAL offered id, never the
    // timeline default's int8 (which would pass presence by
    // coincidence with the seeding). Absent this seat the pick died
    // at the serializer's vocabulary and this wall stayed green —
    // the second-pass class, walled at neither depth.
    else if (key === "quant") populated[key] = "int8_pruned"
    else if (key === "refmod_pool") populated[key] = 32
    else if (key === "refmod_identity") populated[key] = 1000
    else if (key === "refmod_save") populated[key] = false
    else if (key === "seed") populated.seed = 7
    else if (key === "sharpen_enabled" || key === "interpolate_enabled" || key === "sr_switch" || key === "second_pass_enabled" || key === "persist_latent") populated[key] = true
    // pin-equals-default booleans: TRUE is the hydrated state (the
    // ride law emits the override when the state exists)
    else if (key === "sla_protect_audio" || key === "sla_stabilize_motion" || key === "sla_disable_fp16_accum") populated[key] = true
    // enum rows: a value OUTSIDE the hydrate's own grammar would
    // lawfully drop — populate every enum with a MEMBER so the
    // presence loop judges emission, not grammar
    else if (key === "ref_image_size") populated[key] = "match"
    // the SLA master switch rides the wire ONLY as false (absent =
    // on): the override is the lawful emitted state
    else if (key === "sla_enabled") populated[key] = false
    else if (key === "sla_block_size") populated[key] = "64"
    else if (key === "sla_reference_protection") populated[key] = "Light"
    else if (key === "sla_dense_backend") populated[key] = "auto"
    else if (key === "sla_dense_steps") populated[key] = "0,1"
    else if (key === "sharpen_method") populated[key] = "rcas"
    else if (key === "interp_model") populated[key] = "film_net_fp16.safetensors"
    else if (key === "sampler_name" || key === "sched_name" || key === "model") populated[key] = "euler"
    else if (key === "audio_stem") populated[key] = "legacy-stem.wav"
    else if (key === "refine_lora") populated[key] = "h3_taomate_3step"
    // the refine window: a NON-default 0.35 proves the wire carries
    // the operator's stated window verbatim (1 would ride identical
    // to the door's own default — presence by coincidence)
    else if (key === "refine_denoise") populated[key] = 0.35
    // THE LATENT-UPSCALE ROUTE (SOTA plan Phase P2): the sub-gate
    // rides the latent_2x pole (off = absent = the default, never a
    // populated state) and the weight rides the on-disk LBH v1 file
    // (the re-shoot flat group died at the fourth-mod-bag
    // unification §8 2026-11-12: the RESHOOT_MOD bag rides the doc
    // outside Layer A, preserved by the bench merge-patch — this
    // wall judges Layer A's serializer only)
    else if (key === "upscale_route") populated[key] = "latent_2x"
    else if (key === "upscale_model") populated[key] = "minimax_h3_latent_upscaler_3d_bf16.safetensors"
    else if (key === "attention_backend") populated[key] = "pytorch attention"
    else if (key === "sr_model") populated[key] = "seedvr2_ema_3b_fp16.safetensors"
    else if (key === "sr_color_correction") populated[key] = "lab"
    // THE OUTPUT-NAME FILE SEAT (queue 12's file plane): a REAL slug,
    // not a number — the string seat must ride the emit loop's
    // non-empty pole or the orphan arm reds by name (a served row
    // with no carrier is the panel-lie class)
    else if (key === "output_name") populated[key] = "chase"
    else populated[key] = 1
  }
  populated.sr_resolution = 1080
  // THE UNIVERSE MEMBERS OUTSIDE THE DECLARED LIST (the universe
  // arm): fps and length ride the emit loop but no declared key
  // list carries them — the fixture states them so the writer walk
  // judges their emission. `variant` stays UNSTATED by design: it
  // is the walk's own derivation (the family arms are its writer
  // test), and stating it would mute deriveWindowFamily below.
  populated.fps = 24
  populated.length = 68
  return populated
}

describe("the studio contract wall (Layer A writes only card truth)", () => {
  // THE REAL DOOR BOOT (the R2 arm's depth — the liveness wall's
  // hermetic precedent): prime the card registry over the boot
  // double (the first-import mock answered — the live engine socket
  // is never dialed), then overlay the lane store so the h3
  // family's declared lane rows stand hermetically at the presence
  // gate phase1Card runs before compose.
  let svc: CardRegistryService
  beforeAll(async () => {
    const ctx = new Context()
    // the dangling sweep reads the queue seat's manifest — a bare
    // Context makes the sweep vacuous (the lane-law boot precedent)
    ;(ctx as unknown as { queue: unknown }).queue = {
      stateRoot: mkdtempSync(join(tmpdir(), "studio-wall-boot-")),
      stateRoots: [] as string[],
    }
    svc = new CardRegistryService(ctx)
    await svc.prime()
    assertHermeticRode()
    installLaneStoreOverlay()
  }, 90_000)
  afterAll(() => {
    restoreLaneStoreOverlay()
  })

  it("every key serializeLayerA can emit sits on the declared surface", () => {
    expect(SURFACE.size).toBeGreaterThan(20) // the walk answered
    for (const key of LAYER_A_ALL_KEYS) {
      expect(
        SURFACE.has(key) || DECLARED.has(key) || ADMITS.has(key),
        `serializeLayerA key "${key}" is neither declared on the card nor admitted`,
      ).toBe(true)
    }
  })

  it("the emitted vocabulary is EXACTLY the truth (walk the serializer with everything set)", () => {
    // a maximally-populated Layer A — every value non-default so no
    // key can hide behind the undefined-means-absent law
    const populated = populatedMax()
    const out = serializeLayerA(hydrateLayerA(populated))
    for (const key of Object.keys(out)) {
      expect(
        SURFACE.has(key) || DECLARED.has(key) || ADMITS.has(key),
        `serializeLayerA emitted "${key}" — neither declared nor admitted`,
      ).toBe(true)
    }
    // THE EXACT-STRENGTH HALF (2026-10-16, the Second Pass burn): the
    // loop above iterates EMITTED keys — one direction — so a key the
    // serializer FORGETS never entered it and its absence could not
    // fail. That is how second_pass_enabled: true sat in `populated`,
    // was dropped by the serializer, and this wall stayed green while
    // the operator's switch never persisted ("walled at both depths,"
    // 10-15 — both depths shallower than the save). The law is
    // two-directional: every populated non-default key MUST appear in
    // the emitted doc, by name.
    // FAMILY-NEUTRAL SINCE 2026-11-15 (the lane-law retirement):
    // populatedMax carries the declared ref surface and derives t4r,
    // and the emit law no longer strips anything there — the t4r arm
    // mounts the post chain, so a finish key the UI states is a key
    // the doc carries and the run fires. THE EXACT-STRENGTH HALF is
    // therefore unconditional: every populated non-default key MUST
    // appear in the emitted doc, by name.
    const family = deriveWindowFamily(populated)
    expect(family).toBe("t4r")
    for (const key of Object.keys(populated)) {
      if (key === "seed" || key === "preset") continue // seed rides as the base row; preset is the dead key by law
      expect(
        key in out,
        `populate set "${key}" but serializeLayerA DROPPED it — a key the UI can state and the doc never carries is the silent-drop class (the operator's burn)`,
      ).toBe(true)
    }
    // THE FINISH RECEIPT at the save depth: the t4r doc carries its
    // stated finish stamps (the 2026-11-15 cure — never an omission).
    for (const k of ["second_pass_enabled", "sr_switch", "sharpen_enabled", "interpolate_enabled"] as const) {
      expect(out[k], `derived-t4r doc carries its stated "${k}"`).toBe(populated[k])
    }
    // THE SECOND-PASS RECEIPT at the save depth moves to the lane
    // that honors it: the same maximal doc WITHOUT the ref surface
    // derives t4_open, where the master arms and the refine rider
    // rides — the exact keys the service resolver reads at the
    // compose door
    const openPopulated = { ...populated }
    for (const k of ["ref_images", "ref_videos", "ref_audios", "ref_mods"] as const) delete openPopulated[k]
    expect(deriveWindowFamily(openPopulated)).toBe("t4_open")
    const openOut = serializeLayerA(hydrateLayerA(openPopulated))
    expect(openOut.second_pass_enabled).toBe(true)
    expect(openOut.refine_lora).toBe("h3_taomate_3step")
    expect(openOut.refine_strength).toBe(1)
    expect(openOut.refine_steps).toBe(1)
    expect(openOut.refine_denoise).toBe(0.35)
    // THE LATENT-UPSCALE RECEIPT (SOTA plan Phase P2): the same
    // maximal doc carries the sub-gate at its latent_2x pole and the
    // LBH v1 file — both ride the t4_open carrier under the master
    expect(openOut.upscale_route).toBe("latent_2x")
    expect(openOut.upscale_model).toBe("minimax_h3_latent_upscaler_3d_bf16.safetensors")
    // THE DECLARED-SURFACE ROUND TRIP (2026-09-23): card-level refs
    // hydrate AND serialize back — a save never drops what the lanes show
    expect(out.ref_images).toEqual(["https://u/d.png"])
    expect(out.ref_videos).toEqual(["https://u/d.png"])
    expect(out.ref_audios).toEqual(["https://u/d.png"])
  })

  it("the maximal fixture populates the WHOLE serializer universe (every universe member owns a writer test)", () => {
    // The study's mechanical wall (refmod-deep-study §3, the
    // DELETE-RIDE universe): the exact-strength half above walks the
    // POPULATED keys — a universe key missing from the fixture would
    // silently own no writer test. The universe is DERIVED (emit loop
    // + named riders), so this arm pins the fixture to it: a key
    // entering LAYERA_KEY_UNIVERSE without a populatedMax row (and
    // thus without a writer walk) reds HERE, by name.
    const populated = populatedMax()
    // THE ONE LAWFUL SKIP: `variant` is the walk's own derivation —
    // hydrate computes it from the doc's lanes (the family arms in
    // this file are its writer test). Stating it would mute
    // deriveWindowFamily, so the fixture must never carry it.
    const DERIVED_UNIVERSE_KEYS: ReadonlySet<string> = new Set(["variant"])
    const missing = [...LAYERA_KEY_UNIVERSE].filter((k) => !(k in populated) && !DERIVED_UNIVERSE_KEYS.has(k))
    expect(
      missing,
      `universe keys with no writer fixture — populate them in populatedMax (or move them out of the universe): ${missing.join(", ")}`,
    ).toEqual([])
  })

  it("every CALL_KNOB_KEYS entry sits on the declared surface (the per-call stanza is card truth too)", () => {
    for (const key of CALL_KNOB_KEYS) {
      expect(
        SURFACE.has(key) || DECLARED.has(key),
        `CALL_KNOB_KEYS entry "${key}" is not declared on the card`,
      ).toBe(true)
    }
  })

  it("the clock rides when STATED and never pins when absent (the pin law, R2); the DEAD preset key never resurrects", () => {
    // (Rule A, 2026-09-18) `preset` died with the hand select — a
    // stale document still carrying one hydrates to nothing and
    // never serializes it back.
    // (R2, 2026-10-27) fps is a card doc key (card.ts's own list) —
    // a STATED clock round-trips; an absent one never pins 24 (the
    // RunRecipe control's writes used to die silently: the control
    // wrote fps and the serializer dropped it).
    const stated = serializeLayerA(hydrateLayerA({ preset: "final", fps: 30, seed: 1 } as never))
    expect("preset" in stated).toBe(false)
    expect(stated.fps).toBe(30)
    const unstated = serializeLayerA(hydrateLayerA({ seed: 1 } as never))
    expect("preset" in unstated).toBe(false)
    expect("fps" in unstated).toBe(false)
  })

  // THE OFF POLE (2026-10-16, journey audit 6f80fa5a — the rank-1
  // green in every suite): the true-gated switches emit only their
  // true pole, so a flip to false wrote state the emit gate ignored
  // while `false` failed the cleared() test — the base's true
  // survived every save, the studio showed OFF, and the post chain
  // kept firing. The delete ride now treats false as the cleared
  // state for a true-gated key. This arm round-trips the NEGATIVE
  // doc: base true, state false → null (absent = off, the family
  // default); the false-pole and value-emitting booleans unaffected.
  it("THE OFF POLE persists: a true-gated switch flipped to false deletes the base's true (never silently stays on)", () => {
    const base = {
      seed: 1,
      second_pass_enabled: true, sr_switch: true,
      sharpen_enabled: true, interpolate_enabled: true,
      sla_enabled: false,
      sla_protect_audio: false, sla_stabilize_motion: false, sla_disable_fp16_accum: true,
    }
    // the OFF gesture: every true-gated switch now false in state
    const off = { ...hydrateLayerA(base as never),
      second_pass_enabled: false, sr_switch: false,
      sharpen_enabled: false, interpolate_enabled: false }
    const saved = serializeLayerA(off, base)
    // FAMILY-CONDITIONAL RE-PIN (B1, journey-closure 2026-11-06 —
    // J3, plan row 31): the false pole is lawful ONLY where the lane
    // sanctions the key. The wall was green over the burn when this
    // arm judged the poles family-blind; the doc below derives
    // t4_open (single text window, no ref lanes) — a lane that
    // honors the post chain — so the false assertions below are
    // real. On the reference lane the family-aware emit law omits
    // the key outright (the emit law arm's omit-∪-null row).
    expect(deriveWindowFamily(mergeDocLayers(base, off as Record<string, unknown>))).toBe("t4_open")
    // the `if (=== true)` arms (absent = off): the delete rides —
    // null lands, the family default is the truth
    expect(saved.second_pass_enabled).toBe(null)
    expect(saved.sr_switch).toBe(null)
    // the always-emitted booleans persist their false DIRECTLY
    // (explicit off — a second lawful dialect, same landing)
    expect(saved.sharpen_enabled).toBe(false)
    expect(saved.interpolate_enabled).toBe(false)
    // the false-pole rider keeps its own law: sla_enabled's false
    // EMITS (absent = on — the override is the off word)
    expect(saved.sla_enabled).toBe(false)
    // the value-emitting booleans ride their value, never a delete
    expect(saved.sla_protect_audio).toBe(false)
    expect(saved.sla_stabilize_motion).toBe(false)
    expect(saved.sla_disable_fp16_accum).toBe(true)
    // and the ON direction still rides true (the inverse-cheat arm)
    const on = { ...hydrateLayerA({ seed: 1 } as never), second_pass_enabled: true }
    const savedOn = serializeLayerA(on, base)
    expect(savedOn.second_pass_enabled).toBe(true)
  })

  // THE DISK HAND-OFF round trip (2026-12-03, persist_latent): the
  // same true-gated law for the chain-persistence switch — the press
  // lands in the saved doc (the compose reads the doc, never state),
  // a flip back off deletes a base-carried true, and a never-stated
  // doc emits nothing (absent = off = the family default). The
  // chain-persist wall (models-h3) judges the compose hop this
  // seat hands it.
  it("persist_latent round-trips: ON lands true, OFF deletes the base's true, never-stated emits nothing", () => {
    const on = { ...hydrateLayerA({ seed: 1 } as never), persist_latent: true }
    expect(serializeLayerA(on).persist_latent, "the ON press lands in the doc").toBe(true)
    expect(hydrateLayerA({ seed: 1, persist_latent: true } as never).persist_latent, "the hydrate reads the doc's true").toBe(true)
    const base = { seed: 1, persist_latent: true }
    const off = { ...hydrateLayerA(base as never), persist_latent: false }
    expect(serializeLayerA(off, base).persist_latent, "the OFF press deletes the base's true (never silently stays on)").toBe(null)
    const fresh = serializeLayerA(hydrateLayerA({ seed: 1 } as never))
    expect("persist_latent" in fresh, "a never-stated switch emits nothing (absent = off)").toBe(false)
    expect(hydrateLayerA({ seed: 1, persist_latent: "true" } as never).persist_latent, "a wire-string 'true' never reads as ON").toBe(false)
  })

  // AUDIT A4 (journey-closure 2026-11-07): the DELETE RIDE universe
  // and the emitter are ONE derivation now — the serializer's emit
  // loop list IS the universe's core (docHydrate LAYERA_EMIT_LOOP_KEYS
  // spread into LAYERA_KEY_UNIVERSE). Before the cure `length` was
  // emitted by the loop but missing from the hand universe: a
  // base-carried length survived every save, never deletable, and no
  // arm walked the join. This arm walks it: every key the serializer
  // can emit, once cleared, deletes its base-carried value.
  it("THE DELETE-RIDE UNIVERSE covers every emitter key (A4): emitted-then-cleared deletes its base value — including length, the historical lesion", () => {
    expect(LAYERA_KEY_UNIVERSE.has("length"), "length (display-owned, compose-read) rides the delete universe").toBe(true)
    // the sweep state carries length (agent-authored, display-owned —
    // no control authors it, the hydrate seat keeps it alive)
    const populated = { ...populatedMax(), length: 96 }
    const emitted = serializeLayerA(hydrateLayerA(populated as never))
    expect(emitted.length, "the sweep's own state emits length").toBe(96)
    for (const key of Object.keys(emitted)) {
      const value = (emitted as Record<string, unknown>)[key]
      if (value === undefined) continue
      const cleared = { ...(populated as Record<string, unknown>) }
      delete cleared[key]
      const fresh = serializeLayerA(hydrateLayerA(cleared as never))
      if (key in fresh) continue // always-emit keys are unclearable by law (the pin-equals-default class)
      const deleted = serializeLayerA(hydrateLayerA(cleared as never), { [key]: value })
      expect(
        deleted[key],
        `emitted key "${key}" cleared never deleted its base-carried value — the universe drifted from the emitter (the A4 lesion)`,
      ).toBe(null)
    }
  })

  // AUDIT A7 (journey contract-gap audit 2026-11-07, deferred with a
  // named home — closed this round): the DECL's studio.writes row is
  // a hand list; the serializer's key universe is the machine truth.
  // They drifted: the bake's stated dials and the attention backend
  // are serialized and authored by the studio, yet the DECL declared
  // no seat. The arm DERIVES the drift from LAYERA_KEY_UNIVERSE —
  // every universe key the studio authors must carry its writes seat,
  // minus the lane coordinates (model/variant select the lane, they
  // never stage — the parity sweep's coordinate law) and minus the
  // NAMED served-schema exemption class, each member's admission home
  // being the card's own schema (card-compose-liveness WRITES_EXEMPT
  // is that table's one home; this arm pins the same membership so
  // the two lists cannot drift apart silently). A key joining the
  // universe without a writes seat reds HERE, named.
  it("THE DECL's studio.writes row accounts for every serialized key the studio authors (A7): universe − writes = the named served-schema exemptions, exactly", () => {
    // the DECL types studio nullable (a card may declare no studio);
    // THIS card's row is the wall's own subject — a missing row is
    // itself the drift, failed loud, never a type-shaped skip
    if (h3Decl.studio === null || h3Decl.studio === undefined) {
      expect.fail("the h3 DECL declares no studio row — the A7 wall has no subject")
    }
    const writes = new Set(h3Decl.studio.writes as readonly string[])
    // the doc planes the DECL declares and the Layer-A serializer
    // never touches — DERIVED from the row itself, never a hand list
    const planes = [...writes].filter((k) => !LAYERA_KEY_UNIVERSE.has(k)).sort()
    expect(
      planes,
      "the DECL's non-serializer seats are exactly the other doc planes — a new seat outside the universe re-pins this pin",
    ).toEqual(["calls", "document", "keyframes"])
    // the lane coordinates: the studio writes them into the doc, they
    // never stage as params (the §4 strip law). quant joined variant
    // at the dead-click cure (2026-11-13): the Quant axis's cell
    // stamp — a coordinate the compose's rider list admits, never a
    // staged knob (the run-plane cell reader is the ROADMAP's owed).
    const coords = new Set(["model", "variant", "quant"])
    const undeclared = [...LAYERA_KEY_UNIVERSE].filter((k) => !writes.has(k) && !coords.has(k)).sort()
    expect(undeclared, "serialized studio keys with no DECL writes seat and no named exemption — the A7 drift class").toEqual([
      "duck_depth_db", // the FILM_ONLY rider; the walk's sibling clause owns its lane gate
      "ref_audios", // the card-level reference surface; the round-trip arm judges its emission
      "ref_image_size", // the ref lane's size pick; served schema knob
      "ref_images", // the card-level reference surface; the round-trip arm judges its emission
      "ref_mods", // the fourth declared ref lane; the round-trip arm judges its emission
      "ref_video_trims", // the served-row seat (index-paired per-video trims); served schema knob
      "ref_videos", // the card-level reference surface; the round-trip arm judges its emission
      "sla_enabled", // the SLA master rides only its false pole (absent = on); served schema knob
      "sla_min_seq_len", // the SLA sparse-attention seat; served schema knob
    ])
    // every exemption is REAL on the card's declared schema — the
    // exemption's stated home; a dead excuse reds by name
    for (const k of undeclared) {
      expect(
        DECLARED.has(k),
        `exemption '${k}' is not a row of the card's declared schema — the excuse is dead, declare the writes seat`,
      ).toBe(true)
    }
  })

  // THE FAMILY-AWARE EMIT LAW (B1, journey-closure 2026-11-06): the
  // serializer — never a second emit path — derives the family over
  // mergeDocLayers(base, state) and OMITS every T4_ONLY member on a
  // derived-t4r doc. The always-emit booleans, the true-gated stamps,
  // every state-derived value dies here; only a base-carried stamp
  // the state explicitly cleared rides the merge-patch null ONCE (the
  // bench's null-delete settles it — one owner per key, never both,
  // never neither). The serialized output then composes GREEN through
  // the real walk + film action — the positive proof beside the Final
  // Cut refusal arm below (which proves the walk still refuses a
  // hand-stamped T4 key).
  // THE FINISH-STAMP EMIT LAW (retired lane law, 2026-11-15): the
  // serializer states every finish stamp the operator holds, on every
  // lane, and the serialized output composes GREEN through the real
  // walk + film action — the t4r arm mounts the post chain, so the
  // stamps it used to be stripped of now fire there. The one-owner
  // delete ride survives where it belongs: a base-carried stamp the
  // state explicitly cleared rides the merge-patch null ONCE.
  it("derived-t4r serialization carries every finish stamp and composes green (the retirement's positive proof)", () => {
    const t4rCalls = [{ text: LAWFUL_TEXT, start_frame: 0, end_frame: 90, image: "anchor.png" }]
    const base = { seed: 1, calls: t4rCalls, sr_switch: true, second_pass_enabled: true }
    // every finish pole stated: masters, switches, methods, models, targets
    const stamped = { ...hydrateLayerA(base as never),
      second_pass_enabled: true, sharpen_enabled: true, interpolate_enabled: true,
      sharpen_method: "rcas" as const, sharpen_strength: 0.5, sharpen_radius: 2, sharpen_threshold: 0.1, sharpen_iterations: 1,
      interp_model: "film_net_fp16.safetensors" as const, interp_multiplier: 2,
      sr_switch: true, sr_model: "seedvr2_ema_3b_fp16.safetensors" as const, sr_resolution: 1080,
      attention_backend: "pytorch attention" as never,
    }
    const saved = serializeLayerA(stamped, base) as Record<string, unknown>
    // THE RECEIPT: every stated finish stamp rides the saved doc.
    expect(saved.second_pass_enabled).toBe(true)
    expect(saved.sr_switch).toBe(true)
    expect(saved.sharpen_enabled).toBe(true)
    expect(saved.interpolate_enabled).toBe(true)
    expect(saved.interp_multiplier).toBe(2)
    expect(saved.sr_resolution).toBe(1080)
    // the genuinely non-T4 truth rides: the seed, the geometry, the clock
    expect(saved.seed).toBe(1)
    // the serialized output composes AND fires through the real door —
    // walk the serializer's own output with the doc's guided call
    const g = new GraphBuilder()
    expect(() => instantiateAction(
      film,
      h3schemaFn({ ...saved, calls: t4rCalls }),
      WINDOW_MODEL, g, "run_serializer_t4r_fires",
    )).not.toThrow()
    const classes = new Set(Object.values(g.toJSON() as Record<string, { class_type: string }>).map((n) => n.class_type))
    for (const c of ["SeedVR2VideoUpscaler", "ImageSharpenKJ", "FrameInterpolate"]) {
      expect(classes.has(c), `${c} fires from the serializer's own saved doc`).toBe(true)
    }
    // and the one-owner delete: a base-carried stamp the state
    // explicitly cleared rides the merge-patch null ONCE
    const cleared = serializeLayerA(
      { ...hydrateLayerA(base as never), sr_switch: undefined, second_pass_enabled: undefined }, base)
    expect(cleared.sr_switch).toBe(null)
    expect(cleared.second_pass_enabled).toBe(null)
  })

  // THE R2 DOOR ARM (B1, journey-closure 2026-11-06 — the felt hop).
  // ONE LINE: "the studio's own emit composes on every lane it can
  // derive — the emitted key set is family-legal." For each derived
  // family (t4r / t4_open / t4_chain) the arm serializes the studio's
  // OWN state (a real keyframe/film/text doc carrying the Final Cut
  // post stamps), settles the payload the way the bench door settles
  // it (bench.ts's merge-patch: per key, null deletes), and drives
  // the SETTLED doc through the REAL estate walk —
  // CardRegistryService.phase1Card → prepareCardParams → admission →
  // the card's own def.schema walk → compose. On t4r the emitted key
  // set carries no T4_ONLY member (values die in the serializer; a
  // base-carried stamp the state cleared rides the null once and the
  // settlement deletes it) — the doc composes on its own lane. On
  // t4_open / t4_chain the same stamps ride AS VALUES and compose —
  // the law is family-conditional, never a blanket omission. This is
  // the exact pipeline the run press executes; the Final Cut arm
  // below pins the door's refusal voice, this arm pins the cure.
  it("the studio's own emit composes on every lane it can derive — the emitted key set is family-legal (the R2 door arm)", async () => {
    expect(svc, "the estate boot rode — the door arm runs against the real registry").toBeDefined()
    // a compose-legal probe (the carrier's own bounds — never the
    // contract wall's maximal fixture, whose width/steps junk would
    // refuse on bounds, not on family): the Final Cut pick's post
    // stamps, complete per chain
    const PROBE: Record<string, unknown> = {
      seed: 7, width: 768, height: 448, steps: 12,
      second_pass_enabled: true,
      sharpen_enabled: true, sharpen_method: "rcas",
      interpolate_enabled: true, interp_model: "film_net_fp16.safetensors", interp_multiplier: 2,
      sr_switch: true, sr_model: "seedvr2_ema_3b_fp16.safetensors", sr_resolution: 1080,
    }
    const LANES: Array<{ family: string, seats: Record<string, unknown>, residue: Record<string, unknown> | null }> = [
      // family, the state's doc seats, the base's Final Cut residue
      // (residue null = the stamps are the STATE's own, never residue)
      {
        family: "t4r",
        seats: {
          keyframes: [{ image: "anchor.png", frame: 0 }],
          calls: [{ text: LAWFUL_TEXT, start_frame: 0, end_frame: 90 }],
        },
        residue: { sr_switch: true, second_pass_enabled: true },
      },
      { family: "t4_open", seats: { calls: [{ text: LAWFUL_TEXT, start_frame: 0, end_frame: 90 }] }, residue: null },
      {
        family: "t4_chain",
        seats: { calls: [{ text: LAWFUL_TEXT, start_frame: 0, end_frame: 90 }, { text: LAWFUL_TEXT_CARRIED, start_frame: 90, end_frame: 158 }] },
        residue: null,
      },
    ]
    for (const { family, seats, residue } of LANES) {
      // the base: the saved doc (the seats + the Final Cut pick's
      // wire stamps where the doc was stamped before the family moved)
      const base: Record<string, unknown> = { ...seats, ...(residue ?? {}) }
      // the state: the probe's own post stamps + the doc seats; on the
      // t4r leg the D8 heal has already unstated the residue
      const state: Record<string, unknown> = {
        ...hydrateLayerA(base as never), ...PROBE, ...seats,
        ...(residue ? { sr_switch: undefined, second_pass_enabled: undefined } : {}),
      }
      const saved = serializeLayerA(state as never, base) as Record<string, unknown>
      // EVERY LANE keeps its finish chain now: the stamps ride AS
      // VALUES (or, where the state cleared a base residue, as the
      // delete-ride null — the one-owner law, never both).
      expect(saved.second_pass_enabled === true || saved.second_pass_enabled === null).toBe(true)
      expect(saved.sr_switch === true || saved.sr_switch === null).toBe(true)
      // THE BENCH SETTLEMENT (bench.ts's merge-patch, verbatim law:
      // per key, null deletes) — the view the run press actually reads
      const settled: Record<string, unknown> = { ...base }
      for (const [k, v] of Object.entries(saved)) {
        if (v === null) delete settled[k]
        else settled[k] = v
      }
      // THE REAL DOOR: prepareCardParams → board → admission → lane
      // gates → the card's own walk → compose. The refusal this arm
      // kills is the operator's verbatim brick ("card_compose phase 1:
      // ... unsanctioned inject keys") — a red here is the burn again.
      await expect(
        svc.phase1Card({ ...settled, card: "h3-timeline", model: "h3" }, "h3"),
        `${family}: the studio's own settled emit refuses at the real door`,
      ).resolves.toBeDefined()
    }
  })

  // THE FLIP WRITER ARM (B2, journey-closure 2026-11-06 — the commit
  // seam's own hop, walled at [2]→[4]). ONE LINE: "a pin added to a
  // Final-Cut-stamped doc commits a composing saved doc in the same
  // gesture." The gesture rides the REAL commit seam (useShownDoc —
  // the D8 reseat's one owner; the mount heal dissolved into it):
  // the commit derives the family over the post-gesture doc, sees
  // t4r, and unstamps the T4_ONLY residue in the SAME onSave — the
  // serializer's delete ride nulls each base stamp (B1's one-owner
  // law: the serializer omits the value side, the commit carries the
  // delete side). The settled doc composes through the REAL walk.
  // THE HONEST EDGE — never green: the doc a run reads before the
  // reseat half settles (the pin landed, the stamps still standing —
  // the strand the toggled-out world saves) refuses loud with the
  // operator's verbatim brick. The cure makes the GESTURE legal; it
  // never silences the door.
  it("the flip gesture: a pin added to a Final-Cut-stamped doc commits a composing saved doc KEEPING the stamps (retired lane law, 2026-11-15)", async () => {
    expect(svc, "the estate boot rode — the flip arm runs against the real registry").toBeDefined()
    // the base: a compose-legal t4_open doc legally carrying the
    // Final Cut post stamps AND the two always-emit poles the
    // studio's own first save writes into the stored base.
    const base: Record<string, unknown> = {
      seed: 7, width: 768, height: 448, steps: 12,
      second_pass_enabled: true, sr_switch: true,
      sharpen_enabled: false, interpolate_enabled: false,
      calls: [{ text: LAWFUL_TEXT, start_frame: 0, end_frame: 90 }],
    }
    expect(deriveWindowFamily(base)).toBe("t4_open")
    // THE PIN: base + the keyframe pin derives t4r with the stamps
    // standing — the doc a run reads now COMPOSES (the door honors
    // the stamps the gesture carried).
    const strand = { ...base, keyframes: [{ image: "anchor.png", frame: 0 }] }
    expect(deriveWindowFamily(strand)).toBe("t4r")
    await expect(
      svc.phase1Card({ ...strand, card: "h3-timeline", model: "h3" }, "h3"),
      "the pinned strand composes at the real door",
    ).resolves.toBeDefined()
    // THE FLIP GESTURE through the real commit seam: add the keyframe
    // pin (only the DOOR is a spy — the seat is live)
    const sent: Array<Record<string, unknown>> = []
    const mounted = renderHook(
      ({ stage }) => useShownDoc(stage, (p) => { sent.push(p) }),
      { initialProps: { stage: { id: "s-b2-flip", params: base } as unknown as CardStage } },
    )
    act(() => {
      mounted.result.current.updateKeyframes((prev) => [...prev, { image: "anchor.png", frame: 0 }])
    })
    expect(sent.length, "the flip gesture sent exactly one door write").toBe(1)
    const payload = sent[0]!
    // the SAME gesture carries the pin — and writes NOTHING over the
    // stored stamps (no reseat exists to null them; the arrival
    // fires them from the base row).
    expect(payload.keyframes).toEqual([{ image: "anchor.png", frame: 0 }])
    expect(payload, "the gesture never deletes a base stamp").not.toHaveProperty("sr_switch")
    expect(payload, "the gesture never deletes a base stamp").not.toHaveProperty("second_pass_enabled")
    // THE BENCH SETTLEMENT (the merge-patch law, per key null deletes)
    const settled: Record<string, unknown> = { ...base, keyframes: payload.keyframes as unknown[] }
    for (const [k, v] of Object.entries(payload)) {
      if (v === null) delete settled[k]
      else settled[k] = v
    }
    expect(deriveWindowFamily(settled)).toBe("t4r")
    for (const k of ["second_pass_enabled", "sr_switch"] as const) {
      expect(settled[k], `B2: "${k}" survives the flip settlement (the operator's state is never stripped)`).toBe(true)
    }
    // THE SAVED DOC COMPOSES: the settled doc rides the real door
    await expect(
      svc.phase1Card({ ...settled, card: "h3-timeline", model: "h3" }, "h3"),
      "the flip's settled saved doc refuses at the real door — the stamps must fire, not strand",
    ).resolves.toBeDefined()
  })

  // THE FINAL CUT BRICK (2026-10-16, journey audit 0be61df8 F1 —
  // the recipes audit's worst): the Final Cut recipe stamps
  // sr_switch; a one-call doc with a guide derives t4r; the walk
  // refuses the stamp. Two truths pinned at the seam: the DOOR
  // refuses (the compose's own voice — if the walk ever stops
  // refusing, this reds), and the STUDIO stops offering the row
  // (the omitRecipeRow gate — if the gate ever stops filtering,
  // this reds). A pick can never land what the compose refuses.
  it("the Final Cut stamp COMPOSES at the t4r door and fires the chain — and the studio's row gate offers it (retired lane law, 2026-11-15)", async () => {
    // the door's truth: a derived-t4r doc carrying the Final Cut
    // stamp's second_pass rail composes AND builds the post chain
    const g = new GraphBuilder()
    let refused: string | null = null
    try {
      instantiateAction(
        film,
        h3schemaFn({
          variant: undefined,
          calls: [{ text: LAWFUL_TEXT, start_frame: 0, end_frame: 90, image: "anchor.png" }],
          second_pass_enabled: true, sr_switch: true,
          seed: 1,
        }),
        WINDOW_MODEL, g, "run_finalcut_t4r",
      )
    } catch (e) {
      refused = e instanceof Error ? e.message : String(e)
    }
    expect(refused, `the Final Cut t4r pick composes — ${String(refused)}`).toBe(null)
    const classes = new Set(Object.values(g.toJSON() as Record<string, { class_type: string }>).map((n) => n.class_type))
    expect(classes.has("SeedVR2VideoUpscaler"), "the pick's sr_switch fires the upscaler on t4r").toBe(true)
    // THE ROW GATE (the film-only half): driven by the REAL served
    // spec over the DECL's own Final Cut row — the row is OFFERED on
    // the reference lane (its stamps are lawful there now); a
    // spec-less render omits nothing; a row with no film-only stamp
    // stays offered.
    const spec = await formSpecArm("h3")
    expect(spec, "the served form spec resolved (h3 boards the timeline card)").not.toBeNull()
    const servedRow = (spec as { variants?: Array<{ id: string }> }).variants
      ?.find((r) => r.id === "final")
    expect(servedRow, "the served spec carries the Final Cut variant row").not.toBeUndefined()
    expect(
      omitFilmRecipeRow(spec, servedRow),
      "the studio's row gate withholds the Final Cut row on the reference lane — its stamp is lawful now",
    ).toBe(false)
    expect(omitFilmRecipeRow(null, servedRow)).toBe(false)
    const cleanRow = (spec as { variants?: Array<{ id: string }> }).variants
      ?.find((r) => r.id !== "final" && !omitFilmRecipeRow(spec, r))
    expect(cleanRow, "the served spec carries a film-legal variant row").not.toBeUndefined()
    expect(omitFilmRecipeRow(spec, cleanRow)).toBe(false)
  })

  // THE SERVED-SURFACE LAW (2026-10-16, journey audit 89d325c0
  // finding 1 — the second-pass class, third direction): the two
  // arms above iterate hand lists (LAYER_A_ALL_KEYS here,
  // LAYERA_KEY_UNIVERSE in docHydrate) — so a schema row the panel
  // SERVES that neither list carries was invisible to every wall:
  // `duck_depth_db` and `ref_video_trims` rendered, accepted writes
  // through the panel's cast seam, and died at save for the row's
  // whole life. THE DERIVED ALARM: walk the DECL's own surface (the
  // same emitParamsSpec the first arm trusts) and demand every
  // served row is carried by SOME serializer — Layer-A emit, the
  // call-knob plane, or a NAMED exemption with a reason. A new
  // schema row with no seat reds HERE, at test time, before any
  // operator drags it.
  it("every SERVED schema row is carried by a serializer or a named exemption (no orphan rows)", () => {
    const carried = serializeLayerA(hydrateLayerA(populatedMax() as never))
    const emitted = new Set(Object.keys(carried))
    // FAMILY-NEUTRAL (the 2026-11-15 retirement): the emit law no
    // longer strips a finish key on any lane, so the maximal doc's
    // emitted set is the one carrier — a served row with NO carrier
    // is the orphan class, wherever it hides.
    // EXEMPTIONS, each with its law: rows the card declares but the
    // studio never authors on the Layer-A face.
    const EXEMPT = new Set([
      // THE TEXT PLANE (Layer B): the calls' prompt faces own these
      "prompt", "refs", "image", "last_frame",
      // THE STRUCT CARRIERS: other doc planes, never form rows
      "calls", "keyframes", "document", "k",
      // THE WALK-DERIVED SEATS: compose-side derivations, never authored
      "fps_seconds", "preset",
      // THE PER-CALL RECIPE ROW: recipe-level, the axis layer owns it
      "audio_mode",
      // length: CALL_KNOB_KEYS carries it (the span's per-call pin —
      // asserted by the arm below, listed here only for the error
      // message's clarity when reading failures)
    ])
    for (const key of SURFACE) {
      if (EXEMPT.has(key)) continue
      const carrier = emitted
      expect(
        carrier.has(key) || CALL_KNOB_KEYS.has(key),
        `served schema row "${key}" is carried by NO serializer — not serializeLayerA, not the call-knob plane, not exempt. This is the served-never-carried class: the panel renders it, writes die at save (the duck_depth_db / ref_video_trims burn, audit 89d325c0)`,
      ).toBe(true)
    }
  })
})
