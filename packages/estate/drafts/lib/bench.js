// bench.ts — the bench domain logic (REBUILD-2, re-homed 2026-09-10).
//
// The bench doc IS a draft doc (same domain, same table, id
// "bench-<session>") plus a `bench` block: { rev, log } — the
// append-only revision log both authors walk. HTTP vocabulary is
// dead with the gateway: birth/load refuse as RemoteError codes,
// never status payloads.
//
// Laws carried over (the bench rework's, unchanged):
//   CAS — ensure-with-stages takes expect_rev; a moved bench refuses
//   loud (bench/cas-conflict carries current_rev), never merges.
//   APPEND-ONLY LOG — load appends a revert-carrying entry; history
//   is never rewritten (patch/undo arms land in later strokes).
//   AUTHORSHIP — every entry carries author ("agent"|"user").
import { promoteQvoiceBag, unwrapItemArrays } from '@melite/comfyui-card-kit';
import { benchDraftIdOf, BIRTH_STRIP_KEYS, LOAD_CARRY_KEYS, liveBenchRows, normalizeBenchStage, projectStages, SELF_NAMED_FAMILIES, stripKeys } from '@melite/contracts/benchStage';
import { isLiveRunStatus } from '@melite/contracts/stageView';
import { segmentConfined } from '@melite/contracts/mediaKinds';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RemoteError } from "@deepseek-ai/dsh-typert-protocol";
import { applyOutcomePatch, trailDedupe } from "./trail.js";
/** Session key gate: same charset family as draft ids, capped so
 * "bench-" + session always clears the 96-char draft ceiling.
 * EXPORTED (the wall audit's B-C1, 2026-09-28): the draft-id-grammar
 * wall drove the DRAFT regexes where it meant to drive this one —
 * the rule was unreadable from the outside, so the wall sampled a
 * neighbour. The export is the single derivation the clients' mirrors
 * and the wall both pin against. */
/** THE CONTRACT'S GRAMMAR, RE-EXPORTED (the identity law, 2026-09-28):
 *  the bench key is an address and has ONE grammar — the contract
 *  floor's. This copy was the owner; the floor is now. */
import { AUTHORSHIP_KEY, AUTHORSHIP_LEGACY_KEY, BENCH_DRAFT_RE, RESTORED_AUTHORSHIP_SPELLING, SESSION_RE } from "@melite/contracts/benchStage";
import { RESTORED_AUTHORSHIP } from "./remote.js";
export { SESSION_RE };
/** The bench id mint (the contract floor's own, branded there). */
function benchIdOf(session) {
    return benchDraftIdOf(session);
}
const AUTHORS = ["agent", "user"];
function authorOk(v) {
    return v === "agent" || v === "user";
}
/** The door's writer attribution in one place (the load-path
 *  inheritance, 2026-10-31: loadBench's seed birth stamps the
 *  calling door's author, but every door derives it AFTER its
 *  loadBench call — this helper lets the call site forward the
 *  attribution without reordering the door). Same default as the
 *  doors' own derivation ("agent"). */
function authorOf(body) {
    return authorOk(body["author"]) ? body["author"] : "agent";
}
function isRecord(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
}
export function benchBlockOf(doc) {
    const raw = doc["bench"];
    if (isRecord(raw) &&
        typeof raw["rev"] === "number" &&
        Array.isArray(raw["log"])) {
        return { rev: raw["rev"], log: raw["log"] };
    }
    return { rev: 0, log: [] };
}
function stagesOf(doc) {
    // The domain schema promises stages is an array of id-carrying
    // objects (DraftDocSchema), but nothing enforces the promise on
    // this path — a doc written behind the domain's back (an older
    // door, a hand edit) reads back as it was written, and a reader
    // that trusted the promise crashed on a null row. The read
    // projection owns the guarantee: only record rows ride, and a
    // row's id is read where it is used, never assumed.
    const stages = doc["stages"];
    if (!Array.isArray(stages))
        return [];
    return stages.filter((s) => isRecord(s));
}
// ── THE STORED-ROWS COMPAT READER (CONTRACTS.md §4 debt 6, the
// 2026-11-19 authorship rename) ────────────────────────────────────
// Rows already persisted carry the row's authorship source under the
// LEGACY key. The stored-rows law: the read path resolves the NEW
// key first and falls back to the legacy key only when the new is
// absent — ONE-WAY. Every write stamps AUTHORSHIP_KEY and strips the
// legacy spelling (healStageAuthorship), so a row never regains the
// legacy key once read: the writer never emits it, and the seam
// migrates each stored row the first time it is read back.
/** The row's authorship coordinate: the new key, falling back to the
 *  legacy storage key rows persisted before the rename carry
 *  (undefined when the row names no author). */
function stageAuthorshipOf(row) {
    const cur = row[AUTHORSHIP_KEY];
    if (cur !== undefined)
        return cur;
    return row[AUTHORSHIP_LEGACY_KEY];
}
/** The one-way heal at the read seam: move a legacy-keyed authorship
 *  coordinate onto the new key, in place, and strip the legacy key.
 *  Idempotent (a healed row is a no-op); total (never throws — a
 *  legacy key that is not there simply does not heal). Module-private:
 *  every door reaches it through the read seams below, never by name. */
function healStageAuthorship(row) {
    if (row[AUTHORSHIP_KEY] !== undefined) {
        delete row[AUTHORSHIP_LEGACY_KEY];
        return;
    }
    const legacy = row[AUTHORSHIP_LEGACY_KEY];
    if (legacy === undefined)
        return;
    row[AUTHORSHIP_KEY] = legacy;
    delete row[AUTHORSHIP_LEGACY_KEY];
}
/** Heal every stage row of a doc read back from the domain (the
 *  store/deserialize seam — every door reads stored rows through
 *  loadBench or getBench, so the reader seats there and nowhere
 *  else needs the legacy spelling). */
function healStoredStageAuthorship(doc) {
    for (const row of stagesOf(doc))
        healStageAuthorship(row);
}
/** THE STORED-ROWS PRESS-WORD READER HEAL (the same stored-rows law,
 *  CONTRACTS.md §4 debt 6 — the seeds reopen burn): rows persisted
 *  before the store shed the queue door's vocabulary serve shed. The
 *  doc a card view opens cannot carry a word no surface declares. */
function shedStoredStagePressWords(doc) {
    for (const row of stagesOf(doc)) {
        if (isRecord(row["params"]))
            row["params"] = shedPressWords(row["params"]);
    }
}
/** THE SEED-ANCESTOR WALK (the one-seat audit, 2026-10-31, depth
 *  BLOCKER: the landed inheritance covered only ensureBench's pure
 *  touch — loadBench's first-write birth (every mutation door) and
 *  the GUI-first-touch ride never saw it). One walk, every creating
 *  arm: nearest-first over the caller's lineage, the first ancestor
 *  generation that owns a bench doc wins. Returned whole so both
 *  births (ensure's ready/rev-1 shape, loadBench's draft/rev-0
 *  shape) copy from the same truth. */
function findSeedAncestor(drafts, lineage) {
    for (const ancestor of lineage) {
        if (typeof ancestor !== "string" || !SESSION_RE.test(ancestor))
            continue;
        const parent = drafts.table("docs").get(benchIdOf(ancestor));
        if (parent === undefined)
            continue;
        return { ancestor, parentDoc: parent.doc };
    }
    return undefined;
}
/** THE SEED COPY (same audit): every row verbatim — each row's own
 *  result is its own truth (the preview continuity the operator
 *  demanded) — live run states normalized to '' (a fresh generation
 *  re-observes; a stale 'running' is a lie). Shared by ensureBench
 *  and loadBench so the two births can never diverge. */
function seedStagesFrom(parentDoc) {
    return stagesOf(parentDoc).map((row) => {
        const copy = { ...row };
        const live = copy["runStatus"];
        if (live === "running" || live === "queued" || live === "pending") {
            copy["runStatus"] = "";
        }
        // the copy is a fresh generation's row — it crosses the same
        // store law every other write lands under (the seeds reopen burn)
        if (isRecord(copy["params"]))
            copy["params"] = shedPressWords(copy["params"]);
        return copy;
    });
}
/** THE SEED RECEIPT (2026-09-21, ledger #41: a concrete seed rode
 *  a wholesale load while the summary said only "load N stages" —
 *  the operator re-ran one image believing they were on random).
 *  One incoming stage's seed state: a concrete number rides
 *  VERBATIM at compose (pinned — the value on record); -1 is the
 *  random sentinel; anything else is absent. The load entry names
 *  every stage's state, so a pin can never arrive silently again. */
function seedStateOf(row) {
    // Post-normalize rows ALWAYS carry a record params (normalizeStages
    // replaces junk/missing params with {}) — no re-defense here.
    const seed = row["params"]["seed"];
    if (typeof seed === "number" && seed !== -1)
        return `${row["id"]} seed ${seed} (pinned)`;
    if (seed === -1)
        return `${row["id"]} seed random`;
    return `${row["id"]} seed absent`;
}
/** THE STAGE-ID MINT, ONE PRODUCER (the identity law, 2026-09-28).
 *
 *  A stage with no id of its own is minted `s_<max+1>` over the LIVE
 *  rows. That law was written TWICE in this file — once for the row
 *  handed to admission, once for the row stored — and two producers
 *  of one value is the seam that just cost the operator a run (see
 *  the run id's law in runsRegistry/runsStart: the id is an INPUT to
 *  the write, not a label on it). If the two ever disagreed, the door
 *  would judge one row and the bench would store another — the
 *  "the judge sees the STORED row" law with a different id under it.
 *
 *  The collision-safe form is the law: MAX numeric suffix + 1 over the
 *  rows as they stand, never the count (a bench that lost stages
 *  re-mints a live id with the count — the 2026-09-12 fix). */
export function mintStageId(rows, body) {
    if (typeof body["id"] === "string" && body["id"] !== "")
        return body["id"];
    return nextStageId(highestStageSuffix(rows), takenStageIds(rows));
}
/** THE HIGHEST `s_<n>` ON THE BENCH, or -1 when there is none (the
 *  ONE arithmetic; both id producers take it).
 *
 *  It was written twice — once in the write door's mint and once in
 *  the load path's dedupe — and the identity wall caught the second
 *  copy on its first run, which is the wall doing precisely its job.
 *  A formula that decides what a stage is called belongs in one
 *  place; the two callers differ only in what they do with the
 *  answer. */
function highestStageSuffix(rows) {
    let max = -1;
    for (const row of rows) {
        const m = /^s_(\d+)$/.exec(String(row["id"] ?? ""));
        if (m !== null && Number(m[1]) > max)
            max = Number(m[1]);
    }
    return max;
}
/** The next free `s_<n>` at or above `max + 1`, skipping any id the
 *  caller already holds. The writer's mint and the loader's repair
 *  both ask this, so "the next id" means one thing in this file. */
function nextStageId(max, taken) {
    let n = max;
    let fresh;
    do {
        n += 1;
        fresh = "s_" + String(n);
    } while (taken.has(fresh));
    return fresh;
}
/** The ids already spoken for on the bench — every stage's own. A
 *  mint that skips these cannot collide with a row the caller has
 *  not seen yet. */
function takenStageIds(rows) {
    const taken = new Set();
    for (const row of rows) {
        const id = row["id"];
        if (typeof id === "string")
            taken.add(id);
    }
    return taken;
}
/** Birth defaults per the composer's law (id, inputs, authorship)
 *  with the runner's object inputs. */
export function normalizeStages(stagesIn, author) {
    if (!Array.isArray(stagesIn))
        return [];
    const kept = stagesIn.filter((s) => isRecord(s));
    // which rows arrived with their OWN id (the dedupe's pass-1 set)
    const arrivedWithId = kept.map((s) => typeof s["id"] === "string");
    const normalized = kept
        .map((s, idx) => {
        // THE PARAMS-SHAPE REFUSAL (commission 015, §6 finding 5):
        // normalizeBenchStage heals a non-record params to {} — the
        // right law for a doc already on disk, but at the WRITE door
        // that heal minted a stage from the card's knobs WRAPPED IN AN
        // ARRAY with empty params instead of refusing, the bench door
        // looser than the card it stages. The judgment runs on the
        // UNWRAPPED value (the wire's `{item:[…]}` spelling resolves to
        // the same bare array); the add and patch doors carry the same
        // law.
        const rawParams = wireParams(s["params"]);
        if (rawParams !== undefined && !isRecord(rawParams)) {
            const named = s["id"];
            throw new RemoteError("bench/bad-body", "stage " + (typeof named === "string" && named !== "" ? named : "#" + idx) +
                ": params must be an object (got " + (Array.isArray(rawParams) ? "an array — the card's knobs, not a list of them" : typeof rawParams) +
                "); a wire that cannot be read is refused here, not healed", {});
        }
        // THE ONE NORMALIZATION (benchStage.ts — the contract): id
        // fill, DERIVED engine, run-memory strip, run-media path heal,
        // the self-naming model strip, inputs/params/outputs defaults.
        // This function used to hand-roll all of it, which is how the
        // GUI's row, the agent's row and a restored row became three
        // different documents.
        const row = normalizeBenchStage(s, idx);
        // the load arm's rows cross the same remote encoding — the
        // store-seat unwrap applies here too (wireParams law)
        row["params"] = wireParams(row["params"]);
        // THE STORE SHEDS THE PRESS WORDS (the seeds reopen burn): a
        // born or loaded row holds the card's knobs and the lawful lane
        // words — the queue door's vocabulary stays at the press.
        if (isRecord(row["params"]))
            row["params"] = shedPressWords(row["params"]);
        // THE STORED-ROWS COMPAT READER, BODY HALF: a row that arrived
        // (from storage or a caller body) carrying the legacy authorship
        // key heals onto the new key before the coordinate check below
        // reads it (the stored-rows law, CONTRACTS.md §4 debt 6).
        healStageAuthorship(row);
        // THE RESTORE COORDINATE SURVIVES (2026-10-10, the document-plane
        // audit's CRITICAL-1): authorship 'restored' is how the model
        // REPAIR law knows a row came off an archive. Unconditionally
        // stamping the author here erased it on every load, so a
        // design-era row (params.model naming the card, an unboarded
        // family) refused at its next admission with no repair — the
        // one job the coordinate exists for. The author's own rows are
        // stamped as before; a restored row keeps its mark.
        // THE COORDINATE HAS TWO SPELLINGS, AND BOTH ARE KEPT (the
        // walls audit, 2026-09-28, found this by fixing the birth arm
        // to judge its stored rows: the stamp respected the WIRE string
        // and silently overwrote the in-process SYMBOL, so a
        // server-armed restore lost its mark on the very path that
        // exists to carry it). A coordinate with one spelling on the
        // wire and another in memory is two facts wearing one name —
        // the stamp respects both, and the door that mints the symbol
        // is the only producer of it.
        if (row[AUTHORSHIP_KEY] !== RESTORED_AUTHORSHIP_SPELLING
            && row[AUTHORSHIP_KEY] !== RESTORED_AUTHORSHIP) {
            row[AUTHORSHIP_KEY] = author;
        }
        return row;
    });
    // THE SECOND PASS (the identity audit's A3). The map above is
    // left exactly as it was; the uniqueness law is a separate step so
    // the contract's positional fill stays the contract's.
    return dedupeStageIds(normalized, arrivedWithId);
}
/** A LOAD MUST NOT LAND TWO ROWS UNDER ONE ID (the identity audit's
 *  A3, 2026-10-11 — a real duplicate, not a theoretical one).
 *
 *  `normalizeBenchStage` fills an id-LESS row from its POSITION, so
 *  loading `[{id:"s_1"}, {…no id…}]` mints `s_1` for the second row:
 *  the load path persists `["s_1","s_1"]`. Only `add_stage` carries
 *  the `bench/duplicate-stage` gate, so nothing caught it. Two rows
 *  under one id is not cosmetic — `stageRow()` finds the first, a
 *  rewire writes the first, and the second row's wiring becomes a
 *  wire naming a stage the bench answers with someone else's body.
 *
 *  TWO PASSES, AND THE ORDER IS THE LAW. First every id a row
 *  ARRIVED WITH is reserved — an explicit id is the author's, and
 *  only a FILLED id may ever be moved. Then each row whose filled id
 *  is already taken is re-minted to the next free `s_<n>`, using the
 *  same max+1 discipline `mintStageId` uses. Reserving first is what
 *  makes this safe in both directions: a filled row cannot steal an
 *  id that sits AHEAD of it in the list, and a named row can never be
 *  the one that moves. */
function dedupeStageIds(rows, arrivedWithId) {
    // PASS 1 — the author's ids, reserved before anything is moved. An
    // explicit id is never the one that gives way.
    const named = [];
    for (const [i, row] of rows.entries()) {
        if (arrivedWithId[i] === true && typeof row["id"] === "string")
            named.push(row);
    }
    const taken = takenStageIds(named);
    // PASS 2 — only a FILLED id may be moved, and only when it is
    // already spoken for. The next free id comes from the same
    // arithmetic the write door mints with (highestStageSuffix), so a
    // load and an add cannot disagree about what "next" means.
    let max = highestStageSuffix(named);
    for (const [i, row] of rows.entries()) {
        if (arrivedWithId[i] === true)
            continue;
        // the id here is normalizeBenchStage's fill — always a string
        // (a doc's non-string id heals to the minted form before this
        // pass, so only a filled id rides)
        const id = row["id"];
        if (!taken.has(id)) {
            taken.add(id);
            continue;
        }
        let fresh;
        do {
            max += 1;
            fresh = "s_" + String(max);
        } while (taken.has(fresh));
        row["id"] = fresh;
        taken.add(fresh);
    }
    return rows;
}
const ENSURE_KEYS = ["session", "stages", "intent", "author", "expect_rev", "overwrite"];
function refuseUnknown(body, allowed) {
    const unknown = Object.keys(body).filter((k) => !allowed.includes(k));
    if (unknown.length > 0) {
        throw new RemoteError("bench/bad-body", "unknown bench key(s): " +
            unknown.sort().join(", ") +
            " (want " +
            allowed.join(", ") +
            ")", {});
    }
}
/** ensure — create the bench (birth: rev 0, empty log) or LOAD onto
 *  it (replace stages, snapshot inverse; a non-empty bench demands
 *  overwrite: true — the overwrite law). The only arm that may
 *  create; everything else refuses a missing bench. */
