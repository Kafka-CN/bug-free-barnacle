// Canvas particle & impact visual-effects engine for 拾卷 · 文学抽卡
// Zero-dependency vanilla ES module. Supports mounting on document.body or inside a top-layer <dialog>.

const MAX_PARTICLES = 480;
const MAX_MOTES = 600;
const MAX_BUBBLES = 140;
const MAX_BANDS = 6;
const TAU = Math.PI * 2;
const STAMP_ROTATION = (-9 * Math.PI) / 180;

const VALID_GRADES = new Set(["N", "R", "SR", "SSR", "UR"]);
const GRADE_ORDER = ["N", "R", "SR", "SSR", "UR"];
const GRADE_INDEX = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };

const CEREMONY_COLORS = {
  N: ["#e8dcc2", "#f6ebd4", "#c9ba9b"],
  R: ["#2f7bff", "#6fb0ff", "#9cd2ff", "#1d5fe0"],
  SR: ["#8b4dff", "#b98cff", "#ff6fd0", "#6a35e0"],
  SSR: ["#ff9f0a", "#ffc93c", "#ff7a1a", "#ffe698"],
  UR: ["#ff3d7f", "#ff9f0a", "#ffd60a", "#22d39a", "#2f9bff", "#a855f7"],
};

const PALETTES = {
  N: ["#fff8e6", "#f4e6c6", "#e6d2a4", "#d4bc88", "#efe3c8"],
  R: ["#eff8fd", "#cbe7f8", "#8ec2e2", "#6ea5ca", "#f5ebd3"],
  SR: ["#f6ecff", "#d9bdf8", "#b38de3", "#8d67c2", "#ffe8bf"],
  SSR: ["#fff9dc", "#f7dc92", "#f3d085", "#e6bb77", "#d39c44", "#b87e2d"],
  SSR_BACK: ["#a67833", "#8a5f22", "#b8873d", "#744e1c"],
  UR: ["#fff8ee", "#9ee8df", "#f4a8c9", "#cbb5ff", "#ffe59c", "#b7efff"],
  UR_PRISM: [
    [158, 232, 223], // celadon jade 青玉
    [255, 246, 232], // mother-of-pearl 螺钿白
    [244, 168, 201], // rose cloud 绯霞
    [203, 181, 255], // wisteria 藤紫
    [255, 229, 156], // pale gold 鎏金
    [181, 240, 255], // water sheen 水光
  ],
  TEAR_DEFAULT: ["#fff4c9", "#f3d085", "#e6bb77", "#ffdf91"],
  VERMILION: ["#c94531", "#b44e36", "#9f3122", "#dd5c42", "#ad412c"],
  LEVEL_TOAST: ["#fff4c4", "#f5cb6e", "#e6bb77", "#9be2c8", "#65bfa2", "#ffe8a3"],
  LEVEL_TOAST_BACK: ["#b4812f", "#45967f", "#9e6f24"],
};

const SHAKE_AMPLITUDE = {
  SR: 3,
  SSR: 5,
  UR: 7,
};

const activeShakes = new WeakMap();

const reducedMotionQuery =
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

function isReducedMotion() {
  return Boolean(reducedMotionQuery?.matches);
}

