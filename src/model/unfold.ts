import { MAX_DT, OMEGA } from '../camera';
import { TAU, angleDiff } from './geometry';
import type { Layout } from './layout';

/**
 * Good feelings spec §1 and rim spec: on a wheel that opens (`Layout.opens`), the outer cells rest on a thin rim, and a
 * middle cell's own grow inward and widen to twice that while it's opened, or one of them is picked or opened. The room
 * comes from the cells near it, never the whole wheel, and every cell goes back to its resting place when it closes, so
 * picking never turns the wheel. In a spin, the outer cell at 3 o'clock grows inward too, on its own and no wider.
 */

/** How far past an open cell's edges it pushes its neighbors, in radians: fully at the edge, fading evenly to nothing. */
export const FADE = Math.PI / 2;
/** How far outside itself the spot a cell opens out from may lie, so a long walk round the wheel can't carry cells far. */
export const SLACK = (7 * Math.PI) / 180;
/** An opening this close to done is done. */
const DONE = 0.002;
/** How fast a spin's cell grows and shrinks, as `OMEGA` is for opening: nine tenths of the way in about 0.2 s. */
const GROW = 20;

/**
 * The middle cell that's open for a selection: an outer cell's, picked or opened, or itself once it's opened. Picking a
 * middle cell opens nothing (rim spec), and neither does anything else.
 */
export function openFor(layout: Layout, selected: number | null, opened: boolean): number | null {
  if (!layout.opens || selected === null) return null;
  const s = layout.segments[selected]!;
  const middle = layout.rings.length - 2;
  if (s.ring > middle) return s.parent;
  return opened && s.ring === middle ? selected : null;
}

/** The least share of its resting width any closed cell is ever squeezed to. */
export function narrowest(layout: Layout): number {
  if (!layout.opens) return 1;
  // Opening doubles a cell, so half its open width is its resting one.
  const widest = Math.max(...layout.rings[layout.rings.length - 2]!.segments.map((i) => layout.segments[i]!.openWidth / 2));
  return 1 - (widest + SLACK) / FADE;
}

/** On a wheel that opens, where a middle cell and its outer ones meet `at` open, 0 to 1: from the rim in to their ring. */
export function meetAt(layout: Layout, at: number): number {
  const { rim } = layout.opens!;
  return rim + (layout.rings[layout.rings.length - 1]!.inner - rim) * at;
}

export interface Unfold {
  readonly moving: boolean;
  /** Heads for `openFor(selected, opened)` being open, and everything else closed. */
  open(selected: number | null, opened: boolean): void;
  /**
   * The cell a spin would open now, or null. An outer one grows to its ring's full depth, and shrinks back once another
   * is shown. If its middle cell is opening by then, as when the spin lands on it, it stays grown.
   */
  show(segment: number | null): void;
  /**
   * One frame on. Writes the live angles, edges, and words' opacity into the layout, and returns how far the camera must turn
   * (radians, added to its rotation): to keep the cell `held` where it is on screen, or with null, to keep every resting
   * place still.
   */
  step(dtMs: number, held: number | null): number;
  /** Jumps to the end of the move. Returns the same turn as `step`. */
  finish(held: number | null): number;
}

/** Something on its way from 0 to 1 or back: how far along it is, its speed, and where it's headed. */
interface Ease { at: number; v: number; to: number }

/** Moves `e` on by `dt` seconds, slowing to a stop where it's headed, never past it. */
function ease(e: Ease, omega: number, dt: number): void {
  if (e.at === e.to) return;
  const decay = Math.exp(-omega * dt);
  const c1 = e.at - e.to;
  const c2 = e.v + omega * c1;
  e.at = Math.min(Math.max(e.to + (c1 + c2 * dt) * decay, 0), 1);
  e.v = (c2 - omega * (c1 + c2 * dt)) * decay;
  if (Math.abs(e.at - e.to) < DONE) land(e);
}

function land(e: Ease): void {
  e.at = e.to;
  e.v = 0;
}

/** A middle cell that can open. Its `Ease` is how open it is. */
interface Group extends Ease {
  index: number;
  /** Its resting edges. */
  start: number;
  end: number;
  /** The resting angle it opens out from, which stays still while it does. */
  from: number;
  /** Its outer cells. Each one's `Ease` is how far a spin has grown it. */
  cells: (Ease & { index: number })[];
}

