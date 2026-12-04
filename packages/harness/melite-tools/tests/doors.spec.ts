// doors.ts walls, live plane (vitest, fake host + fake llm seam +
// real fs fixtures under data/input, cleaned up — no network): apply
// wiring, catalog, enhance one-shot + sweep, uploads, input preview,
// and the /v1 prefix door's discovery + seat lanes.
// models boot first (ledger li-cq: nothing fires at import — this
// spec's enhance sweep resolves model keys through the booted
// table, so it owns the boot the way the estate-queue specs do).
import '../../../../tests/helpers/boot-models.ts'
import { describe, test, afterEach, beforeEach } from 'vitest'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import * as http from 'node:http'
import * as fs from 'node:fs/promises'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import * as path from 'node:path'
import * as os from 'node:os'
import { Context } from '@deepseek-ai/cordis'
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
import { apply, inject, ESTATE_PENDING_GRACE_MS, ESTATE_PENDING_REARM_MS } from '../src/doors.ts'
import type { PendingGateStamps } from '../src/doors.ts'
import { buildSkillIndex, disclosureRoot } from '@melite/estate-queue'
import { resolveRepoRoot } from '@melite/comfyui-cordis'
import type { LlmStreamSeam } from '../src/llm-complete.ts'

const JSON_REPLY = '{"positive":"P","negative":"N"}'
const TAG = 'doors-' + process.pid + '-'

// ── fakes ─────────────────────────────────────────────────────────

interface SeenLlm {
  systems: string[]
  temps: unknown[]
}

function fakeLlm(opts?: { dead?: boolean; explode?: boolean; zai?: boolean }): LlmStreamSeam & SeenLlm {
  const systems: string[] = []
  const temps: unknown[] = []
  const providers = [
    { id: 'opencode-go', models: ['muse-spark', 'muse-spark-1.3-contributor'] },
    { id: 'deepseek-official', models: ['deepseek-chat'] },
    // The operator's vision route (the host default under vision
    // sessions) — the door preference pins ride this pair.
    ...(opts?.zai === true ? [{ id: 'zai', models: ['glm-5v-turbo'] }] : []),
  ]
  return {
    systems,
    temps,
    listProviders: () => {
      if (opts?.explode) throw new Error('llm seam down')
      return providers.map((p) => ({ id: p.id }))
    },
    listModels: async (provider: string) =>
      (providers.find((p) => p.id === provider)?.models ?? []).map((id) => ({ id })),
    stream: (o: { provider: string; model: string; system?: string; temperature?: number }) => {
      if (typeof o.system === 'string') systems.push(o.system)
      temps.push('temperature' in o ? o.temperature : undefined)
      async function* gen(): AsyncGenerator<unknown> {
        if (opts?.dead) {
          yield { type: 'finish', reason: { kind: 'error', failure: { message: 'quota dead', code: 'AUTH' } } }
          return
        }
        yield { type: 'text-delta', text: JSON_REPLY }
        yield { type: 'finish', reason: { kind: 'stop' } }
      }
      return gen() as AsyncIterable<never>
    },
  } as unknown as LlmStreamSeam & SeenLlm
}

interface Route {
  kind: string
  path: string
  handler: (req: unknown, res: unknown) => void
}

interface Host {
  routes: Route[]
  labels: string[]
}

function fakeHost(opts?: {
  llm?: LlmStreamSeam
  defaultModel?: unknown
  getThrows?: boolean
  schemas?: Array<{ name: string; description?: string }>
  /** the browser carrier's own verdict: 403 untrusted, 401
   *  unauthenticated, undefined admits (the auth-gate arms) */
  connectionRejection?: number
  /** the engines contract's ids face: the estate config's mcpEngines
   *  field seats ids 'mcp:<server>' here — the MCP card's OPT-IN
   *  signal (error j2); undefined leaves the seat unmounted. */
  engines?: string[]
  /** the estate queue seat's state root: the skill census's
   *  selection rides it (the §8.3 writer-root cure); undefined
   *  leaves the seat unmounted (the repo fallback stands). */
  queueStateRoot?: string
}): { host: unknown; routes: Route[]; labels: string[] } {
  const routes: Route[] = []
  const labels: string[] = []
  const host = {
    effect: (fn: () => void, label?: string) => {
      labels.push(label ?? '')
      fn()
      return () => {}
    },
    llm: opts?.llm ?? fakeLlm(),
    logger: { info: () => {}, warn: () => {} },
    registry: { values: () => [] },
    tools: {
      schemas: () => opts?.schemas ?? [
        { name: 'melite_discover', description: 'discover things' },
        { name: 'melite_flow' },
      ],
    },
    webServer: {
      port: 3080,
      register: (route: Route) => {
        routes.push(route)
        return () => {}
      },
    },
    get: (serviceName: string) => {
      if (opts?.getThrows) throw new Error('no such service')
      if (serviceName === 'agentDefaultModel') return opts?.defaultModel
      // the engines seat (the MCP card's opt-in signal — error j2)
      if (serviceName === 'engines' && opts?.engines !== undefined) {
        return { ids: () => [...opts.engines!] }
      }
      // the estate queue seat (the skill census's writer root — the
      // §8.3 cure): the stub READS the state root the way the real
      // seat carries it
      if (serviceName === 'queue' && opts?.queueStateRoot !== undefined) {
        return { stateRoot: opts.queueStateRoot }
      }
      // the DSH browser carrier (the /v1 auth gate probes for it)
      if (serviceName === 'connection' && opts?.connectionRejection !== undefined) {
        // the stub READS the argument the way the real seam does: the
        // audit's catch was a stub that ignored it, so passing
        // `req.headers` instead of `{ headers }` stayed invisible here
        // while every real lane 400'd.
        return {
          requestRejection: (request: { headers?: Record<string, string> }): number => {
            const host = request.headers?.['host']
            if (request.headers === undefined || host === undefined) {
              throw new TypeError('Cannot read properties of undefined (reading "host")')
            }
            return opts.connectionRejection as number
          },
        }
      }
      return undefined
    },
  }
  return { host, routes, labels }
}

const DEFAULT_MODEL = {
  currentSelection: () => ({ provider: 'opencode-go', model: 'muse-spark' }),
}

function boot(opts?: Parameters<typeof fakeHost>[0]): Host & { host: unknown } {
  const h = fakeHost(opts)
  apply(h.host as never, {})
  return h as Host & { host: unknown }
}

/** boot with a door CONFIG (the preference arm's carrier). */
function bootCfg(config: Record<string, unknown>, opts?: Parameters<typeof fakeHost>[0]): Host {
  const h = fakeHost(opts)
  apply(h.host as never, config)
  return h as Host
}

interface ReqOpts {
  method?: string
  url?: string
  body?: unknown
  raw?: string
  emitError?: string
  emitRawError?: unknown
  junkData?: boolean
  /** the request headers (the auth gate hands these to the browser
   *  carrier, which reads `host` — a request without one is what the
   *  real seam throws on) */
  headers?: Record<string, string>
}

function fakeReq(opts: ReqOpts = {}): EventEmitter & { method?: string; url?: string; headers: Record<string, string> } {
  const req = new EventEmitter() as EventEmitter & { method?: string; url?: string; headers: Record<string, string> }
  req.headers = opts.headers ?? {}
  if (opts.method !== undefined) req.method = opts.method
  if (opts.url !== undefined) req.url = opts.url
  process.nextTick(() => {
    if (opts.emitError) {
      req.emit('error', new Error(opts.emitError))
      return
    }
    if (opts.emitRawError !== undefined) {
      req.emit('error', opts.emitRawError)
      return
    }
    if (opts.junkData) req.emit('data')
    if (opts.raw !== undefined) req.emit('data', Buffer.from(opts.raw))
    else if (opts.body !== undefined) req.emit('data', Buffer.from(JSON.stringify(opts.body)))
    req.emit('end')
  })
  return req
}

interface ResHandle {
  res: EventEmitter & {
    writeHead: (s: number, h: unknown) => unknown
    end: (d?: unknown) => void
    writableEnded: boolean
  }
  done: Promise<{ status: number; text: string }>
  heads: () => number
}

function fakeRes(opts?: { writeHeadThrowsOnce?: boolean }): ResHandle {
  let status = 0
  const chunks: Buffer[] = []
  let writeHeads = 0
  let resolve!: (v: { status: number; text: string }) => void
  const done = new Promise<{ status: number; text: string }>((r) => { resolve = r })
  const res = new EventEmitter() as ResHandle['res']
  res.writableEnded = false
  res.writeHead = (s: number) => {
    writeHeads++
    if (opts?.writeHeadThrowsOnce && writeHeads === 1) throw new Error('socket blew up')
    status = s
    return res
  }
  res.end = (d?: unknown) => {
    if (d !== undefined) chunks.push(Buffer.isBuffer(d) ? d : Buffer.from(d as Uint8Array))
    res.writableEnded = true
    resolve({ status, text: Buffer.concat(chunks).toString('utf8') })
    res.emit('close')
  }
  return { res, done, heads: () => writeHeads }
}

async function call(
  routes: Route[],
  routePath: string,
  opts: ReqOpts = {},
  resOpts?: Parameters<typeof fakeRes>[0],
): Promise<{ status: number; body: unknown; text: string; req: unknown; res: unknown }> {
  const route = routes.find((r) => r.path === routePath)
  assert.ok(route, 'no route mounted at ' + routePath)
  const req = fakeReq(opts)
  const { res, done } = fakeRes(resOpts)
  route.handler(req, res)
  const { status, text } = await done
  let body: unknown = null
  try {
    body = text.length > 0 ? JSON.parse(text) : null
  } catch {
    body = null
  }
  return { status, body, text, req, res }
}

// fs fixtures live under the estate input dir (the rail's own law);
// every created path is tracked and removed in afterEach.
const created: string[] = []
afterEach(async () => {
  while (created.length > 0) {
    const p = created.pop()!
    await fs.rm(p, { recursive: true, force: true }).catch(() => {})
  }
})


async function inputDir(): Promise<string> {
  const dir = path.join(resolveRepoRoot(), 'data', 'input')
  await fs.mkdir(dir, { recursive: true })
  return dir
}

const SIG = AbortSignal.timeout(5000)
void SIG

// ── apply wiring ──────────────────────────────────────────────────

