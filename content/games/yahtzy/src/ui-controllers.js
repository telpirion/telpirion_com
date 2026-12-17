var ui = (function () {
    "use strict";

    var SVG_NS = "http://www.w3.org/2000/svg";
    var MAX_TURNS = 13;
    var UPPER_BONUS_THRESHOLD = 63;
    var BORDER_CLASSES = ["borderBlack", "borderRed", "borderYellow", "borderGreen"];

    var DIFFICULTY_LABELS = {
        easy: "Easy AI",
        medium: "Medium AI",
        hard: "Hard AI"
    };

    // Pip coordinates inside the 100x100 SVG viewBox for faces 1..6.
    var diceFaces = {
        "1": [[50, 50]],
        "2": [[28, 28], [72, 72]],
        "3": [[28, 28], [50, 50], [72, 72]],
        "4": [[28, 28], [72, 28], [28, 72], [72, 72]],
        "5": [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
        "6": [[28, 26], [72, 26], [28, 50], [72, 50], [28, 74], [72, 74]]
    };

    var _pendingSettings = null;
    var _lastOpponentMoves = {};

    function _setBorder(el, borderClass) {
        for (var i = 0; i < BORDER_CLASSES.length; i++) {
            el.classList.remove(BORDER_CLASSES[i]);
        }
        el.classList.add(borderClass);
    }

    function _setHidden(el, hidden) {
        if (!el) {
            return;
        }
        el.hidden = hidden;
        if (el.style) {
            el.style.display = hidden ? "none" : "";
        }
    }

    function _setOutput(message) {
        var output = document.querySelector(".output");
        if (output) {
            output.textContent = message;
        }
    }

    function _setButtonDisabled(id, disabled) {
        var btn = document.getElementById(id);
        if (btn) {
            btn.disabled = disabled;
        }
    }

    function _getCategoryLabel(cat) {
        if (game.categoryLabels && Object.prototype.hasOwnProperty.call(game.categoryLabels, cat)) {
            return game.categoryLabels[cat];
        }
        return cat;
    }

    function _renderDieFace(group, val) {
        var coordsList = diceFaces[String(val)];
        if (!coordsList) {
            group.replaceChildren();
            return;
        }
        var fragment = document.createDocumentFragment();
        for (var i = 0; i < coordsList.length; i++) {
            var circle = document.createElementNS(SVG_NS, "circle");
            circle.setAttribute("r", "9.5");
            circle.setAttribute("cx", String(coordsList[i][0]));
            circle.setAttribute("cy", String(coordsList[i][1]));
            fragment.appendChild(circle);
        }
        group.replaceChildren(fragment);
    }

    function _triggerRollAnimation(dieEl, index) {
        dieEl.classList.remove("rolling");
        // Reading offsetWidth restarts the CSS keyframe when rolling consecutive times.
        void dieEl.offsetWidth;
        if (dieEl.style) {
            dieEl.style.animationDelay = (index * 30) + "ms";
        }
        dieEl.classList.add("rolling");
    }

    function _renderDice(diceVals, animateMask) {
        var diceEls = document.querySelectorAll(".dice .die");
        for (var i = 0; i < diceEls.length; i++) {
            var dieEl = diceEls[i];
            var group = dieEl.querySelector("g");
            var val = (diceVals && diceVals[i]) ? diceVals[i].val : 0;
            var held = Boolean(diceVals && diceVals[i] && diceVals[i].held);

            if (group) {
                _renderDieFace(group, val);
            }

            if (val >= 1 && val <= 6) {
                dieEl.classList.remove("unrolled");
                _setBorder(dieEl, held ? "borderRed" : "borderBlack");
                dieEl.setAttribute("aria-pressed", held ? "true" : "false");
                dieEl.setAttribute(
                    "aria-label",
                    "Die " + (i + 1) + ": " + val + (held ? ", held" : ", not held")
                );
                if (animateMask && animateMask[i]) {
                    _triggerRollAnimation(dieEl, i);
                }
            } else {
                dieEl.classList.remove("rolling");
                dieEl.classList.add("unrolled");
                _setBorder(dieEl, "borderBlack");
                dieEl.setAttribute("aria-pressed", "false");
                dieEl.setAttribute("aria-label", "Die " + (i + 1) + ": not rolled");
            }
        }
    }

    function _syncHeaderAndTray() {
        var turnPill = document.getElementById("turn-pill");
        if (turnPill) {
            if (game.turns <= 0) {
                turnPill.textContent = "Complete";
            } else {
                var currentTurn = MAX_TURNS - game.turns + 1;
                turnPill.textContent = "Turn " + currentTurn + " of " + MAX_TURNS;
            }
        }

        var rollsText = document.getElementById("rolls-text");
        if (rollsText) {
            rollsText.textContent = "Rolls left: " + game.rolls;
        }

        var dots = document.querySelectorAll(".roll-dot");
        for (var i = 0; i < dots.length; i++) {
            if (i < game.rolls) {
                dots[i].classList.add("active");
            } else {
                dots[i].classList.remove("active");
            }
        }

        var oppSelect = document.getElementById("opponent-count");
        var diffSelect = document.getElementById("ai-difficulty");
        if (!_pendingSettings) {
            if (oppSelect) {
                oppSelect.value = String(game.getOpponentCount());
            }
            if (diffSelect) {
                diffSelect.value = game.getDifficulty();
            }
        }
        if (diffSelect) {
            var activeCount = _pendingSettings ? _pendingSettings.opponentCount : game.getOpponentCount();
            diffSelect.disabled = (activeCount === 0);
        }

        var diffBadge = document.getElementById("difficulty-badge");
        if (diffBadge) {
            if (game.getOpponentCount() === 0) {
                _setHidden(diffBadge, true);
            } else {
                var diffKey = game.getDifficulty();
                diffBadge.textContent = Object.prototype.hasOwnProperty.call(DIFFICULTY_LABELS, diffKey)
                    ? DIFFICULTY_LABELS[diffKey]
                    : "AI";
                _setHidden(diffBadge, false);
            }
        }

        var playerHeading = document.getElementById("player-col-heading");
        if (playerHeading) {
            playerHeading.textContent = (game.getOpponentCount() === 0) ? "Score" : "You";
        }
    }

    function _syncOpponentColumns() {
        var count = game.getOpponentCount();
        var oppCols = document.querySelectorAll("[data-opp-col]");
        for (var i = 0; i < oppCols.length; i++) {
            var idx = Number(oppCols[i].getAttribute("data-opp-col"));
            if (idx < count) {
                oppCols[i].classList.remove("col-hidden");
            } else {
                oppCols[i].classList.add("col-hidden");
            }
        }
    }

    function _renderScorecard() {
        var playerScores = game.getPlayerScores();
        var hasRolled = game.hasRolled;
        var gameOver = game.turns <= 0;
        var selectedCat = game.getSelectedCategory();

        var catBtns = document.querySelectorAll(".cat");
        for (var i = 0; i < catBtns.length; i++) {
            var btn = catBtns[i];
            var cat = btn.getAttribute("data-category");
            var label = _getCategoryLabel(cat);
            var state = game.getCategoryState(cat);

            btn.classList.remove("has-preview", "has-zero-preview", "is-idle");

            if (state === utilities.categoryState.closed) {
                var lockedVal = playerScores[cat];
                _setBorder(btn, "borderGreen");
                btn.textContent = String(lockedVal);
                btn.disabled = true;
                btn.setAttribute("aria-pressed", "false");
                btn.setAttribute("aria-label", label + ": scored " + lockedVal);
            } else if (state === utilities.categoryState.selected) {
                var selPreview = game.getCategoryPreview(cat);
                var selText = (selPreview !== null) ? String(selPreview) : "—";
                _setBorder(btn, "borderYellow");
                btn.textContent = selText;
                btn.disabled = false;
                btn.setAttribute("aria-pressed", "true");
                btn.setAttribute("aria-label", label + ": selected, " + selText + " points");
            } else {
                _setBorder(btn, "borderBlack");
                btn.setAttribute("aria-pressed", "false");
                if (hasRolled && !gameOver) {
                    var preview = game.getCategoryPreview(cat);
                    btn.textContent = String(preview);
                    btn.disabled = false;
                    btn.classList.add(preview > 0 ? "has-preview" : "has-zero-preview");
                    btn.setAttribute("aria-label", label + ": " + preview + " points available");
                } else {
                    btn.textContent = "—";
                    btn.disabled = gameOver;
                    btn.classList.add("is-idle");
                    btn.setAttribute("aria-label", label + ": open, roll dice first");
                }
            }
        }

        var catRows = document.querySelectorAll(".cat-row");
        for (var r = 0; r < catRows.length; r++) {
            var row = catRows[r];
            var rowCat = row.getAttribute("data-category");
            var avail = game.isCategoryAvailable(rowCat);
            if (avail && hasRolled && !gameOver) {
                row.classList.add("is-clickable");
            } else {
                row.classList.remove("is-clickable");
            }
            if (rowCat === selectedCat) {
                row.classList.add("is-selected");
            } else {
                row.classList.remove("is-selected");
            }
        }

        // Upper subtotal, bonus progress bar, and bonus row for the player.
        var upper = game.getTopScore();
        var hasBonus = game.hasBonus();
        var playerUpperEl = document.getElementById("player-upper");
        if (playerUpperEl) {
            playerUpperEl.textContent = upper + "/" + UPPER_BONUS_THRESHOLD;
        }
        var progressEl = document.getElementById("bonus-progress");
        if (progressEl) {
            var clamped = Math.min(UPPER_BONUS_THRESHOLD, upper);
            progressEl.setAttribute("aria-valuenow", String(clamped));
        }
        var fillEl = document.getElementById("bonus-fill");
        if (fillEl && fillEl.style) {
            var pct = Math.min(100, Math.round((upper / UPPER_BONUS_THRESHOLD) * 100));
            fillEl.style.width = pct + "%";
            if (hasBonus) {
                fillEl.classList.add("complete");
            } else {
                fillEl.classList.remove("complete");
            }
        }
        var playerBonusEl = document.getElementById("player-bonus");
        if (playerBonusEl) {
            playerBonusEl.textContent = hasBonus ? "+35" : "0";
            if (hasBonus) {
                playerBonusEl.classList.add("bonus-earned");
            } else {
                playerBonusEl.classList.remove("bonus-earned");
            }
        }
        var bonusBadge = document.querySelector(".bonus");
        _setHidden(bonusBadge, !hasBonus);

        // Opponent scorecard cells and summaries.
        var oppCount = game.getOpponentCount();
        var opponents = [];
        var topTotal = game.getNumericScore();
        for (var o = 0; o < oppCount; o++) {
            var snap = game.getOpponent(o);
            opponents.push(snap);
            if (snap && snap.totalScore > topTotal) {
                topTotal = snap.totalScore;
            }
        }

        var oppCells = document.querySelectorAll(".opp-cell");
        for (var c = 0; c < oppCells.length; c++) {
            var cell = oppCells[c];
            var key = cell.getAttribute("data-opp-cat");
            var sep = key.indexOf(":");
            var oIdx = Number(key.slice(0, sep));
            var oCat = key.slice(sep + 1);
            var opp = opponents[oIdx];
            cell.classList.remove("is-empty", "just-scored");
            if (!opp || opp.scores[oCat] === null) {
                cell.textContent = "·";
                cell.classList.add("is-empty");
            } else {
                cell.textContent = String(opp.scores[oCat]);
                if (_lastOpponentMoves[oIdx] === oCat) {
                    cell.classList.add("just-scored");
                }
            }
        }

        var showLeader = (oppCount > 0 && game.turns < MAX_TURNS);
        var playerTotalEl = document.getElementById("player-total");
        if (playerTotalEl) {
            playerTotalEl.textContent = String(game.getNumericScore());
            if (showLeader && game.getNumericScore() === topTotal) {
                playerTotalEl.classList.add("is-leader");
            } else {
                playerTotalEl.classList.remove("is-leader");
            }
        }

        for (var oi = 0; oi < 3; oi++) {
            var osnap = opponents[oi];
            var uCell = document.querySelector('[data-opp-upper="' + oi + '"]');
            var bCell = document.querySelector('[data-opp-bonus="' + oi + '"]');
            var tCell = document.querySelector('[data-opp-total="' + oi + '"]');
            if (uCell) {
                uCell.textContent = osnap ? String(osnap.upperScore) : "0";
            }
            if (bCell) {
                bCell.textContent = (osnap && osnap.hasBonus) ? "+35" : "—";
                if (osnap && osnap.hasBonus) {
                    bCell.classList.add("bonus-earned");
                } else {
                    bCell.classList.remove("bonus-earned");
                }
            }
            if (tCell) {
                tCell.textContent = osnap ? String(osnap.totalScore) : "0";
                if (showLeader && osnap && osnap.totalScore === topTotal) {
                    tCell.classList.add("is-leader");
                } else {
                    tCell.classList.remove("is-leader");
                }
            }
        }
    }

    function _renderStandings() {
        var scoreEl = document.querySelector(".score");
        if (!scoreEl) {
            return;
        }
        var standings = game.getStandings();
        var showLeader = (game.getOpponentCount() > 0 && game.turns < MAX_TURNS);
        var fragment = document.createDocumentFragment();

        for (var i = 0; i < standings.length; i++) {
            var entry = standings[i];
            var row = document.createElement("div");
            row.className = "standing-row";
            if (entry.isPlayer) {
                row.classList.add("is-player");
            }
            if (showLeader && entry.rank === 1) {
                row.classList.add("is-leader");
            }

            var left = document.createElement("div");
            left.className = "standing-left";

            var rank = document.createElement("span");
            rank.className = "standing-rank";
            rank.textContent = String(entry.rank);
            left.appendChild(rank);

            var name = document.createElement("span");
            name.textContent = entry.name + ":";
            left.appendChild(name);

            if (entry.hasBonus) {
                var pill = document.createElement("span");
                pill.className = "bonus-pill";
                pill.textContent = "+35";
                left.appendChild(pill);
            }

            var score = document.createElement("span");
            score.className = "standing-score";
            score.textContent = String(entry.score);

            row.appendChild(left);
            row.appendChild(score);
            fragment.appendChild(row);
        }
        scoreEl.replaceChildren(fragment);
    }

    function _renderAiLog() {
        var logEl = document.querySelector(".ai-log");
        var cardEl = document.getElementById("ai-log-card");
        if (!logEl) {
            return;
        }
        var turns = game.getLastOpponentTurns();
        if (!turns || turns.length === 0) {
            logEl.replaceChildren();
            if (logEl.style) {
                logEl.style.display = "none";
            }
            _setHidden(cardEl, true);
            return;
        }

        var fragment = document.createDocumentFragment();
        for (var i = 0; i < turns.length; i++) {
            var t = turns[i];
            var rollWord = (t.rollsUsed === 1) ? "roll" : "rolls";
            var entry = document.createElement("div");
            entry.className = "ai-log-entry";

            var main = document.createElement("span");
            main.className = "ai-log-main";
            var strong = document.createElement("strong");
            strong.textContent = t.name + ": ";
            main.appendChild(strong);
            var summaryText = document.createTextNode(
                t.label + " (" + t.points + " pts)" + (t.bonusAwarded ? " +35 bonus!" : "")
            );
            main.appendChild(summaryText);

            var meta = document.createElement("span");
            meta.className = "ai-log-meta";
            meta.textContent = "[" + t.dice.join(", ") + "] · " + t.rollsUsed + " " + rollWord;

            entry.appendChild(main);
            entry.appendChild(meta);
            fragment.appendChild(entry);
        }
        logEl.replaceChildren(fragment);
        if (logEl.style) {
            logEl.style.display = "";
        }
        _setHidden(cardEl, false);
    }

    function _renderGameOver() {
        var gameOver = (game.turns <= 0);
        var panel = document.querySelector(".game-over");
        if (!panel) {
            return;
        }
        if (!gameOver) {
            _setHidden(panel, true);
            return;
        }

        var standings = game.getStandings();
        var heading = document.getElementById("winner-heading");
        if (heading) {
            if (game.getOpponentCount() === 0) {
                heading.textContent = "Final score: " + game.getNumericScore();
            } else {
                var winners = standings.filter(function (s) { return s.rank === 1; });
                if (winners.length > 1) {
                    var playerTied = winners.some(function (s) { return s.isPlayer; });
                    heading.textContent = playerTied ? "You tied for 1st!" : "It's a tie!";
                } else if (winners[0].isPlayer) {
                    heading.textContent = "You win!";
                } else {
                    heading.textContent = winners[0].name + " wins!";
                }
            }
        }

        var list = document.getElementById("winner-list");
        if (list) {
            var fragment = document.createDocumentFragment();
            for (var i = 0; i < standings.length; i++) {
                var s = standings[i];
                var li = document.createElement("li");
                li.className = "winner-item" + (s.rank === 1 ? " is-winner" : "");
                var left = document.createElement("span");
                left.textContent = "#" + s.rank + " " + s.name + (s.hasBonus ? " (+35 bonus)" : "");
                var right = document.createElement("span");
                right.textContent = s.score + " pts";
                li.appendChild(left);
                li.appendChild(right);
                fragment.appendChild(li);
            }
            list.replaceChildren(fragment);
        }
        _setHidden(panel, false);
    }

    function _syncControls() {
        var gameOver = (game.turns <= 0);
        var hasRolled = game.hasRolled;
        var selected = game.getSelectedCategory();

        var rollBtn = document.getElementById("roll");
        if (rollBtn) {
            rollBtn.disabled = (gameOver || game.rolls <= 0);
            rollBtn.textContent = gameOver
                ? "Game Over"
                : ("Roll Dice (" + game.rolls + ")");
        }

        var enterBtn = document.getElementById("enter");
        if (enterBtn) {
            enterBtn.disabled = gameOver;
            if (selected && hasRolled && !gameOver) {
                var pts = game.getCategoryPreview(selected);
                enterBtn.textContent = "Score " + _getCategoryLabel(selected) + " (" + pts + ")";
                enterBtn.classList.add("ready");
            } else {
                enterBtn.textContent = "Score Selected";
                enterBtn.classList.remove("ready");
            }
        }
    }

    function _hideConfirmBar() {
        _pendingSettings = null;
        _setHidden(document.getElementById("confirm-bar"), true);
    }

    function _readSettingsFromDOM() {
        var oppSelect = document.getElementById("opponent-count");
        var diffSelect = document.getElementById("ai-difficulty");
        var count = oppSelect ? Number(oppSelect.value) : game.getOpponentCount();
        var diff = diffSelect ? diffSelect.value : game.getDifficulty();
        return { opponentCount: count, difficulty: diff };
    }

    function _renderAll(animateMask) {
        _syncHeaderAndTray();
        _syncOpponentColumns();
        _renderDice(game.getDice(), animateMask);
        _renderScorecard();
        _renderStandings();
        _renderAiLog();
        _renderGameOver();
        _syncControls();
    }

    // Start a fresh game and synchronize all DOM state.
    function init(options) {
        _hideConfirmBar();
        _lastOpponentMoves = {};
        game.init(options);
        _setOutput("");
        _renderAll(null);
    }

    function clickCategory(catEl) {
        if (!catEl || game.turns <= 0) {
            return;
        }
        var cat = catEl.getAttribute("data-category");
        if (!game.isCategoryAvailable(cat)) {
            return;
        }
        if (!game.hasRolled) {
            _setOutput("Please roll the dice first.");
            return;
        }
        game.selectCategory(cat);
        _setOutput("");
        _renderScorecard();
        _syncControls();
    }

    function dblClickCategory(catEl) {
        if (!catEl || game.turns <= 0 || !game.hasRolled) {
            return;
        }
        var cat = catEl.getAttribute("data-category");
        if (!game.isCategoryAvailable(cat)) {
            return;
        }
        if (game.getSelectedCategory() !== cat) {
            game.selectCategory(cat);
        }
        clickEnter();
    }

    function clickDie(dieEl) {
        if (!dieEl || game.turns <= 0) {
            return;
        }
        if (!game.hasRolled) {
            _setOutput("Roll the dice before holding.");
            return;
        }
        if (game.rolls <= 0) {
            _setOutput("No rolls left this turn. Select a category and score.");
            return;
        }
        var index = Number(dieEl.getAttribute("data-die"));
        var held = game.holdDie(index);
        if (held !== null) {
            var dice = game.getDice();
            _renderDice(dice, null);
            _setOutput("");
        }
    }

    function clickReset() {
        init({
            opponentCount: game.getOpponentCount(),
            difficulty: game.getDifficulty()
        });
    }

    function changeSettings() {
        var next = _readSettingsFromDOM();
        if (next.opponentCount === game.getOpponentCount() && next.difficulty === game.getDifficulty()) {
            _hideConfirmBar();
            _syncHeaderAndTray();
            return;
        }
        if (!game.isStarted || game.turns <= 0) {
            init(next);
            return;
        }
        _pendingSettings = next;
        _syncHeaderAndTray();
        _setHidden(document.getElementById("confirm-bar"), false);
    }

    function confirmSettings() {
        if (!_pendingSettings) {
            return;
        }
        var next = _pendingSettings;
        init(next);
    }

    function cancelSettings() {
        _hideConfirmBar();
        _syncHeaderAndTray();
    }

    function clickRoll() {
        if (game.turns <= 0 || game.rolls <= 0) {
            return;
        }
        var prevDice = game.getDice();
        var animateMask = prevDice.map(function (d) { return !d.held; });
        var diceVals = game.rollDice();
        if (!diceVals) {
            return;
        }
        _setOutput("");
        _syncHeaderAndTray();
        _renderDice(diceVals, animateMask);
        _renderScorecard();
        _syncControls();
    }

    function clickEnter() {
        if (game.turns <= 0) {
            return;
        }
        if (!game.hasRolled) {
            _setOutput("Please roll the dice first.");
            return;
        }
        var selected = game.getSelectedCategory();
        if (!selected) {
            _setOutput("Please select a category.");
            return;
        }
        var scored = game.scoreRoll(selected);
        if (scored === null) {
            return;
        }
        var summaries = game.playOpponentsTurn();
        _lastOpponentMoves = {};
        for (var i = 0; i < summaries.length; i++) {
            _lastOpponentMoves[summaries[i].index] = summaries[i].category;
        }
        _setOutput("");
        _renderAll(null);
    }

    return {
        init: init,
        clickCategory: clickCategory,
        dblClickCategory: dblClickCategory,
        clickDie: clickDie,
        clickReset: clickReset,
        changeSettings: changeSettings,
        confirmSettings: confirmSettings,
        cancelSettings: cancelSettings,
        clickRoll: clickRoll,
        clickEnter: clickEnter
    };
})();
