/**
 * Shared motion-studio spec setup — extracted VERBATIM from
 * the motion-studio suite (pure move; it lives as the sibling
 * motion-studio-*.spec.tsx files). Mount/stub factories plus the
 * per-test teardown body.
 */
import { vi } from 'vitest'
import { LOADED_WAIT } from '../../../../tests/helpers/loaded-wait.ts'
import { createElement as h } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { CardStage } from '@melite/contracts'

import { MotionCardEditor } from '../src/ui/studio/component.tsx'
import { useToastStore } from '@melite/card-base/client'
import { releaseToastLatches } from './toast-latch.ts'

export { latchToasts, drained } from './toast-latch.ts'
import { schemaEnvelope } from '@melite/card-base/client'
import { SKIN_URL, MOTION_URL, skinResponse, motionResponse } from './fixtures.ts'
import { runCompiledGeneration } from '@melite/catalog'

export const mounted: Root[] = []

export function resetStudio(): void {
  releaseToastLatches()
  while (mounted.length > 0) mounted.pop()!.unmount()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  useToastStore.setState({ toasts: [] })
  localStorage.clear()
}


export function mkStage(over: Record<string, unknown> = {}): CardStage {
  return {
    id: 'm1', title: 'Motion', kind: 'motion', service: 'kimodo_motion',
    params: {}, inputSlots: ['preview_glb'], inputs: [], inputIndices: [], result: null,
    ...over,
  } as unknown as CardStage
}

/** Minimal valid-but-rigless GLB (empty scene) — the real GLTFLoader
 *  parses it, finds no 77-joint skinned mesh, and throws NotSomaxGlbError.
 *  Same family as the synthetic NPZ fixtures: real parser, fake bytes. */
