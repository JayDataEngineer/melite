// scale-vocab-files.spec.ts — THE SCALE-VOCAB FILE-NAME LAW
//
// THE BURN (2026-12-04): the input-prep card's scale_model roster
// spelled the standard upscale models as bare stems ("4x-UltraSharp",
// "RealESRGAN_x4plus") and passed the picked value straight into
// UpscaleModelLoader.model_name — a FILE-NAME combo. The engine lists
// "4x-UltraSharp.pth" and refuses a stem with "Value not in list";
// the suite even carried that recorded refusal (comfyui-execute.spec.ts)
// beside the vocabulary that produced it, and the models-store wall
// red the operator's 4x-UltraSharp.pth as a file no tracked text
// named — because the card that loads it never spelled its name.
//
// THE LAW: every offered scale_model is a model FILE name — it carries
// a model file extension — and wherever the on-disk census lists the
// engine's UpscaleModelLoader combo, an offered entry whose stem the
// engine serves is spelled exactly as the engine serves it.
//
// @contract models-scale-vocab-files
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { UPSCALE_MODELS, SCALE_MODEL_OPTIONS } from "../src/scale-vocab.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const CENSUS = join(ROOT, "data", "tmp", "object_info_prod.json");
const EXT = /\.(?:pth|pt|safetensors|ckpt)$/u;

describe("THE SCALE-VOCAB FILE-NAME LAW — the roster names files, as the engine lists them", () => {
  it("every offered scale_model carries a model file extension", () => {
    const bare = UPSCALE_MODELS.filter((m) => !EXT.test(m));
    expect(bare, "a bare stem can never satisfy UpscaleModelLoader's file-name combo").toEqual([]);
    expect(UPSCALE_MODELS.length, "the standard roster still stands").toBeGreaterThan(0);
  });

  it('the "" unstated sentinel is the only option that is not a file name', () => {
    expect(SCALE_MODEL_OPTIONS[0]).toBe("");
    expect(SCALE_MODEL_OPTIONS.slice(1), "the dropdown rides the roster, file names and all").toEqual([...UPSCALE_MODELS]);
  });

  it("against the on-disk census, an offered stem the engine serves is spelled exactly as served", () => {
    if (!existsSync(CENSUS)) {
      console.warn("SKIP-LOUD: no census on this clone (data/tmp/object_info_prod.json) — the live-combo arm cannot judge here");
      return;
    }
    type Combo = [string, { options?: string[] }];
    interface Node { input?: { required?: Record<string, Combo> } }
    interface Census { UpscaleModelLoader?: Node }
    const census = JSON.parse(readFileSync(CENSUS, "utf8")) as Census;
    const served = census.UpscaleModelLoader?.input?.required?.model_name?.[1]?.options ?? [];
    if (served.length === 0) {
      console.warn("SKIP-LOUD: the census lists an empty UpscaleModelLoader combo — nothing installed to spell");
      return;
    }
    const stem = (name: string): string => name.replace(EXT, "");
    const mismatches = served.filter(
      (s) => UPSCALE_MODELS.some((m) => stem(m) === stem(s)) && !(UPSCALE_MODELS as readonly string[]).includes(s),
    );
    expect(mismatches, "the engine serves these files; the roster must offer exactly these names").toEqual([]);
  });
});
