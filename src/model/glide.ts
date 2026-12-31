import { angleDiff } from './geometry';

/** The floating outline's two edges, wheel-space radians as in `Segment.start`/`end`. `a1 - a0` is the span; `a0` may fall outside [0, 2π). */
export interface Edges { a0: number; a1: number }

/** Time constants (ms) of the leading and trailing edge, and how far each may sit from the target edge, as a fraction of the target's span. */
export const GLIDE = { leadMs: 22, trailMs: 110, maxLead: 0.08, maxLag: 0.35 } as const;

const EPS = 1e-4;

/**
 * Moves the outline's edges toward the target word. Heading toward later words, the bottom edge leads and the top edge trails; toward earlier words, the reverse.
 * Each edge is returned as the target's edge minus a signed difference, so values never accumulate past one turn.
 */
export function glideStep(cur: Edges, target: Edges, dtMs: number, glide: boolean): Edges {
  const d0 = angleDiff(target.a0, cur.a0);
  const d1 = angleDiff(target.a1, cur.a1);
  // When the target sits inside the outline (d0 ≈ −d1), which edge leads is arbitrary and harmless: the outline shrinks either way.
  const dir = Math.sign(d0 + d1);
  if (!glide || !dir) return { a0: target.a0, a1: target.a1 };
  const dt = Math.max(0, dtMs);
  const lead = 1 - Math.exp(-dt / GLIDE.leadMs);
  const trail = 1 - Math.exp(-dt / GLIDE.trailMs);
  const w = target.a1 - target.a0;
  const maxLead = GLIDE.maxLead * w;
  const maxLag = GLIDE.maxLag * w;
  // What is left between an edge and its target edge after this step, signed like `d`. Only the side the edge is still short of the target on is limited.
  const left = (d: number, f: number, max: number) => {
    const r = d * (1 - f);
    return dir > 0 ? Math.min(r, max) : Math.max(r, -max);
  };
  if (dir > 0) return { a0: target.a0 - left(d0, trail, maxLag), a1: target.a1 - left(d1, lead, maxLead) };
  return { a0: target.a0 - left(d0, lead, maxLead), a1: target.a1 - left(d1, trail, maxLag) };
}

/** How much of a cell the outline covers, in radians, at most all of the narrower one. */
export function overlap(e: Edges, s: { start: number; end: number }): number {
  const h1 = (e.a1 - e.a0) / 2;
  const h2 = (s.end - s.start) / 2;
  const apart = Math.abs(angleDiff((e.a0 + e.a1) / 2, (s.start + s.end) / 2));
  return Math.min(Math.max(h1 + h2 - apart, 0), 2 * Math.min(h1, h2));
}

/** Both edges are within 1e-4 rad of the target. */
export function glideDone(cur: Edges, target: Edges): boolean {
  return Math.abs(angleDiff(target.a0, cur.a0)) <= EPS && Math.abs(angleDiff(target.a1, cur.a1)) <= EPS;
}
