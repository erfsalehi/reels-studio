"""reelkit tests. Run inside Blender:

blender -b --factory-startup --python-exit-code 1 --python-expr "import sys; sys.path.insert(0, r'<repo>/blender')" \
    --python blender/tests/run_tests.py

Exit code is non-zero if any test fails.
"""
import json
import math
import os
import subprocess
import sys
import tempfile
import unittest
import warnings

HERE = os.path.dirname(os.path.abspath(__file__))
BLENDER_DIR = os.path.dirname(HERE)
if BLENDER_DIR not in sys.path:
    sys.path.insert(0, BLENDER_DIR)

import bpy  # noqa: E402

import reelkit as rk  # noqa: E402
from reelkit import anim, color, materials, paths, render, review, safe, scene, timing  # noqa: E402

TIMING_FIXTURE = {
    "fps": 30, "total_frames": 75, "total_s": 2.5, "vo_start_frame": 0, "vo_end_s": 2.2,
    "beats": [
        {"id": "hook", "start_s": 0.0, "end_s": 1.0, "start_frame": 0, "frames": 30, "words": [0, 3]},
        {"id": "pay", "start_s": 1.0, "end_s": 2.5, "start_frame": 30, "frames": 45, "words": None},
    ],
}


def make_reel(root, slug="t", style=None, timing_data=None):
    reel = os.path.join(root, "reels", slug)
    os.makedirs(os.path.join(reel, "blender"), exist_ok=True)
    if style is not None:
        with open(os.path.join(reel, "style.json"), "w") as f:
            json.dump(style, f)
    if timing_data is not None:
        with open(os.path.join(reel, "timing.json"), "w") as f:
            json.dump(timing_data, f)
    return reel


def simple_shot(name="shot_01", frames=3, moving=True):
    """A shot scene with a camera, a light and a toon sphere."""
    sc = scene.make_shot_scene(name, frames)
    rk.world.solid("#FFFFFF", scenes=[sc])
    rk.lights.toon_rig(sc)
    ball = rk.shapes.sphere("Ball", 0.5, sc)
    materials.assign(ball, materials.toon("M_Ball", "#FF6B6B"), 0.02)
    if moving:
        anim.key(ball, "location", 1, (-0.5, 0, 0), "linear")
        anim.key(ball, "location", frames, (0.5, 0, 0), "linear")
    rk.camera.rig("Cam", location=(0, -5, 1), target=(0, 0, 0.5), scene=sc)
    return sc, ball


class Env:
    """Temporarily set/unset REEL_DIR."""

    def __init__(self, value):
        self.value, self.old = value, None

    def __enter__(self):
        self.old = os.environ.get("REEL_DIR")
        if self.value is None:
            os.environ.pop("REEL_DIR", None)
        else:
            os.environ["REEL_DIR"] = self.value

    def __exit__(self, *a):
        if self.old is None:
            os.environ.pop("REEL_DIR", None)
        else:
            os.environ["REEL_DIR"] = self.old


