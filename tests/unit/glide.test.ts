import { describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import { angleDiff, TAU } from '../../src/model/geometry';
import { GLIDE, glideDone, glideStep, overlap, type Edges } from '../../src/model/glide';
import { buildLayout } from '../../src/model/layout';

const layout = buildLayout(loadData().wheel);
const ring = layout.rings[1]!.segments.map((i) => layout.segments[i]!);
const edges = (k: number): Edges => ({ a0: ring[k]!.start, a1: ring[k]!.end });
const w = (e: Edges) => e.a1 - e.a0;

describe('glideStep', () => {
  test('with glide off it lands on the target', () => {
    expect(glideStep(edges(2), edges(3), 16, false)).toEqual(edges(3));
  });

  test('moving to a later word, the far (bottom) edge leads', () => {
    const b = edges(4);
    const r = glideStep(edges(3), b, 16, true);
    expect(angleDiff(b.a1, r.a1)).toBeGreaterThanOrEqual(0);
    expect(angleDiff(b.a1, r.a1)).toBeLessThanOrEqual(GLIDE.maxLead * w(b) + 1e-9);
    expect(angleDiff(b.a0, r.a0)).toBeGreaterThanOrEqual(0);
    expect(angleDiff(b.a0, r.a0)).toBeLessThanOrEqual(GLIDE.maxLag * w(b) + 1e-9);
  });

  test('moving to an earlier word, the top edge leads', () => {
    const b = edges(3);
    const r = glideStep(edges(4), b, 16, true);
    expect(angleDiff(r.a0, b.a0)).toBeGreaterThanOrEqual(0);
    expect(angleDiff(r.a0, b.a0)).toBeLessThanOrEqual(GLIDE.maxLead * w(b) + 1e-9);
    expect(angleDiff(r.a1, b.a1)).toBeGreaterThanOrEqual(0);
    expect(angleDiff(r.a1, b.a1)).toBeLessThanOrEqual(GLIDE.maxLag * w(b) + 1e-9);
  });

  test('a fast spin stays tight', () => {
    let cur = edges(0);
    for (let f = 1; f <= 30; f++) {
      const t = edges((f * 5) % ring.length);
      cur = glideStep(cur, t, 16, true);
      expect(cur.a1 - cur.a0).toBeLessThanOrEqual(w(t) * (1 + GLIDE.maxLag) + 1e-9);
      const mid = (t.a0 + t.a1) / 2;
      expect(angleDiff(mid, cur.a0)).toBeGreaterThanOrEqual(-1e-9);
      expect(angleDiff(cur.a1, mid)).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  test('it settles', () => {
    const t = edges(6);
    let cur = edges(1);
    for (let i = 0; i < 60; i++) cur = glideStep(cur, t, 16, true);
    expect(glideDone(cur, t)).toBe(true);
  });

  test('wraps across 0', () => {
    const b = edges(0);
    const r = glideStep(edges(ring.length - 1), b, 16, true);
    expect(Math.abs(angleDiff(r.a1, b.a1))).toBeLessThanOrEqual(GLIDE.maxLead * w(b) + 1e-9);
    expect(r.a1 - r.a0).toBeLessThan(Math.PI);
  });

  test('dt 0 changes nothing within the limits', () => {
    const t = edges(5);
    expect(glideStep(t, t, 0, true)).toEqual(t);
  });

  test('dt 0 from far away still applies the clamps', () => {
    const b = edges(10);
    for (const dt of [0, -5]) {
      const r = glideStep(edges(3), b, dt, true);
      expect(angleDiff(b.a1, r.a1)).toBeGreaterThanOrEqual(0);
      expect(angleDiff(b.a1, r.a1)).toBeLessThanOrEqual(GLIDE.maxLead * w(b) + 1e-9);
      expect(angleDiff(b.a0, r.a0)).toBeGreaterThanOrEqual(0);
      expect(angleDiff(b.a0, r.a0)).toBeLessThanOrEqual(GLIDE.maxLag * w(b) + 1e-9);
    }
  });
});

describe('overlap', () => {
  test('is how much of a cell the outline covers, in radians', () => {
    const [a, b, c] = [ring[2]!, ring[3]!, ring[4]!];
    expect(overlap(edges(2), a)).toBeCloseTo(w(edges(2)), 9);
    // Half-way on to the next cell: half of each.
    const between = { a0: (a.start + a.end) / 2, a1: (b.start + b.end) / 2 };
    expect(overlap(between, a)).toBeCloseTo((a.end - a.start) / 2, 9);
    expect(overlap(between, b)).toBeCloseTo((b.end - b.start) / 2, 9);
    expect(overlap(edges(2), c)).toBe(0);
  });

  test('works across the wheel\'s zero angle', () => {
    expect(overlap({ a0: -0.1, a1: 0.1 }, { start: TAU - 0.1, end: TAU })).toBeCloseTo(0.1, 9);
    expect(overlap({ a0: -0.1, a1: 0.1 }, { start: 0, end: 0.05 })).toBeCloseTo(0.05, 9);
  });
});
