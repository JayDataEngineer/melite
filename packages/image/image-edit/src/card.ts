// Tier 3 — the image-edit card (the image_edit renderer port).
// The anchored edit lane: loaders → lora stack → text pair → per
// -slot LoadImage anchors → TextEncodeQwenImageEditPlus pair →
// EITHER VAEEncode (the anchor itself) → KSampler → VAEDecode →
// SaveImage, OR — with input_mask stated under mask_mode
// crop_stitch — the region arm (SEGS → DetailerForEach
// crop/edit/paste → SaveImage), both under "<runId>/edit"
// (the lane-local prefix — NOT image-gen's /gen). Creation order IS node-id order.
//
// SURFACE (core + Loras/MaskMod absorption;
// model.defaults ride the service cascade, never the schema).
// Purge S-decls: the referee is deleted — the schema below IS the
// declaration (its knob set was verified 19/19 against the retired row).
// Defaults ride-the-model (the image-gen P2 precedent): a ABSENT
// default is a bare atom (no .default()), and compose reads the key
// with `?? ''` / `?? []` normalization — never a TS-pinned ''/0/[].
//
// WIRING (kit: imageEdit over render-kit.ts — loadTextPair,
// decodeSave, stackLoras): the lane reads ONE ordered list —
// input_images verbatim, else the legacy merge (image1 the anchor,
// then image2/image3, then the reference_images stack) — and
// maps it per lane: 2.1 contiguously onto the encoder's
// images.image_2+ autogrow slots, in order (the node opens inputs
// as filled, up to 16; the form's add-cell IS that UX). NOTE the
// one renumber: pre-unification 2.1 drafts with a STACK mapped it
// at image_4+ (named slots reserved 2/3); the unified order maps
// contiguously from image_2, so stacked 2.1 graphs re-compose to
// new slot keys — legacy-only drafts are unaffected.
// use_stock_
// nodes rides inert both ways: this plane builds the stock graph and
// nothing else (the stock-only verdict below), so true asks for
// exactly what it gets and false's patches can never trigger (every
// patch trigger refuses). Everything else that would change the
// graph (double_reference's second
// encode, the outpaint pad chain, the
// mask prep/region flow) REFUSES field-named instead of silently
// plain-editing (the retired python MOD FIRING LAW, ported 1:1 —
// admission is the surface, firing is compose's call).
import type { Context } from '@melite/comfyui-card-kit/card-definition'
import z from '@deepseek-ai/schemastery'
import { finalizeImageEdit, impactArmNames, orderedInputImages, refuseImageEditFiring } from '@melite/comfyui-card-kit'
import { ComfyUIServiceFace } from '@melite/comfyui-card-kit/service-faces'
import type { ModelFacts } from '@melite/comfyui-card-kit/facts'
import type { GraphBuilder } from '@melite/comfyui-card-kit/graph'
import { SAMPLERS, SCHEDULERS } from '@melite/comfyui-card-kit/vocab'
import { promptPairExtra, samplingExtra, seedExtra } from '@melite/comfyui-card-kit/fields'
import { declaredAction, instantiateAction } from '@melite/comfyui-card-kit'
import { bag } from '@melite/contracts/extraKeys'
import { callableSchema, gatedResolve } from '@melite/comfyui-card-kit/admission'
import { MASK_RIDERS } from '@melite/comfyui-card-kit/pack-fields'
import { detectorProvisions, editSeats, primeFamilySeats, seatOf } from './family-seats.ts'

// THE STACK CAP (the max_images law — the card RIDES the models'
// DECLs, never a hardcoded count): the roomiest boarded lane's
// total image inputs, anchor included. A PRESENT boarded family
// WITHOUT max_images breaks card registration LOUD (fail-loud over
// the degenerate 1 — a missing cap is a DECL bug, and the
// degenerate floor would silently disagree with the lane's narrow
// end). The DECLs arrive through the seat loader
// (src/family-seats.ts — the plugin law: a pruned lane package
// costs only its own seat and its own contribution to the cap; ALL
// lanes pruned leaves the degenerate floor 1 and the compose door
// refuses everything, loud, by name).
export const declCap = (d: { id: string; lane_inputs?: Record<string, unknown> }): number => {
  const v = d.lane_inputs?.max_images
  if (typeof v === 'number' && Number.isFinite(v) && v >= 1) return Math.floor(v)
  throw new Error(`image-edit card: boarded family '${d.id}' declares no lane_inputs.max_images (the max_images law — the node's own image-input count)`)
}
const EDIT_LIST_CAP = Math.max(1, ...editSeats().map((seat) => declCap(seat.decl)))

