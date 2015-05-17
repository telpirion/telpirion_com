var Modulus;
(function (Modulus) {
    var Resources;
    (function (Resources) {
        var Constants = (function () {
            function Constants() {
            }
            Constants.Menu = {
                menu: "Menu",
                loadGame: "Load game",
                createCharacter: "Create new character"
            };
            Constants.Game = {
                playingGame: "Playing game"
            };
            Constants.Character = {
                roll: "Roll",
                keep: "Keep this chararacter"
            };
            Constants.CharacterSelect = {
                characterName: "Character name:",
                level: "Level",
                selectCharacter: "Select a character",
                playGame: "Start the game",
                maxHP: "Max hit points:"
            };
            return Constants;
        })();
        Resources.Constants = Constants;
        angular.module("Modulus").constant("Constants", Constants);
    })(Resources = Modulus.Resources || (Modulus.Resources = {}));
})(Modulus || (Modulus = {}));
//# sourceMappingURL=ModulusResources.js.map