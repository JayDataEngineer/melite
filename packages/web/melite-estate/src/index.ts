// index.ts — the estate bundle's host row.
//
// DSH is the only web app. This row mounts the estate's engine tier
// INTO the DSH host as child plugins — the loader's own composition
// mechanism (ctx.plugin).
//
// THE GATEWAY KILL (2026-09-10): the gateway is dead (operator
// order — the gateway package as an app made 1:1 DSH impossible).
// Every gateway row this bundle used to mount (error service, all
// doors, queue rows, the wire remotes, the lane root) is GONE with
// it. What remains is the engine tier the rebuild rides on; the
// domain remotes land here as they are rebuilt DSH-native.
//
//
// Erasable-syntax TS only: no enums, `import type` for types, bare
// package specifiers only.

import type { Context } from "@deepseek-ai/cordis";
import Schema from "@deepseek-ai/schemastery";
import type { Fiber, Plugin } from "@deepseek-ai/cordis";

// The families provider (service + every family plugin, stroke 4):
// the runs doors' compose-at-expansion reads ctx.get("models"), so
// the seat must carry the booted table — a bare service mount
// registers zero families and every family stage refuses
// "registered: none" (the 3088 commission's catch, 2026-10-10).
import { modelsCensusGate, modelsProvider } from "@melite/comfyui-cordis/catalog-registry";
import { whenModelsArmed } from "@melite/comfyui-cordis/models-service";
// The subprocess seat's provider (the row below rides it — see the
// rows comment).
import LocalSubprocessRuntime from "@deepseek-ai/dsh-subprocess-local";
import comfyuiHost from "@melite/comfyui-cordis/comfyui-host";
// The wiring doc service: engine state the compose, run, and
// adapter seats share. Mounted BEFORE the host and the engines
// adapter so every submit reads the same census from first arm.
import comfyuiWiring from "@melite/comfyui-cordis/comfyui-wiring";
// The engine-generics seam (stroke 53): the 'engines' seat first
// (one registry every engine provider registers into), then the
// ComfyUI adapter (engine id 'comfyui' — merged-submit law inside;
// the runs lane resolves through the seat). MCP engines register
// as 'mcp:<server>' rows next.
import enginesContract from "@melite/engine-contract";
import comfyuiEngine from "@melite/comfyui-cordis/comfyui-engine";
// Stroke 54: the MCP lane. The engine provider (mcp:<server>
// executors riding the tools runtime) — the RUNS-plane half, gated
// by MELITE_MCP_ENGINES (audit 008 M10: no production flow declares
// an mcp: stage; the seat announces its OFF state and mounts
// nothing).
// THE BLENDER SEAT LEFT THIS ROW (operator ruling 2026-10-04,
// audit 008 M12/M14): melite seats no MCP server of its own. The
// dsh-mcp-client row and the vendored melite-blender-proxy-nodes
// pack are gone — a Blender/Unity bench is a DSH PROFILE concern
// (dsh-provision: melite-foundry / game / mega-blender / mega-unity),
// and the pack's four nodes were composed by zero graphs. An mcp:
// stage resolves its mcp__<server>__* tools from the host harness
// that seats them.
import { mcpEngines } from "@melite/engine-mcp";
// Stroke 55: the craft loop engine — the critic route resolves at
// boot (first image-capable route; a blind lane seats no craft).
import { craftEngineAutoRoute } from "@melite/engine-craft";
// Stroke 62: the agent engine — the spawner loop. The brain route
// is NAMED (MELITE_AGENT_ROUTE "provider/model", explicit >
// implicit — the critic route's law); skills spawn-inject through
// findSkill over the disclosure root (the same leaves melite_load
// serves — one storage, a new serving path).
import { agentEngine } from "@melite/engine-agent";
import type { FlowsSeat } from "@melite/estate-queue";
import { findSkill, disclosureRoot, resolveStateRoot, lockPathFor, isPidAlive } from "@melite/estate-queue";
import { isAbsolute, join } from "node:path";
import { homedir } from "node:os";
import type { FamilyModelsSeat } from "@melite/estate-queue";
import { readFile } from "node:fs/promises";
// The drafts service only — the storage PROVIDERS (hub, json
// backend, domain form) belong to the composition site: dsh-base
// mounts them in profiles (bundle/base/cordis.patch.yml's
// storage/storage-json/storage-domain rows — "it belongs to the
// shared base"), the boot rigs mount them in tests. A consumer
// row never re-provides a base-owned seat
// (storage-domain/README.md: consumers "never touch a backend").
import draftsPlugin from "@melite/estate-drafts";
import queuePlugin, {
  cardRegistryProvider,
  discloseProvider,
  manageProvider,
  runsRegistryPlugin,
  skillProvider,
  loadProvider,
  CARD_REGISTRY_PRIME_BOUND_MS,
} from "@melite/estate-queue";
import { manageRemotePlugin } from "@melite/estate-manage";
// THE SELECTION CATALOG (the skill rework's close): zero rows on an
// empty bench; the bench's card+family craft carries on selection.
import { appendFileSync, readFileSync } from "node:fs";
import { runsRemotePlugin } from "@melite/estate-runs";
// The runs media route (the /v1/assets face's DSH-native
// replacement): run artifacts served same-origin from the queue
// seat's own runs tree.
import mediaPlugin from "@melite/estate-media";
// The models provisions route (the /v1/models face's DSH-native
// replacement): family DECL provision files served same-origin
// from the booted models table + the weights mount — no remotes,
// no proxies (the 2026-09-12 motion-skin 502).
import modelsPlugin from "@melite/estate-models";
import provisioningComposition from "./provisioning.ts";
// THE GUTTED-LANE GATE (2026-10-05: dsh-melite-test served :3088 with
// every @melite* bundle skipped — warning-only): the lane-side refusal.
// Runs first in apply, before any row mounts.
import { checkBundleGate } from "./bundle-gate.ts";

