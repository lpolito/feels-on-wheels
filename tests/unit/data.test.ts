import { describe, expect, test, vi } from 'vitest';
import { DataError, loadData, nodeRef, validateLocale, validateWheel } from '../../src/data/load';
import { wheelSources } from '../../src/data/wheels/index';
import type { FeelingsDict, Locale, Wheel, WheelNode } from '../../src/data/types';
import { baseForm, definitionFaults, happenedFaults, layoutFaults, onceFaults } from './wheel-rules';
import { label, setLocale, t } from '../../src/i18n';

const { wheel, wheels, feelings, locale } = loadData();
const body = wheels.find((w) => w.id === 'body')!;
const ids = () => ({ sensations: new Set(Object.keys(locale.sensations)), areas: new Set(Object.keys(locale.areas)) });

function walk(nodes: WheelNode[], depth: number, visit: (n: WheelNode, d: number) => void): void {
  for (const n of nodes) {
    visit(n, depth);
    if (n.children) walk(n.children, depth + 1, visit);
  }
}

function countByDepth(w: Wheel): number[] {
  const counts = [0, 0, 0];
  walk(w.children, 0, (_n, d) => { counts[d] = (counts[d] ?? 0) + 1; });
  return counts;
}

describe('core wheel data', () => {
  test('core wheel has 6 core, 45 middle, 111 outer positions', () => {
    expect(countByDepth(wheel)).toEqual([6, 45, 111]);
  });

  test('core order is Happy, Angry, Love, Sad, Bad, Scared, like a color wheel with opposites facing', () => {
    expect(wheel.children.map((n) => nodeRef(n).id)).toEqual([
      'happy', 'angry', 'love', 'sad', 'bad', 'scared',
    ]);
  });

  test('every node feeling exists in feelings.json', () => {
    walk(wheel.children, 0, (n) => expect(feelings[nodeRef(n).id], nodeRef(n).id).toBeDefined());
  });

  test('only depth-0 nodes declare hue and every core has one', () => {
    walk(wheel.children, 0, (n, d) => {
      if (d === 0) expect(n.hue, nodeRef(n).id).toBeTruthy();
      else expect(n.hue, nodeRef(n).id).toBeUndefined();
    });
  });

  test('labels: Optimistic without leading space, and none with a space at either end', () => {
    setLocale(locale);
    expect(label('optimistic')).toBe('Optimistic');
    for (const l of Object.values(locale.feelings).map((f) => f.label)) expect(l).toBe(l.trim());
  });

  test('duplicate words share one feeling id', () => {
    const uses = new Map<string, number>();
    walk(wheel.children, 0, (n) => uses.set(nodeRef(n).id, (uses.get(nodeRef(n).id) ?? 0) + 1));
    for (const id of ['betrayed', 'empty']) {
      expect(uses.get(id), id).toBe(2);
    }
  });
});

