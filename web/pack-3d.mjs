// WebGL 3D inflated foil booster pack renderer for 「拾卷 · 三国演义 · 五千万分之一」.
// Transplanted physical pillow-foil shader craft (subdivided double-sided mesh, crimped seals,
// jagged two-pass curling tear strip with parabolic launch, dual-light PBR specular + anisotropic
// foil sheen + Fresnel rim) customized with Three Kingdoms embossed imperial medallion relief
// and high-DPI lacquer-gold artwork textures for all four editions.

const TAU = Math.PI * 2;
const HH = 1.4423; // 150 / 104 authentic TCG booster height/width half-ratio
const V0 = 0.118;  // Tear seam vertical UV coordinate (17.7 / 150)

const OMEN_GLOW = {
  N: [0.76, 0.82, 0.94],
  R: [0.24, 0.56, 1.0],
  SR: [0.66, 0.34, 1.0],
  SSR: [1.0, 0.68, 0.14],
  UR: [1.0, 0.48, 0.82],
};

const EDITION_THEMES = {
  cn: {
    id: "sg_all",
    seal: "群",
    artUrl: "/web/art/emblems/qun-cream.png",
    bgTop: "#a8742c",
    bgMid: "#855a1f",
    bgBot: "#533812",
    bandDark: "#5a3c12",
    bandMid: "#93641f",
    bandLight: "#c79443",
    crimpDark: "#432c0c",
    crimpMid: "#9a6a24",
    crimpLight: "#e2b874",
    ribbon1: "#a87228",
    ribbon2: "#5e3e12",
    gold: "#fbecc8",
    goldBright: "#fff8e6",
    goldDeep: "#b08848",
    medBg1: "#93641f",
    medBg2: "#533812",
    accent: "#ffcf7a",
    tint: "rgba(166, 112, 37, 0.24)",
  },
  history: {
    id: "sg_shu",
    seal: "蜀",
    artUrl: "/web/art/emblems/shu-cream.png",
    bgTop: "#b02a24",
    bgMid: "#8a1d19",
    bgBot: "#56100d",
    bandDark: "#5e120e",
    bandMid: "#9e241e",
    bandLight: "#c94a3c",
    crimpDark: "#44100c",
    crimpMid: "#a2302a",
    crimpLight: "#e08a74",
    ribbon1: "#b8302a",
    ribbon2: "#6a1410",
    gold: "#f6e2bb",
    goldBright: "#fff4dc",
    goldDeep: "#b48a4c",
    medBg1: "#9e241e",
    medBg2: "#56100d",
    accent: "#f3a858",
    tint: "rgba(169, 31, 31, 0.24)",
  },
  fantasy: {
    id: "sg_wei",
    seal: "魏",
    artUrl: "/web/art/emblems/wei-cream.png",
    bgTop: "#2e3466",
    bgMid: "#222750",
    bgBot: "#141733",
    bandDark: "#191c3a",
    bandMid: "#2f3670",
    bandLight: "#4a539a",
    crimpDark: "#121530",
    crimpMid: "#353d7a",
    crimpLight: "#7d86c4",
    ribbon1: "#2f3670",
    ribbon2: "#181b3a",
    gold: "#efe4c6",
    goldBright: "#fff7e2",
    goldDeep: "#a89a78",
    medBg1: "#2f3670",
    medBg2: "#141733",
    accent: "#9aa6ff",
    tint: "rgba(35, 39, 77, 0.24)",
  },
  foreign: {
    id: "sg_wu",
    seal: "吴",
    artUrl: "/web/art/emblems/wu-cream.png",
    bgTop: "#0f5d5a",
    bgMid: "#0a4644",
    bgBot: "#052b2a",
    bandDark: "#06302f",
    bandMid: "#136662",
    bandLight: "#2e8f89",
    crimpDark: "#042322",
    crimpMid: "#1a6e69",
    crimpLight: "#66b6b0",
    ribbon1: "#157570",
    ribbon2: "#0a3c3a",
    gold: "#efe4c4",
    goldBright: "#fff6dc",
    goldDeep: "#9b8a5c",
    medBg1: "#136662",
    medBg2: "#052b2a",
    accent: "#62dfd4",
    tint: "rgba(6, 71, 70, 0.24)",
  },
  blue: {
    id: "theme_rare_blue",
    seal: "珍",
    artUrl: "/web/art/emblems/qun-cream.png",
    bgTop: "#2062b8",
    bgMid: "#134287",
    bgBot: "#082252",
    bandDark: "#092356",
    bandMid: "#1e5eb0",
    bandLight: "#54a2f5",
    crimpDark: "#071b40",
    crimpMid: "#246bc2",
    crimpLight: "#9ad4ff",
    ribbon1: "#1c66c4",
    ribbon2: "#0d3270",
    gold: "#e2f4ff",
    goldBright: "#f5fbff",
    goldDeep: "#7fb4dc",
    medBg1: "#1b56a2",
    medBg2: "#082252",
    accent: "#72d8ff",
    tint: "rgba(32, 98, 184, 0.28)",
  },
  gold: {
    id: "theme_gold_heroes",
    seal: "英",
    artUrl: "/web/art/emblems/qun-cream.png",
    bgTop: "#d69c2c",
    bgMid: "#a86b15",
    bgBot: "#64230e",
    bandDark: "#5a190d",
    bandMid: "#b87618",
    bandLight: "#f4ca62",
    crimpDark: "#431209",
    crimpMid: "#cc891e",
    crimpLight: "#ffeba4",
    ribbon1: "#ab251b",
    ribbon2: "#5d130d",
    gold: "#fff1c6",
    goldBright: "#fffbe8",
    goldDeep: "#c6922c",
    medBg1: "#ba7c1b",
    medBg2: "#5e1c0e",
    accent: "#ffe07d",
    tint: "rgba(214, 156, 44, 0.30)",
  },
};

const DEFAULT_PACK = {
  id: "sg_all",
  title: "群雄卷",
  name: "全三国苍生",
  code: "SG1",
  edition: "cn",
  subtitle: "五千万生灵 · 十三州全回目",
  cardsPerPack: 5,
};

// ---------------- WebGL Shaders ----------------

const PACK_VS = `
attribute vec3 aP;
uniform mat3 uM;
uniform float uTear;
uniform float uPass;
uniform float uFly;
uniform float uAspect;
uniform float uKappa;
uniform float uScale;
varying vec2 vUV;
varying float vSide;
varying float vTheta;

const float HH = 1.4423;
const float V0 = 0.118;

float pillow(vec2 uv) {
  float x = abs(uv.x * 2.0 - 1.0);
  float fu = pow(max(1.0 - x * x * x, 0.0001), 0.7);
  float gv = smoothstep(0.085, 0.22, uv.y) * (1.0 - smoothstep(0.78, 0.915, uv.y));
  return 0.17 * fu * gv + 0.004;
}

void main() {
  vec2 uv = aP.xy;
  vec3 p = vec3(uv.x * 2.0 - 1.0, (1.0 - 2.0 * uv.y) * HH, aP.z * pillow(uv));
  float th = 0.0;
  if (uPass > 0.5) {
    float px = uTear * 2.0 - 1.0;
    float yl = (1.0 - 2.0 * V0) * HH;
    float d = max(0.0, px - p.x);
    float k = max(uKappa, 0.001);
    float h = p.y - yl;
    th = k * d;
    if (d > 0.0) {
      p.xy = vec2(px, yl) + vec2(-sin(th) / k, (1.0 - cos(th)) / k) + h * vec2(sin(th), cos(th));
      p.z += d * 0.24;
    }
    p.xy += vec2(uFly * 1.45, uFly * 2.35 - uFly * uFly * 0.42);
    p.z += uFly * 0.92;
  }
  vTheta = th;
  vUV = uv;
  vSide = aP.z;
  vec3 q = uM * (p * uScale);
  float w = 9.0 - q.z;
  gl_Position = vec4(q.x * 4.333 / uAspect, q.y * 4.333, -q.z * 0.3, w);
}
`;

