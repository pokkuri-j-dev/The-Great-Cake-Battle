/**
 * おやつディフェンス！G軍団襲来 - 定数・バランス・画像定義
 */
window.OYATSU_CONFIG = {
    BRAND_NAME: 'Pokkuri-J-games',
    RANK_KEY: 'oyatsu_defense_v3_ranks',
    NAME_KEY: 'oyatsu_defense_v3_lastname',

    // 画像パス定義（images/ に置くと自動で差し替え・未配置ならv3描画で自動動作）
    // JPGを使いたい場合は拡張子を .jpg に書き換えるだけ
    ASSETS: {
        bg_table: 'images/bg_table.png',
        cake: 'images/cake.png',
        roach_normal: 'images/roach_normal.png',
        roach_buff: 'images/roach_buff.png',
        roach_baby: 'images/roach_baby.png',
        roach_banana: 'images/roach_banana.png',
        roach_yoroi: 'images/roach_yoroi.png',
        roach_domino: 'images/roach_domino.png',
        egg: 'images/egg.png',
        spider: 'images/spider.png',
        mouse_small: 'images/mouse_small.png',
        mouse_big: 'images/mouse_big.png',
        sticky: 'images/sticky.png',
        poison: 'images/poison.png',
        mousetrap: 'images/mousetrap.png',
        giant_roach: 'images/giant_roach.png'
    },

    COSTS: {
        spray: 6,
        freeze: 12,
        bomb: 180,
        sticky: 40,
        poison: 50,
        spider: 110,
        mousetrap: 60
    },

    MAX_STICKIES: 15,      // 粘着シートの同時設置上限
    MAX_POISONS: 15,       // 毒餌の同時設置上限
    MAX_SPIDERS: 3,
    MAX_MOUSETRAPS: 3,     // 4個目を置くと一番古いネズミ捕りが消える（FIFO）
    MAX_EGGS: 3,           // 未孵化卵の同時上限（画面パンク防止）
    EGG_HATCH_TIME: 10.0,
    EGG_LAY_CHANCE: 0.78,  // 産卵確率アップ（氷結の出番増）
    BABY_CHAIN_RADIUS: 56, // 氷結赤ちゃんGの新聞一撃連鎖粉砕範囲
    TRACK_MARGIN: 22,

    // 警戒迂回ゴキブリ設定（粘着ハウス対策）
// 警戒ジャンプゴキブリ設定（粘着ハウスを飛び越える）
    WARY: {
        chance: 0.32,        // 通常Gの32%が警戒ジャンプ型
        detectRadius: 52,    // 粘着ハウスを察知する距離
        pauseSec: 0.65,      // 手前で立ち止まって「?」を出す秒数
        jumpSec: 0.48,       // ジャンプ滞空時間
        jumpDist: 86,        // 粘着ハウスを丸ごと飛び越える飛距離
        jumpHeight: 42       // 見た目の跳躍高さ
    },

// 天井からの飛来ゴキブリ設定（忘れた頃に稀に降る程度）
    AIR_DROP: {
        firstDelay: 22.0,    // 最初の抽選までの秒数
        baseInterval: 34.0,  // 基本間隔
        minInterval: 22.0,   // WAVEが進んでもこれ以上は短くしない
        chance: 0.65,        // タイマー到達時に実際に降る確率
        dropSec: 1.45        // 羽音＆着地予告から着地までの秒数
    },    ENEMY_TYPES: {
        normal: {
            name: 'クロG', hp: 50, speed: 56, reward: 12, score: 50,
            cakeDmg: 10, radius: 16, color1: '#52301e', color2: '#241108',
            scale: 1.0, kbResist: 0.1, armor: false, rare: false, canLayEgg: true, captureTime: 0.9
        },
        baby: {
            name: '赤ちゃんG', hp: 12, speed: 94, reward: 1, score: 15,
            cakeDmg: 3, radius: 9, color1: '#b57c4a', color2: '#7a4b22',
            scale: 0.58, kbResist: 0, armor: false, rare: false, canLayEgg: false, captureTime: 0.55
        },
        banana: {
            name: 'グリーンバナナG', hp: 44, speed: 112, reward: 45, score: 450,
            cakeDmg: 5, radius: 15, color1: '#55efc4', color2: '#00b894',
            scale: 0.95, kbResist: 0.1, armor: false, rare: true, zigzag: true, canLayEgg: false, captureTime: 0.9
        },
        yoroi: {
            name: 'ヨロイモグラG', hp: 180, speed: 31, reward: 90, score: 850,
            cakeDmg: 22, radius: 22, color1: '#5c3a21', color2: '#1f1209',
            scale: 1.4, kbResist: 0.85, armor: true, rare: true, canLayEgg: false, captureTime: 2.2
        },
        domino: {
            name: 'ドミノローチ', hp: 65, speed: 42, reward: 40, score: 400,
            cakeDmg: 6, radius: 16, color1: '#2d3436', color2: '#111111',
            scale: 1.05, kbResist: 0.25, armor: false, rare: true, domino: true, canLayEgg: false, captureTime: 1.1
        }
    },

    // 害虫図鑑データ（ゴキブリ・ネズミ）
    PEST_DEX: [
        {
            id: 'normal',
            category: 'roach',
            name: 'クロG',
            tag: '通常',
            tagClass: 'tag-normal',
            stats: 'HP 50 / 報酬 ¥12 / おやつダメ 10',
            desc: 'おやつを狙う基本の襲撃者。卵を産んだり、仲間のフンを食べて強化されることも。一部は粘着シートを飛び越えたり、天井から降ってくる厄介者。',
            trivia: '実際のクロゴキブリは時速約5km（人間サイズ換算で時速300km超！）で走れ、触角でわずかな空気の揺れも察知します。'
        },
        {
            id: 'buff',
            category: 'roach',
            name: '強化クロG',
            tag: '危険',
            tagClass: 'tag-danger',
            stats: '巨大化・高速化・攻撃UP（毒で解除）',
            desc: '通常のフンを食べて赤黒く巨大化＆パワーアップした姿。耐久も速度も跳ね上がるが、毒状態にすると強化が解除されて一気に弱体化する。',
            trivia: 'ゴキブリのフンには仲間を集める「集合フェロモン」が含まれており、実際にフンを食べて栄養や腸内細菌を受け継ぐ習性があります。'
        },
        {
            id: 'baby',
            category: 'roach',
            name: '赤ちゃんG',
            tag: '群れ',
            tagClass: 'tag-swarm',
            stats: 'HP 12 / 報酬 ¥1 / おやつダメ 3',
            desc: '放置された卵が孵化すると10匹同時に四方へ散開！1匹は脆いが数で押してくる。冷却スプレーで凍らせて新聞で叩くと周囲ごと連鎖粉砕できる。',
            trivia: 'クロゴキブリの卵鞘（らんしょう）1個には約20〜26匹の卵が入っており、生まれた直後の幼虫は真っ白で数時間かけて茶色くなります。'
        },
        {
            id: 'banana',
            category: 'roach',
            name: 'グリーンバナナG',
            tag: 'レア',
            tagClass: 'tag-rare',
            stats: 'HP 44 / 報酬 ¥45 / 450点',
            desc: '鮮やかな緑色の体で素早くジグザグ蛇行する希少種。当てにくいが耐久は低め。見かけたら逃さず叩いて資金を稼ごう！',
            trivia: '中南米に実在する「グリーンバナナローチ」は美しい蛍光グリーンの体色を持ち、海外では観賞用ペットとしても人気があります。'
        },
        {
            id: 'yoroi',
            category: 'roach',
            name: 'ヨロイモグラG',
            tag: 'レア',
            tagClass: 'tag-rare',
            stats: 'HP 180 / 報酬 ¥90 / おやつダメ 22',
            desc: '分厚い甲羅とノックバック耐性を誇る重量級レアG。足は遅いがおやつへのダメージが致命的。凍結・毒・軍曹の捕獲を組み合わせて止めよう。',
            trivia: 'オーストラリア原産の世界最重量ゴキブリ。羽がなく土に穴を掘って暮らし、寿命は最大10年！落ち葉を食べる温厚な森の掃除屋さんです。'
        },
        {
            id: 'domino',
            category: 'roach',
            name: 'ドミノローチ',
            tag: 'レア',
            tagClass: 'tag-rare',
            stats: 'HP 65 / 報酬 ¥40 / 400点',
            desc: '黒い背中に白い水玉模様が映えるおしゃれなレアG。ややタフだが足はゆっくりめ。落ち着いて処理してボーナスを手に入れよう。',
            trivia: 'インド原産の実在種で、模様がドミノ牌に似ているのが名前の由来。実はテントウムシなどの毒虫に擬態して外敵から身を守っています。'
        },
        {
            id: 'mouse_small',
            category: 'mouse',
            name: 'ハツカネズミ',
            tag: '特殊',
            tagClass: 'tag-mouse',
            stats: '報酬 ¥45 / 武器無効（ネズミ捕り専用）',
            desc: '外周の白点線トラックを高速周回し、隙を見ておやつをつまみ食い！新聞・スプレー・冷却・くん煙はすべて無効。外周にネズミ捕りを置こう。',
            trivia: '名前の由来は妊娠期間が約20日（二十日）であることから。1円玉ほどの小さな隙間（約1.5cm）があれば頭を通して侵入できます。'
        },
        {
            id: 'mouse_big',
            category: 'mouse',
            name: 'ドブネズミ',
            tag: '強敵',
            tagClass: 'tag-danger',
            stats: '報酬 ¥100 / 800点 / 軍曹を襲撃',
            desc: '味方の軍曹（アシダカグモ）を狙い、赤い予告線のあとに猛スピードで突進！ネズミ捕りでのみ迎撃でき、倒すと特大ボーナスが手に入る。',
            trivia: '泳ぎが非常に得意で、3日間も泳ぎ続けられたり30秒以上潜水できる個体も。下水管を自在に移動できるため「ドブネズミ」と呼ばれます。'
        },
        {
            id: 'spider',
            category: 'ally',
            name: '軍曹（アシダカグモ）',
            tag: '味方',
            tagClass: 'tag-ally',
            stats: 'コスト ¥110 / 上限 3体 / 自動捕食',
            desc: 'おやつを守る頼もしい益虫の用心棒！周囲のゴキブリを素早く捕獲して捕食する（食後は短い消化タイムあり）。殺虫スプレーの誤爆とドブネズミの突進に注意！',
            trivia: '実在するアシダカグモは巣を張らずにゴキブリを狩る益虫で、敬意を込めて「アシダカ軍曹」と呼ばれています。人には無害で、獲物がいなくなると静かに別の家へ旅立ちます。'
        }
    ]
};