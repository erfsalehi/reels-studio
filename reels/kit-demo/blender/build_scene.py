"""kit-demo: Bounce the ball drops in, hops right, bonks a box that pops into a star. One scene per beat.

Headless:  node reel.mjs blender kit-demo blender/build_scene.py
MCP:       the two-line bootstrap in blender/README.md.
Every frame number below is derived from timing.json, so a new voice-over re-times the animation.
"""
import reelkit as rk
from reelkit import anim, camera, materials as mats, shapes

REEL = rk.paths.reel_dir()
STYLE = rk.style.load(REEL)
TOON = rk.style.toon(STYLE)
T = rk.timing.load(REEL)
SHOTS = {s.beat: s for s in rk.timing.shots(T)}
OUT = TOON["outline"]

rk.scene.reset()

# ---------------------------------------------------------------- look (shared by every shot)
M = {
    "ball": mats.toon_from_style("M_Ball", rk.style.palette(STYLE, 0), STYLE, spec=0.6),
    "star": mats.toon_from_style("M_Star", rk.style.palette(STYLE, 1), STYLE, spec=0.5),
    "box": mats.toon_from_style("M_Box", rk.style.palette(STYLE, 2), STYLE),
    "eye": mats.toon("M_EyeWhite", "#FFFFFF", bands=1),
    "pupil": mats.emission("M_Pupil", "#1B1B2F"),
    "ground": mats.toon("M_Ground", "#BDE7A8", bands=2, shadow=0.8, shadow_tint="#B9C3F2"),
}
WORLD = rk.world.gradient(top="#6EC6FF", bottom="#E9F7FF", ambient=0.25)


def environment(sc):
    env = rk.scene.collection("ENV", scene=sc)  # one collection, linked into every shot
    if not env.objects:
        mats.assign(shapes.plane("Ground", 60, env), M["ground"])
        rk.lights.toon_rig(env)
    sc.world = WORLD


def ball(sc, x):
    b = shapes.sphere(f"Bounce_{sc.name}", 0.5, sc, location=(x, 0, 0))
    mats.assign(b, M["ball"], OUT)
    for side in (-1, 1):
        e = shapes.sphere(f"Eye_{sc.name}_{side}", 0.1, sc, location=(0.17 * side, -0.4, 0.55), origin="center",
                          squash=(0.8, 0.55, 1.35))
        mats.assign(e, M["eye"], OUT * 0.5)
        p = shapes.sphere(f"Pupil_{sc.name}_{side}", 0.055, sc, location=(0.17 * side, -0.47, 0.55),
                          origin="center", squash=(0.8, 0.5, 1.3))
        mats.assign(p, M["pupil"])
        e.parent = p.parent = b
    return rk.safe.mark(b)


def box(sc, x):
    bx = shapes.box(f"Box_{sc.name}", (0.85, 0.85, 0.85), 0.1, sc, location=(x, 0.1, 0))
    return rk.safe.mark(mats.assign(bx, M["box"], OUT))


def shot(beat):
    s = SHOTS[beat]
    sc = rk.scene.make_shot_scene(s.name, s.frames)
    environment(sc)
    rk.render.apply(sc, STYLE, "final")
    return s, sc


# ---------------------------------------------------------------- shot 1: the drop (hook: already falling on frame 1)
s, sc = shot("drop")
b = ball(sc, 0.0)
landed = anim.drop(b, 1, 8, base_z=0.0, height=2.0)
anim.key_transform(b, landed + 4, rot=(0, 0, 0), ease="out:back")
anim.key_transform(b, landed + 12, rot=(0, 0, -35), ease="out")       # look left...
anim.key_transform(b, landed + 26, rot=(0, 0, 35), ease="out")        # ...look right
anim.key_transform(b, landed + 40, rot=(0, 0, 0), ease="smooth")
anim.bob(b, 0.04, 30, frame_start=landed + 2, frame_end=s.last, blend=6)
cam = camera.rig("Cam_01", location=(0.3, -4.4, 1.7), target=(0, 0, 0.3), lens=45, scene=sc)
camera.push_in(cam, 1, s.last, amount=0.15)
camera.key(cam, 1, target=(0, 0, 1.25), ease="out")        # tilt down with the fall
camera.key(cam, 12, target=(0, 0, 0.3), ease="linear")
camera.shake(cam, 8, 20, amplitude=0.05, seed=1)

# ---------------------------------------------------------------- shot 2: three hops toward the box
s, sc = shot("hop")
b = ball(sc, -1.2)
box(sc, 2.5)
f, air = 4, max(6, (s.frames - 4) // 3 - 13)  # three hops fill the beat (each takes air + 13 frames)
for i in range(3):
    f = anim.hop(b, f, base_z=0.0, height=0.9 + 0.2 * i, air=air, travel=(0.85, 0), spin=0 if i < 2 else 360)
cam = camera.rig("Cam_02", location=(-1.2, -5.5, 1.7), target=(-0.9, 0, 0.5), lens=40, scene=sc)
camera.pan(cam, 1, s.last, offset=(2.95, 0, 0))

# ---------------------------------------------------------------- shot 3: bonk, the box becomes a star
s, sc = shot("pop")
b = ball(sc, 1.25)
bx = box(sc, 2.5)
star = rk.safe.mark(mats.assign(shapes.star(f"Star_{sc.name}", outer=0.75, inner=0.33, depth=0.3, where=sc,
                                            location=(2.5, 0.1, 1.15)), M["star"], OUT))
star.scale = (0.001,) * 3
bonk = s.at(0.12)
anim.key_transform(b, 1, loc=(1.25, 0, 0), scale=1.0, ease="out")
anim.key_transform(b, bonk - 6, loc=(1.1, 0, 0), scale=(1.15, 1.15, 0.78), ease="in:quad")    # wind-up
anim.key_transform(b, bonk, loc=(1.68, 0, 0), scale=(0.72, 1.2, 1.2), ease="out:quad")   # splat on the box
anim.key_transform(b, bonk + 4, loc=(1.3, 0, 0), scale=(1.08, 0.95, 0.95), ease="out")
anim.key_transform(b, bonk + 12, loc=(1.15, 0, 0), scale=1.0, ease="smooth")
anim.key_transform(bx, bonk, scale=1.0, ease="out:quad")
anim.key_transform(bx, bonk + 3, scale=(1.2, 1.2, 0.8), ease="out:back")
anim.key_transform(bx, bonk + 10, scale=1.0, ease="smooth")
anim.wobble(bx, "rotation_euler", 1, 9, 8, frame_start=bonk, frame_end=bonk + 26, blend=8)
gone = anim.pop_out(bx, s.at(0.4), frames=6)
anim.pop(star, gone - 2, scale=1.0, frames=10, overshoot=1.35)
anim.key_transform(star, gone, rot=(0, 0, 0), ease="out:cubic")
anim.key_transform(star, gone + 20, rot=(0, 0, 360), ease="smooth")
anim.wobble(star, "rotation_euler", 1, 12, 30, frame_start=gone + 20, blend=8)
anim.bob(star, 0.12, 36, frame_start=gone + 8, blend=8)
anim.hop(b, s.at(0.66), base_z=0.0, height=0.8, air=12)                                   # happy hop
cam = camera.rig("Cam_03", location=(1.1, -5.2, 1.8), target=(1.8, 0, 0.55), lens=33, scene=sc)
camera.orbit(cam, 1, s.last, degrees=-22, rise=0.4)
camera.shake(cam, bonk, bonk + 10, amplitude=0.06, seed=3)

print("SAVED", rk.scene.save(REEL), [(sc.name, sc.frame_end) for sc in rk.scene.shot_scenes()])
