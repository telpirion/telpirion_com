/*
 * Client-side filtering and copy-to-clipboard for /skills and /study catalogs.
 * Vanilla JS, zero inline handlers, zero HTML injection.
 */
(function () {
    "use strict";

    function copyText(text, btn) {
        function markCopied() {
            var orig = btn.getAttribute("data-copy-label") || btn.textContent;
            btn.setAttribute("data-copy-label", orig);
            btn.textContent = "Copied!";
            btn.classList.add("is-copied");
            window.setTimeout(function () {
                btn.textContent = orig;
                btn.classList.remove("is-copied");
            }, 1800);
        }

        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            navigator.clipboard.writeText(text).then(markCopied, function () {
                fallbackCopy(text, markCopied);
            });
            return;
        }
        fallbackCopy(text, markCopied);
    }

    function fallbackCopy(text, onSuccess) {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try {
            if (document.execCommand("copy")) {
                onSuccess();
            }
        } catch (err) {
            /* ignore */
        }
        document.body.removeChild(ta);
    }

    function initCopyButtons() {
        var buttons = document.querySelectorAll("[data-copy-text]");
        for (var i = 0; i < buttons.length; i++) {
            (function (btn) {
                btn.addEventListener("click", function () {
                    var text = btn.getAttribute("data-copy-text") || "";
                    if (text) {
                        copyText(text, btn);
                    }
                });
            })(buttons[i]);
        }
    }

    function initFilterRoot(root) {
        var pills = root.querySelectorAll("[data-filter-value]");
        var searchInput = root.querySelector("[data-filter-search]");
        var items = root.querySelectorAll("[data-filter-item]");
        var countEl = root.querySelector("[data-filter-count]");
        var emptyEl = root.querySelector("[data-filter-empty]");
        var activeValue = "all";

        function apply() {
            var q = searchInput ? searchInput.value.trim().toLowerCase() : "";
            var shown = 0;
            for (var i = 0; i < items.length; i++) {
                var item = items[i];
                var cat = (item.getAttribute("data-filter-group") || "").toLowerCase();
                var hay = (item.getAttribute("data-filter-haystack") || "").toLowerCase();
                var matchCat = (activeValue === "all" || cat === activeValue);
                var matchQuery = (!q || hay.indexOf(q) !== -1);
                var visible = matchCat && matchQuery;
                item.hidden = !visible;
                if (visible) {
                    shown++;
                }
            }
            if (countEl) {
                var noun = root.getAttribute("data-filter-noun") || "item";
                var plural = root.getAttribute("data-filter-plural") || (noun + "s");
                countEl.textContent = "Showing " + shown + " of " + items.length + " " + (items.length === 1 ? noun : plural);
            }
            if (emptyEl) {
                emptyEl.hidden = (shown > 0);
            }
        }

        for (var p = 0; p < pills.length; p++) {
            (function (pill) {
                pill.addEventListener("click", function () {
                    activeValue = (pill.getAttribute("data-filter-value") || "all").toLowerCase();
                    for (var j = 0; j < pills.length; j++) {
                        var isActive = pills[j] === pill;
                        pills[j].classList.toggle("is-active", isActive);
                        pills[j].setAttribute("aria-pressed", isActive ? "true" : "false");
                    }
                    apply();
                });
            })(pills[p]);
        }

        if (searchInput) {
            searchInput.addEventListener("input", apply);
        }
        apply();
    }

    function boot() {
        initCopyButtons();
        var roots = document.querySelectorAll("[data-filter-root]");
        for (var i = 0; i < roots.length; i++) {
            initFilterRoot(roots[i]);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }
})();
