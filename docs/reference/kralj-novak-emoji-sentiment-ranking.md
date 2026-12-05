# Emoji Sentiment Ranking: how pleasant the tweets are that carry an emoji

Evidence for the emoji use research: whether people send an emoji in pleasant, neutral, or unpleasant messages, counted in real tweets.

## What it is

- Petra Kralj Novak, Jasmina Smailović, Borut Sluban, and Igor Mozetič, "Sentiment of Emojis", *PLOS ONE* 10(12): e0144296 (2015). [doi.org/10.1371/journal.pone.0144296](https://doi.org/10.1371/journal.pone.0144296); data, Emoji Sentiment Ranking 1.0, at [CLARIN.SI](http://hdl.handle.net/11356/1048), and browsable at [kt.ijs.si/data/Emoji_sentiment_ranking](https://kt.ijs.si/data/Emoji_sentiment_ranking/). Read on 2026-12-05.
- **What it is:** about 1.6 million tweets in 13 European languages, posted from April 2013 to February 2015, each labeled negative, neutral, or positive by native speakers (83 in all). About 70,000 of them held emoji. For each of the 751 emoji seen at least 55 times, it counts how often the emoji appeared in negative, neutral, and positive tweets, and gives a score from -1 to +1. The download also holds a June 2015 snapshot of [Emojitracker](emojitracker.md)'s Twitter counts.
- **Weaknesses:** it records only whether a tweet was pleasant or not, never which feeling; English is about 6% of the tweets, and the ranking pools all 13 languages; tweets from 2013 to 2015, before most of today's newer faces existed; the label is an annotator's reading of the whole tweet, not what the sender meant by the emoji.

## Usage terms

The data is under CC BY-SA 4.0, and the authors ask that work using it cite the paper. The app doesn't ship or read it: it was read for the emoji use research, so it's credited here and in the README's Credits.

## Takeaways for this project

1. **Real messages, with counts.** It shows how often an emoji turns up in unpleasant tweets as well as pleasant ones, which says how reliably it signals one side or the other.
2. **It can't tell feelings of the same sign apart.** Two unpleasant feelings look the same here, so it backs a core at most, never a narrower word.
