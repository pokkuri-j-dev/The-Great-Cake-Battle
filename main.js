(function () {
  "use strict";

  var C = window.GAME_CONFIG;
  var A = window.GAME_AUDIO;
  var G = window.GameGraphics;

  var els = {};
  var mode = "SPLASH"; // SPLASH | TITLE | DEMO | RANKING | PLAYING | GAMEOVER_ANIM | RESULT
  var modeTimer = 0;
  var nextId = 1;
  var lastTime = 0;
  var nowSec = 0;

  var state = createEmptyState();
  var pointer = { active: false, down: false, x: C.W / 2, y: C.H / 2, repeatTimer: 0 };
  var shakeTimer = 0;
  var alertTimer = 0;
  var toastTimer = 0;
  var eggWarnTick = 0;
  var demoAiTimer = 0;

  function createEmptyState() {
    return {
      wave: 1,
      score: 0,
      money: C.START_MONEY,
      kills: 0,
      cakeHp: C.CAKE.maxHp,
      cakeHurtTimer: 0,
      tool: "newspaper",
      newspaperCd: 0,
      smokeLeft: 1,
      smokeTimer: 0,
      mousetrapCd: 0,
      waveQuota: 14,
      waveSpawned: 0,
      spawnTimer: 1.0,
      mouseTimer: 13.0,
      dobuTimer: 18.0,
      gameoverTimer: 0,
      roaches: [],
      eggs: [],
      poops: [],
      traps: [],
      spiders: [],
      rats: [],
      dobuWarnings: [],
      pointer: pointer,
      canPlace: true
    };
  }

  function cacheDom() {
    els.canvas = document.getElementById("game-canvas");
    els.hudWave = document.getElementById("hud-wave");
    els.hudScore = document.getElementById("hud-score");
    els.hudMoney = document.getElementById("hud-money");
    els.hudHpBar = document.getElementById("hud-hp-bar");
    els.hudHpText = document.getElementById("hud-hp-text");
    els.hudWaveLeft = document.getElementById("hud-wave-left");
    els.btnMute = document.getElementById("btn-mute");
    els.alert = document.getElementById("alert-banner");
    els.toast = document.getElementById("wave-toast");
    els.dizzy = document.getElementById("dizzy-overlay");
    els.screenSplash = document.getElementById("screen-splash");
    els.screenTitle = document.getElementById("screen-title");
    els.demoBanner = document.getElementById("demo-banner");
    els.screenRanking = document.getElementById("screen-ranking");
    els.screenResult = document.getElementById("screen-result");
    els.rankingList = document.getElementById("ranking-list");
    els.resScore = document.getElementById("res-score");
    els.resWave = document.getElementById("res-wave");
    els.resKills = document.getElementById("res-kills");
    els.rankForm = document.getElementById("rank-entry-form");
    els.rankInText = document.getElementById("rank-in-text");
    els.nameInput = document.getElementById("player-name-input");
    els.smokeMeta = document.getElementById("smoke-meta");
    els.spiderMeta = document.getElementById("spider-meta");
    els.trapMeta = document.getElementById("trap-meta");
    els.btnSmoke = document.getElementById("btn-smoke");
    els.toolBtns = Array.prototype.slice.call(document.querySelectorAll(".tool-btn"));
  }

  /* ランキング管理 */
  function loadRanking() {
    try {
      var raw = localStorage.getItem(C.STORAGE_RANK_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return [
      { name: "ぽっくりJ", score: 4200, wave: 4 },
      { name: "軍曹ファン", score: 2600, wave: 3 },
      { name: "スイーツ守", score: 1500, wave: 2 }
    ];
  }

  function saveRanking(list) {
    try {
      localStorage.setItem(C.STORAGE_RANK_KEY, JSON.stringify(list.slice(0, C.RANK_MAX)));
    } catch (e) {}
  }

  function getSavedName() {
    try {
      return localStorage.getItem(C.STORAGE_NAME_KEY) || "";
    } catch (e) {
      return "";
    }
  }

  function saveName(name) {
    try {
      localStorage.setItem(C.STORAGE_NAME_KEY, name);
    } catch (e) {}
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (m) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[m];
    });
  }

  function renderRankingList() {
    var list = loadRanking();
    els.rankingList.innerHTML = "";
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      var li = document.createElement("li");
      li.className = "ranking-item";
      li.innerHTML =
        "<span class=\"r-rank\">" + (i + 1) + ".</span>" +
        "<span class=\"r-name\">" + escapeHtml(item.name || "ななし") + "</span>" +
        "<span class=\"r-wave\">W" + (item.wave || 1) + "</span>" +
        "<span class=\"r-score\">" + (item.score || 0).toLocaleString() + "</span>";
      els.rankingList.appendChild(li);
    }
  }

  function getRankPosition(score) {
    if (score <= 0) return -1;
    var list = loadRanking();
    for (var i = 0; i < list.length; i++) {
      if (score > (list[i].score || 0)) return i;
    }
    return list.length < C.RANK_MAX ? list.length : -1;
  }

  /* 画面遷移 */
  function setMode(nextMode) {
    mode = nextMode;
    modeTimer = 0;
    pointer.down = false;

    els.screenSplash.classList.toggle("hidden", mode !== "SPLASH");
    els.screenTitle.classList.toggle("hidden", mode !== "TITLE");
    els.demoBanner.classList.toggle("hidden", mode !== "DEMO");
    els.screenRanking.classList.toggle("hidden", mode !== "RANKING");
    els.screenResult.classList.toggle("hidden", mode !== "RESULT");
    els.dizzy.classList.toggle("hidden", mode !== "GAMEOVER_ANIM");

    if (mode === "RANKING") {
      renderRankingList();
    } else if (mode === "DEMO") {
      setupDemo();
    } else if (mode === "PLAYING") {
      startNewGame();
    }
    updateHud();
  }

  function startNewGame() {
    A.unlock();
    G.clearFx();
    state = createEmptyState();
    selectTool("newspaper", true);
    showToast("WAVE 1 スタート！");
    spawnRoach("normal");
    spawnRoach("normal");
    state.waveSpawned = 2;
    updateHud();
  }

  function setupDemo() {
    G.clearFx();
    state = createEmptyState();
    state.money = 999;
    placeUnit("sticky", 180, 210, true);
    placeUnit("poison", 112, 260, true);
    placeUnit("spider", 242, 198, true);
    placeUnit("mousetrap", 338, 120, true);
    spawnEgg(150, 320, true);
    for (var i = 0; i < 4; i++) spawnRoach("normal");
    spawnRoach("green");
    spawnMouse();
    demoAiTimer = 0.8;
  }

  function updateHud() {
    els.hudWave.textContent = state.wave;
    els.hudScore.textContent = state.score.toLocaleString();
    els.hudMoney.textContent = "¥" + state.money;
    var pct = Math.max(0, (state.cakeHp / C.CAKE.maxHp) * 100);
    els.hudHpBar.style.width = pct + "%";
    els.hudHpText.textContent = Math.max(0, Math.ceil(state.cakeHp)) + "/" + C.CAKE.maxHp;

    var left = Math.max(0, state.waveQuota - state.waveSpawned) + state.roaches.length;
    els.hudWaveLeft.textContent = "残" + left;

    els.smokeMeta.textContent = state.smokeLeft > 0 ? "残" + state.smokeLeft : "済";
    els.btnSmoke.classList.toggle("disabled", state.smokeLeft <= 0);

    els.spiderMeta.textContent = "¥" + C.UNITS.spider.cost + " " + state.spiders.length + "/" + C.MAX_SPIDERS;
    var mtCount = countTraps("mousetrap");
    var cdTxt = state.mousetrapCd > 0 ? " CD" + Math.ceil(state.mousetrapCd) : "";
    els.trapMeta.textContent = "¥" + C.UNITS.mousetrap.cost + " " + mtCount + "/" + C.MAX_MOUSETRAPS + cdTxt;
  }

  function showAlert(msg, sec) {
    els.alert.textContent = msg;
    els.alert.classList.remove("hidden");
    alertTimer = sec || 2.2;
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove("hidden");
    toastTimer = 1.6;
  }

  function countTraps(type) {
    var c = 0;
    for (var i = 0; i < state.traps.length; i++) {
      if (state.traps[i].type === type) c++;
    }
    return c;
  }

  function selectTool(toolName, silent) {
    if (toolName === "smoke") {
      if (mode === "PLAYING") fireSmokeBomb();
      return;
    }
    state.tool = toolName;
    for (var i = 0; i < els.toolBtns.length; i++) {
      els.toolBtns[i].classList.toggle("active", els.toolBtns[i].dataset.tool === toolName);
    }
    if (!silent) A.playSelect();
  }

  /* スポーン系 */
  function randEdgeSpawn() {
    var r = Math.random();
    if (r < 0.62) {
      return { x: 24 + Math.random() * (C.W - 48), y: C.H + 14 };
    } else if (r < 0.81) {
      return { x: -14, y: 190 + Math.random() * (C.H - 210) };
    }
    return { x: C.W + 14, y: 190 + Math.random() * (C.H - 210) };
  }

  function spawnRoach(kind, xOverride, yOverride) {
    var spec = C.ROACH_TYPES[kind] || C.ROACH_TYPES.normal;
    var pos = (typeof xOverride === "number") ? { x: xOverride, y: yOverride } : randEdgeSpawn();
    var isWary = (kind === "normal") && (Math.random() < C.WARY.chance);
    var waveHpMult = 1 + Math.max(0, state.wave - 1) * 0.08;
    var roach = {
      id: nextId++,
      alive: true,
      kind: kind,
      x: pos.x,
      y: pos.y,
      angle: -Math.PI / 2,
      r: spec.r,
      hp: Math.round(spec.hp * waveHpMult),
      maxHp: Math.round(spec.hp * waveHpMult),
      speed: spec.speed * (0.94 + Math.random() * 0.14),
      money: spec.money,
      score: spec.score,
      cakeDmg: spec.cakeDmg,
      attackInterval: spec.attackInterval,
      attackTimer: 0,
      kbResist: spec.kbResist,
      newspaperMult: spec.newspaperMult || 1,
      healCake: spec.healCake || 0,
      canLayEgg: spec.canLayEgg,
      canPoop: spec.canPoop,
      wary: isWary,
      detourState: "none",
      detourTimer: 0,
      detourDir: Math.random() < 0.5 ? -1 : 1,
      buffed: false,
      poisoned: false,
      fleeTimer: 0,
      freezeTimer: 0,
      trappedBy: null,
      capturedBy: null,
      eggTimer: 4.5 + Math.random() * 4.5,
      poopTimer: 3.5 + Math.random() * 3.5,
      zigPhase: Math.random() * Math.PI * 2
    };
    state.roaches.push(roach);
    return roach;
  }

  function spawnEgg(x, y, force) {
    if (!force && state.eggs.length >= C.MAX_EGGS) return;
    if (y < C.CAKE.y + C.CAKE.dangerR + 8) return;
    state.eggs.push({
      id: nextId++,
      x: clamp(x, 34, C.W - 34),
      y: clamp(y, 145, C.H - 28),
      timer: C.EGG.hatchSec,
      paused: 0
    });
    if (mode === "PLAYING") {
      G.addFloatText(x, y - 14, "産卵!", 0xffcc80, 11);
    }
  }

  function spawnPoop(x, y, ownerId, isPoison) {
    if (state.poops.length >= C.POOP.maxCount) {
      state.poops.shift();
    }
    state.poops.push({
      id: nextId++,
      x: clamp(x, 22, C.W - 22),
      y: clamp(y, 130, C.H - 20),
      ownerId: ownerId,
      poison: !!isPoison,
      dryTimer: C.POOP.dryTime,
      life: C.POOP.lifeTime
    });
  }

  function spawnMouse() {
    var t = C.TRACK;
    var cw = Math.random() < 0.5;
    state.rats.push({
      id: nextId++,
      kind: "mouse",
      cw: cw,
      x: cw ? t.left : t.right,
      y: t.bottom,
      edge: cw ? "left" : "right",
      angle: -Math.PI / 2,
      bitThisLap: false
    });
    showAlert("⚠ ハツカネズミ侵入！外周にネズミ捕りを", 2.4);
  }

  function scheduleDobuWarning() {
    if (state.spiders.length === 0) return;
    var target = state.spiders[Math.floor(Math.random() * state.spiders.length)];
    var leftEdge = Math.random() < 0.5;
    var sx = leftEdge ? 8 : C.W - 8;
    var sy = clamp(target.y + (Math.random() - 0.5) * 90, 140, C.H - 30);
    state.dobuWarnings.push({
      id: nextId++,
      sx: sx,
      sy: sy,
      tx: target.x,
      ty: target.y,
      targetSpiderId: target.id,
      timer: C.DOBU.telegraphSec
    });
    if (mode === "PLAYING") A.playDobuWarn();
    showAlert("❗ ドブネズミ接近！軍曹が狙われている！", 2.2);
  }

  /* 設置 */
  function canPlaceUnit(tool, x, y) {
    if (!C.UNITS[tool]) return false;
    var spec = C.UNITS[tool];
    if (mode === "PLAYING" && state.money < spec.cost) return false;
    if (tool === "spider" && state.spiders.length >= C.MAX_SPIDERS) return false;
    if (tool === "mousetrap" && state.mousetrapCd > 0) return false;
    if (x < 18 || x > C.W - 18 || y < 18 || y > C.H - 18) return false;
    if (Math.hypot(x - C.CAKE.x, y - C.CAKE.y) < C.CAKE.r + 16) return false;
    return true;
  }

  function placeUnit(tool, x, y, free) {
    if (!free && !canPlaceUnit(tool, x, y)) {
      if (mode === "PLAYING") A.playError();
      return false;
    }
    var spec = C.UNITS[tool];
    if (!free) state.money -= spec.cost;

    if (tool === "spider") {
      state.spiders.push({
        id: nextId++,
        x: x,
        y: y,
        homeX: x,
        homeY: y,
        hp: spec.hp,
        maxHp: spec.hp,
        angle: Math.PI / 2,
        holdingId: null,
        eatTimer: 0,
        digestTimer: 0,
        stunTimer: 0
      });
    } else if (tool === "mousetrap") {
      // 最大3個FIFO：4個目を置くと一番古いネズミ捕りが消える
      var mTraps = state.traps.filter(function (tr) { return tr.type === "mousetrap"; });
      if (mTraps.length >= C.MAX_MOUSETRAPS) {
        var oldest = mTraps[0];
        var idx = state.traps.indexOf(oldest);
        if (idx >= 0) {
          state.traps.splice(idx, 1);
          G.addBurstFx(oldest.x, oldest.y, 0xd7ccc8, 7, 50);
          G.addFloatText(oldest.x, oldest.y - 12, "入替", 0xffe082, 11);
        }
      }
      state.traps.push({ id: nextId++, type: "mousetrap", x: x, y: y });
    } else if (tool === "sticky") {
      state.traps.push({ id: nextId++, type: "sticky", x: x, y: y, caught: [], usedCount: 0 });
    } else if (tool === "poison") {
      state.traps.push({ id: nextId++, type: "poison", x: x, y: y, charges: spec.charges });
    }

    if (!free) {
      A.playPlace();
      G.addRingFx(x, y, spec.radius + 10, 0x76ff03, 0.22);
      updateHud();
    }
    return true;
  }

  /* 手動武器 */
  function fireNewspaper(x, y, isDemo) {
    var w = C.WEAPONS.newspaper;
    if (!isDemo && state.newspaperCd > 0) return;
    if (!isDemo) {
      state.newspaperCd = w.cooldown;
      A.playSlap();
    }
    G.addRingFx(x, y, w.radius, 0xffffff, 0.16);
    G.addBurstFx(x, y, 0xffe0b2, 5, 60);

    if (!isDemo && Math.hypot(x - C.CAKE.x, y - C.CAKE.y) < C.CAKE.dangerR) {
      hurtCake(w.cakeDamage, true);
      state.score = Math.max(0, state.score - w.cakeScorePenalty);
      G.addFloatText(x, y - 10, "ケーキ潰れ! -" + w.cakeScorePenalty, 0xff5252, 11);
    }

    // ネズミには武器無効
    for (var ri = 0; ri < state.rats.length; ri++) {
      var rat = state.rats[ri];
      if (Math.hypot(rat.x - x, rat.y - y) < w.radius + 14) {
        if (!isDemo) A.playClang();
        G.addFloatText(rat.x, rat.y - 16, "カキン!無効", 0xb0bec5, 11);
      }
    }

    // 卵を叩き潰すとボーナス
    for (var ei = state.eggs.length - 1; ei >= 0; ei--) {
      var egg = state.eggs[ei];
      if (Math.hypot(egg.x - x, egg.y - y) < w.radius + 10) {
        state.eggs.splice(ei, 1);
        state.money += w.eggBonusMoney;
        state.score += w.eggBonusScore;
        if (!isDemo) A.playEggCrack();
        G.addBurstFx(egg.x, egg.y, 0xffd54f, 10, 85);
        G.addFloatText(egg.x, egg.y - 10, "卵撃破! +" + w.eggBonusScore, 0xffeb3b, 12);
      }
    }

    // 配列破壊を避けるためスナップショットで判定
    var snapshot = state.roaches.slice();
    for (var i = 0; i < snapshot.length; i++) {
      var r = snapshot[i];
      if (!r.alive) continue;
      if (Math.hypot(r.x - x, r.y - y) > w.radius + r.r * (r.buffed ? C.BUFF.sizeMult : 1)) continue;

      if (r.kind === "armor" && r.freezeTimer <= 0) {
        if (!isDemo) A.playClang();
        G.addFloatText(r.x, r.y - 14, "硬い!", 0xd7ccc8, 11);
        r.hp -= Math.max(1, Math.round(w.damage * r.newspaperMult));
      } else if (r.freezeTimer > 0 && r.kind === "baby") {
        shatterFrozenBabies(r.x, r.y, isDemo);
        continue;
      } else {
        var dmg = w.damage * (r.freezeTimer > 0 ? w.freezeCritMult : 1);
        r.hp -= dmg;
        if (r.freezeTimer > 0) {
          if (!isDemo) A.playShatter();
          G.addFloatText(r.x, r.y - 16, "クリティカル!", 0x80deea, 12);
          r.freezeTimer = 0;
        }
      }

      var resist = r.buffed ? C.BUFF.kbResist : r.kbResist;
      var kb = w.knockback * (1 - resist);
      if (kb > 2 && !r.trappedBy && !r.capturedBy) {
        r.y = Math.min(C.H - 8, r.y + kb);
      }
      if (r.hp <= 0) killRoach(r, isDemo);
    }
  }

  function shatterFrozenBabies(ox, oy, isDemo) {
    var rad = C.WEAPONS.newspaper.babyChainR;
    var targets = state.roaches.filter(function (r) {
      return r.alive && r.kind === "baby" && r.freezeTimer > 0 && Math.hypot(r.x - ox, r.y - oy) <= rad;
    });
    if (targets.length === 0) return;

    for (var i = 0; i < targets.length; i++) {
      G.addBurstFx(targets[i].x, targets[i].y, 0x80deea, 6, 95);
      killRoach(targets[i], isDemo);
    }
    if (!isDemo) A.playShatter();
    G.addRingFx(ox, oy, rad, 0x80deea, 0.28);
    G.addFloatText(ox, oy - 14, targets.length > 1 ? targets.length + "連パリン!" : "パリン!", 0x84ffff, 13);
  }

  function fireSpray(x, y, isDemo) {
    var w = C.WEAPONS.spray;
    if (!isDemo) {
      if (state.money < w.cost) {
        A.playError();
        return;
      }
      state.money -= w.cost;
      A.playSpray();
    }
    G.addRingFx(x, y, w.radius, 0xfff176, 0.2);
    G.addBurstFx(x, y, 0xfff9c4, 6, 65);

    if (!isDemo && Math.hypot(x - C.CAKE.x, y - C.CAKE.y) < C.CAKE.dangerR) {
      hurtCake(w.cakeDamage, true);
      G.addFloatText(C.CAKE.x, C.CAKE.y - 24, "汚染!", 0xff8a80, 11);
    }

    for (var si = state.spiders.length - 1; si >= 0; si--) {
      var sp = state.spiders[si];
      if (Math.hypot(sp.x - x, sp.y - y) < w.radius + 14) {
        hurtSpider(sp, w.spiderDamage, isDemo);
        sp.stunTimer = C.UNITS.spider.hurtStunSec;
        releaseHolding(sp);
        G.addFloatText(sp.x, sp.y - 20, "ゲホッ!", 0xffcc80, 12);
      }
    }

    var snapshot = state.roaches.slice();
    for (var i = 0; i < snapshot.length; i++) {
      var r = snapshot[i];
      if (!r.alive) continue;
      if (Math.hypot(r.x - x, r.y - y) <= w.radius + r.r) {
        r.hp -= w.damage;
        if (!r.trappedBy && !r.capturedBy && r.freezeTimer <= 0) {
          r.fleeTimer = w.fleeSec;
        }
        if (r.hp <= 0) killRoach(r, isDemo);
      }
    }
  }

  function fireFreeze(x, y, isDemo) {
    var w = C.WEAPONS.freeze;
    if (!isDemo) {
      if (state.money < w.cost) {
        A.playError();
        return;
      }
      state.money -= w.cost;
      A.playFreeze();
    }
    G.addRingFx(x, y, w.radius, 0x4dd0e1, 0.28);
    G.addBurstFx(x, y, 0xb2ebf2, 8, 60);

    for (var ei = 0; ei < state.eggs.length; ei++) {
      var e = state.eggs[ei];
      if (Math.hypot(e.x - x, e.y - y) <= w.radius + 8) {
        e.paused = Math.max(e.paused, w.eggPauseSec);
      }
    }

    var snapshot = state.roaches.slice();
    for (var i = 0; i < snapshot.length; i++) {
      var r = snapshot[i];
      if (!r.alive) continue;
      if (Math.hypot(r.x - x, r.y - y) <= w.radius + r.r) {
        r.hp -= w.damage;
        r.freezeTimer = Math.max(r.freezeTimer, w.freezeSec);
        if (r.hp <= 0) killRoach(r, isDemo);
      }
    }
  }

  function fireSmokeBomb() {
    if (state.smokeLeft <= 0) {
      A.playError();
      return;
    }
    state.smokeLeft--;
    state.smokeTimer = C.WEAPONS.smoke.visualSec;
    A.playSmoke();
    shakeTimer = 0.6;
    showAlert("💨 くん煙ボム発動！（卵・ネズミには無効）", 2.0);

    hurtCake(C.WEAPONS.smoke.cakeDamage, true);

    for (var si = state.spiders.length - 1; si >= 0; si--) {
      var sp = state.spiders[si];
      releaseHolding(sp);
      sp.stunTimer = C.WEAPONS.smoke.spiderStunSec;
      hurtSpider(sp, C.WEAPONS.smoke.spiderDamage, false);
    }

    var snapshot = state.roaches.slice();
    for (var i = 0; i < snapshot.length; i++) {
      var r = snapshot[i];
      if (!r.alive) continue;
      r.hp -= C.WEAPONS.smoke.damage;
      if (r.hp <= 0) killRoach(r, false);
    }
    updateHud();
  }

  /* 共通ダメージ・撃破 */
  function hurtCake(dmg, fromPlayer) {
    if (mode === "DEMO") return;
    state.cakeHp = Math.max(0, state.cakeHp - dmg);
    state.cakeHurtTimer = 0.22;
    if (!fromPlayer) A.playCakeHurt();
    shakeTimer = Math.max(shakeTimer, 0.14);
    if (state.cakeHp <= 0 && mode === "PLAYING") {
      triggerGameOver();
    }
  }

  function hurtSpider(sp, dmg, isDemo) {
    sp.hp -= dmg;
    if (sp.hp <= 0) {
      releaseHolding(sp);
      var idx = state.spiders.indexOf(sp);
      if (idx >= 0) state.spiders.splice(idx, 1);
      if (!isDemo) A.playSpiderLost();
      G.addBurstFx(sp.x, sp.y, 0x8d6e63, 10, 80);
      G.addFloatText(sp.x, sp.y - 12, "軍曹ダウン!", 0xff5252, 13);
    }
  }

  function releaseHolding(sp) {
    if (!sp.holdingId) return;
    var prey = findRoachById(sp.holdingId);
    if (prey) prey.capturedBy = null;
    sp.holdingId = null;
    sp.eatTimer = 0;
  }

  function killRoach(r, isDemo) {
    if (!r || !r.alive) return;
    r.alive = false;
    var idx = state.roaches.indexOf(r);
    if (idx >= 0) state.roaches.splice(idx, 1);

    if (r.trappedBy) {
      for (var t = 0; t < state.traps.length; t++) {
        var tr = state.traps[t];
        if (tr.id === r.trappedBy && tr.caught) {
          var ci = tr.caught.indexOf(r.id);
          if (ci >= 0) tr.caught.splice(ci, 1);
        }
      }
    }
    if (r.capturedBy) {
      var sp = findSpiderById(r.capturedBy);
      if (sp) {
        sp.holdingId = null;
        sp.eatTimer = 0;
      }
    }

    var mult = r.buffed ? 2 : 1;
    state.money += r.money * mult;
    state.score += r.score * mult;
    state.kills++;

    G.addBurstFx(r.x, r.y, r.kind === "green" ? 0x69f0ae : (r.poisoned ? 0xe040fb : 0x5d4037), 6, 65);
    if (r.money * mult >= 10) {
      G.addFloatText(r.x, r.y - 8, "+¥" + (r.money * mult), 0xffd54f, 11);
    }

    if (r.healCake > 0) {
      state.cakeHp = Math.min(C.CAKE.maxHp, state.cakeHp + r.healCake);
      if (!isDemo) A.playHeal();
      G.addFloatText(C.CAKE.x, C.CAKE.y - 24, "回復 +" + r.healCake, 0x76ff03, 13);
    }
  }

  function triggerGameOver() {
    mode = "GAMEOVER_ANIM";
    state.gameoverTimer = 0;
    A.playGameOver();
    els.dizzy.classList.remove("hidden");
  }

  function openResult() {
    mode = "RESULT";
    els.dizzy.classList.add("hidden");
    els.screenResult.classList.remove("hidden");
    els.resScore.textContent = state.score.toLocaleString();
    els.resWave.textContent = state.wave;
    els.resKills.textContent = state.kills;

    var pos = getRankPosition(state.score);
    if (pos >= 0) {
      els.rankForm.classList.remove("hidden");
      els.rankInText.textContent = (pos + 1) + "位にランクイン！";
      els.nameInput.value = getSavedName();
    } else {
      els.rankForm.classList.add("hidden");
    }
  }

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function findRoachById(id) {
    for (var i = 0; i < state.roaches.length; i++) {
      if (state.roaches[i].id === id) return state.roaches[i];
    }
    return null;
  }

  function findSpiderById(id) {
    for (var i = 0; i < state.spiders.length; i++) {
      if (state.spiders[i].id === id) return state.spiders[i];
    }
    return null;
  }

  function countRats(kind) {
    var c = 0;
    for (var i = 0; i < state.rats.length; i++) {
      if (state.rats[i].kind === kind) c++;
    }
    return c;
  }

  function pickRoachKind(wave) {
    var rnd = Math.random();
    if (wave >= 2 && rnd < 0.06) return "green";
    if (wave >= 2 && rnd < 0.11) return "domino";
    if (wave >= 3 && rnd < 0.16) return "armor";
    return "normal";
  }

  /* シミュレーション更新 */
  function updateSimulation(dt, isDemo) {
    state.cakeHurtTimer = Math.max(0, state.cakeHurtTimer - dt);
    state.smokeTimer = Math.max(0, state.smokeTimer - dt);
    state.newspaperCd = Math.max(0, state.newspaperCd - dt);
    state.mousetrapCd = Math.max(0, state.mousetrapCd - dt);

    if (!isDemo) {
      if (state.waveSpawned < state.waveQuota) {
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          spawnRoach(pickRoachKind(state.wave));
          state.waveSpawned++;
          var baseInterval = Math.max(0.45, 2.0 - state.wave * 0.15);
          state.spawnTimer = baseInterval * (0.75 + Math.random() * 0.55);
        }
      } else if (state.roaches.length === 0 && state.eggs.length === 0) {
        state.wave++;
        state.waveSpawned = 0;
        state.waveQuota = 14 + state.wave * 5;
        state.smokeLeft = 1;
        var waveBonus = 60 + state.wave * 15;
        state.money += waveBonus;
        state.score += state.wave * 200;
        A.playWaveClear();
        showToast("WAVE " + state.wave + "!\nボーナス +¥" + waveBonus + " / くん煙補充");
      }

      state.mouseTimer -= dt;
      if (state.mouseTimer <= 0) {
        if (countRats("mouse") < 1 + Math.floor(state.wave / 4)) {
          spawnMouse();
        }
        state.mouseTimer = Math.max(12, 20 - state.wave * 1.1);
      }

      if (state.spiders.length > 0) {
        state.dobuTimer -= dt;
        if (state.dobuTimer <= 0) {
          scheduleDobuWarning();
          state.dobuTimer = Math.max(14, 24 - state.wave * 1.2);
        }
      }
    } else {
      updateDemoAi(dt);
    }

    // ドブネズミ予告
    for (var wi = state.dobuWarnings.length - 1; wi >= 0; wi--) {
      var w = state.dobuWarnings[wi];
      w.timer -= dt;
      if (w.timer <= 0) {
        state.dobuWarnings.splice(wi, 1);
        var tgt = findSpiderById(w.targetSpiderId);
        state.rats.push({
          id: nextId++,
          kind: "dobu",
          x: w.sx,
          y: w.sy,
          angle: 0,
          targetSpiderId: tgt ? tgt.id : null,
          leaving: !tgt
        });
      }
    }

    // フン
    for (var pi = state.poops.length - 1; pi >= 0; pi--) {
      var p = state.poops[pi];
      p.dryTimer = Math.max(0, p.dryTimer - dt);
      p.life -= dt;
      if (p.life <= 0) state.poops.splice(pi, 1);
    }

    // 卵
    var anyWarn = false;
    for (var ei = state.eggs.length - 1; ei >= 0; ei--) {
      var e = state.eggs[ei];
      if (e.paused > 0) {
        e.paused = Math.max(0, e.paused - dt);
        continue;
      }
      e.timer -= dt;
      if (e.timer <= C.EGG.warnSec) anyWarn = true;
      if (e.timer <= 0) {
        state.eggs.splice(ei, 1);
        if (!isDemo) A.playHatch();
        G.addBurstFx(e.x, e.y, 0x8d6e63, 12, 90);
        G.addFloatText(e.x, e.y - 10, "孵化! ×" + C.EGG.babyCount, 0xff5252, 13);
        for (var b = 0; b < C.EGG.babyCount; b++) {
          var a = (Math.PI * 2 * b) / C.EGG.babyCount;
          spawnRoach(
            "baby",
            clamp(e.x + Math.cos(a) * (10 + Math.random() * 14), 16, C.W - 16),
            clamp(e.y + Math.sin(a) * (10 + Math.random() * 14), 130, C.H - 16)
          );
        }
      }
    }
    if (anyWarn && !isDemo) {
      eggWarnTick -= dt;
      if (eggWarnTick <= 0) {
        A.playEggWarn();
        eggWarnTick = 0.35;
      }
    }

    // ゴキブリ
    var roachSnap = state.roaches.slice();
    for (var ri = 0; ri < roachSnap.length; ri++) {
      if (roachSnap[ri].alive) updateRoach(roachSnap[ri], dt, isDemo);
    }

    // 粘着ハウス：累計3匹捕まえて捕獲中が全員処理されたら撤去
    for (var ti = state.traps.length - 1; ti >= 0; ti--) {
      var tr = state.traps[ti];
      if (tr.type === "sticky") {
        tr.caught = tr.caught.filter(function (id) { return !!findRoachById(id); });
        if (tr.usedCount >= C.UNITS.sticky.maxCatch && tr.caught.length === 0) {
          state.traps.splice(ti, 1);
          G.addBurstFx(tr.x, tr.y, 0xfff176, 6, 45);
          G.addFloatText(tr.x, tr.y - 10, "満杯終了", 0xffe082, 11);
        }
      }
    }

    // 軍曹
    for (var si = state.spiders.length - 1; si >= 0; si--) {
      updateSpider(state.spiders[si], dt, isDemo);
    }

    // ネズミ
    for (var mi = state.rats.length - 1; mi >= 0; mi--) {
      if (updateRat(state.rats[mi], dt, isDemo)) state.rats.splice(mi, 1);
    }

    // スプレー・冷却の長押し連射
    if (pointer.down && mode === "PLAYING" && (state.tool === "spray" || state.tool === "freeze")) {
      pointer.repeatTimer -= dt;
      if (pointer.repeatTimer <= 0) {
        if (state.tool === "spray") {
          fireSpray(pointer.x, pointer.y, false);
          pointer.repeatTimer = C.WEAPONS.spray.interval;
        } else {
          fireFreeze(pointer.x, pointer.y, false);
          pointer.repeatTimer = C.WEAPONS.freeze.interval;
        }
      }
    }
  }

  function updateRoach(r, dt, isDemo) {
    if (r.poisoned) {
      r.hp -= C.UNITS.poison.dps * dt;
      if (r.hp <= 0) {
        killRoach(r, isDemo);
        return;
      }
    }

    if (r.freezeTimer > 0) {
      r.freezeTimer = Math.max(0, r.freezeTimer - dt);
      return;
    }
    if (r.capturedBy) return;
    if (r.trappedBy) {
      r.hp -= (r.maxHp / C.UNITS.sticky.killSec) * dt;
      if (r.hp <= 0) killRoach(r, isDemo);
      return;
    }

    // 産卵（同時卵上限3個・確率高め）
    if (r.canLayEgg && r.y > 145 && r.y < C.H - 45 && state.eggs.length < C.MAX_EGGS) {
      r.eggTimer -= dt;
      if (r.eggTimer <= 0) {
        r.eggTimer = 8.0 + Math.random() * 4.5;
        var chance = Math.min(0.72, 0.38 + state.wave * 0.04);
        if (Math.random() < chance) spawnEgg(r.x, r.y, false);
      }
    }

    // フン生成
    if (r.canPoop && r.y > 130 && r.y < C.H - 25) {
      r.poopTimer -= dt;
      if (r.poopTimer <= 0) {
        r.poopTimer = r.poisoned ? 2.6 : (5.5 + Math.random() * 3.5);
        spawnPoop(r.x, r.y, r.id, r.poisoned);
      }
    }

    // フン摂取（自食完全防止）
    for (var pi = state.poops.length - 1; pi >= 0; pi--) {
      var p = state.poops[pi];
      if (p.ownerId === r.id || p.dryTimer > 0) continue;
      if (Math.hypot(p.x - r.x, p.y - r.y) <= C.POOP.pickRadius + r.r * 0.4) {
        if (p.poison && !r.poisoned) {
          r.poisoned = true;
          state.poops.splice(pi, 1);
          if (!isDemo) A.playPoison();
          G.addFloatText(r.x, r.y - 12, "毒連鎖!", 0xe040fb, 11);
          break;
        } else if (!p.poison && !r.buffed && r.kind !== "baby") {
          r.buffed = true;
          r.hp = Math.round(r.hp * C.BUFF.hpMult);
          r.maxHp = Math.round(r.maxHp * C.BUFF.hpMult);
          r.speed *= C.BUFF.speedMult;
          r.cakeDmg = Math.round(r.cakeDmg * C.BUFF.cakeDmgMult);
          r.kbResist = C.BUFF.kbResist;
          state.poops.splice(pi, 1);
          if (!isDemo) A.playBuff();
          G.addRingFx(r.x, r.y, 26, 0xff1744, 0.35);
          G.addFloatText(r.x, r.y - 16, "強化爆誕!", 0xff5252, 13);
          break;
        }
      }
    }

    // スプレー逃走
    if (r.fleeTimer > 0) {
      r.fleeTimer = Math.max(0, r.fleeTimer - dt);
      r.y = Math.min(C.H - 10, r.y + r.speed * 1.45 * dt);
      r.angle = Math.PI / 2;
      return;
    }

    // 警戒G：粘着ハウス前で停止→横ダッシュ迂回（1回限定）
    if (r.wary && r.detourState === "none") {
      for (var ti = 0; ti < state.traps.length; ti++) {
        var tr = state.traps[ti];
        if (tr.type === "sticky" && tr.usedCount < C.UNITS.sticky.maxCatch &&
            Math.hypot(tr.x - r.x, tr.y - r.y) <= C.UNITS.sticky.warnDetectR) {
          r.detourState = "pause";
          r.detourTimer = C.WARY.pauseSec;
          r.detourDir = r.x < tr.x ? -1 : 1;
          break;
        }
      }
    }

    if (r.detourState === "pause") {
      r.detourTimer -= dt;
      if (r.detourTimer <= 0) {
        r.detourState = "dash";
        r.detourTimer = C.WARY.dashSec;
      }
      return;
    }

    var speed = r.speed * (r.poisoned ? C.UNITS.poison.slowMult : 1);
    if (r.detourState === "dash") {
      r.detourTimer -= dt;
      var vx = r.detourDir * speed * C.WARY.dashSpeedMult;
      var vy = -speed * 0.65;
      r.x = clamp(r.x + vx * dt, 16, C.W - 16);
      r.y += vy * dt;
      r.angle = Math.atan2(vy, vx);
      if (r.detourTimer <= 0) r.detourState = "done";
    } else {
      var dx = C.CAKE.x - r.x;
      var dy = C.CAKE.y - r.y;
      var dist = Math.hypot(dx, dy);
      var stopDist = C.CAKE.r + r.r * 0.8;

      if (dist <= stopDist) {
        r.attackTimer -= dt;
        if (r.attackTimer <= 0) {
          r.attackTimer = r.attackInterval;
          var dmg = r.cakeDmg * (r.poisoned ? C.UNITS.poison.cakeDmgMult : 1);
          hurtCake(dmg, false);
        }
      } else {
        var nx = dx / dist;
        var ny = dy / dist;
        if (r.kind === "green") {
          r.zigPhase += dt * 10;
          var zig = Math.sin(r.zigPhase) * 0.72;
          var rx = nx - ny * zig;
          var ry = ny + nx * zig;
          var rl = Math.hypot(rx, ry) || 1;
          nx = rx / rl;
          ny = ry / rl;
        }
        r.x += nx * speed * dt;
        r.y += ny * speed * dt;
        r.angle = Math.atan2(ny, nx);
      }
    }

    // 粘着・毒餌の踏み判定
    for (var k = state.traps.length - 1; k >= 0; k--) {
      var trap = state.traps[k];
      if (trap.type === "sticky") {
        if (trap.usedCount < C.UNITS.sticky.maxCatch &&
            Math.hypot(trap.x - r.x, trap.y - r.y) <= C.UNITS.sticky.radius) {
          r.trappedBy = trap.id;
          trap.caught.push(r.id);
          trap.usedCount++;
          r.x = trap.x + ((trap.usedCount - 2) * 9);
          r.y = trap.y;
          break;
        }
      } else if (trap.type === "poison" && !r.poisoned) {
        if (Math.hypot(trap.x - r.x, trap.y - r.y) <= C.UNITS.poison.radius) {
          r.poisoned = true;
          trap.charges--;
          if (!isDemo) A.playPoison();
          G.addFloatText(r.x, r.y - 12, "毒!", 0xe040fb, 11);
          if (trap.charges <= 0) {
            state.traps.splice(k, 1);
            G.addBurstFx(trap.x, trap.y, 0xe040fb, 6, 55);
          }
          break;
        }
      }
    }
  }

  function updateSpider(sp, dt, isDemo) {
    if (sp.stunTimer > 0) {
      sp.stunTimer = Math.max(0, sp.stunTimer - dt);
      return;
    }

    if (sp.holdingId) {
      var prey = findRoachById(sp.holdingId);
      if (!prey) {
        sp.holdingId = null;
        sp.eatTimer = 0;
        sp.digestTimer = C.UNITS.spider.digestSec;
        return;
      }
      prey.x = sp.x + Math.cos(sp.angle) * 13;
      prey.y = sp.y + Math.sin(sp.angle) * 13;
      sp.eatTimer -= dt;
      if (sp.eatTimer <= 0) {
        prey.capturedBy = null;
        sp.holdingId = null;
        sp.digestTimer = C.UNITS.spider.digestSec;
        killRoach(prey, isDemo);
        if (!isDemo) A.playSpiderBite();
      }
      return;
    }

    if (sp.digestTimer > 0) {
      sp.digestTimer = Math.max(0, sp.digestTimer - dt);
      return;
    }

    var best = null;
    var bestDist = C.UNITS.spider.aggroR;
    for (var i = 0; i < state.roaches.length; i++) {
      var r = state.roaches[i];
      if (!r.alive || r.capturedBy || r.trappedBy) continue;
      var d = Math.hypot(r.x - sp.x, r.y - sp.y);
      if (d < bestDist) {
        bestDist = d;
        best = r;
      }
    }

    if (best) {
      var dx = best.x - sp.x;
      var dy = best.y - sp.y;
      var dist = Math.hypot(dx, dy);
      sp.angle = Math.atan2(dy, dx);
      if (dist <= C.UNITS.spider.catchR) {
        best.capturedBy = sp.id;
        sp.holdingId = best.id;
        var heavy = best.buffed || best.kind === "armor";
        sp.eatTimer = heavy ? C.UNITS.spider.eatHeavySec : C.UNITS.spider.eatNormalSec;
        if (!isDemo) A.playSpiderBite();
      } else {
        sp.x += (dx / dist) * C.UNITS.spider.speed * dt;
        sp.y += (dy / dist) * C.UNITS.spider.speed * dt;
      }
    } else {
      var hx = sp.homeX - sp.x;
      var hy = sp.homeY - sp.y;
      var hd = Math.hypot(hx, hy);
      if (hd > 4) {
        sp.angle = Math.atan2(hy, hx);
        sp.x += (hx / hd) * C.UNITS.spider.speed * 0.7 * dt;
        sp.y += (hy / hd) * C.UNITS.spider.speed * 0.7 * dt;
      }
    }
  }

  function updateRat(rat, dt, isDemo) {
    // ネズミ捕り迎撃（ハツカ・ドブ共通）
    for (var ti = state.traps.length - 1; ti >= 0; ti--) {
      var tr = state.traps[ti];
      if (tr.type === "mousetrap" && Math.hypot(tr.x - rat.x, tr.y - rat.y) <= C.UNITS.mousetrap.ratCatchR) {
        state.traps.splice(ti, 1);
        state.mousetrapCd = C.MOUSETRAP_RESTOCK_CD;
        var rewM = rat.kind === "dobu" ? C.DOBU.rewardMoney : C.MOUSE.rewardMoney;
        var rewS = rat.kind === "dobu" ? C.DOBU.rewardScore : C.MOUSE.rewardScore;
        state.money += rewM;
        state.score += rewS;
        if (!isDemo) A.playTrapSnap();
        G.addBurstFx(rat.x, rat.y, 0xffd54f, 12, 95);
        G.addFloatText(rat.x, rat.y - 12, "バチン! +" + rewS, 0xffeb3b, 14);
        return true;
      }
    }

    if (rat.kind === "mouse") {
      // ハツカネズミ：外周周回（時計回り / 反時計回り両対応・軍曹は食べない）
      var t = C.TRACK;
      var spd = C.MOUSE.speed;
      if (rat.cw) {
        if (rat.edge === "left") {
          rat.y -= spd * dt;
          rat.angle = -Math.PI / 2;
          if (rat.y <= t.top) { rat.y = t.top; rat.edge = "top"; }
        } else if (rat.edge === "top") {
          var prevX1 = rat.x;
          rat.x += spd * dt;
          rat.angle = 0;
          if (!rat.bitThisLap && prevX1 <= C.CAKE.x && rat.x >= C.CAKE.x) {
            rat.bitThisLap = true;
            hurtCake(C.MOUSE.cakeDmg, false);
            G.addFloatText(C.CAKE.x, C.CAKE.y - 26, "カジッ! -" + C.MOUSE.cakeDmg, 0xffab91, 11);
          }
          if (rat.x >= t.right) { rat.x = t.right; rat.edge = "right"; }
        } else if (rat.edge === "right") {
          rat.y += spd * dt;
          rat.angle = Math.PI / 2;
          if (rat.y >= t.bottom) { rat.y = t.bottom; rat.edge = "bottom"; rat.bitThisLap = false; }
        } else {
          rat.x -= spd * dt;
          rat.angle = Math.PI;
          if (rat.x <= t.left) { rat.x = t.left; rat.edge = "left"; }
        }
      } else {
        if (rat.edge === "right") {
          rat.y -= spd * dt;
          rat.angle = -Math.PI / 2;
          if (rat.y <= t.top) { rat.y = t.top; rat.edge = "top"; }
        } else if (rat.edge === "top") {
          var prevX2 = rat.x;
          rat.x -= spd * dt;
          rat.angle = Math.PI;
          if (!rat.bitThisLap && prevX2 >= C.CAKE.x && rat.x <= C.CAKE.x) {
            rat.bitThisLap = true;
            hurtCake(C.MOUSE.cakeDmg, false);
            G.addFloatText(C.CAKE.x, C.CAKE.y - 26, "カジッ! -" + C.MOUSE.cakeDmg, 0xffab91, 11);
          }
          if (rat.x <= t.left) { rat.x = t.left; rat.edge = "left"; }
        } else if (rat.edge === "left") {
          rat.y += spd * dt;
          rat.angle = Math.PI / 2;
          if (rat.y >= t.bottom) { rat.y = t.bottom; rat.edge = "bottom"; rat.bitThisLap = false; }
        } else {
          rat.x += spd * dt;
          rat.angle = 0;
          if (rat.x >= t.right) { rat.x = t.right; rat.edge = "right"; }
        }
      }
      return false;
    }

    // ドブネズミ：軍曹を1匹食べたら去っていく
    if (!rat.leaving) {
      var target = findSpiderById(rat.targetSpiderId);
      if (!target && state.spiders.length > 0) {
        target = state.spiders[0];
        rat.targetSpiderId = target.id;
      }
      if (!target) {
        rat.leaving = true;
      } else {
        var dx = target.x - rat.x;
        var dy = target.y - rat.y;
        var dist = Math.hypot(dx, dy);
        rat.angle = Math.atan2(dy, dx);
        rat.x += (dx / dist) * C.DOBU.speed * dt;
        rat.y += (dy / dist) * C.DOBU.speed * dt;
        if (dist <= C.DOBU.eatSpiderR) {
          releaseHolding(target);
          hurtSpider(target, 999, isDemo);
          rat.leaving = true;
          showAlert("😱 ドブネズミに軍曹が食べられた！", 2.0);
        }
      }
    } else {
      var exitX = rat.x < C.W / 2 ? -30 : C.W + 30;
      var ex = exitX - rat.x;
      var ey = 260 - rat.y;
      var ed = Math.hypot(ex, ey) || 1;
      rat.angle = Math.atan2(ey, ex);
      rat.x += (ex / ed) * C.DOBU.leaveSpeed * dt;
      rat.y += (ey / ed) * C.DOBU.leaveSpeed * dt;
      if (rat.x < -24 || rat.x > C.W + 24) return true;
    }
    return false;
  }

  function updateDemoAi(dt) {
    demoAiTimer -= dt;
    if (demoAiTimer > 0) return;
    demoAiTimer = 0.7;
    if (state.roaches.length < 4) spawnRoach(Math.random() < 0.25 ? "green" : "normal");
    if (state.eggs.length > 0) {
      var e = state.eggs[0];
      fireNewspaper(e.x, e.y, true);
    } else if (state.roaches.length > 0) {
      var r = state.roaches[0];
      if (r.kind === "baby") fireFreeze(r.x, r.y, true);
      else fireNewspaper(r.x, r.y, true);
    }
  }

  /* 入力 */
  function canvasPos(ev) {
    var rect = els.canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * C.W,
      y: ((ev.clientY - rect.top) / rect.height) * C.H
    };
  }

  function onPointerDown(ev) {
    A.unlock();
    if (mode === "DEMO") {
      setMode("PLAYING");
      return;
    }
    if (mode !== "PLAYING") return;

    var p = canvasPos(ev);
    pointer.active = true;
    pointer.down = true;
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.repeatTimer = 0.16;

    if (state.tool === "newspaper") {
      fireNewspaper(p.x, p.y, false);
    } else if (state.tool === "spray") {
      fireSpray(p.x, p.y, false);
    } else if (state.tool === "freeze") {
      fireFreeze(p.x, p.y, false);
    } else if (C.UNITS[state.tool]) {
      placeUnit(state.tool, p.x, p.y, false);
    }
    updateHud();
  }

  function onPointerMove(ev) {
    var p = canvasPos(ev);
    pointer.active = true;
    pointer.x = p.x;
    pointer.y = p.y;
  }

  function onPointerUp() {
    pointer.down = false;
  }

  function bindEvents() {
    els.canvas.addEventListener("pointerdown", onPointerDown);
    els.canvas.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    els.canvas.addEventListener("pointerleave", function () { pointer.active = false; pointer.down = false; });

    for (var i = 0; i < els.toolBtns.length; i++) {
      (function (btn) {
        btn.addEventListener("click", function () {
          A.unlock();
          selectTool(btn.dataset.tool, false);
        });
      })(els.toolBtns[i]);
    }

    els.btnMute.addEventListener("click", function () {
      var m = A.toggleMute();
      els.btnMute.textContent = m ? "🔇" : "🔊";
    });

    els.screenSplash.addEventListener("click", function () {
      A.unlock();
      setMode("TITLE");
    });

    document.getElementById("btn-start").addEventListener("click", function () {
      A.unlock();
      setMode("PLAYING");
    });
    document.getElementById("btn-show-ranking").addEventListener("click", function () {
      A.unlock();
      setMode("RANKING");
    });
    document.getElementById("btn-show-demo").addEventListener("click", function () {
      A.unlock();
      setMode("DEMO");
    });
    document.getElementById("btn-rank-start").addEventListener("click", function () {
      A.unlock();
      setMode("PLAYING");
    });
    document.getElementById("btn-rank-back").addEventListener("click", function () {
      A.unlock();
      setMode("TITLE");
    });
    document.getElementById("btn-retry").addEventListener("click", function () {
      A.unlock();
      setMode("PLAYING");
    });
    document.getElementById("btn-result-rank").addEventListener("click", function () {
      A.unlock();
      setMode("RANKING");
    });
    document.getElementById("btn-result-title").addEventListener("click", function () {
      A.unlock();
      setMode("TITLE");
    });

    els.rankForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var name = (els.nameInput.value || "").trim().slice(0, C.NAME_MAX_LEN) || "ななし";
      saveName(name);
      var list = loadRanking();
      list.push({ name: name, score: state.score, wave: state.wave });
      list.sort(function (a, b) { return (b.score || 0) - (a.score || 0); });
      saveRanking(list);
      els.rankForm.classList.add("hidden");
      setMode("RANKING");
    });
  }

  /* メインループ */
  function loop(ts) {
    if (!lastTime) lastTime = ts;
    var dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    nowSec += dt;
    modeTimer += dt;

    if (mode === "SPLASH" && modeTimer >= C.TIMERS.splashSec) {
      setMode("TITLE");
    } else if (mode === "TITLE" && modeTimer >= C.TIMERS.titleIdleSec) {
      setMode("DEMO");
    } else if (mode === "DEMO") {
      updateSimulation(dt, true);
      if (modeTimer >= C.TIMERS.demoSec) setMode("RANKING");
    } else if (mode === "RANKING" && modeTimer >= C.TIMERS.rankingSec) {
      setMode("TITLE");
    } else if (mode === "PLAYING") {
      updateSimulation(dt, false);
      updateHud();
    } else if (mode === "GAMEOVER_ANIM") {
      state.gameoverTimer += dt;
      shakeTimer = 0.1;
      if (state.gameoverTimer >= C.TIMERS.gameoverAnimSec) {
        openResult();
      }
    }

    if (alertTimer > 0) {
      alertTimer -= dt;
      if (alertTimer <= 0) els.alert.classList.add("hidden");
    }
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) els.toast.classList.add("hidden");
    }
    if (shakeTimer > 0) {
      shakeTimer -= dt;
      G.shakeStage(6);
    } else {
      G.resetStagePos();
    }

    state.canPlace = canPlaceUnit(state.tool, pointer.x, pointer.y);
    G.render(state, dt, nowSec);
    requestAnimationFrame(loop);
  }

  window.addEventListener("DOMContentLoaded", function () {
    cacheDom();
    G.init(els.canvas, C);
    bindEvents();
    setMode("SPLASH");
    requestAnimationFrame(loop);
  });
})();