/** The estate composition: the engine tier, the drafts service,
 *  the serial run queue, and the runs plane (REBUILD-5/9). A
 *  CONSUMER row, never a provider: the storage stack (hub +
 *  backend + the domain form) belongs to the composition site —
 *  dsh-base owns it in profiles (dshHomePath storages); wall and
 *  probe boots mount it themselves. The queue and drafts rows
 *  both ride the composition's resolved state root (J12:
 *  config.stateRoot / repoRoot, never an env seam). */

// (2026-09-21, the operator's boundary — paraphrased: STOP MODIFYING THE
// DEFAULT DSH SKILL SYSTEM. WHEN I TELL YOU TO REACH PAST TOOLS,
// AND INJECT INTO DSH SKILLS? WHEN?" — never.) The melite surface is
// TOOLS ONLY: melite_discover / melite_load / melite_skill_read over the
// estate's own /v1/skills door. DSH core's skill seat — its session
// catalog, its system-reminders, its providers — is NOT ours to
// touch. The selection-catalog provider that once lived here (the
// registerProvider injection, the invalidate wire, the 1.5s bench
// poll, the trace) is deleted; its "catalog follows the bench"
// behavior belonged to a seat we were never given.

// THE BLENDER STDIO ROW IS GONE (operator ruling 2026-10-04, audit
// 008 M12): melite seats no MCP client of its own. What it removed —
// the vendored melite-blender-proxy-nodes mcp_server.py (four tools,
// a strict subset of the 72-tool bench dsh-provision seats on the
// game preset), its MELITE_ESTATE_BLENDER/Config.blenderPath knob,
// and the pack's four never-composed nodes. Blender and Unity are
// DSH-profile concerns (dsh-provision profile-web/presets.txt:
// melite-foundry, game, studio-team, mega-blender, mega-unity).

