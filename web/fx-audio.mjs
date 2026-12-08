// Procedural Web Audio API sound effects & haptic feedback for 「拾卷 · 文学抽卡」.
// Zero-dependency vanilla ES module: synthesizes warm, tactile paper, woodblock,
// vermilion seal, guzheng (古筝), and bianzhong (编钟) pentatonic sounds (D-E-G-A-B-D).

const STORAGE_KEY = "shijuan.sound.muted";
const MASTER_GAIN = 0.32; // Conservative ceiling <= 0.35 for clean headroom
const DRAG_TICK_MIN_MS = 55;
const DRAG_TENSION_MIN_MS = 48;
const RESUME_PLAY_WINDOW_MS = 180;
const EPS = 0.0001;

// D Zhi / Palace Pentatonic + Ceremonial Harmonic frequencies in Hz
const NOTE = Object.freeze({
  D2: 73.42,
  A2: 110.0,
  D3: 146.83,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  Cs6: 1108.73,
  D6: 1174.66,
  E6: 1318.51,
  Fs6: 1479.98,
  G6: 1567.98,
  A6: 1760.0,
  D7: 2349.32,
});

const VALID_GRADES = new Set(["N", "R", "SR", "SSR", "UR"]);
const GRADE_INDEX = Object.freeze({ N: 0, R: 1, SR: 2, SSR: 3, UR: 4 });

let muted = readStoredMuted();
let audioCtx = null;
let busInput = null;
let reverbIn = null;
let compressor = null;
let masterGain = null;
let whiteNoiseBuffer = null;
let paperNoiseBuffer = null;
let audioUnavailable = false;
let unlockedOnce = false;
let lastDragTickAt = -Infinity;
let lastDragTensionAt = -Infinity;
let lastTensionPeakStep = -1;
let tearNodes = null;
let lastTearOmenStep = -1;
const activeCeremonyCues = new Set();
const ceremonyVoiceEnds = [];

function nowMs() {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

function clamp(value, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function normalizeGrade(grade) {
  if (typeof grade !== "string") return "N";
  const upper = grade.trim().toUpperCase();
  return VALID_GRADES.has(upper) ? upper : "N";
}

function readStoredMuted() {
  try {
    if (typeof localStorage === "undefined") return false;
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === "true" || raw === "1";
  } catch {
    return false;
  }
}

function writeStoredMuted(value) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(STORAGE_KEY, value ? "true" : "false");
  } catch {
    // Ignore storage quota / private mode exceptions.
  }
}

function prefersReducedMotion() {
  try {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function getAudioContextCtor() {
  if (typeof window === "undefined") return null;
  return window.AudioContext || window.webkitAudioContext || null;
}

function buildNoiseBuffers(ctx) {
  const sampleRate = ctx.sampleRate || 44100;
  const durationSec = 1.6;
  const length = Math.max(1024, Math.floor(sampleRate * durationSec));

  // Crisp white noise for airy whoosh and fine tear edges.
  const white = ctx.createBuffer(1, length, sampleRate);
  const whiteData = white.getChannelData(0);
  for (let i = 0; i < length; i++) {
    whiteData[i] = Math.random() * 2 - 1;
  }

  // Fibrous paper-grain noise: smoothed random envelope modulating warm filtered noise
  // so paper slides, drags, and tears feel organic like Xuan paper (宣纸) rather than static.
  const paper = ctx.createBuffer(1, length, sampleRate);
  const paperData = paper.getChannelData(0);
  let lp = 0;
  let grainEnv = 0.65;
  let grainTarget = 0.65;
  const grainStep = Math.max(24, Math.floor(sampleRate / 110));
  for (let i = 0; i < length; i++) {
    if (i % grainStep === 0) {
      grainTarget = 0.4 + Math.random() * 0.6;
    }
    grainEnv += (grainTarget - grainEnv) * 0.04;
    const raw = Math.random() * 2 - 1;
    lp = lp * 0.35 + raw * 0.65;
    paperData[i] = lp * grainEnv;
  }

  whiteNoiseBuffer = white;
  paperNoiseBuffer = paper;
}

function ensureAudioGraph() {
  if (audioUnavailable) return null;
  if (audioCtx) {
    if (audioCtx.state === "closed") {
      if (tearNodes) {
        try { tearNodes.src.stop(); } catch {}
        tearNodes = null;
      }
      audioCtx = null;
      busInput = null;
      reverbIn = null;
      compressor = null;
      masterGain = null;
      whiteNoiseBuffer = null;
      paperNoiseBuffer = null;
      unlockedOnce = false;
      ceremonyVoiceEnds.length = 0;
    } else {
      return audioCtx;
    }
  }

  const Ctor = getAudioContextCtor();
  if (!Ctor) {
    audioUnavailable = true;
    return null;
  }

  try {
    const ctx = new Ctor();
    const input = ctx.createGain();
    input.gain.value = 1;

    // Gentle dynamics safety compressor before master ceiling to eliminate clipping
    // when rich chords, arpeggios, and impact layers overlap.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.16;

    const master = ctx.createGain();
    master.gain.value = muted ? 0 : MASTER_GAIN;

    input.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);

    // Lush procedural palace hall stereo reverb bus for ceremonial bells, pads, and sweeps.
    let conv = null;
    try {
      if (typeof ctx.createConvolver === "function") {
        const len = Math.max(4096, Math.floor((ctx.sampleRate || 44100) * 2.2));
        const ir = ctx.createBuffer(2, len, ctx.sampleRate || 44100);
        for (let c = 0; c < 2; c++) {
          const data = ir.getChannelData(c);
          for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * (i < 380 ? i / 380 : 1);
          }
        }
        conv = ctx.createConvolver();
        conv.buffer = ir;
        const wet = ctx.createGain();
        wet.gain.value = 0.42;
        conv.connect(wet);
        wet.connect(comp);
      }
    } catch {
      conv = null;
    }

    buildNoiseBuffers(ctx);

    audioCtx = ctx;
    busInput = input;
    reverbIn = conv;
    compressor = comp;
    masterGain = master;
    return audioCtx;
  } catch {
    audioUnavailable = true;
    return null;
  }
}

function rampMasterGain(targetMuted) {
  if (!audioCtx || !masterGain) return;
  try {
    const now = audioCtx.currentTime;
    const target = targetMuted ? 0 : MASTER_GAIN;
    const gainParam = masterGain.gain;
    gainParam.cancelScheduledValues(now);
    gainParam.setValueAtTime(gainParam.value, now);
    gainParam.linearRampToValueAtTime(target, now + 0.025);
  } catch {
    // Never throw if AudioContext is in an unexpected state.
  }
}

function withRunningContext(render) {
  if (muted) return;
  const ctx = ensureAudioGraph();
  if (!ctx || !busInput) return;

  if (ctx.state === "running") {
    try {
      render(ctx, ctx.currentTime + 0.004);
    } catch {
      // Safe no-op on any Web Audio scheduling error.
    }
    return;
  }

  if (ctx.state === "suspended") {
    const requestedAt = nowMs();
    try {
      const p = ctx.resume();
      if (p && typeof p.then === "function") {
        p.then(() => {
          if (!muted && ctx.state === "running" && nowMs() - requestedAt < RESUME_PLAY_WINDOW_MS) {
            try {
              render(ctx, ctx.currentTime + 0.004);
            } catch {
              // Safe no-op.
            }
          }
        }).catch(() => {});
      }
    } catch {
      // Blocked by autoplay policy; safely no-op.
    }
  }
}

function applyCleanEnvelope(gainParam, startTime, {
  attack = 0.006,
  hold = 0,
  decay = 0.25,
  peak = 0.15,
} = {}) {
  const safeAttack = Math.max(0.002, attack);
  const safeHold = Math.max(0, hold);
  const safeDecay = Math.max(0.015, decay);
  const safePeak = Math.max(EPS * 2, peak);

  const peakTime = startTime + safeAttack;
  const holdEnd = peakTime + safeHold;
  const expEnd = holdEnd + safeDecay;
  const zeroTime = expEnd + 0.008;

  gainParam.setValueAtTime(0, startTime);
  gainParam.linearRampToValueAtTime(safePeak, peakTime);
  if (safeHold > 0) {
    gainParam.setValueAtTime(safePeak, holdEnd);
  }
  gainParam.exponentialRampToValueAtTime(EPS, expEnd);
  gainParam.linearRampToValueAtTime(0, zeroTime);

  return zeroTime;
}

function safeDisconnect(node) {
  try {
    node.disconnect();
  } catch {
    // Already disconnected.
  }
}

function playFilteredNoise(ctx, startTime, {
  buffer = "paper",
  filterType = "bandpass",
  freqStart = 1400,
  freqMid = null,
  freqEnd = null,
  q = 1.5,
  attack = 0.008,
  hold = 0,
  decay = 0.16,
  peak = 0.14,
  playbackRate = 1,
} = {}) {
  const buf = buffer === "white" ? whiteNoiseBuffer : paperNoiseBuffer;
  if (!buf || !busInput) return;

  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.playbackRate.setValueAtTime(clamp(playbackRate, 0.4, 2.2), startTime);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.setValueAtTime(clamp(q, 0.2, 18), startTime);

  const startFreq = clamp(freqStart, 40, 16000);
  filter.frequency.setValueAtTime(startFreq, startTime);

  const totalDur = Math.max(0.02, attack + hold + decay);
  if (freqMid !== null && freqEnd !== null) {
    const midFreq = clamp(freqMid, 40, 16000);
    const endFreq = clamp(freqEnd, 40, 16000);
    filter.frequency.exponentialRampToValueAtTime(midFreq, startTime + totalDur * 0.45);
    filter.frequency.exponentialRampToValueAtTime(endFreq, startTime + totalDur);
  } else if (freqEnd !== null) {
    const endFreq = clamp(freqEnd, 40, 16000);
    filter.frequency.exponentialRampToValueAtTime(endFreq, startTime + totalDur);
  }

  const gain = ctx.createGain();
  const endTime = applyCleanEnvelope(gain.gain, startTime, { attack, hold, decay, peak });

  src.connect(filter);
  filter.connect(gain);
  gain.connect(busInput);

  const randomOffset = Math.random() * Math.max(0.1, buf.duration - 0.2);
  src.onended = () => {
    safeDisconnect(src);
    safeDisconnect(filter);
    safeDisconnect(gain);
  };
  src.start(startTime, randomOffset);
  src.stop(endTime + 0.02);
}