/** THE INTENT-SYNC LAW (roadmap 2026-09-26 — BRIEF14 finding #3,
 *  the stale `bench_snapshot.intent`): a bench born in card mode
 *  carries the card id as its intent, and the studio consult keys
 *  cardName off it — so an intent that names a card MUST name a
 *  card the bench still holds. A wholesale load left the old card
 *  id riding: a bench that ran tts and now holds an h3 stage still
 *  said "tts", and every run's bench_snapshot inherited the lie.
 *  The sync keys on ORPHANING, the only signal the domain owns:
 *  a label that named a card the PREVIOUS composition held and the
 *  NEXT composition dropped was true and just went stale — it
 *  re-derives (the last card-carrying stage wins; a card-less
 *  result keeps the label, inert with nothing to mislabel).
 *  Everything else rides untouched: a STATED intent wins (the
 *  caller owns the label), free prose never matched a held card id
 *  so it never orphans, a pure add_stage grows the card set and
 *  cannot orphan, and a label that was already wrong before the
 *  change is not this law's to rewrite. */
function syncIntent(doc, before, after) {
    const cur = typeof doc["intent"] === "string" ? doc["intent"] : "";
    if (cur === "" || cur === "bench")
        return;
    const prevCards = new Set();
    for (const row of before) {
        const c = row["card"];
        if (typeof c === "string" && c !== "")
            prevCards.add(c);
    }
    if (!prevCards.has(cur))
        return;
    const nextCards = new Set();
    for (const row of after) {
        const c = row["card"];
        if (typeof c === "string" && c !== "")
            nextCards.add(c);
    }
    if (nextCards.has(cur))
        return;
    for (let i = after.length - 1; i >= 0; i--) {
        const c = after[i]["card"];
        if (typeof c === "string" && c !== "") {
            doc["intent"] = c;
            return;
        }
    }
}
export async function ensureBench(drafts, body, admit, lineage) {
    refuseUnknown(body, ENSURE_KEYS);
    const session = body["session"];
    if (typeof session !== "string" || !SESSION_RE.test(session)) {
        throw new RemoteError("bench/bad-session", "bad session key (want [A-Za-z0-9_-]{1,64})", {});
    }
    const draftId = benchIdOf(session);
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const rec = drafts.table("docs").get(draftId);
    if (rec === undefined) {
        // THE GENERATION INHERITANCE (the one-seat audit, 2026-10-31 —
        // dev_docs/audits/journey/2026-10-31-one-seat-bench-identity.md).
        // DSH conversations seed NEW session generations (fork/compact
        // mints session-<new> with parentSession); the bench key rides
        // the generation id, so every seed orphaned the built state —
        // the operator's "IT NEVER EVER RELOADS FROM HISTORY" was this
        // hop, not a transport hop. On a child generation's FIRST touch,
        // the nearest ancestor generation that owns a bench doc hands
        // its WHOLE state forward: every row verbatim (each row's own
        // result is its own truth — the preview continuity the operator
        // demanded), live run states normalized to '' (a fresh
        // generation re-observes; a stale 'running' is a lie), one
        // 'seed' log entry naming the ancestor. No ancestor with state
        // → the clean birth below, unchanged. GATED on a pure touch
        // (body.stages undefined): a caller POSTING stages names its own
        // load explicitly — the load laws govern it, not inheritance.
        if (lineage !== undefined && lineage.length > 0 && body["stages"] === undefined) {
            const seed = findSeedAncestor(drafts, lineage);
            if (seed !== undefined) {
                const inherited = seedStagesFrom(seed.parentDoc);
                admitWiringList(inherited, session);
                const seedEntry = {
                    rev: 1,
                    at: Math.floor(Date.now() / 1000),
                    author,
                    kind: "seed",
                    summary: "inherited bench from generation " + seed.ancestor + " | " + inherited.length + " stages",
                    stage: seed.ancestor,
                };
                const seedDoc = {
                    draft_id: draftId,
                    intent: typeof body["intent"] === "string" ? body["intent"] : "bench",
                    stages: inherited,
                    status: "ready",
                    createdAt: Date.now(),
                    completedAt: null,
                    bench: { rev: 1, log: [seedEntry] },
                };
                await drafts.table("docs").put(draftId, {
                    updated_at: Math.floor(Date.now() / 1000),
                    doc: seedDoc,
                });
                return {
                    draft_id: draftId,
                    session,
                    rev: 1,
                    intent: seedDoc["intent"],
                    stages: seedDoc["stages"],
                    created: true,
                };
            }
        }
        const stagesIn = Array.isArray(body["stages"]) ? body["stages"] : [];
        // THE JUDGE SEES THE STORED ROW — BIRTH TOO (the walls audit,
        // 2026-09-28, found live: the birth arm called admitStages on
        // the RAW body and then stored the NORMALIZED rows, so the
        // "shaped first, then judged" comment above was false for the
        // birth path. Two different objects were in play: a raw body row
        // was judged, and a normalized one was stored — the exact law the
        // load arm had already been fixed for. The birth arm now judges
        // `born`, the very rows it is about to put on disk.
        const born = normalizeStages(stagesIn, author);
        for (const row of born)
            stripKeys(row, BIRTH_STRIP_KEYS);
        admitStages(admit, born);
        // A BENCH IS BORN CLEAN OF ARCHIVES (the cross-bench history
        // leak, 2026-09-23 — live proof bench-session-2bd2a61f): the
        // wand restores onto fresh sessions carrying stage rows from a
        // FOREIGN bench's run snapshot; archives (history,
        // resultParams, runStatus, resolved — the observe state THIS
        // bench's own runs earn) never survive a birth. The one lawful
        // birth memory is `result` — the wand's preview stamp for the
        // ran card. The LOAD arm keeps the stage memory law whole
        // (same-id carry + fill-never-clobber).
        admitWiringList(born, session);
        const doc = {
            draft_id: draftId,
            intent: typeof body["intent"] === "string" ? body["intent"] : "bench",
            stages: born,
            status: "ready",
            createdAt: Date.now(),
            completedAt: null,
            bench: { rev: 0, log: [] },
        };
        await drafts.table("docs").put(draftId, {
            updated_at: Math.floor(Date.now() / 1000),
            doc: doc,
        });
        return {
            draft_id: draftId,
            session,
            rev: 0,
            intent: doc["intent"],
            stages: doc["stages"],
            created: true,
        };
    }
    const doc = rec.doc;
    // THE STORED-ROWS COMPAT READER, ENSURE HALF: the ensure door reads
    // stored rows for the carry/rebase arms — the same heal as the
    // serve and load arms (the stored-rows law, CONTRACTS.md §4 debt 6
    // — one-way: writes emit the new key only).
    healStoredStageAuthorship(doc);
    shedStoredStagePressWords(doc);
    const block = benchBlockOf(doc);
    if (body["stages"] === undefined) {
        return {
            draft_id: draftId,
            session,
            rev: block.rev,
            intent: doc["intent"],
            stages: doc["stages"],
            created: false,
        };
    }
    const expect = body["expect_rev"];
    if (typeof expect !== "number") {
        throw new RemoteError("bench/cas-conflict", "expect_rev is required (the CAS law)", { current_rev: block.rev });
    }
    if (expect !== block.rev) {
        throw new RemoteError("bench/cas-conflict", "bench moved: rev is " + block.rev + ", caller held " + expect, { current_rev: block.rev, expect_rev: expect });
    }
    const before = stagesOf(doc);
    // THE OVERWRITE LAW (2026-09-15 — a compose agent wiped a live
    // image card with a wholesale load): replacing a NON-EMPTY bench
    // is a destructive act and must say so. expect_rev proves the
    // caller read the bench, not that the user agreed to lose it —
    // pass overwrite: true to confirm (flow landings and the
    // gallery's draft-click already do; the undo log still records
    // stages_before either way).
    if (before.length > 0 && body["overwrite"] !== true) {
        throw new RemoteError("bench/overwrite-required", "bench holds " + before.length + " stage(s) at rev " + block.rev +
            " — a wholesale load would discard them; confirm with overwrite: true, " +
            "or grow the bench with add_stage / patch, or undo if this was a mistake", { current_rev: block.rev, stages: before.length });
    }
    // (the no-leak law: admit on the LOCAL normalized list, assign to
    // the cached doc only after the gates pass.)
    const staged = normalizeStages(body["stages"], author);
    // THE JUDGED VIEW IS THE STORED VIEW (the bench audit's gap 11,
    // 2026-10-10): this arm judged the RAW bodies and stored the
    // normalized rows — the unwrap, the media heal and the self-naming
    // strip all landed AFTER the judgment, so a body the normalizer
    // would have healed could still be refused. The rows are shaped
    // first, then judged — the order add uses.
    admitStages(admit, staged);
    // THE STAGE MEMORY LAW (2026-09-20, the operator's catch: "why
    // does it never track history?"): a stage's OUTPUT MEMORY — its
    // landed result and archived history — belongs to the STAGE'S
    // IDENTITY, not to the doc revision it happened to land in. A
    // wholesale load rebuilding the bench with the SAME stage ids
    // (a chat agent re-loading the card the operator is iterating
    // on) CARRIES the memory forward: result, runStatus, history,
    // resultParams ride from the outgoing row onto the incoming row
    // of the same id. A genuinely new stage id starts clean. The
    // bench is composed state; the gallery is the stage's own.
    // THE LOAD ARM'S CARRY LIST (the contract's, benchStage.ts): a
    // wholesale load onto the SAME stage ids carries the memory the
    // bench itself earned — the stage's own result/status/history/
    // resultParams. Named in the contract beside the birth strip (the
    // two are complements: birth STRIPS, load CARRIES) so the two arms
    // can never be edited apart.
    const MEMORY_KEYS = LOAD_CARRY_KEYS;
    for (const row of staged) {
        const prev = before.find((b) => b["id"] === row["id"]);
        if (prev === undefined)
            continue;
        for (const key of MEMORY_KEYS) {
            // THE EXPLICIT-NULL CLEAR (D1, the restore-preview recurrence
            // audit 2026-10-31,
            // dev_docs/audits/journey/2026-10-31-restore-preview-recurrence.md
            // F1): a posted row that STATES a memory key as null is a
            // CLEAR, not silence — the key is deleted here so the doc
            // never stores a null (the patch door's own RFC 7386 merge
            // law, remote.ts:1146 — one null law, both transports) and
            // the fill below never reads the stated null as "absent = fill
            // me". The cured restore (bench-load.ts's bench_snapshot arm)
            // posts result: null on the rows whose truth restore leaves
            // preview-less; against a stripped-ABSENT post this carry
            // re-attached the doc's own cross-stamp fossil on every
            // reload-from-history — the reservoir, proven live through
            // these doors (the audit's R1). An ABSENT key still carries:
            // absence means the poster is silent, and the stage memory
            // law above (the 108-test carry set) keeps its fill law.
            if (row[key] === null) {
                delete row[key];
                continue;
            }
            if (prev[key] !== undefined && row[key] === undefined) {
                // THE TRAIL HEAL AT CARRY (trail-defect-hunt §6): a memory
                // carry of history passes through the one-row-per-run dedup —
                // a pre-law duplicated trail (the operator's re-add wound,
                // one run under two url spellings) never fossilises forward
                // through load.
                row[key] = key === "history" && Array.isArray(prev[key])
                    ? trailDedupe(prev[key])
                    : prev[key];
            }
        }
    }
    admitWiringList(staged, session);
    doc["stages"] = staged;
    syncIntent(doc, before, staged);
    if (typeof body["intent"] === "string")
        doc["intent"] = body["intent"];
    const entry = {
        author,
        kind: "load",
        summary: "load " + stagesOf(doc).length + " stages | " + staged.map(seedStateOf).join(" | "),
        inverse: { stages_before: before },
        rev: block.rev + 1,
        at: Math.floor(Date.now() / 1000),
    };
    block.rev = entry.rev;
    block.log.push(entry);
    doc["bench"] = block;
    await drafts.table("docs").put(draftId, {
        updated_at: Math.floor(Date.now() / 1000),
        doc: doc,
    });
    return {
        draft_id: draftId,
        session,
        rev: block.rev,
        intent: doc["intent"],
        stages: doc["stages"],
        created: false,
    };
}
/** get — one session's bench block as the served row. */
export function getBench(drafts, session) {
    if (!SESSION_RE.test(session)) {
        throw new RemoteError("bench/bad-session", "bad session key (want [A-Za-z0-9_-]{1,64})", {});
    }
    const draftId = benchIdOf(session);
    const rec = drafts.table("docs").get(draftId);
    if (rec === undefined) {
        throw new RemoteError("bench/not-found", "no such bench: " + session, {
            session,
        });
    }
    const doc = rec.doc;
    // THE STORED-ROWS COMPAT READER, SERVE HALF: rows persisted before
    // the authorship rename read back through the new key here (the
    // stored-rows law, CONTRACTS.md §4 debt 6 — one-way: writes emit
    // the new key only).
    healStoredStageAuthorship(doc);
    // THE STORED-ROWS PRESS-WORD READER HEAL (the same law — the seeds
    // reopen burn): a bench persisted before the store shed serves
    // shed, so the doc a card view opens carries only what a surface
    // can declare. One-way, like the authorship heal: writes emit the
    // shed bag only.
    shedStoredStagePressWords(doc);
    // THE SERVE-TIME CRIME GATE (2026-10-10, the operator's live
    // report: a bench doc born BEFORE the bench/self-wire law
    // persisted its crime and served silently until a run tripped a
    // generic wall). Scoped NARROW, by design: the read path is
    // deliberately tolerant of loose-but-harmless shapes (junk cells
    // and dead wires are refused with precise voices at the run door
    // and at the next write door; the patch-tolerance laws pin that
    // they serve). ONE crime is refused HERE, and it is the one that
    // composes degenerately with no other voice: a SELF-WIRE, which is
    // a cycle, and which the run's generic no-FromStage message hid.
    //
    // (2026-10-11, the wire audit: the comment above used to claim
    // this gate also refused a wire to a DEAD STAGE. It never did, and
    // the code below says why it must not — crafted-undo docs may hold
    // one legitimately between mutations, and serve must not brick the
    // bench a fix needs to open. The law was correct and the comment
    // was the thing that drifted; a reader auditing against the prose
    // would have gone looking for a check that does not exist.)
    //
    // Whatever wrote the doc — an older door, a hand edit — the store
    // is held at read for that one crime.
    if (Array.isArray(doc["stages"])) {
        for (const st of doc["stages"]) {
            if (typeof st !== "object" || st === null)
                continue;
            const row = st;
            const id = typeof row["id"] === "string" ? row["id"] : undefined;
            const ins = row["inputs"];
            if (typeof ins !== "object" || ins === null || Array.isArray(ins))
                continue;
            for (const [chan, ref] of Object.entries(ins)) {
                const rr = ref;
                if (typeof rr !== "object" || rr === null || typeof rr["stage"] !== "string")
                    continue;
                const up = rr["stage"];
                if (id !== undefined && up === id) {
                    throw new RemoteError("bench/self-wire", "input '" + chan + "' wires its own stage '" + id + "' — a cycle composes nothing. " +
                        "This wire predates the bench door's self-wire law and persisted; clear it (rewire the input with no source, or wire a real prior stage).", { session, stage: id, input: chan });
                }
                // A wire to a stage NOT on the bench (its source removed
                // later, or a crafted-log doc) stays the write doors' and
                // the run door's voice — crafted-undo docs may hold one
                // legitimately between mutations (bench-undo's inverse
                // table); serve must not brick the bench a fix needs to
                // open.
            }
        }
    }
    const block = benchBlockOf(doc);
    return {
        draft_id: draftId,
        session,
        rev: block.rev,
        intent: doc["intent"],
        stages: doc["stages"],
        // THE INCARNATION rides the served row (W-3 / F3-11) — the
        // construct join reads it off this face; absent stays absent.
        ...(typeof doc["epoch"] === "string" && doc["epoch"] !== "" ? { epoch: doc["epoch"] } : {}),
        log: block.log.map((e) => ({
            rev: e.rev,
            at: e.at,
            author: e.author,
            kind: e.kind,
            ...(e.stage !== undefined ? { stage: e.stage } : {}),
            ...(e.summary !== undefined ? { summary: e.summary } : {}),
            ...(e.reverted !== undefined ? { reverted: e.reverted } : {}),
        })),
    };
}
// ── the mutation arms (REBUILD-4: patch/add_stage/remove_stage/
//    rewire/undo — re-homed from the bench door, HTTP vocabulary
//    dead) ──────────────────────────────────────────────────────
/** THE PERSISTED LANDING STAMP (F3 D3-04 option c, the status-truth
 *  cure map §2): every write seat that authors or re-settles a stage
 *  row stamps `compiled_at` (epoch ms) on the row — the one true
 *  per-row settle signal. The press face's rev-confirm catches only a
 *  rev that MOVED between the snapshot read and the press; the
 *  mint-then-press leg (one write, one read, the rev already still)
 *  had no signal anywhere (the s_89/s_90 burn). The stamp is row
 *  METADATA, never params: the admission never
 *  judges it, the diff never voices it, and undo never writes it
 *  (patch-undo restores params only and leaves the forward write's
 *  stamp; remove-undo reinserts the recorded row with the stamp it
 *  carried — an undo is itself a rev-bumping write, so the
 *  undo-then-press leg belongs to the rev-confirm, not to the
 *  stamp). A row with no stamp (a pre-law doc, a foreign
 *  restore) admits nothing at the press — no false warning invented
 *  from absence. */
