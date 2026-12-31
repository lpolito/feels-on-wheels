import { beforeEach, describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import { TAU, angleDiff } from '../../src/model/geometry';
import { buildLayout, type Layout, type Segment } from '../../src/model/layout';
import { FADE, SLACK, createUnfold, narrowest, openFor, type Unfold } from '../../src/model/unfold';

const { wheels } = loadData();
const bodyWheel = wheels.find((w) => w.id === 'body')!;
const rest = buildLayout(bodyWheel);
const DEG = Math.PI / 180;
const sensations = rest.rings[1]!.segments;
const feelings = rest.rings[2]!.segments;

let body: Layout;
let unfold: Unfold;
/** The camera's rotation: the sum of every turn `unfold` asked for. */
let rotation: number;
const setup = (): void => {
  body = buildLayout(bodyWheel);
  unfold = createUnfold(body);
  rotation = 0;
};
beforeEach(setup);

const idx = (path: string): number => rest.byPath.get(path)!;
const width = (s: Segment): number => s.end - s.start;
const onScreen = (i: number): number => body.segments[i]!.mid + rotation;
const apart = (a: number, b: number): number => Math.abs(angleDiff(a, b));
const step = (held: number | null = null): void => { rotation += unfold.step(16, held); };
const finish = (held: number | null = null): void => { rotation += unfold.finish(held); };
/** Opens `i` and finishes; returns how far that cell's middle moved on screen. */
const pick = (i: number): number => {
  const before = onScreen(i);
  unfold.open(i, true);
  finish();
  return apart(onScreen(i), before);
};

describe('openFor', () => {
  test('an opened sensation expands, and so does that of a picked or opened feeling; nothing else does', () => {
    const chills = idx('whole-body/chills');
    const awe = idx('whole-body/chills/awe');
    expect(openFor(rest, chills, false), 'picked').toBeNull();
    expect(openFor(rest, chills, true)).toBe(chills);
    expect(openFor(rest, awe, false)).toBe(chills);
    expect(openFor(rest, awe, true)).toBe(chills);
    expect(openFor(rest, idx('whole-body'), true)).toBeNull();
    expect(openFor(rest, null, false)).toBeNull();
  });

  test('nothing opens on the other wheels', () => {
    const core = buildLayout(wheels[0]!);
    for (const s of core.segments) expect(openFor(core, s.index, true), s.path).toBeNull();
    expect(narrowest(core)).toBe(1);
  });
});

describe('opening a sensation', () => {
  test('its feelings are twice as wide and show their words, and every ring still closes', () => {
    const chills = idx('whole-body/chills');
    pick(chills);
    for (const i of feelings) {
      const s = body.segments[i]!;
      const open = s.parent === chills;
      expect(s.wordAlpha, s.path).toBe(open ? 1 : 0);
      if (open) expect(width(s), s.path).toBeCloseTo(s.openWidth, 9);
      else expect(width(s), s.path).toBeLessThanOrEqual(width(rest.segments[i]!) + 1e-9);
    }
    expect(width(body.segments[chills]!)).toBeCloseTo(body.segments[chills]!.openWidth, 9);
    for (const s of body.segments) {
      if (s.children.length === 0) continue;
      expect(body.segments[s.children[0]!]!.start, s.path).toBeCloseTo(s.start, 9);
      expect(body.segments[s.children.at(-1)!]!.end, s.path).toBeCloseTo(s.end, 9);
    }
    for (const ring of body.rings) {
      let at = 0;
      ring.segments.forEach((i, k) => {
        const s = body.segments[i]!;
        expect(s.start, s.path).toBeCloseTo(at, 9);
        expect(s.end, s.path).toBeGreaterThan(s.start);
        expect(s.mid, s.path).toBeCloseTo((s.start + s.end) / 2, 12);
        expect(ring.starts[k], s.path).toBe(s.start);
        at = s.end;
      });
      expect(body.segments[ring.segments[0]!]!.start).toBe(0);
      expect(at).toBe(TAU);
    }
  });

  test('a sensation shortens as its feelings grow to meet it', () => {
    const chills = body.segments[idx('whole-body/chills')]!;
    const meet = (): void => {
      for (const i of sensations) {
        const s = body.segments[i]!;
        for (const c of s.children) expect(body.segments[c]!.inner, body.segments[c]!.path).toBe(s.outer);
        if (s !== chills) expect(s.outer, s.path).toBe(0.92);
      }
    };
    unfold.open(chills.index, true);
    let last = chills.outer;
    expect(last).toBe(0.92);
    while (unfold.moving) {
      step();
      meet();
      expect(chills.outer).toBeLessThanOrEqual(last);
      last = chills.outer;
    }
    expect(last).toBeCloseTo(0.76, 12);
    unfold.open(null, false);
    finish();
    meet();
    expect(chills.outer).toBe(0.92);
  });

  test('nothing past the fade moves', () => {
    const chills = rest.segments[idx('whole-body/chills')]!;
    const before = body.segments.map((s) => onScreen(s.index));
    pick(chills.index);
    const far = (x: number): boolean => Math.min(apart(x, chills.start), apart(x, chills.end)) > FADE;
    const still = rest.segments.filter((s) => far(s.start) && far(s.end));
    expect(still.length).toBeGreaterThan(40);
    for (const s of still) expect(apart(onScreen(s.index), before[s.index]!), s.path).toBeLessThan(1e-9);
  });

  test('from rest, the tapped cell stays put on every frame', () => {
    for (const path of ['chest/racing-heart', 'chest/racing-heart/angry', 'chest/racing-heart/excited']) {
      const i = idx(path);
      const before = onScreen(i);
      unfold.open(i, true);
      expect(unfold.moving).toBe(true);
      while (unfold.moving) {
        step();
        expect(apart(onScreen(i), before), path).toBeLessThan(1e-9);
      }
      unfold.open(null, false);
      finish();
    }
  });

  test('picking never adds up to a turn', () => {
    let seed = 7;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 300; n++) {
      unfold.open(Math.floor(random() * rest.segments.length), random() < 0.5);
      if (random() < 0.3) for (let k = 0; k < 3; k++) step();
      else finish();
    }
    unfold.open(null, false);
    finish();
    expect(Math.abs(rotation)).toBeLessThan(1e-9);
    for (const s of rest.segments) {
      expect(body.segments[s.index]!.start, s.path).toBeCloseTo(s.start, 9);
      expect(body.segments[s.index]!.end, s.path).toBeCloseTo(s.end, 9);
    }
  });

  test('in order round the wheel, both ways: a tapped word slides 7° at most, and no cell is squeezed under narrowest()', () => {
    const floor = narrowest(body);
    expect(floor).toBeGreaterThan(0.75);
    expect(floor).toBeLessThan(1);
    for (const walk of [[...sensations, ...sensations], [...sensations, ...sensations].reverse()]) {
      for (const i of walk) {
        expect(pick(i), rest.segments[i]!.path).toBeLessThan(7 * DEG);
        for (const j of feelings) {
          if (rest.segments[j]!.parent === i) continue;
          expect(width(body.segments[j]!) / width(rest.segments[j]!), rest.segments[j]!.path).toBeGreaterThanOrEqual(floor - 1e-9);
        }
      }
    }
  });

  test('another feeling in the open sensation moves nothing', () => {
    pick(idx('whole-body/chills/scared'));
    const before = body.segments.map((s) => [s.start, s.end]);
    unfold.open(idx('whole-body/chills/inspired'), true);
    expect(unfold.moving).toBe(false);
    finish();
    expect(body.segments.map((s) => [s.start, s.end])).toEqual(before);
  });

  test('picking the sensation of a picked feeling folds its feelings', () => {
    const chills = idx('whole-body/chills');
    unfold.open(idx('whole-body/chills/awe'), false);
    finish();
    expect(width(body.segments[chills]!)).toBeCloseTo(body.segments[chills]!.openWidth, 9);
    unfold.open(chills, false);
    finish();
    for (const s of body.segments) {
      expect(s.wordAlpha, s.path).toBe(s.ring === 2 ? 0 : 1);
      expect(s.start, s.path).toBeCloseTo(rest.segments[s.index]!.start, 9);
      expect(s.end, s.path).toBeCloseTo(rest.segments[s.index]!.end, 9);
    }
  });

  test('Review Focus: reopening a sensation that is still closing carries on from where it is', () => {
    pick(idx('whole-body/chills'));
    unfold.open(idx('whole-body/drained'), true);
    for (let k = 0; k < 5; k++) step();
    const before = body.segments.map((s) => onScreen(s.index));
    unfold.open(idx('whole-body/chills/awe'), true);
    step();
    for (const s of body.segments) expect(apart(onScreen(s.index), before[s.index]!), s.path).toBeLessThan(2 * DEG);
    finish();
    const chills = body.segments[idx('whole-body/chills')]!;
    expect(width(chills)).toBeCloseTo(chills.openWidth, 9);
    expect(unfold.moving).toBe(false);
  });

  test('held: the word stays put while its sensation opens and the last one closes', () => {
    pick(idx('whole-body/chills'));
    const i = idx('whole-body/frozen/shocked');
    const before = onScreen(i);
    unfold.open(i, true);
    while (unfold.moving) {
      step(i);
      expect(apart(onScreen(i), before)).toBeLessThan(1e-9);
    }
  });

  test('the feelings wheel never moves', () => {
    const core = buildLayout(wheels[0]!);
    const before = structuredClone(core.segments);
    const u = createUnfold(core);
    u.open(20, true);
    expect(u.moving).toBe(false);
    expect(u.step(16, null)).toBe(0);
    expect(u.finish(20)).toBe(0);
    expect(core.segments).toEqual(before);
  });
});

