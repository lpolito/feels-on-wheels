import type { RingSpec, Wheel } from './data/types';
import { leaves, type Layout } from './model/layout';
import { TAU, normAngle, snapRotation, type Camera, type Viewport } from './model/geometry';
import { LIFT_RADIAL_PX, LIFT_SIDE_PX, OUTLINE_OUTSIDE_PX } from './render/selection';

export type RestView = 'whole' | 'half' | 'side';

export interface CameraOpts {
  remPx: number;
  /** The layout is portrait (spec v2.1 §6.1, `isPortrait`): ring views center the ring. */
  portrait: boolean;
  /**
   * The whole-wheel resting view: the whole wheel; the half-wheel (spec v1.2 §3.2) on portrait phones; or the side view
   * (spec v2.1 §6.2) on short sideways screens.
   */
  rest: RestView;
  /** Portrait ring views: the stage y (CSS px) for the opened word's center (spec v1.3 §4.2); null centers it. */
  openedY: number | null;
  /**
   * Known-issues spec §3: in the side layout (`rest: 'side'`), the core ring's cell width (radians) for every wheel:
   * `SharedSizes.coreWidth`, so both wheels rest, and open a core word, at the same zoom.
   */
  sideCoreWidth: number;
}

/** Known-issues spec §3: numbers shared by every wheel, worked out once from the wheel list, so the wheels rest alike. */
export interface SharedSizes {
  /** The narrowest outer cell of any wheel, as an arc at radius 1: 2π ÷ outer-cell count × the outer ring's middle radius. */
  outerArc: number;
  /** The narrowest typical (median) core cell of any wheel, in radians. */
  coreWidth: number;
}

/**
 * A wheel's cell widths follow from its leaf counts, read from the wheel JSON. Every outer cell is one leaf wide; on the
 * emoji wheel some leaves are middle words with no outer emoji, which leave gaps in the outer ring.
 */
export function sharedSizes(wheels: readonly Wheel[]): SharedSizes {
  const per = wheels.map((w) => {
    if (w.opens) {
      const { cells, coreCells, rings } = w.opens;
      const last = rings[rings.length - 1]!;
      return { outerArc: (TAU / cells) * ((last.inner + last.outer) / 2), coreWidth: (coreCells / cells) * TAU };
    }
    const count = w.children.reduce((sum, n) => sum + leaves(n), 0);
    const outer = w.rings[w.rings.length - 1]!;
    const cores = w.children.map((n) => (leaves(n) / count) * TAU).sort((a, b) => a - b);
    return { outerArc: (TAU / count) * ((outer.inner + outer.outer) / 2), coreWidth: cores[Math.floor(cores.length / 2)]! };
  });
  return { outerArc: Math.min(...per.map((p) => p.outerArc)), coreWidth: Math.min(...per.map((p) => p.coreWidth)) };
}

/** Spec §4.2 constants. */
const TARGET_SEGMENT_REM = 4.5;
const MAX_BAND_FRACTION = 0.6;
const MIN_TARGET_PX = 44;
const MIN_RING_SCALE = 1.25;
/** Known-issues spec §4: WCAG 2.2 AA's target size (2.5.8). An opened ring's cells never go under it, even to fit. */
const MIN_CELL_PX = 24;
const START_ZOOMED_BELOW_PX = 12;
const LABEL_HEIGHT_RATIO = 0.55;
/** Spring stiffness (spec v1.2 §3.5): about 90% of a move done in 270ms. */
export const OMEGA = 14;
const FLING_TAU = 0.325;
export const MAX_DT = 1 / 30;

function typicalWidth(layout: Layout, ring: number): number {
  if (layout.opens && ring === 0) return (layout.opens.coreCells / layout.opens.cells) * TAU;
  const widths = layout.rings[ring]!.segments
    .map((i) => layout.segments[i]!.sized)
    .sort((a, b) => a - b);
  return widths[Math.floor(widths.length / 2)]!;
}

const ringMid = (layout: Layout, ring: number): number => (layout.rings[ring]!.inner + layout.rings[ring]!.outer) / 2;