describe('doors apply', () => {
  test('inject names the web-only plane; seven routes mount under ONE seat effect per mount (the /poser prefix mount died with the no-proxy law, 2026-09-16; the seat law, 2026-12-04)', () => {
    assert.deepEqual(inject, ['webServer', 'llm', 'tools'])
    const h = boot({ defaultModel: DEFAULT_MODEL })
    assert.deepEqual(
      h.routes.map((r) => r.kind + ' ' + r.path),
      [
        'exact /melite-tools/catalog',
        'exact /melite-tools/enhance',
        'exact /v1/llm/enhance',
        'exact /v1/uploads',
        'prefix /v1/assets/inputs',
        'exact /v1/uploads/lora',
        'prefix /v1',
      ],
    )
    // ONE effect per mount — the seat (the routes' lifetime is the
    // host's, not the mount's: doors-seat.spec.ts rides the law; the
    // seven per-route effects this arm used to count were what made a
    // second preset's mount throw on the duplicate path)
    assert.deepEqual(h.labels, ['melite-tools: doors seat'])
  })

  test('config defaults when omitted', () => {
    const h = fakeHost({ defaultModel: DEFAULT_MODEL })
    apply(h.host as never)
    assert.equal(h.routes.length, 7)
  })

  test('a staggered child-fiber composition returns typed pending until its seat is active, then preserves missing-seat 502', async () => {
    const ctx = new Context()
    const routes: Route[] = []
    ctx.provide('webServer', {
      port: 0,
      register: (route: Route) => {
        routes.push(route)
        return () => {}
      },
    } as never)
    ctx.provide('llm', fakeLlm() as never)
    ctx.provide('tools', { schemas: () => [] } as never)
    const estateRuns = ctx.plugin({
      name: 'estate-runs',
      inject: ['queue'],
      apply: (child: Context) => {
        child.provide('runs', {
          validate: async () => ({ ok: true }),
        })
      },
    })
    const door = ctx.plugin({ name: 'melite-tools-doors', inject, apply: apply as never }) // the provides above satisfy the door's private CtxView at runtime; cordis's Plugin type can't see them
    try {
      await door
      await Promise.resolve()
      const pending = await call(routes, '/v1', {
        method: 'POST',
        url: 'http://localhost/v1/flows/validate',
        body: {},
      })
      assert.equal(pending.status, 503)
      assert.deepEqual(pending.body, {
        error: 'estate composition is still activating',
        code: 'estate/pending',
        pending: true,
      })
      ctx.provide('queue', {})
      await estateRuns
      const ready = await call(routes, '/v1', {
        method: 'POST',
        url: 'http://localhost/v1/flows/validate',
        body: {},
      })
      assert.equal(ready.status, 200)
      const missing = await call(routes, '/v1', {
        method: 'POST',
        url: 'http://localhost/v1/manage',
        body: {},
      })
      assert.equal(missing.status, 502)
      assert.match(String((missing.body as { error: string }).error), /no seat on this lane serves/)
    } finally {
      await estateRuns.dispose()
      await door.dispose()
    }
  })

  test('THE PENDING GRACE (the 3088 brick, 2026-09-26): a fiber WEDGED mid-transition past the grace no longer bricks seat doors — the seat probe\'s own voice answers', async () => {
    // The staggered wall above pins the BOOT RACE (pending until the
    // parent provides the dependency). This wall pins the OTHER side
    // of the same gate: a fiber that NEVER settles — the exact shape
    // a failed plugin-tree reload or a hung MCP seat handshake
    // leaves on a live host (live proof: 10 hours of
    // "still activating" on 3088 while every non-seat door served
    // fine). "Still activating" is honest for seconds; past the
    // grace it is a WEDGE, and the honest answer is the seat
    // probe's own voice, never a permanent 503.
    const ctx = new Context()
    const routes: Route[] = []
    ctx.provide('webServer', {
      port: 0,
      register: (route: Route) => {
        routes.push(route)
        return () => {}
      },
    } as never)
    ctx.provide('llm', fakeLlm() as never)
    ctx.provide('tools', { schemas: () => [] } as never)
    const wedged = ctx.plugin({
      name: 'estate-runs',
      inject: ['queue'],
      apply: (child: Context) => {
        child.provide('runs', {
          validate: async () => ({ ok: true }),
        })
      },
    })
    const door = ctx.plugin({ name: 'melite-tools-doors', inject, apply: apply as never }) // the provides above satisfy the door's private CtxView at runtime; cordis's Plugin type can't see them
    try {
      await door
      await Promise.resolve()
      // inside the grace: the typed pending answer, verbatim
      const inside = await call(routes, '/v1', {
        method: 'POST',
        url: 'http://localhost/v1/flows/validate',
        body: {},
      })
      assert.equal(inside.status, 503)
      assert.deepEqual(inside.body, {
        error: 'estate composition is still activating',
        code: 'estate/pending',
        pending: true,
      })
      // past the grace (the 'queue' dependency NEVER lands — the
      // wedge): the gate opens and the seat probe answers instead
      const realNow = Date.now
      try {
        Date.now = (): number => realNow() + ESTATE_PENDING_GRACE_MS + 1_000
        const after = await call(routes, '/v1', {
          method: 'POST',
          url: 'http://localhost/v1/flows/validate',
          body: {},
        })
        assert.equal(after.status, 502)
        assert.match(String((after.body as { error: string }).error), /no seat on this lane serves/)
      } finally {
        Date.now = realNow
      }
      // (The stamp's RESET path — cleared when the state lifts, so a
      // later boot race gets a fresh window — is a two-line
      // assignment on the idle observation; it cannot be pinned in
      // this fixture because the wedge never lifts. The two arms
      // above are the law: pending inside the grace, the seat's own
      // voice past it.)
    } finally {
      await wedged.dispose()
      await door.dispose()
    }
  })

  // li-l (2026-10-10, the operator's 5+ brick): a fiber that FLAPS
  // — activating, momentary lift, activating again (the live proof:
  // three blender mcp_server.py children from three hosts fought
  // over one seat; 3379 remount rows in one boot log) — used to
  // reset the grace stamp on every lift and hold every seat door
  // closed FOREVER: the grace window could never elapse. The stamp
  // is now monotonic: only a SUSTAINED quiet (10s) re-arms it, so
  // the gate opens past the grace no matter how the fiber flaps.
  test('THE FLAP BRICK (li-l): a cycling fiber cannot reset the grace — past the window the gate opens even while it keeps flapping', async () => {
    const ctx = new Context()
    const routes: Route[] = []
    ctx.provide('webServer', {
      port: 0,
      register: (route: Route) => {
        routes.push(route)
        return () => {}
      },
    } as never)
    ctx.provide('llm', fakeLlm() as never)
    ctx.provide('tools', { schemas: () => [] } as never)
    let giveDependency = false
    const flapping = ctx.plugin({
      name: 'estate-runs',
      inject: ['queue'],
      apply: (child: Context) => {
        if (giveDependency) {
          child.provide('runs', {
            validate: async () => ({ ok: true }),
          })
        }
      },
    })
    const door = ctx.plugin({ name: 'melite-tools-doors', inject, apply: apply as never }) // the provides above satisfy the door's private CtxView at runtime; cordis's Plugin type can't see them
    try {
      await door
      await Promise.resolve()
      const realNow = Date.now
      try {
        // the wedge observed FIRST (t+0.5s): the stamp starts — the
        // gate state is per-apply (V5 cure), so THIS mount must
        // observe its own wedge; it inherits nothing
        Date.now = (): number => realNow() + 500
        const wedged = await call(routes, '/v1', {
          method: 'POST',
          url: 'http://localhost/v1/flows/validate',
          body: {},
        })
        assert.equal(wedged.status, 503)
        // a momentary lift INSIDE the grace (t+1s): the dependency
        // lands (observed — the quiet stamp starts) and is ripped
        // away again — the lift is shorter than the 10s re-arm
        // quiet, so it must NOT reset the window
        Date.now = (): number => realNow() + 1_000
        giveDependency = true
        const lifted = ctx.plugin({
          name: 'estate-runs-2',
          inject: ['queue'],
          apply: (child: Context) => {
            child.provide('runs', { validate: async () => ({ ok: true }) })
          },
        })
        await lifted
        // (the lift itself stays UNOBSERVED: the wedged estate-runs
        // fiber keeps activating=true, so an in-grace call answers
        // 503 either way — the lift's non-reset is proven by the
        // FINAL call below opening with the t+0.5s stamp)
        await lifted.dispose()
        giveDependency = false
        // past the grace with the estate STILL wedged (the flap
        // continues): the gate must be OPEN
        Date.now = (): number => realNow() + ESTATE_PENDING_GRACE_MS + 5_000
        const after = await call(routes, '/v1', {
          method: 'POST',
          url: 'http://localhost/v1/flows/validate',
          body: {},
        })
        // THE LAW: the seat's own voice answers, never a permanent
        // pending
        assert.equal(after.status, 502)
        assert.match(String((after.body as { error: string }).error), /no seat on this lane serves/)
      } finally {
        Date.now = realNow
      }
    } finally {
      await flapping.dispose()
      await door.dispose()
    }
  })

  // THE RE-ARM (batch-4 closure, 2026-10-14): the stamp is monotonic
  // against flaps, but a SUSTAINED quiet (10s with nothing
  // activating) re-arms the grace window — a LATER boot race gets a
  // fresh window instead of inheriting a spent one. One context
  // cannot pin this: a wedge created after its root is ready never
  // parks a pending fiber (probed live), so the re-wedge rides a
  // SECOND context whose wedge mounts pre-ready — while the stamp
  // state itself is module-level and survives the swap.
  test('THE RE-ARM: a sustained quiet re-arms the grace — a later boot race gets a FRESH window, not a spent stamp', async () => {
    const boot = (): { ctx: Context; routes: Route[]; door: ReturnType<Context['plugin']>; wedge: ReturnType<Context['plugin']> } => {
      const ctx = new Context()
      const routes: Route[] = []
      ctx.provide('webServer', {
        port: 0,
        register: (route: Route) => {
          routes.push(route)
          return () => {}
        },
      } as never)
      ctx.provide('llm', fakeLlm() as never)
      ctx.provide('tools', { schemas: () => [] } as never)
      const wedge = ctx.plugin({
        name: 'estate-runs',
        inject: ['queue'],
        apply: (child: Context) => {
          child.provide('runs', { validate: async () => ({ ok: true }) })
        },
      })
      const door = ctx.plugin({ name: 'melite-tools-doors', inject, apply: apply as never })
      return { ctx, routes, door, wedge }
    }
    const probe = (routes: Route[]): Promise<{ status: number; body: unknown }> =>
      call(routes, '/v1', {
        method: 'POST',
        url: 'http://localhost/v1/flows/validate',
        body: {},
      })

    // ── context one: wedge, spend the window, go quiet ──────────
    const one = boot()
    try {
      await one.door
      await one.wedge
      await Promise.resolve()
      const realNow = Date.now
      try {
        // wedged, inside the first grace: the typed pending
        Date.now = realNow
        assert.equal((await probe(one.routes)).status, 503)
        // past the grace: the gate opens (the stamp is SPENT)
        Date.now = (): number => realNow() + ESTATE_PENDING_GRACE_MS + 1_000
        assert.equal((await probe(one.routes)).status, 502)
        // the wedge lifts; quiet observation starts, then holds past
        // the re-arm bound: the spent stamp clears
        await one.wedge.dispose()
        Date.now = (): number => realNow() + ESTATE_PENDING_GRACE_MS + 2_000
        assert.equal((await probe(one.routes)).status, 502)
        Date.now = (): number =>
          realNow() + ESTATE_PENDING_GRACE_MS + 2_000 + ESTATE_PENDING_REARM_MS + 1_000
        assert.equal((await probe(one.routes)).status, 502)
      } finally {
        Date.now = realNow
      }
    } finally {
      await one.door.dispose()
    }

    // ── context two: a fresh boot race while the estate re-wedges ─
    const two = boot()
    try {
      await two.door
      await Promise.resolve()
      const realNow = Date.now
      try {
        // the re-armed window CLOSES the gate again — a spent stamp
        // would have left it open forever
        Date.now = realNow
        const closed = await probe(two.routes)
        assert.equal(closed.status, 503)
        assert.deepEqual(closed.body, {
          error: 'estate composition is still activating',
          code: 'estate/pending',
          pending: true,
        })
        // and the fresh window elapses like the first
        Date.now = (): number => realNow() + ESTATE_PENDING_GRACE_MS + 1_000
        assert.equal((await probe(two.routes)).status, 502)
      } finally {
        Date.now = realNow
      }
    } finally {
      await two.door.dispose()
    }
  })

  // THE PERMANENT-WAITER LAW (the settle-gate receipt's §NOT
  // COVERED, 2026-10-23): the live lane boots with permanent
  // upstream waiters (tools/agentPresets s1, pluginMarket s0 — the
  // census showed them on every boot). The OLD gate read them as
  // activating forever, so its stamp froze at boot: a seat
  // re-mounting hours later inherited a SPENT window and answered
  // 502 mid-race instead of 503 pending. The cured gate ages
  // fibers out — a waiter older than the grace lends no stamp, so
  // a LATER genuine race gets its OWN fresh window.
  test('THE PERMANENT-WAITER LAW: a waiter older than the grace lends no stamp — a later race gets its own fresh pending window', async () => {
    const ctx = new Context()
    const routes: Route[] = []
    ctx.provide('webServer', {
      port: 0,
      register: (route: Route) => {
        routes.push(route)
        return () => {}
      },
    } as never)
    ctx.provide('llm', fakeLlm() as never)
    ctx.provide('tools', { schemas: () => [] } as never)
    // the permanent waiter: its dependency NEVER lands (the
    // upstream host seats' shape on the live lane)
    const waiter = ctx.plugin({
      name: 'estate-waiter',
      inject: ['queue'],
      apply: (child: Context) => {
        child.provide('runs', {
          validate: async () => ({ ok: true }),
        })
      },
    })
    const door = ctx.plugin({ name: 'melite-tools-doors', inject, apply: apply as never }) // the provides above satisfy the door's private CtxView at runtime; cordis's Plugin type can't see them
    const probe = (): Promise<{ status: number; body: unknown }> =>
      call(routes, '/v1', {
        method: 'POST',
        url: 'http://localhost/v1/flows/validate',
        body: {},
      })
    try {
      await door
      await waiter
      await Promise.resolve()
      const realNow = Date.now
      try {
        // inside the waiter's own grace: the typed pending
        Date.now = realNow
        assert.equal((await probe()).status, 503)
        // past the grace the waiter is PERMANENT: the honest probe
        // voice answers (this half of the arm locks the standing
        // law — never a permanent pending)
        Date.now = (): number => realNow() + ESTATE_PENDING_GRACE_MS + 1_000
        const past = await probe()
        assert.equal(past.status, 502)
        assert.match(String((past.body as { error: string }).error), /no seat on this lane serves/)
        // a LATER genuine race (a re-mounted seat, hours after
        // boot): its OWN fresh window — 503 pending, not the
        // waiter's spent stamp
        const race = ctx.plugin({
          name: 'estate-runs-remount',
          inject: ['queue'],
          apply: (child: Context) => {
            child.provide('runs', {
              validate: async () => ({ ok: true }),
            })
          },
        })
        await race
        const fresh = await probe()
        assert.equal(fresh.status, 503)
        assert.deepEqual(fresh.body, {
          error: 'estate composition is still activating',
          code: 'estate/pending',
          pending: true,
        })
        await race.dispose()
      } finally {
        Date.now = realNow
      }
    } finally {
      await waiter.dispose()
      await door.dispose()
    }
  })

  // THE STORELESS BRICK (live 2026-11-18, the browser-tier burn):
  // the global dsh train moved to cordis 4.1.0, where the old
  // activating read (store === undefined) was true of EVERY live
  // non-preset fiber — the 4.1.0 Fiber class dropped `public
  // store` — so the boot census counted 305 of them, the whole
  // non-preset census, not only never-completing waiters (the
  // activating read is now state-based; see THE ACTIVATING READ
  // arm below and registry infra-doors-activating-read). Fibers
  // never self-remove until disposal (source-verified, both
  // trains), and the RE-ARM CLEAR (`.clear()` on the stamps) wiped
  // the retained waiters' AGED stamps at every sustained quiet; the
  // next request re-stamped them all fresh and the seat doors
  // flapped 503 estate/pending ~90% of every 2-minute cycle while
  // the estate served fine in the holes (the journeys' doc reads
  // died in the walls). The cured clear drops
  // only ENDED lifecycles: a waiter still activating keeps its
  // ORIGINAL stamp through the re-arm (the monotonic law), and a
  // genuinely new mount still births a fresh racer.
  test('THE STORELESS BRICK: permanent waiters survive the re-arm clear — the door stays open; a new mount still gets its fresh window', async () => {
    const ctx = new Context()
    const routes: Route[] = []
    ctx.provide('webServer', {
      port: 0,
      register: (route: Route) => {
        routes.push(route)
        return () => {}
      },
    } as never)
    ctx.provide('llm', fakeLlm() as never)
    ctx.provide('tools', { schemas: () => [] } as never)
    // the permanent waiter — store-less for life under 4.1.0, its
    // dependency never lands
    const waiter = ctx.plugin({
      name: 'estate-waiter',
      inject: ['queue'],
      apply: (child: Context) => {
        child.provide('runs', {
          validate: async () => ({ ok: true }),
        })
      },
    })
    const door = ctx.plugin({ name: 'melite-tools-doors', inject, apply: apply as never }) // the provides above satisfy the door's private CtxView at runtime; cordis's Plugin type can't see them
    const probe = (): Promise<{ status: number; body: unknown }> =>
      call(routes, '/v1', {
        method: 'POST',
        url: 'http://localhost/v1/flows/validate',
        body: {},
      })
    try {
      await door
      await waiter
      await Promise.resolve()
      const realNow = Date.now
      const t0 = realNow()
      try {
        // inside the grace: the typed pending, the stamp starts
        Date.now = (): number => t0
        assert.equal((await probe()).status, 503)
        // past the grace: the waiter is aged out, the quiet begins,
        // the gate opens
        Date.now = (): number => t0 + ESTATE_PENDING_GRACE_MS + 1_000
        assert.equal((await probe()).status, 502)
        // past the re-arm bound: the clear FIRES — and the waiter's
        // aged stamp SURVIVES it (its uid is still activating)
        Date.now = (): number => t0 + ESTATE_PENDING_GRACE_MS + 1_000 + ESTATE_PENDING_REARM_MS + 1_000
        assert.equal((await probe()).status, 502)
        // THE LAW: the very next request must NOT resurrect the
        // waiter as a fresh racer — under the old .clear() this
        // probe re-stamped every permanent waiter fresh and answered
        // 503, the 2-minute flap's engine
        assert.equal((await probe()).status, 502)
        // THE OTHER HALF of the filtered clear — an ENDED lifecycle
        // (a waiter that was probed activating, stamped, then
        // disposed) is dropped by the clear: its stamps do not
        // outlive it. The staging is the delicate part: the ended
        // waiter must idle INSIDE an already-running quiet (its
        // idle stamp younger than the quiet's start), or the idle
        // reaper — same REARM bound — drops it first and the clear
        // never sees it. So the second waiter rides the same t0
        // window as the permanent one, outlives the grace, and
        // disposes only after the quiet has begun.
        const late = ctx.plugin({
          name: 'estate-waiter-late',
          inject: ['queue'],
          apply: (child: Context) => {
            child.provide('runs', {
              validate: async () => ({ ok: true }),
            })
          },
        })
        await late
        // both waiters ride the fresh window: this probe stamps the
        // late waiter (t0+1s) and re-arms pendingSince for the
        // clear below
        Date.now = (): number => t0 + 1_000
        assert.equal((await probe()).status, 503)
        // past the grace: the quiet begins with the late waiter
        // STILL activating — its own stamp is 1s younger, so at
        // t0+grace+1s it is aged out too and opens no window of
        // its own
        Date.now = (): number => t0 + ESTATE_PENDING_GRACE_MS + 1_000
        assert.equal((await probe()).status, 502)
        // NOW the late waiter ends — its idle stamp lands inside
        // the running quiet (t0+grace+3s), young enough that the
        // idle reaper — the same REARM bound — can never tick it
        // out before the clear fires
        await late.dispose()
        Date.now = (): number => t0 + ESTATE_PENDING_GRACE_MS + 3_000
        assert.equal((await probe()).status, 502)
        // past the re-arm bound: the clear FIRES — the late
        // waiter's ended stamps drop (its idle stamp is rearm−1s
        // old at the clear, under the reaper's bound), the
        // permanent waiter's aged stamp SURVIVES
        // (still activating — the monotonic law)
        Date.now = (): number => t0 + ESTATE_PENDING_GRACE_MS + 1_000 + ESTATE_PENDING_REARM_MS + 1_000
        assert.equal((await probe()).status, 502)
        // THE LAW, second clear: the very next request must NOT
        // resurrect the permanent waiter as a fresh racer — under
        // the old .clear() this probe re-stamped it fresh and
        // answered 503
        assert.equal((await probe()).status, 502)
        // a GENUINELY new mount (a re-mounted seat, a fresh uid):
        // its own fresh window — the filtered clear never
        // over-cleared the gate's honesty
        const race = ctx.plugin({
          name: 'estate-runs-fresh',
          inject: ['queue'],
          apply: (child: Context) => {
            child.provide('runs', {
              validate: async () => ({ ok: true }),
            })
          },
        })
        await race
        const fresh = await probe()
        assert.equal(fresh.status, 503)
        assert.deepEqual(fresh.body, {
          error: 'estate composition is still activating',
          code: 'estate/pending',
          pending: true,
        })
        await race.dispose()
      } finally {
        Date.now = realNow
      }
    } finally {
      await waiter.dispose()
      await door.dispose()
    }
  })

  test('UNIT JUDGE — the re-arm clear drops ENDED uids and keeps a still-activating waiter\u2019s ORIGINAL stamp (the stamp maps, read back through the real gate function)', async () => {
    // The door's 503/502 face cannot observe WHICH stamps survived a
    // re-arm clear — a disposed uid never answers a probe again — so
    // the ended-half of the filtered clear rides the real law
    // function directly: the stamp maps are the cure's own state,
    // estateStillActivating is the code the door runs every probe,
    // and the readback is the maps after the clear FIRES.
    // Staging mirrors the live arm above: uid 7 = the permanent
    // waiter (still activating, its firstSeen stamp AGED), uid 9 =
    // the ended lifecycle (absent from the registry, idling INSIDE
    // the running quiet at rearm−1s — young enough that the idle
    // reaper cannot have eaten it first).
    const { estateStillActivating } = await import('../src/doors.ts')
    const quietStart = 500_000
    const clearAt = quietStart + ESTATE_PENDING_REARM_MS + 1_000
    const gate: PendingGateStamps = {
      pendingSince: 100_000,
      quietSince: quietStart,
      firstSeen: new Map([[7, 100_000], [9, 200_000]]),
      lastIdle: new Map([[9, quietStart + 2_000]]),
    }
    const view = {
      get: (): undefined => undefined,
      effect: (): undefined => undefined,
      llm: undefined,
      registry: new Map([['rt', {
        fibers: [{ uid: 7, state: 0 /* FiberState.PENDING */, inertia: undefined, ctx: {} }],
      }]]),
    } as unknown as Parameters<typeof estateStillActivating>[1]
    const realNow = Date.now
    try {
      Date.now = (): number => clearAt
      const activating = estateStillActivating(gate, view)
      assert.equal(activating, false, 'the aged waiter opens no window — the gate answers open')
      // THE ENDED HALF: uid 9's stamps are GONE after the clear —
      // an ended lifecycle's memory never outlives the re-arm
      assert.ok(!gate.firstSeen.has(9), 'the ENDED uid\u2019s firstSeen stamp dropped — ghosts do not accumulate')
      assert.equal(gate.lastIdle.size, 0, 'lastIdle cleared wholesale — only ended uids were idling')
      // THE MONOTONIC HALF: uid 7 (still activating) keeps its
      // ORIGINAL stamp through the clear — the 4.1.0 brick's cure:
      // under the old wholesale .clear() this entry died too and the
      // next probe re-stamped the waiter FRESH (the 503 flap)
      assert.ok(gate.firstSeen.has(7), 'the still-activating uid\u2019s stamp SURVIVED the clear')
      assert.equal(gate.firstSeen.get(7), 100_000, 'the survivor keeps its ORIGINAL stamp — never re-armed, never freshened')
    } finally {
      Date.now = realNow
    }
  })

  test('THE ACTIVATING READ — lifecycle state, never the store ghost: a 4.1.0-shaped ACTIVE census is quiet, FAILED answers its own voice, and only true transitions hold the gate', async () => {
    // THE VACUOUS-READ COUNTER-ARM (reference-audit round 2, P2):
    // the 4.1.0 Fiber class dropped `public store`, so the OLD
    // classifier — `store === undefined` — read undefined for
    // EVERY live fiber on that train: an all-ACTIVE, fully serving
    // census classified as "still activating" and closed the seat
    // doors for the full grace window on every lazy mount and
    // remount. The 4.1.0-shaped fixtures below carry NO store
    // property at all (exactly the real class shape): under the
    // old read every one of them read "activating". The law is the
    // lifecycle STATE — PENDING/LOADING/UNLOADING hold the gate;
    // ACTIVE serves; FAILED answers its own honest 502, never the
    // pending gate.
    const { estateStillActivating } = await import('../src/doors.ts')
    const gate41 = (): PendingGateStamps => ({ pendingSince: null, quietSince: null, firstSeen: new Map(), lastIdle: new Map() })
    const view41 = (fibers: Array<{ uid: number; state: number; inertia?: Promise<void> }>): Parameters<typeof estateStillActivating>[1] => ({
      get: (): undefined => undefined,
      effect: (): undefined => undefined,
      llm: undefined,
      registry: new Map([['rt', { fibers: fibers.map((f) => ({ ...f, ctx: {} })) }]]),
    } as unknown as Parameters<typeof estateStillActivating>[1])
    const t0 = 1_000_000
    const realNow = Date.now
    try {
      Date.now = (): number => t0
      // the 4.1.0 shape: NO store member exists to read — an
      // ACTIVE census must be QUIET and must birth no stamps
      const activeGate = gate41()
      assert.equal(estateStillActivating(activeGate, view41([{ uid: 1, state: 2 /* FiberState.ACTIVE */ }, { uid: 2, state: 2 }])), false,
        'an all-ACTIVE serving census opens the gate — the store ghost never closes it')
      assert.equal(activeGate.firstSeen.size, 0, 'an ACTIVE fiber births no activation stamp')
      // FAILED: the callback threw — the fiber is DONE, not
      // activating; its seat answers the honest 502, never 503
      const failedGate = gate41()
      assert.equal(estateStillActivating(failedGate, view41([{ uid: 3, state: 3 /* FiberState.FAILED */ }])), false,
        'a FAILED fiber is past activating — the pending gate never speaks for it')
      assert.equal(failedGate.firstSeen.size, 0, 'a FAILED fiber births no activation stamp')
      // the real boot race DOES hold the gate: PENDING (waiting on
      // required services) and LOADING (callback running) are the
      // true transitions, and UNLOADING covers the remount race
      for (const [name, state] of [['PENDING', 0], ['LOADING', 1], ['UNLOADING', 5]] as const) {
        const raceGate = gate41()
        assert.equal(estateStillActivating(raceGate, view41([{ uid: 4, state }])), true,
          `a ${name} fiber holds the gate open — a genuine transition gets its window`)
        assert.equal(raceGate.firstSeen.get(4), t0, `a ${name} fiber births its first-seen stamp now`)
      }
    } finally {
      Date.now = realNow
    }
  })

  // THE PRESET-ISOLATE LAW (the 2026-10-26 flap, the operator's
  // "RESTROING TAKES TOO LONG" order): the live lane's runs door
  // cycled 503 estate/pending ~2min-down/12s-up for hours while the
  // estate's own seats served 6-100ms in the holes. The closer (the
  // gate-debug ancestor walk, verbatim): a preset Loader row —
  // 'scope>AgentPresetRegistry>Include>Loader' — a fiber inside a
  // dsh-scope composition cycling activating→quiet→activating,
  // riding the re-arm law (each ≥10s quiet buys a fresh 120s
  // window). A preset revision is NOT the estate's boot answer.
  // MEMBERSHIP RIDES THE SERVICE SEAM, not the scope symbol: the
  // symbol is private to a dsh-scope module INSTANCE — the host's
  // registry tags with its copy, and the first cure (scopeOf via
  // the plugin's own resolution) read a different symbol on the
  // live lane and the flap SURVIVED its green wall (the wall had
  // ridden a copy of the truth). The cure reads the live
  // agentPresets service's retained generations and tests the
  // fiber's prototype chain — instance-safe on every host. Two
  // arms, one shape: the SAME parked wedge under a retained
  // generation's scope context (door serves) and outside one
  // (door pends) — the contrast proves the sweep still sees the
  // estate's own fibers.
  test('THE PRESET-ISOLATE LAW: a fiber inside a retained agent-preset scope never closes the estate gate — a fiber of the same shape outside every scope still does', async () => {
    const boot = (scoped: boolean): {
      routes: Route[]
      door: ReturnType<Context['plugin']>
      wedge: ReturnType<Context['plugin']>
      scopedCtx: Context
    } => {
      const ctx = new Context()
      const routes: Route[] = []
      ctx.provide('webServer', {
        port: 0,
        register: (route: Route) => {
          routes.push(route)
          return () => {}
        },
      } as never)
      ctx.provide('llm', fakeLlm() as never)
      ctx.provide('tools', { schemas: () => [] } as never)
      // the scope context the way dsh-scope mints one: a child
      // context the preset's fibers prototypally inherit — held by
      // a live agentPresets service generation (the instance-safe
      // seam; no symbol crosses a module boundary)
      const scopedCtx = ctx.extend({ baseUrl: 'https://preset.local/' })
      const generations = new Map([[{ preset: true }, { scope: { ctx: scopedCtx } }]])
      ctx.provide('agentPresets', { generations } as never)
      // the wedge (the preset-row shape: injects a service that
      // never lands, mounted pre-ready so its fiber parks
      // activating — the mounting law the re-arm wall probed)
      const wedge = (scoped ? scopedCtx : ctx).plugin({
        name: 'preset-row',
        inject: ['neverLands'],
        apply: () => {},
      })
      const door = ctx.plugin({ name: 'melite-tools-doors', inject, apply: apply as never })
      return { routes, door, wedge, scopedCtx }
    }
    const probe = (routes: Route[]): Promise<{ status: number; body: unknown }> =>
      call(routes, '/v1', {
        method: 'POST',
        url: 'http://localhost/v1/flows/validate',
        body: {},
      })

    // ── arm one: the wedge is INSIDE the retained scope — serves ─
    const scoped = boot(true)
    try {
      await scoped.door
      await Promise.resolve()
      const realNow = Date.now
      try {
        // inside what would be the grace: no window ever STARTS —
        // the seat's own 502/200 voice, never pending
        Date.now = realNow
        const serving = await probe(scoped.routes)
        assert.equal(serving.status, 502)
        assert.match(String((serving.body as { error: string }).error), /no seat on this lane serves/)
        // past the grace AND past the re-arm quiet: still never
        // pending — the flap's fresh-window exploit is dead
        Date.now = (): number => realNow() + ESTATE_PENDING_GRACE_MS + ESTATE_PENDING_REARM_MS + ESTATE_PENDING_GRACE_MS
        const settled = await probe(scoped.routes)
        assert.equal(settled.status, 502)
      } finally {
        Date.now = realNow
      }
    } finally {
      await scoped.door.dispose()
      await scoped.wedge.dispose()
    }

    // ── arm two: the SAME wedge OUTSIDE every scope — gate closes ─
    const root = boot(false)
    try {
      await root.door
      await Promise.resolve()
      const closed = await probe(root.routes)
      assert.equal(closed.status, 503)
      assert.deepEqual(closed.body, {
        error: 'estate composition is still activating',
        code: 'estate/pending',
        pending: true,
      })
    } finally {
      await root.door.dispose()
      await root.wedge.dispose()
    }
  })
})

