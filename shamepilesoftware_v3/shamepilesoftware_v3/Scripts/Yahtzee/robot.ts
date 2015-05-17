module AI {

    export class Robot {
        private _dice: Array<{ val: number; held: boolean }>;
        private _totalScore: number;

        constructor() {
            this._dice = new Array< { val: number; held: boolean }>();
            this._totalScore = 0;

            for (var i = 0; i < 5; i++) {
                this._dice.push({ val: 0, held: false });
            }
        }

        public roll(): number {
            var total: number = 0;
            var utilities: any = (<any>window).utilities;

            for (var i = 0; i < 5; i++) {
                var val: number = utilities.generateRoll();
                this._dice[i].val = val;
                total += val;
            }

            this._totalScore += total;
            return total;
        }
    }
}