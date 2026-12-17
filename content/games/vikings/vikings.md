Vikings!!! is a simple platformer. It uses a physics engine of my own design
and code.

<a href="/games/game-vikings" class="button">Play the game</a>

## About

In Vikings!!!, you control a viking warrior navigating a landscape filled with
obstacles. Jump across platforms and hazards to reach the far right side of each
level. Each level is timed, so you can try to beat your best run. The game
features three levels, simple controls, and custom 16-bit pixel art.

## Development history

I created Vikings!!! in late 2012 while learning JavaScript, inspired by
[HTML5 Games: Creating Games with HTML5, CSS3, and WebGL][html5games]. It was my
first attempt at building a video game in JavaScript. I wanted to learn how a
physics and animation loop worked from scratch -- so I wrote my own.

Early versions (`v2.0` through `v5.3`, wrapped up in December 2012) expanded the
first level, added a second level and title screen, fixed thin-platform
collision bugs, refactored the scripts into the JavaScript module pattern, and
added touch controls for tablets. From there, Vikings!!! became one of the
flagship games on my earlier *Shamepile Software* site on Azure, moving from
static HTML5 into ASP.NET Web Forms (2014) and ASP.NET MVC 5 (2015).

After moving to `telpirion.com` in June 2016, I gave the game its first major
cleanup in early 2017: splitting the scripts into `main.js`, `page.js`,
`physics.js`, and `animation.js`, moving the two levels into JSON files, and
refreshing the backgrounds. It later traveled through my Angular 7 / App Engine
site (December 2018), Go/Gin / Cloud Run migration (March 2024), and the pure Go
+ HTML5 UP Editorial rebuild (May 2025), where I merged the level JSON files
into `src/levels.js` for the new in-server bundler.

In December 2026, I worked with Gemini to give Vikings!!! a full 16-bit visual
refresh and a third playable level set inside a Mead Hall, along with collision
and animation fixes so the viking stands cleanly at rest instead of walking in
place.

## How to play

* Use the `LEFT` and `RIGHT` arrow keys to move.
* Use the `SPACEBAR` to jump.
* Refresh the page to start over.

## Known issues

* As mentioned above, you must refresh the browser to start the game over.

## Changelog

### 2026-12-11 -- 16-bit art overhaul and Level 3 (site `v6.7.0`)
* Replaced all legacy artwork with custom 16-bit pixel art: a 7-frame animated
  viking sprite sheet (idle, 4-frame walk cycle, jump rising, and jump falling),
  a Nordic fjord valley background (Level 1), a coastal ruins and longship
  background (Level 2), a mossy granite cliff block, and a refreshed `/games`
  promo thumbnail. Removed 7 obsolete art files.
* Added **Level 3: Mead Hall**, with a new mead hall background, stackable
  riveted oak barrels, single-log timber platforms, oak floorboards, and dynamic
  final-level detection.
* Fixed `physics.testFall` ground and platform collision checks so the viking
  stays in idle when still and runs a smooth walk cycle when moving; tightened
  simultaneous left/right key handling.

### 2025-05-03 to 2025-07-06 -- Go + Editorial port (site `v6.0.0`-`v6.3.0`)
* Ported Vikings!!! to the pure Go and HTML5 UP Editorial site with server-side
  JavaScript minification (`tdewolff/minify`).
* Consolidated `level1.json` and `level2.json` into `src/levels.js`
  (`2025-05-19`), adjusted game buttons and iframe HTML (`2025-05-24` and
  `2025-05-28`), and added this About and How to Play page (`2025-05-28`, with a
  minor typo fix on `2025-07-06`).

### 2024-03-07 -- Go/Gin and Cloud Run migration (site `v4.0.0`-`v5.0.0`)
* Moved the game source under `gsrc/` during the transition to Go/Gin and
  containerized Cloud Run hosting.

### 2018-12-26 -- Angular 7 and App Engine port (site `v3.0.0`)
* Migrated Vikings!!! into the Angular 7 / Google App Engine site with Gulp
  bundling and refreshed styles and game buttons.

### 2017-01-23 to 2017-03-08 -- Script refactor and background refresh (site `v1.0.0`-`v2.0.0`)
* Fixed the next-level button bug on the final level (`2017-01-23`).
* Refactored scripts (`game.js` to `main.js`, `game-logic.js` to `physics.js`,
  `user-interface.js` to `page.js`) and converted `level1.js` and `level2.js`
  into JSON files (`2017-01-23` and `2017-01-26`).
* Updated the Level 1 and Level 2 backgrounds (`2017-02-01`) and added a promo
  thumbnail (`2017-03-08`).

### 2016-06-28 -- Moved to `telpirion.com` (site `v1.0.0`)
* Migrated the game from *Shamepile Software* into the new `telpirion.com`
  AngularJS SPA repository.

### 2014-05-02 to 2015-05-17 -- *Shamepile Software* hosting (site `v0.1.0`-`v0.4.0`)
* Committed into the static HTML5 *Shamepile Software* repository on Azure
  (`2014-05-02`), then carried through the ASP.NET Web Forms (`2014-10`) and
  ASP.NET MVC 5 (`2015-05-17`) site rebuilds.

### 2012-12-23 -- v5.3 (original release notes)
* Added a graphic UI for play on touch devices.
* Added a touch-capability check at startup and updated the start screen.

### 2012-12-18 -- v5.2
* Disabled default browser event behavior on game controls.

### 2012-12-16 -- v5.1
* Added image loading to the loader script.

### 2012-12-08 -- v5.0
* Refactored the codebase to follow the JavaScript module pattern.

### 2012 -- v4.0
* Added the second level, win condition, level-complete screen, per-level
  background switching, and opening title screen.
* Fixed a bug that made the character move too quickly when loading Level 2, and
  updated the debug helper.

### 2012 -- v3.0
* Added sprite, obstacle, and background art assets and updated the character
  sprite to face the direction of movement.
* Fixed bugs where the character jumped through thin platforms or got wedged
  under a block.

### 2012 -- v2.1
* Added a level background.
* Fixed bugs preventing landings on thin platforms without an exact hit and
  allowing the character to walk up stepped blocks.

### 2012 -- v2.0
* Expanded the first level, disabled double-jumping, and added the spacebar as
  a jump key.

[html5games]: https://www.amazon.com/HTML5-Games-Creating-CSS3-WebGL/dp/1119975085
