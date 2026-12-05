#!/usr/bin/env node
// tools/publish-watchdog.mjs — THE PUBLISH WATCHDOG'S JUDGE AND HAND.
// (rc.2, 2026-12-05: the publish chain died at 35/84 and the watchdog
// built for exactly that was switched off.)
//
// The publish walk paces itself: each walk publishes `limit` packages
// and dispatches its successor at the batch boundary. Every way that
// chain dies WITHOUT a successor is this tool's case — a Mint fast-fail
// (run 47461151821: one transient GitHub 502 mid-clobber left the
// release at 81 of 86 assets), a cancelled run, a run that never
// starts. It reads THE RELEASE, decides one action, performs it:
//
//   stand-down          a publish walk is alive or queued; the newest
//                       release is not a publish sequence; or its set is
//                       whole and fully live on npm
//   arm mint            the release's set is HOLED — a manifest row's
//                       tarball is not a release asset. The mint rebuilds
//                       the whole set; its successor then walks from the
//                       release (release-publish.yml's re-arm).
//   arm release-assets  the set is whole and the npm census is incomplete
//
// THE SEQUENCE IS NOT CONFIGURATION. The judge derives it from the
// newest non-draft GitHub release and that release's own
// release-manifest.json — the mint's roster (every package name,
// version, tarball file, sha256; the file tools/publish-npm.mjs gates
// every tarball against). The first watchdog (2026-10-30) read two
// hand-maintained inputs, a RELEASE_TAG env pair and
// tools/release-set.json, and switched itself off at census complete;
// the next three sequences (0.3.0-alpha, rc.1, rc.2) were walked with
// it pointed at v0.2.2-alpha and disabled. Nothing here is
// per-sequence, and nothing here switches the watchdog off.
//
// usage: node tools/publish-watchdog.mjs --repo OWNER/NAME --ref BRANCH
//          [--publish-workflow release-publish.yml] [--attempts 30]
//          [--limit 5] [--dry-run] [--json]
// exit: 0 decided (stood down, or armed); 2 UNDECIDABLE — no census could
//       be taken, a manifest contradicts its release, a read or the
//       dispatch failed. A red watchdog run is the alarm; it never arms
//       on a guess.
import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const MANIFEST_ASSET = 'release-manifest.json'

/** THE DECISION TABLE. Pure: every row is one wall arm. */
export function decide(obs) {
  if (obs.alive > 0) {
    // first, unconditionally: a mint in flight LOOKS holed (it deletes
    // and re-uploads), and a walk that just published LOOKS incomplete
    return { action: 'stand-down', reason: `a publish walk is alive or queued (${obs.alive})` }
  }
  const release = obs.release
  if (!release) return { action: 'stand-down', reason: 'the repository carries no release — nothing to publish' }
  const tarballs = obs.assets.filter((a) => a.endsWith('.tgz')).length
  const manifest = obs.manifest
  if (!manifest) {
    if (tarballs > 0) {
      return {
        action: 'arm',
        dist: 'mint',
        reason: `${release.tag} carries ${tarballs} tarballs but no ${MANIFEST_ASSET} — a broken upload; the mint rebuilds the set`,
      }
    }
    return { action: 'stand-down', reason: `${release.tag} carries no ${MANIFEST_ASSET} — not a publish sequence` }
  }
  if (manifest.tag !== release.tag) {
    return { action: 'fail', reason: `${MANIFEST_ASSET} on ${release.tag} names ${manifest.tag}` }
  }
  if (!Array.isArray(manifest.packages) || manifest.packages.length === 0) {
    return { action: 'fail', reason: `${MANIFEST_ASSET} on ${release.tag} carries no packages` }
  }
  const files = new Set(obs.assets)
  const holed = manifest.packages.filter((p) => !files.has(p.file))
  if (holed.length > 0) {
    const names = holed.slice(0, 5).map((p) => p.file).join(' ')
    return {
      action: 'arm',
      dist: 'mint',
      reason: `${release.tag}'s set is holed — ${holed.length} of ${manifest.packages.length} manifest tarballs are not release assets: ${names}`,
    }
  }
  const census = obs.census
  if (!census) return { action: 'fail', reason: 'the set is whole but no census was taken' }
  if (census.missing.length === 0) {
    return { action: 'stand-down', reason: `${release.tag} is fully published — census ${census.live.length}/${manifest.packages.length}` }
  }
  return {
    action: 'arm',
    dist: 'release-assets',
    reason: `census ${census.live.length}/${manifest.packages.length} of ${release.tag} — missing: ${census.missing.slice(0, 5).join(' ')}`,
  }
}

/** Publish runs that have not completed (queued, in progress, waiting,
 *  requested) are alive; a completed run is not, whatever it concluded. */
export function countAlive(runs) {
  return runs.filter((r) => r.status !== 'completed').length
}

/** The newest non-draft release. `gh release list` answers newest first;
 *  the order is re-derived here: it is a contract, not a courtesy. */
export function newestRelease(releases) {
  return (
    [...releases]
      .filter((r) => !r.isDraft)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0] ?? null
  )
}

/** The one process door (gh, npm): no shell, argv-form. A wall seats a
 *  recording stub by overriding it or by putting executables on PATH. */
export const processDoor = async (cmd, args) => {
  const { stdout } = await promisify(execFile)(cmd, args, { maxBuffer: 64 << 20 })
  return stdout
}

/** Is `pkg@version` readable on the registry? A missing version is npm's
 *  E404; ANY OTHER failure (EAI_AGAIN, ETIMEDOUT, E403 …) is an
 *  undecidable census, not an unpublished package — it throws, and the
 *  run goes red instead of arming a walk against a dead registry. */
