Build a colony of microbes that survives from one generation to the next.

<a href="/games/game-conway" class="button">Play the game</a>

## About

This version of [Conway's Game of Life][conway] is a lightweight, in-browser
cellular automaton written with vanilla JavaScript and the HTML5 Canvas API,
with no external libraries.

If you aren't familiar with the simulation, the rules are simple:

* A "colony of cells" is represented as a grid of blocks on the canvas.
* Each cell on the canvas is either "alive" or "dead".
* Any live cell with fewer than two live neighbors dies, as if by
  under-population.
* Any live cell with two or three live neighbors lives on to the next
  generation.
* Any live cell with more than three live neighbors dies, as if by
  overpopulation.
* Any dead cell with exactly three live neighbors becomes a live cell, as if by
  reproduction.

## Development history

I built this version of Conway's Game of Life as part of an advanced JavaScript
course I took at Google, and first published it to `telpirion.com` in March 2017
alongside a quick fix for canvas click detection a few days later. Unlike
Vikings!!! and Yahtzy, it started directly on `telpirion.com` rather than on
*Shamepile Software*, and has stayed intentionally small (`game.js`, `ui.js`,
and `main.js`) across the site's later migrations to Angular 7 / App Engine
(2018), Go/Gin / Cloud Run (2024), and the pure Go + HTML5 UP Editorial site
(2025).

## How to play

1. The grey canvas represents the colony of cells.
2. Click on a blank spot on the canvas to add a "live cell" to the colony.
3. Click on a "live cell" to remove it from the colony.
4. Click the **Run** button to start the simulation.
5. Click the **Pause** button to stop the simulation.
6. Click the **Clear** button to clear the canvas.

## Known issues

* The simulation doesn't seem to handle simple gliders correctly.

## Changelog

### 2025-05-03 to 2025-05-28 -- Go + Editorial port (site `v6.0.0`-`v6.1.0`)
* Ported the simulation into the pure Go and HTML5 UP Editorial site with
  server-side JavaScript minification (`tdewolff/minify`), updated HTML and
  button styling, and added this About and How to Play page (`2025-05-28`).

### 2024-03-07 -- Go/Gin and Cloud Run migration (site `v4.0.0`-`v5.0.0`)
* Relocated source files under `gsrc/` during the transition to Go/Gin and
  containerized Cloud Run hosting.

### 2018-12-26 -- Angular 7 and App Engine port (site `v3.0.0`)
* Migrated Conway's Game of Life into the Angular 7 / Google App Engine site
  with Gulp bundling and updated styling.

### 2017-03-08 -- Click detection fix (site `v2.0.0`)
* Fixed canvas click-coordinate detection in `ui.js` (`9282829`).

### 2017-03-05 -- Initial release on `telpirion.com` (site `v2.0.0`)
* Added the initial HTML5 Canvas implementation (`game.js`, `ui.js`, `main.js`)
  to the site's Games page (`1da171d`).

[conway]: https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life
