import type { Timing } from "../../src/schema";

// Send musical direction and cue times only. The narrator, script and Foley stay separate.
const colours: Record<string, string> = {
  fenjan: "A mischievous, tiptoeing two-note setar figure, warm pizzicato tar and the faintest dry tombak. Sparse 6/8 Persian chamber folk. A few damped santur replies suggest a little water clock. Pause for the culprit, then a short witty cadence. No cinematic swell.",
  water: "Trace a gently descending setar line over a steady low tombak. Let it open into a flowing phrase.",
  wind: "Answer short setar phrases with airy ney notes, separated by silence.",
  ice: "Isolated high santur notes above warm low tar plucks. Slow, spacious, almost no percussion.",
  chapar: "Pass a brisk, uneven four-note figure between tar and setar over muted tombak.",
  aftab: "A bright pair of damped santur notes nudges a lazy tar melody forward. Playful stops and starts.",
  echo: "A single muted setar with long rests. Keep the spectrum and dynamics clear for an echo demonstration.",
};

export function halachiScore(scene?: string, timing?: Timing): string {
  const colour =
    scene && Object.hasOwn(colours, scene)
      ? colours[scene]
      : "A muted setar asks a two-note question. A low tombak answers with a dry fingertip tap.";
  const cues = ["Original Iranian acoustic score for a playful engineering mystery.", colour];
  const beats = timing?.beats;
  if (beats && beats.length >= 5) {
    const at = (index: number) => beats.at(index)!.start_s.toFixed(1) + "s";
    cues.push(
      "0s: open immediately on the question.",
      at(1) + ": repeat the motif with one extra pulse as the first solution fails.",
      at(Math.floor(beats.length / 2)) + ": tighten the rhythm without getting louder.",
      at(-2) + ": let the melody resolve as the mechanism works.",
      at(-1) + ": thin the texture, leave the last joke clear and finish with two quiet plucks before " + timing.total_s.toFixed(1) + "s.",
    );
  } else {
    cues.push("Start with a question. Add a pulse at each setback. Resolve the motif and leave the final joke clear.");
  }
  return cues.join(" ");
}
