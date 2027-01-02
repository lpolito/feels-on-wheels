import type { Locale } from './data/types';
import { fill } from './fill';
import type { Route, RouteTable } from './state/url';

/** The feelings under a cell, in the wheel's order, as a sentence's list: "angry, attracted, scared, or excited". */
function feelingsUnder(wheel: string, path: string, table: RouteTable, locale: Locale): string {
  const words = [...table.wheels.get(wheel)!]
    .filter(([p, ref]) => ref.kind === 'feeling' && p.startsWith(`${path}/`))
    .map(([, ref]) => (locale.feelings[ref.id]?.label ?? ref.id).toLocaleLowerCase(locale.meta.lang));
  return new Intl.ListFormat(locale.meta.lang, { type: 'disjunction' }).format(words);
}

/** The document title and meta description for a route (spec 2026-11-13 §6). Pure: takes the locale, not the active one. */
export function routeMeta(route: Route, table: RouteTable, locale: Locale): { title: string; description: string } {
  const { titles } = locale;
  const named = (name: string): string => fill(titles.route, { name });
  switch (route.kind) {
    case 'about':
      return { title: titles.about, description: titles.aboutDescription };
    case 'notFound':
      return { title: named(titles.notFound), description: titles.homeDescription };
    case 'wheel': {
      const ref = route.path === null ? undefined : table.wheels.get(route.wheel)?.get(route.path);
      if (!ref) {
        if (route.wheel === table.first) return { title: titles.home, description: titles.homeDescription };
        const text = locale.wheels[route.wheel];
        return { title: named(text?.title ?? text?.name ?? route.wheel), description: titles.wheelDescriptions[route.wheel] ?? titles.homeDescription };
      }
      if (ref.kind === 'feeling') {
        const f = locale.feelings[ref.id];
        return { title: named(f?.label ?? ref.id), description: f?.definition ?? titles.homeDescription };
      }
      if (ref.kind === 'sensation') {
        // An urge's label only reads after its area's ("The urge to…"): alone, "Give up" would be an order. Its card
        // phrase ("The urge to give up") reads on its own.
        const names = route.path?.startsWith('urges/') ? locale.sensationPhrases : locale.sensations;
        return { title: named(names[ref.id] ?? ref.id), description: fill(titles.sensationDescription, { sensation: locale.sensationPhrases[ref.id] ?? ref.id, feelings: feelingsUnder(route.wheel, route.path!, table, locale) }) };
      }
      const area = locale.areas[ref.id] ?? ref.id;
      return { title: named(area), description: titles.areaDescriptions[ref.id] ?? fill(titles.areaDescription, { area }) };
    }
  }
}
