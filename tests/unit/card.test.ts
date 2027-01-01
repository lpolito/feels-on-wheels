// @vitest-environment happy-dom
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { loadData } from '../../src/data/load';
import { setLocale } from '../../src/i18n';
import { buildLayout, homes } from '../../src/model/layout';
import { initialState, type Action, type State } from '../../src/state/store';
import { cardModel, type FwCard } from '../../src/ui/card';
import '../../src/ui/toolbar';
import type { FwToolbar } from '../../src/ui/toolbar';

const { wheel, wheels, feelings, locale } = loadData();
const layout = buildLayout(wheel);
const home = homes(layout);
const body = buildLayout(wheels[1]!, home);
const jump = { wheel: 'core', home };
const bIdx = (p: string): number => body.byPath.get(p)!;
const bOpened = (p: string): State => ({ selected: bIdx(p), opened: true, view: { mode: 'ring', ring: body.segments[bIdx(p)]!.ring } });
const idx = (p: string): number => layout.byPath.get(p)!;
const selected = (p: string): State => ({ ...initialState, selected: idx(p) });
const opened = (p: string): State => ({ selected: idx(p), opened: true, view: { mode: 'ring', ring: layout.segments[idx(p)]!.ring } });
beforeAll(() => setLocale(locale));

describe('cardModel', () => {
  const row = (p: string, label: string, hue = 'angry') => ({ index: idx(p), label, hue, path: p });
  const sens = (id: string) => (feelings[id]?.sensations ?? []).map((s) => locale.sensationPhrases[s]);

  test('cardModel: none / selected / opened', () => {
    expect(cardModel(layout, feelings, initialState)).toEqual({ kind: 'none' });
    expect(cardModel(layout, feelings, selected('angry/annoyed'))).toEqual({
      kind: 'selected', wheel: 'core', index: idx('angry/annoyed'), title: 'Annoyed', hue: 'angry',
    });
    const m = cardModel(layout, feelings, opened('angry/annoyed/irritable'));
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.title).toBe('Irritable');
    expect(m.hue).toBe('angry');
    expect(m.crumbs).toEqual([row('angry', 'Angry'), row('angry/annoyed', 'Annoyed')]);
    expect(m.sections).toEqual([
      { kind: 'text', text: locale.feelings['irritable']!.definition },
      { kind: 'list', heading: 'You might notice', items: sens('irritable') },
      { kind: 'links', heading: 'Close to', inline: true, rows: [row('angry/annoyed/provoked', 'Provoked'), row('angry/annoyed/impatient', 'Impatient')] },
    ]);
  });

  test('opened core: no crumbs; definition, You might notice, Narrow it down with 7 rows', () => {
    const m = cardModel(layout, feelings, opened('angry'));
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.crumbs).toEqual([]);
    expect(m.sections.map((x) => x.kind)).toEqual(['text', 'list', 'links']);
    const links = m.sections[2]!;
    if (links.kind !== 'links') throw new Error('expected links');
    expect(links.heading).toBe('Narrow it down');
    expect(links.inline).toBe(false);
    expect(links.rows.map((c) => c.label)).toEqual(['Offended', 'Annoyed', 'Frustrated', 'Furious', 'Disgusted', 'Resentful', 'Jealous']);
  });

  test('area card: one Narrow it down section with its sensations', () => {
    const m = cardModel(body, feelings, bOpened('chest'), jump);
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.hue).toBe('chest');
    expect(m.sections).toEqual([{
      kind: 'links', heading: 'Narrow it down', inline: false,
      rows: ['racing-heart', 'tight-chest', 'aching-chest', 'short-of-breath', 'hollow-feeling', 'warm-chest', 'heavy-heart'].map((s) => ({ index: bIdx(`chest/${s}`), label: locale.sensations[s], hue: 'chest', path: `chest/${s}` })),
    }]);
  });

  test('sensation card: one Could be section', () => {
    const m = cardModel(body, feelings, bOpened('chest/racing-heart'), jump);
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.crumbs).toEqual([{ index: bIdx('chest'), label: 'Chest', hue: 'chest', path: 'chest' }]);
    expect(m.sections).toEqual([{
      kind: 'links', heading: 'Could be feeling', inline: false,
      rows: [['angry', 'Angry', 'angry'], ['attracted', 'Attracted', 'love'], ['scared', 'Scared', 'scared'], ['excited', 'Excited', 'happy']]
        .map(([id, label, hue]) => ({ index: bIdx(`chest/racing-heart/${id}`), label, hue, path: `chest/racing-heart/${id}` })),
    }]);
  });

  test('the urges\' area is "The urge to…" on its card and in breadcrumbs, as on the wheel', () => {
    const own = cardModel(body, feelings, bOpened('urges'), jump);
    if (own.kind !== 'opened') throw new Error('expected opened');
    expect(own.title).toBe('The urge to…');
    const crumbs = (path: string) => {
      const m = cardModel(body, feelings, bOpened(path), jump);
      if (m.kind !== 'opened') throw new Error('expected opened');
      return m.crumbs.map((c) => c.label);
    };
    expect(crumbs('urges/be-close')).toEqual(['The urge to…']);
    expect(crumbs('urges/be-close/lonely')).toEqual(['The urge to…', 'Be close']);
  });

  test('feeling under a sensation: definition, You might notice, Could also be, jump to the feelings wheel', () => {
    const m = cardModel(body, feelings, bOpened('chest/racing-heart/excited'), jump);
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.hue).toBe('happy');
    expect(m.crumbs.map((c) => c.label)).toEqual(['Chest', 'Racing heart']);
    expect(m.sections).toEqual([
      {
        kind: 'text', text: locale.feelings['excited']!.definition,
        // Spec v2.2 §4.4: Excited's home is Happy › Excited.
        core: { before: 'A ', label: 'happy', after: ' feeling.', hue: 'happy', wheel: 'core', path: 'happy' },
      },
      { kind: 'list', heading: 'You might notice', items: sens('excited') },
      { kind: 'links', heading: 'Could also be feeling', inline: true, rows: [
        { index: bIdx('chest/racing-heart/angry'), label: 'Angry', hue: 'angry', path: 'chest/racing-heart/angry' },
        { index: bIdx('chest/racing-heart/attracted'), label: 'Attracted', hue: 'love', path: 'chest/racing-heart/attracted' },
        { index: bIdx('chest/racing-heart/scared'), label: 'Scared', hue: 'scared', path: 'chest/racing-heart/scared' },
      ] },
      { kind: 'jump', label: 'See Excited on the feelings wheel', wheel: 'core', path: 'happy/excited' },
    ]);
  });

  test('the feelings wheel keeps Narrow it down and Close to', () => {
    const mid = cardModel(layout, feelings, opened('scared/anxious'));
    const outer = cardModel(layout, feelings, opened('scared/anxious/worried'));
    if (mid.kind !== 'opened' || outer.kind !== 'opened') throw new Error('expected opened');
    expect(mid.sections.flatMap((x) => (x.kind === 'links' ? [x.heading] : []))).toEqual(['Narrow it down']);
    expect(outer.sections.flatMap((x) => (x.kind === 'links' ? [x.heading] : []))).toEqual(['Close to']);
  });

  test('no jump section on the first wheel', () => {
    const m = cardModel(layout, feelings, opened('scared/anxious'));
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.sections.some((x) => x.kind === 'jump')).toBe(false);
  });
});