// ── catalog ───────────────────────────────────────────────────────

describe('catalog route', () => {
  test('THE GENERIC MCP CARD (2026-09-21, the operator\'s law: "ALWAYS spawn a completely standalone DSH subagent — the configuration is the MCP tools to provide, the inputs, and the prompts"): ONE row id mcp serving the AGENT card face; per-server direct-call specs still serve (the subagent/flow lane); no per-server ROWS', async () => {
    // THE OPT-IN SEAT (error j2): the forms/catalog fold keys on the
    // estate's engines seat (the config's mcpEngines field — the
    // 2026-10-12 EXPERIMENTAL OPT-IN law), never on the ambient
    // tools census below alone. The form-spec tiles + per-server docs
    // below still ride AMBIENT (the DSH-harness-spawn exception).
    const h = fakeHost({
      engines: ['comfyui', 'mcp:blender'],
      schemas: [
        { name: 'melite_discover', description: 'discover things' },
        { name: 'mcp__blender__scene_info', description: 'Scene contents' },
        { name: 'mcp__blender__render', description: 'Render the viewport' },
      ],
    })
    apply(h.host as never)
    // the forms table: ONE generic row serves (the OPT-IN folds it —
    // error j2), covering ITSELF (the bare key 'mcp' — every seated
    // server is a TILE inside the
    // card's MCPs plus-box, never a service row); the per-server
    // rows are GONE and the CLI-era card rows stay retired
    const forms = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/forms' })
    assert.equal(forms.status, 200)
    const rows = forms.body as Record<string, Record<string, unknown>>
    assert.ok(rows['mcp'] !== undefined, 'the ONE generic mcp row serves')
    assert.equal(rows['mcp']!['label'], 'MCP (experimental)')
    assert.equal(rows['mcp']!['sidebar_key'], '3d')
    assert.equal(rows['mcp']!['plugin'], 'mcp')
    assert.equal(rows['mcp']!['default_service'], 'mcp')
    assert.deepEqual(rows['mcp']!['covers'], ['mcp'])
    assert.equal(rows['mcp:blender'], undefined, 'the per-server row is retired (the servers live ON the card)')
    assert.equal(rows['unity'], undefined, 'unity retired')
    assert.equal(rows['blender'], undefined, 'blender retired')
    assert.equal(rows['blender-shot'], undefined, 'blender-shot retired')
    // the GENERIC form-spec (the bare key the bench stage's card id
    // resolves): the AGENT card face — the spawn's engine, the
    // MCPs/Skills/Inputs plus-boxes with the LIVE server census, and
    // the Task brief (the prompt spot). NO model field (a card field
    // named 'model' is the estate's model key — the boot route serves)
    const generic = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=mcp' })
    assert.equal(generic.status, 200)
    const doc = generic.body as Record<string, unknown>
    assert.equal(doc['form'], 'mcp')
    assert.equal(doc['label'], 'MCP (experimental)')
    assert.equal(doc['engine'], 'agent')
    assert.deepEqual(doc['families'], [])
    const kinds = ((doc['features'] as { modifiers: Array<Record<string, unknown>> }).modifiers)
    assert.deepEqual(kinds.map((k) => k['param_key']), ['mcps', 'skills', 'inputs'])
    const mcps = kinds[0]!
    const opts = (mcps['fields'] as Array<{ options: Array<{ value: string }> }>)[0]!.options
    assert.deepEqual(opts.map((o) => o.value), ['blender'], 'the MCPs tile census is the LIVE ambient servers (the opt-in folds the card, the tiles follow the harness)')
    const schema = JSON.stringify(doc['schema'])
    assert.match(schema, /task/, 'the brief is a schema field (the prompt spot)')
    assert.equal(schema.includes('"model"'), false, 'no model field on the card face (the boot route serves the spawn)')
    assert.deepEqual(doc['enhance_prompts'], { prompt: 'task', lyrics: '' })
    // the Brain dropdown rides the served schema (a field named
    // `model` would be the estate's model key — the face fields it
    // `brain`, blank-first for the seated brain)
    const senv = doc['schema'] as { uid: number; refs: Record<string, any> }
    const sdict = senv.refs[String(senv.uid)]!.dict! as Record<string, number>
    assert.ok(sdict['brain'] !== undefined, 'the card face carries the Brain dropdown')
    assert.equal(sdict['model'], undefined, 'still no model field on the card face')
    const sbrain = senv.refs[String(sdict['brain'])]!
    assert.equal(sbrain.type, 'union')
    assert.deepEqual((sbrain.list as number[]).map((i) => senv.refs[String(i)]!.value),
      ['', 'opencode-go/muse-spark', 'opencode-go/muse-spark-1.3-contributor'])
    // the per-server direct-call form-spec still serves (the subagent
    // and flow-composed rows ride these)
    const spec = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=mcp:blender' })
    assert.equal(spec.status, 200)
    const per = spec.body as Record<string, unknown>
    assert.equal(per['form'], 'mcp:blender')
    assert.equal(per['label'], 'MCP · blender')
    // an UNSEATED instance refuses 404 (the census is the truth)
    const absent = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=mcp:unity' })
    assert.equal(absent.status, 404)
    assert.match(String((absent.body as { error: string }).error), /does not resolve/)
    // TWO ambient server schemas: the MCPs tile census carries BOTH
    // (the dropdown is interchangeable — unity rides beside blender;
    // the tiles stay ambient under the error-j2 exception) and the
    // per-server direct-call spec serves for each
    const h2 = fakeHost({ schemas: [
      { name: 'melite_discover', description: 'discover things' },
      { name: 'mcp__blender__scene_info', description: 'Scene contents' },
      { name: 'mcp__unity__manage_scene', description: 'Scene contents' },
    ] })
    apply(h2.host as never)
    const generic2 = await call(h2.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=mcp' })
    const kinds2 = (((generic2.body as Record<string, unknown>)['features']) as { modifiers: Array<Record<string, unknown>> }).modifiers
    const opts2 = ((kinds2[0]!['fields'] as Array<{ options: Array<{ value: string }> }>)[0]!.options)
    assert.deepEqual(opts2.map((o) => o.value), ['blender', 'unity'], 'both seated servers ride the MCPs tile')
    const per2 = await call(h2.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=mcp:unity' })
    assert.equal(per2.status, 200)
    assert.equal((per2.body as Record<string, unknown>)['form'], 'mcp:unity')
  })

  test('NO SEATED SERVERS = no mcp row at all (the census is the truth, never static)', async () => {
    // No opt-in AND no ambient schemas: the fold is absent on both
    // planes (the opt-in folds the row — error j2 — and these schemas
    // carry no mcp__ wires for the ambient tiles/docs either).
    const h = fakeHost({ schemas: [
      { name: 'melite_discover', description: 'discover things' },
    ] })
    apply(h.host as never)
    const forms = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/forms' })
    const rows = forms.body as Record<string, Record<string, unknown>>
    assert.equal(rows['mcp'], undefined)
    assert.equal(rows['mcp:blender'], undefined)
    const spec = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=mcp' })
    assert.equal(spec.status, 404)
  })

  test('a server whose NAME opens with the separator is never seated (the empty-segment refusal)', async () => {
    // THE WIRE GRAMMAR (references/deepseek-harness/docs/config-catalog.md:2027):
    // serverName matches `[A-Za-z0-9_-]{1,32}`, so '_' and '__probe'
    // are legal and DSH mints `mcp__<serverName>__<raw>` verbatim —
    // `mcp____view_scene` for serverName '_'. The census's
    // `indexOf('__')` then lands on index 0, an EMPTY server segment:
    // seating it would offer an `mcp:` doc whose tools the executor
    // could never compose, so the door drops it (the re-audit,
    // 2026-10-16). A '-' name is NOT this case — the segment is
    // '-unity' and it rides like any other server.
    const h = fakeHost({ schemas: [
      { name: 'melite_discover', description: 'discover things' },
      { name: 'mcp__blender__scene_info', description: 'Scene contents' },
      { name: 'mcp____view_scene', description: 'serverName is "_"' },
      { name: 'mcp____probe__ping', description: 'serverName is "__probe"' },
      { name: 'mcp__-unity__build', description: 'serverName is "-unity"' },
    ] })
    apply(h.host as never)
    const generic = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=mcp' })
    assert.equal(generic.status, 200)
    const kinds = ((generic.body as Record<string, unknown>)['features']) as { modifiers: Array<Record<string, unknown>> }
    const opts = ((kinds.modifiers[0]!['fields'] as Array<{ options: Array<{ value: string }> }>)[0]!.options)
    assert.deepEqual(
      opts.map((o) => o.value),
      ['-unity', 'blender'],
      'separator-opening servers are refused; a dash-opening one is an ordinary seat',
    )
    // and the refused names never resolve as direct-call specs
    const empty = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=mcp:' })
    assert.equal(empty.status, 404)
    const dash = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=mcp:-unity' })
    assert.equal(dash.status, 200)
  })

  test('serves live tool schemas plus the live llm routes', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const { status, body } = await call(h.routes, '/melite-tools/catalog', { method: 'GET', url: '/melite-tools/catalog' })
    assert.equal(status, 200)
    const b = body as { tools: Array<{ name: string; description: string }>; llmRoutes: string[] }
    assert.deepEqual(b.tools, [
      { name: 'melite_discover', description: 'discover things' },
      { name: 'melite_flow', description: '' },
    ])
    assert.ok(b.llmRoutes.includes('opencode-go/muse-spark'))
  })

  test('a broken llm seam degrades to empty routes, never a 500', async () => {
    const h = boot({ llm: fakeLlm({ explode: true }) })
    const { status, body } = await call(h.routes, '/melite-tools/catalog', { method: 'GET', url: '/' })
    assert.equal(status, 200)
    assert.deepEqual((body as { llmRoutes: string[] }).llmRoutes, [])
  })
})

// ── enhance one-shot ──────────────────────────────────────────────

describe('enhance one-shot', () => {
  const ONE = {
    system_prompt: 'structure rules only, no format word',
    prompt: 'a red boat',
    temperature: 0.5,
    llm: 'opencode-go/muse-spark',
  }

  test('the output contract rides every recipe; via echoes the route', async () => {
    const llm = fakeLlm()
    const h = boot({ llm, defaultModel: DEFAULT_MODEL })
    const { status, body } = await call(h.routes, '/melite-tools/enhance', { method: 'POST', url: '/', body: ONE })
    assert.equal(status, 200)
    assert.deepEqual(body, { positive: 'P', negative: 'N', via: 'opencode-go/muse-spark' })
    assert.ok(llm.systems[0].includes('structure rules only'))
    assert.ok(llm.systems[0].includes('Output contract: reply with ONLY a JSON object'))
    assert.deepEqual(llm.temps, [0.5])
  })

  test('absent llm serves the door preference over the host default; non-number temperature drops', async () => {
    const llm = fakeLlm()
    const h = boot({ llm, defaultModel: DEFAULT_MODEL })
    const { status, body } = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { system_prompt: 's', prompt: 'p', temperature: 'hot' },
    })
    assert.equal(status, 200)
    assert.equal((body as { via: string }).via, 'opencode-go/muse-spark-1.3-contributor')
    assert.deepEqual(llm.temps, [undefined])
  })

  // ── the CARD PREFERENCE ARM (operator order: "muse-spark-1.3-
  //    contributor i want to use over glm-5v-turbo") — the door
  //    config's ordered candidate, between the explicit wire and the
  //    host default ─────────────────────────────────────────────────
  test('unset config rides the operator default: muse-spark-1.3-contributor over the glm-5v host default', async () => {
    const VISION_DEFAULT = { currentSelection: () => ({ provider: 'zai', model: 'glm-5v-turbo' }) }
    const h = bootCfg({}, { llm: fakeLlm({ zai: true }), defaultModel: VISION_DEFAULT })
    const { status, body } = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST', url: '/', body: { system_prompt: 's', prompt: 'p' },
    })
    assert.equal(status, 200)
    assert.equal((body as { via: string }).via, 'opencode-go/muse-spark-1.3-contributor')
  })

  test('an explicit empty string DISABLES the arm — the host default serves', async () => {
    const VISION_DEFAULT = { currentSelection: () => ({ provider: 'zai', model: 'glm-5v-turbo' }) }
    const h = bootCfg({ enhancePreference: '' }, { llm: fakeLlm({ zai: true }), defaultModel: VISION_DEFAULT })
    const { status, body } = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST', url: '/', body: { system_prompt: 's', prompt: 'p' },
    })
    assert.equal(status, 200)
    assert.equal((body as { via: string }).via, 'zai/glm-5v-turbo')
  })

  test('a named preference overrides the operator default; a stale one skips to the host default', async () => {
    const VISION_DEFAULT = { currentSelection: () => ({ provider: 'zai', model: 'glm-5v-turbo' }) }
    const named = bootCfg({ enhancePreference: 'deepseek-official/deepseek-chat' }, { llm: fakeLlm({ zai: true }), defaultModel: VISION_DEFAULT })
    const n = await call(named.routes, '/melite-tools/enhance', { method: 'POST', url: '/', body: { system_prompt: 's', prompt: 'p' } })
    assert.equal((n.body as { via: string }).via, 'deepseek-official/deepseek-chat')
    const stale = bootCfg({ enhancePreference: 'gone/nothing' }, { llm: fakeLlm({ zai: true }), defaultModel: VISION_DEFAULT })
    const s = await call(stale.routes, '/melite-tools/enhance', { method: 'POST', url: '/', body: { system_prompt: 's', prompt: 'p' } })
    assert.equal((s.body as { via: string }).via, 'zai/glm-5v-turbo')
  })

  test('a non-string llm is ignored like an absent one', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const { status } = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { system_prompt: 's', prompt: 'p', llm: 42 },
    })
    assert.equal(status, 200)
  })

  test('junk data chunks do not disturb the body read', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const { status } = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: ONE,
      junkData: true,
    })
    assert.equal(status, 200)
  })

  test('non-JSON bodies refuse with the shape; missing prompts refuse', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const bad = await call(h.routes, '/melite-tools/enhance', { method: 'POST', url: '/', raw: '{nope' })
    assert.equal(bad.status, 400)
    assert.ok(String((bad.body as { error: string }).error).includes('body must be JSON'))
    for (const body of [{ system_prompt: 's' }, { system_prompt: 's', prompt: '' }]) {
      const r = await call(h.routes, '/melite-tools/enhance', { method: 'POST', url: '/', body })
      assert.equal(r.status, 400)
      assert.ok(String((r.body as { error: string }).error).includes('prompt is a required string'))
    }
  })

  test('missing recipes refuse naming the required form', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    for (const body of [{ prompt: 'p' }, { prompt: 'p', system_prompt: '' }, { prompt: 'p', system_prompt: 7 }]) {
      const r = await call(h.routes, '/melite-tools/enhance', { method: 'POST', url: '/', body })
      assert.equal(r.status, 400)
      assert.ok(String((r.body as { error: string }).error).includes('system_prompt'))
    }
  })

  test('a null-JSON body refuses like a missing prompt', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const r = await call(h.routes, '/melite-tools/enhance', { method: 'POST', url: '/', raw: 'null' })
    assert.equal(r.status, 400)
  })

  test('an unknown explicit llm is a 400 naming the live routes', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const r = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { system_prompt: 's', prompt: 'p', llm: 'nope/nothing' },
    })
    assert.equal(r.status, 400)
    assert.ok(String((r.body as { error: string }).error).includes('unknown llm route'))
  })

  test('a stale host default is a 502 naming the live routes (preference disabled)', async () => {
    const h = bootCfg({ enhancePreference: '' }, { defaultModel: { currentSelection: () => ({ provider: 'gone', model: 'model' }) } })
    const r = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { system_prompt: 's', prompt: 'p' },
    })
    assert.equal(r.status, 502)
    assert.ok(String((r.body as { error: string }).error).includes('unknown llm route "gone/model"'))
  })

  test('a dead route fails loud as a 502 naming route + cause', async () => {
    const h = boot({ llm: fakeLlm({ dead: true }), defaultModel: DEFAULT_MODEL })
    const r = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { system_prompt: 's', prompt: 'p' },
    })
    assert.equal(r.status, 502)
    assert.ok(String((r.body as { error: string }).error).includes('quota dead'))
  })

  test('no llm and no host default is a 502, never a walk (preference disabled)', async () => {
    for (const opts of [{ getThrows: true }, { defaultModel: null }, { defaultModel: {} },
      { defaultModel: { currentSelection: () => ({ provider: 'x', model: 7 }) } },
      { defaultModel: { currentSelection: () => null } }]) {
      const h = bootCfg({ enhancePreference: '' }, opts as Parameters<typeof fakeHost>[0])
      const r = await call(h.routes, '/melite-tools/enhance', {
        method: 'POST',
        url: '/',
        body: { system_prompt: 's', prompt: 'p' },
      })
      assert.equal(r.status, 502)
      assert.ok(String((r.body as { error: string }).error).includes('no llm named'))
    }
  })

  test('a non-Error thrown on the wire path rides the 502 verbatim', async () => {
    const base = fakeLlm()
    const llm = {
      ...base,
      stream: () => {
        throw 'wire snapped'
      },
    } as unknown as LlmStreamSeam
    const h = boot({ llm, defaultModel: DEFAULT_MODEL })
    const r = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { system_prompt: 's', prompt: 'p', llm: 'opencode-go/muse-spark' },
    })
    assert.equal(r.status, 502)
    assert.ok(String((r.body as { error: string }).error).includes('wire snapped'))
  })

  test('a body read failure is a 400, and the alias mount serves identically', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const r = await call(h.routes, '/melite-tools/enhance', { method: 'POST', url: '/', emitError: 'socket reset' })
    assert.equal(r.status, 400)
    assert.ok(String((r.body as { error: string }).error).includes('body read failed'))
    const a = await call(h.routes, '/v1/llm/enhance', { method: 'POST', url: '/', body: ONE })
    assert.equal(a.status, 200)
    assert.equal((a.body as { via: string }).via, 'opencode-go/muse-spark')
  })

  test('a non-Error body read failure rides the 400 verbatim', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const r = await call(h.routes, '/melite-tools/enhance', { method: 'POST', url: '/', emitRawError: 'wire snapped' })
    assert.equal(r.status, 400)
    assert.ok(String((r.body as { error: string }).error).includes('body read failed: wire snapped'))
  })

  test('the single-response guard survives a socket that dies mid-write', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const route = h.routes.find((r) => r.path === '/melite-tools/enhance')!
    const req = fakeReq({ method: 'POST', url: '/', body: ONE })
    const { res, done, heads } = fakeRes({ writeHeadThrowsOnce: true })
    route.handler(req, res)
    // The 200 write dies; the guard swallows the 502 fallback instead
    // of writing twice — so no response ever completes.
    const winner = await Promise.race([
      done.then(() => 'responded'),
      new Promise((r) => setTimeout(() => r('unfinished'), 200)),
    ])
    assert.equal(winner, 'unfinished')
    assert.equal(heads(), 1)
  })
})

