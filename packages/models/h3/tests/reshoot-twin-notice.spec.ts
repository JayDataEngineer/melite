// reshoot-twin-notice.spec.ts — THE TWIN FIGURE'S COMPOSE VOICE
// (B30, the benchgen defects sheet 2026-11-28/29).
// @contract models-h3-reshoot-twin-notice
//
// THE BURN: run-764e3dd185d2-25f47144 (b18) and run-819824ddfb44-25fa956d
// (b19) — re-shoots of a window whose subject stands in the wide, the aim
// armed on her face, zoom unstated (the 50° default lens) — drew her LARGE
// and NEARER as asked while the source wide's own figure of her stayed at
// her true seat in the background: two of one person in one frame, for the
// whole window. Nothing at the compose door said the risk (the skill leaf
// now teaches it), and whether a given window twins was learned only by
// pressing it.
//
// THE LAW: the composer NAMES the twin shape — the aim armed
// (`region_prompt`) with the lens at or wider than the measured cure — with
// the cure text (a telephoto lens at RESHOOT_TWIN_CURE_ZOOM or tighter: four
// re-shoots, no twin). It never refuses: a subject who sits where the
// re-render puts them shows no twin, and the tighter lens reshapes the shot
// to fit the cure — the author's call. The judgment is DOC-DERIVED (the
// model plane reads no pixels and no fs — the B18 lesson): the bag's own
// aim and lens are the author's statement of the shape. The cure is the
// measured constant, derived here, never a hand literal — a moved threshold
// reds the boundary arm — and it rides the served lens band.
import "../../../../tests/helpers/boot-models.ts";
import { beforeAll, describe, it } from "vitest";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCardDefs } from "@melite/comfyui-cordis";
import type { CardDefinition } from "@melite/comfyui-card-kit/card-definition";
import { GraphBuilder } from "@melite/comfyui-card-kit/graph";
import { instantiateAction } from "@melite/comfyui-card-kit";
import { loadFacts } from "@melite/comfyui-card-kit/facts";
import type { ModelFacts } from "@melite/comfyui-card-kit/facts";
import { getModel, registryIds, registryModel } from "../../../engines/comfyui-cordis/src/models/models.ts";
import { RESHOOT_TWIN_CURE_ZOOM, filmAdmissionNotices } from "@melite/contracts/timelineContract";
import { RESHOOT_DIAL_BOUNDS } from "../src/reshoot.ts";
import { film } from "../src/actions.ts";
import { LAWFUL_TEXT } from "../../../video/h3-timeline/tests/lawfulText.ts";
import { primeFamilySeats } from "../../../video/h3-timeline/src/family-seats.ts";

const FACTS = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "..", "engines", "comfyui-cordis", "data", "model-facts.json",
);
const facts = loadFacts(FACTS, { getModel, registryIds, registryModel });

let def: CardDefinition;

beforeAll(async () => {
  def = (await loadCardDefs()).get("h3-timeline")!;
  assert.ok(def, "the composition root serves the h3-timeline card");
  await primeFamilySeats();
});

/** The re-shoot facts the chain composes against (reshoot.spec.ts's own
 *  fixture: the lane's unet and the two mod seats). */
const H3: ModelFacts = {
  id: "h3",
  card: "h3-timeline",
  defaults: {},
  lane_inputs: { unet: "minimax_h3_hybrid_fl2va_ref2va_b30-49-int8.safetensors" },
  variants: [],
  variant_groups: [],
  outputs: [],
  mods: ["loras", "controlnet"],
} as ModelFacts & { mods: string[] };

/** A grid-legal re-shoot window (124 f = 22 + 17·6) over a source clip;
 *  the bag entry is the only variable the arms move. The doc rides the
 *  REAL schema walk (the served wire names are judged, never a copy). */
const doc = (entry: Record<string, unknown>): Record<string, unknown> =>
  def.schema({
    calls: [{ start_frame: 0, end_frame: 124, text: LAWFUL_TEXT }],
    reshoot: [{ source_clip: "sources/take3.mp4", ...entry }],
  }) as Record<string, unknown>;

const TWIN_NOTICES = (entry: Record<string, unknown>): readonly string[] =>
  filmAdmissionNotices(doc(entry)).filter((n) => n.startsWith("reshoot: the aim"));