/** On a wheel that opens, its middle ring: opening one of its words opens the word's own outer cells. */
const opensCells = (layout: Layout, ring: number): boolean => layout.opens !== undefined && ring === layout.rings.length - 2;

/**
 * The ring a zoom is worked out from. A wheel that opens takes `Opens`' ring, so it zooms as it did before its outer ring
 * got thinner, except on its middle ring, which is framed as it's drawn.
 */
const zoomRing = (layout: Layout, ring: number): RingSpec =>
  layout.opens && !opensCells(layout, ring) ? layout.opens.rings[ring]! : layout.rings[ring]!;

/** Spec 2026-12-10: every camera here works inside the wheel's space and is shifted by its `left` once, on return. */
const shifted = (cam: Camera, vp: Viewport): Camera => ({ ...cam, cx: cam.cx + (vp.left ?? 0) });

export function overviewCamera(vp: Viewport, rotation: number): Camera {
  return shifted({ scale: 1, rotation, cx: vp.width / 2, cy: vp.height / 2 }, vp);
}

/** The half-wheel's outer edge reaches this fraction of the stage width. */
const HALF_REACH = 0.95;

/** The whole-wheel resting camera for `o.rest`: centered in the stage, the half-wheel, or the side view. */
export function wheelCamera(layout: Layout, vp: Viewport, rotation: number, o: CameraOpts): Camera {
  if (o.rest === 'half') return shifted({ scale: (HALF_REACH * vp.width) / vp.radius, rotation, cx: 0, cy: vp.height / 2 }, vp);
  // Spec v2.1 §6.2: the core ring view, with nothing selected.
  if (o.rest === 'side') return ringFocusCamera(layout, 0, vp, rotation, { ...o, openedY: null });
  return overviewCamera(vp, rotation);
}

/**
 * Spec v2.1 §6.1: the portrait layout, measured on the whole app; the stylesheet's container query matches it. Plus a
 * floor from the final review (#3): under 560 px wide the side column would be too thin for the card, so small
 * near-square windows (split screen) keep the portrait layout, as they did before v2.1.
 */
export function isPortrait(app: { width: number; height: number }): boolean {
  return app.height >= app.width || (app.width < 720 && app.height >= 480) || app.width < SIDEWAYS_MIN_WIDTH_PX;
}

const SIDEWAYS_MIN_WIDTH_PX = 560;

/** Spec v2.1 §6.2: which whole-wheel view rests on this stage (`vp`) inside this app. `outerArc`: `SharedSizes`. */
export function restView(outerArc: number, vp: Viewport, app: { width: number; height: number }): RestView {
  if (isPortrait(app)) return useHalfWheel(outerArc, vp) ? 'half' : 'whole';
  return app.height < SIDE_BELOW_PX ? 'side' : 'whole';
}

/** Sideways screens shorter than this rest on the side view (spec v2.1 §6.2). */
const SIDE_BELOW_PX = 480;

/**
 * Spec v1.2 §3.2: the whole wheel is a half-wheel where the full wheel's labels would be too small, but only while
 * the stage itself stands upright: a phone turned sideways gets the full wheel, even when it is under 720px wide.
 */
export function useHalfWheel(outerArc: number, vp: Viewport): boolean {
  return vp.height >= vp.width && shouldStartZoomed(outerArc, vp);
}

/** Rotation that centers the wheel's start word at 3 o'clock, in every view (wheel and card spec §1). */
export function restRotation(layout: Layout): number {
  return -layout.segments[layout.start]!.mid;
}

