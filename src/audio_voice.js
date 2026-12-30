/* =========================================================
   Farm to Fork 3D — Synthesized Web Audio SFX & Voice Narrator
   Zero external audio assets required — works offline on smartboards!
   ========================================================= */
(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.voiceEnabled = true;
      this.lastText = '';
    }

    unlock() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      } catch (e) {}
    }

    _tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (e) {}
    }

    _noise(dur, freq = 800, vol = 0.06, delay = 0) {
      if (!this.sfxEnabled) return;
      this.unlock();
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = freq;
        filter.Q.value = 1.2;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        src.start(now);
      } catch (e) {}
    }

    play(name) {
      if (!this.sfxEnabled) return;
      switch (name) {
        case 'click':
          this._tone(560, 0.06, 'triangle', 0.09, 720);
          break;
        case 'plough':
          this._noise(0.16, 260, 0.09);
          this._tone(95, 0.14, 'sawtooth', 0.05, 68);
          break;
        case 'sow':
          this._tone(680, 0.07, 'sine', 0.08, 940);
          this._tone(880, 0.07, 'sine', 0.07, 1120, 0.05);
          break;
        case 'manure':
          this._noise(0.13, 420, 0.07);
          this._tone(240, 0.11, 'triangle', 0.08, 390, 0.03);
          break;
        case 'water':
          this._noise(0.22, 1650, 0.05);
          this._tone(520, 0.09, 'sine', 0.07, 860, 0.02);
          break;
        case 'weed':
          this._tone(280, 0.08, 'triangle', 0.1, 620);
          this._noise(0.08, 1200, 0.05);
          break;
        case 'spray':
          this._noise(0.24, 2800, 0.055);
          break;
        case 'harvest':
          this._noise(0.16, 2100, 0.065);
          this._tone(480, 0.09, 'triangle', 0.08, 720, 0.04);
          break;
        case 'store':
          this._tone(330, 0.09, 'triangle', 0.1, 440);
          this._tone(550, 0.12, 'sine', 0.09, 660, 0.07);
          break;
        case 'correct':
          this._tone(523, 0.11, 'triangle', 0.13);
          this._tone(659, 0.12, 'triangle', 0.13, null, 0.08);
          this._tone(784, 0.22, 'triangle', 0.15, null, 0.16);
          break;
        case 'wrong':
          this._tone(260, 0.14, 'sawtooth', 0.07, 190);
          this._tone(200, 0.18, 'sawtooth', 0.07, 155, 0.1);
          break;
        case 'fanfare':
          [523, 659, 784, 1046, 784, 1046].forEach((f, idx) => {
            this._tone(f, idx === 5 ? 0.55 : 0.16, 'triangle', 0.15, null, idx * 0.11);
          });
          break;
      }
    }

    speak(text, force = false) {
      if (!text) return;
      this.lastText = text;
      if (!this.voiceEnabled && !force) return;
      if (!('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 0.96;
        u.pitch = 1.08;
        u.volume = 0.95;
        u.lang = 'en-IN';
        const voices = window.speechSynthesis.getVoices() || [];
        const pick = voices.find((v) => /en-IN/i.test(v.lang))
          || voices.find((v) => /en-GB|en-US|en/i.test(v.lang) && /female|google|samantha|natural/i.test(v.name))
          || voices.find((v) => /en/i.test(v.lang));
        if (pick) u.voice = pick;
        window.speechSynthesis.speak(u);
      } catch (e) {}
    }

    stopSpeech() {
      try {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      } catch (e) {}
    }
  }

  global.SoundEngine = SoundEngine;
})(window);
