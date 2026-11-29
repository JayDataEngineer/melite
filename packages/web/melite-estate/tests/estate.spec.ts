// estate.spec — the estate bundle's host row, pinned WITHOUT booting
// the lane (fake cordis ctx; the fake ctx.plugin RECORDS every row
// and RUNS the estate's own inline rows — exactly a real cordis's
// half of the contract — while third-party rows stay unapplied: their
// behavior belongs to their packages):
//
//   dispatch — the engine seat first, the queue row pinned with
//              repoRoot, config-carrying rows passed through
//              verbatim, bare rows applied naked;
//   rows     — the mcp/craft/agent inline rows' loud seat decisions.
//
// SEAM STUBS (below): the four wrapped lanes need what a unit lane
// cannot give — the blender/unity subprocesses (mcp-client applies), the engines
// + tools + llm seats (mcpEngines, craftEngineAutoRoute, agentEngine),
// the disclosure tree (findSkill/disclosureRoot). The stubs stand at
// THOSE seams only, to pin the ROWS' own logic (witness census,
// serialized seat attempts, loud refusals, skill reads). The wrapped
// lanes are pinned by their owners.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import estateDefault, { apply, coldInstallRoots, name, settleBudgetMs } from '../src/index.ts'
import { CARD_REGISTRY_PRIME_BOUND_MS } from '@melite/estate-queue'

const craftLane = vi.hoisted(() => ({
  mode: 'false' as 'false' | 'true' | 'reject' | 'pending',
  reason: new Error('route exploded') as unknown,
  calls: [] as Array<{ prefer: unknown }>,
  release: undefined as ((v: boolean) => void) | undefined,
}))
vi.mock('@melite/engine-craft', () => ({
  craftEngineAutoRoute: (_ctx: unknown, _say: unknown, prefer: unknown) => {
    craftLane.calls.push({ prefer })
    if (craftLane.mode === 'true') return Promise.resolve(true)
    if (craftLane.mode === 'reject') return Promise.reject(craftLane.reason)
    if (craftLane.mode === 'pending') return new Promise<boolean>((r) => { craftLane.release = r })
    return Promise.resolve(false)
  },
}))

const agentLane = vi.hoisted(() => ({
  opts: undefined as unknown,
}))
vi.mock('@melite/engine-agent', async () => {
  const { vi: vitest } = await import('vitest')
  return {
    agentEngine: vitest.fn((_ctx: unknown, opts: unknown) => { agentLane.opts = opts }),
  }
})

const mcpLane = vi.hoisted(() => ({
  calls: [] as Array<{ cfg: unknown }>,
}))
vi.mock('@melite/engine-mcp', async () => {
  const { vi: vitest } = await import('vitest')
  return { mcpEngines: vitest.fn((...args: unknown[]) => { mcpLane.calls.push({ cfg: args[1] }) }) }
})

// The models seat row: the fake ctx EXECUTES it (a real family
// registration is the provider's own package, not the estate's), so
// the awaited-mount contract is pinnable here — a refusal must fail
// the boot before any other row mounts.
const modelsLane = vi.hoisted(() => ({
  refusal: undefined as Error | undefined,
  providerMounts: 0,
  gateMounts: 0,
}))
vi.mock('@melite/comfyui-cordis/catalog-registry', () => ({
  modelsProvider: {
    name: 'engine-model-catalog',
    apply: () => {
      modelsLane.providerMounts += 1
    },
  },
  modelsCensusGate: {
    name: 'engine-model-census',
    apply: () => {
      modelsLane.gateMounts += 1
    },
  },
}))
// The composition settle (whenModelsArmed): the census gate arms
// the seat or fails it (failModelsSeat) — a family refusal crosses
// THIS door, so the fake routes modelsLane.refusal through it.
vi.mock('@melite/comfyui-cordis/models-service', () => ({
  whenModelsArmed: () =>
    modelsLane.refusal !== undefined
      ? Promise.reject(modelsLane.refusal)
      : Promise.resolve(),
}))

// Every row the fake ctx was asked to mount, in order — the atomicity
// witness for the awaited seat (a refusal must leave exactly one).
const attempted: Array<{ name: string }> = []

const discloseLane = vi.hoisted(() => ({
  root: '/tmp/disclosure-root',
  found: null as null | { bodyText: string | null; path: string },
}))
vi.mock('@melite/estate-queue', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@melite/estate-queue')>()
  return {
    ...mod,
    disclosureRoot: () => discloseLane.root,
    findSkill: (_root: unknown, _id: unknown) => discloseLane.found,
  }
})

import { mcpEngines } from '@melite/engine-mcp'
import { agentEngine } from '@melite/engine-agent'

interface Ctx {
  plugins: Array<{ name: string; cfg: unknown; row: { name?: string; apply?: (c: unknown, cfg: unknown) => unknown } }>
  plugin(row: { name?: string; apply?: unknown }, cfg?: unknown): unknown
  get(name: string, strict?: boolean): unknown
  effect(fn: () => unknown): unknown
  root: { on(): () => void }
  loader?: { entries(): Array<{ options: { name: string } }> }
  /** the estate's own fiber — uid null = disposed (cordis clears it
   *  on the disposer's first line) */
  fiber: { uid: number | null }
}

/** The fiber lifecycle states the gate reads (cordis FiberState:
 *  LOADING 1, ACTIVE 2, FAILED 3 — inlined in the vendor, spelled
 *  here for the double only). */
const FIBER_LOADING = 1
const FIBER_ACTIVE = 2
const FIBER_FAILED = 3

// A1.4 residue cure (flake-and-typed-seam-audit): the afterEach rode
// blind deletes — a shell that carried any of these (the studio-lane
// ambient MELITE_MCP_ENGINES law below) lost its value to the first
// suite run. Captured once, restored every teardown.
const ambientCriticRoute = process.env['MELITE_CRITIC_ROUTE']
const ambientAgentRoute = process.env['MELITE_AGENT_ROUTE']
const ambientMcpEngines = process.env['MELITE_MCP_ENGINES']

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  if (ambientCriticRoute === undefined) delete process.env['MELITE_CRITIC_ROUTE']
  else process.env['MELITE_CRITIC_ROUTE'] = ambientCriticRoute
  if (ambientAgentRoute === undefined) delete process.env['MELITE_AGENT_ROUTE']
  else process.env['MELITE_AGENT_ROUTE'] = ambientAgentRoute
  // The ambient-env law (dsh-ci-test-reliability): a shell that drove
  // the studio lane can carry a present-but-empty MELITE_MCP_ENGINES,
  // and the mcp-row's own config assertion reads the environment.
  if (ambientMcpEngines === undefined) delete process.env['MELITE_MCP_ENGINES']
  else process.env['MELITE_MCP_ENGINES'] = ambientMcpEngines
})