export function minimalGlbBytes(): ArrayBuffer {
  const json = new TextEncoder().encode('{"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[]}]}')
  const pad = (4 - (json.length % 4)) % 4
  const total = 12 + 8 + json.length + pad
  const buf = new ArrayBuffer(total)
  const dv = new DataView(buf)
  dv.setUint32(0, 0x46546c67, true)
  dv.setUint32(4, 2, true)
  dv.setUint32(8, total, true)
  dv.setUint32(12, json.length + pad, true)
  dv.setUint32(16, 0x4e4f534a, true)
  const bytes = new Uint8Array(buf)
  bytes.set(json, 20)
  bytes.fill(0x20, 20 + json.length)
  return buf
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

/** THE SERVED DOC IS THE DECLARATION (the motion-params journey
 *  audit, 2026-10-16): the form-spec fixture derives from the
 *  REGISTERED motion card schema — the door serves schemastery's own
 *  toJSON (uid + refs), so the test envelope is the same
 *  serialization the real lane serves. A declared knob therefore
 *  reaches the rail whether or not any hand list remembers it — the
 *  exact seam that hid cfg_type for the card's whole history while
 *  the old fixture mirrored the omission.
 *
 *  THE AXIS PLANES RIDE THE SAME LAW (the motion recipe-seat cure,
 *  2026-11-13): variants + variant_groups derive from the REGISTERED
 *  kimodo DECL — the empty arrays this stub served predate the
 *  shared ModelAxes seat and mirrored the rail's omission (no Recipe
 *  rows reached the axes, so the promised-seat arm saw nothing to
 *  promise). Shape translation only: wire_defaults → defaults, the
 *  DECL's own rows verbatim otherwise. */
let motionEnvelope: Promise<unknown> | null = null
function motionFormEnvelope(): Promise<unknown> {
  motionEnvelope ??= (async () => {
    const { loadCardDefs } = await import('@melite/comfyui-cordis')
    const def = (await loadCardDefs()).get('motion')
    if (def === undefined) {
      throw new Error('the motion card def never registered — the form-spec fixture serves the DECLARATION, never a hand copy')
    }
    return (def.schema as { toJSON(): unknown }).toJSON()
  })()
  return motionEnvelope
}

let motionAxes: Promise<{ variants: unknown[], groups: Record<string, unknown> }> | null = null
function motionFormAxes(): Promise<{ variants: unknown[], groups: Record<string, unknown> }> {
  motionAxes ??= (async () => {
    const { DECL } = await import('@melite/models-kimodo')
    const groups: Record<string, unknown> = {}
    for (const g of DECL.variant_groups ?? []) groups[g.id] = g
    // THE DOOR'S CELL-EXPANSION LAW (discovery.ts's variantRow, the
    // served-face projection): a variant row serves its own group;
    // every CELL expands into a Quant row stamped owner=<variant id>
    // (the owner chain — composingRows gates the cell on its variant
    // being the active one). Derived from the DECL's real structure,
    // never a hand-copied row list.
    const variants: unknown[] = []
    for (const v of DECL.variants) {
      variants.push({
        id: v.id, label: v.label, group: v.group,
        defaults: v.wire_defaults ?? {},
        route: v.route ?? '', hint: v.hint ?? null,
        quant: null, owner: '',
      })
      for (const c of v.cells) {
        variants.push({
          id: c.quant, label: c.label ?? c.quant, group: 'Quant',
          defaults: {}, route: c.route ?? '', hint: null,
          quant: c.quant, owner: v.id,
        })
      }
    }
    return { variants, groups }
  })()
  return motionAxes
}


/** The fake fetch's ledger (the FLAKE-4 cure, 2026-11-28 —
 *  dev_docs/audits/flakes-2026-10-30-estate-audit.md): every call the
 *  stub answers is latched with its settled promise. A test awaits the
 *  ONE async edge its assertion rides — the fake's response settling —
 *  and asserts at once, instead of polling a transient (toasts
 *  auto-dismiss on the store's own timer; a poll sampling one is a race
 *  under the loaded gate). Latched calls never expire, so waiting for a
 *  call is not a sampling window. */
export interface StubLoads {
  /** Resolves once a call whose URL contains `sub` has settled AND the
   *  consumer's continuation has drained (one macrotask: every microtask
   *  the settled response queued runs before it). A call that never comes
   *  rejects after `timeout` ms — the failure voice, never the happy
   *  path's budget. */
  settledFor(sub: string, timeout?: number): Promise<void>;
}

interface FetchCall { url: string; done: Promise<unknown> }

/** The ledger's one gate (see StubLoads.settledFor): latched calls never
 *  expire, so waiting for a call is not a sampling window. `done` is the
 *  call's OUTCOME — it never rejects (a thrown answer is a settled call
 *  too: the arm that rides it asserts the toast the rejection raised). */
function ledger(calls: FetchCall[]): StubLoads {
  return {
    async settledFor(sub, timeout = LOADED_WAIT()) {
      const deadline = Date.now() + timeout
      let call = calls.find((c) => c.url.includes(sub))
      while (call === undefined) {
        if (Date.now() > deadline) {
          const seen = calls.map((c) => c.url).join(', ') || 'none'
          throw new Error(`no fetch call matched "${sub}" within ${timeout}ms (calls seen: ${seen})`)
        }
        await new Promise<void>((resolve) => setTimeout(resolve, 5))
        call = calls.find((c) => c.url.includes(sub))
      }
      await call.done
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
    },
  }
}

/** Skin always serves; motion serves only when the stage has a result.
 *  Body/flow lanes opt in per test: bodies maps a URL substring to the
 *  served bytes ('glb' = the rigless mesh) or an HTTP status. Returns the
 *  fetch ledger (see StubLoads). */
export function stubLoads(opts: {
  motionT?: number; motionStatus?: number; skinStatus?: number;
  bodies?: Record<string, 'glb' | number>;
  draftsStatus?: number; startStatus?: number; startRaw?: string; startEmptyBody?: boolean;
  validateStatus?: number; validateRaw?: string;
  flow?: 'completed' | 'completed-noglb' | 'failed' | 'slow' | number;
} = {}): StubLoads {
  let statusCalls = 0
  const calls: FetchCall[] = []
  const answer = async (u: string) => {
    // RULE B: the kimodo form-spec door — the rail's SpecPanel fetches
    // the card family's served schema. THE SERVED DOC IS THE
    // DECLARATION (the motion-params journey audit's split-brain cure,
    // 2026-10-16): the envelope derives from the REGISTERED motion
    // card schema — never a hand-copied row list, the third copy of
    // the truth that let cfg_type drop out of the rail for its whole
    // history while the fixture mirrored the omission.
    if (u.includes('/v1/form-spec')) {
      const axes = await motionFormAxes()
      return jsonResponse({
        form: 'motion',
        schema: await motionFormEnvelope(),
        variants: axes.variants,
        inputs: [],
        features: { modifiers: [], variant_groups: axes.groups },
      })
    }
    if (u.includes(SKIN_URL)) {
      if (opts.skinStatus) return new Response('bad', { status: opts.skinStatus })
      return skinResponse()
    }
    if (u.includes(MOTION_URL)) {
      if (opts.motionStatus) return new Response('bad', { status: opts.motionStatus })
      return motionResponse(opts.motionT ?? 4, 30)
    }
    // artifact/assetUrl scans may point at other .npz names — same bytes
    if (u.endsWith('.npz')) return motionResponse(opts.motionT ?? 4, 30)
    if (opts.bodies) {
      for (const [sub, kind] of Object.entries(opts.bodies)) {
        if (u.includes(sub)) {
          if (kind === 'glb') return new Response(minimalGlbBytes())
          return new Response('bad', { status: kind })
        }
      }
    }
    if (u.includes('/v1/flows/drafts')) {
      if (opts.draftsStatus) return new Response('bad', { status: opts.draftsStatus })
      return jsonResponse({ draftId: 'd1' })
    }
    if (u.includes('/v1/flows/start')) {
      if (opts.startStatus) return new Response(opts.startEmptyBody ? '' : 'bad', { status: opts.startStatus })
      if (opts.startRaw !== undefined) return new Response(opts.startRaw)
      return jsonResponse({ run_id: 'r1' })
    }
    // COMPILE FIRST (pipe-carry retirement): runCompiledGeneration
    // validates at POST /v1/flows/validate before any start — the stub
    // seats the compile door beside the start door (same opt shape).
    if (u.includes('/v1/flows/validate')) {
      if (opts.validateStatus) return new Response(opts.validateRaw ?? 'bad', { status: opts.validateStatus })
      return jsonResponse({ ok: true })
    }
    if (u.includes('/v1/flows/status/')) {
      statusCalls += 1
      if (opts.flow === 'slow' && statusCalls === 1) {
        return jsonResponse({ run_id: 'r1', status: 'running', stages: [{ id: 's1', name: 'rig', index: 0, status: 'running' }] })
      }
      const flow = opts.flow === 'slow' ? 'completed' : (opts.flow ?? 'completed')
      if (typeof flow === 'number') return new Response('bad', { status: flow })
      if (flow === 'failed') {
        return jsonResponse({ run_id: 'r1', status: 'failed', stages: [], error: 'brick blew up' })
      }
      if (flow === 'completed-noglb') {
        return jsonResponse({
          run_id: 'r1', status: 'completed',
          stages: [{ id: 's1', name: 'rig', index: 0, status: 'done', url: 'https://host/rigged.png' }],
        })
      }
      return jsonResponse({
        run_id: 'r1', status: 'completed',
        stages: [{ id: 's1', name: 'rig', index: 0, status: 'done', url: 'https://host/rigged.glb' }],
      })
    }
    return new Response('nope', { status: 404 })
  }
  vi.stubGlobal('fetch', (input: unknown) => {
    const u = typeof input === 'string' ? input : (input as Request).url ?? String(input)
    const done = answer(u)
    calls.push({ url: u, done })
    return done
  })
  vi.stubGlobal('requestIdleCallback', (cb: () => void) => setTimeout(cb, 0) as never)
  vi.stubGlobal('cancelIdleCallback', (id: number) => clearTimeout(id))
  return ledger(calls)
}

/** A test's own fetch answers layered OVER the seated stub (the held-gate
 *  and throwing arms): a URL the handler answers is served by it, every
 *  other falls through to the stub below. Returns a ledger of the same
 *  shape as stubLoads — every call the wrapper answered, by its own
 *  outcome — so a toast arm rides the ONE async edge it asserts, the
 *  FLAKE-4 cure for the arms whose edge is the test's own answer (a
 *  rejected fetch the handler threw, a gate it released). */
export function reStubFetch(
  handler: (u: string, init: RequestInit | undefined, orig: typeof fetch) => Promise<Response | null>,
): StubLoads {
  const orig = globalThis.fetch as typeof fetch
  const calls: FetchCall[] = []
  vi.stubGlobal('fetch', (input: unknown, init?: RequestInit) => {
    const u = typeof input === 'string' ? input : (input as Request).url ?? String(input)
    const call = (async () => {
      const r = await handler(u, init, orig)
      if (r) return r
      return orig(input as RequestInfo, init)
    })()
    calls.push({ url: u, done: call.then(() => undefined, () => undefined) })
    return call
  })
  return ledger(calls)
}

/** No-act mount: render outside act, wait for settled content via polling. */
export function mountEditor(over: Record<string, unknown> = {}, props: Record<string, unknown> = {}) {
  const onSave = vi.fn()
  const stage = mkStage(over)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  mounted.push(root)
  root.render(h(MotionCardEditor, {
    stage,
    onSave,
    runCompiledGeneration,
    ...props,
  } as never))
  return { container, onSave, stage }
}

/** The workspace root for spec disk reads: the nearest dir above the
 *  invocation cwd carrying pnpm-workspace.yaml — never a cwd
 *  assumption (the 2026-10-22 suite-red ENOENT class; the marker walk
 *  is the comfyui-cordis repo() law; import.meta.url is
 *  vite-rewritten under vitest and cannot anchor a disk read). */
export function repoRoot(): string {
  let dir = process.cwd()
  for (;;) {
    if (existsSync(join(dir, 'pnpm-workspace.yaml'))) return dir
    const parent = dirname(dir)
    if (parent === dir) throw new Error(`no pnpm-workspace.yaml above the invocation cwd ${process.cwd()}`)
    dir = parent
  }
}
