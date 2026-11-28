/**
 * `@melite-plugin/dsh-gallery` — host half.
 *
 * Registers same-origin routes on the `webServer` service.
 *
 * THE GATEWAY KILL (2026-09-10, REBUILD-18): the gateway app is
 * dead. Two postures, resolved per request (no apply-time probe —
 * boot races proven 2026-09-10; per-request seat reads are safe):
 *
 * - cross-host: `gatewayUrl` pinned names the OWNING DSH — every
 *   route fetches it verbatim (the named-remote posture until
 *   Typert remotes land).
 * - in-tree: no `gatewayUrl` — the estate's own seats answer
 *   in-process (`runs`, `draftsRemote` via optional per-request
 *   probes; artifacts stream from the runs output tree itself —
 *   the same sidecar tree /infer-gallery/flow reads). An absent
 *   seat answers LOUD 502 naming the fix; nothing absorbs.
 *
 * - `GET /infer-gallery/runs` → the runs list (the 500-run window,
 *   the runs-window law), with run-relative artifact/thumbnail
 *   names rewritten to the artifact route below, so the browser
 *   stays same-origin.
 * - `GET /infer-gallery/drafts` → the drafts list (queue-native
 *   flow instances), newest-first, capped.
 * - `GET /infer-gallery/flow?run_id=…` → the run's _flow.json
 *   sidecar (disk read — no seat at all).
 * - `GET /infer-gallery/artifact?path=…` → streams one run
 *   artifact. Only run-relative names (`run-<id>/<file>`) are
 *   accepted (the run-artifact tree, confined).
 * - `POST /infer-gallery/artifact-delete {path}` → unlinks one
 *   run-relative artifact file (the modal's delete button — same
 *   confinement + the sidecar guard: `_`-prefixed names refuse).
 * - `POST /infer-gallery/artifact-rename {path, name}` → renames
 *   one artifact inside its own directory (the modal's rename
 *   button — `name` is a bare segment, never a path; existing
 *   targets refuse 409).
 * - `POST /infer-gallery/artifact-archive {path}` → tucks one
 *   artifact into the run's `_archived/` dir (the mass-archive
 *   verb — the file leaves every listing while its bytes survive;
 *   restore brings it back).
 * - `POST /infer-gallery/artifact-restore {path}` → moves an
 *   archived artifact back beside its siblings (the `_archived/`
 *   segment is stripped; existing targets refuse 409).
 *
 * Failure policy: route handlers own their full response
 * lifecycle; the routes never throw.
 */
import type { Context } from '@deepseek-ai/cordis'
import { join } from 'node:path'
import { LEGACY_RUN_MEDIA_PREFIX, RUN_MEDIA_PREFIX , RUN_ID_RE} from "@melite/contracts/benchStage";
import { ARCHIVED_DIR_NAME } from "@melite/contracts/mediaKinds";

/** The upstream's artifact prefix: the gateway route that has served
 *  run artifacts since the app's own mount — a LEGACY spelling the
 *  contract still owns (the media route serves both). */
const GATEWAY_MEDIA_PREFIX = LEGACY_RUN_MEDIA_PREFIX;
import { crossRootOrder } from '@melite/contracts/rootsManifest'
import { segmentConfined, servableLeaf, mediaKindOf } from '@melite/contracts/mediaKinds'
import { contentTypeForArtifact } from '@melite/contracts/mediaKinds'
import { parseRangeHeader } from '@melite/contracts/mediaRange'
import { noteRunTreeChanged } from '@melite/estate-queue'
// Type-only: pulls the webServer service declaration onto Context.
import type {} from '@deepseek-ai/dsh-host-webserver'

export const name = 'infer-gallery'

/** Routes arrive with the webServer service. */
export const inject = ['webServer']

export interface Config {
/** Base URL of the OWNING DSH (no trailing slash needed) — the
 *  cross-host posture. Empty (or unset) means in-tree: the
 *  estate's seats answer in-process. */
gatewayUrl?: string
/** Upstream fetch timeout in milliseconds (cross-host only). */
timeoutMs?: number
/** Directory holding run-<id>/_flow.json sidecars (the runs output
 *  tree). Defaults to the estate's SERVER-STATE ROOT LAW tree. */
flowDir?: string
}

const DEFAULT_TIMEOUT_MS = 15_000
/** THE RUNS-WINDOW LAW (restored with the media full port, 2026-09-11):
 *  always pull the door's hard max — a smaller window lets sidecar
 *  floods push artifact rows out of the listing. 500 is the runs
 *  seat's hard max (the deleted dsh-media panel rode the same law on
 *  /v1/flows/runs?limit=500). */
const RUNS_LIMIT = '500'
const DRAFTS_LIMIT = 200
/** Sidecar tree default: the estate runs stream (SERVER-STATE ROOT
 *  LAW — build/ was the C era's cwd and is gone), anchored to the
 *  checkout so the default moves with the clone. */
const DEFAULT_FLOW_DIR = join(import.meta.dirname, '..', '..', '..', '..', 'data', 'runs', 'output')
/** A run dir name: run-<hex>-<word> (the runs grammar). */
const RUN_DIR = RUN_ID_RE

/** A run-relative artifact name: run-<hex>-<word>/<file...> — the
 *  confinement the artifact route enforces. The file part is one or
 *  more segments (real artifacts live in subdirs — generate/...,
 *  input_prep/...). THE SEGMENT GRAMMAR IS THE CONTRACT'S
 *  (segmentConfined — the audit's ×3): this route's old private
 *  `[A-Za-z0-9._-]+` charset REFUSED names the engine mints (`out
 *  1.png`, unicode, parens served on the estate media route and
 *  answered 400 here — the doors disagreed on the same artifact).
 *  `.`/`..` refuse at the grammar; realpath containment re-checks
 *  at the read. */
/** The BROWSE grammar: the runs root itself (''), a bare run dir
 *  ('run-<id>'), or a run-relative directory path — every segment
 *  after the run id confined exactly like the serve door. */
function isRunRelativeDir(target: string): boolean {
  if (target === '') return true
  const slash = target.indexOf('/')
  if (slash < 0) return RUN_DIR.test(target)
  if (!RUN_DIR.test(target.slice(0, slash))) return false
  const rest = target.slice(slash + 1)
  if (rest.length === 0) return true
  return rest.split('/').every(segmentConfined)
}

function isRunRelative(target: string): boolean {
  // the SHAPE half (well-formed, run-relative, no escape) — the
  // SERVABLE half is the contract's predicate (servableLeaf,
  // the audit's H5), applied by the route AFTER its own named
  // sidecar refusal, so both voices survive.
  const slash = target.indexOf('/')
  if (slash <= 0) return false
  if (!RUN_DIR.test(target.slice(0, slash))) return false
  const rest = target.slice(slash + 1)
  if (rest.length === 0) return false
  return rest.split('/').every(segmentConfined)
}