export const schema = z.object({  // CARD-OWNED SURFACE ONLY (2026-09-08, the 1:1 port): declaration
  // order = the field order. image1 IS THE PLAIN ANCHOR (2026-09-21,
  // the 2.1 rework: the anchor is card-owned so
  // every edit lane admits it; the region knobs stay mod-owned,
  // the admission union serves every lane).
  // Remaining mod-owned knobs (outpaint_*; loras;
  // mask/
  // mask_*) live in mods/{loras,mask}.ts registering
  // through ctx.comfyui.registerMod (the _absorb_models
  // interlock). Schemastery passes unknown keys through, so
  // compose still reads p.image1/p.loras/... — validation of
  // required anchors stays in compose (the gate below), exactly
  // the split: the mod declares the editor surface, compose
  // owns firing. ONE EXCEPTION (the mask-seat gate key,
  // 2026-10-09): input_mask is ALSO declared below as a hidden
  // validation-only key — the flow contract gate reads the card's
  // own carrier only (packs register after cards, so absorbed
  // mod fields can never satisfy it), and the mask→edit flow
  // seat must name a carrier key. Hidden = unserved: no form
  // row (the mask pack owns the visible Region Mask row), no
  // tool param — the seat lives on flowKinds.inputs alone.
  // THE ONE LIST (the operator's merge, ordered three times, landed
  // 2026-10-10): input images and reference images are ONE concept —
  // the node's own image_1..image_N slots, position 0 = the image
  // being edited, the rest = references the prompt cites as
  // <image2>, <image3>… ONE visible face speaks it. The legacy
  // spellings (image1 the anchor, image2/image3 the numbered slots,
  // reference_images the stack) stay DECLARED hidden:true —
  // validation-only aliases merging into the SAME ordered list
  // (anchor first, numbered next, stack after) so old drafts, flow
  // edges, and spells keep validating and recompose byte-stable —
  // but no face offers them: never a form row, never a picker seat.
  input_images: z.array(z.string()).description("Input Images").default([]).extra('extra', bag({ order: -1, group: "input", width: 1, zone: 'inputs', wtype: 'image_list', max_stack: EDIT_LIST_CAP, serveDefault: true, tooltip: 'Ordered input images — the FIRST is the image being edited; the rest are references the prompt can cite as <image2>, <image3>… in order. Capacity follows the boarded model; more than it admits refuses loudly.' })),
  image1: z.string().role('path').description("Input Image").extra('extra', bag({ hidden: true })),
  image2: z.string().role('path').description("Image 2").extra('extra', bag({ hidden: true })),
  image3: z.string().role('path').description("Image 3").extra('extra', bag({ hidden: true })),
  reference_images: z.array(z.string()).description("Reference Images").extra('extra', bag({ hidden: true })),
  // THE MASK-SEAT GATE KEY (2026-10-09 — the gap the operator's
  // rework caught: the mask card's seg producer had no seat on
  // this card, so mask→edit could not wire). input_mask's VISIBLE
  // face stays mod-owned (the mask pack's Region Mask row); this
  // hidden carrier key exists ONLY so the flow contract gate (the
  // card's own carrier — packs compose after cards) admits the
  // input_mask: 'seg' seat below. Hidden = unserved: never a form
  // row, never a tool param — one concept, one visible name.
  input_mask: z.string().role('path').description("Region Mask").extra('extra', bag({ hidden: true })),
  prompt: z.string().description("Prompt").extra('extra', bag(promptPairExtra().prompt)),
  negative_prompt: z.string().description("Negative Prompt").extra('extra', bag(promptPairExtra().negative_prompt)),
  // WIDTH/HEIGHT (the ground-truth cure, 2026-11-12, retiring the
  // resize order): a stated pair (match OFF) SIZES THE RENDER — the
  // encoder processes references at a matched pixel budget
  // (round32·sqrt(w·h), clamped to the node's working band) and the
  // sampler renders an exact empty latent at w×h; the delivered
  // frame IS the rendered frame, no post-decode ImageScale. With no
  // stated pair (match ON, default) the lane samples the encoder's
  // own anchor-sized latent (the 2026-11-08 law, intact on that
  // arm). Never a default — no geometry prefills. The match toggle
  // owns the door: ON (default) keeps the source's frame and a
  // stated axis refuses field-named with the flip in the voice; OFF
  // gates these two rows into the form (the numbers appear exactly
  // when the switch flips) and demands BOTH axes — integers,
  // >= 16px (the input-prep laws).
  width: z.number().step(1).description("Width").extra('extra', bag({ order: 1, group: 'resolution', columns: 3, width: 1, zone: 'params', visible_when: 'match_input_resolution=false', tooltip: 'The deliverable\u2019s width in pixels (SET ONLY when Match Input Resolution is OFF — the form hides this until the switch flips; the agent face refuses it while match stays ON). The geometry sizes the render: the encoder conditions references at a matched pixel budget (round32\u00b7sqrt(w\u00b7h)) and the sampler renders the exact w\u00d7h latent — the delivered frame IS the rendered frame, never a post-decode resize. State height too.' })),
  height: z.number().step(1).description("Height").extra('extra', bag({ order: 2, group: 'resolution', columns: 3, width: 1, zone: 'params', visible_when: 'match_input_resolution=false', tooltip: 'The deliverable\u2019s height in pixels (SET ONLY when Match Input Resolution is OFF — the form hides this until the switch flips; the agent face refuses it while match stays ON). The geometry sizes the render: the encoder conditions references at a matched pixel budget (round32\u00b7sqrt(w\u00b7h)) and the sampler renders the exact w\u00d7h latent — the delivered frame IS the rendered frame, never a post-decode resize. State width too.' })),
  // THE MATCH TOGGLE: ON (default) delivers at the source's own
  // anchor-sized latent — byte-stable with every draft before the
  // cure; OFF exposes width/height (the stated pair sizes the
  // render itself). No geometry prefills; the form states it or
  // the run matches source.
  match_input_resolution: z.boolean().description("Match Input Resolution").default(true).extra('extra', bag({ order: 0, group: 'resolution', columns: 3, width: 1, zone: 'params', tooltip: 'ON (default): the deliverable keeps the source\u2019s own resolution. OFF: state Width/Height below \u2014 the stated pair sizes the render itself (the sampler renders the exact w\u00d7h latent; the delivered frame IS the rendered frame, no post-decode resize).' })),
  seed: z.number().description("Seed").step(1).default(-1).extra('extra', bag(seedExtra({ order: 4, group: 'sampling', width: 1, zone: 'params' }))),
  // RIDE-THE-MODEL (operator catch e, 2026-09-22): steps/cfg carry
  // NO schema default — a default here is one lane's recipe served
  // as universal. The family DECL owns them through the service
  // cascade, variant-class (the 013 edit-steps-envelope cure: each
  // variant row's resolver_defaults carries its own steps+cfg — no
  // single 25/1 recipe over every lane), and the served tool face
  // advertises none.
  steps: z.number().description("Steps").min(1).max(50).step(1).extra('extra', samplingExtra('steps')),
  cfg: z.number().description("Guidance Scale").min(0.1).max(10).step(0.1).extra('extra', samplingExtra('cfg', { tooltip: "Qwen-Image-Edit uses low CFG (flow-matching); leave unset — the model's own recipe is the default." })),
  sampler: SAMPLERS.description("Sampler").extra('extra', samplingExtra('sampler')),
  scheduler: SCHEDULERS.description("Scheduler").extra('extra', samplingExtra('scheduler')),
})