// ── enhance sweep ─────────────────────────────────────────────────

describe('enhance sweep', () => {
  test('a recipe-less model sweeps ONE generic field through the door preference', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const { status, body } = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { model: 'tts', prompt: 'hello' },
    })
    assert.equal(status, 200)
    const b = body as { model: string; results: Record<string, { via: string }> }
    assert.equal(b.model, 'tts')
    assert.deepEqual(Object.keys(b.results), ['prompt'])
    // the door preference serves over the host default (the arm's law)
    assert.equal(b.results['prompt']!.via, 'opencode-go/muse-spark-1.3-contributor')
  })

  test('an explicit llm rides the sweep legs', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const { status, body } = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { model: 'tts', prompt: 'hello', llm: 'deepseek-official/deepseek-chat' },
    })
    assert.equal(status, 200)
    const b = body as { results: Record<string, { via: string }> }
    assert.equal(b.results['prompt']!.via, 'deepseek-official/deepseek-chat')
  })

  test('an unknown sweep model is a 502', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const r = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { model: 'nope', prompt: 'hi' },
    })
    assert.equal(r.status, 502)
    assert.ok(String((r.body as { error: string }).error).includes('does not resolve'))
  })

  test('an empty-string model falls back to the one-shot form', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const r = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { model: '', system_prompt: 's', prompt: 'p' },
    })
    assert.equal(r.status, 200)
  })

  test('a sweep with no llm anywhere is a 502, never a walk (preference disabled)', async () => {
    const h = bootCfg({ enhancePreference: '' }, {})
    const r = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { model: 'tts', prompt: 'hi' },
    })
    assert.equal(r.status, 502)
    assert.ok(String((r.body as { error: string }).error).includes('no llm named'))
  })

  test('caller close + abort fuse the sweep signal without failing the press', async () => {
    const h = boot({ defaultModel: DEFAULT_MODEL })
    const out = await call(h.routes, '/melite-tools/enhance', {
      method: 'POST',
      url: '/',
      body: { model: 'tts', prompt: 'hi' },
    })
    assert.equal(out.status, 200)
    const req = out.req as EventEmitter
    req.emit('close')
    req.emit('aborted')
  })
})

// ── uploads rail + input preview ──────────────────────────────────

