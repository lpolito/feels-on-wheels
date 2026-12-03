# EmoTag1200: which emotions people link to an emoji

The second evidence the [emoji wheel](../superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-design.md) uses for what an emoji reads as (its rules are in [src/data/README.md](../../src/data/README.md#the-emoji-wheel)).

## What it is

- Abu Awal Md Shoeb and Gerard de Melo, "EmoTag1200: Understanding the Association between Emojis and Emotions", *Proceedings of EMNLP 2020*. [aclanthology.org/2020.emnlp-main.720](https://aclanthology.org/2020.emnlp-main.720); data at [github.com/abushoeb/emotag](https://github.com/abushoeb/emotag). Read on 2026-12-03.
- **What it is:** 150 popular emoji, each rated by several people for how strongly it goes with each of Plutchik's eight emotions (anger, anticipation, disgust, fear, joy, sadness, surprise, trust), scored 0 to 1.
- **Weaknesses:** eight broad emotions, not the wheel's words; "association" is broad (a gift goes with joy); many newer faces (🥰, 🥺, 🥹) aren't in it; raters' platforms aren't stated.

## Usage terms

The data is under the MIT License; the authors ask that work using it cite the paper. The app doesn't ship or read it: it was read while choosing the emoji, so it's credited here and in the README's Credits.

## Takeaways for this project

1. **It confirms the cores' faces:** 😠, 😢, 😨 and the smiling faces each go strongly with one emotion.
2. **It shows why Bad is hard:** the faces that fit Bad, like 😣, go with disgust, sadness and fear about equally, which suits a catch-all core.
