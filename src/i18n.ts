import { fill } from './fill';
import { emojiOf } from './data/emoji';
import type { FeelingId, Locale, NodeRef, SensationId, WheelText } from './data/types';

let active: Locale | null = null;
const warned = new Set<string>();

export function setLocale(l: Locale): void {
  active = l;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = l.meta.lang;
    document.documentElement.dir = l.meta.dir;
  }
}

function missing(key: string): string {
  if (!warned.has(key)) {
    warned.add(key);
    console.warn(`i18n: missing string "${key}"`);
  }
  return key;
}

export function t(key: string, vars?: Record<string, string>): string {
  const s = active?.ui[key];
  if (s === undefined) return missing(key);
  return fill(s, vars);
}

export function label(id: FeelingId): string {
  return active?.feelings[id]?.label ?? missing(`feelings.${id}.label`);
}

export function definition(id: FeelingId): string {
  return active?.feelings[id]?.definition ?? missing(`feelings.${id}.definition`);
}

/** Spec v2.2 §4.4: a core feeling's "A {link} feeling.", split around its link text. */
export function coreKind(id: FeelingId): { before: string; label: string; after: string } {
  const f = active?.feelings[id];
  const kind = f?.kind ?? missing(`feelings.${id}.kind`);
  const [before = '', after = ''] = kind.split('{link}');
  return { before, label: f?.kindLink ?? missing(`feelings.${id}.kindLink`), after };
}

export function sensationLabel(id: SensationId): string {
  return active?.sensations[id] ?? missing(`sensations.${id}`);
}

/** How a feeling's card lists a sensation ("Wanting to hide"), where the wheel says "Hide". */
export function sensationPhrase(id: SensationId): string {
  return active?.sensationPhrases[id] ?? missing(`sensationPhrases.${id}`);
}

/** The label of any wheel cell (spec v2 §7.2). */
export function nodeLabel(n: NodeRef): string {
  if (n.kind === 'feeling') return label(n.id);
  if (n.kind === 'sensation') return sensationLabel(n.id);
  return active?.areas[n.id] ?? missing(`areas.${n.id}`);
}

/**
 * What the drawn wheel writes in a cell, and a breadcrumb says: its label, except where an area has its own for these
 * ("The urge to…"), and on the emoji wheel's cells, a feeling's emoji (emoji wheel spec §1).
 */
export function wheelCellLabel(n: NodeRef, labels: 'words' | 'emoji' = 'words'): string {
  if (labels === 'emoji' && n.kind === 'feeling') {
    const e = emojiOf(n.id);
    if (e) return e;
  }
  return (n.kind === 'area' ? active?.areaWheelLabels[n.id] : undefined) ?? nodeLabel(n);
}

/** A wheel's switch label, name and start message (spec v2 §4.1). */
export function wheelText(id: string): WheelText {
  const w = active?.wheels[id];
  if (w) return w;
  const key = missing(`wheels.${id}`);
  return { switch: key, name: key, hintTitle: key, hintTouch: key, hintPointer: key, hintLink: key };
}