// apply is async (the models row is awaited so a family refusal
// fails the estate boot loud): mount awaits it the way cordis does.
// loaderNames builds the loader stub the bundle gate judges — absent
// (undefined) means a direct-mount rig with no tree, present means a
// lane boot with exactly those composed entry modules.
// seatsOverride seeds the fake's service store — every required seat
// present by default (the healthy lane); the settle-gate arms below
// delete one to arm the gate's refusal. rowStates drives a row's
// fiber lifecycle (the gate's truth: a LOADING row holds its
// dependents, a FAILED one refuses at once); dead names rows whose
// fiber FAILED, with the error await() rethrows — the wedge's own
// throw, read by the gate.
async function mount(
  config?: { repoRoot?: string; blenderPath?: string; allowGuttedLane?: boolean; mcpEngines?: string | string[]; criticRoute?: string; agentRoute?: string; stateRoots?: string[] | string; seatSettleBudgetMs?: number; stateRoot?: string; storeRoot?: string; acquireStallTimeoutMs?: number; durableDownloads?: boolean; downloadClaimIntervalMs?: number },
  loaderNames?: string[],
  seatsOverride?: Record<string, unknown>,
  rowStates: Record<string, number> = {},
  dead: Record<string, unknown> = {},
  estateDisposed = false,
): Promise<Ctx> {
  // The default seat map mirrors REQUIRED_SEATS (the roster export
  // is the one owner; this default is its reader-shaped fixture —
  // an override can still drop any seat to arm the gate's refusal).
  const seats: Record<string, unknown> = {
    queue: { seat: 'queue' },
    draftsRemote: { seat: 'draftsRemote' },
    benchRemote: { seat: 'benchRemote' },
    cardRegistry: { seat: 'cardRegistry' },
    provisioning: { seat: 'provisioning' },
    runs: { seat: 'runs' },
    disclose: { seat: 'disclose' },
    manage: { seat: 'manage' },
    meliteSkills: { seat: 'meliteSkills' },
    load: { seat: 'load' },
    ...(seatsOverride ?? {}),
  }
  // THE FIBER DOUBLE (2026-11-28): the gate reads every mounted
  // row's fiber — state, then await() on FAILED — so plugin()
  // returns the fiber shape cordis returns, never the row.
  const fiberOf = (name: string): { name: string; state: number; await(): Promise<unknown> } => {
    const error = dead[name]
    const state = error === undefined ? (rowStates[name] ?? FIBER_ACTIVE) : FIBER_FAILED
    const fiber = {
      name,
      state,
      async await(): Promise<unknown> {
        if (state === FIBER_FAILED) throw error
        return fiber
      },
    }
    return fiber
  }
  const ctx: Ctx = {
    plugins: [],
    plugin(row, cfg) {
      const name = String(row?.name)
      ctx.plugins.push({ name, cfg, row: row as Ctx['plugins'][0]['row'] })
      attempted.push({ name })
      // The composition rows are EXECUTED by the fake (the
      // real family registration is the provider's own package, not
      // the estate's): the mocked applies count mounts, and the
      // SETTLE (whenModelsArmed, mocked above) carries the refusal
      // contract. The subprocess stand-down wrapper executes too —
      // its branch (mount vs stand down) is the wrapper's own
      // contract, pinnable only by running it. Every other row
      // stays recorded-but-unapplied (the header's law).
      if (
        (row?.name === 'engine-model-catalog' || row?.name === 'engine-model-census') &&
        typeof row?.apply === 'function'
      ) {
        return Promise.resolve((row.apply as (c: unknown, cfg: unknown) => unknown)(ctx, cfg)).then(() => fiberOf(name))
      }
      if (row?.name === 'estate-subprocess-row' && typeof row?.apply === 'function') {
        return Promise.resolve((row.apply as (c: unknown, cfg: unknown) => unknown)(ctx, cfg)).then(() => fiberOf(name))
      }
      return fiberOf(name)
    },
    get: (name: string) => seats[name],
    effect: (fn: () => unknown) => fn(),
    root: { on: () => () => {} },
    fiber: { uid: estateDisposed ? null : 1 },
    ...(loaderNames === undefined
      ? {}
      : { loader: { entries: () => loaderNames.map((name) => ({ options: { name } })) } }),
  }
  attempted.length = 0
  await apply(ctx as never, config as never)
  return ctx
}

describe('the bundle face', () => {
  it('names melite-estate and applies through ctx.plugin', () => {
    expect(name).toBe('melite-estate')
    expect(estateDefault).toEqual({ name: 'melite-estate', apply })
  })
})

