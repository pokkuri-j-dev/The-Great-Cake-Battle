/**
 * おやつディフェンス！G軍団襲来 - Web Audio API 効果音＆チップチューンBGMエンジン
 * タイトルBGM: マイ・ボニー（スコットランド民謡 / ハ長調 3/4拍子 32小節ワルツ）
 * プレイBGM: むすんでひらいて（ルソー原曲 / ハ長調 4/4拍子 A-B-A 12小節）
 */
window.OYATSU_AUDIO = (() => {
    // ==========================================
    // タイトルBGM: マイ・ボニー（My Bonnie Lies over the Ocean / ハ長調 3/4拍子 豪華ワルツ編曲）
    // 各ステップ1拍: [メロディMIDI(nullは持続/休符), メロディ拍数, ベースMIDI, 3和音配列, ハモリMIDI]
    // ステップ0が弱起(3拍目「My」)で、32小節目の2拍目からループして拍が途切れない構成
    // ==========================================
    const CH_C  = [55, 60, 64]; // G3, C4, E4
    const CH_F  = [57, 60, 65]; // A3, C4, F4
    const CH_DM = [57, 62, 65]; // A3, D4, F4
    const CH_D7 = [57, 60, 66]; // A3, C4, F#4
    const CH_G  = [55, 59, 62]; // G3, B3, D4
    const CH_G7 = [55, 59, 65]; // G3, B3, F4

    const TITLE_BGM_SCORE = [
        // 弱起(3拍目): My
        [67, 1.0, null, null, 64],
        // --- Aメロ（1〜16小節） ---
        // 1小節 (C): Bon-nie lies
        [76, 1.0, 48, CH_C, 72], [74, 1.0, null, CH_C, 71], [72, 1.0, null, CH_C, 67],
        // 2小節 (F): o-ver the
        [74, 1.0, 53, CH_F, 69], [72, 1.0, null, CH_F, 69], [69, 1.0, null, CH_F, 65],
        // 3小節 (C): o---
        [67, 3.0, 48, CH_C, 64], [null, 0, null, CH_C, null], [null, 0, null, CH_C, null],
        // 4小節 (C): -cean-- My
        [64, 2.0, 48, CH_C, 60], [null, 0, null, CH_C, null], [67, 1.0, null, CH_C, 64],
        // 5小節 (C): Bon-nie lies
        [76, 1.0, 48, CH_C, 72], [74, 1.0, null, CH_C, 71], [72, 1.0, null, CH_C, 67],
        // 6小節 (D7): o-ver the
        [72, 1.0, 50, CH_D7, 66], [71, 1.0, null, CH_D7, 67], [72, 1.0, null, CH_D7, 69],
        // 7小節 (G): sea---
        [74, 5.0, 43, CH_G, 71], [null, 0, null, CH_G, null], [null, 0, null, CH_G, null],
        // 8小節 (G7): --- My
        [null, 0, 43, CH_G7, null], [null, 0, null, CH_G7, null], [67, 1.0, null, CH_G7, 65],
        // 9小節 (C): Bon-nie lies
        [76, 1.0, 48, CH_C, 72], [74, 1.0, null, CH_C, 71], [72, 1.0, null, CH_C, 67],
        // 10小節 (F): o-ver the
        [74, 1.0, 53, CH_F, 69], [72, 1.0, null, CH_F, 69], [69, 1.0, null, CH_F, 65],
        // 11小節 (C): o---
        [67, 3.0, 48, CH_C, 64], [null, 0, null, CH_C, null], [null, 0, null, CH_C, null],
        // 12小節 (C): -cean-- Oh
        [64, 2.0, 48, CH_C, 60], [null, 0, null, CH_C, null], [67, 1.0, null, CH_C, 64],
        // 13小節 (F): bring back my
        [69, 1.0, 53, CH_F, 65], [74, 1.0, null, CH_F, 69], [72, 1.0, null, CH_F, 69],
        // 14小節 (G7): Bon-nie to
        [71, 1.0, 43, CH_G7, 67], [69, 1.0, null, CH_G7, 65], [71, 1.0, null, CH_G7, 67],
        // 15小節 (C): me---
        [72, 5.0, 48, CH_C, 64], [null, 0, null, CH_C, null], [null, 0, null, CH_C, null],
        // 16小節 (C): ---
        [null, 0, 48, CH_C, null], [null, 0, null, CH_C, null], [null, 0, null, CH_C, null],

        // --- サビ（17〜32小節: Bring back, bring back...） ---
        // 17小節 (C): Bring---
        [67, 3.0, 48, CH_C, 64], [null, 0, null, CH_C, null], [null, 0, null, CH_C, null],
        // 18小節 (F): back---
        [72, 3.0, 53, CH_F, 69], [null, 0, null, CH_F, null], [null, 0, null, CH_F, null],
        // 19小節 (Dm): bring---
        [69, 3.0, 50, CH_DM, 65], [null, 0, null, CH_DM, null], [null, 0, null, CH_DM, null],
        // 20小節 (G7): back-- oh
        [74, 2.0, 43, CH_G7, 71], [null, 0, null, CH_G7, null], [72, 1.0, null, CH_G7, 69],
        // 21小節 (G7): bring back my
        [71, 1.0, 43, CH_G7, 67], [71, 1.0, null, CH_G7, 67], [71, 1.0, null, CH_G7, 67],
        // 22小節 (G7): Bon-nie to
        [71, 1.0, 43, CH_G7, 67], [69, 1.0, null, CH_G7, 65], [71, 1.0, null, CH_G7, 67],
        // 23小節 (C): me--, to
        [72, 2.0, 48, CH_C, 67], [null, 0, null, CH_C, null], [74, 1.0, null, CH_C, 71],
        // 24小節 (C): me---
        [76, 3.0, 48, CH_C, 72], [null, 0, null, CH_C, null], [null, 0, null, CH_C, null],
        // 25小節 (C): Bring---
        [67, 3.0, 48, CH_C, 64], [null, 0, null, CH_C, null], [null, 0, null, CH_C, null],
        // 26小節 (F): back---
        [72, 3.0, 53, CH_F, 69], [null, 0, null, CH_F, null], [null, 0, null, CH_F, null],
        // 27小節 (Dm): bring---
        [69, 3.0, 50, CH_DM, 65], [null, 0, null, CH_DM, null], [null, 0, null, CH_DM, null],
        // 28小節 (G7): back-- oh
        [74, 2.0, 43, CH_G7, 71], [null, 0, null, CH_G7, null], [72, 1.0, null, CH_G7, 69],
        // 29小節 (G7): bring back my
        [71, 1.0, 43, CH_G7, 67], [71, 1.0, null, CH_G7, 67], [71, 1.0, null, CH_G7, 67],
        // 30小節 (G7): Bon-nie to
        [71, 1.0, 43, CH_G7, 67], [69, 1.0, null, CH_G7, 65], [71, 1.0, null, CH_G7, 67],
        // 31小節 (C): me---
        [72, 5.0, 48, CH_C, 64], [null, 0, null, CH_C, null], [null, 0, null, CH_C, null],
        // 32小節 (C): 1〜2拍目（3拍目はステップ0「My」へシームレス接続）
        [null, 0, 48, CH_C, null], [null, 0, null, CH_C, null]
    ];

    // [メロディMIDI, 拍数, ベースMIDI, ドラム('k'=キック, 's'=スネア, 'h'=ハイハット, null=なし), ハモリMIDI(偶数周用)]
    const PART_A = [
        // 1小節目: ミー ミ レ ドー ドー (C)
        [76, 1.0, 48, 'k', 72], [76, 0.5, 55, 'h', 72], [74, 0.5, null, null, 71],
        [72, 1.0, 52, 's', 67], [72, 1.0, 55, 'h', 67],
        // 2小節目: レー レー ミ レ ドー (G7 -> C)
        [74, 1.0, 43, 'k', 71], [74, 1.0, 50, 'h', 71],
        [76, 0.5, 55, 's', 72], [74, 0.5, null, null, 71], [72, 1.0, 48, 'h', 67],
        // 3小節目: ソー ソ ファ ミー ミー (C)
        [79, 1.0, 48, 'k', 76], [79, 0.5, 55, 'h', 76], [77, 0.5, null, null, 74],
        [76, 1.0, 52, 's', 72], [76, 1.0, 55, 'h', 72],
        // 4小節目: レ ド レ ミ ドー (G7 -> C)
        [74, 0.5, 43, 'k', 71], [72, 0.5, null, null, 67],
        [74, 0.5, 50, 'h', 71], [76, 0.5, null, null, 72],
        [72, 1.0, 48, 's', 67], [null, 1.0, 55, 'h', null]
    ];

    const PART_B = [
        // 5小節目: ミー ミ ファ ソー ソー (C)
        [76, 1.0, 48, 'k', 72], [76, 0.5, 52, 'h', 72], [77, 0.5, null, null, 74],
        [79, 1.0, 55, 's', 76], [79, 1.0, 52, 'h', 76],
        // 6小節目: ラー ラー ソ ファ ミー (F -> C)
        [81, 1.0, 53, 'k', 77], [81, 1.0, 48, 'h', 77],
        [79, 0.5, 52, 's', 76], [77, 0.5, null, null, 74], [76, 1.0, 48, 'h', 72],
        // 7小節目: ミー ミ ファ ソー ソー (C)
        [76, 1.0, 48, 'k', 72], [76, 0.5, 52, 'h', 72], [77, 0.5, null, null, 74],
        [79, 1.0, 55, 's', 76], [79, 1.0, 52, 'h', 76],
        // 8小節目: ラー ラー ソー (F -> G)
        [81, 1.0, 53, 'k', 77], [81, 1.0, 50, 'h', 77],
        [79, 1.0, 43, 's', 74], [null, 1.0, 50, 'h', null]
    ];

    // A - B - A 構成（計12小節）
    const BGM_SCORE = PART_A.concat(PART_B, PART_A);

    function midiToFreq(m) {
        return 440 * Math.pow(2, (m - 69) / 12);
    }

    const audio = {
        ctx: null,
        muted: false,
        noiseBuf: null,
        reverbBuf: null,
        seLastPlayed: {},

        // BGM管理状態
        bgmGain: null,
        titleBus: null,
        bgmMode: 'battle', // 'title' | 'battle'
        bgmPlaying: false,
        bgmPaused: false,
        bgmTimerId: null,
        bgmStep: 0,
        bgmLoopCount: 0,
        bgmNextTime: 0,
        bgmIntensity: 0, // 0.0（通常）〜 1.0（大ピンチ）

        init() {
            try {
                if (!this.ctx) {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (AC) {
                        this.ctx = new AC();
                        const len = this.ctx.sampleRate * 1.2;
                        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
                        const d = this.noiseBuf.getChannelData(0);
                        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

                        // 温かいホール残響用のステレオ・インパルス応答を生成（1.35秒）
                        const revLen = Math.floor(this.ctx.sampleRate * 1.35);
                        this.reverbBuf = this.ctx.createBuffer(2, revLen, this.ctx.sampleRate);
                        for (let ch = 0; ch < 2; ch++) {
                            const buf = this.reverbBuf.getChannelData(ch);
                            let lp = 0;
                            for (let i = 0; i < revLen; i++) {
                                const decay = Math.pow(1 - i / revLen, 2.7);
                                const white = (Math.random() * 2 - 1) * decay;
                                lp = lp * 0.72 + white * 0.28; // 高域を丸めて温かい木造ホール風に
                                buf[i] = lp;
                            }
                        }

                        this.bgmGain = this.ctx.createGain();
                        this.bgmGain.gain.value = this.muted ? 0 : 0.72;
                        this.bgmGain.connect(this.ctx.destination);
                    }
                }
                if (this.ctx && this.ctx.state === 'suspended') {
                    this.ctx.resume().catch(() => {});
                }
            } catch (e) {}
        },

        setMuted(flag) {
            this.muted = !!flag;
            if (this.bgmGain && this.ctx) {
                this.bgmGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.03);
            }
        },

        // ==========================================
        // BGM制御（タイトル: マイ・ボニー / プレイ: むすんでひらいて）
        // ==========================================
        _startBgmMode(mode) {
            this.init();
            if (!this.ctx) return;
            this.stopBgm();
            this.bgmGain = this.ctx.createGain();
            this.bgmGain.gain.value = this.muted ? 0 : 0.72;
            this.bgmGain.connect(this.ctx.destination);

            if (mode === 'title') {
                // タイトルBGM用バス：穏やかなコンプレッサー＋ステレオホールリバーブで豪華な響きに
                const bus = this.ctx.createGain();
                bus.gain.value = 1.0;

                const comp = this.ctx.createDynamicsCompressor();
                comp.threshold.value = -14;
                comp.knee.value = 16;
                comp.ratio.value = 3.5;
                comp.attack.value = 0.008;
                comp.release.value = 0.16;

                const dry = this.ctx.createGain();
                dry.gain.value = 0.92;
                bus.connect(dry);
                dry.connect(comp);

                if (this.reverbBuf) {
                    const conv = this.ctx.createConvolver();
                    conv.buffer = this.reverbBuf;
                    const wet = this.ctx.createGain();
                    wet.gain.value = 0.36;
                    bus.connect(conv);
                    conv.connect(wet);
                    wet.connect(comp);
                }

                comp.connect(this.bgmGain);
                this.titleBus = bus;
            } else {
                this.titleBus = null;
            }

            this.bgmMode = mode;
            this.bgmPlaying = true;
            this.bgmPaused = false;
            this.bgmStep = 0;
            this.bgmLoopCount = 0;
            this.bgmIntensity = 0;
            this.bgmNextTime = this.ctx.currentTime + 0.1;
            this.bgmTimerId = setInterval(() => this._tickBgm(), 35);
        },

        startTitleBgm() {
            this._startBgmMode('title');
        },

        startBgm() {
            this._startBgmMode('battle');
        },

        stopBgm() {
            this.bgmPlaying = false;
            this.bgmPaused = false;
            this.titleBus = null;
            if (this.bgmTimerId !== null) {
                clearInterval(this.bgmTimerId);
                this.bgmTimerId = null;
            }
            // 再生中の長い持続音・リバーブ残響が次のBGMや画面へ鳴り残らないよう短くフェードアウトして切断
            if (this.bgmGain && this.ctx) {
                const oldGain = this.bgmGain;
                const now = this.ctx.currentTime;
                try {
                    oldGain.gain.cancelScheduledValues(now);
                    oldGain.gain.setValueAtTime(oldGain.gain.value, now);
                    oldGain.gain.linearRampToValueAtTime(0.0001, now + 0.05);
                    setTimeout(() => { try { oldGain.disconnect(); } catch (e) {} }, 90);
                } catch (e) {}
                this.bgmGain = null;
            }
        },

        setBgmPaused(paused) {
            this.bgmPaused = !!paused;
            if (!this.bgmPaused && this.ctx && this.bgmPlaying) {
                this.bgmNextTime = this.ctx.currentTime + 0.08;
            }
        },

        setBgmIntensity(val) {
            this.bgmIntensity = Math.max(0, Math.min(1, val));
        },

        _tickBgm() {
            if (!this.bgmPlaying || !this.ctx || !this.bgmGain) return;
            const now = this.ctx.currentTime;
            if (this.bgmPaused || this.ctx.state !== 'running') {
                this.bgmNextTime = now + 0.08;
                return;
            }
            if (this.bgmNextTime < now - 0.25) {
                this.bgmNextTime = now + 0.06;
            }
            while (this.bgmNextTime < now + 0.16) {
                if (this.bgmMode === 'title') {
                    const stepIdx = this.bgmStep;
                    const step = TITLE_BGM_SCORE[stepIdx];
                    const beatSec = 60 / 150;
                    const isPickupFirst = (stepIdx === 0 && this.bgmLoopCount === 0);
                    const chord = isPickupFirst ? null : (stepIdx === 0 ? CH_C : step[3]);
                    // ステップ1が1小節目1拍目なので (stepIdx - 1) % 3 が 0=1拍目, 1=2拍目, 2=3拍目
                    const beatInBar = stepIdx === 0 ? 2 : ((stepIdx - 1) % 3);
                    const isChorus = stepIdx >= 49;
                    if (!this.muted) {
                        this._scheduleTitleNote(
                            this.bgmNextTime,
                            step[0],
                            step[1] * beatSec,
                            step[2],
                            chord,
                            step[4],
                            beatInBar,
                            isChorus,
                            beatSec
                        );
                    }
                    this.bgmNextTime += beatSec;
                    this.bgmStep++;
                    if (this.bgmStep >= TITLE_BGM_SCORE.length) {
                        this.bgmStep = 0;
                        this.bgmLoopCount++;
                    }
                } else {
                    const note = BGM_SCORE[this.bgmStep];
                    // 通常BPM132 → ピンチ時BPM168まで加速
                    const bpm = 132 + this.bgmIntensity * 36;
                    const beatSec = 60 / bpm;
                    const dur = note[1] * beatSec;

                    if (!this.muted) {
                        this._scheduleBgmNote(this.bgmNextTime, note[0], note[2], note[3], note[4], dur);
                    }

                    this.bgmNextTime += dur;
                    this.bgmStep++;
                    if (this.bgmStep >= BGM_SCORE.length) {
                        this.bgmStep = 0;
                        this.bgmLoopCount++;
                    }
                }
            }
        },

        _scheduleTitleNote(t, melodyMidi, melDur, bassMidi, chordMidis, harmMidi, beatInBar, isChorus, beatSec) {
            const ctx = this.ctx;
            const out = this.titleBus || this.bgmGain;

            // 1. 豪華なアコーディオン／ケルト笛風デュアルリード（デチューン2音＋温かいビブラート＋きらめきベル）
            if (melodyMidi !== null && melDur > 0) {
                const freq = midiToFreq(melodyMidi);
                const gate = Math.max(0.1, melDur * 0.93);

                const leadFlt = ctx.createBiquadFilter();
                leadFlt.type = 'lowpass';
                leadFlt.Q.value = 1.1;
                leadFlt.frequency.setValueAtTime(isChorus ? 3400 : 2800, t);
                leadFlt.frequency.exponentialRampToValueAtTime(isChorus ? 1850 : 1550, t + Math.min(0.28, gate));

                const leadG = ctx.createGain();
                const peak = isChorus ? 0.135 : 0.12;
                leadG.gain.setValueAtTime(0.0001, t);
                leadG.gain.linearRampToValueAtTime(peak, t + 0.022);
                leadG.gain.setValueAtTime(peak * 0.84, t + gate * 0.72);
                leadG.gain.exponentialRampToValueAtTime(0.0008, t + gate);

                leadFlt.connect(leadG);
                leadG.connect(out);

                // デチューン2オシレーターで豊かなコーラス厚み（アコーディオン／フィドル感）
                const osc1 = ctx.createOscillator();
                osc1.type = 'sawtooth';
                osc1.frequency.setValueAtTime(freq, t);
                osc1.detune.setValueAtTime(6, t);
                const g1 = ctx.createGain();
                g1.gain.value = 0.44;
                osc1.connect(g1);
                g1.connect(leadFlt);

                const osc2 = ctx.createOscillator();
                osc2.type = 'triangle';
                osc2.frequency.setValueAtTime(freq, t);
                osc2.detune.setValueAtTime(-6, t);
                const g2 = ctx.createGain();
                g2.gain.value = 0.78;
                osc2.connect(g2);
                g2.connect(leadFlt);

                // 伸びる音に自然な音楽的ビブラートをかける
                if (melDur >= beatSec * 1.4) {
                    const vib = ctx.createOscillator();
                    const vibG = ctx.createGain();
                    vib.type = 'sine';
                    vib.frequency.setValueAtTime(5.3, t);
                    vibG.gain.setValueAtTime(0.001, t);
                    vibG.gain.linearRampToValueAtTime(freq * 0.0085, t + 0.22);
                    vib.connect(vibG);
                    vibG.connect(osc1.frequency);
                    vibG.connect(osc2.frequency);
                    vib.start(t);
                    vib.stop(t + gate + 0.04);
                }

                osc1.start(t); osc1.stop(t + gate + 0.04);
                osc2.start(t); osc2.stop(t + gate + 0.04);

                // きらめくチェレスタ／グロッケン風1オクターブ上のアタック（サビや1拍目を華やかに）
                if (isChorus || beatInBar === 0) {
                    const bell = ctx.createOscillator();
                    const bellG = ctx.createGain();
                    bell.type = 'sine';
                    bell.frequency.setValueAtTime(midiToFreq(melodyMidi + 12), t);
                    const bellPeak = isChorus ? 0.036 : 0.022;
                    const bellDur = Math.min(gate, 0.42);
                    bellG.gain.setValueAtTime(0.0001, t);
                    bellG.gain.linearRampToValueAtTime(bellPeak, t + 0.008);
                    bellG.gain.exponentialRampToValueAtTime(0.0005, t + bellDur);
                    bell.connect(bellG);
                    bellG.connect(out);
                    bell.start(t);
                    bell.stop(t + bellDur + 0.02);
                }

                // 2. 温かい3度・6度下のデュエットハモリ（サビでさらに厚く）
                if (harmMidi !== null) {
                    const hOsc = ctx.createOscillator();
                    const hFlt = ctx.createBiquadFilter();
                    const hG = ctx.createGain();
                    hOsc.type = 'sawtooth';
                    hOsc.frequency.setValueAtTime(midiToFreq(harmMidi), t);
                    hFlt.type = 'lowpass';
                    hFlt.frequency.setValueAtTime(1200, t);
                    const hPeak = isChorus ? 0.062 : 0.042;
                    hG.gain.setValueAtTime(0.0001, t);
                    hG.gain.linearRampToValueAtTime(hPeak, t + 0.028);
                    hG.gain.setValueAtTime(hPeak * 0.8, t + gate * 0.7);
                    hG.gain.exponentialRampToValueAtTime(0.0007, t + gate);
                    hOsc.connect(hFlt);
                    hFlt.connect(hG);
                    hG.connect(out);
                    hOsc.start(t);
                    hOsc.stop(t + gate + 0.04);
                }
            }

            // 3. ワルツ1拍目：豊かなベース（三角波＋サブ正弦波）＋ 3拍持続する温かいストリングスパッド
            if (beatInBar === 0 && bassMidi !== null) {
                const bFreq = midiToFreq(bassMidi);
                const bGate = beatSec * 0.92;

                const bTri = ctx.createOscillator();
                const bTriG = ctx.createGain();
                bTri.type = 'triangle';
                bTri.frequency.setValueAtTime(bFreq, t);
                bTriG.gain.setValueAtTime(0.0001, t);
                bTriG.gain.linearRampToValueAtTime(0.14, t + 0.014);
                bTriG.gain.exponentialRampToValueAtTime(0.001, t + bGate);
                bTri.connect(bTriG);
                bTriG.connect(out);
                bTri.start(t);
                bTri.stop(t + bGate + 0.02);

                // ベースに柔らかい低音の芯を足す
                const bSub = ctx.createOscillator();
                const bSubG = ctx.createGain();
                bSub.type = 'sine';
                bSub.frequency.setValueAtTime(bFreq * 0.5, t);
                bSubG.gain.setValueAtTime(0.0001, t);
                bSubG.gain.linearRampToValueAtTime(0.065, t + 0.018);
                bSubG.gain.exponentialRampToValueAtTime(0.001, t + bGate * 0.9);
                bSub.connect(bSubG);
                bSubG.connect(out);
                bSub.start(t);
                bSub.stop(t + bGate + 0.02);

                // 小節全体を包む柔らかなストリングス・パッド（寂しさを消す要）
                if (chordMidis && chordMidis.length) {
                    const padDur = beatSec * 2.92;
                    const padFlt = ctx.createBiquadFilter();
                    padFlt.type = 'lowpass';
                    padFlt.frequency.setValueAtTime(980, t);
                    const padG = ctx.createGain();
                    const padPeak = isChorus ? 0.036 : 0.026;
                    padG.gain.setValueAtTime(0.0001, t);
                    padG.gain.linearRampToValueAtTime(padPeak, t + 0.16);
                    padG.gain.setValueAtTime(padPeak * 0.85, t + padDur * 0.72);
                    padG.gain.exponentialRampToValueAtTime(0.0006, t + padDur);
                    padFlt.connect(padG);
                    padG.connect(out);

                    chordMidis.forEach((m, idx) => {
                        const pOsc = ctx.createOscillator();
                        pOsc.type = 'sawtooth';
                        pOsc.frequency.setValueAtTime(midiToFreq(m), t);
                        pOsc.detune.setValueAtTime((idx - 1) * 5, t);
                        pOsc.connect(padFlt);
                        pOsc.start(t);
                        pOsc.stop(t + padDur + 0.04);
                    });
                }

                // 1拍目のやさしい太鼓（バウロン／ティンパニ風）
                const kOsc = ctx.createOscillator();
                const kG = ctx.createGain();
                kOsc.type = 'sine';
                kOsc.frequency.setValueAtTime(118, t);
                kOsc.frequency.exponentialRampToValueAtTime(48, t + 0.09);
                kG.gain.setValueAtTime(0.0001, t);
                kG.gain.linearRampToValueAtTime(0.11, t + 0.005);
                kG.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
                kOsc.connect(kG);
                kG.connect(out);
                kOsc.start(t);
                kOsc.stop(t + 0.12);
            }

            // 4. ワルツ2・3拍目：ギター／アコーディオン風の時間差ストラム3和音＋軽やかブラシ
            if (beatInBar > 0 && chordMidis && chordMidis.length) {
                const cGate = beatSec * 0.62;
                chordMidis.forEach((m, idx) => {
                    const st = t + idx * 0.011; // 少しずつずらして爪弾き感を出す
                    const cOsc = ctx.createOscillator();
                    const cFlt = ctx.createBiquadFilter();
                    const cG = ctx.createGain();
                    cOsc.type = 'triangle';
                    cOsc.frequency.setValueAtTime(midiToFreq(m), st);
                    cFlt.type = 'lowpass';
                    cFlt.frequency.setValueAtTime(1600, st);
                    const cPeak = beatInBar === 1 ? 0.046 : 0.038;
                    cG.gain.setValueAtTime(0.0001, st);
                    cG.gain.linearRampToValueAtTime(cPeak, st + 0.008);
                    cG.gain.exponentialRampToValueAtTime(0.0008, st + cGate);
                    cOsc.connect(cFlt);
                    cFlt.connect(cG);
                    cG.connect(out);
                    cOsc.start(st);
                    cOsc.stop(st + cGate + 0.02);
                });

                // 伸びている拍（メロディが持続中）にキラキラしたハープの合いの手を添える
                if (melodyMidi === null) {
                    const harpNote = chordMidis[beatInBar % chordMidis.length] + 12;
                    const hOsc = ctx.createOscillator();
                    const hG = ctx.createGain();
                    hOsc.type = 'sine';
                    hOsc.frequency.setValueAtTime(midiToFreq(harpNote), t);
                    hG.gain.setValueAtTime(0.0001, t);
                    hG.gain.linearRampToValueAtTime(0.036, t + 0.008);
                    hG.gain.exponentialRampToValueAtTime(0.0006, t + beatSec * 0.85);
                    hOsc.connect(hG);
                    hG.connect(out);
                    hOsc.start(t);
                    hOsc.stop(t + beatSec * 0.9);

                    // 3拍目後半にもう1音ハープの上昇アルペジオを添えて華やかに
                    if (beatInBar === 2) {
                        const t2 = t + beatSec * 0.5;
                        const harpNote2 = chordMidis[2] + 12;
                        const h2 = ctx.createOscillator();
                        const h2G = ctx.createGain();
                        h2.type = 'sine';
                        h2.frequency.setValueAtTime(midiToFreq(harpNote2), t2);
                        h2G.gain.setValueAtTime(0.0001, t2);
                        h2G.gain.linearRampToValueAtTime(0.028, t2 + 0.008);
                        h2G.gain.exponentialRampToValueAtTime(0.0006, t2 + beatSec * 0.65);
                        h2.connect(h2G);
                        h2G.connect(out);
                        h2.start(t2);
                        h2.stop(t2 + beatSec * 0.7);
                    }
                }

                // 2・3拍目の軽やかなタンバリン／ブラシ刻み
                if (this.noiseBuf) {
                    const src = ctx.createBufferSource();
                    src.buffer = this.noiseBuf;
                    const flt = ctx.createBiquadFilter();
                    flt.type = 'bandpass';
                    flt.frequency.setValueAtTime(beatInBar === 1 ? 4200 : 5800, t);
                    flt.Q.value = 1.4;
                    const g = ctx.createGain();
                    g.gain.setValueAtTime(beatInBar === 1 ? 0.028 : 0.02, t);
                    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.055);
                    src.connect(flt);
                    flt.connect(g);
                    g.connect(out);
                    src.start(t);
                    src.stop(t + 0.065);
                }
            }
        },

        _scheduleBgmNote(t, melodyMidi, bassMidi, drum, harmonyMidi, dur) {
            const ctx = this.ctx;
            const out = this.bgmGain;

            // 1. リードメロディ（耳に痛くない丸め矩形波・軽快なスタッカート気味）
            if (melodyMidi !== null) {
                const osc = ctx.createOscillator();
                const flt = ctx.createBiquadFilter();
                const g = ctx.createGain();

                osc.type = 'square';
                osc.frequency.setValueAtTime(midiToFreq(melodyMidi), t);

                flt.type = 'lowpass';
                flt.frequency.setValueAtTime(1900 + this.bgmIntensity * 600, t);

                const gate = Math.max(0.06, dur * 0.78);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(0.068, t + 0.008);
                g.gain.setValueAtTime(0.055, t + gate * 0.65);
                g.gain.exponentialRampToValueAtTime(0.0008, t + gate);

                osc.connect(flt);
                flt.connect(g);
                g.connect(out);
                osc.start(t);
                osc.stop(t + gate + 0.02);

                // 偶数周は3度下のやわらかいハモリを重ねて飽き防止
                if (this.bgmLoopCount % 2 === 1 && harmonyMidi !== null) {
                    const hOsc = ctx.createOscillator();
                    const hg = ctx.createGain();
                    hOsc.type = 'triangle';
                    hOsc.frequency.setValueAtTime(midiToFreq(harmonyMidi), t);
                    hg.gain.setValueAtTime(0.0001, t);
                    hg.gain.linearRampToValueAtTime(0.048, t + 0.01);
                    hg.gain.exponentialRampToValueAtTime(0.0008, t + gate);
                    hOsc.connect(hg);
                    hg.connect(out);
                    hOsc.start(t);
                    hOsc.stop(t + gate + 0.02);
                }
            }

            // 2. 跳ねる三角波ベース
            if (bassMidi !== null) {
                const bOsc = ctx.createOscillator();
                const bGain = ctx.createGain();
                const bGate = Math.max(0.07, dur * 0.68);
                bOsc.type = 'triangle';
                bOsc.frequency.setValueAtTime(midiToFreq(bassMidi), t);
                bGain.gain.setValueAtTime(0.0001, t);
                bGain.gain.linearRampToValueAtTime(0.11, t + 0.01);
                bGain.gain.exponentialRampToValueAtTime(0.001, t + bGate);
                bOsc.connect(bGain);
                bGain.connect(out);
                bOsc.start(t);
                bOsc.stop(t + bGate + 0.02);
            }

            // 3. 軽いマーチ風リズム（キック・スネア・チッチッ）
            if (drum === 'k') {
                const kOsc = ctx.createOscillator();
                const kGain = ctx.createGain();
                kOsc.type = 'sine';
                kOsc.frequency.setValueAtTime(135, t);
                kOsc.frequency.exponentialRampToValueAtTime(48, t + 0.07);
                kGain.gain.setValueAtTime(0.13, t);
                kGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
                kOsc.connect(kGain);
                kGain.connect(out);
                kOsc.start(t);
                kOsc.stop(t + 0.09);
            } else if ((drum === 's' || drum === 'h') && this.noiseBuf) {
                const src = ctx.createBufferSource();
                src.buffer = this.noiseBuf;
                const flt = ctx.createBiquadFilter();
                const g = ctx.createGain();
                if (drum === 's') {
                    flt.type = 'bandpass';
                    flt.frequency.setValueAtTime(2200, t);
                    g.gain.setValueAtTime(0.055, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
                    src.connect(flt); flt.connect(g); g.connect(out);
                    src.start(t); src.stop(t + 0.08);
                } else {
                    flt.type = 'highpass';
                    flt.frequency.setValueAtTime(6500, t);
                    g.gain.setValueAtTime(0.025, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
                    src.connect(flt); flt.connect(g); g.connect(out);
                    src.start(t); src.stop(t + 0.04);
                }
            }
        },

        // ==========================================
        // 効果音（v3完全移植）
        // ==========================================
       playJump() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(260, now);
            osc.frequency.exponentialRampToValueAtTime(640, now + 0.13);
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.15);
        },

        playAirDrop() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const lfo = this.ctx.createOscillator();
            const lfoG = this.ctx.createGain();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(340, now);
            osc.frequency.exponentialRampToValueAtTime(145, now + 1.15);
            lfo.frequency.value = 38;
            lfoG.gain.value = 36;
            lfo.connect(lfoG); lfoG.connect(osc.frequency);
            g.gain.setValueAtTime(0.01, now);
            g.gain.linearRampToValueAtTime(0.14, now + 0.45);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); lfo.start(now);
            osc.stop(now + 1.28); lfo.stop(now + 1.28);
        },