/** A ring view's zoom before the sideways rules: its target fitted to the screen (`fitted`) and its floors. */
function ownScale(layout: Layout, ring: number, vp: Viewport, o: CameraOpts): { fitted: number; floor: number } {
  const r = zoomRing(layout, ring);
  const drawn = layout.rings[ring]!;
  const rMid = (r.inner + r.outer) / 2;
  const width = ring === 0 && o.rest === 'side' ? o.sideCoreWidth : typicalWidth(layout, ring);
  const arcAtScale1 = width * rMid * vp.radius;
  // The band's share of the screen left of the card, counted from the canvas's left edge: the notch strip and the side
  // margin show the wheel too (spec 2026-12-10).
  const bandClamp = (MAX_BAND_FRACTION * ((vp.left ?? 0) + vp.width)) / ((r.outer - r.inner) * vp.radius);
  const want = Math.max(
    Math.min((TARGET_SEGMENT_REM * o.remPx) / arcAtScale1, bandClamp),
    MIN_TARGET_PX / arcAtScale1,
    MIN_RING_SCALE,
  );
  // Known-issues spec §4: the opened ring, with the opened cell's lift and outline, fits on screen: upright, across the
  // stage with 1rem clear on each side; sideways, from 1rem after the notch to the aim width (left of the card). The
  // 24 px floor beats the fit.
  const band = Math.max(r.outer - r.inner, drawn.outer - drawn.inner) * vp.radius;
  // Good feelings spec §1: upright, an opened sensation is framed with its feelings, out to the wheel's edge.
  const fit = o.portrait && opensCells(layout, ring)
    ? (vp.width - 2 * o.remPx - LIFT_RADIAL_PX - OUTLINE_OUTSIDE_PX) / ((1 - r.inner) * vp.radius)
    : o.portrait
    ? (vp.width - 2 * o.remPx - 2 * (LIFT_RADIAL_PX + OUTLINE_OUTSIDE_PX)) / band
    : (vp.width - o.remPx - 2 * LIFT_RADIAL_PX - OUTLINE_OUTSIDE_PX) / band;
  // Known issues, round two: on the portrait half-wheel, the core view is the rest view moved up, so it never zooms
  // out from it (an upright iPad would otherwise leave its right side empty).
  const restScale = o.portrait && ring === 0 && o.rest === 'half' ? (HALF_REACH * vp.width) / vp.radius : 0;
  return { fitted: Math.min(want, fit), floor: Math.max(MIN_CELL_PX / arcAtScale1, MIN_RING_SCALE, restScale) };
}

/** Sideways zoom spec: a middle word's view zooms in at least this much from its core word's own view. */
const MIN_STEP = 1.25;

/** A ring view's zoom: its own, plus the sideways zoom spec's rules on sideways stages that rest on the whole wheel. */
function ringScale(layout: Layout, ring: number, vp: Viewport, o: CameraOpts): number {
  const own = ownScale(layout, ring, vp, o);
  const plain = Math.max(own.fitted, own.floor);
  // Lucas, 2026-12-04: an outer word's view never zooms out from its middle word's when the outer ring is no deeper
  // than the middle ring, so it fits wherever the middle ring does (the emoji wheel, whose outer cells are wider than
  // its middle ones). The feelings and body wheels' deeper outer rings keep their own view, which on phones zooms out
  // to fit across the screen.
  if (ring > 1) {
    const r = (layout.opens ?? layout).rings[ring]!;
    const m = (layout.opens ?? layout).rings[ring - 1]!;
    return r.outer - r.inner <= m.outer - m.inner ? Math.max(plain, ringScale(layout, ring - 1, vp, o)) : plain;
  }
  if (o.portrait || o.rest !== 'whole') return plain;
  if (ring === 0) {
    // A core word's view zooms at least halfway, on a log scale, from the rest view (1×) to the middle word's view
    // (Lucas picked this after comparing three amounts at 1180 × 820). It only raises.
    return Math.max(plain, Math.sqrt(ringScale(layout, 1, vp, o)));
  }
  // A middle word's view keeps the whole core ring on screen, 1rem after the notch; the wheel meets the aim width on the
  // right (Lucas, 2026-11-18, a sideways iPad). But it always zooms in at least MIN_STEP from the core word's own view,
  // never past its own fitted target (Lucas, 2026-11-19: small windows would otherwise zoom out).
  const keepCore = (vp.width - LIFT_RADIAL_PX - OUTLINE_OUTSIDE_PX - o.remPx)
    / ((1 - layout.rings[0]!.inner) * vp.radius);
  const core = ownScale(layout, 0, vp, o);
  const step = Math.min(MIN_STEP * Math.max(core.fitted, core.floor), own.fitted);
  return Math.max(Math.min(own.fitted, keepCore), step, own.floor);
}

