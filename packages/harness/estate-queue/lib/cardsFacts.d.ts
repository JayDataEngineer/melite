import type { CardDefinition } from "@melite/comfyui-card-kit/card-definition";
import type { LaneRelations, LaneSizeLaw, SamplerEnvelope } from "@melite/contracts/laneRelations";
export interface VariantCellRow {
    readonly quant: string;
    readonly route: string;
    readonly hide_from_dropdown?: boolean;
    /** THE CELL SURFACE (the size-at-quant reshape, operator
     *  2026-10-26): this (variant × quant) cell's accepted params in
     *  addition to family ∪ variant. Present only where the DECL
     *  declares it (the absent-equals-empty law). */
    readonly params?: readonly string[];
}
export interface ResolvedVariantRow {
    readonly id: string;
    readonly group: string;
    readonly hide_from_dropdown?: boolean;
    readonly route: string;
    readonly resolver_defaults: Record<string, unknown>;
    /** THE ROUTE ENVELOPE (the compose-side guard): closed bounds a
     *  caller-stated steps/cfg must live inside — the distilled-lane
     *  marriage is declared, never negotiated. */
    /** THE DECLARATION'S OWN SPELLING (the contract audit, 2026-10-10):
     *  the DECL schema declares arrays (`z.array(z.number())`) and the
     *  contract floor mirrors `number[]`; this row alone claimed a
     *  2-tuple, so the same envelope read as two different types on two
     *  seats. The normalizer that produces it reads `unknown` and
     *  yields the pair — the tuple bought nothing. */
    readonly sampler_envelope?: Readonly<Partial<SamplerEnvelope>> | null;
    /** THE LANE SURFACE (2026-10-10, the YOU_ARE_A_LIAR fix shape):
     *  this variant's accepted params IN ADDITION to the family base.
     *  Present only where the DECL declares it. */
    readonly params?: readonly string[];
    /** This lane's relation words (judged in addition to the family's
     *  own). Present only where declared. */
    readonly relations?: LaneRelations;
    /** This lane's numeric bounds (per-field REPLACING the family's
     *  row for the fields it states — the RANGE RULE). Present only
     *  where declared. */
    readonly bounds?: Readonly<Record<string, {
        min?: number;
        max?: number;
    }>>;
    readonly cells: VariantCellRow[];
}
export interface ModelFactsRow {
    readonly card: string;
    readonly defaults: Record<string, unknown>;
    readonly variants: ResolvedVariantRow[];
    /** THE BASE PARAMETER SURFACE (2026-10-10, the fix shape): the
     *  params every lane of this family accepts. Present only where
     *  the DECL declares one — absent ≡ the card's union table
     *  authors the fields (the legacy truth; the lane judge and the
     *  claim law bind nothing). */
    readonly params?: readonly string[];
    /** The family-wide relation words (judged on every lane).
     *  Present only where declared. */
    readonly relations?: LaneRelations;
    /** The family-wide numeric bounds (per-field replaced by a
     *  variant's own row). Present only where declared. */
    readonly bounds?: Readonly<Record<string, {
        min?: number;
        max?: number;
    }>>;
    /** THE CANVAS PAIR LAW (the h3-image truth cure, 2026-11-19): the
     *  model's own width×height geometry, carried verbatim from the
     *  DECL (the facts projection) so the write/run door judges the
     *  pair the form serves. Present only where declared. */
    readonly size?: LaneSizeLaw;
    /** THE REQUIRED DEFAULTS (operator contract 2026-11-07): the
     *  DECL's classed manifest (user / variant / mod), present only
     *  where the family declares one. */
    readonly required_defaults?: readonly {
        readonly name: string;
        readonly class: "user" | "variant" | "mod";
    }[];
    /** The assembly-studio declaration (hand-owned model-facts.json
     *  carries it; the projection unions its writes into admits). */
    readonly studio?: {
        readonly writes?: readonly unknown[];
    };
}
export interface CardDeclRow {
    readonly skeleton: string;
    readonly boarded: readonly string[];
    readonly schemaNames: readonly string[];
    readonly admits: readonly string[];
    readonly spells: readonly string[];
}
/** The window-family lanes a card's boarded families derive — the
 *  vocabulary an agent confuses for a variant (the transcript's
 *  step-8 burn: variant 't4r' read "unknown variant"). Reads the
 *  DECLs' served familyLaw, never a copy; undefined when no boarded
 *  family declares a law (legacy families get the plain voice).
 *
 * @param boarded the card's boarded family ids.
 * @returns the union of their declared lane ids, or undefined. */
export declare function familyLanesOf(boarded: readonly string[] | undefined): readonly string[] | undefined;
export declare function factsPath(): string;
export declare function deriveDecls(defs: Map<string, CardDefinition>, facts: Record<string, ModelFactsRow>): Record<string, CardDeclRow>;
/** THE SHARED ADMISSION PREDICATE (audit J-E2): knobs ∪ absorbed
 *  mod fields ∪ contract admits (a `prefix*` admit row admits every
 *  key under the prefix). ONE surface for the admission seats —
 *  compose's admission gate, start's params-override door, and the
 *  variant stamp gate (audit Y-S2) — or the seats disagree about
 *  what a card admits. Lives on the leaf: every consumer already
 *  imports these row types, no seat-to-seat cycle. */
