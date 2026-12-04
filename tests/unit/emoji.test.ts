import { describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import type { Wheel, WheelNode } from '../../src/data/types';

const { wheels, feelings } = loadData();
const emojiWheel = wheels.find((w) => w.id === 'emoji');

/** Each emoji's Unicode Emoji version (emoji wheel spec §4: Emoji 14.0 or older). */
const VERSION: Record<string, number> = {
  '😀': 1, '🤩': 5, '👀': 1, '🥳': 11, '😂': 1, '😄': 1, '🤞': 3, '💪': 1, '🥲': 13, '🤨': 5, '🫶': 14, '🫥': 14, '😊': 1, '😌': 1, '😮‍💨': 13.1, '🥹': 14, '😎': 1,
  '😠': 1, '🙄': 1, '😤': 1, '😡': 1, '😒': 1,
  '❤️': 1, '😍': 1, '🥰': 11, '🫂': 13,
  '😢': 1, '💔': 1, '😭': 1, '🥺': 11, '😞': 1, '😔': 1, '🫠': 14,
  '😖': 1, '😳': 1, '😬': 1, '🤢': 3, '🥱': 12, '😶': 1, '😕': 1, '😵‍💫': 13.1,
  '😨': 1, '😰': 1, '😟': 1, '😣': 1, '😱': 1, '😲': 1,
};

function paths(w: Wheel): string[] {
  const out: string[] = [];
  const walk = (nodes: WheelNode[], prefix: string): void => {
    for (const n of nodes) {
      const p = prefix ? `${prefix}/${n.feeling}` : n.feeling!;
      out.push(p);
      if (n.children) walk(n.children, p);
    }
  };
  walk(w.children, '');
  return out;
}

const emojiByPath = (w: Wheel): Record<string, string | undefined> =>
  Object.fromEntries(paths(w).map((p) => [p, feelings[p.split('/').pop()!]?.emoji]));

describe('the emoji wheel (emoji wheel spec)', () => {
  test("6 cores and 41 middle emoji, in the feelings wheel's order", () => {
    expect(emojiWheel).toBeDefined();
    expect(paths(emojiWheel!)).toEqual([
      'happy', 'happy/amazed', 'happy/interested', 'happy/excited', 'happy/joy', 'happy/cheerful', 'happy/satisfied', 'happy/calm',
      'happy/relieved', 'happy/grateful', 'happy/hopeful', 'happy/motivated', 'happy/proud', 'happy/confident',
      'angry', 'angry/offended', 'angry/annoyed', 'angry/frustrated', 'angry/furious', 'angry/jealous',
      'love', 'love/attracted', 'love/affection', 'love/connected', 'love/compassion',
      'sad', 'sad/heartache', 'sad/grief', 'sad/lonely', 'sad/hurt', 'sad/disappointed', 'sad/down', 'sad/ashamed',
      'bad', 'bad/embarrassed', 'bad/uncomfortable', 'bad/physically-disgusted', 'bad/bored', 'bad/numb', 'bad/confused', 'bad/overwhelmed',
      'scared', 'scared/anxious', 'scared/nervous', 'scared/vulnerable', 'scared/terrified', 'scared/shocked',
    ]);
  });

  test('each emoji, by feeling', () => {
    expect(emojiByPath(emojiWheel!)).toEqual({
      happy: '😀', 'happy/amazed': '🤩', 'happy/interested': '👀', 'happy/excited': '🥳', 'happy/joy': '😄', 'happy/cheerful': '😂', 'happy/satisfied': '😊',
      'happy/calm': '😌', 'happy/relieved': '😮‍💨', 'happy/grateful': '🥹', 'happy/hopeful': '🤞', 'happy/motivated': '💪', 'happy/proud': '🥲', 'happy/confident': '😎', angry: '😠', 'angry/offended': '🤨', 'angry/annoyed': '🙄',
      'angry/frustrated': '😤', 'angry/furious': '😡', 'angry/jealous': '😒', love: '❤️', 'love/attracted': '😍', 'love/affection': '🥰', 'love/connected': '🫶',
      'love/compassion': '🫂', sad: '😢', 'sad/heartache': '💔', 'sad/grief': '😭', 'sad/lonely': '🫥', 'sad/hurt': '🥺', 'sad/disappointed': '😞', 'sad/down': '😔', 'sad/ashamed': '🫠', bad: '😖',
      'bad/embarrassed': '😳', 'bad/uncomfortable': '😬', 'bad/physically-disgusted': '🤢', 'bad/bored': '🥱', 'bad/numb': '😶',
      'bad/confused': '😕', 'bad/overwhelmed': '😵‍💫', scared: '😨', 'scared/anxious': '😰', 'scared/nervous': '😟', 'scared/vulnerable': '😣',
      'scared/terrified': '😱', 'scared/shocked': '😲',
    });
  });

  test('every emoji in feelings.json is Emoji 14.0 or older', () => {
    const used = Object.entries(feelings).filter(([, f]) => f.emoji);
    expect(used).toHaveLength(47);
    for (const [id, f] of used) expect(VERSION[f.emoji!], id).toBeLessThanOrEqual(14);
  });

  test("every emoji-wheel word is the same word on the feelings wheel, in the feelings wheel's order (src/data/README.md)", () => {
    const core = paths(wheels[0]!);
    const ours = paths(emojiWheel!);
    for (const p of ours) expect(core, p).toContain(p);
    const at = ours.map((p) => core.indexOf(p));
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  test('the emoji wheel starts on Happy, draws emoji, and has two rings', () => {
    expect(emojiWheel!.start).toBe('happy');
    expect(emojiWheel!.labels).toBe('emoji');
    expect(emojiWheel!.rings).toHaveLength(2);
  });
});
