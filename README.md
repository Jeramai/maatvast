# Maatvast

A rap flow trainer for Dutch. Maatvast plays a beat, listens to your voice (or your taps) and scores every syllable against the 16th-note grid: hit, early, late or off.

The app is in Dutch and built for Android. iOS should build, but is not tested.

## What is in it

- **Levels 1 and 2:** beat feel and pocket drills, from clapping on 2 and 4 to sixteenth notes and double time.
- **Level 3:** rhymes. Rijmsprint (find as many rhymes as you can in 60 seconds), a rhyme map for your own lines, and Rijmbaan, a silent rhyme and timing game.
- **Level 4:** flow patterns. Write lines that fit a pattern, rap them, switch between two patterns, and land ad-libs in the gaps.
- **Level 5:** breath ladder, for longer runs without a pause.
- **Level 6:** verse studio for your own songs.
- **Words:** long-press any word for its meaning; new words come back in a review.

Every take is saved with a per-bar grid of your timing, and voice takes can be played back over the beat. A short check measures the delay of your headphones and screen before the first take.

## Run it

Requires [Bun](https://bun.sh), Node and the Android SDK.

```bash
bun install
bunx expo run:android
```

Release APK:

```bash
bunx expo prebuild -p android
cd android && ./gradlew assembleRelease
```

## Checks

```bash
bun test
bunx tsc --noEmit
bunx expo lint
bunx expo-doctor
```

## Word data

`src/data/words-nl.json` and `src/data/meanings-nl.json` are generated. To rebuild them, download the sources listed in [LICENSE-DATA.md](LICENSE-DATA.md) and run:

```bash
bun scripts/build-words.ts nl_50k.txt wordlist.txt nl-extract.jsonl.gz
bun scripts/build-meanings.ts nl-extract.jsonl.gz
```

## License

Code: [MIT](LICENSE). Word data: [CC BY-SA 4.0](LICENSE-DATA.md).
