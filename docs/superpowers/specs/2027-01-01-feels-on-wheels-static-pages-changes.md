# Static pages instead of the Worker, and About as its own page: what changed

What shipped differs from the [spec](2027-01-01-feels-on-wheels-static-pages-design.md) in these ways.

- **History left by the old app is handled.** The app used to open About without loading a page, so the wheel and About were two history entries of one page. If you refreshed on About and went back, the browser changed only the address, and About stayed on screen at the wheel's. All three test browsers did that. Now About loads the wheel's page when that happens, and the wheel loads About's. It matters only to people with the site open when this goes live.
- **About decides once whether the wheel is behind it.** The spec checks the referrer and the history's length when you tap "Back to the wheel", but pages ahead of About count in that length too. In a tab opened on About, going home, back, and then tapping the link did nothing. Now About checks when it first loads, and its history entry keeps the answer.
- **A page the browser brings back takes the theme chosen since.** The wheel and About are separate pages now, so one could come back in the theme you'd just switched away from.
