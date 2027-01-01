import type { FeelingId, FeelingsDict } from '../data/types';
import { shareIcon } from './icons';
import { moveFocus } from '../a11y/focus';
import { coreKind, definition, nodeLabel, sensationPhrase, t, wheelCellLabel } from '../i18n';
import { siblings, type Home, type Layout, type Path } from '../model/layout';
import { isPlainClick } from '../router';
import type { Action, State } from '../state/store';

/**
 * A word the card links to: its segment, label, hue and path on the card's wheel. `emoji`: on the emoji wheel, shown in
 * place of the label, which stays its spoken name (emoji wheel spec §2).
 */
export type Row = { index: number; label: string; emoji?: string; hue: string; path: Path };

/** One block of an opened card (spec v2 §6.1). `inline` links sit in a row of words; the others are one per line. */
export type Section =
  /** `core`: on other wheels, the sentence naming the feeling's core feeling on the first wheel (spec v2.2 §4.4). */
  | { kind: 'text'; text: string; core?: { before: string; label: string; after: string; hue: string; wheel: string; path: Path } }
  | { kind: 'list'; heading: string; items: string[] }
  | { kind: 'links'; heading: string; inline: boolean; rows: Row[] }
  | { kind: 'jump'; label: string; wheel: string; path: Path };

export type CardModel =
  | { kind: 'none' }
  /** `wheel` + `index` identify the word: indices are per wheel (final review #1). `emoji`: on the emoji wheel. */
  | { kind: 'selected'; wheel: string; index: number; title: string; emoji?: string; hue: string }
  | {
      kind: 'opened';
      wheel: string;
      index: number;
      title: string;
      /** On the emoji wheel, shown before the title (emoji wheel spec §2). */
      emoji?: string;
      hue: string;
      /** The opened word's path on its wheel. */
      path: Path;
      /** Ancestors, root first. */
      crumbs: Row[];
      sections: Section[];
    };

/** Where a feeling on another wheel jumps to: the first wheel's id and each feeling's place on it. */
export interface JumpContext { wheel: string; home: Map<FeelingId, Home> }

/**
 * Spec v2 §6.2: the sections follow the node's kind and its parent's kind, never the wheel. `jump` is given only on
 * wheels other than the first.
 */
export function cardModel(layout: Layout, feelings: FeelingsDict, s: State, given?: JumpContext): CardModel {
  if (s.selected === null) return { kind: 'none' };
  // Emoji wheel spec §2: its card shows emoji for words, and never links to another wheel.
  const emojiOn = layout.labels === 'emoji';
  const jump = emojiOn ? undefined : given;
  const emojiFor = (n: Layout['segments'][number]['node']): { emoji: string } | Record<string, never> => {
    const e = emojiOn && n.kind === 'feeling' ? feelings[n.id]?.emoji : undefined;
    return e ? { emoji: e } : {};
  };
  const seg = layout.segments[s.selected]!;
  const title = nodeLabel(seg.node);
  if (!s.opened) return { kind: 'selected', wheel: layout.wheelId, index: seg.index, title, ...emojiFor(seg.node), hue: seg.hue };
  const row = (i: number): Row => {
    const x = layout.segments[i]!;
    return { index: i, label: nodeLabel(x.node), ...emojiFor(x.node), hue: x.hue, path: x.path };
  };
  const crumbs: Row[] = [];
  // Named as the wheel's cells are, so the breadcrumbs read on into the card's title: "The urge to… › Be close".
  for (let i = seg.parent; i >= 0; i = layout.segments[i]!.parent) {
    crumbs.unshift({ ...row(i), label: wheelCellLabel(layout.segments[i]!.node) });
  }
  const children = seg.children.map(row);
  const sections: Section[] = [];
  if (seg.node.kind === 'feeling') {
    const id = seg.node.id;
    const home = jump?.home.get(id);
    // Spec v2.2 §4.4: name the core feeling, unless this is one (its home is a single segment).
    const coreId = home && home.path.includes('/') ? home.path.split('/')[0]! : null;
    sections.push(jump && home && coreId
      ? { kind: 'text', text: definition(id), core: { ...coreKind(coreId), hue: home.hue, wheel: jump.wheel, path: coreId } }
      : { kind: 'text', text: definition(id) });
    const notice = (feelings[id]?.sensations ?? []).map(sensationPhrase);
    if (notice.length > 0) sections.push({ kind: 'list', heading: t('youMightNotice'), items: notice });
    if (children.length > 0) {
      sections.push({ kind: 'links', heading: t('narrowDown'), inline: false, rows: children });
    } else if (seg.ring === layout.rings.length - 1) {
      // Close to is for the outer ring's words. A middle word with nothing under it (only on the emoji wheel, where
      // most middle words have no outer emoji) shows no links: its dozen siblings are the wheel, not words close to it.
      const parent = seg.parent >= 0 ? layout.segments[seg.parent]!.node.kind : null;
      const rows = siblings(layout, seg.index).map(row);
      const heading = parent === 'sensation' ? t('couldAlsoBe') : t('closeTo');
      if (rows.length > 0) sections.push({ kind: 'links', heading, inline: true, rows });
    }
    if (jump && home) sections.push({ kind: 'jump', label: t('seeOnWheel', { label: title }), wheel: jump.wheel, path: home.path });
  } else if (children.length > 0) {
    const heading = seg.node.kind === 'sensation' ? t('couldBe') : t('narrowDown');
    sections.push({ kind: 'links', heading, inline: false, rows: children });
  }
  return { kind: 'opened', wheel: layout.wheelId, index: seg.index, title, ...emojiFor(seg.node), hue: seg.hue, path: seg.path, crumbs, sections };
}