const rows: readonly Plugin[] = [
  // The subprocess seat first: the DSH local provider (managed
  // ranges, scrubbed child env, bounded collected output). The git
  // runner of the provisions path rides it — the Layer C installer
  // is ours, so its child processes go through the harness
  // primitive, never an owned execFile wrapper (handroll audit row
  // 4.6).
  // STAND-DOWN WRAPPER (2026-10-23, the double-registration wedge):
  // the host profile's own spawn rows (ralph / workflow-ptc with
  // provider: spawn) register the SAME LocalSubprocessRuntime
  // service before the estate mounts, and cordis buries the estate
  // row's registration throw while the boot marches on — a fiber
  // left FAILED on every boot, invisible until a registry walk
  // printed it. The estate CONSUMES the seat; it must not demand to
  // be its only provider: when the seat already exists this row
  // says so loud and mounts nothing.
  {
    name: "estate-subprocess-row",
    apply: (ctx: Context) => {
      if (ctx.get("subprocess", false) !== undefined) {
        console.log("[melite-estate] subprocess seat already registered by the host profile — the estate's own provider row stands down");
        return;
      }
      ctx.plugin(LocalSubprocessRuntime);
    },
  } satisfies Plugin,
  // The engines seat BEFORE every adapter + consumer (mount order
  // is load order — the adapters' inject gates on it).
  enginesContract,
  // ...and the same server on the RUNS plane: mcp:blender stages
  // execute as mcp__blender__* tool calls through the runtime.
  // inject gates the APPLY on both seats (the comfyui adapter's
  // `inject: ["engines"]` precedent): the 2026-09-15 live-fire
  // caught this row dying SILENTLY — the tools runtime mounts
  // after the estate row, the constructor's loud guard threw, and
  // cordis buried the per-fiber throw while the boot marched on
  // (seat: comfyui + craft only). Never an ungated seat read.
  {
    name: "melite-engine-mcp-row",
    inject: ["engines", "tools"],
    apply: (ctx: Context, config: { engines?: string[] } = {}) => {
      // li-l (2026-10-10, the 5+ brick): the engine gate resolves
      // HERE, inside the row, from the estate config's mcpEngines
      // field (V6/J12 cure, 2026-10-18: the profile's cordis.yml row
      // pins it — no env seam; the composition's apply resolves the
      // list). Empty names NO engine: the row announces the OFF
      // state LOUD and seats nothing. A flapping blender handshake
      // can no longer brick the estate (three mcp_server.py children,
      // 3379 remounts in one log) — with no engine named there is no
      // cycle to flap, and the 3D cards refuse by name at their own
      // door.
      const engines = (config.engines ?? []).map((s) => s);
      if (engines.length === 0) {
        console.log("[melite-estate] mcp row OFF (no engine named — the estate config's mcpEngines field; the MCP card is optional/experimental)");
        return;
      }
      // LOUD seat decision (the craft row's law): a silent row
      // hides a dead engine until a run fails at the door.
      console.log("[melite-estate] mcp row applying with config " + JSON.stringify({ engines }));
      mcpEngines(ctx, { engines });
    },
    // OPTIONAL/EXPERIMENTAL (the operator's law, 2026-10-12 — "we
    // set the mcp card to optional, so it can be experimental"):
    // the default seats NOTHING. The MCP card folds into the picker
    // only when an engine is explicitly named (the estate config's
    // mcpEngines field) — the estate boots complete without it, and
    // seating one is the opt-in experiment.
  } satisfies Plugin,
  // The craft loop engine (async apply: the route resolution rides
  // listModels — the seat lands after the enumeration).
  // MELITE_CRITIC_ROUTE "provider/model" names the critic
  // explicitly (the smoke drive pins the operator's spark route;
  // the lane default is the auto-route's first image-capable
  // enumeration) — explicit > implicit, verified before seating.
  // Late adapters (the pi-ai settings race — the adapter registers
  // on settings arrival, AFTER early rows apply): a missed first
  // attempt resubscribes on the registry's own llm/adapters-updated
  // announcement (root-side, like tools/change — a row fork never
  // sees it) and seats then, unsubscribing on success. The boot
  // line already said NOT seated LOUD; the seating line closes it.
  {
    name: "melite-engine-craft-row",
    apply: async (ctx: Context, config: { criticRoute?: string } = {}): Promise<void> => {
      const say = (line: string): void => {
        // console, not ctx.logger: the lane log owns stdout and the
        // optional-chained logger call swallowed the boot truth once
        // (2026-09-15) — never quiet-resolve a seat decision
        console.log("[melite-estate] " + line);
      };
      // V6/J12 cure: the named preference is the estate config's
      // criticRoute field ("provider/model", explicit > implicit),
      // never an env read.
      const named = /^([^/\s]+)\/(.+)$/.exec(config.criticRoute ?? "");
      const prefer = named === null ? undefined : { provider: named[1] as string, model: named[2] as string };
      // Serialized attempts: adapters-updated fires per registration
      // (deepseek, pi-ai, …) and two concurrent attempts both pass
      // the resolve and collide in the service construction (the
      // 2026-09-15 drive killed its own child this way — an uncaught
      // duplicate-seat throw wedged boot and initialize timed out).
      // Never void without catch; a failed attempt logs LOUD and
      // releases for the next event, success unsubscribes.
      let done = false;
      let busy = false;
      let off: (() => void) | undefined;
      ctx.effect(() => () => off?.());
      const attempt = (): void => {
        if (done || busy) return;
        busy = true;
        void craftEngineAutoRoute(ctx, say, prefer).then(
          (seated) => {
            busy = false;
            if (seated) {
              done = true;
              off?.();
            }
          },
          (e: unknown) => {
            busy = false;
            const message = String((e as { message?: unknown })?.message ?? e);
            // ALREADY SEATED (the lane-audit finding, 2026-09-28): the
            // loader can apply this row twice (double apply / two row
            // fibers), and cordis's provide() throws the bare
            // duplicate-service Error on the SECOND construction. That
            // rejection is SUCCESS wearing an error's clothes — the
            // seat exists at this row's own name. Treating it as
            // retryable re-armed the attempt on every adapters-updated
            // forever, re-printing "seated" before each throw (the
            // seat line prints BEFORE the constructor), and holding
            // every seat door in estate/pending for the grace window.
            // The one-message match is the only signal: cordis throws
            // a plain Error with no code.
            const twin = /service "melite-engine-craft" has been registered at <([^>]+)>/.exec(message);
            if (twin !== null) {
              say(`craft engine: already seated at <${twin[1]}> — nothing to do`);
              done = true;
              off?.();
              return;
            }
            say(`craft engine: late seat attempt failed (${message.slice(0, 200)}) — waiting for the next adapters-updated`);
          },
        );
      };
      off = ctx.root.on("llm/adapters-updated", attempt);
      attempt();
    },
  } satisfies Plugin,
  // The agent engine (stroke 62, plan §5): engine id 'agent' on the
  // seat. Unlike the craft row there is NO boot-time route
  // enumeration to race — prepareCall happens per RUN, after the
  // adapters have long registered; the row needs only the SEATS
  // (gated by inject — the mcp-row lesson: never an ungated seat
  // read). The brain is named or the row refuses LOUD (a default
  // brain is a silent substitution the operator never asked for).
  {
    name: "melite-engine-agent-row",
    inject: ["engines", "tools", "llm"],
    apply: (ctx: Context, config: { agentRoute?: string } = {}): void => {
      const say = (line: string): void => {
        // console, not ctx.logger: the lane log owns stdout (the
        // craft row's law — never quiet-resolve a seat decision)
        console.log("[melite-estate] " + line);
      };
      const named = /^([^/\s]+)\/(.+)$/.exec(config.agentRoute ?? "");
      if (named === null) {
        // THE LINE MUST BE ACTIONABLE (a live 3088 commission's
        // finding: the not-seated notice rode line 3 of the maker's
        // log, where it is read by nobody, and it named the env var
        // without saying what the operator can DO about it). Two
        // lawful ways to seat the brain, both named, plus the honest
        // note that the card's own brain param rides the run instead.
        say("agent engine: the estate config's agentRoute \"provider/model\" is not set — engine 'agent' NOT seated; agent stages refuse at the door until the brain is named. Fix: set agentRoute in the estate row's config (cordis.yml), or set the card's own brain param (params.ts: the agent card's model knob overrides the boot seat per run).")
        return;
      }
      // The spawn-injection reader: findSkill over the disclosure
      // root (MELITE_REPO_ROOT else file-anchored), body text or
      // leaf file; a read that fails answers null and the engine
      // refuses the skill LOUD at stage start.
      const skills = {
        read: async (id: string): Promise<string | null> => {
          // The lane-seat law: the spawn reader composes flow bodies
          // from the SAME seat the runs doors thread (ctx.get — the
          // injector API; unmounted reads degrade to the singleton).
          const found = findSkill(
            disclosureRoot(),
            id,
            ctx.get("models") as FamilyModelsSeat | undefined,
            ctx.get("meliteFlows") as FlowsSeat | undefined,
          );
          if (found === null) return null;
          if (found.bodyText !== null) return found.bodyText;
          try {
            // the FlowRow invariant (skillRows): bodyText is null only
            // when the file path is set — the cast carries it, branch-free.
            return await readFile(found.path as string, "utf8");
          } catch {
            return null;
          }
        },
      };
      agentEngine(ctx, { provider: named[1] as string, model: named[2] as string, skills });
    },
  } satisfies Plugin,
  comfyuiWiring,
  comfyuiHost,
  comfyuiEngine,
  draftsPlugin,
  queuePlugin,
  // The card registry (REBUILD-9: the primed defs + facts + the
  // compose pipeline — the {model:} arms' engine) then the runs
  // registry + its Typert remote: the estate process serves the
  // runs lanes itself (start/status/stop/list/validate, both the
  // inline and the card door). The registry gates on the queue +
  // drafts + cards seats — mount order is load order here.
  cardRegistryProvider,
  provisioningComposition,
  // The disclosure seat (REBUILD-14): discover over both planes,
  // derived live — gates on the card registry seat (its inject).
  discloseProvider,
  // The management seat (REBUILD-15): the ComfyUI-Manager plane —
  // gates on the timer seat (the rail's timeouts).
  manageProvider,
  // THE PREFLIGHT BOOT NOTE (audit 019 C3): one console note naming
  // every setup miss with its door, fired once after boot — instead
  // of null presence + mid-run burns. Rides the manage seat's own
  // preflight verb (one spelling of the axis logic); the brain axis
  // is the agent-row's own note above (one home — the config row
  // that owns it). Deferred: boot never waits on an absent engine
  // (the probes carry their own fuses); a failed note is one loud
  // line, never a wedged boot.
  {
    name: "melite-preflight-note",
    inject: ["manage"],
    apply: (ctx: Context): void => {
      const say = (line: string): void => {
        // console, not ctx.logger: the lane log owns stdout (the
        // craft row's law — never quiet-resolve a boot decision)
        console.log("[melite-estate] " + line);
      };
      // NO DEFER: the row is ordered after manageProvider (mount
      // order is load order), so the manage seat exists at apply
      // time; the act itself is async and every error is caught —
      // boot never waits on an absent engine (the probes carry
      // their own fuses).
      const run = (): void => {
        void (async () => {
          const manage = ctx.get("manage") as
            | { act(doc: unknown, signal: AbortSignal): Promise<{ detail?: unknown; misses?: unknown }> }
            | undefined;
          if (manage === undefined) {
            say("preflight: the manage seat is absent on this lane — no boot note (the verb stays callable where the seat mounts)");
            return;
          }
          const answer = await manage.act({ action: "preflight" }, AbortSignal.timeout(60_000));
          const misses = Array.isArray(answer.misses) ? answer.misses : [];
          if (misses.length === 0) {
            say("preflight: " + String(answer.detail ?? "all axes green"));
            return;
          }
          for (const miss of misses) say("preflight MISS " + String(miss));
        })().catch((e: unknown) => {
          say("preflight note failed (" + (e instanceof Error ? e.message : String(e)).slice(0, 160) + ") — the comfy_manage preflight verb remains the on-demand read");
        });
      };
      run();
    },
  },
  // The manage remote (the browser tab's plane): the Typert
  // namespace `manage` over the seat above.
  manageRemotePlugin,
  // The skills seat (REBUILD-16): the index + read over the
  // doc-tree walks — gates on the queue seat (the ledger seam).
  skillProvider,
  // The load seat (REBUILD-17): Melite load opens ONE card or
  // flow — the bundle (agents md + signature + skill lines).
  loadProvider,
  runsRegistryPlugin,
  runsRemotePlugin,
  // The media route last: it probes the queue seat at the use site
  // (optional-dependency law), so order carries no meaning — it just
  // reads well after the estate rows it serves.
  mediaPlugin,
  // The provisions route after it: it boots the models table itself
  // (bootModels' singleton, the card registry's own boot), so order
  // carries no meaning either.
  modelsPlugin,
];

