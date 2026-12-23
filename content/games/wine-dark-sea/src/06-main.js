/*
 * The Wine-Dark Sea -- bootstrap, input bindings, and animation loop.
 */
(function () {
    "use strict";

    var _uiState = {
        builderOpen: false,
        portTab: "market",
        campPending: null
    };

    var _keys = {
        left: false,
        right: false,
        forward: false,
        back: false
    };

    var _lastDay = -1;
    var _lastLogTop = "";
    var _phaserMounted = false;

    function _clearSubmenus() {
        _uiState.campPending = null;
    }

    function _ensurePhaser() {
        if (_phaserMounted) { return; }
        var stage = WineDarkUI.getSeaStage();
        if (!stage || stage.hidden) { return; }
        _phaserMounted = WineDarkRenderer.mountPhaser(stage, {
            onSeaClick: function (wx, wy) {
                WineDarkEngine.setWaypoint(wx, wy);
            },
            onTick: function (dt) {
                var snap = WineDarkEngine.getSnapshot();
                if (!snap || snap.mode !== "sea") { return; }
                WineDarkEngine.tickSea(dt, _keys);
                var nextSnap = WineDarkEngine.getSnapshot();
                WineDarkRenderer.syncSnapshot(nextSnap);
                if (nextSnap.mode !== "sea") {
                    _renderAll();
                } else {
                    WineDarkUI.updateSeaHud(nextSnap);
                    var topLog = (nextSnap.log && nextSnap.log[0]) ? nextSnap.log[0].text : "";
                    if (nextSnap.day !== _lastDay || topLog !== _lastLogTop) {
                        _renderAll();
                    }
                }
            }
        });
    }

    function _renderAll() {
        var snap = WineDarkEngine.getSnapshot();
        if (!snap) { return; }
        WineDarkUI.render(snap, _uiState);
        WineDarkRenderer.syncSnapshot(snap);
        if (snap.mode === "sea") {
            _ensurePhaser();
            WineDarkRenderer.refreshScale();
        }
        _lastDay = snap.day || -1;
        _lastLogTop = (snap.log && snap.log[0]) ? snap.log[0].text : "";
    }

    function _tickTitle(now) {
        var snap = WineDarkEngine.getSnapshot();
        if (snap && snap.mode === "title" && !_uiState.builderOpen) {
            WineDarkRenderer.renderTitleHero(WineDarkUI.getTitleCanvas(), now);
        }
        window.requestAnimationFrame(_tickTitle);
    }

    function _isTypingTarget(ev) {
        var el = ev.target;
        if (!el) { return false; }
        var tag = el.tagName;
        return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    }

    function _onKeyDown(ev) {
        if (_isTypingTarget(ev)) { return; }
        var key = ev.key;
        var lower = key.toLowerCase();
        var snap = WineDarkEngine.getSnapshot();
        if (!snap || snap.mode === "title") { return; }

        if (lower === "a" || key === "ArrowLeft") { _keys.left = true; if (snap.mode === "sea") { ev.preventDefault(); } }
        if (lower === "d" || key === "ArrowRight") { _keys.right = true; if (snap.mode === "sea") { ev.preventDefault(); } }
        if (lower === "w" || key === "ArrowUp") { _keys.forward = true; if (snap.mode === "sea") { ev.preventDefault(); } }
        if (lower === "s" || key === "ArrowDown") { _keys.back = true; if (snap.mode === "sea") { ev.preventDefault(); } }

        if (lower === "e" || key === " ") {
            if (snap.mode === "port") {
                ev.preventDefault();
                WineDarkEngine.setSail();
                _renderAll();
            } else if (snap.mode === "sea") {
                ev.preventDefault();
                if (snap.nearestPort && snap.nearestPort.canDock) {
                    WineDarkEngine.dockAtNearestPort();
                    _renderAll();
                } else if (snap.nearbyShip) {
                    WineDarkEngine.hailNearbyShip();
                    _renderAll();
                }
            }
        } else if (lower === "c") {
            ev.preventDefault();
            _clearSubmenus();
            WineDarkEngine.toggleCamp();
            _renderAll();
        } else if (key === "Escape") {
            if (snap.mode === "camp") {
                ev.preventDefault();
                _clearSubmenus();
                WineDarkEngine.toggleCamp();
                _renderAll();
            }
        }
    }

    function _onKeyUp(ev) {
        var key = ev.key;
        var lower = key.toLowerCase();
        if (lower === "a" || key === "ArrowLeft") { _keys.left = false; }
        if (lower === "d" || key === "ArrowRight") { _keys.right = false; }
        if (lower === "w" || key === "ArrowUp") { _keys.forward = false; }
        if (lower === "s" || key === "ArrowDown") { _keys.back = false; }
    }

    function _boot() {
        var ok = WineDarkUI.init({
            onShowTitle: function () {
                _clearSubmenus();
                _uiState.builderOpen = false;
                WineDarkEngine.showTitle();
                _renderAll();
            },
            onConfirmNewGame: function () {
                _clearSubmenus();
                _uiState.builderOpen = false;
                WineDarkEngine.clearSave();
                WineDarkEngine.showTitle();
                _renderAll();
            },
            onContinue: function () {
                _clearSubmenus();
                if (WineDarkEngine.loadSavedGame()) {
                    _renderAll();
                }
            },
            onQuickStart: function () {
                _clearSubmenus();
                _uiState.builderOpen = false;
                _uiState.portTab = "market";
                WineDarkEngine.startQuickGame();
                _renderAll();
            },
            onOpenBuilder: function (open) {
                _uiState.builderOpen = Boolean(open);
                _renderAll();
            },
            onStartCustom: function (specs) {
                _clearSubmenus();
                _uiState.builderOpen = false;
                _uiState.portTab = "market";
                WineDarkEngine.startCustomGame(specs);
                _renderAll();
            },
            onSelectPortTab: function (tab) {
                _uiState.portTab = tab || "market";
                _renderAll();
            },
            onBuyCommodity: function (cid, qty) {
                WineDarkEngine.buyCommodity(cid, qty);
                _renderAll();
            },
            onSellCommodity: function (cid, qty) {
                WineDarkEngine.sellCommodity(cid, qty);
                _renderAll();
            },
            onBuyProvisions: function (days) {
                WineDarkEngine.buyProvisions(days);
                _renderAll();
            },
            onBuyItem: function (iid) {
                WineDarkEngine.buyItem(iid);
                _renderAll();
            },
            onRepairShip: function () {
                WineDarkEngine.repairShip();
                _renderAll();
            },
            onBuyShip: function (sid) {
                WineDarkEngine.buyShip(sid);
                _renderAll();
            },
            onBuyWeapon: function (wid) {
                WineDarkEngine.buyShipWeapon(wid);
                _renderAll();
            },
            onRemoveWeapon: function (wid) {
                WineDarkEngine.removeShipWeapon(wid);
                _renderAll();
            },
            onRestTavern: function () {
                WineDarkEngine.restAtTavern();
                _renderAll();
            },
            onVisitTemple: function () {
                WineDarkEngine.visitTemple();
                _renderAll();
            },
            onHireCrew: function (n) {
                WineDarkEngine.hireCrew(n);
                _renderAll();
            },
            onDismissCrew: function (n) {
                WineDarkEngine.dismissCrew(n);
                _renderAll();
            },
            onAddOfficer: function (spec) {
                WineDarkEngine.addOfficer(spec);
                _renderAll();
            },
            onRemoveOfficer: function (idx) {
                WineDarkEngine.removeOfficer(idx);
                _renderAll();
            },
            onSwapParty: function (a, b) {
                WineDarkEngine.swapPartyMembers(a, b);
                _renderAll();
            },
            onAcceptContract: function (cid) {
                WineDarkEngine.acceptContract(cid);
                _renderAll();
            },
            onAbandonContract: function () {
                WineDarkEngine.abandonContract();
                _renderAll();
            },
            onCompleteContract: function () {
                WineDarkEngine.completeActiveContract();
                _renderAll();
            },
            onSetSail: function () {
                _clearSubmenus();
                WineDarkEngine.setSail();
                _renderAll();
            },
            onDock: function () {
                _clearSubmenus();
                WineDarkEngine.dockAtNearestPort();
                _renderAll();
            },
            onHail: function () {
                WineDarkEngine.hailNearbyShip();
                _renderAll();
            },
            onSeaClick: function (wx, wy) {
                WineDarkEngine.setWaypoint(wx, wy);
            },
            onToggleCamp: function () {
                _clearSubmenus();
                WineDarkEngine.toggleCamp();
                _renderAll();
            },
            onCampPickSpell: function (casterIdx, spellId) {
                var sp = WineDarkD20.SPELLS[spellId];
                if (!sp) { return; }
                if (sp.target === "allAllies") {
                    _clearSubmenus();
                    WineDarkEngine.castOutOfCombatSpell(casterIdx, spellId);
                } else {
                    _uiState.campPending = { kind: "spell", casterIdx: casterIdx, spellId: spellId };
                }
                _renderAll();
            },
            onCampPickItem: function (itemId) {
                _uiState.campPending = { kind: "item", itemId: itemId };
                _renderAll();
            },
            onCampApplyTarget: function (targetIdx) {
                var p = _uiState.campPending;
                if (!p) { return; }
                _clearSubmenus();
                if (p.kind === "spell") {
                    WineDarkEngine.castOutOfCombatSpell(p.casterIdx, p.spellId, targetIdx);
                } else {
                    WineDarkEngine.useSupplyItem(p.itemId, targetIdx);
                }
                _renderAll();
            }
        });

        if (!ok) { return; }
        window.addEventListener("keydown", _onKeyDown);
        window.addEventListener("keyup", _onKeyUp);
        window.addEventListener("blur", function () {
            _keys.left = _keys.right = _keys.forward = _keys.back = false;
        });

        WineDarkEngine.init();
        _renderAll();
        window.requestAnimationFrame(_tickTitle);
    }

    if (typeof document !== "undefined" && typeof window !== "undefined") {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", _boot);
        } else {
            _boot();
        }
    }
})();
