import { beforeEach, describe, expect, test, vi } from 'vitest';
import { loadData } from '../../src/data/load';
import { buildLayout } from '../../src/model/layout';
import { TAU, hitTest, normAngle, rotationToCenter, segmentAt, type Camera, type Viewport } from '../../src/model/geometry';
import { createCameraController, restRotation, ringFocusCamera, sharedSizes, type CameraController } from '../../src/camera';
import { createStore, initialState, type Action, type State, type Store } from '../../src/state/store';
import { createController, type Controller } from '../../src/controller';
import { createUnfold, SLACK, type Unfold } from '../../src/model/unfold';

const layout = buildLayout(loadData().wheel);
const SHARED = sharedSizes(loadData().wheels);
const idx = (p: string): number => layout.byPath.get(p)!;
const desk: Viewport = { width: 1200, height: 900, radius: 442 };
const opts = { remPx: 16, portrait: false, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth };

let now = 0;
let queue: Map<number, FrameRequestCallback>;
let nextId = 1;
let store: Store;
let camera: CameraController;
let ctl: Controller;

const step = (ms: number): void => {
  const end = now + ms;
  while (now < end) {
    now = Math.min(end, now + 1000 / 60);
    const cbs = [...queue.values()];
    queue.clear();
    for (const cb of cbs) cb(now);
  }
};

function screenOf(i: number, cam: Camera = camera.current): { x: number; y: number } {
  const s = layout.segments[i]!;
  const ring = layout.rings[s.ring]!;
  const d = ((ring.inner + ring.outer) / 2) * desk.radius * cam.scale;
  return { x: cam.cx + d * Math.cos(s.mid + cam.rotation), y: cam.cy + d * Math.sin(s.mid + cam.rotation) };
}

const offCenter = (i: number): number => {
  const off = normAngle(layout.segments[i]!.mid + camera.current.rotation);
  return Math.min(off, TAU - off);
};

function setup(initial = initialState): void {
  now = 0; queue = new Map(); nextId = 1;
  store = createStore(layout, initial);
  camera = createCameraController({
    now: () => now,
    raf: (cb) => { const id = nextId++; queue.set(id, cb); return id; },
    caf: (id) => { queue.delete(id); },
    reducedMotion: () => false,
  });
  ctl = createController(layout, store, camera, desk, opts);
  step(50);
}

beforeEach(() => setup());

const phoneVp: Viewport = { width: 390, height: 844, radius: 187 };
const phoneOpts = { remPx: 16, portrait: true, rest: 'half' as const, openedY: null, sideCoreWidth: SHARED.coreWidth };
const halfScale = (0.95 * phoneVp.width) / phoneVp.radius;

/** A phone (spec v1.2 §3.2): the whole-wheel view is the half-wheel. */
function setupPhone(initial = initialState): void {
  now = 0; queue = new Map(); nextId = 1;
  store = createStore(layout, initial);
  camera = createCameraController({
    now: () => now,
    raf: (cb) => { const id = nextId++; queue.set(id, cb); return id; },
    caf: (id) => { queue.delete(id); },
    reducedMotion: () => false,
  });
  ctl = createController(layout, store, camera, phoneVp, phoneOpts);
  step(50);
}

function phoneScreenOf(i: number): { x: number; y: number } {
  const s = layout.segments[i]!;
  const ring = layout.rings[s.ring]!;
  const c = camera.current;
  const d = ((ring.inner + ring.outer) / 2) * phoneVp.radius * c.scale;
  return { x: c.cx + d * Math.cos(s.mid + c.rotation), y: c.cy + d * Math.sin(s.mid + c.rotation) };
}

const expectHalf = (rotation?: number): void => {
  expect(camera.current.cx).toBeCloseTo(0, 9);
  expect(camera.current.cy).toBeCloseTo(phoneVp.height / 2, 9);
  expect(camera.current.scale).toBeCloseTo(halfScale, 9);
  if (rotation !== undefined) expect(sameAngle(camera.current.rotation, rotation)).toBeLessThan(1e-6);
};

const opened = (p: string): State => ({ selected: idx(p), opened: true, view: { mode: 'ring', ring: layout.segments[idx(p)]!.ring } });

/** A screen point over no word (outside the wheel or in the hole). */
function missPoint(): { x: number; y: number } {
  for (let y = 5; y < desk.height; y += 20) {
    for (let x = 5; x < desk.width; x += 20) {
      if (hitTest(layout, camera.current, desk, x, y) === null) return { x, y };
    }
  }
  throw new Error('no miss point');
}

/** A word of `ring` fully on screen, other than `not`. */
function visibleIn(ring: number, not: number): number {
  return layout.rings[ring]!.segments.find((i) => {
    if (i === not) return false;
    const p = screenOf(i);
    return p.x > 40 && p.x < desk.width - 40 && p.y > 40 && p.y < desk.height - 40 && hitTest(layout, camera.current, desk, p.x, p.y) === i;
  })!;
}

const sameAngle = (a: number, b: number): number => {
  const d = normAngle(a - b);
  return Math.min(d, TAU - d);
};


