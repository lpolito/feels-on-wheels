# Emoji wheel

2026-12-03. A project. Lucas decided what the wheel and card show, that the card stays on the emoji wheel, that it uses the device's own emoji up to Emoji 14.0, that faces turn with their wedges, and that each emoji has a soft glow behind it. The rest is Claude's call, marked where it isn't obvious.

## Why

Lucas, 2026-12-03: "Because it's fun." Everyone already has emoji they reach for, and putting them on a feelings wheel is interesting and new. It won't be perfect, since emoji mean different things to different people, and it isn't meant to be anyone's first stop. Kids might be able to use it, and seeing the emoji on the wheel is fun. "It's not meant to be super serious at all."

## Goals, non-goals, anti-goals

- **Goals:** a third wheel, beside Feelings and Body, with emoji in place of words: the six core feelings in the inner ring and a few of the feelings wheel's middle-ring words around them. Tap an emoji and its card says which feeling it is and what that feeling means.
- **Non-goals:**
  - Emoji anywhere on the feelings wheel or the body wheel. Lucas: "I will not include emojis on the base wheel."
  - Links from the emoji wheel's card to the feelings wheel (Lucas: "Let's just keep that off for now").
  - "Could be" lists, or an emoji standing for several words. Each emoji is one feelings-wheel word.
  - Outer-ring words. The wheel has two rings.
  - The same look on every device.
- **Anti-goals:** a wheel that looks or reads as serious or clinical, and words drawn on the wheel. Every cell is an emoji.

**Still open, Lucas's to decide:** whether the app's own text names the new wheel. About says "Switch between the two wheels at the top" and "the research behind both wheels", and `titles.homeDescription`, `page.about.summary` and the README's intro name the feelings and body sensations wheels. Claude's suggestion: "the two wheels" becomes "the wheels", so it stays true, and the descriptions stay as they are, since the emoji wheel isn't anyone's first stop.

## 1. The wheel

- **Two rings.** The inner ring holds the six cores, in the feelings wheel's order and colors. The outer ring holds, around each core, the middle-ring words that have a clear emoji (§4), in the feelings wheel's order. Each cell is drawn in its feeling's color, as on the feelings wheel.
- **Emoji in place of words.** Each cell draws its feeling's emoji, using the device's own emoji font: the same 😭 you'd type to a friend. Nothing else is drawn in a cell.
- **Emoji turn with their wedges,** exactly as words do today (`labelRotation`): upright at 3 o'clock, on their sides at 12 and 6, and flipped on the left half rather than upside down. Lucas chose this over upright faces.
- **Emoji fill their cells.** Claude's call, from "seeing the emojis on the wheel is fun": the label size cap that suits words (16 px at rest, up to 24 px zoomed, in `src/render/wheel.ts`) doesn't apply on this wheel. Each emoji is as large as its cell allows, with today's clearance from the cell's edges, still one size per ring. With about 28 outer cells instead of the feelings wheel's 100 or so, that's several times the size of a word.
- **A soft dark glow behind each emoji** (Lucas chose this). Color emoji can't change color to stand out from their cell the way white words do, and some sit poorly on their cell (😡 on Angry's red, ❤️ on Love's magenta, yellow faces on Happy's orange). The glow lifts every emoji off its cell and is the one thing drawn in a cell besides the emoji. It's soft and dark in both themes; its exact blur and strength are the builder's, checked on all six cores' colors.
- **Dimmed cells fade their emoji.** The wheel dims cells outside the selection by changing the fill and the text color, and a color emoji ignores the text color. Claude's call: a dimmed emoji is drawn with transparency, so it fades with its cell.
- **Everything else works as on the other wheels:** tap, spin, zoom, the arrow keys, opening an emoji, the outline that shows which one will open after a spin, one size for every emoji in a ring, and one rest view shared by every wheel. The wheel starts on Happy at 3 o'clock.
- **The switch** gets a third option after Body, showing one emoji, 😀, with the spoken name "Emoji" (`switch` and `switchName`, readied in v2.1 §4.2). Claude's call: the core Happy emoji is the friendliest single face to stand for the wheel.
- **The start message** is the feelings wheel's ("How are you feeling?"), linking to the feelings wheel ("start from words instead"). Claude's call: the start message's link isn't the card, and every wheel's message links to another wheel today.

