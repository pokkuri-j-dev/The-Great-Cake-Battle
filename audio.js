/**
 * おやつディフェンス！G軍団襲来 - Web Audio API 効果音＆チップチューンBGMエンジン
 * BGM: むすんでひらいて（ルソー原曲 / ハ長調 4/4拍子 A-B-A 12小節）
 */
window.OYATSU_AUDIO = (() => {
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

        // BGM管理状態
        bgmGain: null,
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
        // むすんでひらいて・アクションBGM制御
        // ==========================================
        startBgm() {
            this.init();
            if (!this.ctx) return;
            this.stopBgm();
            this.bgmPlaying = true;
            this.bgmPaused = false;
            this.bgmStep = 0;
            this.bgmLoopCount = 0;
            this.bgmIntensity = 0;
            this.bgmNextTime = this.ctx.currentTime + 0.1;
            if (this.bgmGain) {
                this.bgmGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.05);
            }
            this.bgmTimerId = setInterval(() => this._tickBgm(), 35);
        },

        stopBgm() {
            this.bgmPlaying = false;
            this.bgmPaused = false;
            if (this.bgmTimerId !== null) {
                clearInterval(this.bgmTimerId);
                this.bgmTimerId = null;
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
            if (this.bgmPaused) {
                this.bgmNextTime = now + 0.08;
                return;
            }
            if (this.bgmNextTime < now - 0.25) {
                this.bgmNextTime = now + 0.06;
            }
            while (this.bgmNextTime < now + 0.16) {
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