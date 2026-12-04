// Starlight Charter — audio: tiny WebAudio bleeps and sweeps, made in code.
// No audio files. The context is created on the first user gesture so the
// browser's autoplay rules stay happy; M or the mute button silences it.

export function createAudio() {
  return { ctx: null, muted: false };
}

function ensureContext(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio.ctx = new Ctor();
  } catch {
    return null;
  }
  return audio.ctx;
}

export function unlockAudio(audio) {
  const ctx = ensureContext(audio);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function blip(audio, freqStart, freqEnd, seconds, kind, gainValue) {
  if (audio.muted) return;
  const ctx = ensureContext(audio);
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export function playThrustTick(audio) {
  blip(audio, 90, 60, 0.08, 'sawtooth', 0.03);
}

export function playScanPing(audio) {
  blip(audio, 1180, 420, 0.55, 'sine', 0.09);
  window.setTimeout(() => blip(audio, 1560, 900, 0.4, 'sine', 0.06), 120);
}

export function playDiscoveryFanfare(audio) {
  blip(audio, 523, 523, 0.16, 'triangle', 0.1);
  window.setTimeout(() => blip(audio, 659, 659, 0.16, 'triangle', 0.1), 140);
  window.setTimeout(() => blip(audio, 784, 1046, 0.5, 'triangle', 0.11), 280);
}

export function playDockClunk(audio) {
  blip(audio, 220, 90, 0.18, 'square', 0.07);
}

export function playWarning(audio) {
  blip(audio, 320, 180, 0.25, 'square', 0.06);
}

export function playClick(audio) {
  blip(audio, 700, 500, 0.07, 'sine', 0.05);
}
