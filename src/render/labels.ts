import { normAngle } from '../model/geometry';

/** Radial label rotation, flipped by π on the left half so text never reads upside down. */
export function labelRotation(screenAngle: number): number {
  const n = normAngle(screenAngle);
  return n > Math.PI / 2 && n < (3 * Math.PI) / 2 ? screenAngle + Math.PI : screenAngle;
}

export type Measure = (text: string, px: number) => number;

/** The share of its cell's height a label's size may take. */
export const HEIGHT_RATIO = 0.55;
const STEP = 0.5;

/** Largest px ≤ start that makes `text` fit `width`, or null if that is below `min`. */
function shrinkToFit(text: string, measure: Measure, width: number, start: number, min: number): number | null {
  if (start < min) return null;
  // Measurement is ~linear in px; estimate, then step down to correct for hinting.
  let px = Math.min(start, Math.floor(((start * width) / measure(text, start)) / STEP) * STEP);
  while (px >= min && measure(text, px) > width) px -= STEP;
  return px >= min ? px : null;
}

/**
 * One line, shrinking as far as `min`; never wraps and never truncates (one-line labels spec, 2026-12-02). Null when
 * even `min` doesn't fit.
 */
export function fitLabel(
  text: string, measure: Measure, box: { width: number; height: number }, size: { min: number; max: number },
): { text: string; px: number } | null {
  const px = shrinkToFit(text, measure, box.width, Math.min(size.max, HEIGHT_RATIO * box.height), size.min);
  return px === null ? null : { text, px };
}
