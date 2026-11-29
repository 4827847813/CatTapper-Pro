let ctx: AudioContext | null = null;
let musicOn = false;
let timer = 0;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function unlockAudio() {
  context();
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, slide = 0) {
  const audio = context();
  if (!audio) return;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audio.currentTime);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), audio.currentTime + dur);
  amp.gain.setValueAtTime(gain, audio.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + dur + 0.02);
}

export const sfx = {
  tap(crit = false) {
    tone(crit ? 620 : 280 + Math.random() * 40, crit ? 0.16 : 0.05, "triangle", crit ? 0.08 : 0.04, crit ? 180 : 40);
  },
  coin() {
    tone(520, 0.12, "sine", 0.05, 200);
  },
  merge() {
    tone(180, 0.18, "sine", 0.06, 220);
  },
  deny() {
    tone(140, 0.08, "square", 0.03, -40);
  },
};

export function setMusic(on: boolean) {
  musicOn = on;
  if (!on) {
    window.clearInterval(timer);
    timer = 0;
    return;
  }
  if (timer) return;
  const notes = [196, 220, 247, 262, 294, 247, 220, 196];
  let i = 0;
  timer = window.setInterval(() => {
    if (!musicOn) return;
    tone(notes[i % notes.length], 0.35, "sine", 0.015);
    i += 1;
  }, 700);
}
