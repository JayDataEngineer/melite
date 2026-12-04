// @melite/models-h3 — THE CHAIN-PERSISTENCE WALL (2026-12-03, the
// upstream H3 methods adoption D1; operator: "The key is likely too,
// the ability to upscale with a video on disk, with motion context.
// I think we hand rolled our own solution"). The estate's film
// spine retired MotionContextSaveLatent with the seam (cross-run
// continuity moved to the FL2VA anchor) and never wrote the chain
// files upstream's MiniMaxH3ChainUpscale reads — so the "upscale a
// finished film with its joins held" door had nothing on disk to
// open. This seat: `persist_latent` (General, default OFF) composes
// one MiniMaxH3MotionContextSaveLatent per window beside the
// window's clip, in the Motion Context chain format
// (`<runId>/chain/clip`, clip_index = k, pin_frames = the carried
// head, prompt = the window's text). Every invariant gets its own
// firing arm; each judges the graph's own truth (the seam's
// overlap_frames, the decode's samples, the call roster), never a
// copied literal. The OFF arm is the frozen-golden guarantee: the
// un-gated film composes no save node at all.
// No @contract marker: package-local law, prose header (the
// output-name file-plane wall's shape).
import "../../../../tests/helpers/boot-models.ts";
import { describe, it, beforeAll } from "vitest";
import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { GraphBuilder } from "@melite/comfyui-card-kit/graph";
import { loadCardDefs } from "@melite/comfyui-cordis";
import { loadFacts } from "@melite/comfyui-card-kit/facts";
import type { ModelFacts } from "@melite/comfyui-card-kit/facts";
import { getModel, registryIds, registryModel } from "../../../engines/comfyui-cordis/src/models/models.ts";
import type { H3Facts } from "../src/actions.ts";
import { paramSchema } from "../src/schema.ts";
import { LAWFUL_TEXT, LAWFUL_TEXT_CARRIED } from "../../../video/h3-timeline/tests/lawfulText.ts";

const SAVE_CLASS = "MiniMaxH3MotionContextSaveLatent";

type Node = { class_type: string; inputs: Record<string, unknown> };
type Graph = Record<string, Node>;
type Ref = [string, number];

const FACTS: H3Facts = {
  unet: "minimax_h3_hybrid_fl2va_ref2va_b30-49-int8.safetensors",
  clip: "qwen3vl_32b_minimax_h3_int8_convrot.safetensors",
  vae_video: "minimax_h3_video_vae_int8_convrot.safetensors",
  vae_audio: "minimax_h3_audio_vae_fp32.safetensors",
};

const FACTS_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "..", "..",
  "packages", "engines", "comfyui-cordis", "data", "model-facts.json",
);
const facts = loadFacts(FACTS_PATH, { getModel, registryIds, registryModel });

const isRef = (v: unknown): v is Ref =>
  Array.isArray(v) && v.length === 2 && typeof v[0] === "string" && typeof v[1] === "number";

const CALLS = [
  { text: LAWFUL_TEXT, start_frame: 0, end_frame: 56 },
  { text: LAWFUL_TEXT_CARRIED, start_frame: 56, end_frame: 124 },
];

const filmDoc = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  variant: "t4_open", length: 124, seed: 42,
  calls: CALLS.map((c) => ({ ...c })),
  ...over,
});

/** The composed graph's nodes of one class, in graph order. */
const ofClass = (g: Graph, cls: string): Node[] =>
  Object.values(g).filter((n) => n.class_type === cls);

/** The chain clips keyed by clip_index. */
const clipsOf = (g: Graph): Map<number, Node> => {
  const out = new Map<number, Node>();
  for (const n of ofClass(g, SAVE_CLASS)) out.set(n.inputs["clip_index"] as number, n);
  return out;
};

/** Walk a clip's `latent` upstream to the sampler and report the
 * continuation node its latent_image came from, if any — the seam's
 * own node for THIS window (never a clip-order guess). */
