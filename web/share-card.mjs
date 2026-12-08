// Offline High-DPI Collectible Card PNG Exporter for 「拾卷 · 三国演义 · 五千万分之一」
// Zero-dependency client-side Canvas renderer (760×1180 @2x) matching card-plate.mjs craft.

import { getCustomPortrait } from "./portrait-manifest.mjs";
import { portrait } from "./portrait.mjs";
import { talentsFor } from "./talents.mjs";

const CARD_W = 760;
const CARD_H = 1180;

const FONT_SERIF = '"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", Georgia, serif';
const FONT_SANS = '"Microsoft YaHei", "PingFang SC", system-ui, sans-serif';
const FONT_MONO = 'ui-monospace, Menlo, Consolas, monospace';

const RARITY_DOT_COLORS = {
  N: "#82411d",
  R: "#245b9f",
  SR: "#6c3fb5",
  SSR: "#c97914",
  UR: "#c23b84",
};

const RARITY_THEMES = {
  N: {
    rimStops: ["#515e6b", "#8a9ca8", "#f7ead0", "#8a9ca8", "#515e6b"],
    border: "#8295a1",
    matGlow: ["rgba(232, 206, 152, 0.22)", "rgba(130, 149, 161, 0.08)"],
    pillBg: ["#d5cfc2", "#c8c0b0"],
    pillBorder: "#968f82",
    pillText: "#464038",
    scoreBg: ["#f7ecd2", "#efe0be"],
    scoreBorder: "#967c50",
    scoreText: "#3d2f1d",
    lifeStops: ["#9b7b4c", "#c49449"],
  },
  R: {
    rimStops: ["#29517b", "#649ed4", "#dcf1ff", "#649ed4", "#29517b"],
    border: "#68a3d8",
    matGlow: ["rgba(104, 174, 240, 0.34)", "rgba(42, 88, 138, 0.12)"],
    pillBg: ["#2f639a", "#214b78"],
    pillBorder: "#7ab0e5",
    pillText: "#eef7ff",
    scoreBg: ["#e2effc", "#d0e4f8"],
    scoreBorder: "#5388bd",
    scoreText: "#173d68",
    lifeStops: ["#4d85c4", "#78b3ee"],
  },
  SR: {
    rimStops: ["#5b4375", "#b695db", "#f6e7ff", "#b695db", "#5b4375"],
    border: "#bc9be0",
    matGlow: ["rgba(176, 128, 244, 0.38)", "rgba(96, 62, 152, 0.14)"],
    pillBg: ["#6e588e", "#554273"],
    pillBorder: "#ad96cc",
    pillText: "#f6edff",
    scoreBg: ["#f0e5fc", "#e3d3f7"],
    scoreBorder: "#8862be",
    scoreText: "#3a2066",
    lifeStops: ["#7a52ba", "#b48cf0"],
  },
  SSR: {
    rimStops: ["#8c6222", "#e8be66", "#fff1c4", "#e8be66", "#8c6222"],
    border: "#efc670",
    matGlow: ["rgba(246, 194, 88, 0.46)", "rgba(182, 118, 28, 0.16)"],
    pillBg: ["#a66c14", "#f3cc65", "#a66c14"],
    pillBorder: "#f5d78e",
    pillText: "#3a2204",
    scoreBg: ["#fbe3a4", "#f2c15a"],
    scoreBorder: "#b37a24",
    scoreText: "#4a2b06",
    lifeStops: ["#cc831e", "#f5c75d"],
  },
  UR: {
    rimStops: ["#ff5aa0", "#ffaa3b", "#ffe45e", "#3ce0a4", "#42a6ff", "#b074ff", "#ff5aa0"],
    border: "rgba(255, 255, 255, 0.84)",
    matGlow: ["rgba(255, 92, 168, 0.44)", "rgba(56, 218, 198, 0.34)"],
    pillBg: ["#ff3d7f", "#ff9424", "#f5c400", "#18c98f", "#2f9bff", "#a855f7"],
    pillBorder: "rgba(255, 255, 255, 0.85)",
    pillText: "#ffffff",
    scoreBg: ["rgba(255, 255, 255, 0.86)", "rgba(255, 248, 252, 0.78)"],
    scoreBorder: "rgba(218, 92, 162, 0.56)",
    scoreText: "#d91c70",
    lifeStops: ["#34223a", "#9e2b64", "#e83b84", "#ffa347"],
  },
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function formatAgePlain(months) {
  const safe = Number.isFinite(months) ? Math.max(0, Math.floor(months)) : 0;
  if (safe < 12) return `${Math.max(1, safe)}个月`;
  const y = Math.floor(safe / 12);
  const m = safe % 12;
  return m && y < 6 ? `${y}岁${m}个月` : `${y}岁`;
}

function formatRemainingPlain(months) {
  if (months === null || months === undefined || !Number.isFinite(months)) return "未详";
  const safe = Math.max(0, Math.floor(months));
  if (safe < 12) return `${Math.max(1, safe)}个月`;
  const y = Math.floor(safe / 12);
  const m = safe % 12;
  return y < 3 && m ? `${y}年${m}个月` : `${y}年`;
}

function roundedRectPath(ctx, x, y, w, h, r) {
  let tl, tr, br, bl;
  if (typeof r === "number") {
    tl = tr = br = bl = Math.min(r, w / 2, h / 2);
  } else {
    tl = Math.min(r.tl || 0, w / 2, h / 2);
    tr = Math.min(r.tr || 0, w / 2, h / 2);
    br = Math.min(r.br || 0, w / 2, h / 2);
    bl = Math.min(r.bl || 0, w / 2, h / 2);
  }
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  if (tr) ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  if (br) ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  if (bl) ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  if (tl) ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

function makeLinearStops(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  if (stops.length === 1) {
    g.addColorStop(0, stops[0]);
    g.addColorStop(1, stops[0]);
  } else {
    stops.forEach((color, idx) => g.addColorStop(idx / (stops.length - 1), color));
  }
  return g;
}

function drawSparkleStar(ctx, x, y, outerR, innerR, rotation = 0) {
  if (outerR <= 0.2) return;
  ctx.save();
  ctx.translate(x, y);
  if (rotation) ctx.rotate(rotation);
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const r = k % 2 === 0 ? outerR : innerR;
    const a = (k * Math.PI) / 4;
    const sx = Math.cos(a) * r;
    const sy = Math.sin(a) * r;
    if (k === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function wrapCjkText(ctx, text, maxWidth, maxLines = 2) {
  const raw = String(text ?? "").trim();
  if (!raw) return [];
  const lines = [];
  let line = "";
  const chars = [...raw];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === "\n") {
      lines.push(line);
      line = "";
      if (lines.length >= maxLines) break;
      continue;
    }
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      if (lines.length === maxLines - 1) {
        let trimmed = line;
        while (trimmed.length > 1 && ctx.measureText(trimmed + "…").width > maxWidth) {
          trimmed = trimmed.slice(0, -1);
        }
        lines.push(trimmed + "…");
        return lines;
      }
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) {
    lines.push(line);
  }
  return lines;
}

function fitTextSingleLine(ctx, text, maxWidth) {
  const raw = String(text ?? "");
  if (ctx.measureText(raw).width <= maxWidth) return raw;
  let chars = [...raw];
  while (chars.length > 1 && ctx.measureText(chars.join("") + "…").width > maxWidth) {
    chars.pop();
  }
  return chars.join("") + "…";
}

function loadImageWithTimeout(src, timeoutMs = 1800) {
  if (typeof Image === "undefined" || !src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => done(null), timeoutMs);
    img.addEventListener("load", () => done(img.naturalWidth > 0 ? img : null), { once: true });
    img.addEventListener("error", () => done(null), { once: true });
    img.src = src;
    if (img.complete && img.naturalWidth > 0) done(img);
  });
}

