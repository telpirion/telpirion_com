A game in the spirit of the arcade classic, Snake. Made with [P5.js][p5js].

<a href="/games/game-snake" class="button">Play the game</a>

## About

This game is a simple implementation of the classic arcade game Snake. You guide
a snake around the canvas to eat the red food blocks. Each block you eat makes
the snake grow longer. If your snake runs into the edge of the canvas or into
itself, the game is over.

## Development history

This game came out of [Google's Computer Science Summer Institute][cssi] (CSSI),
where Snake was one of the final curriculum lessons. I built my own version
while preparing to teach the lesson.

I added Snake to `telpirion.com` in May 2025 during the pure Go + HTML5 UP
Editorial rebuild, then added a start screen in June 2025. In December 2026, I
closed the long-standing bug where the snake could slither right off the edge of
the canvas without triggering game over, and added a visible border so the edge
is clear.

## How to play

* Press `ENTER` to start the game.
* Use the `UP`, `DOWN`, `LEFT`, and `RIGHT` arrow keys to steer your snake.
* If your snake runs into the edge of the canvas or into itself, the game is
  over.
* To restart the game, refresh your browser.

## Known issues

* There is no built-in restart or pause feature yet. Refresh your browser to
  start a new game.

## Changelog

### 2026-12-14 -- Border collision fix (site `v6.9.0`)
* Added canvas-bounds collision detection in `Snake.checkCollisions()` so
  hitting the edge ends the game (`e3dc5c1`).
* Added a visible canvas border and guarded arrow-key input before pressing
  `ENTER`.

### 2025-06-24 -- Start screen (site `v6.2.0`)
* Added an `ENTER`-to-start screen (`d563a84`).

### 2025-05-24 to 2025-05-28 -- Initial release on `telpirion.com` (site `v6.0.0`-`v6.1.0`)
* Added Snake (`snake.js` with P5.js) to the site (`3e6a9fe`), added its promo
  thumbnail and updated the embedded HTML wrapper (`f2f59eb`), and added this
  About and How to Play page (`da69427`).

[cssi]: https://blog.google/inside-google/life-at-google/googles-computer-science-summer/
[p5js]: https://p5js.org/
