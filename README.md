# Kalamak · كلامك

A fast, offline-first **Egyptian Arabic (Masry)** dictionary and flashcard PWA inspired by Pleco — zero backend required, works offline on your phone's Home Screen.

## Highlights
- **4,517 entries** across **58 thematic topics** (`00 Everyday Essentials` through `57 Adjectives`)
- **100% audio coverage** with normal and **0.72× slow replay**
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
