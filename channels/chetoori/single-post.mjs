import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// New individual releases live next to their scripts. The original nine-film
// collection keeps its numbering, gallery and metadata when no ID is supplied.
export function singlePost(id) {
  if (!id || !/^\d{2,3}$/.test(id)) return;
  const dir = fileURLToPath(new URL("./episodes/", import.meta.url));
  const folder = readdirSync(dir).find((s) => s.startsWith(id + "-"));
  if (!folder) return;
  const path = join(dir, folder, "post.json");
  if (!existsSync(path)) return;
  const post = JSON.parse(readFileSync(path, "utf8"));
  if (post.id !== id || !post.title?.length || !post.copy || !post.image?.length) throw Error("Invalid release metadata in " + path);
  return post;
}
