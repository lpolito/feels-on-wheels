import feelingsJson from './feelings.json';
// Named imports only, so en.json's `page` strings (for the HTML pages, built at build time) stay out of the app's JS.
import { meta, ui, feelings as feelingStrings, sensations, sensationPhrases, areas, wheels as wheelStrings, titles } from './locales/en.json';
import { wheelSources } from './wheels/index';
import { KINDS, nodeRef } from './node';
import type { FeelingsDict, Locale, NodeRef, Wheel, WheelNode } from './types';

export { nodeRef };

const en = { meta, ui, feelings: feelingStrings, sensations, sensationPhrases, areas, wheels: wheelStrings, titles };

export class DataError extends Error {
  override name = 'DataError';
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

function fail(msg: string): never {
  throw new DataError(msg);
}

export function validateWheel(
  w: unknown, dict: FeelingsDict, ids: { sensations: Set<string>; areas: Set<string> },
): Wheel {
  if (!isObj(w) || typeof w.id !== 'string' || !Array.isArray(w.rings) || !Array.isArray(w.children)) {
    fail('wheel: expected { id, rings, children }');
  }
  const rings = w.rings as Wheel['rings'];
  rings.forEach((r, i) => {
    if (!(r.inner >= 0 && r.outer > r.inner && r.outer <= 1)) fail(`wheel ${w.id}: ring ${i} has invalid radii`);
    if (i > 0 && r.inner !== rings[i - 1]!.outer) fail(`wheel ${w.id}: ring ${i} is not contiguous with ring ${i - 1}`);
  });
  const known = { feeling: (id: string) => dict[id] !== undefined, sensation: (id: string) => ids.sensations.has(id), area: (id: string) => ids.areas.has(id) };
  const visit = (nodes: unknown[], depth: number): void => {
    if (depth >= rings.length) fail(`wheel ${w.id}: tree is deeper than its ${rings.length} rings`);
    for (const n of nodes) {
      if (!isObj(n)) fail(`wheel ${w.id}: node is not an object`);
      const kinds = KINDS.filter((k) => n[k] !== undefined);
      if (kinds.length !== 1 || typeof n[kinds[0]!] !== 'string') fail(`wheel ${w.id}: node needs exactly one of ${KINDS.join(', ')}`);
      const kind = kinds[0]!;
      const id = n[kind] as string;
      if (!known[kind](id)) fail(`wheel ${w.id}: unknown ${kind} "${id}"`);
      if (depth === 0 && typeof n.hue !== 'string') fail(`wheel ${w.id}: center "${id}" needs a hue`);
      if (depth > 0 && n.hue !== undefined) fail(`wheel ${w.id}: only center nodes may set hue ("${id}")`);
      if (n.children !== undefined) {
        if (!Array.isArray(n.children) || n.children.length === 0) fail(`wheel ${w.id}: "${id}" has empty children`);
        visit(n.children, depth + 1);
      }
    }
  };
  visit(w.children as WheelNode[], 0);
  // Emoji wheel spec §5: every cell is a feeling drawn as its own emoji.
  if (w.labels !== undefined) {
    if (w.labels !== 'emoji') fail(`wheel ${w.id}: labels must be "emoji" or absent`);
    // An emoji is used once per core; different cores may share one (Lucas, 2026-12-05).
    for (const core of w.children as WheelNode[]) {
      const seen = new Map<string, string>();
      for (const r of refsOf([core])) {
        if (r.kind !== 'feeling') fail(`wheel ${w.id}: an emoji wheel has only feelings ("${r.id}")`);
        const e = dict[r.id]!.emoji;
        if (!e) fail(`wheel ${w.id}: "${r.id}" has no emoji`);
        const other = seen.get(e);
        if (other !== undefined) fail(`wheel ${w.id}: "${r.id}" and "${other}" share ${e} under one core`);
        seen.set(e, r.id);
      }
    }
  }
  // Good feelings spec §1: the sizes a wheel that opens is worked out from.
  if (w.opens !== undefined) {
    const o = w.opens;
    const count = (n: unknown): boolean => Number.isInteger(n) && (n as number) > 0;
    if (!isObj(o) || !count(o.cells) || !count(o.coreCells) || !Array.isArray(o.rings) || o.rings.length !== rings.length) {
      fail(`wheel ${w.id}: opens needs cells, coreCells, and one ring for each of the wheel's`);
    }
    const { inner, outer } = rings[rings.length - 1]!;
    if (typeof o.rim !== 'number' || o.rim <= inner || o.rim >= outer) fail(`wheel ${w.id}: opens.rim must be inside the outer ring`);
  }
  // Wheel and card spec §1: the wheel rests on one of its center nodes.
  if (typeof w.start !== 'string' || !(w.children as WheelNode[]).some((n) => nodeRef(n).id === w.start)) {
    fail(`wheel ${w.id}: start must name one of its center nodes`);
  }
  return w as unknown as Wheel;
}

function refsOf(nodes: WheelNode[], out: NodeRef[] = []): NodeRef[] {
  for (const n of nodes) {
    out.push(nodeRef(n));
    if (n.children) refsOf(n.children, out);
  }
  return out;
}

export function validateLocale(l: unknown, dict: FeelingsDict, wheels: Wheel[]): Locale {
  if (!isObj(l) || !isObj(l.meta) || !isObj(l.ui) || !isObj(l.feelings) || !isObj(l.sensations) || !isObj(l.sensationPhrases) || !isObj(l.areas) || !isObj(l.wheels) || !isObj(l.titles)) {
    fail('locale: expected { meta, ui, feelings, sensations, sensationPhrases, areas, wheels, titles }');
  }
  const loc = l as unknown as Locale;
  const lang = loc.meta.lang;
  for (const [id, f] of Object.entries(dict)) {
    if (!loc.feelings[id]?.label) fail(`locale ${lang}: missing label for "${id}"`);
    for (const s of f.sensations) {
      if (!loc.sensations[s]) fail(`locale ${lang}: missing sensation "${s}"`);
      if (!loc.sensationPhrases[s]) fail(`locale ${lang}: missing card phrase "${s}"`);
    }
  }
  // Spec v2.2 §4.4: the first wheel's core feelings name the feelings beneath them on other wheels.
  for (const n of wheels[0]?.children ?? []) {
    if (n.feeling === undefined) continue;
    const f = loc.feelings[n.feeling];
    if (!f?.kind || f.kind.split('{link}').length !== 2) fail(`locale ${lang}: core feeling "${n.feeling}" needs "kind" with one {link}`);
    if (!f?.kindLink) fail(`locale ${lang}: core feeling "${n.feeling}" is missing "kindLink"`);
  }
  const titles = loc.titles;
  for (const key of ['home', 'homeDescription', 'about', 'aboutDescription', 'route', 'notFound', 'sensationDescription', 'areaDescription'] as const) {
    if (typeof titles[key] !== 'string' || !titles[key]) fail(`locale ${lang}: titles is missing "${key}"`);
  }
  if (!isObj(titles.areaDescriptions)) fail(`locale ${lang}: titles is missing "areaDescriptions"`);
  for (const a of Object.keys(titles.areaDescriptions)) {
    if (!loc.areas[a]) fail(`locale ${lang}: titles.areaDescriptions has unknown area "${a}"`);
  }
  if (!isObj(titles.wheelDescriptions)) fail(`locale ${lang}: titles is missing "wheelDescriptions"`);
  for (const w of wheels.slice(1)) {
    if (!titles.wheelDescriptions[w.id]) fail(`locale ${lang}: titles.wheelDescriptions is missing wheel "${w.id}"`);
  }
  for (const w of wheels) {
    const text = loc.wheels[w.id];
    for (const key of ['switch', 'name', 'hintTitle', 'hintTouch', 'hintPointer', 'hintLink'] as const) {
      if (!text?.[key]) fail(`locale ${lang}: wheel "${w.id}" is missing "${key}"`);
    }
    for (const key of ['switchName', 'title', 'imageAlt'] as const) {
      if (text && key in text && !text[key]) fail(`locale ${lang}: wheel "${w.id}" has an empty "${key}"`);
    }
    // Emoji previews spec: an emoji wheel's preview images show emoji, not wedges, so its alt text is its own.
    if (w.labels === 'emoji' && !text?.imageAlt) fail(`locale ${lang}: emoji wheel "${w.id}" is missing "imageAlt"`);
    // Wheel and card spec §2; an emoji wheel's card never jumps, so it has no Back to (emoji wheel spec §2).
    if (w !== wheels[0] && w.labels !== 'emoji' && !text?.backTo) fail(`locale ${lang}: wheel "${w.id}" is missing "backTo"`);
    for (const r of refsOf(w.children)) {
      if (r.kind === 'sensation' && !loc.sensations[r.id]) fail(`locale ${lang}: missing sensation "${r.id}"`);
      if (r.kind === 'area' && !loc.areas[r.id]) fail(`locale ${lang}: missing area "${r.id}"`);
    }
  }
  return loc;
}

export function loadData(sources = wheelSources): {
  wheels: Wheel[];
  suggests: Record<string, string>;
  wheel: Wheel;
  feelings: FeelingsDict;
  locale: Locale;
} {
  const feelings = feelingsJson as FeelingsDict;
  const raw = en as unknown as Locale;
  const ids = { sensations: new Set(Object.keys(raw.sensations ?? {})), areas: new Set(Object.keys(raw.areas ?? {})) };
  const wheels = sources.map((s) => validateWheel(s.wheel, feelings, ids));
  const seen = new Set<string>();
  for (const w of wheels) {
    if (seen.has(w.id)) fail(`wheels: duplicate id "${w.id}"`);
    seen.add(w.id);
  }
  const suggests = Object.fromEntries(sources.map((s, i) => [wheels[i]!.id, s.suggests]));
  const locale = validateLocale(en, feelings, wheels);
  return { wheels, suggests, wheel: wheels[0]!, feelings, locale };
}
