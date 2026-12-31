import { wheelCellLabel } from '../i18n';
import { overlap, type Edges } from '../model/glide';
import type { Layout, Ring, Segment } from '../model/layout';
import { meetAt, narrowest } from '../model/unfold';
import { inWindow, TAU, viewWindow, type Camera, type Viewport, type ViewWindow } from '../model/geometry';
import type { FillTable, Palette } from './colors';
import { fitLabel, HEIGHT_RATIO, labelRotation, type Measure } from './labels';
import { FLOAT_INSET_RADIAL_PX, FLOAT_INSET_SIDE_PX, LIFT_RADIAL_PX, LIFT_SIDE_PX, OUTLINE_INNER_PX, OUTLINE_PX } from './selection';
import type { Glow, SpriteCache } from './sprites';

export interface Frame {
  cam: Camera;
  vp: Viewport;
  lit: Uint8Array;
  prevLit: Uint8Array;
  /** 0..1 cross-fade progress from prevLit to lit. */
  fadeT: number;
  selected: number | null;
  /** The selection is opened: drawn lifted, with a shadow and a larger label. */
  opened: boolean;
  /** 0..1 progress of the open pulse (1 = done). */
  pulseT: number;
  remPx: number;
  /** prefers-contrast: more → thicker gaps. */
  moreContrast?: boolean;
  /**
   * The tree has keyboard focus: with nothing selected, ring the wheel; with a selection, draw its outline in the focus
   * color instead of the usual outline color.
   */
  keyboardFocus: boolean;
  /** The word at 3 o'clock during a spin that will open it, and the floating outline's edges. Missing means null. */
  preview?: { segment: number; edges: Edges } | null;
  /** 0 = the opened word fully lifted, 1 = flat in its ring; applies to `selected` only when `opened`. Missing means 0. */
  flatT?: number;
  /** Rim spec: the opened word was at 3 o'clock in the spin that opened it, so it's already at full depth. */
  landed?: boolean;
}

export interface WheelRenderer {
  resize(cssW: number, cssH: number, dpr: number): void;
  setColors(t: FillTable, p: Palette): void;
  draw(f: Frame): void;
  stats: { segmentsDrawn: number; labelsDrawn: number; labelFits: number; /** Labels drawn per ring this frame. */ labelsByRing: number[]; /** Whether the focus ring was drawn this frame. */ focusRing: boolean; /** Whether the selection's outline was drawn in the focus color this frame. */ focusOutline: boolean; /** Whether the floating outline was drawn this frame. */ floatingOutline: boolean; /** The opened word's flatness this frame, 0..1. */ flatT: number; /** The label size each ring was drawn at this frame; 0 for a ring off screen. */ sizes: number[] };
}

/** The regular label font in `family` (the page's, read in main.ts), shared with the sprite cache. */
export const labelFont = (family: string) => (px: number): string => `600 ${px}px ${family}`;
/** A label's clearance from its cell's inner and outer edges. */
export const LABEL_PAD = 6;
const MEASURE_PX = 100;
/** The word each size's extra tracking is read from. */
const TRACK_REF = 'Hamburgefonstiv';
/** Opened-label widths kept before the cache starts over. */
const MEASURE_CACHE_MAX = 4000;
const GAP_PX = 1.5;
const GAP_PX_MORE = 2.5;
/** Spec §4.2 selection treatments (sizes shared with the camera in ./selection). */
const LIFT_LABEL = 1.15;
const SHADOW = { blur: 12, color: 'rgba(0,0,0,.35)', offsetY: 3 } as const;
/** The keyboard-focus ring around the wheel: width, and the gap between it and the outer edge. */
const FOCUS_RING_PX = 3;
const FOCUS_GAP_PX = 2;
const PULSE_FROM = 0.96;
/**
 * On a wheel that opens, the names on the inner rings take up to this share of their narrowest cell's height when it's
 * squeezed the most, so no name ever touches its cell's line. More than HEIGHT_RATIO, since it's the worst case.
 */
const SQUEEZED_HEIGHT_RATIO = 0.71;
/** On a wheel that opens, a center node's name is at most this much bigger than a middle word's. */
const CENTER_LABEL = 1.15;
/**
 * Rim spec, "Spinning": how far a closed feeling's word keeps from its cell's sides and ends, so it's clear of the floating
 * outline: of its inner line, and at the ends, by as much as any label is of its cell.
 */
