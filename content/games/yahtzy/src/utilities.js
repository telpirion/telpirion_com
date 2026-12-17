var utilities = (function () {
    "use strict";

    var _categoryState = {
        open: "open",
        closed: "closed",
        selected: "selected"
    };

    function _zeroResult() {
        return [{ val: 0 }];
    }

    function _isValidDice(diceVals) {
        if (!Array.isArray(diceVals) || diceVals.length !== 5) {
            return false;
        }
        for (var i = 0; i < diceVals.length; i++) {
            var die = diceVals[i];
            if (!die || !Number.isInteger(die.val) || die.val < 1 || die.val > 6) {
                return false;
            }
        }
        return true;
    }

    // Return a sorted copy of the dice in ascending order without mutating input.
    function _sortDice(dice) {
        return dice.slice().sort(function (a, b) {
            return a.val - b.val;
        });
    }

    function _countFaces(diceVals) {
        var counts = [0, 0, 0, 0, 0, 0, 0];
        for (var i = 0; i < diceVals.length; i++) {
            counts[diceVals[i].val]++;
        }
        return counts;
    }

    function _longestRun(counts) {
        var best = 0;
        var current = 0;
        for (var face = 1; face <= 6; face++) {
            if (counts[face] > 0) {
                current++;
                if (current > best) {
                    best = current;
                }
            } else {
                current = 0;
            }
        }
        return best;
    }

    // Get the adjacent differences of the sorted dice, as a string.
    function getRelationships(diceVals) {
        var sorted = _sortDice(diceVals);
        var pattern = "";
        for (var i = 0; i < sorted.length - 1; i++) {
            pattern += (sorted[i + 1].val - sorted[i].val).toString();
        }
        return pattern;
    }

    // Determine whether the roll is a full house (strictly 3 of one face and 2 of another).
    function validateFullHouse(diceVals) {
        if (!_isValidDice(diceVals)) {
            return _zeroResult();
        }
        var counts = _countFaces(diceVals);
        var hasThree = false;
        var hasTwo = false;
        for (var face = 1; face <= 6; face++) {
            if (counts[face] === 3) {
                hasThree = true;
            } else if (counts[face] === 2) {
                hasTwo = true;
            }
        }
        return (hasThree && hasTwo) ? [{ val: 25 }] : _zeroResult();
    }

    // Determine whether the roll can be scored as a straight.
    function validateStraightCategory(diceVals, type) {
        if (!_isValidDice(diceVals)) {
            return _zeroResult();
        }
        var run = _longestRun(_countFaces(diceVals));
        switch (type) {
            case "Small":
                return (run >= 4) ? [{ val: 30 }] : _zeroResult();
            case "Large":
                return (run === 5) ? [{ val: 40 }] : _zeroResult();
            default:
                return _zeroResult();
        }
    }

    // Determine whether the dice can be scored as a kinds category.
    function validateKindsCategory(diceVals, type) {
        if (!_isValidDice(diceVals)) {
            return _zeroResult();
        }
        var counts = _countFaces(diceVals);
        var maxCount = 0;
        for (var face = 1; face <= 6; face++) {
            if (counts[face] > maxCount) {
                maxCount = counts[face];
            }
        }
        switch (type) {
            case "ThreeKind":
                return (maxCount >= 3) ? _sortDice(diceVals) : _zeroResult();
            case "FourKind":
                return (maxCount >= 4) ? _sortDice(diceVals) : _zeroResult();
            case "Yahtzee":
                return (maxCount === 5) ? [{ val: 50 }] : _zeroResult();
            default:
                return _zeroResult();
        }
    }

    // Count the occurrences of the specified number.
    function validateNumberCategory(diceVals, num) {
        if (!_isValidDice(diceVals) || !Number.isInteger(num) || num < 1 || num > 6) {
            return [];
        }
        var scoredVals = [];
        for (var i = 0; i < diceVals.length; i++) {
            if (diceVals[i].val === num) {
                scoredVals.push(diceVals[i]);
            }
        }
        return scoredVals;
    }

    // Check that the dice can be scored as the category without mutating diceVals.
    function validateRoll(diceVals, type) {
        if (!_isValidDice(diceVals)) {
            return _zeroResult();
        }
        switch (type) {
            case "Ones":
                return validateNumberCategory(diceVals, 1);
            case "Twos":
                return validateNumberCategory(diceVals, 2);
            case "Threes":
                return validateNumberCategory(diceVals, 3);
            case "Fours":
                return validateNumberCategory(diceVals, 4);
            case "Fives":
                return validateNumberCategory(diceVals, 5);
            case "Sixes":
                return validateNumberCategory(diceVals, 6);
            case "ThreeKind":
                return validateKindsCategory(diceVals, "ThreeKind");
            case "FourKind":
                return validateKindsCategory(diceVals, "FourKind");
            case "Yahtzee":
                return validateKindsCategory(diceVals, "Yahtzee");
            case "Small":
                return validateStraightCategory(diceVals, "Small");
            case "Large":
                return validateStraightCategory(diceVals, "Large");
            case "FullHouse":
                return validateFullHouse(diceVals);
            case "Chance":
                return _sortDice(diceVals);
            default:
                return _zeroResult();
        }
    }

    // Add up the roll scored for the given category.
    function scoreRoll(diceVals, type) {
        var scoredValues = validateRoll(diceVals, type);
        var score = 0;
        for (var i = 0; i < scoredValues.length; i++) {
            score += Number(scoredValues[i].val);
        }
        return score;
    }

    // Returns an integer between one and six.
    function generateRoll() {
        return Math.floor(Math.random() * 6) + 1;
    }

    return {
        categoryState: _categoryState,
        isValidDice: _isValidDice,
        getRelationships: getRelationships,
        validateFullHouse: validateFullHouse,
        validateStraightCategory: validateStraightCategory,
        validateKindsCategory: validateKindsCategory,
        validateNumberCategory: validateNumberCategory,
        validateRoll: validateRoll,
        scoreRoll: scoreRoll,
        generateRoll: generateRoll
    };
})();
