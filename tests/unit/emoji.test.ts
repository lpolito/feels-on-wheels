import { describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import type { Wheel, WheelNode } from '../../src/data/types';

const { wheels, feelings } = loadData();
const emojiWheel = wheels.find((w) => w.id === 'emoji');

/** Each emoji's Unicode Emoji version (emoji wheel spec §4: Emoji 14.0 or older). A pair's emoji are listed one by one. */
const VERSION: Record<string, number> = {
  '😃': 1, '🤯': 5, '😮': 1, '😁': 1, '🤕': 1, '🤩': 5, '👀': 1, '🤔': 1, '😆': 1, '😄': 1, '😂': 1, '🤪': 5, '😌': 1, '🧘': 5, '😮‍💨': 13.1, '🙏': 1,
  '😇': 1, '🤞': 3, '🥹': 14, '🏆': 1, '😎': 1, '💪': 1, '😠': 1, '🙄': 1, '😒': 1, '😤': 1, '😡': 1, '🤬': 5, '🤮': 5,
  '🖕': 1, '🥰': 11, '😍': 1, '🥵': 11, '😏': 1, '🫶': 14, '❤️‍🩹': 13.1, '🥺': 11, '🫂': 13, '😢': 1, '😭': 1, '💔': 1,
  '😔': 1, '😕': 1, '😞': 1, '😩': 1, '😖': 1, '😳': 1, '🤡': 3, '😬': 1, '🤢': 3, '🥱': 12, '😐': 1, '🫥': 14, '🤨': 5,
  '🫤': 14, '😵‍💫': 13.1, '🪫': 14, '😨': 1, '😟': 1, '😰': 1, '😅': 1, '😱': 1, '😧': 1, '😶': 1,
};

/** The emoji in a cell: one, or a pair (src/data/README.md). */
const emojiIn = (cell: string): string[] => [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(cell)].map((s) => s.segment);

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
  test("6 cores, 35 middle and 28 outer emoji, in the feelings wheel's order", () => {
    expect(emojiWheel).toBeDefined();
    expect(paths(emojiWheel!)).toEqual([
      'happy', 'happy/amazed', 'happy/amazed/awe', 'happy/amazed/impressed', 'happy/interested', 'happy/interested/curious',
      'happy/excited', 'happy/joy', 'happy/cheerful', 'happy/cheerful/amused', 'happy/cheerful/playful', 'happy/satisfied',
      'happy/calm', 'happy/relieved', 'happy/grateful', 'happy/grateful/blessed', 'happy/hopeful', 'happy/proud',
      'happy/proud/accomplished', 'happy/confident', 'happy/confident/powerful', 'angry', 'angry/annoyed',
      'angry/annoyed/irritable', 'angry/frustrated', 'angry/furious', 'angry/furious/rage', 'angry/disgusted',
      'angry/disgusted/hatred', 'love', 'love/attracted', 'love/attracted/desire', 'love/attracted/aroused',
      'love/affection', 'love/compassion', 'love/compassion/moved', 'love/compassion/sympathy', 'sad', 'sad/grief',
      'sad/grief/heartbroken', 'sad/grief/devastated', 'sad/lonely', 'sad/hurt', 'sad/disappointed', 'sad/down',
      'sad/down/defeated', 'bad', 'bad/guilty', 'bad/embarrassed', 'bad/embarrassed/foolish',
      'bad/embarrassed/cringe', 'bad/physically-disgusted', 'bad/physically-disgusted/repulsed', 'bad/bored',
      'bad/numb', 'bad/numb/disconnected', 'bad/confused', 'bad/confused/conflicted', 'bad/overwhelmed',
      'bad/overwhelmed/burned-out', 'scared', 'scared/anxious', 'scared/anxious/worried', 'scared/anxious/suspicious',
      'scared/nervous', 'scared/nervous/uneasy', 'scared/terrified', 'scared/shocked', 'scared/shocked/stunned',
    ]);
  });

  test('each emoji, by feeling', () => {
    expect(emojiByPath(emojiWheel!)).toEqual({
      happy: '😃', 'happy/amazed': '🤯', 'happy/amazed/awe': '😮', 'happy/amazed/impressed': '🤩', 'happy/interested': '👀',
      'happy/interested/curious': '🤔', 'happy/excited': '😆', 'happy/joy': '😁', 'happy/cheerful': '😄', 'happy/cheerful/amused': '😂',
      'happy/cheerful/playful': '🤪', 'happy/satisfied': '😌', 'happy/calm': '🧘', 'happy/relieved': '😮‍💨',
      'happy/grateful': '🙏', 'happy/grateful/blessed': '🙏😇', 'happy/hopeful': '🤞', 'happy/proud': '🥹',
      'happy/proud/accomplished': '🏆', 'happy/confident': '😎', 'happy/confident/powerful': '💪', angry: '😠',
      'angry/annoyed': '🙄', 'angry/annoyed/irritable': '😒', 'angry/frustrated': '😤', 'angry/furious': '😡',
      'angry/furious/rage': '🤬', 'angry/disgusted': '🤮', 'angry/disgusted/hatred': '😡🖕', love: '🥰',
      'love/attracted': '😍', 'love/attracted/desire': '🥵', 'love/attracted/aroused': '😏', 'love/affection': '🫶',
      'love/compassion': '❤️‍🩹', 'love/compassion/moved': '🥺', 'love/compassion/sympathy': '🫂', sad: '😢',
      'sad/grief': '😭', 'sad/grief/heartbroken': '💔', 'sad/grief/devastated': '😭😭', 'sad/lonely': '😔', 'sad/hurt': '🤕',
      'sad/disappointed': '😕', 'sad/down': '😞', 'sad/down/defeated': '😩', bad: '😖', 'bad/guilty': '😔',
      'bad/embarrassed': '😳', 'bad/embarrassed/foolish': '🤡', 'bad/embarrassed/cringe': '😬',
      'bad/physically-disgusted': '🤮', 'bad/physically-disgusted/repulsed': '🤢', 'bad/bored': '🥱', 'bad/numb': '😐',
      'bad/numb/disconnected': '🫥', 'bad/confused': '🤨', 'bad/confused/conflicted': '🫤', 'bad/overwhelmed': '😵‍💫',
      'bad/overwhelmed/burned-out': '🪫', scared: '😨', 'scared/anxious': '😟', 'scared/anxious/worried': '😰',
      'scared/anxious/suspicious': '🤨', 'scared/nervous': '😅', 'scared/nervous/uneasy': '😬', 'scared/terrified': '😱', 'scared/shocked': '😧',
      'scared/shocked/stunned': '😶',
    });
  });

  test('every emoji in feelings.json is Emoji 14.0 or older', () => {
    const used = Object.entries(feelings).filter(([, f]) => f.emoji);
    expect(used).toHaveLength(69);
    for (const [id, f] of used) for (const e of emojiIn(f.emoji!)) expect(VERSION[e], `${id} ${e}`).toBeLessThanOrEqual(14);
  });

  test('a cell is one emoji, or a pair: Blessed, Hatred, and Devastated (src/data/README.md)', () => {
    const pairs = Object.entries(feelings).filter(([, f]) => f.emoji && emojiIn(f.emoji).length > 1);
    expect(pairs.map(([id, f]) => [id, emojiIn(f.emoji!).length])).toEqual([['blessed', 2], ['hatred', 2], ['devastated', 2]]);
  });

  test("every emoji-wheel word is the same word on the feelings wheel, in the feelings wheel's order (src/data/README.md)", () => {
    const core = paths(wheels[0]!);
    const ours = paths(emojiWheel!);
    for (const p of ours) expect(core, p).toContain(p);
    const at = ours.map((p) => core.indexOf(p));
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  test('the emoji wheel starts on Happy, draws emoji, and has three rings', () => {
    expect(emojiWheel!.start).toBe('happy');
    expect(emojiWheel!.labels).toBe('emoji');
    expect(emojiWheel!.rings.map((r) => [r.inner, r.outer])).toEqual([[0.12, 0.42], [0.42, 0.76], [0.76, 1]]);
  });
});
