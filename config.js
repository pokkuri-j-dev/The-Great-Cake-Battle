/**
 * おやつディフェンス！G軍団襲来 - 定数・バランス・画像定義
 */
window.OYATSU_CONFIG = {
    BRAND_NAME: 'Pokkuri-J-games',
    RANK_KEY: 'oyatsu_defense_v3_ranks',
    NAME_KEY: 'oyatsu_defense_v3_lastname',
    DEX_KEY: 'oyatsu_defense_v3_dex',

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

    // ==========================================
    // レア度設定（全30種ゴキブリ・コレクションシステム）
    // ==========================================
    RARITY_CONFIG: {
        N:   { label: 'N',   weight: 90.0, unseenBonus: 1.0, auraColor: null,      se: null,         showTelop: false },
        R:   { label: 'R',   weight: 7.0,  unseenBonus: 1.8, auraColor: 0xC0D6E4,  se: 'rare_spawn', showTelop: false },
        SR:  { label: 'SR',  weight: 2.5,  unseenBonus: 2.5, auraColor: 0xFFD700,  se: 'sr_spawn',   showTelop: true  },
        SSR: { label: 'SSR', weight: 0.5,  unseenBonus: 3.5, auraColor: 'rainbow', se: 'ssr_spawn',  showTelop: true  }
    },

    // 確定30種マスターデータ（起動時にCSS色文字列をキャッシュ）
    ROACH_SPECIES: [
        // N（8種）
        { no: 1,  id: 'kuro',              name: 'クロゴキブリ',             rarity: 'N',   tint: 0x2B1D14, accentColor: null,     scaleX: 1.0,  scaleY: 1.0,  pattern: 'none',        ai: 'standard', hpMult: 1.0,  speedMult: 1.0,  scoreMult: 1.0,  traits: [], desc: '日本の家庭でおなじみの黒いG。卵を産んだり、仲間のフンで強化されたりする基本種。' },
        { no: 2,  id: 'chabane',           name: 'チャバネゴキブリ',         rarity: 'N',   tint: 0xC68B3C, accentColor: 0x3A2410, scaleX: 0.72, scaleY: 0.75, pattern: 'two_lines',   ai: 'fast',     hpMult: 0.7,  speedMult: 1.35, scoreMult: 1.0,  traits: ['small'], desc: '胸の2本線がトレードマークの小型種。すばしっこいが耐久力は低め。' },
        { no: 3,  id: 'yamato',            name: 'ヤマトゴキブリ',           rarity: 'N',   tint: 0x3D261C, accentColor: null,     scaleX: 0.95, scaleY: 0.95, pattern: 'none',        ai: 'standard', hpMult: 1.1,  speedMult: 0.95, scoreMult: 1.2,  traits: ['ice_resist'], desc: '日本の冬にも耐える在来種。寒さに強く、冷却スプレーの凍結時間が短い。' },
        { no: 4,  id: 'wamon',             name: 'ワモンゴキブリ',           rarity: 'N',   tint: 0x7A3818, accentColor: 0xE8B84B, scaleX: 1.25, scaleY: 1.3,  pattern: 'ring',        ai: 'tank',     hpMult: 1.5,  speedMult: 0.95, scoreMult: 1.5,  traits: [], desc: '背中の黄色い輪っか模様が特徴の大型種。タフなので連続で叩こう。' },
        { no: 5,  id: 'tobiiro',           name: 'トビイロゴキブリ',         rarity: 'N',   tint: 0x8F3A22, accentColor: 0xD9A441, scaleX: 1.2,  scaleY: 1.22, pattern: 'ring',        ai: 'tank',     hpMult: 1.35, speedMult: 1.1,  scoreMult: 1.5,  traits: [], desc: '赤褐色の大型種。ワモンに似て頑丈なうえ、足もそこそこ速い。' },
        { no: 6,  id: 'kowamon',           name: 'コワモンゴキブリ',         rarity: 'N',   tint: 0x382015, accentColor: 0xF5D042, scaleX: 0.95, scaleY: 1.0,  pattern: 'ring',        ai: 'fast',     hpMult: 1.0,  speedMult: 1.25, scoreMult: 1.3,  traits: [], desc: '小柄なワモン系。鮮やかな輪っか模様を揺らしながら素早く突っ込んでくる。' },
        { no: 7,  id: 'ie',                name: 'イエゴキブリ',             rarity: 'N',   tint: 0x8C4124, accentColor: 0xF2C94C, scaleX: 0.95, scaleY: 0.95, pattern: 'ring',        ai: 'detour',   hpMult: 1.0,  speedMult: 1.05, scoreMult: 1.3,  traits: [], desc: '警戒心が高く回り込むように侵入するタイプ。粘着シートを飛び越えることも。' },
        { no: 8,  id: 'morichabane',       name: 'モリチャバネゴキブリ',     rarity: 'N',   tint: 0xD19A45, accentColor: 0x3A2410, scaleX: 0.75, scaleY: 0.78, pattern: 'two_lines',   ai: 'airdrop',  hpMult: 0.8,  speedMult: 1.2,  scoreMult: 1.4,  traits: ['fly'], desc: '飛翔能力が高く、天井からフワッと飛来してくる森のチャバネ。着地を狙い撃て！' },
        // R（10種）
        { no: 9,  id: 'satsuma',           name: 'サツマゴキブリ',           rarity: 'R',   tint: 0x26262B, accentColor: 0x5A5A66, scaleX: 1.35, scaleY: 0.95, pattern: 'rim',         ai: 'tank',     hpMult: 1.8,  speedMult: 0.75, scoreMult: 2.5,  traits: ['round'], desc: '丸みのある平べったい体の南国種。ずんぐり鈍足だが結構しぶとい。' },
        { no: 10, id: 'urushi',            name: 'ウルシゴキブリ',           rarity: 'R',   tint: 0x140E0C, accentColor: 0xFFFFFF, scaleX: 1.05, scaleY: 1.05, pattern: 'gloss',       ai: 'fast',     hpMult: 1.2,  speedMult: 1.2,  scoreMult: 2.5,  traits: [], desc: '漆塗りのようにツヤツヤした真っ黒な体。素早く駆け抜ける光沢系レアG。' },
        { no: 11, id: 'kyoto',             name: 'キョウトゴキブリ',         rarity: 'R',   tint: 0x6E3B23, accentColor: 0xE6C9A2, scaleX: 0.85, scaleY: 0.9,  pattern: 'rim',         ai: 'detour',   hpMult: 1.1,  speedMult: 1.1,  scoreMult: 3.0,  traits: [], desc: '淡い縁取り模様が上品な古都の名を持つ希少種。巧みに回り込んでくる。' },
        { no: 12, id: 'himemaru',          name: 'ヒメマルゴキブリ',         rarity: 'R',   tint: 0x2A2D34, accentColor: 0x9AA5B1, scaleX: 1.15, scaleY: 0.78, pattern: 'gloss',       ai: 'tank',     hpMult: 2.0,  speedMult: 0.7,  scoreMult: 3.0,  traits: ['round', 'hard_shell'], desc: 'ダンゴムシのように丸くて硬い殻を持つ種。ノックバックしにくい。' },
        { no: 13, id: 'oo_gokiburi',       name: 'オオゴキブリ',             rarity: 'R',   tint: 0x1E1612, accentColor: 0x4A3A32, scaleX: 1.35, scaleY: 1.4,  pattern: 'gloss',       ai: 'tank',     hpMult: 2.8,  speedMult: 0.65, scoreMult: 3.5,  traits: ['heavy'], desc: '朽ち木を食べて暮らす森の大型種。重厚な体格で押し切ろうとしてくる。' },
        { no: 14, id: 'dubia',             name: 'デュビア',                 rarity: 'R',   tint: 0x5C4D42, accentColor: 0x8C7B6B, scaleX: 1.35, scaleY: 1.05, pattern: 'mottled',     ai: 'tank',     hpMult: 1.9,  speedMult: 0.75, scoreMult: 2.5,  traits: ['round'], desc: 'まだら模様の幅広ボディ。おとなしい性質だが耐久力はある。' },
        { no: 15, id: 'turkistan',         name: 'トルキスタンゴキブリ',     rarity: 'R',   tint: 0xE87A24, accentColor: null,     scaleX: 0.95, scaleY: 0.95, pattern: 'none',        ai: 'fast',     hpMult: 1.0,  speedMult: 1.4,  scoreMult: 2.5,  traits: [], desc: '鮮やかなオレンジ色が目を引くスピードスター。別名レッドローチ。' },
        { no: 16, id: 'yellow_porcelain',  name: 'イエローポーセリンローチ', rarity: 'R',   tint: 0xFFE838, accentColor: 0x2B2418, scaleX: 0.95, scaleY: 0.95, pattern: 'rim',         ai: 'fast',     hpMult: 1.0,  speedMult: 1.3,  scoreMult: 3.0,  traits: [], desc: '陶器のような鮮やかな黄色と黒縁が印象的。軽快な足取りで迫る。' },
        { no: 17, id: 'orange_head',       name: 'オレンジヘッドローチ',     rarity: 'R',   tint: 0x2A2320, accentColor: 0xFF6B1A, scaleX: 1.15, scaleY: 1.15, pattern: 'head_accent', ai: 'detour',   hpMult: 1.4,  speedMult: 1.0,  scoreMult: 3.0,  traits: [], desc: '頭部だけが明るいオレンジ色の個性派。罠を警戒しつつ近づいてくる。' },
        { no: 18, id: 'horaana',           name: 'ホラアナゴキブリ',         rarity: 'R',   tint: 0xB89B72, accentColor: null,     scaleX: 0.52, scaleY: 0.52, pattern: 'none',        ai: 'fast',     hpMult: 0.5,  speedMult: 1.45, scoreMult: 3.5,  traits: ['tiny'], desc: '洞窟に棲む極小サイズ種。見た目はずば抜けて小さいが、落ち着いて叩けば当たる！' },
        // SR（8種）
        { no: 19, id: 'ruri',              name: 'ルリゴキブリ',             rarity: 'SR',  tint: 0x1A6BFF, accentColor: 0x80D8FF, scaleX: 0.92, scaleY: 0.95, pattern: 'gloss',       ai: 'detour',   hpMult: 1.2,  speedMult: 1.45, scoreMult: 5.0,  traits: ['metallic'], desc: '宝石のように輝く瑠璃色の南西諸島レア種。華麗な動きで罠をかいくぐる。' },
        { no: 20, id: 'yaeyama_madara',    name: 'ヤエヤママダラゴキブリ',   rarity: 'SR',  tint: 0x7A5C43, accentColor: 0x2E1F14, scaleX: 1.55, scaleY: 1.55, pattern: 'mottled',     ai: 'tank',     hpMult: 3.5,  speedMult: 0.75, scoreMult: 6.0,  traits: ['huge'], desc: '日本最大級を誇るまだら模様の巨体。圧倒的タフネスで正面から迫る。' },
        { no: 21, id: 'madagascar',        name: 'マダガスカルオオゴキブリ', rarity: 'SR',  tint: 0x4A2511, accentColor: 0x1C0D05, scaleX: 1.5,  scaleY: 1.6,  pattern: 'stripe',      ai: 'tank',     hpMult: 3.8,  speedMult: 0.65, scoreMult: 6.0,  traits: ['huge', 'hiss_se'], desc: '気門から「シューッ！」と威嚇音を鳴らす超大型種。凍結と毒で削り切ろう。' },
        { no: 22, id: 'domino',            name: 'ドミノローチ',             rarity: 'SR',  tint: 0x18181B, accentColor: 0xFFFFFF, scaleX: 1.15, scaleY: 1.0,  pattern: 'dots',        ai: 'detour',   hpMult: 1.4,  speedMult: 1.15, scoreMult: 5.0,  traits: [], desc: '白黒の水玉模様がおしゃれなインド原産種。倒すとケーキHPが少し回復する！' },
        { no: 23, id: 'green_banana',      name: 'グリーンバナナゴキブリ',   rarity: 'SR',  tint: 0x4CE64C, accentColor: 0xD9FF66, scaleX: 0.95, scaleY: 1.05, pattern: 'gloss',       ai: 'airdrop',  hpMult: 1.1,  speedMult: 1.35, scoreMult: 5.5,  traits: ['fly'], desc: '蛍光グリーンの美しい体で天井から舞い降りる人気レア種。素早いので要注意。' },
        { no: 24, id: 'question_mark',     name: 'クエスチョンマークローチ', rarity: 'SR',  tint: 0x1B1B1F, accentColor: 0xFFFDF0, scaleX: 1.2,  scaleY: 1.05, pattern: 'question',    ai: 'detour',   hpMult: 1.5,  speedMult: 1.3,  scoreMult: 5.5,  traits: [], desc: '背中にクッキリと「？」模様を背負う不思議なレア種。変幻自在に回り込む。' },
        { no: 25, id: 'halloween_hissing', name: 'ハロウィンヒッシングローチ', rarity: 'SR', tint: 0xFF7A00, accentColor: 0x1A1412, scaleX: 1.35, scaleY: 1.4, pattern: 'stripe',     ai: 'tank',     hpMult: 2.6,  speedMult: 0.9,  scoreMult: 5.5,  traits: ['hiss_se'], desc: 'オレンジと黒のしま模様がハロウィン気分の威嚇G。見た目通りかなり頑丈。' },
        { no: 26, id: 'tentou',            name: 'テントウゴキブリ',         rarity: 'SR',  tint: 0xE62E2D, accentColor: 0x141414, scaleX: 1.2,  scaleY: 0.85, pattern: 'dots',        ai: 'fast',     hpMult: 1.2,  speedMult: 1.35, scoreMult: 6.0,  traits: ['round'], desc: 'テントウムシそっくりに擬態した赤黒ドット種。可愛さに油断すると素早く抜かれる！' },
        // SSR（4種）
        { no: 27, id: 'benieri_ruri',      name: 'ベニエリルリゴキブリ',     rarity: 'SSR', tint: 0x00A3A3, accentColor: 0xFF4522, scaleX: 1.0,  scaleY: 1.0,  pattern: 'collar',      ai: 'detour',   hpMult: 1.8,  speedMult: 1.55, scoreMult: 10.0, traits: ['metallic'], desc: '青い金属光沢に赤い襟巻きが映える幻の美麗種。超高速＆巧みな回避が厄介！' },
        { no: 28, id: 'yoroi_mogura',      name: 'ヨロイモグラゴキブリ',     rarity: 'SSR', tint: 0x6B3B1E, accentColor: 0x3D1E0D, scaleX: 1.65, scaleY: 1.55, pattern: 'gloss',       ai: 'tank',     hpMult: 6.0,  speedMult: 0.55, scoreMult: 12.0, traits: ['huge', 'heavy', 'armor'], desc: '世界最重量の鎧をまとう重戦車SSR。凍らせないと新聞紙を弾き返す鉄壁の装甲！' },
        { no: 29, id: 'death_head',        name: 'オオメンガタブラベルス',   rarity: 'SSR', tint: 0x8F7252, accentColor: 0x1C1410, scaleX: 1.55, scaleY: 1.65, pattern: 'skull',       ai: 'tank',     hpMult: 4.5,  speedMult: 0.85, scoreMult: 12.0, traits: ['huge'], desc: '背中にドクロ模様を宿す大迫力のSSR。巨体にしては足が速く、総力戦になる。' },
        { no: 30, id: 'molted_white',      name: '脱皮直後の白いゴキブリ',   rarity: 'SSR', tint: 0xFFFFFF, accentColor: 0xD6F5FF, scaleX: 1.0,  scaleY: 1.05, pattern: 'white_glow',  ai: 'flee',     hpMult: 1.0,  speedMult: 1.85, scoreMult: 15.0, traits: ['metal_flee', 'ignore_cake'], desc: '脱皮したてで真っ白に輝く超レア個体！ケーキ目もくれず反対側へ猛ダッシュで逃げる。氷結や粘着で足止めして仕留めろ！' }
    ],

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

// 初期化時に色文字列(hexToCss)とID検索マップ・レア度別集計を事前キャッシュ（毎フレーム変換ゼロ）
(() => {
    const C = window.OYATSU_CONFIG;
    function hexToCss(num) {
        if (typeof num === 'string') return num;
        if (typeof num !== 'number') return null;
        return '#' + num.toString(16).padStart(6, '0');
    }
    function darkenHexCss(num, factor = 0.55) {
        if (typeof num !== 'number') return '#1c1008';
        const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
        const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
        const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
        return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
    }

    C.hexToCss = hexToCss;

    Object.keys(C.RARITY_CONFIG).forEach(k => {
        const rc = C.RARITY_CONFIG[k];
        rc.auraCss = rc.auraColor === 'rainbow' ? 'rainbow' : hexToCss(rc.auraColor);
    });

    const map = {};
    const byRarity = { N: [], R: [], SR: [], SSR: [] };
    C.ROACH_SPECIES.forEach(s => {
        s.tintCss = hexToCss(s.tint);
        s.tintDarkCss = s.id === 'molted_white' ? '#cbe8f6' : darkenHexCss(s.tint, 0.52);
        s.accentCss = hexToCss(s.accentColor);
        const rewardMult = s.rarity === 'N' ? 12 : (s.rarity === 'R' ? 10 : 9);
        s.reward = Math.max(10, Math.round(rewardMult * s.scoreMult));
        map[s.id] = s;
        if (byRarity[s.rarity]) byRarity[s.rarity].push(s);
    });
    C.ROACH_SPECIES_MAP = map;
    C.ROACH_BY_RARITY = byRarity;
})();