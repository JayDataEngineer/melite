/**
 * @melite/harness-tools/doors — the HOST ROUTE plane of the melite
 * tool package (split 2026-09-10: "Fix the gap, I need this to
 * function like a server that accepts jobs and lumps them in the
 * queue").
 *
 * WHY THE SPLIT: cordis injects are ALL required — the runtime has no
 * optional-service marker (Inject.resolve normalizes every declared
 * name to a hard wait). The estate/sdk compositions boot with NO
 * webServer service, so a plugin that injects webServer can never
 * activate there — which left the TOOL plane (profile-agnostic, the
 * run doors melite_flow / run_status) hostage to a web-only service.
 * The two planes now live as two loader entries from one package:
 *
 *   infer-tools        src/index.ts   inject ['tools']          — every
 *                      profile, DSH's own headless included.
 *   infer-tools-doors  src/doors.ts   inject ['webServer','llm',
 *                      'tools'] — web profiles only (the editor ✦
 *                      buttons' same-origin doors); the estate patch
 *                      disables the row.
 *
 * The code is the door block of index.ts verbatim (2026-09-05 restore
 * + 2026-09-06 route law): /melite-tools/catalog serves the LIVE tool
 * schema + llm route list; /melite-tools/enhance is the ✦ Enhance
 * door (one-shot + agent-sweep forms). One execution core,
 * llm-complete.ts, shared with everything else.
 *
 * THE SEAT LAW (2026-12-04 — two presets carrying this row): the
 * host's route table is process-global (dsh-host-webserver's
 * register(): one Map per kind; a duplicate (kind, path) THROWS —
 * "route patterns are a composition-level contract"), while DSH
 * mounts every preset under its own scope and this row rides each
 * preset that declares it. A second mount threw on its first route
 * and the preset was marked broken. The routes now belong to a SEAT
 * keyed by the webServer SERVICE (cordis returns a fresh traceable
 * proxy of a Service on every read, so no two mounts see one object
 * — `[Symbol.for('cordis.original')]` is the identity they share):
 * the first mount registers, every mount joins through its own
 * effect, the first LIVE mount serves (its closures, its ✦
 * preference, its pending gate), and the last leave unregisters. A
 * genuine collision — another plugin owning a path — still throws,
 * and the rows already seated roll back.
 *
 * THE TOOL LIST IS SCOPE-FREE for the same reason: the web editor
 * serves every preset's sessions, so /melite-tools/catalog and the
 * MCP census the form-spec serve reads fold every live composition's
 * tools (liveToolSchemas — the host-global view plus each retained
 * preset revision's view). `tools.schemas()` with no scope is the
 * GLOBAL layer alone (dsh-tools' own callers pass scopeOf(ctx)); a
 * method read through the context proxy binds no caller scope.
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import Schema from '@deepseek-ai/schemastery'
import type { LlmStreamSeam } from './llm-complete.ts'
import { contentTypeForArtifact, segmentConfined, uploadKindOf } from '@melite/contracts/mediaKinds'
import { harnessEnhance, resolveHarnessRoutes, routeName } from './llm-complete.ts'
import { agenticSweep } from './enhance-agent.ts'
import { unsessionedAuxCallLog } from './aux-session-log.ts'
import type { AuxCallLog } from './aux-session-log.ts'
import {
  engineLorasListing,
  formSpecArm,
  formsArm,
  kindsDoorArm,
  bootFactsArm,
  modelCatalogArm,
  cardToolsArm,
} from './discovery.ts'
import { makeEstateRequest, seatFamilyForPath, type EstateMethod } from './estate.ts'
// The protocol refusal discrimination (the false-death fix,
// 2026-10-08): a seat's NAMED refusal is a 4xx answer about the
// CALLER's request — never the seat-absent 502.
import { remoteErrorOf } from '@deepseek-ai/dsh-typert-protocol'
// The /poser door's outbound seam — cordis's own HTTP primitive +
// engine base resolution (COMFYUI_URL / the endpoint config file):
// the same seam every other Layer-A→B call resolves through.
import { loadEndpointConfig, resolveEngineBaseUrl, sdkClient } from '@melite/comfyui-cordis'
import { LORA_BYTES_CAP } from '@melite/comfyui-cordis/user-loras'
import { buildSkillIndex, disclosureRoot } from '@melite/estate-queue'
import { agentFormDoc, agentCardFormDoc } from '@melite/engine-agent'
import { craftFormDoc } from '@melite/engine-craft'
// the SUBPATH import (not the bare barrel): formDoc's graph is
// schemastery-only — the barrel pulls mcp-engine's dsh-llm/dsh-tools
// d.ts into rolldown's declaration walk and the emit dies.
import { mcpFormDoc } from '@melite/engine-mcp/formDoc'

/** The tool-row shape, DERIVED from the contract's own signature
 *  (rolldown's dts emit chokes on cross-package type-only imports —
 *  the agent/craft precedent is value-only imports; this keeps the
 *  single-source law without a second declaration). */
type McpToolRows = Parameters<typeof mcpFormDoc>[0]['tools']

/** THE MODIFIER-PACK GRAMMAR, re-served (2026-11-15, the operator's
 *  LoRA-select law: "there is no reason we can't have a red if any
 *  lora mod across the entire melite system renders as freeform
 *  text"). The WEB wall that renders every lora seat needs the SAME
 *  table this door's form-spec serve reads — one table, two
 *  consumers, never a copy (discovery.ts's own doctrine, 022). */
export { MODIFIER_PACKS } from './discovery.ts'

export const inject = ['webServer', 'llm', 'tools']

/** Door config — same spelling as the tool plane's. */
export interface Config {
  /**
   * The card LLM preference (operator order: "muse-spark-1.3-contributor
   * i want to use over glm-5v-turbo"): the route the ✦ enhance door
   * prefers BETWEEN the caller's explicit llm and the host default
   * model. An ordered candidate, never a contract — a name absent
   * from the live list falls to the default arm (llm-complete's
   * resolution law). An explicit empty string disables the arm.
   */
  enhancePreference?: string
}

/** The validator twin of {@link Config} (2026-11-17, the doors
 *  audit's MINOR-3): a bare-plugin entry the loader mounts from a
 *  patch row must validate what cordis.yml delivers — an interface
 *  alone hides a wrong shape until first read (the index entry's
 *  V6 cure is the house pattern). */
export const Config: Schema<Config> = Schema.object({
  enhancePreference: Schema.string(),
})

/** The shipped default: the operator's named card model. */
export const DEFAULT_ENHANCE_PREFERENCE = 'muse-spark-1.3-contributor'

/** The tool row the doors read (dsh-tools' projected schema: name,
 *  description, parameters — the model-facing whitelist). */
type ToolSchemaRow = ReturnType<CtxView['tools']['schemas']>[number]

/** Every tool a live composition can call: the host-global view plus
 *  each retained preset revision's own view, deduplicated by name
 *  (first sighting wins — global before presets, presets in
 *  retention order). The one reader behind every serve that lists
 *  tools (the catalog, the MCP census): a list bound to one mount's
 *  scope is wrong on every mount. An absent agentPresets service
 *  folds to the global view alone.
 *  @param c - the door's context (the optional-service probe).
 *  @returns the folded rows, insertion-ordered. */
export function liveToolSchemas(c: CtxView): ToolSchemaRow[] {
  const rows = new Map<string, ToolSchemaRow>()
  const scopes: Array<object | undefined> = [undefined]
  for (const generation of presetGenerations(c)) scopes.push(generation.key)
  for (const scope of scopes) {
    for (const row of c.tools.schemas(scope)) {
      if (!rows.has(row.name)) rows.set(row.name, row)
    }
  }
  return [...rows.values()]
}

/** The seated MCP servers (folded LIVE from liveToolSchemas: every
 *  mcp__<server>__<tool> name contributes its server, whichever
 *  composition seats it; sorted for deterministic serving). Empty
 *  when none are seated — the census IS the truth, never a config
 *  copy. */
export function seatedMcpServers(c: CtxView): string[] {
  const servers = new Set<string>()
  for (const t of liveToolSchemas(c)) {
    // STRIP THE PREFIX, TAKE THE REMAINDER (the MCP audit's H6): the
    // split-by-count form dropped a server whose TOOL name contains
    // "__" (four parts) from the census while the executor still
    // composed it — so the picker omitted a tool the executor could
    // run. The wire name is `mcp__<server>__<tool>`; everything
    // after the first separator run is the tool.
    if (!t.name.startsWith(MCP_WIRE_PREFIX)) continue
    const rest = t.name.slice(MCP_WIRE_PREFIX.length)
    const cut = rest.indexOf('__')
    if (cut <= 0) continue
    servers.add(rest.slice(0, cut))
  }
  return [...servers].sort()
}

/** The wire prefix of an mcp tool name (the executor composes the
 *  same string — one spelling, here). */
const MCP_WIRE_PREFIX = 'mcp__' 

/** The prefix of an opted-in MCP engine id (the engines contract's
 *  own vocabulary: `mcp:<server>` — packages/engines/contract's
 *  ENGINE ID GRAMMAR; the seat's engineIdOk refuses a bare `mcp:`
 *  at registration, so it never reaches this census). */
const MCP_ENGINE_PREFIX = 'mcp:'

/** The raw opt-in read: the 'engines' seat's ids (null when the seat
 *  is absent, its ids face is not a function, or the read is not an
 *  array — the caller folds nothing on null). */