describe('dispatch — mount order is load order', () => {
  it('mounts the awaited models seat first, then the census gate, then the engines contract', async () => {
    const ctx = await mount({ repoRoot: '/tmp/pin' })
    expect(ctx.plugins.length).toBeGreaterThan(5)
    // The composition rows mount BEFORE the loop and the loop skips
    // them (identity), so each records exactly once, in settle
    // order: provider, gate. The awaited SETTLE (whenModelsArmed —
    // mocked above) is what makes a family refusal fail the whole
    // boot (below) instead of leaving a half-mounted lane.
    expect(ctx.plugins.filter((p) => p.name === 'engine-model-catalog')).toHaveLength(1)
    expect(ctx.plugins[0]?.name).toBe('engine-model-catalog')
    expect(ctx.plugins[1]?.name).toBe('engine-model-census')
    // the subprocess stand-down wrapper records first, then the
    // provider it mounts (2026-10-23: the wrapper exists because the
    // host profile may already own the seat — see the stand-down arm)
    expect(ctx.plugins[2]?.name).toBe('estate-subprocess-row')
    expect(ctx.plugins[3]?.name).toBe('LocalSubprocessRuntime')
    expect(ctx.plugins[4]?.name).toBe('engine-contract')
    expect(modelsLane.providerMounts).toBe(1)
    expect(modelsLane.gateMounts).toBe(1)
  })

  it('a family refusal fails the estate boot before any other row mounts', async () => {
    modelsLane.refusal = new Error('family "anny" refuses: unknown node')
    const ctx = await mount({ repoRoot: '/tmp/pin' }).catch((e: unknown) => e)
    try {
      expect(ctx).toBeInstanceOf(Error)
      expect((ctx as Error).message).toBe('family "anny" refuses: unknown node')
      // Atomicity: the refusal crosses the settle (failModelsSeat),
      // so the estate fiber fails its apply BEFORE the rows loop —
      // a refusal that landed mid-loop would leave the engines/MCP/
      // craft/agent seats registered on a lane whose runs, queue
      // and disclosure doors never mounted. The fake's recording
      // list proves the loop never started — the two composition
      // rows are the only mounts attempted.
      expect(attempted.map((p) => p.name)).toEqual(['engine-model-catalog', 'engine-model-census'])
    } finally {
      modelsLane.refusal = undefined
      attempted.length = 0
    }
  })

  it('a gutted loader tree refuses before any row mounts (the lane-side refusal)', async () => {
    // The 2026-10-05 replay: every @melite* bundle skipped, so the
    // tree carries DSH rows only. The gate runs before the models
    // seat — attempted holds zero rows, stronger than the
    // models-first atomicity above (which mounts one seat).
    const gutted: string[] = ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app']
    const outcome = await mount({ repoRoot: '/tmp/pin' }, gutted).catch((e: unknown) => e)
    try {
      expect(outcome).toBeInstanceOf(Error)
      expect((outcome as Error).message).toMatch(/gutted lane/)
      expect((outcome as Error).message).toMatch(/@melite\/harness-tools/)
      expect(attempted.map((p) => p.name)).toEqual([])
    } finally {
      attempted.length = 0
    }
  })

  it('a whole loader tree mounts normally past the gate', async () => {
    const ctx = await mount({ repoRoot: '/tmp/pin' }, ['@melite/harness-tools', '@deepseek-ai/dsh-web-app'])
    expect(ctx.plugins.length).toBeGreaterThan(5)
    expect(ctx.plugins[0]?.name).toBe('engine-model-catalog')
  })

  it('the degraded opt-out serves a gutted tree instead of refusing', async () => {
    const ctx = await mount({ repoRoot: '/tmp/pin', allowGuttedLane: true }, ['@deepseek-ai/dsh-web-app'])
    expect(ctx.plugins.length).toBeGreaterThan(5)
  })

  it('pins the queue row with repoRoot and passes row configs through verbatim', async () => {
    const ctx = await mount({ repoRoot: '/tmp/pin' })
    const queue = ctx.plugins.find((p) => p.name === 'estate-queue')
    // J12 + the seamless-install cure (2026-10-30): the queue row
    // carries the DERIVED pin — a named repoRoot resolves its own
    // data/runs here, so the row never sees an unpinned boot
    expect(queue?.cfg).toEqual({ repoRoot: '/tmp/pin', stateRoot: coldInstallRoots({ repoRoot: '/tmp/pin' }).stateRoot, stateRoots: [] })
    const blender = ctx.plugins.find((p) => p.name === 'mcp-client-blender')
    // No blender seat (operator ruling 2026-10-04, audit 008 M12):
    // melite mounts no MCP client of its own — the bench is a DSH
    // profile concern (dsh-provision presets: melite-foundry, game,
    // mega-blender, mega-unity).
    expect(blender).toBe(undefined)
    const mcpRow = ctx.plugins.find((p) => p.name === 'melite-engine-mcp-row')
     // optional/experimental (2026-10-12): the default seats nothing
     expect(mcpRow?.cfg).toEqual({ engines: [] })
  })


  it('threads config.stateRoot/storeRoot verbatim through the real apply — the queue pin and the provisioning forward (cold-boot audit F10.1)', async () => {
    const ctx = await mount({ stateRoot: '/srv/runs', storeRoot: '/mnt/models' })
    const queue = ctx.plugins.find((p) => p.name === 'estate-queue')
    // the explicit pin wins verbatim — never rewritten, never the
    // cold default (the pure-function tier proves the same law;
    // this arm proves the COMPOSITION threads it)
    expect(queue?.cfg).toEqual({ repoRoot: undefined, stateRoot: '/srv/runs', stateRoots: [] })
    const provisioning = ctx.plugins.find((p) => p.name === 'estate-provisioning-composition')
    expect(provisioning?.cfg).toEqual({ storeRoot: '/mnt/models' })
  })

  it('the "" shapes thread as ABSENT — the derived cold pin fires through the real apply (cold-boot audit F1)', async () => {
    const ctx = await mount({ stateRoot: '', storeRoot: '' })
    const queue = ctx.plugins.find((p) => p.name === 'estate-queue')
    expect(queue?.cfg).toEqual({ repoRoot: undefined, stateRoot: coldInstallRoots({}).stateRoot, stateRoots: [] })
    const provisioning = ctx.plugins.find((p) => p.name === 'estate-provisioning-composition')
    expect(provisioning?.cfg).toEqual({ storeRoot: coldInstallRoots({}).storeRoot })
  })

  it('a RELATIVE stateRoot refuses the whole boot before any row mounts (cold-boot audit F1)', async () => {
    await expect(mount({ stateRoot: 'data/runs' })).rejects.toThrow(
      /config\.stateRoot must be an absolute path.*voids the one-writer lock law/,
    )
  })

  it('applies bare rows naked and defaults the config face', async () => {
    const ctx = await mount()
    const craft = ctx.plugins.find((p) => p.name === 'melite-engine-craft-row')
    // V6/J12: the engine rows receive their config slice from the
    // estate config (no env seam anywhere)
    expect(craft?.cfg).toEqual({ criticRoute: undefined })
    const agent = ctx.plugins.find((p) => p.name === 'melite-engine-agent-row')
    expect(agent?.cfg).toEqual({ agentRoute: undefined })
    const queue = ctx.plugins.find((p) => p.name === 'estate-queue')
    // THE COLD DEFAULT (2026-10-30): a bare mount is the fresh
    // install's shape — the estate row pins the per-user runs tree
    // itself, so the queue never refuses an unpinned boot
    expect(queue?.cfg).toEqual({ repoRoot: undefined, stateRoot: coldInstallRoots({}).stateRoot, stateRoots: [] })
  })

  it('threads mcpEngines (string or list) to the mcp row as a resolved list', async () => {
    const ctx = await mount({ mcpEngines: 'mcp:unity, mcp:blender' })
    const mcpRow = ctx.plugins.find((p) => p.name === 'melite-engine-mcp-row')
    expect(mcpRow?.cfg).toEqual({ engines: ['mcp:unity', 'mcp:blender'] })
    const list = await mount({ mcpEngines: ['mcp:unity'] })
    expect(list.plugins.find((p) => p.name === 'melite-engine-mcp-row')?.cfg)
      .toEqual({ engines: ['mcp:unity'] })
    const empty = await mount({ mcpEngines: ' , ,' })
    expect(empty.plugins.find((p) => p.name === 'melite-engine-mcp-row')?.cfg)
      .toEqual({ engines: [] })
  })

  it('threads stateRoots (list or colon string) to the queue row as a resolved list', async () => {
    // J12's manifest-extras resolve: the list form rides verbatim, the
    // string form splits on ":" with blank segments dropped.
    const list = await mount({ stateRoots: ['/tmp/sr-a', '/tmp/sr-b'] })
    expect(list.plugins.find((p) => p.name === 'estate-queue')?.cfg)
      .toEqual({ repoRoot: undefined, stateRoot: coldInstallRoots({}).stateRoot, stateRoots: ['/tmp/sr-a', '/tmp/sr-b'] })
    const strung = await mount({ stateRoots: ' /tmp/sr-c : : /tmp/sr-d ' })
    expect(strung.plugins.find((p) => p.name === 'estate-queue')?.cfg)
      .toEqual({ repoRoot: undefined, stateRoot: coldInstallRoots({}).stateRoot, stateRoots: ['/tmp/sr-c', '/tmp/sr-d'] })
  })

  it('threads criticRoute and agentRoute to their rows verbatim', async () => {
    const ctx = await mount({ criticRoute: 'prov/model', agentRoute: 'agent/brain' })
    expect(ctx.plugins.find((p) => p.name === 'melite-engine-craft-row')?.cfg)
      .toEqual({ criticRoute: 'prov/model' })
    expect(ctx.plugins.find((p) => p.name === 'melite-engine-agent-row')?.cfg)
      .toEqual({ agentRoute: 'agent/brain' })
  })
})

