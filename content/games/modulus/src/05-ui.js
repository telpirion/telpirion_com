/*
 * Modulus -- DOM renderer and UI controls (vanilla JS, zero HTML injection).
 * Strictly uses createElement, textContent, and replaceChildren.
 */
var ModulusUI = (function () {
    "use strict";

    var _dom = null;
    var _cb = {};
    var _pendingConfirm = null;
    var _lastLogSig = "";

    var _builder = {
        classId: "Fighter",
        stats: null,
        roster: []
    };

    var _recruit = {
        classId: "Fighter",
        stats: null
    };

    var SHORT_ITEM = {
        potion: "Potion",
        ether: "Ether",
        phoenix: "Phoenix",
        smoke: "Smoke"
    };

    function _el(tag, className, text) {
        var node = document.createElement(tag);
        if (className) { node.className = className; }
        if (text !== undefined && text !== null) { node.textContent = String(text); }
        return node;
    }

    function _byId(id) {
        return document.getElementById(id);
    }

    function _totalChests() {
        var count = 0;
        for (var i = 0; i < ModulusData.FLOORS.length; i++) {
            count += Object.keys(ModulusData.FLOORS[i].chests).length;
        }
        return count;
    }

    function _formatStatLine(classId, stats) {
        var parts = [];
        for (var i = 0; i < ModulusD20.STAT_KEYS.length; i++) {
            var k = ModulusD20.STAT_KEYS[i];
            parts.push(k.toUpperCase() + " " + stats[k]);
        }
        var sample = ModulusD20.createHero({ name: "Preview", classId: classId, stats: stats });
        return parts.join(" · ") + " | " + sample.maxHP + " HP · " + sample.maxMP + " MP · AC " + ModulusD20.getAC(sample);
    }

    function _renderBuilder() {
        if (!_dom) { return; }
        if (!_builder.stats) {
            _builder.stats = ModulusD20.rollStats(_builder.classId);
        }
        var cls = ModulusD20.CLASSES[_builder.classId];

        // Class toggle buttons
        var classNodes = [];
        for (var i = 0; i < ModulusD20.CLASS_ORDER.length; i++) {
            (function (cid) {
                var c = ModulusD20.CLASSES[cid];
                var btn = _el("button", "class-btn" + (cid === _builder.classId ? " selected" : ""), c.name);
                btn.type = "button";
                btn.setAttribute("aria-pressed", cid === _builder.classId ? "true" : "false");
                btn.addEventListener("click", function () {
                    _builder.classId = cid;
                    _builder.stats = ModulusD20.rollStats(cid);
                    _renderBuilder();
                });
                classNodes.push(btn);
            })(ModulusD20.CLASS_ORDER[i]);
        }
        _dom.builderClasses.replaceChildren.apply(_dom.builderClasses, classNodes);
        _dom.builderBlurb.textContent = cls.blurb;

        // 6-stat grid
        var statNodes = [];
        for (var s = 0; s < ModulusD20.STAT_KEYS.length; s++) {
            var key = ModulusD20.STAT_KEYS[s];
            var val = _builder.stats[key];
            var box = _el("div", "stat-box");
            box.appendChild(_el("span", "stat-key", key.toUpperCase()));
            box.appendChild(_el("span", "stat-val", val));
            box.appendChild(_el("span", "stat-mod", ModulusD20.formatMod(ModulusD20.modifier(val))));
            statNodes.push(box);
        }
        _dom.builderStats.replaceChildren.apply(_dom.builderStats, statNodes);

        var preview = ModulusD20.createHero({
            name: _dom.builderName.value || cls.name,
            classId: _builder.classId,
            stats: _builder.stats
        });
        _dom.builderPreview.replaceChildren(
            _el("span", null, "HP " + preview.maxHP),
            _el("span", null, "MP " + preview.maxMP),
            _el("span", null, "AC " + ModulusD20.getAC(preview)),
            _el("span", null, "ATK " + ModulusD20.formatMod(ModulusD20.getAttackBonus(preview)))
        );

        _dom.btnBuilderAdd.disabled = (_builder.roster.length >= ModulusD20.MAX_PARTY_SIZE);

        // Roster list
        _dom.builderCount.textContent = "Roster (" + _builder.roster.length + " / " + ModulusD20.MAX_PARTY_SIZE + ")";
        if (_builder.roster.length === 0) {
            _dom.builderRosterList.replaceChildren(
                _el("p", "roster-empty", "Add 1 to 4 adventurers on the left, or click Load Preset.")
            );
        } else {
            var rNodes = [];
            for (var r = 0; r < _builder.roster.length; r++) {
                (function (idx) {
                    var entry = _builder.roster[idx];
                    var rowTag = (idx < 2) ? "Front" : "Back";
                    var item = _el("div", "roster-item");
                    var info = _el("div", "roster-info");
                    info.appendChild(_el("span", "roster-name", (idx + 1) + ". " + entry.name));
                    var h = ModulusD20.createHero(entry);
                    info.appendChild(_el("span", "roster-meta",
                        entry.classId + " · " + rowTag + " · HP " + h.maxHP + " · MP " + h.maxMP + " · AC " + ModulusD20.getAC(h)));
                    item.appendChild(info);

                    var ctrls = _el("div", "hero-controls");
                    var upBtn = _el("button", "mini-btn", "↑");
                    upBtn.type = "button";
                    upBtn.disabled = (idx === 0);
                    upBtn.setAttribute("aria-label", "Move " + entry.name + " up");
                    upBtn.addEventListener("click", function () {
                        var tmp = _builder.roster[idx - 1];
                        _builder.roster[idx - 1] = _builder.roster[idx];
                        _builder.roster[idx] = tmp;
                        _renderBuilder();
                    });
                    var downBtn = _el("button", "mini-btn", "↓");
                    downBtn.type = "button";
                    downBtn.disabled = (idx === _builder.roster.length - 1);
                    downBtn.setAttribute("aria-label", "Move " + entry.name + " down");
                    downBtn.addEventListener("click", function () {
                        var tmp = _builder.roster[idx + 1];
                        _builder.roster[idx + 1] = _builder.roster[idx];
                        _builder.roster[idx] = tmp;
                        _renderBuilder();
                    });
                    var rmBtn = _el("button", "mini-btn mini-btn-danger", "×");
                    rmBtn.type = "button";
                    rmBtn.setAttribute("aria-label", "Remove " + entry.name);
                    rmBtn.addEventListener("click", function () {
                        _builder.roster.splice(idx, 1);
                        _renderBuilder();
                    });
                    ctrls.appendChild(upBtn);
                    ctrls.appendChild(downBtn);
                    ctrls.appendChild(rmBtn);
                    item.appendChild(ctrls);
                    rNodes.push(item);
                })(r);
            }
            _dom.builderRosterList.replaceChildren.apply(_dom.builderRosterList, rNodes);
        }

        _dom.btnBuilderStart.disabled = (_builder.roster.length < ModulusD20.MIN_PARTY_SIZE);
    }

    function _renderRecruit(state) {
        if (!_recruit.stats) {
            _recruit.stats = ModulusD20.rollStats(_recruit.classId);
        }
        var full = (state.party.length >= ModulusD20.MAX_PARTY_SIZE);
        _dom.recruitForm.hidden = full;
        _dom.recruitNote.textContent = state.party.length + " / " + ModulusD20.MAX_PARTY_SIZE + " adventurers";
        if (full) {
            _dom.recruitStats.textContent = "Party is full. Dismiss a hero on the right with × to recruit someone new.";
        } else {
            _dom.recruitClass.value = _recruit.classId;
            _dom.recruitStats.textContent = _formatStatLine(_recruit.classId, _recruit.stats);
        }
    }

    function _renderTown(state) {
        var floorNodes = [];
        for (var i = 0; i < ModulusData.FLOORS.length; i++) {
            (function (idx) {
                var fl = ModulusData.FLOORS[idx];
                var unlocked = (idx <= state.unlockedFloor);
                var isTop = (idx === state.unlockedFloor);
                var btn = _el("button", "floor-btn" + (isTop ? " is-unlocked-top" : ""));
                btn.type = "button";
                btn.disabled = !unlocked;
                btn.appendChild(_el("span", "service-title", fl.code + ": " + fl.name));
                btn.appendChild(_el("span", "service-meta", unlocked ? "Descend from The Bastion" : "Locked · Reach stairs down"));
                btn.addEventListener("click", function () {
                    if (_cb.onEnterDungeon) { _cb.onEnterDungeon(idx); }
                });
                floorNodes.push(btn);
            })(i);
        }
        _dom.townFloors.replaceChildren.apply(_dom.townFloors, floorNodes);

        var needsRest = state.party.some(function (h) { return h.hp > 0 && (h.hp < h.maxHP || h.mp < h.maxMP); });
        var usedFountains = Object.keys(state.usedFountains || {}).length;
        var innCost = (state.gold >= ModulusData.INN_COST) ? (ModulusData.INN_COST + "g") : "Free";
        _dom.btnInn.disabled = (!needsRest && usedFountains === 0);
        if (!needsRest && usedFountains === 0) {
            _dom.innMeta.textContent = "Already rested";
        } else {
            _dom.innMeta.textContent = innCost + " · Full HP/MP" + (usedFountains > 0 ? " & fountains" : "");
        }

        var fallenCount = state.party.filter(function (h) { return h.hp <= 0; }).length;
        var shrineCost = (state.gold >= ModulusData.SHRINE_COST) ? (ModulusData.SHRINE_COST + "g/hero") : "Free";
        _dom.btnShrine.disabled = (fallenCount === 0);
        _dom.shrineMeta.textContent = (fallenCount === 0)
            ? "No fallen allies"
            : (shrineCost + " · Revive " + fallenCount);

        var shopNodes = [];
        for (var s = 0; s < ModulusData.ITEM_ORDER.length; s++) {
            (function (itemId) {
                var item = ModulusData.ITEMS[itemId];
                var qty = state.inventory[itemId] || 0;
                var btn = _el("button", "shop-btn");
                btn.type = "button";
                btn.disabled = (state.gold < item.cost || qty >= 99);
                btn.appendChild(_el("span", "service-title", item.name + " · " + item.cost + "g (×" + qty + ")"));
                btn.appendChild(_el("span", "service-meta", item.desc));
                btn.addEventListener("click", function () {
                    if (_cb.onBuyItem) { _cb.onBuyItem(itemId); }
                });
                shopNodes.push(btn);
            })(ModulusData.ITEM_ORDER[s]);
        }
        _dom.townShop.replaceChildren.apply(_dom.townShop, shopNodes);

        _renderRecruit(state);

        // Expedition notes card in side column
        var chestsOpened = Object.keys(state.openedChests || {}).length;
        var notes = [
            "Floors reached: " + (state.unlockedFloor + 1) + " / " + ModulusData.FLOORS.length,
            "Chests opened: " + chestsOpened + " / " + _totalChests(),
            "Battles won: " + state.stats.battlesWon + " (" + state.stats.monstersSlain + " foes slain)",
            "Modulus Relic: " + (state.bossDefeated ? "Claimed" : "Guarded on B3")
        ];
        var noteNodes = notes.map(function (t) { return _el("li", null, t); });
        _dom.townProgressList.replaceChildren.apply(_dom.townProgressList, noteNodes);
    }

    function _renderOutcomeStats(container, state) {
        var items = [
            "Steps: " + state.stats.steps,
            "Battles: " + state.stats.battlesWon,
            "Foes Slain: " + state.stats.monstersSlain,
            "Turns: " + state.stats.turns,
            "Gold: " + state.gold + "g"
        ];
        container.replaceChildren.apply(container, items.map(function (t) {
            return _el("span", "outcome-stat", t);
        }));
    }

    function _buildAllyPickerNodes(state, targetKind, labelText, onPick, onCancel) {
        var nodes = [_el("span", "picker-label", labelText)];
        for (var i = 0; i < state.party.length; i++) {
            (function (idx) {
                var h = state.party[idx];
                var valid = (targetKind === "fallen") ? (h.hp <= 0) : (h.hp > 0);
                var status = (h.hp <= 0) ? "Fallen" : (h.hp + "/" + h.maxHP + " HP · " + h.mp + "/" + h.maxMP + " MP");
                var btn = _el("button", "picker-btn");
                btn.type = "button";
                btn.disabled = !valid;
                btn.appendChild(_el("span", null, h.name));
                btn.appendChild(_el("span", "picker-cost", status));
                btn.addEventListener("click", function () { onPick(idx); });
                nodes.push(btn);
            })(i);
        }
        var cancelBtn = _el("button", "btn btn-secondary btn-small", "Cancel");
        cancelBtn.type = "button";
        cancelBtn.addEventListener("click", onCancel);
        nodes.push(cancelBtn);
        return nodes;
    }

    function _renderExploreControls(state) {
        var prompt = state.prompt;
        if (prompt) {
            _dom.btnInteract.hidden = false;
            _dom.btnInteract.textContent = prompt.label;
            _dom.exploreStatus.textContent = prompt.label.replace(" (E)", "") + ".";
        } else {
            _dom.btnInteract.hidden = true;
            var dirName = ModulusData.DIRS[state.dir].name;
            _dom.exploreStatus.textContent = "Facing " + dirName + " in " + state.floorInfo.name + ".";
        }
    }

    function _renderCampControls(state, uiState) {
        var actionNodes = [];
        // Out-of-combat healing/revive spells from living heroes
        for (var h = 0; h < state.party.length; h++) {
            var hero = state.party[h];
            if (hero.hp <= 0) { continue; }
            var spells = ModulusD20.getKnownSpells(hero);
            for (var s = 0; s < spells.length; s++) {
                (function (casterIdx, caster, sp) {
                    if (!sp.outOfCombat) { return; }
                    var chosen = (uiState.campPending && uiState.campPending.kind === "spell" &&
                        uiState.campPending.casterIdx === casterIdx && uiState.campPending.spellId === sp.id);
                    var btn = _el("button", "picker-btn" + (chosen ? " is-chosen" : ""));
                    btn.type = "button";
                    btn.title = sp.desc;
                    btn.disabled = (caster.mp < sp.cost);
                    btn.appendChild(_el("span", null, caster.name + ": " + sp.name));
                    btn.appendChild(_el("span", "picker-cost", sp.cost + " MP"));
                    btn.addEventListener("click", function () {
                        if (_cb.onCampPickSpell) { _cb.onCampPickSpell(casterIdx, sp.id); }
                    });
                    actionNodes.push(btn);
                })(h, hero, spells[s]);
            }
        }
        // Out-of-combat items
        for (var i = 0; i < ModulusData.ITEM_ORDER.length; i++) {
            (function (itemId) {
                var item = ModulusData.ITEMS[itemId];
                if (item.combatOnly) { return; }
                var qty = state.inventory[itemId] || 0;
                var chosen = (uiState.campPending && uiState.campPending.kind === "item" &&
                    uiState.campPending.itemId === itemId);
                var btn = _el("button", "picker-btn" + (chosen ? " is-chosen" : ""));
                btn.type = "button";
                btn.title = item.desc;
                btn.disabled = (qty <= 0);
                btn.appendChild(_el("span", null, SHORT_ITEM[itemId]));
                btn.appendChild(_el("span", "picker-cost", "×" + qty));
                btn.addEventListener("click", function () {
                    if (_cb.onCampPickItem) { _cb.onCampPickItem(itemId); }
                });
                actionNodes.push(btn);
            })(ModulusData.ITEM_ORDER[i]);
        }
        _dom.campActions.replaceChildren.apply(_dom.campActions, actionNodes);

        if (uiState.campPending) {
            var targetKind = "ally";
            var label = "Choose ally:";
            if (uiState.campPending.kind === "spell") {
                var spDef = ModulusD20.SPELLS[uiState.campPending.spellId];
                targetKind = spDef.target;
                label = spDef.name + " on:";
            } else {
                var itDef = ModulusData.ITEMS[uiState.campPending.itemId];
                targetKind = itDef.target;
                label = itDef.name + " on:";
            }
            var tNodes = _buildAllyPickerNodes(state, targetKind, label, function (idx) {
                if (_cb.onCampApplyTarget) { _cb.onCampApplyTarget(idx); }
            }, function () {
                if (_cb.onClearSubmenu) { _cb.onClearSubmenu(); }
            });
            _dom.campTargets.replaceChildren.apply(_dom.campTargets, tNodes);
            _dom.campTargets.hidden = false;
        } else {
            _dom.campTargets.hidden = true;
            _dom.campTargets.replaceChildren();
        }
    }

    function _renderCombatControls(state, uiState) {
        var c = state.combat;
        if (!c) { return; }
        var hero = state.party[c.activeHeroIdx];
        if (!hero) { return; }
        var cls = ModulusD20.CLASSES[hero.classId];
        var target = c.enemies[c.targetEnemyIdx];
        var targetName = (target && target.hp > 0) ? target.name : "foe";
        var livingEnemies = c.enemies.filter(function (e) { return e.hp > 0; }).length;

        _dom.combatTurnLabel.textContent = hero.name + "'s turn (Lv." + hero.level + " " + cls.name + ") · Target: " + targetName;
        _dom.combatTargetHint.textContent = (livingEnemies > 1)
            ? "Click foe or press Tab to switch"
            : (c.isBoss ? "Boss encounter" : "Round " + c.round);

        _dom.btnSkill.textContent = "2 " + cls.skillLabel;
        _dom.btnSkill.classList.toggle("is-active", uiState.combatMenu === "skill" || (uiState.combatMenu === "ally" && Boolean(uiState.pendingSpell)));
        _dom.btnItem.classList.toggle("is-active", uiState.combatMenu === "item" || (uiState.combatMenu === "ally" && Boolean(uiState.pendingItem)));

        _dom.btnFlee.disabled = Boolean(c.isBoss);
        _dom.btnFlee.title = c.isBoss ? "Cannot flee from Archon Malakor" : "Attempt to retreat (DEX check)";

        if (!uiState.combatMenu) {
            _dom.combatSubpicker.hidden = true;
            _dom.combatSubpicker.replaceChildren();
            return;
        }

        var nodes = [];
        if (uiState.combatMenu === "skill") {
            var spells = ModulusD20.getKnownSpells(hero);
            nodes.push(_el("span", "picker-label", cls.skillLabel + "s:"));
            for (var s = 0; s < spells.length; s++) {
                (function (sp) {
                    var btn = _el("button", "picker-btn");
                    btn.type = "button";
                    btn.title = sp.desc;
                    btn.disabled = (hero.mp < sp.cost);
                    btn.appendChild(_el("span", null, sp.name));
                    btn.appendChild(_el("span", "picker-cost", sp.cost + " MP"));
                    btn.addEventListener("click", function () {
                        if (_cb.onCombatPickSpell) { _cb.onCombatPickSpell(sp.id); }
                    });
                    nodes.push(btn);
                })(spells[s]);
            }
            var closeSp = _el("button", "btn btn-secondary btn-small", "Cancel");
            closeSp.type = "button";
            closeSp.addEventListener("click", function () {
                if (_cb.onClearSubmenu) { _cb.onClearSubmenu(); }
            });
            nodes.push(closeSp);
        } else if (uiState.combatMenu === "item") {
            nodes.push(_el("span", "picker-label", "Items:"));
            for (var i = 0; i < ModulusData.ITEM_ORDER.length; i++) {
                (function (itemId) {
                    var item = ModulusData.ITEMS[itemId];
                    var qty = state.inventory[itemId] || 0;
                    var blockedBoss = (c.isBoss && item.kind === "flee");
                    var btn = _el("button", "picker-btn");
                    btn.type = "button";
                    btn.title = blockedBoss ? "Blocked by Archon Malakor's ward" : item.desc;
                    btn.disabled = (qty <= 0 || blockedBoss);
                    btn.appendChild(_el("span", null, SHORT_ITEM[itemId]));
                    btn.appendChild(_el("span", "picker-cost", "×" + qty));
                    btn.addEventListener("click", function () {
                        if (_cb.onCombatPickItem) { _cb.onCombatPickItem(itemId); }
                    });
                    nodes.push(btn);
                })(ModulusData.ITEM_ORDER[i]);
            }
            var closeIt = _el("button", "btn btn-secondary btn-small", "Cancel");
            closeIt.type = "button";
            closeIt.addEventListener("click", function () {
                if (_cb.onClearSubmenu) { _cb.onClearSubmenu(); }
            });
            nodes.push(closeIt);
        } else if (uiState.combatMenu === "ally") {
            var kind = "ally";
            var label = "Target:";
            if (uiState.pendingSpell) {
                var spDef = ModulusD20.SPELLS[uiState.pendingSpell.spellId];
                kind = spDef.target;
                label = spDef.name + " on:";
            } else if (uiState.pendingItem) {
                var itDef = ModulusData.ITEMS[uiState.pendingItem];
                kind = itDef.target;
                label = itDef.name + " on:";
            }
            nodes = _buildAllyPickerNodes(state, kind, label, function (idx) {
                if (_cb.onCombatApplyAlly) { _cb.onCombatApplyAlly(idx); }
            }, function () {
                if (_cb.onClearSubmenu) { _cb.onClearSubmenu(); }
            });
        }

        _dom.combatSubpicker.replaceChildren.apply(_dom.combatSubpicker, nodes);
        _dom.combatSubpicker.hidden = false;
    }

    function _renderParty(state, uiState) {
        var now = Date.now();
        var canReorder = (state.mode === "town" || state.mode === "camp" || state.mode === "explore");
        var canDismiss = (state.mode === "town" && state.party.length > ModulusD20.MIN_PARTY_SIZE);
        var activeIdx = (state.mode === "combat" && state.combat) ? state.combat.activeHeroIdx : -1;
        var nodes = [];

        for (var i = 0; i < state.party.length; i++) {
            (function (idx) {
                var h = state.party[idx];
                var cls = ModulusD20.CLASSES[h.classId];
                var isFallen = (h.hp <= 0);
                var isActive = (idx === activeIdx && !isFallen);
                var isHit = Boolean(uiState.heroHitUntil && uiState.heroHitUntil[idx] > now);

                var cardClass = "hero-card";
                if (isActive) { cardClass += " is-active"; }
                if (isFallen) { cardClass += " is-fallen"; }
                if (isHit) { cardClass += " is-hit"; }

                var card = _el("div", cardClass);

                var top = _el("div", "hero-top");
                var ident = _el("div", "hero-ident");
                ident.appendChild(_el("span", "hero-name", h.name));
                ident.appendChild(_el("span", "hero-class", "Lv." + h.level + " " + cls.short));
                ident.appendChild(_el("span", "badge " + (idx < 2 ? "badge-front" : "badge-back"), idx < 2 ? "F" : "B"));
                if (isFallen) {
                    ident.appendChild(_el("span", "badge badge-fallen", "Fallen"));
                } else if (isActive) {
                    ident.appendChild(_el("span", "badge badge-act", "Act"));
                } else if (h.defending) {
                    ident.appendChild(_el("span", "badge badge-guard", "Guard"));
                }
                top.appendChild(ident);

                if (canReorder || canDismiss) {
                    var ctrls = _el("div", "hero-controls");
                    if (canReorder && state.party.length > 1) {
                        var upBtn = _el("button", "mini-btn", "↑");
                        upBtn.type = "button";
                        upBtn.disabled = (idx === 0);
                        upBtn.setAttribute("aria-label", "Move " + h.name + " up");
                        upBtn.addEventListener("click", function () {
                            if (_cb.onSwapParty) { _cb.onSwapParty(idx, idx - 1); }
                        });
                        var downBtn = _el("button", "mini-btn", "↓");
                        downBtn.type = "button";
                        downBtn.disabled = (idx === state.party.length - 1);
                        downBtn.setAttribute("aria-label", "Move " + h.name + " down");
                        downBtn.addEventListener("click", function () {
                            if (_cb.onSwapParty) { _cb.onSwapParty(idx, idx + 1); }
                        });
                        ctrls.appendChild(upBtn);
                        ctrls.appendChild(downBtn);
                    }
                    if (canDismiss) {
                        var rmBtn = _el("button", "mini-btn mini-btn-danger", "×");
                        rmBtn.type = "button";
                        rmBtn.setAttribute("aria-label", "Dismiss " + h.name);
                        rmBtn.addEventListener("click", function () {
                            showConfirm("Dismiss " + h.name + " the " + h.classId + " from the party?", "Dismiss", function () {
                                if (_cb.onRemoveHero) { _cb.onRemoveHero(idx); }
                            });
                        });
                        ctrls.appendChild(rmBtn);
                    }
                    top.appendChild(ctrls);
                }
                card.appendChild(top);

                // HP & MP bars
                var bars = _el("div", "hero-bars");

                var hpPct = (h.maxHP > 0) ? Math.max(0, Math.min(100, Math.round((h.hp / h.maxHP) * 100))) : 0;
                var hpClass = (hpPct > 50) ? "bar-hp-high" : (hpPct > 25 ? "bar-hp-mid" : "bar-hp-low");
                var hpWrap = _el("div", "bar-wrap");
                var hpLbl = _el("div", "bar-label");
                hpLbl.appendChild(_el("span", null, "HP"));
                hpLbl.appendChild(_el("span", null, h.hp + "/" + h.maxHP));
                var hpTrack = _el("div", "bar-track");
                var hpFill = _el("div", "bar-fill " + hpClass);
                hpFill.style.width = hpPct + "%";
                hpTrack.appendChild(hpFill);
                hpWrap.appendChild(hpLbl);
                hpWrap.appendChild(hpTrack);
                bars.appendChild(hpWrap);

                var mpPct = (h.maxMP > 0) ? Math.max(0, Math.min(100, Math.round((h.mp / h.maxMP) * 100))) : 0;
                var mpWrap = _el("div", "bar-wrap");
                var mpLbl = _el("div", "bar-label");
                mpLbl.appendChild(_el("span", null, "MP"));
                mpLbl.appendChild(_el("span", null, h.mp + "/" + h.maxMP));
                var mpTrack = _el("div", "bar-track");
                var mpFill = _el("div", "bar-fill bar-mp");
                mpFill.style.width = mpPct + "%";
                mpTrack.appendChild(mpFill);
                mpWrap.appendChild(mpLbl);
                mpWrap.appendChild(mpTrack);
                bars.appendChild(mpWrap);

                card.appendChild(bars);

                // Stats & XP footer
                var gear = "";
                if (h.weaponBonus > 0) { gear += " · +" + h.weaponBonus + "W"; }
                if (h.armorBonus > 0) { gear += " · +" + h.armorBonus + "A"; }
                var nextXP = (h.level < ModulusD20.MAX_LEVEL) ? ModulusD20.xpForLevel(h.level + 1) : null;
                var xpText = (nextXP === null) ? "MAX LV" : ("XP " + h.xp + "/" + nextXP);

                var foot = _el("div", "hero-foot");
                foot.appendChild(_el("span", null, "AC " + ModulusD20.getAC(h) + " · ATK " + ModulusD20.formatMod(ModulusD20.getAttackBonus(h)) + gear));
                foot.appendChild(_el("span", null, xpText));
                card.appendChild(foot);

                nodes.push(card);
            })(i);
        }
        _dom.partyList.replaceChildren.apply(_dom.partyList, nodes);
    }

    function _renderPack(state) {
        var nodes = [];
        for (var i = 0; i < ModulusData.ITEM_ORDER.length; i++) {
            var id = ModulusData.ITEM_ORDER[i];
            var qty = state.inventory[id] || 0;
            var pill = _el("span", "pack-pill" + (qty === 0 ? " is-empty" : ""), SHORT_ITEM[id] + " ×" + qty);
            pill.title = ModulusData.ITEMS[id].name + ": " + ModulusData.ITEMS[id].desc;
            nodes.push(pill);
        }
        _dom.packPills.replaceChildren.apply(_dom.packPills, nodes);
    }

    function _renderLog(state) {
        var log = state.log || [];
        var sig = log.length + "|" + (log.length > 0 ? log[log.length - 1].text : "");
        if (sig === _lastLogSig) {
            return;
        }
        _lastLogSig = sig;
        var nodes = [];
        for (var i = 0; i < log.length; i++) {
            var entry = log[i];
            var tone = entry.tone || "info";
            if (!/^(info|system|hit|crit|enemy|heal|loot)$/.test(tone)) {
                tone = "info";
            }
            nodes.push(_el("li", "log-entry log-" + tone, entry.text));
        }
        _dom.adventureLog.replaceChildren.apply(_dom.adventureLog, nodes);
        _dom.adventureLog.scrollTop = _dom.adventureLog.scrollHeight;
    }

    function showConfirm(text, applyLabel, onApply) {
        if (!_dom) { return; }
        _pendingConfirm = onApply || null;
        _dom.confirmText.textContent = text;
        _dom.confirmApply.textContent = applyLabel || "Confirm";
        _dom.confirmBar.hidden = false;
    }

    function hideConfirm() {
        if (!_dom) { return; }
        _pendingConfirm = null;
        _dom.confirmBar.hidden = true;
    }

    function isConfirmOpen() {
        return Boolean(_dom && !_dom.confirmBar.hidden);
    }

    function resetBuilder() {
        _builder.classId = "Fighter";
        _builder.stats = ModulusD20.rollStats("Fighter");
        _builder.roster = [];
        if (_dom) {
            _dom.builderName.value = "";
            _renderBuilder();
        }
    }

    function render(state, uiState) {
        if (!_dom || !state) { return; }

        var isTitle = (state.mode === "title");
        _dom.viewTitle.hidden = !isTitle;
        _dom.viewPlay.hidden = isTitle;
        _dom.goldPill.hidden = isTitle;
        _dom.btnTitle.hidden = isTitle;
        _dom.btnNew.hidden = isTitle;

        if (isTitle) {
            _dom.locationPill.textContent = "Vault of Modulus";
            _dom.titleMenu.hidden = Boolean(uiState.builderOpen);
            _dom.partyBuilder.hidden = !uiState.builderOpen;
            _dom.btnContinue.hidden = !state.hasSave;
            _dom.btnQuickstart.classList.toggle("btn-primary", !state.hasSave);
            _dom.btnQuickstart.classList.toggle("btn-secondary", Boolean(state.hasSave));
            ModulusRenderer.renderViewport(_dom.titleCanvas, state);
            if (uiState.builderOpen) {
                _renderBuilder();
            }
            return;
        }

        _dom.goldPill.textContent = state.gold + " g";
        if (state.mode === "town") {
            _dom.locationPill.textContent = "The Bastion";
        } else if (state.mode === "combat") {
            _dom.locationPill.textContent = state.floorInfo.code + " · Combat";
        } else if (state.mode === "camp") {
            _dom.locationPill.textContent = state.floorInfo.code + " · Camp";
        } else if (state.mode === "victory") {
            _dom.locationPill.textContent = "Victory";
        } else if (state.mode === "defeat") {
            _dom.locationPill.textContent = "Defeat";
        } else {
            _dom.locationPill.textContent = state.floorInfo.code + ": " + state.floorInfo.name;
        }

        var inDungeonView = (state.mode === "explore" || state.mode === "combat" || state.mode === "camp");
        _dom.viewportCanvas.hidden = !inDungeonView;
        _dom.viewportCanvas.classList.toggle("is-combat", state.mode === "combat");
        _dom.townPanel.hidden = (state.mode !== "town");
        _dom.victoryPanel.hidden = (state.mode !== "victory");
        _dom.defeatPanel.hidden = (state.mode !== "defeat");

        _dom.controlsExplore.hidden = (state.mode !== "explore");
        _dom.controlsCamp.hidden = (state.mode !== "camp");
        _dom.controlsCombat.hidden = (state.mode !== "combat");
        _dom.controlsTown.hidden = (state.mode !== "town");
        _dom.actionCard.hidden = (state.mode === "victory" || state.mode === "defeat");

        _dom.mapCard.hidden = !inDungeonView;
        _dom.townGuideCard.hidden = inDungeonView;

        if (inDungeonView) {
            ModulusRenderer.renderViewport(_dom.viewportCanvas, state);
            ModulusRenderer.renderAutomap(_dom.automapCanvas, state);
            _dom.mapTitle.textContent = state.floorInfo.code + " Map";
            _dom.mapCoords.textContent = "(" + state.x + ", " + state.y + ") " + ModulusData.DIRS[state.dir].short;
        }

        if (state.mode === "town") {
            _renderTown(state);
        } else if (state.mode === "explore") {
            _renderExploreControls(state);
        } else if (state.mode === "camp") {
            _renderCampControls(state, uiState);
        } else if (state.mode === "combat") {
            _renderCombatControls(state, uiState);
        } else if (state.mode === "victory") {
            _renderOutcomeStats(_dom.victoryStats, state);
        } else if (state.mode === "defeat") {
            _renderOutcomeStats(_dom.defeatStats, state);
        }

        _renderParty(state, uiState);
        _renderPack(state);
        _renderLog(state);
    }

    function getViewportCanvas() {
        return _dom ? _dom.viewportCanvas : null;
    }

    function init(callbacks) {
        if (typeof document === "undefined") {
            return false;
        }
        var root = _byId("view-title");
        if (!root) {
            return false;
        }
        _cb = callbacks || {};
        _dom = {
            locationPill: _byId("location-pill"),
            goldPill: _byId("gold-pill"),
            btnTitle: _byId("btn-title"),
            btnNew: _byId("btn-new"),
            confirmBar: _byId("confirm-bar"),
            confirmText: _byId("confirm-text"),
            confirmApply: _byId("confirm-apply"),
            confirmCancel: _byId("confirm-cancel"),
            viewTitle: root,
            titleMenu: _byId("title-menu"),
            titleCanvas: _byId("title-canvas"),
            btnContinue: _byId("btn-continue"),
            btnQuickstart: _byId("btn-quickstart"),
            btnBuildParty: _byId("btn-build-party"),
            partyBuilder: _byId("party-builder"),
            btnBuilderPreset: _byId("btn-builder-preset"),
            btnBuilderBack: _byId("btn-builder-back"),
            builderName: _byId("builder-name"),
            builderClasses: _byId("builder-classes"),
            builderBlurb: _byId("builder-blurb"),
            btnBuilderRoll: _byId("btn-builder-roll"),
            builderStats: _byId("builder-stats"),
            builderPreview: _byId("builder-preview"),
            btnBuilderAdd: _byId("btn-builder-add"),
            builderCount: _byId("builder-count"),
            builderRosterList: _byId("builder-roster-list"),
            btnBuilderStart: _byId("btn-builder-start"),
            viewPlay: _byId("view-play"),
            viewportCanvas: _byId("viewport-canvas"),
            townPanel: _byId("town-panel"),
            townFloors: _byId("town-floors"),
            btnInn: _byId("btn-inn"),
            innMeta: _byId("inn-meta"),
            btnShrine: _byId("btn-shrine"),
            shrineMeta: _byId("shrine-meta"),
            townShop: _byId("town-shop"),
            victoryPanel: _byId("victory-panel"),
            victoryStats: _byId("victory-stats"),
            btnVictoryContinue: _byId("btn-victory-continue"),
            btnVictoryTown: _byId("btn-victory-town"),
            btnVictoryNew: _byId("btn-victory-new"),
            defeatPanel: _byId("defeat-panel"),
            defeatStats: _byId("defeat-stats"),
            btnRecover: _byId("btn-recover"),
            actionCard: document.querySelector(".action-card"),
            controlsExplore: _byId("controls-explore"),
            btnForward: _byId("btn-forward"),
            btnBack: _byId("btn-back"),
            btnLeft: _byId("btn-left"),
            btnRight: _byId("btn-right"),
            btnInteract: _byId("btn-interact"),
            btnCamp: _byId("btn-camp"),
            exploreStatus: _byId("explore-status"),
            controlsCamp: _byId("controls-camp"),
            btnCampClose: _byId("btn-camp-close"),
            campActions: _byId("camp-actions"),
            campTargets: _byId("camp-targets"),
            controlsCombat: _byId("controls-combat"),
            combatTurnLabel: _byId("combat-turn-label"),
            combatTargetHint: _byId("combat-target-hint"),
            btnAttack: _byId("btn-attack"),
            btnSkill: _byId("btn-skill"),
            btnDefend: _byId("btn-defend"),
            btnItem: _byId("btn-item"),
            btnFlee: _byId("btn-flee"),
            combatSubpicker: _byId("combat-subpicker"),
            controlsTown: _byId("controls-town"),
            recruitNote: _byId("recruit-note"),
            recruitForm: _byId("recruit-form"),
            recruitName: _byId("recruit-name"),
            recruitClass: _byId("recruit-class"),
            btnRecruitRoll: _byId("btn-recruit-roll"),
            btnRecruitAdd: _byId("btn-recruit-add"),
            recruitStats: _byId("recruit-stats"),
            adventureLog: _byId("adventure-log"),
            partyList: _byId("party-list"),
            mapCard: _byId("map-card"),
            mapTitle: _byId("map-title"),
            mapCoords: _byId("map-coords"),
            automapCanvas: _byId("automap-canvas"),
            townGuideCard: _byId("town-guide-card"),
            townProgressList: _byId("town-progress-list"),
            packPills: _byId("pack-pills")
        };

        _builder.stats = ModulusD20.rollStats(_builder.classId);
        _recruit.stats = ModulusD20.rollStats(_recruit.classId);

        // Header & confirm bar
        _dom.confirmApply.addEventListener("click", function () {
            var fn = _pendingConfirm;
            hideConfirm();
            if (fn) { fn(); }
        });
        _dom.confirmCancel.addEventListener("click", hideConfirm);
        _dom.btnTitle.addEventListener("click", function () {
            if (_cb.onGoTitle) { _cb.onGoTitle(); }
        });
        _dom.btnNew.addEventListener("click", function () {
            if (_cb.onRequestNew) { _cb.onRequestNew(); }
        });

        // Title buttons
        _dom.btnContinue.addEventListener("click", function () {
            if (_cb.onContinue) { _cb.onContinue(); }
        });
        _dom.btnQuickstart.addEventListener("click", function () {
            if (_cb.onQuickStart) { _cb.onQuickStart(); }
        });
        _dom.btnBuildParty.addEventListener("click", function () {
            resetBuilder();
            if (_cb.onOpenBuilder) { _cb.onOpenBuilder(true); }
        });

        // Party builder
        _dom.btnBuilderBack.addEventListener("click", function () {
            if (_cb.onOpenBuilder) { _cb.onOpenBuilder(false); }
        });
        _dom.btnBuilderPreset.addEventListener("click", function () {
            _builder.roster = ModulusD20.PRESET_PARTY.map(function (p) {
                return {
                    name: p.name,
                    classId: p.classId,
                    stats: Object.assign({}, p.stats)
                };
            });
            _renderBuilder();
        });
        _dom.btnBuilderRoll.addEventListener("click", function () {
            _builder.stats = ModulusD20.rollStats(_builder.classId);
            _renderBuilder();
        });
        _dom.btnBuilderAdd.addEventListener("click", function () {
            if (_builder.roster.length >= ModulusD20.MAX_PARTY_SIZE) { return; }
            var fallback = _builder.classId + " " + (_builder.roster.length + 1);
            var cleanName = ModulusD20.sanitizeName(_dom.builderName.value, fallback);
            _builder.roster.push({
                name: cleanName,
                classId: _builder.classId,
                stats: Object.assign({}, _builder.stats)
            });
            _dom.builderName.value = "";
            // Cycle to next unpicked class for convenience
            var nextIdx = _builder.roster.length % ModulusD20.CLASS_ORDER.length;
            _builder.classId = ModulusD20.CLASS_ORDER[nextIdx];
            _builder.stats = ModulusD20.rollStats(_builder.classId);
            _renderBuilder();
        });
        _dom.btnBuilderStart.addEventListener("click", function () {
            if (_builder.roster.length < ModulusD20.MIN_PARTY_SIZE) { return; }
            if (_cb.onStartCustom) { _cb.onStartCustom(_builder.roster.slice()); }
        });

        // Town services & recruitment
        _dom.btnInn.addEventListener("click", function () {
            if (_cb.onRestInn) { _cb.onRestInn(); }
        });
        _dom.btnShrine.addEventListener("click", function () {
            if (_cb.onVisitShrine) { _cb.onVisitShrine(); }
        });
        _dom.recruitClass.addEventListener("change", function () {
            var val = _dom.recruitClass.value;
            if (ModulusD20.hasClass(val)) {
                _recruit.classId = val;
                _recruit.stats = ModulusD20.rollStats(val);
                _dom.recruitStats.textContent = _formatStatLine(_recruit.classId, _recruit.stats);
            }
        });
        _dom.btnRecruitRoll.addEventListener("click", function () {
            _recruit.stats = ModulusD20.rollStats(_recruit.classId);
            _dom.recruitStats.textContent = _formatStatLine(_recruit.classId, _recruit.stats);
        });
        _dom.btnRecruitAdd.addEventListener("click", function () {
            if (!_cb.onAddHero) { return; }
            var name = ModulusD20.sanitizeName(_dom.recruitName.value, _recruit.classId);
            _cb.onAddHero({
                name: name,
                classId: _recruit.classId,
                stats: Object.assign({}, _recruit.stats)
            });
            _dom.recruitName.value = "";
            _recruit.stats = ModulusD20.rollStats(_recruit.classId);
        });

        // Outcomes
        _dom.btnVictoryContinue.addEventListener("click", function () {
            if (_cb.onVictoryContinue) { _cb.onVictoryContinue(); }
        });
        _dom.btnVictoryTown.addEventListener("click", function () {
            if (_cb.onReturnTown) { _cb.onReturnTown(); }
        });
        _dom.btnVictoryNew.addEventListener("click", function () {
            if (_cb.onRequestNew) { _cb.onRequestNew(); }
        });
        _dom.btnRecover.addEventListener("click", function () {
            if (_cb.onRecover) { _cb.onRecover(); }
        });

        // Explore & Camp
        _dom.btnForward.addEventListener("click", function () { if (_cb.onMoveForward) { _cb.onMoveForward(); } });
        _dom.btnBack.addEventListener("click", function () { if (_cb.onMoveBack) { _cb.onMoveBack(); } });
        _dom.btnLeft.addEventListener("click", function () { if (_cb.onTurnLeft) { _cb.onTurnLeft(); } });
        _dom.btnRight.addEventListener("click", function () { if (_cb.onTurnRight) { _cb.onTurnRight(); } });
        _dom.btnInteract.addEventListener("click", function () { if (_cb.onInteract) { _cb.onInteract(); } });
        _dom.btnCamp.addEventListener("click", function () { if (_cb.onToggleCamp) { _cb.onToggleCamp(); } });
        _dom.btnCampClose.addEventListener("click", function () { if (_cb.onToggleCamp) { _cb.onToggleCamp(); } });

        // Combat
        _dom.btnAttack.addEventListener("click", function () { if (_cb.onAttack) { _cb.onAttack(); } });
        _dom.btnSkill.addEventListener("click", function () { if (_cb.onToggleCombatMenu) { _cb.onToggleCombatMenu("skill"); } });
        _dom.btnDefend.addEventListener("click", function () { if (_cb.onDefend) { _cb.onDefend(); } });
        _dom.btnItem.addEventListener("click", function () { if (_cb.onToggleCombatMenu) { _cb.onToggleCombatMenu("item"); } });
        _dom.btnFlee.addEventListener("click", function () { if (_cb.onFlee) { _cb.onFlee(); } });

        // Click enemy on viewport canvas to retarget
        _dom.viewportCanvas.addEventListener("click", function (evt) {
            if (_cb.onViewportClick) { _cb.onViewportClick(evt.clientX, evt.clientY); }
        });

        return true;
    }

    return {
        init: init,
        render: render,
        showConfirm: showConfirm,
        hideConfirm: hideConfirm,
        isConfirmOpen: isConfirmOpen,
        resetBuilder: resetBuilder,
        getViewportCanvas: getViewportCanvas
    };
})();
