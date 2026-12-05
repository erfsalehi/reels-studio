/**
 * Sound-effect resolution. Takes the @remotion/sfx export table as an argument (the package is ESM-only),
 * so this module stays free of imports and testable under plain Node.
 */
const BUILTIN_PREFIX = "builtin:";
const camel = (s: string) => s.trim().replace(/[-_\s]+([a-z0-9])/gi, (_, c: string) => c.toUpperCase());
const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export type SfxTable = Readonly<Record<string, unknown>>;

/** Names accepted after `builtin:`, in kebab-case (camelCase export names work too). */
export const builtinSfxNames = (table: SfxTable): string[] =>
  Object.keys(table)
    .filter((k) => typeof table[k] === "string")
    .map(kebab)
    .sort();

/**
 * Resolve an sfx `src`. `builtin:<name>` maps to the hosted @remotion/sfx file (downloaded at render time);
 * anything else is a path in the reel folder and is returned as given for the caller to resolve.
 */
export function resolveSfx(src: string, table: SfxTable): { kind: "builtin"; url: string } | { kind: "file"; path: string } {
  if (!src.startsWith(BUILTIN_PREFIX)) return { kind: "file", path: src };
  const name = src.slice(BUILTIN_PREFIX.length);
  const url = Object.prototype.hasOwnProperty.call(table, camel(name)) ? table[camel(name)] : undefined;
  if (typeof url !== "string") {
    throw new Error(`Unknown sound effect "${src}". Valid builtin names: ${builtinSfxNames(table).map((n) => `builtin:${n}`).join(", ")}`);
  }
  return { kind: "builtin", url };
}
