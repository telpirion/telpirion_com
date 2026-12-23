/*
 * The Wine-Dark Sea -- DOM UI controller.
 * Manages Title/Officer Builder, tabbed Port Hub (Market, Shipyard, Tavern & Crew,
 * Palace Contracts), Sea Helm bar, Camp Rites, Ship/Officer side cards, and Voyage Log.
 */
var WineDarkUI = (function () {
    "use strict";

    var _els = {};
    var _handlers = {};
    var _builderDraft = {
        classId: "Myrmidon",
        stats: null,
        roster: []
    };
    var _recruitDraft = {
        classId: "Myrmidon",
        stats: null
    };
    var _confirmCallback = null;

    function _el(id) {
        return document.getElementById(id);
    }

    function _node(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) { n.className = cls; }
        if (text !== undefined && text !== null) { n.textContent = String(text); }
        return n;
    }

    function _clear(node) {
        while (node && node.firstChild) {
            node.removeChild(node.firstChild);
        }
    }

    function _bindClick(el, fn) {
        if (el) {
            el.addEventListener("click", fn);
        }
    }

    function showConfirm(message, onConfirm) {
        _confirmCallback = onConfirm;
        _els.confirmText.textContent = message;
        _els.confirmBar.hidden = false;
    }

    function hideConfirm() {
        _confirmCallback = null;
        if (_els.confirmBar) {
            _els.confirmBar.hidden = true;
        }
    }

    function _resetBuilderRoll() {
        _builderDraft.stats = WineDarkD20.rollStats(_builderDraft.classId);
    }

    function _resetRecruitRoll() {
        _recruitDraft.stats = WineDarkD20.rollStats(_recruitDraft.classId);
    }

    function _renderBuilder() {
        if (!_builderDraft.stats) { _resetBuilderRoll(); }
        var cls = WineDarkD20.CLASSES[_builderDraft.classId];

        // Class buttons
        _clear(_els.builderClasses);
        for (var i = 0; i < WineDarkD20.CLASS_ORDER.length; i++) {
            (function (cid) {
                var c = WineDarkD20.CLASSES[cid];
                var b = _node("button", "class-chip" + (cid === _builderDraft.classId ? " active" : ""), c.name + " (" + c.short + ")");
                b.type = "button";
                b.addEventListener("click", function () {
                    _builderDraft.classId = cid;
                    _resetBuilderRoll();
                    _renderBuilder();
                });
                _els.builderClasses.appendChild(b);
            })(WineDarkD20.CLASS_ORDER[i]);
        }

        _els.builderBlurb.textContent = cls.blurb + " (OGL analog: " + cls.oglAnalog + ".)";

        // Stats grid
        _clear(_els.builderStats);
        for (var s = 0; s < WineDarkD20.STAT_KEYS.length; s++) {
            var k = WineDarkD20.STAT_KEYS[s];
            var val = _builderDraft.stats[k];
            var mod = WineDarkD20.formatMod(WineDarkD20.modifier(val));
            var cell = _node("div", "stat-cell" + (k === cls.primaryStat ? " stat-primary" : ""));
            cell.appendChild(_node("span", "stat-key", k.toUpperCase()));
            cell.appendChild(_node("span", "stat-val", val + " (" + mod + ")"));
            _els.builderStats.appendChild(cell);
        }

        var previewHero = WineDarkD20.createHero({
            name: _els.builderName.value || cls.name,
            classId: _builderDraft.classId,
            stats: _builderDraft.stats
        });
        _els.builderPreview.textContent = "Lv 1 · HP " + previewHero.maxHP + " · Favor " + previewHero.maxMP +
            " · AC " + WineDarkD20.getAC(previewHero) + " · Atk " + WineDarkD20.formatMod(WineDarkD20.getAttackBonus(previewHero));

        // Roster list
        _els.builderCount.textContent = "Officers (" + _builderDraft.roster.length + " / 4)";
        _clear(_els.builderRosterList);
        if (_builderDraft.roster.length === 0) {
            _els.builderRosterList.appendChild(_node("p", "muted-note", "Roll and add 1 to 4 officers to command your ship."));
        } else {
            for (var r = 0; r < _builderDraft.roster.length; r++) {
                (function (idx) {
                    var item = _builderDraft.roster[idx];
                    var row = _node("div", "roster-row");
                    var info = _node("div", "roster-info");
                    info.appendChild(_node("strong", "", item.name));
                    info.appendChild(_node("span", "roster-meta", " " + WineDarkD20.CLASSES[item.classId].short +
                        " · STR " + item.stats.str + " DEX " + item.stats.dex + " WIS " + item.stats.wis + " INT " + item.stats.int));
                    var rem = _node("button", "btn btn-secondary btn-tiny", "×");
                    rem.type = "button";
                    rem.addEventListener("click", function () {
                        _builderDraft.roster.splice(idx, 1);
                        _renderBuilder();
                    });
                    row.appendChild(info);
                    row.appendChild(rem);
                    _els.builderRosterList.appendChild(row);
                })(r);
            }
        }
        _els.builderAdd.disabled = _builderDraft.roster.length >= WineDarkD20.MAX_PARTY_SIZE;
        _els.builderStart.disabled = _builderDraft.roster.length < WineDarkD20.MIN_PARTY_SIZE;
    }

    function _renderShipCard(snap) {
        var ship = snap.ship;
        var def = ship.def;
        _els.shipName.textContent = ship.name;
        _els.shipClass.textContent = def.name;
        var hullPct = Math.round((ship.hull / Math.max(1, ship.maxHull)) * 100);
        _els.shipHullText.textContent = ship.hull + " / " + ship.maxHull;
        _els.shipHullBar.style.width = hullPct + "%";
        _els.shipHullBar.className = "bar-fill " + (hullPct > 60 ? "bar-high" : (hullPct > 30 ? "bar-mid" : "bar-low"));

        _els.shipCrewText.textContent = ship.crew + " / " + def.maxCrew;
        _els.shipCargoText.textContent = snap.cargoUsed + " / " + snap.cargoCap;
        _els.shipProvText.textContent = snap.provisions + " days";
        _els.shipProvText.className = "ship-stat-val" + (snap.provisions <= 4 ? " text-warn" : "");

        _clear(_els.shipWeaponsPills);
        if (ship.weapons.length === 0) {
            _els.shipWeaponsPills.appendChild(_node("span", "pill-muted", "No armaments fitted"));
        } else {
            for (var i = 0; i < ship.weapons.length; i++) {
                var w = WineDarkData.SHIP_WEAPONS[ship.weapons[i]];
                if (w) {
                    _els.shipWeaponsPills.appendChild(_node("span", "weapon-pill", w.name));
                }
            }
        }
    }

    function _renderParty(snap) {
        _clear(_els.partyList);
        for (var i = 0; i < snap.party.length; i++) {
            (function (idx, hero) {
                var cls = WineDarkD20.CLASSES[hero.classId];
                var card = _node("div", "hero-card" + (hero.hp <= 0 ? " hero-fallen" : ""));

                var top = _node("div", "hero-top");
                var nameWrap = _node("div", "hero-name-wrap");
                nameWrap.appendChild(_node("span", "hero-tag", cls.short));
                nameWrap.appendChild(_node("strong", "hero-name", hero.name));
                nameWrap.appendChild(_node("span", "hero-lvl", "Lv " + hero.level + " · AC " + WineDarkD20.getAC(hero)));
                top.appendChild(nameWrap);

                var btns = _node("div", "hero-order");
                if (idx > 0) {
                    var up = _node("button", "tiny-icon-btn", "↑");
                    up.type = "button";
                    up.title = "Move up (front row)";
                    up.addEventListener("click", function () { _handlers.onSwapParty(idx, idx - 1); });
                    btns.appendChild(up);
                }
                if (idx < snap.party.length - 1) {
                    var dn = _node("button", "tiny-icon-btn", "↓");
                    dn.type = "button";
                    dn.title = "Move down (back row)";
                    dn.addEventListener("click", function () { _handlers.onSwapParty(idx, idx + 1); });
                    btns.appendChild(dn);
                }
                if (snap.mode === "port" && snap.party.length > WineDarkD20.MIN_PARTY_SIZE) {
                    var rm = _node("button", "tiny-icon-btn", "×");
                    rm.type = "button";
                    rm.title = "Dismiss officer";
                    rm.addEventListener("click", function () { _handlers.onRemoveOfficer(idx); });
                    btns.appendChild(rm);
                }
                top.appendChild(btns);
                card.appendChild(top);

                // HP + Favor bars
                var bars = _node("div", "hero-bars");
                var hpPct = Math.round((hero.hp / Math.max(1, hero.maxHP)) * 100);
                var mpPct = Math.round((hero.mp / Math.max(1, hero.maxMP)) * 100);

                var hpRow = _node("div", "mini-bar-row");
                hpRow.appendChild(_node("span", "mini-label", "HP " + hero.hp + "/" + hero.maxHP));
                var hpTrack = _node("div", "bar-track");
                var hpFill = _node("div", "bar-fill " + (hpPct > 60 ? "bar-high" : (hpPct > 30 ? "bar-mid" : "bar-low")));
                hpFill.style.width = hpPct + "%";
                hpTrack.appendChild(hpFill);
                hpRow.appendChild(hpTrack);
                bars.appendChild(hpRow);

                var mpRow = _node("div", "mini-bar-row");
                mpRow.appendChild(_node("span", "mini-label", "FV " + hero.mp + "/" + hero.maxMP));
                var mpTrack = _node("div", "bar-track");
                var mpFill = _node("div", "bar-fill bar-mp");
                mpFill.style.width = mpPct + "%";
                mpTrack.appendChild(mpFill);
                mpRow.appendChild(mpTrack);
                bars.appendChild(mpRow);

                card.appendChild(bars);
                _els.partyList.appendChild(card);
            })(i, snap.party[i]);
        }
    }

    function _renderContractAndHold(snap) {
        _clear(_els.contractBox);
        if (snap.activeContract) {
            var c = snap.activeContract;
            var dest = WineDarkData.PORTS[c.toPort];
            var box = _node("div", "active-contract");
            box.appendChild(_node("strong", "", c.label + " → " + dest.name));
            box.appendChild(_node("p", "contract-desc", c.desc));
            var foot = _node("div", "contract-foot");
            foot.appendChild(_node("span", "gold-tag", c.reward + " dr · " + c.xp + " XP"));
            if (snap.mode === "port" && snap.portId === c.toPort && c.type === "cargo_run") {
                var held = snap.cargo[c.commodity] || 0;
                var delBtn = _node("button", "btn btn-primary btn-tiny", "Deliver (" + held + "/" + c.qty + ")");
                delBtn.type = "button";
                delBtn.disabled = held < c.qty;
                delBtn.addEventListener("click", function () { _handlers.onCompleteContract(); });
                foot.appendChild(delBtn);
            } else {
                var abBtn = _node("button", "btn btn-secondary btn-tiny", "Abandon");
                abBtn.type = "button";
                abBtn.addEventListener("click", function () { _handlers.onAbandonContract(); });
                foot.appendChild(abBtn);
            }
            box.appendChild(foot);
            _els.contractBox.appendChild(box);
        } else {
            _els.contractBox.appendChild(_node("p", "muted-note", "No active contract. Visit a port's Palace Contracts tab."));
        }

        // Cargo & Supplies pills
        _clear(_els.holdPills);
        var hasCargo = false;
        for (var i = 0; i < WineDarkData.COMMODITY_ORDER.length; i++) {
            var cid = WineDarkData.COMMODITY_ORDER[i];
            var qty = snap.cargo[cid] || 0;
            if (qty > 0) {
                hasCargo = true;
                var com = WineDarkData.COMMODITIES[cid];
                _els.holdPills.appendChild(_node("span", "hold-pill", com.name + " ×" + qty));
            }
        }
        if (!hasCargo) {
            _els.holdPills.appendChild(_node("span", "pill-muted", "Hold empty"));
        }
        for (var j = 0; j < WineDarkData.ITEM_ORDER.length; j++) {
            var iid = WineDarkData.ITEM_ORDER[j];
            var iq = snap.items[iid] || 0;
            if (iq > 0) {
                _els.holdPills.appendChild(_node("span", "supply-pill", WineDarkData.ITEMS[iid].name + " ×" + iq));
            }
        }
    }

    function _renderPortMarket(snap) {
        var wrap = _els.portBody;
        _clear(wrap);

        // Commodities table
        var table = _node("div", "market-table");
        for (var i = 0; i < WineDarkData.COMMODITY_ORDER.length; i++) {
            (function (cid) {
                var com = WineDarkData.COMMODITIES[cid];
                var price = snap.portPrices[cid];
                var held = snap.cargo[cid] || 0;
                var avg = snap.cargoAvgCost[cid] || 0;
                var rel = price / com.basePrice;
                var priceClass = rel <= 0.85 ? "price-low" : (rel >= 1.18 ? "price-high" : "");

                var row = _node("div", "market-row");
                var left = _node("div", "market-info");
                var dot = _node("span", "com-dot");
                dot.style.background = com.color;
                left.appendChild(dot);
                var nameCol = _node("div", "market-name-col");
                nameCol.appendChild(_node("strong", "", com.name));
                var sub = "Hold: " + held + (held > 0 ? (" (avg " + avg + " dr)") : "");
                nameCol.appendChild(_node("span", "market-sub", sub));
                left.appendChild(nameCol);

                var priceEl = _node("span", "market-price " + priceClass, price + " dr");

                var acts = _node("div", "market-actions");
                var b1 = _node("button", "btn btn-secondary btn-tiny", "+1");
                b1.type = "button";
                b1.disabled = snap.drachmae < price || snap.cargoUsed >= snap.cargoCap;
                b1.addEventListener("click", function () { _handlers.onBuyCommodity(cid, 1); });

                var b5 = _node("button", "btn btn-secondary btn-tiny", "+5");
                b5.type = "button";
                b5.disabled = snap.drachmae < price || snap.cargoUsed >= snap.cargoCap;
                b5.addEventListener("click", function () { _handlers.onBuyCommodity(cid, 5); });

                var s1 = _node("button", "btn btn-primary btn-tiny", "Sell 1");
                s1.type = "button";
                s1.disabled = held <= 0;
                s1.addEventListener("click", function () { _handlers.onSellCommodity(cid, 1); });

                var sAll = _node("button", "btn btn-primary btn-tiny", "All");
                sAll.type = "button";
                sAll.disabled = held <= 0;
                sAll.addEventListener("click", function () { _handlers.onSellCommodity(cid, held); });

                acts.appendChild(b1);
                acts.appendChild(b5);
                acts.appendChild(s1);
                acts.appendChild(sAll);

                row.appendChild(left);
                row.appendChild(priceEl);
                row.appendChild(acts);
                table.appendChild(row);
            })(WineDarkData.COMMODITY_ORDER[i]);
        }
        wrap.appendChild(table);

        // Provisions & Officer Supplies strip
        var extra = _node("div", "supplies-strip");
        var provBtn = _node("button", "btn btn-secondary btn-small", "Stock +10 Days Provisions (" + (10 * WineDarkData.PROVISION_COST) + " dr)");
        provBtn.type = "button";
        provBtn.disabled = snap.drachmae < (10 * WineDarkData.PROVISION_COST);
        provBtn.addEventListener("click", function () { _handlers.onBuyProvisions(10); });
        extra.appendChild(provBtn);

        for (var j = 0; j < WineDarkData.ITEM_ORDER.length; j++) {
            (function (iid) {
                var item = WineDarkData.ITEMS[iid];
                var btn = _node("button", "btn btn-secondary btn-small", item.name + " (" + item.cost + " dr)");
                btn.type = "button";
                btn.title = item.desc;
                btn.disabled = snap.drachmae < item.cost;
                btn.addEventListener("click", function () { _handlers.onBuyItem(iid); });
                extra.appendChild(btn);
            })(WineDarkData.ITEM_ORDER[j]);
        }
        wrap.appendChild(extra);
    }

    function _renderPortShipyard(snap) {
        var wrap = _els.portBody;
        _clear(wrap);
        var ship = snap.ship;
        var def = ship.def;

        // Repair bar
        var missing = ship.maxHull - ship.hull;
        var repRow = _node("div", "yard-bar");
        repRow.appendChild(_node("span", "", "Hull Integrity: " + ship.hull + "/" + ship.maxHull + " · Armament Slots: " + ship.weapons.length + "/" + def.weaponSlots));
        var repBtn = _node("button", "btn btn-primary btn-small", missing > 0 ? ("Repair Hull (" + (missing * WineDarkData.REPAIR_COST_PER_HP) + " dr)") : "Hull Sound");
        repBtn.type = "button";
        repBtn.disabled = missing <= 0 || snap.drachmae < WineDarkData.REPAIR_COST_PER_HP;
        repBtn.addEventListener("click", function () { _handlers.onRepairShip(); });
        repRow.appendChild(repBtn);
        wrap.appendChild(repRow);

        var cols = _node("div", "yard-cols");

        // Left: Ship Armaments
        var wepCol = _node("div", "yard-col");
        wepCol.appendChild(_node("h3", "yard-heading", "Armaments & Fittings"));
        for (var i = 0; i < WineDarkData.SHIP_WEAPON_ORDER.length; i++) {
            (function (wid) {
                var w = WineDarkData.SHIP_WEAPONS[wid];
                var fitted = ship.weapons.indexOf(wid) >= 0;
                var card = _node("div", "yard-item");
                var info = _node("div", "yard-item-info");
                info.appendChild(_node("strong", "", w.name + " (" + w.damage + ")"));
                info.appendChild(_node("span", "yard-sub", w.desc));
                card.appendChild(info);
                if (fitted) {
                    var rem = _node("button", "btn btn-secondary btn-tiny", "Remove (+" + Math.floor(w.cost * 0.5) + ")");
                    rem.type = "button";
                    rem.addEventListener("click", function () { _handlers.onRemoveWeapon(wid); });
                    card.appendChild(rem);
                } else {
                    var buy = _node("button", "btn btn-primary btn-tiny", w.cost + " dr");
                    buy.type = "button";
                    buy.disabled = snap.drachmae < w.cost || ship.weapons.length >= def.weaponSlots;
                    buy.addEventListener("click", function () { _handlers.onBuyWeapon(wid); });
                    card.appendChild(buy);
                }
                wepCol.appendChild(card);
            })(WineDarkData.SHIP_WEAPON_ORDER[i]);
        }

        // Right: Vessels on the Slipways
        var hullCol = _node("div", "yard-col");
        hullCol.appendChild(_node("h3", "yard-heading", "Hulls at " + snap.port.name));
        var tradeIn = Math.floor(def.cost * 0.65);
        for (var s = 0; s < snap.port.shipsForSale.length; s++) {
            (function (sid) {
                var sd = WineDarkData.SHIPS[sid];
                var owned = (sid === ship.classId);
                var net = Math.max(0, sd.cost - tradeIn);
                var card = _node("div", "yard-item" + (owned ? " yard-owned" : ""));
                var info = _node("div", "yard-item-info");
                info.appendChild(_node("strong", "", sd.name));
                info.appendChild(_node("span", "yard-sub", "Hull " + sd.maxHull + " · Cargo " + sd.cargoCap + " · Crew " + sd.minCrew + "-" + sd.maxCrew + " · Slots " + sd.weaponSlots));
                card.appendChild(info);
                if (owned) {
                    card.appendChild(_node("span", "owned-tag", "Flagship"));
                } else {
                    var buyH = _node("button", "btn btn-primary btn-tiny", net + " dr");
                    buyH.type = "button";
                    buyH.disabled = snap.drachmae < net || snap.cargoUsed > sd.cargoCap;
                    buyH.addEventListener("click", function () { _handlers.onBuyShip(sid); });
                    card.appendChild(buyH);
                }
                hullCol.appendChild(card);
            })(snap.port.shipsForSale[s]);
        }

        cols.appendChild(wepCol);
        cols.appendChild(hullCol);
        wrap.appendChild(cols);
    }

    function _renderPortTavern(snap) {
        var wrap = _els.portBody;
        _clear(wrap);
        if (!_recruitDraft.stats) { _resetRecruitRoll(); }

        var services = _node("div", "tavern-services");
        var innBtn = _node("button", "service-btn", "");
        innBtn.type = "button";
        innBtn.appendChild(_node("span", "service-title", "Harbor Symposium"));
        innBtn.appendChild(_node("span", "service-meta", (snap.drachmae >= WineDarkData.INN_COST ? WineDarkData.INN_COST + " dr" : "Free xenia") + " · Full HP & Favor"));
        innBtn.addEventListener("click", function () { _handlers.onRestTavern(); });
        services.appendChild(innBtn);

        var tmpBtn = _node("button", "service-btn", "");
        tmpBtn.type = "button";
        tmpBtn.appendChild(_node("span", "service-title", "Temple of Apollo"));
        tmpBtn.appendChild(_node("span", "service-meta", WineDarkData.TEMPLE_COST + " dr · Revive fallen officers"));
        tmpBtn.addEventListener("click", function () { _handlers.onVisitTemple(); });
        services.appendChild(tmpBtn);

        var hireBtn = _node("button", "service-btn", "");
        hireBtn.type = "button";
        hireBtn.appendChild(_node("span", "service-title", "Hire +2 Oarsmen"));
        hireBtn.appendChild(_node("span", "service-meta", (2 * WineDarkData.CREW_HIRE_COST) + " dr · Crew " + snap.ship.crew + "/" + snap.ship.def.maxCrew));
        hireBtn.disabled = snap.ship.crew >= snap.ship.def.maxCrew || snap.drachmae < (2 * WineDarkData.CREW_HIRE_COST);
        hireBtn.addEventListener("click", function () { _handlers.onHireCrew(2); });
        services.appendChild(hireBtn);

        var disBtn = _node("button", "service-btn", "");
        disBtn.type = "button";
        disBtn.appendChild(_node("span", "service-title", "Pay Off -2 Oarsmen"));
        disBtn.appendChild(_node("span", "service-meta", "Min crew: " + snap.ship.def.minCrew));
        disBtn.disabled = snap.ship.crew <= snap.ship.def.minCrew;
        disBtn.addEventListener("click", function () { _handlers.onDismissCrew(2); });
        services.appendChild(disBtn);

        wrap.appendChild(services);

        // Officer Recruitment strip
        var recCard = _node("div", "recruit-box");
        recCard.appendChild(_node("h3", "yard-heading", "Recruit Officer (" + snap.party.length + " / 4)"));
        if (snap.party.length >= WineDarkD20.MAX_PARTY_SIZE) {
            recCard.appendChild(_node("p", "yard-sub", "Your quarterdeck is full. Dismiss an officer with × to recruit another."));
        } else {
            var row = _node("div", "recruit-row");
            var nameIn = _node("input", "recruit-input");
            nameIn.type = "text";
            nameIn.maxLength = 16;
            nameIn.placeholder = "Officer name (e.g. Patroclus)";
            var sel = _node("select", "recruit-select");
            for (var c = 0; c < WineDarkD20.CLASS_ORDER.length; c++) {
                var cid = WineDarkD20.CLASS_ORDER[c];
                var opt = _node("option", "", cid + " (" + WineDarkD20.CLASSES[cid].oglAnalog + ")");
                opt.value = cid;
                if (cid === _recruitDraft.classId) { opt.selected = true; }
                sel.appendChild(opt);
            }
            sel.addEventListener("change", function () {
                _recruitDraft.classId = sel.value;
                _resetRecruitRoll();
                _renderPortTavern(snap);
            });
            var rollBtn = _node("button", "btn btn-secondary btn-small", "Roll 4d6");
            rollBtn.type = "button";
            rollBtn.addEventListener("click", function () {
                _resetRecruitRoll();
                _renderPortTavern(snap);
            });
            var addBtn = _node("button", "btn btn-primary btn-small", "Recruit");
            addBtn.type = "button";
            addBtn.addEventListener("click", function () {
                _handlers.onAddOfficer({
                    name: nameIn.value,
                    classId: _recruitDraft.classId,
                    stats: _recruitDraft.stats
                });
                _resetRecruitRoll();
            });
            row.appendChild(nameIn);
            row.appendChild(sel);
            row.appendChild(rollBtn);
            row.appendChild(addBtn);
            recCard.appendChild(row);

            var st = _recruitDraft.stats;
            recCard.appendChild(_node("p", "yard-sub", "Rolled: STR " + st.str + " · DEX " + st.dex + " · CON " + st.con +
                " · INT " + st.int + " · WIS " + st.wis + " · CHA " + st.cha));
        }
        wrap.appendChild(recCard);
    }

    function _renderPortContracts(snap) {
        var wrap = _els.portBody;
        _clear(wrap);

        if (snap.activeContract && snap.activeContract.toPort === snap.portId && snap.activeContract.type === "cargo_run") {
            var ac = snap.activeContract;
            var held = snap.cargo[ac.commodity] || 0;
            var banner = _node("div", "yard-bar");
            banner.appendChild(_node("span", "", "Ready to deliver: " + ac.qty + " " + WineDarkData.COMMODITIES[ac.commodity].name + " (Reward: " + ac.reward + " dr, " + ac.xp + " XP)"));
            var dbtn = _node("button", "btn btn-primary btn-small", "Deliver Tribute (" + held + "/" + ac.qty + ")");
            dbtn.type = "button";
            dbtn.disabled = held < ac.qty;
            dbtn.addEventListener("click", function () { _handlers.onCompleteContract(); });
            banner.appendChild(dbtn);
            wrap.appendChild(banner);
        }

        if (!snap.portContracts || snap.portContracts.length === 0) {
            wrap.appendChild(_node("p", "yard-sub", "No further palace decrees today. Sail to another port or return later."));
            return;
        }

        for (var i = 0; i < snap.portContracts.length; i++) {
            (function (contract) {
                var card = _node("div", "contract-card");
                var left = _node("div", "yard-item-info");
                left.appendChild(_node("strong", "", contract.label + " → " + WineDarkData.PORTS[contract.toPort].name));
                left.appendChild(_node("span", "yard-sub", contract.desc));
                left.appendChild(_node("span", "gold-tag", "Reward: " + contract.reward + " dr · " + contract.xp + " XP"));
                card.appendChild(left);

                var acc = _node("button", "btn btn-primary btn-small", "Accept");
                acc.type = "button";
                acc.disabled = Boolean(snap.activeContract);
                acc.addEventListener("click", function () { _handlers.onAcceptContract(contract.id); });
                card.appendChild(acc);
                wrap.appendChild(card);
            })(snap.portContracts[i]);
        }
    }

    function _renderCamp(snap, uiState) {
        _clear(_els.campActions);
        _clear(_els.campTargets);
        _els.campTargets.hidden = true;

        // Out-of-combat rites from officers
        for (var i = 0; i < snap.party.length; i++) {
            var h = snap.party[i];
            if (h.hp <= 0) { continue; }
            var spells = WineDarkD20.getKnownSpells(h);
            for (var s = 0; s < spells.length; s++) {
                if (!spells[s].outOfCombat) { continue; }
                (function (casterIdx, sp) {
                    var btn = _node("button", "btn btn-secondary btn-small", h.name + ": " + sp.name + " (" + sp.cost + " FV)");
                    btn.type = "button";
                    btn.disabled = h.mp < sp.cost;
                    btn.addEventListener("click", function () { _handlers.onCampPickSpell(casterIdx, sp.id); });
                    _els.campActions.appendChild(btn);
                })(i, spells[s]);
            }
        }

        // Usable supplies
        for (var j = 0; j < WineDarkData.ITEM_ORDER.length; j++) {
            (function (iid) {
                var item = WineDarkData.ITEMS[iid];
                var qty = snap.items[iid] || 0;
                if (item.combatOnly || qty <= 0) { return; }
                var btn = _node("button", "btn btn-secondary btn-small", item.name + " (×" + qty + ")");
                btn.type = "button";
                btn.addEventListener("click", function () { _handlers.onCampPickItem(iid); });
                _els.campActions.appendChild(btn);
            })(WineDarkData.ITEM_ORDER[j]);
        }

        if (_els.campActions.childNodes.length === 0) {
            _els.campActions.appendChild(_node("span", "muted-note", "No rites or supplies available right now."));
        }

        if (uiState.campPending) {
            _els.campTargets.hidden = false;
            _els.campTargets.appendChild(_node("span", "muted-note", "Choose officer: "));
            for (var t = 0; t < snap.party.length; t++) {
                (function (tIdx, ally) {
                    var tb = _node("button", "btn btn-primary btn-tiny", ally.name + " (" + ally.hp + "/" + ally.maxHP + ")");
                    tb.type = "button";
                    tb.addEventListener("click", function () { _handlers.onCampApplyTarget(tIdx); });
                    _els.campTargets.appendChild(tb);
                })(t, snap.party[t]);
            }
        }
    }

    function _renderLog(snap) {
        _clear(_els.logList);
        for (var i = 0; i < snap.log.length; i++) {
            var entry = snap.log[i];
            var li = _node("li", "log-item log-" + (entry.kind || "info"));
            li.appendChild(_node("span", "log-day", "D" + entry.day));
            li.appendChild(_node("span", "log-text", entry.text));
            _els.logList.appendChild(li);
        }
    }

    function init(handlers) {
        _handlers = handlers || {};
        _els = {
            locationPill: _el("location-pill"),
            drachmaePill: _el("drachmae-pill"),
            dayPill: _el("day-pill"),
            btnTitle: _el("btn-title"),
            btnNew: _el("btn-new"),
            confirmBar: _el("confirm-bar"),
            confirmText: _el("confirm-text"),
            confirmApply: _el("confirm-apply"),
            confirmCancel: _el("confirm-cancel"),
            viewTitle: _el("view-title"),
            titleMenu: _el("title-menu"),
            titleCanvas: _el("title-canvas"),
            btnContinue: _el("btn-continue"),
            btnQuickstart: _el("btn-quickstart"),
            btnBuildParty: _el("btn-build-party"),
            partyBuilder: _el("party-builder"),
            btnBuilderPreset: _el("btn-builder-preset"),
            btnBuilderBack: _el("btn-builder-back"),
            builderName: _el("builder-name"),
            builderClasses: _el("builder-classes"),
            builderBlurb: _el("builder-blurb"),
            btnBuilderRoll: _el("btn-builder-roll"),
            builderStats: _el("builder-stats"),
            builderPreview: _el("builder-preview"),
            builderAdd: _el("btn-builder-add"),
            builderCount: _el("builder-count"),
            builderRosterList: _el("builder-roster-list"),
            builderStart: _el("btn-builder-start"),
            viewPlay: _el("view-play"),
            seaStage: _el("sea-stage"),
            portPanel: _el("port-panel"),
            portRegion: _el("port-region"),
            portName: _el("port-name"),
            portBlurb: _el("port-blurb"),
            portTabs: _el("port-tabs"),
            portBody: _el("port-body"),
            controlsSea: _el("controls-sea"),
            controlsPort: _el("controls-port"),
            controlsCamp: _el("controls-camp"),
            btnSail: _el("btn-sail"),
            btnPortCamp: _el("btn-port-camp"),
            btnDock: _el("btn-dock"),
            btnHail: _el("btn-hail"),
            btnSeaCamp: _el("btn-sea-camp"),
            seaStatus: _el("sea-status"),
            portFooterHint: _el("port-footer-hint"),
            btnCampClose: _el("btn-camp-close"),
            campActions: _el("camp-actions"),
            campTargets: _el("camp-targets"),
            logList: _el("voyage-log"),
            shipName: _el("ship-name"),
            shipClass: _el("ship-class"),
            shipHullText: _el("ship-hull-text"),
            shipHullBar: _el("ship-hull-bar"),
            shipCrewText: _el("ship-crew-text"),
            shipCargoText: _el("ship-cargo-text"),
            shipProvText: _el("ship-prov-text"),
            shipWeaponsPills: _el("ship-weapons-pills"),
            partyList: _el("party-list"),
            contractBox: _el("contract-box"),
            holdPills: _el("hold-pills")
        };

        if (!_els.viewTitle || !_els.viewPlay) {
            return false;
        }

        _bindClick(_els.btnTitle, function () { _handlers.onShowTitle(); });
        _bindClick(_els.btnNew, function () {
            showConfirm("Start a brand-new voyage? Your current saved voyage will be cleared.", function () {
                _handlers.onConfirmNewGame();
            });
        });
        _bindClick(_els.confirmApply, function () {
            var fn = _confirmCallback;
            hideConfirm();
            if (fn) { fn(); }
        });
        _bindClick(_els.confirmCancel, hideConfirm);

        _bindClick(_els.btnContinue, function () { _handlers.onContinue(); });
        _bindClick(_els.btnQuickstart, function () { _handlers.onQuickStart(); });
        _bindClick(_els.btnBuildParty, function () {
            _resetBuilderRoll();
            _handlers.onOpenBuilder(true);
            _renderBuilder();
        });
        _bindClick(_els.btnBuilderBack, function () { _handlers.onOpenBuilder(false); });
        _bindClick(_els.btnBuilderPreset, function () {
            _builderDraft.roster = [];
            for (var i = 0; i < WineDarkD20.PRESET_PARTY.length; i++) {
                var p = WineDarkD20.PRESET_PARTY[i];
                _builderDraft.roster.push({ name: p.name, classId: p.classId, stats: Object.assign({}, p.stats) });
            }
            _renderBuilder();
        });
        _bindClick(_els.btnBuilderRoll, function () {
            _resetBuilderRoll();
            _renderBuilder();
        });
        _bindClick(_els.builderAdd, function () {
            if (_builderDraft.roster.length >= WineDarkD20.MAX_PARTY_SIZE) { return; }
            var cls = WineDarkD20.CLASSES[_builderDraft.classId];
            var cleanName = WineDarkD20.sanitizeName(_els.builderName.value, cls.name);
            _builderDraft.roster.push({
                name: cleanName,
                classId: _builderDraft.classId,
                stats: Object.assign({}, _builderDraft.stats)
            });
            _els.builderName.value = "";
            _resetBuilderRoll();
            _renderBuilder();
        });
        _bindClick(_els.builderStart, function () {
            if (_builderDraft.roster.length < WineDarkD20.MIN_PARTY_SIZE) { return; }
            _handlers.onStartCustom(_builderDraft.roster.slice());
        });

        _bindClick(_els.btnSail, function () { _handlers.onSetSail(); });
        _bindClick(_els.btnPortCamp, function () { _handlers.onToggleCamp(); });
        _bindClick(_els.btnDock, function () { _handlers.onDock(); });
        _bindClick(_els.btnHail, function () { _handlers.onHail(); });
        _bindClick(_els.btnSeaCamp, function () { _handlers.onToggleCamp(); });
        _bindClick(_els.btnCampClose, function () { _handlers.onToggleCamp(); });

        // Port tab clicks
        if (_els.portTabs) {
            var tabs = _els.portTabs.querySelectorAll("[data-tab]");
            for (var t = 0; t < tabs.length; t++) {
                (function (btn) {
                    btn.addEventListener("click", function () {
                        _handlers.onSelectPortTab(btn.getAttribute("data-tab"));
                    });
                })(tabs[t]);
            }
        }

        return true;
    }

    function render(snap, uiState) {
        if (!snap) { return; }
        uiState = uiState || {};

        if (snap.mode === "title") {
            _els.viewTitle.hidden = false;
            _els.viewPlay.hidden = true;
            _els.locationPill.textContent = "Late Bronze Age · c. 1200 BCE";
            _els.drachmaePill.hidden = true;
            _els.dayPill.hidden = true;
            _els.btnTitle.hidden = true;
            _els.btnNew.hidden = true;
            _els.btnContinue.hidden = !snap.hasSave;
            _els.titleMenu.hidden = Boolean(uiState.builderOpen);
            _els.partyBuilder.hidden = !uiState.builderOpen;
            if (uiState.builderOpen) {
                _renderBuilder();
            }
            return;
        }

        _els.viewTitle.hidden = true;
        _els.viewPlay.hidden = false;
        _els.drachmaePill.hidden = false;
        _els.dayPill.hidden = false;
        _els.btnTitle.hidden = false;
        _els.btnNew.hidden = false;

        _els.drachmaePill.textContent = snap.drachmae + " dr";
        _els.dayPill.textContent = "Day " + snap.day;

        var inPort = (snap.mode === "port") || (snap.mode === "camp" && snap.returnMode === "port");
        _els.locationPill.textContent = inPort
            ? ("Harbor · " + snap.port.name)
            : ("At Sea · " + snap.wind.name + " (" + snap.wind.dir + ")");

        _els.seaStage.hidden = inPort;
        _els.portPanel.hidden = !inPort;

        _els.controlsSea.hidden = (snap.mode !== "sea");
        _els.controlsPort.hidden = (snap.mode !== "port");
        _els.controlsCamp.hidden = (snap.mode !== "camp");

        if (inPort) {
            _els.portRegion.textContent = snap.port.region + " · " + snap.port.ruler;
            _els.portName.textContent = snap.port.name;
            _els.portBlurb.textContent = snap.port.blurb;
            var activeTab = uiState.portTab || "market";
            var tabButtons = _els.portTabs.querySelectorAll("[data-tab]");
            for (var tb = 0; tb < tabButtons.length; tb++) {
                tabButtons[tb].classList.toggle("active", tabButtons[tb].getAttribute("data-tab") === activeTab);
            }
            if (activeTab === "market") {
                _renderPortMarket(snap);
            } else if (activeTab === "shipyard") {
                _renderPortShipyard(snap);
            } else if (activeTab === "tavern") {
                _renderPortTavern(snap);
            } else if (activeTab === "contracts") {
                _renderPortContracts(snap);
            }
            _els.portFooterHint.textContent = "Docked at " + snap.port.name + " · Hold " + snap.cargoUsed + "/" + snap.cargoCap + " · Press E to Set Sail";
        } else {
            updateSeaHud(snap);
        }

        if (snap.mode === "camp") {
            _renderCamp(snap, uiState);
        }

        _renderShipCard(snap);
        _renderParty(snap);
        _renderContractAndHold(snap);
        _renderLog(snap);
    }

    // Lightweight per-frame HUD update while sailing so we don't rebuild the whole DOM at 60fps.
    function updateSeaHud(snap) {
        if (!snap || snap.mode !== "sea") { return; }
        _els.dayPill.textContent = "Day " + snap.day;
        _els.drachmaePill.textContent = snap.drachmae + " dr";
        _els.shipProvText.textContent = snap.provisions + " days";
        _els.shipProvText.className = "ship-stat-val" + (snap.provisions <= 4 ? " text-warn" : "");
        _els.locationPill.textContent = "At Sea · " + snap.wind.name + " (" + snap.wind.dir + ")";

        var near = snap.nearestPort;
        if (near && near.canDock) {
            _els.btnDock.hidden = false;
            _els.btnDock.textContent = "Dock at " + near.name + " (E)";
        } else {
            _els.btnDock.hidden = true;
        }

        if (snap.nearbyShip) {
            _els.btnHail.hidden = false;
            _els.btnHail.textContent = (snap.nearbyShip.kind === "raider" ? "Spot " : "Hail ") + snap.nearbyShip.name;
        } else {
            _els.btnHail.hidden = true;
        }

        if (near) {
            _els.seaStatus.textContent = "Nearest harbor: " + near.name + (near.canDock ? " (in range!)" : (" (" + near.dist + " leagues)"));
        }
    }

    function getTitleCanvas() { return _els.titleCanvas; }
    function getSeaStage() { return _els.seaStage; }

    return {
        init: init,
        render: render,
        updateSeaHud: updateSeaHud,
        showConfirm: showConfirm,
        hideConfirm: hideConfirm,
        getTitleCanvas: getTitleCanvas,
        getSeaStage: getSeaStage
    };
})();
