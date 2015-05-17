var AI;
(function (AI) {
    var Robot = (function () {
        function Robot() {
            this._dice = new Array();
            this._totalScore = 0;
            for (var i = 0; i < 5; i++) {
                this._dice.push({ val: 0, held: false });
            }
        }
        Robot.prototype.roll = function () {
            var total = 0;
            var utilities = window.utilities;
            for (var i = 0; i < 5; i++) {
                var val = utilities.generateRoll();
                this._dice[i].val = val;
                total += val;
            }
            this._totalScore += total;
            return total;
        };
        return Robot;
    })();
    AI.Robot = Robot;
})(AI || (AI = {}));
//# sourceMappingURL=robot.js.map