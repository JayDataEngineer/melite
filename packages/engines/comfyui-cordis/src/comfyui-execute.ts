// comfyui-execute.ts — per-stage execute over the SDK client
// (submit / wait / interrupt / history), with the estate's own
// laws layered on top: deadline and stop both interrupt the
// prompt, progress is additive (never load-bearing), and the
// history verdict owns the failure voice.

import { dirname, join } from "node:path";
import { existsSync } from "node:fs";
import { writeFileAtomic } from "@deepseek-ai/dsh-atomic-write";
import type { Client } from "@stable-canvas/comfyui-client";
import { ACTIVE, ComfyError } from "./comfyui-types.ts";
import { withBound } from "./comfyui-transport.ts";
import type { ActivePrompt, EngineJson } from "./comfyui-types.ts";
import { resolveEngineBaseUrl } from "./comfyui-config.ts";
import { sdkClient } from "./comfyui-transport.ts";
import { spliceWorkflow, uploadReferenced } from "./comfyui-upload.ts";
import { gateVramForStage } from "./comfyui-vram.ts";
import { isTransportDownError } from "./supervisor.ts";
import { fetchOutputs, loudnessOf, qvoiceFreshnessOf, mapHistoryEntry, normalizeTimeoutS, publishOutputChannels, qvoicePathsOf } from "./comfyui-outputs.ts";

export interface ExecuteOpts {
  /** Seconds; the estate's own budget (default 2400). */
  readonly timeoutS?: number;
  /** Polled every tick — a true verdict interrupts the prompt. */
  readonly shouldStop?: () => boolean;
  /** Progress fold — the client's ws events folded here (progress
   *  + activity). Absent = no socket opened (the wire stays quiet). */
  readonly report?: (updates: Record<string, EngineJson>) => void;
  /** §23 cross-roots manifest extras (J12: config-named by the
   *  caller — the queue seat — never the retired env seam): the
   *  trees a chained-input estate URL may resolve under beyond
   *  the run's own output root. */
  readonly stateRoots?: readonly string[];
}

export interface ExecuteResult {
  readonly outputs: Record<string, EngineJson>;
  readonly artifacts: string[];
  readonly promptId: string;
  /** THE REPLAY VERDICT (D11): true when the seated tap folded zero
   *  engine events before settlement — the engine served memo'd
   *  outputs without executing. Optional so older producers stay
   *  assignable: absent means unknown, never clean. */
  readonly replaySuspect?: boolean;
}

/** Submit one graph through the SDK (POST /prompt). The SDK owns
 *  the body shape and the refusal voice (its typed enqueue error);
 *  the server's prompt_id is the receipt. */
/** One node_errors table → refusal lines (the engine's validation
 * dialect, shared by both folds below: the 200-with-node_errors
 * answer and the 4xx body WO-1 folds). */
function nodeErrorLines(nodeErrors: Record<string, Record<string, unknown>>): string[] {
  const lines: string[] = [];
  for (const [nodeId, row] of Object.entries(nodeErrors)) {
    const first = Array.isArray(row["errors"]) && row["errors"].length > 0
      ? String((row["errors"] as Array<Record<string, unknown>>)[0]?.["message"] ?? "")
      : "validation error";
    const deps = Array.isArray(row["dependent_outputs"]) && row["dependent_outputs"].length > 0
      ? ` (silently dropped outputs: ${(row["dependent_outputs"] as string[]).join(", ")})`
      : "";
    lines.push(`${nodeId}: ${first}${deps}`);
  }
  return lines;
}

/** The dead-engine diagnosis for a press the engine refused by
 *  transport: names the errno the socket carried (undici keeps it on
 *  `.cause`), states the graph never ran, and names the road back —
 *  the unit's state through comfy_manage, launch, then the rerun on
 *  the node cache. @param err - the transport error the SDK threw.
 *  @returns the run row's error text. */
function engineGoneAtPress(err: unknown): string {
  const cause = (err as { cause?: { code?: unknown; message?: unknown } } | null)?.cause;
  const code = typeof cause?.code === "string" ? " (" + cause.code + ")" : "";
  return (
    "engine unreachable at the press" + code +
    " — the engine process is down or restarting (a stop/restart landed under this run, or the unit died); the graph never ran." +
    " comfy_manage status names the unit's state; comfy_manage launch is the road back; the rerun rides the node cache"
  );
}

/** WO-1 (the 2026-10-22 input-prep audit, cured 2026-11-12): the
 *  engine's /prompt 4xx answers carry their own JSON dialect —
 *  error.type/details plus node_errors naming the node and the
 *  rejected value — and the SDK's HttpError HOLDS that body
 *  (fields status/json). Left alone, the run face served only the
 *  SDK's status line ("Endpoint Bad Request (400 …)"): loud but
 *  VOICELESS. This folds the engine's own body in verbatim, on a
 *  first press AND on a window-saved retry (the retry meets the
 *  identical classification — a 4xx is the engine's verdict on the
 *  graph either way); anything without the shape answers null and
 *  the caller rethrows untouched. @param err - the submit error.
 *  @returns the refusal, or null when the error is not the WO-1 shape. */
function wo1Refusal(err: unknown): ComfyError | null {
  const status = (err as { status?: unknown }).status;
  const json = (err as { json?: unknown }).json;
  if (typeof status !== "number" || json === null || typeof json !== "object") return null;
  const body = json as Record<string, unknown>;
  const parts: string[] = [];
  const error = body["error"];
  if (error !== null && typeof error === "object") {
    const type = (error as Record<string, unknown>)["type"];
    const details = (error as Record<string, unknown>)["details"];
    if (typeof type === "string" && type !== "") parts.push(type);
    if (typeof details === "string" && details !== "") parts.push(details);
  } else if (typeof error === "string" && error !== "") {
    parts.push(error);
  }
  const nodeErrors = body["node_errors"];
  if (nodeErrors !== null && typeof nodeErrors === "object") {
    parts.push(...nodeErrorLines(nodeErrors as Record<string, Record<string, unknown>>));
  }
  const voice = parts.length > 0 ? parts.join("; ") : JSON.stringify(body);
  return new ComfyError(
    `the engine refused the prompt — HTTP ${status}: ${voice}`,
  );
}

export async function submitPrompt(
  client: Client,
  graph: Record<string, EngineJson>,
  opts?: { pressWaitMs?: number },
): Promise<{ promptId: string; clientId: string }> {
  try {
    return await attemptSubmit(client, graph);
  } catch (err) {
    const wo1 = wo1Refusal(err);
    if (wo1 !== null) throw wo1;
    // THE DEAD-ENGINE VOICE AT THE PRESS (B4b, 2026-11-27): a
    // refused connection at POST /prompt is the ENGINE leaving — a
    // restart/stop that landed under this run, or the unit dying —
    // never a verdict on the graph. Left raw it surfaced as the two
    // words "fetch failed" in the run row (the burn: the operator
    // read a doc fault and re-cut a film the engine never saw).
    // THE PRESS WINDOW (benchgen B12, 2026-11-29): the voice alone
    // still failed the run on the spot while the engine came back
    // seconds later (the burn: two presses ~10s after a free died
    // `fetch failed` + `comfyui is unreachable` over an engine that
    // was mid-boot). A refused POST queued NOTHING — the port was
    // closed — so after a BOUNDED readiness wait the press retries
    // ONCE: success lands the run, expiry keeps the honest voice
    // with the waited time. Only the initial POST retries (never a
    // mid-run drop — the orphan risk keeps the adopt-machinery
    // path, waitTerminal's own law).
    if (isTransportDownError(err)) {
      const window = await waitPressWindow(client, opts?.pressWaitMs ?? PRESS_WAIT_MS);
      if (window.answered) {
        try {
          return await attemptSubmit(client, graph);
        } catch (retryErr) {
          // THE RETRY MEETS THE IDENTICAL CLASSIFICATION (B12b debt,
          // 2026-11-29 — the coverage ratchet's +1: the retry's WO-1
          // escaped raw while a first press spoke the body verbatim).
          // A refused press the window saves is still the same press
          // — a 4xx on the retry is the engine's verdict on the
          // graph, never the window's, so it speaks before the
          // transport gate exactly like a first press.
          const retryWo1 = wo1Refusal(retryErr);
          if (retryWo1 !== null) throw retryWo1;
          if (isTransportDownError(retryErr)) {
            throw new ComfyError(engineGoneAtPress(retryErr) + pressWaitedVoice(window.waitedMs));
          }
          throw retryErr;
        }
      }
      throw new ComfyError(engineGoneAtPress(err) + pressWaitedVoice(window.waitedMs));
    }
    throw err;
  }
}

/** THE PRESS WINDOW'S BOUNDS (benchgen B12, 2026-11-29): the engine
 *  answers /system_stats the moment its HTTP stack is back — long
 *  before the weights finish loading — so a minute covers the
 *  post-free boot the burn watched, and the 5s probe bound keeps a
 *  wedged engine from eating the window one hanging read at a time.
 *  The run's own deadline still bounds the wait from outside. */
