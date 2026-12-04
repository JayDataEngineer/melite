// doors-seat.spec.ts — THE SEAT LAW (@contract infra-doors-seat)
//
// THE BURN (the benchgen estate, 2026-11-30): DSH mounts every preset
// under its own scope, and two presets carrying the infer-tools-doors
// row made the second mount's apply() throw on its first route —
// dsh-host-webserver's register() keeps ONE Map per kind for the whole
// process and a duplicate (kind, path) throws ("route patterns are a
// composition-level contract") — so DSH marked that preset broken and
// hid it from the picker. The same row's catalog read `c.tools.schemas()`,
// which is the GLOBAL layer alone (schemas takes its scope as an
// argument; dsh-tools' own callers pass scopeOf(ctx)): no preset's tools
// were ever listed, on any mount.
//
// THE LAW: the routes belong to a SEAT keyed by the webServer service
// (cordis returns a fresh traceable proxy of a Service on every read —
// `[Symbol.for('cordis.original')]` is the identity every mount shares);
// each mount joins through its own effect, the first LIVE mount serves,
// the last leave unregisters; the tool list folds every live
// composition. The fake table below is the host's register() verbatim in
// law (one Map per kind, a duplicate throws); the journey arm rides the
// real `apply` under a real cordis Context with a real Service.
//
// @contract infra-doors-seat
import { describe, test } from 'vitest'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import type { ServerResponse } from 'node:http'
import { Context, Service } from '@deepseek-ai/cordis'
import {
  apply,
  inject,
  liveToolSchemas,
  seatedMcpServers,
  serveDoor,
  webServerKeyOf,
  type DoorRoute,
  type DoorsSeat,
} from '../src/doors.ts'
import type { LlmStreamSeam } from '../src/llm-complete.ts'

/** cordis's own marker — a traceable proxy answers it with the
 *  wrapped instance (cordis lib/index.js symbols.original). */
const kOriginal = Symbol.for('cordis.original')

interface ToolRow {
  name: string
  description?: string
  parameters?: unknown
}

/** The host's route table: dsh-host-webserver register() verbatim in
 *  law — one Map per kind, a duplicate (kind, path) throws, the
 *  disposer deletes the row. `registrations` counts every call. */
interface HostTable {
  readonly exact: Map<string, DoorRoute>
  readonly prefix: Map<string, DoorRoute>
  readonly registrations: number
  readonly webServer: { port: number; register: (route: DoorRoute) => () => void }
}
function hostTable(): HostTable {
  const exact = new Map<string, DoorRoute>()
  const prefix = new Map<string, DoorRoute>()
  let registrations = 0
  return {
    exact,
    prefix,
    get registrations() { return registrations },
    webServer: {
      port: 3080,
      register: (route: DoorRoute): () => void => {
        registrations++
        const table = route.kind === 'exact' ? exact : prefix
        if (table.has(route.path)) throw new Error(`webserver: duplicate ${route.kind} route "${route.path}"`)
        table.set(route.path, route)
        return () => { table.delete(route.path) }
      },
    },
  }
}
const seated = (table: HostTable): number => table.exact.size + table.prefix.size

/** The ✦ seam the catalog enumerates: one provider, one model — the
 *  provider id is what tells a serving mount apart. */
function fakeLlm(provider: string): LlmStreamSeam {
  return {
    listProviders: () => [{ id: provider }],
    listModels: async () => [{ id: 'model' }],
    stream: () => { throw new Error('the seat wall never streams') },
  } as unknown as LlmStreamSeam
}

interface MountOpts {
  webServer: HostTable['webServer']
  schemas: (scope?: object) => ToolRow[]
  /** the provider the mount's llm seam advertises (hand-over proof) */
  provider: string
  preference?: string
  agentPresets?: unknown
  warn: string[]
}

/** One preset's mount of the row: the real `apply` over a context stand
 *  whose effect records the leave cordis would run at unload. */
