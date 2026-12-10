# Roadmap: Feels on Wheels

The living list of what's built, what's next, and what's still an idea. Specs are frozen once approved; this file is not. Update it when a spec is approved, when a change ships, and whenever new or later work comes up, so nothing lives only in a chat.

**Aim:** every way to identify an emotion, in a fast, accessible, lightweight feelings wheel that works offline, installs as an app, and supports light and dark mode. Built for Lucas first and meant to go public later.

## Shipped

Each change is used before the next one is designed. When Lucas picks an idea to build, it moves into this table, named by what it does. Older rows keep the version numbers they shipped with. Where what shipped differs from its spec, the differences are in a changes file next to the spec, linked as *changes*. The feedback behind each shipped change is in its spec, and in the git history for v1.3.1.

| Change | Status | Spec and plan |
|---|---|---|
| v1: Core wheel | Shipped | [spec](superpowers/specs/2026-11-06-feelings-wheel-v1-design.md), [plan](superpowers/plans/2026-11-06-feelings-wheel-v1.md) |
| v1.1: Selected and opened states, card redesign | Shipped | [spec](superpowers/specs/2026-11-07-feelings-wheel-v1.1-design.md), [plan](superpowers/plans/2026-11-07-feelings-wheel-v1.1.md) |
| v1.2: Fixes and polish from using v1.1 | Shipped | [spec](superpowers/specs/2026-11-07-feelings-wheel-v1.2-design.md), [plan](superpowers/plans/2026-11-07-feelings-wheel-v1.2.md) |
| v1.3: Layout, card and controls polish from using v1.2 | Shipped | [spec](superpowers/specs/2026-11-07-feelings-wheel-v1.3-design.md), [plan](superpowers/plans/2026-11-07-feelings-wheel-v1.3.md) |
| v1.3.1: Small fixes from using v1.3 | Shipped | No spec or plan. Commits 3fb060e, def355a, b340a1a. |
| v2: Body sensations wheel | Shipped | [spec](superpowers/specs/2026-11-08-feelings-wheel-v2-body-wheel-design.md), [plan](superpowers/plans/2026-11-08-feelings-wheel-v2-body-wheel.md) |
| v2.1: Polish from using v2 (card headings, heartbeat, sliding switch, context-ring labels, sideways phones, body colors) | Shipped | [spec](superpowers/specs/2026-11-08-feelings-wheel-v2.1-design.md), [plan](superpowers/plans/2026-11-08-feelings-wheel-v2.1.md), [changes](superpowers/specs/2026-11-08-feelings-wheel-v2.1-changes.md) |
| v2.2: Polish from using v2.1 (wheel under the card's column, one-line breadcrumbs, halo dot, core feeling on the body wheel, message heading, no wheel chevron) | Shipped | [spec](superpowers/specs/2026-11-08-feelings-wheel-v2.2-design.md), [plan](superpowers/plans/2026-11-08-feelings-wheel-v2.2.md) |
| v2.2.1: Sideways phones with the notch on the left: the opened word keeps 1rem clear of the notch, not the screen's edge | Shipped | No spec or plan. Fixes the known issue found using v2.2: the camera's left margin now starts after `safe-area-inset-left`. Commits on main after 9fc8944. |
| Going public, step 1: shareable | Shipped 2026-11-09 | [spec](superpowers/specs/2026-11-09-feels-on-wheels-going-public-design.md), [plan](superpowers/plans/2026-11-09-feels-on-wheels-going-public.md) |
| Going public: Cloudflare, feelsonwheels.app and About at `/about` | Shipped 2026-11-13 | [spec](superpowers/specs/2026-11-13-feels-on-wheels-cloudflare-domain-design.md), [plan](superpowers/plans/2026-11-13-feels-on-wheels-cloudflare-domain.md), [changes](superpowers/specs/2026-11-13-feels-on-wheels-cloudflare-domain-changes.md) |
| <a id="real-paths-a-small-router-and-cleaner-urls"></a>URLs: real paths, a small router, and a Worker for first visits | Shipped 2026-11-14 | [spec](superpowers/specs/2026-11-13-feels-on-wheels-urls-routing-design.md), [plan](superpowers/plans/2026-11-13-feels-on-wheels-urls-routing.md), [changes](superpowers/specs/2026-11-13-feels-on-wheels-urls-routing-changes.md) |
| <a id="about-page-rework"></a><a id="the-about-page-1"></a>About page rework: why it exists with a sign-off, install steps, the GitHub icon and fixed credit links | Shipped 2026-11-14 | [spec](superpowers/specs/2026-11-14-feels-on-wheels-about-rework-design.md), [plan](superpowers/plans/2026-11-14-feels-on-wheels-about-rework.md), [changes](superpowers/specs/2026-11-14-feels-on-wheels-about-rework-changes.md) |
| Keys turn the wheel, no focus ring after a tap, real links on the card, new tabs on About, and tap the opened word to close it | Shipped 2026-11-14 | [spec](superpowers/specs/2026-11-14-feels-on-wheels-keys-and-focus-design.md), [plan](superpowers/plans/2026-11-14-feels-on-wheels-keys-and-focus.md), [changes](superpowers/specs/2026-11-14-feels-on-wheels-keys-and-focus-changes.md) |
| Share buttons, About in the start message, and per-feeling link previews | Shipped 2026-11-15 | [spec](superpowers/specs/2026-11-15-feels-on-wheels-share-and-preview-design.md), [plan](superpowers/plans/2026-11-15-feels-on-wheels-share-and-preview.md), [changes](superpowers/specs/2026-11-15-feels-on-wheels-share-and-preview-changes.md) |
| Question first in page order, Tab onto the wheel selects nothing, a ring around the focused wheel, and the instruction by device | Shipped 2026-11-15 | [spec](superpowers/specs/2026-11-15-feels-on-wheels-question-first-design.md), [plan](superpowers/plans/2026-11-15-feels-on-wheels-question-first.md), [changes](superpowers/specs/2026-11-15-feels-on-wheels-question-first-changes.md) |
| <a id="the-wheel-and-the-card"></a><a id="a-different-word-to-start-on"></a><a id="return-to-the-word-you-jumped-from"></a><a id="feeling-links-underlined-in-their-feelings-color"></a>Start on Happy and Whole body at 3 o'clock, Back to the word you jumped from, and breadcrumbs in their own color | Shipped 2026-11-15 | [spec](superpowers/specs/2026-11-15-feels-on-wheels-wheel-and-card-design.md), [plan](superpowers/plans/2026-11-15-feels-on-wheels-wheel-and-card.md), [changes](superpowers/specs/2026-11-15-feels-on-wheels-wheel-and-card-changes.md) |
| <a id="rework-the-body-wheels-areas-and-sensations"></a>Body wheel rework: places head to toe, Urges, two strings per sensation, and its research in public | Shipped 2026-11-16 | [spec](superpowers/specs/2026-11-15-feels-on-wheels-body-wheel-rework-design.md), [plan](superpowers/plans/2026-11-16-feels-on-wheels-body-wheel-rework.md), [changes](superpowers/specs/2026-11-15-feels-on-wheels-body-wheel-rework-changes.md) |
| Known issues: card text that keeps its size when the phone turns, no double-tap zoom on labels, one rest view for both wheels, opened rings that fit the screen, opened labels that fit their cell, a wheel that keeps its axis while it turns, labels that never disappear, and an opened wedge centered below the controls | Shipped 2026-11-18 | [spec](superpowers/specs/2026-11-18-feels-on-wheels-known-issues-design.md), [plan](superpowers/plans/2026-11-18-feels-on-wheels-known-issues.md), [round-two plan](superpowers/plans/2026-11-18-feels-on-wheels-known-issues-round-2.md), [round-three plan](superpowers/plans/2026-11-18-feels-on-wheels-known-issues-round-3.md), [changes](superpowers/specs/2026-11-18-feels-on-wheels-known-issues-changes.md) |
| <a id="snapshots-across-devices-and-window-sizes"></a>Screenshots of every layout on real phones, tablets and computers, in Chromatic | Shipped 2026-11-18 | [spec](superpowers/specs/2026-11-18-feels-on-wheels-screenshots-design.md), [plan](superpowers/plans/2026-11-18-feels-on-wheels-screenshots.md), [changes](superpowers/specs/2026-11-18-feels-on-wheels-screenshots-changes.md) |
| Sideways tablets and computers: the core word stays in view with a middle word open, and opening a core word zooms in a little more | Shipped 2026-11-19 | [spec](superpowers/specs/2026-11-18-feels-on-wheels-sideways-zoom-design.md), [plan](superpowers/plans/2026-11-19-feels-on-wheels-sideways-zoom.md), [changes](superpowers/specs/2026-11-18-feels-on-wheels-sideways-zoom-changes.md) |
| <a id="an-opinionated-feelings-wheel"></a>An opinionated feelings wheel: six cores like a color wheel, 162 words chosen by rules and research, plain-language cards, the body wheel repaired to match, and the rules beside the data | Shipped 2026-11-26 | [spec](superpowers/specs/2026-11-26-feels-on-wheels-opinionated-wheel-design.md), [plan](superpowers/plans/2026-11-26-feels-on-wheels-opinionated-wheel.md), [changes](superpowers/specs/2026-11-26-feels-on-wheels-opinionated-wheel-changes.md) |
| Even label sizes: every label in a ring at one size, and with a word opened, dragging follows the finger wherever you grab | Shipped 2026-11-27 | [spec](superpowers/specs/2026-11-27-feels-on-wheels-even-labels-and-drag-design.md), [plan](superpowers/plans/2026-11-27-feels-on-wheels-even-labels-and-drag.md), [changes](superpowers/specs/2026-11-27-feels-on-wheels-even-labels-and-drag-changes.md) |
| <a id="show-which-word-will-open-after-a-spin"></a>Show which word will open after a spin: a floating outline that glides to the word in the middle | Shipped 2026-11-28 | [spec](superpowers/specs/2026-11-28-feels-on-wheels-spin-preview-design.md), [plan](superpowers/plans/2026-11-28-feels-on-wheels-spin-preview.md), [changes](superpowers/specs/2026-11-28-feels-on-wheels-spin-preview-changes.md) |
| One-line labels: labels never wrap, so nothing jumps while a word opens; Throat/mouth and Head/face | Shipped 2026-12-02 | [spec](superpowers/specs/2026-12-02-feels-on-wheels-one-line-labels-design.md), [plan](superpowers/plans/2026-12-02-feels-on-wheels-one-line-labels.md), [changes](superpowers/specs/2026-12-02-feels-on-wheels-one-line-labels-changes.md) |
| <a id="emoji-wheel"></a>Emoji wheel: a third wheel with the device's own emoji in place of words, for the words people commonly send an emoji for, each with a soft glow, and a card that stays on it | Shipped 2026-12-03 | [spec](superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-design.md), [plan](superpowers/plans/2026-12-03-feels-on-wheels-emoji-wheel.md), [third-ring plan](superpowers/plans/2026-12-03-feels-on-wheels-emoji-third-ring.md), [changes](superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-changes.md), [research](https://github.com/lpolito/feels-on-wheels/blob/9f3d0e95dfb8050fb42334b8fd62c109ea41010b/docs/emoji-use-research.md) |
| Emoji wheel link previews with the emoji on them: the wheel's own cells, each with its emoji in Noto's artwork, the core's emoji big | Shipped 2026-12-10 | [spec](superpowers/specs/2026-12-10-feels-on-wheels-emoji-previews-design.md), [plan](superpowers/plans/2026-12-10-feels-on-wheels-emoji-previews.md) |

## Ideas

Not in any order; none is chosen yet. They're grouped by what they touch, and ideas in one group are worth designing together. Older docs and commits call strength, a dropped idea, v2; v2 is now the body sensations wheel.

| Idea | Group | Status |
|---|---|---|
| [Search for a word](#search-for-a-word) | [New ways to identify an emotion](#new-ways-to-identify-an-emotion) | Idea |
| [Open questions in the feelings wheel](#open-questions-in-the-feelings-wheel) | [The wheels' content](#the-wheels-content) | Idea |
| [Narrower feelings on the body wheel's card](#narrower-feelings-on-the-body-wheels-card) | The wheels' content | Idea |
| [An emoji wheel for kids](#an-emoji-wheel-for-kids) | The wheels' content | Idea |
| [Languages](#languages) | [URLs, routing and hosting](#urls-routing-and-hosting) | Planned |
| ["Did you mean" on not found](#did-you-mean-on-not-found) | URLs, routing and hosting | Idea |
| [Start over on not found](#start-over-on-not-found) | URLs, routing and hosting | Idea |
| [The wheel switch as real links](#the-wheel-switch-as-real-links) | URLs, routing and hosting | Idea |
| [Page titles without "wheel"](#page-titles-without-wheel) | URLs, routing and hosting | Idea |
| [Emoji in the emoji wheel's addresses](#emoji-in-the-emoji-wheels-addresses) | URLs, routing and hosting | Idea |
| [Spin by grabbing the wheel](#spin-by-grabbing-the-wheel) | [Layout and touch](#layout-and-touch) | Idea |
| [The start message beside the wheel on wide screens](#the-start-message-beside-the-wheel-on-wide-screens) | Layout and touch | Idea |
| [Check every test is worth keeping](#check-every-test-is-worth-keeping) | [Tests](#tests) | Idea |

These are what Lucas asked for. Each idea's brainstorm starts here. The sources named below are described in [reference/](reference/README.md).

### New ways to identify an emotion

Each of these is a big change of its own, not polish to what's there.

#### Search for a word

- Lucas, 2026-11-23: "I often want to find a word quickly and cannot." Type a word and jump to it on the wheel, with fuzzy matching so a typo or a partial word still finds it.
- Meets ["Did you mean" on not found](#did-you-mean-on-not-found), which needs the same matching of a mistyped word to a real one.
- To decide when designing: where the search box lives on phones and computers, whether it searches both wheels (feelings and body sensations), whether it matches definitions or only labels, what it shows for a word that's on the wheel twice, and how it works with the keyboard and screen readers.

<a id="the-body-wheels-content"></a>

### The wheels' content

What the wheels say: their words, definitions, and how feelings relate to sensations. Whatever is decided here gets written down as rules beside the data (`src/data/README.md`, with an `AGENTS.md` there that loads it), not only in a spec.

#### Open questions in the feelings wheel

Left open when the [opinionated feelings wheel](superpowers/specs/2026-11-26-feels-on-wheels-opinionated-wheel-design.md) shipped (its §6).

- **"I feel bad for them."** Nearly half of "feel bad" is guilt or sympathy. Guilty is under Bad, but Sorry for someone is under Sad → Heartache, and nothing under Bad leads there; Bad's card can't point to it without a tacked-on clause (Lucas, 2026-11-25). The order helps a little: Sympathy sits beside Sorry for someone, where Love meets Sad. If people who feel bad for a friend don't find it, putting Sorry for someone in two places is the fix.
- **Jealous and Envious.** Jealous is a middle word with Envious and Possessive, the two everyday kinds of jealousy. Lucas, 2026-11-22: "I just don't think it works very well", and he'd rather not have both Jealous and Envious, but Jealous has nowhere else to sit except a stretched Resentful.
- **Check the whole wheel through a user's eyes,** as `src/data/README.md` describes, which would settle the first question. Lucas looked over the wheel himself on 2026-11-26 and saw nothing noteworthy.
- Meets [Languages](#languages), which depends on which words the wheel has.

#### Narrower feelings on the body wheel's card

- Lucas, 2026-11-26: on the body wheel's card, when a feeling under "Could be feeling" or "Could also be feeling" is a core feeling or a middle-ring word, list the words nested under it on the feelings wheel, so the narrower feelings are right there without jumping to the feelings wheel. First step: try it and see how it looks.
- Fits the body wheel's rule that a sensation never lists a word together with the words nested under it ([src/data/README.md](../src/data/README.md)): the card would show them as narrower readings of the one feeling, not as more choices beside it.
- To decide when designing:
  - where they go: under each feeling, or in their own part of the card before or after "Could also be feeling";
  - what to call them: narrower, more specific, or related feelings, or another phrase;
  - for a core feeling, its middle-ring words only, or the outer words too;
  - whether each one links to its word on the feelings wheel, like the feelings they're nested under;
  - how long the card gets, since a core feeling can have several middle-ring words, and how the list reads to a screen reader.
- Example: on the body wheel, Overwhelmed (a middle word) is under several sensations; its card would also list Burned out and Pressured, the words under it on the feelings wheel.

#### An emoji wheel for kids

- Lucas, 2026-12-05, reviewing the [emoji wheel](superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-design.md)'s picks: the emoji wheel can't serve adults and kids at once, and trying makes the picks hard to decide. Its emoji follow how teens and adults send them (`src/data/README.md`), so 🥵 is Aroused, though kids send it for being too hot. A kids' switch on the emoji wheel would pick each emoji for "the face you'd make if you felt this way", not "how emoji are used when talking to people", and would likely flip many of them.
- To decide when designing: where the switch lives, which words a kids' wheel has, and what research backs a kid's reading of a face.

### URLs, routing and hosting

What's left after the [URL redesign](superpowers/specs/2026-11-13-feels-on-wheels-urls-routing-design.md), which settled the URL structure: [languages](#languages) fill the room it leaves for them, and ["Did you mean"](#did-you-mean-on-not-found) and [Start over](#start-over-on-not-found) build on its not-found message.

#### "Did you mean" on not found

- On the not-found message, a "Did you mean Playful?" link when the address's last part is a real word in the wrong place (`/playful`, `/sad/playful`) or one letter off from one (`plaful`). Lucas, 2026-11-13, left out of the [URL redesign](superpowers/specs/2026-11-13-feels-on-wheels-urls-routing-design.md) to keep it small.
- Without it, not found names the word ("There's no "plaful" on the wheel.") and points to the other wheel.
- To decide when designing: how close counts as a typo, and which place to suggest when the word sits in more than one.

#### Start over on not found

- Lucas, 2026-11-14: the not-found message shows the Start over button. Tapping it replaces the mistyped address (a history replace, not a new entry) with the nearest base wheel: `/body` for an address under the body wheel, `/` otherwise.
- Today Start over shows only while a word is selected, and not found shows the whole wheel with nothing selected, so the button is hidden; the only way on is the message's link to the other wheel, or picking a word.
- To decide when designing: what "nearest" means for an address that names no wheel, where focus goes after it, and whether it meets ["Did you mean"](#did-you-mean-on-not-found) on the same message.

#### Languages

- Spanish first (the [reference site](reference/core-feelings-wheel.md#the-reference-site) had an Español toggle, and Braman publishes a Spanish wheel), plus a language switcher.
- Adding a language means adding one locale file; no text is hard-coded.
- To decide when designing: stable English slugs in every language (`/es/happy/…`) or translated ones (`/es/feliz/…`). The URL shape (a `/es/` prefix, English unprefixed) is set by the [URL redesign spec](superpowers/specs/2026-11-13-feels-on-wheels-urls-routing-design.md) §9.
- The link preview's alt text lowercases the wheel's name in code (`src/og.ts`: "the feelings wheel"), which is wrong for languages that capitalize nouns, such as German. To decide when designing: a separate lowercase name per wheel in the locale, or alt text written whole per wheel. A wheel can already have its own alt text (`imageAlt` in its locale text, which the emoji wheel uses), but it still fills in the lowercased name.

#### The wheel switch as real links

- Lucas, 2026-12-03: he wants to Command-click a wheel in the switch to open it in a new tab, and can't, since its options are buttons.
- Each wheel has its own address (`/`, `/body`, `/emoji`), so the options could be links to them, with a plain click switching in place as today and any other click (new tab, Copy Link) left to the browser, as the card's links already do ([keys and focus spec](superpowers/specs/2026-11-14-feels-on-wheels-keys-and-focus-design.md)).
- To decide when designing: how a group of links still reads as a switch to screen readers (today it's a group of buttons with the current one pressed), what the sliding pill and arrow keys do with links, and whether a link opens the wheel at rest or at the word you're on.

#### Page titles without "wheel"

- Lucas, 2026-12-03: the body wheel's page title should say "Body sensations", not "Body sensations wheel". The emoji wheel's already says "Emojis" ([changes](superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-changes.md)).
- A wheel's `title` in the locale sets its page title apart from its `name`, which still names it in the link preview's alt text ("the body sensations wheel") and in what screen readers hear when the wheel changes. So this is `"title": "Body sensations"` in `wheels.body`, and the tests that check the title.

#### Emoji in the emoji wheel's addresses

- Lucas, 2026-12-08: explore using the emoji themselves in the emoji wheel's addresses, such as `/emoji/😃/🤯/🤩` in place of `/emoji/happy/amazed/impressed`.
- Each emoji is used once per core, so a path of emoji is as unique as a path of words, even where cores share one (😔 is Lonely under Sad and Guilty under Bad).
- To decide when designing:
  - how they look where people see them: browsers show emoji in the address bar, but a copied link is often percent-encoded (`%F0%9F%98%83`), and chat apps and link previews differ;
  - the hard ones to spell in a path: pairs (😡🖕), joined emoji (❤️‍🩹, 😮‍💨), and the invisible character that makes ❤️ a color emoji, so an address without it still finds its cell;
  - whether word addresses keep working, and which is the canonical one for search engines and the sitemap;
  - what happens to shared links when an emoji pick changes, since picks have changed more often than words;
  - what the Worker (`src/worker/`) and the router need to match them.

### Layout and touch

#### Spin by grabbing the wheel

- Lucas, 2026-12-03: only a drag that starts on the wheel should spin it. A drag on the background around it (white or black, by theme) should do what it does on any page, such as swiping back. He'd gone the other way before, and now thinks taking swipes only on the wheel would make getting around easier.
- Today a drag spins the wheel from anywhere on the stage (v1.3 [§3.5](superpowers/specs/2026-11-07-feelings-wheel-v1.3-design.md)), and since v2.2 from the column beside the card too ([§3.1](superpowers/specs/2026-11-08-feelings-wheel-v2.2-design.md)). The grab cursor already shows only over the wheel's disc.
- Meets the known issue [Going back on phones](#navigation): swiping back doesn't work anywhere on the page.
- To decide when designing: what a pinch or scroll off the wheel does, whether a tap off the wheel still closes or clears, and how much is left to swipe on a phone, where the zoomed wheel fills most of the screen.

#### The start message beside the wheel on wide screens

- Lucas, 2026-12-03: on a computer with the window maximized, the "How are you feeling?" message is too far from the wheel. A maximum width for the layout, or for the message, would keep it close beside the wheel, as in a screenshot he shared with the message just right of the wheel's edge.
- Today on a computer the message sits in the column on the right, and the whole wheel is centered in the space left of it (v2.2 [§3.1](superpowers/specs/2026-11-08-feelings-wheel-v2.2-design.md)), so the gap grows with the window.
- To decide when designing: whether the column moves in toward the wheel or the whole layout gets a maximum width, whether the card follows the message, and how it looks on a very wide screen.

### Tests

#### Check every test is worth keeping

- Lucas, 2026-11-16: the test suites are huge and keep growing, about 9,000 lines across 45 unit and end-to-end files. Go through them and keep only the tests that earn their place.
- Found during the body wheel rework: some tests just restate the content (the body wheel's full list of sensations, exact cell counts, the exact feelings under one sensation). They duplicate `body.json` word for word and have to be edited with every content change, without catching anything. Tests that check rules (every feeling is on the feelings wheel, 2 or 3 feelings per sensation) or behavior (with any valid path) are worth more.
- To decide when designing: what a test has to protect to stay, whether a single snapshot replaces the content tests, how much end-to-end coverage each of the five browsers needs, and whether to write the bar down for future changes, since the plans' test-first steps add tests with every change.

## Known issues

Still open. None blocks the next change. The ones that get in someone's way are also listed, in plain words, under known limitations in [ACCESSIBILITY.md](../ACCESSIBILITY.md#known-limitations); keep the two in step.

### Layout and labels

- **The card's "Narrow it down" links wrap to two lines on landscape phones.** Found by Lucas 2026-11-18 in the [screenshots](superpowers/specs/2026-11-18-feels-on-wheels-screenshots-design.md) (iPhone 15 and iPhone 15 Pro Max, landscape, Chest opened): in the narrow side column, two links per row (`.fw-rows`, `grid-template-columns: 1fr 1fr` in `src/styles/app.css`) leave each too little room, so "Racing heart" and "Short breath" break onto two lines. Lucas: they shouldn't wrap; one link per line, scrolling to see more. Chromatic draws this text in a wider font than iPhones use, so a real phone may wrap fewer of them, but the column is the same width. To decide when designing: when the card switches to one column (always, or only when two would wrap), and how scrolling the list fits with the card's height cap. No fix chosen yet.
- **The card's title wraps to two lines on landscape phones.** Found by Lucas 2026-12-04 on an iPhone 15 held sideways (852 × 393), on the emoji wheel's Disconnected and Accomplished and the body wheel's Knot in stomach. The side column's card is 293 px wide, and the title (`.fw-card-title` in `src/styles/app.css`) gets 206 px of it after the 2.75rem kept clear for the share and fold buttons, at 21.6 px bold, so a long title breaks onto a second line. Lucas: titles shouldn't wrap. No fix chosen yet.
- **The body wheel's place names are small at rest.** Found 2026-12-02 while sweeping label sizes for [one-line labels](superpowers/specs/2026-12-02-feels-on-wheels-one-line-labels-design.md). The inner ring's names share one size, set by the longest (Throat/mouth, then The urge to…), and since labels never wrap they're about 8 px on a 375 px wide phone and 6.5 to 7.5 px on tablets held sideways (1024 × 640 and 1133 × 744), down from 9 and 8 px when they wrapped. The names are as short as they get without dropping a place. Opening a place zooms in (13 px). No fix chosen yet.
- **At rest, the outer cells are smaller than WCAG AA's 24 px tap target.** Found 2026-11-18 while sorting these known issues ([spec](superpowers/specs/2026-11-18-feels-on-wheels-known-issues-design.md)). At rest, tapping an outer cell selects that word, so each cell is a tap target, and at common sizes it's under WCAG 2.2 AA's 24 px (success criterion 2.5.8): on the half-wheel at 390 × 844 the outer cells are about 23 px tall on the feelings wheel and 15 px on the body wheel; on the whole wheel at 1440 × 900, about 27 px and 18 px. The cells touch, so the spacing exception doesn't apply. The "equivalent control" exception might: open a middle-ring word first (two taps), and every outer cell is then at least 24 px tall. Opening a core word isn't enough (its outer cells stay about 20 px). But reaching an outer word that way takes three taps instead of one. The cells are this small so the whole wheel fits, so a fix needs its own design. No fix chosen yet.

- **The opened word redraws a moment after the wheel stops.** Found 2026-11-28 while looking into labels that change after stopping ([sharpening report](https://github.com/lpolito/feels-on-wheels/blob/ff-canvas-perf/docs/wheel-rendering/explorations/sharpening.md), on branch `ff-canvas-perf`). The opened word is drawn live with `fillText`, and two things change it in the frame where the camera settles:
  - In WebKit (every iPhone browser), `settle()` in `src/camera.ts` wraps the rotation into one turn, so a word drawn at exactly 0 while moving is drawn at 2π. WebKit draws text at any rotation other than exactly 0 differently, so its letters shift by up to about a device pixel.
  - In every browser, `openedLabel()` reuses its fit while the box stays within 1 px (`FIT_TOLERANCE`), and the camera's last step can push it past that, so the word is refitted a little smaller ("Angry" went from 25.875 px to 25.3 px going out to its core).

  Likely fixes: draw labels at exactly 0 when their angle is a whole number of turns, and refit the opened word fresh at rest. No fix chosen yet.

- **Older devices show empty boxes on the emoji wheel.** Known since the [emoji wheel](superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-design.md) (Lucas, 2026-12-03, chose the newer emoji over every device showing every one). It uses emoji up to Emoji 14.0 (2021). Windows 10 stopped at 12.0, so Chrome and Edge there show boxes for 😮‍💨, 😵‍💫, ❤️‍🩹, 🫂, 🥹, 🫥, 🫶, 🫤, and 🪫; so do iPhones before iOS 15.4 and Android phones without a system update since about 2022. Each card still names its feeling in words. The fix if it comes up: an older stand-in for each newer emoji, used when the device can't draw it.

### Navigation

- **Going back on phones.** Swiping back doesn't work at all on the wheel: it takes every touch, so the browser's Back button is the only way back. An app installed to the iPhone home screen has no Back at all. Lucas (2026-11-14): better history rules for phones wait on an in-app back button. History follows the [history rule](superpowers/specs/2026-11-14-feels-on-wheels-history-rule-design.md): picking a word or a place adds an entry, moving by direction replaces it. Related: the [Back to pill](superpowers/specs/2026-11-15-feels-on-wheels-wheel-and-card-design.md#2-back-to-the-word-you-jumped-from) is a way back without the browser's Back, for the jump between wheels only. [Spin by grabbing the wheel](#spin-by-grabbing-the-wheel) would let a swipe off the wheel reach the browser.
- **With VoiceOver on iPhone, the wheel's words can't be reached.** Lucas tried it on 2026-11-15, after the [question-first change](superpowers/specs/2026-11-15-feels-on-wheels-question-first-design.md): swiping through the page kept repeating the headings or whatever had focus, and never got to a word on the wheel, so he couldn't select one. He's new to VoiceOver, so it isn't yet known how much is the app and how much is how it was used; it needs someone who uses VoiceOver daily, or a careful walk-through. Likely causes, worth checking together:
  - the tree is visually hidden (`.visually-hidden`: 1 px, clipped), and VoiceOver on iPhone moves by what it finds on screen, so it may skip a 1 px element or struggle to land in it;
  - VoiceOver on iPhone and TalkBack barely support `role="tree"`;
  - they act on an item by double-tapping it, which sends a click, and the tree's words listen only for keys (`src/a11y/tree.ts` has no click handling), so even a reached word likely can't be selected.

  TalkBack hasn't been tried. No fix chosen yet.

### Performance

- **Desktop Firefox spins the wheel at about 20 fps.** Found by Lucas 2026-11-24 on his 2019 MacBook Pro. Firefox moves the wheel's canvas off the GPU for good during the first spin; every other browser runs at the screen's full rate. Lucas filed a [Firefox bug](https://bugzilla.mozilla.org/show_bug.cgi?id=2097484), waiting for Mozilla's triage. A fix and everything learned are on branch [`ff-canvas-perf`](https://github.com/lpolito/feels-on-wheels/tree/ff-canvas-perf) ([findings](https://github.com/lpolito/feels-on-wheels/blob/ff-canvas-perf/docs/wheel-rendering/findings.md), [handoff](https://github.com/lpolito/feels-on-wheels/blob/ff-canvas-perf/docs/wheel-rendering/handoff.md)). Its fix keeps labels as `ImageBitmap`s, which made iPhone browsers stutter, and caching labels by view would avoid that, but it adds a lot to the browsers that work for one browser's bug. Parked 2026-11-28 until Mozilla triages it; come back if they decline it or people complain about Firefox.

### Link previews

- **A not-found address shows no link preview.** Found by Lucas 2026-11-15, after the [share change](superpowers/specs/2026-11-15-feels-on-wheels-share-and-preview-design.md): pasting `/aboutss` or `/angry/mads` into a chat shows no card. The page does have its preview tags: checked on the live site that day, it has `og:title` "Not found · Feels on Wheels", the home description and `og:image` `core-happy.png`. But the Worker answers with a 404 status (`src/worker/handler.ts`, URL redesign §7), and most link-preview fetchers (iMessage, Slack, Discord, Facebook) drop previews for error responses. To decide when designing: whether a mistyped link should preview at all; if so, whether not found keeps its 404 for search engines (it already says `noindex`) and how previews can still be shown, or whether the Worker returns 200 for not found. No fix chosen yet.

### Code and tests

- **The perf leak check is flaky.** `tests/perf/switch.spec.ts` sometimes counts 3 live wheels instead of 2 after 20 switches: about 1 run in 10, on main before v2.1 too, so it's garbage-collection timing rather than a leak. Worth a sturdier check (more GC turns, or a retry) before trusting a failure.
- **The end-to-end suite skips offline in WebKit.** Playwright can't emulate offline with a service worker there, so the offline tests run only in Chromium and Firefox. Checked by hand on 2026-11-13 by stopping the server instead: the wheel and About loaded from the cache. A test that stops or blocks the server would cover it.
- **Opened-word position lives in two places.** `main.ts` keeps its own copy of the phone's opened-word position and syncs it into the controller in three places; the controller could own it. (v1.3 review)
- **The card's heading size watcher isn't disconnected when the card hides.** Harmless. (v1.3 review)

### Low priority or not fixing

Looked at on 2026-11-18 ([spec](superpowers/specs/2026-11-18-feels-on-wheels-known-issues-design.md)) and set aside, each with what was found and why. They're still true, so they stay listed.

- **After turning the phone several times, taps land on the wrong word.** Low priority. Found 2026-11-12. Not reproduced: after seven turns in the iOS Simulator, taps hit the right word upright and sideways, and `src/input/gestures.ts` reads the canvas's position on every touch-down, so a stale position isn't the cause. Most likely it was leftover page zoom from the card's text inflating and from double-tap zoom on the labels, both fixed on 2026-11-18. Watch for it.
- **Wide fallback fonts don't fit the tightest layouts.** Not fixing. Found 2026-11-09 on GitHub's Ubuntu runners, whose `system-ui` font is DejaVu Sans, much wider than Apple's, Android's, and Windows's. With Verdana standing in for it, the wheel switch and the toolbar overlap by 3 px at 280 px wide; from 300 px up there's room. Linux only, at one width; the tests run on macOS runners. With the emoji wheel's 😀 as its third option, the switch tightens under 390 px and again under 300 px, and fits beside the toolbar from 280 px up on macOS (Chromium, Firefox and WebKit); Linux's wider font at 280 px is untested since.
- **Portrait phones, inner tier opened: the outer ring runs off the right edge.** Not fixing. Reproduced at 390 × 844 with Happy opened: Inspired, Sensitive, and Thankful are cut off. The outer ring is only context there, and the card lists its words under "Narrow it down."

## Before launching

<a id="before-going-public"></a>

The app is called **Feels on Wheels** (decided 2026-11-09). Going public happens in two steps: first shareable, then launched. Step 1 [shipped](#shipped) on 2026-11-09. Step 2 is what's left before announcing it and letting search engines index it. The host and the domain (2026-11-13) and the URL structure (2026-11-14) are done; the rest isn't started.

- **Lucas reviews the "You might notice" phrases** in [content-review.md](content-review.md), rebuilt from the data. He reviewed every definition twice for the [opinionated feelings wheel](superpowers/specs/2026-11-26-feels-on-wheels-opinionated-wheel-design.md) (2026-11-25); the phrases for its new words were drafted and cold-reviewed, but not by him.
- **Draft text for Lucas to edit:** the body wheel's preview description ("Start from what you notice in your body to find the word for what you feel.") is a draft, and it's shorter than the 100 to 160 characters the home description uses.
- **Let search engines in:** set `indexable: true` in `site.config.ts` (removes `noindex`), deploy, and re-check the link previews.
  - Decide first whether the preview links should say `noindex` once the domain is indexable, since they serve the same pages. (The `workers.dev` address is off since 2026-12-02.)
- **Optional, after letting search engines in:** add the site to Google Search Console and Bing Webmaster Tools and submit the sitemap.
- **Add the icon to lucaspolito.dev**, linking the domain, not github.io. Follow `docs/website-icon/README.md`. Chosen 2026-11-09: the app icon's silhouette, gray like the site's other icons; on hover it takes the wheel's six colors and spins once, settling.
- **Known issues and ideas:** decide which to finish before announcing it. Help adding it to the home screen and a dark home-screen icon were dropped (2026-11-15).

## Content rules

The rules for what the wheels say, for both wheels and in detail for the body wheel, live beside the data in [src/data/README.md](../src/data/README.md).
