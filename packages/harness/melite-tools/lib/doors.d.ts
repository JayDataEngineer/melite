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
import type { IncomingMessage, ServerResponse } from 'node:http';
import Schema from '@deepseek-ai/schemastery';
import type { LlmStreamSeam } from './llm-complete.js';
import { mcpFormDoc } from '@melite/engine-mcp/formDoc';
/** The tool-row shape, DERIVED from the contract's own signature
 *  (rolldown's dts emit chokes on cross-package type-only imports —
 *  the agent/craft precedent is value-only imports; this keeps the
 *  single-source law without a second declaration). */
type McpToolRows = Parameters<typeof mcpFormDoc>[0]['tools'];
/** THE MODIFIER-PACK GRAMMAR, re-served (2026-11-15, the operator's
 *  LoRA-select law: "there is no reason we can't have a red if any
 *  lora mod across the entire melite system renders as freeform
 *  text"). The WEB wall that renders every lora seat needs the SAME
 *  table this door's form-spec serve reads — one table, two
 *  consumers, never a copy (discovery.ts's own doctrine, 022). */
export { MODIFIER_PACKS } from './discovery.js';
export declare const inject: string[];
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
    enhancePreference?: string;
}
/** The validator twin of {@link Config} (2026-11-17, the doors
 *  audit's MINOR-3): a bare-plugin entry the loader mounts from a
 *  patch row must validate what cordis.yml delivers — an interface
 *  alone hides a wrong shape until first read (the index entry's
 *  V6 cure is the house pattern). */
export declare const Config: Schema<Config>;
/** The shipped default: the operator's named card model. */
export declare const DEFAULT_ENHANCE_PREFERENCE = "muse-spark-1.3-contributor";
/** The tool row the doors read (dsh-tools' projected schema: name,
 *  description, parameters — the model-facing whitelist). */
type ToolSchemaRow = ReturnType<CtxView['tools']['schemas']>[number];
/** Every tool a live composition can call: the host-global view plus
 *  each retained preset revision's own view, deduplicated by name
 *  (first sighting wins — global before presets, presets in
 *  retention order). The one reader behind every serve that lists
 *  tools (the catalog, the MCP census): a list bound to one mount's
 *  scope is wrong on every mount. An absent agentPresets service
 *  folds to the global view alone.
 *  @param c - the door's context (the optional-service probe).
 *  @returns the folded rows, insertion-ordered. */
export declare function liveToolSchemas(c: CtxView): ToolSchemaRow[];
/** The seated MCP servers (folded LIVE from liveToolSchemas: every
 *  mcp__<server>__<tool> name contributes its server, whichever
 *  composition seats it; sorted for deterministic serving). Empty
 *  when none are seated — the census IS the truth, never a config
 *  copy. */
export declare function seatedMcpServers(c: CtxView): string[];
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
export declare function seatedMcpEngines(c: CtxView): string[];
/** One server's tool rows (the LIVE census for its form's options:
 *  bare tool names — the executor composes mcp__<server>__<tool>
 *  on the wire). */