describe('validation', () => {
  test('validateWheel needs start to name one of its center nodes', () => {
    for (const start of [undefined, 42, 'nope', 'annoyed']) {
      const bad = structuredClone(wheel) as unknown as Record<string, unknown>;
      bad['start'] = start;
      expect(() => validateWheel(bad, feelings, ids()), String(start)).toThrow(DataError);
    }
  });

  test('the feelings wheel starts on Happy, the body wheel on Whole body, and the emoji wheel on Happy', () => {
    expect(wheels.map((w) => [w.id, w.start])).toEqual([['core', 'happy'], ['body', 'whole-body'], ['emoji', 'happy']]);
  });

  test('validateWheel refuses a bad opens (good feelings spec §1)', () => {
    const { rings } = body.opens!;
    const good = { cells: 124, coreCells: 13, rim: 0.92, rings };
    expect(() => validateWheel({ ...structuredClone(body), opens: good }, feelings, ids())).not.toThrow();
    // The rim starts inside the outer ring, 0.76 to 1.
    for (const opens of [{ ...good, cells: 0 }, { ...good, coreCells: 1.5 }, { ...good, rings: rings.slice(1) }, { ...good, rim: undefined }, { ...good, rim: 0.76 }, { ...good, rim: 1 }, 'yes']) {
      const bad = { ...structuredClone(body), opens };
      expect(() => validateWheel(bad, feelings, ids()), JSON.stringify(opens)).toThrow(DataError);
    }
  });

  test('validateWheel throws DataError on unknown feeling id', () => {
    const bad = structuredClone(wheel);
    bad.children[0]!.feeling = 'nope';
    expect(() => validateWheel(bad, feelings, ids())).toThrow(DataError);
  });

  test('validateWheel throws DataError on rings not ascending/contiguous', () => {
    const bad = structuredClone(wheel);
    bad.rings = [{ inner: 0.12, outer: 0.32 }, { inner: 0.4, outer: 0.62 }, { inner: 0.62, outer: 1 }];
    expect(() => validateWheel(bad, feelings, ids())).toThrow(DataError);
    const bad2 = structuredClone(wheel);
    bad2.rings = [{ inner: 0.32, outer: 0.12 }, { inner: 0.12, outer: 0.62 }, { inner: 0.62, outer: 1 }];
    expect(() => validateWheel(bad2, feelings, ids())).toThrow(DataError);
  });

  test('every wheel of words but the first needs backTo text (wheel and card spec §2); the emoji wheel never jumps, so needs none', () => {
    expect(locale.wheels['body']!.backTo).toBe('Back to the body wheel');
    const broken = structuredClone(locale);
    delete broken.wheels['body']!.backTo;
    expect(() => validateLocale(broken, feelings, wheels)).toThrow(DataError);
    const first = structuredClone(locale);
    delete first.wheels['core']!.backTo;
    expect(() => validateLocale(first, feelings, wheels)).not.toThrow();
    expect(locale.wheels['emoji']!.backTo).toBeUndefined();
  });

  test("an emoji wheel needs its own preview alt text, since its images show emoji, not wedges (emoji previews spec); other wheels use the page's", () => {
    const broken = structuredClone(locale);
    delete broken.wheels['emoji']!.imageAlt;
    expect(() => validateLocale(broken, feelings, wheels)).toThrow(DataError);
    expect(locale.wheels['body']!.imageAlt).toBeUndefined();
    expect(() => validateLocale(locale, feelings, wheels)).not.toThrow();
  });

  test('validateWheel: on an emoji wheel, every feeling needs an emoji, and none repeats under one core; different cores may share one', () => {
    const emoji = wheels.find((w) => w.id === 'emoji')!;
    expect(() => validateWheel(structuredClone(emoji), feelings, ids())).not.toThrow();
    const noEmoji = structuredClone(feelings);
    delete noEmoji['amazed']!.emoji;
    expect(() => validateWheel(structuredClone(emoji), noEmoji, ids())).toThrow(DataError);
    const repeated = structuredClone(feelings);
    repeated['amazed']!.emoji = repeated['happy']!.emoji;
    expect(() => validateWheel(structuredClone(emoji), repeated, ids())).toThrow(DataError);
    const shared = structuredClone(feelings);
    shared['amazed']!.emoji = shared['sad']!.emoji;
    expect(() => validateWheel(structuredClone(emoji), shared, ids())).not.toThrow();
    const sensation = structuredClone(emoji) as unknown as { children: unknown[] };
    sensation.children[0] = { sensation: 'racing-heart', hue: 'happy' };
    expect(() => validateWheel(sensation, feelings, ids())).toThrow(DataError);
    const odd = { ...structuredClone(emoji), labels: 'pictures' };
    expect(() => validateWheel(odd, feelings, ids())).toThrow(DataError);
  });

  test('every feeling and every sensation id used has a locale label', () => {
    for (const id of Object.keys(feelings)) {
      expect(locale.feelings[id]?.label, id).toBeTruthy();
      for (const s of feelings[id]!.sensations) expect(locale.sensations[s], s).toBeTruthy();
    }
    const broken = structuredClone(locale);
    delete broken.feelings['angry'];
    expect(() => validateLocale(broken, feelings, wheels)).toThrow(DataError);
  });

  test('every sensation a card lists has its card phrase, and a missing one is caught', () => {
    for (const id of Object.keys(feelings)) {
      for (const s of feelings[id]!.sensations) expect(locale.sensationPhrases[s], s).toBeTruthy();
    }
    const broken = structuredClone(locale);
    delete broken.sensationPhrases['racing-heart'];
    expect(() => validateLocale(broken, feelings, wheels)).toThrow(/missing card phrase "racing-heart"/);
  });
});

