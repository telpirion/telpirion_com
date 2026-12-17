Roll five dice and try to make three-of-a-kind, a full house, or even a Yahtzy!

<a href="/games/game-yahtzy" class="button">Play the game</a>

## About

Yahtzy, which is very similar to [poker dice][poker-dice], is a classic dice
game played with five dice. The goal is to score points by rolling five dice to
make certain combinations. Each player takes turns rolling the dice, and after
each roll, you can choose which dice to keep and which to re-roll. You get up to
three rolls per turn, and then you pick one open category on the scorecard to
lock in your points.

Originally, I built Yahtzy as an assignment for a university course. The true
"v1" of this game was built in [VB.NET][vbnet] with [Winforms][Winforms] (true
story!). After submitting the assignment, I rebuilt it in JavaScript, and later
overhauled the rules engine, computer opponents, and layout to run cleanly with
vanilla JavaScript.

## How to Play

* Choose **Solo (0)** or **1–3 AI** opponents and pick a difficulty (**Easy**,
  **Medium**, or **Hard**) in the top bar.
* Click **Roll Dice** (or press `R`) to roll all five dice.
* Click any die (or press `1`–`5`) to toggle a hold on it. Held dice lift up with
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

## Scoring & AI notes

* **Full House** requires strictly three of one face and two of another (25
  points).
* **AI opponents** evaluate all 32 hold combinations by expected value over
  exact dice transition probabilities: **Easy** uses 1-roll raw scoring with
  casual noise, **Medium** uses deterministic 1-roll raw-score expected value,
  and **Hard** runs 2-reroll dynamic programming with category reservation
  values and upper-bonus tracking.

[poker-dice]: https://www.britannica.com/topic/poker-dice
[vbnet]: https://en.wikipedia.org/wiki/Visual_Basic_(.NET)
[Winforms]: https://en.wikipedia.org/wiki/Windows_Forms
