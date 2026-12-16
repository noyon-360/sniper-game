/**
 * Placeholder sound effects synthesised with Web Audio (no asset files).
 * `volume` (0–1) comes from the player's settings.
 */
let ctx: AudioContext | null = null;
const MASTER_GAIN = 0.5;

function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Short filtered noise burst; suppressed shots are quieter and duller. */
export function playShot(suppressed: boolean, volume: number): void {
  if (volume <= 0) return;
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
  gain.gain.value = MASTER_GAIN * volume * (suppressed ? 0.45 : 1);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

/* ---------- Ambience: wind loop + heartbeat (placeholders) ---------- */

interface Ambience {
  windGain: GainNode;
  windFilter: BiquadFilterNode;
  windSrc: AudioBufferSourceNode;
  nextBeat: number;
}
let amb: Ambience | null = null;

/** Seconds of looping pink-ish noise; long enough that the loop point is inaudible. */
const WIND_LOOP_S = 4;
/** Wind speed (m/s) at which the loop reaches full level. */
const WIND_FULL_MPS = 8;
const WIND_LEVEL = 0.12;
/** The heartbeat is only heard once the pulse is raised above resting. */
const HEART_AUDIBLE_BPM = 80;
const HEART_LEVEL = 0.5;

function createAmbience(ac: AudioContext): Ambience {
  const buffer = ac.createBuffer(1, ac.sampleRate * WIND_LOOP_S, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    // Leaky integration of white noise gives a soft, rumbly wind.
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const windSrc = ac.createBufferSource();
  windSrc.buffer = buffer;
  windSrc.loop = true;
  const windFilter = ac.createBiquadFilter();
  windFilter.type = "bandpass";
  windFilter.Q.value = 0.6;
  const windGain = ac.createGain();
  windGain.gain.value = 0;
  windSrc.connect(windFilter).connect(windGain).connect(ac.destination);
  windSrc.start();
  return { windGain, windFilter, windSrc, nextBeat: ac.currentTime };
}

/** Low "lub-dub" thump scheduled at `at` (AudioContext time). */
function heartbeat(ac: AudioContext, at: number, level: number): void {
  for (const [offset, amp] of [
    [0, 1],
    [0.16, 0.6],
  ] as const) {
    const osc = ac.createOscillator();
    osc.frequency.setValueAtTime(58, at + offset);
    osc.frequency.exponentialRampToValueAtTime(38, at + offset + 0.12);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at + offset);
    g.gain.exponentialRampToValueAtTime(level * amp, at + offset + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, at + offset + 0.14);
    osc.connect(g).connect(ac.destination);
    osc.start(at + offset);
    osc.stop(at + offset + 0.16);
  }
}

export interface AmbienceInput {
  running: boolean;
  windMps: number;
  heartBpm: number;
  volume: number;
}

/**
 * Called at HUD rate from the mission loop. Starts lazily (the first call
 * comes after the pointer-lock click, which satisfies autoplay rules).
 */
export function updateAmbience({ running, windMps, heartBpm, volume }: AmbienceInput): void {
  if (!running || volume <= 0) {
    if (amb && ctx) amb.windGain.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    return;
  }
  const ac = audio();
  if (!ac) return;
  amb ??= createAmbience(ac);
  const strength = Math.min(1, windMps / WIND_FULL_MPS);
  amb.windGain.gain.setTargetAtTime(
    MASTER_GAIN * volume * WIND_LEVEL * (0.25 + strength),
    ac.currentTime,
    0.4,
  );
  amb.windFilter.frequency.setTargetAtTime(300 + strength * 700, ac.currentTime, 0.4);

  const loud = Math.min(1, Math.max(0, (heartBpm - HEART_AUDIBLE_BPM) / 40));
  // Keep at most one beat scheduled ahead; HUD ticks are ~67 ms apart.
  if (amb.nextBeat < ac.currentTime) amb.nextBeat = ac.currentTime + 0.05;
  if (amb.nextBeat < ac.currentTime + 0.1) {
    if (loud > 0) heartbeat(ac, amb.nextBeat, MASTER_GAIN * volume * HEART_LEVEL * loud);
    amb.nextBeat += 60 / Math.max(40, heartBpm);
  }
}

/** Silences and releases the ambience (leaving the mission). */
export function stopAmbience(): void {
  if (!amb) return;
  amb.windSrc.stop();
  amb.windSrc.disconnect();
  amb.windGain.disconnect();
  amb = null;
}