async function resolvePortraitDrawable(card, portraitSource) {
  const custom = getCustomPortrait(card);
  const focalY = custom?.focalY ?? 0.30;

  let node = portraitSource || null;
  let modeHint = "";
  let stateHint = "";

  if (node && typeof Element !== "undefined" && node instanceof Element) {
    modeHint = node.dataset?.portraitMode || "";
    stateHint = node.dataset?.portraitState || "";
    if (!(node instanceof HTMLCanvasElement) && !(node instanceof HTMLImageElement)) {
      const inner = node.querySelector("canvas, img");
      if (inner) node = inner;
    }
  }

  // If this card has a bespoke custom portrait and the caller either passed nothing or the
  // canvas was still loading its PNG, prefer loading the sharp bespoke PNG directly.
  if (custom && (!node || stateHint === "loading" || modeHint === "custom")) {
    const img = await loadImageWithTimeout(custom.src, 1800);
    if (img) {
      return { source: img, smooth: true, focalY };
    }
  }

  if (node) {
    const sw = node.naturalWidth || node.width || 0;
    const sh = node.naturalHeight || node.height || 0;
    if (sw > 0 && sh > 0) {
      const isBespoke = Boolean(custom) || modeHint === "custom" || sw >= 360 || (typeof HTMLImageElement !== "undefined" && node instanceof HTMLImageElement);
      return { source: node, smooth: isBespoke, focalY };
    }
  }

  // Fallback: render procedural pixel portrait cleanly offscreen if DOM is available
  if (typeof document !== "undefined") {
    try {
      const frame = portrait(card);
      const canvas = frame?.querySelector?.("canvas");
      if (canvas && canvas.width > 0 && canvas.height > 0) {
        return { source: canvas, smooth: Boolean(custom), focalY };
      }
    } catch {
      // Fall through to painted landscape fallback
    }
  }

  return null;
}

function drawPaintedFallbackPortrait(ctx, x, y, w, h, rarity) {
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  if (rarity === "UR") {
    sky.addColorStop(0, "#24193c");
    sky.addColorStop(0.55, "#6b3864");
    sky.addColorStop(1, "#df9c7a");
  } else if (rarity === "SSR") {
    sky.addColorStop(0, "#262038");
    sky.addColorStop(0.58, "#8c5730");
    sky.addColorStop(1, "#e8be76");
  } else {
    sky.addColorStop(0, "#1d3145");
    sky.addColorStop(0.6, "#4d6d7a");
    sky.addColorStop(1, "#c8b996");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);

  // Soft celestial sun/moon
  const sunX = x + w * 0.72;
  const sunY = y + h * 0.34;
  const glow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 74);
  glow.addColorStop(0, "rgba(255, 246, 214, 0.92)");
  glow.addColorStop(0.35, "rgba(255, 216, 152, 0.34)");
  glow.addColorStop(1, "rgba(255, 216, 152, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 74, 0, Math.PI * 2);
  ctx.fill();

  // Layered distant ink-wash Three Kingdoms ridges
  const layers = [
    { color: "rgba(32, 42, 56, 0.42)", base: 0.68, amp: 24, phase: 0.8 },
    { color: "rgba(24, 32, 44, 0.66)", base: 0.78, amp: 18, phase: 2.3 },
    { color: "rgba(16, 22, 32, 0.86)", base: 0.88, amp: 12, phase: 4.1 },
  ];
  for (const layer of layers) {
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let px = 0; px <= w; px += 18) {
      const t = px / w;
      const ridge =
        Math.sin(t * 5.2 + layer.phase) * layer.amp +
        Math.cos(t * 11.4 + layer.phase * 1.4) * (layer.amp * 0.42);
      ctx.lineTo(x + px, y + h * layer.base + ridge);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fillStyle = layer.color;
    ctx.fill();
  }
}

function drawCoverPortrait(ctx, drawable, x, y, w, h, rarity) {
  ctx.save();
  roundedRectPath(ctx, x, y, w, h, { tl: 10, tr: 10, br: 0, bl: 0 });
  ctx.clip();

  if (drawable && drawable.source) {
    const src = drawable.source;
    const sw = src.naturalWidth || src.width;
    const sh = src.naturalHeight || src.height;
    const sa = sw / sh;
    const da = w / h;
    let sx = 0;
    let sy = 0;
    let cw = sw;
    let ch = sh;
    if (Math.abs(sa - da) > 0.015) {
      if (sa < da) {
        cw = sw;
        ch = Math.round(sw / da);
        const targetY = Math.round(sh * (drawable.focalY ?? 0.30) - ch * 0.42);
        sy = clamp(targetY, 0, Math.max(0, sh - ch));
      } else {
        ch = sh;
        cw = Math.round(sh * da);
        sx = Math.round((sw - cw) / 2);
      }
    }
    ctx.imageSmoothingEnabled = Boolean(drawable.smooth);
    if (drawable.smooth && "imageSmoothingQuality" in ctx) {
      ctx.imageSmoothingQuality = "high";
    }
    ctx.drawImage(src, sx, sy, cw, ch, x, y, w, h);
  } else {
    drawPaintedFallbackPortrait(ctx, x, y, w, h, rarity);
  }

  // Subtle top highlight & bottom grounding vignette for gallery depth
  const vig = ctx.createLinearGradient(x, y, x, y + h);
  vig.addColorStop(0, "rgba(18, 16, 22, 0.14)");
  vig.addColorStop(0.18, "rgba(0, 0, 0, 0)");
  vig.addColorStop(0.84, "rgba(0, 0, 0, 0)");
  vig.addColorStop(1, "rgba(18, 12, 8, 0.24)");
  ctx.fillStyle = vig;
  ctx.fillRect(x, y, w, h);

  ctx.restore();

  // Crisp inner portrait frame border
  roundedRectPath(ctx, x, y, w, h, { tl: 10, tr: 10, br: 0, bl: 0 });
  ctx.lineWidth = rarity === "UR" ? 2.5 : 2;
  ctx.strokeStyle = rarity === "UR" ? "#2b2133" : "#51422e";
  ctx.stroke();
}

