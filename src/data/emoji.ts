import feelingsJson from './feelings.json';
import type { FeelingId, FeelingsDict } from './types';

const feelings = feelingsJson as FeelingsDict;

/** A feeling's emoji on the emoji wheel (emoji wheel spec §4); not every feeling has one. */
export function emojiOf(id: FeelingId): string | undefined {
  return feelings[id]?.emoji;
}