/** Sidecar/shadow guard for the MUTATING doors (delete + rename +
 *  archive + restore): any `_`-prefixed segment names a run record,
 *  never media — the runs tree's own convention (`_flow.json`,
 *  `_request.json`, `_thumb/…`). A mutating door that unlinks/renames/
 *  archives one would eat the run's own record; refuse LOUD before
 *  touching disk. */
function isProtectedSidecar(target: string): boolean {
  return target.split('/').slice(1).some((seg) => seg.startsWith('_'))
}

/** The tucked-away dir's local alias (ONE spelling: the contract
 *  owns the literal — the gallery doors, the media list walk, and
 *  the runs-list archived face all read ARCHIVED_DIR_NAME). */
const ARCHIVED_SEG = ARCHIVED_DIR_NAME

/** The run-relative segments behind the run id (the grammar was
 *  already proven by isRunRelative — this only reads positions). */
function tailSegs(target: string): string[] {
  return target.split('/').slice(1)
}

/** A bare rename target: one segment, never a path — the door joins
 *  it onto the source's own directory, so slashes/`..` refuse here
 *  (directory moves are not renames). `_`-prefixed names refuse as
 *  sidecars (see above); the length cap keeps ext4 happy. */
function isBareFileName(name: string): boolean {
  if (name.length === 0 || name.length > 128) return false
  // ONE segment, never a path — the door joins this onto the
  // source's own directory, so a slash is a directory move, not a
  // rename. (The old charset refused slashes implicitly; the shared
  // grammar judges BYTES of a segment, so the door states its own
  // shape policy here.)
  if (name.includes('/')) return false
  if (!segmentConfined(name)) return false // the shared grammar (no `.`/`..`/NUL)
  if (name.startsWith('_')) return false
  return true
}

/** Read one JSON body off the node:http idiom (the estate doors'
 *  own spelling — data/end/error over IncomingMessage). */
function readJsonBody(req: {
  on(event: 'data', fn: (d?: Uint8Array) => void): void
  on(event: 'end', fn: () => void): void
  on(event: 'error', fn: (e: unknown) => void): void
}): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = []
    req.on('data', (d?: Uint8Array) => { if (d) chunks.push(d) })
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      try {
        resolve(raw === '' ? null : JSON.parse(raw))
      } catch {
        resolve(undefined)
      }
    })
    req.on('error', reject)
  })
}

const JSON_HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }

/** The in-process estate seats this host reads (optional probes at
 *  the USE site — the cordis-tutorial optional-dependency law; the
 *  fiber contract stays ['webServer'] so a gallery may mount
 *  estate-free in the cross-host posture). */
interface EstateSeats {
  runs?: { list(limit: string, signal: AbortSignal): Promise<unknown> }
  draftsRemote?: { list(signal: AbortSignal): Promise<unknown> }
}

/** Rewrite one run-relative artifact name to a same-origin route
 * URL (empty in, empty out). */
function proxyAssetUrl(path: unknown): string {
  if (typeof path !== 'string' || path === '') return ''
  return `/infer-gallery/artifact?path=${encodeURIComponent(path)}`
}

const fail = (res: { writeHead(s: number, h: Record<string, string>): void; end(b: string): void }, status: number, code: string, payload: Record<string, unknown>): void => {
  const body = JSON.stringify({ error: code, ...payload })
  res.writeHead(status, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(body)) })
  res.end(body)
}

