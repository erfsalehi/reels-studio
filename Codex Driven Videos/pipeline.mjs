#!/usr/bin/env node
// Run from anywhere. Existing reel.yaml files stay authoritative.
import { readFileSync, readdirSync, existsSync, mkdirSync, symlinkSync, readlinkSync, writeFileSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { parse } from "yaml";
import { tsImport } from "tsx/esm/api";

const home = dirname(fileURLToPath(import.meta.url));
process.chdir(dirname(home));
process.env.REEL_LOW_LOAD = "1";
const library = join(home, "Amsterdam Double Take");
const output = "out/amsterdam-double-take";
const { loadReelData, runGates, formatGate } = await tsImport("../src/lib/gates.ts", import.meta.url);
const child = (...args) => execFileSync(process.execPath, args, { stdio: "inherit" });
const command = (...args) => child("reel.mjs", ...args);
const slugs = () =>
  readdirSync("reels")
    .filter((n) => /^ams-double-take-\d\d$/.test(n))
    .sort();
const deliveries = () => (existsSync(output) ? readdirSync(output) : []);
const need = (v, msg) => {
  if (!v) throw Error(msg);
};
function episode(slug) {
  const dir = join("reels", slug),
    id = slug.slice(-2),
    spec = parse(readFileSync(join(dir, "reel.yaml"), "utf8"));
  const titles = spec.title?.split(" · ");
  need(
    spec.slug === slug && titles?.[0] === "Amsterdam Double Take" && titles[1],
    slug + " needs a matching slug and title",
  );
  const title = titles.slice(1).join(" · ");
  const files = deliveries().filter((f) => f.startsWith(id + "-"));
  const films = files.filter((f) => f.endsWith(".mp4"));
  need(films.length <= 1, "Ambiguous release for " + id);
  const film = films[0] && join(output, films[0]);
  const alt = film && join(output, "cinema", films[0].replace(/\.mp4$/, "-3D.mp4"));
  const cinema = alt && existsSync(alt) ? alt : null;
  const has = (p) => existsSync(join(dir, p));
  const vo = has("audio/vo.wav");
  const missing = ["align.mjs", "render.mjs", "mix.mjs"].filter((f) => !has("three/" + f));
  const status = film ? "Video" : vo ? "Voice recorded" : "Script";
  return { dir, id, spec, slug, title, files, film, cinema, vo, missing, status };
}
function check(ep, voice = false) {
  const { spec, dir, slug } = ep;
  const gates = runGates(loadReelData(dir), voice ? ["brief", "beats", "vo"] : ["brief", "beats"]);
  for (const g of gates) need(g.status !== "fail" && g.status !== "skip", slug + " " + formatGate(g));
  for (const k of ["anchor", "cover", "district", "location", "caption", "notes"])
    need(spec[k]?.trim(), slug + " missing " + k);
  const links = Object.entries(spec.sources || {});
  need(
    links.length && links.every(([label, url]) => label.trim() && new URL(url).protocol === "https:"),
    slug + " needs linked sources",
  );
  need(
    spec.beats.every((b) => b.route === "three" && b.vo.trim() && b.on_screen.trim()),
    slug + " needs voice and Three.js direction per shot",
  );
  return ep;
}
function script(ep) {
  const { id, title, spec: s, slug } = ep;
  const beats = s.beats
    .map((b, i) => "### " + (i + 1) + " · " + b.id + "\n\n" + b.vo + "\n\n*Camera* — " + b.on_screen)
    .join("\n\n");
  return (
    [
      "# " + id + " · " + title,
      "**" + s.location + " · " + s.district + "**",
      "[Edit the episode source](../../../reels/" +
        slug +
        "/reel.yaml) · [Series guide](../../../channels/amsterdam-double-take/channel.md)",
      "## English narration",
      s.beats.map((b) => b.vo).join("\n\n"),
      "## Shot list",
      beats,
      "## Cover",
      s.cover,
      "## Instagram caption",
      s.caption.replace(/^#/gm, "\\#"),
      "## Production notes",
      s.notes,
      "## Sources",
      Object.entries(s.sources)
        .map(([name, url]) => "- [" + name + "](" + url + ")")
        .join("\n"),
    ].join("\n\n") + "\n"
  );
}
function link(target, dest) {
  const rel = relative(dirname(dest), target);
  try {
    symlinkSync(rel, dest);
  } catch (e) {
    if (e.code !== "EEXIST" || readlinkSync(dest) !== rel) throw e;
  }
}
function rebuild() {
  const eps = slugs()
    .map(episode)
    .map((e) => check(e));
  for (const d of ["Scripts", "Videos", "Sources"]) mkdirSync(join(library, d), { recursive: true });
  for (const ep of eps) {
    writeFileSync(join(library, "Scripts", ep.id + ".md"), script(ep));
    link(ep.dir, join(library, "Sources", ep.id));
    for (const name of ep.files.filter((f) => /\.(mp4|jpg|srt|txt)$/.test(f)))
      link(join(output, name), join(library, "Videos", name));
    if (ep.cinema) {
      for (const path of [ep.cinema, ep.cinema.replace(/\.mp4$/, ".jpg")]) {
        if (existsSync(path)) link(path, join(library, "Videos", relative(join(output, "cinema"), path)));
      }
    }
  }
  child("channels/amsterdam-double-take/preview.mjs");
  console.log(
    "Library ready · " +
      eps.length +
      " episodes · " +
      eps.reduce((n, e) => n + Number(Boolean(e.film)) + Number(Boolean(e.cinema)), 0) +
      " videos\n" +
      join(library, "index.html"),
  );
}
function summary(e) {
  return [e.id, e.status.padEnd(14), e.title, e.spec.location].join("  ");
}
function main() {
  const [action = "list", number, flag, ...extra] = process.argv.slice(2);
  need(
    !extra.length && (!flag || (action === "voice" && flag === "--generate") || (action === "qa" && flag === "--cinema")),
    "Unexpected arguments",
  );
  if (action === "library") {
    need(!number, "library covers the series");
    return rebuild();
  }
  if (action === "list" || (action === "check" && !number)) {
    need(!number, "Use plan NN for one episode");
    for (const slug of slugs()) {
      const ep = episode(slug);
      if (action === "check") check(ep);
      console.log(summary(ep));
    }
    return;
  }
  need(/^\d{1,2}$/.test(number || ""), "Use list, check, library, plan NN, voice NN, preview NN, render NN or qa NN");
  const slug = "ams-double-take-" + number.padStart(2, "0");
  need(slugs().includes(slug), "No Amsterdam episode " + number);
  const ep = check(episode(slug));
  const { dir, spec, film, vo, missing } = ep;
  const stage = (name, ...args) => child(join(dir, "three", name + ".mjs"), ...args);
  if (action === "check") return console.log("Passed · " + summary(ep));
  if (action === "plan")
    return console.log(
      JSON.stringify(
        {
          episode: summary(ep),
          source: dir + "/reel.yaml",
          hook: spec.beats[0].vo,
          words: spec.beats
            .map((b) => b.vo)
            .join(" ")
            .split(/\s+/).length,
          shots: spec.beats.length,
          voice: vo ? "recorded" : spec.voice.voice + " · not recorded",
          missingAdapters: missing,
          film: film || null,
          cinema: ep.cinema,
          next: film
            ? "qa"
            : missing.length
              ? "Codex builds the scene and timing, render and mix adapters from the shot list."
              : vo
                ? "preview"
                : "voice",
        },
        null,
        2,
      ),
    );
  if (action === "voice") {
    need(!vo && !film, "Recording or film already exists. Keep this cut and use a new version.");
    need(spec.voice.model?.includes("gemini") && spec.voice.local_timing, "Expected Gemini TTS with local timing");
    mkdirSync(join(dir, "audio"), { recursive: true });
    const args = ["vo", slug, "--provider", "gemini", "--local-timing"];
    return command(...args, ...(flag ? [] : ["--dry-run"]));
  }
  if (action === "qa") {
    const selected = flag === "--cinema" ? ep.cinema : film;
    need(selected, "No rendered episode for the requested edition of " + ep.id);
    check(ep, true);
    return command("qa", selected, "--min-s", String(spec.length.min_s), "--max-s", String(spec.length.max_s));
  }
  need(["preview", "render"].includes(action), "Unknown command " + action);
  need(action !== "render" || !film, "A release already exists. Use qa or create another version.");
  need(!missing.length, "Episode " + ep.id + " still needs its own scene and " + missing.join(", ") + ". See plan " + ep.id);
  need(vo, "Record and time this episode before rendering");
  stage("align");
  check(ep, true);
  if (action === "preview") return stage("render", "--full");
  stage("render", "--full", "film");
  stage("mix", "--full", "--mux");
  const result = episode(slug);
  need(result.film, "The mix stage did not create an episode MP4");
  command("qa", result.film, "--min-s", String(spec.length.min_s), "--max-s", String(spec.length.max_s));
  rebuild();
}
try {
  main();
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
