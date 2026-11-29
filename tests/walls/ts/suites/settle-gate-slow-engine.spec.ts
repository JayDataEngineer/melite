// settle-gate-slow-engine.spec.ts — THE SETTLE WINDOW UNDER A SLOW
// ENGINE (roadmap L41, 2026-11-28), judged on the REAL composition.
//
// @contract infra-estate-settle-fiber-truth
//
// THE BURN: on a swapped, loaded box the lane's boot refused with
// "seat(s) cardRegistry, provisioning, runs, disclose, load never
// activated within 30000ms — a required row died silently". Nothing
// died. The card registry's boot census (/object_info) was still in
// flight inside its own 60s bound; cordis reads a seat undefined
// until its providing fiber is ACTIVE, so the registry read missing,
// its four dependents (all `inject: ["cardRegistry"]`) sat PENDING
// behind it and read missing too, and the gate's 30s budget expired
// first — two abort clocks that disagreed by construction, one fetch
// starving five seats, and a verdict that was false.
//
// THE CURE (three laws, each with its firing arm on the REAL bundle —
// timer + storage + drafts + the family roster + the estate, the
// repro wall's rig — against the hermetic engine answering late):
//  1. THE HONEST VERDICT — a LOADING row is named LOADING, with its
//     census bound and the budget that expired first; never "died
//     silently", never "never mounted". And nothing died: the census
//     lands and the registry goes strict-active after the refusal.
//  2. THE MEASUREMENT — on the default budget the same slow boot
//     SETTLES: the five seats are timed against the slow census (the
//     registry activates only after it; its dependents right behind
//     it; the engine-independent seats long before), which is the
//     arithmetic the default budget rides (bound + margin).
//  3. THE DEAD-ROW ARM — a row whose fiber FAILED (the 2026-10-23
//     wedge's own throw: the queue's live-pid lock refusal) refuses
//     at the FIRST poll with the throw verbatim, never after the
//     budget and never as a guess.
//
// Hygiene (the repro wall's law): env saved/restored per test, every
// Context torn down via its root fiber's dispose, every sandbox
// removed, the census delay reset after every arm (the helper never
// resets itself). The clock is the REAL one — the gate and the census
// bound read Date.now(), and the point is the wall-clock arithmetic.
import { assertHermeticRode, hermeticCensusDelay } from "../../../helpers/hermetic-engine.ts";
import "../../../helpers/boot-models.ts";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Context, type Plugin } from "@deepseek-ai/cordis";
import Storage from "@deepseek-ai/dsh-storage";
import {
  apply as jsonApply, Config as JsonConfig, inject as jsonInject, name as jsonName,
} from "@deepseek-ai/dsh-storage-json";
import {
  apply as domainApply, Config as DomainConfig, inject as domainInject, name as domainName,
} from "@deepseek-ai/dsh-storage-domain";
import timerPlugin from "@deepseek-ai/cordis-plugin-timer";
// source-relative (the hermetic laws: one module instance, never the
// built lib beside the source)
import estateBundle, { REQUIRED_SEATS } from "../../../../packages/web/melite-estate/src/index.ts";
import { CARD_REGISTRY_PRIME_BOUND_MS } from "../../../../packages/harness/estate-queue/src/cardsRegistry.ts";
import { mountFamilyRoster } from "../lib/family-roster.ts";

/** The engine's latency: well past the 300ms pinned budget (arm 1),
 *  well inside the census bound (arm 2), short enough for a unit
 *  tier — a slow engine, not a wedged one. */
const CENSUS_DELAY_MS = 1_500;
/** The burn's roster: the registry and the four seats that inject it. */
const FIVE = ["cardRegistry", "provisioning", "runs", "disclose", "load"] as const;
/** The engine-independent required seats — active long before any
 *  census answers. */
const BEFORE_CENSUS = ["queue", "draftsRemote", "benchRemote", "manage", "meliteSkills"] as const;

const contexts: Context[] = [];
const sandboxes: string[] = [];
let savedEnv: string | undefined;
let savedHome: string | undefined;

beforeEach(() => {
  savedEnv = process.env["MELITE_STATE_ROOT"];
  savedHome = process.env["HOME"];
});

afterEach(async () => {
  hermeticCensusDelay(0);
  if (savedEnv === undefined) delete process.env["MELITE_STATE_ROOT"];
  else process.env["MELITE_STATE_ROOT"] = savedEnv;
  if (savedHome === undefined) delete process.env["HOME"];
  else process.env["HOME"] = savedHome;
  for (const ctx of contexts.splice(0)) {
    const fiber = (ctx as { fiber?: { dispose?: () => Promise<void> } }).fiber;
    if (fiber !== undefined && typeof fiber.dispose === "function") {
      // bounded: a mid-boot context settles its gate at the next poll
      // (the teardown arm) — the bound only names a regression that
      // brought the wait-the-budget hang back
      await Promise.race([fiber.dispose().catch(() => undefined), sleep(5_000)]);
    }
  }
  for (const dir of sandboxes.splice(0)) {
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 25 });
  }
});

