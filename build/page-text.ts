import type { FeelingsDict, Locale, Wheel } from '../src/data/types.ts';
import { setLocale, t, wheelText } from '../src/i18n.ts';
import { routeMeta } from '../src/meta.ts';
import { buildLayout, homes, type Layout } from '../src/model/layout.ts';
import { formatRoute, stateFor, type Route, type RouteTable } from '../src/state/url.ts';
import { cardModel, type CardModel, type Row, type Section } from '../src/ui/card-model.ts';
import { escapeHtml } from './site.ts';

/**
 * The words and links in each page's HTML (search pages spec §2), for search engines and for people without JavaScript:
 * a word's card, or a wheel's start message. They fill the app's own elements, with the app's classes. With JavaScript
 * on, app.css hides them until the app defines those elements, which clear themselves and draw the real ones.
 */
export interface PageText {
  /** The <fw-hint>, between its markers; empty and hidden unless the page is a wheel's own. */
  start: string;
  /** The <fw-card>, between its markers; empty and hidden unless the page is a word's. */
  card: string;
}

const marked = (name: keyof PageText, html: string): string => `<!--${name}-->${html}<!--/${name}-->`;
const NO_START = marked('start', '<fw-hint hidden></fw-hint>');
const NO_CARD = marked('card', '<fw-card hidden></fw-card>');

export function createPageText(data: { wheels: Wheel[]; feelings: FeelingsDict; locale: Locale }, table: RouteTable): (route: Route) => PageText {
  const { wheels, feelings, locale } = data;
  const first = buildLayout(wheels[0]!);
  const home = homes(first);
  const layouts = new Map<string, Layout>(wheels.map((w, i) => [w.id, i === 0 ? first : buildLayout(w, home)]));

  const link = (href: string, label: string, emoji?: string, className = 'fw-link'): string =>
    `<a class="${className}" href="${escapeHtml(href)}">${emoji ? emojiSpan(emoji) : ''}${escapeHtml(label)}</a>`;
  const wheelHref = (wheel: string, path: string | null): string => formatRoute(table, { kind: 'wheel', wheel, path });

  function card(m: Extract<CardModel, { kind: 'opened' }>): string {
    const row = (r: Row): string => link(wheelHref(m.wheel, r.path), r.label, r.emoji);
    const section = (s: Section): string => {
      if (s.kind === 'text') {
        const core = s.core ? ` ${escapeHtml(s.core.before)}${link(wheelHref(s.core.wheel, s.core.path), s.core.label)}${escapeHtml(s.core.after)}` : '';
        return `<p class="fw-definition">${escapeHtml(s.text)}${core}</p>`;
      }
      if (s.kind === 'list') return `<h2>${escapeHtml(s.heading)}</h2><ul class="fw-sensations">${s.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`;
      if (s.kind === 'jump') return `<p class="fw-jump-row">${link(wheelHref(s.wheel, s.path), s.label, undefined, 'fw-link fw-jump')}</p>`;
      const links = s.inline
        ? `<p class="fw-close-to">${s.rows.map(row).join(' ')}</p>`
        : `<ul class="fw-rows">${s.rows.map((r) => `<li>${row(r)}</li>`).join('')}</ul>`;
      return `<h2>${escapeHtml(s.heading)}</h2>${links}`;
    };
    const crumbs = m.crumbs.length > 0
      ? `<nav class="fw-crumbs fw-crumbs-wrap" aria-label="${escapeHtml(t('path'))}"><div class="fw-crumbs-inner"><div class="fw-crumbs-row">${m.crumbs.map(row).join(' ')}</div></div></nav>`
      : '';
    // The toggle's class gives the name its place in the card; there's nothing to fold without the app, so it's no button.
    const name = `<h1 class="fw-card-heading"><span class="fw-card-toggle"><span class="fw-card-title">${m.emoji ? `${emojiSpan(m.emoji)} ` : ''}${escapeHtml(m.title)}</span></span></h1>`;
    const body = `<div class="fw-card-body"><div class="fw-card-body-inner"><div class="fw-card-content">${m.sections.map(section).join('')}</div></div></div>`;
    return marked('card', `<fw-card data-open>${crumbs}${name}${body}</fw-card>`);
  }

  function start(route: Extract<Route, { kind: 'wheel' }>): string {
    const layout = layouts.get(route.wheel)!;
    const centers = layout.segments.filter((s) => s.parent < 0).map((s) => {
      // The word's own card gives its name and emoji, as the links on a card have them.
      const m = cardModel(layout, feelings, stateFor(layout, s.path)!) as Extract<CardModel, { kind: 'opened' }>;
      return link(wheelHref(route.wheel, s.path), m.title, m.emoji);
    });
    const others = wheels.filter((w) => w.id !== route.wheel).map((w) => link(wheelHref(w.id, null), wheelText(w.id).name));
    return marked('start', '<fw-hint>'
      + `<h1 class="fw-hint-title">${escapeHtml(wheelText(route.wheel).hintTitle)}</h1>`
      + `<p class="fw-hint-text">${escapeHtml(routeMeta(route, table, locale).description)}</p>`
      + `<p class="fw-close-to">${centers.join(' ')}</p>`
      + `<p class="fw-close-to">${[...others, link(formatRoute(table, { kind: 'about' }), t('about'))].join(' ')}</p>`
      + '</fw-hint>');
  }

  return (route) => {
    // The card's model reads its words through i18n.ts, which holds one language at a time, so each page sets its own.
    setLocale(locale);
    if (route.kind !== 'wheel') return { start: NO_START, card: NO_CARD };
    if (route.path === null) return { start: start(route), card: NO_CARD };
    const layout = layouts.get(route.wheel)!;
    const jump = route.wheel === table.first ? undefined : { wheel: table.first, home };
    return { start: NO_START, card: card(cardModel(layout, feelings, stateFor(layout, route.path)!, jump) as Extract<CardModel, { kind: 'opened' }>) };
  };
}

/** An emoji before its word, hidden from screen readers, as the card draws it. */
function emojiSpan(emoji: string): string {
  return `<span class="fw-card-emoji" aria-hidden="true">${escapeHtml(emoji)}</span>`;
}
