export type FeelingId = string;
export type SensationId = string;
export type AreaId = string;
export type Strength = 'strong' | 'medium' | 'light';

export interface Feeling {
  sensations: SensationId[];
  /** A word for what happened to you, or the situation you're in (Betrayed, Safe): it goes on the outer ring (src/data/README.md). The app ignores it. */
  whatHappened?: true;
  strength?: Strength;
  /** The feeling's emoji on the emoji wheel, fully qualified (emoji wheel spec §4). */
  emoji?: string;
}
export type FeelingsDict = Record<FeelingId, Feeling>;

/** What a wheel cell names (spec v2 §7.1). */
export type NodeKind = 'feeling' | 'sensation' | 'area';
export interface NodeRef { kind: NodeKind; id: string }

export interface RingSpec { inner: number; outer: number }
/** Exactly one of feeling / sensation / area (checked by validateWheel). */
export interface WheelNode { feeling?: FeelingId; sensation?: SensationId; area?: AreaId; hue?: string; children?: WheelNode[] }
/**
 * `start`: the center node the wheel rests on at 3 o'clock (wheel and card spec §1). `labels: 'emoji'`: every cell is
 * a feeling, drawn as its emoji, and the card never jumps to another wheel (emoji wheel spec §5).
 */
export interface Wheel { id: string; start: string; labels?: 'emoji'; opens?: Opens; rings: RingSpec[]; children: WheelNode[] }
/**
 * Rim spec: the wheel's outer ring rests as a thin rim, from `rim` (a share of the wheel's radius) out to its edge, and
 * its cells grow to the ring's full depth when they open. Good feelings spec §1: zooms are worked out as if the wheel
 * had these rings and this many even outer cells (`cells`), `coreCells` of them under a typical center node, so they
 * follow neither the rim's cells nor how many feelings the wheel has.
 */
export interface Opens { cells: number; coreCells: number; rim: number; rings: RingSpec[] }

/** Per-wheel text (spec v2 §4.1). `hintTitle` heads the message (spec v2.2 §5); `hintTouch` (touch screens) and `hintPointer` (mouse or trackpad) each contain "{link}", where `hintLink` goes. */
export interface WheelText { switch: string; name: string; hintTitle: string; hintTouch: string; hintPointer: string; hintLink: string; /** Spoken name when `switch` is short, e.g. one emoji (spec v2.1 §4.2). */ switchName?: string; /** The page title at the wheel's own address, when it isn't `name` (emoji wheel changes). */ title?: string; /** The link preview's alt text for this wheel, when it isn't `page.imageAlt` (emoji previews spec). */ imageAlt?: string; /** Every wheel but the first: the pill that returns to it after a jump (wheel and card spec §2). */ backTo?: string }

/**
 * Page titles and meta descriptions (spec 2026-11-13 §6). `route` has `{name}`, `areaDescription` has `{area}`, and
 * `sensationDescription` has `{sensation}`, the card's phrase, and `{feelings}`, a list (search pages spec §3).
 */
export interface Titles {
  home: string; homeDescription: string; about: string; aboutDescription: string;
  route: string; notFound: string; sensationDescription: string; areaDescription: string;
  /** An area's own description, where its name doesn't read in `areaDescription` ("The urge to…"); most have none. */
  areaDescriptions: Record<AreaId, string>;
  /** Every wheel but the first. */
  wheelDescriptions: Record<string, string>;
}

export interface Locale {
  meta: { lang: string; dir: 'ltr' | 'rtl' };
  ui: Record<string, string>;
  /**
   * Core feelings also have `kind`, the sentence naming a feeling as theirs with "{link}" where `kindLink` goes ("A
   * {link} feeling.", "happy"): spec v2.2 §4.4.
   */
  feelings: Record<FeelingId, { label: string; definition: string; kind?: string; kindLink?: string }>;
  /** A sensation's label on the body wheel, short and bare ("Hide"). */
  sensations: Record<SensationId, string>;
  /** How a feeling's card lists a sensation under "You might notice" ("The urge to hide"): body wheel rework changes. */
  sensationPhrases: Record<SensationId, string>;
  areas: Record<AreaId, string>;
  wheels: Record<string, WheelText>;
  titles: Titles;
}
