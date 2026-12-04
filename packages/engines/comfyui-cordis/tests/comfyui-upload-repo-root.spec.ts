// comfyui-upload-repo-root.spec.ts — THE TWO-ROOT LAW (@contract infra-upload-repo-root)
//
// THE BURN (2026-12-04, the prod-web lane): an uploaded image is saved
// by the upload door under `<MELITE_REPO_ROOT>/data/input/<name>` and
// handed to the bench as the estate-relative name `data/input/<name>`.
// The run-time walk (uploadReferenced) resolved that name against
// process.cwd() alone — and the lane's start file sets MELITE_REPO_ROOT
// to the repo while standing the process in /home/user. Saved in one
// folder, looked for in another: "media input stages nowhere" on every
// uploaded image. No test could see it, because every test ran from
// the repo root, where the two rules name the same folder.
//
// THE LAW: an estate-relative name resolves against the CONFIGURED repo
// root (resolveRepoRoot — MELITE_REPO_ROOT, the upload door's own rule)
// as well as the process cwd. The two halves of one hand-off read one
// setting.
//
// @contract infra-upload-repo-root
import { afterAll, beforeAll, describe, it, expect } from "vitest";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { uploadReferenced } from "../src/comfyui-upload.ts";
import type { EngineJson } from "../src/comfyui-types.ts";
import type { Client } from "@stable-canvas/comfyui-client";

const DIR = join(tmpdir(), "melite-two-roots-" + process.pid);
const REPO = join(DIR, "the-repo");
const LANE = join(DIR, "the-lane-start-folder");
const NAME = "data/input/343.jpg";
let savedCwd = "";
let savedRoot: string | undefined;

beforeAll(() => {
  mkdirSync(join(REPO, "data", "input"), { recursive: true });
  writeFileSync(join(REPO, "data", "input", "343.jpg"), "jpg");
  mkdirSync(LANE, { recursive: true });
  savedCwd = process.cwd();
  savedRoot = process.env["MELITE_REPO_ROOT"];
});
afterAll(() => {
  process.chdir(savedCwd);
  if (savedRoot === undefined) delete process.env["MELITE_REPO_ROOT"];
  else process.env["MELITE_REPO_ROOT"] = savedRoot;
  rmSync(DIR, { recursive: true, force: true });
});

/** The lane's shape: the repo is configured, the process stands elsewhere. */
function standOnTheLane(): void {
  process.chdir(LANE);
  process.env["MELITE_REPO_ROOT"] = REPO;
}

/** An engine whose input dir serves nothing yet; every upload is recorded. */
function engine(): { client: Client; posts: string[] } {
  const posts: string[] = [];
  const client = {
    fetchApi: async (_url: string, init: RequestInit) => {
      if (init?.method === "GET") return new Response("", { status: 404 });
      const fd = init.body as FormData;
      const blob = fd.get("image") as Blob & { name?: string };
      posts.push(blob.name ?? "blob");
      return new Response(JSON.stringify({ name: blob.name ?? "staged.bin" }), { status: 200 });
    },
  } as unknown as Client;
  return { client, posts };
}

describe("THE TWO-ROOT LAW — the upload door's folder is the run's folder", () => {
  it("THE BURN: an upload saved under the configured repo root is found by a run standing in a different folder", async () => {
    standOnTheLane();
    expect(join(process.cwd(), NAME), "the test reproduces the lane: the name is NOT under the cwd").not.toBe(join(REPO, NAME));
    const { client, posts } = engine();
    const out = await uploadReferenced(
      client,
      { n: { class_type: "LoadImage", inputs: { image: NAME } } },
      { runsRoot: join(LANE, "melite-runs", "output") },
    );
    expect(posts, "the file reached the engine exactly once").toHaveLength(1);
    // `uploaded` is keyed by the resolved host path — the REPO copy, not a cwd copy
    expect(Object.keys(out.uploaded)).toEqual([join(REPO, NAME)]);
    const staged = Object.values(out.uploaded);
    expect(staged, "one staged name").toHaveLength(1);
    // EngineJson is a recursive union: narrow one level at a time, each refusal names its finding
    const node: EngineJson | undefined = out.graph.n;
    if (node === undefined || node === null || Array.isArray(node) || typeof node !== "object") {
      throw new Error("node n is not an object in the staged graph");
    }
    const inputs: EngineJson | undefined = node.inputs;
    if (inputs === undefined || inputs === null || Array.isArray(inputs) || typeof inputs !== "object") {
      throw new Error("node n carries no inputs object in the staged graph");
    }
    expect(inputs.image, "the node carries the engine-staged name").toBe(staged[0]);
  });

  it("the process cwd keeps serving estate-relative names when the repo root is not configured there", async () => {
    process.chdir(LANE);
    delete process.env["MELITE_REPO_ROOT"];
    mkdirSync(join(LANE, "data", "input"), { recursive: true });
    writeFileSync(join(LANE, "data", "input", "cwd.jpg"), "jpg");
    const { client, posts } = engine();
    await uploadReferenced(client, { n: { class_type: "LoadImage", inputs: { image: "data/input/cwd.jpg" } } });
    expect(posts).toHaveLength(1);
    rmSync(join(LANE, "data"), { recursive: true, force: true });
  });

  it("a name in neither folder still refuses LOUD — the cure adds a place to look, never a silent ride", async () => {
    standOnTheLane();
    const { client } = engine();
    await expect(
      uploadReferenced(client, { n: { class_type: "LoadImage", inputs: { image: "data/input/nobody-saved-me.jpg" } } }),
    ).rejects.toThrow(/media input stages nowhere \(data\/input\/nobody-saved-me\.jpg\)/);
  });
});
