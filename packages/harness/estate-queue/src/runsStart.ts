import { CARD_PLANE_ENGINE, type DraftId } from "@melite/contracts/benchStage"
import { assertNever } from "@deepseek-ai/dsh-util-values"
// runsStart.ts — the start arm's pure chain, re-homed VERBATIM from
// the dead flowsRun door (REBUILD-6): the flow_inline structural
// compile (frozen texts over the admission verdicts in
// ./runsGates.ts) and the registration tail (mint + dir + the rich
// run row). Refusals keep the door's byte-pinned prose as tagged
// unions — the remote maps them to the protocol's ONE RemoteError.
//
// SCOPE (2026-10-10, the records audit's S1 — this header described
// a scope two strokes out of date and now contradicted its own body):
// this module is the start arm's chain for EVERY run shape the runs
// service registers — {model:} card runs, {flow:} registry runs,
// {flow_inline:} inline runs, and MULTI-STAGE bench rows. The
// refusals that remain are the ones listed at their own arms: the
// compile gates (an unknown node, an undeclared input, a dead wire,
// a self-wire) and the initial gate (a missing FromStage initial).

import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import type { EngineJson } from "@melite/comfyui-cordis";
import { FlowError } from "./runsValidateShared.ts";
import type { FlowStageRow } from "./runsValidateShared.ts";
import {
  AGENT_ENGINE_ID,
  CRAFT_ENGINE_ID,
  COMFYUI_ENGINE_ID,
  engineIdOk,
} from "@melite/engine-contract";
import {
  FLOW_INLINE_TOP_VOICE,
  INLINE_TOP_KEYS,
  STAGE_KEYS,
  checkFlowInlineTop,
  checkFlowStage,
} from "./runsGates.ts";
import { appendLedger, graphReceiptFoldOf, outRootFor, refusal, sidecarDoc, sidecarStageOf, variantOfBodies, writeJsonAtomic } from "./queue.ts";
import type { GraphReceiptStageRow, QueueRefusal } from "./queue.ts";
import type { LifecycleLatch } from "./lifecycleLatch.ts";
import { toRemoteError } from "./runsRefusalVoices.ts";
import { rootsManifest } from "./rootsManifest.ts";
// the envelope-refusal SSOT lives in queueSubmit.ts (beside
// walkSubmitEnvelope, the one walker the registry delegates to) —
// re-exported here so the registry's import sites stay stable
export { envelopeRefusal, unknownDraftRefusal } from "./queueSubmit.ts";
// the doors twin's one home (the envelope-twin cure): the door set
// and both refusal texts ride queueSubmit's helpers
import { submitDoorsOf, ambiguousDoorsRefusal, noDoorRefusal } from "./queueSubmit.ts";
import { saveBenchSnapshotStages } from "@melite/contracts/benchSnapshot";
import { collectSourceRefs, resolveSourceRefs } from "./runsSourceEcho.ts";
import type { SourceEchoRef } from "./runsSourceEcho.ts";
import type { GraphRow } from "./queue.ts";
import type { RunId } from "./queueCore.ts";
import type { RunRecord } from "./runsTypes.ts";

/** The door's refusal shape (status carries the HTTP class; the
 *  remote folds it into RemoteError details). */
export type StartRefusal = QueueRefusal;

/** One compiled stage (the rim the worker splices). */
/** THE COMPILED→WIRE PROJECTION (audits F-S4/S5 — the start-side
 *  parity judge consumes wire rows, the door compiles its own):
 *  inputNames encodes the source ("stage.output" or
 *  "__initial__.key") — stage ids are legal identifiers, so the
 *  first dot splits a stage ref exactly; only string-valued
 *  outputs/expected ride (the wire contract's kind map — anything
 *  else skips judgment, never coerced). */
const kindEntries = (m: Record<string, EngineJson>): Array<{ name: string; kind: string }> => {
  const rows: Array<{ name: string; kind: string }> = [];
  for (const [name, v] of Object.entries(m)) {
    if (typeof v === "string") rows.push({ name, kind: v });
  }
  return rows;
};

export function compiledStageRow(st: CompiledStage): FlowStageRow {
  return {
    id: st.id,
    engine: st.engine,
    description: "",
    params: st.params,
    inputs: Object.entries(st.inputNames).map(([name, src]) => {
      if (src.startsWith("__initial__.")) {
        return { name, edge: { kind: "initial" as const, key: src.slice("__initial__.".length) } };
      }
      const dot = src.indexOf(".");
      return {
        name,
        edge: { kind: "stage" as const, stage: src.slice(0, dot), output: src.slice(dot + 1) },
      };
    }),
    outputs: kindEntries(st.outputs),
    expected: kindEntries(st.expected),
    card: "",
    cardIo: [],
    skipWhen: null,
  };
}

/** THE DOC-LOCAL DERIVATION (audits F-S4/S5): validate derives a
 *  row's expected kinds from the card ports BEFORE the lattice runs;
 *  a durable doc carries no cards, so the replay judge derives from
 *  the doc's own declared upstream outputs — an absent expected
 *  takes the upstream kind, and a wire to an upstream output the doc
 *  never declares refuses here with the lattice's link voice
 *  (kindsOk's mismatch arm would fire first and name the wrong
 *  fact). Declared expected rows re-judge exactly as validate did.
 *  An edge to a stage OUTSIDE the doc (the bench lane's cross-wire —
 *  the worker injects those stages at compose) is not doc-derivable
 *  and drops out of the judged rows: the judge runs only where the
 *  kinds were derivable, never a false refusal on the legal wire.
 *  A doc with ANY filled-outputs row skips the judge wholesale: its
 *  real channels live in the card plane (validate + the compose own
 *  those verdicts), and the doc is not self-describing. */
