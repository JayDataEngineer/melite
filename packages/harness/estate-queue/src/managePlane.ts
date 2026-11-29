// managePlane.ts — the management plane, RE-HOMED (REBUILD-15,
// 2026-09-10): the dead gateway's doors/manage.ts (killed with the
// gateway app) ports here BESIDE the runs/disclose seats — the
// vocabulary (ACTIONS, HANDLERS rows, LIFECYCLE_GUARDED) stays the
// SSOT the walls scan. Wire contract unchanged: the envelope is
// always {action, ok, detail, data}.
//
// This module is the PURE plane (dispatchManage + ManageCtx); the
// seat (manageRegistry.ts) assembles the ctx from the estate's own
// seats and answers the tools' /v1/manage lane.
//
// Erasable-syntax TS only (node --experimental-strip-types).
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { closeSync, fstatSync, openSync, readFileSync, readSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { resolveRuntimeProvision, nodeRuntimeFs, runtimeEnvView, engineOutputDir, engineRootOf, sentinelHit } from "./runtimeProvision.ts";
import { loadShippedExtensionManifest } from "@melite/comfyui-cordis/provisioning-manifest";
import {
  ComfyError,
  endpointConfigPath,
  invalidateObjectInfo,
  liveObjectInfo,
  loadEndpointConfig,
  resolveEngineBaseUrl,
  sdkClient,
} from "@melite/comfyui-cordis";
import { writeJsonAtomic } from "./queueLock.ts";
import {
  installUserLora,
  installUserLoraBytes,
  loraNamesFromObjectInfo,
  readUserLoraRows,
  refmodNamesFromObjectInfo,
  resolveEngineLorasDir,
  seatUserLoraRow,
  unboardedRows,
  userLorasPath,
  validateUserLoraRow,
} from "@melite/comfyui-cordis/user-loras";
import { rearmLoraFlavors } from "@melite/comfyui-cordis";
import type { ModelsService } from "@melite/comfyui-cordis";
import type {
  ProvisionPlan,
  ProvisionResult,
  ProvisionOperation,
  ProvisioningServiceDefinition,
  ResourceRef,
  ResourceStatus,
  WeightAcquireProgress,
} from "@melite/estate-provisioning";
import { AcquireBusyError, LIVE_ACQUIRE_STATES } from "@melite/estate-provisioning";
import { ManagerApiError, managerGet, managerPost, planeUnavailable } from "./managerRail.ts";
import { probeEndpoint, activeRuns, managerSecurity, engineQueueView, settleStaleClaims, engineUnitCensus, countOomLines, censusEnv } from "./manageProbe.ts";
import type { EngineUnitCensus } from "./manageProbe.ts";
import { runPreflight, preflightLine } from "./managePreflight.ts";
import { base, mapManagerRefused, mapRail, railMs, estateOnly, awaitQueueDrained, systemctl, guardLifecycle, quietOrRefuse } from "./manageOps.ts";
import type { LifecycleLatch } from "./lifecycleLatch.ts";
import { deadline as deadlineOf, timeoutOf } from "@deepseek-ai/dsh-timeout";
import { segmentConfined } from "@melite/contracts/mediaKinds";
import { artifactFileName } from "@melite/contracts/benchResult";
import { cellArtifactCoordinates } from "@melite/contracts/laneRelations";

const execFileAsync = promisify(execFile);

// ── SSOT vocabulary ─────────────────────────────────────────────────
// Closed vocabulary — a typo is a 422, not a silent miss.
export const ACTIONS = [
  "status",
  "endpoint_set",
  "logs",
  "search_models",
  "list_extensions",
  "snapshot_list",
  "install_extension",
  "install_extension_url",
  "download_model",
  "provision_model",
  "acquire_weight",
  // THE RUNTIME PROVISION VERB (E2-2 Piece B, 2026-10-20): the door
  // the run-rescue runtime banner fires — links the engine tree's
  // data/runtime/<name> to the repo's healthy seed (SYMLINK, never a
  // copy). Decided by the same core the press-time gate reads
  // (runtimeProvision.ts): gate and verb can never disagree.
  "provision_runtime",
  // THE RESCUE VERBS (ERRORS.md k2 + the purge plan's P5 rescue
  // honesty): a settled-failed acquire is retryable — a fresh fetch
  // on the dead row's ref, the dead row's truth kept — and the dead
  // row is discardable — evicted, so a later poll 404s. The k2 burn's
  // own words, "no retry, no delete, just stuck", die here.
  "acquire_retry",
  "acquire_discard",
  "restart",
  "stop",
  "launch",
  "update",
  "switch_version",
  "free",
  // THE SETTLE VERB (tts NEW-2, 2026-11-12): retire never-settled
  // sidecars from before a rebuild. The lifecycle guard is sync and
  // fail-closed — it cannot consult the engine — so the historical
  // claims it refuses on are retired by explicit operator gesture,
  // never by the guard looking away.
  "settle_stale",
  "snapshot_save",
  "snapshot_restore",
  "lora_list",
  "lora_install",
  // THE LORA-FETCH VERB (the operator's 2026-11-09 order — the
  // LORA-FROM-URL burn, ROADMAP line 7892: "Can you add this lora
  // to krea 2" + a HuggingFace URL is the ONE download an operator
  // actually does, and nothing served it — the session fell to raw
  // bash archaeology against the no-loras-remote rule). THE
  // AMENDED LAW, voiced here where the verb lives: the rule is
  // amended, NOT deleted — no SILENT remote fetch; a stated URL
  // rides the provisioning service (download_model's own stack:
  // range resume, kept parts, live ledger, honest voices) behind
  // the human's operator_confirmed gate, lands under the FAMILY
  // subfolder the engine already serves (loras/<family>/<file> —
  // the combo lists '<family>/<file>'), and the landing drops the
  // estate's cached /object_info doc so the next lora_list re-asks.
  // download_model's own loras refusal STAYS (its comment names
  // this verb as the supersession). Recipe: add a lora to <family>:
  // lora_fetch url → auto restart → the mod appears in the family's
  // mods.
  "lora_fetch",
  // THE REFMODS LISTING DOOR (2026-11-05, the timeline card's mods
  // square): the H3 refmods loader's own mod_N combo, read off the
  // same cached /object_info doc lora_list rides — the stems, sorted.
  "refmods_list",
  // THE PREFLIGHT VERB (audit 019 C3, 2026-11-12): one named list of
  // every setup miss (engine reachable? Manager present? required
  // declared packs landed? store root on disk? wiring visible?) —
  // each miss names its door, instead of null presence + mid-run
  // burns. A READ on any posture (BYO is its primary audience — no
  // estateOnly); a probe that throws is a named miss, so the answer
  // can never degrade to all-green over an unchecked axis.
  "preflight",
] as const;

export type ManageAction = (typeof ACTIONS)[number];

/** The status reconcile bound (the wall law — see hStatus): status
 *  answers inside the plane's 5s wall; the digest-verifying
 *  reconcile cannot, so it rides this bound and reports partial.
 *  1.5s (not 3s): the wall's 5s covers bundle-mount + seat settle
 *  too — under battery load the settle alone eats ~2s, so the
 *  reconcile must leave headroom (the flake law). */
const STATUS_RECONCILE_MS = 1_500;

// Lifecycle actions that would kill a live GPU job — guarded
// (INFERENCE LAW: management never manufactures zombie runs; the stop
// DOOR is the sanctioned way a run dies).
export const LIFECYCLE_GUARDED: ReadonlySet<ManageAction> = new Set([
  "restart",
  "stop",
  "switch_version",
  "update",
  "snapshot_restore",
  "free",
]);

export interface ManageEnvelope {
  action: string;
  ok: boolean;
  detail: string;
  data?: unknown;
  status?: number;
  code?: string;
  state?: string;
  next_action?: string;
  operation_id?: string;
  operations?: unknown[];
  items?: unknown[];
  rows?: unknown[];
  requested?: string[];
  succeeded?: string[];
  missed?: string[];
  misses?: string[];
  partial?: boolean;
  restart_required?: boolean;
  retry_after_ms?: number;
}

export interface ManageCtx {
  /** THE LIFECYCLE LATCH (MP-R1, owned 2026-11-20): the queue
   *  seat's own latch instance — every destructive door holds it
   *  across its vendor call (threaded here by manageRegistry from
   *  ctx.queue, carried through linkCallerSignal by spread). */
  latch: LifecycleLatch;
  /** File-anchored repo root (routing, catalog, runs scan anchor). */
  repoRoot: string;
  /** The §23 cross-roots manifest (own state root first, then the
   *  stateRoots config extras): the runs-probe rows (restart
   *  guard, status) walk these trees — one law from the queue
   *  seat, never the retired env seam (J12). */
  stateRoots: readonly string[];
  /** The estate deployment's systemd unit (V7 cure: the manage
   *  provider's config field — systemctl/journalctl/status rows all
   *  read this one value, never an import-time env capture). */
  comfyUnit: string;
  /** The lane's provisioning posture (the manage provider's config
   *  field): true tells the deck the DECLARED arms run without the
   *  operator confirm — the raw-URL arms stay operator-gated in the
   *  deck's own gate regardless of this value. */
  autoProvision: boolean;
  /** THE QUIET WINDOW (B4, 2026-11-27): the milliseconds a teardown
   *  door (restart, stop) requires the engine's queue to be empty
   *  AND stay empty before it tears — the manage provider's config
   *  field (engineQuiesceMs), resolved per mount. Every lane's press
   *  is a row in that queue; a film between two windows reads empty
   *  for seconds. 0 tears on the first empty reading. */
  engineQuiesceMs: number;
  /** The endpoint config, re-read per call (fresh — never cached
   *  between calls): carries the engine url the manager rail rides.
   *  The bridges door passes loadEndpointConfig itself. */
  endpoint: () => Record<string, unknown>;
  /** The models catalog (stroke 4a: injected by the bridges door
   *  from the engine-model-catalog provider row — required, never
   *  optional: a door without its catalog is a miswire, and the
   *  type error at the construction site is the loudest refusal). */
  models: ModelsService;
  /**
   * The Cordis provisioning seat — OPTIONAL, and the type finally says
   * so (2026-09-26). It was declared required while the construction
   * site cast an unchecked `ctx.get("provisioning")`, and nine call
   * sites dereferenced it ungated. On a lane that does not mount the
   * provisioning composition (proved live on a maker lane: the status
   * door answered with `resources_detail: Cannot read properties of
   * undefined (reading 'reconcile')` — a raw TypeError laundered into
   * a status field), every one of those was a crash dressed as data.
   *
   * ABSENCE IS NOT AN ERROR for the read arms (status reports the
   * absence in words and answers everything else) and it IS a loud 503
   * for the mutation arms (there is nothing to mutate through). Both go
   * through `provisioningOf`.
   */
  provisioning?: ProvisioningServiceDefinition;
  /** The timer-service seat (ctx.timeout from the door's Cordis
   *  context — cordis-plugin-timer): REQUIRED so a library caller
   *  can never silently fall back to a bare setTimeout (the
   *  conformance stroke 2026-09-10). */
  timeout: (callback: () => void, delay: number) => () => void;
  signal?: AbortSignal;
  /** THE ENGINE-TRUTH SEAM (2026-09-26, the LoRA doors): the WHOLE
   *  node-definitions document, exactly what the estate's
   *  `liveObjectInfo` returns (cached per engine, refuses closed on a
   *  malformed body). Absent = that reader; present = a caller's
   *  stand-in, which is how these walls prove the engine's answer
   *  without a live engine and without a second spelling of the
   *  truth. The seam is the reader, not one node: a stand-in that
   *  answered a single node would be a different contract. */
  objectInfo?: () => Promise<unknown>;
  /** THE WEIGHT-LANDING RE-ARM (the cards-plane batch): called after
   *  a model lands under a living process (provision_model,
   *  download_model, an acquire_weight poll observing a terminal
   *  state) so the card registry's presence cache re-derives on its
   *  next read. Optional: a lane without the estate card registry
   *  has no presence face to re-arm. */
  rearmWeights?: () => void;
}

/** THE PROVISIONING SEAT GATE (2026-09-26). One accessor, both
 *  postures, no unguated dereference left in the plane:
 *
 *  - `provisioningOf` — for the MUTATION arms. An absent seat is a
 *    503 in the door's own vocabulary, naming the row that mounts it,
 *    because "install what?" has no answer without a provisioner and a
 *    TypeError is not an answer.
 *  - `provisioningOrAbsent` — for the READ arms. Status still answers;
 *    the resources section reports the absence in words and every other
 *    section (endpoint, manager, versions, active runs, routing) is
 *    unaffected. A status door that dies because one optional seat is
 *    missing cannot tell the operator anything at all.
 */
export function provisioningOf(ctx: ManageCtx): ProvisioningServiceDefinition {
  const seat = ctx.provisioning;
  if (seat === undefined || typeof seat.reconcile !== "function") {
    throw new Refused(
      503,
      "the provisioning seat is not mounted on this lane (absent, not broken) — the estate's provisioning composition row is what mounts it; nothing can be installed, updated or reconciled without it",
    );
  }
  return seat;
}

export function provisioningOrAbsent(ctx: ManageCtx): ProvisioningServiceDefinition | undefined {
  const seat = ctx.provisioning;
  return seat === undefined || typeof seat.reconcile !== "function" ? undefined : seat;
}

export interface Req {
  action: ManageAction;
  nodes: string[];
  url: string;
  /** install_extension_url's PIN (the unpinned-URL law, cured
   *  2026-10-21): a free-text URL with no ref floats with the
   *  branch head — every declared nodes.yaml row pins, and the
   *  operator free-text arm carries the same law. */
  ref: string;
  relative_path: string;
  filename: string;
  wait: boolean | null;
  timeout_seconds: number;
  model: string;
  variant: string;
  quant: string;
  /** THE RUNTIME PROVISION VERB'S NAME (E2-2 Piece B): the runtime
   *  NAME as the DECL declares it ("anny-estimator") — resolved
   *  server-side by scanning ctx.models.allDecls() for
   *  decl.runtime.name; the client never knows families. */
  runtime: string;
  tail: number;
  query: string;
  version: string;
  target: string;
  extra_args: string[];
  force: boolean;
  /** The external-acquisition doors' confirm (audit I-S6, 2026-10-22):
   *  the caller's own assertion that a human approved landing bytes
   *  from this URL — never self-asserted by the door. */
  operator_confirmed: boolean;
  snapshot: string;
  // THE LORA DOORS' ROWS (the interface drift the tsc gate caught,
  // 2026-10-10: the normalizer below has set these since the doors
  // landed — path for the copy arm, data for the bytes arm,
  // families for the row suggestion — while the interface never
  // declared them)
  path: string;
  data: string;
  families: string[];
  /** THE OPERATOR'S DEFAULT STRENGTH (2026-11-15, the mods-plane
   *  upload button): seated on the user-loras row so the picker seed
   *  and the compose-time unstated-strength default read ONE value.
   *  Banded 0–2 at the door; 1 = the historic default. */
  default_strength: number;
  /** THE LORA-FETCH VERIFY (the operator's 2026-11-09 cure item 1:
   *  sha256 verify when stated) — the source-stated digest, carried
   *  into the provisioning acquire so the landing verifies. Empty =
   *  unstated, no verification claimed. */
  sha256: string;
  /** THE ACQUIRE-WEIGHT POLL KEY (F9 run-press acquisition): the
   *  tracker's poll carries ONLY this — the start carries the model
   *  (plus the missing file for display, via filename) and returns
   *  this id at once. */
  operation_id: string;
}

type Handler = (req: Req, ctx: ManageCtx) => Promise<[number, ManageEnvelope]>;

// ── errors (the dispatch maps classes to codes, as before) ─────────
export class Refused extends Error {
  public data?: unknown;
  constructor(code: number, message: string, data?: unknown) {
    super(message);
    this.code = code;
    this.data = data;
  }
  public code: number;
}
export const badRequest = (m: string): Refused => new Refused(422, m);
const notFound = (m: string): Refused => new Refused(404, m);
const unavailable = (m: string): Refused => new Refused(503, m);

function abortReason(signal: AbortSignal | undefined): unknown {
  return signal?.reason instanceof Error ? signal.reason : new DOMException("The operation was aborted", "AbortError");
}

function signalIsAborted(signal: AbortSignal | undefined): boolean {
  return signal?.aborted === true;
}

function throwIfAborted(signal: AbortSignal | undefined): void {
  if (signal?.aborted === true) throw abortReason(signal);
}

function awaitWithAbort<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(abortReason(signal));
  return new Promise<T>((resolvePromise, rejectPromise) => {
    let settled = false;
    const finish = (fn: () => void): void => {
      if (settled) return;
      settled = true;
      signal.removeEventListener("abort", onAbort);
      fn();
    };
    const onAbort = (): void => finish(() => rejectPromise(abortReason(signal)));
    signal.addEventListener("abort", onAbort, { once: true });
    work.then((value) => finish(() => resolvePromise(value)), (error: unknown) => finish(() => rejectPromise(error)));
  });
}