const continuationOf = (g: Graph, clip: Node): Node | undefined => {
  const latent = clip.inputs["latent"];
  if (!isRef(latent)) return undefined;
  const sampler = g[latent[0]];
  if (sampler === undefined || sampler.class_type !== "SamplerCustomAdvanced") return undefined;
  const target = sampler.inputs["latent_image"];
  if (!isRef(target)) return undefined;
  const cont = g[target[0]];
  return cont?.class_type === "MiniMaxH3FiniteLatentContinuation" ? cont : undefined;
};

describe("THE CHAIN-PERSISTENCE WALL (persist_latent — the Motion Context chain files beside every window clip)", () => {
  let compose: (doc: Record<string, unknown>, runId: string) => Promise<Graph>;

  beforeAll(async () => {
    const defs = await loadCardDefs();
    const def = defs.get("h3-timeline");
    assert.ok(def, "the composition root serves the h3-timeline card");
    const model = facts.models["h3"];
    assert.ok(model, "the h3 family facts row serves");
    compose = async (doc, runId) => {
      const g = new GraphBuilder();
      def.compose(def.schema({ ...doc }), model, g, runId);
      return g.toJSON() as Graph;
    };
  });

  it("THE FROZEN DEFAULT: an un-gated doc composes NO chain clip and no /chain/ prefix anywhere (the goldens stay byte-identical)", async () => {
    const g = await compose(filmDoc(), "run_off");
    assert.deepEqual(ofClass(g, SAVE_CLASS), [], "no Motion Context save node composes without the gate");
    const saveLatentAny = Object.values(g).filter((n) => /SaveLatent$/.test(n.class_type));
    assert.deepEqual(saveLatentAny, [], "no SaveLatent class of any pack composes by default");
    const prefixes = Object.values(g)
      .map((n) => n.inputs["filename_prefix"])
      .filter((v): v is string => typeof v === "string");
    assert.ok(!prefixes.some((p) => p.includes("/chain/")),
      `no /chain/ prefix mints on the default film — saw ${JSON.stringify(prefixes)}`);
  });

  it("ONE CLIP PER WINDOW: the gate composes exactly the window count, keyed 1..N (the clip_index set, never a count literal)", async () => {
    const g = await compose(filmDoc({ persist_latent: true }), "run_on");
    const windows = Object.values(g)
      .filter((n) => n.class_type === "SaveVideo")
      .map((n) => String(n.inputs["filename_prefix"]))
      .filter((p) => /\/h3_t4_w\d+$/.test(p));
    const clips = [...clipsOf(g).keys()].sort((a, b) => a - b);
    assert.equal(clips.length, windows.length,
      `one chain clip per window — ${clips.length} clips for ${windows.length} windows`);
    assert.deepEqual(clips, windows.map((_, i) => i + 1), "clip_index is the 1-based window k");
  });

  it("THE PREFIX: every clip saves under <runId>/chain/clip — the same run scope the window's SaveVideo rides", async () => {
    const g = await compose(filmDoc({ persist_latent: true }), "run_scope");
    const clips = clipsOf(g);
    // THE NON-VACUITY GUARD (found by this wall's own red-proof): the
    // loop below judged nothing when the gate composed no clip, so the
    // arm passed while the cure was toggled out. State the count first.
    assert.equal(clips.size, 2, "both windows wrote a clip (an empty map would make the loop vacuous)");
    for (const [k, clip] of clips) {
      assert.equal(clip.inputs["filename_prefix"], "run_scope/chain/clip", `clip ${k}'s prefix`);
    }
    const windowPrefixes = Object.values(g)
      .filter((n) => n.class_type === "SaveVideo")
      .map((n) => String(n.inputs["filename_prefix"]));
    assert.ok(windowPrefixes.includes("run_scope/h3_t4_w1"),
      "the window clips share the run scope the chain folder lives under");
  });

  it("pin_frames IS THE SEAM'S OWN overlap_frames (traced through the sampler), 0 on the opener (no continuation = nothing carried)", async () => {
    const g = await compose(filmDoc({ persist_latent: true }), "run_pin");
    const clips = clipsOf(g);
    const opener = clips.get(1);
    const carried = clips.get(2);
    assert.ok(opener && carried, "both windows wrote a clip");
    assert.equal(continuationOf(g, opener), undefined, "the opener mounts no continuation");
    // THE SOCKET LAW (nodes.py v0.8.0: forceInput, "inputs only, never
    // widgets"): pin_frames rides a PRIMITIVE NODE's output, never a
    // literal — the same wire the upstream example graphs ride.
    const primInt = (v: unknown): number => {
      assert.ok(isRef(v), `pin_frames is a link, not a literal — saw ${JSON.stringify(v)}`);
      const n = g[v[0]];
      assert.ok(n, "the pin_frames link resolves");
      assert.equal(n.class_type, "PrimitiveInt", "pin_frames wires a PrimitiveInt");
      return n.inputs["value"] as number;
    };
    assert.equal(primInt(opener.inputs["pin_frames"]), 0, "the opener carries nothing: pin_frames 0");
    const cont = continuationOf(g, carried);
    assert.ok(cont, "window 2's clip traces to ITS continuation node through the sampler");
    const overlap = cont.inputs["overlap_frames"];
    assert.equal(typeof overlap, "number", "the continuation states a numeric overlap_frames");
    assert.ok((overlap as number) > 0, "a carried window states a positive overlap");
    assert.equal(primInt(carried.inputs["pin_frames"]), overlap,
      "pin_frames equals the seam's overlap_frames — the frames Chain Upscale holds from clip k-1");
  });

  it("THE LATENT THE FILM SHOWS: every clip's latent IS a window decode's samples (the saved chain decodes to the delivered picture)", async () => {
    const g = await compose(filmDoc({ persist_latent: true }), "run_lat");
    const decoded = new Set(
      ofClass(g, "VAEDecode").map((n) => JSON.stringify(n.inputs["samples"])),
    );
    const saved = [...clipsOf(g).values()].map((c) => JSON.stringify(c.inputs["latent"]));
    assert.equal(decoded.size, saved.length, "one decode samples-ref per clip");
    for (const s of saved) {
      assert.ok(decoded.has(s), `the clip's latent ${s} is a VAEDecode samples input`);
    }
    for (const n of ofClass(g, "VAEDecodeAudio")) {
      assert.ok(saved.includes(JSON.stringify(n.inputs["samples"])),
        "the audio decode reads the same joint latent (the clip carries its audio stream)");
    }
  });

  it("THE TEXT: each clip records the text its window was CONDITIONED on (the conditioning node's own prompt input — the stamp rides with it)", async () => {
    const g = await compose(filmDoc({ persist_latent: true }), "run_text");
    const clips = clipsOf(g);
    // The conditioning nodes' prompt inputs are the graph's own text
    // truth (the film loop stamps the soundscape block AFTER the call's
    // text; the clip records the stamped text the model saw).
    const conditioned = new Set(
      Object.values(g)
        .filter((n) => n.class_type !== SAVE_CLASS && n.class_type !== "PrimitiveString" && typeof n.inputs["prompt"] === "string")
        .map((n) => n.inputs["prompt"] as string),
    );
    // prompt is forceInput too — a PrimitiveString's output, never a literal
    const primStr = (v: unknown): string => {
      assert.ok(isRef(v), `prompt is a link, not a literal — saw ${JSON.stringify(v)}`);
      const n = g[v[0]];
      assert.ok(n, "the prompt link resolves");
      assert.equal(n.class_type, "PrimitiveString", "prompt wires a PrimitiveString");
      return n.inputs["value"] as string;
    };
    const saved = [...clips.values()].map((c) => primStr(c.inputs["prompt"]));
    assert.equal(saved.length, 2, "both windows wrote a clip");
    for (const s of saved) {
      assert.ok(conditioned.has(s),
        `the clip's prompt is a conditioning node's prompt input — saw ${JSON.stringify(s)}`);
    }
    assert.ok(saved[0]!.startsWith(LAWFUL_TEXT),
      "clip 1's text carries window 1's call text (the stamp follows)");
    assert.ok(saved[1]!.startsWith(LAWFUL_TEXT_CARRIED),
      "clip 2's text carries window 2's call text (the stamp follows)");
    assert.notEqual(saved[0], saved[1], "the clips never share one text (each window its own)");
  });

  it("INDEPENDENT OF THE POST CHAIN: second pass on, the clips still equal the decodes' samples (the save rides latOut AFTER the post-chain rewrites)", async () => {
    const g = await compose(
      filmDoc({ persist_latent: true, second_pass_enabled: true, sharpen_enabled: true }),
      "run_post",
    );
    const decoded = new Set(ofClass(g, "VAEDecode").map((n) => JSON.stringify(n.inputs["samples"])));
    const saved = [...clipsOf(g).values()].map((c) => JSON.stringify(c.inputs["latent"]));
    assert.equal(saved.length, 2, "both windows still write a clip with the post chain on");
    for (const s of saved) assert.ok(decoded.has(s), `post-chain clip latent ${s} is a decode samples input`);
  });

  it("THE CUT REFUSAL (the audit's U4): a cut seam refuses the gate at compose — a chain cannot hold a join that carries nothing", async () => {
    const cut = filmDoc({
      persist_latent: true,
      calls: [CALLS[0], { text: LAWFUL_TEXT_CARRIED, start_frame: 56, end_frame: 112, transition: "cut" }],
    });
    // The pack's reader refuses the WHOLE chain when a clip from 2 on
    // records pin 0 ("clip N records no pin: it was made without
    // context"; upscale_plan.py chain_pin) — so a cut under the gate
    // mints a folder the upscale door rejects. Refuse at compose.
    await assert.rejects(
      () => compose(cut, "run_cut"),
      (e: Error) => {
        assert.match(e.message, /window 2: persist_latent is on but its seam is a cut/);
        assert.match(e.message, /split at the cut/i);
        return true;
      },
    );
    // THE NON-VACUITY GUARD: the SAME cut film composes without the
    // gate — the refusal is the gate's law, not a broken cut film.
    const ungated = await compose({ ...cut, persist_latent: false }, "run_cut_off");
    assert.equal(ofClass(ungated, SAVE_CLASS).length, 0, "the ungated cut film composes and writes no chain clip");
    const windowSaves = ofClass(ungated, "SaveVideo")
      .filter((n) => /\/h3_t4_w\d+$/.test(String(n.inputs["filename_prefix"])));
    assert.equal(windowSaves.length, 2, "both windows still save their own clip");
  });

  it("THE WALK: persist_latent is a declared boolean riding GENERAL (no group extra), default false", () => {
    const walked = paramSchema(filmDoc({ persist_latent: true })) as Record<string, unknown>;
    assert.equal(walked["persist_latent"], true, "the walk admits the gate verbatim");
    const untouched = paramSchema(filmDoc()) as Record<string, unknown>;
    assert.equal(untouched["persist_latent"], false, "an absent gate walks to the declared default false");
    assert.throws(
      () => { paramSchema(filmDoc({ persist_latent: "yes" })); },
      "a non-boolean gate refuses at the schema door",
    );
    // toJSON() is schemastery's serialization — the envelope the estate
    // serves and card-base's form.tsx reads for the tab rail (a row's
    // group extra IS its tab; undefined = General). The output-name
    // wall's own tab census pins the rail at four named groups.
    const json = paramSchema.toJSON() as unknown as {
      uid: number;
      refs: Record<string, { meta?: { extra?: Record<string, unknown> }, dict?: Record<string, number> }>;
    };
    const root = json.refs[String(json.uid)];
    assert.ok(root?.dict, "the root object serializes its field map");
    const ref = String(root.dict?.["persist_latent"]);
    assert.notEqual(ref, "undefined", "the row rides the served face");
    const extra = json.refs[ref]?.meta?.extra;
    assert.equal(extra?.["group"], undefined, "no group extra — General, never a fifth tab");
    assert.equal(extra?.["wtype"], "boolean", "served as a boolean");
  });
});
