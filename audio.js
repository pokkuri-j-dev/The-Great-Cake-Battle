(function (global) {
  "use strict";

  var ctx = null;
  var muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function vibe(ms) {
    try {
      if (!muted && navigator && typeof navigator.vibrate === "function") {
        navigator.vibrate(ms);
      }
    } catch (e) {}
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    var ac = ensureCtx();
    if (!ac) return;
    var now = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol || 0.12, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, delay) {
    var ac = ensureCtx();
    if (!ac) return;
    var now = ac.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    var src = ac.createBufferSource();
    src.buffer = buf;

    var filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(filterFreq || 1200, now);

    var gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(now);
  }

  global.GAME_AUDIO = {
    unlock: function () { ensureCtx(); },
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      if (!muted) {
        ensureCtx();
        tone(660, 880, 0.08, "sine", 0.08);
      }
      return muted;
    },
    playSelect: function () { tone(520, 680, 0.06, "triangle", 0.07); },
    playPlace: function () {
      tone(280, 440, 0.09, "triangle", 0.1);
      vibe(14);
    },
    playError: function () { tone(200, 140, 0.12, "square", 0.06); },
    playSlap: function () {
      noise(0.08, 0.18, 900);
      tone(190, 90, 0.07, "triangle", 0.12);
      vibe(16);
    },
    playClang: function () {
      tone(1200, 820, 0.12, "square", 0.08);
      tone(1850, 1400, 0.09, "sine", 0.06, 0.02);
    },
    playSpray: function () { noise(0.14, 0.1, 3200); },
    playFreeze: function () {
      tone(1600, 2400, 0.09, "sine", 0.07);
      noise(0.12, 0.08, 4500);
    },
    playShatter: function () {
      tone(2200, 900, 0.09, "triangle", 0.12);
      tone(2800, 1200, 0.1, "sine", 0.09, 0.02);
      noise(0.08, 0.1, 5200);
      vibe(18);
    },
    playSmoke: function () {
      noise(0.9, 0.2, 600);
      tone(180, 60, 0.55, "sawtooth", 0.1);
      vibe(60);
    },
    playEggCrack: function () {
      tone(440, 880, 0.1, "triangle", 0.12);
      tone(660, 1100, 0.12, "sine", 0.1, 0.05);
      vibe(22);
    },
    playEggWarn: function () { tone(880, 760, 0.05, "square", 0.035); },
    playHatch: function () {
      for (var i = 0; i < 4; i++) {
        noise(0.05, 0.09, 2000 + i * 350, i * 0.045);
      }
      tone(300, 180, 0.16, "sawtooth", 0.07);
      vibe(26);
    },
    playBuff: function () { tone(220, 440, 0.16, "sawtooth", 0.08); },
    playPoison: function () { tone(320, 220, 0.1, "sine", 0.06); },
    playTrapSnap: function () {
      noise(0.07, 0.28, 1600);
      tone(520, 110, 0.12, "square", 0.16);
      vibe(45);
    },
    playSpiderBite: function () { tone(260, 180, 0.07, "triangle", 0.06); },
    playSpiderLost: function () {
      tone(360, 110, 0.35, "sawtooth", 0.14);
      vibe(55);
    },
    playDobuWarn: function () {
      tone(820, 980, 0.11, "square", 0.09);
      tone(820, 980, 0.11, "square", 0.09, 0.18);
    },
    playCakeHurt: function () { tone(210, 120, 0.12, "sawtooth", 0.09); },
    playHeal: function () {
      tone(520, 780, 0.12, "sine", 0.09);
      tone(780, 1040, 0.16, "sine", 0.08, 0.08);
    },
    playWaveClear: function () {
      var notes = [523, 659, 784, 1046];
      for (var i = 0; i < notes.length; i++) {
        tone(notes[i], notes[i], 0.13, "triangle", 0.09, i * 0.09);
      }
    },
    playGameOver: function () {
      tone(320, 90, 0.6, "sawtooth", 0.15);
      tone(240, 60, 0.7, "triangle", 0.15, 0.15);
      vibe([60, 40, 90]);
    }
  };
})(window);