// inserted-head-voice.spec.ts — THE INSERTED HEAD NEVER OWES A MOUTH
// (F2, the benchgen defects sheet 2026-11-28/29, EP01 Draft 2).
// @contract models-h3-inserted-head-voice
//
// THE BURN: a window authored as a held wide (an inserted still over a
// dialogue row) came back with a speaking face the author never
// composed. The dialogue sentence claimed "the on-screen speaker says
// the line below, mouth visible and articulating the words" from the
// window's ROWS alone — it never asked whether the window owns its own
// opening picture.
//
// THE LAW (audioStamp.ts's inserted-head law): a window whose
// generation head is an INSERTED still — a keyframe pin at
// generation-local frame 0, the frame-0 shorthand (`image`), or a
// `carry+keyframe` seam — does not choreograph its opening, so its
// dialogue sentence is stated as HEARD over the picture, never
// performed by a mouth the window invents. A window that composes its
// own opening keeps the mouth clause, and the extension (which
// continues the source's motion) is not an insertion.
//
// DEPTH: the assembly's own face (lanePromptText) for the sentence
// pairs, then the real composition root (loadCardDefs → def.schema →
// def.compose) for each of the three insertion seats and their two
// non-insertion controls — the prompt the run actually carries.
import "../../../../tests/helpers/boot-models.ts";
import { beforeAll, describe, it } from "vitest";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GraphBuilder } from "@melite/comfyui-card-kit/graph";
import { loadCardDefs } from "@melite/comfyui-cordis";
import type { CardDefinition } from "@melite/comfyui-card-kit/card-definition";
import { loadFacts } from "@melite/comfyui-card-kit/facts";
import type { ModelFacts } from "@melite/comfyui-card-kit/facts";
import { getModel, registryIds, registryModel } from "../../../engines/comfyui-cordis/src/models/models.ts";
import { lanePromptText } from "../src/audioStamp.ts";
import { LAWFUL_TEXT, LAWFUL_TEXT_CARRIED } from "../../../video/h3-timeline/tests/lawfulText.ts";

const FACTS = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "..", "engines", "comfyui-cordis", "data", "model-facts.json",
);
const facts = loadFacts(FACTS, { getModel, registryIds, registryModel });

const LINE = "It wasn't a code.";
const MOUTH = "mouth visible and articulating the words";
const HEARD = "the line below is HEARD over it";
const HEARD_MID = "the same voice is already speaking over the inserted frame";
const BASE = "a still room, the window at the far end";

type GNode = { class_type: string; inputs: Record<string, unknown> };
type Graph = Record<string, GNode>;

let def: CardDefinition;
let model: ModelFacts;

beforeAll(async () => {
  def = (await loadCardDefs()).get("h3-timeline")!;
  assert.ok(def, "the composition root serves the h3-timeline card");
  model = facts.models["h3"]!;
  assert.ok(model, "the h3 family facts row serves");
});

async function composeH3(doc: Record<string, unknown>, runId: string): Promise<Graph> {
  const g = new GraphBuilder();
  def.compose(def.schema({ ...doc }), model, g, runId);
  return g.toJSON() as Graph;
}

function promptOf(graph: Graph, w: number): string {
  return Object.entries(graph)
    .filter(([id]) => id.startsWith(`window${w}_`))
    .map(([, n]) => n.inputs["prompt"])
    .filter((v): v is string => typeof v === "string" && v !== "")
    .join("\n");
}

/** The dialogue row every arm seats: it starts inside window 1 and
 *  ends inside it, so the sentence pair under test is the from-head
 *  one (`endsHere` only appends the end sentence). */
const ROW = { src: "/art/tts/line.flac", start_frame: 18, dur_frames: 82, text: LINE, class: "dialogue" };

/** The two-call film every door arm rides: window 1 composes its own
 *  opening (or takes the seat under test), window 2's head is what the
 *  `transition` moves. Two calls by design — a one-call doc with clips
 *  PROMOTES a silent tail window, which is a different law (F4/F5). */
const TWO_CALLS = (transition?: string): Array<Record<string, unknown>> => [
  { text: LAWFUL_TEXT, start_frame: 0, end_frame: 124 },
  { text: LAWFUL_TEXT_CARRIED, start_frame: 124, end_frame: 243, ...(transition === undefined ? {} : { transition }) },
];