function stampCompiledAt(row) {
    row["compiled_at"] = Date.now();
}
/** THE SEED BIRTH, ONE WRITER (the one-seat audit, 2026-10-31): the
 *  load-shape materialization every non-ensure creating arm shares —
 *  loadBench's first-mutation birth AND the read path's
 *  read-through (getBenchSeeded). Walks the seed-ancestor walk; the
 *  first ancestor with a bench doc copies WHOLE forward (rows
 *  verbatim, live run states normalized, the seed entry stamped rev
 *  0 — a rev-1 birth would CAS-conflict the first touch's own
 *  expect_rev: 0). Keeps the LOAD shape: status "draft". Returns
 *  undefined when no ancestor owns a doc (the caller keeps its own
 *  birth law). Never called for a doc that already exists. */
async function materializeSeedBirth(drafts, session, lineage, author) {
    if (!SESSION_RE.test(session))
        return undefined;
    const seed = findSeedAncestor(drafts, lineage);
    if (seed === undefined)
        return undefined;
    const draftId = benchIdOf(session);
    const inherited = seedStagesFrom(seed.parentDoc);
    admitWiringList(inherited, session);
    const bornAt = Math.floor(Date.now() / 1000);
    const seedEntry = {
        rev: 0,
        at: bornAt,
        author,
        kind: "seed",
        summary: "inherited bench from generation " + seed.ancestor + " | " + inherited.length + " stages",
        stage: seed.ancestor,
    };
    const doc0 = {
        draft_id: draftId,
        status: "draft",
        createdAt: bornAt,
        completedAt: null,
        intent: "",
        stages: inherited,
        bench: { rev: 0, log: [seedEntry] },
    };
    await drafts.table("docs").put(draftId, {
        updated_at: bornAt,
        doc: doc0,
    });
    return drafts.table("docs").get(draftId);
}
/** get, seeded — THE READ-PATH INHERITANCE (the one-seat audit's
 *  tab-first ordering, 2026-10-31: `bench/get` refused not-found and
 *  subscribe served ZERO, so the tab's first frame after a reload
 *  was empty until a write — the operator reopens and sees nothing,
 *  the app-broken-under-green-walls face of the split). On a missing
 *  bench whose lineage resolves to an ancestor with state, this
 *  materializes the SAME seed birth the write doors use
 *  (materializeSeedBirth — one shape, both seats) and serves it; the
 *  change wire wakes on the put and every later read is the plain
 *  get. Scoped to `session-` keys: a non-generation caller key is a
 *  delegated lane the doors RE-SEAT or refuse — it never materializes
 *  its own doc (that would rebuild the split this audit closed).
 *  No lineage or no ancestor state → the caller's own not-found
 *  (the genuinely fresh conversation's law, byte-identical). */
export async function getBenchSeeded(drafts, session, lineage) {
    if (lineage !== undefined &&
        lineage.length > 0 &&
        session.startsWith("session-")) {
        const seeded = await materializeSeedBirth(drafts, session, lineage, "user");
        if (seeded !== undefined)
            return getBench(drafts, session);
    }
    return getBench(drafts, session);
}
async function loadBench(drafts, session, birth) {
    if (!SESSION_RE.test(session)) {
        throw new RemoteError("bench/bad-session", "bad session key (want [A-Za-z0-9_-]{1,64})", {});
    }
    const draftId = benchIdOf(session);
    let rec = drafts.table("docs").get(draftId);
    if (rec === undefined) {
        // THE LOAD-PATH INHERITANCE (the one-seat audit's depth BLOCKER,
        // 2026-10-31: the landed inheritance covered only ensureBench's
        // pure touch — every mutation door births through loadBench, so
        // the operator's GUI-first-touch on a seeded child (subscribe →
        // empty → add_stage) birthed the empty doc and defeated the
        // inheritance permanently, and stated-rev first writes never saw
        // it). The birth walks the SAME seed-ancestor walk as ensure's
        // pure touch (findSeedAncestor + seedStagesFrom — the two births
        // can never diverge) but keeps the LOAD shape: status "draft",
        // rev 0 (a rev-1 birth would CAS-conflict the first touch's own
        // expect_rev: 0), the seed entry stamped rev 0, author from the
        // calling door ("agent" when the door carries none — undo reads
        // author as a filter, not a writer). The read path (getBench)
        // never births — a missing bench still refuses bench/not-found,
        // so subscribe → empty stays empty and the first WRITE inherits.
        // Restore is exempt by construction: it loads through ensure
        // WITH stages + overwrite (bench-load.ts), which names its own
        // load explicitly and never reaches this birth.
        const lineage = birth?.lineage;
        if (lineage !== undefined && lineage.length > 0) {
            const recSeed = await materializeSeedBirth(drafts, session, lineage, birth?.author ?? "agent");
            if (recSeed !== undefined) {
                rec = recSeed;
            }
        }
    }
    if (rec === undefined) {
        // THE BIRTH (stroke 46g, the operator's "is this a forever fix?"):
        // a conversation's bench is born at its FIRST write — never a
        // refusal. rev 0, empty stages, the session's own id.
        // THE BIRTH CARRIES EVERY REQUIRED KEY (the typed-seam audit,
        // 2026-10-15): DraftDocSchema requires status, createdAt and
        // completedAt, and this literal left all three to a cast — so a
        // reader that validated the record would have refused the estate's
        // own first bench. The birth is a DRAFT: status "draft", created
        // now, completed null.
        const born = Math.floor(Date.now() / 1000);
        const doc0 = {
            draft_id: draftId,
            status: "draft",
            createdAt: born,
            completedAt: null,
            intent: "",
            stages: [],
            bench: { rev: 0, log: [] },
        };
        await drafts.table("docs").put(draftId, {
            updated_at: born,
            doc: doc0,
        });
        rec = drafts.table("docs").get(draftId);
        if (rec === undefined) {
            throw new RemoteError("bench/not-found", "could not birth bench: " + session, { session });
        }
    }
    const doc = rec.doc;
    // THE STORED-ROWS COMPAT READER, LOAD HALF (the same law as the
    // serve arm below): every mutation door births through loadBench,
    // so stored rows heal at the one deserialize point they share.
    healStoredStageAuthorship(doc);
    // the press words shed at the same one point (the seeds reopen
    // burn) — no mutation door judges or trails a word a row cannot
    // keep.
    shedStoredStagePressWords(doc);
    return { draftId, doc, block: benchBlockOf(doc) };
}
/** The CAS law, one voice (missing expect_rev refuses too). */
function casCheck(block, expect, session) {
    if (typeof expect !== "number") {
        throw new RemoteError("bench/cas-conflict", "expect_rev is required (the CAS law)", { current_rev: block.rev });
    }
    if (expect !== block.rev) {
        throw new RemoteError("bench/cas-conflict", "bench " +
            session +
            " moved: rev is " +
            block.rev +
            ", caller held " +
            expect, { current_rev: block.rev, expect_rev: expect });
    }
    return block.rev;
}
/** Append one entry + persist; returns the new rev. */
async function appendAndSave(drafts, loaded, entry) {
    const full = {
        ...entry,
        rev: loaded.block.rev + 1,
        at: Math.floor(Date.now() / 1000),
    };
    loaded.block.rev = full.rev;
    loaded.block.log.push(full);
    loaded.doc["bench"] = loaded.block;
    await drafts.table("docs").put(loaded.draftId, {
        updated_at: Math.floor(Date.now() / 1000),
        doc: loaded.doc,
    });
    return full.rev;
}
function stageRow(doc, stageId) {
    // Schema law (see stagesOf): the projection keeps only record
    // rows — a junk row in the stored doc never crashes the find.
    const stages = stagesOf(doc);
    return stages.find((st) => st["id"] === stageId) ?? null;
}
const PATCH_KEYS = ["stage", "params", "result", "runStatus", "expect_rev", "author"];
/** patch — params merge with CAS + log. THE ONE OUTCOME DOOR
 *  (the telemetry law's other half, 2026-10-08): run outcomes ride
 *  drafts/patch — the archive's door, the poll's door. This verb
 *  authors PARAMS only (the construct tool's patch grammar is
 *  {stage, params}; the tab's outcome observer writes through the
 *  drafts door). The old result/runStatus arms wrote ARCHIVE-LESS —
 *  a landing here destroyed the previous result with no supersede —
 *  under the old every-write-bumps law, so every outcome here also
 *  ticked the rev. Outcomes refuse with the redirect voice. */
export async function patchBench(drafts, session, body, admit, migrate, reseat, lineage) {
    refuseUnknown(body, PATCH_KEYS);
    if ("result" in body || "runStatus" in body) {
        throw new RemoteError("bench/bad-body", "run outcomes ride the drafts/patch door (result/runStatus refused on the bench verb — it authors params only)", {});
    }
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    casCheck(loaded.block, body["expect_rev"], session);
    const stageId = body["stage"];
    if (typeof stageId !== "string") {
        throw new RemoteError("bench/bad-body", "stage is required", {});
    }
    const st = stageRow(loaded.doc, stageId);
    if (st === null) {
        throw new RemoteError("bench/stage-not-found", "stage not found: " + stageId, { session, stage: stageId });
    }
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const before = {};
    const added = [];
    let paramsChanged = false;
    let staleCleared = false;
    let diffLines = [];
    // THE FAMILY RESEAT'S RECEIPT, hoisted (the row below rides it; the
    // reseat itself runs inside the params arm above).
    let reseatDropped;
    const paramsIn = wireParams(body["params"]);
    if (paramsIn !== undefined) {
        if (!isRecord(paramsIn)) {
            throw new RemoteError("bench/bad-body", "params must be an object", {});
        }
        // THE HOST-PATH CURRENCY WALK (every write transport, 2026-11-28):
        // the bench verb's patch buys what drafts/patch always bought —
        // before the admission below judges, so the judged view is the
        // stored view (the same order the drafts door runs).
        const bought = await buyHostPaths(paramsIn);
        // THE MERGE IS A COPY (2026-09-15, the no-leak law): the merged
        // view is a NEW object — a refused admission must not leave the
        // patch's writes on the domain's cached doc (the live record is
        // assigned only after every gate passes).
        const cur = isRecord(st["params"])
            ? { ...st["params"] }
            : {};
        // THE STALENESS CAPTURE (the silent no-op cure, session
        // 90a0b920's warm fire): the pre-patch params, canonically
        // spelled — if the stored view differs, the stage's run memory
        // is a lie (it describes a run of params that no longer exist)
        // and the skip-done law must not skip what changed.
        const beforeCanonical = canonicalParams(cur);
        // D-22: the diff's "before" is the VALUES, not the canonical
        // spelling — the answer must name "seed 46601 → 46602", so the
        // pre-patch view is kept whole (params are JSON; a structural
        // clone is the exact copy).
        const prePatch = structuredClone(cur);
        for (const k of Object.keys(bought)) {
            if (Object.prototype.hasOwnProperty.call(cur, k))
                before[k] = cur[k];
            else
                added.push(k);
            // THE NULL-UNSET ARM (2026-09-24, commission 033's gap: "patch
            // can't unset a param — a lane switch forced remove_stage +
            // add_stage where one clear-semantics patch would do"). The
            // drafts door has ALWAYS deleted null keys (JSON Merge Patch
            // law, draft.ts's own doc: "null params values ride VERBATIM —
            // the door's JSON Merge Patch arm deletes those keys"); this
            // door landed them as literal nulls instead — a key that could
            // never be cleared, only overwritten. Null now deletes here
            // too: one law, two doors. The inverse restores from
            // params_before, so undo resurrects a deleted key.
            const v = bought[k];
            if (v === null)
                delete cur[k];
            else
                cur[k] = mergeParamValue(cur[k], v);
        }
        // admission on the MERGED view (the row's card + the params the
        // NEXT run would compose — a patch that lands poison is as bad
        // as an add that lands it). NO RESTORED MARK RIDES (the audit's
        // GAP 3): the restored carve is LOAD-TIME grace — "the archive
        // loads; the run teaches" — and forwarding it here made the
        // grace sticky: a restored row patched under restore law
        // FOREVER, so a human actively editing a pre-law row never met
        // today's law. A patch is a live compose act; it judges with
        // the DECL the next run will compose from.
        // THE REAL WALK, NOT DICT MEMBERSHIP (journey-closure B5,
        // 2026-10-17): the injected admission carries the family judge
        // (remote.ts familyAdmissionOf → the registry's
        // admitStageFamily → an optional card CardDefinition.admitFamily
        // clause). RETIRED AS A LIVE JUDGE 2026-11-15: h3-timeline's t4r
        // inject-keys face died when the t4r render arm gained the post
        // chain — every finish key fires on every lane, so no card
        // declares a family clause and this seat is an honest no-op. The
        // machinery stands for a genuine future family clause and still
        // refuses HERE with the run door's own voice (bench/family-refusal)
        // when one exists.
        // A JUDGE, NOT A GUARD (the operator's no-blocker ruling,
        // CONTRACTS.md §4-17): the verdict refuses the write; the
        // stored state, the loads and the restore carve keep their own
        // law. Cards with no family contract pass untouched (the
        // optional face absent = no-op).
        // THE STORED ROW IS THE JUDGED ROW (the bench audit's gap 3,
        // 2026-10-10): the door judged the stripped view and stored the
        // raw one, so a doc written by patch held a self-naming model
        // key that add/load never store — and the next door to read that
        // row (a group, an undo) judged a different object than the one
        // on disk. The merge strips before judging AND before storing:
        // one row, one view.
        // THE LANE MIGRATION (operator 2026-10-12, the stuck-switch
        // incident — live on :3088): the merge above is where a lane
        // switch assembles its view, and BEFORE this seat the switch
        // REFUSED itself — the prior lane's members (voice on
        // CustomVoice) ride the merged view, the new lane's surface
        // (VoiceDesign) does not take them, and the admission refused
        // "drop it or switch lane" while the form HIDES the row on the
        // new lane: the named cure unclickable, the switch unlandable,
        // the studio wedged between "the studio shows your edit; the
        // bench does not". The registry drops the stale carry here —
        // BEFORE the strip, the admission, and the store, so the row
        // that lands is the row the next run composes (one view, every
        // seat). The undo contract: undoing the switch restores the
        // axes, not the dropped members — the author re-picks on the
        // lane they return to.
        const migrated = migrate !== undefined && isRecord(st["params"])
            ? migrate(typeof st["card"] === "string" ? st["card"] : "", cur, st["params"])
            : cur;
        // THE FAMILY RESEAT (the ERROR g/h cure, 2026-11-08): the flip's
        // own writer, BEFORE the strip, the admission, and the store —
        // the lane-migration law's own spelling on the family axis. An
        // arrival that flips the derived family (a keyframe pin over a
        // carried-stamp doc) strands the stamps it carried from the old
        // lane; the reseat drops them here so the row that lands is the
        // row the next run composes (one view, every seat) — never a
        // stored doc refusing later. The judge keeps its teeth: a doc
        // ASSEMBLED family-dead with no reseatable strand (the reseat
        // already ran; keys still standing) still refuses at
        // admitStage below. The undo contract is the migration's own:
        // undoing the patch restores the patched keys, not the dropped
        // carry — the author re-picks on the lane they land on.
        const reseated = reseat !== undefined && typeof st["card"] === "string"
            ? reseat(st["card"], migrated, isRecord(st["params"]) ? st["params"] : {})
            : null;
        if (reseated !== null && reseated.dropped.length > 0)
            reseatDropped = reseated.dropped;
        const view = reseated === null ? migrated : reseated.params;
        const stored = strippedForAdmission(typeof st["card"] === "string" ? st["card"] : "", view);
        // THE COMPOUND IS JUDGED BY ITS MEMBERS HERE TOO (the walls
        // audit, 2026-09-28, found this LIVE: patching a stage that
        // belongs to a compound judged the COMPOUND ROW as a whole, and
        // the literal "group" — a card no model board knows — reached the
        // board and refused the operator's own patch. A group's patch
        // is a patch of a MEMBER, so the members cross the door and the
        // compound never does.)
        if (st["card"] === GROUP_CARD && Array.isArray(st["children"])) {
            admitRestored(admit, st, isRecord(st["params"]) ? st["params"] : {});
        }
        else {
            admitStage(admit, st["card"], stored, undefined);
        }
        // THE WIRING ADMISSION (phantom-wire cure): a params patch can
        // orphan a spell (drop the $image binding while the wire stays)
        // or strand a wire (introduce $image with no channel) — the
        // merged pair admits together, exactly as the run consumes them.
        admitWiring(st, stored, isRecord(st["inputs"]) ? st["inputs"] : {}, 
        // (the domain schema pins stages[].id: string with
        // backup-and-skip at read — a nullish id never reaches here)
        stagesOf(loaded.doc).map((r) => String(r["id"])), stageId, session, 
        // THE UN-WEDGE LAW at the patch seat: patch touches params,
        // never inputs — a pre-broken input ref (already dead before
        // this patch) tolerates so the row's OTHER knobs stay
        // editable; the merged params×inputs law still judges what
        // the patch itself can create (an orphaned spell refuses).
        toleratedByRow([st], liveIdsOf(stagesOf(loaded.doc))).get(stageId));
        st["params"] = stored;
        // D3-04 (c): a landed patch re-settles the row — the stamp says
        // the projection this row describes was judged NOW (the undo
        // inverse below restores params only; the stamp is metadata and
        // stays the write's own).
        stampCompiledAt(st);
        // THE STALENESS ARM (the silent no-op cure): a params change
        // invalidates the stage's TERMINAL run memory — the done mark
        // described the PREVIOUS params, and the skip-done law (bench
        // order, Run All's own law) skipped the patched stage while the
        // flow answered [done] with nothing minted. The agent burned
        // twelve calls diagnosing the no-op. Clearing runStatus here is
        // the door maintaining coherence, never a caller outcome write
        // (the refusal above governs the CALLER's runStatus key); the
        // result row keeps the last artifact for the enrichment read.
        // THE LIVE-WORD CARVE-OUT (the play→stop burn, 2026-11-18): a
        // LIVE word (running/queued/… — isLiveRunStatus) is the run
        // OBSERVER's until settle, not run memory about the params. An
        // authoring patch mid-run (the chat lane refining params while
        // the engine renders) erased it with the same delete, the
        // stream pushed the cleared row, and the tile's stop face died
        // back to play — the observer re-stamps only when the progress
        // fold moves, so an eventless tail stayed play-faced for the
        // whole run. Live words survive the patch; the observer's
        // terminal delivery owns the settle.
        paramsChanged = canonicalParams(stored) !== beforeCanonical;
        if (paramsChanged && typeof st["runStatus"] === "string" && st["runStatus"] !== ""
            && !isLiveRunStatus(st["runStatus"])) {
            delete st["runStatus"];
            staleCleared = true;
        }
        // D-22: the answer owns the change truth. The diff walks ONLY
        // the keys the caller wrote (derived moves — migration, reseat,
        // strip — are the door's own law, voiced by their own fields);
        // a key written back as its stored value contributes no line.
        diffLines = diffParams(prePatch, stored, paramsIn);
    }
    if (paramsIn === undefined) {
        throw new RemoteError("bench/bad-body", "nothing to patch (params)", {});
    }
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "patch",
        stage: stageId,
        summary: "patch " + Object.keys(paramsIn).sort().join(","),
        inverse: { stage: stageId, params_before: before, params_added: added },
    });
    return {
        draft_id: loaded.draftId,
        session,
        rev: newRev,
        stage: stageId,
        patched: Object.keys(paramsIn).sort(),
        ...(reseatDropped !== undefined ? { dropped: reseatDropped } : {}),
        ...(staleCleared ? { stale: true } : {}),
        changed: paramsChanged,
        diff: diffLines,
    };
}
/** THE ELEMENT MERGE (defect board D-23, 2026-11-10): a partial
 *  `edit[0]` patch replaced the whole array element — `carry`,
 *  `keep_audio` and the bag's `seed` vanished from the stored bag
 *  while the tool's own description said "merge onto the stage".
 *  Record arrays (the bench's bags — edit[], calls[], every lane's
 *  one-element array of knobs) now merge ELEMENT-WISE: the arrival
 *  merges onto the stored element under the same law as the top
 *  level (null deletes a key, a stated key wins, an unstated key
 *  carries). Anything else — scalar arrays, shape-mismatched
 *  arrays, plain values — rides VERBATIM: array-of-records is the
 *  only shape whose silent loss ever burned a press, and inventing
 *  merge semantics for lists (index-less unions) is a silent error
 *  in the other direction. */