const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids);
  return el;
};

const SVG = 'http://www.w3.org/2000/svg';

/** How long "Link copied" shows (the same as the toolbar's). */
const LABEL_MS = 1500;

function chevronIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'fw-card-chevron');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG, 'path');
  path.setAttribute('d', 'M6 3l5 5-5 5');
  svg.append(path);
  return svg;
}

function dot(hue: string): HTMLSpanElement {
  const d = h('span', { className: 'fw-dot' });
  d.style.setProperty('--dot-hue', `var(--hue-${hue})`);
  d.setAttribute('aria-hidden', 'true');
  return d;
}

/** An emoji before its word, in the card's title and links; hidden from screen readers, which hear only the word. */
function emojiSpan(emoji: string): HTMLSpanElement {
  const e = h('span', { className: 'fw-card-emoji' }, emoji);
  e.setAttribute('aria-hidden', 'true');
  return e;
}

type Shown = Exclude<CardModel, { kind: 'none' }>;

/**
 * The floating accordion card (spec v1.2 §5). Emits 'fw-action' (Action), 'fw-focus-lost' and, from the Share button of an
 * opened word, 'fw-share' ({ what: 'word', wheel, path }).
 *
 * The same word going between selected and opened updates in place, so the CSS unfold can run and focus stays put;
 * any other change rebuilds.
 */
export class FwCard extends HTMLElement {
  #model: CardModel = { kind: 'none' };
  #inks: Record<string, string> = {};
  /**
   * Keys and focus spec: each feeling word is a link to its address, so ⌘-click, middle-click and Copy Link work. Set
   * by main.ts (formatRoute) before the first model; a plain click is still handled in the card.
   */
  hrefFor: (wheel: string, path: Path) => string = () => '#';
  #toggle: HTMLButtonElement | null = null;
  #head: HTMLDivElement | null = null;
  #crumbs: HTMLElement | null = null;
  #body: HTMLDivElement | null = null;
  #share: HTMLButtonElement | null = null;
  #shareWrap: HTMLSpanElement | null = null;
  #shareLabel: HTMLSpanElement | null = null;
  #shareTimer: ReturnType<typeof setTimeout> | null = null;

  get model(): CardModel {
    return this.#model;
  }