export async function isLive(run, pkg) {
  let out
  try {
    out = await run('npm', ['view', `${pkg.name}@${pkg.version}`, 'version', '--json', '--loglevel=error'])
  } catch (err) {
    const stderr = String(err?.stderr ?? '')
    // npm's codes are E404/E403 … AND EAI_AGAIN, ETIMEDOUT, ECONNRESET
    const code = /npm error code ([A-Z0-9_]+)/.exec(stderr)?.[1]
    if (code === 'E404') return false
    const why = code ? `npm ${code}` : (err?.message ?? 'unknown error')
    throw new Error(`census undecidable for ${pkg.name}@${pkg.version}: ${why}`)
  }
  return JSON.parse(out) === pkg.version
}

/** Every manifest package, probed `width` at a time. */
export async function census(run, packages, width = 8) {
  const live = []
  const missing = []
  let next = 0
  const worker = async () => {
    for (;;) {
      const pkg = packages[next++]
      if (!pkg) return
      if (await isLive(run, pkg)) live.push(pkg.name)
      else missing.push(pkg.name)
    }
  }
  await Promise.all(Array.from({ length: Math.min(width, packages.length) }, worker))
  return { live, missing }
}

/** Reads every observation the table needs. */
export async function observe({ run, repo, publishWorkflow, dir }) {
  const json = async (cmd, args) => JSON.parse(await run(cmd, args))
  const runs = await json('gh', [
    'run', 'list', '--repo', repo, '--workflow', publishWorkflow, '--limit', '20', '--json', 'databaseId,status',
  ])
  const alive = countAlive(runs)
  // a live walk decides the run: nothing else is read
  if (alive > 0) return { alive, release: null, assets: [], manifest: null, census: null }
  const releases = await json('gh', [
    'release', 'list', '--repo', repo, '--exclude-drafts', '--limit', '5', '--json', 'tagName,createdAt,isDraft',
  ])
  const newest = newestRelease(releases)
  if (!newest) return { alive, release: null, assets: [], manifest: null, census: null }
  const tag = newest.tagName
  const assets = (await json('gh', ['release', 'view', tag, '--repo', repo, '--json', 'assets'])).assets.map(
    (a) => a.name,
  )
  let manifest = null
  if (assets.includes(MANIFEST_ASSET)) {
    await run('gh', ['release', 'download', tag, '--repo', repo, '--pattern', MANIFEST_ASSET, '--dir', dir])
    manifest = JSON.parse(readFileSync(join(dir, MANIFEST_ASSET), 'utf8'))
  }
  // the census is read only when the table can reach it: a manifest of
  // this release whose every tarball is a release asset
  const packages = manifest && manifest.tag === tag && Array.isArray(manifest.packages) ? manifest.packages : []
  const whole = packages.length > 0 && packages.every((p) => assets.includes(p.file))
  return {
    alive,
    release: { tag },
    assets,
    manifest,
    census: whole ? await census(run, packages) : null,
  }
}

export function parseArgs(argv) {
  const out = { publishWorkflow: 'release-publish.yml', attempts: 30, limit: 5, dryRun: false, json: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dry-run') out.dryRun = true
    else if (a === '--json') out.json = true
    else if (a === '--repo') out.repo = argv[++i]
    else if (a === '--ref') out.ref = argv[++i]
    else if (a === '--publish-workflow') out.publishWorkflow = argv[++i]
    else if (a === '--attempts') out.attempts = Number(argv[++i])
    else if (a === '--limit') out.limit = Number(argv[++i])
    else throw new Error(`unknown argument: ${a}`)
  }
  if (!out.repo || !out.ref) throw new Error('usage: node tools/publish-watchdog.mjs --repo OWNER/NAME --ref BRANCH [--dry-run] [--json]')
  return out
}

/** Observes, decides, acts. Returns the process exit code. */
export async function main(argv, { run = processDoor, log = console.log, dir } = {}) {
  const opts = parseArgs(argv)
  const scratch = dir ?? mkdtempSync(join(tmpdir(), 'publish-watchdog-'))
  try {
    const obs = await observe({ run, repo: opts.repo, publishWorkflow: opts.publishWorkflow, dir: scratch })
    const decision = decide(obs)
    if (decision.action === 'fail') {
      log(`watchdog: UNDECIDABLE — ${decision.reason}`)
      if (opts.json) log(JSON.stringify({ obs, decision }))
      return 2
    }
    let armed = false
    if (decision.action === 'arm') {
      if (opts.dryRun) {
        log(`watchdog: dry run — would dispatch ${decision.dist}`)
      } else {
        await run('gh', [
          'workflow', 'run', opts.publishWorkflow, '--repo', opts.repo, '--ref', opts.ref,
          '-f', `tag=${obs.release.tag}`, '-f', `dist=${decision.dist}`,
          '-f', `attempts=${opts.attempts}`, '-f', `limit=${opts.limit}`,
        ])
        armed = true
      }
    }
    const head = decision.action === 'arm' ? `ARM ${decision.dist}${armed ? '' : ' (dry run)'}` : 'stand down'
    log(`watchdog: ${head} — ${decision.reason}`)
    if (opts.json) log(JSON.stringify({ obs, decision }))
    return 0
  } finally {
    if (!dir) rmSync(scratch, { recursive: true, force: true })
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (err) => {
      console.error(`watchdog: UNDECIDABLE — ${err?.message ?? err}`)
      process.exit(2)
    },
  )
}