function playTone(ctx, startTime, {
  type = "sine",
  freqStart = 440,
  freqEnd = null,
  pitchDuration = 0.04,
  attack = 0.005,
  hold = 0,
  decay = 0.25,
  peak = 0.12,
  lowpass = null,
  lowpassEnd = null,
} = {}) {
  if (!busInput) return;

  const osc = ctx.createOscillator();
  osc.type = type;

  const f0 = clamp(freqStart, 30, 14000);
  osc.frequency.setValueAtTime(f0, startTime);
  if (freqEnd !== null && freqEnd !== freqStart) {
    const f1 = clamp(freqEnd, 30, 14000);
    osc.frequency.exponentialRampToValueAtTime(f1, startTime + Math.max(0.01, pitchDuration));
  }

  const gain = ctx.createGain();
  const endTime = applyCleanEnvelope(gain.gain, startTime, { attack, hold, decay, peak });

  let filter = null;
  if (lowpass !== null) {
    filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.setValueAtTime(0.7, startTime);
    filter.frequency.setValueAtTime(clamp(lowpass, 120, 18000), startTime);
    if (lowpassEnd !== null && lowpassEnd !== lowpass) {
      const sweepDur = lowpassEnd > lowpass
        ? Math.max(0.06, attack + hold)
        : Math.max(0.04, decay * 0.65);
      filter.frequency.exponentialRampToValueAtTime(
        clamp(lowpassEnd, 120, 18000),
        startTime + sweepDur
      );
    }
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(busInput);

  osc.onended = () => {
    safeDisconnect(osc);
    if (filter) safeDisconnect(filter);
    safeDisconnect(gain);
  };
  osc.start(startTime);
  osc.stop(endTime + 0.02);
}

// Warm tactile sandalwood / bamboo pluck (for pack switches and N/R settles).
function playWoodPluck(ctx, startTime, freq, { peak = 0.14, decay = 0.085 } = {}) {
  playTone(ctx, startTime, {
    type: "triangle",
    freqStart: freq * 1.24,
    freqEnd: freq,
    pitchDuration: 0.024,
    attack: 0.003,
    decay,
    peak,
    lowpass: Math.min(2600, freq * 3.8),
    lowpassEnd: Math.max(380, freq * 1.4),
  });
  playTone(ctx, startTime, {
    type: "sine",
    freqStart: freq * 2.02,
    freqEnd: freq * 1.98,
    pitchDuration: 0.02,
    attack: 0.002,
    decay: decay * 0.45,
    peak: peak * 0.28,
  });
}

// Plucked silk-string guzheng voice: warm filtered triangle body + decaying upper partials
// + slight tension pitch settle + delicate nail-on-silk transient.
function playGuzhengPluck(ctx, startTime, freq, { peak = 0.14, decay = 0.9 } = {}) {
  // Fundamental warm string body through a closing lowpass (bright pluck -> warm sustain).
  playTone(ctx, startTime, {
    type: "triangle",
    freqStart: freq * 1.007,
    freqEnd: freq,
    pitchDuration: 0.028,
    attack: 0.004,
    decay,
    peak: peak * 0.85,
    lowpass: Math.min(6800, freq * 5.2),
    lowpassEnd: Math.max(460, freq * 1.55),
  });

  // 2nd harmonic silk resonance (fades slightly faster than fundamental).
  playTone(ctx, startTime, {
    type: "sine",
    freqStart: freq * 2.003,
    freqEnd: freq * 2,
    pitchDuration: 0.02,
    attack: 0.004,
    decay: decay * 0.58,
    peak: peak * 0.34,
  });

  // 3rd harmonic crystalline edge (brief).
  if (freq * 3 < 9000) {
    playTone(ctx, startTime, {
      type: "sine",
      freqStart: freq * 3,
      attack: 0.003,
      decay: decay * 0.28,
      peak: peak * 0.11,
    });
  }

  // Delicate silk-string plectrum contact transient.
  playFilteredNoise(ctx, startTime, {
    buffer: "white",
    filterType: "bandpass",
    freqStart: clamp(freq * 3.1, 1200, 5600),
    q: 2.6,
    attack: 0.002,
    decay: 0.022,
    peak: peak * 0.24,
  });
}

// Ceremonial bronze bianzhong / jade chime: pure fundamental + gently beating shimmer overtones.
function playBianzhongBell(ctx, startTime, freq, { peak = 0.11, decay = 1.4, attack = 0.007 } = {}) {
  // Primary warm bronze fundamental.
  playTone(ctx, startTime, {
    type: "sine",
    freqStart: freq,
    attack,
    decay,
    peak,
  });

  // Gentle slight-detune twin for warm acoustic bell shimmer.
  playTone(ctx, startTime + 0.002, {
    type: "sine",
    freqStart: freq * 1.0018,
    attack: attack + 0.004,
    decay: decay * 0.88,
    peak: peak * 0.32,
  });

  // Octaval bell bloom.
  if (freq * 2 < 10000) {
    playTone(ctx, startTime, {
      type: "sine",
      freqStart: freq * 2.002,
      attack: 0.005,
      decay: decay * 0.52,
      peak: peak * 0.24,
    });
  }

  // Subtle bronze overtone (~3x) for refined bell character without harshness.
  if (freq * 2.996 < 11000) {
    playTone(ctx, startTime, {
      type: "sine",
      freqStart: freq * 2.996,
      attack: 0.004,
      decay: decay * 0.28,
      peak: peak * 0.09,
    });
  }
}

// Soft floating ethereal shimmer mist used on SSR/UR tails and upgrades.
function playShimmerTail(ctx, startTime, freqs, { peak = 0.04, attack = 0.14, decay = 1.25 } = {}) {
  freqs.forEach((f, i) => {
    const offset = startTime + i * 0.055;
    playTone(ctx, offset, {
      type: "sine",
      freqStart: f,
      attack,
      decay,
      peak: peak * (1 - i * 0.12),
    });
    playTone(ctx, offset + 0.015, {
      type: "sine",
      freqStart: f + 1.8,
      attack: attack + 0.03,
      decay: decay * 0.92,
      peak: peak * 0.55 * (1 - i * 0.12),
    });
  });
}

// ============================================================================
// Public API
// ============================================================================

export function isMuted() {
  return muted;
}

export function setMuted(nextMuted) {
  muted = Boolean(nextMuted);
  writeStoredMuted(muted);
  rampMasterGain(muted);
  if (!muted && audioCtx && audioCtx.state === "suspended") {
    try {
      audioCtx.resume().catch(() => {});
    } catch {
      // Ignore if not inside a user gesture.
    }
  }
}

export function toggleMute() {
  const next = !muted;
  setMuted(next);
  if (!next) {
    unlockAudio();
  }
  return muted;
}

export function unlockAudio() {
  const ctx = ensureAudioGraph();
  if (!ctx) return;

  try {
    if (ctx.state === "suspended") {
      const p = ctx.resume();
      if (p && typeof p.catch === "function") {
        p.catch(() => {});
      }
    }
    // Silent 1-sample touch once per context helps Safari/iOS reliably unlock audio on first tap.
    if (!unlockedOnce) {
      unlockedOnce = true;
      const tiny = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
      const src = ctx.createBufferSource();
      src.buffer = tiny;
      src.connect(ctx.destination);
      src.onended = () => safeDisconnect(src);
      src.start(0);
    }
  } catch {
    // Never throw if Web Audio is unavailable or blocked.
  }
}

export function playSelectPack() {
  withRunningContext((ctx, t) => {
    // Crisp paper slipcase slide.
    playFilteredNoise(ctx, t, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 950,
      freqEnd: 2450,
      q: 1.45,
      attack: 0.012,
      decay: 0.075,
      peak: 0.13,
      playbackRate: 1.05,
    });

    // Soft tactile wooden index tick.
    playWoodPluck(ctx, t + 0.024, NOTE.G4, { peak: 0.12, decay: 0.055 });

    // Light paper edge settle.
    playFilteredNoise(ctx, t + 0.028, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 2900,
      freqEnd: 2100,
      q: 2.2,
      attack: 0.003,
      decay: 0.026,
      peak: 0.055,
    });
  });
}

export function playDragTick(progress) {
  if (muted) return;
  const now = nowMs();
  if (now - lastDragTickAt < DRAG_TICK_MIN_MS) return;
  lastDragTickAt = now;

  const p = clamp(progress, 0, 1);

  withRunningContext((ctx, t) => {
    const jitter = 0.94 + Math.random() * 0.12;
    const frictionFreq = (1150 + p * 2350) * jitter;

    // Fine serrated paper-crimp friction.
    playFilteredNoise(ctx, t, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: frictionFreq * 0.9,
      freqEnd: frictionFreq * 1.15,
      q: 2.1,
      attack: 0.004,
      decay: 0.036 + p * 0.012,
      peak: 0.065 + p * 0.06,
      playbackRate: 0.9 + p * 0.35,
    });

    // Subtle rising tension micro-tick (tracks D4 -> B4 smooth rise).
    const tickFreq = NOTE.D4 * Math.pow(2, p * 0.84) * (0.985 + Math.random() * 0.03);
    playTone(ctx, t + 0.002, {
      type: "sine",
      freqStart: tickFreq * 1.08,
      freqEnd: tickFreq,
      pitchDuration: 0.016,
      attack: 0.002,
      decay: 0.026,
      peak: 0.035 + p * 0.04,
    });
  });
}

