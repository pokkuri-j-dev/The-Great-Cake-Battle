(function (global) {
  "use strict";

  global.GAME_CONFIG = {
    BRAND_NAME: "Pokkuri-J-games",
    COPYRIGHT: "© 2026 Pokkuri-J-games",
    STORAGE_RANK_KEY: "pokkuri_oyatsu_defense_rank_v1",
    STORAGE_NAME_KEY: "pokkuri_oyatsu_defense_name_v1",
    RANK_MAX: 10,
    NAME_MAX_LEN: 8,

    // 画像アセット定義（images/ フォルダに置くと自動で差し替わる・未配置でも図形で動作）
    // JPGを使いたい場合は拡張子を .jpg に変更するだけ
    ASSETS: {
      bg_table: "images/bg_table.png",
      cake: "images/cake.png",
      roach_normal: "images/roach_normal.png",
      roach_buff: "images/roach_buff.png",
      roach_baby: "images/roach_baby.png",
      roach_green: "images/roach_green.png",
      roach_domino: "images/roach_domino.png",
      roach_armor: "images/roach_armor.png",
      egg: "images/egg.png",
      spider: "images/spider.png",
      mouse: "images/mouse.png",
      dobu: "images/dobu.png",
      sticky: "images/sticky.png",
      poison: "images/poison.png",
      mousetrap: "images/mousetrap.png",
      giant_roach: "images/giant_roach.png"
    },

    // 論理ステージサイズ（おやつは画面上部・遮蔽物なし）
    W: 360,
    H: 466,

    CAKE: {
      x: 180,
      y: 74,
      r: 26,
      dangerR: 56,
      maxHp: 100
    },

    // ハツカネズミ外周トラック
    TRACK: {
      left: 22,
      right: 338,
      top: 26,
      bottom: 444
    },

    // アーケード画面遷移タイマー（秒）
    TIMERS: {
      splashSec: 2.2,
      titleIdleSec: 10.0,
      demoSec: 14.0,
      rankingSec: 8.0,
      gameoverAnimSec: 3.1
    },

    START_MONEY: 180,

    // 上限ルール
    MAX_SPIDERS: 3,
    MAX_MOUSETRAPS: 3,       // 4個目を置くと一番古い罠が消える（FIFO）
    MOUSETRAP_RESTOCK_CD: 0, // 必要なら 6.0 等に変更して発動後クールタイムを付与可
    MAX_EGGS: 3,             // 未孵化卵の同時上限

    // フン設定（自食バグ完全防止）
    POOP: {
      dryTime: 1.2,
      lifeTime: 22.0,
      pickRadius: 15,
      maxCount: 28
    },

    // 手動武器
    WEAPONS: {
      newspaper: {
        cost: 0,
        radius: 30,
        damage: 14,          // 弱体化済み（通常Gを3〜4発）
        knockback: 36,       // ヒットで後ろ（下方向）へ下がる
        cooldown: 0.2,
        cakeDamage: 4,
        cakeScorePenalty: 20,
        eggBonusMoney: 18,
        eggBonusScore: 300,
        freezeCritMult: 2.5,
        babyChainR: 54       // 氷結赤ちゃんGの連鎖パリン範囲
      },
      spray: {
        cost: 6,
        radius: 44,
        damage: 20,
        fleeSec: 1.15,       // 浴びたGが後ろへ逃げる
        interval: 0.17,
        cakeDamage: 3,
        spiderDamage: 18
      },
      freeze: {
        cost: 12,
        radius: 48,
        damage: 6,
        freezeSec: 3.8,
        interval: 0.24,
        eggPauseSec: 2.5
      },
      smoke: {
        damage: 999,         // 1フェーズ1回・卵とネズミには無効
        cakeDamage: 8,
        spiderDamage: 24,
        spiderStunSec: 2.5,
        visualSec: 1.5
      }
    },

    // 設置ユニット
    UNITS: {
      sticky: {
        cost: 45,
        radius: 21,
        maxCatch: 3,         // 累計3匹捕まえたら満杯で終了
        killSec: 2.6,
        warnDetectR: 48      // 警戒Gが立ち止まる距離
      },
      poison: {
        cost: 55,
        radius: 17,
        charges: 5,
        dps: 8.5,
        slowMult: 0.62,
        cakeDmgMult: 0.5
      },
      spider: {
        cost: 95,
        hp: 100,
        speed: 78,           // 抑えめの移動速度
        aggroR: 135,
        catchR: 18,
        eatNormalSec: 0.9,
        eatHeavySec: 2.2,
        digestSec: 2.2,      // 捕食後クールダウン
        hurtStunSec: 1.1
      },
      mousetrap: {
        cost: 60,
        radius: 17,
        ratCatchR: 25
      }
    },

    // ゴキブリ種別
    ROACH_TYPES: {
      normal: {
        hp: 40,
        speed: 44,
        r: 10,
        money: 12,
        score: 80,
        cakeDmg: 7,
        attackInterval: 1.15,
        kbResist: 0.0,
        canLayEgg: true,
        canPoop: true
      },
      baby: {
        hp: 18,
        speed: 58,
        r: 6.5,
        money: 1,            // 孵化養殖防止
        score: 30,
        cakeDmg: 3,
        attackInterval: 1.0,
        kbResist: 0.0,
        canLayEgg: false,
        canPoop: false
      },
      green: {
        // グリーンバナナゴキブリ
        hp: 36,
        speed: 76,
        r: 9.5,
        money: 45,
        score: 400,
        cakeDmg: 6,
        attackInterval: 1.0,
        kbResist: 0.1,
        canLayEgg: false,
        canPoop: false
      },
      domino: {
        // ドミノローチ（撃破でおやつ回復）
        hp: 54,
        speed: 34,
        r: 11.5,
        money: 30,
        score: 500,
        cakeDmg: 5,
        attackInterval: 1.2,
        kbResist: 0.2,
        healCake: 12,
        canLayEgg: false,
        canPoop: false
      },
      armor: {
        // ヨロイモグラゴキブリ（新聞を弾く重装甲）
        hp: 125,
        speed: 28,
        r: 14,
        money: 65,
        score: 700,
        cakeDmg: 14,
        attackInterval: 1.35,
        kbResist: 0.85,
        newspaperMult: 0.18,
        canLayEgg: false,
        canPoop: true
      }
    },

    // 通常フン摂取による強化倍率
    BUFF: {
      hpMult: 2.8,
      speedMult: 1.3,
      sizeMult: 1.45,
      cakeDmgMult: 2.0,
      kbResist: 0.82
    },

    // 警戒迂回G
    WARY: {
      chance: 0.28,
      pauseSec: 1.0,
      dashSec: 0.55,
      dashSpeedMult: 1.65
    },

    // 卵
    EGG: {
      hatchSec: 10.0,
      warnSec: 3.0,
      babyCount: 10
    },

    // ネズミ2種
    MOUSE: {
      speed: 82,
      cakeDmg: 6,
      rewardMoney: 35,
      rewardScore: 300
    },
    DOBU: {
      telegraphSec: 2.0,
      speed: 146,
      leaveSpeed: 168,
      eatSpiderR: 18,
      rewardMoney: 50,
      rewardScore: 600
    }
  };
})(window);