export function mergeParamValue(stored, arrival) {
    if (!Array.isArray(stored) || !Array.isArray(arrival))
        return arrival;
    const allRecords = (xs) => xs.every((x) => x !== null && typeof x === "object" && !Array.isArray(x));
    if (!allRecords(stored) || !allRecords(arrival))
        return arrival;
    const merged = stored.slice();
    for (let i = 0; i < arrival.length; i++) {
        const slot = merged[i];
        merged[i] = slot !== null && typeof slot === "object" && !Array.isArray(slot)
            ? mergeRecord(slot, arrival[i])
            : arrival[i];
    }
    return merged;
}
/** One record onto another, the patch law spelled recursively:
 *  null deletes, a stated key wins, an unstated key carries. */
function mergeRecord(base, arrival) {
    const out = { ...base };
    for (const k of Object.keys(arrival)) {
        const v = arrival[k];
        if (v === null)
            delete out[k];
        else if (out[k] !== null && typeof out[k] === "object" && !Array.isArray(out[k]) &&
            v !== null && typeof v === "object" && !Array.isArray(v)) {
            out[k] = mergeRecord(out[k], v);
        }
        else if (Array.isArray(out[k]) && Array.isArray(v)) {
            out[k] = mergeParamValue(out[k], v);
        }
        else {
            out[k] = v;
        }
    }
    return out;
}
/** The diff's one-line spellings — leaf paths with before → after
 *  (D-22): "seed 46601 → 46602", "ref_mods removed", the nested
 *  "edit[0].denoise 0.32 → 0.33", and the carry note that makes an
 *  element merge legible ("edit[0]: carry, keep_audio, seed
 *  carried"). Long values are spelled as their JSON, trimmed. */
export function diffParams(pre, post, wrote) {
    const spell = (v) => {
        const s = typeof v === "string" ? v : JSON.stringify(v) ?? String(v);
        return s.length > 60 ? s.slice(0, 57) + "…" : s;
    };
    const lines = [];
    const walk = (path, a, b) => {
        if (JSON.stringify(a) === JSON.stringify(b))
            return;
        if (b === undefined) {
            lines.push(`${path} removed`);
            return;
        }
        if (a === undefined) {
            lines.push(`${path} = ${spell(b)}`);
            return;
        }
        const aRec = a !== null && typeof a === "object" && !Array.isArray(a);
        const bRec = b !== null && typeof b === "object" && !Array.isArray(b);
        if (aRec && bRec) {
            const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
            for (const k of keys)
                walk(`${path}.${k}`, a[k], b[k]);
            return;
        }
        if (Array.isArray(a) && Array.isArray(b)) {
            const n = Math.max(a.length, b.length);
            for (let i = 0; i < n; i++)
                walk(`${path}[${i}]`, a[i], b[i]);
            return;
        }
        lines.push(`${path} ${spell(a)} → ${spell(b)}`);
    };
    for (const k of Object.keys(wrote).sort()) {
        walk(k, pre[k], post[k]);
        // D-23's receipt: an element merge that CARRIED unstated keys
        // says which — the carry is the write the caller did not make.
        const pv = pre[k];
        const wv = wrote[k];
        if (Array.isArray(pv) && Array.isArray(wv)) {
            for (let i = 0; i < wv.length && i < pv.length; i++) {
                const el = wv[i];
                if (el === null || typeof el !== "object" || Array.isArray(el))
                    continue;
                const slot = pv[i];
                if (slot === null || typeof slot !== "object" || Array.isArray(slot))
                    continue;
                const carried = Object.keys(slot)
                    .filter((ck) => !(ck in el));
                if (carried.length > 0)
                    lines.push(`${k}[${i}]: ${carried.join(", ")} carried (element merge)`);
            }
        }
    }
    return lines;
}
/** Canonical params spelling for the staleness compare — sorted
 * keys, recursively (a params view is a shallow record of scalars
 * and one-deep records; this spells both orders identically). */
export function canonicalParams(view) {
    const walk = (v) => {
        if (v !== null && typeof v === "object" && !Array.isArray(v)) {
            const out = {};
            for (const k of Object.keys(v).sort()) {
                out[k] = walk(v[k]);
            }
            return out;
        }
        return v;
    };
    return JSON.stringify(walk(view));
}
const ADD_KEYS = ["id", "card", "engine", "params", "inputs", "outputs", "expected", "expect_rev", "author", "nonce"];
/** The mint's idempotence key as the client states it: 1–64 chars
 *  of letters, digits, `_ . : -`. Anything else refuses loud — a
 *  nonce the door cannot compare is a nonce it must not store. */
const MINT_NONCE_RE = /^[A-Za-z0-9_.:-]{1,64}$/;
/** The row key a nonce-bearing mint stamps on the stored stage row
 *  (B15, benchgen's defect sheet, 2026-11-28: a mint whose answer
 *  outlived the client's bound landed anyway, and the retry minted a
 *  second twin). The key rides the stored row only — the run
 *  projection admits its own keys, so it never reaches a graph. */
const MINT_NONCE_KEY = "mint_nonce";
/** The nonce the add_stage body carries, or undefined when absent. */
function mintNonceOf(body) {
    const v = body["nonce"];
    if (v === undefined || v === null)
        return undefined;
    if (typeof v !== "string" || !MINT_NONCE_RE.test(v)) {
        throw new RemoteError("bench/bad-body", "nonce must be 1-64 chars of [A-Za-z0-9_.:-] (got " + JSON.stringify(v) +
            "); it is the mint's idempotence key — a retry that re-sends it gets the SAME stage id", {});
    }
    return v;
}
/** THE WIRE UNWRAP AT THE STORE SEAT (attempt-035's Probe B
 * receipt, 2026-09-24): the remote transport encodes free-form
 * arrays as `{item:[…]}` — the tool seat unwraps what IT sees, but
 * the encoded shape re-forms crossing the remote boundary and
 * storage held the wrap (the live bench read showed it verbatim).
 * Every params-bearing WRITE walks the unwrap — the doc stores
 * clean, reads and compose never see the poison, Probe B reads a
 * true array.
 *
 * THE FLAT-QVOICE PROMOTION rides the same seat (the F49 cure,
 * 2026-11-01): a flat `qvoice: "<path>"` press composes but the mods
 * surface chips only ARRAY-valued params — the take stored voiceless
 * in the studio's mods bar. The store seat promotes the flat
 * spelling into the bag the card's own refusal text names
 * (`qvoice: [{ qvoice, voice_strength }]`), so the chip renders and
 * toggles; compose reads either spelling. */
const wireParams = (v) => isRecord(v)
    ? promoteQvoiceBag(unwrapItemArrays(v))
    : v;
// ── THE HOST-PATH CURRENCY ARM (minor-a, 2026-11-12) ──────────────
// An author pasting a HOST-ABSOLUTE media path ("/home/…/foo.png")
// into a params slot left a row no reader could serve: the compose
// door wants uploads-door currency, the drilled-out card's preview
// (estateInputUrl) maps ONLY data/input/<name> to /v1/assets/inputs.
// The write seam buys the currency itself: copy the host file into
// the estate's data/input tree (the uploads rail's own root), rewrite
// the value to "data/input/<name>" — one truth for compose and
// preview. Judged per VALUE (any key, string or string-array), never
// per key name: absolute path + media extension + the file exists on
// host. Anything else rides VERBATIM — a missing file or non-media
// path is the compose door's refusal to make, not a new voice here.
//
// EVERY WRITE TRANSPORT (2026-11-28, the D11 source-photo row —
// ROADMAP L2370-rem): the arm lived in ONE door, drafts/patch, while
// the three authoring doors beside it — the bench verb's patch, the
// add-stage press, the add-stages batch — stored the same path raw.
// The run staged it (the engine walk reads any host file), so the
// operator pressed Run and the drill's source-photo badge built an
// <img src="/home/…"> the host answered 404. The walk rides all four
// doors now, BEFORE the shape normalizers and every admission judge
// (the judged view is the stored view), and this module is its one
// home: a params-bearing write that skips it is a row the next run
// composes and no browser can show.
/** Media extensions the currency arm boards (the uploads rail's
 *  any-media law: image / video / audio + the mesh pair). */
const CURRENCY_EXT = /\.(?:png|jpe?g|webp|mp4|webm|mov|mp3|wav|ogg|flac|glb|gltf)$/i;
/** The uploads tree's root — MELITE_REPO_ROOT override, else the
 *  source-relative repo root (mirrors resolveRepoRoot's law in
 *  @melite/comfyui-cordis/comfyui-config; a local mirror, not a
 *  cross-layer dependency). Exported for the currency wall's root-law
 *  arm: the no-override branch resolves from a module url, so the
 *  wall judges the hop law without writing into a real tree.
 *  @param moduleUrl the module whose repo is resolved (this module
 *  by default — src → drafts → estate → packages → repo, 4 hops).
 *  @returns the absolute path of the estate's data/input tree. */
export function inputTreeRoot(moduleUrl = import.meta.url) {
    const override = process.env["MELITE_REPO_ROOT"] ?? "";
    if (override !== "")
        return resolve(join(override, "data", "input"));
    const here = dirname(fileURLToPath(moduleUrl));
    return resolve(here, "..", "..", "..", "..", "data", "input");
}
/** One host-absolute media path → uploads-door currency. The one
 *  name = one file law rides: a taken name with identical bytes
 *  reuses the seat; different bytes take a hash-suffixed seat (the
 *  uploads door's SEG grammar judged on the basename).
 *  @param value the param value as authored.
 *  @returns the currency path, or the value verbatim when it is
 *  not a convertible host path. */
async function hostPathToCurrency(value) {
    // WINDOWS-PORTABILITY: a host-absolute path is isAbsolute, never
    // startsWith("/") — posix literals (/home/…/foo.png) and win32
    // drives (C:\…) both board; the stored currency stays posix
    // data/input/<name> on every lane (the preview door's grammar).
    if (!isAbsolute(value) || !CURRENCY_EXT.test(value))
        return value;
    const path = await import("node:path");
    const name = path.basename(value);
    if (name.includes("/") || name.includes("\\") || !segmentConfined(name))
        return value;
    const fs = await import("node:fs/promises");
    let bytes;
    try {
        bytes = await fs.readFile(value);
    }
    catch {
        return value; // not on host — the compose door's refusal owns it
    }
    const dir = inputTreeRoot();
    await fs.mkdir(dir, { recursive: true });
    let seat = name;
    try {
        const existing = await fs.readFile(path.join(dir, name));
        if (!existing.equals(bytes)) {
            const { createHash } = await import("node:crypto");
            const dot = name.lastIndexOf(".");
            const stem = dot === -1 ? name : name.slice(0, dot);
            const ext = dot === -1 ? "" : name.slice(dot);
            seat = `${stem}-${createHash("sha256").update(bytes).digest("hex").slice(0, 8)}${ext}`;
        }
    }
    catch {
        // seat free — the basename lands under its own name
    }
    await fs.writeFile(path.join(dir, seat), bytes);
    return `data/input/${seat}`;
}
/** The currency walk over a param value: strings convert, arrays of
 *  strings convert item-wise, every other shape rides untouched.
 *  @param v the authored param value.
 *  @returns the value with any host-absolute media paths bought
 *  into uploads-door currency. */
export async function currencyWalk(v) {
    if (typeof v === "string")
        return await hostPathToCurrency(v);
    if (Array.isArray(v) && v.every((x) => typeof x === "string")) {
        return await Promise.all(v.map((s) => hostPathToCurrency(s)));
    }
    return v;
}
/** The currency walk over a whole params record (a NEW record — the
 *  authored one is never mutated: the merge loops copy, the no-leak
 *  law). The door calls this after its container checks pass, so a
 *  record is all it ever sees.
 *  @param params the unwrapped params record as authored.
 *  @returns the record with every value walked. */
export async function buyHostPaths(params) {
    const out = {};
    for (const k of Object.keys(params))
        out[k] = await currencyWalk(params[k]);
    return out;
}
/** Admit one RESTORED stage state (the undo arms): the same seat,
 *  NO restored carve — the audit's GAP 6 caught the lie: the comment
 *  claimed no exemption while the call forwarded the very
 *  authorship string the load seat's carve matches, so an undo on a
 *  restored row judged nothing at all. Undo rewrites live-authored
 *  state; it is judged like any other write, with no authorship. A
 *  stage with no card row (an mcp or flow id) is not this seat's
 *  business. */
function admitRestored(admit, stage, params) {
    if (admit === undefined)
        return;
    const card = stage["card"];
    if (typeof card !== 'string' || card === '')
        return;
    // A RESTORED COMPOUND IS JUDGED BY ITS MEMBERS (the bench audit's
    // gap 9): the literal "group" card names nothing the model board
    // knows, so an undo that reinserted a group row (or a snapshot
    // restore) refused the bench's own state — an undo bricked by
    // what the group door had just built. The members cross the same
    // door they crossed when they were picked.
    if (card === GROUP_CARD && Array.isArray(stage["children"])) {
        for (const child of stage["children"]) {
            if (!isRecord(child))
                continue;
            admitRestored(admit, child, isRecord(child["params"]) ? child["params"] : {});
        }
        return;
    }
    // THE STRIPPED VIEW, LIKE EVERY OTHER SEAT (the bench audit's gap
    // 3, 2026-10-10): this arm judged the RAW row, so a restore of
    // {model: <own card>} — which normalizeBenchStage strips at store
    // and which add/patch admit through the stripped view — was
    // REFUSED here as an unknown model. One admission means one view:
    // the restored row is judged exactly as it would be written.
    admit(card, strippedForAdmission(card, params), undefined);
}
/** THE PRESS WORDS (the seeds reopen burn, 2026-11-25): the queue
 *  door's vocabulary, consumed at the press BEFORE any card composes
 *  (expandSeedSweep; CARD_ENVELOPE_KEYS — "never a card knob"). The
 *  write door's lane admission judges the LIFTED view, which sheds
 *  this class, so a write carrying it judged clean while the STORED
 *  row kept the raw bag — and the stored row is the card's reopen
 *  truth, where the mirror refuses every key the served surface does
 *  not declare. No model DECL declares any of these names, so the
 *  shed never eats a knob; `model` is not here — a family address is
 *  lawful row state (the family-address law) and rides verbatim. */
const PRESS_ONLY_ROW_WORDS = [
    "seeds", "press_key", "bench_stage_id", "draft_id", "test", "service",
    "yaml", "flow", "flow_inline",
];
/** The store's view of a params bag: the card's knobs and the lawful
 *  lane words only. Idempotent — a row already shed sheds to itself.
 *  @param params the bag as it arrived at a store or reader seat
 *  @returns a fresh record without the press words (the input is
 *  never mutated) */
export function shedPressWords(params) {
    const shed = { ...params };
    for (const word of PRESS_ONLY_ROW_WORDS)
        delete shed[word];
    return shed;
}
/** The judged view of a row's params — the view the doc will HOLD
 *  (2026-10-10, the write-seat audit's row 7): normalizeBenchStage
 *  strips a self-naming model at store, so every admission seat
 *  judges the STRIPPED copy or the door refuses what the run
 *  composes. One spelling, used by every seat that admits a row.
 *  The press words shed here too (the seeds reopen burn): the judged
 *  view and the stored row hold one bag — the write door never
 *  judges a word the row is not allowed to keep. */
