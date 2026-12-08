import { portrait, talentsFor } from "./portrait.mjs";
import { formatAgePlain, formatRemainingPlain } from "/src/sanguo/engine.mjs";

const CHART_DURATIONS = { N: 220, R: 260, SR: 360, SSR: 440, UR: 480 };
const STAMP_START_DELAYS = { N: 60, R: 90, SR: 140, SSR: 170, UR: 190 };
const STAMP_IMPACT_OFFSET = 220;
const FLIP_DURATIONS = { N: 190, R: 240, SR: 380, SSR: 540, UR: 600 };

const RARITY_DOT_COLORS = {
  N: "#82411d",
  R: "#245b9f",
  SR: "#6c3fb5",
  SSR: "#c97914",
  UR: "#c23b84",
};

const reducedMotionQuery = typeof matchMedia === "function"
  ? matchMedia("(prefers-reduced-motion: reduce)")
  : { matches: false };

function prefersReducedMotion() {
  return Boolean(reducedMotionQuery?.matches);
}

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

function easeOutBack(t, overshoot = 1.4) {
  const u = t - 1;
  return 1 + (overshoot + 1) * u * u * u + overshoot * u * u;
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

function chart(card, { deferEntrance = false, instantReveal = false, onInspect = null } = {}) {
  const rarity = card.rarity || "N";
  const chartDuration = CHART_DURATIONS[rarity] ?? 320;
  const attrs = Array.isArray(card.attributes) && card.attributes.length === 6
    ? card.attributes
    : ["体魄", "才智", "武勇", "声望", "风仪", "气运"].map((name, index) => ({
        index, name, score: 50, rank: 25_000_000, tier: 0, rarity: "N", basis: "",
      }));

  const isURCard = rarity === "UR";
  const hasURAttr = attrs.some((a) => a.rarity === "UR");
  const hasSSRAttr = attrs.some((a) => a.rarity === "SSR");
  const usePrismaticRadar = isURCard || hasURAttr;

  const width = 240;
  const height = 160;
  const maxRadius = 58;
  const peak = Math.max(...attrs.map((a) => a.score));
  // Align with 100bcards breakthrough radar: when any stat > 100, the 100-ring pulls slightly inward
  // so rare >100 attributes visibly break past the mortal ceiling!
  const hundredRadius = peak > 100 ? 45 : maxRadius;
  const reach = (score) => score <= 100
    ? hundredRadius * Math.max(0, score) / 100
    : hundredRadius + (maxRadius - hundredRadius) * Math.min(1, (score - 100) / 80);
  const center = [width / 2, height / 2];

  const frame = document.createElement("div");
  frame.className = "trait-chart" + (usePrismaticRadar ? " is-prismatic" : "");
  frame.setAttribute("role", "group");
  frame.setAttribute(
    "aria-label",
    "六维属性雷达图（点击各项可查看五千万人排名）：" +
      attrs.map((a) => `${a.name}${a.score}${a.tier ? `（${a.rarity}）` : ""}`).join("，")
  );

  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  canvas.setAttribute("aria-hidden", "true");
  frame.append(canvas);

  const point = (i, r) => [
    center[0] + Math.sin((i * Math.PI) / 3) * r,
    center[1] - Math.cos((i * Math.PI) / 3) * r,
  ];
  // Match 100bcards-main label placement so max-radius vertices never collide with labels.
  const RADAR_LABELS = [[50, 5.5], [87, 31], [87, 69], [50, 94.5], [13, 69], [13, 31]];

  const scores = [];
  const reduced = prefersReducedMotion();
  const startEmpty = !instantReveal && deferEntrance && !reduced;

  attrs.forEach((attr, i) => {
    const [lx, ly] = RADAR_LABELS[i];
    const labelBtn = document.createElement("button");
    labelBtn.type = "button";
    labelBtn.className = "trait-label" + (attr.tier >= 1 ? ` trait-rare grade-${attr.rarity}` : "");
    labelBtn.dataset.axis = String(i);
    labelBtn.style.left = `${lx}%`;
    labelBtn.style.top = `${ly}%`;
    labelBtn.setAttribute("aria-label", `${attr.name} ${attr.score} 分${attr.tier ? `，${attr.rarity}级` : ""}，点击查看五千万人排名`);

    const nameEl = document.createElement("span");
    nameEl.className = "trait-name";
    nameEl.textContent = attr.name;

    const readoutEl = document.createElement("span");
    readoutEl.className = "trait-readout";

    const scoreEl = document.createElement("strong");
    scoreEl.textContent = startEmpty ? "0" : String(attr.score);
    scores.push(scoreEl);
    readoutEl.append(scoreEl);

    if (attr.tier >= 1) {
      const mark = document.createElement("b");
      mark.className = `attr-badge ${attr.rarity}`;
      mark.textContent = attr.rarity;
      readoutEl.append(mark);
    }

    labelBtn.append(nameEl, readoutEl);

    if (typeof onInspect === "function") {
      labelBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onInspect("attribute", card, attr);
      });
    }
    frame.append(labelBtn);
  });

  const ctx = canvas.getContext("2d");
  let rafId = 0;
  let twinkleRafId = 0;
  let started = false;
  let cancelled = false;
  let wasConnected = false;

  if (ctx) ctx.scale(2, 2);

  function hex(radii) {
    ctx.beginPath();
    radii.forEach((r, i) => (i ? ctx.lineTo(...point(i, r)) : ctx.moveTo(...point(i, r))));
    ctx.closePath();
  }

  function draw(progress, twinklePhase = 0.35) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    ctx.lineWidth = 0.7;
    ctx.strokeStyle = usePrismaticRadar ? "rgba(182, 152, 134, 0.62)" : "#c7b98f";
    for (const fraction of [0.25, 0.5, 0.75, 1]) {
      hex(attrs.map(() => hundredRadius * fraction));
      ctx.stroke();
    }
    if (peak > 100) {
      ctx.save();
      ctx.setLineDash([2.5, 2.5]);
      ctx.strokeStyle = usePrismaticRadar
        ? "rgba(208, 126, 178, 0.46)"
        : "rgba(181, 130, 56, 0.45)";
      hex(attrs.map(() => maxRadius));
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < attrs.length; i++) {
      const axisReach = Math.max(hundredRadius, reach(attrs[i].score));
      ctx.beginPath();
      ctx.moveTo(...center);
      ctx.lineTo(...point(i, axisReach));
      ctx.stroke();
    }

    if (progress <= 0) return;

    const clamped = Math.min(1, progress);
    const baseEase = easeOutCubic(clamped);
    const rareEase = easeOutBack(clamped, 1.35);
    const radii = attrs.map((attr) => {
      const factor = attr.tier >= 1 ? rareEase : baseEase;
      return Math.max(0, reach(attr.score) * factor);
    });

    hex(radii);
    if (usePrismaticRadar) {
      const angle = twinklePhase * 0.42;
      const gx = Math.cos(angle) * maxRadius * 1.18;
      const gy = Math.sin(angle) * maxRadius * 1.18;

      const fillGrad = ctx.createLinearGradient(
        center[0] - gx,
        center[1] - gy,
        center[0] + gx,
        center[1] + gy
      );
      fillGrad.addColorStop(0, "rgba(246, 102, 146, 0.28)");
      fillGrad.addColorStop(0.26, "rgba(246, 172, 74, 0.25)");
      fillGrad.addColorStop(0.54, "rgba(92, 214, 200, 0.22)");
      fillGrad.addColorStop(0.78, "rgba(154, 128, 246, 0.24)");
      fillGrad.addColorStop(1, "rgba(240, 108, 180, 0.28)");
      ctx.fillStyle = fillGrad;
      ctx.fill();

      const strokeGrad = ctx.createLinearGradient(
        center[0] - gx,
        center[1] - gy,
        center[0] + gx,
        center[1] + gy
      );
      strokeGrad.addColorStop(0, "#d94a7d");
      strokeGrad.addColorStop(0.26, "#df8a26");
      strokeGrad.addColorStop(0.54, "#2ca89a");
      strokeGrad.addColorStop(0.78, "#7e57dd");
      strokeGrad.addColorStop(1, "#d94a7d");

      ctx.save();
      ctx.strokeStyle = strokeGrad;
      ctx.lineWidth = 3.2;
      ctx.globalAlpha = 0.22;
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.96;
      ctx.stroke();
      ctx.restore();
    } else {
      const grad = ctx.createRadialGradient(center[0], center[1], 4, center[0], center[1], maxRadius);
      grad.addColorStop(0, "rgba(216, 146, 68, 0.18)");
      grad.addColorStop(1, "rgba(182, 102, 50, 0.36)");
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = "#955123";
      ctx.lineWidth = 1.45;
      ctx.stroke();
    }

    const dotScale = Math.min(1, clamped * 2.2);
    attrs.forEach((attr, i) => {
      const [px, py] = point(i, radii[i]);
      const isRare = attr.tier >= 1;
      const isUR = attr.rarity === "UR";
      const isSSR = attr.rarity === "SSR";
      const dotColor = RARITY_DOT_COLORS[attr.rarity] || "#82411d";

      if (isRare && clamped > 0.52 && clamped < 1) {
        const ringT = (clamped - 0.52) / 0.48;
        ctx.beginPath();
        ctx.arc(px, py, 3.6 + ringT * 6.8, 0, 2 * Math.PI);
        ctx.strokeStyle = isUR ? "#f062a4" : isSSR ? "#ebb134" : dotColor;
        ctx.globalAlpha = (1 - ringT) * 0.62;
        ctx.lineWidth = isUR ? 1.5 : 1.2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (isUR) {
        const pulse = 0.5 + 0.5 * Math.sin(twinklePhase * 2.1 + i * 1.35);
        const haloR = (10.2 + pulse * 2.8) * dotScale;
        const halo = ctx.createRadialGradient(px, py, 0.6, px, py, Math.max(1, haloR));
        halo.addColorStop(0, "rgba(255, 253, 246, 0.94)");
        halo.addColorStop(0.32, "rgba(244, 102, 174, 0.56)");
        halo.addColorStop(0.66, "rgba(250, 198, 88, 0.28)");
        halo.addColorStop(1, "rgba(122, 224, 242, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(px, py, haloR, 0, 2 * Math.PI);
        ctx.fill();

        const dotGrad = ctx.createLinearGradient(px - 4, py - 4, px + 4, py + 4);
        dotGrad.addColorStop(0, "#ff5594");
        dotGrad.addColorStop(0.5, "#f7bc46");
        dotGrad.addColorStop(1, "#4cd6c8");
        ctx.beginPath();
        ctx.arc(px, py, 3.8 * dotScale, 0, 2 * Math.PI);
        ctx.fillStyle = dotGrad;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
        ctx.stroke();

        // Luminous 4-point star sparkle centered right on the UR vertex
        const starRot = Math.sin(twinklePhase * 0.85 + i) * 0.14;
        ctx.fillStyle = "rgba(255, 196, 226, 0.72)";
        drawSparkleStar(ctx, px, py, (7.0 + pulse * 1.8) * dotScale, 1.75 * dotScale, starRot);
        ctx.fillStyle = "#ffffff";
        drawSparkleStar(ctx, px, py, (5.5 + pulse * 1.5) * dotScale, 1.15 * dotScale, starRot);

        // Secondary delicate prismatic fleck near the vertex
        const subPulse = 0.5 + 0.5 * Math.sin(twinklePhase * 2.8 + i * 2.15 + 1.3);
        const fleckAngle = i * 1.05 - 0.55;
        const fx = px + Math.cos(fleckAngle) * 6.8;
        const fy = py + Math.sin(fleckAngle) * 6.8;
        ctx.save();
        ctx.globalAlpha = (0.42 + 0.54 * subPulse) * dotScale;
        ctx.fillStyle = i % 2 === 0 ? "#ffe69c" : "#9af2ea";
        drawSparkleStar(ctx, fx, fy, (2.2 + subPulse * 1.9) * dotScale, 0.55 * dotScale, 0);
        ctx.restore();
      } else if (isSSR) {
        const pulse = 0.5 + 0.5 * Math.sin(twinklePhase * 1.7 + i * 1.2);
        const haloR = (8.4 + pulse * 2.0) * dotScale;
        const halo = ctx.createRadialGradient(px, py, 0.5, px, py, Math.max(1, haloR));
        halo.addColorStop(0, "rgba(255, 248, 212, 0.88)");
        halo.addColorStop(0.42, "rgba(244, 174, 52, 0.46)");
        halo.addColorStop(1, "rgba(232, 144, 28, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(px, py, haloR, 0, 2 * Math.PI);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(px, py, 3.6 * dotScale, 0, 2 * Math.PI);
        ctx.fillStyle = "#df8214";
        ctx.fill();
        ctx.lineWidth = 0.85;
        ctx.strokeStyle = "rgba(255, 246, 208, 0.9)";
        ctx.stroke();

        // Crisp golden-white 4-point glint on SSR vertex
        ctx.fillStyle = "rgba(247, 190, 74, 0.58)";
        drawSparkleStar(ctx, px, py, (5.8 + pulse * 1.3) * dotScale, 1.35 * dotScale, 0);
        ctx.fillStyle = "#fff9e4";
        drawSparkleStar(ctx, px, py, (4.5 + pulse * 1.2) * dotScale, 0.95 * dotScale, 0);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, (isRare ? 3.5 : 2.3) * dotScale, 0, 2 * Math.PI);
        ctx.fillStyle = dotColor;
        ctx.fill();
      }
    });
  }

  function startTwinkle() {
    if (cancelled || twinkleRafId || prefersReducedMotion()) return;
    if (!hasURAttr && !hasSSRAttr && !isURCard) return;
    const tStart = performance.now();
    let lastDraw = 0;

    function twinkleStep(now) {
      twinkleRafId = 0;
      if (cancelled) return;
      if (frame.isConnected) wasConnected = true;
      else if (wasConnected) {
        cancel();
        return;
      }

      if (!document.hidden && now - lastDraw >= 32) {
        lastDraw = now;
        const phase = 0.35 + ((now - tStart) / 1000) * 1.65;
        draw(1, phase);
      }
      if (!cancelled) {
        twinkleRafId = requestAnimationFrame(twinkleStep);
      }
    }

    twinkleRafId = requestAnimationFrame(twinkleStep);
  }

  function finishImmediately() {
    started = true;
    frame.classList.remove("chart-deferred", "chart-animating");
    frame.classList.add("chart-complete");
    attrs.forEach((attr, i) => {
      scores[i].textContent = String(attr.score);
    });
    draw(1, 0.35);
    if (!prefersReducedMotion()) startTwinkle();
  }

  function play() {
    if (cancelled || started) return;
    started = true;
    if (prefersReducedMotion()) {
      finishImmediately();
      return;
    }
    frame.classList.remove("chart-deferred");
    frame.classList.add("chart-animating");
    const t0 = performance.now();

    function step(now) {
      if (cancelled) return;
      if (frame.isConnected) wasConnected = true;
      else if (wasConnected) {
        cancel();
        return;
      }

      const t = Math.min(1, (now - t0) / chartDuration);
      const countEase = easeOutCubic(t);
      attrs.forEach((attr, i) => {
        scores[i].textContent = String(t >= 1 ? attr.score : Math.round(attr.score * countEase));
      });
      draw(t, 0.35 + ((now - t0) / 1000) * 1.65);

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = 0;
        frame.classList.remove("chart-animating");
        frame.classList.add("chart-complete");
        startTwinkle();
      }
    }

    draw(0, 0.35);
    rafId = requestAnimationFrame(step);
  }

  function cancel() {
    cancelled = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (twinkleRafId) {
      cancelAnimationFrame(twinkleRafId);
      twinkleRafId = 0;
    }
  }

  if (reduced || instantReveal) {
    finishImmediately();
  } else {
    frame.classList.add("chart-deferred");
    if (!deferEntrance) {
      attrs.forEach((_, i) => { scores[i].textContent = "0"; });
    }
    draw(0);
  }

  return { frame, play, finishImmediately, cancel };
}