function mount(opts: MountOpts): { leave: () => void; labels: string[] } {
  const labels: string[] = []
  const leaves: Array<() => void> = []
  const host = {
    effect: (fn: () => () => void, label?: string) => {
      labels.push(label ?? '')
      const dispose = fn()
      leaves.push(dispose)
      return dispose
    },
    llm: fakeLlm(opts.provider),
    logger: { info: () => {}, warn: (line: string) => { opts.warn.push(String(line)) } },
    registry: { values: () => [] },
    tools: { schemas: opts.schemas },
    webServer: opts.webServer,
    get: (name: string) => (name === 'agentPresets' ? opts.agentPresets : undefined),
  }
  apply(host as never, opts.preference === undefined ? {} : { enhancePreference: opts.preference })
  return { leave: () => { for (const leave of leaves) leave() }, labels }
}

/** A response stand: status + body once ended. */
function fakeRes(): { res: ServerResponse; done: Promise<{ status: number; body: string }> } {
  let status = 0
  const chunks: Buffer[] = []
  let end!: (v: { status: number; body: string }) => void
  const done = new Promise<{ status: number; body: string }>((r) => { end = r })
  const res = new EventEmitter() as ServerResponse
  Object.assign(res, {
    writeHead: (s: number) => { status = s; return res },
    end: (d?: unknown) => { if (d !== undefined) chunks.push(Buffer.from(d as string)); end({ status, body: Buffer.concat(chunks).toString('utf8') }) },
  })
  return { res, done }
}

interface Catalog { tools: Array<{ name: string; description: string }>; llmRoutes: string[] }
async function catalog(table: HostTable): Promise<Catalog> {
  const row = table.exact.get('/melite-tools/catalog')
  assert.ok(row, 'the catalog route is seated')
  const { res, done } = fakeRes()
  row.handler(new EventEmitter() as never, res)
  return JSON.parse((await done).body) as Catalog
}

/** A tools registry layered the way dsh-tools' is: the global layer
 *  answers an omitted scope; a preset key answers that preset's own
 *  rows (its view folds the global layer in, as view(scope) does). */
function layeredTools(global: ToolRow[], presets: Map<object, ToolRow[]>): (scope?: object) => ToolRow[] {
  return (scope?: object) => scope === undefined ? global : [...global, ...(presets.get(scope) ?? [])]
}
/** The agentPresets service's generations map (the seam the pending gate
 *  already reads): key → generation record carrying the scope key. */
function agentPresetsOf(keys: object[]): unknown {
  return { generations: new Map(keys.map((key) => [key, { key, scope: { ctx: {} } }])) }
}

const GLOBAL_TOOLS: ToolRow[] = [{ name: 'bash', description: 'run a command' }]
const ROWS = 7

