# A tagline with the emoji wheel, page titles without "wheel", the wheel switch as links, and the start message beside the wheel

2026-12-10. A small change. Lucas chose the tagline, links that open each wheel at rest, the wheel and the start message centered together, and one even 1.5rem space around them; the rest is Claude's call, marked where it isn't obvious.

## Why

- **The tagline is out of date.** The repo's description, "Find the word for what you feel: a fast, accessible feelings wheel and body sensations wheel that works offline.", names two wheels, and there are three. So do the home description, the README's first line, and About's summary. The [emoji wheel's changes](2026-12-03-feels-on-wheels-emoji-wheel-changes.md) left them naming two, since the emoji wheel wasn't anyone's first stop; Lucas now wants it named.
- **Page titles without "wheel"** (roadmap, Lucas, 2026-12-03): the body wheel's page title should say "Body sensations", as the emoji wheel's already says "Emojis".
- **The wheel switch as real links** (roadmap, Lucas, 2026-12-03): he wants to Command-click a wheel in the switch to open it in a new tab, and can't, since its options are buttons.
- **The start message beside the wheel** (roadmap, Lucas, 2026-12-03): on a computer with the window maximized, "How are you feeling?" is too far from the wheel. The wheel is centered in the space left of the message's column (v2.2 [§3.1](2026-11-08-feelings-wheel-v2.2-design.md)), so the gap grows with the window: about 214 px at 1920 × 1080 and 354 px at 2560 × 1440.

