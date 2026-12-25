# Artpulse

Static site (plain HTML/CSS/JS, no build, no dependencies) for Asociația Artpulse, a cultural NGO in Bucharest. Hosted on GitHub Pages from `main` / root: a push to `main` changes the public site.

- Content lives in `data/events.json` (calendar) and `data/site.json` (organisation, texts, artists, partners, links). Change content there, not in the HTML, when a field exists for it.
- `js/art.js` draws the poster art and the "pulse" line from the theme's `motif`, always the same for the same event id, plus the share picture (1200 x 630). `eveniment.html?id=<event id>` is the page of one event.
- English is `?lang=en` on the same pages. `data/en.json` maps each exact Romanian text (interface and content) to its English one; `t()` in `js/utils.js` and `translate()` in `js/site-shell.js` apply it. A text without a pair shows in Romanian, so after changing any Romanian text, add its new pair and remove the old one. Texts with values are written `t("{n} apariții în calendar", { n })`. Editors translate content in the "Engleză" tab of `/admin/`.
- `calendar.ics`, `calendar.en.ics`, `sitemap.xml`, `404.html` and `e/` are generated (`generatedFiles` in `js/utils.js`): never edit them. `/admin/` writes them when it publishes; after editing `data/` by hand run `node tools/build.mjs`. Only `/admin/` draws the pictures `e/<id>.jpg` and `e/<id>.en.jpg`.
- Features that wait for content are off in `data/site.json`: `announcement`, `campaign`, `features.privacyPage`, `links.newsletter`. They are switched from the "Pagini & Funcții" tab in `/admin/`.
- `org.siteUrl` is used by the share pages, the feed and the sitemap: change it, then run the build, if the domain changes. Event ids are public links: do not rename them.
- `/admin/` publishes everything as one commit through the GitHub Git Data API.
- Fonts are local (`css/fonts.css`). `icons.woff2` holds only the icons listed there: a new icon needs a new file.
- `js/site-shell.js` loads the data and renders the header, footer and theme on every public page. `js/calendar-widget.js` is the calendar, `js/themes.js` the pastel themes, `admin/` the editing panel.
- `js/decor.js` + `css/decor.css` are the playful drawings in the empty spaces (corner, frieze, side margins), loaded last by `loadDecor()` in the shell. One drawing per theme id in `CORNER`, `FRIEZE`, `small` and `THEME_PIECE`: a new theme needs all four. The corner drawings are stained glass windows built with `glass()` (one `pane` = one note, see `PANE`); they are cropped at the top when the headline is tall, and the headline block covers what is under y = 280. `data-a` on a shape names its action in `ACT`; sounds are short recordings in `assets/sounds/`, fetched per theme (`NEEDS`) when the pointer first reaches a drawing; the snow is made with a local text-to-sound model, everything else is recorded, nothing is made in code. `VOLUME` sets the overall level; files are equally loud, start within 10 ms (the sung ones swell in) and need no compressor. A new sound needs a free licence and a line in `assets/sounds/CREDITS.txt` (the CC BY ones require the footer link to it). Put `data-a` on a wrapper around an animated (`d-*`) shape when the action uses `scale` or `rotate`: browsers do not repaint those on an element whose transform is animated.
- The next upcoming event with `"major": true` picks the site theme. An event's `theme` must be an id from `js/themes.js`.
- `/admin/` publishes straight to GitHub, so the remote can be ahead of this folder: check `git fetch` + `git status` before editing `data/`.
- Admin drafts live in the browser's localStorage and show with `?draft=1`. The draft keys are defined in both `admin/admin.js` and `js/site-shell.js`: keep them the same.
- Pages load JSON with `fetch`, so they need a local server; opening the files directly does not work.
- `js/utils.js` holds the pure helpers used by the site and `/admin/`. Anything from the JSON files goes through `esc` before `innerHTML`, and through `safeUrl` / `setLink` before a link.
- Run `node tests/check.mjs` after changing data, themes or helpers.
- Visual rules (colours, type, spacing, voice) are in `DESIGN.md`.
- The museum (Muzeul Municipiului București, Casa Filipescu-Cesianu) is only a collaborator that hosts events. Never present its address, links or contacts as the association's own.
- Values such as the IBAN, phone, `#...-placeholder` links and photos are placeholders. Never invent real ones or present them as real; ask Octavian.
- Never put a GitHub token in the repo.

## Personal conventions

- Claude doesn't commit by default (side sessions and worktrees included) and doesn't offer to. When work is ready, give the user the commit message; the user commits, and Claude may check the result with read-only git (`git log`, `git show`, `git status`). Only when the user explicitly asks Claude to commit does Claude make that commit. Never push or merge. No `Co-Authored-By` or any Claude attribution in messages.
- Commit messages: `feat(<area>): ...`, `fix(<area>): ...`. Branches: `<area>/<feature>`, PRs into `main`.
- Claude may create and switch branches itself, from up-to-date `main`. Branches are broad and long-lived (several features/phases), not one per feature: the user commits on them at each milestone and merges rarely. Claude never merges; suggest a merge into `main` only at a real milestone (a coherent set of features done and verified), not after every feature.
- Planning stays out of the repo: per-feature plans go in `docs/claude-plans/` (gitignored), starting from `00-overview.md`. Update them as work happens (status, decisions, deviations).
- Documentation that helps a reader of the code goes IN the repo, under `docs/`: diagrams (Mermaid preferred, renders on GitHub), architecture notes, data models. Every few features, propose a new or updated diagram/doc when the structure changed.
- Keep `CLAUDE.md` files current as the code changes.
- Before handing a feature over for testing, run it end-to-end in the real site and click through it. Then list the exact steps the user must run.
- Tests and test data never touch the user's real data/files. Never press Publish in `/admin/` as a test.
- Everything user-facing on the site and in `/admin/` is Romanian, with diacritics. New code comments are English.
