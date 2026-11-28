import type { OutputHandle } from '@melite/comfyui-card-kit/graph';
import { GraphBuilder } from '@melite/comfyui-card-kit/graph';
import type { ComfyActionSpec } from '@melite/comfyui-card-kit';
import type { FilmMixClip, FilmMixManifest } from './filmMix.js';
/** The absent-bag default's catalog id (F34's chip half, 2026-11-13;
 *  the silveroxides merge takes the seat 2026-11-01). */
export declare const H3_DEFAULT_LORA_ID = "h3_silver_dareties";
/** THE PROMOTED SILENT TAIL (timeline-agent brief M-T1, 2026-11-20)
 *  lives in timelineContract.ts (the law's home) — re-exported here
 *  for the compose's own reads; see the contract module for the
 *  law's statement. */
export { SILENT_TAIL_FRAMES, SILENT_TAIL_TEXT } from './timelineContract.js';
/** The absent-bag default as a RESOLVED ROW — the same catalog row the
 *  compose default builds, exposed so the card can serve it as the
 *  ghost chip: the face then shows the adapter the film will actually
 *  run instead of an empty bag. One owner: the catalog. */
export declare const h3DefaultLoraEntry: () => {
    id: string;
    strength: number;
    steps: number;
};
/** THE LORA PLANE'S ONE OWNER (the swap build, 2026-10-28 — operator:
 * "KEEP OUR CURRENT LORA SETUP FOR NOW"): the stack_data string every
 * compose on this family reads — the doc's `loras` mod bag resolved
 * by the service, else the absent-bag family default. The film
 * renderer and the swap renderer (swap.ts) BOTH come through here;
 * neither may hand-roll a stack or a fixed accelerator row.
 * @param p the walked doc params */
export declare function h3LoraStackOf(p: Record<string, unknown>): string;
/** THE MARRIED SHIFT'S ONE OWNER (same law as the lora plane): the
 * sigma-shift grid the doc's lora plane owns — a pinned shift is the
 * user's word, an unstated one marries the bag's highest-count row
 * (marriedBagKnob), else the doc's own row. Both renderers read this.
 * @param p the walked doc params */
export declare function h3ShiftVideoOf(p: Record<string, unknown>): number;
/** The family's lane files that are NOT engine-general members
 * (the complexity floor's stroke 1): the encoder and the two VAEs
 * are invariants of THIS package's lane — no variant varies them,
 * so they live beside the parser that reads them, never in a row
 * a family could drift. The unet alone rides the DECL row: quants
 * and hybrids vary it per route. sr_vae is the seedvr2-ema DECL's
 * own row (its lane_inputs.vae) duplicated HERE as the invariant
 * the super-resolution branch loads — the sr_model DiT rides the
 * param enum instead (joined to the engine combo), and this const
 * is the one home the VAE filename owns in this package (the
 * video drift audit, 2026-10-13: a bare literal at the node seat
 * was a second copy nobody owned). */
export declare const LANE_FILES: {
    readonly clip: "qwen3vl_32b_minimax_h3_int8_convrot.safetensors";
    readonly vae_video: "minimax_h3_video_vae_int8_convrot.safetensors";
    readonly vae_audio: "minimax_h3_audio_vae_fp32.safetensors";
    readonly sr_vae: "ema_vae_fp16.safetensors";
};
/** The film's audio sample rate — ONE home for the join's rate law
 * (F12, 2026-11-12: MeliteConcatVideos refuses members whose audio
 * rates differ, and the H3 sound VAE emits 32 kHz while demuxed film
 * rides 48 kHz — the first extend press died exactly there). Every
 * JOIN leg states this rate at its own door via filmJoinAudio; a
 * member's origin rate never leaks into the concat. */
export declare const FILM_AUDIO_RATE = 48000;
/** THE JOIN-RATE DOOR: one spelling for every audio leg that feeds a
 * join's CreateVideo — the leg passes MeliteAudioResample at
 * FILM_AUDIO_RATE (engine-core bandlimited sinc; equal-rate input
 * passes the SAME dict through, so a leg already at the film rate
 * pays nothing but the stated law).
 * @param g the run's graph builder
 * @param audio the leg's AUDIO output handle */
export declare function filmJoinAudio(g: GraphBuilder, audio: OutputHandle): OutputHandle;
/** The h3 facts door: the resolved lane_inputs parsed into the
 * loader names the renderers read (the unet from the row; the
 * three invariants from the package's own LANE_FILES).
 *
 * @param raw the resolved lane_inputs (family ⊕ variant) */
export interface H3Facts {
    readonly unet: string;
    readonly clip: string;
    readonly vae_video: string;
    readonly vae_audio: string;
}
export declare function parseH3Facts(raw: unknown): H3Facts;
/** The overlay re-check the film loop voices per stanza (the same
 *  carrier the card's compose gate walks — ONE schema, imported).
 *  Exported so the card's single-call lift judges through the same
 *  re-check (the h3-b duplicate is gone: one owner). */
export declare const assertOverlayGated: (doc: Record<string, unknown>, where: string) => void;
/** THE FILE-JOIN PRIMITIVE, half 1 — the boundary chain (the
 * multi-window unification, 2026-11-12 — the film tail's own §20
 * law, ONE spelling for every join-by-file seat). ONE MeliteUnload
 * boundary per save, token-chained in film order: the final token
 * transitively depends on EVERY save, so any downstream decode
 * provably waits for them all — and each member's passthrough
 * tensor dies at its own boundary (the memory law; the flush is
 * idempotent, weights stay resident).
 * @param g the run's graph builder
 * @param saves the members' SaveVideo passthroughs, film order
 * @returns the chain's final token — the ordering proof */