export function playDragTension(progress, omenGrade = "N") {
  if (muted) return;
  const p = clamp(progress, 0, 1);
  if (p < 0.06) {
    lastTensionPeakStep = -1;
  }

  const now = nowMs();
  if (now - lastDragTensionAt < DRAG_TENSION_MIN_MS) return;
  lastDragTensionAt = now;

  const g = normalizeGrade(omenGrade);
  const p2 = p * p;

  withRunningContext((ctx, t) => {
    const jitter = 0.95 + Math.random() * 0.1;
    const frictionFreq = (1080 + p * 2100 + p2 * 920) * jitter;

    // 1. Progressive fibrous foil-and-paper seam tension friction.
    playFilteredNoise(ctx, t, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: frictionFreq * 0.88,
      freqEnd: frictionFreq * 1.18,
      q: 2.0 + p * 1.1,
      attack: 0.003,
      decay: 0.034 + p * 0.018,
      peak: 0.06 + p * 0.045 + p2 * 0.038,
      playbackRate: 0.92 + p * 0.42,
    });

    // Crisp foil-edge crackle past 35% pull.
    if (p > 0.34) {
      playFilteredNoise(ctx, t + 0.003, {
        buffer: "white",
        filterType: "bandpass",
        freqStart: 2800 + p * 2200,
        freqEnd: 2200 + p * 1800,
        q: 2.6,
        attack: 0.002,
        decay: 0.022 + p * 0.014,
        peak: 0.024 + p2 * 0.042,
      });
    }

    // 2. Smoothly rising tension micro-tick (D4 -> D5 curve).
    const tickFreq = NOTE.D4 * Math.pow(2, p * 0.95) * (0.988 + Math.random() * 0.024);
    playTone(ctx, t + 0.002, {
      type: g === "SSR" || g === "UR" ? "triangle" : "sine",
      freqStart: tickFreq * 1.07,
      freqEnd: tickFreq,
      pitchDuration: 0.016,
      attack: 0.002,
      decay: 0.024 + p * 0.014,
      peak: 0.032 + p * 0.038,
      lowpass: g === "SSR" || g === "UR" ? 2600 + p * 1800 : null,
    });

    // 3. Omen harmonic sheen stepping across 0.35 -> 0.58 -> 0.74 -> 0.90 thresholds.
    const step = p >= 0.88 ? 3 : p >= 0.70 ? 2 : p >= 0.50 ? 1 : p >= 0.32 ? 0 : -1;
    const crossedThreshold = step > lastTensionPeakStep;
    if (crossedThreshold) {
      lastTensionPeakStep = step;
    }

    if (g === "R" && p >= 0.42 && crossedThreshold) {
      const rNotes = [NOTE.A4, NOTE.D5, NOTE.E5, NOTE.G5];
      playBianzhongBell(ctx, t + 0.006, rNotes[step] || NOTE.D5, {
        peak: 0.028 + p * 0.018,
        decay: 0.24 + p * 0.12,
        attack: 0.008,
      });
    } else if (g === "SR" && p >= 0.32) {
      const srNotes = [NOTE.A4, NOTE.D5, NOTE.E5, NOTE.A5];
      if (crossedThreshold) {
        playBianzhongBell(ctx, t + 0.005, srNotes[step] || NOTE.D5, {
          peak: 0.038 + p * 0.026,
          decay: 0.34 + p * 0.16,
          attack: 0.007,
        });
      } else if (p > 0.65) {
        playTone(ctx, t + 0.004, {
          type: "sine",
          freqStart: NOTE.D5,
          attack: 0.006,
          decay: 0.09,
          peak: 0.022 + p2 * 0.016,
        });
      }
    } else if (g === "SSR" && p >= 0.32) {
      const ssrNotes = [NOTE.D5, NOTE.G5, NOTE.A5, NOTE.D6];
      if (crossedThreshold) {
        playGuzhengPluck(ctx, t + 0.004, ssrNotes[step] || NOTE.A5, {
          peak: 0.048 + p * 0.028,
          decay: 0.38 + p * 0.18,
        });
        playBianzhongBell(ctx, t + 0.01, ssrNotes[step] || NOTE.A5, {
          peak: 0.034 + p * 0.024,
          decay: 0.42 + p * 0.2,
          attack: 0.008,
        });
      } else if (p > 0.56) {
        playTone(ctx, t + 0.004, {
          type: "sine",
          freqStart: p > 0.75 ? NOTE.A5 : NOTE.G5,
          attack: 0.005,
          decay: 0.11,
          peak: 0.022 + p2 * 0.022,
        });
      }
    } else if (g === "UR" && p >= 0.30) {
      const urNotes = [NOTE.D5, NOTE.E5, NOTE.A5, NOTE.D6];
      if (crossedThreshold) {
        const f = urNotes[step] || NOTE.D6;
        playGuzhengPluck(ctx, t + 0.003, f, {
          peak: 0.052 + p * 0.032,
          decay: 0.44 + p * 0.22,
        });
        playBianzhongBell(ctx, t + 0.01, f, {
          peak: 0.042 + p * 0.028,
          decay: 0.52 + p * 0.24,
          attack: 0.007,
        });
        if (step >= 2) {
          playShimmerTail(ctx, t + 0.02, [NOTE.D6, NOTE.G6], {
            peak: 0.026,
            attack: 0.06,
            decay: 0.42,
          });
        }
      } else if (p > 0.52) {
        playTone(ctx, t + 0.004, {
          type: "sine",
          freqStart: p > 0.72 ? NOTE.D6 : NOTE.A5,
          attack: 0.005,
          decay: 0.12,
          peak: 0.026 + p2 * 0.024,
        });
      }
    }
  });
}

export function playDragSnapBack() {
  withRunningContext((ctx, t) => {
    // Soft downward paper-recoil brush.
    playFilteredNoise(ctx, t, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 2200,
      freqEnd: 780,
      q: 1.4,
      attack: 0.006,
      decay: 0.085,
      peak: 0.12,
      playbackRate: 0.95,
    });

    // Soft elastic paper-snap thump.
    playTone(ctx, t + 0.02, {
      type: "sine",
      freqStart: 320,
      freqEnd: 158,
      pitchDuration: 0.045,
      attack: 0.003,
      decay: 0.075,
      peak: 0.14,
    });

    // Light crisp edge settle click.
    playFilteredNoise(ctx, t + 0.03, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 2100,
      freqEnd: 1500,
      q: 2.4,
      attack: 0.002,
      decay: 0.022,
      peak: 0.055,
    });
  });
}

export function playTear(grade = "N") {
  const g = normalizeGrade(grade);

  withRunningContext((ctx, t) => {
    // 1. Initial dry-seal puncture snap.
    playFilteredNoise(ctx, t, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 2700,
      freqEnd: 3800,
      q: 1.7,
      attack: 0.003,
      decay: 0.045,
      peak: 0.19,
    });
    playTone(ctx, t, {
      type: "sine",
      freqStart: 185,
      freqEnd: 88,
      pitchDuration: 0.032,
      attack: 0.002,
      decay: 0.045,
      peak: 0.1,
    });

    // 2. Main layered fibrous rice-paper rip sweep.
    playFilteredNoise(ctx, t + 0.022, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 1050,
      freqMid: 2850,
      freqEnd: 1850,
      q: 1.35,
      attack: 0.018,
      hold: 0.06,
      decay: 0.28,
      peak: 0.25,
      playbackRate: 1.04,
    });

    // Crisp tearing edge layer.
    playFilteredNoise(ctx, t + 0.035, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 3100,
      freqMid: 5200,
      freqEnd: 3400,
      q: 2.0,
      attack: 0.015,
      hold: 0.04,
      decay: 0.23,
      peak: 0.11,
    });

    // Secondary organic fiber-rip micro-bursts for realistic paper texture.
    playFilteredNoise(ctx, t + 0.115, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 1750,
      freqEnd: 2950,
      q: 1.9,
      attack: 0.006,
      decay: 0.06,
      peak: 0.1,
      playbackRate: 1.15,
    });
    playFilteredNoise(ctx, t + 0.21, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 2450,
      freqEnd: 3650,
      q: 2.1,
      attack: 0.006,
      decay: 0.075,
      peak: 0.095,
      playbackRate: 1.22,
    });

    // 3. Subtle rarity harmonic omen hint.
    if (g === "R") {
      playBianzhongBell(ctx, t + 0.16, NOTE.D5, { peak: 0.042, decay: 0.45, attack: 0.018 });
    } else if (g === "SR") {
      playBianzhongBell(ctx, t + 0.14, NOTE.D5, { peak: 0.06, decay: 0.65, attack: 0.014 });
      playBianzhongBell(ctx, t + 0.23, NOTE.A5, { peak: 0.055, decay: 0.72, attack: 0.014 });
    } else if (g === "SSR") {
      playGuzhengPluck(ctx, t + 0.12, NOTE.D5, { peak: 0.07, decay: 0.75 });
      playGuzhengPluck(ctx, t + 0.19, NOTE.G5, { peak: 0.075, decay: 0.85 });
      playBianzhongBell(ctx, t + 0.25, NOTE.A5, { peak: 0.085, decay: 1.05, attack: 0.01 });
      playShimmerTail(ctx, t + 0.26, [NOTE.D6, NOTE.A5], { peak: 0.042, attack: 0.14, decay: 1.0 });
    } else if (g === "UR") {
      playGuzhengPluck(ctx, t + 0.1, NOTE.D5, { peak: 0.075, decay: 0.85 });
      playGuzhengPluck(ctx, t + 0.16, NOTE.E5, { peak: 0.075, decay: 0.9 });
      playGuzhengPluck(ctx, t + 0.22, NOTE.A5, { peak: 0.085, decay: 1.05 });
      playBianzhongBell(ctx, t + 0.28, NOTE.D6, { peak: 0.09, decay: 1.3, attack: 0.012 });
      playShimmerTail(ctx, t + 0.24, [NOTE.D6, NOTE.E6, NOTE.G6], {
        peak: 0.048,
        attack: 0.16,
        decay: 1.35,
      });
    }
  });
}

