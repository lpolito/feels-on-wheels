# Feels on Wheels

A free feelings wheel, to help you find the word for what you feel. Start from a few core feelings and narrow down, from what you notice in your body, or from an emoji. Open a word to read what it means.

**Try it: <https://feelsonwheels.app/>**

![The feelings wheel with "Curious" opened: its definition, what you might notice in your body, and a close word.](docs/screenshot.png)

## What went into it

It's meant to have everything you'd want from a modern web app, with accessibility and performance treated as features, not afterthoughts.

- **Accessible.** The wheel is drawn on a canvas, but every word is also in a real tree, built for a keyboard and screen readers (with some [known limitations](ACCESSIBILITY.md#known-limitations)). It follows your light or dark mode, and respects reduced motion and forced colors (high contrast). Automated accessibility checks (axe) run in the tests.
- **Fast.** Spinning stays smooth: in performance tests, 95% of frames come 20 ms apart or less, in Chromium and Firefox.
- **Small.** No frameworks and no runtime dependencies. The page itself, its HTML, CSS and scripts with every word and definition, is about 44 KB gzipped, against a 60 KB budget that every pull request checks.
- **Offline and installable.** After one visit it works with no connection. To keep it handy, install it from your browser's menu, or use Add to Home Screen on an iPhone or iPad.
- **Any screen.** Layouts are tested from 280 px phones to 2560 px monitors, in Chromium, Firefox and WebKit, and at the sizes of a Pixel 7 and an iPhone 15.
- **Private.** No accounts, no tracking, no analytics. Nothing you choose leaves your device.

## Research behind the feelings wheel

The feelings wheel starts from six core feelings in the middle and gets more specific toward the edge. Its words aren't copied from another wheel: they were chosen by a short set of rules, checked against research on how people group and use feeling words. It's for finding words, not a clinical or diagnostic tool.

### How it's built

- **Built around how people use it.** You start at the center, tap the core that matches what you feel, tap a narrower word, find your word, and read its card to check it fits. Every word sits where someone feeling it would look.
- **Six cores:** Happy, Angry, Love, Sad, Bad, and Scared, arranged like a color wheel so opposites face each other. Each is all pleasant or all unpleasant. Bad is the door for when you can't tell what you feel, and everything inside it is specific.
- **Words for what happened to you,** like Betrayed or Left out, are on the outer ring, under the feeling people would look for first. Their cards still describe a feeling.
- **A few words are in two places,** where people really split between two cores: Betrayed is under both Sad and Angry, and Empty under both Sad and Bad. Disgusted is in two places because it means two things: physical disgust under Bad, and moral disgust under Angry.
- **Words side by side are related,** so if you land one word off, the word you meant is next to it.
- **Every card is plain language,** one sentence that reads after "I feel", for anyone, including someone learning English or too upset to puzzle over a sentence.

### What the research found

- **People sort feeling words into the same few families:** love, joy, anger, sadness, and fear, with pleasant or unpleasant as the first split. This holds in several languages, and across thousands of languages pleasantness is what most decides which feelings share a word. ([Shaver and others](docs/reference/shaver-emotion-prototypes.md), [Jackson and others](docs/reference/jackson-emotion-semantics.md))
- **The families have fuzzy edges,** so a word goes where it fits best, not where it fits perfectly. ([Russell and Fehr](docs/reference/russell-fehr-fuzzy-categories.md), [Cowen and Keltner](docs/reference/cowen-keltner-emotion-categories.md))
- **Which core people would tap** comes from what people report feeling together through the day, and from which category raters pick for a word. That's why Guilty and Embarrassed are under Bad, and Grateful under Happy. ([Trampe and others](docs/reference/trampe-daily-emotions.md), [Zupan and others](docs/reference/zupan-categorising-emotion-words.md), [Algoe](docs/reference/algoe-gratitude.md))
- **Some words name what happened, not a feeling:** "feeling abandoned" says what happened, which might bring hurt, fear, or anger. And tiredness is a body state, not a feeling. ([Ortony, Clore and Foss](docs/reference/ortony-clore-foss-affective-lexicon.md))
- **Stress is an umbrella** for several feelings, so Stressed isn't on the wheel but its parts are, like Overwhelmed and Pressured. And boredom is a real emotion. ([Lazarus](docs/reference/lazarus-appraisal.md), [Danckert and others](docs/reference/danckert-boredom.md))
- **Particular words:**
  - shame, guilt, and embarrassment are different feelings, and shame doesn't always make you hide ([Tangney](docs/reference/tangney-shame-guilt.md), [Leach and Cidam](docs/reference/leach-cidam-shame.md));
  - physical and moral disgust are different ([Rozin and others](docs/reference/rozin-disgust.md));
  - compassion is warm and pity is sad ([Goetz and others](docs/reference/goetz-compassion.md));
  - being moved is its own feeling ([Zickfeld and others](docs/reference/zickfeld-kama-muta.md)).
- **The old cores came from faces,** the emotions people recognize on photographed faces, which says little about the words people use for themselves. ([Barrett and others](docs/reference/barrett-facial-expressions.md))
- **Naming a feeling eases it a little,** but no study shows that feelings wheels help, so the wheel's only claim is that it helps you find a word. ([Lieberman and others](docs/reference/lieberman-affect-labeling.md))
- **Word data** checked each choice: how pleasant a word is ([NRC VAD](docs/reference/nrc-vad-lexicon.md), [Warriner and others](docs/reference/warriner-affective-norms.md)), which meaning it usually has ([the Glasgow Norms](docs/reference/glasgow-norms.md)), which words people link ([Small World of Words](docs/reference/small-world-of-words.md)), how often people write "I feel ___" ([Google Books](docs/reference/google-books-ngram.md)), and which core words young children know ([Baron-Cohen and others](docs/reference/baron-cohen-emotion-vocabulary.md)). The data isn't in this repo, and neither are the checks that need it: they live in the [feels-on-wheels-data](https://github.com/lpolito/feels-on-wheels-data) repo and run on a computer that has the data.

### What isn't research

- **Bad as a core** is a design choice: no research list has a catch-all.
- **Lucas's calls:** which close words to use (Resentful, not Bitter), the order of the cores, and every card's wording.

The decisions and close calls are in the [design spec](docs/superpowers/specs/2026-11-26-feels-on-wheels-opinionated-wheel-design.md#6-the-record-decisions-and-close-calls).

### How it was decided

- **Lucas set the rules,** with someone starting at the center and tapping outward as the test for everything.
- **Claude did the research and drafting,** and separate AI agents that hadn't seen the reasoning checked each claim and each draft cold.
- **Lucas made the calls,** reviewed every card twice, and rewrote freely.
- **Lucas isn't a clinician or a researcher,** and doesn't claim to be.
- **The rules** that keep the wheel this way are in [src/data/README.md](src/data/README.md).

**If a word seems wrong or missing,** or you know research that says otherwise, please [open a Wheel content issue](https://github.com/lpolito/feels-on-wheels/issues/new?template=wheel-content.yml).

## Research behind the body wheel

The body sensations wheel starts from what you notice in your body and leads to the feelings that often come with it. It isn't made up on a whim: every sensation and urge on it rests on something you can check, and the few that rest on common speech or one person's experience say so. It's for finding words, not a clinical or diagnostic tool.

### How it's built

- **Places you could point to, plus urges.** The areas run head to toe in a body scan's order (Head/face, Throat/mouth, Shoulders, Hands, Chest, Stomach), then Whole body for what you feel all over. The last area, "The urge to…", holds what you feel pulled to do: run, hide, lash out, numb out. Many people notice the pull before they can name the feeling.
- **A sensation is something you'd notice with your eyes closed and nobody watching.** What others see, like a smile or raised eyebrows, isn't on the wheel.
- **One sensation, several feelings.** The same body signal can mean different things: a racing heart can be scared or excited, and not feeling much can be content or unmotivated. The wheel offers both readings where they're real. Good feelings are there on the same terms as hard ones: a warm chest or a feeling of lightness can need a word too.

### What the research found

- **Where people feel emotions.** Over 700 people painted where they felt each emotion grow or fade. Most basic emotions showed up in the upper chest; anger in the arms and hands; disgust in the throat and gut; sadness drained the limbs; happiness filled the whole body. The maps matched across cultures. ([Nummenmaa and others](docs/reference/nummenmaa-bodily-maps.md))
- **Sensing your body from inside** is called interoception, and it's what the eyes-closed test describes. ([Craig](docs/reference/craig-interoception.md))
- **What fear, anxiety, and low mood feel like** is spelled out in the standard clinical lists: a pounding heart, a tight throat, lightheadedness, feeling empty, fatigue. ([DSM-5](docs/reference/dsm-5-symptoms.md))
- **Urges are part of an emotion,** separate from its sensations: fear pulls you to escape, anger to fight, disgust to reject, guilt to make it right. ([Frijda](docs/reference/frijda-action-tendencies.md), [DBT](docs/reference/linehan-dbt-model-of-emotions.md))
- **Many urges are a way to stop feeling something,** like numbing out, and noticing the pull without acting on it is a skill taught in recovery. ([Hayes and others](docs/reference/hayes-experiential-avoidance.md), [Marlatt](docs/reference/marlatt-urge-surfing.md))
- **Particular paths:**
  - disgust is felt as nausea ([Rozin](docs/reference/rozin-disgust.md));
  - giving up follows what you can't control ([Maier and Seligman](docs/reference/maier-seligman-learned-helplessness.md));
  - people cry from frustration and being moved, not just sadness ([Vingerhoets](docs/reference/vingerhoets-crying.md));
  - rejection registers like pain ([Eisenberger and others](docs/reference/eisenberger-social-pain.md));
  - the urge to help comes with caring ([Goetz and others](docs/reference/goetz-compassion.md));
  - insecurity can pull you toward closeness ([Mikulincer and Shaver](docs/reference/mikulincer-shaver-attachment.md));
  - anger often covers hurt ([Greenberg](docs/reference/greenberg-emotion-focused-therapy.md)).
- **Good feelings show up in the body too:**
  - being moved goes with warmth in the chest and tears, and less closely with feeling choked up and chills, in what people from 19 countries described ([Zickfeld and others](docs/reference/zickfeld-kama-muta.md));
  - some people describe gratitude as warmth and a swelling or fullness in the chest ([Hlava and Elfers](docs/reference/hlava-elfers-gratitude.md));
  - happiness, love, and pride feel light, and sadness feels heavy ([Hartmann and others](docs/reference/hartmann-lightness.md));
  - attraction feels much like nerves, with a faster heart ([Hughes and others](docs/reference/hughes-attraction.md)).
- **Instruments barely tell good feelings apart.** Heart rate, sweating, and similar signals differ little from one good feeling to the next. So the wheel rests on what people say they feel, which is also what you have to go on, and no sensation proves a feeling. ([Behnke and others](docs/reference/behnke-positive-emotions-body.md))
- **Calm and numb can feel alike.** Low-energy feelings can be pleasant or unpleasant ([Russell](docs/reference/russell-circumplex.md)), and calm acceptance is easily confused with numbness; whether you still care is the difference ([Desbordes and others](docs/reference/desbordes-equanimity.md)).
- **Body idioms** like butterflies or a lump in your throat often grow out of what the body really does, which is why idioms that name a real sensation are allowed. ([Kövecses](docs/reference/kovecses-emotion-metaphors.md))

### What isn't research

- **Common speech:** some words rest mainly on common speech for something people feel, such as Butterflies, Buzzing, Sinking feeling, Heavy heart, Aching chest, and Skin crawling. So do some of the feelings under them: Content and Proud under Warm / full chest ("a full heart"), Dread under Sinking feeling, Uneasy under Skin crawling, and Relieved under Weak knees.
- **Our own reasoning:** some feelings have no source and are there because they make sense to us, or because agents trying out the wheel couldn't find them: Flattered under Hot face, Numb under Foggy head, Grief under Tight throat, Anxious under Clenched teeth, Resentful under Tense shoulders, Trapped and Overwhelmed under Tight chest, Guilty under Queasy, Relieved under Lightness, Overwhelmed under Lash out, and Uncomfortable under Back away.
- **Lucas's own experience:** a few also rest on Lucas's experience: Heart in throat, Weight on shoulders, Numb / empty, and Nothing much.

What backs each sensation is in the [design spec](docs/superpowers/specs/2026-11-15-feels-on-wheels-body-wheel-rework-design.md#3-the-wheel) and its [changes](docs/superpowers/specs/2026-11-15-feels-on-wheels-body-wheel-rework-changes.md). What was added in December 2026 is in the [good feelings spec](docs/superpowers/specs/2026-12-13-feels-on-wheels-body-wheel-good-feelings-design.md#2-whats-added). The current feelings under each sensation are in [docs/content-review.md](docs/content-review.md).

### How it was decided

- **Lucas set the frame and the rules:** places plus urges, the eyes-closed test, and every common path on the wheel.
- **Claude did the research and drafting:** it found and summarized the research, and drafted the words and what backs each one.
- **Lucas made every call:** he reviewed every word over several rounds, rewrote and cut freely, and decided each one. AI suggestions that didn't hold up were dropped.
- **A second, separate AI review** checked each claim against its source. The [notes](docs/reference/README.md) say which sources were read in full and which only through abstracts or summaries.
- **Lucas isn't a clinician or a researcher,** and doesn't claim to be.
- **The rules** that keep the wheel this way are in [src/data/README.md](src/data/README.md).

**If a word seems wrong or missing,** or you know research that says otherwise, please [open a Wheel content issue](https://github.com/lpolito/feels-on-wheels/issues/new?template=wheel-content.yml). Corrections from therapists and researchers are especially welcome.

## Research behind the emoji wheel

The emoji wheel puts your device's own emoji in place of the feelings wheel's words. It's for fun, not anyone's first stop, but its emoji aren't picked by looks: each one is an emoji people actually send to mean that feeling.

### How it's built

- **Use decides,** not an emoji's name or what it was drawn to show. 😒's Unicode keywords include "jealous", but people read it as annoyed or "whatever", and almost nobody as jealous.
- **A word gets an emoji only when people commonly pick one for it:** about 10% or more of people read the emoji as that word, or Emojipedia's or Dictionary.com's editors list the word among its uses. 91 of the feelings wheel's words have none, so they aren't on it.
- **Adults of all ages.** Where young and older people send an emoji differently, it's decided case by case. Kids read faces differently (🥵 is "too hot" to a kid), and a kids' version is an idea for later.
- **It has to read at a glance,** on its own and beside the emoji around it.

### What the research found

Every word on the feelings wheel was researched for which emoji people send to mean it, and by whom: [the emoji use research](https://github.com/lpolito/feels-on-wheels/blob/9f3d0e95dfb8050fb42334b8fd62c109ea41010b/docs/emoji-use-research.md), kept at commit 9f3d0e9.

- **Most of the evidence is one survey:** US students, mostly about 20, saying what each of 105 emoji means to them. ([Was and Hamrick](docs/reference/was-hamrick-emoji-interpretations.md))
- **Editors' descriptions of common use** fill in where no survey asked. ([Emojipedia](docs/reference/emojipedia.md), [Dictionary.com](docs/reference/dictionary-com-emoji.md))
- **For most words, nothing shows people send an emoji for them:** 73 of 160 words.
- **Age differences with data behind them are small.** Younger and older UK adults read angry, sad, and fearful faces almost alike ([Chen](docs/reference/chen-emoji-comprehension-age.md)), and younger generations find 😊 a little more passive-aggressive, though every generation rates it friendly ([Zhukova and Herring](docs/reference/zhukova-herring-emoji-generations.md)). The common claim that younger people send 😭 and 💀 for laughing is commentary, not data.
- **Readers and editors can disagree.** Most US students read 😭 as crying or sad, and 11% as laughing ([Was and Hamrick](docs/reference/was-hamrick-emoji-interpretations.md)), while editors say it's now sent mostly for any strong feeling, laughter included, and less often for real grief ([Emojipedia](docs/reference/emojipedia.md)).

### What isn't research

- **Our own picks:** a few words hold up others and have no emoji of their own that people commonly pick, so Lucas chose one: Cheerful 😄, Proud 🥹, Compassion ❤️‍🩹, Bad 😖, and Numb 😐. Three more he kept because the face shows the feeling: Desire 🥵, Guilty 😔, and Terrified 😱.
- **Pairs:** Blessed 🙏😇, Hatred 😡🖕, and Devastated 😭😭 are Lucas's own combinations.

What backs each emoji is in the emoji wheel's [changes](docs/superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-changes.md).

### How it was decided

- **Claude did the research:** separate AI researchers, who never saw the wheel's emoji, wrote up the evidence for each word, and another checked their citations against the sources.
- **Lucas made every call,** word by word against the research, and settled the rules.
- **A cold check** had AI guess each emoji's word from the whole wheel's list, knowing only where it sits, and Lucas looked again at every one it got wrong. The few added after it, he weighed one at a time with the emoji around them.
- **The rules** are in [src/data/README.md](src/data/README.md).

**If an emoji seems wrong,** or you know research on how people use one, please [open a Wheel content issue](https://github.com/lpolito/feels-on-wheels/issues/new?template=wheel-content.yml).

## Made with AI, with love

Feels on Wheels was built with AI, openly and on purpose. It's the first project Lucas has taken from idea to finished app with AI.

- **[Claude Code](https://claude.com/claude-code)**, Anthropic's AI coding assistant, wrote the code and helped weigh up how to build each piece.
- **[Superpowers](https://github.com/obra/superpowers)**, Jesse Vincent's skills plugin for Claude Code, shaped how every change was made, and was used heavily:
  - brainstorming each change into a written design;
  - turning that design into a step-by-step plan;
  - building it test first;
  - a fresh code review before anything shipped.
  
  Its visual companion showed mockups in the browser when a choice was easier to see than describe.

The ideas are Lucas's: what the app does, how it looks and how it feels to use. He made every usability and design call, and used each change before the next one was planned. The point was to see how fast, and how complete, an app can get when AI does the building and a person stays in the loop on what makes it good to use.

The whole process is in the repo. Every change's design is in [docs/superpowers/specs](docs/superpowers/specs), and every build plan is in [docs/superpowers/plans](docs/superpowers/plans).

The app itself is plain TypeScript, built with [Vite](https://vite.dev/). It's tested with [Vitest](https://vitest.dev/) and [Playwright](https://playwright.dev/) (with [axe-core](https://github.com/dequelabs/axe-core) for accessibility), and hosted on [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) as static files, with an HTML file for every word's address (`wrangler.jsonc`, `build/pages.ts`).

## Running it

Needs Node.js 26.

```sh
npm ci              # install
npm run dev         # run it locally, with hot reload
npm test            # unit tests (Vitest)
npm run test:e2e    # end-to-end tests (Playwright: Chromium, Firefox, WebKit, Pixel 7, iPhone 15)
npm run test:perf   # performance tests (Playwright: Chromium and Firefox)
npm run build       # build to dist/
npm run size        # check the build against the size budget
```

The first `npm run test:e2e` may need `npx playwright install` for the browsers.

Changes reach `main` only through pull requests. Every pull request runs the unit tests, type-check, build, size budget and the end-to-end tests in all five browsers (`.github/workflows/ci.yml`), and all of them must pass to merge. Cloudflare's GitHub integration then deploys every push to `main`, except pushes that only change docs, and posts a preview link on each pull request.

## Adding a language

A language is one file of words: a copy of `src/data/locales/en.json`, translated. See [CONTRIBUTING.md](CONTRIBUTING.md#languages).

## Ideas and the roadmap

What's built, what's next and what's still an idea are all in [docs/ROADMAP.md](docs/ROADMAP.md). To suggest something, [open an issue](https://github.com/lpolito/feels-on-wheels/issues).

## Credits

Everything Feels on Wheels draws on, whether or not a license asks for credit. Each name links to a note on the source, and [docs/reference/](docs/reference/README.md) has the full citations.

- **Feelings wheels:** [Gloria Willcox's Feeling Wheel](docs/reference/core-feelings-wheel.md) (1982), [Geoffrey Roberts's Feel Wheel](docs/reference/core-feelings-wheel.md) (2015, where the first version's words came from), [Lindsay Braman's Emotion-Sensation Wheel](docs/reference/braman-emotion-sensation-wheel.md) (2020), and [feelingswheel.com](docs/reference/core-feelings-wheel.md#the-reference-site), whose tap-to-trace idea inspired this one.
- **Research behind the feelings wheel** ([what the research found](#research-behind-the-feelings-wheel)):
  - [Shaver and others](docs/reference/shaver-emotion-prototypes.md)
  - [Russell and Fehr](docs/reference/russell-fehr-fuzzy-categories.md)
  - [Cowen and Keltner](docs/reference/cowen-keltner-emotion-categories.md)
  - [Jackson and others](docs/reference/jackson-emotion-semantics.md)
  - [Ortony, Clore and Foss](docs/reference/ortony-clore-foss-affective-lexicon.md)
  - [Richard Lazarus](docs/reference/lazarus-appraisal.md)
  - [Danckert and others](docs/reference/danckert-boredom.md)
  - [June Tangney and others](docs/reference/tangney-shame-guilt.md)
  - [Leach and Cidam](docs/reference/leach-cidam-shame.md)
  - [Zickfeld and others](docs/reference/zickfeld-kama-muta.md)
  - [Fontaine and others](docs/reference/fontaine-emotion-dimensions.md)
  - [Barrett and others](docs/reference/barrett-facial-expressions.md)
  - [Trampe, Quoidbach and Taquet](docs/reference/trampe-daily-emotions.md)
  - [Zupan, Dempsey and Hartwell](docs/reference/zupan-categorising-emotion-words.md)
  - [Sara Algoe](docs/reference/algoe-gratitude.md)
  - [Nook and others](docs/reference/nook-emotion-definitions.md)
  - [Lieberman and others](docs/reference/lieberman-affect-labeling.md)
  - [Rozin and others](docs/reference/rozin-disgust.md)
  - [Goetz and others](docs/reference/goetz-compassion.md)
- **Word data used to check the feelings wheel's words:** [NRC VAD Lexicon](docs/reference/nrc-vad-lexicon.md) (Saif M. Mohammad), [Warriner, Kuperman and Brysbaert](docs/reference/warriner-affective-norms.md), [the Glasgow Norms](docs/reference/glasgow-norms.md), [Baron-Cohen and others](docs/reference/baron-cohen-emotion-vocabulary.md), [Small World of Words](docs/reference/small-world-of-words.md), and [Google Books Ngram](docs/reference/google-books-ngram.md).
- **Emoji wheel:** [Unicode CLDR's emoji names and keywords](docs/reference/unicode-cldr-emoji-annotations.md), [Emojipedia](docs/reference/emojipedia.md), [Dictionary.com's emoji dictionary](docs/reference/dictionary-com-emoji.md), [LEED](docs/reference/leed-emoji-norms.md) (Rodrigues and others), [Emoji-Dis](docs/reference/emoji-dis.md) (Ferré and others), [the Multidimensional Lexicon of Emojis](docs/reference/multidimensional-lexicon-of-emojis.md) (Godard and Holtzman), and [EmoTag1200](docs/reference/emotag1200.md) (Shoeb and de Melo).
- **Emoji use research** (how people use emoji for feelings, and how that differs by age):
  - [Kralj Novak and others' Emoji Sentiment Ranking](docs/reference/kralj-novak-emoji-sentiment-ranking.md)
  - [Felbo and others' DeepMoji](docs/reference/felbo-deepmoji.md)
  - [Unicode's emoji frequency ranking](docs/reference/unicode-emoji-frequency.md)
  - [Apple's 2017 emoji counts](docs/reference/apple-emoji-usage-2017.md)
  - [Emojitracker](docs/reference/emojitracker.md)
  - [Emojipedia's analyses of emoji on Twitter](docs/reference/emojipedia-usage-analyses.md)
  - [SwiftKey's Emoji Report](docs/reference/swiftkey-emoji-report.md)
  - [Lu and others](docs/reference/lu-kika-emoji-usage.md)
  - [Barbieri and others](docs/reference/barbieri-emoji-semantics-across-languages.md)
  - [Xu, Manrique and Pereira Nunes](docs/reference/xu-mourning-emoji-twitter.md)
  - [Christina Siever](docs/reference/siever-mourning-emoji.md)
  - [Koch, Romero and Stachl](docs/reference/koch-whatsapp-age-gender.md)
  - [Palacios Martínez and Núñez Pertejo](docs/reference/palacios-nunez-emoji-age-twitter.md)
  - [Cramer, de Juan and Tetreault](docs/reference/cramer-sender-emoji-functions.md)
  - [Miller and others](docs/reference/miller-emoji-misinterpretation.md)
  - [Herring and Dainas](docs/reference/herring-dainas-emoji-age-gender.md)
  - [Zhukova and Herring](docs/reference/zhukova-herring-emoji-generations.md)
  - [Was and Hamrick](docs/reference/was-hamrick-emoji-interpretations.md)
  - [Jaeger and others](docs/reference/jaeger-facial-emoji-meanings.md)
  - [Chen and others](docs/reference/chen-emoji-comprehension-age.md)
  - [Boutet and others](docs/reference/boutet-emoji-older-adults.md)
  - [Adobe's emoji trend reports](docs/reference/adobe-emoji-trend-reports.md)
  - [Minich, Kerr and Moreno](docs/reference/minich-adolescent-emoji-focus-groups.md)
  - [Katherine Gallo](docs/reference/gallo-children-emoji-food.md)
  - [Verheijen and Mauro](docs/reference/verheijen-mauro-children-emoji.md)
  - [Sick and others](docs/reference/sick-preadolescent-emoji-meanings.md)
  - [Bisagno and others](docs/reference/bisagno-adolescent-emoji-comprehension.md)
  - [Wu, Zhang and Zhang](docs/reference/wu-wechat-emoji-generations.md)
  - [Scheffler and Nenchev](docs/reference/scheffler-nenchev-face-emoji-norms.md)
  - [Emoji-SP](docs/reference/ferre-emoji-sp.md)
  - [Kutsuzawa and others](docs/reference/kutsuzawa-facial-emoji-age.md)
  - [Jones and others](docs/reference/jones-emoji-sex-differences.md)
  - [Brittany Ferdinands](docs/reference/ferdinands-emoji-confusion.md)
  - [Thomson, Kluftinger and Wentland](docs/reference/thomson-sexual-emoji.md)
  - [Franco and Fugate](docs/reference/franco-fugate-emoji-face-renderings.md)
  - [Facebook Research](docs/reference/facebook-research-laughter.md)
- **Research behind the body wheel** ([what the research found](#research-behind-the-body-wheel)):
  - [Nummenmaa and others](docs/reference/nummenmaa-bodily-maps.md)
  - [A. D. Craig](docs/reference/craig-interoception.md)
  - [Nico Frijda](docs/reference/frijda-action-tendencies.md)
  - [Marsha Linehan](docs/reference/linehan-dbt-model-of-emotions.md)
  - [Hayes and others](docs/reference/hayes-experiential-avoidance.md)
  - [Bowen and Marlatt](docs/reference/marlatt-urge-surfing.md)
  - [Rozin and Fallon](docs/reference/rozin-disgust.md)
  - [Zoltán Kövecses](docs/reference/kovecses-emotion-metaphors.md)
  - [the American Psychiatric Association's DSM-5](docs/reference/dsm-5-symptoms.md)
  - [Maier and Seligman](docs/reference/maier-seligman-learned-helplessness.md)
  - [Ad Vingerhoets](docs/reference/vingerhoets-crying.md)
  - [Eisenberger and others](docs/reference/eisenberger-social-pain.md)
  - [Duguid and Goncalo](docs/reference/duguid-goncalo-power-height.md)
  - [Hartmann and others](docs/reference/hartmann-lightness.md)
  - [Teigen, Vlemincx, and others](docs/reference/teigen-vlemincx-sighs.md)
  - [Hughes and others](docs/reference/hughes-attraction.md)
  - [Hlava and Elfers](docs/reference/hlava-elfers-gratitude.md)
  - [Behnke and others](docs/reference/behnke-positive-emotions-body.md)
  - [Studies of stress and a dry mouth](docs/reference/stress-dry-mouth.md)
  - [Goetz and others](docs/reference/goetz-compassion.md)
  - [Mikulincer and Shaver](docs/reference/mikulincer-shaver-attachment.md)
  - [Leslie Greenberg](docs/reference/greenberg-emotion-focused-therapy.md)
  - [James Russell](docs/reference/russell-circumplex.md)
  - [Desbordes and others](docs/reference/desbordes-equanimity.md)

The app's About page names the main ones and links here.

Made by [Lucas Polito](https://lucaspolito.dev/).

## License

Feels on Wheels is **source-available, not open source**. You're welcome to read, copy, change and translate it for any non-commercial purpose, as long as you give credit. Selling it, running ads on a copy, or making a paid app from it isn't allowed.

The code is under the [PolyForm Noncommercial License 1.0.0](LICENSES/PolyForm-Noncommercial-1.0.0.md). The words (the `.json` files in `src/data/`: wheel layouts, definitions, sensations, translations) and the docs (`docs/` and the Markdown files) are under [CC BY-NC-SA 4.0](LICENSES/CC-BY-NC-SA-4.0.txt). See [LICENSE](LICENSE).