describe('taps', () => {
  test('tap selects without moving the camera on the whole wheel', () => {
    const p = screenOf(idx('angry/annoyed/irritable'));
    const before = { ...camera.current };
    ctl.handle([{ type: 'tap', ...p }]);
    step(500);
    expect(store.get()).toMatchObject({ selected: idx('angry/annoyed/irritable'), opened: false, view: { mode: 'wheel' } });
    expect(camera.current).toEqual(before);
  });

  test('tap on the selected word opens it: ring view, centered at angle 0', () => {
    const irritable = idx('angry/annoyed/irritable');
    ctl.handle([{ type: 'tap', ...screenOf(irritable) }]);
    step(500);
    ctl.handle([{ type: 'tap', ...screenOf(irritable) }]);
    step(1000);
    expect(store.get()).toEqual(opened('angry/annoyed/irritable'));
    expect(offCenter(irritable)).toBeLessThan(1e-9);
  });

  test('tapping another word while opened opens it and centers it', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    const other = visibleIn(2, idx('angry/annoyed/irritable'));
    ctl.handle([{ type: 'tap', ...screenOf(other) }]);
    step(1000);
    expect(store.get().selected).toBe(other);
    expect(store.get().opened).toBe(true);
    expect(offCenter(other)).toBeLessThan(1e-9);
  });

  test('closing keeps the current rotation', () => {
    const irritable = idx('angry/annoyed/irritable');
    ctl.handle([{ type: 'tap', ...screenOf(irritable) }]);
    ctl.handle([{ type: 'tap', ...screenOf(irritable) }]);
    step(2000);
    expect(store.get().opened).toBe(true);
    const rot = camera.current.rotation;
    ctl.handle([{ type: 'tap', ...missPoint() }]);
    step(2000);
    expect(store.get()).toMatchObject({ selected: irritable, opened: false, view: { mode: 'wheel' } });
    expect(camera.current.scale).toBe(1);
    expect(sameAngle(camera.current.rotation, rot)).toBeLessThan(1e-6);
  });

  test('close after spinning while opened keeps the spun rotation', () => {
    const irritable = idx('angry/annoyed/irritable');
    store.dispatch({ type: 'open', segment: irritable });
    step(2000);
    ctl.handle([{ type: 'dragStart', x: 500, y: 450, axis: 'y' }, { type: 'dragEnd', vx: 0, vy: 2500 }]);
    step(2000);
    expect(store.get().selected).not.toBe(irritable);
    const rot = camera.current.rotation;
    store.dispatch({ type: 'close' });
    step(2000);
    expect(camera.current.scale).toBe(1);
    expect(sameAngle(camera.current.rotation, rot)).toBeLessThan(1e-6);
  });

  test('tapping the opened word closes it and keeps it selected', () => {
    const irritable = idx('angry/annoyed/irritable');
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    const rot = camera.current.rotation;
    ctl.handle([{ type: 'tap', ...screenOf(irritable) }]);
    step(2000);
    expect(store.get()).toEqual({ selected: irritable, opened: false, view: { mode: 'wheel' } });
    expect(sameAngle(camera.current.rotation, rot)).toBeLessThan(1e-6);
  });

  test('tapping the opened word while the wheel moves only stops it', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.handle([{ type: 'dragStart', x: 500, y: 450, axis: 'y' }, { type: 'dragEnd', vx: 0, vy: 2500 }]);
    step(30);
    expect(camera.moving).toBe(true);
    ctl.handle([{ type: 'tap', ...screenOf(store.get().selected!) }]);
    step(2000);
    expect(store.get().opened).toBe(true);
  });

  test('double-tap on the opened word closes it, once: the second tap does nothing more', () => {
    const irritable = idx('angry/annoyed/irritable');
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    const seen: Action[] = [];
    store.subscribe((_s, _p, a) => seen.push(a));
    const p = screenOf(irritable);
    ctl.handle([{ type: 'tap', ...p }, { type: 'doubleTap', ...p }]);
    step(2000);
    expect(store.get()).toEqual({ selected: irritable, opened: false, view: { mode: 'wheel' } });
    expect(seen.map((a) => a.type)).toEqual(['close']);
  });

  test("a tap on the selected word while the wheel zooms out from closing opens it (only a spin is 'stop here')", () => {
    const irritable = idx('angry/annoyed/irritable');
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    store.dispatch({ type: 'close' });
    step(50);
    expect(camera.moving).toBe(true);
    ctl.handle([{ type: 'tap', ...screenOf(irritable) }]);
    step(2000);
    expect(store.get()).toEqual(opened('angry/annoyed/irritable'));
  });

  test('a tap on another word while the wheel zooms out from closing selects it, and the wheel still comes to rest', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    store.dispatch({ type: 'close' });
    step(50);
    expect(camera.moving).toBe(true);
    const other = idx('angry/annoyed/provoked');
    ctl.handle([{ type: 'tap', ...screenOf(other) }]);
    step(3000);
    expect(store.get()).toMatchObject({ selected: other, opened: false });
    expect(camera.current.scale).toBe(1);
  });

  test('a tap on the opened word while the wheel zooms in from opening closes it', () => {
    const irritable = idx('angry/annoyed/irritable');
    setup({ ...initialState, selected: irritable });
    step(500);
    store.dispatch({ type: 'open', segment: irritable });
    step(50);
    expect(camera.moving).toBe(true);
    ctl.handle([{ type: 'tap', ...screenOf(irritable) }]);
    step(2000);
    expect(store.get()).toEqual({ selected: irritable, opened: false, view: { mode: 'wheel' } });
  });

  test('a tap on the selected word while the keys turn the wheel opens it', () => {
    setup({ ...initialState, selected: idx('angry') });
    step(500);
    store.dispatch({ type: 'step', delta: 1 });
    step(50);
    expect(camera.moving).toBe(true);
    const sel = store.get().selected!;
    ctl.handle([{ type: 'tap', ...screenOf(sel) }]);
    step(2000);
    expect(store.get()).toMatchObject({ selected: sel, opened: true });
  });

  test('tap outside while selected clears', () => {
    ctl.handle([{ type: 'tap', ...screenOf(idx('sad')) }]);
    ctl.handle([{ type: 'tap', x: 2, y: 2 }]);
    expect(store.get().selected).toBeNull();
  });

  test('double-tap on an unselected word opens it', () => {
    const irritable = idx('angry/annoyed/irritable');
    store.dispatch({ type: 'select', segment: idx('sad') });
    const p = screenOf(irritable);
    ctl.handle([{ type: 'tap', ...p }]);
    ctl.handle([{ type: 'doubleTap', ...p }]);
    step(1000);
    expect(store.get()).toEqual(opened('angry/annoyed/irritable'));
    expect(offCenter(irritable)).toBeLessThan(1e-9);
  });

  test('double-tap on the selected word opens it even though the first tap starts the zoom', () => {
    const sad = idx('sad');
    store.dispatch({ type: 'select', segment: sad });
    const p = screenOf(sad);
    ctl.handle([{ type: 'tap', ...p }]);
    step(150);
    ctl.handle([{ type: 'doubleTap', ...p }]);
    step(1000);
    expect(store.get()).toEqual(opened('sad'));
  });

  test('double-tap on another word while opened opens that word', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    const other = visibleIn(2, idx('angry/annoyed/irritable'));
    const p = screenOf(other);
    ctl.handle([{ type: 'tap', ...p }]);
    step(200);
    ctl.handle([{ type: 'doubleTap', ...p }]);
    step(1000);
    expect(store.get()).toEqual(opened(layout.segments[other]!.path));
  });

  test('double-tap outside while opened closes and opens nothing, even as the wheel zooms out under the finger', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    const p = missPoint();
    ctl.handle([{ type: 'tap', ...p }]);
    step(200);
    ctl.handle([{ type: 'doubleTap', ...p }]);
    step(1000);
    expect(store.get()).toMatchObject({ selected: idx('angry/annoyed/irritable'), opened: false, view: { mode: 'wheel' } });
  });

  test('tapping the hole to stop a spin keeps the opened word', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.handle([{ type: 'dragStart', x: 500, y: 450, axis: 'y' }, { type: 'dragEnd', vx: 0, vy: 2500 }]);
    step(60);
    expect(camera.moving).toBe(true);
    ctl.handle([{ type: 'tap', ...missPoint() }]);
    expect(store.get().opened).toBe(true);
    step(1000);
    expect(store.get().opened).toBe(true);
    expect(offCenter(store.get().selected!)).toBeLessThan(1e-9);
  });

  test('tapping outside to stop a whole-wheel spin keeps the selection', () => {
    store.dispatch({ type: 'select', segment: idx('sad') });
    const top = { x: desk.width / 2, y: desk.height / 2 - 300 };
    ctl.handle([{ type: 'dragStart', ...top, axis: 'x' }, { type: 'dragEnd', vx: 800, vy: 0 }]);
    step(30);
    expect(camera.moving).toBe(true);
    ctl.handle([{ type: 'tap', x: 2, y: 2 }]);
    expect(store.get().selected).toBe(idx('sad'));
  });

  test('double-tap outside while opened closes', () => {
    setup(opened('angry'));
    step(1000);
    const p = missPoint();
    ctl.handle([{ type: 'tap', ...p }]);
    ctl.handle([{ type: 'doubleTap', ...p }]);
    step(1000);
    expect(store.get()).toMatchObject({ selected: idx('angry'), opened: false, view: { mode: 'wheel' } });
  });

  test('tap during a fling selects (or opens) the word under the finger, never clears', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.handle([{ type: 'dragStart', x: 500, y: 450, axis: 'y' }, { type: 'dragEnd', vx: 0, vy: 2500 }]);
    step(80);
    expect(camera.moving).toBe(true);
    const live = { ...camera.current };
    const onRight = layout.rings[2]!.segments.filter((i) => screenOf(i, live).x > live.cx);
    const dist = (i: number) => Math.abs(screenOf(i, live).y - desk.height / 2);
    const target = onRight.reduce((a, b) => (dist(b) < dist(a) ? b : a));
    ctl.handle([{ type: 'tap', ...screenOf(target, live) }]);
    expect(store.get().selected).toBe(target);
    expect(store.get().opened).toBe(true);
    step(1000);
    expect(store.get().selected).toBe(target);
    expect(offCenter(target)).toBeLessThan(1e-9);
  });

  test('tapping the selected word while the wheel spins keeps it selected and does not open it', () => {
    const sad = idx('sad');
    store.dispatch({ type: 'select', segment: sad });
    const top = { x: desk.width / 2, y: desk.height / 2 - 300 };
    ctl.handle([{ type: 'dragStart', ...top, axis: 'x' }, { type: 'dragEnd', vx: 800, vy: 0 }]);
    step(30);
    expect(camera.moving).toBe(true);
    ctl.handle([{ type: 'tap', ...screenOf(sad, { ...camera.current }) }]);
    expect(store.get()).toMatchObject({ selected: sad, opened: false });
  });
});

