// The h3 family's EXTEND renderer seat (the h3-timeline card's
// extend arm — the retired extend-video wrapper flow's emission,
// report dev_docs/audits/features/
// extend-video-flow-2026-11-12.md §3; the multi-window unification
// + N-window assembly, dev_docs/audits/features/
// multiwindow-unification-2026-11-12.md): MORE SECONDS of coherent
// motion appended to a prior clip — a fresh continuation, never a
// re-edit of what the clip already shows.
//
// THE EXTEND LAW (four clauses):
//  1. THE ANCHOR IS THE PRIOR CLIP'S LAST FRAME, TAKEN IN-GRAPH:
//     ImageFromBatch(priorFrames, batch_index:
//     LAST_FRAME_BATCH_INDEX) — a POSITIVE out-of-band index the
//     engine clamps onto the final row (min(shape−1, index), core
//     comfy_extras/nodes_images.py), landing on the last frame
//     under every engine build. The 2026-11-05 burn (operator:
//     "Extend is completely broken, it never starts with the last
//     frame of the last video") killed the FIRST cut's
//     batch_index −1: on the live estate the node slices
//     t[batch_index : batch_index+length] with no negative
//     normalization, so −1 yields t[−1:0] — an EMPTY batch — and
//     the AddGuide census law ("batches shorter than 5 frames use
//     only the first image") anchors NOTHING: the forced seam and
//     the r2v pixel anchor both rode a hollow image, and every
//     extension opened free-composed (the poncho-burn class, back
//     from the dead). No frame-count probe, no out-of-graph
//     extraction: the prior clip is read ONCE by the VHS loader
//     (force_rate 24 — the film clock), and its tail frame rides
//     BOTH the plan's picture_1 seat and the r2v
//     ref_images.ref_image_0 seat (the pixel anchor law,
//     actions.ts: cross-run continuity is the anchor).
//     The whole clip also rides ref_videos.ref_video_0 — the
//     repair's own identity-anchor precedent.
//  2. FRESH GENERATION, NOT A REFINE: every window generates at FULL
//     denoise under an all-white SolidMask (mask_meaning
//     'white = generate' — engine core, comfy_extras/
//     nodes_mask.py). Nothing is held: extended seconds are NEW
//     content, so the edit-latent pass contributes no held pixels
//     and the sampler starts from pure noise. This is the opposite
//     pole of the repair (partial denoise over held pixels) — a
//     repair that wanted new seconds would be this door instead.
//  3. THE PLAN IS THE SEAT'S OWN, NEVER A SOURCE RE-SLICE (the
//     multi-window cure, design §3): H3OneClickSwapPlan SLICES its
//     source by clip_seconds (scene detection + cuts) and a
//     non-empty plan_json_input OVERRIDES the literal — wiring it
//     would re-render the PRIOR's own timeline, the opposite of an
//     extension. The seat's literal shots rule; the plan node
//     contributes only engine-owned geometry (width/height/run_name).
//  4. THE LATENT-CARRY LAW (operator, 2026-11-12): windows after
//     the first ride the chain's own context lineage — ONE plan, N
//     shots, the policy's masked_av context (39f) carrying each
//     seam, LoopEnd top_level_requeue + the estate driver owning
//     continuation, ChainAssemble owning the in-chain seams (the
//     blend/overlap machinery the swap's films ride). THE INITIAL
//     BOUNDARY IS THE EXCEPTION: a raw prior has no latents, so
//     that one seam takes the pixel anchor (clause 1) and the join
//     by file — in-chain seams assemble in-chain; raw boundaries
//     join by file.
//
// THE SPOKEN LINE (F8, 2026-11-27 — the benchgen film's first
// block: "an extension cannot carry a spoken line"): the film lane's
// audio_clips rows were read by the film loop alone, so a
// continuation's appended seconds had no door to a pinned voice. The
// continuation's ONE window now carries the film lane's own law end
// to end — the rows parse through parseFilmMixClips, the lane law
// (chooseLaneClips) picks one row per class, laneStamps books the
// pin, the prompt rides the same sentences (lanePromptText: the
// words at the stamp's clock, the line's end stated, the row owns
// the words), the pins land on the window's latent after the forced
// seam (dialogue → sfx → music, the film loop's order), and the mix
// node overlays the rows over the appended seconds with the
// generated voice ducked under them. THE EXTENSION CLOCK: frame 0 is
// the appended seconds' first frame (the forced seam — the prior's
// last frame) at 24 fps; a row's start_frame counts from there, and
// a row that would start past or run past the delivered frames
// refuses loud (never a row cut mid-word at the join). The chain
// composes its body ONCE inside the loop and the plan carries
// prompts only, so rows ride a single window (≤ 362f); a longer
// continuation with rows refuses, naming the film door. Without
// rows the arm's graph is byte-frozen.
//
// THE WINDOW COMPOSITION DOOR: stated seconds ≤ one window (362f)
// land on the 22+17k grid verbatim (the single-window law). Beyond
// it, the door composes N uniform grid-legal windows under the
// policy's 39f context overlap — delivered = N·w − (N−1)·39 — and
// REFUSES LOUD when no composition delivers the stated frames
// exactly, naming the neighboring compositions (the single-window
// grid door's own posture; never a silent snap-up). The caller
// re-states the composition's delivered seconds: D frames
// round-trips D/24 → D exactly.
//
// Everything else rides the shared spine (chainEdit.ts
// renderMaskedEditChain — the 2026-11-12 unification) and the
// file-join primitive (actions.ts chainSaveBoundaries +
// concatSavedFilms).
import type { GraphBuilder } from '@melite/comfyui-card-kit/graph'
import type { H3Facts } from './actions.ts'
import { audioSliceSeat, chainSaveBoundaries, concatSavedFilms, filmJoinAudio, filmMixNode } from './actions.ts'
import { lanePromptText, speechLanguageOf } from './audioStamp.ts'
import { chooseLaneClips, computeFilmMix, laneStamps, parseFilmMixClips } from './filmMix.ts'
import type { FilmMixClipClass, LaneStamp } from './filmMix.ts'
import {
  assertGridLength, solveWindowComposition, CONTEXT_OVERLAP_FRAMES, GRID_MAX_FRAMES, LAST_FRAME_BATCH_INDEX, resolveCarryOverlap } from './timelineContract.ts'