const PRESS_WAIT_MS = 60_000;
const PRESS_PROBE_BOUND_MS = 5_000;
const PRESS_PROBE_CADENCE_MS = 1_000;

/** Wait for the engine's HTTP stack to answer inside the press
 *  window (B12): poll the same /system_stats liveness the health
 *  gate reads, answered/short. @param waitMs - the window's bound
 *  (PRESS_WAIT_MS in production; the tests seat a short window).
 *  @returns whether the engine answered, and the milliseconds waited
 *  either way (the voice states the wait — a silent wait reads as a
 *  hang). */
async function waitPressWindow(client: Client, waitMs: number): Promise<{ answered: boolean; waitedMs: number }> {
  const start = Date.now();
  for (;;) {
    const signal = await engineHealthSignal(client, PRESS_PROBE_BOUND_MS);
    if (signal === "answered") return { answered: true, waitedMs: Date.now() - start };
    if (Date.now() - start >= waitMs) return { answered: false, waitedMs: Date.now() - start };
    await new Promise((done) => setTimeout(done, PRESS_PROBE_CADENCE_MS));
  }
}

/** The press window's own clause on the dead-engine voice (B12): the
 *  run did not fail on the spot — it waited for the unit and either
 *  the retry still found the port closed, or the window expired. */
function pressWaitedVoice(waitedMs: number): string {
  return " the press waited " + String(Math.round(waitedMs / 1000)) + "s for the unit and the port stayed closed"
    + " (a refused POST queues nothing — nothing ran twice; comfy_manage status names the unit's state, comfy_manage launch is the road back)";
}

/** ONE submit attempt (B12, 2026-11-29): the POST plus the answer's
 *  own verdict (the truncation refusal, the prompt_id stamp). The
 *  press window retries THIS whole — never a fragment — so a
 *  retried press is judged exactly like a first press. */
async function attemptSubmit(
  client: Client,
  graph: Record<string, EngineJson>,
): Promise<{ promptId: string; clientId: string }> {
  let res: Record<string, unknown>;
  // THE WORKFLOW SLOT (the openjutsu lane burn, 2026-10-28): the
  // SDK wraps this verbatim into extra_data.extra_pnginfo.workflow.
  // `null` shipped {workflow: null} — the key PRESENT, so VHS's
  // `.get('workflow', {})` default never fired and every
  // VHS_VideoCombine died post-sampling ("'NoneType' object has
  // no attribute 'get'", runs dd6b4477/3d6484224 — 6 nodes
  // executed first). An OBJECT rides: metadata-reading nodes see
  // an empty workflow, never null.
  res = await client.queuePrompt(0, {
    prompt: graph,
    workflow: {},
  }) as Record<string, unknown>;
  // (The WO-1 4xx dialect fold stays the CALLER's — submitPrompt's
  // catch converts before the transport gate, so a retried press
  // meets the identical classification; this attempt throws raw.)
  // THE SILENT-TRUNCATION REFUSAL (2026-10-08, the operator's
  // "it gave me a red box instead of a mask" hunt): ComfyUI
  // answers 200 with node_errors populated and EXECUTES ONLY THE
  // VALID SUBGRAPH (a missing checkpoint drops its whole dependent
  // chain; the run then reports success with half the artifacts —
  // the mask arm vanished exactly this way for weeks). The queue
  // answer's own verdict rides here: ANY dropped node REFUSES the
  // run LOUD, naming the node, its first message, and the outputs
  // that would have silently vanished.
  const nodeErrors = res["node_errors"];
  if (nodeErrors !== null && typeof nodeErrors === "object" &&
      Object.keys(nodeErrors as Record<string, unknown>).length > 0) {
    const lines = nodeErrorLines(nodeErrors as Record<string, Record<string, unknown>>);
    throw new ComfyError(
      `the engine refused ${lines.length} node(s) at validation — the run would execute a TRUNCATED graph, never a silent half-result: ${lines.join("; ")}`,
    );
  }
  const id: unknown = res["prompt_id"];
  if (typeof id !== "string" || id === "") {
    throw new ComfyError("POST /prompt returned no prompt_id");
  }
  return { promptId: id, clientId: String(client.clientId) };
}

/** The stop probe: a 250ms tick racing the SDK's wait. dispose()
 *  clears the tick — never a stray interval after a settled run. */
/** One raw queue-membership read (audit P-E3): fetchApi throws on
 *  transport death — the SDK's getQueue wrapper swallowed it into
 *  an empty queue, a dead engine read as "done", and the run
 *  hot-spun blind polls to its deadline with the engine-loss arm
 *  never seeing a throw. The signal bounds a hung (not dead) read:
 *  the abort surfaces as the bound's own refusal. */
async function rawQueueMembership(
  client: Client,
  promptId: string,
  signal: AbortSignal,
): Promise<{ running: boolean; pending: boolean }> {
  const res = await client.fetchApi("/queue", { signal });
  const body = (await res.json()) as {
    queue_running?: unknown[];
    queue_pending?: unknown[];
  };
  const idOf = (row: unknown): string => {
    const prompt: unknown = (row as Record<string, unknown>)["prompt"];
    return Array.isArray(prompt) ? String(prompt[1]) : "";
  };
  const running = (body.queue_running ?? []).some((row: unknown): boolean => idOf(row) === promptId);
  const pending = (body.queue_pending ?? []).some((row: unknown): boolean => idOf(row) === promptId);
  return { running, pending };
}

/** One raw history read (audit P-E4): same throw semantics as the
 *  membership read, keyed lookup (the /history body is an object
 *  keyed by prompt id), inside the same per-iteration signal — the
 *  verdict read can no longer wedge a finished run past its own
 *  deadline. */
async function rawHistoryEntry(
  client: Client,
  promptId: string,
  signal: AbortSignal,
): Promise<Record<string, EngineJson> | undefined> {
  const res = await client.fetchApi("/history?max_items=200", { signal });
  const body = (await res.json()) as Record<string, unknown>;
  return (body[promptId] ?? undefined) as Record<string, EngineJson> | undefined;
}

/** The interrupt arm every exit shares (audits P-E2/S2): bounded —
 *  a hung engine never wedges the run's own teardown — and
 *  best-effort by law: the stop, budget, and failure voices must
 *  not depend on the engine accepting the interrupt. */
async function bestEffortInterrupt(client: Client, promptId: string): Promise<void> {
  try {
    await withBound((): Promise<void> => client.interrupt(promptId), INTERRUPT_BOUND_MS, "POST /interrupt");
  } catch {
    // best-effort — the refusal never masks the cause
  }
}

/** Per-iteration bound on the queue/history reads. /queue and
 *  /history are in-memory reads engine-side; ten seconds is
 *  generous, and a read that cannot answer inside it is a wedged
 *  engine — refused loud, never spun past. */
const RAW_READ_BOUND_MS = 10_000;
/** The interrupt bound: the stop door's audit voice stays <6s. */
const INTERRUPT_BOUND_MS = 2_000;
/** The submit bound: symmetry with the upload plane's own 180s
 *  fuse (audit P-E5 — POST /prompt rode unbounded). */
const SUBMIT_BOUND_MS = 180_000;

function stopProbe(shouldStop: () => boolean): {
  readonly promise: Promise<never>;
  readonly dispose: () => void;
} {
  // (the Promise executor runs synchronously — the tick is always
  //  set before dispose can run; the null guard was a dead arm,
  //  deleted 2026-09-19 under the fallback ban.)
  let tick!: NodeJS.Timeout;
  const promise: Promise<never> = new Promise<never>((_, rejectP) => {
    tick = setInterval((): void => {
      if (shouldStop()) {
        rejectP(new ComfyError("stopped (interrupt delivered)"));
      }
    }, 250);
    tick.unref();
  });
  return {
    promise,
    dispose: (): void => {
      clearInterval(tick);
    },
  };
}

/** Wait to terminal: the SDK's queue-membership wait under the
 *  estate's deadline + stop, then the history verdict decides.
 *  Every exit path but success delivers the interrupt first.
 *
 *  THE ENGINE-LOSS ARM (roadmap §21 — measured live 2026-09-22: the
 *  OOM kill wedged 101,501 blind polls over 84 min): transport-dead
 *  failures (refused/reset/unroutable — never timeouts or HTTP
 *  statuses; a sick engine is still a live one) ride a streak with
 *  backoff (250ms → 30s ceiling). A streak of ENGINE_LOST_STREAK
 *  spanning ENGINE_LOST_MIN_MS settles the run failed LOUD with the
 *  sanctioned recovery instead of sitting the deadline — submit
 *  already gated on a live engine, so transport failing later means
 *  the engine died mid-run. A lone slow poll never settles (the
 *  streak resets on any success). */
