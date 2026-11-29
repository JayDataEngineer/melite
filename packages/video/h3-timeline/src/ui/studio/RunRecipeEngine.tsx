/**
 * RunRecipeEngine — the Layer A rail.
 *
 * THE GENERIC SEAM LAW (operator, 2026-09-19: "h3 FORM SEAM = THE
 * GENERIC FORM SEAM — we added primitives to the default card UI
 * package to handle this"): the parameter surface IS CardForm —
 * the same component the bench drill seats. Groups, the sampling
 * 2-column grid (sampler + scheduler side by side, the kit's
 * columns/width facts), visible_when, the recipe pills on the
 * model axes, mod-owned exclusion — every layout law lands in
 * card-base ONCE and every card inherits it. The hand-rolled
 * SpecPanel sections and window SpecAtoms are DEAD (the anti-DRY
 * break: any law the generic seam learned, this surface silently
 * missed — the blank-steps and split-sampler crimes both lived
 * here).
 *
 * What stays STUDIO CHROME (never card params): the Model-route
 * pin (the sibling-family switch, a document concept) and the doc
 * FPS (a document-local clock fact, undeclared by design). THE
 * GEOMETRY READOUT IS DEAD (operator 2026-09-21: "WHY DO I STILL
 * SEE THIS READOUT SKIN? 1344×768 @ 24 doc-fps" — a read-only text
 * row outside the generic seam's grid grammar; the Width/Height
 * injects own geometry, one surface).
 */
import { CardForm, ControlRow, SectionLabel, SpecAtom, useResolvedForm, uploadLoraDoor, resolveFamilyKey, seatFileKindOf, urlKindOf, type SquareWire } from "@melite/card-base/client"
import { V2vLeafFace } from "./V2vLeafFace.tsx"
import type { DocCall } from "./docModel.ts"
import type { V2vWindowsFaceProps } from "@melite/contracts"
import { axisUnset, composeValidate } from '@melite/card-base/client'
import { resolvePickVerdictDoc } from "./pickVerdict.ts"
import { fetchMediaLibrary } from '@melite/card-base/client'
import { type Dispatch, type SetStateAction, useMemo, useState } from "react"
import s from "./studio.module.css"
import { DOC_FPS_DEFAULT } from '@melite/contracts/timelineContract'
import { deriveWindowFamily } from "@melite/contracts/timelineContract"
import type { LayerA, SetLayerAKey } from "./docModel.ts"
import { mergeDocLayers } from "./docModel.ts"
import { parseSpecNumber } from "./docGrid.ts"
import { omitFilmOnlyField, omitFilmRecipeRow } from "./omitLaneRecipe.ts"
import { studioCopy } from "./studioCopy.ts"

