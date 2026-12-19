// Procedural WebAudio: engine hum, wind, ring chime, drop thump, alarm.
// No audio files, no network. Starts on first user gesture.
export class GameAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    const ctx = this.ctx = new AudioContext();
    this.master = ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(ctx.destination);
    this.engineOsc = ctx.createOscillator(); this.engineOsc.type = 'sawtooth';
    this.engineFilter = ctx.createBiquadFilter(); this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.windSrc = ctx.createBufferSource(); this.windSrc.buffer = noise; this.windSrc.loop = true;
    this.windFilter = ctx.createBiquadFilter(); this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 700;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
    this.windSrc.connect(this.windFilter).connect(this.windGain).connect(this.master);
    this.windSrc.start();
  }
  update(throttle, speed, rain, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(52 + throttle * 88, t, 0.08);
    this.engineGain.gain.setTargetAtTime(flying && !this.muted ? 0.045 + throttle * 0.05 : 0, t, 0.1);
    this.windGain.gain.setTargetAtTime(flying && !this.muted ? Math.min(0.14, speed / 900 + rain * 0.06) : 0, t, 0.15);
  }
  tone(freq, dur = 0.18, type = 'sine', gain = 0.16, slide = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(g).connect(this.master); osc.start(); osc.stop(ctx.currentTime + dur + 0.02);
  }
  ring(combo = 1) { this.tone(660 + combo * 90, 0.22, 'sine', 0.18); this.tone(990 + combo * 90, 0.3, 'sine', 0.1); }
  drop() { this.tone(220, 0.28, 'triangle', 0.2, -140); }
  feat() { [523, 659, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.2, 'triangle', 0.14), i * 80)); }
  alarm() { this.tone(880, 0.14, 'square', 0.05); }
  thump() { this.tone(72, 0.35, 'sine', 0.3, -30); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