export function strippedForAdmission(card, params) {
    const judged = { ...params };
    if (judged["model"] === card && !SELF_NAMED_FAMILIES.has(card)) {
        delete judged["model"];
    }
    return shedPressWords(judged);
}
function admitStage(admit, card, params, authorship = undefined) {
    if (admit === undefined)
        return;
    if (typeof card !== "string" || card === "")
        return;
    // A param-less row still names its card (2026-09-15: a stageless
    // add sailed past admission entirely) — admit the card against
    // empty params; the model check passes vacuous, the card check
    // still bites. Every caller hands this seat a record: the load and
    // birth arms pass normalizeStages' rows, whose params normalizeBenchStage
    // has already healed to {} when the doc carried anything else, and the
    // patch arm passes strippedForAdmission's own copy.
    admit(card, strippedForAdmission(card, params), authorship);
}
/** The compound row's card literal — the bench's own shape, never a
 *  declared card. Named once so every seat that must exempt a
 *  compound says the same word (the load arm below). */
const GROUP_CARD = "group";
/** Admission over a wholesale stage list (the load arm — every row
 *  passes the same door an add passes). Both callers hand it
 *  normalizeStages' own output, which keeps only records, so a row
 *  here is a record and the members of a compound are its own. */
function admitStages(admit, stages) {
    /* v8 ignore next -- every seat hands this walk an array: both
     * callers pass normalizeStages' own output (an array by
     * construction) and the compound re-entry rides its own
     * Array.isArray gate, so no door can pass junk here. */
    if (!Array.isArray(stages))
        return;
    for (const s of stages) {
        // THE FLOW-ID REFUSAL (operator 2026-11-14, FLOWS ARE
        // COMPOSITIONS OF CARDS: "THE CARD UI IS MEANT FOR CARDS ONLY,
        // NOT FOR FLOWS. THE BENCH OF CARDS REPRESENTS A FLOW"): a
        // `ref_flow` marker — the retired template landing that overwrote
        // the bench with one flow-named row (F60's "?" tile) — is a flow
        // id wearing a stage's shape. It refuses HERE, at the write door,
        // so every bench row is a card row (or a compound): a flow runs
        // through its own start door, and when a flow lands on the bench
        // it lands as its CARD stages, never a flow row. The check is
        // admission-independent — the shape is the crime, not the card.
        // (Undo's restore walk does not cross this door, by the un-wedge
        // line: a doc an older door wrote replays as history, and serve
        // stays tolerant for the same reason — the marker's cure is the
        // remove door, on the operator's eyes.)
        const refFlow = s["ref_flow"];
        if (typeof refFlow === "string" && refFlow !== "") {
            throw new RemoteError("bench/bad-body", "stage " + JSON.stringify(String(s["id"] ?? "?")) + ": '" + refFlow +
                "' is a flow, not a card — a flow id never lands as a bench row" +
                " (the bench holds cards; a flow runs through its own start door)." +
                " Stage the flow's cards, or drop the marker row.", {});
        }
        // THE COMPOUND IS NOT A CARD (the bench audit's gap 9,
        // 2026-10-10): groupBench writes a row whose card is the literal
        // "group" and whose members ride in `children` — so loading the
        // bench's own read-back asked the model board about a card that
        // does not exist ("no registered card definition"), and an undo
        // of such a load bricked on the bench's own prior state. The
        // compound is judged by its MEMBERS: the same door each member
        // crossed when it was picked (the compound-no-blind-spot law,
        // stated on the way back in). The recursion rides ABOVE the
        // admission guard so the ref_flow law above walks members with
        // or without a card seat (the compound is no hiding place).
        if (s["card"] === GROUP_CARD && Array.isArray(s["children"])) {
            admitStages(admit, s["children"]);
            continue;
        }
        if (admit === undefined)
            continue;
        admitStage(admit, s["card"], s["params"], stageAuthorshipOf(s));
    }
}
// ── THE WIRING ADMISSION (2026-09-15, the phantom-wire cure) ───────
// The bench's wiring vocabulary is the RUN's: `inputs` name channels,
// params bind them via `$channel` spells (rewriteSpells is the
// consumer — a string param starting with "$" IS a spell). Three
// construction violations used to land silent and starve compose at
// run time, far from the write that caused them:
//   a) a channel no param spells (dead wire — the agent's
//      inputs:{image:{stage,...}} with no $image anywhere);
//   b) a spell no channel binds (runs refuse at rewriteSpells);
//   c) an upstream stage id that is not on the bench (the mint
//      mints s_N; "stage-1" never existed).
// All three now refuse AT WRITE TIME, named.
/** Collect the `$channel` spell names a params body carries
 *  (rewriteSpells semantics verbatim: a string STARTING with "$" is
 *  one spell named slice(1) — "costs $5" is text, "$image" is a
 *  spell). */
function spellsOf(params, out = new Set()) {
    if (typeof params === "string") {
        if (params.startsWith("$"))
            out.add(params.slice(1));
    }
    else if (Array.isArray(params)) {
        for (const v of params)
            spellsOf(v, out);
    }
    else if (typeof params === "object" && params !== null) {
        for (const v of Object.values(params))
            spellsOf(v, out);
    }
    return out;
}
/** One wiring binding's declared shape: {stage, output} (FromStage),
 *  {initial} (the request's initial), or anything else (garbage —
 *  the run maps only these two). */
function wireUpstreamOf(ref) {
    if (typeof ref !== "object" || ref === null || Array.isArray(ref))
        return {};
    const r = ref;
    if (typeof r["stage"] === "string")
        return { stage: r["stage"] };
    if (typeof r["initial"] === "string")
        return { initial: true };
    return {};
}
/** The wiring admission over ONE row (params = the MERGED view the
 *  next run composes; inputs = the MERGED wiring; liveIds = the
 *  bench's stage ids after the write; selfId = the row's own id —
 *  self-wiring is a cycle, refused). Throws bench/* named. */
export function admitWiring(row, params, inputs, liveIds, selfId, session, tolerate) {
    const spells = spellsOf(params);
    for (const [chan, ref] of Object.entries(inputs)) {
        const up = wireUpstreamOf(ref);
        if (up.stage === undefined && up.initial !== true) {
            throw new RemoteError("bench/bad-wire", "input '" + chan + "' is neither {stage, output} nor {initial} — the run maps only those two shapes", { session, stage: selfId, input: chan });
        }
        if (up.stage !== undefined) {
            if (up.stage === selfId) {
                throw new RemoteError("bench/self-wire", "input '" + chan + "' wires its own stage '" + selfId + "' — a cycle composes nothing", { session, stage: selfId, input: chan });
            }
            // THE UN-WEDGE LAW (2026-10-10, the operator's wedge): this
            // refusal fires only for a dangle the VERB CREATES. A ref the
            // row already carried toward an ALREADY-DEAD stage (an
            // interleaved write birthed it; no door admits creating it)
            // passes through `tolerate` — the run door names it, and the
            // cure doors (rewire-clear, remove, clear) must never refuse
            // on the very state they cure. Creation still refuses LOUD.
            if (!liveIds.includes(up.stage) && !(tolerate !== undefined && tolerate.has(up.stage))) {
                throw new RemoteError("bench/wire-stage-not-found", "input '" + chan + "' wires stage '" + up.stage + "' — no such stage on the bench (live: " +
                    (liveIds.join(", ") || "none") + ")", { session, stage: selfId, input: chan, live: liveIds });
            }
        }
        if (!spells.has(chan)) {
            throw new RemoteError("bench/dead-wire", "input '" + chan + "' is bound by no '$" + chan + "' spell in params — the wiring would feed nothing " +
                "(bind it, e.g. params: {image: \"$" + chan + "\"}, or drop the wire)", { session, stage: selfId, input: chan });
        }
    }
    // NOTE: the reverse (a $spell with no channel) is NOT a write-time
    // refusal — it is a legal INTERMEDIATE state (spell first, wire
    // second; the two-step construction). The run refuses a stray
    // spell LOUD at merge (rewriteSpells' own voice), so nothing is
    // silent either way.
}
/** Wiring admission over a wholesale stage list (the load arm —
 *  every row checks against the list it lands in). Both call sites
 *  pass normalizeStages() output — non-arrays collapse to [] there,
 *  non-record rows filter out, and every surviving row carries a
 *  string id plus record params/inputs (the coerce arms at
 *  normalizeStages) — so no re-defense here. */
/** The live ids of a stage list (group children included — they
 *  keep their stage ids under the compound). */
function liveIdsOf(stages) {
    const out = new Set();
    for (const r of stages) {
        out.add(String(r["id"] ?? ""));
        if (r["card"] === GROUP_CARD && Array.isArray(r["children"])) {
            for (const child of r["children"]) {
                if (isRecord(child))
                    out.add(String(child["id"] ?? ""));
            }
        }
    }
    return out;
}
/** The un-wedge law's tolerance table: for every row in the list
 *  being JUDGED, the upstreams it wires that are absent from the
 *  PRE-verb live set — refs the verb did not create (they were
 *  already dead, or ride a restored snapshot the log itself
 *  recorded) and must not be refused for. Keyed by row/child id.
 *
 *  The walk is over the JUDGED rows (not the pre rows): a verb
 *  like clear leaves no pre rows at all, and undo restores rows
 *  the pre state doesn't hold — the ref a row CARRIES is the
 *  thing to classify, against what was live before the verb. A
 *  ref newly introduced by a verb (rewire's `from`, a patch's
 *  spell changes) never rides this table: those seats build their
 *  tolerate sets from the PRE ROW's own inputs, so a fresh dead
 *  target stays strict. */
/** Exported for the drafts seat (audit S-S1): the un-wedge table is
 *  the same law at every author seat. */
export function toleratedByRow(stages, preLive) {
    const out = new Map();
    const rowOf = (r, id) => {
        const inputs = r["inputs"];
        if (!isRecord(inputs))
            return;
        for (const ref of Object.values(inputs)) {
            const up = wireUpstreamOf(ref);
            if (up.stage !== undefined && !preLive.has(up.stage)) {
                const set = out.get(id);
                if (set !== undefined)
                    set.add(up.stage);
                else
                    out.set(id, new Set([up.stage]));
            }
        }
    };
    for (const r of stages) {
        const id = String(r["id"] ?? "");
        rowOf(r, id);
        if (r["card"] === GROUP_CARD && Array.isArray(r["children"])) {
            for (const child of r["children"]) {
                if (isRecord(child))
                    rowOf(child, String(child["id"] ?? ""));
            }
        }
    }
    return out;
}
function admitWiringList(stages, session, tolerate) {
    // COERCED HERE (2026-10-10): a third caller — remove_stage's
    // survivor walk — feeds the LIVE doc list, whose rows predate the
    // normalize contract's guarantees whenever the doc predates it. A
    // row without record params/inputs judges over {} (vacuous pass),
    // never crashes the door; the normalized callers are unaffected.
    // (records themselves are the projection's guarantee — stagesOf
    // keeps only record rows and normalizeStages filters its own — so
    // no re-defense of record-ness here)
    const liveIds = stages
        .map((r) => String(r["id"] ?? ""));
    // THE UN-WEDGE TOLERANCE: the map (per row id) carries the refs
    // that pre-date the verb — the walk refuses only the danglings
    // THIS verb creates; refs already dead before it pass through
    // (the run door's voice — see admitWiring's tolerate law). Each
    // seat states its own base for toleratedByRow.
    const tolerateAll = tolerate;
    for (const r of stages) {
        // THE COMPOUND'S OWN WIRES ARE JUDGED (the bench audit's gap 7,
        // 2026-10-10): a compound row's inputs are {} by shape, so this
        // walk passed over it vacuously — a wire hidden INSIDE a group
        // survived a remove of the stage it pointed at, and ungroup then
        // spilled the phantom onto the flat bench with nothing left to
        // catch it. The walk descends: the compound is judged, and so is
        // every child, against the same live set.
        admitWiring(r, isRecord(r["params"]) ? r["params"] : {}, isRecord(r["inputs"]) ? r["inputs"] : {}, liveIds, String(r["id"] ?? ""), session, tolerateAll?.get(String(r["id"] ?? "")));
        if (r["card"] === GROUP_CARD && Array.isArray(r["children"])) {
            for (const child of r["children"]) {
                if (!isRecord(child))
                    continue;
                admitWiring(child, isRecord(child["params"]) ? child["params"] : {}, isRecord(child["inputs"]) ? child["inputs"] : {}, liveIds, String(child["id"] ?? ""), session, tolerateAll?.get(String(child["id"] ?? "")));
            }
        }
    }
}
/** add_stage — append a card stage with optional wiring (the
 *  runner's input convention rides the row). */
export async function addStageBench(drafts, session, body, admit, lineage, compose) {
    refuseUnknown(body, ADD_KEYS);
    const loadedForAdmit = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    // THE NONCE RETRY (B15): a retry that re-sends a nonce its own
    // earlier mint already landed gets that row's id and NOTHING is
    // written — judged BEFORE the CAS word, because the retry is a
    // read of "what did I mint", not a write: the bench it reads has
    // moved by exactly the mint it asks about. Only a LIVE row with
    // the stamped nonce answers; an archived row (or none) mints fresh.
    const nonce = mintNonceOf(body);
    if (nonce !== undefined) {
        const prior = stagesOf(loadedForAdmit.doc).find((r) => r[MINT_NONCE_KEY] === nonce && r["archived"] !== true);
        if (prior !== undefined) {
            return {
                draft_id: loadedForAdmit.draftId,
                session,
                rev: loadedForAdmit.block.rev,
                stage: String(prior["id"]),
                idempotent: true,
            };
        }
    }
    casCheck(loadedForAdmit.block, body["expect_rev"], session);
    // THE JUDGED VIEW IS THE STORED VIEW (the bench audit's gap 11,
    // 2026-10-10): this arm judged the RAW body and then stored the
    // normalized row — so the unwrap, the legacy-media heal and the
    // default overlay were applied AFTER the judgment, and the door
    // could refuse a row the normalizer would have healed (or admit one
    // it would have reshaped). The row is shaped FIRST, then judged —
    // the same order every other door uses.
    const cardForRow = body["card"];
    if (typeof cardForRow !== "string" || cardForRow === "") {
        throw new RemoteError("bench/bad-body", "card is required", {});
    }
    // THE ONE MINT, AND NOW IT IS ONE CALL (the identity audit's
    // finding C, 2026-10-11). This comment used to claim "there is one
    // producer of the value" directly above a function that called the
    // producer TWICE — once for the row handed to admission, once for
    // the row stored below. They agree today only because both read the
    // same unmutated doc; any future edit between them, or a change to
    // one formula, reopens the judged-vs-stored split this comment
    // claimed to have closed. The value is bound ONCE and both doors
    // read it, so the sentence is now true rather than aspirational.
    //
    // (See mintStageId for why the formula is max+1 and not the count.)
    const stageIdForAdmit = mintStageId(stagesOf(loadedForAdmit.doc), body);
    // A MALFORMED `inputs` CONTAINER REFUSES (the audit's fail-open).
    // `isRecord(...) ? ... : {}` treats a non-record `inputs` exactly
    // like an absent one: the caller is told the stage was added, no
    // wire is stored, and the loss surfaces much later as a missing
    // required param at run time. A bad BINDING already refuses
    // (bench/bad-wire) and rewire's non-record `from` already refuses
    // (bench/bad-body) — the container was the one shape that failed
    // open. The READ path stays tolerant on purpose (a doc already on
    // disk is not the caller's mistake, and the serve/run doors judge
    // it there); this is the door where the caller can still be told.
    const rawInputs = body["inputs"];
    if (rawInputs !== undefined && !isRecord(rawInputs)) {
        throw new RemoteError("bench/bad-body", "stage " + JSON.stringify(stageIdForAdmit) +
            ": inputs must be an object of channel → {stage, output} | {initial} (got " +
            typeof rawInputs +
            "); a wire that cannot be read is refused here, not dropped", {});
    }
    // A MALFORMED `params` CONTAINER REFUSES (the same fail-open the
    // `inputs` container closed above — commission 015, §6 finding 5):
    // `isRecord(...) ? ... : {}` treated a non-record `params` exactly
    // like an absent one, so the card's knobs wrapped in an array
    // minted a stage with EMPTY params instead of refusing. The patch
    // door has refused this shape since 2026-09-15 and the load door
    // refuses at its own row admission — one law, every write door.
    const rawParams = wireParams(body["params"]);
    if (rawParams !== undefined && !isRecord(rawParams)) {
        throw new RemoteError("bench/bad-body", "stage " + JSON.stringify(stageIdForAdmit) + ": params must be an object (got " +
            (Array.isArray(rawParams) ? "an array — the card's knobs, not a list of them" : typeof rawParams) +
            "); a wire that cannot be read is refused here, not dropped", {});
    }
    // THE HOST-PATH CURRENCY WALK (every write transport, 2026-11-28):
    // bought BEFORE the row is shaped and judged — the admission
    // below sees the currency the store keeps (the judged view is
    // the stored view, the same order the patch doors run).
    const params = isRecord(rawParams) ? await buyHostPaths(rawParams) : rawParams;
    const admitted = normalizeBenchStage({
        id: stageIdForAdmit,
        card: cardForRow,
        ...(typeof body["engine"] === "string" && body["engine"] !== "" ? { engine: body["engine"] } : {}),
        ...(params !== undefined ? { params } : {}),
        ...(isRecord(body["inputs"]) ? { inputs: body["inputs"] } : {}),
        ...(isRecord(body["outputs"]) ? { outputs: body["outputs"] } : {}),
    }, stageIdForAdmit);
    admitStage(admit, admitted["card"], admitted["params"]);
    const loaded = loadedForAdmit;
    // (the card was already refused at the top of this door when it is
    // not a non-empty string — the bound value here is one)
    const card = body["card"];
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const stages = stagesOf(loaded.doc);
    // THE MINT LAW (the collision fix, 2026-09-12): the count mint
    // ("s_" + stages.length) collides the moment any stage was ever
    // removed — [s_0..s_9] minus nine leaves s_1, and the count says
    // s_1 again. The mint takes MAX numeric suffix + 1 over the live
    // rows, so a fresh id is fresh against the bench AS IT STANDS.
    // THE STORED ROW'S ID IS THE ADMITTED ROW'S ID (the one mint,
    // above): read the bound value, never call the producer again.
    const stageId = stageIdForAdmit;
    if (stageRow(loaded.doc, stageId) !== null) {
        throw new RemoteError("bench/duplicate-stage", "stage id already on the bench: " + stageId, { session, stage: stageId });
    }
    // THE ROW IS THE CONTRACT'S (2026-10-10, the audit's Rule 1 — this
    // arm hand-rolled the whole row, so a stage added here kept a dead
    // `/v1/assets/runs` path unhealed, skipped the self-naming strip,
    // and defaulted `outputs` by a SECOND law). One writer shapes a
    // stage row: normalizeBenchStage. `expected` rides on top, exactly
    // as it does on every other arm.
    const row = normalizeBenchStage({
        id: stageId,
        card,
        ...(typeof body["engine"] === "string" && body["engine"] !== "" ? { engine: body["engine"] } : {}),
        ...(params !== undefined ? { params } : {}),
        ...(isRecord(body["inputs"]) ? { inputs: body["inputs"] } : {}),
        ...(isRecord(body["outputs"]) ? { outputs: body["outputs"] } : {}),
    }, stageId);
    // THE STORE SHEDS THE PRESS WORDS (the seeds reopen burn): the
    // judged view above shed them via strippedForAdmission; the stored
    // row sheds the same class — the door judges and holds one bag.
    row["params"] = shedPressWords(row["params"]);
    // THE WRITER EMITS THE NEW KEY ONLY (the stored-rows law,
    // CONTRACTS.md §4 debt 6): the legacy spelling is never written.
    row[AUTHORSHIP_KEY] = author;
    if (nonce !== undefined)
        row[MINT_NONCE_KEY] = nonce;
    if (isRecord(body["expected"]))
        row["expected"] = body["expected"];
    // D3-04 (c): the mint stamps the row's settle moment — the press
    // face reads it to warn on a row younger than the settle window.
    stampCompiledAt(row);
    // THE WIRING ADMISSION (phantom-wire cure) — BEFORE the push: the
    // row's wiring admits against a PROJECTED live set (current ids +
    // this row's). Never push-then-check: the loaded doc is the
    // domain's cached object, and a refusal after the push LEAKS the
    // refused row into the cache (live-fired 2026-09-15: two refused
    // adds persisted as s_1/s_2 on the next good write — a refusal
    // that lies). Mutate only after every gate passes.
    admitWiring(row, row["params"], row["inputs"], [...stages.map((r) => String(r["id"] ?? "")), stageId], stageId, session);
    // THE PRE-MINT COMPOSE GATE (F14's estate half, 2026-10-31 — the
    // same law the agent tool's add_stage door took: NO MINT ON
    // REFUSAL). Until here the door judged the row ALONE (model board,
    // lane words, family clause, wiring phantom set); the bench is a
    // DOCUMENT, so the last gate judges the projection the run would
    // actually compose — live rows + this candidate, through the runs
    // validate seat — and a refusal refuses the WRITE: no stage, no
    // rev, no landing, nothing to roll back. The candidate is judged
    // INSIDE the projection (the ghost class: a row that composes
    // alone but breaks the bench). Restores are exempt by law — the
    // batch door (addStagesBench) never composes; era archives repair
    // at admission, never refuse at compile. Ordered LAST: the cheap
    // structural gates refuse first, the whole-bench compose only
    // pays for a row that would otherwise land.
    if (compose !== undefined) {
        // the tool door's exact order and shape (melite-construct :1604):
        // LIVE rows first (an archived row's stale params never judge),
        // the candidate appended inside the projection — never a cast at
        // the projection seam (the anti-sniff law: projectStages takes
        // the unknown view as-is). The judged view is the RAW stored view
        // (loaded.doc["stages"]), the tool door's own read — not the
        // stagesOf coercion: a doc written behind the domain's back
        // (non-array stages, the stagesOf header's own scenario) judges
        // the candidate ALONE, and the Array.isArray else is that doc's
        // reachable path, not dead symmetry.
        const live = liveBenchRows(loaded.doc["stages"]);
        const verdict = await compose(loaded.doc["intent"], projectStages(Array.isArray(live) ? [...live, row] : [row]));
        // THE INCOMPLETE-DRAFT EXCEPTION (the GUI-add burn, 2026-11-01):
        // a verdict marked `incomplete` is the authoring-incomplete
        // class — an UNSTATED required lane word (tts's `text`; the add
        // door seeds a card's axes, the words are typed in the form the
        // landed stage opens). The frictionless-authoring ruling
        // (operator 2026-11-11) drops the class at every WRITE seat; the
        // run door owns the required-word voice at press. Refusing the
        // class here made the tts card UN-ADDABLE from the cards tab:
        // the required word can only be stated where the stage already
        // is. Every other refusal keeps F14's law verbatim.
        if (verdict.ok !== true && verdict.incomplete !== true) {
            throw new RemoteError("bench/compile-refused", "stage " + JSON.stringify(stageId) + " (" + card +
                ") would not compose: " + verdict.error +
                " — refused before the write (nothing landed; the bench is unchanged)", { session, stage: stageId, card });
        }
    }
    stages.push(row);
    loaded.doc["stages"] = stages;
    // add_stage never syncs the intent (the orphaning law): a pure
    // add grows the card set — a label true before stays true after.
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "add_stage",
        stage: stageId,
        summary: "add " + card,
        inverse: { stage: stageId },
    });
    return { draft_id: loaded.draftId, session, rev: newRev, stage: stageId };
}
/** The batch add's body keys: the stage list + the ONE CAS word the
 *  whole batch rides (the door chains the per-stage revs
 *  server-side; a caller never states a per-stage expect_rev). */