describe('cardModel path', () => {
  test('cardModel gives an opened word its path', () => {
    const m = cardModel(layout, feelings, opened('love/attracted/aroused'));
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.path).toBe('love/attracted/aroused');
  });
});

describe('<fw-card> share button', () => {
  const mount = (): FwCard => {
    document.body.innerHTML = '<fw-card></fw-card>';
    return document.querySelector<FwCard>('fw-card')!;
  };
  const share = (el: FwCard) => el.querySelector<HTMLButtonElement>('button.fw-card-share');
  const shown = (b: HTMLElement | null) => b !== null && !b.hidden;

  test('an opened card has a share button named for its word', () => {
    const el = mount();
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    const b = share(el)!;
    expect(b.getAttribute('aria-label')).toBe('Share Aroused');
    expect(b.title).toBe('Share Aroused');
    expect(b.closest('button.fw-card-toggle')).toBeNull();
    expect(b.closest('[role="heading"]')).toBeNull();
    expect(b.querySelector('.fw-share-label')).toBeNull();
  });

  test('"Link copied" is beside Share, not inside it, so tapping it never shares again', () => {
    const el = mount();
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    const label = el.querySelector<HTMLElement>('.fw-share-label')!;
    expect(label.getAttribute('aria-hidden')).toBe('true');
    expect(label.closest('button')).toBeNull();
    expect(label.parentElement).toBe(share(el)!.parentElement);
    let shares = 0;
    el.addEventListener('fw-share', () => shares++);
    label.click();
    expect(shares).toBe(0);
  });

  test('closing hides the label with its button', () => {
    const el = mount();
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    const wrap = share(el)!.parentElement!;
    expect(wrap.hidden).toBe(false);
    el.model = cardModel(layout, feelings, selected('love/attracted/aroused'));
    expect(wrap.hidden).toBe(true);
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    expect(wrap.hidden).toBe(false);
  });

  test('folding with Share focused hands focus to the toggle', () => {
    const el = mount();
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    share(el)!.focus();
    el.model = cardModel(layout, feelings, selected('love/attracted/aroused'));
    expect(document.activeElement).toBe(el.querySelector('.fw-card-toggle'));
  });

  test('a selected card has no share button showing; opening shows it, closing hides it', () => {
    const el = mount();
    el.model = cardModel(layout, feelings, selected('love/attracted/aroused'));
    expect(shown(share(el))).toBe(false);
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    expect(shown(share(el))).toBe(true);
    el.model = cardModel(layout, feelings, selected('love/attracted/aroused'));
    expect(shown(share(el))).toBe(false);
  });

  test("the heading's accessible text is only the word", () => {
    const el = mount();
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    expect(el.querySelector('.fw-card-heading')!.textContent).not.toContain('Share');
  });

  test('Share emits fw-share for the word', () => {
    const el = mount();
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    const got: unknown[] = [];
    el.addEventListener('fw-share', (e) => got.push((e as CustomEvent).detail));
    share(el)!.click();
    expect(got).toEqual([{ what: 'word', wheel: 'core', path: 'love/attracted/aroused' }]);
  });

  test('focus order: toggle, then Share', () => {
    const el = mount();
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    const pos = el.querySelector('.fw-card-toggle')!.compareDocumentPosition(share(el)!);
    expect(pos & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('showCopied shows the label, then hides it', () => {
    vi.useFakeTimers();
    const el = mount();
    el.model = cardModel(layout, feelings, opened('love/attracted/aroused'));
    const label = el.querySelector('.fw-share-label')!;
    el.showCopied();
    expect(label.hasAttribute('data-show')).toBe(true);
    vi.advanceTimersByTime(1600);
    expect(label.hasAttribute('data-show')).toBe(false);
    vi.useRealTimers();
  });
});

describe('<fw-card>', () => {
  const mount = (): { el: FwCard; actions: Action[] } => {
    document.body.innerHTML = '<button id="outside">x</button><fw-card></fw-card>';
    const el = document.querySelector<FwCard>('fw-card')!;
    const actions: Action[] = [];
    el.addEventListener('fw-action', (e) => actions.push((e as CustomEvent<Action>).detail));
    return { el, actions };
  };
  const head = (el: FwCard) => el.querySelector<HTMLButtonElement>('button.fw-card-toggle')!;

  test('none is hidden', () => {
    const { el } = mount();
    el.model = { kind: 'none' };
    expect(el.hidden).toBe(true);
  });

  test('header is a button with aria-expanded false when selected and true when opened', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, selected('angry'));
    expect(el.hidden).toBe(false);
    expect(head(el).getAttribute('aria-expanded')).toBe('false');
    expect(head(el).textContent).toContain('Angry');
    expect(el.querySelector('.fw-card-body')).toBeNull();
    el.model = cardModel(layout, feelings, opened('angry'));
    expect(head(el).getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelector('.fw-card-body')).not.toBeNull();
  });

  test('header click emits activate when selected and close when opened', () => {
    const { el, actions } = mount();
    el.model = cardModel(layout, feelings, selected('angry'));
    head(el).click();
    el.model = cardModel(layout, feelings, opened('angry'));
    head(el).click();
    expect(actions).toEqual([{ type: 'activate' }, { type: 'close' }]);
  });

  test('crumb, row and close-to links emit open(index) on a plain click', () => {
    const { el, actions } = mount();
    el.hrefFor = (w, p) => `/${w}/${p}`;
    el.model = cardModel(layout, feelings, opened('angry/annoyed/irritable'));
    const crumbs = [...el.querySelectorAll<HTMLAnchorElement>('.fw-crumbs a')];
    expect(crumbs.map((b) => b.textContent)).toEqual(['Angry', 'Annoyed']);
    expect(el.querySelector('.fw-crumbs')!.getAttribute('aria-label')).toBe(locale.ui['path']);
    crumbs[1]!.click();
    const close = el.querySelector<HTMLAnchorElement>('.fw-close-to a')!;
    expect(close.textContent).toBe('Provoked');
    close.click();
    el.model = cardModel(layout, feelings, opened('angry'));
    const rows = [...el.querySelectorAll<HTMLAnchorElement>('ul.fw-rows a')];
    expect(rows).toHaveLength(7);
    expect(rows.every((r) => r instanceof HTMLAnchorElement)).toBe(true);
    expect(rows[1]!.getAttribute('href')).toBe('/core/angry/annoyed');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    rows[1]!.dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(actions).toEqual([
      { type: 'open', segment: idx('angry/annoyed') },
      { type: 'open', segment: idx('angry/annoyed/provoked') },
      { type: 'open', segment: idx('angry/annoyed') },
    ]);
  });

  test('crumbs and close-to words link to their own paths', () => {
    const { el } = mount();
    el.hrefFor = (w, p) => `/${w}/${p}`;
    el.model = cardModel(layout, feelings, opened('angry/annoyed/irritable'));
    expect([...el.querySelectorAll('.fw-crumbs a')].map((a) => a.getAttribute('href'))).toEqual(['/core/angry', '/core/angry/annoyed']);
    expect(el.querySelector('.fw-close-to a')!.getAttribute('href')).toBe('/core/angry/annoyed/provoked');
  });

  test('a modified or middle click on a card link is left to the browser', () => {
    const { el, actions } = mount();
    el.model = cardModel(layout, feelings, opened('angry'));
    const row = el.querySelector<HTMLAnchorElement>('ul.fw-rows a')!;
    for (const init of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
      const e = new MouseEvent('click', { bubbles: true, cancelable: true, ...init });
      // Stop it reaching the document, where happy-dom would follow the link.
      el.addEventListener('click', (ev) => ev.stopPropagation(), { once: true });
      row.dispatchEvent(e);
      expect(e.defaultPrevented).toBe(false);
    }
    expect(actions).toEqual([]);
  });

  test('same model does not rebuild; rebuild with focus inside moves focus to the header', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, opened('angry'));
    const row = el.querySelector<HTMLAnchorElement>('ul.fw-rows a')!;
    row.focus();
    el.model = cardModel(layout, feelings, opened('angry'));
    expect(document.activeElement).toBe(row);
    el.model = cardModel(layout, feelings, opened('angry/offended'));
    expect(document.activeElement).toBe(head(el));
    expect(head(el).textContent).toContain('Offended');
  });

  test('re-rendering does not steal focus that is outside the card', () => {
    const { el } = mount();
    const outside = document.getElementById('outside')!;
    outside.focus();
    el.model = cardModel(layout, feelings, opened('angry'));
    el.model = cardModel(layout, feelings, opened('sad'));
    expect(document.activeElement).toBe(outside);
  });

  test('hiding the card with focus inside emits fw-focus-lost', () => {
    const { el } = mount();
    let lost = 0;
    el.addEventListener('fw-focus-lost', () => lost++);
    el.model = cardModel(layout, feelings, selected('angry'));
    head(el).focus();
    el.model = { kind: 'none' };
    expect(el.hidden).toBe(true);
    expect(lost).toBe(1);
  });

  test('breadcrumb links sit outside the toggle button', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, opened('angry/annoyed/irritable'));
    expect(head(el).querySelector('button, a')).toBeNull();
    const nav = el.querySelector('.fw-card-head > nav.fw-crumbs')!;
    expect([...nav.querySelectorAll('a')].map((b) => b.textContent)).toEqual(['Angry', 'Annoyed']);
    expect(el.querySelector('.fw-card-body .fw-crumbs')).toBeNull();
    // Core words have none.
    el.model = cardModel(layout, feelings, opened('sad'));
    expect(el.querySelector('nav.fw-crumbs')).toBeNull();
  });

  test('the heading is level 2 when selected and level 1 when opened', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, selected('angry/annoyed'));
    const heading = el.querySelector('[role="heading"]')!;
    expect(heading.getAttribute('aria-level')).toBe('2');
    const toggle = head(el);
    toggle.focus();
    el.model = cardModel(layout, feelings, opened('angry/annoyed'));
    expect(el.querySelector('[role="heading"]')).toBe(heading);
    expect(heading.getAttribute('aria-level')).toBe('1');
    expect(document.activeElement).toBe(toggle);
    el.model = cardModel(layout, feelings, selected('angry/annoyed'));
    expect(heading.getAttribute('aria-level')).toBe('2');
  });

  test('toggle is a button with aria-expanded inside a heading', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, selected('angry/annoyed'));
    const toggle = head(el);
    expect(toggle.type).toBe('button');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.parentElement!.matches('.fw-card-head > .fw-card-bar > [role="heading"].fw-card-heading')).toBe(true);
    expect(toggle.querySelector('.fw-dot')).not.toBeNull();
    expect(toggle.querySelector('.fw-card-title')!.textContent).toBe('Annoyed');
    expect(toggle.querySelector('.fw-card-chevron')).not.toBeNull();
  });

  test("a place's or sensation's dot is marked as one, and a feeling's isn't, on any wheel (body wheel colors spec §3)", () => {
    const { el } = mount();
    const marked = (): boolean => head(el).querySelector('.fw-dot')!.hasAttribute('data-place');
    for (const [path, place] of [['chest', true], ['chest/racing-heart', true], ['chest/racing-heart/angry', false]] as const) {
      el.model = cardModel(body, feelings, bOpened(path), jump);
      expect(marked(), path).toBe(place);
    }
    el.model = cardModel(layout, feelings, opened('angry'));
    expect(marked(), 'angry on the feelings wheel').toBe(false);
  });

  test('selected → opened on the same word keeps the toggle element and sets data-open', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, selected('angry/annoyed/irritable'));
    const toggle = head(el);
    const dot = toggle.querySelector('.fw-dot');
    toggle.focus();
    el.model = cardModel(layout, feelings, opened('angry/annoyed/irritable'));
    expect(head(el)).toBe(toggle);
    expect(toggle.querySelector('.fw-dot')).toBe(dot);
    expect(document.activeElement).toBe(toggle);
    expect(el.hasAttribute('data-open')).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelectorAll('.fw-card-head > nav.fw-crumbs a')).toHaveLength(2);
    expect(el.querySelector('.fw-card-body .fw-definition')).not.toBeNull();
    expect(el.querySelector<HTMLElement>('.fw-card-body')!.inert).toBe(false);
  });

  test('opened → selected on the same word keeps the body until another word renders', () => {
    const { el, actions } = mount();
    el.model = cardModel(layout, feelings, opened('angry'));
    const toggle = head(el);
    const body = el.querySelector<HTMLElement>('.fw-card-body')!;
    el.model = cardModel(layout, feelings, selected('angry'));
    expect(head(el)).toBe(toggle);
    expect(el.querySelector('.fw-card-body')).toBe(body);
    expect(body.querySelectorAll('ul.fw-rows a')).toHaveLength(7);
    // Folded away: out of reach of the keyboard and assistive tech.
    expect(body.inert).toBe(true);
    expect(el.hasAttribute('data-open')).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    expect(actions).toEqual([{ type: 'activate' }]);
    el.model = cardModel(layout, feelings, selected('sad'));
    expect(el.querySelector('.fw-card-body')).toBeNull();
  });

  test('closing in place with focus in the body or crumbs moves focus to the toggle', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, opened('angry'));
    el.querySelector<HTMLAnchorElement>('ul.fw-rows a')!.focus();
    el.model = cardModel(layout, feelings, selected('angry'));
    expect(document.activeElement).toBe(head(el));
    el.model = cardModel(layout, feelings, opened('angry/annoyed/irritable'));
    el.querySelector<HTMLAnchorElement>('nav.fw-crumbs a')!.focus();
    el.model = cardModel(layout, feelings, selected('angry/annoyed/irritable'));
    expect(document.activeElement).toBe(head(el));
  });

  test('a rebuild for another word scrolls the card back to the top', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, opened('angry'));
    el.scrollTop = 120;
    expect(el.scrollTop).toBe(120);
    el.model = cardModel(layout, feelings, opened('sad'));
    expect(el.scrollTop).toBe(0);
  });

  test('an in-place close keeps the scroll position', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, opened('angry'));
    el.scrollTop = 120;
    el.model = cardModel(layout, feelings, selected('angry'));
    expect(el.scrollTop).toBe(120);
  });

  test('unfoldedHeight is the heading plus the crumbs\' and body\'s natural heights', () => {
    const { el } = mount();
    expect(el.unfoldedHeight()).toBe(0);
    el.model = cardModel(layout, feelings, opened('angry/annoyed'));
    const stub = (sel: string, prop: 'offsetHeight' | 'scrollHeight', v: number) =>
      Object.defineProperty(el.querySelector(sel)!, prop, { configurable: true, get: () => v });
    stub('.fw-card-bar', 'offsetHeight', 56);
    stub('.fw-crumbs-inner', 'scrollHeight', 30);
    stub('.fw-card-body-inner', 'scrollHeight', 250);
    expect(el.unfoldedHeight()).toBe(336);
    // A core word has no crumbs.
    el.model = cardModel(layout, feelings, opened('angry'));
    stub('.fw-card-bar', 'offsetHeight', 56);
    stub('.fw-card-body-inner', 'scrollHeight', 400);
    expect(el.unfoldedHeight()).toBe(456);
  });

  test('rapid open/close/open leaves data-open and aria-expanded matching the last model', () => {
    const { el } = mount();
    const sel = cardModel(layout, feelings, selected('angry/annoyed'));
    const opn = cardModel(layout, feelings, opened('angry/annoyed'));
    el.model = sel;
    const toggle = head(el);
    for (const m of [opn, sel, opn, sel, opn, opn, sel]) {
      el.model = m;
      const open = m.kind === 'opened';
      expect(head(el)).toBe(toggle);
      expect(el.hasAttribute('data-open')).toBe(open);
      expect(toggle.getAttribute('aria-expanded')).toBe(String(open));
      expect(el.querySelectorAll('.fw-card-body')).toHaveLength(1);
      expect(el.querySelectorAll('nav.fw-crumbs')).toHaveLength(1);
      expect(el.querySelector<HTMLElement>('.fw-card-body')!.inert).toBe(!open);
      expect(el.querySelector<HTMLElement>('nav.fw-crumbs')!.inert).toBe(!open);
    }
  });

  test('--ink is set from inks[hue]', () => {
    const { el } = mount();
    el.inks = { angry: '#7a1018', sad: '#2a2450' };
    el.model = cardModel(layout, feelings, selected('angry'));
    expect(el.style.getPropertyValue('--ink')).toBe('#7a1018');
    el.model = cardModel(layout, feelings, opened('sad'));
    expect(el.style.getPropertyValue('--ink')).toBe('#2a2450');
    el.inks = { sad: '#111111' };
    expect(el.style.getPropertyValue('--ink')).toBe('#111111');
  });

  test('no pill classes remain', () => {
    const { el } = mount();
    el.model = cardModel(layout, feelings, opened('angry/annoyed/irritable'));
    expect(el.querySelector('.fw-chip, .fw-chips')).toBeNull();
    for (const b of el.querySelectorAll('button')) expect(b.type).toBe('button');
  });
});

