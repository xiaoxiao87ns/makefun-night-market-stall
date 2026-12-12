// Synthesized sound with Web Audio: no audio files. A gentle pentatonic pluck loop over a
// soft pad plays as music; sizzle, bells, coins and jingles are short generated effects.
// Music and SFX have separate toggles; the M key flips both (handled by the shell).

const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

export function createAudio() {
  let ctx = null;
  let musicGain = null;
  let sfxGain = null;
  let musicOn = true;
  let sfxOn = true;
  let bgmTimer = null;
  let step = 0;

  function ensure() {
    if (ctx) return true;
    const AC = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
    if (!AC) return false;
    ctx = new AC();
    musicGain = ctx.createGain(); musicGain.gain.value = 0.5; musicGain.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.9; sfxGain.connect(ctx.destination);
    return true;
  }

  function tone(freq, t0, dur, type, vol, dest, glideTo) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(dest || sfxGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noise(t0, dur, vol, freq) {
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(g); g.connect(sfxGain);
    src.start(t0);
  }

  function pluck(freq, t0) {
    tone(freq, t0, 0.55, 'triangle', 0.16, musicGain);
    tone(freq * 2, t0, 0.18, 'sine', 0.05, musicGain);
  }

  function padChord(root, t0) {
    for (const mult of [1, 1.5, 2]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = root * mult;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.035, t0 + 0.8);
      g.gain.linearRampToValueAtTime(0.0001, t0 + 3.4);
      osc.connect(g); g.connect(musicGain);
      osc.start(t0); osc.stop(t0 + 3.5);
    }
  }

  function scheduleBgm() {
    if (!ctx || !musicOn) return;
    const now = ctx.currentTime + 0.05;
    // A slow wandering pentatonic melody, one note per beat, pad chord every 8 beats.
    const melody = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 5, 4, 2, 1, 2];
    const idx = melody[step % melody.length];
    pluck(PENTA[idx] * 2, now);
    if (step % 8 === 0) padChord(130.81, now);
    if (step % 8 === 4) padChord(98.0, now);
    step += 1;
  }

  function startBgm() {
    if (bgmTimer || !ctx) return;
    bgmTimer = setInterval(scheduleBgm, 420);
  }

  function sfx(name) {
    if (!sfxOn || !ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime + 0.02;
    switch (name) {
      case 'pot': tone(220, t, 0.12, 'sine', 0.18, sfxGain, 160); break;
      case 'pot-out': tone(180, t, 0.1, 'sine', 0.14, sfxGain, 260); break;
      case 'sizzle': noise(t, 0.5, 0.25, 3200); noise(t + 0.05, 0.35, 0.18, 5200); break;
      case 'cook-good': noise(t, 0.45, 0.22, 3000); tone(659, t + 0.05, 0.3, 'triangle', 0.2); tone(880, t + 0.18, 0.35, 'triangle', 0.18); break;
      case 'cook-mess': noise(t, 0.5, 0.2, 900); tone(140, t, 0.35, 'sawtooth', 0.08, sfxGain, 80); break;
      case 'serve': tone(523, t, 0.18, 'triangle', 0.2); tone(784, t + 0.07, 0.22, 'triangle', 0.16); break;
      case 'coin': tone(1568, t, 0.12, 'square', 0.07); tone(2093, t + 0.06, 0.2, 'square', 0.06); break;
      case 'callout': tone(1175, t, 0.25, 'sine', 0.22); tone(1175, t + 0.18, 0.25, 'sine', 0.18); break;
      case 'haggle': tone(880, t, 0.15, 'triangle', 0.18); tone(1175, t + 0.1, 0.25, 'triangle', 0.18); break;
      case 'angry': tone(196, t, 0.3, 'sawtooth', 0.1, sfxGain, 130); break;
      case 'error': tone(160, t, 0.15, 'square', 0.08); break;
      case 'turn': noise(t, 0.12, 0.08, 1800); break;
      case 'market': [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.09, 0.3, 'triangle', 0.16)); break;
      case 'market-buy': tone(784, t, 0.2, 'triangle', 0.2); tone(1047, t + 0.1, 0.3, 'triangle', 0.18); break;
      case 'battle-win': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.1, 0.4, 'triangle', 0.18)); break;
      case 'battle-lose': [392, 330, 262].forEach((f, i) => tone(f, t + i * 0.14, 0.4, 'triangle', 0.14)); break;
      case 'boss-fail': tone(98, t, 0.8, 'sawtooth', 0.12, sfxGain, 49); break;
      case 'event': tone(440, t, 0.3, 'sine', 0.15); break;
      case 'event-done': tone(659, t, 0.25, 'triangle', 0.16); break;
      case 'rest': tone(587, t, 0.35, 'sine', 0.16); tone(880, t + 0.12, 0.4, 'sine', 0.12); break;
      case 'start': tone(523, t, 0.25, 'triangle', 0.18); tone(784, t + 0.12, 0.35, 'triangle', 0.16); break;
      case 'watch': [440, 554, 659].forEach((f, i) => tone(f, t + i * 0.11, 0.4, 'triangle', 0.16)); break;
      case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.13, 0.5, 'triangle', 0.18)); break;
      case 'lose': [392, 349, 311, 262].forEach((f, i) => tone(f, t + i * 0.18, 0.55, 'triangle', 0.15)); break;
      default: break;
    }
  }

  return {
    sfx,
    unlock() { if (ensure()) { if (ctx.state === 'suspended') ctx.resume(); startBgm(); } },
    setMusic(on) {
      musicOn = on;
      if (musicGain) musicGain.gain.value = on ? 0.5 : 0;
      if (on) { ensure(); startBgm(); }
    },
    setSfx(on) { sfxOn = on; if (sfxGain) sfxGain.gain.value = on ? 0.9 : 0; },
    get musicOn() { return musicOn; },
    get sfxOn() { return sfxOn; },
  };
}