describe('uploads rail', () => {
  const PNG = 'data:image/png;base64,' + Buffer.from([137, 80, 78, 71]).toString('base64')

  test('a png upload lands in data/input and answers its estate path', async () => {
    const h = boot({})
    const dir = await inputDir()
    const file = path.join(dir, TAG + 'up.png')
    created.push(file)
    const { status, body } = await call(h.routes, '/v1/uploads', {
      method: 'POST',
      url: '/v1/uploads',
      body: { filename: TAG + 'up.png', data: PNG },
    })
    assert.equal(status, 200)
    assert.deepEqual(body, { path: 'data/input/' + TAG + 'up.png' })
    assert.deepEqual(await fs.readFile(file), Buffer.from([137, 80, 78, 71]))
  })

  test('non-JSON bodies refuse; missing fields refuse', async () => {
    const h = boot({})
    const bad = await call(h.routes, '/v1/uploads', { method: 'POST', url: '/', raw: '{nope' })
    assert.equal(bad.status, 400)
    for (const body of [{}, { filename: 'a.png' }, { data: PNG }, { filename: '', data: '' }]) {
      const r = await call(h.routes, '/v1/uploads', { method: 'POST', url: '/', body })
      assert.equal(r.status, 400)
      assert.ok(String((r.body as { error: string }).error).includes('filename + data are required'))
    }
  })

  test('a null-JSON body refuses like missing fields', async () => {
    const h = boot({})
    const r = await call(h.routes, '/v1/uploads', { method: 'POST', url: '/', raw: 'null' })
    assert.equal(r.status, 400)
  })

  test('bad filenames refuse (dots-only, separators)', async () => {
    const h = boot({})
    for (const filename of ['..', '.', 'a/b.png', 'a\\b.png']) {
      const r = await call(h.routes, '/v1/uploads', {
        method: 'POST',
        url: '/',
        body: { filename, data: PNG },
      })
      assert.equal(r.status, 400)
      assert.ok(String((r.body as { error: string }).error).includes('bad filename'))
    }
  })

  test('THE ANY-MEDIA DOOR (operator, 2026-11-06): every media family rides; non-media and case-mangled junk refuse', async () => {
    const h = boot({})
    const dir = await inputDir()
    // every MEDIA family boards: the image triad + gif (the staging
    // walk's own table), video, audio
    for (const [i, data] of [
      PNG,
      'data:image/gif;base64,' + Buffer.from('GIF8').toString('base64'),
      'data:video/mp4;base64,' + Buffer.from('mp4').toString('base64'),
      'data:audio/wav;base64,' + Buffer.from('wav').toString('base64'),
    ].entries()) {
      const ext = data.startsWith('data:image/gif') ? 'g.gif' : data.startsWith('data:video') ? 'v.mp4' : data.startsWith('data:audio') ? 'a.wav' : 'x.png'
      const r = await call(h.routes, '/v1/uploads', {
        method: 'POST',
        url: '/',
        body: { filename: TAG + i + ext, data },
      })
      assert.equal(r.status, 200, data.slice(0, 24))
      created.push(path.join(dir, TAG + i + ext))
    }
    // non-media refuses: raw text (no data URL at all) and a binary
    // whose name the estate vocabulary does not classify AND whose
    // declared family is not media — the whitelist is the VOCABULARY
    // (uploadKindOf), so it stays closed to everything outside it.
    for (const [name, data] of [
      [TAG + 'x.png', 'hello'],
      [TAG + 'x.bin', 'data:application/octet-stream;base64,' + Buffer.from('bin').toString('base64')],
    ] as Array<[string, string]>) {
      const r = await call(h.routes, '/v1/uploads', {
        method: 'POST',
        url: '/',
        body: { filename: name, data },
      })
      assert.equal(r.status, 400)
      assert.ok(String((r.body as { error: string }).error).includes('only image / video / audio'))
    }

    // THE ONE SYSTEM (operator burn 2026-11-27: "WHEN WE UPLOAD VOICE
    // CLIPS IT IS THE SAME SYSTEM… QVOICE NEEDS TO WORK THE SAME WAY.
    // ONE SYSTEM"): a .qvoice picked from the OS arrives as
    // application/octet-stream — no desktop MIME entry names it — and
    // the estate's vocabulary classifies it AUDIO (mediaKinds.ts:48).
    // The rail carries it exactly like the .wav above; the old
    // MIME-prefix regex refused the estate's own voice container.
    const qvoice = await call(h.routes, '/v1/uploads', {
      method: 'POST',
      url: '/',
      body: {
        filename: TAG + 'persona.qvoice',
        data: 'data:application/octet-stream;base64,' + Buffer.from('QVOICE').toString('base64'),
      },
    })
    assert.equal(qvoice.status, 200, 'a .qvoice boards the same door as every other media file')
    assert.deepEqual((qvoice.body as { path: string }).path, 'data/input/' + TAG + 'persona.qvoice')
    created.push(path.join(dir, TAG + 'persona.qvoice'))
  })

  test('THE MESH ARM (primitive ③): glb uploads ride the door — named mime or extension-paired octet-stream; extension-less octet refuses', async () => {
    const h = boot({})
    const dir = await inputDir()
    const bytes = Buffer.from([0x67, 0x6c, 0x54, 0x46, 1, 2]) // 'glTF' magic
    const file = path.join(dir, TAG + 'donor.glb')
    created.push(file)
    // the named mime — model/gltf-binary
    const ok1 = await call(h.routes, '/v1/uploads', {
      method: 'POST',
      url: '/v1/uploads',
      body: { filename: TAG + 'donor.glb', data: 'data:model/gltf-binary;base64,' + bytes.toString('base64') },
    })
    assert.equal(ok1.status, 200)
    assert.deepEqual((ok1.body as { path: string }).path, 'data/input/' + TAG + 'donor.glb')
    assert.deepEqual(await fs.readFile(file), bytes)
    const ok2 = await call(h.routes, '/v1/uploads', {
      method: 'POST',
      url: '/',
      body: { filename: TAG + 'donor2.glb', data: 'data:application/octet-stream;base64,' + bytes.toString('base64') },
    })
    assert.equal(ok2.status, 200)
    created.push(path.join(dir, TAG + 'donor2.glb'))
    const ok3 = await call(h.routes, '/v1/uploads', {
      method: 'POST',
      url: '/',
      body: { filename: TAG + 'donor3.gltf', data: 'data:model/gltf+json;base64,' + Buffer.from('{"asset":{}}').toString('base64') },
    })
    assert.equal(ok3.status, 200)
    created.push(path.join(dir, TAG + 'donor3.gltf'))
    // a binary name OUTSIDE the estate vocabulary stays refused — the
    // whitelist never opens to every binary (a vocab name like .png
    // rides on its extension, the one-system law; `.bin` names no kind
    // and declares no media family)
    const bad = await call(h.routes, '/v1/uploads', {
      method: 'POST',
      url: '/',
      body: { filename: TAG + 'x.bin', data: 'data:application/octet-stream;base64,' + bytes.toString('base64') },
    })
    assert.equal(bad.status, 400)
    assert.ok(String((bad.body as { error: string }).error).includes('only image / video / audio / glb / gltf'))
  })

  test('a symlinked escape refuses instead of writing outside', async () => {
    const h = boot({})
    const dir = await inputDir()
    const outside = path.join(os.tmpdir(), TAG + 'outside.bin')
    await fs.writeFile(outside, 'outside')
    created.push(outside)
    const link = path.join(dir, TAG + 'evil.png')
    await fs.symlink(outside, link)
    created.push(link)
    const r = await call(h.routes, '/v1/uploads', {
      method: 'POST',
      url: '/',
      body: { filename: TAG + 'evil.png', data: PNG },
    })
    assert.equal(r.status, 400)
    assert.ok(String((r.body as { error: string }).error).includes('escapes the input dir'))
    assert.equal(await fs.readFile(outside, 'utf8'), 'outside')
  })

  test('an unwritable target surfaces the 500', async () => {
    const h = boot({})
    const dir = await inputDir()
    const sub = path.join(dir, TAG + 'dir.png')
    await fs.mkdir(sub, { recursive: true })
    created.push(sub)
    const r = await call(h.routes, '/v1/uploads', {
      method: 'POST',
      url: '/',
      body: { filename: TAG + 'dir.png', data: PNG },
    })
    assert.equal(r.status, 500)
    assert.ok(String((r.body as { error: string }).error).includes('uploads:'))
  })

  test('a body read failure surfaces the 500', async () => {
    const h = boot({})
    const r = await call(h.routes, '/v1/uploads', { method: 'POST', url: '/', emitError: 'reset' })
    assert.equal(r.status, 500)
  })
})

// ── the binary lora door (the transport cure, 2026-10-17) ─────────
//
// A 200MB LoRA on the JSON arm rides a ~267MB base64 string inside
// one manage act (~2× peak memory); the binary door takes the same
// file as raw octet-stream with the declared-length cap checked
// BEFORE the body is buffered.
describe('binary lora door', () => {
  const LORA_BYTES = Buffer.from([0x53, 0x41, 0x46, 0x45, 0x54, 0x45, 0x4e, 0x53]) // 'SAFETENS'
  const withDir = (): string => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'melite-lora-door-'))
    created.push(dir)
    process.env['MELITE_COMFYUI_LORAS_DIR'] = dir
    // ROWS-FILE ISOLATION (the poison cure, 2026-11-15): this door
    // SEATS rows now — a spec without this override writes the
    // machine's real data/loras/user-loras.json and the next boot
    // dies on the debris at the mod interlock
    process.env['MELITE_USER_LORAS'] = path.join(dir, 'user-loras.json')
    return dir
  }
  let savedEnv: string | undefined
  let savedRows: string | undefined
  beforeEach(() => {
    savedEnv = process.env['MELITE_COMFYUI_LORAS_DIR']
    savedRows = process.env['MELITE_USER_LORAS']
  })
  afterEach(() => {
    if (savedEnv === undefined) delete process.env['MELITE_COMFYUI_LORAS_DIR']
    else process.env['MELITE_COMFYUI_LORAS_DIR'] = savedEnv
    if (savedRows === undefined) delete process.env['MELITE_USER_LORAS']
    else process.env['MELITE_USER_LORAS'] = savedRows
  })

  test('raw octet-stream bytes land and SEAT the row (LAND = SEATED, the flat multi-family arm)', async () => {
    const dir = withDir()
    const h = boot({})
    const { status, body } = await call(h.routes, '/v1/uploads/lora', {
      method: 'POST',
      url: '/v1/uploads/lora?filename=' + encodeURIComponent(TAG + 'shiny.safetensors') + '&families=z-image,qwen',
      raw: LORA_BYTES.toString('latin1'),
      headers: {
        'content-type': 'application/octet-stream',
        'content-length': String(LORA_BYTES.byteLength),
      },
    })
    assert.equal(status, 200)
    const out = body as { filename: string, bytes: number, install_dir: string, restart_required: boolean, row_seated: boolean, row: { id: string, filename: string, families: string[] } }
    assert.equal(out.filename, TAG + 'shiny.safetensors')
    assert.equal(out.bytes, LORA_BYTES.byteLength)
    assert.equal(out.install_dir, dir)
    // THE RESTART LIE IS DEAD — no commanded reboot, and NO fake
    // next_action either (no manage verb follows a landed row; a
    // fake one renders a dead button the plane would 422)
    assert.equal('next_action' in (body as Record<string, unknown>), false)
    assert.equal(out.restart_required, false)
    // LAND = SEATED: two families = the flat arm, the row carries
    // every stated family, written to the ISOLATED rows file
    assert.equal(out.row_seated, true)
    assert.equal(out.row.id, TAG + 'shiny.safetensors')
    assert.deepEqual(out.row.families, ['z-image', 'qwen'])
    const seated = JSON.parse(await fs.readFile(path.join(dir, 'user-loras.json'), 'utf8')) as { rows: Array<{ id: string }> }
    assert.equal(seated.rows[0]?.id, TAG + 'shiny.safetensors')
    assert.deepEqual(
      await fs.readFile(path.join(dir, TAG + 'shiny.safetensors')),
      LORA_BYTES,
    )
  })

  test('ONE families value that is not a family id refuses 400 at the parser guard, before the body is read', async () => {
    // The shelf law's one guard: a value with spaces or symbols is no
    // subfolder name, and the refusal comes before the bytes are held.
    withDir()
    const h = boot({})
    const { status, body } = await call(h.routes, '/v1/uploads/lora', {
      method: 'POST',
      url: '/v1/uploads/lora?filename=' + encodeURIComponent(TAG + 'bad-family.safetensors') + '&families=' + encodeURIComponent('Not A Family!'),
      raw: LORA_BYTES.toString('latin1'),
      headers: {
        'content-type': 'application/octet-stream',
        'content-length': String(LORA_BYTES.byteLength),
      },
    })
    assert.equal(status, 400)
    assert.match(JSON.stringify(body), /families must be comma-separated family ids/)
  })

  test('THE OPERATOR STRENGTH QUERY (the mods-plane button, 2026-11-15): ?strength= seats the row default and echoes it — absent stays the door 1', async () => {
    const dir = withDir()
    const h = boot({})
    const post = async (query: string): Promise<{ status: number, body: { row?: { default_strength?: number } } }> => {
      const out = await call(h.routes, '/v1/uploads/lora', {
        method: 'POST',
        url: '/v1/uploads/lora?filename=' + encodeURIComponent(TAG + 'op.safetensors') + '&families=z-image' + query,
        raw: LORA_BYTES.toString('latin1'),
        headers: {
          'content-type': 'application/octet-stream',
          'content-length': String(LORA_BYTES.byteLength),
        },
      })
      return { status: out.status, body: out.body as { row?: { default_strength?: number } } }
    }
    // the operator's stated default seats + echoes
    const withStrength = await post('&strength=0.8')
    assert.equal(withStrength.status, 200)
    const row = withStrength.body.row
    assert.equal(row?.default_strength, 0.8)
    const seated = JSON.parse(await fs.readFile(path.join(dir, 'user-loras.json'), 'utf8')) as { rows: Array<{ default_strength?: number }> }
    assert.equal(seated.rows[0]?.default_strength, 0.8)
    // re-upload WITHOUT the query replaces by filename and answers
    // the door default — one row, never two
    const withoutStrength = await post('')
    assert.equal(withoutStrength.status, 200)
    const flat = withoutStrength.body['row'] as { default_strength?: number }
    assert.equal(flat.default_strength, 1)
    const reRead = JSON.parse(await fs.readFile(path.join(dir, 'user-loras.json'), 'utf8')) as { rows: Array<{ default_strength?: number }> }
    assert.equal(reRead.rows.length, 1)
    assert.equal(reRead.rows[0]?.default_strength, 1)
  })

  test('an out-of-band strength query refuses 400 before any byte lands', async () => {
    withDir()
    const h = boot({})
    for (const bad of ['2.5', '-0.1', 'abc']) {
      const r = await call(h.routes, '/v1/uploads/lora', {
        method: 'POST',
        url: '/v1/uploads/lora?filename=' + encodeURIComponent(TAG + 'bad.safetensors') + '&families=z-image&strength=' + encodeURIComponent(bad),
        raw: 'x',
        headers: { 'content-type': 'application/octet-stream', 'content-length': '1' },
      })
      assert.equal(r.status, 400, bad)
      assert.ok(String((r.body as { error: string }).error).includes('strength must be a finite number in 0–2'))
    }
  })

  test('THE PRE-BUFFER CAP: an over-cap declared length answers 413 with NO body ever read', async () => {
    withDir()
    const h = boot({})
    const route = h.routes.find((r) => r.path === '/v1/uploads/lora')
    assert.ok(route, 'no route mounted at /v1/uploads/lora')
    // a request whose body NEVER arrives: if the door answers, it
    // answered on the declared header alone — the cap is pre-read
    const req = new EventEmitter() as EventEmitter & { method?: string, url?: string, headers: Record<string, string> }
    req.method = 'POST'
    req.url = '/v1/uploads/lora?filename=big.safetensors'
    req.headers = {
      'content-type': 'application/octet-stream',
      'content-length': String(600 * 1024 * 1024),
    }
    const { res, done } = fakeRes()
    route.handler(req, res)
    const { status, text } = await done
    assert.equal(status, 413)
    assert.ok(text.includes('over the 512MB door cap'))
  })

  test('the cheap refusals answer on the header and query alone', async () => {
    const h = boot({})
    const octet = { 'content-type': 'application/octet-stream', 'content-length': '8' }
    // non-POST
    assert.equal((await call(h.routes, '/v1/uploads/lora', { method: 'GET', url: '/v1/uploads/lora?filename=a.pt', headers: octet })).status, 405)
    // non-octet content-type (the JSON/base64 spelling is the OTHER door)
    assert.equal((await call(h.routes, '/v1/uploads/lora', { method: 'POST', url: '/v1/uploads/lora?filename=a.pt', headers: { 'content-type': 'application/json', 'content-length': '8' }, raw: 'x' })).status, 415)
    // missing/empty filename and separator names
    for (const q of ['', 'filename=', 'filename=a%2Fb.pt']) {
      const r = await call(h.routes, '/v1/uploads/lora', { method: 'POST', url: '/v1/uploads/lora' + (q === '' ? '' : '?' + q), headers: octet, raw: 'x' })
      assert.equal(r.status, 400, q)
    }
    // families must be ids
    assert.equal((await call(h.routes, '/v1/uploads/lora', { method: 'POST', url: '/v1/uploads/lora?filename=a.pt&families=bad%20id', headers: octet, raw: 'x' })).status, 400)
    // no declared length (chunked) cannot prove the cap
    assert.equal((await call(h.routes, '/v1/uploads/lora', { method: 'POST', url: '/v1/uploads/lora?filename=a.pt', headers: { 'content-type': 'application/octet-stream' }, raw: 'x' })).status, 411)
  })

  test('a non-LoRA extension refuses at the door (422)', async () => {
    withDir()
    const h = boot({})
    const r = await call(h.routes, '/v1/uploads/lora', {
      method: 'POST',
      url: '/v1/uploads/lora?filename=notes.txt',
      raw: 'x',
      headers: { 'content-type': 'application/octet-stream', 'content-length': '1' },
    })
    assert.equal(r.status, 422)
    assert.ok(String((r.body as { error: string }).error).includes('not a LoRA file'))
  })

  test('a missing content-type and a missing url ride their fallbacks (415 on no type, 400 on no url)', async () => {
    const h = boot({})
    // No content-type header: the ?? '' arm, then the octet refusal.
    assert.equal((await call(h.routes, '/v1/uploads/lora', { method: 'POST', url: '/v1/uploads/lora?filename=a.pt', raw: 'x' })).status, 415)
    // No url: the ?? '/' arm lands on the empty-filename refusal.
    const octet = { 'content-type': 'application/octet-stream', 'content-length': '8' }
    assert.equal((await call(h.routes, '/v1/uploads/lora', { method: 'POST', headers: octet, raw: 'x' })).status, 400)
  })

  test('a filename that will not decode refuses 400 (the bad-filename arm)', async () => {
    const h = boot({})
    // %25 decodes to a bare % at the URL layer, which decodeURIComponent
    // refuses — the door names the filename, never the escape.
    const r = await call(h.routes, '/v1/uploads/lora', {
      method: 'POST',
      url: '/v1/uploads/lora?filename=%25',
      raw: 'x',
      headers: { 'content-type': 'application/octet-stream', 'content-length': '8' },
    })
    assert.equal(r.status, 400)
    assert.equal((r.body as { error: string }).error, 'bad filename')
  })

  test('an undeclared loras dir refuses 502 before the body is ever read', async () => {
    // No env override and no model_base_path in the endpoint file: the
    // dir is null and the door refuses without buffering a byte.
    delete process.env['MELITE_COMFYUI_LORAS_DIR']
    // THE UNDECLARED PREMISE (2026-11-04): the resolver's third leg
    // answers the checkout's own runtime tree when it exists, so this
    // arm points the root at a tree that carries none.
    const prevRepo = process.env['MELITE_REPO_ROOT']
    process.env['MELITE_REPO_ROOT'] = mkdtempSync(path.join(tmpdir(), 'doors-norepo-'))
    try {
      const h = boot({})
      const r = await call(h.routes, '/v1/uploads/lora', {
        method: 'POST',
        url: '/v1/uploads/lora?filename=a.safetensors',
        raw: 'x',
        headers: { 'content-type': 'application/octet-stream', 'content-length': '8' },
      })
      assert.equal(r.status, 502)
      assert.ok(String((r.body as { error: string }).error).includes('undeclared'))
    } finally {
      if (prevRepo === undefined) delete process.env['MELITE_REPO_ROOT']
      else process.env['MELITE_REPO_ROOT'] = prevRepo
    }
  })

  test('a body that dies mid-read refuses 500 — Error and non-Error both voice', async () => {
    withDir()
    const h = boot({})
    const base = {
      method: 'POST',
      url: '/v1/uploads/lora?filename=a.safetensors',
      headers: { 'content-type': 'application/octet-stream', 'content-length': '8' },
    }
    const died = await call(h.routes, '/v1/uploads/lora', { ...base, emitError: 'socket died' })
    assert.equal(died.status, 500)
    assert.match((died.body as { error: string }).error, /lora door: socket died/)
    const rawErr = await call(h.routes, '/v1/uploads/lora', { ...base, emitRawError: 'a string boom' })
    assert.equal(rawErr.status, 500)
    assert.match((rawErr.body as { error: string }).error, /lora door: a string boom/)
  })
})