const ENGINE_LOST_STREAK = 3;
const ENGINE_LOST_MIN_MS = 30_000;
const ENGINE_LOST_BACKOFF_CAP_MS = 30_000;
/** The close arm's re-read budget (WO-2, the 2026-10-22 input-prep
 *  audit): under engine contention the FIRST salvage read can ride
 *  the same bound the diagnosis rode — run-22b930e63fa1 completed
 *  engine-side while both reads refused and the estate served
 *  failed-with-no-artifacts. The close verdict re-reads history this
 *  many times before the diagnosis stands. */
const SALVAGE_ATTEMPTS = 3;
/** The sleep between salvage re-reads: long enough for contention to
 *  clear, short enough that a wedged engine's close stays bounded
 *  (attempts × bound + sleeps, never a hang). */
const SALVAGE_RETRY_SLEEP_MS = 1_000;
/** Test seam for the engine-loss arm (production always omits it —
 *  the constants above are the measured tuning, not guesses). */
/** THE QUEUE PHASE UPDATES (benchgen's defect sheet B16,
 *  2026-11-28): the report updates an engine sends about where the
 *  run's own prompt sits. `queued` — the engine's queue holds it
 *  behind other prompts (the /queue read that finds it pending);
 *  `started` — the engine begins EXECUTING it (the ws
 *  `execution_start` event, the first own-prompt `executing` event,
 *  or the /queue read that finds it in queue_running). The runs
 *  seat's hung-run fuse re-arms its ceiling at each, so a prompt
 *  waiting behind another lane's film on a shared engine spends
 *  none of its execution ceiling in the queue. Each phase is sent
 *  at most once per prompt per signal source; a consumer that
 *  receives neither keeps its submit clock. */
export function executionPhaseUpdate(phase: "queued" | "started"): { execution: "queued" | "started" } {
  return { execution: phase };
}

export interface EngineLostPolicy {
  /** Called once, the first /queue read that finds the prompt
   *  pending in the engine's queue (the poll-side queued marker). */
  readonly onQueued?: () => void;
  /** Called once, the first /queue read that finds the prompt in
   *  queue_running (the poll-side execution-start marker — the
   *  socket-less backstop of the ws event). */
  readonly onExecutionStart?: () => void;
  readonly streak?: number;
  readonly minMs?: number;
  readonly backoffCapMs?: number;
  /** Test seam for the per-iteration queue/history read bound
   *  (production rides RAW_READ_BOUND_MS). */
  readonly readBoundMs?: number;
  /** Test seam for the close arm's re-read budget (production rides
   *  SALVAGE_ATTEMPTS). */
  readonly salvageAttempts?: number;
  /** Test seam for the salvage re-read sleep (production rides
   *  SALVAGE_RETRY_SLEEP_MS). */
  readonly salvageRetrySleepMs?: number;
  /** Test seam for the F8 health gate's liveness bound (production
   *  rides HEALTH_BOUND_MS). */
  readonly healthBoundMs?: number;
}

/** The read-bound refusal's own type (2026-10-12): the abort reason
 *  carries a CLASS, not a message, so the catch can verify the
 *  diagnosis before discarding the run — a bound that fires while
 *  the engine actually completed must salvage the entry, never
 *  throw finished work away. */
class EngineReadBoundError extends ComfyError {}

/** One bounded history read after a read-bound abort: if the engine
 *  answers, the diagnosis was false and the answer decides the run
 *  (completed → the entry; failed → the engine's own truth; not
 *  terminal → polling resumes). A refused read is one attempt —
 *  salvageAtClose owns the budget. */
async function salvageHistoryEntry(
  client: Client,
  promptId: string,
  boundMs: number,
): Promise<Record<string, EngineJson> | undefined> {
  return withBound(
    (): Promise<Record<string, EngineJson> | undefined> =>
      rawHistoryEntry(client, promptId, new AbortController().signal),
    boundMs,
    "GET /history (salvage)",
  );
}

/** The close arm (WO-2): a read-bound diagnosis is only final when
 *  every salvage re-read refused — the observed contention case had
 *  the engine COMPLETE the graph while both the poll and the first
 *  salvage rode their bounds, and the run face served
 *  failed-with-no-artifacts for work that landed. Each attempt is
 *  bounded; a stop request or an exhausted run budget ends the arm
 *  before the next attempt — the re-read never becomes a hang. The
 *  bound GROWS per attempt (F8, 2026-11-12): sustained starvation —
 *  a whole-film repair window's load+track — outlasts the flat read
 *  bound on every attempt alike; doubling gives the busy engine a
 *  widening window to answer while a wedged one still settles
 *  inside the finite sum. */
async function salvageAtClose(
  client: Client,
  promptId: string,
  deadline: number,
  shouldStop: () => boolean,
  boundMs: number,
  attempts: number,
  sleepMs: number,
): Promise<{ answered: boolean; entry?: Record<string, EngineJson> }> {
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt > 0) {
      await new Promise((done) => setTimeout(done, sleepMs));
      if (shouldStop() || deadline - Date.now() <= 0) break;
    }
    try {
      const entry = await salvageHistoryEntry(client, promptId, boundMs * 2 ** attempt);
      return { answered: true, entry };
    } catch {
      // this attempt refused — the next re-read decides
    }
  }
  return { answered: false };
}

/** F8 — the health gate (2026-11-12, the friction report's burn: a
 *  whole-film repair window's load+track outlasted the 10s read
 *  bound and every salvage bound while the engine kept working; the
 *  driver stood the wedged diagnosis, interrupted, and abandoned
 *  the run row). /system_stats is the cheap in-memory answer an
 *  engine under read starvation still serves — ANY answer inside
 *  the bound means ALIVE-but-busy: the caller resumes polling (the
 *  run's own deadline still bounds the wait), never fails a run on
 *  a live engine. Silence is the only diagnosis that stands. */
const HEALTH_BOUND_MS = 30_000;

/** One cheap liveness read whose FAILURE SHAPE is the evidence
 *  (D-17, defect board 2026-11-18): "answered" = alive-but-busy
 *  (resume polling), "refused" = the port rejects connections
 *  outright — the process is gone, the OOM kill's signature —,
 *  "silent" = not even a refusal inside the bound (wedged or
 *  swapping to death). */
async function engineHealthSignal(
  client: Client,
  boundMs: number,
): Promise<"answered" | "refused" | "silent"> {
  try {
    await withBound(
      (): Promise<unknown> =>
        client.fetchApi("/system_stats", { signal: new AbortController().signal }),
      boundMs,
      "GET /system_stats (health gate)",
    );
    return "answered";
  } catch (e) {
    return isTransportDownError(e) ? "refused" : "silent";
  }
}

