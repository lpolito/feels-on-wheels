import { beforeAll, describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import { label, nodeLabel, setLocale, wheelCellLabel } from '../../src/i18n';
import { buildLayout, homes, litMask } from '../../src/model/layout';
import { createUnfold, narrowest } from '../../src/model/unfold';
import { overviewCamera, ringFocusCamera, sharedSizes, wheelCamera } from '../../src/camera';
import { buildFillTable, type Palette } from '../../src/render/colors';
import { createWheelRenderer, EMOJI_DIM_ALPHA, EMOJI_GLOW, EMOJI_MAX_REM, emojiRise, LABEL_PAD, labelFont, type Frame } from '../../src/render/wheel';
import { drawWidthOf, type Camera, type Viewport } from '../../src/model/geometry';
import { FLOAT_INSET_RADIAL_PX, FLOAT_INSET_SIDE_PX, LIFT_RADIAL_PX, OUTLINE_INNER_PX, OUTLINE_OUTSIDE_PX, OUTLINE_PX } from '../../src/render/selection';

const { wheel, locale } = loadData();
const SHARED = sharedSizes(loadData().wheels);
const layout = buildLayout(wheel);
beforeAll(() => setLocale(locale));

const palette: Palette = {
  bg: '#ffffff', fg: '#111111', gap: '#ffffff', focus: '#1a5fd0', outline: '#1c1b1f', surface: '#f6f5f8',
  hues: { happy: '#d9730d', angry: '#c62835', love: '#c2257f', sad: '#3b3470', bad: '#005a69', scared: '#3e7b5e' },
};
const table = buildFillTable(palette, 3, 'light');

type Arc = { r: number; a0: number; a1: number };
/** One stroke call: its style, width and the arcs in its path. */
type StrokeRec = { style: string; lineWidth: number; arcs: Arc[] };

interface Rec {
  fills: string[]; strokes: string[]; texts: string[]; fonts: string[]; shadowSets: number;
  strokeLog: StrokeRec[];
  /** Each straight line stroked, as its points. */
  lines: [number, number][][];
  /** One fill call: its style, the arcs in its path, and how many words were drawn before it. */
  fillLog: { style: string; arcs: Arc[]; texts: number }[];
  /** The transform's translation (e, f) at each fillText. */
  textAt: { text: string; e: number; f: number }[];
  /** globalAlpha and the shadow at each fillText. */
  alphaAt: number[];
  shadowAt: { blur: number; color: string }[];
  /** What each word's drawing was kept inside (clip), or null. */
  clipAt: (Arc[] | null)[];
}

/**
 * The fake font's width. Like the app's system font: bold (800) is about 5% wider than the regular 600, and text under
 * 20 px is about 6% wider than a straight scale-down predicts (its optical size for small text).
 */
function fakeWidth(text: string, font: string): number {
  const px = Number(/([\d.]+)px/.exec(font)![1]);
  return text.length * px * 0.6 * (font.startsWith('800 ') ? 1.05 : 1) * (px < 20 ? 1.06 : 1);
}

function fakeCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; rec: Rec } {
  const rec: Rec = { fills: [], strokes: [], texts: [], fonts: [], shadowSets: 0, strokeLog: [], lines: [], fillLog: [], textAt: [], alphaAt: [], shadowAt: [], clipAt: [] };
  const state = {
    fillStyle: '', strokeStyle: '', font: '10px sans-serif', globalAlpha: 1, lineWidth: 1, textAlign: 'start', textBaseline: 'alphabetic',
    lineJoin: 'miter', lineCap: 'butt', shadowBlur: 0, shadowColor: 'transparent', shadowOffsetX: 0, shadowOffsetY: 0,
  };
  const noop = () => {};
  let path: Arc[] = [];
  let points: [number, number][] = [];
  let tf = { e: 0, f: 0 };
  let clip: Arc[] | null = null;
  const clips: (Arc[] | null)[] = [];
  const ctx = {
    ...Object.fromEntries(['closePath', 'clearRect', 'fillRect'].map((k) => [k, noop])),
    beginPath: () => { path = []; points = []; },
    moveTo: (x: number, y: number) => { points.push([x, y]); },
    lineTo: (x: number, y: number) => { points.push([x, y]); },
    arc: (_x: number, _y: number, r: number, a0: number, a1: number) => { path.push({ r, a0, a1 }); },
    setTransform: (_a: number, _b: number, _c: number, _d: number, e: number, f: number) => { tf = { e, f }; },
    save: () => { clips.push(clip); },
    restore: () => { clip = clips.pop()!; },
    clip: () => { clip = path.slice(); },
    fill: () => {
      rec.fills.push(state.fillStyle);
      rec.fillLog.push({ style: state.fillStyle, arcs: path.slice(), texts: rec.texts.length });
    },
    stroke: () => {
      rec.strokes.push(state.strokeStyle);
      rec.strokeLog.push({ style: state.strokeStyle, lineWidth: state.lineWidth, arcs: path.slice() });
      if (points.length > 0) rec.lines.push(points.slice());
    },
    fillText: (t: string) => {
      rec.texts.push(t); rec.fonts.push(state.font); rec.textAt.push({ text: t, ...tf });
      rec.alphaAt.push(state.globalAlpha); rec.shadowAt.push({ blur: state.shadowBlur, color: state.shadowColor });
      rec.clipAt.push(clip);
    },
    measureText: (t: string) => ({ width: fakeWidth(t, state.font) }),
  } as Record<string, unknown>;
  for (const k of Object.keys(state) as (keyof typeof state)[]) {
    Object.defineProperty(ctx, k, {
      get: () => state[k],
      set: (v) => {
        if (k === 'shadowBlur' && v > 0) rec.shadowSets++;
        (state as Record<string, unknown>)[k] = v;
      },
    });
  }
  const canvas = { width: 0, height: 0 } as HTMLCanvasElement;
  return { canvas, ctx: ctx as unknown as CanvasRenderingContext2D, rec };
}

function frame(vp: Viewport, overrides: Partial<Frame> = {}): Frame {
  const all = litMask(layout, null);
  return {
    cam: overviewCamera(vp, 0), vp, lit: all, prevLit: all, fadeT: 1,
    selected: null, opened: false, pulseT: 1, remPx: 16, keyboardFocus: false, ...overrides,
  };
}

const desk: Viewport = { width: 1000, height: 1000, radius: 492 };