function drawRarityPill(ctx, x, y, rarity, { fontSize = 18, padX = 12, height = 30 } = {}) {
  const theme = RARITY_THEMES[rarity] || RARITY_THEMES.N;
  ctx.save();
  ctx.font = `700 ${fontSize}px Georgia, ${FONT_SERIF}`;
  const textW = ctx.measureText(rarity).width;
  const w = Math.max(height + 12, Math.ceil(textW + padX * 2));

  if (rarity === "UR") {
    ctx.shadowColor = "rgba(255, 92, 168, 0.52)";
    ctx.shadowBlur = 12;
  }

  roundedRectPath(ctx, x, y, w, height, 6);
  ctx.fillStyle = makeLinearStops(ctx, x, y, x + w, y + height * 0.4, theme.pillBg);
  ctx.fill();
  ctx.shadowBlur = 0;

  if (rarity === "UR") {
    const sheen = ctx.createLinearGradient(x, y, x + w, y + height);
    sheen.addColorStop(0.24, "rgba(255,255,255,0)");
    sheen.addColorStop(0.46, "rgba(255,255,255,0.44)");
    sheen.addColorStop(0.62, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fill();
  }

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = theme.pillBorder;
  ctx.stroke();

  ctx.fillStyle = theme.pillText;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (rarity === "UR") {
    ctx.shadowColor = "rgba(24, 10, 34, 0.58)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
  }
  ctx.fillText(rarity, x + w / 2, y + height / 2 + 0.5);
  ctx.restore();
  return w;
}

function drawEngravedHeading(ctx, x, y, width, title, isUR) {
  ctx.save();
  ctx.font = `700 15px ${FONT_SANS}`;
  ctx.fillStyle = isUR ? "#5f3962" : "#725b38";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, x, y);
  const labelW = ctx.measureText(title).width;
  const lineStart = x + labelW + 14;
  if (lineStart < x + width) {
    const lineGrad = ctx.createLinearGradient(lineStart, y, x + width, y);
    lineGrad.addColorStop(0, isUR ? "rgba(176, 118, 168, 0.65)" : "#ae986c");
    lineGrad.addColorStop(1, "rgba(174, 152, 108, 0)");
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lineStart, y);
    ctx.lineTo(x + width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBreakthroughRadar(ctx, card, centerX, centerY, maxRadius) {
  const attrs = Array.isArray(card.attributes) && card.attributes.length === 6
    ? card.attributes
    : ["体魄", "才智", "武勇", "声望", "风仪", "气运"].map((name, index) => ({
        index, name, score: 50, rank: 25_000_000, tier: 0, rarity: "N",
      }));

  const isURCard = card.rarity === "UR";
  const hasURAttr = attrs.some((a) => a.rarity === "UR");
  const usePrismatic = isURCard || hasURAttr;

  const peak = Math.max(...attrs.map((a) => a.score || 0));
  // Exact same breakthrough proportion as card-plate.mjs (44/58 when >100)
  const hundredRadius = peak > 100 ? maxRadius * (44 / 58) : maxRadius;
  const reach = (score) =>
    score <= 100
      ? (hundredRadius * Math.max(0, score)) / 100
      : hundredRadius + (maxRadius - hundredRadius) * Math.min(1, (score - 100) / 72);

  const point = (i, r) => [
    centerX + Math.sin((i * Math.PI) / 3) * r,
    centerY - Math.cos((i * Math.PI) / 3) * r,
  ];

  const hexPath = (radii) => {
    ctx.beginPath();
    radii.forEach((r, i) => {
      const [px, py] = point(i, r);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
  };

  ctx.save();

  // Concentric 25/50/75/100 hex web
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = usePrismatic ? "rgba(170, 134, 128, 0.56)" : "#c7b98f";
  for (const frac of [0.25, 0.5, 0.75, 1]) {
    hexPath(attrs.map(() => hundredRadius * frac));
    ctx.stroke();
  }

  // Outer dashed breakthrough ring when any attribute > 100
  if (peak > 100) {
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = usePrismatic ? "rgba(208, 118, 178, 0.52)" : "rgba(181, 130, 56, 0.48)";
    ctx.lineWidth = 1.4;
    hexPath(attrs.map(() => maxRadius));
    ctx.stroke();
    ctx.restore();
  }

  // Spokes
  for (let i = 0; i < 6; i++) {
    const axisReach = Math.max(hundredRadius, reach(attrs[i].score || 0));
    const [ex, ey] = point(i, axisReach);
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }

  // Filled attribute polygon
  const radii = attrs.map((a) => reach(a.score || 0));
  hexPath(radii);

  if (usePrismatic) {
    const fillGrad = ctx.createLinearGradient(
      centerX - maxRadius,
      centerY - maxRadius,
      centerX + maxRadius,
      centerY + maxRadius
    );
    fillGrad.addColorStop(0, "rgba(246, 102, 146, 0.28)");
    fillGrad.addColorStop(0.26, "rgba(246, 172, 74, 0.25)");
    fillGrad.addColorStop(0.54, "rgba(92, 214, 200, 0.22)");
    fillGrad.addColorStop(0.78, "rgba(154, 128, 246, 0.24)");
    fillGrad.addColorStop(1, "rgba(240, 108, 180, 0.28)");
    ctx.fillStyle = fillGrad;
    ctx.fill();

    const strokeGrad = ctx.createLinearGradient(
      centerX - maxRadius,
      centerY - maxRadius,
      centerX + maxRadius,
      centerY + maxRadius
    );
    strokeGrad.addColorStop(0, "#d94a7d");
    strokeGrad.addColorStop(0.26, "#df8a26");
    strokeGrad.addColorStop(0.54, "#2ca89a");
    strokeGrad.addColorStop(0.78, "#7e57dd");
    strokeGrad.addColorStop(1, "#d94a7d");

    ctx.save();
    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = 5.4;
    ctx.globalAlpha = 0.22;
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = 0.96;
    ctx.stroke();
    ctx.restore();
  } else {
    const grad = ctx.createRadialGradient(centerX, centerY, 8, centerX, centerY, maxRadius);
    grad.addColorStop(0, "rgba(216, 146, 68, 0.18)");
    grad.addColorStop(1, "rgba(182, 102, 50, 0.36)");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = "#955123";
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }

  // Vertices + UR/SSR 4-point star sparkles
  attrs.forEach((attr, i) => {
    const [px, py] = point(i, radii[i]);
    const isRare = (attr.tier || 0) >= 1;
    const isUR = attr.rarity === "UR";
    const isSSR = attr.rarity === "SSR";
    const dotColor = RARITY_DOT_COLORS[attr.rarity] || "#82411d";

    if (isUR) {
      const haloR = 19;
      const halo = ctx.createRadialGradient(px, py, 1, px, py, haloR);
      halo.addColorStop(0, "rgba(255, 253, 246, 0.94)");
      halo.addColorStop(0.32, "rgba(244, 102, 174, 0.56)");
      halo.addColorStop(0.66, "rgba(250, 198, 88, 0.28)");
      halo.addColorStop(1, "rgba(122, 224, 242, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, py, haloR, 0, Math.PI * 2);
      ctx.fill();

      const dotGrad = ctx.createLinearGradient(px - 6, py - 6, px + 6, py + 6);
      dotGrad.addColorStop(0, "#ff5594");
      dotGrad.addColorStop(0.5, "#f7bc46");
      dotGrad.addColorStop(1, "#4cd6c8");
      ctx.beginPath();
      ctx.arc(px, py, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = dotGrad;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.94)";
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 196, 226, 0.78)";
      drawSparkleStar(ctx, px, py, 12.6, 3.0, 0.08);
      ctx.fillStyle = "#ffffff";
      drawSparkleStar(ctx, px, py, 9.8, 2.0, 0.08);

      const fleckAngle = i * 1.05 - 0.55;
      ctx.fillStyle = i % 2 === 0 ? "#ffe69c" : "#9af2ea";
      drawSparkleStar(ctx, px + Math.cos(fleckAngle) * 12, py + Math.sin(fleckAngle) * 12, 4.4, 1.0, 0);
    } else if (isSSR) {
      const haloR = 15;
      const halo = ctx.createRadialGradient(px, py, 1, px, py, haloR);
      halo.addColorStop(0, "rgba(255, 248, 212, 0.88)");
      halo.addColorStop(0.45, "rgba(244, 174, 52, 0.46)");
      halo.addColorStop(1, "rgba(232, 144, 28, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, py, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(px, py, 5.6, 0, Math.PI * 2);
      ctx.fillStyle = "#df8214";
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = "rgba(255, 246, 208, 0.92)";
      ctx.stroke();

      ctx.fillStyle = "rgba(247, 190, 74, 0.62)";
      drawSparkleStar(ctx, px, py, 9.5, 2.1, 0);
      ctx.fillStyle = "#fff9e4";
      drawSparkleStar(ctx, px, py, 7.4, 1.5, 0);
    } else {
      ctx.beginPath();
      ctx.arc(px, py, isRare ? 5.6 : 4.0, 0, Math.PI * 2);
      ctx.fillStyle = dotColor;
      ctx.fill();
      if (isRare) {
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
      }
    }
  });

  // Crisp axis labels + scores + rarity mini-badges around the hexagon
  const labelOffset = [
    [0, -(maxRadius + 22)],
    [maxRadius * 1.18 + 64, -(maxRadius * 0.54)],
    [maxRadius * 1.18 + 64, maxRadius * 0.54],
    [0, maxRadius + 22],
    [-(maxRadius * 1.18 + 64), maxRadius * 0.54],
    [-(maxRadius * 1.18 + 64), -(maxRadius * 0.54)],
  ];

  attrs.forEach((attr, i) => {
    const [dx, dy] = labelOffset[i];
    const lx = centerX + dx;
    const ly = centerY + dy;

    const nameText = attr.name;
    const scoreText = String(attr.score ?? 0);
    const hasBadge = (attr.tier || 0) >= 1 && attr.rarity;

    ctx.font = `600 17px ${FONT_SANS}`;
    const nameW = ctx.measureText(nameText).width;
    ctx.font = `800 18px Georgia, ${FONT_SANS}`;
    const scoreW = ctx.measureText(scoreText).width;

    let badgeW = 0;
    if (hasBadge) {
      ctx.font = `700 12px ${FONT_SANS}`;
      badgeW = Math.ceil(ctx.measureText(attr.rarity).width + 12);
    }

    const totalW = nameW + 6 + scoreW + (hasBadge ? 6 + badgeW : 0);
    const pillW = totalW + 18;
    const pillH = 28;
    const pillX = lx - pillW / 2;
    const pillY = ly - pillH / 2;

    roundedRectPath(ctx, pillX, pillY, pillW, pillH, 8);
    ctx.fillStyle = isURCard ? "rgba(255, 252, 248, 0.72)" : "rgba(252, 244, 224, 0.86)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = isURCard ? "rgba(196, 152, 186, 0.34)" : "rgba(176, 152, 112, 0.36)";
    ctx.stroke();

    let curX = pillX + 9;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillStyle = "#453821";
    ctx.fillText(nameText, curX, ly + 0.5);
    curX += nameW + 6;

    ctx.font = `800 18px Georgia, ${FONT_SANS}`;
    if (attr.rarity === "UR") {
      ctx.fillStyle = makeLinearStops(ctx, curX, ly, curX + scoreW, ly, [
        "#e11d74",
        "#e07a00",
        "#0f9d6e",
        "#2563eb",
        "#8b3df0",
      ]);
    } else if (attr.rarity === "SSR") {
      ctx.fillStyle = "#bf6e06";
    } else if (attr.rarity === "SR") {
      ctx.fillStyle = "#6c3fb5";
    } else if (attr.rarity === "R") {
      ctx.fillStyle = "#245b9f";
    } else {
      ctx.fillStyle = "#3f3322";
    }
    ctx.fillText(scoreText, curX, ly + 0.5);
    curX += scoreW + 6;

    if (hasBadge) {
      const by = ly - 9;
      roundedRectPath(ctx, curX, by, badgeW, 18, 4);
      if (attr.rarity === "UR") {
        ctx.fillStyle = makeLinearStops(ctx, curX, by, curX + badgeW, by + 18, [
          "#ff3d7f",
          "#ff9424",
          "#18c98f",
          "#2f9bff",
          "#a855f7",
        ]);
      } else if (attr.rarity === "SSR") {
        ctx.fillStyle = makeLinearStops(ctx, curX, by, curX + badgeW, by, ["#b47110", "#f3ca60", "#b47110"]);
      } else if (attr.rarity === "SR") {
        ctx.fillStyle = "#6c3fb5";
      } else {
        ctx.fillStyle = "#245b9f";
      }
      ctx.fill();

      ctx.font = `700 12px ${FONT_SANS}`;
      ctx.fillStyle = attr.rarity === "SSR" ? "#382102" : "#ffffff";
      ctx.textAlign = "center";
      ctx.fillText(attr.rarity, curX + badgeW / 2, ly + 0.5);
    }
  });

  ctx.restore();
}

function drawTalentChip(ctx, x, y, w, h, talent) {
  const grade = talent.rarity || "N";
  ctx.save();
  roundedRectPath(ctx, x, y, w, h, 8);

  if (grade === "UR") {
    ctx.shadowColor = "rgba(235, 86, 152, 0.34)";
    ctx.shadowBlur = 10;
    ctx.fillStyle = makeLinearStops(ctx, x, y, x + w, y + h * 0.25, [
      "#ff457b",
      "#ff8f36",
      "#f4c63a",
      "#20cfa0",
      "#34b2f8",
    ]);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Subtle sheen highlight
    const sheen = ctx.createLinearGradient(x, y, x + w, y + h);
    sheen.addColorStop(0.24, "rgba(255,255,255,0)");
    sheen.addColorStop(0.46, "rgba(255,255,255,0.34)");
    sheen.addColorStop(0.62, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen;
    ctx.fill();

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
    ctx.stroke();
  } else if (grade === "SSR") {
    ctx.fillStyle = makeLinearStops(ctx, x, y, x + w, y + h * 0.4, [
      "#cf9448",
      "#f4ca78",
      "#ffe6a7",
      "#e3b45c",
      "#cc9341",
    ]);
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = "#b38340";
    ctx.stroke();
  } else if (grade === "SR") {
    ctx.fillStyle = "#ece0fa";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#a283cf";
    ctx.stroke();
  } else if (grade === "R") {
    ctx.fillStyle = "#e0eefb";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#7ba9d4";
    ctx.stroke();
  } else {
    ctx.fillStyle = "#f3e9d0";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#bbae94";
    ctx.stroke();
  }

  // Sub-badge inside talent chip
  const badgeH = 20;
  ctx.font = `700 12px Georgia, ${FONT_SANS}`;
  const badgeTextW = ctx.measureText(grade).width;
  const badgeW = Math.max(26, Math.ceil(badgeTextW + 10));
  const earlyW = talent.early ? 22 : 0;
  const starW = grade === "UR" ? 16 : 0;

  ctx.font = `700 16px ${FONT_SANS}`;
  const availNameW = w - 22 - badgeW - (earlyW ? earlyW + 6 : 0) - (starW ? starW + 4 : 0);
  const label = fitTextSingleLine(ctx, talent.name || "", Math.max(40, availNameW));
  const nameW = ctx.measureText(label).width;
  const contentW = badgeW + 8 + nameW + (earlyW ? 6 + earlyW : 0) + (starW ? 4 + starW : 0);
  let curX = x + (w - contentW) / 2;
  const midY = y + h / 2;

  // Grade sub-pill
  roundedRectPath(ctx, curX, midY - badgeH / 2, badgeW, badgeH, 4);
  if (grade === "UR") {
    ctx.fillStyle = "rgba(20, 12, 32, 0.28)";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.56)";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
  } else if (grade === "SSR") {
    ctx.fillStyle = "#604015";
    ctx.fill();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.stroke();
    ctx.fillStyle = "#fff6da";
  } else if (grade === "SR") {
    ctx.fillStyle = "#65557e";
    ctx.fill();
    ctx.fillStyle = "#f5eaff";
  } else if (grade === "R") {
    ctx.fillStyle = "#2a588a";
    ctx.fill();
    ctx.fillStyle = "#eef7ff";
  } else {
    ctx.fillStyle = "#d5cfc2";
    ctx.fill();
    ctx.fillStyle = "#4d4740";
  }
  ctx.font = `700 12px Georgia, ${FONT_SANS}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(grade, curX + badgeW / 2, midY + 0.5);
  curX += badgeW + 8;

  // Talent name
  ctx.font = `${grade === "UR" || grade === "SSR" ? "800" : "700"} 16px ${FONT_SANS}`;
  ctx.textAlign = "left";
  if (grade === "UR") {
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(28, 12, 34, 0.52)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
  } else if (grade === "SSR") {
    ctx.fillStyle = "#432d12";
  } else if (grade === "SR") {
    ctx.fillStyle = "#32274b";
  } else if (grade === "R") {
    ctx.fillStyle = "#1d3d61";
  } else {
    ctx.fillStyle = "#372f24";
  }
  ctx.fillText(label, curX, midY + 0.5);
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  curX += nameW;

  if (talent.early) {
    curX += 6;
    roundedRectPath(ctx, curX, midY - 9, 20, 18, 3);
    ctx.fillStyle = "#2f5c6e";
    ctx.fill();
    ctx.font = `700 11px ${FONT_SANS}`;
    ctx.fillStyle = "#e6fbff";
    ctx.textAlign = "center";
    ctx.fillText("早", curX + 10, midY + 0.5);
    curX += 20;
  }

  if (grade === "UR") {
    curX += 6;
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.textAlign = "left";
    ctx.fillText("✦", curX, midY + 0.5);
  }

  ctx.restore();
}

function drawVermilionSeal(ctx, cx, cy, size, text = "三国") {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-5 * Math.PI) / 180);
  const half = size / 2;

  roundedRectPath(ctx, -half, -half, size, size, 5);
  ctx.fillStyle = "#b44e36";
  ctx.shadowColor = "rgba(180, 78, 54, 0.45)";
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.shadowBlur = 0;

  roundedRectPath(ctx, -half + 3.5, -half + 3.5, size - 7, size - 7, 3);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#e6a77f";
  ctx.stroke();

  ctx.font = `700 ${Math.round(size * 0.44)}px ${FONT_SERIF}`;
  ctx.fillStyle = "#fff0c9";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

/**
 * Renders a crisp, gallery-framed 760×1180 PNG Blob for any Three Kingdoms card.
 * @param {object} card - Slice card object from engine/open-pack
 * @param {HTMLCanvasElement|HTMLImageElement|Element|null} [portraitSource=null]
 * @returns {Promise<Blob>}
 */
export async function renderShareCardBlob(card, portraitSource = null) {
  if (!card || typeof card !== "object") {
    throw new TypeError("renderShareCardBlob requires a valid card object");
  }
  if (typeof document === "undefined") {
    throw new Error("renderShareCardBlob requires a browser DOM canvas");
  }

  const rarity = RARITY_THEMES[card.rarity] ? card.rarity : "N";
  const theme = RARITY_THEMES[rarity];
  const isUR = rarity === "UR";

  const drawable = await resolvePortraitDrawable(card, portraitSource);

  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");

  // --------------------------------------------------------------------------
  // 1. Showcase Lacquer Mat Background + Soft Rarity Outer Halo (760×1180)
  // --------------------------------------------------------------------------
  const matBg = ctx.createRadialGradient(CARD_W * 0.5, CARD_H * 0.28, 30, CARD_W * 0.5, CARD_H * 0.5, CARD_H * 0.72);
  if (isUR) {
    matBg.addColorStop(0, "#241936");
    matBg.addColorStop(0.55, "#111b2e");
    matBg.addColorStop(1, "#090f1c");
  } else if (rarity === "SSR") {
    matBg.addColorStop(0, "#2b211a");
    matBg.addColorStop(0.58, "#131f30");
    matBg.addColorStop(1, "#0a1320");
  } else {
    matBg.addColorStop(0, "#1c2c40");
    matBg.addColorStop(0.6, "#101e2f");
    matBg.addColorStop(1, "#09131f");
  }
  ctx.fillStyle = matBg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Subtle fine scroll grid in showcase mat
  ctx.save();
  ctx.strokeStyle = "rgba(230, 198, 134, 0.055)";
  ctx.lineWidth = 1;
  for (let gx = 32; gx < CARD_W; gx += 32) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, CARD_H);
    ctx.stroke();
  }
  for (let gy = 32; gy < CARD_H; gy += 32) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(CARD_W, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Soft rarity outer halo behind the card
  if (isUR) {
    const halos = [
      [180, 260, 340, "rgba(255, 86, 162, 0.34)"],
      [580, 320, 340, "rgba(255, 198, 72, 0.26)"],
      [560, 840, 360, "rgba(44, 218, 196, 0.30)"],
      [210, 880, 340, "rgba(156, 108, 255, 0.30)"],
    ];
    for (const [hx, hy, hr, col] of halos) {
      const g = ctx.createRadialGradient(hx, hy, 12, hx, hy, hr);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CARD_W, CARD_H);
    }
  } else {
    const g1 = ctx.createRadialGradient(CARD_W * 0.5, CARD_H * 0.44, 60, CARD_W * 0.5, CARD_H * 0.46, 520);
    g1.addColorStop(0, theme.matGlow[0]);
    g1.addColorStop(0.55, theme.matGlow[1]);
    g1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, CARD_W, CARD_H);
  }

  // Subtle decorative gold corner hairlines on showcase mat
  ctx.save();
  ctx.strokeStyle = isUR ? "rgba(255, 224, 240, 0.28)" : "rgba(230, 187, 119, 0.26)";
  ctx.lineWidth = 1.5;
  const m = 14;
  const arm = 24;
  const corners = [
    [m, m, 1, 1],
    [CARD_W - m, m, -1, 1],
    [m, CARD_H - m, 1, -1],
    [CARD_W - m, CARD_H - m, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * arm);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * arm, cy);
    ctx.stroke();
  }
  ctx.restore();

  // --------------------------------------------------------------------------
  // 2. Metallic / Prismatic Card Outer Frame (30px mat margin)
  // --------------------------------------------------------------------------
  const fx = 30;
  const fy = 26;
  const fw = 700;
  const fh = 1076;

  ctx.save();
  ctx.shadowColor = isUR ? "rgba(255, 92, 168, 0.36)" : "rgba(4, 8, 16, 0.56)";
  ctx.shadowBlur = isUR ? 32 : 28;
  ctx.shadowOffsetY = 12;
  roundedRectPath(ctx, fx, fy, fw, fh, 20);
  ctx.fillStyle = makeLinearStops(ctx, fx, fy, fx + fw, fy + fh, theme.rimStops);
  ctx.fill();
  ctx.restore();

  // Diagonal subtle metallic sheen across outer frame
  ctx.save();
  roundedRectPath(ctx, fx, fy, fw, fh, 20);
  ctx.clip();
  const frameSheen = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh * 0.55);
  frameSheen.addColorStop(0.26, "rgba(255,255,255,0)");
  frameSheen.addColorStop(0.47, isUR ? "rgba(255,255,255,0.34)" : "rgba(255,244,214,0.28)");
  frameSheen.addColorStop(0.66, "rgba(255,255,255,0)");
  ctx.fillStyle = frameSheen;
  ctx.fillRect(fx, fy, fw, fh);
  ctx.restore();

  // Crisp frame rim stroke
  roundedRectPath(ctx, fx + 1, fy + 1, fw - 2, fh - 2, 19);
  ctx.lineWidth = isUR ? 2.6 : 2;
  ctx.strokeStyle = theme.border;
  ctx.stroke();

  // --------------------------------------------------------------------------
  // 3. Top Folio Strip: NO. XXXXXXXX + 演义第 X 回 · 年号
  // --------------------------------------------------------------------------
  const innerX = fx + 14;
  const innerW = fw - 28; // 672
  const folioY = fy + 22;
  ctx.save();
  ctx.fillStyle = isUR ? "#24192e" : "#2d2822";
  ctx.textBaseline = "middle";
  ctx.font = `700 15px ${FONT_MONO}`;
  ctx.textAlign = "left";
  ctx.fillText(card.serial || "NO. 00000001", innerX + 4, folioY);

  const chapterText = card.chapter
    ? `演义第 ${card.chapter} 回 · ${card.reignYear || ""}`
    : (card.pack || "三国演义");
  ctx.font = `700 15px ${FONT_SERIF}`;
  ctx.textAlign = "right";
  ctx.fillText(fitTextSingleLine(ctx, chapterText, 410), innerX + innerW - 4, folioY);
  ctx.restore();

  // --------------------------------------------------------------------------
  // 4. Portrait Banner (672 × 244, aspect ~2.75)
  // --------------------------------------------------------------------------
  const portY = fy + 40;
  const portH = 244;
  drawCoverPortrait(ctx, drawable, innerX, portY, innerW, portH, rarity);

  // --------------------------------------------------------------------------
  // 5. Inner Card Copy Parchment / Iridescent UR Wash
  // --------------------------------------------------------------------------
  const bodyY = portY + portH;
  const bodyH = fh - (bodyY - fy) - 36; // leaves 36px at bottom for plate-foot

  ctx.save();
  roundedRectPath(ctx, innerX, bodyY, innerW, bodyH, { tl: 0, tr: 0, br: 10, bl: 10 });
  ctx.clip();

  if (isUR) {
    const urBg = ctx.createLinearGradient(innerX, bodyY, innerX + innerW, bodyY + bodyH);
    urBg.addColorStop(0, "#ffe3f0");
    urBg.addColorStop(0.26, "#fff4d2");
    urBg.addColorStop(0.45, "#fff1e2");
    urBg.addColorStop(0.7, "#dcf9ec");
    urBg.addColorStop(0.86, "#deecff");
    urBg.addColorStop(1, "#efddff");
    ctx.fillStyle = urBg;
    ctx.fillRect(innerX, bodyY, innerW, bodyH);

    // Pastel iridescent radial blooms
    const blooms = [
      [innerX + innerW * 0.16, bodyY + bodyH * 0.2, 240, "rgba(255, 168, 206, 0.32)"],
      [innerX + innerW * 0.86, bodyY + bodyH * 0.76, 260, "rgba(108, 236, 214, 0.36)"],
      [innerX + innerW * 0.52, bodyY + bodyH * 0.88, 230, "rgba(168, 186, 255, 0.30)"],
    ];
    for (const [bx, by, br, col] of blooms) {
      const bg = ctx.createRadialGradient(bx, by, 8, bx, by, br);
      bg.addColorStop(0, col);
      bg.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = bg;
      ctx.fillRect(innerX, bodyY, innerW, bodyH);
    }

    // Subtle woven micro-texture + prismatic 4-point sparkles
    ctx.fillStyle = "rgba(36, 22, 54, 0.024)";
    for (let ly = bodyY; ly < bodyY + bodyH; ly += 6) {
      ctx.fillRect(innerX, ly, innerW, 1.5);
    }
    const sparkles = [
      [0.14, 0.68, 7.5, "rgba(255, 108, 176, 0.78)"],
      [0.84, 0.74, 8.2, "rgba(44, 204, 178, 0.82)"],
      [0.78, 0.84, 6.2, "rgba(72, 164, 255, 0.74)"],
      [0.24, 0.56, 6.0, "rgba(255, 190, 68, 0.72)"],
      [0.68, 0.59, 6.5, "rgba(168, 114, 255, 0.72)"],
    ];
    for (const [rx, ry, sr, scol] of sparkles) {
      const sx = innerX + innerW * rx;
      const sy = bodyY + bodyH * ry;
      ctx.fillStyle = scol;
      drawSparkleStar(ctx, sx, sy, sr, sr * 0.24, 0);
      ctx.fillStyle = "#ffffff";
      drawSparkleStar(ctx, sx, sy, sr * 0.62, sr * 0.16, 0);
    }
  } else {
    const paper = ctx.createLinearGradient(innerX, bodyY, innerX + innerW, bodyY + bodyH);
    paper.addColorStop(0, "#faf0d8");
    paper.addColorStop(1, "#eee0be");
    ctx.fillStyle = paper;
    ctx.fillRect(innerX, bodyY, innerW, bodyH);

    ctx.fillStyle = "rgba(128, 91, 27, 0.032)";
    for (let ly = bodyY; ly < bodyY + bodyH; ly += 6) {
      ctx.fillRect(innerX, ly, innerW, 1.5);
    }
  }
  ctx.restore();

  // Crisp copy box border (open top edge to meet portrait cleanly)
  ctx.save();
  roundedRectPath(ctx, innerX, bodyY, innerW, bodyH, { tl: 0, tr: 0, br: 10, bl: 10 });
  ctx.lineWidth = isUR ? 2.5 : 2;
  ctx.strokeStyle = isUR ? "#2b2133" : "#887757";
  ctx.stroke();
  ctx.restore();

  // --------------------------------------------------------------------------
  // 6. Card Inner Content Flow
  // --------------------------------------------------------------------------
  const padX = 24;
  const cx = innerX + padX;
  const cw = innerW - padX * 2; // 624
  let curY = bodyY + 18;

  // 6A. Nameplate Row: [Rarity Badge] [Character Name] ........ [Score Pill]
  const pillH = 34;
  const pillW = drawRarityPill(ctx, cx, curY + 5, rarity, { fontSize: 19, padX: 13, height: pillH });

  // Score pill on right
  const scoreStr = `${card.score ?? "—"} 分`;
  ctx.save();
  ctx.font = `800 ${isUR ? 24 : 21}px Georgia, ${FONT_SERIF}`;
  const scoreTextW = ctx.measureText(scoreStr).width;
  const scorePillW = Math.ceil(scoreTextW + 30);
  const scorePillH = 36;
  const scorePillX = cx + cw - scorePillW;
  const scorePillY = curY + 4;

  if (isUR) {
    ctx.shadowColor = "rgba(255, 110, 180, 0.34)";
    ctx.shadowBlur = 12;
  }
  roundedRectPath(ctx, scorePillX, scorePillY, scorePillW, scorePillH, 18);
  ctx.fillStyle = makeLinearStops(ctx, scorePillX, scorePillY, scorePillX + scorePillW, scorePillY + scorePillH, theme.scoreBg);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = isUR ? 2.2 : 1.5;
  ctx.strokeStyle = theme.scoreBorder;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (isUR) {
    ctx.fillStyle = makeLinearStops(ctx, scorePillX + 12, scorePillY, scorePillX + scorePillW - 12, scorePillY, [
      "#e11d74",
      "#e07a00",
      "#0f9d6e",
      "#2563eb",
      "#8b3df0",
    ]);
  } else {
    ctx.fillStyle = theme.scoreText;
  }
  ctx.fillText(scoreStr, scorePillX + scorePillW / 2, scorePillY + scorePillH / 2 + 1);
  ctx.restore();

  // Character name between rarity pill and score pill
  const nameStartX = cx + pillW + 14;
  const nameMaxW = Math.max(120, scorePillX - nameStartX - 14);
  const rawName = String(card.name || "无名氏");
  let nameFontSize = 36;
  ctx.save();
  ctx.font = `700 ${nameFontSize}px ${FONT_SERIF}`;
  while (nameFontSize > 24 && ctx.measureText(rawName).width > nameMaxW) {
    nameFontSize -= 2;
    ctx.font = `700 ${nameFontSize}px ${FONT_SERIF}`;
  }
  ctx.fillStyle = "#261e18";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(fitTextSingleLine(ctx, rawName, nameMaxW), nameStartX, curY + 23);
  ctx.restore();

  curY += 50;

  // 6B. Origin & Moment Lines + 【Slice Title】 pill
  ctx.save();
  const originText = `公元 ${card.birthYear ?? "?"} 年生 · ${card.region || card.province || "汉末"}`;
  const momentText = `公元 ${card.year ?? "?"} 年 · ${card.gender || ""} · ${card.role || card.identity || ""}`;

  let tagW = 0;
  const sliceTag = card.sliceTitle ? `【${card.sliceTitle}】` : "";
  if (sliceTag) {
    ctx.font = `700 15px ${FONT_SERIF}`;
    tagW = Math.min(260, Math.ceil(ctx.measureText(sliceTag).width + 18));
    const tagX = cx + cw - tagW;
    const tagY = curY;
    roundedRectPath(ctx, tagX, tagY, tagW, 25, 6);
    if (isUR && card.isHero) {
      ctx.fillStyle = makeLinearStops(ctx, tagX, tagY, tagX + tagW, tagY, [
        "rgba(255, 240, 248, 0.92)",
        "rgba(255, 244, 210, 0.94)",
        "rgba(224, 250, 245, 0.92)",
      ]);
      ctx.strokeStyle = "rgba(212, 134, 174, 0.68)";
    } else if (card.isHero) {
      ctx.fillStyle = makeLinearStops(ctx, tagX, tagY, tagX + tagW, tagY, ["#f5e1b4", "#eed298"]);
      ctx.strokeStyle = "#b88844";
    } else {
      ctx.fillStyle = "#e9dac0";
      ctx.strokeStyle = "#bfaa81";
    }
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = isUR && card.isHero ? "#5b2248" : card.isHero ? "#4c2b0a" : "#5c3f1d";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(fitTextSingleLine(ctx, sliceTag, tagW - 12), tagX + tagW / 2, tagY + 13);
  }

  ctx.font = `500 16px ${FONT_SANS}`;
  ctx.fillStyle = "#5e4e38";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(fitTextSingleLine(ctx, originText, cw - (tagW ? tagW + 12 : 0)), cx, curY + 12);
  ctx.fillText(fitTextSingleLine(ctx, momentText, cw), cx, curY + 36);
  ctx.restore();

  curY += 54;

  // 6C. 3-Column Life Timeline + Life Progress Bar
  const lifeBoxH = 62;
  ctx.save();
  roundedRectPath(ctx, cx, curY, cw, lifeBoxH, 10);
  ctx.fillStyle = isUR ? "rgba(255, 252, 248, 0.58)" : "rgba(128, 96, 48, 0.085)";
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = isUR ? "rgba(154, 114, 152, 0.28)" : "rgba(154, 126, 78, 0.3)";
  ctx.stroke();

  const colW = cw / 3;
  const remUrgent = card.remainingMonths !== null && card.remainingMonths !== undefined && card.remainingMonths <= 12;
  const lifeCols = [
    { label: "抽到时", val: formatAgePlain(card.ageMonths ?? 0), color: "#2d2217", badge: null },
    { label: "还能活", val: formatRemainingPlain(card.remainingMonths), color: remUrgent ? "#a82d24" : "#2d2217", badge: null },
    {
      label: "一生寿命",
      val: formatAgePlain(card.lifeMonths ?? 0),
      color: card.lifespanTier ? "#235796" : "#2d2217",
      badge: card.lifespanTier ? card.lifespanRarity : null,
    },
  ];

  lifeCols.forEach((col, idx) => {
    const colCenterX = cx + colW * (idx + 0.5);
    if (idx > 0) {
      ctx.beginPath();
      ctx.moveTo(cx + colW * idx, curY + 10);
      ctx.lineTo(cx + colW * idx, curY + lifeBoxH - 10);
      ctx.strokeStyle = "rgba(154, 126, 78, 0.22)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.font = `600 13px ${FONT_SANS}`;
    ctx.fillStyle = "#786346";
    ctx.textBaseline = "middle";
    if (col.badge) {
      const lblW = ctx.measureText(col.label).width;
      const bW = 28;
      const startX = colCenterX - (lblW + 6 + bW) / 2;
      ctx.textAlign = "left";
      ctx.fillText(col.label, startX, curY + 19);
      drawRarityPill(ctx, startX + lblW + 5, curY + 11, col.badge, { fontSize: 10, padX: 4, height: 16 });
    } else {
      ctx.textAlign = "center";
      ctx.fillText(col.label, colCenterX, curY + 19);
    }

    ctx.font = `700 19px Georgia, ${FONT_SERIF}`;
    ctx.fillStyle = col.color;
    ctx.textAlign = "center";
    ctx.fillText(col.val, colCenterX, curY + 44);
  });
  ctx.restore();

  curY += lifeBoxH + 8;

  // Life Progress Bar
  const lifePct = card.lifeMonths ? clamp((card.ageMonths ?? 0) / card.lifeMonths, 0.02, 1) : 0.5;
  const barH = isUR || card.lifespanRarity === "UR" ? 8 : 7;
  const fillW = Math.max(12, cw * lifePct);
  ctx.save();
  roundedRectPath(ctx, cx, curY, cw, barH, barH / 2);
  ctx.fillStyle = isUR ? "rgba(46, 28, 54, 0.16)" : "rgba(122, 102, 68, 0.2)";
  ctx.fill();

  const barTheme = RARITY_THEMES[card.lifespanRarity] || theme;
  const barStops = isUR ? RARITY_THEMES.UR.lifeStops : barTheme.lifeStops;
  roundedRectPath(ctx, cx, curY, fillW, barH, barH / 2);
  ctx.fillStyle = makeLinearStops(ctx, cx, curY, cx + fillW, curY, barStops);
  ctx.fill();

  if (isUR || card.lifespanRarity === "UR") {
    const pinX = cx + fillW;
    const pinY = curY + barH / 2;
    ctx.shadowColor = "rgba(255, 61, 127, 0.72)";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(pinX, pinY, 7.5, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e11d74";
    ctx.stroke();
  }
  ctx.restore();

  curY += barH + 12;

  // 6D. Heartfelt Wish Box (此时的愿望)
  if (card.wish) {
    ctx.save();
    ctx.font = `500 17px ${FONT_SERIF}`;
    const wishLines = wrapCjkText(ctx, `「${card.wish}」`, cw - 28, 2);
    const wishBoxH = 26 + wishLines.length * 23 + 10;

    roundedRectPath(ctx, cx, curY, cw, wishBoxH, { tl: 0, tr: 8, br: 8, bl: 0 });
    ctx.fillStyle = isUR ? "rgba(255, 252, 248, 0.64)" : "rgba(255, 250, 236, 0.76)";
    ctx.fill();
    ctx.fillStyle = isUR ? "#c95c8c" : "#ad7d3d";
    ctx.fillRect(cx, curY, 5, wishBoxH);

    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.fillStyle = "#876437";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("此时的愿望", cx + 14, curY + 7);

    ctx.font = `500 17px ${FONT_SERIF}`;
    ctx.fillStyle = "#3a2c1e";
    wishLines.forEach((line, idx) => {
      ctx.fillText(line, cx + 14, curY + 26 + idx * 23);
    });
    ctx.restore();
    curY += wishBoxH + 8;
  }

  // 6E. Hero Snippet (wrapped cleanly to max 2 lines)
  const isGenericHeroNote = card.description?.trim() === "活跃于汉末三国烽烟之际的《三国演义》登场人物。";
  if (card.isHero && card.description && !isGenericHeroNote) {
    ctx.save();
    ctx.font = `500 15.5px ${FONT_SERIF}`;
    const storyLines = wrapCjkText(ctx, card.description, cw - 6, 2);
    ctx.fillStyle = "#5a4a35";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    storyLines.forEach((line, idx) => {
      ctx.fillText(line, cx + 2, curY + idx * 21);
    });
    ctx.restore();
    curY += storyLines.length * 21 + 8;
  }

  // 6F. 6-Axis Breakthrough Radar Chart (flex-fitted cleanly above Talents block!)
  const talentsBottom = bodyY + bodyH - 14;
  const talentsSectionH = 122; // engraved heading (22) + 2 rows of talent chips (92) + spacing
  const radarTop = curY;
  const radarBottom = talentsBottom - talentsSectionH - 6;
  const availRadarH = Math.max(168, radarBottom - radarTop);

  drawEngravedHeading(ctx, cx, radarTop + 9, cw, "六维属性 · 突破星图", isUR);
  const radarCenterY = radarTop + 20 + (availRadarH - 20) / 2;
  const maxRadius = clamp(Math.floor((availRadarH - 86) / 2), 56, 84);
  drawBreakthroughRadar(ctx, card, CARD_W / 2, radarCenterY, maxRadius);

  // 6G. Top Ranked Talent Pills + Count Badge
  const talentStartY = talentsBottom - talentsSectionH + 4;
  drawEngravedHeading(ctx, cx, talentStartY + 8, cw, "三国天赋", isUR);

  const talents = talentsFor(card);
  const gridY = talentStartY + 24;
  const chipGap = 10;
  const chipW = (cw - chipGap) / 2;
  const chipH = 40;

  if (talents.length === 0) {
    ctx.save();
    roundedRectPath(ctx, cx, gridY + 14, cw, 44, 8);
    ctx.fillStyle = isUR ? "rgba(255, 252, 248, 0.56)" : "rgba(255, 250, 237, 0.72)";
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = "#c7b999";
    ctx.stroke();
    ctx.font = `italic 500 16px ${FONT_SERIF}`;
    ctx.fillStyle = "#786a56";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("凡人之姿 · 暂无百里挑一天赋", cx + cw / 2, gridY + 36);
    ctx.restore();
  } else {
    const showOverflowBadge = talents.length > 4;
    const shown = showOverflowBadge ? talents.slice(0, 3) : talents.slice(0, 4);

    shown.forEach((talent, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const tx = cx + col * (chipW + chipGap);
      const ty = gridY + row * (chipH + chipGap);
      drawTalentChip(ctx, tx, ty, chipW, chipH, talent);
    });

    if (showOverflowBadge) {
      const tx = cx + (chipW + chipGap);
      const ty = gridY + (chipH + chipGap);
      ctx.save();
      roundedRectPath(ctx, tx, ty, chipW, chipH, 8);
      ctx.fillStyle = isUR ? "rgba(255, 252, 248, 0.78)" : "#fffaed";
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = isUR ? "rgba(188, 158, 212, 0.65)" : "#c7b999";
      ctx.stroke();

      ctx.font = `700 15px ${FONT_SANS}`;
      ctx.fillStyle = isUR ? "#392c3e" : "#483b32";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`共 ${talents.length} 项天赋 · 另有 +${talents.length - 3}`, tx + chipW / 2, ty + chipH / 2 + 0.5);
      ctx.restore();
    }
  }

  // --------------------------------------------------------------------------
  // 7. Card Plate Footer Strip (inside metallic card rim)
  // --------------------------------------------------------------------------
  const plateFootY = fy + fh - 18;
  ctx.save();
  ctx.font = `700 14px ${FONT_SANS}`;
  ctx.fillStyle = isUR ? "#24192e" : "#2d2822";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const leftFoot = `${card.factionLabel || "三国"} · ${card.characterType || (card.isHero ? "演义人物" : "汉末苍生")}`;
  ctx.fillText(fitTextSingleLine(ctx, leftFoot, 380), innerX + 4, plateFootY);

  ctx.textAlign = "right";
  const rightFoot = `${card.packName || "群雄卷"} · ${rarity} ✦`;
  ctx.fillText(rightFoot, innerX + innerW - 4, plateFootY);
  ctx.restore();

  // --------------------------------------------------------------------------
  // 8. Showcase Mat Footer Watermark + Vermilion Seal Stamp (y = 1104..1176)
  // --------------------------------------------------------------------------
  const wmY = fy + fh + 40;
  ctx.save();
  const wmText = "拾卷 · 三国演义 · 五千万分之一";
  ctx.font = `700 20px ${FONT_SERIF}`;
  const wmW = ctx.measureText(wmText).width;
  const sealSize = 36;
  const totalWmW = wmW + 16 + sealSize;
  const wmStartX = (CARD_W - totalWmW) / 2;

  // Decorative gold rules flanking watermark
  const leftRuleEnd = wmStartX - 18;
  const rightRuleStart = wmStartX + totalWmW + 18;
  const ruleGradL = ctx.createLinearGradient(44, wmY, leftRuleEnd, wmY);
  ruleGradL.addColorStop(0, "rgba(230, 187, 119, 0)");
  ruleGradL.addColorStop(1, "rgba(230, 187, 119, 0.55)");
  ctx.strokeStyle = ruleGradL;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(44, wmY);
  ctx.lineTo(leftRuleEnd, wmY);
  ctx.stroke();

  const ruleGradR = ctx.createLinearGradient(rightRuleStart, wmY, CARD_W - 44, wmY);
  ruleGradR.addColorStop(0, "rgba(230, 187, 119, 0.55)");
  ruleGradR.addColorStop(1, "rgba(230, 187, 119, 0)");
  ctx.strokeStyle = ruleGradR;
  ctx.beginPath();
  ctx.moveTo(rightRuleStart, wmY);
  ctx.lineTo(CARD_W - 44, wmY);
  ctx.stroke();

  ctx.fillStyle = "#f2dfb5";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(wmText, wmStartX, wmY + 1);

  drawVermilionSeal(ctx, wmStartX + wmW + 16 + sealSize / 2, wmY, sealSize, "三国");
  ctx.restore();

  // Export crisp PNG Blob
  return await new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Canvas toBlob returned null"));
    }, "image/png");
  });
}

function sanitizeFilenamePart(str) {
  return String(str ?? "").replace(/[\\/:*?"<>|\r\n]+/g, "").trim() || "切片";
}

/**
 * Renders the share card PNG and triggers a browser file download.
 * @param {object} card
 * @param {HTMLCanvasElement|HTMLImageElement|Element|null} [portraitSource=null]
 * @returns {Promise<{ blob: Blob, filename: string }>}
 */
export async function downloadShareCard(card, portraitSource = null) {
  const blob = await renderShareCardBlob(card, portraitSource);
  const namePart = sanitizeFilenamePart(card?.name || "人物");
  const yearPart = card?.year !== undefined && card?.year !== null ? `${card.year}年` : "汉末";
  const rarityPart = sanitizeFilenamePart(card?.rarity || "N");
  const filename = `拾卷三国-${namePart}-${yearPart}-${rarityPart}.png`;

  if (typeof document !== "undefined" && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Safe no-op
      }
    }, 4000);
  }

  return { blob, filename };
}
