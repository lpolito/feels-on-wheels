# Emoji-Dis: how strongly faces show each of 13 emotions

Evidence the [emoji wheel](../superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-design.md) uses for which emotions people link to an emoji (its rules are in [src/data/README.md](../../src/data/README.md#the-emoji-wheel)).

## What it is

- Pilar Ferré, Juan Haro, Miguel Ángel Pérez-Sánchez, and José Antonio Hinojosa, "Emoji-Dis: A dataset of emojis characterised in 13 discrete emotions", *Scientific Data* 12:1313 (2025). [doi.org/10.1038/s41597-025-05682-6](https://doi.org/10.1038/s41597-025-05682-6) ([PMC12307614](https://pmc.ncbi.nlm.nih.gov/articles/PMC12307614/)); data at [OSF](https://doi.org/10.17605/OSF.IO/WV7UB). Read on 2026-12-03.
- **What it is:** 112 face emoji, each rated from 1 (not at all) to 5 (extremely) on 13 emotions by 763 Spanish speakers. Besides the usual unpleasant emotions, it rates pleasant ones separately, among them awe, amusement, relief, and serenity.
- **Weaknesses:** faces only, so no hearts, hands, or objects; Spanish speakers, mostly students; ratings of an emoji seen alone.

## Usage terms

The article is under CC BY-NC-ND 4.0; the data's terms aren't stated in the article. The app doesn't ship or read it: it was read while choosing the emoji, so it's credited here and in the README's Credits.

## Takeaways for this project

1. **It tells pleasant faces apart.** Where EmoTag1200 has one "joy", Emoji-Dis separates emotions close to the wheel's own happy words (Awe, Amused, Relieved, Calm), so it can show which smiling face goes with which.
