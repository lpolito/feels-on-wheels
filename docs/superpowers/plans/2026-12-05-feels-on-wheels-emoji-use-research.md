# Emoji use research Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A record of how people actually use emoji for each of the feelings wheel's 160 words, by age where sources show it, in `docs/emoji-use-research.md`, with a note and credit for every source it cites.

**Architecture:** Research, not code. One agent surveys the sources, six cold agents research the words from that survey, one agent checks the citations, and a scratch script checks the record's shape at each stage. Inputs and drafts live in the scratchpad; only the research document, the source notes, and the credits go in the repo.

**Tech Stack:** Agent tool (general-purpose agents with web search and fetch), Python 3 for the scratch inputs and the shape check, Markdown.

**Spec:** `docs/superpowers/specs/2026-12-05-feels-on-wheels-emoji-use-research-design.md`

## Global Constraints

- No change to `src/data/`, and no test runs (Lucas, 2026-12-05). Nothing is pushed until Lucas says so; a push runs CI.
- Researchers work cold: they never see today's emoji. They read only their scratch inputs and the web.
- A source counts for a word only when its label is that word or a plain synonym; a core-level label is shown as broad evidence and never ranks a narrower word's emoji.
- English-speaking use ranks; each source's country and age bands are labeled as the source gives them; other languages and regions are labeled notes only.
- Ranked by how reliably the emoji means the feeling when sent; how often it's sent for the feeling shown beside it.
- Evidence kinds, strongest first: measured use, surveys and experiments, rating datasets, reference writing, journalism and commentary. Anecdotes illustrate, never carry.
- Every finding dated; "abstract only" labeled; datasets downloaded to the scratchpad only, summarized in our own words.
- Never transcribe a source's word list or layout; quote a few words at most (root `AGENTS.md`).
- Every source named links its note in `docs/reference/`, and is in the Credits lists in `docs/reference/README.md` and the root `README.md`.
- US spelling; serial commas.

## Review Focus

- A researcher who finds nothing for a narrow word writes a weak guess instead of "none found": the check flags any word whose top emoji rests only on reference writing or journalism and has no "none found" note, for the citation check to read first.
- An age claim with no source giving that age band: every age row needs a source and its own band (the check requires both).
- Today's picks leak into the survey's source list ("😭 for Grief"): the check flags any line in `sources.md` that pairs a current pick's emoji with its word.
- A source cited in the research with no note or credit: the check lists every source name in the research doc against `docs/reference/`.
- Betrayed and Empty written twice, or missing: the check requires exactly one section per word, 160 in all.

---

Scratch folder below means `/private/tmp/claude-501/s/330773809756/scratchpad/emoji-research/` (call it `$R`).

### Task 1: Inputs and the shape check

**Files:**
- Create: `$R/words.json`, `$R/shares/share-1.json` … `share-6.json`, `$R/method.md`, `$R/check.py`