describe('keys turn the whole wheel', () => {
  const keyMoves: [string, State, Action][] = [
    ['step', { ...initialState, selected: idx('angry') }, { type: 'step', delta: 1 }],
    ['toChild', { ...initialState, selected: idx('angry') }, { type: 'toChild' }],
    ['toParent', { ...initialState, selected: idx('angry/annoyed') }, { type: 'toParent' }],
    ['activate', initialState, { type: 'activate' }],
  ];
  for (const [name, from, action] of keyMoves) {
    test(`${name} on the whole wheel turns the new selection to 3 o'clock`, () => {
      setup(from);
      step(500);
      store.dispatch(action);
      step(2000);
      const s = store.get();
      expect(s).toMatchObject({ opened: false, view: { mode: 'wheel' } });
      expect(s.selected).not.toBeNull();
      expect(offCenter(s.selected!)).toBeLessThan(1e-6);
      expect(camera.current.scale).toBe(1);
    });
  }

  test("a key during a fling still ends with the selection at 3 o'clock", () => {
    setup({ ...initialState, selected: idx('angry') });
    step(500);
    ctl.handle([
      { type: 'dragStart', x: 600, y: 200, axis: 'x' },
      { type: 'drag', x: 700, y: 250, dx: 100, dy: 50 },
      { type: 'dragEnd', vx: 2000, vy: 0 },
    ]);
    step(50);
    expect(camera.moving).toBe(true);
    store.dispatch({ type: 'step', delta: 1 });
    step(4000);
    expect(offCenter(store.get().selected!)).toBeLessThan(1e-6);
  });

  test('resizing after the keys turned the wheel keeps the rotation', () => {
    setup({ ...initialState, selected: idx('angry') });
    step(500);
    store.dispatch({ type: 'step', delta: 1 });
    step(2000);
    ctl.setViewport({ width: 1000, height: 800, radius: 380 }, opts);
    step(500);
    expect(offCenter(store.get().selected!)).toBeLessThan(1e-6);
  });
});

describe('spinning', () => {
  test('drag + dragEnd while opened settles exactly on a segment mid and opens it', () => {
    setup(opened('angry/annoyed'));
    step(1000);
    ctl.handle([
      { type: 'dragStart', x: 500, y: 400, axis: 'y' },
      { type: 'drag', x: 500, y: 430, dx: 0, dy: 30 },
      { type: 'drag', x: 500, y: 470, dx: 0, dy: 40 },
      { type: 'dragEnd', vx: 0, vy: 900 },
    ]);
    step(1500);
    const s = store.get();
    expect(s.opened).toBe(true);
    expect(s.selected).not.toBe(idx('angry/annoyed'));
    expect(layout.segments[s.selected!]!.ring).toBe(1);
    expect(offCenter(s.selected!)).toBeLessThan(1e-9);
  });

  /** A point halfway between the wheel's center and the opened word, nudged up so it isn't on the center line. */
  const insideGrab = (i: number): { x: number; y: number } => {
    const p = screenOf(i);
    const { cx, cy } = camera.current;
    return { x: cx + (p.x - cx) / 2, y: cy + (p.y - cy) / 2 - 40 };
  };
  const angleAt = (p: { x: number; y: number }): number => Math.atan2(p.y - camera.current.cy, p.x - camera.current.cx);

  test('with a word opened, the spot you grab stays under your finger, wherever you grab (even labels and drag spec §2)', () => {
    setup(opened('angry/annoyed'));
    step(1000);
    const from = insideGrab(idx('angry/annoyed'));
    const to = { x: from.x, y: from.y + 30 };
    const before = camera.current.rotation;
    const turn = angleAt(to) - angleAt(from);
    ctl.handle([{ type: 'dragStart', ...from, axis: 'y' }, { type: 'drag', ...to, dx: 0, dy: 30 }]);
    expect(camera.current.rotation - before).toBeCloseTo(turn, 9);
  });

  test('with a word opened, the same fling turns further when grabbed nearer the center (even labels and drag spec §2)', () => {
    const flung = (grabAt: (i: number) => { x: number; y: number }): number => {
      setup(opened('angry/annoyed'));
      step(1000);
      const from = grabAt(idx('angry/annoyed'));
      const to = { x: from.x, y: from.y + 20 };
      const before = camera.current.rotation;
      ctl.handle([{ type: 'dragStart', ...from, axis: 'y' }, { type: 'drag', ...to, dx: 0, dy: 20 }, { type: 'dragEnd', vx: 0, vy: 900 }]);
      return Math.abs(camera.target.rotation - before);
    };
    const onRing = (i: number) => { const p = screenOf(i); return { x: p.x, y: p.y - 40 }; };
    expect(flung(insideGrab)).toBeGreaterThan(flung(onRing) + 1e-3);
  });

  test('spinning the whole wheel only rotates; the selection does not change', () => {
    store.dispatch({ type: 'select', segment: idx('sad') });
    const top = { x: desk.width / 2, y: desk.height / 2 - 300 };
    const before = camera.current.rotation;
    ctl.handle([{ type: 'dragStart', ...top, axis: 'x' }, { type: 'drag', x: top.x + 80, y: top.y, dx: 80, dy: 0 }, { type: 'dragEnd', vx: 900, vy: 0 }]);
    step(1500);
    expect(store.get()).toMatchObject({ selected: idx('sad'), opened: false, view: { mode: 'wheel' } });
    expect(sameAngle(camera.current.rotation, before)).toBeGreaterThan(0.1);
  });

  test('scroll while opened rotates and snaps after scrollEnd', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.handle([{ type: 'scroll', dy: 40 }, { type: 'scroll', dy: 40 }, { type: 'scrollEnd' }]);
    step(1000);
    expect(store.get().opened).toBe(true);
    expect(offCenter(store.get().selected!)).toBeLessThan(1e-9);
  });

  test('swipe right while opened opens the parent; swipe left opens the center child', () => {
    setup(opened('angry/annoyed'));
    step(1000);
    ctl.handle([{ type: 'swipe', dir: 'left', vx: -900, vy: 0 }]);
    step(1000);
    expect(store.get()).toEqual(opened('angry/annoyed/irritable'));
    expect(offCenter(idx('angry/annoyed/irritable'))).toBeLessThan(1e-9);
    ctl.handle([{ type: 'swipe', dir: 'right', vx: 900, vy: 0 }]);
    step(1000);
    expect(store.get()).toEqual(opened('angry/annoyed'));
    expect(offCenter(idx('angry/annoyed'))).toBeLessThan(1e-9);
  });

  test('swipe left on an opened leaf leaves it opened and centered', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.handle([{ type: 'swipe', dir: 'left', vx: -900, vy: 0 }]);
    step(1000);
    expect(store.get()).toEqual(opened('angry/annoyed/irritable'));
    expect(offCenter(idx('angry/annoyed/irritable'))).toBeLessThan(1e-9);
  });

  test('ArrowDown (step) while opened opens and centers the next word', () => {
    setup(opened('angry'));
    step(1000);
    store.dispatch({ type: 'step', delta: 1 });
    step(1000);
    expect(store.get()).toEqual(opened('love'));
    expect(offCenter(idx('love'))).toBeLessThan(1e-9);
  });
});

