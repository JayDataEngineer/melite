import { describe, it, expect } from "vitest";
import { assertGraphGolden } from "../../../../tests/helpers/graph-golden.ts";
import { ComposeRefusal } from "@melite/comfyui-card-kit/errors";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync, execFileSync } from "node:child_process";
import { readCommittedBatch } from "../lib/committed-batch.ts";

// GATE REGRESSIONS — one pin per WEDGE this estate has actually been
// wedged on (2026-10-10, the operator's law: "make sure we are
// making regression tests, we don't want to be wedged here again").
//
// Every wall here guards a gate SHAPE, not a behaviour: the incident
// class is always the same — a wall existed on paper, judged
// nothing, and the wedge surfaced days later as a phantom red or a
// silent pass. Textual pins are the honest tool for gate shape: the
// config IS the gate, and a regression is a config edit.

const REPO = join(import.meta.dirname, "..", "..", "..", "..");

function read(path: string): string {
  return readFileSync(join(REPO, path), "utf8");
}

// The COMMITTED-bytes law (a landing's bytes are judged the moment
// they commit; a working-tree read judges churn the landing never
// committed — 2026-10-20) lives in tests/walls/ts/lib/committed-batch.ts
// now: the same `git show` bytes, one spawn instead of one per file
// (class F1/F2, 2026-10-31).

describe("THE HOOK THAT CRIED RED (the SIGPIPE wedge)", () => {
  it("the walls job redirects to a file and propagates vitest's exit code", () => {
    // THE WEDGE: three commits bounced on a phantom red — the full
    // fleet's ~128s of output through lefthook's capture pipe
    // SIGPIPE'd node AFTER a fully-green summary (6037 passed, ✗
    // anyway), while the same command bare exited 0. The cure: the
    // fleet writes to a file; the verdict rides the last lines and
    // vitest's own exit code. A future edit back to bare piping is
    // exactly the edit this pin exists to catch.
    const yml = read("lefthook.yml");
    // (2026-11-06) the split key rides the PUSH seat: every
    // commit-stage job moved to pre-push (operator order
    // 2026-10-16, lefthook.yml's NO COMMIT HOOKS header) and the
    // key stayed behind on "staged anything", splitting an empty
    // string — every arm below greened on a hook that had moved.
    const walls = yml.split("- name: walls (pushed anything)")[1]?.split("- name:")[0] ?? "";
    // (2026-11-17) the mechanics this arm guards MOVED HOME: the
    // walls job runs the walls-node lease wrapper
    // (tools/hook-walls-leased.mjs, commit e27716429) — an unchanged
    // tree carries the prior green instead of paying the node suite
    // twice per push. The SIGPIPE cure is no longer inline shell to
    // pin; it is the wrapper's own run shape, judged here directly.
    expect(walls, "the walls job still exists in lefthook.yml").toContain(
      "node tools/hook-walls-leased.mjs",
    );
    const hook = read("tools/hook-walls-leased.mjs");
    // the wrapper must still fire the suite itself — a lease carry
    // that forgot the run is a walls seat that judges nothing on a
    // changed tree
    expect(hook, "the leased run is the node project").toContain(
      '"--project", "node"',
    );
    expect(hook, "the fleet must write to a file, never a closing pipe").toMatch(
      // /var/tmp, not /tmp: this box's /tmp janitor killed the log
      // between redirect and tail twice (2026-10-12); the repo-local
      // .scratch is the one tree the janitor provably never touches.
      // PER-RUN (2026-10-13): the path carries the PID because two
      // hook runs used to share one file — the loser's `>` truncate
      // made it tail the winner's verdict.
      /\.scratch\/hook-walls-node\.\$\{process\.pid\}\.log/,
    );
    expect(hook, "the hook's temp tree rides the janitor-free /var/tmp, PER RUN").toMatch(
      /mkdtempSync\(join\(tmpdir\(\) === "\/tmp" \? "\/var\/tmp" : tmpdir\(\), "melite-walls-XXXXXX"\)\)/,
    );
    // and the run's own tree goes with the run — a fixed dir let two
    // hook runs sweep each other's LIVE trees through the tmp
    // sweeper's 1s mtime fence
    expect(hook, "the run's temp tree is removed when the hook ends").toMatch(
      /rmSync\(tmp, \{ recursive: true, force: true \}\)/,
    );
    expect(hook, "vitest's exit code must reach lefthook verbatim").toContain(
      "process.exit(status)",
    );
  });
});

describe("THE FRESH-CLONE HOOK (GT-01/GT-02, the round-5 gate audit)", () => {
  // GT-02: the walls run redirects into .scratch/, which a fresh
  // clone does not have — the redirect fails before vitest starts,
  // and the hook refused having judged nothing. The cure is mkdir -p
  // ahead of the redirect; this arm pins the ORDER, because the mkdir
  // landing anywhere after the redirect is the same dead hook.
  // GT-01: the run line must also keep its two mechanisms — no
  // `glob:` narrowing (a glob on the staged set lets the walls skip
  // most commits) and the log-keep branch (a red run keeps its log
  // for the name).
  // (2026-11-17) GT-01/GT-02 moved home with the walls-node lease:
  // the mkdir/redirect/order and the log-keep branch are the
  // wrapper's (tools/hook-walls-leased.mjs) run shape now; the
  // no-glob law stays a lefthook.yml judgement — a `glob:` key
  // narrows lefthook's file set regardless of what the job runs.
  const yml = read("lefthook.yml");
  const walls = yml.split("- name: walls (pushed anything)")[1]?.split("- name:")[0] ?? "";
  const hook = read("tools/hook-walls-leased.mjs");

  it("the .scratch dir is created before the walls log redirects into it", () => {
    expect(hook, "the leased wrapper exists").toContain("hook-walls-leased.mjs");
    const mkdirAt = hook.indexOf('mkdirSync(join(REPO, ".scratch")');
    const redirectAt = hook.indexOf("hook-walls-node.${process.pid}.log");
    expect(mkdirAt, "the run creates .scratch").toBeGreaterThan(-1);
    expect(redirectAt, "the run redirects into .scratch").toBeGreaterThan(-1);
    expect(mkdirAt, "mkdir precedes the redirect (after it, the hook judges nothing on a fresh clone)")
      .toBeLessThan(redirectAt);
  });

  // THE QUICK-SEAT CEILING (2026-11-28, push #4): the leased seat runs
  // the WHOLE node project beside the box's standing load — three
  // boot-heavy arms (sweep-benches, cardsCompose, manage-lora-fetch)
  // starved past the scoped 30s ceiling in one run, each a different
  // victim, while the coverage seat passed them at its stretched one.
  // The seat declares its pool through loaded-wait's slower-box door
  // and the config's default budget follows that door — two seats,
  // one law; either half missing rebuilds the starvation.
  // THE FULL BATTERY IS THE THIRD SEAT (push #7, same day): its
  // `vitest run` tier spawned with the bare process env, so the same
  // two victims starved again at 30s while the leased seat beside it
  // held 60s. Every vitest tier the battery spawns rides the same
  // door, an operator-set ceiling standing.
  it("the leased quick seat declares its ceiling through the slower-box door, and the boot budget follows it", () => {
    expect(hook).toMatch(/env\.MELITE_LOADED_WAIT_MS \?\?= "60000"/);
    const config = read("vitest.config.ts");
    expect(config).toMatch(/testTimeout: Math\.max\(30_000 \* BOOT_POOL_STRETCH, LOADED_WAIT\(\)\)/);
    expect(config).toMatch(/hookTimeout: Math\.max\(30_000 \* BOOT_POOL_STRETCH, LOADED_WAIT\(\)\)/);
    const battery = read("tools/hook-full-battery.mjs");
    expect(battery, "the battery's vitest tiers inherit no ceiling: the spawn's default env must carry the door")
      .toMatch(/env: opts\.env \?\? batteryEnv/);
    expect(battery, "an operator-set ceiling must stand over the battery's default")
      .toMatch(/MELITE_LOADED_WAIT_MS: process\.env\.MELITE_LOADED_WAIT_MS \?\? "60000"/);
  });

  it("the walls job stages the whole tree (no glob:) and keeps the log on red", () => {
    // GT-01: a `glob:` key on the job narrows lefthook's file set —
    // most commits would skip the walls entirely while the job name
    // still reads green in the hook's summary.
    expect(walls, "no glob: may narrow the walls job's staged set").not.toMatch(/^\s*glob:/m);
    // the log-keep branch: a red run's evidence survives — the
    // failure exit fires BEFORE the green-path rm of the log file
    const exitAt = hook.indexOf("process.exit(status)");
    const rmLogAt = hook.indexOf("rmSync(logPath, { force: true })");
    expect(exitAt, "a red run exits on vitest's own status").toBeGreaterThan(-1);
    expect(rmLogAt, "the log rm exists (the green path cleans up)").toBeGreaterThan(-1);
    expect(exitAt, "the red exit precedes the log rm — a red run keeps its log")
      .toBeLessThan(rmLogAt);
  });
});

