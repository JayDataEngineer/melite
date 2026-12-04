// comfyui-upload.ts — workflow finalization: splice + the submit-time upload walk (native 231-327).
// (split from comfyui.ts 2026-09-18: pure move, zero logic changes).
import { LEGACY_RUN_MEDIA_PREFIX, RUN_MEDIA_PREFIX, RUN_ID_RE } from '@melite/contracts/benchStage';
import { contentTypeForArtifact, segmentConfined, servableLeaf } from '@melite/contracts/mediaKinds';
import { randomBytes } from "node:crypto";
import { readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { basename, dirname, isAbsolute, join } from "node:path";
// The subpath (never the package index — the service's plain-ESM
// loader cannot link the index's extensionless sibling exports;
// rootsManifest.ts itself imports nothing).
import { rootsManifest, searchedVoice } from "@melite/contracts/rootsManifest";
import { resolveRepoRoot } from "./comfyui-config.js";
import { ComfyError } from "./comfyui-types.js";
/** §23 CROSS-ROOTS TREES for the chained-input arms: the run trees
 *  a '<run>/<rel>' tail may resolve under — the own output root
 *  first (the caller's runsRoot — own writes win), then every
 *  manifest state root's `output/` in manifest order. The state
 *  root OF the runsRoot is its parent (runsRoot is
 *  <stateRoot>/output); the dedup keeps the first occurrence so
 *  a manifest naming the own state root adds nothing. The extras
 *  arrive from the caller's config (J12: the MELITE_STATE_ROOTS
 *  env seam retired). Pure. */
export function candidateTrees(runsRoot, stateRoots = []) {
    const trees = [runsRoot, ...rootsManifest(dirname(runsRoot), stateRoots).map((r) => join(r, "output"))];
    return [...new Set(trees)];
}
// ── workflow finalization (native 231-327) ──
/** The artifact-primitive upload table — image/video/audio/qvoice/mesh
 *  ride the submit-time walk; latent (.safetensors/.pt/.pth) NEVER
 *  uploads. */
export const UPLOAD_EXTS = [
    ".aac",
    ".aiff",
    ".avif",
    ".avi",
    ".bmp",
    ".fbx",
    ".flac",
    ".gltf",
    ".glb",
    ".gif",
    ".jpeg",
    ".jpg",
    ".m4a",
    ".mkv",
    ".mov",
    ".mp3",
    ".mp4",
    ".obj",
    ".ogg",
    ".png",
    // the voice bank's own container (the preview_voice lane's .qvoice
    // artifacts): this table's header claimed qvoice rode the walk and
    // the extension was missing, so a voice saved from a run was never
    // staged and the pack opened a path that was not on disk
    // (the TTS chain audit, 2026-10-15).
    ".qvoice",
    ".tiff",
    ".usd",
    ".usdz",
    ".wav",
    ".webm",
    ".webp",
];
/** The data-URL mime table (the DATA-URL ARM's allowlist — the
 * stageable mimes, each onto its UPLOAD_EXTS member; a mime outside
 * this table is not a stageable artifact. Audio mimes joined
 * 2026-09-21: the h3-timeline Music row stores its uploads as
 * data:audio/* URLs in the doc, and the clips-stitch walk stages
 * them exactly like the retired image conditioning maps — decode
 * verbatim to tmp, upload, rewrite the graph input to the staged
 * name). */
export const DATA_URL_IMAGE_EXT = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/bmp": ".bmp",
    "image/avif": ".avif",
    "image/tiff": ".tiff",
    "model/gltf-binary": ".glb",
    "model/gltf+json": ".gltf",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/wave": ".wav",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/mp4": ".m4a",
    "audio/x-m4a": ".m4a",
    "audio/aac": ".aac",
    "audio/flac": ".flac",
    "audio/x-flac": ".flac",
    "audio/ogg": ".ogg",
    "audio/webm": ".webm",
    "audio/aiff": ".aiff",
    "audio/x-aiff": ".aiff",
    // THE VIDEO FAMILY (the any-media law, operator 2026-11-06): the
    // mod seat takes any media kind and the system handles the
    // conversion — a dropped video ref/refmod commits as a data: chip
    // and this walk stages it like every other media family (it
    // previously rode verbatim into the graph and died mid-render).
    "video/mp4": ".mp4",
    "video/webm": ".webm",
    "video/quicktime": ".mov",
    "video/x-matroska": ".mkv",
    "video/x-msvideo": ".avi",
    "video/ogg": ".ogv",
};
/** params['workflow'] + params['inject'] -> the final graph.
 *  The refusal strings are the contract; a wall pins them
 *  verbatim (this function is the graph-splice SSOT). */