const ADD_STAGES_KEYS = ["stages", "expect_rev", "author"];
/** The per-row keys inside `stages` — add_stage's own row vocabulary
 *  minus the CAS/author words (those belong to the BATCH, never a
 *  row), plus `outcome`: the RESTORE carry's terminal face, applied
 *  through the trail laws at the same save (the carry-batch law,
 *  2026-10-26: the restore's per-stage drafts/patch writes died —
 *  the outcome rides the row, one door, one write). */
const ADD_STAGES_ROW_KEYS = ["id", "card", "engine", "params", "inputs", "outputs", "expected", "outcome"];
/** THE OUTCOME ARM'S OWN KEY SET (mirrors drafts/patch's telemetry
 *  face — the trail applier's admitted vocabulary; an author key
 *  here would double-write what the row's own params already
 *  seats). */
const OUTCOME_KEYS = ["result", "runStatus", "health"];
/** THE BATCH ADD DOOR (the restore law, operator 2026-10-21:
 * "Restoring takes an extreme amount of time"): N stages land as
 * ONE write — one load, one CAS over the whole list, one save, one
 * history event, one observer wave. The per-stage gates are the
 * single add's own laws verbatim (the judged view is the stored
 * view; the mint walks the PROJECTED rows so each fresh id is fresh
 * against the bench as it stands plus the rows before it; wiring
 * admits against the projected live ids), each refusal naming the
 * row's index. EVERY gate passes before the first mutation (the
 * refusal-that-lies law): a refused batch persists nothing. */
export async function addStagesBench(drafts, session, body, admit, lineage) {
    refuseUnknown(body, ADD_STAGES_KEYS);
    const rawList = body["stages"];
    if (!Array.isArray(rawList) || rawList.length === 0) {
        throw new RemoteError("bench/bad-body", "stages is required — a non-empty array of stage rows (got " + typeof rawList + ")", {});
    }
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    casCheck(loaded.block, body["expect_rev"], session);
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const stages = stagesOf(loaded.doc);
    const minted = [];
    const rows = [];
    // THE HOST-PATH CURRENCY WALK (every write transport, 2026-11-28):
    // the batch is ONE write, so the walk runs once over the whole
    // batch before the per-row loop shapes and judges each row — the
    // loop sees the currency the store keeps (the judged view is the
    // stored view). The walk rewrites VALUES, never container shapes:
    // a malformed row or params container rides verbatim here and the
    // loop refuses it in its own voice below.
    const boughtList = await Promise.all(rawList.map(async (raw) => {
        if (!isRecord(raw))
            return raw;
        const rowParams = wireParams(raw["params"]);
        return isRecord(rowParams) ? { ...raw, params: await buyHostPaths(rowParams) } : raw;
    }));
    boughtList.forEach((raw, i) => {
        const pos = "stage " + String(i) + " of the batch: ";
        if (!isRecord(raw)) {
            throw new RemoteError("bench/bad-body", pos + "must be an object (got " + typeof raw + ")", {});
        }
        const stageBody = raw;
        const unknownKeys = Object.keys(stageBody).filter((k) => !ADD_STAGES_ROW_KEYS.includes(k));
        if (unknownKeys.length > 0) {
            throw new RemoteError("bench/bad-body", pos + "unknown bench key(s): " + unknownKeys.sort().join(", ") + " (want " + ADD_STAGES_ROW_KEYS.join(", ") + ")", {});
        }
        const cardForRow = stageBody["card"];
        if (typeof cardForRow !== "string" || cardForRow === "") {
            throw new RemoteError("bench/bad-body", pos + "card is required", {});
        }
        const rawInputs = stageBody["inputs"];
        if (rawInputs !== undefined && !isRecord(rawInputs)) {
            throw new RemoteError("bench/bad-body", pos + "inputs must be an object of channel → {stage, output} | {initial} (got " + typeof rawInputs + "); a wire that cannot be read is refused here, not dropped", {});
        }
        const rawParams = wireParams(stageBody["params"]);
        if (rawParams !== undefined && !isRecord(rawParams)) {
            throw new RemoteError("bench/bad-body", pos + "params must be an object (got " + (Array.isArray(rawParams) ? "an array — the card's knobs, not a list of them" : typeof rawParams) + "); a wire that cannot be read is refused here, not dropped", {});
        }
        // THE MINT over the projected rows (max+1 against the bench as
        // it stands PLUS the batch's earlier rows — the one arithmetic,
        // the projected set this door owns)
        const stageId = mintStageId([...stages, ...rows], stageBody);
        if (stageRow(loaded.doc, stageId) !== null || rows.some((r) => r["id"] === stageId)) {
            throw new RemoteError("bench/duplicate-stage", pos + "stage id already on the bench: " + stageId, { session, stage: stageId });
        }
        const row = normalizeBenchStage({
            id: stageId,
            card: cardForRow,
            ...(typeof stageBody["engine"] === "string" && stageBody["engine"] !== "" ? { engine: stageBody["engine"] } : {}),
            ...(rawParams !== undefined ? { params: rawParams } : {}),
            ...(isRecord(rawInputs) ? { inputs: rawInputs } : {}),
            ...(isRecord(stageBody["outputs"]) ? { outputs: stageBody["outputs"] } : {}),
        }, stageId);
        // the new key only, same writer law as the single add door
        row[AUTHORSHIP_KEY] = author;
        // THE STORE SHEDS THE PRESS WORDS (the seeds reopen burn): every
        // batch row lands under the same store law as the single add.
        row["params"] = shedPressWords(row["params"]);
        if (isRecord(stageBody["expected"]))
            row["expected"] = stageBody["expected"];
        // D3-04 (c): every batch row carries its own settle stamp — the
        // press face judges each row's freshness per-row, never the
        // batch's.
        stampCompiledAt(row);
        // the per-stage gates in the single add's own order: admission,
        // then wiring against the PROJECTED live ids (current + batch
        // rows before this one + this row's own)
        const admitted = normalizeBenchStage({
            id: stageId,
            card: cardForRow,
            ...(typeof stageBody["engine"] === "string" && stageBody["engine"] !== "" ? { engine: stageBody["engine"] } : {}),
            ...(rawParams !== undefined ? { params: rawParams } : {}),
            ...(isRecord(rawInputs) ? { inputs: rawInputs } : {}),
            ...(isRecord(stageBody["outputs"]) ? { outputs: stageBody["outputs"] } : {}),
        }, stageId);
        admitStage(admit, admitted["card"], admitted["params"]);
        admitWiring(row, row["params"], row["inputs"], [...stages.map((r) => String(r["id"] ?? "")), ...rows.map((r) => String(r["id"] ?? "")), stageId], stageId, session);
        // THE OUTCOME ARM (the carry-batch law, 2026-10-26: the restore's
        // outcome carry rides the row — the per-stage drafts/patch writes
        // died with it). The body is the trail applier's telemetry face
        // ({result?, runStatus?, health?} — never an author key), gated
        // HERE at the door (the whole batch's refusal-that-lies law), and
        // applied through applyOutcomePatch — the SAME implementation
        // drafts/patch runs, so the archive/supersede/landing/terminal-
        // holds laws judge the restore's carry identically to a live
        // observer's write. A fresh row: no supersede (nothing to
        // archive), the landing archives the run's gen at history[0].
        const outcomeRaw = stageBody["outcome"];
        if (outcomeRaw !== undefined) {
            if (!isRecord(outcomeRaw)) {
                throw new RemoteError("bench/bad-body", pos + "outcome must be an object ({result?, runStatus?, health?} — the telemetry face the trail applier admits)", {});
            }
            const outcomeBody = outcomeRaw;
            const unknownOutcome = Object.keys(outcomeBody).filter((k) => !OUTCOME_KEYS.includes(k));
            if (unknownOutcome.length > 0) {
                throw new RemoteError("bench/bad-body", pos + "unknown outcome key(s): " + unknownOutcome.sort().join(", ") + " (want " + OUTCOME_KEYS.join(", ") + ")", {});
            }
            if (Object.keys(outcomeBody).length === 0) {
                throw new RemoteError("bench/bad-body", pos + "outcome is empty (nothing to carry — omit the key)", {});
            }
            if ("result" in outcomeBody && !isRecord(outcomeBody["result"])) {
                throw new RemoteError("bench/bad-body", pos + "outcome.result must be an object (the terminal outcome builder's row)", {});
            }
            if ("runStatus" in outcomeBody && typeof outcomeBody["runStatus"] !== "string") {
                throw new RemoteError("bench/bad-body", pos + "outcome.runStatus must be a string (done | failed | stopped)", {});
            }
            applyOutcomePatch(row, outcomeBody);
        }
        minted.push(stageId);
        rows.push(row);
    });
    stages.push(...rows);
    loaded.doc["stages"] = stages;
    // pure adds grow the card set — the orphaning law, verbatim
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "add_stages",
        summary: "add " + String(rows.length) + " stages",
        inverse: { stages: minted },
    });
    return { draft_id: loaded.draftId, session, rev: newRev, stages: minted };
}
const REMOVE_KEYS = ["stage", "expect_rev", "author"];
const REORDER_KEYS = ["stage", "to", "expect_rev", "author", "after"];
/** reorder — move ONE stage to a new index in the bench's stage order
 *  (the drag-reorder door, 2026-09-11: the old system's reorderRange
 *  gesture; the reborn bench is SSOT so the door exists before the UX
 *  does). The inverse carries the ORIGINAL index for undo. `to` is
 *  clamped into [0, stages.length-1] AFTER the splice-out, so a move
 *  past either end parks at the end — the drag gesture's own
 *  semantics, not an error. `after` (the F1-residue cure, round 25)
 *  is the OPTIONAL anchor id the press targeted in its pre-flight
 *  list: when present the door re-derives `to` from the anchor's
 *  index in the CURRENT list, so a second author's insert between
 *  press and apply cannot silently shift the drop's intent (the I2
 *  rebase-shift); a missing anchor refuses `bench/anchor-gone` —
 *  the re-ask is honest, the silent skew was not. */
export async function reorderBench(drafts, session, body, lineage) {
    refuseUnknown(body, REORDER_KEYS);
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    casCheck(loaded.block, body["expect_rev"], session);
    const stageId = body["stage"];
    if (typeof stageId !== "string") {
        throw new RemoteError("bench/bad-body", "stage is required", {});
    }
    const toRaw = body["to"];
    if (typeof toRaw !== "number" || !Number.isInteger(toRaw) || toRaw < 0) {
        throw new RemoteError("bench/bad-body", "to must be a non-negative integer index", {});
    }
    const afterRaw = body["after"];
    if (afterRaw !== undefined && typeof afterRaw !== "string") {
        throw new RemoteError("bench/bad-body", "after must be a stage id string when present", {});
    }
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const stages = stagesOf(loaded.doc);
    const from = stages.findIndex((s) => s["id"] === stageId);
    if (from < 0) {
        throw new RemoteError("bench/stage-not-found", "stage not found: " + stageId, { session, stage: stageId });
    }
    // anchor resolution: re-derive the target from the id the press
    // SAW, not the numeric slot it guessed. Unchanged list → the same
    // `to` the press sent (identity, never a behavior change); a
    // shifted list → the drop's intent survives the shift.
    let toTarget = toRaw;
    if (afterRaw !== undefined) {
        const anchor = stages.findIndex((s) => s["id"] === afterRaw);
        if (anchor < 0) {
            throw new RemoteError("bench/anchor-gone", "the card you dropped after is gone — drop again", { session, anchor: afterRaw });
        }
        toTarget = anchor;
    }
    const [row] = stages.splice(from, 1);
    const to = Math.min(toTarget, stages.length);
    stages.splice(to, 0, row);
    loaded.doc["stages"] = stages;
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "reorder",
        stage: stageId,
        summary: "reorder " + String(row["card"] ?? stageId),
        inverse: { stage: stageId, from, to, ...(afterRaw !== undefined ? { after: afterRaw } : {}) },
    });
    return { draft_id: loaded.draftId, session, rev: newRev, stage: stageId, from, to };
}
const GROUP_KEYS = ["stages", "expect_rev", "author"];
/** group — the Group Cards sub-view's door (2026-09-11): 2+ stage ids
 *  collapse into ONE compound row at the FIRST member's bench position;
 *  the member rows ride INSIDE the compound (children, bench order) so
 *  the bench's stage list stays the projection-free truth — the grid
 *  renders the compound as a single tile and ungroup restores the
 *  members at the compound's index. The inverse carries both halves. */