export const name = "melite-estate";

/** THE SEAT ROSTER the settle gate demands (the ONE hand list —
 * §3.9 one owner, every other home a pure reader): every door seat
 * the prober's seatFamilyForPath vocabulary can name, plus the
 * internal cardRegistry no door family names but every registry
 * row injects. The drift-alarm arm (lane-runs-state-repro) reds if
 * the prober learns a seat this roster does not demand. */
export const REQUIRED_SEATS: readonly string[] = [
  "queue", "draftsRemote", "benchRemote", "cardRegistry",
  "provisioning", "runs", "disclose", "manage", "meliteSkills", "load",
];

/** The estate's config face (stroke 45c): repoRoot PINS the runs
 *  state tree — the queue seat refuses unpinned boots (a cwd-guessed
 *  root silently serves an empty runs tree; the profile patch names
 *  the repo). The engine gates (V6/J12 cure, 2026-10-18) are config
 *  fields the profile's cordis.yml row pins — every env seam that
 *  decided seating is gone. */
export interface Config {
  repoRoot?: string;
  /** The runs state root, named absolute (J12: the retired
   *  MELITE_STATE_ROOT env seam's config twin — wins over
   *  repoRoot's data/runs default; a cold profile that names
   *  neither gets the per-user default — coldInstallRoots). */
  stateRoot?: string;
  /** §23 cross-roots manifest extras, in search order after the
   *  own root (J12: the retired MELITE_STATE_ROOTS env seam's
   *  config twin). A string is colon-split; a list passes
   *  through. */
  stateRoots?: string | string[];
  /**
   * Serve degraded when required bundles are absent instead of
   * refusing the boot (the bundle gate's explicit opt-out — the
   * profile's cordis.yml row pins it; no env seam).
   */
  allowGuttedLane?: boolean;
  /** MCP engine ids to seat (default none — optional/experimental).
   *  A string is comma-split; a list passes through. */
  mcpEngines?: string | string[];
  /** The craft critic's named route "provider/model" (unset: the
   *  auto-route's first image-capable enumeration). */
  criticRoute?: string;
  /** The agent engine's brain "provider/model" (unset: the engine
   *  stays unseated and refuses at the door — loud, never a silent
   *  default brain). */
  agentRoute?: string;
  /** The provisioning weights store root (unset: the checkout's
   *  tracked configs derive it at apply — loadStoreRoot; a cold
   *  profile with no repoRoot gets the per-user default —
   *  coldInstallRoots). */
  storeRoot?: string;
  /** THE ACQUIRE STALL BUDGET (ERRORS.md k2, P5 F1): how long a
   *  direct fetch may land no bytes before the stall watchdog
   *  fails it. Unset: the service default owns the bound. */
  acquireStallTimeoutMs?: number;
  /** THE DURABLE DOWNLOAD SEAT (the lifetime finding, 2026-10-21):
   *  true on the operator's lane — that seat claims 'requested' op
   *  rows (a transient seat's download requests) and owns every
   *  fetch's lifetime. Unset/false: this seat is transient; its
   *  acquire requests queue for a durable seat, never wiring a
   *  fetch in this process. */
  durableDownloads?: boolean;
  /** THE CLAIM CADENCE (durable seats only): how often the shared
   *  op store is polled for requested rows, in milliseconds. */
  downloadClaimIntervalMs?: number;
  /** THE SEAT-SETTLE BUDGET (2026-10-23 wedge cure): how long the
   * settle gate waits for the queue plane's required seats to go
   * strict-active before the estate refuses to boot. Unset: the card
   * registry's boot census bound plus a margin (settleBudgetMs — the
   * two abort clocks agree by construction, so a slow engine is never
   * declared a dead row); a configured value wins verbatim and tests
   * pin it small. A FAILED row refuses at once, whatever the budget. */
  seatSettleBudgetMs?: number;
}