export async function waitTerminal(
  client: Client,
  promptId: string,
  deadline: number,
  shouldStop: () => boolean,
  policy?: EngineLostPolicy,
): Promise<Record<string, EngineJson>> {

/** THE HOST READING (defect board D-35, 2026-11-18: the run
 *  answered a queue-read timeout with the memory lecture while the
 *  engine unit had been UP 2.4 DAYS and the host held 56 GB of
 *  swap — the caller shrank a window that was never the problem).
 *  Best-effort /proc read at the refusal: swap use + available (the
 *  only honest headroom under stale swap), kB→GB, null when the
 *  host publishes no meminfo (never a throw on the error path). */
async function hostSwapReading(): Promise<string | null> {
  try {
    const fs = await import("node:fs/promises");
    const text = await fs.readFile("/proc/meminfo", "utf8");
    const kB = (key: string): number | null => {
      const m = new RegExp("^" + key + ":\\s+(\\d+) kB$", "m").exec(text);
      return m !== null ? Number(m[1]) : null;
    };
    const swapTotal = kB("SwapTotal");
    const swapFree = kB("SwapFree");
    const avail = kB("MemAvailable");
    const gb = (v: number): string => (v / 1_048_576).toFixed(1);
    const parts: string[] = [];
    if (swapTotal !== null && swapFree !== null && swapTotal > 0) {
      parts.push("swap " + gb(swapTotal - swapFree) + "/" + gb(swapTotal) + " GB used"
        + (swapTotal - swapFree > swapTotal * 0.5
          ? " (over half — stale whitespace from another host process; a reboot clears it)"
          : ""));
    }
    if (avail !== null) parts.push("available " + gb(avail) + " GB (the honest headroom)");
    return parts.length > 0 ? "host: " + parts.join(", ") : null;
  } catch {
    return null;
  }
}

  const lostStreak = policy?.streak ?? ENGINE_LOST_STREAK;
  const lostMinMs = policy?.minMs ?? ENGINE_LOST_MIN_MS;
  const backoffCapMs = policy?.backoffCapMs ?? ENGINE_LOST_BACKOFF_CAP_MS;
  const readBoundMs = policy?.readBoundMs ?? RAW_READ_BOUND_MS;
  let cadence = 250;
  let downStreak = 0;
  let firstDownAt = 0;
  let executionStarted = false;
  let queueSeen = false;
  for (;;) {
    const probe = stopProbe(shouldStop);
    // THE READS (audits P-E3/E4/E6): the queue and history reads
    // are OURS — raw fetchApi with a per-iteration signal — and the
    // budget is checked HERE, before each read. The old loop
    // delegated both to the SDK, whose wrappers swallow transport
    // death into empty results (a dead engine read as "done") and
    // whose timeout only fires BETWEEN polls (a negative remainder
    // disabled it entirely).
    let left = false;
    let entry: Record<string, EngineJson> | undefined;
    try {
      if (deadline - Date.now() <= 0) {
        await bestEffortInterrupt(client, promptId);
        throw new ComfyError("run exceeded its budget (interrupt delivered)");
      }
      const ac = new AbortController();
      const bound = setTimeout((): void => {
        ac.abort(new EngineReadBoundError(
          "the engine stopped answering its queue/history reads (" +
          String(readBoundMs) + "ms bound) — refusing closed",
        ));
      }, readBoundMs);
      try {
        const membership = await Promise.race([
          rawQueueMembership(client, promptId, ac.signal),
          probe.promise,
        ]);
        left = !membership.running && !membership.pending;
        if (membership.running && !executionStarted) {
          executionStarted = true;
          policy?.onExecutionStart?.();
        } else if (membership.pending && !executionStarted && !queueSeen) {
          queueSeen = true;
          policy?.onQueued?.();
        }
        if (left) entry = await rawHistoryEntry(client, promptId, ac.signal);
        if (!left) {
          // the poll gap rides the probe — a stop is observed within
          // one tick even while the cadence backs off (audit P-S3:
          // no racing leg outlives the iteration; the signal kills
          // the read, the probe kills the wait)
          await Promise.race([
            new Promise((done) => setTimeout(done, cadence)),
            probe.promise,
          ]);
        }
      } finally {
        clearTimeout(bound);
      }
      // any success breaks the streak — a lone slow poll never settles
      downStreak = 0;
      cadence = 250;
    } catch (e) {
      // THE CLOSE ARM (2026-10-12 salvage + WO-2 2026-10-22 re-read):
      // the bound's diagnosis is "the engine stopped answering" —
      // verify it before discarding the run. Live lane 2026-10-12
      // 05:46: the queue poll hung its 10s bound while the engine
      // executed the tagger in 3.16s and printed the tags; the old
      // path interrupted and refused a COMPLETED run. Live lane
      // 2026-10-22 (run-22b930e63fa1): under contention the first
      // salvage rode its bound TOO, and the completed run served
      // failed — the re-read arm owns the second look. An answered
      // entry is the run's truth (completed returns it, failed
      // refuses with the engine's detail), an answered not-terminal
      // means the diagnosis was false and polling resumes, every
      // attempt refused stands the diagnosis loud.
      if (e instanceof EngineReadBoundError) {
        const diagnosedAt = Date.now();
        const close = await salvageAtClose(
          client,
          promptId,
          deadline,
          shouldStop,
          readBoundMs,
          policy?.salvageAttempts ?? SALVAGE_ATTEMPTS,
          policy?.salvageRetrySleepMs ?? SALVAGE_RETRY_SLEEP_MS,
        );
        if (close.answered) {
          if (close.entry !== undefined) {
            const verdict = mapHistoryEntry(close.entry);
            if (verdict.kind === "failed") {
              await bestEffortInterrupt(client, promptId);
              throw new ComfyError("ComfyUI run failed: " + verdict.detail);
            }
            if (verdict.kind === "completed") return close.entry;
          }
          downStreak = 0;
          cadence = 250;
          continue;
        }
        // F8 — THE HEALTH GATE: every salvage read refused its bound,
        // but a BUSY engine is not a wedged one. /system_stats
        // answers under the read starvation a heavy graph causes;
        // an answering engine resumes polling on a backed-off
        // cadence (the run's own deadline bounds the wait — the
        // budget check above still interrupts there), and only a
        // silent engine falls through to the loud diagnosis.
        const health = await engineHealthSignal(
          client,
          policy?.healthBoundMs ?? HEALTH_BOUND_MS,
        );
        if (health === "answered") {
          downStreak = 0;
          cadence = Math.min(cadence * 4, backoffCapMs);
          continue;
        }
        // D-17 (defect board 2026-11-18, run-9d147f6fc37e): the
        // kernel's OOM killer took the engine at a 46.1 GB peak and
        // the caller heard only this read bound — the old message
        // named the READER, never the cause, and the obvious next
        // moves (re-press, longer timeouts) burned runs to learn
        // nothing. Silence has now stood through every salvage
        // re-read AND the health probe; the refusal's own shape is
        // the closest honest signal this side of the host journal
        // (the journal itself — oom-kill / status=9/KILL, the peak
        // RSS/swap — is the host's evidence, unreachable from
        // here). Name the cause, voice the wait, and hand the
        // caller the one lever that exists: less work per
        // generation.
        const waitedMs = Date.now() - diagnosedAt;
        const cause =
          health === "refused"
            ? "the engine's port now REFUSES connections — the process has died (a host OOM kill is the common cause at memory peaks; the host journal will show oom-kill / status=9/KILL)"
            : "the engine answers nothing, not even a connection refusal — wedged or swapping to death";
        console.warn(
          "[comfyui-cordis] read-bound diagnosis stood after " +
            String(waitedMs) +
            "ms of refused reads (" +
            String(policy?.salvageAttempts ?? SALVAGE_ATTEMPTS) +
            " salvage re-reads + the /system_stats health probe — /system_stats said nothing) — " +
            cause,
        );
        await bestEffortInterrupt(client, promptId);
        // D-35 — THE UNIT-DOWN STATE: a queue-read timeout after a
        // long run is distinguishable from a bad doc — the ENGINE's
        // own unit is the tell (an up-for-days unit dying mid-run is
        // a host/engine event, never the doc's shape), and the
        // caller's next action is the unit (comfy_manage launch),
        // not a smaller window. The refusal reports the ENGINE
        // event with the host swap reading; the less-work lecture
        // rides AFTER it, for the press that genuinely sits at the
        // memory edge.
        const hostReading = await hostSwapReading();
        throw new ComfyError(
          "ENGINE UNIT-DOWN: the engine stopped answering its queue/history reads (" +
            String(readBoundMs) +
            "ms bound) — refusing closed. " +
            cause +
            "." +
            (hostReading !== null ? " " + hostReading + "." : "") +
            " The lever is THE UNIT FIRST: a fresh engine boot (comfy_manage launch) with an empty queue — an up-for-days unit dying mid-run is a host event, not your doc; check comfy_manage status (engine boot age, unit verdict) before changing anything. Only if the press itself sits at the memory edge: LESS WORK PER GENERATION — shorter windows, fewer armed arms, a lower resolution tier (the engine's memory grows with all three).",
        );
      }
      if (isTransportDownError(e)) {
        const now = Date.now();
        if (downStreak === 0) firstDownAt = now;
        downStreak++;
        if (
          downStreak >= lostStreak &&
          now - firstDownAt >= lostMinMs
        ) {
          await bestEffortInterrupt(client, promptId);
          throw new ComfyError(
            "engine unreachable — ComfyUI stopped answering mid-run " +
            "(restart + rerun sanctioned, identical params/seed ride " +
            "the node cache)",
          );
        }
        cadence = Math.min(cadence * 2, backoffCapMs);
        continue;
      }
      await bestEffortInterrupt(client, promptId);
      if (e instanceof ComfyError) throw e;
      // a bare "fetch failed" is voiceless — undici keeps the reason
      // on .cause; carry it into the row (B4b)
      const cause = (e as { cause?: { code?: unknown; message?: unknown } } | null)?.cause;
      const causeText = typeof cause?.code === "string" ? String(cause.code)
        : typeof cause?.message === "string" ? cause.message : "";
      const base = e instanceof Error ? e.message : String(e);
      throw new ComfyError(causeText !== "" ? base + " (" + causeText + ")" : base);
    } finally {
      probe.dispose();
    }
    if (left) {
      const verdict = mapHistoryEntry(entry);
      if (verdict.kind === "failed") {
        throw new ComfyError("ComfyUI run failed: " + verdict.detail);
      }
      if (verdict.kind === "completed" && entry !== undefined) {
        return entry;
      }
      // queue says done but history is not terminal yet — loop on
    }
  }
}

/** The tap's handle: the unhook itself (callable, the finally's
 *  `unhook?.()` keeps working) plus its two readings — whether the
 *  socket seated (tapAlive) and how many engine events folded
 *  (tapEvents). The replay law reads both: a seated tap that folded
 *  NOTHING while the run completed means the engine served memo'd
 *  outputs without executing (D11, 2026-10-11: byte-identical h3
 *  graphs return in ~0.01s with the previous film and no ws events
 *  — the tile's frozen "merged submit" and the user's "my inputs
 *  disappeared" are one mechanism). */