const PACK_FS = `
precision highp float;

uniform sampler2D uTex;
uniform sampler2D uTexB;
uniform mat3 uM;
uniform float uTear;
uniform float uPass;
uniform float uTime;
uniform float uAlpha;
uniform float uUr;
uniform vec3 uGlow;

varying vec2 vUV;
varying float vSide;
varying float vTheta;

const float HH = 1.4423;
const float V0 = 0.118;

float tri(float x) {
  return abs(fract(x) - 0.5) * 2.0;
}

float sq(float x) {
  return x * x;
}

float pillow(vec2 uv) {
  float x = abs(uv.x * 2.0 - 1.0);
  float fu = pow(max(1.0 - x * x * x, 0.0001), 0.7);
  float gv = smoothstep(0.085, 0.22, uv.y) * (1.0 - smoothstep(0.78, 0.915, uv.y));
  return 0.17 * fu * gv + 0.004;
}

// Central Three Kingdoms imperial medallion coordinates (aligned with cx=52, cy=62, r=27.5 in 104x150 texture)
vec2 medallion(vec2 uv) {
  vec2 pos = vec2(uv.x * 2.0 - 1.0, (1.0 - 2.0 * uv.y) * HH);
  return (pos - vec2(0.0, 0.250)) / 0.529;
}

float height(vec2 uv, float side) {
  float h = pillow(uv);
  // Top & bottom metallic crimp seals
  float seal = 1.0 - smoothstep(0.082, 0.092, uv.y) * (1.0 - smoothstep(0.908, 0.918, uv.y));
  h += seal * 0.0058 * sin(uv.x * 276.46);
  // Tension wrinkles radiating gently from top & bottom crimped margins
  float dS = min(abs(uv.y - 0.09), abs(uv.y - 0.91));
  h += (1.0 - seal) * 0.0025 * sin(uv.x * 58.0 + sin(uv.y * 9.0) * 1.6) * exp(-dS * 11.0);
  // Broad organic metallic foil sheen undulation
  h += 0.0034 * sin(uv.x * 7.0 + uv.y * 5.0 + sin(uv.y * 11.0) * 2.0);
  if (side < 0.0) {
    // Back center flap fold seam
    float seam = exp(-sq((uv.x - 0.5) / 0.022)) * (1.0 - seal);
    h += 0.011 * seam;
  }
  return h;
}

void main() {
  vec2 uv = vUV;
  float zz = 0.011 * tri(uv.x * 26.0);
  if (uv.y < zz || uv.y > 1.0 - zz) discard;

  float jag = V0 + 0.008 * (tri(uv.x * 23.7) - 0.5) + 0.005 * (tri(uv.x * 61.3 + 0.3) - 0.5);
  bool strip = uv.y < jag;
  if (uPass < 0.5) {
    if (strip && uv.x < uTear) discard;
  } else {
    if (!strip || uv.x > uTear) discard;
  }

  float e = 0.0022;
  float hx = (height(uv + vec2(e, 0.0), vSide) - height(uv - vec2(e, 0.0), vSide)) / (4.0 * e);
  float hy = -(height(uv + vec2(0.0, e), vSide) - height(uv - vec2(0.0, e), vSide)) / (4.0 * e * HH);
  vec3 N = normalize(vec3(-hx, -hy, 1.0));

  if (uPass > 0.5) {
    float c = cos(vTheta);
    float s = sin(vTheta);
    N.xy = vec2(N.x * c + N.y * s, -N.x * s + N.y * c);
  }
  if (vSide < 0.0) N = -N;
  vec3 Nw = normalize(uM * N);
  bool inner = Nw.z < 0.0;
  if (inner) Nw = -Nw;

  vec3 alb = vSide > 0.0
    ? texture2D(uTex, uv).rgb
    : texture2D(uTexB, vec2(1.0 - uv.x, uv.y)).rgb;

  vec3 L1 = normalize(vec3(-0.5, 0.75, 0.8));
  vec3 L2 = normalize(vec3(0.75, 0.15, 0.5));
  vec3 V = vec3(0.0, 0.0, 1.0);

  float diff = 0.52 + 0.48 * max(dot(Nw, L1), 0.0) + 0.13 * max(dot(Nw, L2), 0.0);
  float sp1 = pow(max(dot(Nw, normalize(L1 + V)), 0.0001), 70.0) * 1.12;
  float sp2 = pow(max(dot(Nw, normalize(L2 + V)), 0.0001), 22.0) * 0.24;
  float sp = sp1 + sp2;

  vec3 R = reflect(-V, Nw);
  float env =
    pow(max(0.5 + 0.5 * sin(R.y * 7.0 + R.x * 3.5 + 1.2), 0.0001), 7.0) * 0.27 +
    pow(max(0.5 + 0.5 * sin(R.x * 5.0 - R.y * 2.0 + 3.0), 0.0001), 10.0) * 0.12;
  float fres = pow(max(1.0 - Nw.z, 0.0001), 3.0);

  // Subtle bronze-gold metallic gleam on embossed medallion rings
  float medGleam = 0.0;

  vec3 col = alb * diff
    + (sp + env) * vec3(1.0, 0.97, 0.91)
    + medGleam * (sp * 0.65 + env * 0.95) * vec3(1.0, 0.88, 0.58)
    + fres * vec3(0.86, 0.78, 0.66) * 0.34;

  // Living prismatic rainbow glow for UR omens (smoothly blends during mid-drag fakeout)
  float glowMag = length(uGlow);
  vec3 glowDir = glowMag > 0.001 ? uGlow / glowMag : vec3(0.0);
  vec3 prism = 0.55 + 0.45 * cos(uTime * 3.2 + uv.x * 6.0 + uv.y * 3.0 + vec3(0.0, 2.094, 4.188));
  vec3 activeGlow = mix(glowDir, prism, 0.78 * clamp(uUr, 0.0, 1.0)) * glowMag;

  if (inner) {
    col = vec3(0.76, 0.78, 0.88) * (0.32 + 0.45 * diff) + activeGlow * 0.82 + sp * 0.34;
  }

  // Luminous torn foil seam & mouth glow leaking from the open tear slit
  float edge = (1.0 - smoothstep(0.0, 0.006, abs(uv.y - jag))) * step(uv.x, uTear + 0.005);
  vec3 edgeTint = mix(vec3(0.97, 0.96, 1.0), min(vec3(1.0), activeGlow * 1.15 + 0.35), min(1.0, uTear * 1.8));
  col = mix(col, edgeTint, edge * 0.88);

  if (uPass < 0.5 && uTear > 0.01) {
    float mouthLeak =
      (1.0 - smoothstep(0.0, 0.042, max(0.0, uv.y - jag))) *
      (1.0 - smoothstep(uTear - 0.04, uTear + 0.03, uv.x));
    col += activeGlow * mouthLeak * min(0.55, uTear * 0.75);
  }

  gl_FragColor = vec4(col * uAlpha, uAlpha);
}
`;