/** The validator twin of {@link Config}. */
export const Config: Schema<Config> = Schema.object({
  repoRoot: Schema.string(),
  stateRoot: Schema.string(),
  stateRoots: Schema.union([Schema.string(), Schema.array(Schema.string())]),
  allowGuttedLane: Schema.boolean().default(false),
  mcpEngines: Schema.union([Schema.string(), Schema.array(Schema.string())]),
  criticRoute: Schema.string(),
  agentRoute: Schema.string(),
  storeRoot: Schema.string(),
  acquireStallTimeoutMs: Schema.number(),
  durableDownloads: Schema.boolean(),
  downloadClaimIntervalMs: Schema.number(),
  seatSettleBudgetMs: Schema.number(),
});

/**
 * THE COLD-PROFILE ROOTS (operator 2026-10-30, "as easy as possible
 * to setup"): the deterministic defaults a fresh install boots on
 * when the estate row names no roots. Precedence, one function:
 * config.stateRoot wins verbatim; else a named repoRoot keeps the
 * repo law (<repoRoot>/data/runs for the state tree, and NO store
 * default — the checkout's tracked configs derive the store at
 * apply, loadStoreRoot's own law); else — the cold install — the
 * per-user data home names both roots (~/.local/share/melite; the
 * XDG data home is deliberately NOT read — one deterministic
 * default, no environment guessing). The home default is per-user,
 * so the single-writer lock law holds one estate per user, exactly
 * as one estate per repo.
 *
 * Two naming laws refuse LOUD rather than fall to a cwd tree (the
 * silent-relative-root death, the 2026-10-30 cold-boot audit):
 * - the empty string is ABSENT, all three fields — a profile row
 *   templated from the retired MELITE_STATE_ROOT env renders ""
 *   exactly where the var is unset, and resolveStateRoot's own
 *   law already treats "" as unnamed; the cold derivation must not
 *   read it as a named root one layer up;
 * - every named root (and the home-derived pair) must be ABSOLUTE —
 *   a relative root pins the estate to the process cwd, and a
 *   second boot from another cwd is a different estate with no
 *   lock collision: the pin law's one-writer promise voided
 *   silently.
 * @param config the estate row's config face (the three root fields).
 * @returns the state root the composition pins, and the weights
 * store root to forward (undefined = the provisioning row derives).
 * @throws on a relative named root or a home that resolves relative
 * (HOME empty or relative) — refusing before any row mounts.
 */