function linkCallerSignal(ctx: ManageCtx, signal: AbortSignal | undefined): ManageCtx {
  if (signal === undefined) return ctx;
  return {
    ...ctx,
    signal,
    // The timer keeps its own abort listener (an in-flight wait
    // fires early when the caller aborts). A timer SCHEDULED while
    // already aborted cannot occur: every ctx.timeout caller
    // (waitForQueuePoll, the registry seat) rejects at entry on the
    // same tick it would schedule on — the pre-aborted leg the
    // wrapper once carried was unreachable and is gone (the same
    // judgment waitForQueuePoll's own comment records).
    timeout: (callback: () => void, delay: number): (() => void) => {
      const clear = ctx.timeout(callback, delay);
      const onAbort = (): void => callback();
      signal.addEventListener("abort", onAbort, { once: true });
      return () => {
        signal.removeEventListener("abort", onAbort);
        clear();
      };
    },
  };
}

export function parseReq(doc: unknown): Req {
  if (doc === null || typeof doc !== "object" || Array.isArray(doc)) {
    throw badRequest("Input should be a valid dictionary");
  }
  const d = doc as Record<string, unknown>;
  const action = String(d["action"] ?? "");
  if (action === "") throw badRequest("Field required: action");
  if (!(ACTIONS as readonly string[]).includes(action)) {
    throw badRequest("Input should be one of: " + ACTIONS.join(", "));
  }
  const str = (k: string): string => (typeof d[k] === "string" ? (d[k] as string) : "");
  const num = (k: string, def: number): number => {
    const v = d[k];
    if (typeof v !== "number" || !Number.isFinite(v)) return def;
    return v;
  };
  return {
    action: action as ManageAction,
    nodes: Array.isArray(d["nodes"]) ? (d["nodes"] as unknown[]).map(String).filter((s) => s !== "") : [],
    url: str("url"),
    ref: str("ref"),
    relative_path: str("relative_path"),
    wait: typeof d["wait"] === "boolean" ? (d["wait"] as boolean) : null,
    timeout_seconds: num("timeout_seconds", 300),
    model: str("model"),
    variant: str("variant"),
    quant: str("quant"),
    runtime: str("runtime"),
    tail: num("tail", 200),
    query: str("query"),
    version: str("version"),
    target: str("target") || "comfy",
    extra_args: Array.isArray(d["extra_args"]) ? (d["extra_args"] as unknown[]).map(String) : [],
    force: d["force"] === true,
    operator_confirmed: d["operator_confirmed"] === true,
    snapshot: str("snapshot"),
    // THE LORA DOORS (2026-09-26): `lora_list` reports what the
    // ENGINE will accept (its own combo) plus the user's own rows;
    // `lora_install` copies a LoRA the operator already has into the
    // engine's loras dir — never a fetch (the no-loras-remote law).
    path: str("path"),
    // THE BYTES ARM (2026-09-26): civit.ai serves downloads behind
    // Cloudflare + a per-account key, and the standing law forbids a
    // loras remote — so the USER'S BROWSER downloads it and hands the
    // bytes over as the uploads rail's own data-URL spelling.
    data: str("data"),
    filename: str("filename") || str("file"),
    families: Array.isArray(d["families"]) ? (d["families"] as unknown[]).map(String).filter((s) => s !== "") : [],
    // THE OPERATOR'S DEFAULT STRENGTH (2026-11-15, the mods-plane
    // upload button): seated on the row so the picker seed and the
    // compose-time unstated-strength default read ONE value; banded
    // 0–2 (the controlnet slider's band, packs.ts). 1 = the door's
    // historic default (unstated).
    default_strength: num("default_strength", 1),
    operation_id: str("operation_id"),
    // THE LORA-FETCH VERIFY (see Req.sha256)
    sha256: str("sha256"),
  };
}

function need(req: Req, ...fields: string[]): void {
  const missing = fields.filter((f: string) => {
    const v: unknown = (req as unknown as Record<string, unknown>)[f];
    // (no caller gates an array field today — all needs are strings)
    return Array.isArray(v) ? /* v8 ignore next */ v.length === 0 : v === "";
  });
  if (missing.length > 0) throw badRequest(req.action + " requires: " + missing.join(", "));
}


function ok(action: string, detail: string, data?: unknown): [number, ManageEnvelope] {
  const value = typeof data === "object" && data !== null && !Array.isArray(data)
    ? data as Record<string, unknown>
    : undefined;
  const envelope: ManageEnvelope = {
    action,
    ok: true,
    detail,
    data,
    ...(Array.isArray(data) ? { rows: data } : {}),
  };
  if (typeof value?.state === "string") envelope.state = value.state;
  if (typeof value?.next_action === "string") envelope.next_action = value.next_action;
  if (typeof value?.operation_id === "string") envelope.operation_id = value.operation_id;
  if (Array.isArray(value?.operations)) envelope.operations = value.operations;
  return [200, envelope];
}

function withNextAction(response: [number, ManageEnvelope], nextAction: string): [number, ManageEnvelope] {
  response[1].next_action = nextAction;
  return response;
}

// ── handlers ────────────────────────────────────────────────────────
function engineBootReceiptPath(ctx: ManageCtx): string {
  return join(ctx.repoRoot, "data", "runtime", "comfyui", ".estate-engine-boot.json");
}

// THE CENSUS VOICE (D3-02 / R-2): the map's own spelling —
// `degraded (restarts 3, last exit 9/KILL, oom 4)` — composed from
// the census row's carried fields, never from invented zeros.
const SIGNAL_NAMES: Record<number, string> = {
  1: "HUP", 2: "INT", 3: "QUIT", 4: "ILL", 6: "ABRT", 8: "FPE",
  9: "KILL", 10: "USR1", 11: "SEGV", 12: "USR2", 13: "PIPE", 14: "ALRM", 15: "TERM",
};

function censusWords(census: EngineUnitCensus): string {
  const parts: string[] = [];
  if (census.restarts !== undefined) parts.push("restarts " + census.restarts);
  if (census.last_exit_status !== undefined) {
    if (census.last_exit_code === "killed") {
      parts.push("last exit " + census.last_exit_status + "/" + (SIGNAL_NAMES[census.last_exit_status] ?? ("SIG" + census.last_exit_status)));
    } else if (census.last_exit_code !== undefined) {
      parts.push("last exit " + census.last_exit_status + "/" + census.last_exit_code);
    }
  }
  if (census.oom_kills !== undefined && census.oom_kills > 0) parts.push("oom " + census.oom_kills);
  return parts.join(", ");
}

async function recordEngineBoot(ctx: ManageCtx, source: string): Promise<void> {
  try {
    // J6: the receipt rides the package's atomic writer — a bare
    // writeFileSync could tear the file across a crash, and a torn
    // receipt is a FALSE blindness signal for the status reader.
    await writeJsonAtomic(engineBootReceiptPath(ctx), { boot_at: Date.now(), source });
  } catch {
    // Swallowed with reason: the engine IS rebooting regardless; a
    // failed receipt write must never fail the restart answer — with
    // ONE exception (MP-R2, round 19): the caller's own abort. An
    // abort surfacing inside this write must propagate (the hRestart
    // finally still drops the cache for the issued reboot) instead of
    // being laundered into a success the caller cancelled.
    if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
    return;
  }
}

/** THE BOOT'S OWN WITNESS (S1, 2026-11-27): the restart receipt only
 *  knows the boots the estate's own door issued; every other rester
 *  (the battery's handoff, `provision extensions`, the operator's
 *  systemctl) left the receipt stale and the status face read an age
 *  of days over a unit started hours ago. The census's
 *  ExecMainStartTimestamp is the unit's own word and ranks first; the
 *  receipt stays the fallback for a lane without a user bus, and its
 *  absence stays the honest unknown.
 *  @param ctx - the manage context (repo root for the receipt).
 *  @param census - the unit census, when the caller has one.
 *  @returns the boot row: known with ISO `boot_at`, `age_seconds`
 *  and the `source` that answered, or `known:false` + note. */
function engineBootRow(ctx: ManageCtx, census?: EngineUnitCensus): Record<string, unknown> {
  if (census?.started_at !== undefined) {
    return {
      known: true,
      boot_at: census.started_at,
      age_seconds: Math.max(0, Math.round((Date.now() - Date.parse(census.started_at)) / 1000)),
      source: "systemd: " + census.unit + " ExecMainStartTimestamp",
    };
  }
  try {
    const raw = JSON.parse(readFileSync(engineBootReceiptPath(ctx), "utf8")) as { boot_at?: unknown; source?: unknown };
    const bootAt = typeof raw.boot_at === "number" ? raw.boot_at : NaN;
    if (!Number.isFinite(bootAt)) throw new Error("malformed receipt");
    return {
      known: true,
      boot_at: new Date(bootAt).toISOString(),
      age_seconds: Math.max(0, Math.round((Date.now() - bootAt) / 1000)),
      source: typeof raw.source === "string" ? raw.source : "estate",
    };
  } catch {
    return { known: false, note: "engine booted outside the estate's restart door — age unknown" };
  }
}

function statusOutcome(state: string): string {
  return state;
}

function safeStatusItems(items: ResourceStatus["items"]): Array<Record<string, unknown>> {
  return items.map((item) => ({
    key: item.key,
    kind: item.kind,
    state: item.state,
    ...(item.path === undefined ? {} : { path: item.path }),
    ...(item.sha256 === undefined ? {} : { sha256: item.sha256 }),
    ...(item.integrity === undefined ? {} : { integrity: item.integrity }),
    ...(item.errorCode === undefined ? {} : { errorCode: item.errorCode }),
    ...(item.detail === undefined ? {} : { detail: item.detail }),
  }));
}

/** A status row with its operation's own clock (S1, 2026-11-27): the
 *  wire carries `started_at` / `finished_at` as ISO so the tool face
 *  can state a blocked or failed claim's age — a claim with no age
 *  and no cause read as a verdict nobody could act on. Absent when
 *  the row has no stored operation or the record is unstamped. */
type TimedResource = ResourceStatus & { started_at?: string; finished_at?: string };

/** @param row - the status row.
 *  @param operation - the row's stored operation, when the seat has one.
 *  @returns the row with the operation's clock; an unstamped record
 *  (startedAt 0 — a seat that keeps no clock) adds nothing. */
function withOperationClock<T extends ResourceStatus>(row: T, operation: ProvisionOperation | undefined): T & { started_at?: string; finished_at?: string } {
  if (operation === undefined || typeof operation.startedAt !== "number" || operation.startedAt === 0) return row;
  return {
    ...row,
    started_at: new Date(operation.startedAt).toISOString(),
    ...(typeof operation.finishedAt === "number" ? { finished_at: new Date(operation.finishedAt).toISOString() } : {}),
  };
}

/** THE TRUST MERGE (audit I-S6, 2026-10-22): the stored operation
 *  still fills a status row the declaration does not know (external
 *  acquisitions are never in the reconcile list), but the row no
 *  longer trusts its own landing — a served active row re-stats its
 *  recorded paths through the seat's verifyOperation before it is
 *  served, and a deleted file demotes the row to absent with the
 *  operation id and the gone path. NO SEAT = no operation merge,
 *  not a throw: a resource status the door can still report beats a
 *  status door that cannot answer. */
async function normalizeResource(resource: ResourceStatus, provisioning?: ProvisioningServiceDefinition): Promise<TimedResource> {
  const row = withOperationClock;
  const bare = (): TimedResource => ({
    ...resource,
    ...(resource.operationId === undefined ? {} : { operationId: resource.operationId }),
    ...(resource.detail === undefined ? {} : { detail: resource.detail }),
  });
  if (provisioning === undefined) {
    /* v8 ignore next 2 -- the only caller (hStatus) initialises
     * resources = [] and assigns entries only in the branch that
     * first resolves the provisioning seat, so a resource reaching
     * this function never sees provisioning === undefined; the
     * empty list never enters the loop (audit 2026-10-13,
     * call-site proof). */
    return bare();
  }
  try {
    const operation = provisioning.operationOf(resource.ref);
    if (operation === undefined) return bare();
    const verified = provisioning.verifyOperation === undefined
      ? operation
      : await provisioning.verifyOperation(operation);
    if (verified.state !== operation.state) {
      return row({
        ...resource,
        operationId: verified.operationId,
        state: verified.state,
        items: verified.items,
        ...(verified.items[0]?.detail === undefined && resource.detail === undefined ? {} : { detail: verified.items[0]?.detail ?? resource.detail }),
      }, operation);
    }
    return row({
      ...resource,
      operationId: operation.operationId,
      state: operation.state,
      items: operation.items,
      ...(resource.detail ?? operation.detail) === undefined ? {} : { detail: resource.detail ?? operation.detail },
    }, operation);
  } catch {
    return bare();
  }
}

async function normalizedResources(resources: readonly ResourceStatus[], provisioning?: ProvisioningServiceDefinition): Promise<TimedResource[]> {
  const rows: TimedResource[] = [];
  for (const resource of resources) {
    rows.push(await normalizeResource(resource, provisioning));
  }
  return rows;
}

function operationRows(resources: readonly TimedResource[]): Array<Record<string, unknown>> {
  return resources.flatMap((resource) => {
    const operationId = resource.operationId;
    const first = resource.items[0];
    const timed = resource;
    return operationId === undefined ? [] : [{
      operation_id: operationId,
      name: resource.ref.id,
      ref: resource.ref,
      ...(first?.path === undefined ? {} : { path: first.path }),
      state: resource.state,
      outcome: statusOutcome(resource.state),
      ...(timed.started_at === undefined ? {} : { started_at: timed.started_at }),
      ...(timed.finished_at === undefined ? {} : { finished_at: timed.finished_at }),
      items: safeStatusItems(resource.items),
      next_action: resource.state === "restart_required" || resource.state === "installed" ? "restart" : "status",
    }];
  });
}

function nextActionFor(endpointReachable: boolean, resources: readonly ResourceStatus[], managed: boolean): string {
  if (!endpointReachable) return managed ? "launch" : "endpoint_set";
  if (resources.some((resource) => resource.state === "restart_required" || resource.state === "installed")) return "restart";
  return "status";
}

interface ModelQuantOption {
  id: string;
  label: string;
  description?: string;
}

interface ModelVariantOption {
  id: string;
  label: string;
  description?: string;
  quants: ModelQuantOption[];
}

interface ModelOption {
  id: string;
  label: string;
  description?: string;
  genre?: string;
  variants: ModelVariantOption[];
}

interface VersionOption {
  id: string;
  label: string;
  version?: string;
  tag?: string;
  commit?: string;
}

function modelOptions(models: ModelsService): { options: ModelOption[]; detail?: string } {
  if (typeof models.allDecls !== "function") return { options: [], detail: "model catalog unavailable" };
  try {
    const options = models.allDecls()
      .filter((decl) => !decl.unoffered && (decl.engine === undefined || decl.engine === "" || decl.engine === "comfyui"))
      .map((decl) => ({
        id: decl.id,
        label: decl.label || decl.id,
        ...(decl.description === undefined ? {} : { description: decl.description }),
        ...(decl.genre === undefined ? {} : { genre: decl.genre }),
        variants: (decl.variants ?? []).filter((variant) => variant.hide_from_dropdown !== true && (variant.cells ?? []).some((cell) => cell.quant !== "" && cell.hide_from_dropdown !== true)).map((variant) => ({
          id: variant.id,
          label: variant.label || variant.id,
          ...(variant.description === undefined ? {} : { description: variant.description }),
          quants: variant.cells!
            .filter((cell) => cell.quant !== "" && cell.hide_from_dropdown !== true)
            .map((cell) => ({
              id: cell.quant,
              label: cell.label || cell.quant,
              ...(cell.description === undefined ? {} : { description: cell.description }),
            })),
        })),
      }));
    return { options };
  } catch (error: unknown) {
    return { options: [], detail: error instanceof Error ? error.message : String(error) };
  }
}

function versionOptions(doc: unknown): VersionOption[] {
  const values: unknown[] = Array.isArray(doc)
    ? doc
    : typeof doc === "object" && doc !== null
      ? (() => {
        const record = doc as Record<string, unknown>;
        if (Array.isArray(record["versions"])) return record["versions"] as unknown[];
        if (Array.isArray(record["tags"])) return record["tags"] as unknown[];
        if (Array.isArray(record["data"])) return record["data"] as unknown[];
        return Object.entries(record).map(([tag, version]) => ({ tag, version }));
      })()
      : [];
  const seen = new Set<string>();
  const options: VersionOption[] = [];
  for (const value of values) {
    if (typeof value === "string" || typeof value === "number") {
      const id = String(value);
      if (id === "" || seen.has(id)) continue;
      seen.add(id);
      options.push({ id, label: id });
      continue;
    }
    if (typeof value !== "object" || value === null) continue;
    const record = value as Record<string, unknown>;
    const version = typeof record["version"] === "string" ? record["version"] : undefined;
    const tag = typeof record["tag"] === "string" ? record["tag"] : undefined;
    const commit = typeof record["commit"] === "string" ? record["commit"] : undefined;
    const id = version ?? tag ?? commit ?? (typeof record["id"] === "string" ? record["id"] : undefined);
    if (id === undefined || id === "" || seen.has(id)) continue;
    seen.add(id);
    const label = version !== undefined && tag !== undefined && version !== tag
      ? version + " — " + tag
      : version ?? tag ?? commit ?? id;
    options.push({ id, label, ...(version === undefined ? {} : { version }), ...(tag === undefined ? {} : { tag }), ...(commit === undefined ? {} : { commit }) });
  }
  return options;
}