const CLEAR_SIDE_PX = FLOAT_INSET_SIDE_PX + OUTLINE_PX / 2 + OUTLINE_INNER_PX;
const CLEAR_END_PX = FLOAT_INSET_RADIAL_PX + OUTLINE_INNER_PX + LABEL_PAD;
/** A height that never limits a label. */
const TALL = 1e6;
/**
 * Emoji wheel spec §1: a soft dark glow behind every emoji, so it stands off its cell (its blur a fraction of the
 * emoji's size), the same in both themes, and how far a dimmed emoji fades with its cell.
 */
export const EMOJI_GLOW = { color: 'rgba(0,0,0,.45)', blur: 0.18 } as const;
export const EMOJI_DIM_ALPHA = 0.4;
/**
 * Words fit 0.55 of their cell's height (labels.ts), room for their line; an emoji is a square about as tall as its
 * size, so it takes 0.72 (emoji wheel spec §1: emoji fill their cells), leaving room for the glow.
 */
const EMOJI_HEIGHT_RATIO = 0.72;
/**
 * Emoji wheel changes: the largest an emoji is drawn, in rem, so it follows the text size as words' cap does. Emoji
 * fill their cells up to it: on phones and laptops at rest it never decides, but a core opened on a phone (zoomed in,
 * so Happy's cell is huge) or a big screen's cores would otherwise draw an emoji several times its neighbors' size.
 */
export const EMOJI_MAX_REM = 3.5;
/** emojiRise: the face it draws, the square canvas it draws it on, and the alpha that counts as drawn. */
const RISE_FACE = '😀';
const RISE_BOX = 200;
const RISE_ALPHA = 40;
/** Label fits are reused while the box stays within this many px (pinch frames). */
const FIT_TOLERANCE = 1;

type Fit = { text: string; px: number };
interface LabelCache { w: number; h: number; min: number; max: number; result: Fit | null }

const easeOut = (t: number): number => 1 - (1 - t) ** 3;

/**
 * Emoji wheel changes: how far the emoji font draws its pictures above the middle of their line, as a share of their
 * size. The 'middle' baseline centers the font's line, and emoji fonts draw above it (on a Mac, about 6% of the size
 * in Chrome and Firefox, 5% in Safari). Read from the pixels of one face drawn on a canvas from `make`, since Firefox's measureText reports
 * less than half of it. Every emoji's picture sits in the same box, so one face gives them all. 0 when the canvas has
 * no 2D context or the face draws nothing.
 */
export function emojiRise(make: (w: number, h: number) => HTMLCanvasElement | OffscreenCanvas, font: (px: number) => string): number {
  const c = make(RISE_BOX, RISE_BOX);
  const g = c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if (!g) return 0;
  g.font = font(MEASURE_PX);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(RISE_FACE, RISE_BOX / 2, RISE_BOX / 2);
  const d = g.getImageData(0, 0, RISE_BOX, RISE_BOX).data;
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < RISE_BOX; y++) {
    for (let x = 0; x < RISE_BOX; x++) {
      if (d[(y * RISE_BOX + x) * 4 + 3]! > RISE_ALPHA) {
        if (top < 0) top = y;
        bottom = y + 1;
        break;
      }
    }
  }
  return top < 0 ? 0 : (RISE_BOX / 2 - (top + bottom) / 2) / MEASURE_PX;
}

/**
 * `sprites`: optional label bitmap cache (spec §7); every label but the opened one is blitted from it. `rise`: the
 * emoji font's, from emojiRise; the emoji wheel moves every emoji down by it. `family`: the labels' font family.
 */