export interface ProgressTap {
  (): void;
  tapAlive(): boolean;
  tapEvents(): number;
}

/** Fold the client's ws events into report() calls. Progress is
 *  additive: a refused/dropped socket warns (the lane log, never
 *  silent) and simply yields no events — never a killed run. Every
 *  event is prompt-scoped when the payload states its prompt_id
 *  (a shared engine's foreign film never folds onto this run). The
 *  run's own execution start rides once, first (B16 —
 *  {@link executionPhaseUpdate}): the `execution_start` event or
 *  the first own-prompt node. Returns the tap handle (the unhook +
 *  its liveness readings). */
export function hookProgress(
  client: Client,
  promptId: string,
  report: ((updates: Record<string, EngineJson>) => void) | undefined,
): ProgressTap | null {
  if (report === undefined) return null;
  let alive = false;
  let events = 0;
  let started = false;
  void client
    .connect({ websocket: { enabled: true }, timeout_ms: 2000 })
    .then((): void => {
      alive = true;
    })
    .catch((e: unknown): void => {
      // THE VOICED TAP (D11, 2026-10-11): a refused socket used to
      // die silent here — the run still completed via polls while
      // the tile sat frozen at "merged submit" with no signal
      // anywhere. The death rides the lane log now; the tap stays
      // additive (never load-bearing), but never again silent.
      console.warn(
        '[comfyui-cordis] progress tap unavailable (the engine refused the websocket — polls still settle the run):',
        e instanceof Error ? e.message : String(e),
      )
    });
  const offs: Array<() => void> = [
    client.on("execution_start", (d): void => {
      // the prompt-scoped start of OUR execution (B16): a foreign
      // prompt's start on a shared engine is not ours
      const pid: unknown = (d as { prompt_id?: unknown }).prompt_id;
      if (pid !== undefined && pid !== null && String(pid) !== promptId) return;
      if (started) return; // the marker rides once per prompt
      events++;
      started = true;
      report(executionPhaseUpdate("started"));
    }),
    client.on("progress", (d): void => {
      if (typeof d.value !== "number") return;
      // prompt-scoped when the engine states it: a foreign film's
      // sampling on a shared engine never folds onto this run's tile
      const pid: unknown = (d as { prompt_id?: unknown }).prompt_id;
      if (pid !== undefined && pid !== null && String(pid) !== promptId) return;
      events++;
      const mx: number = typeof d.max === "number" ? d.max : 0;
      report({
        progress: {
          value: d.value,
          max: mx,
          node: String(d.node ?? ""),
        },
        activity:
          "sampling " + Math.trunc(d.value) + "/" +
          (mx > 0 ? String(Math.trunc(mx)) : "?"),
      });
    }),
    client.on("executing", (d): void => {
      if (d.prompt_id !== undefined && d.prompt_id !== null && String(d.prompt_id) !== promptId) return;
      if (d.node === undefined || d.node === null) return;
      events++;
      // the first own-prompt node IS execution start (B16) — the
      // marker on engines whose socket carries no execution_start
      if (!started) {
        started = true;
        report(executionPhaseUpdate("started"));
      }
      report({ activity: "node " + String(d.node) });
    }),
    client.on("progress_text", (d): void => {
      if (typeof d.text !== "string" || d.text === "") return;
      events++;
      report({ activity: d.text });
    }),
  ];
  const tap = ((): void => {
    for (const off of offs) off();
  }) as ProgressTap;
  tap.tapAlive = (): boolean => alive;
  tap.tapEvents = (): number => events;
  return tap;
}

/** THE RUN GRAPH DUMP (D-06, 2026-11-12 audit §3): the exact
 *  /prompt payload persisted beside the run's own durable evidence —
 *  `_graph.json` lands in the run dir the moment the graph is FINAL
 *  (after upload staging and chain-selection resolution, before the
 *  submit), so a post-mortem reads what the engine actually received
 *  without replaying the compose. Chain requeues overwrite it — the
 *  latest submit is the truth of what is running. Only an EXISTING
 *  dir is written (the queue mints the run dir; the dump never
 *  mints one — a fake key in a wall fixture writes nothing).
 *  Evidence, never a gate: a failed write never kills the run (the
 *  empty catch names it — the engine's own history carries the
 *  graph regardless). */
async function dumpGraph(
  runDir: string,
  graph: Record<string, EngineJson>,
): Promise<void> {
  try {
    if (!existsSync(runDir)) return;
    // JSON.stringify of the typed Record always returns a string (undefined
    // only rides a non-object top level, which the parameter forbids) — the
    // former `?? "null"` was dead on every real door.
    await writeFileAtomic(join(runDir, "_graph.json"), JSON.stringify(graph, null, 2), { mode: 0o644 });
  } catch {
    /* the dump is best-effort evidence — a run whose dump fails still runs */
  }
}

/** The execute core (no resolution, no registry choice). */
export async function executeSingleInner(
  runDir: string,
  nodeParams: Record<string, EngineJson>,
  nodeOutputs: Record<string, EngineJson>,
  opts: ExecuteOpts,
  server: string,
  active: Map<string, ActivePrompt>,
): Promise<ExecuteResult> {
  const client = sdkClient(server);
  const params: Record<string, EngineJson> = { ...nodeParams };
  const wf: Record<string, EngineJson> = spliceWorkflow(params);
  // THE VRAM HEADROOM GATE (the "ComfyUI should prevent oom" law,
  // 2026-10-23 — the estate never evicts, ComfyUI manages VRAM
  // auto): a stage declaring vram_budget_mb proves that much free
  // VRAM BEFORE submit — short headroom REFUSES loud, never a
  // mid-run OOM, never a /free (the engine's own management owns
  // residency). Absent knob = zero traffic (back-compat). Fired
  // before uploadReferenced so a refused run moves no bytes.
  await gateVramForStage(server, params, client);
  const staged = await uploadReferenced(client, wf, { runsRoot: dirname(String(runDir)), stateRoots: opts.stateRoots });
  // THE CHAIN-SELECTION DOOR (F19): a CheckpointManager carrying a
  // bare run name resolves its newest-per-scene lineage from the
  // engine's own chain store before submit — headless graphs resume
  // runs without a browser-authored selection_json. Zero bare
  // spellings, zero traffic (the additive law).
  const resolvedGraph = await resolveH3ChainSelections(client, staged.graph);
  await dumpGraph(String(runDir), resolvedGraph);
  console.log(`[graph-dump] runDir=${String(runDir)} file=_graph.json nodes=${Object.keys(resolvedGraph).length}`);
  const timeoutS: number = normalizeTimeoutS(params["timeout_s"]);
  let deadline: number = Date.now() + timeoutS * 1000;
  const { promptId: firstPromptId, clientId } = await withBound(
    () => submitPrompt(client, resolvedGraph),
    SUBMIT_BOUND_MS,
    "POST /prompt",
  );
  let promptId = firstPromptId;
  active.set(String(runDir), {
    promptId,
    clientId,
    server,
  });
  // THE PROGRESS TAP: hooked only when a report fold exists — no
  // consumer, no socket (progress is additive).
  // THE TAP INSIDE THE FENCE (audit M-S8): a synchronous throw from
  // the tap (client.on/connect) must not skip the finally — the
  // active row and the client both die with the run.
  let unhook: ProgressTap | null = null;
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
    // THE H3 CHAIN REQUEUE DRIVER (2026-10-28, the swap-chain burn:
    // top_level_requeue mode checkpoints each scene and ends its
    // prompt with a durable handoff row — the ui row
    // `h3_chain_top_level_requeue` is the ONLY machine-readable
    // owed-scene signal; without a driver, scene N+1 never runs and
    // the operator re-posts by hand (which re-rendered scene 1: the
    // bare re-POST keeps LoopStart.start_clip at its default 1).
    // The choreography rides the pack's OWN handoff routes on this
    // engine (claim → patch LoopStart to the owed scene → transition
    // queued → submit → transition consumed) until the final prompt
    // answers `h3_chain_top_level_complete`; outputs then harvest
    // from the FINAL entry (the film assembles only there). Every
    // non-chain graph carries no row and skips this loop untouched.
    entry = await driveH3ChainRequeue(client, entry, resolvedGraph, {
      report: opts.report,
      shouldStop: opts.shouldStop,
      deadline: (): number => {
        deadline = Date.now() + timeoutS * 1000;
        return deadline;
      },
      activeKey: String(runDir),
      active,
      retap: (nextId: string): void => {
        unhook?.();
        unhook = hookProgress(client, nextId, opts.report);
      },
    });
    const arts: string[] = await fetchOutputs(client, String(runDir), entry, params["timeout_s"]);
    const outputs: Record<string, EngineJson> = { prompt_id: promptId };
    Object.assign(outputs, publishOutputChannels(nodeOutputs, arts));
    // THE QVOICE CHANNEL: the export node's minted path rides the
    // stage result verbatim (engine-reported absolute — no
    // hardcode, no /view fetch: the file lives in the voices root).
    const qvoice: string = qvoicePathsOf(entry["outputs"]);
    if (qvoice !== "") outputs["qvoice_path"] = qvoice;
    // THE LOUDNESS RECEIPT (§39): the meter's reading rides the stage
    // result alongside the qvoice path — same collector law.
    const loud = loudnessOf(entry["outputs"]);
    if (loud !== null) outputs["loudness"] = loud;
    // THE FRESHNESS RECEIPT (the loudness sibling): which voice file
    // won and whether it predates this run — the single-tenant
    // voice-name law's only signal, stamped not thrown away.
    const fresh = qvoiceFreshnessOf(entry["outputs"]);
    if (fresh !== null) outputs["voice_freshness"] = fresh;
    // THE CHAIN STORE HARVEST (the F35 write side): a chain's final
    // prompt stamps WHERE the film's per-scene revisions live — three
    // scalars off the completion row, record only (the engine
    // wrote the checkpoints; the run row merely answers "which
    // store"). Same stamp-the-stage-result posture as the qvoice and
    // loudness receipts above; the merged seat carries the parity
    // stamp per stage.
    const chainStore = h3ChainStoreOf(entry["outputs"]);
    if (chainStore !== null) outputs["chain_store"] = chainStore;
    // THE REPLAY VERDICT (D11, 2026-10-11): a seated tap that folded
    // no engine events while the run completed means the engine
    // served memo'd outputs without executing — the harvest is the
    // previous run's film, and the tile must say so (a dead tap
    // withholds the verdict — silence there is the tap's own warn,
    // never a replay claim).
    const replaySuspect: boolean =
      unhook !== null && unhook.tapAlive() && unhook.tapEvents() === 0;
    return { outputs, artifacts: arts, promptId, replaySuspect };
  } finally {
    unhook?.();
    // the client owns the socket + its listeners — closing it here
    // retires the run's tap; the stop-handle map is the caller's
    // (the service face passes its own prompts map).
    client.close();
    active.delete(String(runDir));
  }
}

