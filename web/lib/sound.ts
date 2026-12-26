// Tiny sound effects made with the Web Audio API: no audio files to load.
// Browsers only allow sound after a click or key press, which is when these play.

let ctx: AudioContext | null = null;

function tone(freq: number, start: number, length: number, type: OscillatorType = "sine", volume = 0.18) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ctx.currentTime + start;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export type SoundKind = "task" | "milestone" | "level" | "daily" | "tick" | "undo";

export function playSound(kind: SoundKind) {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    return;
  }
  switch (kind) {
    case "tick":
      tone(880, 0, 0.04, "square", 0.05);
      break;
    case "task": // bright two-note "ding"
      tone(880, 0, 0.12, "triangle");
      tone(1320, 0.08, 0.22, "triangle");
      break;
    case "undo":
      tone(500, 0, 0.12, "sine", 0.1);
      break;
    case "milestone":
    case "daily": // rising arpeggio
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.3, "triangle"));
      break;
    case "level": // fanfare
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.08, 0.35, "square", 0.08));
      tone(1568, 0.45, 0.6, "triangle", 0.2);
      break;
  }
}
