// Synthesised sound for Tumbleworks: every effect is built with WebAudio
// oscillators and filtered noise, so the game ships no audio files at all.
// The context is created lazily on the first pointer press (browsers require a
// gesture) and every call is a safe no-op before that or while muted.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function noiseBuffer(seconds) {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /** A short filtered noise burst, the body of thumps and booms. */
  function burst({ duration, freq, gain, type = 'lowpass', sweepTo = null }) {
    if (!ensure() || muted) return;
    try {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(duration);
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(freq, t);
      if (sweepTo !== null) filter.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + duration);
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(gain, t);
      amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
      src.connect(filter);
      filter.connect(amp);
      amp.connect(master);
      src.start(t);
      src.stop(t + duration + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  /** A pitched blip that slides down, for clicks, thunks and chimes. */
  function blip({ from, to, duration, gain, type = 'sine', when = 0 }) {
    if (!ensure() || muted) return;
    try {
      const t = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(gain, t);
      amp.gain.exponentialRampToValueAtTime(0.001, t + duration);
      osc.connect(amp);
      amp.connect(master);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    ensure,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** A soft wooden thunk, louder for harder hits. */
    thump(strength = 1) {
      const s = Math.min(1, strength);
      burst({ duration: 0.09, freq: 320, gain: 0.12 + 0.25 * s });
      blip({ from: 160, to: 70, duration: 0.1, gain: 0.1 + 0.15 * s, type: 'triangle' });
    },
    /** A short strained creak when wood is about to give. */
    creak() {
      blip({ from: 220, to: 130, duration: 0.16, gain: 0.05, type: 'sawtooth' });
    },
    /** A deep boom with a long tail. */
    boom() {
      burst({ duration: 0.7, freq: 900, sweepTo: 60, gain: 0.55 });
      blip({ from: 120, to: 28, duration: 0.6, gain: 0.5 });
    },
    /** A bright two-note chime for winning a challenge. */
    chime() {
      blip({ from: 660, to: 660, duration: 0.35, gain: 0.16 });
      blip({ from: 990, to: 990, duration: 0.5, gain: 0.16, when: 0.14 });
    },
    /** A tiny tick for pinning a joint. */
    tick() {
      blip({ from: 880, to: 620, duration: 0.06, gain: 0.08, type: 'square' });
    },
  };
}