playSlap() {
            if (this.muted || !this.ctx || !this.noiseBuf) return;
            const now = this.ctx.currentTime;
            const rand = 0.94 + Math.random() * 0.14;

            // 1. 乾いた高音の「パッ！」（4.8kHz帯を瞬間的に切る）
            const snapSrc = this.ctx.createBufferSource();
            snapSrc.buffer = this.noiseBuf;
            const snapFlt = this.ctx.createBiquadFilter();
            snapFlt.type = 'bandpass';
            snapFlt.frequency.setValueAtTime(4800 * rand, now);
            snapFlt.Q.value = 0.9;
            const snapGain = this.ctx.createGain();
            snapGain.gain.setValueAtTime(0.62, now);
            snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
            snapSrc.connect(snapFlt);
            snapFlt.connect(snapGain);
            snapGain.connect(this.ctx.destination);
            snapSrc.start(now);
            snapSrc.stop(now + 0.038);

            // 2. 紙の軽い「スッ！」（6.5kHz以上の抜ける空気感）
            const airSrc = this.ctx.createBufferSource();
            airSrc.buffer = this.noiseBuf;
            const airFlt = this.ctx.createBiquadFilter();
            airFlt.type = 'highpass';
            airFlt.frequency.setValueAtTime(6500 * rand, now);
            const airGain = this.ctx.createGain();
            airGain.gain.setValueAtTime(0.001, now);
            airGain.gain.linearRampToValueAtTime(0.32, now + 0.004);
            airGain.gain.exponentialRampToValueAtTime(0.001, now + 0.046);
            airSrc.connect(airFlt);
            airFlt.connect(airGain);
            airGain.connect(this.ctx.destination);
            airSrc.start(now);
            airSrc.stop(now + 0.052);

            // 3. ごく薄い高めのアタック芯（こもらない高さ）
            const bodyOsc = this.ctx.createOscillator();
            const bodyGain = this.ctx.createGain();
            bodyOsc.type = 'triangle';
            bodyOsc.frequency.setValueAtTime(760 * rand, now);
            bodyOsc.frequency.exponentialRampToValueAtTime(260, now + 0.022);
            bodyGain.gain.setValueAtTime(0.14, now);
            bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
            bodyOsc.connect(bodyGain);
            bodyGain.connect(this.ctx.destination);
            bodyOsc.start(now);
            bodyOsc.stop(now + 0.028);
        },        
        playEggSquish() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(380, now); osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
            g.gain.setValueAtTime(0.28, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.14);
        },

        playSpray() {
            if (this.muted || !this.ctx || !this.noiseBuf) return;
            const now = this.ctx.currentTime;
            const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
            const flt = this.ctx.createBiquadFilter(); flt.type = 'highpass'; flt.frequency.value = 2600;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
            src.start(now); src.stop(now + 0.13);
        },

        playFreeze() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(2900, now); osc.frequency.exponentialRampToValueAtTime(1800, now + 0.16);
            g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.19);
        },

        playClang() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(2050, now); osc.frequency.exponentialRampToValueAtTime(1350, now + 0.13);
            g.gain.setValueAtTime(0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.16);
        },

        playShatter() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            [1650, 2350, 3100].forEach((f, i) => {
                const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(f, now + i * 0.02); osc.frequency.exponentialRampToValueAtTime(f * 0.45, now + 0.16);
                g.gain.setValueAtTime(0.16, now + i * 0.02); g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                osc.connect(g); g.connect(this.ctx.destination);
                osc.start(now + i * 0.02); osc.stop(now + 0.19);
            });
        },

        playPlace() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(340, now); osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
            g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.11);
        },

        playTick() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
            osc.type = 'square'; osc.frequency.setValueAtTime(980, now);
            g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.05);
        },

        playHatch() {
            if (this.muted || !this.ctx || !this.noiseBuf) return;
            const now = this.ctx.currentTime;
            for (let i = 0; i < 4; i++) {
                const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
                const flt = this.ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 2600 + i * 350;
                const g = this.ctx.createGain(); const t = now + i * 0.05;
                g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
                src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
                src.start(t); src.stop(t + 0.05);
            }
        },

        playPowerUp() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(140, now); osc.frequency.exponentialRampToValueAtTime(420, now + 0.25);
            g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.29);
        },

        playSpiderEat() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(220, now); osc.frequency.exponentialRampToValueAtTime(85, now + 0.08);
            g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); osc.stop(now + 0.1);
        },

        playSnap() {
            if (this.muted || !this.ctx || !this.noiseBuf) return;
            const now = this.ctx.currentTime;
            const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
            const flt = this.ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 1850; flt.Q.value = 2;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.45, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
            src.start(now); src.stop(now + 0.13);
        },

        playSqueak() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            [0, 0.12].forEach(off => {
                const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(2200, now + off);
                osc.frequency.exponentialRampToValueAtTime(3600, now + off + 0.05);
                osc.frequency.exponentialRampToValueAtTime(2400, now + off + 0.1);
                g.gain.setValueAtTime(0.14, now + off); g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.11);
                osc.connect(g); g.connect(this.ctx.destination);
                osc.start(now + off); osc.stop(now + off + 0.12);
            });
        },

        playBomb() {
            if (this.muted || !this.ctx || !this.noiseBuf) return;
            const now = this.ctx.currentTime;
            const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
            const flt = this.ctx.createBiquadFilter(); flt.type = 'lowpass';
            flt.frequency.setValueAtTime(1600, now); flt.frequency.exponentialRampToValueAtTime(190, now + 0.9);
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.36, now); g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
            src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
            src.start(now); src.stop(now + 1.05);
        },

        _canPlaySe(key, cdSec = 0.4) {
            if (this.muted || !this.ctx) return false;
            const now = this.ctx.currentTime;
            const prev = this.seLastPlayed[key] || -999;
            if (now - prev < cdSec) return false;
            this.seLastPlayed[key] = now;
            return true;
        },

        playSeKey(key) {
            if (!key) return;
            if (key === 'rare_spawn') this.playRareSpawn();
            else if (key === 'sr_spawn') this.playSrSpawn();
            else if (key === 'ssr_spawn') this.playSsrSpawn();
            else if (key === 'hiss_se') this.playHiss();
        },

        // R出現：軽やかな銀キラSE（0.42秒クールダウン）
        playRareSpawn() {
            if (!this._canPlaySe('rare_spawn', 0.42)) return;
            const now = this.ctx.currentTime;
            [987.77, 1479.98].forEach((f, i) => {
                const t = now + i * 0.055;
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(f, t);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(0.11, t + 0.01);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
                osc.connect(g); g.connect(this.ctx.destination);
                osc.start(t); osc.stop(t + 0.24);
            });
        },

        // SR出現：華やかな金色アルペジオSE（0.45秒クールダウン）
        playSrSpawn() {
            if (!this._canPlaySe('sr_spawn', 0.45)) return;
            const now = this.ctx.currentTime;
            [659.25, 880, 1174.66, 1760].forEach((f, i) => {
                const t = now + i * 0.055;
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = i < 2 ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(f, t);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(0.13, t + 0.012);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
                osc.connect(g); g.connect(this.ctx.destination);
                osc.start(t); osc.stop(t + 0.3);
            });
        },

        // SSR出現：豪華な虹ファンファーレSE（0.5秒クールダウン）
        playSsrSpawn() {
            if (!this._canPlaySe('ssr_spawn', 0.5)) return;
            const now = this.ctx.currentTime;
            [523.25, 659.25, 783.99, 1046.5, 1567.98, 2093.0].forEach((f, i) => {
                const t = now + i * 0.052;
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = i % 2 === 0 ? 'triangle' : 'sine';
                osc.frequency.setValueAtTime(f, t);
                g.gain.setValueAtTime(0.0001, t);
                g.gain.linearRampToValueAtTime(0.14, t + 0.012);
                g.gain.exponentialRampToValueAtTime(0.0008, t + (i >= 4 ? 0.48 : 0.3));
                osc.connect(g); g.connect(this.ctx.destination);
                osc.start(t); osc.stop(t + 0.52);
            });
        },

        // マダガスカル／ハロウィン用：「シューッ！」威嚇SE（0.38秒クールダウン）
        playHiss() {
            if (!this.noiseBuf || !this._canPlaySe('hiss_se', 0.38)) return;
            const now = this.ctx.currentTime;
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuf;
            const flt = this.ctx.createBiquadFilter();
            flt.type = 'bandpass';
            flt.Q.value = 2.4;
            flt.frequency.setValueAtTime(3200, now);
            flt.frequency.exponentialRampToValueAtTime(1750, now + 0.25);
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.001, now);
            g.gain.linearRampToValueAtTime(0.24, now + 0.035);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
            src.connect(flt); flt.connect(g); g.connect(this.ctx.destination);
            src.start(now); src.stop(now + 0.29);
        },

        playRare() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            [880, 1174.66, 1567.98, 2093].forEach((f, i) => {
                const osc = this.ctx.createOscillator(); const g = this.ctx.createGain();
                osc.type = 'sine'; osc.frequency.setValueAtTime(f, now + i * 0.055);
                g.gain.setValueAtTime(0.13, now + i * 0.055); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.22);
                osc.connect(g); g.connect(this.ctx.destination);
                osc.start(now + i * 0.055); osc.stop(now + i * 0.055 + 0.23);
            });
        },

        playDive() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const lfo = this.ctx.createOscillator();
            const lfoG = this.ctx.createGain(); const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(420, now); osc.frequency.exponentialRampToValueAtTime(105, now + 0.8);
            lfo.frequency.value = 34; lfoG.gain.value = 50;
            lfo.connect(lfoG); lfoG.connect(osc.frequency);
            g.gain.setValueAtTime(0.06, now); g.gain.linearRampToValueAtTime(0.28, now + 0.7);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); lfo.start(now); osc.stop(now + 0.86); lfo.stop(now + 0.86);
        },

        playDizzy() {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(); const lfo = this.ctx.createOscillator();
            const lfoG = this.ctx.createGain(); const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(520, now); osc.frequency.linearRampToValueAtTime(260, now + 1.6);
            lfo.frequency.value = 7.5; lfoG.gain.value = 85;
            lfo.connect(lfoG); lfoG.connect(osc.frequency);
            g.gain.setValueAtTime(0.2, now); g.gain.exponentialRampToValueAtTime(0.001, now + 1.7);
            osc.connect(g); g.connect(this.ctx.destination);
            osc.start(now); lfo.start(now); osc.stop(now + 1.75); lfo.stop(now + 1.75);
        }
    };

    return audio;
})();