describe('<fw-toolbar>', () => {
  test('Share shows while nothing is selected, Start over while something is', () => {
    document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
    const el = document.querySelector<FwToolbar>('fw-toolbar')!;
    const share = el.querySelector<HTMLButtonElement>('button.fw-share')!;
    const startOver = el.querySelector<HTMLButtonElement>('button.fw-start-over')!;
    el.startOver = false;
    expect(share.hidden).toBe(false);
    expect(startOver.hidden).toBe(true);
    el.startOver = true;
    expect(share.hidden).toBe(true);
    expect(startOver.hidden).toBe(false);
    expect(el.querySelector('.fw-about')).toBeNull();
  });

  test('Share is named for what it shares', () => {
    document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
    const share = document.querySelector<HTMLButtonElement>('fw-toolbar button.fw-share')!;
    expect(share.getAttribute('aria-label')).toBe('Share Feels on Wheels');
    expect(share.title).toBe('Share Feels on Wheels');
  });

  test('the theme button is last, in the corner', () => {
    document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
    const el = document.querySelector<FwToolbar>('fw-toolbar')!;
    expect(el.lastElementChild!.matches('span.fw-theme')).toBe(true);
  });

  test('Share emits fw-share for the site', () => {
    document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
    const el = document.querySelector<FwToolbar>('fw-toolbar')!;
    const got: unknown[] = [];
    document.body.addEventListener('fw-share', (e) => got.push((e as CustomEvent).detail));
    el.querySelector<HTMLButtonElement>('button.fw-share')!.click();
    expect(got).toEqual([{ what: 'site' }]);
  });

  test('showCopied shows "Link copied" for 1.5 s', () => {
    vi.useFakeTimers();
    try {
      document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
      const el = document.querySelector<FwToolbar>('fw-toolbar')!;
      const label = el.querySelector<HTMLElement>('.fw-share-label')!;
      expect(label.hasAttribute('data-show')).toBe(false);
      el.showCopied();
      expect(label.hasAttribute('data-show')).toBe(true);
      expect(label.textContent).toBe('Link copied');
      expect(label.getAttribute('aria-hidden')).toBe('true');
      vi.advanceTimersByTime(1400);
      expect(label.hasAttribute('data-show')).toBe(true);
      vi.advanceTimersByTime(200);
      expect(label.hasAttribute('data-show')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  test('hiding a focused Share hands focus to the wheel', () => {
    document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
    const el = document.querySelector<FwToolbar>('fw-toolbar')!;
    let lost = 0;
    el.addEventListener('fw-focus-lost', () => lost++);
    el.querySelector<HTMLButtonElement>('button.fw-share')!.focus();
    el.startOver = true;
    expect(lost).toBe(1);
  });

  test('hiding Start over while it has focus emits fw-focus-lost', () => {
    document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
    const el = document.querySelector<FwToolbar>('fw-toolbar')!;
    let lost = 0;
    el.addEventListener('fw-focus-lost', () => lost++);
    el.startOver = true;
    el.startOver = false;
    expect(lost).toBe(0);
    el.startOver = true;
    el.querySelector<HTMLButtonElement>('button.fw-start-over')!.focus();
    el.startOver = false;
    expect(lost).toBe(1);
  });

  test('toolbar shows Start over only when something is selected, emits clear then fw-focus-lost', () => {
    document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
    const el = document.querySelector<FwToolbar>('fw-toolbar')!;
    const actions: unknown[] = [];
    el.addEventListener('fw-action', (e) => actions.push((e as CustomEvent).detail));
    el.addEventListener('fw-focus-lost', () => actions.push('fw-focus-lost'));
    el.startOver = false;
    const btn = el.querySelector<HTMLButtonElement>('button.fw-start-over')!;
    expect(btn.hidden).toBe(true);
    el.startOver = true;
    expect(btn.hidden).toBe(false);
    expect(btn.textContent).toBe('Start over');
    expect(btn.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    btn.click();
    expect(actions).toEqual([{ type: 'clear' }, 'fw-focus-lost']);
  });

  test('theme toggle shows the current choice as its icon and name', () => {
    document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
    const el = document.querySelector<FwToolbar>('fw-toolbar')!;
    const btn = el.querySelector<HTMLButtonElement>('button.fw-theme-toggle')!;
    const shown = () => [...btn.querySelectorAll<SVGElement>('svg[data-theme]')].filter((i) => !i.hasAttribute('hidden')).map((i) => i.dataset['theme']);
    for (const [p, name] of [['system', 'Match system'], ['light', 'Light'], ['dark', 'Dark']] as const) {
      el.theme = p;
      expect(btn.getAttribute('aria-label')).toBe(`Theme: ${name}`);
      expect(shown()).toEqual([p]);
      expect(el.querySelector('.fw-theme-label')!.textContent).toBe(name);
      expect(el.querySelector('.fw-theme-label')!.getAttribute('aria-hidden')).toBe('true');
    }
    expect(el.querySelector('select')).toBeNull();
  });

  test('clicking the theme toggle emits the next choice and shows the label for 1.5 s', () => {
    vi.useFakeTimers();
    try {
      document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
      const el = document.querySelector<FwToolbar>('fw-toolbar')!;
      const themes: unknown[] = [];
      el.addEventListener('fw-theme', (e) => themes.push((e as CustomEvent).detail));
      el.theme = 'system';
      const label = el.querySelector<HTMLElement>('.fw-theme-label')!;
      expect(label.hasAttribute('data-show')).toBe(false);
      el.querySelector<HTMLButtonElement>('button.fw-theme-toggle')!.click();
      expect(themes).toEqual(['light']);
      expect(label.hasAttribute('data-show')).toBe(true);
      vi.advanceTimersByTime(1400);
      expect(label.hasAttribute('data-show')).toBe(true);
      vi.advanceTimersByTime(200);
      expect(label.hasAttribute('data-show')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  test('clicking quickly restarts the label timer', () => {
    vi.useFakeTimers();
    try {
      document.body.innerHTML = '<fw-toolbar></fw-toolbar>';
      const el = document.querySelector<FwToolbar>('fw-toolbar')!;
      const btn = el.querySelector<HTMLButtonElement>('button.fw-theme-toggle')!;
      const label = el.querySelector<HTMLElement>('.fw-theme-label')!;
      for (let k = 0; k < 3; k++) {
        btn.click();
        vi.advanceTimersByTime(1000);
      }
      vi.advanceTimersByTime(400); // 1.4 s after the last click
      expect(label.hasAttribute('data-show')).toBe(true);
      vi.advanceTimersByTime(200);
      expect(label.hasAttribute('data-show')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

});

describe('<fw-card> on the body wheel', () => {
  test('the jump link has its path and dispatches fw-wheel with wheel and path', () => {
    document.body.innerHTML = '<fw-card></fw-card>';
    const el = document.querySelector<FwCard>('fw-card')!;
    const got: unknown[] = [];
    document.body.addEventListener('fw-wheel', (e) => got.push((e as CustomEvent).detail));
    el.hrefFor = (w, p) => `/${w}/${p}`;
    el.model = cardModel(body, feelings, bOpened('chest/racing-heart/excited'), jump);
    const b = el.querySelector<HTMLAnchorElement>('a.fw-jump')!;
    expect(b.textContent).toBe('See Excited on the feelings wheel\u00A0›');
    expect(b.getAttribute('href')).toBe('/core/happy/excited');
    b.click();
    expect(got).toEqual([{ wheel: 'core', path: 'happy/excited' }]);
  });

  test('Could be rows each carry their own ink', () => {
    document.body.innerHTML = '<fw-card></fw-card>';
    const el = document.querySelector<FwCard>('fw-card')!;
    el.inks = { chest: '#111111', angry: '#222222', love: '#555555', scared: '#333333', happy: '#444444' };
    el.model = cardModel(body, feelings, bOpened('chest/racing-heart'), jump);
    const rows = [...el.querySelectorAll<HTMLAnchorElement>('ul.fw-rows a')];
    expect(rows.map((r) => r.textContent)).toEqual(['Angry\u00A0›', 'Attracted\u00A0›', 'Scared\u00A0›', 'Excited\u00A0›']);
    expect(rows.map((r) => r.style.getPropertyValue('--ink'))).toEqual(['#222222', '#555555', '#333333', '#444444']);
    expect(el.querySelector('h2')!.textContent).toBe('Could be feeling');
  });

  test('a new theme\'s inks reach the breadcrumbs and rows of an open card', () => {
    document.body.innerHTML = '<fw-card></fw-card>';
    const el = document.querySelector<FwCard>('fw-card')!;
    el.inks = { chest: '#111111', angry: '#222222', love: '#555555', scared: '#333333', happy: '#444444' };
    el.model = cardModel(body, feelings, bOpened('chest/racing-heart'), jump);
    el.inks = { chest: '#aaaaaa', angry: '#bbbbbb', love: '#eeeeee', scared: '#cccccc', happy: '#dddddd' };
    const crumbs = [...el.querySelectorAll<HTMLAnchorElement>('nav.fw-crumbs a')];
    expect(crumbs.map((a) => a.style.getPropertyValue('--ink'))).toEqual(['#aaaaaa']);
    const rows = [...el.querySelectorAll<HTMLAnchorElement>('ul.fw-rows a')];
    expect(rows.map((r) => r.style.getPropertyValue('--ink'))).toEqual(['#bbbbbb', '#eeeeee', '#cccccc', '#dddddd']);
  });

  test("breadcrumbs carry their own ink, not the opened word's", () => {
    document.body.innerHTML = '<fw-card></fw-card>';
    const el = document.querySelector<FwCard>('fw-card')!;
    el.inks = { chest: '#111111', scared: '#222222' };
    el.model = cardModel(body, feelings, bOpened('chest/racing-heart/scared'), jump);
    const crumbs = [...el.querySelectorAll<HTMLAnchorElement>('nav.fw-crumbs a')];
    expect(crumbs.map((a) => a.textContent)).toEqual(['Chest', 'Racing heart']);
    expect(crumbs.map((a) => a.style.getPropertyValue('--ink'))).toEqual(['#111111', '#111111']);
    expect(el.style.getPropertyValue('--ink')).toBe('#222222');
  });
});

describe('the core feeling on the body wheel (spec v2.2 §4.4)', () => {
  const textSection = (m: ReturnType<typeof cardModel>) => {
    if (m.kind !== 'opened') throw new Error('expected opened');
    const s = m.sections[0]!;
    if (s.kind !== 'text') throw new Error('expected text first');
    return s;
  };

  test('a body wheel feeling names its core feeling after the definition', () => {
    expect(textSection(cardModel(body, feelings, bOpened('whole-body/nothing-much/content'), jump))).toEqual({
      kind: 'text', text: locale.feelings['content']!.definition,
      core: { before: 'A ', label: 'happy', after: ' feeling.', hue: 'happy', wheel: 'core', path: 'happy' },
    });
  });

  test('the article comes from the locale', () => {
    const s = textSection(cardModel(body, feelings, bOpened('urges/lash-out/furious'), jump));
    expect(s.core).toMatchObject({ before: 'An ', label: 'angry', path: 'angry' });
  });

  test('no core sentence on a core feeling on the body wheel, a feeling with no home, or the feelings wheel', () => {
    expect(textSection(cardModel(body, feelings, bOpened('chest/racing-heart/scared'), jump)).core).toBeUndefined();
    const homeless = { wheel: 'core', home: new Map() };
    expect(textSection(cardModel(body, feelings, bOpened('whole-body/nothing-much/content'), homeless)).core).toBeUndefined();
    expect(textSection(cardModel(layout, feelings, opened('happy/interested'))).core).toBeUndefined();
  });

  test('<fw-card> draws the sentence in the definition, its link dispatching fw-wheel in the core ink', () => {
    document.body.innerHTML = '<fw-card></fw-card>';
    const el = document.querySelector<FwCard>('fw-card')!;
    el.inks = { happy: '#123456' };
    el.hrefFor = (w, p) => `/${w}/${p}`;
    const got: unknown[] = [];
    document.body.addEventListener('fw-wheel', (e) => got.push((e as CustomEvent).detail));
    el.model = cardModel(body, feelings, bOpened('whole-body/nothing-much/content'), jump);
    const p = el.querySelector('.fw-definition')!;
    expect(p.textContent).toBe(`${locale.feelings['content']!.definition} A happy feeling.`);
    const link = p.querySelector<HTMLAnchorElement>('a.fw-link')!;
    expect(link.textContent).toBe('happy');
    expect(link.style.getPropertyValue('--ink')).toBe('#123456');
    expect(link.getAttribute('href')).toBe('/core/happy');
    link.click();
    expect(got).toEqual([{ wheel: 'core', path: 'happy' }]);
  });
});

describe('<fw-card> across wheels (final review #1)', () => {
  // Segment indices are per wheel, so the same index on two wheels is two different words.
  const i = bIdx('chest/racing-heart');
  const coreOpened: State = { selected: i, opened: true, view: { mode: 'ring', ring: layout.segments[i]!.ring } };
  const titleOf = (el: FwCard) => el.querySelector('.fw-card-title')!.textContent;

  test('the same index on another wheel re-renders the card (opened → opened)', () => {
    document.body.innerHTML = '<fw-card></fw-card>';
    const el = document.querySelector<FwCard>('fw-card')!;
    el.model = cardModel(layout, feelings, coreOpened);
    expect(titleOf(el)).not.toBe('Racing heart');
    el.model = cardModel(body, feelings, bOpened('chest/racing-heart'), jump);
    expect(titleOf(el)).toBe('Racing heart');
    expect(el.querySelector('h2')!.textContent).toBe('Could be feeling');
  });

  test('the same index on another wheel re-renders the card (selected → opened)', () => {
    document.body.innerHTML = '<fw-card></fw-card>';
    const el = document.querySelector<FwCard>('fw-card')!;
    el.model = cardModel(layout, feelings, { ...initialState, selected: i });
    el.model = cardModel(body, feelings, bOpened('chest/racing-heart'), jump);
    expect(titleOf(el)).toBe('Racing heart');
  });

  test('selected and opened models name their wheel', () => {
    expect(cardModel(body, feelings, bOpened('chest'), jump)).toMatchObject({ wheel: 'body' });
    expect(cardModel(layout, feelings, { ...initialState, selected: i })).toMatchObject({ wheel: 'core' });
  });
});

describe('the emoji wheel\'s card (emoji wheel spec §2)', () => {
  const emoji = buildLayout(wheels.find((w) => w.id === 'emoji')!, home);
  const eIdx = (p: string): number => emoji.byPath.get(p)!;
  const eOpened = (p: string): State => ({ selected: eIdx(p), opened: true, view: { mode: 'ring', ring: emoji.segments[eIdx(p)]!.ring } });
  const eRow = (p: string, label: string, e: string, hue = 'happy') => ({ index: eIdx(p), label, emoji: e, hue, path: p });

  test('emoji then word in the title, emoji crumbs and rows, and no link out, even when given a jump', () => {
    for (const j of [undefined, jump]) {
      const m = cardModel(emoji, feelings, eOpened('happy/amazed'), j);
      if (m.kind !== 'opened') throw new Error('expected opened');
      expect(m.title).toBe('Amazed');
      expect(m.emoji).toBe('🤯');
      expect(m.crumbs).toEqual([eRow('happy', 'Happy', '😃')]);
      expect(m.sections).toEqual([
        { kind: 'text', text: locale.feelings['amazed']!.definition },
        { kind: 'list', heading: 'You might notice', items: (feelings['amazed']?.sensations ?? []).map((x) => locale.sensationPhrases[x]) },
        { kind: 'links', heading: 'Narrow it down', inline: false, rows: [eRow('happy/amazed/awe', 'Awe', '😮'), eRow('happy/amazed/impressed', 'Impressed', '🤩')] },
      ]);
    }
  });

  test('a middle emoji with no outer emoji has no links: no Close to, and no Narrow it down', () => {
    const m = cardModel(emoji, feelings, eOpened('happy/excited'), jump);
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.sections.map((x) => x.kind)).toEqual(['text', 'list']);
  });

  test("an outer emoji's card names its core and middle emoji in the crumbs", () => {
    const m = cardModel(emoji, feelings, eOpened('happy/cheerful/amused'), jump);
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect([m.emoji, m.title]).toEqual(['😂', 'Amused']);
    expect(m.crumbs).toEqual([eRow('happy', 'Happy', '😃'), eRow('happy/cheerful', 'Cheerful', '😄')]);
    expect(m.sections.at(-1)).toEqual({ kind: 'links', heading: 'Close to', inline: true, rows: [eRow('happy/cheerful/playful', 'Playful', '🤪')] });
  });

  test("a core's emoji card lists its middle emoji under Narrow it down", () => {
    const m = cardModel(emoji, feelings, eOpened('love'), jump);
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.emoji).toBe('🥰');
    expect(m.sections.at(-1)).toEqual({ kind: 'links', heading: 'Narrow it down', inline: false, rows: [
      eRow('love/attracted', 'Attracted', '😍', 'love'), eRow('love/affection', 'Affection', '🫶', 'love'),
      eRow('love/compassion', 'Compassion', '❤️‍🩹', 'love'),
    ] });
    expect(m.sections.some((x) => x.kind === 'jump')).toBe(false);
  });

  test('the card reads emoji from the feelings it is given', () => {
    const other = structuredClone(feelings);
    other['amazed']!.emoji = '😮';
    const m = cardModel(emoji, other, eOpened('happy/amazed'));
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.emoji).toBe('😮');
  });

  test('a selected emoji shows its emoji and word', () => {
    expect(cardModel(emoji, feelings, { ...initialState, selected: eIdx('sad') })).toEqual({
      kind: 'selected', wheel: 'emoji', index: eIdx('sad'), title: 'Sad', emoji: '😢', hue: 'sad',
    });
  });

  test("rendered: the title and each link show the emoji, then the word; screen readers hear only the word", () => {
    document.body.innerHTML = '<fw-card></fw-card>';
    const el = document.querySelector<FwCard>('fw-card')!;
    el.model = cardModel(emoji, feelings, eOpened('happy/amazed'));
    const hidden = (a: Element): string[] => [...a.querySelectorAll('[aria-hidden="true"]')].map((x) => x.textContent!);
    const crumb = el.querySelector<HTMLAnchorElement>('nav.fw-crumbs a')!;
    expect(crumb.textContent).toBe('😃Happy');
    expect(hidden(crumb)).toEqual(['😃']);
    expect(crumb.hasAttribute('aria-label')).toBe(false);
    const title = el.querySelector<HTMLElement>('.fw-card-title')!;
    expect(title.textContent).toBe('🤯 Amazed');
    expect(hidden(title)).toEqual(['🤯']);
    el.model = cardModel(emoji, feelings, eOpened('happy/cheerful/amused'));
    const closeTo = [...el.querySelectorAll<HTMLAnchorElement>('p.fw-close-to a')];
    expect(closeTo.map((a) => a.textContent)).toEqual(['🤪Playful']);
    expect(closeTo.flatMap(hidden)).toEqual(['🤪']);
    el.model = cardModel(emoji, feelings, eOpened('love'));
    const rows = [...el.querySelectorAll<HTMLAnchorElement>('ul.fw-rows a')];
    expect(rows.map((a) => a.textContent)).toEqual(['😍Attracted\u00A0›', '🫶Affection\u00A0›', '❤️‍🩹Compassion\u00A0›']);
    expect(rows.flatMap(hidden)).toEqual(['😍', '🫶', '❤️‍🩹']);
  });

  test('the feelings and body cards have no emoji', () => {
    const m = cardModel(body, feelings, bOpened('chest/racing-heart'), jump);
    if (m.kind !== 'opened') throw new Error('expected opened');
    expect(m.emoji).toBeUndefined();
    expect(m.crumbs.every((r) => r.emoji === undefined)).toBe(true);
  });
});


describe('one-line card links (spec 2026-12-10)', () => {
  const mount = (): FwCard => {
    document.body.innerHTML = '<fw-card></fw-card>';
    return document.querySelector<FwCard>('fw-card')!;
  };
  const classes = (a: Element) => [...a.children].map((c) => c.className);

  test('a Narrow it down link has its word and its arrow as separate pieces', () => {
    const el = mount();
    const m = cardModel(layout, feelings, opened('angry'));
    if (m.kind !== 'opened') throw new Error('expected opened');
    const first = m.sections.flatMap((x) => (x.kind === 'links' && !x.inline ? x.rows : []))[0]!.label;
    el.model = m;
    const a = el.querySelector('.fw-rows .fw-link')!;
    expect(classes(a)).toEqual(['fw-link-label', 'fw-link-arrow']);
    expect(a.querySelector('.fw-link-label')!.textContent).toBe(first);
    expect(a.querySelector('.fw-link-arrow')!.textContent).toBe('\u00A0›');
    expect(a.textContent).toBe(`${first}\u00A0›`);
  });

  test("on the emoji wheel the emoji comes first, then the word, then the arrow", () => {
    const emoji = buildLayout(wheels.find((w) => w.id === 'emoji')!, home);
    const i = emoji.byPath.get('love')!;
    const el = mount();
    el.model = cardModel(emoji, feelings, { selected: i, opened: true, view: { mode: 'ring', ring: emoji.segments[i]!.ring } });
    const a = el.querySelector('.fw-rows .fw-link')!;
    expect(classes(a)).toEqual(['fw-card-emoji', 'fw-link-label', 'fw-link-arrow']);
    expect(a.querySelector('.fw-link-label')!.textContent).toBe('Attracted');
  });

  test('a crumb link is built as before, with no separate word', () => {
    const el = mount();
    el.model = cardModel(layout, feelings, opened('angry/annoyed'));
    const crumb = el.querySelector('.fw-crumbs-row .fw-link')!;
    expect(crumb.querySelector('.fw-link-label')).toBeNull();
    expect(crumb.textContent).toBe('Angry');
  });
});
