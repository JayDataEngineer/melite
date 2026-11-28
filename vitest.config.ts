import path from 'node:path'
import { tmpdir } from 'node:os'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { effectiveBaseline } from './scripts/coverage-baseline.ts'
import { ESTATE_STORE_SEATED } from './tests/helpers/estate-store-seat.ts'
import { LOADED_WAIT } from './tests/helpers/loaded-wait.ts'
import {
  PROXY_SETUP,
  resolutionFacade,
  rootPath,
  vitestPlugins,
  vitestExecArgv,
} from './vitest.shared.ts'

/**
 * THE ROOT TEST RUNNER (2026-09-11, 1:1 with DSH's vitest.config.ts).
 *
 * DSH law (references/deepseek-harness/docs/testing.md + their root
 * config): ONE root `vitest run` owns every unit spec; specs live in
 * each package's tests dir as spec files plus repository script specs
 * under scripts; the root config declares projects that partition the
 * inventory; every suite forks (file-level process isolation); DOM
 * specs run in a DOM project; no per-package test scripts exist —
 * root vitest is the gate. (2026-09-11: the legacy node:test/bun:test
 * plane was migrated in, ledger §TEST-4.)
 *
 * OUR PARTITION (four projects, disjoint include — same mechanism as
 * DSH's thread-safe/process-bound split, partitioned by lane; one
 * native React universe per DOM project, never two in one):
 *
 *   node  — package unit specs (models DECL + registry HMR, walls
 *           suites, engine/harness/estate tool + composition specs,
 *           card-deck host-routes) + tests/unit cross-cutting specs +
 *           repo script specs. Plain node environment, one fork per
 *           file.
 *   dom   — the browser-surface clients on React 19: the card-view
 *           client (happy-dom, tests/**). Per-project aliases keep
 *           each client's React single-instance. (2026-09-12: the
 *           editor app was deleted — its 226 src/__tests__ specs died
 *           with it; the lane's React universe now pins at the store.)
 *   dom18 — the media sidebar client (React 18, the universe the DSH
 *           shell hosts).
 *   deck  — the card-deck client (jsdom, React 18.3.1: tests/ +
 *           src/client/__tests__). Its own universe: riding `dom`
 *           would force the card-view lane's React 19 aliases onto it
 *           (the dual-React trap).
 *
 * SOURCE PLANE: the resolution facade (SOURCE_PLANE_ALIAS in
 * vitest.shared.ts — melite-tools plus the four estate Typert
 * remotes) points every lib-exporting workspace package at src, and
 * is spread into every project here and every tier config; the
 * standard-decorator plugin (also from vitest.shared.ts, ported from
 * DSH) lowers the estate remotes' `@Remote` standard decorators the
 * raw pipeline cannot parse — the decorator wall fell with it
 * (ledger §TEST-7), so no estate package rides built lib in any
 * vitest lane. The walls suites' direct built-lib imports remain the
 * one BUILT-LIB debt. pnpm store lock (2026-09-11) still blocks
 * vite-tsconfig-paths; the alias table is the same mechanism.
 *
 * No spec is invisible: every .spec.* runs in exactly one project
 * (includes below are disjoint — DOM trees are excluded from node).
 */

// Prints exact `path:line:col` records for every uncovered statement, branch
// path, and function when a file misses the per-file 100% gate — the built-in
// threshold ERRORs name only the file. Absolute path because istanbul-reports
// require()s custom reporters (which is also why the reporter is CJS).
const uncoveredLocationsReporter = fileURLToPath(new URL('./scripts/coverage-uncovered-locations.cjs', import.meta.url))

/** THE BOOT BUDGET, PER PROJECT (see the root comment above).
 *  A vitest project does NOT inherit the root's testTimeout, so the
 *  budget is spread into every project's own config through this
 *  helper. A project added later spreads it too — the budget cannot
 *  be forgotten by omission, which is exactly how it was forgotten
 *  for a year (root-only) and how the pre-commit hook kept bouncing
 *  green trees on 5s timeouts that vanish in isolation.
 *
 *  THE LOAD STRETCH (flake-slowness-wave3, 2026-10-23): under the
 *  coverage gate's loaded pool (MELITE_COVERAGE_SHARED=1 — the same
 *  signal tests/helpers/loaded-wait.ts keys on) the shared dom/node
 *  loops starve past the scoped 30s ceiling — one NEW default-budget
 *  arm hung per full-gate run, each a different victim (the wave's
 *  signature: scheduler starvation, never a slower claim). The
 *  ceiling stretches ×2 at this ONE seat, every project inherits,
 *  and the per-arm LOADED_WAIT multiples keep their relative
 *  meaning (explicit arm timeouts are absolute and untouched). */
const BOOT_POOL_STRETCH = process.env.MELITE_COVERAGE_SHARED === "1" ? 2 : 1;
// THE SLOWER-BOX FLOOR (2026-11-28, push #4's quick-seat starvation):
// the pre-push node seat (tools/hook-walls-leased.mjs) runs the WHOLE
// node project beside the owner's standing load — three boot-heavy
// arms starved past the scoped 30s ceiling in one run (each a
// different victim, the wave3 signature above), while the coverage
// seat passed the same arms at its stretched ceiling. The quick seat
// declares its pool through loaded-wait's slower-box door
// (MELITE_LOADED_WAIT_MS): the default budget follows that door when
// it names a ceiling above the stretched one, so the quick seat, the
// coverage seat and every LOADED_WAIT-keyed arm agree on one budget.
// An unset or lower override changes nothing.
const BOOT_BUDGET = {
  testTimeout: Math.max(30_000 * BOOT_POOL_STRETCH, LOADED_WAIT()),
  hookTimeout: Math.max(30_000 * BOOT_POOL_STRETCH, LOADED_WAIT()),
} as const;

// WIN32-PORTABILITY (2026-11-06, the windows 37-ReferenceError
// class): vitest matches include/exclude against forward-slash paths
// on EVERY os (pathe relative + tinyglobby/fdir —
// matchesTestGlob's relativeId is posix even on win32). An absolute
// row minted by path.join carries backslashes on Windows and matches
// NOTHING there: the dom/deck/gallery projects found zero files
// while the node lane claimed their browser-global specs and died
// (addEventListener/document is not defined). The working relative
// include rows prove the shape that matches on all three OSes — so
// every spec-TREE row stays root-relative posix, derived here from
// the absolute anchors (single source; the anchors keep serving fs
// consumers). A row that is absolute is a wall violation (the
// tree-portability wall judges exactly this).
const treeRow = (abs: string): string =>
  path.relative(import.meta.dirname, abs).replace(/\\/g, '/')

