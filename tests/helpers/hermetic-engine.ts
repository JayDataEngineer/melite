/**
 * hermetic-engine.ts — THE HERMETIC ENGINE (the gate-37 flake
 * cure, 2026-11-07: four specs red with "bundle never settled" /
 * hook timeouts under full-gate load — estate-composition,
 * tool-output, lane-runs-state-repro, cards-registry-corners).
 *
 * ROOT (read, not guessed): every estate boot primes the card
 * registry, and prime() fetches the engine's live /object_info —
 * ~3.1MB, UNBOUNDED (no signal, no boundMs: oiFuse returns work()
 * bare), once per test FILE (vitest isolates module graphs per
 * file, so the transport's in-flight join never spans the herd).
 * Quiet it lands in 0.2s; under a saturated gate the herd + the
 * contended engine stretch it past the 15s settle polls and the
 * 30s hooks. The flakes were never composition breaks — they were
 * a live socket on the unit tier's boot path.
 *
 * CONTRACT: importing this module (as the importing spec's FIRST
 * import — the boot-models first-import law: the mock must
 * register before the barrel's first evaluation) hermeticizes the
 * engine for the file: liveObjectInfo answers the tracked boot
 * double (../walls/fixtures/object_info.boot.json — a hand-kept
 * TEST DOUBLE of 58 node classes (count stated here, derived at last edit — the fixture grows with the key judge's needs), authored once from the live
 * doc, NOT an inventory snapshot; the min fixture owns inventory
 * truth). Every other barrel export rides spread-actual. The
 * double feeds the REAL deriveWiringDoc/setObjectInfo path — only
 * the BYTES are canned (the acquire-weight fixture-socket
 * precedent, without the per-file server).
 *
 * INTEGRITY (no decorative mocks): hermeticFetches counts the
 * fetches that rode the mock — zero after a prime means the seam
 * missed and the live socket answered. assertHermeticPrime judges
 * the primed doc deep-equal to the double. Break the mock and the
 * arm reds; that is the firing proof.
 *
 * THREE MOCK LAWS (each paid for in reds, 2026-11-07 — violate
 * none of them):
 * 1. A helper-registered mock serves TRANSITIVE importers (the
 *    spec → cardsRegistry → barrel path). A spec's OWN direct
 *    static barrel import misses it — the static graph links
 *    before the helper body runs. Import barrel members from
 *    source-relative paths instead (the estate-composition
 *    cardDefs precedent).
 * 2. NEVER dynamically re-import the barrel inside a test — the
 *    dynamic import resolves a second, UNMOCKED instance (its own
 *    singleton: spies on its theService miss the primed one).
 * 3. Sequence through PLAIN DATA, never mock-fn identity: arms
 *    write data directives into vi.hoisted state and the mock
 *    impl interprets them (the decl-corners bounds pattern). A
 *    factory-side write of a mock fn into hoisted state does NOT
 *    propagate back to the test (data crosses, identity does
 *    not). Files needing one-shot census events carry their own
 *    file-level mock (cards-registry.spec, decl-corners) — a
 *    second barrel registration would fight this helper's.
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deepEqual, ok } from 'node:assert/strict'
import { vi } from 'vitest'

// The dom lane's global URL is happy-dom's: `new URL(rel, a file://
// base)` resolves to an http: URL there, and node:fs refuses any
// non-file scheme (ERR_INVALID_URL_SCHEME) — the boot double could
// never load in a dom-lane spec. So the fixture anchors off the
// import.meta.url STRING, never through the lane's URL class — but
// the ANCHORING itself rides node:url's fileURLToPath (a node
// internal on primordials, never the lane global), not hand string
// arithmetic. The hand slice ('file://'.length … lastIndexOf('/'))
// minted `/D:/…` on Windows and resolve() doubled the drive into
// `D:\D:\…` — every downstream compose refused closed with ENOENT
// on windows CI while every posix lane stayed green (the 2026-11-06
// windows-portability triage class #1, ~32 tests).
/** The boot-double path anchored at the CALLER's module URL (the
 *  helper's own call site passes import.meta.url). Exported so the
 *  path wall judges the derivation, not just its survivors. */
export function hermeticDocPathFor(fileUrl: string): string {
  return resolve(dirname(fileURLToPath(fileUrl)), '../walls/fixtures/object_info.boot.json')
}
const DOC_PATH = hermeticDocPathFor(import.meta.url)

const seat = vi.hoisted(() => ({ fetches: 0, doc: null as Record<string, unknown> | null, delayMs: 0 }))

function loadBootDoc(): Record<string, unknown> {
  // STABLE identity per file (the transport's own cache contract:
  // same server answers the same doc identity — the singleton's
  // unchanged-doc skip rides identity, and a fresh parse per call
  // would re-arm every prime and lie about the law).
  if (seat.doc === null) {
    seat.doc = JSON.parse(readFileSync(DOC_PATH, 'utf8')) as Record<string, unknown>
  }
  return seat.doc
}

vi.mock('@melite/comfyui-cordis', async (importOriginal) => {
  const real = await importOriginal<typeof import('@melite/comfyui-cordis')>()
  return {
    ...real,
    // a vi.fn (not a bare closure): arms sequence one-shot doc
    // events with mockResolvedValueOnce/mockRejectedOnce — the
    // queue drains back to the double after.
    liveObjectInfo: vi.fn(async () => {
      seat.fetches += 1
      // THE SLOW-ENGINE DIRECTIVE (plain data — mock law 3): a
      // loaded, swapped engine answers /object_info late; the arm
      // sets the latency and the double sleeps it before answering.
      // The clock is the REAL one (never faked): the estate's settle
      // gate and the registry's census bound read Date.now().
      if (seat.delayMs > 0) await new Promise((r) => setTimeout(r, seat.delayMs))
      return loadBootDoc()
    }),
  }
})

/** Make every census answer `ms` late — a deliberately slow engine.
 *  Zero (the default) answers at once. Write it BEFORE the boot the
 *  arm times; reset it after (the helper never resets itself). */
export function hermeticCensusDelay(ms: number): void {
  seat.delayMs = ms
}

/** Fetches that rode the mock (zero after a prime = the seam missed). */
export function hermeticFetches(): number {
  return seat.fetches
}

/** The double itself (arms compare the primed doc against it). */
export function bootDoc(): Record<string, unknown> {
  return loadBootDoc()
}

/** The primed doc IS the double, fetched through the mock — the
 *  arm that proves this file never dialed the live engine. */
export function assertHermeticPrime(oi: unknown): void {
  assertHermeticRode()
  deepEqual(oi, loadBootDoc(), 'hermetic engine: primed doc is not the boot double — the seam leaks')
}

/** At least one prime rode the mock — the seat-free arm for
 *  bundle/provider boots (no registry handle needed). */
export function assertHermeticRode(): void {
  ok(seat.fetches > 0, 'hermetic engine: no prime rode the mock — the live socket answered (flake class unsealed)')
}
