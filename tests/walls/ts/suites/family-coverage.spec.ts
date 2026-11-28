// family-coverage.spec.ts — THE FAMILY-COVERAGE WALL (2026-10-23).
//
// The lesion it kills: every earlier wall checked FAMILY truth or
// CARD truth and none checked the EDGE between them. url-liveness
// proves a DECL's URLs resolve; the registry and against-cards walls
// are exact censuses plus default-domain checks keyed by the OWNING
// card — a family owned by no card has no defaults to validate and
// passes vacuously; the dead-ref check runs card→family only. So a
// family could declare weights, resolve them live, pass every wall,
// and no card in the estate could ever run it — the operator hit the
// class head-on (card 'mask' refuses model 'mask', boards: none) and
// the census behind the refusal: 48 families, 14 cards, 26 boarded,
// 24 unboarded — 20 unoffered atoms of which 12 were bound by NO
// consumer at all, and 4 generative families (ace-step, anycreature,
// moss, skintokens) with resolving URLs and zero doors. THE KILL
// (2026-10-12, the operator's ruling): the 5 operator rows died
// fossil-style (ace-step, moss, skintokens, ltx-2-3,
// ltx-director-distilled) — the dead list is ZERO and this arm is
// green BY LAW, no design-debt standing.
//
// THE CONTRACT (every family is reachable through the card plane):
// 1. BOARDED — the family id appears in at least one card's boarded
//    rows (the pickable offer; the card arm's admission check is the
//    same set).
// 2. UNOFFERED-BOUND — the DECL carries unoffered: true (a tool or
//    aux atom that must not gain a catalog row) AND at least one
//    consumer outside the family's own package names the id (a card
//    source, the flow wiring, or another family's actions). Declared
//    and consumed, or it does not ship.
// Every boarded entry must also RESOLVE: a family id or a live route
// (a variant-route offer like the tts cards' qwen3-tts-base) — a
// board naming nothing is drift the next boot inherits.
//
// Run: npx vitest run tests/walls/ts/suites/family-coverage.spec.ts
import { assertHermeticRode } from "../../../helpers/hermetic-engine.ts";
import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { grepTree } from "../lib/tree-grep.ts";

import { Context } from "@deepseek-ai/cordis";
import "../../../helpers/boot-models.ts";
import { modelsService } from "../../../../packages/engines/comfyui-cordis/src/models/models.ts";
import { loadCardDefs, cardPackages } from "../../../../packages/engines/comfyui-cordis/src/cardDefs.ts";
import type { CardDefinition } from "@melite/comfyui-card-kit/card-definition";
import { CardRegistryService } from "../../../../packages/harness/estate-queue/src/cardsRegistry.ts";
import { prepareCardParams } from "../../../../packages/harness/estate-queue/src/cardsCompose.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../..");
const MODELS = join(ROOT, "packages/models");

/** family id -> the package dir that declares it (the DECL's home;
 *  the family id and the dir name diverge lawfully: family
 *  mask-select lives in packages/models/mask). */
function familyDirs(): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of readdirSync(MODELS, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const src = join(MODELS, entry.name, "src/index.ts");
    if (!existsSync(src)) continue;
    const body = readFileSync(src, "utf8");
    const id = body.match(/"id":\s*"([^"]+)"/)?.[1];
    if (id) map.set(id, join(MODELS, entry.name));
  }
  return map;
}

/** The consumer roots: every card package's src (resolved from the
 *  cardPackages SSOT rows), the flow wiring, and every OTHER family's
 *  src — a binding in another family's actions composes lawfully. */
function consumerRoots(selfDir: string): string[] {
  const roots: string[] = [];
  for (const row of cardPackages) {
    const spec = typeof row === "string" ? row : (row as { package?: string; specifier?: string }).package ?? (row as { specifier?: string }).specifier ?? "";
    const m = spec.match(/^@melite\/([a-z0-9-]+)-([a-z0-9-]+)(\/card)?$/);
    const dir = m ? join(ROOT, "packages", m[1], m[2]) : "";
    if (dir && existsSync(dir) && dir !== selfDir) roots.push(join(dir, "src"));
  }
  for (const extra of ["packages/harness/estate-queue/src", "packages/web/melite-estate/src"]) {
    const dir = join(ROOT, extra);
    if (existsSync(dir)) roots.push(dir);
  }
  return roots;
}

export type CoverageRow = {
  family: string;
  unoffered: boolean;
  boardedBy: string[];
  boundBy: string[];
};

/** The full coverage census: reachability per family, computed from
 *  the booted table, the card defs, and the consumer scan. */
