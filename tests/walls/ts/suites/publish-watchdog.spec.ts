// publish-watchdog.spec.ts — THE PUBLISH WATCHDOG RIDES THE RELEASE
// (rc.2, 2026-12-05). The publish chain died at 35/84 — one transient
// GitHub 502 killed the seventh walk's Mint — and the never-die watchdog
// built for exactly that (2026-10-30, "five separate strandings") was
// switched off: it read a RELEASE_TAG env pair and tools/release-set.json,
// both hand-maintained, both stale (v0.2.2-alpha / v0.2.3-rc.3), and it
// disabled itself at census complete. The next three sequences (0.3.0-alpha,
// rc.1, rc.2) were walked unwatched. The line was revived by an operator
// who happened to be looking.
//
// THE CONTRACT: the watchdog derives the sequence from the newest
// non-draft release's OWN release-manifest.json; a holed release set arms
// a MINT, a whole set with an incomplete npm census arms a
// release-assets walk, a live walk / a complete sequence / a non-publish
// release stands down, and an undecidable state is red and arms nothing.
// No input is per-sequence and no step switches the watchdog off. The
// publish workflow's Mint wakes it at the start of every sequence.
//
// Arms: the decision table (pure, one per row) + the alive census + the
// release pick + the npm probe's error classes; the real CLI end to end
// against recording gh/npm stubs (the read path AND the hand); both
// workflow laws from parsed YAML.
import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse as parseYaml } from 'yaml'

const ROOT = join(import.meta.dirname, '../../../..')
const TOOL = join(ROOT, 'tools', 'publish-watchdog.mjs')

type Pkg = { name: string; version: string; file: string; sha256: string; bytes: number }
type Obs = {
  alive: number
  release: { tag: string } | null
  assets: string[]
  manifest: { tag: string; packages: Pkg[] } | null
  census: { live: string[]; missing: string[] } | null
}
type Decision = { action: 'stand-down' | 'arm' | 'fail'; dist?: 'mint' | 'release-assets'; reason: string }
type Door = (cmd: string, args: string[]) => Promise<string>
type Watchdog = {
  decide(obs: Obs): Decision
  countAlive(runs: { status: string }[]): number
  newestRelease<T extends { tagName: string; createdAt: string; isDraft: boolean }>(rows: T[]): T | null
  isLive(run: Door, pkg: { name: string; version: string }): Promise<boolean>
  main(argv: string[], deps: { run: Door; log: (line: string) => void; dir: string }): Promise<number>
}
const load = async (): Promise<Watchdog> => import(pathToFileURL(TOOL).href)

/** A whole rc.2-shaped release: three packages, every tarball an asset. */
const PKGS: Pkg[] = ['@melite/contracts', '@melite/cards', '@melite/engine-agent'].map((name, i) => ({
  name,
  version: '0.3.0-rc.2',
  file: `melite-${name.split('/')[1]}-0.3.0-rc.2.tgz`,
  sha256: String(i).repeat(64),
  bytes: 1000 + i,
}))
const FILES = PKGS.map((p) => p.file)
/** the registry's own spelling of a package row: `name@version` */
const SPECS = PKGS.map((p) => `${p.name}@${p.version}`)
const whole = (over: Partial<Obs> = {}): Obs => ({
  alive: 0,
  release: { tag: 'v0.3.0-rc.2' },
  assets: ['release-manifest.json', 'order.txt', ...FILES],
  manifest: { tag: 'v0.3.0-rc.2', packages: PKGS },
  census: { live: [], missing: PKGS.map((p) => p.name) },
  ...over,
})

