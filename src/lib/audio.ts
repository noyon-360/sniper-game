/**
 * Placeholder sound effects synthesised with Web Audio (no asset files).
 * A real volume setting arrives with the settings menu; until then a fixed
 * master gain keeps it modest.
 */
let ctx: AudioContext | null = null;
const MASTER_GAIN = 0.35;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Short filtered noise burst; suppressed shots are quieter and duller. */
export function playShot(suppressed: boolean): void {
  const ac = audio();
  if (!ac) return;
  const duration = suppressed ? 0.18 : 0.45;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * duration), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    const env = Math.exp((-i / data.length) * (suppressed ? 9 : 6));
    data[i] = (Math.random() * 2 - 1) * env;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = suppressed ? 900 : 3200;
  const gain = ac.createGain();
  gain.gain.value = MASTER_GAIN * (suppressed ? 0.45 : 1);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}