  set model(m: CardModel) {
    const prev = this.#model;
    this.#model = m;
    // Same feeling in the same state: keep the DOM (and the user's focus) as it is.
    const sameWord = prev.kind !== 'none' && m.kind !== 'none' && prev.wheel === m.wheel && prev.index === m.index;
    if (prev.kind === m.kind && (m.kind === 'none' || sameWord)) return;
    if (sameWord && this.#toggle) {
      this.#update(m);
      return;
    }
    const hadFocus = this.contains(document.activeElement);
    this.render();
    if (!hadFocus) return;
    if (m.kind === 'none') this.dispatchEvent(new CustomEvent('fw-focus-lost', { bubbles: true }));
    else if (this.#toggle) moveFocus(this.#toggle);
  }

  /** Moves focus to the toggle, if the card shows a word (wheel and card spec §2: after Back to the body wheel). */
  focusToggle(): void {
    if (this.#toggle) moveFocus(this.#toggle);
  }

  /** Hue → hover ink (spec v1.2 §5.2), from colors.ts inkFor. */
  set inks(map: Record<string, string>) {
    this.#inks = map;
    this.#applyInk();
  }

  connectedCallback(): void {
    this.render();
  }

  #emit(action: Action): void {
    this.dispatchEvent(new CustomEvent<Action>('fw-action', { detail: action, bubbles: true }));
  }

  /** A row link in its own feeling's ink (spec v2 §6.1); falls back to the card's ink. */
  #inkedLink(r: Row, trailing = ''): HTMLAnchorElement {
    return this.#inked(this.#link(r, trailing), r.hue);
  }