function normalizeGrade(grade) {
  if (typeof grade === "number" && Number.isFinite(grade)) {
    const idx = clamp(Math.round(grade), 0, GRADE_ORDER.length - 1);
    return GRADE_ORDER[idx];
  }
  if (typeof grade !== "string") return "N";
  const upper = grade.toUpperCase();
  return VALID_GRADES.has(upper) ? upper : "N";
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function colorWithAlpha(color, alpha) {
  const a = clamp(alpha, 0, 1).toFixed(3);
  if (typeof color !== "string") return `rgba(255,255,255,${a})`;
  const c = color.trim();
  if (c.startsWith("#")) {
    let hex = c.slice(1);
    if (hex.length === 3) {
      hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    }
    if (hex.length >= 6) {
      const n = parseInt(hex.slice(0, 6), 16);
      if (Number.isFinite(n)) {
        return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
      }
    }
  }
  const m = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (m) {
    return `rgba(${m[1]},${m[2]},${m[3]},${a})`;
  }
  return c;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(list) {
  return list[(Math.random() * list.length) | 0];
}

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function easeOutCubic(t) {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function easeOutQuart(t) {
  const inv = 1 - t;
  return 1 - inv * inv * inv * inv;
}

function prismColor(phase, alpha = 1) {
  const stops = PALETTES.UR_PRISM;
  const n = stops.length;
  const wrapped = ((phase % n) + n) % n;
  const i0 = wrapped | 0;
  const i1 = (i0 + 1) % n;
  const f = wrapped - i0;
  const c0 = stops[i0];
  const c1 = stops[i1];
  const r = (c0[0] + (c1[0] - c0[0]) * f) | 0;
  const g = (c0[1] + (c1[1] - c0[1]) * f) | 0;
  const b = (c0[2] + (c1[2] - c0[2]) * f) | 0;
  return alpha >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

function resolveRect(input) {
  if (!input) return null;
  const rect =
    typeof Element !== "undefined" && input instanceof Element
      ? input.getBoundingClientRect()
      : input;
  if (
    typeof rect.left !== "number" ||
    typeof rect.top !== "number" ||
    typeof rect.width !== "number" ||
    typeof rect.height !== "number"
  ) {
    return null;
  }
  if (!Number.isFinite(rect.left) || !Number.isFinite(rect.top)) return null;
  if (rect.width <= 0 && rect.height <= 0) return null;
  return rect;
}

function drawFourPointStar(ctx, radius, innerRatio = 0.24) {
  const inner = radius * innerRatio;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.quadraticCurveTo(inner * 0.45, -inner * 0.45, radius, 0);
  ctx.quadraticCurveTo(inner * 0.45, inner * 0.45, 0, radius);
  ctx.quadraticCurveTo(-inner * 0.45, inner * 0.45, -radius, 0);
  ctx.quadraticCurveTo(-inner * 0.45, -inner * 0.45, 0, -radius);
  ctx.closePath();
  ctx.fill();
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

/**
 * Mounts an independent full-viewport FX canvas inside `container`.
 * Appending inside a `<dialog>` places the canvas in the browser Top Layer above document.body.
 */
export function mountFxCanvas(container = document.body) {
  const host = container || document.body;
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.fxParticles = "true";

  // Fixed full-viewport overlay without affecting container layout or scrolling.
  // Fallback 100vh before 100dvh for browsers without dvh support.
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.height = "100dvh";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "56";
  canvas.style.display = "block";
  canvas.style.margin = "0";
  canvas.style.padding = "0";
  canvas.style.border = "0";

  if (host && typeof host.appendChild === "function") {
    host.appendChild(canvas);
  }

  const ctx = typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;

  let viewWidth = typeof window !== "undefined" ? window.innerWidth : 0;
  let viewHeight = typeof window !== "undefined" ? window.innerHeight : 0;
  let dpr = 1;
  let rafId = 0;
  let lastTime = 0;
  let destroyed = false;

  const particles = [];
  const motes = [];
  const bubbles = [];
  const bands = [];
  const shedders = [];
  const rings = [];
  const beams = [];
  const flashes = [];
  const pendingWaves = [];

  let activeAura = null;
  let auraCarry = 0;
  let elapsedSec = 0;

  function syncSize() {
    if (destroyed || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width > 0 ? rect.width : window.innerWidth || 1;
    const cssH = rect.height > 0 ? rect.height : window.innerHeight || 1;
    const nextDpr = clamp(window.devicePixelRatio || 1, 1, 2);
    const backingW = Math.max(1, Math.round(cssW * nextDpr));
    const backingH = Math.max(1, Math.round(cssH * nextDpr));

    viewWidth = cssW;
    viewHeight = cssH;

    if (canvas.width !== backingW || canvas.height !== backingH || dpr !== nextDpr) {
      dpr = nextDpr;
      canvas.width = backingW;
      canvas.height = backingH;
    }
  }

  function resolveOrigin(origin) {
    syncSize();
    if (origin && typeof origin.x === "number" && typeof origin.y === "number") {
      if (Number.isFinite(origin.x) && Number.isFinite(origin.y)) {
        return { x: origin.x, y: origin.y };
      }
    }
    const rect = resolveRect(origin);
    if (rect) {
      return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    }
    return { x: viewWidth * 0.5, y: viewHeight * 0.5 };
  }

  function pushParticle(p) {
    if (particles.length >= MAX_PARTICLES) {
      particles.shift();
    }
    particles.push(p);
  }

  function hasActiveWork() {
    return (
      particles.length > 0 ||
      motes.length > 0 ||
      bubbles.length > 0 ||
      bands.length > 0 ||
      shedders.length > 0 ||
      rings.length > 0 ||
      beams.length > 0 ||
      flashes.length > 0 ||
      pendingWaves.length > 0 ||
      activeAura !== null
    );
  }

  function ensureLoop() {
    if (destroyed || !ctx || rafId) return;
    if (!hasActiveWork()) return;
    syncSize();
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  // --- Particle & Effect Spawners ---

  function spawnPaperDustBurst(ox, oy, isR) {
    const count = isR ? 24 : 18;
    const palette = isR ? PALETTES.R : PALETTES.N;

    for (let i = 0; i < count; i++) {
      const angle = (TAU * i) / count + rand(-0.22, 0.22);
      const speed = isR ? rand(55, 195) : rand(38, 138);
      const isStar = isR && i % 3 === 0;
      pushParticle({
        kind: isStar ? "star" : "dust",
        x: ox + Math.cos(angle) * rand(4, 16),
        y: oy + Math.sin(angle) * rand(4, 16),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(8, 28),
        gravity: isR ? 24 : 14,
        drag: isR ? 0.945 : 0.935,
        size: isStar ? rand(3.5, 6.2) : rand(1.6, 3.6),
        angle: rand(0, TAU),
        spin: rand(-2.2, 2.2),
        swayAmp: rand(8, 22),
        swayFreq: rand(2.4, 4.4),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(6, 12),
        twinklePhase: rand(0, TAU),
        color: pick(palette),
        glowColor: isR ? "#a5d4ef" : "#f3d085",
        alpha: rand(0.65, 0.95),
        age: 0,
        life: rand(0.55, 0.95),
        additive: isR,
      });
    }

    rings.push({
      kind: "circle",
      x: ox,
      y: oy,
      r0: 14,
      r1: isR ? Math.min(viewWidth, viewHeight) * 0.27 : Math.min(viewWidth, viewHeight) * 0.2,
      lineWidth: isR ? 1.8 : 1.3,
      color: isR ? "#9dd0ee" : "#e6cf9c",
      glowColor: isR ? "rgba(142,194,226,0.35)" : "rgba(230,187,119,0.22)",
      alpha: isR ? 0.46 : 0.3,
      age: 0,
      life: isR ? 0.44 : 0.38,
      dashed: false,
      additive: isR,
    });
  }

  function spawnSRBurst(ox, oy) {
    // 16 amethyst starlight streaks
    for (let i = 0; i < 16; i++) {
      const angle = (TAU * i) / 16 + rand(-0.14, 0.14);
      const speed = rand(180, 360);
      pushParticle({
        kind: "streak",
        x: ox + Math.cos(angle) * rand(6, 18),
        y: oy + Math.sin(angle) * rand(6, 18),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 30,
        drag: 0.94,
        size: rand(1.6, 2.7),
        length: rand(18, 34),
        color: i % 5 === 0 ? "#ffebbf" : pick(PALETTES.SR),
        glowColor: "#b890ea",
        alpha: rand(0.8, 1),
        age: 0,
        life: rand(0.45, 0.78),
        additive: true,
      });
    }

    // 12 crisp 4-point amethyst star glints
    for (let i = 0; i < 12; i++) {
      const angle = rand(0, TAU);
      const speed = rand(60, 210);
      pushParticle({
        kind: "star",
        x: ox + Math.cos(angle) * rand(6, 20),
        y: oy + Math.sin(angle) * rand(6, 20),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(10, 34),
        gravity: 34,
        drag: 0.945,
        size: rand(4, 7.8),
        angle: rand(0, TAU),
        spin: rand(-3.5, 3.5),
        swayAmp: rand(6, 16),
        swayFreq: rand(3, 5),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(9, 15),
        twinklePhase: rand(0, TAU),
        color: i % 4 === 0 ? "#fff4d4" : "#efe2ff",
        glowColor: "#a983dc",
        alpha: rand(0.75, 1),
        age: 0,
        life: rand(0.62, 1.05),
        additive: true,
      });
    }

    // 8 soft drifting amethyst dust motes (total 36)
    for (let i = 0; i < 8; i++) {
      const angle = rand(0, TAU);
      const speed = rand(30, 120);
      pushParticle({
        kind: "dust",
        x: ox + rand(-18, 18),
        y: oy + rand(-18, 18),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(15, 45),
        gravity: 10,
        drag: 0.96,
        size: rand(1.8, 3.4),
        swayAmp: rand(12, 26),
        swayFreq: rand(2.2, 4),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(6, 10),
        twinklePhase: rand(0, TAU),
        color: pick(PALETTES.SR),
        glowColor: "#b890ea",
        alpha: rand(0.65, 0.92),
        age: 0,
        life: rand(0.85, 1.3),
        additive: true,
      });
    }

    const maxR = Math.min(viewWidth, viewHeight) * 0.34;
    rings.push({
      kind: "circle",
      x: ox,
      y: oy,
      r0: 16,
      r1: maxR,
      lineWidth: 2.4,
      color: "#e2ccff",
      glowColor: "rgba(169,131,220,0.48)",
      alpha: 0.78,
      age: 0,
      life: 0.52,
      dashed: false,
      additive: true,
    });
    rings.push({
      kind: "circle",
      x: ox,
      y: oy,
      r0: 10,
      r1: maxR * 0.78,
      lineWidth: 1.1,
      color: "#ffedc9",
      glowColor: "rgba(230,187,119,0.28)",
      alpha: 0.48,
      age: 0,
      life: 0.46,
      dashed: true,
      additive: true,
    });
  }

  function spawnGoldFoilFlake(ox, oy, speedMin, speedMax, iridescent = false) {
    const angle = rand(0, TAU);
    const speed = rand(speedMin, speedMax);
    const w = rand(5.5, 11.5);
    const h = rand(4.0, 8.2);
    pushParticle({
      kind: "foil",
      x: ox + Math.cos(angle) * rand(4, 24),
      y: oy + Math.sin(angle) * rand(4, 24),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - rand(45, 130),
      gravity: rand(120, 210),
      drag: rand(0.948, 0.968),
      w,
      h,
      cut: rand(0.12, 0.32),
      angle: rand(0, TAU),
      spin: rand(-6.5, 6.5),
      flipPhase: rand(0, TAU),
      flipSpeed: rand(6.5, 13.5),
      swayAmp: rand(24, 58),
      swayFreq: rand(2.4, 5.2),
      swayPhase: rand(0, TAU),
      iridescent,
      hueOffset: rand(0, PALETTES.UR_PRISM.length),
      colorFront: iridescent ? "#fff8ee" : pick(PALETTES.SSR),
      colorBack: iridescent ? "#cbb5ff" : pick(PALETTES.SSR_BACK),
      alpha: rand(0.86, 1),
      age: 0,
      life: rand(1.05, 1.85),
      additive: false,
    });
  }

  function spawnSSRBurst(ox, oy) {
    // 42 tumbling gold-foil flakes
    for (let i = 0; i < 42; i++) {
      spawnGoldFoilFlake(ox, oy, 95, 360, false);
    }

    // 18 radial golden spark streaks
    for (let i = 0; i < 18; i++) {
      const angle = (TAU * i) / 18 + rand(-0.12, 0.12);
      const speed = rand(210, 460);
      pushParticle({
        kind: "streak",
        x: ox + Math.cos(angle) * rand(6, 20),
        y: oy + Math.sin(angle) * rand(6, 20),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 48,
        drag: 0.942,
        size: rand(1.8, 3.1),
        length: rand(22, 42),
        color: i % 3 === 0 ? "#fffbe6" : pick(PALETTES.SSR),
        glowColor: "#f3c56b",
        alpha: rand(0.82, 1),
        age: 0,
        life: rand(0.5, 0.88),
        additive: true,
      });
    }

    // 14 crisp 4-point golden star glints (total 74 particles >= 65)
    for (let i = 0; i < 14; i++) {
      const angle = rand(0, TAU);
      const speed = rand(45, 220);
      pushParticle({
        kind: "star",
        x: ox + Math.cos(angle) * rand(8, 28),
        y: oy + Math.sin(angle) * rand(8, 28),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(20, 65),
        gravity: 22,
        drag: 0.955,
        size: rand(4.5, 9.2),
        angle: rand(0, TAU),
        spin: rand(-3, 3),
        swayAmp: rand(10, 22),
        swayFreq: rand(2.5, 4.5),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(8, 15),
        twinklePhase: rand(0, TAU),
        color: "#fff8db",
        glowColor: "#f3c86e",
        alpha: rand(0.8, 1),
        age: 0,
        life: rand(0.85, 1.45),
        additive: true,
      });
    }

    // Radial golden light beams
    const beamCount = 12;
    const beamReach = Math.hypot(viewWidth, viewHeight) * 0.44;
    for (let i = 0; i < beamCount; i++) {
      const baseAngle = (TAU * i) / beamCount + rand(-0.1, 0.1);
      beams.push({
        x: ox,
        y: oy,
        angle: baseAngle,
        angularVel: rand(-0.18, 0.18),
        spread: rand(0.045, 0.105),
        maxLength: beamReach * rand(0.68, 1.05),
        colorInner: "rgba(255, 246, 206, 0.95)",
        colorMid: "rgba(243, 208, 133, 0.42)",
        alpha: rand(0.16, 0.28),
        age: 0,
        life: rand(0.58, 0.82),
      });
    }

    // Expanding ink-gold shockwave ring + inner antique-bronze astrolabe ring
    const maxR = Math.min(viewWidth, viewHeight) * 0.44;
    rings.push({
      kind: "circle",
      x: ox,
      y: oy,
      r0: 18,
      r1: maxR,
      lineWidth: 3.6,
      color: "#f8dc96",
      glowColor: "rgba(230, 187, 119, 0.56)",
      inkOutline: "rgba(48, 32, 16, 0.52)",
      alpha: 0.9,
      age: 0,
      life: 0.64,
      dashed: false,
      additive: false,
    });
    rings.push({
      kind: "circle",
      x: ox,
      y: oy,
      r0: 12,
      r1: maxR * 0.82,
      lineWidth: 1.5,
      color: "#ffe9b0",
      glowColor: "rgba(243, 208, 133, 0.35)",
      alpha: 0.62,
      age: 0,
      life: 0.58,
      dashed: true,
      additive: true,
    });
  }

  function spawnURTrailParticle(ox, oy, speedMin, speedMax) {
    const angle = rand(0, TAU);
    const speed = rand(speedMin, speedMax);
    const tint = pick(["#9ee8df", "#f4a8c9", "#ffe59c", "#cbb5ff", "#fff5e4"]);
    const sx = ox + Math.cos(angle) * rand(6, 20);
    const sy = oy + Math.sin(angle) * rand(6, 20);
    pushParticle({
      kind: "trail",
      x: sx,
      y: sy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - rand(15, 55),
      gravity: rand(26, 62),
      drag: rand(0.952, 0.968),
      curl: rand(-1.9, 1.9),
      size: rand(2.2, 3.8),
      color: tint,
      headColor: "#fffdf8",
      alpha: rand(0.82, 1),
      age: 0,
      life: rand(0.72, 1.25),
      points: [{ x: sx, y: sy }],
      maxPoints: 7,
      additive: true,
    });
  }

  function spawnURLingeringSpark(ox, oy, radiusSpread) {
    const angle = rand(0, TAU);
    const dist = rand(18, radiusSpread);
    const speed = rand(22, 95);
    pushParticle({
      kind: Math.random() < 0.6 ? "star" : "dust",
      x: ox + Math.cos(angle) * dist,
      y: oy + Math.sin(angle) * dist,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - rand(18, 48),
      gravity: rand(-10, 12),
      drag: 0.972,
      size: rand(3.2, 7.6),
      angle: rand(0, TAU),
      spin: rand(-2.4, 2.4),
      swayAmp: rand(14, 34),
      swayFreq: rand(1.8, 3.8),
      swayPhase: rand(0, TAU),
      twinkleFreq: rand(7, 14),
      twinklePhase: rand(0, TAU),
      color: pick(PALETTES.UR),
      glowColor: pick(["#9ee8df", "#f4a8c9", "#ffe59c"]),
      alpha: rand(0.72, 0.98),
      age: 0,
      life: rand(1.4, 2.35),
      additive: true,
    });
  }

  function spawnURBurst(ox, oy) {
    // Wave 1 (immediate): 36 prism foil + 24 stardust trails + 12 star flares = 72
    for (let i = 0; i < 36; i++) {
      spawnGoldFoilFlake(ox, oy, 115, 420, true);
    }
    for (let i = 0; i < 24; i++) {
      spawnURTrailParticle(ox, oy, 165, 420);
    }
    for (let i = 0; i < 12; i++) {
      const angle = (TAU * i) / 12 + rand(-0.12, 0.12);
      const speed = rand(230, 480);
      pushParticle({
        kind: "streak",
        x: ox + Math.cos(angle) * rand(8, 22),
        y: oy + Math.sin(angle) * rand(8, 22),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 34,
        drag: 0.945,
        size: rand(2.0, 3.4),
        length: rand(26, 48),
        color: pick(PALETTES.UR),
        glowColor: "#f4a8c9",
        alpha: 0.95,
        age: 0,
        life: rand(0.55, 0.92),
        additive: true,
      });
    }

    // Radial iridescent mother-of-pearl light beams
    const beamCount = 14;
    const beamReach = Math.hypot(viewWidth, viewHeight) * 0.5;
    for (let i = 0; i < beamCount; i++) {
      const baseAngle = (TAU * i) / beamCount + rand(-0.09, 0.09);
      const midColors = [
        "rgba(158, 232, 223, 0.42)",
        "rgba(244, 168, 201, 0.42)",
        "rgba(255, 229, 156, 0.42)",
        "rgba(203, 181, 255, 0.40)",
      ];
      beams.push({
        x: ox,
        y: oy,
        angle: baseAngle,
        angularVel: (i % 2 === 0 ? 1 : -1) * rand(0.08, 0.24),
        spread: rand(0.042, 0.095),
        maxLength: beamReach * rand(0.72, 1.08),
        colorInner: "rgba(255, 250, 240, 0.95)",
        colorMid: midColors[i % midColors.length],
        alpha: rand(0.18, 0.3),
        age: 0,
        life: rand(0.72, 1.02),
      });
    }

    // Double elliptical shockwaves + central pearl halo
    const maxR = Math.min(viewWidth, viewHeight) * 0.48;
    rings.push({
      kind: "ellipse",
      x: ox,
      y: oy,
      rx0: 22,
      rx1: maxR * 1.06,
      aspectY: 0.46,
      rotation: -0.46,
      lineWidth: 3.2,
      color: "#f6c1d8",
      secondaryColor: "#a2ede3",
      glowColor: "rgba(244, 168, 201, 0.52)",
      alpha: 0.92,
      age: 0,
      life: 0.78,
      additive: true,
    });
    rings.push({
      kind: "circle",
      x: ox,
      y: oy,
      r0: 14,
      r1: maxR * 0.78,
      lineWidth: 2.0,
      color: "#fff2d2",
      glowColor: "rgba(255, 229, 156, 0.45)",
      alpha: 0.75,
      age: 0,
      life: 0.62,
      dashed: true,
      additive: true,
    });

    // Scheduled Wave 2 (+0.09s): second crossed elliptical shockwave
    pendingWaves.push({
      delay: 0.09,
      run() {
        rings.push({
          kind: "ellipse",
          x: ox,
          y: oy,
          rx0: 18,
          rx1: maxR * 0.98,
          aspectY: 0.48,
          rotation: 0.42,
          lineWidth: 2.8,
          color: "#a2ede3",
          secondaryColor: "#ffe59c",
          glowColor: "rgba(158, 232, 223, 0.52)",
          alpha: 0.88,
          age: 0,
          life: 0.78,
          additive: true,
        });
      },
    });

    // Scheduled Wave 3 (+0.15s): second confetti + stardust + lingering shimmer wave (+44 particles)
    pendingWaves.push({
      delay: 0.15,
      run() {
        for (let i = 0; i < 24; i++) {
          spawnGoldFoilFlake(ox, oy, 80, 320, true);
        }
        for (let i = 0; i < 8; i++) {
          spawnURTrailParticle(ox, oy, 120, 300);
        }
        for (let i = 0; i < 12; i++) {
          spawnURLingeringSpark(ox, oy, 54);
        }
      },
    });

    // Scheduled Wave 4 (+0.32s): lingering shimmer sparks (+18 particles, total 134 >= 100)
    pendingWaves.push({
      delay: 0.32,
      run() {
        for (let i = 0; i < 18; i++) {
          spawnURLingeringSpark(ox, oy, Math.min(viewWidth, viewHeight) * 0.24);
        }
      },
    });
  }

  function spawnAuraMote(aura) {
    const rect = aura.element ? resolveRect(aura.element) : aura.rect;
    if (!rect) return;

    const isUR = aura.grade === "UR";
    // Distribute around card perimeter so motes frame the card cleanly
    const side = Math.random();
    let x;
    let y;
    let vx;
    let vy;
    const pad = rand(-4, 12);

    if (side < 0.36) {
      // Left edge
      x = rect.left - pad;
      y = rect.top + rand(0.06, 0.94) * rect.height;
      vx = rand(-14, -2);
      vy = rand(-28, -12);
    } else if (side < 0.72) {
      // Right edge
      x = rect.left + rect.width + pad;
      y = rect.top + rand(0.06, 0.94) * rect.height;
      vx = rand(2, 14);
      vy = rand(-28, -12);
    } else if (side < 0.9) {
      // Top edge
      x = rect.left + rand(0.06, 0.94) * rect.width;
      y = rect.top - pad;
      vx = rand(-10, 10);
      vy = rand(-32, -14);
    } else {
      // Bottom rim rising gently
      x = rect.left + rand(0.08, 0.92) * rect.width;
      y = rect.top + rect.height + rand(-2, 8);
      vx = rand(-10, 10);
      vy = rand(-24, -10);
    }

    const isStar = Math.random() < (isUR ? 0.42 : 0.28);
    const color = isUR ? pick(PALETTES.UR) : pick(PALETTES.SSR);
    const glowColor = isUR
      ? pick(["#9ee8df", "#f4a8c9", "#cbb5ff", "#ffe59c"])
      : "#e6bb77";

    pushParticle({
      kind: isStar ? "star" : "dust",
      x,
      y,
      vx,
      vy,
      gravity: -3,
      drag: 0.992,
      size: isStar ? rand(2.8, 5.6) : rand(1.4, 3.0),
      angle: rand(0, TAU),
      spin: rand(-1.4, 1.4),
      swayAmp: rand(8, 22),
      swayFreq: rand(1.3, 2.6),
      swayPhase: rand(0, TAU),
      twinkleFreq: rand(3.5, 7.5),
      twinklePhase: rand(0, TAU),
      color,
      glowColor,
      alpha: isUR ? rand(0.55, 0.88) : rand(0.48, 0.82),
      fadeInRatio: 0.24,
      age: 0,
      life: rand(1.9, 3.2),
      additive: true,
    });
  }

  // --- Update & Render Loop ---

  function update(dt) {
    elapsedSec += dt;

    // 0. Update foil-dissolve edge shedders
    for (let i = shedders.length - 1; i >= 0; i--) {
      const sh = shedders[i];
      if (sh.cancelled) {
        shedders.splice(i, 1);
        continue;
      }
      sh.age += dt;
      sh.carry += dt;
      const k = clamp(sh.age / sh.duration, 0, 1);
      while (sh.carry >= 0.028) {
        sh.carry -= 0.028;
        const box = sh.element ? resolveRect(sh.element) : sh.rect;
        if (box) {
          const y = box.top + box.height * k;
          for (let j = 0; j < 7; j++) {
            emitInternal(box.left + box.width * Math.random(), y, 1, {
              colors: CEREMONY_COLORS.UR,
              angle: -Math.PI / 2,
              spread: 1.5,
              speed: [40, 165],
              life: [0.65, 1.35],
              size: [1.3, 3.2],
              gravity: -58,
              drag: 1.6,
            });
          }
        }
      }
      if (sh.age >= sh.duration) {
        shedders.splice(i, 1);
      }
    }

    // 1. Trigger scheduled delayed waves
    for (let i = pendingWaves.length - 1; i >= 0; i--) {
      const wave = pendingWaves[i];
      wave.delay -= dt;
      if (wave.delay <= 0) {
        pendingWaves.splice(i, 1);
        wave.run();
      }
    }

    // 2. Emit ambient aura motes
    if (activeAura) {
      if (activeAura.element && !activeAura.element.isConnected) {
        activeAura = null;
        auraCarry = 0;
      } else {
        const interval = activeAura.grade === "UR" ? 0.095 : 0.135;
        auraCarry += dt;
        let spawned = 0;
        while (auraCarry >= interval && spawned < 3) {
          auraCarry -= interval;
          spawnAuraMote(activeAura);
          spawned++;
        }
        if (auraCarry > interval * 2) auraCarry = 0;
      }
    }

    // 3. Update flowing aurora bands
    for (let i = bands.length - 1; i >= 0; i--) {
      const b = bands[i];
      b.age += dt;
      if (b.age >= b.duration) {
        bands.splice(i, 1);
      }
    }

    // 4. Update rising bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.age += dt;
      if (b.age >= b.life) {
        bubbles.splice(i, 1);
      }
    }

    // 5. Update flashes
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.age += dt;
      if (f.age >= f.duration) {
        flashes.splice(i, 1);
      }
    }

    // 6. Update radial beams
    for (let i = beams.length - 1; i >= 0; i--) {
      const b = beams[i];
      b.age += dt;
      if (b.age >= b.life) {
        beams.splice(i, 1);
        continue;
      }
      b.angle += b.angularVel * dt;
    }

    // 7. Update shockwave rings (supports delayed negative age)
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.age += dt;
      if (r.age >= r.life) {
        rings.splice(i, 1);
      }
    }

    // 8. Update 100bcards multi-channel directional motes
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.age += dt;
      if (m.age >= m.life) {
        motes.splice(i, 1);
        continue;
      }
      if (m.age < 0) continue;
      const damp = Math.exp(-m.drag * dt);
      m.vx *= damp;
      m.vy = m.vy * damp + m.gravity * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.confetti) {
        m.rot += m.turn * dt;
        m.flipPhase += m.flip * dt;
      }
    }

    // 9. Update legacy physics particles
    const step60 = dt * 60;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }

      const dragFactor = Math.pow(p.drag, step60);
      p.vx *= dragFactor;
      p.vy *= dragFactor;
      p.vy += p.gravity * dt;

      if (p.curl) {
        const ax = -p.vy * p.curl * dt;
        const ay = p.vx * p.curl * dt;
        p.vx += ax;
        p.vy += ay;
      }

      let swayDx = 0;
      if (p.swayAmp) {
        swayDx = Math.cos(p.age * p.swayFreq + p.swayPhase) * p.swayAmp * dt;
      }

      p.x += p.vx * dt + swayDx;
      p.y += p.vy * dt;

      if (p.spin) p.angle += p.spin * dt;
      if (p.flipSpeed) p.flipPhase += p.flipSpeed * dt;

      if (p.kind === "trail") {
        p.points.push({ x: p.x, y: p.y });
        if (p.points.length > p.maxPoints) {
          p.points.shift();
        }
      }
    }
  }

  function renderFlashes() {
    for (let i = 0; i < flashes.length; i++) {
      const f = flashes[i];
      const t = clamp(f.age / f.duration, 0, 1);
      const env =
        t < 0.18
          ? easeOutCubic(t / 0.18)
          : Math.pow(1 - (t - 0.18) / 0.82, 1.75);
      const alpha = f.maxAlpha * env;
      if (alpha <= 0.002) continue;

      const cx = viewWidth * 0.5;
      const cy = viewHeight * 0.47;
      const radius = Math.hypot(viewWidth, viewHeight) * (0.58 + 0.14 * t);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);

      if (f.grade === "UR") {
        grad.addColorStop(0, `rgba(255, 252, 245, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.24, `rgba(176, 238, 229, ${(alpha * 0.78).toFixed(3)})`);
        grad.addColorStop(0.52, `rgba(244, 174, 206, ${(alpha * 0.56).toFixed(3)})`);
        grad.addColorStop(0.78, `rgba(208, 184, 252, ${(alpha * 0.28).toFixed(3)})`);
        grad.addColorStop(1, "rgba(208, 184, 252, 0)");
      } else if (f.grade === "SSR") {
        grad.addColorStop(0, `rgba(255, 251, 230, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.32, `rgba(245, 212, 138, ${(alpha * 0.76).toFixed(3)})`);
        grad.addColorStop(0.68, `rgba(218, 158, 68, ${(alpha * 0.34).toFixed(3)})`);
        grad.addColorStop(1, "rgba(218, 158, 68, 0)");
      } else if (f.grade === "SR") {
        grad.addColorStop(0, `rgba(248, 238, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.42, `rgba(182, 146, 232, ${(alpha * 0.62).toFixed(3)})`);
        grad.addColorStop(1, "rgba(140, 104, 198, 0)");
      } else if (f.grade === "R") {
        grad.addColorStop(0, `rgba(236, 248, 255, ${alpha.toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(142, 194, 226, ${(alpha * 0.5).toFixed(3)})`);
        grad.addColorStop(1, "rgba(142, 194, 226, 0)");
      } else {
        grad.addColorStop(0, `rgba(255, 248, 228, ${alpha.toFixed(3)})`);
        grad.addColorStop(1, "rgba(243, 208, 133, 0)");
      }

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
      ctx.restore();
    }
  }

  function renderBeams() {
    if (!beams.length) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      const t = clamp(b.age / b.life, 0, 1);
      const grow = easeOutCubic(Math.min(1, t / 0.3));
      const fade = t < 0.2 ? t / 0.2 : Math.pow(1 - (t - 0.2) / 0.8, 1.5);
      const len = b.maxLength * (0.35 + 0.65 * grow);
      const halfSpread = b.spread * (0.75 + 0.4 * t);

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.globalAlpha = b.alpha * fade;

      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, len);
      grad.addColorStop(0, b.colorInner);
      grad.addColorStop(0.35, b.colorMid);
      grad.addColorStop(1, "rgba(255,255,255,0)");

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(-halfSpread) * len, Math.sin(-halfSpread) * len);
      ctx.lineTo(Math.cos(halfSpread) * len, Math.sin(halfSpread) * len);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function renderRings() {
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      if (r.age < 0) continue;
      const t = clamp(r.age / r.life, 0, 1);
      const eased = easeOutQuart(t);
      const fade = Math.pow(1 - t, 1.45);
      const alpha = r.alpha * fade;
      if (alpha <= 0.005) continue;

      ctx.save();
      if (r.additive) ctx.globalCompositeOperation = "lighter";

      if (r.kind === "circle") {
        const radius = r.r0 + (r.r1 - r.r0) * eased;
        const lw = Math.max(0.6, r.lineWidth * (1 - 0.55 * t));

        if (r.inkOutline) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, radius + lw * 0.9, 0, TAU);
          ctx.strokeStyle = r.inkOutline;
          ctx.lineWidth = lw * 1.15;
          ctx.globalAlpha = alpha * 0.75;
          ctx.stroke();
        }

        if (r.glowColor) {
          ctx.beginPath();
          ctx.arc(r.x, r.y, radius, 0, TAU);
          ctx.strokeStyle = r.glowColor;
          ctx.lineWidth = lw * 3.4;
          ctx.globalAlpha = alpha * 0.55;
          ctx.stroke();
        }

        ctx.beginPath();
        if (r.dashed) ctx.setLineDash([5, 7]);
        ctx.arc(r.x, r.y, radius, 0, TAU);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = lw;
        ctx.globalAlpha = alpha;
        ctx.stroke();
      } else if (r.kind === "ellipse") {
        const rx = r.rx0 + (r.rx1 - r.rx0) * eased;
        const ry = rx * r.aspectY;
        const lw = Math.max(0.7, r.lineWidth * (1 - 0.5 * t));

        ctx.translate(r.x, r.y);
        ctx.rotate(r.rotation + t * 0.08);

        if (r.glowColor) {
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
          ctx.strokeStyle = r.glowColor;
          ctx.lineWidth = lw * 3.6;
          ctx.globalAlpha = alpha * 0.45;
          ctx.stroke();
        }

        const grad = ctx.createLinearGradient(-rx, -ry, rx, ry);
        grad.addColorStop(0, r.color);
        grad.addColorStop(0.5, "#fff8ec");
        grad.addColorStop(1, r.secondaryColor || r.color);

        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
        ctx.strokeStyle = grad;
        ctx.lineWidth = lw;
        ctx.globalAlpha = alpha;
        ctx.stroke();

        // Subtle inner echo ellipse
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 0.88, ry * 0.88, 0, 0, TAU);
        ctx.strokeStyle = r.secondaryColor || r.color;
        ctx.lineWidth = lw * 0.45;
        ctx.globalAlpha = alpha * 0.52;
        ctx.stroke();
      } else if (r.kind === "stamp") {
        const scale = 0.88 + 0.72 * eased;
        const w = r.w * scale;
        const h = r.h * scale;
        const lw = Math.max(0.8, r.lineWidth * (1 - 0.5 * t));

        ctx.translate(r.x, r.y);
        ctx.rotate(r.rotation);
        drawRoundedRectPath(ctx, -w * 0.5, -h * 0.5, w, h, 4);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = lw;
        ctx.globalAlpha = alpha;
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  function renderParticles() {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const t = clamp(p.age / p.life, 0, 1);

      let alphaEnv;
      if (p.fadeInRatio) {
        if (t < p.fadeInRatio) {
          alphaEnv = easeOutCubic(t / p.fadeInRatio);
        } else {
          const outT = (t - p.fadeInRatio) / (1 - p.fadeInRatio);
          alphaEnv = Math.pow(1 - outT, 1.35);
        }
      } else {
        alphaEnv = t < 0.08 ? t / 0.08 : Math.pow(1 - (t - 0.08) / 0.92, 1.4);
      }

      if (p.twinkleFreq) {
        alphaEnv *= 0.62 + 0.38 * Math.sin(p.age * p.twinkleFreq + p.twinklePhase);
      }

      const alpha = p.alpha * alphaEnv;
      if (alpha <= 0.01) continue;

      ctx.save();
      if (p.additive) ctx.globalCompositeOperation = "lighter";

      if (p.kind === "dust") {
        // Soft outer halo + crisp core (faster & cleaner than shadowBlur)
        ctx.globalAlpha = alpha * 0.32;
        ctx.fillStyle = p.glowColor || p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2.2, 0, TAU);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
      } else if (p.kind === "star") {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const s = p.size * (0.78 + 0.22 * (1 - t));

        ctx.globalAlpha = alpha * 0.32;
        ctx.fillStyle = p.glowColor || p.color;
        ctx.beginPath();
        ctx.arc(0, 0, s * 1.15, 0, TAU);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        drawFourPointStar(ctx, s, 0.22);
      } else if (p.kind === "streak") {
        const speed = Math.hypot(p.vx, p.vy);
        const heading = Math.atan2(p.vy, p.vx);
        const len = Math.max(4, p.length * (0.45 + 0.55 * Math.min(speed / 280, 1.25)) * (1 - 0.35 * t));
        const halfW = p.size * 0.5;

        ctx.translate(p.x, p.y);
        ctx.rotate(heading);

        // Soft sheath
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = p.glowColor || p.color;
        ctx.beginPath();
        ctx.moveTo(halfW * 2.2, 0);
        ctx.lineTo(-len * 1.05, -halfW * 2.1);
        ctx.lineTo(-len * 1.05, halfW * 2.1);
        ctx.closePath();
        ctx.fill();

        // Crisp tapered core
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(halfW * 1.4, 0);
        ctx.lineTo(-len * 0.22, -halfW);
        ctx.lineTo(-len, 0);
        ctx.lineTo(-len * 0.22, halfW);
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === "foil") {
        // Pseudo-3D tumbling foil flake using cos/sin width & shear scaling
        const cosF = Math.cos(p.flipPhase);
        const sinF = Math.sin(p.flipPhase);
        const widthScale = Math.max(0.11, Math.abs(cosF));
        const heightScale = 0.78 + 0.22 * Math.abs(sinF);

        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.transform(widthScale, sinF * 0.18, 0, heightScale, 0, 0);

        const hw = p.w * 0.5;
        const hh = p.h * 0.5;
        const cut = p.cut;

        let fill;
        if (p.iridescent) {
          fill = prismColor(p.hueOffset + p.flipPhase * 0.45, 1);
        } else {
          fill = cosF >= 0 ? p.colorFront : p.colorBack;
        }

        ctx.globalAlpha = alpha;
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.moveTo(-hw + hw * cut, -hh);
        ctx.lineTo(hw, -hh + hh * cut);
        ctx.lineTo(hw - hw * cut, hh);
        ctx.lineTo(-hw, hh - hh * cut);
        ctx.closePath();
        ctx.fill();

        // Bright specular reflection flash as flake turns across light angle
        const glint = Math.pow(Math.abs(cosF), 4);
        if (glint > 0.35) {
          ctx.globalAlpha = alpha * (glint - 0.35) * 0.95;
          ctx.fillStyle = p.iridescent ? "#ffffff" : "#fffcf0";
          ctx.fill();
        }
      } else if (p.kind === "trail") {
        const pts = p.points;
        const count = pts.length;
        if (count >= 2) {
          ctx.lineCap = "round";
          for (let j = 1; j < count; j++) {
            const frac = j / (count - 1);
            ctx.beginPath();
            ctx.moveTo(pts[j - 1].x, pts[j - 1].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(0.5, p.size * frac);
            ctx.globalAlpha = alpha * frac * 0.85;
            ctx.stroke();
          }
        }
        // Luminous spark head
        ctx.globalAlpha = alpha * 0.4;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 1.9, 0, TAU);
        ctx.fill();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.headColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.72, 0, TAU);
        ctx.fill();
      } else if (p.kind === "ink") {
        const speed = Math.hypot(p.vx, p.vy);
        const heading = Math.atan2(p.vy, p.vx);
        const stretch = 1 + Math.min(speed / 240, 1.35);

        ctx.translate(p.x, p.y);
        ctx.rotate(heading);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * stretch, p.size * (0.92 / Math.sqrt(stretch)), 0, 0, TAU);
        ctx.fill();

        // Subtle wet cinnabar sheen
        if (p.size > 2.2) {
          ctx.globalAlpha = alpha * 0.34;
          ctx.fillStyle = "#f28e72";
          ctx.beginPath();
          ctx.arc(-p.size * 0.18, -p.size * 0.18, p.size * 0.34, 0, TAU);
          ctx.fill();
        }
      }

      ctx.restore();
    }
  }

  function renderBands() {
    if (!bands.length) return;
    const w = viewWidth;
    const h = viewHeight;
    const t = elapsedSec;
    const step = w < 520 ? 12 : 8;

    ctx.save();
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i];
      if (b.age < 0) continue;
      const u = easeInOutCubic(clamp(b.age / b.duration, 0, 1));
      const th = b.thick * h;
      const lead = h + b.amp * 2 - u * (h + th + b.amp * 4);
      const cols = b.colors && b.colors.length ? b.colors : CEREMONY_COLORS.UR;

      const grad = ctx.createLinearGradient(0, lead, 0, lead + th);
      grad.addColorStop(0, colorWithAlpha(cols[0], 0));
      const span = Math.max(1, cols.length - 1);
      for (let c = 0; c < cols.length; c++) {
        grad.addColorStop(0.2 + (0.6 * c) / span, cols[c]);
      }
      grad.addColorStop(1, colorWithAlpha(cols[cols.length - 1], 0));

      ctx.globalAlpha = b.alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      let lastX = 0;
      for (let x = 0; x <= w + step; x += step) {
        const y =
          lead +
          b.amp * Math.sin(x * 0.012 + t * 2.2 + b.phase) +
          b.amp * 0.45 * Math.sin(x * 0.031 - t * 3.1 + b.phase * 2);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        lastX = x;
      }
      for (let x = lastX; x >= 0; x -= step) {
        const y =
          lead +
          th +
          b.amp * Math.sin(x * 0.014 - t * 2 + b.phase + 1.3) +
          b.amp * 0.4 * Math.sin(x * 0.027 + t * 2.6);
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLuminousMote(x, y, radius, color, alpha, isStar) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(radius) || radius <= 0.15 || alpha <= 0.008) {
      return;
    }
    ctx.globalAlpha = Math.min(1, alpha * 0.32);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, radius * (isStar ? 2.4 : 2.1), 0, TAU);
    ctx.fill();

    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillStyle = color;
    if (isStar) {
      const k = radius * 2.25;
      ctx.beginPath();
      ctx.moveTo(x, y - k);
      ctx.quadraticCurveTo(x, y, x + k, y);
      ctx.quadraticCurveTo(x, y, x, y + k);
      ctx.quadraticCurveTo(x, y, x - k, y);
      ctx.quadraticCurveTo(x, y, x, y - k);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fill();
    }
  }

  function renderBubbles() {
    if (!bubbles.length) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      if (b.age < 0) continue;
      const q = clamp(b.age / b.life, 0, 1);
      const y = b.y + b.vy * b.age;
      const x = b.x + Math.sin(b.age * b.freq * Math.PI + b.phase) * b.amp;
      const pop = q > 0.86 ? (q - 0.86) / 0.14 : 0;
      const r = b.r * Math.min(1, b.age * 3) * (1 + pop * 0.45);
      const a = (q < 0.12 ? q / 0.12 : 1) * (1 - pop);
      if (r <= 0.2 || a <= 0.01) continue;
      drawLuminousMote(x, y, Math.min(r, 4.6), b.color, a * 0.9, b.r > 7.5);
    }
    ctx.restore();
  }

  function renderMotes() {
    if (!motes.length) return;
    ctx.save();
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      if (m.age < 0) continue;
      const t2 = clamp(m.age / m.life, 0, 1);
      const fade = t2 < 0.15 ? t2 / 0.15 : Math.pow(1 - t2, 1.3);
      const flicker = 0.8 + 0.2 * Math.sin(m.age * 9 + m.spin);
      const alpha = fade * flicker;
      if (alpha <= 0.01) continue;

      if (m.confetti) {
        const cosF = Math.cos(m.flipPhase);
        const w = m.size * 2.4;
        const h = m.size * 1.5;
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.rot);
        ctx.scale(Math.max(0.15, Math.abs(cosF)), 1);
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillStyle = m.color;
        ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        drawLuminousMote(m.x, m.y, m.size * (1.15 - 0.45 * t2), m.color, alpha, m.star);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function tick(now) {
    rafId = 0;
    if (destroyed || !ctx) return;

    const dt = lastTime ? clamp((now - lastTime) / 1000, 0.001, 0.05) : 1 / 60;
    lastTime = now;

    syncSize();
    update(dt);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (bands.length) renderBands();
    if (flashes.length) renderFlashes();
    if (beams.length) renderBeams();
    if (rings.length) renderRings();
    if (bubbles.length) renderBubbles();
    if (motes.length) renderMotes();
    if (particles.length) renderParticles();

    if (hasActiveWork()) {
      rafId = requestAnimationFrame(tick);
    } else {
      lastTime = 0;
    }
  }

  // --- 100bcards Multi-Channel Primitives ---

  function emitInternal(x, y, count, opts = {}) {
    const {
      colors = CEREMONY_COLORS.N,
      angle = -Math.PI / 2,
      spread = Math.PI,
      speed = [80, 400],
      life = [0.5, 1.2],
      size = [1.5, 4],
      gravity = 420,
      drag = 2,
      delay = 0,
      jitter = 0,
      confetti = false,
    } = opts;
    const palette = Array.isArray(colors) && colors.length ? colors : CEREMONY_COLORS.N;
    const isNarrow = viewWidth > 0 && viewWidth < 520;
    const n = Math.max(1, isNarrow ? Math.ceil(count * 0.65) : Math.round(count));
    const speedMin = Array.isArray(speed) ? speed[0] : Number(speed) || 80;
    const speedMax = Array.isArray(speed) ? speed[1] : speedMin;
    const lifeMin = Array.isArray(life) ? life[0] : Number(life) || 0.6;
    const lifeMax = Array.isArray(life) ? life[1] : lifeMin;
    const sizeMin = Array.isArray(size) ? size[0] : Number(size) || 2;
    const sizeMax = Array.isArray(size) ? size[1] : sizeMin;

    for (let i = 0; i < n; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = rand(speedMin, speedMax);
      motes.push({
        x: x + (Math.random() - 0.5) * jitter,
        y: y + (Math.random() - 0.5) * jitter * 0.3,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        age: -delay - Math.random() * 0.06,
        life: rand(lifeMin, lifeMax),
        size: rand(sizeMin, sizeMax),
        gravity,
        drag,
        color: palette[(Math.random() * palette.length) | 0],
        spin: rand(0, TAU),
        star: !confetti && Math.random() < 0.24,
        confetti: Boolean(confetti),
        rot: rand(0, TAU),
        turn: (Math.random() - 0.5) * 14,
        flip: 6 + Math.random() * 10,
        flipPhase: rand(0, TAU),
      });
    }
    const cap = isNarrow ? 260 : MAX_MOTES;
    if (motes.length > cap) {
      motes.splice(0, motes.length - cap);
    }
  }

  function emit(x, y, count = 12, opts = {}) {
    if (destroyed || !ctx || isReducedMotion()) return;
    if (typeof document !== "undefined" && document.hidden) return;
    syncSize();
    const ox = Number.isFinite(x) ? x : viewWidth * 0.5;
    const oy = Number.isFinite(y) ? y : viewHeight * 0.5;
    emitInternal(ox, oy, count, opts);
    ensureLoop();
  }

  function ripples(x, y, colors, count = 3, maxRadius = 260, duration = 1.6, stagger = 0.26) {
    if (destroyed || !ctx || isReducedMotion()) return;
    syncSize();
    const ox = Number.isFinite(x) ? x : viewWidth * 0.5;
    const oy = Number.isFinite(y) ? y : viewHeight * 0.5;
    const palette = Array.isArray(colors) && colors.length ? colors : CEREMONY_COLORS.UR;
    const n = clamp(Math.round(Number(count) || 1), 1, 10);
    const span = Math.max(0.2, Number(duration) || 1.4);
    const gap = Math.max(0, Number(stagger) || 0);

    for (let i = 0; i < n; i++) {
      const col = palette[i % palette.length];
      rings.push({
        kind: "circle",
        x: ox,
        y: oy,
        r0: 12,
        r1: Math.max(40, (Number(maxRadius) || 260) * (1 - i * 0.07)),
        lineWidth: 1.8,
        color: col,
        glowColor: colorWithAlpha(col, 0.42),
        alpha: 0.68,
        age: -(i * gap),
        life: span,
        dashed: false,
        additive: true,
      });
    }
    if (rings.length > 36) {
      rings.splice(0, rings.length - 36);
    }
    ensureLoop();
  }

  function bubble(x, y, count = 24, opts = {}) {
    if (destroyed || !ctx || isReducedMotion()) return;
    syncSize();
    const {
      colors = CEREMONY_COLORS.UR,
      spreadX = 80,
      spreadY = 18,
      size = [3, 10],
      rise = [40, 120],
      life = [1.8, 3.2],
      window: winSec = 0.8,
    } = opts;
    const palette = Array.isArray(colors) && colors.length ? colors : CEREMONY_COLORS.UR;
    const ox = Number.isFinite(x) ? x : viewWidth * 0.5;
    const oy = Number.isFinite(y) ? y : viewHeight;
    const isNarrow = viewWidth > 0 && viewWidth < 520;
    const n = Math.max(1, isNarrow ? Math.ceil(count * 0.65) : Math.round(count));

    for (let i = 0; i < n; i++) {
      bubbles.push({
        x: ox + (Math.random() - 0.5) * 2 * spreadX,
        y: oy + (Math.random() - 0.5) * 2 * spreadY,
        r: rand(size[0], size[1]),
        vy: -rand(rise[0], rise[1]),
        amp: rand(3, 11),
        freq: rand(0.8, 2.2),
        phase: rand(0, TAU),
        age: -Math.random() * Math.max(0, winSec),
        life: rand(life[0], life[1]),
        color: palette[(Math.random() * palette.length) | 0],
      });
    }
    const cap = isNarrow ? 65 : MAX_BUBBLES;
    if (bubbles.length > cap) {
      bubbles.splice(0, bubbles.length - cap);
    }
    ensureLoop();
  }

  function band(colors, opts = {}) {
    if (destroyed || !ctx || isReducedMotion()) return;
    syncSize();
    const {
      duration = 1.6,
      thick = 0.55,
      amp = 18,
      alpha = 0.78,
      delay = 0,
    } = opts;
    const palette = Array.isArray(colors) && colors.length ? colors : CEREMONY_COLORS.UR;
    bands.push({
      colors: palette,
      duration: Math.max(0.3, duration),
      thick: clamp(thick, 0.12, 1.8),
      amp: clamp(amp, 4, 48),
      alpha: clamp(alpha, 0.08, 1),
      age: -Math.max(0, delay),
      phase: rand(0, TAU),
    });
    if (bands.length > MAX_BANDS) {
      bands.shift();
    }
    ensureLoop();
  }

  function floatDots(x, y, grade = "N", count = 30, spread = 120) {
    if (destroyed || !ctx || isReducedMotion()) return;
    const g = normalizeGrade(grade);
    const cols = CEREMONY_COLORS[g] || CEREMONY_COLORS.N;
    emit(x, y, count, {
      colors: cols,
      angle: -Math.PI / 2,
      spread: TAU,
      speed: [20, 140],
      life: [1.4, 3.0],
      size: [1.4, 3.8],
      gravity: -34,
      drag: 1.4,
      jitter: spread,
    });
  }

  function burstFx(rect, grade = "N") {
    if (destroyed || !ctx || isReducedMotion()) return;
    syncSize();
    const g = normalizeGrade(grade);
    const tier = GRADE_INDEX[g] ?? 0;
    const box = resolveRect(rect);
    const ox = box ? box.left + box.width * 0.5 : viewWidth * 0.5;
    const oy = box ? box.top + box.height * 0.15 : viewHeight * 0.36;
    const w = box ? box.width : 180;
    const cols = CEREMONY_COLORS[g] || CEREMONY_COLORS.N;
    const big = Math.max(viewWidth, viewHeight);

    ripples(ox, oy, cols, 2 + Math.min(tier, 2), big * (0.28 + tier * 0.08), 1.35, 0.2);
    emit(ox, oy, 28 + tier * 20, {
      colors: cols,
      angle: -Math.PI / 2,
      spread: 2.3,
      speed: [90, 410 + tier * 58],
      life: [0.75, 1.5 + tier * 0.18],
      size: [1.3, 3.5],
      gravity: -36,
      drag: 2.1,
      jitter: w * 0.62,
    });
    if (tier >= 1) {
      flash(g);
    }
    ensureLoop();
  }

  function shedFoil(rect, durationMs = 1100) {
    const noop = () => {};
    if (destroyed || !ctx || isReducedMotion()) return noop;
    syncSize();
    const box = resolveRect(rect);
    if (!box) return noop;

    const isEl = typeof Element !== "undefined" && rect instanceof Element;
    const entry = {
      element: isEl ? rect : null,
      rect: {
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
      },
      age: 0,
      carry: 0.028, // emit immediately on first frame
      duration: Math.max(0.15, (Number(durationMs) || 1100) / 1000),
      cancelled: false,
    };
    shedders.push(entry);
    ensureLoop();

    return () => {
      entry.cancelled = true;
    };
  }

  // --- Public Controller API ---

  function burst(grade, origin) {
    if (destroyed || !ctx || isReducedMotion()) return;
    const g = normalizeGrade(grade);
    const { x, y } = resolveOrigin(origin);

    if (g === "UR") {
      spawnURBurst(x, y);
    } else if (g === "SSR") {
      spawnSSRBurst(x, y);
    } else if (g === "SR") {
      spawnSRBurst(x, y);
    } else if (g === "R") {
      spawnPaperDustBurst(x, y, true);
    } else {
      spawnPaperDustBurst(x, y, false);
    }

    ensureLoop();
  }

  function emitTearSparks(progress, rect, grade) {
    if (destroyed || !ctx || isReducedMotion()) return;
    const box = resolveRect(rect);
    if (!box) return;

    const p = clamp(Number(progress) || 0, 0, 1);
    const p2 = p * p;
    const x = box.left + box.width * p;
    const y = box.top + box.height * 0.165;
    const g = grade ? normalizeGrade(grade) : null;

    // Non-linear escalation as pull crosses 0.35 -> 0.70 -> 1.0
    const intensity = 0.58 + 0.38 * p + 0.56 * p2;
    const baseCount = g === "UR" ? 6 : g === "SSR" ? 5 : g === "SR" ? 4 : 3;
    const bonusCount = p > 0.7 ? 3 : p > 0.35 ? 1 : 0;
    const count = baseCount + bonusCount;

    let palette = PALETTES.TEAR_DEFAULT;
    let glow = "#f3d085";
    if (g === "UR") {
      palette = PALETTES.UR;
      glow = prismColor(p * PALETTES.UR_PRISM.length, 1);
    } else if (g === "SSR") {
      palette = PALETTES.SSR;
      glow = "#f7c768";
    } else if (g === "SR") {
      palette = PALETTES.SR;
      glow = "#b38de3";
    } else if (g === "R") {
      palette = PALETTES.R;
      glow = "#8ec2e2";
    }

    for (let i = 0; i < count; i++) {
      // Spray slightly back-left & upward/downward from the advancing tear seam
      const upward = i % 3 !== 0;
      const angle = upward
        ? rand(-Math.PI * 0.92, -Math.PI * 0.25)
        : rand(Math.PI * 0.32, Math.PI * 0.88);
      const speed = rand(52, 196) * intensity;
      const isStar = (g === "SR" || g === "SSR" || g === "UR") && p > 0.45 && i === count - 1;
      const isStreak = !isStar && i < Math.ceil(count * 0.65);

      pushParticle({
        kind: isStar ? "star" : isStreak ? "streak" : "dust",
        x: x + rand(-3, 3),
        y: y + rand(-2.5, 2.5),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(10, 38),
        gravity: isStreak ? 210 : isStar ? 40 : 70,
        drag: 0.935,
        size: isStar ? rand(3.8, 6.8) * (0.8 + 0.4 * p) : isStreak ? rand(1.1, 2.2) : rand(1.4, 2.8),
        length: rand(8, 20) * intensity,
        angle: rand(0, TAU),
        spin: rand(-3.5, 3.5),
        twinkleFreq: isStar ? rand(10, 16) : 0,
        twinklePhase: rand(0, TAU),
        color:
          g === "UR"
            ? prismColor(p * 6 + i * 0.7, 1)
            : pick(palette),
        glowColor: glow,
        alpha: rand(0.75, 1),
        age: 0,
        life: isStar ? rand(0.38, 0.65) : rand(0.24, 0.52),
        additive: true,
      });
    }

    // Hot ember right at the active tear point (intensifies near threshold)
    pushParticle({
      kind: "dust",
      x,
      y,
      vx: rand(-14, 14),
      vy: rand(-22, 8),
      gravity: 10,
      drag: 0.9,
      size: rand(2.2, 4.2) * intensity,
      color: "#fffef2",
      glowColor: glow,
      alpha: Math.min(1, 0.82 + 0.18 * p),
      age: 0,
      life: 0.18 + 0.06 * p,
      additive: true,
    });

    ensureLoop();
  }

  function emitOmenShift(rect, fromGrade = "SR", toGrade = "SSR") {
    if (destroyed || !ctx || isReducedMotion()) return;
    syncSize();
    const box = resolveRect(rect);
    const ox = box ? box.left + box.width * 0.58 : viewWidth * 0.5;
    const oy = box ? box.top + box.height * 0.165 : viewHeight * 0.42;

    const toG = normalizeGrade(toGrade);
    const fromG = normalizeGrade(fromGrade);
    const isUR = toG === "UR";
    const palette = PALETTES[toG] || PALETTES.SSR;
    const fromPalette = PALETTES[fromG] || PALETTES.SR;
    const primaryGlow = isUR ? "#f4a8c9" : toG === "SSR" ? "#f6c45a" : "#c094f5";

    // 1. Explosive horizontal seam-crack streaks shooting outward along the tear line
    const seamStreaks = isUR ? 24 : 18;
    for (let i = 0; i < seamStreaks; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const spreadAngle = side > 0 ? rand(-0.42, 0.42) : Math.PI + rand(-0.42, 0.42);
      const speed = rand(210, isUR ? 520 : 420);
      pushParticle({
        kind: "streak",
        x: ox + rand(-18, 18),
        y: oy + rand(-3, 3),
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed - rand(8, 30),
        gravity: 55,
        drag: 0.935,
        size: rand(1.8, 3.2),
        length: rand(22, 46),
        color: isUR
          ? prismColor(i * 0.65, 1)
          : i % 4 === 0
            ? "#fffbe6"
            : pick(palette),
        glowColor: primaryGlow,
        alpha: 0.98,
        age: 0,
        life: rand(0.36, 0.68),
        additive: true,
      });
    }

    // 2. Crown of 4-point star flares & shimmering foil fragments marking the tier shift
    const starCount = isUR ? 18 : 12;
    for (let i = 0; i < starCount; i++) {
      const angle = (TAU * i) / starCount + rand(-0.18, 0.18);
      const speed = rand(75, isUR ? 275 : 220);
      pushParticle({
        kind: "star",
        x: ox + Math.cos(angle) * rand(4, 14),
        y: oy + Math.sin(angle) * rand(2, 10),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(18, 54),
        gravity: 28,
        drag: 0.95,
        size: rand(4.5, isUR ? 9.5 : 7.8),
        angle: rand(0, TAU),
        spin: rand(-4.5, 4.5),
        swayAmp: rand(8, 20),
        swayFreq: rand(3, 5),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(10, 16),
        twinklePhase: rand(0, TAU),
        color: i < 3 ? pick(fromPalette) : isUR ? pick(PALETTES.UR) : "#fff8db",
        glowColor: primaryGlow,
        alpha: 0.96,
        age: 0,
        life: rand(0.55, 1.05),
        additive: true,
      });
    }

    const flakeCount = isUR ? 20 : 14;
    for (let i = 0; i < flakeCount; i++) {
      spawnGoldFoilFlake(ox, oy, 85, 290, isUR);
    }

    // 3. Elliptical seam shockwave ring + crisp bright flash
    const maxR = Math.min(viewWidth, viewHeight) * (isUR ? 0.36 : 0.28);
    rings.push({
      kind: "ellipse",
      x: ox,
      y: oy,
      rx0: 14,
      rx1: maxR,
      aspectY: 0.34,
      rotation: 0,
      lineWidth: isUR ? 3.2 : 2.6,
      color: isUR ? "#a2ede3" : "#ffe89e",
      secondaryColor: isUR ? "#f4a8c9" : "#f5ba4a",
      glowColor: isUR ? "rgba(244, 168, 201, 0.56)" : "rgba(245, 186, 74, 0.55)",
      alpha: 0.94,
      age: 0,
      life: 0.52,
      additive: true,
    });

    if (toG === "SSR" || toG === "UR") {
      flashes.push({
        grade: toG,
        age: 0,
        duration: isUR ? 0.24 : 0.19,
        maxAlpha: isUR ? 0.38 : 0.28,
      });
    }

    ensureLoop();
  }

  function emitCardSnap(grade, origin) {
    if (destroyed || !ctx || isReducedMotion()) return;
    const g = normalizeGrade(grade);
    const { x, y } = resolveOrigin(origin);

    if (g === "SSR" || g === "UR") {
      // Snappy cascade highlight for high-rarity cards without full blocking burst
      const count = g === "UR" ? 28 : 22;
      const isUR = g === "UR";
      for (let i = 0; i < count; i++) {
        spawnGoldFoilFlake(x, y, 80, 260, isUR);
      }
      rings.push({
        kind: "circle",
        x,
        y,
        r0: 16,
        r1: Math.min(viewWidth, viewHeight) * 0.26,
        lineWidth: 2.2,
        color: isUR ? "#f6c1d8" : "#f8dc96",
        glowColor: isUR ? "rgba(158, 232, 223, 0.45)" : "rgba(243, 208, 133, 0.45)",
        alpha: 0.72,
        age: 0,
        life: 0.42,
        dashed: false,
        additive: true,
      });
      ensureLoop();
      return;
    }

    const isR = g === "R";
    const isSR = g === "SR";
    const palette = isSR ? PALETTES.SR : isR ? PALETTES.R : PALETTES.N;
    const glow = isSR ? "#b890ea" : isR ? "#8ec2e2" : "#e6cf9c";
    const count = isSR ? 20 : isR ? 16 : 11;

    for (let i = 0; i < count; i++) {
      const angle = (TAU * i) / count + rand(-0.24, 0.24);
      const speed = rand(isR || isSR ? 68 : 42, isSR ? 210 : isR ? 168 : 118);
      const isStar = (isR || isSR) && i % 3 === 0;
      pushParticle({
        kind: isStar ? "star" : "dust",
        x: x + Math.cos(angle) * rand(8, 22),
        y: y + Math.sin(angle) * rand(8, 22),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(6, 20),
        gravity: 22,
        drag: 0.92,
        size: isStar ? rand(3.2, 5.6) : rand(1.5, 3.0),
        angle: rand(0, TAU),
        spin: rand(-2.5, 2.5),
        twinkleFreq: isStar ? rand(8, 14) : 0,
        twinklePhase: rand(0, TAU),
        color: pick(palette),
        glowColor: glow,
        alpha: rand(0.62, 0.92),
        age: 0,
        life: rand(0.28, 0.52),
        additive: isR || isSR,
      });
    }

    rings.push({
      kind: "circle",
      x,
      y,
      r0: 14,
      r1: Math.min(viewWidth, viewHeight) * (isSR ? 0.22 : isR ? 0.18 : 0.14),
      lineWidth: isR || isSR ? 1.6 : 1.1,
      color: glow,
      glowColor: isSR ? "rgba(184, 144, 234, 0.34)" : isR ? "rgba(142, 194, 226, 0.3)" : "rgba(230, 187, 119, 0.18)",
      alpha: isSR ? 0.56 : isR ? 0.44 : 0.26,
      age: 0,
      life: 0.3,
      dashed: false,
      additive: isR || isSR,
    });

    ensureLoop();
  }

  function emitLevelToast(rect) {
    if (destroyed || !ctx || isReducedMotion()) return;
    syncSize();
    const box = resolveRect(rect);
    const cx = box ? box.left + box.width * 0.5 : viewWidth * 0.5;
    const cy = box ? box.top + box.height * 0.5 : 46;
    const halfW = box ? Math.max(40, box.width * 0.48) : 140;

    // 26 celebratory gold-and-jade confetti flakes spraying gently from left & right edges of toast
    for (let i = 0; i < 26; i++) {
      const fromEdge = i % 2 === 0 ? -1 : 1;
      const sx = cx + fromEdge * rand(halfW * 0.35, halfW * 0.98);
      const sy = cy + rand(-10, 10);
      const angle = fromEdge < 0
        ? rand(Math.PI * 0.62, Math.PI * 1.18)
        : rand(-Math.PI * 0.18, Math.PI * 0.38);
      const speed = rand(65, 215);
      pushParticle({
        kind: "foil",
        x: sx,
        y: sy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(28, 86),
        gravity: rand(120, 200),
        drag: rand(0.945, 0.968),
        w: rand(4.5, 8.8),
        h: rand(3.2, 6.2),
        cut: rand(0.14, 0.3),
        angle: rand(0, TAU),
        spin: rand(-6, 6),
        flipPhase: rand(0, TAU),
        flipSpeed: rand(6, 12),
        swayAmp: rand(18, 44),
        swayFreq: rand(2.5, 4.8),
        swayPhase: rand(0, TAU),
        iridescent: false,
        colorFront: pick(PALETTES.LEVEL_TOAST),
        colorBack: pick(PALETTES.LEVEL_TOAST_BACK),
        alpha: rand(0.82, 0.98),
        age: 0,
        life: rand(0.85, 1.45),
        additive: false,
      });
    }

    // 12 crisp golden-jade star glints framing the toast banner
    for (let i = 0; i < 12; i++) {
      const sx = cx + rand(-halfW * 1.02, halfW * 1.02);
      const sy = cy + rand(-14, 16);
      pushParticle({
        kind: "star",
        x: sx,
        y: sy,
        vx: rand(-45, 45),
        vy: rand(-48, 22),
        gravity: 22,
        drag: 0.955,
        size: rand(3.2, 6.2),
        angle: rand(0, TAU),
        spin: rand(-3, 3),
        swayAmp: rand(6, 16),
        swayFreq: rand(2.5, 4.5),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(8, 14),
        twinklePhase: rand(0, TAU),
        color: i % 3 === 0 ? "#a9eed4" : "#fff7d2",
        glowColor: i % 3 === 0 ? "#65bfa2" : "#f3c86e",
        alpha: 0.92,
        age: 0,
        life: rand(0.68, 1.15),
        additive: true,
      });
    }

    ensureLoop();
  }

  function emitChestBurst(rect) {
    if (destroyed || !ctx || isReducedMotion()) return;
    syncSize();
    const box = resolveRect(rect);
    const ox = box ? box.left + box.width * 0.5 : viewWidth * 0.5;
    const oy = box ? box.top + box.height * 0.5 : viewHeight * 0.25;

    const chestFront = ["#fff5c4", "#f8d36f", "#f2b844", "#8ce8c8", "#50c8a4", "#ffe89e"];
    const chestBack = ["#b47b22", "#348a72", "#9c6618"];

    // 36 golden-and-jade treasure foil flakes erupting upward from the chest lid
    for (let i = 0; i < 36; i++) {
      const spreadAngle = -Math.PI * 0.5 + rand(-1.28, 1.28);
      const speed = rand(125, 365);
      pushParticle({
        kind: "foil",
        x: ox + rand(-14, 14),
        y: oy + rand(-8, 8),
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed - rand(35, 95),
        gravity: rand(195, 290),
        drag: rand(0.948, 0.968),
        w: rand(5.2, 10.2),
        h: rand(3.8, 7.6),
        cut: rand(0.14, 0.3),
        angle: rand(0, TAU),
        spin: rand(-7.2, 7.2),
        flipPhase: rand(0, TAU),
        flipSpeed: rand(7, 14),
        swayAmp: rand(18, 42),
        swayFreq: rand(2.6, 5.0),
        swayPhase: rand(0, TAU),
        iridescent: false,
        colorFront: pick(chestFront),
        colorBack: pick(chestBack),
        alpha: rand(0.88, 1),
        age: 0,
        life: rand(0.95, 1.65),
        additive: false,
      });
    }

    // 10 crisp radial golden-jade treasure rays
    for (let i = 0; i < 10; i++) {
      const angle = (TAU * i) / 10 + rand(-0.18, 0.18);
      const speed = rand(165, 340);
      const isJade = i % 3 === 0;
      pushParticle({
        kind: "streak",
        x: ox + Math.cos(angle) * 6,
        y: oy + Math.sin(angle) * 6,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 40,
        drag: 0.938,
        size: rand(1.6, 2.7),
        length: rand(16, 30),
        color: isJade ? "#98f0d4" : "#fff2bc",
        glowColor: isJade ? "#50c8a4" : "#f2b844",
        alpha: 0.94,
        age: 0,
        life: rand(0.42, 0.72),
        additive: true,
      });
    }

    // 16 sparkling 4-point gold & jade star glints
    for (let i = 0; i < 16; i++) {
      const angle = rand(0, TAU);
      const speed = rand(48, 210);
      const isJade = i % 3 === 0;
      pushParticle({
        kind: "star",
        x: ox + rand(-14, 14),
        y: oy + rand(-10, 10),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(35, 85),
        gravity: 45,
        drag: 0.952,
        size: rand(3.8, 7.6),
        angle: rand(0, TAU),
        spin: rand(-3.4, 3.4),
        swayAmp: rand(8, 18),
        swayFreq: rand(2.5, 4.5),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(9, 15),
        twinklePhase: rand(0, TAU),
        color: isJade ? "#b5f7e0" : "#fff8da",
        glowColor: isJade ? "#52c9a6" : "#f3c86e",
        alpha: 0.95,
        age: 0,
        life: rand(0.75, 1.32),
        additive: true,
      });
    }

    // Expanding golden + dashed jade concentric shockwave rings
    const maxR = Math.min(viewWidth, viewHeight) * 0.28;
    rings.push({
      kind: "circle",
      x: ox,
      y: oy,
      r0: 10,
      r1: maxR,
      lineWidth: 3.0,
      color: "#f8dc96",
      glowColor: "rgba(242, 184, 68, 0.54)",
      alpha: 0.92,
      age: 0,
      life: 0.56,
      dashed: false,
      additive: true,
    });
    rings.push({
      kind: "circle",
      x: ox,
      y: oy,
      r0: 6,
      r1: maxR * 0.78,
      lineWidth: 1.5,
      color: "#8ce8c8",
      glowColor: "rgba(80, 200, 164, 0.42)",
      alpha: 0.72,
      age: 0,
      life: 0.5,
      dashed: true,
      additive: true,
    });

    ensureLoop();
  }

  function emitTrophyBurst(rect) {
    if (destroyed || !ctx || isReducedMotion()) return;
    syncSize();
    const box = resolveRect(rect);
    const ox = box ? box.left + box.width * 0.5 : viewWidth * 0.5;
    const oy = box ? box.top + box.height * 0.5 : viewHeight * 0.32;
    const halfW = box ? Math.min(180, Math.max(24, box.width * 0.46)) : 56;

    const amberFront = ["#fff9db", "#ffdf82", "#f4b942", "#e89b2c", "#ffeab3"];
    const amberBack = ["#a66816", "#8c5310", "#bf7d1e"];

    // 20 celebratory amber-gold 4-point star sparkles sweeping outward
    for (let i = 0; i < 20; i++) {
      const frac = i / 19 - 0.5;
      const sx = ox + frac * halfW * 1.9 + rand(-10, 10);
      const sy = oy + rand(-12, 12);
      pushParticle({
        kind: "star",
        x: sx,
        y: sy,
        vx: frac * rand(110, 230) + rand(-42, 42),
        vy: rand(-145, -35),
        gravity: 78,
        drag: 0.948,
        size: rand(3.6, 7.4),
        angle: rand(0, TAU),
        spin: rand(-3.8, 3.8),
        swayAmp: rand(8, 20),
        swayFreq: rand(2.6, 4.8),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(9, 16),
        twinklePhase: rand(0, TAU),
        color: i % 4 === 0 ? "#ffffff" : "#fff1b8",
        glowColor: "#f3b83f",
        alpha: 0.96,
        age: 0,
        life: rand(0.68, 1.24),
        additive: true,
      });
    }

    // 18 warm tumbling amber-gold confetti flakes
    for (let i = 0; i < 18; i++) {
      const angle = rand(0, TAU);
      const speed = rand(75, 220);
      pushParticle({
        kind: "foil",
        x: ox + rand(-halfW * 0.7, halfW * 0.7),
        y: oy + rand(-10, 10),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(45, 115),
        gravity: rand(145, 230),
        drag: 0.955,
        w: rand(4.8, 8.6),
        h: rand(3.2, 6.2),
        cut: rand(0.14, 0.28),
        angle: rand(0, TAU),
        spin: rand(-6.5, 6.5),
        flipPhase: rand(0, TAU),
        flipSpeed: rand(6.5, 13),
        swayAmp: rand(14, 34),
        swayFreq: rand(2.4, 4.6),
        swayPhase: rand(0, TAU),
        iridescent: false,
        colorFront: pick(amberFront),
        colorBack: pick(amberBack),
        alpha: rand(0.86, 0.98),
        age: 0,
        life: rand(0.85, 1.45),
        additive: false,
      });
    }

    // 10 rising warm champagne dust motes
    for (let i = 0; i < 10; i++) {
      pushParticle({
        kind: "dust",
        x: ox + rand(-halfW, halfW),
        y: oy + rand(-10, 12),
        vx: rand(-55, 55),
        vy: rand(-95, -28),
        gravity: 16,
        drag: 0.962,
        size: rand(1.8, 3.6),
        swayAmp: rand(10, 24),
        swayFreq: rand(2.2, 4.0),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(7, 13),
        twinklePhase: rand(0, TAU),
        color: pick(amberFront),
        glowColor: "#f3c356",
        alpha: rand(0.74, 0.96),
        age: 0,
        life: rand(0.8, 1.38),
        additive: true,
      });
    }

    // Crisp amber-gold expansion halo ring
    rings.push({
      kind: "circle",
      x: ox,
      y: oy,
      r0: 12,
      r1: Math.min(viewWidth, viewHeight) * 0.22,
      lineWidth: 2.4,
      color: "#ffe396",
      glowColor: "rgba(244, 185, 66, 0.52)",
      alpha: 0.84,
      age: 0,
      life: 0.48,
      dashed: false,
      additive: true,
    });

    ensureLoop();
  }

  function emitStampImpact(rect) {
    if (destroyed || !ctx || isReducedMotion()) return;
    const box = resolveRect(rect);
    if (!box) return;

    const cx = box.left + box.width * 0.5;
    const cy = box.top + box.height * 0.5;
    const baseSize = Math.max(box.width, box.height, 28);

    // 20 vermilion seal-ink droplets splashing out from the seal edge
    for (let i = 0; i < 20; i++) {
      const angle = (TAU * i) / 20 + rand(-0.18, 0.18);
      const startR = baseSize * rand(0.28, 0.52);
      const speed = rand(75, 235);
      pushParticle({
        kind: "ink",
        x: cx + Math.cos(angle) * startR,
        y: cy + Math.sin(angle) * startR,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(5, 25),
        gravity: rand(120, 210),
        drag: rand(0.87, 0.92),
        size: rand(1.5, 3.8),
        color: pick(PALETTES.VERMILION),
        alpha: rand(0.8, 0.98),
        age: 0,
        life: rand(0.38, 0.68),
        additive: false,
      });
    }

    // 14 warm gold-dust motes lifted by the stamp impact
    for (let i = 0; i < 14; i++) {
      const angle = rand(0, TAU);
      const startR = baseSize * rand(0.25, 0.55);
      const speed = rand(45, 165);
      pushParticle({
        kind: i % 4 === 0 ? "star" : "dust",
        x: cx + Math.cos(angle) * startR,
        y: cy + Math.sin(angle) * startR,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(18, 52),
        gravity: 30,
        drag: 0.94,
        size: i % 4 === 0 ? rand(3.2, 5.4) : rand(1.4, 2.8),
        angle: rand(0, TAU),
        spin: rand(-3, 3),
        swayAmp: rand(6, 16),
        swayFreq: rand(3, 5),
        swayPhase: rand(0, TAU),
        twinkleFreq: rand(8, 14),
        twinklePhase: rand(0, TAU),
        color: pick(PALETTES.SSR),
        glowColor: "#f3d085",
        alpha: rand(0.7, 0.96),
        age: 0,
        life: rand(0.46, 0.84),
        additive: true,
      });
    }

    // Crisp tilted square vermilion stamp shockwave matching the "新藏" seal
    rings.push({
      kind: "stamp",
      x: cx,
      y: cy,
      w: Math.max(box.width, 26),
      h: Math.max(box.height, 26),
      rotation: STAMP_ROTATION,
      lineWidth: 2.2,
      color: "#c94531",
      alpha: 0.78,
      age: 0,
      life: 0.34,
      additive: false,
    });

    // Soft golden dust shockwave ring
    rings.push({
      kind: "circle",
      x: cx,
      y: cy,
      r0: baseSize * 0.45,
      r1: baseSize * 1.48,
      lineWidth: 1.4,
      color: "#f3d085",
      glowColor: "rgba(230, 187, 119, 0.35)",
      alpha: 0.52,
      age: 0,
      life: 0.38,
      dashed: false,
      additive: true,
    });

    ensureLoop();
  }

  function emitCardAura(grade, rect) {
    if (destroyed || !ctx || isReducedMotion()) {
      activeAura = null;
      return;
    }
    const g = normalizeGrade(grade);
    if (g !== "SSR" && g !== "UR") {
      activeAura = null;
      return;
    }
    const box = resolveRect(rect);
    if (!box) {
      activeAura = null;
      return;
    }

    const isElement = typeof Element !== "undefined" && rect instanceof Element;
    activeAura = {
      grade: g,
      element: isElement ? rect : null,
      rect: {
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
      },
    };
    auraCarry = 0;

    // Seed a few initial subtle motes so the aura feels alive immediately
    const initialCount = g === "UR" ? 6 : 4;
    for (let i = 0; i < initialCount; i++) {
      spawnAuraMote(activeAura);
    }

    ensureLoop();
  }

  function stopAura() {
    activeAura = null;
    auraCarry = 0;
  }

  function flash(grade) {
    if (destroyed || !ctx || isReducedMotion()) return;
    const g = normalizeGrade(grade);
    if (g === "N") return;

    const config =
      g === "UR"
        ? { duration: 0.26, maxAlpha: 0.56 }
        : g === "SSR"
          ? { duration: 0.22, maxAlpha: 0.48 }
          : g === "SR"
            ? { duration: 0.175, maxAlpha: 0.24 }
            : { duration: 0.15, maxAlpha: 0.14 };

    flashes.push({
      grade: g,
      age: 0,
      duration: config.duration,
      maxAlpha: config.maxAlpha,
    });

    ensureLoop();
  }

  function shake(targetEl, grade) {
    if (destroyed || isReducedMotion()) return;
    if (!targetEl || typeof targetEl.animate !== "function") return;

    const g = normalizeGrade(grade);
    const amp = SHAKE_AMPLITUDE[g];
    if (!amp) return;

    const previous = activeShakes.get(targetEl);
    if (previous) {
      try {
        previous.cancel();
      } catch {
        // Ignore already-finished animation cancellation errors
      }
    }

    const keyframes = [
      { transform: "translate3d(0px, 0px, 0)", offset: 0 },
      { transform: `translate3d(${amp.toFixed(2)}px, ${(-amp * 0.46).toFixed(2)}px, 0)`, offset: 0.12 },
      { transform: `translate3d(${(-amp * 0.86).toFixed(2)}px, ${(amp * 0.52).toFixed(2)}px, 0)`, offset: 0.26 },
      { transform: `translate3d(${(amp * 0.62).toFixed(2)}px, ${(amp * 0.34).toFixed(2)}px, 0)`, offset: 0.42 },
      { transform: `translate3d(${(-amp * 0.42).toFixed(2)}px, ${(-amp * 0.28).toFixed(2)}px, 0)`, offset: 0.58 },
      { transform: `translate3d(${(amp * 0.24).toFixed(2)}px, ${(amp * 0.16).toFixed(2)}px, 0)`, offset: 0.74 },
      { transform: `translate3d(${(-amp * 0.1).toFixed(2)}px, ${(-amp * 0.06).toFixed(2)}px, 0)`, offset: 0.88 },
      { transform: "translate3d(0px, 0px, 0)", offset: 1 },
    ];

    let anim = null;
    try {
      anim = targetEl.animate(keyframes, {
        duration: 180,
        easing: "ease-out",
        composite: "add",
      });
    } catch {
      try {
        anim = targetEl.animate(keyframes, {
          duration: 180,
          easing: "ease-out",
        });
      } catch {
        return;
      }
    }

    if (anim) {
      activeShakes.set(targetEl, anim);
      const cleanup = () => {
        if (activeShakes.get(targetEl) === anim) {
          activeShakes.delete(targetEl);
        }
      };
      anim.addEventListener?.("finish", cleanup, { once: true });
      anim.addEventListener?.("cancel", cleanup, { once: true });
    }
  }

  function clear() {
    particles.length = 0;
    motes.length = 0;
    bubbles.length = 0;
    bands.length = 0;
    for (let i = 0; i < shedders.length; i++) shedders[i].cancelled = true;
    shedders.length = 0;
    rings.length = 0;
    beams.length = 0;
    flashes.length = 0;
    pendingWaves.length = 0;
    activeAura = null;
    auraCarry = 0;
    lastTime = 0;

    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }

    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function handleResize() {
    if (destroyed) return;
    syncSize();
  }

  function handleReducedMotionChange() {
    if (isReducedMotion()) {
      clear();
    }
  }

  if (typeof window !== "undefined") {
    window.addEventListener("resize", handleResize, { passive: true });
    window.visualViewport?.addEventListener("resize", handleResize, { passive: true });
  }
  reducedMotionQuery?.addEventListener?.("change", handleReducedMotionChange);

  syncSize();

  function destroy() {
    if (destroyed) return;
    clear();
    destroyed = true;

    if (typeof window !== "undefined") {
      window.removeEventListener("resize", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
    }
    reducedMotionQuery?.removeEventListener?.("change", handleReducedMotionChange);
    canvas.remove();
  }

  return {
    burst,
    emit,
    ripples,
    bubble,
    band,
    floatDots,
    burstFx,
    shedFoil,
    emitTearSparks,
    emitOmenShift,
    emitCardSnap,
    emitLevelToast,
    emitChestBurst,
    emitTrophyBurst,
    emitStampImpact,
    emitCardAura,
    stopAura,
    flash,
    shake,
    clear,
    destroy,
  };
}