export function apply(ctx: Context, config: Config = {}): void {
  const gatewayUrl = (config.gatewayUrl ?? '').replace(/\/+$/, '')
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const flowDir = config.flowDir ?? DEFAULT_FLOW_DIR

  /** §23 CROSS-ROOTS (the media-bar catch, 2026-09-23): the runs
   *  list already unions the queue seat's manifest, but this host's
   *  own run-file doors (artifact/flow/delete/rename) walked ONE
   *  tree — rows served from a second root answered 502 on their
   *  own artifact URLs. The seat carries the manifest (own root
   *  first); every run-file door walks the trees FIRST-ROOT-WINS,
   *  containment proven per winning tree. No seat (the cross-host
   *  posture, or estate-free) → the single configured tree, the
   *  legacy walk verbatim. */
  interface QueueSeatFace {
    readonly stateRoot: string
    readonly stateRoots?: readonly string[]
  }
  const flowTrees = (): string[] => {
    const seat = ctx.get('queue', false) as QueueSeatFace | undefined
    if (seat === undefined) return [flowDir]
    const roots = seat.stateRoots !== undefined && seat.stateRoots.length > 0
      ? [...seat.stateRoots]
      : [seat.stateRoot]
    // THE SAME ORDER THE MEDIA LIST TAKES (crossRootOrder — the
    // audit's H4): own tree first, then the manifest roots, deduped.
    // THE TEST-TREE ARM (2026-10-24, the preview-404 cure): each
    // root contributes BOTH run trees — output/ (real runs) and
    // test-output/ (test:true runs); the artifact door resolved only
    // output/ and 404'd every test run's preview bytes.
    return crossRootOrder(
      flowDir,
      roots.flatMap((r: string) => [`${r}/output`, `${r}/test-output`]),
    )
  }
  /** The first tree holding the target wins (the grammar was already
   *  proven by isRunRelative; containment re-proves per tree — the
   *  read door's second lock, kept per root). Null = miss. */
  const resolveRunTarget = async (
    fs: typeof import('node:fs/promises'),
    path: typeof import('node:path'),
    target: string,
  ): Promise<string | null> => {
    for (const tree of flowTrees()) {
      const root = path.resolve(tree)
      const full = path.resolve(root, target)
      if (full !== root && !full.startsWith(root + path.sep)) continue
      try {
        await fs.stat(full)
        return full
      } catch { /* not in this tree */ }
    }
    return null
  }

  /** One upstream JSON document. Cross-host fetches the owning DSH
   *  verbatim; in-tree answers over the seat. An absent seat is a
   *  LOUD 502 naming the fix — no fallback absorbs it. */
  const upstream = async (lane: string, seat: unknown, call: () => Promise<unknown>): Promise<unknown> => {
    if (gatewayUrl !== '') {
      const response = await fetch(`${gatewayUrl}${lane}`, { signal: AbortSignal.timeout(timeoutMs) })
      const body = await response.text()
      if (!response.ok) {
        throw new GalleryUpstreamError(`upstream ${lane} answered ${response.status}`, body.slice(0, 2_000), response.status)
      }
      return JSON.parse(body)
    }
    if (seat === undefined) {
      throw new GallerySeatError(`infer-gallery: no estate seat for ${lane} in this tree — mount @melite-plugin/dsh-estate or pin gatewayUrl (the owning DSH)`)
    }
    return call()
  }

  ctx.logger.info('infer-gallery serving (%s)', gatewayUrl === '' ? 'in-tree estate seats' : `owning DSH ${gatewayUrl}`)

  /* The FLOWS door: the drafts list (the composed action cards, the
   * queue-native flow instances). Newest-first; DRAFTS_LIMIT caps
   * the payload — the sidebar is a browser, not an archive. Draft
   * rows are params docs: no artifact names to rewrite, unlike
   * runs. */
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/drafts',
    handler: async (_req, res) => {
      try {
        const signal = new AbortController().signal
        const payload = (await upstream('/v1/flows/drafts', ctx.get('draftsRemote', false), () => (ctx.get('draftsRemote', false) as EstateSeats['draftsRemote'])!.list(signal))) as { drafts?: Record<string, unknown>[] }
        const all = Array.isArray(payload?.drafts) ? payload.drafts : []
        const drafts = all.slice(0, DRAFTS_LIMIT)
        const body = JSON.stringify({
          gateway: gatewayUrl,
          total: all.length,
          truncated: all.length > drafts.length,
          drafts,
        })
        res.writeHead(200, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(body)) })
        res.end(Buffer.from(body))
      } catch (error) {
        ctx.logger.warn('infer-gallery: drafts failed: %s', error instanceof Error ? error.message : String(error))
        if (error instanceof GalleryUpstreamError) {
          fail(res, error.status, 'gateway_error', { upstream: `${gatewayUrl}/v1/flows/drafts`, body: error.body })
        } else if (error instanceof GallerySeatError) {
          fail(res, 502, 'no_estate_seat', { message: error.message, lane: '/v1/flows/drafts' })
        } else {
          fail(res, 502, 'gateway_unreachable', { message: error instanceof Error ? error.message : String(error), gatewayUrl, upstream: `${gatewayUrl}/v1/flows/drafts` })
        }
      }
    },
  }), 'infer-gallery: /infer-gallery/drafts route')

  /* The params round-trip door: serve one run's _flow.json sidecar so
   * the media panel can rehydrate the generation as an editable card.
   * Legacy sidecars written by the pre-2026-08-27 binary carry a doubled
   * quote before `seed`/`error` (`,""seed":`) — repaired on read, so even
   * yesterday's films round-trip. run_id is strictly [A-Za-z0-9_-]. */
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/flow',
    handler: async (req, res) => {
      const url = new URL(req.url ?? '/', 'http://infer-gallery.invalid')
      const runId = url.searchParams.get('run_id') ?? ''
      if (!/^[A-Za-z0-9_-]+$/.test(runId)) {
        fail(res, 400, 'bad_run_id', { message: 'run_id must be [A-Za-z0-9_-]+' })
        return
      }
      try {
        const fs = await import('node:fs/promises')
        const path = await import('node:path')
        // §23: the sidecar reads walk the trees — a maker run in a
        // second root round-trips its params too.
        const flowFile = await resolveRunTarget(fs, path, `${runId}/_flow.json`)
        if (flowFile === null) {
          throw new Error(`no readable _flow.json for ${runId}`)
        }
        const raw = await fs.readFile(flowFile, 'utf8')
        let doc: unknown
        try {
          doc = JSON.parse(raw)
        } catch {
          doc = JSON.parse(raw.replaceAll(',""', ',"'))
        }
        // THE OLD-RUN FLOOR (stroke 45): pre-snapshot runs recorded
        // their invocation verbatim in _request.json (model/prompt/
        // variant/...) — the honest reconstruction material when no
        // card_snapshot exists. Same trees, same confinement.
        let request: unknown = null
        try {
          const reqFile = await resolveRunTarget(fs, path, `${runId}/_request.json`)
          if (reqFile !== null) request = JSON.parse(await fs.readFile(reqFile, 'utf8'))
        // an unreadable _request.json leaves request null — the old-run floor is optional material, the flow doc still serves
        } catch { request = null }
        const body = JSON.stringify({ run_id: runId, flow: doc, request })
        res.writeHead(200, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(body)) })
        res.end(Buffer.from(body))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ctx.logger.warn('infer-gallery: flow doc read failed: %s', message)
        fail(res, 404, 'no_sidecar', { message: `no readable _flow.json for ${runId}` })
      }
    },
  }), 'infer-gallery: /infer-gallery/flow route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/runs',
    handler: async (_req, res) => {
      try {
        const signal = new AbortController().signal
        const payload = (await upstream(`/v1/flows/runs?limit=${RUNS_LIMIT}`, ctx.get('runs', false), () => (ctx.get('runs', false) as EstateSeats['runs'])!.list(RUNS_LIMIT, signal))) as { runs?: Record<string, unknown>[] }
        const runs = Array.isArray(payload?.runs) ? payload.runs : []
        for (const run of runs) {
          run.thumbnail = proxyAssetUrl(run.thumbnail)
          if (Array.isArray(run.artifacts)) {
            for (const artifact of run.artifacts) {
              if (artifact !== null && typeof artifact === 'object') {
                ;(artifact as Record<string, unknown>).url = proxyAssetUrl((artifact as Record<string, unknown>).url)
              }
            }
          }
        }
        const body = JSON.stringify({ gateway: gatewayUrl, runs })
        res.writeHead(200, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(body)) })
        res.end(Buffer.from(body))
      } catch (error) {
        ctx.logger.warn('infer-gallery: runs failed: %s', error instanceof Error ? error.message : String(error))
        if (error instanceof GalleryUpstreamError) {
          fail(res, error.status, 'gateway_error', { upstream: `${gatewayUrl}/v1/flows/runs`, body: error.body })
        } else if (error instanceof GallerySeatError) {
          fail(res, 502, 'no_estate_seat', { message: error.message, lane: '/v1/flows/runs' })
        } else {
          fail(res, 502, 'gateway_unreachable', { message: error instanceof Error ? error.message : String(error), gatewayUrl, upstream: `${gatewayUrl}/v1/flows/runs` })
        }
      }
    },
  }), 'infer-gallery: /infer-gallery/runs route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/artifact',
    handler: async (req, res) => {
      const url = new URL(req.url ?? '/', 'http://infer-gallery.invalid')
      const target = url.searchParams.get('path') ?? ''
      if (!isRunRelative(target)) {
        fail(res, 400, 'forbidden_path', { message: 'artifact route only serves run-relative names (run-<id>/<file>)', path: target })
        return
      }
      // THE SERVABLE HALF IS THE CONTRACT'S (the audit's H5: the
      // estate's media route refused private records the gallery
      // served; one predicate, two doors). The sidecar refusal below
      // keeps its own NAME for the case it names.
      if (!servableLeaf(target.split('/').pop() ?? '')) {
        fail(res, 400, 'protected_sidecar', { message: 'run sidecars are not artifacts', path: target })
        return
      }
      // THE RANGE LAW (the audio-seek stroke, 2026-10-08): native
      // media elements seek by asking `Range: bytes=…` — answering
      // whole-file 200s left the playhead stuck at the buffer edge.
      // The parse is the LEAF's one spelling (parseRangeHeader) and
      // the content-type is the vocab leaf's MIME table (this route
      // had already drifted: mp4 answered video/webm, audio answered
      // octet-stream). Cross-host relays the ask upstream and passes
      // the upstream's range answer through untouched.
      const rangeAsk = req.headers?.range
      try {
        if (gatewayUrl !== '') {
          // Cross-host: the owning DSH's asset tree (the /v1/assets
          // prefix rides only in this posture — the in-tree rows are
          // run-relative by the REBUILD-6 divergence law).
          const response = await fetch(`${gatewayUrl}${GATEWAY_MEDIA_PREFIX}/${target}`, {
            signal: AbortSignal.timeout(timeoutMs),
            headers: rangeAsk !== undefined ? { range: rangeAsk } : {},
          })
          if (response.status === 416) {
            // THE UNSATISFIABLE VERDICT passes through (the relay
            // law's loud arm): the player that asked past EOF learns
            // the file's true window from the upstream's content-range
            // — never a gateway_error that reads as a dead file.
            const unsatisfiable: Record<string, string> = {
              'content-type': 'application/json',
              'cache-control': 'no-store',
              'accept-ranges': 'bytes',
            }
            const upstreamWindow = response.headers.get('content-range')
            if (upstreamWindow !== null) unsatisfiable['content-range'] = upstreamWindow
            res.writeHead(416, unsatisfiable)
            res.end('{"error":"infer-gallery/range-not-satisfiable"}')
            return
          }
          if (response.ok && req.method === 'HEAD' && response.body === null) {
            // HEAD answers carry no body by definition — relay the
            // upstream's metadata with an empty body (a bodiless GET
            // below is still a broken upstream, refused loud).
            const heads: Record<string, string> = {
              'content-type': response.headers.get('content-type') ?? contentTypeForArtifact(target),
              'content-length': response.headers.get('content-length') ?? '0',
              'cache-control': 'no-store',
            }
            const upstreamRange = response.headers.get('content-range')
            if (upstreamRange !== null) heads['content-range'] = upstreamRange
            if (response.headers.get('accept-ranges') !== null) heads['accept-ranges'] = 'bytes'
            res.writeHead(response.status, heads)
            res.end()
            return
          }
          if (!response.ok || response.body === null) {
            fail(res, response.status, 'gateway_error', { upstream: `${gatewayUrl}${GATEWAY_MEDIA_PREFIX}/${target}` })
            return
          }
          const buffer = Buffer.from(await response.arrayBuffer())
          const heads: Record<string, string> = {
            'content-type': response.headers.get('content-type') ?? contentTypeForArtifact(target),
            'cache-control': 'no-store',
            // explicit length: remote proxies (tailscale serve) mishandle chunked
            // framing on lossy links — a known length lets them buffer instead.
            'content-length': String(buffer.byteLength),
          }
          const upstreamRange = response.headers.get('content-range')
          if (upstreamRange !== null) heads['content-range'] = upstreamRange
          if (response.headers.get('accept-ranges') !== null) heads['accept-ranges'] = 'bytes'
          res.writeHead(response.status, heads)
          res.end(buffer)
          return
        }
        // In-tree: the runs output trees themselves (§23: the seat
        // manifest — first tree holding the file serves). DOUBLE
        // CONFINEMENT (the media route's law): the grammar refused
        // traversal above; resolved-path containment proves the read
        // stays inside the WINNING tree.
        const fs = await import('node:fs/promises')
        const path = await import('node:path')
        const full = await resolveRunTarget(fs, path, target)
        if (full === null) {
          // byte-identical to the legacy ENOENT (the message names
          // the OWN tree — the miss stays debuggable, never a
          // synthesized foreign path)
          throw new Error(`ENOENT: no such file or directory, open '${path.resolve(flowDir, target)}'`)
        }
        const type = contentTypeForArtifact(target)
        if (req.method === 'HEAD') {
          // HEAD asks for metadata, never bytes — stat the size and
          // answer empty (the media route's own law; reading the whole
          // file to discard it wastes a full decode per probe).
          const stat = await fs.stat(full)
          res.writeHead(200, {
            'content-type': type,
            'cache-control': 'no-store',
            'content-length': String(stat.size),
            'accept-ranges': 'bytes',
          })
          res.end()
          return
        }
        const file = await fs.readFile(full)
        const range = parseRangeHeader(rangeAsk, file.byteLength)
        if (range === 'unsatisfiable') {
          res.writeHead(416, {
            'content-type': 'application/json',
            'content-range': `bytes */${String(file.byteLength)}`,
            'accept-ranges': 'bytes',
            'cache-control': 'no-store',
          })
          res.end('{"error":"infer-gallery/range-not-satisfiable"}')
          return
        }
        if (range !== null) {
          const slice = file.subarray(range.start, range.end + 1)
          res.writeHead(206, {
            'content-type': type,
            'cache-control': 'no-store',
            'content-length': String(slice.byteLength),
            'content-range': `bytes ${String(range.start)}-${String(range.end)}/${String(file.byteLength)}`,
            'accept-ranges': 'bytes',
          })
          res.end(slice)
          return
        }
        res.writeHead(200, {
          'content-type': type,
          'cache-control': 'no-store',
          'content-length': String(file.byteLength),
          'accept-ranges': 'bytes',
        })
        res.end(file)
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ctx.logger.warn('infer-gallery: artifact failed: %s', message)
        fail(res, 502, 'artifact_unreadable', { message, path: target })
      }
    },
  }), 'infer-gallery: /infer-gallery/artifact route')

  /* THE MUTATING DOORS (the modal's delete + rename buttons): POST
   * with a JSON body — the artifact route above stays read-only, so
   * a prefetcher can never mutate by URL. Both doors share the
   * read door's confinement (isRunRelative + realpath containment)
   * plus the sidecar guard (isProtectedSidecar): `_`-prefixed names
   * are run records, never media. Cross-host relays the same JSON
   * upstream and passes its answer through untouched. */
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/artifact-delete',
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        fail(res, 405, 'method_not_allowed', { message: 'POST {path} only' })
        return
      }
      try {
        const body = await readJsonBody(req) as { path?: unknown } | null | undefined
        const target = typeof body?.path === 'string' ? body.path : ''
        if (!isRunRelative(target)) {
          fail(res, 400, 'forbidden_path', { message: 'artifact route only serves run-relative names (run-<id>/<file>)', path: target })
          return
        }
        if (isProtectedSidecar(target)) {
          fail(res, 400, 'protected_sidecar', { message: 'sidecar files are run records, never media — refusing', path: target })
          return
        }
        if (gatewayUrl !== '') {
          const response = await fetch(`${gatewayUrl}/infer-gallery/artifact-delete`, {
            method: 'POST',
            signal: AbortSignal.timeout(timeoutMs),
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ path: target }),
          })
          const text = await response.text()
          res.writeHead(response.status, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(text)) })
          res.end(text)
          return
        }
        const fs = await import('node:fs/promises')
        const path = await import('node:path')
        // §23: the unlink walks the trees (first tree holding the
        // file wins — the door that lists it manages it).
        const full = await resolveRunTarget(fs, path, target)
        if (full === null) {
          fail(res, 404, 'no_artifact', { message: 'no such artifact', path: target })
          return
        }
        try {
          await fs.unlink(full)
        } catch (error) {
          const code = (error as { code?: unknown }).code
          if (code === 'ENOENT') {
            fail(res, 404, 'no_artifact', { message: 'no such artifact', path: target })
            return
          }
          throw error
        }
        // THE ROW CACHE NOTICE (the rename door's twin): a subdir
        // unlink bumps neither cached mtime — the feed would keep
        noteRunTreeChanged(full)
        // listing the deleted file.
        const ok = JSON.stringify({ ok: true, path: target })
        res.writeHead(200, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(ok)) })
        res.end(Buffer.from(ok))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ctx.logger.warn('infer-gallery: artifact-delete failed: %s', message)
        fail(res, 502, 'artifact_unreadable', { message })
      }
    },
  }), 'infer-gallery: /infer-gallery/artifact-delete route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/artifact-rename',
    handler: async (req, res) => {
      if (req.method !== 'POST') {
        fail(res, 405, 'method_not_allowed', { message: 'POST {path, name} only' })
        return
      }
      try {
        const body = await readJsonBody(req) as { path?: unknown; name?: unknown } | null | undefined
        const target = typeof body?.path === 'string' ? body.path : ''
        const name = typeof body?.name === 'string' ? body.name : ''
        if (!isRunRelative(target)) {
          fail(res, 400, 'forbidden_path', { message: 'artifact route only serves run-relative names (run-<id>/<file>)', path: target })
          return
        }
        if (isProtectedSidecar(target)) {
          fail(res, 400, 'protected_sidecar', { message: 'sidecar files are run records, never media — refusing', path: target })
          return
        }
        if (!isBareFileName(name)) {
          fail(res, 400, 'bad_name', { message: 'name must be one bare file segment (no slashes, no leading _)', name })
          return
        }
        // THE EXTENSION-PRESERVATION LAW (the operator's live burn,
        // 2026-10-28: a rename of `x.mp4` to `swap-her-final` answered
        // 200 and the file VANISHED — the runs seat types artifacts by
        // extension (unknown kinds hit `continue` and drop from the
        // feed), the serve door maps the content-type by extension
        // (unknown → application/octet-stream), and the gallery
        // classifier returns null for an extensionless url — so a
        // rename that re-types kills the kind on all three doors at
        // once. A rename RENAMES, never re-types: the new leaf keeps
        // the source leaf's extension (case-insensitive), else a LOUD
        // 400 naming the refusal. The caption keeps its kind; the
        // preview keeps its player.
        const extOf = (leaf: string): string => {
          const dot = leaf.lastIndexOf('.')
          return dot < 0 ? '' : leaf.slice(dot + 1).toLowerCase()
        }
        const sourceLeaf = target.slice(target.lastIndexOf('/') + 1)
        if (extOf(name) !== extOf(sourceLeaf)) {
          fail(res, 400, 'extension_changed', { message: 'rename keeps the file extension (the extension is the kind — a re-type unlists the artifact)', name })
          return
        }
        if (gatewayUrl !== '') {
          const response = await fetch(`${gatewayUrl}/infer-gallery/artifact-rename`, {
            method: 'POST',
            signal: AbortSignal.timeout(timeoutMs),
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ path: target, name }),
          })
          const text = await response.text()
          res.writeHead(response.status, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(text)) })
          res.end(text)
          return
        }
        const dir = target.slice(0, target.lastIndexOf('/'))
        const next = dir + '/' + name
        /* v8 ignore next 3 -- `name` already passed isBareFileName, so
         * the joined target always satisfies the grammar; the check
         * stays as defense against future callers joining paths. */
        if (!isRunRelative(next) || isProtectedSidecar(next)) {
          fail(res, 400, 'bad_name', { message: 'rename target refuses the artifact grammar', name })
          return
        }
        if (next === target) {
          fail(res, 400, 'bad_name', { message: 'rename to the same name changes nothing', name })
          return
        }
        const fs = await import('node:fs/promises')
        const path = await import('node:path')
        // §23: the rename walks the trees; the new name lands beside
        // the source in the WINNING tree (a bare segment joined onto
        // the source's own directory — containment holds by
        // construction, the walk proved the tree).
        const full = await resolveRunTarget(fs, path, target)
        if (full === null) {
          fail(res, 404, 'no_artifact', { message: 'no such artifact', path: target })
          return
        }
        const fullNext = path.resolve(path.dirname(full), name)
        try {
          await fs.stat(full)
        } catch {
          fail(res, 404, 'no_artifact', { message: 'no such artifact', path: target })
          return
        }
        try {
          const [source, destination] = await Promise.all([fs.stat(full), fs.stat(fullNext)])
          // A case-insensitive filesystem (APFS, NTFS) answers the
          // recased spelling with the source's own inode — that is a
          // case-only recase, not a clobber; only a DIFFERENT file
          // refuses 409.
          if (!(source.dev === destination.dev && source.ino === destination.ino)) {
            fail(res, 409, 'already_exists', { message: 'a file already carries that name', path: next })
            return
          }
        } catch {
          // absent — the rename may proceed.
        }
        await fs.rename(full, fullNext)
        // THE ROW CACHE NOTICE (the staleness half of the rename
        // burn): the runs seat caches the built row on the run dir +
        // sidecar mtimes — a subdir rename bumps neither, so without
        // this the feed keeps listing the old name after a 200.
        // The notice takes the FILE path (the run-id segment inside
        // is the identity — never a guessed dir).
        noteRunTreeChanged(full)
        const ok = JSON.stringify({ ok: true, path: next, url: proxyAssetUrl(next) })
        res.writeHead(200, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(ok)) })
        res.end(Buffer.from(ok))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ctx.logger.warn('infer-gallery: artifact-rename failed: %s', message)
        fail(res, 502, 'artifact_unreadable', { message })
      }
    },
  }), 'infer-gallery: /infer-gallery/artifact-rename route')

  /* THE MASS-ARCHIVE DOORS (operator ruling 2026-11-14, item (a)):
   * archive tucks a live artifact into the run's `_archived/` dir;
   * restore moves it back. Both doors mirror the delete/rename
   * discipline (method, confinement, sidecar guard, cross-host
   * verbatim relay, first-tree-wins §23 walk, the row-cache notice)
   * plus their POSITION laws: archive refuses an already-archived
   * path (already_archived) and any sidecar; restore REQUIRES the
   * `_archived/` segment directly behind the run id (not_archived
   * otherwise) and strips exactly it, so the round-trip is the
   * identity. Collisions refuse 409 on both — a tuck never
   * overwrites, in either direction. The serve door is untouched:
   * archived bytes stay addressable by direct URL (restore preview,
   * undo-by-hand) — archive hides from LISTINGS, never from disk. */
  const readArchiveBody = async (req: {
    method?: string
    on(event: 'data', fn: (d?: Uint8Array) => void): void
    on(event: 'end', fn: () => void): void
    on(event: 'error', fn: (e: unknown) => void): void
  }): Promise<{ target: string } | { status: number; code: string; payload: Record<string, unknown> }> => {
    if (req.method !== 'POST') {
      return { status: 405, code: 'method_not_allowed', payload: { message: 'POST {path} only' } }
    }
    const body = await readJsonBody(req) as { path?: unknown } | null | undefined
    const target = typeof body?.path === 'string' ? body.path : ''
    if (!isRunRelative(target)) {
      return { status: 400, code: 'forbidden_path', payload: { message: 'artifact route only serves run-relative names (run-<id>/<file>)', path: target } }
    }
    return { target }
  }
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/artifact-archive',
    handler: async (req, res) => {
      try {
        const parsed = await readArchiveBody(req)
        if (!('target' in parsed)) {
          fail(res, parsed.status, parsed.code, parsed.payload)
          return
        }
        const target = parsed.target
        // POSITION FIRST (the voice law): an archived path carries
        // the `_archived` segment, which the sidecar guard below
        // would misname as a run record — the tuck's own shape answers
        // first. Exact-segment match (a mid-name `…_archived…` is
        // not the tuck and falls through to the guard).
        if (tailSegs(target).some((s) => s === ARCHIVED_SEG)) {
          fail(res, 400, 'already_archived', { message: 'that artifact is already archived — restore brings it back', path: target })
          return
        }
        if (isProtectedSidecar(target)) {
          fail(res, 400, 'protected_sidecar', { message: 'sidecar files are run records, never media — refusing', path: target })
          return
        }
        if (gatewayUrl !== '') {
          const response = await fetch(`${gatewayUrl}/infer-gallery/artifact-archive`, {
            method: 'POST',
            signal: AbortSignal.timeout(timeoutMs),
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ path: target }),
          })
          const text = await response.text()
          res.writeHead(response.status, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(text)) })
          res.end(text)
          return
        }
        const fs = await import('node:fs/promises')
        const path = await import('node:path')
        const full = await resolveRunTarget(fs, path, target)
        if (full === null) {
          fail(res, 404, 'no_artifact', { message: 'no such artifact', path: target })
          return
        }
        // the tuck inserts `_archived/` directly behind the run id —
        // the relative tail (subdir groupings included) is preserved
        // verbatim, so restore strips exactly this segment back. The
        // run dir resolves explicitly (never `..`-counting — the
        // depth of the tail must not matter); the join stays under
        // the proven tree by construction.
        const segs = target.split('/')
        const runFull = await resolveRunTarget(fs, path, segs[0]!)
        /* v8 ignore next 3 -- the file resolved above, so its run dir
         * resolves too; the check stays as defense against a tree
         * that changes between the two stats. */
        if (runFull === null) {
          fail(res, 404, 'no_artifact', { message: 'no such artifact', path: target })
          return
        }
        const next = [segs[0], ARCHIVED_SEG, ...segs.slice(1)].join('/')
        const fullNext = path.join(runFull, ARCHIVED_SEG, ...segs.slice(1))
        try {
          await fs.stat(fullNext)
          fail(res, 409, 'already_exists', { message: 'an archived file already carries that name', path: next })
          return
        } catch {
          // absent — the tuck may proceed.
        }
        await fs.mkdir(path.dirname(fullNext), { recursive: true })
        await fs.rename(full, fullNext)
        // THE ROW CACHE NOTICE (the delete/rename twin law): a subdir
        // move bumps neither cached mtime — the feed would keep
        // listing the live name after a 200 tuck.
        noteRunTreeChanged(full)
        const ok = JSON.stringify({ ok: true, path: next, url: proxyAssetUrl(next) })
        res.writeHead(200, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(ok)) })
        res.end(Buffer.from(ok))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ctx.logger.warn('infer-gallery: artifact-archive failed: %s', message)
        fail(res, 502, 'artifact_unreadable', { message })
      }
    },
  }), 'infer-gallery: /infer-gallery/artifact-archive route')

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/artifact-restore',
    handler: async (req, res) => {
      try {
        const parsed = await readArchiveBody(req)
        if (!('target' in parsed)) {
          fail(res, parsed.status, parsed.code, parsed.payload)
          return
        }
        const target = parsed.target
        // the tuck's own shape, and ONLY it: `_archived/` directly
        // behind the run id. A deeper `_archived` segment (a live
        // subdir literally named so) is not ours to strip — and the
        // sidecar guard above already refuses every `_` segment, so
        // reaching here with a foreign `_archived` is impossible;
        // the position check stays as the door's own voice.
        const segs = target.split('/')
        if (segs[1] !== ARCHIVED_SEG) {
          fail(res, 400, 'not_archived', { message: 'that artifact is not archived — only _archived/ paths restore', path: target })
          return
        }
        if (gatewayUrl !== '') {
          const response = await fetch(`${gatewayUrl}/infer-gallery/artifact-restore`, {
            method: 'POST',
            signal: AbortSignal.timeout(timeoutMs),
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ path: target }),
          })
          const text = await response.text()
          res.writeHead(response.status, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(text)) })
          res.end(text)
          return
        }
        const fs = await import('node:fs/promises')
        const path = await import('node:path')
        const full = await resolveRunTarget(fs, path, target)
        if (full === null) {
          fail(res, 404, 'no_artifact', { message: 'no such archived artifact', path: target })
          return
        }
        const tail = segs.slice(2)
        if (tail.length === 0) {
          fail(res, 400, 'not_archived', { message: 'that path names the archive dir itself, never an artifact', path: target })
          return
        }
        const runFull = await resolveRunTarget(fs, path, segs[0]!)
        /* v8 ignore next 3 -- the archived file resolved above, so
         * its run dir resolves too; defense against a tree changing
         * between the two stats. */
        if (runFull === null) {
          fail(res, 404, 'no_artifact', { message: 'no such archived artifact', path: target })
          return
        }
        const next = [segs[0], ...tail].join('/')
        const fullNext = path.join(runFull, ...tail)
        try {
          await fs.stat(fullNext)
          fail(res, 409, 'already_exists', { message: 'a live file already carries that name', path: next })
          return
        } catch {
          // absent — the restore may proceed.
        }
        await fs.mkdir(path.dirname(fullNext), { recursive: true })
        await fs.rename(full, fullNext)
        // THE ROW CACHE NOTICE (the archive twin): the feed must
        // re-list the restored name on the next read.
        noteRunTreeChanged(full)
        const ok = JSON.stringify({ ok: true, path: next, url: proxyAssetUrl(next) })
        res.writeHead(200, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(ok)) })
        res.end(Buffer.from(ok))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ctx.logger.warn('infer-gallery: artifact-restore failed: %s', message)
        fail(res, 502, 'artifact_unreadable', { message })
      }
    },
  }), 'infer-gallery: /infer-gallery/artifact-restore route')

  /* THE BROWSE FACE (operator order, 2026-11-09: "no file browser …
   * media browsing cuts off, only keeps the last 500"). The runs
   * LIST rides the queue seat's 500-row window (the runs-window
   * law — an interactive-read convenience, rows evict past 500),
   * so every run older than the window became unreachable from the
   * UI while its bytes sat alive on disk ("effectively lost in
   * nested folders"). This door browses the RUNS OUTPUT TREES
   * THEMSELVES — readdir on disk, first-tree-wins per the §23
   * manifest order — one directory level per call, cursor-paginated
   * with an honest total: never a silent cap, never the registry
   * window. The grammar and privacy laws mirror the serve doors:
   * run-relative confined segments only, `_`-prefixed names (the
   * private records + `_archived` — "archive hides from LISTINGS")
   * stay unlisted, files pass the contract's servableLeaf. */
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/browse',
    handler: async (req, res) => {
      try {
        // Cross-host has no upstream listing API to relay — the
        // browse face is a DISK walk; refusing loud beats a
        // synthesized foreign listing (nothing absorbs).
        if (gatewayUrl !== '') {
          fail(res, 502, 'gateway_browse_unavailable', { message: 'the browse face walks this tree\'s own disk — cross-host needs the owning DSH\'s UI', gateway: gatewayUrl })
          return
        }
        const url = new URL(req.url ?? '/', 'http://infer-gallery.invalid')
        const target = url.searchParams.get('path') ?? ''
        if (!isRunRelativeDir(target)) {
          fail(res, 400, 'forbidden_path', { message: 'browse route only walks run-relative directories (run-<id>/…), or the empty path for the runs root', path: target })
          return
        }
        const cursor = Math.max(0, Number(url.searchParams.get('cursor') ?? '0') | 0)
        const asked = Number(url.searchParams.get('limit') ?? '200') | 0
        const limit = Math.min(500, Math.max(1, Number.isFinite(asked) && asked > 0 ? asked : 200))
        const fs = await import('node:fs/promises')
        const path = await import('node:path')
        const trees = flowTrees()
        const seen = new Set<string>()
        const entries: { name: string; kind: 'dir' | 'file'; size?: number; mtime?: number }[] = []
        if (target === '') {
          // THE ROOT: every run dir on disk, newest-first — the
          // no-loss law (a run absent from the queue window still
          // lists; the seat is never consulted).
          for (const tree of trees) {
            let dirents: import("node:fs").Dirent[]
            try {
              dirents = await fs.readdir(tree, { withFileTypes: true })
            } catch {
              continue // a tree that is not there holds nothing
            }
            for (const d of dirents) {
              if (!d.isDirectory() || !RUN_DIR.test(d.name) || seen.has(d.name)) continue
              seen.add(d.name)
              const { mtimeMs } = await fs.stat(path.join(tree, d.name))
              entries.push({ name: d.name, kind: 'dir', mtime: mtimeMs })
            }
          }
          entries.sort((a, b) => (b.mtime ?? 0) - (a.mtime ?? 0) || (a.name < b.name ? -1 : 1))
        } else {
          // ONE RUN DIRECTORY: first tree holding it wins (the
          // resolveRunTarget order law); children list one level.
          let foundDir = false
          for (const tree of trees) {
            const root = path.resolve(tree)
            const full = path.resolve(root, target)
            if (full !== root && !full.startsWith(root + path.sep)) continue
            let dirents: import("node:fs").Dirent[]
            try {
              dirents = await fs.readdir(full, { withFileTypes: true })
            } catch {
              continue // not in this tree
            }
            foundDir = true
            for (const d of dirents) {
              if (d.name.startsWith('_')) continue
              if (d.isDirectory()) {
                entries.push({ name: d.name, kind: 'dir' })
              } else if (d.isFile() && servableLeaf(d.name)) {
                const st = await fs.stat(path.join(full, d.name))
                entries.push({ name: d.name, kind: 'file', size: st.size, mtime: st.mtimeMs })
              }
            }
            break // first tree holding the dir owns the listing
          }
          if (!foundDir) {
            fail(res, 404, 'no_artifact', { message: 'no such run directory', path: target })
            return
          }
          entries.sort((a, b) => (a.kind === b.kind ? (a.name < b.name ? -1 : 1) : (a.kind === 'dir' ? -1 : 1)))
        }
        const page = entries.slice(cursor, cursor + limit)
        const body = JSON.stringify({
          path: target,
          entries: page,
          total: entries.length,
          // THE NO-SILENT-CAP LAW: more rows always name their
          // cursor — the client can walk the whole tree.
          nextCursor: cursor + limit < entries.length ? cursor + limit : null,
        })
        res.writeHead(200, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(body)) })
        res.end(Buffer.from(body))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ctx.logger.warn('infer-gallery: browse failed: %s', message)
        fail(res, 502, 'browse_unreadable', { message })
      }
    },
  }), 'infer-gallery: /infer-gallery/browse route')

  /* THE ALL-FILES FACE (operator order, 2026-11-18: "just add the
   * option to load ALL FILES in the media sidebar and not just the
   * last 500 runs" — the old image burn: beyond the runs window an
   * artifact was "effectively lost", and the browse face answers
   * with folders, not pictures). This door walks EVERY run dir in
   * every tree RECURSIVELY and serves the MEDIA LEAVES as one
   * newest-first stream: an image from any month answers as a tile
   * the panel paints with the same artifact route the grid rides.
   * The laws mirror the serve + browse doors: `_`-prefixed segments
   * (private records + `_archived` — "archive hides from LISTINGS")
   * never descend, leaf names pass the contract's mediaKindOf (a
   * KIND rides every row, so the panel's chips filter server-side
   * without a second walk), §23 first-tree-wins dedup per run dir,
   * and the no-silent-cap law — cursor + honest total always. */
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: '/infer-gallery/media',
    handler: async (req, res) => {
      try {
        // A disk walk, like browse: cross-host has no upstream
        // listing to relay — refuse loud, never synthesize.
        if (gatewayUrl !== '') {
          fail(res, 502, 'gateway_media_unavailable', { message: 'the all-files face walks this tree\'s own disk — cross-host needs the owning DSH\'s UI', gateway: gatewayUrl })
          return
        }
        const url = new URL(req.url ?? '/', 'http://infer-gallery.invalid')
        const kindParam = url.searchParams.get('kind') ?? ''
        // THE CONTRACT'S FIVE, never a route-private subset (the
        // walk classifies with mediaKindOf — the filter speaks the
        // same vocabulary or refuses loud)
        if (kindParam !== '' && kindParam !== 'image' && kindParam !== 'video' && kindParam !== 'audio' && kindParam !== 'model' && kindParam !== 'text') {
          fail(res, 400, 'bad_kind', { message: "kind must be one of image, video, audio, model, text, or empty for every kind", kind: kindParam })
          return
        }
        // THE PROMPT/DATE FILTERS (the fuller-library arc, 2026-11-22):
        // `q` matches the file's basename OR the owning run's sidecar
        // prompt (the label law's source — `_flow.json`, the same
        // sidecarStr read buildRunCard rides; a run with no sidecar
        // matches by name alone); `since`/`until` bound the file's
        // mtime window (epoch ms, inclusive). Both refuse loud on a
        // malformed value — the route never guesses a filter.
        const q = (url.searchParams.get('q') ?? '').trim().toLowerCase()
        const sinceRaw = url.searchParams.get('since') ?? ''
        const untilRaw = url.searchParams.get('until') ?? ''
        let since = -Infinity
        let until = Infinity
        if (sinceRaw !== '') {
          const n = Number(sinceRaw)
          if (!Number.isFinite(n)) {
            fail(res, 400, 'bad_window', { message: 'since must be epoch milliseconds', since: sinceRaw })
            return
          }
          since = n
        }
        if (untilRaw !== '') {
          const n = Number(untilRaw)
          if (!Number.isFinite(n)) {
            fail(res, 400, 'bad_window', { message: 'until must be epoch milliseconds', until: untilRaw })
            return
          }
          until = n
        }
        const cursor = Math.max(0, Number(url.searchParams.get('cursor') ?? '0') | 0)
        const asked = Number(url.searchParams.get('limit') ?? '200') | 0
        const limit = Math.min(500, Math.max(1, Number.isFinite(asked) && asked > 0 ? asked : 200))
        const fs = await import('node:fs/promises')
        const path = await import('node:path')
        const trees = flowTrees()
        const seen = new Set<string>()
        const rows: { path: string, kind: string, size: number, mtime: number, prompt?: string }[] = []
        // one sidecar read per run dir per walk: the prompt the filter
        // matches and the rows carry (capped like buildRunCard reads,
        // served at the label law's display length — bounded wire).
        const promptCache = new Map<string, string>()
        const promptOf = async (runFull: string): Promise<string> => {
          const hit = promptCache.get(runFull)
          if (hit !== undefined) return hit
          let prompt = ''
          try {
            const raw = (JSON.parse((await fs.readFile(path.join(runFull, '_flow.json'), 'utf8')).slice(0, 8191)) as { prompt?: unknown }).prompt
            prompt = raw !== undefined ? String(raw).replace(/\s+/g, ' ').trim().slice(0, 200) : ''
          } catch {
            prompt = '' // no sidecar / unreadable: name-only matching, never a guess
          }
          promptCache.set(runFull, prompt)
          return prompt
        }
        // ONE RUN DIR, WHOLE: depth-first over its children — `_`
        // never descends (private records + the archive), a media
        // leaf is a row, a plain dir keeps walking. The walk is
        // bounded by the tree itself; the cursor bounds the ANSWER.
        const walkRun = async (full: string, rel: string, runFull: string): Promise<void> => {
          let dirents: import('node:fs').Dirent[]
          try {
            dirents = await fs.readdir(full, { withFileTypes: true })
          } catch {
            return // unreadable leaves the walk, never the route
          }
          for (const d of dirents) {
            if (d.name.startsWith('_')) continue
            const childFull = path.join(full, d.name)
            const childRel = rel === '' ? d.name : rel + '/' + d.name
            if (d.isDirectory()) {
              await walkRun(childFull, childRel, runFull)
            } else if (d.isFile()) {
              const kind = mediaKindOf(d.name)
              if (kind === undefined) continue
              if (kindParam !== '' && kind !== kindParam) continue
              const st = await fs.stat(childFull)
              if (st.mtimeMs < since || st.mtimeMs > until) continue
              // the run prompt reads ONCE per walk (the cache above);
              // a file matches by its own name OR its run's prompt
              const runPrompt = await promptOf(runFull)
              if (q !== '' && !d.name.toLowerCase().includes(q) && !runPrompt.toLowerCase().includes(q)) continue
              rows.push({ path: childRel, kind, size: st.size, mtime: st.mtimeMs, ...(runPrompt !== '' ? { prompt: runPrompt } : {}) })
            }
          }
        }
        for (const tree of trees) {
          let runDirs: import('node:fs').Dirent[]
          try {
            runDirs = await fs.readdir(tree, { withFileTypes: true })
          } catch {
            continue // a tree that is not there holds nothing
          }
          for (const d of runDirs) {
            if (!d.isDirectory() || !RUN_DIR.test(d.name) || seen.has(d.name)) continue
            seen.add(d.name)
            await walkRun(path.join(tree, d.name), d.name, path.join(tree, d.name))
          }
        }
        // NEWEST-FIRST, the grid's own scan order (the operator's
        // old-image question is answered by date, not by folder
        // name; a stable name tiebreak keeps pages deterministic).
        rows.sort((a, b) => b.mtime - a.mtime || (a.path < b.path ? -1 : 1))
        const page = rows.slice(cursor, cursor + limit)
        const body = JSON.stringify({
          files: page,
          total: rows.length,
          // THE NO-SILENT-CAP LAW: more rows always name their
          // cursor — the client can load the whole tree.
          nextCursor: cursor + limit < rows.length ? cursor + limit : null,
        })
        res.writeHead(200, { ...JSON_HEADERS, 'content-length': String(Buffer.byteLength(body)) })
        res.end(Buffer.from(body))
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ctx.logger.warn('infer-gallery: media walk failed: %s', message)
        fail(res, 502, 'media_unreadable', { message })
      }
    },
  }), 'infer-gallery: /infer-gallery/media route')
}

/** Cross-host upstream answered an error status (its body rides). */
class GalleryUpstreamError extends Error {
  readonly body: string
  readonly status: number
  constructor(message: string, body: string, status: number) {
    super(message)
    this.body = body
    this.status = status
  }
}

/** In-tree posture with the estate absent — the loud 502 (nothing
 *  absorbs a missing seat). */
class GallerySeatError extends Error {}