async function hStatus(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  const cfg = ctx.endpoint();
  const endpoint = await probeEndpoint(ctx);
  // THE ENGINE-UNIT CENSUS (D3-02 / R-2, 2026-11-05 — the F3-09 green
  // lie): launched beside the probe, not after it — the status face
  // answers inside the plane's 5s wall, and the census's own execs
  // carry their 1.5s fuses (manageProbe). Reachability is what the
  // HTTP door answers; the unit census is what systemd knows — a
  // monotonic self-kill loop (restart counter 270, exit 9/KILL) is
  // exactly the shape a reachable mid-boot window reports as "up".
  const unitCensus: Promise<EngineUnitCensus> = engineUnitCensus(ctx);
  const active = activeRuns(ctx.stateRoots);
  // THE FINDING-10 SPLIT (2026-10-13): the census is fail-closed by
  // law (unreadable ⇒ active — guardLifecycle refuses restarts on
  // it), but the STATUS view was asserting every unsettled sidecar
  // as a concurrent active run: 60+ `active_runs` against the flow
  // door's one-active-run-machine-wide contract. The engine's own
  // queue corroborates: ComfyUI executes serially, so a reachable
  // engine reporting an empty queue cannot be executing ANY claim —
  // those rows are historical (dead-process sidecars that never
  // settled). The guard keeps the raw census; only the view splits.
  const engineQueue = await engineQueueView(ctx);
  const engineIdle = engineQueue !== null && engineQueue.running === 0 && engineQueue.pending === 0;
  const activeView = engineIdle ? [] : active;
  const staleClaims = engineIdle
    ? active.map((name) => name + " (claimed live; engine queue empty — historical: the sidecar never settled; retire it with the settle_stale action)")
    : [];
  const routing = { mode: cfg["provision"] === "managed" ? "managed" : "byo" };
  let manager: Record<string, unknown> = {};
  let comfyuiVersions: VersionOption[] = [];
  let comfyuiVersionsDetail: string | undefined;
  if (endpoint.reachable) {
    const [versionResult, queueResult, versionsResult] = await Promise.allSettled([
      managerGet(base(ctx), "/manager/version", { ctx, timeoutMs: 1500 }),
      managerGet(base(ctx), "/manager/queue/status", { ctx, timeoutMs: 1500 }),
      managerGet(base(ctx), "/comfyui_manager/comfyui_versions", { ctx, timeoutMs: 1500 }),
    ]);
    if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
    const managerFailure = [versionResult, queueResult].find((result) => result.status === "rejected");
    if (managerFailure?.status === "rejected") {
      manager = { reachable: false, reason: managerFailure.reason.message.slice(0, 160) };
    } else {
      const version = versionResult as PromiseFulfilledResult<unknown>;
      const queue = queueResult as PromiseFulfilledResult<unknown>;
      manager = { reachable: true, version: version.value, queue: queue.value };
    }
    if (versionsResult.status === "fulfilled") {
      comfyuiVersions = versionOptions(versionsResult.value);
    } else {
      comfyuiVersionsDetail = versionsResult.reason.message;
    }
  } else {
    manager = { reachable: false, reason: "endpoint not reachable" };
  }
  let resources: ResourceStatus[] = [];
  let resourcesDetail: string | undefined;
  // THE STATUS POSTURE (2026-09-26): a missing provisioning seat is
  // reported IN WORDS and the rest of the status still answers. Before,
  // this line was `ctx.provisioning.reconcile(...)` behind a try/catch,
  // so an absent seat produced the TypeError text
  // "Cannot read properties of undefined (reading 'reconcile')" as a
  // status FIELD — a crash wearing a data costume, on the one door an
  // operator reads to decide what the estate is doing.
  const provisionSeat = provisioningOrAbsent(ctx);
  if (provisionSeat === undefined) {
    resourcesDetail = "the provisioning seat is not mounted on this lane (absent, not broken): no resource reconciliation — everything else in this status is live";
  } else {
    try {
      resources = await withManageTimeout(
        req,
        ctx,
        (signal) => provisionSeat.reconcile(undefined, signal),
        STATUS_RECONCILE_MS,
      );
    } catch (error: unknown) {
      if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
      resourcesDetail = error instanceof Error ? error.message : String(error);
    }
  }
  const normalized = await normalizedResources(resources, provisionSeat);
  const operations = operationRows(normalized);
  const resourceRows: TimedResource[] = normalized.map((resource) => ({
    ...resource,
    ...(resource.operationId === undefined ? {} : { operation_id: resource.operationId }),
  }));
  // THE CENSUS PARTIAL MARK (the anima burn, 2026-10-20: a 1.5s
  // status budget cannot sha256-census a healthy estate, and the
  // truncated list served as the whole "Declared resources" truth —
  // "1/1 failed" over files that sat byte-exact on disk). Any
  // 'unknown' ROW is the scan's own artifact — and so is any
  // 'unknown' ITEM (audit F1: a failed item over unchecked siblings
  // aggregates the row to 'failed', a real verdict that must stand,
  // but the partial mark must still fire or the sidebar titles a
  // partial scan as the whole truth). The mark derives from both
  // levels: row OR item unknown.
  const censusPartial = resourceRows.some((row) => row.state === "unknown")
    || resourceRows.some((row) => (row.items ?? []).some((item) => item.state === "unknown"));
  const census = await unitCensus;
  if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
  // THE STATE TRUTH (D3-02 / R-2): reachability alone stamped the
  // lie; the state consults the census — a reachable engine inside a
  // restart/oom loop reads `degraded`, never `up`. An unanswerable
  // census changes nothing (known:false is honest absence, the
  // provisioning-absence posture — no invented degradation).
  const degraded = endpoint.reachable && census.verdict === "degraded";
  const state = endpoint.reachable ? (degraded ? "degraded" : "up") : "down";
  const detail = degraded
    ? "server degraded (" + censusWords(census) + ")"
    : endpoint.reachable
      ? "server up"
      : census.verdict === "degraded"
        ? "server not reachable — the unit keeps dying (" + censusWords(census) + ")"
        : "server not reachable";
  const nextAction = nextActionFor(endpoint.reachable, normalized, routing.mode === "managed");
  const catalog = modelOptions(ctx.models);
  const data = {
    state,
    next_action: nextAction,
    endpoint,
    manager: {
      ...manager,
      security: managerSecurity(ctx.repoRoot),
      unit: ctx.comfyUnit,
      operations,
    },
    comfyui_versions: comfyuiVersions,
    ...(comfyuiVersionsDetail === undefined ? {} : { comfyui_versions_detail: comfyuiVersionsDetail }),
    model_options: catalog.options,
    ...(catalog.detail === undefined ? {} : { model_options_detail: catalog.detail }),
    active_runs: activeView,
    ...(engineQueue === null ? {} : { engine_queue: engineQueue }),
    ...(staleClaims.length > 0 ? { stale_claims: staleClaims } : {}),
    ...(active.length > 1 && !engineIdle
      ? { active_runs_note: active.length + " claims; the one-run law bounds machine-wide actives at 1 — the surplus is unsettled sidecars (historical); the engine queue corroborates only when empty" }
      : {}),
    engine_boot: engineBootRow(ctx, census),
    engine_unit: census,
    routing,
    auto_provision: ctx.autoProvision,
    resources: resourceRows,
    ...(censusPartial ? { census_partial: true } : {}),
    operations,
    ...(resourcesDetail === undefined ? {} : { resources_detail: resourcesDetail }),
  };
  return ok(req.action, detail, data);
}

// ── the logs door's truth stamp (D3-02 / R-2, 2026-11-05) ───────────
// THE BURN (FRICTION_3.md:14 / the cure map §1): the logs door
// surfaced systemd unit lines ONLY — kernel OOM kills, restart
// counters — and titled them "log lines", while the engine's
// application log (`user/comfyui_<port>.log`, the engine's own file
// inside the runtime tree) sat stale since 10-23 and nothing in the
// repo reads or writes it. The door's honest duty on every build:
// never present wrapper lines AS application output — name the
// source and the staleness. The engine unit WRITING the app log is
// the operator's bench half; this door names what it reads, never
// what it wishes were there.

/** Systemd's own harness lines: the unit-prefixed wrapper rows
 *  (`<unit>: Main process exited, ...`) and the manager's phrasing.
 *  Application output (the engine's own stdout) never carries these;
 *  the oom markers are counted separately (countOomLines — the census
 *  probe's one truth, two readers). */
function wrapperLineCount(lines: readonly string[], unit: string): number {
  const unitPrefix = unit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ":";
  const re = new RegExp("(?:^|\\s)(" + unitPrefix + "|systemd\\[\\d+\\]:|Main process exited|Failed with result|Scheduled restart job|Consumed )");
  return lines.filter((ln) => re.test(ln)).length;
}

/** The managed app-log path derives from the endpoint's own engine
 *  port (`--port <port> ... --user-directory user`, no --log-file —
 *  provision-instance-managed's boot line): the engine's own file
 *  inside the runtime tree. BYO keeps journal-only (the map's split:
 *  the derivation is managed-mode; a user-owned tree is never
 *  pathed). @returns the port string, or null when the endpoint
 *  config carries no port to derive from. */
function appLogPort(ctx: ManageCtx): string | null {
  const cfg = ctx.endpoint();
  if (cfg["provision"] !== "managed") return null;
  const url = typeof cfg["url"] === "string" ? (cfg["url"] as string) : "";
  const m = /:(\d+)(?:\/|$)/.exec(url);
  return m === null ? null : m[1]!;
}

function appLogPath(ctx: ManageCtx, port: string): string {
  return join(ctx.repoRoot, "data", "runtime", "comfyui", "user", "comfyui_" + port + ".log");
}

/** THE UNIT'S OWN WIRING (promgen handoff A2, 2026-11-17): the
 *  estate's engine unit is HAND-SEATED on real lanes and its
 *  StandardOutput names where the application log actually lands
 *  (the observed deployment: `append:/tmp/estate-comfyui-8188.log`)
 *  — a path the canonical derivation below never produced, which
 *  left a LIVE 41MB application log invisible to the door (the
 *  handoff's "no engine application log on disk"). The unit file
 *  is the deployment's own truth: discovery over assumption. Not
 *  cached — the door is operator-frequency, and a unit re-pointed
 *  by hand must be honored on the very next read. */
async function unitAppLogPath(ctx: ManageCtx): Promise<string | null> {
  try {
    const out = await execFileAsync("systemctl", ["--user", "cat", ctx.comfyUnit], {
      timeout: 5 * 1000,
      encoding: "utf8",
      env: censusEnv(),
    });
    const m = /^StandardOutput=(?:append:|file:)(\S+)/m.exec(out.stdout);
    return m === null ? null : m[1]!;
  } catch {
    /* no systemctl, no bus, no unit — the canonical derivation
     * owns the answer (and its absent verdict names both seats) */
    return null;
  }
}

/** THE FRESH BOUND: an app log within the hour, or written since the
 *  last known engine boot (the estate's restart receipt), may be the
 *  live application log. Anything older predates the current engine —
 *  the burn's stale-since-10-23 file — and is named STALE, never
 *  served as live output. */
const APP_LOG_FRESH_MS = 3_600_000;
/** Bounded read: the tail served from a fresh app log never walks
 *  past this window of the file. */
const APP_LOG_TAIL_BYTES = 65_536;

/** Last `max` non-empty lines of a file, read from a bounded window
 *  at the end — the app log can be megabytes; the door never reads
 *  it whole. */
function tailLines(path: string, max: number): string[] {
  const fd = openSync(path, "r");
  try {
    const size = fstatSync(fd).size;
    const len = Math.min(size, APP_LOG_TAIL_BYTES);
    const buf = Buffer.alloc(len);
    readSync(fd, buf, 0, len, size - len);
    const lines = buf.toString("utf8").split("\n");
    if (len < size) lines.shift(); // a partial first line (window cut)
    return lines.filter((ln) => ln !== "").slice(-max);
  } finally {
    closeSync(fd);
  }
}

/** The app-log liveness stamp: stat the resolved path, judge fresh
 *  against the boot receipt, and when fresh serve its tail. Absent,
 *  stale, and underivable are HONEST WORDS — never invented lines.
 *  @param path the RESOLVED application-log path (the unit's own
 *    StandardOutput directive first — the deployment's truth — then
 *    the canonical derivation; null when neither seat produced one). */
function appLogRow(ctx: ManageCtx, path: string | null, tail: number, census?: EngineUnitCensus): Record<string, unknown> {
  if (path === null) {
    return {
      known: false,
      verdict: "unknown",
      note: "no app log known — neither the unit's StandardOutput directive nor " +
        (ctx.endpoint()["provision"] === "managed"
          ? "the endpoint config's port-derived runtime path named one"
          : "a byo endpoint's user-owned engine tree named one (the estate paths only its managed deployment)"),
    };
  }
  let mtimeMs: number;
  try {
    mtimeMs = statSync(path).mtimeMs;
  } catch {
    return {
      known: false,
      verdict: "absent",
      path,
      note: "no engine application log at " + path + " — neither the unit's StandardOutput directive nor the canonical runtime path produced a file; the journal tail is systemd's harness capture (restarts/exits/oom), never application output",
    };
  }
  const ageSeconds = Math.max(0, Math.round((Date.now() - mtimeMs) / 1000));
  const boot = engineBootRow(ctx, census);
  const bootMs = boot.known === true && typeof boot.boot_at === "string" ? Date.parse(boot.boot_at) : NaN;
  const fresh = ageSeconds * 1000 <= APP_LOG_FRESH_MS || (Number.isFinite(bootMs) && mtimeMs >= bootMs);
  if (!fresh) {
    return {
      known: true,
      verdict: "stale",
      path,
      last_write: new Date(mtimeMs).toISOString(),
      age_seconds: ageSeconds,
      note: "STALE — the engine's application log predates the current engine (last write " +
        new Date(mtimeMs).toISOString() + ", " + ageSeconds + "s ago); no live application output is reachable through this door",
    };
  }
  return {
    known: true,
    verdict: "fresh",
    path,
    last_write: new Date(mtimeMs).toISOString(),
    age_seconds: ageSeconds,
    lines: tailLines(path, tail),
  };
}

/** The detail line: the whole stamp in one honest sentence — count,
 *  source (journal unit + why), wrapper/oom census of what the tail
 *  actually carries, and the application-log verdict. */
function logsDetail(
  lineCount: number,
  unit: string,
  wrapper: number,
  oom: number,
  appLog: Record<string, unknown>,
): string {
  const censusText = wrapper + " systemd wrapper line(s)" + (oom > 0 ? ", " + oom + " oom-kill line(s)" : "");
  let appLogWords: string;
  if (appLog.verdict === "fresh") {
    appLogWords = "fresh — last write " + String(appLog.last_write) + " (" + String(appLog.age_seconds) + "s ago); its tail is attached below";
  } else if (appLog.verdict === "stale") {
    appLogWords = "STALE — last write " + String(appLog.last_write) + " (" + String(appLog.age_seconds) + "s ago); no live application output is reachable through this door";
  } else {
    appLogWords = String(appLog.note);
  }
  return lineCount + " journal line(s) — source: systemd unit " + unit +
    " (the unit's stdout capture: " + censusText + "; NOT the engine's application log)" +
    " — engine application log: " + appLogWords;
}

async function hLogs(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  throwIfAborted(ctx.signal);
  const tail = Math.max(1, Math.min(Math.trunc(req.tail), 2000));
  let stdout: string;
  try {
    // THE USER BUS'S SEAT (S1, 2026-11-27): the journal read rides the
    // same env the census does — a scrubbed lane found no user journal.
    const out = await execFileAsync("journalctl", ["--user", "-u", ctx.comfyUnit, "-n", String(tail), "--no-pager", "-o", "cat"], {
      timeout: 15 * 1000,
      encoding: "utf8",
      signal: ctx.signal,
      env: censusEnv(),
    });
    stdout = out.stdout;
  } catch (error: unknown) {
    if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
    throw unavailable(
      "logs need the estate deployment's journal (unit " + ctx.comfyUnit + "): " +
        (error as Error).message.slice(0, 120),
    );
  }
  throwIfAborted(ctx.signal);
  const lines = stdout.split("\n").filter((ln) => ln !== "");
  const wrapper = wrapperLineCount(lines, ctx.comfyUnit);
  const oom = countOomLines(lines);
  // THE DISCOVERY CHAIN (A2): the unit's own StandardOutput first
  // (the hand-seated deployment's truth), the canonical derivation
  // second (the estate-provisioned shape) — MANAGED only: a byo
  // endpoint's engine tree is user-owned and the estate's unit does
  // not own it (the logs-truth law, unchanged).
  const port = appLogPort(ctx);
  const unitPath = port !== null ? await unitAppLogPath(ctx) : null;
  const appLogPathRow = unitPath ?? (port !== null ? appLogPath(ctx, port) : null);
  // the fresh bound judges against the unit's own start when systemd
  // answers (S1) — only a resolved path pays the census exec
  const appLogCensus = appLogPathRow === null ? Promise.resolve(undefined) : engineUnitCensus(ctx);
  const appLog = appLogRow(ctx, appLogPathRow, tail, await appLogCensus);
  const data = {
    source: {
      kind: "journal",
      unit: ctx.comfyUnit,
      why: "systemd's capture of the unit's stdout — restarts, exits, oom kills live here; the engine's application log answers under app_log, never inside these lines",
    },
    app_log: appLog,
    lines,
  };
  return ok(req.action, logsDetail(lines.length, ctx.comfyUnit, wrapper, oom, appLog), data);
}

