// The voice: the browser's built-in speech, Indian English when available.
// If speech is missing the game still makes sense: every instruction is also a picture.
import { numberWords } from '../logic/numbers';

let voice: SpeechSynthesisVoice | null = null;
let on = true;

export function setVoice(v: boolean): void { on = v; if (!v) stop(); }

function pickVoice(): void {
  try {
    const all = speechSynthesis.getVoices();
    voice = all.find((v) => v.lang === 'en-IN') ?? all.find((v) => v.lang.startsWith('en-IN')) ?? all.find((v) => v.lang.startsWith('en-GB')) ?? all.find((v) => v.lang.startsWith('en')) ?? null;
  } catch { voice = null; }
}

export function initSpeech(): void {
  try {
    pickVoice();
    speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
  } catch { /* no speech */ }
}

export function say(text: string): void {
  if (!on) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? 'en-IN';
    u.rate = 0.92;
    u.pitch = 1.1;
    speechSynthesis.speak(u);
  } catch { /* no speech */ }
}

export function stop(): void {
  try { speechSynthesis.cancel(); } catch { /* ignore */ }
}

/** "fifty-eight, fifty-nine, sixty" */
export function sayNumbers(values: readonly number[]): void {
  say(values.map(numberWords).join(', '));
}
