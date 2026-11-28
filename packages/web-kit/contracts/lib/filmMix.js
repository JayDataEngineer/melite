// filmMix.ts — the film's audio mix, ONE math owner (roadmap §20).
//
// History: the original in-graph film tail died of its own backlog —
// every window's tensors stayed resident until the final CreateVideo
// (the OOM signature that killed attempt 002's film 3×, a 43h
// engine). The mix moved disk-side (estate filmMux, ffmpeg) for one
// day; that died too (2026-09-22, the operator's traceability law —
// every artifact traces to a composition of cards, never a harness
// side-effect). The tail returned IN-GRAPH in FILE form: windows
// save their own clips, an unload boundary orders + flushes, and the
// file tail decodes the saves back in — no tensor ever spans the
// boundary. This module stays the ONE placement-math owner both
// halves drive (the card's conditioning stamps and the film-time
// overlay read the same manifest), and now owns the CLOCK too
// (stanzaSecs — the compose-time windowSecs law).
//
// The two wrongs in the card's history (the +22f carry original,
// the start/24 first correction) stay dead in one place.
import { DOC_FPS_DEFAULT, spanOverlap, spanStanzaFrames } from "./timelineContract.js";
export { spanOverlap, spanStanzaFrames } from "./timelineContract.js";
/** Parse raw audio_clips rows — the card's one law for what a clip
 *  IS: a src without a numeric start_frame refuses loud (never a
 *  silent misplacement); a row that states anything without src
 *  refuses loud (never a silent phantom row); only the contentless
 *  row (no stated key at all) is junk and skips; the class auto law
 *  (text → dialogue, textless → music) rides here. */
export function parseFilmMixClips(rows) {
    const clips = [];
    // THE ROW-LEVEL NUMERIC RESTORE (attempt-035's wire family, the
    // card-owed arm): audio_clips is undeclared on paramSchema (the
    // agent plane owns it), so the dict-driven fill has no license —
    // a stringified start_frame rode in and refused. The parse owns
    // the int law, the parse restores the strict int-string (same
    // grammar as the kit's numeric fill; scoped to these two rows).
    const INT_STRING = /^[+-]?\d+$/;
    const wireInt = (x) => (typeof x === 'string' && INT_STRING.test(x.trim()) ? Number(x.trim()) : x);
    for (const c of rows) {
        if (c === null || typeof c !== 'object')
            continue;
        const row = c;
        row['start_frame'] = wireInt(row['start_frame']);
        row['dur_frames'] = wireInt(row['dur_frames']);
        row['in_frames'] = wireInt(row['in_frames']);
        const src = typeof row.src === 'string' ? row.src.trim() : '';
        if (src === '') {
            const positioned = row.start_frame !== undefined ||
                row.dur_frames !== undefined ||
                (typeof row.text === 'string' && row.text.trim() !== '') ||
                (typeof row.class === 'string' && row.class.trim() !== '') ||
                (typeof row.id === 'string' && row.id.trim() !== '') ||
                (typeof row.name === 'string' && row.name.trim() !== '');
            if (positioned) {
                throw new Error('audio_clips: a positioned clip row has no src — the film mix cannot place a source-less row');
            }
            // THE SOURCE-LESS ROW LAW (F3-06, R-P3-16): the old whitelist
            // refused only six "positioning" keys and let every OTHER
            // stated key take the silent `continue` — {gain: 0.5} beside a
            // lawful film COMPOSED as a phantom no-op (the run completed,
            // the row performed nothing, nothing said so). A row that
            // states ANYTHING and carries no src places nothing and mixes
            // nothing: refuse it in its own voice. The blank law stays the
            // only tolerance — a row with NO stated key is still skippable
            // authoring junk.
            const stated = Object.keys(row).some((k) => row[k] !== undefined);
            if (stated) {
                throw new Error('audio_clips: a clip row has no src — the film mix cannot mix a source-less row; state src or drop the row');
            }
            continue;
        }
        if (typeof row.start_frame !== 'number' || !Number.isFinite(row.start_frame)) {
            throw new Error(`audio_clips: a clip with src but no numeric start_frame — the audio lanes own placement (re-add the clip)`);
        }
        const dur = typeof row.dur_frames === 'number' && Number.isFinite(row.dur_frames) && row.dur_frames > 0
            ? row.dur_frames
            : 0;
        // THE SOURCE IN-POINT (2026-11-17, the clipping lane): optional
        // in_frames — where in the SOURCE the clip starts. Absent or 0 =
        // the head, byte-identical to every film composed before the
        // field existed; a negative or non-numeric value refuses loud
        // (an in-point is a real seat, never a silent clamp — the same
        // law as start_frame).
        let srcIn = 0;
        if (row.in_frames !== undefined) {
            if (typeof row.in_frames !== 'number' || !Number.isFinite(row.in_frames) || row.in_frames < 0) {
                throw new Error(`audio_clips: a clip with in_frames ${JSON.stringify(row.in_frames)} — the source in-point must be a non-negative number of frames (omit to play from the head)`);
            }
            srcIn = row.in_frames;
        }
        const text = typeof row.text === 'string' ? row.text.trim() : '';
        const clsRaw = typeof row.class === 'string' ? row.class.trim().toLowerCase() : '';
        if (clsRaw !== '' && clsRaw !== 'dialogue' && clsRaw !== 'sfx' && clsRaw !== 'music') {
            throw new Error(`audio_clips: unknown class "${clsRaw}" — dialogue | sfx | music (omit for auto: text → dialogue, else music)`);
        }
        const cls = (clsRaw !== '' ? clsRaw : text !== '' ? 'dialogue' : 'music');
        clips.push({ src, start: row.start_frame, dur, srcIn, text, cls });
    }
    return clips;
}
const round3 = (v) => Math.round(v * 1000) / 1000;
/**
 * The generated track's depth under a placed DIALOGUE row (defect A3,
 * cured 2026-11-25). A row whose job is to BE the voice cannot leave the
 * model's own rendition audible beneath it: at −14 dB it is still a
 * second voice (EP01 `run-e0e296e18f37-124ae24a`: raw correlation 0.970
 * against the source take, 1.0000 at −48 dB), and every film spec of the
 * show had to state `duck_depth_db: −48` by hand to hear one voice.
 */