async function hSearch(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  // THE EMPTY-QUERY LAW (friction-report #11, 2026-10-28): a bare
  // search_models call used to 422 on the missing query — the agent
  // exploring the catalog hit a refusal instead of the roster. An
  // omitted or empty query lists the whole cache (capped); a carried
  // query filters it. The filter syntax rides the unfiltered detail
  // so the agent learns it from the answer itself.
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  let doc: unknown;
  try {
    doc = await managerGet(base(ctx), "/externalmodel/getlist?mode=cache", { ctx, timeoutMs: railMs(req) });
  } catch (e) {
    throw mapRail(e, req.action);
  }
  const models = (doc as { models?: unknown[] })["models"] ?? [];
  const raw = typeof req.query === "string" ? req.query : "";
  const q = raw.toLowerCase();
  const hits = (models as Array<Record<string, unknown>>).filter((m) => {
    if (q === "") return true;
    const hay = [m["name"], m["type"], m["base"], m["filename"]].map((v) => String(v ?? "").toLowerCase()).join(" ");
    return hay.includes(q);
  }).slice(0, 50);
  const detail = q === ""
    ? hits.length + " model(s) in the Manager external catalog (no filter — pass query to narrow: it case-folds over name/type/base/filename)"
    : hits.length + " hit(s) from Manager external catalog for '" + req.query + "'";
  return ok(req.action, detail, hits);
}

async function withManageTimeout<T>(
  req: Req,
  ctx: ManageCtx,
  work: (signal: AbortSignal) => Promise<T>,
  boundMs: number = railMs(req),
): Promise<T> {
  throwIfAborted(ctx.signal);
  // The fuse is dsh-timeout's deadline (the caller signal and the
  // timer fuse into one signal; TimeoutReason carries the win); the
  // 504 voice and its state payload are ours.
  const dl = deadlineOf(ctx.signal, boundMs, "MANAGE_OP");
  const boundAt = Date.now() + boundMs;
  const timedOut = (): boolean => timeoutOf(dl.signal, "MANAGE_OP") !== undefined;
  try {
    const value = await work(dl.signal);
    // THE RESOLVED-BEFORE-BOUND LAW (audit 2026-10-22): once work
    // RESOLVED, its value is real — reporting 504 for a result the
    // caller could have used (the old Date.now arm fired on work that
    // landed one tick past boundAt) serves nobody. An unresolved work
    // still dies at the deadline below (the abort arm).
    if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
    return value;
  } catch (error: unknown) {
    if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
    if (timedOut() || dl.signal.aborted) {
      throw new Refused(504, "manage operation timed out", {
        state: "timeout",
        next_action: "status",
      });
    }
    throw error;
  } finally {
    dl[Symbol.dispose]();
  }
}

function externalModelPath(req: Req): { readonly relativePath: string; readonly filename: string } {
  const rawFolder = req.relative_path.startsWith("models/")
    ? req.relative_path.slice("models/".length)
    : req.relative_path === "" ? "checkpoints" : req.relative_path;
  const folder = rawFolder === "models" ? "" : rawFolder;
  if (folder.includes("..") || folder.startsWith("/")) {
    throw badRequest("relative_path must stay under the models root: " + req.relative_path);
  }
  // THE LORAS LAW, AMENDED 2026-11-09 (the LORA-FROM-URL burn,
  // ROADMAP line 7892): the rule is amended, not deleted — no
  // SILENT remote fetch; a stated URL now rides its OWN verb,
  // lora_fetch (the provisioning service's full progress face,
  // family subfolder, operator_confirmed gate). THIS door keeps
  // its refusal: the generic model fetch never writes the loras
  // dir — that is the lora verb's ground, and a checkpoint URL
  // has no business masquerading as a LoRA.
  if (folder === "loras" || folder.startsWith("loras/")) {
    throw badRequest("download_model refuses the loras dir — a LoRA URL rides the lora_fetch verb (operator order 2026-11-09: the provisioning service lands it under the family's loras subfolder); this generic model door never writes loras");
  }
  // THE C5 FILENAME LAW (audit T-E3, 2026-10-22): the derived name
  // rides the SSOT the cell artifacts ride — a URL's query and
  // fragment are never the file's name ("...safetensors?download=1"
  // landed bytes under a name the engine never listed), a trailing
  // slash names a directory (the empty name refuses by the bare-name
  // fence below), and %XX escapes decode to the true name.
  const filename = req.filename !== "" ? req.filename : artifactFileName(req.url);
  // The bare-name fence rides the SSOT (the dry-sweep's N5):
  // segmentConfined owns the bytes of a legal segment — inner dots
  // are legal ("model..ckpt" stays under the root; the traversal
  // fence is the slash arm, since the SSOT judges one segment) and
  // the NUL arm is its behavioral wall. The old hand-roll refused
  // every inner ".." and had drifted from the grammar every other
  // door rides.
  if (filename.includes("/") || !segmentConfined(filename)) {
    throw badRequest("filename must be a bare name under the models root");
  }
  return { relativePath: folder, filename };
}

function safeProvisionItems(result: ProvisionResult, plan?: ProvisionPlan): Array<Record<string, unknown>> {
  const plans = new Map((plan?.items ?? []).map((item) => [item.key, item]));
  return result.items.map((item) => {
    const declaration = plans.get(item.key);
    const name = declaration === undefined
      ? undefined
      : declaration.kind === "model" ? declaration.name : declaration.id;
    return {
      key: item.key,
      kind: item.kind,
      state: item.state,
      outcome: item.outcome,
      ...(name === undefined ? {} : { name }),
      ...(item.path === undefined ? {} : { path: item.path }),
      ...(item.sha256 === undefined ? {} : { sha256: item.sha256 }),
      ...(item.integrity === undefined ? {} : { integrity: item.integrity }),
      ...(item.errorCode === undefined ? {} : { errorCode: item.errorCode }),
      ...(item.detail === undefined ? {} : { detail: item.detail }),
    };
  });
}

function operationRow(name: string, result: ProvisionResult, ref: ResourceRef, plan?: ProvisionPlan): Record<string, unknown> {
  const first = result.items[0];
  return {
    operation_id: result.operationId,
    name,
    ref,
    ...(first?.path === undefined ? {} : { path: first.path }),
    state: result.state,
    outcome: result.outcome,
    items: safeProvisionItems(result, plan),
    restart_required: result.restartRequired,
    next_action: result.restartRequired || result.state === "restart_required" ? "restart" : "status",
  };
}

function provisionEnvelope(
  action: string,
  result: ProvisionResult,
  extra: Record<string, unknown> = {},
  operations: Array<Record<string, unknown>> = [],
): [number, ManageEnvelope] {
  const success = result.state === "active" || result.state === "restart_required";
  const code = success ? 200 : result.state === "blocked" || result.state === "cancelled" ? 409 : 500;
  const detail = result.detail ?? `${result.state} (${result.items.length} item(s))`;
  const errors = result.items
    .filter((item) => item.errorCode !== undefined)
    .map((item) => ({ file: item.key, error: item.detail ?? (item.errorCode as string) }));
  const rows = operations.length === 0
    ? [operationRow(result.ref.id, result, result.ref)]
    : operations;
  const nextAction = result.restartRequired || result.state === "restart_required"
    ? "restart"
    : result.state === "partial" || result.state === "failed" || result.state === "cancelled"
      ? action
      : "status";
  const items = operations.length === 0
    ? safeProvisionItems(result)
    : operations.flatMap((row) => row["items"] as Array<Record<string, unknown>>);
  const data = {
    ...extra,
    operation_id: result.operationId,
    state: result.state,
    items,
    operations: rows,
    restart_required: result.restartRequired,
    partial: result.state === "partial",
    next_action: nextAction,
    ...(errors.length === 0 ? {} : { errors }),
  };
  return [
    code,
    {
      action,
      ok: success,
      detail,
      status: code,
      state: result.state,
      next_action: nextAction,
      operation_id: result.operationId,
      operations: rows,
      items,
      partial: result.state === "partial",
      restart_required: result.restartRequired,
      ...(Array.isArray(extra["requested"]) ? { requested: extra["requested"] as string[] } : {}),
      ...(Array.isArray(extra["succeeded"]) ? { succeeded: extra["succeeded"] as string[] } : {}),
      ...(Array.isArray(extra["missed"]) ? { missed: extra["missed"] as string[] } : {}),
      ...(Array.isArray(extra["misses"]) ? { misses: extra["misses"] as string[] } : {}),
      data,
    },
  ];
}

function failedProvisionResult(ref: ResourceRef, plan: ProvisionPlan, detail: string, index: number): ProvisionResult {
  return {
    operationId: "failed-" + ref.kind + "-" + String(index),
    ref,
    state: "failed",
    outcome: "failed",
    operationState: "failed",
    items: plan.items.map((item) => ({
      key: item.key,
      kind: item.kind,
      state: "failed",
      outcome: "failed",
      errorCode: "manage/provision-failed",
      detail,
    })),
    restartRequired: false,
    detail,
  };
}

function mergeProvisionResults(results: readonly ProvisionResult[]): {
  readonly state: ProvisionResult["state"];
  readonly operationId: string;
  readonly items: ProvisionResult["items"];
  readonly restartRequired: boolean;
  readonly detail?: string;
} {
  const items = results.flatMap((result) => result.items);
  const hasSuccess = results.some((result) => result.state === "active" || result.state === "restart_required");
  const hasFailure = results.some((result) => result.state !== "active" && result.state !== "restart_required");
  const state: ProvisionResult["state"] = hasFailure
    ? hasSuccess
      ? "partial"
      : results.every((result) => result.state === "blocked")
        ? "blocked"
        : results.some((result) => result.state === "cancelled")
          ? "cancelled"
          : "failed"
    : results.some((result) => result.state === "restart_required")
      ? "restart_required"
      : "active";
  return {
    state,
    operationId: results.length === 1
      ? results[0]!.operationId
      : "aggregate:" + results.map((result) => result.operationId).join("+"),
    items,
    restartRequired: results.some((result) => result.restartRequired),
    ...(state === "partial" ? { detail: "partial provisioning result" } : {}),
  };
}

async function hInstallExtension(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  if (req.nodes.length === 0) throw badRequest("install_extension requires: nodes");
  estateOnly(req, ctx.endpoint());
  // THE GATE RUNS FIRST, NOT PER NODE (2026-09-26): the per-node catch
  // below turns any plan/ensure throw into a "missed" row, so a
  // seatless lane answered "extension is not declared" — blaming the
  // DECLARATION for a missing provisioner. Ask once, up front, so the
  // refusal is the true one and no node is attempted at all.
  const provisioner = provisioningOf(ctx);
  return await withManageTimeout(req, ctx, async (signal) => {
    const results: Array<{ readonly node: string; readonly ref: ResourceRef; readonly plan: ProvisionPlan; readonly result: ProvisionResult }> = [];
    const misses: string[] = [];
    const missed: string[] = [];
    for (const [index, node] of req.nodes.entries()) {
      throwIfAborted(ctx.signal);
      throwIfAborted(signal);
      const ref: ResourceRef = { kind: "extension", id: node };
      let plan: ProvisionPlan | undefined;
      try {
        plan = await awaitWithAbort(provisioner.plan(ref), signal);
        throwIfAborted(signal);
        const result = await provisioner.ensure(ref, undefined, signal);
        results.push({ node, ref, plan, result });
        if (result.state !== "active" && result.state !== "restart_required") {
          missed.push(node);
          misses.push(node + ": " + (result.detail ?? result.state));
        }
      } catch (error: unknown) {
        if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
        if (signal.aborted) throw abortReason(signal);
        const detail = error instanceof Error ? error.message : String(error);
        if (plan !== undefined) results.push({ node, ref, plan, result: failedProvisionResult(ref, plan, detail, index) });
        missed.push(node);
        misses.push(node + ": " + detail);
      }
    }
    const requested = [...req.nodes];
    const succeeded = results
      .filter(({ result }) => result.state === "active" || result.state === "restart_required")
      .map(({ node }) => node);
    const operations = results.map(({ node, ref, plan, result }) => operationRow(node, result, ref, plan));
    if (results.length === 0) {
      // THE TRUE-MISS LAW (qa8 F6/GAPS-11 cure, 2026-11-01): the misses
      // ARE the diagnosis — plan() threw for every node, and each miss
      // already carries plan()'s own per-node voice. The old text stamped
      // "no declared repo maps these ids" over ALL of them — a FALSE law
      // the night the Impact packs missed: both ARE declared rows
      // (extension-manifest.json:245/:265, pinned refs, required:true),
      // and a plan-side throw that is not a declaration miss (an
      // unloadable manifest, a seat miswire) is not an undeclared id.
      // Voice each miss; name the undeclared law only for the misses that
      // speak it (the declaration port's own "is not declared" voice —
      // packages/web/melite-estate/src/provisioning.ts). The operator door
      // (qa8 F6/GAPS-11) still closes every genuinely undeclared id:
      // retrying install_extension replays the dead door, so the URL door
      // (operator-approved git URL + operator_confirmed) rides every 404.
      const undeclared = misses.filter((m) => m.includes("is not declared"));
      const other = misses.filter((m) => !m.includes("is not declared"));
      const cause = [
        ...(undeclared.length > 0 ? ["extension is not declared: " + undeclared.join(", ")] : []),
        ...(other.length > 0 ? ["no plan resolved: " + other.join(", ")] : []),
      ].join("; ");
      throw new Refused(404, cause + " — install with install_extension_url + the operator-approved git URL (operator_confirmed=true)", {
        state: "failed",
        requested,
        succeeded,
        missed,
        misses,
        partial: false,
        items: [],
        operations: [],
        next_action: "install_extension",
      });
    }
    const merged = mergeProvisionResults(results.map(({ result }) => result));
    const state: ProvisionResult["state"] = missed.length > 0 && succeeded.length > 0
      ? "partial"
      : merged.state;
    const result: ProvisionResult = {
      operationId: merged.operationId,
      ref: { kind: "extension", id: req.nodes.join(",") },
      state,
      outcome: state,
      operationState: state === "partial"
        ? "installed"
        : state === "cancelled"
          ? "failed"
          : state,
      items: merged.items,
      restartRequired: merged.restartRequired,
      ...(state === "partial" ? { detail: `partial (${succeeded.length}/${requested.length} extension(s) succeeded)` } : {}),
    };
    return provisionEnvelope(req.action, result, {
      requested,
      succeeded,
      missed,
      misses,
      queued: merged.items.filter((item) => item.state === "restart_required" || item.state === "active").map((item) => item.key),
      partial: state === "partial",
    }, operations);
  });
}

/** THE CONFIRM GATE (audit I-S6, 2026-10-22): the external
 *  acquisition doors pass the caller's operator_confirmed through —
 *  the door never asserts it. A request without the flag refuses
 *  409 before any fetch: the service's own gate would also block,
 *  but the refusal must name the wire field, not the service's
 *  internal voice. Returns the refusal envelope, or null to
 *  proceed.
 *
 *  NO next_action (vocab audit 2026-11-01, rank 1 HIGH):
 *  operator_confirmed is a boolean REQUEST PARAM, not a manage
 *  action — emitting it as next_action rendered an operator-
 *  pressable Button whose press could only 422 (the F20 shape:
 *  the refusal names X the enum refuses). The detail below
 *  teaches the wire field; there is no door to follow, so the
 *  envelope carries none. */
function operatorConfirmGate(req: Req, door: string): [number, ManageEnvelope] | null {
  if (req.operator_confirmed === true) return null;
  return [
    409,
    {
      action: door,
      ok: false,
      state: "conflict",
      detail:
        door + ": external acquisitions land bytes from a caller-named URL — pass operator_confirmed=true " +
        "(the human's approval) to proceed. The flag is recorded with the operation.",
    },
  ];
}

async function hInstallExtensionUrl(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "url");
  estateOnly(req, ctx.endpoint());
  // THE SEAT ASKS FIRST (the hProvisionModel order law): a seatless
  // lane names its own 503 before any human flag is demanded
  const provisioner = provisioningOf(ctx);
  // THE DECLARED-PIN DOOR (the operator's auto-provision law,
  // 2026-11-01): packs the shipped manifest declares ride
  // BYTE-VERIFIED pins — installing one through the URL door is the
  // provisioning path itself, not an external acquisition, and
  // needs NO operator gesture. The URL must equal the row's; a
  // stated ref must equal the pinned ref; an omitted ref installs
  // THE PIN, never a floating HEAD. The manifest row IS the
  // approval recorded with the operation. An unpinned URL keeps
  // the human's gate (the confirm refusal below).
  const declared = loadShippedExtensionManifest().find((row) => row.url === req.url);
  if (declared !== undefined && (req.ref === "" || req.ref === declared.ref)) {
    const result = await withManageTimeout(req, ctx, (signal) =>
      provisioner.acquireExternal(
        { kind: "extension", url: declared.url, ...(declared.ref === "" ? {} : { ref: declared.ref }) },
        { operatorConfirmed: true },
        signal,
      ));
    return provisionEnvelope(req.action, result);
  }
  const confirmed = operatorConfirmGate(req, "install_extension_url");
  if (confirmed !== null) return confirmed;
  const result = await withManageTimeout(req, ctx, (signal) =>
    provisioner.acquireExternal(
      { kind: "extension", url: req.url, ...(req.ref === "" ? {} : { ref: req.ref }) },
      { operatorConfirmed: req.operator_confirmed },
      signal,
    ));
  return provisionEnvelope(req.action, result);
}

