# Static pages instead of the Worker, and About as its own page

Date: 2027-01-01. Status: approved by Lucas, 2027-01-01. One pull request, after the one that lets search engines in (PR 58), which doesn't have to wait for it.

It replaces three parts of the [URL redesign](2026-11-13-feels-on-wheels-urls-routing-design.md): the Worker (§5), About as a view inside the app (§3), and "no full reloads between routes", for About only. It also replaces how the [search pages](2027-01-01-feels-on-wheels-search-pages-design.md) get their HTML (§2), but not what the HTML says.

## Why

- **The Worker is code that has to run** each time someone first opens a word's link, or a bot tries a made-up address. Each one counts toward Cloudflare's free 100,000 requests a day. Past that, those links fail until midnight UTC. Since the search pages, each address has its own words and links, so the build may as well write them all down.
- **Every page holds all of About, hidden:** about 450 words, where a word's card has 22 on average. To a reader that doesn't run the app, two pages are typically 89% alike. Without About, it's 19%.

**Success:** every address answers as it does today, with no code of ours running on Cloudflare. About's words are only in `/about`. The app has less code than before.

**Not goals:** new wording, a new look for About, changes to the wheels, or languages.

## Decisions

| Topic | Decision | Whose |
|---|---|---|
| Static pages | Yes, in place of the Worker | Lucas, 2027-01-01 |
| How About opens | As an ordinary page load. After trying both: "I didn't see any difference. I say let's go for the more simple version" | Lucas, 2027-01-01 |
| No reloads anywhere else | Still true for the wheels and words | Lucas, 2026-11-13 |
| Asking for About early | Yes, as in the version Lucas tried: once the wheel is up, the page asks for `/about`, so the browser has it before you tap | Lucas's pick; how is Claude's |
| How long browsers keep files | `/about` for 5 minutes, and the app's scripts and styles for an hour | Claude |
| About's styles | Inside its page, so asking early brings everything About needs in one request. With a stylesheet of its own, the slow-connection times were 0.46 s in Chromium, 0.53 s in Firefox, and 0.88 s in Safari's engine, against 0.06, 0.12, and 0.47 s | Claude |
| Extra-slash addresses | One redirect rule for all of them | Claude |
| Order | After PR 58, as one pull request | Claude |

## Approaches

**What makes the pages:** the build (chosen), or the Worker as today. Search engines get the same HTML either way. A ready-made tool (`vite-prerender-plugin`) would only replace the loop that writes the files, and it fills one spot in a page where we fill several.

**How About opens:**

- **A plain page (chosen).** The least code, and the browser does the work.
- **Fetched by the app and shown without a reload.** A little faster, with more code: fetching, placing the text, and hiding and restoring the wheel.
- **Left in every page,** as today. Keeps the near-identical pages.

## The design

### 1. The build writes a file for each address

- **450 new files, plus a 404 page.** `/angry` is `angry.html`, and `/happy/cheerful/playful` is `happy/cheerful/playful.html`. Together they're about 4 MB before compression, and a visitor downloads only the page they open.
- **Same HTML as today,** apart from About's text: the title, the preview tags, the main address, and the card's words and links.
- **The app takes over as it does now.** After the first page, moving between words and wheels never loads another file.

### 2. What each address answers

| Address | Today | After |
|---|---|---|
| A real one, like `/angry` | 200 | 200 |
| Made up, like `/nope` | 404, with the app's "Feeling not found!" | The same |
| With an extra slash, like `/angry/` | Permanent redirect to `/angry` | The same |
| Made up with an extra slash, like `/nope/` | 404 | Permanent redirect to `/nope`, then 404 |
| `/about.html` | Permanent redirect to `/about` | The same |
| `/404` | 404 | 200, showing "Feeling not found!", and kept out of search |

### 3. About is its own page

- **It has its own HTML file, with its styles inside it,** and none of the app's JavaScript. It looks the same.
- **The About link is an ordinary link.** The app leaves it to the browser.
- **The wheel's pages ask for `/about` early,** once the wheel is up, and the browser keeps it for a few minutes. That covers the first couple of seconds of a first visit, before the service worker has saved it. Cloudflare keeping the file close by makes its own part fast, but only asking early hides the trip to a phone on a weak signal.
- **"Back to the wheel" is the browser's Back** if you came from the wheel. Otherwise it goes to `/`. The heading still links to `/`.
- **The theme you chose applies before the page shows,** and the browser's own bar matches it. The app sets that bar's color today, so About needs to do it itself.
- **The code for About as a view goes away:** hiding the wheel, restoring it, and moving focus between them.

### 4. Offline

- **The service worker saves two pages:** the home page, which opens any word, and About.
- **The other files stay out of its list.** Saving them would download all 450 on a first visit.

## What people may notice

