# Accessibility

Feels on Wheels exists to help people find the word for what they feel. That should work for everyone: whether you use touch, a mouse or a keyboard, a screen reader, larger text, high contrast or less motion, on a phone or a computer. If something gets in your way, that's a problem with the app, not with you, and it's worth reporting.

This file says what the app aims for, what has been checked and how, what's known not to work yet, and how to report a barrier.

## Priorities

The goal is [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA. That's a goal, not a claim: the app hasn't had a formal accessibility evaluation.

What the app is built to do:

- **Every action works by touch, mouse, trackpad and keyboard.** On the wheel, the arrow keys move between words and in and out of the rings, Enter or Space opens a word, and Escape steps back.
- **Screen readers get the wheel as a tree.** The drawn wheel is hidden from screen readers. In its place is a tree of the same words that you move through with the arrow keys, and each choice is announced.
- **Your settings are followed:** light or dark mode (the system's, or the one you choose in the app), reduced motion, more contrast, and forced colors such as Windows high contrast.
- **Easy to read and tap:** text is checked for contrast in both themes, and on a phone the wheel zooms into the ring you're in so each word's cell is at least 24 px tall.
- **Plain language:** definitions and sensations are short, everyday words.

## Contributor expectations

Every change that affects what people see or do should keep the app as usable as it was. Before opening a pull request:

- Run `npm test` and `npm run test:e2e`. The end-to-end tests run [axe](https://github.com/dequelabs/axe-core) on every wheel and the About page, in light and dark mode, and check that the wheel and card work from the keyboard. They run in Chromium, Firefox and WebKit, at desktop and phone sizes, on every pull request, and must pass before it can merge.
- Try your change with the keyboard alone: everything reachable with Tab and the arrow keys, focus always visible, nothing focused hidden under something else.
- Give every new control a name a screen reader can say, and put all new text in the locale file (`src/data/locales/en.json`), never in the code.
- Check new colors for contrast in both themes, and keep new animation off when reduced motion is on.
- In the pull request, say how you checked it: the keyboard, a screen reader if you have one, a phone.

## Reporting accessibility issues

[Open an Accessibility issue](https://github.com/lpolito/feels-on-wheels/issues/new?template=accessibility.yml). It asks:

- what you were trying to do, and what got in the way;
- the address in your browser when it happened (it includes the word you had open);
- your device, system and browser;
- any assistive technology or settings you use, such as a screen reader, zoom, larger text or high contrast.

A screenshot or recording helps but isn't needed. You never need to say anything about a disability.


### Severity

There are no severity levels. A barrier that stops someone from finding or reading a word comes before anything else.

### How we respond

Lucas will reply as soon as he can, and accessibility barriers come before other work. If there's a way around the problem in the meantime, the reply says so. Once there's a fix, you're welcome to check it on the live site, which updates when the fix merges.

## Ownership and maintenance

Lucas maintains Feels on Wheels on his own and owns its accessibility. This file is reviewed when each change ships, along with the [roadmap](docs/ROADMAP.md), so its known limitations stay current.

## Supported environments

- **Browsers:** current versions of Safari, Chrome, Edge and Firefox, on phones, tablets and computers, in the browser or installed as an app.
- **Input:** touch, mouse, trackpad and keyboard.
- **Checked automatically, on every pull request:** axe and the keyboard tests, in Chromium, Firefox and WebKit, at desktop size and at the sizes of a Pixel 7 and an iPhone 15. These run in a test browser that only imitates a phone's screen size, not on real phones.
- **Tried briefly by hand:** VoiceOver on an iPhone, swiping from the start message to the words on the wheel. Nobody who uses it every day has walked through the whole app yet.
- **Not yet tested by hand:** other screen readers (VoiceOver on a Mac, TalkBack, NVDA, JAWS, Narrator), voice control, switch access, screen magnifiers, and browser zoom. The app is built for them, but nobody has walked through it with them yet. If you use one, or VoiceOver on an iPhone, a report of how it went, good or bad, is very welcome.

## Known limitations

These are known and tracked in the [roadmap's known issues](docs/ROADMAP.md#known-issues).

- **A swipe that starts on the wheel spins it instead of going back.** On a phone, swipe from the very edge of the screen to go back, or use the browser's Back button. On a computer, a trackpad's swipe back works only with the pointer off the wheel, such as over the card. In the app installed to an iPhone's home screen there's no Back at all: use Start over, or "Back to the wheel" on the About page. After jumping from the body wheel to the feelings wheel, "Back to the body wheel" above the card goes back without the browser's Back.
- **Opening a word with a double-tap hasn't been confirmed on a real phone**, with VoiceOver on iPhone or TalkBack on Android. You can swipe to the words on the wheel with VoiceOver, and a double-tap should open a word's card; TalkBack hasn't been tried at all. If it doesn't work for you, a word's own address (such as `/angry`) opens its card directly.
- **On the wheel, pinching zooms the wheel itself, not the page.** To make text larger, use the browser's or the system's text size or zoom settings.
- **Words on the wheel can be small to tap before you've opened anything**, on both wheels: on a phone and on most computers, the outer words are under 24 px tall. On the body sensations wheel they're a thin rim with no words on it, about 13.5 px tall and 28 px long on a 375 px wide phone. On either wheel, open a word in the middle ring by tapping it twice: the wheel zooms in, and that word's own narrower words are then large enough to tap. A sensation's feelings are then about 40 px tall on that phone, with their words on them.
- **On the body sensations wheel, the names can be small to read before you've opened anything**: the places' are about 10.5 px on a 375 px wide phone, and the sensations' about 9.5 px; on some tablets held sideways, 9 px and 8 px. Each ring's names share one size, and each fits on one line so the wheel doesn't jump as it zooms. Open a place and the wheel zooms in, so its name and the others grow; or pinch to zoom the wheel.
- **On small screens, a long word on the card can end in "…"**, in its title or in its list of narrower words. The wheel shows it in full beside the card, and screen readers read it in full.
- **On a small phone held sideways, the card covers some of the wheel's words.** With a word open, the narrower words next to it can be partly or wholly under the card. The card lists them: scroll it down to "Narrow it down" or "Could be feeling", or hold the phone upright.
- **With the browser's text size doubled, small sideways screens don't work well.** The Start over button covers part of the wheel switch, the card's title is cut to a few letters, and the words on the wheel get smaller rather than larger. Holding the phone upright gives the card the full width, and pinching zooms the wheel.
- **On some phones, after turning the phone sideways and back several times**, taps were once reported to land on the wrong word. It couldn't be reproduced in testing. Reloading the page may set it right.
- **Linux computers with a wide default font** may show the wheel switch overlapping the toolbar on very narrow windows.
- **The emoji wheel uses your device's own emoji,** so it looks different on each kind of device, and an emoji can mean different things to different people. On older devices (Windows 10 in Chrome or Edge, iPhones before iOS 15.4, and Android phones without a system update since about 2022), a few of its emoji show as empty boxes. Each card names its feeling in words, and screen readers read the words, never the emoji's names.

## Feedback and improvements

To suggest a change to this file or to how the app handles accessibility, [open an Idea issue](https://github.com/lpolito/feels-on-wheels/issues/new?template=idea.yml) or a pull request. If something is in your way right now, use the [Accessibility issue](#reporting-accessibility-issues) instead.
