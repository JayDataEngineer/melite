// types.ts — the engine Service Definition's pure types (the
// engine-generics seam). One contract covers every run-path engine — ComfyUI today, MCP
// servers next — with the runs lane as the sole Consumer. Engine
// ids are NAMED vocabulary (like tool names), grammar-pinned in
// engines.ts, never opaque (no Branded carrier: the id crosses the
// stage-row JSON the door already validates).

/** A JSON value as the runs plane already carries it (the
 * stage-row params/outputs element type — EngineJson's structural
 * twin, declared here so the contract depends on no engine
 * package). */
export type EngineParamValue =
  | null
  | boolean
  | number
  | string
  | EngineParamValue[]
  | { [key: string]: EngineParamValue };

/** One stage of a run, engine-agnostic: the door-validated id, the
 * stage's declared outputs, and the stage's raw params. Graph
 * surgery (ComfyUI's spliceWorkflow) belongs to the owning
 * engine's executor — never to the consumer. */
export interface EngineStageRow {
  readonly stageId: string;
  /** The stage's owning card id when the run was card-commissioned
   *  (VOICES ONLY: the wiring wall names the composer of the graph
   *  it judges — 'card <id> built node ...'. Absent for flow /
   *  engine-only stages, where the wall names the stage id; the
   *  audit's F-2, 2026-10-11: the adapter used to pass the stageId
   *  as a card name for EVERY run, so a refusal named a card that
   *  never composed the graph.) */
  readonly card?: string;
  readonly outputs: Readonly<Record<string, EngineParamValue>>;
  readonly params: Readonly<Record<string, EngineParamValue>>;
}

/** One stage's outcome: the harvested outputs plus the run-dir
 * relative artifact paths the engine wrote (the collect arm — the
 * runs tree is the estate's artifact law, viewable by melite_view). */
export interface EngineStageOutcome {
  readonly stageId: string;
  readonly outputs: Readonly<Record<string, EngineParamValue>>;
  readonly artifacts: readonly string[];
}

// ── the EngineRef brand (F3, nativity audit 2026-11-05) ───────────
// The engine's own run handle is an opaque cross-boundary id —
// branded like the queue lane's RunId (estate-queue queueCore,
// `type RunId = Branded<"RunId">` from @deepseek-ai/dsh-brand).
// ONE spelling of the brand mechanic since 2026-11-17 (the cordis
// audit's MINOR-4): the local mirror below is deleted and the
// devDependency row seats the real module — dsh-brand is
// duplicate-install-safe by design (no runtime identity, the brand
// erased before any wire, file, or ledger write), so a future
// dsh-brand change propagates here too. A bare string is not
// assignable; mints go through the transport that owns the id.
import type { Branded } from "@deepseek-ai/dsh-brand";

/** The engine's own handle for one submitted run (ComfyUI's
 *  promptId). Minted ONCE at the transport that pulled it off the
 *  wire (comfyui-cordis's /prompt POST), de-branded by nothing —
 *  the ledger stores the string it already is. */
export type EngineRef = Branded<"EngineRef">;

/** A whole submit's outcome. `engineRef` is the engine's own
 * handle for the submitted work (ComfyUI's promptId) — opaque to
 * the consumer, carried for the ledger; branded at its producer
 * (the dsh-brand convention), never a bare string. */
export interface EngineRunOutcome {
  readonly stages: readonly EngineStageOutcome[];
  readonly engineRef?: EngineRef;
  /** THE REPLAY VERDICT (D11): true when the executor's seated tap
   *  folded zero engine events before settlement — the engine served
   *  memo'd outputs without executing. Optional so existing
   *  executors stay assignable (absent = unknown, never clean). */
  readonly replaySuspect?: boolean;
}

/** The run-path's signals into the executor: the stop flag (the
 * user's stop press) and the progress tap (stage activity /
 * progress folds — the same callback shape the ComfyUI progress
 * webhooks ride today). */
export interface EngineRunOptions {
  shouldStop(): boolean;
  /** The progress fold. `activity` (a stage's live sentence) and
   *  `progress` ({ value, max }) are the tile's frame. `{ execution:
   *  "queued" }` and `{ execution: "started" }` are the engine's
   *  queue-phase markers (benchgen's defect sheet B16, 2026-11-28):
   *  queued — the engine's queue holds the run's prompt behind other
   *  prompts; started — the engine begins EXECUTING it. Each is sent
   *  at most once per signal source; the runs seat's hung-run fuse
   *  re-arms its ceiling at each, so an engine queue wait spends
   *  none of the run's execution ceiling. An executor that sends no
   *  marker keeps the consumer's submit clock. */
  report(updates: Record<string, unknown>): void;
  /** §23 cross-roots manifest extras (J12: config-named by the
   *  queue seat — the trees a chained-input estate URL may
   *  resolve under beyond the run's own output root; optional so
   *  existing executors stay assignable). */
  readonly stateRoots?: readonly string[];
}

/** The control arm: execute stages of one run. The ComfyUI
 * executor keeps the MERGED single-graph law internally (rows
 * splice + merge into ONE prompt); an MCP executor executes
 * per-stage wire commands. `inputNames` is the run's stage-input
 * wiring (stage-local name -> upstream artifact ref), identical in
 * shape to the merged path's. `initials` is the run's request
 * initials — the flow's declared initial values the start body
 * carried, gate-validated at the door — the values a stage's
 * `$spell` params resolve against at merge; an engine whose param
 * dialect has no `$spells` ignores it. Optional so existing
 * shorter-signature executors stay assignable (absent = no
 * initials to resolve). */
export interface EngineExecutor {
  executeStages(
    rows: readonly EngineStageRow[],
    runDir: string,
    inputNames: Readonly<Record<string, Readonly<Record<string, string>>>>,
    options: EngineRunOptions,
    initials?: Readonly<Record<string, EngineParamValue>>,
  ): Promise<EngineRunOutcome>;
}

/** One registered engine: the executor plus an optional
 * reachability probe (the supervisor face — ComfyUI's
 * /system_stats probe; an MCP engine's cheap tool health call).
 * Connection lifecycle is NOT here: the MCP client plugin owns
 * connect/reconnect (the DSH pattern), ComfyUI's supervisor owns
 * its own — the probe only reports. */
export interface EngineRecord {
  readonly executor: EngineExecutor;
  readonly probe?: () => Promise<void>;
}