const UNIFORM_NAMES = [
  "uM", "uTear", "uPass", "uFly", "uAspect", "uKappa", "uScale",
  "uTime", "uAlpha", "uUr", "uGlow", "uTex", "uTexB",
];

// ---------------- Helpers ----------------

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function pillowCpu(u, v) {
  const x = Math.abs(u * 2 - 1);
  const fu = Math.pow(Math.max(1 - x * x * x, 0.0001), 0.7);
  const smooth = (e0, e1, t) => {
    const s = clamp((t - e0) / (e1 - e0), 0, 1);
    return s * s * (3 - 2 * s);
  };
  const gv = smooth(0.085, 0.22, v) * (1 - smooth(0.78, 0.915, v));
  return 0.17 * fu * gv + 0.004;
}

function roundRectPath(ctx, x, y, w, h, r) {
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

const CORE_PACK_IDS = new Set(["sg_all", "sg_shu", "sg_wei", "sg_wu"]);

const shopHues = {
  shop_chibi: 12, shop_taoyuan: 43, shop_wuzhang: 230, shop_heroes: 284,
  shop_yangzhou: 174, shop_literati: 205,
  theme_warrior: 4, theme_scholar: 218, theme_beauty: 342, theme_lucky: 46,
  theme_body: 22, theme_child: 162, theme_elder: 32,
  theme_chibi: 10, theme_taoyuan: 38, theme_wuzhang: 228,
  theme_nanzhong: 148, theme_steppe: 28, theme_jiangnan: 176,
  theme_sr_violet: 272,
};

function themeForPack(packMeta) {
  const edition = packMeta?.edition || "cn";
  const base = EDITION_THEMES[edition] || EDITION_THEMES.cn;
  // Preserve dedicated handcrafted sapphire/imperial-gold foil palettes (except violet SR override)
  if ((edition === "gold" || (edition === "blue" && packMeta?.id !== "theme_sr_violet")) && !shopHues[packMeta?.id]) {
    return base;
  }
  const hue = shopHues[packMeta?.id];
  if (hue === undefined) return base;
  const sat = packMeta?.id === "theme_sr_violet" ? 56 : 46;
  const tone = (light) => `hsl(${hue}, ${sat}%, ${light}%)`;
  return {
    ...base,
    bgTop: tone(43),
    bgMid: tone(31),
    bgBot: tone(17),
    bandDark: tone(17),
    bandMid: tone(35),
    bandLight: tone(60),
    crimpDark: tone(13),
    crimpMid: tone(39),
    crimpLight: tone(72),
    ribbon1: tone(40),
    ribbon2: tone(24),
  };
}

function normalizePack(packMeta) {
  if (!packMeta || typeof packMeta !== "object") return { ...DEFAULT_PACK };
  const edition = packMeta.edition
    || (packMeta.shelfTier === "gold" ? "gold" : packMeta.shelfTier === "blue" ? "blue" : DEFAULT_PACK.edition);
  return {
    id: packMeta.id || DEFAULT_PACK.id,
    title: packMeta.title || packMeta.name || DEFAULT_PACK.title,
    name: packMeta.name || packMeta.title || DEFAULT_PACK.name,
    code: packMeta.code || DEFAULT_PACK.code,
    edition,
    subtitle: packMeta.subtitle || packMeta.tag || DEFAULT_PACK.subtitle,
    rarityKeys: Array.isArray(packMeta.rarityKeys) ? packMeta.rarityKeys : undefined,
    cardsPerPack: Number(packMeta.cardsPerPack) || 5,
  };
}

// ---------------- High-DPI Three Kingdoms Canvas Textures ----------------

const artCache = new Map(); // url -> { img, loaded, failed, callbacks }

function loadEditionArt(url, onLoad) {
  if (!url || typeof Image === "undefined") return null;
  let entry = artCache.get(url);
  if (entry) {
    if (entry.loaded) return entry.img;
    if (!entry.failed && onLoad) entry.callbacks.push(onLoad);
    return null;
  }
  const img = new Image();
  entry = { img, loaded: false, failed: false, callbacks: onLoad ? [onLoad] : [] };
  artCache.set(url, entry);
  img.crossOrigin = "anonymous";
  img.onload = () => {
    entry.loaded = true;
    const cbs = entry.callbacks.splice(0);
    for (const cb of cbs) cb(img);
  };
  img.onerror = () => {
    entry.failed = true;
    entry.callbacks.length = 0;
  };
  img.src = url;
  return null;
}

function paintCrimpBand(ctx, y, h, theme) {
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, theme.crimpDark);
  grad.addColorStop(0.32, theme.crimpMid);
  grad.addColorStop(0.55, theme.crimpLight);
  grad.addColorStop(0.85, theme.crimpMid);
  grad.addColorStop(1, theme.crimpDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, y, 104, h);

  // Fine vertical foil crimp grooves
  for (let x = 1; x < 104; x += 2.2) {
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(x, y, 0.75, h);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(x + 0.75, y, 0.75, h);
  }
}

// Faction emblem placement on the 104x150 front label (centred on the pouch body)
const EMBLEM_BOX = { cx: 52, cy: 66, w: 64, h: 44 };

