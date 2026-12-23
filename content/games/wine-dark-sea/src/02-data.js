/*
 * The Wine-Dark Sea -- Late Bronze Age Mediterranean world data.
 * Contains the sea chart geography, eight Homeric ports, trade commodities,
 * ship hulls, armaments, officer supplies, winds, and palace contract templates.
 */
var WineDarkData = (function () {
    "use strict";

    var WORLD_W = 800;
    var WORLD_H = 520;
    var PORT_DOCK_RADIUS = 32;
    var SHIP_RADIUS = 12;

    // Landmasses in logical sea-chart coordinates (800 x 520).
    var LANDMASSES = [
        {
            id: "greece",
            label: "Achaea",
            labelPos: { x: 222, y: 158 },
            points: [
                [128, 52], [268, 52], [316, 114], [306, 166],
                [270, 210], [285, 250], [250, 294], [218, 294],
                [206, 254], [186, 210], [160, 170], [128, 128]
            ]
        },
        {
            id: "scheria_isle",
            label: "",
            labelPos: null,
            points: [
                [62, 168], [108, 152], [126, 185], [102, 222], [65, 208]
            ]
        },
        {
            id: "crete",
            label: "Crete",
            labelPos: { x: 336, y: 365 },
            points: [
                [258, 354], [320, 344], [385, 348], [418, 362],
                [380, 382], [295, 380], [252, 370]
            ]
        },
        {
            id: "cyclades",
            label: "",
            labelPos: null,
            points: [
                [330, 232], [346, 226], [352, 240], [336, 246]
            ]
        },
        {
            id: "rhodes",
            label: "",
            labelPos: null,
            points: [
                [455, 282], [474, 274], [480, 292], [462, 300]
            ]
        },
        {
            id: "anatolia",
            label: "Anatolia",
            labelPos: { x: 548, y: 148 },
            points: [
                [392, 52], [748, 52], [748, 235], [685, 232],
                [620, 242], [530, 252], [440, 238], [405, 195], [388, 145]
            ]
        },
        {
            id: "cyprus",
            label: "Cyprus",
            labelPos: { x: 584, y: 312 },
            points: [
                [548, 304], [596, 296], [625, 308], [608, 326],
                [562, 328], [540, 318]
            ]
        },
        {
            id: "levant",
            label: "Levant",
            labelPos: { x: 742, y: 355 },
            points: [
                [705, 230], [798, 230], [798, 518], [670, 518],
                [662, 445], [682, 365], [688, 290]
            ]
        },
        {
            id: "egypt",
            label: "Egypt",
            labelPos: { x: 515, y: 496 },
            points: [
                [20, 482], [240, 468], [430, 472], [520, 462],
                [605, 474], [675, 488], [675, 518], [20, 518]
            ]
        }
    ];

    // Four Homeric winds (dx, dy normalized vector).
    var WINDS = [
        { id: "boreas", name: "Boreas", dir: "N", angle: Math.PI / 2, strength: 1.0, desc: "Crisp North Wind pushing south across the Aegean." },
        { id: "euros", name: "Euros", dir: "E", angle: Math.PI, strength: 0.9, desc: "Dry East Wind blowing from the Levant toward Greece." },
        { id: "notos", name: "Notos", dir: "S", angle: -Math.PI / 2, strength: 0.95, desc: "Warm South Wind sweeping up from Egypt and Crete." },
        { id: "zephyros", name: "Zephyros", dir: "W", angle: 0, strength: 1.05, desc: "Favorable West Wind filling sails bound for Cyprus and Syria." },
        { id: "etesian", name: "Etesian Breeze", dir: "NW", angle: Math.PI / 4, strength: 1.1, desc: "Steady summer northwest wind beloved of Bronze Age captains." },
        { id: "calm", name: "Halcyon Calm", dir: "Calm", angle: 0, strength: 0.25, desc: "Glassy wine-dark water; your oarsmen carry the ship." }
    ];

    // Six Late Bronze Age trade commodities.
    var COMMODITIES = {
        oil: {
            id: "oil",
            name: "Olive Oil",
            unit: "amphorae",
            basePrice: 18,
            color: "#98a846",
            desc: "Pressed Minoan and Peloponnesian oil sealed in stirrup jars."
        },
        wine: {
            id: "wine",
            name: "Pramnian Wine",
            unit: "amphorae",
            basePrice: 22,
            color: "#9e3b4c",
            desc: "Dark, honey-spiced vintage prized in every wanax's megaron."
        },
        cedar: {
            id: "cedar",
            name: "Lebanese Cedar",
            unit: "timbers",
            basePrice: 32,
            color: "#a86b3e",
            desc: "Fragrant mast-timbers and hull planks from the Levantine slopes."
        },
        copper: {
            id: "copper",
            name: "Copper Oxhide",
            unit: "ingots",
            basePrice: 40,
            color: "#c87137",
            desc: "Hide-shaped ingots smelted in Alashiya's furnaces for bronze."
        },
        tin: {
            id: "tin",
            name: "Anatolian Tin",
            unit: "ingots",
            basePrice: 58,
            color: "#8b98a6",
            desc: "Scarce eastern tin carried down the Hellespont to forge bronze."
        },
        purple: {
            id: "purple",
            name: "Tyrian Purple",
            unit: "bolts",
            basePrice: 74,
            color: "#7c4789",
            desc: "Murex-dyed royal wool sought by palaces from Mycenae to Pharos."
        }
    };

    var COMMODITY_ORDER = ["oil", "wine", "cedar", "copper", "tin", "purple"];

    // Officer consumables (Homeric OGL analogs to Modulus's 4 items).
    var ITEMS = {
        wine_flask: {
            id: "wine_flask",
            name: "Pramnian Flask",
            cost: 20,
            target: "ally",
            kind: "heal",
            diceCount: 2,
            diceSides: 4,
            flatBonus: 5,
            desc: "Restores 2d4 + 5 HP to one living officer."
        },
        nectar: {
            id: "nectar",
            name: "Ambrosial Nectar",
            cost: 25,
            target: "ally",
            kind: "mana",
            flatBonus: 6,
            desc: "Restores 6 Favor/MP to one living officer."
        },
        moly: {
            id: "moly",
            name: "Moly Herb",
            cost: 40,
            target: "fallen",
            kind: "revive",
            healRatio: 0.35,
            desc: "Hermes's sacred root; revives a fallen officer with 35% HP."
        },
        mist: {
            id: "mist",
            name: "Poseidon's Mist",
            cost: 15,
            target: "none",
            kind: "flee",
            combatOnly: true,
            desc: "Shrouds your hull in sea-fog to escape a non-boss clash."
        }
    };

    var ITEM_ORDER = ["wine_flask", "nectar", "moly", "mist"];

    // Ship hulls (Pirates of Realmspace progression adapted to Homeric Mediterranean).
    var SHIPS = {
        triakonter: {
            id: "triakonter",
            name: "Triakonter",
            epithet: "30-Oared Achaean Scout",
            cost: 240,
            maxHull: 60,
            cargoCap: 16,
            minCrew: 8,
            maxCrew: 20,
            speed: 74,
            turnRate: 2.3,
            weaponSlots: 1,
            desc: "Lean thirty-oared black ship. Nimble in coastal straits, modest hold."
        },
        uluburun: {
            id: "uluburun",
            name: "Uluburun Freighter",
            epithet: "Canaanite Round Merchantman",
            cost: 420,
            maxHull: 85,
            cargoCap: 40,
            minCrew: 6,
            maxCrew: 18,
            speed: 58,
            turnRate: 1.75,
            weaponSlots: 1,
            desc: "Broad-beamed bronze-trade hauler built to carry heavy oxhide ingots and amphorae."
        },
        pentekonter: {
            id: "pentekonter",
            name: "Pentekonter",
            epithet: "50-Oared Black War-Galley",
            cost: 680,
            maxHull: 115,
            cargoCap: 24,
            minCrew: 14,
            maxCrew: 34,
            speed: 88,
            turnRate: 2.15,
            weaponSlots: 2,
            desc: "Swift Homeric warship favored by Mycenaean princes for raids and escorts."
        },
        byblos: {
            id: "byblos",
            name: "Byblos Cedar Galley",
            epithet: "Sea-Going Kbnt Ship",
            cost: 1050,
            maxHull: 155,
            cargoCap: 36,
            minCrew: 18,
            maxCrew: 42,
            speed: 78,
            turnRate: 1.85,
            weaponSlots: 2,
            desc: "Stout cedar-ribbed ocean galley combining deep cargo holds with high fighting decks."
        },
        phaeacian: {
            id: "phaeacian",
            name: "Phaeacian Swift-Ship",
            epithet: "Masterwork of Scheria",
            cost: 1600,
            maxHull: 195,
            cargoCap: 32,
            minCrew: 20,
            maxCrew: 50,
            speed: 104,
            turnRate: 2.45,
            weaponSlots: 3,
            desc: "Legend says the shipwrights of Scheria shape hulls swift as a falcon's wing."
        }
    };

    var SHIP_ORDER = ["triakonter", "uluburun", "pentekonter", "byblos", "phaeacian"];

    // Ship armaments / fittings (equippable in Shipyard, active in Step 2 Naval Combat).
    var SHIP_WEAPONS = {
        archers: {
            id: "archers",
            name: "Cretan Bowmen",
            cost: 90,
            damage: "1d8",
            range: 170,
            reload: 2.0,
            desc: "Disciplined archers loosing bronze-tipped volleys across the waves."
        },
        slingers: {
            id: "slingers",
            name: "Rhodian Slingers",
            cost: 120,
            damage: "1d6 + crew",
            range: 190,
            reload: 1.8,
            desc: "Long-range lead shot that rattles enemy helmsmen and oarsmen."
        },
        firepots: {
            id: "firepots",
            name: "Pitch Fire-Pots",
            cost: 180,
            damage: "2d6 hull",
            range: 135,
            reload: 3.2,
            desc: "Blazing pine-resin amphorae hurled into enemy sails and timbers."
        },
        ram: {
            id: "ram",
            name: "Bronze Beak Ram",
            cost: 210,
            damage: "2d8 ram",
            range: 28,
            reload: 3.5,
            desc: "Cast-bronze prow sheath for smashing hulls and shearing oar-banks."
        },
        grapples: {
            id: "grapples",
            name: "Iron-Hooked Grapples",
            cost: 140,
            damage: "Board +3",
            range: 52,
            reload: 2.5,
            desc: "Weighted bronze-and-iron hooks that lock enemy hulls for boarding."
        }
    };

    var SHIP_WEAPON_ORDER = ["archers", "slingers", "firepots", "ram", "grapples"];

    // Eight Late Bronze Age Homeric ports with regional price multipliers.
    var PORTS = {
        pylos: {
            id: "pylos",
            name: "Pylos",
            region: "Sandy Pylos · Achaea",
            ruler: "Wanax Nestor",
            x: 192,
            y: 266,
            color: "#d99b26",
            blurb: "Nestor's sun-baked western harbor, rich in olive groves and swift black ships.",
            shipsForSale: ["triakonter", "uluburun", "pentekonter"],
            priceMod: { oil: 0.72, wine: 0.82, cedar: 1.18, copper: 1.22, tin: 1.15, purple: 1.25 }
        },
        mycenae: {
            id: "mycenae",
            name: "Mycenae",
            region: "Harbor of Nauplia · Argolid",
            ruler: "High King's Steward",
            x: 300,
            y: 242,
            color: "#e05252",
            blurb: "Fortress-port of the Lion Gate, hungry for tin and Tyrian dyes to outfit its lords.",
            shipsForSale: ["triakonter", "pentekonter", "byblos"],
            priceMod: { oil: 0.90, wine: 0.78, cedar: 1.15, copper: 1.18, tin: 1.38, purple: 1.32 }
        },
        knossos: {
            id: "knossos",
            name: "Knossos",
            region: "Minos's Isle · Crete",
            ruler: "Lord Idomeneus",
            x: 336,
            y: 327,
            color: "#3fa36d",
            blurb: "Crossroads of the Wine-Dark Sea, famed for labyrinthine storehouses and olive oil.",
            shipsForSale: ["triakonter", "uluburun", "pentekonter"],
            priceMod: { oil: 0.68, wine: 0.88, cedar: 1.22, copper: 1.05, tin: 1.28, purple: 1.12 }
        },
        ilion: {
            id: "ilion",
            name: "Ilion",
            region: "Citadel of Troy · Hellespont",
            ruler: "House of Priam",
            x: 372,
            y: 134,
            color: "#c97a40",
            blurb: "Windy Ilion guards the northern narrows where overland caravans bring Anatolian tin.",
            shipsForSale: ["triakonter", "uluburun", "pentekonter"],
            priceMod: { oil: 1.24, wine: 1.18, cedar: 1.05, copper: 1.12, tin: 0.65, purple: 1.22 }
        },
        scheria: {
            id: "scheria",
            name: "Scheria",
            region: "Isle of the Phaeacians",
            ruler: "King Alcinous",
            x: 138,
            y: 195,
            color: "#5aa2d8",
            blurb: "Haven of master shipwrights and fearless mariners on the western rim of the known sea.",
            shipsForSale: ["triakonter", "uluburun", "pentekonter", "byblos", "phaeacian"],
            priceMod: { oil: 1.05, wine: 0.75, cedar: 0.92, copper: 1.32, tin: 1.26, purple: 1.30 }
        },
        alashiya: {
            id: "alashiya",
            name: "Alashiya",
            region: "Enkomi · Copper Isle of Cyprus",
            ruler: "Governor of Alashiya",
            x: 578,
            y: 344,
            color: "#d97736",
            blurb: "Smoke rises from copper smelters day and night; oxhide ingots line the quays.",
            shipsForSale: ["uluburun", "pentekonter", "byblos"],
            priceMod: { oil: 1.20, wine: 1.16, cedar: 0.96, copper: 0.62, tin: 1.34, purple: 1.02 }
        },
        ugarit: {
            id: "ugarit",
            name: "Ugarit",
            region: "Minet el-Beida · Levant",
            ruler: "King Ammurapi",
            x: 672,
            y: 286,
            color: "#a563b8",
            blurb: "Cosmopolitan Levantine emporium of cedar ships, clay tablets, and Tyrian purple dye.",
            shipsForSale: ["uluburun", "byblos"],
            priceMod: { oil: 1.28, wine: 1.14, cedar: 0.66, copper: 1.16, tin: 1.08, purple: 0.64 }
        },
        pharos: {
            id: "pharos",
            name: "Pharos",
            region: "Nile Delta · Egypt",
            ruler: "Pharaoh's Harbor Master",
            x: 520,
            y: 446,
            color: "#e6b84c",
            blurb: "Golden harbor beside the mouths of the Nile; Egypt pays richly for cedar and copper.",
            shipsForSale: ["uluburun", "byblos"],
            priceMod: { oil: 1.26, wine: 1.24, cedar: 1.42, copper: 1.28, tin: 1.18, purple: 0.92 }
        }
    };

    var PORT_ORDER = ["pylos", "mycenae", "knossos", "ilion", "scheria", "alashiya", "ugarit", "pharos"];

    // Ambient sea-lane ships with open-water waypoints clear of all landmasses.
    var AMBIENT_ROUTES = [
        {
            id: "v_aegean_trader",
            name: "Cretan Oil-Barque",
            kind: "merchant",
            from: "knossos",
            to: "mycenae",
            speed: 22,
            waypoints: [[336, 327], [312, 286], [300, 242]]
        },
        {
            id: "v_copper_hauler",
            name: "Alashiyan Oxhide Ship",
            kind: "merchant",
            from: "alashiya",
            to: "pharos",
            speed: 20,
            waypoints: [[578, 344], [550, 398], [520, 446]]
        },
        {
            id: "v_hellespont",
            name: "Trojan Tin-Galley",
            kind: "merchant",
            from: "ilion",
            to: "ugarit",
            speed: 22,
            waypoints: [[372, 134], [362, 210], [412, 282], [496, 336], [568, 362], [642, 344], [672, 286]]
        },
        {
            id: "v_lukka_raider",
            name: "Lukka Bird-Prow Raider",
            kind: "raider",
            from: "knossos",
            to: "alashiya",
            speed: 26,
            waypoints: [[336, 327], [434, 336], [516, 348], [578, 344]]
        },
        {
            id: "v_sherden_raider",
            name: "Sherden Sea-Reaver",
            kind: "raider",
            from: "pylos",
            to: "pharos",
            speed: 25,
            waypoints: [[192, 266], [208, 364], [268, 412], [408, 420], [520, 446]]
        }
    ];

    // Palace contract templates generated dynamically per port.
    var CONTRACT_TYPES = [
        {
            id: "dispatch",
            label: "Palace Dispatch",
            descTemplate: "Carry sealed Linear B clay tablets from {from} to {to}.",
            rewardBase: 65,
            xpBase: 45
        },
        {
            id: "cargo_run",
            label: "Urgent Tribute",
            descTemplate: "Deliver {qty} {commodity} to the harbor steward at {to}.",
            rewardBase: 90,
            xpBase: 60
        },
        {
            id: "scout",
            label: "Sea-Lane Omen",
            descTemplate: "Report Sea Peoples sightings along the {from}-{to} route to {to}.",
            rewardBase: 80,
            xpBase: 55
        }
    ];

    function hasPort(id) {
        return typeof id === "string" && Object.prototype.hasOwnProperty.call(PORTS, id);
    }

    function hasCommodity(id) {
        return typeof id === "string" && Object.prototype.hasOwnProperty.call(COMMODITIES, id);
    }

    function hasItem(id) {
        return typeof id === "string" && Object.prototype.hasOwnProperty.call(ITEMS, id);
    }

    function hasShip(id) {
        return typeof id === "string" && Object.prototype.hasOwnProperty.call(SHIPS, id);
    }

    function hasShipWeapon(id) {
        return typeof id === "string" && Object.prototype.hasOwnProperty.call(SHIP_WEAPONS, id);
    }

    // Ray-casting point-in-polygon check for landmass collision.
    function pointInPolygon(px, py, pts) {
        var inside = false;
        for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            var xi = pts[i][0];
            var yi = pts[i][1];
            var xj = pts[j][0];
            var yj = pts[j][1];
            var intersect = ((yi > py) !== (yj > py)) &&
                (px < (xj - xi) * (py - yi) / ((yj - yi) || 0.00001) + xi);
            if (intersect) {
                inside = !inside;
            }
        }
        return inside;
    }

    function closestPointOnSegment(px, py, x1, y1, x2, y2) {
        var dx = x2 - x1;
        var dy = y2 - y1;
        var lenSq = dx * dx + dy * dy;
        var t = 0;
        if (lenSq > 0) {
            t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
            if (t < 0) { t = 0; }
            if (t > 1) { t = 1; }
        }
        var cx = x1 + t * dx;
        var cy = y1 + t * dy;
        var ox = px - cx;
        var oy = py - cy;
        return { x: cx, y: cy, distSq: ox * ox + oy * oy };
    }

    function distToSegmentSq(px, py, x1, y1, x2, y2) {
        return closestPointOnSegment(px, py, x1, y1, x2, y2).distSq;
    }

    function isLandAt(x, y, margin) {
        var pad = margin || 0;
        var padSq = pad * pad;
        for (var i = 0; i < LANDMASSES.length; i++) {
            var pts = LANDMASSES[i].points;
            if (pointInPolygon(x, y, pts)) {
                return true;
            }
            if (pad > 0) {
                for (var j = 0, k = pts.length - 1; j < pts.length; k = j++) {
                    if (distToSegmentSq(x, y, pts[k][0], pts[k][1], pts[j][0], pts[j][1]) < padSq) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    // Exact 2D circle-vs-polygon collision solver across all landmass polygons.
    // Pushes (x, y) strictly outside every polygon + radius along the outward normal.
    function resolveLandCollision(x, y, radius) {
        var r = (radius === undefined) ? SHIP_RADIUS : radius;
        var rx = x;
        var ry = y;
        var collided = false;
        var lastNx = 0;
        var lastNy = 0;
        var hitLandId = null;
        var minEdgePad = 0.2;

        for (var iter = 0; iter < 4; iter++) {
            var movedThisIter = false;
            for (var i = 0; i < LANDMASSES.length; i++) {
                var land = LANDMASSES[i];
                var pts = land.points;
                var inside = pointInPolygon(rx, ry, pts);
                var best = null;
                var bestSegA = null;
                var bestSegB = null;
                for (var j = 0, k = pts.length - 1; j < pts.length; k = j++) {
                    var cp = closestPointOnSegment(rx, ry, pts[k][0], pts[k][1], pts[j][0], pts[j][1]);
                    if (!best || cp.distSq < best.distSq) {
                        best = cp;
                        bestSegA = pts[k];
                        bestSegB = pts[j];
                    }
                }
                if (!best) { continue; }
                var dist = Math.sqrt(best.distSq);
                if (inside || dist < r) {
                    var nx = 0;
                    var ny = 0;
                    if (dist > 0.0001) {
                        nx = (rx - best.x) / dist;
                        ny = (ry - best.y) / dist;
                        if (inside) {
                            nx = -nx;
                            ny = -ny;
                        }
                    } else {
                        // Point lies directly on the polygon edge; compute perpendicular normal.
                        var ex = bestSegB[0] - bestSegA[0];
                        var ey = bestSegB[1] - bestSegA[1];
                        var elen = Math.sqrt(ex * ex + ey * ey) || 1;
                        nx = ey / elen;
                        ny = -ex / elen;
                        if (pointInPolygon(best.x + nx * 0.5, best.y + ny * 0.5, pts)) {
                            nx = -nx;
                            ny = -ny;
                        }
                    }
                    var pushDist = inside ? (dist + r + minEdgePad) : (r - dist + minEdgePad);
                    rx += nx * pushDist;
                    ry += ny * pushDist;
                    collided = true;
                    movedThisIter = true;
                    lastNx = nx;
                    lastNy = ny;
                    hitLandId = land.id;
                }
            }
            if (!movedThisIter) {
                break;
            }
        }

        rx = Math.max(r + 2, Math.min(WORLD_W - r - 2, rx));
        ry = Math.max(r + 2, Math.min(WORLD_H - r - 2, ry));

        return {
            x: rx,
            y: ry,
            collided: collided,
            nx: lastNx,
            ny: lastNy,
            landId: hitLandId
        };
    }

    function distance(ax, ay, bx, by) {
        var dx = bx - ax;
        var dy = by - ay;
        return Math.sqrt(dx * dx + dy * dy);
    }

    function nearestPort(x, y) {
        var best = null;
        var bestDist = Infinity;
        for (var i = 0; i < PORT_ORDER.length; i++) {
            var p = PORTS[PORT_ORDER[i]];
            var d = distance(x, y, p.x, p.y);
            if (d < bestDist) {
                bestDist = d;
                best = p;
            }
        }
        return { port: best, dist: bestDist };
    }

    return {
        WORLD_W: WORLD_W,
        WORLD_H: WORLD_H,
        PORT_DOCK_RADIUS: PORT_DOCK_RADIUS,
        SHIP_RADIUS: SHIP_RADIUS,
        LANDMASSES: LANDMASSES,
        WINDS: WINDS,
        COMMODITIES: COMMODITIES,
        COMMODITY_ORDER: COMMODITY_ORDER.slice(),
        ITEMS: ITEMS,
        ITEM_ORDER: ITEM_ORDER.slice(),
        SHIPS: SHIPS,
        SHIP_ORDER: SHIP_ORDER.slice(),
        SHIP_WEAPONS: SHIP_WEAPONS,
        SHIP_WEAPON_ORDER: SHIP_WEAPON_ORDER.slice(),
        PORTS: PORTS,
        PORT_ORDER: PORT_ORDER.slice(),
        AMBIENT_ROUTES: AMBIENT_ROUTES,
        CONTRACT_TYPES: CONTRACT_TYPES,
        INN_COST: 10,
        TEMPLE_COST: 25,
        PROVISION_COST: 6,
        CREW_HIRE_COST: 12,
        REPAIR_COST_PER_HP: 2,
        hasPort: hasPort,
        hasCommodity: hasCommodity,
        hasItem: hasItem,
        hasShip: hasShip,
        hasShipWeapon: hasShipWeapon,
        isLandAt: isLandAt,
        resolveLandCollision: resolveLandCollision,
        distance: distance,
        nearestPort: nearestPort
    };
})();