describe('label sizes by ring', () => {
  const bodyWheel = loadData().wheels.find((w) => w.id === 'body')!;
  const body = buildLayout(bodyWheel);
  const bodyPalette: Palette = {
    ...palette,
    hues: { ...palette.hues, head: '#7a243b', throat: '#387078', shoulders: '#5c4221', hands: '#546286', chest: '#7d7413', stomach: '#0179a3', 'whole-body': '#7d3b75', urges: '#775064' },
  };
  const bodyTable = buildFillTable(bodyPalette, 3, 'light');
  const phone: Viewport = { width: 393, height: 851, radius: 188.5 };
  const pxOf = (font: string) => Number(/([\d.]+)px/.exec(font)![1]);

  test.each([320, 360, 375, 393, 412, 430])('opened labels stay 6 px clear of their outline at bold, and never shrink (core and middle rings, both wheels, %i px wide)', (width) => {
    const vp: Viewport = { width, height: 600, radius: width / 2 - 8 };
    const o = { remPx: 16, portrait: true, rest: 'half' as const, openedY: null, sideCoreWidth: SHARED.coreWidth };
    const CLEAR = 6 + 2; // 6 px clear of the outline, whose inner half is 2 px inside the lifted cell
    for (const [l, tbl, pal] of [[layout, table, palette], [body, bodyTable, bodyPalette]] as const) {
      for (const ringIndex of [0, 1]) {
        const ring = l.rings[ringIndex]!;
        const drawn = (i: number, opened: boolean) => {
          const { canvas, ctx, rec } = fakeCanvas();
          const r = createWheelRenderer(canvas, l, ctx);
          r.setColors(tbl, pal);
          r.resize(vp.width, vp.height, 1);
          const cam = ringFocusCamera(l, ringIndex, vp, -l.segments[i]!.mid, o);
          const lit = litMask(l, i);
          r.draw({ cam, vp, lit, prevLit: lit, fadeT: 1, selected: i, opened, pulseT: 1, remPx: 16, keyboardFocus: false });
          return { rec, R: vp.radius * cam.scale };
        };
        for (const i of ring.segments) {
          const s = l.segments[i]!;
          const text = wheelCellLabel(s.node);
          const before = drawn(i, false).rec;
          const unopened = Math.max(...before.texts.flatMap((t, k) => (t === text && before.fonts[k]!.startsWith('600 ') ? [pxOf(before.fonts[k]!)] : [])));
          const { rec, R } = drawn(i, true);
          const opened = rec.texts.flatMap((t, k) => (rec.fonts[k]!.startsWith('800 ') ? [{ text: t, px: pxOf(rec.fonts[k]!) }] : []));
          const name = `${l.wheelId} ${s.path}`;
          expect(opened.length, name).toBeGreaterThan(0);
          for (const line of opened) expect(line.px, name).toBeGreaterThanOrEqual(unopened - 1e-9);
          // An opened sensation isn't lifted out over its feelings.
          const lift = l.opens && ringIndex === 1 ? LIFT_RADIAL_PX : 2 * LIFT_RADIAL_PX;
          const box = (ring.outer - ring.inner) * R + lift - 2 * CLEAR;
          const fits = opened.every((x) => fakeWidth(x.text, `800 ${x.px}px`) <= box + 1e-6);
          // The longest name. Bold is wider here than in real fonts, where it fits at every width.
          if (width === 393 && s.path === 'shoulders/weight-on-shoulders') expect(fits, 'Weight on shoulders fits its lifted cell').toBe(true);
          // It fits, unless it can't even at its unopened size: then it's drawn at exactly that size.
          if (!fits) for (const line of opened) expect(line.px, `${name} falls back to its unopened size`).toBeCloseTo(unopened, 9);
        }
      }
    }
  });

  /** Each ring's distinct label sizes in one draw: drawn 600-weight labels mapped to their ring. */
  function sizesByRing(l: typeof layout, rec: Rec): Map<number, Set<number>> {
    const ringsOf = new Map<string, Set<number>>();
    for (const s of l.segments) {
      const t = wheelCellLabel(s.node);
      (ringsOf.get(t) ?? ringsOf.set(t, new Set()).get(t)!).add(s.ring);
    }
    const out = new Map<number, Set<number>>();
    rec.texts.forEach((t, k) => {
      const rings = ringsOf.get(t);
      if (!rings || rings.size !== 1 || !rec.fonts[k]!.startsWith('600 ')) return;
      const ring = [...rings][0]!;
      (out.get(ring) ?? out.set(ring, new Set()).get(ring)!).add(pxOf(rec.fonts[k]!));
    });
    return out;
  }

  test('every label in a ring is drawn at one size, on both wheels (even labels and drag spec §1)', () => {
    for (const [l, tbl, pal] of [[layout, table, palette], [body, bodyTable, bodyPalette]] as const) {
      const { canvas, ctx, rec } = fakeCanvas();
      const r = createWheelRenderer(canvas, l, ctx);
      r.setColors(tbl, pal);
      r.resize(phone.width, phone.height, 1);
      const all = litMask(l, null);
      r.draw({ ...frame(phone), lit: all, prevLit: all });
      const sizes = sizesByRing(l, rec);
      // At rest the body wheel's outer ring has no words.
      expect(sizes.size, l.wheelId).toBe(l.opens ? 2 : l.rings.length);
      for (const [ring, px] of sizes) expect([...px], `${l.wheelId} ring ${ring}`).toHaveLength(1);
    }
  });

  test('turning the wheel never changes a ring\'s label size (even labels and drag spec §1)', () => {
    const vp: Viewport = { width: 393, height: 600, radius: 188.5 };
    const o = { remPx: 16, portrait: true, rest: 'half' as const, openedY: null, sideCoreWidth: SHARED.coreWidth };
    const at = (path: string) => {
      const { canvas, ctx, rec } = fakeCanvas();
      const r = createWheelRenderer(canvas, layout, ctx);
      r.setColors(table, palette);
      r.resize(vp.width, vp.height, 1);
      const i = layout.byPath.get(path)!;
      const all = litMask(layout, null);
      r.draw({ cam: ringFocusCamera(layout, 1, vp, -layout.segments[i]!.mid, o), vp, lit: all, prevLit: all, fadeT: 1, selected: null, opened: false, pulseT: 1, remPx: 16, keyboardFocus: false });
      return new Map([...sizesByRing(layout, rec)].map(([ring, px]) => [ring, [...px].sort()]));
    };
    const a = at('scared/anxious');
    const b = at('sad/hurt');
    const both = [...a.keys()].filter((ring) => b.has(ring));
    expect(both.length).toBeGreaterThanOrEqual(2);
    for (const ring of both) expect(a.get(ring), `ring ${ring}`).toEqual(b.get(ring));
  });

  test('the opened word\'s label is sized to its own cell, not its ring (Lucas, 2026-11-27)', () => {
    const vp: Viewport = { width: 393, height: 650, radius: 188.5 };
    const o = { remPx: 16, portrait: true, rest: 'half' as const, openedY: null, sideCoreWidth: SHARED.coreWidth };
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, body, ctx);
    r.setColors(bodyTable, bodyPalette);
    r.resize(vp.width, vp.height, 1);
    const chest = body.byPath.get('chest')!;
    const lit = litMask(body, chest);
    r.draw({ cam: ringFocusCamera(body, 0, vp, -body.segments[chest]!.mid, o), vp, lit, prevLit: lit, fadeT: 1, selected: chest, opened: true, pulseT: 1, remPx: 16, keyboardFocus: false });
    const opened = rec.texts.flatMap((t, k) => (t === 'Chest' && rec.fonts[k]!.startsWith('800 ') ? [pxOf(rec.fonts[k]!)] : []));
    const areas = [...sizesByRing(body, rec).get(0)!];
    expect(areas).toHaveLength(1);
    expect(opened).toHaveLength(1);
    expect(opened[0]!).toBeGreaterThan(1.5 * areas[0]!);
  });

  /** The body wheel drawn at `cam`; `opened`: that segment is selected and opened. */
  function drawBody(vp: Viewport, cam: Camera, opened: number | null = null): Rec {
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, body, ctx);
    r.setColors(bodyTable, bodyPalette);
    r.resize(vp.width, vp.height, 1);
    const lit = litMask(body, opened);
    r.draw({ cam, vp, lit, prevLit: lit, fadeT: 1, selected: opened, opened: opened !== null, pulseT: 1, remPx: 16, keyboardFocus: false });
    return rec;
  }
  /** Every cell's whole label (read in a test, once the locale is set). */
  const wholeLabels = () => new Set(body.segments.map((s) => wheelCellLabel(s.node)));

  test('labels never wrap: on the body wheel at rest on a phone, every drawn label is a whole cell label (one-line labels spec)', () => {
    const vp: Viewport = { width: 393, height: 650, radius: 188.5 };
    const rec = drawBody(vp, overviewCamera(vp, 0));
    const whole = wholeLabels();
    for (const t of rec.texts) expect(whole.has(t), t).toBe(true);
    expect(rec.texts).toContain(wheelCellLabel(body.segments[body.byPath.get('throat')!]!.node));
  });

  test('opening a word: as the camera zooms in, labels stay one line and only grow (labels jump while a word opens)', () => {
    const vp: Viewport = { width: 393, height: 650, radius: 188.5 };
    const whole = body.byPath.get('whole-body')!;
    const to = ringFocusCamera(body, 0, vp, -body.segments[whole]!.mid, { remPx: 16, portrait: true, rest: 'half' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
    const from = overviewCamera(vp, to.rotation);
    const all = wholeLabels();
    let last = 0;
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const lerp = (a: number, b: number) => a + (b - a) * t;
      const cam = { ...to, cx: lerp(from.cx, to.cx), cy: lerp(from.cy, to.cy), scale: lerp(from.scale, to.scale) };
      const rec = drawBody(vp, cam);
      for (const txt of rec.texts) expect(all.has(txt), `t ${t}: ${txt}`).toBe(true);
      const px = [...(sizesByRing(body, rec).get(0) ?? [])];
      expect(px, `t ${t}`).toHaveLength(1);
      expect(px[0]!, `t ${t}`).toBeGreaterThanOrEqual(last);
      last = px[0]!;
    }
  });

  test('the opened word stays one line and only grows as the camera zooms in', () => {
    const vp: Viewport = { width: 393, height: 650, radius: 188.5 };
    const throat = body.byPath.get('throat')!;
    const text = wheelCellLabel(body.segments[throat]!.node);
    const to = ringFocusCamera(body, 0, vp, -body.segments[throat]!.mid, { remPx: 16, portrait: true, rest: 'half' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
    const from = overviewCamera(vp, to.rotation);
    let last = 0;
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      const lerp = (a: number, b: number) => a + (b - a) * t;
      const rec = drawBody(vp, { ...to, cx: lerp(from.cx, to.cx), cy: lerp(from.cy, to.cy), scale: lerp(from.scale, to.scale) }, throat);
      const bold = rec.texts.flatMap((x, i) => (rec.fonts[i]!.startsWith('800 ') ? [{ x, px: pxOf(rec.fonts[i]!) }] : []));
      expect(bold.map((b) => b.x), `t ${t}`).toEqual([text]);
      expect(bold[0]!.px, `t ${t}`).toBeGreaterThanOrEqual(last);
      last = bold[0]!.px;
    }
  });

  test('a body outer cell is filled with its own ring\'s shade, like the feelings wheel (rework changes)', () => {
    const homed = buildLayout(bodyWheel, homes(layout));
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, homed, ctx);
    r.setColors(bodyTable, bodyPalette);
    r.resize(1000, 1000, 1);
    r.draw(frame(desk));
    // Fills follow segment order, one per drawn segment, in overview every segment is drawn.
    const outer = homed.segments.find((s) => s.ring === 2)!;
    expect(rec.fills[outer.index]).toBe(bodyTable.fill(outer.hue, 2, true));
    expect(rec.fills[outer.index]).not.toBe(bodyTable.fill(outer.hue, 0, true));
  });

  test('the drawn wheel says "The urge to…" where everything else says "Urges"', () => {
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, body, ctx);
    r.setColors(bodyTable, bodyPalette);
    r.resize(1000, 1000, 1);
    r.draw(frame(desk));
    expect(rec.texts).toContain('The urge to…');
    expect(rec.texts).not.toContain('Urges');
    expect(nodeLabel({ kind: 'area', id: 'urges' })).toBe('Urges');
  });

  test('labels never disappear: a tiny whole wheel draws every label on both wheels, and labelsByRing adds up', () => {
    const tiny: Viewport = { width: 300, height: 300, radius: 142 };
    for (const [l, tbl, pal] of [[layout, table, palette], [body, bodyTable, bodyPalette]] as const) {
      const { canvas, ctx, rec } = fakeCanvas();
      const r = createWheelRenderer(canvas, l, ctx);
      r.setColors(tbl, pal);
      r.resize(300, 300, 1);
      const all = litMask(l, null);
      r.draw({ ...frame(tiny), lit: all, prevLit: all });
      // On the body wheel, a feeling has no word until its sensation opens (rim spec).
      expect(r.stats.labelsDrawn, l.wheelId).toBe(l.segments.length - (l.opens ? l.rings[2]!.segments.length : 0));
      expect(Math.min(...rec.fonts.map(pxOf)), `${l.wheelId}: some labels under the old 8 px floor`).toBeLessThan(8);
      expect(r.stats.labelsByRing.reduce((a, b) => a + b, 0)).toBe(r.stats.labelsDrawn);
    }
  });
});

