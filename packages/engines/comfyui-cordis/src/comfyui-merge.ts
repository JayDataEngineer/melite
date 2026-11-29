// comfyui-merge.ts — merged submit: plan_merge + execute_flow (mergegraph.execute_flow port).
// (split from comfyui.ts 2026-09-18: pure move, zero logic changes).

import { dirname, join } from "node:path";
import { ACTIVE, ComfyError } from "./comfyui-types.ts";
import type { ActivePrompt, EngineJson } from "./comfyui-types.ts";
import { resolveEngineBaseUrl } from "./comfyui-config.ts";
import { uploadReferenced } from "./comfyui-upload.ts";
import { assertPublishedOutputChannels, fetchOutputArtifacts, loudnessOf, normalizeTimeoutS, publishOutputChannels, qvoiceFreshnessOf, qvoicePathsOf } from "./comfyui-outputs.ts";
import { driveH3ChainRequeue, executionPhaseUpdate, h3ChainStoreOf, hookProgress, resolveH3ChainSelections, submitPrompt, waitTerminal } from "./comfyui-execute.ts";
import { ensureVramHeadroom, normalizeVramBudgetMb } from "./comfyui-vram.ts";
import { sdkClient, withBound } from "./comfyui-transport.ts";
import type { ExecuteOpts, ProgressTap } from "./comfyui-execute.ts";

// ── merged submit (mergegraph.execute_flow port) ──

export interface MergeRow {
  readonly stageId: string;
  /** the composer label for the third-walk voice (card id when the
   *  run was card-commissioned, else undefined — the adapter falls
   *  back to the stage id); never a graph input */
  readonly card: string | undefined;
  readonly workflow: Record<string, EngineJson>;
  readonly outputs: Record<string, EngineJson>;
  readonly outputNodes: Record<string, EngineJson>;
  readonly params: Record<string, EngineJson>;
}

export interface MergeStageResult {
  readonly outputs: Record<string, EngineJson>;
  readonly artifacts: string[];
}

/** In-stage wire namespacing (mergegraph._namespace_wires): every
 *  [node_id, slot] link pointing inside the stage rewrites to the
 *  namespaced id. */
export function namespaceWires(
  node: EngineJson,
  sid: string,
  stageIds: Set<string>,
): EngineJson {
  if (Array.isArray(node)) {
    if (
      node.length === 2 &&
      typeof node[0] === "string" &&
      typeof node[1] === "number" &&
      stageIds.has(node[0] as string)
    ) {
      return [sid + "::" + (node[0] as string), node[1]];
    }
    return (node as EngineJson[]).map((v: EngineJson): EngineJson =>
      namespaceWires(v, sid, stageIds),
    );
  }
  if (typeof node === "object" && node !== null) {
    const out: Record<string, EngineJson> = {};
    for (const [k, v] of Object.entries(node as Record<string, EngineJson>)) {
      out[k] = namespaceWires(v, sid, stageIds);
    }
    return out;
  }
  return node;
}

/** $spell substitution (mergegraph._rewrite_spells): FromStage-wired
 *  names become link tuples, request initials substitute, anything
 *  left over refuses LOUD with the-identical text. */
export function rewriteSpells(
  value: EngineJson,
  links: Record<string, [string, number]>,
  initials: Record<string, EngineJson>,
  where: string,
): EngineJson {
  if (typeof value === "string" && value.startsWith("$")) {
    const name: string = value.slice(1);
    if (name in links) return links[name] as unknown as EngineJson;
    if (name in initials) return initials[name] as EngineJson;
    throw new ComfyError(
      where +
        ": workflow carries $" +
        name +
        " — neither a FromStage-wired " +
        "input name nor a request initial (the merged graph has " +
        "no later substitution seam; name it or wire it)",
    );
  }
  if (Array.isArray(value)) {
    return (value as EngineJson[]).map((v: EngineJson): EngineJson =>
      rewriteSpells(v, links, initials, where),
    );
  }
  if (typeof value === "object" && value !== null) {
    const out: Record<string, EngineJson> = {};
    for (const [k, v] of Object.entries(value as Record<string, EngineJson>)) {
      out[k] = rewriteSpells(v, links, initials, where);
    }
    return out;
  }
  return value;
}

