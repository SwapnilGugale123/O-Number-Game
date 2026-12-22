// Sounds, made in the browser (no downloaded files). The tones come from the approved design.
let ctx: AudioContext | null = null;
let on = true;

export function setSound(v: boolean): void { on = v; }
export function soundOn(): boolean { return on; }

/** iPhone and iPad allow sound only after a tap: call this from the first tap. */
export function unlockAudio(): void {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    // A silent buffer wakes up iOS.
    if (ctx) {
      const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
      s.buffer = b; s.connect(ctx.destination); s.start(0);
    }
  } catch { /* no sound: the game still works */ }
}

/** One tone: frequency, length (s), wave, volume, delay (s), glide to frequency. */
export function tone(f: number, d: number, type: OscillatorType = 'sine', vol = 0.2, at = 0, to?: number): void {
  if (!on || !ctx) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + d + 0.02);
  } catch { /* ignore */ }
}

function noise(d: number, vol: number, at = 0, freq = 1800): void {
  if (!on || !ctx) return;
  try {
    const len = Math.floor(ctx.sampleRate * d), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'bandpass'; f.frequency.value = freq;
    g.gain.value = vol;
    s.buffer = buf; s.connect(f); f.connect(g); g.connect(ctx.destination);
    s.start(ctx.currentTime + at);
  } catch { /* ignore */ }
}

export const sfx = {
  tap: () => tone(520, 0.1, 'triangle', 0.18),
  go: () => { tone(660, 0.12, 'triangle', 0.18); tone(880, 0.14, 'triangle', 0.16, 0.1); },
  /** A tile joins the line; each one higher (lower when counting down). */
  tick: (len: number, down: boolean) => tone(440 * Math.pow(2, ((len - 1) * (down ? -2 : 2)) / 12), 0.09, 'triangle', 0.18),
  /** Numbers light up one by one. */
  light: (k: number, down: boolean) => tone(523 * Math.pow(2, (k * 2 * (down ? -1 : 1)) / 12), 0.2, 'triangle', 0.2),
  burst: (k: number) => { tone(520 + k * 130, 0.14, 'triangle', 0.14, k * 0.05, 260); noise(0.12, 0.08, k * 0.05, 2400); },
  point: () => tone(880, 0.12, 'triangle', 0.18),
  /** The soft honk for a mistake. */
  honk: () => tone(220, 0.2, 'sine', 0.16, 0, 170),
  /** His car's horn. */
  horn: () => { tone(392, 0.16, 'triangle', 0.2); tone(494, 0.2, 'triangle', 0.2, 0.18); },
  hornTune: () => [392, 494, 587, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.2, i * 0.15)),
  engine: () => { tone(90, 0.9, 'sawtooth', 0.06, 0, 260); tone(140, 0.9, 'triangle', 0.12, 0, 480); },
  crossTen: () => { tone(1046, 0.3, 'triangle', 0.16, 0.1); tone(1318, 0.4, 'triangle', 0.16, 0.22); },
  gem: () => [1318, 1568, 2093].forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, 0.15 + i * 0.08)),
  /** Ten loose sticks snap into a bundle. */
  snap: () => { noise(0.06, 0.25, 0, 3000); tone(1200, 0.08, 'square', 0.06, 0.02, 600); },
  whoosh: () => noise(0.35, 0.06, 0, 900),
  bomb: () => { tone(180, 0.45, 'triangle', 0.3, 0, 50); noise(0.4, 0.2, 0, 400); },
  fuse: () => noise(0.25, 0.05, 0, 5000),
  slide: () => tone(500, 0.12, 'triangle', 0.18, 0, 640),
  slideBack: () => tone(240, 0.18, 'sine', 0.14, 0, 180),
  fall: () => tone(330, 0.12, 'sine', 0.16, 0.3, 220),
  pickCard: () => tone(440, 0.09, 'triangle', 0.18),
  dropCard: () => tone(600, 0.08, 'triangle', 0.2),
  join: () => tone(500, 0.2, 'triangle', 0.16, 0, 760),
  flip: () => tone(700, 0.5, 'triangle', 0.14, 0.1, 1200),
  flyPiece: () => tone(420, 0.6, 'sine', 0.14, 0, 900),
  place: () => { tone(880, 0.14, 'triangle', 0.22); tone(1175, 0.2, 'triangle', 0.18, 0.1); },
  /** Stars slam down, each louder than the last. */
  star: (k: number) => tone([523, 659, 784][k] ?? 784, 0.35, 'triangle', 0.16 + k * 0.06),
  winTune: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.18, i * 0.14)),
  reveal: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, i * 0.09)),
  scratch: () => tone(1500 + Math.random() * 900, 0.05, 'triangle', 0.05),
  nope: () => tone(300, 0.12, 'sine', 0.14),
  lockBreak: () => { noise(0.1, 0.2, 0, 2500); tone(880, 0.2, 'triangle', 0.15, 0.08, 1320); },
};

export function buzz(ms = 8): void {
  try { navigator.vibrate?.(ms); } catch { /* ignore */ }
}