type RowApply = (c: unknown, cfg: unknown) => unknown

async function rowApply(name: string): Promise<{ fn: RowApply; cfg: unknown }> {
  const ctx = await mount()
  const found = ctx.plugins.find((p) => p.name === name)
  if (found?.row.apply === undefined) throw new Error('no appliable row ' + name)
  return { fn: found.row.apply as RowApply, cfg: found.cfg }
}

function silence(): string[] {
  const lines: string[] = []
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    lines.push(args.map((a) => String(a)).join(' '))
  })
  return lines
}

function toolsCtx(tools?: Record<string, unknown>) {
  const cleanups: Array<() => void> = []
  const listeners: Array<() => void> = []
  const unsubs: string[] = []
  const ctx = {
    get: (n: string): unknown =>
      n === 'tools'
        ? tools === undefined
          ? undefined
          : { get: (k: string): unknown => tools[k] }
        : undefined,
    effect: (fn: () => () => void): unknown => {
      cleanups.push(fn())
      return undefined
    },
    root: {
      on: (ev: string, fn: () => void): (() => void) => {
        listeners.push(fn)
        return () => { unsubs.push(ev) }
      },
    },
  }
  return { ctx, cleanups, listeners, unsubs }
}

describe('Unity MCP row — intentionally not composed', () => {
  it('is absent from the estate composition', async () => {
    const ctx = await mount({ repoRoot: '/tmp/pin' })
    expect(ctx.plugins.find((p) => p.name === 'mcp-client-unity')).toBeUndefined()
  })
})