const AREAS: [string, string[]][] = [
  ['head', ['headache', 'foggy-head', 'lightheaded', 'hot-face']],
  ['throat', ['heart-in-throat', 'lump-in-throat', 'tight-throat', 'dry-mouth', 'clenched-teeth']],
  ['shoulders', ['tense-shoulders', 'weight-on-shoulders']],
  ['hands', ['tight-fists', 'shaky-hands', 'sweaty-palms', 'cold-hands']],
  ['chest', ['racing-heart', 'tight-chest', 'short-breath', 'hollow-chest', 'heavy-heart']],
  ['stomach', ['knot-in-stomach', 'sinking-feeling', 'butterflies', 'queasy']],
  ['whole-body', ['restless', 'buzzing', 'chills', 'frozen', 'skin-crawling', 'heaviness', 'drained', 'numb-empty', 'nothing-much', 'weak-knees']],
  ['urges', ['run', 'hide', 'lash-out', 'back-away', 'fix-things', 'be-close', 'be-alone', 'give-up', 'numb-out', 'sleep', 'cry', 'control-things']],
];

describe('body wheel data', () => {
  test("body wheel has 8 areas and 46 sensations, in spec §3 order (less the changes file, and Heart in throat before Lump in throat so Scared's color doesn't run on)", () => {
    expect(body.children.map((n) => nodeRef(n))).toEqual(AREAS.map(([id]) => ({ kind: 'area', id })));
    body.children.forEach((a, i) => {
      expect((a.children ?? []).map((n) => nodeRef(n)), AREAS[i]![0]).toEqual(AREAS[i]![1].map((id) => ({ kind: 'sensation', id })));
    });
    expect(body.children.flatMap((a) => a.children ?? []).length).toBe(46);
  });

  test('body wheel has 124 feeling cells', () => {
    expect(body.children.flatMap((a) => a.children ?? []).reduce((n, s) => n + (s.children ?? []).length, 0)).toBe(124);
  });

  test('area labels', () => {
    expect(locale.areas).toEqual({ head: 'Head/face', throat: 'Throat/mouth', shoulders: 'Shoulders', hands: 'Hands', chest: 'Chest', stomach: 'Stomach', 'whole-body': 'Whole body', urges: 'Urges' });
  });

  test('the body wheel still starts on Whole body', () => {
    expect(body.start).toBe('whole-body');
  });

  test('body wheel: no two feelings under a sensation from the same line (parent, child, or grandparent)', () => {
    // Every place each feeling sits on the feelings wheel, as its path of ids from the core.
    const paths = new Map<string, string[][]>();
    const visit = (n: WheelNode, above: string[]) => {
      const path = [...above, nodeRef(n).id];
      paths.set(path.at(-1)!, [...(paths.get(path.at(-1)!) ?? []), path]);
      for (const c of n.children ?? []) visit(c, path);
    };
    for (const c of wheel.children) visit(c, []);
    const inLine = (a: string[], b: string[]) => a.every((id, i) => i >= b.length || b[i] === id);
    for (const s of body.children.flatMap((a) => a.children ?? [])) {
      const fs = (s.children ?? []).map((k) => nodeRef(k).id);
      for (const [i, a] of fs.entries()) {
        for (const b of fs.slice(i + 1)) {
          const clash = paths.get(a)!.some((pa) => paths.get(b)!.some((pb) => inLine(pa, pb)));
          expect(clash, `${nodeRef(s).id}: ${a} and ${b}`).toBe(false);
        }
      }
    }
  });

  test('body wheel: every sensation has 2 or 3 feeling children, each a known feeling', () => {
    for (const s of body.children.flatMap((a) => a.children ?? [])) {
      const kids = s.children ?? [];
      expect(kids.length, nodeRef(s).id).toBeGreaterThanOrEqual(2);
      expect(kids.length, nodeRef(s).id).toBeLessThanOrEqual(3);
      for (const k of kids) {
        expect(nodeRef(k).kind).toBe('feeling');
        expect(feelings[nodeRef(k).id], nodeRef(k).id).toBeDefined();
        expect(k.children).toBeUndefined();
      }
    }
  });

  test('the wheel list is core, body, then emoji; core and body suggest each other, and emoji suggests core', () => {
    expect(wheels.map((w) => w.id)).toEqual(['core', 'body', 'emoji']);
    expect(loadData().suggests).toEqual({ core: 'body', body: 'core', emoji: 'core' });
    expect(loadData().wheel).toBe(loadData().wheels[0]);
  });
});

