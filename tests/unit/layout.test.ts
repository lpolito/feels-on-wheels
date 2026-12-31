import { describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import { buildLayout, homes, litMask, ringNeighbor, siblings } from '../../src/model/layout';
import type { Wheel } from '../../src/data/types';

const { wheel, wheels } = loadData();
const layout = buildLayout(wheel);
const bodyLayout = buildLayout(wheels[1]!, homes(layout));
const bodyHue = (p: string): string => bodyLayout.segments[bodyLayout.byPath.get(p)!]!.hue;
const TAU = Math.PI * 2;
const idx = (path: string): number => {
  const i = layout.byPath.get(path);
  if (i === undefined) throw new Error(`no segment ${path}`);
  return i;
};
const lit = (m: Uint8Array): string[] =>
  layout.segments.filter((s) => m[s.index] === 1).map((s) => s.path).sort();

describe('buildLayout', () => {
  test("layout.start is the wheel's start segment, on ring 0", () => {
    const s = layout.segments[layout.start]!;
    expect([s.path, s.ring]).toEqual(['happy', 0]);
  });

  test('segment angles in each ring tile [0, 2π) with no gaps', () => {
    for (const ring of layout.rings) {
      let prevEnd = 0;
      let total = 0;
      ring.segments.forEach((i, k) => {
        const s = layout.segments[i]!;
        expect(s.start).toBeCloseTo(prevEnd, 9);
        expect(ring.starts[k]).toBe(s.start);
        expect(s.mid).toBeCloseTo((s.start + s.end) / 2, 12);
        total += s.end - s.start;
        prevEnd = s.end;
      });
      expect(total).toBeCloseTo(TAU, 9);
      expect(prevEnd).toBeCloseTo(TAU, 9);
    }
  });

  test('segment width is proportional to leafCount', () => {
    const angry = layout.segments[idx('angry')]!;
    expect(angry.leafCount).toBe(18);
    expect(angry.end - angry.start).toBeCloseTo((18 / 111) * TAU, 12);
    expect(layout.segments.filter((s) => s.ring === 2).every((s) => s.leafCount === 1)).toBe(true);
  });

  test('children lie within the parent angle range', () => {
    for (const s of layout.segments) {
      for (const c of s.children) {
        const child = layout.segments[c]!;
        expect(child.parent).toBe(s.index);
        expect(child.ring).toBe(s.ring + 1);
        expect(child.start).toBeGreaterThanOrEqual(s.start - 1e-12);
        expect(child.end).toBeLessThanOrEqual(s.end + 1e-12);
      }
    }
  });

  test('paths are unique and byPath round-trips', () => {
    expect(layout.segments).toHaveLength(162);
    expect(layout.byPath.size).toBe(162);
    for (const s of layout.segments) expect(layout.byPath.get(s.path)).toBe(s.index);
    expect(layout.segments[idx('angry/annoyed/irritable')]!.node).toEqual({ kind: 'feeling', id: 'irritable' });
    expect(layout.segments[idx('angry/annoyed/irritable')]!.hue).toBe('angry');
    expect(layout.segments[idx('angry')]!.parent).toBe(-1);
    expect(layout.wheelId).toBe('core');
  });

  test('rings carry their radii', () => {
    expect(layout.rings.map((r) => [r.inner, r.outer])).toEqual([[0.12, 0.32], [0.32, 0.62], [0.62, 1]]);
  });
});

describe('litMask', () => {
  test('litMask(selected=annoyed) lights exactly angry, annoyed, provoked, irritable, impatient', () => {
    expect(lit(litMask(layout, idx('angry/annoyed')))).toEqual(
      ['angry', 'angry/annoyed', 'angry/annoyed/impatient', 'angry/annoyed/irritable', 'angry/annoyed/provoked'],
    );
  });

  test('litMask(selected=angry) lights all 26 Angry segments', () => {
    const paths = lit(litMask(layout, idx('angry')));
    expect(paths).toHaveLength(26);
    expect(paths.every((p) => p.startsWith('angry'))).toBe(true);
  });

  test('litMask(selected=irritable) lights only the path', () => {
    expect(lit(litMask(layout, idx('angry/annoyed/irritable')))).toEqual(
      ['angry', 'angry/annoyed', 'angry/annoyed/irritable'],
    );
  });

  test('litMask(null) lights all, and reuses out', () => {
    const out = new Uint8Array(162);
    const m = litMask(layout, null, out);
    expect(m).toBe(out);
    expect(lit(m)).toHaveLength(162);
    litMask(layout, idx('sad'), out);
    expect(lit(out)).toHaveLength(31);
  });
});

describe('neighbors', () => {
  test('ringNeighbor wraps last→first', () => {
    const outer = layout.rings[2]!.segments;
    expect(ringNeighbor(layout, outer[outer.length - 1]!, 1)).toBe(outer[0]);
    expect(ringNeighbor(layout, outer[0]!, -1)).toBe(outer[outer.length - 1]);
    expect(ringNeighbor(layout, idx('angry'), 1)).toBe(idx('love'));
  });

  test('siblings excludes self', () => {
    expect(siblings(layout, idx('angry/jealous/envious'))).toEqual([idx('angry/jealous/possessive')]);
    expect(siblings(layout, idx('angry'))).toHaveLength(5);
  });
});

describe('nodes, homes and the hue rule (v2 §5.1)', () => {
  test("core wheel: every feeling has its home's hue, except the second places of repeated feelings", () => {
    const h = homes(layout);
    const second = new Set(['sad/hurt/betrayed', 'bad/numb/empty']);
    for (const s of layout.segments) {
      if (second.has(s.path)) expect(s.hue, s.path).not.toBe(h.get(s.node.id)!.hue);
      else expect(s.hue, s.path).toBe(h.get(s.node.id)!.hue);
    }
  });

  test('body wheel: areas and sensations take the area hue, feelings their core hue', () => {
    expect(bodyHue('chest')).toBe('chest');
    expect(bodyHue('chest/racing-heart')).toBe('chest');
    expect(bodyHue('chest/racing-heart/scared')).toBe('scared');
    expect(bodyHue('chest/racing-heart/angry')).toBe('angry');
    expect(bodyHue('chest/racing-heart/excited')).toBe('happy');
  });

  test('homes uses the first position for repeated feelings', () => {
    const h = homes(layout);
    expect(h.get('betrayed')).toEqual({ path: 'angry/resentful/betrayed', hue: 'angry' });
    expect(h.get('empty')).toEqual({ path: 'sad/grief/empty', hue: 'sad' });
    expect(h.get('scared')).toEqual({ path: 'scared', hue: 'scared' });
  });

  test('body paths join node ids', () => {
    const i = bodyLayout.byPath.get('chest/racing-heart/scared');
    expect(i).toBeDefined();
    expect(bodyLayout.segments[i!]!.node).toEqual({ kind: 'feeling', id: 'scared' });
    expect(bodyLayout.segments[bodyLayout.byPath.get('chest')!]!.node).toEqual({ kind: 'area', id: 'chest' });
    expect(bodyLayout.segments[bodyLayout.byPath.get('chest/racing-heart')!]!.node).toEqual({ kind: 'sensation', id: 'racing-heart' });
    expect(bodyLayout.wheelId).toBe('body');
  });
});

describe('labels (emoji wheel spec §5)', () => {
  test("buildLayout copies labels: the emoji wheel's are emoji, the others' are words", () => {
    const home = homes(layout);
    expect(layout.labels).toBe('words');
    expect(bodyLayout.labels).toBe('words');
    expect(buildLayout(wheels.find((w) => w.id === 'emoji')!, home).labels).toBe('emoji');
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
  test("the last cell of a ring keeps its own end; it isn't stretched to 2π", () => {
    const noEmpty: Wheel = { ...gapped, children: [gapped.children[0]!, { feeling: 'sad', hue: 'sad', children: [{ feeling: 'grief' }] }] };
    const L = buildLayout(noEmpty);
    const awe = L.segments[L.byPath.get('happy/amazed/awe')!]!;
    expect(awe.end).toBeCloseTo(TAU / 4, 12);
    expect(awe.mid).toBeCloseTo(TAU / 8, 12);
  });

  test('every cell still lies within its parent', () => {
    const L = buildLayout(gapped);
    for (const s of L.segments) {
      for (const c of s.children) {
        const child = L.segments[c]!;
        expect(child.parent).toBe(s.index);
        expect(child.ring).toBe(s.ring + 1);
        expect(child.start).toBeGreaterThanOrEqual(s.start - 1e-12);
        expect(child.end).toBeLessThanOrEqual(s.end + 1e-12);
      }
    }
  });
});

describe('the body wheel opens its outer ring (good feelings spec §1)', () => {
  const widthOf = (s: { start: number; end: number }): number => s.end - s.start;

  test('it rests as even cells in a thinner ring, with words sized as if it had 124 feelings', () => {
    expect(bodyLayout.rings.map((r) => r.inner).concat(1)).toEqual([0.12, 0.42, 0.76, 1]);
    const outer = bodyLayout.rings[2]!.segments.map((i) => bodyLayout.segments[i]!);
    for (const s of outer) {
      expect(widthOf(s), s.path).toBeCloseTo((2 * Math.PI) / outer.length, 9);
      expect(s.sized, s.path).toBeCloseTo((2 * Math.PI) / 124, 9);
      expect(s.openWidth, s.path).toBeCloseTo(2 * widthOf(s), 9);
      expect(s.wordAlpha, s.path).toBe(0);
    }
    for (const ring of [0, 1]) {
      for (const i of bodyLayout.rings[ring]!.segments) {
        const s = bodyLayout.segments[i]!;
        expect(s.sized, s.path).toBeCloseTo((s.leafCount * 2 * Math.PI) / 124, 9);
        expect(s.openWidth, s.path).toBeCloseTo((ring === 1 ? 2 : 1) * widthOf(s), 9);
        expect(s.wordAlpha, s.path).toBe(1);
      }
    }
  });

  test('at rest its feelings are a rim, and its sensations reach out to meet them', () => {
    const edges = [[0.12, 0.42], [0.42, 0.92], [0.92, 1]];
    for (const s of bodyLayout.segments) expect([s.inner, s.outer], s.path).toEqual(edges[s.ring]);
  });

  test('the other wheels have no opens: every cell fills its ring, is sized by its own width, and shows its word', () => {
    for (const l of [layout, buildLayout(wheels.find((w) => w.id === 'emoji')!)]) {
      expect(l.opens).toBeUndefined();
      for (const s of l.segments) {
        expect([s.sized, s.openWidth, s.wordAlpha], s.path).toEqual([widthOf(s), widthOf(s), 1]);
        expect([s.inner, s.outer], s.path).toEqual([l.rings[s.ring]!.inner, l.rings[s.ring]!.outer]);
      }
    }
  });
});