import { outputNameTailOf } from './schema.ts'
export { solveWindowComposition, type WindowComposition } from './timelineContract.ts'
// the last-frame spelling re-exported from its ONE home (timelineContract —
// actions.ts reads it there too; the public face keeps this name)
export { LAST_FRAME_BATCH_INDEX } from './timelineContract.ts'
import { contexMaskedTarget, loadVideo, renderMaskedEditChain, resolvePlanTier, sheetRefSlots } from './chainEdit.ts'

/** The tail-frame picker's index: the boot census's OWN max for
 * ImageFromBatch.batch_index (16384 today — the wall derives it from
 * tests/walls/fixtures/object_info.boot.json, never a frozen literal).
 * A positive out-of-band index rides the engine's upper clamp
 * (min(shape−1, index)) onto the clip's FINAL row under every build;
 * the negative spelling slices empty on the live estate (the
 * 2026-11-05 burn — clause 1 above) and is banned family-wide. */
/** The extend entry's required seats (the reshoot/repair idiom: an
 * armed doc with an empty seat refuses loud naming the seat). */
const REQUIRED_SEATS = [
  ['source_clip', 'the clip whose seconds are extended — ONE staged leaf: the VHS loader + the core LoadVideo read it by staged name, and the timeline reads it back off the native VIDEO wire'],
  ['extend_prompt', 'the continuation text — MOTION+SOUND for the appended seconds (the R2V prompt seat; agent-composed, user-confirmed)'],
] as const

/** Reads one optional number seat: absent falls to the documented
 * default; a stated non-number REFUSES — a defaulting fallback would
 * swallow a bypassed door's wrong-typed value as a silent error. */
