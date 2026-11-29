// reshoot-skill-parity.spec.ts — THE SKILL-PARITY WALL (2026-11-12): the
// re-shoot skill's dial table and the one-door roster are DERIVED facts,
// so they must agree with the code's own homes, not a prose copy.
//
// THE BURN this closes (skills audit 2026-11-12, MEDIUM): `agent-docs.spec.ts`
// pinned phrases ("the identity camera", "never flat") but nothing pinned the
// skill's NUMBERS. A band or default could drift in SKILL.md while the card
// still served the emission's bounds — the exact class the §8 unification
// folded into `RESHOOT_DIAL_BOUNDS`, recreated on the doc face.
//
// THE LAW here: every bounded dial the emission enforces appears in the
// SKILL.md table with the SAME band and the SAME served default; every
// served field is documented with the same default; the boolean seats are
// documented as false; and both bag skills name ALL FIFTEEN one-door pairs the
// card refuses (five bags → ten unordered pairs), derived from the card's
// own armed kinds rather than a hand list.
import "../../../../tests/helpers/boot-models.ts";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import assert from "node:assert/strict";
import { loadCardDefs } from "@melite/comfyui-cordis";
import type { CardDefinition } from "@melite/comfyui-card-kit/card-definition";
import { RESHOOT_DIAL_BOUNDS, readReshootAim } from "../../../models/h3/src/reshoot.ts";
import { SILENT_TAIL_FRAMES } from "@melite/contracts/timelineContract";

const HERE = dirname(fileURLToPath(import.meta.url));
const SKILLS = join(HERE, "..", "src", "agents", "skills");
const readSkill = (name: string): string =>
  readFileSync(join(SKILLS, name, "SKILL.md"), "utf-8");

let def: CardDefinition;
let reshootKind: Record<string, unknown>;

beforeAll(async () => {
  def = (await loadCardDefs()).get("h3-timeline")!;
  assert.ok(def, "the composition root serves the h3-timeline card");
  reshootKind = ((def as unknown as { mods?: Array<Record<string, unknown>> }).mods ?? [])
    .find((k) => k.kind === "reshoot")!;
  assert.ok(reshootKind, "the served card carries the reshoot mod kind");
});

type FieldRow = { name: string; type?: string; default: unknown; min?: number; max?: number };
const fields = (): Map<string, FieldRow> =>
  new Map(
    ((reshootKind.fields as FieldRow[] | undefined) ?? []).map((f) => [f.name, f]),
  );

/** The skill's dial line: `- \`name\` (BAND, DEFAULT) — prose`. Returns
 *  the band and default as numbers, or null when the line is absent. */
const dialLine = (md: string, name: string): { band: string; def: number } | null => {
  const m = md.match(new RegExp(`^\\s*- \`${name}\` \\(([^,]+), ([^)]+)\\)`, "m"));
  if (m === null) return null;
  const bare = (s: string): number => Number(s.trim().replace("−", "-"));
  return { band: m[1]!.trim(), def: bare(m[2]!) };
};

/** Parse the skill's band notation: `±180` or `lo–hi` (unicode minus and
 *  en dash, the doc's own typography). */
const bandOf = (band: string): [number, number] => {
  const num = (s: string): number => Number(s.replace("−", "-"));
  if (band.startsWith("±")) {
    const n = num(band.slice(1));
    return [-n, n];
  }
  const [lo, hi] = band.split("–");
  return [num(lo!), num(hi!)];
};

