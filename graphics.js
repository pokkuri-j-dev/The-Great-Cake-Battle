(function (global) {
  "use strict";

  var C = null;
  var app = null;
  var textures = {};
  var layers = {};
  var maps = {
    poops: new Map(),
    traps: new Map(),
    eggs: new Map(),
    spiders: new Map(),
    roaches: new Map(),
    rats: new Map()
  };

  var bgSprite = null;
  var bgOverlayGfx = null;
  var cakeContainer = null;
  var cakeSprite = null;
  var cakeGfx = null;
  var warnGfx = null;
  var previewGfx = null;
  var smokeGfx = null;
  var giantContainer = null;
  var giantSprite = null;
  var giantGfx = null;

  var effects = [];
  var texts = [];

  /* 完全オフライン対応（file://でも動く）画像ローダー：無ければ無言で図形描画へフォールバック */
  function loadOptionalTextures(assetMap) {
    if (!assetMap) return;
    Object.keys(assetMap).forEach(function (key) {
      var url = assetMap[key];
      if (!url) return;
      var img = new Image();
      img.onload = function () {
        if (img.naturalWidth > 0) {
          textures[key] = PIXI.Texture.from(img);
          if (key === "bg_table" && bgSprite) {
            bgSprite.texture = textures[key];
            bgSprite.width = C.W;
            bgSprite.height = C.H;
            bgSprite.visible = true;
          }
        }
      };
      img.onerror = function () {
        // 画像未配置は正常動作として図形描画を使用
      };
      img.src = url;
    });
  }

  function applySpriteTexture(sprite, key, targetW, targetH) {
    var tex = textures[key];
    if (!tex) {
      sprite.visible = false;
      return false;
    }
    if (sprite.texture !== tex) {
      sprite.texture = tex;
    }
    sprite.width = targetW;
    sprite.height = targetH;
    sprite.visible = true;
    return true;
  }

  function init(canvas, config) {
    C = config;
    app = new PIXI.Application({
      view: canvas,
      width: C.W,
      height: C.H,
      backgroundColor: 0x6f472b,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: false
    });

    layers.bg = new PIXI.Container();
    layers.poop = new PIXI.Container();
    layers.trap = new PIXI.Container();
    layers.egg = new PIXI.Container();
    layers.cake = new PIXI.Container();
    layers.entity = new PIXI.Container();
    layers.warn = new PIXI.Container();
    layers.fx = new PIXI.Container();
    layers.preview = new PIXI.Container();
    layers.gameover = new PIXI.Container();

    app.stage.addChild(
      layers.bg,
      layers.poop,
      layers.trap,
      layers.egg,
      layers.cake,
      layers.entity,
      layers.warn,
      layers.fx,
      layers.preview,
      layers.gameover
    );

    buildBackground();

    cakeContainer = new PIXI.Container();
    cakeGfx = new PIXI.Graphics();
    cakeSprite = new PIXI.Sprite();
    cakeSprite.anchor.set(0.5);
    cakeSprite.visible = false;
    cakeContainer.addChild(cakeGfx, cakeSprite);
    layers.cake.addChild(cakeContainer);

    warnGfx = new PIXI.Graphics();
    layers.warn.addChild(warnGfx);

    previewGfx = new PIXI.Graphics();
    layers.preview.addChild(previewGfx);

    smokeGfx = new PIXI.Graphics();
    layers.fx.addChild(smokeGfx);

    giantContainer = new PIXI.Container();
    giantGfx = new PIXI.Graphics();
    giantSprite = new PIXI.Sprite();
    giantSprite.anchor.set(0.5);
    giantSprite.visible = false;
    giantContainer.addChild(giantGfx, giantSprite);
    layers.gameover.addChild(giantContainer);

    loadOptionalTextures(C.ASSETS);
  }

  function buildBackground() {
    var wood = new PIXI.Graphics();
    wood.beginFill(0x8d5e3a);
    wood.drawRect(0, 0, C.W, C.H);
    wood.endFill();

    var plankW = 60;
    for (var px = 0; px < C.W; px += plankW) {
      wood.beginFill(((px / plankW) % 2 === 0) ? 0x956540 : 0x865836);
      wood.drawRect(px, 0, plankW, C.H);
      wood.endFill();
      wood.lineStyle(1, 0x623d22, 0.35);
      wood.moveTo(px, 0);
      wood.lineTo(px, C.H);
    }

    wood.lineStyle(1, 0x5c381f, 0.16);
    for (var lx = 12; lx < C.W; lx += 22) {
      wood.moveTo(lx, 0);
      for (var ly = 40; ly <= C.H; ly += 40) {
        wood.lineTo(lx + Math.sin(ly * 0.02 + lx) * 4, ly);
      }
    }

    bgSprite = new PIXI.Sprite();
    bgSprite.visible = false;

    // 背景画像があっても常に上に乗るガイド線（外周トラック・危険ゾーン・侵入矢印）
    bgOverlayGfx = new PIXI.Graphics();
    bgOverlayGfx.lineStyle(6, 0x4d2e18, 0.88);
    bgOverlayGfx.drawRect(3, 3, C.W - 6, C.H - 6);

    var t = C.TRACK;
    bgOverlayGfx.lineStyle(10, 0x3b2212, 0.2);
    bgOverlayGfx.drawRoundedRect(t.left, t.top, t.right - t.left, t.bottom - t.top, 14);
    bgOverlayGfx.lineStyle(1.5, 0xe8c9a1, 0.34);
    bgOverlayGfx.drawRoundedRect(t.left, t.top, t.right - t.left, t.bottom - t.top, 14);

    // おやつ危険ゾーン（赤い点線）
    var cx = C.CAKE.x;
    var cy = C.CAKE.y;
    var dr = C.CAKE.dangerR;
    var segs = 32;
    bgOverlayGfx.lineStyle(2, 0xff5252, 0.58);
    for (var i = 0; i < segs; i += 2) {
      var a1 = (i / segs) * Math.PI * 2;
      var a2 = ((i + 1) / segs) * Math.PI * 2;
      bgOverlayGfx.moveTo(cx + Math.cos(a1) * dr, cy + Math.sin(a1) * dr);
      bgOverlayGfx.lineTo(cx + Math.cos(a2) * dr, cy + Math.sin(a2) * dr);
    }

    bgOverlayGfx.lineStyle(0);
    bgOverlayGfx.beginFill(0x3a1c0d, 0.3);
    drawArrowHint(bgOverlayGfx, 90, C.H - 12, -Math.PI / 2);
    drawArrowHint(bgOverlayGfx, 180, C.H - 12, -Math.PI / 2);
    drawArrowHint(bgOverlayGfx, 270, C.H - 12, -Math.PI / 2);
    drawArrowHint(bgOverlayGfx, 12, 280, 0);
    drawArrowHint(bgOverlayGfx, C.W - 12, 280, Math.PI);
    bgOverlayGfx.endFill();

    layers.bg.addChild(wood, bgSprite, bgOverlayGfx);
  }

  function drawArrowHint(g, x, y, ang) {
    var s = 7;
    g.moveTo(x + Math.cos(ang) * s, y + Math.sin(ang) * s);
    g.lineTo(x + Math.cos(ang + 2.4) * s, y + Math.sin(ang + 2.4) * s);
    g.lineTo(x + Math.cos(ang - 2.4) * s, y + Math.sin(ang - 2.4) * s);
    g.closePath();
  }

  function drawCake(hp, maxHp, hurtTimer) {
    var ratio = Math.max(0, hp / maxHp);
    var cx = C.CAKE.x + (hurtTimer > 0 ? (Math.random() - 0.5) * 6 : 0);
    var cy = C.CAKE.y + (hurtTimer > 0 ? (Math.random() - 0.5) * 4 : 0);
    cakeContainer.x = cx;
    cakeContainer.y = cy;

    var g = cakeGfx;
    g.clear();

    if (ratio <= 0) {
      cakeSprite.visible = false;
      g.lineStyle(2, 0xd7ccc8);
      g.beginFill(0xfffdf9);
      g.drawEllipse(0, 4, 34, 24);
      g.endFill();
      return;
    }

    if (applySpriteTexture(cakeSprite, "cake", 68, 68)) {
      cakeSprite.tint = hurtTimer > 0 ? 0xff8a80 : 0xffffff;
      cakeSprite.alpha = 0.45 + 0.55 * ratio;
      return;
    }

    // 図形フォールバック（お皿＋ショートケーキ）
    g.beginFill(0x000000, 0.28);
    g.drawEllipse(2, 7, 36, 26);
    g.endFill();

    g.lineStyle(2, 0xd7ccc8);
    g.beginFill(0xfffdf9);
    g.drawEllipse(0, 4, 34, 24);
    g.endFill();

    g.lineStyle(1.5, 0x795548);
    g.beginFill(0xffefc5);
    g.drawRoundedRect(-22, -10, 44, 20, 6);
    g.endFill();

    g.lineStyle(0);
    g.beginFill(0xffffff);
    g.drawRoundedRect(-22, -14, 44, 10, 5);
    g.endFill();

    g.beginFill(0xff758f, 0.9);
    g.drawRect(-20, -2, 40, 4);
    g.endFill();

    var berries = ratio > 0.66 ? [-11, 0, 11] : (ratio > 0.33 ? [-8, 8] : [0]);
    for (var i = 0; i < berries.length; i++) {
      g.beginFill(0xe53935);
      g.drawCircle(berries[i], -16, 6);
      g.endFill();
      g.beginFill(0x43a047);
      g.drawEllipse(berries[i], -21, 3.5, 1.8);
      g.endFill();
    }

    if (ratio < 0.75) {
      g.beginFill(0xfffdf9);
      g.drawCircle(18, 2, 8);
      g.endFill();
    }
    if (ratio < 0.45) {
      g.beginFill(0xfffdf9);
      g.drawCircle(-17, 4, 9);
      g.endFill();
    }
  }

  function syncMap(map, items, container, createFn, updateFn) {
    var alive = new Set();
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      alive.add(item.id);
      var view = map.get(item.id);
      if (!view) {
        view = createFn(item);
        map.set(item.id, view);
        container.addChild(view.root);
      }
      updateFn(view, item);
    }
    map.forEach(function (view, id) {
      if (!alive.has(id)) {
        container.removeChild(view.root);
        view.root.destroy({ children: true });
        map.delete(id);
      }
    });
  }

  function createSimpleView() {
    var root = new PIXI.Container();
    var g = new PIXI.Graphics();
    root.addChild(g);
    return { root: root, g: g };
  }

  function createSpriteEntityView(withLabel) {
    var root = new PIXI.Container();
    var body = new PIXI.Container();
    var g = new PIXI.Graphics();
    var sprite = new PIXI.Sprite();
    sprite.anchor.set(0.5);
    sprite.visible = false;
    body.addChild(g, sprite);

    var ui = new PIXI.Graphics();
    root.addChild(body, ui);

    var label = null;
    if (withLabel) {
      label = new PIXI.Text("", new PIXI.TextStyle({
        fontSize: 11,
        fontWeight: "900",
        fill: 0xffffff,
        stroke: 0x000000,
        strokeThickness: 3
      }));
      label.anchor.set(0.5);
      root.addChild(label);
    }
    return { root: root, body: body, g: g, sprite: sprite, ui: ui, label: label };
  }

  function drawPoop(view, p, now) {
    var g = view.g;
    g.clear();
    view.root.x = p.x;
    view.root.y = p.y;
    var ready = p.dryTimer <= 0;

    if (p.poison) {
      var pulse = 1 + Math.sin(now * 9 + p.id) * 0.16;
      g.lineStyle(2, 0xe040fb, ready ? 0.9 : 0.45);
      g.drawCircle(0, 0, 9.5 * pulse);
      g.lineStyle(0);
      g.beginFill(0xaa00ff, ready ? 0.95 : 0.6);
      g.drawCircle(-2, 1, 3.8);
      g.drawCircle(3, 0, 3.5);
      g.drawCircle(0, -3, 3.2);
      g.endFill();
    } else {
      g.lineStyle(1.8, 0xffffff, ready ? 0.9 : 0.5);
      g.beginFill(0x3e2212, ready ? 0.95 : 0.65);
      g.drawEllipse(0, 1, 5.5, 4);
      g.endFill();
      if (ready) {
        g.lineStyle(1.2, 0xfff3c4, 0.72);
        var w = Math.sin(now * 6 + p.id) * 1.5;
        g.moveTo(-3, -4);
        g.lineTo(-3 + w, -9);
        g.moveTo(3, -4);
        g.lineTo(3 - w, -9);
      }
    }
  }

  function drawTrap(view, tr, now, oldestTrapId) {
    var g = view.g;
    var ui = view.ui;
    g.clear();
    ui.clear();
    view.root.x = tr.x;
    view.root.y = tr.y;
    view.label.text = "";

    if (tr.type === "sticky") {
      var maxC = C.UNITS.sticky.maxCatch;
      if (!applySpriteTexture(view.sprite, "sticky", 46, 36)) {
        g.beginFill(0x000000, 0.25);
        g.drawRoundedRect(-20, -14, 42, 32, 5);
        g.endFill();
        g.lineStyle(2, tr.usedCount >= maxC ? 0xef5350 : 0xf9a825);
        g.beginFill(0xfff176);
        g.drawRoundedRect(-21, -15, 42, 30, 5);
        g.endFill();
        g.beginFill(0x5d4037, 0.65);
        g.drawRect(-16, -9, 32, 18);
        g.endFill();
      }
      for (var i = 0; i < maxC; i++) {
        ui.beginFill(i < tr.usedCount ? 0x2e1508 : 0xffecb3);
        ui.drawCircle(-10 + i * 10, 0, 3.2);
        ui.endFill();
      }
      view.label.y = 22;
      view.label.style.fill = tr.usedCount >= maxC ? 0xff8a80 : 0xffffff;
      view.label.text = tr.usedCount + "/" + maxC;
    } else if (tr.type === "poison") {
      if (!applySpriteTexture(view.sprite, "poison", 34, 34)) {
        g.lineStyle(2, 0xd500f9);
        g.beginFill(0x2a1033);
        g.drawCircle(0, 0, 14);
        g.endFill();
        g.lineStyle(0);
        g.beginFill(0xe040fb, 0.9);
        g.drawCircle(0, 0, 7 + Math.sin(now * 5 + tr.id) * 1.2);
        g.endFill();
      }
      view.label.y = 20;
      view.label.style.fill = 0xf3e5f5;
      view.label.text = "毒" + tr.charges;
    } else if (tr.type === "mousetrap") {
      var isOldest = (tr.id === oldestTrapId);
      if (!applySpriteTexture(view.sprite, "mousetrap", 40, 30)) {
        g.beginFill(0x000000, 0.25);
        g.drawRoundedRect(-17, -11, 36, 26, 4);
        g.endFill();
        g.lineStyle(2, isOldest ? 0xff5252 : 0x6d4c41);
        g.beginFill(0xd7b382);
        g.drawRoundedRect(-18, -12, 36, 24, 4);
        g.endFill();
        g.lineStyle(2.5, 0x607d8b);
        g.moveTo(-12, 0);
        g.lineTo(12, 0);
        g.drawRect(-10, -8, 20, 16);
        g.lineStyle(0);
        g.beginFill(0xffd54f);
        g.drawPolygon([-5, 5, 5, 5, 1, -5]);
        g.endFill();
      } else if (isOldest) {
        ui.lineStyle(2, 0xff5252, 0.95);
        ui.drawRoundedRect(-21, -16, 42, 32, 5);
      }
      if (isOldest) {
        view.label.y = -21;
        view.label.style.fill = 0xff8a80;
        view.label.text = "最古";
      }
    }
  }

  function drawEgg(view, e, now) {
    var g = view.g;
    var ui = view.ui;
    g.clear();
    ui.clear();

    var warn = e.timer <= C.EGG.warnSec;
    var jx = warn ? Math.sin(now * 55 + e.id) * 2.5 : 0;
    var jy = warn ? Math.cos(now * 48 + e.id) * 1.5 : 0;
    view.root.x = e.x + jx;
    view.root.y = e.y + jy;

    var flash = warn && Math.sin(now * 22) > 0;
    if (applySpriteTexture(view.sprite, "egg", 24, 20)) {
      view.sprite.tint = e.paused > 0 ? 0x80deea : (flash ? 0xff5252 : 0xffffff);
    } else {
      g.lineStyle(2, e.paused > 0 ? 0x80deea : (flash ? 0xff1744 : 0x3e2723));
      g.beginFill(flash ? 0xff5252 : (e.paused > 0 ? 0x4dd0e1 : 0x6d4226));
      g.drawEllipse(0, 0, 9.5, 7);
      g.endFill();
      g.lineStyle(1, 0x2a1408, 0.7);
      g.moveTo(-4, -5); g.lineTo(-4, 5);
      g.moveTo(0, -6); g.lineTo(0, 6);
      g.moveTo(4, -5); g.lineTo(4, 5);
    }

    var prog = 1 - Math.max(0, e.timer / C.EGG.hatchSec);
    ui.beginFill(0x000000, 0.55);
    ui.drawRect(-12, 11, 24, 3.5);
    ui.endFill();
    ui.beginFill(warn ? 0xff1744 : (e.paused > 0 ? 0x4dd0e1 : 0xffca28));
    ui.drawRect(-12, 11, 24 * prog, 3.5);
    ui.endFill();
  }

  function drawSpider(view, sp, now) {
    var g = view.g;
    var ui = view.ui;
    g.clear();
    ui.clear();
    view.root.x = sp.x;
    view.root.y = sp.y;
    view.body.rotation = sp.angle || 0;

    if (applySpriteTexture(view.sprite, "spider", 48, 48)) {
      view.sprite.tint = sp.stunTimer > 0 ? 0x9e9e9e : 0xffffff;
    } else {
      // ローカル座標（右向き＝0rad）で描画し、body.rotationで回転
      var swing = Math.sin(now * 15 + sp.id) * (sp.holdingId ? 0.14 : 0.28);
      g.lineStyle(2.3, sp.stunTimer > 0 ? 0x9e9e9e : 0x3b2618);
      for (var side = -1; side <= 1; side += 2) {
        for (var j = 0; j < 4; j++) {
          var a = side * (0.55 + j * 0.42) + swing * (j % 2 === 0 ? 1 : -1) * side;
          g.moveTo(0, 0);
          g.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
          g.lineTo(Math.cos(a + side * 0.18) * 23, Math.sin(a + side * 0.18) * 23);
        }
      }
      g.lineStyle(1.4, 0x24150c);
      g.beginFill(sp.stunTimer > 0 ? 0xbdbdbd : 0x6f4e37);
      g.drawEllipse(-5, 0, 8.5, 7);
      g.endFill();
      g.beginFill(sp.stunTimer > 0 ? 0x9e9e9e : 0x4f3524);
      g.drawCircle(4, 0, 6);
      g.endFill();
      g.lineStyle(2, 0xffffff, 0.9);
      g.moveTo(2, -5);
      g.lineTo(2, 5);
    }

    if (sp.digestTimer > 0) {
      var dr = sp.digestTimer / C.UNITS.spider.digestSec;
      ui.lineStyle(3, 0xffca28, 0.95);
      ui.arc(0, 0, 23, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dr);
    }

    if (sp.hp < sp.maxHp) {
      ui.lineStyle(0);
      ui.beginFill(0x000000, 0.6);
      ui.drawRect(-14, -23, 28, 4);
      ui.endFill();
      ui.beginFill(sp.hp > 40 ? 0x76ff03 : 0xff5252);
      ui.drawRect(-14, -23, 28 * Math.max(0, sp.hp / sp.maxHp), 4);
      ui.endFill();
    }
  }

  function drawRoach(view, r, now) {
    var g = view.g;
    var ui = view.ui;
    g.clear();
    ui.clear();
    view.root.x = r.x;
    view.root.y = r.y;
    view.body.rotation = r.angle;
    view.label.text = "";

    var scale = r.buffed ? C.BUFF.sizeMult : 1;
    var rad = r.r * scale;

    // 状態オーラ（回転させないui層）
    if (r.buffed) {
      var ap = 1 + Math.sin(now * 12 + r.id) * 0.14;
      ui.lineStyle(2.5, 0xff1744, 0.85);
      ui.drawCircle(0, 0, (rad + 6) * ap);
    }
    if (r.poisoned) {
      ui.lineStyle(2.2, 0xe040fb, 0.9);
      ui.drawCircle(0, 0, rad + 3);
    }

    var texKey = r.buffed ? "roach_buff" : ("roach_" + r.kind);
    if (applySpriteTexture(view.sprite, texKey, rad * 2.8, rad * 2.4)) {
      view.sprite.tint = r.freezeTimer > 0 ? 0x80deea : (r.poisoned ? 0xea80fc : 0xffffff);
    } else {
      // ローカル座標（右向き＝0rad）で描画 → body.rotationで二重回転なし
      var bodyColor = 0x4b2b18;
      var shellHighlight = 0x7d4c2c;
      if (r.buffed) {
        bodyColor = 0x2a0808;
        shellHighlight = 0xb71c1c;
      } else if (r.kind === "baby") {
        bodyColor = 0x7a4828;
        shellHighlight = 0xa96f44;
      } else if (r.kind === "green") {
        bodyColor = 0x2e7d32;
        shellHighlight = 0x69f0ae;
      } else if (r.kind === "domino") {
        bodyColor = 0x1a1a1a;
        shellHighlight = 0x424242;
      } else if (r.kind === "armor") {
        bodyColor = 0x32221a;
        shellHighlight = 0x70513f;
      }

      var legSwing = r.freezeTimer > 0 ? 0 : Math.sin(now * (r.capturedBy ? 40 : 24) + r.id) * 0.25;
      g.lineStyle(r.kind === "baby" ? 1.1 : 1.7, 0x251208);
      for (var s = -1; s <= 1; s += 2) {
        for (var l = 0; l < 3; l++) {
          var la = s * (0.9 + l * 0.55) + legSwing * (l % 2 === 0 ? 1 : -1);
          g.moveTo(0, 0);
          g.lineTo(Math.cos(la) * rad * 1.45, Math.sin(la) * rad * 1.45);
        }
      }

      var antW = Math.sin(now * 16 + r.id) * 0.16;
      g.lineStyle(1.1, r.buffed ? 0xff5252 : 0x2f180b);
      for (var as = -1; as <= 1; as += 2) {
        var aa = as * (0.35 + antW);
        g.moveTo(rad * 0.7, 0);
        g.lineTo(Math.cos(aa) * rad * 2.0, Math.sin(aa) * rad * 2.0);
      }

      g.lineStyle(r.kind === "armor" ? 2.5 : 1.2, r.buffed ? 0xff5252 : 0x1b0e06);
      g.beginFill(bodyColor);
      g.drawEllipse(0, 0, rad * 1.15, rad * 0.75);
      g.endFill();

      g.lineStyle(0);
      g.beginFill(shellHighlight, 0.85);
      g.drawEllipse(-rad * 0.1, -rad * 0.15, rad * 0.65, rad * 0.3);
      g.endFill();

      if (r.kind === "domino") {
        g.beginFill(0xfff59d);
        g.drawCircle(-4, -3, 2.2);
        g.drawCircle(3, -2, 2.1);
        g.drawCircle(-1, 3, 2.0);
        g.drawCircle(5, 2, 1.8);
        g.endFill();
      }
      if (r.buffed) {
        g.beginFill(0xffeb3b);
        g.drawCircle(rad * 0.85, -3, 2);
        g.drawCircle(rad * 0.85, 3, 2);
        g.endFill();
      }
    }

    if (r.freezeTimer > 0) {
      ui.lineStyle(1.8, 0xe0f7fa);
      ui.beginFill(0x4dd0e1, 0.48);
      ui.drawRoundedRect(-rad * 1.25, -rad * 1.0, rad * 2.5, rad * 2.0, 4);
      ui.endFill();
    }

    view.label.y = -rad - 10;
    if (r.detourState === "pause") {
      view.label.style.fill = 0xffee58;
      view.label.text = "?";
    } else if (r.fleeTimer > 0) {
      view.label.style.fill = 0xff8a80;
      view.label.text = "!";
    }
  }

  function drawRat(view, rat, now) {
    var g = view.g;
    g.clear();
    view.root.x = rat.x;
    view.root.y = rat.y;
    view.body.rotation = rat.angle;

    var isDobu = rat.kind === "dobu";
    var texKey = isDobu ? "dobu" : "mouse";
    if (applySpriteTexture(view.sprite, texKey, isDobu ? 58 : 34, isDobu ? 42 : 24)) {
      return;
    }

    var sc = isDobu ? 1.55 : 0.92;
    g.lineStyle(isDobu ? 3.8 : 2.2, isDobu ? 0x616161 : 0xf48fb1);
    var tw = Math.sin(now * 20 + rat.id) * 5;
    g.moveTo(-12 * sc, 0);
    g.quadraticCurveTo(-20 * sc, tw, -27 * sc, -tw * 0.6);

    g.lineStyle(1.4, isDobu ? 0x212121 : 0x795548);
    g.beginFill(isDobu ? 0x424242 : 0xd7ccc8);
    g.drawEllipse(0, 0, 12 * sc, 7.5 * sc);
    g.endFill();

    g.beginFill(isDobu ? 0x37474f : 0xf8bbd0);
    g.drawCircle(7 * sc, -6.5 * sc, 3.6 * sc);
    g.drawCircle(7 * sc, 6.5 * sc, 3.6 * sc);
    g.endFill();

    g.lineStyle(0);
    g.beginFill(isDobu ? 0xff1744 : 0x212121);
    g.drawCircle(9.5 * sc, -2.5 * sc, 1.5 * sc);
    g.drawCircle(9.5 * sc, 2.5 * sc, 1.5 * sc);
    g.endFill();
    g.beginFill(0xff8a80);
    g.drawCircle(12.2 * sc, 0, 1.8 * sc);
    g.endFill();
  }

  function addRingFx(x, y, maxR, color, dur) {
    var g = new PIXI.Graphics();
    layers.fx.addChild(g);
    effects.push({ kind: "ring", g: g, x: x, y: y, maxR: maxR, color: color, t: 0, dur: dur || 0.25 });
  }

  function addBurstFx(x, y, color, count, speed) {
    for (var i = 0; i < count; i++) {
      var a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      var v = (speed || 70) * (0.6 + Math.random() * 0.7);
      var g = new PIXI.Graphics();
      g.beginFill(color);
      g.drawCircle(0, 0, 2.5 + Math.random() * 2.5);
      g.endFill();
      g.x = x;
      g.y = y;
      layers.fx.addChild(g);
      effects.push({
        kind: "dot",
        g: g,
        x: x,
        y: y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        t: 0,
        dur: 0.28 + Math.random() * 0.2
      });
    }
  }

  function addFloatText(x, y, str, color, size) {
    var tx = new PIXI.Text(str, new PIXI.TextStyle({
      fontSize: size || 13,
      fontWeight: "900",
      fill: color || 0xffffff,
      stroke: 0x1b0e06,
      strokeThickness: 3
    }));
    tx.anchor.set(0.5);
    tx.x = x;
    tx.y = y;
    layers.fx.addChild(tx);
    texts.push({ tx: tx, t: 0, dur: 0.72, vy: -34 });
  }

  function updateFx(dt) {
    for (var i = effects.length - 1; i >= 0; i--) {
      var fx = effects[i];
      fx.t += dt;
      var p = fx.t / fx.dur;
      if (p >= 1) {
        layers.fx.removeChild(fx.g);
        fx.g.destroy();
        effects.splice(i, 1);
        continue;
      }
      if (fx.kind === "ring") {
        fx.g.clear();
        fx.g.lineStyle(3 * (1 - p), fx.color, 1 - p);
        fx.g.drawCircle(fx.x, fx.y, fx.maxR * (0.25 + 0.75 * p));
      } else {
        fx.x += fx.vx * dt;
        fx.y += fx.vy * dt;
        fx.g.x = fx.x;
        fx.g.y = fx.y;
        fx.g.alpha = 1 - p;
      }
    }

    for (var j = texts.length - 1; j >= 0; j--) {
      var ft = texts[j];
      ft.t += dt;
      var tp = ft.t / ft.dur;
      if (tp >= 1) {
        layers.fx.removeChild(ft.tx);
        ft.tx.destroy();
        texts.splice(j, 1);
        continue;
      }
      ft.tx.y += ft.vy * dt;
      ft.tx.alpha = tp > 0.55 ? (1 - tp) / 0.45 : 1;
    }
  }

  function drawDobuWarnings(warnings, now) {
    var g = warnGfx;
    g.clear();
    if (!warnings || warnings.length === 0) return;

    for (var i = 0; i < warnings.length; i++) {
      var w = warnings[i];
      if (Math.sin(now * 24) <= -0.2) continue;
      g.lineStyle(3, 0xff1744, 0.9);
      var dx = w.tx - w.sx;
      var dy = w.ty - w.sy;
      var len = Math.hypot(dx, dy);
      var steps = Math.max(4, Math.floor(len / 18));
      for (var s = 0; s < steps; s += 2) {
        var t1 = s / steps;
        var t2 = Math.min(1, (s + 1) / steps);
        g.moveTo(w.sx + dx * t1, w.sy + dy * t1);
        g.lineTo(w.sx + dx * t2, w.sy + dy * t2);
      }
      g.drawCircle(w.tx, w.ty, 24);
      g.beginFill(0xff1744, 0.9);
      g.drawCircle(w.sx, w.sy, 10);
      g.endFill();
    }
  }

  function drawPreview(pointer, tool, canPlace) {
    var g = previewGfx;
    g.clear();
    if (!pointer || !pointer.active) return;

    if (tool === "newspaper" || tool === "spray" || tool === "freeze") {
      var r = C.WEAPONS[tool].radius;
      var col = tool === "freeze" ? 0x4dd0e1 : (tool === "spray" ? 0xfff176 : 0xffffff);
      g.lineStyle(2, col, 0.65);
      g.drawCircle(pointer.x, pointer.y, r);
    } else if (C.UNITS[tool]) {
      var ur = C.UNITS[tool].radius;
      var okCol = canPlace ? 0x76ff03 : 0xff1744;
      g.lineStyle(2, okCol, 0.85);
      g.beginFill(okCol, 0.22);
      g.drawCircle(pointer.x, pointer.y, ur);
      g.endFill();
      if (tool === "spider") {
        g.lineStyle(1.5, 0xfff59d, 0.45);
        g.drawCircle(pointer.x, pointer.y, C.UNITS.spider.aggroR);
      }
    }
  }

  function drawSmoke(timer) {
    var g = smokeGfx;
    g.clear();
    if (timer <= 0) return;
    var a = Math.min(0.72, (timer / C.WEAPONS.smoke.visualSec) * 0.9);
    g.beginFill(0xebeef0, a);
    g.drawRect(0, 0, C.W, C.H);
    g.endFill();
    for (var i = 0; i < 8; i++) {
      g.beginFill(0xffffff, a * 0.7);
      var rx = ((i * 71 + timer * 60) % (C.W + 60)) - 30;
      var ry = ((i * 97 + timer * 40) % (C.H + 60)) - 30;
      g.drawCircle(rx, ry, 55 + (i % 3) * 18);
      g.endFill();
    }
  }

  function drawGameoverGiant(progress) {
    var g = giantGfx;
    g.clear();
    if (progress <= 0) {
      giantSprite.visible = false;
      return;
    }
    var p = Math.min(1, progress / 0.55);
    var ease = p * p;
    var sc = 0.25 + ease * 4.2;
    var cx = C.W / 2;
    var cy = -40 + ease * (C.H * 0.52 + 40);
    giantContainer.x = cx;
    giantContainer.y = cy;

    if (applySpriteTexture(giantSprite, "giant_roach", 76 * sc, 76 * sc)) {
      return;
    }

    g.beginFill(0x211108, 0.95);
    g.drawEllipse(0, 0, 26 * sc, 36 * sc);
    g.endFill();
    g.beginFill(0x5c341a, 0.85);
    g.drawEllipse(-28 * sc, 2 * sc, 24 * sc, 10 * sc);
    g.drawEllipse(28 * sc, 2 * sc, 24 * sc, 10 * sc);
    g.endFill();
    g.lineStyle(2.5 * Math.min(sc, 2.5), 0x1a0b04);
    g.moveTo(-8 * sc, -30 * sc); g.lineTo(-26 * sc, -52 * sc);
    g.moveTo(8 * sc, -30 * sc); g.lineTo(26 * sc, -52 * sc);
  }

  function render(state, dt, now) {
    drawCake(state.cakeHp, C.CAKE.maxHp, state.cakeHurtTimer);

    var mCount = 0;
    var firstM = null;
    for (var k = 0; k < state.traps.length; k++) {
      if (state.traps[k].type === "mousetrap") {
        if (!firstM) firstM = state.traps[k].id;
        mCount++;
      }
    }
    var oldestTrapId = mCount >= C.MAX_MOUSETRAPS ? firstM : null;

    syncMap(maps.poops, state.poops, layers.poop, createSimpleView, function (v, p) { drawPoop(v, p, now); });
    syncMap(maps.traps, state.traps, layers.trap, function () { return createSpriteEntityView(true); }, function (v, tr) { drawTrap(v, tr, now, oldestTrapId); });
    syncMap(maps.eggs, state.eggs, layers.egg, function () { return createSpriteEntityView(false); }, function (v, e) { drawEgg(v, e, now); });
    syncMap(maps.spiders, state.spiders, layers.entity, function () { return createSpriteEntityView(false); }, function (v, sp) { drawSpider(v, sp, now); });
    syncMap(maps.roaches, state.roaches, layers.entity, function () { return createSpriteEntityView(true); }, function (v, r) { drawRoach(v, r, now); });
    syncMap(maps.rats, state.rats, layers.entity, function () { return createSpriteEntityView(false); }, function (v, rat) { drawRat(v, rat, now); });

    drawDobuWarnings(state.dobuWarnings, now);
    drawPreview(state.pointer, state.tool, state.canPlace);
    drawSmoke(state.smokeTimer);
    drawGameoverGiant(state.gameoverTimer);
    updateFx(dt);
  }

  function clearFx() {
    for (var i = 0; i < effects.length; i++) {
      layers.fx.removeChild(effects[i].g);
      effects[i].g.destroy();
    }
    effects = [];
    for (var j = 0; j < texts.length; j++) {
      layers.fx.removeChild(texts[j].tx);
      texts[j].tx.destroy();
    }
    texts = [];
  }

  function shakeStage(power) {
    if (!app) return;
    app.stage.x = (Math.random() - 0.5) * power;
    app.stage.y = (Math.random() - 0.5) * power;
  }

  function resetStagePos() {
    if (!app) return;
    app.stage.x = 0;
    app.stage.y = 0;
  }

  global.GameGraphics = {
    init: init,
    render: render,
    addRingFx: addRingFx,
    addBurstFx: addBurstFx,
    addFloatText: addFloatText,
    clearFx: clearFx,
    shakeStage: shakeStage,
    resetStagePos: resetStagePos
  };
})(window);