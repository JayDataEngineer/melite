// tests/helpers/tmpTree.ts — THE TMP TREE'S TEARDOWN (the ENOTEMPTY
// flake, cured 2026-11-29 after its second sighting: "macos unit
// re-run green after an ENOTEMPTY teardown flake in
// runs-bench-shapes.spec.ts" on CI and the same rmSync throwing
// `ENOTEMPTY: Directory not empty` in the local walls tier).
//
// A spec's temp tree is removed in `afterEach` while the door under
// test may still be settling — a run landing its last write, a
// watcher flushing, a child's handle closing. `rmSync` walks the tree,
// then rmdir's it, and an entry that APPEARS between those two steps
// makes the rmdir fail ENOTEMPTY: the removal lost a race it was
// always meant to retry. Node retries exactly this window
// (`maxRetries` is documented for EBUSY, EMFILE, ENFILE, ENOTEMPTY
// and EPERM, with `retryDelay` growing each try), but the bare
// `rmSync(dir, { recursive: true, force: true })` — 505 sites when
// this landed — asks for zero retries, so the race surfaces as a red
// gate instead of a slower pass. The retry is BOUNDED: a tree that
// never empties still throws, so a real leak is never swallowed.
import { rmSync } from 'node:fs'

/** The rmSync face the helper calls — injectable so the wall proves
 *  the options reach the filesystem layer. */
export type RemoveSync = (path: string, options: { recursive: true; force: true; maxRetries: number; retryDelay: number }) => void

/** Remove a spec's temp tree, retrying the ENOTEMPTY window a still-
 *  settling door opens.
 *  @param dir the temp tree to remove
 *  @param rm the remover (defaults to rmSync; the wall injects a fake)
 *  @throws whatever the remover throws once the retries are spent */
export function removeTmpTree(dir: string, rm: RemoveSync = rmSync as RemoveSync): void {
  rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 25 })
}