  /** Gives a link its hue's ink, and remembers the hue so a new theme's inks reach it (#applyInk). */
  #inked(a: HTMLAnchorElement, hue: string): HTMLAnchorElement {
    a.dataset['hue'] = hue;
    const ink = this.#inks[hue];
    if (ink) a.style.setProperty('--ink', ink);
    else a.style.removeProperty('--ink');
    return a;
  }

  #link(r: Row, trailing = ''): HTMLAnchorElement {
    const wheel = this.#model.kind === 'none' ? '' : this.#model.wheel;
    const a = this.#anchor('fw-link', this.hrefFor(wheel, r.path), trailing === '' ? r.label : '', () => this.#emit({ type: 'open', segment: r.index }));
    // One-line card spec (2026-12-10): with an arrow, the word and the arrow are separate pieces, so only the word is
    // cut with "…" when the link is too narrow (app.css).
    if (trailing !== '') a.append(h('span', { className: 'fw-link-label' }, r.label), h('span', { className: 'fw-link-arrow' }, trailing));
    // Emoji wheel changes: an emoji link reads as the card's title does, the emoji then the word; screen readers hear
    // only the word. A margin, not a space, sets them apart, so the underline starts at the word (app.css).
    if (r.emoji) a.prepend(emojiSpan(r.emoji));
    return a;
  }

  /** A link that runs `onPlain` for a plain click and leaves any other click (new tab, Copy Link) to the browser. */
  #anchor(className: string, href: string, text: string, onPlain: () => void): HTMLAnchorElement {
    const a = h('a', { className, href }, text);
    a.addEventListener('click', (e) => {
      if (!isPlainClick(e)) return;
      e.preventDefault();
      onPlain();
    });
    return a;
  }

  #toWheel(wheel: string, path: Path): void {
    this.dispatchEvent(new CustomEvent('fw-wheel', { detail: { wheel, path }, bubbles: true }));
  }

  #headingObserver: ResizeObserver | null = null;
  #heading: HTMLElement | null = null;

  /**
   * Spec v1.3 §5.2 (WCAG 2.4.11): keep `scroll-padding-top` at the sticky row's height, so an element focused while
   * scrolling up lands below the row, not under it.
   */
  #watchHeading(heading: HTMLElement): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.#headingObserver?.disconnect();
    this.#headingObserver = new ResizeObserver(() => {
      this.style.scrollPaddingTop = `${heading.offsetHeight}px`;
    });
    this.#headingObserver.observe(heading);
  }

  /** After Share copies the link (there was no share sheet to open): "Link copied" shows for 1.5 s. */
  showCopied(): void {
    if (!this.#shareLabel) return;
    const label = this.#shareLabel;
    label.setAttribute('data-show', '');
    if (this.#shareTimer !== null) clearTimeout(this.#shareTimer);
    this.#shareTimer = setTimeout(() => {
      this.#shareTimer = null;
      label.removeAttribute('data-show');
    }, LABEL_MS);
  }

  /**
   * Spec v1.3 §4.2: the card's height once fully unfolded (the heading, the crumbs' and the body's natural heights),
   * measurable as soon as it renders, before the unfold has run. 0 while hidden.
   */
  unfoldedHeight(): number {
    if (this.#model.kind === 'none' || !this.#toggle) return 0;
    const heading = this.#toggle.closest<HTMLElement>('.fw-card-bar')!;
    const crumbs = this.#crumbs?.querySelector<HTMLElement>('.fw-crumbs-inner')?.scrollHeight ?? 0;
    const body = this.#body?.querySelector<HTMLElement>('.fw-card-body-inner')?.scrollHeight ?? 0;
    return heading.offsetHeight + crumbs + body;
  }

  #applyInk(): void {
    const m = this.#model;
    const ink = m.kind === 'none' ? undefined : this.#inks[m.hue];
    if (ink) this.style.setProperty('--ink', ink);
    else this.style.removeProperty('--ink');
    // A theme change sets new inks without rebuilding the card: each inked link takes its hue's new ink.
    for (const a of this.querySelectorAll<HTMLAnchorElement>('a[data-hue]')) this.#inked(a, a.dataset['hue']!);
  }

  /** Same word, selected ↔ opened: fill (or keep) the crumbs and body, then flip the open state. */
  #update(m: Shown): void {
    if (m.kind === 'opened') {
      if (!this.#share) this.#addShare(m);
      if (!this.#body) {
        if (m.crumbs.length > 0) {
          this.#crumbs = this.#crumbsNav(m.crumbs);
          this.#head!.prepend(this.#crumbs);
        }
        this.#body = this.#bodyFor(m);
        this.append(this.#body);
        // Lay out the folded state first, so the unfold transitions from it.
        void this.#body.offsetHeight;
      }
    }
    this.#setOpen(m.kind === 'opened');
  }

  /**
   * The Share button at the end of the bar, and its "Link copied" label beside it (not inside, so a tap on the label
   * doesn't share again), as the toolbar does; only an opened word has one.
   */
  #addShare(m: Extract<CardModel, { kind: 'opened' }>): void {
    const { wheel, path, title } = m;
    const label = h('span', { className: 'fw-share-label' }, t('linkCopied'));
    label.setAttribute('aria-hidden', 'true');
    const name = t('shareWord', { label: title });
    const share = h('button', { type: 'button', className: 'fw-card-share', title: name }, shareIcon());
    share.setAttribute('aria-label', name);
    share.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('fw-share', { detail: { what: 'word', wheel, path }, bubbles: true }));
    });
    const wrap = h('span', { className: 'fw-card-share-wrap' }, share, label);
    this.#toggle!.closest('.fw-card-bar')!.append(wrap);
    this.#share = share;
    this.#shareWrap = wrap;
    this.#shareLabel = label;
  }

  #setOpen(open: boolean): void {
    this.toggleAttribute('data-open', open);
    this.#toggle!.setAttribute('aria-expanded', String(open));
    // The opened word's name is the page's h1; while it is only selected, the message above holds that place.
    this.#heading!.setAttribute('aria-level', open ? '1' : '2');
    // A folded body stays for its fold-away animation, out of reach of the keyboard and assistive tech. Focus inside
    // it would drop to <body> once it's inert, so it moves to the toggle first (v1.1 §5.2's rule for rebuilds).
    const active = document.activeElement;
    if (this.#share) this.#share.hidden = !open;
    if (this.#shareWrap) this.#shareWrap.hidden = !open;
    if (!open && active && (active === this.#share || this.#body?.contains(active) || this.#crumbs?.contains(active))) moveFocus(this.#toggle!);
    if (this.#body) this.#body.inert = !open;
    if (this.#crumbs) this.#crumbs.inert = !open;
  }

  /** Ancestors, root first, each a link, then "›". The nav is also the row that grows open (a 0fr → 1fr grid). */
  #crumbsNav(crumbs: Row[]): HTMLElement {
    // The padding lives on the row, not the clipped grid item, so the folded 0fr track really is 0 high.
    const row = h('div', { className: 'fw-crumbs-row' });
    // Each crumb in its own feeling's ink, as the rows below are (wheel and card spec §3).
    for (const c of crumbs) row.append(this.#inkedLink(c), h('span', { className: 'fw-sep' }, '›'));
    const nav = h('nav', { className: 'fw-crumbs fw-crumbs-wrap' }, h('div', { className: 'fw-crumbs-inner' }, row));
    nav.setAttribute('aria-label', t('path'));
    return nav;
  }

  #bodyFor(m: Extract<CardModel, { kind: 'opened' }>): HTMLDivElement {
    const content = h('div', { className: 'fw-card-content' });
    // Spec v2 §6.1: draw whatever sections the model holds, in order. No wheel or ring checks here.
    for (const s of m.sections) {
      if (s.kind === 'text') {
        const p = h('p', { className: 'fw-definition' }, s.text);
        if (s.core) {
          // Spec v2.2 §4.4: "… A happy feeling.", the core word opening that feeling on the first wheel.
          const { before, label, after, hue, wheel, path } = s.core;
          const link = this.#inked(this.#anchor('fw-link', this.hrefFor(wheel, path), label, () => this.#toWheel(wheel, path)), hue);
          p.append(' ', before, link, after);
        }
        content.append(p);
      } else if (s.kind === 'list') {
        content.append(h('h2', {}, s.heading), h('ul', { className: 'fw-sensations' }, ...s.items.map((i) => h('li', {}, i))));
      } else if (s.kind === 'links') {
        content.append(h('h2', {}, s.heading), s.inline
          ? h('p', { className: 'fw-close-to' }, ...s.rows.map((r) => this.#inkedLink(r)))
          : h('ul', { className: 'fw-rows' }, ...s.rows.map((r) => h('li', {}, this.#inkedLink(r, '\u00A0›')))));
      } else {
        const jump = this.#anchor('fw-link fw-jump', this.hrefFor(s.wheel, s.path), `${s.label}\u00A0›`, () => this.#toWheel(s.wheel, s.path));
        content.append(h('p', { className: 'fw-jump-row' }, jump));
      }
    }
    return h('div', { className: 'fw-card-body' }, h('div', { className: 'fw-card-body-inner' }, content));
  }

  render(): void {
    const m = this.#model;
    this.hidden = m.kind === 'none';
    this.#toggle = this.#head = this.#crumbs = this.#body = this.#share = this.#shareWrap = this.#shareLabel = null;
    if (this.#shareTimer !== null) clearTimeout(this.#shareTimer);
    this.#shareTimer = null;
    // Another word: start at the top, with its breadcrumbs showing (spec v1.3 §5.2).
    this.scrollTop = 0;
    this.#applyInk();
    if (m.kind === 'none') {
      this.removeAttribute('data-open');
      this.replaceChildren();
      return;
    }
    // Emoji wheel spec §2: the emoji, then the word; screen readers hear only the word.
    const title = h('span', { className: 'fw-card-title' });
    if (m.emoji) title.append(emojiSpan(m.emoji), ' ');
    title.append(m.title);
    const toggle = h('button', { type: 'button', className: 'fw-card-toggle' }, dot(m.hue), title, chevronIcon());
    toggle.addEventListener('click', () => this.#emit(this.#model.kind === 'opened' ? { type: 'close' } : { type: 'activate' }));
    // Accordion pattern: the toggle sits inside a heading, so the sections below have a parent.
    const heading = h('div', { className: 'fw-card-heading' }, toggle);
    heading.setAttribute('role', 'heading');
    this.#heading = heading;
    // The bar sticks; Share sits after the toggle in focus order, and the CSS draws it just left of the fold arrow.
    const bar = h('div', { className: 'fw-card-bar' }, heading);
    const head = h('div', { className: 'fw-card-head' }, bar);
    this.#watchHeading(bar);
    this.#toggle = toggle;
    this.#head = head;
    if (m.kind === 'opened') {
      this.#addShare(m);
      if (m.crumbs.length > 0) {
        this.#crumbs = this.#crumbsNav(m.crumbs);
        head.prepend(this.#crumbs);
      }
      this.#body = this.#bodyFor(m);
      this.replaceChildren(head, this.#body);
    } else {
      this.replaceChildren(head);
    }
    this.#setOpen(m.kind === 'opened');
  }
}

if (!customElements.get('fw-card')) customElements.define('fw-card', FwCard);
