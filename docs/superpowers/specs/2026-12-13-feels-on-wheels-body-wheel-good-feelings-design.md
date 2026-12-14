# Good feelings on the body wheel, and an outer ring that opens

Date: 2026-12-13. Status: **draft, waiting for Lucas.** A project, in two parts that ship one after the other: how the body wheel's outer ring looks and opens (§1), then what it says (§2 to §4).

It builds on the [body wheel rework](2026-11-15-feels-on-wheels-body-wheel-rework-design.md) and its [changes](2026-11-15-feels-on-wheels-body-wheel-rework-changes.md), and changes two of their rules (§4).

## Why

Lucas, 2026-12-13: "I realized last night that missing good feelings on the body sensations wheel is a miss." He'd had chills with a loving feeling and couldn't find them on the wheel.

- **Good feelings are 15 of the wheel's 124 outer cells,** and 6 of the 15 are Excited. Of the 59 words in the feelings wheel's Happy and Love families, 9 can be reached from the body.
- **A rule caused it.** On 2026-11-16 Lucas decided good feelings come in only as the other reading of a hard one, since people rarely need help knowing they feel good.
- **The evidence doesn't support leaving them out.** In a study of 100 feelings, good emotions were among the ones felt most strongly in the body ([Nummenmaa and others](../../reference/nummenmaa-bodily-maps.md)).
- **There was no room.** The outer cells are already too small to tap easily ([known issue](../../ROADMAP.md#layout-and-labels)), so more feelings needed a different outer ring first.

**Success:** someone who notices something good in their body, or something that could go either way, finds the feeling. The wheel is easier to read and tap than today, with more on it.

**Not goals:** changing the feelings wheel or the emoji wheel; making the body wheel show every feeling.

## Decisions

| Topic | Decision | Whose |
|---|---|---|
| What gets in | Anything research backs, or that we can give a clear reason for, marked as which | Lucas |
| The outer ring at rest | Every feeling is an even sliver with a faint line, no word | Lucas, after trying several versions |
| What opens it | Picking or opening a sensation, or one of its feelings. Picking a place opens nothing | Lucas |
| The ring's depth | Thinner than the feelings wheel's; the wheel's outer size stays | Lucas |
| Feelings per sensation | 2 to 4 (was 2 or 3) | Claude: 4 is the most any sensation needs |
| Urges | May pull toward something, not only away | Lucas agreed to the good urges; the rule's new wording is Claude's |
| Cuts | None | Claude: nothing has to go to make room |

## Approaches

How to make room, each built and tried on a phone on 2026-12-13 (branch `spike/and-more-cell`, local and throwaway):

- **Add the cells to today's ring.** The simplest, but outer cells shrink from about 15 px to 11 px tall on a phone.
- **An "and 2 more" cell** when a sensation has more than 3 feelings. Lucas's idea. It says what it does, but it's the only outer cell that isn't a feeling.
- **Slivers for the hidden feelings only.** Keeps every cell a feeling, but two or more hidden ones are about 7 px each.
- **Every feeling a sliver until its sensation is picked (chosen).** One rule for every sensation, and the opened feelings get more room than today.

How the wordless ring looks: as deep as before ("feels very empty"), short tabs that stretch out (Lucas liked them best, but they change the wheel's outline and undo its spacing), soft bars (they read as blurred words, or as loading), and **a thinner ring with a faint line (chosen)**.

## 1. The outer ring opens

Only the body wheel changes. The feelings and emoji wheels draw and behave as they do now.

### At rest

- The rings' edges move from 0.12, 0.32, 0.62, 1 to **0.12, 0.37, 0.76, 1**. The wheel's outer edge, its place on the page, and the card don't move.
- Every feeling is a sliver of the same width, in its feeling's color, with no word. In its place is a line as long as the word, centered, about a fifth as thick as the text is tall, in the label's color at 35%.
- In forced colors, the line is the label's system color at full strength.

### Opening

- **A sensation is open while it, or any feeling under it, is picked or opened.** At most one is open at a time. Picking a place, picking something else, or Start over closes it.
- **Its feelings widen to full cells and their words fade in as the lines fade out.** Everything else on the wheel narrows to make room. A sliver is half as wide as an open feeling.
- **What you tapped stays put.** On the whole wheel, the tapped cell's middle doesn't move on screen; with a word opened, the opened word stays at 3 o'clock.
- It moves on the same spring as the camera, so opening and zooming are one motion. With reduced motion, it's instant.
- **Tapping a sliver** picks that feeling, as tapping an outer cell does today, which opens its sensation. A second tap, or a double tap, opens the word.
- **Spinning the outer ring** shows the word of whichever sliver passes 3 o'clock, so you can see what will open.
- **A link to a feeling** loads with its sensation already open.

### Sizes

Measured on the trial with everything in §2 on the wheel:

| | iPhone 13, today | With this | 1440 × 900, today | With this |
|---|---|---|---|---|
| Place names | 8.5 px | 9.5 px | 11 px | 11.5 px |
| Sensation names | 9.5 px | 9 px | 11.5 px | 10.5 px |
| An open feeling's cell | 15 px | 24 px | 18 px | 29 px |
| A sliver | none | 12 px | none | 15 px |

- **Words keep today's sizes, or close.** Lucas, 2026-12-13: "I kind of want the label sizes to be what they were before." A feeling's word is the size it is today, and never bigger than its sensation's.
- **An opened word** is as big as it is today, and opening a feeling zooms in as far as it does today, though its cell is now taller.
- **The resting view doesn't change:** which screens show the whole wheel, the half-wheel, or the side view stays as it is for all three wheels, though the app works that out from the narrowest outer cell and slivers are narrower.
- **No label changes size when something opens or closes.** Each ring keeps one size, worked out from the resting wheel.
- On a 375 × 667 phone an open feeling is 23 px and on a sideways iPad 21 px, just under the 24 px minimum, but up from 14 and 13.

### On a phone, an opened sensation shows its feelings

Today, opening a sensation on an upright phone centers its ring, and its feelings' words are cut off by the screen's edge. With the thinner ring there's room, so the view frames the sensation and its feelings together, 1rem from each side. This moves the opened sensation to the left of where it sits today.

### Screen readers and keys

- The tree lists every feeling under its sensation, as today. Nothing about slivers is announced, since nothing is hidden from it.
- The arrow keys move through every feeling, opening each sensation as they reach it.
- Color isn't the only way to tell slivers apart: picking one names it on the card and on the wheel.

## 2. What's added

From 46 sensations and 124 feelings to **57 and 166**. Good feelings go from 15 cells to 52, and from 9 different words to 23.

**Backed by:** *Research* has a source with a note. *Reasoned* is our own reason, given. *Speech* is how people commonly put it. A row's feelings are backed alike unless it says so.

### New sensations

| Place | Sensation | Feelings | Backed by |
|---|---|---|---|
| Chest | Warm / full chest | Love, Grateful, Proud | Research: warmth in the chest is the sensation that goes most with [being moved by closeness][moved]. Grateful and Proud are speech ("a full heart", "swell with pride"). |
| Chest | Big sigh | Frustrated, Relieved, Down | Research: people sigh with [relief, and with frustration and giving up][sighs] |
| Whole body | Light body | Joy, Relieved, Hopeful | Research for Joy: [happiness feels light][light]. Relieved is reasoned (a weight gone); Hopeful is speech. |
| Whole body | Loose muscles | Content, Relieved, Safe | Research for Relieved: [muscles let go after a sigh][sighs]. Content: [lower arousal][body]. Safe is reasoned: you stop bracing. |
| Whole body | Feeling tall | Confident, Proud, Determined | Research, weaker: [sitting upright and pride][posture], [power and felt height][tall]. Determined is reasoned. |

### New urges

Each pairs a good feeling with the pull [Fredrickson][urges] gives it. Her pairings are theory, not a count of what people said.

| Urge | Feelings | Backed by |
|---|---|---|
| Laugh | Amused, Nervous, Relieved | Research for Amused. Nervous laughter is well known, with little direct study; Relieved is reasoned. |
| Play | Joy, Safe, Excited | Research for Joy, which she describes as coming when things feel safe. Excited is reasoned. |
| Savor it | Content, Connected, Grateful | Research for Content. The others are reasoned: moments you don't want to end. |
| Look closer | Curious, Suspicious, Awe | Research for Curious and Awe. Suspicious is reasoned: the same pull when something seems off. |
| Give back | Grateful, Moved | Research: gratitude's pull to be kind, and [being moved][moved] makes people want to do something nice |
| Aim higher | Inspired, Proud, Hopeful | Research for all three |

### Added to sensations already there

| Sensation | Now | Backed by |
|---|---|---|
| Lump in throat | Hurt, **Moved**, Guilty, Grief | Research: [being moved][moved] |
| Cry | Overwhelmed, **Moved**, Frustrated, Grateful | Research: [being moved][moved] |
| Chills | Scared, Awe, **Love**, Inspired | Research, weaker: chills go with [being moved by love][moved], but less than warmth or tears do, and it varies by country. Also Lucas's own experience. |
| Racing heart | Angry, **Attracted**, Scared, Excited | Research: [attraction][attraction] |
| Butterflies | Nervous, **Attracted**, Excited | Research: [attraction][attraction] |
| Buzzing | Inspired, Anxious, Excited, **Joy** | Research: [being moved][moved] goes with feeling energized. Joy is our nearest word. |
| Hot face | Embarrassed, **Flattered**, **Angry**, Ashamed | Angry: research on [anger as heat][idioms], and it was on the first body wheel. Flattered is reasoned: praise makes people blush. |
| Heart in throat | Terrified, **Amazed**, Nervous, Startled | Reasoned: a good surprise jolts you like a bad one |
| Clenched teeth | Frustrated, **Determined**, Overwhelmed, Resentful | Speech: "gritting your teeth" |

### Order

Sensations keep their head-to-toe places. Within Whole body and Urges, each new one sits beside its opposite where it has one, which also keeps one color from running long:

- **Chest:** Racing heart, Tight chest, Short breath, Big sigh, Hollow chest, Heavy heart, Warm / full chest.
- **Whole body:** Restless, Buzzing, Chills, Frozen, Skin crawling, Heaviness, Light body, Drained, Numb / empty, Nothing much, Loose muscles, Weak knees, Feeling tall.
- **Urges:** Run, Hide, Lash out, Back away, Look closer, Fix things, Give back, Be close, Be alone, Give up, Aim higher, Numb out, Savor it, Sleep, Play, Cry, Laugh, Control things.

### Cards

- **"You might notice"** on each feeling's card is updated to agree with the new paths, still 2 to 4 per feeling. Where a feeling has more than 4, keep the ones best backed here.
- **Card phrases:** "A big sigh", "Loose, relaxed muscles", "Wanting to laugh", "Wanting to play", "Wanting to savor it", "Wanting to look closer", "Wanting to give back", "Wanting to aim higher". The rest have theirs.
- **Loose muscles replaces Relaxed** as a sensation (id `loose-muscles`), since Relaxed is also a feeling.
- **Moved's definition widens.** Today: "Deeply affected, maybe to tears, by someone's suffering or their courage through it." The research is clear that being moved is mostly not about suffering. Proposed: "Deeply touched, maybe to tears, by someone's kindness or courage, or by suddenly feeling close." It stays under Love → Compassion, which fits the wider meaning a little less well; moving it is a question for the feelings wheel, not this change.

## 3. What was considered and left out

- **Smiling, wide eyes, and raised eyebrows:** others see them more than you feel them, so they still fail the eyes-closed test.
- **Deep breathing:** Loose muscles and Big sigh cover it.
- **Curious under Restless and Buzzing:** suggested during the brainstorm, then dropped. Nothing backs them, and Look closer is a better way to Curious.
- **Accepted under Loose muscles:** gave its place to Relieved, which has research.
- **Gagging and Want to get even:** their reasons for going haven't changed.
- **Dry mouth stays,** but its backing was overstated. [The studies disagree][saliva] about whether stress dries the mouth.

## 4. Rules that change

In `src/data/README.md`:

- **Good feelings.** "Pleasant feelings come in only as the other reading of a sensation" becomes: a good feeling comes in when research backs it or there's a clear reason for it, the same as any other. A sensation may lead only to good feelings. The data test that forbids it goes.
- **Urges.** "Every urge is a pull to get away from something" becomes: many urges pull away from something, often the feeling itself, and catching those is still what the area is most useful for. Others pull toward something. The two left out on purpose, laughing and looking closer, are in.
- **Feelings per sensation:** 2 to 4.
- **"When room is short"** stays: hard-to-tell feelings come first.
- **Backed by:** this spec's §2 is the record for what it adds.

The README's "Research behind the body wheel" changes to match: it no longer says good feelings appear only as the other reading, it says which new words are reasoned, and it says plainly that [measured body signals barely differ between good feelings][body], so the wheel rests on what people say they feel.

## 5. Everything else it touches

- **Tests:** the ones that pin the body wheel's counts, lists, and zoom values change. New ones cover §1: which sensation is open for each state, slivers' and open cells' widths, what stays still, keys and taps on slivers, links, and reduced motion. No code path exists only for tests.
- **Link previews:** the rings' edges and the feelings change, so `public/og/` is redrawn once both parts are settled.
- **`docs/content-review.md`** is rebuilt.
- **`ACCESSIBILITY.md` and the roadmap's known issues:** the body wheel's small place names and small outer cells are updated with the new sizes. The issue stays for the feelings wheel.
- **The app's icons** don't change.

## Checking it

- The unit and end-to-end tests, in five browsers.
- The viewport sweep, for label sizes on every screen it covers.
- The keyboard, in a browser.
- By Lucas, on his phone. A screen reader on a real phone is still not done, and VoiceOver on iPhone already can't reach the wheel's words ([known issue](../../ROADMAP.md#navigation)).

## For Lucas to check

1. **Moved's new definition** (§2, Cards).
2. **The weakest additions:** Feeling tall, Chills → Love, and Heart in throat → Amazed.
3. **The names Savor it, Aim higher, and Give back.** They're Claude's, for the research's "savor", "dream big" and "strive", and "be kind".

[moved]: ../../reference/zickfeld-kama-muta.md
[sighs]: ../../reference/teigen-vlemincx-sighs.md
[light]: ../../reference/hartmann-lightness.md
[body]: ../../reference/behnke-positive-emotions-body.md
[posture]: ../../reference/wainio-theberge-posture-pride.md
[tall]: ../../reference/duguid-goncalo-power-height.md
[urges]: ../../reference/fredrickson-broaden-and-build.md
[attraction]: ../../reference/hughes-attraction.md
[idioms]: ../../reference/kovecses-emotion-metaphors.md
[saliva]: ../../reference/stress-dry-mouth.md
