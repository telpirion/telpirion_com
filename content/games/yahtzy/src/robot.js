var AI;
(function (AI) {
    "use strict";

    var CATEGORY_NAMES = [
        "Ones", "Twos", "Threes", "Fours", "Fives", "Sixes",
        "ThreeKind", "FourKind", "Small", "Large", "FullHouse", "Chance", "Yahtzee"
    ];

    var CATEGORY_LABELS = {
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

    var NUM_CATEGORIES = CATEGORY_NAMES.length;
    var ALL_OPEN_MASK = (1 << NUM_CATEGORIES) - 1;
    var FULL_HOLD_MASK = 31;
    var MAX_ROLLS = 3;
    var UPPER_COUNT = 6;
    var UPPER_BONUS_THRESHOLD = 63;
    var UPPER_BONUS_POINTS = 35;

    // Approximate reservation values (expected average scores under strong play)
    // indexed to match CATEGORY_NAMES: Ones..Sixes, 3K, 4K, Small, Large, FH, Chance, Yahtzee.
    var BASELINES = [
        2.1, 5.2, 8.5, 11.9, 15.2, 18.6,
        21.5, 13.0, 29.0, 32.5, 22.4, 21.8, 16.5
    ];

    var VALID_DIFFICULTIES = {
        easy: true,
        medium: true,
        hard: true
    };

    // Base-7 encoding of 0..5 sorted faces in 1..6. Max key is [6,6,6,6,6] => 16806.
    var MAX_KEY = 16807;

    // Lazily initialized lookup tables shared across all Robot instances.
    var _tablesReady = false;
    var _states = [];          // 252 sorted 5-face arrays
    var _stateIndex = null;    // Int16Array(MAX_KEY) -> 0..251 or -1
    var _scores = null;        // Int16Array(252 * 13)
    var _keeps = [];           // 462 sorted 0..5-face arrays
    var _keepIndex = null;     // Int16Array(MAX_KEY) -> 0..461 or -1
    var _stateKeeps = [];      // 252 -> Uint16Array of unique keep indices reachable from state
    var _keepNextStates = [];  // 462 -> Uint8Array of reachable next state indices
    var _keepNextProbs = [];   // 462 -> Float64Array of transition probabilities

    function _encodeSorted(faces) {
        var key = 0;
        for (var i = 0; i < faces.length; i++) {
            key = key * 7 + faces[i];
        }
        return key;
    }

    function _encodeUnsortedFive(a, b, c, d, e) {
        var arr = [a, b, c, d, e];
        for (var i = 1; i < 5; i++) {
            var cur = arr[i];
            var j = i - 1;
            while (j >= 0 && arr[j] > cur) {
                arr[j + 1] = arr[j];
                j--;
            }
            arr[j + 1] = cur;
        }
        return ((((arr[0] * 7 + arr[1]) * 7 + arr[2]) * 7 + arr[3]) * 7 + arr[4]);
    }

    function _ensureTables() {
        if (_tablesReady) {
            return;
        }

        _stateIndex = new Int16Array(MAX_KEY);
        _stateIndex.fill(-1);
        _keepIndex = new Int16Array(MAX_KEY);
        _keepIndex.fill(-1);

        // Enumerate all 462 sorted multisets of size 0..5 (kept subsets).
        function buildKeeps(startFace, remaining, current) {
            if (remaining === 0) {
                var copy = current.slice();
                _keepIndex[_encodeSorted(copy)] = _keeps.length;
                _keeps.push(copy);
                return;
            }
            for (var f = startFace; f <= 6; f++) {
                current.push(f);
                buildKeeps(f, remaining - 1, current);
                current.pop();
            }
        }
        for (var len = 0; len <= 5; len++) {
            buildKeeps(1, len, []);
        }

        // Enumerate all 252 sorted 5-dice states and precompute category scores via utilities.
        function buildStates(startFace, remaining, current) {
            if (remaining === 0) {
                var copy = current.slice();
                _stateIndex[_encodeSorted(copy)] = _states.length;
                _states.push(copy);
                return;
            }
            for (var f = startFace; f <= 6; f++) {
                current.push(f);
                buildStates(f, remaining - 1, current);
                current.pop();
            }
        }
        buildStates(1, 5, []);

        var numStates = _states.length;
        _scores = new Int16Array(numStates * NUM_CATEGORIES);
        for (var s = 0; s < numStates; s++) {
            var st = _states[s];
            var diceObjs = [
                { val: st[0] }, { val: st[1] }, { val: st[2] },
                { val: st[3] }, { val: st[4] }
            ];
            for (var c = 0; c < NUM_CATEGORIES; c++) {
                _scores[s * NUM_CATEGORIES + c] = utilities.scoreRoll(diceObjs, CATEGORY_NAMES[c]);
            }
        }

        // Map each 5-dice state to its unique reachable kept multisets across all 32 hold masks.
        var seenKeep = new Uint8Array(_keeps.length);
        for (var si = 0; si < numStates; si++) {
            var faces = _states[si];
            var list = [];
            for (var mask = 0; mask < 32; mask++) {
                var key = 0;
                for (var bit = 0; bit < 5; bit++) {
                    if (mask & (1 << bit)) {
                        key = key * 7 + faces[bit];
                    }
                }
                var ki = _keepIndex[key];
                if (!seenKeep[ki]) {
                    seenKeep[ki] = 1;
                    list.push(ki);
                }
            }
            for (var li = 0; li < list.length; li++) {
                seenKeep[list[li]] = 0;
            }
            _stateKeeps.push(new Uint16Array(list));
        }

        // Precompute exact transition distributions for each of the 462 kept multisets.
        var counts = new Int32Array(numStates);
        var touched = [];
        var scratch = [0, 0, 0, 0, 0];

        function fillRerolls(pos) {
            if (pos === 5) {
                var dest = _stateIndex[_encodeUnsortedFive(
                    scratch[0], scratch[1], scratch[2], scratch[3], scratch[4]
                )];
                if (counts[dest] === 0) {
                    touched.push(dest);
                }
                counts[dest]++;
                return;
            }
            for (var f = 1; f <= 6; f++) {
                scratch[pos] = f;
                fillRerolls(pos + 1);
            }
        }

        for (var k = 0; k < _keeps.length; k++) {
            var kept = _keeps[k];
            for (var p = 0; p < kept.length; p++) {
                scratch[p] = kept[p];
            }
            touched.length = 0;
            fillRerolls(kept.length);

            var totalOutcomes = Math.pow(6, 5 - kept.length);
            var nextStates = new Uint8Array(touched.length);
            var nextProbs = new Float64Array(touched.length);
            for (var t = 0; t < touched.length; t++) {
                var dIdx = touched[t];
                nextStates[t] = dIdx;
                nextProbs[t] = counts[dIdx] / totalOutcomes;
                counts[dIdx] = 0;
            }
            _keepNextStates.push(nextStates);
            _keepNextProbs.push(nextProbs);
        }

        _tablesReady = true;
    }

    function _normalizeDifficulty(difficulty) {
        if (typeof difficulty === "string" && Object.prototype.hasOwnProperty.call(VALID_DIFFICULTIES, difficulty)) {
            return difficulty;
        }
        return "hard";
    }

    function _expectedBonus(openMask, upperScore, hasBonus) {
        if (hasBonus || upperScore >= UPPER_BONUS_THRESHOLD) {
            return UPPER_BONUS_POINTS;
        }
        var parRem = 0;
        var maxRem = 0;
        var varRem = 0;
        var openCnt = 0;
        for (var i = 0; i < UPPER_COUNT; i++) {
            if (openMask & (1 << i)) {
                var face = i + 1;
                parRem += 3 * face;
                maxRem += 5 * face;
                varRem += face * face * 1.3225; // (1.15 * face)^2
                openCnt++;
            }
        }
        if (openCnt === 0 || upperScore + maxRem < UPPER_BONUS_THRESHOLD) {
            return 0;
        }
        var margin = (upperScore + parRem) - UPPER_BONUS_THRESHOLD;
        var scale = Math.max(2.0, Math.sqrt(varRem) * 0.65);
        return UPPER_BONUS_POINTS / (1 + Math.exp(-margin / scale));
    }

    function _categoryBaseline(catIdx, turnsLeft) {
        if (turnsLeft <= 1) {
            return 0;
        }
        var base = BASELINES[catIdx];
        if (catIdx === 12) {
            // Yahtzee reservation value tapers as fewer turns remain to hit five-of-a-kind.
            return base * Math.min(1, (turnsLeft - 1) / 8);
        }
        return base;
    }

    function _countOpen(openMask) {
        var n = 0;
        for (var i = 0; i < NUM_CATEGORIES; i++) {
            if (openMask & (1 << i)) {
                n++;
            }
        }
        return n;
    }

    function _extractFaces(dice) {
        var faces = [0, 0, 0, 0, 0];
        for (var i = 0; i < 5; i++) {
            var entry = dice[i];
            faces[i] = (entry && typeof entry === "object") ? entry.val : entry;
        }
        return faces;
    }

    function _evaluateTerminalValues(openMask, upperScore, hasBonus, difficulty) {
        var numStates = _states.length;
        var v0 = new Float64Array(numStates);
        var bestCat = new Int8Array(numStates);
        var turnsLeft = _countOpen(openMask);

        var useStrategy = (difficulty === "hard");
        var bonusWeight = (difficulty === "hard") ? 1.0 : 0.0;
        var oppWeight = (difficulty === "hard") ? 1.0 : 0.0;
        var bonusBefore = useStrategy ? _expectedBonus(openMask, upperScore, hasBonus) : 0;

        // Precompute open category baselines.
        var openCats = [];
        var catBaseline = new Float64Array(NUM_CATEGORIES);
        for (var c = 0; c < NUM_CATEGORIES; c++) {
            if (openMask & (1 << c)) {
                openCats.push(c);
                catBaseline[c] = useStrategy ? oppWeight * _categoryBaseline(c, turnsLeft) : 0;
            }
        }

        for (var s = 0; s < numStates; s++) {
            var row = s * NUM_CATEGORIES;
            var bestVal = -Infinity;
            var bestRaw = -1;
            var chosen = openCats[0];

            for (var oi = 0; oi < openCats.length; oi++) {
                var ci = openCats[oi];
                var raw = _scores[row + ci];
                var val;
                if (!useStrategy) {
                    var immediate = (!hasBonus && ci < UPPER_COUNT && upperScore + raw >= UPPER_BONUS_THRESHOLD)
                        ? UPPER_BONUS_POINTS : 0;
                    val = raw + immediate;
                } else {
                    var bonusDelta = 0;
                    if (!hasBonus && ci < UPPER_COUNT) {
                        var newUpper = upperScore + raw;
                        var newMask = openMask & ~(1 << ci);
                        var bonusAfter = (newUpper >= UPPER_BONUS_THRESHOLD)
                            ? UPPER_BONUS_POINTS
                            : _expectedBonus(newMask, newUpper, false);
                        bonusDelta = bonusWeight * (bonusAfter - bonusBefore);
                    }
                    val = raw + bonusDelta - catBaseline[ci];
                }
                if (val > bestVal + 1e-9 || (Math.abs(val - bestVal) <= 1e-9 && raw > bestRaw)) {
                    bestVal = val;
                    bestRaw = raw;
                    chosen = ci;
                }
            }
            v0[s] = bestVal;
            bestCat[s] = chosen;
        }
        return { v0: v0, bestCat: bestCat };
    }

    function _keepEV(keepIdx, stateValues) {
        var nextStates = _keepNextStates[keepIdx];
        var nextProbs = _keepNextProbs[keepIdx];
        var ev = 0;
        for (var i = 0; i < nextStates.length; i++) {
            ev += nextProbs[i] * stateValues[nextStates[i]];
        }
        return ev;
    }

    function _bestKeepForState(stateIdx, stateValues, precomputedKeepEV, jitter) {
        var keeps = _stateKeeps[stateIdx];
        var bestKeep = keeps[0];
        var bestEV = -Infinity;
        var bestLen = -1;
        for (var i = 0; i < keeps.length; i++) {
            var ki = keeps[i];
            var ev = precomputedKeepEV ? precomputedKeepEV[ki] : _keepEV(ki, stateValues);
            if (jitter > 0) {
                ev += (Math.random() - 0.5) * jitter;
            }
            var keptLen = _keeps[ki].length;
            // On ties, prefer holding more dice (so already-optimal hands stop early).
            if (ev > bestEV + 1e-9 || (Math.abs(ev - bestEV) <= 1e-9 && keptLen > bestLen)) {
                bestEV = ev;
                bestKeep = ki;
                bestLen = keptLen;
            }
        }
        return { keepIdx: bestKeep, ev: bestEV };
    }

    function _keepToOriginalMask(faces, keptFaces) {
        var need = [0, 0, 0, 0, 0, 0, 0];
        for (var i = 0; i < keptFaces.length; i++) {
            need[keptFaces[i]]++;
        }
        var mask = 0;
        for (var d = 0; d < 5; d++) {
            var f = faces[d];
            if (need[f] > 0) {
                mask |= (1 << d);
                need[f]--;
            }
        }
        return mask;
    }

    function _maskToBooleans(mask) {
        return [
            Boolean(mask & 1),
            Boolean(mask & 2),
            Boolean(mask & 4),
            Boolean(mask & 8),
            Boolean(mask & 16)
        ];
    }

    function Robot(options) {
        options = options || {};
        this._name = (typeof options.name === "string" && options.name.length > 0)
            ? options.name
            : "Robot";
        this._difficulty = _normalizeDifficulty(options.difficulty);
        this.reset();
    }

    Robot.prototype.reset = function () {
        this._dice = [];
        for (var i = 0; i < 5; i++) {
            this._dice.push({ val: 0, held: false });
        }
        this._scores = {};
        for (var c = 0; c < NUM_CATEGORIES; c++) {
            this._scores[CATEGORY_NAMES[c]] = null;
        }
        this._openMask = ALL_OPEN_MASK;
        this._totalScore = 0;
        this._upperScore = 0;
        this._hasBonus = false;
        this._turnsPlayed = 0;
        this._lastTurn = null;
    };

    // Choose the best hold mask (0..31) for the given 5 dice and remaining rerolls (1 or 2).
    Robot.prototype.chooseHold = function (dice, rollsLeft) {
        _ensureTables();
        if (this._openMask === 0 || rollsLeft <= 0) {
            return { mask: FULL_HOLD_MASK, held: _maskToBooleans(FULL_HOLD_MASK), ev: 0 };
        }
        if (!Array.isArray(dice) || dice.length !== 5) {
            return { mask: 0, held: _maskToBooleans(0), ev: 0 };
        }
        var faces = _extractFaces(dice);
        if (!utilities.isValidDice([
            { val: faces[0] }, { val: faces[1] }, { val: faces[2] }, { val: faces[3] }, { val: faces[4] }
        ])) {
            return { mask: 0, held: _maskToBooleans(0), ev: 0 };
        }
        var stateIdx = _stateIndex[_encodeUnsortedFive(faces[0], faces[1], faces[2], faces[3], faces[4])];
        var terminal = _evaluateTerminalValues(this._openMask, this._upperScore, this._hasBonus, this._difficulty);
        return this._chooseHoldWithTerminal(faces, stateIdx, rollsLeft, terminal.v0, null);
    };

    Robot.prototype._chooseHoldWithTerminal = function (faces, stateIdx, rollsLeft, v0, v1) {
        var useTwoStep = (rollsLeft >= 2 && this._difficulty === "hard");
        var choice;
        if (useTwoStep) {
            var targetV1 = v1;
            if (!targetV1) {
                var keepEV1 = new Float64Array(_keeps.length);
                for (var k = 0; k < _keeps.length; k++) {
                    keepEV1[k] = _keepEV(k, v0);
                }
                targetV1 = new Float64Array(_states.length);
                for (var s = 0; s < _states.length; s++) {
                    targetV1[s] = _bestKeepForState(s, v0, keepEV1).ev;
                }
            }
            choice = _bestKeepForState(stateIdx, targetV1, null, 0);
        } else {
            var jitter = (this._difficulty === "easy") ? 28 : 0;
            choice = _bestKeepForState(stateIdx, v0, null, jitter);
        }
        var mask = _keepToOriginalMask(faces, _keeps[choice.keepIdx]);
        return {
            mask: mask,
            held: _maskToBooleans(mask),
            ev: choice.ev
        };
    };

    // Choose the best open category to score the given 5 dice.
    Robot.prototype.chooseCategory = function (dice) {
        _ensureTables();
        if (this._openMask === 0 || !Array.isArray(dice) || dice.length !== 5) {
            return null;
        }
        var faces = _extractFaces(dice);
        if (!utilities.isValidDice([
            { val: faces[0] }, { val: faces[1] }, { val: faces[2] }, { val: faces[3] }, { val: faces[4] }
        ])) {
            return null;
        }
        var stateIdx = _stateIndex[_encodeUnsortedFive(faces[0], faces[1], faces[2], faces[3], faces[4])];
        var terminal = _evaluateTerminalValues(this._openMask, this._upperScore, this._hasBonus, this._difficulty);
        var catIdx = terminal.bestCat[stateIdx];
        var catName = CATEGORY_NAMES[catIdx];
        return {
            category: catName,
            label: CATEGORY_LABELS[catName],
            points: _scores[stateIdx * NUM_CATEGORIES + catIdx],
            value: terminal.v0[stateIdx]
        };
    };

    // Play one complete turn (up to 3 rolls) and score one open category.
    Robot.prototype.takeTurn = function () {
        _ensureTables();
        if (this._openMask === 0 || this._turnsPlayed >= NUM_CATEGORIES) {
            return null;
        }

        var terminal = _evaluateTerminalValues(this._openMask, this._upperScore, this._hasBonus, this._difficulty);
        var v0 = terminal.v0;
        var v1 = null;
        if (this._difficulty === "hard") {
            var keepEV1 = new Float64Array(_keeps.length);
            for (var k = 0; k < _keeps.length; k++) {
                keepEV1[k] = _keepEV(k, v0);
            }
            v1 = new Float64Array(_states.length);
            for (var s = 0; s < _states.length; s++) {
                v1[s] = _bestKeepForState(s, v0, keepEV1).ev;
            }
        }

        var holdMask = 0;
        var rollsUsed = 0;
        var rollHistory = [];
        var faces = [0, 0, 0, 0, 0];

        for (var r = 0; r < MAX_ROLLS; r++) {
            rollsUsed++;
            for (var d = 0; d < 5; d++) {
                if (!(holdMask & (1 << d))) {
                    this._dice[d].val = utilities.generateRoll();
                }
                faces[d] = this._dice[d].val;
            }

            var rollsLeft = MAX_ROLLS - rollsUsed;
            if (rollsLeft > 0) {
                var stateIdx = _stateIndex[_encodeUnsortedFive(faces[0], faces[1], faces[2], faces[3], faces[4])];
                var decision = this._chooseHoldWithTerminal(faces, stateIdx, rollsLeft, v0, v1);
                holdMask = decision.mask;
                for (var h = 0; h < 5; h++) {
                    this._dice[h].held = Boolean(holdMask & (1 << h));
                }
                rollHistory.push({ dice: faces.slice(), heldMask: holdMask });
                if (holdMask === FULL_HOLD_MASK) {
                    break;
                }
            } else {
                for (var u = 0; u < 5; u++) {
                    this._dice[u].held = false;
                }
                rollHistory.push({ dice: faces.slice(), heldMask: FULL_HOLD_MASK });
            }
        }

        var finalStateIdx = _stateIndex[_encodeUnsortedFive(faces[0], faces[1], faces[2], faces[3], faces[4])];
        var catIdx = terminal.bestCat[finalStateIdx];
        if (this._difficulty === "easy") {
            var bestNoisy = -Infinity;
            var row = finalStateIdx * NUM_CATEGORIES;
            for (var ec = 0; ec < NUM_CATEGORIES; ec++) {
                if (this._openMask & (1 << ec)) {
                    var noisy = _scores[row + ec] + (Math.random() - 0.5) * 18;
                    if (noisy > bestNoisy) {
                        bestNoisy = noisy;
                        catIdx = ec;
                    }
                }
            }
        }
        var catName = CATEGORY_NAMES[catIdx];
        var points = _scores[finalStateIdx * NUM_CATEGORIES + catIdx];

        this._openMask &= ~(1 << catIdx);
        this._scores[catName] = points;
        this._totalScore += points;
        this._turnsPlayed++;

        var bonusAwarded = false;
        if (catIdx < UPPER_COUNT) {
            this._upperScore += points;
            if (!this._hasBonus && this._upperScore >= UPPER_BONUS_THRESHOLD) {
                this._hasBonus = true;
                this._totalScore += UPPER_BONUS_POINTS;
                bonusAwarded = true;
            }
        }

        this._lastTurn = {
            name: this._name,
            category: catName,
            label: CATEGORY_LABELS[catName],
            points: points,
            bonusAwarded: bonusAwarded,
            dice: faces.slice(),
            rollsUsed: rollsUsed,
            rollHistory: rollHistory,
            totalScore: this._totalScore,
            upperScore: this._upperScore,
            hasBonus: this._hasBonus
        };
        return this._lastTurn;
    };

    // Backwards-compatible alias for takeTurn().
    Robot.prototype.roll = function () {
        var result = this.takeTurn();
        return result ? result.points : 0;
    };

    Robot.prototype.getScores = function () {
        var copy = {};
        for (var c = 0; c < NUM_CATEGORIES; c++) {
            var name = CATEGORY_NAMES[c];
            copy[name] = this._scores[name];
        }
        return copy;
    };

    Robot.prototype.getSnapshot = function () {
        var last = this._lastTurn ? {
            name: this._lastTurn.name,
            category: this._lastTurn.category,
            label: this._lastTurn.label,
            points: this._lastTurn.points,
            bonusAwarded: this._lastTurn.bonusAwarded,
            dice: this._lastTurn.dice.slice(),
            rollsUsed: this._lastTurn.rollsUsed,
            totalScore: this._lastTurn.totalScore,
            upperScore: this._lastTurn.upperScore,
            hasBonus: this._lastTurn.hasBonus
        } : null;
        return {
            name: this._name,
            difficulty: this._difficulty,
            totalScore: this._totalScore,
            upperScore: this._upperScore,
            hasBonus: this._hasBonus,
            turnsPlayed: this._turnsPlayed,
            scores: this.getScores(),
            lastTurn: last
        };
    };

    Object.defineProperties(Robot.prototype, {
        name: {
            get: function () { return this._name; },
            enumerable: true
        },
        difficulty: {
            get: function () { return this._difficulty; },
            enumerable: true
        },
        totalScore: {
            get: function () { return this._totalScore; },
            enumerable: true
        },
        upperScore: {
            get: function () { return this._upperScore; },
            enumerable: true
        },
        hasBonus: {
            get: function () { return this._hasBonus; },
            enumerable: true
        },
        turnsPlayed: {
            get: function () { return this._turnsPlayed; },
            enumerable: true
        },
        lastTurn: {
            get: function () { return this._lastTurn; },
            enumerable: true
        }
    });

    AI.Robot = Robot;
    AI.CATEGORY_NAMES = CATEGORY_NAMES.slice();
    AI.CATEGORY_LABELS = CATEGORY_LABELS;
})(AI || (AI = {}));