describe('input preview', () => {
  test('serves image and mesh bytes with content types', async () => {
    const h = boot({})
    const dir = await inputDir()
    const cases: Array<[string, string]> = [
      [TAG + 'a.png', 'image/png'],
      [TAG + 'b.jpg', 'image/jpeg'],
      [TAG + 'c.jpeg', 'image/jpeg'],
      // bmp answers image/bmp — the shared MIME table's voice
      // (the old inline ternary froze it to image/webp)
      [TAG + 'd.bmp', 'image/bmp'],
      [TAG + 'e.glb', 'model/gltf-binary'],
      [TAG + 'f.gltf', 'model/gltf+json'],
    ]
    for (const [file, type] of cases) {
      const full = path.join(dir, file)
      await fs.writeFile(full, Buffer.from([1, 2, 3]))
      created.push(full)
      const route = h.routes.find((r) => r.path === '/v1/assets/inputs')!
      const req = fakeReq({ method: 'GET', url: '/v1/assets/inputs/' + file })
      const { res, done } = fakeRes()
      let contentType = ''
      const origHead = res.writeHead
      res.writeHead = ((s: number, headers: Record<string, string>) => {
        contentType = headers['content-type'] ?? ''
        return origHead(s, headers)
      }) as typeof res.writeHead
      route.handler(req, res)
      const { status, text } = await done
      assert.equal(status, 200)
      assert.equal(contentType, type)
      assert.equal(text, Buffer.from([1, 2, 3]).toString('utf8'))
    }
  })

  test('bad names refuse; missing files 404', async () => {
    const h = boot({})
    for (const url of ['/v1/assets/inputs/..', '/v1/assets/inputs/a/b']) {
      const r = await call(h.routes, '/v1/assets/inputs', { method: 'GET', url })
      assert.equal(r.status, 400)
    }
    const missing = await call(h.routes, '/v1/assets/inputs', {
      method: 'GET',
      url: '/v1/assets/inputs/' + TAG + 'absent.png',
    })
    assert.equal(missing.status, 404)
  })

  // THE SERVE DOOR DECODES (the audit's GAP 2): it used to slice the
  // RAW pathname, so an engine-minted `out 1.png` (staged verbatim by
  // the uploads rail, legal by the shared grammar) was unservable —
  // a mint→serve round-trip broken on this door alone — and a `%00`
  // probe 404'd as "no such input" instead of reaching the grammar's
  // NUL arm. Decode, then judge: every sibling media door already
  // does; the round-trip must hold.
  test('percent-encoded names round-trip: a space in the name serves, a NUL refuses 400, malformed refuses 400', async () => {
    const h = boot({})
    const dir = await inputDir()
    const spaced = path.join(dir, TAG + 'out 1.png')
    await fs.writeFile(spaced, Buffer.from([9, 9]))
    created.push(spaced)
    // staged verbatim, served encoded — the mint→serve round-trip
    const ok = await call(h.routes, '/v1/assets/inputs', {
      method: 'GET',
      url: '/v1/assets/inputs/' + encodeURIComponent(TAG + 'out 1.png'),
    })
    assert.equal(ok.status, 200)
    assert.equal(ok.text, Buffer.from([9, 9]).toString('utf8'))
    // the grammar's NUL arm is REACHABLE through the wire now
    const nul = await call(h.routes, '/v1/assets/inputs', {
      method: 'GET',
      url: '/v1/assets/inputs/%00x.png',
    })
    assert.equal(nul.status, 400)
    // a malformed escape fails closed, never 500
    const bad = await call(h.routes, '/v1/assets/inputs', {
      method: 'GET',
      url: '/v1/assets/inputs/%E0%A4%A.png',
    })
    assert.equal(bad.status, 400)
  })

  test('a symlinked escape 404s instead of serving outside', async () => {
    const h = boot({})
    const dir = await inputDir()
    const outside = path.join(os.tmpdir(), TAG + 'secret.bin')
    await fs.writeFile(outside, 'secret')
    created.push(outside)
    const link = path.join(dir, TAG + 'sneak.png')
    await fs.symlink(outside, link)
    created.push(link)
    const r = await call(h.routes, '/v1/assets/inputs', {
      method: 'GET',
      url: '/v1/assets/inputs/' + TAG + 'sneak.png',
    })
    assert.equal(r.status, 404)
  })

  test('an unreadable target surfaces the 500; a missing url 400s', async () => {
    const h = boot({})
    const dir = await inputDir()
    const sub = path.join(dir, TAG + 'subdir')
    await fs.mkdir(sub, { recursive: true })
    created.push(sub)
    const r = await call(h.routes, '/v1/assets/inputs', {
      method: 'GET',
      url: '/v1/assets/inputs/' + TAG + 'subdir',
    })
    // A directory passes the name gate; realpath resolves inside, but
    // the read fails — the honest 500.
    assert.equal(r.status, 500)
    const nou = await call(h.routes, '/v1/assets/inputs', { method: 'GET' })
    assert.equal(nou.status, 400)
  })
})

// ── /v1 prefix door ───────────────────────────────────────────────