export function playAnticipation(grade = "N") {
  const g = normalizeGrade(grade);

  withRunningContext((ctx, t) => {
    if (g === "N") {
      // Minimal warm parchment breath.
      playFilteredNoise(ctx, t, {
        buffer: "paper",
        filterType: "lowpass",
        freqStart: 420,
        freqEnd: 920,
        q: 0.8,
        attack: 0.08,
        decay: 0.16,
        peak: 0.045,
      });
      playTone(ctx, t + 0.02, {
        type: "sine",
        freqStart: NOTE.D4,
        attack: 0.07,
        decay: 0.17,
        peak: 0.032,
      });
      return;
    }

    if (g === "R") {
      playFilteredNoise(ctx, t, {
        buffer: "paper",
        filterType: "bandpass",
        freqStart: 560,
        freqEnd: 1250,
        q: 1.1,
        attack: 0.09,
        decay: 0.17,
        peak: 0.05,
      });
      playTone(ctx, t + 0.015, {
        type: "sine",
        freqStart: NOTE.D4,
        attack: 0.08,
        decay: 0.2,
        peak: 0.04,
      });
      playBianzhongBell(ctx, t + 0.06, NOTE.A4, { peak: 0.036, decay: 0.28, attack: 0.04 });
      return;
    }

    if (g === "SR") {
      // Refined amethyst glow swell (~420ms beat).
      playFilteredNoise(ctx, t, {
        buffer: "white",
        filterType: "bandpass",
        freqStart: 620,
        freqEnd: 1850,
        q: 1.4,
        attack: 0.2,
        decay: 0.22,
        peak: 0.055,
      });
      playTone(ctx, t, {
        type: "triangle",
        freqStart: NOTE.D4,
        attack: 0.18,
        decay: 0.28,
        peak: 0.055,
        lowpass: 650,
        lowpassEnd: 1500,
      });
      playBianzhongBell(ctx, t + 0.1, NOTE.A4, { peak: 0.055, decay: 0.45, attack: 0.045 });
      playBianzhongBell(ctx, t + 0.22, NOTE.D5, { peak: 0.065, decay: 0.5, attack: 0.03 });
      return;
    }

    if (g === "SSR") {
      // Warm golden resonant tension build (~680ms beat).
      playFilteredNoise(ctx, t, {
        buffer: "white",
        filterType: "bandpass",
        freqStart: 520,
        freqEnd: 2600,
        q: 1.3,
        attack: 0.36,
        decay: 0.32,
        peak: 0.07,
      });
      // Deep golden foundation swell.
      playTone(ctx, t, {
        type: "sine",
        freqStart: NOTE.D3,
        attack: 0.28,
        hold: 0.12,
        decay: 0.36,
        peak: 0.11,
      });
      playTone(ctx, t + 0.04, {
        type: "triangle",
        freqStart: NOTE.A3,
        attack: 0.3,
        hold: 0.1,
        decay: 0.34,
        peak: 0.07,
        lowpass: 540,
        lowpassEnd: 1650,
      });
      // Rising golden chime harmonics.
      playBianzhongBell(ctx, t + 0.12, NOTE.D5, { peak: 0.055, decay: 0.65, attack: 0.045 });
      playBianzhongBell(ctx, t + 0.28, NOTE.G5, { peak: 0.065, decay: 0.65, attack: 0.04 });
      playBianzhongBell(ctx, t + 0.44, NOTE.A5, { peak: 0.08, decay: 0.65, attack: 0.035 });
      playShimmerTail(ctx, t + 0.34, [NOTE.D6], { peak: 0.04, attack: 0.18, decay: 0.6 });
      return;
    }

    // UR: Ethereal celestial rising chord (~900ms beat).
    playFilteredNoise(ctx, t, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 640,
      freqEnd: 3800,
      q: 1.25,
      attack: 0.52,
      decay: 0.4,
      peak: 0.08,
    });
    // Warm resonant foundation.
    playTone(ctx, t, {
      type: "sine",
      freqStart: NOTE.D3,
      attack: 0.36,
      hold: 0.18,
      decay: 0.48,
      peak: 0.12,
    });
    playTone(ctx, t + 0.04, {
      type: "sine",
      freqStart: NOTE.A3,
      attack: 0.4,
      hold: 0.16,
      decay: 0.45,
      peak: 0.085,
    });
    playTone(ctx, t + 0.08, {
      type: "triangle",
      freqStart: NOTE.D4,
      attack: 0.42,
      hold: 0.14,
      decay: 0.45,
      peak: 0.07,
      lowpass: 620,
      lowpassEnd: 2400,
    });

    // Ethereal rising pentatonic bloom.
    const riseNotes = [NOTE.G4, NOTE.A4, NOTE.B4, NOTE.D5, NOTE.E5, NOTE.A5, NOTE.D6];
    riseNotes.forEach((freq, idx) => {
      playBianzhongBell(ctx, t + 0.1 + idx * 0.095, freq, {
        peak: 0.042 + idx * 0.007,
        decay: 0.65 + idx * 0.08,
        attack: 0.04,
      });
    });

    playShimmerTail(ctx, t + 0.38, [NOTE.D6, NOTE.E6, NOTE.G6], {
      peak: 0.045,
      attack: 0.24,
      decay: 0.9,
    });
  });
}

export function playFlip(grade = "N") {
  const g = normalizeGrade(grade);

  withRunningContext((ctx, t) => {
    const isHigh = g === "SSR" || g === "UR";

    // Common airy card-flip whoosh.
    playFilteredNoise(ctx, t, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 620,
      freqMid: isHigh ? 2550 : 2050,
      freqEnd: 880,
      q: 1.05,
      attack: 0.038,
      decay: 0.135,
      peak: isHigh ? 0.16 : 0.13,
    });

    // Crisp soft card-face settle brush.
    playFilteredNoise(ctx, t + 0.09, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 1550,
      freqEnd: 980,
      q: 1.5,
      attack: 0.005,
      decay: 0.048,
      peak: 0.085,
    });

    if (g === "N") {
      // Gentle paper settle + warm muted wooden pluck.
      playWoodPluck(ctx, t + 0.092, NOTE.D4, { peak: 0.16, decay: 0.11 });
      playTone(ctx, t + 0.092, {
        type: "sine",
        freqStart: NOTE.D3 * 1.15,
        freqEnd: NOTE.D3,
        pitchDuration: 0.03,
        attack: 0.004,
        decay: 0.08,
        peak: 0.08,
      });
      return;
    }

    if (g === "R") {
      // Gentle paper settle + warm wooden pluck with soft fifth resonance.
      playWoodPluck(ctx, t + 0.092, NOTE.D4, { peak: 0.16, decay: 0.12 });
      playGuzhengPluck(ctx, t + 0.125, NOTE.A4, { peak: 0.09, decay: 0.42 });
      return;
    }

    if (g === "SR") {
      // Clear two-note pentatonic chime (D5 -> A5) with subtle warm body.
      playTone(ctx, t + 0.088, {
        type: "sine",
        freqStart: NOTE.D4,
        attack: 0.008,
        decay: 0.55,
        peak: 0.07,
      });
      playGuzhengPluck(ctx, t + 0.092, NOTE.D5, { peak: 0.12, decay: 0.72 });
      playBianzhongBell(ctx, t + 0.092, NOTE.D5, { peak: 0.085, decay: 0.85, attack: 0.007 });
      playGuzhengPluck(ctx, t + 0.185, NOTE.A5, { peak: 0.125, decay: 0.85 });
      playBianzhongBell(ctx, t + 0.185, NOTE.A5, { peak: 0.095, decay: 1.05, attack: 0.007 });
      return;
    }

    if (g === "SSR") {
      // Resonant warm golden pentatonic chord (plucked string roll + bell harmonics).
      playBianzhongBell(ctx, t + 0.085, NOTE.D3, { peak: 0.14, decay: 1.65, attack: 0.01 });
      playBianzhongBell(ctx, t + 0.09, NOTE.A3, { peak: 0.095, decay: 1.45, attack: 0.012 });

      const ssrStrum = [NOTE.D4, NOTE.G4, NOTE.A4, NOTE.D5, NOTE.E5];
      ssrStrum.forEach((freq, idx) => {
        playGuzhengPluck(ctx, t + 0.092 + idx * 0.032, freq, {
          peak: 0.105 + idx * 0.006,
          decay: 1.1 + idx * 0.08,
        });
      });

      // Golden bronze bell crown.
      playBianzhongBell(ctx, t + 0.165, NOTE.A5, { peak: 0.1, decay: 1.55, attack: 0.008 });
      playBianzhongBell(ctx, t + 0.235, NOTE.D6, { peak: 0.095, decay: 1.75, attack: 0.009 });

      playShimmerTail(ctx, t + 0.26, [NOTE.D6, NOTE.E6], {
        peak: 0.042,
        attack: 0.16,
        decay: 1.45,
      });
      return;
    }

    // UR: Cascading luminous guzheng / bianzhong pentatonic arpeggio + shimmering tail.
    playBianzhongBell(ctx, t + 0.08, NOTE.D3, { peak: 0.16, decay: 2.25, attack: 0.01 });
    playBianzhongBell(ctx, t + 0.088, NOTE.A3, { peak: 0.105, decay: 2.0, attack: 0.012 });

    // Sweeping two-octave D-E-G-A-B-D guzheng arpeggio.
    const urCascade = [
      NOTE.D4,
      NOTE.E4,
      NOTE.G4,
      NOTE.A4,
      NOTE.B4,
      NOTE.D5,
      NOTE.E5,
      NOTE.G5,
      NOTE.A5,
      NOTE.B5,
      NOTE.D6,
    ];
    urCascade.forEach((freq, idx) => {
      // Gently accelerating then blooming cadence.
      const offset = t + 0.09 + idx * 0.048 + idx * idx * 0.0008;
      playGuzhengPluck(ctx, offset, freq, {
        peak: 0.088 + Math.min(0.035, idx * 0.0035),
        decay: 1.15 + idx * 0.085,
      });
    });

    // Luminous bianzhong bell pillars punctuating the cascade.
    playBianzhongBell(ctx, t + 0.34, NOTE.D5, { peak: 0.09, decay: 1.7, attack: 0.008 });
    playBianzhongBell(ctx, t + 0.51, NOTE.A5, { peak: 0.095, decay: 1.85, attack: 0.008 });
    playBianzhongBell(ctx, t + 0.66, NOTE.D6, { peak: 0.105, decay: 2.15, attack: 0.009 });
    playBianzhongBell(ctx, t + 0.77, NOTE.G6, { peak: 0.052, decay: 1.9, attack: 0.014 });

    // Ethereal prismatic shimmer tail.
    playShimmerTail(ctx, t + 0.48, [NOTE.D6, NOTE.E6, NOTE.G6], {
      peak: 0.048,
      attack: 0.22,
      decay: 2.0,
    });
  });
}