const DIALOGUE_DUCK_DB = -48;
/** The music bed yields, it does not vanish: the long-standing shallow
 *  default, kept for a film that only scores. */
const MUSIC_DUCK_DB = -14;
/** The minimum overlap (frames at the DOC CLOCK) that can size a
 * slice for the stamp pin — the audio slice node's 0.1s floor. */
const SLICE_FLOOR_FRAMES = 2.4;
/** One window's per-class lane winners — the one lane law both
 * halves drive (the conditioning stamps in actions.ts and the
 * conditioned set in computeFilmMix). A clip that STARTS inside the
 * window's doc span owns its class's lane; a seam-crossing clip
 * (starts before the window) owns only a window no same-class clip
 * starts inside — the line continues, never restarts, but it yields
 * to the window's own speech. Two same-class clips starting inside
 * ONE window cannot share the lane and neither may silently drop
 * its conditioning: refuse loud, naming both rows and the cure (the
 * 2026-11-17 M-17 burn: row 1 crossed the seam into window 2, row 2
 * started inside it, and first-wins row order handed window 2's
 * dialogue lane to row 1 — window 2 re-performed line 1 while row 2
 * conditioned nothing).
 *
 * A crosser that ENDS at or before the window's first visible frame
 * owns no lane there: no delivered frame of the window hears it — its
 * whole overlap is the carry head, which the assembly trims. A clip
 * is conditioned by the windows it is heard in; its overlay and its
 * duck span do not change.
 *
 * @param clips the parsed audio_clips rows, doc frames
 * @param spanStart the window's doc span start (frames)
 * @param spanEnd the window's doc span end (frames, exclusive)
 * @param genStart the window's generation start (spanStart − carry; a clip starting in the carry head belongs to the previous window's film seat, so it counts as a crosser here)
 * @returns per class, the winning clip's index into `clips` (absent = the class conditions this window through no clip) */