class Base(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory(prefix="reelkit_")
        self.root = self.tmp.name
        scene.reset()

    def tearDown(self):
        self.tmp.cleanup()


class TestColor(unittest.TestCase):
    def test_hex_to_linear(self):
        self.assertEqual(color.rgb("#FFFFFF"), (1.0, 1.0, 1.0))
        self.assertEqual(color.rgb("000000"), (0.0, 0.0, 0.0))
        self.assertAlmostEqual(color.rgb("#808080")[0], 0.2158605, places=5)
        self.assertEqual(color.rgb("#F00"), color.rgb("FF0000"))
        self.assertAlmostEqual(color.rgba("#FF000080")[3], 128 / 255)
        self.assertEqual(color.rgba("#00FF00", 0.5)[3], 0.5)
        self.assertEqual(color.as_rgba((0.1, 0.2, 0.3)), (0.1, 0.2, 0.3, 1.0))
        with self.assertRaises(ValueError):
            color.rgb("#12345")


class TestAnim(Base):
    def test_key_sets_interpolation_and_easing(self):
        ob = scene.add("O", None)
        anim.key(ob, "location", 1, (0, 0, 0), "out:quad")
        anim.key(ob, "location", 11, (1, 0, 0), "linear")
        for i in range(3):
            kp = anim.fcurve(ob, "location", i).keyframe_points
            self.assertEqual((kp[0].interpolation, kp[0].easing), ("QUAD", "EASE_OUT"))
            self.assertEqual(kp[1].interpolation, "LINEAR")
        fc = anim.fcurve(ob, "location", 0)
        self.assertAlmostEqual(fc.evaluate(6), 1 - 0.5 ** 2, places=4)  # quad ease-out at t=0.5 is 0.75
        anim.key(ob, "location", 1, 0.0, "in:expo", index=2)
        kz = anim.fcurve(ob, "location", 2).keyframe_points[0]
        self.assertEqual((kz.interpolation, kz.easing), ("EXPO", "EASE_IN"))
        kx = anim.fcurve(ob, "location", 0).keyframe_points[0]
        self.assertEqual(kx.interpolation, "QUAD", "keying one channel must not touch the others")

    def test_key_on_nested_struct_and_back(self):
        m = materials.toon("M", "#FF0000")
        sock = m.node_tree.nodes["RK_Base"].outputs[0]
        (kp0, *_) = anim.key(sock, "default_value", 1, color.rgba("#FF0000"), "back:2.5")
        self.assertEqual((kp0.interpolation, kp0.easing, round(kp0.back, 3)), ("BACK", "EASE_OUT", 2.5))
        kps = anim.key(sock, "default_value", 1, None, "smooth")
        self.assertEqual(len(kps), 4)
        self.assertTrue(all(k.interpolation == "BEZIER" and k.easing == "AUTO" for k in kps))

    def test_parse_ease(self):
        self.assertEqual(anim.parse_ease("inout:sine")[:2], ("SINE", "EASE_IN_OUT"))
        self.assertEqual(anim.parse_ease("hold")[0], "CONSTANT")
        with self.assertRaises(ValueError):
            anim.parse_ease("sideways")
        self.assertAlmostEqual(anim.ease_value("out:quad", 0.5), 0.75)
        self.assertAlmostEqual(anim.ease_value("inout", 0.5), 0.5)

    def test_moves(self):
        ob = rk.shapes.sphere("Ball", 0.5)
        settle = anim.drop(ob, 1, 10, base_z=0.0, height=3.0)
        fz = anim.fcurve(ob, "location", 2)
        self.assertAlmostEqual(fz.evaluate(1), 3.0, places=4)
        self.assertAlmostEqual(fz.evaluate(10), 0.0, places=4)
        self.assertAlmostEqual(anim.fcurve(ob, "scale", 2).evaluate(settle), 1.0, places=4)
        self.assertLess(anim.fcurve(ob, "scale", 2).evaluate(12), 0.8, "squash on landing")
        end = anim.hop(ob, settle, 0.0, height=1.0, travel=(1.0, 0.0))
        self.assertGreater(fz.evaluate(settle + 5 + 7), 0.9, "apex reached")
        self.assertAlmostEqual(anim.fcurve(ob, "location", 0).evaluate(end), 1.0, places=4)
        anim.bob(ob, 0.1, 20, frame_start=end)
        self.assertEqual(fz.modifiers[0].type, "FNGENERATOR")
        star = scene.add("Star", None)
        anim.spin(star, 1, frames_per_turn=30)
        self.assertAlmostEqual(anim.fcurve(star, "rotation_euler", 2).evaluate(61), 4 * math.pi, places=3)
        anim.show_between(star, 5, 20)
        hr = anim.fcurve(star, "hide_render", 0)
        self.assertEqual([hr.evaluate(f) for f in (1, 5, 19, 20)], [1.0, 0.0, 0.0, 1.0])

    def test_shake_leaves_end_pose(self):
        sc, _ = simple_shot(frames=40, moving=False)
        r = rk.camera.rig("Cam2", location=(0, -5, 1), target=(0, 0, 0.5), scene=sc)
        rk.camera.push_in(r, 1, 40, 0.2)
        before = anim.fcurve(r.cam, "location", 0).evaluate(40)
        rk.camera.shake(r, 5, 25, amplitude=0.1, seed=4)
        fx = anim.fcurve(r.cam, "location", 0)
        self.assertAlmostEqual(fx.evaluate(40), before, places=5)
        self.assertGreater(max(abs(fx.evaluate(f) - before) for f in range(10, 20)), 1e-3)


class TestRender(Base):
    def test_apply_each_look_and_quality(self):
        reel = make_reel(self.root)
        sc = scene.make_shot_scene("shot_01", 10)
        with Env(reel):
            for look in render.LOOKS:
                for q in render.QUALITIES:
                    s = render.apply(sc, look, q)
                    self.assertEqual(sc.render.engine, "BLENDER_EEVEE")
                    self.assertEqual((sc.render.resolution_x, sc.render.resolution_y), (1080, 1920))
                    self.assertEqual((sc.render.fps, sc.render.fps_base), (30, 1.0))
                    self.assertTrue(sc.render.use_motion_blur)
                    self.assertAlmostEqual(sc.render.motion_blur_shutter, 0.5)
                    self.assertEqual(sc.eevee.taa_render_samples, s["samples_final" if q == "final" else "samples_review"])
                    want_vt = "Standard" if look == "toon" else "AgX"
                    self.assertEqual(sc.view_settings.view_transform, want_vt)
                    self.assertEqual(sc.view_settings.look, "None" if look == "toon" else s["view_look"])
                    im = sc.render.image_settings
                    self.assertEqual((im.file_format, im.color_depth, im.color_mode), ("PNG", "8", "RGB"))
                    want = os.path.join(reel, "renders", "shot_01", "0001.png")
                    self.assertEqual(os.path.normpath(bpy.path.abspath(sc.render.frame_path(frame=1))), os.path.normpath(want))
                    self.assertEqual(sc.render.use_compositing, look == "cinematic")
        fx, ng = render._effect_group(sc)
        self.assertIsNotNone(ng, "cinematic builds a compositor group")
        render.apply(sc, "toon", "final", out_dir=os.path.join(self.root, "x"))
        self.assertIsNone(render._effect_group(sc)[1], "toon removes it again")

    def test_style_block_overrides(self):
        sc = scene.make_shot_scene("shot_01", 5)
        style = {"name": "x", "blender": {"look": "studio", "motion_blur": False, "samples_review": 7, "view_look": "AgX - Punchy"}}
        render.apply(sc, style, "review", out_dir=self.root)
        self.assertFalse(sc.render.use_motion_blur)
        self.assertEqual(sc.eevee.taa_render_samples, 7)
        self.assertEqual(sc.view_settings.look, "AgX - Punchy")
        with self.assertRaises(ValueError):
            render.apply(sc, "anime", "final", out_dir=self.root)
        with self.assertRaises(ValueError):
            render.apply(sc, "toon", "draft", out_dir=self.root)

    def test_tiny_render_writes_numbered_files(self):
        reel = make_reel(self.root)
        sc, _ = simple_shot(frames=2)
        with Env(reel):
            render.apply(sc, "toon", "review", pct=10)
        files = render.render_animation(sc)
        self.assertEqual([os.path.basename(f) for f in files], ["0001.png", "0002.png"])
        img = bpy.data.images.load(files[0])
        self.assertEqual(tuple(img.size), (108, 192))
        bpy.data.images.remove(img)
        rv = review.render_frames(sc, [2], round_n=3, pct=10, reel=reel)
        self.assertEqual(rv, [os.path.join(reel, "renders", "shot_01", "review", "r3_0002.png")])
        self.assertTrue(os.path.isfile(rv[0]))
        self.assertEqual(sc.render.resolution_percentage, 10, "review restores the percentage it found")


class TestScene(Base):
    def test_reset_leaves_no_orphans(self):
        sc, _ = simple_shot()
        scene.make_shot_scene("shot_02", 4)
        render.apply(sc, "cinematic", "final", out_dir=self.root)
        bpy.data.images.new("Tmp", 4, 4)
        bpy.data.node_groups.new("NG", "ShaderNodeTree")
        rk.text.label("Hi", where=sc, material=materials.emission("M_T", "#000000"))
        scene.reset()
        scene.reset()  # twice: idempotent
        self.assertEqual(scene.orphans(), [])
        self.assertEqual(len(bpy.data.scenes), 1)
        for attr in ("objects", "meshes", "materials", "node_groups", "worlds", "cameras", "lights", "collections", "curves"):
            self.assertEqual(len(getattr(bpy.data, attr)), 0, attr)
        self.assertEqual([i.name for i in bpy.data.images if i.type == "IMAGE"], [])

    def test_make_shot_scene(self):
        a = scene.make_shot_scene("shot_01", 75)
        b = scene.make_shot_scene("shot_02", 12)
        self.assertEqual((a.frame_start, a.frame_end, a.render.fps), (1, 75, 30))
        self.assertEqual((b.frame_start, b.frame_end), (1, 12))
        self.assertEqual(len(bpy.data.scenes), 2, "the reset scene is reused for the first shot")
        self.assertEqual([s.name for s in scene.shot_scenes()], ["shot_01", "shot_02"])
        with self.assertRaises(ValueError):
            scene.make_shot_scene("shot_01", 5)

    def test_save_makes_render_paths_relative(self):
        reel = make_reel(self.root)
        sc, _ = simple_shot()
        with Env(reel):
            render.apply(sc, "toon", "final")
            path = scene.save()
        self.assertEqual(path, os.path.join(reel, "blender", "scene.blend"))
        self.assertEqual(sc.render.filepath, "//../renders/shot_01/")
        self.assertEqual(os.path.normpath(bpy.path.abspath(sc.render.frame_path(frame=1))),
                         os.path.normpath(os.path.join(reel, "renders", "shot_01", "0001.png")))


class TestPaths(Base):
    def test_reel_dir_modes(self):
        reel_a = make_reel(self.root, "a")
        reel_b = make_reel(self.root, "b")
        reel_c = make_reel(self.root, "c")
        with Env(reel_b):
            argv = ["blender", "-b", "--python", "x.py", "--", "--reel", reel_a, "--other", "1"]
            self.assertEqual(paths.reel_dir(argv), reel_a, "--reel wins")
            self.assertEqual(paths.reel_dir(["blender", "--", f"--reel={reel_a}"]), reel_a)
            self.assertEqual(paths.reel_dir([]), reel_b, "then REEL_DIR")
        scene.make_shot_scene("shot_01", 2)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(reel_c, "blender", "scene.blend"))
        with Env(None):
            self.assertEqual(paths.reel_dir([]), reel_c, "then the saved .blend")
        bpy.ops.wm.read_homefile(use_empty=True, use_factory_startup=True)
        with Env(None):
            with self.assertRaises(RuntimeError) as cm:
                paths.reel_dir([])
            self.assertIn("REEL_DIR", str(cm.exception))
        with Env(os.path.join(self.root, "missing")):
            with self.assertRaises(RuntimeError):
                paths.reel_dir([])

    def test_layout(self):
        self.assertEqual(paths.script_args(["b", "--", "--x", "1"]), ["--x", "1"])
        self.assertEqual(paths.script_args(["b"]), [])
        self.assertTrue(os.path.isfile(os.path.join(paths.font_dir(), "Montserrat-Black.ttf")))
        self.assertTrue(os.path.isdir(os.path.join(paths.REPO, "blender", "reelkit")))