export function attachHoloTilt(cardEl, { maxTilt = 11, enabled = true } = {}) {
  let isEnabled = enabled;
  let active = false;
  let destroyed = false;
  let wasConnected = false;
  let rafId = 0;
  let lastTime = 0;

  const cur = { rx: 0, ry: 0, mx: 50, my: 50, holo: 0 };
  const tgt = { rx: 0, ry: 0, mx: 50, my: 50, holo: 0 };

  function writeVars() {
    cardEl.style.setProperty("--rx", `${cur.rx.toFixed(2)}deg`);
    cardEl.style.setProperty("--ry", `${cur.ry.toFixed(2)}deg`);
    cardEl.style.setProperty("--mx", `${cur.mx.toFixed(1)}%`);
    cardEl.style.setProperty("--my", `${cur.my.toFixed(1)}%`);
    cardEl.style.setProperty("--holo", cur.holo.toFixed(3));
  }

  function setNeutralImmediate() {
    cur.rx = tgt.rx = 0;
    cur.ry = tgt.ry = 0;
    cur.mx = tgt.mx = 50;
    cur.my = tgt.my = 50;
    cur.holo = tgt.holo = 0;
    active = false;
    cardEl.classList.remove("is-tilting");
    writeVars();
  }

  function schedule() {
    if (rafId || destroyed) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function tick(now) {
    rafId = 0;
    if (destroyed) return;
    if (cardEl.isConnected) wasConnected = true;
    else if (wasConnected) {
      destroy();
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const rate = active ? 13 : 9;
    const alpha = 1 - Math.exp(-dt * rate);

    cur.rx += (tgt.rx - cur.rx) * alpha;
    cur.ry += (tgt.ry - cur.ry) * alpha;
    cur.mx += (tgt.mx - cur.mx) * alpha;
    cur.my += (tgt.my - cur.my) * alpha;
    cur.holo += (tgt.holo - cur.holo) * alpha;

    const settled =
      Math.abs(tgt.rx - cur.rx) < 0.03 &&
      Math.abs(tgt.ry - cur.ry) < 0.03 &&
      Math.abs(tgt.mx - cur.mx) < 0.15 &&
      Math.abs(tgt.my - cur.my) < 0.15 &&
      Math.abs(tgt.holo - cur.holo) < 0.006;

    if (settled) {
      cur.rx = tgt.rx; cur.ry = tgt.ry; cur.mx = tgt.mx; cur.my = tgt.my; cur.holo = tgt.holo;
      writeVars();
      if (!active) cardEl.classList.remove("is-tilting");
      return;
    }

    writeVars();
    rafId = requestAnimationFrame(tick);
  }

  function updateFromEvent(event) {
    if (!isEnabled || destroyed || prefersReducedMotion()) return;
    if (event.pointerType === "touch") return;
    const rect = cardEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    const nx = (px - 0.5) * 2;
    const ny = (py - 0.5) * 2;
    const overControl = Boolean(event.target?.closest?.("button, a"));
    const tiltScale = overControl ? 0.35 : 1;

    active = true;
    cardEl.classList.add("is-tilting");
    tgt.rx = -ny * maxTilt * tiltScale;
    tgt.ry = nx * maxTilt * tiltScale;
    tgt.mx = px * 100;
    tgt.my = py * 100;
    tgt.holo = 1;
    schedule();
  }

  function handleLeave(event) {
    if (event?.pointerType === "touch") return;
    active = false;
    tgt.rx = 0; tgt.ry = 0; tgt.mx = 50; tgt.my = 50; tgt.holo = 0;
    if (prefersReducedMotion()) {
      setNeutralImmediate();
      return;
    }
    schedule();
  }

  cardEl.addEventListener("pointerenter", updateFromEvent);
  cardEl.addEventListener("pointermove", updateFromEvent);
  cardEl.addEventListener("pointerleave", handleLeave);
  cardEl.addEventListener("pointercancel", handleLeave);

  function setEnabled(next) {
    isEnabled = Boolean(next);
    if (!isEnabled) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      setNeutralImmediate();
    }
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    cardEl.removeEventListener("pointerenter", updateFromEvent);
    cardEl.removeEventListener("pointermove", updateFromEvent);
    cardEl.removeEventListener("pointerleave", handleLeave);
    cardEl.removeEventListener("pointercancel", handleLeave);
    cardEl.classList.remove("is-tilting");
  }

  return { setEnabled, reset: setNeutralImmediate, destroy };
}

export function renderPlate(card, count, showDetails, { element, badge, button, renderTalents }, options = {}) {
  const rarity = card.rarity || "N";
  const instantReveal = Boolean(options.instantReveal);
  const deferEntrance = !instantReveal && Boolean(options.deferEntrance);
  const onInspect = options.onInspect || null;
  const reduced = prefersReducedMotion();

  const sheet = element("article", "character-card " + rarity);
  const scene = portrait(card);

  // Top folio bar: 50,000,000 serial + Romance chapter & reign year
  const folio = element("div", "folio-line");
  const serialEl = element("span", "folio-serial", card.serial || "NO. 00000001");
  const chapterText = card.chapter
    ? `演义第 ${card.chapter} 回 · ${card.reignYear || ""}`
    : (card.pack || "三国演义");
  folio.append(serialEl, element("span", "folio-chapter", chapterText));

  const copy = element("div", "card-copy");

  // Name + Rarity + Score (100bcards-style plain score, non-clickable)
  const nameRow = element("div", "card-name");
  const nameLeft = element("div", "card-name-left");
  nameLeft.append(badge(rarity), element("h2", "", card.name));
  const scoreEl = element("span", `card-score ${rarity}`, String(card.score ?? "—"));
  scoreEl.setAttribute("aria-label", `综合评分 ${card.score ?? "—"} 分`);
  nameRow.append(nameLeft, scoreEl);

  // Origin & life-moment identity
  const meta = element("div", "card-meta");
  const originLine = element(
    "div",
    "meta-line",
    `公元 ${card.birthYear ?? "?"} 年生 · ${card.region || card.province || "汉末"}`
  );
  const momentLine = element(
    "div",
    "meta-line",
    `公元 ${card.year ?? "?"} 年 · ${card.gender || ""} · ${card.role || card.identity || ""}`
  );
  meta.append(originLine, momentLine);

  if (card.sliceTitle) {
    const tag = element("span", `slice-tag${card.isHero ? " is-hero" : ""}`, `【${card.sliceTitle}】`);
    meta.append(tag);
  }

  // Three-column Life Timeline (抽到时 / 还能活 / 一生寿命) + visual life progress bar
  const lifeGrid = element("dl", "life-grid");
  const colNow = element("div");
  colNow.append(element("dt", "", "抽到时"), element("dd", "", formatAgePlain(card.ageMonths ?? 0)));

  const colRem = element("div");
  const remUrgent = card.remainingMonths !== null && card.remainingMonths <= 12;
  if (remUrgent) colRem.classList.add("is-urgent");
  colRem.append(element("dt", "", "还能活"), element("dd", "", formatRemainingPlain(card.remainingMonths)));

  const colTotal = element("div", card.lifespanTier ? `rare-life ${card.lifespanRarity}` : "");
  const lifeDt = element("dt");
  const lifeTrigger = element("button", "life-rank-btn");
  lifeTrigger.type = "button";
  lifeTrigger.append("一生寿命");
  if (card.lifespanTier) {
    lifeTrigger.append(" ", badge(card.lifespanRarity));
  }
  lifeTrigger.setAttribute("aria-label", "点击查看此人寿命在三国五千万人中的排名");
  if (onInspect) {
    lifeTrigger.addEventListener("click", (e) => {
      e.stopPropagation();
      onInspect("lifespan", card);
    });
  }
  lifeDt.append(lifeTrigger);
  colTotal.append(lifeDt, element("dd", "", formatAgePlain(card.lifeMonths ?? 0)));
  lifeGrid.append(colNow, colRem, colTotal);

  const lifeProgress = element("div", "life-progress" + (card.lifespanTier ? ` ${card.lifespanRarity}` : ""));
  const lifePct = card.lifeMonths ? Math.min(100, Math.max(2, (100 * (card.ageMonths ?? 0)) / card.lifeMonths)) : 50;
  lifeProgress.setAttribute("role", "progressbar");
  lifeProgress.setAttribute("aria-label", "已度过的寿命比例");
  lifeProgress.setAttribute("aria-valuenow", String(Math.round(lifePct)));
  const lifeBarFill = element("i");
  lifeBarFill.style.width = `${lifePct.toFixed(1)}%`;
  lifeProgress.append(lifeBarFill);

  // Heartfelt wish quote
  const wishEl = card.wish
    ? (() => {
        const p = element("p", "card-wish");
        p.append(element("b", "", "此时的愿望"), `「${card.wish}」`);
        return p;
      })()
    : null;

  // Compact plot note for Romance characters (omit generic fallback line on cards)
  const isGenericHeroNote = card.description?.trim() === "活跃于汉末三国烽烟之际的《三国演义》登场人物。";
  const storyEl = card.isHero && card.description && !isGenericHeroNote
    ? element("p", "card-story", card.description)
    : null;

  // Causal 6-axis radar chart (clickable attributes!)
  const chartCtrl = chart(card, { deferEntrance, instantReveal, onInspect });

  // Ranked talents row (clickable talent chips!)
  const talentHeading = element("div", "engraved-heading", "三国天赋");
  const talents = talentsFor(card);
  let talentArea;
  if (talents.length > 0) {
    const grid = renderTalents(talents.slice(0, 3), (talent) => {
      if (onInspect) onInspect("talent", card, talent);
    });
    const more = button("more", talents.length > 3 ? "全部天赋" : "人物档案", () => showDetails(card, talents.length > 3));
    if (talents.length > 3) {
      more.append(element("b", "talent-count", talents.length));
      more.setAttribute("aria-label", `查看全部 ${talents.length} 项天赋`);
    }
    grid.append(more);
    [...grid.children].forEach((chip, index) => {
      chip.style.setProperty("--i", String(index));
    });
    talentArea = grid;
  } else {
    const emptyRow = element("div", "talents talents-empty");
    emptyRow.append(
      element("span", "no-talent-note", "凡人之姿 · 暂无百里挑一天赋"),
      button("more", "人物档案", () => showDetails(card, false))
    );
    [...emptyRow.children].forEach((chip, index) => {
      chip.style.setProperty("--i", String(index));
    });
    talentArea = emptyRow;
  }

  copy.append(nameRow, meta, lifeGrid, lifeProgress);
  if (wishEl) copy.append(wishEl);
  if (storyEl) copy.append(storyEl);
  copy.append(chartCtrl.frame, talentHeading, talentArea);

  const ownership = count === null
    ? "切片试阅 · 未入藏"
    : count === 1
      ? "首次入藏"
      : `此切片已藏 ${count} 张`;
  const foot = element("div", "plate-foot");
  foot.append(element("span", "", ownership), element("span", "", `${card.factionLabel || "三国"} · ${rarity} ✦`));

  const holo = element("div", "card-holo");
  holo.setAttribute("aria-hidden", "true");
  const glare = element("div", "card-glare");
  glare.setAttribute("aria-hidden", "true");
  const foilSheath = element("div", "foil-sheath");
  foilSheath.setAttribute("aria-hidden", "true");

  let sealEl = null;
  if (count === 1) {
    sealEl = element("span", "new-seal", "新藏");
    sealEl.setAttribute("aria-label", "首次入藏");
  }

  sheet.append(folio, scene, copy, foot, holo, glare, foilSheath);
  if (sealEl) sheet.append(sealEl);

  const tiltCtrl = attachHoloTilt(sheet, { enabled: instantReveal || !deferEntrance });

  let entered = false;
  let destroyed = false;
  let stampStartTimer = 0;
  let stampImpactTimer = 0;
  let autoEnterRaf = 0;

  if (instantReveal) {
    entered = true;
    sheet.classList.add("card-entered", "card-instant");
    if (sealEl) sealEl.classList.add("is-stamped");
  } else if (deferEntrance && !reduced) {
    sheet.classList.add("card-deferred");
  }

  function playCardEntrance() {
    if (destroyed || entered) return;
    entered = true;
    sheet.classList.remove("card-deferred");
    sheet.classList.add("card-entered");
    chartCtrl.play();

    if (sealEl) {
      if (prefersReducedMotion()) {
        sealEl.classList.add("is-stamped");
        if (typeof options.onStamp === "function") {
          stampImpactTimer = setTimeout(() => {
            stampImpactTimer = 0;
            if (!destroyed && sealEl.isConnected) options.onStamp(sealEl);
          }, 0);
        }
      } else {
        const delay = STAMP_START_DELAYS[rarity] ?? 140;
        stampStartTimer = setTimeout(() => {
          stampStartTimer = 0;
          if (destroyed) return;
          sealEl.classList.add("is-stamping");
          stampImpactTimer = setTimeout(() => {
            stampImpactTimer = 0;
            if (destroyed || !sealEl.isConnected) return;
            sealEl.classList.add("is-stamped");
            options.onStamp?.(sealEl);
          }, STAMP_IMPACT_OFFSET);
        }, delay);
      }
    }
  }

  function destroyCardFx() {
    if (destroyed) return;
    destroyed = true;
    if (autoEnterRaf) { cancelAnimationFrame(autoEnterRaf); autoEnterRaf = 0; }
    if (stampStartTimer) { clearTimeout(stampStartTimer); stampStartTimer = 0; }
    if (stampImpactTimer) { clearTimeout(stampImpactTimer); stampImpactTimer = 0; }
    chartCtrl.cancel();
    tiltCtrl.destroy();
  }

  sheet.playCardEntrance = playCardEntrance;
  sheet.destroyCardFx = destroyCardFx;
  sheet._holoTilt = tiltCtrl;

  if (!instantReveal && !deferEntrance) {
    if (reduced) {
      playCardEntrance();
    } else {
      sheet.classList.add("card-deferred");
      autoEnterRaf = requestAnimationFrame(() => {
        autoEnterRaf = 0;
        playCardEntrance();
      });
    }
  }

  return sheet;
}

function createCardBack(element, rarity, clickable) {
  const back = element("div", "card-face card-back " + rarity);
  back.setAttribute("aria-hidden", "true");
  if (clickable) back.classList.add("is-interactive");

  const frame = element("div", "card-back-frame");
  const corners = element("div", "card-back-corners");
  for (let i = 0; i < 4; i++) corners.append(element("i"));

  const astrolabe = element("div", "card-back-astrolabe");
  const innerRing = element("div", "card-back-ring");

  const medallion = element("div", "card-back-medallion");
  const emblem = element("span", "card-back-seal", "三国");
  medallion.append(emblem);

  const mottoTop = element("span", "card-back-motto top", "✦  五 千 万 分 之 一  ✦");
  const mottoBottom = element("span", "card-back-motto bottom", "汉 末 苍 生 切 片");

  const shimmer = element("div", "card-back-shimmer");
  frame.append(corners, astrolabe, innerRing, mottoTop, medallion, mottoBottom);
  back.append(frame, shimmer);
  return back;
}

export function renderFlipCard(card, count, showDetails, helpers, options = {}) {
  const { element } = helpers;
  const rarity = card.rarity || "N";
  const isSnappy = rarity === "N" || rarity === "R";
  const alreadyRevealed = Boolean(options.alreadyRevealed);
  const deferReveal = !alreadyRevealed && Boolean(options.deferReveal);
  const stage = element("div", "card-flip-stage");
  stage.dataset.rarity = rarity;
  if (isSnappy) stage.classList.add("is-snappy");
  if (alreadyRevealed) stage.classList.add("is-flipped", "flip-settled", "is-instant");
  if (deferReveal) {
    stage.classList.add("is-held", "hold");
    stage.style.opacity = "0";
    stage.style.visibility = "hidden";
    stage.style.pointerEvents = "none";
  }

  const flipper = element("div", "card-flipper");
  const back = createCardBack(element, rarity, !alreadyRevealed && typeof options.onBackClick === "function");

  const front = element("div", "card-face card-front");
  const plate = renderPlate(card, count, showDetails, helpers, {
    ...options,
    deferEntrance: !alreadyRevealed,
    instantReveal: alreadyRevealed,
  });
  front.append(plate);
  flipper.append(back, front);
  stage.append(flipper);

  let flipped = alreadyRevealed;
  let presented = !deferReveal;
  let destroyed = false;
  let flipPromise = alreadyRevealed ? Promise.resolve() : null;
  let finishFlip = null;
  let entranceTimer = 0;
  let settleTimer = 0;

  function onBackClick(event) {
    if (flipped || destroyed || !presented) return;
    if (typeof options.onBackClick === "function") {
      event.stopPropagation();
      options.onBackClick(event);
    }
  }
  back.addEventListener("click", onBackClick);

  function present() {
    if (destroyed || presented) return;
    presented = true;
    stage.classList.remove("is-held", "hold");
    stage.style.removeProperty("opacity");
    stage.style.removeProperty("visibility");
    stage.style.removeProperty("pointer-events");
  }

  function finishImmediate() {
    if (destroyed) return;
    present();
    flipped = true;
    if (entranceTimer) { clearTimeout(entranceTimer); entranceTimer = 0; }
    if (settleTimer) { clearTimeout(settleTimer); settleTimer = 0; }
    stage.classList.add("is-flipped", "flip-settled");
    plate.classList.remove("foil", "dissolve");
    plate.playCardEntrance();
    plate._holoTilt?.setEnabled(true);
    finishFlip?.();
    flipPromise = Promise.resolve();
  }

  function flip({ skipEntrance = false } = {}) {
    if (destroyed) return Promise.resolve();
    present();
    if (flipPromise) return flipPromise;
    flipped = true;

    if (prefersReducedMotion()) {
      stage.classList.add("is-flipped", "flip-settled");
      if (!skipEntrance) plate.playCardEntrance();
      plate._holoTilt?.setEnabled(true);
      flipPromise = Promise.resolve();
      return flipPromise;
    }

    const duration = FLIP_DURATIONS[rarity] ?? 380;
    stage.style.setProperty("--flip-duration", `${duration}ms`);

    flipPromise = new Promise((resolve) => {
      let resolved = false;
      const finish = () => {
        if (resolved) return;
        resolved = true;
        finishFlip = null;
        if (settleTimer) { clearTimeout(settleTimer); settleTimer = 0; }
        flipper.removeEventListener("animationend", onAnimEnd);
        if (!destroyed) {
          stage.classList.add("flip-settled");
          if (!skipEntrance) plate.playCardEntrance();
          plate._holoTilt?.setEnabled(true);
        }
        resolve();
      };

      const onAnimEnd = (event) => {
        if (event.target === flipper) {
          finish();
        }
      };

      finishFlip = finish;
      flipper.addEventListener("animationend", onAnimEnd);
      void flipper.offsetWidth;
      stage.classList.add("is-flipped");

      if (!skipEntrance) {
        const entranceRatio = isSnappy ? 0.28 : 0.44;
        entranceTimer = setTimeout(() => {
          entranceTimer = 0;
          if (!destroyed) plate.playCardEntrance();
        }, Math.round(duration * entranceRatio));
      }

      settleTimer = setTimeout(finish, duration + 70);
    });

    return flipPromise;
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    if (entranceTimer) { clearTimeout(entranceTimer); entranceTimer = 0; }
    if (settleTimer) { clearTimeout(settleTimer); settleTimer = 0; }
    finishFlip?.();
    back.removeEventListener("click", onBackClick);
    plate.destroyCardFx?.();
  }

  return {
    stage,
    plate,
    present,
    flip,
    finishImmediate,
    get isFlipped() { return flipped; },
    get isPresented() { return presented; },
    destroy,
  };
}