export function spliceWorkflow(nodeParams) {
    const wf = nodeParams["workflow"];
    if (typeof wf !== "object" || wf === null || Array.isArray(wf)) {
        throw new ComfyError("node carries no inline workflow — compose must emit the " +
            "graph (workflow_file retired 2026-09-07; no silent empty " +
            "render)");
    }
    const inject = nodeParams["inject"] ?? {};
    if (typeof inject !== "object" || inject === null || Array.isArray(inject)) {
        throw new ComfyError("inject must be an object");
    }
    const graph = wf;
    for (const [slot, value] of Object.entries(inject)) {
        const dot = slot.lastIndexOf(".");
        const nodeId = dot < 0 ? "" : slot.slice(0, dot);
        const key = dot < 0 ? "" : slot.slice(dot + 1);
        const target = dot < 0 ? undefined : graph[nodeId];
        const inputs = typeof target === "object" && target !== null && !Array.isArray(target)
            ? target["inputs"]
            : undefined;
        if (dot < 0 ||
            typeof target !== "object" ||
            target === null ||
            Array.isArray(target) ||
            typeof inputs !== "object" ||
            inputs === null ||
            Array.isArray(inputs) ||
            !Object.prototype.hasOwnProperty.call(inputs, key)) {
            throw new ComfyError("inject " +
                JSON.stringify(slot) +
                " targets nothing in the workflow " +
                "(node " +
                JSON.stringify(nodeId) +
                " has no input " +
                JSON.stringify(key) +
                ")");
        }
        inputs[key] = value;
    }
    return graph;
}
/** POST /upload/image multipart over the SDK client's fetchApi
 *  (the platform FormData owns the boundary — the hand-rolled
 *  multipart framing is deleted). */
export async function uploadFile(client, path) {
    const data = readFileSync(path);
    // the content-type answer is the LEAF's one spelling
    // (contentTypeForArtifact — the shared MIME table this package's
    // own data-URL map mirrors; the former endsWith chain answered
    // ogg/m4a/aac/bmp as octet-stream while the map beside it named
    // their real types). Unknown extensions stay octet-stream (the
    // table's documented law).
    const ctype = contentTypeForArtifact(path);
    // THE CONTENT-ADDRESS LAW (2026-09-22 — the stale-take bug): the
    // staged name carries a hash of the BYTES, not the bare basename.
    // ComfyUI's upload endpoint skips the write when the name already
    // exists and echoes the name back — so two different takes sharing
    // a basename (two runs' SaveAudio.0_tts_00001.flac) silently served
    // whichever bytes landed first, and every later graph spoke the
    // wrong take (measured: same size, same duration, different render,
    // waveform correlation +0.059). With the hash in the name, name
    // implies content: same bytes stage idempotently, a different take
    // gets its own file, and no re-run can ever hear a stale voice.
    const h = createHash("sha1").update(data).digest("hex").slice(0, 12);
    const base = basename(path);
    const dot = base.lastIndexOf(".");
    const staged = dot > 0 ? base.slice(0, dot) + "_" + h + base.slice(dot) : base + "_" + h;
    const fd = new FormData();
    fd.append("image", new Blob([new Uint8Array(data)], { type: ctype }), staged);
    const resp = await client.fetchApi("/upload/image", {
        method: "POST",
        body: fd,
        signal: AbortSignal.timeout(180000),
    });
    const out = await resp.json();
    if (typeof out["name"] !== "string" || out["name"] === "") {
        throw new ComfyError("upload failed (" + path + "): " + JSON.stringify(out).slice(0, 200));
    }
    return { name: out["name"] };
}
// One accepted cross-tier twin (DRY sweep C5, 2026-10-18): the
// engine plane cannot import estate-queue's skillFs (tier direction
// engines <- estate holds; an engine package deps no harness row).
// Three bytes of truth, one direction: the estate's shared copy
// serves the estate; this one serves the engine's upload walk.
export function isFile(path) {
    try {
        return statSync(path).isFile();
        // a missing or unreadable path is not a file — false keeps the staging probes honest
    }
    catch {
        return false;
    }
}
/** The estate's asset-URL prefixes — the two surfaces that serve
 *  run artifacts. /melite-media/runs is the browser media route;
 *  /v1/assets/runs is the compose door's artifact currency (the
 *  dangling-ref gate accepts exactly these two forms). */
// BOTH PREFIXES ARE THE CONTRACT'S (benchStage.ts — with a trailing
// slash for these readers' slicing); the spelling itself lives in one
// place now.
export const MEDIA_ROUTE_PREFIX = RUN_MEDIA_PREFIX + "/";
export const ASSET_ROUTE_PREFIX = LEGACY_RUN_MEDIA_PREFIX + "/";
/** The gallery's read route (packages/web/infer-gallery/src/index.ts
 *  registers this exact path — retyped with its owner named, like
 *  the guard's twin: no contract owns the gallery's spelling). */