describe('pinch and zoom', () => {
  test("ctrl-wheel zoom over Sad on the whole wheel opens Sad, not the word at 3 o'clock", () => {
    vi.useFakeTimers();
    try {
      const sad = idx('sad');
      expect(segmentAt(layout, 0, normAngle(-camera.current.rotation))).not.toBe(sad);
      const p = screenOf(sad);
      for (let k = 0; k < 5; k++) ctl.handle([{ type: 'zoomWheel', factor: 1.2, cx: p.x, cy: p.y }]);
      vi.advanceTimersByTime(150);
      step(1000);
      expect(store.get()).toEqual(opened('sad'));
      expect(offCenter(sad)).toBeLessThan(1e-9);
    } finally {
      vi.useRealTimers();
    }
  });

  test('pinch in on the whole wheel opens the word under the midpoint', () => {
    const p = screenOf(idx('happy'));
    ctl.handle([{ type: 'pinch', scale: 1.5, cx: p.x, cy: p.y }, { type: 'pinchEnd' }]);
    step(1000);
    expect(store.get()).toEqual(opened('happy'));
  });

  test('pinch in over the hole with nothing selected changes nothing and springs back', () => {
    const before = { ...camera.current };
    const seen: Action[] = [];
    store.subscribe((_s, _p, a) => seen.push(a));
    ctl.handle([{ type: 'pinch', scale: 2, cx: desk.width / 2, cy: desk.height / 2 }, { type: 'pinchEnd' }]);
    step(1000);
    expect(store.get().selected).toBeNull();
    expect(store.get().opened).toBe(false);
    expect(seen).toEqual([]);
    expect(camera.current.scale).toBeCloseTo(before.scale, 6);
    expect(camera.current.cx).toBeCloseTo(before.cx, 3);
  });

  test('small pinch out on an opened outer word opens its parent', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.handle([{ type: 'pinch', scale: 0.7, cx: 500, cy: 450 }, { type: 'pinchEnd' }]);
    step(1000);
    expect(store.get()).toEqual(opened('angry/annoyed'));
    expect(offCenter(idx('angry/annoyed'))).toBeLessThan(1e-9);
  });

  test('big pinch out closes', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.handle([{ type: 'pinch', scale: 0.4, cx: 500, cy: 450 }, { type: 'pinchEnd' }]);
    step(1000);
    expect(store.get()).toMatchObject({ selected: idx('angry/annoyed/irritable'), opened: false, view: { mode: 'wheel' } });
    expect(camera.current.scale).toBe(1);
  });

  test('pinch in on the opened word leaves it opened and centered', () => {
    setup(opened('angry/annoyed'));
    step(2000);
    const p = screenOf(idx('angry/annoyed'));
    ctl.handle([{ type: 'pinch', scale: 1.4, cx: p.x, cy: p.y }, { type: 'pinchEnd' }]);
    step(2000);
    expect(store.get()).toEqual(opened('angry/annoyed'));
    expect(offCenter(idx('angry/annoyed'))).toBeLessThan(1e-9);
  });

  test('pinch out on the whole wheel with a selection changes nothing and springs back', () => {
    store.dispatch({ type: 'select', segment: idx('happy') });
    step(1000);
    const before = store.get();
    ctl.handle([{ type: 'pinch', scale: 0.5, cx: 500, cy: 450 }, { type: 'pinchEnd' }]);
    step(2000);
    expect(store.get()).toBe(before);
    expect(camera.current.scale).toBe(1);
  });
});

describe('intro and restore', () => {
  test('restore during a fling wins: the late settled is ignored', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.handle([{ type: 'dragStart', x: 500, y: 450, axis: 'y' }, { type: 'dragEnd', vx: 0, vy: 2500 }]);
    step(80);
    expect(camera.moving).toBe(true);
    const target = opened('sad/hurt/rejected');
    store.dispatch({ type: 'restore', state: target });
    step(2000);
    expect(store.get()).toEqual(target);
    expect(offCenter(idx('sad/hurt/rejected'))).toBeLessThan(1e-9);
  });

  test('restore during the phone intro wins', () => {
    setupPhone();
    ctl.playIntro();
    step(80);
    const target = opened('angry/annoyed');
    store.dispatch({ type: 'restore', state: target });
    step(2000);
    expect(store.get()).toEqual(target);
    expect(offCenter(idx('angry/annoyed'))).toBeLessThan(1e-9);
  });

  test('close via the store returns the camera to the whole wheel', () => {
    setup(opened('angry/annoyed'));
    step(1000);
    store.dispatch({ type: 'close' });
    step(1000);
    expect(camera.current.scale).toBe(1);
    expect(camera.current.cx).toBe(600);
  });
});

describe('side view (sideways phone, spec v2.1 §6.2)', () => {
  const sideVp: Viewport = { width: 511, height: 393, radius: 393 / 2 - 8 };
  const sideOpts = { remPx: 16, portrait: false, rest: 'side' as const, openedY: null, sideCoreWidth: SHARED.coreWidth };
  const sideCam = (rotation: number) => ringFocusCamera(layout, 0, sideVp, rotation, sideOpts);

  function setupSide(initial = initialState): void {
    now = 0; queue = new Map(); nextId = 1;
    store = createStore(layout, initial);
    camera = createCameraController({
      now: () => now,
      raf: (cb) => { const id = nextId++; queue.set(id, cb); return id; },
      caf: (id) => { queue.delete(id); },
      reducedMotion: () => false,
    });
    ctl = createController(layout, store, camera, sideVp, sideOpts);
    step(50);
  }
  const sideScreenOf = (i: number): { x: number; y: number } => {
    const s = layout.segments[i]!;
    const ring = layout.rings[s.ring]!;
    const c = camera.current;
    const d = ((ring.inner + ring.outer) / 2) * sideVp.radius * c.scale;
    return { x: c.cx + d * Math.cos(s.mid + c.rotation), y: c.cy + d * Math.sin(s.mid + c.rotation) };
  };
  const expectSide = (rotation?: number): void => {
    const want = sideCam(camera.current.rotation);
    expect(camera.current.scale).toBeCloseTo(want.scale, 9);
    expect(camera.current.cx).toBeCloseTo(want.cx, 9);
    expect(camera.current.cy).toBeCloseTo(want.cy, 9);
    if (rotation !== undefined) expect(sameAngle(camera.current.rotation, rotation)).toBeLessThan(1e-6);
  };

  test('the feelings wheel rests and opens a core word at the shared side zoom, so opening never zooms out', () => {
    const body = buildLayout(loadData().wheels.find((w) => w.id === 'body')!);
    const shared = ringFocusCamera(body, 0, sideVp, 0, sideOpts).scale;
    setupSide();
    expect(camera.current.scale).toBeCloseTo(shared, 9);
    setupSide(opened('happy'));
    step(2000);
    expect(camera.current.scale).toBeCloseTo(shared, 9);
  });

  test("starts on the side view with Happy at 3 o'clock", () => {
    setupSide();
    expectSide();
    expect(camera.current.scale).toBeGreaterThan(1.5);
    expect(offCenter(idx('happy'))).toBeLessThan(1e-9);
  });

  test('playIntro only spins', () => {
    setupSide();
    const rest = camera.current.rotation;
    ctl.playIntro();
    expect(camera.moving).toBe(true);
    step(2000);
    expectSide(rest);
    expect(store.get()).toBe(initialState);
  });

  test('a tap selects without moving the camera', () => {
    setupSide();
    const before = { ...camera.current };
    // Angry sits beside Happy, so it's on screen at the shared side zoom (known-issues spec §3).
    ctl.handle([{ type: 'tap', ...sideScreenOf(idx('angry')) }]);
    step(1000);
    expect(store.get()).toMatchObject({ selected: idx('angry'), opened: false, view: { mode: 'wheel' } });
    expect(camera.current).toEqual(before);
  });

  test('closing an opened word lands on the side view', () => {
    setupSide(opened('scared/anxious'));
    step(2000);
    const rot = camera.current.rotation;
    store.dispatch({ type: 'close' });
    step(2000);
    expectSide(rot);
  });

  test('turning the phone: half-wheel ↔ side view, and an opened word keeps its ring view', () => {
    setupPhone();
    ctl.setViewport(sideVp, sideOpts);
    step(1000);
    expectSide();
    ctl.setViewport(phoneVp, phoneOpts);
    step(1000);
    expectHalf();
    setupPhone(opened('angry/furious'));
    step(2000);
    ctl.setViewport(sideVp, sideOpts);
    step(2000);
    const want = ringFocusCamera(layout, 1, sideVp, camera.current.rotation, sideOpts);
    expect(camera.current.scale).toBeCloseTo(want.scale, 9);
    expect(camera.current.cx).toBeCloseTo(want.cx, 9);
  });
});

