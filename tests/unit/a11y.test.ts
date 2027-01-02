// @vitest-environment happy-dom
import { beforeAll, beforeEach, describe, expect, test, vi, type Mock } from 'vitest';
import { loadData } from '../../src/data/load';
import { setLocale } from '../../src/i18n';
import { buildLayout, homes } from '../../src/model/layout';
import { initialState, type Action, type State } from '../../src/state/store';
import { announceFor, createA11yTree, describe as describeSeg } from '../../src/a11y/tree';
import { createAnnouncer } from '../../src/a11y/announce';

const { wheel, wheels, locale } = loadData();
const layout = buildLayout(wheel);
const bodyLayout = buildLayout(wheels[1]!, homes(layout));
const idx = (p: string): number => layout.byPath.get(p)!;
beforeAll(() => setLocale(locale));

let root: HTMLElement;
let dispatch: Mock<(a: Action) => void>;
let toCard: Mock<() => void>;
/** What the stub for the word at 3 o'clock returns. */
let start: number;
const startWord = (): number => start;
beforeEach(() => {
  document.body.innerHTML = '<div id="tree"></div>';
  root = document.getElementById('tree')!;
  dispatch = vi.fn<(a: Action) => void>();
  toCard = vi.fn<() => void>();
  start = idx('sad');
});

const items = () => [...root.querySelectorAll<HTMLElement>('[role="treeitem"]')];
const item = (i: number) => document.getElementById(`fw-node-${i}`)!;
const sel = (p: string): State => ({ ...initialState, selected: idx(p) });
const opened = (p: string): State => ({ selected: idx(p), opened: true, view: { mode: 'ring', ring: layout.segments[idx(p)]!.ring } });