async function hDownloadModel(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "url");
  estateOnly(req, ctx.endpoint());
  const path = externalModelPath(req);
  // THE SEAT ASKS FIRST (the hProvisionModel order law), then the
  // gate below the shape guards: a request refused on its own merits
  // never needs the human's flag
  const provisioner = provisioningOf(ctx);
  const confirmed = operatorConfirmGate(req, "download_model");
  if (confirmed !== null) return confirmed;
  const result = await withManageTimeout(req, ctx, (signal) =>
    provisioner.acquireExternal(
      {
        kind: "model",
        url: req.url,
        relativePath: path.relativePath,
        filename: path.filename,
      },
      { operatorConfirmed: req.operator_confirmed },
      signal,
    ));
  // THE UNCONDITIONAL DROP (audit 2026-10-22): a landed fetch under a
  // living process must not leave the boot-time /object_info doc
  // serving. The old restartRequired guard was dead — the service
  // answers models "active" on every path (only extension installs
  // arm restart_required), so model landings never dropped and the
  // census stayed boot-stale until a reboot.
  invalidateLiveObjectInfo(ctx);
  ctx.rearmWeights?.();
  return provisionEnvelope(req.action, result);
}

/** `lora_fetch` — THE LORA-FROM-URL DOOR (the operator's 2026-11-09
 *  order: "Can you add this lora to krea 2" + a HuggingFace URL).
 *  The amended law lives in the ACTIONS row above; this handler is
 *  its mechanics, hDownloadModel's own template with three lora
 *  facts folded in: the family subfolder (one family per call —
 *  the combo name is '<family>/<file>'), the row grammar's
 *  extension judge (a non-LoRA name refuses at the door, never
 *  after the money), and the RESTART CHAIN — the operator's design
 *  ("lora_fetch url → auto restart → the mod appears in the
 *  family's mods") chains the SAME guarded restart door hRestart
 *  is; a chain that cannot fire (runs live, engine down) folds to
 *  ok:true + restart_required:true + next_action:'restart' — the
 *  LANDING is this verb's job, never a restart's refusal wearing
 *  the fetch's face. */
async function hLoraFetch(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "url");
  estateOnly(req, ctx.endpoint());
  // ONE family — the subfolder the file lands under; the combo
  // name is '<family>/<filename>' and the mods plane scopes the
  // offer by it
  if (req.families.length !== 1) {
    throw badRequest(
      "lora_fetch requires exactly one family (the loras subfolder the engine serves the file under) — families: [\"<family-id>\"]",
    );
  }
  const family = req.families[0] as string;
  if (family.includes("/") || !segmentConfined(family)) {
    throw badRequest("family must be one safe path segment under the loras root: " + family);
  }
  // THE C5 FILENAME LAW (the download_model door's own SSOT): the
  // URL's query/fragment never names the file
  const filename = req.filename !== "" ? req.filename : artifactFileName(req.url);
  if (filename.includes("/") || !segmentConfined(filename)) {
    throw badRequest("filename must be a bare name under the loras root");
  }
  // THE ROW GRAMMAR OWNS WHAT A LORA FILE IS (one spelling with
  // the user rows: the same extension judge the picker's rows
  // serve — probe rides validateUserLoraRow and reads only its
  // problem)
  const probe = validateUserLoraRow({ id: "probe", filename: family + "/" + filename, families: [family] }, 0);
  if (probe.problem !== undefined) throw badRequest("lora_fetch: " + probe.problem);
  // THE SEAT ASKS FIRST (the hProvisionModel order law), then the
  // gate below the shape guards: a request refused on its own
  // merits never needs the human's flag
  const provisioner = provisioningOf(ctx);
  const confirmed = operatorConfirmGate(req, "lora_fetch");
  if (confirmed !== null) return confirmed;
  const result = await withManageTimeout(req, ctx, (signal) =>
    provisioner.acquireExternal(
      {
        kind: "model",
        url: req.url,
        relativePath: "loras/" + family,
        filename,
        ...(req.sha256 === "" ? {} : { sha256: req.sha256 }),
      },
      { operatorConfirmed: req.operator_confirmed },
      signal,
    ));
  // THE UNCONDITIONAL DROP (the download_model law this verb
  // rides): the boot-time /object_info memo must not outlive a
  // landed file — the next lora_list (and the next form-spec
  // serve) re-asks, and the engine's mtime-based folder scan
  // serves the new name. ZERO restarts estate-side; the engine
  // reboot below is a separate, voiced concern.
  invalidateLiveObjectInfo(ctx);
  ctx.rearmWeights?.();
  const comboName = family + "/" + filename;
  // THE COMBO ASK, PRE-RESTART: a modern core re-scans the loras
  // folder per read, so the name may already serve; an unreachable
  // engine proves nothing (the null-doc contract) and refuses
  // nothing — the deadline refusal is folded by the same honesty.
  let inComboNow = false;
  try {
    inComboNow = loraNamesFromObjectInfo(await objectInfoDoc(ctx, railMs(req))).includes(comboName);
  // the engine's deadline refusal is advisory here — a folded false reads as "not yet in the combo read", and the landed lora plus the restart voice below are untouched
  } catch {
    inComboNow = false;
  }
  // THE RESTART CHAIN (the operator's design: the Manager reloads
  // ComfyUI). The chain rides the guarded restart door; ANY fold —
  // the guard's 409 (runs live), a rail error, a dead engine —
  // leaves the fetch ok and voices the owed restart.
  let restartVoice: { restart_required: boolean; next_action: string; note: string };
  try {
    await hRestart({ ...req, action: "restart" }, ctx);
    restartVoice = {
      restart_required: false,
      next_action: "status",
      note: "engine restart issued (the Manager reloads ComfyUI)",
    };
  } catch (e) {
    const why = e instanceof Refused ? e.message : e instanceof Error ? e.message : String(e);
    restartVoice = {
      restart_required: true,
      next_action: "restart",
      note: "the lora LANDED; the engine restart is owed and did not fire: " + why,
    };
  }
  // LAND = SEATED (the pixel-anim cure): the fetch writes the row
  // itself — the picker serves it on the next compose regardless of
  // the restart chain's outcome below
  const seat = seatUserLoraRow({
    id: comboName,
    filename: comboName,
    families: [family],
    source_url: req.url,
    label: filename.replace(/\.[^.]+$/, ""),
  });
  const rearm = rearmLoraFlavors();
  const detail = comboName + " landed for " + family + " — " + restartVoice.note +
    (inComboNow ? " (already in the engine's combo)" : " (not yet in the engine's combo read)") +
    (seat.ok ? "; picker row seated — composes now" : "; ROW REFUSED: " + seat.reason);
  const first = result.items[0];
  const data = {
    family,
    filename: comboName,
    url: req.url,
    operation_id: result.operationId,
    state: result.state,
    ...(first?.path !== undefined ? { path: first.path } : {}),
    in_combo_now: inComboNow,
    restart_required: restartVoice.restart_required,
    next_action: restartVoice.next_action,
    row_seated: seat.ok,
    ...(seat.ok ? {} : { row_refusal: seat.reason }),
    rows_path: userLorasPath(),
    flavors: rearm,
    // THE SEATED ROW (was a paste suggestion — LAND = SEATED): the
    // row the picker's id-pick composes, written by this verb
    row: {
      id: comboName,
      filename: comboName,
      families: [family],
      source_url: req.url,
      label: filename.replace(/\.[^.]+$/, ""),
    },
  };
  return [
    200,
    {
      action: req.action,
      ok: true,
      detail,
      status: 200,
      state: result.state,
      next_action: restartVoice.next_action,
      operation_id: result.operationId,
      restart_required: restartVoice.restart_required,
      data,
    },
  ];
}

function familyModelDeclared(ctx: ManageCtx, id: string): boolean {
  return ctx.models.allDecls().some((decl) =>
    decl.id === id || decl.variants.some((variant) =>
      variant.route === id || variant.cells.some((cell) => cell.route === id),
    ),
  )
}

async function hProvisionModel(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "model");
  estateOnly(req, ctx.endpoint());
  // THE GATE IS ABOVE THE FAMILY/CARD FALLBACK (2026-09-26): both plan
  // attempts sit inside catches that end in notFound(...), so a
  // seatless lane used to answer "404 model not found" for a model that
  // was perfectly well declared — the missing provisioner wearing the
  // wrong refusal. Ask once, first; then the family→card fallback keeps
  // its meaning.
  const provisioner = provisioningOf(ctx);
  return await withManageTimeout(req, ctx, async (signal) => {
    const family: ResourceRef = {
      kind: "model",
      owner: "family",
      id: req.model,
      ...(req.variant === "" ? {} : { variant: req.variant }),
      ...(req.quant === "" ? {} : { quant: req.quant }),
    };
    let ref = family;
    let plan: ProvisionPlan | undefined;
    try {
       plan = await awaitWithAbort(provisioner.plan(family), signal);
     } catch (error: unknown) {
       if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
       if (signal.aborted) throw abortReason(signal);
       if (familyModelDeclared(ctx, req.model)) {
         throw notFound(error instanceof Error ? error.message : String(error));
       }
       ref = {
        kind: "model",
        owner: "card",
        id: req.model,
        ...(req.variant === "" ? {} : { variant: req.variant }),
        ...(req.quant === "" ? {} : { quant: req.quant }),
      };
      try {
         plan = await awaitWithAbort(provisioner.plan(ref), signal);
       } catch (error: unknown) {
        if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
        if (signal.aborted) throw abortReason(signal);
        throw notFound(error instanceof Error ? error.message : String(error));
      }
    }
    throwIfAborted(signal);
    const result = await provisioner.ensure(ref, undefined, signal);
    // THE WEIGHTS LANDED UNDER A LIVING PROCESS (cold-drive run 6,
    // 2026-10-11): a provision that flags restart_required changes the
    // engine's model folders while this process still serves the
    // boot-time /object_info doc — the next compose read an empty combo
    // ("unet_name allows 0 values"). The engine's own folder scan is
    // mtime-live, so dropping the cached doc makes the landing visible
    // without a reboot (same door law as loraInstalled below).
    // THE UNCONDITIONAL DROP (audit 2026-10-22): restartRequired was a
    // dead guard — model items never arm it (service answers "active";
    // only extensions yield restart_required), so the drop must not
    // wait on a flag that never fires.
    invalidateLiveObjectInfo(ctx);
    ctx.rearmWeights?.();
    return provisionEnvelope(req.action, result, {
      model: req.model,
      files: result.items.filter((item) => item.state === "active").map((item) => item.key),
      present: result.items.filter((item) => item.state === "active").map((item) => item.key),
    }, [operationRow(req.model, result, ref, plan)]);
  });
}

/** THE RUNTIME PROVISION VERB (E2-2 Piece B, operator 2026-10-20):
 *  the door the run-rescue runtime banner's Provision button fires.
 *  The client sends the runtime NAME only — the family scan is
 *  server-side (ctx.models.allDecls() carries the DECL runtime rows;
 *  the client never knows families). The decision is the SAME pure
 *  core the press-time gate reads (runtimeProvision.ts), so gate and
 *  verb can never disagree; the only materialize arm is a SYMLINK
 *  from the engine tree's data/runtime/<name> to the repo's healthy
 *  seed — never a copy (the stuck-download law: zero moving bytes,
 *  the seed stays the source of truth), never a fresh provision (the
 *  chain files are placed by hand). Instant: no poll, no restart —
 *  the engine's own walk-up re-reads the tree every run. */
async function hProvisionRuntime(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "runtime");
  estateOnly(req, ctx.endpoint());
  const decls = ctx.models.allDecls();
  const rt = decls.map((d) => d.runtime).find((r) => r !== undefined && r.name === req.runtime);
  if (rt === undefined) {
    const declared = [...new Set(decls.map((d) => d.runtime?.name).filter((n): n is string => n !== undefined))];
    throw badRequest(
      "unknown runtime '" + req.runtime + "' — no family DECL declares a runtime by this name (declared runtimes: " +
        (declared.length === 0 ? "none" : declared.join(", ")) + ")",
    );
  }
  const root = engineRootOf();
  const decision = resolveRuntimeProvision(rt, {
    engineRoot: root,
    walkStart: root === null ? "" : engineOutputDir(root),
    env: runtimeEnvView(rt.env),
    repoSeedHome: join(ctx.repoRoot, "data", "runtime", rt.name),
    fs: nodeRuntimeFs,
  });
  if (decision.kind === "refused") {
    throw new Refused(
      decision.reason === "no-engine-root" || decision.reason === "env-invalid" ? 422 : 409,
      decision.detail,
      { kind: decision.reason, runtime: rt.name },
    );
  }
  if (decision.kind === "linkable") {
    nodeRuntimeFs.mkdir(dirname(decision.target));
    nodeRuntimeFs.symlink(decision.seed, decision.target);
    // THE THROUGH-THE-LINK VERIFY (the operator's own gate): the
    // sentinels are re-read THROUGH the new link — a link that does
    // not resolve is a loud refusal, never a success envelope.
    const verified = rt.sentinel.filter((s) => sentinelHit(decision.target, s));
    if (verified.length !== rt.sentinel.length) {
      throw new Refused(
        500,
        "provision_runtime: the link " + decision.target + " → " + decision.seed +
          " landed but does not resolve every sentinel (" + rt.sentinel.join(", ") +
          ") — remove the link by hand and press again",
        { kind: "broken-seed", runtime: rt.name },
      );
    }
    return ok(
      req.action,
      "provision_runtime " + rt.name + ": linked " + decision.target + " → " + decision.seed +
        " (symlink — the engine tree holds a link, the repo seed stays the source of truth); sentinels verified through the link: " +
        verified.join(", "),
      {
        runtime: rt.name,
        state: "active",
        provisioned: true,
        strategy: "symlink",
        link: { seed: decision.seed, target: decision.target },
        sentinels_verified: [...verified],
        restart_required: false,
        next_action: "status",
      },
    );
  }
  // THE ALREADY-PRESENT RECEIPT names where the runtime stood, and —
  // for a lanes.env-sourced value — states the engine-visibility
  // assumption honestly (the G2 fail-open trust extended to the
  // file: the lane process may predate the edit; a restart arms it).
  const presentClause = decision.source === "lanes.env"
    ? " — value read from the endpoint's lanes_env_file; this assumes the engine's lane reads the same file (EnvironmentFile), so restart the lane to arm a fresh edit"
    : decision.source === "walk-up"
      ? " (walk-up from the engine's own output)"
      : "";
  return ok(
    req.action,
    "provision_runtime " + rt.name + ": already present at " + decision.home + " (" + decision.source + ")" + presentClause,
    {
      runtime: rt.name,
      state: "active",
      provisioned: false,
      home: decision.home,
      source: decision.source,
      restart_required: false,
      next_action: "status",
    },
  );
}

/** THE F9 ACQUISITION DOOR (run-press acquisition — ONE door, TWO
 *  callers): the bench popup's Download button and the agent's
 *  comfy_manage acquire_weight seat both land here. It starts the
 *  fetch WITHOUT awaiting the landing (the progress ledger counts
 *  real landed bytes) and returns the operation id at once; the
 *  tracker polls this SAME action with {operation_id} for
 *  bytes/total. The fetch itself rides provisioner.ensure (the
 *  existing fetcher — never a second fetcher). */