export function coverageCensus(defs: Map<string, CardDefinition>): { rows: CoverageRow[]; dead: CoverageRow[]; phantomBoards: string[] } {
  const svc = modelsService();
  // the PUBLIC reads: registryIds() is the sorted table (one row per
  // atom), modelIds() the served enumeration (ids ∪ their routes)
  const families = svc.registryIds();
  const dirs = familyDirs();
  const served = new Set(svc.modelIds());
  const boardedBy = new Map<string, string[]>();
  const phantom: string[] = [];
  for (const [cid, def] of defs) {
    for (const b of def.boarded ?? []) {
      if (!families.includes(b) && !served.has(b)) phantom.push(`${b} (boarded by card '${cid}' — resolves to no family and no route)`);
      boardedBy.set(b, [...(boardedBy.get(b) ?? []), cid]);
    }
  }
  const rows: CoverageRow[] = [];
  const dead: CoverageRow[] = [];
  for (const fam of families) {
    const boards = boardedBy.get(fam) ?? [];
    const unoffered = svc.registryModel(fam).unoffered === true;
    let boundBy: string[] = [];
    if (unoffered && boards.length === 0) {
      const selfDir = dirs.get(fam) ?? "";
      const roots = consumerRoots(selfDir).filter((r) => r !== "");
      if (roots.length > 0) {
        // THE SCAN IS NODE-NATIVE AND CANNOT LIE (class B R4,
        // 2026-10-31): the grep -rl spawn sat in a silent catch — a
        // failed grep degraded boundBy to [] and the family passed
        // as reachable-when-unbound. grepTree walks the same roots,
        // the same extension set, and THROWS on an unreadable root.
        boundBy = grepTree(fam, roots).map((f) => f.replace(ROOT + "/", ""));
      }
    }
    const row: CoverageRow = { family: fam, unoffered, boardedBy: boards, boundBy };
    rows.push(row);
    const reachable = boards.length > 0 || (unoffered && boundBy.length > 0);
    if (!reachable) dead.push(row);
  }
  return { rows, dead, phantomBoards: phantom };
}

