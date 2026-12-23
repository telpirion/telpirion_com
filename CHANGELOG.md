# Changelog

All notable versions of **telpirion.com** (and its predecessor, **Shamepile Software**) are documented in this file.

### Versioning Policy

- **Major versions (`v1.0.0`–`v6.0.0`)** mark fundamental changes to the hosting platform (Static Hosting, Firebase Hosting, Google App Engine, Google Cloud Run) and/or core technology stack (AngularJS, Angular + Python, Go & Gin, Go `html/template`).
- **Pre-`telpirion.com` versions (`v0.1.0`–`v0.4.0`)** document the four *Shamepile Software* architectures (2014–2016) recovered from [Software Heritage](https://archive.softwareheritage.org/browse/snapshot/9652fed711313123377d0a63e6b264f7d94515e5/log/?origin_url=https://github.com/telpirion/shamepilesoftware) and archived on `archive/shamepilesoftware-*` branches.
- **Minor versions (`v6.1.0`–`v6.13.3`)** mark feature, content, design, and maintenance releases within the current Go + Cloud Run stack.

---

## `v6.13.3` -- 2026-12-22 *(Current)*
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **Coding Study (`/study`, `content/study/manifest.jsonl`, `llms.txt`, `skills_study_test.go`):**
  - Consolidated standalone C++ practice entries into `CPPPractice` (`19 lessons + guide`, 85-question Canvas-style study guide including the Builder pattern and optional OpenGL scene starter), regenerated `llms.txt`, and updated `/study` route tests.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.13.3`, rebuilt via Cloud Build, and redeployed Cloud Run `base-image`.

---

## `v6.13.2` -- 2026-12-22
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **Coding Study (`/study`, `content/study/manifest.jsonl`, `internal/skills.go`, `templates/study.html`, `llms.txt`, `skills_study_test.go`, `internal/skills_test.go`):**
  - Published cards for `PythonPractice` (`8 lessons + guide`, 40-question Canvas-style study guide, and 9 Tier 1 TODO stubs) and `CPPPractice` (`17 lessons + guide`, 75-question Canvas-style study guide, unified CMake/Makefile build, and 6 systems TODO stubs), and updated the "More on the way" note accordingly.
  - Marked `CMakePractice` as `Archived`.
  - Added optional `CloudShellUrl` (`https://shell.cloud.google.com/`-validated) on `StudyMetadata` and an **Open in Cloud Shell** button in `templates/study.html` for `GoPractice`, `PythonPractice`, and `CPPPractice`.
  - Regenerated `llms.txt` and added unit + HTTP route tests for the new study cards and Cloud Shell URL validation.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.13.2`, rebuilt via Cloud Build, and redeployed Cloud Run `base-image`.

---

## `v6.13.1` -- 2026-12-17
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **Coding Study (`/study`, `content/study/manifest.jsonl`, `internal/skills.go`, `templates/study.html`, `llms.txt`, `skills_study_test.go`):**
  - Updated the `GoPractice` card status from `Lessons queued` to `11 lessons + guide`, refreshed its description to cover the 10 stdlib exercises, 11 Markdown lessons, 55-question Canvas-style study guide, and isolated `prodneutral` Google Cloud Go SDK module (removing the extracted `FantasyWeb` prototype reference), and added `guideUrl` pointing to `https://telpirion.github.io/GoPractice/`.
  - Added optional `GuideUrl` (`https://`/`http://`-validated) on `StudyMetadata` and a secondary **Study Guide** button plus updated intro and "More on the way" copy in `templates/study.html`.
  - Regenerated `llms.txt` and added `/study` assertions in `skills_study_test.go`.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.13.1`, rebuilt via Cloud Build, and redeployed Cloud Run `base-image`.

---

## `v6.13.0` — 2026-12-17
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **AI Skills Catalog (`/skills`, `internal/skills.go`, `content/skills/`, `templates/skills.html`, `templates/skill.html`, `scripts/sync-skills.sh`):**
  - Added `/skills`, `/skills/:id` (plus raw `.md`), and `/skills/:id/:doc` (plus raw `.md`) with YAML frontmatter parsing via existing `gopkg.in/yaml.v2` (zero new Go dependencies), strict lowercase kebab-case ID validation, startup HTML pre-rendering with sibling `.md` link rewriting, and symlink-safe raw Markdown serving (`serveContainedMarkdownFile` with `nosniff` and weak `ETag`).
  - Adapted the catalog layout and frontmatter conventions from Daniela Petruzalek's `danicat/skills`, featuring copyable `npx skills add telpirion/skills` install commands, category filter pills, live search, and a `scripts/sync-skills.sh` helper so `telpirion.com` serves synced skills from `content/skills/` with zero runtime GitHub dependency.
  - Published the companion public [`telpirion/skills`](https://github.com/telpirion/skills) repository (Apache-2.0) with three initial skills: `code-review` (`v1.1.0`, Engineering — grounded in 2,220 public GitHub PR review comments across `GoogleCloudPlatform/`, `googleapis/`, and `android/`, including Conventional Comments, sample-repo rules, and a client-library/SDK addendum), `agent-bus` (`v1.0.0`, Workflows — scrubbed two-machine Google Drive Markdown handoff bus), and `my-brief-style` (`v1.0.0`, Writing — `<400`-word executive brief format).
- **Coding Study (`/study`, `content/study/manifest.jsonl`, `templates/study.html`):**
  - Added `/study` with language filter pills, live search, and cards for the five currently public practice repositories (`GoPractice`, `CMakePractice`, `CPPVideoGame`, `LearningADK`, `GoogleCSSI`), plus a note listing upcoming private/local practice repos queued for lesson docs and auditing.
- **Navigation, Search, Metadata & UI (`content/strings.json`, `templates/nav.html`, `static/js/catalog.js`, `static/css/my.css`, `internal/llms.go`, `llms.txt`, `sitemap.txt`):**
  - Consolidated the sidebar from 8 top-level items to a balanced 6-item menu (`Home`, `Blog`, `Work` -> Apps/Games/Projects, `Learn` -> AI Skills/Coding Study/Patents & Publications, `Resume`, `About`), guarded the `All <Title>` child link in `nav.html` with `{{ if .Link }}`, kept all existing URLs unchanged, and updated the footer copyright to `2026`.
  - Added vanilla JS filtering/copy-to-clipboard (`static/js/catalog.js`, zero inline handlers or `innerHTML`), bumped `my.css?v=4`, wired skills and study items into `POST /search` and `/llms.txt` (including `Agent Skills Repo` under Profiles & Source), and added `/skills` and `/study` to `sitemap.txt`.
  - Added unit and HTTP tests in `internal/skills_test.go` and `skills_study_test.go`.
- **Link Fix (`content/projects/old.jsonl`, `content/resume.md`):**
  - Updated the **Adaptive App Development Hub** URL to `https://developer.android.com/adaptive-apps` in both `projects/old.jsonl` and `resume.md`.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.13.0`, rebuilt via Cloud Build, and redeployed Cloud Run `base-image`.

---

## `v6.12.0` — 2026-12-17
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **Modulus v1.0 (`content/games/modulus/`, `images/modulus/`, `images/modulus-promo.jpg`, `content/games/manifest.jsonl`, `llms.txt`):**
  - Translated the unfinished 2015 *Shamepile Software* d20 prototype into a published first-person, *Wizardry*-style dungeon crawler in vanilla JavaScript (IIFE modules concatenated and minified into `static/js/game-modulus.js` via `tdewolff/minify`, zero external JS dependencies).
  - Expanded the d20-inspired rules (`01-d20.js`) to 4 classes (Fighter, Cleric, Rogue, Mage), 10 spells and skills, 4d6 drop-lowest ability rolling, XP/leveling through level 10, AC, critical hits, a preset 4-hero party (Aldric, Bram, Vex, Lyra), a custom 1–4 hero builder, and a fix for the 2015 level-1 HP calculation bug.
  - Added 3 hand-crafted 10×10 dungeon floors (*B1: The Sunken Hall*, *B2: The Ossuary*, *B3: The Archon's Sanctum*) with chests, healing fountains, unlocked-floor shortcuts, *The Bastion* town hub (inn, shrine, apothecary, guild recruitment and reordering), camp healing, front/back row aggro weighting (3:1), solo/duo non-boss HP scaling, turn-based combat with boss immunity to flee and Smoke Bomb, victory/defeat recovery, and strictly validated `localStorage` auto-saving (`modulus_save_v1`) (`02-data.js`, `03-engine.js`).
  - Built an HTML5 Canvas first-person shaded stone corridor renderer (depths 0–4 with torches, doors, stairs, chests, fountains, and boss altar), live 10×10 automap, and click-to-target combat overlay (`04-renderer.js`), wrapped in a responsive Editorial-theme UI (`modulus.html`, `modulus.css`, `05-ui.js`, `06-main.js`) with keyboard controls (`WASD`/Arrows, `E`/`Space`, `C`, `1`–`5`, `Tab`, `Esc`), inline confirmation bars, and zero `innerHTML` or browser dialogs.
  - Added custom 16-bit pixel-art `256×256` portraits for 6 monsters (Goblin Scout, Crypt Skeleton, Ochre Slime, Ironhide Orc, Ashen Wraith, Rune Golem) and the final boss (Archon Malakor), plus `512×512` `/games` promo art (`images/modulus-promo.jpg`).
  - Added `content/games/modulus/modulus.md` (with `Development history`, `Changelog`, `How to play`, `Classes and spells`, `Known issues`, and Open Game License 1.0a attribution), registered `game-modulus` in `content/games/manifest.jsonl`, updated `llms.txt`, and generated `static/{js,css,html}/game-modulus.*`.
- **Game About Pages (`0329af9`, `content/games/*/*.md`):**
  - Added Git-grounded `Development history` and reverse-chronological `Changelog` sections to `conway.md`, `marauders.md`, `snake.md`, `vikings.md` (restoring 2012 `v2.0`–`v5.3` notes from `5885dde`), and `yahtzy.md`, and cleaned up outdated `Known issues` entries in `marauders.md` and `snake.md`.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.12.0`, rebuilt via Cloud Build, and redeployed Cloud Run `base-image`.

---

## `v6.11.0` — 2026-12-17
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **Yahtzy Bug Fixes & Rules Engine (`content/games/yahtzy/src/utilities.js`, `game.js`):**
  - Fixed Small Straight false positives (replacing `SMSTRAIGHT_PATTERN` with a consecutive unique-face run check), enforced strict `[3, 2]` Full House validation, rejected unrolled/invalid (`0`) dice from scoring, eliminated in-place dice mutation, and added `Chance` directly to `validateRoll`.
  - Corrected the upper-section bonus from `+75` to standard `+35` at `>= 63`, locked scored categories (`closed`), enforced single active selection, added per-turn `hasRolled` and read-only `rolls`/`turns` guards, matched the opponent count to 3 (down from 4), and separated `playOpponentsTurn()` from a pure, bounds-checked `getOpponentsScore()`.
- **Yahtzy Expected-Value AI (`content/games/yahtzy/src/robot.js`, `game.js`):**
  - Replaced the single-roll random-sum `Robot` with a full 13-turn, up-to-3-roll AI backed by lazily precomputed 252-state / 462-kept-subset exact transition tables using `utilities.scoreRoll`, tracking all 13 categories and the `+35` upper bonus with early stop on holding all 5 dice.
  - Added three selectable difficulty tiers (`easy`, `medium` default, `hard` exact 2-reroll Bellman DP with category reservation values and smooth upper-bonus tracking) and support for `0–3` opponents.
- **Yahtzy Editorial UI & Promo Art (`content/games/yahtzy/`, `templates/game.html`, `images/yahtzy-promo.jpg`, `content/games/manifest.jsonl`):**
  - Removed the legacy jQuery 3.3.1 CDN dependency, `innerHTML`/`.html()`, `alert()`, and broken `Assets/Die_1.png` SVG resets in favor of vanilla JS with `createElementNS`, `textContent`, and `replaceChildren()`.
  - Rebuilt the interface in a responsive two-column CSS Grid matching the site's `Open Sans` / `Roboto Slab` Editorial palette, with a slate dice tray, animated SVG dice buttons with `HELD` badges, live scorecard previews, `0/63` upper-bonus progress bar, side-by-side `You | P2 | P3 | P4` scorecard, ranked live standings, per-turn AI recap, winner summary card, keyboard shortcuts (`R`, `1–5`, `Enter`, double-click), and an inline mid-game confirmation bar for settings changes.
  - Added new `512×512` Yahtzy tabletop promo art (`images/yahtzy-promo.jpg`, replacing `images/yahtzy-promo.png`), updated `yahtzy.md`, resized the game iframe wrapper in `templates/game.html` (`840px`) with `?v=4` cache busting to remove the desktop double scrollbar, and regenerated `static/{js,css,html}/game-yahtzy.*`.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.11.0`, rebuilt via Cloud Build, and redeployed Cloud Run `base-image`.

---

## `v6.10.1` — 2026-12-16
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **Security & Dependencies (`go.mod`, `go.sum`):** Upgraded `github.com/gomarkdown/markdown` from `v0.0.0-20250311123330-531bef5e742b` to `v0.0.0-20260724235538-61af6e1e6971` to resolve high-severity Dependabot alerts #202 (`GHSA-cv23-7vc5-jfh7` / `CVE-2026-102941`, `parser.IsSafeURL` panic on short URLs) and #187 (`GHSA-77fj-vx54-gvh7` / `CVE-2026-40890`, `SmartypantsRenderer` out-of-bounds read/panic).
- **Docs (`README.md`):** Pointed both GitHub Actions badge click-through URLs to `telpirion/telpirion_com`.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.10.1`, rebuilt via Cloud Build, and redeployed Cloud Run `base-image`.

---

## `v6.10.0` — 2026-12-15
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **`llms.txt` & Companion Markdown Endpoints (`internal/llms.go`, `main.go`, `templates/head-matter.html`):**
  - Added dynamic `GET`/`HEAD` `/llms.txt` following https://llmstxt.org/ (stays in sync with GCS-synced published posts and incoming host, excluding unpublished/future drafts).
  - Added `GET`/`HEAD` clean Markdown routes (`/about.md`, `/resume.md`, `/blog/:slug.md`, `/apps/:id/about.md`, `/games/:id/about.md`) with `text/markdown; charset=utf-8`, `X-Content-Type-Options: nosniff`, `Cache-Control`, weak `ETag` (`304`), host allow-listing, and symlink-safe path containment.
  - Added `<link rel="describedby" href="/llms.txt" />` site-wide and `<link rel="alternate" type="text/markdown" />` on Markdown-backed pages.
  - Added `-write-llms` generator flag, committed root `llms.txt` snapshot, and copied `robots.txt`, `sitemap.txt`, and `llms.txt` into the image in `Dockerfile`.
- **Custom Domain (`https://telpirion.com`) & MyHerodotus v2.0.0 Links:**
  - Updated `defaultSiteHost`, `robots.txt`, `sitemap.txt` (also adding `/games`), `README.md`, and regenerated `llms.txt` to use `https://telpirion.com` now that `telpirion.com` and `www.telpirion.com` are mapped directly to Cloud Run with managed HTTPS.
  - Updated **My Herodotus** links across `content/about.md`, `content/apps/old.jsonl`, and `content/apps/my-herodotus.md` to https://myherodotus-155166194724.us-west1.run.app/ and refreshed the app write-up for `v2.0.0` (Ancient Guides RAG with Herodotus & Pausanias, guestbook sign-in, tuned Gemma/Gemini available upon request).
- **Scheduled Blog Publishing & Part 2 Date Sync:**
  - Added automatic publish-date filtering (`post.date <= today` in `America/Los_Angeles` via embedded `time/tzdata`) and midnight-rollover reload in `startPeriodicBlogSync` so future-dated `published` posts stay hidden until their publish date arrives.
  - Synced local `content/blog/android-xr-spatial-anchors-unity.md` and `content/blog/manifest.json` date to `2026-12-15` to match `gs://telpirion-com-blog`.
- **Tests & Release:** Added unit/HTTP tests in `internal/llms_test.go` and `main_test.go`, bumped `cloudbuild.yaml` to `_VERSION: v6.10.0`, rebuilt via Cloud Build, and redeployed Cloud Run `base-image`.

---

## `v6.9.0` — 2026-12-14
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **Blog Posts:**
  - Published *Adding spatial anchors to a Unity Android XR app from first principles (Part 2)* (`content/blog/android-xr-spatial-anchors-unity.md`, slug `android-xr-spatial-anchors-unity-part-2`) with C# snippets from `SurfaceScanController.cs` and `SurfaceMeshStyler.cs`, linked to Part 1, plus an isometric cover illustration and WebP hero/thumbnail (`images/blog-android-xr-spatial-anchors.*`, `images/thumbs/blog-android-xr-spatial-anchors.webp`).
  - Published *Things I learned today: what is glTF and why should you care* (`content/blog/til-what-is-gltf.md`, slug `til-what-is-gltf`) with an isometric cover illustration and WebP thumbnail (`images/blog-til-what-is-gltf.jpg`, `images/thumbs/blog-til-what-is-gltf.webp`).
  - Updated `content/blog/manifest.json` and uploaded both posts plus the updated manifest to `gs://telpirion-com-blog`.
- **Patent Link & Game Fixes:**
  - Updated `pub-patent-2024-08` in `content/publications/old.jsonl` to link to Google Patents publication `US20260134794A1` (U.S. App. No. `19/382,522`, status: allowed).
  - Updated **Snake** (`content/games/snake/`) to end on canvas border collision, guard pre-start arrow keys, and display a visible canvas border.
  - Updated **Space Marauders** (`content/games/marauders/`) to stop the starship when no arrow key is pressed via `keyIsDown` with one-frame tap buffering, guard pre-start keys, and clear pending movement on pause/blur.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.9.0`, built via Cloud Build, and redeployed Cloud Run `base-image` with `BLOG_BUCKET=telpirion-com-blog`.

---

## `v6.8.0` — 2026-12-14
**Platform:** Google Cloud Run (Docker `golang:1.26-alpine`, Cloud Build) | **Stack:** Go 1.26, Gin (release mode), Go `html/template`, Google Cloud Storage, HTML5 UP Editorial

- **GCS Blog Sync (`internal/blog_sync.go`, `main.go`, `content/blog/manifest.json`):** Syncs published blog posts from a private Google Cloud Storage bucket (`BLOG_BUCKET`) on startup (3s default timeout via `BLOG_STARTUP_SYNC_TIMEOUT`) and daily (`BLOG_SYNC_INTERVAL`, default `24h`; `BLOG_SYNC_TIMEOUT`, default `10s`) using `manifest.json` as the single source of truth. Supports bounded-concurrency downloads (up to 6 workers), deterministic manifest ordering, optimistic concurrency (`GenerationMatch`) when tagging synced entries, skipping no-op local manifest rewrites, skipping `unpublished` drafts (and removing previously cached copies when unpublished), path-traversal/size validation, and detailed credential-free error logging with cache-only fallback.
- **Blog Pagination (`main.go`, `templates/blogs.html`):** Paginated `/blog` to the 10 most recent published posts per page (`?page=<n>`) with **Prev** and **Next** navigation controls.
- **Blog Performance & Asset Optimizations:**
  - Generated 720px WebP thumbnails in `images/thumbs/` (plus a full-size 1344×756 WebP hero for the Android XR surface scanner post), re-encoded `blog-*.jpg` covers at quality 80, replaced oversized `decision-made.png` and `decisions-are-hard.png` with compressed JPEGs, and auto-resolved WebP thumbnails for cards, sidebar feed, and search results while keeping JPEG/PNG for `og:image`.
  - Added `loading="lazy"`, `decoding="async"`, and intrinsic `width`/`height` attributes (with stdlib WebP/JPEG/PNG/GIF dimension lookup and scoped `height: auto` in `static/css/my.css`) across blog cards (keeping the first 3 eager), sidebar feed, home feed, and inline post images.
  - Added `Cache-Control` headers (`public, max-age=60, must-revalidate` on `/images/*`, `public, max-age=86400` on `/assets/*`, `public, max-age=300, stale-while-revalidate=3600` on `/blog` and `/blog/:slug`) plus revision- and content-hashed weak `ETag` / `If-None-Match` (`304`) handling.
  - Replaced render-blocking CSS `@import` rules in `static/css/main.css` and `static/sass/main.scss` with parallel `<link>` tags, `preconnect` hints, and `display=swap` in `templates/head-matter.html`.
  - Split front-matter parsing (`ParseBlogFrontMatter`) from Markdown rendering and cached pre-rendered HTML for published posts in memory under `blogMu` (skipping drafts and eliminating per-request disk reads and sync-delete `500` races).
  - Enabled `ENV GIN_MODE=release` in `Dockerfile` and added pooled stdlib `compress/gzip` middleware for compressible `GET` responses.
- **Toolchain & Tests:** Bumped Go to `1.26` (`go.mod`, `Dockerfile`, `.github/workflows/go.yml`) for `cloud.google.com/go/storage` and added unit tests in `main_test.go` and `internal/blog_sync_test.go`.
- **Release & Build:** Created and seeded private bucket `gs://telpirion-com-blog`, updated `cloudbuild.yaml` to `_VERSION: v6.8.0`, built via Cloud Build, and redeployed Cloud Run `base-image` with `BLOG_BUCKET=telpirion-com-blog`.

---

## `v6.7.0` — 2026-12-11
**Platform:** Google Cloud Run (Docker `golang:1.24-alpine`, Cloud Build) | **Stack:** Go 1.24, Gin, Go `html/template`, HTML5 UP Editorial

- **Vikings!!! 16-Bit Art Overhaul:** Replaced all legacy artwork with cohesive 16-bit SNES pixel art — a 7-frame animated Viking sprite sheet (`images/viking-sprite-sheet.png` covering Idle, 4-frame Walk cycle, Jump Rising, and Jump Falling), Level 1 Nordic fjord valley background (`images/bg_river_1_3.jpg`), Level 2 coastal castle ruins & longship background (`images/bg_ruins_ship_2_3.jpg`), mossy granite cliff hand-hold block (`images/block.png`), and refreshed `/games` promo thumbnail (`images/vikings-promo.png`). Removed 7 obsolete legacy art files and updated `content/games/vikings/vikings.md`.
- **Vikings!!! Level 3 (Mead Hall):** Added a third playable level (`content/games/vikings/src/levels.js`) set inside a Viking Mead Hall (`images/bg_mead_hall_3.jpg`) featuring stackable riveted oak mead barrels (`images/barrel.png`), horizontal single-log timber platforms (`images/log-platform.png`), warm oak floorboards, and dynamic final-level detection in `page.js`.
- **Vikings!!! Physics & Animation Fixes:** Fixed `physics.testFall` ground/platform collision checks so the Viking stays motionless in Idle at rest and runs a smooth continuous walk cycle; improved multi-key left/right keyboard handling in `page.js` and added cache-busting query strings for updated game assets.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.7.0`, built via Cloud Build, and redeployed to Cloud Run.

---

## `v6.6.2` — 2026-12-11
**Platform:** Google Cloud Run (Docker `golang:1.24-alpine`, Cloud Build) | **Stack:** Go 1.24, Gin, Go `html/template`, HTML5 UP Editorial

- **Open Graph & Social Previews:** Added `PageMeta` generation (`main.go`, `internal/ui_strings.go`) and Open Graph / Twitter Card / canonical meta tags in `templates/head-matter.html` across all pages so LinkedIn and social previews render each blog post's title, summary, publish date, and absolute cover image URL.
- **Blog Polish:** Embedded the cover illustration at the top of `content/blog/android-xr-surface-scanner-unity.md` and removed criticism of Unity's Mixed Reality template in favor of positive first-principles framing.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.6.2` and rebuilt/redeployed to Cloud Run.

---

## `v6.6.1` — 2026-12-11
**Platform:** Google Cloud Run (Docker `golang:1.24-alpine`, Cloud Build) | **Stack:** Go 1.24, Gin, Go `html/template`, HTML5 UP Editorial

- **Blog Update:** Added the *Behind the scenes: building this app with Gemini* section to `content/blog/android-xr-surface-scanner-unity.md` with formatted prompt blockquotes and prompting takeaways.
- **Sidebar Feed:** Wired the left-navigation Feed (`main.go`, `internal/ui_strings.go`, `templates/feed.html`, `content/strings.json`) to dynamically display the 3 most recent published blog posts with their cover images and clickable `/blog/<slug>` links.
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.6.1` and rebuilt/redeployed to Cloud Run.

---

## `v6.6.0` — 2026-12-11
**Platform:** Google Cloud Run (Docker `golang:1.24-alpine`, Cloud Build) | **Stack:** Go 1.24, Gin, Go `html/template`, HTML5 UP Editorial

- **Blog Post:** Published *Building an Android XR surface scanner in Unity from first principles (Part 1)* (`content/blog/android-xr-surface-scanner-unity.md`, slug `android-xr-surface-scanner-unity-part-1`) with a custom cover illustration (`images/blog-android-xr-surface-scanner.jpg`).
- **Release & Build:** Updated `cloudbuild.yaml` to `_VERSION: v6.6.0` and built/pushed `us-east1-docker.pkg.dev/telpirion-com/telpirion-com/base-image:v6.6.0` via Cloud Build.

---

## `v6.5.0` — 2026-12-10
**Platform:** Google Cloud Run (Docker `golang:1.24-alpine`, Cloud Build) | **Stack:** Go 1.24, Gin, Go `html/template`, HTML5 UP Editorial

- **Card Grid CSS Fix:** Fixed `.posts` divider rules in `static/css/main.css` and `static/sass/components/_posts.scss` so horizontal and vertical card outlines span the full width and height on incomplete final rows across 2-column and 3-column layouts.
- **Blog Updates:** Added 5 work-related 2026 LinkedIn blog posts with custom editorial cover illustrations (Android XR CUJs with Gemini, Statistics Practice Exam with Gemini, Joining Android XR DevRel, Android Bench, and Google I/O 2026 Adaptive Apps).
- **Projects Catalog:** Expanded `/projects` to 30 external-safe public projects in deterministic reverse-chronological order, added `.item-tags` pill badges, updated search to match tags, and removed 404 and self-referential "View" links.
- **Resume & Apps:** Updated `content/resume.md` with current Android DevRel / Android XR, Cloud DevRel, and CSSI/mentorship history; fixed `app-latin-reader-android` code link to `ClassicsReaderAndroid`.
- **Contact & Analytics:** Added Instagram (`@telpirion`) to sidebar contact info and header icons; added Google Analytics 4 (`G-0G6WPFPZNM`) via shared `templates/head-matter.html` across all pages.
- **Maintenance:** Added this normalized `CHANGELOG.md` and bumped `golang.org/x/crypto` to `v0.45.0` (#43, #41).

---

## `v6.4.0` — 2025-12-02 *(formerly `v6.2.7`)*
**Platform:** Google Cloud Run | **Stack:** Go 1.24, Gin, Go `html/template`

- Added server-side `/search` handler and results page across blogs, apps, games, projects, and publications (#42).
- Published *Migrating my Android app to Jetpack Compose* blog post with updated screenshots (#42).

---

## `v6.3.0` — 2025-08-25 *(formerly `v6.2.6`)*
**Platform:** Google Cloud Run | **Stack:** Go 1.24, Gin, Go `html/template`

- Added `robots.txt` and `sitemap.txt` and fixed site typos (#39).
- Fixed broken Markdown links on the Latin Reader for Android page (#40).

---

## `v6.2.0` — 2025-07-04 *(formerly `v6.2.5`)*
**Platform:** Google Cloud Run | **Stack:** Go 1.24, Gin, Go `html/template`

- Added GitHub Actions CI workflows (`go.yml`, `docker.yml`), repo `LICENSE`, and `.gitattributes` linguist rules (#27–#33).
- Fixed broken app navigation links (#26) and added start screens to P5.js games (#37).
- Condensed projects list (#36), updated `golang.org/x/net` and `golang.org/x/crypto` (#34, #35), and pointed hostname back to `telpirion.com` (#38).

---

## `v6.1.0` — 2025-06-09 *(formerly `v6.2.4`)*
**Platform:** Google Cloud Run | **Stack:** Go 1.24, Gin, Go `html/template`

- Finalized the Markdown blog MVP, including the two-part Agent Development Kit (ADK) series (`adk.md`, `code-generation-adk.md`).
- Refactored sidebar navigation, feed, and contact sections to hydrate dynamically from `content/strings.json`.
- Improved JavaScript games, added game directions and app/game About pages, and unified site versioning.

---

## `v6.0.0` — 2025-05-26 — Pure Go Server-Side Templates & HTML5 UP Editorial
**Platform:** Google Cloud Run (Docker `golang:1.24-alpine`, Cloud Build) | **Stack:** Go 1.24, Gin, Go `html/template`, HTML5 UP Editorial CSS, `gomarkdown`, `tdewolff/minify`

- **Major Stack Overhaul:** Removed Angular, Node.js, and Gulp entirely (`24f7a51`) in favor of a single-toolchain Go build (`go build .`).
- Rebuilt the frontend using Go `html/template` and the HTML5 UP "Editorial" HTML/CSS theme (`origin/html5-up`).
- Built a custom Markdown + YAML frontmatter blog engine (`gomarkdown`) and in-server JS/CSS game minification (`tdewolff/minify`).
- Added Cloud Build deployment config (`cloudbuild.yaml`) and migrated P5.js games (*Space Marauders*, *Snake*) alongside *Vikings!!!*, *Conway's Game of Life*, and *Yahtzy*.

---

## `v5.0.0` — 2024-03-07 — Containerized Google Cloud Run + Angular 17
**Platform:** Google Cloud Run (Docker `golang:1.22`, Artifact Registry) | **Stack:** Go 1.22, Gin, Angular 17, Angular Material 17, Gulp 4

- **Major Hosting Migration:** Removed `app.yaml`, added `Dockerfile` (`a1ace5e`), and deployed the Go + Angular site as a container on **Google Cloud Run** (`origin/go`, `origin/play-page`).
- Upgraded the Angular & Angular Material frontend from Angular 7 to **Angular 17.2** (`2b5dd7d`) and added a custom 404 page (`01f7e32`).

---

## `v4.0.0` — 2024-03-07 — Go & Gin Backend Port
**Platform:** Transitional (`app.yaml` retained briefly) | **Stack:** Go 1.20, Gin (`gin-contrib/static`), Angular SPA, Gulp 4

- **Major Backend Rewrite:** Replaced the Python App Engine backend (`main.py`) with a **Go & Gin** web server (`telpirion.go`, `7da23b0`) serving the compiled Angular frontend, static assets, and game routes.
- Migrated Publications and Code Samples pages to card layouts.

---

## `v3.0.0` — 2018-12-22 — Google App Engine (Python) + Angular 7 & Material
**Platform:** Google App Engine Standard (`telpirion-com.appspot.com`) | **Stack:** Python 2.7 (`webapp2`, `Jinja2`), Angular 7, Angular Material 7, TypeScript, Gulp 4

- **Major Hosting & Stack Migration:** Moved from Firebase Hosting to **Google App Engine Standard** (`app.yaml`, `main.py`, `origin/appengine`, `91c23e2`).
- Rewrote the frontend from AngularJS 1.x to **Angular 7** with **Angular Material 7** components and a **Gulp 4** build pipeline; migrated *Yahtzy*, *Vikings*, and *Conway's Game of Life* onto the new site.

---

## `v2.0.0` — 2017-03-09 — Firebase Hosting Migration
**Platform:** Firebase Hosting (`telpirion-com`) | **Stack:** AngularJS 1.4.5, jQuery 2.1.3, HTML/CSS/JS

- **Major Hosting Migration:** Deployed the AngularJS SPA to **Firebase Hosting** (`firebase.json` SPA rewrites and `.firebaserc`, `edaa2df`, `origin/v3_angularJS`).
- Added custom AngularJS `list-view` and `expando` directives, home page carousel with position indicators, and flexbox layouts.

---

## `v1.0.0` — 2016-06-28 — `telpirion.com` Launch (AngularJS 1.4 SPA)
**Platform:** Static web hosting (`telpirion.com`) | **Stack:** AngularJS 1.4.5 (`angular-route`), jQuery 2.1.3, HTML/CSS/JS

- **Major Rebrand & Stack Overhaul:** Split `shamepilesoftware_v4/` out of the *Shamepile Software* repository on `2016-06-28` into the new `telpirion_com` repository (`d73da20`), replacing ASP.NET MVC with a client-side **AngularJS 1.4.5** SPA and redirecting `shamepilesoftware/index.html` to `telpirion.com`.
- Included Resume, Apps, *Vikings*, *Yahtzy*, and *Conway's Game of Life*.

---

## `v0.4.0` — 2015-05-17 — Shamepile Software v3 (ASP.NET MVC 5 on Azure)
**Platform:** Microsoft Azure App Service (`shamepilesoftware.azurewebsites.net`) | **Stack:** ASP.NET MVC 5.2.2 (.NET 4.5, C#, Razor), Web API 2, Entity Framework 6 / SQL, AngularJS, TypeScript, WinJS-Angular shim, Bootstrap 3, Application Insights, Selenium

- **Major Backend Architecture Shift:** Converted *Shamepile Software* to **ASP.NET MVC** (`shamepilesoftware_v3.sln`, `866a26f` → `334c0fc`), adding Razor views, SQL monster database & Web API (`11bec40`), unit/Selenium tests, and experimental `Phaser` / `TwoCharacter` game branches.
- Preserved in `telpirion_com` as `origin/v2_MVC4` (and recovered with full commit history from Software Heritage).

---

## `v0.3.0` — 2015-03-28 — Shamepile Software v2 (ASP.NET Web Forms + AngularJS & TypeScript)
**Platform:** Microsoft Azure Web Sites (`shamepilesoftware.azurewebsites.net`) | **Stack:** ASP.NET Web Forms (.NET 4.5), AngularJS 1.x, TypeScript, jQuery, LESS

- **Major Frontend Shift:** Introduced **AngularJS** (`5131f92`) and **TypeScript** (`f7d30d7`, `744a61f`, `shamepilesoftware_v2.sln`), archiving the earlier site to `z_site_old/` and building the *Modulus* RPG game (`d20Service`, character generator, controllers/views).

---

## `v0.2.0` — 2014-05-13 — Shamepile Software v1b (ASP.NET Web Forms + WinJS)
**Platform:** Microsoft Azure Web Sites (`shamepilesoftware.azurewebsites.net`) | **Stack:** ASP.NET Web Forms (`Default.aspx`, C#, Master Pages), WinJS, HTML/CSS/JS

- **Major Backend Shift:** Converted the static HTML5 site to **ASP.NET Web Forms** (`3d19592`) with C# code-behind and master pages; built *Yahtzee* (Aug 2014), ported *Vikings!!* to ASP.NET (Oct 2014), and added **WinJS** navigation styles and controls (`4ab9d60`, Mar 2015).

---

## `v0.1.0` — 2014-05-02 — Shamepile Software v1a (Static HTML5 on Azure)
**Platform:** Microsoft Azure Web Sites (`shamepilesoftware.azurewebsites.net`) | **Stack:** Static HTML5, CSS, JavaScript (`index.html`, `hostingstart.html`, `Shame Pile.sln`)

- First committed version of *Shame Pile Software* (`5010cc9`), showcasing home-grown HTML5/JavaScript games including *Vikings!!* (originally published Dec 8, 2012), *Crafty* (republished Jun 6, 2013), and *Malus*.
- *(Preceded by an earlier pre-Git hand-coded HTML5 SPA built with Microsoft Expression Web, noted in `content/blog/migrating-a-site.md`.)*