describe('THE SEAT LAW — two presets, one host table', () => {
  test('THE BURN: a second mount at the same host neither throws nor registers — one table, seven routes', () => {
    const table = hostTable()
    const a = mount({ webServer: table.webServer, schemas: () => GLOBAL_TOOLS, provider: 'a', warn: [] })
    const b = mount({ webServer: table.webServer, schemas: () => GLOBAL_TOOLS, provider: 'b', warn: [] })
    assert.equal(seated(table), ROWS, 'the second mount added nothing')
    assert.equal(table.registrations, ROWS, 'register() was called exactly seven times — the second mount never reached it')
    assert.deepEqual(a.labels, ['melite-tools: doors seat'])
    assert.deepEqual(b.labels, ['melite-tools: doors seat'], 'the joiner owns an effect too — its leave')
    assert.deepEqual(
      [...table.exact.keys(), ...table.prefix.keys()].sort(),
      ['/melite-tools/catalog', '/melite-tools/enhance', '/v1', '/v1/assets/inputs', '/v1/llm/enhance', '/v1/uploads', '/v1/uploads/lora'],
    )
  })

  test('THE CATALOG FOLDS EVERY LIVE COMPOSITION: host tools plus each retained preset revision\'s own — never one mount\'s scope', async () => {
    const table = hostTable()
    const keyA = {}
    const keyB = {}
    const schemas = layeredTools(GLOBAL_TOOLS, new Map([
      [keyA, [{ name: 'melite_discover', description: 'discover things' }, { name: 'melite_flow' }]],
      [keyB, [{ name: 'melite_load', description: 'load a card' }, { name: 'bash', description: 'a preset shadow of bash — the global row is seated first' }]],
    ]))
    mount({
      webServer: table.webServer, schemas, provider: 'host', warn: [],
      agentPresets: agentPresetsOf([keyA, keyB]),
    })
    const served = await catalog(table)
    assert.deepEqual(served.tools.map((t) => t.name), ['bash', 'melite_discover', 'melite_flow', 'melite_load'])
    assert.equal(served.tools[0]!.description, 'run a command', 'the first sighting of a name wins — global before presets')
    // the reader on its own: no agentPresets service (an alien host, or a
    // host-scope mount) folds to the global view alone
    const bare = { get: () => undefined, tools: { schemas } }
    assert.deepEqual(liveToolSchemas(bare as never).map((t) => t.name), ['bash'])
  })

  test('HAND-OVER: the first live mount serves; when it leaves the next does; the LAST leave unregisters every route and retires the seat', async () => {
    const table = hostTable()
    const a = mount({ webServer: table.webServer, schemas: () => GLOBAL_TOOLS, provider: 'preset-a', warn: [] })
    const b = mount({ webServer: table.webServer, schemas: () => GLOBAL_TOOLS, provider: 'preset-b', warn: [] })
    assert.deepEqual((await catalog(table)).llmRoutes, ['preset-a/model'], 'the first mount serves')
    a.leave()
    assert.equal(seated(table), ROWS, 'a leaving mount with a live sibling unregisters nothing')
    assert.deepEqual((await catalog(table)).llmRoutes, ['preset-b/model'], 'the sibling\'s closures answer now')
    b.leave()
    assert.equal(seated(table), 0, 'the last leave unregisters the whole seat')
    // retired: a fresh mount seats afresh (a stale seat would answer 503)
    mount({ webServer: table.webServer, schemas: () => GLOBAL_TOOLS, provider: 'fresh', warn: [] })
    assert.equal(seated(table), ROWS)
    assert.deepEqual((await catalog(table)).llmRoutes, ['fresh/model'])
    void a
  })

  test('THE KEY IS THE SERVICE, NEVER THE PROXY: two mounts reading two different proxies of one Service share one seat', () => {
    const table = hostTable()
    const service = table.webServer
    // cordis's traceable proxy, in the one property the seat relies on:
    // a fresh wrapper per read, `[cordis.original]` the wrapped service
    const proxied = (): HostTable['webServer'] => new Proxy(service, {
      get: (target, prop) => (prop === kOriginal ? target : Reflect.get(target, prop)),
    })
    const keyOf = (webServer: HostTable['webServer']): object => webServerKeyOf({ webServer } as never)
    assert.notEqual(proxied(), proxied(), 'the stand reproduces the host: no two reads are one object')
    assert.equal(keyOf(proxied()), service, 'the key reads through the proxy')
    assert.equal(keyOf(service), service, 'a stand-in without the marker is its own key')
    mount({ webServer: proxied(), schemas: () => GLOBAL_TOOLS, provider: 'a', warn: [] })
    mount({ webServer: proxied(), schemas: () => GLOBAL_TOOLS, provider: 'b', warn: [] })
    assert.equal(seated(table), ROWS, 'two proxies, one seat — a second registration would have thrown')
  })

  test('A GENUINE COLLISION STILL THROWS AND ROLLS BACK: another plugin owning a path is a composition fault, not a sibling', () => {
    const table = hostTable()
    const foreign: DoorRoute = { kind: 'exact', path: '/melite-tools/enhance', handler: () => {} }
    void table.webServer.register(foreign)
    assert.throws(
      () => mount({ webServer: table.webServer, schemas: () => GLOBAL_TOOLS, provider: 'a', warn: [] }),
      /webserver: duplicate exact route "\/melite-tools\/enhance"/,
    )
    assert.deepEqual([...table.exact.keys()], ['/melite-tools/enhance'], 'the catalog row seated before the throw was rolled back — the foreign route stands alone')
    assert.equal(table.prefix.size, 0)
  })

  test('PREFERENCE DIVERGENCE IS WARNED, never silent: one process-global door cannot honor two ✦ preferences', () => {
    const table = hostTable()
    const warnA: string[] = []
    const warnB: string[] = []
    const warnC: string[] = []
    mount({ webServer: table.webServer, schemas: () => GLOBAL_TOOLS, provider: 'a', warn: warnA })
    mount({ webServer: table.webServer, schemas: () => GLOBAL_TOOLS, provider: 'b', preference: 'other-model', warn: warnB })
    mount({ webServer: table.webServer, schemas: () => GLOBAL_TOOLS, provider: 'c', warn: warnC })
    assert.deepEqual(warnA, [], 'the first mount has nobody to disagree with')
    assert.equal(warnB.length, 1)
    assert.match(warnB[0]!, /enhancePreference/)
    assert.match(warnB[0]!, /muse-spark-1\.3-contributor/, 'names the seated preference')
    assert.match(warnB[0]!, /other-model/, 'names the joining one')
    assert.deepEqual(warnC, [
      'melite-tools doors: mounts disagree on enhancePreference (seated "other-model", joining "muse-spark-1.3-contributor") — the serving mount\'s preference answers while it lives',
    ], 'a third mount is a party to the disagreement too: the seat holds a divergent law, whoever serves')
  })

  test('THE MCP CENSUS READS THE SAME FOLD: a server seated only in a preset revision is listed', () => {
    const keyA = {}
    const schemas = layeredTools(
      [{ name: 'mcp__hostmcp__ping' }, { name: 'bash' }],
      new Map([[keyA, [{ name: 'mcp__blender__add_cube' }]]]),
    )
    const view = { get: (name: string) => (name === 'agentPresets' ? agentPresetsOf([keyA]) : undefined), tools: { schemas } }
    assert.deepEqual(seatedMcpServers(view as never), ['blender', 'hostmcp'])
    assert.deepEqual(seatedMcpServers({ get: () => undefined, tools: { schemas } } as never), ['hostmcp'], 'no preset service → the global census alone')
  })

  test('THE DISPATCH\'S HONEST VOICE: a seat with no live mount answers 503 naming it — never a hang, never a stale closure', async () => {
    const empty: DoorsSeat = { mounts: [], disposers: [] }
    const { res, done } = fakeRes()
    serveDoor(empty, 0, new EventEmitter() as never, res)
    const answered = await done
    assert.equal(answered.status, 503)
    assert.deepEqual(JSON.parse(answered.body), { error: 'melite-tools doors: no live mount' })
  })
})