describe("family-coverage (every family is reachable through the card plane)", () => {
  it("every family is boarded by a card, or declared unoffered and bound by a consumer — never declared into a void", async () => {
    const defs = await loadCardDefs();
    const { dead, phantomBoards } = coverageCensus(defs);
    const rendered = dead.map((r) =>
      r.unoffered
        ? `${r.family}: unoffered atom bound by NO consumer — declared into a void (board it, or bind it where it is consumed)`
        : `${r.family}: generative family (URLs live, catalog row served) boarded by NO card — the door is dead (boards: ${r.boardedBy.join(", ") || "none"})`,
    ).join("\n");
    expect(rendered, `${dead.length} family/families are unreachable through the card plane:\n${rendered}`).toBe("");
    expect(phantomBoards, `boarded rows naming no family and no route:\n${phantomBoards.join("\n")}`).toEqual([]);
  }, 120_000);

  it("LANDABILITY (2026-10-24, the operator's scream — 'how does the card offer models that don't work'): every boarded offer lands its weights through a NAMED channel", async () => {
    // The second edge the mask lesion exposed: a board may RESOLVE
    // (arm 1 passes) while the weights behind it can never arrive.
    // The estate's landing channels, judged in order: unoffered (a
    // tool atom — the card's own provisions own its bytes),
    // provisions rows, a variant-cell artifact, a typed source row,
    // lane_inputs/lane_homes (the lane-file channel — the run gate
    // probes the store folder at press). An offer with NONE is one
    // of two pinned truths below, named in every run: a weights-free
    // form lane (lawful, pinned), or an engine-side-name offer (a
    // standing debt — the weights exist only if the operator
    // installed them by hand; the cure is provisions rows, and the
    // list shrinks only as those land, the store floor's own law).
    const WEIGHTS_FREE_LANES = [
      "input", // form_input passthrough — no weights vocabulary at all
    ];
    const ENGINE_SIDE_OFFERS: string[] = [
      // the taggers name their checkpoints engine-side (variant
      // resolver_defaults.checkpoint); no estate channel promises
      // the bytes — the Run press works only on a hand-stocked
      // engine. Provisions rows are the cure (audit debt, named).
      // JOY-CAPTION GRADUATION (the weightless cure): joycaption
      // left this list — its beta-one tree rides a pinned snapshot
      // row + the declared tree/home the run gate probes (the lane
      // files channel), so the debt is paid for the default.
      // BURN D GRADUATION (2026-10-26, the no-link all-green burn —
      // how models without links stayed all green): BOTH taggers
      // left — wd14
      // rides 22 single-file provisions rows (the onnx+csv pair per
      // checkpoint, the node's own upstream map), florence2 rides
      // 14 pinned snapshot rows (the joycaption precedent) — every
      // selectable checkpoint fetches; the linkability wall owns
      // the per-variant judgment now. The list stays EMPTY: a new
      // engine-side offer is born red until it names its channel.
    ];
    const defs = await loadCardDefs();
    const svc = modelsService();
    const served = new Set(svc.modelIds());
    const unpinned: string[] = [];
    const deadOffers: string[] = [];
    for (const [cid, def] of defs) {
      for (const b of def.boarded ?? []) {
        // a board is an atom or a route; owningAtom folds a route to
        // its atom (an atom owns itself), registryModel is the raw read
        const fam = svc.owningAtom(b);
        const decl = served.has(b) ? svc.registryModel(fam) : undefined;
        if (decl === undefined) continue; // phantom boards fire in arm 1
        const channel =
          decl.unoffered === true ? "unoffered" :
          (decl.provisions ?? []).length > 0 ? "provisions" :
          // (burn d): the snapshot channel is a landing channel —
          // florence2's fourteen pinned trees (and joycaption's)
          // land through it
          (decl.snapshot_provisions ?? []).length > 0 ? "snapshot" :
          (decl.variants ?? []).some((v) => (v.cells ?? []).some((c) => (c.artifact?.source_url ?? "") !== "")) ? "cell artifact" :
          (decl.source?.repo_id ?? "") !== "" ? "typed source" :
          Object.keys(decl.lane_inputs ?? {}).length > 0 ? "lane files" :
          WEIGHTS_FREE_LANES.includes(decl.id) ? "weights-free (pinned)" :
          ENGINE_SIDE_OFFERS.includes(decl.id) ? "engine-side name (pinned debt)" :
          "";
        if (channel === "") {
          deadOffers.push(`${cid} boards '${b}': no landing channel at all — the offer can never land weights`);
        }
      }
    }
    // the pinned lists are exhaustive and current: a pin naming an
    // id no board offers is stale, and an engine-side debt that
    // gained an estate channel must leave its list (the store
    // floor's own law — the list shrinks only as cures land)
    const boardedIds = new Set<string>();
    for (const def of defs.values()) for (const b of def.boarded ?? []) boardedIds.add(b);
    for (const id of [...WEIGHTS_FREE_LANES, ...ENGINE_SIDE_OFFERS]) {
      if (!boardedIds.has(id)) unpinned.push(`${id}: pinned but no card boards it — the pin is stale`);
      const decl = served.has(id) ? svc.registryModel(svc.owningAtom(id)) : undefined;
      if (decl === undefined) continue;
      const hasChannel =
        decl.unoffered === true ||
        (decl.provisions ?? []).length > 0 ||
        (decl.variants ?? []).some((v) => (v.cells ?? []).some((c) => (c.artifact?.source_url ?? "") !== "")) ||
        (decl.source?.repo_id ?? "") !== "" ||
        Object.keys(decl.lane_inputs ?? {}).length > 0;
      if (hasChannel && ENGINE_SIDE_OFFERS.includes(id)) {
        unpinned.push(`${id}: gained an estate channel — leave the engine-side debt list`);
      }
    }
    expect(deadOffers, `boarded offers whose weights can never land:\n${deadOffers.join("\n")}`).toEqual([]);
    expect(unpinned, `pinned landability lists drifted:\n${unpinned.join("\n")}`).toEqual([]);
    // the engine-side debt is NAMED, not green: this bound reds the
    // moment every tagger gains provisions — edit the list to []
    // together with that landing (ratchet, 2026-10-24).
    // JOY-CAPTION GRADUATION: 3 -> 2 — joycaption's beta-one tree
    // landed (the weightless cure); florence2 + wd14 remained.
    // BURN D GRADUATION (2026-10-26): 2 -> 0 — BOTH taggers landed
    // (wd14's 22 single-file pairs + florence2's 14 pinned
    // snapshots; the linkability wall owns the per-variant judgment
    // now). The list stays EMPTY: a new engine-side offer is born
    // red until it names its channel.
    expect(ENGINE_SIDE_OFFERS.length, "the engine-side debt is named — provisioning one shrinks this list").toBe(0);
  }, 120_000);

  it("LANE ADMISSION (2026-10-24): every boarded offer resolves through prepareCardParams — the same code a run executes", async () => {
    // The third edge: a board may pass the registry's includes
    // check yet compose dead — the id admits but the compose
    // pipeline's resolves tri-check (facts ∪ family-fold ∪ mids)
    // refuses, so every Run press on that offer dies at phase one.
    // This arm drives the REAL compose seat (prepareCardParams,
    // one spelling with the run seat) per boarded pair and judges
    // only the lane door's voice: 'no model unit for model: …'.
    // Other compose refusals (a missing required param, a dangling
    // ref) are the param doors' truth, not this edge's.
    const defs = await loadCardDefs();
    // the compose seat reads the queue seat's stateRoots manifest for
    // the dangling sweep (J12, config-named — no env seam): a bare
    // Context throws TypeError per call and the catch would swallow
    // it into a vacuous green (the probe caught exactly that, so the
    // stub is the arm's soundness, not a convenience)
    const ctx = new Context();
    Object.assign(ctx, {
      queue: {
        stateRoot: mkdtempSync(join(tmpdir(), "famcov-")),
        stateRoots: [] as string[],
      },
    });
    const registry = new CardRegistryService(ctx);
    await registry.prime();
    const deadLanes: string[] = [];
    let probes = 0;
    for (const [cid, def] of defs) {
      for (const b of def.boarded ?? []) {
        probes += 1;
        try {
          prepareCardParams(registry, { model: b }, b, "serve");
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes("no model unit for model:")) {
            deadLanes.push(`${cid} boards '${b}': the compose seat refuses the id — ${msg}`);
          } else if (msg.includes("Cannot read properties of undefined")) {
            deadLanes.push(`${cid} boards '${b}': the seat itself is broken (a stub is missing) — ${msg}`);
          }
        }
      }
    }
    expect(probes, "the lane probe must drive at least one boarded pair — an empty loop is a vacuous green").toBeGreaterThan(0);
    expect(deadLanes, `boarded offers the run's own compose code cannot resolve:\n${deadLanes.join("\n")}`).toEqual([]);
  }, 120_000);

  // F1, kill-residue audit 2026-10-12-audit-kill-residue: the
  // engine-fs-skill → DECL edge had NO judge. The door's modelRows
  // walk serves skill rows from models/<genre>/<dir>/agents/ — and
  // the ltx-director-distilled kill left its skill leaf standing:
  // a DECL-less, card-less, weights-less family still serving
  // agent recipes through the fs walk while every other wall
  // greened (the judged direction was DECL→skill; this is
  // skill→DECL). THE CONTRACT: every dir carrying an agents/ seat
  // (a SKILL LEAF — the fs walk's own unit) names a LIVE registry
  // family OR an owned route address (owningAtom resolves it to a
  // live family — the qwen3-tts fold's route leaves like
  // qwen3-tts-base are legal seats). Roster derived from the fs
  // walk itself, never a hand list. DIR CLASSES OUT OF THIS ARM'S
  // SCOPE (first firing triage, 2026-10-12): preset-only seats
  // (mesh_refine, step1x_texture, rtx-vsr — 12-fossil-sweep byte
  // residue, deleted same night) and the mask-studio future seat
  // (a template graph named by skillFs' alias map and runsTypes'
  // "migrate when their stroke lands" — a ruled KEEP, no agents/
  // dir). Toggling an agents/ dir in for a dead family reds below.
  it("every engine skill leaf names a live family or an owned route — a dead family serves nothing", () => {
    const isDir = (p: string): boolean => { try { return statSync(p).isDirectory(); } catch { return false; } };
    const svc = modelsService();
    const live = new Set(svc.registryIds());
    const engineSkillsRoot = join(
      ROOT,
      "packages", "engines", "comfyui-cordis", "models",
    );
    const orphans: string[] = [];
    let walked = 0;
    for (const genre of readdirSync(engineSkillsRoot)) {
      const genreDir = join(engineSkillsRoot, genre);
      if (!isDir(genreDir)) continue;
      for (const fam of readdirSync(genreDir)) {
        const famDir = join(genreDir, fam);
        // THE SKILL-LEAF TEST: only dirs carrying an agents/ seat
        // serve through the fs-skill walk; preset-only and data
        // seats are other edges.
        if (!isDir(famDir) || !isDir(join(famDir, "agents"))) continue;
        walked++;
        const owner = svc.owningAtom(fam);
        if (!live.has(fam) && !live.has(owner)) {
          orphans.push(
            `models/${genre}/${fam}: engine skill leaf for a family no registry serves ` +
              `(owningAtom=${owner}, not a registry id) — kill residue serving agent recipes`,
          );
        }
      }
    }
    // MUTATION KILLED: a walk over an empty/misplaced root would
    // pass vacuously — twelve skill-leaf seats ship today.
    expect(walked, "the engine skill walk must find the skill-leaf seats").toBeGreaterThanOrEqual(10);
    expect(orphans, `skill leaves serving dead families:\n${orphans.join("\n")}`).toEqual([]);
  });
});

describe("the hermetic engine (the gate-37 flake cure: no live socket on the boot path)", () => {
  it("every prime rode the mock", () => {
    assertHermeticRode();
  });
});
