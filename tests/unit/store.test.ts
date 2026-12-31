import { describe, expect, test, vi } from 'vitest';
import { loadData } from '../../src/data/load';
import { buildLayout, ringNeighbor } from '../../src/model/layout';
import { createUnfold } from '../../src/model/unfold';
import { centerChild, createStore, initialState, reduce, withFrom, type Action, type State } from '../../src/state/store';

const layout = buildLayout(loadData().wheel);
const idx = (p: string): number => layout.byPath.get(p)!;
const run = (s: State, ...actions: Action[]): State => actions.reduce((acc, a) => reduce(layout, acc, a), s);
const ringNeighborOf = (p: string): number => ringNeighbor(layout, idx(p), 1);
const wheel = { mode: 'wheel' } as const;
const ring = (r: number) => ({ mode: 'ring', ring: r }) as const;
const selected = (p: string, extra: Partial<State> = {}): State => ({ ...initialState, selected: idx(p), ...extra });
const opened = (p: string): State => ({ selected: idx(p), opened: true, view: ring(layout.segments[idx(p)]!.ring) });

describe('initial state', () => {
  test('nothing selected, whole wheel, hint showing', () => {
    expect(initialState).toEqual({ selected: null, opened: false, view: wheel });
  });
});

describe('select', () => {
  test('select on the wheel selects without opening or moving the view', () => {
    const s = run(initialState, { type: 'select', segment: idx('angry/annoyed') });
    expect(s).toEqual({ selected: idx('angry/annoyed'), opened: false, view: wheel });
  });

  test('select another word moves the selection', () => {
    const s = run(selected('angry'), { type: 'select', segment: idx('sad') });
    expect(s.selected).toBe(idx('sad'));
    expect(s.opened).toBe(false);
  });

  test('select same word opens it', () => {
    const s = run(selected('angry/annoyed'), { type: 'select', segment: idx('angry/annoyed') });
    expect(s).toEqual(opened('angry/annoyed'));
  });

  test('select while opened opens the new word in its ring', () => {
    const s = run(opened('angry/annoyed'), { type: 'select', segment: idx('sad/hurt/rejected') });
    expect(s).toEqual(opened('sad/hurt/rejected'));
  });

});

describe('open / close / clear / escape', () => {
  test('open from nothing opens in the word ring', () => {
    expect(run(initialState, { type: 'open', segment: idx('angry/annoyed/irritable') })).toEqual(opened('angry/annoyed/irritable'));
  });

  test('close keeps the selection and returns to wheel', () => {
    const s = run(opened('angry/annoyed'), { type: 'close' });
    expect(s).toEqual({ selected: idx('angry/annoyed'), opened: false, view: wheel });
  });

  test('close when only selected is a no-op (same object)', () => {
    const s = selected('angry');
    expect(reduce(layout, s, { type: 'close' })).toBe(s);
  });

  test('clear drops the selection and returns to wheel', () => {
    expect(run(opened('angry'), { type: 'clear' })).toEqual({ ...initialState });
    expect(run(selected('angry'), { type: 'clear' })).toEqual({ ...initialState });
  });

  test('escape closes then clears', () => {
    const closed = run(opened('angry/annoyed'), { type: 'escape' });
    expect(closed).toEqual(selected('angry/annoyed'));
    expect(run(closed, { type: 'escape' })).toEqual({ ...initialState });
  });
});

describe('step', () => {
  test('step with nothing selected selects the start word', () => {
    const s = run(initialState, { type: 'step', delta: 1 });
    expect(s.selected).toBe(layout.start);
    expect(s.opened).toBe(false);
  });

  test('step while selected selects the ring neighbour, wrapping', () => {
    const last = layout.rings[0]!.segments[5]!;
    const s = run({ ...initialState, selected: last }, { type: 'step', delta: 1 });
    expect(s).toEqual(selected('happy'));
    expect(run(selected('angry'), { type: 'step', delta: 1 }).selected).toBe(idx('love'));
  });

  test('step while opened opens the ring neighbour', () => {
    expect(run(opened('angry'), { type: 'step', delta: -1 })).toEqual(opened('happy'));
  });
});