export const GALLERY_ARTIFACT_ROUTE = "/infer-gallery/artifact";
/** THE ROUTE BOUNDARY (round-23 gallery audit F6): the gallery's
 *  read route is the EXACT path /infer-gallery/artifact — a longer
 *  spelling (/infer-gallery/artifact-evil, .../artifact/?path=…)
 *  is a route the server 404s, never the artifact face. Twins the
 *  guard's galleryTail boundary in runsSourceEcho: "?" or
 *  end-of-string continues the face; anything else is not a gallery
 *  pointer. Case-insensitive like every estate prefix. */
export function isGalleryArtifactRoute(t) {
    const lower = t.toLowerCase();
    if (!lower.startsWith(GALLERY_ARTIFACT_ROUTE))
        return false;
    const next = lower[GALLERY_ARTIFACT_ROUTE.length];
    return next === undefined || next === "?";
}
/** THE STAGEABLE-LEAF GATE (round-23 gallery audit F1): the walk
 *  stages image, video, audio and mesh artifacts (UPLOAD_EXTS) — a
 *  chained pointer at any other leaf (.svg, .m4v, extensionless)
 *  is a type error, and riding it into the graph verbatim is the
 *  mid-render death the estate arms exist to kill. Loud, naming
 *  the leaf. Runs BEFORE the disk walk (a type error outranks a
 *  miss) and AFTER the shape/traversal laws (an attack outranks a
 *  type error). */
function requireStageableLeaf(face, p, leaf) {
    if (!UPLOAD_EXTS.some((e) => leaf.toLowerCase().endsWith(e))) {
        throw new ComfyError(face + " is not a stageable artifact (" + p + ") — the submit-time walk stages image, video, audio and mesh artifacts; leaf " +
            JSON.stringify(leaf) + " is served, not staged — re-link a stageable file");
    }
}
/** THE SERVABLE-LEAF FENCE (round-23 gallery audit F7): run STATE
 *  files stage nowhere — _poster.jpg excepted. Twins the guard's
 *  servable-media fence (runsSourceEcho) at the engine door, so a
 *  caller that reaches the walk without the guard inherits it. */
function requireServableLeaf(face, p, leaf) {
    if (leaf.startsWith("_") && !servableLeaf(leaf)) {
        throw new ComfyError(face + " is a run-state file, not servable media (" + p + ") — re-link a served artifact");
    }
}
/** Host-path input seats (F14, 2026-11-12): node inputs that read
 *  REAL FILESYSTEM paths server-side (the engine host's own tree,
 *  never the input dir). Staging such a seat rewrites the value to
 *  an input-dir leaf the node cannot resolve — the reshoot burn:
 *  melite_view's contact-sheet graph carried
 *  `video: <run-tree abs path>`, the walk staged the film
 *  content-addressed (`SaveVideo.0_h3_t4_w1_00001__<sha1-12>.mp4`,
 *  found verbatim in the engine input dir), and MeliteFrameSheet —
 *  whose resolver reads absolute paths as-is, everything else
 *  output-dir-relative — answered `no media file at
 *  '<engine-output>/<staged leaf>'` while the film sat in the run's
 *  own tree. VHS_LoadVideoPath keeps its 2026-10-27 seat here (the
 *  openjutsu burn: the Path twin reads real paths server-side);
 *  VHS_LoadVideo is DELIBERATELY absent — its `video` validates
 *  against the input dir and wants the staged name. */
const HOST_PATH_INPUTS = {
    VHS_LoadVideoPath: new Set(["video"]),
    MeliteFrameSheet: new Set(["video"]),
    MeliteWaveform: new Set(["audio"]),
};
/** Walk the FINAL graph; stage every existing local-media path,
 *  with the host-path seat exemptions above (VHS_LoadVideoPath's
 *  `video` among them). VHS_LoadVideo's
 *  `video` RIDES the walk (2026-10-27, the openjutsu lane burn: the
 *  node validates its file against the engine's INPUT DIR, so a raw
 *  workspace path rode the exemption into "Custom validation
 *  failed" while sources=2 sat staged-but-unwired — run
 *  run-d571ef7ced8e; the Path twin reads real filesystem paths
 *  server-side and keeps the exemption).
 *
 *  opts.runsRoot (the runs OUTPUT tree root — callers hold the run
 *  dir; its dirname is the root) arms the ESTATE-ASSET arm: URLs the
 *  estate's own surfaces serve (/melite-media/runs/<run>/<rel>,
 *  /v1/assets/runs/<run>/<rel>) and runs-relative <run>/<rel> names
 *  resolve ON DISK under the root and upload like local files. This
 *  is the chained-stage seam: a downstream card wired to an upstream
 *  run's output carries that URL in its params, and ComfyUI consumes
 *  only staged input-dir names. A prefixed URL that does not resolve
 *  under the root refuses LOUD (never a dangling URL in the graph);
 *  a runs-relative name that misses simply falls to the cwd arm.
 *
 *  ONE MEDIA-SEAT LAW (F17, 2026-10-29): a stageable-tail string
 *  that resolves in NO arm may ride verbatim ONLY when the engine's
 *  input dir already serves that name (probed once per name through
 *  GET /view) — anything else refuses LOUD at compose. The pre-F17
 *  verbatim ride was the silent enum-400 death: Combo seats
 *  validate against the live input-dir listing, so a dead name
 *  queued fine and dropped every output after. Non-stageable tails
 *  (text, numeric params) still ride untouched — the ext gate is
 *  their own verbatim door. */
