/**
 * The toast PUSH latch — the motion specs' second door of the FLAKE-4
 * cure (the first is the fetch ledger in ./helpers.ts). A module of its
 * own: the export dialog's specs latch without importing the studio
 * mount helpers.
 */
import { useToastStore } from '@melite/card-base/client'

const latches: Array<() => void> = []

/** Releases every latch still seated (the specs' afterEach teardown). */
export function releaseToastLatches(): void {
  for (const off of latches.splice(0)) off()
}

/** The toast PUSH latch (the FLAKE-4 cure's second door, for the arms
 *  whose edge is not a fetch — a read rejecting, a synchronous refusal
 *  — or whose stable state lands after the toast): records the message
 *  of every toast the store pushes while latched. Ids are monotonic, so
 *  a push is an id above the latch's seat. The latch never expires: the
 *  assertion holds at any point after the edge, while the store's
 *  `toasts` list is a TRANSIENT the store dismisses on its own timer
 *  (card-base toastStore.ts — 15 s errors, 5 s the rest). The specs'
 *  teardown releases it (resetStudio / the export spec's beforeEach).
 *  @returns the reader of the pushed messages, in push order. */
export function latchToasts(): () => string[] {
  const pushed: string[] = []
  let highWater = 0
  for (const t of useToastStore.getState().toasts) highWater = Math.max(highWater, t.id)
  const off = useToastStore.subscribe(() => {
    for (const t of useToastStore.getState().toasts) {
      if (t.id > highWater) {
        highWater = t.id
        pushed.push(t.message)
      }
    }
  })
  latches.push(off)
  return () => pushed
}

/** One macrotask: every microtask the edge queued (a consumer's
 *  continuation — a catch raising its toast) runs before it. The
 * ledger's own drain, for an edge the TEST controls (a stubbed read
 * rejecting on its call). */
export async function drained(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
}