const statedNumber = (p: Record<string, unknown>, k: string, d: number): number => {
  const v = p[k]
  if (v === undefined) return d
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new Error(
      `h3-timeline extend: '${k}' is stated as ${JSON.stringify(v)} — a number seat carries a number (absent falls to ${d}); a wrong-typed value never silently defaults`,
    )
  }
  return v
}

/** Reads one required seat NARROWED by its own refusal — the seat
 * is a string or the door never composes (no fallback arm exists:
 * a validated seat re-read through a forgiving helper would be a
 * second, weaker validator below the law). */
const requiredSeat = (entry: Record<string, unknown>, seat: string, what: string): string => {
  const v = entry[seat]
  if (typeof v !== 'string' || v.trim() === '') {
    throw new Error(
      `h3-timeline extend: '${seat}' names no media — ${what}; an extend needs both seats bound (source_clip, extend_prompt)`,
    )
  }
  return v
}

/** The extend renderer: validates the bound entry, then composes the
 * fresh-continuation chain plus the join. Like the swap and repair,
 * the film path never reaches here (the card branches on a non-empty
 * extend bag and refuses a bag under an armed reshoot, replace, or
 * repair — one door per doc), and the emission ends in the
 * joined-film SaveVideo.
 * @param entry the extend mod's single bound entry
 * @param p the walked doc params (the lora mod bag + SLA/shift knobs
 * — the family plane this extension renders under)
 * @param facts the family's lane facts (unet off the DECL row)
 * @param g the run's graph builder
 * @param runId the run tree's id (the join prefixes ride it) */
