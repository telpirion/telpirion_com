/*
 * The Wine-Dark Sea -- Homeric Bronze Age d20 rules, classes, rites, and officer utilities.
 * Uses the same OGL 1.0a d20-inspired foundation as Modulus, adapted to the mythic
 * Late Bronze Age Mediterranean of Homer's Iliad and Odyssey.
 */
var WineDarkD20 = (function () {
    "use strict";

    var STAT_KEYS = ["str", "dex", "con", "int", "wis", "cha"];
    var MAX_LEVEL = 10;
    var MAX_PARTY_SIZE = 4;
    var MIN_PARTY_SIZE = 1;
    var MAX_NAME_LENGTH = 16;

    // XP required to reach each level (index = level).
    var XP_TABLE = [0, 0, 100, 260, 500, 840, 1300, 1900, 2650, 3600, 4800];

    var SPELLS = {
        zeusSpark: {
            id: "zeusSpark",
            name: "Zeus-Spark",
            cost: 2,
            target: "enemy",
            kind: "damage",
            diceCount: 1,
            diceSides: 8,
            bonusStat: "int",
            minLevel: 1,
            desc: "Calls a swift sky-bolt for 1d8 + INT damage (never misses)."
        },
        boreasGale: {
            id: "boreasGale",
            name: "Boreas Gale",
            cost: 5,
            target: "allEnemies",
            kind: "damage",
            diceCount: 1,
            diceSides: 6,
            bonusStat: "int",
            minLevel: 2,
            desc: "Unleashes the biting North Wind for 1d6 + INT damage to all foes."
        },
        hephaestusFlame: {
            id: "hephaestusFlame",
            name: "Forge-Fire",
            cost: 8,
            target: "allEnemies",
            kind: "damage",
            diceCount: 2,
            diceSides: 6,
            bonusStat: "int",
            minLevel: 4,
            desc: "Sears every foe with Hephaestus's flame for 2d6 + INT damage."
        },
        paean: {
            id: "paean",
            name: "Paean of Healing",
            cost: 2,
            target: "ally",
            kind: "heal",
            diceCount: 1,
            diceSides: 8,
            flatBonus: 2,
            bonusStat: "wis",
            minLevel: 1,
            outOfCombat: true,
            desc: "Hymn to Apollo restoring 1d8 + 2 + WIS HP to one living officer."
        },
        apolloShaft: {
            id: "apolloShaft",
            name: "Apollo's Shaft",
            cost: 3,
            target: "enemy",
            kind: "damage",
            diceCount: 1,
            diceSides: 10,
            bonusStat: "wis",
            bonusVsMythic: 4,
            minLevel: 1,
            desc: "Strikes one foe for 1d10 + WIS (+4 vs. shades and mythic beasts)."
        },
        aegisBlessing: {
            id: "aegisBlessing",
            name: "Aegis Blessing",
            cost: 6,
            target: "allAllies",
            kind: "heal",
            diceCount: 1,
            diceSides: 6,
            flatBonus: 3,
            bonusStat: "wis",
            minLevel: 3,
            outOfCombat: true,
            desc: "Invokes Athena's ward, restoring 1d6 + 3 + WIS HP to all living officers."
        },
        recallShade: {
            id: "recallShade",
            name: "Recall from Hades",
            cost: 8,
            target: "fallen",
            kind: "revive",
            healRatio: 0.45,
            minLevel: 4,
            outOfCombat: true,
            desc: "Calls a fallen officer back from the threshold of Hades with 45% HP."
        },
        spearThrust: {
            id: "spearThrust",
            name: "Spear Thrust",
            cost: 2,
            target: "enemy",
            kind: "weaponSkill",
            hitBonus: -1,
            extraDice: 1,
            flatBonus: 3,
            minLevel: 1,
            desc: "Mighty bronze-spear lunge (-1 hit, +1 weapon die +3 damage)."
        },
        achaeanSweep: {
            id: "achaeanSweep",
            name: "Achaean Sweep",
            cost: 4,
            target: "allEnemies",
            kind: "weaponSkill",
            hitBonus: 0,
            extraDice: 0,
            flatBonus: 0,
            minLevel: 3,
            desc: "Sweeping bronze-blade arc that strikes every opposing foe."
        },
        cunningStrike: {
            id: "cunningStrike",
            name: "Cunning Strike",
            cost: 2,
            target: "enemy",
            kind: "weaponSkill",
            hitBonus: 3,
            extraDice: 1,
            flatBonus: 2,
            critMin: 17,
            minLevel: 1,
            desc: "Wily Odyssean feint (+3 hit, +1 die +2 dmg, crits 17-20)."
        }
    };

    // Homeric analogs to Modulus's four OGL classes:
    // Fighter -> Myrmidon, Cleric -> Hiereus, Rogue -> Polytropos, Mage -> Pharmakis
    var CLASSES = {
        Myrmidon: {
            id: "Myrmidon",
            name: "Myrmidon",
            short: "MYR",
            oglAnalog: "Fighter",
            hitDie: 10,
            baseAC: 14,
            baseMP: 4,
            mpPerLevel: 2,
            primaryStat: "str",
            attackStat: "str",
            castStat: "con",
            atkPerLevel: 1.0,
            weaponDice: [1, 8],
            critMin: 20,
            defaultRow: "front",
            skillLabel: "Feat",
            spells: ["spearThrust", "achaeanSweep"],
            blurb: "Bronze-clad front-line champion (d10 hit die, high AC, heavy spear feats)."
        },
        Hiereus: {
            id: "Hiereus",
            name: "Hiereus",
            short: "HIE",
            oglAnalog: "Cleric",
            hitDie: 8,
            baseAC: 13,
            baseMP: 8,
            mpPerLevel: 3,
            primaryStat: "wis",
            attackStat: "str",
            castStat: "wis",
            atkPerLevel: 0.75,
            weaponDice: [1, 6],
            critMin: 20,
            defaultRow: "front",
            skillLabel: "Rite",
            spells: ["paean", "apolloShaft", "aegisBlessing", "recallShade"],
            blurb: "Seer and priest of Olympus (d8 hit die) who heals allies and smites mythic foes."
        },
        Polytropos: {
            id: "Polytropos",
            name: "Polytropos",
            short: "POL",
            oglAnalog: "Rogue",
            hitDie: 6,
            baseAC: 12,
            baseMP: 5,
            mpPerLevel: 2,
            primaryStat: "dex",
            attackStat: "dex",
            castStat: "dex",
            atkPerLevel: 0.75,
            weaponDice: [1, 6],
            critMin: 19,
            defaultRow: "back",
            skillLabel: "Stratagem",
            spells: ["cunningStrike"],
            blurb: "Cunning scout and Cretan bowman (d6 hit die) with sharp initiative and crits."
        },
        Pharmakis: {
            id: "Pharmakis",
            name: "Pharmakis",
            short: "PHA",
            oglAnalog: "Mage",
            hitDie: 4,
            baseAC: 10,
            baseMP: 10,
            mpPerLevel: 4,
            primaryStat: "int",
            attackStat: "dex",
            castStat: "int",
            atkPerLevel: 0.5,
            weaponDice: [1, 4],
            critMin: 20,
            defaultRow: "back",
            skillLabel: "Incantation",
            spells: ["zeusSpark", "boreasGale", "hephaestusFlame"],
            blurb: "Wind-weaver and herbalist of Circe's lore (d4 hit die) commanding sky, gale, and fire."
        }
    };

    var CLASS_ORDER = ["Myrmidon", "Hiereus", "Polytropos", "Pharmakis"];

    var PRESET_PARTY = [
        { name: "Diomedes", classId: "Myrmidon", stats: { str: 16, dex: 12, con: 15, int: 9, wis: 11, cha: 12 } },
        { name: "Calchas", classId: "Hiereus", stats: { str: 13, dex: 10, con: 14, int: 11, wis: 16, cha: 12 } },
        { name: "Meriones", classId: "Polytropos", stats: { str: 11, dex: 16, con: 12, int: 13, wis: 11, cha: 13 } },
        { name: "Hecamede", classId: "Pharmakis", stats: { str: 8, dex: 13, con: 12, int: 17, wis: 13, cha: 11 } }
    ];

    var _nextId = 1;

    function hasClass(id) {
        return typeof id === "string" && Object.prototype.hasOwnProperty.call(CLASSES, id);
    }

    function hasSpell(id) {
        return typeof id === "string" && Object.prototype.hasOwnProperty.call(SPELLS, id);
    }

    function clampInt(val, min, max, fallback) {
        var n = Number(val);
        if (!Number.isFinite(n)) {
            return fallback;
        }
        n = Math.floor(n);
        if (n < min) { return min; }
        if (n > max) { return max; }
        return n;
    }

    function sanitizeName(raw, fallback) {
        var text = (typeof raw === "string") ? raw.replace(/[\r\n\t]+/g, " ").trim() : "";
        text = text.replace(/[^A-Za-z0-9 '\-]/g, "");
        if (text.length > MAX_NAME_LENGTH) {
            text = text.slice(0, MAX_NAME_LENGTH).trim();
        }
        return text || fallback || "Voyager";
    }

    function rollDice(sides, count) {
        var total = 0;
        var n = (count === undefined) ? 1 : count;
        for (var i = 0; i < n; i++) {
            total += Math.floor(Math.random() * sides) + 1;
        }
        return total;
    }

    // Classic 4d6 drop lowest (3..18, ~12.2 average).
    function rollAbilityScore() {
        var rolls = [rollDice(6, 1), rollDice(6, 1), rollDice(6, 1), rollDice(6, 1)];
        var minIdx = 0;
        for (var i = 1; i < 4; i++) {
            if (rolls[i] < rolls[minIdx]) {
                minIdx = i;
            }
        }
        return rolls[0] + rolls[1] + rolls[2] + rolls[3] - rolls[minIdx];
    }

    function rollStats(classId) {
        var stats = {};
        for (var i = 0; i < STAT_KEYS.length; i++) {
            stats[STAT_KEYS[i]] = rollAbilityScore();
        }
        if (hasClass(classId)) {
            var primary = CLASSES[classId].primaryStat;
            var bestKey = primary;
            for (var j = 0; j < STAT_KEYS.length; j++) {
                var k = STAT_KEYS[j];
                if (stats[k] > stats[bestKey]) {
                    bestKey = k;
                }
            }
            if (bestKey !== primary) {
                var tmp = stats[primary];
                stats[primary] = stats[bestKey];
                stats[bestKey] = tmp;
            }
            if (stats[primary] < 13) {
                stats[primary] = 13;
            }
        }
        return stats;
    }

    function modifier(score) {
        return Math.floor((score - 10) / 2);
    }

    function formatMod(mod) {
        return (mod >= 0 ? "+" : "") + String(mod);
    }

    function xpForLevel(level) {
        return XP_TABLE[clampInt(level, 1, MAX_LEVEL, 1)];
    }

    function xpToNext(hero) {
        if (!hero || hero.level >= MAX_LEVEL) {
            return null;
        }
        return Math.max(0, xpForLevel(hero.level + 1) - hero.xp);
    }

    function computeMaxHP(classId, con, level, bonusHP) {
        var cls = CLASSES[classId];
        var conMod = modifier(con);
        var lvl1 = Math.max(4, cls.hitDie + conMod + 4);
        return Math.max(4, lvl1 + (bonusHP || 0));
    }

    function computeMaxMP(classId, stats, level) {
        var cls = CLASSES[classId];
        var castMod = Math.max(0, modifier(stats[cls.castStat]));
        return Math.max(0, cls.baseMP + castMod + (level - 1) * cls.mpPerLevel);
    }

    function getAC(hero) {
        var cls = CLASSES[hero.classId];
        var dexMod = modifier(hero.stats.dex);
        var capDex = (hero.classId === "Myrmidon") ? Math.min(2, dexMod) : dexMod;
        return cls.baseAC + capDex + (hero.armorBonus || 0) + (hero.defending ? 2 : 0);
    }

    function getAttackBonus(hero) {
        var cls = CLASSES[hero.classId];
        var baseAtk = Math.floor(hero.level * cls.atkPerLevel);
        var statMod = modifier(hero.stats[cls.attackStat]);
        return baseAtk + statMod + (hero.weaponBonus || 0);
    }

    function getDamageBonus(hero) {
        var cls = CLASSES[hero.classId];
        return modifier(hero.stats[cls.attackStat]) + (hero.weaponBonus || 0);
    }

    function getKnownSpells(hero) {
        var cls = CLASSES[hero.classId];
        var out = [];
        for (var i = 0; i < cls.spells.length; i++) {
            var sp = SPELLS[cls.spells[i]];
            if (sp && hero.level >= sp.minLevel) {
                out.push(sp);
            }
        }
        return out;
    }

    function createHero(options) {
        options = options || {};
        var classId = hasClass(options.classId) ? options.classId : "Myrmidon";
        var name = sanitizeName(options.name, CLASSES[classId].name);
        var stats = {};
        var srcStats = (options.stats && typeof options.stats === "object") ? options.stats : rollStats(classId);
        for (var i = 0; i < STAT_KEYS.length; i++) {
            var k = STAT_KEYS[i];
            stats[k] = clampInt(srcStats[k], 3, 20, 10);
        }
        var level = clampInt(options.level, 1, MAX_LEVEL, 1);
        var bonusHP = clampInt(options.bonusHP, 0, 200, 0);
        var maxHP = computeMaxHP(classId, stats.con, level, bonusHP);
        var maxMP = computeMaxMP(classId, stats, level);
        var hp = (options.hp === undefined) ? maxHP : clampInt(options.hp, 0, maxHP, maxHP);
        var mp = (options.mp === undefined) ? maxMP : clampInt(options.mp, 0, maxMP, maxMP);
        var xp = clampInt(options.xp, 0, 999999, xpForLevel(level));
        var weaponBonus = clampInt(options.weaponBonus, 0, 5, 0);
        var armorBonus = clampInt(options.armorBonus, 0, 5, 0);
        var id = (typeof options.id === "string" && /^h[0-9]+$/.test(options.id))
            ? options.id
            : ("h" + (_nextId++));

        if (id.charAt(0) === "h") {
            var num = Number(id.slice(1));
            if (Number.isInteger(num) && num >= _nextId) {
                _nextId = num + 1;
            }
        }

        return {
            id: id,
            name: name,
            classId: classId,
            level: level,
            xp: xp,
            stats: stats,
            bonusHP: bonusHP,
            maxHP: maxHP,
            hp: hp,
            maxMP: maxMP,
            mp: mp,
            weaponBonus: weaponBonus,
            armorBonus: armorBonus,
            defending: false
        };
    }

    function createPresetParty() {
        var party = [];
        for (var i = 0; i < PRESET_PARTY.length; i++) {
            party.push(createHero(PRESET_PARTY[i]));
        }
        return party;
    }

    function grantXP(hero, amount) {
        if (!hero || hero.hp <= 0 || amount <= 0) {
            return [];
        }
        hero.xp += amount;
        var leveled = [];
        var cls = CLASSES[hero.classId];
        while (hero.level < MAX_LEVEL && hero.xp >= xpForLevel(hero.level + 1)) {
            hero.level++;
            var hpGain = Math.max(2, rollDice(cls.hitDie, 1) + modifier(hero.stats.con));
            hero.bonusHP += hpGain;
            if (hero.level % 2 === 0 && hero.stats[cls.primaryStat] < 20) {
                hero.stats[cls.primaryStat]++;
            }
            var oldMaxMP = hero.maxMP;
            hero.maxHP = computeMaxHP(hero.classId, hero.stats.con, hero.level, hero.bonusHP);
            hero.maxMP = computeMaxMP(hero.classId, hero.stats, hero.level);
            hero.hp = Math.min(hero.maxHP, hero.hp + hpGain);
            hero.mp = Math.min(hero.maxMP, hero.mp + (hero.maxMP - oldMaxMP) + 2);
            leveled.push({ level: hero.level, hpGain: hpGain });
        }
        return leveled;
    }

    function cloneHero(hero) {
        return {
            id: hero.id,
            name: hero.name,
            classId: hero.classId,
            level: hero.level,
            xp: hero.xp,
            stats: {
                str: hero.stats.str,
                dex: hero.stats.dex,
                con: hero.stats.con,
                int: hero.stats.int,
                wis: hero.stats.wis,
                cha: hero.stats.cha
            },
            bonusHP: hero.bonusHP,
            maxHP: hero.maxHP,
            hp: hero.hp,
            maxMP: hero.maxMP,
            mp: hero.mp,
            weaponBonus: hero.weaponBonus,
            armorBonus: hero.armorBonus,
            defending: Boolean(hero.defending)
        };
    }

    return {
        STAT_KEYS: STAT_KEYS.slice(),
        CLASS_ORDER: CLASS_ORDER.slice(),
        CLASSES: CLASSES,
        SPELLS: SPELLS,
        PRESET_PARTY: PRESET_PARTY,
        MAX_LEVEL: MAX_LEVEL,
        MAX_PARTY_SIZE: MAX_PARTY_SIZE,
        MIN_PARTY_SIZE: MIN_PARTY_SIZE,
        MAX_NAME_LENGTH: MAX_NAME_LENGTH,
        hasClass: hasClass,
        hasSpell: hasSpell,
        clampInt: clampInt,
        sanitizeName: sanitizeName,
        rollDice: rollDice,
        rollAbilityScore: rollAbilityScore,
        rollStats: rollStats,
        modifier: modifier,
        formatMod: formatMod,
        xpForLevel: xpForLevel,
        xpToNext: xpToNext,
        getAC: getAC,
        getAttackBonus: getAttackBonus,
        getDamageBonus: getDamageBonus,
        getKnownSpells: getKnownSpells,
        createHero: createHero,
        createPresetParty: createPresetParty,
        grantXP: grantXP,
        cloneHero: cloneHero
    };
})();