function probeMcpEngines(c: CtxView): string[] | null {
  const seat = c.get('engines') as { ids?: () => unknown } | undefined
  if (seat == null || typeof seat.ids !== 'function') return null
  const listed: unknown = seat.ids()
  if (!Array.isArray(listed)) return null
  return listed
    .filter((id): id is string => typeof id === 'string' && id.startsWith(MCP_ENGINE_PREFIX))
    .map((id) => id.slice(MCP_ENGINE_PREFIX.length))
    .sort()
}

/** The estate queue seat's state root (undefined when the seat is
 *  absent or names nothing — the doors row can mount without the
 *  estate): the skill census's selection rides the WRITER's root
 *  through it, the same identity the composition derives the drafts
 *  writer's storage tree from (the §8.3 reader/root orphan cure;
 *  buildSkillIndex owns the join). The probe never propagates. */
function probeQueueStateRoot(c: CtxView): string | undefined {
  const seat = c.get('queue') as { stateRoot?: unknown } | undefined
  if (seat == null || typeof seat.stateRoot !== 'string' || seat.stateRoot.length === 0) return undefined
  return seat.stateRoot
}

/** The OPTED-IN MCP servers (the estate's own engines seat: the
 *  config's mcpEngines field seats ids 'mcp:<server>' — the
 *  2026-10-12 operator law makes the MCP card EXPERIMENTAL OPT-IN,
 *  so /v1/forms + /v1/model-catalog fold the card on the estate's
 *  opt-in, NEVER on the ambient tools census: the operator's DSH
 *  lane always carries harness mcp__<server>__<tool> schemas, and
 *  ambient presence is not intent (error j2,
 *  dev_docs/ERRORS.md:86). The card's TILES (the MCPs plus-box —
 *  mcpToolsOf) and the per-server form-spec docs ride the ambient
 *  seatedMcpServers still: the spawned subagent is a DSH harness
 *  spawn, ambient servers are what it can actually be granted — only
 *  the card's PRESENCE is opt-in. The probe never propagates: a
 *  throw from get() or ids() folds nothing (the doors 200 with no
 *  card rather than 500 on a half-mounted seat). */
export function seatedMcpEngines(c: CtxView): string[] {
  try {
    return probeMcpEngines(c) ?? []
  } catch {
    // The opt-in probe never fails the discovery doors (get()
    // throwing on an unmounted lane, ids() throwing on a half-mounted
    // seat): absence folds nothing — error j2.
    return []
  }
}

/** One server's tool rows (the LIVE census for its form's options:
 *  bare tool names — the executor composes mcp__<server>__<tool>
 *  on the wire). */
export function mcpToolsOf(c: CtxView, server: string): McpToolRows {
  const prefix = `${MCP_WIRE_PREFIX}${server}__`
  return liveToolSchemas(c)
    .filter((t) => t.name.startsWith(prefix))
    .map((t) => ({
      value: t.name.slice(prefix.length),
      label: t.name.slice(prefix.length),
      tooltip: t.description,
    }))
}

/** Minimal structural view of the services the doors touch. */
interface CtxView {
  /** The documented optional-service probe (cordis-tutorial/
   *  03-services.md: skip inject, probe at the use site) — the typed
   *  replacement for the retired `as unknown as { get }` casts
   *  (F-2/F-4, 2026-11-05). */
  get(name: string): unknown
  effect(effect: () => void, label?: string): unknown
  /** The cordis logger (the door's unsessioned aux-call record voice). */
  logger: {
    warn(...args: unknown[]): void
  }
  llm: LlmStreamSeam
  registry: {
    values(): Iterable<{
      fibers: Iterable<{
        uid: number | null
        /** The fiber's lifecycle state (cordis FiberState, const
         *  enum values identical on both trains — 4.0.5 and 4.1.0
         *  fiber.ts: PENDING=0, LOADING=1, ACTIVE=2, FAILED=3,
         *  DISPOSED=4, UNLOADING=5). The activating census reads
         *  THIS, never the store member: 4.1.0's Fiber dropped
         *  `public store`, so a store read is undefined for every
         *  live fiber on that train — vacuous as an activating
         *  signal (the activating-read cure, 2026-11-18). */
        state: number
        inertia?: Promise<void>
        /** The fiber's own context — the preset-scope membership
         *  test reads its prototype chain against the agentPresets
         *  service's retained scope contexts. */
        ctx: object
      }>
    }>
  }
  tools: {
    /** The scoped view at `scope` (an opaque dsh-scope key — a preset
     *  revision's), or the host-global layer when omitted: dsh-tools'
     *  schemas(scope) READS its scope from the argument; a call
     *  through the context proxy binds no caller scope. */
    schemas(scope?: object): Array<{ name: string; description?: string; parameters?: unknown }>
  }
  webServer: {
    /** The host's bound port (the own-origin seam reads it live). */
    port: number
    register(route: {
      kind: 'exact' | 'prefix'
      path: string
      handler: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => void
    }): () => void
  }
}

/** THE PENDING GRACE (the 3088 brick, 2026-09-26 — live proof: a
 * fiber stuck mid-transition held the pending gate closed for 10
 * hours while every non-seat door served fine). "Still activating"
 * is a BOOT-RACE answer, but the state is cheap to observe and
 * GLOBAL: any ONE wedged fiber (a failed plugin-tree reload, a hung
 * MCP seat handshake) would brick every seat door forever. The
 * stamp starts when the state is first observed and clears when it
 * lifts; past ESTATE_PENDING_GRACE_MS the state is a WEDGE, not an
 * activation — the gate opens and the seat probe's own honest voice
 * answers (serve, or the missing-seat 502 naming the family). */
export const ESTATE_PENDING_GRACE_MS = 120_000
/** THE RE-ARM QUIET (li-l, the flap brick): a fiber cycling
 *  activating→ready→activating (the multi-host blender-seat
 *  collision, live proof 2026-10-10: three mcp_server.py children
 *  from three hosts, 3379 remounts in one log) reset the stamp to
 *  null on every momentary lift and held the gate closed FOREVER.
 *  The stamp now lifts only after a SUSTAINED quiet — flapping
 *  cannot extend the grace window. Exported for the re-arm wall
 *  (a later boot race gets a fresh window: doors.spec.ts). */
export const ESTATE_PENDING_REARM_MS = 10_000
/** The gate's stamp state (V5 cure, 2026-10-18: the stamps were
 *  module-scope — one dead mount's wedged window could hold a fresh
 *  mount's seat doors closed, and unload never lifted it). One
 *  record per apply; the closure owns it. Exported for the gate's
 *  unit judge: the door's 503/502 face cannot observe WHICH stamps
 *  survived a re-arm clear (a dead uid never answers again), so the
 *  stamp-map law rides the real function directly. */
export interface PendingGateStamps {
  pendingSince: number | null
  quietSince: number | null
  /** Per-fiber first-observed-activating stamps (uid → ms) and
   *  last-observed-idle stamps (uid → ms). A fiber activating
   *  continuously longer than the grace is PERMANENT — the
   *  tools/agentPresets s1 + pluginMarket s0 waiters the census
   *  showed on every boot (receipts/2026-10-23-estate-settle-gate.md
   *  §NOT COVERED) — and permanent waiters must not freeze the
   *  stamp: past the window they keep their honest probe voice,
   *  but a LATER genuine race (a re-mounted seat) still gets its
   *  OWN fresh grace. A fiber that lifts and re-trips inside the
   *  re-arm quiet keeps its ORIGINAL stamp (the li-l flap brick:
   *  3379 remounts must not extend the window — entries evaporate
   *  only after a SUSTAINED lift). Uids are registry-monotonic
   *  (never reused), and the sustained-quiet reset below drops
   *  ENDED lifecycles only (firstSeen keeps a still-activating
   *  waiter's original stamp; lastIdle clears whole — the 4.1.0
   *  storeless burn below), so the maps stay bounded by the
   *  live fibers a mount observes. */
  firstSeen: Map<number, number>
  lastIdle: Map<number, number>
}
/** The retained agent-preset revisions' scope contexts (the live
 *  agentPresets service's generations — dsh's instance-safe seam).
 *
 *  THE MODULE-INSTANCE TRAP (2026-10-26, live): the scope tag
 *  itself is a symbol PRIVATE to a dsh-scope module instance — the
 *  host's registry tags with ITS copy, and a plugin resolving
 *  another copy reads a different symbol and sees nothing. The
 *  service's retained generation objects carry the tagged scope
 *  CONTEXTS themselves, so membership is a plain prototype-chain
 *  test — no symbol, no module identity, true on every host.
 *
 *  @param c - the door's context (the optional-service probe).
 *  @returns the live scope contexts; an absent service (or one
 *  without generations) folds to an empty list — no exemption, the
 *  gate keeps its full sweep. */
/** One retained preset revision as the doors read it — the service's
 *  generation record: `scope.ctx` is the pending gate's membership
 *  handle, `key` the opaque dsh-scope key a tools view takes
 *  (liveToolSchemas). */
interface PresetGeneration {
  key?: object
  scope?: { ctx?: object }
}

/** The live agentPresets generations (the retained preset revisions).
 *  @param c - the door's context (the optional-service probe).
 *  @returns the generation records; an absent service folds to an
 *  empty list. */
function presetGenerations(c: CtxView): PresetGeneration[] {
  const service = c.get('agentPresets') as { generations?: { values?: () => Iterable<PresetGeneration> } & Iterable<PresetGeneration> } | undefined
  const generations = service?.generations
  if (generations === undefined) return []
  // the live service keeps a Map (key → generation): iterate its
  // VALUES; a plain iterable folds the same way
  const rows = typeof generations.values === 'function' ? generations.values() : generations
  return [...rows]
}