describe('THE PUBLISH WATCHDOG RIDES THE RELEASE (rc.2 chain break, 2026-12-05)', () => {
  it('THE DECISION TABLE — every row, on its own path', async () => {
    const wd = await load()
    // a live walk decides the run — even against a holed set and an incomplete
    // census (a mint in flight LOOKS holed; a walk that just published LOOKS
    // incomplete)
    const live = wd.decide(whole({ alive: 2, assets: ['release-manifest.json'] }))
    expect(live, 'a live walk stands the watchdog down before anything is read').toEqual({
      action: 'stand-down',
      reason: 'a publish walk is alive or queued (2)',
    })
    expect(wd.decide({ ...whole(), release: null }).action, 'no release at all').toBe('stand-down')
    const bare = { ...whole(), manifest: null, assets: ['source.zip'] }
    expect(wd.decide(bare), 'a release with no manifest and no tarballs is not a publish sequence').toMatchObject({
      action: 'stand-down',
    })
    expect(wd.decide(bare).reason).toContain('not a publish sequence')
    const broken = wd.decide({ ...bare, assets: ['a.tgz', 'b.tgz'] })
    expect(broken, 'tarballs without their manifest: a broken upload arms a mint').toMatchObject({ action: 'arm', dist: 'mint' })
    expect(broken.reason).toContain('2 tarballs but no release-manifest.json')
    expect(wd.decide(whole({ manifest: { tag: 'v0.3.0-rc.1', packages: PKGS } })), 'a manifest naming another tag').toMatchObject({
      action: 'fail',
    })
    expect(wd.decide(whole({ manifest: { tag: 'v0.3.0-rc.2', packages: [] } })), 'an empty manifest').toMatchObject({ action: 'fail' })
    // THE BURN'S OWN ROW: five tarballs deleted, their re-uploads dead
    const holed = wd.decide(whole({ assets: ['release-manifest.json', 'order.txt', FILES[0]!] }))
    expect(holed).toMatchObject({ action: 'arm', dist: 'mint' })
    expect(holed.reason).toContain('2 of 3 manifest tarballs are not release assets')
    expect(holed.reason, 'the reason names a missing file').toContain(FILES[1])
    expect(wd.decide(whole({ census: null })).action, 'whole set, no census taken').toBe('fail')
    const done = wd.decide(whole({ census: { live: PKGS.map((p) => p.name), missing: [] } }))
    expect(done, 'a complete sequence stands down').toMatchObject({ action: 'stand-down' })
    expect(done.reason).toContain('fully published — census 3/3')
    const walk = wd.decide(whole({ census: { live: [PKGS[0]!.name], missing: PKGS.slice(1).map((p) => p.name) } }))
    expect(walk).toMatchObject({ action: 'arm', dist: 'release-assets' })
    expect(walk.reason).toContain('census 1/3 of v0.3.0-rc.2')
    expect(walk.reason).toContain(PKGS[1]!.name)
  })

  it('the alive census: not-completed is alive, whatever a completed run concluded', async () => {
    const wd = await load()
    const rows = [
      { status: 'in_progress' },
      { status: 'queued' },
      { status: 'waiting' },
      { status: 'requested' },
      { status: 'completed' },
      { status: 'completed' },
    ]
    expect(wd.countAlive(rows), 'four unfinished runs among six').toBe(4)
    expect(wd.countAlive([{ status: 'completed' }]), 'a dead walk (completed, any conclusion) is not alive').toBe(0)
  })

  it('the release pick: the newest non-draft release, whatever order the API answered in', async () => {
    const wd = await load()
    const rc2 = { tagName: 'v0.3.0-rc.2', createdAt: '2026-12-04T16:18:00Z', isDraft: false }
    const rc1 = { tagName: 'v0.3.0-rc.1', createdAt: '2026-11-19T20:04:04Z', isDraft: false }
    const rc3draft = { tagName: 'v0.3.0-rc.3', createdAt: '2026-12-06T00:00:00Z', isDraft: true }
    expect(wd.newestRelease([rc1, rc2, rc3draft])?.tagName, 'oldest first, a draft newest').toBe('v0.3.0-rc.2')
    expect(wd.newestRelease([rc2]), 'alone').toBe(rc2)
    expect(wd.newestRelease([rc3draft]), 'only a draft').toBeNull()
    expect(wd.newestRelease([]), 'no releases').toBeNull()
  })

  it('the npm probe: E404 is an unpublished package; every other failure is an undecidable census', async () => {
    const wd = await load()
    const pkg = { name: '@melite/cards', version: '0.3.0-rc.2' }
    const ok: Door = async () => '"0.3.0-rc.2"\n'
    const absent: Door = async () => {
      throw Object.assign(new Error('Command failed'), { stderr: 'npm error code E404\nnpm error 404 Not Found' })
    }
    const down: Door = async () => {
      throw Object.assign(new Error('Command failed'), { stderr: 'npm error code EAI_AGAIN\nnpm error request to registry failed' })
    }
    expect(await wd.isLive(ok, pkg), 'the registry answers the version').toBe(true)
    expect(await wd.isLive(absent, pkg), 'E404 — the package is simply not published yet').toBe(false)
    await expect(wd.isLive(down, pkg), 'a dead registry must RED the run, never count as 84 missing packages').rejects.toThrow(
      /census undecidable for @melite\/cards@0\.3\.0-rc\.2: npm EAI_AGAIN/,
    )
  })

  it('THE REAL CLI, END TO END — the read path and the hand, against recording gh/npm stubs', async () => {
    const wd = await load()
    type State = {
      runs: { databaseId: number; status: string }[]
      assets: string[]
      /** the live roster, as `name@version` */
      live: string[]
      registryDown?: boolean
    }
    const run = (state: State): { code: number | null; out: string; calls: string[][] } => {
      const dir = mkdtempSync(join(tmpdir(), 'melite-watchdog-wall-'))
      try {
        const bin = join(dir, 'bin')
        mkdirSync(bin)
        // a recording gh: answers the four reads from a state file, logs every argv
        writeFileSync(
          join(bin, 'gh'),
          [
            '#!/usr/bin/env node',
            "const fs = require('node:fs'), path = require('node:path');",
            'const argv = process.argv.slice(2), [group, verb, ...rest] = argv;',
            "const state = JSON.parse(fs.readFileSync(process.env.WATCHDOG_WALL_STATE, 'utf8'));",
            "fs.appendFileSync(process.env.WATCHDOG_WALL_LOG, JSON.stringify(argv) + '\\n');",
            "const manifest = { tag: 'v0.3.0-rc.2', packages: state.packages };",
            "if (group === 'run' && verb === 'list') process.stdout.write(JSON.stringify(state.runs));",
            "else if (group === 'release' && verb === 'list') process.stdout.write(JSON.stringify([{ tagName: 'v0.3.0-rc.2', createdAt: '2026-12-04T16:18:00Z', isDraft: false }]));",
            "else if (group === 'release' && verb === 'view') process.stdout.write(JSON.stringify({ assets: state.assets.map((name) => ({ name })) }));",
            "else if (group === 'release' && verb === 'download') fs.writeFileSync(path.join(rest[rest.indexOf('--dir') + 1], 'release-manifest.json'), JSON.stringify(manifest));",
            "else if (group === 'workflow' && verb === 'run') process.exit(0);",
            "else { console.error('stub gh: unexpected ' + argv.join(' ')); process.exit(3) }",
            '',
          ].join('\n'),
          { mode: 0o755 },
        )
        // a recording npm: the live roster answers the version; the rest are E404 —
        // or the registry is down and every probe is EAI_AGAIN
        writeFileSync(
          join(bin, 'npm'),
          [
            '#!/usr/bin/env node',
            "const fs = require('node:fs');",
            "const argv = process.argv.slice(2), spec = argv[1];",
            "const state = JSON.parse(fs.readFileSync(process.env.WATCHDOG_WALL_STATE, 'utf8'));",
            "fs.appendFileSync(process.env.WATCHDOG_WALL_LOG, JSON.stringify(argv) + '\\n');",
            "if (state.registryDown) { console.error('npm error code EAI_AGAIN'); process.exit(1) }",
            "if (state.live.includes(spec)) { console.log(JSON.stringify(spec.slice(spec.lastIndexOf('@') + 1))); process.exit(0) }",
            "console.error('npm error code E404'); process.exit(1)",
            '',
          ].join('\n'),
          { mode: 0o755 },
        )
        chmodSync(join(bin, 'gh'), 0o755)
        chmodSync(join(bin, 'npm'), 0o755)
        const stateFile = join(dir, 'state.json')
        const logFile = join(dir, 'calls.log')
        writeFileSync(stateFile, JSON.stringify({ ...state, packages: PKGS }))
        const r = spawnSync(
          process.execPath,
          [TOOL, '--repo', 'o/r', '--ref', 'main', '--publish-workflow', 'release-publish.yml', '--json'],
          {
            encoding: 'utf8',
            env: {
              ...process.env,
              PATH: `${bin}${delimiter}${process.env.PATH ?? ''}`,
              WATCHDOG_WALL_STATE: stateFile,
              WATCHDOG_WALL_LOG: logFile,
            },
          },
        )
        const calls = readFileSync(logFile, 'utf8').split('\n').filter((l) => l !== '').map((l) => JSON.parse(l) as string[])
        return { code: r.status, out: `${r.stdout}${r.stderr}`, calls }
      } finally {
        rmSync(dir, { recursive: true, force: true })
      }
    }
    const dispatches = (calls: string[][]) => calls.filter((c) => c[0] === 'workflow' && c[1] === 'run')
    const probes = (calls: string[][]) => calls.filter((c) => c[0] === 'view')

    // A walk is alive: ONE read, no release reads, no probes, no dispatch
    const live = run({ runs: [{ databaseId: 1, status: 'in_progress' }], assets: [], live: [] })
    expect(live.code, live.out).toBe(0)
    expect(live.calls, 'a live walk is decided on the run list alone').toEqual([
      ['run', 'list', '--repo', 'o/r', '--workflow', 'release-publish.yml', '--limit', '20', '--json', 'databaseId,status'],
    ])
    expect(live.out).toContain('stand down — a publish walk is alive or queued (1)')

    // THE BURN: a holed set arms a MINT — the one walk that rebuilds the release
    const holed = run({
      runs: [],
      assets: ['release-manifest.json', 'order.txt', ...FILES.slice(0, 1)],
      live: [SPECS[0]!],
    })
    expect(holed.code, holed.out).toBe(0)
    expect(probes(holed.calls), 'a holed set needs no census').toHaveLength(0)
    expect(dispatches(holed.calls)).toEqual([
      [
        'workflow', 'run', 'release-publish.yml', '--repo', 'o/r', '--ref', 'main',
        '-f', 'tag=v0.3.0-rc.2', '-f', 'dist=mint', '-f', 'attempts=30', '-f', 'limit=5',
      ],
    ])
    expect(holed.out).toContain('ARM mint — v0.3.0-rc.2\'s set is holed — 2 of 3')

    // whole, census incomplete: the walk publishes FROM the release
    const walking = run({ runs: [{ databaseId: 9, status: 'completed' }], assets: ['release-manifest.json', ...FILES], live: [SPECS[0]!] })
    expect(walking.code, walking.out).toBe(0)
    expect(probes(walking.calls).map((c) => c[1]).sort()).toEqual(PKGS.map((p) => `${p.name}@0.3.0-rc.2`).sort())
    expect(dispatches(walking.calls)).toHaveLength(1)
    expect(dispatches(walking.calls)[0]).toContain('dist=release-assets')
    expect(walking.out).toContain('census 1/3 of v0.3.0-rc.2')

    // whole, fully published: nothing to do, forever
    const done = run({ runs: [], assets: ['release-manifest.json', ...FILES], live: SPECS })
    expect(done.code, done.out).toBe(0)
    expect(dispatches(done.calls), 'a complete sequence arms nothing').toHaveLength(0)
    expect(done.out).toContain('fully published — census 3/3')

    // the registry is down: RED, and nothing is armed against it
    const down = run({ runs: [], assets: ['release-manifest.json', ...FILES], live: [], registryDown: true })
    expect(down.code, down.out).toBe(2)
    expect(dispatches(down.calls), 'an undecidable census never arms').toHaveLength(0)
    expect(down.out).toContain('UNDECIDABLE')
    expect(down.out).toContain('EAI_AGAIN')

    // the table decides a real CLI run only through the real reads: the
    // exported door hands the same decision to an in-process caller
    const depsDir = mkdtempSync(join(tmpdir(), 'melite-watchdog-deps-'))
    try {
      const code = await wd.main(['--repo', 'o/r', '--ref', 'main'], {
        run: async (cmd, args) => {
          expect([cmd, ...args].join(' ')).toMatch(/^gh run list /)
          return '[{"databaseId":2,"status":"queued"}]'
        },
        log: () => {},
        dir: depsDir,
      })
      expect(code).toBe(0)
    } finally {
      rmSync(depsDir, { recursive: true, force: true })
    }
  })

  it('BOTH WORKFLOW LAWS, from parsed YAML — no per-sequence input, no off switch, the Mint wakes it', () => {
    type Step = { name?: string; run?: string; uses?: string }
    type Job = { 'if'?: string; permissions?: Record<string, string>; steps?: Step[] }
    const read = (rel: string) => parseYaml(readFileSync(join(ROOT, rel), 'utf8')) as Record<string, unknown>
    const watchdog = read('.github/workflows/publish-watchdog.yml')
    const wJobs = watchdog.jobs as Record<string, Job>
    const wText = JSON.stringify(watchdog)
    expect(wText, 'the watchdog never switches itself off — the 2026-10-30 retire step is the hole').not.toContain('workflow disable')
    expect(wText, 'no hand-maintained sequence pointer survives').not.toMatch(/RELEASE_TAG|RELEASE_VERSION/)
    expect(wText, 'the hand-frozen roster is not an input').not.toContain('release-set.json')
    const on = (watchdog.on ?? watchdog.true ?? watchdog.True) as { schedule: { cron: string }[] }
    expect(on.schedule?.[0]?.cron, 'the schedule is the ground truth (dispatched runs re-fire no listener)').toBe('*/15 * * * *')
    expect((watchdog.permissions as Record<string, string>).actions, 'the hand dispatches a workflow').toBe('write')
    const judge = wJobs.watchdog?.steps?.find((s) => s.run?.includes('tools/publish-watchdog.mjs'))
    expect(judge, 'the workflow runs the judge').toBeDefined()
    expect(judge?.uses, 'nothing else decides or arms').toBeUndefined()
    expect(wJobs.watchdog?.steps?.filter((s) => s.run !== undefined), 'ONE run step: the judge').toHaveLength(1)

    const publish = read('.github/workflows/release-publish.yml')
    const pJobs = publish.jobs as Record<string, Job>
    const pack = pJobs.pack
    expect(pack?.permissions?.actions, 'the Mint can wake the watchdog').toBe('write')
    // the actions scope follows the gh workflow calls and nothing else: the
    // publish job's is its re-arm's (`gh workflow run`), the fetch and
    // rehearsal jobs dispatch nothing and hold none
    expect(pJobs.publish?.permissions?.actions, 'the publish job re-arms its successor').toBe('write')
    for (const job of ['fetch', 'rehearse']) {
      expect(pJobs[job]?.permissions?.actions, `${job} dispatches nothing — no actions scope`).toBeUndefined()
      expect(JSON.stringify(pJobs[job]), `${job} makes no workflow call`).not.toMatch(/gh workflow /)
    }
    const workflowCalls = (job: Job | undefined) => (job?.steps ?? []).flatMap((s) => s.run?.match(/gh workflow \w+/g) ?? [])
    expect(workflowCalls(pack), 'the Mint job\'s one workflow call is the wake').toEqual(['gh workflow enable'])
    expect(workflowCalls(pJobs.publish), 'the publish job\'s one workflow call is its re-arm').toEqual(['gh workflow run'])
    const steps = pack?.steps ?? []
    const wake = steps.findIndex((s) => s.run?.includes('gh workflow enable publish-watchdog.yml'))
    const upload = steps.findIndex((s) => s.uses === 'actions/upload-artifact@v4')
    expect(wake, 'the Mint wakes the watchdog').toBeGreaterThanOrEqual(0)
    expect(upload).toBeGreaterThanOrEqual(0)
    expect(wake, '…only once the whole mint pipeline has succeeded (a failed mint is no sequence)').toBeGreaterThan(upload)
    expect(wake, 'the wake is the last step of the Mint job').toBe(steps.length - 1)
    for (const job of ['publish', 'fetch']) {
      expect(JSON.stringify(pJobs[job]), `${job} never disables the watchdog`).not.toContain('workflow disable')
    }
  })
})