class TestStyleAndTiming(Base):
    def test_style(self):
        reel = make_reel(self.root)
        with warnings.catch_warnings(record=True) as w:
            warnings.simplefilter("always")
            st = rk.style.load(reel)
            self.assertTrue(any("style.json" in str(x.message) for x in w))
        self.assertEqual(st["blender"]["look"], "toon")
        reel2 = make_reel(self.root, "s", style={"name": "cartoon", "palette": ["#111111"], "blender": {"look": "toon", "toon": {"bands": 4}}})
        st2 = rk.style.load(reel2)
        self.assertEqual(rk.style.toon(st2)["bands"], 4)
        self.assertEqual(rk.style.toon(st2)["outline"], rk.style.TOON_DEFAULTS["outline"])
        self.assertEqual(rk.style.palette(st2, 3), "#111111")

    def test_timing(self):
        reel = make_reel(self.root, timing_data=TIMING_FIXTURE)
        t = timing.load(reel)
        self.assertEqual(timing.beat(t, "pay"), (30, 45))
        with self.assertRaises(KeyError):
            timing.beat(t, "nope")
        shots = timing.shots(t)
        self.assertEqual([(s.name, s.beat, s.frames) for s in shots], [("shot_01", "hook", 30), ("shot_02", "pay", 45)])
        s2 = shots[1]
        self.assertEqual((s2.middle, s2.last, s2.at(0), s2.at(1)), (23, 45, 1, 45))
        self.assertEqual(s2.local(0.5), 16)
        self.assertEqual(s2.local_from_global(1.5), 16)
        self.assertEqual(timing.sec_to_frame(1.0), 30)
        self.assertEqual(timing.shot(t, "hook").words, (0, 3))
        bad = dict(TIMING_FIXTURE, total_frames=80)
        with self.assertRaises(ValueError):
            timing.load(make_reel(self.root, "bad", timing_data=bad))
        gap = json.loads(json.dumps(TIMING_FIXTURE))
        gap["beats"][1]["start_frame"] = 31
        with self.assertRaises(ValueError):
            timing.load(make_reel(self.root, "gap", timing_data=gap))


