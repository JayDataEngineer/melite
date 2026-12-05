// release-artifact-plane.spec.ts — the mint gates, pinned with
// synthetic tarballs (packages-alpha3-release-audit "Pinning tests").
// The gates live as pure throwing exports in tools/release-artifacts.mjs
// (G2 validateTarballPayload, G3 exportsRows, G4 classifyEntry, G5
// probeExecutability); this wall drives them with fixtures in
// mkdtempSync so CI sees refusals without touching a release.
//
// BUILD DEPENDENCY (case 6, the DSH layout law): the live-tree smoke
// (case 5) consumes BUILT lib/ — it must run after
// `node tools/build-plane.mjs build`. When lib/ is absent it skips
// LOUDLY, by package name; a silent skip would be the wall dying.
import { describe, it, expect } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, relative } from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { parse as parseYaml } from 'yaml'

// ---- portable spawn seats (class B R3, 2026-10-31) ----
// The live-smoke used to seat pnpm at the hardcoded
// `$HOME/.local/share/pnpm/pnpm` (the linux layout only), list the
// packed tarballs through `bash -c ls`, and read every inner file
// through `bash -c tar -xzOf`. The bash wrappers are the
// windows-fatal part (cmd.exe quote/pipe parse death), not tar
// itself — System32 bsdtar handles -xzOf/-tzf/-czf, so tar rides
// direct argv. pnpm resolves per platform: PNPM_HOME (the seat
// pnpm/action-setup exports on every CI leg), then the linux
// default, then PATH; on win32 the shim is `pnpm.cmd` and it spawns
// through cmd.exe (Node refuses to exec a .cmd without a shell), so
// argv must stay free of spaces — the mkdtemp/tmpdir paths here are.

/** The repo-root-relative member reads: same archive, same member,
 *  no shell to misquote the path. */
function tarFile(f: string, member: string): string {
  return execFileSync('tar', ['-xzOf', f, member], { encoding: 'utf8' })
}

/** { bin, shell }: the pnpm to spawn and whether it needs the shell
 *  carrier (win32 .cmd shims only). */
function pnpmSeat(): { bin: string; shell: boolean } {
  const cmd = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm'
  const dirs = [
    process.env['PNPM_HOME'] ?? '',
    join(process.env['HOME'] ?? '', '.local/share/pnpm'),
  ].filter((d) => d !== '')
  const bin = dirs.map((d) => join(d, cmd)).find((c) => existsSync(c)) ?? cmd
  return { bin, shell: process.platform === 'win32' }
}

const req = createRequire(import.meta.url)
const gates = req('../../../../tools/release-artifacts.mjs') as {
  exportsRows: (inner: unknown, listing: string[], tarName: string) => string[]
  validateTarballPayload: (inner: unknown, listing: string[], tarName: string) => void
  classifyEntry: (inner: unknown, tarName: string) => void
  validateBuiltEntry: (inner: unknown, entryText: string, tarName: string) => void
  extensionlessImportOffender: (text: string) => string | null
  probeExecutability: (innerFiles: Map<string, { f: string; literals: string[] }>) => Promise<void>
  stripPackedTarballs: (files: string[]) => void
  publishableTarballs: (files: string[]) => string[]
  overlayNameOffender: (packageName: string, overlay: string, packed: Map<string, Set<string>>) => string | null
  servedStackGaps: (setNames: string[], seedBundles: string[], hostBundles?: string[]) => string[]
  versionCoherenceOffender: (innerFiles: Map<string, { inner: { name: string, version: string } }>, tag: string) => string | null
  publintOffender: (tarName: string, f: string) => Promise<void>
  DSH_PEER_TRAIN: string
  DSH_PEER_HOST_FACES: string[]
  dshPeerTrainRange: () => string
  stampDshPeerTrain: (manifest: unknown) => unknown
}
const ROOT = join(__dirname, '..', '..', '..', '..')

/** A tarball-shaped fixture: writes package/ files under a temp dir
 *  and actually tars them, because the gates reason over real
 *  listings and G5 extracts the archive. */
function fixture (files: Record<string, string>): { f: string; inner: Record<string, unknown>; listing: string[]; dir: string } {
  const dir = mkdtempSync(join(tmpdir(), 'melite-gate-fx-'))
  const pkg = join(dir, 'package')
  mkdirSync(pkg, { recursive: true })
  for (const [name, body] of Object.entries(files)) {
    const p = join(pkg, name)
    mkdirSync(join(p, '..'), { recursive: true })
    writeFileSync(p, body)
  }
  const tgz = join(dir, 'fx.tgz')
  execFileSync('tar', ['-czf', tgz, '-C', dir, 'package'])
  const listing = execFileSync('tar', ['-tzf', tgz], { encoding: 'utf8' }).split('\n').filter(Boolean)
  return { f: tgz, inner: JSON.parse(files['package.json']) as Record<string, unknown>, listing, dir }
}

const okManifest = (extra: Record<string, unknown> = {}): string => JSON.stringify({
  name: 'fx-wellformed', version: '0.0.0', type: 'module', license: 'AGPL-3.0-or-later',
  exports: { '.': { types: './lib/index.d.ts', default: './lib/index.js' }, './package.json': './package.json' },
  ...extra,
}, null, 2)