export async function uploadReferenced(client, wf, opts) {
    const seen = {};
    // F17 probe memo: one /view round-trip per distinct dead-tail
    // name per walk (seats repeat names; the input dir does not
    // change mid-walk).
    const probedInput = {};
    const stageOne = async (v) => {
        if (Array.isArray(v)) {
            const out = [];
            for (const x of v)
                out.push(await stageOne(x));
            return out;
        }
        // OBJECT DESCENT (2026-09-10 — the walk never descended): node
        // payloads nest under `inputs` ({image: <path>}), but objects
        // returned verbatim — NEITHER local files NOR linked URLs inside
        // inputs ever staged. Recurse (the VHS `video` exemption rides
        // the outer branch, which matches first and stays untouched).
        if (typeof v === "object" && v !== null) {
            const next = {};
            for (const [k, x] of Object.entries(v))
                next[k] = await stageOne(x);
            return next;
        }
        if (typeof v !== "string")
            return v;
        const p = v.trim();
        const lower = p.toLowerCase();
        // DATA-URL ARM (the run-record restoration): a retired
        // conditioning map arrives as a data: URL (image_b64 verbatim —
        // the old leaf wrote data URLs into the bag). Decode it EXACTLY
        // (no re-encode, no resize) to a tmp file and upload like a
        // local file. A non-image mime or an empty payload rides through
        // untouched — the engine refuses it loud downstream, never a
        // silent empty map.
        if (lower.startsWith("data:")) {
            // the parse is case-insensitive on the scheme/mime (the
            // payload stays verbatim — base64 is case-SENSITIVE).
            const m = /^data:([^;,]+);base64,(.*)$/is.exec(p);
            const ext = m !== null ? DATA_URL_IMAGE_EXT[m[1].toLowerCase()] : undefined;
            if (m !== null && ext !== undefined && m[2] !== "") {
                if (!(p in seen)) {
                    const tmp = join(tmpdir(), "melite-data-" + randomBytes(8).toString("hex") + ext);
                    writeFileSync(tmp, Buffer.from(m[2], "base64"));
                    try {
                        seen[p] = (await uploadFile(client, tmp)).name;
                    }
                    finally {
                        // the bytes rode the wire — the tmp file never lingers.
                        rmSync(tmp, { force: true });
                    }
                }
                return seen[p];
            }
            return v;
        }
        // ESTATE-ASSET ARM (2026-09-12 — the chain's disk half): a
        // downstream stage wired to an upstream run's output arrives as
        // one of the estate's own URLs (the tab rewrites artifact names
        // onto the media route; the compose door speaks /v1/assets).
        // Resolved on disk under opts.runsRoot — no HTTP hop to self —
        // and uploaded exactly like a local file. Loud on dangling
        // (the http arm's law: re-run the producer card). RIDES BEFORE
        // THE EXT GATE (round-23 gallery audit F1): the gate's table is
        // the STAGEABLE set, and a servable-but-unstageable tail (.svg,
        // .m4v, extensionless) must refuse LOUD at the arm — riding it
        // verbatim into the graph is the mid-render death this arm
        // exists to kill. THE TAIL DECODES PER SEGMENT (round-23 gallery
        // audit F3): the media route mints per-segment escapes
        // (`out 1.png` rides `out%201`), and the arm's own no-decode
        // staged nothing with a space in its name — the guard stamped
        // what the engine not-found. Confinement judges the DECODED
        // segments (round-23 gallery audit F4 — the `..` substring ban
        // refused the engine's legal `still..frame.png`; traversal is a
        // property of segments, not substrings — the guard's one-segment
        // law). No RUN_ID head requirement (the F9 residual): the
        // start door's guard stamps mint-grammar refs only, so the
        // arm's permissive head is unreachable in guard-first order —
        // flagged here, not enshrined.
        // §23 CROSS-ROOTS (2026-09-23, the operator's law: "the agent
        // maker and the user share EVERYTHING"): the run the chained
        // input points at may live in ANOTHER state root — the maker
        // lane's runs resolve on the user's lane and back. The
        // candidates are the manifest's trees (own output root first —
        // own writes win, the same order every run door searches),
        // each state root's `output/` carrying the run tree. A miss
        // names EVERY searched tree (the NAME-THE-ROOT law) — a
        // two-roots box stays debuggable, never a bare unknown.
        const routePrefix = lower.startsWith(MEDIA_ROUTE_PREFIX) ? MEDIA_ROUTE_PREFIX :
            lower.startsWith(ASSET_ROUTE_PREFIX) ? ASSET_ROUTE_PREFIX : "";
        if (routePrefix !== "") {
            if (opts?.runsRoot === undefined) {
                throw new ComfyError("estate asset url without a runs root (" + p + ") — the caller passed no runsRoot; the chained input cannot stage");
            }
            const rawRel = p.slice(routePrefix.length);
            const rel = [];
            for (const seg of rawRel === "" ? [] : rawRel.split("/")) {
                let decoded;
                try {
                    decoded = decodeURIComponent(seg);
                }
                catch {
                    throw new ComfyError("estate asset url refuses its tail (" + p + ") — bad percent-escape; re-link the source from the estate");
                }
                if (!segmentConfined(decoded)) {
                    throw new ComfyError("estate asset url refuses traversal: " + p);
                }
                rel.push(decoded);
            }
            const tail = rel.join("/");
            if (tail !== "") {
                // THE QUERY LAW (round-24 engine-walk audit): estate urls
                // carry no query or fragment — a `?`/`#` starts one in url
                // semantics, so `x.png?dl=1` is not the leaf `x.png` and the
                // stageable gate below would mis-read it as extensionless.
                // Refuse LOUD under the tail law (never strip-and-stage:
                // the guard stamps the RAW tail and dangles the same
                // string, so stripping here would stage what every other
                // door refuses). Judged AFTER the traversal loop above (an
                // attack outranks a shape error) and BEFORE the leaf gates
                // (a shape error outranks a type error).
                if (rawRel.includes("?") || rawRel.includes("#")) {
                    throw new ComfyError("estate asset url refuses its tail (" + p + ") — estate urls carry no query or fragment; re-link the source from the estate");
                }
                requireServableLeaf("estate asset url", p, rel[rel.length - 1]);
                requireStageableLeaf("estate asset url", p, rel[rel.length - 1]);
            }
            const trees = candidateTrees(opts.runsRoot, opts.stateRoots);
            let cand = null;
            for (const tree of trees) {
                const c = join(tree, tail);
                if (isFile(c)) {
                    cand = c;
                    break;
                }
            }
            if (cand === null) {
                throw new ComfyError("estate asset url not found (" + p + ") — the upstream output is unreachable; re-run the producer card " + searchedVoice(trees));
            }
            if (!(cand in seen))
                seen[cand] = (await uploadFile(client, cand)).name;
            return seen[cand];
        }
        // GALLERY-ARTIFACT ARM (2026-10-11 — the operator's live break:
        // the gallery serves every artifact as
        // `/infer-gallery/artifact?path=<url-encoded run>/<file>`, and
        // chaining one as the next run's source rode into the graph
        // verbatim — the engine died loading a URL as a file. Read the
        // tail back with the SAME parser the gallery route serves with
        // (`searchParams.get("path")` — one decode, twinning the guard's
        // gallery face in runsSourceEcho), judge it with the gallery's
        // own shape law (run-id head + confined segments — the segment
        // law, never the substring ban), and stage from the cross-roots
        // trees exactly like the estate arm. RIDES BEFORE THE EXT GATE
        // (round-23 gallery audit F1 — same law as the estate arm: a
        // gallery-shaped string NEVER falls through to the absolute arm
        // below — it is unambiguously a pointer, and riding it into the
        // graph is the silent failure this arm exists to kill). The
        // route boundary (round-23 gallery audit F6):
        // .../artifact-evil is not the artifact route.
        if (isGalleryArtifactRoute(lower)) {
            if (opts?.runsRoot === undefined) {
                throw new ComfyError("gallery artifact url without a runs root (" + p + ") — the caller passed no runsRoot; the chained input cannot stage");
            }
            let tail = "";
            try {
                tail = new URL(p, "http://upload.invalid").searchParams.get("path") ?? "";
                // a string that fails URL parsing carries no ?path param — the empty tail fails the shape law below and refuses loud
            }
            catch {
                tail = "";
            }
            const segs = tail.split("/");
            if (segs.length < 2 || !RUN_ID_RE.test(segs[0]) || segs.slice(1).some((s) => s === "" || !segmentConfined(s))) {
                throw new ComfyError("gallery artifact url refuses its tail (" + p + ") — want ?path=<run-id>/<file>; re-link the source from the gallery");
            }
            const leaf = segs[segs.length - 1];
            requireServableLeaf("gallery artifact url", p, leaf);
            requireStageableLeaf("gallery artifact url", p, leaf);
            const trees = candidateTrees(opts.runsRoot, opts.stateRoots);
            let picked = null;
            for (const tree of trees) {
                const c = join(tree, tail);
                if (isFile(c)) {
                    picked = c;
                    break;
                }
            }
            if (picked === null) {
                throw new ComfyError("gallery artifact url not found (" + p + ") — the upstream output is unreachable; re-run the producer card " + searchedVoice(trees));
            }
            if (!(picked in seen))
                seen[picked] = (await uploadFile(client, picked)).name;
            return seen[picked];
        }
        if (!UPLOAD_EXTS.some((e) => lower.endsWith(e)))
            return v;
        // LINKED-INPUT ARM (2026-09-10 — the chaining fix): a stage wired
        // to an upstream card's output arrives as that output's asset URL
        // (/v1/assets/runs/… — the editor injects it at compile). The old
        // walk only staged local files, so the URL rode into LoadImage
        // verbatim and the run died on the engine. Fetch it (the asset
        // door is open GET), stage to tmp under a stable name, and upload
        // exactly like a local file. A fetch/upload failure refuses LOUD
        // — never a dangling URL in the graph.
        if (lower.startsWith("http://") || lower.startsWith("https://")) {
            if (!(p in seen)) {
                // the ext gate above proved a table hit — the find reads
                // direct (the ?? '.bin' toll is an uncoverable arm, never a
                // runtime path; 2026-09-12).
                const ext = UPLOAD_EXTS.find((e) => lower.endsWith(e));
                let body;
                try {
                    const resp = await fetch(p, { signal: AbortSignal.timeout(120000) });
                    if (!resp.ok) {
                        throw new ComfyError("linked input fetch failed (" + p + " " + resp.status + ") — the upstream output is unreachable; re-run the producer card");
                    }
                    body = Buffer.from(await resp.arrayBuffer());
                }
                catch (e) {
                    if (e instanceof ComfyError)
                        throw e;
                    throw new ComfyError("linked input fetch failed (" + p + ") — the upstream output is unreachable; re-run the producer card");
                }
                const tmp = join(tmpdir(), "melite-link-" + randomBytes(8).toString("hex") + ext);
                // the sibling data-URL arm's finally law (audit M-E2): a
                // leaked tmp is unbounded /tmp growth, one per chained run
                try {
                    writeFileSync(tmp, body);
                    seen[p] = (await uploadFile(client, tmp)).name;
                }
                finally {
                    rmSync(tmp, { force: true });
                }
            }
            return seen[p];
        }
        // RUNS-RELATIVE ARM: '<run>/<rel>' (the estate's third accepted
        // artifact form) resolves under the root when the file exists;
        // a miss falls to the cwd arm below (estate-relative input paths
        // like data/input/x.png ride there — unchanged law). The same
        // cross-roots trees serve (the maker's '<run>/<rel>' chained
        // input stages from its own tree on the user's lane).
        if (opts?.runsRoot !== undefined && !isAbsolute(p) && p.includes("/") && p.split("/").every((seg) => segmentConfined(seg))) {
            let hit = null;
            for (const tree of candidateTrees(opts.runsRoot, opts.stateRoots)) {
                const c = join(tree, p);
                if (isFile(c)) {
                    hit = c;
                    break;
                }
            }
            if (hit !== null) {
                if (!(hit in seen))
                    seen[hit] = (await uploadFile(client, hit)).name;
                return seen[hit];
            }
        }
        let cand = isAbsolute(p) ? p : join(process.cwd(), p);
        // THE TWO-ROOT ARM (2026-12-04, the prod-web burn): the upload door
        // saves an upload under `<resolveRepoRoot()>/data/input/` and hands
        // the bench that estate-relative name — so the name is ALSO sought
        // under the configured repo root, the door's own rule. A lane that
        // sets MELITE_REPO_ROOT while standing its process elsewhere saved
        // every upload in one folder and looked for it in another.
        if (!isAbsolute(p) && !isFile(cand)) {
            const rooted = join(resolveRepoRoot(), p);
            if (isFile(rooted))
                cand = rooted;
        }
        if (!isFile(cand)) {
            // THE ENGINE-BIRTH POINTER ARM (2026-10-28 — the
            // preview-after-harvest burn): nine graphs died on nodes
            // carrying `<engine>/output/<name>` paths whose files the
            // estate had already harvested into the run trees; riding the
            // dead pointer verbatim is the silent mid-render death this
            // walk exists to kill. A dead absolute `*/output/<leaf>` is a
            // POINTER, never a local file (the estate/gallery arms' own
            // law): strip the engine's collision suffix (`__<hex>` before
            // the extension), search the cross-roots run trees for any
            // run holding the artifact, stage the found copy, and refuse
            // LOUD on a total miss — never a verbatim ride.
            if (isAbsolute(p) && /[/\\]output[/\\][^/\\]+$/.test(p)) {
                const leaf = basename(p);
                // the ext gate above already proved a stageable tail. The
                // engine's collision suffix is ONE underscore + 8-16 hex
                // (VHS SaveVideo: stem_ + _<hash> — `h3_t4_w1_00082_` +
                // `_491994e8a99b`), the same shape as this walk's own
                // content-addressed staged names; the stem's own trailing
                // underscore survives the strip.
                const stripped = leaf.replace(/_[0-9a-f]{8,16}(?=\.[^.]+$)/, "");
                const names = stripped !== leaf ? [stripped, leaf] : [leaf];
                const trees = opts?.runsRoot !== undefined ? candidateTrees(opts.runsRoot, opts.stateRoots) : [];
                let hit = null;
                search: for (const tree of trees) {
                    let runs;
                    try {
                        runs = readdirSync(tree);
                        // an unreadable runs tree holds no candidates — a total miss still refuses loud below
                    }
                    catch {
                        continue;
                    }
                    for (const run of runs) {
                        for (const n of names) {
                            const c = join(tree, run, n);
                            if (isFile(c)) {
                                hit = c;
                                break search;
                            }
                        }
                    }
                }
                if (hit === null) {
                    throw new ComfyError("engine output pointer not found (" + p + ") — the artifact left the engine output tree (harvested) and no run tree holds '" + stripped + "'; re-run the producer card " + searchedVoice(trees));
                }
                if (!(hit in seen))
                    seen[hit] = (await uploadFile(client, hit)).name;
                return seen[hit];
            }
            // F17 — ONE MEDIA-SEAT LAW (2026-10-29, the silent-enum-400
            // burn): every arm above missed, yet the ext gate proved a
            // stageable tail. Riding this string verbatim was the walk's
            // one SILENT death — a Combo seat (MeliteAudioSlice.audio)
            // validates against the LIVE input-dir listing, so an
            // unstaged name queued fine and died after as "Value not in
            // list" (HTTP 400), dropping every output of the run with no
            // compose-side voice. The one spelling that may still ride is
            // a name the engine's input dir ALREADY serves (GET /view
            // with type=input — the same door the gallery serves input
            // files through). The client's fetchApi THROWS on any
            // non-2xx, and ComfyUI's 404 body is empty so the throw
            // surfaces as a JSON parse error, not a status — the probe
            // therefore rides ONLY on a resolved 200 and reports a
            // DOMAIN verdict in the refusal voice (never guesses
            // staged; W-11 retired the raw error-class leak).
            if (!(p in probedInput)) {
                let verdict = "";
                try {
                    const resp = await client.fetchApi("/view?filename=" + encodeURIComponent(p) + "&type=input", { method: "GET" });
                    if (resp.status === 200) {
                        verdict = "staged";
                        // the probe never reads the body — cancel so the
                        // socket returns to the pool instead of idling on
                        // bytes nobody wants.
                        await resp.body?.cancel().catch(() => false);
                    }
                    else {
                        verdict = "status " + resp.status;
                    }
                }
                catch (e) {
                    // W-11 (2026-11-15, the probe-verdict leak): the verdict
                    // speaks domain, never client internals. fetchApi reads a
                    // non-2xx answer as JSON so it can throw its HttpError —
                    // ComfyUI's /view 404 body is EMPTY, so the JSON read
                    // rejects first and the throw surfaced here as a bare
                    // "SyntaxError": an internal class name carrying no
                    // meaning at this door. An error carrying a status speaks
                    // the resolved branch's own voice; a SyntaxError IS that
                    // empty-body read; anything else (a network TypeError)
                    // means the door never answered — refused, naming the
                    // class, and never staged either way.
                    const status = typeof e === "object" && e !== null ? e.status : undefined;
                    if (typeof status === "number") {
                        verdict = "status " + status;
                    }
                    else if (e instanceof Error && e.name === "SyntaxError") {
                        verdict = "not served (non-2xx with an empty body)";
                    }
                    else {
                        verdict = "probe refused (" + (e instanceof Error ? e.name : String(e)) + ")";
                    }
                }
                probedInput[p] = verdict === "staged";
                if (!probedInput[p]) {
                    // W-11 (the dead-source voice): a runs-relative miss
                    // names the trees the arm searched and the nearby runs
                    // they hold — the same searchedVoice every sibling arm
                    // speaks (estate, gallery, engine-output pointer), so a
                    // typo'd run id stays debuggable at this door too instead
                    // of a bare "stages nowhere".
                    let runsVoice = "";
                    const segs = p.split("/");
                    if (opts?.runsRoot !== undefined && !isAbsolute(p) && p.includes("/") && segs.every((s) => segmentConfined(s))) {
                        const head = segs[0];
                        const trees = candidateTrees(opts.runsRoot, opts.stateRoots);
                        const stem = head.slice(0, 12);
                        const near = [];
                        if (stem.length >= 8) {
                            for (const tree of trees) {
                                let names;
                                try {
                                    names = readdirSync(tree);
                                    // an unreadable tree contributes no nearby-run hints — best-effort debug voice only; the refusal below still throws
                                }
                                catch {
                                    continue;
                                }
                                for (const n of names) {
                                    if (n !== head && n.startsWith(stem) && !near.includes(n) && near.length < 4)
                                        near.push(n);
                                }
                            }
                        }
                        runsVoice = "; the runs trees hold no run '" + head + "' " + searchedVoice(trees)
                            + (near.length > 0 ? " (nearby runs: " + near.join(", ") + ")" : "");
                    }
                    throw new ComfyError("media input stages nowhere (" + p + ") — no arm resolved it and the engine input dir does not serve that name (/view " + verdict + ")" + runsVoice + "; use an absolute host path that exists, a '<run>/<file>' runs-relative name, an estate/gallery artifact URL, an http(s) URL, or a name already staged in the engine input dir");
                }
            }
            return v;
        }
        if (!(cand in seen))
            seen[cand] = (await uploadFile(client, cand)).name;
        return seen[cand];
    };
    const stageFilmClips = async (value) => {
        if (typeof value !== "string")
            return value;
        let parsed;
        try {
            parsed = JSON.parse(value);
        }
        catch {
            return value;
        }
        if (!Array.isArray(parsed))
            return value;
        const rows = [];
        for (const row of parsed) {
            if (typeof row !== "object" || row === null || Array.isArray(row)) {
                rows.push(row);
                continue;
            }
            const record = row;
            if (typeof record["src"] !== "string") {
                rows.push(row);
                continue;
            }
            rows.push({ ...record, src: await stageOne(record["src"]) });
        }
        return JSON.stringify(rows);
    };
    const out = {};
    for (const [nid, node] of Object.entries(wf)) {
        if (typeof node === "object" && node !== null && !Array.isArray(node)) {
            const rec = node;
            const hostSeats = typeof rec["class_type"] === "string"
                ? HOST_PATH_INPUTS[rec["class_type"]]
                : undefined;
            if (hostSeats !== undefined &&
                typeof rec["inputs"] === "object" &&
                rec["inputs"] !== null &&
                !Array.isArray(rec["inputs"])) {
                const ins = rec["inputs"];
                const next = {};
                for (const [k, x] of Object.entries(ins)) {
                    // THE PATH-SEAT EXEMPTION (the openjutsu 2026-10-27 split,
                    // generalized 2026-11-12 by the F14 reshoot burn): seats in
                    // HOST_PATH_INPUTS read real filesystem paths server-side —
                    // VHS_LoadVideoPath and the estate's own view nodes — so
                    // their path input rides untouched (staging would hand the
                    // node an input-dir leaf its resolver re-roots at the
                    // OUTPUT dir, the exact "no media file" death the view
                    // seats burned on). Every other input on the node still
                    // walks (the VHS_LoadVideo twin fell OFF this branch the
                    // same day its Path twin joined: an input-dir seat WANTS
                    // the staged name).
                    next[k] = hostSeats.has(k) ? x : await stageOne(x);
                }
                out[nid] = { ...rec, inputs: next };
                continue;
            }
            if (rec["class_type"] === "MeliteFilmAudioMix" &&
                typeof rec["inputs"] === "object" &&
                rec["inputs"] !== null &&
                !Array.isArray(rec["inputs"])) {
                const ins = rec["inputs"];
                const next = {};
                for (const [k, x] of Object.entries(ins)) {
                    next[k] = k === "clips_json" ? await stageFilmClips(x) : await stageOne(x);
                }
                // THE §23 STAMP (J12's Layer C arm): the film_mix node's
                // clip-source walk carries the estate's roots manifest as
                // call data — the same manifest this walk itself searches
                // (candidateTrees above), own root first. The engine's
                // validate_inputs iterates only a node's OWN declared keys,
                // so the extra key is inert on a pack that predates the
                // state_roots input and consumed by one that carries it.
                if (opts?.runsRoot !== undefined) {
                    next["state_roots"] = JSON.stringify(rootsManifest(dirname(opts.runsRoot), opts.stateRoots));
                }
                out[nid] = { ...rec, inputs: next };
                continue;
            }
            const next = {};
            for (const [k, x] of Object.entries(rec))
                next[k] = await stageOne(x);
            out[nid] = next;
            continue;
        }
        out[nid] = node;
    }
    return { graph: out, uploaded: seen };
}
//# sourceMappingURL=comfyui-upload.js.map
