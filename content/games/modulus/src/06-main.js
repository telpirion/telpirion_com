/*
 * Modulus -- bootstrap, UI state coordination, effect scheduling, and keyboard controls.
 */
(function () {
    "use strict";

    var _uiState = {
        builderOpen: false,
        combatMenu: null,
        pendingSpell: null,
        pendingItem: null,
        campPending: null,
        heroHitUntil: {}
    };

    var _fxTimer = null;

    function _clearMenus() {
        _uiState.combatMenu = null;
        _uiState.pendingSpell = null;
        _uiState.pendingItem = null;
        _uiState.campPending = null;
    }

    function _hasHeroHitEffects() {
        var now = Date.now();
        var keys = Object.keys(_uiState.heroHitUntil);
        for (var i = 0; i < keys.length; i++) {
            if (_uiState.heroHitUntil[keys[i]] > now) {
                return true;
            }
        }
        return false;
    }

    function _scheduleEffectRedraw() {
        if (_fxTimer !== null) {
            return;
        }
        if (ModulusRenderer.hasActiveEffects() || _hasHeroHitEffects()) {
            _fxTimer = window.setTimeout(function () {
                _fxTimer = null;
                _sync();
            }, 90);
        }
    }

    function _sync() {
        var effects = ModulusEngine.consumeEffects();
        if (effects.length > 0) {
            ModulusRenderer.triggerEffects(effects);
            var now = Date.now();
            for (var i = 0; i < effects.length; i++) {
                if (effects[i].type === "heroHit") {
                    _uiState.heroHitUntil[effects[i].index] = now + 260;
                }
            }
        }
        var state = ModulusEngine.getSnapshot();
        if (state.mode !== "combat") {
            _uiState.combatMenu = null;
            _uiState.pendingSpell = null;
            _uiState.pendingItem = null;
        }
        if (state.mode !== "camp") {
            _uiState.campPending = null;
        }
        ModulusUI.render(state, _uiState);
        _scheduleEffectRedraw();
    }

    function _cycleEnemyTarget() {
        var state = ModulusEngine.getSnapshot();
        if (!state || state.mode !== "combat" || !state.combat) { return; }
        var enemies = state.combat.enemies;
        var living = [];
        for (var i = 0; i < enemies.length; i++) {
            if (enemies[i].hp > 0) { living.push(enemies[i].index); }
        }
        if (living.length <= 1) { return; }
        var pos = living.indexOf(state.combat.targetEnemyIdx);
        var next = living[(pos + 1) % living.length];
        ModulusEngine.setTargetEnemy(next);
        _sync();
    }

    function _toggleCombatMenu(kind) {
        var state = ModulusEngine.getSnapshot();
        if (!state || state.mode !== "combat") { return; }
        if (_uiState.combatMenu === kind) {
            _clearMenus();
        } else {
            _clearMenus();
            _uiState.combatMenu = kind;
        }
        _sync();
    }

    function _isEditableTarget(target) {
        if (!target) { return false; }
        var tag = target.tagName;
        return tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA" || Boolean(target.isContentEditable);
    }

    function _handleKeydown(evt) {
        if (evt.ctrlKey || evt.metaKey || evt.altKey) { return; }
        if (_isEditableTarget(evt.target)) { return; }

        var key = evt.key;
        if (key === "Escape" && ModulusUI.isConfirmOpen()) {
            evt.preventDefault();
            ModulusUI.hideConfirm();
            return;
        }

        var state = ModulusEngine.getSnapshot();
        if (!state) { return; }

        if (state.mode === "explore") {
            if (key === "w" || key === "W" || key === "ArrowUp") {
                evt.preventDefault();
                ModulusEngine.moveForward();
                _sync();
            } else if (key === "s" || key === "S" || key === "ArrowDown") {
                evt.preventDefault();
                ModulusEngine.moveBackward();
                _sync();
            } else if (key === "a" || key === "A" || key === "ArrowLeft") {
                evt.preventDefault();
                ModulusEngine.turnLeft();
                _sync();
            } else if (key === "d" || key === "D" || key === "ArrowRight") {
                evt.preventDefault();
                ModulusEngine.turnRight();
                _sync();
            } else if (key === "e" || key === "E" || key === " ") {
                evt.preventDefault();
                ModulusEngine.interact();
                _sync();
            } else if (key === "c" || key === "C") {
                evt.preventDefault();
                ModulusEngine.toggleCamp();
                _sync();
            }
        } else if (state.mode === "camp") {
            if (key === "Escape" || key === "c" || key === "C") {
                evt.preventDefault();
                if (_uiState.campPending) {
                    _clearMenus();
                } else {
                    ModulusEngine.toggleCamp();
                }
                _sync();
            }
        } else if (state.mode === "combat") {
            if (key === "1") {
                evt.preventDefault();
                _clearMenus();
                ModulusEngine.combatAttack();
                _sync();
            } else if (key === "2") {
                evt.preventDefault();
                _toggleCombatMenu("skill");
            } else if (key === "3") {
                evt.preventDefault();
                _clearMenus();
                ModulusEngine.combatDefend();
                _sync();
            } else if (key === "4") {
                evt.preventDefault();
                _toggleCombatMenu("item");
            } else if (key === "5") {
                evt.preventDefault();
                _clearMenus();
                ModulusEngine.combatFlee();
                _sync();
            } else if (key === "Tab") {
                evt.preventDefault();
                _cycleEnemyTarget();
            } else if (key === "Escape" && _uiState.combatMenu) {
                evt.preventDefault();
                _clearMenus();
                _sync();
            }
        }
    }

    function _boot() {
        var ready = ModulusUI.init({
            onContinue: function () {
                _clearMenus();
                ModulusUI.hideConfirm();
                if (ModulusEngine.loadSavedGame()) {
                    _sync();
                }
            },
            onQuickStart: function () {
                var state = ModulusEngine.getSnapshot();
                function launch() {
                    _clearMenus();
                    _uiState.builderOpen = false;
                    ModulusEngine.startNewGame();
                    _sync();
                }
                if (state && state.hasSave) {
                    ModulusUI.showConfirm("Start a new Quick Start party? This overwrites your saved game.", "Start New", launch);
                } else {
                    launch();
                }
            },
            onOpenBuilder: function (open) {
                ModulusUI.hideConfirm();
                _uiState.builderOpen = Boolean(open);
                _sync();
            },
            onStartCustom: function (roster) {
                var state = ModulusEngine.getSnapshot();
                function launch() {
                    _clearMenus();
                    _uiState.builderOpen = false;
                    ModulusEngine.startNewGame(roster);
                    _sync();
                }
                if (state && state.hasSave) {
                    ModulusUI.showConfirm("Begin with this custom party? This overwrites your saved game.", "Begin", launch);
                } else {
                    launch();
                }
            },
            onGoTitle: function () {
                var state = ModulusEngine.getSnapshot();
                function go() {
                    _clearMenus();
                    _uiState.builderOpen = false;
                    ModulusUI.hideConfirm();
                    ModulusEngine.init();
                    _sync();
                }
                if (state && state.mode === "combat") {
                    ModulusUI.showConfirm("Leave this battle and return to the title screen? Your last exploration checkpoint stays saved.", "Return to Title", go);
                } else {
                    go();
                }
            },
            onRequestNew: function () {
                ModulusUI.showConfirm("Reset your saved game and start fresh on the title screen?", "Reset Save", function () {
                    _clearMenus();
                    _uiState.builderOpen = false;
                    ModulusEngine.clearSave();
                    _sync();
                });
            },
            onEnterDungeon: function (floorIdx) {
                ModulusUI.hideConfirm();
                ModulusEngine.enterDungeon(floorIdx);
                _sync();
            },
            onRestInn: function () {
                ModulusEngine.restAtInn();
                _sync();
            },
            onVisitShrine: function () {
                ModulusEngine.visitShrine();
                _sync();
            },
            onBuyItem: function (itemId) {
                ModulusEngine.buyItem(itemId);
                _sync();
            },
            onAddHero: function (opts) {
                ModulusEngine.addHeroToParty(opts);
                _sync();
            },
            onRemoveHero: function (idx) {
                ModulusEngine.removeHeroFromParty(idx);
                _sync();
            },
            onSwapParty: function (a, b) {
                ModulusEngine.swapPartyMembers(a, b);
                _sync();
            },
            onVictoryContinue: function () {
                ModulusEngine.continueExploring();
                _sync();
            },
            onReturnTown: function () {
                ModulusEngine.returnToTown();
                _sync();
            },
            onRecover: function () {
                ModulusEngine.recoverFromDefeat();
                _sync();
            },
            onMoveForward: function () {
                ModulusEngine.moveForward();
                _sync();
            },
            onMoveBack: function () {
                ModulusEngine.moveBackward();
                _sync();
            },
            onTurnLeft: function () {
                ModulusEngine.turnLeft();
                _sync();
            },
            onTurnRight: function () {
                ModulusEngine.turnRight();
                _sync();
            },
            onInteract: function () {
                ModulusEngine.interact();
                _sync();
            },
            onToggleCamp: function () {
                _clearMenus();
                ModulusEngine.toggleCamp();
                _sync();
            },
            onCampPickSpell: function (casterIdx, spellId) {
                var sp = ModulusD20.SPELLS[spellId];
                if (!sp) { return; }
                if (sp.target === "allAllies") {
                    _clearMenus();
                    ModulusEngine.castSpell(casterIdx, spellId);
                } else {
                    _uiState.campPending = { kind: "spell", casterIdx: casterIdx, spellId: spellId };
                }
                _sync();
            },
            onCampPickItem: function (itemId) {
                _uiState.campPending = { kind: "item", itemId: itemId };
                _sync();
            },
            onCampApplyTarget: function (targetIdx) {
                var p = _uiState.campPending;
                if (!p) { return; }
                _clearMenus();
                if (p.kind === "spell") {
                    ModulusEngine.castSpell(p.casterIdx, p.spellId, targetIdx);
                } else {
                    ModulusEngine.useItem(p.itemId, targetIdx);
                }
                _sync();
            },
            onClearSubmenu: function () {
                _clearMenus();
                _sync();
            },
            onAttack: function () {
                _clearMenus();
                ModulusEngine.combatAttack();
                _sync();
            },
            onDefend: function () {
                _clearMenus();
                ModulusEngine.combatDefend();
                _sync();
            },
            onFlee: function () {
                _clearMenus();
                ModulusEngine.combatFlee();
                _sync();
            },
            onToggleCombatMenu: _toggleCombatMenu,
            onCombatPickSpell: function (spellId) {
                var state = ModulusEngine.getSnapshot();
                if (!state || !state.combat) { return; }
                var sp = ModulusD20.SPELLS[spellId];
                if (!sp) { return; }
                if (sp.target === "ally" || sp.target === "fallen") {
                    _uiState.combatMenu = "ally";
                    _uiState.pendingSpell = { casterIdx: state.combat.activeHeroIdx, spellId: spellId };
                    _uiState.pendingItem = null;
                } else {
                    _clearMenus();
                    ModulusEngine.castSpell(state.combat.activeHeroIdx, spellId);
                }
                _sync();
            },
            onCombatPickItem: function (itemId) {
                var item = ModulusData.ITEMS[itemId];
                if (!item) { return; }
                if (item.target === "none") {
                    _clearMenus();
                    ModulusEngine.useItem(itemId);
                } else {
                    _uiState.combatMenu = "ally";
                    _uiState.pendingItem = itemId;
                    _uiState.pendingSpell = null;
                }
                _sync();
            },
            onCombatApplyAlly: function (targetIdx) {
                if (_uiState.pendingSpell) {
                    var ps = _uiState.pendingSpell;
                    _clearMenus();
                    ModulusEngine.castSpell(ps.casterIdx, ps.spellId, targetIdx);
                } else if (_uiState.pendingItem) {
                    var pi = _uiState.pendingItem;
                    _clearMenus();
                    ModulusEngine.useItem(pi, targetIdx);
                }
                _sync();
            },
            onViewportClick: function (clientX, clientY) {
                var state = ModulusEngine.getSnapshot();
                if (!state || state.mode !== "combat") { return; }
                var canvas = ModulusUI.getViewportCanvas();
                var idx = ModulusRenderer.pickEnemyAt(canvas, clientX, clientY);
                if (idx >= 0) {
                    ModulusEngine.setTargetEnemy(idx);
                    _sync();
                }
            }
        });

        if (!ready) {
            return;
        }

        ModulusRenderer.setOnImageLoad(function () {
            var state = ModulusEngine.getSnapshot();
            if (state && state.mode === "combat") {
                ModulusRenderer.renderViewport(ModulusUI.getViewportCanvas(), state);
            }
        });
        ModulusRenderer.preloadPortraits();

        window.addEventListener("keydown", _handleKeydown);
        ModulusEngine.init();
        _sync();
    }

    if (typeof document !== "undefined" && typeof window !== "undefined") {
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", _boot);
        } else {
            _boot();
        }
    }
})();