export function renderH3Extend(
  entry: Record<string, unknown>,
  p: Record<string, unknown>,
  facts: H3Facts,
  g: GraphBuilder,
  runId: string,
): void {
  // THE RAIL ADMISSION LAW (friction-2-infra D-01): this arm derives
  // its own anchors (ref_image_0 = the prior clip's last frame,
  // ref_video_0 = the whole clip) and the chain spine reads exactly
  // one stated rail here — ref_images, the SHEET (P0-1: operator
  // 2026-11-08, "ref_mods and ref_images should appear the same to
  // the AI, they are input slots", wired at the first free slot
  // after the anchor). The FILM-lane rails ref_videos/ref_audios
  // reach no conditioning on this arm — the audit's silent-no-op
  // class — so they refuse LOUD here at the compose door, teaching
  // the recipe-of-record instead of dropping the rail silently.
  // (The audit's "ref_images is read by nothing" half was stale at
  // write time: P0-1 had landed the sheet seat a week earlier; the
  // correction rides this row's receipt.)
  const STATED_RAILS: ReadonlyArray<readonly [string, string]> = [
    ['ref_videos', 'motion guides'],
    ['ref_audios', 'voice references'],
  ]
  for (const [rail, what] of STATED_RAILS) {
    const stated = p[rail]
    if (Array.isArray(stated) && stated.length > 0) {
      throw new Error(
        `h3-timeline extend: ${rail} is stated (${what}) but the extend arm serves no such rail — its anchors are derived (ref_image_0 IS the prior clip's last frame, ref_video_0 the whole clip) and the one stated image rail it reads is ref_images (the identity sheet, slot 1 after the anchor); a stated ${rail} reaches no conditioning on this arm (the pixel-proven no-op class). The recipe of record: identity rides the prior clip itself (or the ref_images sheet), per-window pins ride the calls lane's keyframes, and motion/voice guides ride the film lane's windows. Leave ${rail} unstated`,
      )
    }
  }
  // NO FALLBACK READS: every required seat narrows through its own
  // refusal (a validated seat re-read through a forgiving helper is
  // a second, weaker validator below the law — a silent error). An
  // absent optional seat falls to its documented default; a STATED
  // seat of the wrong type refuses loud (the schema walk types every
  // lawful doc, so a wrong-typed value means a bypassed door).
  const sourceClipSeat = requiredSeat(entry, 'source_clip', REQUIRED_SEATS[0][1])
  const extendPromptSeat = requiredSeat(entry, 'extend_prompt', REQUIRED_SEATS[1][1])
  const seed = statedNumber(entry, 'seed', 0)
  const steps = statedNumber(entry, 'steps', 6)
  const overlapFrames = resolveCarryOverlap(entry)
  const resolution = resolvePlanTier(entry, p)
  const statedFrames = Math.round(statedNumber(entry, 'extend_seconds', 56 / 24) * 24)
  // THE COMPOSITION DOOR: one window keeps the landed grid law
  // verbatim; beyond it the solver composes N uniform windows and
  // refuses every non-exact landing by name. The solver ALWAYS
  // carries the policy's 39f overlap (every law-home pins 39 —
  // SKILL.md, the registry row, CONTEXT_OVERLAP_FRAMES, the refusal
  // text); the entry knob never rides seam math. A multi-window
  // extend under a knob ≠ 39 would compose exact-DELIVERY numbers
  // the chain then stitches at a different carry — the exactness
  // guarantee breaks silently — so it refuses loud instead (the
  // dsh-docs audit's MED-1).
  const composition = statedFrames <= GRID_MAX_FRAMES
    ? { windows: 1, windowFrames: assertGridLength(statedFrames, 'h3-timeline extend'), deliveredFrames: statedFrames }
    : solveWindowComposition(statedFrames, 'h3-timeline extend')
  if (composition.windows > 1 && overlapFrames !== CONTEXT_OVERLAP_FRAMES) {
    throw new Error(
      `h3-timeline extend: overlap_frames ${overlapFrames} — the multi-window composition law carries the policy's ${CONTEXT_OVERLAP_FRAMES}f context overlap (every law-home pins 39; the knob feeds only the single-window plan head); re-state overlap_frames 39`,
    )
  }
  const clipSeconds = composition.windowFrames / 24

  // ── THE WINDOW ROSTER (friction-2-infra D-03 R4b: extend had no
  // per-segment roster, so figure count and scale drift were
  // structurally unreachable — one prompt minted every window and
  // "the same girl twice at two scales" had no lever). The roster is
  // a TEXT seat, one prompt per line, exactly one line per composed
  // window; window i rides line i. ABSENT (or empty) the standing
  // law holds: the one extend_prompt serves EVERY window. A wrong
  // line count or a blank line refuses LOUD at this door, naming
  // both numbers — the exactness law's own voice. Per-window SEED
  // stays the engine's own derivation (base_seed + the chain's
  // per-window advance) — the roster is a prompt seat, never a seed
  // matrix. ──
  const rosterRaw = entry['window_prompts']
  if (rosterRaw !== undefined && typeof rosterRaw !== 'string') {
    throw new Error(
      `h3-timeline extend: 'window_prompts' is stated as ${JSON.stringify(rosterRaw)} — the roster is a text seat, one prompt per line; a wrong-typed value never silently reads as unbound`,
    )
  }
  let roster: string[] | null = null
  if (typeof rosterRaw === 'string' && rosterRaw.trim() !== '') {
    const lines = rosterRaw.split('\n').map((l) => l.trim())
    if (lines.at(-1) === '') lines.pop() // ONE trailing newline — the textarea's own artifact
    for (const [i, line] of lines.entries()) {
      if (line === '') {
        throw new Error(
          `h3-timeline extend: window_prompts line ${i + 1} is blank — every composed window needs its own prompt line; a blank line never silently falls to extend_prompt`,
        )
      }
    }
    if (lines.length !== composition.windows) {
      throw new Error(
        `h3-timeline extend: window_prompts states ${lines.length} ${lines.length === 1 ? 'line' : 'lines'} but the composition serves ${composition.windows} ${composition.windows === 1 ? 'window' : 'windows'} — one line per window (window i rides line i); leave window_prompts unstated and the one extend_prompt serves every window`,
      )
    }
    roster = lines
  }

  // ── THE SPOKEN LINE (header): the rows parse and judge HERE, at
  // the door that knows the composition ──
  const rowsRaw = p['audio_clips']
  if (rowsRaw !== undefined && !Array.isArray(rowsRaw)) {
    throw new Error(
      `h3-timeline extend: audio_clips is stated as ${JSON.stringify(rowsRaw)} — the rows are a list ({src, start_frame, dur_frames, text?, class?, in_frames?}); a wrong-typed value never silently reads as unbound`,
    )
  }
  const rows = parseFilmMixClips(rowsRaw ?? [])
  const delivered = composition.deliveredFrames
  if (rows.length > 0) {
    if (composition.windows > 1) {
      throw new Error(
        `h3-timeline extend: audio_clips states ${rows.length} row${rows.length === 1 ? '' : 's'} but ${statedFrames} frames compose ${composition.windows} windows — the chain composes its body once inside the loop and the plan carries prompts only, so a row's pin and words cannot be placed on one window of the chain; carry the rows in ONE window (extend_seconds ≤ ${(GRID_MAX_FRAMES / 24).toFixed(2)} s = ${GRID_MAX_FRAMES} f), or author the continuation as a film (calls + audio_clips)`,
      )
    }
    for (const [ci, row] of rows.entries()) {
      if (row.start < 0) {
        throw new Error(
          `h3-timeline extend: audio_clips[${ci}] (${row.cls}, src ${row.src}) starts at frame ${row.start} — start_frame counts from the appended seconds' first frame (0) and is never negative`,
        )
      }
      if (row.start >= delivered) {
        throw new Error(
          `h3-timeline extend: audio_clips[${ci}] (${row.cls}, src ${row.src}) starts at frame ${row.start} but the extension delivers ${delivered} frames — the row would place nothing; keep start_frame under ${delivered} or extend_seconds ≥ ${((row.start + 1) / 24).toFixed(2)} s`,
        )
      }
      if (row.dur > 0 && row.start + row.dur > delivered) {
        throw new Error(
          `h3-timeline extend: audio_clips[${ci}] (${row.cls}, src ${row.src}) ends at frame ${row.start + row.dur} but the extension delivers ${delivered} frames — the row would be cut mid-word at the join; extend_seconds ≥ ${((row.start + row.dur) / 24).toFixed(2)} s (one window ≤ ${(GRID_MAX_FRAMES / 24).toFixed(2)} s), shorten dur_frames, or move the row earlier`,
        )
      }
    }
    // EVERY ROW WINS A LANE OR REFUSES: a row too short to size a
    // conditioning slice would overlay a line the model was never
    // told to speak — the mouth still while the voice plays. The
    // film lane lets such a row ride overlay-only beside the window
    // that hears it; the extension's one window has no other window
    // to hear it, so the door refuses (the lane law judges; this
    // only reads its verdict).
    const lanes = chooseLaneClips(rows, 0, delivered, 0)
    for (const [ci, row] of rows.entries()) {
      if (row.dur > 0 && !Object.values(lanes).includes(ci)) {
        throw new Error(
          `h3-timeline extend: audio_clips[${ci}] (${row.cls}, src ${row.src}, ${row.dur} f) wins no lane — too short to size a conditioning slice; the row would overlay a line the model was never told to speak; lengthen dur_frames or drop the row`,
        )
      }
    }
  }
  const lineStamps: Partial<Record<FilmMixClipClass, LaneStamp>> = rows.length > 0
    ? laneStamps(rows, 0, delivered, 0, 24)
    : {}
  // THE PROMPT under the rows: the film lane's own assembly (the
  // words at the stamp's clock, the line's end stated, the sfx and
  // music fields, the no-speech indicator where no dialogue row
  // rides — the extension serves no ref-audios rail, so nothing else
  // carries speech). A <d> line in the seat under a dialogue row
  // refuses inside it (the row owns the words).
  const linePrompt = rows.length > 0
    ? lanePromptText(roster ? roster[0]! : extendPromptSeat, lineStamps, {
        speechLang: speechLanguageOf(p),
        hearsRefAudio: false,
        // the extension continues the source's MOTION from its last
        // frame — it inserts no still, so the mouth clause stands
        pictureHeld: false,
        where: 'extend',
        textSeat: roster ? 'window_prompts line 1' : 'extend_prompt',
      })
    : null

  // ── the staged media: the WHOLE prior clip on the VHS seat
  // (force_rate 24 — the one clock) and its LAST FRAME as the
  // in-graph anchor (a positive out-of-band index the engine clamps
  // to the final row — see LAST_FRAME_BATCH_INDEX) ──
  const [priorFrames, priorAudio] = loadVideo(g, sourceClipSeat)
  const lastFrame = g.node('ImageFromBatch', {
    image: priorFrames, batch_index: LAST_FRAME_BATCH_INDEX, length: 1,
  }).out(0)

  // ── THE SEAT'S OWN PLAN (clause 3): N continuation shots — the
  // literal rules, plan_json_input stays UNWIRED (the plan node's
  // source slicing is the swap's semantics, never a continuation's;
  // the cure for the re-slice bug the unification's survey found) ──
  const shots = Array.from({ length: composition.windows }, (_k, i): { id: string; prompt: string } => ({
    id: `extend-${i + 1}`, prompt: linePrompt ?? (roster ? roster[i]! : extendPromptSeat),
  }))
  const planJson = JSON.stringify({ shots })

  const { trimmed, assemblePath, planShape } = renderMaskedEditChain(g, {
    p, facts,
    clipSeconds,
    overlapFrames,
    resolution, seed, steps,
    roles: '',
    sourceClip: sourceClipSeat,
    windowStart: 0,
    picture1: lastFrame,
    srcFrames: priorFrames,
    srcAudio: priorAudio,
    planJson,
    planFromSource: false,
    denoise: 1,
    // THE LATENT-CARRY TERMINAL (clause 4): N ≥ 2 windows assemble
    // IN-CHAIN — ChainAssemble owns the seams under the policy's
    // overlap (fresh content's soundtrack assembles from the
    // checkpointed H3 sound); one window joins by file directly.
    assemble: composition.windows >= 2
      ? { audioSource: 'generated', filename: `${runId}/extend_chain` }
      : null,
    body: ({ cur, clip, vaeVideo, vaeAudio, mutedChainAudio, sliceAudio, refImages }) => {
      // The everywhere-generate mask: an all-white SolidMask sized
      // to the chain's own geometry (nothing held — extended
      // seconds are new content). `.out(0)`: a mask SEAT takes an
      // output LINK `[key, slot]` — a bare node handle serializes
      // `{"id": ...}` and the engine dies at reshape (the F10 burn,
      // 2026-11-12; repair.ts's GrowMaskWithBlur is the pattern).
      const whiteMask = g.node('SolidMask', {
        value: 1, width: cur.out(8), height: cur.out(9),
      }).out(0)
      // ── the fresh-continuation body: the anchor rides BOTH
      // reference seats — the last frame as the pixel anchor
      // (ref_image_0) and the whole clip as the motion identity
      // (ref_video_0), the swap/repair spine's own seats ──
      const r2v = g.node('MiniMaxH3ReferenceToVideo', {
        prompt: linePrompt ?? extendPromptSeat,
        width: cur.out(8), height: cur.out(9), length: cur.out(6),
        ref_image_size: 'match',
        clip, vae: vaeVideo, audio_vae: vaeAudio,
        'ref_images.ref_image_0': lastFrame,
        'ref_videos.ref_video_0': priorFrames,
        'ref_video_audios.ref_video_audio_0': mutedChainAudio,
        // THE SHEET (P0-1): the pixel anchor owns slot 0 — the
        // declared sheet follows (the seam pin below is untouched:
        // it rides the conditioning AFTER the r2v, not this slot).
        ...sheetRefSlots(refImages, 1),
      })
      const slice = g.node('H3SourceSlice', {
        source_fps: 24, crop: 'center',
        state: cur.out(0), latent: r2v.out(1),
        audio_vae: vaeAudio, source_frames: priorFrames, source_audio: sliceAudio,
      })
      const target = contexMaskedTarget(g, { vaeVideo, vaeAudio }, {
        frames: slice.out(0), audio: slice.out(1), mask: whiteMask, keepAudio: false,
      })
      // ── THE FORCED SEAM (operator's cure, 2026-11-05): the r2v
      // ref_image ride above is a SOFT prior — the model is free to
      // introduce new content in the appended clip's FIRST frame, and
      // the poncho burn did exactly that (a second figure at full
      // size on the first extended frame: a hard pop, no entry). Pin
      // the source's LAST frame at frame_idx 0 through the same
      // H3-native guide lane the reshoot pins its warp with
      // (MiniMaxH3AddGuide, one frame → guide_frames 1): the first
      // appended frame is then FORCED to be the clip's last frame,
      // so anything new must develop from it frame by frame instead
      // of appearing whole.
      const guided = g.node('MiniMaxH3AddGuide', {
        positive: r2v.out(0),
        vae: vaeVideo,
        latent: target,
        image: lastFrame,
        frame_idx: 0,
      }).out(0)
      // ── THE AUDIO-ONLY KEYFRAMES (F8): each row's slice pins into
      // the window's own AV latent at its generation-frame index on
      // the extension clock (frame_idx = start_frame), AFTER the
      // seam pin and in the film loop's lane order (dialogue → sfx →
      // music) — the model HEARS the take (the lip-sync mechanism:
      // the pinned audio latent rides its rows, the video generates
      // to match). The slice is the stamp's (laneStamps — the same
      // arithmetic the film loop books), the seat is the spell law's
      // (audioSliceSeat: a $spell rides the tensor slot, a path the
      // file node). ──
      let conditioning = guided
      for (const cls of ['dialogue', 'sfx', 'music'] as const) {
        const stamp = lineStamps[cls]
        if (stamp === undefined) continue
        conditioning = g.node('MiniMaxH3AddGuide', {
          positive: conditioning,
          latent: target,
          frame_idx: Math.round(stamp.delay_seconds * 24),
          audio_vae: vaeAudio,
          audio: audioSliceSeat(g, stamp.src, stamp.slice_start_seconds, stamp.slice_duration_seconds),
        }).out(0)
      }
      return { conditioning, targetLatent: target }
    },
  })

  // ── THE SHAPE-TRUE JOIN (the F34 cure, 2026-11-13; qa8
  // run-89976b95026b-8f22c399): the raw prior joins the chain's
  // output at the CHAIN PLAN'S OWN SHOT GEOMETRY — the plan node
  // derives the canvas from the SOURCE'S OWN FRAMES (its aspect)
  // under the stated tier, so an extension whose tier short edge
  // differs from the prior's own (the burn: a 1344×768 source under
  // the default 736p tier rendered the extension at 1280×736 and the
  // engine's concat refused `Expected size 768 but got size 736`)
  // aligns HERE instead of crashing mid-render. The canvas is read
  // off the plan's own width/height outputs — never assumed from a
  // declared width/height row — and nearest-exact keeps the align
  // pixel-verbatim when the plan canvas already equals the source's
  // own (the extension never rewrites history). ──
  const alignedPrior = g.node('ImageScale', {
    image: priorFrames,
    width: planShape.width,
    height: planShape.height,
    upscale_method: 'nearest-exact',
    crop: 'disabled',
  }).out(0)

  // ── THE JOIN (the file-join primitive; the initial raw boundary
  // is the exception the latent carry cannot cross — clause 4) ──
  if (assemblePath !== null) {
    // MULTI-WINDOW: the prior re-muxes at x0 (the join grammar needs
    // an output-dir file; the prior's frames + its own soundtrack
    // ride verbatim — the extension never rewrites history); the
    // ASSEMBLED extension rides the concat's append seat — an exact
    // saved-file path (ChainAssemble's video_path output, wired:
    // the DAG itself proves the assembly completed before the join).
    const priorCreated = g.node('CreateVideo', {
      images: alignedPrior, audio: filmJoinAudio(g, priorAudio), fps: 24, bit_depth: 8,
    })
    const priorSaved = g.node('SaveVideo', {
      video: priorCreated.out(), filename_prefix: `${runId}/x0`,
      format: 'mp4', codec: 'h264',
    }).out()
    const after = chainSaveBoundaries(g, [priorSaved])
    // THE OUTPUT-NAME FILE TAIL (2026-11-10): the delivered extend
    // film is BORN named (`extend_film_<slug>`) — x0/x1 parts stay
    // machinery prefixes (chain intermediates).
    concatSavedFilms(g, [`${runId}/x0`], after, `${runId}/extend_film${outputNameTailOf(p)}`, {
      append: assemblePath,
    })
    return
  }
  // SINGLE-WINDOW (the landed shape): both parts save at prefixes,
  // the boundary chain orders them, the concat joins, the container
  // delivers <runId>/extend_film.
  const newCreated = g.node('CreateVideo', {
    images: trimmed.out(0), audio: filmJoinAudio(g, trimmed.out(1)), fps: 24, bit_depth: 8,
  })
  const newSaved = g.node('SaveVideo', {
    video: newCreated.out(), filename_prefix: `${runId}/x1`,
    format: 'mp4', codec: 'h264',
  }).out()
  const priorCreated = g.node('CreateVideo', {
    images: alignedPrior, audio: filmJoinAudio(g, priorAudio), fps: 24, bit_depth: 8,
  })
  const priorSaved = g.node('SaveVideo', {
    video: priorCreated.out(), filename_prefix: `${runId}/x0`,
    format: 'mp4', codec: 'h264',
  }).out()
  if (rows.length > 0) {
    // THE MIXED EXTENSION (F8): the film tail's own law over the
    // appended seconds — ONE MeliteFilmAudioMix reads the saved x1
    // file as the generated track (strictly after its boundary),
    // overlays the rows at their extension-clock seats, ducks the
    // generated voice under them (the manifest's spans, the F11
    // ghost hold included — one window, the row's end stated), and
    // the mixed stem muxes into x1m: the saved x1 decodes back
    // CPU-side (MeliteConcatVideos — frames and fps at the file's
    // own clock, the join law's reader) under the mix's audio. The
    // prior joins the MIXED file by the concat (x0 + x1m) — the
    // prior's own soundtrack rides verbatim, the extension carries
    // the mix, and no audio concat lives in-graph (Layer C owns the
    // mix; the container mux is CreateVideo's).
    const after = chainSaveBoundaries(g, [newSaved])
    const manifest = computeFilmMix({
      spans: [{ start: 0, end: delivered }],
      clips: rows,
      windowSecs: [delivered / 24],
      fps: 24,
      duckDb: p.duck_depth_db as number | undefined,
    })
    const mix = filmMixNode(g, manifest, rows, [`${runId}/x1`], after, 24)
    const decoded = g.node('MeliteConcatVideos', { videos: `${runId}/x1`, after })
    const mixedCreated = g.node('CreateVideo', {
      images: decoded.out(0), audio: mix.out(0), fps: decoded.out(2), bit_depth: 8,
    })
    const mixedSaved = g.node('SaveVideo', {
      video: mixedCreated.out(), filename_prefix: `${runId}/x1m`,
      format: 'mp4', codec: 'h264',
    }).out()
    const after2 = chainSaveBoundaries(g, [mixedSaved, priorSaved])
    concatSavedFilms(g, [`${runId}/x0`, `${runId}/x1m`], after2, `${runId}/extend_film${outputNameTailOf(p)}`)
    return
  }
  const after = chainSaveBoundaries(g, [newSaved, priorSaved])
  concatSavedFilms(g, [`${runId}/x0`, `${runId}/x1`], after, `${runId}/extend_film${outputNameTailOf(p)}`)
}