/** A [node, slot] link shape (mergegraph._is_wire). */
export function isWire(v: EngineJson): boolean {
  return (
    Array.isArray(v) &&
    v.length === 2 &&
    typeof v[0] === "string" &&
    typeof v[1] === "number"
  );
}

/** The dangling-wire integrity gate (mergegraph._assert_wires_resolve):
 *  construction refuses here, never at the server. */
export function assertWiresResolve(
  merged: Record<string, EngineJson>,
  links: Record<string, [string, number]>,
): void {
  const ids: Set<string> = new Set(Object.keys(merged));
  const walk = (v: EngineJson): void => {
    if (isWire(v)) {
      const target: string = (v as EngineJson[])[0] as string;
      if (!ids.has(target)) {
        throw new ComfyError(
          "merged plan: wire " +
            JSON.stringify(v) +
            " targets no node in the merged graph",
        );
      }
      return;
    }
    if (Array.isArray(v)) {
      for (const x of v as EngineJson[]) walk(x);
      return;
    }
    if (typeof v === "object" && v !== null) {
      for (const x of Object.values(v as Record<string, EngineJson>)) walk(x);
    }
  };
  for (const node of Object.values(merged)) walk(node);
  for (const link of Object.values(links)) {
    // Untestable-by-construction arm (2026-09-12): links are built
    // from producers-table keys two loops above, which are merged
    // keys by construction — a link can never dangle through the
    // public planner (the wire half above IS reachable: hand-spelled
    // tuples ride rewriteSpells untouched, and the battery pins one).
    /* v8 ignore next */
    if (!ids.has(link[0])) {
      throw new ComfyError(
        "merged plan: link " +
          JSON.stringify(link) +
          " targets no node in the merged graph",
      );
    }
  }
}

/** One stage's producer table: declared output_nodes win (seated by
 *  the card's flowOutputBindings row at compose — the declaration is
 *  the door, output_nodes is only what the declaration resolves to);
 *  else the single-Save binding; anything else refuses LOUD. Depends
 *  ONLY on the row's own workflow, which is what lets the planner
 *  read every table before it reads a single wire (see planMerge's
 *  pass 1). */
function inferProducers(
  sid: string,
  wf: Record<string, EngineJson>,
  row: MergeRow,
): Record<string, string> {
  const declared: Record<string, EngineJson> = row.outputNodes ?? {};
  const stageProd: Record<string, string> = {};
  if (Object.keys(declared).length > 0) {
    for (const [channel, nid] of Object.entries(declared)) {
      if (!(String(nid) in wf)) {
        throw new ComfyError(
          "stage " +
            JSON.stringify(sid) +
            ": output_nodes names node " +
            JSON.stringify(String(nid)) +
            " for channel " +
            JSON.stringify(channel) +
            " — the workflow carries no such node",
        );
      }
      stageProd[sid + "::" + String(nid)] = channel;
    }
    return stageProd;
  }
  const saves: string[] = Object.keys(wf).filter((nid: string): boolean => {
    const n = wf[nid] as Record<string, EngineJson>;
    return (
      typeof n === "object" &&
      n !== null &&
      String((n as Record<string, EngineJson>)["class_type"] ?? "").startsWith("Save")
    );
  });
  if (saves.length === 1) {
    for (const channel of Object.keys(row.outputs ?? {})) {
      stageProd[sid + "::" + saves[0]] = channel;
    }
  } else if (saves.length > 1 && Object.keys(row.outputs ?? {}).length > 0) {
    throw new ComfyError(
      "stage " +
        JSON.stringify(sid) +
        ": ambiguous producers " +
        JSON.stringify(saves) +
        " — bind each output channel on the card's flowOutputBindings row " +
        "(one node per channel; the declaration feeds the merge at compose, " +
        "never output_nodes)",
    );
  }
  return stageProd;
}