- **Opening About within about 2 seconds of a first visit, on a slow connection,** can still take about a second. Asking early shortened that in Chromium and Firefox, but Safari's engine downloaded About again. Once the service worker has it, it takes about a tenth of a second in all three.
- **Going back to the wheel:** browsers often bring a page back just as it was. When one doesn't, the same wheel starts again, with its opening animation. The test browsers never kept it, so how often real ones do isn't known.
- **With a screen reader,** About is announced as a new page and read from the top, as on any website. Today, focus jumps to its heading. On the way back, focus may not return to the About link.
- **"Back to the wheel" opened in a new tab** always goes to the feelings wheel. Today it goes to the wheel you were on.

## What this can't promise

- **The slow About from November has no known cause.** It was a plain page then too, and was already saved for offline. Lucas saw no difference between the two versions on 2027-01-01. If it comes back, fetching About ahead is the fallback, and it's been tried.
- **A live deploy without a Worker hasn't been tried.** Previews have, and they work. If something is wrong after merging, reverting the pull request brings the Worker back.
- **Word pages will still be short.** This removes what they share, and adds nothing of their own.

## For the builder

- **Pages.** `handle()` in `src/worker/handler.ts` already builds each page. Move that part into `build/`, and drop the request handling. Write the pages after `reservedClash` has read the output folder, or `angry.html` and its folder will look like clashes. `npm run build:test` needs them too.
- **The 404 page** is `404.html` with the not-found head and no card, and `not_found_handling` is `404-page`. Remove `main` and the `ASSETS` binding from `wrangler.jsonc`: wrangler refuses a binding without a script.
- **Redirects** are a `_redirects` file with `/about.html /about 301` and `/*/ /:splat 301`. Tried locally with addresses like `//evil.example/`: none left the site. One rule per address would also work, but the limit is 2,000, about four languages' worth.
- **About** goes back to being a second page for Vite, `about.html`, as before the URL redesign. Its rules move from `app.css` to `about.css`, and the build puts those and the color tokens into the page's `<style>`. That also means a copy a browser kept can't point at a stylesheet that a new deploy has removed. Check that the wheel's page doesn't gain a stylesheet request from the split.
- **Asking early:** a `fetch('/about')` after the app has started, with the result ignored. It needs two rules in `_headers`, since Cloudflare's default makes browsers check again every time: `max-age=300` for `/about`, and `max-age=3600` for `/assets/*`. An hour, not a year: these rules can also apply to a missing file, and a browser shouldn't remember that for long. Each rule needs a `! Cache-Control` line first, to replace the default.
- **Going back:** use `history.back()` only when `document.referrer` is this site and `history.length` is over 1. A new tab has the first but not the second.
- **The `about` route stays** in `src/state/url.ts`, for the sitemap, the titles, and the reserved names. The app's click handler skips it. If the app ever starts at `/about`, it must not reload in a loop.
- **The service worker** already tries a page's own address before the home page, so it only needs `./about` in its list. Skip every other HTML file, `_redirects`, and `_headers`.
- **Size check.** `scripts/check-size.mjs` adds up every HTML, CSS, and JS file. It should count what the wheel's first load uses. The limits stay at 30 KB and 60 KB. The home page drops from about 3.4 to 1.6 KB.
- **Delete** `src/worker/`, its type-check in `npm run build`, and the `data-route` attribute with its styles and inline script.
- **Docs to update:** `AGENTS.md` (Shipping changes), `README.md`, `SECURITY.md`, the comments that mention the Worker, and the roadmap: both ideas go, and the not-found link preview issue no longer points at the Worker.
- **On previews only,** a tool like curl gets a bare "Not found" for a made-up address, because wrangler uploads a stand-in Worker. Browsers get the real page.
- **The branch `trial/about-reload`** is a rough version of all this. It's for reference, not for copying.

## How it's checked

- **Once, before the Worker is deleted:** each new page is compared with what the Worker sends for the same address. Only About's text, and what showed or hid it, may differ.
- **Unit tests:** there's a page for every address in the route table, and no others; each has the title, main address, and card that its address calls for; About's words are only in `about.html`; only the home page and About are saved for offline. The Worker's tests move to the pages where they still apply, and the rest go.
- **Browser tests, in all five browsers:** the answers in §2; About from the wheel and back, from the keyboard, opened directly, in a new tab, with each theme, with JavaScript off, and offline; and axe on About. In Chromium, with the service worker off, opening About after the early request doesn't ask the server for it again.
- **Tests that go:** the ones that check About opens without a reload, or moves focus. "No reloads" between words and wheels stays tested.
- **On the pull request's preview:** the answers in §2, and both preview addresses still kept out of search.
- **After merging:** the same on the live site, and that it isn't kept out of search.
- **By hand:** the keyboard. A screen reader and a real phone are Lucas's to try.

## Sources

- Cloudflare: [limits](https://developers.cloudflare.com/workers/platform/limits/), [static files are free and unlimited](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), and [the `_redirects` file](https://developers.cloudflare.com/workers/static-assets/redirects/).
- Google: [how it decides that pages are copies](https://developers.google.com/search/docs/crawling-indexing/canonicalization), and [permanent and temporary redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects).
- The measurements are from throwaway copies of PR 57's code on 2027-01-01, on a Mac, in Chromium, Firefox, and Safari's engine.
