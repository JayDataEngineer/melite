---
description: The estate's DSH tool surface as a bundle — the compose-first toolset, the /melite-runs delegation's run doors, and the editor's Enhance host routes.
kind: package-bundle
---

# @melite/harness-tools

`@melite/harness-tools` is the estate's agent-facing tool plane, mounted as
a DSH bundle. The toolset is compose-first: the agent discovers, loads, and
authors on the bench, and does not execute by default — the run press stays
the user's. The run doors (`melite_flow` + `run_status`) belong to the
`/melite-runs` delegation: the user's toggle seats them mid-session, and the
persisted record (`melite-runs-state.json` under the lane's DSH home) seats
them at boot. It calls the estate seats in-process (no HTTP, no gateway)
and mounts card tools imported from their own packages. There is no
config-selected headless interface — HEADLESS IS DSH'S (`dsh headless`,
its own shipped profile); melite carries no parallel mode.

## Contract

- Bundle rows (`cordis.patch.yml`): `melite-tools` (inject `['tools']` —
  every composition) and `melite-tools-doors` (inject webServer + llm +
  tools — web profiles only; server profiles disable the row by id).
- Base toolset: `melite_discover`, `melite_load`, `melite_construct`,
  `melite_view`, `melite_contact_sheet`, `melite_read`, `comfy_manage`,
  `melite_skill_read`, `melite_skill_write`, `ledger_tail`; the
  /melite-runs delegation adds `melite_flow` and `run_status`.
  `adhocTools` registers session-named extras only. `melite_flow`'s
  bench press ADOPTS rows that already own a run (one `runsStatus`
  probe, never a re-send); a budget-spent or aborted observation
  returns a pending receipt carrying `run_id` and the re-press
  drain counsel (`pass[]` rows carry `adopted: true`). A row whose
  last run ENDED without completing (failed, stopped, swept by a host
  restart) presses fresh — nothing is in flight — and its pass row
  carries `prior_run` / `prior_status` (benchgen's defect sheet B17).
- `melite_construct add_stage` (B15): the write's bound and the
  pre-mint validate's bound size to the bench (15 s / 20 s + 100 ms
  per live stage — the compose is linear, measured ~40 ms per stage
  under load, and a mint composes the bench twice). When the POST's
  answer dies anyway, the read-back PROVES the mint — a live row at
  the projected id (or a new row with the mint's card + params)
  answers `landing: landed_read_back` with the row's id in `stage`;
  the render names the row to press and says never to mint again. A
  stated `nonce` (1–64 chars `[A-Za-z0-9_.:-]`) makes the seat
  idempotent: a retry with the same nonce gets the SAME id back
  (`idempotent: true`, nothing written — the drafts add-stage door
  judges it before the CAS word).
- Config (decl schema): `cardTools` (default false — the
  card-abstraction law), `adhocTools`, and the press window
  `pressBaseMs`/`pressStageShareMs`/`pressCeilingMs` (defaults
  110000/90000/900000 — D-7's single-stage window, the bench law's
  per-row share, and the observation ceiling; a single-stage press
  keeps EXACTLY the base, a bench press scales
  `base + share × (rows − 1)` clamped at the ceiling, and a
  budget-spent receipt reports how many stages remain).
- Doors: `/melite-tools/catalog` (live tool schemas + llm route list) and
  `/melite-tools/enhance` (the editor door; one execution core shared with
  everything else).
- Declared exports: `.` (the tool-plane plugin) and `./doors` (the
  web-route plane), `./package.json`.

## Model Experience

### Request context and condition

#### What the model sees

The mounted tools' schemas (names, descriptions, parameter schemas), every
tool result returned into the conversation, and — on the enhance door — the
user text plus catalog context sent over the llm seat directly, not as
session turns.

#### Token effect

Conditional — schemas are fixed per mounted toolset; results and enhance
payloads scale with the run and the catalog.

#### KV Cache effect

Append-only — each tool call and result appends to the session transcript;
enhance-door calls are independent one-shots outside it.

## Known Limitations and Deferred Work

- **Compose-only until the user delegates** — a compose-only session cannot
  run a card; that is the contract, and the /melite-runs delegation is the
  only execution seat.
- **Enhance routes are deployment-resolved** — the door enumerates whatever
  llm routes the fiber carries; there is no per-request route pin.