describe('THE SEAT LAW — the journey under a real cordis Context', () => {
  /** dsh-host-webserver's shape: a Service (every read through a
   *  context is a fresh traceable proxy) over the throwing table. */
  class HostWebServer extends Service {
    port = 3080
    readonly exact = new Map<string, DoorRoute>()
    readonly prefix = new Map<string, DoorRoute>()
    constructor(ctx: Context) { super(ctx, 'webServer') }
    register(route: DoorRoute): () => void {
      const table = route.kind === 'exact' ? this.exact : this.prefix
      if (table.has(route.path)) throw new Error(`webserver: duplicate ${route.kind} route "${route.path}"`)
      table.set(route.path, route)
      return () => { table.delete(route.path) }
    }
  }
  test('two preset rows mount ACTIVE at one real Service: neither throws, seven routes; the seats follow the LAST fiber out', async () => {
    const ctx = new Context()
    const host = new HostWebServer(ctx)
    ctx.provide('llm', fakeLlm('host') as never)
    ctx.provide('tools', { schemas: () => GLOBAL_TOOLS } as never)
    // the provides above satisfy the door's CtxView at runtime; cordis's
    // Plugin type cannot see them (the doors.spec idiom)
    const rowA = ctx.plugin({ name: 'preset-a-doors', inject, apply: apply as never })
    const rowB = ctx.plugin({ name: 'preset-b-doors', inject, apply: apply as never })
    await rowA
    await rowB
    assert.equal(rowA.state, 2 /* FiberState.ACTIVE */)
    assert.equal(rowB.state, 2 /* FiberState.ACTIVE — the burn's FAILED fiber */)
    assert.equal(host.exact.size + host.prefix.size, ROWS)
    await rowA.dispose()
    assert.equal(host.exact.size + host.prefix.size, ROWS, 'the first fiber out leaves the seat to its sibling')
    await rowB.dispose()
    assert.equal(host.exact.size + host.prefix.size, 0, 'the last fiber out takes the seat with it')
  })
})
