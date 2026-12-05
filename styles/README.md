# Style packs

A style pack is one look, defined once in `styles/<name>/style.yaml` and named by any reel
(`style: <name>` in `reel.yaml`). Schema: `src/schema/style.ts` (`StylePack`). `reel blender`
writes the resolved pack to `reels/<slug>/style.json` for Blender, which has no YAML parser.

| field | read by | what it holds |
|---|---|---|
| `name`, `description` | everyone | id (lower-case, dashes) and a one-paragraph description of the look |
| `routes` | director | production routes that suit the look, best first (`blender`, `layers`, `code`, `image`, `video`) |
| `palette` | reelkit, director | default hex colours (a reel's own `palette` overrides it) |
| `blender` | `blender/reelkit` | `look` (`toon`/`studio`/`cinematic`), `view_transform`, `view_look`, `exposure`, `samples_final`, `samples_review`, `motion_blur`, `shutter`, `toon: {bands, outline, rim}`; keys documented in `blender/reelkit/render.py` |
| `caption` | CLI, compositor | caption theme merged under the reel's own (`style`, `font`, `emphasisColor`, `fontSize`, ...) |
| `prompts` | CLI | `style` prepended to every image prompt, `suffix` appended (always forbid text) |
| `critic` | reel-critic agent | what PASS means for this look, one check per line |
| `assets` | director | where assets for this look come from, cheapest first |
| `motion` | director | preferred camera moves and easing |

Packs: `cartoon` (toon shading, outlines, snappy squash-and-stretch) and `custom` (neutral studio
defaults, the starting point for a one-off look).

## Adding a pack

1. Copy `styles/custom/` to `styles/<name>/` and set `name: <name>`.
2. Fill every field. Pick the closest `blender.look` preset and override only what differs.
3. Validate:
   `npx tsx -e 'import {StylePack} from "./src/schema"; import YAML from "yaml"; import fs from "node:fs"; console.log(StylePack.safeParse(YAML.parse(fs.readFileSync("styles/<name>/style.yaml","utf8"))).success)'`
4. Make one short test reel in the look and check the review frames before using it for real work.