class TestMaterials(Base):
    def test_toon_nodes(self):
        m = materials.toon("M", "#2EC4B6", bands=4, rim=0.4, spec=0.5)
        n = m.node_tree.nodes
        for name in ("RK_Base", "RK_ShaderToRGB", "RK_Bands", "RK_Shade", "RK_Rim", "RK_Spec"):
            self.assertIn(name, n)
        cr = n["RK_Bands"].color_ramp
        self.assertEqual((cr.interpolation, len(cr.elements)), ("CONSTANT", 4))
        self.assertEqual(n["RK_ShaderToRGB"].bl_idname, "ShaderNodeShaderToRGB")
        out = next(x for x in n if x.type == "OUTPUT_MATERIAL")
        self.assertTrue(out.inputs["Surface"].is_linked)
        self.assertAlmostEqual(cr.elements[-1].color[0], 1.0, places=5, msg="lit band shows the colour exactly")
        flat = materials.toon("F", "#FFFFFF", bands=1)
        self.assertNotIn("RK_Bands", flat.node_tree.nodes)
        two = materials.toon("T", "#FFFFFF", bands=2)
        self.assertAlmostEqual(two.node_tree.nodes["RK_Bands"].color_ramp.elements[1].position, 0.525, places=3)

    def test_outline(self):
        ob = rk.shapes.box("Box")
        materials.assign(ob, materials.toon("M", "#FF0000"))
        md = materials.outline(ob, 0.03)
        self.assertEqual((md.type, round(md.thickness, 6), md.offset, md.use_flip_normals), ("SOLIDIFY", 0.03, 1.0, True))
        om = ob.data.materials[md.material_offset]
        self.assertTrue(om.use_backface_culling)
        self.assertEqual(materials.outline(ob, 0.05), md, "re-applying updates the same modifier")
        self.assertEqual(len(ob.data.materials), 2)
        self.assertIsNone(materials.outline(rk.shapes.sphere("S"), 0))
        txt = rk.text.label("Hi", material=materials.toon("MT", "#FFFFFF", bands=1))
        self.assertEqual(materials.outline(txt, 0.01).type, "SOLIDIFY")
        self.assertEqual(txt.data.font.name, "Montserrat Black")
        with self.assertRaises(TypeError):
            materials.outline(scene.add("E", None), 0.02)

    def test_lights_and_world(self):
        rig = rk.lights.toon_rig()
        k = rig["key"]
        self.assertEqual(rk.lights.base_energy(k), 3.0)
        rk.lights.key_energy(k, 10, 0.5)
        self.assertAlmostEqual(anim.fcurve(k.data, "energy", 0).evaluate(10), 1.5)
        w = rk.world.gradient("#6EC6FF", "#FFFFFF", ambient=0.2)
        self.assertAlmostEqual(w.node_tree.nodes["RK_Ambient"].inputs["Strength"].default_value, 0.2, places=6)


