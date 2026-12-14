// Synthesised sound for Ashen Banner Tactics: selection ticks, marching
// steps, steel hits, criticals, healing chimes and phase horns, all from
// WebAudio oscillators. No audio files.

export class BannerAudio {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  ensureStarted() {
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.context = new AudioCtor();
    }
    if (this.context && this.context.state === 'suspended') this.context.resume();
  }

  tone(freq, seconds, type = 'sine', gain = 0.11, slideTo = null, delay = 0) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const amp = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    amp.gain.setValueAtTime(gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(amp).connect(this.context.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  play(event) {
    if (event === 'select') this.tone(740, 0.07, 'triangle', 0.06);
    else if (event === 'move') this.tone(180, 0.12, 'sine', 0.07, 120);
    else if (event === 'hit') this.tone(240, 0.16, 'sawtooth', 0.09, 90);
    else if (event === 'crit') { this.tone(880, 0.2, 'square', 0.07, 440); this.tone(1320, 0.24, 'triangle', 0.08, null, 0.05); }
    else if (event === 'miss') this.tone(620, 0.16, 'sine', 0.05, 980);
    else if (event === 'fall') this.tone(320, 0.45, 'triangle', 0.1, 80);
    else if (event === 'heal') [659, 880, 1174].forEach((f, i) => this.tone(f, 0.2, 'sine', 0.07, null, i * 0.08));
    else if (event === 'enemy-phase') { this.tone(196, 0.3, 'sawtooth', 0.06); this.tone(185, 0.36, 'sawtooth', 0.06, null, 0.18); }
    else if (event === 'player-phase') { this.tone(392, 0.22, 'triangle', 0.08); this.tone(523, 0.3, 'triangle', 0.08, null, 0.14); }
    else if (event === 'victory') [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.32, 'triangle', 0.1, null, i * 0.13));
    else if (event === 'defeat') [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.36, 'triangle', 0.09, null, i * 0.17));
  }
}
