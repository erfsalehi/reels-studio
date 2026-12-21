import { readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const dir = fileURLToPath(new URL("../", import.meta.url));
const spec = parse(readFileSync(dir + "reel.yaml", "utf8"));
// Phrase boundaries manually matched to the reviewed recording. The slash is a line break.
const phrases = [
  [0, 1.9, "Trams used to move/sideways"],
  [1.9, 2.7, "inside/De Hallen."],
  [3.1, 3.54, "Here’s/how."],
  [4.27, 6.12, "That shortcut/from Tollensstraat"],
  [6.2, 7.67, "to/Ten Katemarkt?"],
  [8.04, 9.76, "It used to be/the transfer hall"],
  [9.76, 11.38, "of an electric/tram depot."],
  [11.98, 14.12, "The depot opened in/nineteen oh five."],
  [14.34, 15.77, "Its storage and/repair halls"],
  [15.77, 17.49, "were at right angles/to the passage."],
  [17.71, 19.09, "So how did/a tram get"],
  [19.09, 20.56, "from one hall/to another"],
  [20.56, 21.57, "without/turning?"],
  [22.19, 23.98, "This is a/transfer table."],
  [24.17, 25.79, "In Dutch,/a rolwagen."],
  [26.51, 27.88, "A tram rolled/straight onto"],
  [27.88, 28.72, "the rails/on top,"],
  [28.87, 29.52, "then/stopped."],
  [29.81, 30.54, "Look/underneath."],
  [30.99, 32.96, "The platform had/its own wheels,"],
  [32.96, 34.2, "set at/ninety degrees"],
  [34.2, 35.39, "to the/tram’s wheels."],
  [35.64, 37.57, "That’s what carried/the tram sideways."],
  [38.02, 39.14, "Once the tracks/lined up,"],
  [39.29, 40.77, "the tram rolled/straight off."],
  [41.2, 43.46, "When De Hallen/reopened in twenty fourteen,"],
  [43.64, 45.55, "two clues were left/in plain sight."],
  [45.83, 46.84, "The rails/in the floor,"],
  [47.17, 48.8, "and the original/stone numbers"],
  [48.89, 50.09, "marking/each hall."],
];
const voice = readFileSync(dir + "audio/vo.wav");
const take = createHash("sha256").update(voice).digest("hex");
if (take !== "13bbf84b6e77d5f59478f7a5a98dc97ffac097551dfb691d1c7204b108c6e189")
  throw Error("Review phrase timings for this voice take");
const words = [];
for (let [a, b, text] of phrases) {
  const parts = text.replace("/", " ").split(" "),
    sizes = parts.map((w) => Math.max(2, w.length) ** 0.76);
  let pos = a;
  for (let i = 0; i < parts.length; i++) {
    const stop = pos + ((b - a) * sizes[i]) / sizes.reduce((x, y) => x + y);
    words.push({ text: parts[i], start: +pos.toFixed(3), end: +stop.toFixed(3) });
    pos = stop;
  }
}
if (words.map((w) => w.text).join(" ") !== spec.beats.map((b) => b.vo).join(" ")) throw Error("Captions must match the narration.");
writeFileSync(dir + "audio/vo_words.json", JSON.stringify(words, null, 1) + "\n");
execFileSync(process.execPath, ["reel.mjs", "timing", spec.slug], { stdio: "inherit" });
const { total_frames } = JSON.parse(readFileSync(dir + "timing.json", "utf8"));
const cards = phrases.map(([a, b, txt], i) => [
  Math.round(a * 30) / 30,
  ...txt.replace("nineteen oh five", "1905").replace("twenty fourteen", "2014").replace("ninety degrees", "90°").split("/"),
]);
writeFileSync(dir + "three/cards.json", JSON.stringify({ total_frames, cards }, null, 1) + "\n");
const stamp = (t) => new Date(Math.round(t * 1000)).toISOString().slice(11, 23).replace(".", ",");
writeFileSync(
  dir + "../../out/amsterdam-double-take/01-The-Sideways-Tram.srt",
  phrases.map(([a, b, text], i) => i + 1 + "\n" + stamp(a) + " --> " + stamp(b) + "\n" + text.replace("/", "\n") + "\n").join("\n"),
);
