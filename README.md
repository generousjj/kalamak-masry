# Kalamak · كلامك

A fast, offline-first **Egyptian Arabic (Masry)** dictionary and flashcard PWA inspired by Pleco — works offline on your phone's Home Screen. Only the optional sentence translator needs a connection.

## Highlights
- **8,800+ entries** across **59 thematic topics** (`00 Everyday Essentials` through `58 Everyday Spoken & Slang`): the 4,517-entry base deck plus curated Masry additions cross-checked against Egyptian Arabic sources
- **Native audio for all 4,517 base-deck entries** with normal and **0.72× slow replay**
- **Instant multi-script search** across Arabic (with or without vowels/hamza variants), Franco-Arabic (`3ayesh`, `7ayah`), simple phonetics, and English
- **Pronunciation style toggle** — switch live between **Franco / Arabizi**, **Simple**, and **ECAV linguistic** notation
- **Verb pattern & grammar decoding** (`[1h2]` → *Form I · Hollow*, `[7s1]` → *Form VII · Sound*, `[coll.]` → *Collective*)
- **Tap-a-word popup lookup** inside phrases and example sentences
- **Built-in SM-2 spaced repetition flashcards** with streaks, custom word lists, and bookmarks stored locally in IndexedDB (plus one-tap JSON backup/import)
- **Offline Audio Pack** — cache all 4,517 clips (~56 MB) directly on your device for airplane/subway use

## Local Development
```bash
npm install
npm run dev
```

## Deploy (Free, Zero Backend)
- **GitHub Pages:** push to `main`, enable **Settings → Pages → Source: GitHub Actions**. The included `.github/workflows/deploy.yml` builds and publishes automatically.
- **Vercel:** import this repository in Vercel (framework: Vite, output: `dist`, no env vars needed).

## Regenerating the Data
The dictionary JSON and audio clips were compiled from the Anki `.apkg` using `scripts/parse_apkg.py`:
```bash
python3 scripts/parse_apkg.py /path/to/Misr_words_Egyptian.apkg ./public
```

## Credits & Attribution
Dictionary entries, romanizations, topic categories, and audio recordings originate from the community-shared AnkiWeb deck **[Misr words Egyptian](https://ankiweb.net/shared/info/2079748341)** (based on ECAV — Egyptian Colloquial Arabic Vocabulary — and core 3amiya vocabulary). Full credit to the original authors and voice contributors.

Entries in `src/data/masryCore.ts` are curated additions cross-checked against, and in part drawn from, [Wiktionary](https://en.wiktionary.org/wiki/Category:Egyptian_Arabic_lemmas)'s Egyptian Arabic entries (CC BY-SA 4.0, via [kaikki.org](https://kaikki.org)), with usage evidence from [ArzEn-MultiGenre](https://doi.org/10.17632/6k97jty9xg.3) (Rania Al-Sabbagh, CC BY 4.0), the [Egyptian Arabic Wikipedia corpus](https://github.com/motazsaad/egy-arb-dialect-id) (Motaz Saad, CC BY-SA 4.0) and [wordfreq](https://pypi.org/project/wordfreq/). Words those sources did not cover were looked up in [Lisaan Masry](https://www.lisaanmasry.org/) (© 2007-2020 Mike Green) or checked against dialectal lines in [FineWeb2 Egyptian Arabic](https://huggingface.co/datasets/Omartificial-Intelligence-Space/FineWeb2-Egyptian-Arabic) (ODC-By). A set of everyday words and phrases was also filled in using Lisaan Masry as a guide, with romanization and English wording written for this app; its terms allow attributed extracts for strictly non-commercial use only, so rows with evidence `l` must be removed or licensed before any commercial use. Each row records which sources support it.

Read Aloud checks pronunciation in the browser with OpenAI's [Whisper](https://github.com/openai/whisper) tiny model, as [converted for ONNX](https://huggingface.co/onnx-community/whisper-tiny) and run by [Transformers.js](https://github.com/huggingface/transformers.js). It is downloaded from Hugging Face once, on request; recordings never leave the device.

## Planned

- Computer-generated Egyptian voice clips, labelled as such, for the ~2,200 words without recordings. Start with 10 samples for review.