describe("the twin figure's compose voice (the re-shoot aim)", () => {
  it("ARM 1 — the receipt's shape: the aim armed, the lens unstated, is NAMED once with the cure text", () => {
    const notices = TWIN_NOTICES({ region_prompt: "her face" });
    assert.equal(notices.length, 1, "exactly one notice for the one bag entry: " + notices.join(" | "));
    const n = notices[0]!;
    assert.ok(n.includes('"her face"'), "the notice names the aim: " + n);
    assert.ok(n.includes("two of one person"), "the notice names the measured fault: " + n);
    assert.ok(n.includes(`zoom ${RESHOOT_TWIN_CURE_ZOOM}`), "the notice names the measured cure lens: " + n);
    // THE RECEIPT'S OWN NUMBER, pinned apart from the constant: the four
    // re-shoots that carried no twin were pressed at zoom 28. Every
    // other arm derives from RESHOOT_TWIN_CURE_ZOOM, so a retuned
    // constant moves the whole law silently — this literal is what reds.
    assert.equal(RESHOOT_TWIN_CURE_ZOOM, 28, "the measured cure is 28° (run-a546a0732d2a, run-fb382fda1cbf, run-6c66c180fe80, run-07ae38fe876b): a retune is a new measurement, not an edit");
    assert.ok(n.includes("zoom 28"), "the notice's cure lens is the receipts' own 28°: " + n);
    assert.ok(n.includes("unstated"), "the notice says the lens was unstated here: " + n);
  });

  it("ARM 2 — the measured cure stated (zoom at the constant) is NO notice: the author already holds it", () => {
    assert.deepEqual(TWIN_NOTICES({ region_prompt: "her face", zoom: RESHOOT_TWIN_CURE_ZOOM }), [],
      "the cure in the doc stands the notice down");
  });

  it("ARM 3 — a lens TIGHTER than the cure is no notice (the band's own floor)", () => {
    const [lo] = RESHOOT_DIAL_BOUNDS.zoom!;
    assert.deepEqual(TWIN_NOTICES({ region_prompt: "her face", zoom: lo }), [],
      `zoom ${lo} is tighter than the cure — nothing to say`);
  });

  it("ARM 4 — the boundary is DERIVED from RESHOOT_TWIN_CURE_ZOOM: one degree wider fires naming the stated lens, the constant itself does not", () => {
    const wider = TWIN_NOTICES({ region_prompt: "her face", zoom: RESHOOT_TWIN_CURE_ZOOM + 1 });
    assert.equal(wider.length, 1, "RESHOOT_TWIN_CURE_ZOOM + 1 fires (the constant is the law): " + wider.join(" | "));
    assert.ok(wider[0]!.includes(`zoom ${RESHOOT_TWIN_CURE_ZOOM + 1} stated`),
      "the notice names the STATED lens, never 'unstated': " + wider[0]);
    assert.ok(!wider[0]!.includes("unstated"), "a stated lens is never called unstated: " + wider[0]);
    assert.deepEqual(TWIN_NOTICES({ region_prompt: "her face", zoom: RESHOOT_TWIN_CURE_ZOOM }), [],
      "the constant's own lens is the cure");
    // a non-finite lens is no lens: the warn treats it as unstated
    const nan = TWIN_NOTICES({ region_prompt: "her face", zoom: Number.NaN });
    assert.equal(nan.length, 1, "a NaN zoom reads as unstated — the warn fires: " + nan.join(" | "));
    assert.ok(nan[0]!.includes("unstated"), "and says so: " + nan[0]);
  });

  it("ARM 5 — NO aim, no notice: the explicit-pivot posture is not the measured twin class (the lens unstated)", () => {
    assert.deepEqual(TWIN_NOTICES({}), [], "an empty aim says nothing");
    assert.deepEqual(TWIN_NOTICES({ region_prompt: "   " }), [], "a blank aim is no aim (trimmed)");
    assert.deepEqual(TWIN_NOTICES({ region_prompt: 7 }), [], "a non-string aim is no aim");
  });

  it("ARM 6 — the cure rides the SERVED lens band: inside the dial bounds the re-shoot chain refuses out-of-band", () => {
    const [lo, hi] = RESHOOT_DIAL_BOUNDS.zoom!;
    assert.ok(lo! <= RESHOOT_TWIN_CURE_ZOOM && RESHOOT_TWIN_CURE_ZOOM <= hi!,
      `the cure ${RESHOOT_TWIN_CURE_ZOOM}° sits inside the served band [${lo}, ${hi}]`);
    // a TELEPHOTO: on the tight side of the band (the band's low end is
    // the tightest lens, 20°; the official default sits mid-band)
    assert.ok(RESHOOT_TWIN_CURE_ZOOM < (lo! + hi!) / 2,
      `the cure ${RESHOOT_TWIN_CURE_ZOOM}° is a telephoto — the tight half of [${lo}, ${hi}]`);
  });

  it("ARM 7 — a NOTICE, never a refusal: the aimed, wide-lensed re-shoot still composes the camera chain", () => {
    const walked = doc({ region_prompt: "her face" });
    const g = new GraphBuilder();
    instantiateAction(film, walked, H3, g, "run_twin_notice_admits");
    const classes = Object.values(g.toJSON() as Record<string, { class_type: string }>).map((n) => n.class_type);
    assert.ok(classes.includes("CrossViewWarp"), "the re-shoot chain rode the compose: " + classes.filter((c) => /CrossView|MoGe/.test(c)).join(", "));
    assert.equal(TWIN_NOTICES({ region_prompt: "her face" }).length, 1, "and the notice still rides the admitted doc");
  });

  it("ARM 8 — THE JOURNEY ARM: the notice reaches the run record's admission warns through the card's own seat wiring", () => {
    const notices = def.admissionWarns?.(doc({ region_prompt: "her face" })) ?? [];
    assert.ok(notices.some((n) => n.startsWith("reshoot: the aim") && n.includes('"her face"')),
      "the card's admissionWarns carries the twin notice (run_status serves it): " + notices.join(" | "));
    const quiet = def.admissionWarns?.(doc({ region_prompt: "her face", zoom: RESHOOT_TWIN_CURE_ZOOM })) ?? [];
    assert.ok(!quiet.some((n) => n.startsWith("reshoot: the aim")),
      "the cured doc's run record carries no twin notice: " + quiet.join(" | "));
  });
});
