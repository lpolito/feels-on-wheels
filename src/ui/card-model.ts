// What the card shows for a word, with no page elements, so the Worker and the build can use it too (search pages spec §2).
import type { FeelingId, FeelingsDict } from '../data/types';
import { coreKind, definition, nodeLabel, sensationPhrase, t } from '../i18n';
import { siblings, type Home, type Layout, type Path } from '../model/layout';
import type { State } from '../state/store';

/**
 * A word the card links to: its segment, label, hue and path on the card's wheel. `emoji`: on the emoji wheel, shown in
 * place of the label, which stays its spoken name (emoji wheel spec §2).
 */
export type Row = { index: number; label: string; emoji?: string; hue: string; path: Path };

/** One block of an opened card (spec v2 §6.1). `inline` links sit in a row of words; the others are one per line. */
export type Section =
  /** `core`: on other wheels, the sentence naming the feeling's core feeling on the first wheel (spec v2.2 §4.4). */
  | { kind: 'text'; text: string; core?: { before: string; label: string; after: string; hue: string; wheel: string; path: Path } }
  | { kind: 'list'; heading: string; items: string[] }
  | { kind: 'links'; heading: string; inline: boolean; rows: Row[] }
  | { kind: 'jump'; label: string; wheel: string; path: Path };

export type CardModel =
  | { kind: 'none' }
  /** `wheel` + `index` identify the word: indices are per wheel (final review #1). `emoji`: on the emoji wheel. */
  | { kind: 'selected'; wheel: string; index: number; title: string; emoji?: string; hue: string }
  | {
      kind: 'opened';
      wheel: string;
      index: number;
      title: string;
      /** On the emoji wheel, shown before the title (emoji wheel spec §2). */
      emoji?: string;
      hue: string;
      /** The opened word's path on its wheel. */
      path: Path;
      /** Ancestors, root first. */
      crumbs: Row[];
      sections: Section[];
    };

/** Where a feeling on another wheel jumps to: the first wheel's id and each feeling's place on it. */
export interface JumpContext { wheel: string; home: Map<FeelingId, Home> }

/**
 * Spec v2 §6.2: the sections follow the node's kind and its parent's kind, never the wheel. `jump` is given only on
 * wheels other than the first.
 */
export function cardModel(layout: Layout, feelings: FeelingsDict, s: State, given?: JumpContext): CardModel {
  if (s.selected === null) return { kind: 'none' };
  // Emoji wheel spec §2: its card shows emoji for words, and never links to another wheel.
  const emojiOn = layout.labels === 'emoji';
  const jump = emojiOn ? undefined : given;
  const emojiFor = (n: Layout['segments'][number]['node']): { emoji: string } | Record<string, never> => {
    const e = emojiOn && n.kind === 'feeling' ? feelings[n.id]?.emoji : undefined;
    return e ? { emoji: e } : {};
  };
  const seg = layout.segments[s.selected]!;
  const title = nodeLabel(seg.node);
  if (!s.opened) return { kind: 'selected', wheel: layout.wheelId, index: seg.index, title, ...emojiFor(seg.node), hue: seg.hue };
  const row = (i: number): Row => {
    const x = layout.segments[i]!;
    return { index: i, label: nodeLabel(x.node), ...emojiFor(x.node), hue: x.hue, path: x.path };
  };
  const crumbs: Row[] = [];
  for (let i = seg.parent; i >= 0; i = layout.segments[i]!.parent) crumbs.unshift(row(i));
  const children = seg.children.map(row);
  const sections: Section[] = [];
  if (seg.node.kind === 'feeling') {
    const id = seg.node.id;
    const home = jump?.home.get(id);
    // Spec v2.2 §4.4: name the core feeling, unless this is one (its home is a single segment).
    const coreId = home && home.path.includes('/') ? home.path.split('/')[0]! : null;
    sections.push(jump && home && coreId
      ? { kind: 'text', text: definition(id), core: { ...coreKind(coreId), hue: home.hue, wheel: jump.wheel, path: coreId } }
      : { kind: 'text', text: definition(id) });
    const notice = (feelings[id]?.sensations ?? []).map(sensationPhrase);
    if (notice.length > 0) sections.push({ kind: 'list', heading: t('youMightNotice'), items: notice });
    if (children.length > 0) {
      sections.push({ kind: 'links', heading: t('narrowDown'), inline: false, rows: children });
    } else if (seg.ring === layout.rings.length - 1) {
      // Close to is for the outer ring's words. A middle word with nothing under it (only on the emoji wheel, where
      // most middle words have no outer emoji) shows no links: its dozen siblings are the wheel, not words close to it.
      const parent = seg.parent >= 0 ? layout.segments[seg.parent]!.node.kind : null;
      const rows = siblings(layout, seg.index).map(row);
      const heading = parent === 'sensation' ? t('couldAlsoBe') : t('closeTo');
      if (rows.length > 0) sections.push({ kind: 'links', heading, inline: true, rows });
    }
    if (jump && home) sections.push({ kind: 'jump', label: t('seeOnWheel', { label: title }), wheel: jump.wheel, path: home.path });
  } else if (children.length > 0) {
    const heading = seg.node.kind === 'sensation' ? t('couldBe') : t('narrowDown');
    sections.push({ kind: 'links', heading, inline: false, rows: children });
  }
  return { kind: 'opened', wheel: layout.wheelId, index: seg.index, title, ...emojiFor(seg.node), hue: seg.hue, path: seg.path, crumbs, sections };
}