const DECK = rootPath('packages/web/melite-card-deck')
const CARD_VIEW = rootPath('packages/web/melite-card-view')
const THREE_CLIENT = rootPath('packages/web/three-client')
const GALLERY = rootPath('packages/web/infer-gallery')

// The dom-lane clients' spec trees (partitioned out of the node lane).
export const DOM_SPEC_TREES = [
  `${CARD_VIEW}/tests/**/*.spec.{ts,tsx}`,
  `${GALLERY}/tests/**/*.spec.{ts,tsx}`,
  // the viewer client half's specs (the run-card claim + its frames
  // source): the api-gateway client leaf is window-bound, so the
  // composition spec rides the dom lane with the other client trees.
  `${rootPath('packages/web/viewer')}/tests/**/*.spec.{ts,tsx}`,
  // the share door's preview face (media-preview, 2026-11-12): the
  // document-preview registrations + their React bodies — the dom
  // lane's store-pinned React pair.
  `${rootPath('packages/web/media-preview')}/tests/**/*.spec.{ts,tsx}`,
  // THE CARD PACKAGES' OWN CLIENT SPECS (2026-09-12, the
  // composition-root correction): each card's studio registration +
  // adapter live in its package now — its spec rides the dom lane
  // (React 19, the store-pinned pair).
  `${rootPath('packages/video/h3-timeline')}/tests/**/*.spec.{ts,tsx}`,
  `${rootPath('packages/image/mask-studio')}/tests/**/*.spec.{ts,tsx}`,
  `${rootPath('packages/3d/img-to-mesh')}/tests/**/*.spec.{ts,tsx}`,
  // anny's spec tree (stroke 89: the studio specs died with the
  // studio — card.spec.ts + index.spec.ts remain, the node lane's
  // compose/index gates for the form card).
  `${rootPath('packages/3d/anny')}/tests/**/*.spec.{ts,tsx}`,
  // the input-prep studio's client spec (the ANNY-style crop card,
  // 2026-11): same composition-root correction — the studio spec
  // rides dom, the node lane keeps card.spec.ts (*.spec.ts only).
  `${rootPath('packages/image/input-prep')}/tests/**/*.spec.tsx`,
  // the motion studio + client specs (2026-09-16): the motion lane row —
  // same composition-root correction as the trees above (the studio
  // specs ride dom; the node lane keeps motion's *.spec.ts gates).
  `${rootPath('packages/motion/motion')}/tests/**/*.spec.{ts,tsx}`,
  // card-base's own spec tree (hour 14: the mesh stage's decision
  // layer moved here with the component — the preview seam's claim)
  `${rootPath('packages/web/card-base')}/tests/**/*.spec.{ts,tsx}`,
  // the three graph row's own spec tree (the one-row law for 3D):
  // the dual-face marker contract — same universe as card-base's
  // host face, whose pattern it mirrors.
  `${rootPath('packages/web/three-client')}/tests/**/*.spec.{ts,tsx}`,
  // the shared timeline package's DOM specs (the generic-tools
  // stroke 2026-09-17: FilmPlayer moved from h3's kit — its spec
  // rides the dom lane beside it; the package's other specs are
  // plain .ts and stay in the node lane via test/**/*.spec.ts).
  `${rootPath('packages/web-kit/timeline')}/tests/**/*.spec.tsx`,
].map(treeRow)
// The gallery's own tree — React 18, the universe the DSH shell hosts.
export const GALLERY_SPEC_TREES = [`${GALLERY}/tests/**/*.spec.{ts,tsx}`].map(treeRow)
// The deck's own trees — React 18.3.1, the universe the DSH shell hosts
// for this client (its vitest.config pins jsdom + no aliases: pnpm
// isolation supplies the single React). Riding `dom` would force the
// card-view lane's React 19 aliases onto it (the dual-React trap — an element
// built by 19 rendered by 18), so the deck gets its own universe like
// the gallery. The deck's specs live under test/ (singular — the
// item-8 verifier caught the old plural glob collecting nothing).
export const DECK_SPEC_TREES = [`${DECK}/tests/**/*.spec.{ts,tsx}`].map(treeRow)
const DOM19_SPEC_TREES = DOM_SPEC_TREES.filter((t) => !GALLERY_SPEC_TREES.includes(t))

// THE /TMP OWNERSHIP NET (stroke 13, 2026-09-14): suites mkdtemp
// under tmpdir(); the global sweep reclaims pre-run trees at teardown
// so iterate-run-fix loops can never accumulate a million inodes
// again (tests/helpers/global-sweep.ts owns the prefix table).
// CONFIG-ROOT-ABSOLUTE (2026-09-29, the per-package run fix): a bare
// relative join resolves against the INVOKING cwd, so `vitest run`
// from inside a package (pnpm --filter X exec vitest) looked for
// <pkg>/tests/global-sweep.ts and died with ERR_LOAD_URL before a
// single spec loaded — per-package runs were impossible. Resolved
// against THIS config file, the sweep is found from any cwd.
const TMP_SWEEP = fileURLToPath(new URL('./tests/helpers/global-sweep.ts', import.meta.url))