describe('the /v1 auth gate (2026-10-04: /v1 submits runs)', () => {
  // The run plane was the one fence-free door: DSH's own carrier
  // answers /api/* with 401 while an anonymous curl POSTed
  // /v1/flows/start with 200. The gate is DSH's own seam
  // (connection.requestRejection — Host/Origin 403, session 401),
  // PROBED so a lane with no browser carrier keeps serving.

  test('a lane WITH the browser carrier fences /v1 with its own verdict', async () => {
    for (const status of [403, 401] as const) {
      const h = boot({ connectionRejection: status })
      const r = await call(h.routes, '/v1', {
        method: 'GET',
        url: 'http://localhost/v1/discover',
        headers: { host: 'localhost:3080' },
      })
      assert.equal(r.status, status, 'the carrier\'s status rides verbatim')
      const body = r.body as { error?: string; status?: number }
      assert.equal(body.status, status)
      assert.match(String(body.error), /^connection\//)
      assert.match(
        String(body.error),
        status === 403 ? /untrusted-request/ : /unauthenticated/,
      )
    }
  })

  test('a lane WITHOUT the carrier is never fenced (the probe, not a new wall)', async () => {
    // this harness seats no disclose lane, so the door answers its own
    // seat-absent 502 — the point is the fence never fired: no 401, no
    // 403, the request reached the seat lanes.
    const h = boot()
    const r = await call(h.routes, '/v1', {
      method: 'GET',
      url: 'http://localhost/v1/discover',
      headers: { host: 'localhost:3080' },
    })
    assert.equal(r.status, 502)
  })

  test('the carrier that ADMITS (no rejection) passes the request through', async () => {
    // the admit arm is the seat present but satisfied — the gate must
    // not swallow a request just because a carrier exists
    const h = fakeHost()
    ;(h.host as unknown as { get: (n: string) => unknown }).get = (serviceName: string): unknown => {
      if (serviceName === 'connection') {
        return {
          requestRejection: (request: { headers?: Record<string, string> }): undefined => {
            // the shape check the audit's catch demands, on the admit arm too
            if (request.headers === undefined) throw new TypeError('no headers')
            return undefined
          },
        }
      }
      return undefined
    }
    apply(h.host as never, {})
    const r = await call(h.routes, '/v1', {
      method: 'GET',
      url: 'http://localhost/v1/discover',
      headers: { host: 'localhost:3080' },
    })
    assert.equal(r.status, 502, 'a satisfied carrier passes the request to the seat lanes')
  })

  test('a carrier that THROWS answers 500 with a named body, never a bare 400', async () => {
    // the seam's failure voice: a carrier raising inside requestRejection
    // (the audit's TypeError class) must surface as connection/rejected
    // with the error's own message — the web server's bare-400 catch is
    // what the named 500 replaces. Both throw shapes ride the arm: an
    // Error carries its message, a non-Error stringifies.
    const throws = (thrown: unknown): { requestRejection: (request: { headers?: Record<string, string> }) => number } => ({
      requestRejection: (): number => {
        throw thrown
      },
    })
    for (const thrown of [new Error('carrier exploded'), 'a raw string throw'] as const) {
      const h = fakeHost()
      ;(h.host as unknown as { get: (n: string) => unknown }).get = (serviceName: string): unknown => {
        if (serviceName === 'connection') return throws(thrown)
        return undefined
      }
      apply(h.host as never, {})
      const r = await call(h.routes, '/v1', {
        method: 'GET',
        url: 'http://localhost/v1/discover',
        headers: { host: 'localhost:3080' },
      })
      assert.equal(r.status, 500, 'a throwing carrier is a named 500, never the bare 400')
      assert.equal(r.text, 'connection/rejected: ' + (thrown instanceof Error ? thrown.message : String(thrown)))
    }
  })
})

describe('/v1 prefix discovery arms', () => {
  test('card-tools, model-catalog, forms, kinds serve live', async () => {
    const h = boot({})
    for (const p of ['/v1/card-tools', '/v1/model-catalog', '/v1/forms', '/v1/kinds']) {
      const r = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost' + p })
      assert.equal(r.status, 200, p)
    }
    const kinds = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/kinds' })
    assert.ok(Array.isArray((kinds.body as { kinds: unknown[] }).kinds))
  })

  test('the GENERIC MCP card is VISIBLE in the catalog fold (ONE row; never a row per server)', async () => {
    // ONE OPTED-IN server (the estate's engines seat — the config's
    // mcpEngines field, the 2026-10-12 EXPERIMENTAL OPT-IN law) → ONE
    // cards row id 'mcp' in /v1/model-catalog — the picker reads THIS
    // section, so the row must fold here exactly as /v1/forms folds
    // it (a row on forms alone was invisible). The card face is
    // SELF-CONTAINED at the bare key 'mcp' (the agent card doc — the
    // spawn), so the row carries NO families: every seated server is
    // a TILE in the card's MCPs plus-box census, never a picker row
    // or rail. The ambient tools census (error j2) folds NOTHING —
    // the dedicated arm below owns that refusal.
    const seated = boot({
      engines: ['comfyui', 'mcp:blender'],
      schemas: [
        { name: 'melite_discover' },
        { name: 'mcp__blender__scene_add_cube', description: 'add a cube' },
        { name: 'mcp__blender__render_frame' },
      ],
    })
    const r = await call(seated.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/model-catalog' })
    assert.equal(r.status, 200)
    const cards = (r.body as { cards: Record<string, Record<string, unknown>> }).cards
    assert.ok(cards['mcp'] !== undefined, 'the generic MCP card lands ONE cards row')
    const row = cards['mcp']!
    assert.equal(row['label'], 'MCP (experimental)')
    assert.equal(row['genre'], '3d')
    assert.deepEqual(row['families'], [], 'no families — the add door resolves the bare key (the agent face)')
    assert.equal(cards['mcp:blender'], undefined, 'no per-server cards row (the servers live ON the card)')
    // the same fold on /v1/forms (parity — one census, two doors)
    const f = await call(seated.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/forms' })
    assert.ok(((f.body as Record<string, unknown>)['mcp']) !== undefined)
    // TWO opted-in servers still fold ONE row — the card's MCPs tile
    // census carries both (never a row or family per server)
    const two = boot({
      engines: ['mcp:blender', 'mcp:unity'],
      schemas: [
        { name: 'melite_discover' },
        { name: 'mcp__blender__render_frame' },
        { name: 'mcp__unity__build' },
      ],
    })
    const r2 = await call(two.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/model-catalog' })
    const cards2 = (r2.body as { cards: Record<string, Record<string, unknown>> }).cards
    assert.deepEqual(cards2['mcp']!['families'], [])
    assert.equal(Object.keys(cards2).filter((k) => k.startsWith('mcp:')).length, 0, 'never a per-server cards row')
    // NO opt-in → NO row (the census is the truth; the tree goldens
    // stay seat-free)
    const bare = await call(boot({}).routes, '/v1', { method: 'GET', url: 'http://localhost/v1/model-catalog' })
    const bareCards = (bare.body as { cards: Record<string, unknown> }).cards
    assert.equal(bareCards['mcp'], undefined)
    assert.equal(Object.keys(bareCards).filter((k) => k.startsWith('mcp')).length, 0)
  })

  test('THE MCP CARD FOLDS ON OPT-IN ONLY (error j2): ambient tools fold NOTHING — the seated mcp engines fold the card', async () => {
    // dev_docs/ERRORS.md:86 — the unwanted-MCP-card report. The operator's DSH lane ALWAYS carries
    // harness mcp__<server>__<tool> schemas in the tools census
    // (ambient presence), and ambient presence is not operator
    // intent: the card's PRESENCE keys on the estate's own engines
    // seat alone (the config's mcpEngines field — the 2026-10-12
    // EXPERIMENTAL OPT-IN law, melite-estate's melite-engine-mcp-row
    // seats nothing by default). The card's TILES census (the MCPs
    // plus-box on /v1/form-spec) stays ambient — the spawned subagent
    // is a DSH harness spawn, ambient servers are what it can be
    // granted; only the card's PRESENCE is opt-in.
    const ambient = boot({ schemas: [
      { name: 'melite_discover' },
      { name: 'mcp__blender__scene_info', description: 'Scene contents' },
    ] })
    const f = await call(ambient.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/forms' })
    assert.equal(f.status, 200)
    assert.equal((f.body as Record<string, unknown>)['mcp'], undefined,
      'ambient mcp servers fold NO forms row (error j2)')
    const cat = await call(ambient.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/model-catalog' })
    assert.equal(cat.status, 200)
    assert.equal((cat.body as { cards: Record<string, unknown> }).cards['mcp'], undefined,
      'ambient mcp servers fold NO catalog card (error j2)')
    // THE OPT-IN ALONE folds it — the engines seat with no ambient
    // mcp schemas still serves the card (the fold keys on operator
    // intent, never on harness census breadth)
    const opted = boot({ engines: ['comfyui', 'mcp:blender'] })
    const optF = await call(opted.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/forms' })
    assert.equal(optF.status, 200)
    const orows = optF.body as Record<string, Record<string, unknown>>
    assert.equal(Object.keys(orows).filter((k) => k === 'mcp').length, 1,
      'the opt-in folds exactly ONE forms row')
    assert.equal(orows['mcp']!['label'], 'MCP (experimental)')
    const optCat = await call(opted.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/model-catalog' })
    assert.equal((optCat.body as { cards: Record<string, Record<string, unknown>> }).cards['mcp']!['label'], 'MCP (experimental)')
    // the TILES census stays ambient (the exception): the form-spec
    // agent doc lists the ambient server even with no opt-in — the
    // spawned subagent is a DSH harness spawn
    const tiles = await call(ambient.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=agent' })
    assert.equal(tiles.status, 200)
    const kinds = ((tiles.body as Record<string, unknown>)['features']) as { modifiers: Array<Record<string, unknown>> }
    const tileOpts = ((kinds.modifiers[0]!['fields'] as Array<{ options: Array<{ value: string }> }>)[0]!.options)
    assert.deepEqual(tileOpts.map((o) => o.value), ['blender'],
      'the MCPs tile census stays ambient (the spawn rides the harness census)')
  })

  test('form-spec serves a key, 400s without one, 404s unknown', async () => {
    const h = boot({})
    const ok = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=tts' })
    assert.equal(ok.status, 200)
    assert.equal((ok.body as { form: string }).form, 'tts')
    const missing = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec' })
    assert.equal(missing.status, 400)
    const unknown = await call(h.routes, '/v1', {
      method: 'GET',
      url: 'http://localhost/v1/form-spec?model=nope',
    })
    assert.equal(unknown.status, 404)
    assert.ok(String((unknown.body as { error: string }).error).includes("'nope' does not resolve"))
  })

  // THE MOD SYSTEM OWNS MODS (the SubcardGrid law, ported 2026-09-12):
  // a mod kind's param_key rides features.modifiers and mod_schemas
  // ONLY — mod params never join the card schema envelope's own
  // field nodes. ControlNet proves the law by absence (the pack
  // waits unboarded; no envelope, no entry, nothing names it).
  test('form-spec keeps mod param_keys off the card fields (the mod system owns mods)', async () => {
    const h = boot({})
    const r = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=image-gen' })
    assert.equal(r.status, 200)
    const body = r.body as {
      schema: { uid: number; refs: Record<string, { dict?: Record<string, unknown> }> }
      mod_schemas: Record<string, unknown>
      features: { modifiers: Array<{ kind: string; param_key: string; options?: Array<{ value: string }> }> }
    }
    // THE ENVELOPE (the parameter audit): the schema rides as the
    // card's own toJSON — flat rows are gone
    assert.equal(typeof body.schema.uid, 'number')
    // the card envelope's own dict never carries the mod param keys
    const dictNames = Object.values(body.schema.refs).flatMap((n) => Object.keys(n.dict ?? {}))
    assert.ok(!dictNames.some((n) => n === 'loras' || n === 'controlnet'), 'the card envelope must not carry the mod bags')
    // the lora mod contract rides its OWN envelope, keyed by pack
    assert.ok('loras' in body.mod_schemas, 'the loras mod contract rides mod_schemas')
    // the kind vocabulary still serves — the mod surface's own offer
    const lora = body.features.modifiers.find((m) => m.kind === 'lora')
    assert.ok(lora !== undefined, 'the lora kind serves in features.modifiers')
    assert.equal(lora.param_key, 'loras')
    assert.ok((lora.options ?? []).some((o) => o.value === 'krea2_realism_lora'), 'krea-2 flavor rows serve as options')
    // controlnet: unboarded — no kind, no envelope, nothing
    assert.ok(!body.features.modifiers.some((m) => m.kind === 'controlnet'))
    assert.ok(!('controlnet' in body.mod_schemas))
  })

  test('form-spec emits the declared edges — inputs join the required fact, outputs serve verbatim', async () => {
    const h = boot({})
    const r = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=upscale-tools' })
    assert.equal(r.status, 200)
    const body = r.body as {
      inputs: Array<{ name: string; kind: string; required?: boolean }>
      outputs: Record<string, string>
      schema: { refs: Record<string, { dict?: Record<string, unknown> }> } // the envelope serves edges AND schema together
    }
    // THE EDGE EMISSION (operator order, 2026-09-12; the required
    // join moved client-side with the envelope, 2026-09-14): a card
    // emits 'input'/'output' rows as DECLARED (flowKinds verbatim);
    // the required facts ride the schema envelope's own nodes —
    // fieldsOf walks them client-side, the py law verbatim.
    assert.deepEqual(body.inputs, [
      { name: 'input_image', kind: 'image' },
    ], 'the input edge names the schema param, serves the declared kind')
    assert.deepEqual(body.outputs, { default: 'image' }, 'outputs serve as declared (flowKinds)')
    // the required fact rides the envelope: upscale-tools declares
    // input_image required=True in its schema — the node says so
    const dict = Object.values(body.schema.refs)
      .flatMap((n) => Object.entries(n.dict ?? {}))
      .find(([n]) => n === 'input_image')
    assert.ok(dict !== undefined, 'input_image rides the card envelope')
    // the required law is client-side — pin the flag lane exists:
    // the json form is {'type':'image'} (no required) when False;
    // the client requires via the declared edge walk
    const g = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=image-gen' })
    assert.equal(g.status, 200)
    const gb = g.body as { inputs: Array<{ name: string; kind: string; required?: boolean }> }
    // image-gen's declared ports are prompt-only (2026-09-21, the
    // phantom-port cure): reference_image rode flowKinds with no
    // schema knob and no compose read — wiring it validated green
    // then dropped silent. The edge no longer emits.
    const prompt = gb.inputs.find((x) => x.name === 'prompt')
    assert.ok(prompt !== undefined && prompt.kind === 'text', 'image-gen emits its declared port (prompt)')
    assert.ok(!gb.inputs.some((x) => x.name === 'reference_image'), 'the phantom port no longer emits')
  })

  test('an unparseable url is a 500, never a crash', async () => {
    const h = boot({})
    const r = await call(h.routes, '/v1', { method: 'GET', url: 'http://[' })
    assert.equal(r.status, 500)
    assert.ok(String((r.body as { error: string }).error).includes('discovery door'))
  })

  test('form-spec serves the agent engine doc off the LIVE census (tools seat + skill index)', async () => {
    // The door's LIVE factory (stroke 66/69): mcp__<server>__<tool>
    // names fold to servers; every other shape is ignored. The
    // three-part non-mcp name + the bare names pin the skip arms.
    // seed the LIVE BENCH FIRST (image-gen + krea-2): the census
    // reads the bench at REQUEST time — the seed wraps both the
    // request and the index build below (the selection law). ONE
    // ROOT (audit 004/C1): the seed writes the WRITER's tree
    // (<repoRoot>/data/runs/storage/drafts/docs — never the DSH
    // home); the doc is transient-live and removed in the finally.
    const benchDoc = path.join(resolveRepoRoot(), 'data', 'runs', 'storage', 'drafts', 'docs', 'bench-session-test.json')
    mkdirSync(path.dirname(benchDoc), { recursive: true })
    writeFileSync(
      benchDoc,
      JSON.stringify({ record: { doc: { stages: [{ card: 'image-gen', params: { model: 'krea-2' } }] } } }),
    )
    try {
    const h = boot({
      schemas: [
        { name: 'melite_flow', description: 'run things' },
        { name: 'a__b__c', description: 'three parts, not mcp' },
        { name: 'mcp__github__search', description: 'github search' },
        { name: 'mcp__github__repos', description: 'github repos' },
      ],
    })
    const r = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=agent' })
    assert.equal(r.status, 200)
    const body = r.body as {
      form: string
      engine: string
      features: { modifiers: Array<{ param_key: string; fields?: Array<{ options?: Array<{ value: string; label: string }> }> }> }
    }
    assert.equal(body.form, 'agent')
    assert.equal(body.engine, 'agent')
    const mods = body.features.modifiers
    assert.deepEqual(mods.map((m) => m.param_key), ['mcps', 'skills', 'inputs'])
    assert.deepEqual(
      mods[0]!.fields![0]!.options,
      [{ value: 'github', label: 'github' }],
      'the census reads the tools seat live (one server per mcp__<server>__* family)',
    )
    const idx = buildSkillIndex(disclosureRoot()) as {
      families: Array<{ id: string; entrance: string | null }>;
      cards: Array<{ id: string; entrance: string | null }>;
    }
    // THE SELECTION LAW (2026-09-21): the census serves the LIVE
    // BENCH's entrances only — the assert below pins that every
    // option belongs to the benched selection (image-gen + krea-2).
    const entrances = [
      ...idx.families.flatMap((f) => f.entrance === null ? [] : [{ value: f.entrance, label: f.id }]),
      ...idx.cards.flatMap((c) => c.entrance === null ? [] : [{ value: c.entrance, label: c.id }]),
    ]
    assert.ok(entrances.length > 0, 'the live selection serves its entrances')
    assert.ok(entrances.every((e) => e.label === 'image-gen' || e.label === 'krea-2'),
      'the census serves ONLY the benched selection')
    assert.deepEqual(
      mods[1]!.fields![0]!.options,
      entrances,
      'the doc serves the LIVE entrance vocabulary, never a static list and never leaf rows',
    )
    } finally {
      rmSync(benchDoc, { force: true })
    }
  })

  test('form-spec census rides the queue seat state root (the §8.3 writer-root cure)', async () => {
    // ONE ROOT: with the estate queue mounted, the selection reads
    // the WRITER's tree (<queueStateRoot>/storage/drafts/docs — the
    // derivation melite-estate index.ts:676 hands the drafts row)
    // and IGNORES the repo tree no producer writes; without the seat
    // the repo fallback stands (the test above). Toggle the census's
    // probe out and the writer seed goes invisible — this arm reds.
    const state = mkdtempSync(path.join(tmpdir(), 'doors-writer-'))
    const writerDoc = path.join(state, 'storage', 'drafts', 'docs', 'bench-session-doors-writer.json')
    mkdirSync(path.dirname(writerDoc), { recursive: true })
    writeFileSync(
      writerDoc,
      JSON.stringify({ record: { doc: { stages: [{ card: 'image-gen', params: { model: 'krea-2' } }] } } }),
    )
    const repoDoc = path.join(resolveRepoRoot(), 'data', 'runs', 'storage', 'drafts', 'docs', 'bench-session-doors-repo.json')
    mkdirSync(path.dirname(repoDoc), { recursive: true })
    writeFileSync(
      repoDoc,
      JSON.stringify({ record: { doc: { stages: [{ card: 'image-edit', params: {} }] } } }),
    )
    try {
      const h = boot({ schemas: [{ name: 'melite_discover', description: 'discover things' }], queueStateRoot: state })
      const r = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=agent' })
      assert.equal(r.status, 200)
      const body = r.body as {
        features: { modifiers: Array<{ param_key: string; fields?: Array<{ options?: Array<{ value: string; label: string }> }> }> }
      }
      const skills = body.features.modifiers.find((m) => m.param_key === 'skills')
      assert.ok(skills !== undefined, 'the agent doc carries the skills modifier')
      const labels = (skills.fields![0]!.options ?? []).map((o) => o.label)
      assert.ok(labels.includes('image-gen'), 'the writer-tree bench serves')
      assert.ok(labels.includes('krea-2'), 'the benched family serves')
      assert.ok(!labels.includes('image-edit'), 'the repo-tree bench (no producer writes it) never rides a seated root')
    } finally {
      rmSync(state, { recursive: true, force: true })
      rmSync(repoDoc, { force: true })
    }
  })

  test('form-spec serves the craft engine doc (no card, no family)', async () => {
    const h = boot({})
    const r = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/form-spec?model=craft' })
    assert.equal(r.status, 200)
    assert.equal((r.body as { form: string }).form, 'craft')
    assert.equal((r.body as { engine: string }).engine, 'craft')
  })
})

describe('/v1 prefix seat lanes', () => {
  function seatsHost(): Host & { host: unknown; calls: unknown[] } {
    const calls: unknown[] = []
    const h = fakeHost({})
    const host = h.host as {
      get(name: string): unknown
    }
    const seats = {
      runs: {
        validate: async (doc: unknown, signal: unknown) => {
          calls.push(['validate', doc, signal])
          return { ok: true }
        },
      },
      meliteSkills: {
        index: () => {
          calls.push(['index'])
          return ['a']
        },
      },
    }
    const origGet = host.get.bind(host)
    host.get = (serviceName: string) => (seats as Record<string, unknown>)[serviceName] ?? origGet(serviceName)
    apply(host as never, {})
    return { ...(h as Host & { host: unknown }), calls }
  }

  test('POST parses JSON bodies onto the seat; empty bodies ride {}', async () => {
    const h = seatsHost()
    const r = await call(h.routes, '/v1', {
      method: 'POST',
      url: 'http://localhost/v1/flows/validate',
      body: { id: 'f' },
    })
    assert.equal(r.status, 200)
    assert.deepEqual(r.body, { ok: true })
    assert.deepEqual((h.calls[0] as unknown[])[1], { id: 'f' })
    const empty = await call(h.routes, '/v1', { method: 'POST', url: 'http://localhost/v1/flows/validate', raw: '' })
    assert.equal(empty.status, 200)
  })

  test('PATCH forwards its JSON body to the seat (the settled-run e2e 502)', async () => {
    // THE PATCH BODY LAW (2026-11-01): the /v1 front used to read
    // request bodies on POST only, so the drafts stage PATCH rode
    // body=undefined into the seat and died as 'draft stage patch
    // needs a JSON body' (502) — the browser plane's only run-stamp
    // door. The arm below fails if the front ever drops a PATCH body
    // again; the seat sees the exact patch plus the attribution seat
    // law (expectRev null, signal in its own slot).
    const h = seatsHost()
    const seen: unknown[][] = []
    const inner = (h as unknown as { host: { get(name: string): unknown } }).host
    const origGet = inner.get.bind(inner)
    inner.get = (name: string) => name === 'draftsRemote'
      ? {
        patch: async (...args: unknown[]) => {
          seen.push(args)
          return { rev: 7 }
        },
      }
      : origGet(name)
    const patch = { runStatus: 'done', result: { run_id: 'r1' } }
    const r = await call(h.routes, '/v1', {
      method: 'PATCH',
      url: 'http://localhost/v1/flows/drafts/d7/stages/s3',
      body: patch,
    })
    assert.equal(r.status, 200)
    assert.equal(seen.length, 1)
    const args = seen[0]!
    assert.equal(args[0], 'd7')
    assert.equal(args[1], 's3')
    assert.deepEqual(args[2], patch)
    assert.equal(args[3], null)
    assert.ok(args[4] instanceof AbortSignal)
  })

  test('a non-object POST body gets a named 400 at the door (strictness fix 6)', async () => {
    const h = seatsHost()
    for (const [label, raw] of [['array', '[1,2]'], ['number', '42'], ['string', '"x"'], ['null', 'null']] as const) {
      const r = await call(h.routes, '/v1', {
        method: 'POST',
        url: 'http://localhost/v1/flows/validate',
        raw,
      })
      assert.equal(r.status, 400, label)
      assert.ok(
        String((r.body as { error: string }).error).includes('needs a JSON object body'),
        `${label}: ${(r.body as { error: string }).error}`,
      )
    }
    // and the seat still sees nothing: no calls recorded
    assert.deepEqual(h.calls, [])
  })

  test('lowercase methods normalize; missing method/url default in', async () => {
    const h = seatsHost()
    const r = await call(h.routes, '/v1', { method: 'post', url: 'http://localhost/v1/flows/validate', body: {} })
    assert.equal(r.status, 200)
    const g = await call(h.routes, '/v1', {})
    // No url → '/' → no lane → the seat law's loud 502.
    assert.equal(g.status, 502)
  })

  test('GET rides seatless lanes to the loud 502; seated lanes answer', async () => {
    const h = seatsHost()
    const ok = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/skills' })
    assert.equal(ok.status, 200)
    assert.deepEqual(ok.body, ['a'])
    const bad = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/manage' })
    assert.equal(bad.status, 502)
    assert.ok(String((bad.body as { error: string }).error).includes('no seat on this lane serves'))
  })

  test('the authored-skill plane answers its OWN class: a refusal is 400, an absence 404 (never the 502 catch-all)', async () => {
    const h = fakeHost({})
    const host = h.host as { get(name: string): unknown }
    host.get = (serviceName: string) => {
      if (serviceName !== 'meliteSkills') return undefined
      return {
        index: () => [],
        // the seat's real throws after the 2026-11-04 cure: a refused
        // draft is the CALLER's error, a missing doc is absence —
        // neither is a transport failure
        write: () => {
          throw new RemoteError('melite/skill-refused', 'skill write refusal: model: Field required', {})
        },
        read: () => {
          throw new RemoteError('melite/skill-unknown', 'no such skill: "ghost"', { skillId: 'ghost' })
        },
      }
    }
    apply(host as never, {})
    const refused = await call(h.routes, '/v1', {
      method: 'POST',
      url: 'http://localhost/v1/skills',
      body: {},
    })
    assert.equal(refused.status, 400)
    assert.deepEqual(refused.body, {
      error: 'skill write refusal: model: Field required',
      code: 'melite/skill-refused',
    })
    const missing = await call(h.routes, '/v1', {
      method: 'GET',
      url: 'http://localhost/v1/skills/ghost',
    })
    assert.equal(missing.status, 404)
    assert.deepEqual(missing.body, {
      skillId: 'ghost',
      error: 'no such skill: "ghost"',
      code: 'melite/skill-unknown',
    })
  })

  test('non-JSON POST bodies 400; read failures 400; seat failures 502', async () => {
    const h = seatsHost()
    const bad = await call(h.routes, '/v1', {
      method: 'POST',
      url: 'http://localhost/v1/flows/validate',
      raw: '{nope',
    })
    assert.equal(bad.status, 400)
    const reset = await call(h.routes, '/v1', {
      method: 'POST',
      url: 'http://localhost/v1/flows/validate',
      emitError: 'reset',
    })
    assert.equal(reset.status, 400)
    const fail = await call(h.routes, '/v1', {
      method: 'POST',
      url: 'http://localhost/v1/flows/start',
      body: {},
    })
    assert.equal(fail.status, 502)
  })

  test('non-Error seat failures ride the 502 verbatim (POST + GET)', async () => {
    const h = fakeHost({})
    const host = h.host as { get(name: string): unknown }
    host.get = (serviceName: string) => {
      if (serviceName === 'runs') {
        return {
          validate: async () => {
            throw 'seat blew up'
          },
        }
      }
      if (serviceName === 'meliteSkills') {
        return {
          index: () => {
            throw 'skills blew up'
          },
        }
      }
      return undefined
    }
    apply(host as never, {})
    const post = await call(h.routes, '/v1', {
      method: 'POST',
      url: 'http://localhost/v1/flows/validate',
      body: {},
    })
    assert.equal(post.status, 502)
    assert.ok(String((post.body as { error: string }).error).includes('seat blew up'))
    const get = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/skills' })
    assert.equal(get.status, 502)
    assert.ok(String((get.body as { error: string }).error).includes('skills blew up'))
  })

  test('a non-Error POST read failure rides the 400 verbatim', async () => {
    const h = seatsHost()
    const r = await call(h.routes, '/v1', {
      method: 'POST',
      url: 'http://localhost/v1/flows/validate',
      emitRawError: 'wire snapped',
    })
    assert.equal(r.status, 400)
    assert.ok(String((r.body as { error: string }).error).includes('body read failed: wire snapped'))
  })

  test('a caller that goes away aborts the seat signal', async () => {
    const h = fakeHost({})
    const host = h.host as { get(name: string): unknown }
    let seen: AbortSignal | null = null
    let release!: (v: unknown) => void
    const gate = new Promise<unknown>((r) => { release = r })
    host.get = (serviceName: string) =>
      serviceName === 'runs'
        ? {
            status: async (_id: string, signal: AbortSignal) => {
              seen = signal
              return gate
            },
          }
        : undefined
    apply(host as never, {})
    const route = h.routes.find((r) => r.path === '/v1')!
    const req = fakeReq({ method: 'GET', url: 'http://localhost/v1/flows/status/r1' })
    const { res, done } = fakeRes()
    route.handler(req, res)
    await new Promise((r) => setTimeout(r, 10))
    // Structural (not instanceof — vite workers may realm-split globals).
    assert.ok(seen !== null && typeof (seen as { aborted?: unknown }).aborted === 'boolean')
    res.emit('close') // premature: writableEnded is false → the lane aborts
    assert.equal((seen as unknown as AbortSignal).aborted, true)
    release({ id: 'r1' })
    const { status } = await done
    assert.equal(status, 200)
  })
})

test('THE QUERY RIDES THE SEAT LANE (stroke 79): GET /v1/load?inference_type=card&name=… reaches the seat with its params (pathname-only forwarding dropped them — the tools never noticed, they call seats in-process)', async () => {
  const seen: unknown[] = []
  const h = fakeHost({})
  const host = h.host as { get(name: string): unknown }
  const origGet = host.get.bind(host)
  host.get = (serviceName: string) => {
    if (serviceName === 'load') {
      return {
        load: (t: string, n: string) => {
          seen.push([t, n])
          return { bundle: { kind: 'card', name: n } }
        },
      }
    }
    return origGet(serviceName)
  }
  apply(host as never, {})
  const r = await call(h.routes, '/v1', {
    method: 'GET',
    url: 'http://localhost/v1/load?inference_type=card&name=mask',
  })
  assert.equal(r.status, 200)
  assert.deepEqual(seen, [['card', 'mask']])
  assert.deepEqual(r.body, { bundle: { kind: 'card', name: 'mask' } })
})

// ── THE POSER ARMS (2026-09-16 — estate verbs, never a proxy) ─────
// The collapse deleted the old gateway tunnel and orphaned the
// browser's mesh data ("Failed to fetch mesh (anny): 404"); the
// operator's law then killed the prefix-mount restore too — NO
// PROXIES. The arms ride the /v1 door like every client verb.
// These walls run a REAL engine upstream (node:http, COMFYUI_URL
// points the door's own resolution at it — no module mocks).

describe('the /v1 poser arms (estate verbs, never a proxy)', () => {
  const seen: Array<{ method: string; url: string; body: string }> = []
  let upstream: http.Server | null = null
  let upstreamPort = 0
  const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
  let HEADERLESS = false

  const bootUpstream = async (): Promise<void> => {
    upstream = http.createServer((q, a) => {
      const chunks: Buffer[] = []
      q.on('data', (d?: Buffer) => { if (d) chunks.push(d) })
      q.on('end', () => {
        seen.push({ method: q.method ?? 'GET', url: q.url ?? '', body: Buffer.concat(chunks).toString('utf8') })
        if (q.url?.startsWith('/poser/skin/mesh') === true && q.method === 'POST') {
          a.writeHead(200, { 'content-type': 'application/json' })
          a.end('{"vertices":[[9,9,9]]}')
          return
        }
        if (q.url?.startsWith('/poser/render') === true) {
          // HEADERLESS toggles the content-type off entirely — the
          // door's `headers.get('content-type') ?? ''` toll serves
          // the bytes raw (never a JSON parse crash)
          if (HEADERLESS) a.writeHead(200)
          else a.writeHead(200, { 'content-type': 'image/png' })
          a.end(PNG)
          return
        }

        a.writeHead(200, { 'content-type': 'application/json' })
        a.end('{"vertices":[[1,2,3]]}')
      })
    })
    await new Promise<void>((r) => { upstream?.listen(0, '127.0.0.1', () => r()) })
    upstreamPort = (upstream?.address() as { port: number }).port
    process.env.COMFYUI_URL = 'http://127.0.0.1:' + String(upstreamPort)
  }

  test('THE MESH ARM (GET): identity_model validated, the query rides to the engine path, JSON serves', async () => {
    await bootUpstream()
    const h = boot({})
    const r = await call(h.routes, '/v1', { url: 'http://localhost/v1/poser/mesh?identity_model=anny&preview_pose=apose' })
    assert.equal(r.status, 200)
    assert.deepEqual(r.body, { vertices: [[1, 2, 3]] })
    const meshGet = seen.at(-1)!
    assert.equal(meshGet.method, 'GET')
    assert.equal(meshGet.body, '')
    assert.match(meshGet.url, /^\/poser\/skin\/mesh\?identity_model=anny&preview_pose=apose(&clientId=[0-9a-f-]+)?$/)
  })

  test('THE MESH ARM (GET) VALIDATION: no identity_model refuses 400 (the arm owns its inputs)', async () => {
    await bootUpstream()
    const h = boot({})
    const r = await call(h.routes, '/v1', { url: 'http://localhost/v1/poser/mesh' })
    assert.equal(r.status, 400)
    assert.match((r.body as { error: string }).error, /identity_model query parameter is required/)
    assert.equal(seen.length, 0)
  })

  test('THE MESH ARM (POST): the shaping body forwards verbatim to the engine path', async () => {
    await bootUpstream()
    const h = boot({})
    const r = await call(h.routes, '/v1', {
      method: 'POST',
      url: 'http://localhost/v1/poser/mesh',
      body: { identity_model: 'anny', identity_coeffs: { height: 0.5 }, custom_targets: {} },
    })
    assert.equal(r.status, 200)
    assert.deepEqual(r.body, { vertices: [[9, 9, 9]] })
    const row = seen.at(-1)
    assert.ok(row, 'engine saw nothing')
    assert.equal(row.method, 'POST')
    assert.match(row.url, /^\/poser\/skin\/mesh(\?clientId=[0-9a-f-]+)?$/)
    assert.deepEqual(JSON.parse(row.body), { identity_model: 'anny', identity_coeffs: { height: 0.5 }, custom_targets: {} })
  })

  test('THE MESH ARM (POST) VALIDATION: a body without identity_model refuses 400; a non-JSON body refuses 400', async () => {
    await bootUpstream()
    const h = boot({})
    const noModel = await call(h.routes, '/v1', { method: 'POST', url: 'http://localhost/v1/poser/mesh', body: { coeffs: {} } })
    assert.equal(noModel.status, 400)
    assert.match((noModel.body as { error: string }).error, /identity_model \(string\) is required/)
    const raw = await call(h.routes, '/v1', { method: 'POST', url: 'http://localhost/v1/poser/mesh', raw: 'not json' })
    assert.equal(raw.status, 400)
    assert.match((raw.body as { error: string }).error, /body must be JSON/)
    // an EMPTY POST body parses as {} and rides the same 400 (the
    // identity_model contract — never a JSON.parse arm miss)
    const noBody = await call(h.routes, '/v1', { method: 'POST', url: 'http://localhost/v1/poser/mesh' })
    assert.equal(noBody.status, 400)
    assert.match((noBody.body as { error: string }).error, /identity_model \(string\) is required/)
    assert.equal(seen.length, 0)
  })

  test('A HEADERLESS ENGINE RESPONSE serves its bytes raw (the content-type toll)', async () => {
    await bootUpstream()
    HEADERLESS = true
    try {
      const h = boot({})
      const r = await call(h.routes, '/v1', { method: 'POST', url: 'http://localhost/v1/poser/render', body: { pose: 'tpose' } })
      assert.equal(r.status, 200)
      assert.equal(r.body, null, 'never JSON-parsed — the door serves bytes on a content-type-less body')
      assert.ok(r.text.includes('PNG'), 'the PNG signature rides raw (utf8 mojibake aside, the bytes flow)')
    } finally {
      HEADERLESS = false
    }
  })

  test('THE RENDER ARM: PNG bytes serve whole as octet-stream (never JSON-wrapped)', async () => {
    await bootUpstream()
    const h = boot({})
    const route = h.routes.find((x) => x.path === '/v1')
    assert.ok(route, 'v1 route mounted')
    const req = fakeReq({ method: 'POST', url: 'http://localhost/v1/poser/render', body: { pose: 'tpose' } })
    let got: Buffer | undefined
    let status = 0
    const res = new EventEmitter() as (EventEmitter & {
      writableEnded: boolean
      writeHead: (s: number, h: unknown) => unknown
      end: (d?: unknown) => void
    })
    res.writableEnded = false
    res.writeHead = (st: number): unknown => { status = st; return res }
    res.end = (d?: unknown): void => {
      got = d === undefined ? Buffer.alloc(0) : Buffer.isBuffer(d) ? d : Buffer.from(d as Uint8Array)
      res.writableEnded = true
      res.emit('close')
    }
    route.handler(req, res)
    // the render answers over the fake res's close event — await
    // the event, not the old 250ms sleep (the 2s ceiling only binds
    // a broken arm; the asserts below still judge the bytes).
    let ceiling: ReturnType<typeof setTimeout> | undefined
    await Promise.race([
      new Promise<void>((resolve) => { res.once('close', () => resolve()) }),
      new Promise<never>((_, reject) => { ceiling = setTimeout(() => reject(new Error('render arm never answered (2s)')), 2000) }),
    ]).finally(() => { if (ceiling !== undefined) clearTimeout(ceiling) })
    assert.equal(status, 200)
    assert.ok(got !== undefined, 'render arm never answered')
    assert.equal(Buffer.compare(got, PNG), 0)
  })

  test('THE METHOD GATE: GET on the POST-only render arm refuses 405 with allow', async () => {
    await bootUpstream()
    const h = boot({})
    const r = await call(h.routes, '/v1', { method: 'GET', url: 'http://localhost/v1/poser/render' })
    assert.equal(r.status, 405)
    assert.equal((r.body as { allow: string }).allow, 'POST')
    assert.equal(seen.length, 0)
  })

  test('THE OTHER ARMS: identity-space and presets serve (the mesh family whole)', async () => {
    await bootUpstream()
    const h = boot({})
    const ids = await call(h.routes, '/v1', { url: 'http://localhost/v1/poser/identity-space?identity_model=anny' })
    assert.equal(ids.status, 200)
    assert.match(seen.at(-1)?.url ?? '', /^\/poser\/skin\/identity-space\?identity_model=anny(&clientId=[0-9a-f-]+)?$/)
    const presets = await call(h.routes, '/v1', { url: 'http://localhost/v1/poser/presets' })
    assert.equal(presets.status, 200)
    assert.match(seen.at(-1)?.url ?? '', /^\/poser\/presets(\?clientId=[0-9a-f-]+)?$/)
  })

  test('NO ENDPOINT: unset COMFYUI_URL under the sandbox gate refuses 502 honestly (never a default host)', async () => {
    await bootUpstream()
    const h = boot({})
    const savedUrl = process.env.COMFYUI_URL
    const savedSandbox = process.env.INFERENCE_TEST_SANDBOX
    delete process.env.COMFYUI_URL
    process.env.INFERENCE_TEST_SANDBOX = '1'
    try {
      const r = await call(h.routes, '/v1', { url: 'http://localhost/v1/poser/presets' })
      assert.equal(r.status, 502)
      assert.match((r.body as { error: string }).error, /no comfyui endpoint/)
    } finally {
      if (savedUrl !== undefined) process.env.COMFYUI_URL = savedUrl
      if (savedSandbox === undefined) delete process.env.INFERENCE_TEST_SANDBOX
      else process.env.INFERENCE_TEST_SANDBOX = savedSandbox
    }
  })

  test('ENGINE DOWN: a closed port refuses 502 (the arm never hangs)', async () => {
    await bootUpstream()
    const deadPort = upstreamPort
    await new Promise<void>((r) => { upstream?.close(() => r()) })
    upstream = null
    process.env.COMFYUI_URL = 'http://127.0.0.1:' + String(deadPort)
    const h = boot({})
    const r = await call(h.routes, '/v1', { url: 'http://localhost/v1/poser/mesh?identity_model=anny' })
    assert.equal(r.status, 502)
    assert.match((r.body as { error: string }).error, /engine unreachable/)
  })

  test('THE BODY-READ REFUSALS: a req that dies mid-body refuses 400 — Error and non-Error both voice', async () => {
    await bootUpstream()
    const h = boot({})
    const died = await call(h.routes, '/v1', { method: 'POST', url: 'http://localhost/v1/poser/mesh', emitError: 'socket died' })
    assert.equal(died.status, 400)
    assert.match((died.body as { error: string }).error, /body read failed \(socket died\)/)
    const rawErr = await call(h.routes, '/v1', { method: 'POST', url: 'http://localhost/v1/poser/mesh', emitRawError: 'a string boom' })
    assert.equal(rawErr.status, 400)
    assert.match((rawErr.body as { error: string }).error, /body read failed \(a string boom\)/)
  })

  test('THE CONTRACT EDGES: an array content-type POST rides; an empty engine body serves {}', async () => {
    await bootUpstream()
    const h = boot({})
    const arrReq = fakeReq({ method: 'POST', url: 'http://localhost/v1/poser/mesh', body: { identity_model: 'anny' } })
    arrReq.headers['content-type'] = ['application/json', 'application/json'] as unknown as string // the wire allows repeated headers; the fake's record types one string
    const arrRes = fakeRes()
    h.routes.find((x) => x.path === '/v1')?.handler(arrReq, arrRes.res)
    const arrOut = await arrRes.done
    assert.equal(arrOut.status, 200)
    const second = http.createServer((q, a) => { a.writeHead(200, { 'content-type': 'application/json' }); a.end('') })
    // listen(0): an OS-assigned ephemeral port, never a guess. The
    // prior `upstreamPort + 1` collided with the kernel's sequential
    // ephemeral allocation (listen 'error' with no handler = the
    // uncaught EADDRINUSE + an await that never settles = the 5s
    // hang; both battery runs flaked on it).
    const secondPort = await new Promise<number>((resolve, reject) => {
      second.once('error', reject)
      second.listen(0, '127.0.0.1', () => { resolve((second.address() as { port: number }).port) })
    })
    process.env.COMFYUI_URL = 'http://127.0.0.1:' + String(secondPort)
    const h2 = boot({})
    const empty = await call(h2.routes, '/v1', { url: 'http://localhost/v1/poser/presets' })
    assert.equal(empty.status, 200)
    assert.deepEqual(empty.body, {})
    await new Promise<void>((r) => { second.close(() => r()) })
  })

  afterEach(async () => {
    if (upstream !== null) {
      await new Promise<void>((r) => { upstream?.close(() => r()) })
      upstream = null
    }
    seen.length = 0
    delete process.env.COMFYUI_URL
  })
})