export function playStamp() {
  withRunningContext((ctx, t) => {
    // 1. Solid stone-seal low-mid impact thud onto desk & paper.
    playTone(ctx, t, {
      type: "sine",
      freqStart: 178,
      freqEnd: 68,
      pitchDuration: 0.062,
      attack: 0.003,
      decay: 0.135,
      peak: 0.32,
    });

    // 2. Crisp wooden-table / stone knock mid transient.
    playTone(ctx, t, {
      type: "triangle",
      freqStart: 430,
      freqEnd: 205,
      pitchDuration: 0.028,
      attack: 0.002,
      decay: 0.065,
      peak: 0.19,
      lowpass: 980,
      lowpassEnd: 360,
    });

    // 3. Vermilion ink-paste onto fibrous rice-paper press crunch.
    playFilteredNoise(ctx, t + 0.003, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 1450,
      freqEnd: 920,
      q: 1.5,
      attack: 0.003,
      decay: 0.052,
      peak: 0.18,
      playbackRate: 0.9,
    });

    // 4. Subtle muted wood-desk settle resonance.
    playWoodPluck(ctx, t + 0.012, NOTE.D4, { peak: 0.065, decay: 0.055 });
  });
}

export function playUpgradeChime() {
  withRunningContext((ctx, t) => {
    // 1. Luminous silk-flash rising sweep.
    playFilteredNoise(ctx, t, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 1150,
      freqEnd: 5400,
      q: 1.55,
      attack: 0.04,
      decay: 0.24,
      peak: 0.12,
    });

    // 2. Warm ceremonial low resonance pulse.
    playBianzhongBell(ctx, t + 0.01, NOTE.D3, { peak: 0.11, decay: 1.1, attack: 0.012 });

    // 3. Rapid golden-to-prismatic rising pentatonic sparkle.
    const ascent = [
      NOTE.G4,
      NOTE.A4,
      NOTE.B4,
      NOTE.D5,
      NOTE.E5,
      NOTE.G5,
      NOTE.A5,
      NOTE.D6,
    ];
    ascent.forEach((freq, idx) => {
      const onset = t + 0.015 + idx * 0.042;
      playGuzhengPluck(ctx, onset, freq, {
        peak: 0.08 + idx * 0.005,
        decay: 0.72 + idx * 0.07,
      });
      if (idx >= 3) {
        playBianzhongBell(ctx, onset + 0.004, freq, {
          peak: 0.055 + (idx - 3) * 0.01,
          decay: 1.05 + (idx - 3) * 0.14,
          attack: 0.008,
        });
      }
    });

    // 4. Prismatic bell apex & radiant harmonic shimmer tail.
    playBianzhongBell(ctx, t + 0.34, NOTE.D6, { peak: 0.105, decay: 1.65, attack: 0.01 });
    playBianzhongBell(ctx, t + 0.39, NOTE.E6, { peak: 0.072, decay: 1.6, attack: 0.012 });
    playShimmerTail(ctx, t + 0.32, [NOTE.D6, NOTE.E6, NOTE.G6], {
      peak: 0.05,
      attack: 0.16,
      decay: 1.5,
    });
  });
}

// Brisk paper-snap deal/reveal cue for snappy N/R reveals (~140ms tactile snap).
export function playCardSnap(grade = "N") {
  const g = normalizeGrade(grade);

  withRunningContext((ctx, t) => {
    // Crisp card-flick air edge.
    playFilteredNoise(ctx, t, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 1350,
      freqMid: 2850,
      freqEnd: 1250,
      q: 1.35,
      attack: 0.004,
      decay: 0.058,
      peak: 0.11,
    });

    // Tactile parchment snap settle on desk.
    playFilteredNoise(ctx, t + 0.016, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 1950,
      freqEnd: 940,
      q: 1.65,
      attack: 0.003,
      decay: 0.042,
      peak: 0.145,
      playbackRate: 1.08,
    });

    if (g === "N") {
      playWoodPluck(ctx, t + 0.022, NOTE.D4, { peak: 0.145, decay: 0.078 });
      playTone(ctx, t + 0.024, {
        type: "sine",
        freqStart: NOTE.D3 * 1.12,
        freqEnd: NOTE.D3,
        pitchDuration: 0.024,
        attack: 0.002,
        decay: 0.06,
        peak: 0.065,
      });
      return;
    }

    if (g === "R") {
      playWoodPluck(ctx, t + 0.02, NOTE.D4, { peak: 0.14, decay: 0.085 });
      playGuzhengPluck(ctx, t + 0.036, NOTE.A4, { peak: 0.085, decay: 0.28 });
      playBianzhongBell(ctx, t + 0.048, NOTE.D5, { peak: 0.048, decay: 0.34, attack: 0.006 });
      return;
    }

    if (g === "SR") {
      playGuzhengPluck(ctx, t + 0.022, NOTE.D5, { peak: 0.105, decay: 0.45 });
      playBianzhongBell(ctx, t + 0.062, NOTE.A5, { peak: 0.075, decay: 0.62, attack: 0.006 });
      return;
    }

    if (g === "SSR") {
      playGuzhengPluck(ctx, t + 0.02, NOTE.D4, { peak: 0.1, decay: 0.55 });
      playGuzhengPluck(ctx, t + 0.048, NOTE.A4, { peak: 0.11, decay: 0.62 });
      playBianzhongBell(ctx, t + 0.075, NOTE.D5, { peak: 0.09, decay: 0.85, attack: 0.007 });
      return;
    }

    // UR crisp shimmer snap fallback.
    [NOTE.D5, NOTE.E5, NOTE.A5, NOTE.D6].forEach((freq, i) => {
      playGuzhengPluck(ctx, t + 0.018 + i * 0.026, freq, {
        peak: 0.085 + i * 0.008,
        decay: 0.55 + i * 0.12,
      });
    });
    playBianzhongBell(ctx, t + 0.095, NOTE.D6, { peak: 0.085, decay: 1.0, attack: 0.008 });
  });
}

// Rapid ascending pentatonic cascade chime for "全部翻开".
export function playCascadeFlip(index = 0, grade = "N") {
  const g = normalizeGrade(grade);
  const idx = clamp(Math.floor(Number(index) || 0), 0, 8);
  const ladder = [
    NOTE.D4,
    NOTE.E4,
    NOTE.G4,
    NOTE.A4,
    NOTE.B4,
    NOTE.D5,
    NOTE.E5,
    NOTE.G5,
    NOTE.A5,
  ];
  const baseFreq = ladder[idx];

  withRunningContext((ctx, t) => {
    // Brisk paper-card flick.
    playFilteredNoise(ctx, t, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 1500 + idx * 180,
      freqEnd: 2400 + idx * 140,
      q: 1.7,
      attack: 0.003,
      decay: 0.036,
      peak: 0.095,
      playbackRate: 1.05 + idx * 0.04,
    });

    if (g === "N") {
      playWoodPluck(ctx, t + 0.01, baseFreq, { peak: 0.11, decay: 0.09 });
      playGuzhengPluck(ctx, t + 0.014, baseFreq * 2, { peak: 0.042, decay: 0.22 });
      return;
    }

    if (g === "R") {
      playGuzhengPluck(ctx, t + 0.01, baseFreq, { peak: 0.095, decay: 0.34 });
      playBianzhongBell(ctx, t + 0.026, Math.min(NOTE.D6, baseFreq * 2), {
        peak: 0.048,
        decay: 0.38,
        attack: 0.006,
      });
      return;
    }

    if (g === "SR") {
      playGuzhengPluck(ctx, t + 0.008, baseFreq, { peak: 0.105, decay: 0.48 });
      playBianzhongBell(ctx, t + 0.024, Math.min(NOTE.D6, baseFreq * 1.5), {
        peak: 0.072,
        decay: 0.62,
        attack: 0.006,
      });
      return;
    }

    if (g === "SSR") {
      playGuzhengPluck(ctx, t + 0.008, NOTE.D5, { peak: 0.105, decay: 0.62 });
      playGuzhengPluck(ctx, t + 0.036, NOTE.A5, { peak: 0.11, decay: 0.72 });
      playBianzhongBell(ctx, t + 0.06, NOTE.D6, { peak: 0.088, decay: 0.95, attack: 0.007 });
      return;
    }

    // UR sparkle highlight inside cascade.
    playGuzhengPluck(ctx, t + 0.008, NOTE.E5, { peak: 0.1, decay: 0.68 });
    playGuzhengPluck(ctx, t + 0.036, NOTE.A5, { peak: 0.11, decay: 0.8 });
    playBianzhongBell(ctx, t + 0.064, NOTE.D6, { peak: 0.095, decay: 1.15, attack: 0.008 });
    playShimmerTail(ctx, t + 0.08, [NOTE.D6, NOTE.G6], { peak: 0.036, attack: 0.08, decay: 0.85 });
  });
}

// Warm desk-spread cadence when entering the 5-card Pack Summary.
export function playPackSummary(peakGrade = "N") {
  const g = normalizeGrade(peakGrade);

  withRunningContext((ctx, t) => {
    // Tactile fan-out of 5 cards settling on the scroll desk.
    playFilteredNoise(ctx, t, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 980,
      freqEnd: 2150,
      q: 1.35,
      attack: 0.01,
      decay: 0.085,
      peak: 0.11,
      playbackRate: 1.0,
    });
    playFilteredNoise(ctx, t + 0.055, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 1450,
      freqEnd: 1120,
      q: 1.5,
      attack: 0.008,
      decay: 0.07,
      peak: 0.085,
      playbackRate: 1.08,
    });

    if (g === "N") {
      playWoodPluck(ctx, t + 0.035, NOTE.D4, { peak: 0.11, decay: 0.11 });
      playGuzhengPluck(ctx, t + 0.085, NOTE.A4, { peak: 0.065, decay: 0.36 });
      return;
    }

    if (g === "R") {
      playGuzhengPluck(ctx, t + 0.03, NOTE.D4, { peak: 0.09, decay: 0.38 });
      playGuzhengPluck(ctx, t + 0.08, NOTE.A4, { peak: 0.095, decay: 0.48 });
      playBianzhongBell(ctx, t + 0.12, NOTE.D5, { peak: 0.055, decay: 0.56, attack: 0.008 });
      return;
    }

    if (g === "SR") {
      playGuzhengPluck(ctx, t + 0.025, NOTE.D4, { peak: 0.095, decay: 0.55 });
      playGuzhengPluck(ctx, t + 0.075, NOTE.A4, { peak: 0.1, decay: 0.65 });
      playBianzhongBell(ctx, t + 0.115, NOTE.D5, { peak: 0.075, decay: 0.85, attack: 0.008 });
      playBianzhongBell(ctx, t + 0.185, NOTE.E5, { peak: 0.055, decay: 0.78, attack: 0.01 });
      return;
    }

    if (g === "SSR") {
      playBianzhongBell(ctx, t + 0.02, NOTE.D3, { peak: 0.1, decay: 1.2, attack: 0.01 });
      const notes = [NOTE.D4, NOTE.G4, NOTE.A4, NOTE.D5, NOTE.A5];
      notes.forEach((freq, idx) => {
        playGuzhengPluck(ctx, t + 0.035 + idx * 0.034, freq, {
          peak: 0.088 + idx * 0.006,
          decay: 0.75 + idx * 0.08,
        });
      });
      playBianzhongBell(ctx, t + 0.19, NOTE.D6, { peak: 0.08, decay: 1.25, attack: 0.01 });
      return;
    }

    // UR celebratory resolution spread.
    playBianzhongBell(ctx, t + 0.02, NOTE.D3, { peak: 0.12, decay: 1.5, attack: 0.01 });
    const urNotes = [NOTE.D4, NOTE.E4, NOTE.G4, NOTE.A4, NOTE.D5, NOTE.E5, NOTE.A5, NOTE.D6];
    urNotes.forEach((freq, idx) => {
      playGuzhengPluck(ctx, t + 0.03 + idx * 0.032, freq, {
        peak: 0.082 + idx * 0.004,
        decay: 0.82 + idx * 0.08,
      });
    });
    playBianzhongBell(ctx, t + 0.27, NOTE.D6, { peak: 0.09, decay: 1.5, attack: 0.01 });
    playShimmerTail(ctx, t + 0.24, [NOTE.D6, NOTE.E6, NOTE.G6], {
      peak: 0.038,
      attack: 0.14,
      decay: 1.25,
    });
  });
}