**Interfaces:**
- Produces: `words.json`, a list in wheel order of `{id, label, definition, core, tier, paths}` (tier is core, middle or outer; `paths` lists every place on the wheel, so Betrayed and Empty have two), with **no emoji field**. The shares, each a slice of `words.json`:
  1. Happy through Grateful and its outer words (30)
  2. Hopeful through Confident (14) and all of Love (15): 29
  3. Angry (26)
  4. Sad (30, with Betrayed's section)
  5. Bad (25, with Empty's section)
  6. Scared (20)
- Produces: `method.md`, the spec's "What it is" and "Evidence" sections plus the section format below, which every researcher gets verbatim.
- Produces: `check.py <stage>`, where stage is `survey`, `shares`, or `final`.

Each word's section, exactly:

```markdown
## Label
Core › Middle › Label · definition (and the second place, for Betrayed and Empty)

**Evidence:** <measured use | surveys and experiments | rating datasets | reference writing | journalism and commentary | none found>

### Sent for it
| Emoji | Version | How reliably it means this | How often it's sent for this | Also sent for | Ages and places | Sources (dated) |

### Sent together
(a combination that reliably means this word, with sources, or "None found.")

### By age
(each difference with its source's own band and country, or "No age data.")

### Notes
(disagreements, both sides dated; broad core-level evidence; other languages and regions; anecdotes)
```

- [ ] **Step 1: Write `check.py`** so that `final` fails unless `docs/emoji-use-research.md` has exactly 160 `## ` sections whose labels match `words.json`; each has the Evidence line with one of the six values and all four `###` headings; every Sent for it row has a version and at least one source; every age row names a band and a source; every source name links a file in `docs/reference/` that exists and is listed in `docs/reference/README.md`. It also prints (not fails) words whose top emoji rests only on reference writing or journalism. `survey` fails on any line of `sources.md` holding a current pick's emoji and its word (read from `src/data/feelings.json` and the locale, by the check only). `shares` runs the `final` rules on `$R/sections/*.md` and checks each share has its words.
- [ ] **Step 2: Run `python3 $R/check.py final`.** Expected: FAIL, no research document.
- [ ] **Step 3: Write `words.json`, the six shares, and `method.md`** from `src/data/wheels/core.json` and `src/data/locales/en.json`.
- [ ] **Step 4: Check the shares:** `python3 -c` count shows 30, 29, 26, 30, 25, 20 (160), and `grep -c emoji $R/words.json` is 0.

### Task 2: Source survey

**Files:**
- Create: `$R/sources.md`, `$R/datasets/` (downloads), `docs/reference/<source>.md` for each new source kept
- Modify: `docs/reference/README.md`, `README.md` (Credits)

**Interfaces:**
- Consumes: `method.md`.
- Produces: `sources.md`, one entry per source: name, its note's file name, kind (one of the five), what it measured and how, sample (size, ages, country, platform, dates), the emoji or feelings it covers, how to get at it (link; dataset file in `$R/datasets/`), and limits. Existing sources (EmoTag1200, LEED, Emoji-Dis, the Multidimensional Lexicon of Emojis, Emojipedia, Dictionary.com, Unicode CLDR) are entries too, using their existing notes.

- [ ] **Step 1: Dispatch the survey agent** (general-purpose) with `method.md` and this task's Produces. It may read `docs/reference/*.md` and the web, download released datasets into `$R/datasets/`, and must not open `docs/superpowers/`, `src/data/`, `docs/ROADMAP.md`, `docs/content-review.md`, or git history. It never names a feelings-wheel word beside an emoji in `sources.md`. It writes a note for each new source it keeps, in the style of the existing notes (what it is, who made it, where it lives, what we take from it), and adds it to both Credits lists.
- [ ] **Step 2: Run `python3 $R/check.py survey`.** Expected: PASS. A flagged line is reworded and the check run again.
- [ ] **Step 3: Read `sources.md`** for coverage: at least one measured-use or survey source with age bands, or a plain statement that none was found. If none, tell Lucas before Task 3, since every "By age" would say "No age data."
- [ ] **Step 4: Commit** the new notes and credits: `git commit -m "Reference: sources for how people use emoji"`.

### Task 3: Word research

**Files:**
- Create: `$R/sections/share-1.md` … `share-6.md`

**Interfaces:**
- Consumes: `method.md`, `sources.md`, `$R/datasets/`, one share each.
- Produces: one file per share, its words' sections in wheel order, in `method.md`'s format; any source added beyond `sources.md` is appended there with a new note in `docs/reference/` and both credits.

- [ ] **Step 1: Dispatch six researchers in parallel,** one share each, cold: they read only `$R/method.md`, `$R/sources.md`, `$R/datasets/`, their share, and the web; nothing else in the repo.
- [ ] **Step 2: Run `python3 $R/check.py shares`.** Expected: PASS for all six. A failing share goes back to its researcher with the check's output.

### Task 4: Assemble and check citations

**Files:**
- Create: `docs/emoji-use-research.md`
- Modify: any section the citation check corrects; `docs/reference/` notes it corrects

**Interfaces:**
- Consumes: the six share files.
- Produces: the research document: a short opening (what it is, the method in a few lines linking the spec, the evidence kinds, and the citation check's counts), then the 160 sections in wheel order.

- [ ] **Step 1: Assemble** the share files in order under the opening.
- [ ] **Step 2: Dispatch the citation checker** (general-purpose, fresh): open every citation behind an age claim, every measured-use or survey citation, and one in five of the rest (at least one per word with an emoji), and report each as confirmed, mismatch, or unreachable, with the claim and what the source says.
- [ ] **Step 3: Fix each mismatch** (correct it, or remove the claim and adjust the word's Evidence line), and put the counts checked, confirmed, and changed in the opening.
- [ ] **Step 4: Run `python3 $R/check.py final`.** Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Emoji use research: how people send emoji for every word on the wheel"`. Don't push.
- [ ] **Step 6: Hand it to Lucas** with the words where use and today's pick differ most, read from the record against `src/data/feelings.json`, as the start of the decisions.