export function replayJudgeRows(compiled: { stages: CompiledStage[] }): FlowStageRow[] {
  if (compiled.stages.some((st) => !st.outputsDeclared)) return [];
  const rows: FlowStageRow[] = compiled.stages.map(compiledStageRow);
  const docStages = new Set(rows.map((r) => r.id));
  const outputsByStage = new Map(rows.map((r) => [r.id, new Map(r.outputs.map((o) => [o.name, o.kind]))]));
  const judged: FlowStageRow[] = [];
  for (const row of rows) {
    const expected = new Set(row.expected.map((e) => e.name));
    const inputs: FlowStageRow["inputs"] = [];
    for (const inp of row.inputs) {
      if (inp.edge.kind === "stage" && !docStages.has(inp.edge.stage)) {
        // the edge is undecidable without its stage — the declared
        // expected rides the same undecidability and drops with it
        row.expected = row.expected.filter((e) => e.name !== inp.name);
        continue;
      }
      inputs.push(inp);
      if (inp.edge.kind !== "stage") continue;
      const upstream = outputsByStage.get(inp.edge.stage);
      if (upstream === undefined) continue;
      const upstreamKind = upstream.get(inp.edge.output);
      if (upstreamKind === undefined) {
        throw new FlowError(
          "flow stage " +
            JSON.stringify(row.id) +
            " input " +
            JSON.stringify(inp.name) +
            ": stage " +
            JSON.stringify(inp.edge.stage) +
            " has no output named " +
            JSON.stringify(inp.edge.output) +
            " (declared outputs: " +
            JSON.stringify([...upstream.keys()].sort()) +
            ")",
        );
      }
      if (!expected.has(inp.name)) row.expected.push({ name: inp.name, kind: upstreamKind });
    }
    row.inputs = inputs;
    // A declared expected whose input never wired in-doc is supplied
    // by the compose plane (the card-port rows) — same
    // non-self-describing class as a filled output: skip the doc.
    const wired = new Set(inputs.map((i) => i.name));
    if (row.expected.some((e) => !wired.has(e.name))) return [];
    judged.push(row);
  }
  return judged;
}

export interface CompiledStage {
  readonly id: string;
  /** The DRAFT stage that declared this compiled stage (2026-10-22,
   *  the stuck-row cure's identity seam): the card arm composes the
   *  card SKELETON's id as `id` — the draft row is a different
   *  namespace (the client's own admission: run stage ids never
   *  equal draft stage ids) — so the settle mirror addresses the
   *  draft row by this, never by `id`. Absent when the compiler
   *  cannot know one (inline bodies with no bench doc). */
  readonly benchStageId?: string;
  /** The stage's engine id (stroke 53): the card plane's engine or 'mcp:<server>'
   *  — the door's engine gate admits exactly these; carried through
   *  to the run rows so the worker dispatches by it. */
  readonly engine: string;
  readonly params: Record<string, EngineJson>;
  readonly outputs: Record<string, EngineJson>;
  readonly expected: Record<string, EngineJson>;
  readonly outputNodes: Record<string, EngineJson>;
  readonly inputNames: Record<string, string>;
  /** The stage DECLARED its outputs (true = the outputs map or the
   *  cardIo table rode the doc — both are the doc's own tables, so
   *  the replay judge can read the channels. False = a fill supplied
   *  them from outside the doc (pre-one-table docs, whose engine-fill
   *  {default: ...} channels live nowhere the doc names). The replay
   *  judge judges only fully-declared docs. */
  readonly outputsDeclared: boolean;
}

/** flow_inline structural compile — door-verbatim (structure via
 *  the admission verdicts, voice here; the engine policy +
 *  default-fills below are value-domain, not type structure).
 *
 *  THE ENGINE GATE (stroke 53, the engine-generics seam): the
 *  engine id must be GRAMMATICAL (the card plane's engine or 'mcp:<server>',
 *  engine-contract's engineIdOk) AND known to the caller. The
 *  caller passes the live registry ids (the 'engines' seat when
 *  mounted); the default (CARD_PLANE_ENGINE) keeps every seat-less boot
 *  (fixtures, walls) on the pre-seam voice. */
