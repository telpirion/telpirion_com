///<reference path="../../Scripts/typings/angularjs/angular.d.ts" />
///<reference path="../../Scripts/d20.ts" />
module Modulus.Services {

    // A service that generates d20 Rules objects.
    export class D20Service {
        public CharacterFactory(name: string, classType: d20Rules.CharacterClassType): d20Rules.Character {
            var characterClass: d20Rules.CharacterClass;
            var character: d20Rules.Character;
            switch (classType) {
                case d20Rules.CharacterClassType.Fighter:
                    characterClass = new d20Rules.Fighter();
                    break;
                case d20Rules.CharacterClassType.Mage:
                    characterClass = new d20Rules.Mage();
                    break;
                default:
                    characterClass = new d20Rules.CharacterClass("unknown", 3);
                    break;
            }
            character = new d20Rules.Character(name, characterClass, 1);
            return character;
        }

        public MonsterFactory(name: string, monsterType: d20Rules.MonsterType): d20Rules.Character {
            return this.CharacterFactory(
                name,
                d20Rules.CharacterClassType.Fighter);
        }
    }

    // A service for storing player settings like characters,
    // game states, etc.
    export class PlayerSettingsService {
        public static $inject: string[] = [];

        private CHAR_KEY: string = "ModulusCharacter";

        constructor() {
        }

        public saveCharacter(character: d20Rules.Character) {
            var characterString = angular.toJson(character);
            window.localStorage.setItem(this.CHAR_KEY, characterString);
        }

        public loadCharacter(): d20Rules.Character {
            var characterString = window.localStorage.getItem(this.CHAR_KEY);
            var character: d20Rules.Character = characterString ?
                d20Rules.Character.fromJson(characterString) : undefined;
            return character;
        }
    }

    angular.module("Modulus")
        .service("d20Service", Services.D20Service)
        .service("playerSettings", Services.PlayerSettingsService);
} 