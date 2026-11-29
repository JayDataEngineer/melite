---
name: reshoot
description: "Camera re-shoot on the h3-timeline: seat a source clip plus one camera intent (orbit/tilt/dolly/zoom/pan) on the reshoot mod bag; the official comfy-reshoot chain reprojects the scene from MoGe metric depth and H3 re-renders it from the moved camera (warp guide + the CrossView LoRA, trigger `crossview`). Mod-bag door — NOT a fresh regen and NOT the edit bag's identity pass."
genre: video
---

# Reshoot (camera re-shoot) — SPEC

> The chain composes per the family
> renderer (`models/h3` reshoot.ts): core LoadVideo →
> CrossViewPrepareClip (24 fps + H3 grid snap) → MoGe metric
> geometry → ONE CrossViewWarp; the prepared clip rides the r2v
> reference seat, the warp pins through MiniMaxH3AddGuide, and the
> CrossView LoRA (trigger `crossview`, 0.8–1) loads on every
> window's model. Prose never overrides the loaded bundle: the
> fields below are quoted off the card's served reshoot kind.
>


## What it is (and is NOT)

A camera re-shoot: the SAME scene, viewed from a MOVED camera. The
official chain (Comfy-Org's comfy-reshoot reference app, the verified
mainstream implementation) reprojects the scene: MoGe-2 estimates
METRIC depth with intrinsics, CrossViewWarp reprojects it under the
new camera pose, the warp guides H3 through its native
reference+guide seats while the original clip anchors
appearance/identity, and the CrossView LoRA makes the model follow
the moved view. ITS UNIT IS THE FILM'S WINDOWS: the patch rides
every generation window the doc declares (applyH3Reshoot is a
model-patch seat on each window's model pre-scheduler), so a long
reshoot is NEVER one long call — break the film into its tiled
windows (the timeline's own window/seam rules) and the reshoot
carries each window's seams.

It is NOT:
- **a fresh regen** — re-rolling the same shot is a new seed on an
  ordinary film run; reshoot MOVES the camera, it does not re-roll;
- **the edit bag's identity pass** — an anchored edit swaps a
  person (a different render branch with its own terminal); reshoot
  augments the normal film:
  calls, windows, and audio compose exactly as before, every window's
  model stack just renders from the moved camera.

One door per doc. The served roster is TWO doors:
- **edit** (`params.edit`) — the mask × anchors × denoise matrix. The
  legacy names (replace, repair, extend, refine, upscale) are its
  preset CELLS, not doors; a legacy spelling resolves into the ONE
  bag at the compose door (one entry; two armed legacy arms refuse).
- **reshoot** (`params.reshoot`) — this door.

Edit and Reshoot armed in the SAME doc refuse loud: the edit branch
returns before the film action, so an armed reshoot under it would be
silently dropped — pick one door and empty the other.
THE LORA BAG IS NOT AN ARM: `loras` is the co-arming rider and it
COEXISTS with any armed arm — it never disarms a pair (the lora
plane rides every arm).
(Armed = the bag is PRESENT and non-empty; an absent or empty
`reshoot` bag is an unused arm — the film composes exactly as
before, byte-identical.)

## The flow (bind, confirm, press)

1. **Compose the film as usual.** `calls`, audio, windows — the
   ordinary h3-timeline doc. Reshoot changes where the camera sits,
   not what the film is.
2. **Arm and bind.** Seat ONE entry on the `reshoot` mod bag:
   `params.reshoot = [entry]` — never flat (a flat `reshoot_clip`
   or `reshoot_orbit` beside the doc refuses as unknown param(s)).
   The entry's `source_clip` (the video whose scene the new camera
   views; its soundtrack does NOT carry over — the film doc's own
   audio lanes still work) is required: a present-but-clip-less
   entry refuses LOUD naming the seat — the arm never silently
   disarms.
3. **Set ONE camera intent.** The entry fields (the card's served
   ranges, tested guidance):
   - `region_prompt` ("", empty = no aim) — the free-text SAM3
     subject the camera anchors to ("her face", "the clock"). Stated,
     the card tracks it across the clip and the orbit circles
     IT (a push-in lands it framed) — a close-up is a press, not a
     pan guess. The default empty seat keeps the explicit-pivot
     posture (no tracking subgraph, byte-identical graph).
   - `detection_threshold` (0–1, 0.5) — the SAM3 aim-tracker
     threshold (the edit verb's own seat): lower finds more,
     noisier; higher only the confident. Tune down for thin or
     occluded subjects.
   - `orbit` (±180, −30) — orbit left/right. The default is the
     official comfy-reshoot app's own slider value; ±45° tested, past
     90° the hidden side is invented.
   - `tilt` (±90, +20) — raise/lower the camera. The default is the
     app's own slider value; looking up is the weak direction — keep
     above about −20°.
   - `dolly` (0.1–3, 1.0) — distance; below 1 dollies in,
     above 1 pulls back (pulling back reveals more invented area).
   - `zoom` (20–120, 50) — lens FOV; change it when the
     clip is clearly wide-angle or telephoto.
   - `pan` (−1–1, 0) — framing shift without camera motion;
     rescues a clipped head.
   - `strength` (0.8–1, 0.8) — the CrossView LoRA's strength, the
     official tested band; the field admits NOTHING below 0.8
     (under-band the warp is followed less and the model's own prior
     rebuilds the frame — the anime drift); push
     toward 1 when the shot ignores the camera move.
   - `depth_ratio` (1.5–1000, 6) — scene depth: 2.5–4
     close-up faces, 4–8 mid shots, 8–16 deep/wide scenes.
   - `smooth_depth` / `invert_depth` (false) —
     depth postures; smooth trades a little sharpness for cleaner
     disocclusion holes, invert only if the render looks
     inside-out.
   Out-of-band dials refuse LOUD at the compose door (ahead of the
   engine, never a widget 400). Untouched dials are the OFFICIAL app's
   pose (−30° orbit, +20° tilt) — never the identity camera: the
   CrossView pack documents a near-zero pose as the one its LoRA
   misbehaves on ("avoid near-zero angles — the warp is almost
   identical to the source"), so a pose with |orbit| and |tilt| both
   under 5° refuses at the compose door.
   The chain itself is the reference app's graph, ported line for
   line (Comfy-Org/comfy-reshoot, `workflows/generate.api.json`): the
   RAW warp — magenta disocclusions and all — pins through
   `MiniMaxH3AddGuide` at frame 0 as the geometric prior, the
   PREPARED source clip is `ref_videos.ref_video_0` as the
   appearance/identity prior, and nothing fills the holes.
4. **Confirm.** Show the bound clip, the camera intent in words
   ("orbit 30° right, dolly to 0.8"), and that the edit arm is empty.
   THE LANE CLAUSE: that wait is chat-lane law — on a headless
   commission the brief IS the confirmation (state the values in
   the run record, then execute; never stall a commission waiting
   for a watcher who isn't there).
5. **Press.** The user presses Run. Browser/chat agents never
   execute — the run starts at the user's Run press, never yours.

## What the run writes (the witnesses)

The chain saves TWO supporting stills beside the film, under the run
tree at `h3-film/`:

- `<runId>/reshoot_warp` — ONE frame only: the raw warp plate the
  guide pins (`ImageFromBatch` batch_index 0, length 1 — the exact
  frame `MiniMaxH3AddGuide` reads at 0; the one-frame selector is
  walled — this plate never becomes a per-frame dump).
- `<runId>/reshoot_orbit` — the camera gizmo (the orbit view), the
  operator's visual check that the pose is what was authored.

Both are WITNESSES, not deliverables: the film is the deliverable, and
the run's poster/tile is taken from the video (a witness plate carries
the raw magenta disocclusions the film itself resolves away).

## The promoted tail (a render step, not footage)

A re-shoot authored as ONE call plus clips is PROMOTED to the film
path: the card appends a **51-frame silent tail** after the sole call
(the smallest grid-legal carried window; the run status voices it —
*promoted: appended 51 f silent tail*). The tail exists so the single
call tiles into a film the mixer can lay audio over.

Its PICTURE is unusable as footage: the tail's frames are the last
re-shot frame carried forward with the bake's character sheet
double-exposed over it — a faint figure standing in the room, a face
panel translucent over the subject. So the deliverable cut is frames
`0 … N−1`, where `N` is the authored call's `end_frame`; read `N`
from the authored call, never from the film's duration.

## The twin figure (the source's own figure rides the warp)

The warp guide is the SOURCE'S OWN PIXELS seen from the moved camera.
The subject's source figure is scene content to that warp, so it is
carried into the re-render's background — and nothing in the chain
knows that the figure the re-render draws large and the figure the warp
carries are one person. So a re-shoot TWINS the subject whenever they
stand in the wide: the close-up is drawn as asked, and the source wide's
own figure of them stays at their true seat behind it — the same hair,
wardrobe and bearing, for the whole window. A subject who SITS where the
re-render puts them shows no twin: the source figure lies under the
re-drawn one.

The measured cure is a TIGHTER LENS. `zoom` is the lens field of view
(20–120, 50 = normal), so a telephoto `zoom 28` crops the source figure
out of the moved camera's frustum and the re-shoot carries no twin
(measured on four re-shoots; lips, wardrobe and hair held). The cost is
the framing: the tighter lens reshapes the shot to fit the cure, and
whether a given window twins is learned by pressing it. So the check is
the BACKGROUND, not the face: read the frame's left and right thirds at
a crop before judging the face — a whole-frame sheet shows a 60-px
figure as 27 px. Masking the subject's source figure out of the warp
guide is the engine's cure (the same inpaint class as disocclusion
holes), not the card's.

## A moving subject: keep the camera on the source's side

The re-render follows the SOURCE camera's own view of that scene. Carried
round a subject who moves, the reprojection turns their travel into depth
the re-render does not draw: a 150° orbit on a window where the boy
steps out of his seat and walks toward the camera came back as a clean
frontal close-up at his desk, background unchanged for the whole window —
the walk missing, no twin. The SAME source window re-shot with the camera
on the source's own side (`orbit −30, tilt 20, zoom 70`, a push, no
orbit round the subject) followed the walk frame for frame: walking
toward the camera from the start, past it late in the window, the aisle
empty to its end.

THE LAW: a re-shoot of a window where the aimed subject travels more than
about a third of the frame keeps the camera on the source's own side —
|orbit| ≤ 45 — and a large orbit (the 150° class) is for a subject who
stays in one place. A departure or arrival that crosses the frame is
often better left to the wide that carries it and to the close-ups on
either side.

## Your rows are mix-only (the mouth follows the source clip)

A re-shoot is conditioned on the SOURCE CLIP, not on the words: the
re-render inherits the clip's own performance, so the mouth moves on the
source window's words and not on the rows this press carries. The card
also saves each window's clip BEFORE the mixer lays the rows, so a
window's own track is the model's own performance — its room-tone bed
and its own rendition of every voice. The rows on a re-shoot press are
MIX-ONLY: they lap over the picture (the carry row's audio stamp and,
optionally, the line over it) and they RETIME NOTHING.

So a talking re-shoot is in sync exactly where its source window
performs that line on the words; where the source performs late, every
re-shoot of it is late by the same frames. Read the source window's own
sync before pressing one, and cure a late source in the A film's MIX (a
re-run of the mixer with that one row moved onto the performance), never
with a row added to the re-shoot press. A dialogue lane that conditions
the framed subject's mouth is the engine-side change, owed.

## How short a window can be

The camera guide needs a floor: `crossviewGuideSeconds` derives the
prepare clip's duration from the SHORTEST window at 24 fps and REFUSES
at COMPOSE below **24 frames (1 s)** — a shorter window cannot carry the
camera. In practice author a re-shoot call on a ≥ 39-frame window
(a window of at least 1.625 s at 24 fps): the 22-frame minimum
first-window span snaps below the floor and refuses, while a normal
90-frame window (3.75 s) is the measured shape.

## Companion surfaces

- `cinemadir` composes camera-language films — its keyframe plates
  (e.g. an orbit mid-plate) pair with a reshoot's move.
- Geometry cost is paid ONCE per run (the chain builds one shared
  prepare + MoGe + warp; every window consumes the same handles) —
  multi-window films do not multiply the geometry bill.