describe("lanePromptText — the inserted head's sentence pair", () => {
  const stamp = {
    src: "line.flac", slice_start_seconds: 0, delay_seconds: 0.75, slice_duration_seconds: 3.417,
    text: LINE, fromHead: true, endsHere: true,
  };
  const seats = { speechLang: "English", hearsRefAudio: false, where: "window 1", textSeat: "the call text" };

  it("a held head states the line as HEARD over the inserted picture, and drops the mouth clause", () => {
    const held = lanePromptText(BASE, { dialogue: stamp }, { ...seats, pictureHeld: true });
    assert.ok(held.includes(HEARD), "the sentence names the picture the shot opens from");
    assert.ok(!held.includes(MOUTH), "no mouth clause: the window does not compose the face");
    assert.ok(held.includes(`<d>[English] ${LINE}</d>`), "the words still ride — the row places the take");
  });

  it("a composed head keeps the mouth clause — the insertion is the clause's variable, never the film's", () => {
    const own = lanePromptText(BASE, { dialogue: stamp }, { ...seats, pictureHeld: false });
    assert.ok(own.includes(MOUTH), "a window that opens from its own text still performs the line");
    assert.ok(!own.includes(HEARD), "and never claims an insertion it has not got");
  });

  it("a line the held window picks up MID-WAY: the voice rides the picture and is never restarted", () => {
    const crossing = { ...stamp, fromHead: false, endsHere: false };
    const held = lanePromptText(BASE, { dialogue: crossing }, { ...seats, pictureHeld: true });
    assert.ok(held.includes(HEARD_MID), "the continuing voice names the inserted head");
    assert.ok(!held.includes("mouth articulating the continuing voice"), "no articulating mouth on a still");
    const own = lanePromptText(BASE, { dialogue: crossing }, { ...seats, pictureHeld: false });
    assert.ok(own.includes("mouth articulating the continuing voice"), "the composed head keeps the continuation's mouth");
  });
});

describe("the compose door — every seat that inserts a head gets the heard sentence", () => {
  it("a keyframe pin at film frame 0 is an insertion: the opening window HEARS its line", async () => {
    const graph = await composeH3({
      calls: TWO_CALLS(),
      keyframes: [{ frame: 0, image: "opening.png" }],
      audio_clips: [ROW],
    }, "h3_inserted_head_arm_1");
    const p1 = promptOf(graph, 1);
    assert.ok(p1.includes(HEARD), "the pin's window states the voice over the inserted frame");
    assert.ok(!p1.includes(MOUTH), "and never asks for a mouth the pin did not compose");
    assert.ok(p1.includes(`<d>[English] ${LINE}</d>`), "the row's words still reach the model");
  });

  it("the same film WITHOUT the pin states the mouth clause — the control the cure is read against", async () => {
    const graph = await composeH3({
      calls: TWO_CALLS(),
      audio_clips: [ROW],
    }, "h3_inserted_head_arm_2");
    const p1 = promptOf(graph, 1);
    assert.ok(p1.includes(MOUTH), "a window with no insertion composes its opening and performs the line");
    assert.ok(!p1.includes(HEARD), "nothing claims a held head");
  });

  it("the frame-0 shorthand (`image`) is the same insertion — the doc-level guide opens the film", async () => {
    const graph = await composeH3({
      image: "opening.png",
      calls: TWO_CALLS(),
      audio_clips: [ROW],
    }, "h3_inserted_head_arm_3");
    const p1 = promptOf(graph, 1);
    assert.ok(p1.includes(HEARD), "the shorthand's window is an insertion too");
    assert.ok(!p1.includes(MOUTH), "one law, three spellings");
  });

  it("a `carry+keyframe` seam inserts window 2's head; a `cut` seam does not", async () => {
    const crossed = await composeH3({
      calls: TWO_CALLS("carry+keyframe"),
      audio_clips: [{ ...ROW, start_frame: 150, dur_frames: 60 }],
    }, "h3_inserted_head_arm_4");
    const p2 = promptOf(crossed, 2);
    assert.ok(p2.includes(HEARD), "the seam's carried still is the window's head — the line rides it");
    assert.ok(!p2.includes(MOUTH), "the carried head never owes a mouth");

    const cut = await composeH3({
      calls: TWO_CALLS("cut"),
      audio_clips: [{ ...ROW, start_frame: 150, dur_frames: 60 }],
    }, "h3_inserted_head_arm_5");
    const c2 = promptOf(cut, 2);
    assert.ok(c2.includes(MOUTH), "a cut composes the window's own opening — the mouth clause stands");
    assert.ok(!c2.includes(HEARD), "no insertion, no heard sentence");
  });
});