/** Layer A rail: Recipe (clock) + Engine (H3 sampling) + geometry. */
export function RunRecipeEngine({
  base, layerA, setLayerAKey, setLayerA, refArtifacts, v2vDoc, onV2vCalls,
}: {
  /** The stage's SETTLED BASE layer (audit F2, 2026-11-05: the pane
   *  stops touching `stage` entirely — component.tsx, the spine owner,
   *  threads the params through; this pane reads the explicit prop at
   *  ONE boundary, like every sibling pane's hand-off). */
  base: Record<string, unknown> | undefined
  layerA: LayerA
  setLayerAKey: SetLayerAKey
  /** The whole-doc setter (the ATOMIC PICK LAW's verb): a pick is
   * ONE contract — the axis key AND its chain's defaults land in
   * ONE commit, never key-by-key (the half-switch the drill's law
   * killed at the bench wire; the same law at the studio rail).
   * THE COLLAPSE: this is useShownDoc's updateLayerA — the commit
   * serializes, saves, and overlays in one gesture (no mirror to
   * rebase, no touched ledger — the shown layerA IS truth-in-hand). */
  setLayerA: Dispatch<SetStateAction<LayerA>>
  /** The pickers' artifact index (own run ∪ upstreams — the studio's
   * one candidate source, the same rows the call-card ref buckets
   * serve). Threaded to the form wire so the input rail's From-flow /
   * From-media verbs live HERE too (the 2026-09-21 break: the studio
   * mounted CardForm with NO wire — every rail row's From media
   * opened onto the honest-empty list; the bench drill always wired
   * this, the studio silently didn't). */
  refArtifacts: Array<{ name: string; url: string }>
  /** THE V2V DOC PLANE (queue 11 reopened): the leaf form's windows
   *  face reads the DOC's calls + the film clock — the studio's own
   *  plane, threaded by the spine owner at ONE boundary (the doc's
   *  calls never ride layerA: calls is outside LAYERA_KEY_UNIVERSE
   *  by law, so the generic CardForm values map cannot carry them). */
  v2vDoc: { calls: DocCall[]; fps: number }
  /** The doc's whole-array calls write (updateCalls — the same door
   *  the strip's cut verbs and the mutation updaters ride). */
  onV2vCalls: (next: DocCall[]) => void
}) {
  // THE STUDIO SEAM (one shared hook): the served spec, the
  // RESOLVED values (schema defaults <- model defaults <- Layer A —
  // a sparse document renders its declared defaults, NEVER blanks),
  // and the edit verb that coerces at the schema boundary.
  const { spec, edit, resolved, refresh } = useResolvedForm(
    "h3-timeline",
    layerA as unknown as Record<string, unknown>,
    setLayerAKey as unknown as (n: string, v: unknown) => void,
    // THE BASE LAYER (the bench row's own params — stage geometry
    // wins over the document's, the persisted truth under the edit)
    base,
  )
  // THE PICKER WIRE (the bench drill's own law, threaded through the
  // studio seam): candidates = the artifact index in the wire's row
  // shape; loadMedia = the one media-library fetch. CardForm's input
  // rail hands BOTH to every SourceRow — absent, From media is the
  // honest-empty modal (the break this wire closes).
  // THE FAMILY DERIVATION (2026-11-15, the lane-law retirement): the
  // rail and the walk read the same derivation (deriveWindowFamily);
  // the only family-conditional rail judgment left is the film-only
  // knob below. The old t4r gate is gone because the t4r arm mounts
  // the post chain — the fields it used to hide now fire.
  const family = useMemo(
    () => deriveWindowFamily(mergeDocLayers(base, layerA as unknown as Record<string, unknown>)),
    [base, layerA],
  )
  // THE DEAD-ROW GATE — FILM-ONLY ONLY (2026-11-15, the lane-law
  // retirement: the t4r dead-letter set is gone, the post chain
  // mounts on every arm, so the second-pass vocabulary renders
  // wherever the doc derives). The film-only knob (FILM_ONLY_KEYS:
  // duck_depth_db is read only by the film's audio mix, composed
  // when a row rides the doc — the walk's B26 row predicate) cannot
  // fire on a row-less single-window doc, the ordinary case there, so
  // a t4r/t4_open rail omits exactly that set; the walk refuses the
  // same key at the run door when no row rides.
  const omitDead = family === "t4_chain"
    ? undefined
    : (name: string): boolean => omitFilmOnlyField(name)
  // THE ROW GATE — the film-only half survives (2026-11-15): a
  // recipe whose stamp intersects FILM_ONLY_KEYS would still compose
  // a knob the single-window run cannot honor (the walk refuses it),
  // so the row is not offered on those lanes. The old t4r half (the
  // Final Cut brick: its sr_switch stamp refused on a keyframe doc)
  // is gone with the lane law — Final Cut now lands on a t4r doc and
  // the chain fires.
  const omitRecipe = family !== "t4_chain" && spec !== null
    ? (row: unknown): boolean => omitFilmRecipeRow(spec, row)
    : undefined
  const wire: SquareWire = {
    candidates: refArtifacts.map((a) => ({ id: a.name, label: a.name, url: a.url })),
    // THE FROM-FLOW KIND FILTER (the modleaf-add journey audit,
    // 2026-11-09: "From-flow on the studio rail is UNFILTERED — the
    // staged .mp4 was OFFERED to an image seat"): the picker's own
    // candidatesFor seam, threaded at last — the rows a seat offers
    // match the seat's file kind (the same one derivation the OS
    // accept and the drop judge ride, seatFileKindOf; 'all' seats
    // keep every artifact, unknown extensions ride).
    candidatesFor: (f) => {
      const want = seatFileKindOf(f)
      /* v8 ignore next -- the library law, unarmed today: 'all' is an UNHINTED file seat (square-provider's seatFileKindOf), and every file seat the h3 card ships is hinted (source_clip/mannequin video, mask/still image); the branch keeps the seat law whole for the first unhinted seat the card declares */
      if (want === 'all') return refArtifacts.map((a) => ({ id: a.name, label: a.name, url: a.url }))
      return refArtifacts
        .filter((a) => urlKindOf(a.url) === want)
        .map((a) => ({ id: a.name, label: a.name, url: a.url }))
    },
    loadMedia: fetchMediaLibrary,
    // THE LORA HAND-UPLOAD (2026-11-15, the operator's feature: "add
    // a button to upload a LORA and setting default strength — an
    // alternative to the AI doing it via upload"): the host owns the
    // transport AND the family shelf — the card's own served family
    // (resolveFamilyKey, the same derivation fieldsOf scopes by), so
    // the upload lands under <loras>/<family>/ and the seated row
    // serves this card's picker. The refresh is stale-while-
    // revalidate: the picker serves the new id in the SAME session.
    ...(spec !== null
      ? {
          uploadLora: (file: File, opts: { strength?: number, name?: string }) =>
            uploadLoraDoor(file, { families: resolveFamilyKey(spec), ...opts }),
          refreshSpec: refresh,
        }
      : {}),
  }
  // THE GATE FACE (the drill's own voice): a refused compose never
  // writes, and the refusal SAYS so in the door's words — never a
  // silent drop, never a face that blames the operator.
  const [gateFace, setGateFace] = useState<string | null>(null)
  // THE BOUND FACE (the studio's host law): the generic seam passes
  // the CardForm values map; the studio's calls live on the DOC
  // plane, so THIS host binds the doc's own calls + the doc's
  // whole-array write (the estate's card-view host passes the
  // UNBOUND component — its row params carry calls directly).
  const v2vBoundFace = (p: V2vWindowsFaceProps) =>
    <V2vLeafFace
      value={{ calls: v2vDoc.calls, fps: v2vDoc.fps }}
      onChange={(next) => { onV2vCalls(next as DocCall[]) }}
    />
  return (
    <>
      {gateFace !== null ? (
        <div role="alert" data-gate-face="1" className={s.gateFace}>{gateFace}</div>
      ) : null}
      {/* (operator 2026-11-05: "THE FPS DIDN'T GET MOVED TO THE
       * GENERAL SUBCATEGORY") — the chrome head ("Recipe", naming
       * nothing the panel doesn't) died; the studio-owned clock
       * (doc.fps — studio.writes, never a card param, so CardForm
       * cannot seat it) rides under the GENERAL head, above the
       * generic knobs: the GENERAL SUBCATEGORY. The value is the
       * RESOLVED clock (schema default <- the doc), never the raw
       * layer's hole — the null-default defect stays dead. */}
      <SectionLabel>{studioCopy.generalTitle}</SectionLabel>
      <ControlRow label={studioCopy.fps}>
        <SpecAtom
          f={{ name: "fps", label: studioCopy.fps, type: "number", min: 1, max: 60, step: 1 }}
          // (operator 2026-11-05: "FPS is blank again") — a doc
          // created before the clock default landed carries NO fps
          // key; the row still renders the clock the run composes.
          // THE CLOCK'S ONE OWNER (timeline-plane wave-2 R1): the
          // fallback was DEFAULT_SEGMENT_PARAMS.fps (16 — the VACE
          // SEGMENT calibration, a different truth), booking the UI
          // at a clock the compose never spoke. DOC_FPS_DEFAULT is
          // the film clock — the schema row's default, the same
          // value the walk fills and the mix divides by.
          value={(resolved.fps ?? DOC_FPS_DEFAULT) as number}
          onEdit={(_, v) => {
            /* v8 ignore next -- a type fence, never a UI path: the boolean atom is the only onEdit caller that fires non-strings (atoms.tsx onChange(next: boolean)), and fps renders the number seat whose every face fires strings */
            if (typeof v !== "string") return
            const n = parseSpecNumber(v)
            if (n !== undefined && n > 0) setLayerAKey("fps", n)
          }}
        />
      </ControlRow>
      {/* THE GENERIC SEAM: every card param, one component — the
       * recipe pills, the sampling grid (sampler + scheduler side
       * by side), window width/height, seed, the shifts, all of
       * it. Edits coerce at the schema boundary (useResolvedForm's
       * edit verb); unset (the reset path) un-overrides the doc
       * key so the resolved default shows again. */}
      {spec !== null ? (
        <CardForm
          spec={spec}
          user={layerA as unknown as Record<string, unknown>}
          base={base}
          // (operator 2026-11-05: "GET RID OF THIS — TOO COMPLEX FOR
          // LAYER A, LEAVE IT TO LAYER B AND THE TIMELINE") — media
          // inputs ride the timeline's own surfaces: the keyframe
          // lane, the D-M-E audio lanes, the clips row, the call
          // editor's reference bundles. Knobs and axes only.
          omitInputRail
          omitFields={omitDead}
          omitRecipeRow={omitRecipe}
          // THE V2V WINDOWS FACE (queue 11 reopened, the operator's
          // correction — "NO WINDOWS IN THE FORM!"): the edit leaf's
          // own windows + split-by-timestamp seat. The studio's
          // CardForm mount is the card's OWN door; the estate's card
          // view hosts the same component through its stage drill.
          v2vFace={v2vBoundFace}
          onSet={edit}
          onUnset={(n) => setLayerAKey(n as keyof LayerA, undefined)}
          // THE ATOMIC PICK LAW (the same arm the bench drill seats):
          // a model/variant pick rides ONE whole-doc write — the
          // per-key setter could never express "variant AND its
          // defaults" as one contract. The empty-selection law rides
          // it too: an axis key set to '' is UNSTATED — it leaves
          // the doc (undefined), never a held empty string.
          // THE COMPOSE GATE (law C, 2026-09-29 — the operator's
          // call: the schema is NOT thrown away when the seat gets
          // hard): the pick composes the FULL candidate doc and is
          // judged against the door's own clauses BEFORE any state
          // write. A refused pick never touches layerA — the schema
          // rides every arm, studio rail included, or it is gutter
          // trash.
          onPick={(patch) => {
            // TRUTH-IN-HAND (the collapse): the verdict composes the
            // held row with the SHOWN layerA — stated-or-settled by
            // construction (doc + live ops), so no touched ledger and
            // no mount-time snapshot enter the judgment. A stale
            // value never refuses a legal pick; a stated value is
            // never rebased away (there is no mirror to rebase).
            const held = (base ?? {}) as Record<string, unknown>
            const candidate = resolvePickVerdictDoc(
              held,
              layerA as unknown as Record<string, unknown>,
              patch,
            )
            const violations = composeValidate(spec, candidate)
            // (the lane-law retirement, 2026-11-15: no family-dead
            // clause remains — a post key never refuses a pick; the
            // walk's shape gates judge the run itself.)
            if (violations.length > 0) {
              setGateFace(
                'THE COMPOSE GATE REFUSED — ' + violations[0].message
                  + ' — the write never left the studio. Fix the stated value, or pick a different route.',
              )
              return
            }
            setGateFace(null)
            // THE PICK COMMITS (the atomic pick law's second half):
            // ONE whole-doc commit — patch keys stamp ('' unstated),
            // every other key rides the shown value it already has.
            setLayerA((prev) => {
              const next: Record<string, unknown> = { ...prev }
              for (const [k, v] of Object.entries(patch)) {
                if (axisUnset(k, v, spec)) next[k] = undefined
                else next[k] = v
              }
              return next as unknown as LayerA
            })
          }}
          wire={wire}
        />
      ) : null}
    </>
  )
}
