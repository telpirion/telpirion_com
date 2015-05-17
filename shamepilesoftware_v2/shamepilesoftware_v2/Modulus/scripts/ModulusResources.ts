module Modulus.Resources {
    export class Constants {

        public static Menu: Object = {
            menu: "Menu",
            loadGame: "Load game",
            createCharacter: "Create new character"
        }

        public static Game: Object = {
            playingGame: "Playing game"
        }
        
        public static Character: Object = {
            roll: "Roll",
            keep: "Keep this chararacter"
        }

        public static CharacterSelect: Object = {
            characterName: "Character name:",
            level: "Level",
            selectCharacter: "Select a character",
            playGame: "Start the game",
            maxHP: "Max hit points:"
        }
    }

    angular.module("Modulus").constant("Constants", Constants);
} 