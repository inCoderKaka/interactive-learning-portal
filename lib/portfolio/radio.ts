// The tune on the radio in the Room design: a few slow chords made up here and played with the browser's own sound, so there
// is nothing to download and nobody's recording in it. It starts only when a visitor switches the radio on.
const CHORDS = [[220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [261.63, 329.63, 392, 493.88], [196, 246.94, 293.66, 349.23]], TUNE = [659.25, 0, 587.33, 523.25, 0, 440, 0, 0, 523.25, 0, 440, 392, 0, 440, 0, 0, 783.99, 0, 659.25, 587.33, 0, 523.25, 0, 0, 587.33, 0, 493.88, 440, 0, 392, 0, 0];
export function radio(): { stop(): void } | null {
  try {
    const a = new AudioContext(), out = a.createGain(), soft = a.createBiquadFilter(), beat = 60 / 72; out.gain.value = 0.16; soft.type = "lowpass"; soft.frequency.value = 1700; soft.connect(out).connect(a.destination); let step = 0, next = a.currentTime + 0.08;
    const note = (f: number, t: number, long: number, loud: number, type: OscillatorType) => { const o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(soft); o.start(t); o.stop(t + long + 0.05); };
    const ahead = () => { while (next < a.currentTime + 0.5) { const bar = Math.floor(step / 8) % 4; if (step % 8 === 0) CHORDS[bar].forEach((f, i) => note(f, next + i * 0.035, beat * 3.9, 0.16, "triangle")); if (step % 8 === 0 || step % 8 === 5) note(CHORDS[bar][0] / 2, next, beat * 1.6, 0.34, "sine"); const m = TUNE[step % TUNE.length]; if (m) note(m, next, beat * 1.3, 0.12, "triangle"); step++; next += step % 2 ? beat * 0.56 : beat * 0.44; } };
    ahead(); const id = setInterval(ahead, 150); return { stop() { clearInterval(id); out.gain.setTargetAtTime(0, a.currentTime, 0.08); setTimeout(() => void a.close(), 400); } };
  } catch { return null; }
}
