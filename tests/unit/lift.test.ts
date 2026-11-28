import { describe, expect, it } from 'vitest';
import { flatAt, LIFT_MS, progressAt } from '../../src/model/lift';

describe('lift ease', () => {
  it('runs 0 to 1 going flat and 1 to 0 coming back', () => {
    expect(flatAt(true, 0)).toBe(0);
    expect(flatAt(true, 1)).toBe(1);
    expect(flatAt(false, 0)).toBe(1);
    expect(flatAt(false, 1)).toBe(0);
  });

  it('progressAt inverts flatAt', () => {
    for (const toFlat of [true, false]) for (const p of [0, 0.2, 0.5, 0.9, 1]) expect(progressAt(toFlat, flatAt(toFlat, p))).toBeCloseTo(p, 9);
  });

  it('flipping direction mid-ease is continuous', () => {
    const frame = 16 / LIFT_MS;
    for (const toFlat of [true, false]) {
      for (let p = 0.05; p < 1; p += 0.05) {
        const f = flatAt(toFlat, p);
        const next = flatAt(!toFlat, progressAt(!toFlat, f));
        expect(next).toBeCloseTo(f, 9);
        // And one frame later it has moved only one step.
        expect(Math.abs(flatAt(!toFlat, progressAt(!toFlat, f) + frame) - f)).toBeLessThan(0.35);
      }
    }
  });
});