export async function groupBench(drafts, session, body, admit = undefined, lineage) {
    refuseUnknown(body, GROUP_KEYS);
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    casCheck(loaded.block, body["expect_rev"], session);
    const idsRaw = body["stages"];
    if (!Array.isArray(idsRaw) || idsRaw.length < 2
        || !idsRaw.every((x) => typeof x === "string")) {
        throw new RemoteError("bench/bad-body", "stages must be an array of 2+ stage ids", {});
    }
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const stages = stagesOf(loaded.doc);
    // bench order (the ids arrive selection-order; the compound is the
    // bench's own order — the old law: "the compound parent lands at the
    // FIRST member's position, childIds in array order")
    const ids = idsRaw;
    const picked = [];
    for (const st of stages) {
        if (ids.includes(String(st["id"])))
            picked.push(st);
    }
    if (picked.length !== ids.length) {
        throw new RemoteError("bench/stage-not-found", "group: unknown stage id(s) — have " + String(picked.length) + " of " + String(ids.length), { session, stage: ids.join(",") });
    }
    const firstIndex = stages.indexOf(picked[0]);
    // THE COMPOUND IS NOT A BLIND SPOT (2026-10-10, the write-seat
    // audit's rows 1+4): a compound row renders as one tile and its
    // children leave the flat bench — patch cannot reach inside it, so
    // a row parked before a law tightened would sit inside the group
    // judged by NOTHING until ungroup spilled it back. The picked rows
    // walk the same admission an add walks BEFORE they leave the flat
    // bench — the group is a write like every other write, and a
    // refusal here names the child the way add_stage would.
    for (const row of picked) {
        admitRestored(admit, row, isRecord(row["params"])
            ? row["params"]
            : {});
    }
    // A WIRED ROW CANNOT BE GROUPED (the bench audit's gap 6, 2026-10-10
    // — the direction the first cut of this gate still missed): the
    // run's wiring walk (benchWiring in the runs registry) reads the
    // FLAT stage list only, so a member's wire dies the moment the
    // member leaves it — whether it pointed at another member or at a
    // bystander. Parking it is a silent run-time starvation, so the
    // door refuses and names the cure (ungroup first, or drop the wire).
    for (const row of picked) {
        const ins = row["inputs"];
        if (isRecord(ins) && Object.keys(ins).length > 0) {
            throw new RemoteError("bench/grouped-row-wired", "stage " + String(row["id"]) + " carries a wire (" + Object.keys(ins).join(", ") +
                ") — grouping hides it from the run, which wires only the flat bench; ungroup it first, or drop the wire", { session, stage: String(row["id"]) });
        }
    }
    // THE SURVIVORS RE-JUDGED, AND THE WIRES TOO (the bench audit's
    // gap 6, 2026-10-10): a group moves rows OFF the flat bench, so a
    // wire another member carried now points at a stage that is no
    // longer addressable — a state remove_stage refuses and rewire
    // refuses to create. Grouping admitted it silently, because this
    // arm only judged the picked rows' models. The post-move bench is
    // judged as a whole, on a copy, before the splice lands (the
    // survivor law remove established, now applied to the other door
    // that moves rows).
    const afterGroup = stages.filter((r) => !picked.includes(r));
    const compoundProbe = {
        id: "g_probe",
        card: GROUP_CARD,
        children: picked,
    };
    afterGroup.splice(Math.min(firstIndex, afterGroup.length), 0, compoundProbe);
    // THE UN-WEDGE LAW at the group seat: rows keep the refs they
    // carried; only the grouping changes. Judged against the pre live set.
    admitWiringList(afterGroup, session, toleratedByRow(afterGroup, liveIdsOf(stages)));
    for (const row of picked) {
        // picked rows ARE stages members (built from the walk above) —
        // splice by identity, no guard.
        stages.splice(stages.indexOf(row), 1);
    }
    // id from the doc's own coordinates (rev + count) — no global RNG
    // dependency; unique per append by construction (rev advances).
    const gid = "g_r" + String(loaded.block.rev) + "c" + String(picked.length) + "_" + String(stages.length);
    const compound = {
        id: gid,
        card: GROUP_CARD,
        children: picked,
    };
    stages.splice(Math.min(firstIndex, stages.length), 0, compound);
    loaded.doc["stages"] = stages;
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "group",
        stage: gid,
        summary: "group " + String(ids.length) + " stages",
        inverse: { stage: gid, index: firstIndex, children: picked },
    });
    return { draft_id: loaded.draftId, session, rev: newRev, stage: gid };
}
const UNGROUP_KEYS = ["stage", "expect_rev", "author"];
/** ungroup — the compound's door: spill the children back at the
 *  compound's index, in their stored order. */
export async function ungroupBench(drafts, session, body, admit = undefined, lineage) {
    refuseUnknown(body, UNGROUP_KEYS);
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    casCheck(loaded.block, body["expect_rev"], session);
    const stageId = body["stage"];
    if (typeof stageId !== "string") {
        throw new RemoteError("bench/bad-body", "stage is required", {});
    }
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const stages = stagesOf(loaded.doc);
    const idx = stages.findIndex((s) => s["id"] === stageId);
    if (idx < 0 || stages[idx]["card"] !== GROUP_CARD) {
        throw new RemoteError("bench/stage-not-found", "ungroup: no group stage " + stageId, { session, stage: stageId });
    }
    const compound = stages[idx];
    const children = compound["children"];
    const rows = Array.isArray(children)
        ? children
        : [];
    // THE SPILL IS A WRITE (2026-10-10, the write-seat audit's row 4):
    // the children re-enter the flat bench as patchable rows — every
    // other re-entry (undo-patch, undo-remove, load) walks admission,
    // and this door was the one place a pre-law row could come back
    // judged by nothing. Judged BEFORE the splice; a refusal keeps the
    // compound intact and names the child.
    for (const row of rows) {
        admitRestored(admit, row, isRecord(row["params"])
            ? row["params"]
            : {});
    }
    // THE SPILLED BENCH IS JUDGED AS A WHOLE (the bench audit's gap 6,
    // 2026-10-10): a child that carried a wire to a stage the
    // compound hid — or a wire to a member that the group removed from
    // the flat bench — comes back as a PHANTOM, a state add, rewire and
    // remove all refuse. Judged on a copy, before the splice.
    const afterSpill = stages.filter((r) => r !== compound);
    afterSpill.splice(Math.min(idx, afterSpill.length), 0, ...rows);
    // THE UN-WEDGE LAW at the ungroup seat (same as group's).
    admitWiringList(afterSpill, session, toleratedByRow(afterSpill, liveIdsOf(stages)));
    stages.splice(idx, 1);
    stages.splice(Math.min(idx, stages.length), 0, ...rows);
    loaded.doc["stages"] = stages;
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "ungroup",
        stage: stageId,
        summary: "ungroup " + String(rows.length) + " stages",
        inverse: { row: compound, index: idx },
    });
    return { draft_id: loaded.draftId, session, rev: newRev, stage: stageId };
}
/** remove_stage — splice one stage out (the inverse carries row +
 *  index for undo). */
export async function removeStageBench(drafts, session, body, lineage) {
    refuseUnknown(body, REMOVE_KEYS);
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    casCheck(loaded.block, body["expect_rev"], session);
    const stageId = body["stage"];
    if (typeof stageId !== "string") {
        throw new RemoteError("bench/bad-body", "stage is required", {});
    }
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const stages = stagesOf(loaded.doc);
    const idx = stages.findIndex((s) => s["id"] === stageId);
    if (idx < 0) {
        throw new RemoteError("bench/stage-not-found", "stage not found: " + stageId, { session, stage: stageId });
    }
    const row = stages[idx];
    const before = [...stages];
    // SURVIVORS ARE RE-JUDGED (2026-10-10, the write-seat audit's row
    // 5): removing a stage rewrites every row that wired it — the
    // survivor now holds bench/wire-stage-not-found, a state the
    // rewire door REFUSES to create. Door parity demands the removal
    // refuse it too (drop the wire first, or keep the stage). The
    // survivors' wiring walks the same law on a COPY, BEFORE the
    // splice — a refused removal leaks nothing (stagesOf returns the
    // doc's own array; the splice is the write, and it lands last).
    admitWiringList(stages.filter((_r, i) => i !== idx), session, 
    // THE UN-WEDGE LAW at the remove seat: the survivors are judged
    // against the PRE-removal live set — this removal refuses only
    // the danglings IT creates (a survivor wiring the removed
    // stage); a survivor's PRE-EXISTING dead ref (born by an
    // interleaved write, refused by no door that admits creating
    // it) passes through, else NO remove could ever land and the
    // bench wedges (the operator's 2026-10-10 catch: "I can't even
    // clear or delete from the bench").
    toleratedByRow(stages.filter((_r, i) => i !== idx), liveIdsOf(stages)));
    stages.splice(idx, 1);
    loaded.doc["stages"] = stages;
    syncIntent(loaded.doc, before, stages);
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "remove_stage",
        stage: stageId,
        summary: "remove " + String(row["card"] ?? stageId),
        inverse: { stage: stageId, row, index: idx },
    });
    return { draft_id: loaded.draftId, session, rev: newRev, stage: stageId };
}
const ARCHIVE_KEYS = ["stage", "off", "expect_rev", "author"];
/** archive — F11 (2026-11-12, the friction report's housekeeping
 *  burn: spent stages re-ran ahead of newer stages, blocking the
 *  queue until manually removed). Sets (or, with off: true, clears)
 *  the row's `archived` mark: the row STAYS on the bench with its
 *  result and history (the authorship remove_stage destroys), but
 *  every run face skips it — the bench compose and the agent's
 *  bench pass both exclude archived rows, so a spent stage never
 *  re-runs ahead of newer work. A LIVE (non-archived) stage wiring
 *  an input to the row REFUSES the archive, naming the wire — an
 *  archived upstream composes nowhere, the wire would dangle at
 *  run time; unarchive or rewire first. */
export async function archiveBench(drafts, session, body, lineage) {
    refuseUnknown(body, ARCHIVE_KEYS);
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    casCheck(loaded.block, body["expect_rev"], session);
    const stageId = body["stage"];
    if (typeof stageId !== "string" || stageId === "") {
        throw new RemoteError("bench/bad-body", "stage is required", {});
    }
    const off = body["off"] === true;
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const stages = stagesOf(loaded.doc);
    const idx = stages.findIndex((s) => s["id"] === stageId);
    if (idx < 0) {
        throw new RemoteError("bench/stage-not-found", "stage not found: " + stageId, { session, stage: stageId });
    }
    if (!off) {
        // THE LIVE-WIRE GUARD: an archived row composes nowhere, so a
        // live row's wire to it would dangle at run time. Names every
        // live consumer; archived consumers are already excluded.
        const liveWired = [];
        for (const other of stages) {
            if (other === stages[idx] || other["archived"] === true)
                continue;
            const ins = other["inputs"];
            if (ins === null || typeof ins !== "object" || Array.isArray(ins))
                continue;
            for (const ref of Object.values(ins)) {
                const up = wireUpstreamOf(ref);
                if (up.stage === stageId) {
                    const oid = typeof other["id"] === "string" ? other["id"] : "?";
                    if (!liveWired.includes(oid))
                        liveWired.push(oid);
                }
            }
        }
        if (liveWired.length > 0) {
            throw new RemoteError("bench/wire-stage-not-found", "stage " + stageId + " is wired by live stage(s) " +
                liveWired.join(", ") +
                " — an archived stage composes nowhere, the wire would dangle at run time; rewire or archive the consumers first (off: true restores it)", { session, stage: stageId, input: "", live: liveWired });
        }
    }
    const before = [...stages];
    if (off)
        delete stages[idx]["archived"];
    else
        stages[idx]["archived"] = true;
    loaded.doc["stages"] = stages;
    syncIntent(loaded.doc, before, stages);
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "archive",
        stage: stageId,
        summary: (off ? "unarchive " : "archive ") + String(stages[idx]["card"] ?? stageId),
        inverse: { stage: stageId, off: !off },
    });
    return { draft_id: loaded.draftId, session, rev: newRev, stage: stageId };
}
const CLEAR_KEYS = ["expect_rev", "author"];
/** The next INCARNATION STAMP (W-3 / F3-11, 2026-11-05): the bench
 *  doc's epoch, bumped ONLY by clearBench. Stage ids are positional
 *  (s_0, s_1 restart at add_stage), so after a clear a fresh row
 *  rebinds BY NAME to pre-clear sidecars — the burn: a brand-new
 *  image-gen s_1 read back an old upscale run. The epoch names the
 *  incarnation: the run start stamps it into the sidecar identity
 *  keys (queueSidecar's `bench_epoch`) and the bench read's join
 *  (melite-construct withLastRun) requires equality alongside
 *  draft_id, so a post-clear read can only bind post-clear runs.
 *  UNDO-IMMUNITY: the clear inverse carries `stages_before` only —
 *  applyInverse restores rows/params and NEVER this key, so undoing
 *  a clear cannot resurrect the old incarnation. A decimal string
 *  rides the list row verbatim (the sidecar byte-scan reads quoted
 *  strings); a doc that predates the cure has no key and joins as
 *  before. Junk degrades to a fresh first stamp. */
function nextBenchEpochOf(prev) {
    return typeof prev === "string" && /^\d+$/.test(prev)
        ? String(Number(prev) + 1)
        : "1";
}
/** clear — THE OPERATOR'S DEMANDED DOOR (2026-10-10, "there is no
 *  clear all"): remove EVERY stage in one verb. No survivor can
 *  dangle (there are no survivors), so the door admits on ANY bench
 *  — including a wedged one no other verb can repair — and the ONE
 *  log entry carries the full stages_before inverse (undo restores
 *  everything). The nuclear seat: use it when the bench itself is
 *  the wound. clearBench also stamps the doc's next incarnation
 *  epoch (nextBenchEpochOf) — the one writer of that key. */
export async function clearBench(drafts, session, body, lineage) {
    refuseUnknown(body, CLEAR_KEYS);
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    casCheck(loaded.block, body["expect_rev"], session);
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const stages = stagesOf(loaded.doc);
    const before = [...stages];
    stages.length = 0;
    loaded.doc["stages"] = stages;
    syncIntent(loaded.doc, before, stages);
    // THE INCARNATION STAMP (W-3 / F3-11): the ONLY writer of the
    // doc's epoch — undo's stages_before inverse never carries it, so
    // the restored rows still bind only this incarnation's runs.
    loaded.doc["epoch"] = nextBenchEpochOf(loaded.doc["epoch"]);
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "clear",
        summary: "clear " + String(before.length) + " stages",
        inverse: { stages_before: before },
    });
    return {
        draft_id: loaded.draftId,
        session,
        rev: newRev,
        cleared: before.length,
    };
}
const REWIRE_KEYS = ["stage", "input", "from", "expect_rev", "author"];
/** rewire — set or clear one input binding. from:
 *  {stage, output} | {initial: "image"} | absent → clear. */
export async function rewireBench(drafts, session, body, lineage) {
    refuseUnknown(body, REWIRE_KEYS);
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    casCheck(loaded.block, body["expect_rev"], session);
    const stageId = body["stage"];
    const input = body["input"];
    if (typeof stageId !== "string" || typeof input !== "string") {
        throw new RemoteError("bench/bad-body", "stage and input are required", {});
    }
    const st = stageRow(loaded.doc, stageId);
    if (st === null) {
        throw new RemoteError("bench/stage-not-found", "stage not found: " + stageId, { session, stage: stageId });
    }
    const author = authorOk(body["author"])
        ? body["author"]
        : "agent";
    const from = body["from"];
    if (from !== undefined && !isRecord(from)) {
        throw new RemoteError("bench/bad-body", "from must be {stage,output} | {initial} | absent", {});
    }
    const inputs = isRecord(st["inputs"])
        ? { ...st["inputs"] }
        : {};
    const before = Object.prototype.hasOwnProperty.call(st["inputs"] === undefined ? {} : st["inputs"], input)
        ? st["inputs"][input]
        : undefined;
    if (from === undefined)
        delete inputs[input];
    else
        inputs[input] = from;
    // THE PHANTOM-WIRE CURE (2026-09-15): rewire is THE wiring door —
    // the CANDIDATE wiring (a copy, never the live record: a refusal
    // must not leak the write into the domain's cached doc) admits
    // against the row's params and the live bench BEFORE anything
    // moves (a channel nothing spells, an upstream that doesn't
    // exist — all refuse here, named, instead of starving compose at
    // run time).
    admitWiring(st, isRecord(st["params"]) ? st["params"] : {}, inputs, 
    // (the domain schema pins stages[].id: string with
    // backup-and-skip at read — a nullish id never reaches here)
    stagesOf(loaded.doc).map((r) => String(r["id"])), stageId, session, 
    // THE UN-WEDGE LAW at the rewire seat: the tolerate table is
    // built from the PRE ROW's own inputs — a ref the rewire
    // NEWLY sets (its `from`) never rides it, so wiring a dead
    // stage still refuses (the phantom-wire cure stands), while
    // the row's other pre-broken inputs tolerate so rewiring one
    // wire on a wounded row never wedges.
    toleratedByRow([st], liveIdsOf(stagesOf(loaded.doc))).get(stageId));
    // THE STALENESS ARM (the patch door's staleness law, wiring half —
    // qa8 partial sweep P6): a wiring change is a view change — the
    // next run composes different inputs, so the stage's TERMINAL run
    // memory is a lie the same way a changed params view is. Clearing
    // runStatus here is the door maintaining coherence, never a
    // caller outcome write (the refusal above governs the CALLER's
    // runStatus key); the result row keeps the last artifact for the
    // enrichment read. Idempotent restatement keeps the mark (the
    // canonical compare: no change, no stale). THE LIVE-WORD
    // CARVE-OUT (the play→stop burn, 2026-11-18 — the patch arm's
    // law, wiring half): a LIVE word (isLiveRunStatus) is the run
    // observer's until settle, never run memory about the view — a
    // rewire mid-run keeps the tile's stop face; the observer's
    // terminal delivery owns the settle.
    const beforeInputsJson = JSON.stringify(isRecord(st["inputs"]) ? st["inputs"] : {});
    st["inputs"] = inputs;
    const wiringChanged = beforeInputsJson !== JSON.stringify(inputs);
    let staleCleared = false;
    if (wiringChanged && typeof st["runStatus"] === "string" && st["runStatus"] !== ""
        && !isLiveRunStatus(st["runStatus"])) {
        delete st["runStatus"];
        staleCleared = true;
    }
    const inverse = { stage: stageId, input };
    if (before !== undefined)
        inverse["before"] = before;
    else
        inverse["added"] = true;
    const newRev = await appendAndSave(drafts, loaded, {
        author,
        kind: "rewire",
        stage: stageId,
        summary: "wire " + input,
        inverse,
    });
    return {
        draft_id: loaded.draftId,
        session,
        rev: newRev,
        stage: stageId,
        input,
        ...(staleCleared ? { stale: true } : {}),
    };
}
const UNDO_KEYS = ["n", "author", "expect_rev"];
/** undo — walk the log tail, skip already-reverted entries and
 *  entries the author filter excludes, apply inverses
 *  newest-first, append ONE undo entry carrying the pre-undo
 *  snapshot. Undo entries are NEVER candidates — a plain undo
 *  walks ACTIONS (targeting them would ping-pong). */