// Crisp, light, non-intrusive ascending jade chime for non-blocking level-up toast.
export function playLevelToast() {
  withRunningContext((ctx, t) => {
    playWoodPluck(ctx, t, NOTE.D4, { peak: 0.075, decay: 0.09 });
    playBianzhongBell(ctx, t + 0.02, NOTE.D5, { peak: 0.068, decay: 0.52, attack: 0.006 });
    playBianzhongBell(ctx, t + 0.105, NOTE.A5, { peak: 0.074, decay: 0.65, attack: 0.006 });
    playBianzhongBell(ctx, t + 0.195, NOTE.D6, { peak: 0.078, decay: 0.88, attack: 0.007 });
    playShimmerTail(ctx, t + 0.22, [NOTE.D6, NOTE.E6], {
      peak: 0.024,
      attack: 0.1,
      decay: 0.68,
    });
  });
}

// ============================================================================
// 100bcards-Grade Velocity-Coupled Tear Drive & Cancellable Ceremony Theater Audio
// ============================================================================

function ceremonyVoicesAt(t) {
  while (ceremonyVoiceEnds.length && ceremonyVoiceEnds[0] < t) {
    ceremonyVoiceEnds.shift();
  }
  return ceremonyVoiceEnds.length;
}

function addCeremonyVoice(end) {
  let i = ceremonyVoiceEnds.length;
  while (i && ceremonyVoiceEnds[i - 1] > end) i--;
  ceremonyVoiceEnds.splice(i, 0, end);
}

function createCeremonyCue(render) {
  let stopped = false;
  const sources = [];
  let cueDry = null;
  let cueWet = null;
  let cueCtx = null;

  const cue = {
    stop() {
      if (stopped) return;
      stopped = true;
      activeCeremonyCues.delete(cue);
      if (cueCtx) {
        const now = cueCtx.currentTime;
        for (const g of [cueDry, cueWet]) {
          if (!g) continue;
          try {
            g.gain.cancelScheduledValues(now);
            g.gain.setValueAtTime(g.gain.value, now);
            g.gain.linearRampToValueAtTime(0, now + 0.028);
          } catch {}
        }
        for (const src of sources) {
          try { src.stop(now + 0.032); } catch {}
        }
      }
      sources.length = 0;
    },
  };

  if (muted) return cue;
  activeCeremonyCues.add(cue);

  withRunningContext((ctx, t) => {
    if (stopped) return;
    cueCtx = ctx;
    cueDry = ctx.createGain();
    cueDry.gain.value = 1;
    cueDry.connect(busInput);

    if (reverbIn) {
      cueWet = ctx.createGain();
      cueWet.gain.value = 1;
      cueWet.connect(reverbIn);
    }

    const routeNode = (node, wet = 0.35) => {
      node.connect(cueDry);
      if (wet > 0 && cueWet) {
        const send = ctx.createGain();
        send.gain.value = wet;
        node.connect(send);
        send.connect(cueWet);
      }
    };

    const shapeExp = (gainParam, start, attack, decay, volume) => {
      const a = Math.max(0.003, attack);
      const d = Math.max(0.015, decay);
      const v = Math.max(0.0002, volume);
      gainParam.setValueAtTime(0.0001, start);
      gainParam.exponentialRampToValueAtTime(v, start + a);
      gainParam.exponentialRampToValueAtTime(0.0001, start + a + d);
      gainParam.linearRampToValueAtTime(0, start + a + d + 0.01);
      return start + a + d + 0.015;
    };

    const bell = (freq, start, decay, volume, wet = 0.55) => {
      const busy = ceremonyVoicesAt(start);
      if (busy >= 110 && volume < 0.06) return;
      const partials = busy >= 60 ? [[1, 1]] : [[1, 1], [2.76, 0.26], [5.4, 0.1]];
      for (const [ratio, level] of partials) {
        if (freq * ratio > 15000 || volume * level < 0.003) continue;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * ratio, start);
        const end = shapeExp(gain.gain, start, 0.004, decay / Math.sqrt(ratio), volume * level);
        addCeremonyVoice(end);
        osc.connect(gain);
        routeNode(gain, wet);
        osc.onended = () => {
          safeDisconnect(osc);
          safeDisconnect(gain);
        };
        osc.start(start);
        osc.stop(end + 0.04);
        sources.push(osc);
      }
    };

    const pad = (freqs, start, duration, volume) => {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1550, start);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + duration * 0.3);
      gain.gain.linearRampToValueAtTime(0, start + duration);
      filter.connect(gain);
      routeNode(gain, 0.68);
      for (const f of freqs) {
        for (const cents of [-7, 7]) {
          const osc = ctx.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(f, start);
          osc.detune.setValueAtTime(cents, start);
          osc.connect(filter);
          osc.onended = () => safeDisconnect(osc);
          osc.start(start);
          osc.stop(start + duration + 0.05);
          sources.push(osc);
        }
      }
    };

    const hiss = (start, duration, volume, { type = "bandpass", f0 = 2000, f1 = f0, q = 1, attack = 0.008, wet = 0.14 } = {}) => {
      if (!whiteNoiseBuffer) return;
      const src = ctx.createBufferSource();
      src.buffer = whiteNoiseBuffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.Q.setValueAtTime(clamp(q, 0.2, 14), start);
      filter.frequency.setValueAtTime(clamp(f0, 40, 16000), start);
      if (f1 !== f0) {
        filter.frequency.exponentialRampToValueAtTime(clamp(f1, 40, 16000), start + Math.max(0.02, duration));
      }
      const gain = ctx.createGain();
      const end = shapeExp(gain.gain, start, attack, Math.max(0.015, duration - attack), volume);
      src.connect(filter);
      filter.connect(gain);
      routeNode(gain, wet);
      src.onended = () => {
        safeDisconnect(src);
        safeDisconnect(filter);
        safeDisconnect(gain);
      };
      const offset = Math.random() * Math.max(0.1, whiteNoiseBuffer.duration - 0.2);
      src.start(start, offset);
      src.stop(end + 0.04);
      sources.push(src);
    };

    const thump = (start, f0, f1, duration, volume) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(clamp(f0, 28, 800), start);
      osc.frequency.exponentialRampToValueAtTime(clamp(f1, 24, 400), start + Math.max(0.02, duration));
      const end = shapeExp(gain.gain, start, 0.006, duration, volume);
      osc.connect(gain);
      gain.connect(cueDry);
      osc.onended = () => {
        safeDisconnect(osc);
        safeDisconnect(gain);
      };
      osc.start(start);
      osc.stop(end + 0.04);
      sources.push(osc);
    };

    const sweepTone = (type, f0, f1, start, duration, volume, wet = 0.25, attack = 0.01) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(clamp(f0, 30, 12000), start);
      osc.frequency.exponentialRampToValueAtTime(clamp(f1, 30, 12000), start + Math.max(0.02, duration));
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(clamp(Math.max(f0, f1) * 3, 180, 16000), start);
      const end = shapeExp(gain.gain, start, attack, Math.max(0.02, duration - attack), volume);
      osc.connect(filter);
      filter.connect(gain);
      routeNode(gain, wet);
      osc.onended = () => {
        safeDisconnect(osc);
        safeDisconnect(filter);
        safeDisconnect(gain);
      };
      osc.start(start);
      osc.stop(end + 0.04);
      sources.push(osc);
    };

    render({ ctx, t, bell, pad, hiss, thump, sweepTone });
  });

  return cue;
}

export function stopTearDrive() {
  lastTearOmenStep = -1;
  if (!tearNodes) return;
  const { src, filter, gain, ctx } = tearNodes;
  tearNodes = null;
  try {
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, 0.035);
    src.stop(now + 0.25);
    setTimeout(() => {
      safeDisconnect(src);
      safeDisconnect(filter);
      safeDisconnect(gain);
    }, 300);
  } catch {
    safeDisconnect(src);
    safeDisconnect(filter);
    safeDisconnect(gain);
  }
}