export function compileFlowInline(
  inline: unknown,
  knownEngines: readonly string[] = [CARD_PLANE_ENGINE],
): { stages: CompiledStage[] } | StartRefusal {
  const top = checkFlowInlineTop(inline);
  if (top.kind === "not-object" || top.kind === "bad-stages") {
    return refusal(400, FLOW_INLINE_TOP_VOICE[top.kind], "invalid_request");
  }
  if (top.kind === "unknown-keys") {
    return refusal(
      400,
      "flow body carries unknown keys " +
        JSON.stringify(top.dead) +
        " — allowed: " +
        JSON.stringify([...INLINE_TOP_KEYS].sort()),
      "invalid_request",
    );
  }
  if (top.kind === "missing-id-stages") {
    return refusal(
      400,
      "flow body needs at least id and stages — got keys " +
        JSON.stringify(top.keys),
      "invalid_request",
    );
  }
  const rec: Record<string, unknown> = top.rec;
  const stages: CompiledStage[] = [];
  const rows = rec["stages"] as Record<string, unknown>[];
  for (let i: number = 0; i < rows.length; i++) {
    const checked = checkFlowStage(rows[i] as unknown);
    if (checked.kind === "not-object") {
      return refusal(
        400,
        "stage[" + i + "] must be an object",
        "invalid_request",
      );
    }
    if (checked.kind === "unknown-fields") {
      const st: Record<string, unknown> = checked.st;
      return refusal(
        400,
        "stage[" +
          i +
          "] " +
          JSON.stringify(String(st["id"] ?? "<no id>")) +
          ": body carries unknown field(s) " +
          JSON.stringify(checked.extras) +
          " — the schema declares " +
          JSON.stringify([...STAGE_KEYS].sort()) +
          " (extra=forbid at the door)",
        "invalid_request",
      );
    }
    if (checked.kind === "bad-id") {
      // (purge §7 P7 F-2 — the absence voice): a MISSING id must not
      // render as an invented empty string (present-but-empty). Only
      // the absent leg substitutes; an illegal-but-present id rides
      // verbatim. Walled at
      // tests/walls/ts/suites/run-door-single-resolve.spec.ts F-2.
      const sid: string = String(checked.st["id"] ?? "<absent>");
      return refusal(
        400,
        "stage id " + JSON.stringify(sid) + " is not a legal identifier",
        "invalid_request",
      );
    }
    const st: Record<string, unknown> = checked.st;
    // (the bad-id gate above refuses id-less stages — the id is a
    // string here.)
    const sid: string = st["id"] as string;
    const engine: string = String(st["engine"] ?? "");
    if (engine === "") {
      return refusal(
        400,
        "stage " + JSON.stringify(sid) + ": no engine named",
        "invalid_request",
      );
    }
    if (engine !== CARD_PLANE_ENGINE) {
      // Grammar first (drift in the id itself), then membership
      // (an id the gateway cannot serve). Both refuse with the
      // engine named — never a silent skip. The seat-less default
      // (the card plane's engine) keeps the pre-seam refusal for foreign ids.
      if (!engineIdOk(engine)) {
        return refusal(
          400,
          "flow_inline stage " +
            JSON.stringify(sid) +
            " names engine " +
            JSON.stringify(engine) +
            " — engine ids are " +
            COMFYUI_ENGINE_ID + ", " + CRAFT_ENGINE_ID + ", " +
            AGENT_ENGINE_ID +
            " or 'mcp:<server>' ([A-Za-z0-9_-]{1,32})",
          "invalid_request",
        );
      }
      if (!knownEngines.includes(engine)) {
        return refusal(
          400,
          "flow_inline stage " +
            JSON.stringify(sid) +
            " names engine " +
            JSON.stringify(engine) +
            " — this gateway serves registered engines only (" +
            (knownEngines.length === 0
              ? "none registered"
              : knownEngines.slice().sort().join(", ")) +
            ")",
          "preview_scope",
        );
      }
    }
    // No branch pruning on this gateway: skip_when is unported.
    if (st["skip_when"] !== undefined && st["skip_when"] !== null) {
      return refusal(
        400,
        "flow_inline stage " +
          JSON.stringify(sid) +
          ": skip_when is unported on this gateway",
        "preview_scope",
      );
    }
    // (the undefined guard above fired — the ?? below is dead.)
    if (st["card"] !== undefined && String(st["card"]) !== "") {
      return refusal(
        400,
        "flow_inline stage " +
          JSON.stringify(sid) +
          ": card= stages are unported on this gateway",
        "preview_scope",
      );
    }
    // A MALFORMED CONTAINER IS REFUSED, NOT COERCED (the coverage
    // audit's HIGH finding, proven independently by two auditors).
    // This door used to treat `params: ["x"]` and `inputs: ["x"]` as
    // absent: the run registered "clean", the operator saw a
    // completed run with its wiring silently gone, and
    // runs-start.spec.ts ASSERTED that silence. The bench door
    // refuses the same shapes (bench/bad-wire) — two seats, one
    // shape, opposite judgments. The bench is right: a container that
    // cannot be read is not an absent container.
    for (const key of ["params", "inputs", "outputs", "expected"] as const) {
      const raw: unknown = st[key];
      if (raw === undefined) continue;
      if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
        return refusal(
          400,
          "flow_inline stage " + JSON.stringify(sid) + ": " + key +
            " must be an object (got " +
            (raw === null ? "null" : Array.isArray(raw) ? "array" : typeof raw) +
            "); a shape that cannot be read is refused here, not dropped — a dropped " +
            key + " makes the run register without it",
          "invalid_request",
        );
      }
    }
    // AND A MALFORMED BINDING inside a well-formed container, for the
    // same reason: `{stage: "up"}` with no output channel is a wire
    // that resolves to nothing, and dropping it is indistinguishable
    // from never having wired it.
    const rawInputs = st["inputs"] as Record<string, unknown> | undefined;
    for (const [name, ref] of Object.entries(rawInputs ?? {})) {
      const rr = ref as Record<string, unknown>;
      const shaped = typeof rr === "object" && rr !== null && !Array.isArray(rr);
      if (shaped && (typeof rr["stage"] === "string" && typeof rr["output"] === "string")) continue;
      if (shaped && typeof rr["initial"] === "string") continue;
      return refusal(
        400,
        "flow_inline stage " + JSON.stringify(sid) + ": input " + JSON.stringify(name) +
          " is neither {stage, output} nor {initial} (got " + JSON.stringify(ref) +
          ") — a wire that cannot be read is refused here, not dropped",
        "invalid_request",
      );
    }
    const params: Record<string, EngineJson> =
      typeof st["params"] === "object" && st["params"] !== null && !Array.isArray(st["params"])
        ? (st["params"] as Record<string, EngineJson>)
        : {};
    // THE NESTED CONTAINER rides the same law (P7 B2): params is the
    // stage's own object, but params.output_nodes is the
    // artifact-binding surface — a malformed value is refused here,
    // not dropped into {}. Absent stays legal (the fill below).
    const rawNodes: unknown = params["output_nodes"];
    if (
      rawNodes !== undefined &&
      (typeof rawNodes !== "object" || rawNodes === null || Array.isArray(rawNodes))
    ) {
      return refusal(
        400,
        "flow_inline stage " + JSON.stringify(sid) + ": params.output_nodes" +
          " must be an object (got " +
          (rawNodes === null ? "null" : Array.isArray(rawNodes) ? "array" : typeof rawNodes) +
          "); a shape that cannot be read is refused here, not dropped — a dropped " +
          "output_nodes makes the run register without it",
        "invalid_request",
      );
    }
    // THE ONE TABLE (2026-11-01): an empty outputs map means
    // "undeclared" — the compiler reads the stage's OWN card_io
    // table (the card's declared output channels, carried on the
    // row), never the engine registry (membership-only since the
    // cure: it names no kinds). A stage with neither refuses here,
    // in the door's voice, naming the fix — a fabricated
    // {default: <engine kind>} once bound the retired music-native
    // wrapper's audio channel as image (the row died 2026-11-14).
    const declaredOutputs: unknown = st["outputs"];
    const outputsDeclared =
      typeof declaredOutputs === "object" && declaredOutputs !== null &&
      !Array.isArray(declaredOutputs) &&
      Object.keys(declaredOutputs as Record<string, unknown>).length > 0;
    const rawCardIo: unknown = st["card_io"];
    const cardIoDeclared =
      typeof rawCardIo === "object" && rawCardIo !== null &&
      !Array.isArray(rawCardIo) &&
      Object.keys(rawCardIo as Record<string, unknown>).length > 0;
    let outputs: Record<string, EngineJson>;
    if (outputsDeclared) {
      outputs = declaredOutputs as Record<string, EngineJson>;
    } else if (cardIoDeclared) {
      outputs = rawCardIo as Record<string, EngineJson>;
    } else {
      return refusal(
        400,
        "flow_inline stage " + JSON.stringify(sid) + " declares no outputs and carries no card_io — " +
          "name every produced channel on the stage (outputs={'<channel>': <Kind>}) or carry the card's " +
          "declared cardIo table; the engine registry names engines, never their outputs",
        "invalid_request",
      );
    }
    const expected: Record<string, EngineJson> =
      typeof st["expected"] === "object" && st["expected"] !== null && !Array.isArray(st["expected"])
        ? (st["expected"] as Record<string, EngineJson>)
        : {};
    const outputNodes: Record<string, EngineJson> =
      typeof params["output_nodes"] === "object" &&
      params["output_nodes"] !== null &&
      !Array.isArray(params["output_nodes"])
        ? (params["output_nodes"] as Record<string, EngineJson>)
        : {};
    const inputNames: Record<string, string> = {};
    const inputs = st["inputs"];
    if (typeof inputs === "object" && inputs !== null && !Array.isArray(inputs)) {
      for (const [name, ref] of Object.entries(inputs as Record<string, unknown>)) {
        const rr = ref as Record<string, unknown>;
        if (
          typeof rr === "object" && rr !== null && !Array.isArray(rr) &&
          typeof rr["stage"] === "string" && typeof rr["output"] === "string"
        ) {
          inputNames[name] = String(rr["stage"]) + "." + String(rr["output"]);
        } else {
          // the binding wall above already refused every entry that
          // is neither {stage, output} nor {initial} — reaching the
          // else means the {initial} shape, no re-test needed
          inputNames[name] = "__initial__." + String(rr["initial"]);
        }
      }
    }
    // THE SPELL GATE (2026-10-09, the operator's live refusal): a
    // $spell in params resolves against EXACTLY this inputNames map
    // at the merge (rewriteSpells) — a spell naming no wired input
    // used to pass this door and die mid-run with 'workflow carries
    // $image1'. THE DOOR COVERS WHAT THE RUN WILL DO: refuse here,
    // in the door's voice, naming the spell and the fix.
    const ghosts: string[] = [];
    const sweep = (v: unknown): void => {
      if (typeof v === "string") {
        if (v.startsWith("$") && !(v.slice(1) in inputNames)) ghosts.push(v);
      } else if (Array.isArray(v)) {
        for (const x of v) sweep(x);
      } else if (typeof v === "object" && v !== null) {
        for (const x of Object.values(v as Record<string, unknown>)) sweep(x);
      }
    };
    sweep(params);
    if (ghosts.length > 0) {
      return refusal(
        400,
        "flow_inline stage " +
          JSON.stringify(sid) +
          ": params carry " +
          JSON.stringify([...new Set(ghosts)].sort()) +
          " but the stage wires no input of that name — the merge would refuse it at run time ('$name' must name a FromStage-wired input or a request initial; name it or wire it)",
        "invalid_request",
      );
    }
    stages.push({ id: sid, engine, params, outputs, outputsDeclared: outputsDeclared || cardIoDeclared, expected, outputNodes, inputNames });
  }
  return { stages };
}

