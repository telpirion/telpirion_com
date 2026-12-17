/*
    Starts the Yahtzy game.
*/
document.addEventListener("DOMContentLoaded", function () {
    "use strict";

    var catRows = document.querySelectorAll(".cat-row");
    for (var i = 0; i < catRows.length; i++) {
        (function (row) {
            row.addEventListener("click", function () {
                ui.clickCategory(row);
            });
            row.addEventListener("dblclick", function () {
                ui.dblClickCategory(row);
            });
        })(catRows[i]);
    }

    // Fallback for any standalone .cat buttons outside a .cat-row container.
    if (catRows.length === 0) {
        var catBtns = document.querySelectorAll(".cat");
        for (var b = 0; b < catBtns.length; b++) {
            (function (btn) {
                btn.addEventListener("click", function () {
                    ui.clickCategory(btn);
                });
            })(catBtns[b]);
        }
    }

    var dieEls = document.querySelectorAll(".dice .die");
    for (var j = 0; j < dieEls.length; j++) {
        (function (el) {
            el.addEventListener("click", function () {
                ui.clickDie(el);
            });
            el.addEventListener("animationend", function () {
                el.classList.remove("rolling");
            });
        })(dieEls[j]);
    }

    var resetBtn = document.getElementById("reset");
    if (resetBtn) {
        resetBtn.addEventListener("click", function () {
            ui.clickReset();
        });
    }

    var playAgainBtn = document.getElementById("play-again");
    if (playAgainBtn) {
        playAgainBtn.addEventListener("click", function () {
            ui.clickReset();
        });
    }

    var enterBtn = document.getElementById("enter");
    if (enterBtn) {
        enterBtn.addEventListener("click", function () {
            ui.clickEnter();
        });
    }

    var rollBtn = document.getElementById("roll");
    if (rollBtn) {
        rollBtn.addEventListener("click", function () {
            ui.clickRoll();
        });
    }

    var oppSelect = document.getElementById("opponent-count");
    if (oppSelect) {
        oppSelect.addEventListener("change", function () {
            ui.changeSettings();
        });
    }

    var diffSelect = document.getElementById("ai-difficulty");
    if (diffSelect) {
        diffSelect.addEventListener("change", function () {
            ui.changeSettings();
        });
    }

    var confirmApply = document.getElementById("confirm-apply");
    if (confirmApply) {
        confirmApply.addEventListener("click", function () {
            ui.confirmSettings();
        });
    }

    var confirmCancel = document.getElementById("confirm-cancel");
    if (confirmCancel) {
        confirmCancel.addEventListener("click", function () {
            ui.cancelSettings();
        });
    }

    document.addEventListener("keydown", function (event) {
        if (event.metaKey || event.ctrlKey || event.altKey) {
            return;
        }
        var target = event.target;
        var tag = (target && target.tagName) ? target.tagName.toLowerCase() : "";
        if (tag === "select" || tag === "input" || tag === "textarea") {
            return;
        }
        if (event.key >= "1" && event.key <= "5") {
            var idx = Number(event.key) - 1;
            var dieEl = document.querySelector('.dice .die[data-die="' + idx + '"]');
            if (dieEl) {
                ui.clickDie(dieEl);
            }
        } else if (event.key === "r" || event.key === "R") {
            ui.clickRoll();
        } else if (event.key === "Enter" && tag !== "button" && tag !== "a") {
            ui.clickEnter();
        }
    });

    ui.init();
});
