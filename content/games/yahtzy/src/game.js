var game = (function () {
    "use strict";

    var UPPER_BONUS_THRESHOLD = 63;
    var UPPER_BONUS_POINTS = 35;
    var DEFAULT_OPPONENT_COUNT = 3;
    var MAX_OPPONENT_COUNT = 3;
    var MAX_ROLLS = 3;
    var MAX_TURNS = 13;

    var _categoryLabels = {
        Ones: "Ones",
        Twos: "Twos",
        Threes: "Threes",
        Fours: "Fours",
        Fives: "Fives",
        Sixes: "Sixes",
        ThreeKind: "Three of a Kind",
        FourKind: "Four of a Kind",
        Small: "Small Straight",
        Large: "Large Straight",
        FullHouse: "Full House",
        Chance: "Chance",
        Yahtzee: "Yahtzy!"
    };

    var _categoryNames = [
        "Ones", "Twos", "Threes", "Fours", "Fives", "Sixes",
        "ThreeKind", "FourKind", "Small", "Large", "FullHouse", "Chance", "Yahtzee"
    ];

    var _upperCategories = {
        Ones: true,
        Twos: true,
        Threes: true,
        Fours: true,
        Fives: true,
        Sixes: true
    };

    var _dice = [];
    var _catSelected = {};
    var _playerScores = {};
    var _selectedCategory = null;
    var _playerScore = 0;
    var _rollsRemaining = MAX_ROLLS;
    var _turnsRemaining = MAX_TURNS;
    var _isStarted = false;
    var _hasRolledThisTurn = false;
    var _opponents = [];
    var _lastOpponentTurns = [];
    var _opponentDifficulty = "medium";
    var _topScore = 0;
    var _bonusReceived = false;

    var DEFAULT_DIFFICULTY = "medium";
    var VALID_DIFFICULTIES = { easy: true, medium: true, hard: true };

    function _hasCategory(cat) {
        return typeof cat === "string" && Object.prototype.hasOwnProperty.call(_catSelected, cat);
    }

    function _resetDice() {
        _dice = [
            { val: 0, held: false },
            { val: 0, held: false },
            { val: 0, held: false },
            { val: 0, held: false },
            { val: 0, held: false }
        ];
    }

    function _cloneDice() {
        return _dice.map(function (die) {
            return { val: die.val, held: die.held };
        });
    }

    // Initialize a new game. Optional config: { opponentCount: 0..3, difficulty: "easy"|"medium"|"hard" }.
    function init(options) {
        options = options || {};
        var count = Number.isInteger(options.opponentCount)
            ? Math.max(0, Math.min(MAX_OPPONENT_COUNT, options.opponentCount))
            : DEFAULT_OPPONENT_COUNT;
        var rawDifficulty = (typeof options.difficulty === "string") ? options.difficulty : DEFAULT_DIFFICULTY;
        var difficulty = Object.prototype.hasOwnProperty.call(VALID_DIFFICULTIES, rawDifficulty)
            ? rawDifficulty
            : DEFAULT_DIFFICULTY;

        _resetDice();

        _playerScore = 0;
        _topScore = 0;
        _rollsRemaining = MAX_ROLLS;
        _turnsRemaining = MAX_TURNS;
        _isStarted = false;
        _hasRolledThisTurn = false;
        _bonusReceived = false;
        _selectedCategory = null;
        _catSelected = {};
        _playerScores = {};
        _lastOpponentTurns = [];

        for (var i = 0; i < _categoryNames.length; i++) {
            _catSelected[_categoryNames[i]] = utilities.categoryState.open;
            _playerScores[_categoryNames[i]] = null;
        }

        _opponents = [];
        for (var j = 0; j < count; j++) {
            _opponents.push(new AI.Robot({
                name: "Player " + (j + 2),
                difficulty: difficulty
            }));
        }
        _opponentDifficulty = difficulty;
    }

    // Toggle hold on the specified die (only after rolling and while rolls remain).
    function holdDie(index) {
        if (!_hasRolledThisTurn || _rollsRemaining <= 0 || _turnsRemaining <= 0) {
            return null;
        }
        if (!Number.isInteger(index) || index < 0 || index >= _dice.length) {
            return null;
        }
        var currDie = _dice[index];
        currDie.held = !currDie.held;
        return currDie.held;
    }

    // Select or deselect an open scoring category (at most one active selection).
    function selectCategory(cat) {
        if (!_hasRolledThisTurn || _turnsRemaining <= 0 || !_hasCategory(cat)) {
            return _selectedCategory;
        }
        if (_catSelected[cat] === utilities.categoryState.closed) {
            return _selectedCategory;
        }

        if (_catSelected[cat] === utilities.categoryState.selected) {
            _catSelected[cat] = utilities.categoryState.open;
            _selectedCategory = null;
            return null;
        }

        if (_selectedCategory !== null && _catSelected[_selectedCategory] === utilities.categoryState.selected) {
            _catSelected[_selectedCategory] = utilities.categoryState.open;
        }

        _catSelected[cat] = utilities.categoryState.selected;
        _selectedCategory = cat;
        return _selectedCategory;
    }

    function getSelectedCategory() {
        return _selectedCategory;
    }

    function getNumericScore() {
        return _playerScore;
    }

    // Get the player's current formatted score.
    function getScore() {
        return "Your score: " + _playerScore.toString();
    }

    function getTopScore() {
        return _topScore;
    }

    function getLowerScore() {
        var total = 0;
        for (var i = 0; i < _categoryNames.length; i++) {
            var name = _categoryNames[i];
            if (!Object.prototype.hasOwnProperty.call(_upperCategories, name) && _playerScores[name] !== null) {
                total += _playerScores[name];
            }
        }
        return total;
    }

    function getPlayerScores() {
        var copy = {};
        for (var i = 0; i < _categoryNames.length; i++) {
            var name = _categoryNames[i];
            copy[name] = _playerScores[name];
        }
        return copy;
    }

    function getCategoryPreview(category) {
        if (!_hasRolledThisTurn || !isCategoryAvailable(category)) {
            return null;
        }
        return utilities.scoreRoll(_dice, category);
    }

    function getStandings() {
        var entries = [{
            id: "player",
            name: "You",
            isPlayer: true,
            score: _playerScore,
            upperScore: _topScore,
            hasBonus: _bonusReceived,
            difficulty: null
        }];
        for (var i = 0; i < _opponents.length; i++) {
            var opp = _opponents[i];
            entries.push({
                id: "ai-" + i,
                name: opp.name,
                isPlayer: false,
                score: opp.totalScore,
                upperScore: opp.upperScore,
                hasBonus: opp.hasBonus,
                difficulty: opp.difficulty
            });
        }
        entries.sort(function (a, b) {
            if (b.score !== a.score) {
                return b.score - a.score;
            }
            if (a.isPlayer !== b.isPlayer) {
                return a.isPlayer ? -1 : 1;
            }
            return a.name.localeCompare(b.name);
        });
        for (var r = 0; r < entries.length; r++) {
            entries[r].rank = (r > 0 && entries[r].score === entries[r - 1].score)
                ? entries[r - 1].rank
                : (r + 1);
        }
        return entries;
    }

    function hasBonus() {
        return _bonusReceived;
    }

    function getDice() {
        return _cloneDice();
    }

    function getOpponentCount() {
        return _opponents.length;
    }

    function getDifficulty() {
        return _opponentDifficulty;
    }

    function getOpponent(number) {
        if (!Number.isInteger(number) || number < 0 || number >= _opponents.length) {
            return null;
        }
        return _opponents[number].getSnapshot();
    }

    function getLastOpponentTurns() {
        return _lastOpponentTurns.slice();
    }

    // Determine whether the player can select a category.
    function isCategoryAvailable(id) {
        return _hasCategory(id) && _catSelected[id] !== utilities.categoryState.closed;
    }

    function getCategoryState(id) {
        return _hasCategory(id) ? _catSelected[id] : null;
    }

    // Roll the unheld dice and return snapshots of the results, or null if disallowed.
    function rollDice() {
        if (_rollsRemaining <= 0 || _turnsRemaining <= 0) {
            return null;
        }
        _isStarted = true;
        _hasRolledThisTurn = true;
        _rollsRemaining--;

        for (var i = 0; i < _dice.length; i++) {
            if (!_dice[i].held) {
                _dice[i].val = utilities.generateRoll();
            }
        }
        return _cloneDice();
    }

    // Score the current roll for the specified open category.
    // Returns the category points earned (excluding upper bonus), or null if disallowed.
    function scoreRoll(category) {
        if (!_hasRolledThisTurn || _turnsRemaining <= 0 || !_hasCategory(category)) {
            return null;
        }
        if (_catSelected[category] === utilities.categoryState.closed) {
            return null;
        }

        var diceValue = utilities.scoreRoll(_dice, category);
        _playerScore += diceValue;

        if (_selectedCategory !== null && _catSelected[_selectedCategory] === utilities.categoryState.selected) {
            _catSelected[_selectedCategory] = utilities.categoryState.open;
        }
        _catSelected[category] = utilities.categoryState.closed;
        _playerScores[category] = diceValue;
        _selectedCategory = null;

        if (Object.prototype.hasOwnProperty.call(_upperCategories, category)) {
            _topScore += diceValue;
        }

        if (_topScore >= UPPER_BONUS_THRESHOLD && !_bonusReceived) {
            _playerScore += UPPER_BONUS_POINTS;
            _bonusReceived = true;
        }

        _resetDice();
        _hasRolledThisTurn = false;
        _turnsRemaining--;
        _rollsRemaining = (_turnsRemaining > 0) ? MAX_ROLLS : 0;

        return diceValue;
    }

    // Advance every AI opponent by one turn and return their per-turn summaries.
    function playOpponentsTurn() {
        var summaries = [];
        for (var i = 0; i < _opponents.length; i++) {
            var turn = _opponents[i].takeTurn();
            if (turn) {
                summaries.push({
                    index: i,
                    name: turn.name,
                    category: turn.category,
                    label: turn.label,
                    points: turn.points,
                    bonusAwarded: turn.bonusAwarded,
                    dice: turn.dice.slice(),
                    rollsUsed: turn.rollsUsed,
                    totalScore: turn.totalScore,
                    upperScore: turn.upperScore,
                    hasBonus: turn.hasBonus
                });
            }
        }
        _lastOpponentTurns = summaries;
        return summaries.slice();
    }

    // Get the current total score of the specified AI opponent without mutating state.
    function getOpponentsScore(number) {
        if (!Number.isInteger(number) || number < 0 || number >= _opponents.length) {
            return 0;
        }
        return _opponents[number].totalScore;
    }

    var _returnedObject = {
        init: init,
        holdDie: holdDie,
        selectCategory: selectCategory,
        getSelectedCategory: getSelectedCategory,
        getNumericScore: getNumericScore,
        getScore: getScore,
        getTopScore: getTopScore,
        getLowerScore: getLowerScore,
        getPlayerScores: getPlayerScores,
        getCategoryPreview: getCategoryPreview,
        getStandings: getStandings,
        hasBonus: hasBonus,
        getDice: getDice,
        getOpponentCount: getOpponentCount,
        getDifficulty: getDifficulty,
        getOpponent: getOpponent,
        getLastOpponentTurns: getLastOpponentTurns,
        categoryNames: _categoryNames.slice(),
        categoryLabels: _categoryLabels,
        isCategoryAvailable: isCategoryAvailable,
        getCategoryState: getCategoryState,
        rollDice: rollDice,
        scoreRoll: scoreRoll,
        playOpponentsTurn: playOpponentsTurn,
        getOpponentsScore: getOpponentsScore
    };

    Object.defineProperties(_returnedObject, {
        rolls: {
            get: function () { return _rollsRemaining; }
        },
        turns: {
            get: function () { return _turnsRemaining; }
        },
        isStarted: {
            get: function () { return _isStarted; }
        },
        hasRolled: {
            get: function () { return _hasRolledThisTurn; }
        }
    });

    return _returnedObject;
})();
