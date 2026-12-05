import { loadFont as loadBaloo2 } from "@remotion/google-fonts/Baloo2";
import { loadFont as loadBangers } from "@remotion/google-fonts/Bangers";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadNastaliq } from "@remotion/google-fonts/NotoNastaliqUrdu";
import { loadFont as loadVazirmatn } from "@remotion/google-fonts/Vazirmatn";
import { useEffect, useRef, useState } from "react";
import { cancelRender, continueRender, delayRender } from "remotion";
import { DEFAULT_CAPTION } from "../schema";

/**
 * Fonts the compositor can draw with. Each is loaded from Google Fonts on first use, with only the
 * weight and subsets it needs, so every machine renders the same glyphs instead of a local fallback.
 * Edit files refer to them by name (`caption.font`, text overlay `font`); unknown names fall back to the default.
 */
export type FontSpec = {
  name: string;
  /** CSS font-family value including fallbacks. */
  family: string;
  weight: number;
  /** Line height that suits the face (Nastaliq needs a lot of vertical room). */
  lineHeight: number;
  /** Script the face is for; Arabic-script faces must never be upper-cased. */
  script: "latin" | "arabic";
};

type Entry = Omit<FontSpec, "family" | "name"> & { load: () => { fontFamily: string; waitUntilDone: () => Promise<unknown> } };

const ENTRIES: Record<string, Entry> = {
  Montserrat: {
    weight: 900,
    lineHeight: 1.1,
    script: "latin",
    load: () => loadMontserrat("normal", { weights: ["900"], subsets: ["latin", "latin-ext"] }),
  },
  Bangers: {
    weight: 400,
    lineHeight: 1.05,
    script: "latin",
    load: () => loadBangers("normal", { weights: ["400"], subsets: ["latin", "latin-ext"] }),
  },
  "Baloo 2": {
    weight: 800,
    lineHeight: 1.1,
    script: "latin",
    load: () => loadBaloo2("normal", { weights: ["800"], subsets: ["latin", "latin-ext"] }),
  },
  Vazirmatn: {
    weight: 900,
    lineHeight: 1.35,
    script: "arabic",
    load: () => loadVazirmatn("normal", { weights: ["900"], subsets: ["arabic", "latin"] }),
  },
  "Noto Nastaliq Urdu": {
    weight: 700,
    lineHeight: 2.0,
    script: "arabic",
    load: () => loadNastaliq("normal", { weights: ["700"], subsets: ["arabic", "latin"] }),
  },
};

export const DEFAULT_FONT = DEFAULT_CAPTION.font;
export const FONT_NAMES = Object.keys(ENTRIES);

const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const BY_KEY = new Map(FONT_NAMES.map((n) => [key(n), n]));
const ALIASES: Record<string, string> = { baloo: "Baloo 2", nastaliq: "Noto Nastaliq Urdu", vazir: "Vazirmatn" };
for (const [a, n] of Object.entries(ALIASES)) BY_KEY.set(key(a), n);

const loaded = new Map<string, { spec: FontSpec; done: Promise<unknown>; ready: boolean }>();
const warned = new Set<string>();

/** Canonical registry name for a font name, or the default for an unknown one. */
export function fontName(name: string | undefined): string {
  if (!name) return DEFAULT_FONT;
  const hit = BY_KEY.get(key(name));
  if (!hit && !warned.has(name)) {
    warned.add(name);
    console.warn(`Font "${name}" is not loaded by the compositor; using ${DEFAULT_FONT}. Known: ${FONT_NAMES.join(", ")}`);
  }
  return hit ?? DEFAULT_FONT;
}

function ensure(name: string) {
  const n = fontName(name);
  let rec = loaded.get(n);
  if (!rec) {
    const e = ENTRIES[n];
    const { fontFamily, waitUntilDone } = e.load();
    const fallback = e.script === "arabic" ? "Tahoma, sans-serif" : "'Arial Black', Arial, sans-serif";
    const spec: FontSpec = { name: n, family: `"${fontFamily}", ${fallback}`, weight: e.weight, lineHeight: e.lineHeight, script: e.script };
    const r = { spec, done: waitUntilDone(), ready: false };
    r.done.then(() => (r.ready = true), () => undefined);
    loaded.set(n, r);
    rec = r;
  }
  return rec;
}

/** Font spec for a name (starts loading it if needed). Use for plain CSS text; the render waits for the font. */
export function getFont(name: string | undefined): FontSpec {
  return ensure(name ?? DEFAULT_FONT).spec;
}

/**
 * Loads the named fonts and returns true once all of them are usable. Holds the frame (delayRender)
 * until then, so text measured after `true` is measured with the real font, never a fallback.
 */
export function useFontsReady(names: ReadonlyArray<string | undefined>): boolean {
  const recs = names.map((n) => ensure(n ?? DEFAULT_FONT));
  const allReady = recs.every((r) => r.ready);
  const [ready, setReady] = useState(allReady);
  const [handle] = useState(() => (allReady ? null : delayRender(`Loading fonts: ${recs.map((r) => r.spec.name).join(", ")}`)));
  const released = useRef(false);
  const release = () => {
    if (handle !== null && !released.current) {
      released.current = true;
      continueRender(handle);
    }
  };
  const sig = recs.map((r) => r.spec.name).join("|");
  useEffect(() => {
    if (ready) {
      release();
      return;
    }
    let live = true;
    Promise.all(recs.map((r) => r.done))
      .then(() => {
        if (live) setReady(true);
        else release();
      })
      .catch((err) => cancelRender(err));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, ready]);
  useEffect(() => release, []); // eslint-disable-line react-hooks/exhaustive-deps
  return ready || allReady;
}