describe('half-wheel (phone)', () => {
  const medianCore = (): number => {
    const w = layout.rings[0]!.segments.map((k) => layout.segments[k]!.end - layout.segments[k]!.start).sort((x, y) => x - y);
    return w[Math.floor(w.length / 2)]!;
  };

  test("phone starts on the half-wheel with Happy at 3 o'clock", () => {
    setupPhone();
    expectHalf();
    expect(offCenter(idx('happy'))).toBeLessThan(1e-9);
    expect(camera.moving).toBe(false);
  });

  test('playIntro only spins: scale and center stay those of the half-wheel, nothing is dispatched', () => {
    setupPhone();
    const rest = camera.current.rotation;
    const seen: Action[] = [];
    store.subscribe((_s, _p, a) => seen.push(a));
    ctl.playIntro();
    expectHalf(rest - 1.5 * medianCore());
    expect(camera.moving).toBe(true);
    for (let k = 0; k < 90; k++) {
      step(1000 / 60);
      expect(camera.current.scale).toBeCloseTo(halfScale, 9);
      expect(camera.current.cx).toBeCloseTo(0, 9);
      expect(camera.current.cy).toBeCloseTo(phoneVp.height / 2, 9);
    }
    step(2000);
    expect(camera.moving).toBe(false);
    expectHalf(rest);
    expect(seen).toEqual([]);
    expect(store.get()).toBe(initialState);
  });

  test('playIntro does nothing on the full wheel or in a ring view', () => {
    ctl.playIntro();
    expect(camera.moving).toBe(false);
    setupPhone(opened('sad'));
    step(2000);
    const before = { ...camera.current };
    ctl.playIntro();
    expect(camera.moving).toBe(false);
    expect(camera.current).toEqual(before);
  });

  test('tap selects on the half-wheel without moving the camera', () => {
    setupPhone();
    const before = { ...camera.current };
    ctl.handle([{ type: 'tap', ...phoneScreenOf(idx('happy')) }]);
    step(1000);
    expect(store.get()).toMatchObject({ selected: idx('happy'), opened: false, view: { mode: 'wheel' } });
    expect(camera.current).toEqual(before);
  });

  test('closing an opened word lands on the half-wheel at the current rotation', () => {
    setupPhone();
    const surprised = idx('angry'); // beside Happy, on the visible half
    ctl.handle([{ type: 'tap', ...phoneScreenOf(surprised) }]);
    ctl.handle([{ type: 'tap', ...phoneScreenOf(surprised) }]);
    step(2000);
    expect(store.get().opened).toBe(true);
    const rot = camera.current.rotation;
    store.dispatch({ type: 'close' });
    step(2000);
    expectHalf(rot);
    expect(store.get()).toMatchObject({ selected: surprised, opened: false, view: { mode: 'wheel' } });
  });

  test('setViewport portrait→landscape on the half-wheel with a selection keeps the selection, not opened, full wheel at the same rotation', () => {
    setupPhone();
    ctl.handle([{ type: 'tap', ...phoneScreenOf(idx('angry')) }]);
    step(1000);
    const rot = camera.current.rotation;
    const before = store.get();
    const land: Viewport = { width: 844, height: 390, radius: 187 };
    ctl.setViewport(land, { remPx: 16, portrait: false, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
    step(2000);
    expect(store.get()).toBe(before);
    expect(before).toMatchObject({ selected: idx('angry'), opened: false, view: { mode: 'wheel' } });
    expect(camera.current.scale).toBe(1);
    expect(camera.current.cx).toBe(422);
    expect(camera.current.cy).toBe(195);
    expect(sameAngle(camera.current.rotation, rot)).toBeLessThan(1e-6);
    // And back again.
    ctl.setViewport(phoneVp, phoneOpts);
    step(1000);
    expectHalf(rot);
  });
});

describe('phone: the opened word above the card', () => {
  test('a fling while opened keeps cy still until the spin settles', () => {
    setupPhone(opened('scared/anxious'));
    step(2000);
    const cy = camera.current.cy;
    const p = phoneScreenOf(idx('scared/anxious'));
    ctl.handle([{ type: 'dragStart', x: p.x, y: p.y, axis: 'y' }, { type: 'dragEnd', vx: 0, vy: 2500 }]);
    expect(camera.target.cy).toBe(cy);
    for (let t = 0; t < 400 && camera.moving; t++) {
      step(16);
      expect(camera.current.cy).toBeCloseTo(cy, 9);
    }
    expect(store.get().selected).not.toBe(idx('scared/anxious'));
  });

  test('while the wheel turns to another opened word, the axis stays still; the word re-centers once it stops', () => {
    setupPhone(opened('scared/anxious'));
    step(2000);
    const cy = camera.current.cy;
    const ring = layout.rings[1]!.segments;
    const next = ring[(ring.indexOf(idx('scared/anxious')) + 1) % ring.length]!;
    store.dispatch({ type: 'open', segment: next });
    // The new word's card is a different height (main.ts re-measures it as soon as it renders).
    ctl.setOpenedY(cy + 80);
    expect(camera.moving).toBe(true);
    // Until the rotation lands, the axis holds; then the camera moves to the new y.
    for (let t = 0; t < 400 && camera.current.rotation !== camera.target.rotation; t++) {
      expect(camera.current.cy).toBeCloseTo(cy, 9);
      step(16);
    }
    step(2000);
    expect(camera.current.cy).toBeCloseTo(cy + 80, 6);
  });

  test('opening a core word from the half-wheel moves cy while the card opens, even when it only turns (Lucas, 2026-11-18)', () => {
    setupPhone();
    // Bad isn't at 3 o'clock, so opening it turns the wheel; on the half-wheel the core view keeps the rest zoom.
    store.dispatch({ type: 'open', segment: idx('bad') });
    expect(camera.target.scale).toBeCloseTo(halfScale, 9);
    expect(camera.target.rotation).not.toBeCloseTo(camera.current.rotation, 3);
    // main.ts measures the card as soon as it renders.
    ctl.setOpenedY(200);
    step(100);
    expect(camera.current.rotation).not.toBeCloseTo(camera.target.rotation, 3);
    expect(camera.current.cy).toBeLessThan(phoneVp.height / 2 - 50);
    step(2000);
    expect(camera.current.cy).toBeCloseTo(200, 6);
  });

  test('setOpenedY springs cy without moving rotation or scale', () => {
    setupPhone(opened('scared'));
    step(2000);
    const { rotation, scale, cx } = camera.current;
    ctl.setOpenedY(300);
    expect(camera.moving).toBe(true);
    step(2000);
    expect(camera.current.cy).toBeCloseTo(300, 6);
    expect(sameAngle(camera.current.rotation, rotation)).toBeLessThan(1e-9);
    expect(camera.current.scale).toBeCloseTo(scale, 9);
    expect(camera.current.cx).toBeCloseTo(cx, 6);
  });

  test('setOpenedY during a settle joins it', () => {
    setupPhone(opened('scared/anxious'));
    step(2000);
    store.dispatch({ type: 'step', delta: 1 });
    const next = store.get().selected!;
    step(50);
    expect(camera.moving).toBe(true);
    ctl.setOpenedY(300);
    step(2000);
    expect(offCenter(next)).toBeLessThan(1e-9);
    expect(camera.current.cy).toBeCloseTo(300, 6);
  });

  test('setOpenedY on the whole wheel only records it', () => {
    setupPhone();
    const before = { ...camera.current };
    ctl.setOpenedY(300);
    expect(camera.moving).toBe(false);
    expect(camera.current).toEqual(before);
    store.dispatch({ type: 'open', segment: idx('scared') });
    step(2000);
    expect(camera.current.cy).toBeCloseTo(300, 6);
  });
});

describe('viewport', () => {
  test('setViewport while opened keeps the same word centered at angle 0', () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.setViewport({ width: 700, height: 1000, radius: 342 }, { remPx: 16, portrait: true, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
    step(1000);
    expect(offCenter(idx('angry/annoyed/irritable'))).toBeLessThan(1e-9);
    expect(camera.current.cx + 0.81 * 342 * camera.current.scale).toBeCloseTo(350, 6);
  });

  test('setViewport with only drawWidth changed still takes the new viewport (spec v2.2 §3.1)', () => {
    // A tiny aim width where the 24 px floor beats the caps, so the opened view runs past the aim width. (Since the
    // sideways zoom spec, roomier sideways stages keep the whole wheel inside it.)
    const narrow: Viewport = { width: 220, height: 480, radius: 102 };
    setup(opened('angry/annoyed'));
    ctl.setViewport(narrow, opts);
    step(1500);
    const c = camera.current;
    // Near the outer ring's outer edge at 3 o'clock.
    const p = { x: c.cx + 0.95 * narrow.radius * c.scale, y: c.cy };
    expect(p.x).toBeGreaterThan(narrow.width);
    ctl.setViewport({ ...narrow, drawWidth: 1024 }, opts);
    step(400);
    ctl.handle([{ type: 'tap', ...p }]);
    step(50);
    const s = store.get();
    expect(s.opened).toBe(true);
    expect(layout.segments[s.selected!]!.ring).toBe(2);
  });

  test('setViewport with an unchanged viewport does not interrupt motion', () => {
    setup(opened('angry'));
    step(1000);
    camera.animateTo({ rotation: camera.current.rotation + 1 });
    step(50);
    ctl.setViewport({ ...desk }, { ...opts });
    expect(camera.moving).toBe(true);
  });

  test("resize mid-fling keeps the fling's destination centered", () => {
    setup(opened('angry/annoyed/irritable'));
    step(1000);
    ctl.handle([{ type: 'dragStart', x: 500, y: 450, axis: 'y' }, { type: 'dragEnd', vx: 0, vy: 2500 }]);
    step(50);
    expect(camera.moving).toBe(true);
    const dest = segmentAt(layout, 2, normAngle(-camera.target.rotation));
    expect(dest).not.toBe(idx('angry/annoyed/irritable'));
    ctl.setViewport({ width: 900, height: 900, radius: 442 }, opts);
    step(1000);
    expect(store.get()).toEqual(opened(layout.segments[dest]!.path));
    expect(offCenter(dest)).toBeLessThan(1e-9);
  });

  test("resize mid-close keeps the closing camera's target rotation", () => {
    const irritable = idx('angry/annoyed/irritable');
    store.dispatch({ type: 'open', segment: irritable });
    step(2000);
    const rot = camera.current.rotation;
    store.dispatch({ type: 'close' });
    step(30);
    expect(camera.moving).toBe(true);
    ctl.setViewport({ width: 900, height: 900, radius: 442 }, opts);
    step(2000);
    expect(sameAngle(camera.current.rotation, rot)).toBeLessThan(1e-6);
    expect(camera.current.scale).toBe(1);
  });
});

describe('keys from nothing', () => {
  test("the whole wheel rests with the start word at 3 o'clock", () => {
    expect(sameAngle(camera.current.rotation, restRotation(layout))).toBeLessThan(1e-12);
  });

  test("coreAtThree is the core word at 3 o'clock where the wheel is headed", () => {
    expect(ctl.coreAtThree()).toBe(layout.start);
    const r = restRotation(layout) + 2;
    camera.animateTo({ rotation: r });
    step(50);
    expect(camera.moving).toBe(true);
    expect(ctl.coreAtThree()).toBe(segmentAt(layout, 0, normAngle(-r)));
  });

  test('a key selection from nothing turns the wheel to center it', () => {
    const x = idx('sad');
    const before = camera.target.rotation;
    store.dispatch({ type: 'step', delta: 1, from: x });
    expect(store.get().selected).toBe(x);
    expect(camera.target.rotation).toBeCloseTo(rotationToCenter(layout.segments[x]!, before), 9);
  });
});

describe('spin preview (spin preview spec)', () => {
  const irritable = 'angry/annoyed/irritable';
  const atThree = (ring: number): number => segmentAt(layout, ring, normAngle(-camera.current.rotation));

  test('null at rest, opened or not', () => {
    expect(ctl.preview()).toBeNull();
    setup(opened(irritable));
    step(1000);
    expect(ctl.preview()).toBeNull();
  });

  test('a scroll in a ring view previews the word at 3 o\'clock', () => {
    setup(opened(irritable));
    step(1000);
    const ring = layout.segments[idx(irritable)]!.ring;
    const before = store.get();
    ctl.handle([{ type: 'scroll', dy: 40 }]);
    expect(ctl.preview()).toBe(atThree(ring));
    const first = ctl.preview();
    for (let n = 0; n < 40 && ctl.preview() === first; n++) ctl.handle([{ type: 'scroll', dy: 40 }]);
    expect(ctl.preview()).not.toBe(first);
    expect(ctl.preview()).toBe(atThree(ring));
    expect(store.get()).toBe(before);
  });

  test('it ends when the spin settles, and that word opens', () => {
    setup(opened(irritable));
    step(1000);
    for (let n = 0; n < 6; n++) ctl.handle([{ type: 'scroll', dy: 40 }]);
    const last = ctl.preview();
    expect(last).not.toBeNull();
    ctl.handle([{ type: 'scrollEnd' }]);
    step(1500);
    expect(ctl.preview()).toBeNull();
    expect(store.get().selected).toBe(last);
  });

  test('the word opens once the wheel is within a pixel of stopping, before the spring is at rest', () => {
    setup(opened(irritable));
    step(1000);
    for (let n = 0; n < 6; n++) ctl.handle([{ type: 'scroll', dy: 40 }]);
    const last = ctl.preview();
    ctl.handle([{ type: 'scrollEnd' }]);
    const outerPx = () => layout.rings[layout.segments[idx(irritable)]!.ring]!.outer * desk.radius * camera.current.scale;
    let openedAtPx = Infinity;
    for (let n = 0; n < 120 && store.get().selected !== last; n++) {
      step(1000 / 60);
      openedAtPx = Math.abs(camera.current.rotation - camera.target.rotation) * outerPx();
    }
    expect(store.get().selected).toBe(last);
    expect(store.get().opened).toBe(true);
    expect(openedAtPx).toBeLessThanOrEqual(1);
    // Not yet at rest: it eases the last pixel in afterward, and opens nothing more.
    expect(camera.moving).toBe(true);
    const at = store.get();
    step(1500);
    expect(camera.moving).toBe(false);
    expect(store.get()).toBe(at);
    expect(ctl.preview()).toBeNull();
  });

  test('a drag that settles on the same word ends the preview without a state change', () => {
    setup(opened(irritable));
    step(1000);
    const before = store.get();
    const p = screenOf(idx(irritable));
    ctl.handle([
      { type: 'dragStart', x: p.x, y: p.y, axis: 'y' },
      { type: 'drag', x: p.x, y: p.y + 3, dx: 0, dy: 3 },
    ]);
    expect(ctl.preview()).toBe(idx(irritable));
    ctl.handle([{ type: 'dragEnd', vx: 0, vy: 0 }]);
    step(1000);
    expect(ctl.preview()).toBeNull();
    expect(store.get()).toBe(before);
  });

  test('a tap ends the preview at once', () => {
    setup(opened(irritable));
    step(1000);
    for (let n = 0; n < 6; n++) ctl.handle([{ type: 'scroll', dy: 40 }]);
    ctl.handle([{ type: 'scrollEnd' }]);
    step(30);
    expect(camera.moving).toBe(true);
    expect(ctl.preview()).not.toBeNull();
    const miss = missPoint();
    ctl.handle([{ type: 'tap', ...miss }]);
    expect(ctl.preview()).toBeNull();
    step(1500);
    expect(store.get().selected).toBe(idx(irritable));
    expect(store.get().opened).toBe(true);
    expect(offCenter(idx(irritable))).toBeLessThan(1e-9);
  });

  test('swipes, pinches and keys never preview', () => {
    setup(opened(irritable));
    step(1000);
    const p = screenOf(idx(irritable));
    ctl.handle([
      { type: 'dragStart', x: p.x, y: p.y, axis: 'x' },
      { type: 'drag', x: p.x + 20, y: p.y, dx: 20, dy: 0 },
    ]);
    expect(ctl.preview()).toBeNull();
    ctl.handle([{ type: 'swipe', dir: 'left', vx: -500, vy: 0 }]);
    expect(ctl.preview()).toBeNull();
    step(1000);
    ctl.handle([{ type: 'pinch', cx: p.x, cy: p.y, scale: 1.1 }]);
    expect(ctl.preview()).toBeNull();
    ctl.handle([{ type: 'pinchEnd' }]);
    step(1000);
    store.dispatch({ type: 'step', delta: 1 });
    expect(ctl.preview()).toBeNull();
  });

  describe('clears an active preview', () => {
    const startPreview = (): { x: number; y: number } => {
      setup(opened(irritable));
      step(1000);
      const p = screenOf(idx(irritable));
      ctl.handle([{ type: 'scroll', dy: 40 }]);
      expect(ctl.preview()).not.toBeNull();
      return p;
    };

    test('a pinch', () => {
      const p = startPreview();
      ctl.handle([{ type: 'pinch', cx: p.x, cy: p.y, scale: 1.1 }]);
      expect(ctl.preview()).toBeNull();
    });

    test('a ring-view swipe', () => {
      startPreview();
      ctl.handle([{ type: 'swipe', dir: 'left', vx: -500, vy: 0 }]);
      expect(ctl.preview()).toBeNull();
    });

    test('a double tap', () => {
      startPreview();
      ctl.handle([{ type: 'doubleTap', ...missPoint() }]);
      expect(ctl.preview()).toBeNull();
    });

    test('a store action other than settled', () => {
      startPreview();
      store.dispatch({ type: 'step', delta: 1 });
      expect(ctl.preview()).toBeNull();
    });
  });

  test('with reduced motion, the preview ends and the word at 3 o\'clock opens', () => {
    now = 0; queue = new Map(); nextId = 1;
    store = createStore(layout, opened(irritable));
    camera = createCameraController({
      now: () => now,
      raf: (cb) => { const id = nextId++; queue.set(id, cb); return id; },
      caf: (id) => { queue.delete(id); },
      reducedMotion: () => true,
    });
    ctl = createController(layout, store, camera, desk, opts);
    step(50);
    const ring = layout.segments[idx(irritable)]!.ring;
    for (let n = 0; n < 6; n++) ctl.handle([{ type: 'scroll', dy: 40 }]);
    expect(ctl.preview()).not.toBeNull();
    ctl.handle([{ type: 'scrollEnd' }]);
    step(100);
    expect(ctl.preview()).toBeNull();
    expect(store.get().opened).toBe(true);
    expect(store.get().selected).toBe(segmentAt(layout, ring, normAngle(-camera.current.rotation)));
  });

  test('the whole wheel never previews', () => {
    ctl.handle([{ type: 'scroll', dy: 40 }]);
    expect(ctl.preview()).toBeNull();
  });

  test('a resize mid-spin ends the preview', () => {
    setup(opened(irritable));
    step(1000);
    for (let n = 0; n < 6; n++) ctl.handle([{ type: 'scroll', dy: 40 }]);
    ctl.handle([{ type: 'scrollEnd' }]);
    step(30);
    expect(ctl.preview()).not.toBeNull();
    ctl.setViewport(phoneVp, phoneOpts);
    expect(ctl.preview()).toBeNull();
  });
});

describe('the body wheel opens (good feelings spec §1)', () => {
  const bodyWheel = loadData().wheels.find((w) => w.id === 'body')!;
  let body = buildLayout(bodyWheel);
  let unfold: Unfold;
  const at = (p: string): number => body.byPath.get(p)!;

  /** The app's loop (main.ts): the camera's frame, then the opening's, whose turn goes to the camera. */
  const frames = (n: number): void => {
    for (let k = 0; k < n; k++) {
      step(1000 / 60);
      unfold.show(ctl.preview());
      ctl.shift(unfold.step(1000 / 60, ctl.held()));
    }
  };
  function setupBody(initial = initialState): void {
    now = 0; queue = new Map(); nextId = 1;
    body = buildLayout(bodyWheel);
    unfold = createUnfold(body);
    unfold.open(initial.selected, initial.opened);
    unfold.finish(null);
    store = createStore(body, initial);
    camera = createCameraController({
      now: () => now,
      raf: (cb) => { const id = nextId++; queue.set(id, cb); return id; },
      caf: (id) => { queue.delete(id); },
      reducedMotion: () => false,
    });
    ctl = createController(body, store, camera, desk, opts);
    store.subscribe((s) => unfold.open(s.selected, s.opened));
    frames(3);
  }
  const angle = (i: number): number => body.segments[i]!.mid + camera.current.rotation;
  const off = (i: number): number => sameAngle(angle(i), 0);
  const pointOf = (i: number): { x: number; y: number } => {
    const s = body.segments[i]!;
    const d = ((s.inner + s.outer) / 2) * desk.radius * camera.current.scale;
    return { x: camera.current.cx + d * Math.cos(angle(i)), y: camera.current.cy + d * Math.sin(angle(i)) };
  };
  const tap = (i: number): void => ctl.handle([{ type: 'tap', ...pointOf(i) }]);
  /** The feelings whose words show at all. */
  const expanded = (): number[] => body.rings[2]!.segments.filter((i) => body.segments[i]!.wordAlpha > 0);
  const openedAt = (p: string): State => ({ selected: at(p), opened: true, view: { mode: 'ring', ring: body.segments[at(p)]!.ring } });

  test('picking sensations never turns the wheel: a place far from them all stays put', () => {
    setupBody();
    const far = at('head/lightheaded');
    const before = angle(far);
    for (const p of ['stomach/butterflies', 'stomach/queasy', 'whole-body/chills', 'whole-body/frozen', 'stomach/sinking-feeling']) {
      tap(at(p));
      expect(store.get().selected, p).toBe(at(p));
      for (let k = 0; k < 60; k++) {
        frames(1);
        expect(sameAngle(angle(far), before), p).toBeLessThan(1e-9);
      }
      expect(expanded(), p).toEqual([]);
    }
  });

  test('picking feelings expands their sensation, and never turns the wheel', () => {
    setupBody();
    const far = at('head/lightheaded');
    const before = angle(far);
    for (const p of ['stomach/butterflies/excited', 'stomach/queasy/anxious', 'whole-body/chills/awe', 'whole-body/frozen/shocked']) {
      tap(at(p));
      expect(store.get().selected, p).toBe(at(p));
      for (let k = 0; k < 60; k++) {
        frames(1);
        expect(sameAngle(angle(far), before), p).toBeLessThan(1e-9);
      }
      expect(expanded(), p).toEqual(body.segments[body.segments[at(p)]!.parent]!.children);
    }
  });

  test('closing a sensation folds its feelings, and the wheel stays put', () => {
    setupBody(openedAt('whole-body/chills'));
    expect(expanded()).toEqual(body.segments[at('whole-body/chills')]!.children);
    store.dispatch({ type: 'close' });
    frames(120);
    expect(store.get()).toMatchObject({ selected: at('whole-body/chills'), opened: false });
    expect(expanded()).toEqual([]);
    expect(off(at('whole-body/chills'))).toBeLessThan(SLACK);
  });

  test("opening a feeling lands it at 3 o'clock: from nothing, from a picked word, and from an opened one", () => {
    const i = at('whole-body/frozen/shocked');
    setupBody();
    expect(ctl.held()).toBeNull();
    store.dispatch({ type: 'open', segment: i });
    expect(ctl.held()).toBe(i);
    frames(120);
    expect(off(i)).toBeLessThan(1e-4);
    setupBody();
    tap(at('stomach/queasy/anxious'));
    frames(4);
    store.dispatch({ type: 'open', segment: i });
    frames(120);
    expect(off(i)).toBeLessThan(1e-4);
    setupBody(openedAt('chest/racing-heart/scared'));
    store.dispatch({ type: 'open', segment: i });
    frames(120);
    expect(off(i)).toBeLessThan(1e-4);
  });

  test("in a spin, a tap on the grown feeling at 3 o'clock opens it, not the sensation under it", () => {
    setupBody(openedAt('whole-body/chills/awe'));
    const p = pointOf(at('whole-body/chills/awe'));
    ctl.handle([{ type: 'dragStart', ...p, axis: 'y' }, { type: 'drag', x: p.x, y: p.y - 260, dx: 0, dy: -260 }, { type: 'dragEnd', vx: 0, vy: -200 }]);
    frames(2);
    const early = ctl.preview()!;
    const at3 = { x: camera.current.cx + 0.8 * desk.radius * camera.current.scale, y: camera.current.cy };
    expect(hitTest(body, camera.current, desk, at3.x, at3.y), 'not there yet').toBe(body.segments[early]!.parent);
    // The spin slows, until a feeling stays at 3 o'clock long enough to grow.
    let shown = early;
    for (let k = 0; k < 120 && body.segments[shown]!.inner > 0.79; k++) {
      frames(1);
      shown = ctl.preview() ?? shown;
    }
    expect(body.segments[shown]!.inner, 'grown').toBeLessThan(0.79);
    expect(body.segments[shown]!.widened, 'closed').toBe(0);
    expect(camera.moving).toBe(true);
    ctl.handle([{ type: 'tap', x: camera.current.cx + 0.8 * desk.radius * camera.current.scale, y: camera.current.cy }]);
    expect(store.get()).toMatchObject({ selected: shown, opened: true });
    // It keeps its depth while its sensation opens, so tapping it again there closes it.
    frames(2);
    expect(body.segments[body.segments[shown]!.parent]!.outer).toBeGreaterThan(0.81);
    ctl.handle([{ type: 'tap', x: camera.current.cx + 0.8 * desk.radius * camera.current.scale, y: camera.current.cy }]);
    expect(store.get()).toMatchObject({ selected: shown, opened: false });
  });

  test('a tap where a feeling opened from the rim has yet to grow opens its sensation, as drawn', () => {
    setupBody();
    const i = at('whole-body/frozen/shocked');
    store.dispatch({ type: 'open', segment: i });
    frames(5);
    const s = body.segments[i]!;
    expect(s.inner).toBeGreaterThan(0.8);
    const { cx, cy, rotation, scale } = camera.current;
    const r = 0.78 * desk.radius * scale;
    ctl.handle([{ type: 'tap', x: cx + r * Math.cos(s.mid + rotation), y: cy + r * Math.sin(s.mid + rotation) }]);
    expect(store.get()).toMatchObject({ selected: s.parent, opened: true });
  });

  test('Review Focus: dragging while a sensation is still opening lands the next word centered', () => {
    setupBody(openedAt('whole-body/chills'));
    store.dispatch({ type: 'open', segment: at('whole-body/drained') });
    frames(3);
    const p = pointOf(store.get().selected!);
    ctl.handle([{ type: 'dragStart', ...p, axis: 'y' }, { type: 'drag', x: p.x, y: p.y - 320, dx: 0, dy: -320 }, { type: 'dragEnd', vx: 0, vy: 0 }]);
    frames(180);
    expect(store.get().selected).not.toBe(at('whole-body/drained'));
    expect(off(store.get().selected!)).toBeLessThan(1e-4);
  });

  test('dragging while a sensation is still opening, and landing on the same word, leaves it centered (review)', () => {
    // The store changes nothing then, so it can't be what re-centers the word.
    const bad: string[] = [];
    for (const [from, to] of [['whole-body/chills', 'whole-body/drained'], ['urges/cry', 'head/headache'], ['chest/racing-heart', 'stomach/queasy'], ['whole-body/drained', 'whole-body/heaviness']] as const) {
      for (const n of [1, 3, 5]) {
        for (let dy = -300; dy <= 300; dy += 20) {
          setupBody(openedAt(from));
          store.dispatch({ type: 'open', segment: at(to) });
          frames(n);
          const p = pointOf(at(to));
          ctl.handle([{ type: 'dragStart', ...p, axis: 'y' }, { type: 'drag', x: p.x, y: p.y + dy, dx: 0, dy }, { type: 'dragEnd', vx: 0, vy: 0 }]);
          frames(120);
          const i = store.get().selected!;
          if (off(i) > 1e-4) bad.push(`${from} > ${to}, ${n} frames, ${dy} px, on ${body.segments[i]!.path}: ${off(i).toFixed(3)}`);
        }
      }
    }
    expect(bad).toEqual([]);
  }, 20_000);

  test('land ends a move at once where it was headed (leaving for About mid-zoom)', () => {
    setupBody();
    const i = at('whole-body/frozen');
    store.dispatch({ type: 'open', segment: i });
    frames(3);
    const { scale } = camera.target;
    expect(camera.current.scale).not.toBeCloseTo(scale, 2);
    ctl.shift(unfold.finish(ctl.held()));
    ctl.land();
    expect(camera.moving).toBe(false);
    expect(camera.current.scale).toBeCloseTo(scale, 9);
    expect(off(i)).toBeLessThan(1e-9);
  });

  test('Review Focus: a tap catches a spinning wheel while a sensation is still opening', () => {
    setupBody();
    // Beside the wheel's zero angle, so its opening does turn the camera.
    tap(at('head/headache/frustrated'));
    frames(2);
    expect(unfold.moving).toBe(true);
    const top = { x: desk.width / 2, y: desk.height / 2 - 300 };
    ctl.handle([{ type: 'dragStart', ...top, axis: 'x' }, { type: 'dragEnd', vx: 800, vy: 0 }]);
    frames(2);
    expect(camera.moving).toBe(true);
    const before = store.get();
    tap(at('head/headache/frustrated'));
    expect(store.get()).toBe(before);
    expect(camera.moving).toBe(false);
  });
});