export function coldInstallRoots(
  config: Readonly<Pick<Config, "repoRoot" | "stateRoot" | "storeRoot">>,
): { stateRoot: string; storeRoot: string | undefined } {
  const namedState = config.stateRoot === "" ? undefined : config.stateRoot;
  const namedStore = config.storeRoot === "" ? undefined : config.storeRoot;
  const namedRepo = config.repoRoot === "" ? undefined : config.repoRoot;
  const named: ReadonlyArray<readonly ["stateRoot" | "repoRoot" | "storeRoot", string | undefined]> = [
    ["stateRoot", namedState],
    ["repoRoot", namedRepo],
    ["storeRoot", namedStore],
  ];
  for (const [field, value] of named) {
    if (value !== undefined && !isAbsolute(value)) {
      throw new Error(`[estate] config.${field} must be an absolute path (got ${JSON.stringify(value)}) — a relative root pins the estate to the process cwd and silently voids the one-writer lock law`);
    }
  }
  const home = homedir();
  // the home refusal fires only when a root would DERIVE from it:
  // fully-named roots (state + store, or a repo) never touch the
  // home — the message's own escape hatch, honored exactly
  const homeNamesState = namedState === undefined && namedRepo === undefined;
  const homeNamesStore = namedStore === undefined && namedRepo === undefined;
  if ((homeNamesState || homeNamesStore) && !isAbsolute(home)) {
    throw new Error(`[estate] the per-user data home is not an absolute path (got ${JSON.stringify(home)} — is HOME empty or relative?) — name config.stateRoot and config.storeRoot (or a repoRoot) explicitly`);
  }
  const dataHome = join(home, ".local", "share", "melite");
  const cold = namedRepo === undefined;
  return {
    // `namedRepo!` — cold false implies the repo is named (cold IS
    // `namedRepo === undefined`), the same guaranteed-presence idiom
    // as stage-run's `stopped[0]!`; the `?? ""` it replaces was an
    // unreachable right branch the coverage gate rightly refused.
    stateRoot: namedState ?? (cold ? join(dataHome, "runs") : join(namedRepo!, "data", "runs")),
    storeRoot: namedStore ?? (cold ? join(dataHome, "store") : undefined),
  };
}

/** The settle margin past the card registry's boot census bound: the
 * census is the last bounded wait on the boot path, and the seats
 * behind it (provisioning, runs, disclose, load) activate on the
 * microtasks that follow — the margin covers exactly that tail. */
const SETTLE_MARGIN_MS = 5_000;

/** THE SETTLE BUDGET (one derivation, the provisioning F7 law — the
 * two abort clocks agree by construction): the default rides the card
 * registry's boot census bound plus the margin, so the gate can never
 * expire while the registry is still working inside its own bound —
 * the 2026-11-28 slow-engine burn (five seats starved behind one
 * /object_info fetch, the gate calling them dead at 30s while the
 * census was bounded at 60s). A configured budget wins verbatim.
 * @param config the estate row's config face.
 * @returns the settle budget in milliseconds. */
export function settleBudgetMs(config: Readonly<Pick<Config, "seatSettleBudgetMs">>): number {
  return config.seatSettleBudgetMs ?? (CARD_REGISTRY_PRIME_BOUND_MS + SETTLE_MARGIN_MS);
}

/** Fiber lifecycle states (cordis fiber.d.ts FiberState — a const
 * enum inlined in the vendor, not importable at runtime; the models
 * census carries the same spelling). LOADING: the row's apply is in
 * flight. FAILED: await() rethrows its startup error — the gate
 * reads it, never guesses. */
const FIBER_LOADING = 1;
const FIBER_FAILED = 3;

/** The rows whose fibers FAILED — name and the row's own error
 * verbatim. Only FAILED fibers are awaited: a LOADING fiber's
 * await() would block the gate behind the very work it is timing.
 * @param mounted every fiber the composition mounted, in order.
 * @returns the dead rows; empty when every row is alive. */
async function deadRows(mounted: readonly Fiber[]): Promise<Array<{ name: string; error: string }>> {
  const dead: Array<{ name: string; error: string }> = [];
  for (const fiber of mounted) {
    if (fiber.state !== FIBER_FAILED) continue;
    try {
      await fiber.await();
    } catch (error: unknown) {
      dead.push({ name: fiber.name, error: error instanceof Error ? error.message : String(error) });
    }
  }
  return dead;
}

