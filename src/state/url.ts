import { nodeRef } from '../data/node';
import type { NodeRef, Wheel, WheelNode } from '../data/types';
import type { Layout, Path } from '../model/layout';
import type { State } from './store';

export type Route =
  | { kind: 'wheel'; wheel: string; path: Path | null } // null: the wheel at rest
  | { kind: 'about' }
  | { kind: 'notFound'; wheel: string; word: string };

/** A route that exists: any but not found. */
export type RealRoute = Exclude<Route, { kind: 'notFound' }>;

export interface RouteTable {
  first: string; // the first wheel's id, served at the root
  wheels: ReadonlyMap<string, ReadonlyMap<Path, NodeRef>>; // in wheel order
  langs: readonly string[]; // prefixed languages; [] today (§9)
  starts: ReadonlyMap<string, string>; // each wheel's start (wheel and card spec §1)
}

/** The longest word the not-found page echoes back. */
export const WORD_MAX = 40;

/** Every path of a wheel, built like `buildLayout` builds `Segment.path`: ids joined with `/`, center outward. */
function wheelPaths(wheel: Wheel): Map<Path, NodeRef> {
  const out = new Map<Path, NodeRef>();
  const walk = (nodes: readonly WheelNode[], prefix: string): void => {
    for (const n of nodes) {
      const ref = nodeRef(n);
      const path = prefix ? `${prefix}/${ref.id}` : ref.id;
      out.set(path, ref);
      if (n.children) walk(n.children, path);
    }
  };
  walk(wheel.children, '');
  return out;
}

export function routeTable(wheels: readonly Wheel[], langs: readonly string[] = []): RouteTable {
  return { first: wheels[0]!.id, wheels: new Map(wheels.map((w) => [w.id, wheelPaths(w)])), langs, starts: new Map(wheels.map((w) => [w.id, w.start])) };
}

function clip(word: string): string {
  const chars = Array.from(word);
  return chars.length > WORD_MAX ? `${chars.slice(0, WORD_MAX).join('')}…` : word;
}

function decode(seg: string): string | null {
  try {
    const d = decodeURIComponent(seg);
    return d.includes('/') ? null : d;
  } catch {
    return null;
  }
}

export function parsePath(table: RouteTable, pathname: string): { lang: string | null; route: Route } {
  const raw = pathname === '/' ? [] : pathname.startsWith('/') ? pathname.slice(1).split('/') : [''];
  const word = (): string => {
    const last = [...raw].reverse().find((r) => r !== '');
    if (last === undefined) return clip(pathname);
    try {
      return clip(decodeURIComponent(last));
    } catch {
      return clip(last);
    }
  };
  // Every check reads decoded segments, so `/%62ody` is `/body` just as `/%61bout` is `/about`; null marks one that's
  // empty or doesn't decode to a single segment.
  const decoded = raw.map((r) => (r === '' ? null : decode(r)));
  let lang: string | null = null;
  let rest = decoded;
  if (decoded[0] != null && table.langs.includes(decoded[0])) {
    lang = decoded[0];
    rest = decoded.slice(1);
  }
  const head = rest[0];
  const named = head != null && head !== table.first && table.wheels.has(head) ? head : null;
  const notFound = (): { lang: string | null; route: Route } => ({ lang, route: { kind: 'notFound', wheel: named ?? table.first, word: word() } });
  if (rest.includes(null)) return notFound();
  const segs = rest as string[];
  if (segs.length === 0) return { lang, route: { kind: 'wheel', wheel: table.first, path: null } };
  if (segs.length === 1 && segs[0] === 'about') return { lang, route: { kind: 'about' } };
  if (named !== null) {
    if (segs.length === 1) return { lang, route: { kind: 'wheel', wheel: named, path: null } };
    const path = segs.slice(1).join('/');
    return table.wheels.get(named)!.has(path) ? { lang, route: { kind: 'wheel', wheel: named, path } } : notFound();
  }
  const path = segs.join('/');
  return table.wheels.get(table.first)!.has(path) ? { lang, route: { kind: 'wheel', wheel: table.first, path } } : notFound();
}

export function formatRoute(table: RouteTable, route: RealRoute, lang: string | null = null): string {
  const prefix = lang ? `/${lang}` : '';
  if (route.kind === 'about') return `${prefix}/about`;
  const head = route.wheel === table.first ? prefix : `${prefix}/${route.wheel}`;
  if (route.path === null) return head || '/';
  return `${head}/${route.path}`;
}

/** '/', '/about', then every wheel route in wheel order. */
export function allPaths(table: RouteTable): string[] {
  const out = ['/', '/about'];
  for (const [id, paths] of table.wheels) {
    if (id !== table.first) out.push(formatRoute(table, { kind: 'wheel', wheel: id, path: null }));
    for (const p of paths.keys()) out.push(formatRoute(table, { kind: 'wheel', wheel: id, path: p }));
  }
  return out;
}

/**
 * The route whose address search engines should show for this one (search pages spec §1): for a feeling, on any wheel,
 * its first place on the first wheel, as `homes` (model/layout.ts) picks for the card's jump; for anything else, itself.
 */
export function mainRoute(table: RouteTable, route: RealRoute): RealRoute {
  if (route.kind !== 'wheel' || route.path === null) return route;
  const ref = table.wheels.get(route.wheel)?.get(route.path);
  if (ref?.kind !== 'feeling') return route;
  // Paths are in depth-first order, so the first match is the first place.
  for (const [path, r] of table.wheels.get(table.first)!) {
    if (r.kind === 'feeling' && r.id === ref.id) return { kind: 'wheel', wheel: table.first, path };
  }
  return route;
}

/** `allPaths` without the addresses whose main address is another: what the sitemap lists. */
export function mainPaths(table: RouteTable): string[] {
  return allPaths(table).filter((p) => {
    const { route } = parsePath(table, p);
    return route.kind !== 'notFound' && formatRoute(table, mainRoute(table, route)) === p;
  });
}

/** The first wheel's top-level ids that collide with another wheel's id, `about`, a locale code or an output name. */
export function reservedClash(table: RouteTable, outputNames: readonly string[], localeCodes: readonly string[]): string[] {
  const reserved = new Set<string>(['about', ...[...table.wheels.keys()].filter((id) => id !== table.first), ...localeCodes, ...outputNames]);
  const tops = [...table.wheels.get(table.first)!.keys()].filter((p) => !p.includes('/'));
  return tops.filter((id) => reserved.has(id));
}

/** The opened state for a path of this layout; null when the path isn't one. */
export function stateFor(layout: Layout, path: Path): State | null {
  const i = layout.byPath.get(path);
  if (i === undefined) return null;
  return { selected: i, opened: true, view: { mode: 'ring', ring: layout.segments[i]!.ring } };
}

/** The opened segment's path, else null. */
export function pathOf(layout: Layout, s: State): Path | null {
  return s.opened && s.selected !== null ? layout.segments[s.selected]!.path : null;
}
