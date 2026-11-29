// cardsFacts.ts — the frozen data paths + the decl projection.
// Extracted from cardsRegistry (the god-file cut, 2026-09-18): the
// facts/decl plane owns model-facts.json reads and the pure
// defs+facts->rows derivation. No Service state — module truth.
import { join } from "node:path";
import { getModel, resolveRepoRoot, STAGE_RESERVED_PARAMS } from "@melite/comfyui-cordis";
import type { CardDefinition } from "@melite/comfyui-card-kit/card-definition";
import type { LaneRelations, LaneSizeLaw, SamplerEnvelope } from "@melite/contracts/laneRelations";

// ── frozen data paths (facts + pin snapshot) ───────────────────────
// (Stroke 2a, DSH-AS-LANGUAGE LAW: the module-level caches that used
// to live here — factsCache/declsCache/defsCache/oiCache/oiPathCache/
// modelMidsCache — are CardRegistryService instance state below. No
// module-level mutable singleton remains in this file.)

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
  readonly bounds?: Readonly<Record<string, { min?: number; max?: number }>>;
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
  readonly bounds?: Readonly<Record<string, { min?: number; max?: number }>>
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
  readonly studio?: { readonly writes?: readonly unknown[] };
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
export function familyLanesOf(boarded: readonly string[] | undefined): readonly string[] | undefined {
  const lanes: string[] = [];
  for (const fam of boarded ?? []) {
    let law: { lanes?: ReadonlyArray<{ lane: string }> } | undefined;
    try { law = getModel(fam).familyLaw; } catch { continue; }
    for (const row of law?.lanes ?? []) if (!lanes.includes(row.lane)) lanes.push(row.lane);
  }
  return lanes.length > 0 ? lanes : undefined;
}

export function factsPath(): string {
  // Merged 2026-09-08 (reversed: the models plane folds into the
  // cordis package): the compose plane lives in
  // packages/engines/comfyui-cordis/src, its card-owned fact slices
  // in packages/engines/comfyui-cordis/data (Decl x Facts
  // unification — loadFacts derives model-owned rows from the
  // registry at load).
  return join(
    resolveRepoRoot(), "packages", "engines", "comfyui-cordis", "data", "model-facts.json",
  );
}

// ── the decl projection (pure: defs + facts in, rows out) ─────────
// (Was loadCardDecls' body; the cache it fed is service state now.)
export function deriveDecls(
  defs: Map<string, CardDefinition>,
  facts: Record<string, ModelFactsRow>,
): Record<string, CardDeclRow> {
  const out: Record<string, CardDeclRow> = {};
  for (const [id, def] of defs) {
    // The emitter's carrier line (toolsEmit.ts mirror): normal cards
    // carry the Schemastery object as .schema; wrapped cards (h3)
    // project .schemaCarrier. schemaNames = the knob surface.
    // Schemastery schemas are CALLABLE (def types .schema as a
    // function) — typeof is 'function', not 'object'.
    const carrier: unknown =
      (def as { schemaCarrier?: unknown }).schemaCarrier ?? def.schema;
    // (every real carrier projects .dict — the emitter's contract.)
    const dict: Record<string, unknown> =
      (typeof carrier === "object" || typeof carrier === "function") && carrier !== null
        ? ((carrier as { dict?: unknown }).dict as Record<string, unknown>)
        : /* v8 ignore next */ {};
    const names: string[] = Object.keys(dict);
    // The admits rule (the retired exporter's gathering, inlined —
    // purge S-decls: the exporter is deleted, this projection is the
    // rule's home): admits = class-attr extras (def.admits) ∪ the
    // families' studio writes (trailing-* ride verbatim — the
    // admission gate matches them as prefixes). Schema knobs are
    // NOT admits members — the gate checks knobs separately.
    const seen = new Set<string>();
    const admits: string[] = [];
    const take = (v: unknown): void => {
      if (typeof v === "string" && !seen.has(v)) {
        seen.add(v);
        admits.push(v);
      }
    };
    for (const a of def.admits ?? []) take(a);
    for (const fam of def.boarded) {
      const writes: unknown = facts[fam]?.studio?.writes;
      if (Array.isArray(writes)) for (const w of writes) take(w);
    }
    out[id] = {
      skeleton: def.skeleton,
      boarded: [...def.boarded],
      schemaNames: names,
      admits,
      spells: [...(def.spells ?? [])],
    };
  }
  return out;
}

/** THE SHARED ADMISSION PREDICATE (audit J-E2): knobs ∪ absorbed
 *  mod fields ∪ contract admits (a `prefix*` admit row admits every
 *  key under the prefix). ONE surface for the admission seats —
 *  compose's admission gate, start's params-override door, and the
 *  variant stamp gate (audit Y-S2) — or the seats disagree about
 *  what a card admits. Lives on the leaf: every consumer already
 *  imports these row types, no seat-to-seat cycle. */
export function cardAdmits(
  decl: CardDeclRow | undefined,
  modNames: ReadonlySet<string>,
  key: string,
): boolean {
  if (decl === undefined) return false;
  return (
    decl.schemaNames.includes(key) ||
    modNames.has(key) ||
    decl.admits.some((a) => a === key || (a.endsWith("*") && key.startsWith(a.slice(0, -1))))
  );
}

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
export function stageReservedKeyLifts(
  decl: CardDeclRow | undefined,
  key: string,
): boolean {
  return (STAGE_RESERVED_PARAMS as readonly string[]).includes(key) && !cardAdmits(decl, new Set(), key);
}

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
export function liftStageReservedForAdmission(
  decl: CardDeclRow | undefined,
  params: Record<string, unknown>,
): Record<string, unknown> {
  const judged: Record<string, unknown> = { ...params };
  for (const k of Object.keys(judged)) {
    if (stageReservedKeyLifts(decl, k)) delete judged[k];
  }
  return judged;
}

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
export const RUN_POLICY_KEYS: readonly string[] = ["execute_ceil_ms"] as const;

/** THE RUN-POLICY LIFT PREDICATE: a run-policy key the card's own
 *  DECLARATION does not admit is run policy, not a card param — the
 *  compose walk lifts it (stageReservedKeyLifts's declared-key
 *  sparing applies verbatim: a card that declares the key owns it,
 *  and it walks).
 *  @param decl the card's DECL projection (undefined lifts — no card
 *  admits a policy key by default).
 *  @param key the params key being judged.
 *  @returns true when the key is run policy the compose walk lifts. */
export function runPolicyKeyLifts(
  decl: CardDeclRow | undefined,
  key: string,
): boolean {
  return (RUN_POLICY_KEYS as readonly string[]).includes(key) && !cardAdmits(decl, new Set(), key);
}

/** THE COMPOSE COPY a compose seat hands its card walk and the
 *  engine when the bag carries run-policy keys (runPolicyKeyLifts
 *  above): the run-policy set lifts OUT, everything else rides
 *  verbatim. The start body is NEVER this copy's business — the
 *  caller's body keeps the key for the start door's reader.
 *  @param decl the card's DECL projection.
 *  @param params the compose bag.
 *  @returns the compose copy (never the caller's record). */
export function liftRunPolicyForCompose(
  decl: CardDeclRow | undefined,
  params: Record<string, unknown>,
): Record<string, unknown> {
  const composed: Record<string, unknown> = { ...params };
  for (const k of Object.keys(composed)) {
    if (runPolicyKeyLifts(decl, k)) delete composed[k];
  }
  return composed;
}