async function hAcquireWeight(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  type Progressive = ProvisioningServiceDefinition & {
    progressOf?: (operationId: string) => WeightAcquireProgress | null;
    startWeightAcquire?: (ref: ResourceRef, options?: { items?: readonly string[] }) => Promise<string>;
    requestWeightAcquire?: (ref: ResourceRef) => Promise<string>;
    readProgress?: (operationId: string) => Promise<WeightAcquireProgress | null>;
    durableDownloads?: () => boolean;
    durableClaimerLive?: () => Promise<boolean>;
  };
  const provisioner = provisioningOf(ctx) as Progressive;
  // THE POLL (the tracker's read): same action, operation id only —
  // no model, no fetch, no wait. Unknown ids 404 (never a fake
  // zero — the tracker must render the truth). The cross-process
  // read arm (2026-10-21): a row another seat claimed answers from
  // the SHARED STORE — the transient seat's poll sees the durable
  // seat's states without sharing its memory.
  if (req.operation_id !== "") {
    if (typeof provisioner.progressOf !== "function") {
      throw unavailable("acquire_weight progress is not configured on this lane");
    }
    const progress = typeof provisioner.readProgress === "function"
      ? await provisioner.readProgress(req.operation_id)
      : provisioner.progressOf(req.operation_id);
    if (progress === null || progress === undefined) {
      throw notFound("unknown acquire_weight operation: " + req.operation_id);
    }
    // the landing finished under this process — the cached doc predates
    // the files (same door law as hProvisionModel); the next read
    // re-fetches once and sees the landed weights
    if (
      progress.state === "installed" ||
      progress.state === "restart_required" ||
      progress.state === "active"
    ) {
      invalidateLiveObjectInfo(ctx);
      // the presence face re-arms with the doc: the files the engine
      // will serve are the files the board's present flags claim
      ctx.rearmWeights?.();
    }
    return ok(req.action,
      "acquire_weight " + progress.operationId + ": " + String(progress.bytes) + "/" + String(progress.total)
        + " bytes (" + progress.state
        // THE LIVE-PHASE VOICE (audit F2): a frozen byte count with a
        // live phase names it (verifying:verify) — the popup's only
        // liveness window rides this text. Phaseless rows keep the
        // old shape.
        + (progress.phase === undefined ? "" : ":" + progress.phase) + ")",
      {
        operation_id: progress.operationId,
        state: progress.state,
        bytes: progress.bytes,
        total: progress.total,
        next_action: "acquire_weight",
        ...(progress.detail === undefined ? {} : { detail: progress.detail }),
        ...(progress.phase === undefined ? {} : { phase: progress.phase }),
      });
  }
  // THE START (the Download press): model required, the missing file
  // rides filename for DISPLAY only (the DECL owns the fetch source —
  // the names-only law). Returns the operation id at once; the fetch
  // lands in the background and the tracker polls it above.
  need(req, "model");
  estateOnly(req, ctx.endpoint());
  if (typeof provisioner.startWeightAcquire !== "function" || typeof provisioner.progressOf !== "function") {
    throw unavailable("acquire_weight is not configured on this lane");
  }
  const startAcquire = provisioner.startWeightAcquire;
  const family: ResourceRef = {
    kind: "model",
    owner: "family",
    id: req.model,
    ...(req.variant === "" ? {} : { variant: req.variant }),
    ...(req.quant === "" ? {} : { quant: req.quant }),
  };
  // The provisioner hops ride the same deadline fuse as every
  // sibling arm (audit N-E2): a stalled provisioner answers 504
  // inside the request's own railMs, never hangs the door.
  let ref = family;
  let plan: Awaited<ReturnType<typeof provisioner.plan>> | null = null;
  try {
    plan = await withManageTimeout(req, ctx, async () => await provisioner.plan(family));
  } catch (error: unknown) {
    // the fuse's own refusal keeps its voice (audit F1): a deadline
    // maps to 504 here, never into the unknown-model 404 below
    if (error instanceof Refused) throw error;
    if (familyModelDeclared(ctx, req.model)) {
      throw notFound(error instanceof Error ? error.message : String(error));
    }
    ref = {
      kind: "model",
      owner: "card",
      id: req.model,
      ...(req.variant === "" ? {} : { variant: req.variant }),
      ...(req.quant === "" ? {} : { quant: req.quant }),
    };
    try {
      plan = await withManageTimeout(req, ctx, async () => await provisioner.plan(ref));
    } catch (nested: unknown) {
      if (nested instanceof Refused) throw nested;
      throw notFound(nested instanceof Error ? nested.message : String(nested));
    }
  }
  // THE FILE→ITEMS WALL (audit T-S1, 2026-10-22): the requested
  // filename now SUBSETS the fetch — one missing file no longer
  // downloads every row of a multi-GB family. The name maps to plan
  // item keys exactly as the provisioner's own options.items filter
  // keys them (extension → id, else name — the snapshot channel
  // keys its trees by name, the row the missing-file refusal
  // voices); an unknown filename is the item-not-found refusal,
  // never a whole-family fetch.
  let acquireOptions: { items: string[] } | undefined;
  if (req.filename !== "" && plan !== null) {
    const itemsNamed = (p: ProvisionPlan): string[] =>
      p.items
        .filter((item) => (item.kind === "extension" ? item.id : item.name) === req.filename)
        .map((item) => (item.kind === "extension" ? item.id : item.name));
    let wanted = itemsNamed(plan);
    // THE CELL-ARTIFACT COORDINATES (the kroma fetch cure, 2026-11-12):
    // a filename of a NON-default lane's cell artifact matched no item —
    // the family plan resolves ONE coordinate (the stated one, else the
    // family default), so every kroma weight refused item-not-found at
    // the ONE download door while the refusal's own anchor spoke the
    // URL ("they didn't get the URLs"). Derive the file's own
    // (variant, quant) from the DECL's cell artifacts and re-plan at
    // that coordinate — the DECL owns the fetch source (the names-only
    // law), the re-plan carries exactly the named row, and the
    // coordinate-scoped key (T-S4) keeps the dedupe honest.
    if (wanted.length === 0 && ref.kind === "model" && ref.owner === "family") {
      const decl = ctx.models.allDecls().find((d) => d.id === ref.id);
      const coords = decl === undefined
        ? null
        : cellArtifactCoordinates(decl.variants ?? [], req.filename);
      if (coords !== null && coords.variant !== "") {
        ref = {
          ...ref,
          variant: coords.variant,
          ...(coords.quant !== "" ? { quant: coords.quant } : {}),
        };
        plan = await withManageTimeout(req, ctx, async () => await provisioner.plan(ref));
        wanted = itemsNamed(plan);
      }
    }
    if (wanted.length === 0) {
      throw badRequest(
        `acquire_weight file '${req.filename}' matches no provision row of '${req.model}' (item-not-found) — refusing to fetch the whole family for a one-file miss`);
    }
    acquireOptions = { items: wanted };
  }
  // THE BUSY MAP (audit I-S4): a plane at its concurrency cap is a
  // wait, not a failure — the 429 carries retry_after_ms and points
  // the caller back at the poll arm.
  // THE DURABLE DOWNLOAD SEAT ROUTE (2026-10-21): a durable seat
  // starts the fetch HERE (the GUI press, the lane's own lifetime);
  // a transient seat (an agent session) QUEUES — but ONLY while a
  // FRESH claimer heartbeat from another seat answers on the shared
  // store (the dead-queue impossibility: no live claimer, no queue —
  // the press takes the wire itself). The queue arm never takes a
  // concurrency slot and never throws busy.
  const queueReady = provisioner.durableDownloads?.() !== true
    && provisioner.requestWeightAcquire !== undefined
    && (await provisioner.durableClaimerLive?.()) === true;
  const requestAcquire = queueReady ? provisioner.requestWeightAcquire : undefined;
  let operationId: string;
  try {
    operationId = await withManageTimeout(req, ctx, async () =>
      requestAcquire !== undefined
        ? await requestAcquire.call(provisioner, ref)
        : await startAcquire.call(provisioner, ref, acquireOptions));
  } catch (error: unknown) {
    if (error instanceof AcquireBusyError) {
      return [429, {
        action: req.action,
        ok: false,
        state: "busy",
        status: 429,
        detail: error.message,
        next_action: "acquire_weight",
        retry_after_ms: error.retryAfterMs,
      }];
    }
    throw error;
  }
  const progress = provisioner.progressOf(operationId);
  const bytes = progress?.bytes ?? 0;
  const total = progress?.total ?? 0;
  const state = progress?.state ?? "acquiring";
  const file = req.filename !== "" ? " (" + req.filename + ")" : "";
  // THE QUEUE VOICE (2026-10-21): a requested row never wears the
  // acquiring text — the operator/agent reads WHERE the fetch runs
  // (the durable lane seat), never a started-here lie.
  if (state === "requested") {
    return ok(req.action,
      "queued " + req.model + file + " for the durable lane seat — the fetch starts there, never in this session (poll acquire_weight operation_id=" + operationId + ")",
      {
        operation_id: operationId,
        operationId,
        state,
        bytes,
        total,
        model: req.model,
        next_action: "acquire_weight",
      });
  }
  return ok(req.action,
    "acquiring " + req.model + file + " — " + String(bytes) + "/" + String(total)
      + " bytes (poll acquire_weight operation_id=" + operationId + ")",
    {
      operation_id: operationId,
      operationId,
      state,
      bytes,
      total,
      model: req.model,
      ...(req.filename === "" ? {} : { file: req.filename, filename: req.filename }),
      ...(req.variant === "" ? {} : { variant: req.variant }),
      ...(req.quant === "" ? {} : { quant: req.quant }),
      next_action: "acquire_weight",
      // the start answers the opening phase with the row (the face's
      // first paint already names the re-check, never a phaseless 0)
      ...(progress?.phase === undefined ? {} : { phase: progress.phase }),
    });
}

// ── THE RESCUE VERBS (k2: "no retry, no delete, just stuck") ────────
// The acquire door's own ledger judges both: a row whose fetch
// stopped progressing (the service's stall budget settles it FAILED)
// must leave the operator one press to re-fetch and one press to
// clear the wedge.

/** The shared live-refusal for both rescue verbs: a settled operation
 *  passes; a live one (the provisioning contract's LIVE_ACQUIRE_STATES
 *  — one spelling with the run gate's in-flight voice) answers 409
 *  pointing back at the poll.
 * @param req the verb's request (names the verb in the voice).
 * @param progress the polled ledger row.
 * @returns void.
 * @throws Refused 409 when the row is still in flight. */
function settledAcquireOrRefuse(req: Req, progress: WeightAcquireProgress): void {
  if (LIVE_ACQUIRE_STATES.has(progress.state)) {
    throw new Refused(409,
      "acquire_weight " + progress.operationId + " is still in flight (" + progress.state + ", "
        + String(progress.bytes) + "/" + String(progress.total) + " bytes) — poll acquire_weight operation_id="
        + progress.operationId + "; " + req.action + " is for a settled operation");
  }
}

/** acquire_retry — a fresh fetch on a settled-failed row's ref. The
 *  dead row's truth stays (the face keeps its why); the answer's
 *  operation_id is the FRESH fetch (never a resurrect of the dead
 *  row). A live row refuses 409; a landed row refuses 409 (the
 *  weights are on the store — nothing to retry); an unknown id 404s. */
async function hAcquireRetry(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "operation_id");
  estateOnly(req, ctx.endpoint());
  const provisioner = provisioningOf(ctx);
  if (typeof provisioner.progressOf !== "function" || typeof provisioner.startWeightAcquire !== "function") {
    throw unavailable("acquire_retry is not configured on this lane");
  }
  const progress = provisioner.progressOf(req.operation_id);
  if (progress === null || progress === undefined) {
    throw notFound("unknown acquire_weight operation: " + req.operation_id);
  }
  settledAcquireOrRefuse(req, progress);
  if (progress.state === "installed" || progress.state === "restart_required" || progress.state === "active") {
    throw new Refused(409,
      "acquire_weight " + progress.operationId + " already landed (" + progress.state
        + ") — the weights are on the store, nothing to retry");
  }
  const startAcquire = provisioner.startWeightAcquire;
  let operationId: string;
  try {
    operationId = await withManageTimeout(req, ctx, async () => await startAcquire.call(provisioner, progress.ref));
  } catch (error: unknown) {
    // THE BUSY MAP (audit I-S4): the same wait-not-failure face the
    // start arm answers — a plane at its cap is a retry_after, and
    // the dead row stays exactly as it was
    if (error instanceof AcquireBusyError) {
      return [429, {
        action: req.action,
        ok: false,
        state: "busy",
        status: 429,
        detail: error.message,
        next_action: "acquire_weight",
        retry_after_ms: error.retryAfterMs,
      }];
    }
    throw error;
  }
  return ok(req.action,
    "retrying " + progress.operationId + " (" + progress.state + ") as a fresh fetch — poll acquire_weight operation_id="
      + operationId + " (the dead row's truth is kept)",
    {
      operation_id: operationId,
      operationId,
      state: "acquiring",
      retried_operation_id: progress.operationId,
      next_action: "acquire_weight",
    });
}

/** acquire_discard — a settled acquire row is evicted (ledger entry,
 *  by-ref pointer, stored row) so the wedge is clearable and a later
 *  acquire_weight poll answers 404. A live row refuses 409; an
 *  unknown id 404s. */
async function hAcquireDiscard(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "operation_id");
  estateOnly(req, ctx.endpoint());
  const provisioner = provisioningOf(ctx);
  if (typeof provisioner.progressOf !== "function" || typeof provisioner.discardAcquire !== "function") {
    throw unavailable("acquire_discard is not configured on this lane");
  }
  const progress = provisioner.progressOf(req.operation_id);
  if (progress === null || progress === undefined) {
    throw notFound("unknown acquire_weight operation: " + req.operation_id);
  }
  settledAcquireOrRefuse(req, progress);
  provisioner.discardAcquire(req.operation_id);
  ctx.rearmWeights?.();
  return ok(req.action,
    "discarded acquire_weight " + progress.operationId + " (" + progress.state + ") — a later poll answers 404",
    {
      operation_id: progress.operationId,
      state: progress.state,
      next_action: "status",
    });
}

async function hRestart(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  guardLifecycle(req, ctx);
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  // THE QUIET LAW (B4, 2026-11-27): the reboot waits (unlocked) for
  // an engine queue that is empty and stays empty — a film pressing
  // from another lane is a row there, invisible to the lifecycle
  // guard's own-roots census. The latch is taken only after the
  // verdict, across the vendor call (a same-lane press during the
  // wait lands and is itself the busy signal).
  await quietOrRefuse(req, ctx, "restart");
  // THE LIFECYCLE LATCH (MP-R1, 2026-10-10): held across the vendor
  // call so a run pressed mid-reboot refuses instead of tearing.
  const releaseLifecycle = ctx.latch.hold(req.action);
  try {
    await managerPost(base(ctx), "/manager/reboot", {}, { ctx, timeoutMs: 10_000 });
     // MP-R2 (round 19, 2026-10-10): the reboot is ISSUED past this
     // await — the cached /object_info doc must not outlive it. The
     // drop rides a finally so an abort inside the receipt write
     // cannot skip it (the abort still propagates after the drop).
     try {
       await recordEngineBoot(ctx, "estate restart");
     } finally {
       // the node set changes under a reboot while this process lives —
       // the cached /object_info doc must not outlive it (the refresh
       // the lora answer's next_action promises, 2026-10-15)
       invalidateLiveObjectInfo(ctx);
     }
     return ok(req.action, "reboot issued (systemd re-spawns the engine)", { next_action: "status" });
  } catch (e) {
    if (e instanceof ManagerApiError && e.status === 503) {
      // The vendor reboots by exiting: the connection can drop after
      // the 200 is sent — same honest answer.
       if (/fetch failed|ECONNRESET|socket/i.test(e.text)) {
         try {
           await recordEngineBoot(ctx, "estate restart (connection dropped mid-answer)");
         } finally {
           invalidateLiveObjectInfo(ctx);
         }
         return ok(req.action, "reboot issued (connection closed by restart)", { next_action: "status" });
      }
      throw mapManagerRefused(e, req.action);
    }
    throw mapRail(e, req.action);
  } finally {
    releaseLifecycle();
  }
}

async function hStop(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  guardLifecycle(req, ctx);
  estateOnly(req, ctx.endpoint());
  // THE LIFECYCLE LATCH (MP-R1, 2026-10-10): held across the
  // systemctl call so a run pressed mid-stop refuses.
  await quietOrRefuse(req, ctx, "stop");
  const releaseLifecycle = ctx.latch.hold(req.action);
  try {
    return await systemctl(req, "stop", ctx.comfyUnit, ctx.signal);
  } finally {
    releaseLifecycle();
  }
}

async function hLaunch(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  guardLifecycle(req, ctx);
  estateOnly(req, ctx.endpoint());
  // THE LAUNCH RE-ARM (U6, 2026-10-31): launch is the only road back
  // from a dead lane, and it held no guard — a run pressed mid-start
  // slipped through with no seat holding the teardown (the stale
  // handle: the press never saw "launch" in flight). The start call
  // rides the lifecycle latch like every sibling teardown, so the
  // re-arm actually re-arms: the seat re-binds to the launch action
  // across the call and releases on settle.
  const releaseLifecycle = ctx.latch.hold(req.action);
  try {
    return await systemctl(req, "start", ctx.comfyUnit, ctx.signal);
  } finally {
    releaseLifecycle();
  }
}

async function hUpdate(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  if (req.target !== "comfy") {
    throw badRequest("update target must be comfy — comfy-cli is retired (the built-in manager updates ComfyUI)");
  }
  guardLifecycle(req, ctx);
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  // THE LIFECYCLE LATCH (MP-R1, 2026-10-10): held across the vendor
  // calls so a run pressed mid-update refuses instead of tearing.
  const releaseLifecycle = ctx.latch.hold(req.action);
  try {
    await managerPost(base(ctx), "/manager/queue/update_comfyui", {}, { ctx, timeoutMs: 10_000 });
    await managerPost(base(ctx), "/manager/queue/start", {}, { ctx, timeoutMs: 10_000 });
    const queue = await awaitQueueDrained(ctx, req);
    if (queue["timed_out"] === true) {
      throw new Refused(504, "update(comfy) queue did not drain before the deadline", {
        state: "timeout",
        queue,
        next_action: "status",
      });
    }
    return ok(req.action, "update(comfy) queued through the manager", {
      state: "completed",
      queue,
      next_action: "status",
    });
  } catch (e) {
    if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
    if (e instanceof Refused) throw e;
    throw mapRail(e, req.action);
  } finally {
    releaseLifecycle();
  }
}

