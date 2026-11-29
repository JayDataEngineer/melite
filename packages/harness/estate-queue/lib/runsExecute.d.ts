import type { Context } from "@deepseek-ai/cordis";
import { type RunRecord, type RunStageRow } from "./runsTypes.js";
/** THE ENGINE'S QUEUE PHASES (benchgen's defect sheet B16,
 *  2026-11-28): the two report updates an engine sends about WHERE
 *  the run's own prompt sits — `{ execution: "queued" }` once the
 *  engine's queue holds it behind other prompts (the /queue read that
 *  finds it pending), `{ execution: "started" }` once the engine
 *  begins EXECUTING it (the ws execution_start event, the first
 *  own-prompt node, or the /queue read that finds it running). The
 *  hung-run fuse re-arms its ceiling at each phase; a consumer that
 *  receives neither keeps the submit clock. */
export type ExecutionPhase = "queued" | "started";
/** THE EXECUTION CLOCK (benchgen's defect sheet B16, 2026-11-28): the
 *  fuse used to start at SUBMIT, so on a shared engine every minute
 *  our prompt waited behind another lane's film was a minute of our
 *  own ceiling — a 25-minute film pressed behind two 10-minute
 *  foreign films died at the fuse with its first frame unrendered.
 *  The clock walks three phases — submit → queued → started — and
 *  every phase change re-arms the WHOLE ceiling: the engine's queue
 *  wait is bounded by one ceiling (a hung foreign prompt still
 *  cannot strand the serial queue), and the execution gets its own.
 *  A phase the engine never reports is skipped; no report at all is
 *  the old submit clock. */
export interface ExecuteClock {
    /** The engine's queue holds the run's prompt behind other
     *  prompts. Idempotent; silent once the execution started. */
    queued(): void;
    /** The engine began executing the run's prompt. Idempotent:
     *  the first call counts; later calls (a second signal source,
     *  the chain requeue's next prompt) are silent. */
    started(): void;
    /** The clock's phase. */
    phase(): "submit" | ExecutionPhase;
    /** The engine queue wait the start excluded (start − submit);
     *  0 until the execution started. */
    waitedMs(): number;
    /** Observes phase changes: `fn` runs at each later one, and at
     *  once for every phase already passed (in order — a late
     *  observer catches up). Returns the unsubscribe. */
    onRearm(fn: (phase: ExecutionPhase) => void): () => void;
}
export declare function startExecuteClock(): ExecuteClock;
/** THE LIVE ROW LAW (2026-10-11, the operator's "stuck on a bugged
 *  out webhook … I SHOULD BE ABLE TO SEE STEPS"): the executor's
 *  report fold mutates the stage rows in MEMORY only — and the UI's
 *  run tail is push-only (the poll retired 2026-10-12), so a fold
 *  that never notifies leaves the tile frozen on its opening read
 *  forever; "merged submit (1 stages, 10 nodes)" was the last frame
 *  the stream ever carried while the engine rendered to completion.
 *  The fold notifies the runs change seam (the stop press's own
 *  pattern — runsRegistry's stopping stamp), throttled: the row
 *  moves in memory, every subscriber re-reads it per notify, and no
 *  mid-run persist rides it (claim + settle own the disk).
 *  THE WATCHDOG: an engine that folds nothing (a refused progress
 *  socket, lost events) must never own the tile either — past the
 *  silence window the stamp moves to the waiting voice itself, so a
 *  silent engine reads as "waiting on engine (Ns)" and counts up
 *  instead of lying with the submit stamp. stop() clears the tick;
 *  a post-settle stamp is a bug this module refuses. */
export declare const LIVENESS_NOTIFY_MS = 300;
export declare const LIVENESS_WATCHDOG_MS = 5000;
export interface RunLiveness {
    /** The report fold's tail: silence resets + a throttled notify. */
    report(): void;
    /** Clears the watchdog tick — the finally of every execute path. */
    stop(): void;
}
export declare function startRunLiveness(run: RunRecord): RunLiveness;
/** THE DECLARED HERO (the mask hero defect, 2026-10-09): the
 *  stage gallery leads with engine completion order — a card that
 *  saves secondary same-kind artifacts (the mask card's manifest
 *  photo beside mask_combined) declares its product stem on the
 *  DECL (primaryFile) and the match moves first. The name may carry
 *  a HARVEST PREFIX (the live seam-proof's catch, 2026-10-09: a
 *  subfoldered save prefix makes fetchOutputs save
 *  `SaveImage.1_mask_combined_00001_.png` — the stem is a bounded
 *  TOKEN, never a basename prefix). Token rule: start-or-underscore
 *  before the stem; after it — end, "." + extension, or "_" + DIGITS
 *  (the engine counter; a longer stem-sharing name like
 *  mask_combined_union is a different product, never the hero). No
 *  match (or no stem) = engine order, never a reorder into nothing.
 *  Pure (the film-mux walls pin the precedent: presentation order is
 *  the harness's only job). */
export declare function declaredPrimaryFirst(names: string[], stem: string | undefined): string[];
export type SettleFn = (run: RunRecord) => void | Promise<void>;
/** THE PER-ROW TRUTH STAMP (qa8 F2/F43, the per-row status law): a
 *  pass-level death settles every UNANSWERED stage row by ownership —
 *  a stage's outcome marks only its own row. A row that already
 *  answered (completed/failed/stopped) stands untouched. A named
 *  owner — the fence refusal's own stage, the missing-harvest rows
 *  the verdict condemns — reads failed with the cause. Ownerless, a
 *  SOLE-stage run's row still reads the run's word with the cause:
 *  one stage and the run are the same pass, so the receipt is its
 *  own. Every other unanswered row reads stopped and carries NO
 *  error text — "failed" would claim an outcome it never produced,
 *  and the text would name another stage's cause. The pass-level
 *  word itself rides the run doc (run.status + run.error), never the
 *  rows. Pure over the run record; every runOne catch and the pump's
 *  claim refusals share it. */
export declare function stampUnansweredRows(run: RunRecord, text: string, stopped: boolean, owners?: ReadonlySet<RunStageRow>): void;
/** One run through the merged path (door-verbatim: stages ->
 *  running + merged:true, splice rows, ONE executeFlow submit,
 *  per-stage harvest + result_outputs, the stop-gated terminal
 *  mapping, the settle persist). */
export declare function runOne(run: RunRecord, ctx: Context, settle: SettleFn): Promise<void>;
export declare function runEngine(run: RunRecord): string;
//# sourceMappingURL=runsExecute.d.ts.map
