import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { build } from "esbuild";
const sqlite = new DatabaseSync(":memory:");
for (const name of (await readdir("drizzle"))
  .filter((s) => s.endsWith(".sql"))
  .sort())
  sqlite.exec(await readFile("drizzle/" + name, "utf8"));
let identity = "instructor";
globalThis.__studioUser = () => (identity ? { userId: identity } : null);
globalThis.__studioEnv = {
  DB: {
    prepare(sql) {
      const q = sqlite.prepare(sql);
      let args = [];
      const api = {
        bind(...values) {
          args = values;
          return api;
        },
        first() {
          return q.get(...args);
        },
        all() {
          return { results: q.all(...args) };
        },
        run() {
          return { meta: q.run(...args) };
        },
      };
      return api;
    },
  },
};
async function load(entry) {
  const packed = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    platform: "node",
    format: "esm",
    plugins: [
      {
        name: "test-platform",
        setup(b) {
          b.onResolve({ filter: /cloudflare:workers|chatgpt-auth$/ }, (a) => ({
            path: a.path,
            namespace: "test-double",
          }));
          b.onLoad({ filter: /.*/, namespace: "test-double" }, (a) => ({
            contents: a.path.includes("cloudflare")
              ? "export const env=globalThis.__studioEnv"
              : "export const getChatGPTUser=globalThis.__studioUser",
          }));
        },
      },
    ],
  });
  return import(
    "data:text/javascript;base64," +
      Buffer.from(packed.outputFiles[0].text).toString("base64")
  );
}
const { GET, POST } = await load("app/api/studio/route.ts");
const { quickGuide } = await load("studio/quick.ts");
const { checkGuide, parseResponse } = await load("studio/lesson.ts");
const { samples } = await load("studio/samples.ts");
const endpoint = "https://test.invalid/api/studio";
const post = (data) =>
  POST(
    new Request(endpoint, {
      method: "POST",
      headers: { "x-chapterdesk": "studio" },
      body: JSON.stringify(data),
    }),
  );
const input = {
  action: "create",
  title: "Test chapter",
  topic: "Time value",
  track: "CFA Level I",
  source:
    "[p. 1] Discounting moves future payments back to the present date.\n[p. 2] Compounding gives the accumulated balance after reinvestment.",
};
test("Original lessons and instant draft satisfy the editor contract", () => {
  for (const s of samples) assert.deepEqual(checkGuide(s.guide), s.guide);
  const g = quickGuide(input.source);
  assert.equal(g.concepts[1].source, "[p. 2]");
  assert.ok(g.questions.length);
  assert.deepEqual(parseResponse("```json\n" + JSON.stringify(g) + "\n```"), g);
  assert.throws(() => quickGuide("too short"));
  assert.throws(() => checkGuide({ overview: "hi" }));
});
test("Author, edit, share, revise, revoke and isolate", async () => {
  let r = await post(input);
  assert.equal(r.status, 201);
  let c = await r.json();
  const update = async (action, extra = {}) =>
    post({ action, id: c.id, version: c.version, ...extra });
  const guide = quickGuide(input.source);
  assert.equal((await update("publish")).status, 400);
  assert.equal((await update("generate")).status, 503);
  c = await (await update("save", { guide })).json();
  c = await (await update("publish")).json();
  assert.ok(c.share);
  assert.equal(
    (await post({ action: "save", id: c.id, version: 1, guide })).status,
    409,
  );
  const revised = { ...guide, overview: "Edited draft" };
  c = await (await update("save", { guide: revised })).json();
  assert.equal(
    JSON.parse(
      sqlite.prepare("select published from lessons where share=?").get(c.share)
        .published,
    ).overview,
    guide.overview,
  );
  identity = "second";
  assert.equal((await GET(new Request(endpoint + "?id=" + c.id))).status, 404);
  assert.equal((await update("unpublish")).status, 404);
  identity = null;
  assert.equal((await post(input)).status, 401);
  identity = "instructor";
  c = await (await update("unpublish")).json();
  assert.equal(c.share, null);
  assert.equal(
    (await post({ ...input, source: "x".repeat(160001) })).status,
    400,
  );
});
test("Concurrent stale writes cannot overwrite saved revisions", async () => {
  const c = await (await post(input)).json(),
    guide = quickGuide(input.source);
  const statuses = await Promise.all(
    Array.from({ length: 20 }, () =>
      post({ action: "save", id: c.id, version: 1, guide }).then(
        (r) => r.status,
      ),
    ),
  );
  assert.equal(statuses.filter((s) => s === 200).length, 1);
  assert.equal(statuses.filter((s) => s === 409).length, 19);
});
test("Hosted model response validation, persistence and user quota", async () => {
  globalThis.__studioEnv.OPENAI_API_KEY = "fixture";
  identity = "quota-test";
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (_url, opts) => {
      assert.match(JSON.parse(opts.body).messages[1].content, /Discounting/);
      return Response.json({
        choices: [
          {
            finish_reason: "stop",
            message: { content: JSON.stringify(samples[0].guide) },
          },
        ],
      });
    };
    let c = await (await post(input)).json();
    for (let i = 0; i < 3; i++) {
      const r = await post({
        action: "generate",
        id: c.id,
        version: c.version,
      });
      assert.equal(r.status, 200);
      c = await r.json();
    }
    assert.equal(
      (await post({ action: "generate", id: c.id, version: c.version })).status,
      429,
    );
  } finally {
    globalThis.fetch = original;
    delete globalThis.__studioEnv.OPENAI_API_KEY;
    identity = "instructor";
  }
});
