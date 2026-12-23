/*
 * The Wine-Dark Sea -- pure game state machine (zero DOM dependencies).
 * Manages officers (OGL d20), ship stats, Mediterranean sailing physics,
 * wind/day cycle, commodity markets, shipyard upgrades, palace contracts,
 * out-of-combat rites/supplies, and localStorage persistence.
 */
var WineDarkEngine = (function () {
    "use strict";

    var SAVE_KEY = "winedarksea_save_v1";
    var SAVE_VERSION = 1;
    var MAX_LOG = 60;
    var SECONDS_PER_DAY = 14;

    var _storage = null;
    var _state = null;
    var _lastEffects = [];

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

    function _makeEmptyCargo() {
        var c = {};
        for (var i = 0; i < WineDarkData.COMMODITY_ORDER.length; i++) {
            c[WineDarkData.COMMODITY_ORDER[i]] = 0;
        }
        return c;
    }

    function _makeStartingItems() {
        return {
            wine_flask: 2,
            nectar: 1,
            moly: 0,
            mist: 1
        };
    }

    function _rollMarketPrices() {
        var markets = {};
        for (var i = 0; i < WineDarkData.PORT_ORDER.length; i++) {
            var pid = WineDarkData.PORT_ORDER[i];
            var port = WineDarkData.PORTS[pid];
            markets[pid] = {};
            for (var j = 0; j < WineDarkData.COMMODITY_ORDER.length; j++) {
                var cid = WineDarkData.COMMODITY_ORDER[j];
                var com = WineDarkData.COMMODITIES[cid];
                var regional = port.priceMod[cid] || 1.0;
                var variance = 0.90 + Math.random() * 0.22;
                markets[pid][cid] = Math.max(6, Math.round(com.basePrice * regional * variance));
            }
        }
        return markets;
    }

    function _generatePortContracts(portId, day) {
        var port = WineDarkData.PORTS[portId];
        if (!port) { return []; }
        var others = [];
        for (var i = 0; i < WineDarkData.PORT_ORDER.length; i++) {
            var oid = WineDarkData.PORT_ORDER[i];
            if (oid !== portId) {
                others.push(oid);
            }
        }
        // Pick three distinct destinations sorted by variety.
        for (var s = others.length - 1; s > 0; s--) {
            var r = Math.floor(Math.random() * (s + 1));
            var tmp = others[s];
            others[s] = others[r];
            others[r] = tmp;
        }
        var contracts = [];
        for (var k = 0; k < WineDarkData.CONTRACT_TYPES.length; k++) {
            var tmpl = WineDarkData.CONTRACT_TYPES[k];
            var destId = others[k % others.length];
            var dest = WineDarkData.PORTS[destId];
            var dist = Math.round(WineDarkData.distance(port.x, port.y, dest.x, dest.y));
            var distFactor = 0.8 + dist / 340;
            var id = portId + "_" + tmpl.id + "_" + day + "_" + k;
            var reward = Math.round(tmpl.rewardBase * distFactor);
            var xp = Math.round(tmpl.xpBase * distFactor);

            if (tmpl.id === "cargo_run") {
                // Pick a commodity the destination pays well for.
                var bestCid = WineDarkData.COMMODITY_ORDER[0];
                var bestMod = 0;
                for (var c = 0; c < WineDarkData.COMMODITY_ORDER.length; c++) {
                    var cid = WineDarkData.COMMODITY_ORDER[c];
                    var m = dest.priceMod[cid] || 1;
                    if (m > bestMod) {
                        bestMod = m;
                        bestCid = cid;
                    }
                }
                var qty = 3 + Math.floor(Math.random() * 3);
                var com = WineDarkData.COMMODITIES[bestCid];
                var cargoBonus = Math.round(com.basePrice * qty * 1.35);
                contracts.push({
                    id: id,
                    type: tmpl.id,
                    label: tmpl.label,
                    fromPort: portId,
                    toPort: destId,
                    commodity: bestCid,
                    qty: qty,
                    reward: reward + cargoBonus,
                    xp: xp,
                    desc: "Deliver " + qty + " " + com.name + " to " + dest.name + "."
                });
            } else {
                var desc = tmpl.descTemplate
                    .replace(/\{from\}/g, port.name)
                    .replace(/\{to\}/g, dest.name);
                contracts.push({
                    id: id,
                    type: tmpl.id,
                    label: tmpl.label,
                    fromPort: portId,
                    toPort: destId,
                    commodity: null,
                    qty: 0,
                    reward: reward,
                    xp: xp,
                    desc: desc
                });
            }
        }
        return contracts;
    }

    function _createAmbientShips() {
        var ships = [];
        for (var i = 0; i < WineDarkData.AMBIENT_ROUTES.length; i++) {
            var r = WineDarkData.AMBIENT_ROUTES[i];
            var pts = r.waypoints;
            var segLengths = [];
            var totalLen = 0;
            for (var p = 0; p < pts.length - 1; p++) {
                var len = WineDarkData.distance(pts[p][0], pts[p][1], pts[p + 1][0], pts[p + 1][1]);
                segLengths.push(len);
                totalLen += len;
            }
            var startDist = totalLen * (0.15 + (i * 0.17) % 0.7);
            var sample = _samplePolyline(pts, segLengths, startDist);
            ships.push({
                id: r.id,
                name: r.name,
                kind: r.kind,
                from: r.from,
                to: r.to,
                speed: r.speed,
                waypoints: pts,
                segLengths: segLengths,
                totalLen: Math.max(1, totalLen),
                distAlong: startDist,
                forward: true,
                x: sample.x,
                y: sample.y,
                angle: sample.angle,
                hailCooldown: 0
            });
        }
        return ships;
    }

    function _samplePolyline(pts, segLengths, dist) {
        var rem = Math.max(0, dist);
        for (var i = 0; i < segLengths.length; i++) {
            var sl = segLengths[i];
            if (rem <= sl || i === segLengths.length - 1) {
                var ratio = sl > 0 ? Math.min(1, rem / sl) : 0;
                var x1 = pts[i][0], y1 = pts[i][1];
                var x2 = pts[i + 1][0], y2 = pts[i + 1][1];
                return {
                    x: x1 + (x2 - x1) * ratio,
                    y: y1 + (y2 - y1) * ratio,
                    angle: Math.atan2(y2 - y1, x2 - x1)
                };
            }
            rem -= sl;
        }
        return { x: pts[0][0], y: pts[0][1], angle: 0 };
    }

    function _createFreshState(party) {
        var startPort = WineDarkData.PORTS.pylos;
        var shipDef = WineDarkData.SHIPS.triakonter;
        var portContracts = {};
        for (var i = 0; i < WineDarkData.PORT_ORDER.length; i++) {
            var pid = WineDarkData.PORT_ORDER[i];
            portContracts[pid] = _generatePortContracts(pid, 1);
        }
        var state = {
            version: SAVE_VERSION,
            mode: "port",
            returnMode: "port",
            portId: "pylos",
            day: 1,
            dayProgress: 0,
            windIndex: 4, // Etesian Breeze
            drachmae: 160,
            provisions: 24,
            party: party,
            ship: {
                classId: shipDef.id,
                name: "Black-Prowed Argo",
                hull: shipDef.maxHull,
                maxHull: shipDef.maxHull,
                crew: 12,
                weapons: ["archers"],
                x: startPort.x,
                y: startPort.y,
                angle: 0.4,
                speed: 0,
                throttle: 0,
                waypoint: null,
                coastHit: null
            },
            cargo: _makeEmptyCargo(),
            cargoAvgCost: _makeEmptyCargo(),
            items: _makeStartingItems(),
            markets: _rollMarketPrices(),
            lastMarketDay: 1,
            portContracts: portContracts,
            activeContract: null,
            visitedPorts: { pylos: true },
            ambientShips: _createAmbientShips(),
            stats: {
                daysSailed: 0,
                contractsCompleted: 0,
                tradesMade: 0,
                profitsEarned: 0
            },
            log: []
        };
        _addLog(state, "Your triakonter rests in Sandy Pylos. Wanax Nestor wishes you fair winds across the Wine-Dark Sea.", "event");
        _addLog(state, "Tip: Buy Olive Oil here, pick up a Palace Contract, then Set Sail for Mycenae, Knossos, or Alashiya.", "info");
        return state;
    }

    function _addLog(state, text, kind) {
        state.log.unshift({ text: String(text), kind: kind || "info", day: state.day });
        if (state.log.length > MAX_LOG) {
            state.log.length = MAX_LOG;
        }
    }

    function _pushEffect(eff) {
        _lastEffects.push(eff);
        if (_lastEffects.length > 16) {
            _lastEffects.shift();
        }
    }

    function _getCargoUsed(state) {
        var total = 0;
        for (var i = 0; i < WineDarkData.COMMODITY_ORDER.length; i++) {
            var cid = WineDarkData.COMMODITY_ORDER[i];
            total += state.cargo[cid] || 0;
        }
        return total;
    }

    function _getShipDef(state) {
        return WineDarkData.SHIPS[state.ship.classId] || WineDarkData.SHIPS.triakonter;
    }

    function _save() {
        if (!_state || _state.mode === "title") { return; }
        var store = _storage || _defaultStorage();
        if (!store) { return; }
        try {
            var payload = {
                version: SAVE_VERSION,
                mode: _state.mode === "camp" ? _state.returnMode : _state.mode,
                portId: _state.portId,
                day: _state.day,
                dayProgress: _state.dayProgress,
                windIndex: _state.windIndex,
                drachmae: _state.drachmae,
                provisions: _state.provisions,
                party: _state.party,
                ship: _state.ship,
                cargo: _state.cargo,
                cargoAvgCost: _state.cargoAvgCost,
                items: _state.items,
                markets: _state.markets,
                lastMarketDay: _state.lastMarketDay,
                portContracts: _state.portContracts,
                activeContract: _state.activeContract,
                visitedPorts: _state.visitedPorts,
                stats: _state.stats,
                log: _state.log.slice(0, 30)
            };
            store.setItem(SAVE_KEY, JSON.stringify(payload));
        } catch (e) {
            // Ignore storage quota / privacy mode errors.
        }
    }

    function _sanitizeLoadedState(raw) {
        if (!raw || typeof raw !== "object" || raw.version !== SAVE_VERSION) {
            return null;
        }
        if (!Array.isArray(raw.party) || raw.party.length < WineDarkD20.MIN_PARTY_SIZE) {
            return null;
        }
        var party = [];
        for (var i = 0; i < raw.party.length && i < WineDarkD20.MAX_PARTY_SIZE; i++) {
            party.push(WineDarkD20.createHero(raw.party[i]));
        }
        var fresh = _createFreshState(party);
        fresh.mode = (raw.mode === "sea") ? "sea" : "port";
        fresh.returnMode = fresh.mode;
        fresh.portId = WineDarkData.hasPort(raw.portId) ? raw.portId : "pylos";
        fresh.day = WineDarkD20.clampInt(raw.day, 1, 99999, 1);
        fresh.dayProgress = (typeof raw.dayProgress === "number" && Number.isFinite(raw.dayProgress))
            ? Math.max(0, Math.min(SECONDS_PER_DAY, raw.dayProgress))
            : 0;
        fresh.windIndex = WineDarkD20.clampInt(raw.windIndex, 0, WineDarkData.WINDS.length - 1, 4);
        fresh.drachmae = WineDarkD20.clampInt(raw.drachmae, 0, 9999999, 160);
        fresh.provisions = WineDarkD20.clampInt(raw.provisions, 0, 999, 24);

        if (raw.ship && typeof raw.ship === "object") {
            var cid = WineDarkData.hasShip(raw.ship.classId) ? raw.ship.classId : "triakonter";
            var sdef = WineDarkData.SHIPS[cid];
            fresh.ship.classId = cid;
            fresh.ship.name = WineDarkD20.sanitizeName(raw.ship.name, "Black-Prowed Argo");
            fresh.ship.maxHull = sdef.maxHull;
            fresh.ship.hull = WineDarkD20.clampInt(raw.ship.hull, 1, sdef.maxHull, sdef.maxHull);
            fresh.ship.crew = WineDarkD20.clampInt(raw.ship.crew, 1, sdef.maxCrew, sdef.minCrew);
            fresh.ship.x = (typeof raw.ship.x === "number" && Number.isFinite(raw.ship.x))
                ? Math.max(20, Math.min(WineDarkData.WORLD_W - 20, raw.ship.x))
                : WineDarkData.PORTS[fresh.portId].x;
            fresh.ship.y = (typeof raw.ship.y === "number" && Number.isFinite(raw.ship.y))
                ? Math.max(20, Math.min(WineDarkData.WORLD_H - 20, raw.ship.y))
                : WineDarkData.PORTS[fresh.portId].y;
            var safePos = WineDarkData.resolveLandCollision(fresh.ship.x, fresh.ship.y, WineDarkData.SHIP_RADIUS);
            fresh.ship.x = safePos.x;
            fresh.ship.y = safePos.y;
            fresh.ship.angle = (typeof raw.ship.angle === "number" && Number.isFinite(raw.ship.angle))
                ? raw.ship.angle
                : 0;
            if (Array.isArray(raw.ship.weapons)) {
                var weps = [];
                for (var w = 0; w < raw.ship.weapons.length && weps.length < sdef.weaponSlots; w++) {
                    if (WineDarkData.hasShipWeapon(raw.ship.weapons[w])) {
                        weps.push(raw.ship.weapons[w]);
                    }
                }
                fresh.ship.weapons = weps;
            }
        }

        if (raw.cargo && typeof raw.cargo === "object") {
            for (var ci = 0; ci < WineDarkData.COMMODITY_ORDER.length; ci++) {
                var comId = WineDarkData.COMMODITY_ORDER[ci];
                fresh.cargo[comId] = WineDarkD20.clampInt(raw.cargo[comId], 0, 200, 0);
                if (raw.cargoAvgCost && typeof raw.cargoAvgCost === "object") {
                    fresh.cargoAvgCost[comId] = WineDarkD20.clampInt(raw.cargoAvgCost[comId], 0, 9999, 0);
                }
            }
        }

        if (raw.items && typeof raw.items === "object") {
            for (var ii = 0; ii < WineDarkData.ITEM_ORDER.length; ii++) {
                var itemId = WineDarkData.ITEM_ORDER[ii];
                fresh.items[itemId] = WineDarkD20.clampInt(raw.items[itemId], 0, 99, 0);
            }
        }

        if (raw.markets && typeof raw.markets === "object") {
            for (var pi = 0; pi < WineDarkData.PORT_ORDER.length; pi++) {
                var pid = WineDarkData.PORT_ORDER[pi];
                if (raw.markets[pid] && typeof raw.markets[pid] === "object") {
                    for (var cj = 0; cj < WineDarkData.COMMODITY_ORDER.length; cj++) {
                        var k = WineDarkData.COMMODITY_ORDER[cj];
                        if (typeof raw.markets[pid][k] === "number" && Number.isFinite(raw.markets[pid][k])) {
                            fresh.markets[pid][k] = WineDarkD20.clampInt(raw.markets[pid][k], 5, 500, fresh.markets[pid][k]);
                        }
                    }
                }
            }
        }
        fresh.lastMarketDay = WineDarkD20.clampInt(raw.lastMarketDay, 1, fresh.day, 1);

        if (raw.visitedPorts && typeof raw.visitedPorts === "object") {
            for (var vp = 0; vp < WineDarkData.PORT_ORDER.length; vp++) {
                var vpid = WineDarkData.PORT_ORDER[vp];
                if (raw.visitedPorts[vpid]) {
                    fresh.visitedPorts[vpid] = true;
                }
            }
        }

        if (raw.activeContract && typeof raw.activeContract === "object" &&
            WineDarkData.hasPort(raw.activeContract.toPort) &&
            WineDarkData.hasPort(raw.activeContract.fromPort)) {
            fresh.activeContract = {
                id: String(raw.activeContract.id || "c_saved"),
                type: String(raw.activeContract.type || "dispatch"),
                label: String(raw.activeContract.label || "Palace Contract"),
                fromPort: raw.activeContract.fromPort,
                toPort: raw.activeContract.toPort,
                commodity: WineDarkData.hasCommodity(raw.activeContract.commodity) ? raw.activeContract.commodity : null,
                qty: WineDarkD20.clampInt(raw.activeContract.qty, 0, 50, 0),
                reward: WineDarkD20.clampInt(raw.activeContract.reward, 10, 5000, 75),
                xp: WineDarkD20.clampInt(raw.activeContract.xp, 10, 2000, 50),
                desc: String(raw.activeContract.desc || "Deliver palace tribute.")
            };
        }

        if (raw.stats && typeof raw.stats === "object") {
            fresh.stats.daysSailed = WineDarkD20.clampInt(raw.stats.daysSailed, 0, 999999, 0);
            fresh.stats.contractsCompleted = WineDarkD20.clampInt(raw.stats.contractsCompleted, 0, 99999, 0);
            fresh.stats.tradesMade = WineDarkD20.clampInt(raw.stats.tradesMade, 0, 99999, 0);
            fresh.stats.profitsEarned = WineDarkD20.clampInt(raw.stats.profitsEarned, 0, 9999999, 0);
        }

        if (Array.isArray(raw.log) && raw.log.length > 0) {
            fresh.log = [];
            for (var li = 0; li < raw.log.length && li < MAX_LOG; li++) {
                var entry = raw.log[li];
                if (entry && typeof entry.text === "string") {
                    fresh.log.push({
                        text: entry.text.slice(0, 220),
                        kind: String(entry.kind || "info"),
                        day: WineDarkD20.clampInt(entry.day, 1, 99999, fresh.day)
                    });
                }
            }
        }
        return fresh;
    }

    function hasSave() {
        var store = _storage || _defaultStorage();
        if (!store) { return false; }
        try {
            var txt = store.getItem(SAVE_KEY);
            if (!txt) { return false; }
            var parsed = JSON.parse(txt);
            return Boolean(parsed && parsed.version === SAVE_VERSION && Array.isArray(parsed.party) && parsed.party.length > 0);
        } catch (e) {
            return false;
        }
    }

    function clearSave() {
        var store = _storage || _defaultStorage();
        if (!store) { return; }
        try {
            store.removeItem(SAVE_KEY);
        } catch (e) {
            // ignore
        }
    }

    function init(storageOverride) {
        if (storageOverride !== undefined) {
            _storage = storageOverride;
        }
        _state = {
            version: SAVE_VERSION,
            mode: "title",
            hasSave: hasSave()
        };
        return getSnapshot();
    }

    function showTitle() {
        if (_state && _state.mode !== "title") {
            _save();
        }
        _state = {
            version: SAVE_VERSION,
            mode: "title",
            hasSave: hasSave()
        };
        return getSnapshot();
    }

    function startQuickGame() {
        var party = WineDarkD20.createPresetParty();
        _state = _createFreshState(party);
        _save();
        return getSnapshot();
    }

    function startCustomGame(specs) {
        if (!Array.isArray(specs) || specs.length < WineDarkD20.MIN_PARTY_SIZE) {
            return startQuickGame();
        }
        var party = [];
        for (var i = 0; i < specs.length && i < WineDarkD20.MAX_PARTY_SIZE; i++) {
            party.push(WineDarkD20.createHero(specs[i]));
        }
        _state = _createFreshState(party);
        _save();
        return getSnapshot();
    }

    function loadSavedGame() {
        var store = _storage || _defaultStorage();
        if (!store) { return false; }
        try {
            var txt = store.getItem(SAVE_KEY);
            if (!txt) { return false; }
            var parsed = JSON.parse(txt);
            var clean = _sanitizeLoadedState(parsed);
            if (!clean) { return false; }
            _state = clean;
            return true;
        } catch (e) {
            return false;
        }
    }

    // ---- Port Actions: Market, Provisions, Supplies ----

    function buyCommodity(cid, qty) {
        if (!_state || _state.mode !== "port" || !WineDarkData.hasCommodity(cid)) { return false; }
        var amount = WineDarkD20.clampInt(qty, 1, 50, 1);
        var shipDef = _getShipDef(_state);
        var freeSpace = shipDef.cargoCap - _getCargoUsed(_state);
        if (freeSpace <= 0) {
            _addLog(_state, "Your hold is full (" + shipDef.cargoCap + " capacity).", "warn");
            return false;
        }
        amount = Math.min(amount, freeSpace);
        var unitPrice = _state.markets[_state.portId][cid];
        var maxAffordable = Math.floor(_state.drachmae / unitPrice);
        if (maxAffordable <= 0) {
            _addLog(_state, "Not enough drachmae to buy " + WineDarkData.COMMODITIES[cid].name + " (" + unitPrice + " dr).", "warn");
            return false;
        }
        amount = Math.min(amount, maxAffordable);
        var totalCost = unitPrice * amount;
        var prevQty = _state.cargo[cid] || 0;
        var prevAvg = _state.cargoAvgCost[cid] || 0;
        var newQty = prevQty + amount;
        _state.cargoAvgCost[cid] = Math.round(((prevQty * prevAvg) + totalCost) / newQty);
        _state.cargo[cid] = newQty;
        _state.drachmae -= totalCost;
        _state.stats.tradesMade++;
        _addLog(_state, "Loaded " + amount + " " + WineDarkData.COMMODITIES[cid].name + " for " + totalCost + " dr (" + unitPrice + " dr ea).", "loot");
        _save();
        return true;
    }

    function sellCommodity(cid, qty) {
        if (!_state || _state.mode !== "port" || !WineDarkData.hasCommodity(cid)) { return false; }
        var held = _state.cargo[cid] || 0;
        if (held <= 0) { return false; }
        var amount = Math.min(held, WineDarkD20.clampInt(qty, 1, 50, 1));
        var unitPrice = _state.markets[_state.portId][cid];
        var revenue = unitPrice * amount;
        var costBasis = (_state.cargoAvgCost[cid] || unitPrice) * amount;
        var profit = revenue - costBasis;
        _state.cargo[cid] = held - amount;
        if (_state.cargo[cid] === 0) {
            _state.cargoAvgCost[cid] = 0;
        }
        _state.drachmae += revenue;
        _state.stats.tradesMade++;
        if (profit > 0) {
            _state.stats.profitsEarned += profit;
        }
        var profitText = profit >= 0 ? (" (+" + profit + " dr profit)") : (" (" + profit + " dr)");
        _addLog(_state, "Sold " + amount + " " + WineDarkData.COMMODITIES[cid].name + " for " + revenue + " dr" + profitText + ".", "loot");
        _save();
        return true;
    }

    function buyProvisions(days) {
        if (!_state || _state.mode !== "port") { return false; }
        var amount = WineDarkD20.clampInt(days, 1, 50, 10);
        var cost = amount * WineDarkData.PROVISION_COST;
        if (_state.drachmae < cost) {
            _addLog(_state, "You need " + cost + " dr to stock " + amount + " days of provisions.", "warn");
            return false;
        }
        _state.drachmae -= cost;
        _state.provisions = Math.min(180, _state.provisions + amount);
        _addLog(_state, "Stowed " + amount + " days of barley, figs, and water skins (-" + cost + " dr).", "info");
        _save();
        return true;
    }

    function buyItem(itemId) {
        if (!_state || _state.mode !== "port" || !WineDarkData.hasItem(itemId)) { return false; }
        var item = WineDarkData.ITEMS[itemId];
        if (_state.drachmae < item.cost) {
            _addLog(_state, "Not enough drachmae for " + item.name + " (" + item.cost + " dr).", "warn");
            return false;
        }
        _state.drachmae -= item.cost;
        _state.items[itemId] = (_state.items[itemId] || 0) + 1;
        _addLog(_state, "Purchased " + item.name + " (-" + item.cost + " dr).", "info");
        _save();
        return true;
    }

    // ---- Port Actions: Shipyard ----

    function repairShip() {
        if (!_state || _state.mode !== "port") { return false; }
        var missing = _state.ship.maxHull - _state.ship.hull;
        if (missing <= 0) {
            _addLog(_state, "Your hull timbers are already sound.", "info");
            return false;
        }
        var fullCost = missing * WineDarkData.REPAIR_COST_PER_HP;
        var canAffordHP = Math.min(missing, Math.floor(_state.drachmae / WineDarkData.REPAIR_COST_PER_HP));
        if (canAffordHP <= 0) {
            _addLog(_state, "Not enough drachmae to caulk the hull (" + WineDarkData.REPAIR_COST_PER_HP + " dr per HP).", "warn");
            return false;
        }
        var spent = canAffordHP * WineDarkData.REPAIR_COST_PER_HP;
        _state.drachmae -= spent;
        _state.ship.hull += canAffordHP;
        _addLog(_state, "Shipwrights caulked " + canAffordHP + " hull damage (-" + spent + " dr" + (spent < fullCost ? ", partial repair" : "") + ").", "heal");
        _save();
        return true;
    }

    function buyShip(classId) {
        if (!_state || _state.mode !== "port" || !WineDarkData.hasShip(classId)) { return false; }
        var port = WineDarkData.PORTS[_state.portId];
        if (port.shipsForSale.indexOf(classId) < 0) {
            _addLog(_state, port.name + "'s slipways do not build that vessel.", "warn");
            return false;
        }
        if (_state.ship.classId === classId) {
            _addLog(_state, "You already sail a " + WineDarkData.SHIPS[classId].name + ".", "info");
            return false;
        }
        var curDef = _getShipDef(_state);
        var nextDef = WineDarkData.SHIPS[classId];
        if (_getCargoUsed(_state) > nextDef.cargoCap) {
            _addLog(_state, "Sell cargo first — your hold (" + _getCargoUsed(_state) + ") exceeds the " + nextDef.name + "'s capacity (" + nextDef.cargoCap + ").", "warn");
            return false;
        }
        var tradeIn = Math.floor(curDef.cost * 0.65);
        var netCost = Math.max(0, nextDef.cost - tradeIn);
        if (_state.drachmae < netCost) {
            _addLog(_state, "You need " + netCost + " dr (after " + tradeIn + " dr trade-in) for the " + nextDef.name + ".", "warn");
            return false;
        }
        _state.drachmae -= netCost;
        _state.ship.classId = nextDef.id;
        _state.ship.maxHull = nextDef.maxHull;
        _state.ship.hull = nextDef.maxHull;
        _state.ship.crew = Math.max(nextDef.minCrew, Math.min(nextDef.maxCrew, _state.ship.crew));
        if (_state.ship.weapons.length > nextDef.weaponSlots) {
            _state.ship.weapons = _state.ship.weapons.slice(0, nextDef.weaponSlots);
        }
        _addLog(_state, "Commissioned a " + nextDef.name + " at " + port.name + " (-" + netCost + " dr after trade-in)!", "event");
        _save();
        return true;
    }

    function buyShipWeapon(weaponId) {
        if (!_state || _state.mode !== "port" || !WineDarkData.hasShipWeapon(weaponId)) { return false; }
        var shipDef = _getShipDef(_state);
        var wep = WineDarkData.SHIP_WEAPONS[weaponId];
        if (_state.ship.weapons.indexOf(weaponId) >= 0) {
            _addLog(_state, wep.name + " are already fitted aboard your ship.", "info");
            return false;
        }
        if (_state.ship.weapons.length >= shipDef.weaponSlots) {
            _addLog(_state, "All " + shipDef.weaponSlots + " armament slots are full. Remove one first or upgrade your hull.", "warn");
            return false;
        }
        if (_state.drachmae < wep.cost) {
            _addLog(_state, "You need " + wep.cost + " dr to outfit " + wep.name + ".", "warn");
            return false;
        }
        _state.drachmae -= wep.cost;
        _state.ship.weapons.push(weaponId);
        _addLog(_state, "Outfitted " + wep.name + " aboard " + _state.ship.name + " (-" + wep.cost + " dr).", "loot");
        _save();
        return true;
    }

    function removeShipWeapon(weaponId) {
        if (!_state || _state.mode !== "port") { return false; }
        var idx = _state.ship.weapons.indexOf(weaponId);
        if (idx < 0) { return false; }
        var wep = WineDarkData.SHIP_WEAPONS[weaponId];
        var refund = Math.floor(wep.cost * 0.5);
        _state.ship.weapons.splice(idx, 1);
        _state.drachmae += refund;
        _addLog(_state, "Unshipped " + wep.name + " for " + refund + " dr salvage.", "info");
        _save();
        return true;
    }

    // ---- Port Actions: Tavern, Temple, Crew, Officers ----

    function restAtTavern() {
        if (!_state || _state.mode !== "port") { return false; }
        var livingNeed = false;
        for (var i = 0; i < _state.party.length; i++) {
            var h = _state.party[i];
            if (h.hp > 0 && (h.hp < h.maxHP || h.mp < h.maxMP)) {
                livingNeed = true;
            }
        }
        var cost = (_state.drachmae >= WineDarkData.INN_COST) ? WineDarkData.INN_COST : 0;
        if (!livingNeed) {
            _addLog(_state, "Your officers are already rested and in full vigor.", "info");
            return false;
        }
        _state.drachmae -= cost;
        for (var j = 0; j < _state.party.length; j++) {
            var hero = _state.party[j];
            if (hero.hp > 0) {
                hero.hp = hero.maxHP;
                hero.mp = hero.maxMP;
            }
        }
        _addLog(_state, "Feasted at the harbor symposium (" + (cost > 0 ? ("-" + cost + " dr") : "guest-right xenia, free") + "). Living officers restored to full HP & Favor.", "heal");
        _save();
        return true;
    }

    function visitTemple() {
        if (!_state || _state.mode !== "port") { return false; }
        var fallen = [];
        for (var i = 0; i < _state.party.length; i++) {
            if (_state.party[i].hp <= 0) {
                fallen.push(_state.party[i]);
            }
        }
        if (fallen.length === 0) {
            _addLog(_state, "None of your officers need the Temple's revival rites.", "info");
            return false;
        }
        var totalCost = fallen.length * WineDarkData.TEMPLE_COST;
        var paid = (_state.drachmae >= totalCost) ? totalCost : 0;
        _state.drachmae -= paid;
        for (var j = 0; j < fallen.length; j++) {
            fallen[j].hp = Math.max(1, Math.floor(fallen[j].maxHP * 0.6));
            fallen[j].mp = Math.floor(fallen[j].maxMP * 0.5);
        }
        _addLog(_state, "Priests of Apollo recalled " + fallen.length + " fallen officer(s) (" + (paid > 0 ? ("-" + paid + " dr") : "sacred mercy, free") + ").", "heal");
        _save();
        return true;
    }

    function hireCrew(count) {
        if (!_state || _state.mode !== "port") { return false; }
        var shipDef = _getShipDef(_state);
        var room = shipDef.maxCrew - _state.ship.crew;
        if (room <= 0) {
            _addLog(_state, "Your rowing benches are already full (" + shipDef.maxCrew + " crew).", "info");
            return false;
        }
        var amount = Math.min(room, WineDarkD20.clampInt(count, 1, 20, 2));
        var cost = amount * WineDarkData.CREW_HIRE_COST;
        if (_state.drachmae < cost) {
            _addLog(_state, "You need " + cost + " dr to hire " + amount + " oarsmen.", "warn");
            return false;
        }
        _state.drachmae -= cost;
        _state.ship.crew += amount;
        _addLog(_state, "Signed on " + amount + " sturdy oarsmen at " + WineDarkData.PORTS[_state.portId].name + " (-" + cost + " dr).", "info");
        _save();
        return true;
    }

    function dismissCrew(count) {
        if (!_state || _state.mode !== "port") { return false; }
        var shipDef = _getShipDef(_state);
        var removable = _state.ship.crew - shipDef.minCrew;
        if (removable <= 0) {
            _addLog(_state, "You need at least " + shipDef.minCrew + " oarsmen to work this hull.", "warn");
            return false;
        }
        var amount = Math.min(removable, WineDarkD20.clampInt(count, 1, 20, 2));
        _state.ship.crew -= amount;
        _addLog(_state, "Paid off " + amount + " oarsmen in harbor.", "info");
        _save();
        return true;
    }

    function addOfficer(spec) {
        if (!_state || _state.mode !== "port") { return false; }
        if (_state.party.length >= WineDarkD20.MAX_PARTY_SIZE) {
            _addLog(_state, "You already command four officers.", "warn");
            return false;
        }
        var hero = WineDarkD20.createHero(spec);
        _state.party.push(hero);
        _addLog(_state, hero.name + " (" + hero.classId + ") swore an oath to sail under your banner.", "event");
        _save();
        return true;
    }

    function removeOfficer(index) {
        if (!_state || _state.mode !== "port") { return false; }
        if (_state.party.length <= WineDarkD20.MIN_PARTY_SIZE) {
            _addLog(_state, "A ship cannot sail without at least one officer.", "warn");
            return false;
        }
        if (index < 0 || index >= _state.party.length) { return false; }
        var removed = _state.party.splice(index, 1)[0];
        _addLog(_state, removed.name + " parted ways at " + WineDarkData.PORTS[_state.portId].name + ".", "info");
        _save();
        return true;
    }

    function swapPartyMembers(idxA, idxB) {
        if (!_state || _state.mode === "title") { return false; }
        if (idxA < 0 || idxB < 0 || idxA >= _state.party.length || idxB >= _state.party.length || idxA === idxB) {
            return false;
        }
        var tmp = _state.party[idxA];
        _state.party[idxA] = _state.party[idxB];
        _state.party[idxB] = tmp;
        _save();
        return true;
    }

    // ---- Palace Contracts ----

    function acceptContract(contractId) {
        if (!_state || _state.mode !== "port") { return false; }
        if (_state.activeContract) {
            _addLog(_state, "Complete or abandon your current contract before accepting another.", "warn");
            return false;
        }
        var list = _state.portContracts[_state.portId] || [];
        var picked = null;
        var pickedIdx = -1;
        for (var i = 0; i < list.length; i++) {
            if (list[i].id === contractId) {
                picked = list[i];
                pickedIdx = i;
                break;
            }
        }
        if (!picked) { return false; }
        _state.activeContract = picked;
        list.splice(pickedIdx, 1);
        _addLog(_state, "Accepted " + picked.label + ": " + picked.desc + " (Reward: " + picked.reward + " dr, " + picked.xp + " XP).", "event");
        _save();
        return true;
    }

    function abandonContract() {
        if (!_state || !_state.activeContract) { return false; }
        var old = _state.activeContract;
        _state.activeContract = null;
        _addLog(_state, "Abandoned contract: " + old.label + ".", "warn");
        _save();
        return true;
    }

    function _awardPartyXP(amount) {
        var living = 0;
        for (var i = 0; i < _state.party.length; i++) {
            if (_state.party[i].hp > 0) { living++; }
        }
        if (living === 0) { return; }
        var share = Math.max(5, Math.round(amount / living));
        for (var j = 0; j < _state.party.length; j++) {
            var h = _state.party[j];
            if (h.hp > 0) {
                var levels = WineDarkD20.grantXP(h, share);
                for (var l = 0; l < levels.length; l++) {
                    _addLog(_state, h.name + " reached Level " + levels[l].level + " (+" + levels[l].hpGain + " HP)!", "event");
                }
            }
        }
    }

    function completeActiveContract() {
        if (!_state || _state.mode !== "port" || !_state.activeContract) { return false; }
        var c = _state.activeContract;
        if (c.toPort !== _state.portId) { return false; }
        if (c.type === "cargo_run" && c.commodity) {
            var held = _state.cargo[c.commodity] || 0;
            if (held < c.qty) {
                _addLog(_state, "Need " + c.qty + " " + WineDarkData.COMMODITIES[c.commodity].name + " in your hold (have " + held + ").", "warn");
                return false;
            }
            _state.cargo[c.commodity] -= c.qty;
            if (_state.cargo[c.commodity] === 0) {
                _state.cargoAvgCost[c.commodity] = 0;
            }
        }
        _state.drachmae += c.reward;
        _state.stats.contractsCompleted++;
        _state.activeContract = null;
        _addLog(_state, "Completed " + c.label + " at " + WineDarkData.PORTS[_state.portId].name + "! Earned " + c.reward + " dr and " + c.xp + " XP.", "loot");
        _awardPartyXP(c.xp);
        _save();
        return true;
    }

    // ---- Sailing & Docking ----

    function setSail() {
        if (!_state || _state.mode !== "port") { return false; }
        var port = WineDarkData.PORTS[_state.portId];
        _state.mode = "sea";
        _state.returnMode = "sea";
        _state.ship.x = port.x;
        _state.ship.y = port.y;
        _state.ship.speed = 0;
        _state.ship.throttle = 0.55;
        _state.ship.waypoint = null;
        var wind = WineDarkData.WINDS[_state.windIndex];
        _addLog(_state, "Cast off from " + port.name + " under " + wind.name + " (" + wind.dir + ").", "info");
        _save();
        return true;
    }

    function dockAtNearestPort() {
        if (!_state || _state.mode !== "sea") { return false; }
        var near = WineDarkData.nearestPort(_state.ship.x, _state.ship.y);
        if (!near.port || near.dist > WineDarkData.PORT_DOCK_RADIUS) {
            _addLog(_state, "Sail closer to a harbor to drop anchor.", "warn");
            return false;
        }
        return _dockAt(near.port.id);
    }

    function _dockAt(portId) {
        var port = WineDarkData.PORTS[portId];
        if (!port) { return false; }
        _state.mode = "port";
        _state.returnMode = "port";
        _state.portId = portId;
        _state.ship.x = port.x;
        _state.ship.y = port.y;
        _state.ship.speed = 0;
        _state.ship.throttle = 0;
        _state.ship.waypoint = null;

        var firstVisit = !_state.visitedPorts[portId];
        _state.visitedPorts[portId] = true;
        if (!_state.portContracts[portId] || _state.portContracts[portId].length < 2) {
            _state.portContracts[portId] = _generatePortContracts(portId, _state.day);
        }
        if (_state.day - _state.lastMarketDay >= 4) {
            _state.markets = _rollMarketPrices();
            _state.lastMarketDay = _state.day;
            _addLog(_state, "Market prices shifted across the Mediterranean ports.", "info");
        }
        _addLog(_state, "Dropped anchor at " + port.name + " (" + port.region + ")." + (firstVisit ? " New harbor charted!" : ""), "event");
        if (firstVisit) {
            _awardPartyXP(25);
        }
        // Auto-complete dispatch/scout contracts upon arrival for smooth flow.
        if (_state.activeContract && _state.activeContract.toPort === portId && _state.activeContract.type !== "cargo_run") {
            completeActiveContract();
        } else {
            _save();
        }
        return true;
    }

    function setWaypoint(x, y) {
        if (!_state || _state.mode !== "sea") { return false; }
        var wx = Math.max(18, Math.min(WineDarkData.WORLD_W - 18, x));
        var wy = Math.max(18, Math.min(WineDarkData.WORLD_H - 18, y));
        var near = WineDarkData.nearestPort(wx, wy);
        if (near.port && near.dist <= 28) {
            _state.ship.waypoint = { x: near.port.x, y: near.port.y, portId: near.port.id };
        } else {
            var safe = WineDarkData.resolveLandCollision(wx, wy, WineDarkData.SHIP_RADIUS + 4);
            _state.ship.waypoint = { x: safe.x, y: safe.y, portId: null };
        }
        if (_state.ship.throttle < 0.6) {
            _state.ship.throttle = 0.85;
        }
        return true;
    }

    function _normalizeAngle(a) {
        while (a > Math.PI) { a -= Math.PI * 2; }
        while (a < -Math.PI) { a += Math.PI * 2; }
        return a;
    }

    function _advanceDay() {
        _state.day++;
        _state.stats.daysSailed++;
        if (_state.provisions > 0) {
            _state.provisions--;
            if (_state.provisions === 4) {
                _addLog(_state, "Provisions are running low (4 days left). Make for port soon.", "warn");
            }
        } else {
            _addLog(_state, "Your water skins are dry! Hunger saps your officers (-1 HP).", "warn");
            for (var i = 0; i < _state.party.length; i++) {
                if (_state.party[i].hp > 1) {
                    _state.party[i].hp--;
                }
            }
        }

        if (_state.day % 3 === 0) {
            var nextWind = Math.floor(Math.random() * WineDarkData.WINDS.length);
            _state.windIndex = nextWind;
            var w = WineDarkData.WINDS[nextWind];
            _addLog(_state, "The wind shifts to " + w.name + " (" + w.dir + ") — " + w.desc, "info");
        }

        // Occasional flavor / omen sea event (Step 2 will expand hostile encounters into naval combat).
        var roll = Math.random();
        if (roll < 0.16) {
            var bonusDr = 8 + WineDarkD20.rollDice(8, 2);
            _state.drachmae += bonusDr;
            _addLog(_state, "Spotted floating amphorae from a wrecked coaster and salvaged " + bonusDr + " dr worth of bronze.", "loot");
            _pushEffect({ kind: "salvage", text: "+" + bonusDr + " dr" });
        } else if (roll < 0.28) {
            for (var j = 0; j < _state.party.length; j++) {
                var h = _state.party[j];
                if (h.hp > 0 && h.mp < h.maxMP) {
                    h.mp = Math.min(h.maxMP, h.mp + 2);
                }
            }
            _addLog(_state, "Dolphins of Apollo leap alongside your prow — auspicious omen (+2 Favor).", "heal");
        }
        _save();
    }

    function _tickAmbientShips(dt) {
        if (!_state.ambientShips) { return; }
        for (var i = 0; i < _state.ambientShips.length; i++) {
            var v = _state.ambientShips[i];
            if (v.hailCooldown > 0) {
                v.hailCooldown = Math.max(0, v.hailCooldown - dt);
            }
            var step = v.speed * dt;
            v.distAlong += v.forward ? step : -step;
            var margin = Math.min(20, v.totalLen * 0.08);
            if (v.distAlong >= v.totalLen - margin) {
                v.distAlong = v.totalLen - margin;
                v.forward = false;
            } else if (v.distAlong <= margin) {
                v.distAlong = margin;
                v.forward = true;
            }
            var sample = _samplePolyline(v.waypoints, v.segLengths, v.distAlong);
            var safe = WineDarkData.resolveLandCollision(sample.x, sample.y, 7);
            v.angle = v.forward ? sample.angle : _normalizeAngle(sample.angle + Math.PI);
            v.x = safe.x;
            v.y = safe.y;
        }
    }

    function hailNearbyShip() {
        if (!_state || _state.mode !== "sea") { return false; }
        var best = null;
        var bestDist = 48;
        for (var i = 0; i < _state.ambientShips.length; i++) {
            var v = _state.ambientShips[i];
            var d = WineDarkData.distance(_state.ship.x, _state.ship.y, v.x, v.y);
            if (d < bestDist) {
                bestDist = d;
                best = v;
            }
        }
        if (!best) { return false; }
        if (best.hailCooldown > 0) { return false; }
        best.hailCooldown = 8;
        if (best.kind === "merchant") {
            // Give a genuine high-profit trade tip from live markets!
            var bestDeal = null;
            for (var c = 0; c < WineDarkData.COMMODITY_ORDER.length; c++) {
                var cid = WineDarkData.COMMODITY_ORDER[c];
                var pFrom = _state.markets[best.from][cid];
                var pTo = _state.markets[best.to][cid];
                var spread = pTo - pFrom;
                if (!bestDeal || spread > bestDeal.spread) {
                    bestDeal = { cid: cid, from: best.from, to: best.to, spread: spread, buy: pFrom, sell: pTo };
                }
            }
            if (bestDeal && bestDeal.spread > 4) {
                _addLog(_state, "Hailed " + best.name + ": \"Carry " + WineDarkData.COMMODITIES[bestDeal.cid].name +
                    " from " + WineDarkData.PORTS[bestDeal.from].name + " (" + bestDeal.buy + " dr) to " +
                    WineDarkData.PORTS[bestDeal.to].name + " (" + bestDeal.sell + " dr)!\"", "event");
            } else {
                _addLog(_state, "Hailed " + best.name + ": \"Fair winds, captain! Beware dark sails south of Crete.\"", "info");
            }
        } else {
            _addLog(_state, "Spotted " + best.name + " cutting across the swell! Their bird-prow turns away for now — naval clashes arrive in Step 2.", "warn");
        }
        return true;
    }

    function tickSea(dt, controls) {
        if (!_state || _state.mode !== "sea") { return false; }
        var stepDt = Math.min(0.1, Math.max(0, dt || 0));
        if (stepDt <= 0) { return false; }
        controls = controls || {};

        var ship = _state.ship;
        var shipDef = _getShipDef(_state);
        var manualInput = Boolean(controls.left || controls.right || controls.forward || controls.back);
        if (manualInput) {
            ship.waypoint = null;
        }

        if (controls.left) {
            ship.angle -= shipDef.turnRate * stepDt;
        }
        if (controls.right) {
            ship.angle += shipDef.turnRate * stepDt;
        }
        if (controls.forward) {
            ship.throttle = Math.min(1, ship.throttle + 1.2 * stepDt);
        } else if (controls.back) {
            ship.throttle = Math.max(0, ship.throttle - 1.5 * stepDt);
        }

        // Waypoint steering
        if (ship.waypoint) {
            var dxW = ship.waypoint.x - ship.x;
            var dyW = ship.waypoint.y - ship.y;
            var distW = Math.sqrt(dxW * dxW + dyW * dyW);
            if (ship.waypoint.portId && distW <= WineDarkData.PORT_DOCK_RADIUS - 4) {
                _dockAt(ship.waypoint.portId);
                return true;
            }
            if (distW < 10) {
                ship.waypoint = null;
                ship.throttle = 0;
            } else {
                var targetAngle = Math.atan2(dyW, dxW);
                var diff = _normalizeAngle(targetAngle - ship.angle);
                var maxTurn = shipDef.turnRate * stepDt;
                if (Math.abs(diff) <= maxTurn) {
                    ship.angle = targetAngle;
                } else {
                    ship.angle += (diff > 0 ? maxTurn : -maxTurn);
                }
                ship.throttle = Math.min(1, Math.max(0.45, distW / 40));
            }
        }

        ship.angle = _normalizeAngle(ship.angle);

        // Compute wind + crew efficiency factor.
        var wind = WineDarkData.WINDS[_state.windIndex];
        var windAlign = Math.cos(ship.angle - wind.angle); // 1 = downwind, -1 = upwind
        var windBonus = 1 + windAlign * 0.28 * wind.strength;
        var crewRatio = Math.min(1.15, 0.75 + (ship.crew / Math.max(1, shipDef.maxCrew)) * 0.35);
        var hungerPenalty = (_state.provisions <= 0) ? 0.65 : 1.0;

        var targetSpeed = shipDef.speed * ship.throttle * windBonus * crewRatio * hungerPenalty;
        ship.speed += (targetSpeed - ship.speed) * Math.min(1, stepDt * 4);

        if (ship.coastHit && ship.coastHit.timer > 0) {
            ship.coastHit.timer = Math.max(0, ship.coastHit.timer - stepDt);
            if (ship.coastHit.timer === 0) {
                ship.coastHit = null;
            }
        }

        // Sub-stepped 2D circle-vs-polygon landmass collision with tangent sliding.
        var totalMove = ship.speed * stepDt;
        var subSteps = Math.max(1, Math.ceil(totalMove / 3.5));
        var subDt = stepDt / subSteps;
        var vx = Math.cos(ship.angle) * ship.speed;
        var vy = Math.sin(ship.angle) * ship.speed;
        var hitThisFrame = false;

        for (var st = 0; st < subSteps; st++) {
            var candX = ship.x + vx * subDt;
            var candY = ship.y + vy * subDt;
            var res = WineDarkData.resolveLandCollision(candX, candY, WineDarkData.SHIP_RADIUS);
            ship.x = res.x;
            ship.y = res.y;

            if (res.collided) {
                hitThisFrame = true;
                // Remove inward velocity component along the polygon normal so ship slides cleanly along coastlines.
                var vn = vx * res.nx + vy * res.ny;
                if (vn < 0) {
                    vx -= vn * res.nx;
                    vy -= vn * res.ny;
                }
                vx *= 0.85;
                vy *= 0.85;
                ship.coastHit = {
                    x: ship.x - res.nx * WineDarkData.SHIP_RADIUS,
                    y: ship.y - res.ny * WineDarkData.SHIP_RADIUS,
                    nx: res.nx,
                    ny: res.ny,
                    timer: 0.35
                };
            }
        }

        if (hitThisFrame) {
            var slidSpeed = Math.sqrt(vx * vx + vy * vy);
            ship.speed = slidSpeed;
            if (slidSpeed > 4) {
                // Gently align heading along the sliding tangent when scraping a shore.
                var slideAngle = Math.atan2(vy, vx);
                ship.angle = _normalizeAngle(ship.angle + _normalizeAngle(slideAngle - ship.angle) * Math.min(1, stepDt * 6));
            } else if (ship.waypoint) {
                // Head-on blockage against a landmass: halt auto-pilot instead of grinding on shore.
                ship.waypoint = null;
                ship.throttle = 0;
            }
        }

        // Advance day counter while moving or at sea.
        var timeScale = (ship.speed > 4) ? 1.0 : 0.25;
        _state.dayProgress += stepDt * timeScale;
        if (_state.dayProgress >= SECONDS_PER_DAY) {
            _state.dayProgress -= SECONDS_PER_DAY;
            _advanceDay();
        }

        _tickAmbientShips(stepDt);
        return true;
    }

    // ---- Camp (Out-of-Combat Rites & Supplies) ----

    function toggleCamp() {
        if (!_state || _state.mode === "title") { return false; }
        if (_state.mode === "camp") {
            _state.mode = _state.returnMode || "sea";
            return true;
        }
        if (_state.mode === "sea" || _state.mode === "port") {
            _state.returnMode = _state.mode;
            _state.mode = "camp";
            return true;
        }
        return false;
    }

    function castOutOfCombatSpell(casterIdx, spellId, targetIdx) {
        if (!_state || _state.mode !== "camp") { return false; }
        var caster = _state.party[casterIdx];
        var spell = WineDarkD20.SPELLS[spellId];
        if (!caster || !spell || !spell.outOfCombat || caster.hp <= 0) { return false; }
        if (caster.level < spell.minLevel || caster.mp < spell.cost) {
            _addLog(_state, caster.name + " lacks the Favor for " + spell.name + ".", "warn");
            return false;
        }
        if (spell.kind === "heal" && spell.target === "ally") {
            var ally = _state.party[targetIdx];
            if (!ally || ally.hp <= 0 || ally.hp >= ally.maxHP) { return false; }
            caster.mp -= spell.cost;
            var amt = Math.max(1, WineDarkD20.rollDice(spell.diceSides, spell.diceCount) +
                (spell.flatBonus || 0) + WineDarkD20.modifier(caster.stats[spell.bonusStat]));
            ally.hp = Math.min(ally.maxHP, ally.hp + amt);
            _addLog(_state, caster.name + " sings " + spell.name + " — " + ally.name + " recovers " + amt + " HP.", "heal");
            _save();
            return true;
        }
        if (spell.kind === "heal" && spell.target === "allAllies") {
            caster.mp -= spell.cost;
            var groupAmt = Math.max(1, WineDarkD20.rollDice(spell.diceSides, spell.diceCount) +
                (spell.flatBonus || 0) + WineDarkD20.modifier(caster.stats[spell.bonusStat]));
            for (var i = 0; i < _state.party.length; i++) {
                var m = _state.party[i];
                if (m.hp > 0) {
                    m.hp = Math.min(m.maxHP, m.hp + groupAmt);
                }
            }
            _addLog(_state, caster.name + " invokes " + spell.name + " — all living officers recover " + groupAmt + " HP.", "heal");
            _save();
            return true;
        }
        if (spell.kind === "revive") {
            var fallen = _state.party[targetIdx];
            if (!fallen || fallen.hp > 0) { return false; }
            caster.mp -= spell.cost;
            fallen.hp = Math.max(1, Math.floor(fallen.maxHP * spell.healRatio));
            _addLog(_state, caster.name + " performs " + spell.name + " — " + fallen.name + " rises with " + fallen.hp + " HP.", "heal");
            _save();
            return true;
        }
        return false;
    }

    function useSupplyItem(itemId, targetIdx) {
        if (!_state || _state.mode !== "camp" || !WineDarkData.hasItem(itemId)) { return false; }
        var item = WineDarkData.ITEMS[itemId];
        if (item.combatOnly || (_state.items[itemId] || 0) <= 0) { return false; }
        var target = _state.party[targetIdx];
        if (!target) { return false; }

        if (item.kind === "heal") {
            if (target.hp <= 0 || target.hp >= target.maxHP) { return false; }
            _state.items[itemId]--;
            var heal = WineDarkD20.rollDice(item.diceSides, item.diceCount) + (item.flatBonus || 0);
            target.hp = Math.min(target.maxHP, target.hp + heal);
            _addLog(_state, target.name + " drinks " + item.name + " (+" + heal + " HP).", "heal");
            _save();
            return true;
        }
        if (item.kind === "mana") {
            if (target.hp <= 0 || target.mp >= target.maxMP) { return false; }
            _state.items[itemId]--;
            target.mp = Math.min(target.maxMP, target.mp + item.flatBonus);
            _addLog(_state, target.name + " sips " + item.name + " (+" + item.flatBonus + " Favor).", "heal");
            _save();
            return true;
        }
        if (item.kind === "revive") {
            if (target.hp > 0) { return false; }
            _state.items[itemId]--;
            target.hp = Math.max(1, Math.floor(target.maxHP * item.healRatio));
            _addLog(_state, item.name + " restores " + target.name + " to life (" + target.hp + " HP).", "heal");
            _save();
            return true;
        }
        return false;
    }

    function consumeEffects() {
        var out = _lastEffects.slice();
        _lastEffects.length = 0;
        return out;
    }

    function getSnapshot() {
        if (!_state) { return null; }
        if (_state.mode === "title") {
            return { mode: "title", hasSave: hasSave() };
        }
        var shipDef = _getShipDef(_state);
        var near = WineDarkData.nearestPort(_state.ship.x, _state.ship.y);
        var nearShip = null;
        if (_state.ambientShips) {
            var bestD = 48;
            for (var s = 0; s < _state.ambientShips.length; s++) {
                var av = _state.ambientShips[s];
                var ad = WineDarkData.distance(_state.ship.x, _state.ship.y, av.x, av.y);
                if (ad < bestD) {
                    bestD = ad;
                    nearShip = { id: av.id, name: av.name, kind: av.kind, dist: Math.round(ad) };
                }
            }
        }
        var partyCopy = [];
        for (var i = 0; i < _state.party.length; i++) {
            partyCopy.push(WineDarkD20.cloneHero(_state.party[i]));
        }
        var cargoCopy = {};
        var avgCopy = {};
        for (var ci = 0; ci < WineDarkData.COMMODITY_ORDER.length; ci++) {
            var cid = WineDarkData.COMMODITY_ORDER[ci];
            cargoCopy[cid] = _state.cargo[cid] || 0;
            avgCopy[cid] = _state.cargoAvgCost[cid] || 0;
        }
        var itemsCopy = {};
        for (var ii = 0; ii < WineDarkData.ITEM_ORDER.length; ii++) {
            var iid = WineDarkData.ITEM_ORDER[ii];
            itemsCopy[iid] = _state.items[iid] || 0;
        }
        var portPrices = {};
        var srcPrices = _state.markets[_state.portId] || {};
        for (var pi = 0; pi < WineDarkData.COMMODITY_ORDER.length; pi++) {
            var k = WineDarkData.COMMODITY_ORDER[pi];
            portPrices[k] = srcPrices[k] || WineDarkData.COMMODITIES[k].basePrice;
        }
        var ambientCopy = [];
        if (_state.ambientShips) {
            for (var ai = 0; ai < _state.ambientShips.length; ai++) {
                var v = _state.ambientShips[ai];
                ambientCopy.push({
                    id: v.id, name: v.name, kind: v.kind,
                    x: v.x, y: v.y, angle: v.angle
                });
            }
        }

        return {
            mode: _state.mode,
            returnMode: _state.returnMode,
            portId: _state.portId,
            port: WineDarkData.PORTS[_state.portId],
            day: _state.day,
            wind: WineDarkData.WINDS[_state.windIndex],
            drachmae: _state.drachmae,
            provisions: _state.provisions,
            party: partyCopy,
            ship: {
                classId: _state.ship.classId,
                def: shipDef,
                name: _state.ship.name,
                hull: _state.ship.hull,
                maxHull: _state.ship.maxHull,
                crew: _state.ship.crew,
                weapons: _state.ship.weapons.slice(),
                x: _state.ship.x,
                y: _state.ship.y,
                angle: _state.ship.angle,
                speed: _state.ship.speed,
                throttle: _state.ship.throttle,
                waypoint: _state.ship.waypoint ? {
                    x: _state.ship.waypoint.x,
                    y: _state.ship.waypoint.y,
                    portId: _state.ship.waypoint.portId
                } : null,
                coastHit: _state.ship.coastHit ? {
                    x: _state.ship.coastHit.x,
                    y: _state.ship.coastHit.y,
                    timer: _state.ship.coastHit.timer
                } : null
            },
            cargo: cargoCopy,
            cargoAvgCost: avgCopy,
            cargoUsed: _getCargoUsed(_state),
            cargoCap: shipDef.cargoCap,
            items: itemsCopy,
            portPrices: portPrices,
            portContracts: (_state.portContracts[_state.portId] || []).slice(),
            activeContract: _state.activeContract ? Object.assign({}, _state.activeContract) : null,
            visitedPorts: Object.assign({}, _state.visitedPorts),
            nearestPort: near.port ? { id: near.port.id, name: near.port.name, dist: Math.round(near.dist), canDock: near.dist <= WineDarkData.PORT_DOCK_RADIUS } : null,
            nearbyShip: nearShip,
            ambientShips: ambientCopy,
            stats: Object.assign({}, _state.stats),
            log: _state.log.slice(0, 24)
        };
    }

    return {
        SAVE_KEY: SAVE_KEY,
        init: init,
        hasSave: hasSave,
        clearSave: clearSave,
        showTitle: showTitle,
        startQuickGame: startQuickGame,
        startCustomGame: startCustomGame,
        loadSavedGame: loadSavedGame,
        buyCommodity: buyCommodity,
        sellCommodity: sellCommodity,
        buyProvisions: buyProvisions,
        buyItem: buyItem,
        repairShip: repairShip,
        buyShip: buyShip,
        buyShipWeapon: buyShipWeapon,
        removeShipWeapon: removeShipWeapon,
        restAtTavern: restAtTavern,
        visitTemple: visitTemple,
        hireCrew: hireCrew,
        dismissCrew: dismissCrew,
        addOfficer: addOfficer,
        removeOfficer: removeOfficer,
        swapPartyMembers: swapPartyMembers,
        acceptContract: acceptContract,
        abandonContract: abandonContract,
        completeActiveContract: completeActiveContract,
        setSail: setSail,
        dockAtNearestPort: dockAtNearestPort,
        setWaypoint: setWaypoint,
        hailNearbyShip: hailNearbyShip,
        tickSea: tickSea,
        toggleCamp: toggleCamp,
        castOutOfCombatSpell: castOutOfCombatSpell,
        useSupplyItem: useSupplyItem,
        consumeEffects: consumeEffects,
        getSnapshot: getSnapshot
    };
})();