export declare function chainSaveBoundaries(g: GraphBuilder, saves: readonly OutputHandle[]): OutputHandle;
/** THE FILE-JOIN PRIMITIVE, half 2 — the concat + container (the
 * film tail's own law, ONE spelling for every join-by-file seat):
 * MeliteConcatVideos decodes the saved FILES back CPU-side strictly
 * after the boundary token; CreateVideo → SaveVideo delivers the
 * joined film.
 * @param g the run's graph builder
 * @param prefixes the members' SaveVideo prefixes, film order
 * @param after the boundary chain's final token (the ordering proof)
 * @param out the joined film's filename_prefix
 * @param opts.audio an audio override for the container mux (the
 *  film's mixed stem); absent = the concat's own decoded audio
 * @param opts.append an exact saved-file path wired as the LAST
 *  member after the prefix list (the multi-window extend's assembled
 *  extension — ChainAssemble's video_path output; DAG-proven by its
 *  own data dependency, no boundary needed)
 * @returns the joined film's SaveVideo passthrough */
export declare function concatSavedFilms(g: GraphBuilder, prefixes: readonly string[], after: OutputHandle, out: string, opts?: {
    audio?: OutputHandle;
    append?: OutputHandle;
}): OutputHandle;
/** THE FILM MIX NODE (Layer C, torch — the estate's own; the operator
 *  law: the mix is ComfyUI's, never ffmpeg's): ONE owner for every
 *  join that overlays rows over generated windows — the film tail
 *  and the extension's fresh window. The manifest rendered verbatim:
 *  every placement's source, film seat, duration, and class — doc
 *  order kept (the node's two loops read the same order the retired
 *  tail did). THE OVERLAY'S IN-POINT (the clipping lane): in_sec rides
 *  only when the clip starts past the source head — a 0 in-point omits
 *  the key, byte-identical to every manifest row composed before the
 *  lane existed (the wired-row arm freezes that shape). A spelled
 *  ('$name') src names a WIRED STAGE INPUT: the declared hop is a
 *  MeliteAudioResample at FILM_AUDIO_RATE into the pack's optional
 *  AUDIO seat wired_audio_k (rewriteSpells lands the producer's link
 *  there, never a Load* file slot — the F17 class); a path row keeps
 *  the staged-file handoff byte-identical (the estate boundary —
 *  lawful, S3 freezes it). Seat overflow refuses loud, naming the row
 *  and both cures — never a silent drop.
 *  @param g the run's graph builder
 *  @param manifest the film mix manifest (computeFilmMix)
 *  @param clips the parsed rows, manifest.placements' clip indices
 *  @param prefixes the mixed windows' SaveVideo prefixes, film order
 *  @param after the boundary chain's final token (the ordering proof)
 *  @param fps the DOC CLOCK the in-points convert at
 *  @returns the mix node (out(0) AUDIO — the film's stem) */
export declare function filmMixNode(g: GraphBuilder, manifest: FilmMixManifest, clips: readonly FilmMixClip[], prefixes: readonly string[], after: OutputHandle, fps: number): {
    out: (index?: number) => OutputHandle;
};
/** THE AUDIO SLICE SEAT (the soundtrack merged-form wire): a spelled
 *  src names a WIRED STAGE INPUT — it slices through
 *  MeliteAudioTensorSlice.audio_tensor, a typed AUDIO socket the
 *  merge rewrites (rewriteSpells lands the producer's link there),
 *  never MeliteAudioSlice.audio — a Combo FILE seat validated against
 *  the live input-dir listing, where a link would die at submit (the
 *  F17 class). A path stamp keeps the file node byte-identical (the
 *  estate boundary, the S7 arm freezes it). ONE owner for the film
 *  windows and the extension's pin.
 *  @param g the run's graph builder
 *  @param src the row's source (a staged path or a '$name' spell)
 *  @param startSeconds the source in-point
 *  @param durationSeconds the slice length
 *  @returns the slice's AUDIO output */
export declare function audioSliceSeat(g: GraphBuilder, src: string, startSeconds: number, durationSeconds: number): OutputHandle;
/** The seam's cross-window wires: the RAW decode + sampler handles
 *  of one rendered window (pre-trim, pre-sharpen — the true tail). */
export interface WindowHandles {
    latOut: OutputHandle;
    /** the drift-control anchor's currency — the SAME-RATE latent the
     *  next window's continuation consumes as previous_latent: pass 1's
     *  sampled latent (or the refine rider's in-band polish when it
     *  mounts without the upscale handoff — the chained-texture law);
     *  NEVER the latent-upscale handoff's 2× output (F44-execute: a 2×
     *  anchor against window k+1's base-rate continuation target is a
     *  shape-refused graph). latOut stays the DELIVERED half's latent. */
    seamLatent: OutputHandle;
    vdec: OutputHandle;
    vadec: OutputHandle;
    /** the DELIVERED clip — post-trim, post-sharpen: exactly the
     *  streams that window's own SaveVideo plays; the film concat's
     *  currency (the film must not differ from its windows). */
    filmImages: OutputHandle;
    filmAudio: OutputHandle;
    /** the window's SaveVideo VIDEO passthrough — the film tail's
     *  ordering wire: the MeliteUnload boundary consumes it, so the
     *  file loaders provably wait for the saves (and the passthrough
     *  tensor dies at the boundary — the §20 law). Assigned by BOTH
     *  family arms (every family path saves); the film tail refuses
     *  loud if a future arm forgets. */
    savePassthrough?: OutputHandle;
}
export declare const film: ComfyActionSpec<Record<string, unknown>, H3Facts>;
//# sourceMappingURL=actions.d.ts.map