export declare function mcpToolsOf(c: CtxView, server: string): McpToolRows;
/** Minimal structural view of the services the doors touch. */
interface CtxView {
    /** The documented optional-service probe (cordis-tutorial/
     *  03-services.md: skip inject, probe at the use site) — the typed
     *  replacement for the retired `as unknown as { get }` casts
     *  (F-2/F-4, 2026-11-05). */
    get(name: string): unknown;
    effect(effect: () => void, label?: string): unknown;
    /** The cordis logger (the door's unsessioned aux-call record voice). */
    logger: {
        warn(...args: unknown[]): void;
    };
    llm: LlmStreamSeam;
    registry: {
        values(): Iterable<{
            fibers: Iterable<{
                uid: number | null;
                /** The fiber's lifecycle state (cordis FiberState, const
                 *  enum values identical on both trains — 4.0.5 and 4.1.0
                 *  fiber.ts: PENDING=0, LOADING=1, ACTIVE=2, FAILED=3,
                 *  DISPOSED=4, UNLOADING=5). The activating census reads
                 *  THIS, never the store member: 4.1.0's Fiber dropped
                 *  `public store`, so a store read is undefined for every
                 *  live fiber on that train — vacuous as an activating
                 *  signal (the activating-read cure, 2026-11-18). */
                state: number;
                inertia?: Promise<void>;
                /** The fiber's own context — the preset-scope membership
                 *  test reads its prototype chain against the agentPresets
                 *  service's retained scope contexts. */
                ctx: object;
            }>;
        }>;
    };
    tools: {
        /** The scoped view at `scope` (an opaque dsh-scope key — a preset
         *  revision's), or the host-global layer when omitted: dsh-tools'
         *  schemas(scope) READS its scope from the argument; a call
         *  through the context proxy binds no caller scope. */
        schemas(scope?: object): Array<{
            name: string;
            description?: string;
            parameters?: unknown;
        }>;
    };
    webServer: {
        /** The host's bound port (the own-origin seam reads it live). */
        port: number;
        register(route: {
            kind: 'exact' | 'prefix';
            path: string;
            handler: (req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => void;
        }): () => void;
    };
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
export declare const ESTATE_PENDING_GRACE_MS = 120000;
/** THE RE-ARM QUIET (li-l, the flap brick): a fiber cycling
 *  activating→ready→activating (the multi-host blender-seat
 *  collision, live proof 2026-10-10: three mcp_server.py children
 *  from three hosts, 3379 remounts in one log) reset the stamp to
 *  null on every momentary lift and held the gate closed FOREVER.
 *  The stamp now lifts only after a SUSTAINED quiet — flapping
 *  cannot extend the grace window. Exported for the re-arm wall
 *  (a later boot race gets a fresh window: doors.spec.ts). */
export declare const ESTATE_PENDING_REARM_MS = 10000;
/** The gate's stamp state (V5 cure, 2026-10-18: the stamps were
 *  module-scope — one dead mount's wedged window could hold a fresh
 *  mount's seat doors closed, and unload never lifted it). One
 *  record per apply; the closure owns it. Exported for the gate's
 *  unit judge: the door's 503/502 face cannot observe WHICH stamps
 *  survived a re-arm clear (a dead uid never answers again), so the
 *  stamp-map law rides the real function directly. */
export interface PendingGateStamps {
    pendingSince: number | null;
    quietSince: number | null;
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
    firstSeen: Map<number, number>;
    lastIdle: Map<number, number>;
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
export declare const estateStillActivating: (gate: PendingGateStamps, c: CtxView) => boolean;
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
export declare const REFUSAL_STATUS_OF: Readonly<Record<string, number>>;
/** One route row as {@link buildDoors} declares it — the host's
 *  register() contract verbatim; the seat registers each row as is. */
export type DoorRoute = Parameters<CtxView['webServer']['register']>[0];
/** One mount's contribution to the seat: its built doors (every mount
 *  builds the same routes in the same order) and its effective ✦
 *  preference — one process-global door cannot honor two. */
export interface DoorsMount {
    readonly routes: readonly DoorRoute[];
    readonly preference: string | undefined;
}
/** The seat: the routes' process lifetime, which is no mount's. */
export interface DoorsSeat {
    /** the live mounts in join order; mounts[0] serves every request */
    mounts: DoorsMount[];
    /** the route disposers in registration order */
    readonly disposers: Array<() => void>;
}
/** The webServer's process identity: the service behind the per-access
 *  proxy (every read of a Service through a context is a NEW proxy —
 *  no two mounts see one object); a stand-in without the marker is its
 *  own key.
 *  @param c - the mounting context.
 *  @returns the key every mount of one host shares. */
export declare function webServerKeyOf(c: CtxView): object;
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
export declare function serveDoor(seat: DoorsSeat, index: number, req: IncomingMessage, res: ServerResponse): void;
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
export declare function joinDoors(c: CtxView, mount: DoorsMount): () => void;
export declare function apply(c: CtxView, config?: Config): void;
//# sourceMappingURL=doors.d.ts.map
