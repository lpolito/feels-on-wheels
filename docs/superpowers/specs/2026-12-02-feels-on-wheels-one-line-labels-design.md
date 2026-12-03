# One-line labels

2026-12-02. A small change. Lucas chose never wrapping and dropping the spaces everywhere; the rest is Claude's call, marked where it isn't obvious.

## Why

On an iPhone 15 (393 × 659), opening "Throat / mouth" draws it on two lines at about twice the size of its neighbors; zoom in a little and it goes back to one line. A label stays on one line until one line would drop below a set size (8 px for the whole wheel, 12 px in a ring view, 10 px outside the view ring), and then splits into two lines, which in a tall cell can be nearly twice as big. That cliff is also the roadmap's known issue "Labels jump while a word opens": the set size switches from 8 to 12 px the moment a word opens, while the cells grow with the camera over about a second.

A sweep of 486 screens (19 device sizes; both wheels at rest and every core word opened, on every size; every middle word opened on the two smallest phones) found that wrapping is rare: the feelings wheel never wraps, no middle word ever wraps, and every wrap but three is "Throat / mouth" in the body wheel's inner ring. The other three are "Whole body" and "The urge to…" at rest on the 1024 × 640 tablet.

## The change

1. **Labels never wrap.** Every label is one line, shrinking as far as its cell needs. The wrap sizes (8, 10, and 12 px) go away, and with them the jump while a word opens. The opened word, the preview's bold word, and the flat word follow the same rule.
2. **"Throat/mouth" and "Head/face", everywhere.** The two areas lose the spaces around the slash in `areas` (`src/data/locales/en.json`), so the wheel, cards, breadcrumbs, titles, link previews, and the screen reader's tree all read the same. The rule in `src/data/README.md` becomes "A/B". This makes "Throat/mouth" about 7% narrower; "The urge to…" is next-tightest in that ring.
3. **Accessibility, in the same change.**
   - `ACCESSIBILITY.md` gains a known limitation: on the body sensations wheel, before you've opened anything, the ring of places can be very small on small screens (about 8 px on a 375 px phone, 6 to 7 px on some tablets held sideways); open a place, or pinch to zoom the wheel. It sits beside the one about small tap targets. Nothing the document claims changes.
   - The roadmap deletes "Labels jump while a word opens" and lists the small body-wheel labels at rest as a known issue.
   - The PR says how it was checked: tests, the keyboard in a browser, and before and after sizes from the device sweep; and which hand checks weren't done.

## Expected sizes (from the sweep, before the slash change)

| Where | Today | One line |
|---|---|---|
| Body wheel's inner ring, another area opened, phones | 14 px | about 11.5 px (about 12.4 with "Throat/mouth") |
| Body wheel at rest, iPhone SE | 9 px | about 7.5 px (about 8) |
| Body wheel at rest, 1024 × 640 | 8 px | about 6 px (about 6.5) |
| "Throat / mouth" opened, phones | 27.6 px, two lines | about 13 px (about 14) |

Everything else draws the same as today.

## Approaches considered

- **Never wrap (chosen).** Removes the cliff and the jump at once, and is less code. Costs the sizes above, all on the body wheel's inner ring.
- **Never wrap, plus a shorter wheel-only name for "Throat / mouth".** Rejected: "Throat" or "Mouth" alone drops places whose sensations live there (Dry mouth, Clenched teeth).
- **Keep wrapping, fix only the jump** (the wrap size follows the zoom instead of the mode). Leaves the one-line/two-line cliff, so the iPhone 15 case stays.
- **Start phones more zoomed in.** Moves the cliff to other words and sizes, and gives up wheel on every screen for one label.

## Left to the builder

- Remove `wrapAt` and two-line fitting from `fitLabel` (`src/render/labels.ts`) and its callers and caches in `src/render/wheel.ts`, along with the tests that cover wrapping. Whether `fitLabel` keeps returning `lines` is the builder's call.
- Update tests that name the two areas (`tests/unit/data.test.ts`, `tests/unit/wheel-render.test.ts`), the README's mention of the areas, and the comment in `wheel.ts` that names "Head / face". `docs/content-review.md` and approved specs stay as written.