describe("the re-shoot skill's dial table agrees with the code's own homes", () => {
  it("ARM 1 — every emission-bounded dial carries the SAME band and served default (numbers, not phrases)", () => {
    const md = readSkill("reshoot");
    const served = fields();
    for (const [name, [lo, hi]] of Object.entries(RESHOOT_DIAL_BOUNDS)) {
      const line = dialLine(md, name);
      assert.ok(line !== null, `SKILL.md states the ${name} band`);
      assert.deepEqual(bandOf(line.band), [lo, hi],
        `SKILL.md's ${name} band ${line.band} == RESHOOT_DIAL_BOUNDS [${lo}, ${hi}]`);
      const row = served.get(name);
      assert.ok(row !== undefined, `the card serves the ${name} row`);
      assert.equal(line.def, row.default,
        `SKILL.md's ${name} default ${line.def} == the served row's ${String(row.default)}`);
      assert.equal(row.min, lo);
      assert.equal(row.max, hi);
    }
  });

  it("ARM 2 — the boolean seats are documented as off and served as false", () => {
    const md = readSkill("reshoot");
    const served = fields();
    // one shared line names both flags with their default
    assert.match(md, /`smooth_depth` \/ `invert_depth` \(false\)/);
    for (const name of ["smooth_depth", "invert_depth"]) {
      assert.equal(served.get(name)?.default, false, `${name} serves false`);
    }
  });

  it("ARM 2b — the region-aim seats are documented and served (M-T5): the subject, the threshold, the empty default", () => {
    // The aim seat is a string, never a bounded dial (ARM 1's dial
    // walk skips it by construction): judged against the SERVED row
    // and the skill prose, never a band.
    const md = readSkill("reshoot");
    const served = fields();
    assert.match(md, /`region_prompt`/, "SKILL.md documents the aim seat");
    assert.match(md, /`detection_threshold`/, "SKILL.md documents the threshold");
    assert.equal(served.get("region_prompt")?.type, "string", "the aim seat is a string row");
    assert.equal(served.get("region_prompt")?.default, "", "the empty-unset default rides the graph unchanged");
    assert.equal(served.get("detection_threshold")?.default, 0.5, "the served threshold matches the edit verb's own seat");
  });

  it("ARM 3 — both bag skills name the ONE surviving pair and the five alias names, derived from the card's armed kinds", () => {
    // the armed bags are the card's own list — a door is every armed
    // kind except the co-arming adapter bag (GAPS-19: the refine door
    // stacks windows, so the roster follows the kind, not the ceiling);
    // six kinds → fifteen unordered pairs, so a seventh bag forces both
    // docs to state its six new pairs
    const kinds = ((def as unknown as { mods?: Array<Record<string, unknown>> }).mods ?? [])
      .filter((k) => typeof k.param_key === "string" && k.kind !== "loras")
      .map((k) => String(k.param_key));
    expect(kinds.sort()).toEqual(["edit", "reshoot"]);
    const pairs: string[] = [];
    for (let i = 0; i < kinds.length; i++) {
      for (let j = i + 1; j < kinds.length; j++) pairs.push(`${kinds[i]}↔${kinds[j]}`);
    }
    expect(pairs).toHaveLength(1);
    // the five legacy names are preset cells of the edit bag — a leaf
    // that still teaches them as doors would send an agent at a
    // removed surface, so both leaves name the alias law
    for (const legacy of ["replace", "repair", "extend", "refine", "upscale"]) {
      for (const skill of ["reshoot", "swap"]) {
        assert.match(readSkill(skill), new RegExp(legacy),
          `${skill}/SKILL.md names the ${legacy} alias spelling`);
      }
    }
    for (const skill of ["reshoot", "swap"]) {
      const md = readSkill(skill);
      const lower = md.toLowerCase();
      for (const pair of pairs) {
        const [a, b] = pair.split("↔");
        const arrow = lower.includes(`${a}↔${b}`) || lower.includes(`${b}↔${a}`);
        const prose = lower.includes(`${a}`) && lower.includes(`${b}`) &&
          /refuse/i.test(md) && /armed/i.test(md);
        assert.ok(arrow || prose,
          `${skill}/SKILL.md names the ${pair} refusal (arrow or armed-refusal prose)`);
      }
      assert.match(md, /one door per doc/i, `${skill}/SKILL.md states the law`);
    }
    // Friction-report doc nit (item 10): the reshoot leaf used to teach the
    // false universal ("ANY two armed mod bags REFUSE"), while `loras` is the
    // seventh bag and coexists with every arm. The pairs above are the six-arm
    // law; this arm pins the exemption in words.
    const reshootMd = readSkill("reshoot");
    assert.doesNotMatch(reshootMd, /ANY two armed mod bags/i,
      "reshoot/SKILL.md must not teach the false universal — loras is exempt");
    assert.match(reshootMd, /THE LORA BAG IS NOT AN ARM/i,
      "reshoot/SKILL.md names the lora-bag exemption");
    assert.match(reshootMd, /co-arming rider/i,
      "reshoot/SKILL.md names loras as the co-arming rider (never a pair member)");
    assert.match(reshootMd, /COEXISTS/i,
      "reshoot/SKILL.md states that loras coexists with any armed arm");
  });

  it("THE STAMP LAW: the re-shoot skill names what is live-proven, its unproven half, and cites no archaeology", () => {
    // The served skill states its verification posture as plain
    // present-tense law: what the door has proven, and what is STILL
    // unproven (the honest half — never a blanket claim over an
    // unrendered chain). Served copy carries no history archaeology:
    // no dated stamp, no receipt path, no run id — dev_docs owns that
    // material.
    const md = readSkill("reshoot");
    assert.match(md, /TWO doors/i,
      "reshoot/SKILL.md states the served roster (TWO doors) in plain present-tense law");
    assert.match(md, /COEXISTS/i,
      "reshoot/SKILL.md states the loras co-existence law");
    assert.doesNotMatch(md, /VERIFIED LIVE \d{4}-\d{2}-\d{2}/,
      "reshoot/SKILL.md carries no dated VERIFIED LIVE stamp");
    assert.doesNotMatch(md, /receipts\/[a-z0-9-]+\.md/,
      "reshoot/SKILL.md cites no receipt path");
    assert.doesNotMatch(md, /run-[0-9a-f]{8,}/,
      "reshoot/SKILL.md cites no run id");
  });

  it("THE PROMOTED TAIL'S PICTURE IS TAUGHT: the skill states the tail's frames and the authored cut, derived from the constant", () => {
    // B27 (the defects sheet's reshoot double exposure): a re-shoot is
    // ONE call plus clips — the card promotes it and appends the silent
    // tail, and the tail's frames are the last re-shot frame carried
    // forward with the bake's character sheet double-exposed over it.
    // The skill was silent, so an author cut the whole film's duration
    // and shipped the tail. The law: the leaf states the tail (its
    // frame count DERIVED from the constant the card mints with) and
    // the authored cut (0 … N−1, N = the authored end_frame) — a
    // reworded-away clause or a moved constant reds here.
    const md = readSkill("reshoot");
    assert.match(md, new RegExp(`\\*\\*${SILENT_TAIL_FRAMES}-frame silent tail\\*\\*`),
      "the skill states the promoted tail's frame count (the card's own constant)");
    assert.match(md, /frames\s*`0 … N−1`/,
      "the skill states the deliverable cut: frames 0 … N−1");
    assert.match(md, /character sheet[\s\n-]*double-exposed/,
      "the skill states the tail's picture (the sheet double exposure)");
  });

  it("THE TWIN FIGURE IS TAUGHT: the source's own figure rides the warp, and the tighter lens is the measured cure", () => {
    // B30 (the defects sheet): a re-shoot of a window whose aimed
    // subject STANDS in the wide draws them TWICE — the close-up as
    // asked plus the source wide's own figure left at their true seat,
    // because the warp guide is the source's own pixels and nothing in
    // the chain knows the two figures are one person. The measured
    // cure is the LENS, not the move (a telephoto crops the source
    // figure out of the moved camera's frustum, four measured
    // re-shoots), at the cost of the framing; the check is the
    // BACKGROUND, never the face. The skill was silent, so a twin
    // shipped as if authored — this arm reds if the teaching is
    // reworded away, and the warp-mask cure stays the engine's.
    const md = readSkill("reshoot");
    assert.match(md, /SOURCE'S OWN PIXELS/, "the skill names why the twin exists (the warp is the source's own pixels)");
    assert.match(md, /source wide's[\s\n]+own figure/, "the skill names the figure left standing behind");
    assert.match(md, /TIGHTER LENS/, "the skill names the measured cure (the lens, not the move)");
    assert.match(md, /`zoom 28`/, "the skill states the telephoto that crops the source figure out");
    assert.match(md, /BACKGROUND, not the face/i, "the skill states the check: the background thirds, never the face");
    assert.match(md, /engine's cure/, "the skill names the warp-mask cure as the engine's, never the card's");
  });

  it("A MOVING SUBJECT IS TAUGHT: keep the camera on the source's side — a large orbit turns travel into depth", () => {
    // B31 (the same sheet): a 150° orbit round a subject who walks out
    // of the window came back as a STATIC close-up — the walk missing,
    // nothing else wrong — because the reprojection turns their travel
    // into depth the re-render does not draw; the same window on the
    // source's own side followed the walk frame for frame. The skill
    // was silent, so a large orbit read as a free camera move. The
    // law: the leaf states the cause, the bound for a moving subject,
    // the measured shape of the cure, and when a large orbit IS
    // lawful (a subject who stays in one place).
    const md = readSkill("reshoot");
    assert.match(md, /turns their travel into depth/i, "the skill names the cause");
    assert.match(md, /\|orbit\| ≤ 45/, "the skill states the bound for a moving subject");
    assert.match(md, /source's own side/, "the skill states where the camera stays");
    assert.match(md, /stays in one place/i, "the skill states when a large orbit is lawful");
    assert.match(md, /followed the walk frame for frame/i, "the skill states the measured cure");
  });

  it("THE ROWS ARE MIX-ONLY IS TAUGHT: the mouth follows the source clip, and a late source is cured in the A mix", () => {
    // B28 (the defects sheet, 2026-11-28/29): a re-shoot IS conditioned
    // on the source clip, so its lips perform the CLIP's words — the
    // rows a re-shoot press carries are mix-only and retime nothing.
    // The sheet's earlier claim (rows drive the mouth) was retracted on
    // measurement: the same mouth at the source's own frames for a line
    // the TTS row put elsewhere. The skill was silent, so an agent
    // pressed a row and expected a retime. The law: the leaf names the
    // conditioning, the mix-only rows, the consequence (a late source
    // makes every re-shoot late) and the cure (the A film's own mix).
    const md = readSkill("reshoot");
    assert.match(md, /conditioned on the SOURCE CLIP/i, "the skill names what conditions the mouth");
    assert.match(md, /MIX-ONLY/i, "the skill names the rows' seat");
    assert.match(md, /RETIME NOTHING/i, "the skill says the rows retime nothing");
    assert.match(md, /late by the same frames/i, "the skill states the consequence of a late source");
    assert.match(md, /cure a late source in the A film's MIX/i, "the skill names the cure's home (never the re-shoot press)");
    assert.match(md, /engine-side change, owed/i, "the skill is honest about the unbuilt conditioning lane");
  });

  it("THE AIM SEAT'S DIAL LAW: readReshootAim passes the stated threshold verbatim and defaults the absent one to 0.5", () => {
    // The region-aim seat's threshold is the detection dial the
    // skill's table documents: a stated number rides VERBATIM (the
    // skill tunes detection; the code never clamps or re-derives
    // it), an absent one lands the served default 0.5, and a blank
    // seat is no chain delta at all (undefined — the door arms
    // nothing). Each arm rides readReshootAim's own return, never a
    // hand literal.
    assert.equal(readReshootAim({}), undefined, "no bag at all — the seat is absent");
    assert.equal(readReshootAim({ reshoot: [{ region_prompt: "   " }] }), undefined,
      "a blank region_prompt arms nothing (no chain delta)");
    const stated = readReshootAim({ reshoot: [{ region_prompt: "the brass latch", detection_threshold: 0.8 }] });
    assert.ok(stated, "a named subject arms the aim seat");
    assert.equal(stated!.prompt, "the brass latch", "the prompt rides trimmed verbatim");
    assert.equal(stated!.detectionThreshold, 0.8, "a stated threshold rides verbatim — never clamped");
    const defaulted = readReshootAim({ reshoot: [{ region_prompt: "the brass latch" }] });
    assert.equal(defaulted!.detectionThreshold, 0.5, "the absent threshold lands the served default");
  });
});
