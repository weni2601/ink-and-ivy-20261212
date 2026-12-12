// Synthesised sound: no audio files, just oscillators and filtered noise.
// The context is created on the first key press or click, as browsers ask.

export function createSound() {
  let ctx = null;
  let master = null;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, seconds, type = 'sine', volume = 0.2, slideTo = null, delay = 0) {
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function noiseBurst(seconds, filterFreq, volume = 0.15, delay = 0) {
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  }

  return {
    unlock() {
      ensureContext();
    },
    step() {
      // A soft shoe on stone, pitch wandering a little.
      noiseBurst(0.07, 700 + Math.random() * 500, 0.05);
    },
    bump() {
      tone(96, 0.12, 'triangle', 0.16, 64);
      noiseBurst(0.08, 300, 0.08);
    },
    locked() {
      tone(210, 0.1, 'square', 0.05);
      tone(168, 0.14, 'square', 0.05, null, 0.09);
      noiseBurst(0.12, 2400, 0.05, 0.02);
    },
    gate() {
      // Ivy and old hinges: a slow creak up, then a wooden settle.
      tone(82, 0.55, 'sawtooth', 0.05, 147);
      noiseBurst(0.5, 900, 0.05);
      tone(196, 0.25, 'triangle', 0.1, null, 0.45);
    },
    key() {
      tone(1318, 0.16, 'sine', 0.14);
      tone(1760, 0.24, 'sine', 0.12, null, 0.08);
      noiseBurst(0.06, 5200, 0.05);
    },
    flask() {
      tone(523, 0.18, 'sine', 0.12, 784);
      tone(1046, 0.22, 'sine', 0.08, null, 0.1);
    },
    thorn() {
      tone(880, 0.16, 'sawtooth', 0.07, 330);
      noiseBurst(0.14, 3400, 0.09);
    },
    chalk() {
      noiseBurst(0.12, 1800, 0.07);
    },
    compass() {
      tone(1568, 0.5, 'sine', 0.08, 2093);
      tone(784, 0.5, 'sine', 0.05, 1046, 0.05);
    },
    finish() {
      const notes = [523, 659, 784, 1046, 1318];
      notes.forEach((freq, i) => tone(freq, 0.55, 'triangle', 0.13, null, i * 0.11));
      noiseBurst(0.7, 6000, 0.03, 0.2);
    },
    fail() {
      tone(392, 0.7, 'triangle', 0.12, 196);
      tone(262, 0.9, 'sine', 0.1, 131, 0.25);
    },
  };
}