describe('a11y tree', () => {
  test('renders 162 treeitems with correct aria-level inside a labelled tree', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(initialState);
    expect(root.getAttribute('role')).toBe('tree');
    expect(root.getAttribute('aria-label')).toBe('Feelings wheel');
    expect(items()).toHaveLength(162);
    expect(item(idx('angry')).getAttribute('aria-level')).toBe('1');
    expect(item(idx('angry/annoyed/irritable')).getAttribute('aria-level')).toBe('3');
    expect(item(idx('angry/annoyed/irritable')).hasAttribute('aria-expanded')).toBe(false);
    expect(item(idx('angry')).querySelector(':scope > [role="group"]')).not.toBeNull();
  });

  test('one tabindex=0: the selection, or else startWord()', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    const tabbable = () => items().filter((el) => el.tabIndex === 0);
    tree.update(initialState);
    expect(tabbable()).toEqual([item(idx('sad'))]);
    tree.update(sel('sad/lonely'));
    expect(tabbable()).toEqual([item(idx('sad/lonely'))]);
    start = idx('happy');
    tree.update(initialState);
    expect(tabbable()).toEqual([item(idx('happy'))]);
  });

  test('ArrowDown dispatches step +1 and prevents scrolling', () => {
    createA11yTree(root, layout, dispatch, startWord, toCard).update(initialState);
    const ev = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    item(idx('angry')).dispatchEvent(ev);
    expect(dispatch).toHaveBeenCalledWith({ type: 'step', delta: 1, from: idx('angry') });
    expect(ev.defaultPrevented).toBe(true);
  });

  test('Enter and Space dispatch activate', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(sel('angry'));
    item(idx('angry')).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    item(idx('angry')).dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    const from = idx('angry');
    expect(dispatch.mock.calls).toEqual([[{ type: 'activate', from }], [{ type: 'activate', from }]]);
  });

  test('a click (a screen reader\'s double-tap) opens the word, not the words around it', () => {
    createA11yTree(root, layout, dispatch, startWord, toCard).update(initialState);
    for (const p of ['angry', 'angry/annoyed', 'angry/annoyed/irritable']) item(idx(p)).click();
    expect(dispatch.mock.calls.map((c) => c[0])).toEqual([
      { type: 'open', segment: idx('angry') },
      { type: 'open', segment: idx('angry/annoyed') },
      { type: 'open', segment: idx('angry/annoyed/irritable') },
    ]);
  });

  test('each word listens for its own click', () => {
    // VoiceOver on iPhone clicks the nearest element with a listener, so one on the tree would hide which word it was.
    // A click that doesn't bubble reaches only the word's own listener.
    createA11yTree(root, layout, dispatch, startWord, toCard).update(initialState);
    for (const el of items()) el.dispatchEvent(new MouseEvent('click', { bubbles: false }));
    expect(dispatch.mock.calls.map((c) => c[0])).toEqual(items().map((el) => ({ type: 'open', segment: Number(el.dataset['index']) })));
  });

  test('a click moves focus to the card once the word is open; keys leave it in the tree', () => {
    createA11yTree(root, layout, dispatch, startWord, toCard).update(initialState);
    item(idx('happy')).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(toCard).not.toHaveBeenCalled();
    dispatch.mockClear();
    item(idx('happy')).click();
    expect(toCard).toHaveBeenCalledTimes(1);
    expect(dispatch.mock.invocationCallOrder[0]!).toBeLessThan(toCard.mock.invocationCallOrder[0]!);
  });

  test('tabbing into the tree keeps an existing selection', () => {
    createA11yTree(root, layout, dispatch, startWord, toCard).update(sel('sad'));
    item(idx('sad')).focus();
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('focusing the tree selects nothing', () => {
    document.body.insertAdjacentHTML('afterbegin', '<button id="before">x</button>');
    createA11yTree(root, layout, dispatch, startWord, toCard).update(initialState);
    document.getElementById('before')!.focus();
    items().find((el) => el.tabIndex === 0)!.focus();
    expect(document.activeElement).toBe(item(idx('sad')));
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('with nothing selected, update never moves focus between words', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(initialState);
    item(idx('angry/annoyed/irritable')).focus();
    start = idx('happy');
    tree.update(initialState);
    expect(document.activeElement).toBe(item(idx('angry/annoyed/irritable')));
    expect(items().filter((el) => el.tabIndex === 0)).toEqual([item(idx('sad'))]);
  });

  test("rest moves focus to the new word at 3 o'clock only from the old one", () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    const tabbable = () => items().filter((el) => el.tabIndex === 0);
    tree.update(initialState);
    item(idx('sad')).focus();
    start = idx('happy');
    const spy = vi.spyOn(item(idx('happy')), 'focus');
    tree.rest();
    expect(document.activeElement).toBe(item(idx('happy')));
    expect(spy).toHaveBeenCalledWith({ preventScroll: true });
    expect(tabbable()).toEqual([item(idx('happy'))]);
    item(idx('angry')).focus();
    start = idx('sad');
    tree.rest();
    expect(document.activeElement).toBe(item(idx('angry')));
    expect(tabbable()).toEqual([item(idx('sad'))]);
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('rest leaves a selection alone', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(sel('angry'));
    item(idx('angry')).focus();
    start = idx('happy');
    tree.rest();
    expect(document.activeElement).toBe(item(idx('angry')));
    expect(items().filter((el) => el.tabIndex === 0)).toEqual([item(idx('angry'))]);
  });

  test('clearing with focus in the tree moves focus to startWord()', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(sel('angry'));
    item(idx('angry')).focus();
    start = idx('happy');
    tree.update(initialState);
    expect(document.activeElement).toBe(item(idx('happy')));
    expect(items().filter((el) => el.tabIndex === 0)).toEqual([item(idx('happy'))]);
  });

  test('keys with nothing selected carry the focused word', () => {
    createA11yTree(root, layout, dispatch, startWord, toCard).update(initialState);
    const inner = item(idx('angry/annoyed/irritable'));
    inner.focus();
    inner.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(dispatch.mock.calls).toEqual([[{ type: 'step', delta: 1, from: idx('angry/annoyed/irritable') }]]);
  });

  test('focusSelected with nothing selected does not select anything', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(initialState);
    tree.focusSelected();
    expect(document.activeElement).toBe(item(idx('sad')));
    expect(dispatch).not.toHaveBeenCalled();
  });

  test("+, = and − work while the wheel's tree has focus", () => {
    createA11yTree(root, layout, dispatch, startWord, toCard).update(sel('angry'));
    for (const key of ['+', '=', '-']) item(idx('angry')).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    const from = idx('angry');
    expect(dispatch.mock.calls.map((c) => c[0])).toEqual([{ type: 'activate', from }, { type: 'activate', from }, { type: 'stepOut' }]);
  });

  test('modified keys (browser zoom, Back) are left to the browser', () => {
    createA11yTree(root, layout, dispatch, startWord, toCard).update(sel('angry'));
    for (const init of [{ key: '=', ctrlKey: true }, { key: '-', metaKey: true }, { key: 'ArrowLeft', altKey: true }, { key: 'ArrowLeft', metaKey: true }]) {
      const ev = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
      item(idx('angry')).dispatchEvent(ev);
      expect(ev.defaultPrevented, JSON.stringify(init)).toBe(false);
    }
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('update moves DOM focus to the selected item when the tree has focus', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(initialState);
    item(idx('sad')).focus();
    tree.update(sel('happy'));
    expect(document.activeElement).toBe(item(idx('happy')));
  });

  test('update does not steal focus when the tree is not focused', () => {
    document.body.insertAdjacentHTML('beforeend', '<button id="other">x</button>');
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(initialState);
    document.getElementById('other')!.focus();
    tree.update(sel('sad'));
    expect(document.activeElement!.id).toBe('other');
  });

  test('focusSelected moves DOM focus to the selection without scrolling', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(sel('happy'));
    const spy = vi.spyOn(item(idx('happy')), 'focus');
    tree.focusSelected();
    expect(spy).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(item(idx('happy')));
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('aria-selected only on selected; aria-current only when opened; aria-expanded on ancestors', () => {
    const tree = createA11yTree(root, layout, dispatch, startWord, toCard);
    tree.update(sel('angry/annoyed/irritable'));
    expect(items().filter((el) => el.getAttribute('aria-selected') === 'true')).toEqual([item(idx('angry/annoyed/irritable'))]);
    expect(items().filter((el) => el.hasAttribute('aria-current'))).toEqual([]);
    expect(item(idx('angry')).getAttribute('aria-expanded')).toBe('true');
    expect(item(idx('angry/annoyed')).getAttribute('aria-expanded')).toBe('true');
    expect(item(idx('sad')).getAttribute('aria-expanded')).toBe('false');
    tree.update(opened('angry/annoyed/irritable'));
    expect(items().filter((el) => el.getAttribute('aria-current') === 'true')).toEqual([item(idx('angry/annoyed/irritable'))]);
    expect(items().filter((el) => el.getAttribute('aria-selected') === 'true')).toEqual([item(idx('angry/annoyed/irritable'))]);
    tree.update(sel('angry/annoyed/irritable'));
    expect(items().filter((el) => el.hasAttribute('aria-current'))).toEqual([]);
  });
});

describe('announceFor', () => {
  test('selecting announces the description', () => {
    expect(announceFor(layout, initialState, sel('angry/annoyed/irritable'))).toBe('Irritable. In Angry, Annoyed.');
  });

  test('opening announces opened, with the path for non-core words', () => {
    expect(announceFor(layout, sel('angry/annoyed/irritable'), opened('angry/annoyed/irritable'))).toBe('Irritable, opened. In Angry, Annoyed.');
    expect(announceFor(layout, opened('angry/annoyed/irritable'), opened('angry/annoyed'))).toBe('Annoyed, opened. In Angry.');
    expect(announceFor(layout, initialState, opened('angry'))).toBe('Angry, opened.');
  });

  test('closing announces closed', () => {
    expect(announceFor(layout, opened('angry/annoyed/irritable'), sel('angry/annoyed/irritable'))).toBe('Irritable, closed.');
  });

  test('nothing to say: null', () => {
    expect(announceFor(layout, sel('angry'), { ...sel('angry') })).toBeNull();
    expect(announceFor(layout, sel('angry'), initialState)).toBeNull();
  });
});

describe('describe + announcer', () => {
  test('describe(irritable) reads its path', () => {
    expect(describeSeg(layout, idx('angry/annoyed/irritable'))).toBe('Irritable. In Angry, Annoyed.');
    expect(describeSeg(layout, idx('angry'))).toBe('Angry.');
  });

  test('announcer re-announces identical text', async () => {
    const el = document.createElement('div');
    const announce = createAnnouncer(el);
    announce('Irritable.');
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    expect(el.textContent).toBe('Irritable.');
    announce('Irritable.');
    expect(el.textContent).toBe('');
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    expect(el.textContent).toBe('Irritable.');
  });
});

describe('body wheel (v2)', () => {
  test('describe names a feeling with its area and sensation', () => {
    expect(describeSeg(bodyLayout, bodyLayout.byPath.get('chest/racing-heart/scared')!)).toBe('Scared. In Chest, Racing heart.');
  });

  test('describe reads an urge\'s path', () => {
    expect(describeSeg(bodyLayout, bodyLayout.byPath.get('urges/run/terrified')!)).toBe('Terrified. In The urge to…, Run.');
  });

  test('the body tree has 216 treeitems', () => {
    createA11yTree(root, bodyLayout, dispatch, startWord, toCard);
    expect(items()).toHaveLength(216);
  });

  test('the tree is named after its wheel', () => {
    createA11yTree(root, bodyLayout, dispatch, startWord, toCard);
    expect(root.getAttribute('aria-label')).toBe(locale.wheels['body']!.name);
  });
});