const schemaFn = callableSchema(schema)

// THE BOARDING (2026-09-21, the naming law; order flipped 2026-09-22,
// operator catch e): the card names its LANES — the family ids name
// models+versions, never operations. 2.1 IS THE DEFAULT (first =
// the tool's defaultModel, the GUI enum's head, discovery's face):
// it is the LATEST lane and the one whose weights this box ships.
// 2.1's edit arm branches by lane_inputs.text_encode_node.
// (2026-11-09: the backup edit-checkpoint lane was removed at the
// operator's order — the model was too old; the boarded roster is
// the two living lanes.)
// THE IDS ARE THE LITERAL SPELLING (the card audit's M1, seated):
// a boarded id is the family DECL's own (the seat loader keys the
// table by DECL id), so a rename breaks the family-coverage wall
// on the dev tree with every runtime green. The DECLs arrive
// through the guarded seat loader (src/family-seats.ts — the
// plugin law: a pruned lane package costs only its own seat and
// the compose door refuses it, loud, by name).
export const BOARDED = ['qwen-img-edit-21', 'fibo2-edit', 'h3-image-edit'] as const

/** The compose door (the atom vocabulary, stroke 3, seated — the
 *  L3 cure, 2026-11-16): a seated family composes through the
 *  atom's own declared segment — the card delegates, never authors
 *  nodes. Keyed by the OWNING FAMILY (model.family, never
 *  model.id: route addresses must land on their family's row,
 *  never a silent miss onto nothing). All three edit families
 *  declare the action id 'edit', so one seat read serves the
 *  dispatch. The every-address wall reads the seats directly: each
 *  served facts row's OWNING family must hold a live seat — an
 *  absent family refuses loud at this door. */
