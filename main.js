/**
 * おやつディフェンス！G軍団襲来 - ゲームループ・ロジック・画面遷移
 */
(() => {
    const CONFIG = window.OYATSU_CONFIG;
    const Sound = window.OYATSU_AUDIO;
    const Graphics = window.OYATSU_GRAPHICS;

    const appEl = document.getElementById('app');
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const fieldWrap = document.getElementById('field-wrap');
    const titleCanvas = document.getElementById('title-stage-canvas');
    const titleCtx = titleCanvas ? titleCanvas.getContext('2d') : null;

    // HUD・ツールバー要素
    const hudWave = document.getElementById('hud-wave');
    const hudScore = document.getElementById('hud-score');
    const hudGold = document.getElementById('hud-gold');
    const hudSpider = document.getElementById('hud-spider');
    const hpBarFill = document.getElementById('hp-bar-fill');
    const hpText = document.getElementById('hp-text');
    const pauseBtn = document.getElementById('pause-btn');
    const muteBtn = document.getElementById('mute-btn');
    const demoBanner = document.getElementById('demo-banner');

    const toolBtns = document.querySelectorAll('.tool-btn');
    const btnSpray = document.getElementById('btn-spray');
    const btnFreeze = document.getElementById('btn-freeze');
    const btnBomb = document.getElementById('btn-bomb');
    const costBomb = document.getElementById('cost-bomb');
    const btnSticky = document.getElementById('btn-sticky');
    const costSticky = document.getElementById('cost-sticky');
    const btnPoison = document.getElementById('btn-poison');
    const costPoison = document.getElementById('cost-poison');
    const btnSpider = document.getElementById('btn-spider');
    const costSpider = document.getElementById('cost-spider');
    const btnMousetrap = document.getElementById('btn-mousetrap');
    const costMousetrap = document.getElementById('cost-mousetrap');

    // オーバーレイ要素
    const splashScreen = document.getElementById('splash-screen');
    const titleScreen = document.getElementById('title-screen');
    const rankingScreen = document.getElementById('ranking-screen');
    const dexScreen = document.getElementById('dex-screen');
    const pauseScreen = document.getElementById('pause-screen');
    const nameEntryScreen = document.getElementById('name-entry-screen');
    const gameoverScreen = document.getElementById('gameover-screen');

    const splashSoundOnBtn = document.getElementById('splash-sound-on');
    const splashSoundOffBtn = document.getElementById('splash-sound-off');
    const startBtn = document.getElementById('start-btn');
    const openRankBtn = document.getElementById('open-rank-btn');
    const openDexBtn = document.getElementById('open-dex-btn');
    const goDexBtn = document.getElementById('go-dex-btn');
    const dexBackBtn = document.getElementById('dex-back-btn');
    const dexProgressEl = document.getElementById('dex-progress');
    const dexRarityBar = document.getElementById('dex-rarity-bar');
    const dexDevBar = document.getElementById('dex-dev-bar');
    const dexDevUnlockBtn = document.getElementById('dex-dev-unlock-all');
    const dexDevResetBtn = document.getElementById('dex-dev-reset');
    const dexListEl = document.getElementById('dex-list');
    const dexTabs = document.querySelectorAll('.dex-tab');
    const dexChips = document.querySelectorAll('.dex-chip');
    const rankStartBtn = document.getElementById('rank-start-btn');
    const rankBackBtn = document.getElementById('rank-back-btn');
    const rankListEl = document.getElementById('rank-list');
    const resumeBtn = document.getElementById('resume-btn');
    const quitBtn = document.getElementById('quit-btn');
    const entryScoreEl = document.getElementById('entry-score');
    const playerNameInput = document.getElementById('player-name-input');
    const saveNameBtn = document.getElementById('save-name-btn');
    const retryBtn = document.getElementById('retry-btn');
    const goRankBtn = document.getElementById('go-rank-btn');
    const resWave = document.getElementById('res-wave');
    const resScore = document.getElementById('res-score');
    const resKills = document.getElementById('res-kills');
    const resRareDetail = document.getElementById('res-rare-detail');

    const {
        COSTS, MAX_STICKIES, MAX_POISONS, MAX_SPIDERS, MAX_MOUSETRAPS, MAX_EGGS,
        EGG_HATCH_TIME, TRACK_MARGIN, ENEMY_TYPES, WARY, AIR_DROP,
        RARITY_CONFIG, SPAWN_RULES, ROACH_SPECIES, ROACH_SPECIES_MAP, ROACH_BY_RARITY
    } = CONFIG;

    // デバッグUI・テスト機能はローカル環境（localhost / 127.0.0.1 / ::1 / file://）かつ ?dev=1 のときのみ有効
    const IS_LOCAL_HOST = ['localhost', '127.0.0.1', '::1', '[::1]', ''].includes(window.location.hostname);
    const IS_DEV = IS_LOCAL_HOST && new URLSearchParams(window.location.search).get('dev') === '1';

    // ==========================================
    // IndexedDB セーブ管理（PLiCyクラウドセーブ対応・既存localStorageから自動移行・障害時フォールバック）
    // ==========================================
    const DB_NAME = 'oyatsu_defense_db';
    const DB_STORE = 'kv';
    let idbConn = null;
    let idbReady = false;
    let idbFailed = false;
    const pendingIdbWrites = {};

    function lsReadRaw(key) {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }

    function lsReadJson(key, fallback) {
        const raw = lsReadRaw(key);
        if (raw === null) return { exists: false, value: fallback };
        try {
            const parsed = JSON.parse(raw);
            return { exists: true, value: parsed };
        } catch (e) {
            return { exists: false, value: fallback };
        }
    }

    function lsWriteFallback(key, value) {
        try {
            const str = (typeof value === 'string') ? value : JSON.stringify(value);
            localStorage.setItem(key, str);
        } catch (e) {}
    }

    function openSaveDB() {
        return new Promise((resolve) => {
            try {
                if (typeof indexedDB === 'undefined' || !indexedDB) {
                    idbFailed = true;
                    resolve(null);
                    return;
                }
                const req = indexedDB.open(DB_NAME, 1);
                req.onupgradeneeded = (ev) => {
                    const db = ev.target.result;
                    if (!db.objectStoreNames.contains(DB_STORE)) {
                        db.createObjectStore(DB_STORE);
                    }
                };
                req.onsuccess = (ev) => {
                    idbConn = ev.target.result;
                    idbReady = true;
                    resolve(idbConn);
                };
                req.onerror = () => {
                    idbFailed = true;
                    resolve(null);
                };
                req.onblocked = () => {
                    idbFailed = true;
                    resolve(null);
                };
            } catch (e) {
                idbFailed = true;
                resolve(null);
            }
        });
    }

    function idbGet(db, key) {
        return new Promise((resolve, reject) => {
            try {
                const tx = db.transaction(DB_STORE, 'readonly');
                const req = tx.objectStore(DB_STORE).get(key);
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => reject(req.error);
            } catch (e) {
                reject(e);
            }
        });
    }

    function idbPut(db, key, value) {
        return new Promise((resolve, reject) => {
            try {
                const tx = db.transaction(DB_STORE, 'readwrite');
                const req = tx.objectStore(DB_STORE).put(value, key);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => reject(tx.error || req.error);
                tx.onabort = () => reject(tx.error || new Error('idb abort'));
            } catch (e) {
                reject(e);
            }
        });
    }

    function persistSave(key, value) {
        if (idbReady && idbConn) {
            idbPut(idbConn, key, value).catch(() => {
                idbFailed = true;
                lsWriteFallback(key, value);
            });
        } else if (idbFailed) {
            lsWriteFallback(key, value);
        } else {
            pendingIdbWrites[key] = value;
        }
    }

    // 同期参照用インメモリキャッシュ（IndexedDB読み込み完了前の数msも安全に動作）
    const initDexLs = lsReadJson(CONFIG.DEX_KEY, {});
    const initRankLs = lsReadJson(CONFIG.RANK_KEY, []);
    const initNameRaw = lsReadRaw(CONFIG.NAME_KEY);

    let dexData = (initDexLs.value && typeof initDexLs.value === 'object' && !Array.isArray(initDexLs.value)) ? initDexLs.value : {};
    let rankList = Array.isArray(initRankLs.value) ? initRankLs.value.slice(0, 10) : [];
    let lastPlayerName = typeof initNameRaw === 'string' ? initNameRaw : '';

    async function initSaveStorage() {
        const db = await openSaveDB();
        if (!db) {
            Object.keys(pendingIdbWrites).forEach(k => {
                lsWriteFallback(k, pendingIdbWrites[k]);
                delete pendingIdbWrites[k];
            });
            return;
        }

        // 1. 図鑑データ（IDB優先、IDBが空でlocalStorageに既存データがあれば自動移行）
        try {
            if (CONFIG.DEX_KEY in pendingIdbWrites) {
                await idbPut(db, CONFIG.DEX_KEY, pendingIdbWrites[CONFIG.DEX_KEY]);
                delete pendingIdbWrites[CONFIG.DEX_KEY];
            } else {
                const v = await idbGet(db, CONFIG.DEX_KEY);
                if (v !== undefined && v && typeof v === 'object' && !Array.isArray(v)) {
                    dexData = v;
                } else if (initDexLs.exists && initDexLs.value && typeof initDexLs.value === 'object') {
                    dexData = initDexLs.value;
                    await idbPut(db, CONFIG.DEX_KEY, dexData);
                }
            }
        } catch (e) {}

        // 2. ランキングデータ
        try {
            if (CONFIG.RANK_KEY in pendingIdbWrites) {
                await idbPut(db, CONFIG.RANK_KEY, pendingIdbWrites[CONFIG.RANK_KEY]);
                delete pendingIdbWrites[CONFIG.RANK_KEY];
            } else {
                const v = await idbGet(db, CONFIG.RANK_KEY);
                if (v !== undefined && Array.isArray(v)) {
                    rankList = v.slice(0, 10);
                } else if (initRankLs.exists && Array.isArray(initRankLs.value)) {
                    rankList = initRankLs.value.slice(0, 10);
                    await idbPut(db, CONFIG.RANK_KEY, rankList);
                }
            }
        } catch (e) {}

        // 3. 最後に使ったプレイヤー名
        try {
            if (CONFIG.NAME_KEY in pendingIdbWrites) {
                await idbPut(db, CONFIG.NAME_KEY, pendingIdbWrites[CONFIG.NAME_KEY]);
                delete pendingIdbWrites[CONFIG.NAME_KEY];
            } else {
                const v = await idbGet(db, CONFIG.NAME_KEY);
                if (typeof v === 'string') {
                    lastPlayerName = v;
                } else if (typeof initNameRaw === 'string' && initNameRaw.length > 0) {
                    lastPlayerName = initNameRaw;
                    await idbPut(db, CONFIG.NAME_KEY, lastPlayerName);
                }
            }
        } catch (e) {}

        if (mode === 'DEX') renderDex(currentDexTab, currentDexRarity);
        if (mode === 'RANKING') renderRanking();
    }

    function saveDex() {
        persistSave(CONFIG.DEX_KEY, dexData);
    }

    function isSpeciesSeen(speciesId) {
        const entry = dexData[speciesId];
        return !!(entry && (entry.discovered || entry.kills > 0));
    }

    function getSpeciesKills(speciesId) {
        const entry = dexData[speciesId];
        return (entry && typeof entry.kills === 'number') ? entry.kills : 0;
    }

    function getDiscoveredCount() {
        let count = 0;
        for (let i = 0; i < ROACH_SPECIES.length; i++) {
            if (isSpeciesSeen(ROACH_SPECIES[i].id)) count++;
        }
        return count;
    }

    function recordSpeciesKill(speciesId) {
        if (!speciesId || !ROACH_SPECIES_MAP[speciesId]) return false;
        const wasSeen = isSpeciesSeen(speciesId);
        if (!dexData[speciesId]) dexData[speciesId] = { discovered: true, kills: 0 };
        dexData[speciesId].discovered = true;
        dexData[speciesId].kills = (dexData[speciesId].kills || 0) + 1;
        saveDex();
        return !wasSeen;
    }

    function recordMouseKill(mouseId) {
        if (!mouseId) return;
        if (!dexData[mouseId]) dexData[mouseId] = { discovered: true, kills: 0 };
        dexData[mouseId].discovered = true;
        dexData[mouseId].kills = (dexData[mouseId].kills || 0) + 1;
        saveDex();
    }

    function unlockAllDexDev() {
        ROACH_SPECIES.forEach(s => {
            const prevKills = getSpeciesKills(s.id);
            dexData[s.id] = { discovered: true, kills: Math.max(1, prevKills) };
        });
        ['mouse_small', 'mouse_big'].forEach(mid => {
            dexData[mid] = { discovered: true, kills: Math.max(1, getSpeciesKills(mid)) };
        });
        saveDex();
    }

    function resetDexDev() {
        dexData = {};
        saveDex();
    }

    // 1プレイ内の個別種出現回数・最終出現WAVE記録（minWaveInterval / maxPerRun 判定用）
    let speciesRunCounts = {};
    let speciesLastWave = {};

    // 未登録補正（unseenBonus）＋WAVE条件・上限つき30種レア度抽選
    function rollRoachSpecies(currentWave = 1, waveRarityCounts = null, waveSpeciesCounts = null) {
        const rules = SPAWN_RULES || {};
        const earlyMultMap = rules.earlyWaveRareMult || {};
        const earlyRareMult = (earlyMultMap[currentWave] !== undefined) ? earlyMultMap[currentWave] : 1.0;
        const overrides = rules.speciesOverrides || {};

        let totalWeight = 0;
        const weights = new Array(ROACH_SPECIES.length);
        for (let i = 0; i < ROACH_SPECIES.length; i++) {
            const s = ROACH_SPECIES[i];
            const rc = RARITY_CONFIG[s.rarity] || RARITY_CONFIG.N;
            const ov = overrides[s.id] || null;

            // レア度ごとの解禁WAVE・1WAVE上限チェック
            const reqWave = Math.max(rc.minWave || 1, (ov && ov.minWave) || 1);
            if (currentWave < reqWave) { weights[i] = 0; continue; }
            if (waveRarityCounts && rc.maxPerWave !== null && rc.maxPerWave !== undefined) {
                if ((waveRarityCounts[s.rarity] || 0) >= rc.maxPerWave) { weights[i] = 0; continue; }
            }

            // 個別種の上限・再出現間隔チェック
            if (ov) {
                if (waveSpeciesCounts && ov.maxPerWave !== null && ov.maxPerWave !== undefined) {
                    if ((waveSpeciesCounts[s.id] || 0) >= ov.maxPerWave) { weights[i] = 0; continue; }
                }
                if (ov.maxPerRun !== null && ov.maxPerRun !== undefined) {
                    if ((speciesRunCounts[s.id] || 0) >= ov.maxPerRun) { weights[i] = 0; continue; }
                }
                if (ov.minWaveInterval && speciesLastWave[s.id] !== undefined) {
                    if (currentWave - speciesLastWave[s.id] <= ov.minWaveInterval) { weights[i] = 0; continue; }
                }
            }

            const seen = isSpeciesSeen(s.id);
            const tierCount = (ROACH_BY_RARITY[s.rarity] && ROACH_BY_RARITY[s.rarity].length) || 1;
            let w = rc.weight / tierCount;
            if (!seen) w *= rc.unseenBonus;
            if (s.rarity !== 'N') w *= earlyRareMult;
            if (ov) {
                const spMult = (seen && typeof ov.seenWeightMult === 'number')
                    ? ov.seenWeightMult
                    : (typeof ov.weightMult === 'number' ? ov.weightMult : 1.0);
                w *= spMult;
            }

            weights[i] = Math.max(0, w);
            totalWeight += weights[i];
        }
        if (totalWeight <= 0) return ROACH_SPECIES[0];

        let r = Math.random() * totalWeight;
        for (let i = 0; i < ROACH_SPECIES.length; i++) {
            if (weights[i] <= 0) continue;
            r -= weights[i];
            if (r <= 0) return ROACH_SPECIES[i];
        }
        return ROACH_SPECIES[0];
    }

    // ==========================================
    // ランキング管理（IndexedDB＋localStorageフォールバック）
    // ==========================================
    function loadRanks() {
        return rankList.slice();
    }

    function saveRanks(list) {
        rankList = list.slice(0, 10);
        persistSave(CONFIG.RANK_KEY, rankList);
    }

    function isRankIn(val) {
        if (val <= 0) return false;
        const list = loadRanks();
        if (list.length < 10) return true;
        return val > list[list.length - 1].score;
    }

    function addRankEntry(name, val, wv) {
        const list = loadRanks();
        list.push({ name: (name || 'プレイヤー').slice(0, 8), score: val, wave: wv });
        list.sort((a, b) => b.score - a.score);
        saveRanks(list);
        lastPlayerName = name || '';
        persistSave(CONFIG.NAME_KEY, lastPlayerName);
    }

    function renderRanking() {
        const list = loadRanks();
        rankListEl.innerHTML = '';
        if (list.length === 0) {
            const li = document.createElement('li');
            li.className = 'rank-item';
            li.style.gridTemplateColumns = '1fr';
            li.style.textAlign = 'center';
            li.textContent = 'まだ記録がありません。最初の防衛記録を作ろう！';
            rankListEl.appendChild(li);
            return;
        }
        list.slice(0, 10).forEach((item, idx) => {
            const li = document.createElement('li');
            li.className = 'rank-item' + (idx === 0 ? ' top1' : idx === 1 ? ' top2' : idx === 2 ? ' top3' : '');
            li.innerHTML = `
                <span class="r-num">${idx + 1}位</span>
                <span class="r-name"></span>
                <span class="r-wave">W${item.wave}</span>
                <span class="r-score">${item.score}</span>
            `;
            li.querySelector('.r-name').textContent = item.name;
            rankListEl.appendChild(li);
        });
    }

    // ==========================================
    // ゲーム状態
    // ==========================================
    let mode = 'SPLASH'; // SPLASH | TITLE | DEMO | RANKING | PLAYING | PAUSED | GO_DIVE | GO_DIZZY | NAME_ENTRY | GAMEOVER
    let attractTimer = 0;
    let rankReturnTo = 'TITLE';

    let W = 400, H = 600, dpr = 1;
    // ケーキを大きめに調整（外周トラックとぶつからない位置に配置）
    const CAKE = { x: 200, y: 88, radius: 44, dangerRadius: 84, hp: 100, maxHp: 100, hitFlash: 0 };

    let nextId = 1;
    let wave = 1;
    let score = 0;
    let gold = 120;
    let kills = 0;
    let stats = { banana: 0, yoroi: 0, domino: 0, mouseSmall: 0, mouseBig: 0, eggDestroyed: 0 };

    let selectedTool = 'newspaper';
    let bombLeft = 1;
    let sprayTickCd = 0;
    let freezeTickCd = 0;
    let hitstopTimer = 0;

    let waveQueue = [];
    let spawnTimer = 0;
    let waveClearTimer = 0;
    let mouseSmallTimer = 14.0;
    let mouseBigTimer = 11.0;
    let airDropTimer = AIR_DROP.firstDelay;

    let enemies = [];
    let airDrops = [];
    let eggs = [];
    let poops = [];
    let smallMice = [];
    let bigMice = [];
    let traps = [];
    let spiders = [];
    let particles = [];
    let popups = [];
    let slaps = [];
    let sparks = [];
    let sprayPuffs = [];
    let telops = [];

    // タイトル画面専用の周回ジオラマ状態（中央タイトル表示の周りをぐるぐる動く）
    let TW = 400, TH = 720;
    const titleStage = {
        W: 400, H: 720,
        traps: [],
        spiders: [],
        enemies: [],
        smallMice: [],
        bigMice: [],
        sprayPuffs: [],
        particles: [],
        popups: [],
        spawnTimer: 0,
        actionTimer: 0,
        poisonRespawnTimer: 0
    };

    let bombSmokeAlpha = 0;
    let flashAlpha = 0;
    let flashColor = '#fff';
    let shakeTime = 0;
    let shakeMag = 0;
    let goTimer = 0;
    let bannerText = '';
    let bannerTimer = 0;
    let bannerColor = '#ffe066';

    let pointer = { x: 200, y: 300, down: false, inField: false };

    function resize() {
        const rect = fieldWrap.getBoundingClientRect();
        W = rect.width;
        H = rect.height;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(W * dpr);
        canvas.height = Math.floor(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        CAKE.x = W / 2;
        CAKE.y = Math.max(84, Math.min(98, H * 0.145));

        if (titleCanvas && titleCtx && appEl) {
            const ar = appEl.getBoundingClientRect();
            TW = ar.width || W;
            TH = ar.height || H;
            titleCanvas.width = Math.floor(TW * dpr);
            titleCanvas.height = Math.floor(TH * dpr);
            titleCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
            titleStage.W = TW;
            titleStage.H = TH;
        }
    }
    window.addEventListener('resize', resize);

    let currentDexTab = 'roach';
    let currentDexRarity = 'all';
    let dexReturnTo = 'TITLE';

    function renderDex(tab = currentDexTab, rarity = currentDexRarity) {
        currentDexTab = tab;
        currentDexRarity = rarity;

        if (dexProgressEl) {
            dexProgressEl.textContent = `発見数 ${getDiscoveredCount()} / ${ROACH_SPECIES.length}`;
        }
        dexTabs.forEach(tb => tb.classList.toggle('active', tb.dataset.tab === tab));
        if (dexRarityBar) {
            dexRarityBar.classList.toggle('hidden', tab !== 'roach');
        }
        dexChips.forEach(ch => ch.classList.toggle('active', ch.dataset.rarity === rarity));
        if (dexDevBar) {
            dexDevBar.classList.toggle('hidden', !IS_DEV);
        }

        dexListEl.innerHTML = '';

        // 1. 害虫図鑑（全30種・発見済は説明＆ステータス常時表示、未発見は黒シルエット＆???コンパクト表示）
        if (tab === 'roach') {
            const list = ROACH_SPECIES.filter(s => rarity === 'all' || s.rarity === rarity);
            list.forEach(sp => {
                const seen = isSpeciesSeen(sp.id);
                const killCount = getSpeciesKills(sp.id);

                const card = document.createElement('div');
                card.className = 'dex-item' + (seen ? ` rarity-${sp.rarity} expanded` : ' is-locked');

                const head = document.createElement('div');
                head.className = 'dex-head';

                const thumb = document.createElement('img');
                thumb.className = 'dex-thumb';
                thumb.alt = seen ? sp.name : '未発見';
                thumb.src = Graphics.getSpeciesIconDataUrl(sp, seen);
                head.appendChild(thumb);

                const meta = document.createElement('div');
                meta.className = 'dex-meta';

                const nameRow = document.createElement('div');
                nameRow.className = 'dex-name-row';

                const noEl = document.createElement('span');
                noEl.className = 'dex-no';
                noEl.textContent = `No.${String(sp.no).padStart(2, '0')}`;

                const rarEl = document.createElement('span');
                rarEl.className = `dex-rarity r-${sp.rarity}`;
                rarEl.textContent = sp.rarity;

                const nameEl = document.createElement('span');
                nameEl.className = 'dex-name';
                nameEl.textContent = seen ? sp.name : '???';

                nameRow.appendChild(noEl);
                nameRow.appendChild(rarEl);
                nameRow.appendChild(nameEl);

                const killsRow = document.createElement('div');
                killsRow.className = 'dex-kills-row';
                const kTxt = document.createElement('span');
                kTxt.textContent = seen
                    ? `累計撃破: ${killCount}匹 / 報酬 ¥${sp.reward}`
                    : '未発見（撃破して図鑑登録！）';
                killsRow.appendChild(kTxt);

                meta.appendChild(nameRow);
                meta.appendChild(killsRow);
                head.appendChild(meta);

                card.appendChild(head);

                if (seen) {
                    const body = document.createElement('div');
                    body.className = 'dex-body';
                    const descEl = document.createElement('p');
                    descEl.className = 'dex-desc';
                    descEl.textContent = sp.description || '';
                    body.appendChild(descEl);

                    const stEl = document.createElement('div');
                    stEl.className = 'dex-stats';
                    const aiLabels = { standard: '通常', fast: '高速', detour: '警戒・迂回', tank: '重量級', airdrop: '空から飛来', flee: '高速逃走' };
                    const killScore = Math.round(ENEMY_TYPES.normal.score * sp.scoreMult);
                    stEl.textContent = `タイプ: ${aiLabels[sp.ai] || '通常'} ／ 耐久×${sp.hpMult} ／ 速度×${sp.speedMult} ／ スコア ${killScore}点`;
                    body.appendChild(stEl);
                    card.appendChild(body);
                }

                dexListEl.appendChild(card);
            });
        } else if (tab === 'weapon') {
            // 2. 武器図鑑（既存武器7種：実用データ＋誕生日のドタバタフレーバー）
            (CONFIG.WEAPON_DEX || []).forEach(w => {
                const card = document.createElement('div');
                card.className = 'dex-item';

                const head = document.createElement('div');
                head.className = 'dex-head';

                const ico = document.createElement('div');
                ico.className = 'dex-weapon-ico';
                ico.textContent = w.icon;
                head.appendChild(ico);

                const meta = document.createElement('div');
                meta.className = 'dex-meta';

                const nameRow = document.createElement('div');
                nameRow.className = 'dex-name-row';
                const nameEl = document.createElement('span');
                nameEl.className = 'dex-name';
                nameEl.textContent = w.name;
                const costEl = document.createElement('span');
                costEl.className = 'dex-tag tag-normal';
                costEl.textContent = w.costText;
                nameRow.appendChild(nameEl);
                nameRow.appendChild(costEl);

                const statsEl = document.createElement('div');
                statsEl.className = 'dex-stats';
                statsEl.textContent = w.stats;

                meta.appendChild(nameRow);
                meta.appendChild(statsEl);
                head.appendChild(meta);

                const cautionEl = document.createElement('div');
                cautionEl.className = 'dex-caution';
                cautionEl.textContent = `※ ${w.caution}`;

                const flavorEl = document.createElement('div');
                flavorEl.className = 'dex-flavor';
                flavorEl.textContent = w.flavor;

                card.appendChild(head);
                card.appendChild(cautionEl);
                card.appendChild(flavorEl);
                dexListEl.appendChild(card);
            });
        } else if (tab === 'special' && CONFIG.SPECIAL_DEX) {
            // 3. 特別枠：誕生日ストーリー＆アシダカ軍曹（＋ネズミ参考情報）
            const sp = CONFIG.SPECIAL_DEX;

            const storyBox = document.createElement('div');
            storyBox.className = 'dex-story-box';
            const sTitle = document.createElement('h3');
            sTitle.className = 'dex-story-title';
            sTitle.textContent = sp.storyTitle;
            const sText = document.createElement('p');
            sText.className = 'dex-desc';
            sText.textContent = sp.storyText;
            storyBox.appendChild(sTitle);
            storyBox.appendChild(sText);
            dexListEl.appendChild(storyBox);

            const sg = sp.sergeant;
            const sgCard = document.createElement('div');
            sgCard.className = 'dex-item rarity-SR';
            const sgHead = document.createElement('div');
            sgHead.className = 'dex-head';
            const sgImg = document.createElement('img');
            sgImg.className = 'dex-thumb';
            sgImg.alt = sg.name;
            sgImg.src = Graphics.getPestIconDataUrl('spider');
            sgHead.appendChild(sgImg);

            const sgMeta = document.createElement('div');
            sgMeta.className = 'dex-meta';
            const sgRow = document.createElement('div');
            sgRow.className = 'dex-name-row';
            const sgName = document.createElement('span');
            sgName.className = 'dex-name';
            sgName.textContent = sg.name;
            const sgTag = document.createElement('span');
            sgTag.className = 'dex-tag tag-ally';
            sgTag.textContent = sg.badge;
            sgRow.appendChild(sgName);
            sgRow.appendChild(sgTag);
            const sgStats = document.createElement('div');
            sgStats.className = 'dex-stats';
            sgStats.textContent = sg.stats;
            sgMeta.appendChild(sgRow);
            sgMeta.appendChild(sgStats);
            sgHead.appendChild(sgMeta);

            const sgCaution = document.createElement('div');
            sgCaution.className = 'dex-caution';
            sgCaution.textContent = `※ ${sg.caution}`;
            const sgFlavor = document.createElement('div');
            sgFlavor.className = 'dex-flavor';
            sgFlavor.textContent = sg.flavor;

            sgCard.appendChild(sgHead);
            sgCard.appendChild(sgCaution);
            sgCard.appendChild(sgFlavor);
            dexListEl.appendChild(sgCard);

            if (sp.miceNote && sp.miceNote.length) {
                const secLbl = document.createElement('div');
                secLbl.className = 'dex-section-lbl';
                secLbl.textContent = '🐭 おまけ：便乗してくる招かれざるネズミたち';
                dexListEl.appendChild(secLbl);

                sp.miceNote.forEach(m => {
                    const killCount = getSpeciesKills(m.id);
                    const mc = document.createElement('div');
                    mc.className = 'dex-item expanded';

                    const mh = document.createElement('div');
                    mh.className = 'dex-head';
                    const mImg = document.createElement('img');
                    mImg.className = 'dex-thumb';
                    mImg.alt = m.name;
                    mImg.src = Graphics.getPestIconDataUrl(m.id);
                    mh.appendChild(mImg);

                    const mm = document.createElement('div');
                    mm.className = 'dex-meta';
                    const mr = document.createElement('div');
                    mr.className = 'dex-name-row';
                    const mt = document.createElement('span');
                    mt.className = 'dex-tag ' + (m.id === 'mouse_big' ? 'tag-danger' : 'tag-mouse');
                    mt.textContent = m.tag;
                    const mn = document.createElement('span');
                    mn.className = 'dex-name';
                    mn.textContent = m.name;
                    mr.appendChild(mt);
                    mr.appendChild(mn);

                    const mkRow = document.createElement('div');
                    mkRow.className = 'dex-kills-row';
                    const mkTxt = document.createElement('span');
                    mkTxt.textContent = `累計撃破: ${killCount}匹 / 報酬 ¥${m.reward}`;
                    mkRow.appendChild(mkTxt);

                    mm.appendChild(mr);
                    mm.appendChild(mkRow);
                    mh.appendChild(mm);

                    const mBody = document.createElement('div');
                    mBody.className = 'dex-body';
                    const md = document.createElement('p');
                    md.className = 'dex-desc';
                    md.textContent = m.desc;
                    const ms = document.createElement('div');
                    ms.className = 'dex-stats';
                    ms.textContent = `タイプ: ${m.aiLabel} ／ スコア ${m.score}点`;
                    mBody.appendChild(md);
                    mBody.appendChild(ms);

                    mc.appendChild(mh);
                    mc.appendChild(mBody);
                    dexListEl.appendChild(mc);
                });
            }
        }

        dexListEl.scrollTop = 0;
    }

    // ==========================================
    // アーケード画面遷移
    // ==========================================
    function hideAllOverlays() {
        splashScreen.classList.add('hidden');
        titleScreen.classList.add('hidden');
        rankingScreen.classList.add('hidden');
        dexScreen.classList.add('hidden');
        pauseScreen.classList.add('hidden');
        nameEntryScreen.classList.add('hidden');
        gameoverScreen.classList.add('hidden');
        demoBanner.classList.add('hidden');
    }

    // 中央のタイトルUIを囲む角丸外周トラック上の座標を計算
    function titleOrbitPos(ang, inset = 0) {
        const cx = TW / 2;
        const cy = TH / 2;
        const rx = Math.max(70, TW * 0.44 - inset);
        const ry = Math.max(110, TH * 0.43 - inset);
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const p = 0.62;
        return {
            x: cx + Math.sign(ca) * Math.pow(Math.abs(ca), p) * rx,
            y: cy + Math.sign(sa) * Math.pow(Math.abs(sa), p) * ry
        };
    }

    function addTitlePopup(x, y, text, color = '#fff', size = 13) {
        titleStage.popups.push({ x, y, text, color, size, life: 1.0, vy: -32 });
    }

    function spawnTitleParticles(x, y, color, count, speed = 75, size = 4) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = speed * (0.4 + Math.random() * 0.8);
            titleStage.particles.push({
                x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
                r: size * (0.6 + Math.random() * 0.8),
                color, life: 0.42 + Math.random() * 0.3, maxLife: 0.72
            });
        }
    }

    function spawnTitleRoach() {
        const r = Math.random();
        const typeKey = r < 0.58 ? 'normal' : (r < 0.78 ? 'banana' : (r < 0.92 ? 'domino' : 'yoroi'));
        const t = ENEMY_TYPES[typeKey];
        const ang = Math.random() * Math.PI * 2;
        const inset = (Math.random() - 0.5) * 18;
        const pos = titleOrbitPos(ang, inset);
        const dir = Math.random() < 0.5 ? 1 : -1;
        titleStage.enemies.push({
            id: nextId++,
            type: typeKey,
            ...t,
            baseSpeed: t.speed,
            hp: t.hp,
            maxHp: t.hp,
            x: pos.x,
            y: pos.y,
            angle: ang + (dir > 0 ? Math.PI / 2 : -Math.PI / 2),
            orbitAng: ang,
            orbitDir: dir,
            orbitInset: inset,
            orbitSpeed: (0.42 + Math.random() * 0.34) * (t.speed / 56),
            legPhase: Math.random() * 10,
            capturedBy: null,
            fleeTimer: 0,
            freezeTimer: 0,
            eatTimer: 0,
            poisoned: false,
            poisonTick: 0,
            hitFlash: 0
        });
    }

    function spawnTitlePoisonBait() {
        const ang = Math.random() * Math.PI * 2;
        const inset = (Math.random() - 0.5) * 14;
        const pos = titleOrbitPos(ang, inset);
        titleStage.traps.push({
            type: 'poison',
            x: pos.x,
            y: pos.y,
            count: 0,
            max: 4,
            radius: 28
        });
    }

    function setupTitleScene() {
        titleStage.traps = [];
        titleStage.spiders = [];
        titleStage.enemies = [];
        titleStage.smallMice = [];
        titleStage.bigMice = [];
        titleStage.sprayPuffs = [];
        titleStage.particles = [];
        titleStage.popups = [];

        // 毒餌を2個、外周のランダム位置に設置
        for (let i = 0; i < 2; i++) spawnTitlePoisonBait();

        // アシダカグモ（軍曹）を2匹、タイトル外周のランダム位置に配置してぐるぐる巡回
        const baseAng = Math.random() * Math.PI * 2;
        for (let i = 0; i < 2; i++) {
            const ang = baseAng + i * Math.PI + (Math.random() - 0.5) * 0.9;
            const dir = Math.random() < 0.5 ? 1 : -1;
            const inset = (Math.random() - 0.5) * 12;
            const pos = titleOrbitPos(ang, inset);
            titleStage.spiders.push({
                id: nextId++,
                x: pos.x,
                y: pos.y,
                angle: ang + (dir > 0 ? Math.PI / 2 : -Math.PI / 2),
                orbitAng: ang,
                orbitDir: dir,
                orbitInset: inset,
                orbitSpeed: 0.46 + Math.random() * 0.22,
                hp: 100,
                maxHp: 100,
                legPhase: Math.random() * 6,
                capturedEnemyId: null,
                captureTimer: 0,
                digestTimer: 0,
                refugeTimer: 0,
                hitFlash: 0
            });
        }

        // ハツカネズミ＆ドブネズミも無敵で気持ちよく外周を走らせる
        const smAng = Math.random() * Math.PI * 2;
        const smDir = Math.random() < 0.5 ? 1 : -1;
        const smPos = titleOrbitPos(smAng, -8);
        titleStage.smallMice.push({
            x: smPos.x, y: smPos.y,
            angle: smAng + (smDir > 0 ? Math.PI / 2 : -Math.PI / 2),
            orbitAng: smAng, orbitDir: smDir, orbitInset: -8,
            orbitSpeed: 0.92 + Math.random() * 0.24,
            legPhase: Math.random() * 6,
            turnTimer: 4.5 + Math.random() * 4.0
        });

        const bmAng = smAng + Math.PI + (Math.random() - 0.5) * 0.8;
        const bmDir = -smDir;
        const bmPos = titleOrbitPos(bmAng, -4);
        titleStage.bigMice.push({
            x: bmPos.x, y: bmPos.y,
            angle: bmAng + (bmDir > 0 ? Math.PI / 2 : -Math.PI / 2),
            orbitAng: bmAng, orbitDir: bmDir, orbitInset: -4,
            orbitSpeed: 0.64 + Math.random() * 0.18,
            phase: 'CHARGE',
            legPhase: Math.random() * 6,
            turnTimer: 5.5 + Math.random() * 4.5
        });

        // ゴキブリをランダムに3〜4匹配置
        const initCount = 3 + Math.floor(Math.random() * 2);
        for (let i = 0; i < initCount; i++) spawnTitleRoach();

        titleStage.spawnTimer = 0.6 + Math.random() * 0.8;
        titleStage.actionTimer = 1.4 + Math.random() * 1.5;
        titleStage.poisonRespawnTimer = 0;
    }

    function updateTitleStage(dt) {
        const S = titleStage;

        for (let i = S.particles.length - 1; i >= 0; i--) {
            const p = S.particles[i];
            p.x += p.vx * dt; p.y += p.vy * dt;
            p.vx *= Math.pow(0.15, dt); p.vy *= Math.pow(0.15, dt);
            p.life -= dt;
            if (p.life <= 0) S.particles.splice(i, 1);
        }
        for (let i = S.popups.length - 1; i >= 0; i--) {
            const pop = S.popups[i];
            pop.y += pop.vy * dt; pop.life -= dt * 1.15;
            if (pop.life <= 0) S.popups.splice(i, 1);
        }
        for (let i = S.sprayPuffs.length - 1; i >= 0; i--) {
            S.sprayPuffs[i].life -= dt;
            if (S.sprayPuffs[i].life <= 0) S.sprayPuffs.splice(i, 1);
        }

        // 毒餌が減ったら少し経ってから別位置に再配置
        if (S.traps.length < 2) {
            S.poisonRespawnTimer -= dt;
            if (S.poisonRespawnTimer <= 0) {
                spawnTitlePoisonBait();
                S.poisonRespawnTimer = 2.8 + Math.random() * 2.0;
            }
        }

        // ゴキブリは最大4匹まで繰り返しランダム出現
        S.spawnTimer -= dt;
        if (S.spawnTimer <= 0) {
            S.spawnTimer = 0.65 + Math.random() * 1.05;
            if (S.enemies.length < 4) spawnTitleRoach();
        }

        // ランダムに「スプレー追い払い」または「冷却凍結」を発動
        S.actionTimer -= dt;
        if (S.actionTimer <= 0) {
            S.actionTimer = 1.5 + Math.random() * 1.9;
            const cands = S.enemies.filter(e => e.hp > 0 && !e.capturedBy);
            if (cands.length > 0) {
                const tgt = cands[Math.floor(Math.random() * cands.length)];
                const px = tgt.x;
                const py = tgt.y;
                const sprayAng = Math.atan2(py - TH / 2, px - TW / 2);
                const ox = px - Math.cos(sprayAng) * 28;
                const oy = py - Math.sin(sprayAng) * 28;
                const isFreeze = Math.random() < 0.46;

                S.sprayPuffs.push({ x: ox, y: oy, ang: sprayAng, kind: isFreeze ? 'freeze' : 'spray', life: 0.56, maxLife: 0.56 });

                if (isFreeze) {
                    spawnTitleParticles(px, py, 'rgba(140,235,255,0.92)', 12, 85, 6);
                    addTitlePopup(px, py - 16, '❄️ カチコチ!', '#70a1ff', 12);
                    S.enemies.forEach(en => {
                        if (en.hp > 0 && !en.capturedBy && Math.hypot(en.x - px, en.y - py) <= 78 + en.radius) {
                            en.freezeTimer = 2.4 + Math.random() * 1.2;
                            en.fleeTimer = 0;
                        }
                    });
                } else {
                    spawnTitleParticles(px, py, 'rgba(255,248,225,0.88)', 11, 90, 6.5);
                    addTitlePopup(px, py - 16, '💨 シュッ!', '#ffeaa7', 12);
                    S.enemies.forEach(en => {
                        if (en.hp > 0 && !en.capturedBy && Math.hypot(en.x - px, en.y - py) <= 78 + en.radius) {
                            en.orbitDir *= -1;
                            en.fleeTimer = 0.95 + Math.random() * 0.7;
                            en.freezeTimer = 0;
                            en.hp -= 10 + Math.floor(Math.random() * 14);
                            en.hitFlash = 0.14;
                            if (en.hp <= 0) {
                                spawnTitleParticles(en.x, en.y, en.color1, 9, 85, 4);
                            }
                        }
                    });
                }
            }
        }

        // ハツカネズミ＆ドブネズミの周回（やられずに楽しく走り回る）
        const updateTitleMouse = (m, moveSpeed, legMult) => {
            m.turnTimer -= dt;
            if (m.turnTimer <= 0) {
                m.turnTimer = 4.5 + Math.random() * 5.0;
                if (Math.random() < 0.45) m.orbitDir *= -1;
            }
            m.orbitAng += m.orbitDir * m.orbitSpeed * dt;
            const dst = titleOrbitPos(m.orbitAng, m.orbitInset);
            const dx = dst.x - m.x;
            const dy = dst.y - m.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1) {
                m.angle = Math.atan2(dy, dx);
                const step = Math.min(dist, moveSpeed * dt);
                m.x += (dx / dist) * step;
                m.y += (dy / dist) * step;
            }
            m.legPhase += dt * legMult;
        };
        S.smallMice.forEach(m => updateTitleMouse(m, 145, 36));
        S.bigMice.forEach(m => updateTitleMouse(m, 112, 42));

        // アシダカグモ2匹の周回＆捕食AI
        for (const sp of S.spiders) {
            if (sp.digestTimer > 0) {
                sp.digestTimer -= dt;
                continue;
            }
            if (sp.capturedEnemyId !== null) {
                const target = S.enemies.find(en => en.id === sp.capturedEnemyId);
                if (!target || target.hp <= 0) {
                    sp.capturedEnemyId = null;
                    sp.digestTimer = 1.8;
                    continue;
                }
                target.x = sp.x + Math.cos(sp.angle) * 18;
                target.y = sp.y + Math.sin(sp.angle) * 18;
                target.legPhase += dt * 45;
                sp.captureTimer -= dt;
                if (sp.captureTimer <= 0) {
                    spawnTitleParticles(target.x, target.y, target.color1, 9, 85, 4);
                    target.hp = 0;
                    sp.capturedEnemyId = null;
                    sp.digestTimer = 1.8 + Math.random() * 0.8;
                    addTitlePopup(sp.x, sp.y - 16, 'モグモグ…', '#ffe066', 11);
                }
                continue;
            }

            let target = null;
            let bestD = 148;
            for (const e of S.enemies) {
                if (e.hp <= 0 || e.capturedBy !== null) continue;
                const d = Math.hypot(e.x - sp.x, e.y - sp.y);
                if (d < bestD) { bestD = d; target = e; }
            }

            if (target) {
                const dx = target.x - sp.x;
                const dy = target.y - sp.y;
                const dist = Math.hypot(dx, dy);
                sp.angle = Math.atan2(dy, dx);
                if (dist > 18) {
                    sp.x += (dx / dist) * 112 * dt;
                    sp.y += (dy / dist) * 112 * dt;
                    sp.legPhase += dt * 30;
                } else {
                    target.capturedBy = sp.id;
                    target.freezeTimer = 0;
                    sp.capturedEnemyId = target.id;
                    sp.captureTimer = Math.min(1.1, target.captureTime);
                    addTitlePopup(sp.x, sp.y - 16, '捕獲!', '#dfe6e9', 12);
                }
            } else {
                sp.orbitAng += sp.orbitDir * sp.orbitSpeed * dt;
                const dst = titleOrbitPos(sp.orbitAng, sp.orbitInset);
                const dx = dst.x - sp.x;
                const dy = dst.y - sp.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 1.5) {
                    sp.angle = Math.atan2(dy, dx);
                    const step = Math.min(dist, 82 * dt);
                    sp.x += (dx / dist) * step;
                    sp.y += (dy / dist) * step;
                    sp.legPhase += dt * 22;
                }
            }
        }

        // ゴキブリの周回・凍結・毒餌食べ・逃走更新
        for (let i = S.enemies.length - 1; i >= 0; i--) {
            const e = S.enemies[i];
            if (e.hp <= 0) { S.enemies.splice(i, 1); continue; }
            if (e.hitFlash > 0) e.hitFlash -= dt;

            if (e.poisoned) {
                e.poisonTick += dt;
                if (e.poisonTick >= 0.5) {
                    e.poisonTick = 0;
                    spawnTitleParticles(e.x, e.y - 3, '#d980fa', 2, 22, 2.8);
                    e.hp -= 7;
                    if (e.hp <= 0) {
                        spawnTitleParticles(e.x, e.y, '#be2edd', 9, 80, 4);
                        S.enemies.splice(i, 1);
                        continue;
                    }
                }
            }

            if (e.capturedBy !== null) continue;
            if (e.freezeTimer > 0) { e.freezeTimer -= dt; continue; }
            if (e.eatTimer > 0) { e.eatTimer -= dt; continue; }

            // 毒餌に近づいたらモグモグ食べて毒状態に
            for (let tIdx = S.traps.length - 1; tIdx >= 0; tIdx--) {
                const tr = S.traps[tIdx];
                if (tr.type === 'poison' && !e.poisoned && Math.hypot(e.x - tr.x, e.y - tr.y) < tr.radius) {
                    e.eatTimer = 0.55;
                    e.poisoned = true;
                    e.poisonTick = 0;
                    e.speed = e.baseSpeed * 0.55;
                    tr.count++;
                    spawnTitleParticles(tr.x, tr.y, '#d980fa', 6, 45, 3);
                    addTitlePopup(e.x, e.y - 16, '☠️ 毒状態!', '#d980fa', 12);
                    if (tr.count >= tr.max) {
                        S.traps.splice(tIdx, 1);
                        S.poisonRespawnTimer = 2.6 + Math.random() * 1.8;
                    }
                    break;
                }
            }
            if (e.eatTimer > 0) continue;

            const speedMult = (e.fleeTimer > 0 ? 1.75 : 1.0) * (e.poisoned ? 0.58 : 1.0);
            if (e.fleeTimer > 0) e.fleeTimer -= dt;

            // タイトル表示の周りをぐるぐる移動
            e.orbitAng += e.orbitDir * e.orbitSpeed * speedMult * dt;
            const wobble = Math.sin(e.orbitAng * 3 + e.id) * 8;
            const dst = titleOrbitPos(e.orbitAng, e.orbitInset + wobble);
            const dx = dst.x - e.x;
            const dy = dst.y - e.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1) {
                e.angle = Math.atan2(dy, dx);
                const move = Math.min(dist, e.speed * 1.35 * speedMult * dt);
                e.x += (dx / dist) * move;
                e.y += (dy / dist) * move;
            }
            e.legPhase += dt * (e.speed * 0.55 * speedMult);
        }
    }

    function enterTitle() {
        const fromTitleSub = (mode === 'DEX' || mode === 'RANKING');
        mode = 'TITLE';
        attractTimer = 0;
        if (!fromTitleSub || titleStage.spiders.length === 0) {
            setupTitleScene();
        }
        hideAllOverlays();
        titleScreen.classList.remove('hidden');
        if (!(Sound.bgmPlaying && Sound.bgmMode === 'title')) {
            Sound.startTitleBgm();
        }
    }

    function enterDex(returnTo = 'TITLE') {
        dexReturnTo = returnTo;
        mode = 'DEX';
        attractTimer = 0;
        renderDex(currentDexTab, currentDexRarity);
        hideAllOverlays();
        dexScreen.classList.remove('hidden');
    }

    function enterDemo() {
        Sound.stopBgm();
        mode = 'DEMO';
        attractTimer = 0;
        resetEntities();
        hideAllOverlays();
        demoBanner.classList.remove('hidden');
        spiders.push({
            id: nextId++, x: W * 0.5, y: H * 0.48, homeX: W * 0.5, homeY: H * 0.48,
            hp: 100, maxHp: 100, angle: 0, legPhase: 0, patrolAngle: 0,
            capturedEnemyId: null, captureTimer: 0, digestTimer: 0, refugeTimer: 0, hitFlash: 0
        });
        for (let i = 0; i < 4; i++) spawnEnemy('normal');
        spawnEnemy('banana');
    }

    function enterRanking(returnTo = 'TITLE') {
        if (returnTo !== 'TITLE') {
            Sound.stopBgm();
        } else if (!(Sound.bgmPlaying && Sound.bgmMode === 'title')) {
            Sound.startTitleBgm();
        }
        rankReturnTo = returnTo;
        mode = 'RANKING';
        attractTimer = 0;
        renderRanking();
        hideAllOverlays();
        rankingScreen.classList.remove('hidden');
    }

    // ==========================================
    // HUD・ツールバー更新
    // ==========================================
    function updateHUD() {
        hudWave.textContent = wave;
        hudScore.textContent = score;
        hudGold.textContent = `¥${gold}`;
        hudSpider.textContent = `${spiders.length}/${MAX_SPIDERS}`;

        const hpPct = Math.max(0, (CAKE.hp / CAKE.maxHp) * 100);
        hpBarFill.style.width = `${hpPct}%`;
        hpText.textContent = `${Math.ceil(CAKE.hp)}/${CAKE.maxHp}`;

        btnSpray.classList.toggle('disabled', gold < COSTS.spray);
        btnFreeze.classList.toggle('disabled', gold < COSTS.freeze);
        const stickyCount = traps.filter(t => t.type === 'sticky').length;
        const stickyMaxed = stickyCount >= MAX_STICKIES;
        btnSticky.classList.toggle('disabled', stickyMaxed || gold < COSTS.sticky);
        if (stickyMaxed) {
            costSticky.textContent = `上限 ${MAX_STICKIES}/${MAX_STICKIES}`;
            costSticky.classList.add('maxed');
        } else {
            costSticky.textContent = `¥${COSTS.sticky} ${stickyCount}/${MAX_STICKIES}`;
            costSticky.classList.remove('maxed');
        }

        const poisonCount = traps.filter(t => t.type === 'poison').length;
        const poisonMaxed = poisonCount >= MAX_POISONS;
        btnPoison.classList.toggle('disabled', poisonMaxed || gold < COSTS.poison);
        if (poisonMaxed) {
            costPoison.textContent = `上限 ${MAX_POISONS}/${MAX_POISONS}`;
            costPoison.classList.add('maxed');
        } else {
            costPoison.textContent = `¥${COSTS.poison} ${poisonCount}/${MAX_POISONS}`;
            costPoison.classList.remove('maxed');
        }

        btnMousetrap.classList.toggle('disabled', gold < COSTS.mousetrap);

        const mtCount = traps.filter(t => t.type === 'mousetrap').length;
        costMousetrap.textContent = `¥${COSTS.mousetrap} ${mtCount}/${MAX_MOUSETRAPS}`;

        const bombReady = (bombLeft > 0 && gold >= COSTS.bomb);
        btnBomb.classList.toggle('disabled', !bombReady);
        if (bombLeft <= 0) {
            costBomb.textContent = '済(次W)';
            costBomb.classList.add('maxed');
        } else {
            costBomb.textContent = `¥${COSTS.bomb} 残${bombLeft}`;
            costBomb.classList.remove('maxed');
        }

        const spiderMaxed = spiders.length >= MAX_SPIDERS;
        btnSpider.classList.toggle('disabled', spiderMaxed || gold < COSTS.spider);
        if (spiderMaxed) {
            costSpider.textContent = `上限 ${MAX_SPIDERS}/${MAX_SPIDERS}`;
            costSpider.classList.add('maxed');
        } else {
            costSpider.textContent = `¥${COSTS.spider} ${spiders.length}/${MAX_SPIDERS}`;
            costSpider.classList.remove('maxed');
        }
    }

    function selectTool(tool) {
        if (tool === 'bomb') {
            if (mode === 'PLAYING') triggerBomb();
            return;
        }
        if (['sticky', 'poison', 'spider', 'mousetrap'].includes(tool) && selectedTool === tool) {
            selectedTool = 'newspaper';
        } else {
            selectedTool = tool;
        }
        toolBtns.forEach(b => b.classList.toggle('active', b.dataset.tool === selectedTool));
    }

    toolBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            Sound.init();
            selectTool(btn.dataset.tool);
        });
    });

    function leaveSplash(muted) {
        if (mode !== 'SPLASH') return;
        Sound.init();
        Sound.setMuted(muted);
        muteBtn.textContent = Sound.muted ? '🔇' : '🔊';
        enterTitle();
    }

    splashSoundOnBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        leaveSplash(false);
    });
    splashSoundOffBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        leaveSplash(true);
    });
    splashScreen.addEventListener('click', () => leaveSplash(false));
    startBtn.addEventListener('click', () => { Sound.init(); startGame(); });
    rankStartBtn.addEventListener('click', () => { Sound.init(); startGame(); });
    retryBtn.addEventListener('click', () => { Sound.init(); startGame(); });
    openRankBtn.addEventListener('click', () => { Sound.init(); enterRanking('TITLE'); });
    openDexBtn.addEventListener('click', () => { Sound.init(); enterDex('TITLE'); });
    if (goDexBtn) {
        goDexBtn.addEventListener('click', () => { Sound.init(); enterDex('GAMEOVER'); });
    }
    dexBackBtn.addEventListener('click', () => {
        Sound.init();
        if (dexReturnTo === 'GAMEOVER') {
            mode = 'GAMEOVER';
            hideAllOverlays();
            gameoverScreen.classList.remove('hidden');
        } else {
            enterTitle();
        }
    });
    dexTabs.forEach(tb => {
        tb.addEventListener('click', () => {
            Sound.init();
            renderDex(tb.dataset.tab, currentDexRarity);
        });
    });
    dexChips.forEach(ch => {
        ch.addEventListener('click', () => {
            Sound.init();
            renderDex('roach', ch.dataset.rarity);
        });
    });
    if (dexDevUnlockBtn) {
        dexDevUnlockBtn.addEventListener('click', () => {
            if (!IS_DEV) return;
            unlockAllDexDev();
            renderDex(currentDexTab, currentDexRarity);
        });
    }
    if (dexDevResetBtn) {
        dexDevResetBtn.addEventListener('click', () => {
            if (!IS_DEV) return;
            resetDexDev();
            renderDex(currentDexTab, currentDexRarity);
        });
    }
    goRankBtn.addEventListener('click', () => { Sound.init(); enterRanking('GAMEOVER'); });
    rankBackBtn.addEventListener('click', () => {
        Sound.init();
        if (rankReturnTo === 'GAMEOVER') {
            mode = 'GAMEOVER';
            hideAllOverlays();
            gameoverScreen.classList.remove('hidden');
        } else {
            enterTitle();
        }
    });

    pauseBtn.addEventListener('click', () => {
        if (mode === 'PLAYING') {
            mode = 'PAUSED';
            Sound.setBgmPaused(true);
            pauseScreen.classList.remove('hidden');
        } else if (mode === 'PAUSED') {
            mode = 'PLAYING';
            Sound.setBgmPaused(false);
            pauseScreen.classList.add('hidden');
        }
    });
    resumeBtn.addEventListener('click', () => {
        mode = 'PLAYING';
        Sound.setBgmPaused(false);
        pauseScreen.classList.add('hidden');
    });
    quitBtn.addEventListener('click', () => enterTitle());

    muteBtn.addEventListener('click', () => {
        Sound.init();
        Sound.setMuted(!Sound.muted);
        muteBtn.textContent = Sound.muted ? '🔇' : '🔊';
    });

    saveNameBtn.addEventListener('click', () => {
        Sound.init();
        const name = playerNameInput.value.trim() || 'プレイヤー';
        addRankEntry(name, score, wave);
        showGameOverCard();
        enterRanking('GAMEOVER');
    });

    // ==========================================
    // エフェクト補助
    // ==========================================
    function addPopup(x, y, text, color = '#fff', size = 15) {
        popups.push({ x, y, text, color, size, life: 1.0, vy: -38 });
    }
    function showBanner(text, color = '#ffe066', dur = 1.6) {
        bannerText = text; bannerColor = color; bannerTimer = dur;
    }
    function pushTelop(rarity, name) {
        if (!name) return;
        telops.push({ rarity, name, life: 2.7, maxLife: 2.7 });
        if (telops.length > 2) telops.shift();
    }
    function triggerShake(dur, mag) {
        shakeTime = Math.max(shakeTime, dur);
        shakeMag = Math.max(shakeMag, mag);
    }
    function triggerFlash(color, alpha) {
        flashColor = color; flashAlpha = Math.max(flashAlpha, alpha);
    }
    function spawnParticles(x, y, color, count, speed = 80, size = 4) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = speed * (0.4 + Math.random() * 0.8);
            particles.push({
                x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
                r: size * (0.6 + Math.random() * 0.8),
                color, life: 0.4 + Math.random() * 0.35, maxLife: 0.75
            });
        }
    }
    function spawnSparks(x, y) {
        for (let i = 0; i < 8; i++) {
            const a = Math.random() * Math.PI * 2;
            sparks.push({ x, y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, life: 0.25 });
        }
    }

    // ==========================================
    // リセット・ゲーム開始
    // ==========================================
    function resetEntities() {
        enemies = [];
        airDrops = [];
        eggs = [];
        poops = [];
        smallMice = [];
        bigMice = [];
        traps = [];
        spiders = [];
        particles = [];
        popups = [];
        slaps = [];
        sparks = [];
        sprayPuffs = [];
        telops = [];
        bombSmokeAlpha = 0;
        flashAlpha = 0;
        shakeTime = 0;
        hitstopTimer = 0;
        CAKE.hp = CAKE.maxHp;
        CAKE.hitFlash = 0;
    }

    function startGame() {
        mode = 'PLAYING';
        wave = 1;
        score = 0;
        gold = 120;
        kills = 0;
        stats = { R: 0, SR: 0, SSR: 0, newDex: 0, banana: 0, yoroi: 0, domino: 0, mouseSmall: 0, mouseBig: 0, eggDestroyed: 0 };
        speciesRunCounts = {};
        speciesLastWave = {};
        bombLeft = 1;
        sprayTickCd = 0;
        freezeTickCd = 0;
        resetEntities();

        waveQueue = buildWaveQueue(wave);
        spawnTimer = 0.7;
        waveClearTimer = 0;
        mouseSmallTimer = 14.0;
        mouseBigTimer = 12.0;
        airDropTimer = AIR_DROP.firstDelay;

        selectTool('newspaper');
        hideAllOverlays();
        Sound.startBgm();
        showBanner('WAVE 1 START!', '#ffe066', 1.6);
        updateHUD();
    }

    function buildWaveQueue(w) {
        const q = [];
        const total = 6 + w * 3;
        const waveRarityCounts = { N: 0, R: 0, SR: 0, SSR: 0 };
        const waveSpeciesCounts = {};
        for (let i = 0; i < total; i++) {
            const picked = rollRoachSpecies(w, waveRarityCounts, waveSpeciesCounts);
            q.push(picked);
            waveRarityCounts[picked.rarity] = (waveRarityCounts[picked.rarity] || 0) + 1;
            waveSpeciesCounts[picked.id] = (waveSpeciesCounts[picked.id] || 0) + 1;
            speciesRunCounts[picked.id] = (speciesRunCounts[picked.id] || 0) + 1;
            speciesLastWave[picked.id] = w;
        }
        return q;
    }

    // ==========================================
    // エンティティ生成（既存タイプ＆新30種マスタ両対応）
    // ==========================================
    function spawnEnemy(typeOrSpecies, cx = null, cy = null, silentSpawn = false) {
        let species = null;
        if (typeOrSpecies && typeof typeOrSpecies === 'object' && typeOrSpecies.id) {
            species = typeOrSpecies;
        } else if (typeof typeOrSpecies === 'string' && ROACH_SPECIES_MAP[typeOrSpecies]) {
            species = ROACH_SPECIES_MAP[typeOrSpecies];
        }

        // 30種マスタ経由の生成
        if (species) {
            // airdrop種は通常湧き（座標未指定）なら既存の天井飛来演出を経由して着地させる
            if (species.ai === 'airdrop' && (cx === null || cy === null)) {
                spawnAirDrop(species);
                return null;
            }

            const base = ENEMY_TYPES.normal;
            const traits = species.traits || [];
            const isFlee = species.ai === 'flee';
            const waveHpMult = 1 + (wave - 1) * 0.1;

            let x = cx, y = cy;
            let fleeFromLeft = false;
            let fleeGoalX = 0, fleeGoalY = 0;
            let fleePauses = null;

            if (isFlee && (x === null || y === null)) {
                fleeFromLeft = Math.random() < 0.5;
                const minY = Math.max(CAKE.y + 68, H * 0.26);
                const spanY = Math.max(80, H * 0.5);
                x = fleeFromLeft ? -12 : W + 12;
                y = minY + Math.random() * spanY;
                fleeGoalX = fleeFromLeft ? W + 24 : -24;
                fleeGoalY = minY + Math.random() * spanY;
                // 画面内を横切る途中で2回、約0.5秒ずつ立ち止まってスマホでも反応しやすくする
                fleePauses = [
                    { pct: 0.3 + Math.random() * 0.1, done: false },
                    { pct: 0.65 + Math.random() * 0.1, done: false }
                ];
            } else if (x === null || y === null) {
                const edge = Math.random();
                if (edge < 0.62) { x = 28 + Math.random() * (W - 56); y = H + 18; }
                else if (edge < 0.81) { x = -18; y = H * 0.36 + Math.random() * (H * 0.56); }
                else { x = W + 18; y = H * 0.36 + Math.random() * (H * 0.56); }
            }

            const avgScale = (species.scaleX + species.scaleY) * 0.5;
            // No.18 ホラアナゴキブリ等の極小種も当たり判定(radius)は通常下限16を維持
            const hitRadius = Math.max(16, Math.round(16 * Math.max(species.scaleX, species.scaleY)));
            const isTank = species.ai === 'tank';
            const isDetour = species.ai === 'detour';
            const isFast = species.ai === 'fast';
            const hasArmor = traits.includes('armor');
            const isHuge = traits.includes('huge');
            const isHeavy = traits.includes('heavy') || hasArmor;
            const isHardShell = traits.includes('hard_shell');
            const ignoreCake = traits.includes('ignore_cake') || isFlee;

            const kbResist = isHeavy ? 0.85 : (isHardShell ? 0.65 : (isTank ? 0.45 : 0.1));
            const captureTime = (isHuge || isHeavy) ? 2.2 : (isTank ? 1.45 : 0.9);
            const cakeDmg = ignoreCake ? 0 : (hasArmor ? 22 : (isHuge ? 18 : (isTank ? 14 : (traits.includes('small') || traits.includes('tiny') ? 6 : 10))));
            const isWary = isDetour ? true : (species.ai === 'standard' && Math.random() < WARY.chance);
            const canLayEgg = (species.ai === 'standard' || (isFast && species.rarity === 'N')) && !ignoreCake;
            const approachOffset = isDetour ? ((Math.random() < 0.5 ? 1 : -1) * (0.42 + Math.random() * 0.25)) : 0;

            const hpVal = Math.max(12, Math.round(base.hp * species.hpMult * waveHpMult));
            const spdVal = base.speed * species.speedMult;

            const e = {
                id: nextId++,
                type: species.rarity === 'N' ? 'normal' : species.id,
                speciesId: species.id,
                speciesNo: species.no,
                rarity: species.rarity,
                ai: species.ai,
                pattern: species.pattern,
                traits,
                name: species.name,
                hp: hpVal,
                maxHp: hpVal,
                speed: spdVal,
                baseSpeed: spdVal,
                reward: species.reward,
                score: Math.round(base.score * species.scoreMult),
                cakeDmg,
                baseCakeDmg: cakeDmg,
                radius: hitRadius,
                color1: species.tintCss,
                color2: species.tintDarkCss,
                accentCss: species.accentCss,
                scale: avgScale,
                baseScale: avgScale,
                scaleX: species.scaleX,
                scaleY: species.scaleY,
                baseScaleX: species.scaleX,
                baseScaleY: species.scaleY,
                kbResist,
                armor: hasArmor,
                iceResist: traits.includes('ice_resist'),
                ignoreCake,
                rare: species.rarity !== 'N',
                domino: species.id === 'domino',
                zigzag: isFast || isFlee,
                zigAmp: isFlee ? 0.72 : (isFast ? 0.42 : 0.65),
                canLayEgg,
                captureTime,
                x, y,
                angle: isFlee ? Math.atan2(fleeGoalY - y, fleeGoalX - x) : Math.atan2(CAKE.y - y, CAKE.x - x),
                legPhase: Math.random() * 10,
                buffed: false,
                poisoned: false,
                poisonTick: 0,
                freezeTimer: 0,
                fleeTimer: 0,
                // 白G(No.30)の専用逃走ステート
                fleeFromLeft,
                fleeGoalX,
                fleeGoalY,
                fleePauses,
                fleePauseTimer: 0,
                capturedBy: null,
                stuckTrap: null,
                eatTimer: 0,
                poopTimer: 2.6 + Math.random() * 2.4,
                eggTimer: 3.5 + Math.random() * 3.5,
                wary: isWary,
                detourState: 'none',
                detourTimer: 0,
                jumpStartX: 0,
                jumpStartY: 0,
                jumpEndX: 0,
                jumpEndY: 0,
                jumpZ: 0,
                scatterTimer: 0,
                scatterAng: 0,
                approachOffset,
                zigPhase: Math.random() * Math.PI * 2,
                hitFlash: 0
            };
            enemies.push(e);
            if (mode === 'PLAYING' && !silentSpawn) {
                const rc = RARITY_CONFIG[e.rarity];
                if (rc && rc.se) Sound.playSeKey(rc.se);
                if (traits.includes('hiss_se')) Sound.playHiss();
                if (rc && rc.showTelop) {
                    pushTelop(e.rarity, e.name);
                } else if (e.rare) {
                    addPopup(e.x, Math.max(CAKE.y + 34, Math.min(H - 34, e.y - 22)), `✨ [R] ${e.name}`, '#c0d6e4', 13);
                }
            }
            return e;
        }

        // 従来タイプ（baby / demo / フォールバック）
        const typeKey = typeOrSpecies || 'normal';
        const t = ENEMY_TYPES[typeKey] || ENEMY_TYPES.normal;
        let x = cx, y = cy;
        if (x === null || y === null) {
            const edge = Math.random();
            if (edge < 0.62) { x = 28 + Math.random() * (W - 56); y = H + 18; }
            else if (edge < 0.81) { x = -18; y = H * 0.36 + Math.random() * (H * 0.56); }
            else { x = W + 18; y = H * 0.36 + Math.random() * (H * 0.56); }
        }
        const hpMult = (typeKey === 'baby') ? 1 : (1 + (wave - 1) * 0.1);
        const isWary = (typeKey === 'normal') && (Math.random() < WARY.chance);
        const e = {
            id: nextId++,
            type: typeKey,
            ...t,
            baseSpeed: t.speed,
            baseScale: t.scale,
            scaleX: t.scale,
            scaleY: t.scale,
            baseScaleX: t.scale,
            baseScaleY: t.scale,
            baseCakeDmg: t.cakeDmg,
            hp: Math.round(t.hp * hpMult),
            maxHp: Math.round(t.hp * hpMult),
            x, y,
            angle: Math.atan2(CAKE.y - y, CAKE.x - x),
            legPhase: Math.random() * 10,
            buffed: false,
            poisoned: false,
            poisonTick: 0,
            freezeTimer: 0,
            fleeTimer: 0,
            capturedBy: null,
            stuckTrap: null,
            eatTimer: 0,
            poopTimer: 2.6 + Math.random() * 2.4,
            eggTimer: 3.5 + Math.random() * 3.5,
            wary: isWary,
            detourState: 'none',
            detourTimer: 0,
            jumpStartX: 0,
            jumpStartY: 0,
            jumpEndX: 0,
            jumpEndY: 0,
            jumpZ: 0,
            scatterTimer: 0,
            scatterAng: 0,
            approachOffset: 0,
            zigPhase: Math.random() * Math.PI * 2,
            hitFlash: 0
        };
        enemies.push(e);
        if (t.rare && mode === 'PLAYING') {
            Sound.playRare();
            addPopup(W / 2, H * 0.3, `✨ ${t.name} 出現!`, '#55efc4', 17);
        }
        return e;
    }

    // 天井からフィールドのどこかへ飛来するゴキブリを予約（species指定対応）
    function spawnAirDrop(species = null) {
        const minX = TRACK_MARGIN + 22;
        const maxX = W - TRACK_MARGIN - 22;
        const minY = CAKE.y + 10;
        const maxY = H - 56;

        let tx = W / 2;
        let ty = H * 0.5;
        for (let tries = 0; tries < 12; tries++) {
            const rx = minX + Math.random() * (maxX - minX);
            const ry = minY + Math.random() * (maxY - minY);
            if (Math.hypot(rx - CAKE.x, ry - CAKE.y) >= CAKE.radius + 28) {
                tx = rx;
                ty = ry;
                break;
            }
        }

        const dropSpecies = species || ROACH_SPECIES_MAP.morichabane || ROACH_SPECIES_MAP.kuro || null;
        airDrops.push({
            id: nextId++,
            x: tx,
            y: ty,
            timer: AIR_DROP.dropSec,
            duration: AIR_DROP.dropSec,
            angle: Math.atan2(CAKE.y - ty, CAKE.x - tx),
            species: dropSpecies
        });
        if (dropSpecies && mode === 'PLAYING') {
            const rc = RARITY_CONFIG[dropSpecies.rarity];
            if (rc && rc.se) Sound.playSeKey(rc.se);
            if (rc && rc.showTelop) pushTelop(dropSpecies.rarity, dropSpecies.name);
        }
        Sound.playAirDrop();
        const label = (dropSpecies && dropSpecies.rarity !== 'N')
            ? `⚠ [${dropSpecies.rarity}] ${dropSpecies.name} 飛来!!`
            : '⚠ 天井から飛来!!';
        addPopup(tx, ty - 28, label, '#ff6b6b', 15);
    }
    function spawnPoop(ownerId, x, y, isPoison) {
        poops.push({
            id: nextId++,
            ownerId,
            x, y,
            poison: isPoison,
            dryTimer: 1.2,
            consumed: false,
            life: 24.0
        });
    }

    function spawnEgg(x, y) {
        eggs.push({
            id: nextId++,
            x, y,
            hp: 20, maxHp: 20,
            timer: EGG_HATCH_TIME,
            lastSec: 4,
            hitFlash: 0
        });
        addPopup(x, y - 14, '🥚 産卵!', '#e67e22', 13);
    }

    function spawnSmallMouse() {
        const cw = Math.random() < 0.5;
        smallMice.push({
            x: cw ? TRACK_MARGIN : W - TRACK_MARGIN,
            y: H - TRACK_MARGIN,
            cw,
            edge: cw ? 3 : 1,
            speed: 142,
            angle: -Math.PI / 2,
            mode: 'PERIMETER',
            canBite: true,
            returnX: W / 2,
            returnY: TRACK_MARGIN,
            legPhase: 0
        });
        Sound.playSqueak();
        showBanner('🐭 ハツカネズミ出現!', '#ffeaa7', 1.6);
    }

    function spawnBigMouse() {
        if (spiders.length === 0) return;
        const targetSpider = spiders[Math.floor(Math.random() * spiders.length)];
        const side = Math.floor(Math.random() * 3);
        let sx = W / 2, sy = H - 8;
        if (side === 0) { sx = 8; sy = Math.max(120, targetSpider.y + (Math.random() - 0.5) * 90); }
        else if (side === 1) { sx = W - 8; sy = Math.max(120, targetSpider.y + (Math.random() - 0.5) * 90); }
        else { sx = Math.max(40, Math.min(W - 40, targetSpider.x + (Math.random() - 0.5) * 100)); sy = H - 8; }

        bigMice.push({
            x: sx, y: sy,
            startX: sx, startY: sy,
            targetSpiderId: targetSpider.id,
            targetX: targetSpider.x,
            targetY: targetSpider.y,
            phase: 'TELEGRAPH',
            telegraphTimer: 2.0,
            speed: 310,
            angle: Math.atan2(targetSpider.y - sy, targetSpider.x - sx),
            legPhase: 0
        });
        Sound.playSqueak();
        showBanner('⚠️ ドブネズミ接近! 軍曹を狙っている!', '#ff4757', 2.0);
    }

    // ==========================================
    // ダメージ・毒・強化・撃破
    // ==========================================
    function applyPoison(e, isChain = false) {
        if (e.poisoned) return;
        e.poisoned = true;
        e.poisonTick = 0;
        if (e.buffed) {
            e.buffed = false;
            e.scale = e.baseScale;
            if (e.baseScaleX) e.scaleX = e.baseScaleX;
            if (e.baseScaleY) e.scaleY = e.baseScaleY;
        }
        e.speed = e.baseSpeed * 0.52;
        e.cakeDmg = e.baseCakeDmg > 0 ? Math.max(2, Math.round(e.baseCakeDmg * 0.5)) : 0;
        addPopup(e.x, e.y - 16, isChain ? '毒連鎖! 弱体化' : '毒状態!', '#d980fa', 12);
    }

    function buffEnemy(e) {
        e.buffed = true;
        e.scale = e.baseScale * 1.45;
        if (e.baseScaleX) e.scaleX = e.baseScaleX * 1.45;
        if (e.baseScaleY) e.scaleY = e.baseScaleY * 1.45;
        e.maxHp = Math.round(e.maxHp * 2.8);
        e.hp = e.maxHp;
        e.speed = e.baseSpeed * 1.35;
        e.cakeDmg = e.baseCakeDmg * 2;
        e.kbResist = 0.85;
        e.captureTime = 2.2;
        e.reward = Math.round(e.reward * 2);
        e.score = Math.round(e.score * 2);
        Sound.playPowerUp();
        triggerFlash('#ff4757', 0.25);
        addPopup(e.x, e.y - 22, '強化!!', '#ff4757', 18);
        spawnParticles(e.x, e.y, '#ff4757', 12, 95, 5);
    }

    function damageEnemy(e, dmg, source = 'normal') {
        if (!e || e.hp <= 0) return;

        if (e.armor && source === 'newspaper' && e.freezeTimer <= 0) {
            Sound.playClang();
            spawnSparks(e.x, e.y);
            addPopup(e.x, e.y - 16, 'カキン! 無効', '#dfe6e9', 13);
            return;
        }

        if (source === 'newspaper' && e.freezeTimer > 0) {
            dmg = Math.round(dmg * 2.5);
            e.freezeTimer = 0;
            Sound.playShatter();
            spawnParticles(e.x, e.y, '#9beeff', 16, 140, 5);
            addPopup(e.x, e.y - 22, `粉砕! ${dmg}`, '#70a1ff', 18);
            triggerShake(0.14, 5);
        } else if (source !== 'dot') {
            addPopup(e.x, e.y - 14, `${Math.round(dmg)}`, '#fff', 13);
        }

        e.hp -= dmg;
        e.hitFlash = 0.12;
        if (e.hp > 0 && e.traits && e.traits.includes('hiss_se') && source !== 'dot') {
            Sound.playHiss();
        }
        if (e.hp <= 0) killEnemy(e);
    }

    function shatterFrozenBabies(ox, oy) {
        const targets = enemies.filter(en =>
            en.hp > 0 && en.type === 'baby' && en.freezeTimer > 0 &&
            Math.hypot(en.x - ox, en.y - oy) <= CONFIG.BABY_CHAIN_RADIUS
        );
        if (targets.length === 0) return;
        Sound.playShatter();
        triggerShake(0.14, 5);
        targets.forEach(en => {
            en.freezeTimer = 0;
            en.hp = 0;
            spawnParticles(en.x, en.y, '#9beeff', 8, 120, 4);
            killEnemy(en);
        });
        addPopup(ox, oy - 20, targets.length > 1 ? `${targets.length}連パリン!!` : 'パリン!', '#70a1ff', 17);
    }

    function killEnemy(e) {
        let isNewDex = false;
        if (mode === 'PLAYING') {
            kills++;
            gold += e.reward;
            score += e.score;
            if (e.speciesId) {
                isNewDex = recordSpeciesKill(e.speciesId);
                if (isNewDex) stats.newDex++;
            }
        }
        spawnParticles(e.x, e.y, e.color1, 9, 90, 4);

        if (e.rare && mode === 'PLAYING') {
            if (e.rarity && stats[e.rarity] !== undefined) stats[e.rarity]++;
            else if (stats[e.type] !== undefined) stats[e.type]++;
            Sound.playRare();
            triggerFlash(e.rarity === 'SSR' ? '#ffe066' : '#55efc4', 0.3);
            if (e.domino) {
                CAKE.hp = Math.min(CAKE.maxHp, CAKE.hp + 12);
                addPopup(e.x, e.y - 24, `HP+12! +¥${e.reward}`, '#55efc4', 16);
            } else {
                const tag = e.rarity ? `${e.rarity}撃破!` : 'RARE!';
                addPopup(e.x, e.y - 24, `${tag} +¥${e.reward}`, e.rarity === 'SSR' ? '#ffe066' : '#55efc4', 17);
            }
        } else if (mode === 'PLAYING' && e.reward >= 5) {
            addPopup(e.x, e.y - 14, `+¥${e.reward}`, '#ffe066', 12);
        }
        if (isNewDex && mode === 'PLAYING') {
            addPopup(e.x, e.y - 40, '✨ NEW! 図鑑登録', '#ffeaa7', 14);
        }
        if (mode === 'PLAYING') updateHUD();
    }

    // ==========================================
    // くん煙ボム（1WAVE 1回きり・卵とネズミは無効）
    // ==========================================
    function triggerBomb() {
        if (bombLeft <= 0) {
            addPopup(W / 2, H * 0.5, '今WAVEは使用済!', '#ff7675', 16);
            return;
        }
        if (gold < COSTS.bomb) {
            addPopup(W / 2, H * 0.5, `資金不足 (¥${COSTS.bomb})`, '#ff7675', 15);
            return;
        }
        gold -= COSTS.bomb;
        bombLeft--;
        Sound.playBomb();
        bombSmokeAlpha = 0.96;
        triggerShake(0.45, 11);
        showBanner('💣 くん煙ボム発動!!', '#fff', 1.6);

        CAKE.hp = Math.max(0, CAKE.hp - 8);
        CAKE.hitFlash = 0.3;
        addPopup(CAKE.x, CAKE.y + 12, '煙ダメージ -8', '#ff7675', 15);

        enemies.forEach(e => {
            if (e.hp > 0) { e.hp = 0; killEnemy(e); }
        });
        // 飛来中のGも煙で撃墜
        airDrops.forEach(d => spawnParticles(d.x, d.y, '#52301e', 8, 90, 4));
        airDrops = [];

        eggs.forEach(egg => addPopup(egg.x, egg.y - 14, '無効!', '#ff7675', 15));
        smallMice.forEach(m => addPopup(m.x, m.y - 14, '無効!', '#ff7675', 14));
        bigMice.forEach(m => addPopup(m.x, m.y - 14, '無効!', '#ff7675', 14));

        spiders.forEach(sp => {
            sp.capturedEnemyId = null;
            sp.refugeTimer = 3.0;
            addPopup(sp.x, sp.y - 16, '避難中!', '#ffeaa7', 14);
        });
        updateHUD();
    }

    // ==========================================
    // 入力・武器・設置
    // ==========================================
    function getPos(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function canPlaceAt(x, y, tool = selectedTool) {
        if (x < 16 || x > W - 16 || y < 16 || y > H - 16) return false;
        if ((tool === 'sticky' || tool === 'poison') && y < CAKE.y) return false;
        if (Math.hypot(x - CAKE.x, y - CAKE.y) < CAKE.radius + 20) return false;
        for (const t of traps) {
            if (Math.hypot(x - t.x, y - t.y) < 32) return false;
        }
        return true;
    }

    function fireSpray(px, py) {
        if (gold < COSTS.spray) return;
        gold -= COSTS.spray;
        Sound.playSpray();
        spawnParticles(px + (Math.random() - 0.5) * 18, py + (Math.random() - 0.5) * 18, 'rgba(255,245,220,0.72)', 6, 75, 8);

        enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - px, (e.y - (e.jumpZ || 0)) - py) <= 58 + e.radius) {
                damageEnemy(e, 14, 'spray');
                if (!e.capturedBy && !e.stuckTrap && e.detourState !== 'jump') {
                    e.fleeTimer = 0.75;
                    e.scatterTimer = 0;
                }
            }
        });
        eggs.forEach(egg => {
            if (Math.hypot(egg.x - px, egg.y - py) <= 54) addPopup(egg.x, egg.y - 12, '無効!', '#ff7675', 12);
        });
        smallMice.forEach(m => {
            if (Math.hypot(m.x - px, m.y - py) <= 54) addPopup(m.x, m.y - 12, '無効!', '#ff7675', 12);
        });
        bigMice.forEach(m => {
            if (Math.hypot(m.x - px, m.y - py) <= 56) addPopup(m.x, m.y - 12, 'ネズミ捕りだけ!', '#ff7675', 12);
        });
        if (Math.hypot(px - CAKE.x, py - CAKE.y) <= CAKE.dangerRadius + 14) {
            CAKE.hp = Math.max(0, CAKE.hp - 3);
            CAKE.hitFlash = 0.16;
            addPopup(CAKE.x, CAKE.y + 12, '汚染 -3', '#ffa502', 13);
        }
        spiders.forEach(sp => {
            if (Math.hypot(sp.x - px, sp.y - py) <= 56) {
                sp.hp -= 14; sp.hitFlash = 0.18;
                addPopup(sp.x, sp.y - 16, 'ゲホッ!', '#ff7675', 14);
            }
        });
        updateHUD();
    }

    function fireFreeze(px, py) {
        if (gold < COSTS.freeze) return;
        gold -= COSTS.freeze;
        Sound.playFreeze();
        spawnParticles(px + (Math.random() - 0.5) * 16, py + (Math.random() - 0.5) * 16, 'rgba(130,230,255,0.8)', 7, 80, 7);

        enemies.forEach(e => {
            if (e.hp > 0 && Math.hypot(e.x - px, (e.y - (e.jumpZ || 0)) - py) <= 60 + e.radius) {
                const dur = e.iceResist ? 1.6 : 3.2;
                if (e.freezeTimer <= 0) addPopup(e.x, e.y - 16, e.iceResist ? '氷耐性!' : '凍結!', '#70a1ff', 12);
                e.freezeTimer = Math.max(e.freezeTimer, dur);
                e.fleeTimer = 0;
                // 空中で凍ったらそのまま地面に落ちる
                if (e.detourState === 'jump') {
                    e.detourState = 'done';
                    e.jumpZ = 0;
                }
            }
        });
        smallMice.forEach(m => {
            if (Math.hypot(m.x - px, m.y - py) <= 56) addPopup(m.x, m.y - 12, '無効!', '#ff7675', 12);
        });
        bigMice.forEach(m => {
            if (Math.hypot(m.x - px, m.y - py) <= 56) addPopup(m.x, m.y - 12, '無効!', '#ff7675', 12);
        });
        updateHUD();
    }

    function handleSlap(px, py) {
        Sound.playSlap();
        slaps.push({ x: px, y: py, life: 0.24 });
        triggerShake(0.06, 2.5);

        if (Math.hypot(px - CAKE.x, py - CAKE.y) <= CAKE.dangerRadius) {
            CAKE.hp = Math.max(0, CAKE.hp - 2);
            CAKE.hitFlash = 0.22;
            triggerFlash('#ff4757', 0.24);
            addPopup(CAKE.x, CAKE.y + 12, 'おやつ -2', '#ff4757', 14);
            updateHUD();
        }

        for (const m of bigMice) {
            if (m.phase !== 'TELEGRAPH' && Math.hypot(m.x - px, m.y - py) <= 36) {
                Sound.playClang(); spawnSparks(m.x, m.y);
                addPopup(m.x, m.y - 16, 'カキン! ネズミ捕りだけ!', '#ffe066', 13);
                return;
            }
        }
        for (const m of smallMice) {
            if (Math.hypot(m.x - px, m.y - py) <= 30) {
                Sound.playClang(); spawnSparks(m.x, m.y);
                addPopup(m.x, m.y - 14, 'カキン! 無効', '#dfe6e9', 13);
                return;
            }
        }

        for (let i = eggs.length - 1; i >= 0; i--) {
            const egg = eggs[i];
            if (Math.hypot(egg.x - px, egg.y - py) <= 34) {
                egg.hp -= 22; egg.hitFlash = 0.14;
                if (egg.hp <= 0) {
                    Sound.playEggSquish();
                    stats.eggDestroyed++;
                    gold += 25; score += 200;
                    addPopup(egg.x, egg.y - 16, '卵撃破! +¥25', '#7bed9f', 15);
                    spawnParticles(egg.x, egg.y, '#e67e22', 10, 80, 4);
                    eggs.splice(i, 1);
                    updateHUD();
                }
                return;
            }
        }

        let target = null; let bestD = 38;
        for (const en of enemies) {
            if (en.hp <= 0) continue;
            const d = Math.hypot(en.x - px, (en.y - (en.jumpZ || 0)) - py);
            if (d < bestD + en.radius) { bestD = d; target = en; }
        }
        if (target) {
            if (target.type === 'baby' && target.freezeTimer > 0) {
                shatterFrozenBabies(target.x, target.y);
                return;
            }
            if (target.detourState === 'jump') {
                // ジャンプ中のGを空中で叩き落とす！
                target.detourState = 'done';
                target.jumpZ = 0;
                addPopup(target.x, target.y - 22, '撃ち落とし!', '#ffe066', 14);
            }
            if (!target.capturedBy && !target.stuckTrap && target.freezeTimer <= 0) {
                const awayAng = Math.atan2(target.y - CAKE.y, target.x - CAKE.x);
                const kb = 44 * (1 - target.kbResist);
                target.x = Math.max(16, Math.min(W - 16, target.x + Math.cos(awayAng) * kb));
                target.y = Math.max(16, Math.min(H - 16, target.y + Math.sin(awayAng) * kb));
            }
            damageEnemy(target, 16, 'newspaper');
        }
    }

    canvas.addEventListener('pointerdown', (e) => {
        Sound.init();
        if (mode === 'DEMO') { startGame(); return; }
        if (mode !== 'PLAYING') return;

        const p = getPos(e);
        pointer.x = p.x; pointer.y = p.y; pointer.down = true; pointer.inField = true;

        // 満杯の粘着ハウスは直接タップで片付け
        for (let i = traps.length - 1; i >= 0; i--) {
            const t = traps[i];
            if (t.type === 'sticky' && t.count >= t.max && Math.hypot(p.x - t.x, p.y - t.y) <= 28) {
                traps.splice(i, 1);
                Sound.playPlace();
                addPopup(t.x, t.y - 10, '満杯片付け!', '#ffeaa7', 13);
                updateHUD();
                return;
            }
        }

        if (selectedTool === 'newspaper') {
            handleSlap(p.x, p.y);
        } else if (selectedTool === 'spray') {
            fireSpray(p.x, p.y); sprayTickCd = 0.14;
        } else if (selectedTool === 'freeze') {
            fireFreeze(p.x, p.y); freezeTickCd = 0.16;
        } else if (['sticky', 'poison', 'spider', 'mousetrap'].includes(selectedTool)) {
            const cost = COSTS[selectedTool];
            if (selectedTool === 'sticky' && traps.filter(t => t.type === 'sticky').length >= MAX_STICKIES) {
                addPopup(p.x, p.y - 12, `上限(${MAX_STICKIES}個)!`, '#ff7675', 14); return;
            }
            if (selectedTool === 'poison' && traps.filter(t => t.type === 'poison').length >= MAX_POISONS) {
                addPopup(p.x, p.y - 12, `上限(${MAX_POISONS}個)!`, '#ff7675', 14); return;
            }
            if (selectedTool === 'spider' && spiders.length >= MAX_SPIDERS) {
                addPopup(p.x, p.y - 12, '上限(3体)!', '#ff7675', 14); return;
            }
            if (gold < cost) {
                addPopup(p.x, p.y - 12, `資金不足(¥${cost})`, '#ff7675', 14); return;
            }
            if (!canPlaceAt(p.x, p.y, selectedTool)) {
                const msg = ((selectedTool === 'sticky' || selectedTool === 'poison') && p.y < CAKE.y)
                    ? 'G不通過エリア!'
                    : '配置不可!';
                addPopup(p.x, p.y - 12, msg, '#ff7675', 13); return;
            }
            gold -= cost;
            Sound.playPlace();
            if (selectedTool === 'sticky') {
                traps.push({ type: 'sticky', x: p.x, y: p.y, count: 0, max: 3, radius: 32 });
            } else if (selectedTool === 'poison') {
                traps.push({ type: 'poison', x: p.x, y: p.y, count: 0, max: 5, radius: 28 });
            } else if (selectedTool === 'mousetrap') {
                const mTraps = traps.filter(t => t.type === 'mousetrap');
                if (mTraps.length >= MAX_MOUSETRAPS) {
                    const oldest = mTraps[0];
                    const idx = traps.indexOf(oldest);
                    if (idx >= 0) {
                        traps.splice(idx, 1);
                        spawnParticles(oldest.x, oldest.y, '#d4a373', 8, 65, 3);
                        addPopup(oldest.x, oldest.y - 12, '古い罠と入替', '#ffeaa7', 12);
                    }
                }
                traps.push({ type: 'mousetrap', x: p.x, y: p.y, radius: 28 });
            } else if (selectedTool === 'spider') {
                spiders.push({
                    id: nextId++, x: p.x, y: p.y, homeX: p.x, homeY: p.y,
                    hp: 100, maxHp: 100, angle: 0, legPhase: 0,
                    patrolAngle: Math.random() * Math.PI * 2,
                    capturedEnemyId: null, captureTimer: 0, digestTimer: 0, refugeTimer: 0, hitFlash: 0
                });
            }
            spawnParticles(p.x, p.y, '#ffe066', 8, 60, 3);
            updateHUD();
        }
    });

    window.addEventListener('pointermove', (e) => {
        const p = getPos(e);
        pointer.x = p.x; pointer.y = p.y;
        pointer.inField = (p.x >= 0 && p.x <= W && p.y >= 0 && p.y <= H);
    });
    window.addEventListener('pointerup', () => { pointer.down = false; });

    function showGameOverCard() {
        resWave.textContent = wave;
        resScore.textContent = score;
        resKills.textContent = kills;
        const lines = [];
        if (stats.SSR > 0) lines.push(`SSR ×${stats.SSR}`);
        if (stats.SR > 0) lines.push(`SR ×${stats.SR}`);
        if (stats.R > 0) lines.push(`R ×${stats.R}`);
        if (stats.newDex > 0) lines.push(`図鑑新規 ×${stats.newDex}`);
        if (stats.eggDestroyed > 0) lines.push(`卵撃破 ×${stats.eggDestroyed}`);
        if (stats.mouseSmall > 0) lines.push(`ハツカネズミ ×${stats.mouseSmall}`);
        if (stats.mouseBig > 0) lines.push(`ドブネズミ ×${stats.mouseBig}`);
        resRareDetail.textContent = lines.length ? lines.join(' ／ ') : '特殊撃破なし';
    }

    // ==========================================
    // メイン更新ループ
    // ==========================================
    function update(dt) {
        if (hitstopTimer > 0) {
            hitstopTimer -= dt;
            return;
        }

        if (mode === 'SPLASH') {
            return;
        }
        if (mode === 'TITLE') {
            updateTitleStage(dt);
            return;
        }
        if (mode === 'PAUSED' || mode === 'NAME_ENTRY' || mode === 'GAMEOVER' || mode === 'DEX' || mode === 'RANKING') return;

        if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.6);
        if (shakeTime > 0) shakeTime = Math.max(0, shakeTime - dt);
        if (bombSmokeAlpha > 0) bombSmokeAlpha = Math.max(0, bombSmokeAlpha - dt * 0.55);
        if (CAKE.hitFlash > 0) CAKE.hitFlash = Math.max(0, CAKE.hitFlash - dt);
        if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx * dt; p.y += p.vy * dt;
            p.vx *= Math.pow(0.15, dt); p.vy *= Math.pow(0.15, dt);
            p.life -= dt; if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i];
            s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
            if (s.life <= 0) sparks.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
            const pop = popups[i];
            pop.y += pop.vy * dt; pop.life -= dt * 1.15;
            if (pop.life <= 0) popups.splice(i, 1);
        }
        for (let i = slaps.length - 1; i >= 0; i--) {
            slaps[i].life -= dt; if (slaps[i].life <= 0) slaps.splice(i, 1);
        }
        for (let i = sprayPuffs.length - 1; i >= 0; i--) {
            sprayPuffs[i].life -= dt; if (sprayPuffs[i].life <= 0) sprayPuffs.splice(i, 1);
        }
        for (let i = telops.length - 1; i >= 0; i--) {
            telops[i].life -= dt; if (telops[i].life <= 0) telops.splice(i, 1);
        }

        if (mode === 'GO_DIVE') {
            goTimer += dt;
            if (goTimer >= 0.8) {
                mode = 'GO_DIZZY'; goTimer = 0;
                Sound.playDizzy(); triggerShake(0.6, 18); triggerFlash('#fff', 0.85);
            }
            return;
        }
        if (mode === 'GO_DIZZY') {
            goTimer += dt;
            if (goTimer >= 1.9) {
                if (isRankIn(score)) {
                    mode = 'NAME_ENTRY';
                    entryScoreEl.textContent = `${score} pts (WAVE ${wave})`;
                    playerNameInput.value = lastPlayerName || '';
                    hideAllOverlays();
                    nameEntryScreen.classList.remove('hidden');
                } else {
                    mode = 'GAMEOVER';
                    showGameOverCard();
                    hideAllOverlays();
                    gameoverScreen.classList.remove('hidden');
                }
            }
            return;
        }

        if (mode === 'DEMO') {
            if (enemies.length < 3) spawnEnemy('normal');
            if (Math.random() < 0.025 && enemies.length > 0) {
                const target = enemies[Math.floor(Math.random() * enemies.length)];
                slaps.push({ x: target.x, y: target.y, life: 0.22 });
                damageEnemy(target, 18, 'newspaper');
            }
        }

        if (mode === 'PLAYING') {
            const hpDanger = 1 - (CAKE.hp / CAKE.maxHp);
            const waveDanger = Math.min(1, (wave - 1) * 0.14);
            Sound.setBgmIntensity(Math.min(1, hpDanger * 0.65 + waveDanger * 0.45));

            if (sprayTickCd > 0) sprayTickCd -= dt;
            if (freezeTickCd > 0) freezeTickCd -= dt;
            if (pointer.down && pointer.inField) {
                if (selectedTool === 'spray' && sprayTickCd <= 0 && gold >= COSTS.spray) {
                    fireSpray(pointer.x, pointer.y); sprayTickCd = 0.14;
                } else if (selectedTool === 'freeze' && freezeTickCd <= 0 && gold >= COSTS.freeze) {
                    fireFreeze(pointer.x, pointer.y); freezeTickCd = 0.16;
                }
            }

            if (waveQueue.length > 0) {
                spawnTimer -= dt;
                if (spawnTimer <= 0) {
                    spawnEnemy(waveQueue.shift());
                    spawnTimer = Math.max(0.55, 1.65 - wave * 0.1) * (0.75 + Math.random() * 0.5);
                }
            } else if (enemies.length === 0 && eggs.length === 0 && airDrops.length === 0) {
                if (waveClearTimer <= 0) {
                    const bonus = 30 + wave * 12;
                    gold += bonus; score += 120 * wave;
                    showBanner(`WAVE ${wave} CLEAR! +¥${bonus}`, '#7bed9f', 2.0);
                    waveClearTimer = 2.1;
                    Sound.playRare();
                } else {
                    waveClearTimer -= dt;
                    if (waveClearTimer <= 0) {
                        wave++;
                        bombLeft = 1;
                        waveQueue = buildWaveQueue(wave);
                        spawnTimer = 0.8;
                        showBanner(`WAVE ${wave} START! 💣くん煙補充`, '#ffe066', 1.6);
                    }
                }
            }

            // 天井からの飛来G（敵が残っているウェーブ進行中のみ発生）
// 天井からの飛来G（忘れた頃に稀に1匹だけ発生）
            if (waveQueue.length > 0 || enemies.length > 0) {
                airDropTimer -= dt;
                if (airDropTimer <= 0 && airDrops.length < 1) {
                    if (Math.random() < AIR_DROP.chance) {
                        spawnAirDrop();
                        airDropTimer = Math.max(AIR_DROP.minInterval, AIR_DROP.baseInterval - wave * 1.2) * (0.85 + Math.random() * 0.4);
                    } else {
                        airDropTimer = 10.0 + Math.random() * 6.0;
                    }
                }
            }
            mouseSmallTimer -= dt;
            if (mouseSmallTimer <= 0 && smallMice.length < 2) {
                spawnSmallMouse();
                mouseSmallTimer = Math.max(16.0, 26.0 - wave * 1.4);
            }
            mouseBigTimer -= dt;
            if (mouseBigTimer <= 0 && bigMice.length < 1 && spiders.length > 0) {
                spawnBigMouse();
                mouseBigTimer = Math.max(13.0, 20.0 - wave * 1.0);
            }
        }

        // 天井飛来Gの降下・着地処理
        for (let i = airDrops.length - 1; i >= 0; i--) {
            const d = airDrops[i];
            d.timer -= dt;
            if (d.timer <= 0) {
                const landed = spawnEnemy(d.species || ROACH_SPECIES_MAP.kuro || 'normal', d.x, d.y, true);
                if (landed) landed.speed *= 1.1;
                spawnParticles(d.x, d.y, landed ? landed.color1 : '#52301e', 10, 80, 4);
                triggerShake(0.1, 4);
                addPopup(d.x, d.y - 16, 'ドサッ!', '#ff6b6b', 14);
                airDrops.splice(i, 1);
            }
        }

        // フン更新
        for (let i = poops.length - 1; i >= 0; i--) {
            const p = poops[i];
            if (p.consumed) { poops.splice(i, 1); continue; }
            if (p.dryTimer > 0) p.dryTimer = Math.max(0, p.dryTimer - dt);
            p.life -= dt;
            if (p.life <= 0) poops.splice(i, 1);
        }

        // 卵更新（孵化時に10匹が四方八方へワラワラ散開）
        for (let i = eggs.length - 1; i >= 0; i--) {
            const egg = eggs[i];
            if (egg.hitFlash > 0) egg.hitFlash -= dt;
            egg.timer -= dt;
            if (egg.timer <= 3.0 && egg.timer > 0) {
                const sec = Math.ceil(egg.timer);
                if (sec < egg.lastSec) {
                    egg.lastSec = sec;
                    Sound.playTick();
                }
            }
            if (egg.timer <= 0) {
                Sound.playHatch();
                addPopup(egg.x, egg.y - 16, '孵化! 10匹散開!', '#ff4757', 16);
                spawnParticles(egg.x, egg.y, '#e67e22', 14, 95, 4);
                for (let k = 0; k < 10; k++) {
                    const ang = (Math.PI * 2 * k) / 10 + (Math.random() - 0.5) * 0.42;
                    const dist = 6 + Math.random() * 10;
                    const baby = spawnEnemy(
                        'baby',
                        Math.max(16, Math.min(W - 16, egg.x + Math.cos(ang) * dist)),
                        Math.max(16, Math.min(H - 16, egg.y + Math.sin(ang) * dist))
                    );
                    baby.scatterAng = ang;
                    baby.scatterTimer = 0.65 + Math.random() * 0.45;
                    baby.approachOffset = (k % 2 === 0 ? 1 : -1) * (0.35 + Math.random() * 0.45);
                }
                eggs.splice(i, 1);
            }
        }

        // アシダカ軍曹AI
        for (let i = spiders.length - 1; i >= 0; i--) {
            const sp = spiders[i];
            if (sp.hp <= 0) {
                if (sp.capturedEnemyId) {
                    const ce = enemies.find(en => en.id === sp.capturedEnemyId);
                    if (ce) ce.capturedBy = null;
                }
                addPopup(sp.x, sp.y - 12, '軍曹がやられた!', '#ff4757', 15);
                spiders.splice(i, 1);
                updateHUD();
                continue;
            }
            if (sp.hitFlash > 0) sp.hitFlash -= dt;
            if (sp.refugeTimer > 0) { sp.refugeTimer -= dt; continue; }
            if (sp.digestTimer > 0) { sp.digestTimer -= dt; continue; }

            if (sp.capturedEnemyId !== null) {
                const target = enemies.find(en => en.id === sp.capturedEnemyId);
                if (!target || target.hp <= 0) {
                    sp.capturedEnemyId = null;
                    sp.digestTimer = 2.2;
                    continue;
                }
                target.x = sp.x + Math.cos(sp.angle) * 18;
                target.y = sp.y + Math.sin(sp.angle) * 18;
                target.legPhase += dt * 45;
                sp.captureTimer -= dt;
                if (sp.captureTimer <= 0) {
                    if (mode === 'PLAYING') Sound.playSpiderEat();
                    target.hp = 0;
                    killEnemy(target);
                    sp.capturedEnemyId = null;
                    sp.digestTimer = 2.2;
                    addPopup(sp.x, sp.y - 18, '消化中…', '#ffe066', 12);
                }
                continue;
            }

            let target = null; let bestD = (mode === 'TITLE') ? 155 : 125;
            for (const e of enemies) {
                // ジャンプ滞空中のGは狙わない
                if (e.hp <= 0 || e.capturedBy !== null || e.stuckTrap !== null || e.detourState === 'jump') continue;
                const d = Math.hypot(e.x - sp.homeX, e.y - sp.homeY);
                if (d < bestD) { bestD = d; target = e; }
            }
            if (target) {
                const dx = target.x - sp.x, dy = target.y - sp.y;
                const dist = Math.hypot(dx, dy);
                sp.angle = Math.atan2(dy, dx);
                if (dist > 18) {
                    sp.x += (dx / dist) * 108 * dt;
                    sp.y += (dy / dist) * 108 * dt;
                    sp.legPhase += dt * 28;
                } else {
                    target.capturedBy = sp.id;
                    sp.capturedEnemyId = target.id;
                    sp.captureTimer = target.captureTime;
                    if (mode === 'PLAYING') Sound.playSpiderEat();
                    addPopup(sp.x, sp.y - 18, '捕獲!', '#dfe6e9', 12);
                }
            } else {
                sp.patrolAngle += dt * 1.1;
                const tx = sp.homeX + Math.cos(sp.patrolAngle) * 20;
                const ty = sp.homeY + Math.sin(sp.patrolAngle) * 20;
                const dx = tx - sp.x, dy = ty - sp.y;
                const d = Math.hypot(dx, dy);
                if (d > 2) {
                    sp.angle = Math.atan2(dy, dx);
                    sp.x += (dx / d) * 48 * dt;
                    sp.y += (dy / d) * 48 * dt;
                    sp.legPhase += dt * 15;
                }
            }
        }

        // 敵（G）更新
        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            if (e.hp <= 0) { enemies.splice(i, 1); continue; }
            if (e.hitFlash > 0) e.hitFlash -= dt;

            if (e.poisoned) {
                e.poisonTick += dt;
                if (e.poisonTick >= 0.45) {
                    e.poisonTick = 0;
                    spawnParticles(e.x, e.y - 4, '#d980fa', 2, 22, 3);
                    damageEnemy(e, 7, 'dot');
                    if (e.hp <= 0) { enemies.splice(i, 1); continue; }
                }
            }

            if (e.capturedBy !== null) continue;
            if (e.freezeTimer > 0) { e.freezeTimer -= dt; continue; }
            if (e.stuckTrap) {
                if (!traps.includes(e.stuckTrap)) { e.stuckTrap = null; }
                else { e.legPhase += dt * 38; continue; }
            }
            if (e.eatTimer > 0) { e.eatTimer -= dt; continue; }

            // 警戒ジャンプ滞空中（粘着・毒餌・フンを完全に飛び越える）
            if (e.detourState === 'jump') {
                e.detourTimer += dt;
                const t = Math.min(1, e.detourTimer / WARY.jumpSec);
                e.x = e.jumpStartX + (e.jumpEndX - e.jumpStartX) * t;
                e.y = e.jumpStartY + (e.jumpEndY - e.jumpStartY) * t;
                e.jumpZ = Math.sin(t * Math.PI) * WARY.jumpHeight;
                e.legPhase += dt * 50;
                if (t >= 1) {
                    e.jumpZ = 0;
                    e.detourState = 'done';
                    spawnParticles(e.x, e.y, '#d4a373', 5, 45, 2.5);
                }
                continue;
            }

            if (e.type !== 'baby' && !e.ignoreCake && mode === 'PLAYING') {
                e.poopTimer -= dt;
                if (e.poopTimer <= 0) {
                    e.poopTimer = e.poisoned ? (2.2 + Math.random() * 1.4) : (3.6 + Math.random() * 2.5);
                    if (e.x > 22 && e.x < W - 22 && e.y > 40 && e.y < H - 22) {
                        spawnPoop(e.id, e.x, e.y, e.poisoned);
                    }
                }
            }

            if (e.canLayEgg && !e.poisoned && mode === 'PLAYING' && eggs.length < MAX_EGGS) {
                e.eggTimer -= dt;
                if (e.eggTimer <= 0) {
                    e.eggTimer = 6.5 + Math.random() * 3.5;
                    if (e.y > CAKE.y + 115 && e.y < H - 36 && Math.random() < CONFIG.EGG_LAY_CHANCE) {
                        spawnEgg(e.x, e.y);
                    }
                }
            }

            for (let pIdx = poops.length - 1; pIdx >= 0; pIdx--) {
                const p = poops[pIdx];
                if (p.consumed || p.dryTimer > 0 || p.ownerId === e.id) continue;
                if (Math.hypot(e.x - p.x, e.y - p.y) <= e.radius + 7) {
                    if (p.poison && !e.poisoned) {
                        p.consumed = true;
                        poops.splice(pIdx, 1);
                        applyPoison(e, true);
                        break;
                    } else if (!p.poison && e.type === 'normal' && !e.buffed && !e.poisoned) {
                        p.consumed = true;
                        poops.splice(pIdx, 1);
                        buffEnemy(e);
                        break;
                    }
                }
            }

            if (e.fleeTimer > 0) {
                e.fleeTimer -= dt;
                const awayAng = Math.atan2(e.y - CAKE.y, e.x - CAKE.x);
                e.angle = awayAng;
                e.x = Math.max(14, Math.min(W - 14, e.x + Math.cos(awayAng) * (e.speed * 1.4) * dt));
                e.y = Math.max(14, Math.min(H - 14, e.y + Math.sin(awayAng) * (e.speed * 1.4) * dt));
                e.legPhase += dt * 42;
                continue;
            }

            // 警戒G：粘着ハウスの手前で少し立ち止まり（?）→ 飛び越えジャンプ（1回限定）
            if (e.wary && e.detourState === 'none') {
                for (const t of traps) {
                    if (t.type === 'sticky' && t.count < t.max && Math.hypot(e.x - t.x, e.y - t.y) <= WARY.detectRadius) {
                        e.detourState = 'pause';
                        e.detourTimer = WARY.pauseSec;
                        const jumpAng = Math.atan2(t.y - e.y, t.x - e.x);
                        e.angle = jumpAng;
                        e.jumpStartX = e.x;
                        e.jumpStartY = e.y;
                        let ex = e.x + Math.cos(jumpAng) * WARY.jumpDist;
                        let ey = e.y + Math.sin(jumpAng) * WARY.jumpDist;
                        // 画面端やケーキ本体にめり込まないよう着地地点を調整
                        ex = Math.max(20, Math.min(W - 20, ex));
                        ey = Math.max(20, Math.min(H - 20, ey));
                        const toCake = Math.hypot(ex - CAKE.x, ey - CAKE.y);
                        if (toCake < CAKE.radius + 16) {
                            const outAng = Math.atan2(ey - CAKE.y, ex - CAKE.x);
                            ex = CAKE.x + Math.cos(outAng) * (CAKE.radius + 18);
                            ey = CAKE.y + Math.sin(outAng) * (CAKE.radius + 18);
                        }
                        e.jumpEndX = ex;
                        e.jumpEndY = ey;
                        break;
                    }
                }
            }

            if (e.detourState === 'pause') {
                e.detourTimer -= dt;
                if (e.detourTimer <= 0) {
                    e.detourState = 'jump';
                    e.detourTimer = 0;
                    e.jumpStartX = e.x;
                    e.jumpStartY = e.y;
                    Sound.playJump();
                    addPopup(e.x, e.y - 16, 'ピョン!', '#ffe066', 13);
                }
                continue;
            }

            // トラップ判定
            let caughtByTrap = false;
            for (let tIdx = traps.length - 1; tIdx >= 0; tIdx--) {
                const t = traps[tIdx];
                const d = Math.hypot(e.x - t.x, e.y - t.y);
                if (t.type === 'sticky' && t.count < t.max && d < 20) {
                    e.stuckTrap = t;
                    e.x = t.x + (Math.random() - 0.5) * 14;
                    e.y = t.y + (Math.random() - 0.5) * 14;
                    t.count++;
                    addPopup(t.x, t.y - 16, t.count >= t.max ? '満杯!' : `捕獲${t.count}/${t.max}`, '#ffe066', 12);
                    caughtByTrap = true;
                    break;
                } else if (t.type === 'poison' && !e.poisoned && d < t.radius) {
                    e.eatTimer = 0.6;
                    applyPoison(e, false);
                    t.count++;
                    if (t.count >= t.max) traps.splice(tIdx, 1);
                    caughtByTrap = true;
                    break;
                }
            }
            if (caughtByTrap) continue;

            if (e.scatterTimer > 0) {
                e.scatterTimer -= dt;
                const spd = e.speed * 1.35;
                let nx = e.x + Math.cos(e.scatterAng) * spd * dt;
                let ny = e.y + Math.sin(e.scatterAng) * spd * dt;
                if (nx < 16 || nx > W - 16) {
                    e.scatterAng = Math.PI - e.scatterAng;
                    nx = Math.max(16, Math.min(W - 16, nx));
                }
                if (ny < CAKE.y + CAKE.radius + 16 || ny > H - 16) {
                    e.scatterAng = -e.scatterAng;
                    ny = Math.max(CAKE.y + CAKE.radius + 16, Math.min(H - 16, ny));
                }
                e.x = nx;
                e.y = ny;
                e.angle = e.scatterAng;
                e.legPhase += dt * (spd * 0.65);
                continue;
            }

            // No.30「脱皮直後の白いゴキブリ」専用AI（flee）：ケーキを無視してジグザグ＋小休止で反対側へ逃走
            if (e.ai === 'flee') {
                if (e.fleePauseTimer > 0) {
                    e.fleePauseTimer -= dt;
                    e.legPhase += dt * 10;
                    continue;
                }
                if (e.fleePauses && W > 40) {
                    const prog = e.fleeFromLeft ? (e.x / W) : ((W - e.x) / W);
                    for (const cp of e.fleePauses) {
                        if (!cp.done && prog >= cp.pct) {
                            cp.done = true;
                            e.fleePauseTimer = 0.5 + Math.random() * 0.14;
                            addPopup(e.x, e.y - 16, '!?', '#d6f5ff', 13);
                            break;
                        }
                    }
                    if (e.fleePauseTimer > 0) continue;
                }

                const fdx = e.fleeGoalX - e.x;
                const fdy = e.fleeGoalY - e.y;
                e.zigPhase += dt * 7.6;
                const fleeAng = Math.atan2(fdy, fdx) + Math.sin(e.zigPhase) * (e.zigAmp || 0.72);
                e.angle = fleeAng;
                e.x += Math.cos(fleeAng) * e.speed * dt;
                e.y = Math.max(Math.max(CAKE.y + 52, 92), Math.min(H - 22, e.y + Math.sin(fleeAng) * e.speed * dt));
                e.legPhase += dt * (e.speed * 0.58);

                if ((e.fleeFromLeft && e.x > W + 18) || (!e.fleeFromLeft && e.x < -18)) {
                    const popX = Math.max(66, Math.min(W - 66, e.x));
                    const popY = Math.max(CAKE.y + 40, Math.min(H - 36, e.y));
                    addPopup(popX, popY, '逃げられた！', '#d6f5ff', 16);
                    enemies.splice(i, 1);
                }
                continue;
            }

            const dx = CAKE.x - e.x, dy = CAKE.y - e.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= CAKE.radius + e.radius - 4) {
                if (mode === 'PLAYING') {
                    CAKE.hp = Math.max(0, CAKE.hp - e.cakeDmg);
                    CAKE.hitFlash = 0.25;
                    triggerShake(0.18, 6);
                    triggerFlash('#ff4757', 0.3);
                    addPopup(CAKE.x, CAKE.y, `-${e.cakeDmg}`, '#ff4757', 16);
                }
                enemies.splice(i, 1);
                continue;
            }

            let moveAng = Math.atan2(dy, dx);
            if (e.zigzag) {
                e.zigPhase += dt * 7;
                moveAng += Math.sin(e.zigPhase) * (e.zigAmp || 0.65);
            }
            if (e.approachOffset) {
                const curveFactor = Math.min(1, Math.max(0, (dist - (CAKE.radius + 18)) / 180));
                moveAng += e.approachOffset * curveFactor;
            }
            e.angle = moveAng;
            e.x = Math.max(12, Math.min(W - 12, e.x + Math.cos(moveAng) * e.speed * dt));
            e.y = Math.max(12, Math.min(H - 12, e.y + Math.sin(moveAng) * e.speed * dt));
            e.legPhase += dt * (e.speed * 0.5);
        }

        // ハツカネズミ更新
        for (let i = smallMice.length - 1; i >= 0; i--) {
            const m = smallMice[i];
            m.legPhase += dt * 36;

            let caught = false;
            for (let tIdx = traps.length - 1; tIdx >= 0; tIdx--) {
                const t = traps[tIdx];
                if (t.type === 'mousetrap' && Math.hypot(m.x - t.x, m.y - t.y) <= 28) {
                    Sound.playSnap();
                    hitstopTimer = 0.06;
                    triggerShake(0.22, 8);
                    traps.splice(tIdx, 1);
                    smallMice.splice(i, 1);
                    gold += 60; score += 100; kills++; stats.mouseSmall++;
                    if (mode === 'PLAYING') recordMouseKill('mouse_small');
                    addPopup(t.x, t.y - 18, 'バチン! +¥60', '#ffe066', 16);
                    spawnParticles(t.x, t.y, '#dfe6e9', 12, 100, 4);
                    updateHUD();
                    caught = true; break;
                }
            }
            if (caught) continue;

            if (m.mode === 'PERIMETER') {
                let tx = m.x, ty = m.y;
                if (m.cw) {
                    if (m.edge === 3) { tx = TRACK_MARGIN; ty = TRACK_MARGIN; }
                    else if (m.edge === 0) { tx = W - TRACK_MARGIN; ty = TRACK_MARGIN; }
                    else if (m.edge === 1) { tx = W - TRACK_MARGIN; ty = H - TRACK_MARGIN; }
                    else { tx = TRACK_MARGIN; ty = H - TRACK_MARGIN; }
                } else {
                    if (m.edge === 1) { tx = W - TRACK_MARGIN; ty = TRACK_MARGIN; }
                    else if (m.edge === 0) { tx = TRACK_MARGIN; ty = TRACK_MARGIN; }
                    else if (m.edge === 3) { tx = TRACK_MARGIN; ty = H - TRACK_MARGIN; }
                    else { tx = W - TRACK_MARGIN; ty = H - TRACK_MARGIN; }
                }
                const dx = tx - m.x, dy = ty - m.y;
                const dist = Math.hypot(dx, dy);
                if (dist <= m.speed * dt + 2) {
                    m.x = tx; m.y = ty;
                    m.edge = m.cw ? (m.edge + 1) % 4 : (m.edge + 3) % 4;
                    if (m.edge === 2) m.canBite = true;
                } else {
                    m.angle = Math.atan2(dy, dx);
                    m.x += (dx / dist) * m.speed * dt;
                    m.y += (dy / dist) * m.speed * dt;
                }
                if (m.edge === 0 && m.canBite && Math.abs(m.x - CAKE.x) < 18) {
                    m.canBite = false; m.returnX = m.x; m.returnY = TRACK_MARGIN; m.mode = 'BITE_GO';
                }
            } else if (m.mode === 'BITE_GO') {
                const dx = CAKE.x - m.x, dy = CAKE.y - m.y;
                const dist = Math.hypot(dx, dy);
                m.angle = Math.atan2(dy, dx);
                if (dist <= CAKE.radius + 10) {
                    CAKE.hp = Math.max(0, CAKE.hp - 10);
                    CAKE.hitFlash = 0.25;
                    Sound.playSqueak();
                    triggerShake(0.18, 6);
                    addPopup(CAKE.x, CAKE.y, 'かじられた! -10', '#ff4757', 15);
                    m.mode = 'BITE_BACK';
                } else {
                    m.x += (dx / dist) * m.speed * 1.25 * dt;
                    m.y += (dy / dist) * m.speed * 1.25 * dt;
                }
            } else {
                const dx = m.returnX - m.x, dy = m.returnY - m.y;
                const dist = Math.hypot(dx, dy);
                m.angle = Math.atan2(dy, dx);
                if (dist <= m.speed * dt + 4) { m.x = m.returnX; m.y = m.returnY; m.mode = 'PERIMETER'; }
                else { m.x += (dx / dist) * m.speed * 1.25 * dt; m.y += (dy / dist) * m.speed * 1.25 * dt; }
            }
        }

        // ドブネズミ更新
        for (let i = bigMice.length - 1; i >= 0; i--) {
            const m = bigMice[i];
            if (m.phase === 'TELEGRAPH') {
                m.telegraphTimer -= dt;
                const ts = spiders.find(sp => sp.id === m.targetSpiderId);
                if (ts) { m.targetX = ts.x; m.targetY = ts.y; }
                if (m.telegraphTimer <= 0) {
                    m.phase = 'CHARGE';
                    Sound.playSqueak();
                }
                continue;
            }

            m.legPhase += dt * 52;

            let trapped = false;
            for (let tIdx = traps.length - 1; tIdx >= 0; tIdx--) {
                const t = traps[tIdx];
                if (t.type === 'mousetrap' && Math.hypot(m.x - t.x, m.y - t.y) <= 32) {
                    Sound.playSnap();
                    hitstopTimer = 0.08;
                    triggerShake(0.28, 11);
                    triggerFlash('#ffe066', 0.35);
                    traps.splice(tIdx, 1);
                    bigMice.splice(i, 1);
                    gold += 100; score += 250; kills++; stats.mouseBig++;
                    if (mode === 'PLAYING') recordMouseKill('mouse_big');
                    addPopup(t.x, t.y - 20, 'ドブネズミ撃破! +¥100', '#ffe066', 17);
                    spawnParticles(t.x, t.y, '#ffeaa7', 16, 120, 5);
                    updateHUD();
                    trapped = true; break;
                }
            }
            if (trapped) continue;

            if (m.phase === 'CHARGE') {
                const ts = spiders.find(sp => sp.id === m.targetSpiderId);
                const tx = ts ? ts.x : m.targetX;
                const ty = ts ? ts.y : m.targetY;
                const dx = tx - m.x, dy = ty - m.y;
                const dist = Math.hypot(dx, dy);
                m.angle = Math.atan2(dy, dx);
                if (dist <= 24) {
                    if (ts) {
                        if (ts.capturedEnemyId) {
                            const ce = enemies.find(en => en.id === ts.capturedEnemyId);
                            if (ce) ce.capturedBy = null;
                        }
                        spiders.splice(spiders.indexOf(ts), 1);
                        Sound.playSqueak();
                        triggerShake(0.24, 9);
                        triggerFlash('#ff4757', 0.35);
                        addPopup(ts.x, ts.y - 18, '軍曹がやられた!', '#ff4757', 17);
                        spawnParticles(ts.x, ts.y, '#ff7675', 14, 95, 4);
                        updateHUD();
                    }
                    m.phase = 'RETREAT';
                } else {
                    m.x += (dx / dist) * m.speed * dt;
                    m.y += (dy / dist) * m.speed * dt;
                }
            } else if (m.phase === 'RETREAT') {
                const dx = m.startX - m.x, dy = m.startY - m.y;
                const dist = Math.hypot(dx, dy);
                m.angle = Math.atan2(dy, dx);
                if (dist <= 20) {
                    bigMice.splice(i, 1);
                } else {
                    m.x += (dx / dist) * (m.speed * 1.15) * dt;
                    m.y += (dy / dist) * (m.speed * 1.15) * dt;
                }
            }
        }

        if (mode === 'PLAYING' && CAKE.hp <= 0) {
            CAKE.hp = 0;
            Sound.stopBgm();
            mode = 'GO_DIVE';
            goTimer = 0;
            Sound.playDive();
            triggerFlash('#c0392b', 0.55);
            triggerShake(0.35, 10);
        }

        if (mode === 'PLAYING') updateHUD();
    }

    // ==========================================
    // 起動
    // ==========================================
    let lastTime = 0;
    function loop(ts) {
        const dt = Math.min((ts - lastTime) / 1000, 0.05);
        lastTime = ts;
        update(dt);
        Graphics.draw(ctx, {
            W, H, CAKE, mode, goTimer, shakeTime, shakeMag,
            poops, traps, eggs, enemies, airDrops, spiders, smallMice, bigMice,
            slaps, sparks, sprayPuffs, particles, popups, telops,
            bombSmokeAlpha, bannerTimer, bannerColor, bannerText,
            flashAlpha, flashColor, pointer, selectedTool, canPlaceAt
        });
        if (titleCtx && (mode === 'TITLE' || mode === 'DEX')) {
            Graphics.drawTitleStage(titleCtx, titleStage);
        }
        requestAnimationFrame(loop);
    }

    // ブラウザの自動再生制限でAudioContextが停止中の場合、最初の操作で即座に再開する
    const unlockAudio = () => {
        if (Sound.bgmPlaying) Sound.init();
    };
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    // ?dev=1 専用のテスト出現パネル（通常プレイ時はDOMを一切生成しない）
    function initDevTools() {
        if (!IS_DEV || !appEl) return;

        window.__DEV_SPAWN__ = (idOrNo) => {
            if (mode !== 'PLAYING') startGame();
            let sp = null;
            if (typeof idOrNo === 'number') sp = ROACH_SPECIES.find(s => s.no === idOrNo);
            else if (typeof idOrNo === 'string') sp = ROACH_SPECIES_MAP[idOrNo];
            if (sp) return spawnEnemy(sp);
            return null;
        };

        const bar = document.createElement('div');
        bar.id = 'dev-bar';
        bar.style.cssText = 'position:absolute;top:66px;right:6px;z-index:20;display:flex;flex-wrap:wrap;gap:3px;max-width:230px;justify-content:flex-end;pointer-events:auto;';

        const makeBtn = (label, onClick) => {
            const b = document.createElement('button');
            b.textContent = label;
            b.style.cssText = 'font-size:10px;font-weight:900;padding:3px 5px;border-radius:6px;border:1.5px solid #ffe066;background:rgba(20,12,8,0.86);color:#ffeaa7;cursor:pointer;font-family:inherit;';
            b.addEventListener('click', (ev) => {
                ev.stopPropagation();
                Sound.init();
                onClick();
            });
            bar.appendChild(b);
        };

        const spawnById = (id) => {
            if (mode !== 'PLAYING') startGame();
            if (ROACH_SPECIES_MAP[id]) spawnEnemy(ROACH_SPECIES_MAP[id]);
        };

        makeBtn('白G', () => spawnById('molted_white'));
        makeBtn('紅襟', () => spawnById('benieri_ruri'));
        makeBtn('ドクロ', () => spawnById('death_head'));
        makeBtn('鎧', () => spawnById('yoroi_mogura'));
        makeBtn('ドミノ', () => spawnById('domino'));
        makeBtn('？', () => spawnById('question_mark'));
        makeBtn('テントウ', () => spawnById('tentou'));
        makeBtn('威嚇', () => spawnById('madagascar'));
        makeBtn('飛来', () => spawnById('green_banana'));
        makeBtn('ホラ18', () => spawnById('horaana'));
        makeBtn('黄縁', () => spawnById('yellow_porcelain'));
        makeBtn('橙頭', () => spawnById('orange_head'));
        makeBtn('+¥500', () => { gold += 500; updateHUD(); });
        makeBtn('図鑑全開', () => {
            unlockAllDexDev();
            if (mode === 'DEX') renderDex(currentDexTab, currentDexRarity);
            else addPopup(W / 2, H * 0.4, 'DEV: 図鑑全開放(30/30)', '#7bed9f', 13);
        });
        makeBtn('図鑑消', () => {
            resetDexDev();
            if (mode === 'DEX') renderDex(currentDexTab, currentDexRarity);
            else addPopup(W / 2, H * 0.4, 'DEV: 図鑑リセット', '#ffeaa7', 13);
        });

        appEl.appendChild(bar);
    }

    window.addEventListener('load', () => {
        Graphics.loadImages(CONFIG.ASSETS);
        initSaveStorage();
        resize();
        updateHUD();
        initDevTools();
        lastTime = performance.now();
        requestAnimationFrame(loop);
    });
})();