/** The wiring graph's acyclicity, judged ONCE over every stage's
 *  wires (the order law's replacement, 2026-10-11). Before this, a
 *  cycle was caught only by an accident: a stage could wire from a
 *  stage EARLIER in the array, so s_0→s_1 plus s_1→s_0 happened to
 *  refuse with a producer message that named the wrong fault. Now
 *  that position no longer decides, the cycle is refused for what it
 *  is, with its members named. */
function assertAcyclic(
  edges: Record<string, string[]>,
  ids: string[],
): void {
  const state: Record<string, number> = {}; // 0 unvisited, 1 open, 2 done
  const walk = (n: string, stack: string[]): void => {
    if (state[n] === 2) return;
    if (state[n] === 1) {
      const at: number = stack.indexOf(n);
      throw new ComfyError(
        "the stages wire a cycle: " +
          [...stack.slice(at < 0 ? 0 : at), n].join(" → ") +
          " — a cycle composes nothing; break the loop",
      );
    }
    state[n] = 1;
    for (const next of edges[n] ?? []) walk(next, [...stack, n]);
    state[n] = 2;
  };
  for (const id of ids) walk(id, []);
}

/** The merge plan for the link-free shapes
 *  the TS preview serves: namespaced copy + FromStage link
 *  resolution + the Load file-slot gate + the dangling gate.
 *  Producer inference (_producers: declared output_nodes, else the
 *  single-Save binding) — an ambiguous graph refuses
 *  LOUD with the producer text.
 *
 *  THE ORDER LAW IS NOT A LAW (2026-10-11). This walks in three
 *  passes so a stage may wire from ANY other stage, not only one
 *  earlier in the array: pass 1 infers every producer table (each
 *  depends only on its own row), pass 2 judges acyclicity and
 *  resolves every wire against the finished tables, pass 3
 *  namespaces and substitutes. The single loop it replaced read
 *  `producers` as it filled it, so a backward wire — which the bench
 *  door admits and the draft store persists verbatim — died HERE,
 *  with a message blaming the upstream stage for "declaring no
 *  mergeable producer" when it declared one perfectly well. A
 *  position in an array is not a semantic law; the wires are.
 *
 *  PASS 2.5 (F41, 2026-11-01): between 2 and 3, every resolved
 *  FromStage link is re-mediated through a minted MeliteBoundary
 *  (one per distinct producer; the downstream slot consumes the
 *  boundary's wildcard `through`), so the seam's in-graph eviction
 *  is output-reachable and DAG-provably between the pair — the
 *  merged single prompt otherwise prunes an unwired boundary, never
 *  executing it. Walls: tests/walls/ts/suites/
 *  merge-unload-boundary.spec.ts. */

/** THE STAGE-RESERVED PARAM KEYS (F-C, 2026-11-13): the merge plane's
 * own stage-policy contract — keys a STAGE row carries for the MERGE,
 * never the card surface. `boundary_unload_models` arms the pass-seam
 * boundary (the knob read inside planMerge); `vram_budget_mb` states
 * the merged run's headroom budget (the fold under executeFlowInner).
 * Admission is the declared CARD surface (cardAdmits stays the law for
 * card knobs), so the compose door lifts these out of the card walk
 * and carries them onto the COMPOSED row's params — planMerge's
 * paramsByStage reads exactly the bag the bench stored.
 * `output_name` (queue 12, operator 2026-11-08: "there is no place
 * for the ai agent or the user through the card UI to label output
 * names") is the ESTATE's output-name seat — one reserved key serves
 * EVERY card by default (the agent can patch it on any stage); the
 * run settle reads it and mints gallery-row labels (the display
 * plane). FILE PLANE (2026-11-10, the operator's naming press): a
 * card that DECLARES output_name on its own carrier (h3 does) spares
 * it from the lift (runsRegistry.ts THE DECLARED-KEY SPARING) — the
 * param walks the compose and the DELIVERED files are born named
 * (`h3_t4_film_<slug>`, `extend_film_<slug>`, the re-shoot plates).
 * Filenames ARE parsed — by the four film-lead finders
 * (filmLead.ts + its mirrors), which is why the stem is a schema
 * slug and the finders' regexes admit the slug segment.
 *
 * THE RUN'S OWN CEILING (B6, 2026-11-27): `execute_ceil_ms` is
 * the fourth policy key — read by the queue's START door for the
 * whole run (queueSubmit executeCeilOf → the row's executeCeilMs),
 * not by the merge; the burn (run-13c73da4e0cf, killed at 31.5 min
 * with the film on disk) named a cure the bench press could not
 * state: the key had no seat on a stage row. The merge carries it
 * in paramsByStage and reads nothing of it. */
