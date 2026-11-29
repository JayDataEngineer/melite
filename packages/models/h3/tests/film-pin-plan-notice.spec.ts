// film-pin-plan-notice.spec.ts — THE PIN-STATE GAP'S COMPOSE VOICE
// (B14, the benchgen defects sheet 2026-11-28/29).
// @contract models-h3-pin-state-notice
//
// THE BURN: `run-9a7243394bf6` window 1 pinned state A at f132 and
// state B at f164 — 32 f apart — and the film dissolved at f130-f134
// (a person moving from her seat to the aisle as a double exposure).
// A pin is a GUIDE: it holds a state, it does not animate a
// transition, and the change began ~30 f BEFORE the later pin.
//
// THE LAW: the composer NAMES two consecutive pins whose images differ
// and sit closer than PIN_STATE_MIN_GAP, with the receipt's cure text
// (write the change as motion in the call text; one state's pins per
// window). It never refuses — a deliberate dissolve is a legal
// authoring choice. The judgment is DOC-DERIVED: the model plane reads
// no pixels and no fs (the B18 realpath lesson), so the trigger is the
// author's own statement that two DIFFERENT images ride one window close
// together. The gap is the measured constant, derived here, never a
// hand literal — a moved threshold reds the boundary arm.
import "../../../../tests/helpers/boot-models.ts";
import { beforeAll, describe, it } from "vitest";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCardDefs } from "@melite/comfyui-cordis";
import type { CardDefinition } from "@melite/comfyui-card-kit/card-definition";
import { GraphBuilder } from "@melite/comfyui-card-kit/graph";
import { loadFacts } from "@melite/comfyui-card-kit/facts";
import type { ModelFacts } from "@melite/comfyui-card-kit/facts";
import { getModel, registryIds, registryModel } from "../../../engines/comfyui-cordis/src/models/models.ts";
import { PIN_STATE_MIN_GAP, filmAdmissionNotices } from "@melite/contracts/timelineContract";
import { LAWFUL_TEXT } from "../../../video/h3-timeline/tests/lawfulText.ts";

const FACTS = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "..", "engines", "comfyui-cordis", "data", "model-facts.json",
);
const facts = loadFacts(FACTS, { getModel, registryIds, registryModel });

let def: CardDefinition;
let model: ModelFacts;

beforeAll(async () => {
  def = (await loadCardDefs()).get("h3-timeline")!;
  assert.ok(def, "the composition root serves the h3-timeline card");
  model = facts.models["h3"]!;
  assert.ok(model, "the h3 family facts row serves");
});

/** A grid-legal first window (22 + 17k → 277 f) inside which both pins
 *  ride; the pins are the only variable the arms move. */
const doc = (
  pins: ReadonlyArray<{ frame: number; image: string }>,
): Record<string, unknown> =>
  def.schema({
    calls: [{ start_frame: 0, end_frame: 277, text: LAWFUL_TEXT }],
    keyframes: pins.map((p) => ({ frame: p.frame, image: p.image })),
  }) as Record<string, unknown>;

const PIN_NOTICES = (pins: ReadonlyArray<{ frame: number; image: string }>): readonly string[] =>
  filmAdmissionNotices(doc(pins)).filter((n) => n.includes("pins a different image"));

describe("the pin-state gap's compose voice", () => {
  it("ARM 1 — the receipt's shape: two different images 32 f apart are NAMED, with the cure text", () => {
    const notices = PIN_NOTICES([
      { frame: 132, image: "/data/input/state-a.png" },
      { frame: 164, image: "/data/input/state-b.png" },
    ]);
    assert.equal(notices.length, 1, "exactly one notice for the one pair: " + notices.join(" | "));
    const n = notices[0]!;
    assert.ok(n.includes("/data/input/state-b.png"), "the notice names the later pin's image: " + n);
    assert.ok(n.includes("/data/input/state-a.png"), "the notice names the earlier pin's image: " + n);
    assert.ok(n.includes("32 f after"), "the notice names the measured gap: " + n);
    assert.ok(n.includes("a pin holds a state"), "the notice names the law: " + n);
    assert.ok(n.includes("write the change as motion in the call text"),
      "the notice names the receipt's cure: " + n);
  });

  it("ARM 2 — the SAME image twice is no notice: a re-pin of one state is legal authoring", () => {
    const notices = filmAdmissionNotices(doc([
      { frame: 132, image: "/data/input/state-a.png" },
      { frame: 164, image: "/data/input/state-a.png" },
    ]));
    assert.deepEqual(notices.filter((n) => n.includes("pins a different image")), [],
      "one state pinned twice says nothing: " + notices.join(" | "));
  });

  it("ARM 3 — different images at or past the measured gap are no notice (a spaced change is a plan)", () => {
    const notices = filmAdmissionNotices(doc([
      { frame: 100, image: "/data/input/state-a.png" },
      { frame: 100 + PIN_STATE_MIN_GAP, image: "/data/input/state-b.png" },
    ]));
    assert.deepEqual(notices.filter((n) => n.includes("pins a different image")), [],
      `a ${PIN_STATE_MIN_GAP} f change is the author's plan, not a dissolve: ` + notices.join(" | "));
  });

  it("ARM 4 — the boundary is DERIVED from PIN_STATE_MIN_GAP: one frame under fires, the constant itself does not", () => {
    const under = filmAdmissionNotices(doc([
      { frame: 100, image: "/data/input/state-a.png" },
      { frame: 100 + PIN_STATE_MIN_GAP - 1, image: "/data/input/state-b.png" },
    ])).filter((n) => n.includes("pins a different image"));
    assert.equal(under.length, 1, "PIN_STATE_MIN_GAP - 1 fires (the constant is the law): " + under.join(" | "));
    const at = filmAdmissionNotices(doc([
      { frame: 100, image: "/data/input/state-a.png" },
      { frame: 100 + PIN_STATE_MIN_GAP, image: "/data/input/state-b.png" },
    ])).filter((n) => n.includes("pins a different image"));
    assert.equal(at.length, 0, "the constant's own gap is legal");
  });

  it("ARM 5 — an out-of-order listing judges by the PLAN: pins sort by frame, never by the doc's listing", () => {
    const notices = PIN_NOTICES([
      { frame: 164, image: "/data/input/state-b.png" },
      { frame: 132, image: "/data/input/state-a.png" },
    ]);
    assert.equal(notices.length, 1, "the pair judges in frame order: " + notices.join(" | "));
    assert.ok(
      notices[0]!.includes('"/data/input/state-b.png" pins a different image 32 f after "/data/input/state-a.png"'),
      "the notice names the LATER image first (frame order): " + notices[0],
    );
  });

  it("ARM 6 — a NOTICE, never a refusal: the dissolving doc still composes (a deliberate dissolve is legal)", () => {
    const walked = doc([
      { frame: 132, image: "/data/input/state-a.png" },
      { frame: 164, image: "/data/input/state-b.png" },
    ]);
    assert.doesNotThrow(
      () => def.compose(walked, model, new GraphBuilder(), "run_pin_notice_admits"),
      "the notice rides the admission pass; the compose is not gated by it",
    );
    assert.equal(PIN_NOTICES([
      { frame: 132, image: "/data/input/state-a.png" },
      { frame: 164, image: "/data/input/state-b.png" },
    ]).length, 1, "and the notice still rides the admitted doc");
  });
});
