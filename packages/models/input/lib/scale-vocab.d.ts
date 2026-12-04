/** The closed upscale-method set (the dropdown law, 2026-10-24):
 *  ComfyUI core ImageScale's own combo values, grounded in the live
 *  engine's object_info (not memory). The input-prep card's
 *  scale_method vocabulary serves THIS export — one truth, two
 *  consumers, so a card-authored copy cannot drift from what the
 *  engine accepts. */
export declare const SCALE_METHODS: readonly ["nearest-exact", "bilinear", "area", "bicubic", "lanczos"];
/** The minimum sane dimension (the blank-image law, 2026-10-24): a
 *  crop or scale side below 8px upscales to a blank — the live
 *  receipt is run-c5eb3f2ec512 (scale 2x1 → a 2x1 beige strip the
 *  lane served as the run's image). 8 is the universal latent
 *  divisor: no downstream model in the estate can process a side
 *  below 8px, so nothing legitimate composes smaller. The
 *  input-prep card's gate serves THIS export — one truth. */
export declare const MIN_DIM = 8;
/** The standard ComfyUI upscale-model roster (operator directive,
 *  2026-11-08 — the studio card: "parameters to upscale / downscale
 *  optionally, letting you choose the model"): the model FILES a
 *  user installs into models/upscale_models, spelled as the engine
 *  lists them. UpscaleModelLoader.model_name is a file-name combo:
 *  the 2026-12-04 census (data/tmp/object_info_prod.json) lists
 *  "4x-UltraSharp.pth", and the engine refuses a bare stem with
 *  "Value not in list" (the recorded refusal comfyui-execute.spec.ts
 *  carries) — so every entry carries its extension, and a picked
 *  file the store lacks still refuses loud at the engine: that
 *  refusal is the honest face, never a silent drop. The law is
 *  walled by tests/scale-vocab-files.spec.ts. */
export declare const UPSCALE_MODELS: readonly ["RealESRGAN_x4plus.pth", "RealESRGAN_x2plus.pth", "RealESRGANGeneral_x4v3.pth", "4x-UltraSharp.pth", "ESRGAN_x4.pth"];
/** The scale_model dropdown: the roster led by the "" unstated
 *  sentinel. "" is a declared member because schemastery validates
 *  a schema default against its closed union — the unstated face
 *  must parse, not refuse. The card's vocabulary() and this
 *  action's enum options cite THIS export — one truth, two
 *  consumers (the SCALE_METHODS idiom). */
export declare const SCALE_MODEL_OPTIONS: readonly ["", "RealESRGAN_x4plus.pth", "RealESRGAN_x2plus.pth", "RealESRGANGeneral_x4v3.pth", "4x-UltraSharp.pth", "ESRGAN_x4.pth"];
//# sourceMappingURL=scale-vocab.d.ts.map
