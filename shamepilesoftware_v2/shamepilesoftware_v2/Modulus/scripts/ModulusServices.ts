///<reference path="../../Scripts/typings/angularjs/angular.d.ts" />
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
        public static RollDice(diceType: number, numRolls: number): number {
            var accumulator = 0;
            for (var i = 0; i < numRolls; i++) {
                accumulator += Math.floor((Math.random() * diceType) + 1); // floor() will round down to 0.
            }
            return accumulator;
        }
    }

    // A namespace that contains all of the d20 rules.
    export module d20Rules {
        export interface ICharacterClass {
            name: string;
            hitDice: number;
        }

        export class CharacterClass implements ICharacterClass {
            private _name;
            private _hitDice;

            constructor(name: string, hitDice: number) {
                this._name = name;
                this._hitDice = hitDice;
            }

            public get name(): string {
                return this._name;
            }
            public get hitDice(): number {
                return this._hitDice;
            }

            public static fromJson(data: any) {
                var characterClass: CharacterClass = new CharacterClass(data._name, data._hitDice);
                return characterClass;
            }
        }

        export class Fighter extends CharacterClass {
            constructor() {
                super("Fighter", 10);
            }
        }

        export class Mage extends CharacterClass {
            constructor() {
                super("Mage", 4);
            }
        }

        export enum CharacterClassType {
            "Fighter",
            "Mage"
        }

        export interface ICharacter {
            name: string;
            str: number;
            dex: number;
            con: number;
            int: number;
            wis: number;
            cha: number;
            characterClass: CharacterClass;
            maxHP: number;
            currentHP: number;
            level: number;
            takeDamage: (damage: number) => void;
        }

        export class Character implements ICharacter {
            private _name: string;
            private _str: number;
            private _dex: number;
            private _con: number;
            private _int: number;
            private _wis: number;
            private _cha: number;
            private _charClass: CharacterClass;
            private _maxHP: number;
            private _currentHP: number;
            private _level: number;

            constructor(name: string);
            constructor(name: string, charClass: CharacterClass, level: number);
            constructor(name?: string, charClass?: CharacterClass, level?: number){
                this._name = name || "NPC";
                this._charClass = charClass || new CharacterClass("NPC", 4); // TODO. replace with an NPC class.
                this._level = level || 1;
                this._str = getStat(18, 3);
                this._dex = getStat(18, 3);
                this._con = getStat(18, 3);
                this._int = getStat(18, 3);
                this._wis = getStat(18, 3);
                this._cha = getStat(18, 3);
                this._maxHP = getHitPoints(this._level, this._charClass.hitDice);
                this._currentHP = this._maxHP;
            }

            public get name(): string {
                return this._name;
            }
            public get str(): number {
                return this._str;
            }
            public get dex(): number {
                return this._dex;
            }
            public get con(): number {
                return this._con;
            }
            public get int(): number {
                return this._int;
            }
            public get wis(): number {
                return this._wis;
            }
            public get cha(): number {
                return this._cha;
            }
            public get maxHP(): number {
                return this._maxHP;
            }
            public get currentHP(): number {
                return this._currentHP;
            }
            public get characterClass(): CharacterClass {
                return this._charClass;
            }
            public get level(): number {
                return this._level;
            }

            public takeDamage(damage: number) {
                this._currentHP -= damage;
            }

            public static fromJson(data: string): Character {
                
                var charData: any = angular.fromJson(data);
                var char: Character = new Character(charData["_name"]);
                char._cha = charData._cha;
                char._con = charData._con;
                char._charClass = CharacterClass.fromJson(charData._charClass);
                char._dex = charData._dex;
                char._maxHP = charData._maxHP;
                char._currentHP = char._maxHP;
                char._int = charData._int;
                char._level = charData._level;
                char._str = charData._str;
                char._wis = charData._wis;

                return char;
            }
        }

        function getStat(max: number, min: number, adjustment?: number): number {
            return Math.floor(Math.random() * (max - min + 1)) + min + (adjustment || 0);
        }

        function getHitPoints(level: number, hitDice: number): number {
            return D20Service.RollDice(hitDice, level);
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
            var character: d20Rules.Character = d20Rules.Character.fromJson(characterString);
            return character;
        }
    }

    angular.module("Modulus")
        .service("d20Service", Services.D20Service)
        .service("playerSettings", Services.PlayerSettingsService);
} 