describe("THE REPO TIER (tools/ + tests/ typed by nothing)", () => {
  it("the tier script names the repo config and runs it as an arm", () => {
    // THE WEDGE: tools/ and the repo-level tests/ (harness, helpers,
    // e2e) were typed by NOTHING until li-aq.5; its first sweep
    // found six live defects. If the arm is deleted from the script,
    // the plane goes dark again — silently, because the package loop
    // never covered it.
    // C-M9 (the wall audit, 2026-09-28): the second pin
    // (`/repo tier/`) matched the CONSOLE STRINGS — delete the
    // spawnSync that runs the repo tier, keep the two log lines, and
    // the arm still passed with the plane dark. The arm is now
    // pinned by its FUNCTIONAL call shape: the repo tier's tsc runs
    // through an awaited tsc call whose argv names the tracked
    // config, and its failure branch increments the failure tally
    // (the script exits non-zero on a red tier). The call went
    // async with the pool fix (0141a7ea) — spawnSync became
    // execFileP; the pin follows the call shape, not the spelling.
    const script = read("scripts/typecheck-tests.mjs");
    const call = script.match(
      /execFileP\(\s*process\.execPath\s*,\s*\[tsc\s*,\s*"--noEmit"\s*,\s*"-p"\s*,\s*"tsconfig\.repotier\.json"\]/,
    );
    expect(call, "the repo tier runs through the awaited tsc call naming tsconfig.repotier.json").not.toBeNull();
    // and the failure branch of THAT call feeds the exit tally (a
    // run whose result is ignored would report green while dark)
    const after = script.slice((call?.index ?? 0) + (call?.[0].length ?? 0), (call?.index ?? 0) + 700);
    expect(after).toMatch(/failed\+\+|status\s*!==?\s*0|status\s*===\s*0/);
    // the console line survives as the operator's receipt
    expect(script).toMatch(/repo tier/);
  });

  it("the tracked config exists and covers tools/, tests/helpers, tests/e2e", () => {
    const cfgPath = join(REPO, "tsconfig.repotier.json");
    expect(existsSync(cfgPath), "tsconfig.repotier.json must stay tracked at the root").toBe(true);
    const cfg = read("tsconfig.repotier.json");
    expect(cfg).toContain('"tools/**/*.ts"');
    // (LAYOUT LAW, 2026-11-19) the loose tests/*.ts face is GONE —
    // the tier judges tests/helpers/** (harness + global-sweep moved
    // there) and tests/e2e/**. A returning bare tests/*.ts include
    // would re-open the loose-file door the layout wall bans.
    expect(cfg).toContain('"tests/helpers/**/*.ts"');
    expect(cfg).toContain('"tests/e2e/**/*.ts"');
    expect(cfg).not.toContain('"tests/*.ts"');
  });
});

describe("THE SHIP'S GATE ORDER (build before typecheck, --no-build skipping gates)", () => {
  const ship = read("scripts/ship-lane.mjs");

  it("the typecheck net runs BEFORE the build guard, on every ship", () => {
    // THE WEDGE: the builds ran first (a red build still emitted —
    // no noEmitOnError), and --no-build skipped EVERY gate. The
    // order is the gate: the net's say must precede the DO_BUILD
    // conditional, and the build loop must live inside it.
    const netAt = ship.indexOf('say("TYPECHECK every package');
    const guardAt = ship.indexOf("if (DO_BUILD === 1)");
    expect(netAt).toBeGreaterThan(-1);
    expect(guardAt).toBeGreaterThan(-1);
    expect(netAt, "the net must judge the tree before any emit").toBeLessThan(guardAt);
    const buildSay = ship.indexOf('say("BUILD the compiled-lib packages');
    expect(buildSay).toBeGreaterThan(guardAt);
  });

  it("--no-build keeps the gates (the tier arm rides outside the guard too)", () => {
    const tierAt = ship.indexOf("TYPECHECK the test tier + the repo tier");
    expect(tierAt).toBeGreaterThan(-1);
    expect(tierAt, "a restart-only ship must still typecheck the tiers").toBeLessThan(
      ship.indexOf("if (DO_BUILD === 1)"),
    );
  });

  it("the ship's refusals are BEHAVIOURAL (a bogus --unit exits 2, prints FAIL, refuses before any gate)", () => {
    // THE M9 KILL: this arm judged the playbook by substring — four
    // regexes over the ship script's text — while the script's own
    // refusal path had never been executed by anything but the
    // operator. The first behavioural probe caught a live bug every
    // regex blessed: the --unit refusal called bad() before it was
    // defined, so the console said "command not found" where the
    // FAIL line belonged. Behaviour is the receipt now.
    // NODE-BY-RULING (operator 2026-11-19: "THIS IS NPM AND PYTHON,
    // NOT SHELL SCRIPT"): the playbook is a node script — its syntax
    // check is node's own, and the refusal probe spawns node.
    const syntax = spawnSync(process.execPath, ["--check", join(REPO, "scripts/ship-lane.mjs")]); // census-allow
    expect(syntax.status, "ship-lane.mjs must stay syntactically whole").toBe(0);
    const res = spawnSync(
      process.execPath,
      [join(REPO, "scripts/ship-lane.mjs"), "--unit", "bogus.service"],
      { encoding: "utf8", timeout: 15000 },
    );
    expect(res.status, "an unsanctioned --unit must refuse (exit 2)").toBe(2);
    const out = res.stdout + res.stderr;
    expect(out).toMatch(/FAIL/);
    expect(out).toMatch(/sanctioned lane/);
    expect(out, "the refusal is EARLY — no gate section may run first").not.toMatch(/== /);
  });

  it("the lane-rebuild patch gate refuses a MISSING patch as RENDER REFUSED, never a stack trace", () => {
    // THE PORT-ERA HOLE (port-crew-lane finding, 2026-11-19): the .sh
    // read its patch with a clean "cat: no such file" refusal voice;
    // the first .mjs port read it bare — a missing cordis.patch.yml
    // crashed node with ERR_MODULE-era stack noise instead of the
    // RENDER REFUSED line. A launcher's refusal must stay refusal-
    // shaped. Depth is a source pin + parse check: the script is a
    // GPU-seat launcher and never runs inside a wall.
    const src = readFileSync(join(REPO, "scripts/lane-rebuild.mjs"), "utf8");
    const syntax = spawnSync(process.execPath, ["--check", join(REPO, "scripts/lane-rebuild.mjs")]); // census-allow
    expect(syntax.status, "lane-rebuild.mjs must stay syntactically whole").toBe(0);
    expect(
      src.includes("fs.existsSync(PATCH) ? fs.readFileSync(PATCH") ,
      "the patch read lost its existsSync guard — a missing cordis.patch.yml crashes with a stack trace instead of the RENDER REFUSED exit-1 refusal",
    ).toBe(true);
  });

  it("every compiled package carries noEmitOnError (a red build must not emit)", async () => {
    // THE WEDGE: without noEmitOnError the build's failure exit came
    // AFTER the stale lib was already on disk — the ship failed and
    // the damage shipped anyway on the next restart.
    // THE ROSTER IS DERIVED (2026-10-13, the ship audit): the ship
    // script no longer hand-lists COMPILED — a package is compiled iff
    // the host imports it from lib/, decided by its own manifest. This
    // wall asks the SAME question the way the ship does, by RUNNING
    // the ship's own derivation (imported from the port — the node era
    // exports it, zero second implementations to drift), so a new
    // compiled package is judged the moment it joins the set.
    const shipMod = await import(pathToFileURL(join(REPO, "scripts/ship-lane.mjs")).href);
    const pkgs = shipMod.deriveCompiled(REPO).map((p: string) => relative(REPO, p));
    expect(pkgs.length, "the derivation returned a roster").toBeGreaterThan(0);
    // The estate's compiled half must never empty out: a derivation
    // that silently returns nothing would ship a host with no lib.
    for (const p of pkgs) {
      // DUAL-FACE F4 (2026-10-17): a solution-only root ("files": [],
      // references only) carries no program — its emit face is
      // tsconfig.build.json, so THAT is where noEmitOnError must ride.
      // A single-face package keeps pinning it at the root.
      const root = read(`${p}/tsconfig.json`);
      const face = /"files"\s*:\s*\[\s*\]/u.test(root) ? `${p}/tsconfig.build.json` : `${p}/tsconfig.json`;
      expect(read(face), `${face} must pin "noEmitOnError": true (the emit face)`).toContain('"noEmitOnError": true');
    }
  });
});

describe("THE PRE-PUSH BATTERY'S FLEET (round-6, 2026-10-13)", () => {
  it("the battery runs every vitest project, never a narrowed one", () => {
    // The pre-commit job runs `--project node` for speed, so the dom
    // / dom18 / deck projects had no local owner; the CI unit job
    // that runs them fires on main/master only. The battery is the
    // last local gate before a push and must run the whole fleet.
    const battery = read("tools/hook-full-battery.mjs");
    // spawnTee is the battery's tier runner (the show-all rework,
    // 2026-11-17: live tee + captured tail for the one-run report).
    // The argv law is unchanged: full fleet, never a --project cut.
    const spawn = battery.match(/spawnTee\((?:\w+,\s*)?["']?vitest["']?,\s*\[([^\]]*)\]/);
    expect(spawn, "the battery spawns vitest").not.toBeNull();
    expect(spawn![1], "the battery's vitest argv names no --project (a narrowed fleet hides the dom/deck seats)")
      .not.toContain("--project");
  });
});

describe("THE COVERAGE RATCHET'S OWN EXCLUSIONS (GT-08, the round-5 gate audit)", () => {
  it("every coverage-exclude literal names a real file", () => {
    // An exclude row pointing at a deleted file excludes nothing —
    // it keeps a dead exemption's name alive after the exemption
    // died, and the ratchet cannot shrink a row that is not real.
    const cfg = read("vitest.config.ts");
    const covAt = cfg.indexOf("coverage: {");
    expect(covAt, "the coverage block exists").toBeGreaterThan(-1);
    const open = cfg.indexOf("exclude: [", covAt);
    expect(open, "the coverage exclude block exists").toBeGreaterThan(-1);
    const block = cfg.slice(open, cfg.indexOf("]", open));
    const literals = [...block.matchAll(/'(packages\/[^']+)'/g)]
      .map((m) => m[1]!)
      .filter((p) => !p.includes("*")); // glob rows name classes, not files
    expect(literals.length, "the exclude block carries package-path literals — the parse is armed").toBeGreaterThan(5);
    const ghosts = literals.filter((p) => !existsSync(join(REPO, p)));
    expect(ghosts, `coverage excludes naming deleted files: ${ghosts.join(", ")}`).toEqual([]);
  });
});

describe("THE DANGLING STORE PATH (round-6, 2026-10-13)", () => {
  it("no tracked file pins a pnpm store path by exact version", () => {
    // node_modules/.pnpm/<pkg>@<x.y.z>/ is a LOCKFILE artifact: the
    // next bump leaves the literal dangling and whatever named it
    // dies at load or ENOENT. The class hit React (the web lane's
    // hardcoded react@19.2.8 went red when the store moved to
    // 19.3.0) and typescript (the repo tier's compiler pin). Both
    // now derive their paths; this arm keeps a third instance out.
    //
    // THE JUDGE READS THE COMMITTED TREE (git grep over HEAD), never
    // the working tree: the wall's subject is the TRACKED bytes —
    // what a clone carries — and a working-tree read judges churn
    // the landing never committed (a lib file deleted mid-rebuild
    // ENOENT'd the whole sweep on 2026-10-20, red with zero
    // offenders). A real landing commits its file; the next run
    // judges it here by name.
    const offenders: string[] = [];
    const PATTERN = "node_modules/\\.pnpm/[A-Za-z@/_-]+@[0-9]+\\.[0-9]+\\.[0-9]+";
    const r = spawnSync("git", [
      "grep", "-o", "-E", PATTERN, "HEAD", "--",
      "*.ts", "*.tsx", "*.mjs", "*.js", "*.json", "*.sh", "*.yml",
    ], { cwd: REPO, encoding: "utf8" });
    // git grep exits 1 on zero matches — that is the clean verdict,
    // not a failure; anything else is a broken sweep.
    if (r.status !== 0 && r.status !== 1) {
      throw new Error(`the committed-tree sweep failed (git grep status ${r.status}): ${r.stderr}`);
    }
    for (const line of (r.stdout ?? "").split("\n")) {
      if (line === "") continue;
      // git grep -o HEAD emits `HEAD:<path>:<match>` — the wall's
      // offender voice names the tracked path and the first literal.
      const rest = line.slice(line.indexOf(":") + 1);
      const sep = rest.indexOf(":");
      const path = rest.slice(0, sep);
      if (!offenders.some((o) => o.startsWith(`${path}: `))) {
        offenders.push(`${path}: ${rest.slice(sep + 1)}`);
      }
    }
    expect(offenders, `tracked files pinning a pnpm store version path: ${offenders.join(" | ")}`).toEqual([]);
  });

  it("the compiler has one derivation, and both repo-tier seats use it", () => {
    expect(existsSync(join(REPO, "tools", "tsc-path.mjs")), "tools/tsc-path.mjs exists").toBe(true);
    const helper = read("tools/tsc-path.mjs");
    expect(helper, "the helper follows the workspace's own resolution").toContain("workspaceTally");
    for (const seat of ["scripts/typecheck-tests.mjs", "scripts/ship-lane.mjs"]) {
      expect(read(seat), `${seat} resolves the compiler through the helper`).toContain("tsc-path.mjs");
    }
  });
});

describe("THE LAX TRIPLE (strict:false anywhere)", () => {
  it("no package tsconfig turns strict (or its halves) off", () => {
    // THE WEDGE: card-view was the estate's only strict:false +
    // strictNullChecks:false + noImplicitAny:false triple — 8 src
    // defects and 19 spec ones lived under it, invisible. The pin:
    // the triple may never return, in any package, under any name.
    const offenders: string[] = [];
    const walk = (dir: string, depth: number): void => {
      let entries;
      try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return }
      for (const e of entries) {
        if (e.name === "node_modules" || e.name.startsWith(".")) continue;
        const p = join(dir, e.name);
        if (e.isDirectory() && depth < 2) walk(p, depth + 1);
        if (e.name === "tsconfig.json" && e.isFile()) {
          const body = readFileSync(p, "utf8");
          if (/"strict":\s*false/.test(body) ||
              /"strictNullChecks":\s*false/.test(body) ||
              /"noImplicitAny":\s*false/.test(body)) {
            offenders.push(p.replace(REPO + "/", ""));
          }
        }
      }
    };
    walk(join(REPO, "packages"), 0);
    expect(offenders, `lax tsconfigs: ${offenders.join(", ")}`).toEqual([]);
  });
});

describe("THE DRIFT FLOOR (>= 85 let packages go dark)", () => {
  it("the discovery pin is exact — no floor form remains, and the number is LIVE", () => {
    // THE WEDGE: expect(count).toBeGreaterThanOrEqual(85) let the
    // count drift silently down to 85 while packages went dark, and
    // never heard a new package at all. The exact pin's own
    // regression is the floor FORM creeping back into the spec.
    // C-C5 (the wall audit, 2026-09-28): the ban only matched 80s —
    // a `>= 70` or `>= 120` floor walked past — and the meta-pin
    // HARDCODED 88, so the two literals could drift apart silently.
    // The ban is total now (ANY numeric floor on the count), and the
    // expected number is DERIVED by the same walk the gate itself
    // runs: adding a package without touching the gate's literal
    // fails HERE, with the arithmetic spelled out.
    const gate = read("tests/walls/ts/suites/typecheck-gate.spec.ts");
    expect(gate, "no numeric floor may replace the exact pin (any decade)").not.toMatch(/toBeGreaterThanOrEqual\(\d+\)/);
    // The pin became a DERIVED EQUALITY (the flake audit, 2026-10-15):
    // the gate compares the discovered net against every package
    // directory in the tree, so a package added without a tsconfig
    // fails by construction and nothing needs hand-editing. What must
    // not come back is a COUNT: any `toBe(<number>)` on the census
    // would reintroduce the arithmetic chore this wall policed.
    expect(gate, "the census is derived — a pinned count must not return").not.toMatch(/toBe\(\d+\)/);
    // derive the live count exactly as the gate does
    const live: string[] = [];
    const walk = (dir: string, depth: number): void => {
      let entries;
      try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return }
      for (const e of entries) {
        if (e.name === "node_modules" || e.name.startsWith(".")) continue;
        const p = join(dir, e.name);
        if (e.isDirectory() && depth < 2) walk(p, depth + 1);
        else if (e.isFile() && e.name === "tsconfig.json") live.push(dir);
      }
    };
    walk(join(REPO, "packages"), 0);
    expect(live.length, "census floor: the walk sees the estate (the derivation rotted)").toBeGreaterThan(10);
    // the gate must compare that SAME walk against the package set —
    // the equality is the pin now, and it is derived from the tree
    expect(gate, "the gate derives its census from the package tree").toMatch(/manifestDirs/);
  });
});

describe("THE STALE-LIB SHIP (a green ship must prove the lane runs THIS tree)", () => {
  // THE WEDGE (the lane audit's P0-3, 2026-10-10): the ship's only
  // content receipt greped a marker string inside the built lib —
  // a string that predates the fixes of the day — so a --no-build
  // ship passed every gate and probe while the lane kept running
  // the old code (the assertWiringAtSubmit era). The receipt is a
  // CONTENT STAMP now: src hashed at build time, re-verified on
  // every ship, --no-build included.
  const ship = read("scripts/ship-lane.mjs");

  it("writes the src stamp in BOTH build loops", () => {
    expect(ship).toMatch(/writeStamp\(p\);\n\s+ok\(p\);/);
    expect(ship).toMatch(/writeStamp\(p\);\n\s+ok\(p \+ " client bundle"\);/);
  });

  it("verifies the stamps OUTSIDE the DO_BUILD guard (--no-build keeps the gate)", () => {
    // the verify call must sit AFTER the build section's last line —
    // outside the `if (DO_BUILD === 1)` block, so --no-build runs it too
    const buildEnd = ship.indexOf("no client bundle carries a removed face");
    const verifyAt = ship.indexOf("verifyStamps(COMPILED, CLIENT_BUNDLES) !== 0");
    expect(buildEnd).toBeGreaterThan(-1);
    expect(verifyAt).toBeGreaterThan(buildEnd);
  });

  it("a stamp mismatch REFUSES with the cure (re-run without --no-build)", () => {
    expect(ship).toMatch(/is STALE .*re-run WITHOUT --no-build/);
  });

  it("THE STALE-FACE VOCABULARY IS DERIVED FROM THE WALLS' HELPER and judges EVERY client bundle (the li-ba stroke)", () => {
    // F3 (the deferred findings): the gate grepped ONE literal
    // ("STALE TAB") on ONE bundle while the walls' helper spells the
    // full five-pattern ban — four faces could ride any other
    // bundle green, and a sixth pattern added to the helper would
    // never reach the gate. The extraction, the census floor, and
    // the all-bundles loop are all pinned now, and the extraction is
    // EXECUTED here against the live helper so a helper shape the
    // port's parser cannot parse reds in the suite, not silently at
    // ship time. (NODE PORT, 2026-11-19: the sed|paste pipeline is
    // now an in-process line.match — same BRE semantics, `i?` the
    // optional i, line must END in `/i?,` with no trailing space.)
    expect(ship).toContain('const m = line.match(/^  \\/(.*)\\/i?,$/);');
    expect(ship).toContain("tests/walls/helpers/stale-tab-vocabulary.ts");
    expect(ship).toContain('STALE_RE.split("|").length - 1 < 4');
    expect(ship).toContain("for (const p of CLIENT_BUNDLES)");
    expect(ship).toContain('new RegExp(STALE_RE, "i")');
    // the derivation is REAL: replay the gate's own extraction and
    // compare against the helper's declared bodies — byte-for-byte
    // the port's parser, strictness included: a line substitutes
    // only when it ENDS in `/i?,` — no trailing whitespace (a
    // looser JS `declared` regex would let the ship gate and this
    // replay diverge on a sloppy helper line).
    const helper = read("tests/walls/helpers/stale-tab-vocabulary.ts");
    const declared = [...helper.matchAll(/^  \/(.+)\/i?,\s*$/gm)].map((m) => m[1]);
    expect(declared.length, "the helper still declares the five faces").toBeGreaterThanOrEqual(5);
    const extracted = helper
      .split("\n")
      .map((line) => /^  \/(.*)\/i?,$/u.exec(line)?.[1])
      .filter((body) => body !== undefined)
      .join("|");
    expect(extracted).toBe(declared.join("|"));
  });

  it("the studio lane refuses a host log that carries a module-resolution failure", () => {
    // The stale-lib wedge again, at the DOOR: the lane booted green
    // while the host silently skipped a capability behind a
    // "Cannot find module" line. Playwright's verdict alone cannot
    // see the host's own log; the lane scans it and refuses.
    const lane = read("scripts/e2e-studio-lane.mjs");
    expect(lane, "the lane owns the studio host door").toContain("e2e-studio-lane.mjs");
    expect(lane, "the host-log verdict scans the failure class").toContain('logContains(LOG, "Cannot find module")');
  });

  it("the studio lane refuses a host whose boot carried activation failures", () => {
    // The 3-entry boot: dsh-app-boot warns "N entries did not
    // activate" for OPTIONAL entries and still serves. The lane run
    // that taught this burned 1.1h starving thirteen specs on a
    // half-dead host (the dead estate/tools entries emptied the
    // catalog API). A boot diagnostic is never benign here either.
    const lane = read("scripts/e2e-studio-lane.mjs");
    expect(lane, "the boot verdict scans the activation-failure class").toContain('logContains(LOG, "did not activate")');
    expect(lane, "the refusal names the dead entries, not just the count").toContain("/did not activate|failed to import/");
  });

  it("THE SET-U LAW — every E2E_* env seat in the lane is defaulted or guard-read (run 44498457238)", () => {
    // 2026-11-19: the CI studio step (`E2E_STUDIO_REQUIRE=1 pnpm run
    // test:e2e:studio`) had its suite GREEN — 9 passed | 33 skipped —
    // when the job died: `scripts/e2e-studio-lane.sh: line 504:
    // E2E_STUDIO_DECK: unbound variable`. The script ran `set -euo
    // pipefail`; the deck leg referenced `$E2E_STUDIO_DECK` bare
    // while every other optional seat used `${VAR:-}`. A green suite
    // killed by teardown is the worst red class: nothing to read in
    // the test log. This arm derives the whole contract — every
    // E2E_* reference in the script must either carry a `:-` default
    // or name a variable the script itself exports. (Node port
    // 2026-11-19: node has no `set -u` — an unset read yields
    // `undefined`, never a crash — so the law rides the port's own
    // idiom: every E2E_* seat the lane reads carries an explicit
    // default (`process.env.X ??/|| default`) or is consumed only
    // through a truthiness guard (`if (process.env.X)` — the port's
    // `${VAR:-}`), and a bare use is legal only downstream of an
    // assignment (the token URL: the lane sets it after the boot,
    // reads it after the suite). An unset var can then never crash
    // the lane after its suite verdict.)
    const lane = read("scripts/e2e-studio-lane.mjs");
    const referenced = new Set<string>();
    for (const m of lane.matchAll(/process\.env\.(E2E_[A-Z_]+)/g)) referenced.add(m[1]!);
    expect(referenced.size, "the sweep must find env seats — a vacuous pass is the hole this arm closes").toBeGreaterThan(0);
    // classification is ^-anchored at each occurrence's own text — a
    // defaulted seat elsewhere in the file cannot launder a bare use.
    const ridesDefault = (at: number, name: string) =>
      new RegExp(`^process\\.env\\.${name}(?![A-Z_])\\s*(\\?\\?|\\|\\|)`).test(lane.slice(at));
    const isLvalue = (at: number, name: string) =>
      new RegExp(`^process\\.env\\.${name}(?![A-Z_])\\s*=(?!=)`).test(lane.slice(at));
    const setBefore = (at: number, name: string) =>
      new RegExp(`process\\.env\\.${name}(?![A-Z_])\\s*=(?!=)`).test(lane.slice(0, at));
    const guardRead = (at: number) =>
      /if \(!?$/.test(lane.slice(Math.max(0, at - 12), at));
    const bare = [...referenced].filter((name) => {
      for (const m of lane.matchAll(new RegExp(`process\\.env\\.${name}(?![A-Z_])`, "g"))) {
        const at = m.index!;
        if (ridesDefault(at, name) || isLvalue(at, name)) continue;
        if (setBefore(at, name) || guardRead(at)) continue;
        return true; // a bare read: the deck-class this arm exists for
      }
      return false;
    });
    expect(
      bare,
      `E2E_* env seats in e2e-studio-lane.mjs are neither defaulted (process.env.X ?? default) nor guard-read (if (process.env.X)) — an unset one must never crash the lane AFTER its suite verdict:\n  ${bare.join("\n  ")}`,
    ).toEqual([]);
  });

  it("the studio lane seeds its preview from a tracked asset when the AI screenshot is absent", () => {
    // 2026-10-30: the lane unconditionally cp'd the AI-gated
    // overflow screenshot (rail-overflow.png — written by
    // rail-overflow.spec.ts, itself skipped without MELITE_E2E_AI=1,
    // and never committed), dying on every keyless clone before one
    // spec ran. The seed tile needs a servable <img>, not that
    // screenshot: the lane prefers the fresh AI artifact when the
    // keyed lane produced one, else the tracked static fallback.
    const lane = read("scripts/e2e-studio-lane.mjs");
    expect(lane, "the lane falls back to the tracked seed preview").toContain("laneseed-preview.png");
    const asset = "packages/web/melite-card-view/e2e/assets/laneseed-preview.png";
    const tracked = execFileSync("git", ["ls-files", "--", asset], { cwd: REPO, encoding: "utf8" }).trim();
    expect(tracked, "the fallback preview must be committed — an untracked asset is the same hole one layer down").toBe(asset);
  });
});

describe("THE COMMITTED LIB (an emitted import Node can actually resolve)", () => {
  // The studio lane's host booted and silently logged "card-plane
  // cross-validation skipped: Cannot find module …/lib/mods/packs.ts"
  // (2026-10-13): src/cardDefs.ts dynamic-imports './mods/packs.ts',
  // the committed lib was stale, and the emitted JS still carried the
  // .ts specifier — unresolvable under plain Node. GT-06's untracked
  // sweep judges only ADDED lib files; staleness that breaks runtime
  // imports had no judge. Two signatures, both machine-checked here:
  // a relative .ts specifier in emitted JS (the rewrite flag's
  // failure), and any relative specifier whose target file is absent.
  // Every tracked lib .js file, from git — any lib/ segment at any
  // depth, INCLUDING lib-root files. (2026-10-27) the derivation
  // rode a pathspec glob whose double-star segment never matches a
  // lib-ROOT file: lib/client.js, lib/index.js and every root
  // artifact escaped the census, the .ts-specifier arm and the
  // dangling-import arm below — the pin was self-consistent on a
  // 167-file subset of the true 578.
  const libFiles = execFileSync("git", ["ls-files"], { cwd: REPO, encoding: "utf8" })
    .split("\n")
    .filter((f) => /(^|\/)lib\/.*\.js$/.test(f));
  // THE CENSUS PIN (2026-10-12: the floor below was lowerable
  // silently — 165→100 greens while a wholesale deletion walks
  // through). The literal EQUALS the derived count (measured at
  // load on the settled tree — tracked files are index reads, so
  // the derivation is deterministic per tree state): a deletion
  // reds (derived < literal), lowering the literal below derived
  // reds, and a conscious addition forces the literal up. History:
  // 166 (2026-10-18 client consolidation) → 165 (THE QWEN FOLD,
  // 2026-10-26) → 152 (mid-reshape transient: the sweep's staged
  // package deletions minus 14 melite-tools tool libs the transient
  // index briefly dropped) → 166 (repinned 2026-10-12 on the settled
  // tree: the sweep's 13 package libs are gone AND the melite-tools
  // libs stand — b06f0ec6e "lib rebuild in step with src"; the
  // transient window's 152 was an index artifact, not a tree truth.
  // Recount at load, repin deliberately).
  // 166 → 167 (repinned 2026-10-27: the literal was mispinned at the
  // repin — the derived file list is byte-identical between the repin
  // commit 90bd40f33 and HEAD (diff of both sorted lists: empty), so
  // no lib was added or removed; the count never was 166. Verified
  // by derivation, not by bump-to-green.)
  // 167 → 578 (repinned 2026-10-27, same day: the derivation itself
  // was the hole — the pathspec never matched lib-ROOT files, so the
  // pin rode a 167-file subset while root artifacts walked past the
  // census, the .ts-specifier arm, and the dangling-import arm. The
  // derivation now filters `git ls-files` for any lib/ segment; 578
  // is the TRUE census recounted on the settled tree. Repin
  // deliberately, never bump-to-green.)
  // 578 → 574 (repinned 2026-11-02: the 2026-11-01 gate-honesty
  // audit measured 572 — the six retired-UI libs named there
  // (3d/ui railTabs, audio/ui viewers ×3, video/ui viewers ×2)
  // verified STILL absent from index and disk — then the tree grew
  // two genuine faces, both machine-mapped to src: the plane-canon
  // seat (@melite/contracts/lib/planes.js ← planes.ts, the L1–L4
  // refusal home) and one net surface addition from inter-session
  // package growth. All 574 indexed lib .js map to a real face
  // (src face, scripts face incl. the provision scripts' load-
  // bearing lib/src closure, mods face, generated face, typert
  // published files, tsdown client bundles, in-place UI viewer
  // faces) — derivation verified file-by-file, zero orphans.
  // Exact toBe(574) fires BOTH directions as before.)
  // 574 → 578 (repinned 2026-11-05: the copy-census campaign added
  // four locale-dictionary sources, each emitting one tracked lib
  // face — mask-studio paintCopy.js, card-base locales/chromeCopy.js,
  // card-deck assetsCopy.js, card-view chromeCopy.js — all four
  // machine-mapped to their src dicts, zero orphans.)
  // 578 → 581 (repinned 2026-11-05, the copy-scope extension: three
  // more dictionary sources each emitting one tracked lib face —
  // action_cards actionCopy.js ×2 (the two build units' own dicts)
  // and timeline timelineCopy.js. Verified by the added-file
  // diff-filter: exactly three new tracked lib .js, all dictionaries,
  // zero orphans.)
  // 581 → 580 (repinned 2026-11-05, the nativity-audit cures, lane
  // cordis @ eef848178: F1 demotes the timeline kit's unloaded client
  // face — lib/client.js + lib/client/index.js deleted (−2); F7's
  // motion one-truth rework adds lib/ui/studio/motionDoc.js +
  // useMotionDoc.js (+2); F2's re-home swaps the vendored
  // viser-timeline/motionTimelineState.js for timeline/motionTimelineState.js
  // + timeline/TimelineScrollbar.js (net +1); F6 deletes nothing
  // tracked (dist/ was tracked but not lib/.js). Verified by the
  // added-file diff-filter: +3 motion/timeline lib .js, −3 removed,
  // zero orphans.)
  // 2026-11-05 merge repin 580 → 579: lane 2's applyGuard deletion
  // (its consumers died with lane 1's guard removals) stages one
  // more tracked lib .js out — deliberate, same-change as the F-1
  // seam close (cures-2026-11-05-harness-seam.md).
  // 2026-11-06 repin 579 → 581: THE LORAS REFUSAL (8153a8a37)
  // ships first-party adapter seeds as tracked lib .js —
  // models/anima/lib/mods/loras.js + models/flux-klein/lib/mods/
  // loras.js, the pack's authored flavor rows the boot interlock
  // demands. Deliberate adds, same-change as the DECL.mods law.
  // 582 (2026-11-06): input-prep's committed lib joined the tree
  // (the ANNY-style crop studio, operator defect 3).
  // 585 (2026-10-17): E8 moved compose-probe into cordis scripts/
  // (one home, two runners — the faces-law finding) and added the
  // boot-address-set pair; the build plane emits their .js/.d.ts/.map.
  // 590 (2026-11-07): THE MASK ORDER — the boarding ships tracked
  // mods .js for five families that never carried a mods face
  // (anima, flux-klein, krea-2, z-image: lib/mods/mask.js each) plus
  // card-kit's shared primitive (lib/mods/bare-flavor.js); the three
  // qwen families already had a mods face (collapsed re-exports).
  // 594 (2026-11-07): THE MOSS BOARDING — the moss-image family's
  // first tracked lib face ships four .js (index, actions, mods/mask,
  // mods/loras); the kroma variant rows ride krea-2's existing
  // index.js (no new file). Deliberate adds, same-change as the
  // moss-image DECL.
  // 595 (2026-11-08): THE WINDOW-SPEC EMIT — slice 0's h3 window
  // projection seam ships lib/windowSpec.js (+ map) without its
  // repin; the emit is the landed face, the pin follows deliberately.
  // 596 (2026-11-08, (j) 77a468115): card-base's glb-stage.js — the
  // attached-mesh preview face — entered the tracked lib tree.
  // 601 (2026-11-09): five deliberate committed lib faces — the dsh
  // bump's typert-protocol subpaths (principal.js, remote-access.js,
  // remote-info.js), the fallback purge's stageViewPlane.js, and
  // input-prep's own root face index.js (the dual-face marker).
  // 603 (2026-10-21): two deliberate committed lib faces from the
  // run-row truth cure (94f2adf0e) landed unpinned — cardsLanesCopy.js
  // (the voice table the gate reads) and runtimeProvision.js (the
  // runtime-presence seam). Repinned at sequencing after the cell-fold
  // track settled the tree (audit input-prep-total F4; deferred off the
  // in-flight cardsLanes tree by the repo-heal charter).
  // 608 (2026-11-11): five deliberate committed lib faces — the
  // fibo2-edit boarding's four first faces (lib/index.js, lib/actions.js,
  // lib/mods/loras.js, lib/mods/mask.js) plus cordis's
  // lib/scripts/provision-shared-deps.js (the one-pack consolidation).
  // 609 (2026-10-21): estate/provisioning's lib/snapshot.js — the
  // snapshot_provisions cure's committed face (the Download-button
  // burn, a4214dfaa): the pure dest/channel halves the service arms
  // and the walls share. Landed unpinned in the same commit as the
  // ghost-name wall; repinned at the reopen-carry commit when the
  // census next read the tree.
  // 611 (2026-10-23): cordis's comfyui-vram dual faces (lib/ root +
  // lib/src/) — the vram headroom gate's module (commit 586982cf4's
  // emits, 80fa3c709): two committed .js faces for one new src.
  // 612 (2026-11-12): contracts' familyLane.js — the one-seat
  // migration's new module (commit 6925103d0) landed without this
  // repin; the walls run caught the drift the same night.
  // 613 (2026-10-27): card-kit's craft.js — the agent-flow rework's
  // slice 6 module (commit 57334986c), the card-owned craft seam.
  // 616 (2026-10-27, the wave-close reconciliation): three deliberate
  // lib faces landed unpinned across the cure wave — comfyui-cordis's
  // scripts/provision-instance-layout.js (the byo-attach writer, audit
  // 019 C4) and music3's decode.js + tier.js (the audio decode/step
  // tiers, audit 014); the staged-tree census read 614 mid-reconcile,
  // 616 once the wave's emits joined the index.
  // 617 (2026-10-27): h3's reshoot.js — the camera re-shoot chain module
  // (audit 024): VDA depth trio + CrossViewWarp double pass + the
  // disocclusion mask, armed per-compose on the h3 card.
  // 622 -> 618 (2026-11-12): the openjutsu lane DELETED by operator
  // order — viggle-animate's actions/index/mods-loras + openjutsu's
  // card/index (five lib faces) leave the tree.
  // 623 (2026-10-28): contracts' media-probe.js — the mp4/wav byte
  // probe's zero-dep seat (the clip-geometry stamp cure, commit
  // 20d0a760e); the harness-tools mp4-probe face is now its re-export.
  // 618 -> 625 (2026-11-12, inherited): the swap build's lib faces
  // (swap.js + the actions/reshoot/mods re-emits) joined the index
  // unpinned — staged by the swap session, repinned here the day the
  // repair build found them.
  // 625 -> 626 (2026-11-12): repair.js — the masked second-pass
  // renderer seat (Tier A repair, operator order "Okay do it all").
  // 626 -> 625 (2026-11-12): the lanpaint removal deletes
  // packages/models/qwen-img-edit-2511's mods/lanpaint face (src +
  // committed lib) — one tracked lib .js leaves the census by operator
  // order, repinned here deliberately.
  // 625 -> 626 (2026-11-12): managePreflight.js — audit 019 C3's
  // first-boot preflight core (the five-axis read the preflight verb
  // and the estate boot note ride), repinned with its landing.
  // 626 -> 627 (2026-11-12): extend.js — the h3 extend arm's
  // renderer seat (the extend-video flow's plan, report §3; the
  // wrapper row retired 2026-11-14, the card arm keeps the file),
  // repinned with its landing.
  // 627 -> 628 (2026-11-12): chainEdit.js — the masked-edit
  // unification's shared spine (renderMaskedEditChain; loadVideo +
  // h3MaskedEditPlane moved here from swap.js, one owner), repinned
  // with its landing.
  // 628 -> 629 (2026-11-12): timelineContract.js — §9 moved the window
  // composition solver (solveWindowComposition + the grid/overlap
  // constants) out of extend.ts into its own browser-safe module so the
  // studio and the compose door ask ONE home; the new lib face joined
  // the index with that landing and is repinned here.
  // 629 -> 630 (2026-11-12): refine.js — the h3 second-pass
  // renderer seat (F19, renderH3Refine; the RefineHandoff 2x
  // emission on the fifth mod bag), repinned with its landing.
  // 630 -> 631 (2026-11-12): chainUpscale.js — the deferred
  // ChainUpscale loop's renderer seat (renderH3ChainUpscale; the
  // segment-wise 2x second pass on the sixth mod bag), repinned
  // with its landing.
  // 631 -> 630 (2026-11-01, attributed, folded into this repin):
  // 23042c26c (the bootSweep twin-door cruft fold) deleted
  // estate-queue's resurrect.js and rebuilt libs without stepping
  // this pin — exactly the unjudged census step the exact-equality
  // arm exists to catch; the tree measured 630 before the cut.
  // 630 -> 628 (2026-11-01, the blender-lane removal): the
  // anycreature family leaves the tracked tree — its two lib .js
  // files (actions.js, index.js) go with the package.
  // 628 -> 630 (2026-11-03): the reshoot orb's two lib faces —
  // OrbitLeafCanvas.js (the orb canvas itself, round-20 commit
  // 150a15271, whose landing never stepped this pin) + orbCopy.js
  // (the orb's locale-owned copy module, same landing, its lib emit
  // committed round-21); repinned here deliberately, both attributed.
  // 630 -> 631 (2026-11-03): the one-spelling alias fold's new source
  // face (commit e284173f4, cards: serve + write land the canonical
  // seat) — its built lib alias-fold.js is the 631st tracked .js.
  // Repinned 631 -> 635 (2026-11-04, deliberate): the loras tray module
  // (lib/mods + lib/src/mods) and the authored-skill plane's two modules
  // (skillAuthored, skill-write) emit four new tracked .js files.
  // Repinned 635 -> 636 (2026-11-15, deliberate): the lora-extension
  // SSOT moved to web-kit/contracts (lora audit F2), and its built emit
  // packages/web-kit/contracts/lib/loraExtensions.js is the 636th
  // tracked .js — the engine seam re-exports it, so the lib rides.
  // Repinned 636 -> 637 (2026-11-15, deliberate): the video-edit matrix
  // seat (timeline rework stage 2a) emits packages/models/h3/lib/edit.js
  // — the 637th tracked .js.
  // Repinned 637 -> 638 (2026-11-09, deliberate): §0.4's SECOND_PASS
  // seat emits packages/models/h3/lib/secondPass.js — the 638th
  // tracked .js (the shared gate module the four call sites read).
  // Repinned 638 -> 644 (2026-11-09, deliberate): queue 11's form cure
  // seats the light emit leaf packages/video/h3-timeline/lib/ui/v2vFace.js
  // (the ./v2v-face host-delivery face); its tsc dependency closure
  // emits the pure plane beside it — six tracked .js in all.
  // Repinned 646 -> 642 (2026-11-09, the removal): the retired edit
  // family's emitted lib files die with its package. (644 -> 646
  // (2026-11-09 machine clock, deliberate): the
  // seam-vocabulary gate's plane rebuild (build-plane fixpoint) emits
  // the two newest models/h3 leaves into tracked lib — the census
  // follows the emitted truth.
  // Repinned 642 -> 643 (2026-11-09, the commissions arc): the
  // per-row starter-call blanking seats
  // packages/video/h3-timeline/lib/ui/studio/commissions.js — the
  // leaf landed with the inpaint-serve commit's lib restage. The
  // census follows the emitted truth.
  // Repinned 643 -> 644 (2026-11-10, the byte-blind-spot cure): the
  // zero-import models-input/scale-vocab leaf lands its tsc emit
  // packages/models/input/lib/scale-vocab.js — the census follows
  // the emitted truth.
  // Repinned 644 -> 643 (2026-11-14, the one-bench cuts verb): the
  // docGrid source died with its hand-rolled grid (the calls rows
  // are the one storage) and its emit
  // packages/video/h3-timeline/lib/ui/studio/docGrid.js died with
  // it — the census follows the emitted truth.
  // Repinned 643 -> 645 (2026-11-17, the conformance audits): the
  // rows-file location seat split out of userLoras (the lora census
  // law) lands its tsc emits — both of the package's emission
  // planes carry the new module
  // (comfyui-cordis/lib/lorasPathSeat.js + lib/src/lorasPathSeat.js)
  // — the census follows the emitted truth.
  // 653 (2026-11-11): the H3-Image pair lands — two new model
  // packages (h3-image, h3-image-edit), each emitting index/actions
  // JS + the mask mod.
  // 657 (2026-11-12): media-preview lands — host.js + the client
  // bundle (lib/client.js) + the client face's index/mediaDocument
  // emits, four tracked seats. 658 repinned 2026-11-12: the h3-timeline
  // prompt-gate handoff seats promptGate.js (cards-h3-prompt-gate).
  // (2026-11-17) 658 → 674: +16 tracked lib .js since e415605a2 —
  // 11 family-seats.js (the L3 wave, eda297f44) and the five seat
  // outputs between the prompt-gate repin and that wave. Zero
  // deletions; verified add-minus-del against the pin-setting commit.
  // (2026-11-18) 674 → 679: +5 — the voice-change card seat
  // (card.js + family-seats.js), the seed-vc family DECL
  // (index.js + actions.js), and the melite-tools contact-sheet
  // tool face. Zero deletions; add-minus-del verified against HEAD.
  // (2026-11-18) 679 → 680: +1 — the detached-menu anchor seam
  // (packages/web/card-base/lib/menu-anchor.js, the popup-burn
  // cure). Zero deletions; add-minus-del verified against HEAD.
  // (2026-11-22) 680 → 682: +2 — the h3 timeline contract moves
  // home (47515d7f6): packages/web-kit/contracts/lib/filmMix.js +
  // lib/timelineContract.js join (the models/h3 originals stay as
  // the family's re-export shim seats, already counted). Zero
  // deletions; --diff-filter=A is exactly these two files.
  // lib/aux-session-log.js joins (the drift-① cure's new emission
  // module — the aux-call plugin record writer, melite-tools' lib).
  // Zero deletions; --diff-filter=A is exactly this one file.
  // Two emissions join the plane: lib/engineQuiet.js (the manage
  // quiet law's one owner — the pin missed it at its own landing) and
  // lib/audioStamp.js (the h3 lane-stamp sentences' one owner — the
  // film loop and the extension read the same words). Zero deletions;
  // --diff-filter=A is exactly these two files.
  // (2026-11-28) 685 → 686: +1 — packages/web/card-base/lib/inputUrl.js
  // joins (the host-path currency cure, c43135373: every input seat
  // resolves a host path through the one owner). Zero deletions;
  // --diff-filter=A over 2554ed6ec..HEAD is exactly this one file.
  const LIB_CENSUS_PIN = 686;
  const specRe = /(?:from\s*|import\(\s*)(["'])(\.[^"']*)\1/g;

  it("the census is exact (a deletion OR a lowered floor reds — the count is pinned, not floored)", () => {
    expect(libFiles.length, `tracked lib .js files (pinned at ${LIB_CENSUS_PIN} — a deletion drops the derived count, a lowered literal breaks equality; repin deliberately)`).toBe(LIB_CENSUS_PIN);
  });

  it("the census is real (a wholesale lib deletion cannot green this arm)", () => {
    // 166 measured 2026-10-18: the tsdown client consolidation bundled
    // the per-file node faces into loader-factory client.js artifacts
    // (lib-sync proves the staged tree IS the build's fixpoint), so
    // the tracked .js census fell from the tsc-era 200+ — the floor
    // rides at the consolidated count, not the pruned history's.
    // 166 -> 165 (THE QWEN FOLD, 2026-10-26: qwen3-tts +
    // qwen3-tts-voicedesign merged into ONE family qwen3-tts — the
    // dead packages/models/qwen3-tts-voicedesign/ package (with its
    // committed lib) is deleted, so the tracked lib .js census drops;
    // this is a floor pin — a wholesale deletion still greens nothing
    // below the new floor).
    expect(libFiles.length, "tracked lib .js files").toBeGreaterThanOrEqual(LIB_CENSUS_PIN);
  });

  it("no emitted JS names a relative .ts specifier", () => {
    // THE BYTES ARRIVE IN ONE SPAWN (class F1, 2026-10-31): the arm
    // used to `git show HEAD:<f>` per lib file (~631 sequential
    // spawns) and blew the windows 30 s wall on spawn cost alone.
    // readCommittedBatch streams the identical bytes in one
    // `git cat-file --batch`, so the regex judges the identical
    // verdict (def-triage F1's gate: byte-identical offender set).
    const bodies = readCommittedBatch(libFiles, REPO);
    const offenders: string[] = [];
    for (const f of libFiles) {
      if (/(?:from\s*|import\(\s*)(["'])\.[^"']*\.ts\1/.test(bodies.get(f)!)) offenders.push(f);
    }
    expect(offenders, `emitted JS carrying a .ts specifier: ${offenders.join(" | ")}`).toEqual([]);
  });

  it("no emitted d.ts names a relative .ts specifier", () => {
    // (2026-10-27) a24e56923 shipped six contracts d.ts carrying
    // "./x.ts" specifiers: the hand-run build missed the build
    // face's rewriteRelativeImportExtensions, and the .js arm
    // above cannot see that class — a type-only package's
    // relative imports erase from JS emit, so the declaration
    // file is the only plane the specifier lives on. Same regex
    // law, own derivation (any lib/ segment, root included).
    // (2026-10-20) the bytes are the COMMITTED ones: the working
    // tree carries rebuild churn this wall must not judge — the
    // rebuild's own d.ts emit is judged when its landing commits.
    // THE FIRST COMMITTED READ REDS FOR REAL: 18 d.ts (16 card-kit +
    // krea-2 + qwen-img-21) carry "./x.ts" specifiers at HEAD —
    // 7da1ed576's lib rebuild bypassed build-plane's declaration
    // rewrite finisher, regressing the b4f769688-cured class. The
    // disk-reading sweep never saw it: the tree's own uncommitted
    // rebuild (the fix) masked HEAD. Cure: the rebuild rides
    // build-plane.mjs (never a raw-tsc bypass) and its landing
    // commits the emitted bytes.
    const dtsFiles = execFileSync("git", ["ls-files"], { cwd: REPO, encoding: "utf8" })
      .split("\n")
      .filter((f) => /(^|\/)lib\/.*\.d\.ts$/.test(f));
    // ONE spawn for the roster, ONE for the bytes (class F2,
    // 2026-10-31): the per-file `git show` fan-out here blew the
    // windows 30 s wall alongside the .js arm above.
    const bodies = readCommittedBatch(dtsFiles, REPO);
    const offenders: string[] = [];
    for (const f of dtsFiles) {
      if (/(?:from\s*|import\(\s*)(["'])\.[^"']*\.ts\1/.test(bodies.get(f)!)) offenders.push(f);
    }
    expect(offenders, `emitted d.ts carrying a .ts specifier: ${offenders.join(" | ")}`).toEqual([]);
  });

  it("every relative specifier in emitted JS resolves to a file on disk", () => {
    // "on disk" is the COMMITTED tree (the tracked roster): Node
    // resolves the served plane, and the served plane is what a
    // clone carries — a working-tree deletion of a tracked sibling
    // is churn, not a broken emit (2026-10-20).
    const tracked = new Set(execFileSync("git", ["ls-files"], { cwd: REPO, encoding: "utf8" }).split("\n"));
    // The bytes ride the same one-spawn batch as the specifier arms
    // (class F5 sweep, 2026-10-31): this arm was a third per-file
    // `git show` fan-out — the same windows spawn-tax class waiting
    // for the next slow leg.
    const bodies = readCommittedBatch(libFiles, REPO);
    const offenders: string[] = [];
    for (const f of libFiles) {
      for (const m of bodies.get(f)!.matchAll(specRe)) {
        const base = relative(REPO, join(REPO, f, "..", m[2]));
        const candidates = [
          base,
          `${base}.js`,
          `${base}.json`,
          `${base}/index.js`,
          `${base}/index.json`,
          `${base}/index.mjs`,
          `${base}/index.cjs`,
          `${base}/index.node`,
        ];
        if (!candidates.some((c) => tracked.has(c))) offenders.push(`${f} -> ${m[2]}`);
      }
    }
    expect(offenders, `emitted JS with a dangling relative import: ${offenders.join(" | ")}`).toEqual([]);
  });

  it("the build plane resolves its compiler through tsc-path (a store-first walk emits the stale bytes)", () => {
    // The stale-lib root (2026-10-13): build-plane.mjs picked the
    // store's FIRST typescript@ dir (5.7.3), whose emit rewrites only
    // VARIABLE dynamic-import specifiers — literal "./x.ts" survived,
    // and the battery's lib-sync arm rebuilt the stale bytes and
    // blessed them. The majority compiler (tsc-path.mjs, shared with
    // the typecheck gates and the ship lane) rewrites literals.
    const plane = read("tools/build-plane.mjs");
    expect(plane).toContain("tools/tsc-path.mjs");
    expect(plane).not.toContain("startsWith('typescript@')");
  });
});

describe("THE SHIP'S OWN HOLES (the lane audit's findings, 2026-10-10)", () => {
  const ship = read("scripts/ship-lane.mjs");

  /** Every manifest under packages/ carrying a ./client export row. */
  function discoveredRows(): Array<{ pkg: string; target: string; built: boolean }> {
    const discovered: Array<{ pkg: string; target: string; built: boolean }> = [];
    const walkPkgs = (dir: string, depth: number): void => {
      if (depth > 2) return;
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (!e.isDirectory() || e.name === "node_modules" || e.name.startsWith(".")) continue;
        const p = join(dir, e.name);
        const manifest = join(p, "package.json");
        if (existsSync(manifest)) {
          const data = JSON.parse(readFileSync(manifest, "utf8")) as {
            exports?: Record<string, { default?: string } | string>;
          };
          const client = data.exports?.["./client"];
          const target = typeof client === "string" ? client : client?.default;
          if (typeof target === "string") {
            // built = the FACTORY bundle the loader materializes
            // (GT6-08: an artifact-plane directory door under lib/ was
            // counted "built" while serving raw tsc ESM the browser
            // refused — "Cannot use import statement outside a
            // module", five entries did not activate)
            discovered.push({ pkg: p, target, built: target === "./lib/client.js" });
          }
        }
        walkPkgs(p, depth + 1);
      }
    };
    walkPkgs(join(REPO, "packages"), 0);
    return discovered;
  }

  it("the client-bundle list is DISCOVERED from the export map (a film UI edit shipped stale)", () => {
    // Three packages export ./client → ./lib/client.js (motion,
    // h3-timeline, img-to-mesh) and the browser fetches them like the
    // web ones — but a hand list omitted all three, so a film UI edit
    // "shipped green" while the operator ran yesterday's bytes. The
    // list is now derived from the export map itself.
    expect(ship).toContain('(data.exports ?? {})["./client"]');
    // C-M11 (the wall audit, 2026-09-28): the arm named THREE of the
    // packages the export map carries — a fourth built bundle would
    // have joined the ship while this arm watched three. The set is
    // DISCOVERED from every manifest now and pinned exactly: TEN
    // built bundles, every dsh.client seat compiled to lib (the
    // viewer's src-hot-load note was stale — no consumer serves src).
    const discovered = discoveredRows();
    expect(discovered.map((d) => [d.pkg.replace(`${REPO}/`, ""), d.target, d.built]).sort(),
      "every manifest carrying a ./client export, and whether it is BUILT")
      .toEqual([
        ["packages/3d/img-to-mesh", "./lib/client.js", true],
        // (2026-11-06): input-prep's client face — the ANNY-style
        // crop studio (operator defect 3). 10 rows.
        ["packages/image/input-prep", "./lib/client.js", true],
        ["packages/motion/motion", "./lib/client.js", true],
        ["packages/video/h3-timeline", "./lib/client.js", true],
        // (2026-11-05, lane 4's F1 demotion: web-kit/timeline's
        // client face is GONE — the kit is a build-time library now;
        // the viser zoom cluster lives in TimelineScrollbar.tsx and
        // the census row died with lib/client.js. 9 rows.)
        // THE ONE-ROW LAW: card-base's own graph row — the studio
        // atoms compile once here, every card client requires it.
        ["packages/web/card-base", "./lib/client.js", true],
        ["packages/web/infer-gallery", "./lib/client.js", true],
        // (2026-11-12): media-preview's client face — the share
        // door's video/audio preview seat. 11 rows.
        ["packages/web/media-preview", "./lib/client.js", true],
        ["packages/web/melite-card-deck", "./lib/client.js", true],
        ["packages/web/melite-card-view", "./lib/client.js", true],
        // THE ONE-ROW LAW FOR 3D: the three graph row — three and
        // its six addon modules compile once here, every 3D-touching
        // client requires it (the multiple-copies cure, 2026-10-13)
        ["packages/web/three-client", "./lib/client.js", true],
        ["packages/web/viewer", "./lib/client.js", true],
      ]);
    // the ship's own discovery must therefore carry all ten built
    // bundles — the export-map filter is the same law
    for (const d of discovered.filter((x) => x.built)) {
      expect(ship, `${d.pkg} is a built client bundle`).toContain(
        d.pkg.replace(`${REPO}/`, "").replace("packages/", "").split("/").pop() as string,
      );
    }
  });

  it("every built client bundle is FACTORY FORMAT (the loader fetches classic scripts)", () => {
    // GT6-08 (the round-6 re-audit, 2026-10-13): every melite client
    // entry's exports row pointed at the tsc per-file emit — raw ESM
    // (`import { createElement } from 'react'`) that the DSH loader's
    // classic <script> tag cannot parse: "Cannot use import statement
    // outside a module", five web entries did not activate, and the
    // served path had been dead since the web-graph rows landed. The
    // wire names the factory bundle (window.__ModuleLoader__.load —
    // externals resolve through the injected require), and this arm
    // refuses any regression to module-format bytes on the wire.
    const built = discoveredRows();
    expect(built.length, "the discovered set carries the eleven bundles (timeline demoted 2026-11-05 F1; input-prep joined 2026-11-06; media-preview joined 2026-11-12)").toBe(11);
    for (const row of built) {
      const file = join(row.pkg, "lib", "client.js");
      expect(existsSync(file), `${file} exists (build it: pnpm exec tsdown in the package)`).toBe(true);
      if (!existsSync(file)) continue;
      const head = readFileSync(file, "utf8").slice(0, 64);
      expect(head.startsWith("window.__ModuleLoader__.load("),
        `${file} must open with the loader registration (factory format), found: ${head.slice(0, 40)}`).toBe(true);
      const body = readFileSync(file, "utf8");
      const rawEsm = body.match(/^(?:import|export)[^()]/m);
      expect(rawEsm, `${file} carries a module-format statement the classic script tag would refuse`).toBeNull();
    }
  });

  /** Directory of every workspace package, keyed by manifest name. */
  function packageDirs(): Map<string, string> {
    const dirs = new Map<string, string>();
    const walkPkgs = (dir: string, depth: number): void => {
      if (depth > 2) return;
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (!e.isDirectory() || e.name === "node_modules" || e.name.startsWith(".")) continue;
        const p = join(dir, e.name);
        const manifest = join(p, "package.json");
        if (existsSync(manifest)) {
          const data = JSON.parse(readFileSync(manifest, "utf8")) as { name?: string };
          if (typeof data.name === "string") dirs.set(data.name, p);
        }
        walkPkgs(p, depth + 1);
      }
    };
    walkPkgs("packages", 0);
    return dirs;
  }

  it("every @melite client EXTERNAL is row-mountable (the loader's require must land in the table)", () => {
    // The factory cure's own follow-on (2026-10-13): the lane booted
    // the new bundles and the browser answered `require("@melite/
    // card-base/client") missed the module table` — the five card
    // entries externalized a package no profile row materializes.
    // A declared external is a SERVED-PLANE promise: the target is
    // either a DSH platform module (their law) or a workspace
    // package whose own bundle patch mounts its graph row.
    const dirs = packageDirs();
    const meliteExternals = new Set<string>();
    for (const row of discoveredRows()) {
      const manifest = JSON.parse(readFileSync(join(row.pkg, "package.json"), "utf8"));
      for (const spec of manifest.dsh?.client?.external ?? []) {
        if (spec.startsWith("@melite/")) meliteExternals.add(spec);
      }
    }
    expect(meliteExternals.size, "the estate carries @melite client externals to judge").toBeGreaterThan(0);
    for (const spec of meliteExternals) {
      const targetPkg = spec.replace(/\/client$/u, "");
      const target = dirs.get(targetPkg);
      expect(target, `${spec}: the target package exists in the workspace`).toBeDefined();
      if (target === undefined) continue;
      const manifest = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
      expect(manifest.dsh?.bundle?.patch,
        `${spec} is externalized but ${targetPkg} mounts no graph row — declare dsh.bundle.patch (the ONE-ROW LAW) or stop externalizing it`).toBeDefined();
      expect(existsSync(join(target, String(manifest.dsh.bundle.patch))),
        `${targetPkg}: the declared bundle patch exists`).toBe(true);
    }
  });

  it("the lane seed bundles every @melite package its bundles externalize", () => {
    // The profile-plane half of the externals law (2026-10-13): a
    // row-mountable target still misses the table when the PROFILE
    // never bundles it. The seed is the lane's own profile; every
    // @melite external of every bundled package must itself appear
    // in the seed's bundle list, or the boot dies on the wire.
    const dirs = packageDirs();
    const seedPath = join("packages", "web", "melite-card-view", "e2e", "profile-seed", "package.json");
    const seed = JSON.parse(readFileSync(seedPath, "utf8"));
    const bundles: string[] = seed.dsh?.profile?.bundles ?? [];
    const externalTargets = new Set<string>();
    for (const bundle of bundles) {
      if (!bundle.startsWith("@melite/") && !bundle.startsWith("@melite-plugin/")) continue;
      const pkgDir = dirs.get(bundle);
      if (pkgDir === undefined) continue;
      const manifest = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
      for (const spec of manifest.dsh?.client?.external ?? []) {
        if (spec.startsWith("@melite/") || spec.startsWith("@melite-plugin/")) {
          externalTargets.add(spec.replace(/\/client$/u, ""));
        }
      }
    }
    expect(externalTargets.size, "the seed's bundles carry @melite externals to judge").toBeGreaterThan(0);
    for (const target of externalTargets) {
      expect(bundles, `${target} is externalized by a bundled package but the seed never mounts it`).toContain(target);
    }
  });

  it("three compiles ONCE — the three-client row is the only tree seat that imports a three specifier", () => {
    // THE ONE-ROW LAW FOR 3D (the multiple-copies cure, 2026-10-13):
    // the lane's wire probe caught `THREE.WARNING: Multiple
    // instances of Three.js being imported` on a bench carrying the
    // img-to-mesh and glb-viewer entries — `three` rode
    // `dependencies`, so every 3D-touching client bundle inlined
    // its own compiled copy. The cure is ONE graph row
    // (@melite/three-client) every consumer REQUIRES through
    // dsh.client.external. This arm holds the SOURCE half: a bare
    // three import anywhere outside the row is a second copy
    // re-entering the tree.
    const offenders: string[] = [];
    const walkSrc = (dir: string): void => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (!e.isDirectory() && !/\.(ts|tsx|mts|cts)$/.test(e.name)) continue;
        const p = join(dir, e.name);
        if (e.isDirectory()) {
          if (e.name === "node_modules" || e.name === "lib" || e.name.startsWith(".")) continue;
          walkSrc(p);
          continue;
        }
        const body = readFileSync(p, "utf8");
        if (/from\s+['"]three(?:\/|['"])/u.test(body) || /import\(\s*['"]three(?:\/|['"])/u.test(body)) {
          offenders.push(p.replace(`${REPO}/`, ""));
        }
      }
    };
    walkSrc(join(REPO, "packages"));
    const outside = offenders.filter((p) => !p.startsWith("packages/web/three-client/"));
    expect(offenders.length, "the row's own src imports three (else this wall judges nothing)").toBeGreaterThan(0);
    expect(outside, "a bare three import re-entered the tree — route it through @melite/three-client/client").toEqual([]);
  });

  it("exactly one manifest declares three, and no @react-three rides the tree", () => {
    // The DEPENDENCY half of the one-row law: `three` in any other
    // package's dependencies is a second copy the next bundle
    // inlines (the original wedge), and @react-three/* was banned
    // from client bundles outright (card-base/preview.tsx: NO
    // @react-three — r3f's react-reconciler version-skew throws at
    // boot). Both spellings re-enter through package.json.
    const threeHolders: string[] = [];
    const r3fHolders: string[] = [];
    const walkPkgs = (dir: string): void => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (!e.isDirectory() || e.name === "node_modules" || e.name.startsWith(".")) continue;
        const p = join(dir, e.name);
        const manifest = join(p, "package.json");
        if (existsSync(manifest)) {
          const data = JSON.parse(readFileSync(manifest, "utf8")) as {
            name?: string; dependencies?: Record<string, string>;
          };
          if (data.dependencies?.three !== undefined) threeHolders.push(data.name ?? p);
          for (const dep of Object.keys(data.dependencies ?? {})) {
            if (dep.startsWith("@react-three/")) r3fHolders.push(`${data.name ?? p} → ${dep}`);
          }
        }
        walkPkgs(p);
      }
    };
    walkPkgs(join(REPO, "packages"));
    expect(threeHolders, "three rides exactly one manifest — the three-client row's own")
      .toEqual(["@melite/three-client"]);
    expect(r3fHolders, "@react-three/* is banned from this tree (the boot-skew class)").toEqual([]);
  });

  it("no built client bundle inlines a compiled three copy — the row is the artifact owner", () => {
    // The ARTIFACT half of the one-row law: three's own source
    // embeds its instance guard's warning text
    // ('WARNING: Multiple instances of Three.js being imported.',
    // three/src/Three.Core.js) — a bundle that inlines three carries
    // the literal, so the text is a machine-checkable copy marker.
    // Every built bundle EXCEPT the row's own must carry zero
    // occurrences, and every bundle whose manifest externalizes the
    // row must carry the bare require the loader answers.
    const rowPkg = join(REPO, "packages", "web", "three-client");
    const rowBundle = readFileSync(join(rowPkg, "lib", "client.js"), "utf8");
    expect(rowBundle.includes("Multiple instances of Three.js being imported"),
      "the three-client row's bundle carries three itself (rebuild it if this fails)").toBe(true);
    for (const row of discoveredRows()) {
      if (row.pkg === rowPkg) continue;
      const file = join(row.pkg, "lib", "client.js");
      if (!existsSync(file)) continue;
      const body = readFileSync(file, "utf8");
      expect(body.includes("Multiple instances of Three.js being imported"),
        `${row.pkg}/lib/client.js inlines a compiled three copy — externalize @melite/three-client/client instead`).toBe(false);
      const manifest = JSON.parse(readFileSync(join(row.pkg, "package.json"), "utf8"));
      const externalizes = (manifest.dsh?.client?.external ?? []).includes("@melite/three-client/client");
      const requires = body.includes('require("@melite/three-client/client")');
      if (externalizes) {
        expect(requires, `${row.pkg} declares the three external but its bundle never requires it (stale build?)`).toBe(true);
      }
    }
  });

  it("a missing client package FAILS the ship (never skips)", () => {
    // C-M12 (the wall audit, 2026-09-28): a NEGATIVE regex cannot
    // see a reintroduction written differently — a split-line `if`,
    // an `&&`, or `[[ -d ]]` all match neither the old pattern nor
    // its absence. The pin is POSITIVE now: the loop's own body is
    // read, and the missing-directory branch must NAME the failure
    // and exit non-zero (a `continue` or a bare test would ship a
    // 404ing bundle).
    const loopAt = ship.indexOf("for (const p of CLIENT_BUNDLES) {");
    expect(loopAt, "the client-bundle loop exists").toBeGreaterThan(-1);
    const loop = ship.slice(loopAt);
    // the branch is the lines between the loop head and the build
    // step that follows it (read by shape, not by a fixed offset)
    const buildAt = loop.indexOf("node_modules/tsdown/dist/run.mjs");
    expect(buildAt, "the client build step follows the existence check").toBeGreaterThan(-1);
    const branch = loop.slice(0, loop.lastIndexOf("\n", buildAt));
    expect(branch, "the loop's missing-package branch is present").toContain("!existsSync(join(REPO, p))");
    expect(branch, "a missing client bundle is named and FAILS the ship").toMatch(/bad\(p \+ "/);
    expect(branch, "the branch exits non-zero (never continues past a 404ing bundle)").toMatch(/process\.exit\(1\)/);
  });

  it("every probe is FATAL — a gate that cannot fail is a log line", () => {
    // the model board and both declaration checks printed FAIL and
    // the script still printed SHIPPED: a fail-open model board, a
    // gateless form and a blind agent face all shipped green.
    const probeBlock = ship.slice(ship.indexOf('say("PROVE the lane runs this tree'));
    // C-L17 (the wall audit, 2026-09-28): the scan looked 400
    // CHARACTERS ahead — an `exit 1` written 401 chars later (or
    // after a long message) read as a fail-open gate, and a long
    // message wrote the same gate both fatal and non-fatal
    // depending on the day. The scan is now STRUCTURAL: each `bad`
    // call's own branch is its indentation span (from the line to
    // the next line at the same-or-lower indent), and the branch
    // must carry the exit. The one exemption — the cleanup warning
    // that says the operator must act by hand — is matched on the
    // MESSAGE ITSELF, wherever the line wraps it. (NODE PORT: the
    // call shape is `bad("…")` and the exit is `process.exit(1)` —
    // often on the bad line itself.)
    const lines = probeBlock.split("\n");
    const badLines = lines
      .map((line, i) => ({ line, i }))
      .filter(({ line }) => /^\s*bad\(/.test(line));
    expect(badLines.length, "the prove section has gates to judge").toBeGreaterThan(0);
    const EXEMPT = "could not remove the probe stage";
    const nonFatal: string[] = [];
    for (const { line, i } of badLines) {
      if (line.includes(EXEMPT)) continue; // named exemption: the operator acts by hand
      if (/process\.exit/.test(line)) continue; // the fatal exit rides the bad line itself
      const indent = line.length - line.trimStart().length;
      let exit = false;
      for (let j = i + 1; j < lines.length; j += 1) {
        const next = lines[j] ?? "";
        const trimmed = next.trim();
        if (trimmed === "") continue;
        // a block's body shares the `bad` line's indent, so
        // same-indent lines are still inside the branch; the branch
        // ends at its own closer (`}`) or at a line indented LESS
        // than the gate.
        const nextIndent = next.length - next.trimStart().length;
        const isCloser = trimmed.startsWith("}");
        if (isCloser && nextIndent <= indent) break;
        if (nextIndent < indent) break;
        if (/process\.exit/.test(next)) { exit = true; break }
      }
      if (!exit) nonFatal.push(line.trim().slice(0, 90));
    }
    expect(nonFatal, `non-fatal gates (a ` + "`bad`" + ` with no exit in its own branch): ${nonFatal.join(" | ")}`).toEqual([]);
  });

  it("the load bundle's lane contract is PROVEN on the live lane", () => {
    expect(ship).toContain("/v1/load?name=tts&inference_type=card");
  });

  it("--unit and --origin are bound (a ship that restarts one lane and proves another certifies nothing)", () => {
    expect(ship).toContain("A ship that restarts one lane and proves another certifies nothing");
    // NODE PORT: the lane moves by FLAGS over SANCTIONED_* defaults
    // (no env override exists to forget) — the binding law is the
    // seeded constants plus the parse that rebinds them together.
    expect(ship).toContain('const SANCTIONED_UNIT = "dsh-melite-test.service";');
    expect(ship).toContain('const SANCTIONED_ORIGIN = "http://127.0.0.1:3088";');
    expect(ship).toMatch(/let UNIT = SANCTIONED_UNIT;/);
    expect(ship).toMatch(/let ORIGIN = SANCTIONED_ORIGIN;/);
  });

  it("the net re-runs AFTER the emit (the pre-build net judged stale .d.ts files)", () => {
    const postEmit = ship.indexOf("TYPECHECK AGAINST THE EMITTED LIBS");
    expect(postEmit).toBeGreaterThan(-1);
    // it must live inside the build block, after the builds
    const buildLoop = ship.indexOf("BUILD the compiled-lib packages");
    expect(postEmit).toBeGreaterThan(buildLoop);
  });

  it("a missing lib/ FAILS the stamp verification (the skip let an absent build walk past)", () => {
    const verify = ship.slice(ship.indexOf("function verifyStamps("), ship.indexOf("return failed;"));
    expect(verify, "the verifyStamps function is present").toBeTruthy();
    // the cure, pinned POSITIVELY (a negative regex cannot see a
    // reintroduced skip written differently): the missing-lib branch
    // must NAME the failure and set failed=1 BEFORE any continue —
    // the `.sh` era's `[ -d lib ] || continue` walked absent builds
    // past the very gate that proves the lane runs this tree.
    expect(verify).toMatch(/!existsSync[\s\S]*?no lib\/ to verify[\s\S]*?failed = 1;\s*\n\s*continue;/);
  });
});

describe("THE BOOT BUDGET REACHES EVERY PROJECT (the hook's 5s bounces, 2026-09-28)", () => {
  // The budget lived at the vitest ROOT for a year, and a vitest
  // project does not inherit the root's testTimeout — so every
  // project started from the 5s default anyway, and the pre-commit
  // hook (which runs the whole node project) kept bouncing green
  // trees on "Test timed out in 5000ms". The failures vanished in
  // isolation, so the lesson that got written down was "flaky",
  // which is the wrong lesson: the budget was never applied.
  //
  // The budget is now spread per project through BOOT_BUDGET. This
  // arm requires every project in the config to carry it, so a
  // project added later (or the spread removed) refuses here rather
  // than at the hook, two hundred commits later.
  it("every vitest project inherits the boot budget (a project that does not is a 5s wall)", () => {
    const src = read("vitest.config.ts");
    const projects = (src.match(/^\s*name: '[^']+',$/gm) ?? []).length;
    const budgets = (src.match(/\.\.\.BOOT_BUDGET/g) ?? []).length;
    expect(projects, "the config declares projects (a config with none defeats this arm)").toBeGreaterThan(0);
    expect(budgets, `every project spreads BOOT_BUDGET (${String(projects)} projects, ${String(budgets)} spreads)`)
      .toBe(projects);
    // and the budget is the honest one, not a token value: the base
    // is 30_000 and only the wave3 load stretch may multiply it (the
    // stretch is keyed on the same MELITE_COVERAGE_SHARED signal
    // loaded-wait.ts keys on — a bigger literal here is still a
    // wall); the slower-box floor rides LOADED_WAIT's validated door
    // (2026-11-28), never a second literal
    expect(src).toMatch(/testTimeout: Math\.max\(30_000 \* BOOT_POOL_STRETCH, LOADED_WAIT\(\)\)/);
    expect(src).toMatch(/BOOT_POOL_STRETCH = process\.env\.MELITE_COVERAGE_SHARED === "1" \? 2 : 1/);
    // the root's own copy is kept for anything that reads it, and
    // the correction is written down where the next reader looks
    expect(src).toMatch(/does NOT inherit the root's testTimeout/);
  });
});

describe("THE IDENTITY LAW: a value that crosses a door has ONE producer (2026-09-28)", () => {
  // The run id had THREE (the registry composing, the registry
  // registering, the start chain's own mint) and every composed
  // graph's `${runId}/gen` forward reference then named a run that
  // was never created — the operator's live refusal. The bench stage
  // id had TWO (the row handed to admission, the row stored), which
  // is the same seam with the judge and the store able to disagree
  // about which row they are looking at.
  //
  // The walls that existed could not see this: they pin SHAPES, and
  // two correctly-typed producers of the same value are shape-legal.
  // The law is about IDENTITY — the value must have exactly one
  // producer, and where a type can express that (a required
  // argument), the type does, so a second producer does not compile.
  it("the run id has exactly one producer, and no fallback mint anywhere", () => {
    const registry = read("packages/harness/estate-queue/src/runsRegistry.ts");
    const start = read("packages/harness/estate-queue/src/runsStart.ts");
    // ONE mint function, in ONE module
    const core = read("packages/harness/estate-queue/src/queueCore.ts");
    expect((core.match(/export function newRunId\(/g) ?? []).length, "one newRunId, one home").toBe(1);
    // ONE call site in the registry (the start chain takes it as an
    // argument; a `?? newRunId()` there is a second producer)
    expect((registry.match(/newRunId\(\)/g) ?? []).length,
      "the registry mints the run id exactly once").toBe(1);
    // a CALL is a second producer; the import and the comment that
    // names the retired fallback are not
    const startCalls = (start.replace(/\/\*[\s\S]*?\*\//g, " ").split("\n")
      .filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*")))
      .filter((l) => /newRunId\(/.test(l) && !/^import /.test(l.trim()) && !/import \{/.test(l)).length;
    expect(startCalls, "the start chain CALLS no mint of its own — the id is the caller's")
      .toBe(0);
    // and the type says so: the door is required, its runId required
    // (and BRANDED — the opaque-id convention; the brand, not the
    // bare string, is what a second producer would collide on)
    expect(start).toMatch(/const runId: RunId = door\.runId;/);
    expect(start).toMatch(/\n  door: \{\n    runId: RunId;/);
  });

  it("the bench stage id has ONE producer (the admitted row and the stored row cannot differ)", () => {
    const bench = read("packages/estate/drafts/src/bench.ts");
    // THE LAW, AND THE SHAPE IT NOW HAS (2026-10-11). This arm used
    // to grep for one `Math.max(acc, Number(m[1]))` and for exactly
    // three `mintStageId(` call sites. Both held while the file
    // carried the duplication anyway: the LOAD path minted its own
    // repair id with a second copy of the same arithmetic, and
    // `addStageBench` called the mint twice (its own comment claiming
    // "there is one producer of the value" sat directly above the
    // two calls). A count of one is not a law about a FORMULA; it is
    // a law about a spelling, and a rename moves it.
    //
    // The arithmetic now lives in named helpers — `highestStageSuffix`
    // reads the bench's highest suffix, `nextStageId` picks the next
    // free one — and both id producers call them. The law is restated
    // as what it always meant: the arithmetic is DEFINED once, and no
    // site spells its own.
    for (const helper of ["function highestStageSuffix(", "function nextStageId(", "function takenStageIds("]) {
      expect((bench.match(new RegExp(helper.replace(/[()]/g, "\\$&"), "g")) ?? []).length,
        `${helper} is defined exactly once — two definitions are two producers of "the next id"`)
        .toBe(1);
    }
    // NO site re-derives the max+1 by hand any more
    expect(bench, "no site writes the max+1 arithmetic by hand (highestStageSuffix owns it)")
      .not.toMatch(/Math\.max\((?:acc|max), Number\(m\[1\]\)\)/);
    // the mint is exported, and every WRITE door binds its value
    // ONCE. The count law grew a door with bench/add-stages
    // (2026-10-21, the one-write restore): one binding per write
    // door — the single add's admitted-id binding and the batch
    // add's projected-rows binding — and never two in one door.
    expect(bench, "the one mint is exported for the wall and for every door")
      .toMatch(/export function mintStageId\(/);
    const doorBindings = bench.match(/[=:]\s*mintStageId\(/g) ?? [];
    expect(doorBindings.length,
      "exactly one mint binding per write door (add-stage, add-stages)")
      .toBe(2);
    expect((bench.match(/mintStageId\(/g) ?? []).length,
      "the definition plus the doors' bindings only — no third spelling")
      .toBe(doorBindings.length + 1);
    expect(bench, "the stored row READS the admitted row's id (one call, not two producers)")
      .toMatch(/const stageId: string = stageIdForAdmit;/);
    expect(bench).not.toMatch(/"s_" \+\s*\n\s*String\(/);
  });

  it("the estate's TS modules are tested by TS — no pytest bridges into a .ts module", () => {
    // The python plane once tested userLoras.ts through a node
    // eval.mts bridge spawned from pytest (batch AW deleted it —
    // Layer A is typescript; a python shell around a TS proof is
    // an invented system). The class survives as a wall: every
    // pytest seat under tests/ may load VENDORED python (Layer C
    // packs, the sidecar writer) but never a .ts module.
    const bridges: string[] = [];
    for (const f of readdirSync(join(REPO, "tests"))) {
      if (!f.endsWith(".py")) continue;
      const text = readFileSync(join(REPO, "tests", f), "utf8");
      if (/(node_eval|--experimental-strip-types|\.ts["']|file:\/\/.*\.ts)/.test(text)) {
        bridges.push(f);
      }
    }
    expect(bridges,
      "a pytest seat bridging into a .ts module — port the proof to vitest (the census law: Layer A is typescript)")
      .toEqual([]);
  });
});

describe("THE GOLDEN DRIVER'S GATE (SD-6: the goldens drove instantiateAction DIRECTLY)", () => {
  // THE BYPASS (the purge audit's SD-6, hop 5): assertGraphGolden
  // byte-compared whatever the family's action composed with NO
  // wiring judge on the path — a typo'd NEW input key rode the
  // driver straight past every gate to the byte compare (or, in
  // refresh mode, into a freshly recorded golden). Every other
  // compose door answers to the estate's wiring wall; the golden
  // driver answered to nobody. The cure seats assertWiringAgainst
  // INSIDE the driver, upstream of both the byte compare and the
  // refresh write, with the card derived from the family path and
  // the roster derived from the recorded engine build.
  const goldenPath = (family: string, name: string): string =>
    join(REPO, "packages", "models", family, "tests", "golden", `${name}.json`);
  const ksamplerGraph = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
    "1": {
      class_type: "KSampler",
      inputs: {
        seed: 1, steps: 20, cfg: 7, sampler_name: "euler", scheduler: "normal", denoise: 1,
        model: [["loader", 0]], positive: [["loader", 1]],
        negative: [["loader", 2]], latent_image: [["loader", 3]],
        ...extra,
      },
    },
  });

  it("THE GOLDEN DRIVER REFUSES A TYPO'D INPUT KEY (SD-6): a NEW input key no engine build declares rides the golden driver into a ComposeRefusal unknown-input naming the key — the wire never reaches the byte compare", () => {
    let caught: unknown;
    try {
      assertGraphGolden(goldenPath("krea-2", "sd6-typo-probe"), ksamplerGraph({ samplar_name: "euler" }), "the sd6 typo probe");
    } catch (e) { caught = e; }
    expect(caught, `the golden driver answered a typo'd input key with ${String(caught)} — the bypass is open (SD-6)`).toBeInstanceOf(ComposeRefusal);
    expect((caught as ComposeRefusal).code).toBe("unknown-input");
    expect((caught as ComposeRefusal).message).toContain("samplar_name");
  });

  it("THE GOLDEN DRIVER'S GATE STANDS DOWN FOR A LEGAL WIRE (SD-6 control): a fully-declared KSampler graph passes the wiring gate and reaches the golden's own missing-file refusal — the gate judges keys, it never invents refusals", () => {
    let caught: unknown;
    try {
      assertGraphGolden(goldenPath("krea-2", "sd6-clean-probe"), ksamplerGraph(), "the sd6 clean probe");
    } catch (e) { caught = e; }
    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toMatch(/the golden .* is missing/);
    expect((caught as Error).message).not.toMatch(/stale against the engine build/);
  });
});
