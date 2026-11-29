// THE AGENT-DOCS WALL (2026-09-22): the served agent face must teach
// the LIVE laws — the dialogue-tag recipe (audio_clips + text), the
// automatic 22-frame seam — and must never resurrect the retired
// spellings (per-call `audio`, `audio_stem`, `seam_carry`) that a
// fresh agent would follow into dead params. The operator caught the
// gap: mechanics live in the card, craft must live where agents load
// it (AGENT.md, the skills, the served params spec).
import { readdirSync, readFileSync } from "node:fs";
import { join, sep} from "node:path";
import { describe, expect, it } from "vitest";
import { RESOLUTION_SHORT_EDGE } from "../../../models/h3/src/chainEdit.ts";

const ROOT = join(__dirname, "..", "src");
const read = (rel: string): string => readFileSync(join(ROOT, rel), "utf-8");

// the retired law, banned from every agent-facing doc
const RETIRED: Array<[string, RegExp]> = [
  ["per-call audio", /"audio"\s*:|\bcall'?s? `audio`|per-call `audio`/],
  ["audio_stem", /audio_stem/],
  ["seam_carry", /seam_carry/],
  ["retired step spelling", /\bsampler_steps\b|\bsampling_steps\b/],
];

describe("THE AGENT-DOCS WALL (the live law, where agents load it)", () => {
  it("AGENT.md carries the dialogue law: audio_clips rows with exact text, one lane per window, cross-seam continuation, the duck", () => {
    const md = read("agents/AGENT.md");
    expect(md).toMatch(/audio_clips/);
    expect(md).toMatch(/"text":\s*"I told you I would finish it before dawn\."/);
    expect(md).toMatch(/THE WORDS MOVE THE MOUTH/);
    expect(md).toMatch(/One lane per CLASS per window, owned by POSITION/);
    expect(md).toMatch(/YIELDS the second/);
    expect(md).toMatch(/[Tt]wo same-class rows starting/);
    expect(md).toMatch(/CONTINUES the same line across both/);
    expect(md).toMatch(/DUCKS under a conditioned row at `duck_depth_db`/);
    // THE TWO CASES THAT BIT (benchgen's MELITE-UPSTREAM-ISSUES D2/D3,
    // 2026-11-27): the stated default was the one the code no longer
    // uses, and the law stated two cases and omitted the two a film
    // paid for — a line ending in the carry head re-spoke in the next
    // window (F10), and the voice returning after the window's last
    // row (F11). An extension carrying no row at all (F8) was the third.
    expect(md).toMatch(/default −48 dB when a\ndialogue row rides the film, −14 dB otherwise/);
    expect(md).toMatch(/state it to override/);
    expect(md).toMatch(/LAST dialogue row\nHOLDS to the window's end/);
    expect(md).toMatch(/only overlap is the\ntrimmed carry head[^]*owns NO lane/);
    expect(md).toMatch(/never the line again/);
    expect(md).toMatch(/An EXTENSION \(`continuation` \+\n`extend_seconds`\) carries rows the same way when it is ONE window/);
    expect(md).toMatch(/a multi-window extension carries none and refuses the rows/);
    // (re-voiced 2026-11-21, the M-T1 promotion): a sole call plus
    // clips IS a film — the card mints the 51f silent tail itself.
    expect(md).toMatch(/including a single-call/);
    expect(md).toMatch(/silent 51-frame tail/);
  });

  it("the directing skill teaches clip rows + text, never the retired per-call law", () => {
    const md = read("agents/skills/directing/SKILL.md");
    expect(md).toMatch(/audio_clips/);
    expect(md).toMatch(/MUST carry the exact spoken words/);
    expect(md).toMatch(/NEVER a call field/);
    for (const [name, re] of RETIRED) expect(md, `retired ${name}`).not.toMatch(re);
  });

  it("the directing skill states the ALLOCATOR's window ceiling beside the grid's — the measured envelope, never the 362 rung read as headroom", () => {
    const md = read("agents/skills/directing/SKILL.md");
    // B9(3), the sheet's own row: the grid's 362 is a LEGALITY rung and
    // two presses died UNDER it (fragmentation), so the authoring skill
    // must carry the measured envelope and the free-first law beside it.
    expect(md).toMatch(/362 rung is the GRID's ceiling, never a memory/);
    expect(md).toMatch(/at or under 209\s+generated frames/);
    expect(md).toMatch(/CARRIED window at or under\s+260/);
    expect(md).toMatch(/fragmentation/);
    expect(md).toMatch(/step 1 of 6/);
    expect(md).toMatch(/EMPTY queue/);
  });

  it("the video-timeline skill teaches the D-M-E clip rows + THE SEAM LAW (carry is the default), and that the bed is GONE, never the retired spellings", () => {
    const md = read("agents/skills/video-timeline/SKILL.md");
    expect(md).toMatch(/THE BED IS GONE/);
    expect(md).toMatch(/params\.audio_clips/);
    expect(md).toMatch(/22-frame overlap/);
    // THE SEAM LAW (operator 2026-11-17): the skill teaches BOTH
    // lawful modes and the never-author-cut law — never the
    // pre-cure "set transition: cut" instruction
    expect(md).toMatch(/THE SEAM LAW/);
    expect(md).toMatch(/carry\+keyframe/);
    expect(md).toMatch(/NEVER\s+author `transition: "cut"`/);
    expect(md).not.toMatch(/[Ss]et `transition:\s*"cut"`/);
    for (const [name, re] of RETIRED) expect(md, `retired ${name}`).not.toMatch(re);
  });

  it("THE SEAM LAW teaches everywhere an agent loads it: AGENT.md and every skill name both lawful modes and refuse authoring cut (the source-digging burn's wall)", () => {
    // THE BURN (operator 2026-11-17, verbatim in the dev_docs
    // receipt): a fresh agent had to dig in source code to find the
    // most important option in the video mode — the two authorable
    // seam modes must be VISIBLE in every doc an agent can load:
    // omit = carry (THE DEFAULT); 'carry+keyframe' = carry + the
    // pinned first frame — and the never-author-cut law beside them.
    for (const rel of [
      "agents/AGENT.md",
      "agents/README.md",
      "agents/skills/video-timeline/SKILL.md",
      "agents/skills/directing/SKILL.md",
      "agents/skills/grid-authoring/SKILL.md",
      "agents/skills/cinemadir/SKILL.md",
    ]) {
      const md = read(rel);
      expect(md, `${rel} names the keyframe mode`).toMatch(/carry\+keyframe/);
      expect(md, `${rel} states the carry default`).toMatch(/DEFAULT/i);
      expect(md, `${rel} refuses authoring cut`).toMatch(/NEVER[\s\S]{0,40}author[\s\S]{0,10}`transition: "cut"`/);
      // and no seat anywhere instructs authoring the stock seam
      expect(md, `${rel} never instructs the cut authoring`).not.toMatch(/[Ss]et `transition:\s*"cut"`|[Uu]se\s+`transition:\s*"cut"`/);
    }
  });

  it("AGENT.md teaches the automatic seam, never the retired spellings", () => {
    const md = read("agents/AGENT.md");
    expect(md).toMatch(/22-frame/);
    for (const [name, re] of RETIRED) expect(md, `retired ${name}`).not.toMatch(re);
  });

  it("the swap skill teaches the bag container, the mask convention, and the confirm lane clause (friction-report #2/#3/#5)", () => {
    const md = read("agents/skills/swap/SKILL.md");
    // #2: the entry rides params.replace as an array on every door —
    // never flat (the flat spelling refuses as unknown param(s)).
    expect(md).toMatch(/params\.replace = \[entry\]/);
    expect(md).toMatch(/never flat/);
    // #3: the mask seat takes one union image, never the folder —
    // and there is no mask_sequence seat to guess at.
    expect(md).toMatch(/UNION/);
    expect(md).toMatch(/never its staged/);
    expect(md).toMatch(/no `mask_sequence` seat/);
    // #5: the confirm wait is chat-lane law — a headless commission
    // states values in the run record and executes, never stalls.
    expect(md).toMatch(/THE LANE CLAUSE/);
    expect(md).toMatch(/brief IS the confirmation/);
  });

  it("AGENT.md teaches the lane test (friction-report #5, recured by the 2026-11-09 docs audit: the deliverable starts at the user's Run press, the draft at construct)", () => {
    const md = read("agents/AGENT.md");
    expect(md).toMatch(/THE LANE TEST/);
    // the run-press law: the agent composes, the user presses Run —
    // the execute arm is maker-lane law, never taught to this reader
    expect(md).toMatch(/user'?s Run press/i);
    expect(md).not.toMatch(/DELIVERABLE\? Execute/);
    // naming the flow tool to refuse it is law; teaching its use is not
    const taught = md.split("\n").filter((l) => /\bmelite_flow\b/.test(l) && !/not in your tools|do not hunt|never yours/i.test(l));
    expect(taught).toEqual([]);
  });

  it("the reshoot skill teaches the mod-bag door, the not-a-regen boundary, and the mutual refusal", () => {
    const md = read("agents/skills/reshoot/SKILL.md");
    // the door's shape: the fourth mod bag on the film, never flat —
    // and never confused with a fresh regen (a moved camera, not a
    // re-roll).
    expect(md).toMatch(/params\.reshoot = \[entry\]/);
    expect(md).toMatch(/never flat/);
    expect(md).toMatch(/NOT.*fresh regen/i);
    expect(md).toMatch(/NOT.*identity pass/i);
    // one door per doc: armed replace + armed reshoot refuses loud.
    expect(md).toMatch(/One door per doc/);
    // the armed-missing-clip law: loud refusal naming the seat,
    // never a silent disarm.
    expect(md).toMatch(/refuses LOUD naming the seat/);
    // the identity camera: untouched knobs re-render the same view.
    expect(md).toMatch(/identity camera/);
    // no machine-specific ports or service names anywhere in the
    // doc (the maker runbook pointer left with the melite_flow clause
    // at the 2026-11-09 docs audit — maker-lane law is not served copy)
    expect(md).not.toMatch(/3088|33081|systemctl|127\.0\.0\.1|localhost/);
  });
  it("no agent-facing doc routes to the exterminated viggle-animate family — the subject door is this card's own swap skill", () => {
    // THE EXTERMINATED ROUTE (operator: "We EXTERMINATED the viggle
    // route"): cinemadir used to hand subject asks to the dead
    // `openjutsu` swap flow, and nothing judged the doc tree for it.
    // The roster is DERIVED (a walk of every agent doc), so a new
    // skill cannot resurrect the route unseen; the live door is the
    // h3-timeline `swap` skill's own replace bag.
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
    const docs = walk(join(ROOT, "agents"));
    expect(docs.length).toBeGreaterThan(5);
    expect(docs.some((f) => f.split(sep).join("/").endsWith("skills/cinemadir/SKILL.md")), "the walk reaches the skill bodies").toBe(true);
    for (const f of docs) {
      expect(readFileSync(f, "utf-8"), `dead viggle route in ${f}`)
        .not.toMatch(/openjutsu|viggle/i);
    }
  });
  it("ARM 4 — the served source-less law EQUALS the filmMix throw (derived from the engine source, never a hand copy)", () => {
    // THE DEPTH LAW: the doc's refusal quote rides the REAL door —
    // the message is extracted from filmMix.ts's own positioned-row
    // throw, so a reworded throw or an unquoted doc reds here. A
    // hand-copied literal would pass while the engine's law drifted.
    const mixSrc = readFileSync(
      join(__dirname, "..", "..", "..", "..", "packages", "web-kit", "contracts", "src", "filmMix.ts"),
      "utf-8",
    );
    const thrown = /throw new Error\(\s*'audio_clips:\s*(a positioned clip row[^']*)'\s*\)/.exec(mixSrc);
    expect(thrown, "filmMix.ts still throws the positioned source-less row law").not.toBeNull();
    const lawCore = thrown![1]!.replace(/\s+/g, " ");
    // the DERIVED served roster (the same walk the viggle arm rides):
    // every agent doc the card ships, judged for the verbatim law —
    // wording, not wrapping (markdown reflow is not drift).
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]);
    const docs = walk(join(ROOT, "agents")).filter((f) => f.endsWith(".md"));
    expect(docs.length).toBeGreaterThan(5);
    const carriers = docs.filter((f) => readFileSync(f, "utf-8").replace(/\s+/g, " ").includes(lawCore));
    expect(
      carriers.length,
      `no served agent doc quotes the filmMix source-less law verbatim ("${lawCore}") — the served teaching drifted from the engine's own throw`,
    ).toBeGreaterThan(0);
  });
  it("the served params spec (tool.ts) exposes audio_clips with the text obligation — agents can SEE the field", () => {
    // source-text wall: the builder's parameters block is the served
    // spec an agent reads via melite_load; the text obligation and
    // the no-per-call-audio law must ride it verbatim
    const src = read("../src/tool.ts");
    expect(src).toMatch(/audio_clips:\s*\{/);
    expect(src).toMatch(/text = THE SPOKEN WORDS/);
    expect(src).toMatch(/lip-sync law/);
    expect(src).toMatch(/There is NO per-call audio/);
  });

  it("the served tier list equals the engine's own rungs — derived from RESOLUTION_SHORT_EDGE, never a hand copy (docs audit 2026-11-21)", () => {
    // The served calls description once taught "720p" — a key that
    // does not exist (RESOLUTION_SHORT_EDGE carries 736p/768p
    // instead), so a stated 720p silently fell through to the doc
    // tier while the two working rungs went untaught. The wall
    // derives the lawful list from the engine's own map: every key
    // appears in the served prose, and no invented tier does.
    const src = read("../src/tool.ts");
    const calls = /description: `Shots —[^`]*`/.exec(src)?.[0] ?? "";
    const tiers = Object.keys(RESOLUTION_SHORT_EDGE);
    for (const tier of tiers) {
      expect(calls, `the served tier list names ${tier}`).toContain(tier);
    }
    // the invented tier is gone, and the fall-through law is taught
    expect(calls).not.toContain("720p");
    expect(calls).toContain("an unknown tier falls through");
    // the list is exhaustive: nothing between 480p and 1080p that
    // the map does not carry
    const taught = /resolution = ([^(]+)\(/.exec(calls)?.[1]?.split("|").map((t) => t.trim()) ?? [];
    expect([...taught].sort()).toEqual([...tiers].sort());
  });
});

describe("THE REFAUDIO RAIL TRUTH (defect board D-38 + ESTATE-DOC-FIXES §14, 2026-11-18: 'ref_audios is WIRED but undocumented' — the rail has no stated behaviour, and the duck prose hardcodes a number the card also exposes as a dial)", () => {
  // the board's §14 paste paragraph, verbatim at every prose seat an
  // agent loads (AGENT.md's Audio clips section + the video-timeline
  // and directing skills) — the D-12/D-13 quotable-line pattern:
  // wrapping may reflow, wording may not drift
  const RAIL_SEATS: Array<[string, string]> = [
    ["AGENT.md", "agents/AGENT.md"],
    ["the video-timeline skill", "agents/skills/video-timeline/SKILL.md"],
    ["the directing skill", "agents/skills/directing/SKILL.md"],
  ];
  const flat = (rel: string): string => read(rel).replace(/\s+/g, " ");

  it("§14 THE QUOTABLE RAIL: every prose seat carries the reference-voice paragraph's four laws verbatim", () => {
    for (const [seat, rel] of RAIL_SEATS) {
      const md = flat(rel);
      expect(md, `${seat}: the rail's conditioning law`).toMatch(/`ref_audios` conditions each window's generated voice/);
      expect(md, `${seat}: once-per-window + the under-the-row mix`).toMatch(
        /the engine loads each reference clip once per window and synthesises a voice that is mixed UNDER a conditioned row at `duck_depth_db`/,
      );
      expect(md, `${seat}: not a placed line`).toMatch(
        /It is not a placed line — to hear your own take, place the line in `audio_clips`/,
      );
      expect(md, `${seat}: the mod bag's audio arm is named beside the voice rail`).toMatch(
        /Audio rides `ref_mods` too — any media kind boards the bag, be it image, video, or audio, and the system bakes each kind; a path is a path \(the operator's 1:1 law\); this rail is the voice seat, the bag is the identity bake\./,
      );
    }
  });

  it("§14 THE DUCK DIAL: AGENT.md's duck sentence names the dial — the bare -14dB hardcode is gone from every served doc", () => {
    expect(flat("agents/AGENT.md"), "AGENT.md: the duck prose names the dial").toMatch(/DUCKS under a conditioned row at `duck_depth_db`/);
    // the board's exact complaint: "The generated voice DUCKS -14dB
    // under a conditioned row" names no dial — that sentence is dead
    for (const [, rel] of RAIL_SEATS) {
      expect(flat(rel), `${rel}: the dial-less duck hardcode is gone`).not.toMatch(/DUCKS -14dB under a conditioned row/);
    }
  });
});
