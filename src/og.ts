import type { Locale } from './data/types';
import { fill } from './fill';
import type { Route, RouteTable } from './state/url';

/** Link-preview image size (share and preview spec §5). */
export const OG_SIZE = { width: 1200, height: 630 } as const;

/**
 * Which wheel and wedge a route's preview image shows: a wheel at rest shows its start (wheel and card spec §1). Pure,
 * like routeMeta. Anything else, including a wheel with no start, shows the first wheel at rest.
 */
export function ogWedge(route: Route, table: RouteTable): { wheel: string; wedge: string } {
  if (route.kind === 'wheel') {
    const wedge = route.path === null ? table.starts.get(route.wheel) : route.path.split('/')[0];
    if (wedge !== undefined) return { wheel: route.wheel, wedge };
  }
  return { wheel: table.first, wedge: table.starts.get(table.first)! };
}

export function ogImagePath(w: { wheel: string; wedge: string }): string {
  return `og/${w.wheel}-${w.wedge}.png`;
}

/**
 * A route's preview image path (no leading "/") and its alt text: the wheel's own `imageAlt` (emoji previews spec), or
 * else `altTemplate`, filled with {wheel} and {wedge}.
 */
export function ogImage(route: Route, table: RouteTable, locale: Locale, altTemplate: string): { path: string; alt: string } {
  const w = ogWedge(route, table);
  const wheel = (locale.wheels[w.wheel]?.name ?? w.wheel).toLowerCase();
  const wedge = locale.feelings[w.wedge]?.label ?? locale.areas[w.wedge] ?? w.wedge;
  return { path: ogImagePath(w), alt: fill(locale.wheels[w.wheel]?.imageAlt ?? altTemplate, { wheel, wedge }) };
}
