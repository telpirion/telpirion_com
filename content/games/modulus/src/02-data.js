/*
 * Modulus -- bestiary, items, and three 10x10 hand-crafted dungeon floors.
 */
var ModulusData = (function () {
    "use strict";

    var DIRS = [
        { name: "North", short: "N", dx: 0, dy: -1 },
        { name: "East", short: "E", dx: 1, dy: 0 },
        { name: "South", short: "S", dx: 0, dy: 1 },
        { name: "West", short: "W", dx: -1, dy: 0 }
    ];

    var ITEMS = {
        potion: {
            id: "potion",
            name: "Healing Potion",
            cost: 20,
            target: "ally",
            kind: "heal",
            diceCount: 2,
            diceSides: 4,
            flatBonus: 5,
            desc: "Restores 2d4 + 5 HP to one living ally."
        },
        ether: {
            id: "ether",
            name: "Ether Vial",
            cost: 25,
            target: "ally",
            kind: "mana",
            flatBonus: 6,
            desc: "Restores 6 MP/SP to one living ally."
        },
        phoenix: {
            id: "phoenix",
            name: "Phoenix Dust",
            cost: 40,
            target: "fallen",
            kind: "revive",
            healRatio: 0.35,
            desc: "Revives a fallen ally with 35% HP."
        },
        smoke: {
            id: "smoke",
            name: "Smoke Bomb",
            cost: 15,
            target: "none",
            kind: "flee",
            combatOnly: true,
            desc: "Guaranteed escape from any non-boss fight."
        }
    };

    var ITEM_ORDER = ["potion", "ether", "phoenix", "smoke"];

    var MONSTERS = {
        goblin: {
            id: "goblin",
            name: "Goblin Scout",
            image: "/images/modulus/goblin.jpg",
            accent: "#6aa84f",
            maxHP: 13,
            ac: 11,
            atkBonus: 2,
            dmgDice: [1, 5],
            dmgBonus: 1,
            xp: 28,
            gold: [6, 12],
            undead: false,
            boss: false
        },
        skeleton: {
            id: "skeleton",
            name: "Crypt Skeleton",
            image: "/images/modulus/skeleton.jpg",
            accent: "#d6d0c4",
            maxHP: 17,
            ac: 12,
            atkBonus: 3,
            dmgDice: [1, 6],
            dmgBonus: 2,
            xp: 36,
            gold: [8, 16],
            undead: true,
            boss: false
        },
        slime: {
            id: "slime",
            name: "Ochre Slime",
            image: "/images/modulus/slime.jpg",
            accent: "#e6a82e",
            maxHP: 20,
            ac: 9,
            atkBonus: 2,
            dmgDice: [1, 6],
            dmgBonus: 1,
            xp: 32,
            gold: [7, 14],
            undead: false,
            boss: false
        },
        orc: {
            id: "orc",
            name: "Ironhide Orc",
            image: "/images/modulus/orc.jpg",
            accent: "#9c6b4e",
            maxHP: 29,
            ac: 13,
            atkBonus: 4,
            dmgDice: [1, 8],
            dmgBonus: 3,
            xp: 58,
            gold: [14, 24],
            undead: false,
            boss: false
        },
        wraith: {
            id: "wraith",
            name: "Ashen Wraith",
            image: "/images/modulus/wraith.jpg",
            accent: "#6ec1e4",
            maxHP: 26,
            ac: 14,
            atkBonus: 5,
            dmgDice: [1, 8],
            dmgBonus: 2,
            specialName: "Soul Chill",
            specialChance: 0.3,
            specialAoeDice: [1, 4],
            specialAoeBonus: 2,
            xp: 68,
            gold: [16, 28],
            undead: true,
            boss: false
        },
        golem: {
            id: "golem",
            name: "Rune Golem",
            image: "/images/modulus/golem.jpg",
            accent: "#e07a3f",
            maxHP: 46,
            ac: 15,
            atkBonus: 6,
            dmgDice: [2, 6],
            dmgBonus: 3,
            xp: 105,
            gold: [24, 38],
            undead: false,
            boss: false
        },
        archon: {
            id: "archon",
            name: "Archon Malakor",
            image: "/images/modulus/archon.jpg",
            accent: "#f56a6a",
            maxHP: 135,
            ac: 15,
            atkBonus: 7,
            dmgDice: [2, 6],
            dmgBonus: 4,
            specialName: "Crimson Nova",
            specialChance: 0.38,
            specialAoeDice: [1, 6],
            specialAoeBonus: 4,
            xp: 350,
            gold: [120, 160],
            undead: true,
            boss: true
        }
    };

    // Legend: # wall, . floor, D door, U stairs up, S stairs down, C chest, F fountain, B boss
    var FLOORS = [
        {
            index: 0,
            code: "B1",
            name: "The Sunken Hall",
            subtitle: "Weathered flagstones echo above the deeper vaults.",
            entry: { x: 1, y: 8, dir: 0 },
            exitDown: { x: 8, y: 1, dir: 2 },
            palette: {
                ceilTop: "#12161a",
                ceilBot: "#1f252b",
                floorTop: "#1d2226",
                floorBot: "#343b42",
                wallFront: [92, 102, 112],
                wallSide: [68, 76, 84],
                mortar: "#191e22",
                trim: "#b88a4a",
                glow: "rgba(255, 190, 110, 0.14)"
            },
            encounters: [
                ["goblin"],
                ["goblin", "goblin"],
                ["slime"],
                ["skeleton"],
                ["goblin", "slime"],
                ["goblin", "skeleton"]
            ],
            grid: [
                "##########",
                "#C..#...S#",
                "#.#.#.##.#",
                "#...D....#",
                "###.#.####",
                "#F..#...C#",
                "#.###.##.#",
                "#...D....#",
                "#U..#....#",
                "##########"
            ],
            chests: {
                "0:1,1": { gold: 35, items: { potion: 2 }, label: "a rusted supply chest" },
                "0:8,5": { gold: 30, weaponBonus: 1, label: "a steel armory lockbox (+1 weapons)" }
            }
        },
        {
            index: 1,
            code: "B2",
            name: "The Ossuary",
            subtitle: "Warm sandstone niches line these silent catacombs.",
            entry: { x: 8, y: 1, dir: 2 },
            exitDown: { x: 1, y: 7, dir: 1 },
            palette: {
                ceilTop: "#18130e",
                ceilBot: "#2a2118",
                floorTop: "#241d15",
                floorBot: "#423527",
                wallFront: [128, 106, 82],
                wallSide: [94, 77, 58],
                mortar: "#211910",
                trim: "#d49b4b",
                glow: "rgba(255, 175, 85, 0.15)"
            },
            encounters: [
                ["skeleton", "skeleton"],
                ["orc"],
                ["wraith"],
                ["orc", "skeleton"],
                ["slime", "wraith"],
                ["orc", "orc"]
            ],
            grid: [
                "##########",
                "#C..#...U#",
                "###D#.##.#",
                "#...#....#",
                "#.###.####",
                "#...D.F..#",
                "####.###.#",
                "#S..D....#",
                "#...#...C#",
                "##########"
            ],
            chests: {
                "1:1,1": { gold: 55, items: { ether: 2, phoenix: 1 }, label: "an apothecary reliquary" },
                "1:8,8": { gold: 50, armorBonus: 1, label: "an engraved ward chest (+1 armor)" }
            }
        },
        {
            index: 2,
            code: "B3",
            name: "The Archon's Sanctum",
            subtitle: "Basalt pillars hum with the pulse of the Modulus Relic.",
            entry: { x: 1, y: 7, dir: 1 },
            exitDown: null,
            palette: {
                ceilTop: "#120f18",
                ceilBot: "#221a2d",
                floorTop: "#1b1624",
                floorBot: "#312840",
                wallFront: [86, 74, 104],
                wallSide: [62, 53, 77],
                mortar: "#140f1c",
                trim: "#f56a6a",
                glow: "rgba(245, 106, 106, 0.18)"
            },
            encounters: [
                ["wraith", "wraith"],
                ["golem"],
                ["orc", "wraith"],
                ["golem", "skeleton"],
                ["golem", "wraith"]
            ],
            grid: [
                "##########",
                "#C..#...B#",
                "#.#.####D#",
                "#...D..D.#",
                "#.###.#.##",
                "#...#F...#",
                "#.#.###D##",
                "#U..#....#",
                "#...D...C#",
                "##########"
            ],
            chests: {
                "2:1,1": { gold: 75, weaponBonus: 1, items: { potion: 2 }, label: "a runed weapon coffer (+1 weapons)" },
                "2:8,8": { gold: 75, armorBonus: 1, items: { ether: 2, phoenix: 1 }, label: "an obsidian sentinel chest (+1 armor)" }
            }
        }
    ];

    function getTile(floorIdx, x, y) {
        var floor = FLOORS[floorIdx];
        if (!floor || y < 0 || y >= floor.grid.length) {
            return "#";
        }
        var row = floor.grid[y];
        if (x < 0 || x >= row.length) {
            return "#";
        }
        return row.charAt(x);
    }

    function isWalkable(tile) {
        return tile !== "#";
    }

    function hasItem(id) {
        return typeof id === "string" && Object.prototype.hasOwnProperty.call(ITEMS, id);
    }

    function hasMonster(id) {
        return typeof id === "string" && Object.prototype.hasOwnProperty.call(MONSTERS, id);
    }

    function chestKey(floorIdx, x, y) {
        return floorIdx + ":" + x + "," + y;
    }

    return {
        DIRS: DIRS,
        GRID_SIZE: 10,
        ITEMS: ITEMS,
        ITEM_ORDER: ITEM_ORDER.slice(),
        MONSTERS: MONSTERS,
        FLOORS: FLOORS,
        INN_COST: 10,
        SHRINE_COST: 25,
        getTile: getTile,
        isWalkable: isWalkable,
        hasItem: hasItem,
        hasMonster: hasMonster,
        chestKey: chestKey
    };
})();