export default defineConfig({
  // THE BOOT BUDGET (2026-10-10; CORRECTED 2026-09-28): many suites
  // here mount the real card/model registry — a boot, not a pure
  // function — and the 5s default was sized for the latter. Under a
  // full-suite run (372 files compiling at once, and the pre-commit
  // hook running the whole node project) those boots overrun it and
  // the suite reported timeouts that vanish when the same file runs
  // alone: a wall that fails only under load is worse than no wall,
  // because it trains the reader to re-run instead of read.
  //
  // THE CORRECTION, and it matters: this budget was set HERE, at the
  // root, for a year of commits — and a vitest PROJECT does not
  // inherit the root's testTimeout. Every project below started from
  // the 5s default anyway, which is why the hook kept bouncing green
  // trees on "Test timed out in 5000ms" and the lesson was misread as
  // flakiness. The budget is applied to each project below, through
  // the shared helper, so it is inherited by every one of them (and by
  // any project added later — a new project cannot forget it).
  //
  // 30s is the honest budget for a boot; nothing here takes 30s to
  // fail, and nothing here should be re-run instead of read. Under
  // the gate's loaded pool the BOOT_BUDGET stretch above carries the
  // same law into every project below. (A root-level testTimeout is
  // not a vite user config key — the copy that sat here typed red in
  // the walls face and read nothing; removed 2026-11-28.)
  test: {
    projects: [
      {
        plugins: vitestPlugins(),
        ...BOOT_BUDGET,
        resolve: {
          alias: { ...resolutionFacade() },
        },
        test: {
          // the boot budget, INSIDE the project's own test block — a
          // project root that also carries a `test:` field is read from
          // THAT field, so a root-level copy is decoration
          testTimeout: BOOT_BUDGET.testTimeout,
          hookTimeout: BOOT_BUDGET.hookTimeout,
          name: 'node',
          globalSetup: [TMP_SWEEP],
          environment: 'node',
          pool: 'forks',
          execArgv: vitestExecArgv,
          // li-m (the lazy-boot law): models no longer boot at import
          // (the top-level await's deadlock class bricked the
          // estate boot) — the node project's setup awaits the
          // shared boot ONCE per worker, exactly like the estate's
          // cardsRegistry does at its compose seat.
          setupFiles: [PROXY_SETUP],
          // THE ONE-ROW LAW: web-kit's client-plane stores (catalog
          // contract stores) import the card-base ROOT, whose chrome
          // face reaches dsh-client-ui-primitives' .module.css — the
          // same inline the dom/deck projects carry, else node's raw
          // require dies on the css extension.
          server: {
            deps: {
              inline: [/@deepseek-ai\/dsh-client-ui-primitives/],
            },
          },
          include: [
            'packages/*/*/tests/**/*.spec.ts',
            // Singular test/ dirs (melite-tools, card-deck host-routes).
            'packages/*/*/tests/**/*.spec.ts',
            'tests/unit/**/*.spec.ts',
            'scripts/**/*.spec.ts',
            'tests/walls/ts/suites/**/*.spec.ts',
            // The 3088 lane harness's analyst walls (tests/lane/): the
            // fixture proof behind the live lane spec's analysis.
            'tests/lane/**/*.spec.ts',
            // THE TYPECHECK LANE SPLIT (flake-slowness-wave2 C2): the
            // two full-estate tsc suites left the node project for
            // their own project below — the walker runs that lane
            // CONCURRENTLY with the main gate (CLI --exclude cannot
            // override a project include; the split lives here).
            // THE ROWS LIVE IN exclude, NOT as `!` negations here (E5,
            // 2026-10-17): vitest 4 splices every project's test
            // `include` array verbatim into coverage.exclude (dist
            // chunks/coverage.DM_a_rWm.js, "Add hard-coded default
            // coverage exclusions... cannot be overridden by user
            // config"), and picomatch's ignore there reads a leading
            // `!` as a pattern NEGATION — each row then claims every
            // path that is not its literal target. With the negations
            // in include, coverage.exclude claimed all 500+ src files,
            // every coverage run collected ZERO rows, the per-file
            // floors judged the empty map vacuously green, and the
            // gate exited 0 at 0%. Audit:
            // dev_docs/audits/journey/e5-coverage-pool-merge-2026-10-17.md
          ],
          exclude: [
            ...DOM_SPEC_TREES,
            ...DECK_SPEC_TREES,
            // the walls tier moved to its own pool project (C5,
            // 2026-11-07): one plain tree row excludes it from the
            // node lane and reaches coverage.exclude as a literal,
            // non-negated glob that claims exactly the tree (the E5
            // negation law below). The typecheck pair ride inside
            // the tree row; their 2026-10-17 named rows retire with
            // the tier's move.
            'tests/walls/ts/suites/**/*.spec.ts',
            '**/*.e2e.ts',
            '**/*.expected.e2e.ts',
            '**/*.snapshot.ts',
            '**/*.bench.ts',
          ],
        },
      },
      {
        // THE TYPECHECK LANE (flake-slowness-wave2 C2, 2026-11-06):
        // the two full-estate tsc suites (~96s of serial tsc) rode
        // the node project's critical path while the gate's forks
        // idled. The lane is its own project so the walker can run
        // it in a SEPARATE vitest process concurrently with the
        // main gate: `vitest run --project typecheck-lane` (never
        // with --coverage — coverage invocations stay serial; two
        // concurrent coverage runs share coverage/.tmp and the
        // second deletes the first's tmp tree mid-merge).
        plugins: vitestPlugins(),
        ...BOOT_BUDGET,
        resolve: {
          alias: { ...resolutionFacade() },
        },
        test: {
          testTimeout: BOOT_BUDGET.testTimeout,
          hookTimeout: BOOT_BUDGET.hookTimeout,
          name: 'typecheck-lane',
          globalSetup: [TMP_SWEEP],
          environment: 'node',
          pool: 'forks',
          execArgv: vitestExecArgv,
          setupFiles: [PROXY_SETUP],
          include: [
            'tests/walls/ts/suites/typecheck-gate.spec.ts',
            'tests/walls/ts/suites/models-lib-sync.spec.ts',
          ],
        },
      },
      {
        // THE WALLS POOL (flake-slowness-wave2 C5, 2026-11-07): the
        // rest of the walls tier (estate, gates, wiring, census,
        // contract rows) leaves the node project for its own project
        // so the walker can run it as a THIRD concurrent lane.
        // maxWorkers caps the fan-out at 4: the suites are
        // spawn-heavy on a 24-core host already shared with the main
        // gate and the typecheck lane.
        // ISOLATION STAYS ON (empirical, 2026-11-07): a first cut
        // ran isolate:false and flaked 5 tests across 4 files on the
        // very first full pool pass (mod-liveness.spec.ts:415 — a
        // mid-flight engines read answered the post-drop doc), then
        // passed clean on the immediate rerun. The 2026-11-07 survey
        // found zero env-mutating suites, so the bleed is module-
        // level singleton state (registries, caches, stubs) shared
        // across the ~32 files each reused worker carries — timing-
        // dependent, not nameable per-suite today. Per-file fork
        // isolation is what the tier had in the node project; the
        // pool keeps it and still wins the split (the tier stops
        // competing with the 500-file main pool and the lane).
        // THE ISOLATION-SURVEY RULE: a suite may ride this pool only
        // while it never mutates its worker — no process.env writes,
        // no process.chdir, no globalThis writes, no process.exit,
        // no @vitest-environment pragma. The 2026-11-07 survey
        // (grep over tests/walls/ts/suites for those classes) found
        // zero offenders: the only env reads are
        // MELITE_TIER_DELEGATED (typecheck-gate.spec.ts:129,
        // wiring-roots.spec.ts:91). The excluded-by-name slot below
        // is where the first offender is re-homed — named here and
        // moved to an isolated include, exactly as the typecheck
        // pair was — never left in the pool.
        plugins: vitestPlugins(),
        ...BOOT_BUDGET,
        resolve: {
          alias: { ...resolutionFacade() },
        },
        test: {
          testTimeout: BOOT_BUDGET.testTimeout,
          hookTimeout: BOOT_BUDGET.hookTimeout,
          name: 'walls',
          globalSetup: [TMP_SWEEP],
          environment: 'node',
          pool: 'forks',
          execArgv: vitestExecArgv,
          setupFiles: [PROXY_SETUP],
          // THE ONE-ROW LAW (see the node project above): the walls'
          // wiring/census suites reach the card-base ROOT whose chrome
          // face imports the primitives' .module.css — same inline or
          // node's raw require dies on the css extension.
          server: {
            deps: {
              inline: [/@deepseek-ai\/dsh-client-ui-primitives/],
            },
          },
          maxWorkers: 4,
          // ITS OWN GROUP (vitest 4 groupSpecs): two projects at the
          // same sequence.groupOrder may not differ in maxWorkers —
          // this pool's cap of 4 vs the default elsewhere refused
          // every unfiltered `vitest run` (the battery's fleet seat)
          // at the scheduler, before any test imported. Group 1
          // orders the pool after group 0 in that run; per-project
          // processes (`--project walls`) compare nothing.
          sequence: { groupOrder: 1 },
          include: ['tests/walls/ts/suites/**/*.spec.ts'],
          exclude: [
            // the typecheck lane's two full-estate tsc suites — the
            // lane project above owns them (a file matching two
            // projects' includes runs twice)
            'tests/walls/ts/suites/typecheck-gate.spec.ts',
            'tests/walls/ts/suites/models-lib-sync.spec.ts',
            // THE ENV-SPAWNER SLOT — empty today (survey above):
            // the first worker-mutating suite is named here and
            // re-homed to an isolated include.
          ],
        },
      },
      {
        plugins: vitestPlugins(),
        ...BOOT_BUDGET,
        resolve: {
          alias: {
            ...resolutionFacade(),
            // 2026-09-12: the dom universe re-homed from the deleted
            // editor app. React pins at the STORE's matched 19 pair
            // (ONE react for the lane — the dual-React trap), icons
            // and three ride the card-view client's resolution.
            // DERIVED, NOT LITERAL (2026-09-29, the dangling-alias
            // kill): these rows were hardcoded to react@19.2.8 store
            // dirs, and the bump to 19.3.0 left every dom spec file
            // importing react dead at load ("Failed to resolve
            // import \"react\"") — a wall that fails wholesale the
            // moment the lockfile moves. The store copy is resolved
            // from the STUDIO HOST's own link, so the lane rides
            // whatever pnpm actually installed.
            react: realpathSync(path.join(CARD_VIEW, 'node_modules/react')),
            'react-dom': realpathSync(path.join(CARD_VIEW, 'node_modules/react-dom')),
            // the react-dom CLIENT subpath (2026-09-16): motion-motion
            // pins its own React 18 tree, so a bare react-dom/client
            // import escapes the exact-match alias and lands on the
            // nested 18 copy (dual-React trap). The studio host
            // (card-view) is React 19 — the lane pins it at the same
            // 19 copy as its parent (motion specs render through the
            // aliased copy directly; see the motion tests harness).
            'react-dom/client': path.join(realpathSync(path.join(CARD_VIEW, 'node_modules/react-dom')), 'client'),
            'react/jsx-runtime': path.join(realpathSync(path.join(CARD_VIEW, 'node_modules/react')), 'jsx-runtime'),
            // anser: the atoms' rc.2 dist imports this undeclared
            // transitive (editor's tree used to supply it). Pinned at
            // the store copy like the React pair.
            anser: rootPath('node_modules/anser'),
            // simple-icons (2026-09-29, the anser class): the
            // 0.2.0-rc.1 primitives' lib imports it straight from
            // `simple-icons` but the published manifest carries it in
            // devDependencies only, so the store package ships
            // without it and every node-side import of the primitives
            // died at load ("Failed to resolve import"). Root devDep
            // at upstream's own 16.31.0; alias pins the hoisted root
            // path like the React pair.
            'simple-icons': rootPath('node_modules/simple-icons'),
            // shiki: the atoms' rc.2 dist imports these undeclared
            // transitives. 2026-09-14: they are ROOT devDeps now (the
            // editor's orphaned store dirs were untracked truth — a
            // clean reinstall vaporized them); aliases point at the
            // stable hoisted root paths, no .pnpm instance guessing.
            'shiki/core': rootPath('node_modules/shiki/dist/core.mjs'),
            'shiki/engine/javascript': rootPath('node_modules/shiki/dist/engine-javascript.mjs'),
            shiki: rootPath('node_modules/shiki'),
            '@shikijs/langs/c': rootPath('node_modules/@shikijs/langs/dist/c.mjs'),
            '@shikijs/langs/cpp': rootPath('node_modules/@shikijs/langs/dist/cpp.mjs'),
            '@shikijs/langs/csharp': rootPath('node_modules/@shikijs/langs/dist/csharp.mjs'),
            '@shikijs/langs/css': rootPath('node_modules/@shikijs/langs/dist/css.mjs'),
            '@shikijs/langs/go': rootPath('node_modules/@shikijs/langs/dist/go.mjs'),
            '@shikijs/langs/html': rootPath('node_modules/@shikijs/langs/dist/html.mjs'),
            '@shikijs/langs/ini': rootPath('node_modules/@shikijs/langs/dist/ini.mjs'),
            '@shikijs/langs/java': rootPath('node_modules/@shikijs/langs/dist/java.mjs'),
            '@shikijs/langs/json': rootPath('node_modules/@shikijs/langs/dist/json.mjs'),
            '@shikijs/langs/kotlin': rootPath('node_modules/@shikijs/langs/dist/kotlin.mjs'),
            '@shikijs/langs/less': rootPath('node_modules/@shikijs/langs/dist/less.mjs'),
            '@shikijs/langs/lua': rootPath('node_modules/@shikijs/langs/dist/lua.mjs'),
            '@shikijs/langs/markdown': rootPath('node_modules/@shikijs/langs/dist/markdown.mjs'),
            '@shikijs/langs/mdx': rootPath('node_modules/@shikijs/langs/dist/mdx.mjs'),
            '@shikijs/langs/php': rootPath('node_modules/@shikijs/langs/dist/php.mjs'),
            '@shikijs/langs/python': rootPath('node_modules/@shikijs/langs/dist/python.mjs'),
            '@shikijs/langs/ruby': rootPath('node_modules/@shikijs/langs/dist/ruby.mjs'),
            '@shikijs/langs/rust': rootPath('node_modules/@shikijs/langs/dist/rust.mjs'),
            '@shikijs/langs/scss': rootPath('node_modules/@shikijs/langs/dist/scss.mjs'),
            '@shikijs/langs/shellscript': rootPath('node_modules/@shikijs/langs/dist/shellscript.mjs'),
            '@shikijs/langs/sql': rootPath('node_modules/@shikijs/langs/dist/sql.mjs'),
            '@shikijs/langs/swift': rootPath('node_modules/@shikijs/langs/dist/swift.mjs'),
            '@shikijs/langs/toml': rootPath('node_modules/@shikijs/langs/dist/toml.mjs'),
            '@shikijs/langs/typescript': rootPath('node_modules/@shikijs/langs/dist/typescript.mjs'),
            '@shikijs/langs/xml': rootPath('node_modules/@shikijs/langs/dist/xml.mjs'),
            '@shikijs/langs/yaml': rootPath('node_modules/@shikijs/langs/dist/yaml.mjs'),
            katex: rootPath('node_modules/katex'),
            'mdast-util-from-markdown': rootPath('node_modules/mdast-util-from-markdown'),
            'mdast-util-gfm': rootPath('node_modules/mdast-util-gfm'),
            'mdast-util-math': rootPath('node_modules/mdast-util-math'),
            'micromark-core-commonmark': rootPath('node_modules/micromark-core-commonmark'),
            'micromark-extension-gfm': rootPath('node_modules/micromark-extension-gfm'),
            'micromark-extension-math': rootPath('node_modules/micromark-extension-math'),
            'micromark-factory-space': rootPath('node_modules/micromark-factory-space'),
            'micromark-util-character': rootPath('node_modules/micromark-util-character'),
            'micromark-util-classify-character': rootPath('node_modules/micromark-util-classify-character'),
            'micromark-util-sanitize-uri': rootPath('node_modules/micromark-util-sanitize-uri'),
            'micromark-util-symbol': rootPath('node_modules/micromark-util-symbol'),
            // The gateway's client face is a module-loader artifact
            // (window.__ModuleLoader__.load — it only executes inside
            // the DSH web shell). The browser bundle externalizes it
            // through the manifest dsh.client.external seam; specs
            // resolve this stand-in carrying the one runtime value
            // cards-resource.ts imports (RemoteStreamCarrierError).
            // Types come from the real package at typecheck time.
            '@deepseek-ai/dsh-api-gateway/client': rootPath('packages/web/melite-card-view/tests/fixtures/gateway-client.ts'),
            'lucide-react': path.join(CARD_VIEW, 'node_modules/lucide-react'),
            // THE ONE-ROW LAW FOR 3D: nothing under this project's
            // trees imports a bare three specifier anymore — every
            // 3D seat routes through @melite/three-client/client
            // (SOURCE_PLANE_ALIAS maps it to the row's src). The
            // row's own src imports three, and its resolution rides
            // the ROW's declared link (derived, not literal — the
            // row's node_modules always carries the single copy).
            'three/addons': path.join(THREE_CLIENT, 'node_modules/three/examples/jsm'),
            'three/examples': path.join(THREE_CLIENT, 'node_modules/three/examples'),
            three: path.join(THREE_CLIENT, 'node_modules/three')
          },
        },
        test: {
          // the boot budget, INSIDE the project's own test block — a
          // project root that also carries a `test:` field is read from
          // THAT field, so a root-level copy is decoration
          testTimeout: BOOT_BUDGET.testTimeout,
          hookTimeout: BOOT_BUDGET.hookTimeout,
          name: 'dom',
          globalSetup: [TMP_SWEEP],
          environment: 'happy-dom',
          pool: 'forks',
          execArgv: vitestExecArgv,
          setupFiles: [PROXY_SETUP, path.join(CARD_VIEW, 'tests/setup.ts')],
          globals: true,
          css: false,
          include: DOM19_SPEC_TREES,
          exclude: ['**/*.e2e.ts', '**/*.expected.e2e.ts', '**/*.snapshot.ts'],
          server: {
            deps: {
              inline: [/@deepseek-ai\/dsh-client-ui-primitives/],
            },
          },
        },
      },
      {
        plugins: vitestPlugins(),
        ...BOOT_BUDGET,
        resolve: {
          alias: {
            ...resolutionFacade(),
            react: path.join(GALLERY, 'node_modules/react'),
            'react-dom': path.join(GALLERY, 'node_modules/react-dom'),
            'react/jsx-runtime': path.join(GALLERY, 'node_modules/react/jsx-runtime'),
            // anser: the atoms' rc.2 dist imports this undeclared
            // transitive (editor's tree used to supply it). Pinned at
            // the store copy like the React pair.
            anser: rootPath('node_modules/anser'),
            // shiki: the atoms' rc.2 dist imports these undeclared
            // transitives (the editor's tree used to supply them).
            'shiki/core': rootPath('node_modules/shiki/dist/core.mjs'),
            'shiki/engine/javascript': rootPath('node_modules/shiki/dist/engine-javascript.mjs'),
            shiki: rootPath('node_modules/shiki'),
            '@shikijs/langs/c': rootPath('node_modules/@shikijs/langs/dist/c.mjs'),
            '@shikijs/langs/cpp': rootPath('node_modules/@shikijs/langs/dist/cpp.mjs'),
            '@shikijs/langs/csharp': rootPath('node_modules/@shikijs/langs/dist/csharp.mjs'),
            '@shikijs/langs/css': rootPath('node_modules/@shikijs/langs/dist/css.mjs'),
            '@shikijs/langs/go': rootPath('node_modules/@shikijs/langs/dist/go.mjs'),
            '@shikijs/langs/html': rootPath('node_modules/@shikijs/langs/dist/html.mjs'),
            '@shikijs/langs/ini': rootPath('node_modules/@shikijs/langs/dist/ini.mjs'),
            '@shikijs/langs/java': rootPath('node_modules/@shikijs/langs/dist/java.mjs'),
            '@shikijs/langs/json': rootPath('node_modules/@shikijs/langs/dist/json.mjs'),
            '@shikijs/langs/kotlin': rootPath('node_modules/@shikijs/langs/dist/kotlin.mjs'),
            '@shikijs/langs/less': rootPath('node_modules/@shikijs/langs/dist/less.mjs'),
            '@shikijs/langs/lua': rootPath('node_modules/@shikijs/langs/dist/lua.mjs'),
            '@shikijs/langs/markdown': rootPath('node_modules/@shikijs/langs/dist/markdown.mjs'),
            '@shikijs/langs/mdx': rootPath('node_modules/@shikijs/langs/dist/mdx.mjs'),
            '@shikijs/langs/php': rootPath('node_modules/@shikijs/langs/dist/php.mjs'),
            '@shikijs/langs/python': rootPath('node_modules/@shikijs/langs/dist/python.mjs'),
            '@shikijs/langs/ruby': rootPath('node_modules/@shikijs/langs/dist/ruby.mjs'),
            '@shikijs/langs/rust': rootPath('node_modules/@shikijs/langs/dist/rust.mjs'),
            '@shikijs/langs/scss': rootPath('node_modules/@shikijs/langs/dist/scss.mjs'),
            '@shikijs/langs/shellscript': rootPath('node_modules/@shikijs/langs/dist/shellscript.mjs'),
            '@shikijs/langs/sql': rootPath('node_modules/@shikijs/langs/dist/sql.mjs'),
            '@shikijs/langs/swift': rootPath('node_modules/@shikijs/langs/dist/swift.mjs'),
            '@shikijs/langs/toml': rootPath('node_modules/@shikijs/langs/dist/toml.mjs'),
            '@shikijs/langs/typescript': rootPath('node_modules/@shikijs/langs/dist/typescript.mjs'),
            '@shikijs/langs/xml': rootPath('node_modules/@shikijs/langs/dist/xml.mjs'),
            '@shikijs/langs/yaml': rootPath('node_modules/@shikijs/langs/dist/yaml.mjs'),
            katex: rootPath('node_modules/katex'),
            'mdast-util-from-markdown': rootPath('node_modules/mdast-util-from-markdown'),
            'mdast-util-gfm': rootPath('node_modules/mdast-util-gfm'),
            'mdast-util-math': rootPath('node_modules/mdast-util-math'),
            'micromark-core-commonmark': rootPath('node_modules/micromark-core-commonmark'),
            'micromark-extension-gfm': rootPath('node_modules/micromark-extension-gfm'),
            'micromark-extension-math': rootPath('node_modules/micromark-extension-math'),
            'micromark-factory-space': rootPath('node_modules/micromark-factory-space'),
            'micromark-util-character': rootPath('node_modules/micromark-util-character'),
            'micromark-util-classify-character': rootPath('node_modules/micromark-util-classify-character'),
            'micromark-util-sanitize-uri': rootPath('node_modules/micromark-util-sanitize-uri'),
            'micromark-util-symbol': rootPath('node_modules/micromark-util-symbol'),
          },
        },
        test: {
          // the boot budget, INSIDE the project's own test block — a
          // project root that also carries a `test:` field is read from
          // THAT field, so a root-level copy is decoration
          testTimeout: BOOT_BUDGET.testTimeout,
          hookTimeout: BOOT_BUDGET.hookTimeout,
          name: 'dom18',
          globalSetup: [TMP_SWEEP],
          environment: 'jsdom',
          pool: 'forks',
          execArgv: vitestExecArgv,
          // the lane's DOM-observer seat (li-bp's dom-lane repair):
          // the DSH Tooltip primitive instantiates ResizeObserver on
          // open — jsdom ships none, so the wand's focus test was a
          // latent red behind the dead load. Same honest shapes
          // card-view's setup documents.
          setupFiles: [PROXY_SETUP, `${GALLERY}/tests/setup.ts`],
          css: false,
          include: GALLERY_SPEC_TREES,
          exclude: ['**/*.e2e.ts', '**/*.expected.e2e.ts', '**/*.snapshot.ts'],
          server: {
            deps: {
              inline: [/@deepseek-ai\/dsh-client-ui-primitives/],
            },
          },
        },
      },
      {
        plugins: vitestPlugins(),
        ...BOOT_BUDGET,
        resolve: {
          alias: {
            ...resolutionFacade(),
            react: path.join(DECK, 'node_modules/react'),
            'react-dom': path.join(DECK, 'node_modules/react-dom'),
            'react/jsx-runtime': path.join(DECK, 'node_modules/react/jsx-runtime'),
          },
        },
        test: {
          // the boot budget, INSIDE the project's own test block — a
          // project root that also carries a `test:` field is read from
          // THAT field, so a root-level copy is decoration
          testTimeout: BOOT_BUDGET.testTimeout,
          hookTimeout: BOOT_BUDGET.hookTimeout,
          name: 'deck',
          globalSetup: [TMP_SWEEP],
          environment: 'jsdom',
          pool: 'forks',
          execArgv: vitestExecArgv,
          // the deck's DOM-observer seat: jsdom ships no matchMedia and
          // the DSH Tooltip/Menu hover gates read it (2026-11-19).
          setupFiles: [PROXY_SETUP, path.join(DECK, 'tests/setup.ts')],
          css: false,
          include: DECK_SPEC_TREES,
          exclude: ['**/*.e2e.ts', '**/*.expected.e2e.ts', '**/*.snapshot.ts'],
          server: {
            deps: {
              inline: [/@deepseek-ai\/dsh-client-ui-primitives/],
            },
          },
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['packages/*/*/src/**/*.{ts,tsx}'],
      exclude: [
        // Declaration-only files carry no executable statements — the
        // src-plane typert twins and the css-modules declarations are
        // typecheck-proven (the walls tier), never coverage-proven.
        'packages/*/*/src/**/*.d.ts',
        // GUI-debt exemptions (ledger §TEST-2). The .test.ts→.spec.ts
        // migration is DONE (2026-09-11, §TEST-4) — these trees run
        // under root vitest now but are not yet at per-file 100%, so
        // they stay exempt while the gate expands incrementally. The
        // gated set (models DECL index.ts) stays under the gate below.
        // web (stroke 77 — the GUI-debt gate expansion): the blanket
        // row is GONE; the burn-down restored every web file to
        // per-file 100 except these NAMED residuals (proofs at the
        // sites / in the burn-down reports): the two WebGL stage
        // mounts, the view tree's induction/timing arms, the
        // gallery/deck drift arms, the one type-required ?? branch,
        // and the vacuous invariant (zero statements).
        'packages/web/card-base/src/glb-stage.tsx',
        'packages/web/card-base/src/stage3d.ts',
        'packages/web/melite-card-view/src/client/CardsTab.tsx',
        // FlowCards.tsx: the row prune + voice law is owned by row-law.spec.tsx
        // (the vanish-branch firing arm + the same-words re-arm — audit-followups M2;
        // the exemption is the coverage residual, never the law — D4 annotated 2026-11-06).
        'packages/web/melite-card-view/src/client/FlowCards.tsx',
        'packages/web/melite-card-view/src/client/zoom.tsx',
        'packages/web/melite-card-view/src/client/draft.ts',
        'packages/web/infer-gallery/src/client/MediaPanel.tsx',
        'packages/web/infer-gallery/src/index.ts',
        'packages/web/melite-card-deck/src/client/assets-tab.tsx',
        // §TEST-20 CLOSED (2026-09-15, strokes 70-73): the 26-file
        // estate-plane triage is BURNED DOWN — every file restored
        // to per-file 100x4 with honest behavioral arms (the ledger
        // rows carry the proofs). One permanent exemption remains,
        // documented below (loadPlane's prod-only degrade catch).
        // vendored (Layer C law: not ours to test) — the WHOLE vendor
        // tree rides one glob (S1's cure, 2026-10-14): the two literal
        // entries below used to gate only themselves, leaving the
        // sibling vendor files held by vacuous 0/0/0/0 rows. The glob
        // ungates every vendored src at once and stays true when a new
        // vendor package lands.
        'packages/vendor/**/*',
                // card compose/kit fallback branches:
                                        // cordis service-plane error arms (api failures, enhance
        // fallbacks, spec sweeps):
        // the estate HTTP plane's rare-error arms:
                                // registry/sweep branches:
                // PERMANENT EXEMPTION (2026-09-15, stroke 73 — the ledger
        // owns the exempt debt): loadPlane.ts:294-297 is a REAL prod
        // degrade (engine down AND card plane never booted →
        // theService() throws → pack_hints [] instead of a load
        // crash) that NO test process can reach: the package index's
        // top-level `await cascadeInit` boots the card plane before
        // any spec body runs and exports no reset. Deleting the
        // catch would remove the degrade; mocking is forbidden.
        // Everything else in the file is covered (98.72/100/95.65/99.24).
        'packages/harness/estate-queue/src/loadPlane.ts',
        // the door sweep's rare failure paths (form-spec/doors arms
        // added strokes 66-69 are pinned; the pre-existing arms ride
        // this triage):
                                                                        // web-kit closed (2026-09-12, §TEST-17): every gateable file
        // at per-file 100 — catalog/contracts/formats/slots/timeline
        // planes + the five node-safe ui helpers. The ui/slots/
        // timeline trees measured 100x4 in the stroke-77 lifted
        // census (the dom specs already cover them) — their rows are
        // TRIMMED, the gate owns them now. ONE file stays named:
        // the WebGL snapshot renderer (renderSnapshot.ts).
        'packages/web-kit/formats/src/renderSnapshot.ts',
        // engines closed (2026-09-12, §TEST-15): every file at
        // per-file 100 — the card/pack/flavor/verb plane, the models
        // DECL service (interlock/facts/addresses/cascade), the
        // engine-IO transport (stub-server battery), catalog/params/
        // supervisor/carddefs. TWO files stay exempt, named: cli.ts +
        // dump-registry.ts — process-boundary modules (self-execute
        // on load AND call process.exit) covered by green subprocess
        // batteries, invisible to the v8 provider by construction
        // (same named-file precedent as mask-studio's agents/tools).
        'packages/engines/comfyui-cordis/src/cli.ts',
        'packages/engines/comfyui-cordis/src/dump-registry.ts',
        // harness closed (2026-09-12, §TEST-16): every file at
        // per-file 100 — the queue core + runs registry/validate/
        // start/list planes + cards/flows/skill/load/manage planes +
        // registries + rails + service/index/resurrect seams. No
        // process-boundary files in the tree: the exemption row is
        // GONE, nothing replaces it.
        // The estate tree is FULLY gated (2026-09-11, §TEST-8 grew it
        // to manage/media/runs + drafts index/spec/store/remote; §TEST-9
        // closed the last file-exempt — the drafts bench engine — at
        // per-file 100 via its package-local spec). No estate rows
        // remain here.
        // 3d closed (2026-09-12, §TEST-10): every TS logic file at
        // per-file 100 (card compose gates + the clothing-placement
        // tool face). The STUDIOS stayed GUI-debt until stroke 89
        // (2026-09-17): anny's studio + client faces are DELETED —
        // the card is a schema form through the base constructor;
        // img-to-mesh's studio remains the tree's one carve-out.
        // audio closed (2026-09-12, §TEST-11): every file at per-file
        // 100x4 — the four card compose gates + the three tool faces
        // (executor batteries) + the index apply arms. No studios in
        // the tree: the exemption row is GONE, nothing replaces it.
        // image closed (2026-09-12, §TEST-14): seven card compose
        // gates (incl. image-edit's 19 firing refusals + the
        // upscale estate-file contract), the image-gen and image-edit
        // tool batteries, the dead-lane agents bundle. mask-studio's
        // agents/tools.ts exemption died with the file (GT-08, the
        // round-5 gate audit: the row named a deleted path, an
        // exclusion that excluded nothing).
        // + the studios (src/ui/** — 28 files) stay GUI-debt: DOM,
        // the dom project's territory, same carve-out as the web tree.
        // image (stroke 77): mask-studio's paint-leaf face +
        // paintInk's panels/canvas/controls/helpers/
        // slot ride the gate at 100; ONE residual stays named.
        // motion studio CLOSED (2026-09-16, motion lane): the studio
        // (src/ui/** — kit + every helper ride the gate at 100; the
        // 2.1k-line component + the export dialog stay NAMED below
        // — WebGL live-ctx / rigged-GLB / unmount-timing arms, the
        // per-arm proofs live in the stroke-77 burn-down report).
        // + the card packages' CLIENT faces (src/client/** — the
        // ported studio registration + tenants, 2026-09-12): DOM
        // territory, the dom project's specs exercise them; per-file
        // 100 is the HOST plane's gate (card.ts/index.ts stay gated —
        // the seat-probe + lane-gate laws are pinned by unit tests).
        // glb-viewport's WebGL mount is jsdom-impossible by nature.
        // the card packages' CLIENT faces (stroke 77): h3/anny/
        // img-to-mesh/card-view clients ride the gate at 100 (the
        // view client unblocked by the drafts remote-subpath alias);
        // TWO residuals stay named.
        'packages/motion/motion/src/client/index.ts',
        // video CLOSED (stroke 77): the h3 studio tree rides the
        // gate at per-file 100 (342 tests, h3-timeline/tests/studio-*)
        // — the blanket row is GONE, nothing replaces it.
        'packages/motion/motion/src/ui/studio/component.tsx',
        'packages/motion/motion/src/ui/studio/MotionExportDialog.tsx',
        // Types-only files carry no executable code.
        'packages/*/*/src/types.ts',
        // The z-image family has no mods dir (absent ≡ empty) — its
        // index.ts carries the same DECL + family shape as every other
        // family and is covered by the same HMR spec; keep it gated
        // (do NOT exempt). This comment records the deliberate non-exempt.
      ],
      // THE PER-FILE BASELINE (2026-10-12, the gate's tree debt).
      // The four global metric keys are GONE on purpose: vitest's
      // global threshold set covers every collected file EVEN IF a
      // glob row also matches it, so a global 100 can never be
      // relaxed by a per-file floor — it would simply re-fail every
      // baselined file. scripts/coverage-baseline.ts therefore
      // carries one row per gated file at its MEASURED number (86
      // files below 100, 212 threshold errors, measured on
      // 00c4615d), which keeps every gated file checked, makes a
      // coverage drop fail, and lets a too-high floor announce
      // itself. The ratchet law lives with the table.
      thresholds: {
        perFile: true,
        // THE NULL FLOOR LAW (flake item 5, 2026-10-26): a null floor
        // spells "zero paths on this metric" — istanbul judges pct
        // 100 vacuously at total 0, so a numeric threshold there
        // would enforce a lie against nothing. Null metrics are
        // EXCLUDED from the istanbul spread and judged by the regen's
        // classification law instead (a null floor whose metric
        // later carries >0 paths refuses the regen).
        //
        // THE SEAT FACE (2026-11-09): the floors ride
        // effectiveBaseline(ESTATE_STORE_SEATED) — the dev battery
        // judges the pinned seated table; a store-absent pool (CI)
        // judges the same table with the unseated overlay riding on
        // top, because the store-seated arms (the 2026-11-05 guard
        // design) fire only where the estate's model store lives.
        // The overlay's law lives with its table in
        // scripts/coverage-baseline.ts.
        ...Object.fromEntries(Object.entries(effectiveBaseline(ESTATE_STORE_SEATED)).map(([glob, row]) => [
          glob,
          Object.fromEntries(Object.entries(row).filter(([, floor]) => floor !== null)),
        ])),
      },
      // THE COVERAGE RUN ISOLATION (E5, 2026-10-17 — the vitest.config
      // typecheck-lane comment's "second deletes the first's tmp tree
      // mid-merge" disease, gate17/gate18): vitest 4 stages every run's
      // raw v8 records in <coverage.reportsDirectory>/.tmp — one FIXED,
      // unsalted path (only --shard salts it) — rm -rf's the WHOLE
      // reportsDirectory at run start (coverage.clean) and the tmp tree
      // after the merge. Two concurrent coverage runs therefore clobber
      // same-named coverage-N.json records and delete each other's tmp
      // trees mid-merge. THE CURE IS ISOLATION, NOT SERIALIZATION: every
      // coverage run stages in its own tmp.melite-coverage-* scratch
      // under tmpdir() (pid + timestamp; the walker's /tmp preflight
      // prunes the tmp.* class after a day, and the global sweep's two
      // fence classes — melite-run-* owner-marked roots and the suite
      // prefixes — do not claim it) unless the caller pins the canonical
      // shared tree — the full gate pins it (package.json test:coverage
      // exports MELITE_COVERAGE_SHARED=1) so coverage-summary.json and
      // html land where the ratchet and the empty-table tripwire
      // (scripts/coverage-rows-tripwire.mjs, chained after the gate)
      // read them.
      reportsDirectory: process.env.MELITE_COVERAGE_SHARED === '1'
        ? 'coverage'
        : path.join(tmpdir(), `tmp.melite-coverage-${process.pid}-${Date.now().toString(36)}`),
      // THE REPORT IS NOT HOSTAGE TO A RED TEST (E5: the baseline
      // header's "skips the report on multi-package runs" face —
      // vitest's reportOnFailure default false returns from
      // reportCoverage before writing anything when ANY test fails,
      // taking the summary the ratchet reads with it). The gate's exit
      // stays honest — failing tests fail it — but the coverage table
      // is always left for the ratchet and the tripwire to judge.
      reportOnFailure: true,
      // json-summary rides every run so the exit face is machine-
      // readable: the tripwire judges the table and refuses a run that
      // collected no rows (an empty map passes every per-file floor
      // vacuously — vitest's checkThresholds iterates coverageMap.files()).
      reporter: process.env.CI
        ? ['text', 'json-summary', uncoveredLocationsReporter]
        : ['text', 'html', 'json-summary', uncoveredLocationsReporter],
    },
  },
})
