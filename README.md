# Deutsch Schritt für Schritt

Interactive German learning platform (A1–C1). Learners choose Arabic, English or German as interface language.
Static site: plain HTML/CSS/JavaScript modules, no build step, no backend.

## Run locally

    python3 -m http.server 8765

Then open http://localhost:8765 (a web server is needed; opening index.html as a file does not work).

## Deploy

Upload the contents of this folder to any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages).
No build command, publish directory = this folder. Routing uses `#/…`, so no rewrite rules are needed.
The service worker (offline mode, installable app) needs HTTPS, which these hosts provide.

## Public pages and blog (since v64)
Everything search engines see is plain HTML, built from text files:

- `node tools/web/bauen.mjs` builds `/`, `/en/`, `/ar/`, `/de/…`, the blog, `404.html`, `robots.txt` and the sitemaps. Commit the result. `index.html` is generated too: change `tools/web/app-huelle.html` instead.
- `python3 tools/web/pruefen.py` checks the texts, `python3 tools/web/bericht.py` checks the built pages (titles, links, hreflang, alt texts, structured data).
- **Add an article:** create `tools/web/blog/MM-DD.txt` (topics for all 366 days are in `plan.txt`, the format is in `REDAKTION.md`), add a picture line to `bilder.txt`, run the three commands. Calendar, search, categories, related articles and sitemap update by themselves. An article for 02-29 works like any other.
- **Settings:** `tools/web/einstellungen.json` holds the contact e-mail, the Search Console code and the GA4 ID. Empty means off.
- `stand.json` remembers when each page last changed (used for `lastmod`). Keep it in the repository.
- `js/oeffentlich.js` and `css/oeffentlich.css` belong to the public pages; the learning platform only loads when someone is signed in or opens a `#/…` address.

## Languages (Arabic · English · German)

Learners choose the interface language on first visit (and later via the language button in the header or in "My profile"):
- **العربية** – menus, instructions and feedback in Arabic, full right-to-left layout; translations of words and sentences in Arabic.
- **English** – menus, instructions and feedback in English; translations in English.
- **Deutsch** – everything in German; translations in Arabic (as before).

How it works:
- `js/i18n.js` translates the interface in the page (texts, aria-labels, titles, dialogs). German learning content is never translated: anything inside an element with `lang="de"` stays German.
- `js/locales.js` holds all interface texts as `[German, Arabic, English]`. `{}` = any text, `{n}` = a number; in the translation `{1}`, `{2}` refer to them. To add a language, add a column and register it in `SPRACHEN` in `js/i18n.js`.
- Lesson files carry `"en"` next to every `"ar"` (vocabulary, example sentences, dialogue lines, typical-mistake boxes) and `"hilfenEn"` next to `"hilfen"` (word help in reading texts). In the English version these replace the Arabic; if an `"en"` is missing, the Arabic is shown.
- Grammar explanations, rules and task instructions inside the lessons are still written in German (they are content, not interface).

## Add a lesson (no code change)

1. Put a new file in `content/<level>/`, e.g. `content/a1/lektion-03.json` (same structure as lesson 1).
2. Set its path in `content/index.json` under `"datei"`.

Level-wide training, all five games, tests, spaced repetition and offline caching pick it up automatically.
After changing files on a live site, raise `VERSION` in `sw.js` so installed apps refresh quickly.

## Source labels and review view

Every content item carries `"quelle": "material"` or `"quelle": "generiert"`. Learners never see this.
Open `#/admin` (not linked in the navigation) to filter generated items, read them and tick them off as reviewed.
When you deliver your own text for a generated item, replace it in the lesson file and set `"quelle": "material"`.

## Structure

- `content/` – all learning content (index, lessons, placement test, pronunciation pitfalls)
- `js/storage.js` – progress storage (localStorage adapter, replaceable by an API; JSON export/import)
- `js/check.js` – answer checking and normalisation
- `js/exercise.js` – exercise engine (9 exercise types, feedback, boss fight)
- `js/gen.js` – exercises generated from vocabulary data
- `js/views/` – pages, `js/games/` – the five games

## Assumptions

- Vanilla JavaScript instead of TypeScript/React: no toolchain, deployable anywhere, small and fast on phones.
- Lesson texts, dialogues and exercises are written for this platform. They follow the lesson themes,
  grammar progression and core vocabulary of the course material, but do not copy its texts
  (the books are copyrighted and may not be republished online).
- "Fast richtig" answers count as half a point; open writing/speaking tasks are self-assessed.
- Audio: recordings in `content/audio/` first, then the in-browser voice model, then the browser's German voice.

## Open points

- A1 (lessons 1–8), A2 (lessons 1–10), B1 (lessons 1–12), B2 (lessons 1–12) and C1 (lessons 1–12) are complete. B2 and C1 are entirely generated (no source material) and have not been reviewed by a native speaker.
- Design: six themes (Smaragd, Marine, Bordeaux, Sand, Nacht, Mitternacht) in `js/themes.js` + the "Designs (Themes)" block in `css/app.css`; switch via the palette button in the header or in the profile. Avatars are original SVG portraits in `js/avatars.js`; all icons are own line icons in `js/icons.js`. The five pictures in `bilder/` (front page and sign-in) were generated with Higgsfield.
- Audio (v63): A1 and A2 use new ElevenLabs recordings (model `eleven_v4`, voices in `tools/stimmen-elevenlabs.json`); recordings from before v63 are unchanged, and the other new recordings (mainly B1–C1) come from Supertonic 3, generated offline without running cost. Which voice and speed each kind of content gets is defined in `js/sprechplan.js` (`STUDIO_NIVEAUS`, `TEMPO_NIVEAU`, `ERZAEHLER`, `FIGUREN`, `TEMPO_MIN`). A voice id such as `M5e` is the ElevenLabs version of `M5`; if a clip is missing, `js/neuro.js` falls back to `M5`. The player is `js/hoerleiste.js`.
- New recordings after a text change: `node tools/audio-studio.mjs ../inhalt-klar ../audio-klar --raten 1 --nur a1,a2,b1,b2,c1 --ohne vorhanden.json` creates only what is missing (`--ohne` = JSON list of keys that are already published); then `SITE_SECRET=… python3 tools/tresor.py ergaenzen ../audio-klar` adds them without touching existing recordings. Without SITE_SECRET (v74): `OEFFENTLICH=<value from https://deutsch-pay.zaidelkarim7.workers.dev/aufnahmen-schluessel> python3 tools/tresor.py nachtragen ../audio-klar` encrypts new recordings so that only the worker can open them. Never put `audio-klar` or `inhalt-klar` into the published folder.
- Progress is stored per device; accounts/sync would need a backend adapter.

## Front page and accounts

- Visitors who are not signed in see the public front page (`#/`), with sign-in (`#/anmelden`) and sign-up (`#/registrieren`). All other routes redirect to sign-in.
- There is no server. Accounts live in the browser's localStorage on that device (`js/auth.js`): passwords are stored only as salted PBKDF2-SHA-256 hashes, and each account has its own progress. Accounts do not sync between devices and there is no e-mail password reset.
- This protects progress from other people using the same device; it is not server-grade security. To get real accounts, replace the functions in `js/auth.js` with calls to a backend.
- "Ohne Konto ausprobieren" in the footer opens guest mode; guest progress moves into the first account created.