function paintBrocadeBackdrop(ctx, theme, isBack) {
  const bg = ctx.createLinearGradient(0, 0, 104, 150);
  bg.addColorStop(0, theme.bgTop);
  bg.addColorStop(0.45, theme.bgMid);
  bg.addColorStop(1, theme.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 104, 150);

  // Radial inner glow behind medallion
  const glow = ctx.createRadialGradient(52, isBack ? 75 : EMBLEM_BOX.cy, 6, 52, isBack ? 75 : EMBLEM_BOX.cy, 58);
  glow.addColorStop(0, "rgba(255, 240, 210, 0.16)");
  glow.addColorStop(0.45, "rgba(255, 236, 200, 0.05)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 104, 150);

  // Subtle traditional diamond brocade lattice
  ctx.save();
  ctx.strokeStyle = "rgba(255, 234, 190, 0.065)";
  ctx.lineWidth = 0.35;
  const step = 10.4;
  for (let y = 14; y < 142; y += step) {
    for (let x = 0; x < 104; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + step * 0.5, y);
      ctx.lineTo(x + step, y + step * 0.5);
      ctx.lineTo(x + step * 0.5, y + step);
      ctx.lineTo(x, y + step * 0.5);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();

  // Subtle diagonal foil sheen bands
  ctx.save();
  const sheen = ctx.createLinearGradient(0, 20, 104, 130);
  sheen.addColorStop(0, "rgba(255,255,255,0)");
  sheen.addColorStop(0.35, "rgba(255,244,214,0.06)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0.12)");
  sheen.addColorStop(0.65, "rgba(255,244,214,0.04)");
  sheen.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 104, 150);
  ctx.restore();
}

function paintGoldCornerFret(ctx, x, y, dx, dy, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(x, y + dy * 7.5);
  ctx.lineTo(x, y);
  ctx.lineTo(x + dx * 7.5, y);
  ctx.moveTo(x + dx * 2.2, y + dy * 5.2);
  ctx.lineTo(x + dx * 2.2, y + dy * 2.2);
  ctx.lineTo(x + dx * 5.2, y + dy * 2.2);
  ctx.stroke();
}

function paintProceduralMedallionScene(ctx, cx, cy, r, theme, edition) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();

  // Sky / backdrop gradient inside medallion
  const sky = ctx.createRadialGradient(cx, cy - 6, 3, cx, cy, r * 1.15);
  sky.addColorStop(0, theme.goldBright);
  sky.addColorStop(0.28, theme.bandLight);
  sky.addColorStop(0.68, theme.medBg1);
  sky.addColorStop(1, theme.medBg2);
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Luminous golden sun / moon disk
  const sunY = edition === "fantasy" ? cy - 7 : cy - 5;
  const sun = ctx.createRadialGradient(cx, sunY, 1, cx, sunY, 12.5);
  sun.addColorStop(0, "rgba(255, 252, 232, 0.92)");
  sun.addColorStop(0.5, "rgba(248, 212, 134, 0.42)");
  sun.addColorStop(1, "rgba(248, 212, 134, 0)");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(cx, sunY, 12.5, 0, TAU);
  ctx.fill();

  // Layered Han ink-wash mountain ridges & waves
  ctx.fillStyle = "rgba(8, 12, 20, 0.36)";
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + r);
  ctx.lineTo(cx - r, cy + 5);
  ctx.quadraticCurveTo(cx - 14, cy - 5, cx - 4, cy + 3);
  ctx.quadraticCurveTo(cx + 8, cy - 9, cx + 17, cy + 2);
  ctx.lineTo(cx + r, cy - 2);
  ctx.lineTo(cx + r, cy + r);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(5, 8, 14, 0.56)";
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + r);
  ctx.lineTo(cx - r, cy + 11);
  ctx.quadraticCurveTo(cx - 9, cy + 2, cx + 2, cy + 10);
  ctx.quadraticCurveTo(cx + 12, cy + 3, cx + r, cy + 9);
  ctx.lineTo(cx + r, cy + r);
  ctx.closePath();
  ctx.fill();

  // Golden cloud / river-wave filigree strokes
  ctx.strokeStyle = "rgba(255, 232, 176, 0.45)";
  ctx.lineWidth = 0.65;
  for (let i = 0; i < 3; i++) {
    const wy = cy + 11 + i * 4.2;
    ctx.beginPath();
    ctx.moveTo(cx - 20, wy);
    ctx.bezierCurveTo(cx - 10, wy - 2.6, cx - 2, wy + 2.6, cx + 8, wy - 1.2);
    ctx.bezierCurveTo(cx + 14, wy - 3.0, cx + 18, wy + 1.5, cx + 22, wy);
    ctx.stroke();
  }

  // Faint imperial seal character watermark behind art
  ctx.fillStyle = "rgba(255, 240, 198, 0.16)";
  ctx.font = '700 26px "Songti SC", "STSong", "SimSun", Georgia, serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(theme.seal, cx, cy + 1);

  ctx.restore();
}

