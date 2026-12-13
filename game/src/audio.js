// Tiny sounds, all synthesized with WebAudio — no audio files, no network.
// The context only starts after the first user gesture; every call is guarded.
export function makeSfx() {
  let ctx = null;
  function audio() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type, gain, when = 0) {
    const ac = audio();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, ac.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + when + dur);
      osc.connect(g).connect(ac.destination);
      osc.start(ac.currentTime + when);
      osc.stop(ac.currentTime + when + dur);
    } catch {
      // Sound is garnish; a silent game is still a game.
    }
  }
  return {
    blip() { tone(660, 0.08, 'sine', 0.08); },
    cast() { tone(300, 0.18, 'sine', 0.08); tone(520, 0.12, 'sine', 0.06, 0.12); },
    hook() { tone(880, 0.1, 'square', 0.07); tone(1174, 0.14, 'square', 0.07, 0.09); },
    buy() { tone(523, 0.1, 'sine', 0.09); tone(659, 0.1, 'sine', 0.09, 0.09); tone(784, 0.16, 'sine', 0.09, 0.18); },
    deny() { tone(180, 0.16, 'sawtooth', 0.05); },
    catch() { tone(523, 0.12, 'sine', 0.09); tone(659, 0.12, 'sine', 0.09, 0.1); tone(784, 0.12, 'sine', 0.09, 0.2); tone(1046, 0.2, 'sine', 0.09, 0.3); },
  };
}
