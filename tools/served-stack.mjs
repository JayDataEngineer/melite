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
 *
 *  THE HOST IS NOT A SEAT (publish run 47446560153, 2026-12-04): the
 *  seed names TWO rows Melite never mints — @deepseek-ai/dsh-base and
 *  @deepseek-ai/dsh-web-app, the host platform's own bundles. They
 *  ship with the installed dsh CLI, and the rehearsal pins them to its
 *  DSH_VERSION itself. Demanding a Melite tarball for them made this
 *  law unsatisfiable the day it landed (no publish ran green from
 *  11-22 to 12-04 — the import crash hid it). A row is covered when the
 *  dist carries it OR the host provides it; hostBundles is the
 *  rehearsal's own pin list, never a second hand-kept roster.
 * @param {string[]} setNames package names present in the dist set
 * @param {string[]} seedBundles bundle rows the served stack seeds
 * @param {string[]} [hostBundles] rows the installed host provides
 * @returns {string[]} seed rows with neither a tarball nor a host pin
 */
export function servedStackGaps (setNames, seedBundles, hostBundles = []) {
  return seedBundles.filter((b) => !setNames.includes(b) && !hostBundles.includes(b))
}
