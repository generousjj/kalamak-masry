# Masry translator

A small Cloudflare Worker that translates between English and Egyptian Arabic with an open model on Workers AI. The app and the test page look up matching dictionary entries and real Egyptian lines first and send them along with the text. The app's side is `src/lib/translate.ts`.

- `src/index.js`: the translator. It holds no keys and stores nothing.
- `public/`: the test page and its data. `engine.js` is the test page's copy of the app's dictionary and search code, made by `page/build.sh`.
- `public/lines.json`: a selection of short lines from [ArzEn-MultiGenre](https://doi.org/10.17632/6k97jty9xg.3) by Rania Al-Sabbagh (CC BY 4.0), with invisible formatting characters removed.

## Set up

In the Cloudflare dashboard: **Workers & Pages** → **Create application** → **GitHub** → choose this repository, set the following, then **Save and Deploy**:

- Project name: `kalamak-translate`
- Root directory: `translator`
- Deploy command: `npx wrangler deploy`
- Build command: empty

The Workers Free plan includes 10,000 neurons of AI a day. When they run out, translation stops until 00:00 UTC.