function paintThreeKingdomsLabel(canvas, packMeta, isBack, artImg) {
  const ctx = canvas.getContext("2d");
  const s = canvas.width / 104;
  const theme = themeForPack(packMeta);

  ctx.save();
  ctx.setTransform(s, 0, 0, s, 0, 0);

  // 1. Base metallic lacquer + brocade lattice
  paintBrocadeBackdrop(ctx, theme, isBack);


  // 2. Top & bottom metallic crimp seals
  paintCrimpBand(ctx, 0, 8.6, theme);
  paintCrimpBand(ctx, 141.4, 8.6, theme);

  // 3. Top metallic header band (y = 8.6 .. 17.5, tear seam sits right at y = 17.7 = V0 * 150)
  const headerGrad = ctx.createLinearGradient(0, 8.6, 104, 17.5);
  headerGrad.addColorStop(0, theme.bandDark);
  headerGrad.addColorStop(0.35, theme.bandMid);
  headerGrad.addColorStop(0.55, theme.bandLight);
  headerGrad.addColorStop(1, theme.bandDark);
  ctx.fillStyle = headerGrad;
  ctx.fillRect(0, 8.6, 104, 8.9);

  // Hairline metallic trim under crimp & along tear notch
  ctx.fillStyle = "rgba(255, 240, 200, 0.58)";
  ctx.fillRect(0, 8.5, 104, 0.45);
  ctx.fillStyle = "rgba(255, 240, 200, 0.42)";
  ctx.fillRect(0, 141.1, 104, 0.45);

  if (isBack) {
    // --- BACK FACE (visible during 3D swap spin) ---
    // Center sealed back flap vertical metallic crease
    const flap = ctx.createLinearGradient(47, 18, 57, 18);
    flap.addColorStop(0, "rgba(0,0,0,0)");
    flap.addColorStop(0.45, "rgba(0,0,0,0.34)");
    flap.addColorStop(0.52, "rgba(255,244,214,0.20)");
    flap.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = flap;
    ctx.fillRect(46, 17.5, 12, 123.5);

    // Ornate double gold frame
    ctx.strokeStyle = theme.gold;
    ctx.lineWidth = 0.7;
    ctx.strokeRect(5.2, 21.5, 93.6, 114.5);
    ctx.strokeStyle = "rgba(255, 240, 200, 0.35)";
    ctx.lineWidth = 0.35;
    ctx.strokeRect(7.4, 23.7, 89.2, 110.1);
    paintGoldCornerFret(ctx, 5.2, 21.5, 1, 1, theme.goldBright);
    paintGoldCornerFret(ctx, 98.8, 21.5, -1, 1, theme.goldBright);
    paintGoldCornerFret(ctx, 5.2, 136.0, 1, -1, theme.goldBright);
    paintGoldCornerFret(ctx, 98.8, 136.0, -1, -1, theme.goldBright);

    // Centered imperial back seal
    const bcx = 52;
    const bcy = 68;
    const bRing = ctx.createLinearGradient(bcx - 20, bcy - 20, bcx + 20, bcy + 20);
    bRing.addColorStop(0, theme.goldBright);
    bRing.addColorStop(0.5, theme.gold);
    bRing.addColorStop(1, theme.goldDeep);
    ctx.fillStyle = "rgba(10, 14, 24, 0.72)";
    ctx.beginPath();
    ctx.arc(bcx, bcy, 20.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = bRing;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.lineWidth = 0.45;
    ctx.beginPath();
    ctx.arc(bcx, bcy, 17.2, 0, TAU);
    ctx.stroke();

    // Vermilion seal stamp inside medallion
    roundRectPath(ctx, bcx - 9.5, bcy - 9.5, 19, 19, 2.2);
    ctx.fillStyle = theme.ribbon1;
    ctx.fill();
    ctx.strokeStyle = theme.goldBright;
    ctx.lineWidth = 0.65;
    ctx.stroke();

    ctx.fillStyle = "#fff5d8";
    ctx.font = '700 12.5px "Songti SC", "STSong", "SimSun", Georgia, serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(theme.seal, bcx, bcy + 0.5);

    ctx.fillStyle = theme.goldBright;
    const backTitle = `拾卷 · ${packMeta.title}`;
    let backTitleSize = 8.5;
    ctx.font = `700 ${backTitleSize}px "Songti SC", "STSong", "SimSun", Georgia, serif`;
    while (ctx.measureText(backTitle).width > 82 && backTitleSize > 5.5) {
      backTitleSize *= 0.92;
      ctx.font = `700 ${backTitleSize}px "Songti SC", "STSong", "SimSun", Georgia, serif`;
    }
    ctx.fillText(backTitle, 52, 102);

    ctx.fillStyle = "rgba(255, 240, 210, 0.72)";
    const backSub = !CORE_PACK_IDS.has(packMeta.id) && packMeta.subtitle
      ? packMeta.subtitle
      : "三国演义 · 五千万分之一";
    let backSubSize = 4.4;
    ctx.font = `600 ${backSubSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    while (ctx.measureText(backSub).width > 80 && backSubSize > 3.2) {
      backSubSize *= 0.92;
      ctx.font = `600 ${backSubSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    }
    ctx.fillText(backSub, 52, 112);
    ctx.font = '600 4.4px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`${packMeta.code} · ${packMeta.cardsPerPack} CARDS PER PACK`, 52, 120);

    ctx.restore();
    return;
  }

  // --- FRONT FACE ---
  ctx.save();
  ctx.translate(0, 24);
  // Upper body text: vermilion "三国" seal + "1 IN 50 MILLION" + right code/count badge
  roundRectPath(ctx, 5.5, 10.3, 12.5, 5.5, 1.1);
  ctx.fillStyle = theme.ribbon1;
  ctx.fill();
  ctx.strokeStyle = theme.gold;
  ctx.lineWidth = 0.4;
  ctx.stroke();

  ctx.fillStyle = "#fff5d8";
  ctx.font = '700 4.1px "Songti SC", "STSong", "SimSun", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("三国", 11.75, 13.15);

  ctx.fillStyle = "rgba(255, 244, 218, 0.88)";
  ctx.font = '700 3.6px ui-sans-serif, system-ui, sans-serif';
  ctx.textAlign = "left";
  ctx.fillText("1 IN 50 MILLION", 20.5, 13.2);

  // Right pack code + card count badge ("SG1 · 5张")
  const badgeText = `${packMeta.code} · ${packMeta.cardsPerPack}张`;
  let badgeFontSize = 4.1;
  ctx.font = `700 ${badgeFontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  while (ctx.measureText(badgeText).width > 28 && badgeFontSize > 3.0) {
    badgeFontSize *= 0.92;
    ctx.font = `700 ${badgeFontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
  }
  const bw = clamp(ctx.measureText(badgeText).width + 5.5, 22, 34);
  roundRectPath(ctx, 98.5 - bw, 10.2, bw, 5.7, 1.3);
  ctx.fillStyle = "rgba(255, 244, 214, 0.92)";
  ctx.fill();
  ctx.fillStyle = theme.bandDark;
  ctx.textAlign = "center";
  ctx.fillText(badgeText, 98.5 - bw * 0.5, 13.2);

  ctx.restore();

  // Tear seam dashed line right at y = 17.7 (matches V0 = 0.118 in PACK_FS!)
  ctx.save();
  ctx.strokeStyle = "rgba(255, 245, 216, 0.72)";
  ctx.lineWidth = 0.48;
  ctx.setLineDash([2.1, 1.5]);
  ctx.beginPath();
  ctx.moveTo(4.2, 17.7);
  ctx.lineTo(99.8, 17.7);
  ctx.stroke();
  ctx.setLineDash([]);
  // Left & right tear notch markers
  ctx.fillStyle = theme.goldBright;
  ctx.beginPath();
  ctx.moveTo(0.8, 16.2);
  ctx.lineTo(4.2, 17.7);
  ctx.lineTo(0.8, 19.2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(103.2, 16.2);
  ctx.lineTo(99.8, 17.7);
  ctx.lineTo(103.2, 19.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 4. Faction emblem, centred on the pouch body (no frame / medallion)
  if (artImg) {
    const iw = artImg.naturalWidth || artImg.width || 1;
    const ih = artImg.naturalHeight || artImg.height || 1;
    const fit = Math.min(EMBLEM_BOX.w / iw, EMBLEM_BOX.h / ih);
    const dw = iw * fit;
    const dh = ih * fit;
    const ex = EMBLEM_BOX.cx - dw * 0.5;
    const ey = EMBLEM_BOX.cy - dh * 0.5;
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.38)";
    ctx.shadowBlur = 2.4 * s;
    ctx.shadowOffsetY = 0.9 * s;
    ctx.drawImage(artImg, ex, ey, dw, dh);
    ctx.restore();
  }

  // Keep the entire title block on the flat body, above the lower shoulder.
  ctx.save();
  ctx.translate(0, -20);
  // Bold gold-cream serif title (e.g. "群雄卷")
  const title = packMeta.title || "群雄卷";
  let titleSize = [...title].length <= 3 ? 13.8 : [...title].length === 4 ? 11.4 : 9.4;
  ctx.font = `700 ${titleSize}px "Songti SC", "STSong", "Noto Serif SC", "SimSun", Georgia, serif`;
  while (ctx.measureText(title).width > 76 && titleSize > 7) {
    titleSize *= 0.92;
    ctx.font = `700 ${titleSize}px "Songti SC", "STSong", "Noto Serif SC", "SimSun", Georgia, serif`;
  }
  const plaqueWidth = ctx.measureText(title).width + 9;
  roundRectPath(ctx, 52 - plaqueWidth / 2, 119.2 - titleSize / 2 - 2, plaqueWidth, titleSize + 4, 2);
  const plaque = ctx.createLinearGradient(14, 110, 14, 135);
  plaque.addColorStop(0, "rgba(0, 0, 0, 0.30)");
  plaque.addColorStop(1, "rgba(0, 0, 0, 0.46)");
  ctx.fillStyle = plaque;
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 240, 214, 0.32)";
  ctx.lineWidth = 0.4;
  ctx.stroke();

  const titleGrad = ctx.createLinearGradient(52, 112, 52, 126);
  titleGrad.addColorStop(0, "#ffffff");
  titleGrad.addColorStop(0.55, theme.goldBright);
  titleGrad.addColorStop(1, theme.gold);
  ctx.fillStyle = titleGrad;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(title, 52, 119.2);

  ctx.restore();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Concise themed ribbon pill for non-core market packs (e.g. "武勇 ≥ 85", "保底全 R 起", "必出演义 · SR起")
  if (!CORE_PACK_IDS.has(packMeta.id) && packMeta.subtitle) {
    const subText = String(packMeta.subtitle);
    let subSize = 4.6;
    ctx.font = `700 ${subSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    while (ctx.measureText(subText).width > 74 && subSize > 3.2) {
      subSize *= 0.92;
      ctx.font = `700 ${subSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    }
    const subW = Math.min(82, ctx.measureText(subText).width + 8.5);
    const subH = subSize + 3.4;
    const subY = 114.6 - subH * 0.5;
    roundRectPath(ctx, 52 - subW * 0.5, subY, subW, subH, subH * 0.5);
    const ribGrad = ctx.createLinearGradient(52 - subW * 0.5, subY, 52 + subW * 0.5, subY);
    ribGrad.addColorStop(0, theme.ribbon2);
    ribGrad.addColorStop(0.5, theme.ribbon1);
    ribGrad.addColorStop(1, theme.ribbon2);
    ctx.fillStyle = ribGrad;
    ctx.fill();
    ctx.strokeStyle = theme.gold;
    ctx.lineWidth = 0.42;
    ctx.stroke();
    ctx.fillStyle = theme.goldBright;
    ctx.fillText(subText, 52, 114.75);
  }

  // Rarity badges row: N R SR SSR UR (UR painted in vivid rainbow!)
  const pills = [
    { key: "N", bg: "#5b6475", fg: "#f4f6fa", w: 8.6 },
    { key: "R", bg: "#2668d4", fg: "#eef6ff", w: 8.6 },
    { key: "SR", bg: "#7a3ee0", fg: "#f6eeff", w: 10.6 },
    { key: "SSR", bg: "#d98b18", fg: "#fff7dd", w: 13.2 },
    { key: "UR", bg: "rainbow", fg: "#ffffff", w: 11.4 },
  ].filter(pill => !packMeta.rarityKeys || packMeta.rarityKeys.includes(pill.key));
  const gap = 2.0;
  const totalW = pills.reduce((acc, p) => acc + p.w, 0) + gap * (pills.length - 1);
  let px = 52 - totalW * 0.5;
  const py = 127.4;
  ctx.font = '700 4.0px ui-sans-serif, system-ui, sans-serif';
  for (const pill of pills) {
    roundRectPath(ctx, px, py, pill.w, 5.2, 1.5);
    if (pill.bg === "rainbow") {
      const rg = ctx.createLinearGradient(px, py, px + pill.w, py + 5.2);
      rg.addColorStop(0, "#ff3d7f");
      rg.addColorStop(0.28, "#ffb300");
      rg.addColorStop(0.55, "#22d39a");
      rg.addColorStop(0.78, "#2f9bff");
      rg.addColorStop(1, "#a855f7");
      ctx.fillStyle = rg;
    } else {
      ctx.fillStyle = pill.bg;
    }
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.42)";
    ctx.lineWidth = 0.3;
    ctx.stroke();
    ctx.fillStyle = pill.fg;
    ctx.fillText(pill.key, px + pill.w * 0.5, py + 2.75);
    px += pill.w + gap;
  }


  ctx.restore();
}