/** The door-selection gate: exactly one of flow / flow_inline /
 *  model, in DOOR order for the ambiguity text (resolve_request
 *  302). Returns the selected door key, or the refusal. The
 *  `draftBench` option admits the DRAFT DOOR: a body with no door
 *  key over a live bench draft (the tool's familyless bench walk
 *  presses {test, draft_id} alone — a model key would select the
 *  card arm and hit the board check), which the caller restages
 *  onto the wired-bench compose. */
export function selectSubmitDoor(
  body: Record<string, unknown>,
  opts: { draftBench?: boolean } = {},
): { door: "flow" | "flow_inline" | "model" | "draft" } | StartRefusal {
  const doors: string[] = submitDoorsOf(body);
  if (doors.length > 1) {
    return ambiguousDoorsRefusal(doors);
  }
  if (doors.length === 0) {
    if (opts.draftBench === true) return { door: "draft" };
    return noDoorRefusal();
  }
  return { door: doors[0] as "flow" | "flow_inline" | "model" };
}

/** The registration tail (door-verbatim): mint the id, route the
 *  out root on the test flag, build the rich run row. The caller
 *  (the remote) enqueues it on the queue core + kicks the pump.
 *  Returns the row and its queue position. */
export async function registerCompiledRun(args: {
  compiled: { stages: CompiledStage[] };
  /** The queue seat's lifecycle latch (owned 2026-11-20): read at
   *  the enqueue gate below — a teardown that started since the
   *  press's first read refuses the mint here. */
  lifecycleLatch: LifecycleLatch;
  testFlag: boolean;
  /** The start body's own execute ceiling (the F8 burn; absent = the
   *  queue config decides). */
  executeCeilMs?: number;
  draftId: DraftId;
  stateRoot: string;
  enqueue: (row: { runId: RunId; status: string; error: string; createdAt: number; draftId: DraftId; testFlag: boolean; stopFlag: boolean }) => number;
  /** F-6(b) admission warnings (computed pre-registration by the
   *  start door — the film lane's VRAM-pressure warn): stamped on
   *  the record and the queued sidecar. Absent means none. */
  warnings?: string[];
  /** The {model:} card door carries its own run identity (minted
   *  BEFORE phase-2 compose — a refusal names its field, never a
   *  zombie slot) + the pipeline/cardId/request body for the
   *  registration writes. */
  /** THE DOOR IS REQUIRED, AND ITS RUN ID WITH IT (the operator's
   *  live refusal, 2026-09-28: "run sources resolve nowhere (1 dead:
   *  run-65dc3ee505ef-…/gen)").
   *
   *  This used to be `door?:` with `door?.runId ?? newRunId()`
   *  below — a SECOND PRODUCER of the run id, living in the start
   *  chain. Every composed graph carries its own `${runId}/gen`
   *  output prefix, so the id is not a label on a run, it is an
   *  INPUT to every stage's composition: two producers means the
   *  graph and the run can name different runs, and the forward
   *  references become dead sources.
   *
   *  THE CONTRACT NOW FORBIDS THE SECOND PRODUCER: `door` and its
   *  `runId` are required, and there is no fallback mint anywhere in
   *  this function. A caller that forgets the id does not get a
   *  second one — it does not COMPILE. That is the difference
   *  between a wall (which can be forgotten, and was) and a type
   *  (which cannot be forgotten at all). */
  door: {
    runId: RunId;
    pipeline: string;
    /** The card arm's identity (card snapshot law). The inline
     *  REPLAY arm (stroke 83 boot resurrect) reuses a run id with
     *  NO card identity — cardId undefined means no snapshot is
     *  stamped and pipeline still rides the door. */
    cardId?: string;
    requestBody: Record<string, unknown>;
    /** THE ADMITTED RECIPE (the F27 cure): the card doc the door
     *  admitted — envelope lifted, stanza unwrapped by the one lift —
     *  stamped beside the raw request echo so restore pastes what
     *  RAN, never a later draft edit. Absent on inline runs. */
    cardRecipe?: { card: string; params: Record<string, unknown> };
    /** The flow arms' request initials (the start body's values for
     *  the flow's declared initial validators, extracted after the
     *  compile-time gate passed): threaded to the engine merge so
     *  `$spell` params resolve. Absent when the flow declares no
     *  initials, on the card arm, and on a hand-authored or
     *  bench-composed inline doc. */
    initials?: Record<string, EngineJson>;
    /** The FILE-kind subset of initials' keys (photo | glb) — the
     *  claim-time re-probe's contract (the row stamps it beside
     *  initials so the pump knows which entries to re-judge on
     *  disk). Absent when no file initials ride. */
    initialFileKeys?: string[];
    /** The bench doc read at submit (stroke 45d) — the FULL workflow
     *  the run was born from (all stages + intent), stamped verbatim
     *  so the wand restores the whole flow, not just the ran card. */
    benchDoc?: Record<string, unknown>;
    /** The card arm's family (audit 2026-10-22): stamped on the run
     *  row so the pump's claim-time presence re-probe can re-run the
     *  lane gate — weights can leave between press and claim. */
    fam?: string;
    /** The flow arm's {stageId: fam} ledger for the same probe (the
     *  stage rows stay schema-clean). */
    stageFams?: Record<string, string>;
    /** THE GRAPH-RECEIPT LEDGER (the silent UI-drop purge's P1):
     *  the per-stage queue-time doc→graph evidence rows, keyed by
     *  stage id. The flow/bench arms fill it through
     *  composeCardStageRow's receiptsOut; the card arm stamps its
     *  own single-stage row. Stamped on the run as the folded
     *  run-level receipt (per-stage rows inside), beside
     *  compose_echo — card-composed runs ride it; inline runs carry
     *  none (nothing composed). */
    graphReceipts?: Record<string, GraphReceiptStageRow>;
  };
}): Promise<{ run: RunRecord; queuePosition: number } | StartRefusal> {
  const { compiled, lifecycleLatch, testFlag, executeCeilMs, draftId, stateRoot, enqueue, door } = args;
  // THE ONE RUN ID (see the type above): the caller's. There is no
  // second producer here, and there cannot be one without failing the
  // compiler.
  const runId: RunId = door.runId;
  // THE SOURCE-ECHO GUARD (the source-echo law, 2026-09-23): every
  // compiled stage's params are swept for source pointers BEFORE the
  // run dir exists — a dead source refuses here with its URL named,
  // never mid-render, and nothing registers. The roots are the
  // manifest (own root first — the media server's own walk); tails
  // fall through to the lane cwd, the stager's own order. The run's
  // own id is exempt (the compose writes its future output path
  // into the graph — a forward reference, not a source).
  const roots: string[] = rootsManifest(stateRoot);
  let sources: SourceEchoRef[];
  try {
    sources = resolveSourceRefs(
      collectSourceRefs(compiled.stages.map((s) => s.params)),
      roots,
      process.cwd(),
      runId,
    );
  } catch (e) {
    return refusal(400, (e as Error).message, "invalid_request", "params");
  }
  const dir: string = join(outRootFor(stateRoot, testFlag), runId);
  mkdirSync(dir, { recursive: true });
  // THE MULTI-STAGE ROW (2026-09-25, the curated-lane lift): every
  // compiled stage rides the run row — one GraphRow + one RunStageRow +
  // one params/outputNodes slot each, input_names carrying the
  // cross-stage wiring the merged walk consumes. The single-stage
  // shape is the N=1 case of this SAME loop (byte-identical row for
  // the one-stage docs the gateway served before).
  const createdAt: number = Date.now() / 1000;
  const graphRows: GraphRow[] = compiled.stages.map((st: CompiledStage): GraphRow => ({
    id: st.id,
    type: st.engine,
    input_from: [],
    input_names: { ...st.inputNames },
    outputs: { ...st.outputs },
    params: { ...st.params },
  }));
  // THE BENCH INCARNATION (W-3 / F3-11, 2026-11-05): the start
  // door's bench doc read is the run's incarnation — both register
  // arms carry the same doc they judged (benchStageIdOf), so the
  // stamp rides the door, never a re-read. Stamped once here; every
  // sidecar rewrite carries it (sidecarFacesOf). Absent on pre-cure
  // benches (no epoch, no key — never guessed).
  const benchEpochRaw: unknown = door.benchDoc?.["epoch"];
  const benchEpoch: string | undefined =
    typeof benchEpochRaw === "string" && benchEpochRaw !== "" ? benchEpochRaw : undefined;
  const run: RunRecord = {
    runId,
    status: "queued",
    stages: compiled.stages.map((st: CompiledStage, i: number) => ({
      id: st.id,
      ...(st.benchStageId !== undefined ? { benchStageId: st.benchStageId } : {}),
      name: st.id,
      index: i,
      status: "pending",
      engine: st.engine,
      outputs: { ...st.outputs },
      expected: { ...st.expected },
    })),
    skippedStages: [],
    artifacts: [],
    error: "",
    draftId,
    dir,
    testFlag,
    executeCeilMs,
    stopFlag: false,
    params: compiled.stages.map((st: CompiledStage): Record<string, EngineJson> => ({ ...st.params })),
    createdAt,
    pipeline: "flow_inline",
    graphRows,
    outputNodes: compiled.stages.map((st: CompiledStage): Record<string, EngineJson> => ({ ...st.outputNodes })),
    initials: { ...door.initials },
    ...(door.initialFileKeys !== undefined && door.initialFileKeys.length > 0
      ? { initialFileKeys: [...door.initialFileKeys] }
      : {}),
    // THE BENCH INCARNATION rides the row (W-3 / F3-11) — the queued
    // sidecar stamps it, the claim/settle rewrites carry it verbatim.
    ...(benchEpoch !== undefined ? { benchEpoch } : {}),
  };
  run.inputNames = Object.fromEntries(
    compiled.stages.map((st: CompiledStage): [string, Record<string, string>] => [st.id, { ...st.inputNames }]),
  );
  if (args.warnings !== undefined && args.warnings.length > 0) {
    run.warnings = [...args.warnings];
  }
  // THE DOOR IS REQUIRED (the run id is read from it above) — the
  // door-undefined guards and the `?.`/`??` vestiges of the old
  // optional door were dead legs, pruned with the door law. (The
  // re-audit caught three survivors this comment once overclaimed
  // as gone — the benchDoc gate, the benchRec read, and the
  // variant-lift body — pruned in the same law, 2026-10-16.)
  run.pipeline = door.pipeline;
  if (door.cardId !== undefined) run.cardId = door.cardId;
  // THE CLAIM-TIME RE-PROBE'S KEY (audit 2026-10-22): the presence
  // gate ran at press; weights can leave between press and claim.
  // The row carries the card arm's family so the pump re-probes at
  // claim and fails loud with the lane voice — never an unnamed
  // engine-side death. Flow stages stamp fam per stage row.
  if (door.fam !== undefined && door.fam !== "") run.fam = door.fam;
  if (door.stageFams !== undefined && Object.keys(door.stageFams).length > 0) {
    run.stageFams = door.stageFams;
  }
  // THE CARD SNAPSHOT LAW (stroke 45, the operator's wand complaint):
  // _flow.json's stage faces are HOLLOW (ids/status only) — the card
  // + params that actually ran were recorded nowhere, so "restore the
  // workflow that made this image" could only re-read the MUTABLE
  // bench draft and serve whatever it holds NOW. The card arm knows
  // the exact card + body here; they ride the sidecar verbatim. The
  // wand reconstructs from THIS, never from the living bench.
  // THE SNAPSHOT IS NOT THE CARD ARM'S PRIVILEGE (the adversarial
  // verification, 2026-09-28). The whole block was gated on
  // `cardId !== undefined`, which a BENCH-COMPOSED run never sets —
  // so Run ALL registered a run with no snapshot at all, and the
  // wand's "restore the workflow that made this" fell back to the
  // LIVE bench draft, which is exactly the staleness this law was
  // built to kill. The card identity and the bench identity are
  // separate facts and each rides when it exists.
  if (door.cardId !== undefined) {
    run.cardSnapshot = {
      card: door.cardId,
      params: door.requestBody,
    };
    if (door.cardRecipe !== undefined) run.cardRecipe = door.cardRecipe;
  }
  if (door.benchDoc !== undefined) {
    const benchStages = Array.isArray(door.benchDoc["stages"])
      ? door.benchDoc["stages"]
      : undefined;
    if (
      benchStages === undefined &&
      "stages" in door.benchDoc &&
      door.benchDoc["stages"] !== undefined
    ) {
      // THE MALFORMED-STAGES VOICE (P7 B3): a benchDoc carrying a
      // stages key that is not a stage list skipped the whole
      // snapshot with NO voice — restore then reconstructed from
      // the LIVE bench, unvoiced. The read-failure path warns
      // (runsRegistry N-S3); the malformed leg rides the same
      // shape: what was skipped and what restore falls back to.
      // Absent/empty stages keep their pinned silence (an empty
      // bench stamps nothing; a rev-only doc carries no list) — and
      // a present-but-undefined stages reads as absent: the door's
      // coercion spread materializes `stages: undefined` for a
      // stages-less draft, and JSON drops that key on the sidecar
      // anyway, so voicing it would warn every stages-less bench
      // run for the spread's own artifact.
      const rawStages: unknown = door.benchDoc["stages"];
      run.warnings = [
        ...(run.warnings ?? []),
        "bench snapshot: bench stages is not a usable stage list (got " +
          (rawStages === null ? "null" : Array.isArray(rawStages) ? "array" : typeof rawStages) +
          ") — only the card snapshot rode; restore reconstructs from the live bench",
      ];
    } else if (benchStages !== undefined && (benchStages as unknown[]).length > 0) {
      // THE BENCH-HEAD STAMP (2026-09-25, the maker's fabrication
      // finding): card-mode runs MINT their bench (the CARD BIRTH
      // law wants a doc-backed draft) while a studio user HAND-
      // COMPOSES one through melite_construct — and the snapshot
      // alone could not tell them apart. The bench's OWN log head
      // can: its author + kind say who wrote the bench the run was
      // born from, verbatim from the domain row (never a synthesized
      // label, never a guess — absent log, the key rides undefined
      // and the snapshot says only what was provably read).
      const benchLog: unknown = door.benchDoc?.["log"];
      const head: Record<string, unknown> | undefined =
        Array.isArray(benchLog) && benchLog.length > 0 &&
        typeof benchLog[0] === "object" && benchLog[0] !== null &&
        !Array.isArray(benchLog[0])
          ? { ...(benchLog[0] as Record<string, unknown>) }
          : undefined;
      // THE SNAPSHOT CONTRACT (the operator's order, 2026-09-26:
      // "the saving should 100% be a schemamaster contract, that
      // way we know 100% if it will load again"): the writer stamps
      // bench_snapshot THROUGH the shared contract in
      // @melite/contracts/benchSnapshot, never raw — run memory and
      // the era's self-naming model strip AT SAVE, authorship rides
      // 'restored' (the admission repair law's coordinate), and a
      // row that cannot load is DROPPED with a warning on the
      // sidecar (visible loss, never persisted-unloadable). The
      // guarantee is exact: everything saved under the contract
      // parses on the load side.
      const contracted = saveBenchSnapshotStages(benchStages);
      if (contracted.warnings.length > 0) {
        run.warnings = [
          ...(run.warnings ?? []),
          ...contracted.warnings.map((w: string): string => `bench snapshot: ${w}`),
        ];
      }
      if (contracted.stages.length > 0) {
        run.benchSnapshot = {
          stages: contracted.stages,
          intent: typeof door.benchDoc?.["intent"] === "string"
            ? door.benchDoc?.["intent"]
            : "",
          ...(head !== undefined ? { bench_head: head } : {}),
        };
      }
    }
  }
  // R3 durable queue (submit 1317-1351): the request rides
  // _request.json, the compiled document rides _flow.json,
  // and run.queued in the ledger is what a restart reconciles
  // against. The card door passes its body — coerced through the
  // snapshot-coercion law at the door (declared numerics restored,
  // BRIEF14 finding #2: the sidecar proves type integrity, the
  // seam/structure evidence rides unchanged); the inline door passes
  // the envelope's flow_inline doc below (same writes, same order).
  const requestBody: unknown = door.requestBody;
  // THE COMPOSE ECHO (the one-press/one-engine law, 2026-09-23: the
  // operator pressed carried, the engine received cut, and the run
  // left NO voice saying which — the film was 15 minutes of the
  // wrong seam and the post-mortem could only infer). Computed BEFORE
  // the durable writes, stamped ON them: the run record + the console
  // + the ledger row name the doc revision the compose read and the
  // seam values the engine actually received. "What did ComfyUI get?"
  // is one grep away, forever, on every run — the read-side half of
  // the law (the write-side half is the client's run gate: the engine
  // never composes from a doc the press has not confirmed).
  const bodyRec = requestBody as Record<string, unknown>;
  const echoCalls: Array<Record<string, unknown>> = Array.isArray(bodyRec?.["calls"])
    ? bodyRec["calls"] as Array<Record<string, unknown>>
    : [];
  const benchRec = door.benchDoc as { bench?: { rev?: unknown } } | undefined;
  const benchRev = typeof benchRec?.bench?.rev === "number" ? benchRec.bench.rev : null;
  if (echoCalls.length > 0) {
    const seam = echoCalls
      .map((c) => (typeof c["transition"] === "string" ? c["transition"] : "carry"))
      .join(",");
    run.composeEcho = { seam, calls: echoCalls.length, benchRev };
    console.log(`[compose] run=${runId} draft=${draftId} calls=${echoCalls.length} seam=${seam} bench_rev=${benchRev ?? "?"}`);
  }
  // THE SOURCE ECHO STAMP (the same law, source-side): the resolved
  // files ride the record, the console, and the ledger row — "what
  // created this run" is one grep away, forever. Sourceless runs
  // stamp nothing.
  if (sources.length > 0) {
    run.sourceEcho = { refs: sources.map((s) => ({ url: s.url, file: s.file })) };
    console.log(`[sources] run=${runId} draft=${draftId} refs=${sources.length} ${sources.map((s) => s.url).join(",")}`);
  }
  // THE VARIANT STAMP (commission 033's self-critique #5,
  // 2026-09-24): the lane the run rides (voicedesign vs
  // customvoice) names itself at BIRTH — the 033 ledger read
  // pipeline qwen3-tts-voicedesign on both a design run and a
  // performing run, indistinguishable. run.params first, the exact
  // submitted body (card snapshot / request body) as fallback —
  // the export-name stamp's 024 lesson. Variant-less runs stamp
  // nothing (the lift returns undefined; absent, never guessed).
  const regVariant = variantOfBodies([...run.params, door.requestBody])
  if (regVariant !== undefined) {
    run.variant = regVariant;
    console.log(`[variant] run=${runId} draft=${draftId} variant=${regVariant}`);
  }
  // THE GRAPH-RECEIPT STAMP (the silent UI-drop purge's P1 — the
  // seated cure): the per-stage rows the compose ledgers folded into
  // the run-level receipt — "which stated scalars did the composed
  // graphs actually carry" — beside compose_echo: the run record +
  // the console + the queued ledger row. EVIDENCE, never a refusal:
  // a dropped key is a receipt fact (the P0 census consumes it).
  // Card-composed runs ride it; inline runs carry no rows (nothing
  // composed) and stamp nothing. Rows fold in COMPILED stage order
  // (registration order, never ledger key order).
  if (door.graphReceipts !== undefined && Object.keys(door.graphReceipts).length > 0) {
    const rows: GraphReceiptStageRow[] = [];
    for (const st of compiled.stages) {
      const row: GraphReceiptStageRow | undefined = door.graphReceipts[st.id];
      if (row !== undefined) rows.push(row);
    }
    if (rows.length > 0) {
      run.graphReceipt = graphReceiptFoldOf(rows);
      const receipt = run.graphReceipt;
      console.log(
        `[graph-receipt] run=${runId} draft=${draftId} stages=${rows.length} nodes=${receipt.nodes} ` +
        `carried=${receipt.carried.length} dropped=${receipt.dropped.length} verdict=${receipt.verdict}` +
        (receipt.dropped.length > 0 ? ` dropped=[${receipt.dropped.join(",")}]` : ""),
      );
    }
  }
  await writeJsonAtomic(join(dir, "_request.json"), requestBody);
  await writeJsonAtomic(join(dir, "_flow.json"), sidecarDocFor(run));
  // THE LATCH RE-CHECK (round-18 registry audit R18L-01, 2026-10-10):
  // the press read the latch five awaits ago (RunsRegistry.start's
  // gate); a teardown whose guard passed on the then-empty census can
  // hold it by now. The sidecar above made this run visible to the
  // census, so any teardown from here on is refused by the guard —
  // the refused press removes the minted dir and answers the same
  // named code, having told the ledger nothing.
  const heldLifecycle = lifecycleLatch.inFlight();
  if (heldLifecycle !== null) {
    // The unlink is best-effort: a failed removal must not replace the
    // named 409 (the client would lose the retry-hint code) — but the
    // leftover queued sidecar poisons the teardown guard until a sweep
    // clears it, so the failure is logged loudly, never swallowed.
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch (cleanupError) {
      console.error(`[runs] refused press could not remove ${dir}:`, cleanupError);
    }
    throw toRemoteError(refusal(409,
      "refused: lifecycle " + heldLifecycle +
        " in flight — retry the press when it settles (the teardown holds the run gate until it completes)",
      "lifecycle_inflight"));
  }
  if (echoCalls.length > 0) {
    appendLedger(stateRoot, "run.queued", {
      run_id: runId,
      draft_id: draftId,
      pipeline: run.pipeline,
      ...(regVariant !== undefined ? { variant: regVariant } : {}),
      seam: run.composeEcho?.seam,
      calls: echoCalls.length,
      bench_rev: benchRev,
      sources: sources.length,
      // THE GRAPH-RECEIPT RIDES THE QUEUED ROW TOO (the [graph-receipt]
      // console line's durable twin — compact triad, the full receipt
      // lives on the sidecar).
      ...(run.graphReceipt !== undefined
        ? {
            graph_receipt: {
              nodes: run.graphReceipt.nodes,
              verdict: run.graphReceipt.verdict,
              dropped: [...run.graphReceipt.dropped],
            },
          }
        : {}),
    });
  } else {
    appendLedger(stateRoot, "run.queued", {
      run_id: runId,
      draft_id: draftId,
      pipeline: run.pipeline,
      ...(regVariant !== undefined ? { variant: regVariant } : {}),
      sources: sources.length,
      // THE GRAPH-RECEIPT RIDES THE QUEUED ROW TOO (same law).
      ...(run.graphReceipt !== undefined
        ? {
            graph_receipt: {
              nodes: run.graphReceipt.nodes,
              verdict: run.graphReceipt.verdict,
              dropped: [...run.graphReceipt.dropped],
            },
          }
        : {}),
    });
  }
  const queuePosition: number = enqueue(run);
  return { run, queuePosition };
}

