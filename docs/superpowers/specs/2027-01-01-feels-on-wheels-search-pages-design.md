# Pages that search engines can read

Date: 2027-01-01. Status: **draft, waiting for Lucas's approval.** One pull request. Indexing stays off: `indexable` stays `false`, and turning it on is a later pull request.

It replaces two parts of the [URL redesign](2026-11-13-feels-on-wheels-urls-routing-design.md): "Each path is its own canonical URL" (§1, §5); and the home page's title and the template for a sensation's description (§6).

## Why

Lucas wants Feels on Wheels to be findable. Today a search engine that opens a word's page gets a title, a one-line description, and an empty page: the words and links appear only once the app runs. Google runs the app; Bing and others do so less reliably. Half the sitemap (229 of 451 addresses) also repeats another page's title and description.

**Success:** every main page can be read, and reached by links from the home page, without running the app. Each word has one address for search engines to show. Nobody using the app sees or hears anything new, apart from the home page's title.

**Not goals:** turning indexing on, the wheels' words, link preview images, new wording on the pages, or more structured data.

## Decisions

| Topic | Decision | Whose |
|---|---|---|
| When | Word pages get their text and links before indexing is on | Lucas |
| Page titles | Change as little as possible ("Why are we changing them so much?", 2027-01-01) | Lucas |
| Static pages instead of the Worker | Not now; on the [roadmap](../../ROADMAP.md#static-pages-instead-of-the-worker) | Lucas, 2027-01-01 |
| The body wheel's description | "Start from what you notice in your body, like a racing heart or a lump in your throat, to find the word for what you feel." | Lucas |
| "Accessible" and "built for screen readers" | Stay as they are | Lucas |
| One main address per feeling | Its place on the feelings wheel, the first one if it has two | Proposed |
| The pages' HTML | What the card shows, out of sight until the app takes over | Proposed |
| About's text | Only on About's page, not hidden in every page's HTML | Proposed, an addition to what Lucas asked for |
| Preview links | Kept out of search on `dev.feelsonwheels.app` too | Lucas asked for it; how is proposed |
| The home page's title, and sensation descriptions | As in §3 | Proposed |

## Approaches

**What makes the pages:**

- **The Worker (chosen),** the small program that already fills in each page's title. It fills in the text too. The build does the same for the home page, which Cloudflare serves without the Worker.
- **Static pages,** one file per address, written by the build. Search engines would get the same pages, so it's a question of how the site runs, not of search. Lucas put it on the roadmap.

**Where the text goes in the page:**

- **In the card's place (chosen).** The app replaces it when it starts. It's made from the same data as the card, so the two can't disagree.
- **In a `<noscript>` block,** which browsers show only with JavaScript off. The simplest, but anything that runs JavaScript skips it, so it reaches the fewest search engines.

## The design

### 1. One main address per feeling

A page can name the address that search engines should show when several pages say the same thing. That's its canonical address.

- **Every feeling's main address is its place on the feelings wheel.** `/emoji/angry` and `/body/chest/racing-heart/angry` both name `/angry`.
- **Two feelings sit in two places,** and the first is the main one, as on the card's "See it on the feelings wheel" link: Betrayed is `/angry/resentful/betrayed`, and Empty is `/sad/grief/empty`.
- **The two Disgusteds stay separate.** They're different feelings with different definitions.
- **Everything else is its own main address:** `/`, `/about`, `/body`, `/emoji`, and the body wheel's areas and sensations.
- **The sitemap lists only main addresses:** 222, down from 451.
- **Every address keeps working.** None redirects.
- **Link previews don't change.** `og:url`, the address that Facebook and others file a shared link under, stays the page's own, so a shared emoji link keeps its own picture.

### 2. The HTML

- **A word's page** has what its card shows: the words above it, its name as the heading, the definition, "You might notice", and links to related words. Areas and sensations have theirs. This covers all three wheels.
- **A wheel's own page** (`/`, `/body`, `/emoji`) has its question, its description, and links to its center words, the other wheels, and About. From the home page, every main address is a few links away.
- **No new wording.** It all comes from text the app already has.
- **No flash.** While JavaScript is on, CSS hides this text until the app starts, and the app then replaces it with the real card. People see what they see today.
- **Nothing is read twice.** Hidden this way, the text is hidden from screen readers too, and by the time the app shows its card, the first copy is gone. The only thing a screen reader hears that's new is the home page's longer title.
- **With JavaScript off,** the text shows, where today there's only a line saying the wheel needs JavaScript.
- **Not found** doesn't get any of it.
- **About's text moves out of the other pages' way.** Today every page's HTML holds all of About, hidden: 453 words, where a word's card has 22 on average. To a search engine that doesn't run the app, the pages would still look nearly the same. So every page but `/about` keeps About packed in a `<template>`, which isn't part of the page until the app opens it. Opening About still never reloads the page. On a repeat visit straight to `/about`, its text waits for the app to start, which is a moment later than today.
- **Offline and repeat visits** use the saved home page, as today, and the app replaces its text the same way.

### 3. Titles and descriptions

- **Words, sensations, areas, the other wheels, About, and not found keep their titles.** "Angry · Feels on Wheels" is already what Google asks for: distinct, short, and with the site's name at one end.
- **The home page's title adds "a feelings wheel",** the words people search for, which the app's name doesn't contain. It goes from "Feels on Wheels: find the word for what you feel" to "Feels on Wheels: a feelings wheel to find the word for what you feel". Search results may cut off the last few words.
- **The tagline stays** "Find the word for what you feel" on the preview images and in their alt text. The image script reads it from the home title today, so it gets its own entry, `page.tagline`. The images don't need redrawing.
- **A sensation's description names its feelings:** "A racing heart can come with feelings like angry, attracted, scared, or excited." It uses the card's phrase for the sensation. Today it's "Racing heart: the feelings it can come with, on the body sensations wheel."
- **The body wheel's description** is Lucas's sentence above. The rest don't change.

### 4. Preview links stay out of search

Each pull request gets two preview addresses. Cloudflare tells search engines to skip the one on `workers.dev`, but not the one on `dev.feelsonwheels.app`, which it leaves to the site. Checked on 2027-01-02: that address has no such note today, so it could show up in search once indexing is on.

- **The build writes one rule,** in the `_headers` file that Cloudflare reads: everything on a preview address under `dev.feelsonwheels.app` is sent with `X-Robots-Tag: noindex`. The Worker needs no change: it already sends the home page's headers with every page it makes.
- **The live site never matches it.** The rule names the preview address in full. This matters most, since the same note on `feelsonwheels.app` would hide the whole site, so a test guards it.
- **The preview address goes in `site.config.ts`,** beside the live one.

Tried on a throwaway copy with today's Worker and Cloudflare's local server: on a preview address, the home page, a word's page, a 404, and `robots.txt` had the note. On `feelsonwheels.app`, none did. Redirects go without it, which is fine, since the page they lead to has it.

## What this can't promise

These pages are short. When the app runs, each one also holds its wheel's whole word list, for screen readers. A search engine may still decide that some pages are too alike, and leave them out. Google Search Console will show that once indexing is on, and it's the time to decide whether the pages need more to say.

## For the builder

- `cardModel` moves out of `src/ui/card.ts` into a file with no page elements, so the Worker and the build can use it. All three then show the same sections.
- The Worker replaces marked parts of `index.html`, as it does for the head. The build fills in `/`.
- The rule is `https://:preview.dev.feelsonwheels.app/*`. `:preview` stands for one part of an address, which is all that Cloudflare's preview names use.
- `_headers` must stay out of the offline save list (`build/sw-plugin.ts`). Cloudflare never serves it, and one missing file stops the whole save.
- The hiding rule is `@media (scripting: enabled)` with `:not(:defined)`. Browsers from before 2024 may not know it, and could show the text for a moment.
- The main address comes from `homes()`, or a test proves that it agrees with it.
- Size limits stay: the app's code is at 26.2 of 30 KB, and the first load at 46.6 of 60 KB.

## How it's checked

- **Unit tests:** each address's canonical and `og:url`; the sitemap's 222 addresses; every title and description; that each page's HTML has the same words and links as its card; and that links alone reach every main address from `/`.
- **Browser tests:** with JavaScript off, a word's page shows its definition and links; with it on, the page has one card, one main heading, and one copy of the definition, and the HTML's text is never visible before the app starts. About still opens from the app and at its own address, with JavaScript on and off.
- **Preview rule:** a unit test that every rule in `_headers` names a preview address, and that none matches the live one; and that the Worker's pages keep the home page's headers.
- **On the first real preview:** both preview addresses say `noindex`, on a page and on a 404. After merging, the live site doesn't.
- **By hand:** the keyboard, and the page as it loads on a slow connection. A screen reader and a real phone are Lucas's to try.

## Sources

- Cloudflare: [the `_headers` file](https://developers.cloudflare.com/workers/static-assets/headers/) and [previews on your own domain](https://developers.cloudflare.com/workers/previews/custom-domains/).
- Google: [links are found in the HTML before the app runs, and again after](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics), and the canonical belongs in the HTML.
- Google: [list canonical addresses in the sitemap](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls). A canonical is a strong hint, not an order.
- Google: [a distinct, concise title for each page, with the site's name at one end](https://developers.google.com/search/docs/appearance/title-link), and [descriptions made from a page's own data are fine](https://developers.google.com/search/docs/appearance/snippet).
- Open Graph: [what `og:url` is](https://ogp.me/).