describe('validateWheel: node kinds', () => {
  const cases: [string, (w: typeof body) => void][] = [
    ['no kind', (w) => { delete w.children[0]!.area; }],
    ['two kinds', (w) => { w.children[0]!.feeling = 'angry'; }],
    ['unknown area', (w) => { w.children[0]!.area = 'elbow'; }],
    ['unknown sensation', (w) => { w.children[0]!.children![0]!.sensation = 'itchy'; }],
    ['unknown feeling', (w) => { w.children[0]!.children![0]!.children![0]!.feeling = 'nope'; }],
    ['hue off the center', (w) => { w.children[0]!.children![0]!.hue = 'head'; }],
    ['center without hue', (w) => { delete w.children[0]!.hue; }],
  ];
  for (const [name, mutate] of cases) {
    test(`validateWheel rejects ${name}`, () => {
      const bad = structuredClone(body);
      mutate(bad);
      expect(() => validateWheel(bad, feelings, ids())).toThrow(DataError);
    });
  }

  test('the real body wheel validates', () => {
    expect(() => validateWheel(structuredClone(body), feelings, ids())).not.toThrow();
  });
});

describe('loadData and validateLocale: wheels', () => {
  test('loadData rejects duplicate wheel ids', () => {
    expect(() => loadData([wheelSources[0]!, { ...wheelSources[0]!, suggests: 'core' }])).toThrow(DataError);
  });

  test('validateLocale rejects a missing wheels entry', () => {
    const broken = structuredClone(locale);
    delete broken.wheels['body'];
    expect(() => validateLocale(broken, feelings, wheels)).toThrow(DataError);
    const partial = structuredClone(locale);
    partial.wheels['body'] = { ...partial.wheels['body']!, hintLink: '' };
    expect(() => validateLocale(partial, feelings, wheels)).toThrow(DataError);
  });

  test('every core feeling has kind with one {link} and a kindLink (spec v2.2 §4.4)', () => {
    for (const n of wheel.children) {
      const f = locale.feelings[n.feeling!]!;
      expect(f.kind, n.feeling).toMatch(/^[^{]*\{link\}[^{]*$/);
      expect(f.kindLink, n.feeling).toBeTruthy();
    }
  });

  test('every wheel has both instruction lines, each with {link}', () => {
    for (const id of ['core', 'body']) {
      expect(locale.wheels[id]!.hintTouch, id).toBe('Tap, spin, or zoom to explore, or {link}.');
      expect(locale.wheels[id]!.hintPointer, id).toBe('Click, spin, zoom, or use the arrow keys to explore, or {link}.');
    }
    const partial = structuredClone(locale);
    const { hintTouch: _drop, ...rest } = partial.wheels['body']!;
    partial.wheels['body'] = rest as typeof partial.wheels['body'];
    expect(() => validateLocale(partial, feelings, wheels)).toThrow(/hintTouch/);
  });

  test('each wheel\'s message has its question as hintTitle (spec v2.2 §5)', () => {
    expect(locale.wheels['core']!.hintTitle).toBe('How are you feeling?');
    expect(locale.wheels['body']!.hintTitle).toBe('What do you notice in your body?');
    const partial = structuredClone(locale);
    partial.wheels['body'] = { ...partial.wheels['body']!, hintTitle: '' };
    expect(() => validateLocale(partial, feelings, wheels)).toThrow(/hintTitle/);
  });

  test('angry takes "An", happy takes "A"', () => {
    expect(locale.feelings['angry']!.kind).toBe('An {link} feeling.');
    expect(locale.feelings['happy']!.kind).toBe('A {link} feeling.');
    expect(locale.feelings['happy']!.kindLink).toBe('happy');
  });

  test('validateLocale rejects a core feeling without kind, kindLink or exactly one {link}', () => {
    const noKind = structuredClone(locale);
    delete noKind.feelings['scared']!.kind;
    expect(() => validateLocale(noKind, feelings, wheels)).toThrow(/scared.*kind/);
    const noLink = structuredClone(locale);
    noLink.feelings['scared']!.kindLink = '';
    expect(() => validateLocale(noLink, feelings, wheels)).toThrow(/scared.*kindLink/);
    const twice = structuredClone(locale);
    twice.feelings['scared']!.kind = 'A {link} {link} feeling.';
    expect(() => validateLocale(twice, feelings, wheels)).toThrow(/scared.*kind/);
  });

  test.each(['switchName', 'title'] as const)('validateLocale accepts %s and rejects an empty one', (key) => {
    const named = structuredClone(locale);
    named.wheels['body'] = { ...named.wheels['body']!, [key]: 'Body sensations' };
    expect(() => validateLocale(named, feelings, wheels)).not.toThrow();
    const empty = structuredClone(locale);
    empty.wheels['body'] = { ...empty.wheels['body']!, [key]: '' };
    expect(() => validateLocale(empty, feelings, wheels)).toThrow(new RegExp(`empty "${key}"`));
  });

  test('validateLocale rejects a missing area label', () => {
    const broken = structuredClone(locale);
    delete broken.areas['chest'];
    expect(() => validateLocale(broken, feelings, wheels)).toThrow(DataError);
  });
});

describe('i18n', () => {
  test('t replaces {name} vars and returns key for missing', () => {
    setLocale(locale);
    expect(t('inPath', { label: 'Irritable', path: 'Angry, Aggressive' })).toBe('Irritable. In Angry, Aggressive.');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(t('definitely.missing')).toBe('definitely.missing');
    expect(warn).toHaveBeenCalledTimes(1);
    t('definitely.missing');
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('feelings wheel rules (opinionated wheel spec §3)', () => {
  const labels = (l: Locale = locale) => Object.fromEntries(Object.entries(l.feelings).map(([id, f]) => [id, f.label]));
  const at = (w: Wheel, path: string): WheelNode => {
    let nodes = w.children;
    let n: WheelNode | undefined;
    for (const id of path.split('/')) { n = nodes.find((c) => nodeRef(c).id === id)!; nodes = n.children ?? []; }
    return n!;
  };
  const clone = (): Wheel => structuredClone(wheel);

  test('base forms: Love and Loved are one word, Energetic and energy are not', () => {
    expect(baseForm('Loved', new Set(['love']))).toBe('love');
    expect(baseForm('Loved', new Set())).toBe('loved');
    expect(baseForm('Energetic', new Set(['energy']))).toBe('energetic');
  });

  test('once: no label twice, comparing base forms, except a word under two cores', () => {
    expect(onceFaults(wheel, labels())).toEqual([]);
    const loved = clone();
    at(loved, 'love/affection').children!.push({ feeling: 'loved' });
    expect(onceFaults(loved, { ...labels(), loved: 'Loved' }).join('\n')).toMatch(/Loved/);
    const thrice = clone();
    at(thrice, 'sad/lonely').children!.push({ feeling: 'betrayed' });
    expect(onceFaults(thrice, labels())).toHaveLength(1);
    const threeCores = clone();
    at(threeCores, 'bad/confused').children!.push({ feeling: 'betrayed' });
    expect(onceFaults(threeCores, labels()).join('\n')).toMatch(/Betrayed/);
  });

  test('layout: every middle word has 2 or 3 outer words', () => {
    expect(layoutFaults(wheel)).toEqual([]);
    const four = clone();
    at(four, 'angry/annoyed').children!.push({ feeling: 'envious' });
    expect(layoutFaults(four).join('\n')).toMatch(/annoyed/);
    const one = clone();
    at(one, 'angry/jealous').children!.pop();
    expect(layoutFaults(one).join('\n')).toMatch(/jealous/);
  });

  test('what happened: every tagged feeling is on the outer ring', () => {
    expect(happenedFaults(wheel, feelings)).toEqual([]);
    const tagged: FeelingsDict = { ...feelings, hurt: { ...feelings['hurt']!, whatHappened: true } };
    expect(happenedFaults(wheel, tagged).join('\n')).toMatch(/hurt/);
    expect(Object.keys(feelings).filter((id) => feelings[id]!.whatHappened).sort()).toEqual([
      'abandoned', 'accepted', 'betrayed', 'cared-for', 'cheated', 'flattered', 'forgiven', 'honored', 'humiliated',
      'insulted', 'left-out', 'misunderstood', 'pressured', 'provoked', 'reassured', 'rejected', 'safe', 'trapped',
      'unappreciated', 'understood', 'used', 'valued', 'vindicated', 'violated',
    ]);
  });

  test("definitions: no card uses its own label or a sibling's, comparing base forms", () => {
    expect(definitionFaults(wheel, locale)).toEqual([]);
    const withDef = (id: string, definition: string): Locale => {
      const l = structuredClone(locale);
      l.feelings[id] = { ...l.feelings[id]!, definition };
      return l;
    };
    expect(definitionFaults(wheel, withDef('annoyed', 'Feeling annoyed.'))).toHaveLength(1);
    expect(definitionFaults(wheel, withDef('provoked', 'Irritable because someone wants a reaction.')).join('\n')).toMatch(/Irritable/);
    expect(definitionFaults(wheel, withDef('rejected', 'A sense of betrayal.'))).toEqual([]);
    expect(definitionFaults(wheel, withDef('rejected', 'Hurt at being pushed away.'))).toEqual([]);
    expect(definitionFaults(wheel, withDef('lonely', 'Something hurtful happened.'))).toEqual([]);
    expect(definitionFaults(wheel, withDef('lonely', 'It hurts.')).join('\n')).toMatch(/Hurt/);
  });
});