describe('G2/G3 — fixture-backed plane rejection (audit case 1)', () => {
  it('accepts a well-formed lib-only tarball and returns its literals', () => {
    const fx = fixture({
      'package.json': okManifest(),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      expect(() => gates.validateTarballPayload(fx.inner, fx.listing, 'fx.tgz')).not.toThrow()
      const literals = gates.exportsRows(fx.inner, fx.listing, 'fx.tgz')
      expect(literals).toEqual(['lib/index.d.ts', 'lib/index.js'])
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses an exports row that names source (the src plane never ships)', () => {
    // the file itself stays OUT of the tarball so the exports-target
    // check is the one that fires (a carried src file trips the member
    // check first — also a refusal, covered by the next case)
    const fx = fixture({
      'package.json': okManifest({ exports: { '.': './src/index.ts' } }),
    })
    try {
      expect(() => gates.validateTarballPayload(fx.inner, fx.listing, 'fx.tgz'))
        .toThrow('payload gate: fx.tgz . targets source "./src/index.ts"')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses a payload member under src/ even when no exports row names it', () => {
    const fx = fixture({
      'package.json': okManifest(),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
      'src/secret.ts': 'export const y = 2\n',
    })
    try {
      expect(() => gates.validateTarballPayload(fx.inner, fx.listing, 'fx.tgz'))
        .toThrow('payload gate: fx.tgz ships source member package/src/secret.ts')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  // ---- G2 served-text carve-out (estate handoff 2026-11-14,
  // melite-card-packaging-defect.md) ----
  // The load door READS src/card.ts + the src/agents text tree from
  // the install tree; stripping them killed melite_load on every
  // clean install (rc.1 measured). The carve admits exactly those
  // members for packages declaring a ./card export face — every
  // other src member still refuses. Each invariant its own arm.

  const cardManifest = (): string => JSON.stringify({
    name: 'fx-card', version: '0.0.0', type: 'module', license: 'AGPL-3.0-or-later',
    exports: {
      '.': { types: './lib/index.d.ts', default: './lib/index.js' },
      './package.json': './package.json',
      './card': { types: './lib/card.d.ts', default: './lib/card.js' },
    },
  }, null, 2)

  it('admits the served text surfaces for a card package (card.ts + the agents tree)', () => {
    const fx = fixture({
      'package.json': cardManifest(),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
      'lib/card.js': 'export const c = 1\n',
      'lib/card.d.ts': 'export declare const c: number\n',
      'src/card.ts': '// the agent-facing card contract\n',
      'src/agents/AGENT.md': '# craft\n',
      'src/agents/dict.json': '{}\n',
      'src/agents/table.yaml': 'k: v\n',
      'src/agents/skills/directing/SKILL.md': '# skill\n',
    })
    try {
      expect(() => gates.validateTarballPayload(fx.inner, fx.listing, 'fx.tgz')).not.toThrow()
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('still refuses real source members for a card package (the carve is not src-wide)', () => {
    const fx = fixture({
      'package.json': cardManifest(),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
      'src/index.ts': 'export const y = 2\n',
    })
    try {
      expect(() => gates.validateTarballPayload(fx.inner, fx.listing, 'fx.tgz'))
        .toThrow('payload gate: fx.tgz ships source member package/src/index.ts')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses a code kind creeping into the served agents subtree (the kind mask)', () => {
    const fx = fixture({
      'package.json': cardManifest(),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
      'src/agents/tool.ts': 'export const z = 3\n',
    })
    try {
      expect(() => gates.validateTarballPayload(fx.inner, fx.listing, 'fx.tgz'))
        .toThrow('payload gate: fx.tgz ships source member package/src/agents/tool.ts')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses the served names for a package with no ./card face (the carve rides the card export)', () => {
    const fx = fixture({
      'package.json': okManifest(),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
      'src/card.ts': '// not a card package\n',
    })
    try {
      expect(() => gates.validateTarballPayload(fx.inner, fx.listing, 'fx.tgz'))
        .toThrow('payload gate: fx.tgz ships source member package/src/card.ts')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses an exports promise the tarball does not carry (G3 promise law)', () => {
    const fx = fixture({
      'package.json': okManifest({ exports: { '.': './lib/index.js', './gone': './lib/gone.js' } }),
      'lib/index.js': 'export const x = 1\n',
    })
    try {
      expect(() => gates.exportsRows(fx.inner, fx.listing, 'fx.tgz'))
        .toThrow('entry gate: fx.tgz exports "./lib/gone.js" but the tarball does not contain it')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })
})

describe('G9 — publint over the publication view (F-8, harness-seam audit)', () => {
  it('accepts a well-formed lib-only tarball (the gate is not always-false)', async () => {
    const fx = fixture({
      'package.json': okManifest(),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      await expect(gates.publintOffender('fx.tgz', fx.f)).resolves.toBeUndefined()
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses a publication the manifest rows cannot satisfy (main names no shipped byte)', async () => {
    // A class the G2/G3/G4/G8 arms deliberately do not cover: the "."
    // exports row is declared subpath-only, so G4 passes; the manifest's
    // `main` names a byte the tarball does not carry — publint's
    // FILE_DOES_NOT_EXIST error, invisible to the exports-target checks.
    const fx = fixture({
      'package.json': JSON.stringify({
        name: 'fx-dangling-main', version: '0.0.0', type: 'module', license: 'AGPL-3.0-or-later',
        main: './lib/nope.js',
        exports: { './sub': './lib/sub.js' },
        melite: { publish: { subpathOnly: true } },
      }, null, 2),
      'lib/sub.js': 'export const s = 1\n',
    })
    try {
      await expect(gates.publintOffender('fx.tgz', fx.f))
        .rejects.toThrow(/publint gate: fx\.tgz — \d+ error\(s\):/)
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })
})

describe('G4 — vacuous-set rejection (audit case 3)', () => {
  it('refuses exports with no "." row and no declaration', () => {
    const inner = { name: 'fx', exports: { './sub': './lib/sub.js' } }
    expect(() => gates.classifyEntry(inner, 'fx.tgz'))
      .toThrow('entry gate: fx.tgz has no "." exports row and no melite.publish.subpathOnly declaration')
  })

  it('accepts the same shape WITH the subpathOnly declaration and reason', () => {
    const inner = { name: 'fx', exports: { './sub': './lib/sub.js' }, melite: { publish: { subpathOnly: true, reason: 'engine-side only' } } }
    expect(() => gates.classifyEntry(inner, 'fx.tgz')).not.toThrow()
  })
})

describe('G8 — built-entry import law (alpha.3 batch)', () => {
  const dot = (def: unknown): { exports: { '.': unknown } } => ({ exports: { '.': def } })
  const js = './lib/index.js'

  it('accepts a built entry whose relative imports carry extensions', () => {
    expect(() => gates.validateBuiltEntry(
      dot({ types: './lib/index.d.ts', default: js }),
      'import { x } from "./other.js"\nimport "./side.css"\nimport r from "react"\nexport * from "@melite/x"\n',
      'fx.tgz')).not.toThrow()
  })

  it('refuses a "." door targeting source (class (a) backstop at the door)', () => {
    expect(() => gates.validateBuiltEntry(dot({ types: './lib/index.d.ts', default: './src/index.ts' }), '', 'fx.tgz'))
      .toThrow('entry gate: fx.tgz "." targets source "./src/index.ts"')
  })

  it('refuses an extensionless relative import in the built entry', () => {
    expect(() => gates.validateBuiltEntry(dot({ default: js }), 'import { sleep } from "./sleep"\n', 'fx.tgz'))
      .toThrow('entry gate: fx.tgz ./lib/index.js carries extensionless relative import "./sleep"')
  })

  it('refuses a leaked source extension in the built entry', () => {
    expect(() => gates.validateBuiltEntry(dot({ default: js }), 'export * from "./queue.ts"\n', 'fx.tgz'))
      .toThrow('carries extensionless relative import "./queue.ts"')
  })

  it('ignores import-looking prose in comments and strings', () => {
    const prose = '// every symbol stays importable from "./queue.ts".\n/* import a from "./ghost"; */\nconst m = "from \\"./nope\\"";\nexport * from "./queueLock.js"\n'
    expect(() => gates.validateBuiltEntry(dot({ default: js }), prose, 'fx.tgz')).not.toThrow()
  })

  it('passes subpath-only and types-only doors through (G4 / the probe own them)', () => {
    expect(() => gates.validateBuiltEntry({ exports: { './sub': './lib/sub.js' } }, '', 'fx.tgz')).not.toThrow()
    expect(() => gates.validateBuiltEntry(dot({ types: './lib/index.d.ts' }), '', 'fx.tgz')).not.toThrow()
  })

  it('names the first offender (the audit names one defect)', () => {
    expect(gates.extensionlessImportOffender('import a from "./a.js"\nimport b from "./b"\n')).toBe('./b')
    expect(gates.extensionlessImportOffender('export const x = 1\n')).toBeNull()
  })
})

describe('G3 — wildcard base directory (audit case 4)', () => {
  it('refuses a ./mods/* row whose base dir is absent from the tarball', () => {
    const fx = fixture({
      'package.json': okManifest({ exports: { '.': './lib/index.js', './mods/*': './lib/mods/*' } }),
      'lib/index.js': 'export const x = 1\n',
    })
    try {
      expect(() => gates.exportsRows(fx.inner, fx.listing, 'fx.tgz'))
        .toThrow('exports gate: fx.tgz wildcard "./lib/mods/*" has no base dir "package/lib/mods/" in the tarball')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })
})

describe('G5 — dep-missing vs in-package discrimination (audit case 2)', () => {
  it('records a bare-specifier miss as an artifact (exit clean) and refuses an in-package miss', async () => {
    const depMiss = fixture({
      'package.json': okManifest(),
      'lib/index.js': 'import "some-external-dep"\nexport const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    const inPkg = fixture({
      'package.json': okManifest(),
      'lib/index.js': 'import "./missing-sibling"\nexport const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      const innerFiles = new Map([['dep-miss.tgz', { f: depMiss.f, literals: ['lib/index.js'] }]])
      await expect(gates.probeExecutability(innerFiles)).resolves.toBeUndefined()
      const innerFiles2 = new Map([['in-pkg.tgz', { f: inPkg.f, literals: ['lib/index.js'] }]])
      await expect(gates.probeExecutability(innerFiles2)).rejects.toThrow('executability gate: in-pkg.tgz')
    } finally {
      rmSync(depMiss.dir, { recursive: true, force: true })
      rmSync(inPkg.dir, { recursive: true, force: true })
    }
  }, 60_000)
})

describe('G5 — live-tree smoke (audit case 5, guarded on built lib/)', () => {
  it('packs three real members and probes them, or skips loudly by name', async () => {
    const probes = ['packages/web-kit/contracts', 'packages/harness/estate-call', 'packages/estate/models']
    const missing = probes.filter((p) => !existsSync(join(ROOT, p, 'lib')))
    if (missing.length > 0) {
      console.log(`  [live-smoke SKIPPED] no built lib/ for: ${missing.join(', ')} — run \`node tools/build-plane.mjs build\` first`)
      return
    }
    const dest = mkdtempSync(join(tmpdir(), 'melite-live-probe-'))
    try {
      const pnpm = pnpmSeat()
      const tgzs: string[] = []
      for (const p of probes) {
        execFileSync(pnpm.bin, ['--dir', join(ROOT, p), 'pack', '--pack-destination', dest], { stdio: 'ignore', shell: pnpm.shell })
      }
      const listed = readdirSync(dest).filter((f) => f.endsWith('.tgz')).sort()
      for (const name of listed) {
        const f = join(dest, name)
        const tarName = name
        const listing = execFileSync('tar', ['-tzf', f], { encoding: 'utf8' }).split('\n').filter(Boolean)
        const inner = JSON.parse(tarFile(f, 'package/package.json'))
        gates.validateTarballPayload(inner, listing, tarName)
        gates.classifyEntry(inner, tarName)
        const literals = gates.exportsRows(inner, listing, tarName)
        await gates.probeExecutability(new Map([[tarName, { f, literals }]]))
      }
      expect(listed.length).toBeGreaterThanOrEqual(3)
    } finally { rmSync(dest, { recursive: true, force: true }) }
  }, 120_000)
})

describe('G1.5 — publish rewrite (hygiene strip + registry manifest)', () => {
  const stripper = req('../../../../tools/strip-artifact-comments.mjs') as {
    stripLeakageComments: (src: string) => string
  }


  it('G7: one melite version, and the tag is that version (channel coherence)', () => {
    // GitHub releases, tarball filenames, and the registry must all
    // say the same string; the v0.4.0-alpha tags shipping 0.3.1
    // packages told different stories per channel (operator 2026-10-13)
    const mk = (rows: [string, string, string][]) =>
      new Map(rows.map(([t, name, version]) => [t, { inner: { name, version } }]))
    const coherent = mk([
      ['a.tgz', '@melite/x', '0.1.0-alpha.1'],
      ['b.tgz', '@melite-plugin/y', '0.1.0-alpha.1'],
      ['c.tgz', '@deepseek-ai/vendored', '9.9.9'],
    ])
    expect(gates.versionCoherenceOffender(coherent, 'v0.1.0-alpha.1')).toBeNull()
    const mixed = mk([
      ['a.tgz', '@melite/x', '0.3.1'],
      ['b.tgz', '@melite-plugin/y', '0.1.0-alpha.1'],
    ])
    expect(gates.versionCoherenceOffender(mixed, 'v0.1.0-alpha.1'))
      .toBe('melite packages carry 2 versions (0.3.1×1, 0.1.0-alpha.1×1)')
    expect(gates.versionCoherenceOffender(coherent, 'v0.4.0-alpha.6'))
      .toBe('tag v0.4.0-alpha.6 does not match the set version v0.1.0-alpha.1')
  })

  it('G6: overlay rows must resolve against the packed set — package, or declared subpath (doors seam)', () => {
    // the infer-estate twin class: provisioner's overlay once mounted
    // @melite-plugin/melite-estate, a pre-rescope name absent from the
    // set — cold boots died on the import. The mint refuses the pack.
    // The doors seam mounts @melite/harness-tools/doors — valid only
    // because the packed package declares ./doors in exports.
    const packed = new Map<string, Set<string>>([
      ['@melite-plugin/dsh-estate', new Set([''])],
      ['@melite/harness-tools', new Set(['', 'package.json', 'doors'])],
    ])
    const clean = [
      '- insert:',
      "    - id: melite-estate",
      "      name: '@melite-plugin/dsh-estate'",
      "    - id: melite-tools-doors",
      "      name: '@melite/harness-tools/doors'",
    ].join('\n')
    expect(gates.overlayNameOffender('@melite/harness-provisioner', clean, packed)).toBeNull()
    const dead = clean.replace(/dsh-estate/g, 'melite-estate')
    expect(gates.overlayNameOffender('@melite/harness-provisioner', dead, packed))
      .toBe('@melite/harness-provisioner row melite-estate names "@melite-plugin/melite-estate"')
    const ghost = clean.replace('@melite/harness-tools/doors', '@melite/harness-tools/nope')
    expect(gates.overlayNameOffender('@melite/harness-provisioner', ghost, packed))
      .toBe('@melite/harness-provisioner row melite-tools-doors names "@melite/harness-tools/nope"')
  })

  it('stays synchronized past regex literals holding quotes in classes (square.js law)', () => {
    // A regex literal like /^(?:https?:)?\/[^"'<>]*\./i once desynced the
    // scanner: the quote inside the character class opened a phantom
    // string that swallowed every later comment. The strip must see
    // through the literal and still reach the dated comment after it.
    const src = [
      `const A = (/^(?:https?:)?\\/[^"'<>]*\\./i.test(value) && EXT.test(value));`,
      '/** THE MESH FACE of the same rule (2026-09-21): */',
      'export function isMeshUrl(value) {',
      '    // THE CONTRACT OWNS THIS (2026-10-13): four seats.',
      '    return !!value;',
      '}',
    ].join('\n')
    const out = stripper.stripLeakageComments(src)
    expect(out).not.toMatch(/2026-09-21|2026-10-13/)
    expect(out).toContain('^(?:https?:)?\\/[^')
    expect(out).toContain('export function isMeshUrl')
  })

  it('strips dated, audit-coded, and narration comments; keeps clean contracts', () => {
    const src = [
      '// (decision 3) the old ring',
      '/* M4 audit note */',
      '// the operator law, li-bu, 2026-09-10',
      '/** Returns the sum of both operands. */',
      'const url = "https://x//y" // dated 2026-03-04',
      'const t = `a ${/* mint12 marker 2026-01-02 */ 1} b`',
      'export const f = (a: number) => a + 1 // plain tail',
    ].join('\n')
    const out = stripper.stripLeakageComments(src)
    expect(out).toContain('/** Returns the sum of both operands. */')
    expect(out).toContain('"https://x//y"')
    expect(out).toContain('plain tail')
    expect(out).toContain('`a ${ 1} b`')
    expect(out).not.toContain('decision 3')
    expect(out).not.toContain('M4 audit')
    expect(out).not.toContain('li-bu')
    expect(out).not.toContain('dated 2026-03-04')
    expect(out).not.toContain('mint12')
  })

  it('leaves user-facing string prose untouched — strings are product text', () => {
    const src = 'const msg = "workflow_file retired 2026-09-07; no silent empty render"\nconst t = `no longer ${1} here`'
    const out = stripper.stripLeakageComments(src)
    expect(out).toBe(src)
  })

  it('rewrites a packed tarball: comments stripped, private dropped, access=public', () => {
    const fx = fixture({
      'package.json': okManifest({ private: true }),
      'lib/index.js': '// dated 2026-01-01 note\n/** Contract line stays. */\nexport const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      gates.stripPackedTarballs([fx.f])
      const js = tarFile(fx.f, 'package/lib/index.js')
      const manifest = JSON.parse(tarFile(fx.f, 'package/package.json'))
      expect(js).not.toContain('dated 2026-01-01')
      expect(js).toContain('Contract line stays.')
      expect(manifest.private).toBeUndefined()
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('drops devDependencies from the packed manifest — they never install for consumers (registry face F4)', () => {
    const fx = fixture({
      'package.json': okManifest({ devDependencies: { vitest: '4.0.0', typescript: '~5.7.2', '@melite/contracts': '0.2.0-alpha' } }),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      gates.stripPackedTarballs([fx.f])
      const manifest = JSON.parse(tarFile(fx.f, 'package/package.json')) as { devDependencies?: unknown }
      expect(manifest.devDependencies).toBeUndefined()
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('injects the Node floor when the manifest carries no engines row; an existing row wins untouched (fresh-clone F9)', () => {
    const bare = fixture({
      'package.json': okManifest({}),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    const own = fixture({
      'package.json': okManifest({ engines: { node: '>=22.18.0' } }),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      gates.stripPackedTarballs([bare.f, own.f])
      const injected = JSON.parse(tarFile(bare.f, 'package/package.json')) as { engines?: { node?: string } }
      expect(injected.engines?.node).toBe('>=22.18.0')
      const kept = JSON.parse(tarFile(own.f, 'package/package.json')) as { engines?: { node?: string } }
      expect(kept.engines?.node).toBe('>=22.18.0')
    } finally {
      rmSync(bare.dir, { recursive: true, force: true })
      rmSync(own.dir, { recursive: true, force: true })
    }
  })

  it('strips the YAML frontmatter block from the packed README — npmjs renders it as literal text (registry face F5)', () => {
    const fx = fixture({
      'package.json': okManifest({ description: 'The compose plane.' }),
      'README.md': '---\ndescription: The compose plane.\nkind: package-bundle\n---\n\n# The compose plane\n\nProse.\n',
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      gates.stripPackedTarballs([fx.f])
      const readme = tarFile(fx.f, 'package/README.md')
      expect(readme.startsWith('# The compose plane')).toBe(true)
      expect(readme).not.toContain('kind:')
      expect(readme).toContain('Prose.')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('leaves a packed README with no frontmatter block untouched (the F5 strip is not always-on)', () => {
    const fx = fixture({
      'package.json': okManifest({}),
      'README.md': '# Plain readme\n\nA leading rule stays:\n\n---\nnot a fence\n',
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      gates.stripPackedTarballs([fx.f])
      const readme = tarFile(fx.f, 'package/README.md')
      expect(readme.startsWith('# Plain readme')).toBe(true)
      expect(readme).toContain('not a fence')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('strips previously/formerly narration and lowercase todo markers (verb census arm)', () => {
    // timeline-viewport shipped "Previously this was hard-clamped to
    // 20" — narration without a date sailed past the verb list; a
    // lowercase `// todo:` marker is the same leak as TODO.
    const src = [
      '// Previously this was hard-clamped to 20.',
      '// formerly the retry loop',
      '// todo: revisit the clamp bound',
      '/** Clamps the viewport scale. @param v the raw scale */',
      'export const clamp = (v: number) => Math.min(2, v)\n',
    ].join('\n')
    const out = stripper.stripLeakageComments(src)
    expect(out).not.toContain('Previously')
    expect(out).not.toContain('formerly')
    expect(out).not.toContain('todo:')
    expect(out).toContain('Clamps the viewport scale.')
  })

  it('strips whole-line leakage comments from packed .yml members (overlay arm)', () => {
    const fx = fixture({
      'package.json': okManifest({}),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
      'cordis.patch.yml': [
        '# overlay law (2026-10-11): rows must resolve in-set',
        'insert:',
        '  - id: seat',
        "    name: '@melite/x'",
        '# clean section note stays',
      ].join('\n') + '\n',
    })
    try {
      gates.stripPackedTarballs([fx.f])
      const yml = tarFile(fx.f, 'package/cordis.patch.yml')
      expect(yml).not.toContain('2026-10-11')
      expect(yml).not.toContain('overlay law')
      expect(yml).toContain('clean section note stays')
      expect(yml).toContain("name: '@melite/x'")
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses a manifest description carrying development history (product-copy arm)', () => {
    // The description is registry-facing product copy: a dated merge
    // note ships to every consumer. The gate refuses — copy is fixed
    // at source, never rewritten by the tool.
    const fx = fixture({
      'package.json': okManifest({ description: 'The compose plane (merged 2026-09-08: two services)' }),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      expect(() => gates.stripPackedTarballs([fx.f]))
        .toThrow('description carries development history')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('injects package/LICENSE from the canonical single-source text (license arm)', () => {
    // The publish terms ride the artifact: every minted tarball
    // carries its manifest-declared license text, sourced from the
    // ONE canonical file under licenses/ — the tree stays one-source.
    const fx = fixture({
      'package.json': okManifest({ license: 'AGPL-3.0-or-later' }),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      gates.stripPackedTarballs([fx.f])
      const shipped = tarFile(fx.f, 'package/LICENSE')
      expect(shipped).toBe(readFileSync(join(ROOT, 'licenses', 'AGPL-3.0-or-later.txt'), 'utf8'))
      expect(shipped).toContain('13. Remote Network Interaction; Use with the GNU General Public License.')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses a manifest with no license field (license arm)', () => {
    // A licenseless publish is a legal hole; the gate refuses rather
    // than defaulting a license nobody chose.
    const bare = JSON.parse(okManifest())
    delete bare.license
    const fx = fixture({
      'package.json': JSON.stringify(bare, null, 2),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      expect(() => gates.stripPackedTarballs([fx.f]))
        .toThrow('manifest carries no license field')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses an SPDX id with no canonical text under licenses/ (license arm)', () => {
    const fx = fixture({
      'package.json': okManifest({ license: 'WTFPL' }),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      expect(() => gates.stripPackedTarballs([fx.f]))
        .toThrow('no canonical text under licenses/')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('refuses a shipped LICENSE that drifts from the canonical text (license arm)', () => {
    const fx = fixture({
      'package.json': okManifest({ license: 'MIT' }),
      LICENSE: 'MIT License\n\nCopyright (c) someone else entirely\n\nNot the canonical text.\n',
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      expect(() => gates.stripPackedTarballs([fx.f]))
        .toThrow('drifts from the canonical MIT text')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('drops vendored tarballs from the publishable set (vendor-tier arm)', () => {
    // Operator ruling 2026-10-18: upstream-licensed vendored members
    // are not ours to publish. The melite set flows on; the foreign
    // scopes stay out of order, manifest, and upload.
    const kept = gates.publishableTarballs([
      '/tmp/x/melite-viewer-0.4.0.tgz',
      '/tmp/x/melite-cards-0.4.0.tgz',
    ])
    expect(kept).toHaveLength(2)
    const filtered = gates.publishableTarballs([
      '/tmp/x/melite-viewer-0.4.0.tgz',
      '/tmp/x/deepseek-ai-cordis-plugin-timer-1.0.0.tgz',
      '/tmp/x/deepseek-ai-cordis-plugin-group-1.0.0.tgz',
    ])
    expect(filtered).toEqual(['/tmp/x/melite-viewer-0.4.0.tgz'])
  })
})

describe('G2 — bundle overlay law (a declared patch must ship)', () => {
  it('refuses a manifest declaring dsh.bundle.patch without packing the overlay', () => {
    const fx = fixture({
      'package.json': okManifest({ dsh: { bundle: { patch: './cordis.patch.yml' } } }),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      expect(() => gates.validateTarballPayload(fx.inner, fx.listing, 'fx.tgz'))
        .toThrow('declares dsh.bundle.patch "./cordis.patch.yml" but does not pack it')
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })

  it('accepts the same manifest when the overlay ships in the tarball', () => {
    const fx = fixture({
      'package.json': okManifest({ dsh: { bundle: { patch: './cordis.patch.yml' } } }),
      'lib/index.js': 'export const x = 1\n',
      'lib/index.d.ts': 'export declare const x: number\n',
      'cordis.patch.yml': 'plugins: []\n',
    })
    try {
      expect(() => gates.validateTarballPayload(fx.inner, fx.listing, 'fx.tgz')).not.toThrow()
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })
})

describe('G5 — the closure tree (in-set siblings extract as real bytes)', () => {
  it('resolves a sibling dependency from the extracted tarball, not a stub', async () => {
    // a imports the sibling by its manifest name; the probe extracts
    // both into probeDir/node_modules so plain node links REAL bytes
    // (a stub could never satisfy a value the importer computes on).
    const b = fixture({
      'package.json': okManifest({ name: '@melite/fx-closure-real' }),
      'lib/index.js': 'export const real = 41\n',
      'lib/index.d.ts': 'export declare const real: number\n',
    })
    const a = fixture({
      'package.json': okManifest({ name: '@melite/fx-closure-peer', dependencies: { '@melite/fx-closure-real': '0.0.0' } }),
      'lib/index.js': "import { real } from '@melite/fx-closure-real'\nif (real !== 41) throw new Error('stub linked — closure tree broken')\nexport const x = real + 1\n",
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      await gates.probeExecutability(new Map([
        ['a.tgz', { f: a.f, literals: ['./lib/index.js'] }],
        ['b.tgz', { f: b.f, literals: ['./lib/index.js'] }],
      ]))
    } finally {
      rmSync(a.dir, { recursive: true, force: true })
      rmSync(b.dir, { recursive: true, force: true })
    }
  })

  it('records (never refuses) a true external the closure will install', async () => {
    const fx = fixture({
      'package.json': okManifest(),
      'lib/index.js': "import 'fx-true-external-pkg'\nexport const x = 1\n",
      'lib/index.d.ts': 'export declare const x: number\n',
    })
    try {
      await gates.probeExecutability(new Map([['fx.tgz', { f: fx.f, literals: ['./lib/index.js'] }]]))
    } finally { rmSync(fx.dir, { recursive: true, force: true }) }
  })
})

describe('G5 — stub-loader synthesis (exec-stub-loader.mjs laws)', () => {
  /** Register the probe's loader and import `file` under plain node,
   *  exactly the way probeExecutability boots every exports row. */
  const probeImport = (dir: string, file: string) => {
    const loader = join(ROOT, 'tools', 'exec-stub-loader.mjs')
    const boot = `import { register } from 'node:module'; import { pathToFileURL } from 'node:url'; ` +
      `register(${JSON.stringify(pathToFileURL(loader).href)}, pathToFileURL(${JSON.stringify(dir + '/')})); ` +
      `await import(pathToFileURL(${JSON.stringify(join(dir, file))}).href);`
    return spawnSync(process.execPath, ['--no-warnings', '--import', `data:text/javascript,${encodeURIComponent(boot)}`],
      { encoding: 'utf8', cwd: dir, timeout: 120000 })
  }

  it('synthesizes linkable, constructible, coercible stubs for every clause shape', () => {
    const dir = mkdtempSync(join(tmpdir(), 'melite-stub-law-'))
    try {
      // one importer carrying every clause the loader's scanner knows:
      // default + construct, alias law (DECL as local), namespace
      // member (new yaml.Type at module scope), computed key
      // (toPrimitive coercion), re-export clause, mixed clause.
      writeFileSync(join(dir, 'importer.js'), [
        "import Ext from 'fx-absent-ext'",
        "import { DECL as localDecl } from 'fx-absent-ext'",
        "import * as yaml from 'fx-absent-yaml'",
        "import Def, { named } from 'fx-absent-mixed'",
        "export { reexported } from 'fx-absent-reexport'",
        'const built = new Ext()',
        'const type = new yaml.Type("str")',
        'const key = { [Ext]: "coerced" }',
        'if (localDecl === undefined) throw new Error("alias law broken: DECL not exported")',
        'if (typeof named !== "function" && named !== undefined) throw new Error("mixed clause broken")',
        'if (Def === undefined) throw new Error("default broken")',
        'if (key.stub !== "coerced") throw new Error("toPrimitive law broken")',
        'export const done = true',
      ].join('\n'))
      const r = probeImport(dir, 'importer.js')
      expect(r.stderr).toBe('')
      expect(r.status).toBe(0)
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })

  it('stubs css-module sidecars plain node cannot load', () => {
    const dir = mkdtempSync(join(tmpdir(), 'melite-stub-css-'))
    try {
      writeFileSync(join(dir, 'importer.js'), "import './x.module.css'\nexport const done = true\n")
      const r = probeImport(dir, 'importer.js')
      expect(r.stderr).toBe('')
      expect(r.status).toBe(0)
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })

  it('stubs a RESOLVED loader-marked dependency (the browser-door boundary)', () => {
    // RED RECEIPT (2026-11-05, the 0.1.5-pre-alpha mint): the closure
    // tree resolves in-set bare specifiers to real tarball bytes — and
    // three-client's ./client door is window.__ModuleLoader__.load({..}),
    // the host module table's registration: no ESM export clause, so
    // @melite/formats' plain-node glbLoad died at link with "does not
    // provide an export named 'DRACOLoader'". Without this cure the
    // mint refuses the whole set. The stub owns the door per-importer;
    // the named import must still LINK and CONSTRUCT (the synthesis
    // laws above) — the probe keeps proving the importer's own bytes.
    const dir = mkdtempSync(join(tmpdir(), 'melite-stub-browser-door-'))
    try {
      const nm = join(dir, 'node_modules', '@melite', 'fx-browser-door')
      mkdirSync(join(nm, 'lib'), { recursive: true })
      writeFileSync(join(nm, 'package.json'), JSON.stringify({
        name: '@melite/fx-browser-door', type: 'module',
        exports: { './client': './lib/client.js' },
      }))
      writeFileSync(join(nm, 'lib', 'client.js'),
        'window.__ModuleLoader__.load({ id: "@melite/fx-browser-door", factory: () => {} })\n')
      writeFileSync(join(dir, 'importer.js'), [
        "import { DRACOLoader } from '@melite/fx-browser-door/client'",
        'if (typeof DRACOLoader !== "function") throw new Error("browser door stub not constructible")',
        'export const built = new DRACOLoader()',
      ].join('\n'))
      const r = probeImport(dir, 'importer.js')
      expect(r.stderr).toBe('')
      expect(r.status).toBe(0)
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })

  it('still links a RESOLVED plain sibling as real bytes (the boundary never widens)', () => {
    // the browser-door cure must not become a blanket stub: a resolved
    // in-set dependency WITHOUT the loader mark links its REAL bytes —
    // a value the importer computes on (the closure tree's own law).
    const dir = mkdtempSync(join(tmpdir(), 'melite-stub-real-door-'))
    try {
      const nm = join(dir, 'node_modules', '@melite', 'fx-real-door')
      mkdirSync(join(nm, 'lib'), { recursive: true })
      writeFileSync(join(nm, 'package.json'), JSON.stringify({
        name: '@melite/fx-real-door', type: 'module',
        exports: { '.': './lib/index.js' },
      }))
      writeFileSync(join(nm, 'lib', 'index.js'), 'export const real = 41\n')
      writeFileSync(join(dir, 'importer.js'), [
        "import { real } from '@melite/fx-real-door'",
        'if (real !== 41) throw new Error("stub linked — real bytes broken")',
        'export const done = real + 1',
      ].join('\n'))
      const r = probeImport(dir, 'importer.js')
      expect(r.stderr).toBe('')
      expect(r.status).toBe(0)
    } finally { rmSync(dir, { recursive: true, force: true }) }
  })
})

// G10 — THE DSH HOST PEER TRAIN (packaging burn, 2026-11-18): the
// published 0.2.3-rc.4 tarballs carried `>=0.2.1-rc.2 <0.3.0` on
// the dsh host faces while the registry's only dsh train was
// 0.2.2-rc.4 — npm semver admits a prerelease ONLY on the
// comparator's own [major,minor,patch] tuple, so the floor could
// never select it: clean installs died ERESOLVE, pnpm seated a
// SECOND host tree. The floor is minted at the pack door (the tree's
// own range resolves the dev graph — a literal change re-keys pnpm's
// peer-set cells and stops 19 packages compiling), so the tarball
// ships the train the tree can never carry as a literal.
describe('G10 — the dsh host peer train', () => {
  const STAMPED = gates.dshPeerTrainRange()

  it('the train names a prerelease and the stamp is the minted form', () => {
    expect(gates.DSH_PEER_TRAIN.includes('-'), 'a stable floor needs no tuple law; the train tracks the prerelease rail').toBe(true)
    expect(STAMPED).toBe(`>=${gates.DSH_PEER_TRAIN} <0.3.0`)
  })

  it('the stamp rewrites every host-peer row onto the train, leaving every other peer untouched', () => {
    const manifest = {
      name: '@melite/fx',
      peerDependencies: {
        '@deepseek-ai/cordis': '^4.0.5',
        '@deepseek-ai/dsh': '>=0.2.1-rc.2 <0.3.0',
        '@deepseek-ai/dsh-client-ui-slots': '>=0.2.1-rc.2 <0.3.0',
        react: '^19.2.6',
      },
    }
    gates.stampDshPeerTrain(manifest)
    expect(manifest.peerDependencies['@deepseek-ai/dsh'], 'the burned baseline floor stamps onto the train').toBe(STAMPED)
    expect(manifest.peerDependencies['@deepseek-ai/dsh-client-ui-slots']).toBe(STAMPED)
    expect(manifest.peerDependencies['@deepseek-ai/cordis'], 'non-host peers ride verbatim').toBe('^4.0.5')
    expect(manifest.peerDependencies.react).toBe('^19.2.6')
    const hostless = { name: '@melite/fx', peerDependencies: { '@deepseek-ai/cordis': '^4.0.5' } }
    gates.stampDshPeerTrain(hostless)
    expect(hostless.peerDependencies, 'packages without host faces are not forced to board them').toEqual({ '@deepseek-ai/cordis': '^4.0.5' })
  })

  it('the PACKED manifest carries the train floor end-to-end (the real tarball door)', () => {
    // a tarball-shaped fixture whose manifest carries the burned
    // baseline range — stripPackedTarballs (the G1.5 door the real
    // cut runs) must rewrite it before the bytes are sealed.
    const burned = '>=0.2.1-rc.2 <0.3.0'
    const manifest = {
      name: '@melite/fx-train', version: '0.0.0', description: 'fixture', license: 'MIT',
      private: true,
      repository: { type: 'git', url: 'https://example.invalid/JayDataEngineer/melite.git', directory: 'packages/web/fx-train' },
      peerDependencies: { '@deepseek-ai/dsh': burned },
      dependencies: {},
    }
    const fx = fixture({ 'package.json': JSON.stringify(manifest) })
    const out = mkdtempSync(join(tmpdir(), 'melite-train-read-'))
    try {
      gates.stripPackedTarballs([fx.f])
      // the sealed bytes are the truth — re-extract the tarball the
      // door re-packed, never the fixture's own tree
      execFileSync('tar', ['-xzf', fx.f, '-C', out])
      const inner = JSON.parse(readFileSync(join(out, 'package', 'package.json'), 'utf8')) as { peerDependencies: Record<string, string>, private?: unknown }
      expect(inner.peerDependencies['@deepseek-ai/dsh'], 'the packed bytes declare the floor the registry can satisfy').toBe(STAMPED)
      expect(inner.private, 'the same door still strips the workspace-only keys').toBeUndefined()
    } finally { rmSync(fx.dir, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true }) }
  })

  it('the served-stack coverage law refuses a dist that predates the stack (receipt-10 dig, 2026-11-22)', () => {
    // The 11-14 rehearsal red on ONE skip marker:
    // `dsh: skipping profile bundle "@melite/media-preview"` — the
    // seat joined profile-seed's bundle list AFTER the October dist
    // it pointed at was minted; a served row with no tarball behind
    // it cannot resolve, and the dump's warning-absence law only
    // catches that after a full container boot. The cure is the
    // coverage refusal BEFORE the container starts
    // (tools/release-artifacts.mjs servedStackGaps, called by
    // tools/release-rehearsal.mjs right after the set is verified).
    // This arm judges the function on synthetic sets (the real dist
    // is a local artifact — the law's home is the rehearsal run
    // itself) and the wiring on the tool's own text.
    const set = ['@melite/card-base', '@melite/three-client', '@melite/harness-tools']
    expect(gates.servedStackGaps(set, ['@melite/card-base', '@melite/harness-tools']),
      'a covered seed answers empty').toEqual([])
    expect(gates.servedStackGaps(set, ['@melite/card-base', '@melite/media-preview']),
      'a seed row with no tarball names the seat (the media-preview face)').toEqual(['@melite/media-preview'])

    // THE HOST IS NOT A SEAT (publish run 47446560153, 2026-12-04): the
    // seed names @deepseek-ai/dsh-base and @deepseek-ai/dsh-web-app — the
    // HOST PLATFORM's own bundles, shipped with the installed dsh CLI and
    // pinned by the rehearsal to its DSH_VERSION. Melite never mints them,
    // so demanding a tarball made this law unsatisfiable from the day it
    // landed: no publish ran green 11-22 → 12-04 (the import crash hid
    // it). A row is covered by a tarball OR a host pin. Both sides judged.
    const HOST = ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app']
    const seedWithHost = ['@melite/harness-tools', ...HOST]
    expect(gates.servedStackGaps(['@melite/harness-tools'], seedWithHost, HOST),
      'a host-pinned row is covered — the host ships it, never a Melite tarball').toEqual([])
    expect(gates.servedStackGaps(['@melite/harness-tools'], seedWithHost),
      'with NO host list the host rows are named (the third argument is what excuses them)').toEqual(HOST)
    expect(gates.servedStackGaps(['@melite/harness-tools'], ['@melite/harness-tools', '@melite/media-preview', ...HOST], HOST),
      'a MELITE seat with no tarball is still named beside excused host rows').toEqual(['@melite/media-preview'])

    const rehearsal = readFileSync(join(ROOT, 'tools', 'release-rehearsal.mjs'), 'utf8')
    expect(rehearsal, 'the refusal must ride the imported coverage function').toContain("from './served-stack.mjs'")
    expect(rehearsal, 'the gate must be the CALL over the verified set + the seed rows + the host list — an unused import guards nothing')
      .toMatch(/const stackGaps = servedStackGaps\(Object\.keys\(inners\), SEED_BUNDLES, HOST_BUNDLES\)/)
    expect(rehearsal, 'the refusal must die() before the container work, not warn after the dump').toMatch(/stackGaps\.length > 0[\s\S]{0,120}die\(/)
    // ONE TRUTH: the list that excuses a row is the list that pins it.
    // Two hand-kept copies drift — the disease this fix cures.
    expect(rehearsal, 'HOST_BUNDLES is declared before the coverage call reads it')
      .toMatch(/const HOST_BUNDLES = \[[^\]]*\][\s\S]*const stackGaps = servedStackGaps\(/)
    const hostDecl = rehearsal.match(/const HOST_BUNDLES = \[([\s\S]*?)\]/)
    expect(hostDecl, 'HOST_BUNDLES is declared as a literal array').not.toBeNull()
    const declared = [...hostDecl![1]!.matchAll(/'([^']+)'/g)].map((m) => m[1]!)
    expect(declared.sort(), 'the declared host list is exactly the two host bundles the seed names')
      .toEqual([...HOST].sort())
    for (const name of declared) {
      expect(name, 'a host row is never a Melite package — the list excuses host names ONLY').toMatch(/^@deepseek-ai\//)
    }
    expect(rehearsal, 'the host pin loop reads HOST_BUNDLES — the pin and the coverage check share one list')
      .toMatch(/for \(const b of HOST_BUNDLES\) dependencies\[b\] = DSH_VERSION/)
    expect(rehearsal, 'no second hand-kept pin of a host bundle survives beside the loop')
      .not.toMatch(/dependencies\['@deepseek-ai\/dsh-(base|web-app)'\]\s*=/)
    // the seed really names both host rows — otherwise this arm judges a shape the seed no longer has
    const seed = JSON.parse(readFileSync(join(ROOT, 'packages/web/melite-card-view/e2e/profile-seed/package.json'), 'utf8')) as
      { dsh: { profile: { bundles: string[] } } }
    for (const name of HOST) {
      expect(seed.dsh.profile.bundles, `the real seed names ${name} (the law's subject)`).toContain(name)
      expect(seed.dsh.profile.bundles.filter((b) => b.startsWith('@deepseek-ai/')),
        'every @deepseek-ai seed row is a known host bundle — a new one must join HOST_BUNDLES consciously').toEqual(declared.filter((b) => seed.dsh.profile.bundles.includes(b)))
    }
  })

  it('the cold-consumer rehearsal imports NOTHING an install must provide (the rc.2 rehearsal burn, 2026-12-04)', () => {
    // THE BURN (publish run 47375210346): the rehearsal job checks
    // the repo out into a fresh container and installs nothing. On
    // 2026-11-22 (23c62e553) the rehearsal began importing ONE pure
    // function from tools/release-artifacts.mjs, which loads the
    // tarball scanner and its dev-only dictionaries. Six green
    // publish runs predated that import, no publish ran in between,
    // and the next one died with ERR_MODULE_NOT_FOUND: leo-profanity
    // before the npm door. THE LAW: every STATIC import reachable
    // from tools/release-rehearsal.mjs is a node: builtin or a local
    // file — the closure is walked, not a frozen roster.
    const TOOLS = join(ROOT, 'tools')
    const seen = new Set<string>()
    const bare: string[] = []
    const walk = (file: string): void => {
      if (seen.has(file)) return
      seen.add(file)
      const text = readFileSync(file, 'utf8')
      const clause = /^\s*(?:import|export)\s(?!(?:const|let|var|function|class|default|async)\b)[\s\S]*?\sfrom\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]/gmu
      for (const m of text.matchAll(clause)) {
        const spec = m[1] ?? m[2] ?? ''
        if (spec.startsWith('.') || spec.startsWith('/')) {
          const next = join(dirname(file), spec)
          if (existsSync(next)) walk(next)
          continue
        }
        bare.push(`${relative(TOOLS, file)} -> ${spec}`)
      }
    }
    walk(join(TOOLS, 'release-rehearsal.mjs'))
    expect(seen.size, 'the walk reached the rehearsal and its local imports').toBeGreaterThan(1)
    expect(bare.filter((row) => !/^\S+ -> node:/.test(row)),
      'a bare specifier the fresh container cannot resolve').toEqual([])
  })

  it('the consumer-proof toolchains ride the train floor (the v0.3.0-alpha rehearsal burn, 2026-11-19)', () => {
    // The rehearsal container (tools/release-rehearsal.mjs
    // DSH_VERSION) and the cold-start proof (tools/cold-start-proof.mjs
    // --dsh-cli default) install a HOST dsh into fresh containers
    // before seating the plugin. The one-version wave moved every
    // package's peer floor onto the train; both toolchain constants
    // rotted below it and the rehearsal refused at
    // `dsh plugin install` ("to accept the risk… allow-version
    // @melite/…") — a release lane that only runs at dispatch, so
    // nothing daily judged it. This arm derives both constants from
    // the tools' own text (never a frozen literal) and holds them on
    // the train the packed bytes declare.
    const seats: Array<[string, RegExp]> = [
      ['tools/release-rehearsal.mjs', /const DSH_VERSION = '([^']+)'/],
      ['tools/cold-start-proof.mjs', /const DSH_CLI = flag\("--dsh-cli", "([^"]+)"\)/],
    ]
    const num = (t: string): number[] => t.split(/[.-]/).map((x) => Number.parseInt(x, 10) || 0)
    const cmp = (a: string, b: string): number => {
      const [x, y] = [num(a), num(b)]
      for (let i = 0; i < Math.max(x.length, y.length); i++) {
        const d = (x[i] ?? 0) - (y[i] ?? 0)
        if (d !== 0) return d
      }
      return 0
    }
    for (const [file, re] of seats) {
      const m = re.exec(readFileSync(join(ROOT, file), 'utf8'))
      expect(m, `${file} carries no toolchain dsh constant the arm can derive — the regex and the tool drifted`).not.toBeNull()
      expect(
        cmp(m![1]!, gates.DSH_PEER_TRAIN),
        `${file} seats dsh@${m![1]} but the packed bytes floor the host peer at >=${gates.DSH_PEER_TRAIN} — a container below the train refuses the install (the v0.3.0-alpha rehearsal burn)`,
      ).toBeGreaterThanOrEqual(0)
    }
  })

  // THE WALK PUBLISHES FROM THE RELEASE AFTER ITS FIRST MINT (rc.2,
  // publish run 47461151821, 2026-12-05). A mint-mode walk re-armed in
  // mint mode, so the five-per-walk chain re-minted and re-clobbered all
  // 86 release assets on EVERY walk; the seventh met one transient
  // GitHub 502 mid-clobber (five assets deleted, their re-uploads dead),
  // the Mint failed, and the chain stopped — the re-arm sits downstream
  // of a dead Mint — with the release page at 81 of 86. The successor
  // now dispatches into the release-assets lane (fifteen green walks on
  // the 0.3.0-alpha publish, 2026-11-19). This arm RUNS the step: the
  // runner's ${{ }} substitution is performed here, a recording gh sits
  // on PATH, and the dispatched argv is the evidence. The re-arm's
  // standing laws (complete → no successor; permanent → stop for a
  // human; no exit → nothing to re-arm) had no executed judge before —
  // they run here too.
  it.skipIf(process.platform === 'win32')(
    'the publish walk publishes FROM THE RELEASE after its first mint — the re-arm step, RUN (rc.2 run 47461151821, 2026-12-05)',
    () => {
      type Step = { name?: string; 'if'?: string; run?: string }
      type Job = { 'if'?: string; steps?: Step[] }
      const doc = parseYaml(readFileSync(join(ROOT, '.github', 'workflows', 'release-publish.yml'), 'utf8')) as Record<string, unknown>
      const jobs = doc.jobs as Record<string, Job>
      const step = jobs.publish?.steps?.find((s) => s.name?.startsWith('Re-arm the walk'))
      expect(step, 'the publish job carries the Re-arm step').toBeDefined()
      expect(step?.['if'], 'the re-arm stands down once the walk budget is spent').toContain('inputs.attempts > 1')
      const script = step?.run
      expect(script, 'the Re-arm step is a run: block this harness can execute').toBeTypeOf('string')

      const INPUTS = { tag: 'v9.9.9-wall', attempts: 30, limit: 5 } as const
      const walk = (dist: string, publishExit: string | null) => {
        const dir = mkdtempSync(join(tmpdir(), 'melite-re-arm-'))
        try {
          const scenario: Record<string, string | number> = { ...INPUTS, dist }
          const substituted = script!.replace(/\$\{\{\s*inputs\.(\w+)\s*\}\}/g, (_whole, key: string) => {
            const value = scenario[key]
            expect(value, `the Re-arm step reads inputs.${key} — the harness must carry it`).toBeDefined()
            return String(value)
          })
          writeFileSync(join(dir, 'step.sh'), substituted)
          const bin = join(dir, 'bin')
          mkdirSync(bin)
          // a recording gh: one line per invocation, its argv — no network, no dispatch
          writeFileSync(join(bin, 'gh'), '#!/bin/sh\nprintf \'%s\\n\' "$*" >> "$REARM_LOG"\n', { mode: 0o755 })
          if (publishExit !== null) writeFileSync(join(dir, '.publish-exit'), publishExit)
          // census-allow: the subject IS a bash artifact — a workflow step that runs on ubuntu-24.04 only;
          // argv-form (no -c, no shell string), and the arm is win32-skipped above
          const r = spawnSync('bash', [join(dir, 'step.sh')], { // census-allow
            cwd: dir,
            encoding: 'utf8',
            env: {
              ...process.env,
              PATH: `${bin}${delimiter}${process.env.PATH ?? ''}`,
              GITHUB_REF_NAME: 'main',
              REARM_LOG: join(dir, 'gh.log'),
            },
          })
          const log = join(dir, 'gh.log')
          const calls = existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter((l) => l !== '') : []
          return { code: r.status, calls, out: `${r.stdout}${r.stderr}` }
        } finally {
          rmSync(dir, { recursive: true, force: true })
        }
      }

      // THE LAW
      const afterMint = walk('mint', '4')
      expect(afterMint.code, afterMint.out).toBe(0)
      expect(afterMint.calls, 'a batch boundary (exit 4) re-arms exactly one successor').toHaveLength(1)
      const successor = afterMint.calls[0] ?? ''
      expect(successor, "a mint walk's successor publishes FROM THE RELEASE — never a re-mint").toContain('-f dist=release-assets')
      expect(successor, 'the successor keeps the tag').toContain(`-f tag=${INPUTS.tag}`)
      expect(successor, 'the budget is spent by one').toContain('-f attempts=29')
      expect(successor, 'the batch size rides along').toContain(`-f limit=${INPUTS.limit}`)
      expect(successor, 'the successor is dispatched on the ref the walk ran on').toContain('--ref main')
      expect(afterMint.out, 'the log names the lane the successor runs in').toContain('(release-assets)')
      const fromRelease = walk('release-assets', '3')
      expect(fromRelease.code, fromRelease.out).toBe(0)
      expect(fromRelease.calls, 'a window-blocked release-assets walk re-arms exactly one successor').toHaveLength(1)
      expect(fromRelease.calls[0], 'a release-assets walk stays one').toContain('-f dist=release-assets')

      // THE STANDING RE-ARM LAWS, RUN
      const complete = walk('mint', '0')
      expect(complete.code, complete.out).toBe(0)
      expect(complete.calls, 'exit 0 — the set is complete; no successor').toHaveLength(0)
      const permanent = walk('mint', '1')
      expect(permanent.code, 'exit 1 — a permanent publish failure stops the chain for a human').toBe(1)
      expect(permanent.calls, 'no successor is dispatched behind a permanent failure').toHaveLength(0)
      const silent = walk('mint', null)
      expect(silent.code, silent.out).toBe(0)
      expect(silent.calls, 'no exit recorded — nothing to re-arm').toHaveLength(0)

      // THE DISPATCH IS ONE THE WORKFLOW ACCEPTS, INTO A LANE THAT EXISTS
      const on = (doc.on ?? doc.true ?? doc.True) as {
        workflow_dispatch: { inputs: Record<string, { type?: string; options?: string[]; default?: string }> }
      }
      const dist = on.workflow_dispatch.inputs.dist
      expect(dist?.type, 'dist is a choice input — an unknown lane is refused at dispatch').toBe('choice')
      expect(dist?.options, 'both lanes are declared').toEqual(['mint', 'release-assets'])
      expect(jobs.fetch?.['if'], 'the fetch lane is the release-assets lane').toBe("inputs.dist == 'release-assets'")
      expect(jobs.pack?.['if'], 'the mint lane is the mint lane').toBe("inputs.dist == 'mint'")
      expect(jobs.rehearse?.['if'], 'a skipped mint does not skip the sequence (needs propagates skips)').toMatch(/needs\.pack\.result == 'skipped'/)
    },
  )
})
