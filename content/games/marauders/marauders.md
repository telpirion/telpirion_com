A game in the spirit of Space Invaders. Made with [P5.js][p5js].

<a href="/games/game-marauders" class="button">Play the game</a>

## About

Space Marauders is a simple, retro-style arcade shooter built with P5.js and
inspired by classics like Space Invaders. You pilot a spaceship and defend
against waves of descending alien invaders, trying to clear the screen before
they reach the bottom or destroy your ship.

## Development history

This game came out of [Google's Computer Science Summer Institute][cssi] (CSSI).
I built it as a demo to show CSSI students what they could build with the skills
we taught them and the P5.js library.

I added Space Marauders to `telpirion.com` in May 2025 during the pure Go +
HTML5 UP Editorial rebuild, followed by a start screen and pause support in June
2025. In December 2026, I fixed the ship's movement so it stops cleanly when you
release an arrow key instead of drifting all the way across the screen.

## How to play

* Press `ENTER` to start the game.
* Use the `LEFT` and `RIGHT` arrow keys to move your spaceship.
* Use the `SPACEBAR` to fire at the marauders.
* Press `P` to pause or resume the game.
* To restart the game, refresh your browser.

## Known issues

* There is no built-in restart button yet. Refresh your browser to start a new
  game.

## Changelog

### 2026-12-14 -- Movement and input fixes (site `v6.9.0`)
* Updated starship horizontal movement to poll `keyIsDown` with one-frame tap
  buffering so the ship stops when no arrow key is pressed (`e3dc5c1`).
* Guarded arrow and fire input before pressing `ENTER`, and cleared pending
  movement when pausing or when the window loses focus.

### 2025-06-24 -- Start screen and pause (site `v6.2.0`)
* Added an `ENTER`-to-start screen and pause support (`P`) (`d563a84`).

### 2025-05-24 to 2025-05-28 -- Initial release on `telpirion.com` (site `v6.0.0`-`v6.1.0`)
* Added Space Marauders (`script.js` with P5.js) to the site (`3e6a9fe`),
  refined the embedded HTML wrapper (`f2f59eb`), and added this About and How to
  Play page (`da69427`).

[cssi]: https://blog.google/inside-google/life-at-google/googles-computer-science-summer/
[p5js]: https://p5js.org/