```
inner ring:  😀  😠  ❤️  😢  😖  😨             one per core, in the feelings wheel's order
outer ring:  around 😀: 🤩 🥳 😊 😌 🙏 😎       its middle words, in the same order
             around 😠: 🙄 😤 😡 😒   …and so on for each core
```

## 2. The card

The card is today's card for a feeling, with emoji wherever a word links, and without the two links that leave the wheel. For 🤩 (Amazed), under 😀 (Happy):

```
😀 ›                                   breadcrumb: opens 😀 on the emoji wheel
● 🤩 Amazed                   ⇪  ⌄     title: the emoji, then the word
Amazed's definition, from the feelings wheel.
You might notice
  • Chills
  • Heart in your throat
Close to   🥳 😊 😌                     its neighbors on the emoji wheel
```

- **Title:** the emoji, then the word, so the card says plainly which feeling the emoji stands for. Claude's call; Lucas didn't object to it. The emoji is hidden from screen readers, which hear only the word.
- **Definition** and **You might notice**: the feeling's own, exactly as on the feelings wheel. "You might notice" stays plain text, as it is everywhere today.
- **Breadcrumbs:** work exactly as today, with emoji in place of words (Lucas). Each opens that emoji on the emoji wheel.
- **Narrow it down** (on a core's card) and **Close to** (on a middle emoji's card): today's rows, with emoji in place of words. A middle emoji has no words under it on this wheel, so its card shows Close to, as the feelings wheel's outer words do.
- **Gone on this wheel:** "A happy feeling." (the sentence linking to the core on the feelings wheel) and "See Amazed on the feelings wheel ›". The definition stands alone.
- **Every link's spoken name is the word,** not the emoji's Unicode name ("Amazed", not "star-struck").
- **Share** works as today: it shares the emoji's own address.

## 3. Addresses, titles, previews

- **Addresses:** `/emoji/happy` and `/emoji/happy/amazed`, built from the feeling ids like every other wheel's. A middle word not on the emoji wheel (`/emoji/happy/proud`) gets today's not-found message.
- **Titles and descriptions:** a page's title is the word ("Amazed · Feels on Wheels"). The wheel gets a description in `titles.wheelDescriptions` and a name, "Emoji wheel", in `wheels`.
- **Link previews:** six new images, `public/og/emoji-<core>.png`, drawn by `scripts/make-og-image.mjs` from the emoji wheel's shapes and colors. They have no emoji on them, as the others have no words. Per AGENTS.md, they're drawn once the wheel's content is settled, not while it's being iterated.

## 4. Which emoji

### Rules

These go in `src/data/README.md` as a new section, "The emoji wheel", so they live beside the data.

- **Each emoji is one word on the feelings wheel,** a core or a middle-ring word, and each is used once.
- **A middle word gets an emoji only when one clearly reads as that word.** Evidence, in order:
  - Unicode's own English name and keywords for the emoji ([CLDR annotations](../../reference/unicode-cldr-emoji-annotations.md)): 😒's keywords include "jealous" and "unamused";
  - which emotions people associate the emoji with ([EmoTag1200](../../reference/emotag1200.md)), for the 150 emoji it covers;
  - the core it would sit under: the emoji reads as pleasant under a pleasant core and unpleasant under an unpleasant one.
