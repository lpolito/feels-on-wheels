# DeepMoji: which emoji people put on the same kinds of sentences

Evidence for the emoji use research: which emoji English-language tweets use interchangeably, learned from over a billion of them.

## What it is

- Bjarke Felbo, Alan Mislove, Anders Søgaard, Iyad Rahwan, and Sune Lehmann, "Using millions of emoji occurrences to learn any-domain representations for detecting sentiment, emotion and sarcasm", *Proceedings of EMNLP 2017*. [aclanthology.org/D17-1169](https://aclanthology.org/D17-1169/) ([arXiv](https://arxiv.org/abs/1708.00524)); model and code at [github.com/bfelbo/DeepMoji](https://github.com/bfelbo/DeepMoji). Read on 2026-12-05.
- **What it is:** a model trained to guess which of 64 common emoji an English tweet held, from 1.2 billion tweets posted from January 2013 to June 2017. From the model's guesses, the paper groups the 64 emoji by how alike the sentences are that they go on (its Figure 3): broad pleasant and unpleasant families, split into finer groups.
- **Weaknesses:** only 64 emoji; the groups come from a model's guesses, not from counts people can check; English tweets without links, from one platform; it says which emoji go on similar text, not which feeling a sender meant.

## Usage terms

The code and model are under the MIT License. The app doesn't ship or read them: the paper was read for the emoji use research, so it's credited here and in the README's Credits.

## Takeaways for this project

1. **Which emoji people treat as near-synonyms.** Two emoji in the same small group are sent on the same kinds of sentences, so neither one alone pins down a narrow feeling.
2. **Only the popular emoji.** Anything outside the 64 gets no evidence here.