describe('toChild / toParent', () => {
  test('toChild while selected selects the center child, as when opened', () => {
    expect(run(selected('angry/annoyed'), { type: 'toChild' })).toEqual(selected('angry/annoyed/irritable'));
  });

  test('toChild while opened opens the center child', () => {
    expect(run(opened('angry/annoyed'), { type: 'toChild' })).toEqual(opened('angry/annoyed/irritable'));
  });

  test('toChild on an opened leaf is a no-op (same object)', () => {
    const s = opened('angry/annoyed/irritable');
    expect(reduce(layout, s, { type: 'toChild' })).toBe(s);
  });

  test('toChild on a selected leaf is a no-op (same object)', () => {
    const s = selected('angry/annoyed/irritable');
    expect(reduce(layout, s, { type: 'toChild' })).toBe(s);
  });

  test('toParent while selected selects the parent; at the core it is a no-op', () => {
    expect(run(selected('angry/annoyed'), { type: 'toParent' })).toEqual(selected('angry'));
    const core = selected('angry');
    expect(reduce(layout, core, { type: 'toParent' })).toBe(core);
  });

  test('toParent while opened opens the parent', () => {
    expect(run(opened('angry/annoyed/irritable'), { type: 'toParent' })).toEqual(opened('angry/annoyed'));
  });

  test('toParent on an opened core closes', () => {
    expect(run(opened('angry'), { type: 'toParent' })).toEqual(selected('angry'));
  });

  test('stepOut while opened opens the parent; on an opened core it closes', () => {
    expect(run(opened('angry/annoyed/irritable'), { type: 'stepOut' })).toEqual(opened('angry/annoyed'));
    expect(run(opened('angry'), { type: 'stepOut' })).toEqual(selected('angry'));
  });

  test('stepOut while only selected is a no-op', () => {
    const s = selected('angry/annoyed');
    expect(reduce(layout, s, { type: 'stepOut' })).toBe(s);
    expect(reduce(layout, initialState, { type: 'stepOut' })).toBe(initialState);
  });

  test('centerChild(angry/annoyed) is irritable', () => {
    expect(centerChild(layout, idx('angry/annoyed'))).toBe(idx('angry/annoyed/irritable'));
    expect(centerChild(layout, idx('angry/annoyed/irritable'))).toBeNull();
  });
});

describe('a wheel that opens (good feelings spec §1)', () => {
  test('outward from a sensation with two feelings is the second, wherever it opened from, on every frame', () => {
    const bodyWheel = loadData().wheels.find((w) => w.id === 'body')!;
    const pairs = buildLayout(bodyWheel).segments.filter((s) => s.ring === 1 && s.children.length === 2);
    expect(pairs.length).toBeGreaterThan(3);
    for (const { index, path, children } of pairs) {
      for (const tapped of [index, ...children]) {
        const body = buildLayout(bodyWheel);
        const unfold = createUnfold(body);
        expect(centerChild(body, index), path).toBe(children[1]);
        unfold.open(tapped, true);
        while (unfold.moving) {
          unfold.step(16, tapped);
          expect(centerChild(body, index), path).toBe(children[1]);
        }
      }
    }
  });
});

describe('outward while another sensation closes (review, 2026-12-13)', () => {
  test('from any sensation with two feelings, on every frame after any other one was open, it is the second', () => {
    const bodyWheel = loadData().wheels.find((w) => w.id === 'body')!;
    const resting = buildLayout(bodyWheel);
    const sensations = resting.segments.filter((s) => s.ring === 1);
    for (const a of sensations) {
      for (const b of sensations.filter((s) => s !== a && s.children.length === 2)) {
        const body = buildLayout(bodyWheel);
        const unfold = createUnfold(body);
        unfold.open(a.index, true);
        unfold.finish(null);
        unfold.open(b.index, true);
        for (let k = 0; k < 12; k++) {
          if (centerChild(body, b.index) !== b.children[1]) throw new Error(`${a.path}, then ${b.path}, frame ${k}`);
          unfold.step(32, b.index);
        }
      }
    }
  }, 20_000);
});

describe('activate', () => {
  test('activate with nothing selected selects the start word', () => {
    expect(run(initialState, { type: 'activate' }).selected).toBe(layout.start);
  });

  test('activate while selected opens', () => {
    expect(run(selected('sad'), { type: 'activate' })).toEqual(opened('sad'));
  });

  test('activate while opened is a no-op (same object)', () => {
    const s = opened('sad');
    expect(reduce(layout, s, { type: 'activate' })).toBe(s);
  });
});

describe('settled', () => {
  test('settled while opened opens the word in the opened ring', () => {
    expect(run(opened('angry/annoyed'), { type: 'settled', segment: idx('angry/furious') })).toEqual(opened('angry/furious'));
  });

  test('settled while opened ignores a word from another ring', () => {
    const s = opened('angry/annoyed');
    expect(reduce(layout, s, { type: 'settled', segment: idx('sad') })).toBe(s);
  });

  test('settled on the wheel is a no-op', () => {
    const s = selected('angry');
    expect(reduce(layout, s, { type: 'settled', segment: idx('sad') })).toBe(s);
    expect(reduce(layout, initialState, { type: 'settled', segment: idx('sad') })).toBe(initialState);
  });
});