/** `layout` must be at rest, as `buildLayout` returns it. On a wheel that doesn't open, nothing ever moves. */
export function createUnfold(layout: Layout): Unfold {
  const rest = layout.segments.map((s) => ({ start: s.start, end: s.end }));
  const groups: Group[] = !layout.opens ? [] : layout.rings[layout.rings.length - 2]!.segments.map((index) => ({
    index, ...rest[index]!, from: 0, at: 0, v: 0, to: 0,
    cells: layout.segments[index]!.children.map((c) => ({ index: c, at: 0, v: 0, to: 0 })),
  }));
  /** The cell a spin shows. */
  let shown: number | null = null;
  /** How far the wheel's zero angle is pushed. Live angles are stored from it, so they stay in order within [0, 2π]. */
  let origin = 0;

  /** How far `g`, fully open, pushes the resting angle `x`: it doubles about `from`, and the rest makes way. */
  function push(g: Group, x: number): number {
    const u = angleDiff(x, g.from);
    const lo = g.start - g.from;
    const hi = g.end - g.from;
    if (u > hi) return hi * Math.max(0, 1 - (u - hi) / FADE);
    if (u < lo) return lo * Math.max(0, 1 - (lo - u) / FADE);
    return u;
  }

  // While one cell opens and another closes, their amounts add up to 1 at most (they share a spring), so cells never cross.
  const pushed = (x: number): number => groups.reduce((sum, g) => (g.at === 0 ? sum : sum + g.at * push(g, x)), 0);

  function write(): void {
    origin = pushed(0);
    for (const s of layout.segments) {
      const { start, end } = rest[s.index]!;
      s.start = start === 0 ? 0 : start + pushed(start) - origin;
      s.end = end === TAU ? TAU : end + pushed(end) - origin;
      s.mid = (s.start + s.end) / 2;
    }
    for (const ring of layout.rings) ring.segments.forEach((i, k) => { ring.starts[k] = layout.segments[i]!.start; });
    for (const g of groups) {
      layout.segments[g.index]!.outer = meetAt(layout, g.at);
      for (const c of g.cells) {
        const s = layout.segments[c.index]!;
        s.widened = g.at;
        s.wordAlpha = Math.max(g.at, c.at);
        s.inner = meetAt(layout, s.wordAlpha);
      }
    }
  }

  /** Runs `move`, writes the angles, and returns the turn that makes up for them. */
  function turnFor(held: number | null, move: () => void): number {
    const before = held === null ? -origin : layout.segments[held]!.mid;
    move();
    write();
    return before - (held === null ? -origin : layout.segments[held]!.mid);
  }

  /** A cell a spin has grown stays that way while its middle cell is opening, so it never shrinks to grow again. */
  function aim(): void {
    for (const g of groups) for (const c of g.cells) c.to = c.index === shown || (g.to === 1 && c.at > 0) ? 1 : 0;
  }

  const moving = (): boolean => groups.some((g) => g.at !== g.to || g.cells.some((c) => c.at !== c.to));

  return {
    get moving() {
      return moving();
    },
    open(selected, opened) {
      const opening = openFor(layout, selected, opened);
      for (const g of groups) {
        g.to = g.index === opening ? 1 : 0;
        if (g.to === 0 || g.at !== 0) continue;
        // The tapped cell may sit a little off its resting place, pushed by the cell that was open. Opening out from
        // just the right spot leaves it where it is.
        const mid = (rest[selected!]!.start + rest[selected!]!.end) / 2;
        g.from = Math.min(Math.max(mid - pushed(mid), g.start - SLACK), g.end + SLACK);
      }
      aim();
    },
    show(segment) {
      if (segment === shown) return;
      shown = segment;
      aim();
    },
    step(dtMs, held) {
      if (!moving()) return 0;
      const dt = Math.min(Math.max(dtMs / 1000, 0), MAX_DT);
      return turnFor(held, () => {
        for (const g of groups) {
          // The camera's own spring, so opening and zooming are one motion.
          ease(g, OMEGA, dt);
          for (const c of g.cells) ease(c, GROW, dt);
        }
      });
    },
    finish(held) {
      if (!moving()) return 0;
      return turnFor(held, () => {
        for (const g of groups) {
          land(g);
          g.cells.forEach(land);
        }
      });
    },
  };
}