/** The queued sidecar doc for a registered run (the queue.ts
 *  sidecarDoc over the row's live stage faces — the same writer
 *  the settle path rides). */
function sidecarDocFor(run: RunRecord): Record<string, unknown> {
  return sidecarDoc({
    runId: run.runId,
    status: "queued",
    error: "",
    stages: run.stages.map((s) => sidecarStageOf(s)),
    skippedStages: [],
    artifacts: [],
    createdAt: run.createdAt,
    testFlag: run.testFlag,
    draftId: run.draftId,
    pipeline: run.pipeline,
    // THE BENCH INCARNATION rides the queued sidecar too (W-3 /
    // F3-11 — the wand/restore and the list read disk, not memory).
    benchEpoch: run.benchEpoch,
    graph: run.graphRows,
    cardSnapshot: run.cardSnapshot,
    benchSnapshot: run.benchSnapshot,
    // F-6(b): admission warnings ride the queued sidecar (disk
    // rows carry them after a reload).
    warnings: run.warnings,
    // THE COMPOSE ECHO: what the engine received rides the queued
    // sidecar too (the wand/restore reads disk, not memory).
    composeEcho: run.composeEcho,
    // THE GRAPH RECEIPT: the queue-time doc→graph evidence rides the
    // queued sidecar too (same law — no card-composed run, no key).
    graphReceipt: run.graphReceipt,
    // THE SOURCE ECHO: the files that created the run ride the
    // queued sidecar too.
    sourceEcho: run.sourceEcho,
    // THE VARIANT: the lane rides the queued sidecar too (the
    // wand/restore reads disk, not memory).
    variant: run.variant,
  });
}