export function createWheelRenderer(
  canvas: HTMLCanvasElement, layout: Layout, ctx?: CanvasRenderingContext2D, sprites?: SpriteCache, rise = 0,
  family = 'sans-serif',
): WheelRenderer {
  const g = ctx ?? canvas.getContext('2d', { alpha: false })!;
  const texts = layout.segments.map((s) => wheelCellLabel(s.node, layout.labels));
  /** Emoji wheel spec §1: emoji fill their cells, glow, and fade when dimmed. */
  const emoji = layout.labels === 'emoji';
  const riseBy = emoji ? rise : 0;
  const emojiAlpha = (lit: boolean): number => (lit ? 1 : EMOJI_DIM_ALPHA);
  /** One glow per blur, so drawing an emoji allocates nothing each frame. */
  const glows = new Map<number, Glow>();
  const glowFor = (px: number): Glow => {
    const blur = Math.max(0.5, Math.round(EMOJI_GLOW.blur * px * 2) / 2);
    let glow = glows.get(blur);
    if (glow === undefined) {
      glow = { color: EMOJI_GLOW.color, blur };
      glows.set(blur, glow);
    }
    return glow;
  };
  /** fitLabel, with an emoji's taller share of its cell. */
  const fitText: typeof fitLabel = (text, m, box, size) =>
    fitLabel(text, m, emoji ? { width: box.width, height: (box.height * EMOJI_HEIGHT_RATIO) / HEIGHT_RATIO } : box, size);
  const fonts = new Map<number, string>();
  const labelCache: (LabelCache | null)[] = layout.segments.map(() => null);
  /** The opened word's fit to its own cell (not its ring), kept apart so it never evicts its ring-size fit. */
  const ownCache: (LabelCache | null)[] = layout.segments.map(() => null);
  /** Each segment's flat bold fit (flatBold), with the regular fit it was made from. */
  const flatCache: ({ w: number; h: number; min: number; regular: Fit; result: Fit } | null)[] =
    layout.segments.map(() => null);
  const ringCache: ({ R: number; floor: number; max: number; px: number } | null)[] =
    layout.rings.map(() => null);
  const outermost = layout.rings.length - 1;
  /** Good feelings spec §1: on a wheel that opens, the narrowest each ring's cells are ever drawn, in radians. */
  const squeezed = layout.opens && layout.rings.map((ring) =>
    Math.min(...ring.segments.map((i) => layout.segments[i]!.openWidth / (ring.index === 0 ? 1 : 2))) * narrowest(layout));
  /**
   * The height (CSS px) a cell gives its word: its own. On a wheel that opens, cells grow and shrink, so words are sized
   * apart from them: an outer word by `Segment.sized`, and the inner rings' names by `ringSize` alone.
   */
  const labelHeight = (s: Segment, rMid: number): number => (layout.opens && s.ring < outermost ? TALL : s.sized * rMid);
  const win: ViewWindow = { rMin: 0, rMax: 0, full: true, from: 0, to: 0 };
  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let table: FillTable | null = null;
  let palette: Palette | null = null;
  const stats = { segmentsDrawn: 0, labelsDrawn: 0, labelFits: 0, labelsByRing: layout.rings.map(() => 0), focusRing: false, focusOutline: false, floatingOutline: false, flatT: 0, sizes: layout.rings.map(() => 0) };
  const boldFonts = new Map<number, string>();
  const regular = labelFont(family);

  const font = (px: number, bold = false): string => {
    const cache = bold ? boldFonts : fonts;
    let f = cache.get(px);
    if (f === undefined) {
      f = bold ? `800 ${px}px ${family}` : regular(px);
      cache.set(px, f);
    }
    return f;
  };
  /**
   * Known issues, round two: the system font is wider at small sizes than a scale-down from one size predicts (it adds
   * tracking for small text): about 4% at 18 px and 12% at 9 px. Every label's width is its width at 100 px scaled
   * down, plus that size's extra tracking per character, read once per size from a reference word (within about 2%,
   * 3% at worst). The opened label is measured exactly at its size (below), since its clearance is what's seen.
   */
  const widthAt100 = [new Map<string, number>(), new Map<string, number>()];
  const trackAt = [new Map<number, number>(), new Map<number, number>()];
  const at100 = (text: string, bold: boolean): number => {
    const cache = widthAt100[bold ? 1 : 0]!;
    let w = cache.get(text);
    if (w === undefined) {
      g.font = font(MEASURE_PX, bold);
      w = g.measureText(text).width;
      cache.set(text, w);
    }
    return w;
  };
  const track = (px: number, bold: boolean): number => {
    const size = Math.round(px * 4) / 4;
    const cache = trackAt[bold ? 1 : 0]!;
    let t = cache.get(size);
    if (t === undefined) {
      g.font = font(size, bold);
      t = (g.measureText(TRACK_REF).width - (at100(TRACK_REF, bold) * size) / MEASURE_PX) / TRACK_REF.length;
      cache.set(size, t);
    }
    return t;
  };
  const measure: Measure = (text, px) => (at100(text, false) * px) / MEASURE_PX + text.length * track(px, false);
  /** Known-issues spec §5: the opened label is fitted at its own weight, 800, measured exactly at each size. */
  const boldAt = new Map<string, number>();
  const measureBold: Measure = (text, px) => {
    const key = `${px}|${text}`;
    let w = boldAt.get(key);
    if (w === undefined) {
      // A long pinch fits at many sizes: start over rather than grow without end.
      if (boldAt.size >= MEASURE_CACHE_MAX) boldAt.clear();
      g.font = font(px, true);
      w = g.measureText(text).width;
      boldAt.set(key, w);
    }
    return w;
  };
  let openedFit: (LabelCache & { i: number }) | null = null;

  /** This frame, on the outer ring of a wheel that opens: the outline a spin glides, and the feeling a spin landed on. */
  let over: Edges | null = null;
  let landed: Segment | null = null;
  /** Rim spec: how much a cell has grown, 0 on the rim to 1: as far as it's open, or as much as the outline covers it. */
  const reach = (s: Segment): number =>
    s.wordAlpha === 1 || s === landed ? 1 : Math.max(s.wordAlpha, over ? overlap(over, s) / (s.end - s.start) : 0);
  /** A cell's inner edge as drawn. */
  const innerOf = (s: Segment): number => (layout.opens && s.ring === outermost ? meetAt(layout, reach(s)) : s.inner);
  /**
   * How far from the center a cell's word goes, as a share of the wheel's radius: the middle of the cell. On a wheel that
   * opens, an outer word stays in the middle of its ring while its cell grows around it, and a sensation's name makes way
   * for whichever of its feelings has grown.
   */
  const wordAt = (s: Segment): number => {
    const ring = layout.rings[s.ring]!;
    if (!layout.opens || s.ring !== outermost - 1) return (ring.inner + ring.outer) / 2;
    const slide = landed?.parent === s.index ? 1 : over ? overlap(over, s) / (over.a1 - over.a0) : 0;
    return (s.inner + Math.min(s.outer, meetAt(layout, slide))) / 2;
  };

  function sector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): void {
    g.beginPath();
    g.arc(cx, cy, r1, a0, a1);
    g.arc(cx, cy, r0, a1, a0, true);
    g.closePath();
  }

  function fitted(i: number, w: number, h: number, min: number, max: number, cache = labelCache): LabelCache['result'] {
    const c = cache[i];
    if (c && Math.abs(c.w - w) <= FIT_TOLERANCE && Math.abs(c.h - h) <= FIT_TOLERANCE && c.min === min && c.max === max) {
      return c.result;
    }
    stats.labelFits++;
    const result = fitText(texts[i]!, measure, { width: w, height: h }, { min, max });
    cache[i] = { w, h, min, max, result };
    return result;
  }

  /**
   * Spin preview spec §2.2: a label drawn bold in its flat cell, never bigger than its regular fit. When the regular
   * size still fits at bold it's kept, so a word with room doesn't change as it passes the middle; only the tightest
   * words shrink.
   */
  function flatBold(i: number, w: number, h: number, regular: Fit, min: number): Fit {
    const c = flatCache[i];
    if (c && c.regular === regular && Math.abs(c.w - w) <= FIT_TOLERANCE && Math.abs(c.h - h) <= FIT_TOLERANCE && c.min === min) {
      return c.result;
    }
    const result = measureBold(regular.text, regular.px) <= w
      ? regular
      : fitText(texts[i]!, measureBold, { width: w, height: h }, { min, max: regular.px }) ?? regular;
    flatCache[i] = { w, h, min, regular, result };
    return result;
  }

  /**
   * Good feelings spec §1: the most a ring's labels may be on a wheel that opens, besides what their box holds. An outer
   * word is never bigger than a middle one. A middle word is the size its cell gave it before the ring opened (`Opens`),
   * and a center node's name a little bigger. Every name fits its cell however squeezed.
   */
  function opensSize(ringIndex: number, R: number, floor: number, max: number): number {
    if (ringIndex === outermost) return ringSize(ringIndex - 1, R, floor, max);
    const { inner, outer, segments } = layout.rings[ringIndex]!;
    const fits = SQUEEZED_HEIGHT_RATIO * squeezed![ringIndex]! * ((inner + outer) / 2) * R;
    if (ringIndex < outermost - 1) return Math.min(fits, CENTER_LABEL * ringSize(ringIndex + 1, R, floor, max));
    const was = layout.opens!.rings[ringIndex]!;
    const narrow = Math.min(...segments.map((i) => layout.segments[i]!.sized));
    return Math.min(fits, HEIGHT_RATIO * narrow * ((was.inner + was.outer) / 2) * R);
  }

  /**
   * Even labels spec §1 (Lucas, 2026-11-27): every label in a ring is drawn at one size, the biggest that every label
   * in the ring fits at, so no cell's text looks emphasized. Worked out over the whole ring, not just what's on screen,
   * so turning the wheel never changes it; on the 0.5 px grid, so each label fits at exactly that size.
   */
  function ringSize(ringIndex: number, R: number, floor: number, max: number): number {
    const c = ringCache[ringIndex];
    // Reused only while the wheel is as big or a little bigger, so the label that set the size still fits at it.
    if (c && R >= c.R && R - c.R <= FIT_TOLERANCE && c.floor === floor && c.max === max) return c.px;
    const ring = layout.rings[ringIndex]!;
    const rMid = ((ring.inner + ring.outer) / 2) * R;
    const boxLen = (ring.outer - ring.inner) * R - 2 * LABEL_PAD;
    let px = max;
    if (layout.opens) px = Math.min(px, opensSize(ringIndex, R, floor, max));
    for (const i of ring.segments) {
      const s = layout.segments[i]!;
      const fit = fitText(texts[i]!, measure, { width: boxLen, height: labelHeight(s, rMid) }, { min: floor, max });
      if (fit) px = Math.min(px, fit.px);
    }
    px = Math.max(Math.floor(px * 2) / 2, floor);
    ringCache[ringIndex] = { R, floor, max, px };
    return px;
  }

  /**
   * Known-issues spec §5: the opened label, at bold, inside the lifted cell's box, grown up to LIFT_LABEL× its unopened
   * size `fit` and never below it. When even the unopened size doesn't fit, it's drawn at that size.
   */
  function openedLabel(i: number, w: number, h: number, fit: Fit): Fit {
    const min = fit.px;
    const max = fit.px * LIFT_LABEL;
    const c = openedFit;
    if (c && c.i === i && Math.abs(c.w - w) <= FIT_TOLERANCE && Math.abs(c.h - h) <= FIT_TOLERANCE && c.min === min && c.max === max) {
      return c.result ?? fit;
    }
    const result = fitText(texts[i]!, measureBold, { width: w, height: h }, { min, max });
    openedFit = { i, w, h, min, max, result };
    return result ?? fit;
  }

  /**
   * Rim spec, "Spinning": an outer word on a wheel that opens, as big as fits inside the outline while its cell is closed,
   * and growing to its own size, `own`, as the cell widens.
   */
  function growing(s: Segment, own: Fit, R: number, floor: number): Fit {
    if (s.wordAlpha === 1) return own;
    const { inner, outer } = layout.rings[s.ring]!;
    // Its cell doubles as it opens, so this is the height it had closed.
    const closed = ((s.end - s.start) / (1 + s.wordAlpha)) * ((inner + outer) / 2) * R;
    const max = Math.max(Math.floor(Math.min(own.px, closed - 2 * CLEAR_SIDE_PX) * 2) / 2, floor);
    const from = fitText(own.text, measureBold, { width: (outer - inner) * R - 2 * CLEAR_END_PX, height: TALL }, { min: floor, max }) ?? own;
    return { text: own.text, px: Math.floor((from.px + (own.px - from.px) * s.wordAlpha) * 4) / 4 };
  }

  /** `alpha`: an emoji's fade (emoji wheel spec §1); words fade by their color instead. */
  function drawLabel(text: string, px: number, bold: boolean, x: number, y: number, angle: number, scale: number, color: string, alpha = 1): void {
    const rot = labelRotation(angle);
    // Emoji wheel spec §1: every emoji glows, except in forced colors, where a gray shadow isn't a system color.
    const glow = emoji && !palette?.forced ? glowFor(px) : undefined;
    if (emoji) {
      // Centered on its picture, not its line: moved down the label's own "down", which turns with it.
      const off = riseBy * px * scale;
      x -= Math.sin(rot) * off;
      y += Math.cos(rot) * off;
    }
    g.globalAlpha = alpha;
    // Forced colors draw live: system colors must resolve on the page canvas, and stay current on theme change.
    if (sprites && !bold && !palette?.forced) {
      sprites.draw(g, text, px, color, x, y, rot, glow);
      g.globalAlpha = 1;
      stats.labelsDrawn++;
      return;
    }
    const cos = Math.cos(rot) * scale;
    const sin = Math.sin(rot) * scale;
    g.setTransform(dpr * cos, dpr * sin, -dpr * sin, dpr * cos, dpr * x, dpr * y);
    g.fillStyle = color;
    g.font = font(px, bold);
    if (glow) {
      // Shadow blur is in device px, untouched by the transform.
      g.shadowColor = glow.color;
      g.shadowBlur = glow.blur * dpr * scale;
      g.shadowOffsetY = 0;
    }
    g.fillText(text, 0, 0);
    if (glow) clearShadow();
    g.globalAlpha = 1;
    stats.labelsDrawn++;
  }

  /**
   * The outer edge of the cells the floating outline is over. On a wheel that opens, closed sensations are longer than an
   * open one, so between the two it's part of the way, by how much it covers of each.
   */
  function outlineEnd(ring: Ring, e: Edges): number {
    if (!layout.opens || ring.index !== outermost - 1) return ring.outer;
    let covered = 0;
    let sum = 0;
    for (const i of ring.segments) {
      const s = layout.segments[i]!;
      const by = overlap(e, s);
      covered += by;
      sum += by * s.outer;
    }
    return covered > 0 ? sum / covered : ring.outer;
  }

  /** The one drop shadow, at `scale` of its blur and offset. */
  function setShadow(scale: number): void {
    g.shadowColor = SHADOW.color;
    g.shadowBlur = SHADOW.blur * scale;
    g.shadowOffsetY = SHADOW.offsetY * scale;
  }

  function clearShadow(): void {
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    g.shadowColor = 'transparent';
  }

  /**
   * Two-tone outline: ink on the edge, a gap-colored line just inside it. The line sits a fixed distance inside
   * every edge (spec v1.2 §4.4): each arc gets its own angular inset, distance / radius, so the sides stay
   * parallel to the cell's on every ring.
   */
  function outline(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, ink: string, gap: string, shadow = false): void {
    sector(cx, cy, r0, r1, a0, a1);
    g.lineWidth = OUTLINE_PX;
    g.strokeStyle = ink;
    if (shadow) setShadow(1);
    g.stroke();
    if (shadow) clearShadow();
    const inset = OUTLINE_PX / 2 + OUTLINE_INNER_PX / 2;
    const rIn = r0 + inset;
    const rOut = r1 - inset;
    if (rOut <= rIn) return;
    const daOut = inset / rOut;
    const daIn = inset / Math.max(rIn, 1);
    // Too narrow for the inner line at its inner arc: skip it rather than draw it crossed over.
    if (a1 - a0 <= 2 * daIn) return;
    g.beginPath();
    g.arc(cx, cy, rOut, a0 + daOut, a1 - daOut);
    g.arc(cx, cy, rIn, a1 - daIn, a0 + daIn, true);
    g.closePath();
    g.lineWidth = OUTLINE_INNER_PX;
    g.strokeStyle = gap;
    g.stroke();
  }

  return {
    stats,
    resize(w, h, ratio) {
      cssW = w;
      cssH = h;
      dpr = ratio;
      sprites?.setScale(ratio);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    },
    setColors(t, p) {
      table = t;
      palette = p;
    },
    draw(f) {
      stats.segmentsDrawn = 0;
      stats.labelsDrawn = 0;
      stats.labelFits = 0;
      stats.labelsByRing.fill(0);
      stats.focusRing = false;
      stats.focusOutline = false;
      stats.floatingOutline = false;
      stats.flatT = 0;
      stats.sizes.fill(0);
      if (!table || !palette) return;
      const { cam, vp } = f;
      const R = vp.radius * cam.scale;
      const k = f.remPx / 16;
      // Labels are the look of the wheel, so they never disappear (known issues, round two). Each is one line,
      // shrinking as far as its cell needs (one-line labels spec, 2026-12-02), so a label's size follows its cell and
      // never the app's mode; the 1 px floor only lets the fitting loop end. Every label in a ring shares one size
      // (ringSize).
      const floor = 1 * k;
      // Quantised so pinch frames keep reusing label fits. Emoji fill their cells up to EMOJI_MAX_REM (emoji wheel
      // spec §1, and its changes): an emoji's size follows its cell's height, so a pinch refits its 69 cells, which is
      // cheap.
      const maxPx = emoji ? EMOJI_MAX_REM * f.remPx : Math.floor(Math.min(Math.max(16 * k * cam.scale, 16 * k), 24 * k) * 2) / 2;
      const lifted = f.opened ? f.selected : null;
      // Spin preview spec §2: while a turn will open another word, the word at 3 o'clock gets the outline and a bold label.
      const preview = lifted !== null ? f.preview ?? null : null;
      const previewSeg = preview && preview.segment !== lifted ? preview.segment : null;
      const flatT = lifted !== null ? Math.min(Math.max(f.flatT ?? 0, 0), 1) : 0;
      stats.flatT = flatT;
      const outer = (i: number): boolean => layout.opens !== undefined && layout.segments[i]!.ring === outermost;
      over = preview && outer(preview.segment) ? preview.edges : null;
      landed = f.landed && lifted !== null && outer(lifted) ? layout.segments[lifted]! : null;
      const bold: { text: string; px: number; x: number; y: number; angle: number; color: string; ring: number; alpha: number }[] = [];
      viewWindow(cam, vp, win);

      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalAlpha = 1;
      g.fillStyle = palette.bg;
      g.fillRect(0, 0, cssW, cssH);
      g.lineWidth = f.moreContrast ? GAP_PX_MORE : GAP_PX;
      g.strokeStyle = palette.gap;
      g.lineJoin = 'round';

      for (const s of layout.segments) {
        if (s.index === lifted || !inWindow(s, win)) continue;
        const a0 = s.start + cam.rotation;
        const a1 = s.end + cam.rotation;
        sector(cam.cx, cam.cy, innerOf(s) * R, s.outer * R, a0, a1);
        const now = f.lit[s.index] === 1;
        const before = f.prevLit[s.index] === 1;
        if (now === before || f.fadeT >= 1) {
          g.fillStyle = table.fill(s.hue, s.ring, now);
          g.fill();
        } else {
          g.fillStyle = table.fill(s.hue, s.ring, before);
          g.fill();
          g.globalAlpha = f.fadeT;
          g.fillStyle = table.fill(s.hue, s.ring, now);
          g.fill();
          g.globalAlpha = 1;
        }
        g.stroke();
        stats.segmentsDrawn++;
      }

      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (const s of layout.segments) {
        const ring = layout.rings[s.ring]!;
        if (s.index === lifted || !inWindow(s, win)) continue;
        // Sized by its ring, not its cell as it's drawn, so nothing is fitted again as cells open and close.
        const rMid = ((ring.inner + ring.outer) / 2) * R;
        const at = wordAt(s) * R;
        const angle = s.mid + cam.rotation;
        const x = cam.cx + at * Math.cos(angle);
        const y = cam.cy + at * Math.sin(angle);
        if (x < -rMid || y < -rMid || x > cssW + rMid || y > cssH + rMid) continue;
        const boxLen = (ring.outer - ring.inner) * R - 2 * LABEL_PAD;
        const size = ringSize(s.ring, R, floor, maxPx);
        stats.sizes[s.ring] = size;
        const fit = fitted(s.index, boxLen, labelHeight(s, rMid), floor, size);
        if (!fit) continue;
        const lit = f.fadeT >= 0.5 ? f.lit[s.index] === 1 : f.prevLit[s.index] === 1;
        // An emoji fades across the fade, as its cell's fill does.
        const alpha = emoji ? emojiAlpha(f.prevLit[s.index] === 1) + (emojiAlpha(f.lit[s.index] === 1) - emojiAlpha(f.prevLit[s.index] === 1)) * Math.min(Math.max(f.fadeT, 0), 1) : 1;
        const shown = reach(s);
        // A closed feeling has no word. It's fitted all the same, so opening its sensation fits nothing.
        if (shown === 0) continue;
        if (s.index === previewSeg || shown > s.wordAlpha) {
          // Drawn after the opened word, so nothing covers it. A closed feeling's word fades in as the outline reaches it,
          // so you can see what a spin will open.
          const b = growing(s, flatBold(s.index, boxLen, labelHeight(s, rMid), fit, floor), R, floor);
          bold.push({ text: b.text, px: b.px, x, y, angle, color: table.label(s.hue, s.ring, lit), ring: s.ring, alpha: alpha * shown });
          continue;
        }
        drawLabel(fit.text, fit.px, false, x, y, angle, 1, table.label(s.hue, s.ring, lit), alpha * s.wordAlpha);
        stats.labelsByRing[s.ring]!++;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (f.keyboardFocus && f.selected === null) {
        g.beginPath();
        g.arc(cam.cx, cam.cy, R * layout.rings[layout.rings.length - 1]!.outer + FOCUS_GAP_PX + FOCUS_RING_PX / 2, 0, TAU);
        g.lineWidth = FOCUS_RING_PX;
        g.strokeStyle = palette.focus;
        g.stroke();
        stats.focusRing = true;
      }

      if (f.selected === null) return;
      const s = layout.segments[f.selected]!;
      const ring = layout.rings[s.ring]!;
      // Keyboard focus on the selected word: its outline takes the focus color, as the app's other controls' rings do.
      const ink = f.keyboardFocus ? palette.focus : palette.outline;
      const rMid = ((ring.inner + ring.outer) / 2) * R;
      const at = wordAt(s) * R;
      const a0 = s.start + cam.rotation;
      const a1 = s.end + cam.rotation;
      const angle = s.mid + cam.rotation;
      const shown = inWindow(s, win);
      if (shown || preview) stats.focusOutline = f.keyboardFocus;

      if (shown && !f.opened) {
        // Spec v2.2 §6: a selected word is outlined, with no chevron.
        outline(cam.cx, cam.cy, s.inner * R, s.outer * R, a0, a1, ink, palette.gap);
        return;
      }

      if (shown) {
        // Opened: lifted past its ring, with one shadow, pulsing in about its center. Spin preview spec §2.1: while a
        // turn previews another word, all three ease away with flatT, so it lies flat in its ring.
        const u = 1 - flatT;
        const r0 = Math.max(0, innerOf(s) * R - LIFT_RADIAL_PX * u);
        const r1 = s.outer * R + LIFT_RADIAL_PX * u;
        // How far it widens on each side, in radians, lifted by `u` and fully.
        const fullSide = LIFT_SIDE_PX / Math.max(rMid, 1);
        const side = fullSide * u;
        const pulse = PULSE_FROM + (1 - PULSE_FROM) * easeOut(Math.min(Math.max(f.pulseT, 0), 1));
        const p = flatT === 0 ? pulse : 1 + (pulse - 1) * u;
        const x = cam.cx + at * Math.cos(angle);
        const y = cam.cy + at * Math.sin(angle);
        g.setTransform(dpr * p, 0, 0, dpr * p, dpr * (x - p * x), dpr * (y - p * y));
        sector(cam.cx, cam.cy, r0, r1, a0 - side, a1 + side);
        setShadow(u);
        g.fillStyle = table.fill(s.hue, s.ring, true);
        g.fill();
        clearShadow();
        // Spin preview spec §2.2: the outline floats off to the word at 3 o'clock. Without it, the word gets the gap
        // lines every other cell has: its fill covers half of its neighbors' lines, so its edges would look thin.
        if (!preview) outline(cam.cx, cam.cy, r0, r1, a0 - side, a1 + side, ink, palette.gap);
        else {
          g.lineWidth = f.moreContrast ? GAP_PX_MORE : GAP_PX;
          g.strokeStyle = palette.gap;
          g.stroke();
        }
        // The opened word is sized to its own cell, not its ring, so it stands out (Lucas, 2026-11-27): with an area
        // opened, the ring's size is set by its tightest label ("Throat/mouth"), far smaller than what "Chest" fits.
        const boxLen = (ring.outer - ring.inner) * R - 2 * LABEL_PAD;
        const h = s.sized * rMid;
        const fit = fitted(s.index, boxLen, h, floor, maxPx, ownCache);
        if (fit) {
          // Round two: as clear of the outline (its inner half is inside the cell) as an unopened label is of its cell.
          // Fitted to the fully lifted cell at its ring's depth, so neither easing the lift nor opening refits it.
          const deep = ring.outer * R + LIFT_RADIAL_PX - Math.max(0, ring.inner * R - LIFT_RADIAL_PX);
          let label = openedLabel(s.index, deep - 2 * (LABEL_PAD + OUTLINE_INNER_PX), (s.sized + 2 * fullSide) * rMid, fit);
          if (flatT > 0) {
            // Flat, it's at its ring's size in bold, fitted to its own cell (spin preview spec §2.1).
            const flatH = labelHeight(s, rMid);
            const ringFit = fitted(s.index, boxLen, flatH, floor, ringSize(s.ring, R, floor, maxPx));
            if (ringFit) {
              const flat = flatBold(s.index, boxLen, flatH, ringFit, floor);
              // A label is never drawn larger than it was fitted at: the opened label shrinks to the flat size over the
              // first half of the ease, then the flat fit takes over at its own size. Quantized, so the font cache stays
              // small.
              label = flatT >= 0.5
                ? flat
                : { text: label.text, px: Math.min(label.px, Math.round((label.px + (flat.px - label.px) * flatT * 2) * 4) / 4) };
            }
          }
          label = growing(s, label, R, floor);
          const shownBy = reach(s);
          if (shownBy > 0) {
            drawLabel(label.text, label.px, true, x, y, angle, p, table.label(s.hue, s.ring, true), shownBy);
            stats.labelsByRing[s.ring]!++;
          }
        }
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      for (const b of bold) {
        drawLabel(b.text, b.px, true, b.x, b.y, b.angle, 1, b.color, b.alpha);
        stats.labelsByRing[b.ring]!++;
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (preview) {
        // Spin preview spec §2.2: today's outline, a little inside the cell's edges, with a shadow so it reads as
        // floating; none in forced colors (spec §3), where a gray shadow isn't a system color.
        const inset = FLOAT_INSET_SIDE_PX / Math.max(rMid, 1);
        outline(cam.cx, cam.cy, ring.inner * R + FLOAT_INSET_RADIAL_PX, outlineEnd(ring, preview.edges) * R - FLOAT_INSET_RADIAL_PX,
          preview.edges.a0 + cam.rotation + inset, preview.edges.a1 + cam.rotation - inset, ink, palette.gap, !palette.forced);
        stats.floatingOutline = true;
      }
    },
  };
}
