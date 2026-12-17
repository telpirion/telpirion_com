/*
 * Modulus -- pure game state machine (zero DOM dependencies).
 * Handles party management, town services, dungeon exploration,
 * random encounters, turn-based combat, chests, fountains, and persistence.
 */
var ModulusEngine = (function () {
    "use strict";

    var SAVE_KEY = "modulus_save_v1";
    var SAVE_VERSION = 1;
    var MAX_LOG = 60;
    var ENCOUNTER_GRACE_STEPS = 3;

    var _storage = null;
    var _state = null;
    var _lastEffects = []; // ephemeral visual cues consumed by renderer/UI

    function _defaultStorage() {
        try {
            if (typeof window !== "undefined" && window.localStorage) {
                return window.localStorage;
            }
        } catch (e) {
            return null;
        }
        return null;
    }

    function _makeEmptyExplored() {
        var floors = [];
        for (var f = 0; f < ModulusData.FLOORS.length; f++) {
            var rows = [];
            for (var y = 0; y < ModulusData.GRID_SIZE; y++) {
                var row = [];
                for (var x = 0; x < ModulusData.GRID_SIZE; x++) {
                    row.push(false);
                }
                rows.push(row);
            }
            floors.push(rows);
        }
        return floors;
    }

    function _createFreshState(party) {
        return {
            version: SAVE_VERSION,
            mode: "town",
            party: party,
            gold: 60,
            inventory: {
                potion: 4,
                ether: 2,
                phoenix: 1,
                smoke: 1
            },
            floor: 0,
            x: 1,
            y: 8,
            dir: 0,
            unlockedFloor: 0,
            explored: _makeEmptyExplored(),
            openedChests: {},
            usedFountains: {},
            bossDefeated: false,
            victoryShown: false,
            stepsSinceEncounter: 0,
            stats: {
                steps: 0,
                battlesWon: 0,
                monstersSlain: 0,
                turns: 0
            },
            combat: null,
            log: []
        };
    }

    function _log(text, tone) {
        if (!_state) {
            return;
        }
        _state.log.push({ text: String(text), tone: tone || "info" });
        if (_state.log.length > MAX_LOG) {
            _state.log.splice(0, _state.log.length - MAX_LOG);
        }
    }

    function _pushEffect(effect) {
        _lastEffects.push(effect);
    }

    function consumeEffects() {
        var out = _lastEffects.slice();
        _lastEffects = [];
        return out;
    }

    function _save() {
        if (!_storage || !_state || _state.party.length === 0) {
            return false;
        }
        // Always persist a safe exploration/town checkpoint (avoid saving mid-combat animation state).
        var payload = {
            version: SAVE_VERSION,
            mode: (_state.mode === "explore" || _state.mode === "camp" || _state.mode === "combat")
                ? "explore"
                : "town",
            party: _state.party.map(ModulusD20.cloneHero),
            gold: _state.gold,
            inventory: {
                potion: _state.inventory.potion || 0,
                ether: _state.inventory.ether || 0,
                phoenix: _state.inventory.phoenix || 0,
                smoke: _state.inventory.smoke || 0
            },
            floor: _state.floor,
            x: _state.x,
            y: _state.y,
            dir: _state.dir,
            unlockedFloor: _state.unlockedFloor,
            explored: _state.explored,
            openedChests: _state.openedChests,
            usedFountains: _state.usedFountains,
            bossDefeated: _state.bossDefeated,
            victoryShown: _state.victoryShown,
            stats: {
                steps: _state.stats.steps,
                battlesWon: _state.stats.battlesWon,
                monstersSlain: _state.stats.monstersSlain,
                turns: _state.stats.turns
            }
        };
        try {
            _storage.setItem(SAVE_KEY, JSON.stringify(payload));
            return true;
        } catch (e) {
            return false;
        }
    }

    function _validateSave(raw) {
        if (!raw || typeof raw !== "object" || raw.version !== SAVE_VERSION) {
            return null;
        }
        if (!Array.isArray(raw.party) || raw.party.length < ModulusD20.MIN_PARTY_SIZE ||
            raw.party.length > ModulusD20.MAX_PARTY_SIZE) {
            return null;
        }
        var party = [];
        for (var i = 0; i < raw.party.length; i++) {
            party.push(ModulusD20.createHero(raw.party[i]));
        }
        // Ensure at least one hero is conscious if saved in explore mode; otherwise return to town.
        var anyAlive = party.some(function (h) { return h.hp > 0; });
        if (!anyAlive) {
            for (var r = 0; r < party.length; r++) {
                party[r].hp = party[r].maxHP;
            }
        }

        var st = _createFreshState(party);
        var maxFloor = ModulusData.FLOORS.length - 1;
        st.floor = ModulusD20.clampInt(raw.floor, 0, maxFloor, 0);
        st.unlockedFloor = ModulusD20.clampInt(raw.unlockedFloor, st.floor, maxFloor, st.floor);
        var fx = ModulusD20.clampInt(raw.x, 0, ModulusData.GRID_SIZE - 1, ModulusData.FLOORS[st.floor].entry.x);
        var fy = ModulusD20.clampInt(raw.y, 0, ModulusData.GRID_SIZE - 1, ModulusData.FLOORS[st.floor].entry.y);
        if (!ModulusData.isWalkable(ModulusData.getTile(st.floor, fx, fy))) {
            fx = ModulusData.FLOORS[st.floor].entry.x;
            fy = ModulusData.FLOORS[st.floor].entry.y;
        }
        st.x = fx;
        st.y = fy;
        st.dir = ModulusD20.clampInt(raw.dir, 0, 3, 0);
        st.mode = (raw.mode === "explore" && anyAlive) ? "explore" : "town";
        st.gold = ModulusD20.clampInt(raw.gold, 0, 999999, 0);

        if (raw.inventory && typeof raw.inventory === "object") {
            for (var ii = 0; ii < ModulusData.ITEM_ORDER.length; ii++) {
                var itemKey = ModulusData.ITEM_ORDER[ii];
                st.inventory[itemKey] = ModulusD20.clampInt(raw.inventory[itemKey], 0, 99, 0);
            }
        }

        if (Array.isArray(raw.explored)) {
            for (var f = 0; f < ModulusData.FLOORS.length; f++) {
                if (!Array.isArray(raw.explored[f])) { continue; }
                for (var y = 0; y < ModulusData.GRID_SIZE; y++) {
                    if (!Array.isArray(raw.explored[f][y])) { continue; }
                    for (var x = 0; x < ModulusData.GRID_SIZE; x++) {
                        st.explored[f][y][x] = Boolean(raw.explored[f][y][x]);
                    }
                }
            }
        }

        if (raw.openedChests && typeof raw.openedChests === "object") {
            for (var cf = 0; cf < ModulusData.FLOORS.length; cf++) {
                var chests = ModulusData.FLOORS[cf].chests;
                var keys = Object.keys(chests);
                for (var ck = 0; ck < keys.length; ck++) {
                    if (Object.prototype.hasOwnProperty.call(raw.openedChests, keys[ck]) && raw.openedChests[keys[ck]]) {
                        st.openedChests[keys[ck]] = true;
                    }
                }
            }
        }

        if (raw.usedFountains && typeof raw.usedFountains === "object") {
            var fKeys = Object.keys(raw.usedFountains);
            for (var fk = 0; fk < fKeys.length; fk++) {
                if (/^[0-2]:[0-9],[0-9]$/.test(fKeys[fk]) && raw.usedFountains[fKeys[fk]]) {
                    st.usedFountains[fKeys[fk]] = true;
                }
            }
        }

        st.bossDefeated = Boolean(raw.bossDefeated);
        st.victoryShown = Boolean(raw.victoryShown);

        if (raw.stats && typeof raw.stats === "object") {
            st.stats.steps = ModulusD20.clampInt(raw.stats.steps, 0, 9999999, 0);
            st.stats.battlesWon = ModulusD20.clampInt(raw.stats.battlesWon, 0, 9999999, 0);
            st.stats.monstersSlain = ModulusD20.clampInt(raw.stats.monstersSlain, 0, 9999999, 0);
            st.stats.turns = ModulusD20.clampInt(raw.stats.turns, 0, 9999999, 0);
        }

        return st;
    }

    function hasSavedGame() {
        if (!_storage) {
            return false;
        }
        try {
            var text = _storage.getItem(SAVE_KEY);
            if (!text) { return false; }
            return _validateSave(JSON.parse(text)) !== null;
        } catch (e) {
            return false;
        }
    }

    function _revealAround(floorIdx, x, y) {
        var grid = _state.explored[floorIdx];
        for (var dy = -1; dy <= 1; dy++) {
            for (var dx = -1; dx <= 1; dx++) {
                var nx = x + dx;
                var ny = y + dy;
                if (nx >= 0 && nx < ModulusData.GRID_SIZE && ny >= 0 && ny < ModulusData.GRID_SIZE) {
                    grid[ny][nx] = true;
                }
            }
        }
    }

    function init(storage) {
        _storage = (storage !== undefined) ? storage : _defaultStorage();
        _lastEffects = [];
        _state = {
            version: SAVE_VERSION,
            mode: "title",
            party: [],
            gold: 0,
            inventory: { potion: 0, ether: 0, phoenix: 0, smoke: 0 },
            floor: 0,
            x: 1,
            y: 8,
            dir: 0,
            unlockedFloor: 0,
            explored: _makeEmptyExplored(),
            openedChests: {},
            usedFountains: {},
            bossDefeated: false,
            victoryShown: false,
            stepsSinceEncounter: 0,
            stats: { steps: 0, battlesWon: 0, monstersSlain: 0, turns: 0 },
            combat: null,
            log: []
        };
        return getSnapshot();
    }

    function startNewGame(customParty) {
        var party;
        if (Array.isArray(customParty) && customParty.length >= ModulusD20.MIN_PARTY_SIZE &&
            customParty.length <= ModulusD20.MAX_PARTY_SIZE) {
            party = customParty.map(ModulusD20.createHero);
        } else {
            party = ModulusD20.createPresetParty();
        }
        _state = _createFreshState(party);
        _lastEffects = [];
        _log("Your party gathers at The Bastion above the Vault of Modulus.", "system");
        _log("Rumors speak of Archon Malakor guarding the Modulus Relic on B3.", "info");
        _save();
        return getSnapshot();
    }

    function loadSavedGame() {
        if (!_storage) {
            return null;
        }
        try {
            var text = _storage.getItem(SAVE_KEY);
            if (!text) { return null; }
            var loaded = _validateSave(JSON.parse(text));
            if (!loaded) { return null; }
            _state = loaded;
            _lastEffects = [];
            if (_state.mode === "explore") {
                _revealAround(_state.floor, _state.x, _state.y);
                var fl = ModulusData.FLOORS[_state.floor];
                _log("Resumed expedition on " + fl.code + ": " + fl.name + ".", "system");
            } else {
                _log("Returned to saved party at The Bastion.", "system");
            }
            return getSnapshot();
        } catch (e) {
            return null;
        }
    }

    function clearSave() {
        if (_storage) {
            try { _storage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
        }
        return init(_storage);
    }

    // --- Town & Party Management ---

    function addHeroToParty(options) {
        if (!_state || _state.mode !== "town" || _state.party.length >= ModulusD20.MAX_PARTY_SIZE) {
            return null;
        }
        var hero = ModulusD20.createHero(options);
        _state.party.push(hero);
        _log(hero.name + " the " + hero.classId + " joined the party.", "system");
        _save();
        return ModulusD20.cloneHero(hero);
    }

    function removeHeroFromParty(index) {
        if (!_state || _state.mode !== "town" || _state.party.length <= ModulusD20.MIN_PARTY_SIZE) {
            return false;
        }
        if (!Number.isInteger(index) || index < 0 || index >= _state.party.length) {
            return false;
        }
        var removed = _state.party.splice(index, 1)[0];
        _log(removed.name + " left the party.", "info");
        _save();
        return true;
    }

    function swapPartyMembers(indexA, indexB) {
        if (!_state || (_state.mode !== "town" && _state.mode !== "explore" && _state.mode !== "camp")) {
            return false;
        }
        if (!Number.isInteger(indexA) || !Number.isInteger(indexB) ||
            indexA < 0 || indexB < 0 || indexA >= _state.party.length || indexB >= _state.party.length ||
            indexA === indexB) {
            return false;
        }
        var tmp = _state.party[indexA];
        _state.party[indexA] = _state.party[indexB];
        _state.party[indexB] = tmp;
        _save();
        return true;
    }

    function restAtInn() {
        if (!_state || _state.mode !== "town") {
            return false;
        }
        var needsRest = _state.party.some(function (h) {
            return h.hp > 0 && (h.hp < h.maxHP || h.mp < h.maxMP);
        });
        if (!needsRest && Object.keys(_state.usedFountains).length === 0) {
            _log("Everyone is already rested and ready.", "info");
            return false;
        }
        var cost = (_state.gold >= ModulusData.INN_COST) ? ModulusData.INN_COST : 0;
        _state.gold -= cost;
        for (var i = 0; i < _state.party.length; i++) {
            var h = _state.party[i];
            if (h.hp > 0) {
                h.hp = h.maxHP;
                h.mp = h.maxMP;
            }
            h.defending = false;
        }
        _state.usedFountains = {};
        if (cost > 0) {
            _log("Rested at the Hearthstone Inn (-" + cost + "g). HP and MP restored.", "heal");
        } else {
            _log("The innkeeper waived the fee. HP and MP restored.", "heal");
        }
        _save();
        return true;
    }

    function visitShrine() {
        if (!_state || _state.mode !== "town") {
            return false;
        }
        var fallen = _state.party.filter(function (h) { return h.hp <= 0; });
        if (fallen.length === 0) {
            _log("No fallen allies need the Shrine's blessing.", "info");
            return false;
        }
        var totalCost = 0;
        for (var i = 0; i < fallen.length; i++) {
            if (_state.gold >= ModulusData.SHRINE_COST) {
                _state.gold -= ModulusData.SHRINE_COST;
                totalCost += ModulusData.SHRINE_COST;
            }
            fallen[i].hp = fallen[i].maxHP;
            fallen[i].mp = fallen[i].maxMP;
            fallen[i].defending = false;
        }
        var names = fallen.map(function (h) { return h.name; }).join(", ");
        if (totalCost > 0) {
            _log("The Shrine revived " + names + " (-" + totalCost + "g).", "heal");
        } else {
            _log("The Shrine's clerics revived " + names + " in mercy (no charge).", "heal");
        }
        _save();
        return true;
    }

    function buyItem(itemId) {
        if (!_state || _state.mode !== "town" || !ModulusData.hasItem(itemId)) {
            return false;
        }
        var item = ModulusData.ITEMS[itemId];
        var current = _state.inventory[itemId] || 0;
        if (current >= 99) {
            _log("Your pack can't hold any more " + item.name + "s.", "info");
            return false;
        }
        if (_state.gold < item.cost) {
            _log("Not enough gold for " + item.name + " (" + item.cost + "g).", "info");
            return false;
        }
        _state.gold -= item.cost;
        _state.inventory[itemId] = current + 1;
        _log("Bought " + item.name + " (-" + item.cost + "g).", "loot");
        _save();
        return true;
    }

    function enterDungeon(floorIdx) {
        if (!_state || _state.mode !== "town") {
            return false;
        }
        var anyAlive = _state.party.some(function (h) { return h.hp > 0; });
        if (!anyAlive) {
            _log("Visit the Shrine before heading back into the vault.", "info");
            return false;
        }
        var target = ModulusD20.clampInt(floorIdx, 0, _state.unlockedFloor, 0);
        var fl = ModulusData.FLOORS[target];
        _state.floor = target;
        _state.x = fl.entry.x;
        _state.y = fl.entry.y;
        _state.dir = fl.entry.dir;
        _state.stepsSinceEncounter = 0;
        _state.mode = "explore";
        _clearDefending();
        _revealAround(_state.floor, _state.x, _state.y);
        _log("Descended to " + fl.code + ": " + fl.name + ".", "system");
        _log(fl.subtitle, "info");
        _save();
        return true;
    }

    function returnToTown() {
        if (!_state || (_state.mode !== "explore" && _state.mode !== "camp" && _state.mode !== "victory")) {
            return false;
        }
        _state.mode = "town";
        _state.combat = null;
        _clearDefending();
        _log("Returned safely to The Bastion.", "system");
        _save();
        return true;
    }

    function toggleCamp() {
        if (!_state) { return false; }
        if (_state.mode === "explore") {
            _state.mode = "camp";
            return true;
        }
        if (_state.mode === "camp") {
            _state.mode = "explore";
            return true;
        }
        return false;
    }

    function continueExploring() {
        if (!_state || _state.mode !== "victory") {
            return false;
        }
        _state.mode = "explore";
        _save();
        return true;
    }

    function recoverFromDefeat() {
        if (!_state || _state.mode !== "defeat") {
            return false;
        }
        var lostGold = Math.floor(_state.gold * 0.2);
        _state.gold -= lostGold;
        for (var i = 0; i < _state.party.length; i++) {
            _state.party[i].hp = Math.max(1, Math.floor(_state.party[i].maxHP * 0.5));
            _state.party[i].mp = Math.floor(_state.party[i].maxMP * 0.5);
            _state.party[i].defending = false;
        }
        _state.combat = null;
        _state.mode = "town";
        _state.usedFountains = {};
        if (lostGold > 0) {
            _log("A rescue patrol dragged your party back to The Bastion (-" + lostGold + "g).", "enemy");
        } else {
            _log("A rescue patrol dragged your party back to The Bastion.", "enemy");
        }
        _save();
        return true;
    }

    // --- Exploration ---

    function turnLeft() {
        if (!_state || _state.mode !== "explore") { return false; }
        _state.dir = (_state.dir + 3) % 4;
        return true;
    }

    function turnRight() {
        if (!_state || _state.mode !== "explore") { return false; }
        _state.dir = (_state.dir + 1) % 4;
        return true;
    }

    function _moveBy(deltaDir) {
        if (!_state || _state.mode !== "explore") { return false; }
        var moveDir = ModulusData.DIRS[(_state.dir + deltaDir) % 4];
        var nx = _state.x + moveDir.dx;
        var ny = _state.y + moveDir.dy;
        var tile = ModulusData.getTile(_state.floor, nx, ny);
        if (!ModulusData.isWalkable(tile)) {
            _pushEffect({ type: "bump" });
            _log("Solid stone blocks your way.", "info");
            return false;
        }
        _state.x = nx;
        _state.y = ny;
        _state.stats.steps++;
        _state.stepsSinceEncounter++;
        _revealAround(_state.floor, nx, ny);

        if (tile === "D") {
            _log("You push through a creaking iron-banded door.", "info");
        } else if (tile === "S") {
            var nextFl = ModulusData.FLOORS[_state.floor + 1];
            _log("Stone stairs descend toward " + nextFl.code + ". Press E to descend.", "system");
        } else if (tile === "U") {
            var dest = (_state.floor === 0) ? "The Bastion" : ModulusData.FLOORS[_state.floor - 1].code;
            _log("Stairs climb back to " + dest + ". Press E to ascend.", "system");
        } else if (tile === "C") {
            var ck = ModulusData.chestKey(_state.floor, nx, ny);
            if (!_state.openedChests[ck]) {
                _log("A closed treasure chest sits ahead! Press E to open.", "loot");
            }
        } else if (tile === "F") {
            var fk = ModulusData.chestKey(_state.floor, nx, ny);
            if (!_state.usedFountains[fk]) {
                _log("A glowing basin shimmers here. Press E to drink.", "heal");
            } else {
                _log("The basin's waters are quiet for now.", "info");
            }
        } else if (tile === "B" && !_state.bossDefeated) {
            _startCombat(["archon"], true);
            return true;
        }

        // Check for random encounter on ordinary corridor tiles after grace period.
        if (tile === "." && _state.stepsSinceEncounter > ENCOUNTER_GRACE_STEPS) {
            var chance = Math.min(0.28, 0.08 + (_state.stepsSinceEncounter - ENCOUNTER_GRACE_STEPS) * 0.045);
            if (Math.random() < chance) {
                var table = ModulusData.FLOORS[_state.floor].encounters;
                var group = table[Math.floor(Math.random() * table.length)];
                _startCombat(group, false);
                return true;
            }
        }

        _save();
        return true;
    }

    function moveForward() { return _moveBy(0); }
    function moveBackward() { return _moveBy(2); }

    function getPrompt() {
        if (!_state || _state.mode !== "explore") {
            return null;
        }
        var tile = ModulusData.getTile(_state.floor, _state.x, _state.y);
        if (tile === "U") {
            return (_state.floor === 0)
                ? { action: "ascend", label: "Climb to Town (E)" }
                : { action: "ascend", label: "Ascend to " + ModulusData.FLOORS[_state.floor - 1].code + " (E)" };
        }
        if (tile === "S" && _state.floor < ModulusData.FLOORS.length - 1) {
            return { action: "descend", label: "Descend to " + ModulusData.FLOORS[_state.floor + 1].code + " (E)" };
        }
        if (tile === "C") {
            var ck = ModulusData.chestKey(_state.floor, _state.x, _state.y);
            if (!_state.openedChests[ck]) {
                return { action: "chest", label: "Open Chest (E)" };
            }
        }
        if (tile === "F") {
            var fk = ModulusData.chestKey(_state.floor, _state.x, _state.y);
            if (!_state.usedFountains[fk]) {
                return { action: "fountain", label: "Drink Fountain (E)" };
            }
        }
        return null;
    }

    function interact() {
        if (!_state || _state.mode !== "explore") { return false; }
        var tile = ModulusData.getTile(_state.floor, _state.x, _state.y);

        if (tile === "U") {
            if (_state.floor === 0) {
                return returnToTown();
            }
            var prevIdx = _state.floor - 1;
            var prevFl = ModulusData.FLOORS[prevIdx];
            _state.floor = prevIdx;
            _state.x = prevFl.exitDown.x;
            _state.y = prevFl.exitDown.y;
            _state.dir = prevFl.exitDown.dir;
            _state.stepsSinceEncounter = 0;
            _revealAround(_state.floor, _state.x, _state.y);
            _log("Climbed up to " + prevFl.code + ": " + prevFl.name + ".", "system");
            _save();
            return true;
        }

        if (tile === "S" && _state.floor < ModulusData.FLOORS.length - 1) {
            var nextIdx = _state.floor + 1;
            var nextFl = ModulusData.FLOORS[nextIdx];
            _state.floor = nextIdx;
            if (nextIdx > _state.unlockedFloor) {
                _state.unlockedFloor = nextIdx;
            }
            _state.x = nextFl.entry.x;
            _state.y = nextFl.entry.y;
            _state.dir = nextFl.entry.dir;
            _state.stepsSinceEncounter = 0;
            _revealAround(_state.floor, _state.x, _state.y);
            _log("Descended to " + nextFl.code + ": " + nextFl.name + ".", "system");
            _log(nextFl.subtitle, "info");
            _save();
            return true;
        }

        if (tile === "C") {
            var ck = ModulusData.chestKey(_state.floor, _state.x, _state.y);
            var chest = ModulusData.FLOORS[_state.floor].chests[ck];
            if (!chest || _state.openedChests[ck]) {
                _log("The chest is empty.", "info");
                return false;
            }
            _state.openedChests[ck] = true;
            var parts = [];
            if (chest.gold) {
                _state.gold += chest.gold;
                parts.push(chest.gold + "g");
            }
            if (chest.items) {
                var iKeys = Object.keys(chest.items);
                for (var i = 0; i < iKeys.length; i++) {
                    var ik = iKeys[i];
                    if (ModulusData.hasItem(ik)) {
                        var qty = chest.items[ik];
                        _state.inventory[ik] = Math.min(99, (_state.inventory[ik] || 0) + qty);
                        parts.push(qty + "x " + ModulusData.ITEMS[ik].name);
                    }
                }
            }
            if (chest.weaponBonus) {
                for (var w = 0; w < _state.party.length; w++) {
                    _state.party[w].weaponBonus = Math.min(5, _state.party[w].weaponBonus + chest.weaponBonus);
                }
                parts.push("party weapons +" + chest.weaponBonus);
            }
            if (chest.armorBonus) {
                for (var a = 0; a < _state.party.length; a++) {
                    _state.party[a].armorBonus = Math.min(5, _state.party[a].armorBonus + chest.armorBonus);
                }
                parts.push("party armor +" + chest.armorBonus);
            }
            _log("Opened " + chest.label + ": found " + parts.join(", ") + "!", "loot");
            _save();
            return true;
        }

        if (tile === "F") {
            var fk = ModulusData.chestKey(_state.floor, _state.x, _state.y);
            if (_state.usedFountains[fk]) {
                _log("The fountain is dry until you rest in town.", "info");
                return false;
            }
            _state.usedFountains[fk] = true;
            for (var p = 0; p < _state.party.length; p++) {
                var hero = _state.party[p];
                if (hero.hp > 0) {
                    hero.hp = Math.min(hero.maxHP, hero.hp + Math.max(6, Math.ceil(hero.maxHP * 0.5)));
                    hero.mp = Math.min(hero.maxMP, hero.mp + Math.max(4, Math.ceil(hero.maxMP * 0.5)));
                }
            }
            _log("Cool luminous water restores half of the party's HP and MP.", "heal");
            _save();
            return true;
        }

        return false;
    }

    // --- Combat ---

    function _clearDefending() {
        for (var i = 0; i < _state.party.length; i++) {
            _state.party[i].defending = false;
        }
    }

    function _firstLivingHero(startIdx) {
        for (var i = startIdx; i < _state.party.length; i++) {
            if (_state.party[i].hp > 0) {
                return i;
            }
        }
        return -1;
    }

    function _firstLivingEnemy(enemies) {
        for (var i = 0; i < enemies.length; i++) {
            if (enemies[i].hp > 0) {
                return i;
            }
        }
        return -1;
    }

    function _startCombat(monsterIds, isBoss) {
        var enemies = [];
        var counts = {};
        for (var i = 0; i < monsterIds.length; i++) {
            var mid = monsterIds[i];
            if (!ModulusData.hasMonster(mid)) { continue; }
            counts[mid] = (counts[mid] || 0) + 1;
        }
        var seen = {};
        var letters = ["A", "B", "C", "D"];
        for (var j = 0; j < monsterIds.length; j++) {
            var id = monsterIds[j];
            var tmpl = ModulusData.MONSTERS[id];
            if (!tmpl) { continue; }
            seen[id] = (seen[id] || 0) + 1;
            var displayName = (counts[id] > 1) ? (tmpl.name + " " + letters[seen[id] - 1]) : tmpl.name;
            // Mild HP scaling when fighting solo so 1-hero runs stay fair and tense.
            var scale = (_state.party.length === 1 && !tmpl.boss) ? 0.65
                : (_state.party.length === 2 && !tmpl.boss) ? 0.82
                : 1.0;
            var hp = Math.max(6, Math.round(tmpl.maxHP * scale));
            enemies.push({
                index: enemies.length,
                templateId: id,
                name: displayName,
                image: tmpl.image,
                accent: tmpl.accent,
                maxHP: hp,
                hp: hp,
                ac: tmpl.ac,
                atkBonus: tmpl.atkBonus,
                dmgDice: tmpl.dmgDice.slice(),
                dmgBonus: tmpl.dmgBonus,
                specialName: tmpl.specialName || null,
                specialChance: tmpl.specialChance || 0,
                specialAoeDice: tmpl.specialAoeDice ? tmpl.specialAoeDice.slice() : null,
                specialAoeBonus: tmpl.specialAoeBonus || 0,
                xp: tmpl.xp,
                gold: tmpl.gold.slice(),
                undead: tmpl.undead,
                boss: tmpl.boss
            });
        }

        _clearDefending();
        _state.stepsSinceEncounter = 0;
        _state.mode = "combat";
        _state.combat = {
            round: 1,
            isBoss: Boolean(isBoss),
            enemies: enemies,
            activeHeroIdx: _firstLivingHero(0),
            targetEnemyIdx: 0
        };

        if (isBoss) {
            _log("Archon Malakor rises from the altar! \"The Modulus Relic is mine!\"", "enemy");
        } else {
            var names = enemies.map(function (e) { return e.name; }).join(", ");
            _log("Encounter! " + names + " blocks the corridor!", "enemy");
        }
    }

    function setTargetEnemy(enemyIdx) {
        if (!_state || _state.mode !== "combat" || !_state.combat) { return false; }
        var enemy = _state.combat.enemies[enemyIdx];
        if (!enemy || enemy.hp <= 0) { return false; }
        _state.combat.targetEnemyIdx = enemyIdx;
        return true;
    }

    function _resolveTargetEnemy() {
        var c = _state.combat;
        if (c.enemies[c.targetEnemyIdx] && c.enemies[c.targetEnemyIdx].hp > 0) {
            return c.targetEnemyIdx;
        }
        var next = _firstLivingEnemy(c.enemies);
        c.targetEnemyIdx = (next >= 0) ? next : 0;
        return next;
    }

    function _checkCombatWon() {
        var c = _state.combat;
        if (_firstLivingEnemy(c.enemies) !== -1) {
            return false;
        }
        var totalXP = 0;
        var totalGold = 0;
        for (var i = 0; i < c.enemies.length; i++) {
            var e = c.enemies[i];
            totalXP += e.xp;
            totalGold += e.gold[0] + Math.floor(Math.random() * (e.gold[1] - e.gold[0] + 1));
        }
        _state.gold += totalGold;
        _state.stats.battlesWon++;
        _state.stats.monstersSlain += c.enemies.length;
        _log("Victory! Earned " + totalXP + " XP each and " + totalGold + "g.", "loot");

        for (var h = 0; h < _state.party.length; h++) {
            var hero = _state.party[h];
            hero.defending = false;
            var gains = ModulusD20.grantXP(hero, totalXP);
            for (var g = 0; g < gains.length; g++) {
                _log(hero.name + " reached Level " + gains[g].level + " (+" + gains[g].hpGain + " HP)!", "system");
            }
        }

        var wasBoss = c.isBoss;
        _state.combat = null;
        if (wasBoss) {
            _state.bossDefeated = true;
            if (!_state.victoryShown) {
                _state.victoryShown = true;
                _state.mode = "victory";
                _log("Archon Malakor crumbles to dust! You claim the Modulus Relic!", "system");
                _save();
                return true;
            }
        }
        _state.mode = "explore";
        _save();
        return true;
    }

    function _pickEnemyTarget() {
        var weights = [];
        var total = 0;
        for (var i = 0; i < _state.party.length; i++) {
            if (_state.party[i].hp <= 0) { continue; }
            // Front row (slots 0-1) absorbs more melee aggro than back row (slots 2-3).
            var w = (i < 2) ? 3 : 1;
            weights.push({ idx: i, w: w });
            total += w;
        }
        if (total === 0) { return -1; }
        var roll = Math.random() * total;
        for (var j = 0; j < weights.length; j++) {
            roll -= weights[j].w;
            if (roll <= 0) { return weights[j].idx; }
        }
        return weights[weights.length - 1].idx;
    }

    function _runEnemyPhase() {
        var c = _state.combat;
        if (!c) { return; }
        for (var i = 0; i < c.enemies.length; i++) {
            var enemy = c.enemies[i];
            if (enemy.hp <= 0) { continue; }

            if (enemy.specialName && enemy.specialAoeDice && Math.random() < enemy.specialChance) {
                _log(enemy.name + " unleashes " + enemy.specialName + "!", "enemy");
                for (var p = 0; p < _state.party.length; p++) {
                    var victim = _state.party[p];
                    if (victim.hp <= 0) { continue; }
                    var rawAoe = ModulusD20.rollDice(enemy.specialAoeDice[1], enemy.specialAoeDice[0]) + enemy.specialAoeBonus;
                    if (victim.defending) {
                        rawAoe = Math.max(1, Math.floor(rawAoe * 0.5));
                    }
                    victim.hp = Math.max(0, victim.hp - rawAoe);
                    _pushEffect({ type: "heroHit", index: p, amount: rawAoe });
                    if (victim.hp === 0) {
                        _log(victim.name + " takes " + rawAoe + " and falls!", "enemy");
                    } else {
                        _log(victim.name + " takes " + rawAoe + " damage.", "enemy");
                    }
                }
            } else {
                var tIdx = _pickEnemyTarget();
                if (tIdx === -1) { break; }
                var hero = _state.party[tIdx];
                var d20 = ModulusD20.rollDice(20, 1);
                var ac = ModulusD20.getAC(hero);
                if (d20 === 1 || (d20 !== 20 && d20 + enemy.atkBonus < ac)) {
                    _log(enemy.name + " attacks " + hero.name + " and misses.", "info");
                } else {
                    var diceCount = (d20 === 20) ? enemy.dmgDice[0] * 2 : enemy.dmgDice[0];
                    var dmg = ModulusD20.rollDice(enemy.dmgDice[1], diceCount) + enemy.dmgBonus;
                    if (hero.defending) {
                        dmg = Math.max(1, Math.floor(dmg * 0.5));
                    }
                    hero.hp = Math.max(0, hero.hp - dmg);
                    _pushEffect({ type: "heroHit", index: tIdx, amount: dmg });
                    var tag = (d20 === 20) ? " (CRIT!)" : (hero.defending ? " (blocked)" : "");
                    if (hero.hp === 0) {
                        _log(enemy.name + " strikes " + hero.name + " for " + dmg + tag + " -- " + hero.name + " falls!", "enemy");
                    } else {
                        _log(enemy.name + " strikes " + hero.name + " for " + dmg + tag + ".", "enemy");
                    }
                }
            }

            if (_firstLivingHero(0) === -1) {
                _state.mode = "defeat";
                _log("Your entire party has fallen...", "enemy");
                return;
            }
        }

        _clearDefending();
        c.round++;
        c.activeHeroIdx = _firstLivingHero(0);
        _resolveTargetEnemy();
    }

    function _advanceCombatTurn() {
        _state.stats.turns++;
        if (_checkCombatWon()) {
            return;
        }
        var c = _state.combat;
        var nextHero = _firstLivingHero(c.activeHeroIdx + 1);
        if (nextHero !== -1) {
            c.activeHeroIdx = nextHero;
            _resolveTargetEnemy();
        } else {
            _runEnemyPhase();
        }
    }

    function _performWeaponAttack(hero, enemy, opts) {
        opts = opts || {};
        var cls = ModulusD20.CLASSES[hero.classId];
        var d20 = ModulusD20.rollDice(20, 1);
        var atkBonus = ModulusD20.getAttackBonus(hero) + (opts.hitBonus || 0);
        var critMin = opts.critMin || cls.critMin;
        var isCrit = (d20 >= critMin);
        var skillTag = opts.skillName ? (" with " + opts.skillName) : "";

        if (d20 === 1 || (!isCrit && d20 + atkBonus < enemy.ac)) {
            _log(hero.name + " swings at " + enemy.name + skillTag + " and misses.", "info");
            return;
        }
        var baseDice = cls.weaponDice[0] + (opts.extraDice || 0);
        var totalDice = isCrit ? baseDice * 2 : baseDice;
        var dmg = Math.max(1,
            ModulusD20.rollDice(cls.weaponDice[1], totalDice) +
            ModulusD20.getDamageBonus(hero) +
            (opts.flatBonus || 0)
        );
        enemy.hp = Math.max(0, enemy.hp - dmg);
        _pushEffect({ type: "enemyHit", index: enemy.index, amount: dmg, crit: isCrit });
        var critText = isCrit ? " CRITICAL!" : "";
        if (enemy.hp === 0) {
            _log(hero.name + " hits " + enemy.name + skillTag + " for " + dmg + "!" + critText + " " + enemy.name + " is defeated!", isCrit ? "crit" : "hit");
        } else {
            _log(hero.name + " hits " + enemy.name + skillTag + " for " + dmg + "!" + critText, isCrit ? "crit" : "hit");
        }
    }

    function combatAttack(enemyIdx) {
        if (!_state || _state.mode !== "combat") { return false; }
        if (enemyIdx !== undefined) { setTargetEnemy(enemyIdx); }
        var c = _state.combat;
        var hero = _state.party[c.activeHeroIdx];
        var tIdx = _resolveTargetEnemy();
        if (!hero || hero.hp <= 0 || tIdx === -1) { return false; }
        hero.defending = false;
        _performWeaponAttack(hero, c.enemies[tIdx]);
        _advanceCombatTurn();
        return true;
    }

    function combatDefend() {
        if (!_state || _state.mode !== "combat") { return false; }
        var hero = _state.party[_state.combat.activeHeroIdx];
        if (!hero || hero.hp <= 0) { return false; }
        hero.defending = true;
        _log(hero.name + " raises a guard (+2 AC, half damage).", "info");
        _advanceCombatTurn();
        return true;
    }

    function castSpell(casterIdx, spellId, targetIdx) {
        if (!_state || !ModulusD20.hasSpell(spellId)) { return false; }
        var inCombat = (_state.mode === "combat");
        var inCamp = (_state.mode === "camp" || _state.mode === "explore");
        if (!inCombat && !inCamp) { return false; }

        var spell = ModulusD20.SPELLS[spellId];
        if (inCamp && !spell.outOfCombat) { return false; }

        var hIdx = inCombat ? _state.combat.activeHeroIdx : casterIdx;
        var hero = _state.party[hIdx];
        if (!hero || hero.hp <= 0) { return false; }
        var known = ModulusD20.getKnownSpells(hero).some(function (s) { return s.id === spellId; });
        if (!known || hero.mp < spell.cost) {
            _log(hero.name + " doesn't have enough MP for " + spell.name + ".", "info");
            return false;
        }

        if (spell.kind === "heal" && spell.target === "ally") {
            var ally = _state.party[targetIdx];
            if (!ally || ally.hp <= 0) { return false; }
            hero.mp -= spell.cost;
            var mod = Math.max(0, ModulusD20.modifier(hero.stats[spell.bonusStat]));
            var healAmt = ModulusD20.rollDice(spell.diceSides, spell.diceCount) + (spell.flatBonus || 0) + mod;
            var before = ally.hp;
            ally.hp = Math.min(ally.maxHP, ally.hp + healAmt);
            _log(hero.name + " casts " + spell.name + " on " + ally.name + " (+" + (ally.hp - before) + " HP).", "heal");
        } else if (spell.kind === "heal" && spell.target === "allAllies") {
            hero.mp -= spell.cost;
            var aMod = Math.max(0, ModulusD20.modifier(hero.stats[spell.bonusStat]));
            var amt = ModulusD20.rollDice(spell.diceSides, spell.diceCount) + (spell.flatBonus || 0) + aMod;
            for (var a = 0; a < _state.party.length; a++) {
                if (_state.party[a].hp > 0) {
                    _state.party[a].hp = Math.min(_state.party[a].maxHP, _state.party[a].hp + amt);
                }
            }
            _log(hero.name + " casts " + spell.name + "! Living allies restore up to " + amt + " HP.", "heal");
        } else if (spell.kind === "revive") {
            var fallen = _state.party[targetIdx];
            if (!fallen || fallen.hp > 0) { return false; }
            hero.mp -= spell.cost;
            fallen.hp = Math.max(1, Math.ceil(fallen.maxHP * spell.healRatio));
            _log(hero.name + " casts " + spell.name + "! " + fallen.name + " rises with " + fallen.hp + " HP.", "heal");
        } else if (spell.kind === "damage" && spell.target === "enemy") {
            if (!inCombat) { return false; }
            if (targetIdx !== undefined) { setTargetEnemy(targetIdx); }
            var tIdx = _resolveTargetEnemy();
            if (tIdx === -1) { return false; }
            var foe = _state.combat.enemies[tIdx];
            hero.mp -= spell.cost;
            var dMod = Math.max(0, ModulusD20.modifier(hero.stats[spell.bonusStat]));
            var dmg = ModulusD20.rollDice(spell.diceSides, spell.diceCount) + dMod;
            if (spell.bonusVsUndead && foe.undead) {
                dmg += spell.bonusVsUndead;
            }
            foe.hp = Math.max(0, foe.hp - dmg);
            _pushEffect({ type: "enemyHit", index: foe.index, amount: dmg, crit: false });
            _log(hero.name + " casts " + spell.name + " on " + foe.name + " for " + dmg + "!" + (foe.hp === 0 ? " Defeated!" : ""), "hit");
        } else if (spell.kind === "damage" && spell.target === "allEnemies") {
            if (!inCombat) { return false; }
            hero.mp -= spell.cost;
            var mMod = Math.max(0, ModulusD20.modifier(hero.stats[spell.bonusStat]));
            _log(hero.name + " casts " + spell.name + "!", "hit");
            for (var e = 0; e < _state.combat.enemies.length; e++) {
                var ef = _state.combat.enemies[e];
                if (ef.hp <= 0) { continue; }
                var eDmg = ModulusD20.rollDice(spell.diceSides, spell.diceCount) + mMod;
                ef.hp = Math.max(0, ef.hp - eDmg);
                _pushEffect({ type: "enemyHit", index: ef.index, amount: eDmg, crit: false });
                _log("  " + ef.name + " takes " + eDmg + (ef.hp === 0 ? " (defeated!)." : "."), "hit");
            }
        } else if (spell.kind === "weaponSkill") {
            if (!inCombat) { return false; }
            hero.mp -= spell.cost;
            if (spell.target === "allEnemies") {
                for (var we = 0; we < _state.combat.enemies.length; we++) {
                    if (_state.combat.enemies[we].hp > 0) {
                        _performWeaponAttack(hero, _state.combat.enemies[we], {
                            skillName: spell.name,
                            hitBonus: spell.hitBonus,
                            extraDice: spell.extraDice,
                            flatBonus: spell.flatBonus,
                            critMin: spell.critMin
                        });
                    }
                }
            } else {
                if (targetIdx !== undefined) { setTargetEnemy(targetIdx); }
                var wt = _resolveTargetEnemy();
                if (wt === -1) { return false; }
                _performWeaponAttack(hero, _state.combat.enemies[wt], {
                    skillName: spell.name,
                    hitBonus: spell.hitBonus,
                    extraDice: spell.extraDice,
                    flatBonus: spell.flatBonus,
                    critMin: spell.critMin
                });
            }
        } else {
            return false;
        }

        if (inCombat) {
            hero.defending = false;
            _advanceCombatTurn();
        } else {
            _save();
        }
        return true;
    }

    function useItem(itemId, targetIdx) {
        if (!_state || !ModulusData.hasItem(itemId)) { return false; }
        var qty = _state.inventory[itemId] || 0;
        if (qty <= 0) { return false; }

        var inCombat = (_state.mode === "combat");
        var inCamp = (_state.mode === "camp" || _state.mode === "explore" || _state.mode === "town");
        if (!inCombat && !inCamp) { return false; }

        var item = ModulusData.ITEMS[itemId];
        if (item.combatOnly && !inCombat) { return false; }

        var actor = inCombat ? _state.party[_state.combat.activeHeroIdx] : null;
        if (inCombat && (!actor || actor.hp <= 0)) { return false; }

        if (item.kind === "flee") {
            if (_state.combat.isBoss) {
                _log("A Smoke Bomb can't break Archon Malakor's ward!", "info");
                return false;
            }
            _state.inventory[itemId] = qty - 1;
            _state.combat = null;
            _state.mode = "explore";
            _clearDefending();
            _log(actor.name + " throws a Smoke Bomb! The party slips away.", "system");
            _save();
            return true;
        }

        var ally = _state.party[targetIdx];
        if (!ally) { return false; }

        if (item.kind === "heal") {
            if (ally.hp <= 0) { return false; }
            _state.inventory[itemId] = qty - 1;
            var amt = ModulusD20.rollDice(item.diceSides, item.diceCount) + (item.flatBonus || 0);
            var prev = ally.hp;
            ally.hp = Math.min(ally.maxHP, ally.hp + amt);
            _log((actor ? actor.name + " gives " : "Used ") + item.name + (actor ? " to " : " on ") + ally.name + " (+" + (ally.hp - prev) + " HP).", "heal");
        } else if (item.kind === "mana") {
            if (ally.hp <= 0) { return false; }
            _state.inventory[itemId] = qty - 1;
            var prevMP = ally.mp;
            ally.mp = Math.min(ally.maxMP, ally.mp + item.flatBonus);
            _log((actor ? actor.name + " gives " : "Used ") + item.name + (actor ? " to " : " on ") + ally.name + " (+" + (ally.mp - prevMP) + " MP).", "heal");
        } else if (item.kind === "revive") {
            if (ally.hp > 0) { return false; }
            _state.inventory[itemId] = qty - 1;
            ally.hp = Math.max(1, Math.ceil(ally.maxHP * item.healRatio));
            _log(item.name + " revives " + ally.name + " with " + ally.hp + " HP!", "heal");
        } else {
            return false;
        }

        if (inCombat) {
            actor.defending = false;
            _advanceCombatTurn();
        } else {
            _save();
        }
        return true;
    }

    function combatFlee() {
        if (!_state || _state.mode !== "combat") { return false; }
        var c = _state.combat;
        if (c.isBoss) {
            _log("There is no fleeing from Archon Malakor!", "enemy");
            return false;
        }
        var hero = _state.party[c.activeHeroIdx];
        if (!hero || hero.hp <= 0) { return false; }
        var roll = ModulusD20.rollDice(20, 1) + ModulusD20.modifier(hero.stats.dex);
        var dc = 10 + _state.floor * 2;
        if (roll >= dc) {
            _state.combat = null;
            _state.mode = "explore";
            _clearDefending();
            _log(hero.name + " leads a hasty retreat!", "system");
            _save();
            return true;
        }
        _log("Couldn't break free! The enemies press the attack.", "enemy");
        _runEnemyPhase();
        return false;
    }

    function getSnapshot() {
        if (!_state) { return null; }
        return {
            mode: _state.mode,
            hasSave: hasSavedGame(),
            party: _state.party.map(ModulusD20.cloneHero),
            gold: _state.gold,
            inventory: {
                potion: _state.inventory.potion || 0,
                ether: _state.inventory.ether || 0,
                phoenix: _state.inventory.phoenix || 0,
                smoke: _state.inventory.smoke || 0
            },
            floor: _state.floor,
            floorInfo: ModulusData.FLOORS[_state.floor],
            x: _state.x,
            y: _state.y,
            dir: _state.dir,
            unlockedFloor: _state.unlockedFloor,
            explored: _state.explored,
            openedChests: Object.assign({}, _state.openedChests),
            usedFountains: Object.assign({}, _state.usedFountains),
            bossDefeated: _state.bossDefeated,
            prompt: getPrompt(),
            stats: Object.assign({}, _state.stats),
            combat: _state.combat ? {
                round: _state.combat.round,
                isBoss: _state.combat.isBoss,
                activeHeroIdx: _state.combat.activeHeroIdx,
                targetEnemyIdx: _state.combat.targetEnemyIdx,
                enemies: _state.combat.enemies.map(function (e) { return Object.assign({}, e); })
            } : null,
            log: _state.log.slice()
        };
    }

    return {
        SAVE_KEY: SAVE_KEY,
        init: init,
        hasSavedGame: hasSavedGame,
        startNewGame: startNewGame,
        loadSavedGame: loadSavedGame,
        clearSave: clearSave,
        addHeroToParty: addHeroToParty,
        removeHeroFromParty: removeHeroFromParty,
        swapPartyMembers: swapPartyMembers,
        restAtInn: restAtInn,
        visitShrine: visitShrine,
        buyItem: buyItem,
        enterDungeon: enterDungeon,
        returnToTown: returnToTown,
        toggleCamp: toggleCamp,
        continueExploring: continueExploring,
        recoverFromDefeat: recoverFromDefeat,
        turnLeft: turnLeft,
        turnRight: turnRight,
        moveForward: moveForward,
        moveBackward: moveBackward,
        interact: interact,
        setTargetEnemy: setTargetEnemy,
        combatAttack: combatAttack,
        combatDefend: combatDefend,
        castSpell: castSpell,
        useItem: useItem,
        combatFlee: combatFlee,
        consumeEffects: consumeEffects,
        getSnapshot: getSnapshot
    };
})();
