# Unicode CLDR emoji annotations: what each emoji is called

The first evidence the [emoji wheel](../superpowers/specs/2026-12-03-feels-on-wheels-emoji-wheel-design.md) uses for what an emoji reads as (its rules are in [src/data/README.md](../../src/data/README.md#the-emoji-wheel)).

## What it is

- Unicode Consortium, Common Locale Data Repository (CLDR), English emoji annotations: `common/annotations/en.xml` in [github.com/unicode-org/cldr](https://github.com/unicode-org/cldr). Read on 2026-12-03.
- **What it is:** for each emoji, its short name (the one screen readers speak, such as "relieved face") and a list of keywords that phones' emoji pickers search by.
- **Weaknesses:** the keywords are chosen by CLDR's contributors, not measured from how people use an emoji; a name can lag its use (😌's name is "relieved face", but its keywords are calm, peace and zen), and some keywords are about the picture, not a feeling.

## Usage terms

Unicode License v3: free to use, copy and change, with its copyright notice kept in copies of the data. The app doesn't ship or read the annotations: they were read while choosing the emoji, so they're credited here and in the README's Credits.

## Takeaways for this project

1. **A name or keyword that is the feeling's word is strong evidence** (😞's name is "disappointed face"; 😒's keywords include jealous).
2. **The spoken name is often wrong for the wheel** ("star-struck" for Excited), which is why every emoji on the wheel is spoken as its feeling's word instead.