/** The retained agent-preset revisions' scope contexts — the
 *  membership half of {@link presetGenerations}. */
function presetScopeContexts(c: CtxView): object[] {
  const contexts: object[] = []
  for (const generation of presetGenerations(c)) {
    const ctx = generation.scope?.ctx
    if (ctx !== undefined) contexts.push(ctx)
  }
  return contexts
}

/** Does the estate still hold an activating seat fiber? The pending
 *  gate's own law function (fresh-window vs aged-answer arithmetic
 *  below). Exported for the gate's unit judge — the door's 503/502
 *  face cannot observe which stamp-map entries survived a re-arm
 *  clear (a dead uid never answers again), so the stamp law rides
 *  the real function directly.
 *  @param gate the per-apply stamp state (mutated: stamps, re-arm
 *   clear, idle reaping)
 *  @param c the ctx view the gate reads fibers from
 *  @returns the gate's FRESH-RACER answer: true while any seat
 *   fiber has been activating for less than the grace window —
 *   aged permanent waiters yield false (past their window they
 *   keep their honest probe voice, never the gate) */
export const estateStillActivating = (gate: PendingGateStamps, c: CtxView): boolean => {
  const now = Date.now()
  const presetScopes = presetScopeContexts(c)
  const activating = new Set<number>()
  for (const runtime of c.registry.values()) {
    for (const fiber of runtime.fibers) {
      // PRESET REVISIONS ARE NOT THE ESTATE'S BOOT: a fiber inside a
      // retained agent-preset scope owns its own activation
      // lifecycle. The live 2026-10-26 flap: a preset Loader row
      // cycling activating→quiet→activating every ~2min rode the
      // re-arm law (a sustained ≥10s quiet buys a fresh 120s
      // window) and held every seat door 503 estate/pending ~90%
      // of the time while the estate itself served 6-100ms in the
      // holes. The gate answers ONE question — is the ESTATE
      // composition (the lane's own seats) still activating — and
      // a preset revision's state is not that answer at any age.
      // THE ACTIVATING READ (2026-11-18, reference-audit round 2):
      // the signal is the fiber's lifecycle STATE — the cordis
      // FiberState const enum, identical on both trains the estate
      // serves (4.0.5 lockfile, 4.1.0 global train): a fiber still
      // PENDING (waiting on required services), LOADING (callback
      // running), or UNLOADING (a remount race mid-teardown) is
      // still activating; ACTIVE serves, FAILED answers its own
      // honest 502, and DISPOSED fibers are already excluded by the
      // uid guard. The PREVIOUS read — `store === undefined` — was
      // 4.0.5-truthful (store is assigned when the callback
      // completes) but VACUOUS on the 4.1.0 train: that Fiber
      // class dropped `public store`, so the property read returned
      // undefined for EVERY live fiber and the census collapsed to
      // "any non-preset fiber exists" (a lazy mount or remount
      // closed the seat doors 503 for the full grace window). The
      // state read measures the transition itself, not a property
      // ghost.
      if (fiber.uid !== null && (fiber.state === 0 /* FiberState.PENDING */ || fiber.state === 1 /* LOADING */ || fiber.state === 5 /* UNLOADING */ || fiber.inertia !== undefined)) {
        if (!presetScopes.some((scopeCtx) => Object.prototype.isPrototypeOf.call(scopeCtx, fiber.ctx))) activating.add(fiber.uid)
      }
    }
  }
  for (const uid of activating) {
    gate.lastIdle.delete(uid)
    if (!gate.firstSeen.has(uid)) gate.firstSeen.set(uid, now)
  }
  for (const [uid, idleSince] of gate.lastIdle) {
    if (!activating.has(uid) && now - idleSince >= ESTATE_PENDING_REARM_MS) {
      gate.lastIdle.delete(uid)
      gate.firstSeen.delete(uid)
    }
  }
  for (const uid of gate.firstSeen.keys()) {
    if (!activating.has(uid) && !gate.lastIdle.has(uid)) gate.lastIdle.set(uid, now)
  }
  // Fresh racers only: permanent waiters (activating longer than
  // the grace) are past their window — the probe's honest voice,
  // never the gate — and they lend no stamp to a newer race.
  let oldestFresh: number | null = null
  for (const uid of activating) {
    const since = gate.firstSeen.get(uid) ?? now
    if (now - since < ESTATE_PENDING_GRACE_MS && (oldestFresh === null || since < oldestFresh)) oldestFresh = since
  }
  if (oldestFresh === null) {
    if (gate.quietSince === null) gate.quietSince = Date.now()
    // only a SUSTAINED lift re-arms the grace window; a flap's
    // momentary lift does not. THE 4.1.0 STORELESS BRICK (live
    // 2026-11-18, global dsh 0.2.2-rc.4 → cordis 4.1.0): the boot
    // census measured 305 non-preset fibers under the old
    // store-undefined read — on that train the read is true of
    // EVERY live fiber (the 4.1.0 Fiber dropped `public store`),
    // so the figure counted the whole non-preset census, not only
    // never-completing waiters; the activating read is now
    // state-based (the cure above). The retention fact the clear
    // law rides is source-verified on both trains: fibers never
    // self-remove until disposal (runtime.fibers pushes at birth,
    // only the disposer removes), so a waiter whose transition
    // never completes stays in the census for the process's whole
    // life. The old wholesale clear read such retained waiters as
    // ended, so each sustained quiet wiped their aged stamps, the
    // next request re-stamped all of them fresh, and the seat
    // doors flapped 503 ~90% of every 2-minute cycle while the
    // estate served fine in the holes):
    // the clear drops only ENDED lifecycles — uids absent from the
    // activating census this pass. A waiter still activating keeps
    // its ORIGINAL stamp (the monotonic law three comments up — the
    // clear may never contradict it); a genuinely new mount still
    // births a fresh racer with a fresh window.
    if (gate.pendingSince !== null && Date.now() - gate.quietSince >= ESTATE_PENDING_REARM_MS) {
      gate.pendingSince = null
      for (const uid of [...gate.firstSeen.keys()]) {
        if (!activating.has(uid)) gate.firstSeen.delete(uid)
      }
      // lastIdle clears wholesale: the activating pass above already
      // deleted every activating uid from it, so only ended
      // lifecycles' idle stamps remain — there is no stamp worth
      // keeping in that map (firstSeen owns the monotonic law).
      gate.lastIdle.clear()
    }
    return false
  }
  gate.quietSince = null
  gate.pendingSince = oldestFresh
  return now - gate.pendingSince < ESTATE_PENDING_GRACE_MS
}

// ── THE POSER ARMS (2026-09-16 — estate verbs, never a proxy) ─────
//
// HISTORY: the retired gateway once TUNNELED /poser to a second
// process; the collapse (2026-09-10) deleted it silently and the
// anny/body-studio mesh preview died with "Failed to fetch mesh
// (anny): 404". A prefix mount that forwards another server's URL
// space is a PROXY — the operator's law forbids it outright. What
// stands instead: the mesh serves as ESTATE DATA through the /v1
// door, exactly like form-spec and model-catalog — typed arms with
// validated inputs, the engine called server-side through cordis
// httpCall (the browser renders in three.js client-side; only the
// data transits over the SDK wire). The vendor routes (ComfyUI PromptServer, Layer
// B): GET/POST /poser/skin/mesh, GET /poser/skin/identity-space,
// GET /poser/presets, POST /poser/render.

/** One estate poser arm: the door path, the engine path, the
 *  admitted methods, the outbound budget (mesh shaping and the
 *  render bake get the long tail). */
interface PoserArm {
  readonly doorPath: string
  readonly enginePath: string
  readonly methods: readonly string[]
  readonly timeoutMs: number
}

const POSER_ARMS: readonly PoserArm[] = [
  { doorPath: '/v1/poser/mesh', enginePath: '/poser/skin/mesh', methods: ['GET', 'POST'], timeoutMs: 120_000 },
  { doorPath: '/v1/poser/identity-space', enginePath: '/poser/skin/identity-space', methods: ['GET'], timeoutMs: 30_000 },
  { doorPath: '/v1/poser/presets', enginePath: '/poser/presets', methods: ['GET'], timeoutMs: 30_000 },
  { doorPath: '/v1/poser/render', enginePath: '/poser/render', methods: ['POST'], timeoutMs: 120_000 },
]

/** The poser arms' engine call: the SDK client's fetchApi to the
 *  resolved engine base, the door's JSON contract on every
 *  refusal. A JSON result serves through ok(); the render arm's
 *  PNG serves bytes raw. */
