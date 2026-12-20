/**
 * おやつディフェンス！G軍団襲来 - 描画エンジン（純Canvas 2Dベクター描画統一）
 * PNG不使用・shadowBlur不使用の軽量描画で全30種の模様・サイズ・オーラを描き分け
 */
window.OYATSU_GRAPHICS = (() => {
    const CONFIG = window.OYATSU_CONFIG;

    // 互換用no-op（PNG読み込みは使用しない）
    function loadImages() {}

    function drawTable(ctx, W, H) {
        ctx.fillStyle = '#c99762';
        ctx.fillRect(0, 0, W, H);
        const plankH = 54;
        for (let y = 0; y < H; y += plankH) {
            const idx = Math.floor(y / plankH);
            ctx.fillStyle = idx % 2 === 0 ? '#c99762' : '#be8b55';
            ctx.fillRect(0, y, W, plankH);
            ctx.strokeStyle = 'rgba(90, 52, 22, 0.22)';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }

        // 外周トラック（ハツカネズミ走行レーン）
        const m = CONFIG.TRACK_MARGIN;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 245, 225, 0.35)';
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 7]);
        ctx.strokeRect(m, m, W - m * 2, H - m * 2);
        ctx.restore();

        // 木枠
        ctx.strokeStyle = '#6b4226';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, W - 10, H - 10);
    }

    function drawCake(ctx, CAKE) {
        ctx.save();
        ctx.translate(CAKE.x, CAKE.y);

        // おやつ危険エリア
        if (CAKE.dangerRadius > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 71, 87, 0.45)';
            ctx.fillStyle = 'rgba(255, 71, 87, 0.06)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 6]);
            ctx.beginPath(); ctx.arc(0, 0, CAKE.dangerRadius, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        // 皿の落ち影
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath(); ctx.arc(3, 5, CAKE.radius + 7, 0, Math.PI * 2); ctx.fill();

        // 大きめのお皿
        ctx.fillStyle = CAKE.hitFlash > 0 ? '#ffcccc' : '#fffdf9';
        ctx.strokeStyle = '#d2d4dc'; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(0, 0, CAKE.radius + 6, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(200, 180, 160, 0.45)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 0, CAKE.radius - 2, 0, Math.PI * 2); ctx.stroke();

        // 食べきられたときは食べかすだけのお皿を描画
        if (CAKE.hp <= 0) {
            ctx.fillStyle = '#e6c28b';
            [[-12, 6, 3], [8, -7, 2.5], [14, 10, 3.2], [-6, -11, 2.2], [2, 13, 2.6]].forEach(([cx, cy, cr]) => {
                ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
            });
            ctx.fillStyle = '#ff8fa3';
            [[-4, 2, 3.2], [9, 1, 2.4]].forEach(([cx, cy, cr]) => {
                ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
            });
            ctx.restore();
            return;
        }

        const hpRatio = Math.max(0.2, Math.min(1, CAKE.hp / (CAKE.maxHp || 100)));
        const cakeScale = 0.76 + 0.24 * hpRatio;
        ctx.scale(cakeScale, cakeScale);

        // 大きめショートケーキ本体
        ctx.fillStyle = '#fff5dc'; ctx.strokeStyle = '#d9b382'; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -33);
        ctx.lineTo(31, 23);
        ctx.lineTo(-31, 23);
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 間のイチゴジャム＆クリーム層
        ctx.fillStyle = '#ff8fa3';
        ctx.beginPath();
        ctx.moveTo(-21, 9);
        ctx.lineTo(21, 9);
        ctx.lineTo(24, 15);
        ctx.lineTo(-24, 15);
        ctx.closePath();
        ctx.fill();

        // 上部の生クリームデコレーション
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-14, 15, 7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(14, 15, 7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 17, 7, 0, Math.PI * 2); ctx.fill();

        // 主役の大きめイチゴ＋ヘタ
        ctx.fillStyle = '#ff3b56';
        ctx.strokeStyle = '#c81d38'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 1, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath(); ctx.arc(-3.5, -2.5, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2ed573';
        ctx.beginPath(); ctx.ellipse(0, -8, 6.5, 3.2, 0, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
    }

    function drawPoop(ctx, p) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.globalAlpha = p.dryTimer > 0 ? 0.55 : 1.0;
        const t = performance.now() * 0.006;

        if (p.poison) {
            ctx.fillStyle = 'rgba(217, 128, 250, 0.35)';
            ctx.beginPath(); ctx.arc(0, 0, 10 + Math.sin(t * 2) * 1.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#f368e0'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#be2edd';
            ctx.beginPath(); ctx.arc(0, 0, 4.8, 0, Math.PI * 2); ctx.fill();
        } else {
            ctx.fillStyle = '#4a2c18';
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            if (p.dryTimer <= 0) {
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
                ctx.lineWidth = 1.3;
                for (const ox of [-3, 3]) {
                    ctx.beginPath();
                    ctx.moveTo(ox, -6);
                    ctx.quadraticCurveTo(ox + Math.sin(t + ox) * 2.5, -10, ox, -14);
                    ctx.stroke();
                }
            }
        }
        ctx.restore();
    }

    function drawEgg(ctx, egg) {
        ctx.save();
        let ox = 0, oy = 0;
        const danger = egg.timer <= 3.0;
        if (danger) {
            ox = (Math.random() - 0.5) * 4;
            oy = (Math.random() - 0.5) * 4;
        }
        ctx.translate(egg.x + ox, egg.y + oy);

        const blink = danger && Math.floor(performance.now() / 130) % 2 === 0;
        ctx.fillStyle = egg.hitFlash > 0 ? '#fff' : (blink ? '#ff4757' : '#8e441e');
        ctx.strokeStyle = '#3d1c0a'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-11, -7, 22, 14, 6);
        ctx.fill(); ctx.stroke();

        const prog = 1 - Math.max(0, egg.timer / CONFIG.EGG_HATCH_TIME);
        ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = danger ? '#ff4757' : '#ffa502';
        ctx.beginPath(); ctx.arc(0, 0, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog); ctx.stroke();
        ctx.restore();
    }

    function drawTrap(ctx, t, oldestMouseTrap) {
        ctx.save();
        ctx.translate(t.x, t.y);
        if (t.type === 'sticky') {
            const full = t.count >= t.max;
            ctx.fillStyle = full ? '#ff7675' : '#ffeaa7';
            ctx.strokeStyle = '#d63031'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.roundRect(-21, -15, 42, 30, 6);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = full ? '#fff' : '#d63031';
            ctx.strokeStyle = full ? '#b83227' : 'rgba(255,255,255,0.8)';
            ctx.lineWidth = 2.5;
            ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
            ctx.strokeText(full ? '満杯' : `${t.count}/${t.max}`, 0, 4);
            ctx.fillText(full ? '満杯' : `${t.count}/${t.max}`, 0, 4);
        } else if (t.type === 'poison') {
            ctx.fillStyle = '#2d3436'; ctx.strokeStyle = '#d980fa'; ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#d980fa';
            ctx.font = '900 12px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('☠', 0, 4);
        } else if (t.type === 'mousetrap') {
            const isOldest = (t === oldestMouseTrap);
            ctx.fillStyle = '#d4a373'; ctx.strokeStyle = isOldest ? '#ff4757' : '#5c3d28'; ctx.lineWidth = isOldest ? 2.5 : 2;
            ctx.beginPath(); ctx.roundRect(-19, -12, 38, 24, 4);
            ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#636e72'; ctx.lineWidth = 2.5;
            ctx.strokeRect(-12, -8, 16, 16);
            ctx.fillStyle = '#ffe066';
            ctx.beginPath(); ctx.arc(9, 0, 5, 0, Math.PI * 2); ctx.fill();
            if (isOldest) {
                ctx.strokeStyle = '#ff4757'; ctx.lineWidth = 2;
                ctx.setLineDash([4, 3]);
                ctx.strokeRect(-22, -15, 44, 30);
                ctx.setLineDash([]);
                ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
                ctx.lineWidth = 3; ctx.strokeStyle = '#26140c';
                ctx.strokeText('最古', 0, -18);
                ctx.fillStyle = '#ff7675';
                ctx.fillText('最古', 0, -18);
            }
        }
        ctx.restore();
    }

    function drawSpider(ctx, sp) {
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.angle);
        const w = Math.sin(sp.legPhase) * 4;
        const isRefuge = sp.refugeTimer > 0;
        const legBase = sp.hitFlash > 0 ? '#ff7675' : (isRefuge ? '#b2bec3' : '#aeb6bf');
        const legBand = sp.hitFlash > 0 ? '#c0392b' : (isRefuge ? '#7f8c8d' : '#2f3640');

        ctx.lineCap = 'round';
        [-2.25, -1.55, -0.92, -0.42, 0.42, 0.92, 1.55, 2.25].forEach((a, idx) => {
            const lw = (idx % 2 === 0 ? w : -w) * 0.04;
            const mx = Math.cos(a + lw) * 13;
            const my = Math.sin(a + lw) * 13;
            const ex = Math.cos(a + lw * 1.4) * 23;
            const ey = Math.sin(a + lw * 1.4) * 23;

            ctx.strokeStyle = legBase;
            ctx.lineWidth = 2.6;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(mx, my); ctx.lineTo(ex, ey); ctx.stroke();

            ctx.strokeStyle = legBand;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(mx * 0.55, my * 0.55); ctx.lineTo(mx * 0.85, my * 0.85);
            ctx.moveTo(mx + (ex - mx) * 0.45, my + (ey - my) * 0.45);
            ctx.lineTo(mx + (ex - mx) * 0.78, my + (ey - my) * 0.78);
            ctx.stroke();
        });

        ctx.fillStyle = sp.hitFlash > 0 ? '#ffcccc' : (isRefuge ? '#b2bec3' : '#95a0a8');
        ctx.strokeStyle = '#2f3640';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(-7, 0, 9.5, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.lineJoin = 'round';
        [-9.5, -5.5].forEach(ox => {
            ctx.beginPath();
            ctx.moveTo(ox - 2.5, -3.5);
            ctx.lineTo(ox + 1.5, 0);
            ctx.lineTo(ox - 2.5, 3.5);
            ctx.stroke();
        });

        ctx.fillStyle = sp.hitFlash > 0 ? '#ffcccc' : '#747d8c';
        ctx.beginPath(); ctx.arc(5, 0, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#f5f6fa';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(10.5, -3.2); ctx.lineTo(10.5, 3.2); ctx.stroke();

        ctx.fillStyle = sp.hitFlash > 0 ? '#ff7675' : '#4a6b35';
        ctx.strokeStyle = '#1e2f14';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(4.5, 0, 6.2, 7.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#334d23';
        ctx.beginPath(); ctx.ellipse(8.8, 0, 2.5, 5.2, 0, -Math.PI / 2, Math.PI / 2); ctx.fill();
        ctx.fillStyle = '#ffe066';
        ctx.beginPath(); ctx.arc(4.2, 0, 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        if (sp.digestTimer > 0) {
            const p = sp.digestTimer / 2.2;
            ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(sp.x, sp.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p); ctx.stroke();
        }
        if (sp.hp < sp.maxHp) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(sp.x - 16, sp.y - 25, 32, 4);
            ctx.fillStyle = '#2ed573'; ctx.fillRect(sp.x - 16, sp.y - 25, 32 * (sp.hp / sp.maxHp), 4);
        }
    }

    function drawSmallMouse(ctx, m) {
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.angle);
        const wag = Math.sin(m.legPhase * 0.7) * 5;
        ctx.strokeStyle = '#ff9ff3'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-12, 0); ctx.quadraticCurveTo(-20, wag, -28, -wag * 0.5); ctx.stroke();

        ctx.fillStyle = '#f1e7dc'; ctx.strokeStyle = '#6d5c4e'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ff9ff3';
        ctx.beginPath(); ctx.arc(4, -7, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(4, 7, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111';
        ctx.beginPath(); ctx.arc(8, -2.8, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(8, 2.8, 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    function drawBigMouse(ctx, m) {
        if (m.phase === 'TELEGRAPH') {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 71, 87, 0.85)';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([7, 5]);
            ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.targetX, m.targetY); ctx.stroke();
            ctx.restore();

            const blink = Math.floor(performance.now() / 140) % 2 === 0;
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.fillStyle = blink ? '#ff4757' : '#fff';
            ctx.strokeStyle = '#2c1b10'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = blink ? '#fff' : '#ff4757';
            ctx.font = '900 22px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('!', 0, 8);
            ctx.restore();
            return;
        }

        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.angle);
        const wag = Math.sin(m.legPhase * 0.8) * 8;
        ctx.strokeStyle = '#b38888'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-20, 0); ctx.quadraticCurveTo(-34, wag, -46, -wag * 0.6); ctx.stroke();

        ctx.fillStyle = '#4f4846'; ctx.strokeStyle = '#1e1b1a'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 0, 22, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#3d3735';
        ctx.beginPath(); ctx.arc(8, -11, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(8, 11, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffa502';
        ctx.beginPath(); ctx.arc(14, -4.5, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(14, 4.5, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // 軽量レア度オーラ描画（shadowBlur不使用・半透明楕円と細いリングのみ）
    function drawRarityAura(ctx, rarity, pattern, now) {
        if (rarity === 'R') {
            const p = 1 + Math.sin(now * 0.006) * 0.07;
            ctx.fillStyle = 'rgba(192, 214, 228, 0.22)';
            ctx.beginPath(); ctx.ellipse(0, 0, 23 * p, 15.5 * p, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(225, 240, 252, 0.32)';
            ctx.beginPath(); ctx.ellipse(0, 0, 18.5 * p, 12.2 * p, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(210, 232, 248, 0.52)';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.ellipse(0, 0, 21 * p, 14 * p, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (rarity === 'SR') {
            const p = 1 + Math.sin(now * 0.008) * 0.1;
            ctx.fillStyle = 'rgba(255, 215, 0, 0.22)';
            ctx.beginPath(); ctx.ellipse(0, 0, 25 * p, 17 * p, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255, 238, 120, 0.36)';
            ctx.beginPath(); ctx.ellipse(0, 0, 19.5 * p, 13 * p, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(255, 215, 0, 0.72)';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(0, 0, 22.5 * p, 15 * p, 0, 0, Math.PI * 2); ctx.stroke();
        } else if (rarity === 'SSR') {
            const hue = (now * 0.24) % 360;
            const hue2 = (hue + 115) % 360;
            const p = 1 + Math.sin(now * 0.01) * 0.11;
            ctx.fillStyle = `hsla(${hue}, 95%, 60%, 0.24)`;
            ctx.beginPath(); ctx.ellipse(0, 0, 27 * p, 18.5 * p, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `hsla(${hue2}, 95%, 68%, 0.32)`;
            ctx.beginPath(); ctx.ellipse(0, 0, 21 * p, 14.2 * p, 0, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = `hsla(${(hue + 210) % 360}, 100%, 76%, 0.78)`;
            ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.ellipse(0, 0, 24 * p, 16 * p, 0, 0, Math.PI * 2); ctx.stroke();

            // 周囲を回る小さなキラキラ粒（3個）
            ctx.fillStyle = '#ffffff';
            for (let k = 0; k < 3; k++) {
                const a = now * 0.005 + (Math.PI * 2 * k) / 3;
                const sx = Math.cos(a) * 23;
                const sy = Math.sin(a) * 15;
                const sr = 1.6 + Math.sin(now * 0.02 + k * 2) * 0.8;
                ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.6, sr), 0, Math.PI * 2); ctx.fill();
            }
        }

        // No.30 白G専用の淡い水色発光＋キラキラ粒
        if (pattern === 'white_glow') {
            const wp = 1 + Math.sin(now * 0.014) * 0.09;
            ctx.fillStyle = 'rgba(182, 240, 255, 0.38)';
            ctx.beginPath(); ctx.ellipse(0, 0, 22 * wp, 15 * wp, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(235, 252, 255, 0.65)';
            ctx.beginPath(); ctx.ellipse(0, 0, 17.5 * wp, 11.5 * wp, 0, 0, Math.PI * 2); ctx.fill();
            for (let k = 0; k < 4; k++) {
                const a = -now * 0.006 + (Math.PI * 2 * k) / 4;
                const sx = Math.cos(a) * 20;
                const sy = Math.sin(a) * 13;
                const alpha = 0.45 + 0.55 * Math.abs(Math.sin(now * 0.012 + k));
                ctx.fillStyle = `rgba(214, 245, 255, ${alpha.toFixed(2)})`;
                ctx.fillRect(sx - 1.5, sy - 0.5, 3, 1);
                ctx.fillRect(sx - 0.5, sy - 1.5, 1, 3);
            }
        }
    }

    // 全13種の模様をCanvas 2D基本図形で軽量描画（+Xが頭方向）
    function drawRoachPattern(ctx, pattern, accentCss, opts) {
        const ac = accentCss || '#ffffff';
        const isMetallic = !!(opts.traits && opts.traits.includes('metallic'));

        if (pattern === 'two_lines') {
            // 胸部に縦2本線（チャバネ・モリチャバネ）
            ctx.strokeStyle = ac;
            ctx.lineWidth = 1.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(3, -3.2); ctx.lineTo(10.5, -2.5);
            ctx.moveTo(3, 3.2); ctx.lineTo(10.5, 2.5);
            ctx.stroke();
        } else if (pattern === 'ring') {
            // 胸部に輪っか（ワモン・トビイロ・コワモン・イエ）
            ctx.strokeStyle = ac;
            ctx.lineWidth = 1.9;
            ctx.beginPath();
            ctx.ellipse(7.2, 0, 3.8, 4.6, 0, 0, Math.PI * 2);
            ctx.stroke();
        } else if (pattern === 'rim') {
            // 外周の縁取り（サツマ・キョウト・イエローポーセリン）
            ctx.strokeStyle = ac;
            ctx.lineWidth = 2.1;
            ctx.beginPath();
            ctx.ellipse(0, 0, 14.1, 8.2, 0, 0, Math.PI * 2);
            ctx.stroke();
        } else if (pattern === 'mottled') {
            // 大小の斑点3〜5個（デュビア・ヤエヤママダラ）
            ctx.fillStyle = ac;
            [
                [-8.5, -2.5, 3.4, 2.1],
                [-5.0, 3.2, 2.8, 1.9],
                [0.5, -3.5, 3.2, 2.0],
                [3.5, 2.2, 2.6, 1.8],
                [-1.5, 0.2, 2.2, 1.5]
            ].forEach(([mx, my, rx, ry]) => {
                ctx.beginPath(); ctx.ellipse(mx, my, rx, ry, 0.2, 0, Math.PI * 2); ctx.fill();
            });
        } else if (pattern === 'dots' || opts.domino) {
            // 左右対称の水玉6個（ドミノ・テントウ）
            ctx.fillStyle = ac;
            [
                [-8.0, -3.2, 2.2], [-8.0, 3.2, 2.2],
                [-1.0, -4.4, 2.4], [-1.0, 4.4, 2.4],
                [5.2, -2.8, 1.9],  [5.2, 2.8, 1.9]
            ].forEach(([dx, dy, dr]) => {
                ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill();
            });
        } else if (pattern === 'stripe') {
            // 腹部に横しま4本（マダガスカル・ハロウィン）
            ctx.save();
            ctx.beginPath(); ctx.ellipse(0, 0, 14.6, 8.6, 0, 0, Math.PI * 2); ctx.clip();
            ctx.fillStyle = ac;
            [-10.5, -5.5, -0.5, 4.5].forEach(sx => {
                ctx.fillRect(sx, -9.5, 2.3, 19);
            });
            ctx.restore();
        } else if (pattern === 'collar') {
            // 胸部〜首元に太い横帯1本（ベニエリルリ）
            ctx.save();
            ctx.beginPath(); ctx.ellipse(0, 0, 14.8, 8.8, 0, 0, Math.PI * 2); ctx.clip();
            ctx.fillStyle = ac;
            ctx.fillRect(5.2, -9.5, 5.4, 19);
            ctx.restore();
        } else if (pattern === 'question') {
            // 背中に白い「？」風模様（クエスチョンマークローチ）
            ctx.strokeStyle = ac;
            ctx.fillStyle = ac;
            ctx.lineWidth = 2.0;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(3.5, 0, 3.6, -Math.PI * 0.85, Math.PI * 0.45);
            ctx.lineTo(-3.5, 0);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(-7.6, 0, 1.7, 0, Math.PI * 2);
            ctx.fill();
        } else if (pattern === 'skull') {
            // 胸部にドクロ風模様（オオメンガタブラベルス）
            ctx.fillStyle = ac;
            ctx.beginPath(); ctx.ellipse(5.8, 0, 4.8, 5.2, 0, 0, Math.PI * 2); ctx.fill();
            // 顎のくびれ
            ctx.fillRect(0.6, -2.5, 2.6, 5.0);
            // 目玉（明るい2つの穴）
            ctx.fillStyle = '#e8d8be';
            ctx.beginPath(); ctx.arc(6.6, -2.1, 1.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(6.6, 2.1, 1.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(3.4, 0, 0.9, 0, Math.PI * 2); ctx.fill();
        } else if (pattern === 'head_accent') {
            // 頭部付け根〜胸前縁もオレンジに強調（オレンジヘッド）
            ctx.save();
            ctx.beginPath(); ctx.ellipse(0, 0, 14.6, 8.6, 0, 0, Math.PI * 2); ctx.clip();
            ctx.fillStyle = ac;
            ctx.beginPath(); ctx.arc(13.5, 0, 6.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        } else if (pattern === 'white_glow') {
            // 白Gの内側淡い水色ハイライト
            ctx.fillStyle = 'rgba(214, 245, 255, 0.72)';
            ctx.beginPath(); ctx.ellipse(-1, -2.2, 8.5, 2.6, -0.1, 0, Math.PI * 2); ctx.fill();
        }

        // 光沢・金属光沢ハイライト（黒系でも沈まない視認性確保）
        if (pattern === 'gloss' || isMetallic) {
            ctx.fillStyle = isMetallic ? (ac || 'rgba(180,235,255,0.62)') : 'rgba(255,255,255,0.52)';
            ctx.globalAlpha = isMetallic ? 0.55 : 0.56;
            ctx.beginPath(); ctx.ellipse(0.5, -3.4, 9.2, 2.6, -0.1, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
        } else if (pattern !== 'dots' && pattern !== 'white_glow' && !opts.domino) {
            ctx.fillStyle = opts.armor ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.22)';
            ctx.beginPath(); ctx.ellipse(1, -3, 7.5, 2.2, -0.1, 0, Math.PI * 2); ctx.fill();
        }
    }

    function drawCockroach(ctx, x, y, angle, scale, color1, color2, legPhase, opts = {}) {
        const now = performance.now();
        const jumpZ = opts.jumpZ || 0;
        const liftFactor = jumpZ > 0 ? (1 + jumpZ / 78) : 1;
        // 胴体は+Xが長さ・Yが幅のため、マスタのscaleY(縦長)をX、scaleX(横幅)をYへ割り当て
        const sx = (opts.scaleY || scale || 1) * liftFactor;
        const sy = (opts.scaleX || scale || 1) * liftFactor;
        const pattern = opts.pattern || (opts.domino ? 'dots' : 'none');

        // ジャンプ中は足元に分離した影を落として高さを表現
        if (jumpZ > 0) {
            ctx.save();
            ctx.translate(x, y + 3);
            ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0.14, 0.36 - jumpZ * 0.004)})`;
            const sr = Math.max(0.55, 1 - jumpZ / 95);
            ctx.beginPath();
            ctx.ellipse(0, 0, 15 * sr * (opts.scaleY || scale || 1), 9 * sr * (opts.scaleX || scale || 1), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.save();
        ctx.translate(x, y - jumpZ);
        ctx.rotate(angle);
        ctx.scale(sx, sy);

        // 未発見シルエット専用描画（図鑑用）
        if (opts.silhouette) {
            const lw = Math.sin(legPhase) * 3;
            ctx.strokeStyle = '#201612';
            ctx.lineWidth = 2;
            [-7, 0, 7].forEach((lx, i) => {
                const o = i % 2 === 0 ? lw : -lw;
                ctx.beginPath(); ctx.moveTo(lx, -5); ctx.lineTo(lx + o, -15); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(lx, 5); ctx.lineTo(lx - o, 15); ctx.stroke();
            });
            ctx.fillStyle = '#1b130f';
            ctx.strokeStyle = 'rgba(255, 240, 220, 0.25)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.arc(14, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.strokeStyle = '#201612';
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.moveTo(16, -2); ctx.quadraticCurveTo(25, -9, 32, -12); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(16, 2); ctx.quadraticCurveTo(25, 9, 32, 12); ctx.stroke();
            ctx.restore();
            return;
        }

        // レア度オーラ（shadowBlur不使用の軽量描画）
        if (opts.rarity && opts.rarity !== 'N') {
            drawRarityAura(ctx, opts.rarity, pattern, now);
        } else if (pattern === 'white_glow') {
            drawRarityAura(ctx, null, pattern, now);
        }

        if (opts.buffed) {
            const pulse = 1 + Math.sin(now * 0.012) * 0.14;
            ctx.fillStyle = 'rgba(255, 50, 50, 0.36)';
            ctx.beginPath(); ctx.ellipse(0, 0, 22 * pulse, 15 * pulse, 0, 0, Math.PI * 2); ctx.fill();
        }
        if (opts.poisoned) {
            ctx.fillStyle = 'rgba(217, 128, 250, 0.32)';
            ctx.beginPath(); ctx.ellipse(0, 0, 20, 14, 0, 0, Math.PI * 2); ctx.fill();
        }

        const lw = Math.sin(legPhase) * 4;
        const aw = Math.sin(now * 0.025) * 3.5;

        // 脚（白Gは淡い水色、黒系は暗茶＋視認しやすい太さ）
        ctx.strokeStyle = pattern === 'white_glow' ? '#a5d8e8' : '#24120a';
        ctx.lineWidth = 2;
        [-7, 0, 7].forEach((lx, i) => {
            const o = i % 2 === 0 ? lw : -lw;
            ctx.beginPath(); ctx.moveTo(lx, -5); ctx.lineTo(lx + o, -15); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(lx, 5); ctx.lineTo(lx - o, 15); ctx.stroke();
        });

        // 飛来・ジャンプ時の羽
        if (opts.wings || jumpZ > 4) {
            const flap = Math.sin(now * 0.065) * 0.24;
            ctx.fillStyle = pattern === 'white_glow' ? 'rgba(220, 245, 255, 0.85)' : 'rgba(95, 50, 28, 0.84)';
            ctx.save(); ctx.rotate(-0.65 + flap);
            ctx.beginPath(); ctx.ellipse(-6, -13, 22, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
            ctx.save(); ctx.rotate(0.65 - flap);
            ctx.beginPath(); ctx.ellipse(-6, 13, 22, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }

        // 胴体ベースグラデーション
        const g = ctx.createLinearGradient(-15, -8, 15, 8);
        if (opts.hit) { g.addColorStop(0, '#ffcccc'); g.addColorStop(1, '#ff7675'); }
        else if (opts.buffed) { g.addColorStop(0, '#9b1c1c'); g.addColorStop(1, '#3b0707'); }
        else if (opts.poisoned) { g.addColorStop(0, '#be2edd'); g.addColorStop(1, '#481354'); }
        else { g.addColorStop(0, color1); g.addColorStop(1, color2); }

        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2); ctx.fill();

        // 暗い背景でも黒系Gが沈まないための繊細な輪郭線
        ctx.strokeStyle = pattern === 'white_glow' ? '#8ee7ff' : 'rgba(255, 242, 224, 0.32)';
        ctx.lineWidth = pattern === 'white_glow' ? 1.5 : 1.0;
        ctx.stroke();

        // 種ごとの13種模様（被弾フラッシュ時は省いて見やすく）
        if (!opts.hit && !opts.buffed) {
            drawRoachPattern(ctx, pattern, opts.accentCss, opts);
        }

        // 頭部（head_accent はアクセント色で強調）
        const headCol = opts.hit ? '#ff7675'
            : (opts.buffed ? '#3b0707'
            : (pattern === 'head_accent' && opts.accentCss ? opts.accentCss
            : (pattern === 'white_glow' ? '#eefaff' : color2)));
        ctx.fillStyle = headCol;
        ctx.beginPath(); ctx.arc(14, 0, 5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = pattern === 'white_glow' ? '#8ee7ff' : 'rgba(255, 242, 224, 0.28)';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        if (opts.buffed) {
            ctx.fillStyle = '#ff3838';
            ctx.beginPath(); ctx.arc(16, -2.5, 1.8, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(16, 2.5, 1.8, 0, Math.PI * 2); ctx.fill();
        }

        // 触角
        ctx.strokeStyle = pattern === 'white_glow' ? '#9be8ff' : color2;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(16, -2); ctx.quadraticCurveTo(25, -9 + aw, 32, -12 + aw); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(16, 2); ctx.quadraticCurveTo(25, 9 - aw, 32, 12 - aw); ctx.stroke();

        if (opts.frozen) {
            ctx.fillStyle = 'rgba(130, 225, 255, 0.58)';
            ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.roundRect(-18, -13, 36, 26, 6); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
    }

    // 天井から飛来するゴキブリの予告影＆降下演出（species別カラー＆模様対応）
    function drawAirDrop(ctx, d) {
        const p = Math.min(1, Math.max(0, 1 - d.timer / d.duration));
        const blink = Math.floor(performance.now() / 110) % 2 === 0;
        const sp = d.species || null;

        ctx.save();
        ctx.translate(d.x, d.y);
        const shadowR = 30 - p * 16;
        ctx.fillStyle = `rgba(0, 0, 0, ${0.12 + p * 0.4})`;
        ctx.beginPath(); ctx.ellipse(0, 0, shadowR, shadowR * 0.65, 0, 0, Math.PI * 2); ctx.fill();

        ctx.strokeStyle = blink ? 'rgba(255, 71, 87, 0.95)' : 'rgba(255, 224, 102, 0.85)';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(0, 0, 26 - p * 8, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        if (p < 0.72) {
            ctx.font = '900 13px sans-serif'; ctx.textAlign = 'center';
            ctx.lineWidth = 3; ctx.strokeStyle = '#26140c';
            ctx.strokeText('▼飛来!', 0, -24);
            ctx.fillStyle = '#ff6b6b';
            ctx.fillText('▼飛来!', 0, -24);
        }
        ctx.restore();

        const remain = 1 - p;
        const flyX = d.x + Math.sin(p * 14) * 16 * remain;
        const flyY = d.y - remain * remain * 210;
        const flyMult = 1.0 + remain * 1.95;
        const c1 = sp ? sp.tintCss : CONFIG.ENEMY_TYPES.normal.color1;
        const c2 = sp ? sp.tintDarkCss : CONFIG.ENEMY_TYPES.normal.color2;

        ctx.save();
        ctx.globalAlpha = Math.min(1, p * 2.2 + 0.15);
        drawCockroach(ctx, flyX, flyY, d.angle, flyMult, c1, c2, performance.now() * 0.055, {
            type: sp ? sp.id : 'normal',
            scaleX: (sp ? sp.scaleX : 1) * flyMult,
            scaleY: (sp ? sp.scaleY : 1) * flyMult,
            pattern: sp ? sp.pattern : 'none',
            accentCss: sp ? sp.accentCss : null,
            rarity: sp ? sp.rarity : 'N',
            traits: sp ? sp.traits : [],
            wings: true
        });
        ctx.restore();
    }

    // SR / SSR 出現テロップ（Canvas上端に描画・タップや武器操作を一切妨害しない）
    function drawTelops(ctx, W, telops) {
        if (!telops || telops.length === 0) return;
        const now = performance.now();
        telops.forEach((tp, idx) => {
            const elapsed = tp.maxLife - tp.life;
            const slideIn = Math.min(1, elapsed / 0.22);
            const fadeOut = Math.min(1, tp.life / 0.35);
            const alpha = Math.min(slideIn, fadeOut);
            const isSsr = tp.rarity === 'SSR';
            const y = 10 + idx * 30;
            const xOffset = (1 - slideIn) * -90;

            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.font = '900 12px sans-serif';
            const badge = isSsr ? '★ SSR' : '★ SR';
            const text = `${badge} 出現！ ${tp.name}`;
            const textW = ctx.measureText(text).width;
            const boxW = Math.min(W - 20, textW + 24);
            const boxH = 24;
            const bx = 10 + xOffset;

            ctx.fillStyle = 'rgba(20, 11, 7, 0.88)';
            ctx.strokeStyle = isSsr ? `hsl(${(now * 0.28) % 360}, 95%, 65%)` : '#ffd700';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(bx, y, boxW, boxH, 999);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = isSsr ? '#fff7d6' : '#ffe885';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, bx + 12, y + boxH / 2 + 0.5);
            ctx.restore();
        });
    }

    function drawDizzy(ctx, W, H) {
        const t = performance.now() * 0.008;
        ctx.save();
        ctx.fillStyle = 'rgba(35, 12, 48, 0.38)';
        ctx.fillRect(0, 0, W, H);
        [{ x: W * 0.3, y: H * 0.45, d: 1 }, { x: W * 0.7, y: H * 0.45, d: -1 }].forEach(eye => {
            ctx.save();
            ctx.translate(eye.x, eye.y);
            ctx.rotate(t * eye.d * 2.2);
            ctx.strokeStyle = '#ffeaa7'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
            ctx.beginPath();
            for (let a = 0; a < Math.PI * 6; a += 0.18) {
                const r = a * 3.2;
                if (a === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.stroke();
            ctx.restore();
        });
        ctx.fillStyle = '#ffeaa7'; ctx.font = '900 26px sans-serif'; ctx.textAlign = 'center';
        for (let i = 0; i < 4; i++) {
            const ang = t * 1.6 + (Math.PI * 2 * i) / 4;
            ctx.fillText('★', W * 0.5 + Math.cos(ang) * 90, H * 0.28 + Math.sin(ang) * 24);
        }
        ctx.restore();
    }

    function draw(ctx, S) {
        const { W, H, CAKE, mode, goTimer, shakeTime, shakeMag } = S;
        ctx.save();

        if (mode === 'GO_DIZZY') {
            const wob = Math.sin(goTimer * 9) * 0.11;
            ctx.translate(W / 2, H / 2);
            ctx.rotate(wob); ctx.scale(1.06, 1.06);
            ctx.translate(-W / 2, -H / 2);
        }
        if (shakeTime > 0) {
            const m = shakeMag * (shakeTime / 0.35);
            ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
        }

        drawTable(ctx, W, H);
        drawCake(ctx, CAKE);

        S.poops.forEach(p => drawPoop(ctx, p));

        const mTraps = S.traps.filter(t => t.type === 'mousetrap');
        const oldestMouseTrap = mTraps.length >= CONFIG.MAX_MOUSETRAPS ? mTraps[0] : null;
        S.traps.forEach(t => drawTrap(ctx, t, oldestMouseTrap));

        S.eggs.forEach(egg => drawEgg(ctx, egg));

        // 粘着・毒餌選択中：Gが絶対に通らない上部エリア（ケーキ中心より上）を配置不可ゾーン表示
        if (mode === 'PLAYING' && (S.selectedTool === 'sticky' || S.selectedTool === 'poison')) {
            ctx.save();
            ctx.fillStyle = 'rgba(255, 71, 87, 0.14)';
            ctx.fillRect(10, 10, W - 20, Math.max(0, CAKE.y - 10));
            ctx.strokeStyle = 'rgba(255, 71, 87, 0.6)';
            ctx.lineWidth = 2;
            ctx.setLineDash([6, 6]);
            ctx.beginPath();
            ctx.moveTo(10, CAKE.y);
            ctx.lineTo(W - 10, CAKE.y);
            ctx.stroke();
            ctx.restore();
        }

        // 設置ゴーストプレビュー
        if (mode === 'PLAYING' && S.pointer.inField && ['sticky', 'poison', 'spider', 'mousetrap'].includes(S.selectedTool)) {
            const ok = S.canPlaceAt(S.pointer.x, S.pointer.y, S.selectedTool);
            ctx.save();
            ctx.translate(S.pointer.x, S.pointer.y);
            ctx.strokeStyle = ok ? '#2ed573' : '#ff4757';
            ctx.fillStyle = ok ? 'rgba(46, 213, 115, 0.2)' : 'rgba(255, 71, 87, 0.26)';
            ctx.lineWidth = 2.5;
            const r = S.selectedTool === 'spider' ? 125 : 26;
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
        }

        // 地上の敵（ジャンプ中は他より手前に描くため2パス）
        const drawOneEnemy = (e) => {
            drawCockroach(ctx, e.x, e.y, e.angle, e.scale, e.color1, e.color2, e.legPhase, {
                type: e.type,
                scaleX: e.scaleX,
                scaleY: e.scaleY,
                pattern: e.pattern,
                accentCss: e.accentCss,
                rarity: e.rarity,
                traits: e.traits,
                hit: e.hitFlash > 0,
                frozen: e.freezeTimer > 0,
                armor: e.armor,
                buffed: e.buffed,
                poisoned: e.poisoned,
                domino: e.domino,
                jumpZ: e.jumpZ || 0
            });
            if (e.detourState === 'pause') {
                ctx.save();
                ctx.font = '900 18px sans-serif'; ctx.textAlign = 'center';
                ctx.lineWidth = 4; ctx.strokeStyle = '#26140c';
                ctx.strokeText('?', e.x, e.y - 20 * e.scale);
                ctx.fillStyle = '#ffe066';
                ctx.fillText('?', e.x, e.y - 20 * e.scale);
                ctx.restore();
            }
            if (e.hp < e.maxHp) {
                const bw = 26 * e.scale;
                const zy = e.jumpZ || 0;
                ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(e.x - bw / 2, e.y - zy - 18 * e.scale, bw, 4);
                ctx.fillStyle = e.poisoned ? '#d980fa' : '#ff6b6b';
                ctx.fillRect(e.x - bw / 2, e.y - zy - 18 * e.scale, bw * (e.hp / e.maxHp), 4);
            }
        };

        S.enemies.forEach(e => { if (!(e.jumpZ > 0)) drawOneEnemy(e); });
        S.spiders.forEach(sp => drawSpider(ctx, sp));
        S.smallMice.forEach(m => drawSmallMouse(ctx, m));
        S.bigMice.forEach(m => drawBigMouse(ctx, m));
        // ジャンプ中のGと天井飛来Gは最前面に描画
        S.enemies.forEach(e => { if (e.jumpZ > 0) drawOneEnemy(e); });
        if (S.airDrops) S.airDrops.forEach(d => drawAirDrop(ctx, d));

        S.slaps.forEach(s => {
            ctx.save();
            ctx.globalAlpha = s.life / 0.24;
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(s.x, s.y, 20 + (1 - s.life / 0.24) * 18, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        });

        S.sparks.forEach(s => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, s.life / 0.25);
            ctx.fillStyle = '#ffe066';
            ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
            ctx.restore();
        });

        drawSprayPuffs(ctx, S.sprayPuffs);

        S.particles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });

        if (S.bombSmokeAlpha > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${S.bombSmokeAlpha.toFixed(2)})`;
            ctx.fillRect(0, 0, W, H);
        }

        if (S.bannerTimer > 0) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, S.bannerTimer);
            ctx.fillStyle = 'rgba(28, 16, 10, 0.85)';
            ctx.fillRect(0, H * 0.41 - 24, W, 48);
            ctx.font = '900 17px sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = S.bannerColor;
            ctx.fillText(S.bannerText, W / 2, H * 0.41 + 6);
            ctx.restore();
        }

        if (mode === 'GO_DIVE') {
            const p = Math.min(1, goTimer / 0.8);
            const ease = p * p * p;
            const gx = W * 0.5 + Math.sin(p * 18) * 14 * (1 - p);
            const gy = -40 + (H * 0.48 + 40) * ease;
            drawCockroach(ctx, gx, gy, Math.PI / 2, 1.3 + ease * 11, '#4a2c1d', '#1f1008', performance.now() * 0.05, { wings: true, giant: true });
        } else if (mode === 'GO_DIZZY') {
            drawCockroach(ctx, W * 0.5, H * 0.5, Math.PI / 2 + 0.15, 11.5, '#4a2c1d', '#1f1008', performance.now() * 0.05, { wings: true, giant: true });
            drawDizzy(ctx, W, H);
        }

        S.popups.forEach(pop => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = `900 ${pop.size}px sans-serif`; ctx.textAlign = 'center';
            ctx.lineWidth = 4; ctx.strokeStyle = '#26140c';
            ctx.strokeText(pop.text, pop.x, pop.y);
            ctx.fillStyle = pop.color;
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
        });

        if (S.telops && S.telops.length > 0) {
            drawTelops(ctx, W, S.telops);
        }

        if (S.flashAlpha > 0) {
            ctx.fillStyle = S.flashColor; ctx.globalAlpha = S.flashAlpha;
            ctx.fillRect(0, 0, W, H);
        }

        ctx.restore();
    }

    // 害虫図鑑カード用のミニイラスト描画（ゲーム本体と同じ描画関数を使用）
    function drawPestIcon(canvas, id) {
        if (!canvas) return;
        const w = 68, h = 56;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // 木目テーブル風の背景パッチ
        ctx.fillStyle = '#d8aa76';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(90, 52, 22, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.5);
        ctx.lineTo(w, h * 0.5);
        ctx.stroke();

        const cx = w * 0.48;
        const cy = h * 0.52;
        const types = CONFIG.ENEMY_TYPES;

        if (id === 'spider') {
            ctx.save();
            ctx.translate(cx + 1, cy);
            ctx.scale(1.04, 1.04);
            drawSpider(ctx, { x: 0, y: 0, angle: -0.22, legPhase: 0.7, hp: 100, maxHp: 100, digestTimer: 0, refugeTimer: 0, hitFlash: 0 });
            ctx.restore();
        } else if (id === 'mouse_small') {
            ctx.save();
            ctx.translate(cx + 5, cy);
            ctx.scale(1.22, 1.22);
            drawSmallMouse(ctx, { x: 0, y: 0, angle: -0.15, legPhase: 1.1 });
            ctx.restore();
        } else if (id === 'mouse_big') {
            ctx.save();
            ctx.translate(cx + 8, cy);
            ctx.scale(0.82, 0.82);
            drawBigMouse(ctx, { x: 0, y: 0, angle: -0.15, legPhase: 0.9, phase: 'CHARGE' });
            ctx.restore();
        } else if (id === 'buff') {
            drawCockroach(ctx, cx - 2, cy, -0.22, 1.12, '#9b1c1c', '#3b0707', 1.2, { type: 'normal', buffed: true });
        } else if (types[id]) {
            const t = types[id];
            const previewScale = id === 'baby' ? 0.9 : (id === 'yoroi' ? 1.18 : 1.04);
            drawCockroach(ctx, cx - 2, cy, -0.22, previewScale, t.color1, t.color2, 0.85, {
                type: id,
                armor: !!t.armor,
                domino: !!t.domino
            });
        }
    }

    // 30種ゴキブリ図鑑カード用の軽量Canvas 2Dプレビュー描画（未発見は黒シルエット）
    function drawSpeciesIcon(canvas, species, discovered) {
        if (!canvas || !species) return;
        const w = 68, h = 56;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // 未発見は暗め背景、発見済は木目テーブル背景（白Gなど明色も見やすい）
        if (discovered) {
            ctx.fillStyle = species.id === 'molted_white' ? '#6d5642' : '#d8aa76';
            ctx.fillRect(0, 0, w, h);
            ctx.strokeStyle = 'rgba(90, 52, 22, 0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5); ctx.stroke();
        } else {
            ctx.fillStyle = '#5c493c';
            ctx.fillRect(0, 0, w, h);
        }

        // 大型種が枠からはみ出さないよう比率を保ってサムネイル内に収める
        const maxDim = Math.max(species.scaleX, species.scaleY);
        const fit = maxDim > 1.2 ? (1.16 / maxDim) : 1.0;
        const sx = species.scaleX * fit;
        const sy = species.scaleY * fit;

        drawCockroach(ctx, w * 0.46, h * 0.52, -0.22, 1, species.tintCss, species.tintDarkCss, 0.85, {
            type: species.id,
            scaleX: sx,
            scaleY: sy,
            pattern: species.pattern,
            accentCss: species.accentCss,
            rarity: discovered ? species.rarity : null,
            traits: species.traits,
            armor: !!(species.traits && species.traits.includes('armor')),
            domino: species.id === 'domino',
            silhouette: !discovered
        });

        if (!discovered) {
            ctx.fillStyle = 'rgba(255, 234, 167, 0.85)';
            ctx.font = '900 13px sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText('?', w - 6, 15);
        }
    }

    // 図鑑サムネイル用の単一オフスクリーンCanvas＆DataURLキャッシュ（DOMに余計な<canvas>を増やさない）
    let offscreenThumbCanvas = null;
    const iconDataUrlCache = {};

    function getOffscreenThumbCanvas() {
        if (!offscreenThumbCanvas) {
            offscreenThumbCanvas = document.createElement('canvas');
        }
        return offscreenThumbCanvas;
    }

    function getPestIconDataUrl(id) {
        const key = 'pest_' + id;
        if (iconDataUrlCache[key]) return iconDataUrlCache[key];
        const cvs = getOffscreenThumbCanvas();
        drawPestIcon(cvs, id);
        const url = cvs.toDataURL('image/png');
        iconDataUrlCache[key] = url;
        return url;
    }

    function getSpeciesIconDataUrl(species, discovered) {
        if (!species) return '';
        const key = 'sp_' + species.id + '_' + (discovered ? '1' : '0');
        if (iconDataUrlCache[key]) return iconDataUrlCache[key];
        const cvs = getOffscreenThumbCanvas();
        drawSpeciesIcon(cvs, species, discovered);
        const url = cvs.toDataURL('image/png');
        iconDataUrlCache[key] = url;
        return url;
    }

    function drawSprayPuffs(ctx, sprayPuffs) {
        (sprayPuffs || []).forEach(pf => {
            const p = Math.max(0, Math.min(1, pf.life / pf.maxLife));
            const spread = 1 - p;
            const isFreeze = pf.kind === 'freeze';
            ctx.save();
            ctx.translate(pf.x, pf.y);
            ctx.rotate(pf.ang);
            ctx.globalAlpha = p * 0.78;

            // 霧の扇形クラウド（スプレー＝クリーム白 / 冷却＝氷ブルー）
            const grad = ctx.createRadialGradient(18, 0, 4, 34, 0, 54 + spread * 18);
            if (isFreeze) {
                grad.addColorStop(0, 'rgba(185, 245, 255, 0.96)');
                grad.addColorStop(0.55, 'rgba(112, 185, 255, 0.62)');
                grad.addColorStop(1, 'rgba(130, 225, 255, 0)');
            } else {
                grad.addColorStop(0, 'rgba(255, 252, 235, 0.94)');
                grad.addColorStop(0.55, 'rgba(240, 248, 255, 0.58)');
                grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
            }
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, 62 + spread * 22, -0.48, 0.48);
            ctx.closePath();
            ctx.fill();

            // ミニスプレー缶シルエット（スプレー＝赤 / 冷却＝水色）
            ctx.globalAlpha = Math.min(1, p * 1.4);
            ctx.fillStyle = isFreeze ? '#2e9df7' : '#e74c3c';
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(-24, -8, 18, 16, 4);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f5f6fa';
            ctx.fillRect(-6, -4, 6, 8);
            ctx.restore();
        });
    }

    // タイトル画面専用の透過ステージ描画（中央UIの周りをクモ2匹・G最大4匹・ネズミ2種・毒餌・スプレー/冷却が動き回る）
    function drawTitleStage(ctx, S) {
        if (!ctx || !S) return;
        ctx.clearRect(0, 0, S.W, S.H);

        (S.traps || []).forEach(t => drawTrap(ctx, t, null));

        (S.enemies || []).forEach(e => {
            drawCockroach(ctx, e.x, e.y, e.angle, e.scale, e.color1, e.color2, e.legPhase, {
                type: e.type,
                hit: e.hitFlash > 0,
                frozen: e.freezeTimer > 0,
                poisoned: !!e.poisoned,
                armor: e.armor,
                domino: e.domino
            });
        });

        (S.smallMice || []).forEach(m => drawSmallMouse(ctx, m));
        (S.bigMice || []).forEach(m => drawBigMouse(ctx, m));
        (S.spiders || []).forEach(sp => drawSpider(ctx, sp));
        drawSprayPuffs(ctx, S.sprayPuffs);

        (S.particles || []).forEach(p => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        });

        (S.popups || []).forEach(pop => {
            ctx.save();
            ctx.globalAlpha = Math.max(0, pop.life);
            ctx.font = `900 ${pop.size}px sans-serif`; ctx.textAlign = 'center';
            ctx.lineWidth = 3.5; ctx.strokeStyle = '#1b0f08';
            ctx.strokeText(pop.text, pop.x, pop.y);
            ctx.fillStyle = pop.color;
            ctx.fillText(pop.text, pop.x, pop.y);
            ctx.restore();
        });
    }

    return { loadImages, draw, drawPestIcon, drawSpeciesIcon, getPestIconDataUrl, getSpeciesIconDataUrl, drawTitleStage };
})();