// ── THE H3 CHAIN REQUEUE DRIVER ──────────────────────────────────────────────
// top_level_requeue turns a multi-scene H3 chain into N top-level
// prompts (no recursion depth, no subgraph-id breakage): each scene's
// LoopEnd checkpoints its take, persists a durable handoff, and ends
// the prompt TERMINAL-SUCCESS with a ui row. The driver below is the
// frontend coordinator the pack's routes were built for — the estate
// IS that frontend (the operator's run press executes the stage; the
// stage does not finish until the chain does).

/** The handoff row's payload (the pack's _write_next_scene_handoff /
 * ui contract — subset the driver reads; unknown extras ride along). */
export interface H3RequeueRow {
  readonly run_name: string;
  readonly handoff_id: string;
  readonly scene: number;
  readonly end_clip: number;
  readonly [key: string]: EngineJson;
}

/** The scenes-per-stage ceiling: a chain longer than this is a
 * mis-authored plan, not a run — refuse loud rather than spin the
 * requeue loop on a hostile graph. */
const H3_CHAIN_SCENE_CAP = 32;

/** The ui-row walk over a history OUTPUTS record (the merge seat's
 * per-stage subOutputs are the same shape after its prefix strip).
 * The walker's own guard is the truth it types: an absent record
 * (undefined — a history entry with no outputs at all) walks to no
 * rows, so the declared face admits it. */
function rowsOfOutputs(
  outputs: EngineJson | undefined,
  key: string,
): Record<string, EngineJson>[] {
  if (outputs === null || typeof outputs !== "object" || Array.isArray(outputs)) return [];
  const rows: Record<string, EngineJson>[] = [];
  for (const node of Object.values(outputs as Record<string, Record<string, EngineJson>>)) {
    if (node === null || typeof node !== "object" || Array.isArray(node)) continue;
    const raw = node[key];
    if (Array.isArray(raw)) {
      for (const row of raw) {
        if (row !== null && typeof row === "object" && !Array.isArray(row)) {
          rows.push(row as Record<string, EngineJson>);
        }
      }
    }
  }
  return rows;
}

/** The owed-scene walk over a whole terminal history entry. */
function outputRowsOf(
  entry: Record<string, EngineJson>,
  key: string,
): Record<string, EngineJson>[] {
  return rowsOfOutputs(entry["outputs"], key);
}

/** The owed-scene row of a terminal history entry, or null when the
 * entry is chain-complete (or not a chain prompt at all). */
export function h3RequeueRowOf(entry: Record<string, EngineJson>): H3RequeueRow | null {
  for (const row of outputRowsOf(entry, "h3_chain_top_level_requeue")) {
    const runName = row["run_name"];
    const handoffId = row["handoff_id"];
    const scene = row["scene"];
    const endClip = row["end_clip"];
    if (typeof runName === "string" && runName !== "" &&
        typeof handoffId === "string" && handoffId !== "" &&
        typeof scene === "number" && typeof endClip === "number") {
      return { ...row, run_name: runName, handoff_id: handoffId, scene, end_clip: endClip };
    }
  }
  return null;
}

/** Whether the entry is a chain's FINAL prompt (the pack emits
 * `h3_chain_top_level_complete` only when the last scene lands). */
export function h3ChainCompleteOf(entry: Record<string, EngineJson>): boolean {
  return outputRowsOf(entry, "h3_chain_top_level_complete").length > 0;
}

/** The chain-store record the completion row carries (the F35
 * write side): three scalars, the estate's machine-readable answer to
 * "which store did I leave". THE ENGINE WRITES THE CHECKPOINT BYTES
 * (the pack's own SegmentSave/LoopEnd) — this stamp never manufactures
 * store bytes, it makes the run's store DISCOVERABLE: the stamp rides
 * the stage result onto result_outputs (runsExecute spreads the stage
 * outputs verbatim) and the start door's upscale run-id resolution
 * reads it back. Takes the OUTPUTS record (the single seat passes the
 * terminal entry's, the merged seat each stage's prefix-stripped
 * subOutputs); an ABSENT record (undefined) walks to no rows and
 * stamps nothing, the same face as a record without the row. Null
 * unless the row is present — a chain stopped between scenes
 * completes no row and earns no stamp. */
export interface H3ChainStoreStamp {
  readonly run_name: string;
  readonly scenes: number;
  readonly end_clip: number;
  readonly [key: string]: EngineJson;
}

export function h3ChainStoreOf(
  outputs: EngineJson | undefined,
): H3ChainStoreStamp | null {
  for (const row of rowsOfOutputs(outputs, "h3_chain_top_level_complete")) {
    const runName = row["run_name"];
    const endClip = row["end_clip"];
    if (typeof runName === "string" && runName !== "" && typeof endClip === "number") {
      return { run_name: runName, scenes: endClip, end_clip: endClip };
    }
  }
  return null;
}

/** A selection_json spelling that names a run instead of authoring a
 * lineage — the estate's compose door emits the bare name and the
 * execute door resolves it against the engine's chain store (the
 * browser UI's serialized spellings pass through untouched). */
export function isBareChainRunName(value: EngineJson): boolean {
  return typeof value === "string" && value !== "" && !value.startsWith("{");
}

/** The selection the CheckpointManager's parser wants for a run's
 * newest revision per scene (the parser demands contiguous scenes from
 * 1 and the tip scene equal the lineage length — the listing's sorted
 * enumeration is exactly that shape). */
export function chainSelectionOf(
  runName: string,
  scenes: Array<{ scene: number; latest: string }>,
): string {
  return JSON.stringify({
    run_name: runName,
    lineage: scenes.map((s): { scene: number; revision: string } =>
      ({ scene: s.scene, revision: s.latest })),
    output_scope: "project",
  });
}

/** Resolve every CheckpointManager's bare run-name selection_json into
 * a full newest-per-scene lineage (the F19 deferred-upscale discovery
 * seat): GET /melite/h3-chain-checkpoints on this engine, one call per
 * DISTINCT name, rewrite in place on a fresh graph. A graph with no
 * bare spellings makes zero traffic (the additive law); an unknown run
 * refuses loud naming the live ones — the engine's own store is the
 * only truth for what a hand-authored graph may resume. */