const poserEngineCall = (
  arm: PoserArm,
  search: string,
  body: Buffer | null,
  contentType: string,
  ok: (payload: unknown) => void,
  serveBytes: (status: number, bytes: Buffer) => void,
  fail: (status: number, payload: Record<string, unknown>) => void,
): void => {
  let base: string
  try {
    base = resolveEngineBaseUrl()
  } catch (error: unknown) {
    fail(502, { error: `poser: no comfyui endpoint (${error instanceof Error ? error.message : /* v8 ignore next -- resolveEngineBaseUrl throws Errors only (2026-09-16) */ String(error)})` })
    return
  }
  sdkClient(base).fetchApi(arm.enginePath + search, {
    method: body === null ? 'GET' : 'POST',
    // THE PLAIN-VIEW BODY (2026-11-05, the card-base test-tier
    // typecheck): fetchApi takes RequestInit — body: BodyInit — and
    // Buffer<ArrayBufferLike> is not BodyInit under the DOM lib
    // (the SDK's own host config never saw it; a DOM-typed consumer
    // did). The copy into a plain ArrayBuffer-backed view is the
    // wire-identical value with the type the door declares.
    body: body === null ? undefined : new Uint8Array(body),
    headers: { 'content-type': contentType },
    signal: AbortSignal.timeout(arm.timeoutMs),
  })
    .then(async (r) => {
      const ct: string = r.headers.get('content-type') ?? ''
      if (!ct.includes('json')) {
        serveBytes(r.status, Buffer.from(await r.arrayBuffer()))
        return
      }
      const text: string = await r.text()
      ok(text === '' ? {} : (JSON.parse(text) as unknown))
    })
    .catch((error: unknown) => fail(502, { error: `poser: engine unreachable (${error instanceof Error ? error.message : /* v8 ignore next -- the SDK rejects with Errors only (2026-09-16) */ String(error)})` }))
}

/** The estate lanes' error map (the false-death fix, 2026-10-08,
 *  corrected twice — the second critique caught bench/
 *  store-failed defaulting to 400 and ~20 codes classified
 *  only by silence): a day-long hunt read every 502 as a dead
 *  runs seat — the 502s were seat REFUSALS, wrong bodies and
 *  boot-settle races, on a healthy lane. A named protocol
 *  refusal means the seat ANSWERED — never the absent-seat
 *  502 — and the failure's own details ride in the body
 *  verbatim (loc, per-stage errors, the manage envelope's
 *  action/status/data). THE COMPLETE CLASS INVENTORY — every
 *  code declared by the protocol's seats is named below, none
 *  rides the default silently:
 *   - 400 caller-fault — body/shape/refusal voices: the runs/
 *     family (bad-envelope, draft-required, draft-malformed,
 *     draft-unknown, invalid-request, preview-scope,
 *     flow-compile, workflow-pin, card-compose) — ALL raised
 *     from CardArmError(400) voices; lane-input-missing (the
 *     named asset has no store copy — the request is
 *     unexecutable as sent; the body carries the fetch URL);
 *     bench bad-body/bad-wire/self-wire/dead-wire (shape
 *     refusals); draft bad-id/bad-patch/bad-stage-id/
 *     patch-unknown-keys; media/kind; gateway/bad-request;
 *     melite/skill-refused (the authored-skill writer's voice —
 *     the draft is the caller's to fix).
 *   - 404 not-found — runs/unknown-run, runs/run-unknown,
 *     bench/not-found, bench/stage-not-found,
 *     bench/wire-stage-not-found (a named thing absent),
 *     bench/nothing-to-undo (no live action matches the walk),
 *     draft/not-found, melite/skill-unknown (the authored-skill
 *     plane's read door).
 *   - 409 conflict — bench/cas-conflict (carries current_rev),
 *     bench/overwrite-required (the load's own overwrite law),
 *     bench/duplicate-stage.
 *   - 502 infra — the storage layer refused while the call was
 *     valid: bench/store-failed, draft/store-failed,
 *     draft/cannot-persist, media/no-seat, gateway/internal,
 *     gateway/cancelled.
 *   - manage/refused → the ENVELOPE's own details.status
 *     (the manage plane always sets one; a missing/garbage
 *     status is the SEAT's bug, not the caller's request —
 *     500, never 400).
 *  A code NOT in the table defaults to 400 — the honest class
 *  for an unknown future refusal (the seat answered; the body
 *  carries the code for discrimination), and every code the
 *  protocol declares today IS in the table. */
export const REFUSAL_STATUS_OF: Readonly<Record<string, number>> = {
  // 400 — the caller's own input (the seat answered; the draft or
  // the request is theirs to fix)
  'melite/skill-refused': 400,
  // 404 — a named thing is absent
  'runs/unknown-run': 404,
  'runs/run-unknown': 404,
  'bench/not-found': 404,
  'bench/stage-not-found': 404,
  'bench/wire-stage-not-found': 404,
  'bench/nothing-to-undo': 404,
  'draft/not-found': 404,
  // the authored-skill plane's read door (the id names nothing)
  'melite/skill-unknown': 404,
  // 409 — state conflicts
  'bench/cas-conflict': 409,
  'bench/overwrite-required': 409,
  'bench/duplicate-stage': 409,
  // 502 — the storage/infra layer refused while the call was valid
  'bench/store-failed': 502,
  'draft/store-failed': 502,
  'draft/cannot-persist': 502,
  'media/no-seat': 502,
  'gateway/internal': 502,
  'gateway/cancelled': 502,
}

/** One route row as {@link buildDoors} declares it — the host's
 *  register() contract verbatim; the seat registers each row as is. */
export type DoorRoute = Parameters<CtxView['webServer']['register']>[0]

/** One mount's contribution to the seat: its built doors (every mount
 *  builds the same routes in the same order) and its effective ✦
 *  preference — one process-global door cannot honor two. */
export interface DoorsMount {
  readonly routes: readonly DoorRoute[]
  readonly preference: string | undefined
}

/** The seat: the routes' process lifetime, which is no mount's. */
export interface DoorsSeat {
  /** the live mounts in join order; mounts[0] serves every request */
  mounts: DoorsMount[]
  /** the route disposers in registration order */
  readonly disposers: Array<() => void>
}

/** One seat per webServer service — keyed by the service BEHIND
 *  cordis's traceable proxies, weak so a retired host leaves no row. */
const seats = new WeakMap<object, DoorsSeat>()

/** cordis's own marker: a traceable proxy answers it with the
 *  wrapped instance (cordis lib/index.js `symbols.original`). */
const kCordisOriginal = Symbol.for('cordis.original')

/** The webServer's process identity: the service behind the per-access
 *  proxy (every read of a Service through a context is a NEW proxy —
 *  no two mounts see one object); a stand-in without the marker is its
 *  own key.
 *  @param c - the mounting context.
 *  @returns the key every mount of one host shares. */
export function webServerKeyOf(c: CtxView): object {
  const original: unknown = Reflect.get(c.webServer, kCordisOriginal)
  return typeof original === 'object' && original !== null ? original : c.webServer
}

/** The seat's dispatch: the first live mount's handler for the route
 *  at `index` answers (every mount builds the same routes in the same
 *  order, so the index is the path). With no live mount the door
 *  answers 503 — unreachable through the host (the last leave
 *  unregisters in the same synchronous step), kept as the honest voice
 *  for a request already dequeued.
 *  @param seat - the seat the route was registered under.
 *  @param index - the route's position in every mount's rows.
 *  @param req - the host request.
 *  @param res - the host response. */
export function serveDoor(seat: DoorsSeat, index: number, req: IncomingMessage, res: ServerResponse): void {
  const handler = seat.mounts[0]?.routes[index]?.handler
  if (handler === undefined) {
    const body = JSON.stringify({ error: 'melite-tools doors: no live mount' })
    res.writeHead(503, { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) })
    res.end(body)
    return
  }
  handler(req, res)
}

/** Seat a mount's doors at the host. The first mount registers every
 *  route (the dispatch rides each row); a later mount joins and
 *  registers nothing. A join whose ✦ preference differs from a seated
 *  mount's is warned — the serving mount's preference answers while it
 *  lives. A registration that throws (a genuine collision: another
 *  plugin owns a path) unregisters the rows already seated and
 *  rethrows: the host's composition contract stands.
 *  @param c - the mounting context (the effect owner).
 *  @param mount - the mount's built doors.
 *  @returns the leave: drops the mount; the LAST leave unregisters
 *   every route and retires the seat. */
export function joinDoors(c: CtxView, mount: DoorsMount): () => void {
  const key = webServerKeyOf(c)
  let seat = seats.get(key)
  if (seat === undefined) {
    const created: DoorsSeat = { mounts: [], disposers: [] }
    try {
      mount.routes.forEach((row, index) => {
        created.disposers.push(c.webServer.register({
          kind: row.kind,
          path: row.path,
          handler: (req: IncomingMessage, res: ServerResponse) => serveDoor(created, index, req, res),
        }))
      })
    } catch (error) {
      for (const dispose of created.disposers) dispose()
      throw error
    }
    seats.set(key, created)
    seat = created
  } else {
    const seated = seat.mounts.find((live) => live.preference !== mount.preference)
    if (seated !== undefined) {
      c.logger.warn(`melite-tools doors: mounts disagree on enhancePreference (seated "${seated.preference ?? '(disabled)'}", joining "${mount.preference ?? '(disabled)'}") — the serving mount's preference answers while it lives`)
    }
  }
  const joined = seat
  joined.mounts.push(mount)
  return () => {
    joined.mounts = joined.mounts.filter((live) => live !== mount)
    if (joined.mounts.length > 0) return
    for (const dispose of joined.disposers) dispose()
    seats.delete(key)
  }
}

/** The card LLM preference as configured, else the shipped default.
 *  An explicit empty string DISABLES the preference arm (the profile
 *  pins pure host-default behavior); unset rides the operator's
 *  default.
 *  @param cfg - the row's config. */
function preferenceOf(cfg: Config): string | undefined {
  if (cfg.enhancePreference !== undefined) {
    return cfg.enhancePreference.length > 0 ? cfg.enhancePreference : undefined
  }
  return DEFAULT_ENHANCE_PREFERENCE
}