const composeFamilyAction = (
  p: Record<string, unknown>,
  model: ModelFacts,
  g: GraphBuilder,
  runId: string,
): void => {
  const seat = seatOf(String(model.family ?? model.id))
  if (seat === undefined) {
    throw new Error(
      `no declared action for family '${String(model.family ?? model.id)}' on the image-edit card — every boarded family (${BOARDED.join(', ')}) composes its own declared segment; this address owns none (a family package absent from the install refuses here, by name). State params.model (one of those families) on the stage to compose it (the bench gate refuses a familyless row at mint, naming bench + stage — this voice means the compose reached the engine without one).`)
  }
  instantiateAction(declaredAction(seat.decl, 'edit'), p, model, g, runId)
}

/** The identity rung (label/description — the authored prose the
 *  emitted tool row carries; the ring's spelling, stated once). */
export const identity = {
  label: 'Edit Image',
  description: 'Instruction-driven image editing — the edit_image interface card boarding three served LANES: qwen-img-edit-21 (the default — the cached-reference edit lane of the same 2.1 weights as the t2i sibling family), fibo2-edit (BRIA\'s licensed Fibo 2.0 model, the Comfy-Org repack — one TextEncodeFibo2 encoder conditioning both arms, dev/edit-turbo checkpoint pair, the encoder\'s own trained-size latent), and h3-image-edit (MiniMax\'s H3 image checkpoint — the same weights as the t2i sibling family; every stated image rides the conditioning as <Picture n> anchors, four-megapixel reference scaling, canvas from the anchor itself). The family names the model, the card names the operation. The surface scopes itself.',
  genre: 'image',
  icon: 'edit',
  principles: [
    'ONE ordered input list: input_images — the FIRST image is the one being edited, the rest are references the prompt cites as <image2>, <image3>…; image1/image2/image3/reference_images are hidden legacy aliases merging into the same list (anchor, numbered, then stack) so old drafts recompose byte-stable',
    'the list capacity rides each lane DECL\'s max_images (2.1: 16 total, fibo2-edit: 16 total — anchor included); a list past the lane cap refuses loudly, never drops quietly',
    'Qwen-Image-Edit uses low CFG (flow-matching) — the Guidance Scale slider tops out at 10.0',
    'Without a mask modifier, image editing is whole-image by default; a mask modifier opts into masked-region editing',
    'An input_mask alongside image1 in auto refuses field-named on every lane — state mask_mode crop_stitch for region work',
    'Masked region (crop_stitch) runs the generic region detailer instead, on both served lanes (2.1 rides its cache-wrapped model + encoder conditioning): region → SEGS → DetailerForEach crop/edit/paste — pixels outside the region never change; the region is the painted mask, or pick a detector (person/face/hand) and the Impact chain proposes it',
    'Region detail rides mask_detail_size (working size) + mask_denoise (rework strength); grow + context pad compose the region halo, feather blends the paste',
    'Mask prep (grow/feather/invert) rides in-graph ahead of the sampler; re-threshold has no node and refuses non-zero',
    'Iterate HERE, not in video — an edit costs seconds, a render minutes; name what changes, state the rest as unchanged',
    'THE GEOMETRY LAW: each lane edits where its own sampler can — the 2.1 lane at the ANCHOR (Match Input Resolution ON: the encoder\'s anchor-sized latent, any other size shifts the edit, the node\'s own law) or at the STATED CANVAS (Match OFF + both axes: an empty latent at that exact pair, the encoder\'s reference budget scaled to match — no resize tail, the delivered frame IS the rendered frame); fibo2-edit at its encoder\'s trained size, with the stated pair resizing the DELIVERABLE post-decode (lanczos, one artifact); the crop_stitch detailer owns the crop size. Match ON + a stated axis refuses field-named with the flip in the voice',
    'Previous card outputs ride as artifact URLs (/v1/assets/runs/<run>/<file>); the compose resolves them to data/runs/output/<run>/<file> and stages into the comfy input dir (phase 1 validates on the mounts BEFORE registration)',
    'A STATED CANVAS IS A RE-RENDER, NEVER A FREE UPSCALE: the canvas is the 2.1 sampler\'s own latent, so a pair set far above the source crop\'s pixels re-draws the WHOLE crop at that scale — a 111-px crop stated at 1024 (≈2.3×) came back re-styled in the edit\'s own line weight, while the same instruction on a 226-px crop at ≈1.1× changed only the named chair. Keep an edit\'s canvas near 1× of its source\'s pixels; Match ON edits at the anchor\'s own frame',
    'A CHARACTER SHEET IS FOR PLACING A FIGURE, never for re-working one already in frame: with the sheet as image 2 on a crop where her face is visible the edit drew her again beside herself. Put a sheet on a crop where the subject is absent or turned away, else name the position and view and carry no sheet',
    'h3-image-edit FOLLOWS IMAGE 1\'S CAMERA: a camera instruction on a plate fed as its own image 1 comes back as that plate — to re-angle, image 1 IS the differently-angled original; the words agree with the picture, they never overrule it',
  ],
}