function sandbox(name: string): string {
  const dir = mkdtempSync(join(tmpdir(), name + "-"));
  sandboxes.push(dir);
  return dir;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => { setTimeout(resolve, ms); });
}

/** The repro wall's rig, minus the estate: the base seats the
 *  estate's rows inject (timer, storage, the json + domain backends)
 * and the family roster the bundle censuses. The drafts row is the
 *  estate's own (its rows[] mounts it) — a pre-mount here would
 *  register meliteDraftsDomain first and FAIL the estate's row on the
 *  double registration, which the dead-row arm refuses at once. */
async function rig(root: string): Promise<Context> {
  const ctx = new Context();
  contexts.push(ctx);
  await ctx.plugin(timerPlugin as unknown as Plugin);
  await ctx.plugin(Storage as unknown as Plugin);
  await ctx.plugin({ name: jsonName, inject: jsonInject, apply: jsonApply, Config: JsonConfig } as unknown as Plugin, { root });
  await ctx.plugin({ name: domainName, inject: domainInject, apply: domainApply, Config: DomainConfig } as unknown as Plugin, { backend: "json" });
  await mountFamilyRoster(ctx);
  return ctx;
}

/** A row's fiber off the public registry (the census's own spelling:
 *  ctx.registry → runtime.fibers) — the providing fiber's lifecycle
 *  state, 1 = LOADING, 2 = ACTIVE. The strict seat read cannot say
 *  this: a Service provides in its constructor, and ctx.get waits for
 *  state 2. (The non-strict read is no substitute: it hands back a
 *  trace proxy whose ctx is the READER's, not the service's.) */
function rowFiber(ctx: Context, name: string): { state: number } | undefined {
  let found: { state: number } | undefined;
  ctx.registry.forEach((runtime) => {
    // runtime.fibers is a DisposableList — iterable, never indexable
    if (runtime.name === name) for (const fiber of runtime.fibers) found = fiber;
  });
  return found;
}

/** Mount the estate and settle its fiber: resolve to undefined when
 *  the gate goes green, to the refusal when it throws. */
function boot(ctx: Context, root: string, config: Record<string, unknown> = {}): Promise<unknown> {
  return Promise.resolve(ctx.plugin(estateBundle as unknown as Plugin, { stateRoot: root, ...config }))
    .then(() => undefined, (e: unknown) => e);
}

