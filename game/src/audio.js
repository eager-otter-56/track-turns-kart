// Procedural Web Audio sound effects (zero external audio files, safely gated for headless browsers).

export function createAudioEngine() {
  let ctx = null;
  let unlocked = false;

  const ensure = () => {
    if (unlocked && ctx) return ctx;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = ctx || new AudioCtx();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      unlocked = true;
      return ctx;
    } catch {
      return null;
    }
  };

  const tone = (freq, endFreq, duration, type = 'triangle', gainPeak = 0.08) => {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  };

  return {
    unlock: ensure,
    playPickup() {
      tone(520, 880, 0.14, 'triangle', 0.08);
      setTimeout(() => tone(780, 1120, 0.12, 'sine', 0.06), 60);
    },
    playBoost() {
      tone(190, 620, 0.28, 'sawtooth', 0.065);
    },
    playHit() {
      tone(180, 52, 0.26, 'square', 0.09);
    },
    playCrane() {
      tone(110, 74, 0.42, 'sawtooth', 0.07);
      setTimeout(() => tone(310, 290, 0.18, 'square', 0.045), 140);
    },
    playLap() {
      tone(440, 660, 0.16, 'triangle', 0.07);
      setTimeout(() => tone(660, 880, 0.22, 'triangle', 0.08), 110);
    },
    playFinish() {
      [523, 659, 784, 1046].forEach((f, idx) => {
        setTimeout(() => tone(f, f * 1.02, 0.25, 'triangle', 0.08), idx * 90);
      });
    },
  };
}