export async function resolveH3ChainSelections(
  client: Client,
  graph: Record<string, EngineJson>,
): Promise<Record<string, EngineJson>> {
  const seats: Array<[string, string]> = [];
  for (const [id, node] of Object.entries(graph)) {
    const row = node as Record<string, EngineJson> | null;
    if (row?.["class_type"] !== "MiniMaxH3ChainCheckpointManager") continue;
    const inputs = row["inputs"] as Record<string, EngineJson> | undefined;
    const selection = inputs?.["selection_json"];
    if (typeof selection === "string" && isBareChainRunName(selection)) seats.push([id, selection]);
  }
  if (seats.length === 0) return graph;
  const fetched = new Map<string, string>();
  for (const runName of [...new Set(seats.map(([, name]): string => name))]) {
    const res = await withBound(
      (): Promise<Response> =>
        client.fetchApi(`/melite/h3-chain-checkpoints?run=${encodeURIComponent(runName)}`),
      SUBMIT_BOUND_MS,
      "GET /melite/h3-chain-checkpoints",
    );
    const parsed = (await res.json()) as Record<string, EngineJson>;
    if (!res.ok) {
      const runs = Array.isArray(parsed["runs"]) ? parsed["runs"] : [];
      throw new ComfyError(
        `H3 chain selection: run '${runName}' did not resolve — ${String(parsed["error"] ?? res.status)}` +
          (runs.length > 0
            ? ` (live runs: ${runs.map((r): string => String((r as Record<string, EngineJson>)["run_name"] ?? r)).join(", ")})`
            : ""),
      );
    }
    const scenes = parsed["scenes"];
    if (!Array.isArray(scenes) || scenes.length === 0) {
      throw new ComfyError(`H3 chain selection: run '${runName}' reported no scenes`);
    }
    // THE STORE'S OWN SHAPE (F23 residual, 2026-11-13): the manager
    // parses selection_json against the store's sidecars and dies with
    // a RAW `json.decoder.JSONDecodeError` when a named revision has no
    // readable checkpoint file — the operator's burn read as "the
    // upscale arm crashed three nodes in". Validate the listing HERE,
    // where a refusal can still name the run, the scene, and the cure.
    const rows = scenes as Array<Record<string, EngineJson>>;
    const blank = rows.find((s) =>
      typeof s["latest"] !== "string" || (s["latest"] as string).trim() === "");
    if (blank !== undefined) {
      throw new ComfyError(
        `H3 chain selection: run '${runName}' scene ${String(blank["scene"] ?? "?")} carries no saved checkpoint revision — ` +
          "the chain store lists the run but not its scene latents. This arm resumes a run whose masked-edit chain saved " +
          "per-scene checkpoints (the edit door's chain run); a plain film render leaves none, because the film spine " +
          "carries motion in-graph and checkpoints nothing — name a run that saved edit-chain scenes",
      );
    }
    const sceneNumbers = rows.map((s): number => Number(s["scene"])).sort((a, b): number => a - b);
    if (sceneNumbers.some((n, i): boolean => n !== i + 1)) {
      throw new ComfyError(
        `H3 chain selection: run '${runName}' scene numbers are not contiguous from 1 (got ${sceneNumbers.join(", ")}) — ` +
          "the checkpoint parser walks a contiguous lineage and would refuse (or misread) a gapped store; resume a run whose scenes are whole",
      );
    }
    fetched.set(runName, chainSelectionOf(runName, scenes as Array<{ scene: number; latest: string }>));
  }
  const next: Record<string, EngineJson> = { ...graph };
  for (const [id, runName] of seats) {
    const node = { ...(next[id] as Record<string, EngineJson>) };
    const inputs = { ...(node["inputs"] as Record<string, EngineJson>) };
    inputs["selection_json"] = fetched.get(runName) as string;
    node["inputs"] = inputs;
    next[id] = node;
  }
  return next;
}

/** Patch the stored graph's loop start to the owed scene. Two families
 * share this door: the scene chain's MiniMaxH3ChainLoopStart (start_clip
 * + scene_range) and the deferred upscale loop's MiniMaxH3ChainUpscaleAdapter
 * (start_clip only — the adapter validates as that family's chain start
 * and carries no scene_range seat). Absent view fields leave the stored
 * input untouched. Returns a FRESH graph object — the staged original is
 * never mutated (each re-submission derives from it again). */
export function patchChainLoopStart(
  graph: Record<string, EngineJson>,
  view: Record<string, EngineJson>,
): Record<string, EngineJson> {
  const next: Record<string, EngineJson> = { ...graph };
  let loopStartId = "";
  let isUpscaleAdapter = false;
  for (const [id, node] of Object.entries(graph)) {
    const classType = (node as Record<string, EngineJson> | null)?.["class_type"];
    if (classType === "MiniMaxH3ChainUpscaleAdapter") {
      loopStartId = id;
      isUpscaleAdapter = true;
      break;
    }
    if (typeof classType === "string" && /ChainLoopStart$/.test(classType)) {
      loopStartId = id;
      break;
    }
  }
  if (loopStartId === "") {
    throw new ComfyError(
      "H3 chain requeue: the graph carries no MiniMaxH3ChainLoopStart or MiniMaxH3ChainUpscaleAdapter node to patch — the handoff row promised a chain graph",
    );
  }
  const node = { ...(next[loopStartId] as Record<string, EngineJson>) };
  const inputs = { ...(node["inputs"] as Record<string, EngineJson>) };
  const startClip = view["start_clip"];
  if (typeof startClip === "number") inputs["start_clip"] = startClip;
  if (!isUpscaleAdapter) {
    const sceneRange = view["scene_range"];
    if (typeof sceneRange === "string") inputs["scene_range"] = sceneRange;
  }
  node["inputs"] = inputs;
  next[loopStartId] = node;
  return next;
}

/** One handoff-route call (the routes live on this engine's own
 * PromptServer — the SDK client's fetchApi reaches them same-origin
 * with the session auth). */
