# Good feelings on the body wheel, and an outer ring that opens

Date: 2026-12-13. Status: approved by Lucas, 2026-12-13. A project, in two parts that ship one after the other: how the body wheel's outer ring looks and opens (§1), then what it says (§2 to §4).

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
| What gets in | Only what someone would come here with: they notice it, and wonder what it is. Then research, or a clear reason, decides the feelings under it | Lucas |
| Who checks it | Agents that know nothing of this work, since the first list leaned heavily toward good feelings (§2) | Lucas |
| The outer ring at rest | Every feeling is an even sliver with a faint line, no word | Lucas, after trying several versions |
| What opens it | Picking or opening a sensation, or one of its feelings. Picking a place opens nothing | Lucas |
| Where an opening sensation gets its room | From the cells near it, never the whole wheel, so picking doesn't turn the wheel | Lucas, after trying three ways |
| The ring's depth | Thinner than the feelings wheel's; the wheel's outer size stays | Lucas |
| Feelings per sensation | 2 to 4 (was 2 or 3) | Claude: 4 is the most any sensation needs |
| Cuts | No sensation goes. Two feelings give up their place to better ones (§2) | Claude's proposal, agreed by Lucas |

## Approaches

How to make room, each built and tried on a phone on 2026-12-13 (branch `spike/and-more-cell`, local and throwaway):

- **Add the cells to today's ring.** The simplest, but outer cells shrink from about 15 px to 11 px tall on a phone.
- **An "and 2 more" cell** when a sensation has more than 3 feelings. Lucas's idea. It says what it does, but it's the only outer cell that isn't a feeling.
- **Slivers for the hidden feelings only.** Keeps every cell a feeling, but two or more hidden ones are about 7 px each.
- **Every feeling a sliver until its sensation is picked (chosen).** One rule for every sensation, and the opened feelings get more room than today.