export function chooseLaneClips(clips, spanStart, spanEnd, genStart) {
    const starters = {};
    const crossers = {};
    for (let ci = 0; ci < clips.length; ci++) {
        const clip = clips[ci];
        if (clip.dur <= 0)
            continue;
        const lo = Math.max(clip.start, genStart);
        const hi = Math.min(clip.start + clip.dur, spanEnd);
        if (hi - lo < SLICE_FLOOR_FRAMES)
            continue;
        // The whole overlap inside the carry head: the window's delivered
        // frames [spanStart, spanEnd) hold none of this clip. Stamped, such
        // a window is denied the no-speech indicator and continues the
        // voice with invented words (EP01 run-51a6d59be053-1be84c54:
        // 2.8 s of speech, −27…−42 dBFS, in a window that opens 5 frames
        // after the row's end; the same doc with the row ended before the
        // window's generation span, run-0e33fe586e87-1bf5e7c9, is silent).
        if (clip.start < spanStart && clip.start + clip.dur <= spanStart)
            continue;
        const bucket = clip.start >= spanStart && clip.start < spanEnd ? starters : crossers;
        const row = (bucket[clip.cls] ??= []);
        row.push(ci);
    }
    const lanes = {};
    for (const cls of ['dialogue', 'sfx', 'music']) {
        const started = starters[cls];
        if (started !== undefined && started.length > 1) {
            const named = started.map((ci) => `"${clips[ci].src}"`).join(' and ');
            throw new Error(`audio_clips: two ${cls} clips start inside one window (doc frames ${spanStart}–${spanEnd}) — ${named}; one lane per class per window: end the first inside the window, merge the rows, or move the seam`);
        }
        const winner = started?.[0] ?? crossers[cls]?.[0];
        if (winner !== undefined)
            lanes[cls] = winner;
    }
    return lanes;
}
/** THE STAMPS of one window — the lane law's winners (chooseLaneClips)
 *  turned into the pin arithmetic: the window's generation render
 *  starts at spanStart − carry (the model hears the whole generation
 *  span); a clip sounds at generation offset (start − genStart) from
 *  its own source offset (genStart − start); the slice covers the
 *  overlap with the window's span [spanStart, spanEnd). ONE CLOCK:
 *  seconds speak the fps the caller books the doc at (never a /24
 *  literal beside a 16fps film). Both callers drive it — the film
 *  loop's conditioning stamps and the extension's single window — so
 *  the stamps and the pins cannot disagree.
 *  @param clips the parsed rows
 *  @param spanStart the window's first visible frame
 *  @param spanEnd the window's end frame (exclusive)
 *  @param genStart the window's generation start (spanStart − carry)
 *  @param fps the doc clock
 *  @returns the per-class stamps (absent where no row owns the lane) */
export function laneStamps(clips, spanStart, spanEnd, genStart, fps) {
    const lanes = chooseLaneClips(clips, spanStart, spanEnd, genStart);
    const ms = (frames) => Math.round((frames / fps) * 1000) / 1000;
    const out = {};
    for (const cls of ['dialogue', 'sfx', 'music']) {
        const ci = lanes[cls];
        if (ci === undefined)
            continue;
        const clip = clips[ci];
        const lo = Math.max(clip.start, genStart);
        const hi = Math.min(clip.start + clip.dur, spanEnd);
        out[cls] = {
            src: clip.src,
            slice_start_seconds: ms(clip.srcIn + Math.max(0, genStart - clip.start)),
            slice_duration_seconds: ms(hi - lo),
            delay_seconds: ms(Math.max(0, clip.start - genStart)),
            text: clip.text,
            fromHead: genStart <= clip.start,
            endsHere: clip.start + clip.dur <= spanEnd,
        };
    }
    return out;
}
/** The duck span string — "start:end" at ms precision, ';'-joined. */
export function formatDuckSpan(start, end) {
    return `${round3(start)}:${round3(end)}`;
}
/** Per-window stanza seconds — THE compose-time windowSecs
 *  (computeFilmMix's ground truth): the render grid's own promise,
 *  the deliverer's contract — SaveVideo hands back exactly stanza
 *  frames at the DOC CLOCK (fps, unstated = DOC_FPS_DEFAULT; the
 *  three-clock cure, journey audit AUDIO-2: this divisor hardcoded
 *  /24 while the container played p.fps — a 16fps film's manifest
 *  overbooked every window by 1.5x). No probe, no disk: the clock
 *  is pure at compose. RAW fractions (frames/fps, unrounded): the
 *  manifest sums these into film starts, and rounding a SUM of
 *  rounded parts compounds drift (the 3-window seat 7.416 ≠ 7.417
 *  proof) — only the final seats/spans round (ms,
 *  computeFilmMix's own law).
 *
 *  @param spans the film windows, doc frames
 *  @param fps the DOC CLOCK (unstated docs pass DOC_FPS_DEFAULT —
 *  never a foreign default; the walk fills the same value) */