describe("the settle window under a slow engine (roadmap L41)", () => {
  it("1. THE HONEST VERDICT: a slow census is named LOADING with its bound — never dead", { timeout: 30_000 }, async () => {
    hermeticCensusDelay(CENSUS_DELAY_MS);
    const root = join(sandbox("slow-verdict"), "runs");
    mkdirSync(root, { recursive: true });
    const ctx = await rig(root);
    const settling = boot(ctx, root, { seatSettleBudgetMs: 300 });
    // THE MECHANISM, read off cordis mid-boot (the burn's exact
    // shape): the estate row LOADING, the registry row LOADING behind
    // its census, the dependents PENDING behind the registry, every
    // one of the five reading undefined to the strict seat read
    await sleep(100);
    expect(rowFiber(ctx, "melite-estate")?.state).toBe(1);
    expect(rowFiber(ctx, "estate-card-registry")?.state, "the registry's row is LOADING (its provider constructed, its apply awaiting the census)").toBe(1);
    for (const n of ["estate-provisioning-composition", "estate-disclose", "estate-load"]) {
      expect(rowFiber(ctx, n)?.state, `${n} is PENDING behind the registry — its apply never ran, which is not death`).toBe(0);
    }
    for (const n of FIVE) expect(ctx.get(n), `${n} reads undefined until its providing fiber is ACTIVE — the strict read the doors and the gate share`).toBeUndefined();
    for (const n of BEFORE_CENSUS) expect(ctx.get(n), `${n} is engine-independent and serving`).not.toBeUndefined();
    // THE VERDICT: the five named still activating, the row named
    // LOADING with its census bound, the budget that expired first —
    // never "never mounted", never "died silently"
    const outcome = await settling;
    expect(outcome, "the gate refuses inside the pinned budget").toBeInstanceOf(Error);
    const message = (outcome as Error).message;
    expect(message).toMatch(/refused to settle: seat\(s\) cardRegistry, provisioning, runs, disclose, load still activating after 300ms/);
    expect(message).toMatch(new RegExp("the row estate-card-registry is LOADING inside its own bounds \\(the card registry's live engine census is bounded at " + String(CARD_REGISTRY_PRIME_BOUND_MS) + "ms; a slow engine is not a dead row\\), its dependents PENDING behind it"));
    expect(message).toMatch(/the configured seatSettleBudgetMs 300ms is shorter than that bound — raise it or unset it/);
    expect(message).not.toMatch(/never mounted/);
    expect(message).not.toMatch(/died silently/);
    // the refusal is REAL: the estate fiber FAILED and cordis tore
    // its rows down — a refused lane boots nothing, which is the
    // 2026-10-23 law (arm 2 is the proof that nothing had died)
    expect(rowFiber(ctx, "melite-estate")?.state).toBe(3);
    expect(rowFiber(ctx, "estate-card-registry"), "a refused estate mounts no rows").toBeUndefined();
    assertHermeticRode();
  });

  it("2. THE MEASUREMENT: on the default budget the same slow boot SETTLES — the five seats timed against the census", { timeout: 30_000 }, async () => {
    hermeticCensusDelay(CENSUS_DELAY_MS);
    const root = join(sandbox("slow-measure"), "runs");
    mkdirSync(root, { recursive: true });
    const ctx = await rig(root);
    const t0 = Date.now();
    const settling = boot(ctx, root);
    // mid-boot, with the census in flight
    await sleep(CENSUS_DELAY_MS / 3);
    const tMid = Date.now() - t0;
    for (const n of FIVE) expect(ctx.get(n), `${n} is not serving while the census is in flight`).toBeUndefined();
    expect(rowFiber(ctx, "estate-card-registry")?.state, "the registry's row is LOADING (its provider constructed, its apply awaiting the census)").toBe(1);
    for (const n of BEFORE_CENSUS) expect(ctx.get(n), `${n} is engine-independent and serving before any census answers`).not.toBeUndefined();
    // time every seat's activation off the same clock
    const activatedAt: Record<string, number> = {};
    for (const n of BEFORE_CENSUS) activatedAt[n] = tMid;
    const probe = (): void => {
      for (const n of FIVE) {
        if (activatedAt[n] === undefined && ctx.get(n) !== undefined) activatedAt[n] = Date.now() - t0;
      }
    };
    while (Object.keys(activatedAt).length < REQUIRED_SEATS.length && Date.now() - t0 < CENSUS_DELAY_MS + 10_000) {
      probe();
      await sleep(10);
    }
    probe();
    await settling;
    // every required seat settled on the default budget
    expect(Object.keys(activatedAt).sort()).toEqual([...REQUIRED_SEATS].sort());
    // the arithmetic the default budget rides: the registry waits
    // for the census (never before it landed), the dependents follow
    // within the poll's breath, the engine-independent seats were
    // serving a census early
    expect(activatedAt["cardRegistry"]).toBeGreaterThanOrEqual(CENSUS_DELAY_MS);
    for (const n of ["provisioning", "runs", "disclose", "load"]) {
      expect(activatedAt[n], `${n} activates after the registry`).toBeGreaterThanOrEqual(activatedAt["cardRegistry"]!);
      expect(activatedAt[n]! - activatedAt["cardRegistry"]!, `${n} follows the registry closely (PENDING behind it, not re-fetching)`).toBeLessThan(1_000);
    }
    for (const n of BEFORE_CENSUS) {
      expect(activatedAt[n]!, `${n} served before the census answered`).toBeLessThan(CENSUS_DELAY_MS);
    }
    assertHermeticRode();
  });

  it("3. THE DEAD-ROW ARM: the queue's own lock refusal is the refusal — at the first poll, verbatim, never after the budget", { timeout: 30_000 }, async () => {
    const root = join(sandbox("dead-row"), "runs");
    mkdirSync(root, { recursive: true });
    // the 2026-10-23 wedge: the gateway lock held by a LIVE pid (our
    // own — alive by definition) refuses the queue's constructor
    writeFileSync(join(root, "gateway.lock"), String(process.pid));
    const ctx = await rig(root);
    const t0 = Date.now();
    const outcome = await boot(ctx, root, { seatSettleBudgetMs: 5_000 });
    expect(outcome).toBeInstanceOf(Error);
    const message = (outcome as Error).message;
    expect(message).toMatch(/refused to settle: the row estate-queue failed at boot — estate-queue: estate-queue: gateway\.lock held by live pid \d+ \(state root .+\)/);
    expect(message).toMatch(/required seat\(s\) still absent: queue/);
    // the lock facts stand beside the throw (holder pid, the one-writer law)
    expect(message).toMatch(new RegExp("the runs gateway lock .* is held by pid " + String(process.pid) + " \\(ALIVE"));
    expect(message).not.toMatch(/never mounted/);
    expect(Date.now() - t0, "refused at the first poll — the 5s budget never ran").toBeLessThan(2_000);
  });
});