describe('reachable states', () => {
  test('a word is only ever in a ring view while opened; otherwise the view is the whole wheel', () => {
    let seed = 7;
    const rand = (n: number): number => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed % n;
    };
    const n = layout.segments.length;
    const actions = (): Action => {
      const all: Action[] = [
        { type: 'select', segment: rand(n) }, { type: 'open', segment: rand(n) }, { type: 'close' }, { type: 'clear' },
        { type: 'step', delta: 1 }, { type: 'step', delta: -1 }, { type: 'toChild' }, { type: 'toParent' },
        { type: 'stepOut' }, { type: 'activate' }, { type: 'escape' }, { type: 'settled', segment: rand(n) },
      ];
      return all[rand(all.length)]!;
    };
    // Start states: the base URL, and every deep link.
    const starts: State[] = [initialState, ...layout.segments.map((g) => opened(g.path))];
    for (const start of starts) {
      let st = start;
      for (let k = 0; k < 60; k++) {
        const a = actions();
        st = reduce(layout, st, a);
        if (st.opened) {
          expect(st.view, a.type).toEqual(ring(layout.segments[st.selected!]!.ring));
        } else {
          expect(st.view, a.type).toEqual(wheel);
        }
      }
    }
  });
});

describe('restore', () => {
  test('restore replaces the state', () => {
    const target = opened('happy');
    expect(run(initialState, { type: 'restore', state: target })).toBe(target);
  });

  test('restore of an equal state keeps identity', () => {
    const s = opened('angry');
    expect(reduce(layout, s, { type: 'restore', state: { ...s, view: { ...s.view } } })).toBe(s);
  });
});

describe('store', () => {
  test('subscribe receives the action as third argument', () => {
    const store = createStore(layout);
    const fn = vi.fn();
    store.subscribe(fn);
    const a: Action = { type: 'select', segment: idx('sad') };
    store.dispatch(a);
    expect(fn).toHaveBeenCalledWith(store.get(), initialState, a);
  });

  test('no-op dispatches do not notify', () => {
    const store = createStore(layout, selected('angry'));
    const fn = vi.fn();
    store.subscribe(fn);
    store.dispatch({ type: 'close' });
    expect(fn).not.toHaveBeenCalled();
  });
});

describe('key moves from nothing (the word the first key selects)', () => {
  const sad = idx('sad');
  const moves: [string, Action][] = [
    ['step +1', { type: 'step', delta: 1, from: sad }],
    ['step -1', { type: 'step', delta: -1, from: sad }],
    ['toChild', { type: 'toChild', from: sad }],
    ['toParent', { type: 'toParent', from: sad }],
    ['activate', { type: 'activate', from: sad }],
  ];
  test('with nothing selected, each key move selects its from word and opens nothing', () => {
    for (const [, a] of moves) {
      expect(run(initialState, a)).toEqual({ selected: sad, opened: false, view: wheel });
    }
  });

  test('from is ignored once something is selected', () => {
    const s = run(selected('angry'), { type: 'step', delta: 1, from: sad });
    expect(s.selected).toBe(ringNeighborOf('angry'));
    expect(s.selected).not.toBe(sad);
  });

  test('toChild and toParent with nothing selected and no from select the start word', () => {
    const first = layout.start;
    expect(run(initialState, { type: 'toChild' }).selected).toBe(first);
    expect(run(initialState, { type: 'toParent' }).selected).toBe(first);
  });

  test('withFrom adds from to the four key actions and leaves the others unchanged', () => {
    expect(withFrom({ type: 'step', delta: -1 }, 3)).toEqual({ type: 'step', delta: -1, from: 3 });
    expect(withFrom({ type: 'toChild' }, 3)).toEqual({ type: 'toChild', from: 3 });
    expect(withFrom({ type: 'toParent' }, 3)).toEqual({ type: 'toParent', from: 3 });
    expect(withFrom({ type: 'activate' }, 3)).toEqual({ type: 'activate', from: 3 });
    expect(withFrom({ type: 'escape' }, 3)).toEqual({ type: 'escape' });
    expect(withFrom({ type: 'select', segment: 1 }, 3)).toEqual({ type: 'select', segment: 1 });
  });
});