describe('wheel renderer', () => {
  test('overview draws all 162 segments', () => {
    const { canvas, ctx } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx);
    r.setColors(table, palette);
    r.resize(1000, 1000, 2);
    r.draw(frame(desk));
    expect(r.stats.segmentsDrawn).toBe(162);
    expect(r.stats.labelsDrawn).toBeGreaterThan(100);
  });

  test('ring focus on the outer ring at 375×667 draws fewer than 40 segments', () => {
    const phone: Viewport = { width: 375, height: 667, radius: 179.5 };
    const { canvas, ctx } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx);
    r.setColors(table, palette);
    r.resize(375, 667, 3);
    r.draw(frame(phone, { cam: ringFocusCamera(layout, 2, phone, 0, { remPx: 16, portrait: true, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth }) }));
    expect(r.stats.segmentsDrawn).toBeGreaterThan(0);
    expect(r.stats.segmentsDrawn).toBeLessThan(40);
  });

  test('canvas size equals round(css·dpr) after resize', () => {
    const { canvas, ctx } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx);
    r.resize(333.3, 200.2, 2.625);
    expect(canvas.width).toBe(Math.round(333.3 * 2.625));
    expect(canvas.height).toBe(Math.round(200.2 * 2.625));
  });

  test('faded fill used for unlit segments once the fade completes', () => {
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx);
    r.setColors(table, palette);
    r.resize(1000, 1000, 1);
    const sel = layout.byPath.get('angry/annoyed')!;
    r.draw(frame(desk, { lit: litMask(layout, sel), prevLit: litMask(layout, sel), fadeT: 1 }));
    const fadedSad = table.fill('sad', 0, false);
    const litAngry = table.fill('angry', 0, true);
    expect(rec.fills).toContain(fadedSad);
    expect(rec.fills).toContain(litAngry);
    expect(rec.fills).not.toContain(table.fill('sad', 0, true));
  });

  const draw = (vp: Viewport, o: Partial<Frame>, pal: Palette = palette, tbl = table) => {
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx);
    r.setColors(tbl, pal);
    r.resize(vp.width, vp.height, 1);
    r.draw(frame(vp, o));
    return { r, rec };
  };
  const pxOf = (font: string): number => Number(/([\d.]+)px/.exec(font)![1]);

  test('selected not opened: outline drawn in palette.outline, no chevron, no shadow', () => {
    const angry = layout.byPath.get('angry')!;
    const none = draw(desk, {}).rec;
    const sel = draw(desk, { selected: angry }).rec;
    expect(none.strokes).not.toContain(palette.outline);
    expect(sel.strokes.filter((x) => x === palette.outline).length).toBeGreaterThanOrEqual(1);
    // Spec v2.2 §6: the outline ring and the inner gap line; no chevron.
    expect(sel.strokes.length - none.strokes.length).toBe(2);
    expect(sel.shadowSets).toBe(0);
  });

  test('keyboard focus with nothing selected draws one 3px circle in the focus color just outside the wheel', () => {
    const { r, rec } = draw(desk, { keyboardFocus: true });
    const cam = overviewCamera(desk, 0);
    const radius = desk.radius * cam.scale * layout.rings[layout.rings.length - 1]!.outer + 2 + 3 / 2;
    const ringStrokes = rec.strokeLog.filter((x) => x.style === palette.focus);
    expect(ringStrokes).toHaveLength(1);
    expect(ringStrokes[0]!.lineWidth).toBe(3);
    expect(ringStrokes[0]!.arcs).toHaveLength(1);
    const arc = ringStrokes[0]!.arcs[0]!;
    expect(arc.r).toBeCloseTo(radius, 6);
    expect(arc.a1 - arc.a0).toBeCloseTo(Math.PI * 2, 9);
    expect(r.stats.focusRing).toBe(true);
  });

  test('no ring without keyboard focus', () => {
    const { r, rec } = draw(desk, {});
    expect(rec.strokes).not.toContain(palette.focus);
    expect(r.stats.focusRing).toBe(false);
  });

  test('keyboard focus on a selected word: its outline takes the focus color, and no ring', () => {
    const angry = layout.byPath.get('angry')!;
    const { r, rec } = draw(desk, { selected: angry, keyboardFocus: true });
    expect(rec.strokes).toContain(palette.focus);
    expect(rec.strokes).not.toContain(palette.outline);
    // Still the outline ring and its inner gap line, not the wheel's ring.
    expect(rec.strokeLog.filter((x) => x.style === palette.focus && x.arcs.length === 1 && x.arcs[0]!.a1 - x.arcs[0]!.a0 > 6)).toHaveLength(0);
    expect(r.stats.focusRing).toBe(false);
    expect(r.stats.focusOutline).toBe(true);
  });

  test('an opened word with keyboard focus is outlined in the focus color too', () => {
    const irritable = layout.byPath.get('angry/annoyed/irritable')!;
    const { r, rec } = draw(desk, { selected: irritable, opened: true, keyboardFocus: true });
    expect(rec.strokes).toContain(palette.focus);
    expect(rec.strokes).not.toContain(palette.outline);
    expect(r.stats.focusOutline).toBe(true);
  });

  test('without keyboard focus a selected word keeps the usual outline color', () => {
    const angry = layout.byPath.get('angry')!;
    const { r, rec } = draw(desk, { selected: angry });
    expect(rec.strokes).toContain(palette.outline);
    expect(rec.strokes).not.toContain(palette.focus);
    expect(r.stats.focusOutline).toBe(false);
  });

  test('opened: shadowBlur set exactly once per frame', () => {
    const irritable = layout.byPath.get('angry/annoyed/irritable')!;
    const sel = layout.segments[irritable]!;
    const cam = ringFocusCamera(layout, 2, desk, -sel.mid, { remPx: 16, portrait: false, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
    const lit = litMask(layout, irritable);
    const { rec } = draw(desk, { cam, selected: irritable, opened: true, lit, prevLit: lit, pulseT: 0.5 });
    expect(rec.shadowSets).toBe(1);
    expect(rec.strokes).toContain(palette.outline);
  });

  test('opened label uses weight 800 and a larger px than its neighbours', () => {
    const irritable = layout.byPath.get('angry/annoyed/irritable')!;
    const sel = layout.segments[irritable]!;
    const cam = ringFocusCamera(layout, 2, desk, -sel.mid, { remPx: 16, portrait: false, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
    const lit = litMask(layout, irritable);
    const { rec } = draw(desk, { cam, selected: irritable, opened: true, lit, prevLit: lit });
    const at = (t: string) => rec.fonts[rec.texts.lastIndexOf(t)]!;
    const irritableFont = at(label('irritable'));
    const provokedFont = at(label('provoked'));
    expect(irritableFont.startsWith('800 ')).toBe(true);
    expect(provokedFont.startsWith('600 ')).toBe(true);
    expect(pxOf(irritableFont)).toBeGreaterThan(pxOf(provokedFont));
  });

  /** Each inner-line arc against the outline's own arc: the angular inset times the inner arc's radius. */
  function insets(rec: Rec): { start: number; end: number }[] {
    const k = rec.strokeLog.findIndex((s) => s.style === palette.gap && s.lineWidth === 2 && s.arcs.length === 2);
    expect(k, 'inner line stroke').toBeGreaterThan(0);
    const cell = rec.strokeLog[k - 1]!;
    expect(cell.style).toBe(palette.outline);
    const lo = (a: Arc) => Math.min(a.a0, a.a1);
    const hi = (a: Arc) => Math.max(a.a0, a.a1);
    const c0 = lo(cell.arcs[0]!);
    const c1 = hi(cell.arcs[0]!);
    return rec.strokeLog[k]!.arcs.map((a) => ({ start: (lo(a) - c0) * a.r, end: (c1 - hi(a)) * a.r }));
  }

  test('inner outline line is a parallel 3px inset on every ring', () => {
    for (const path of ['angry', 'angry/annoyed', 'angry/annoyed/irritable']) {
      const { rec } = draw(desk, { selected: layout.byPath.get(path)! });
      const ins = insets(rec);
      expect(ins).toHaveLength(2);
      for (const { start, end } of ins) {
        expect(start, path).toBeCloseTo(3, 2);
        expect(end, path).toBeCloseTo(3, 2);
      }
    }
  });

  test('inner outline line is a parallel 3px inset on an opened (lifted) core cell', () => {
    const angry = layout.byPath.get('angry')!;
    const cam = ringFocusCamera(layout, 0, desk, -layout.segments[angry]!.mid, { remPx: 16, portrait: false, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
    const lit = litMask(layout, angry);
    const { rec } = draw(desk, { cam, selected: angry, opened: true, lit, prevLit: lit });
    for (const { start, end } of insets(rec)) {
      expect(start).toBeCloseTo(3, 2);
      expect(end).toBeCloseTo(3, 2);
    }
  });

  test('selecting a word never moves or resizes its label (spec v2.2 §6)', () => {
    /** The single-line label's radial center and size, or null when it isn't drawn on one line. */
    const placed = (i: number, o: Partial<Frame>) => {
      const s = layout.segments[i]!;
      const { canvas, ctx, rec } = fakeCanvas();
      const r = createWheelRenderer(canvas, layout, ctx);
      r.setColors(table, palette);
      r.resize(desk.width, desk.height, 1);
      const f = frame(desk, o);
      r.draw(f);
      const k = rec.textAt.findIndex((x) => x.text === nodeLabel(s.node));
      if (k < 0) return null;
      const angle = s.mid + f.cam.rotation;
      const center = (rec.textAt[k]!.e - f.cam.cx) * Math.cos(angle) + (rec.textAt[k]!.f - f.cam.cy) * Math.sin(angle);
      return { center, px: pxOf(rec.fonts[k]!) };
    };
    let checked = 0;
    for (const s of layout.segments) {
      const before = placed(s.index, {});
      const after = placed(s.index, { selected: s.index });
      if (!before || !after) continue;
      expect(after.center, nodeLabel(s.node)).toBeCloseTo(before.center, 6);
      expect(after.px, nodeLabel(s.node)).toBe(before.px);
      checked++;
    }
    expect(checked).toBeGreaterThan(50);
  });

  test('forced palette outlines in Highlight', () => {
    const forced: Palette = { ...palette, bg: 'Canvas', fg: 'CanvasText', gap: 'CanvasText', focus: 'Highlight', outline: 'Highlight', forced: true };
    const tbl = buildFillTable(forced, 3, 'light');
    const { rec } = draw(desk, { selected: layout.byPath.get('angry')! }, forced, tbl);
    expect(rec.strokes).toContain('Highlight');
    expect(rec.strokes).not.toContain('#ffffff');
  });

  test('pinch: redrawing at a scale 0.3% larger reuses label fits', () => {
    const { canvas, ctx } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx);
    r.setColors(table, palette);
    r.resize(1000, 1000, 1);
    r.draw(frame(desk));
    expect(r.stats.labelFits).toBeGreaterThan(100);
    const cam = { ...overviewCamera(desk, 0), scale: 1.003 };
    r.draw(frame(desk, { cam }));
    expect(r.stats.labelFits).toBe(0);
  });

  test('repeat draws at the same camera reuse label layouts', () => {
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx);
    r.setColors(table, palette);
    r.resize(1000, 1000, 1);
    r.draw(frame(desk));
    const first = rec.texts.length;
    r.draw(frame(desk, { cam: overviewCamera(desk, 0.7) }));
    expect(rec.texts.length).toBe(first * 2);
  });

  test('with a sprite cache, labels are blitted from it except the opened (pulsing) one', () => {
    const irritable = layout.byPath.get('angry/annoyed/irritable')!;
    const sel = layout.segments[irritable]!;
    const cam = ringFocusCamera(layout, 2, desk, -sel.mid, { remPx: 16, portrait: false, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
    const lit = litMask(layout, irritable);
    const sprited: string[] = [];
    const scales: number[] = [];
    const sprites = { size: 0, setScale: (d: number) => scales.push(d), draw: (_g: unknown, text: string) => { sprited.push(text); } };
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx, sprites);
    r.setColors(table, palette);
    r.resize(1000, 1000, 2);
    expect(scales).toEqual([2]);
    r.draw(frame(desk, { cam, selected: irritable, opened: true, lit, prevLit: lit }));
    expect(rec.texts).toEqual([label('irritable')]);
    expect(sprited).toContain(label('provoked'));
    expect(sprited).not.toContain(label('irritable'));
  });

  test('forced colors draw labels with fillText, never from sprite bitmaps', () => {
    const forced: Palette = { ...palette, bg: 'Canvas', fg: 'CanvasText', gap: 'CanvasText', focus: 'Highlight', outline: 'Highlight', forced: true };
    const sprited: string[] = [];
    const sprites = { size: 0, setScale: () => {}, draw: (_g: unknown, text: string) => { sprited.push(text); } };
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx, sprites);
    r.setColors(buildFillTable(forced, 3, 'light'), forced);
    r.resize(1000, 1000, 1);
    r.draw(frame(desk));
    expect(sprited).toEqual([]);
    expect(rec.texts.length).toBeGreaterThan(100);
  });
});

describe('the canvas under the column (spec v2.2 §3.1)', () => {
  test('draws labels in the column when drawWidth is wider', () => {
    // The outer ring starts at x = 100 + 0.62 × 192 × 4 ≈ 576: past the aim width, inside the canvas.
    const vp: Viewport = { width: 500, height: 400, radius: 192 };
    const cam = { scale: 4, rotation: 0, cx: 100, cy: 200 };
    const outerLabels = (v: Viewport) => {
      const { canvas, ctx } = fakeCanvas();
      const r = createWheelRenderer(canvas, layout, ctx);
      r.setColors(table, palette);
      r.resize(drawWidthOf(v), v.height, 1);
      r.draw(frame(v, { cam }));
      return r.stats.labelsByRing[2]!;
    };
    expect(outerLabels({ ...vp, drawWidth: 1000 })).toBeGreaterThan(outerLabels(vp));
  });
});

describe('spin preview', () => {
  const forced: Palette = { ...palette, bg: 'Canvas', fg: 'CanvasText', gap: 'CanvasText', focus: 'Highlight', outline: 'Highlight', forced: true };
  const annoyed = layout.byPath.get('angry/annoyed')!;
  const ring1 = layout.rings[1]!;
  const next = ring1.segments[ring1.segments.indexOf(annoyed) + 1]!;
  const cam = ringFocusCamera(layout, 1, desk, -layout.segments[annoyed]!.mid, { remPx: 16, portrait: false, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
  const R = desk.radius * cam.scale;
  const lit = litMask(layout, annoyed);
  const edgesOf = (i: number) => ({ a0: layout.segments[i]!.start, a1: layout.segments[i]!.end });
  const opened = (o: Partial<Frame> = {}): Frame => frame(desk, { cam, selected: annoyed, opened: true, lit, prevLit: lit, ...o });
  const run = (f: Frame, pal: Palette = palette, l = layout, tbl = table) => {
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, l, ctx);
    r.setColors(tbl, pal);
    r.resize(desk.width, desk.height, 1);
    r.draw(f);
    return { r, rec };
  };
  const flat = () => opened({ preview: { segment: next, edges: edgesOf(next) }, flatT: 1 });

  test('a preview draws one inset outline and no outline on the opened word', () => {
    const { r, rec } = run(flat());
    const inks = rec.strokeLog.filter((x) => x.style === palette.outline && x.lineWidth === OUTLINE_PX);
    expect(inks).toHaveLength(1);
    const radii = inks[0]!.arcs.map((a) => a.r).sort((a, b) => a - b);
    expect(radii[0]).toBeCloseTo(ring1.inner * R + FLOAT_INSET_RADIAL_PX, 6);
    expect(radii[1]).toBeCloseTo(ring1.outer * R - FLOAT_INSET_RADIAL_PX, 6);
    expect(r.stats.floatingOutline).toBe(true);
    expect(r.stats.flatT).toBe(1);
  });

  test('flat: the opened word is drawn in its ring, with no lift and no shadow on it', () => {
    const { rec } = run(flat());
    const own = rec.fillLog.filter((x) => x.style === table.fill('angry', 1, true));
    expect(own).toHaveLength(1);
    for (const a of own[0]!.arcs) {
      expect(a.r).toBeGreaterThanOrEqual(ring1.inner * R - 1e-6);
      expect(a.r).toBeLessThanOrEqual(ring1.outer * R + 1e-6);
    }
    // The floating outline's only.
    expect(rec.shadowSets).toBe(1);
  });

  test('the word at 3 o\'clock and the word you had open have bold labels', () => {
    const { rec } = run(flat());
    const bold = rec.texts.filter((_, k) => rec.fonts[k]!.startsWith('800 '));
    expect(bold).toHaveLength(2);
    expect(bold).toContain(wheelCellLabel(layout.segments[annoyed]!.node));
    expect(bold).toContain(wheelCellLabel(layout.segments[next]!.node));
  });

  test('a bold label at 3 o\'clock fits its cell', () => {
    const body = buildLayout(loadData().wheels.find((w) => w.id === 'body')!);
    const bodyPalette: Palette = {
      ...palette,
      hues: { ...palette.hues, head: '#7a243b', throat: '#387078', shoulders: '#5c4221', hands: '#546286', chest: '#7d7413', stomach: '#0179a3', 'whole-body': '#7d3b75', urges: '#775064' },
    };
    const bodyTable = buildFillTable(bodyPalette, 3, 'light');
    const ring = body.rings[0]!;
    const sel = ring.segments[0]!;
    const bodyLit = litMask(body, sel);
    const selText = wheelCellLabel(body.segments[sel]!.node);
    let checkedSel = 0;
    for (const i of ring.segments.slice(1)) {
      const c = ringFocusCamera(body, 0, desk, -body.segments[i]!.mid, { remPx: 16, portrait: false, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
      const f = frame(desk, { cam: c, selected: sel, opened: true, lit: bodyLit, prevLit: bodyLit, preview: { segment: i, edges: { a0: body.segments[i]!.start, a1: body.segments[i]!.end } }, flatT: 1 });
      const { rec } = run(f, bodyPalette, body, bodyTable);
      const text = wheelCellLabel(body.segments[i]!.node);
      const widths = (of: string) => rec.texts.flatMap((t, k) => (rec.fonts[k]!.startsWith('800 ') && t === of ? [fakeWidth(t, rec.fonts[k]!)] : []));
      const drawn = widths(text);
      expect(drawn, text).toHaveLength(1);
      const box = (ring.outer - ring.inner) * desk.radius * c.scale - 2 * LABEL_PAD;
      for (const w of drawn) expect(w, text).toBeLessThanOrEqual(box + 1e-6);
      // The word you had open, flat at flatT 1, fits its own cell too (when it's in view).
      for (const w of widths(selText)) expect(w, `${selText}, flat`).toBeLessThanOrEqual(box + 1e-6);
      checkedSel += widths(selText).length > 0 ? 1 : 0;
    }
    expect(checkedSel).toBeGreaterThan(0);
  });

  test('forced colors: no shadow on the floating outline', () => {
    const { r, rec } = run(flat(), forced, layout, buildFillTable(forced, 3, 'light'));
    expect(rec.shadowSets).toBe(0);
    expect(rec.strokeLog.filter((x) => x.lineWidth === OUTLINE_PX).map((x) => x.style)).toEqual(['Highlight']);
    expect(r.stats.floatingOutline).toBe(true);
  });

  test('no preview: today\'s opened drawing, unchanged', () => {
    const before = run(opened({ pulseT: 0.5 })).rec;
    const after = run(opened({ pulseT: 0.5, preview: null, flatT: 0 }));
    expect(after.rec.strokeLog).toEqual(before.strokeLog);
    expect(after.rec.fills).toEqual(before.fills);
    expect(after.rec.textAt).toEqual(before.textAt);
    expect(after.r.stats.floatingOutline).toBe(false);
  });

  /** The opened word's bold label and its px, once per draw. */
  const openedBold = (rec: Rec) => {
    const text = wheelCellLabel(layout.segments[annoyed]!.node);
    return rec.texts.flatMap((t, k) => (rec.fonts[k]!.startsWith('800 ') && t === text ? [{ t, px: pxOf(rec.fonts[k]!) }] : []));
  };
  const pxOf = (font: string): number => Number(/([\d.]+)px/.exec(font)![1]);

  test('mid-ease, the flat label is never drawn larger than it was fitted at', () => {
    const preview = { segment: next, edges: edgesOf(next) };
    const lifted = openedBold(run(opened({ preview, flatT: 0 })).rec);
    const flat = openedBold(run(opened({ preview, flatT: 1 })).rec);
    expect(lifted[0]!.px, 'the lifted label is bigger, or this checks nothing').toBeGreaterThan(flat[0]!.px);
    // Over the first half the opened label shrinks toward the flat size; from half way the flat fit takes over.
    let last = lifted[0]!.px;
    for (const flatT of [0.25, 0.49, 0.5, 0.75]) {
      const mid = openedBold(run(opened({ preview, flatT })).rec);
      expect(mid, `flatT ${flatT}`).toHaveLength(1);
      const own = flatT < 0.5 ? lifted : flat;
      expect(mid.map((x) => x.t), `flatT ${flatT}`).toEqual(own.map((x) => x.t));
      for (const x of mid) {
        expect(x.px, `flatT ${flatT}`).toBeLessThanOrEqual(own[0]!.px);
        expect(x.px, `flatT ${flatT}`).toBeGreaterThanOrEqual(flat[0]!.px);
        expect(x.px, `flatT ${flatT}, never growing`).toBeLessThanOrEqual(last);
      }
      last = mid[0]!.px;
    }
  });

  test('keyboard focus: the floating outline takes the focus color', () => {
    const { r, rec } = run(opened({ preview: { segment: next, edges: edgesOf(next) }, flatT: 1, keyboardFocus: true }));
    expect(rec.strokeLog.filter((x) => x.lineWidth === OUTLINE_PX).map((x) => x.style)).toEqual([palette.focus]);
    expect(r.stats.floatingOutline).toBe(true);
    expect(r.stats.focusOutline).toBe(true);
  });

  test('the word you had open off screen: the floating outline and the bold word at 3 o\'clock are still drawn', () => {
    // Turned half a wheel away, so the word you had open is out of view.
    const far = ring1.segments[(ring1.segments.indexOf(annoyed) + Math.floor(ring1.segments.length / 2)) % ring1.segments.length]!;
    const farCam = ringFocusCamera(layout, 1, desk, -layout.segments[far]!.mid, { remPx: 16, portrait: false, rest: 'whole' as const, openedY: null, sideCoreWidth: SHARED.coreWidth });
    const own = table.fill('angry', 1, true);
    const withPreview = run(opened({ cam: farCam, preview: { segment: far, edges: edgesOf(far) }, flatT: 1 }));
    expect(withPreview.rec.fills).not.toContain(own);
    expect(withPreview.rec.strokeLog.filter((x) => x.lineWidth === OUTLINE_PX).map((x) => x.style)).toEqual([palette.outline]);
    expect(withPreview.rec.texts.filter((_, k) => withPreview.rec.fonts[k]!.startsWith('800 '))).toEqual([wheelCellLabel(layout.segments[far]!.node)]);
    expect(withPreview.r.stats.floatingOutline).toBe(true);
    const without = run(opened({ cam: farCam, preview: null, flatT: 0 }));
    expect(without.rec.fills).not.toContain(own);
    expect(without.rec.strokeLog.filter((x) => x.lineWidth === OUTLINE_PX)).toHaveLength(0);
    expect(without.rec.fonts.filter((x) => x.startsWith('800 '))).toHaveLength(0);
    expect(without.r.stats.floatingOutline).toBe(false);
  });

  test('with the outline gone, the opened word gets the same gap lines as its neighbors', () => {
    const gapLines = (x: ReturnType<typeof run>) => {
      const width = x.rec.strokeLog.find((s) => s.style === palette.gap)!.lineWidth;
      return x.rec.strokeLog.filter((s) => s.style === palette.gap && s.lineWidth === width);
    };
    const withPreview = run(flat());
    const lines = gapLines(withPreview);
    expect(lines).toHaveLength(withPreview.r.stats.segmentsDrawn + 1);
    const radii = lines.at(-1)!.arcs.map((a) => a.r).sort((a, b) => a - b);
    expect(radii[0]).toBeCloseTo(ring1.inner * R, 6);
    expect(radii[1]).toBeCloseTo(ring1.outer * R, 6);
    // Outlined, it needs none.
    const outlined = run(opened());
    expect(gapLines(outlined)).toHaveLength(outlined.r.stats.segmentsDrawn);
  });

  test('half-way lift', () => {
    const { rec } = run(opened({ flatT: 0.5 }));
    const outer = Math.max(...rec.strokeLog.filter((x) => x.style === palette.outline && x.lineWidth === OUTLINE_PX).flatMap((x) => x.arcs.map((a) => a.r)));
    expect(outer).toBeCloseTo(ring1.outer * R + LIFT_RADIAL_PX / 2, 6);
  });
});

describe('the emoji wheel (emoji wheel spec §1)', () => {
  const emoji = buildLayout(loadData().wheels.find((w) => w.id === 'emoji')!, homes(layout));
  const EMOJI = new Set(emoji.segments.map((sg) => wheelCellLabel(sg.node, 'emoji')));
  const pxOf = (font: string): number => Number(/([\d.]+)px/.exec(font)![1]);
  const drawEmoji = (vp: Viewport, o: Partial<Frame> = {}, pal: Palette = palette, tbl = table): Rec => {
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, emoji, ctx);
    r.setColors(tbl, pal);
    r.resize(vp.width, vp.height, 1);
    const all = litMask(emoji, null);
    r.draw({ ...frame(vp), lit: all, prevLit: all, ...o });
    return rec;
  };

  test("draws each cell's emoji and no words", () => {
    // 69 cells, 65 different: 🤮 is Disgusted under Angry and under Bad, 😔 is Lonely under Sad and Guilty under Bad,
    // 🤨 is Confused under Bad and Suspicious under Scared, and 😬 is Cringe under Bad and Uneasy under Scared.
    expect(EMOJI.size).toBe(65);
    const rec = drawEmoji(desk);
    expect(rec.texts.length).toBe(69);
    for (const t of rec.texts) expect(EMOJI.has(t), t).toBe(true);
  });

  test("emoji fill their cells: at rest on a computer they're bigger than words' 24 px cap, one size per ring", () => {
    const rec = drawEmoji(desk);
    expect(emoji.rings).toHaveLength(3);
    // By text, so an emoji on two rings (🤨, Confused and Suspicious) is left out.
    const onRing = (ring: number): Set<string> => new Set(emoji.rings[ring]!.segments.map((i) => wheelCellLabel(emoji.segments[i]!.node, 'emoji')));
    const sizesOn = (ring: number): Set<number> => {
      const on = new Set([...onRing(ring)].filter((t) => [0, 1, 2].every((r) => r === ring || !onRing(r).has(t))));
      return new Set(rec.texts.flatMap((t, k) => (on.has(t) ? [pxOf(rec.fonts[k]!)] : [])));
    };
    for (const ring of [0, 1, 2]) expect(sizesOn(ring).size, `ring ${ring}`).toBe(1);
    expect([...sizesOn(2)][0]).toBeGreaterThan(24);
    // An emoji is about as tall as its size, so it takes most of its cell's height across the wedge. Checked on the
    // middle ring: this fake canvas measures a joined emoji such as 😶‍🌫️ as six letters wide, which the outer ring's
    // depth can't hold, though a browser draws it as one.
    const ring = emoji.rings[1]!;
    const cellHeight = Math.min(...ring.segments.map((i) => emoji.segments[i]!.end - emoji.segments[i]!.start)) * ((ring.inner + ring.outer) / 2) * desk.radius;
    expect([...sizesOn(1)][0]).toBeGreaterThanOrEqual(0.65 * cellHeight - 0.5);
    // The feelings wheel's words at rest stay at their 16 px cap or under.
    const words = drawEmojiFree();
    for (const f of words.fonts) expect(pxOf(f)).toBeLessThanOrEqual(16);
  });

  test("an opened core's emoji stops at 3.5rem on a phone, lifted no more than any label, as big as its zoomed neighbors", () => {
    const phone: Viewport = { width: 375, height: 812, radius: 179.5 };
    const o = { remPx: 16, portrait: true, rest: 'half' as const, openedY: null, sideCoreWidth: SHARED.coreWidth };
    expect(EMOJI_MAX_REM).toBe(3.5);
    for (const path of ['happy', 'bad']) {
      const i = emoji.byPath.get(path)!;
      const lit = litMask(emoji, i);
      const rec = drawEmoji(phone, { cam: ringFocusCamera(emoji, 0, phone, -emoji.segments[i]!.mid, o), lit, prevLit: lit, selected: i, opened: true });
      const own = wheelCellLabel(emoji.segments[i]!.node, 'emoji');
      const sizes = rec.texts.map((t, k) => ({ t, px: pxOf(rec.fonts[k]!) }));
      const opened = sizes.find((x) => x.t === own)!;
      expect(opened.px, path).toBeLessThanOrEqual(56 * 1.15);
      for (const x of sizes) if (x.t !== own) expect(x.px, x.t).toBeLessThanOrEqual(56);
    }
  });

  test('zoomed far in, every emoji stops at 3.5rem, which follows the text size', () => {
    for (const remPx of [16, 20]) {
      const cam: Camera = { ...overviewCamera(desk, 0), scale: 4 };
      const sizes = drawEmoji(desk, { cam, remPx }).fonts.map(pxOf);
      expect(sizes.length).toBeGreaterThan(0);
      expect(Math.max(...sizes), `${remPx}px text`).toBe(EMOJI_MAX_REM * remPx);
    }
  });

  test('at rest on a phone, the cap never decides: emoji still fill their cells', () => {
    const phone: Viewport = { width: 375, height: 812, radius: 179.5 };
    for (const px of drawEmoji(phone).fonts.map(pxOf)) expect(px).toBeLessThan(EMOJI_MAX_REM * 16);
  });

  function drawEmojiFree(): Rec {
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, layout, ctx);
    r.setColors(table, palette);
    r.resize(desk.width, desk.height, 1);
    r.draw(frame(desk));
    return rec;
  }

  test('every emoji has the soft dark glow; words have none', () => {
    const rec = drawEmoji(desk);
    for (const sh of rec.shadowAt) {
      expect(sh.blur).toBeGreaterThan(0);
      expect(sh.color).toBe(EMOJI_GLOW.color);
    }
    for (const sh of drawEmojiFree().shadowAt) expect(sh.blur).toBe(0);
    // The same glow in the dark theme, so a theme switch never leaves sprites with another theme's glow.
    const dark: Palette = { ...palette, bg: '#121214', fg: '#ededf0', gap: '#121214', outline: '#ffffff', surface: '#1c1b1f' };
    for (const sh of drawEmoji(desk, {}, dark, buildFillTable(dark, 3, 'dark')).shadowAt) expect(sh.color).toBe(EMOJI_GLOW.color);
  });

  test('a dimmed emoji fades with its cell', () => {
    const sad = emoji.byPath.get('sad')!;
    const lit = litMask(emoji, sad);
    const rec = drawEmoji(desk, { lit, prevLit: lit, selected: sad });
    // As lists, not sets: 🫥 is Lonely under Sad (lit) and Numb under Bad (dimmed).
    const labels = (on: boolean): string[] =>
      emoji.segments.filter((sg) => (lit[sg.index] === 1) === on).map((sg) => wheelCellLabel(sg.node, 'emoji')).sort();
    expect(labels(true)).toContain('😢');
    const drawnAt = (alpha: number): string[] => rec.texts.filter((_, k) => Math.abs(rec.alphaAt[k]! - alpha) < 1e-9).sort();
    expect(drawnAt(1)).toEqual(labels(true));
    expect(drawnAt(EMOJI_DIM_ALPHA)).toEqual(labels(false));
  });

  test('forced colors draws every emoji live, with no glow', () => {
    const forced: Palette = { ...palette, bg: 'Canvas', fg: 'CanvasText', gap: 'CanvasText', focus: 'Highlight', outline: 'Highlight', forced: true };
    const rec = drawEmoji(desk, {}, forced, buildFillTable(forced, 3, 'light'));
    expect(rec.texts.length).toBe(69);
    for (const t of rec.texts) expect(EMOJI.has(t), t).toBe(true);
    for (const sh of rec.shadowAt) expect(sh.blur).toBe(0);
  });

  test("an emoji is centered on its picture, not its line: moved down by the emoji font's rise (emoji wheel changes)", () => {
    const at = (w: typeof layout, rise: number): Rec => {
      const { canvas, ctx, rec } = fakeCanvas();
      const r = createWheelRenderer(canvas, w, ctx, undefined, rise);
      r.setColors(table, palette);
      r.resize(desk.width, desk.height, 1);
      const all = litMask(w, null);
      r.draw({ ...frame(desk), lit: all, prevLit: all });
      return rec;
    };
    const plain = at(emoji, 0);
    const risen = at(emoji, 0.06);
    expect(risen.texts).toEqual(plain.texts);
    for (const [k, p] of plain.textAt.entries()) {
      const q = risen.textAt[k]!;
      expect(Math.hypot(q.e - p.e, q.f - p.f), p.text).toBeCloseTo(0.06 * pxOf(risen.fonts[k]!), 6);
    }
    // Words stay on their line's middle.
    expect(at(layout, 0.06).textAt).toEqual(at(layout, 0).textAt);
  });

  test("emojiRise reads the rise from the face's drawn pixels: half the gap between its top and bottom margins", () => {
    /** A canvas that draws the face's pixels from `top` to `bottom` rows (of 200), the font's middle at row 100. */
    const drawn = (top: number, bottom: number) => (w: number, h: number) => ({
      width: w, height: h,
      getContext: () => ({
        font: '', textAlign: '', textBaseline: '', fillText: () => {},
        getImageData: (_x: number, _y: number, iw: number, ih: number) => {
          const data = new Uint8ClampedArray(iw * ih * 4);
          for (let y = top; y < bottom; y++) data[(y * iw + 100) * 4 + 3] = 255;
          return { data };
        },
      }),
    }) as unknown as OffscreenCanvas;
    // Rows 48 to 140 (92 tall, as Apple's face at 100 px): its middle is at 94, 6 above the line's, so 6% of the size.
    expect(emojiRise(drawn(48, 140), labelFont('sans-serif'))).toBeCloseTo(0.06, 9);
    expect(emojiRise(drawn(50, 150), labelFont('sans-serif'))).toBe(0);
    // Nothing drawn, or no 2D context: no rise.
    expect(emojiRise(drawn(0, 0), labelFont('sans-serif'))).toBe(0);
    expect(emojiRise((w, h) => ({ width: w, height: h, getContext: () => null }) as unknown as OffscreenCanvas, labelFont('sans-serif'))).toBe(0);
  });
});


describe('the body wheel opens its outer ring (good feelings spec §1)', () => {
  const bodyWheel = loadData().wheels.find((w) => w.id === 'body')!;
  const bodyPalette: Palette = {
    ...palette,
    hues: { ...palette.hues, head: '#7a243b', throat: '#387078', shoulders: '#5c4221', hands: '#546286', chest: '#7d7413', stomach: '#0179a3', 'whole-body': '#7d3b73', urges: '#934b1f' },
  };
  const bodyTable = buildFillTable(bodyPalette, 3, 'light');
  /** Where the body wheel rests on some screens: the half-wheel, the whole wheel, and the side view. */
  const screens: { vp: Viewport; o: Parameters<typeof ringFocusCamera>[4] }[] = ([
    [390, 844, 'half'], [375, 667, 'half'], [844, 390, 'side'], [1133, 744, 'whole'], [1440, 900, 'whole'],
  ] as const).map(([width, height, rest]) => ({
    vp: { width, height, radius: Math.min(width, height) / 2 - 8 },
    o: { remPx: 16, portrait: rest === 'half', rest, openedY: null, sideCoreWidth: SHARED.coreWidth },
  }));
  const whole = screens[4]!.vp;
  const pxOf = (font: string): number => Number(/([\d.]+)px/.exec(font)![1]);

  function bodyOn(vp: Viewport, pal = bodyPalette) {
    const l = buildLayout(bodyWheel, homes(layout));
    const unfold = createUnfold(l);
    const { canvas, ctx, rec } = fakeCanvas();
    const r = createWheelRenderer(canvas, l, ctx);
    r.setColors(bodyTable, pal);
    r.resize(vp.width, vp.height, 1);
    const all = litMask(l, null);
    const draw = (cam = overviewCamera(vp, 0), over: Partial<Frame> = {}): Rec => {
      for (const v of Object.values(rec)) if (Array.isArray(v)) v.length = 0;
      r.draw({ ...frame(vp), lit: all, prevLit: all, cam, ...over });
      return rec;
    };
    return { l, unfold, r, rec, draw, at: (p: string) => l.byPath.get(p)! };
  }

  /** The radii of an arc-sided path, inner first. */
  const radii = (x: { arcs: Arc[] }): number[] => x.arcs.map((a) => a.r).sort((a, b) => a - b);
  /** How far from the wheel's center a word was drawn. */
  const distance = (rec: Rec, text: string, cam: Camera): number => {
    const drawn = rec.textAt.filter((t) => t.text === text);
    expect(drawn, text).toHaveLength(1);
    return Math.hypot(drawn[0]!.e - cam.cx, drawn[0]!.f - cam.cy);
  };
  const outlines = (rec: Rec): StrokeRec[] => rec.strokeLog.filter((x) => x.lineWidth === OUTLINE_PX);

  test('at rest every feeling is a bare cell on the rim', () => {
    for (const pal of [bodyPalette, { ...bodyPalette, forced: true }]) {
      const { l, r, draw } = bodyOn(whole, pal);
      const cam = overviewCamera(whole, 0);
      const R = whole.radius * cam.scale;
      const rec = draw(cam);
      expect(r.stats.labelsByRing[2]).toBe(0);
      expect([...rec.texts].sort()).toEqual(l.segments.filter((s) => s.ring < 2).map((s) => wheelCellLabel(s.node)).sort());
      expect(rec.lines).toEqual([]);
      // Fills follow the segments' order; from here every cell is in view.
      for (const i of l.rings[2]!.segments) {
        const [r0, r1] = radii(rec.fillLog[i]!);
        expect(r0, l.segments[i]!.path).toBeCloseTo(0.92 * R, 6);
        expect(r1, l.segments[i]!.path).toBeCloseTo(R, 6);
      }
    }
  });

  test("a closed sensation's name sits in the middle of its longer cell", () => {
    const { draw } = bodyOn(whole);
    const cam = overviewCamera(whole, 0);
    expect(distance(draw(cam), 'Chills', cam)).toBeCloseTo(0.67 * whole.radius * cam.scale, 6);
  });

  test('as a sensation opens, its words fade in and its name slides in', () => {
    const { l, unfold, r, draw, at } = bodyOn(whole);
    const cam = overviewCamera(whole, 0);
    const R = whole.radius * cam.scale;
    const chills = l.segments[at('whole-body/chills')]!;
    const words = chills.children.map((i) => wheelCellLabel(l.segments[i]!.node));
    unfold.open(chills.index, true);
    for (let k = 0; k < 8; k++) unfold.step(16, null);
    const { wordAlpha } = l.segments[chills.children[0]!]!;
    expect(wordAlpha).toBeGreaterThan(0.2);
    expect(wordAlpha).toBeLessThan(0.8);
    const mid = draw(cam);
    for (const w of words) expect(mid.alphaAt[mid.texts.indexOf(w)], w).toBeCloseTo(wordAlpha, 9);
    expect(chills.outer).toBeLessThan(0.91);
    expect(distance(mid, 'Chills', cam)).toBeCloseTo(((chills.inner + chills.outer) / 2) * R, 6);
    unfold.finish(null);
    const done = draw(cam);
    for (const w of words) expect(done.alphaAt[done.texts.indexOf(w)], w).toBe(1);
    expect(r.stats.labelsByRing[2]).toBe(words.length);
    expect(distance(done, 'Chills', cam)).toBeCloseTo(0.59 * R, 6);
  });

  /** The arcs a word's drawing was kept inside, or null for none. */
  const clipOf = (rec: Rec, text: string): Arc[] | null => rec.clipAt[rec.texts.lastIndexOf(text)]!;

  test('while feelings open or close, each word stays inside its cell, so no word lies over the sensation', () => {
    for (const { vp, o } of screens) {
      const { l, unfold, draw, at } = bodyOn(vp);
      const chills = l.segments[at('whole-body/chills')]!;
      const cam = ringFocusCamera(l, 1, vp, -chills.mid, o);
      const R = vp.radius * cam.scale;
      const words = chills.children.map((i) => l.segments[i]!);
      const look = (selected: number | null, when: string) => {
        const rec = draw(cam, { selected });
        expect(clipOf(rec, 'Chills'), when).toBeNull();
        for (const s of words) {
          const arcs = clipOf(rec, wheelCellLabel(s.node));
          if (s.wordAlpha === 1) {
            expect(arcs, `${when} ${s.path}`).toBeNull();
            continue;
          }
          const [r0, r1] = radii({ arcs: arcs! });
          expect(r0, `${when} ${s.path}`).toBeCloseTo(s.inner * R, 6);
          expect(r1, `${when} ${s.path}`).toBeCloseTo(s.outer * R, 6);
          expect(Math.min(arcs![0]!.a0, arcs![0]!.a1), `${when} ${s.path}`).toBeCloseTo(s.start + cam.rotation, 9);
          expect(Math.max(arcs![0]!.a0, arcs![0]!.a1), `${when} ${s.path}`).toBeCloseTo(s.end + cam.rotation, 9);
        }
      };
      const run = (selected: number | null, when: string) => {
        let frames = 0;
        for (unfold.step(16, null); unfold.moving; unfold.step(16, null), frames++) look(selected, `${vp.width} ${when}`);
        expect(frames, when).toBeGreaterThan(5);
      };
      unfold.open(chills.children[0]!, false);
      run(chills.children[0]!, 'opening');
      look(chills.children[0]!, `${vp.width} open`);
      unfold.open(chills.index, false);
      run(chills.index, 'closing');
    }
  });

  test('a picked sensation is outlined out to the rim', () => {
    const { draw, at } = bodyOn(whole);
    const cam = overviewCamera(whole, 0);
    const R = whole.radius * cam.scale;
    const drawn = outlines(draw(cam, { selected: at('whole-body/chills') }));
    expect(drawn).toHaveLength(1);
    const [r0, r1] = radii(drawn[0]!);
    expect(r0).toBeCloseTo(0.42 * R, 6);
    expect(r1).toBeCloseTo(0.92 * R, 6);
  });

  test('an opened sensation shortens as its feelings grow', () => {
    for (const { vp, o } of screens) {
      const { l, unfold, rec, draw, at } = bodyOn(vp);
      const chills = l.segments[at('whole-body/chills')]!;
      const lit = litMask(l, chills.index);
      const cam = ringFocusCamera(l, 1, vp, -chills.mid, o);
      const R = vp.radius * cam.scale;
      const sizes = new Set<string>();
      unfold.open(chills.index, true);
      while (unfold.moving) {
        unfold.step(16, chills.index);
        draw(cam, { selected: chills.index, opened: true, lit, prevLit: lit });
        // Drawn last: lifted toward the center, but not out over its feelings, with its name in the middle.
        const [r0, r1] = radii(rec.fillLog.at(-1)!);
        expect(r0, `${vp.width}`).toBeCloseTo(chills.inner * R - LIFT_RADIAL_PX, 6);
        expect(r1, `${vp.width}`).toBeCloseTo(chills.outer * R, 6);
        expect(distance(rec, 'Chills', cam), `${vp.width}`).toBeCloseTo((r0! + r1!) / 2, 6);
        sizes.add(rec.fonts[rec.texts.indexOf('Chills')]!);
      }
      expect(chills.outer).toBeCloseTo(0.76, 12);
      expect(sizes.size, `${vp.width}: one size on every frame`).toBe(1);
    }
  });

  test("an opened sensation's outline never reaches its feelings' names", () => {
    for (const { vp, o } of screens) {
      const { l, unfold, rec, draw } = bodyOn(vp);
      for (const i of l.rings[1]!.segments) {
        const s = l.segments[i]!;
        unfold.open(i, true);
        unfold.finish(null);
        const lit = litMask(l, i);
        const cam = ringFocusCamera(l, 1, vp, -s.mid, o);
        draw(cam, { selected: i, opened: true, lit, prevLit: lit });
        const drawn = outlines(rec);
        expect(drawn, s.path).toHaveLength(1);
        const reach = radii(drawn[0]!)[1]! + OUTLINE_OUTSIDE_PX;
        for (const c of s.children) {
          const text = wheelCellLabel(l.segments[c]!.node);
          const start = distance(rec, text, cam) - fakeWidth(text, rec.fonts[rec.texts.indexOf(text)]!) / 2;
          expect(start - reach, `${vp.width} ${l.segments[c]!.path}`).toBeGreaterThanOrEqual(LABEL_PAD - OUTLINE_OUTSIDE_PX - 1e-6);
        }
      }
    }
  });

  test("an opened sensation's name stays in the middle of its cell as a spin flattens it", () => {
    for (const { vp, o } of screens) {
      const { l, unfold, rec, draw, at } = bodyOn(vp);
      const chills = l.segments[at('whole-body/chills')]!;
      const next = l.segments[at('whole-body/frozen')]!;
      const lit = litMask(l, chills.index);
      const cam = ringFocusCamera(l, 1, vp, -chills.mid, o);
      unfold.open(chills.index, true);
      unfold.finish(null);
      for (const flatT of [0, 0.25, 0.5, 1]) {
        draw(cam, { selected: chills.index, opened: true, lit, prevLit: lit, flatT, preview: { segment: next.index, edges: { a0: next.start, a1: next.end } } });
        const [r0, r1] = radii(rec.fillLog.at(-1)!);
        expect(r0, `${vp.width} at ${flatT}`).toBeCloseTo(chills.inner * vp.radius * cam.scale - LIFT_RADIAL_PX * (1 - flatT), 6);
        expect(distance(rec, 'Chills', cam), `${vp.width} at ${flatT}`).toBeCloseTo((r0! + r1!) / 2, 6);
      }
    }
  });

  /** A spin with Awe open that shows `to`, at 3 o'clock with the outline on it. */
  const spinOver = (screen: (typeof screens)[number], to: string) => {
    const { vp, o } = screen;
    const b = bodyOn(vp);
    const awe = b.at('whole-body/chills/awe');
    b.unfold.open(awe, true);
    b.unfold.finish(null);
    const target = b.l.segments[b.at(to)]!;
    b.unfold.show(target.index);
    const cam = ringFocusCamera(b.l, target.ring, vp, -target.mid, o);
    const lit = litMask(b.l, awe);
    b.draw(cam, { selected: awe, opened: true, lit, prevLit: lit, flatT: 1, preview: { segment: target.index, edges: { a0: target.start, a1: target.end } } });
    const R = vp.radius * cam.scale;
    /** A cell's fill, the one along its own angles, and where it starts. */
    const cell = (p: string) => {
      const s = b.l.segments[b.at(p)]!;
      const own = b.rec.fillLog.filter((x) => Math.abs(x.arcs[0]!.a0 - s.start - cam.rotation) < 1e-9 && Math.abs(x.arcs[0]!.a1 - s.end - cam.rotation) < 1e-9 && radii(x)[1]! > 0.93 * R);
      expect(own, p).toHaveLength(1);
      return { ...own[0]!, inner: radii(own[0]!)[0]! };
    };
    /** Its bold word: its size, length, and strength. */
    const word = (p: string) => {
      const text = wheelCellLabel(b.l.segments[b.at(p)]!.node);
      const drawn = b.rec.texts.flatMap((t, k) => (t === text && b.rec.fonts[k]!.startsWith('800 ') ? [{ px: Number(/([\d.]+)px/.exec(b.rec.fonts[k]!)![1]), length: fakeWidth(t, b.rec.fonts[k]!), alpha: b.rec.alphaAt[k]! }] : []));
      expect(drawn, p).toHaveLength(1);
      return drawn[0]!;
    };
    return { ...b, cam, R, cell, word };
  };
  const [down, next] = ['whole-body/drained/down', 'whole-body/drained/unmotivated'];

  test('a spin shows one closed feeling, at full depth with its word', () => {
    for (const screen of screens) {
      const { R, cell, word, r, l, at } = spinOver(screen, next);
      expect(cell(next).inner, `${screen.vp.width}`).toBeCloseTo(0.76 * R, 6);
      expect(word(next).alpha, `${screen.vp.width}`).toBe(1);
      expect(cell(down).inner, `${screen.vp.width}`).toBeCloseTo(0.92 * R, 6);
      expect(r.stats.labelsByRing[2], `${screen.vp.width}, with the open sensation's`).toBeLessThanOrEqual(l.segments[at('whole-body/chills')]!.children.length + 1);
    }
  });

  test("Review Focus: it lies over its sensation, whose name doesn't move for it", () => {
    for (const screen of screens) {
      const name = 'shoulders/weight-on-shoulders';
      for (const p of [`${name}/helpless`, `${name}/pressured`]) {
        const { l, rec, cam, R, at, cell } = spinOver(screen, p);
        const text = wheelCellLabel(l.segments[at(name)]!.node);
        expect(distance(rec, text, cam), `${screen.vp.width} ${p}`).toBeCloseTo(0.67 * R, 6);
        // The longest name reaches under it on a phone, so the feeling is painted after it.
        expect(cell(p).texts, `${screen.vp.width} ${p}`).toBeGreaterThan(rec.texts.indexOf(text));
      }
    }
  });

  test('its word fits inside the outline', () => {
    for (const screen of screens) {
      const { vp } = screen;
      const full = spinOver(screen, down);
      const s = full.l.segments[full.at(down)]!;
      const word = full.word(down);
      expect(word.alpha, `${vp.width}`).toBe(1);
      expect(word.px, `${vp.width}`).toBeGreaterThan(8);
      expect(word.px, `${vp.width}`).toBeLessThanOrEqual((s.end - s.start) * 0.88 * full.R - 2 * (FLOAT_INSET_SIDE_PX + OUTLINE_PX / 2 + OUTLINE_INNER_PX));
      expect(word.length, `${vp.width}`).toBeLessThanOrEqual(0.24 * full.R - 2 * (FLOAT_INSET_RADIAL_PX + OUTLINE_INNER_PX + LABEL_PAD));
      const long = 'whole-body/skin-crawling/physically-disgusted';
      const { word: longWord, R } = spinOver(screen, long);
      expect(longWord(long).length, `${vp.width}`).toBeLessThanOrEqual(0.24 * R - 2 * (FLOAT_INSET_RADIAL_PX + OUTLINE_INNER_PX + LABEL_PAD));
    }
  });

  test('Review Focus: a feeling a spin lands on keeps its depth and its word, which only grows', () => {
    for (const { vp, o } of screens) {
      const { l, unfold, rec, draw, at } = bodyOn(vp);
      const s = l.segments[at(down)]!;
      const text = wheelCellLabel(s.node);
      const lit = litMask(l, s.index);
      const cam = ringFocusCamera(l, 2, vp, -s.mid, o);
      const R = vp.radius * cam.scale;
      const sensation = wheelCellLabel(l.segments[s.parent]!.node);
      const opened = () => {
        draw(cam, { selected: s.index, opened: true, lit, prevLit: lit });
        const k = rec.texts.lastIndexOf(text);
        return { inner: radii(rec.fillLog.at(-1)!)[0]!, px: Number(/([\d.]+)px/.exec(rec.fonts[k] ?? '')?.[1]), alpha: rec.alphaAt[k], name: distance(rec, sensation, cam) };
      };
      unfold.show(s.index);
      unfold.open(s.index, true);
      unfold.show(null);
      const first = opened();
      expect(first.name, `${vp.width}`).toBeCloseTo(0.67 * R, 6);
      let last = first.px;
      let name = first.name;
      while (unfold.moving) {
        unfold.step(16, s.index);
        const now = opened();
        expect(now.alpha, `${vp.width}`).toBe(1);
        expect(now.inner, `${vp.width}`).toBeCloseTo(0.76 * R - LIFT_RADIAL_PX, 6);
        expect(now.name, `${vp.width}, its sensation's name slides in`).toBeLessThanOrEqual(name);
        expect(name - now.name, `${vp.width}, without a jump`).toBeLessThan(0.012 * R);
        name = now.name;
        expect(now.px, `${vp.width}, never shrinks`).toBeGreaterThanOrEqual(last);
        expect(now.px, `${vp.width}, no taller than its cell`).toBeLessThanOrEqual((s.end - s.start) * 0.88 * R);
        last = now.px;
      }
      expect(last, `${vp.width}`).toBeGreaterThan(first.px);
      expect(name, `${vp.width}`).toBeCloseTo(0.59 * R, 6);
    }
  });

  test('a feeling opened from the rim fades in as it grows', () => {
    const { vp, o } = screens[0]!;
    const { l, unfold, rec, draw, at } = bodyOn(vp);
    const s = l.segments[at(down)]!;
    const lit = litMask(l, s.index);
    const cam = ringFocusCamera(l, 2, vp, -s.mid, o);
    unfold.open(s.index, true);
    for (let k = 0; k < 6; k++) unfold.step(16, s.index);
    draw(cam, { selected: s.index, opened: true, lit, prevLit: lit });
    expect(s.wordAlpha).toBeGreaterThan(0.1);
    expect(s.wordAlpha).toBeLessThan(0.9);
    expect(rec.alphaAt[rec.texts.lastIndexOf(wheelCellLabel(s.node))]).toBeCloseTo(s.wordAlpha, 9);
    const cell = radii(rec.fillLog.at(-1)!);
    expect(cell[0]).toBeCloseTo(s.inner * vp.radius * cam.scale - LIFT_RADIAL_PX, 6);
    expect(radii({ arcs: clipOf(rec, wheelCellLabel(s.node))! }), 'its word stays inside it').toEqual(cell);
    unfold.finish(s.index);
    draw(cam, { selected: s.index, opened: true, lit, prevLit: lit });
    expect(clipOf(rec, wheelCellLabel(s.node))).toBeNull();
  });

  test('Review Focus: the floating outline reaches out to a closed sensation', () => {
    for (const { vp, o } of screens) {
      const { l, unfold, draw, at } = bodyOn(vp);
      const chills = l.segments[at('whole-body/chills')]!;
      unfold.open(chills.index, true);
      unfold.finish(null);
      const ring = l.rings[1]!.segments;
      const other = l.segments[ring[ring.indexOf(chills.index) + 1]!]!;
      const lit = litMask(l, chills.index);
      const cam = ringFocusCamera(l, 1, vp, -other.mid, o);
      const R = vp.radius * cam.scale;
      const outer = (a0: number, a1: number): number => {
        const drawn = outlines(draw(cam, { selected: chills.index, opened: true, lit, prevLit: lit, flatT: 1, preview: { segment: other.index, edges: { a0, a1 } } }));
        expect(drawn).toHaveLength(1);
        const [r0, r1] = radii(drawn[0]!);
        expect(r0).toBeCloseTo(0.42 * R + FLOAT_INSET_RADIAL_PX, 6);
        return r1! + FLOAT_INSET_RADIAL_PX;
      };
      expect(outer(chills.start, chills.end), `${vp.width}`).toBeCloseTo(0.76 * R, 6);
      expect(outer(other.start, other.end), `${vp.width}`).toBeCloseTo(0.92 * R, 6);
      // As much on one as on the other.
      expect(outer(chills.end - 0.02, other.start + 0.02), `${vp.width}`).toBeCloseTo(0.84 * R, 6);
    }
  });

  test('no label changes size as sensations open and close, wherever the camera is', () => {
    for (const { vp, o } of screens) {
      const cams = [null, 0, 1, 2].map((ring) => (l: typeof layout) => (ring === null ? wheelCamera(l, vp, 0, o) : ringFocusCamera(l, ring, vp, 0, o)));
      for (const cam of cams) {
        const { l, unfold, r, draw, at } = bodyOn(vp);
        draw(cam(l));
        const sizes = [...r.stats.sizes];
        for (const p of ['head/headache', 'whole-body/chills', 'urges/cry/frustrated']) {
          unfold.open(at(p), true);
          while (unfold.moving) {
            unfold.step(16, null);
            draw(cam(l));
            expect(r.stats.sizes, `${vp.width} ${p}`).toEqual(sizes);
          }
        }
      }
    }
  }, 20_000);

  test('opening a sensation never fits a label again', () => {
    const { unfold, r, draw, at } = bodyOn(whole);
    draw();
    unfold.open(at('whole-body/chills'), true);
    while (unfold.moving) {
      unfold.step(16, null);
      draw();
      expect(r.stats.labelFits).toBe(0);
    }
  });

  test("a feeling's word is never bigger than a sensation's, and a name fits its cell even squeezed", () => {
    for (const { vp, o } of screens) {
      for (const ring of [null, 0, 1, 2]) {
        const { l, r, draw } = bodyOn(vp);
        const cam = ring === null ? wheelCamera(l, vp, 0, o) : ringFocusCamera(l, ring, vp, 0, o);
        draw(cam);
        const [, sensation, feeling] = r.stats.sizes;
        expect(feeling, `${vp.width} ring ${ring}`).toBeLessThanOrEqual(sensation!);
        for (const k of [0, 1]) {
          const { inner, outer, segments } = l.rings[k]!;
          const width = Math.min(...segments.map((i) => l.segments[i]!.end - l.segments[i]!.start)) * narrowest(l);
          expect(r.stats.sizes[k], `${vp.width} ring ${ring} names ${k}`).toBeLessThanOrEqual(0.71 * width * ((inner + outer) / 2) * vp.radius * cam.scale + 1e-9);
        }
      }
    }
  });

  test('names are as big as the wheel they are on allows: half a pixel more, and one would not fit', () => {
    for (const { vp, o } of screens) {
      for (const ring of [null, 0, 1, 2]) {
        const { l, r, draw } = bodyOn(vp);
        const cam = ring === null ? wheelCamera(l, vp, 0, o) : ringFocusCamera(l, ring, vp, 0, o);
        draw(cam);
        const R = vp.radius * cam.scale;
        const [place, sensation, feeling] = r.stats.sizes as [number, number, number];
        const most = Math.floor(Math.min(16 * Math.max(cam.scale, 1), 24) * 2) / 2;
        /** Whether ring `k`'s longest word fits its depth at `px`, and its thinnest cell, `width` wide, holds it at `share` of its height. */
        const fits = (k: number, px: number, width: number, share: number): boolean => {
          const { inner, outer, segments } = l.rings[k]!;
          const long = Math.max(...segments.map((i) => fakeWidth(wheelCellLabel(l.segments[i]!.node), `600 ${px}px x`)));
          return px <= most && long <= (outer - inner) * R - 2 * LABEL_PAD && px <= share * width * ((inner + outer) / 2) * R + 1e-9;
        };
        const thinnest = (k: number): number => Math.min(...l.rings[k]!.segments.map((i) => l.segments[i]!.end - l.segments[i]!.start)) * narrowest(l);
        const at = `${vp.width} ring ${ring}`;
        expect([fits(1, sensation, thinnest(1), 0.71), fits(1, sensation + 0.5, thinnest(1), 0.71)], `${at} sensations`).toEqual([true, false]);
        // A place's name is at most 1.15 times a sensation's, and a feeling's word at most as big as one.
        const placed = (px: number): boolean => px <= 1.15 * sensation && fits(0, px, thinnest(0), 0.71);
        // Off screen with a feeling opened on a phone.
        if (place > 0) expect([placed(place), placed(place + 0.5)], `${at} places`).toEqual([true, false]);
        const open = l.segments[l.rings[2]!.segments[0]!]!.openWidth;
        const felt = (px: number): boolean => px <= sensation && fits(2, px, open, 0.55);
        expect([felt(feeling), felt(feeling + 0.5)], `${at} feelings`).toEqual([true, false]);
      }
    }
  });

  test('an opened word is never smaller than the others in its ring, and a short feeling stands out from them', () => {
    const small = { vp: { width: 320, height: 568, radius: 152 }, o: screens[0]!.o };
    for (const { vp, o } of [small, ...screens]) {
      for (const k of [1, 2]) {
        const { l, unfold, r, rec, draw } = bodyOn(vp);
        for (const i of l.rings[k]!.segments) {
          const s = l.segments[i]!;
          unfold.open(i, true);
          unfold.finish(null);
          const lit = litMask(l, i);
          draw(ringFocusCamera(l, k, vp, -s.mid, o), { selected: i, opened: true, lit, prevLit: lit });
          const px = pxOf(rec.fonts.find((f) => f.startsWith('800 '))!);
          expect(px, `${vp.width} ${s.path}`).toBeGreaterThanOrEqual(r.stats.sizes[k]!);
          if (s.path === 'whole-body/chills/awe') expect(px, `${vp.width} ${s.path}`).toBeGreaterThan(1.1 * r.stats.sizes[k]!);
        }
      }
    }
  }, 20_000);
});