export declare function cardAdmits(decl: CardDeclRow | undefined, modNames: ReadonlySet<string>, key: string): boolean;
/** THE STAGE-RESERVED LIFT PREDICATE (the F41 re-press finding,
 * 2026-11-14): a key in the merge plane's STAGE_RESERVED_PARAMS that
 * the card's own DECLARATION does not admit is STAGE POLICY, not a
 * card param — it lives on the stage row (planMerge's
 * paramsByStage), never on the card surface, so card admission
 * judges it NOWHERE. Both reserved-key seats ride this one
 * spelling: the run compose's carry (runsRegistry.ts THE
 * STAGE-RESERVED CARRY, whose declared-key sparing this mirrors) and
 * the write door's admission (cardsRegistry.admitStageRelations) —
 * before this predicate the knob could be COMPOSED but never
 * AUTHORED (the live trellis re-press died at every bench write door
 * with the unknown-param refusal while the validate walk admitted
 * the same row). A declared reserved key (h3's carrier-declared
 * output_name) is the card's own param: it does NOT lift, and the
 * admission walk keeps judging it.
 * @param decl the card's DECL projection — undefined lifts (no card
 *  admits a policy key by default; cardAdmits's own undefined law).
 * @param key the params key being judged.
 * @returns true when the key is stage policy that admission lifts
 *  out of the card walk. */
export declare function stageReservedKeyLifts(decl: CardDeclRow | undefined, key: string): boolean;
/** THE JUDGED COPY a compose/admission seat hands its card walk when
 * the row carries stage-reserved policy keys (stageReservedKeyLifts
 * above): the reserved set lifts OUT, everything else rides verbatim.
 * The stored row is NEVER this copy's business — the store is its
 * own truth home; only the judged view sheds the policy keys. The
 * seats: the write door's admission (cardsRegistry
 * admitStageRelations) and the validate walk's phase1Card call
 * (runsValidateArms — the pre-mint compose gate's dry walk, the
 * bench add door's second judge). The run compose's own carry
 * (runsRegistry composeCardStageRow) splits its bags on the same
 * predicate.
 * @param decl the card's DECL projection (undefined lifts all
 *  reserved keys — no card admits a policy key by default).
 * @param params the row's params bag.
 * @returns the judged copy (never the caller's record). */
export declare function liftStageReservedForAdmission(decl: CardDeclRow | undefined, params: Record<string, unknown>): Record<string, unknown>;
/** THE RUN-POLICY KEYS (benchgen's defect sheet B6/B7, 2026-11-28):
 *  the STAGE_RESERVED_PARAMS keys whose READER is the queue's start
 *  door for the whole run (queueSubmit's ceiling verdict reads
 *  `execute_ceil_ms` off the start body), never the card surface and
 *  never a stage seam. A seam knob (boundary_unload_models,
 *  vram_budget_mb) has nothing to arm in a lone-card press, so the
 *  lone-card door refuses it in the no-seam voice (B5); a run-policy
 *  key reads the same on EVERY door — the `{model: card-id}` press
 *  melite_flow stages ride, each row of a bench pass, a press-time
 *  params override — so every compose seat LIFTS it out of the card
 *  walk (phase 1 never refuses it) while the start body keeps it for
 *  its reader. Before this list the ceiling was reachable only
 *  through the draft door: the tool's model-door press was refused
 *  in words naming the bench-stage seat the refusal itself blocked. */
export declare const RUN_POLICY_KEYS: readonly string[];
/** THE RUN-POLICY LIFT PREDICATE: a run-policy key the card's own
 *  DECLARATION does not admit is run policy, not a card param — the
 *  compose walk lifts it (stageReservedKeyLifts's declared-key
 *  sparing applies verbatim: a card that declares the key owns it,
 *  and it walks).
 *  @param decl the card's DECL projection (undefined lifts — no card
 *  admits a policy key by default).
 *  @param key the params key being judged.
 *  @returns true when the key is run policy the compose walk lifts. */
export declare function runPolicyKeyLifts(decl: CardDeclRow | undefined, key: string): boolean;
/** THE COMPOSE COPY a compose seat hands its card walk and the
 *  engine when the bag carries run-policy keys (runPolicyKeyLifts
 *  above): the run-policy set lifts OUT, everything else rides
 *  verbatim. The start body is NEVER this copy's business — the
 *  caller's body keeps the key for the start door's reader.
 *  @param decl the card's DECL projection.
 *  @param params the compose bag.
 *  @returns the compose copy (never the caller's record). */
export declare function liftRunPolicyForCompose(decl: CardDeclRow | undefined, params: Record<string, unknown>): Record<string, unknown>;
//# sourceMappingURL=cardsFacts.d.ts.map