export function ringFocusCamera(layout: Layout, ring: number, vp: Viewport, rotation: number, o: CameraOpts): Camera {
  const r = layout.rings[ring]!;
  const rMid = ringMid(layout, ring);
  const scale = ringScale(layout, ring, vp, o);
  const R = vp.radius * scale;
  // Spec v1.2 §4.1–§4.2: phones center the ring's middle; elsewhere the wheel meets the stage's right edge (the
  // card's column) — its outer edge plus the opened cell's lift and outline, so an opened outer word isn't clipped —
  // unless that would start the opened cell (with its lift) within 1rem of the space's left edge, which is past the
  // notch, if any (v2.2.1, spec 2026-12-10).
  // Known issues, round two (Lucas, 2026-11-18): on the portrait half-wheel, a core word keeps the rest view's
  // horizontal position (the wheel's center on the left edge), so the whole wedge stays in view.
  const leftClear = o.remPx - (r.inner * R - LIFT_RADIAL_PX);
  const cx = o.portrait && opensCells(layout, ring)
    ? (vp.width + LIFT_RADIAL_PX + OUTLINE_OUTSIDE_PX - (r.inner + 1) * R) / 2
    : o.portrait
    ? ring === 0 && o.rest === 'half' ? Math.max(0, leftClear) : 0.5 * vp.width - rMid * R
    : Math.max(vp.width - (R + LIFT_RADIAL_PX + OUTLINE_OUTSIDE_PX), leftClear);
  const cy = o.portrait && o.openedY !== null ? o.openedY : vp.height / 2;
  return shifted({ scale, rotation, cx, cy }, vp);
}

/**
 * Half the opened cell's on-screen height in CSS px: its chord across the outer edge plus the 10px lift, the 2px
 * side lift and 2px of outline.
 */
export function openedHalfHeight(layout: Layout, index: number, vp: Viewport, o: CameraOpts): number {
  const seg = layout.segments[index]!;
  const r = layout.rings[seg.ring]!;
  const R = vp.radius * ringFocusCamera(layout, seg.ring, vp, 0, o).scale;
  const rOut = r.outer * R + LIFT_RADIAL_PX;
  const side = LIFT_SIDE_PX / (ringMid(layout, seg.ring) * R);
  const half = Math.min(seg.openWidth / 2 + side, Math.PI / 2);
  return rOut * Math.sin(half) + OUTLINE_OUTSIDE_PX;
}

/**
 * Spec §4.6: start zoomed when overview would draw outer labels under 12 CSS px. Known-issues spec §3: measured on the
 * narrowest outer cell of any wheel (`SharedSizes.outerArc`), so every wheel rests in the same view.
 */
export function shouldStartZoomed(outerArc: number, vp: Viewport): boolean {
  return outerArc * vp.radius * LABEL_HEIGHT_RATIO < START_ZOOMED_BELOW_PX;
}

export interface CameraController {
  readonly current: Camera;
  /** Where the spring is heading (a fling's destination); equal to `current` at rest. */
  readonly target: Camera;
  readonly moving: boolean;
  /** A frame is queued, and it will call the onFrame subscribers. */
  readonly framePending: boolean;
  jump(c: Camera): void;
  animateTo(c: Partial<Camera>, velocity?: Partial<Camera>): void;
  fling(rotationVelocity: number, snapRing: number | null, layout: Layout): void;
  /** Turns where it is and where it's headed alike, for cells whose angles changed. A move under way carries on. */
  shift(rotation: number): void;
  stop(): void;
  onFrame(fn: () => void): void;
  onSettle(fn: () => void): void;
}