- **Siblings are told apart at a glance,** the emoji version of the feelings wheel's rule: two siblings that look alike on a phone (😞 and 😔 on Apple) fail.
- **Faces first,** then hearts, hands, and people where a face doesn't fit (💔 for Heartache, 🫂 for Compassion).
- **Emoji 14.0 (2021) or older.** Lucas, 2026-12-03, chose the newer emoji over every device showing every emoji, with the gap called out as a known issue (§6). Emoji 14.0 is the version that brings 🥹, 🫠, 🫣, 🫥 and 🫤; 13.0 and 13.1 bring 🫂, 😮‍💨, 😵‍💫 and 😶‍🌫️. Devices that stopped before it draw an empty box: Windows 10 stopped at 12.0 (in Chrome and Edge, which use the system's emoji), iPhones before iOS 15.4, and Android phones that haven't had a system update since about 2022. Emoji 15.0 and later (🫨, 🫩) wait until 14.0 is as widespread as 12.0 is today.
- **Stored fully qualified,** with the emoji variation selector where Unicode lists one (❤️, not ❤), so no device draws a text-style heart.
- **No count limit** beyond the rules. That keeps the wheel at about 30 emoji, close to "core feelings and a few middle-ring ones."

### The emoji

Claude's picks from the rules. **Close calls** are marked. Lucas, 2026-12-03: decide them now, and he'll look through them later; the picks below stand until he does.

| Core | Emoji | Middle words |
|---|---|---|
| Happy | 😀 | Amazed 🤩, Excited 🥳, Satisfied 😊, Calm 😌, Relieved 😮‍💨, Grateful 🥹, Confident 😎 |
| Angry | 😠 | Annoyed 🙄, Frustrated 😤, Furious 😡, Jealous 😒 |
| Love | ❤️ | Attracted 😍, Affection 🥰, Compassion 🫂 |
| Sad | 😢 | Heartache 💔, Grief 😭, Hurt 🥺 *(close call)*, Disappointed 😞 *(close call)* |
| Bad | 😖 *(close call)* | Embarrassed 😳, Uncomfortable 😬, Disgusted 🤢, Bored 🥱, Numb 🫥, Confused 😕, Overwhelmed 😵‍💫 *(close call)* |
| Scared | 😨 | Anxious 😰 *(close call)*, Nervous 😟, Terrified 😱, Shocked 😲 |

35 emoji: 6 cores and 29 middle words. Where a newer emoji fits, it's chosen: 😌 is Calm (its keywords: calm, peace, zen) with 😮‍💨 (relief, sigh) for Relieved; 🥹 (grateful, gratitude) for Grateful, in place of 🙏; 🫂 (comfort, hug) for Compassion, in place of 🤗, which Apple draws as jazz hands; 🫥 (invisible, depressed) for Numb, clearer than 😶; and 😵‍💫 for Overwhelmed, clearer than 😵, which reads as knocked out.

Close calls:

1. **Bad's emoji.** 😖 (Unicode: "confounded"; keywords include frustrated, cringe, distraught) or 😣 ("persevering"; EmoTag reads it as an even mix of disgust, sadness and fear, a fair "bad"). 🙁 reads as Sad.
2. **🥺 for Hurt.** Its keywords are pleading, please, sad. It's the clearest "hurt" face there is, but it reads as asking for something as much as hurting.
3. **😞 Disappointed or 😔 Down.** Both fit (😔's keywords include dejected and disappointed), but they look alike at a glance, so only one goes on. 🫤 has "disappointed" among its keywords, which would let both on, but it reads as unsure or "meh" as much, and it looks like Bad's 😕 Confused.
4. **😰 under 😨.** Anxious's emoji is the core's face with a drop of sweat. Parent and word can look alike under the rules, but at a glance they're close.
5. **Overwhelmed: 😵‍💫 or 🫠.** 😵‍💫's keywords are dizzy, confused, trouble; 🫠 is how many people say "I'm melting" under too much, but its keywords are embarrassed, hot, sarcasm.

Left out, each for want of a clear emoji: Interested (🤔 reads as Confused), Joy and Cheerful (every laughing face reads as Happy's 😀 at a glance), Hopeful (🤞 reads as luck), Motivated, Proud (🥹 is Grateful's), Offended, Disgusted (moral; 🤢 is the physical one, under Bad), Resentful, Connected (🫶 reads as "love you"), Lonely, Down or Disappointed (whichever isn't chosen), Inadequate, Ashamed, Guilty, and Vulnerable.

## 5. Data and code

Claude's call; the builder can adjust the details.

- **Each feeling's emoji lives in `src/data/feelings.json`,** in the `emoji` field the type has had since v1. An emoji isn't a word and doesn't change with the language, so it isn't in the locale files.
- **A new wheel file, `src/data/wheels/emoji.json`,** listed third in `src/data/wheels/index.ts`, with `suggests: 'core'`. Its nodes are feelings, so paths, the card's sections and the screen reader's tree work unchanged. A field on the wheel (say `"labels": "emoji"`) tells the drawn wheel and the card to show a feeling's emoji in place of its label. `validateWheel` checks that every feeling on such a wheel has an emoji and that no emoji repeats.
- **Drawn wheel:** `wheelCellLabel` returns the emoji on that wheel. Measuring, one size per ring, sprites and rotation are unchanged.
- **Screen reader's tree** (`src/a11y/tree.ts`) keeps using `nodeLabel`, so it reads words.
- **Card:** `cardModel` skips the `jump` section and the `core` link for this wheel. Rows and crumbs show the emoji, and their links take the word as their accessible name.
- **Locale:** `wheels.emoji` (switch 😀, switchName "Emoji", name "Emoji wheel", the start message) and `titles.wheelDescriptions.emoji`.

## 6. Accessibility

- Every emoji's spoken name is its feeling's word: in the wheel's tree, the card's links, breadcrumbs, the switch ("Emoji"), and the page title. The card's title hides the emoji from screen readers.
- `ACCESSIBILITY.md` gains a known limitation: the emoji wheel looks different on each kind of device, and an emoji can mean different things to different people. On older devices (Windows 10 in Chrome or Edge, iPhones before iOS 15.4, Android phones without a system update since about 2022) some of its emoji show as empty boxes. Each card names its feeling in words, and screen readers read the words. The roadmap lists the empty boxes as a known issue, with the fix if it comes up: an older stand-in for each newer emoji, used when the device can't draw it.
- The PR says how it was checked: the tests, the keyboard in a browser, and which hand checks (a screen reader, a real phone) weren't done.

## 7. Sources

Two new notes in `docs/reference/`, each added to its Credits list and the root README's Credits:

- **Unicode CLDR emoji annotations:** Unicode's English names and keywords for each emoji (Unicode License).
- **EmoTag1200** (Shoeb and de Melo, EMNLP 2020): ratings of how strongly 150 emoji go with eight emotions (data under the MIT License).

As AGENTS.md says, the notes quote a few words at most, never a word list.

## 8. Approaches considered

- **Where the pictures come from.**
  - **The device's own emoji (chosen by Lucas).** The emoji people already type, nothing added to the app, offline for free. They look different on each device, and devices older than the newest emoji used show a box.
  - A bundled open emoji set (Twemoji, Noto, OpenMoji, Fluent). The same everywhere and any emoji works, but they aren't the emoji people know, and it adds a download and a credit.
- **How new the emoji can be.**
  - **Emoji 14.0 or older, with empty boxes on older devices as a known issue (chosen by Lucas).** Relieved gets on beside Calm, five words get a clearer emoji (Grateful, Compassion, Numb, Overwhelmed, and Calm's 😌 no longer doubling as Relieved), and two close calls go away.
  - Emoji 12.0 or older, so every supported device shows them all. Loses 🥹, 🫂, 😮‍💨, 🫥, 😵‍💫, and others.
  - Emoji 14.0 with an older stand-in for each newer emoji, used when the device can't draw it. No boxes anywhere, but a second emoji to choose for each newer word and a check when the app loads. Kept as the fix for the known issue.
- **What an emoji is.**
  - **Each emoji is one feelings-wheel word (chosen).** Its card is that word's card.
  - Emoji as content of their own, each card listing the words it could mean. More emoji, but more to write, and Lucas wants each emoji to be one feeling.
- **Where emoji appear.**
  - **A wheel of their own (chosen).**
  - Emoji on the feelings wheel's cores. Rejected by Lucas.
- **Links out of the card.** Keeping "A happy feeling." and "See Amazed on the feelings wheel" would reach the narrower words, but would mean deciding where Back to goes from a third wheel. Off for now (Lucas).
- **Orientation.** Upright faces are easier to read at 12 and 6 o'clock. Lucas chose faces that turn with their wedges, like words.

## 9. Left to the builder

- How the wheel file marks emoji labels, and how the card and drawn wheel read it.
- Ring sizes for a two-ring wheel, within the shared rest view, and the sizing rule that lets emoji fill their cells (the size cache, the opened emoji's growth, and sprites).
- How the card lays out the emoji in its title, rows and crumbs (size, spacing next to the dot).
- How a test checks the Emoji 14.0 rule (a list of the emoji used, with their versions, is enough).
- Whether the switch still fits at 320 px with an emoji as its third option (v2.1 §4.2 readied it; the 280 px Linux overlap is a known issue).
- Whether the e2e and screenshot runners (macOS) draw color emoji, and the unit runner's canvas, if it measures emoji.
- Screenshots (Claude's call): the suite gains two screens, the emoji wheel at rest and with Happy opened, which is 38 more snapshots a run (158 in all). AGENTS.md's figure changes with it. Chromatic redraws page text on its own machines, so the card's emoji may show without color there; the wheel is a canvas, captured as drawn.
- When it ships: the roadmap (a Shipped row; delete the Emoji wheel idea and its table row; repoint links to `#emoji-wheel`), `ACCESSIBILITY.md`, `src/data/README.md`, the two source notes and both Credits lists. The About page names only main sources, so it doesn't change.