export function stanzaSecs(spans, fps = DOC_FPS_DEFAULT) {
    // INDEX-AWARE CARRY (the render's chainLike law, stated here so
    // the clock and the stanza can never disagree): window 1 renders
    // fresh; k≥2 carries spanOverlap — the same 22 the finalize
    // trims off the saved clip. The stanza covers carry + span, the
    // contribution to the film is stanza − carry, so the clock's
    // window seats land where the saved frames actually are.
    return spans.map((s, i) => spanStanzaFrames(s, i > 0 ? spanOverlap(s) : 0) / fps);
}
export function computeFilmMix(input) {
    const { spans, clips, windowSecs } = input;
    // ONE CLOCK (journey audit AUDIO-2): the owner map's frames→seconds
    // joins ride the doc clock the windowSecs were booked at — the
    // overlap trims and the stanza durations must speak the same fps or
    // the film seats drift window by window.
    const fps = input.fps ?? DOC_FPS_DEFAULT;
    if (windowSecs.length !== spans.length) {
        throw new Error(`film mix: ${windowSecs.length} window duration(s) for ${spans.length} span(s) — the owner map needs one duration per window (never a guess)`);
    }
    const overlaps = spans.map(spanOverlap);
    // THE OWNER MAP (the fixed point — see module header): the film
    // seat of doc frame f owned by window w is
    // w.filmStartSec + (f − w.docStart)/fps, NO carry term (the trim
    // already lives inside filmStartSec — each extend join trims the
    // overlap off the film). Owning window: the LAST whose docStart ≤ f.
    const filmStarts = [];
    let elapsed = 0;
    for (let i = 0; i < spans.length; i++) {
        filmStarts.push(elapsed);
        elapsed += windowSecs[i] - (i > 0 ? overlaps[i] : 0) / fps;
    }
    const filmSec = round3(elapsed);
    // CONDITIONED clips (the stamp law's overlay half): every window
    // whose generation span a clip rides HEARD that clip — the lane
    // law lives in chooseLaneClips (starts-inside owns the lane; a
    // crosser owns only an uncontested window; two starters refuse).
    // A clip with no dur (or a sub-0.1s overlap) cannot size a slice
    // and stays overlay-only. The generation render starts at doc
    // frame sf − carry (the carry head included).
    const conditioned = new Set();
    // THE LAST WINDOW each clip's voice is heard in (the ghost hold
    // below reads it): the highest-indexed window whose lane the clip owns.
    const lastLaneWindow = [];
    spans.forEach((span, i) => {
        if (!Number.isFinite(span.start) || !Number.isFinite(span.end) || span.end <= span.start)
            return;
        const carry = i > 0 ? overlaps[i] : 0;
        const lanes = chooseLaneClips(clips, span.start, span.end, span.start - carry);
        for (const cls of ['dialogue', 'sfx', 'music']) {
            const ci = lanes[cls];
            if (ci !== undefined) {
                conditioned.add(ci);
                lastLaneWindow[ci] = i;
            }
        }
    });
    // THE FILM SEAT of each window's END — the owner map's own
    // accumulation (window w's delivered frames end where window w+1
    // begins; the last window ends the film).
    const windowEndSec = spans.map((_, i) => round3(i + 1 < spans.length ? filmStarts[i + 1] : elapsed));
    // PLACEMENTS: doc frame → film seat through the owner map — the
    // SAME doc clock the windows spoke (AUDIO-2's placements half: the
    // /24 literal here outlived the window cure and drifted every clip
    // seat against its own fps-cut window).
    const placements = clips.map((clip, ci) => {
        let owner = 0;
        for (let w = 0; w < spans.length; w++) {
            if (clip.start >= spans[w].start)
                owner = w;
        }
        const filmSeat = Math.max(0, filmStarts[owner] + (clip.start - spans[owner].start) / fps);
        return {
            clip: ci,
            cls: clip.cls,
            filmSec: round3(filmSeat),
            durSec: clip.dur > 0 ? round3(clip.dur / fps) : 0,
        };
    });
    // THE DUCK MATRIX (D-M-E): the film's generated audio yields
    // during every conditioned span; the MUSIC bus ducks under the
    // dialogue and sfx spans; dialogue and sfx ride at unity.
    const spanOf = (ci) => {
        const pl = placements[ci];
        if (!conditioned.has(ci) || pl.durSec <= 0)
            return null;
        return { start: pl.filmSec, end: round3(pl.filmSec + pl.durSec) };
    };
    // THE GHOST HOLD (F11, 2026-11-27 — run-1fe005f28233-12ab5a02: "It
    // wasn't a code." heard at 7.62–9.56 s and again at 11.0–12.0 s):
    // nothing tells the model to stop after a window's last row, so
    // the frames between the row's end and the window's end carry the
    // model's own rendition of the line at full level. A DIALOGUE row
    // that stops before the end of the last window that hears it holds
    // the film track's duck to that window's end — the voice that rises
    // after the word is the ghost. The row's own span, the music bus's
    // duck (the score returns under room tone), and every sfx row are
    // untouched; a row that already runs to the window's end holds
    // nothing new.
    const ghostHoldEnd = (ci) => {
        const clip = clips[ci];
        if (clip.cls !== 'dialogue')
            return null;
        const w = lastLaneWindow[ci];
        if (w === undefined)
            return null;
        const span = spans[w];
        if (clip.start + clip.dur > span.end)
            return null;
        const end = windowEndSec[w];
        return end > round3(placements[ci].filmSec + placements[ci].durSec) ? end : null;
    };
    const duckSpans = [];
    const musicDuckSpans = [];
    for (let ci = 0; ci < clips.length; ci++) {
        const s = spanOf(ci);
        if (s === null)
            continue;
        const hold = ghostHoldEnd(ci);
        duckSpans.push(hold === null ? s : { start: s.start, end: hold });
        if (clips[ci].cls !== 'music')
            musicDuckSpans.push(s);
    }
    // THE DEFAULT FOLLOWS THE REASON FOR DUCKING (defect A3): a pasted
    // line silences the generated voice under it; a score-only film keeps
    // the shallow bed dip. The operator's stated knob always wins — this is
    // the DEFAULT, never a pinned literal (duck depth is a knob, roadmap §14).
    const ducking = clips.some((c) => c.cls === 'dialogue') ? DIALOGUE_DUCK_DB : MUSIC_DUCK_DB;
    const duckDb = typeof input.duckDb === 'number' && Number.isFinite(input.duckDb) ? input.duckDb : ducking;
    return {
        placements,
        duckSpans,
        musicDuckSpans,
        duckSpanString: duckSpans.map((s) => formatDuckSpan(s.start, s.end)).join(';'),
        musicDuckSpanString: musicDuckSpans.map((s) => formatDuckSpan(s.start, s.end)).join(';'),
        duckDb,
        filmSec,
    };
}
//# sourceMappingURL=filmMix.js.map
