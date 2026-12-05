import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { MAC_BLENDER, WIN_BLENDER_ROOT, blenderArgs, findBlender } from "../src/lib/blender";
import { ToolError } from "../src/lib/errors";

const has = (...paths: string[]) => (p: string) => paths.includes(p);

test("BLENDER_EXE wins, and must exist", () => {
  assert.equal(findBlender({ env: { BLENDER_EXE: "/opt/b/blender", PATH: "/usr/bin" }, platform: "linux", exists: has("/opt/b/blender", "/usr/bin/blender") }), "/opt/b/blender");
  assert.throws(() => findBlender({ env: { BLENDER_EXE: "/nope" }, platform: "linux", exists: has() }), /BLENDER_EXE/);
});

test("then blender on PATH", () => {
  const exe = join("/usr/local/bin", "blender");
  assert.equal(findBlender({ env: { PATH: ["/usr/bin", "/usr/local/bin"].join(":") }, platform: "darwin", exists: has(exe, MAC_BLENDER) }), exe);
});

test("then the macOS app bundle", () => {
  assert.equal(findBlender({ env: { PATH: "" }, platform: "darwin", exists: has(MAC_BLENDER) }), MAC_BLENDER);
});

test("then the newest Blender under Program Files on Windows", () => {
  const exe = (v: string) => `${WIN_BLENDER_ROOT}/${v}/blender.exe`;
  const found = findBlender({
    env: { Path: "" },
    platform: "win32",
    listDir: () => ["Blender 4.5", "Blender 5.3", "Blender 5.10", "Other"],
    exists: has(exe("Blender 4.5"), exe("Blender 5.3"), exe("Blender 5.10")),
  });
  assert.equal(found, exe("Blender 5.10"));
});

test("a clear error when nothing is found", () => {
  assert.throws(() => findBlender({ env: {}, platform: "linux", exists: has(), listDir: () => [] }), (e: Error) => e instanceof ToolError && /BLENDER_EXE/.test(e.message));
});

test("argument list: background, factory startup, exit code on error, library on sys.path, reel dir", () => {
  const args = blenderArgs({ script: "/r/blender/build.py", reelDir: "/r", args: ["--fast"], libDir: "C:\\Repo's\\blender" });
  assert.deepEqual(args, [
    "-b",
    "--factory-startup",
    "--python-exit-code",
    "1",
    "--python-expr",
    'import sys; sys.path.insert(0, "C:\\\\Repo\'s\\\\blender")',
    "--python",
    "/r/blender/build.py",
    "--",
    "--reel",
    "/r",
    "--fast",
  ]);
});