describe('the feeling a spin shows (rim spec, "Spinning", and its changes)', () => {
  const [awe, down, next] = [idx('whole-body/chills/awe'), idx('whole-body/drained/down'), idx('whole-body/drained/unmotivated')];
  const drained = rest.segments[down]!.parent;
  /** How deep a cell is drawn: 0 on the rim, 1 at its ring's full depth. */
  const depth = (i: number): number => (0.92 - body.segments[i]!.inner) / 0.16;
  /** How far a sensation has shrunk to make room, 0 to 1. */
  const shrunk = (i: number): number => (0.92 - body.segments[i]!.outer) / 0.16;
  /** The feelings at full depth. */
  const deep = (): number[] => feelings.filter((i) => depth(i) > 1 - 1e-9);
  const steps = (n: number): void => { for (let k = 0; k < n && unfold.moving; k++) step(); };

  test('it is at full depth at once, with its word, and nothing else moves: not even its sensation', () => {
    unfold.show(down);
    expect(unfold.moving).toBe(false);
    expect(depth(down)).toBeCloseTo(1, 12);
    expect(body.segments[down]).toMatchObject({ wordAlpha: 1, widened: 0 });
    for (const s of body.segments) {
      const { start, end, inner, outer, wordAlpha } = rest.segments[s.index]!;
      expect(s, s.path).toMatchObject(s.index === down ? { start, end, outer } : { start, end, inner, outer, wordAlpha });
    }
  });

  test('the next one takes over at once, and nothing stays grown once the spin ends', () => {
    unfold.open(awe, true);
    finish();
    const chills = deep();
    expect(chills).toEqual(body.segments[body.segments[awe]!.parent]!.children);
    for (const i of [down, next, down]) {
      unfold.show(i);
      expect(deep()).toEqual([...chills, i].sort((x, y) => x - y));
    }
    unfold.show(null);
    expect(deep()).toEqual(chills);
    expect(body.segments[down]!.wordAlpha).toBe(0);
  });

  test('Review Focus: once a spin lands on it, it stays at full depth while its sensation shrinks evenly to fit', () => {
    unfold.open(awe, true);
    finish();
    unfold.show(down);
    expect(shrunk(drained)).toBeCloseTo(0, 12);
    unfold.open(down, true);
    unfold.show(null);
    expect(shrunk(drained), 'not until it animates').toBeCloseTo(0, 12);
    let last = 0;
    while (unfold.moving) {
      step(down);
      expect(depth(down)).toBeCloseTo(1, 12);
      expect(shrunk(drained)).toBeGreaterThanOrEqual(last);
      expect(shrunk(drained) - last).toBeLessThan(0.15);
      last = shrunk(drained);
    }
    expect(last).toBeCloseTo(1, 12);
    expect(deep()).toEqual(body.segments[drained]!.children);
  });

  test('opening its sensation in a spin keeps it at full depth too', () => {
    unfold.show(down);
    unfold.open(drained, true);
    unfold.show(null);
    while (unfold.moving) {
      step();
      expect(depth(down)).toBeCloseTo(1, 12);
    }
  });

  test('landing on one, and spinning on before it has opened', () => {
    unfold.show(down);
    unfold.open(down, true);
    steps(4);
    unfold.show(next);
    expect(deep()).toEqual([down, next]);
    unfold.open(awe, true);
    unfold.show(null);
    expect(deep()).toEqual([]);
    finish();
    expect(deep()).toEqual(body.segments[body.segments[awe]!.parent]!.children);
  });

  test('a sensation at 3 o\'clock grows nothing, and neither does another wheel', () => {
    unfold.show(idx('whole-body/chills'));
    expect(body.segments).toEqual(rest.segments);
    const layout = buildLayout(wheels[0]!);
    expect(layout.opens).toBeUndefined();
    createUnfold(layout).show(layout.rings[2]!.segments[3]!);
    expect(layout.segments).toEqual(buildLayout(wheels[0]!).segments);
  });
});

test('a sensation opens out from at most 7° outside itself', () => expect(SLACK).toBeCloseTo(7 * DEG, 12));
