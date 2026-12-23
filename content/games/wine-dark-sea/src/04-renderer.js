/*
 * The Wine-Dark Sea -- Phaser 3 renderer (with lightweight title hero canvas).
 * Uses Phaser 3 (https://phaser.io/, MIT License) to render the Late Bronze Age
 * Mediterranean sea chart, landmass polygons, ports, animated wakes, coastal
 * collision splashes, ambient vessels, and the player's Homeric galley.
 */
var WineDarkRenderer = (function () {
    "use strict";

    var _game = null;
    var _scene = null;
    var _callbacks = {};
    var _latestSnap = null;

    function _hexToInt(hex) {
        if (typeof hex === "number") { return hex; }
        return parseInt(String(hex || "#ffffff").replace("#", ""), 16);
    }

    // Lightweight animated dusk seascape on the Title screen.
    function renderTitleHero(canvas, time) {
        if (!canvas || !canvas.getContext) { return; }
        var ctx = canvas.getContext("2d");
        var w = canvas.width;
        var h = canvas.height;
        var t = (time || 0) * 0.001;

        var sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
        sky.addColorStop(0, "#151126");
        sky.addColorStop(0.55, "#2d1b36");
        sky.addColorStop(1, "#6b323d");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        ctx.fillStyle = "rgba(255, 240, 210, 0.72)";
        var stars = [
            [48, 28, 1.4], [112, 46, 1.1], [176, 22, 1.6], [244, 52, 1.0],
            [318, 30, 1.5], [392, 42, 1.2], [456, 24, 1.4], [520, 48, 1.1],
            [584, 32, 1.6], [82, 74, 1.0], [290, 68, 1.1], [492, 72, 1.3]
        ];
        for (var s = 0; s < stars.length; s++) {
            ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 1.8 + s * 1.3);
            ctx.beginPath();
            ctx.arc(stars[s][0], stars[s][1], stars[s][2], 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        var sunX = w * 0.72;
        var sunY = h * 0.56;
        var sunGrad = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 96);
        sunGrad.addColorStop(0, "rgba(246, 188, 106, 0.92)");
        sunGrad.addColorStop(0.35, "rgba(222, 114, 82, 0.42)");
        sunGrad.addColorStop(1, "rgba(107, 50, 61, 0)");
        ctx.fillStyle = sunGrad;
        ctx.fillRect(sunX - 110, sunY - 110, 220, 140);

        ctx.fillStyle = "#181220";
        ctx.beginPath();
        ctx.moveTo(0, h * 0.62);
        ctx.lineTo(w * 0.14, h * 0.53);
        ctx.lineTo(w * 0.28, h * 0.57);
        ctx.lineTo(w * 0.40, h * 0.62);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(255, 196, 98, 0.88)";
        ctx.beginPath();
        ctx.arc(w * 0.15, h * 0.525, 3.5 + Math.sin(t * 7) * 1.1, 0, Math.PI * 2);
        ctx.fill();

        var sea = ctx.createLinearGradient(0, h * 0.58, 0, h);
        sea.addColorStop(0, "#381c36");
        sea.addColorStop(0.45, "#231936");
        sea.addColorStop(1, "#121528");
        ctx.fillStyle = sea;
        ctx.fillRect(0, h * 0.58, w, h * 0.42);

        for (var wy = 0; wy < 9; wy++) {
            var y = h * 0.61 + wy * 13;
            var offset = Math.sin(t * 1.4 + wy * 0.9) * 14;
            ctx.strokeStyle = wy < 3 ? "rgba(240, 152, 102, 0.24)" : "rgba(176, 136, 188, 0.14)";
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(w * 0.48 + offset, y);
            ctx.lineTo(w * 0.88 + offset * 0.6, y);
            ctx.stroke();
        }

        var bx = w * 0.76;
        var by = h * 0.72 + Math.sin(t * 1.7) * 3;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(Math.sin(t * 1.3) * 0.035);

        ctx.fillStyle = "#110d18";
        ctx.beginPath();
        ctx.moveTo(-66, 0);
        ctx.quadraticCurveTo(-50, 18, 0, 18);
        ctx.quadraticCurveTo(54, 18, 72, -4);
        ctx.quadraticCurveTo(60, 4, 48, 4);
        ctx.lineTo(-48, 4);
        ctx.quadraticCurveTo(-60, 2, -66, 0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#1c1526";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 6);
        ctx.lineTo(0, -64);
        ctx.stroke();

        ctx.fillStyle = "#d9c2a3";
        ctx.beginPath();
        ctx.moveTo(-34, -54);
        ctx.lineTo(36, -54);
        ctx.quadraticCurveTo(46, -28, 30, -10);
        ctx.lineTo(-32, -12);
        ctx.quadraticCurveTo(-22, -32, -34, -54);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#b54444";
        ctx.fillRect(-28, -36, 60, 7);

        ctx.strokeStyle = "rgba(218, 178, 134, 0.55)";
        ctx.lineWidth = 1.4;
        for (var o = -34; o <= 34; o += 11) {
            ctx.beginPath();
            ctx.moveTo(o, 10);
            ctx.lineTo(o - 9, 25 + Math.sin(t * 3.2 + o * 0.1) * 2.5);
            ctx.stroke();
        }
        ctx.restore();
    }

    // ---- Procedural Phaser 3 Textures ----

    function _buildTextures(scene) {
        if (!scene.textures.exists("player-galley")) {
            var g = scene.make.graphics({ x: 0, y: 0, add: false });
            // Pointed black-prowed Homeric galley facing +X, centered at (18, 14)
            g.fillStyle(0x2b1d1a, 1);
            g.lineStyle(1.6, 0xf2c679, 1);
            g.beginPath();
            g.moveTo(31, 14);
            g.lineTo(23, 20);
            g.lineTo(7, 19);
            g.lineTo(4, 14);
            g.lineTo(7, 9);
            g.lineTo(23, 8);
            g.closePath();
            g.fillPath();
            g.strokePath();

            // Square linen sail + coral stripe
            g.fillStyle(0xf7ead4, 1);
            g.fillRect(15, 5, 6, 18);
            g.fillStyle(0xf56a6a, 1);
            g.fillRect(17, 5, 2.2, 18);

            g.generateTexture("player-galley", 36, 28);
            g.destroy();
        }

        if (!scene.textures.exists("merchant-ship")) {
            var gm = scene.make.graphics({ x: 0, y: 0, add: false });
            gm.fillStyle(0x3a2d24, 1);
            gm.lineStyle(1.2, 0xd8c4a2, 1);
            gm.beginPath();
            gm.moveTo(22, 11);
            gm.lineTo(16, 15.5);
            gm.lineTo(5, 14.5);
            gm.lineTo(5, 7.5);
            gm.lineTo(16, 6.5);
            gm.closePath();
            gm.fillPath();
            gm.strokePath();
            gm.fillStyle(0xe8dcc4, 1);
            gm.fillRect(11, 4, 4.5, 14);
            gm.generateTexture("merchant-ship", 26, 22);
            gm.destroy();
        }

        if (!scene.textures.exists("raider-ship")) {
            var gr = scene.make.graphics({ x: 0, y: 0, add: false });
            gr.fillStyle(0x42161d, 1);
            gr.lineStyle(1.2, 0xf56a6a, 1);
            gr.beginPath();
            gr.moveTo(23, 11);
            gr.lineTo(16, 15);
            gr.lineTo(4, 14);
            gr.lineTo(4, 8);
            gr.lineTo(16, 7);
            gr.closePath();
            gr.fillPath();
            gr.strokePath();
            gr.fillStyle(0xc84040, 1);
            gr.fillRect(11, 4, 4.5, 14);
            gr.generateTexture("raider-ship", 26, 22);
            gr.destroy();
        }

        if (!scene.textures.exists("wake-dot")) {
            var gw = scene.make.graphics({ x: 0, y: 0, add: false });
            gw.fillStyle(0xdce6fa, 0.75);
            gw.fillCircle(5, 5, 4);
            gw.generateTexture("wake-dot", 10, 10);
            gw.destroy();
        }

        if (!scene.textures.exists("splash-dot")) {
            var gs = scene.make.graphics({ x: 0, y: 0, add: false });
            gs.fillStyle(0xfff4d6, 0.92);
            gs.fillCircle(5, 5, 3.5);
            gs.generateTexture("splash-dot", 10, 10);
            gs.destroy();
        }
    }

    function _drawStaticSeaChart(scene) {
        var W = WineDarkData.WORLD_W;
        var H = WineDarkData.WORLD_H;

        var bg = scene.add.graphics();
        // Wine-dark layered ocean backdrop
        bg.fillGradientStyle(0x1f1d3a, 0x1a1c36, 0x15162b, 0x121426, 1);
        bg.fillRect(0, 0, W, H);

        // Subtle nautical chart grid
        bg.lineStyle(1, 0xd6ba8a, 0.08);
        for (var gx = 80; gx < W; gx += 80) {
            bg.lineBetween(gx, 0, gx, H);
        }
        for (var gy = 65; gy < H; gy += 65) {
            bg.lineBetween(0, gy, W, gy);
        }

        // Sea watermark
        scene.add.text(440, 412, "THE WINE-DARK SEA", {
            fontFamily: "'Roboto Slab', Georgia, serif",
            fontStyle: "italic",
            fontSize: "15px",
            color: "rgba(224, 200, 166, 0.24)"
        }).setOrigin(0.5);

        // Landmass polygons (rendered directly from WineDarkData.LANDMASSES)
        var landGfx = scene.add.graphics();
        for (var i = 0; i < WineDarkData.LANDMASSES.length; i++) {
            var land = WineDarkData.LANDMASSES[i];
            var pts = [];
            for (var p = 0; p < land.points.length; p++) {
                pts.push({ x: land.points[p][0], y: land.points[p][1] });
            }

            // Shallow coastal surf halo
            landGfx.lineStyle(9, 0x74a8c6, 0.26);
            landGfx.strokePoints(pts, true);

            // Terracotta / parchment landmass fill
            landGfx.fillStyle(0x8f7654, 1);
            landGfx.fillPoints(pts, true);

            // Crisp dark bronze shoreline
            landGfx.lineStyle(2, 0x473726, 1);
            landGfx.strokePoints(pts, true);

            if (land.label && land.labelPos) {
                scene.add.text(land.labelPos.x, land.labelPos.y, land.label.toUpperCase(), {
                    fontFamily: "'Roboto Slab', Georgia, serif",
                    fontSize: "12px",
                    fontStyle: "bold",
                    color: "rgba(255, 246, 226, 0.86)"
                }).setOrigin(0.5);
            }
        }

        // Port markers and labels
        scene._portLabels = {};
        var portGfx = scene.add.graphics();
        for (var pi = 0; pi < WineDarkData.PORT_ORDER.length; pi++) {
            var pid = WineDarkData.PORT_ORDER[pi];
            var port = WineDarkData.PORTS[pid];

            portGfx.fillStyle(_hexToInt(port.color), 1);
            portGfx.lineStyle(2, 0x18141c, 1);
            portGfx.fillCircle(port.x, port.y, 6.5);
            portGfx.strokeCircle(port.x, port.y, 6.5);

            var labelBelow = (pid === "alashiya");
            var labelY = labelBelow ? (port.y + 11) : (port.y - 11);
            var txt = scene.add.text(port.x, labelY, port.name, {
                fontFamily: "'Open Sans', sans-serif",
                fontSize: "12px",
                fontStyle: "bold",
                color: "#f7efe0",
                stroke: "#10121c",
                strokeThickness: 3.5
            }).setOrigin(0.5, labelBelow ? 0 : 1);
            scene._portLabels[pid] = txt;
        }
    }

    function _drawDashedLine(gfx, x1, y1, x2, y2, dashLen, gapLen) {
        var dx = x2 - x1;
        var dy = y2 - y1;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 1) { return; }
        var ux = dx / dist;
        var uy = dy / dist;
        var pos = 0;
        while (pos < dist) {
            var end = Math.min(dist, pos + dashLen);
            gfx.lineBetween(x1 + ux * pos, y1 + uy * pos, x1 + ux * end, y1 + uy * end);
            pos += dashLen + gapLen;
        }
    }

    function _createSeaSceneConfig() {
        return {
            key: "SeaScene",
            create: function () {
                _scene = this;
                _buildTextures(this);
                _drawStaticSeaChart(this);

                // Animated water swell & dynamic overlays
                this.wavesGfx = this.add.graphics();
                this.overlayGfx = this.add.graphics();

                // Phaser 3.60+ particle emitters for foam wake and shore collision splash
                this.wakeEmitter = this.add.particles(0, 0, "wake-dot", {
                    speed: { min: 4, max: 14 },
                    scale: { start: 0.72, end: 0 },
                    alpha: { start: 0.45, end: 0 },
                    lifespan: 480,
                    frequency: -1
                });

                this.splashEmitter = this.add.particles(0, 0, "splash-dot", {
                    speed: { min: 16, max: 48 },
                    scale: { start: 0.9, end: 0.1 },
                    alpha: { start: 0.9, end: 0 },
                    lifespan: 360,
                    frequency: -1
                });

                // Ambient vessel sprites
                this.ambientSprites = {};

                // Player galley sprite + animated oar graphics
                this.oarGfx = this.add.graphics();
                this.playerSprite = this.add.image(192, 266, "player-galley").setDepth(20);
                this.oarGfx.setDepth(19);

                // Bottom-left Compass & Wind Rose HUD
                this.hudGfx = this.add.graphics().setDepth(30);
                var cx = 52;
                var cy = WineDarkData.WORLD_H - 50;
                var cardStyle = { fontFamily: "'Open Sans', sans-serif", fontSize: "9px", fontStyle: "bold", color: "#e8dfc8" };
                this.add.text(cx, cy - 22, "N", cardStyle).setOrigin(0.5).setDepth(31);
                this.add.text(cx, cy + 22, "S", cardStyle).setOrigin(0.5).setDepth(31);
                this.add.text(cx - 22, cy, "W", cardStyle).setOrigin(0.5).setDepth(31);
                this.add.text(cx + 22, cy, "E", cardStyle).setOrigin(0.5).setDepth(31);

                this.windTitle = this.add.text(cx + 38, cy - 11, "", {
                    fontFamily: "'Open Sans', sans-serif",
                    fontSize: "12px",
                    fontStyle: "bold",
                    color: "#f5e9d3",
                    stroke: "#10121c",
                    strokeThickness: 3
                }).setOrigin(0, 0.5).setDepth(31);

                this.windSub = this.add.text(cx + 38, cy + 8, "", {
                    fontFamily: "'Open Sans', sans-serif",
                    fontSize: "11px",
                    color: "#d4dce8",
                    stroke: "#10121c",
                    strokeThickness: 2.5
                }).setOrigin(0, 0.5).setDepth(31);

                this._wakeTimer = 0;
                this._lastSplashTimer = 0;

                // Click/tap anywhere on the Phaser sea chart to set a waypoint or dock
                this.input.on("pointerdown", function (pointer) {
                    if (_callbacks.onSeaClick) {
                        _callbacks.onSeaClick(pointer.x, pointer.y);
                    }
                });
            },

            update: function (time, delta) {
                var dt = Math.min(0.1, (delta || 16) / 1000);
                if (_callbacks.onTick) {
                    _callbacks.onTick(dt);
                }
                var snap = _latestSnap;
                if (!snap || snap.mode !== "sea" || !snap.ship) {
                    return;
                }

                var t = (time || 0) * 0.001;
                var W = WineDarkData.WORLD_W;

                // Gentle scrolling sea-swell ripples
                this.wavesGfx.clear();
                this.wavesGfx.lineStyle(1.2, 0xb6a0ce, 0.14);
                for (var row = 0; row < 8; row++) {
                    for (var col = 0; col < 10; col++) {
                        var wx = (col * 84 + row * 37 + t * 9) % W;
                        var wy = 58 + row * 56;
                        this.wavesGfx.beginPath();
                        this.wavesGfx.arc(wx, wy, 6.5, 0.2 * Math.PI, 0.8 * Math.PI, false);
                        this.wavesGfx.strokePath();
                    }
                }

                // Dynamic overlays: waypoint course, contract beacon, dock range ring, coast splash ring
                this.overlayGfx.clear();

                if (snap.ship.waypoint) {
                    var wp = snap.ship.waypoint;
                    this.overlayGfx.lineStyle(1.6, 0xf2c679, 0.65);
                    _drawDashedLine(this.overlayGfx, snap.ship.x, snap.ship.y, wp.x, wp.y, 7, 6);
                    this.overlayGfx.lineStyle(1.8, 0xf2c679, 0.9);
                    this.overlayGfx.strokeCircle(wp.x, wp.y, 7 + Math.sin(t * 4) * 1.8);
                }

                var targetPortId = snap.activeContract ? snap.activeContract.toPort : null;
                for (var pi = 0; pi < WineDarkData.PORT_ORDER.length; pi++) {
                    var pid = WineDarkData.PORT_ORDER[pi];
                    var port = WineDarkData.PORTS[pid];
                    var isTarget = (pid === targetPortId);
                    var isNear = snap.nearestPort && snap.nearestPort.id === pid && snap.nearestPort.canDock;
                    if (this._portLabels && this._portLabels[pid]) {
                        this._portLabels[pid].setColor(isTarget ? "#ffe082" : "#f7efe0");
                    }
                    if (isTarget) {
                        this.overlayGfx.lineStyle(2.2, 0xf6c85c, 0.88);
                        this.overlayGfx.strokeCircle(port.x, port.y, 13 + Math.sin(t * 4) * 3.5);
                    }
                    if (isNear) {
                        this.overlayGfx.lineStyle(1.8, 0x6ed498, 0.78);
                        this.overlayGfx.strokeCircle(port.x, port.y, 20);
                    }
                }

                // Ambient NPC vessels
                if (snap.ambientShips) {
                    for (var ai = 0; ai < snap.ambientShips.length; ai++) {
                        var av = snap.ambientShips[ai];
                        var sp = this.ambientSprites[av.id];
                        if (!sp) {
                            sp = this.add.image(av.x, av.y, av.kind === "raider" ? "raider-ship" : "merchant-ship").setDepth(15);
                            this.ambientSprites[av.id] = sp;
                        }
                        sp.setPosition(av.x, av.y);
                        sp.setRotation(av.angle);
                    }
                }

                // Player galley + animated oars
                this.playerSprite.setPosition(snap.ship.x, snap.ship.y);
                this.playerSprite.setRotation(snap.ship.angle);

                this.oarGfx.clear();
                this.oarGfx.lineStyle(1.3, 0xe8c492, 0.85);
                var cosA = Math.cos(snap.ship.angle);
                var sinA = Math.sin(snap.ship.angle);
                var oarSwing = Math.sin(t * (snap.ship.speed > 6 ? 11 : 3)) * 2.6;
                for (var ox = -6; ox <= 5; ox += 5.5) {
                    var bx = snap.ship.x + cosA * ox;
                    var by = snap.ship.y + sinA * ox;
                    var pxL = bx - sinA * 5;
                    var pyL = by + cosA * 5;
                    var txL = bx + cosA * (-2.5 + oarSwing) - sinA * 12;
                    var tyL = by + sinA * (-2.5 + oarSwing) + cosA * 12;
                    this.oarGfx.lineBetween(pxL, pyL, txL, tyL);

                    var pxR = bx + sinA * 5;
                    var pyR = by - cosA * 5;
                    var txR = bx + cosA * (-2.5 + oarSwing) + sinA * 12;
                    var tyR = by + sinA * (-2.5 + oarSwing) - cosA * 12;
                    this.oarGfx.lineBetween(pxR, pyR, txR, tyR);
                }

                // Wake foam particles behind stern when underway
                this._wakeTimer += dt;
                if (snap.ship.speed > 10 && this._wakeTimer >= 0.09) {
                    this._wakeTimer = 0;
                    var sternX = snap.ship.x - cosA * 12;
                    var sternY = snap.ship.y - sinA * 12;
                    this.wakeEmitter.emitParticleAt(sternX, sternY);
                }

                // Coastal collision splash particles + ripple ring
                if (snap.ship.coastHit && snap.ship.coastHit.timer > 0) {
                    var alpha = Math.min(1, snap.ship.coastHit.timer / 0.35);
                    this.overlayGfx.lineStyle(2, 0xfff4d6, alpha * 0.85);
                    this.overlayGfx.strokeCircle(snap.ship.coastHit.x, snap.ship.coastHit.y, 6 + (1 - alpha) * 12);
                    if (snap.ship.coastHit.timer > this._lastSplashTimer) {
                        this.splashEmitter.explode(6, snap.ship.coastHit.x, snap.ship.coastHit.y);
                    }
                    this._lastSplashTimer = snap.ship.coastHit.timer;
                } else {
                    this._lastSplashTimer = 0;
                }

                // Compass & Wind Rose HUD
                var cx = 52;
                var cy = WineDarkData.WORLD_H - 50;
                this.hudGfx.clear();
                this.hudGfx.fillStyle(0x10121e, 0.8);
                this.hudGfx.lineStyle(1.6, 0xdab87a, 0.7);
                this.hudGfx.fillCircle(cx, cy, 30);
                this.hudGfx.strokeCircle(cx, cy, 30);

                var wind = snap.wind;
                if (wind && wind.strength > 0.3) {
                    var wCos = Math.cos(wind.angle);
                    var wSin = Math.sin(wind.angle);
                    this.hudGfx.lineStyle(2.4, 0xf2c679, 1);
                    this.hudGfx.lineBetween(cx - wCos * 12, cy - wSin * 12, cx + wCos * 12, cy + wSin * 12);
                    this.hudGfx.fillStyle(0xf2c679, 1);
                    this.hudGfx.fillTriangle(
                        cx + wCos * 16, cy + wSin * 16,
                        cx + wCos * 7 - wSin * 5, cy + wSin * 7 + wCos * 5,
                        cx + wCos * 7 + wSin * 5, cy + wSin * 7 - wCos * 5
                    );
                } else {
                    this.hudGfx.fillStyle(0x88b6d9, 1);
                    this.hudGfx.fillCircle(cx, cy, 5);
                }

                this.windTitle.setText(wind.name + " (" + wind.dir + ")");
                var knots = Math.round((snap.ship.speed || 0) * 0.14);
                this.windSub.setText("Speed: " + knots + " kn · Day " + snap.day);
            }
        };
    }

    function mountPhaser(containerEl, callbacks) {
        _callbacks = callbacks || {};
        if (_game || !containerEl || typeof window === "undefined" || !window.Phaser) {
            return Boolean(_game);
        }
        _game = new window.Phaser.Game({
            type: window.Phaser.AUTO,
            parent: containerEl,
            width: WineDarkData.WORLD_W,
            height: WineDarkData.WORLD_H,
            backgroundColor: "#151426",
            antialias: true,
            scale: {
                mode: window.Phaser.Scale.FIT,
                autoCenter: window.Phaser.Scale.CENTER_BOTH,
                width: WineDarkData.WORLD_W,
                height: WineDarkData.WORLD_H
            },
            scene: [_createSeaSceneConfig()]
        });
        return true;
    }

    function syncSnapshot(snap) {
        _latestSnap = snap;
    }

    function refreshScale() {
        if (_game && _game.scale) {
            _game.scale.refresh();
        }
    }

    return {
        renderTitleHero: renderTitleHero,
        mountPhaser: mountPhaser,
        syncSnapshot: syncSnapshot,
        refreshScale: refreshScale
    };
})();
