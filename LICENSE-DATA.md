# Data license

The code in this repository is MIT licensed (see `LICENSE`). Two generated data
files are not: they are derived from the sources below and are licensed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

| File | Built by | Contents |
| --- | --- | --- |
| `src/data/words-nl.json` | `scripts/build-words.ts` | Dutch words by frequency, with pronunciation |
| `src/data/meanings-nl.json` | `scripts/build-meanings.ts` | Short English meanings of those words |

## Sources

- **FrequencyWords** by Hermit Dave, https://github.com/hermitdave/FrequencyWords
  (`nl_50k.txt`, from OpenSubtitles). Content licensed under CC BY-SA 4.0.
- **OpenTaal word list** by OpenTaal, https://github.com/OpenTaal/opentaal-wordlist,
  used to keep only valid Dutch words. Used under CC BY 3.0
  (also available under the Revised BSD License).
- **Wiktionary**, via the Dutch extract at https://kaikki.org/dictionary/Dutch/
  (wiktextract by Tatu Ylonen). Pronunciations and meanings from Wiktionary
  contributors, licensed under CC BY-SA 4.0 and GFDL.

The data files were changed: words were filtered, pronunciations converted to
rhyme keys, and meanings shortened.