export function tearDrive(deltaSpeed, progress01 = 0, omenGrade = "N") {
  if (muted) return;
  const speed = clamp(Math.abs(Number(deltaSpeed) || 0), 0, 1);
  const p = clamp(Number(progress01) || 0, 0, 1);
  const g = normalizeGrade(omenGrade);
  if (p < 0.05) lastTearOmenStep = -1;

  const ctx = ensureAudioGraph();
  if (!ctx || !busInput || !paperNoiseBuffer) return;

  if (ctx.state === "suspended") {
    try { ctx.resume().catch(() => {}); } catch {}
    return;
  }
  if (ctx.state !== "running") return;

  try {
    if (!tearNodes) {
      const src = ctx.createBufferSource();
      src.buffer = paperNoiseBuffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1650;
      filter.Q.value = 1.25;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(busInput);
      src.start();
      tearNodes = { src, filter, gain, ctx };
    }

    const now = ctx.currentTime;
    const { gain, filter } = tearNodes;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(Math.min(0.32, speed * 8.2), now, 0.015);
    gain.gain.setTargetAtTime(0, now + 0.068, 0.05);
    filter.frequency.setTargetAtTime(1480 + p * 2700, now, 0.028);

    // Crisp micro-fiber tear crackles coupled to drag speed
    if (speed > 0.004 && Math.random() < 0.55) {
      playFilteredNoise(ctx, now + 0.002, {
        buffer: "white",
        filterType: "bandpass",
        freqStart: 2700 + Math.random() * 3400,
        q: 2.8,
        attack: 0.003,
        decay: 0.028,
        peak: 0.065 + Math.random() * 0.065,
      });
    }

    // Subtle omen harmonic sheen as rare packs cross drag thresholds
    const step = p >= 0.88 ? 3 : p >= 0.7 ? 2 : p >= 0.5 ? 1 : p >= 0.32 ? 0 : -1;
    if (step > lastTearOmenStep && g !== "N") {
      lastTearOmenStep = step;
      const scales = {
        R: [NOTE.A4, NOTE.D5, NOTE.E5, NOTE.G5],
        SR: [NOTE.A4, NOTE.D5, NOTE.E5, NOTE.A5],
        SSR: [NOTE.D5, NOTE.G5, NOTE.A5, NOTE.D6],
        UR: [NOTE.D5, NOTE.E5, NOTE.A5, NOTE.D6],
      };
      const freq = (scales[g] || scales.R)[step] || NOTE.D5;
      playBianzhongBell(ctx, now + 0.004, freq, {
        peak: g === "UR" ? 0.055 : g === "SSR" ? 0.048 : 0.036,
        decay: 0.36 + p * 0.22,
        attack: 0.007,
      });
    }
  } catch {
    // Safe no-op on Web Audio error
  }
}

export function playPackBurst(peakGrade = "N") {
  const g = normalizeGrade(peakGrade);
  const tier = GRADE_INDEX[g] ?? 0;

  withRunningContext((ctx, t) => {
    // Deep resonant pack-pop sub boom
    playTone(ctx, t, {
      type: "sine",
      freqStart: 125,
      freqEnd: 38,
      pitchDuration: 0.48,
      attack: 0.005,
      decay: 0.45,
      peak: 0.32 + tier * 0.03,
    });

    // Crisp metallic foil burst + paper air release
    playFilteredNoise(ctx, t, {
      buffer: "white",
      filterType: "highpass",
      freqStart: 500,
      freqEnd: 6800,
      q: 0.9,
      attack: 0.022,
      decay: 0.42,
      peak: 0.16,
    });
    playFilteredNoise(ctx, t, {
      buffer: "paper",
      filterType: "lowpass",
      freqStart: 3200,
      freqEnd: 240,
      q: 0.8,
      attack: 0.006,
      decay: 0.22,
      peak: 0.16,
    });

    // Crystalline sparkle bells scaled by peak rarity
    const sparkCount = 4 + tier * 3;
    for (let i = 0; i < sparkCount; i++) {
      playBianzhongBell(ctx, t + 0.04 + Math.random() * 0.36, 1800 + Math.random() * 2600, {
        peak: 0.02 + tier * 0.004,
        decay: 0.35 + tier * 0.08,
        attack: 0.005,
      });
    }
  });
}

export function playSwipeCard() {
  withRunningContext((ctx, t) => {
    // Brisk physical card-deck slide swoosh
    playFilteredNoise(ctx, t, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 950,
      freqMid: 2450,
      freqEnd: 1150,
      q: 1.25,
      attack: 0.012,
      decay: 0.11,
      peak: 0.15,
      playbackRate: 1.15,
    });
    playFilteredNoise(ctx, t + 0.018, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 1600,
      freqEnd: 780,
      q: 1.0,
      attack: 0.008,
      decay: 0.09,
      peak: 0.075,
    });
    playWoodPluck(ctx, t + 0.045, NOTE.E4, { peak: 0.07, decay: 0.055 });
  });
}

export function playCeremonySwell(grade = "SR") {
  const g = normalizeGrade(grade);
  const tier = GRADE_INDEX[g] ?? 2;
  return createCeremonyCue(({ t, hiss, pad }) => {
    hiss(t, 1.35, 0.07 + tier * 0.01, {
      type: "bandpass",
      f0: 280,
      f1: 1950,
      q: 0.65,
      attack: 0.92,
      wet: 0.65,
    });
    pad([NOTE.D3, NOTE.A3, NOTE.D4, NOTE.Fs4], t, 1.85, 0.042);
  });
}

export function playCeremonyBloop(grade = "SR") {
  const g = normalizeGrade(grade);
  const tier = GRADE_INDEX[g] ?? 2;
  const freqs = [392, 466, 523.25, 587.33, 698.46];
  const f = freqs[(Math.random() * freqs.length) | 0] * (1 + tier * 0.05);
  return createCeremonyCue(({ t, sweepTone }) => {
    sweepTone("sine", f, f * 1.9, t, 0.16, 0.065, 0.42, 0.01);
  });
}

export function playCeremonySsrIntro() {
  return createCeremonyCue(({ t, bell, pad, hiss, thump, sweepTone }) => {
    hiss(t, 0.4, 0.18, { type: "highpass", f0: 1500, f1: 9000, attack: 0.34, wet: 0.5 });
    sweepTone("sine", 110, 440, t, 0.38, 0.065, 0.4, 0.28);
    thump(t + 0.34, 120, 40, 1.35, 0.32);
    hiss(t + 0.34, 1.2, 0.095, { type: "bandpass", f0: 400, f1: 2300, q: 0.6, attack: 0.48, wet: 0.68 });
    pad([NOTE.D2, NOTE.A2, NOTE.D3, NOTE.A3, NOTE.D4, NOTE.Fs4, NOTE.A4], t + 0.34, 2.35, 0.052);
    for (const n of ["D5", "Fs5", "A5", "D6", "Fs6"]) {
      bell(NOTE[n], t + 0.34, 2.2, 0.055, 0.85);
    }
    const run = ["D5", "E5", "Fs5", "A5", "Cs6", "D6", "E6", "Fs6", "A6", "D7"];
    run.forEach((n, i) => bell(NOTE[n], t + 0.58 + i * 0.05, 0.5, 0.042, 0.72));
    run.slice().reverse().forEach((n, i) => bell(NOTE[n], t + 1.18 + i * 0.05, 0.5, 0.036, 0.72));
    hiss(t + 1.4, 0.55, 0.14, { type: "highpass", f0: 1200, f1: 9200, attack: 0.48, wet: 0.5 });
  });
}

export function playCeremonyUrBuild() {
  return createCeremonyCue(({ t, bell, pad, hiss, thump, sweepTone }) => {
    // 4 accelerating heartbeat kicks aligned to 0 / 600 / 1100 / 1500ms pulses
    const waves = [0, 0.6, 1.1, 1.5];
    const runs = [
      ["D4", "Fs4", "A4", "D5"],
      ["Fs4", "A4", "D5", "Fs5", "A5"],
      ["A4", "D5", "Fs5", "A5", "D6", "Fs6"],
      ["D5", "Fs5", "A5", "D6", "Fs6", "A6", "D7"],
    ];
    waves.forEach((w, k) => {
      hiss(t + w, 0.75, 0.095 + k * 0.04, {
        type: "bandpass",
        f0: 300,
        f1: 2600 + k * 1200,
        q: 0.6,
        attack: 0.32,
        wet: 0.68,
      });
      thump(t + w, 92 + k * 10, 38, 0.65, 0.34 + k * 0.14);
      pad([NOTE.D2 * (k > 1 ? 1 : 2), NOTE.A2, NOTE.D3, NOTE.Fs4].slice(0, 2 + k), t + w, 1.15, 0.032 + k * 0.01);
      runs[k].forEach((n, i) => bell(NOTE[n], t + w + 0.04 + i * (0.062 - k * 0.008), 0.85, 0.048 + k * 0.007, 0.78));
    });
    hiss(t, 1.75, 0.11, { type: "highpass", f0: 800, f1: 9000, attack: 1.55, wet: 0.6 });
    sweepTone("sine", 73.42, 146.83, t, 1.7, 0.07, 0.4, 1.45);
  });
}

export function playCeremonyUrDrop() {
  return createCeremonyCue(({ t, bell, pad, hiss, thump }) => {
    thump(t, 92, 30, 1.6, 0.72);
    thump(t + 0.02, 62, 28, 1.45, 0.52);
    hiss(t, 2.0, 0.22, { type: "lowpass", f0: 9000, f1: 300, wet: 0.65 });
    hiss(t, 1.5, 0.09, { type: "highpass", f0: 4800, f1: 9500, attack: 0.02, wet: 0.75 });
    pad([NOTE.D2, NOTE.A2, NOTE.D3, NOTE.A3, NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.Cs5, NOTE.E5], t, 3.8, 0.062);
    for (const n of ["D5", "Fs5", "A5", "D6", "Fs6", "A6"]) {
      bell(NOTE[n], t, 2.8, 0.056, 0.85);
    }
    const fall = ["D7", "A6", "Fs6", "E6", "D6", "Cs6", "A5", "Fs5", "E5", "D5"];
    fall.forEach((n, i) => bell(NOTE[n], t + 0.14 + i * 0.056, 1.15, 0.044, 0.85));

    const up = ["D5", "E5", "Fs5", "A5", "Cs6", "D6", "E6", "Fs6", "A6", "D7"];
    for (let wave = 0; wave < 2; wave++) {
      const at = t + 0.85 + wave * 0.92;
      hiss(at, 0.85, 0.065 + wave * 0.015, { type: "bandpass", f0: 420, f1: 3600, q: 0.6, attack: 0.4, wet: 0.68 });
      up.forEach((n, i) => bell(NOTE[n], at + i * 0.042, 0.68, 0.032 + wave * 0.004, 0.82));
      thump(at + 0.4, 100, 42, 0.62, 0.28);
    }
  });
}

