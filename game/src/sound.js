// Synthesised sound effects with the Web Audio API: no audio files, no
// network. Everything is created on first use, after a user gesture, and
// every call is a no-op when audio is unavailable.
export function createSound() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(freq, dur, type, slideTo, vol) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ac.currentTime + dur);
    gain.gain.setValueAtTime(vol ?? 0.5, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  }

  function noise(dur, filterFreq, vol) {
    const ac = ensure();
    if (!ac) return;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ac.createGain();
    gain.gain.value = vol ?? 0.5;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
  }

  return {
    unlock() { ensure(); },
    jab() { tone(180, 0.07, 'square', 90, 0.4); noise(0.05, 1200, 0.3); },
    kick() { tone(120, 0.12, 'square', 55, 0.55); noise(0.09, 900, 0.45); },
    block() { tone(320, 0.05, 'triangle', 240, 0.35); },
    special() { tone(220, 0.35, 'sawtooth', 880, 0.4); noise(0.25, 2400, 0.25); },
    clash() { noise(0.18, 3000, 0.5); tone(90, 0.2, 'square', 45, 0.5); },
    ko() { tone(70, 0.7, 'sawtooth', 30, 0.7); noise(0.5, 500, 0.6); },
    bell() { tone(880, 0.5, 'sine', 880, 0.5); tone(1320, 0.4, 'sine', 1320, 0.25); },
    click() { tone(660, 0.05, 'sine', 660, 0.3); },
  };
}