type Key = keyof Camera;
const KEYS: readonly Key[] = ['scale', 'rotation', 'cx', 'cy'];
/** Rest thresholds per channel: position epsilon (velocity epsilon is 10×). */
const EPS: Record<Key, number> = { scale: 1e-4, rotation: 1e-4, cx: 0.05, cy: 0.05 };

export function createCameraController(deps: {
  now(): number;
  raf(cb: FrameRequestCallback): number;
  caf(id: number): void;
  reducedMotion(): boolean;
}): CameraController {
  const current: Camera = { scale: 1, rotation: 0, cx: 0, cy: 0 };
  const target: Camera = { ...current };
  const vel: Camera = { scale: 0, rotation: 0, cx: 0, cy: 0 };
  const frameSubs: (() => void)[] = [];
  const settleSubs: (() => void)[] = [];
  let rafId: number | null = null;
  let springing = false;
  let pendingSettle = false;
  let last = 0;

  const schedule = (): void => {
    if (rafId === null) {
      last = deps.now();
      rafId = deps.raf(tick);
    }
  };

  function atRest(): boolean {
    for (const k of KEYS) {
      if (Math.abs(current[k] - target[k]) > EPS[k] || Math.abs(vel[k]) > EPS[k] * 10) return false;
    }
    return true;
  }

  function settle(): void {
    for (const k of KEYS) {
      current[k] = target[k];
      vel[k] = 0;
    }
    const n = normAngle(current.rotation);
    current.rotation = n;
    target.rotation = n;
    springing = false;
  }

  function tick(t: number): void {
    rafId = null;
    if (springing) {
      const dt = Math.min(Math.max((t - last) / 1000, 0), MAX_DT);
      last = t;
      // Exact critically damped step: x(dt) = target + (c1 + c2·dt)·e^(−ω·dt).
      const decay = Math.exp(-OMEGA * dt);
      for (const k of KEYS) {
        const c1 = current[k] - target[k];
        const c2 = vel[k] + OMEGA * c1;
        current[k] = target[k] + (c1 + c2 * dt) * decay;
        vel[k] = (c2 - OMEGA * (c1 + c2 * dt)) * decay;
      }
      if (atRest()) settle();
    }
    for (const fn of frameSubs) fn();
    if (springing) {
      // Keep `last` at this frame's timestamp: resetting it to now() after the draw would make the next dt
      // "frame interval minus draw time", slowing the spring to a crawl when drawing is expensive.
      if (rafId === null) rafId = deps.raf(tick);
    } else if (pendingSettle) {
      pendingSettle = false;
      for (const fn of settleSubs) fn();
    }
  }

  function startSpring(): void {
    if (deps.reducedMotion()) {
      settle();
    } else {
      springing = true;
    }
    pendingSettle = true;
    schedule();
  }

  return {
    current,
    target,
    get moving() {
      return springing;
    },
    get framePending() {
      return rafId !== null;
    },
    jump(c) {
      for (const k of KEYS) {
        current[k] = c[k];
        target[k] = c[k];
        vel[k] = 0;
      }
      springing = false;
      pendingSettle = false;
      schedule();
    },
    animateTo(c, velocity) {
      for (const k of KEYS) {
        const v = c[k];
        if (v !== undefined) target[k] = v;
        const dv = velocity?.[k];
        if (dv !== undefined) vel[k] = dv;
      }
      startSpring();
    },
    fling(rotationVelocity, snapRing, layout) {
      const projected = current.rotation + rotationVelocity * FLING_TAU;
      target.rotation = snapRing === null ? projected : snapRotation(layout, snapRing, projected).rotation;
      vel.rotation = rotationVelocity;
      startSpring();
    },
    shift(rotation) {
      current.rotation += rotation;
      target.rotation += rotation;
    },
    stop() {
      for (const k of KEYS) {
        target[k] = current[k];
        vel[k] = 0;
      }
      springing = false;
      pendingSettle = false;
      if (rafId !== null) {
        deps.caf(rafId);
        rafId = null;
      }
    },
    onFrame(fn) {
      frameSubs.push(fn);
    },
    onSettle(fn) {
      settleSubs.push(fn);
    },
  };
}
