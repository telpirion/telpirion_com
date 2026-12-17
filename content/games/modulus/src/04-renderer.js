/*
 * Modulus -- HTML5 Canvas first-person perspective corridor renderer,
 * combat portrait overlay, and 10x10 automap renderer.
 */
var ModulusRenderer = (function () {
    "use strict";

    var VIEW_W = 520;
    var VIEW_H = 300;
    var MAX_DEPTH = 4;
    var SCALES = [1.0, 0.62, 0.39, 0.245, 0.15, 0.09];
    var HORIZON_Y = VIEW_H * 0.48;

    var _imageCache = {};
    var _onImageLoad = null;
    var _enemyHitboxes = [];
    var _hitFlash = {}; // enemyIndex -> timestamp until flash ends
    var _bumpUntil = 0;

    function _rectAt(depth) {
        var s = SCALES[depth];
        var w = VIEW_W * s;
        var h = VIEW_H * s;
        var x0 = (VIEW_W - w) * 0.5;
        var y0 = HORIZON_Y - h * 0.48;
        return { x0: x0, y0: y0, x1: x0 + w, y1: y0 + h, w: w, h: h };
    }

    var RECTS = [];
    for (var d = 0; d < SCALES.length; d++) {
        RECTS.push(_rectAt(d));
    }

    function _lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function _lerpRect(r1, r2, t) {
        return {
            x0: _lerp(r1.x0, r2.x0, t),
            y0: _lerp(r1.y0, r2.y0, t),
            x1: _lerp(r1.x1, r2.x1, t),
            y1: _lerp(r1.y1, r2.y1, t)
        };
    }

    function _shade(rgb, factor) {
        var r = Math.max(0, Math.min(255, Math.round(rgb[0] * factor)));
        var g = Math.max(0, Math.min(255, Math.round(rgb[1] * factor)));
        var b = Math.max(0, Math.min(255, Math.round(rgb[2] * factor)));
        return "rgb(" + r + "," + g + "," + b + ")";
    }

    function _hash(a, b, c) {
        var h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
    }

    function setOnImageLoad(cb) {
        _onImageLoad = cb;
    }

    function preloadPortraits() {
        if (typeof Image === "undefined") {
            return;
        }
        var keys = Object.keys(ModulusData.MONSTERS);
        for (var i = 0; i < keys.length; i++) {
            var src = ModulusData.MONSTERS[keys[i]].image;
            if (src && !Object.prototype.hasOwnProperty.call(_imageCache, src)) {
                var img = new Image();
                img.onload = function () {
                    if (_onImageLoad) { _onImageLoad(); }
                };
                img.src = src;
                _imageCache[src] = img;
            }
        }
    }

    function triggerEffects(effects) {
        var now = Date.now();
        var needsRedraw = false;
        for (var i = 0; i < effects.length; i++) {
            var ef = effects[i];
            if (ef.type === "enemyHit") {
                _hitFlash[ef.index] = now + 220;
                needsRedraw = true;
            } else if (ef.type === "bump") {
                _bumpUntil = now + 130;
                needsRedraw = true;
            }
        }
        return needsRedraw;
    }

    function hasActiveEffects() {
        var now = Date.now();
        if (_bumpUntil > now) { return true; }
        var keys = Object.keys(_hitFlash);
        for (var i = 0; i < keys.length; i++) {
            if (_hitFlash[keys[i]] > now) { return true; }
        }
        return false;
    }

    function _drawQuad(ctx, x0, y0, x1, y1, x2, y2, x3, y3, fill, stroke) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }

    function _drawBrickFront(ctx, x0, y0, x1, y1, baseRGB, fog, mortar, seedX, seedY) {
        var w = x1 - x0;
        var h = y1 - y0;
        if (w <= 0.5 || h <= 0.5) { return; }
        ctx.fillStyle = _shade(baseRGB, fog);
        ctx.fillRect(x0, y0, w, h);

        var rows = 4;
        var cols = 4;
        ctx.strokeStyle = mortar;
        ctx.lineWidth = Math.max(0.75, fog * 1.4);

        for (var r = 0; r < rows; r++) {
            var ry0 = y0 + (h * r) / rows;
            var ry1 = y0 + (h * (r + 1)) / rows;
            var offset = (r % 2 === 0) ? 0 : 0.5;
            for (var c = 0; c < cols + 1; c++) {
                var cx0 = x0 + (w * Math.max(0, c - offset)) / cols;
                var cx1 = x0 + (w * Math.min(cols, c + 1 - offset)) / cols;
                if (cx1 <= cx0) { continue; }
                var jitter = 0.92 + _hash(seedX * 11 + c, seedY * 13 + r, 7) * 0.16;
                ctx.fillStyle = _shade(baseRGB, fog * jitter);
                ctx.fillRect(cx0, ry0, cx1 - cx0, ry1 - ry0);
            }
            ctx.beginPath();
            ctx.moveTo(x0, ry0);
            ctx.lineTo(x1, ry0);
            ctx.stroke();
            for (var vc = 1; vc < cols + (offset > 0 ? 1 : 0); vc++) {
                var vx = x0 + (w * (vc - offset)) / cols;
                ctx.beginPath();
                ctx.moveTo(vx, ry0);
                ctx.lineTo(vx, ry1);
                ctx.stroke();
            }
        }
        ctx.strokeRect(x0, y0, w, h);
    }

    function _drawBrickSide(ctx, near, far, isLeft, baseRGB, fog, mortar, seedX, seedY) {
        var nx = isLeft ? near.x0 : near.x1;
        var fx = isLeft ? far.x0 : far.x1;
        _drawQuad(ctx, nx, near.y0, fx, far.y0, fx, far.y1, nx, near.y1, _shade(baseRGB, fog), null);

        var rows = 4;
        var cols = 3;
        ctx.strokeStyle = mortar;
        ctx.lineWidth = Math.max(0.75, fog * 1.4);

        for (var r = 0; r < rows; r++) {
            var rt0 = r / rows;
            var rt1 = (r + 1) / rows;
            var offset = (r % 2 === 0) ? 0 : 0.5;
            for (var c = 0; c < cols; c++) {
                var ct0 = Math.max(0, (c - offset) / cols);
                var ct1 = Math.min(1, (c + 1 - offset) / cols);
                if (ct1 <= ct0) { continue; }
                var jitter = 0.9 + _hash(seedX * 17 + c, seedY * 19 + r, isLeft ? 3 : 5) * 0.18;
                var px0 = _lerp(nx, fx, ct0);
                var px1 = _lerp(nx, fx, ct1);
                var top0 = _lerp(_lerp(near.y0, near.y1, rt0), _lerp(far.y0, far.y1, rt0), ct0);
                var top1 = _lerp(_lerp(near.y0, near.y1, rt0), _lerp(far.y0, far.y1, rt0), ct1);
                var bot0 = _lerp(_lerp(near.y0, near.y1, rt1), _lerp(far.y0, far.y1, rt1), ct0);
                var bot1 = _lerp(_lerp(near.y0, near.y1, rt1), _lerp(far.y0, far.y1, rt1), ct1);
                _drawQuad(ctx, px0, top0, px1, top1, px1, bot1, px0, bot0, _shade(baseRGB, fog * jitter), null);
            }
            ctx.beginPath();
            ctx.moveTo(nx, _lerp(near.y0, near.y1, rt0));
            ctx.lineTo(fx, _lerp(far.y0, far.y1, rt0));
            ctx.stroke();

            for (var vc = 1; vc < cols + (offset > 0 ? 1 : 0); vc++) {
                var vt = (vc - offset) / cols;
                var vx = _lerp(nx, fx, vt);
                var vy0 = _lerp(_lerp(near.y0, near.y1, rt0), _lerp(far.y0, far.y1, rt0), vt);
                var vy1 = _lerp(_lerp(near.y0, near.y1, rt1), _lerp(far.y0, far.y1, rt1), vt);
                ctx.beginPath();
                ctx.moveTo(vx, vy0);
                ctx.lineTo(vx, vy1);
                ctx.stroke();
            }
        }
        // Subtle vertical edge seam
        ctx.beginPath();
        ctx.moveTo(fx, far.y0);
        ctx.lineTo(fx, far.y1);
        ctx.stroke();
    }

    function _drawSideTorch(ctx, near, far, isLeft, fog) {
        if (fog < 0.35) { return; }
        var nx = isLeft ? near.x0 : near.x1;
        var fx = isLeft ? far.x0 : far.x1;
        var tx = _lerp(nx, fx, 0.5);
        var topY = _lerp(near.y0, far.y0, 0.5);
        var botY = _lerp(near.y1, far.y1, 0.5);
        var ty = _lerp(topY, botY, 0.36);
        var h = (botY - topY) * 0.14;
        var r = Math.max(2, h * 0.32);

        // Soft glow halo
        var grad = ctx.createRadialGradient(tx, ty - h * 0.3, 1, tx, ty - h * 0.3, r * 5.2);
        grad.addColorStop(0, "rgba(255, 200, 100, " + (0.42 * fog).toFixed(2) + ")");
        grad.addColorStop(1, "rgba(255, 140, 40, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(tx, ty - h * 0.3, r * 5.2, 0, Math.PI * 2);
        ctx.fill();

        // Iron sconce & wood handle
        ctx.fillStyle = "#2b241d";
        ctx.fillRect(tx - r * 0.35, ty, r * 0.7, h);
        // Flame
        ctx.fillStyle = "#ffae34";
        ctx.beginPath();
        ctx.moveTo(tx - r * 0.8, ty);
        ctx.quadraticCurveTo(tx, ty - r * 2.4, tx + r * 0.8, ty);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#fff2a8";
        ctx.beginPath();
        ctx.arc(tx, ty - r * 0.45, r * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }

    function _drawDoorFrame(ctx, rect, fog, trim) {
        var w = rect.x1 - rect.x0;
        var h = rect.y1 - rect.y0;
        var jamb = w * 0.18;
        var topBar = h * 0.14;
        // Stone jambs and lintel
        ctx.fillStyle = _shade([78, 82, 88], fog);
        ctx.fillRect(rect.x0, rect.y0, jamb, h);
        ctx.fillRect(rect.x1 - jamb, rect.y0, jamb, h);
        ctx.fillRect(rect.x0, rect.y0, w, topBar);

        // Dark oak door planks
        var dx = rect.x0 + jamb;
        var dy = rect.y0 + topBar;
        var dw = w - jamb * 2;
        var dh = h - topBar;
        ctx.fillStyle = _shade([108, 68, 38], fog);
        ctx.fillRect(dx, dy, dw, dh);

        // Vertical plank lines
        ctx.strokeStyle = _shade([46, 26, 12], fog);
        ctx.lineWidth = Math.max(1, fog * 1.4);
        for (var p = 1; p < 4; p++) {
            var px = dx + (dw * p) / 4;
            ctx.beginPath();
            ctx.moveTo(px, dy);
            ctx.lineTo(px, dy + dh);
            ctx.stroke();
        }
        // Iron bands
        ctx.fillStyle = _shade([54, 58, 64], fog);
        ctx.fillRect(dx, dy + dh * 0.22, dw, Math.max(2, dh * 0.055));
        ctx.fillRect(dx, dy + dh * 0.72, dw, Math.max(2, dh * 0.055));

        // Brass ring handle
        ctx.strokeStyle = trim;
        ctx.lineWidth = Math.max(1.2, fog * 2);
        ctx.beginPath();
        ctx.arc(dx + dw * 0.78, dy + dh * 0.52, Math.max(2, dw * 0.065), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeRect(dx, dy, dw, dh);
    }

    function _drawStairs(ctx, near, far, isDown, fog) {
        var r = _lerpRect(near, far, 0.48);
        var w = r.x1 - r.x0;
        var h = r.y1 - r.y0;
        var cx = (r.x0 + r.x1) * 0.5;
        if (isDown) {
            var pw = w * 0.54;
            var ph = (near.y1 - far.y1) * 0.72;
            var py = far.y1 + (near.y1 - far.y1) * 0.14;
            ctx.fillStyle = "#0b0d10";
            ctx.fillRect(cx - pw * 0.5, py, pw, ph);
            ctx.strokeStyle = _shade([130, 140, 150], fog);
            ctx.lineWidth = 1.5;
            ctx.strokeRect(cx - pw * 0.5, py, pw, ph);
            for (var s = 0; s < 4; s++) {
                var sy = py + (ph * s) / 4;
                var inset = s * (pw * 0.06);
                ctx.fillStyle = _shade([110, 118, 128], fog * (1 - s * 0.18));
                ctx.fillRect(cx - pw * 0.5 + inset, sy, pw - inset * 2, ph * 0.16);
            }
        } else {
            // Ascending steps rising toward a warm ceiling glow
            var uw = w * 0.48;
            var glowGrad = ctx.createRadialGradient(cx, r.y0 + h * 0.15, 2, cx, r.y0 + h * 0.2, uw);
            glowGrad.addColorStop(0, "rgba(255, 232, 170, " + (0.55 * fog).toFixed(2) + ")");
            glowGrad.addColorStop(1, "rgba(255, 210, 120, 0)");
            ctx.fillStyle = glowGrad;
            ctx.fillRect(cx - uw, r.y0, uw * 2, h * 0.85);
            for (var u = 0; u < 5; u++) {
                var stepW = uw * (1 - u * 0.1);
                var stepH = h * 0.085;
                var sy2 = r.y1 - (u + 1) * stepH * 1.12;
                ctx.fillStyle = _shade([168, 156, 132], fog * (0.75 + u * 0.08));
                ctx.fillRect(cx - stepW * 0.5, sy2, stepW, stepH);
                ctx.strokeStyle = "#2b261e";
                ctx.lineWidth = 1;
                ctx.strokeRect(cx - stepW * 0.5, sy2, stepW, stepH);
            }
        }
    }

    function _drawChest(ctx, near, far, opened, fog) {
        var r = _lerpRect(near, far, 0.55);
        var w = (r.x1 - r.x0) * 0.42;
        var h = (r.y1 - r.y0) * 0.28;
        var cx = (r.x0 + r.x1) * 0.5;
        var by = r.y1;
        if (w < 6) { return; }

        if (!opened) {
            var grad = ctx.createRadialGradient(cx, by - h * 0.5, 2, cx, by - h * 0.5, w * 0.9);
            grad.addColorStop(0, "rgba(255, 210, 90, " + (0.35 * fog).toFixed(2) + ")");
            grad.addColorStop(1, "rgba(255, 210, 90, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, by - h * 0.5, w * 0.9, 0, Math.PI * 2);
            ctx.fill();
        }

        // Base box
        ctx.fillStyle = _shade(opened ? [72, 50, 34] : [132, 82, 40], fog);
        ctx.fillRect(cx - w * 0.5, by - h * 0.65, w, h * 0.65);
        // Lid
        if (opened) {
            ctx.fillStyle = _shade([22, 16, 12], fog);
            ctx.fillRect(cx - w * 0.46, by - h * 0.72, w * 0.92, h * 0.18);
            ctx.fillStyle = _shade([94, 60, 34], fog);
            ctx.fillRect(cx - w * 0.5, by - h * 0.96, w, h * 0.26);
        } else {
            ctx.fillStyle = _shade([156, 98, 48], fog);
            ctx.fillRect(cx - w * 0.52, by - h, w * 1.04, h * 0.38);
            // Gold lock clasp
            ctx.fillStyle = "#f2c14e";
            ctx.fillRect(cx - w * 0.09, by - h * 0.74, w * 0.18, h * 0.22);
        }
        ctx.strokeStyle = _shade([42, 34, 28], fog);
        ctx.lineWidth = Math.max(1, fog * 1.5);
        ctx.strokeRect(cx - w * 0.5, by - h * 0.65, w, h * 0.65);
    }

    function _drawFountain(ctx, near, far, used, fog) {
        var r = _lerpRect(near, far, 0.55);
        var w = (r.x1 - r.x0) * 0.48;
        var h = (r.y1 - r.y0) * 0.3;
        var cx = (r.x0 + r.x1) * 0.5;
        var by = r.y1;
        if (w < 6) { return; }

        if (!used) {
            var grad = ctx.createRadialGradient(cx, by - h * 0.75, 2, cx, by - h * 0.75, w * 0.95);
            grad.addColorStop(0, "rgba(100, 220, 255, " + (0.45 * fog).toFixed(2) + ")");
            grad.addColorStop(1, "rgba(100, 220, 255, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, by - h * 0.75, w * 0.95, 0, Math.PI * 2);
            ctx.fill();
        }
        // Pedestal
        ctx.fillStyle = _shade([118, 126, 134], fog);
        ctx.fillRect(cx - w * 0.2, by - h * 0.55, w * 0.4, h * 0.55);
        // Basin
        ctx.fillStyle = _shade([148, 158, 166], fog);
        ctx.beginPath();
        ctx.ellipse(cx, by - h * 0.62, w * 0.5, h * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
        // Water
        ctx.fillStyle = used ? _shade([58, 66, 72], fog) : _shade([92, 224, 248], Math.max(0.55, fog));
        ctx.beginPath();
        ctx.ellipse(cx, by - h * 0.66, w * 0.38, h * 0.16, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    function _drawBossAltar(ctx, near, far, defeated, fog) {
        var r = _lerpRect(near, far, 0.55);
        var w = (r.x1 - r.x0) * 0.46;
        var h = (r.y1 - r.y0) * 0.52;
        var cx = (r.x0 + r.x1) * 0.5;
        var by = r.y1;
        if (w < 6) { return; }

        // Pedestal
        ctx.fillStyle = _shade([62, 54, 78], fog);
        ctx.fillRect(cx - w * 0.36, by - h * 0.35, w * 0.72, h * 0.35);
        ctx.strokeStyle = "#f56a6a";
        ctx.lineWidth = Math.max(1, fog * 1.5);
        ctx.strokeRect(cx - w * 0.36, by - h * 0.35, w * 0.72, h * 0.35);

        if (!defeated) {
            var cy = by - h * 0.68;
            var rr = Math.max(4, w * 0.22);
            var grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, rr * 3.2);
            grad.addColorStop(0, "rgba(245, 106, 106, 0.7)");
            grad.addColorStop(1, "rgba(160, 60, 220, 0)");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(cx, cy, rr * 3.2, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#f56a6a";
            ctx.beginPath();
            ctx.moveTo(cx, cy - rr * 1.3);
            ctx.lineTo(cx + rr, cy);
            ctx.lineTo(cx, cy + rr * 1.3);
            ctx.lineTo(cx - rr, cy);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#ffe08a";
            ctx.stroke();
        }
    }

    function _renderCorridor(ctx, state) {
        var floorIdx = state.floor || 0;
        var floor = ModulusData.FLOORS[floorIdx];
        var pal = floor.palette;
        var dirInfo = ModulusData.DIRS[state.dir || 0];
        var leftInfo = ModulusData.DIRS[((state.dir || 0) + 3) % 4];
        var rightInfo = ModulusData.DIRS[((state.dir || 0) + 1) % 4];

        // Ceiling & floor gradients
        var ceilGrad = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
        ceilGrad.addColorStop(0, pal.ceilTop);
        ceilGrad.addColorStop(1, pal.ceilBot);
        ctx.fillStyle = ceilGrad;
        ctx.fillRect(0, 0, VIEW_W, HORIZON_Y);

        var floorGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW_H);
        floorGrad.addColorStop(0, pal.floorTop);
        floorGrad.addColorStop(1, pal.floorBot);
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, HORIZON_Y, VIEW_W, VIEW_H - HORIZON_Y);

        // Deep vanishing void
        var deep = RECTS[MAX_DEPTH + 1];
        ctx.fillStyle = "#0a0c0f";
        ctx.fillRect(deep.x0, deep.y0, deep.w, deep.h);

        // Painter's algorithm from farthest depth toward player
        for (var depth = MAX_DEPTH; depth >= 0; depth--) {
            var fx = state.x + dirInfo.dx * depth;
            var fy = state.y + dirInfo.dy * depth;
            var near = RECTS[depth];
            var far = RECTS[depth + 1];
            var fog = Math.max(0.24, 1.0 - depth * 0.19);
            var curTile = ModulusData.getTile(floorIdx, fx, fy);

            // Subtle floor & ceiling cross-seams
            ctx.strokeStyle = "rgba(0,0,0,0.3)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(far.x0, far.y1);
            ctx.lineTo(far.x1, far.y1);
            ctx.moveTo(far.x0, far.y0);
            ctx.lineTo(far.x1, far.y0);
            ctx.stroke();

            // Side-alcove front faces (at depth+1 to the left/right) when side wall is open
            var lx = fx + leftInfo.dx;
            var ly = fy + leftInfo.dy;
            var lTile = ModulusData.getTile(floorIdx, lx, ly);
            if (lTile !== "#") {
                var lAhead = ModulusData.getTile(floorIdx, lx + dirInfo.dx, ly + dirInfo.dy);
                if (lAhead === "#") {
                    _drawBrickFront(ctx, near.x0, far.y0, far.x0, far.y1, pal.wallFront, fog * 0.78, pal.mortar, lx + dirInfo.dx, ly + dirInfo.dy);
                }
            }

            var rx = fx + rightInfo.dx;
            var ry = fy + rightInfo.dy;
            var rTile = ModulusData.getTile(floorIdx, rx, ry);
            if (rTile !== "#") {
                var rAhead = ModulusData.getTile(floorIdx, rx + dirInfo.dx, ry + dirInfo.dy);
                if (rAhead === "#") {
                    _drawBrickFront(ctx, far.x1, far.y0, near.x1, far.y1, pal.wallFront, fog * 0.78, pal.mortar, rx + dirInfo.dx, ry + dirInfo.dy);
                }
            }

            // Left & right side walls
            if (lTile === "#") {
                _drawBrickSide(ctx, near, far, true, pal.wallSide, fog, pal.mortar, lx, ly);
                if (depth > 0 && ((lx * 3 + ly * 5) & 3) === 0) {
                    _drawSideTorch(ctx, near, far, true, fog);
                }
            }
            if (rTile === "#") {
                _drawBrickSide(ctx, near, far, false, pal.wallSide, fog, pal.mortar, rx, ry);
                if (depth > 0 && ((rx * 5 + ry * 3) & 3) === 1) {
                    _drawSideTorch(ctx, near, far, false, fog);
                }
            }

            // Features inside the cell ahead (depth >= 1)
            if (depth >= 1 && curTile !== "#") {
                if (curTile === "S") {
                    _drawStairs(ctx, near, far, true, fog);
                } else if (curTile === "U") {
                    _drawStairs(ctx, near, far, false, fog);
                } else if (curTile === "C") {
                    var ck = ModulusData.chestKey(floorIdx, fx, fy);
                    _drawChest(ctx, near, far, Boolean(state.openedChests && state.openedChests[ck]), fog);
                } else if (curTile === "F") {
                    var fk = ModulusData.chestKey(floorIdx, fx, fy);
                    _drawFountain(ctx, near, far, Boolean(state.usedFountains && state.usedFountains[fk]), fog);
                } else if (curTile === "B") {
                    _drawBossAltar(ctx, near, far, Boolean(state.bossDefeated), fog);
                }
            }

            // Front wall or doorway between depth and depth+1
            var aheadTile = ModulusData.getTile(floorIdx, fx + dirInfo.dx, fy + dirInfo.dy);
            if (curTile === "D" && depth >= 1) {
                var mid = _lerpRect(near, far, 0.5);
                _drawDoorFrame(ctx, mid, fog, pal.trim);
            } else if (aheadTile === "#") {
                _drawBrickFront(ctx, far.x0, far.y0, far.x1, far.y1, pal.wallFront, fog * 0.92, pal.mortar, fx + dirInfo.dx, fy + dirInfo.dy);
            } else if (aheadTile === "D" && depth === 0) {
                _drawDoorFrame(ctx, far, fog * 0.92, pal.trim);
            }
        }

        // Warm torchlight glow + edge vignette
        var glow = ctx.createRadialGradient(VIEW_W * 0.5, HORIZON_Y, 20, VIEW_W * 0.5, HORIZON_Y, VIEW_W * 0.6);
        glow.addColorStop(0, pal.glow);
        glow.addColorStop(1, "rgba(0, 0, 0, 0.42)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        // Bump feedback tint
        if (_bumpUntil > Date.now()) {
            ctx.fillStyle = "rgba(245, 106, 106, 0.18)";
            ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        }
    }

    function _renderCombatOverlay(ctx, state) {
        _enemyHitboxes = [];
        var combat = state.combat;
        if (!combat) { return; }

        ctx.fillStyle = "rgba(10, 12, 16, 0.48)";
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);

        var living = combat.enemies.filter(function (e) { return e.hp > 0; });
        if (living.length === 0) { return; }

        var count = living.length;
        var isBoss = (count === 1 && living[0].boss);
        var size = isBoss ? 174 : (count === 1 ? 150 : (count === 2 ? 132 : 114));
        var gap = (count === 3) ? 20 : 28;
        var totalW = count * size + (count - 1) * gap;
        var startX = Math.round((VIEW_W - totalW) * 0.5);
        var topY = isBoss ? 52 : 66;
        var now = Date.now();

        for (var i = 0; i < count; i++) {
            var enemy = living[i];
            var x = startX + i * (size + gap);
            var y = topY;
            var isTarget = (enemy.index === combat.targetEnemyIdx);
            var flashing = (_hitFlash[enemy.index] && _hitFlash[enemy.index] > now);

            // Drop shadow
            ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
            ctx.fillRect(x + 4, y + 6, size, size);

            // Portrait background
            ctx.fillStyle = "#181c22";
            ctx.fillRect(x, y, size, size);

            // Pixel-art portrait image or clean fallback
            var img = enemy.image ? _imageCache[enemy.image] : null;
            if (img && img.complete && img.naturalWidth > 0) {
                ctx.save();
                ctx.imageSmoothingEnabled = false;
                ctx.drawImage(img, x, y, size, size);
                ctx.restore();
            } else {
                ctx.fillStyle = enemy.accent || "#8c96a0";
                ctx.beginPath();
                ctx.arc(x + size * 0.5, y + size * 0.45, size * 0.24, 0, Math.PI * 2);
                ctx.fill();
            }

            if (flashing) {
                ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
                ctx.fillRect(x, y, size, size);
            }

            // Frame border
            ctx.lineWidth = isTarget ? 3 : 2;
            ctx.strokeStyle = isTarget ? "#f56a6a" : (isBoss ? "#d4a44a" : "#78828a");
            ctx.strokeRect(x - 0.5, y - 0.5, size + 1, size + 1);

            if (isTarget) {
                ctx.lineWidth = 1.5;
                ctx.strokeStyle = "#ffe08a";
                ctx.strokeRect(x - 4, y - 4, size + 8, size + 8);

                // Target chevron above frame
                var cx = x + size * 0.5;
                ctx.fillStyle = "#f56a6a";
                ctx.beginPath();
                ctx.moveTo(cx, y - 8);
                ctx.lineTo(cx - 7, y - 18);
                ctx.lineTo(cx + 7, y - 18);
                ctx.closePath();
                ctx.fill();
            }

            // Name plate & HP bar underneath
            var barY = y + size + 10;
            ctx.fillStyle = "rgba(18, 22, 26, 0.88)";
            ctx.fillRect(x - 2, barY - 2, size + 4, 34);
            ctx.strokeStyle = isTarget ? "#f56a6a" : "#49525a";
            ctx.lineWidth = 1;
            ctx.strokeRect(x - 2, barY - 2, size + 4, 34);

            ctx.fillStyle = "#f5f6f7";
            ctx.font = "700 11px 'Open Sans', sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "top";
            ctx.fillText(enemy.name, x + size * 0.5, barY + 2, size - 4);

            var hpRatio = Math.max(0, Math.min(1, enemy.hp / enemy.maxHP));
            var hpColor = (hpRatio > 0.5) ? "#4caf7d" : (hpRatio > 0.25 ? "#e6a82e" : "#f56a6a");
            ctx.fillStyle = "#2b3238";
            ctx.fillRect(x + 6, barY + 18, size - 12, 8);
            ctx.fillStyle = hpColor;
            ctx.fillRect(x + 6, barY + 18, Math.round((size - 12) * hpRatio), 8);

            _enemyHitboxes.push({
                index: enemy.index,
                x: x - 4,
                y: y - 18,
                w: size + 8,
                h: size + 62
            });
        }
    }

    function _renderHud(ctx, state) {
        var floor = ModulusData.FLOORS[state.floor || 0];
        var dirInfo = ModulusData.DIRS[state.dir || 0];

        ctx.fillStyle = "rgba(16, 20, 24, 0.78)";
        ctx.fillRect(0, 0, VIEW_W, 28);
        ctx.fillStyle = "rgba(245, 106, 106, 0.55)";
        ctx.fillRect(0, 27, VIEW_W, 1);

        ctx.font = "700 11px 'Roboto Slab', Georgia, serif";
        ctx.textBaseline = "middle";

        ctx.fillStyle = "#eef1f3";
        ctx.textAlign = "left";
        ctx.fillText(floor.code + " · " + floor.name, 10, 14);

        // Compass pill
        ctx.fillStyle = "#f56a6a";
        ctx.fillRect(VIEW_W * 0.5 - 16, 5, 32, 18);
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "center";
        ctx.fillText(dirInfo.short, VIEW_W * 0.5, 14);

        ctx.fillStyle = "#c8d0d6";
        ctx.font = "600 11px 'Open Sans', sans-serif";
        ctx.textAlign = "right";
        var rightText = (state.mode === "combat" && state.combat)
            ? ("Round " + state.combat.round)
            : ("(" + state.x + ", " + state.y + ")");
        ctx.fillText(rightText, VIEW_W - 10, 14);
    }

    function renderViewport(canvas, state) {
        if (!canvas || !canvas.getContext || !state) { return; }
        var ctx = canvas.getContext("2d");
        if (!ctx) { return; }
        if (canvas.width !== VIEW_W) { canvas.width = VIEW_W; }
        if (canvas.height !== VIEW_H) { canvas.height = VIEW_H; }

        _enemyHitboxes = [];
        _renderCorridor(ctx, state);
        if (state.mode === "combat") {
            _renderCombatOverlay(ctx, state);
        }
        if (state.mode === "explore" || state.mode === "combat" || state.mode === "camp") {
            _renderHud(ctx, state);
        }
    }

    function renderAutomap(canvas, state) {
        if (!canvas || !canvas.getContext || !state) { return; }
        var ctx = canvas.getContext("2d");
        if (!ctx) { return; }
        var size = 180;
        var cell = size / ModulusData.GRID_SIZE;
        if (canvas.width !== size) { canvas.width = size; }
        if (canvas.height !== size) { canvas.height = size; }

        ctx.fillStyle = "#191e23";
        ctx.fillRect(0, 0, size, size);

        var floorIdx = state.floor || 0;
        var explored = state.explored && state.explored[floorIdx];
        if (!explored) { return; }

        for (var y = 0; y < ModulusData.GRID_SIZE; y++) {
            for (var x = 0; x < ModulusData.GRID_SIZE; x++) {
                if (!explored[y][x]) { continue; }
                var tile = ModulusData.getTile(floorIdx, x, y);
                var px = x * cell;
                var py = y * cell;
                if (tile === "#") {
                    ctx.fillStyle = "#4b555d";
                    ctx.fillRect(px, py, cell, cell);
                    ctx.strokeStyle = "#31383e";
                    ctx.lineWidth = 1;
                    ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
                } else {
                    ctx.fillStyle = "#e3dfd5";
                    ctx.fillRect(px, py, cell, cell);
                    ctx.strokeStyle = "rgba(61, 68, 73, 0.16)";
                    ctx.lineWidth = 0.5;
                    ctx.strokeRect(px, py, cell, cell);

                    var cx = px + cell * 0.5;
                    var cy = py + cell * 0.5;
                    if (tile === "D") {
                        var horiz = (ModulusData.getTile(floorIdx, x - 1, y) === "#" &&
                            ModulusData.getTile(floorIdx, x + 1, y) === "#");
                        ctx.fillStyle = "#b0712e";
                        if (horiz) {
                            ctx.fillRect(px + 2, cy - 2, cell - 4, 4);
                        } else {
                            ctx.fillRect(cx - 2, py + 2, 4, cell - 4);
                        }
                    } else if (tile === "U" || tile === "S") {
                        ctx.fillStyle = (tile === "U") ? "#d49b35" : "#4a78a8";
                        ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
                        ctx.fillStyle = "#ffffff";
                        ctx.font = "700 10px sans-serif";
                        ctx.textAlign = "center";
                        ctx.textBaseline = "middle";
                        ctx.fillText(tile === "U" ? "▲" : "▼", cx, cy + 0.5);
                    } else if (tile === "C") {
                        var opened = Boolean(state.openedChests && state.openedChests[ModulusData.chestKey(floorIdx, x, y)]);
                        ctx.fillStyle = opened ? "#9aa3a9" : "#e5a922";
                        ctx.beginPath();
                        ctx.moveTo(cx, py + 4);
                        ctx.lineTo(px + cell - 4, cy);
                        ctx.lineTo(cx, py + cell - 4);
                        ctx.lineTo(px + 4, cy);
                        ctx.closePath();
                        ctx.fill();
                    } else if (tile === "F") {
                        var used = Boolean(state.usedFountains && state.usedFountains[ModulusData.chestKey(floorIdx, x, y)]);
                        ctx.fillStyle = used ? "#8f9aa1" : "#2da8cc";
                        ctx.beginPath();
                        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
                        ctx.fill();
                    } else if (tile === "B") {
                        ctx.fillStyle = state.bossDefeated ? "#8f9aa1" : "#d94343";
                        ctx.beginPath();
                        ctx.moveTo(cx, py + 2);
                        ctx.lineTo(px + cell - 2, cy);
                        ctx.lineTo(cx, py + cell - 2);
                        ctx.lineTo(px + 2, cy);
                        ctx.closePath();
                        ctx.fill();
                    }
                }
            }
        }

        // Player chevron
        var pcx = state.x * cell + cell * 0.5;
        var pcy = state.y * cell + cell * 0.5;
        var angles = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
        ctx.save();
        ctx.translate(pcx, pcy);
        ctx.rotate(angles[state.dir || 0]);
        ctx.fillStyle = "#f56a6a";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-5, -4.5);
        ctx.lineTo(-2.5, 0);
        ctx.lineTo(-5, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    function pickEnemyAt(canvas, clientX, clientY) {
        if (!canvas || _enemyHitboxes.length === 0) { return -1; }
        var rect = canvas.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) { return -1; }
        var sx = ((clientX - rect.left) / rect.width) * VIEW_W;
        var sy = ((clientY - rect.top) / rect.height) * VIEW_H;
        for (var i = 0; i < _enemyHitboxes.length; i++) {
            var b = _enemyHitboxes[i];
            if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) {
                return b.index;
            }
        }
        return -1;
    }

    return {
        VIEW_W: VIEW_W,
        VIEW_H: VIEW_H,
        setOnImageLoad: setOnImageLoad,
        preloadPortraits: preloadPortraits,
        triggerEffects: triggerEffects,
        hasActiveEffects: hasActiveEffects,
        renderViewport: renderViewport,
        renderAutomap: renderAutomap,
        pickEnemyAt: pickEnemyAt
    };
})();
