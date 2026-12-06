# Emoji use research: design

Part of the [emoji wheel](2026-12-03-feels-on-wheels-emoji-wheel-design.md) PR (#37). Approved by Lucas on 2026-12-05.

## Why

Lucas, 2026-12-05: the emoji wheel should follow how people actually use emoji, not their names or what they were designed to mean, "because that's what people will look for and want to use." A cold check of every pick that day found real gaps between use and meaning (😒 is a side-eye, not jealousy), and showed that age changes use: 😭 is sincere crying for many older adults and a laugh for many in Gen Z, and 🥵 is "too hot" to a kid and "thirsty" to an adult. Lucas: the wheel can't serve every age at once, and a kids' switch is an idea in the roadmap.

So before any more picks are made, he wants a record of how each emoji is used, and by whom, done properly. Decisions come after, made from the record.

## What it is

A research document, `docs/emoji-use-research.md`, with a section for each word on the feelings wheel, whether or not it has an emoji today: 162 places, 160 words, since Betrayed and Empty each sit under two cores and get one section apiece (Claude's call). For each word it says:

- **What people send to mean it:** the emoji people actually use for this feeling, each with its source, **ranked by how reliably the emoji means this feeling when it's sent** (Lucas): sent this, did they mean this? How often it's sent for the feeling is shown beside it, so a catch-all like ❤️ or 😭 shows as common but unreliable. "None found" when no emoji is commonly sent for it.
- **What else each of those emoji is sent for,** when its main use is something else (the 😒 lesson). An emoji that's mostly sent to mean another word on the wheel says which.
- **How use differs by age,** in the age bands each source itself uses. Where no source shows an age difference, it says "no age data". Kids appear only where a source covers them.
- **How strong the evidence is** (see "Evidence" below), and where sources disagree, both sides.
- **The emoji's Unicode version** for every emoji named, so later decisions can apply the wheel's Emoji 14.0 limit.
- **Emoji sent together,** when research shows a combination reliably means the word: a pair or sequence (👉👈 for shy, 🙂🙃) or a repeat that changes the meaning, not just its strength (😭😭😭). Each is listed with its evidence, held to the same rules as single emoji, under its own heading so it isn't ranked against them (Lucas: "If there's research that indicates that multiple emojis together reliably mean something specific, I'd like to know."). The wheel draws one emoji per cell today; whether a combination could go on it is a decision for later.

Beside it, a note in `docs/reference/` for every new source the research cites, and a credit in the Credits lists (`docs/reference/README.md` and the root `README.md`), as the root `AGENTS.md` requires.

## Goals

- Every word gets the same treatment, judged against the same body of sources.
- Every claim about use can be traced to a source that says it.
- Thin or missing evidence is said plainly.

## Non-goals

- **No decisions.** The research doesn't pick, keep, or drop any emoji, and nothing in `src/data/` changes. Lucas goes through the record afterward, and the picks follow from that, the way the cold check's findings were settled.
- **Not the kids' switch.** What the record finds about kids is material for that idea later, nothing more now.
- **Not the wheel's words.** The 162 words and their definitions are taken as they are.

## Anti-goals

It fails, however complete it looks, if:

- **it fills gaps with guesses**: an age difference, or a kids' reading, that no source shows;
- **a citation doesn't say what it's cited for**: a misremembered or invented source, or a study stretched past what it measured;
- **today's picks anchor it**: a researcher who knows the current emoji finds reasons for them;
- **names stand in for use**: an emoji's Unicode name, its keywords, or a saying ("I feel like an alien here") treated as evidence of what people send;
- **it copies a source's list**: the root `AGENTS.md` forbids transcribing a source's word list or layout into the repo. Findings are written in our own words, quoting a few words at most.

## Evidence

**Whose use.** English-speaking use ranks the emoji, with each source's country labeled, as its age bands are (Lucas). Other languages and regions, where emoji can read differently (🙂 is cold or passive-aggressive in some Chinese samples), appear only as labeled notes.

**Which word it backs.** A source counts for a word only when its label is that word or a plain synonym (Lucas). A study's "sadness" backs Sad; under Down or Grief it's shown as broad evidence about the core, and it never ranks their emoji. So many narrow words will come back "none found", and that's the honest answer.

**Dates.** Every finding carries its source's date, since emoji use moves fast (😂 has faded with younger people; 💀 and 😭 now mean laughing). When a newer source of a weaker kind disagrees with an older, stronger one, both show, dated, and the word's section says which way it points (Claude's call).

**Full text or abstract.** A paywalled study we can read only in abstract can back a finding, labeled "abstract only" (Claude's call).

**Datasets.** Agents may download released research datasets (EmoTag1200, LEED, the Emoji Sentiment Ranking, and the like) from their makers' pages into the session's scratch folder, read each emoji's scores, and summarize them in our own words. Nothing from those files goes into the repo but the summaries (Lucas).

Each finding is labeled by what kind of evidence backs it, strongest first:

1. **Measured use:** counts or samples of real messages and posts (corpus studies, platform or keyboard frequency data).
2. **Surveys and experiments:** what a real sample of people says an emoji means or would use it for, with the sample described (size, ages, where).
3. **Rating datasets:** emotion ratings collected for many emoji (the ones already in `docs/reference/`, such as EmoTag1200, LEED, Emoji-Dis, and the Multidimensional Lexicon of Emojis).
4. **Reference writing:** descriptions of common use by editors (Emojipedia, Dictionary.com). A real source, labeled as reference.
5. **Journalism and commentary:** articles and quoted linguists. Used only with a label, and never alone for an age claim if anything stronger exists.

A word's overall strength is the strongest kind that backs its top finding. Anecdotes (single posts, forum threads) can illustrate a finding but never carry one.

## How it's done

Lucas chose to survey the sources first, then research the words, over six researchers finding their own sources or one researcher doing all 162.

1. **Source survey.** One agent maps the evidence that exists on how people use emoji for feelings, and on how use differs by age: corpus studies, age and generation surveys, frequency data (Unicode's, keyboard makers'), the rating datasets already noted, and reference sites. For each source: what it measured and how, the sample, its age bands, which emoji or feelings it covers, how to get at it, and its limits. It reads the existing notes in `docs/reference/` for the datasets already cited. The result is a source list the researchers share. The survey agent writes the `docs/reference/` notes for sources it keeps.
2. **Word research.** Six researchers, each with a share of the words split by count, not by core, since Happy has 44 words and Love 15 (Claude's call; keeping each core's words together where the split allows), work from the shared source list plus their own searches. They work **cold**: they get the words and their definitions, the source list, and this method, and never see today's emoji, the emoji wheel's spec or changes, the "emoji wheel" section of `src/data/README.md`, or git history. A source a researcher adds beyond the list goes back into the list, with a note.
3. **Citation check.** A separate agent opens the cited sources and confirms each says what it's cited for: every citation behind an age claim, every measured-use or survey citation, and a sample of the rest. Each mismatch is fixed or the claim removed before Lucas sees the record, and the record says how many were checked and how many changed.

About 8 agents in all, run as separate agents in this session. Lucas knows it's a large token bill.

## Constraints

- US spelling, as everywhere in the project.
- Sources follow the root `AGENTS.md`: a note for each, linked wherever it's named, credited, and never transcribed.
- `src/data/` doesn't change in this step.

## Left to the builder

- Search strategies, and how far to dig for each word before calling it "none found".
- The citation check's sample size for reference and journalism citations.
- The exact layout of each word's section in `docs/emoji-use-research.md`, as long as it holds everything under "What it is".
- How to hand the survey's source list to the researchers (a file in the scratchpad is fine; only the notes and the research document are kept in the repo).