export function paintInventoryPack(canvas, metadata) {
  const pack = normalizePack(metadata);
  canvas.width = 156;
  canvas.height = 225;
  const paint = image => paintThreeKingdomsLabel(canvas, pack, false, image);
  paint(loadEditionArt(themeForPack(pack).artUrl, paint));
}

function buildSquareTextureCanvas(packMeta, isBack, artImg, potSize) {
  // Paint at true 104:150 aspect (768x1108 for 1024 POT, 416x600 for 512 POT),
  // then blit to a power-of-two square so WebGL 1 trilinear mipmapping is 100% valid.
  const label = document.createElement("canvas");
  label.width = potSize >= 1024 ? 768 : 416;
  label.height = potSize >= 1024 ? 1108 : 600;
  paintThreeKingdomsLabel(label, packMeta, isBack, artImg);

  const sq = document.createElement("canvas");
  sq.width = potSize;
  sq.height = potSize;
  sq.getContext("2d").drawImage(label, 0, 0, potSize, potSize);
  return sq;
}

// ---------------- Main Exported Controller ----------------

export function createPack3d(canvas, { onReadyChange, manual = false } = {}) {
  const reducedMotionQuery = typeof matchMedia === "function"
    ? matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  const mobileRender =
    (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches) ||
    (typeof navigator !== "undefined" && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent));
  const potSize = mobileRender && typeof navigator !== "undefined" && navigator.deviceMemory > 0 && navigator.deviceMemory <= 4
    ? 512
    : 1024;

  let destroyed = false;
  let ok = false;
  let gl = null;
  let program = null;
  let vbo = null;
  let textures = [null, null];
  let uniforms = null;
  let vertCount = 0;

  // Dynamic pack & interaction state
  let currentPack = { ...DEFAULT_PACK };
  let tear = 0;
  let fly = 0;
  let flyStart = 0;
  let face = 0;
  let spin = 0;
  let spinDir = 1;
  let tiltX = 0;
  let tiltY = 0;
  let tiltTargetX = 0;
  let tiltTargetY = 0;
  let omenKey = "N";
  let glowCur = OMEN_GLOW.N.slice();
  let glowTarget = OMEN_GLOW.N.slice();
  let urMix = 0;

  // Cached projection matrix & scale for exact getTearPoint()
  let lastMat = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  let lastScale = 0.92;
  let lastAspect = 0.62;

  let raf = 0;
  let lastTime = 0;
  let lastDraw = 0;

  // Texture pair cache keyed by pack signature (includes art-loaded flag)
  const labelCache = new Map();

  function notifyReady(state) {
    if (typeof onReadyChange === "function") {
      try {
        onReadyChange(Boolean(state));
      } catch {
        // Isolate callback exceptions from WebGL lifecycle
      }
    }
  }

  function packCacheKey(packMeta, hasArt) {
    const rKeys = Array.isArray(packMeta.rarityKeys) ? packMeta.rarityKeys.join(",") : "*";
    return `${packMeta.id}|${packMeta.edition}|${packMeta.title}|${packMeta.name}|${packMeta.subtitle}|${packMeta.code}|${packMeta.cardsPerPack}|${rKeys}|${hasArt ? 1 : 0}`;
  }

  function uploadTexture(unitIndex, sourceCanvas) {
    if (!ok || !gl || !textures[unitIndex]) return;
    gl.activeTexture(gl.TEXTURE0 + unitIndex);
    gl.bindTexture(gl.TEXTURE_2D, textures[unitIndex]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function syncPackTextures(packMeta) {
    if (!ok || !gl) return;
    const theme = themeForPack(packMeta);
    const targetId = packMeta.id;
    const loadedArt = loadEditionArt(theme.artUrl, (img) => {
      if (destroyed || !ok) return;
      // Refresh cached front texture with loaded artwork, and upload immediately if still active
      const keyWithArt = packCacheKey(packMeta, true);
      if (!labelCache.has(keyWithArt)) {
        const front = buildSquareTextureCanvas(packMeta, false, img, potSize);
        const back = labelCache.get(packCacheKey(packMeta, false))?.[1]
          || buildSquareTextureCanvas(packMeta, true, null, potSize);
        labelCache.set(keyWithArt, [front, back]);
      }
      if (currentPack.id === targetId && currentPack.edition === packMeta.edition) {
        const pair = labelCache.get(keyWithArt);
        uploadTexture(0, pair[0]);
        wake();
      }
    });

    const key = packCacheKey(packMeta, Boolean(loadedArt));
    let pair = labelCache.get(key);
    if (!pair) {
      pair = [
        buildSquareTextureCanvas(packMeta, false, loadedArt, potSize),
        buildSquareTextureCanvas(packMeta, true, null, potSize),
      ];
      if (labelCache.size > 12) {
        labelCache.delete(labelCache.keys().next().value);
      }
      labelCache.set(key, pair);
    }
    uploadTexture(0, pair[0]);
    uploadTexture(1, pair[1]);
  }

  function compileShader(context, type, source) {
    const shader = context.createShader(type);
    context.shaderSource(shader, source);
    context.compileShader(shader);
    if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
      const info = context.getShaderInfoLog(shader) || "WebGL shader compile failed";
      context.deleteShader(shader);
      throw new Error(info);
    }
    return shader;
  }

  function initGl() {
    if (!canvas || typeof canvas.getContext !== "function") return false;
    try {
      const attrs = { alpha: true, antialias: true, premultipliedAlpha: true };
      const ctx = canvas.getContext("webgl", attrs) || canvas.getContext("experimental-webgl", attrs);
      if (!ctx) return false;

      const vs = compileShader(ctx, ctx.VERTEX_SHADER, PACK_VS);
      const fs = compileShader(ctx, ctx.FRAGMENT_SHADER, PACK_FS);
      const prog = ctx.createProgram();
      ctx.attachShader(prog, vs);
      ctx.attachShader(prog, fs);
      ctx.bindAttribLocation(prog, 0, "aP");
      ctx.linkProgram(prog);
      ctx.deleteShader(vs);
      ctx.deleteShader(fs);
      if (!ctx.getProgramParameter(prog, ctx.LINK_STATUS)) {
        const info = ctx.getProgramInfoLog(prog) || "WebGL program link failed";
        ctx.deleteProgram(prog);
        throw new Error(info);
      }
      ctx.useProgram(prog);

      // Build double-sided subdivided pillow mesh (44 x 72 quads per side)
      const NU = 44;
      const NV = 72;
      const verts = new Float32Array(2 * NU * NV * 6 * 3);
      let offset = 0;
      for (const side of [1, -1]) {
        for (let j = 0; j < NV; j++) {
          const v0 = j / NV;
          const v1 = (j + 1) / NV;
          for (let i = 0; i < NU; i++) {
            const u0 = i / NU;
            const u1 = (i + 1) / NU;
            verts[offset++] = u0; verts[offset++] = v0; verts[offset++] = side;
            verts[offset++] = u1; verts[offset++] = v0; verts[offset++] = side;
            verts[offset++] = u1; verts[offset++] = v1; verts[offset++] = side;
            verts[offset++] = u0; verts[offset++] = v0; verts[offset++] = side;
            verts[offset++] = u1; verts[offset++] = v1; verts[offset++] = side;
            verts[offset++] = u0; verts[offset++] = v1; verts[offset++] = side;
          }
        }
      }

      const buf = ctx.createBuffer();
      ctx.bindBuffer(ctx.ARRAY_BUFFER, buf);
      ctx.bufferData(ctx.ARRAY_BUFFER, verts, ctx.STATIC_DRAW);
      ctx.enableVertexAttribArray(0);
      ctx.vertexAttribPointer(0, 3, ctx.FLOAT, false, 0, 0);

      const uMap = {};
      for (const name of UNIFORM_NAMES) {
        uMap[name] = ctx.getUniformLocation(prog, name);
      }

      const tex0 = ctx.createTexture();
      const tex1 = ctx.createTexture();
      ctx.uniform1i(uMap.uTex, 0);
      ctx.uniform1i(uMap.uTexB, 1);

      ctx.enable(ctx.DEPTH_TEST);
      ctx.enable(ctx.BLEND);
      ctx.blendFunc(ctx.ONE, ctx.ONE_MINUS_SRC_ALPHA);
      ctx.clearColor(0, 0, 0, 0);

      gl = ctx;
      program = prog;
      vbo = buf;
      textures = [tex0, tex1];
      uniforms = uMap;
      vertCount = verts.length / 3;
      ok = true;

      syncPackTextures(currentPack);
      resize();
      return true;
    } catch {
      ok = false;
      gl = null;
      return false;
    }
  }

  function resize() {
    if (!ok || !canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, mobileRender ? 1.5 : 2);
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!cw || !ch) return;
    const w = Math.max(1, Math.round(cw * dpr));
    const h = Math.max(1, Math.round(ch * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function draw(now, turn = 0) {
    if (!ok || !gl || !canvas || gl.isContextLost()) return;
    resize();
    if (!canvas.width || !canvas.height) return;

    const t = now * 0.001;
    const dt = lastTime ? Math.min(0.05, Math.max(0, (now - lastTime) * 0.001)) : 0.016;
    lastTime = now;

    const still = Boolean(reducedMotionQuery.matches);
    const tearing = tear > 0.001 || flyStart > 0;
    const targetFace = tearing ? 1 : 0;
    const faceEase = still ? 1 : 1 - Math.exp(-dt * 11);
    face += (targetFace - face) * faceEase;

    if (still) {
      spin = 0;
    } else if (spin > 0) {
      spin *= Math.exp(-dt * 4.4);
      if (spin < 0.0015) spin = 0;
    }

    const tiltEase = still ? 1 : 1 - Math.exp(-dt * 10);
    tiltX += (tiltTargetX - tiltX) * tiltEase;
    tiltY += (tiltTargetY - tiltY) * tiltEase;

    const glowEase = still ? 1 : 1 - Math.exp(-dt * 10);
    for (let i = 0; i < 3; i++) {
      glowCur[i] += (glowTarget[i] - glowCur[i]) * glowEase;
    }
    const urTarget = omenKey === "UR" ? 1 : 0;
    urMix += (urTarget - urMix) * glowEase;

    const loose = 1 - face;
    const idleYaw = still ? 0 : 0.34 * Math.sin(t * 0.85);
    const idlePitch = still ? 0 : 0.08 * Math.sin(t * 0.62 + 1.0) - 0.04;
    const idleRoll = still ? 0 : -0.045;

    const ptrYaw = tiltX * 0.36 * (0.35 + 0.65 * loose);
    const ptrPitch = -tiltY * 0.24 * (0.35 + 0.65 * loose);
    const swapSpin = -spinDir * TAU * spin * spin;

    const yaw = idleYaw * loose + ptrYaw + swapSpin + turn;
    const pitch = idlePitch * loose + ptrPitch;
    const roll = idleRoll * loose;

    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cx = Math.cos(pitch);
    const sx = Math.sin(pitch);
    const cz = Math.cos(roll);
    const sz = Math.sin(roll);

    // M = Ry * Rx * Rz (column-major 3x3)
    const m = [
      cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
      -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
      sy * cx, -sx, cy * cx,
    ];

    fly = flyStart ? Math.min(1, Math.pow(Math.max(0, (now - flyStart) / 460), 1.35)) : 0;

    const aspect = canvas.width / canvas.height;
    // Self-fit to canvas aspect so pouch fills .wrapper cleanly with bleed room for tilt & curling strip
    const fitScale = Math.min(1.02, 1.45 * aspect);
    const effectiveScale = fitScale * (1 - 0.24 * spin);

    lastMat = m;
    lastScale = effectiveScale;
    lastAspect = aspect;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(uniforms.uM, false, m);
    gl.uniform1f(uniforms.uAspect, aspect);
    gl.uniform1f(uniforms.uTear, tear);
    gl.uniform1f(uniforms.uKappa, 0.55 + 1.28 * tear);
    gl.uniform1f(uniforms.uScale, effectiveScale);
    gl.uniform1f(uniforms.uTime, t);
    gl.uniform1f(uniforms.uUr, urMix);

    const shine = Math.min(1, tear * 2.8 + (flyStart ? 0.45 : 0));
    gl.uniform3f(uniforms.uGlow, glowCur[0] * shine, glowCur[1] * shine, glowCur[2] * shine);

    // Pass 0: main pouch body
    gl.uniform1f(uniforms.uPass, 0);
    gl.uniform1f(uniforms.uFly, 0);
    gl.uniform1f(uniforms.uAlpha, 1);
    gl.drawArrays(gl.TRIANGLES, 0, vertCount);

    // Pass 1: curling / launching top tear strip
    if (tear > 0.001 && fly < 1) {
      gl.uniform1f(uniforms.uPass, 1);
      gl.uniform1f(uniforms.uFly, fly);
      gl.uniform1f(uniforms.uAlpha, 1 - fly);
      gl.drawArrays(gl.TRIANGLES, 0, vertCount);
    }
  }

  function frame(now) {
    raf = 0;
    if (destroyed || !ok) return;
    if (typeof document !== "undefined" && document.hidden) return;
    if (!canvas.clientWidth || !canvas.clientHeight) return;

    const still = Boolean(reducedMotionQuery.matches);
    const activeAnim =
      tear > 0.001 ||
      (flyStart > 0 && fly < 1) ||
      spin > 0.002 ||
      Math.abs(tiltTargetX - tiltX) > 0.004 ||
      Math.abs(tiltTargetY - tiltY) > 0.004 ||
      (face > 0.01 && face < 0.99);

    // Throttle gentle idle breathing slightly on mobile to keep thermals cool
    if (!activeAnim && !still && mobileRender && now - lastDraw < 32) {
      raf = requestAnimationFrame(frame);
      return;
    }

    lastDraw = now;
    draw(now);

    if (!still || activeAnim) {
      raf = requestAnimationFrame(frame);
    }
  }

  function wake() {
    if (manual) return;
    if (destroyed || !ok) return;
    if (typeof document !== "undefined" && document.hidden) return;
    if (!raf) {
      lastTime = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function getTearPoint() {
    if (!canvas) return [0, 0];
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      const parentRect = canvas.parentElement?.getBoundingClientRect();
      if (!parentRect) return [0, 0];
      return [parentRect.left + parentRect.width * tear, parentRect.top + parentRect.height * V0];
    }
    if (!ok) {
      const parentRect = canvas.parentElement?.getBoundingClientRect() || rect;
      return [parentRect.left + parentRect.width * tear, parentRect.top + parentRect.height * V0];
    }

    // Project exact 3D tear notch vertex through current transform & perspective
    const px = (tear * 2 - 1) * lastScale;
    const py = ((1 - 2 * V0) * HH) * lastScale;
    const pz = pillowCpu(tear, V0) * lastScale;
    const m = lastMat;
    const qx = m[0] * px + m[3] * py + m[6] * pz;
    const qy = m[1] * px + m[4] * py + m[7] * pz;
    const qz = m[2] * px + m[5] * py + m[8] * pz;
    const w = Math.max(0.1, 9.0 - qz);
    const ndcX = (qx * 4.333 / lastAspect) / w;
    const ndcY = (qy * 4.333) / w;
    return [
      rect.left + (ndcX * 0.5 + 0.5) * rect.width,
      rect.top + (0.5 - ndcY * 0.5) * rect.height,
    ];
  }

  // Event & lifecycle listeners
  const onContextLost = (event) => {
    event.preventDefault();
    ok = false;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    notifyReady(false);
  };

  const onContextRestored = () => {
    if (destroyed) return;
    const restored = initGl();
    notifyReady(restored);
    if (restored) wake();
  };

  const onVisibilityChange = () => {
    if (destroyed) return;
    if (document.hidden) {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    } else if (ok) {
      wake();
    }
  };

  const onWindowResize = () => {
    if (destroyed || !ok) return;
    resize();
    wake();
  };

  const onMotionChange = () => {
    if (destroyed || !ok) return;
    wake();
  };

  let resizeObserver = null;

  if (canvas) {
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        if (destroyed || !ok) return;
        resize();
        wake();
      });
      resizeObserver.observe(canvas);
    }
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }
  if (typeof window !== "undefined") {
    window.addEventListener("resize", onWindowResize, { passive: true });
  }
  if (typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", onMotionChange);
  }

  // Initialize WebGL immediately
  const initialized = initGl();
  notifyReady(initialized);
  if (initialized) wake();

  return {
    isReady() {
      return ok;
    },

    setPack(packMeta) {
      currentPack = normalizePack(packMeta);
      if (ok) {
        syncPackTextures(currentPack);
        wake();
      }
    },

    setTear(progress01) {
      tear = clamp(Number(progress01) || 0, 0, 1);
      if (tear < 0.99 && flyStart) {
        flyStart = 0;
        fly = 0;
      }
      if (ok) wake();
    },

    setOmen(rarityKey) {
      const key = OMEN_GLOW[rarityKey] ? rarityKey : "N";
      omenKey = key;
      glowTarget = OMEN_GLOW[key].slice();
      if (tear <= 0.001) {
        glowCur = glowTarget.slice();
        urMix = key === "UR" ? 1 : 0;
      }
      if (ok) wake();
    },

    setTilt(nx, ny) {
      tiltTargetX = clamp(Number(nx) || 0, -1, 1);
      tiltTargetY = clamp(Number(ny) || 0, -1, 1);
      if (ok) wake();
    },

    triggerSwap(dir = 1) {
      spinDir = dir < 0 ? -1 : 1;
      spin = reducedMotionQuery.matches ? 0 : 1;
      if (ok) wake();
    },

    launchTearFly() {
      tear = 1;
      flyStart = performance.now();
      fly = 0;
      if (ok) wake();
    },

    reset() {
      tear = 0;
      fly = 0;
      flyStart = 0;
      tiltTargetX = 0;
      tiltTargetY = 0;
      tiltX = 0;
      tiltY = 0;
      omenKey = "N";
      glowTarget = OMEN_GLOW.N.slice();
      glowCur = OMEN_GLOW.N.slice();
      urMix = 0;
      if (ok) {
        draw(performance.now());
        wake();
      }
    },

    draw,
    getTearPoint,
    resize,
    wake,

    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      if (canvas) {
        canvas.removeEventListener("webglcontextlost", onContextLost);
        canvas.removeEventListener("webglcontextrestored", onContextRestored);
      }
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", onWindowResize);
      }
      if (typeof reducedMotionQuery.removeEventListener === "function") {
        reducedMotionQuery.removeEventListener("change", onMotionChange);
      }
      if (gl && !gl.isContextLost()) {
        for (const tex of textures) {
          if (tex) gl.deleteTexture(tex);
        }
        if (vbo) gl.deleteBuffer(vbo);
        if (program) gl.deleteProgram(program);
      }
      textures = [null, null];
      vbo = null;
      program = null;
      gl = null;
      ok = false;
      labelCache.clear();
    },
  };
}