export function playCeremonyUrShimmer() {
  return createCeremonyCue(({ t, bell, hiss }) => {
    const pent = [NOTE.D6, NOTE.E6, NOTE.Fs6, NOTE.A6, NOTE.D7];
    for (let i = 0; i < 36; i++) {
      const base = pent[i % pent.length] * (i % 4 === 0 ? 1.5 : 1);
      bell(clamp(base + (Math.random() - 0.5) * 320, 1400, 8800), t + (i / 36) * 1.05 + Math.random() * 0.06, 0.28, 0.016, 0.88);
    }
    hiss(t, 1.15, 0.078, { type: "highpass", f0: 4000, f1: 9200, attack: 0.26, wet: 0.68 });
  });
}

export function playCeremonyUrLand() {
  return createCeremonyCue(({ t, bell, pad, hiss, thump }) => {
    thump(t, 112, 36, 1.15, 0.62);
    hiss(t, 1.45, 0.12, { type: "highpass", f0: 5600, f1: 9500, attack: 0.012, wet: 0.78 });
    for (const n of ["D5", "Fs5", "A5", "D6", "A6"]) {
      bell(NOTE[n], t, 2.4, 0.052, 0.86);
    }
    pad([NOTE.D3, NOTE.A3, NOTE.D4, NOTE.Fs4, NOTE.A4, NOTE.Cs5], t, 2.9, 0.048);
  });
}

export function stopCeremonyAudio() {
  stopTearDrive();
  for (const cue of [...activeCeremonyCues]) {
    try { cue.stop(); } catch {}
  }
  activeCeremonyCues.clear();
}

// ============================================================================
// Meta-Game Tactile Cues (Trophies, Level Chests, Favorites, Share Card Snap)
// ============================================================================

export function playTrophyUnlock() {
  withRunningContext((ctx, t) => {
    // Crisp celebratory bronze-bell & guzheng pentatonic flourish (D5 -> E5 -> A5 -> D6)
    const notes = [NOTE.D5, NOTE.E5, NOTE.A5, NOTE.D6];
    notes.forEach((freq, i) => {
      const at = t + i * 0.072;
      playBianzhongBell(ctx, at, freq, {
        peak: i === notes.length - 1 ? 0.115 : 0.082,
        decay: i === notes.length - 1 ? 1.15 : 0.58,
        attack: 0.006,
      });
      if (i === 0 || i === 2) {
        playGuzhengPluck(ctx, at + 0.008, freq * 0.5, {
          peak: 0.075,
          decay: 0.65,
        });
      }
    });
    // Ethereal golden crest shimmer on final bell
    playShimmerTail(ctx, t + 0.24, [NOTE.A5, NOTE.D6, NOTE.Fs6], {
      peak: 0.032,
      attack: 0.08,
      decay: 0.92,
    });
  });
}

export function playChestOpen() {
  withRunningContext((ctx, t) => {
    // 1. Resonant lacquer-chest clasp snap & wooden lid pop
    playWoodPluck(ctx, t, NOTE.D4, { peak: 0.16, decay: 0.075 });
    playTone(ctx, t + 0.012, {
      type: "sine",
      freqStart: 168,
      freqEnd: 74,
      pitchDuration: 0.09,
      attack: 0.004,
      decay: 0.16,
      peak: 0.21,
    });
    playFilteredNoise(ctx, t + 0.018, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 780,
      freqMid: 2600,
      freqEnd: 4200,
      q: 1.35,
      attack: 0.015,
      decay: 0.18,
      peak: 0.13,
      playbackRate: 1.12,
    });

    // 2. Ascending golden-jade chime cascade
    const cascade = [NOTE.D5, NOTE.Fs5, NOTE.A5, NOTE.B5, NOTE.D6, NOTE.Fs6];
    cascade.forEach((freq, i) => {
      const at = t + 0.075 + i * 0.056;
      playBianzhongBell(ctx, at, freq, {
        peak: 0.072 + i * 0.007,
        decay: i === cascade.length - 1 ? 1.35 : 0.62,
        attack: 0.005,
      });
    });

    // Warm resonant guzheng chord & golden treasure sparkle tail
    playGuzhengPluck(ctx, t + 0.13, NOTE.D4, { peak: 0.095, decay: 0.9 });
    playGuzhengPluck(ctx, t + 0.19, NOTE.A4, { peak: 0.088, decay: 0.85 });
    playShimmerTail(ctx, t + 0.34, [NOTE.A5, NOTE.D6, NOTE.E6, NOTE.A6], {
      peak: 0.036,
      attack: 0.1,
      decay: 1.15,
    });
  });
}

export function playFavoriteToggle(isOn = true) {
  const favorited = Boolean(isOn);
  withRunningContext((ctx, t) => {
    if (favorited) {
      // Delicate rising fifth warm pluck (A4 -> E5)
      playGuzhengPluck(ctx, t, NOTE.A4, { peak: 0.095, decay: 0.32 });
      playBianzhongBell(ctx, t + 0.055, NOTE.E5, { peak: 0.078, decay: 0.44, attack: 0.005 });
    } else {
      // Softer, gentle descending un-favorite pluck (E4 -> A3)
      playWoodPluck(ctx, t, NOTE.E4, { peak: 0.085, decay: 0.09 });
      playTone(ctx, t + 0.038, {
        type: "triangle",
        freqStart: NOTE.A3 * 1.03,
        freqEnd: NOTE.A3,
        pitchDuration: 0.025,
        attack: 0.004,
        decay: 0.14,
        peak: 0.068,
        lowpass: 1400,
      });
    }
  });
}

export function playShareSnap() {
  withRunningContext((ctx, t) => {
    // Crisp camera-shutter / vermilion seal double click
    playFilteredNoise(ctx, t, {
      buffer: "white",
      filterType: "bandpass",
      freqStart: 3200,
      freqEnd: 1650,
      q: 1.8,
      attack: 0.002,
      decay: 0.028,
      peak: 0.15,
    });
    playWoodPluck(ctx, t, NOTE.A4 * 1.5, { peak: 0.11, decay: 0.04 });

    playFilteredNoise(ctx, t + 0.036, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 2200,
      freqEnd: 1100,
      q: 1.5,
      attack: 0.002,
      decay: 0.034,
      peak: 0.11,
    });
    playTone(ctx, t + 0.036, {
      type: "sine",
      freqStart: 195,
      freqEnd: 88,
      pitchDuration: 0.04,
      attack: 0.002,
      decay: 0.06,
      peak: 0.12,
    });

    // Clean soft confirmation bell chime
    playBianzhongBell(ctx, t + 0.055, NOTE.A5, { peak: 0.072, decay: 0.56, attack: 0.005 });
    playBianzhongBell(ctx, t + 0.105, NOTE.D6, { peak: 0.046, decay: 0.62, attack: 0.006 });
  });
}

export function playPackDrop() {
  withRunningContext((ctx, t) => {
    // Crisp playful rising-arc pop as a pack ejects out of the level chest
    playTone(ctx, t, {
      type: "triangle",
      freqStart: 250,
      freqEnd: 660,
      pitchDuration: 0.095,
      attack: 0.004,
      decay: 0.11,
      peak: 0.13,
      lowpass: 3400,
    });
    playFilteredNoise(ctx, t + 0.004, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 1300,
      freqEnd: 3200,
      q: 1.6,
      attack: 0.005,
      decay: 0.075,
      peak: 0.085,
      playbackRate: 1.25,
    });
    playBianzhongBell(ctx, t + 0.022, NOTE.E5, {
      peak: 0.048,
      decay: 0.24,
      attack: 0.004,
    });
  });
}

export function playPackLand() {
  withRunningContext((ctx, t) => {
    // Tactile soft thud + subtle warm bell as each dropped pack lands in the tray
    playTone(ctx, t, {
      type: "sine",
      freqStart: 152,
      freqEnd: 68,
      pitchDuration: 0.068,
      attack: 0.003,
      decay: 0.085,
      peak: 0.15,
    });
    playWoodPluck(ctx, t + 0.006, NOTE.G4, { peak: 0.11, decay: 0.06 });
    playBianzhongBell(ctx, t + 0.016, NOTE.D5, {
      peak: 0.056,
      decay: 0.34,
      attack: 0.005,
    });
  });
}

export function playShopStore() {
  withRunningContext((ctx, t) => {
    // Crisp paper bag-tuck + coin-and-bell chime when storing a bought shop pack
    playFilteredNoise(ctx, t, {
      buffer: "paper",
      filterType: "bandpass",
      freqStart: 1050,
      freqEnd: 2700,
      q: 1.5,
      attack: 0.008,
      decay: 0.085,
      peak: 0.12,
      playbackRate: 1.1,
    });
    playWoodPluck(ctx, t + 0.02, NOTE.A4, { peak: 0.095, decay: 0.065 });
    playBianzhongBell(ctx, t + 0.045, NOTE.A5, {
      peak: 0.076,
      decay: 0.42,
      attack: 0.005,
    });
    playBianzhongBell(ctx, t + 0.105, NOTE.D6, {
      peak: 0.068,
      decay: 0.54,
      attack: 0.006,
    });
  });
}

export function playXpCharge(stepIndex = 0) {
  const idx = clamp(Math.floor(Number(stepIndex) || 0), 0, 9);
  const scale = [
    NOTE.D5, NOTE.E5, NOTE.Fs5, NOTE.A5, NOTE.B5,
    NOTE.D6, NOTE.E6, NOTE.Fs6, NOTE.A6, NOTE.D7,
  ];
  const freq = scale[idx] || NOTE.D5;

  withRunningContext((ctx, t) => {
    // Subtle ascending crystal pip tick as deferred XP charges on Home
    playTone(ctx, t, {
      type: "sine",
      freqStart: freq,
      attack: 0.003,
      decay: 0.16,
      peak: 0.064,
    });
    if (freq * 2 < 12000) {
      playTone(ctx, t + 0.004, {
        type: "sine",
        freqStart: freq * 2,
        attack: 0.003,
        decay: 0.09,
        peak: 0.022,
      });
    }
  });
}

if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopTearDrive();
    }
  });
}

export function vibrate(pattern) {
  if (muted || prefersReducedMotion()) return false;
  if (pattern === undefined || pattern === null) return false;
  try {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
      return false;
    }
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) {
      return false;
    }
    return Boolean(navigator.vibrate(pattern));
  } catch {
    return false;
  }
}