[Spin by grabbing the wheel](../../ROADMAP.md#spin-by-grabbing-the-wheel) was discussed with these and set aside; it stays an idea.

## Approaches

- **The tagline.** Three drafts: the old line with emoji added ("fast, accessible feelings, body sensations, and emoji wheels that work offline"), the three ways in named plainly, and the feelings wheel first with the other two as ways into it. Lucas chose the second: it reads most naturally. All three keep "find the word for what you feel", so the home title and the link previews don't change.
- **Where the switch's links go.** Always the wheel at rest (chosen), as switching does today, or the same word on the other wheel when it's there. The second works only part of the time (the emoji wheel has 70 of the feelings wheel's 162 words, and the body wheel shares none in the same place), so the switch would act differently depending on the word, and switching would no longer start you over. A plain click and a Command-click must go to the same place, or Copy Link would hand out an address that doesn't match a click.
- **How the switch's options become links.** Real `<a href>` elements, with the app handling only plain clicks (chosen), as the card's links and the Back to pill already do. Buttons with click handlers can't give Command-click, middle-click, or Copy Link.
- **The start message on wide screens.** Lucas saw both on the real app at 1920 × 1080 and 2560 × 1440:
  - **A (chosen): the wheel and the message centered together,** as one group with a small gap between them, the extra space split to the far left and far right. It reads as one unit and works the same at any width.
  - **B: the wheel centered in the window, with the message beside it.** The pair leans right, and at 1920 × 1080 the message doesn't fit beside a centered wheel, so the wheel has to slide left of center there anyway.
  - **The spaces around them.** Keeping today's spaces leaves three different ones on narrower windows (8 px left of the wheel, about 33 px between it and the message, 24 px right of the message). One even space was mocked up at 1rem (the switch and toolbar's margin: the wheel grows a little, but 16 px between the wheel and the message is cramped), 1.5rem (chosen: the message stays put, the wheel is 7 px smaller on a 1024 × 768 window), and 2rem (roomier, the wheel 31 px smaller).

## The change

1. **The tagline.** In `src/data/locales/en.json` and `README.md`:
   - `titles.homeDescription`: "A free feelings wheel to find the word for what you feel, starting from a feeling, your body, or an emoji. Fast, accessible, and works offline." (143 characters, inside the 100 to 160 the home description keeps to.)
   - `page.about.summary`: "A free feelings wheel, to help you find the word for what you feel, starting from a feeling, your body, or an emoji."
   - The README's first line: "A free feelings wheel, to help you find the word for what you feel. Start from a few core feelings and narrow down, from what you notice in your body, or from an emoji. Open a word to read what it means."
   - The GitHub repo's description, set with `gh repo edit` once Lucas says yes, since it's public: "Find the word for what you feel, starting from a feeling, your body, or an emoji. Fast, accessible, and works offline."
   - These three adaptations are Claude's wording of Lucas's line. The home title, `page.imageAlt`, and the link-preview images keep "find the word for what you feel", so `public/og/` isn't redrawn.
2. **Page titles.** `wheels.body` gains `"title": "Body sensations"`. Its `name` stays "Body sensations wheel", for the link preview's alt text and what screen readers hear when the wheel changes, as the emoji wheel's does. The tests that check the body wheel's title change with it.
3. **The wheel switch as links.** In `src/ui/wheel-switch.ts`:
   - Each option is an `<a href>` to its wheel's address at rest (`/`, `/body`, `/emoji`, from the route table, so a language prefix later comes with it).
   - A plain click (`isPlainClick` in `src/router.ts`) is prevented and switches in place, as the button does today; clicking the current wheel still does nothing. Any other click is left to the browser: a new tab, a new window, Copy Link, dragging the link.
   - The current wheel has `aria-current="page"` in place of `aria-pressed` (Claude's call: the usual way to mark where you are among links). The group keeps its role and name.
   - The sliding highlight, the sizes, and the bold-label room stay as they are; Tab moves between the links as between the buttons. There are no arrow keys on the switch today, and none are added.
   - Without JavaScript the links work as ordinary page loads, and crawlers can follow them.
4. **The start message beside the wheel.** On the sideways layout (computers, tablets and phones held sideways), the wheel at rest, the gap, and the column (the start message's box, with "How are you feeling?", and the card, which takes its place) are centered together in the window. "The message" below means that box, measured from its outer edge:
   - **One even space, 1.5rem** (Lucas, 2026-12-10, after mockups at 1rem, 1.5rem, and 2rem on a 1024 × 768 window). It's the gap from the wheel's drawn edge to the message, and the least there is from the window's left edge to the wheel and from the message to the window's right edge. Today those are three different spaces (8 px, about 33 px, and 24 px on that window), so the message isn't centered in the space right of the wheel. The switch and the toolbar keep their 1rem from the corners: they're controls, and the layout's space is its own value.
   - It's one rule at every width. The two outer margins are equal: half the space left over, never less than 1.5rem. As the window narrows, they shrink to 1.5rem, and from there the column and the wheel shrink with the window, with every space at 1.5rem. There's no switch between layouts, so nothing jumps.
   - Compared with today, the message stays where it is on the right, the gap shrinks from about 33 px to 24 px, and on windows where the wheel's width is what limits it, the wheel moves in from 8 px to 24 px and is about 7 px smaller (590 px against 597 px at 1024 × 768).
   - The camera aims within the group's wheel space, from the left margin to the gap, so an opened word centers there too, beside the card (Claude's call). The canvas still covers the whole window, so a zoomed wheel draws past the group, as it draws under the column today.
   - **Keep it simple** (Lucas, 2026-12-10: no pile of conditionals in the UI code). Expected shape: one spacing value in place of today's two (`CARD_GAP_REM` in `main.ts` and the message's `right` in the stylesheet), measured to the wheel's drawn edge, so the 8 px the wheel is drawn inside its space is accounted for once; the message's right inset becomes one `max(1.5rem, …)`; and the camera's existing left offset (`insetLeft`, today a sideways phone's notch) becomes where the wheel's space starts, the notch or the margin, whichever is larger, with the resting wheel centered in that space. No new branches. If building it needs more than that, stop and say so before adding to it.
   - Portrait layouts don't change.
5. **The roadmap.** The three ideas move to the Shipped table as in progress with this spec, and become shipped, with the plan's link, when it ships; Spin by grabbing the wheel stays an idea. Before launching gains "Check how search engines see every address".
6. **Accessibility.** `ACCESSIBILITY.md` gets no new limitation. The PR says how the switch was checked: the tests, the keyboard in a browser, and that no screen reader was tried.
7. **Checks.** `npm test` and the end-to-end tests (the switch's tests find links in place of buttons, and check that a plain click switches in place and a Command-click doesn't), the size budget, and the layout at 1440 × 900, 1920 × 1080, 2560 × 1440, a narrow window, and a phone held sideways.

## Left to the builder

How the stylesheet works out the group's width (the wheel's rest size depends on the window's height), within the shape above; the switch's CSS selectors for links; which tests change.