export const STAGE_RESERVED_PARAMS = ["boundary_unload_models", "vram_budget_mb", "output_name", "execute_ceil_ms"] as const

export function planMerge(
  rows: MergeRow[],
  initials: Record<string, EngineJson>,
  inputNames: Record<string, Record<string, string>>,
): { workflow: Record<string, EngineJson> } {
  const merged: Record<string, EngineJson> = {};
  const producers: Record<string, Record<string, string>> = {};
  const wfs: Record<string, Record<string, EngineJson>> = {};
  const paramsByStage: Record<string, Record<string, EngineJson>> = {};
  const ids: string[] = [];
  for (const row of rows) {
    const sid: string = row.stageId;
    if (sid.startsWith("__unload$")) {
      throw new ComfyError(
        "stage " +
          JSON.stringify(sid) +
          ": the stage id starts with the reserved \"__unload$\" prefix" +
          " — the merge mints its pass-seam boundary ids from that" +
          " namespace (F41); rename the stage",
      );
    }
    const wf: Record<string, EngineJson> = row.workflow;
    if (typeof wf !== "object" || wf === null || Object.keys(wf).length === 0) {
      throw new ComfyError(
        "stage " +
          JSON.stringify(sid) +
          ": no workflow to merge (card stages must " +
          "bridge first; engine-only stages need params.workflow)",
      );
    }
    wfs[sid] = wf;
    paramsByStage[sid] = row.params ?? {};
    producers[sid] = inferProducers(sid, wf, row);
    ids.push(sid);
  }

  // ── PASS 2: the cycle gate, then every wire against the FINISHED
  // producer tables (position no longer decides). ──────────────
  const edges: Record<string, string[]> = {};
  for (const sid of ids) {
    edges[sid] = [];
    for (const ref of Object.values(inputNames[sid] ?? {})) {
      if (ref.startsWith("__initial__.")) continue;
      // EVERY ref is an edge, dot or not. A dot-less ref names an
      // upstream with an EMPTY channel, which no producer table can
      // match — so it is refused below as a missing channel. Letting
      // it skip the edge list would give one shape two voices: a
      // dot-less SELF-ref would be reported as a missing producer
      // rather than as the self-wire it is. `assertAcyclic` walks
      // only over `ids`, so a ref naming a stage that is not on the
      // bench adds an edge nobody follows and never a false cycle.
      const dot: number = ref.indexOf(".");
      edges[sid]!.push(dot < 0 ? ref : ref.slice(0, dot));
    }
  }
  assertAcyclic(edges, ids);

  const linksByStage: Record<string, Record<string, [string, number]>> = {};
  for (const sid of ids) {
    // this stage's FromStage-wired inputs -> link tuples.
    const links: Record<string, [string, number]> = {};
    for (const [name, ref] of Object.entries(inputNames[sid] ?? {})) {
      if (ref.startsWith("__initial__.")) continue;
      const dot: number = ref.indexOf(".");
      const upstream: string = dot < 0 ? ref : ref.slice(0, dot);
      const channel: string = dot < 0 ? "" : ref.slice(dot + 1);
      if (!(upstream in producers)) {
        throw new ComfyError(
          "stage " +
            JSON.stringify(sid) +
            " input " +
            JSON.stringify(name) +
            " wires " +
            JSON.stringify(ref) +
            " — the upstream stage declares no mergeable producer for it",
        );
      }
      // `upstream in producers` was just proved — the table read
      // casts (the ?? {} / ?. tolls are uncoverable arms, never
      // runtime paths; 2026-09-12).
      const table = producers[upstream] as Record<string, string>;
      const ups: string[] = Object.keys(table).filter(
        (n: string): boolean => table[n] === channel,
      );
      if (ups.length === 0) {
        throw new ComfyError(
          "stage " +
            JSON.stringify(sid) +
            " input " +
            JSON.stringify(name) +
            " wires channel " +
            JSON.stringify(channel) +
            " — upstream stage " +
            JSON.stringify(upstream) +
            " produces no such channel",
        );
      }
      links[name] = [ups[0] as string, 0];
    }
    linksByStage[sid] = links;
  }

  // ── PASS 2.5: THE UNLOAD SPLICE (F41) — one boundary per distinct
  // producer over the FromStage links; the downstream slot consumes
  // the boundary's through output, so the seam's eviction is
  // output-reachable and DAG-provably between the pair. An unwired
  // stage pair has NO provable seam and gets NO boundary — the DAG,
  // not the stage list, states the seam (walled, ARM 4). The knob is
  // the DOWNSTREAM stage's row params (the stage that starves
  // declares its entry gate — the vram_budget_mb symmetry); absent
  // = false = soft cache only, the film path's own default. ────────
  const boundaries: Record<string, EngineJson> = {};
  const bidOfProducer = new Map<string, string>();
  for (const sid of ids) {
    const links = linksByStage[sid] as Record<string, [string, number]>;
    const unload = (paramsByStage[sid] ?? {})["boundary_unload_models"] === true;
    for (const [name, link] of Object.entries(links)) {
      const producer = link[0] as string; // already namespaced "sidA::nid"
      let bid = bidOfProducer.get(producer);
      if (bid === undefined) {
        bid = "__unload$" + bidOfProducer.size;
        bidOfProducer.set(producer, bid);
        boundaries[bid] = {
          class_type: "MeliteBoundary",
          inputs: { through: [producer, 0], unload_models: unload },
        };
      }
      links[name] = [bid, 0]; // B's spell resolves THROUGH the boundary
    }
  }

  // ── PASS 3: namespace, gate, substitute. ─────────────────────
  const allLinks: Record<string, [string, number]> = {};
  for (const sid of ids) {
    const wf: Record<string, EngineJson> = wfs[sid] as Record<string, EngineJson>;
    const links: Record<string, [string, number]> = linksByStage[sid] as Record<
      string,
      [string, number]
    >;
    const stageIds: Set<string> = new Set(Object.keys(wf));
    const nsKeys: string[] = [];
    for (const [nid, node] of Object.entries(wf)) {
      const key: string = sid + "::" + nid;
      if (key in merged) {
        throw new ComfyError(
          "stage " +
            JSON.stringify(sid) +
            ": duplicate namespaced node " +
            JSON.stringify(key) +
            " — stage ids and node ids collided",
        );
      }
      merged[key] = namespaceWires(node, sid, stageIds);
      nsKeys.push(key);
    }
    Object.assign(allLinks, links);
    // ROW-4 file-slot gate: a producer link
    // may only land in a tensor slot — Load* file slots refuse.
    for (const key of nsKeys) {
      const node = merged[key] as Record<string, EngineJson>;
      const cls: string = String(node["class_type"] ?? "");
      if (!cls.startsWith("Load")) continue;
      const ins = node["inputs"];
      if (typeof ins !== "object" || ins === null || Array.isArray(ins)) continue;
      for (const [slot, val] of Object.entries(ins as Record<string, EngineJson>)) {
        if (typeof val === "string" && val.startsWith("$") && val.slice(1) in links) {
          throw new ComfyError(
            "stage " +
              JSON.stringify(sid) +
              " node " +
              JSON.stringify(key.split("::", 2)[1]!) +
              " (" +
              cls +
              "): input " +
              JSON.stringify(slot) +
              " carries the $spell " +
              JSON.stringify(val) +
              " — a producer link cannot land in a file slot. The merged path needs the arm's " +
              "tensor entry (drop the loader); the per-stage path owns the disk handoff",
          );
        }
      }
    }
    for (const key of nsKeys) {
      const node = merged[key] as Record<string, EngineJson>;
      merged[key] = rewriteSpells(
        node,
        links,
        initials,
        "stage " + JSON.stringify(sid) + " node " + JSON.stringify(key.split("::", 2)[1]!),
      ) as Record<string, EngineJson>;
    }
  }
  // THE BOUNDARIES JOIN THE MERGED GRAPH HERE — after the pass-3
  // loop, before the dangling gate, so assertWiresResolve proves BOTH
  // new link shapes resolve (boundary.through → producer ∈ merged;
  // B's slot → boundary ∈ merged). The ids cannot collide with the
  // `sid::nid` namespace (the joiner is `::`; pass 1 refused the
  // reserved `__unload$` prefix), and the harvest prefix walk
  // (`startsWith(sid + "::")`) never matches `__unload$*`, so no
  // stage's outputs/artifacts gain rows.
  Object.assign(merged, boundaries);
  // THE DANGLING GATE, ONCE, OVER THE WHOLE GRAPH (it always walked
  // the entire `merged` dict; calling it per stage could only ever
  // see a prefix, and the wires it judges now come from every stage).
  assertWiresResolve(merged, allLinks);
  return { workflow: merged };
}

