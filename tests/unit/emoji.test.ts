import { describe, expect, test } from 'vitest';
import { loadData } from '../../src/data/load';
import type { Wheel, WheelNode } from '../../src/data/types';

const { wheels, feelings } = loadData();
const emojiWheel = wheels.find((w) => w.id === 'emoji');

/** Each emoji's Unicode Emoji version (emoji wheel spec §4: Emoji 14.0 or older). */
const VERSION: Record<string, number> = {
  '😃': 1, '🤯': 5, '😲': 1, '👏': 1, '👀': 1, '🤔': 1, '🤩': 5, '🥳': 11, '😄': 1, '😀': 1, '😂': 1, '😛': 1, '😊': 1, '😌': 1,
  '☺️': 1, '🧘': 5, '😮‍💨': 13.1, '🙏': 1, '😇': 1, '🤞': 3, '💪': 1, '💡': 1, '🥹': 14, '🙌': 1, '😎': 1, '✊': 1, '😠': 1,
  '🙄': 1, '😾': 1, '😤': 1, '🤦': 3, '😡': 1, '🤬': 5, '🤮': 5, '😒': 1, '❤️': 1, '😍': 1, '❤️‍🔥': 13.1, '🥵': 11, '🥰': 11,
  '🤗': 1, '🫶': 14, '🫂': 13, '🥲': 13, '❤️‍🩹': 13.1, '😢': 1, '💔': 1, '😭': 1, '🫥': 14, '🤕': 1, '😞': 1, '😔': 1, '😩': 1,
  '🫠': 14, '😖': 1, '😳': 1, '🫣': 14, '😬': 1, '👽': 1, '🤢': 3, '🥱': 12, '😐': 1, '😶‍🌫️': 13.1, '😕': 1, '🫤': 14,
  '😵‍💫': 13.1, '😫': 1, '😨': 1, '😰': 1, '😟': 1, '🤨': 5, '😱': 1, '😧': 1, '😦': 1, '😶': 1,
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
  test("6 cores, 39 middle and 30 outer emoji, in the feelings wheel's order", () => {
    expect(emojiWheel).toBeDefined();
    expect(paths(emojiWheel!)).toEqual([
      'happy', 'happy/amazed', 'happy/amazed/awe', 'happy/amazed/impressed', 'happy/interested',
      'happy/interested/curious', 'happy/excited', 'happy/excited/thrilled', 'happy/joy', 'happy/cheerful',
      'happy/cheerful/amused', 'happy/cheerful/playful', 'happy/satisfied', 'happy/calm', 'happy/calm/relaxed',
      'happy/calm/at-peace', 'happy/relieved', 'happy/grateful', 'happy/grateful/blessed', 'happy/hopeful',
      'happy/motivated', 'happy/motivated/inspired', 'happy/proud', 'happy/proud/accomplished', 'happy/confident',
      'happy/confident/empowered', 'angry', 'angry/annoyed', 'angry/annoyed/irritable', 'angry/frustrated',
      'angry/frustrated/fed-up', 'angry/furious', 'angry/furious/rage', 'angry/disgusted', 'angry/jealous', 'love',
      'love/attracted', 'love/attracted/desire', 'love/attracted/aroused', 'love/affection',
      'love/affection/cared-for', 'love/connected', 'love/compassion', 'love/compassion/moved',
      'love/compassion/sympathy', 'sad', 'sad/heartache', 'sad/grief', 'sad/lonely', 'sad/hurt', 'sad/disappointed',
      'sad/down', 'sad/down/defeated', 'sad/ashamed', 'bad', 'bad/embarrassed', 'bad/embarrassed/cringe',
      'bad/uncomfortable', 'bad/uncomfortable/out-of-place', 'bad/physically-disgusted', 'bad/bored', 'bad/numb',
      'bad/numb/disconnected', 'bad/confused', 'bad/confused/conflicted', 'bad/overwhelmed',
      'bad/overwhelmed/burned-out', 'scared', 'scared/anxious', 'scared/anxious/worried',
      'scared/anxious/suspicious', 'scared/terrified', 'scared/shocked', 'scared/shocked/startled',
      'scared/shocked/stunned',
    ]);
  });

  test('each emoji, by feeling', () => {
    expect(emojiByPath(emojiWheel!)).toEqual({
      happy: '😃', 'happy/amazed': '🤯', 'happy/amazed/awe': '😲', 'happy/amazed/impressed': '👏',
      'happy/interested': '👀', 'happy/interested/curious': '🤔', 'happy/excited': '🤩', 'happy/excited/thrilled': '🥳',
      'happy/joy': '😄', 'happy/cheerful': '😀', 'happy/cheerful/amused': '😂', 'happy/cheerful/playful': '😛',
      'happy/satisfied': '😊', 'happy/calm': '😌', 'happy/calm/relaxed': '☺️', 'happy/calm/at-peace': '🧘',
      'happy/relieved': '😮‍💨', 'happy/grateful': '🙏', 'happy/grateful/blessed': '😇', 'happy/hopeful': '🤞',
      'happy/motivated': '💪', 'happy/motivated/inspired': '💡', 'happy/proud': '🥹', 'happy/proud/accomplished': '🙌',
      'happy/confident': '😎', 'happy/confident/empowered': '✊', angry: '😠', 'angry/annoyed': '🙄',
      'angry/annoyed/irritable': '😾', 'angry/frustrated': '😤', 'angry/frustrated/fed-up': '🤦', 'angry/furious': '😡',
      'angry/furious/rage': '🤬', 'angry/disgusted': '🤮', 'angry/jealous': '😒', love: '❤️', 'love/attracted': '😍',
      'love/attracted/desire': '❤️‍🔥', 'love/attracted/aroused': '🥵', 'love/affection': '🥰',
      'love/affection/cared-for': '🤗', 'love/connected': '🫶', 'love/compassion': '🫂', 'love/compassion/moved': '🥲',
      'love/compassion/sympathy': '❤️‍🩹', sad: '😢', 'sad/heartache': '💔', 'sad/grief': '😭', 'sad/lonely': '🫥',
      'sad/hurt': '🤕', 'sad/disappointed': '😞', 'sad/down': '😔', 'sad/down/defeated': '😩', 'sad/ashamed': '🫠',
      bad: '😖', 'bad/embarrassed': '😳', 'bad/embarrassed/cringe': '🫣', 'bad/uncomfortable': '😬',
      'bad/uncomfortable/out-of-place': '👽', 'bad/physically-disgusted': '🤢', 'bad/bored': '🥱', 'bad/numb': '😐',
      'bad/numb/disconnected': '😶‍🌫️', 'bad/confused': '😕', 'bad/confused/conflicted': '🫤', 'bad/overwhelmed': '😵‍💫',
      'bad/overwhelmed/burned-out': '😫', scared: '😨', 'scared/anxious': '😰', 'scared/anxious/worried': '😟',
      'scared/anxious/suspicious': '🤨', 'scared/terrified': '😱', 'scared/shocked': '😧',
      'scared/shocked/startled': '😦', 'scared/shocked/stunned': '😶',
    });
  });

  test('every emoji in feelings.json is Emoji 14.0 or older', () => {
    const used = Object.entries(feelings).filter(([, f]) => f.emoji);
    expect(used).toHaveLength(75);
    for (const [id, f] of used) expect(VERSION[f.emoji!], id).toBeLessThanOrEqual(14);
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