export function apply(c: CtxView, config: Config = {}): void {
  const routes = buildDoors(c, config)
  c.effect(() => joinDoors(c, { routes, preference: preferenceOf(config) }), 'melite-tools: doors seat')
}

/** Build this mount's doors: every route row with its handlers closed
 *  over the mounting context (its pending gate, its ✦ preference, its
 *  logger). Pure construction — nothing is registered here; the seat
 *  ({@link joinDoors}) owns the host.
 *  @param c - the mounting context.
 *  @param config - the row's config.
 *  @returns the route rows in mount order (the seat's dispatch index). */
function buildDoors(c: CtxView, config: Config): DoorRoute[] {
  const routes: DoorRoute[] = []
  // R2b: the sweep rides the in-process seam (seats + door
  // listeners) — no origin, no port.

  // THE PENDING GRACE's stamps, per-mount (V5 cure): a fresh mount
  // starts with a clean window; unloading a mount drops its state
  // with the closure — never shared, never leaked.
  const pendingGate: PendingGateStamps = { pendingSince: null, quietSince: null, firstSeen: new Map(), lastIdle: new Map() }

  // The host default model, read LIVE (2026-09-06 — the door serves
  // the USER'S default, never first-breathing by registration order).
  // agentDefaultModel is the host's own service (settings → Models);
  // absent on an alien host → undefined → the core refuses loudly
  // (no llm named, no default) instead of walking. Never throws.
  const readDefaultLlm = (): string | undefined => {
    try {
      const svc = c.get('agentDefaultModel') as
        | { currentSelection?: () => { provider?: unknown; model?: unknown } }
        | null
        | undefined
      const sel = svc?.currentSelection?.()
      if (typeof sel?.provider === 'string' && typeof sel?.model === 'string') {
        return sel.provider + '/' + sel.model
      }
    } catch { /* no default service — loud refusal downstream, never a walk */ }
    return undefined
  }

  /** A signal that fires when the HTTP caller goes away (aborts or
   *  closes) — the fuse leg for long LLM sweeps (row 13). */
  const reqClosedSignal = (req: import('node:http').IncomingMessage): AbortSignal => {
    const ctrl = new AbortController()
    req.on('close', () => ctrl.abort())
    req.on('aborted', () => ctrl.abort())
    return ctrl.signal
  }

  const readBody = (req: import('node:http').IncomingMessage): Promise<Buffer> =>
    new Promise((resolve, reject) => {
      const chunks: Buffer[] = []
      req.on('data', (d?: Buffer) => { if (d) chunks.push(d) })
      req.on('end', () => resolve(Buffer.concat(chunks)))
      req.on('error', reject)
    })

  routes.push({
    kind: 'exact',
    path: '/melite-tools/catalog',
    handler: (_req, res) => {
      // llmRoutes is the LIVE route list (2026-09-06: the card's model
      // picker is populated from here — never a restated copy). Best
      // effort: a broken llm seam must not take the proof route down.
      // The tools ride liveToolSchemas: every live composition's
      // tools, never one mount's scope (THE SEAT LAW, header).
      const respondCatalog = (llmRoutes: string[]): void => {
        const body = JSON.stringify({
          tools: liveToolSchemas(c).map((s) => ({ name: s.name, description: s.description ?? '' })),
          llmRoutes,
        })
        res.writeHead(200, { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) })
        res.end(Buffer.from(body))
      }
      resolveHarnessRoutes(c.llm).then(
        (routes) => respondCatalog(routes.map(routeName)),
        () => respondCatalog([]),
      )
    },
  })

  // The door's own handler seat (IncomingMessage/ServerResponse —
  // the file's inline node:http idiom): `unknown` forced a cast at
  // every touch site, so the signature states the seat (2026-09-12).
  const enhanceHandler = (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse): void => {
      // THE DOOR'S EMISSION SEAT (conventions sweep drift ①): the ✦
      // press names no session on the wire and this door opens none —
      // the audit's documented-exception arm (registry row
      // gates-aux-model-call-session-log). The record rides the host
      // logger as one JSON line naming the exception, never a silent
      // skip; the completion core stamps purpose 'melite-enhance' on
      // the wire beside it.
      const doorLog: AuxCallLog = unsessionedAuxCallLog((line) => { c.logger.warn(line) })
      let ok = true
      const respond = (status: number, payload: unknown): void => {
        if (!ok) return
        ok = false
        res.writeHead(status, { 'content-type': 'application/json' })
        res.end(JSON.stringify(payload))
      }
      readBody(req).then((buf) => {
        // The 2026-09-06 "1:1 capture" block (user prompts appended
        // to /tmp/melite-enhance-capture.jsonl via a CJS require
        // that throws under ESM and was swallowed) is DELETED
        // (2026-09-10, deep-audit harness finding #9): a privacy
        // liability AND dead code — the require('node:fs') call
        // never resolved, so nothing was ever captured and the
        // "DELETED after" promise was unenforceable.
        let body: {
          system_prompt?: unknown; prompt?: unknown; temperature?: unknown;
          model?: unknown; llm?: unknown
        }
        try {
          body = JSON.parse(buf.toString('utf8')) as typeof body
        } catch {
          return respond(400, { error: 'body must be JSON: {system_prompt, prompt, temperature?, llm?} or {model, prompt, temperature?, llm?}' })
        }
        if (typeof body.prompt !== 'string' || body.prompt.length === 0) {
          return respond(400, { error: 'prompt is a required string' })
        }
        const temperature = typeof body.temperature === 'number' ? body.temperature : undefined
        // The caller's chosen harness route (2026-09-06: the card's
        // model picker — "provider/model" or an unambiguous bare
        // model). Absent = host default walk (previous behavior).
        // Validated against the LIVE list here so an unknown name is
        // a 400 naming the live routes, never a blind walk.
        const llmWant = typeof body.llm === 'string' && body.llm.length > 0 ? body.llm : undefined

        // NO WALK, NO FALLBACKS (queue lane law): one resolved route
        // or a loud failure. Explicit llm wins, else the host default.
        // Unknown explicit name → 400; stale default / dead route → 502.
        const mapEnhanceError = (err: unknown): void => {
          const msg = err instanceof Error ? err.message : String(err)
          if (msg.startsWith('enhance: unknown llm route')) {
            const namesDefault = llmWant !== undefined
              && msg.includes('"' + llmWant + '"')
            return respond(namesDefault ? 400 : 502, { error: msg })
          }
          return respond(502, { error: msg })
        }

        // AGENT SWEEP FORM: {model, prompt} → every declared field
        // enhanced, results keyed by field name (the ✦ Agent Enhance
        // button's wire). Multi-field models complete sequentially
        // (observed ~40s per field live) — the cap is generous, never
        // a mid-song cutoff.
        if (typeof body.model === 'string' && body.model.length > 0) {
          // Ledger row 13 (2026-09-10): the sweep deadline is FUSED
          // with the caller's connection — req.destroyed (client
          // abort/close) aborts the LLM legs too. The old detached
          // AbortSignal.timeout kept every field completion burning
          // after the ✦ button's fetch gave up. AbortSignal.any
          // composes both without either owning the other.
          const sweepSignal = AbortSignal.any([
            AbortSignal.timeout(600_000),
            reqClosedSignal(req),
          ])
          return agenticSweep(c, c.llm, {
            model: body.model,
            prompt: body.prompt,
            temperature,
            signal: sweepSignal,
            ...(llmWant !== undefined ? { llmWant } : {}),
            defaultLlm: readDefaultLlm(),
            preference: preferenceOf(config),
            log: doorLog,
          })
            .then((result) => respond(200, result))
            .catch(mapEnhanceError)
        }

        // ONE-SHOT FORM: the caller (the per-field ✦ button) supplies
        // the recipe directly — it comes from the form-spec SSOT.
        if (typeof body.system_prompt !== 'string' || body.system_prompt.length === 0) {
          return respond(400, { error: 'either model (agent sweep) or system_prompt (one-shot) is required' })
        }
        harnessEnhance(c.llm, {
          system: body.system_prompt,
          prompt: body.prompt,
          temperature,
          ...(llmWant !== undefined ? { llm: llmWant } : {}),
          log: doorLog,
        }, readDefaultLlm(), preferenceOf(config))
          .then((result) => respond(200, result))
          .catch(mapEnhanceError)
      }).catch((err: unknown) => respond(400, { error: `body read failed: ${err instanceof Error ? err.message : String(err)}` }))
  };
  routes.push({
    kind: 'exact',
    path: '/melite-tools/enhance',
    handler: enhanceHandler,
  })
  // THE 1:1 FLOW PORT'S PATH (2026-09-11): the editor card system's
  // per-field ✦ enhancer posted to /v1/llm/enhance — same handler,
  // second mount (the port's sources ride the old paths verbatim).
  routes.push({
    kind: 'exact',
    path: '/v1/llm/enhance',
    handler: enhanceHandler,
  })

  // ── THE UPLOADS RAIL + INPUT PREVIEW (2026-09-11, the 1:1 flow
  // port's media plane): the editor card system's uploadToEstate
  // contract — POST /v1/uploads {filename, data} writes the estate's
  // data/input tree and answers {path: "data/input/<name>"}; GET
  // /v1/assets/inputs/<name> serves those bytes for the img tags.
  // Containment law = the media route's own: one clean segment, no
  // dots-only, realpath inside the input dir, image types only.
  // ONE SEGMENT GRAMMAR (li-aq.3): the contracts' own — this
  // private charset was the same law re-spelled (RULE 10's find).
  // The DOORS add one local truth on top: an upload filename is a
  // SINGLE segment (no separators), which the media grammar rightly
  // does not judge (a path of many legal segments is legal); here
  // one name = one file. Plugin scope: the uploads rail and the
  // binary lora door judge by the same grammar.
  const SEG = (name: string): boolean =>
    !name.includes('/') && !name.includes('\\') && segmentConfined(name)
  {
    const INPUT_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])
    const inputDir = async (): Promise<string> => {
      const path = await import('node:path')
      const { resolveRepoRoot } = await import('@melite/comfyui-cordis')
      const dir = path.join(resolveRepoRoot(), 'data', 'input')
      const fs = await import('node:fs/promises')
      await fs.mkdir(dir, { recursive: true })
      return dir
    }
    routes.push({
      kind: 'exact',
      path: '/v1/uploads',
      handler: (req: IncomingMessage, res: ServerResponse) => {
        const fail = (code: number, err: string): void => {
          const body = JSON.stringify({ error: err })
          res.writeHead(code, { 'content-type': 'application/json' })
          res.end(body)
        }
        readBody(req).then(async (buf) => {
          // JSON.parse yields any; the assertion names the expected
          // envelope and the typeof guards below validate each field
          // (the any never escapes the guarded reads).
          let body: Record<string, unknown>
          try { body = JSON.parse(buf.toString('utf8')) as Record<string, unknown> } catch { return fail(400, 'body must be JSON') }
          const filename = typeof body?.filename === 'string' ? body.filename : ''
          const data = typeof body?.data === 'string' ? body.data : ''
          if (filename === '' || data === '') return fail(400, 'uploads: filename + data are required')
          if (!SEG(filename)) return fail(400, 'uploads: bad filename')
          // THE WHITELIST (the door's own law): ANY MEDIA family —
          // image, video, audio (the any-media law, operator
          // 2026-11-06: the mod seat takes any media kind and the
          // system handles the conversion) — plus the mesh wire
          // type's pair (2026-09-21, primitive ③).
          // THE ONE CLASSIFIER (operator burn 2026-11-27, verbatim:
          // "WHEN WE UPLOAD VOICE CLIPS IT IS THE SAME SYSTEM… QVOICE
          // NEEDS TO WORK THE SAME WAY. ONE SYSTEM"): the family is
          // the estate's own vocabulary answer — the filename's
          // extension first (mediaKinds.uploadKindOf), the declared
          // MIME second — never a MIME prefix list. A `.qvoice` picked
          // from the OS arrives as application/octet-stream (no
          // desktop MIME entry names it), and the old prefix-only
          // regex refused the estate's own voice container at this
          // door while the vocabulary had classified it audio since
          // 2026-10-15. The whitelist stays CLOSED: the vocabulary is
          // the closed set, and a name outside it that states no media
          // family still refuses.
          const b64 = /^data:([^;,]*);base64,(.+)$/.exec(data)
          if (b64 === null || uploadKindOf(filename, b64[1]!) === undefined) {
            return fail(400, 'uploads: only image / video / audio / glb / gltf upload')
          }
          const bytes = Buffer.from(b64[2]!, 'base64')
          const dir = await inputDir()
          const fs = await import('node:fs/promises')
          const path = await import('node:path')
          const file = path.join(dir, filename)
          // a realpath miss means the target doesn't exist yet — nothing to contain (the refusal needs both paths resolved)
          const [realFile, realDir] = await Promise.all([fs.realpath(file), fs.realpath(dir)].map(async (x) => x.catch(() => undefined)) as Promise<undefined | string>[])
          if (realFile !== undefined && realDir !== undefined && !realFile.startsWith(realDir + path.sep)) {
            return fail(400, 'uploads: path escapes the input dir')
          }
          await fs.writeFile(file, bytes)
          const out = JSON.stringify({ path: 'data/input/' + filename })
          res.writeHead(200, { 'content-type': 'application/json' })
          res.end(out)
        }).catch((e: unknown) => fail(500, 'uploads: ' + (e instanceof Error ? e.message : /* v8 ignore next -- fs throws Errors only (2026-09-12) */ String(e))))
      },
    })
    routes.push({
      kind: 'prefix',
      path: '/v1/assets/inputs',
      handler: (req: IncomingMessage, res: ServerResponse) => {
        const fail = (code: number, err: string): void => {
          const body = JSON.stringify({ error: err })
          res.writeHead(code, { 'content-type': 'application/json' })
          res.end(body)
        }
        void (async () => {
          const url = new URL(req.url ?? '/', 'http://melite.invalid')
          // DECODE, THEN JUDGE (the audit's GAP 2: this door sliced the
          // RAW pathname, so a staged `out 1.png` was unservable (404
          // for a file that exists) and a `%00` probe never reached the
          // grammar's NUL arm. Every sibling media door decodes per
          // segment before judging; this one now does too. A malformed
          // escape fails closed as a bad name.)
          let name: string
          try {
            name = decodeURIComponent(url.pathname.slice('/v1/assets/inputs/'.length))
          } catch {
            return fail(400, 'bad input name')
          }
          if (!SEG(name)) return fail(400, 'bad input name')
          const dir = await inputDir()
          const path = await import('node:path')
          const fs = await import('node:fs/promises')
          const file = path.join(dir, name)
          // a realpath miss is an absent input — the undefined fold becomes the 404 below
          const real = await fs.realpath(file).catch(() => undefined)
          const realDir = await fs.realpath(dir)
          if (real === undefined || !real.startsWith(realDir + path.sep)) return fail(404, 'no such input')
          const bytes = await fs.readFile(file)
          // the MIME answer is the LEAF's one spelling
          // (contentTypeForArtifact — mediaKinds.ts: the shared
          // table; this door owns no map of its own to drift). An
          // mp4 input preview answers video/mp4, never image/webp;
          // unknown extensions answer octet-stream (the table's
          // documented law, svg included).
          res.writeHead(200, { 'content-type': contentTypeForArtifact(name), 'content-length': String(bytes.byteLength) })
          res.end(bytes)
        })().catch((e: unknown) => fail(500, 'inputs: ' + (e instanceof Error ? e.message : /* v8 ignore next -- fs throws Errors only (2026-09-12) */ String(e))))
      },
    })
  }

  // ── THE BINARY LORA DOOR (2026-10-17, the transport cure): the
  // uploads rail's JSON arm rides base64 data URLs — a 200MB LoRA
  // costs a ~267MB string inside one JSON body (~2× peak memory
  // against the 512MB cap). This door takes the SAME file as RAW
  // octet-stream bytes: `POST /v1/uploads/lora?filename=<one
  // segment>&families=<ids>` — the browser's File streams straight
  // through, no base64 anywhere. The cap reads the DECLARED
  // content-length BEFORE the body is buffered (an oversize upload
  // is refused without ever allocating), and the loras dir is the
  // ONE shared spelling (`resolveEngineLorasDir` — the same function
  // the manage plane's lora arms read, so the doors cannot disagree).
  {
    routes.push({
      kind: 'exact',
      path: '/v1/uploads/lora',
      handler: (req: IncomingMessage, res: ServerResponse) => {
        const fail = (code: number, err: string): void => {
          const body = JSON.stringify({ error: err })
          res.writeHead(code, { 'content-type': 'application/json' })
          res.end(body)
        }
        void (async () => {
          if (req.method !== 'POST') return fail(405, 'the lora door takes POST (raw bytes)')
          const type = String(req.headers['content-type'] ?? '')
          if (!/^application\/octet-stream/i.test(type)) {
            return fail(415, 'the lora door takes application/octet-stream (raw bytes — no base64)')
          }
          const url = new URL(req.url ?? '/', 'http://melite.invalid')
          let filename: string
          try {
            filename = decodeURIComponent(url.searchParams.get('filename') ?? '')
          } catch {
            return fail(400, 'bad filename')
          }
          if (filename === '' || !SEG(filename)) return fail(400, 'the lora door needs a one-segment filename')
          const families = (url.searchParams.get('families') ?? '')
            .split(',').map((f) => f.trim()).filter((f) => f !== '')
          if (families.some((f) => !/^[a-z0-9][a-z0-9-]*$/i.test(f))) {
            return fail(400, 'families must be comma-separated family ids')
          }
          // THE OPERATOR'S DEFAULT STRENGTH (2026-11-15, the mods-plane
          // upload button): optional, finite, banded 0–2 — the same
          // band the controlnet strength slider declares (packs.ts
          // min(0).max(2)). Seated on the ROW, so the picker seed and
          // the compose-time unstated-strength default read ONE value.
          const strengthRaw = url.searchParams.get('strength')
          let default_strength = 1
          if (strengthRaw !== null && strengthRaw !== '') {
            const n = Number(strengthRaw)
            if (!Number.isFinite(n) || n < 0 || n > 2) {
              return fail(400, 'strength must be a finite number in 0–2 (the row default)')
            }
            default_strength = n
          }
          // THE DECLARED-LENGTH CAP, PRE-BUFFER: the refusal answers
          // before readBody allocates anything — a 600MB upload is
          // refused at the header, never held in memory. Chunked
          // bodies carry no declaration, so they cannot prove the
          // cap and are refused (the browser's fetch always declares).
          const declared = Number(req.headers['content-length'] ?? '')
          if (!Number.isFinite(declared) || declared <= 0) {
            return fail(411, 'the lora door needs a declared content-length (the cap is checked pre-read)')
          }
          if (declared > LORA_BYTES_CAP) {
            return fail(413, `the LoRA is over the ${Math.round(LORA_BYTES_CAP / (1024 * 1024))}MB door cap — copy it in from the machine instead (lora_install with a path)`)
          }
          // the dir resolves BEFORE the body is read — an undeclared
          // loras dir refuses without holding the upload's bytes
          const { resolveEngineLorasDir, installUserLoraBuffer, seatUserLoraRow } = await import('@melite/comfyui-cordis/user-loras')
          const { rearmLoraFlavors } = await import('@melite/comfyui-cordis')
          const root = resolveEngineLorasDir(loadEndpointConfig() as Record<string, unknown>)
          if (root === null) {
            return fail(502, 'the loras install dir is undeclared — set MELITE_COMFYUI_LORAS_DIR or the endpoint model_base_path (never guessed)')
          }
          // THE SHELF LAW (lora_fetch's own, the pixel-anim cure):
          // exactly one family lands under <loras>/<family>/ so the
          // tray (presence = row) serves it; zero or many land flat.
          // Every family id already passed the parser guard above —
          // the same regex on the same tokens; a second test here
          // could never fire (the 2026-12-04 coverage red was that
          // dead branch).
          const family = families.length === 1 ? families[0] : ''
          const dir = family !== '' ? root + '/' + family : root
          const bytes = await readBody(req)
          const landed = installUserLoraBuffer(filename, bytes, dir)
          if (!landed.ok) return fail(422, landed.reason)
          // LAND = SEATED: families stated → the row is WRITTEN and
          // the flavors re-armed; the picker serves it on the next
          // compose — no paste, no restart, no file edit
          const comboName = family !== '' ? family + '/' + landed.filename : landed.filename
          let row_seated = false
          let row_refusal = ''
          if (families.length > 0) {
            const seated = seatUserLoraRow({
              id: comboName,
              filename: comboName,
              families,
              label: landed.filename.replace(/\.[^.]+$/, ''),
              default_strength,
            })
            if (seated.ok) row_seated = true
            else row_refusal = seated.reason
          }
          const rearm = rearmLoraFlavors()
          const out = JSON.stringify({
            filename: comboName,
            bytes: landed.bytes,
            install_dir: dir,
            row_seated,
            ...(row_refusal !== '' ? { row_refusal } : {}),
            flavors: rearm,
            serves_now: row_seated || rearm.tray_rows > 0,
            // the pinned core's loras listing is mtime-live (it
            // re-stats the folder per read) — a landed weight file
            // composes without a reboot; restarts serve custom_nodes
            // (import-time), never weight files. NO next_action: no
            // manage verb follows a landed row (a fake one renders a
            // dead button); restart_required:false + the row carry
            // the cure
            restart_required: false,
            row: {
              id: comboName,
              filename: comboName,
              families,
              default_strength,
            },
          })
          res.writeHead(200, { 'content-type': 'application/json' })
          res.end(out)
        })().catch((e: unknown) => fail(500, 'lora door: ' + (e instanceof Error ? e.message : String(e))))
      },
    })
  }

  // ── THE /v1 PREFIX DOOR (2026-09-11 — production restore) ────────
  //
  // The editor's whole HTTP face died with the gateway (40b57f94):
  // /v1/form-spec, /v1/model-catalog, /v1/forms, /v1/kinds (the
  // discovery arms — derived LIVE in discovery.ts, referee-pinned
  // from the dead door) plus the seat lanes (flows/bench/runs/
  // manage/skills/load/ledger — makeEstateRequest's seats law).
  // ONE prefix mount serves both: discovery first, seats beneath,
  // 404/502 JSON otherwise (same body shape the dead door served).
  routes.push({
    kind: 'prefix',
    path: '/v1',
    handler: (req, res) => {
      // THE AUTH GATE (2026-10-04, the operator's "fix ALL blockers"):
      // /v1 carries run submission — an anonymous POST /v1/flows/start
      // queued GPU work. DSH's own carrier answers /api/* with 401
      // while this prefix answered an unauthenticated curl 200
      // (measured on the dev lane), so the run plane was the one door
      // with no fence.
      //
      // The gate is DSH's OWN seam, not an invention: ctx.connection's
      // requestRejection is Host/Origin first (403), browser-session
      // second (401) — packages/client/connection/src/rpc-host.ts.
      // Probed, never injected (the tutorial's documented pattern,
      // estate.ts's seats law): a lane with no browser carrier (the
      // SDK job server) keeps serving /v1,
      // and a lane that HAS one fences it with that lane's own
      // config. No melite-owned token scheme: DSH's note records the
      // decision that API tokens are not accepted on API paths.
      const connection = c.get('connection') as {
        requestRejection?: (request: { headers: unknown }) => number | undefined
      } | undefined
      // THE SEAM TAKES THE REQUEST, NOT ITS HEADERS (the 2026-10-04
      // audit's catch): ConnectionTrustRequest is `{ headers }`
      // (packages/client/connection/src/rpc.ts:98-101) and DSH's own
      // node caller passes the whole req
      // (packages/host/open-in-app/src/index.ts:186). Handing it
      // `req.headers` made request.headers undefined INSIDE
      // isTrustedApiRequest — a TypeError the web server caught as a
      // bare 400, so the gate broke /v1 instead of fencing it.
      // The try exists so a carrier that ever throws fails with a
      // NAMED body, never an empty 400.
      let rejection: number | undefined
      try {
        rejection = connection?.requestRejection?.({ headers: req.headers })
      } catch (e) {
        const message = 'connection/rejected: ' + (e instanceof Error ? e.message : String(e))
        res.writeHead(500, { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(message)) })
        res.end(Buffer.from(message))
        return
      }
      if (rejection !== undefined) {
        const body = JSON.stringify({
          error: 'connection/' + (rejection === 403 ? 'untrusted-request' : 'unauthenticated'),
          status: rejection,
        })
        res.writeHead(rejection, { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) })
        res.end(Buffer.from(body))
        return
      }
      const ok = (payload: unknown): void => {
        const body = JSON.stringify(payload)
        res.writeHead(200, { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) })
        res.end(Buffer.from(body))
      }
      const fail = (status: number, payload: Record<string, unknown>): void => {
        const body = JSON.stringify(payload)
        res.writeHead(status, { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(body)) })
        res.end(Buffer.from(body))
      }
      const failEstate = (error: unknown): void => {
        const remote = remoteErrorOf(error)
        const message = error instanceof Error ? error.message : String(error)
        if (remote !== undefined) {
          let status = REFUSAL_STATUS_OF[remote.code] ?? 400
          const details: unknown = remote.details
          // details FIRST — ours win on a key collision (a details
          // row carrying its own error/code never masks the protocol's)
          const body: Record<string, unknown> = {}
          if (typeof details === 'object' && details !== null) {
            Object.assign(body, details as Record<string, unknown>)
          }
          body['error'] = message
          body['code'] = remote.code
          if (remote.code === 'manage/refused') {
            // The envelope's own status IS the answer (the manage
            // plane always sets one: 4xx voices, 503 engine-down,
            // 500 its own bugs). A missing/garbage status is the
            // SEAT's bug — 500, never attributed to the caller.
            const envelopeStatus = (details as { status?: unknown } | undefined)?.status
            status = typeof envelopeStatus === 'number' && Number.isInteger(envelopeStatus) && envelopeStatus >= 400 && envelopeStatus <= 599
              ? envelopeStatus
              : 500
          }
          fail(status, body)
          return
        }
        fail(502, { error: message })
      }
      // Discovery arms are GET; seat lanes carry bodies on POST and
      // PATCH (bench verbs ride POST, the drafts stage patch rides
      // PATCH — a body-carrying method the front must read, never
      // drop).
      // CALLER-GONE LAW: bind to the RESPONSE's premature close
      // (res 'close' before writableEnded), never req 'close' — a
      // POST's message-complete fires req 'close' the moment the
      // body stream is consumed, aborting the seat mid-call.
      const callerGone = new AbortController()
      res.on('close', () => {
        if (!res.writableEnded) callerGone.abort()
      })
      const signal = callerGone.signal

      // Discovery arms (live derivation — discovery.ts; async — the
      // card defs boot is a promise).
      const serve = (): void => {
        // The URL parse rides INSIDE the try (2026-09-12 fix: an
        // unparseable url used to throw synchronously out of the
        // handler — a host-level crash — instead of the door's 500).
        let path: string
        let method: EstateMethod
        let url: URL
        try {
          url = new URL(req.url ?? '/', 'http://localhost')
          path = url.pathname
          method = (req.method ?? 'GET').toUpperCase() as EstateMethod
          if (method === 'GET' && path === '/v1/card-tools') {
            return void cardToolsArm().then(ok, (e: unknown) => fail(500, { error: `discovery door: ${e instanceof Error ? e.message : String(e)}` }))
          }
          if (method === 'GET' && path === '/v1/boot-facts') {
            // THE STALENESS SIGNAL (HMR audit 009 F2): prime times
            // vs on-disk truths — visibility, never a crash. The
            // registry rides the fiber's own provider mount.
            const registry = (c as { cardRegistry?: Parameters<typeof bootFactsArm>[0] }).cardRegistry
            return void Promise.resolve(bootFactsArm(registry)).then(ok, (e: unknown) => fail(500, { error: `discovery door: ${e instanceof Error ? e.message : String(e)}` }))
          }
          if (method === 'GET' && path === '/v1/model-catalog') {
            // THE OPT-IN FOLD (error j2): the catalog row folds on the
            // estate's engines opt-in, never the ambient tools census.
            return void modelCatalogArm(seatedMcpEngines(c)).then(ok, (e: unknown) => fail(500, { error: `discovery door: ${e instanceof Error ? e.message : String(e)}` }))
          }
          if (method === 'GET' && path === '/v1/forms') {
            // THE OPT-IN FOLD (error j2): same law as the catalog row
            // above — one census, two doors.
            return void formsArm(seatedMcpEngines(c)).then(ok, (e: unknown) => fail(500, { error: `discovery door: ${e instanceof Error ? e.message : String(e)}` }))
          }
          if (method === 'GET' && path === '/v1/kinds') {
            return void kindsDoorArm().then(ok, (e: unknown) => fail(500, { error: `discovery door: ${e instanceof Error ? e.message : String(e)}` }))
          }
          // THE POSER ARMS (estate verbs — the mesh data the
          // in-browser three.js viewers render; see the module
          // block above for the never-a-proxy law)
          const poserArm = POSER_ARMS.find((a) => a.doorPath === path)
          if (poserArm !== undefined) {
            if (!poserArm.methods.includes(method)) {
              return void fail(405, { error: `poser: ${method} not allowed on ${path}`, allow: poserArm.methods.join(', ') })
            }
            // identity_model is the mesh arms' one required input
            // (validated HERE — the arm owns its inputs, never a
            // verbatim forward): GET arms carry it in the query,
            // POST arms validate their parsed body below.
            if (method === 'GET' && poserArm.doorPath !== '/v1/poser/presets') {
              const model = url.searchParams.get('identity_model') ?? ''
              if (model.length === 0) {
                return void fail(400, { error: 'poser: the identity_model query parameter is required' })
              }
            }
            const serveBytes = (status: number, bytes: Buffer): void => {
              res.writeHead(status, { 'content-type': 'application/octet-stream', 'content-length': String(bytes.byteLength) })
              res.end(bytes)
            }
            if (method === 'POST') {
              readBody(req).then((buf) => {
                let parsed: Record<string, unknown> = {}
                try {
                  parsed = buf.length > 0 ? JSON.parse(buf.toString('utf8')) as Record<string, unknown> : {}
                } catch {
                  return void fail(400, { error: 'poser: body must be JSON' })
                }
                if (poserArm.doorPath === '/v1/poser/mesh' && (typeof parsed['identity_model'] !== 'string' || parsed['identity_model'].length === 0)) {
                  return void fail(400, { error: 'poser: identity_model (string) is required in the body' })
                }
                const ct = (Array.isArray(req.headers['content-type']) ? req.headers['content-type'][0] : req.headers['content-type']) ?? 'application/json'
                poserEngineCall(poserArm, url.search, buf, ct, ok, serveBytes, fail)
              }).catch((error: unknown) => fail(400, { error: `poser: body read failed (${error instanceof Error ? error.message : String(error)})` }))
              return
            }
            poserEngineCall(poserArm, url.search, null, 'application/json', ok, serveBytes, fail)
            return
          }
          if (method === 'GET' && path === '/v1/form-spec') {
            const model = url.searchParams.get('model') ?? ''
            if (model.length === 0) {
              return fail(400, { error: 'form-spec: the model query parameter is required' })
            }
            // THE ENGINE DOCS (stroke 66/69 — the card-seam
            // generalization): each seated engine serves its own
            // form doc from its DECLARED contract. AGENT's census is
            // built per request off the tools seat's CURRENT schemas
            // (the seated MCP servers) and the skill index — LIVE,
            // never static.
            const servers = [...seatedMcpServers(c)]
            // THE NO-DUMP LAW rides here too: the census NEVER lists
            // skill rows. The spawn config's Skills box serves the
            // BINDING VOCABULARY's entrance docs (model:<mid> /
            // card:<cname>) — the rows an agent may reference when
            // configuring a subagent; leaf skill ids are learned from
            // the owning surface (melite_load), never enumerated.
            const skillCensus = () => {
              // ONE ROOT (the §8.3 orphan cure): the selection rides
              // the queue seat's state root — the writer's own
              // identity — when the estate is mounted on this lane;
              // the repo-relative fallback stands seat-less (no seat,
              // no writer).
              const idx = buildSkillIndex(disclosureRoot(), probeQueueStateRoot(c)) as {
                families: Array<{ id: string; entrance: string | null }>;
                cards: Array<{ id: string; entrance: string | null }>;
              }
              return [
                ...idx.families.flatMap((f) => f.entrance === null ? [] : [{ value: f.entrance, label: f.id }]),
                ...idx.cards.flatMap((c2) => c2.entrance === null ? [] : [{ value: c2.entrance, label: c2.id }]),
              ]
            }
            const mcpCensus = servers.map((v) => ({ value: v, label: v }))
            const engineDocs = new Map<string, () => Record<string, unknown>>([
              ['agent', () => agentFormDoc({ mcps: mcpCensus, skills: skillCensus() })],
              ['craft', () => craftFormDoc()],
            ])
            // THE GENERIC MCP CARD (operator 2026-09-21: ALWAYS spawn
            // a standalone DSH subagent — the configuration is the
            // MCP tools to provide, the inputs, the prompts): the
            // bare key 'mcp' serves the AGENT card doc; each
            // mcp:<server> serves its OWN direct-call doc with its
            // OWN live census (the lane flow-composed rows and the
            // spawned subagent's own tools ride).
            if (servers.length > 0) {
              engineDocs.set('mcp', () => agentCardFormDoc({ mcps: mcpCensus, skills: skillCensus() }))
            }
            for (const server of servers) {
              engineDocs.set(`mcp:${server}`, () => mcpFormDoc({
                server,
                tools: mcpToolsOf(c, server),
                servers,
              }))
            }
            // THE MODS-BUCKET UNION (operator order 2026-11-09): the
            // live engine listing fires CONCURRENTLY with the serve
            // and the form-spec arm awaits it — a fetched lora shows
            // in the picker with no DECL edit; an unreachable engine
            // serves the DECL rows alone (honest-absent).
            return void formSpecArm(model, engineDocs, engineLorasListing()).then((spec) => {
              if (spec === null) {
                return fail(404, { error: `form-spec: '${model}' does not resolve (unknown, unoffered, or retired)` })
              }
              return ok(spec)
            }, (e: unknown) => fail(500, { error: `discovery door: ${e instanceof Error ? e.message : String(e)}` }))
          }
        } catch (error: unknown) {
          return fail(500, { error: `discovery door: ${error instanceof Error ? error.message : /* v8 ignore next -- the try body throws Errors only (URL/arms are sync-Error sites, 2026-09-12) */ String(error)}` })
        }

        // Seat lanes — makeEstateRequest's law (a lane with no seat
        // is a hard error naming the migration, never a silent empty).
        // THE QUERY RIDES (stroke 79): `path` above is pathname-only
        // (the door's own route matching) — the seat lane needs the
        // FULL target, query included (/v1/load?inference_type=card
        // arrived at the registry as '' — the params dropped at this
        // seam, the tools never noticed because they call the seats
        // in-process).
        const pathWithQuery = url.pathname + url.search
        if (seatFamilyForPath(path).probeNames.length > 0 && estateStillActivating(pendingGate, c)) {
          return fail(503, {
            error: 'estate composition is still activating',
            code: 'estate/pending',
            pending: true,
          } as const)
        }
        const request = makeEstateRequest(c)
        // THE PATCH BODY LAW (2026-11-01, the settled-run e2e red):
        // PATCH /v1/flows/drafts/:id/stages/:stage carries the patch in
        // its body — the front used to read bodies on POST only, so
        // every HTTP PATCH rode body=undefined into the seat and died
        // as 'draft stage patch needs a JSON body' (502). The seat
        // lanes serve GET/POST/PATCH only; both body methods read here.
        if (method === 'POST' || method === 'PATCH') {
          readBody(req).then((buf) => {
            let body: unknown
            try {
              body = buf.length > 0 ? JSON.parse(buf.toString('utf8')) : {}
            } catch {
              return fail(400, { error: 'body must be JSON' })
            }
            // SHAPE GATE (schema-strictness fix 6, 2026-10-01): this
            // arm forwarded ANY parsed JSON verbatim — a POST body of
            // `42`, `"x"`, or `[1,2]` rode straight into the seat.
            // Field-level law belongs to each seat (it throws its own
            // named errors); the OBJECT shape is the seam this door
            // owns — every body-carrying /v1 verb takes a record body.
            if (body === null || typeof body !== 'object' || Array.isArray(body)) {
              return fail(400, { error: `seat lane: ${method} ${path} needs a JSON object body (got ${body === null ? 'null' : Array.isArray(body) ? 'an array' : `a ${typeof body}`})` })
            }
            request(method, pathWithQuery, body, signal, 120_000)
              .then((value) => ok(value))
              .catch(failEstate)
          }).catch((error: unknown) => fail(400, { error: `body read failed: ${error instanceof Error ? error.message : String(error)}` }))
          return
        }
        request(method, pathWithQuery, undefined, signal, 120_000)
          .then((value) => ok(value))
          .catch(failEstate)
      }
      return serve()
    },
  })
  return routes

// THE /POSER PREFIX MOUNT IS DELETED (the operator's law, 2026-09-16:
  // NO PROXIES — no prefix passthrough of another server's URL space.
  // The poser routes serve as ESTATE ARMS under /v1 below, the same
  // door every client verb rides.)

}
