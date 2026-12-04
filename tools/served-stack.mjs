/** THE SERVED-STACK COVERAGE LAW (receipt-10 dig, 2026-11-22): a
 *  dist set must carry every bundle row the served stack seeds.
 *  The seed moves with the tree; a dist minted before a seat joined
 *  cannot resolve it, dsh skips the row with a warning, and the
 *  dump check only reds after a full container boot. The exact
 *  receipt-10 face: @melite/media-preview joined profile-seed's
 *  bundle list after the October dist was minted, and the 11-14
 *  rehearsal pointed at that stale set. Pure: takes the set's
 *  package names and the seed's bundle list, returns the uncovered
 *  rows — empty means the set covers the stack.
 *
 *  Its own module (2026-12-04, the rc.2 rehearsal burn): the
 *  cold-consumer rehearsal runs in a fresh container with NOTHING
 *  installed, so its static import closure may carry node: builtins
 *  and local files only. This law lived in tools/release-artifacts.mjs,
 *  which loads the tarball scanner and its dev-only dictionaries
 *  (leo-profanity, naughty-words): importing one pure function
 *  dragged the whole mint toolchain in and the rehearsal died with
 *  ERR_MODULE_NOT_FOUND before the npm door. tools/release-artifacts.mjs
 *  re-exports this function — the gates' public surface is unchanged.
 * @param {string[]} setNames package names present in the dist set
 * @param {string[]} seedBundles bundle rows the served stack seeds
 * @returns {string[]} seed rows with no tarball behind them
 */
export function servedStackGaps (setNames, seedBundles) {
  return seedBundles.filter((b) => !setNames.includes(b))
}