export function registerCard(ctx: Context, comfy: ComfyUIServiceFace): void {
  // THE PLUGIN LAW'S FIRE (the L3 cure, 2026-11-16): prime the
  // family seats before the card boards — fire-and-forget on top of
  // the module-load prime (the loader is idempotent; the guards
  // absorb an absent family; the registration never waits).
  void primeFamilySeats()
  ctx.effect(() => comfy.registerCard({
    id: 'image-edit',
    // stage-row id the compose emits (retired skeleton= verbatim; TS owns the truth post-flip).
    skeleton: 'edit',
    // stock-only lane (the python_module verdict, image-gen's card-1
    // lesson): TextEncodeQwenImageEditPlus is comfy_extras.nodes_qwen
    // and ModelSamplingAuraFlow is comfy_extras.nodes_model_advanced
    // — both core. The Comfyui-QwenEditUtils row died with
    // vnccs_utils (2026-10-16): its roster key listed this core
    // class while the pack serves only *_lrzjason variants no
    // estate graph composes. No requires to declare.
    boarded: [...BOARDED],
    tags: ['image', 'edit'],
    // THE DECLARED DETECTORS (the crop_stitch law — "declared, then
    // auto provisioned"): the automated region source rides the
    // Impact Pack's OWN specialized detectors (the subpack provider
    // reads models/ultralytics/<segm|bbox/>): person/face/hand — the
    // same bytes the mask card declares (hashes minted by direct
    // download, the supply-chain law). The compose door checks them
    // ONLY when a crop_stitch run actually touches a detector (an
    // unused arm never blocks a run).
    //
    // THE FAMILY OWNS THE DOWNLOADS (PROOF-14's class member,
    // 2026-10-12): the three detector rows are the mask-select
    // family DECL's rows — the card SERVES the family's
    // DETECTOR_PROVISIONS export by IDENTITY (whole array, the same
    // row objects the family's PROVISIONS spreads; the seat loader
    // hands the module's own export through) and stamps the
    // owner, so the missing-weight rescue names provision_model
    // model=mask-select — the ONE download door, by family id,
    // hashed and present-marked like every other family's weights.
    // The card authors no row of its own (card.spec pins the
    // identity, so a card-authored copy cannot drift in unseen).
    // The rows arrive through the seat loader (src/family-seats.ts
    // — the plugin law: a pruned mask package serves no rows and
    // costs only its own seat; the owner id below is the literal —
    // the one spelling, RULE 5).
    provisions: detectorProvisions(),
    provisionOwner: 'mask-select',
    // THE ARM WEIGHTS (the silent-truncation law): a crop_stitch run
    // with a detector stated names that detector's row — auto mode
    // names nothing even when a detector is stated (the firing gate
    // refuses that combination field-named AFTER this read, so the
    // weight gate must not fire first and mask the real refusal).
    armWeights: (merged: Record<string, unknown>) => {
      // the bag merges UNDER flat params (explicit flat keys win) —
      // the same merge the firing gate reads, so a bag-stated
      // detector names its row too.
      const row: Record<string, unknown> = { ...merged }
      const bag = merged.mask
      if (Array.isArray(bag) && bag.length === 1 && typeof bag[0] === 'object' && bag[0] !== null) {
        for (const [k, v] of Object.entries(bag[0] as Record<string, unknown>)) {
          if (row[k] === undefined) row[k] = v
        }
      }
      if (((row.mask_mode ?? 'auto') as string) !== 'crop_stitch') return []
      const detector = ((row.mask_detector ?? 'off') as string)
      return impactArmNames([detector])
    },
    identity,
    // THE DISCOVERY ROWS (migrated 2026-09-10 from the frozen
    // discovery export — the card owns its sidebar, surface, and
    // flow-stage declarations; the discovery arms derive from here).
    sidebar: { key: 'image-edit', order: 2 },
    flowKinds: {
      // THE INPUT SIGNATURE (the merge, 2026-10-10): ONE seat for
      // the ONE concept — the ordered input list (first = the image
      // being edited, rest = references). Every legacy spelling
      // (image1, image2/image3, reference_images) leaves `inputs`
      // and rides legacyAliases: the lattice still derives kinds,
      // so old graphs wiring them keep validating, and compose
      // merges them into the same ordered list.
      inputs: {
        prompt: 'text',
        input_images: 'image_list',
        // THE MASK SEAT (2026-10-09 — the gap the operator's
        // rework caught): the mask card's seg producer feeds
        // input_mask — the mask→edit inpaint chain. The seat's
        // kind is seg (the mask card's product); the spelled mask
        // rides the lane's mask consumers as a tensor (the spell
        // arm), a path keeps LoadImageMask. The gate key rides the
        // hidden carrier input_mask above — the seat itself lives
        // here and nowhere else.
        input_mask: 'seg',
      },
      legacyAliases: {
        image1: 'image',
        image2: 'image',
        image3: 'image',
        reference_images: 'image_list',
      },
      // THE SEAT MAP (the one-bench burn, 2026-11-14): every legacy
      // spelling merges into the ONE ordered list — the same law
      // orderedInputImages performs engine-side, declared here so
      // the read-side fold (the resolved serve, the construct
      // write) serves the canonical seat and the user's drill
      // renders the image the agent attached, never a blank square.
      aliasSeats: {
        image1: 'input_images',
        image2: 'input_images',
        image3: 'input_images',
        reference_images: 'input_images',
      },
      outputs: { default: 'image' },
      requiresModel: false,
    },
    schema: schemaFn,
    compose(p, model, g, runId) {
      // THE SCHEMA GATE (the audio-trio admission precedent — the
      // card's own declaration validates the last hop into the
      // engine): schemastery walk enforces declared types + bounds (a
      // steps=999 draft refuses LOUD here, never composes), fills
      // defaults, and passes the mod-plane surface (image1,
      // mask bags, loras) through verbatim — nothing drops. The
      // composer's reads below are reads of the GATED doc.
      const doc = gatedResolve('image-edit', schemaFn, ['model', 'loras', ...MASK_RIDERS, 'mask_detector_threshold'], p)
      if (!doc.prompt || !(doc.prompt as string).trim()) {
        throw new Error("required param 'prompt' missing or empty on the image-edit card (WHAT to change, not the whole image)")
      }
      // THE ANCHOR GATE (the merge): ONE list, position 0 = the
      // image being edited. The gate reads the MERGED order —
      // input_images verbatim, else the legacy keys (image1 first,
      // image2/3, then reference_images) — and refuses a list with
      // no anchor. orderedInputImages refuses mixed vocabularies
      // loud; the lane re-pins the same laws for direct callers.
      if (orderedInputImages(doc).length === 0) {
        throw new Error("required param 'input_images' missing on the image-edit card (the first image is the one being edited — an ordered list; legacy drafts may state image1 alone instead)")
      }
      refuseImageEditFiring(doc, model)
      // THE GEOMETRY LAW (the latent law, 2026-11-08 + the
      // ground-truth cure, 2026-11-12): the 2.1 lane runs at the
      // ANCHOR (Match ON: the encoder's own anchor-sized latent — the
      // node's law, any other size shifts the edit) or AT the stated
      // canvas (Match OFF: an empty latent at that exact pair, no
      // ImageScale tail — the delivered frame IS the rendered frame);
      // fibo2-edit keeps the kit's post-decode lanczos deliverable
      // tail. The gate below judges the pair; the lanes size from it.
      // THE SEATED DISPATCH (the compose door above): the seat read
      // refuses loud, by name, for a familyless or pruned-family
      // address (session 7a82's refusal lives in the door's voice).
      composeFamilyAction(doc, model, g, runId)
    },
    finalize: finalizeImageEdit,
  }))
}