class TestSafe(Base):
    def test_safe_zone(self):
        sc, ball = simple_shot(frames=10, moving=False)
        x, y, _ = safe.project(sc, (0, 0, 0.5))
        self.assertAlmostEqual(x, 540, delta=1)
        self.assertAlmostEqual(y, 960, delta=1)
        self.assertTrue(safe.inside(sc, (0, 0, 0.5))[0])
        self.assertFalse(safe.inside(sc, (5, 0, 0.5))[0])
        self.assertFalse(safe.inside(sc, (0, -10, 0.5))[0], "behind the camera")
        ok, box = safe.inside(sc, ball, frame=1)
        self.assertTrue(ok, box)
        anim.key(ball, "location", 10, (4, 0, 0))
        anim.key(ball, "location", 1, (0, 0, 0))
        safe.mark(ball)
        bad = safe.check_scene(sc, frames=[1, 10])
        self.assertEqual([(f, n) for f, n, _ in bad], [(10, "Ball")])


class TestTools(Base):
    def _blender(self, script, *args):
        cmd = [bpy.app.binary_path, "-b", "--factory-startup", "--python-exit-code", "1",
               "--python-expr", f"import sys; sys.path.insert(0, r'{BLENDER_DIR}')",
               "--python", os.path.join(BLENDER_DIR, "tools", script), "--", *args]
        return subprocess.run(cmd, capture_output=True, text=True, timeout=600)

    def test_review_and_render_shots_end_to_end(self):
        reel = make_reel(self.root, "demo")
        sc, _ = simple_shot("shot_01", frames=5)
        with Env(reel):
            render.apply(sc, "toon", "final")
            blend = scene.save()
        p = self._blender("review_render.py", "--reel", reel, "--blend", blend, "--scene", "shot_01",
                          "--frames", "auto", "--round", "2", "--pct", "10")
        self.assertEqual(p.returncode, 0, p.stderr[-2000:])
        lines = [x for x in p.stdout.splitlines() if x.startswith("REVIEW_JSON ")]
        self.assertEqual(len(lines), 1, p.stdout[-2000:])
        files = json.loads(lines[0][len("REVIEW_JSON "):])["files"]
        self.assertEqual([os.path.basename(f) for f in files], ["r2_0001.png", "r2_0003.png", "r2_0005.png"])
        self.assertTrue(all(os.path.isabs(f) and os.path.isfile(f) for f in files))

        p = self._blender("review_render.py", "--reel", reel, "--blend", blend, "--scene", "shot_09")
        self.assertNotEqual(p.returncode, 0, "missing scene must fail")

        p = self._blender("render_shots.py", "--reel", reel, "--blend", blend, "--quality", "review", "--pct", "10")
        self.assertEqual(p.returncode, 0, p.stderr[-2000:])
        shots = [json.loads(x[len("SHOT_JSON "):]) for x in p.stdout.splitlines() if x.startswith("SHOT_JSON ")]
        self.assertEqual(shots, [{"scene": "shot_01", "frames": 5, "dir": os.path.join(reel, "renders", "shot_01")}])
        pngs = sorted(f for f in os.listdir(shots[0]["dir"]) if f.endswith(".png"))
        self.assertEqual(pngs, [f"{i:04d}.png" for i in range(1, 6)])


if __name__ == "__main__":
    result = unittest.TextTestRunner(verbosity=2).run(unittest.defaultTestLoader.loadTestsFromModule(sys.modules[__name__]))
    print(f"REELKIT_TESTS ran={result.testsRun} failures={len(result.failures)} errors={len(result.errors)}")
    sys.exit(0 if result.wasSuccessful() else 1)