async function hSwitchVersion(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "version");
  guardLifecycle(req, ctx);
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  // THE LIFECYCLE LATCH (MP-R1, 2026-10-10): held across the read +
  // switch so a run pressed mid-switch refuses instead of tearing.
  const releaseLifecycle = ctx.latch.hold(req.action);
  try {
    const doc = await managerGet(base(ctx), "/comfyui_manager/comfyui_versions", {
      ctx, timeoutMs: 30_000,
    });
    const versions = versionOptions(doc).map((option) => option.id);
    if (!versions.includes(req.version)) {
      throw notFound("version " + req.version + " not available (have: " + versions.slice(0, 6).join(", ") + "…)");
    }
    await managerPost(base(ctx), "/comfyui_manager/comfyui_switch_version", { ver: req.version }, {
      ctx, timeoutMs: railMs(req),
    });
  } catch (e) {
    throw mapRail(e, req.action);
  } finally {
    releaseLifecycle();
  }
  return ok(req.action, "switch to " + req.version + " issued (restart required)", {
    state: "restart_required",
    restart_required: true,
    next_action: "restart",
  });
}

async function hFree(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  guardLifecycle(req, ctx);
  const b = base(ctx);
  if (b === "") throw planeUnavailable(b, "no endpoint url");
  // THE LIFECYCLE LATCH (MP-R1, 2026-10-10): held across the free
  // call so a run pressed mid-free refuses instead of tearing.
  const releaseLifecycle = ctx.latch.hold(req.action);
  // THE WARMED-SEAT COUNT, ANSWERED (qa8 F42): the envelope carries
  // what the chain released — never the silent no-op face the burn
  // served ("free issued" while 8.35 GB stayed resident).
  let warmed: string;
  // THE FREE'S OWN WITNESS (benchgen B12, 2026-11-29): the burn's
  // free answered "free issued" while the engine left — two presses
  // ~10s later died `fetch failed` + `comfyui is unreachable`. The
  // answer names which path the free took: the unit census before
  // and after (a moved boot is a restart under the free), plus the
  // post-free /system_stats read (reachable or still coming back).
  const censusBefore = await engineUnitCensus(ctx);
  try {
    await managerPost(b, "/free", { unload_models: true, free_memory: true }, { ctx, timeoutMs: 30_000 });
  } catch (e) {
    releaseLifecycle();
    throw mapRail(e, req.action);
  }
  // THE WARMED-SEAT CHAIN (qa8 F42): native /free evicts only
  // ComfyUI-core-tracked models; the qwen3 torch engine's
  // process-wide warmed handles (~4.3 GB per variant) are the audio
  // pack's engine-owned seats, invisible to /free — the burn's
  // resident cache never dropped and only a restart cleared. The
  // pack's release door (e4e4c13: POST /audiocore/release_warmed)
  // fires the same release_warmed_handles() the Unload node does;
  // the free door chains it after native /free and ANSWERS WITH THE
  // COUNT. A lane that does not carry the audio pack names itself
  // (404) and the free verdict still lands — native eviction
  // happened; the chain names what it could not reach.
  try {
    const released = await managerPost(b, "/audiocore/release_warmed", {}, { ctx, timeoutMs: 30_000 });
    const n = (released as { released?: unknown } | null)?.["released"];
    warmed = typeof n === "number"
      ? "warmed-seat chain released " + String(n) + " handle(s)"
      : "warmed-seat chain answered";
  } catch {
    warmed = "warmed-seat chain unavailable (the audio pack is not loaded on this lane)";
  } finally {
    releaseLifecycle();
  }
  // THE FREE'S VERDICT (B12): restart-vs-unload, answered — never
  // the bare "free issued" the burn served while the engine left.
  const censusAfter = await engineUnitCensus(ctx);
  const probe = await probeEndpoint(ctx);
  return ok(req.action, freeVoice(censusBefore, censusAfter, probe.reachable, warmed), {
    next_action: "status",
    free_restarted: freeRestarted(censusBefore, censusAfter),
    engine_boot_before: engineBootRow(ctx, censusBefore),
    engine_boot_after: engineBootRow(ctx, censusAfter),
    post_free_reachable: probe.reachable,
  });
}

/** The free's restart judgment (B12, 2026-11-29): a moved unit boot
 *  across the free is a restart under the free (true); the same boot
 *  is the unload path (false); an unanswerable census on either side
 *  is honestly unknown — never a guessed path. */
function freeRestarted(before: EngineUnitCensus, after: EngineUnitCensus): boolean | "unknown" {
  if (before.started_at === undefined || after.started_at === undefined) return "unknown";
  return before.started_at !== after.started_at;
}

/** The free's own voice (B12): names the path the census judged —
 *  restarted (with the boot move and the road back), stayed up (with
 *  the steady boot), or census-unknown (with the probe's word) — so
 *  the operator never presses blind into a booting engine again. */
function freeVoice(
  before: EngineUnitCensus,
  after: EngineUnitCensus,
  reachable: boolean,
  warmed: string,
): string {
  const path = freeRestarted(before, after);
  const road = reachable
    ? "the engine answers — your next press queues normally (a still-settling unit is waited for at the press)"
    : "the engine is still coming back — give it a minute; the next press waits for the unit before failing";
  if (path === true) {
    return "free issued (next worker iteration); the engine RESTARTED under the free"
      + " (unit boot moved " + String(before.started_at) + " → " + String(after.started_at) + "); "
      + warmed + "; " + road;
  }
  if (path === false) {
    return "free issued (next worker iteration); the engine stayed up through the free"
      + " (same boot " + String(after.started_at) + ", VRAM freed in place); "
      + warmed + "; " + road;
  }
  return "free issued (next worker iteration); the unit census cannot answer on this lane"
    + " (restart-vs-unload unknown); " + warmed + "; " + road;
}

/** THE STALE-CLAIM SETTLE (tts NEW-2, 2026-11-12): retire sidecars
 *  that claim a live word but cannot be live, so the lifecycle
 *  doors stop refusing on pre-rebuild history.
 *
 *  NEVER settles a live claim: the engine queue must corroborate
 *  IDLE (ComfyUI executes serially — an empty queue means no claim
 *  can be executing), and each sidecar must predate the last known
 *  engine boot, or — with no boot receipt (engine booted outside
 *  the estate's door) — sit untouched past the submit grace. A live
 *  run pressed seconds ago with a transiently empty queue is never
 *  eligible: its sidecar is younger than the grace. */
const SETTLE_GRACE_MS = 120_000;

async function hSettleStale(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  const queue = await engineQueueView(ctx);
  if (queue === null) {
    throw new Refused(409, "settle_stale refused: the engine queue is unreachable — no corroboration, nothing settles (fail-closed)");
  }
  if (queue.running > 0 || queue.pending > 0) {
    throw new Refused(
      409,
      "settle_stale refused: the engine is working (running " + queue.running + " · pending " + queue.pending +
        ") — every live-worded sidecar may be live; settle only against an idle engine",
    );
  }
  // the unit's own start ranks over the receipt (S1): a sidecar that
  // predates the running engine process cannot be live
  const boot = engineBootRow(ctx, await engineUnitCensus(ctx));
  const bootAt = boot["known"] === true ? Date.parse(String(boot["boot_at"])) : NaN;
  const now = Date.now();
  const outcome = settleStaleClaims(ctx.stateRoots, (_name, mtimeMs) => {
    if (Number.isFinite(bootAt) && mtimeMs < bootAt) return true;
    return mtimeMs < now - SETTLE_GRACE_MS;
  });
  return ok(
    req.action,
    "settled " + outcome.settled.length + " stale claim(s), skipped " + outcome.skipped.length,
    { next_action: "status", settled: outcome.settled, skipped: outcome.skipped },
  );
}

// ── endpoint_set: the operator's server URL change ────────────────
// Validates FIRST (a live /system_stats probe — an unreachable URL
// is refused, never written), then rewrites ONLY `url` in the
// endpoint config, preserving every other field. Works in managed
// AND byo modes (pointing elsewhere is not provisioning).
async function hEndpointSet(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "url");
  const url = req.url.trim().replace(/\/+$/, "");
  if (!/^https?:\/\/[A-Za-z0-9.\-]+(:\d+)?(\/.*)?$/.test(url)) {
    throw new Refused(400, "endpoint_set: url must be http(s)://host[:port] — got '" + url + "'");
  }
  // Probe the candidate BEFORE writing (no unreachable URL ever
  // lands in the config; the old URL keeps serving on refusal).
  // THE ENV FENCE (audit I-S2, the KEY LAW divergence enforced):
  // resolveEngineBaseUrl reads COMFYUI_URL FIRST, so with the env
  // set, this file write lands on a plane no reader keys off —
  // the census, lora doors, and live docs keep answering the env
  // server while the UI reports the file's. Refuse instead of
  // warning: the operator unsets COMFYUI_URL (or points it at the
  // same server) and the write becomes real.
  const envUrl: string = (process.env["COMFYUI_URL"] ?? "").trim().replace(/\/+$/, "");
  if (envUrl !== "" && envUrl !== url) {
    throw new Refused(
      409,
      "endpoint_set: COMFYUI_URL='" + envUrl + "' overrides the config file — " +
        "every reader keys off the env while this write lands on the file, " +
        "so the door would silently change nothing. Unset COMFYUI_URL or point it at '" + url + "' first.",
      { state: "conflict", next_action: "endpoint_set" },
    );
  }
  const dl = deadlineOf(ctx.signal, 5000, "ENDPOINT_SET_PROBE");
  let stats: Record<string, unknown>;
  try {
    // THE SDK SEAT OWNS THE WIRE (A1, the layers audit 2026-11-17):
    // the endpoint-set probe rides fetchApi — the same engine-read
    // spelling as the health gate and the manage probes, never a
    // parallel fetch beside the estate's declared client law.
    const r = await sdkClient(url).fetchApi("/system_stats", { signal: dl.signal });
    if (!r.ok) throw new Error("HTTP " + String(r.status));
    stats = (await r.json()) as Record<string, unknown>;
  } catch (e: unknown) {
    if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
    if (timeoutOf(dl.signal, "ENDPOINT_SET_PROBE")) {
      throw new Refused(504, "endpoint_set probe timed out — the endpoint is unchanged", {
        state: "timeout",
        next_action: "endpoint_set",
      });
    }
    throw new Refused(
      502,
      "endpoint_set: '" + url + "' did not answer /system_stats (" +
        (e instanceof Error ? e.message : String(e)) + ") — the endpoint is unchanged",
    );
  } finally {
    dl[Symbol.dispose]();
  }
  throwIfAborted(ctx.signal);
  const cfgPath = endpointConfigPath();
  const cfg = { ...loadEndpointConfig() } as Record<string, unknown>;
  // Captured BEFORE the mutation below: priorUrl must read the
  // PRE-write config url. Reading cfg["url"] after `cfg["url"] = url`
  // returns the new url twice and the old server's doc never drops
  // (found by the MP-R2 wall — the drop loop read [url, url]).
  const priorUrl: string = (() => {
    const raw: unknown = cfg["url"];
    return typeof raw === "string" && raw.trim() !== "" ? raw.trim().replace(/\/+$/, "") : url;
  })();
  cfg["url"] = url;
  try {
    // J6: the endpoint config rides the atomic writer — a torn
    // comfyui_endpoint.json would brick every later config read on
    // this estate. The writer rejects with Error only (fs/promises),
    // so the Refused narrow still holds.
    await writeJsonAtomic(cfgPath, cfg);
  } catch (e: unknown) {
    throw new Refused(
      500,
      "endpoint_set: config write failed (" + (e as Error).message + ") — the endpoint is unchanged",
    );
  }
  // THE BOTH-KEYS DROP (audit 2026-10-22): repointing orphans the old
  // server's ~3.5MB census doc forever (oiCache is unbounded) — drop
  // the pre-write config url AND the new one, so neither seat serves
  // a doc that no longer describes its engine.
  // MP-R2 (round 19, 2026-10-10): the drop sits BEFORE the post-write
  // abort check — the write above already landed, so an abort
  // delivered between the write and the drop still drops (the old
  // server's doc must not be served indefinitely). A write that did
  // NOT land throws above and never reaches this drop.
  for (const stale of [priorUrl, url]) {
    try {
      invalidateObjectInfo(stale);
    } catch (e: unknown) {
      // no endpoint configured under this spelling — no key was
      // cached under it. The LIVE key failing is different (audit
      // N-S6): the stale doc survives and the next census serves the
      // old server's node set — that failure is voiced, not folded.
      if (stale === url) {
        console.log("[estate-queue] endpoint_set: the oiCache drop failed on the LIVE key — the next census may serve the previous server's node set:", e instanceof Error ? e.message : String(e));
      }
    }
  }
  throwIfAborted(ctx.signal);
  const sys = (stats["system"] ?? {}) as Record<string, unknown>;
  return ok(req.action, "endpoint set to " + url + " (ComfyUI " + String(sys["comfyui_version"] ?? "?") + " answered)", { url, comfyui_version: sys["comfyui_version"] ?? null });
}

async function hListExtensions(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  let doc: unknown;
  try {
    doc = await managerGet(base(ctx), "/customnode/installed", { ctx, timeoutMs: 30_000 });
  } catch (e) {
    throw mapRail(e, req.action);
  }
  const packs = (doc ?? {}) as Record<string, unknown>;
  const rows = Object.entries(packs).map(([name, v]) => ({
    name,
    version: (v as Record<string, unknown>)["version"] ?? (v as Record<string, unknown>)["ver"] ?? "?",
  }));
  return withNextAction(ok(req.action, rows.length + " installed pack(s)", rows), "install_extension");
}

function snapshotItem(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "object" && value !== null) {
    const row = value as Record<string, unknown>;
    for (const key of ["snapshot", "name", "filename", "file"]) {
      if (typeof row[key] === "string") return row[key] as string;
    }
  }
  return String(value);
}

function snapshotItems(doc: unknown): string[] {
  if (Array.isArray(doc)) return doc.map(snapshotItem);
  if (typeof doc !== "object" || doc === null) return [];
  const value = doc as Record<string, unknown>;
  for (const key of ["items", "snapshots"]) {
    if (Array.isArray(value[key])) return (value[key] as unknown[]).map(snapshotItem);
  }
  if (value["data"] !== undefined) return snapshotItems(value["data"]);
  return [];
}

function snapshotName(doc: unknown): string | undefined {
  if (typeof doc === "string" && doc.trim() !== "" && doc !== "?") return doc;
  if (typeof doc !== "object" || doc === null) return undefined;
  const value = doc as Record<string, unknown>;
  for (const key of ["snapshot", "name", "filename", "file"]) {
    const candidate = value[key];
    if (typeof candidate === "string" && candidate.trim() !== "" && candidate !== "?") return candidate;
  }
  if (value["data"] !== undefined) return snapshotName(value["data"]);
  return undefined;
}

async function hSnapshotList(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  let doc: unknown;
  try {
    doc = await managerGet(base(ctx), "/snapshot/getlist", { ctx, timeoutMs: 30_000 });
  } catch (e) {
    throw mapRail(e, req.action);
  }
  const items = snapshotItems(doc);
  return withNextAction(ok(req.action, items.length + " snapshot(s)", items), "snapshot_save");
}

// THE PREFLIGHT HANDLER (audit 019 C3): the five-axis read — one
// row per axis, misses named with their doors, never a degraded
// green (a probe throw IS a miss — see managePreflight.ts). ok
// stays true: the read succeeded; the misses are the read's
// payload, voiced by the render and the estate's boot note.
async function hPreflight(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  const rows = await runPreflight(ctx);
  const misses = rows.filter((r) => r.state === "miss");
  const lines = rows.map(preflightLine);
  return [
    200,
    {
      action: req.action,
      ok: true,
      detail: rows.length + " axis(es) checked, " +
        (misses.length === 0 ? "all green" : misses.length + " miss(es): " + misses.map((m) => m.axis).join(", ")),
      rows: lines,
      misses: misses.map(preflightLine),
      data: { axes: rows },
    },
  ];
}

async function hSnapshotSave(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  return await withManageTimeout(req, ctx, async (signal) => {
    const scoped = { ...ctx, signal };
    const before = snapshotItems(await managerGet(base(ctx), "/snapshot/getlist", { ctx: scoped, timeoutMs: 15_000 }));
    const response = await managerPost(base(ctx), "/snapshot/save", {}, { ctx: scoped, timeoutMs: railMs(req) });
    const after = snapshotItems(await managerGet(base(ctx), "/snapshot/getlist", { ctx: scoped, timeoutMs: 15_000 }));
    const added = after.filter((item) => !before.includes(item));
    const addedName = added.length === 1 && added[0].trim() !== "" && added[0] !== "?" ? added[0] : undefined;
    const name = addedName ?? snapshotName(response);
    if (name === undefined) {
      throw new Refused(502, "snapshot save completed without a verifiable snapshot name", {
        state: "unknown",
        snapshots: after,
        next_action: "snapshot_list",
      });
    }
    return ok(req.action, "snapshot saved: " + name, {
      state: "saved",
      snapshot: name,
      snapshots: after,
      next_action: "snapshot_restore",
    });
  }).catch((error: unknown) => {
    if (signalIsAborted(ctx.signal)) throw abortReason(ctx.signal);
    if (error instanceof Refused) throw error;
    throw mapRail(error, req.action);
  });
}