async function handoffCall(
  client: Client,
  path: string,
  body?: Record<string, EngineJson>,
): Promise<Record<string, EngineJson>> {
  const res = await withBound(
    (): Promise<Response> => client.fetchApi(path, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    SUBMIT_BOUND_MS,
    "POST /minimax_h3_context_loop/handoffs",
  );
  const parsed = (await res.json()) as Record<string, EngineJson>;
  const error = parsed["error"];
  if (typeof error === "string" && error !== "") {
    throw new ComfyError(`H3 chain handoff route refused ${path}: ${error}`);
  }
  return parsed;
}

/** The driver loop — see executeSingleInner's call site. Each scene:
 * claim (exactly-once; a 409 means another coordinator holds the
 * chain — refuse loud, never spin), patch, transition queued,
 * submit, wait, transition consumed, report the scene row. The
 * deadline re-arms per scene (the budget is per engine prompt); a
 * stop between scenes releases the handoff and refuses loud (the
 * checkpoints survive; the owed-scene resume is the handoff's own).
 * The submit/wait seams exist for the driver's own wall (the
 * choreography is the contract; the transports are injectable —
 * defaults ride the real prompt door). */
export async function driveH3ChainRequeue(
  client: Client,
  firstEntry: Record<string, EngineJson>,
  graph: Record<string, EngineJson>,
  ride: {
    report?: (updates: Record<string, EngineJson>) => void;
    shouldStop?: () => boolean;
    deadline: () => number;
    activeKey: string;
    active: Map<string, ActivePrompt>;
    retap: (promptId: string) => void;
    submit?: (graph: Record<string, EngineJson>) => Promise<{ promptId: string }>;
    wait?: (promptId: string, deadline: number) => Promise<Record<string, EngineJson>>;
  },
): Promise<Record<string, EngineJson>> {
  let entry = firstEntry;
  let scenes = 0;
  for (;;) {
    const row = h3RequeueRowOf(entry);
    if (row === null) {
      if (!h3ChainCompleteOf(entry) && scenes > 0) {
        throw new ComfyError(
          "H3 chain requeue: the prompt ended without a requeue row or a completion row — the chain state is uncertain (inspect the run's checkpoints before re-pressing)",
        );
      }
      return entry;
    }
    if (++scenes > H3_CHAIN_SCENE_CAP) {
      throw new ComfyError(
        `H3 chain requeue: exceeded ${H3_CHAIN_SCENE_CAP} scenes in one stage — a plan this long is mis-authored, refusing the loop`,
      );
    }
    if (ride.shouldStop?.() === true) {
      await handoffCall(client, "/minimax_h3_context_loop/handoffs/release", {
        run_name: row.run_name, handoff_id: row.handoff_id,
        reason: "estate run stopped between chain scenes",
      }).catch(() => { /* best-effort: the refusal voice owns the stop */ });
      throw new ComfyError(
        `H3 chain: stopped between scenes (scene ${row.scene} of ${row.end_clip} owed; handoff released — checkpoints survive)`,
      );
    }
    const claimed = await handoffCall(client, "/minimax_h3_context_loop/handoffs/claim", {
      run_name: row.run_name,
      handoff_id: row.handoff_id,
    });
    const view = claimed["handoff"];
    if (view === null || typeof view !== "object") {
      throw new ComfyError(
        `H3 chain handoff claim answered no handoff view for ${row.handoff_id}`,
      );
    }
    const nextGraph = patchChainLoopStart(graph, view as Record<string, EngineJson>);
    await handoffCall(client, "/minimax_h3_context_loop/handoffs/transition", {
      run_name: row.run_name, handoff_id: row.handoff_id, status: "queued",
    });
    const submit = ride.submit ?? ((g: Record<string, EngineJson>): Promise<{ promptId: string }> =>
      submitPrompt(client, g));
    // ride.activeKey IS the run dir (both in-run callers set it from
    // String(runDir)) — the handoff-patched graph overwrites the dump.
    await dumpGraph(ride.activeKey, nextGraph);
    const { promptId } = await submit(nextGraph);
    ride.retap(promptId);
    const existing = ride.active.get(ride.activeKey);
    if (existing !== undefined) {
      ride.active.set(ride.activeKey, { ...existing, promptId });
    }
    // consumed carries the accepted prompt id — the pack's exactly-once
    // audit key (a crashed driver leaves the handoff claimable again).
    await handoffCall(client, "/minimax_h3_context_loop/handoffs/transition", {
      run_name: row.run_name, handoff_id: row.handoff_id,
      status: "consumed", accepted_prompt_id: promptId,
    });
    const wait = ride.wait ?? ((id: string, dl: number): Promise<Record<string, EngineJson>> =>
      waitTerminal(client, id, dl, ride.shouldStop ?? ((): boolean => false)));
    try {
      entry = await wait(promptId, ride.deadline());
    } catch (err) {
      await handoffCall(client, "/minimax_h3_context_loop/handoffs/transition", {
        run_name: row.run_name, handoff_id: row.handoff_id, status: "failed",
      }).catch(() => { /* best-effort: the scene's own voice owns the failure */ });
      throw err;
    }
    ride.report?.({
      activity: `h3 chain scene ${Math.max(0, row.scene)}/${row.end_clip} checkpointed (requeue consumed)`,
    });
  }
}

/** The non-plugin execute face (walls/probes/unit — no Context).
 *  Plugin paths (doors) use ComfyUIHostService.executeSingle (same
 *  inner, fiber-owned prompts map + service-resolved server).
 *  Documented split, never two truths. */
export async function executeSingle(
  runDir: string,
  nodeParams: Record<string, EngineJson>,
  nodeOutputs: Record<string, EngineJson>,
  opts: ExecuteOpts = {},
  serverOverride: string = "",
): Promise<ExecuteResult> {
  const server: string =
    serverOverride !== "" ? serverOverride : resolveEngineBaseUrl();
  return executeSingleInner(runDir, nodeParams, nodeOutputs, opts, server, ACTIVE);
}

// ── THE HEADLESS RESUME BRIDGE (h3-swap-chain-failures fix 5) ────────────────
// A crashed chain (the 2026-10-28 recursive burn: scenes 1-2
// checkpointed, scene 3 owed, no handoff row ever emitted) had NO
// headless resume: the browser's Checkpoint Manager owns the
// branch-attribution machinery and LoopStart's bare re-press
// re-renders scene 1 — forking the chapter branch and staling every
// later saved take. The bridge is the estate surface the burn asked
// for: read the run's checkpoint state headlessly (the pack's
// GET /minimax_h3_context_loop/checkpoints), derive the first OWED
// scene (one past the contiguous active prefix — LoopStart's own
// resume gate refuses any stale predecessor, so the contiguous
// active prefix is exactly what it will accept), patch the stored
// graph to resume there AS A REQUEUE CHAIN (recursive cannot expand
// past clip 2 — the pack refuses >2-scene recursive plans at hop 1),
// and let driveH3ChainRequeue finish the film.

/** One checkpoint row from the pack's listing (subset the derive
 * reads; unknown extras ride along; `inactive_reason` is absent for
 * active takes). */
export interface H3CheckpointRow {
  readonly scene: number;
  readonly [key: string]: EngineJson;
}

/** The first scene a resume press owes, or null when nothing is
 * saved: one past the highest CONTIGUOUS active scene counted from
 * scene 1. An inactive take is not resumable through (the resume
 * gate would refuse it) — the chain re-renders from that scene. */
export function nextOwedH3Scene(rows: readonly H3CheckpointRow[]): number | null {
  const active = new Set<number>();
  for (const row of rows) {
    const reason = row["inactive_reason"];
    if (typeof row.scene === "number" &&
        (reason === undefined || reason === "")) {
      active.add(row.scene);
    }
  }
  if (active.size === 0) return null;
  let next = 1;
  while (active.has(next)) next += 1;
  return next;
}

/** Patch the stored graph's LoopEnd into requeue mode: a crashed
 * recursive run resumes as a top-level requeue chain (each remaining
 * scene is its own prompt; recursive expansion dies past clip 2).
 * Fresh graph object, loud refusal when no LoopEnd rides the graph. */
export function patchChainLoopEndRequeue(
  graph: Record<string, EngineJson>,
): Record<string, EngineJson> {
  const next: Record<string, EngineJson> = { ...graph };
  for (const [id, node] of Object.entries(graph)) {
    const classType = (node as Record<string, EngineJson> | null)?.["class_type"];
    if (typeof classType === "string" && /ChainLoopEnd$/.test(classType)) {
      const patched = { ...(next[id] as Record<string, EngineJson>) };
      const inputs = { ...(patched["inputs"] as Record<string, EngineJson>) };
      inputs["execution_mode"] = "top_level_requeue";
      patched["inputs"] = inputs;
      next[id] = patched;
      return next;
    }
  }
  throw new ComfyError(
    "H3 chain resume: the graph carries no MiniMaxH3ChainLoopEnd node to patch — not a chain graph",
  );
}

/** One checkpoint-listing call (the pack's own headless read route). */
async function fetchCheckpointListing(
  client: Client,
  runName: string,
): Promise<H3CheckpointRow[]> {
  const res = await withBound(
    (): Promise<Response> => client.fetchApi(
      `/minimax_h3_context_loop/checkpoints?run_name=${
        encodeURIComponent(runName)
      }&include_graph=false`,
      { method: "GET" },
    ),
    SUBMIT_BOUND_MS,
    "GET /minimax_h3_context_loop/checkpoints",
  );
  const parsed = (await res.json()) as Record<string, EngineJson>;
  const error = parsed["error"];
  if (typeof error === "string" && error !== "") {
    throw new ComfyError(`H3 chain checkpoint listing refused: ${error}`);
  }
  const rows = parsed["checkpoints"];
  if (!Array.isArray(rows)) return [];
  return rows.filter((row): row is H3CheckpointRow =>
    row !== null && typeof row === "object" && !Array.isArray(row));
}

/** Resume a crashed chain from its own checkpoints, headlessly: the
 * stored graph is patched to the first owed scene in requeue mode,
 * submitted once, and the requeue driver completes the chain. The
 * seams mirror the driver's (fetchListing/submit/wait injectable for
 * the wall; defaults ride the real routes). */
export async function resumeH3ChainFromCheckpoints(
  client: Client,
  graph: Record<string, EngineJson>,
  opts: {
    runName: string;
    deadline: () => number;
    report?: (updates: Record<string, EngineJson>) => void;
    shouldStop?: () => boolean;
    retap?: (promptId: string) => void;
    submit?: (graph: Record<string, EngineJson>) => Promise<{ promptId: string }>;
    wait?: (promptId: string, deadline: number) => Promise<Record<string, EngineJson>>;
    fetchListing?: (runName: string) => Promise<H3CheckpointRow[]>;
  },
): Promise<Record<string, EngineJson>> {
  const listing = await (opts.fetchListing ??
    ((rn: string): Promise<H3CheckpointRow[]> => fetchCheckpointListing(client, rn)))(
    opts.runName);
  const next = nextOwedH3Scene(listing);
  if (next === null) {
    throw new ComfyError(
      `H3 chain resume: run ${opts.runName} has no active checkpoints to resume from — start a fresh run instead`,
    );
  }
  opts.report?.({
    activity: `h3 chain resume: scenes 1-${next - 1} checkpointed, resuming at scene ${next} (requeue mode)`,
  });
  const resumeGraph = patchChainLoopEndRequeue(
    patchChainLoopStart(graph, { start_clip: next, scene_range: "" }));
  const submit = opts.submit ?? ((g: Record<string, EngineJson>): Promise<{ promptId: string }> =>
    submitPrompt(client, g));
  const wait = opts.wait ?? ((id: string, dl: number): Promise<Record<string, EngineJson>> =>
    waitTerminal(client, id, dl, opts.shouldStop ?? ((): boolean => false)));
  // no dumpGraph here: the checkpoint-resume utility owns no run dir
  // (its graph is the checkpoint's STORED graph patched in requeue
  // mode; the run that owns the dir dumps its own submits).
  const { promptId } = await submit(resumeGraph);
  opts.retap?.(promptId);
  let entry = await wait(promptId, opts.deadline());
  // The resume scene itself may hand off the next — the driver loop
  // completes the chain from the same patched graph.
  return driveH3ChainRequeue(client, entry, resumeGraph, {
    report: opts.report,
    shouldStop: opts.shouldStop,
    deadline: opts.deadline,
    activeKey: opts.runName,
    active: new Map(),
    retap: opts.retap ?? ((): void => {}),
    submit,
    wait,
  });
}
