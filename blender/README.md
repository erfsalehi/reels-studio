# reelkit: the shared Blender library

Every reel's `blender/build_scene.py` is built on `reelkit` and contains only what is unique to that
reel (its characters, staging and timing). Needs Blender 5.2 LTS or newer; bundled Python only.
Shared helpers belong here, not in a reel script: if you write one, add it to reelkit with a test.

## Conventions

- **One scene per shot**, named `shot_01`, `shot_02`, ... in beat order, each with **local frames
  1..N** (N = the beat's `frames` in `timing.json`). Never hard-code frame counts: read them from timing.
- Output: `reels/<slug>/renders/<scene>/0001.png ... N.png` (8-bit PNG, 1080x1920, 30 fps).
- Review stills: `reels/<slug>/renders/<scene>/review/r<round>_<frame:04d>.png`.
- Saved scene: `reels/<slug>/blender/scene.blend` (render paths are stored relative to it).
- Look comes from `reels/<slug>/style.json` (the resolved style pack, written by `reel blender`).
- Ease names (`anim`): `out` (default, cubic), `in`, `inout`, `out:quad|cubic|quart|quint|sine|expo|circ`,
  `back[:amount]`, `bounce`, `elastic`, `linear`, `hold`, `smooth` (Bezier). An ease applies to the
  segment that **starts** at the key it is set on.
- Units: metres, degrees in helper arguments (radians only where Blender data is set directly).

## Modules (`import reelkit as rk`)

| module | key functions |
|---|---|
| `paths` | `reel_dir()` (from `--reel`, then `$REEL_DIR`, then the saved .blend), `blend_path(reel)`, `shot_dir(scene, reel)`, `review_dir(scene, reel)`, `parser()` + `parse(p)` for args after `--` |
| `style` | `load(reel) -> dict`, `toon(style) -> {bands, outline, rim}`, `palette(style, i)` |
| `timing` | `load(reel)`, `shots(t) -> [Shot(name, beat, frames, start_frame, ...)]`, `shot(t, beat_id)`, `beat(t, id) -> (start_frame, frames)`, `sec_to_frame(s)`, `Shot.at(fraction)`, `Shot.local(seconds)`, `Shot.middle/last`, `word_frames(shot, reel)` |
| `scene` | `reset()` (empties the file and purges orphans), `make_shot_scene(name, frames, world=None)`, `shot_scenes()`, `collection(name, scene)`, `add(name, data, where, location, parent)`, `link(obj, where)`, `active(scene)` (context manager), `save(reel)`, `orphans()` |
| `color` | `rgb(hex)`, `rgba(hex, alpha=None)` (linear; with or without `#`), `as_rgba(c)`, `mix(a, b, t)` |
| `materials` | `toon(name, color, bands=3, shadow=0.55, shadow_tint=None, rim=0, spec=0)`, `toon_from_style(name, color, style, **kw)`, `flat(name, color, roughness, metallic, emission)`, `emission(name, color, strength=1)`, `outline(obj, thickness=0.025, color)`, `assign(obj, mat, outline_thickness=None)` |
| `shapes` | `sphere(name, radius, where, location, origin="bottom", squash)`, `box(name, size, bevel)`, `cylinder(...)`, `star(name, points, outer, inner, depth)`, `plane(name, size)`: origins at the bottom so squash stays grounded |
| `render` | `apply(scene, look_or_style, quality="final"\|"review", out_dir=None, pct=100, **overrides)`, `settings(...)`, `render_animation(scene)`, `render_still(scene, frame, path)`, `LOOKS` |
| `camera` | `rig(name, location, target, lens=35, scene=, fstop=None, fstop_min=2.8, focus=None) -> Rig(cam, target)`, `key(rig, frame, location=, target=, lens=, ease="linear")`, `push_in(rig, f0, f1, amount)`, `pan(rig, f0, f1, offset)`, `orbit(rig, f0, f1, degrees, rise=0)`, `shake(rig, f0, f1, amplitude, seed)`, `handheld(rig, f0, f1, amount, seed)` |
| `lights` | `toon_rig(where) -> {key, fill}`, `three_point(target, distance)`, `sun(...)`, `area(...)`, `base_energy(light)`, `key_energy(light, frame, factor, ease)` |
| `world` | `solid(color, ambient=0.3, scenes=())`, `gradient(top, bottom, ambient=0.3, low, high, scenes=())`: the camera sees the colour, the scene is lit by `ambient` |
| `anim` | `key(target, data_path, frame, value=None, ease="out", index=-1)`, `key_transform(obj, frame, loc=, rot=, scale=, ease=)`, `drop(obj, f_start, f_land, base_z, height)`, `hop(obj, frame, base_z, height, air, travel, spin)`, `pop(obj, frame, scale, frames, overshoot)`, `pop_out(obj, frame)`, `wobble(target, path, index, amplitude, period)`, `bob(obj, amplitude, period)`, `spin(obj, frame, frames_per_turn)`, `cycle(...)`, `jitter(...)`, `visible(obj, frame, on)`, `show_between(obj, f_in, f_out)`, `fcurve(target, path, index)` |
| `text` | `label(body, size, font_name="montserrat"\|"bangers", material, location, rotation)`: 3D type in the world only; captions and on-screen text belong to the compositor |
| `review` | `render_frames(scene, frames=None, round_n=1, pct=50, samples=None) -> [paths]`, `auto_frames(scene)` |
| `safe` | `mark(obj)`, `inside(scene, obj_or_point, frame) -> (ok, box_px)`, `bbox(scene, obj, frame)`, `project(scene, point)`, `check_scene(scene, frames=None)`. Safe zone: x 90-990, y 250-1420 |

Looks (`render.LOOKS`): `toon` = Standard view transform (a flat colour renders as the hex you picked;
keep emission <= 1), 64/16 samples; `studio` = AgX Medium High Contrast; `cinematic` = AgX High
Contrast + bloom + vignette. Motion blur is on (shutter 0.5) for every look.

## Skeleton of a build script

```python
import reelkit as rk
from reelkit import anim, camera, materials as mats, shapes

REEL = rk.paths.reel_dir(); STYLE = rk.style.load(REEL); T = rk.timing.load(REEL)
rk.scene.reset()
for s in rk.timing.shots(T):
    sc = rk.scene.make_shot_scene(s.name, s.frames)
    rk.render.apply(sc, STYLE, "final")
    ...  # cast, lights, camera.rig(..., scene=sc), anim.* using s.at(0.5), s.last
rk.scene.save(REEL)
```
`reels/kit-demo/blender/build_scene.py` is a complete example.

## Running

Headless (what `node reel.mjs blender <slug> <script.py>` runs):
```
blender -b --factory-startup --python-exit-code 1 --python-expr "import sys; sys.path.insert(0, r'<repo>/blender')" \
    --python <script.py> -- --reel <repo>/reels/<slug> [args]
```

Tools (same prefix, then `--python blender/tools/<tool>.py -- ...`):
- `review_render.py --reel <dir> [--blend <path>] --scene shot_01 --frames auto|1,40,75 --round N [--pct 50]`
  prints one line `REVIEW_JSON {"files": [...]}`.
- `render_shots.py --reel <dir> [--blend <path>] [--scenes a,b] --quality final|review [--pct 100]`
  prints `SHOT_JSON {"scene", "frames", "dir"}` per scene; non-zero exit if any scene fails or is short.
- `safe_check.py --reel <dir> [--scenes a,b] [--objects A,B]` prints `SAFE_JSON {...}` per scene.

Live Blender through MCP `execute_blender_code` (no `--` args there). Bootstrap, two lines:
```python
import os, sys; sys.path.insert(0, r"<repo>/blender"); os.environ["REEL_DIR"] = r"<repo>/reels/<slug>"
[sys.modules.pop(m) for m in list(sys.modules) if m.split(".")[0] == "reelkit"]; exec(open(r"<repo>/reels/<slug>/blender/build_scene.py").read())
```
The second line drops cached reelkit modules so library edits take effect, then runs the build.
`scene.reset()` makes re-running safe (no `.001` copies), and it wipes the open file.

## Tests

```
blender -b --factory-startup --python-exit-code 1 --python-expr "import sys; sys.path.insert(0, r'<repo>/blender')" \
    --python blender/tests/run_tests.py
```
Prints `REELKIT_TESTS ran=N failures=F errors=E`; exit code is non-zero on failure. Run them after any
change to reelkit.

## Blender 5.x API notes (verified on 5.3.0)

- Keyframes live in layered actions: `anim_utils.animdata_get_channelbag_for_assigned_slot(id.animation_data).fcurves`;
  `Action.fcurves` no longer exists. `anim.fcurve()` wraps this.
- Rendering or `frame_set` on a scene that is not the window's scene does not apply its animation:
  every render goes through `scene.active(sc)`.
- The compositor tree is `scene.compositor_effects[i].node_group` in 5.3 (`compositing_node_group` is a
  deprecated alias); Glare type, Blur size etc. are input sockets, not node properties.
- `image_settings.media_type = "IMAGE"` precedes `file_format`. Engine id is `BLENDER_EEVEE`; motion blur is
  `scene.render.use_motion_blur` / `motion_blur_shutter`.
- AgX looks are named `"AgX - Medium High Contrast"` etc. (the prefix is required).
- A sun of energy pi lights a facing white diffuse surface to exactly 1.0.