export async function undoBench(drafts, session, body, admit, lineage) {
    refuseUnknown(body, UNDO_KEYS);
    const loaded = await loadBench(drafts, session, { lineage, author: authorOf(body) });
    // THE FENCE IS NOT OPTIONAL (audit W-E2): undo reverts writes —
    // exactly the mutations the CAS law fences. It was the only verb
    // that skipped the check when expect_rev was absent, so an
    // un-read revert raced any concurrent writer and silently
    // double-applied. Same voice as every verb: absent expect_rev
    // refuses bench/cas-conflict with current_rev.
    casCheck(loaded.block, body["expect_rev"], session);
    const n = typeof body["n"] === "number" &&
        Number.isInteger(body["n"]) &&
        body["n"] > 0
        ? body["n"]
        : 1;
    const filter = authorOk(body["author"])
        ? body["author"]
        : null;
    // The already-reverted set (union of every undo entry's reverted).
    const revertedSet = new Set();
    for (const e of loaded.block.log) {
        if (e.kind === "undo" && Array.isArray(e.reverted)) {
            for (const r of e.reverted)
                revertedSet.add(r);
        }
    }
    const targets = [];
    for (let i = loaded.block.log.length - 1; i >= 0 && targets.length < n; i--) {
        const e = loaded.block.log[i];
        if (e.kind === "undo")
            continue;
        if (revertedSet.has(e.rev))
            continue;
        if (filter !== null && e.author !== filter)
            continue;
        targets.push(e);
    }
    if (targets.length === 0) {
        throw new RemoteError("bench/nothing-to-undo", "nothing to undo" + (filter !== null ? " (author " + filter + ")" : ""), {});
    }
    const stagesBefore = stagesOf(loaded.doc);
    // THE MULTI-TARGET UNDO IS ATOMIC (the bench audit's gap 2,
    // 2026-10-10): every inverse applied straight into the CACHED doc,
    // so `undo {n: 2}` where the first target reverts cleanly and the
    // second refuses left the first one's change in the live document
    // with no rev and no log — a refused write that mutated, through
    // the door whose whole job is repair. The inverses now run against
    // a DEEP COPY and the swap happens only when every target applied
    // (copy-on-judge, at the shape's own scale: an undo either lands
    // whole or not at all).
    const undoDoc = structuredClone(loaded.doc);
    for (const e of targets)
        applyInverse(undoDoc, e, admit, session);
    // THE UNDOED BENCH IS WIRE-JUDGED WHOLE (the bench audit's gaps 4
    // + 5, 2026-10-10): every restore arm above judged MODELS only, so
    // the wiring half of a write was undo's blind spot: an undo-patch
    // restored params that stranded a spell the wire still fed (a dead
    // wire the forward patch refuses), and undo-remove/group/ungroup/
    // snapshot reinserted rows that wired a stage no longer on the
    // bench. One walk over the RESULT covers every arm at once — the
    // survivor law remove established, applied to the repair door.
    // THE UN-WEDGE LAW rides here too (2026-10-10, the operator's
    // wedge), with the resurrection line drawn by ROW, not by ref: a
    // row that was already on the bench before the undo (or rides an
    // undone CLEAR's recorded snapshot — clear's promise is that undo
    // restores EVERYTHING, wounds included; the run door names them,
    // the cure doors exist) keeps its pre-existing dead refs. A row
    // the undo RESURRECTS through any other arm (remove's inverse,
    // group's spill) judges STRICT — the phantom the forward doors
    // refuse must not launder back through undo (gap 5 stands). Refs
    // the undo itself orphans (a stage live before, gone after) still
    // refuse LOUD.
    (() => {
        const baseRows = [...stagesBefore];
        for (const e of targets) {
            const inv = e.inverse ?? {};
            if (e.kind === "clear" && Array.isArray(inv["stages_before"])) {
                for (const row of inv["stages_before"]) {
                    if (isRecord(row))
                        baseRows.push(row);
                }
            }
        }
        const baseIds = liveIdsOf(baseRows);
        // THE TRAIL HEAL AT UNDO (trail-defect-hunt §6): a reinserted
        // pre-law row's duplicated history never rides back in — same
        // dedup the load carry applies.
        for (const r of stagesOf(undoDoc)) {
            if (Array.isArray(r["history"]))
                r["history"] = trailDedupe(r["history"]);
            // THE TRAIL SHED (the seeds reopen burn): a pre-cure trail row's
            // press word never rides its inverse back onto the bench — the
            // landing rows hold what a write door would land today.
            if (isRecord(r["params"]))
                r["params"] = shedPressWords(r["params"]);
        }
        const restored = stagesOf(undoDoc);
        // THE STANDING-ID REFUSAL (CONTRACTS §4 debt 0 — the 2026-10-26
        // s_0-twice burn, revs 126-127): an inverse that inserts (remove's
        // row, group's spill, a future arm) whose id ALREADY STANDS on
        // the post-undo bench would land a second row under one id — the
        // exact state the add door refuses (bench/duplicate-stage) and
        // the load dedupe forbids (the identity audit's A3: stageRow
        // answers the first row, so the second row's wiring names a stage
        // the bench answers with someone else's body). Judged on the
        // RESULT, so a duplicate one target creates and a later target
        // removes is not refused — only a landing state is. The refusal
        // aborts the undo whole (the copy-on-judge swap never runs): the
        // standing row — in the burn, the operator's own re-added work —
        // keeps the bench, and the log's stale inverse is refused by
        // name instead of silently overwriting it.
        const walkedIds = new Set();
        for (const r of restored) {
            const id = String(r["id"] ?? "");
            if (id !== "" && walkedIds.has(id)) {
                throw new RemoteError("bench/duplicate-stage", "undo would land a second row under id " + id +
                    " — the standing row keeps the bench", { session, stage: id });
            }
            walkedIds.add(id);
        }
        admitWiringList(restored, session, toleratedByRow(restored.filter((r) => baseIds.has(String(r["id"] ?? ""))), baseIds));
    })();
    loaded.doc = undoDoc;
    const undone = targets
        .map((e) => e.rev)
        .sort((a, b) => a - b);
    const newRev = await appendAndSave(drafts, loaded, {
        author: filter === "user" ? "user" : "agent",
        kind: "undo",
        summary: "undo r" + undone.join(",r"),
        inverse: { stages_before: stagesBefore },
        reverted: undone,
    });
    return {
        draft_id: loaded.draftId,
        session,
        rev: newRev,
        undone,
        stages: loaded.doc["stages"],
    };
}
/** Apply one entry's inverse payload to the doc (best-effort per
 *  entry; a stage an undo already removed is skipped loudly-free —
 *  the snapshot entries carry the coarse fallback). */
function applyInverse(doc, e, admit, session = "") {
    const inv = isRecord(e.inverse)
        ? e.inverse
        : {};
    const stages = stagesOf(doc);
    if (e.kind === "patch") {
        const st = stageRow(doc, String(inv["stage"] ?? e.stage ?? ""));
        if (st === null)
            return;
        // COMPOSE ON A COPY (the audit's GAP 5): this used to alias the
        // live record, so a refused undo left the poisoned merge in the
        // doc's cached record before the throw. Judge the copy, THEN
        // assign; a refusal leaves the bench exactly as it was.
        const cur = isRecord(st["params"])
            ? { ...st["params"] }
            : {};
        const before = isRecord(inv["params_before"])
            ? inv["params_before"]
            : {};
        for (const k of Object.keys(before))
            cur[k] = before[k];
        const added = inv["params_added"];
        if (Array.isArray(added)) {
            for (const k of added)
                delete cur[k];
        }
        // UNDO IS A WRITE (2026-10-10, the door audit's HIGH-3): the
        // inverse restores params wholesale, so without this an undo was
        // the laundering path — plant a poison through a door that is not
        // judged, patch it clean, then undo back onto the poison. The
        // restored state walks the same composed admission BEFORE it
        // lands, and NO restored exemption applies: these were
        // live-authored states, so re-judging is safe and a refusal is
        // loud.
        admitRestored(admit, st, cur);
        st["params"] = cur;
        return;
    }
    if (e.kind === "add_stage") {
        const idx = stages.findIndex((s) => s["id"] === inv["stage"]);
        if (idx >= 0)
            stages.splice(idx, 1);
        doc["stages"] = stages;
        return;
    }
    // THE BATCH INVERSE (the restore law): one entry added N rows, so
    // one undo removes them all — the ids in their batch order, each
    // spliced only if still live (a later hand may have removed one;
    // the undo takes what stands, never refuses a ghost).
    if (e.kind === "add_stages") {
        const ids = inv["stages"];
        if (Array.isArray(ids)) {
            for (const id of ids) {
                const idx = stages.findIndex((s) => s["id"] === id);
                if (idx >= 0)
                    stages.splice(idx, 1);
            }
        }
        doc["stages"] = stages;
        return;
    }
    if (e.kind === "remove_stage") {
        const row = inv["row"];
        const idx = typeof inv["index"] === "number" ? inv["index"] : stages.length;
        // THE REINSERTED ROW IS JUDGED (the audit's GAP 4): an inverse
        // row that left the doc before a law tightened re-enters here
        // with NO seat looking at it — the laundering path the patch
        // arm closed, reopened one verb over. Admission BEFORE the
        // splice: a refusal names the row and the doc keeps its stages.
        if (isRecord(row)) {
            admitRestored(admit, row, isRecord(row["params"])
                ? row["params"]
                : {});
            stages.splice(Math.min(idx, stages.length), 0, row);
        }
        doc["stages"] = stages;
        return;
    }
    if (e.kind === "group") {
        // undo(group) = ungroup: drop the compound row, spill children at
        // its index (bench order preserved inside the row).
        const idx = stages.findIndex((s) => s["id"] === inv["stage"]);
        const children = inv["children"];
        // (the inverse is a payload the log recorded, never a promise —
        // junk members degrade loudly-free: only record rows re-enter)
        const rows = Array.isArray(children)
            ? children.filter((r) => isRecord(r))
            : [];
        // THE SPILL IS A WRITE HERE TOO (2026-10-10, the write-seat
        // audit's row 1): the children re-enter the flat bench from the
        // INVERSE — a payload the log recorded, never a row the doors
        // just judged — so an inverse carrying pre-law poison laundered
        // straight back onto the bench. Every child walks admission
        // BEFORE the splice; a refusal leaves the compound standing.
        for (const row of rows) {
            admitRestored(admit, row, isRecord(row["params"])
                ? row["params"]
                : {});
        }
        if (idx >= 0) {
            stages.splice(idx, 1);
            stages.splice(Math.min(idx, stages.length), 0, ...rows);
            doc["stages"] = stages;
        }
        return;
    }
    if (e.kind === "ungroup") {
        // undo(ungroup) = re-group: splice the children back out, insert
        // the compound row at the recorded index.
        const row = inv["row"];
        if (!isRecord(row))
            return;
        const children = row["children"];
        // (the inverse's members ride as the log recorded them — only
        // record rows re-enter; junk degrades loudly-free)
        const members = Array.isArray(children)
            ? children.filter((c) => isRecord(c))
            : [];
        if (members.length > 0) {
            // THE RE-PARK IS JUDGED (2026-10-10, the write-seat audit's
            // row 2): the compound hides its children from every patch
            // door — re-parking an inverse row re-opens the blind spot the
            // group door closed. Children walk admission BEFORE the
            // compound forms; a refusal aborts the undo whole.
            for (const child of members) {
                admitRestored(admit, child, isRecord(child["params"])
                    ? child["params"]
                    : {});
            }
            for (const child of members) {
                const idx = stages.findIndex((s) => s["id"] === child["id"]);
                if (idx >= 0)
                    stages.splice(idx, 1);
            }
        }
        const back = typeof inv["index"] === "number"
            ? Math.min(inv["index"], stages.length)
            : stages.length;
        stages.splice(back, 0, row);
        doc["stages"] = stages;
        return;
    }
    if (e.kind === "reorder") {
        // the inverse of a move is the move back: splice out at the CURRENT
        // (post-move) position, reinsert at the ORIGINAL index (clamped).
        const idx = stages.findIndex((s) => s["id"] === inv["stage"]);
        if (idx >= 0) {
            const [row] = stages.splice(idx, 1);
            const back = typeof inv["from"] === "number"
                ? Math.min(inv["from"], stages.length)
                : stages.length;
            stages.splice(back, 0, row);
            doc["stages"] = stages;
        }
        return;
    }
    if (e.kind === "rewire") {
        // (stageRow matches by identity of the string — the row it
        // returns carries exactly this id, never a nullish one)
        const stageId = String(inv["stage"] ?? "");
        const st = stageRow(doc, stageId);
        if (st === null)
            return;
        // COPY-ON-JUDGE (the write-seat audit's row 6, second half): the
        // restored inputs are judged on a COPY and assigned only after
        // the verdict — the first cut mutated `st["inputs"]` in place
        // before the throw, so a REFUSED undo still leaked the dead wire
        // into the doc. No judgment path mutates what it has not yet
        // accepted.
        const inputs = {
            ...(isRecord(st["inputs"])
                ? st["inputs"]
                : {}),
        };
        const input = String(inv["input"] ?? "");
        if (inv["added"] === true)
            delete inputs[input];
        else if ("before" in inv)
            inputs[input] = inv["before"];
        // THE RESTORED WIRE IS JUDGED (2026-10-10, the write-seat
        // audit's row 6): the inverse restores a wire the rewire door
        // judged when it was CUT — but the bench has moved since (the
        // upstream stage may be gone, the $spell may have left params),
        // and rewireBench refuses to create exactly this state. Undo
        // walks the same wiring law over the RESTORED view BEFORE the
        // assignment; a refusal aborts the undo.
        admitWiring(st, isRecord(st["params"]) ? st["params"] : {}, inputs, 
        // (records are stagesOf's guarantee; an id-less row rides as "")
        stages
            .map((s) => String(s["id"] ?? "")), stageId, session);
        st["inputs"] = inputs;
        return;
    }
    // load/clear: the coarse fallbacks — restore the snapshot. (Undo
    // entries are never walk candidates — the skip at the top
    // guarantees it — so no "undo" disjunct here.)
    const snapshot = e.kind === "load" || e.kind === "clear" ? inv["stages_before"] : undefined;
    if (Array.isArray(snapshot)) {
        // THE SNAPSHOT IS JUDGED (the audit's GAP 4, the load arm): a
        // coarse fallback that assigns stages wholesale re-enters every
        // row with no seat looking — same laundering path as the
        // remove_stage arm, coarser. Judge every row BEFORE the
        // assignment; a refusal leaves the live bench untouched.
        for (const row of snapshot) {
            if (!isRecord(row))
                continue;
            admitRestored(admit, row, isRecord(row["params"])
                ? row["params"]
                : {});
        }
        doc["stages"] = snapshot;
    }
}
let benchChangeSeam = null;
/** Install the seam (the plugin does this with its Context; tests do
 *  it with their own). Pass null to detach. */
export function setBenchChangeSeam(seam) {
    benchChangeSeam = seam;
}
/** Detach the seam ONLY if `seam` is still the installed one — the
 *  ownership stamp that keeps dispose honest: a fiber that installed
 *  EARLIER (a newer install displaced it) detaches nothing, so the
 *  live seam survives the older fiber's unwind.
 * @param seam - the seam instance the caller installed.
 */
export function clearBenchChangeSeam(seam) {
    if (benchChangeSeam === seam)
        benchChangeSeam = null;
}
/** Subscribe to bench writes; returns the unsubscribe.
 *
 *  THE LISTENER FAULT LAW rides HERE, not in the bus: `ctx.emit`
 *  stops at the first throwing listener and rethrows out of the emit
 *  (measured 2026-10-12 on cordis 4.0.4), while this module's
 *  contract is that a subscriber's fault never breaks the write and
 *  never starves the listeners after it. Wrapping the handler is what
 *  makes the typed event lawful here. */
export function onBenchChange(fn) {
    if (benchChangeSeam === null) {
        throw new Error("estate-drafts: no bench change seam installed — the plugin installs it in apply(), tests call setBenchChangeSeam()");
    }
    return benchChangeSeam.on((session) => {
        try {
            fn(session);
        }
        catch (listenerError) {
            // listenerError: the contract keeps a subscriber's fault from
            // breaking the write, but the fault is not silence — the row
            // names it like the runs seam's own wrap does
            console.warn("[estate-drafts] bench change listener refused for session " +
                JSON.stringify(session) + ":", listenerError);
        }
    });
}
/** Fire the write event — the remote layer calls this after every
 *  successful bench write (the door seam: every in-process and
 *  host-routed write crosses the remote arms). */
export function notifyBenchChange(session) {
    benchChangeSeam?.emit(session);
}
/** The public notify (the drafts-patch door writes bench docs from
 *  remote.ts — outside this module; it fires this with the bench-
 *  shaped draft id already branded at that door). */
export function notifyBenchDocWrite(draftId) {
    const m = BENCH_DRAFT_RE.exec(draftId);
    if (m !== null)
        notifyBenchChange(m[1]);
}
//# sourceMappingURL=bench.js.map