async function hSnapshotRestore(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  need(req, "snapshot");
  guardLifecycle(req, ctx);
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  // THE LIFECYCLE LATCH (MP-R1, 2026-10-10): held across the restore
  // call so a run pressed mid-restore refuses instead of tearing.
  const releaseLifecycle = ctx.latch.hold(req.action);
  try {
    await managerPost(base(ctx), "/snapshot/restore", { target: req.snapshot }, { ctx, timeoutMs: 30_000 });
  } catch (e) {
    throw mapRail(e, req.action);
  } finally {
    releaseLifecycle();
  }
  return ok(req.action, "restore of " + req.snapshot + " scheduled (restart required)", {
    state: "restart_required",
    restart_required: true,
    next_action: "restart",
  });
}


// ── THE LORA DOORS (the operator's 2026-09-26 order: custom LoRAs
// belong in the ComfyUI Manager sidebar, not a dev-only drop-in).

/** The engine's loras dir, resolved by the ONE shared spelling
 *  (`resolveEngineLorasDir` in comfyui-cordis — env override, else
 *  the endpoint's model root + `loras`, null when undeclared). The
 *  uploads door's binary arm reads the same function, so the two
 *  doors can never disagree about where a LoRA lands. */
const engineLorasDir = resolveEngineLorasDir

/** The refusal text for an undeclared loras dir — one spelling. */
const LORAS_DIR_UNDECLARED =
  'the loras install dir is undeclared — set MELITE_COMFYUI_LORAS_DIR or the endpoint model_base_path (never guessed)'

/** `lora_list` — THE FACT + THE ROWS. The engine's own
 *  LoraLoaderModelOnly combo is the only truth about what /prompt will
 *  accept (a name outside it is a 400 after the money is spent), and
 *  the user's rows file says which of those names are OFFERED, with a
 *  label and a strength default. */
async function hLoraList(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  const combo = loraNamesFromObjectInfo(await objectInfoDoc(ctx, railMs(req)))
  // THE SELF-HEALING READ (the pixel-anim cure): a LoRA landed by
  // any means (install door, upload door, plain cp) serves the
  // picker the moment ANY lora verb runs — the flavors re-arm from
  // the rows file and the dir, the same registration the compose
  // gate reads. Looking at the tray IS the refresh.
  const rearm = rearmLoraFlavors();
  const file = readUserLoraRows(userLorasPath())
  const unboarded = unboardedRows(file.rows, combo)
  return ok(
    req.action,
    combo.length + ' LoRA name(s) the engine accepts; ' + file.rows.length + ' user row(s) offered; '
      + rearm.tray_rows + ' tray row(s) serving',
    {
      engine_loras: combo,
      user_rows: file.rows,
      user_rows_path: file.path,
      user_rows_present: !file.absent,
      user_row_problems: [...file.problems, ...rearm.problems],
      // rows the engine does NOT have: named here, not at /prompt
      unboarded,
      install_dir: engineLorasDir(cfg) ?? LORAS_DIR_UNDECLARED,
      flavors_serving_now: { user_rows: rearm.user_rows, tray_rows: rearm.tray_rows },
      // the engine's own listing is mtime-live (the pinned core
      // re-stats per read); a landed file composes without a reboot.
      // SERVE TIMING, not a next_action: no manage verb follows a
      // landed row — the operator's next press on the card composes
      serve_after_install: 'next-compose',
    },
  )
}

/** `lora_install` — COPY, never fetch. The operator's law: no loras
 *  remote; the file is one the operator already has. LAND = SEATED
 *  (the pixel-anim cure, 2026-11-15): with families stated the door
 *  seats the picker row itself and re-arms the lora flavors — the
 *  row serves on the NEXT COMPOSE, no paste, no restart, no file
 *  edit. THE SHELF LAW (lora_fetch's own): exactly one family lands
 *  under `<loras>/<family>/` so the tray (presence = row) sees it;
 *  zero or many families land flat and ride the rows file alone. */
async function hLoraInstall(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  const cfg = ctx.endpoint()
  estateOnly(req, cfg)
  // THE OPERATOR'S DEFAULT STRENGTH bands 0–2 — the controlnet
  // slider's band (packs.ts); the row validator accepts any finite
  // number, so the DOOR owns the band (a lying default serves twice:
  // the picker seed and the compose-time unstated default)
  if (!Number.isFinite(req.default_strength) || req.default_strength < 0 || req.default_strength > 2) {
    throw new Refused(422, 'default_strength must be a finite number in 0–2 (the row default)')
  }
  const root = engineLorasDir(cfg)
  // a copy needs a REAL target — an undeclared dir refuses loud
  // (never a guessed path on someone else's machine)
  if (root === null) throw new Refused(502, LORAS_DIR_UNDECLARED)
  const family = req.families.length === 1 ? req.families[0] : ''
  if (family !== '' && !/^[a-z0-9][a-z0-9-]*$/i.test(family)) {
    throw new Refused(422, 'families[0] must be a family id (the loras subfolder name): ' + family)
  }
  const dir = family !== '' ? root + '/' + family : root
  // THE BYTES ARM: a browser upload (the civit flow) needs no path
  if (req.data !== '') {
    if (req.filename === '') throw new Refused(422, 'lora_install with bytes requires filename')
    // the declared length rides along so the door answers the cap
    // BEFORE decoding a 500MB base64 string (the transport knows the
    // length; a copy must not have to measure by decoding)
    const landed = installUserLoraBytes(req.filename, req.data, dir, req.data.length)
    if (!landed.ok) throw new Refused(422, landed.reason, { filename: req.filename, install_dir: dir })
    return loraInstalled(req, ctx, dir, family, landed, 'uploaded')
  }
  need(req, 'path')
  const result = installUserLora(req.path, dir)
  if (!result.ok) {
    // the plane's own refusal path (Refused → the envelope's detail +
    // data), so the sidebar reads it like every other refusal
    throw new Refused(422, result.reason, { path: req.path, install_dir: dir })
  }
  return loraInstalled(req, ctx, dir, family, result, 'copied')
}

/** THE ANSWER both arms share: the name, the bytes, the row it
 *  seated, and whether it serves NOW. The pinned core's folder
 *  listing is mtime-live (cached_filename_list_ re-stats each
 *  folder per read — data/runtime/comfyui/folder_paths.py:499), so
 *  a landed file shows in the next census WITHOUT a reboot; the
 *  harness's own cached /object_info doc is the stale layer, and
 *  the acquisition doors drop it (1a6f773c). A restart stays
 *  required for custom_nodes (import-time), never for a weight
 *  file — the envelope carries NO next_action (no manage verb
 *  follows a landed row; a fake one renders a dead button), and
 *  restart_required:false + the detail voice the cure: the row
 *  composes on the next press — never a commanded reboot of a
 *  healthy engine. */
async function loraInstalled(
  req: Req,
  ctx: ManageCtx,
  dir: string,
  family: string,
  result: { filename: string, bytes: number },
  verb: 'copied' | 'uploaded',
): Promise<[number, ManageEnvelope]> {
  // truth at answer time: the engine may have rebooted since the
  // cache filled (an out-of-band restart), so the combo read below
  // must not serve the pre-restart doc — one fresh fetch per install
  invalidateLiveObjectInfo(ctx)
  const combo = loraNamesFromObjectInfo(await objectInfoDoc(ctx, railMs(req)))
  // THE COMBO NAME (the shelf law): under a family dir the engine
  // lists "<family>/<file>"; flat, the bare name
  const comboName = family !== '' ? family + '/' + result.filename : result.filename
  const visible = combo.includes(comboName)
  // LAND = SEATED: families stated → the row is WRITTEN and the
  // flavors re-armed; the compose gate serves it on the next request
  let row_seated = false
  let row_refusal = ''
  if (req.families.length > 0) {
    const seated = seatUserLoraRow({
      id: comboName,
      filename: comboName,
      families: req.families,
      label: result.filename.replace(/\.[^.]+$/, ''),
      default_strength: req.default_strength,
    })
    if (seated.ok) row_seated = true
    else row_refusal = seated.reason
  }
  const rearm = rearmLoraFlavors()
  const serves_now = row_seated || rearm.tray_rows > 0
  const detail = verb + ' ' + comboName + ' (' + result.bytes + ' bytes) into ' + dir
    + (visible ? ' — already in the engine\'s list' : ' — not yet in the engine\'s combo read (its listing is mtime-live, no restart needed)')
    + (row_seated ? '; picker row seated — composes now' : row_refusal !== '' ? '; ROW REFUSED: ' + row_refusal : '; no families stated, no row seated')
  return ok(
    req.action,
    detail,
    {
      filename: comboName,
      bytes: result.bytes,
      install_dir: dir,
      in_combo_now: visible,
      row_seated,
      ...(row_refusal !== '' ? { row_refusal } : {}),
      rows_path: userLorasPath(),
      flavors: rearm,
      serves_now,
      restart_required: false,
      row: {
        id: comboName,
        filename: comboName,
        families: req.families,
        default_strength: req.default_strength,
      },
    },
  )
}

/** `refmods_list` — THE H3 REFMODS LISTING DOOR (2026-11-05, the
 *  timeline card's mods square): the loader's own mod_N combo is the
 *  only truth about what /prompt will accept for a refmods pack, and
 *  the client's candidates are its STEMS (the wire form the compose's
 *  modStem basenames into the loader). Same acquisition path as
 *  lora_list: the cached node-definitions doc, one reader
 *  (refmodNamesFromObjectInfo), empty-on-absent — an engine that is
 *  down or a pack that is not installed answers NO STEMS, which the
 *  studio reads as the honest-empty picker with its manual fallback,
 *  never a synthetic list. */
async function hRefmodsList(req: Req, ctx: ManageCtx): Promise<[number, ManageEnvelope]> {
  const cfg = ctx.endpoint();
  estateOnly(req, cfg);
  const stems = refmodNamesFromObjectInfo(await objectInfoDoc(ctx, railMs(req)));
  return ok(
    req.action,
    stems.length + " refmods pack(s) the engine accepts",
    { stems },
  );
}

/** The engine's node declaration, or null when the engine is
 *  unreachable (the cross-check then proves nothing and refuses
 *  nothing — never a throw across the sidebar). ONE reader, the
 *  estate's own: `liveObjectInfo` is cached per engine for the
 *  process life and refuses closed on a malformed body — a second
 *  spelling here would be a second truth about the engine. */
/** The engine's WHOLE node-definitions doc, or null when the engine
 *  is unreachable. It is the doc (not one node) because the reader
 *  that turns it into the LoRA list is the reader's own job, and a
 *  per-node hop here would make the two spellings drift. */
async function objectInfoDoc(ctx: ManageCtx, boundMs?: number): Promise<unknown> {
  // THE OI FUSE (audit I-E5, 2026-10-22; refusal split audit N-S1,
  // 2026-10-22): the live read carries the caller's signal and the
  // same railMs bound every other manage hop rides. The deadline
  // refusal is LOUD — a hung engine refuses the door (504), it
  // never reads as an empty lora combo; only an engine that cannot
  // be reached at all folds to the null-doc contract.
  throwIfAborted(ctx.signal)
  if (ctx.objectInfo !== undefined) {
    try {
      return await ctx.objectInfo()
    // a failed lane-carried objectInfo read means the engine did not answer — the null-doc contract folds to not-visible, never a throw across the sidebar
    } catch {
      return null
    }
  }
  try {
    return await liveObjectInfo(resolveEngineBaseUrl(), ctx.signal, boundMs)
  } catch (error) {
    // only the deadline goes loud; an unreachable or endpoint-less
    // engine keeps the settled null-doc contract (not-visible), and
    // an aborted door needs no refusal past its own teardown
    if (error instanceof ComfyError && error.code === 'deadline') {
      throw new Refused(504, error.message)
    }
    return null
  }
}

/** Drop the live /object_info cache entry for the engine this
 *  process serves — the same key objectInfoDoc's live arm reads.
 *  A ctx carrying its own objectInfo seam never touches the global
 *  cache, so there is nothing to drop; and an endpoint-less
 *  resolveEngineBaseUrl refusal means no key was ever cached.
 *  KEY LAW: the drop keys off resolveEngineBaseUrl() (env/config),
 *  never ctx.endpoint() — matching the reader. A lane seating a
 *  ctx.endpoint() that differs from the resolved base must point
 *  COMFYUI_URL at the same server, or the drop lands on a key no
 *  census reads and the stale doc survives. */
function invalidateLiveObjectInfo(ctx: ManageCtx): void {
  if (ctx.objectInfo !== undefined) return
  try {
    invalidateObjectInfo(resolveEngineBaseUrl())
  } catch (e) {
    // no endpoint configured — nothing was ever cached under a key
    void e
  }
}

// ── handler table (wall-scanned rows) ───────────────────────────────
const HANDLERS: Record<ManageAction, Handler> = {
  status: hStatus,
  logs: hLogs,
  search_models: hSearch,
  endpoint_set: hEndpointSet,
  list_extensions: hListExtensions,
  snapshot_list: hSnapshotList,
  install_extension: hInstallExtension,
  install_extension_url: hInstallExtensionUrl,
  download_model: hDownloadModel,
  provision_model: hProvisionModel,
  provision_runtime: hProvisionRuntime,
  acquire_weight: hAcquireWeight,
  acquire_retry: hAcquireRetry,
  acquire_discard: hAcquireDiscard,
  restart: hRestart,
  stop: hStop,
  launch: hLaunch,
  update: hUpdate,
  switch_version: hSwitchVersion,
  free: hFree,
  settle_stale: hSettleStale,
  snapshot_save: hSnapshotSave,
  snapshot_restore: hSnapshotRestore,
  lora_list: hLoraList,
  lora_install: hLoraInstall,
  lora_fetch: hLoraFetch,
  refmods_list: hRefmodsList,
  preflight: hPreflight,
};

function refusalDataFields(data: unknown): Partial<ManageEnvelope> {
  if (typeof data !== "object" || data === null) return {};
  const value = data as Record<string, unknown>;
  return {
    ...(typeof value["state"] === "string" ? { state: value["state"] } : {}),
    ...(typeof value["next_action"] === "string" ? { next_action: value["next_action"] } : {}),
    ...(typeof value["operation_id"] === "string" ? { operation_id: value["operation_id"] } : {}),
    ...(Array.isArray(value["operations"]) ? { operations: value["operations"] } : {}),
    ...(Array.isArray(value["items"]) ? { items: value["items"] } : {}),
    ...(Array.isArray(value["requested"]) ? { requested: value["requested"] as string[] } : {}),
    ...(Array.isArray(value["succeeded"]) ? { succeeded: value["succeeded"] as string[] } : {}),
    ...(Array.isArray(value["missed"]) ? { missed: value["missed"] as string[] } : {}),
    ...(Array.isArray(value["misses"]) ? { misses: value["misses"] as string[] } : {}),
    ...(typeof value["partial"] === "boolean" ? { partial: value["partial"] } : {}),
    ...(typeof value["restart_required"] === "boolean" ? { restart_required: value["restart_required"] } : {}),
  };
}

function refusalEnvelope(action: string, status: number, detail: string, data?: unknown): ManageEnvelope {
  return {
    action,
    ok: false,
    detail,
    status,
    code: "manage/refused",
    data,
    ...refusalDataFields(data),
  };
}

export async function dispatchManage(doc: unknown, ctx: ManageCtx, signal?: AbortSignal): Promise<[number, ManageEnvelope]> {
  const activeCtx = linkCallerSignal(ctx, signal ?? ctx.signal);
  throwIfAborted(activeCtx.signal);
  let req: Req;
  try {
    req = parseReq(doc);
  } catch (e) {
    const r = e as Refused;
    const action = doc !== null && typeof doc === "object" && !Array.isArray(doc)
      ? String((doc as Record<string, unknown>)["action"] ?? "?")
      : "?";
    return [r.code, refusalEnvelope(action, r.code, r.message, r.data)];
  }
  try {
    const response = await HANDLERS[req.action](req, activeCtx);
    throwIfAborted(activeCtx.signal);
    return response;
  } catch (e) {
    if (activeCtx.signal?.aborted === true) throw abortReason(activeCtx.signal);
    if (e instanceof Refused) {
      return [e.code, refusalEnvelope(req.action, e.code, e.message, e.data)];
    }
    if (e instanceof ManagerApiError) {
      const refused = mapManagerRefused(e, req.action);
      return [refused.code, refusalEnvelope(req.action, refused.code, refused.message, refused.data)];
    }
    const msg = e instanceof Error ? e.constructor.name + ": " + e.message : String(e);
    return [500, refusalEnvelope(req.action, 500, msg.slice(0, 300))];
  }
}