export async function apply(ctx: Context, config: Config = {}): Promise<void> {
  // THE BUNDLE GATE RUNS FIRST: a configuration refusal precedes any
  // composition — nothing mounts before it, so a gutted tree fails
  // with zero rows attempted (stronger than the models-first
  // atomicity below, which mounts one seat before judging).
  checkBundleGate(ctx, config);
  // THE MODELS ROW MOUNTS FIRST AND IS AWAITED (its ONLY mount — the
  // row sits outside the rows list, so the loop never special-cases
  // it): a family that refuses at mount would otherwise land in
  // cordis's logger alone — the estate boot continues, the seat
  // unregisters, and every door silently degrades. The await
  // rethrows the refusal HERE, before any other row mounts: cordis
  // flips this fiber to INACTIVE without running collected
  // disposers, so a refusal that landed mid-loop would leave the
  // engines, MCP, craft and agent seats registered on a lane whose
  // runs, queue and disclosure doors never mounted. Mounting the
  // seat first makes the refusal atomic — the whole lane fails or
  // none of it does.
  //
  // THE COMPOSITION FACE (ROADMAP "Models-boot Loader composition"):
  // families arrive as Loader composition rows — this bundle's
  // cordis.patch.yml, one row per @melite/models-* package — so the
  // Loader owns their lifecycle (cordis.yml visibility, config-HMR
  // live add/remove). The estate mounts the BARE provider (the
  // service; families inject it and activate dependency-driven),
  // then awaits the census gate: it settles every family fiber
  // (rethrowing any family's refusal — the atomicity law above,
  // re-pointed from the retired plugin loop), censuses the table
  // against the fiber count, cross-validates the boot contracts,
  // and ARMS the process seat so the doors' Context-less reads
  // (theService/bootModels) serve the composed table. The gate's
  // internal/status listener re-censuses on later family-fiber
  // transitions — a config-HMR row change is live on this lane.
  await ctx.plugin(modelsProvider);
  ctx.plugin(modelsCensusGate);
  // The composition settle: awaiting the gate's own fiber can
  // resolve before cordis starts its apply (deferred inject-fiber
  // activation), so the settle is the composition's own contract —
  // whenModelsArmed resolves on the census arm and REJECTS on the
  // census refusal (this fiber fails before any door mounts; the
  // all-or-nothing law above rides the rejection).
  await whenModelsArmed();
  // THE ENGINE GATE RESOLVE (one explicit step — the list/string
  // split lives here, the rows receive resolved values)
  const mcpEngines = (Array.isArray(config.mcpEngines)
    ? config.mcpEngines
    : (config.mcpEngines ?? "").split(",").map((x) => x.trim()).filter((x) => x !== "")
  );
  // THE STATE-ROOT RESOLVE (J12): one spelling for the queue row
  // AND the drafts row — config.stateRoot wins over repoRoot's
  // data/runs default (resolveStateRoot, estate-queue's law), the
  // manifest extras resolve string|list once. THE COLD-PROFILE
  // DEFAULT (operator 2026-10-30, "as easy as possible to setup"):
  // a fresh install's estate row names NO roots, and the queue row
  // rightly refuses an unpinned boot — so the ESTATE ROW names the
  // per-user default itself (coldInstallRoots below): the pin law
  // keeps its teeth (the queue still receives a NAMED absolute
  // root, one writer per root), and `dsh plugin install` alone
  // boots a green estate with zero config.
  const coldRoots = coldInstallRoots(config);
  const stateRoot = resolveStateRoot({ repoRoot: config.repoRoot, stateRoot: coldRoots.stateRoot });
  const stateRoots = (Array.isArray(config.stateRoots)
    ? config.stateRoots
    : (config.stateRoots ?? "").split(":").map((x) => x.trim()).filter((x) => x !== "")
  );
  // EVERY MOUNTED FIBER IS KEPT (2026-11-28, the slow-engine burn):
  // the settle gate reads the rows' own lifecycle states — a FAILED
  // row refuses at once with its error, a LOADING row is never
  // called dead. ctx.plugin() returns the fiber (thenable through
  // fiber.await()); the handle is the gate's evidence.
  const mounted: Fiber[] = [];
  for (const row of rows) {
    // THE PROVISIONING ROW IS AWAITED (2026-10-24, the same atomic
    // law as modelsFamiliesProvider above): children fibers start in
    // arbitrary order, and the models provisions door probes the
    // provisioning service — a door mounted before the service
    // visibly starts served "no seat" 502s while verified bytes sat
    // in the store. Awaiting this row pins the order; the door's
    // own use-site probe remains the real cure.
    if (row === provisioningComposition) {
      // THE DURABLE DOWNLOAD SEAT + the provisioning deployment face
      // (2026-10-21, closing the audit's unwired-config drift): the
      // estate row forwards its provisioning fields into the
      // composition's own Config — never a second declaration site.
      mounted.push(await ctx.plugin(row, {
        ...(coldRoots.storeRoot === undefined ? {} : { storeRoot: coldRoots.storeRoot }),
        ...(config.acquireStallTimeoutMs === undefined ? {} : { acquireStallTimeoutMs: config.acquireStallTimeoutMs }),
        ...(config.durableDownloads === undefined ? {} : { durableDownloads: config.durableDownloads }),
        ...(config.downloadClaimIntervalMs === undefined ? {} : { downloadClaimIntervalMs: config.downloadClaimIntervalMs }),
      }));
      continue;
    }
    // the queue row receives the pin (its QueueConfig roots)
    if (row === queuePlugin) {
      // stateRoot is the DERIVED pin (config's verbatim root, the
      // repo default, or the cold-profile default) — the queue row
      // never sees an unpinned boot from this composition.
      mounted.push(ctx.plugin(row, { repoRoot: config.repoRoot, stateRoot, stateRoots }));
      continue;
    }
    if ((row as { name?: string }).name === "melite-engine-mcp-row") {
      mounted.push(ctx.plugin(row, { engines: mcpEngines }));
      continue;
    }
    if ((row as { name?: string }).name === "melite-engine-craft-row") {
      mounted.push(ctx.plugin(row, { criticRoute: config.criticRoute }));
      continue;
    }
    if ((row as { name?: string }).name === "melite-engine-agent-row") {
      mounted.push(ctx.plugin(row, { agentRoute: config.agentRoute }));
      continue;
    }
    // every remaining row mounts bare (the 2026-11-09 coverage cure):
    // the generic `row.config` pass-through this loop used to carry
    // had NO producer — the estate's rows are this file's own static
    // array and none declares a config face — dead code the
    // per-file-100% gate rightly refused to bless. A row that ever
    // needs per-row config takes a named arm above, like the
    // mcp/craft/agent rows.
    mounted.push(ctx.plugin(row));
  }
  // THE SETTLE GATE (2026-10-23, the silent-green lane wedge): the
  // rows above mount FIRE-AND-FORGET by design — but cordis resolves
  // a child fiber's promise even when the fiber FAILS, so a dead row
  // (live proof: the queue row's gateway.lock refusal) left the
  // estate settled-green with every /v1 seat door serving honest
  // 502s while /v1/model-catalog answered 200 — a half-up lane that
  // no log line names. The gate closes that class: the queue plane's
  // required seats must go strict-active (providing fiber state 2,
  // the same read the doors use) within the settle budget, or the
  // WHOLE estate refuses — the failure is the lane's, loud, at boot,
  // naming the seats that never came up.
  // THE ROSTER IS DERIVED-OWNED HERE (2026-11-12, the journey
  // audit's F1/F2): REQUIRED_SEATS is the ONE hand list — every
  // door seat the prober's seatFamilyForPath vocabulary names (the
  // drift-alarm wall cross-checks that direction) plus the internal
  // cardRegistry — and the repro wall's SEATS is a pure reader.
  const requiredSeats: readonly string[] = REQUIRED_SEATS;
  const budgetMs = settleBudgetMs(config);
  const deadline = Date.now() + budgetMs;
  // THE LOCK FACTS (the cold-boot audit F4, 2026-10-30): the most
  // common silent queue death is the single-writer lock, and the
  // queue row's throw — which names the holder pid and the lock path
  // — reached only a fiber log line the operator never reads. When
  // queue is a missing seat, read the lock once more (read-only) and
  // put the actionable facts beside the estate's own refusal.
  const lockFacts = (missing: readonly string[]): string => {
    if (!missing.includes("queue")) return "";
    const lockPath = lockPathFor(stateRoot);
    try {
      const raw = readFileSync(lockPath, "utf8").trim();
      const pid = Number.parseInt(raw, 10);
      return Number.isInteger(pid) && pid > 0
        ? `; the runs gateway lock ${lockPath} is held by pid ${String(pid)} (${isPidAlive(pid) ? "ALIVE — another estate owns this root (one writer per root)" : "dead — a stale lock the next acquire steals; the queue died for another reason"})`
        : `; the runs gateway lock ${lockPath} is present but unreadable (${JSON.stringify(raw.slice(0, 40))})`;
    } catch {
      return `; no gateway lock at ${lockPath} — the single-writer lock is not the cause`;
    }
  };
  const REFUSAL_HEAD = "[melite-estate] the composition refused to settle: ";
  const REFUSAL_TAIL = "; refusing to boot a half-up estate (catalog green, every seat door 502)";
  for (;;) {
    // THE TEARDOWN ARM (2026-11-28): a composition disposed mid-settle
    // stops waiting — the dispose is the owner's call, not a half-up
    // boot. The signal is the fiber's own uid, cleared on the
    // disposer's first line (cordis Fiber.dispose, lib/index.js
    // "ctx.plugin()"); an effect disposer cannot serve here — the
    // unload runs disposers only AFTER the apply it would interrupt,
    // so the old `disposed` flag was unreachable from a mid-boot
    // dispose and teardown waited the whole budget.
    if (ctx.fiber.uid === null) return;
    const missing = requiredSeats.filter((n) => ctx.get(n) === undefined);
    if (missing.length === 0) break;
    // THE DEAD-ROW ARM (2026-11-28 — the models census gate's law at
    // its second seat): a row whose fiber FAILED refuses NOW, with
    // the row's own error verbatim — never after the budget, never
    // as "died silently". The 2026-10-23 wedge (the queue row's
    // gateway.lock refusal) is named by its own throw at the first
    // poll; the lock facts below stand beside it.
    const dead = await deadRows(mounted);
    if (dead.length > 0) {
      throw new Error(
        REFUSAL_HEAD
        + "the row " + dead.map((d) => d.name).join(", ") + " failed at boot — "
        + dead.map((d) => d.name + ": " + d.error).join("; ")
        + "; required seat(s) still absent: " + missing.join(", ")
        + lockFacts(missing)
        + REFUSAL_TAIL,
      );
    }
    if (Date.now() >= deadline) {
      // THE HONEST VERDICT (2026-11-28, the slow-engine burn): the
      // truth is the ROWS' state, not the seats' presence. A LOADING
      // row is working inside its own bound (the card registry's live
      // engine census, the one bounded wait on this path) and holds
      // every dependent PENDING behind it — those seats have no
      // provider YET, which is not death. Only when no row is loading
      // is a missing seat truly unprovided: a dead dependency chain
      // or a roster drift (nothing is on its way).
      const loadingRows = mounted.filter((f) => f.state === FIBER_LOADING);
      const parts: string[] = [];
      if (loadingRows.length > 0) {
        const budgetWords = config.seatSettleBudgetMs === undefined
          ? "the default budget rode that bound (" + String(budgetMs) + "ms) and still expired — the loading row's own work outlived its bound (a defect in that row, not a slow engine)"
          : "the configured seatSettleBudgetMs " + String(budgetMs) + "ms is shorter than that bound — raise it or unset it (the default rides the bound)";
        parts.push(
          "seat(s) " + missing.join(", ") + " still activating after " + String(budgetMs)
          + "ms — the row " + loadingRows.map((f) => f.name).join(", ") + " is LOADING inside its own bounds (the card registry's live engine census is bounded at "
          + String(CARD_REGISTRY_PRIME_BOUND_MS) + "ms; a slow engine is not a dead row), its dependents PENDING behind it — " + budgetWords,
        );
      } else {
        parts.push(
          "seat(s) " + missing.join(", ") + " never mounted after " + String(budgetMs)
          + "ms — nothing provides them and no row is loading (every row is ACTIVE, PENDING on an inject nothing provides, or stood down): a dead dependency chain, or REQUIRED_SEATS names a seat no row provides "
          + "(the 2026-10-23 lane wedge class: check the queue row's state-root lock and the drafts row's storage root)",
        );
      }
      throw new Error(REFUSAL_HEAD + parts.join("; ") + lockFacts(missing) + REFUSAL_TAIL);
    }
    await new Promise((resolve) => { setTimeout(resolve, 250); });
  }
}

/** The cordis row shape: a plugin object (name + apply). */
export default { name, apply };