describe('melite-engine-mcp-row — the gated seat read', () => {
  it('the optional default seats NOTHING — the row announces OFF loudly (the operator law of 2026-10-12: the MCP card is experimental, opt-in)', async () => {
    const lines = silence()
    try {
      const { fn, cfg } = await rowApply('melite-engine-mcp-row')
      fn(toolsCtx().ctx, cfg)
      expect(lines.join('\n')).toContain('mcp row OFF (no engine named')
      expect(vi.mocked(mcpEngines)).not.toHaveBeenCalled()
    } finally {
      vi.restoreAllMocks()
    }
  })

  // li-l (2026-10-10, the 5+ brick): MELITE_MCP_ENGINES is the
  // operator's gate — empty names NO engine, the row announces the
  // OFF state LOUD, and mcpEngines is never called (a flapping
  // blender handshake can no longer brick the estate: no seat, no
  // cycle). The 3D cards refuse by name at the door instead.
  it('MELITE_MCP_ENGINES empty turns the row OFF loudly — no mcpEngines call, no flapping seat', async () => {
    const lines = silence()
    vi.clearAllMocks()
    process.env['MELITE_MCP_ENGINES'] = ''
    try {
      const { fn, cfg } = await rowApply('melite-engine-mcp-row')
      fn(toolsCtx().ctx, cfg)
      expect(lines.join('\n')).toContain('mcp row OFF (no engine named')
      expect(vi.mocked(mcpEngines)).not.toHaveBeenCalled()
    } finally {
      delete process.env['MELITE_MCP_ENGINES']
      vi.restoreAllMocks()
    }
  })

  // THE CONFIG HALF (V6/J12 cure): the estate config's mcpEngines
  // field (threaded as the row's engines config) is the operator's
  // only gate — the row seats exactly what the profile pins.
  it('a threaded engines list seats the row from its config', async () => {
    const lines = silence()
    vi.clearAllMocks()
    try {
      const { fn } = await rowApply('melite-engine-mcp-row')
      const ctx = toolsCtx().ctx
      fn(ctx, { engines: ['mcp:blender'] })
      expect(lines.join('\n')).toContain('{"engines":["mcp:blender"]}')
      expect(vi.mocked(mcpEngines)).toHaveBeenCalledWith(ctx, { engines: ['mcp:blender'] })
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('an unconfigured row (no env, no config) announces OFF — never a bare seat', async () => {
    const lines = silence()
    vi.clearAllMocks()
    delete process.env['MELITE_MCP_ENGINES']
    try {
      const { fn } = await rowApply('melite-engine-mcp-row')
      fn(toolsCtx().ctx, undefined)
      expect(lines.join('\n')).toContain('mcp row OFF (no engine named')
      expect(vi.mocked(mcpEngines)).not.toHaveBeenCalled()
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('a threaded engines list seats mcpEngines with the loud config line', async () => {
    const lines = silence()
    vi.clearAllMocks()
    try {
      const { fn } = await rowApply('melite-engine-mcp-row')
      const ctx = toolsCtx().ctx
      fn(ctx, { engines: ['mcp:unity', 'mcp:blender'] })
      expect(lines.join('\n')).toContain('{"engines":["mcp:unity","mcp:blender"]}')
      expect(vi.mocked(mcpEngines)).toHaveBeenCalledWith(ctx, { engines: ['mcp:unity', 'mcp:blender'] })
    } finally {
      vi.restoreAllMocks()
    }
  })
})

describe('melite-engine-craft-row — serialized late seating', () => {
  it('attempts the auto-route with no preference when the route is unnamed', async () => {
    craftLane.mode = 'false'
    craftLane.calls = []
    const { ctx, listeners } = toolsCtx()
    const { fn } = await rowApply('melite-engine-craft-row')
    await fn(ctx, undefined)
    expect(craftLane.calls).toEqual([{ prefer: undefined }])
    expect(listeners).toHaveLength(1)
  })

  it('names the critic explicitly (malformed routes fall back to auto)', async () => {
    craftLane.mode = 'false'
    craftLane.calls = []
    const craftApply = (await rowApply('melite-engine-craft-row')).fn
    craftApply(toolsCtx().ctx, { criticRoute: 'prov/model' })
    expect(craftLane.calls).toEqual([{ prefer: { provider: 'prov', model: 'model' } }])
    craftApply(toolsCtx().ctx, { criticRoute: 'noslash' })
    expect(craftLane.calls[1]).toEqual({ prefer: undefined })
  })

  it('a seated route unsubscribes and ignores later announcements', async () => {
    craftLane.mode = 'true'
    craftLane.calls = []
    const { ctx, listeners, unsubs } = toolsCtx()
    const craftApply = (await rowApply('melite-engine-craft-row')).fn
    craftApply(ctx, undefined)
    // the seating attempt settles on the microtask queue — await
    // the UNSUBSCRIBE (the .then's last act), not a fixed 20ms:
    // unsubs observed means seated, done, and off'd.
    await vi.waitFor(() => { expect(unsubs).toEqual(['llm/adapters-updated']) })
    expect(craftLane.calls).toHaveLength(1)
    expect(unsubs).toEqual(['llm/adapters-updated'])
    // post-done the announcement guard returns synchronously
    // (done — nothing spawns), so the stale call below settles
    // nothing: assert immediately, no window.
    listeners[0]?.()
    expect(craftLane.calls).toHaveLength(1)
  })

  it('a failed attempt logs LOUD and the next announcement retries', async () => {
    craftLane.mode = 'reject'
    craftLane.reason = new Error('route exploded')
    craftLane.calls = []
    const lines = silence()
    try {
      const { ctx, listeners } = toolsCtx()
      const craftApply = (await rowApply('melite-engine-craft-row')).fn
      craftApply(ctx, undefined)
      await vi.waitFor(() => { expect(lines.join('\n')).toContain('craft engine: late seat attempt failed (route exploded)') })
      expect(lines.join('\n')).toContain('craft engine: late seat attempt failed (route exploded)')
      // a messageless rejection still says something (the defensive arm).
      craftLane.reason = { custom: 1 }
      listeners[0]?.()
      await vi.waitFor(() => { expect(craftLane.calls).toHaveLength(2) })
      expect(craftLane.calls).toHaveLength(2)
      expect(lines.join('\n')).toContain('waiting for the next adapters-updated')
    } finally {
      vi.restoreAllMocks()
    }
  })

  // THE LANE-AUDIT WALL (2026-09-28): cordis's duplicate-service throw
  // ('service "melite-engine-craft" has been registered at <X>') is
  // SUCCESS wearing an error's clothes — the loader double-applied the
  // row and the SECOND construction lost the race. Treated as retryable
  // it re-armed on every adapters-updated forever (11 collision lines
  // per boot on the live lane) and held every seat door in
  // estate/pending. The fix treats exactly that message as ALREADY
  // SEATED; every OTHER rejection keeps the loud-retry law above.
  it('a duplicate-service rejection is ALREADY SEATED — one line, unsubscribe, no retry', async () => {
    craftLane.mode = 'reject'
    craftLane.reason = new Error('service "melite-engine-craft" has been registered at <melite-engine-craft-row>')
    craftLane.calls = []
    const lines = silence()
    try {
      const { ctx, listeners, unsubs } = toolsCtx()
      const craftApply = (await rowApply('melite-engine-craft-row')).fn
      craftApply(ctx, undefined)
      await vi.waitFor(() => { expect(unsubs).toEqual(['llm/adapters-updated']) })
      const logged = lines.join('\n')
      expect(logged).toContain('craft engine: already seated at <melite-engine-craft-row> — nothing to do')
      expect(logged).not.toContain('waiting for the next adapters-updated')
      expect(unsubs).toEqual(['llm/adapters-updated'])
      // the row is DONE: a later announcement must not attempt again
      // (the done guard returns synchronously — assert immediately).
      listeners[0]?.()
      expect(craftLane.calls).toHaveLength(1)
      expect(lines.filter((l) => l.includes('already seated'))).toHaveLength(1)
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('concurrent announcements serialize (one attempt at a time)', async () => {
    craftLane.mode = 'pending'
    craftLane.calls = []
    const { ctx, listeners } = toolsCtx()
    const craftApply = (await rowApply('melite-engine-craft-row')).fn
    craftApply(ctx, undefined)
    listeners[0]?.()
    listeners[0]?.()
    expect(craftLane.calls).toHaveLength(1)
    // the release settles an attempt whose continuation touches
    // only locals (busy=false — no push, no log on the false path),
    // so nothing observable follows: no quiescence window.
    craftLane.release?.(false)
  })

  it('the effect disposal unsubscribes the announcement', async () => {
    craftLane.mode = 'pending'
    craftLane.calls = []
    const { ctx, cleanups, unsubs } = toolsCtx()
    const craftApply = (await rowApply('melite-engine-craft-row')).fn
    craftApply(ctx, undefined)
    // the row seated nothing yet, but the announcement subscription
    // is live — disposal drops it (the off?.() defined arm; the
    // undefined arm is unreachable: off assigns synchronously in
    // apply before any external code can run the disposal).
    cleanups[0]?.()
    expect(unsubs).toEqual(['llm/adapters-updated'])
    // post-disposal the release settles a gate whose continuation is
    // unobservable (locals only, no log on the false path): no window.
    craftLane.mode = 'true'
    craftLane.release?.(false)
  })
})

describe('melite-engine-agent-row — the named brain or a loud refusal', () => {
  it('refuses LOUD without MELITE_AGENT_ROUTE (never a default brain)', async () => {
    const lines = silence()
    try {
      const agentApply = (await rowApply('melite-engine-agent-row')).fn
      agentApply(toolsCtx().ctx, undefined)
      expect(vi.mocked(agentEngine)).not.toHaveBeenCalled()
      expect(lines.join('\n')).toContain("engine 'agent' NOT seated")
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('a malformed route refuses the same way', async () => {
    const lines = silence()
    try {
      const agentApply = (await rowApply('melite-engine-agent-row')).fn
      agentApply(toolsCtx().ctx, undefined)
      expect(vi.mocked(agentEngine)).not.toHaveBeenCalled()
      expect(lines.join('\n')).toContain("engine 'agent' NOT seated")
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('a named route seats with the spawn-injection reader', async () => {
    vi.mocked(agentEngine).mockClear()
    const agentApply = (await rowApply('melite-engine-agent-row')).fn
    agentApply(toolsCtx().ctx, { agentRoute: 'prov/model' })
    const opts = agentLane.opts as {
      provider: string
      model: string
      skills: { read(id: string): Promise<string | null> }
    }
    expect(opts.provider).toBe('prov')
    expect(opts.model).toBe('model')
    // unknown skills read null (the engine refuses the skill at stage start)
    discloseLane.found = null
    await expect(opts.skills.read('nope')).resolves.toBe(null)
    // body-text skills ride verbatim (no disk touch)
    discloseLane.found = { bodyText: '# skill', path: '/nowhere.md' }
    await expect(opts.skills.read('s')).resolves.toBe('# skill')
    // leaf-file skills read off disk; unreadable leaves read null
    const dir = mkdtempSync(join(tmpdir(), 'estate-skill-'))
    try {
      writeFileSync(join(dir, 's.md'), '# leaf')
      discloseLane.found = { bodyText: null, path: join(dir, 's.md') }
      await expect(opts.skills.read('s')).resolves.toBe('# leaf')
      discloseLane.found = { bodyText: null, path: join(dir, 'gone.md') }
      await expect(opts.skills.read('s')).resolves.toBe(null)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

// ── THE SETTLE GATE (2026-10-23 lane wedge) ─────────────────────────
//
// THE BURN: five consecutive lane boots served /v1/model-catalog 200
// while every queue-plane door answered honest seatless 502s — a
// dead queue row (gateway.lock held by a live pid) threw inside its
// fire-and-forget fiber, cordis resolved the child's promise anyway,
// and the estate settled GREEN with no seat mounted. The registry
// walk found the fiber state=3 FAILED and the estate fiber state=2
// ACTIVE in the same breath. The cure: after the rows loop, the
// apply demands the queue plane's required seats go strict-active
// (the same read the doors use) within a budget, or the WHOLE estate
// refuses — a half-up lane is a failed lane, not a served one.
describe('the settle gate — a half-up estate refuses loud', () => {
  it('boots green when every required seat is strict-active', async () => {
    const ctx = await mount({ repoRoot: '/tmp/pin', seatSettleBudgetMs: 500 })
    expect(ctx.plugins.filter((p) => p.name === 'estate-queue')).toHaveLength(1)
  })

  it('a dead queue row fails the whole boot, naming the seat that never came up', async () => {
    const outcome = await mount(
      { repoRoot: '/tmp/pin', seatSettleBudgetMs: 50 },
      undefined,
      { queue: undefined },
    ).catch((e: unknown) => e)
    expect(outcome).toBeInstanceOf(Error)
    expect((outcome as Error).message).toMatch(/refused to settle/)
    expect((outcome as Error).message).toMatch(/\bqueue\b/)
    // no row FAILED in this rig and none is LOADING — the verdict is
    // the honest one: nothing provides the seat and nothing is on its
    // way (a FAILED row's own throw is the arm below); the refusal
    // still names the wedge class AND the doors symptom so the
    // operator reads ONE log line and knows where to look
    expect((outcome as Error).message).toMatch(/queue never mounted after 50ms/)
    expect((outcome as Error).message).toMatch(/2026-10-23 lane wedge class/)
    expect((outcome as Error).message).toMatch(/half-up/)
  })

  it('the budget is bounded — the gate never hangs the boot', async () => {
    const t0 = Date.now()
    await mount(
      { repoRoot: '/tmp/pin', seatSettleBudgetMs: 120 },
      undefined,
      { runs: undefined, provisioning: undefined },
    ).catch(() => {})
    // 120ms budget + at most one 250ms poll tick past it: far under
    // any hang threshold (a wedged await here would blow the test
    // timeout instead)
    expect(Date.now() - t0).toBeLessThan(2_000)
  })

  // ── THE SLOW-ENGINE BURN (2026-11-28, the settle window under a slow
  // engine) ───────────────────────────────────────────────────────────
  //
  // THE BURN: on a swapped, loaded box the lane's boot refused with
  // "seat(s) cardRegistry, provisioning, runs, disclose, load never
  // activated within 30000ms — a required row died silently". Nothing
  // died. The card registry's boot census (/object_info, bounded at
  // 60s) was still in flight; its four dependents sat PENDING behind
  // it (cordis ctx.get is strict: a seat reads undefined until its
  // providing fiber is ACTIVE); the gate's 30s budget expired first —
  // the two abort clocks disagreed by construction, one fetch starved
  // five seats, and the verdict was false. Three cures, three arms.
  it('the default budget rides the census bound — the two abort clocks agree by construction; a configured value wins verbatim', () => {
    expect(settleBudgetMs({})).toBe(CARD_REGISTRY_PRIME_BOUND_MS + 5_000)
    // the law, not the literal: the default is strictly PAST the bound
    expect(settleBudgetMs({})).toBeGreaterThan(CARD_REGISTRY_PRIME_BOUND_MS)
    expect(settleBudgetMs({ seatSettleBudgetMs: 120 })).toBe(120)
  })

  it('a FAILED row refuses at the FIRST poll with its own error verbatim — never after the budget, never as "died silently"', async () => {
    const t0 = Date.now()
    const outcome = await mount(
      { repoRoot: '/tmp/pin', seatSettleBudgetMs: 5_000 },
      undefined,
      { queue: undefined },
      {},
      { 'estate-queue': new Error('the runs gateway lock /tmp/pin/data/runs/gateway.lock is held by pid 4242 (ALIVE — another estate owns this root)') },
    ).catch((e: unknown) => e)
    expect(outcome).toBeInstanceOf(Error)
    const message = (outcome as Error).message
    // the 2026-10-23 wedge's own throw, read off the fiber — the
    // line the operator never found in the fiber log is the refusal
    expect(message).toMatch(/refused to settle: the row estate-queue failed at boot — estate-queue: the runs gateway lock .* is held by pid 4242/)
    expect(message).toMatch(/required seat\(s\) still absent: queue/)
    expect(message).toMatch(/half-up/)
    expect(message).not.toMatch(/died silently/)
    // refused before the 5s budget could matter
    expect(Date.now() - t0).toBeLessThan(2_000)
  })

  it('a non-Error rejection is still named (String), never dropped', async () => {
    const outcome = await mount(
      { repoRoot: '/tmp/pin', seatSettleBudgetMs: 5_000 },
      undefined,
      { queue: undefined },
      {},
      { 'estate-queue': 'raw string death' },
    ).catch((e: unknown) => e)
    expect((outcome as Error).message).toMatch(/the row estate-queue failed at boot — estate-queue: raw string death/)
  })

  it('a LOADING row is never called dead — the verdict names the row, its census bound, and the configured budget (the five starved seats, verbatim)', async () => {
    // the burn's shape: the registry row LOADING (its census in
    // flight), its dependents without a provider YET (PENDING — their
    // apply never ran), and a budget shorter than the census bound
    const outcome = await mount(
      { repoRoot: '/tmp/pin', seatSettleBudgetMs: 50 },
      undefined,
      { cardRegistry: undefined, provisioning: undefined, runs: undefined, disclose: undefined, load: undefined },
      { 'estate-card-registry': FIBER_LOADING },
    ).catch((e: unknown) => e)
    const message = (outcome as Error).message
    expect(message).toMatch(/refused to settle: seat\(s\) cardRegistry, provisioning, runs, disclose, load still activating after 50ms/)
    expect(message).toMatch(/the row estate-card-registry is LOADING inside its own bounds \(the card registry's live engine census is bounded at 60000ms; a slow engine is not a dead row\), its dependents PENDING behind it/)
    expect(message).toMatch(/the configured seatSettleBudgetMs 50ms is shorter than that bound — raise it or unset it \(the default rides the bound\)/)
    expect(message).not.toMatch(/never mounted/)
    expect(message).not.toMatch(/died silently/)
    expect(message).toMatch(/half-up/)
  })

  it('with no row loading, a missing seat is truly unprovided — "never mounted", the wedge class named', async () => {
    const outcome = await mount(
      { repoRoot: '/tmp/pin', seatSettleBudgetMs: 50 },
      undefined,
      { queue: undefined, cardRegistry: undefined, load: undefined },
    ).catch((e: unknown) => e)
    const message = (outcome as Error).message
    expect(message).toMatch(/refused to settle: seat\(s\) queue, cardRegistry, load never mounted after 50ms/)
    expect(message).toMatch(/nothing provides them and no row is loading \(every row is ACTIVE, PENDING on an inject nothing provides, or stood down\): a dead dependency chain, or REQUIRED_SEATS names a seat no row provides/)
    expect(message).toMatch(/the 2026-10-23 lane wedge class: check the queue row's state-root lock/)
    expect(message).not.toMatch(/still activating/)
  })

  it('a LOADING row that is NOT the registry is still a loading row — the verdict never hardcodes the burn', async () => {
    const outcome = await mount(
      { repoRoot: '/tmp/pin', seatSettleBudgetMs: 50 },
      undefined,
      { load: undefined },
      { 'estate-load': FIBER_LOADING },
    ).catch((e: unknown) => e)
    expect((outcome as Error).message).toMatch(/seat\(s\) load still activating after 50ms — the row estate-load is LOADING/)
  })

  it('a composition disposed mid-settle stops waiting — quietly, at the next poll, never the budget (the teardown arm)', async () => {
    const t0 = Date.now()
    // seats missing and a row loading: a boot that would otherwise
    // refuse at the budget — but the estate's fiber is already
    // disposed, so the gate returns and the boot ends with the owner's
    // call (no refusal for a composition that is being torn down)
    const ctx = await mount(
      { repoRoot: '/tmp/pin', seatSettleBudgetMs: 5_000 },
      undefined,
      { cardRegistry: undefined },
      { 'estate-card-registry': FIBER_LOADING },
      {},
      true,
    )
    expect(ctx.fiber.uid).toBeNull()
    expect(Date.now() - t0).toBeLessThan(1_000)
  })

  it('on the DEFAULT budget the expiry never blames a configured value — it names the row whose work outlived its own bound', async () => {
    // the default is 65s on the real clock; fake timers ride the
    // gate's own Date.now()/setTimeout reads so the arm walks the
    // real loop without the wall wait
    vi.useFakeTimers()
    try {
      const pending = mount(
        { repoRoot: '/tmp/pin' },
        undefined,
        { cardRegistry: undefined },
        { 'estate-card-registry': FIBER_LOADING },
      ).catch((e: unknown) => e)
      await vi.advanceTimersByTimeAsync(CARD_REGISTRY_PRIME_BOUND_MS + 5_000 + 1_000)
      const outcome = await pending
      const message = (outcome as Error).message
      expect(message).toMatch(/seat\(s\) cardRegistry still activating after 65000ms/)
      expect(message).toMatch(/the default budget rode that bound \(65000ms\) and still expired — the loading row's own work outlived its bound \(a defect in that row, not a slow engine\)/)
      expect(message).not.toMatch(/configured seatSettleBudgetMs/)
    } finally {
      vi.useRealTimers()
    }
  })
})

// ── THE SUBPROCESS STAND-DOWN (2026-10-23 double-registration) ──────
//
// THE BURN: the host profile's own spawn rows register the
// LocalSubprocessRuntime service before the estate mounts, the
// estate's row 1 then throws 'service "subprocess" has been
// registered' inside its fiber, and cordis buries the throw — a
// FAILED fiber on every boot that no log line names. The seat
// EXISTS (the host's provider); the estate's demand to be the only
// provider was the bug. The wrapper stands down loud instead.
describe('the subprocess row — stand down when the host already provides', () => {
  it('mounts the provider when the seat is absent', async () => {
    const ctx = await mount({ repoRoot: '/tmp/pin' })
    expect(ctx.plugins.filter((p) => p.name === 'LocalSubprocessRuntime')).toHaveLength(1)
  })

  it('stands down (mounts nothing) when the host profile already registered the seat', async () => {
    const lines: string[] = []
    const spy = vi.spyOn(console, 'log').mockImplementation((m: string) => { lines.push(m) })
    try {
      const ctx = await mount(
        { repoRoot: '/tmp/pin' },
        undefined,
        { subprocess: { seat: 'subprocess' } },
      )
      expect(ctx.plugins.filter((p) => p.name === 'LocalSubprocessRuntime')).toHaveLength(0)
      expect(lines.some((l) => l.includes('stands down'))).toBe(true)
    } finally {
      spy.mockRestore()
    }
  })
})

// ── THE PREFLIGHT BOOT NOTE (audit 019 C3) ───────────────────────────
//
// One console note naming every setup miss with its door, fired once
// after boot through the manage seat's own preflight verb — instead
// of null presence + mid-run burns. The brain axis is the agent-row's
// note (one home); this row owns the engine-plane five.
describe('melite-preflight-note — the boot note rides the manage seat', () => {
  it('mounts after the manage provider (the seat exists before the note defers to it)', async () => {
    const ctx = await mount({ repoRoot: '/tmp/pin' })
    const names = ctx.plugins.map((p) => p.name)
    const at = names.indexOf('melite-preflight-note')
    const manageAt = names.indexOf('estate-manage')
    expect(at).toBeGreaterThan(-1)
    expect(manageAt).toBeGreaterThan(-1)
    expect(at).toBeGreaterThan(manageAt)
  })

  it('voices every miss the verb names (one MISS line each), through the seat door', async () => {
    const lines = silence()
    try {
      const noteApply = (await rowApply('melite-preflight-note')).fn
      const calls: Array<Record<string, unknown> | undefined> = []
      const fakeCtx = {
        get: (n: string): unknown =>
          n === 'manage'
            ? {
                act: (doc: Record<string, unknown>) => {
                  calls.push(doc)
                  return Promise.resolve({
                    detail: '5 axis(es) checked, 2 miss(es): engine, wiring',
                    misses: [
                      'engine: miss — unreachable at http://x — door: endpoint_set',
                      'wiring: miss — none registered — door: provision paths',
                    ],
                  })
                },
              }
            : undefined,
        effect: (fn: () => unknown): unknown => fn(),
        // fire the defer immediately: the note runs in-test
        timeout: (cb: () => void): (() => void) => { cb(); return () => {} },
      }
      noteApply(fakeCtx as never, undefined)
      await new Promise((r) => setTimeout(r, 0))
      expect(calls).toEqual([{ action: 'preflight' }])
      expect(lines.filter((l) => l.includes('preflight MISS engine:')).length).toBe(1)
      expect(lines.filter((l) => l.includes('preflight MISS wiring:')).length).toBe(1)
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('all-green answers one summary line, not a MISS roster', async () => {
    const lines = silence()
    try {
      const noteApply = (await rowApply('melite-preflight-note')).fn
      const fakeCtx = {
        get: (n: string): unknown =>
          n === 'manage'
            ? { act: () => Promise.resolve({ detail: '5 axis(es) checked, all green', misses: [] }) }
            : undefined,
        effect: (fn: () => unknown): unknown => fn(),
        timeout: (cb: () => void): (() => void) => { cb(); return () => {} },
      }
      noteApply(fakeCtx as never, undefined)
      await new Promise((r) => setTimeout(r, 0))
      expect(lines.some((l) => l.includes('preflight: 5 axis(es) checked, all green'))).toBe(true)
      expect(lines.some((l) => l.includes('MISS'))).toBe(false)
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('a seatless lane says so loud; a failed act is one line, never a wedged boot', async () => {
    const lines = silence()
    try {
      const noteApply = (await rowApply('melite-preflight-note')).fn
      noteApply({ get: () => undefined, effect: (fn: () => unknown) => fn(), timeout: (cb: () => void) => { cb(); return () => {} } } as never, undefined)
      await new Promise((r) => setTimeout(r, 0))
      expect(lines.some((l) => l.includes('the manage seat is absent on this lane'))).toBe(true)

      lines.length = 0
      const throwing = {
        get: (n: string): unknown =>
          n === 'manage' ? { act: () => Promise.reject(new Error('seat wedged')) } : undefined,
        effect: (fn: () => unknown): unknown => fn(),
        timeout: (cb: () => void): (() => void) => { cb(); return () => {} },
      }
      noteApply(throwing as never, undefined)
      await new Promise((r) => setTimeout(r, 0))
      expect(lines.some((l) => l.includes('preflight note failed') && l.includes('seat wedged'))).toBe(true)
    } finally {
      vi.restoreAllMocks()
    }
  })

  // THE COVERAGE ARMS (2026-11-14 debt battery): the note's shaped
  // answers get their firing arms — a non-list misses roster and a
  // detail-less green both state their honest line, and a non-Error
  // rejection names itself through the String voice.
  it('a non-list misses roster answers the green line; a detail-less green names the default', async () => {
    const lines = silence()
    try {
      const noteApply = (await rowApply('melite-preflight-note')).fn
      const shapeless = {
        get: (n: string): unknown =>
          n === 'manage' ? { act: () => Promise.resolve({ misses: 'engine unreachable' }) } : undefined,
        effect: (fn: () => unknown): unknown => fn(),
        timeout: (cb: () => void): (() => void) => { cb(); return () => {} },
      }
      noteApply(shapeless as never, undefined)
      await new Promise((r) => setTimeout(r, 0))
      expect(lines.some((l) => l.includes('preflight: all axes green'))).toBe(true)

      lines.length = 0
      const bare = {
        get: (n: string): unknown =>
          n === 'manage' ? { act: () => Promise.resolve({ misses: [] }) } : undefined,
        effect: (fn: () => unknown): unknown => fn(),
        timeout: (cb: () => void): (() => void) => { cb(); return () => {} },
      }
      noteApply(bare as never, undefined)
      await new Promise((r) => setTimeout(r, 0))
      expect(lines.some((l) => l.includes('preflight: all axes green'))).toBe(true)
      expect(lines.some((l) => l.includes('MISS'))).toBe(false)
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('a non-Error rejection still names itself (the String voice, never [object Object])', async () => {
    const lines = silence()
    try {
      const noteApply = (await rowApply('melite-preflight-note')).fn
      const primitive = {
        get: (n: string): unknown =>
          n === 'manage' ? { act: () => Promise.reject('wire snapped') } : undefined,
        effect: (fn: () => unknown): unknown => fn(),
        timeout: (cb: () => void): (() => void) => { cb(); return () => {} },
      }
      noteApply(primitive as never, undefined)
      await new Promise((r) => setTimeout(r, 0))
      expect(lines.some((l) => l.includes('preflight note failed') && l.includes('wire snapped'))).toBe(true)
    } finally {
      vi.restoreAllMocks()
    }
  })
})

// ── THE COVERAGE ARMS (2026-11-14 debt battery): the composition's
// own faces get their firing arms — the deployment forward and the
// settle refusal's lock facts. ──

describe('the deployment face forward — the provisioning fields ride one declaration', () => {
  it('threads the stall window, durability word, and claim cadence into the provisioning row (the 2026-10-21/2026-11-01 seats)', async () => {
    const ctx = await mount({
      repoRoot: '/tmp/pin',
      storeRoot: '/mnt/models',
      acquireStallTimeoutMs: 45_000,
      durableDownloads: true,
      downloadClaimIntervalMs: 5_000,
    })
    const provisioning = ctx.plugins.find((p) => p.name === 'estate-provisioning-composition')
    expect(provisioning?.cfg).toEqual({
      storeRoot: '/mnt/models',
      acquireStallTimeoutMs: 45_000,
      durableDownloads: true,
      downloadClaimIntervalMs: 5_000,
    })
  })
})

describe('the settle refusal\u2019s lock facts (the cold-boot audit F4)', () => {
  /** A settle-refusal mount with the queue seat dead and a gateway
   *  lock pre-written at the pinned state root. */
  async function refusedWithLock(content: string): Promise<Error> {
    const stateRoot = mkdtempSync(join(tmpdir(), 'estate-lock-'))
    writeFileSync(join(stateRoot, 'gateway.lock'), content)
    try {
      const outcome: unknown = await mount(
        { repoRoot: '/tmp/pin', stateRoot, seatSettleBudgetMs: 50 },
        undefined,
        { queue: undefined },
      ).catch((e: unknown) => e)
      return outcome as Error
    } finally {
      rmSync(stateRoot, { recursive: true, force: true })
    }
  }

  it('a lock held by a LIVE pid names the holder and the one-writer law', async () => {
    const outcome = await refusedWithLock(String(process.pid))
    expect(outcome).toBeInstanceOf(Error)
    expect((outcome as Error).message).toMatch(new RegExp('held by pid ' + String(process.pid)))
    expect((outcome as Error).message).toMatch(/ALIVE — another estate owns this root \(one writer per root\)/)
  })

  it('a lock held by a DEAD pid names the stale lock and its steal', async () => {
    const outcome = await refusedWithLock('2147483646')
    expect(outcome).toBeInstanceOf(Error)
    expect((outcome as Error).message).toMatch(/held by pid 2147483646/)
    expect((outcome as Error).message).toMatch(/dead — a stale lock the next acquire steals; the queue died for another reason/)
  })

  it('an unreadable lock names the bytes it found (never a silent guess)', async () => {
    const outcome = await refusedWithLock('estate daemon')
    expect(outcome).toBeInstanceOf(Error)
    expect((outcome as Error).message).toMatch(/present but unreadable/)
    expect((outcome as Error).message).toMatch(/"estate daemon"/)
  })
})
