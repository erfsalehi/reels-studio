// Run by halachi.test.ts in an isolated workspace. No paid services or live posts.
import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { Queue } from "./channels/chetoori/studio/queue.mjs";
import { tool, roughBoard } from "./channels/chetoori/studio/tools.mjs";
import { source, template, saveDraft, assess } from "./channels/chetoori/studio/author.mjs";
import { prepare, execute } from "./channels/chetoori/studio/production.mjs";

const q = new Queue();
const id = "90",
  dir = "reels/chetoori-90";
const draft = template(id);
Object.assign(draft.spec, {
  title: "نامه",
  hook: "مهر",
  payoff: "پاسخ",
  length: { target_s: 6, min_s: 2, max_s: 9 },
  beats: ["hook", "finish"].map((id, i) => ({
    id,
    vo: i ? "چه خبر شد؟" : "نامه رسید یا نه؟",
    on_screen: "نامه",
    label: "راه",
    detail: "پیک",
    route: "three",
    caption_ends: i ? [1, 3] : [2, 4],
    items: [{ kind: "letter", x: 0, y: 80 }],
    view: [
      [0, 0, 60, 220],
      [1, 0, 90, 200],
    ],
  })),
});
Object.assign(draft.post, { title: ["پیک"], copy: "حالا چی؟", prompt: "کی رسید؟" });
assert.equal(assess(draft).ok, true);
assert.equal(roughBoard(draft).overlays.length, 6);
assert.throws(() => template("../90"));
for (const change of [
  (d) => (d.spec.beats[0].view[1][0] = 0.5),
  (d) => (d.spec.beats[0].caption_ends = [1]),
  (d) => (d.spec.beats[0].items[0].fromWord = 5),
  (d) => (d.post.image[0] = "gone"),
  (d) => (d.post.title = ["../../../other"]),
  (d) => (d.spec.scene = "unknown"),
  (d) => (d.spec.foley = { cues: [{ sound: "notavailable", beat: "hook", gainDb: -9 }] }),
]) {
  const copy = structuredClone(draft);
  change(copy);
  assert.equal(assess(copy).ok, false);
}
saveDraft(draft, q);
q.load();
assert.throws(() => saveDraft(draft, q), /Draft changed/);
const calls = [];
let fail = true;
function run(args) {
  calls.push(args);
  if (args[1] === "vo" || args[1] === "music") throw Error("unexpected paid path");
  if (args[0].endsWith("preview.mjs")) {
    mkdirSync(join(dir, "renders/review"), { recursive: true });
    writeFileSync(join(dir, "renders/review/sheet.png"), "placeholder");
  } else if (args[1] === "three") {
    const name = args.at(-1);
    if (name === "shot_02" && fail) throw Error("interrupted");
    const folder = join(dir, "renders", name);
    mkdirSync(folder, { recursive: true });
    const t = JSON.parse(readFileSync(join(dir, "timing.json")));
    for (let i = 1; i <= t.beats[Number(name.slice(-2)) - 1].frames; i++)
      writeFileSync(join(folder, String(i).padStart(4, "0") + ".png"), "test");
  } else if (args[1] === "render") {
    writeFileSync(join(dir, "out/chetoori-90.mp4"), "test");
  } else if (args[0].endsWith("covers.mjs")) {
    mkdirSync("out/chetoori/instagram", { recursive: true });
    writeFileSync("out/chetoori/instagram/90.jpg", "test");
  } else execute(args);
}
await assert.rejects(prepare(q, id, {}, run), /Missing narration/);
assert.ok(!calls.some((a) => a[1] === "vo"));
const tokens = draft.spec.beats.flatMap((b) => b.vo.split(" "));
writeFileSync(
  join(dir, "audio/vo_words.json"),
  JSON.stringify(tokens.map((text, i) => ({ text, start: i * 0.46, end: i * 0.46 + 0.33 }))),
);
writeFileSync(join(dir, "audio/vo.wav"), "stub");
await assert.rejects(prepare(q, id, { through: "shots" }, run), /interrupted/);
fail = false;
const resume = await prepare(q, id, { through: "shots" }, run);
assert.equal(resume.stages.find((s) => s.name === "shots/hook").action, "reused");
assert.equal(calls.filter((a) => a.at(-1) === "shot_01").length, 1);
assert.equal(calls.filter((a) => a.at(-1) === "shot_02").length, 2);
const anchors = await tool(q, "anchors", [id]);
assert.equal(anchors.phrases.hook.length, 3);
writeFileSync("wrong.json", JSON.stringify({ ...anchors, sha256: "other-take" }));
await assert.rejects(tool(q, "anchors", [id, "--apply", "wrong.json"]), /Wrong voice/);
const copy = template(id, id);
copy.spec.beats[1].view[1][1] = 45;
saveDraft(copy, q);
q.load();
const updated = await prepare(q, id, { through: "render" }, run);
assert.equal(updated.stages.find((s) => s.name === "shots/hook").action, "reused");
assert.equal(updated.stages.find((s) => s.name === "shots/finish").action, "completed");
const after = await prepare(q, id, { through: "cover" }, run);
assert.equal(after.stages.find((s) => s.name === "render").action, "reused");
assert.equal(after.stages.at(-1).name, "cover");
assert.equal(calls.filter((a) => a[1] === "render").length, 1);
q.load();
assert.equal(template("91", id).spec.reuse_voice_from, id);
assert.throws(() => saveDraft(source(id), q), /revision/);
await assert.rejects(tool(q, "handoff", [id]), /authorized/);
assert.equal(q.row(id).state, "draft");
assert.equal(await q.take(id), null);
assert.ok(existsSync(join(dir, "out/chetoori-90.mp4")));
q.close();
console.log("Fixture checks passed");
