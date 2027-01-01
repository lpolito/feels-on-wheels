import { beforeEach, describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import { buildLayout, type Layout } from '../../src/model/layout';
import { createUnfold, type Unfold } from '../../src/model/unfold';
import type { Wheel } from '../../src/data/types';
import {
  TAU, cellAt, hitTest, inWindow, normAngle, overDisc, ringAt, rotationToCenter, segmentAt, snapRotation, toPolar, viewWindow,
  type Camera, type Viewport,
} from '../../src/model/geometry';

const layout = buildLayout(loadData().wheel);
const vp: Viewport = { width: 1200, height: 900, radius: 400 };
const centered = (scale: number, rotation: number): Camera => ({ scale, rotation, cx: vp.width / 2, cy: vp.height / 2 });

function project(cam: Camera, r: number, theta: number): { x: number; y: number } {
  const d = r * vp.radius * cam.scale;
  return { x: cam.cx + d * Math.cos(theta + cam.rotation), y: cam.cy + d * Math.sin(theta + cam.rotation) };
}

describe('angles', () => {
  test('normAngle maps into [0, 2π)', () => {
    for (const a of [-7, -TAU, 0, 1, TAU, 40, 1000]) {
      const n = normAngle(a);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(TAU);
      expect(Math.cos(n)).toBeCloseTo(Math.cos(a), 9);
    }
  });
});

describe('hit testing', () => {
  test('hitTest round-trips every segment mid across zoom and rotation', () => {
    let checked = 0;
    for (const scale of [1, 2.5, 6]) {
      for (const rotation of [0, 1, -2.3, 40]) {
        const cam = centered(scale, rotation);
        for (const s of layout.segments) {
          const ring = layout.rings[s.ring]!;
          const p = project(cam, (ring.inner + ring.outer) / 2, s.mid);
          if (p.x < 0 || p.y < 0 || p.x > vp.width || p.y > vp.height) continue;
          expect(hitTest(layout, cam, vp, p.x, p.y), `${s.path} @${scale},${rotation}`).toBe(s.index);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(400);
  });

  test('toPolar inverts the camera', () => {
    const cam = centered(2, 0.7);
    const p = project(cam, 0.5, 1.2);
    const polar = toPolar(p.x, p.y, cam, vp);
    expect(polar.r).toBeCloseTo(0.5, 9);
    expect(polar.theta).toBeCloseTo(1.2, 9);
  });

  test('hitTest returns null in the hole, beyond the rim, and off-canvas', () => {
    const cam = centered(1, 0);
    expect(hitTest(layout, cam, vp, vp.width / 2 + 0.05 * vp.radius, vp.height / 2)).toBeNull();
    expect(hitTest(layout, cam, vp, vp.width / 2 + 1.05 * vp.radius, vp.height / 2)).toBeNull();
    const big = centered(6, 0);
    expect(hitTest(layout, big, vp, -10, vp.height / 2)).toBeNull();
    expect(hitTest(layout, big, vp, vp.width + 10, vp.height / 2)).toBeNull();
  });

  test('ringAt and segmentAt agree with the layout', () => {
    expect(ringAt(layout, 0.05)).toBeNull();
    expect(ringAt(layout, 0.2)).toBe(0);
    expect(ringAt(layout, 0.5)).toBe(1);
    expect(ringAt(layout, 0.9)).toBe(2);
    expect(ringAt(layout, 1.2)).toBeNull();
    for (const s of layout.segments) expect(segmentAt(layout, s.ring, s.mid)).toBe(s.index);
    expect(segmentAt(layout, 0, 0)).toBe(layout.rings[0]!.segments[0]);
  });
});

describe('snapping', () => {
  test('snapRotation lands exactly at a segment mid within half a segment', () => {
    for (const ring of [0, 1, 2]) {
      for (let rot = -10; rot < 10; rot += 0.137) {
        const { rotation, segment } = snapRotation(layout, ring, rot);
        const s = layout.segments[segment]!;
        expect(s.ring).toBe(ring);
        const off = normAngle(s.mid + rotation);
        expect(Math.min(off, TAU - off)).toBeLessThan(1e-9);
        expect(Math.abs(rotation - rot)).toBeLessThanOrEqual((s.end - s.start) / 2 + 1e-9);
      }
    }
  });

  test('rotationToCenter picks the equivalent rotation nearest current', () => {
    const s = layout.segments[layout.byPath.get('angry/annoyed/irritable')!]!;
    const r = rotationToCenter(s, 40);
    expect(Math.abs(r - 40)).toBeLessThanOrEqual(Math.PI);
    const off = normAngle(s.mid + r);
    expect(Math.min(off, TAU - off)).toBeLessThan(1e-9);
  });
});

describe('view window', () => {
  test('viewWindow is full in overview', () => {
    const w = viewWindow(centered(1, 0), vp);
    expect(w.full).toBe(true);
    expect(w.rMin).toBe(0);
    for (const s of layout.segments) expect(inWindow(s, w)).toBe(true);
  });

  test('viewWindow in ring focus excludes segments on the far side', () => {
    const scale = 6;
    const rMid = 0.81;
    const cam: Camera = { scale, rotation: 0, cx: 0.4 * vp.width - rMid * vp.radius * scale, cy: vp.height / 2 };
    const w = viewWindow(cam, vp);
    expect(w.full).toBe(false);
    const atAngle = (theta: number) => layout.segments[segmentAt(layout, 2, theta)]!;
    expect(inWindow(atAngle(0.001), w)).toBe(true);
    expect(inWindow(atAngle(TAU - 0.001), w)).toBe(true);
    expect(inWindow(atAngle(Math.PI), w)).toBe(false);
    // The core ring sits entirely off-screen to the left at this zoom.
    expect(inWindow(layout.segments[layout.rings[0]!.segments[0]!]!, w)).toBe(false);
    const visible = layout.segments.filter((s) => inWindow(s, w)).length;
    expect(visible).toBeLessThan(40);
  });
});

describe('overDisc', () => {
  test('overDisc is true inside the outer edge and in the hole, false outside', () => {
    const v: Viewport = { width: 1000, height: 1000, radius: 492 };
    const cam: Camera = { scale: 1, rotation: 0.3, cx: 500, cy: 500 };
    expect(overDisc(cam, v, 500, 500)).toBe(true);
    expect(overDisc(cam, v, 500 + 491, 500)).toBe(true);
    expect(overDisc(cam, v, 500 + 493, 500)).toBe(false);
    expect(overDisc(cam, v, 2, 2)).toBe(false);
    // Scale counts: at 2× the edge is twice as far out.
    expect(overDisc({ ...cam, scale: 2 }, v, 500, 500 + 900)).toBe(true);
  });
});

describe('drawWidth (spec v2.2 §3.1)', () => {
  const wide: Viewport = { width: 500, height: 400, radius: 192, drawWidth: 800 };
  const cam: Camera = { scale: 4, rotation: 0, cx: 100, cy: 200 };

  test('hitTest accepts points between width and drawWidth, rejects past drawWidth', () => {
    // On the outer ring at 3 o'clock: x = 100 + 0.81 × 192 × 4 ≈ 722.
    expect(hitTest(layout, cam, wide, 722, 200)).not.toBeNull();
    expect(hitTest(layout, cam, { ...wide, drawWidth: undefined }, 722, 200)).toBeNull();
    expect(hitTest(layout, cam, wide, 801, 200)).toBeNull();
  });

  test('viewWindow reaches the canvas corners, not the aim width', () => {
    const off: Camera = { scale: 4, rotation: 0, cx: -300, cy: 200 };
    expect(viewWindow(off, wide).rMax).toBeCloseTo(Math.hypot(800 + 300, 200) / (192 * 4), 6);
  });
});

describe("the body wheel's rim (rim spec)", () => {
  const bodyWheel = loadData().wheels.find((w) => w.id === 'body')!;
  const cam = centered(1, 0.4);
  let body: Layout;
  let unfold: Unfold;
  beforeEach(() => {
    body = buildLayout(bodyWheel);
    unfold = createUnfold(body);
  });
  const at = (p: string): number => body.byPath.get(p)!;
  /** What a tap hits, this far out (a share of the wheel's radius) along the middle of cell `i`. */
  const hit = (i: number, r: number): number | null => {
    const p = project(cam, r, body.segments[i]!.mid);
    return hitTest(body, cam, vp, p.x, p.y);
  };

  test('taps follow the rim', () => {
    const [chills, awe, frozen, shocked] = ['whole-body/chills', 'whole-body/chills/awe', 'whole-body/frozen', 'whole-body/frozen/shocked'].map(at) as [number, number, number, number];
    for (const r of [0.43, 0.8, 0.919]) expect(hit(awe, r), `closed, ${r}`).toBe(chills);
    for (const r of [0.921, 0.99]) expect(hit(awe, r), `closed, ${r}`).toBe(awe);
    unfold.open(chills, true);
    unfold.finish(null);
    expect(hit(awe, 0.75)).toBe(chills);
    expect(hit(awe, 0.8)).toBe(awe);
    expect(hit(shocked, 0.8), 'a closed neighbor').toBe(frozen);
  });

  test('Review Focus: a tap while feelings fold picks what is drawn there', () => {
    const [chills, awe] = ['whole-body/chills', 'whole-body/chills/awe'].map(at) as [number, number];
    unfold.open(chills, true);
    unfold.finish(null);
    unfold.open(null, false);
    for (let k = 0; k < 5; k++) unfold.step(16, null);
    const { inner } = body.segments[awe]!;
    expect(inner).toBeGreaterThan(0.77);
    expect(inner).toBeLessThan(0.91);
    expect(hit(awe, inner - 0.002)).toBe(chills);
    expect(hit(awe, inner + 0.002)).toBe(awe);
  });

  test('Review Focus: a closed sensation is in view when only the outer wheel is', () => {
    const chills = body.segments[at('whole-body/chills')]!;
    const w = { rMin: 0.8, rMax: 1.2, full: true, from: 0, to: 0 };
    expect(inWindow(chills, w)).toBe(true);
    unfold.open(chills.index, true);
    unfold.finish(null);
    expect(inWindow(chills, w)).toBe(false);
  });
});

const gapped: Wheel = {
  id: 'gapped', start: 'happy',
  rings: [{ inner: 0.12, outer: 0.42 }, { inner: 0.42, outer: 0.76 }, { inner: 0.76, outer: 1 }],
  children: [
    { feeling: 'happy', hue: 'happy', children: [{ feeling: 'amazed', children: [{ feeling: 'awe' }] }, { feeling: 'joy' }, { feeling: 'cheerful' }] },
    { feeling: 'sad', hue: 'sad', children: [{ feeling: 'grief', children: [{ feeling: 'empty' }] }] },
  ],
};
// 4 leaves: amazed/awe [0, π/2], joy [π/2, π], cheerful [π, 3π/2], grief/empty [3π/2, 2π]. Ring 2 has awe and empty only.

describe('a ring with gaps', () => {
  const L = buildLayout(gapped);
  const at = (p: string): number => L.byPath.get(p)!;
  const awe = at('happy/amazed/awe');
  const empty = at('sad/grief/empty');

  test('cellAt finds the covering cell, or null in a gap', () => {
    expect(cellAt(L, 2, L.segments[awe]!.mid)).toBe(awe);
    expect(cellAt(L, 2, (3 * Math.PI) / 4)).toBeNull();
    expect(cellAt(L, 2, (5 * Math.PI) / 4)).toBeNull();
    expect(cellAt(L, 1, (3 * Math.PI) / 4)).toBe(at('happy/joy'));
  });

  test('segmentAt in a gap settles on the nearest cell, wrapping around', () => {
    expect(segmentAt(L, 2, (3 * Math.PI) / 4)).toBe(awe);
    expect(segmentAt(L, 2, (5 * Math.PI) / 4)).toBe(empty);
    expect(segmentAt(L, 2, 0.01)).toBe(awe);
    expect(segmentAt(L, 2, TAU - 0.01)).toBe(empty);
  });

  test('hitTest returns null in a gap of the outer ring', () => {
    const cam = centered(1, 0);
    const gap = project(cam, 0.88, (3 * Math.PI) / 4);
    expect(hitTest(L, cam, vp, gap.x, gap.y)).toBeNull();
    const joy = project(cam, 0.59, (3 * Math.PI) / 4);
    expect(hitTest(L, cam, vp, joy.x, joy.y)).toBe(at('happy/joy'));
  });

  test('a gap at the start of the circle: nothing found there, and the nearest cell on either side', () => {
    // Joy first, with no outer word, so the outer ring starts with a gap: joy [0, π/2], amazed/awe [π/2, π], …
    const first: Wheel = { ...gapped, children: [
      { feeling: 'happy', hue: 'happy', children: [{ feeling: 'joy' }, { feeling: 'amazed', children: [{ feeling: 'awe' }] }, { feeling: 'cheerful' }] },
      gapped.children[1]!,
    ] };
    const F = buildLayout(first);
    const fAwe = F.byPath.get('happy/amazed/awe')!;
    const fEmpty = F.byPath.get('sad/grief/empty')!;
    expect(cellAt(F, 2, 0.01)).toBeNull();
    expect(cellAt(F, 2, TAU - 0.01)).toBe(fEmpty);
    expect(segmentAt(F, 2, 0.01)).toBe(fEmpty);
    expect(segmentAt(F, 2, Math.PI / 2 - 0.01)).toBe(fAwe);
  });

  test('snapRotation in a ring with gaps lands on a real cell', () => {
    for (let rotation = -10; rotation <= 10; rotation += 0.137) {
      const snap = snapRotation(L, 2, rotation);
      const seg = L.segments[snap.segment]!;
      expect(seg.ring).toBe(2);
      expect(Math.cos(seg.mid + snap.rotation)).toBeCloseTo(1, 9);
    }
  });
});