How the wordless ring looks: as deep as before ("feels very empty"), short tabs that stretch out (Lucas liked them best, but they change the wheel's outline and undo its spacing), soft bars (they read as blurred words, or as loading), and **a thinner ring with a faint line (chosen)**.

Where an opening sensation gets its room:

- **From the whole wheel,** which turned to hold the tapped word still. Lucas: "the wheel slowly rotates. And for some reason that really bugs me." Nearly everything moved 3° to 5° on each pick, and it added up: picking 20 sensations in order turned the wheel 61°.
- **From nowhere, until you open a word.** A pick only showed the words, in cells still 13 px tall on an iPhone. Nothing moved, but the picked sensation's feelings stayed small.
- **From the cells near it (chosen).** The feelings still open on a pick, and the wheel never turns.

## 1. The outer ring opens

Only the body wheel changes. The feelings and emoji wheels draw and behave as they do now.

### At rest

- The rings' edges move from 0.12, 0.32, 0.62, 1 to **0.12, 0.37, 0.76, 1**. The wheel's outer edge, its place on the page, and the card don't move.
- Every feeling is a sliver of the same width, in its feeling's color, with no word. In its place is a line as long as the word, centered, about a fifth as thick as the text is tall, in the label's color at 35%.
- In forced colors, the line is the label's system color at full strength.

### Opening

- **A sensation is open while it, or any feeling under it, is picked or opened.** At most one is open at a time. Picking a place, picking something else, or Start over closes it.
- **Its feelings widen to full cells and their words fade in as the lines fade out.** A sliver is half as wide as an open feeling.
- **The room comes from the cells near it.** An opening sensation pushes its neighbors outward on both sides, in all three rings at once, so every sensation stays in line with its feelings. The push is full at the sensation's edges and fades evenly to nothing 60° past them. Nothing beyond that moves.
- **Picking never turns the wheel.** Every cell has a resting place, and an open sensation only pushes cells away from theirs, so the moves never add up. When everything closes, every cell is back where it started, unless you turned the wheel yourself.
- **What you tapped stays put, or close to it.** On the whole wheel, a sensation opens out from whichever spot keeps the tapped cell's middle still on screen. That spot can lie up to 7° outside the sensation and no further, or a long walk round the wheel would push cells far from their resting places. So a tapped word can slide when you pick neighbors one after another in the same direction: about 2° on average and 5° at most, in a walk of 20.
- **Picking another feeling in the open sensation moves nothing.**
- **With a word opened,** it stays at 3 o'clock, as today.
- It moves on the same spring as the camera, so opening and zooming are one motion. With reduced motion, it's instant.
- **Tapping a sliver** picks that feeling, as tapping an outer cell does today, which opens its sensation. A second tap, or a double tap, opens the word.
- **Spinning the outer ring** shows the word of whichever sliver passes 3 o'clock, so you can see what will open.
- **A link to a feeling** loads with its sensation already open.

### Sizes

Measured on the trial with everything in §2 on the wheel:

| | iPhone 13, today | With this | 1440 × 900, today | With this |
|---|---|---|---|---|
| Place names | 8.5 px | 10.5 px | 11 px | 13 px |
| Sensation names | 9.5 px | 10 px | 11.5 px | 12 px |
| An open feeling's cell | 15 px | 26 px | 18 px | 31 px |
| A sliver | none | 13 px | none | 16 px |

- **Words keep today's sizes, or close.** Lucas, 2026-12-13: "I kind of want the label sizes to be what they were before." A feeling's word is the size it is today, and never bigger than its sensation's.
- **An opened word** is as big as it is today, and opening a feeling zooms in as far as it does today, though its cell is now taller.
- **The resting view doesn't change:** which screens show the whole wheel, the half-wheel, or the side view stays as it is for all three wheels, though the app works that out from the narrowest outer cell and slivers are narrower.
- **No label changes size when something opens or closes.** Each ring keeps one size, worked out from the resting wheel.
- On a 375 × 667 phone an open feeling is 25 px, just over the 24 px minimum for tapping, and on a sideways iPad 23 px, just under it. They're 14 and 13 today.
- **Slivers beside an open sensation get narrower,** by about a quarter at most: 10 px instead of 13 on an iPhone 13. They show no words, but a two-feeling sensation's name gets tight: on the trial, "Lightness" touches its cell's line at worst. No name may touch a line, so the build widens the 60° fade as far as that takes. On an iPhone 13, 75° just clears it and 90° leaves a little room; more of the wheel then moves on each pick.

### On a phone, an opened sensation shows its feelings

Today, opening a sensation on an upright phone centers its ring, and its feelings' words are cut off by the screen's edge. With the thinner ring there's room, so the view frames the sensation and its feelings together, 1rem from each side. This moves the opened sensation to the left of where it sits today.

### Screen readers and keys

- The tree lists every feeling under its sensation, as today. Nothing about slivers is announced, since nothing is hidden from it.
- The arrow keys move through every feeling, opening each sensation as they reach it.
- Color isn't the only way to tell slivers apart: picking one names it on the card and on the wheel.

## 2. What's added

From 46 sensations and 124 feelings to **50 and 158**.

| Family | Today | With this |
|---|---|---|
| Scared | 40 (32%) | 44 (28%) |
| Bad | 31 (25%) | 36 (23%) |
| Sad | 22 (18%) | 29 (18%) |
| Happy | 12 (10%) | 21 (13%) |
| Angry | 16 (13%) | 19 (12%) |
| Love | 3 (2%) | 9 (6%) |

### How the list was made

The first version had 57 sensations, and 37 of its 42 new feelings were good ones. Lucas: "you added mostly happy feelings. Like by a huge margin." Claude had looked only for good ones. He asked for the list to be made the way the wheel was, from research and from how people use it, and for a cold check, "because obviously I put bias into you."

So the list was rebuilt from today's wheel, using agents that knew nothing of this work and weren't told good feelings were the question:

1. **One wrote 60 everyday moments** when someone notices something in their body, without seeing any wheel, and said which ones people would stop and wonder about.
2. **One judged every candidate** for whether anyone would come looking with it. The list was shuffled, nothing was marked as new, and it had 12 decoys.
3. **One researched** which sensations go with which feelings, giving each family equal effort.
4. **Two walked 50 fresh moments,** by labels alone, through today's wheel and the rebuilt one. Neither knew there were two.

| Of 50 fresh moments | Today's wheel | Rebuilt |
|---|---|---|
| Found something on the first try | 34 | 43 |
| Dead ends | 3 | 0 |
| Reached a word the moment's author had in mind | 31 | 38 |

**What this does and doesn't show.** The moments, walks, and ratings are all agents' judgment, not people's, and one walk each is a small test. The rebuilt list was then changed using what the walks turned up: five entries nobody used came out, five misses were fixed, and Lucas cut a sixth, Big sigh. The final list hasn't been walked again, since those moments can no longer test it.

**When people wonder,** by the first agent's account: the cause is missing, late, or too small for the reaction, or it pulls two ways. Good feelings seldom send people looking for a word. The ones that do are quiet (content, grateful, relieved), mixed (warmth with an ache), or arrive for no reason.

**Backed by,** below: *Research* has a source with a note. *Reasoned* is our own reason, or a gap the cold checks found. *Speech* is how people commonly put it.

### New sensations

| Place | Sensation | Feelings | Backed by |
|---|---|---|---|
| Chest | Warm / full chest | Love, Content, Grateful, Proud | Research: warmth in the chest goes with [being moved and with closeness][moved]. The others are speech ("a full heart"). The most used new sensation in the walks. |
| Chest | Aching chest | Lonely, Nostalgic, Grief, Hurt | Research, weaker: loneliness and being left out are [felt in the chest][maps]. The ache is speech ("heartache"), and all three cold checks asked for it or mapped to it. |
| Whole body | Lightness | Joy, Relieved | Research for Joy: [happiness feels light][light]. Relieved is reasoned: a weight put down. |
| Whole body | Relaxed | Calm, Relieved, Content | Research: relaxation is [felt through the whole body][maps], and [muscles let go after a sigh][sighs] |

### Added to sensations already there

| Sensation | Now | Backed by |
|---|---|---|
| Hot face | Embarrassed, **Angry**, **Flattered**, Ashamed | Angry: research on [anger as heat][idioms], and it was on the first body wheel. Flattered is reasoned: praise makes people blush. |
| Foggy head | Confused, Down, **Numb**, Burned out | Reasoned: people describe feeling cut off as fog, or being behind glass |
| Lump in throat | Hurt, **Moved**, Guilty, Grief | Research: [being moved][moved] |
| Tight throat | Anxious, **Grief**, Panicked, Disgusted | Reasoned: in the walks, "my throat closed up" led here before Lump in throat |
| Clenched teeth | Frustrated, **Anxious**, Resentful, Overwhelmed | Reasoned |
| Tense shoulders | Anxious, Frustrated, Overwhelmed, **Resentful** | Reasoned |
| Racing heart | Angry, **Attracted**, Scared, Excited | Research: [attraction][attraction] |
| Tight chest | Anxious, **Trapped**, **Overwhelmed**, Resentful | Reasoned |
| Short breath | Overwhelmed, Anxious, **Panicked** | Research: a [panic symptom][dsm] |
| Sinking feeling | Disappointed, **Dread**, **Left out**, Shocked | Dread: speech. Left out: research, weaker, [felt in the chest and belly][maps]. |
| Butterflies | Nervous, **Attracted**, Excited | Research: [attraction][attraction] |
| Queasy | Anxious, **Guilty**, Disgusted | Reasoned: "sick about it" |
| Chills | Scared, Awe, **Moved**, Inspired | Research, weaker: chills go with [being moved][moved], but less than warmth or tears do, and it varies by country |
| Skin crawling | Disgusted, **Uneasy**, Violated | Speech: "it gives me the creeps" |
| Heaviness | Down, Helpless, **Grief** | Research, weaker: [sadness feels heavy][light]; grief itself wasn't tested |
| Weak knees | Scared, **Relieved**, Squeamish, Aroused | Speech: legs like jelly after good news |
| Lash out | Furious, **Overwhelmed**, Hurt, Provoked | Reasoned: snapping over something small |
| Back away | Repulsed, Contempt, **Uncomfortable** | Reasoned; Uncomfortable had no path |
| Cry | Overwhelmed, **Moved**, Frustrated, **Helpless** | Research: [being moved][moved], and [helplessness, at the core of crying][crying] |

### Two feelings that give up their place

- **Grateful, under Cry,** for Moved. The first spec chose it as "the wheel's closest word for being moved", and the feelings wheel now has that word.
- **Worried, under Sinking feeling,** for Dread, the closer word for a drop in the stomach. Two of the cold checks missed Dread there.

### Order

Sensations keep their places. In the Chest, the new ones sit where they keep one color from running long: Racing heart, Tight chest, Aching chest, Short breath, Hollow chest, Warm / full chest, Heavy heart. In Whole body, Lightness follows Heaviness, its opposite, and Relaxed follows Nothing much.

### Cards

- **"You might notice"** on each feeling's card is updated to agree with the new paths, still 2 to 4 per feeling. Where a feeling has more than 4, keep the ones best backed here.
- **Card phrases:** "An ache in your chest", and "A feeling of lightness" in place of "Feeling light". The rest have theirs.
- **Light body is now labeled Lightness,** to pair with Heaviness and to look less like Lightheaded. It keeps its id, `light-body`. **Relaxed** keeps its label and id, though Relaxed is also a feeling, as Restless already is (Lucas).
- **Moved's definition widens.** Today: "Deeply affected, maybe to tears, by someone's suffering or their courage through it." The research is clear that being moved is mostly not about suffering. Proposed: "Deeply touched, maybe to tears, by someone's kindness or courage, or by suddenly feeling close." Today's card would greet someone who came from loving chills with a line about suffering. It stays under Love → Compassion, which fits the wider meaning a little less well; moving it is a question for the feelings wheel, not this change.

## 3. What was considered and left out

- **The urges to aim higher, savor it, give back, look closer, and play.** One theory pairs each with a good feeling, but nobody comes to the wheel with them. Lucas: "no one's going to come here and be like, I have the urge to aim higher."
- **Feeling tall.** Pride does show in posture, but people say "proud" first. It stays on cards.
- **Going quiet, keeping on checking, putting it off, no appetite, and laughing.** The cold checks suggested the first four and passed the last, but nobody used any of them in the walks. They're the first to reconsider if people ask.
- **Big sigh.** It did well with the cold checks, and research backs it, but it isn't a sensation by the rules we already have: it's something you do, and others can hear it (Lucas). Relieved has three other paths.
- **Love under Chills.** Moved is the closer word, and the two can't share a sensation, since Moved sits under Love.
- **Smiling, wide eyes, and raised eyebrows:** others see them more than you feel them, so they still fail the eyes-closed test.
- **Merging sensations.** The judge would fold Heart in throat into Racing heart, Tight throat into Lump in throat, Cold hands into Sweaty palms, Weak knees into Shaky hands, and a few more. Nothing is merged here; Lucas chose several of them himself. With the thinner ring there's no need to merge for room.
- **Offended** still has no path. It can't join Angry under Hot face, where it fits best, since Offended sits under Angry.
- **Dry mouth stays,** but its backing was overstated. [The studies disagree][saliva] about whether stress dries the mouth.

## 4. Rules that change

In `src/data/README.md`:

Only the rules this change breaks on purpose:

- **Good feelings.** "Pleasant feelings come in only as the other reading of a sensation" goes, with its data test. Good feelings follow the same rules as the rest, and a sensation may lead only to good ones.
- **Feelings per sensation:** 2 to 4, up from 2 or 3, with its data test.

Every other rule stays as written.

The README's "Research behind the body wheel" changes to match: it no longer says good feelings appear only as the other reading, it says which new words are reasoned, and it says plainly that [measured body signals barely differ between good feelings][body], so the wheel rests on what people say they feel.

## 5. Everything else it touches

- **Tests:** the ones that pin the body wheel's counts, lists, and zoom values change. New ones cover §1: which sensation is open for each state, slivers' and open cells' widths, that picking never turns the wheel and closing puts every cell back, that the tapped word stays put, that no name touches its cell's line, keys and taps on slivers, links, and reduced motion. No code path exists only for tests.
- **Link previews:** the rings' edges and the feelings change, so `public/og/` is redrawn once both parts are settled.
- **`docs/content-review.md`** is rebuilt.
- **`ACCESSIBILITY.md` and the roadmap's known issues:** the body wheel's small place names and small outer cells are updated with the new sizes. The issue stays for the feelings wheel.
- **The app's icons** don't change.

## Checking it

- The unit and end-to-end tests, in five browsers.
- The viewport sweep, for label sizes on every screen it covers.
- The keyboard, in a browser.
- By Lucas, on his phone. A screen reader on a real phone is still not done, and VoiceOver on iPhone already can't reach the wheel's words ([known issue](../../ROADMAP.md#navigation)).

## What Lucas checked

Lucas agreed to Moved under Chills in place of Love, to Moved's new definition (§2, Cards), to Cry without Grateful and Sinking feeling without Worried, and to an opened sensation sitting further left on phones (2026-12-13).

[moved]: ../../reference/zickfeld-kama-muta.md
[sighs]: ../../reference/teigen-vlemincx-sighs.md
[light]: ../../reference/hartmann-lightness.md
[body]: ../../reference/behnke-positive-emotions-body.md
[attraction]: ../../reference/hughes-attraction.md
[idioms]: ../../reference/kovecses-emotion-metaphors.md
[saliva]: ../../reference/stress-dry-mouth.md
[maps]: ../../reference/nummenmaa-bodily-maps.md
[dsm]: ../../reference/dsm-5-symptoms.md
[crying]: ../../reference/vingerhoets-crying.md