export interface FlowResult {
  readonly stages: Record<string, MergeStageResult>;
  readonly promptId: string;
  /** THE REPLAY VERDICT (D11): true when the seated tap folded zero
   *  engine events before settlement — the engine served memo'd
   *  outputs without executing. Optional so older producers stay
   *  assignable: absent means unknown, never clean. */
  readonly replaySuspect?: boolean;
}

/** mergegraph.execute_flow port: plan, submit ONCE, tap-less poll,
 *  per-stage harvest.
 *
 *  NON-PLUGIN callers only (walls/probes/unit — no Context).
 *  Plugin paths (the flows-start worker) use
 *  ComfyUIHostService.executeFlow (same inner, fiber-owned prompts
 *  map + service-resolved server). Documented split, never two truths. */
export async function executeFlow(
  rows: MergeRow[],
  runDir: string,
  inputNames: Record<string, Record<string, string>>,
  initials: Record<string, EngineJson>,
  opts: ExecuteOpts = {},
  serverOverride: string = "",
): Promise<FlowResult> {
  const server: string =
    serverOverride !== "" ? serverOverride : resolveEngineBaseUrl();
  return executeFlowInner(rows, runDir, inputNames, initials, opts, server, ACTIVE);
}

/** Shared merged core (no resolution, no registry choice). */
export async function executeFlowInner(
  rows: MergeRow[],
  runDir: string,
  inputNames: Record<string, Record<string, string>>,
  initials: Record<string, EngineJson>,
  opts: ExecuteOpts,
  server: string,
  active: Map<string, ActivePrompt>,
): Promise<FlowResult> {
  const plan = planMerge(rows, { ...initials }, inputNames);
  const client = sdkClient(server);
  // THE MERGE SEAM'S NO-ADDITION CLAIM IS WALLED (the li-bb stroke,
  // 2026-10-11 — this comment used to claim a names-walk that
  // existed nowhere, then claimed the engines adapter's post-splice
  // seat would catch an added name, which walks for other laws).
  // wire-order.spec.ts's "the merge adds no names" block now pins it
  // AT THE SEAM: the merged key set IS the namespaced union, every
  // node's top-level keys and input keys are its source's exactly,
  // class_type and _meta untouched — and the mutations that grow a
  // key in namespaceWires or rewriteSpells red it by name. The day
  // the merge learns to ADD a name legitimately, that wall is where
  // the law gets restated — and this comment moves with it.
  // THE DAY CAME (F41, 2026-11-01): the merge adds exactly the
  // `__unload$N` MeliteBoundary pass-seam boundaries, one per
  // distinct FromStage producer. The law restated where the comment
  // said it must be: wire-order.spec's block carries boundary-key
  // accounting (STAGE keys stay exactly the namespaced union; the
  // boundary keys are exactly the `__unload$` set, class
  // MeliteBoundary, inputs through+unload_models only), and
  // tests/walls/ts/suites/merge-unload-boundary.spec.ts walls the
  // splice itself — presence, position/reachability, shape purity,
  // no-vibe boundaries, the knob.
  // THE VRAM HEADROOM GATE (the merge arm of the "ComfyUI should
  // prevent oom" law, 2026-10-23 — the estate never evicts, ComfyUI
  // manages VRAM auto): the merged run's budget is the MAX of its
  // stages' declared budgets (one engine, one device — the peak
  // stage owns the headroom requirement, the sum would over-refuse).
  // Same door as the single path: prove it or refuse loud, before
  // the merged submit — never a /free.
  let vramBudget: number | undefined;
  for (const r of rows) {
    const b: number | undefined = normalizeVramBudgetMb(r.params["vram_budget_mb"]);
    if (b !== undefined && (vramBudget === undefined || b > vramBudget)) vramBudget = b;
  }
  if (vramBudget !== undefined) {
    await ensureVramHeadroom(server, vramBudget, client);
  }
  const staged = await uploadReferenced(client, plan.workflow, { runsRoot: dirname(String(runDir)), stateRoots: opts.stateRoots });
  // THE CHAIN-SELECTION DOOR, THE MERGE ARM (F19 residual, 2026-11-13):
  // the card door composes the upscale arm through THIS path, and the
  // resolver rode only executeSingleInner — a held store spelling
  // submitted the CheckpointManager's bare run name and the engine died
  // at branch_scope's json.loads (the F35 skill's "dead past the door"
  // burn, live on the flow path). Same additive door: a graph with no
  // bare spellings makes zero traffic; an unknown run refuses loud
  // before the merged submit.
  const resolvedWorkflow = await resolveH3ChainSelections(client, staged.graph);
  // the submit bound (audit P-E5): POST /prompt rides the same
  // 180s fuse the upload plane already answers to
  const { promptId, clientId } = await withBound(
    () => submitPrompt(client, resolvedWorkflow),
    180_000,
    "POST /prompt",
  );
  active.set(String(runDir), { promptId, clientId, server });
  // THE PROGRESS TAP: the merged submit mints ONE client — every
  // stage's row shares the same live fold (the report consumer
  // stamps each stage; the stages share the run).
  // THE TAP INSIDE THE FENCE (audit M-S8): a synchronous throw from
  // the tap must not skip the finally — the active row and the
  // client both die with the run. Declared here, seated inside.
  let unhook: ProgressTap | null = null;
  // the merged deadline: the SUM of the stages' own budgets;
  // per-stage floors apply.
  let budget: number = 0;
  for (const r of rows) {
    budget += normalizeTimeoutS(r.params["timeout_s"]);
  }
  const floor: number = Math.max(budget, 2400);
  const deadline: number = Date.now() + floor * 1000;
  try {
    unhook = hookProgress(client, promptId, opts.report);
    let entry: Record<string, EngineJson> = await waitTerminal(
      client,
      promptId,
      deadline,
      opts.shouldStop ?? ((): boolean => false),
      // the poll-side execution-start marker (B16): the socket-less
      // backstop — the first /queue read that finds us running
      opts.report === undefined
        ? undefined
        : {
            onQueued: (): void => opts.report?.(executionPhaseUpdate("queued")),
            onExecutionStart: (): void => opts.report?.(executionPhaseUpdate("started")),
          },
    );
    // THE H3 CHAIN REQUEUE DRIVER — THE MERGE SEAT (2026-10-28
    // retest gap 3: "an estate bench run in requeue mode stops
    // after scene 1 with the handoff pending and nothing re-queues
    // it"). The single-prompt seat has driven the loop since the
    // swap-chain burn, but EVERY estate run rides the MERGED path
    // here — which harvested scene 1's terminal entry and declared
    // the run complete with the handoff still pending. Same driver,
    // same choreography (claim → patch LoopStart to the owed scene →
    // queued → submit → consumed), the deadline re-armed per scene
    // on the same merged floor; outputs then harvest from the FINAL
    // entry (the film assembles only there). Non-chain graphs carry
    // no requeue row and pass through untouched.
    entry = await driveH3ChainRequeue(client, entry, staged.graph, {
      report: opts.report,
      shouldStop: opts.shouldStop,
      deadline: (): number => Date.now() + floor * 1000,
      activeKey: String(runDir),
      active,
      retap: (nextId: string): void => {
        unhook?.();
        unhook = hookProgress(client, nextId, opts.report);
      },
    });
    const allOutputs = entry["outputs"];
    const allRec: Record<string, EngineJson> =
      typeof allOutputs === "object" && allOutputs !== null && !Array.isArray(allOutputs)
        ? (allOutputs as Record<string, EngineJson>)
        : {};
    const results: Record<string, MergeStageResult> = {};
    for (const r of rows) {
      const prefix: string = r.stageId + "::";
      const subOutputs: Record<string, EngineJson> = {};
      for (const [k, v] of Object.entries(allRec)) {
        if (k.startsWith(prefix)) subOutputs[k.slice(prefix.length)] = v;
      }
      const stageDir: string = join(String(runDir), r.stageId);
      const records = await fetchOutputArtifacts(client, stageDir, {
        outputs: subOutputs,
      }, r.params["timeout_s"]);
      const arts: string[] = records.map((record) => record.path);
      // THE OPTIONAL BINDINGS (the plan path's own law, line ~178:
      // outputNodes ?? {} — a row without bindings harvests
      // unbound, never crashes the merge).
      const nodeBindings = Object.fromEntries(
        Object.entries(r.outputNodes ?? {}).map(([channel, node]) => [channel, String(node)]),
      );
      const outputs: Record<string, EngineJson> = publishOutputChannels(
        r.outputs,
        arts,
        nodeBindings,
        records,
      );
      assertPublishedOutputChannels(r.outputs, outputs, nodeBindings);
      // THE QVOICE CHANNEL (the export FULL PATH): the minted path
      // rides the stage result verbatim — same law as the single
      // path, the merge just walks per-stage subOutputs.
      const qvoice: string = qvoicePathsOf(subOutputs);
      if (qvoice !== "") outputs["qvoice_path"] = qvoice;
      // THE LOUDNESS RECEIPT (§39): same law as the single seat —
      // the merge walks per-stage subOutputs, the reading rides the
      // stage's result rows verbatim.
      const loud = loudnessOf(subOutputs);
      if (loud !== null) outputs["loudness"] = loud;
      // THE FRESHNESS RECEIPT (the loudness sibling), per-stage law.
      const fresh = qvoiceFreshnessOf(subOutputs);
      if (fresh !== null) outputs["voice_freshness"] = fresh;
      // THE CHAIN STORE HARVEST (the F35 write side, the merged seat's
      // parity law): the completion row rides exactly ONE stage's
      // subOutputs (the final scene's) — that stage's result stamps
      // the store the run left, the single seat's stamp-the-stage law;
      // runsExecute spreads the stage outputs onto result_outputs
      // verbatim, so the run row answers "which store did I leave".
      const chainStore = h3ChainStoreOf(subOutputs);
      if (chainStore !== null) outputs["chain_store"] = chainStore;
      results[r.stageId] = {
        outputs,
        artifacts: arts,
      };
    }
    return {
      stages: results,
      promptId,
      // THE REPLAY VERDICT (D11, 2026-10-11): the single path's
      // sibling — a seated tap that folded no engine events while
      // the run completed means the engine served memo'd outputs
      // without executing (byte-identical graphs replay the
      // previous film in ~0.01s, no ws events, frozen tile).
      replaySuspect:
        unhook !== null && unhook.tapAlive() && unhook.tapEvents() === 0,
    };
  } finally {
    unhook?.();
    client.close();
    active.delete(String(runDir));
  }
}
