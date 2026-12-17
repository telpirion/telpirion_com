Roll five dice and try to make three-of-a-kind, a full house, or even a Yahtzy!

<a href="/games/game-yahtzy" class="button">Play the game</a>

## About

Yahtzy, which is very similar to [poker dice][poker-dice], is a classic dice
game played with five dice. The goal is to score points by rolling five dice to
make certain combinations. Each player takes turns rolling the dice, and after
each roll, you can choose which dice to keep and which to re-roll. You get up to
three rolls per turn, and then you pick one open category on the scorecard to
lock in your points.

## Development history

Originally, I built this game as an assignment for a university course. The true
"v1" was written in [VB.NET][vbnet] with [Winforms][Winforms] (true story!).

After submitting that assignment, I rebuilt it in JavaScript for my earlier
*Shamepile Software* site on Microsoft Azure. The first web release
(August 2014, then called *Yahtzee*) ran on ASP.NET Web Forms with jQuery,
PNG die sprites (`Die_1.png` through `Die_6.png`), and no working computer
opponents yet. When I moved *Shamepile Software* to ASP.NET MVC 5 in May 2015,
I switched the dice to inline SVGs and added a first TypeScript `robot.ts` stub
that summed five random dice on a single roll. One stray line from 2014 that set
`src="Assets/Die_1.png"` during reset quietly survived on those `<svg>` tags for
more than eleven years.

In June 2016, I moved the game into the new `telpirion.com` AngularJS repository
and renamed it to **Yahtzy** a week later. From there it rode along through
every rewrite of my site -- Angular 7 on Google App Engine in December 2018,
Go/Gin on Cloud Run in March 2024, and the pure Go + HTML5 UP Editorial rebuild
in May 2025 -- mostly untouched aside from layout and bundler updates.

In December 2026, I teamed up with Gemini for a three-phase overhaul (`v2.0`):
fixing long-standing scoring and state bugs, replacing the random-sum stub with
an expected-value AI across three difficulty tiers, dropping jQuery for vanilla
JavaScript, and redesigning the board and promo art to match `telpirion.com`.

## How to play

* Choose **Solo (0)** or **1-3 AI** opponents and pick a difficulty (**Easy**,
  **Medium**, or **Hard**) in the top bar.
* Click **Roll Dice** (or press `R`) to roll all five dice.
* Click any die (or press `1`-`5`) to toggle a hold on it. Held dice lift up with
  a coral **Held** badge and stay locked during your next roll.
* You can roll up to three times per turn. After each roll, open rows in the
  scorecard display live point previews.
* Click a row to select it (highlighted in amber) and click **Score** (or press
  `Enter`) to lock it in -- or double-click a row to score it right away.
* Score **63 or more** across the Upper Section (Ones through Sixes) to earn the
  **+35** bonus.
* After you score, any AI opponents take their own up-to-three-roll turn,
  tracking their own 13 categories and upper bonus. Their latest play appears in
  **Last Opponent Turn** and across their columns in the scorecard.
* The game ends after all 13 categories have been scored. Click **New Game** (or
  **Play Again**) to start another round.

## Scoring and AI notes

* **Full House** requires strictly three of one face and two of another (25
  points).
* **AI opponents** evaluate all 32 hold combinations by expected value over
  exact dice transition probabilities: **Easy** uses 1-roll raw scoring with
  casual noise, **Medium** uses deterministic 1-roll raw-score expected value,
  and **Hard** runs 2-reroll dynamic programming with category reservation
  values and upper-bonus tracking.

## Changelog

### 2026-12-17 -- v2.0 (site `v6.11.0`)
* **Rules and bug fixes:** Replaced the Small Straight regex (which matched
  non-straights like `1-2-2-3-6`) with a consecutive unique-face run check;
  enforced strict three-of-a-kind plus a pair for Full House; rejected unrolled
  or invalid dice from scoring; stopped sorting the dice array in place; added
  `Chance` directly to `validateRoll`; fixed the upper-section bonus from `+75`
  to `+35`; locked scored categories so they can't be reused; enforced single
  active selection; added per-turn roll guards and read-only `rolls`/`turns`
  counters; trimmed the opponent pool from 4 robots to match the 3 displayed
  slots; removed the leftover `Assets/Die_1.png` reset assignment, `alert()`,
  and jQuery 3.3.1.
* **AI overhaul:** Replaced the single-roll random-sum stub with a 13-turn,
  up-to-3-roll expected-value AI backed by precomputed 252-state /
  462-kept-subset transition tables, tracking all 13 categories, early stops on
  5-die holds, and the `+35` upper bonus, with `Easy`, `Medium` (default), and
  `Hard` tiers and `0-3` opponents.
* **UI and art:** Rebuilt the layout with a responsive two-column CSS Grid
  matching the Editorial theme, using vanilla JS (`createElementNS`,
  `textContent`, `replaceChildren`). Added a slate dice tray, animated SVG dice
  with `HELD` badges, live scorecard previews, a `0/63` upper-bonus progress
  bar, side-by-side opponent scorecard columns, ranked standings, a per-turn AI
  recap, a winner summary card, keyboard shortcuts (`R`, `1`-`5`, `Enter`,
  double-click), an inline mid-game confirmation bar for settings changes, and
  new tabletop promo art on `/games`.

### 2025-05-03 to 2025-05-28 -- Go + Editorial port (site `v6.0.0`-`v6.1.0`)
* Moved the game into the pure Go and HTML5 UP Editorial site with server-side
  JavaScript minification (`tdewolff/minify`), updated HTML and button styling,
  and added this About and How to Play page.

### 2024-03-07 -- Go/Gin and Cloud Run migration (site `v4.0.0`-`v5.0.0`)
* Relocated the game source files under `gsrc/` during the migration to Go/Gin
  and containerized Cloud Run hosting.

### 2018-12-26 -- Angular 7 and App Engine port (site `v3.0.0`)
* Migrated Yahtzy into the Angular 7 / Google App Engine site with Gulp bundling
  and updated page styling and buttons.

### 2016-06-28 to 2017-03-08 -- Renamed to Yahtzy (site `v1.0.0`-`v2.0.0`)
* Migrated the game from *Shamepile Software* to the new `telpirion.com`
  AngularJS SPA (`2016-06-28`).
* Renamed the game from *Yahtzee* to **Yahtzy** (`2016-07-05`).
* Added the initial `/games` promo thumbnail during the March 2017 Firebase
  Hosting release (`2017-03-08`).

### 2015-03-08 to 2015-05-17 -- v1.1 and MVC 5 update (*Shamepile Software*)
* Published `v1.1` on *Shamepile Software* (`2015-03-08`).
* Switched the dice display to inline SVG faces (`diceFaces`) and added the
  initial TypeScript `robot.ts` / `robot.js` placeholder opponent during the
  ASP.NET MVC 5 release (`2015-05-17`).

### 2014-08-27 -- v1.0 (*Shamepile Software*)
* Published the first JavaScript web release (originally called *Yahtzee*) on
  ASP.NET Web Forms, using jQuery and PNG die images (`Die_1.png`-`Die_6.png`).

### Pre-2014 -- Original prototype
* Built the original desktop version in VB.NET and WinForms for a university
  programming assignment.

[poker-dice]: https://www.britannica.com/topic/poker-dice
[vbnet]: https://en.wikipedia.org/wiki/Visual_Basic_(.NET)
[Winforms]: https://en.wikipedia.org/wiki/Windows_Forms
