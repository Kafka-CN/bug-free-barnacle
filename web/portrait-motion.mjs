const waters = new Set(["nile", "coast", "dock", "canal", "venice", "oasis", "island"]);
const meadows = new Set(["fields", "steppe", "orchard", "mountain", "loess", "courtyard"]);
const consoles = new Set(["bridge", "spaceport", "habitat", "underground"]);

function isReducedMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function sceneryMotion(ctx, scene, seed, t) {
  ctx.save();
  if (seed % 2) { ctx.translate(ctx.canvas.width, 0); ctx.scale(-1, 1); }
  if (scene === "han-gate" || scene === "gate") {
    // Fluttering Han war-banner tips & drifting frontier dust motes
    const flagColors = ["#b53f30", "#c9943d", "#435b78"];
    const flags = [[68, 14, flagColors[seed % 3]], [136, 15, flagColors[(seed + 1) % 3]], [197, 18, flagColors[(seed + 2) % 3]]];
    flags.forEach(([fx, fy, col], idx) => {
      const wave = Math.round(Math.sin(t * 3.1 + idx * 1.4));
      ctx.fillStyle = col;
      ctx.fillRect(fx + 5 + Math.max(0, wave), fy + 6, 2, 7);
      ctx.fillRect(fx + 3 + wave, fy + 18, 3, 3);
      ctx.fillStyle = "#e3b65ecc";
      ctx.fillRect(fx + 5 + Math.max(0, wave), fy + 6, 1, 2);
    });
    for (let i = 0; i < 6; i++) {
      const x = (seed % 53 + i * 33 + Math.floor(t * 7)) % 204;
      const y = 38 + (i * 11 + Math.round(Math.sin(t + i) * 2)) % 36;
      ctx.fillStyle = "#efe0bc66";
      ctx.fillRect(x, y, 2, 1);
    }
  } else if (scene === "camp") {
    // Flickering brazier flames, rising warm embers & command banner flutter
    const wave = Math.round(Math.sin(t * 2.8));
    ctx.fillStyle = "#a8362a";
    ctx.fillRect(27 + Math.max(0, wave), 18, 2, 7);
    ctx.fillRect(25 + wave, 30, 3, 3);
    for (const [bx, by] of [[65, 61], [138, 60]]) {
      const flick = Math.sin(t * 6.4 + bx) > 0 ? 1 : 0;
      ctx.fillStyle = "#f7b348";
      ctx.fillRect(bx + 2, by - 3 - flick, 3, 2);
      ctx.fillStyle = "#fff1b2";
      ctx.fillRect(bx + 3, by - 3 - flick, 1, 1);
      for (let i = 0; i < 4; i++) {
        const lift = (Math.floor(t * 8) + i * 7 + (bx % 5)) % 26;
        const drift = Math.round(Math.sin(t * 2.2 + i * 1.7 + bx) * 2.5);
        ctx.fillStyle = lift < 12 ? "#ffb856cc" : "#e86e3388";
        ctx.fillRect(bx + 3 + drift, by - 4 - lift, 1, 1);
      }
    }
  } else if (scene === "river-fort") {
    // Shimmering Yangtze ripples, river lantern glow & stockade flag flutter
    for (let i = 0; i < 11; i++) {
      const wave = Math.sin(t * 2.1 + i * 0.9);
      ctx.fillStyle = wave > 0.15 ? "#d8e4c8cc" : "#8ec0baaa";
      ctx.fillRect(14 + (i * 17 + seed % 13) % 176 + Math.round(wave * 2), 46 + (i * 5) % 21, 3 + Math.round(1 + wave), 1);
    }
    const pulse = Math.sin(t * 3.5) > 0;
    ctx.fillStyle = pulse ? "#fff2be55" : "#f2c16638";
    ctx.fillRect(29, 49, 8, 9);
    const wave = Math.round(Math.sin(t * 3.0));
    ctx.fillStyle = "#b63f30";
    ctx.fillRect(156 + Math.max(0, wave), 24, 2, 7);
    ctx.fillRect(154 + wave, 36, 3, 3);
  } else if (waters.has(scene)) {
    const y = scene === "island" ? 42 : 53;
    for (let i = 0; i < 9; i++) {
      const wave = Math.sin(t * 2 + i);
      ctx.fillStyle = wave > 0 ? "#dce5c6" : "#9acac3";
      ctx.fillRect(65 + i * 6 + Math.round(wave * 2), y + (i * 7) % 9, 2 + Math.round(1 + wave), 1);
    }
  } else if (meadows.has(scene)) {
    for (let i = 0; i < 12; i++) {
      const x = 12 + (i * 37 + seed % 19) % 184, y = 73 + (i * 7) % 17;
      const lean = Math.round(1.5 * Math.sin(t * 2 + i * 0.7));
      ctx.fillStyle = "#617b57"; ctx.fillRect(x, y, 1, 3); ctx.fillRect(x + Math.sign(lean), y - 1, 1, 2);
      ctx.fillStyle = "#baaf69"; ctx.fillRect(x + lean, y - 2, 2, 1);
    }
  } else if (consoles.has(scene)) {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = Math.sin(t * 2 + i) > 0 ? "#c3f4d7" : "#6c9f97";
      ctx.fillRect(7 + 10 * i, 49, 4, 2);
    }
  } else {
    // Motes in lamplight, or fine snow at the northern field station.
    const snow = scene === "dish" || scene === "forest";
    for (let i = 0; i < (snow ? 16 : 6); i++) {
      const x = (seed % 71 + i * 29 + Math.round(Math.sin(t + i) * 2)) % 206;
      const y = (i * 17 + Math.floor(t * (snow ? 6 : 2))) % (snow ? 81 : 52) + 3;
      ctx.fillStyle = snow ? "#edf2daaf" : "#ffe9bb88"; ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.restore();
}

// Atmospheric pixel-grid overlay. Anchors use normalized artwork coordinates.
export function portraitOverlayMotion(ctx, motif, seed, t, anchors = []) {
  if (!motif || !ctx || isReducedMotion()) return;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const px = Math.max(1, Math.round(W / 208));
  const dot = (color, gx, gy, gw = 1, gh = 1) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(gx) * px, Math.round(gy) * px, gw * px, gh * px);
  };
  const cols = Math.floor(W / px);
  const rows = Math.floor(H / px);

  ctx.save();
  switch (motif) {
    case "fire":
    case "fire-water": {
      for (const [index, [x, y, size]] of anchors.entries()) {
        const phase = t * 3 + index * 2.3;
        const height = Math.max(4, Math.round(rows * size * (0.86 + Math.sin(phase) * 0.14)));
        const base = x * cols;
        const ground = y * rows;
        const sway = Math.sin(phase * 0.73) * height * 0.32;
        for (let row = 0; row < height; row++) {
          const lift = row / height;
          const center = base + (sway + height * 0.34) * lift ** 1.5;
          const width = Math.max(1, Math.round(height * 0.66 * (1 - lift)));
          dot("#ed522c9c", center - width / 2, ground - row, width);
          if (row < height * 0.77) {
            dot("#ffad42ba", center - width * 0.27, ground - row, Math.max(1, Math.round(width * 0.57)));
          }
          if (row < height * 0.42) {
            dot("#ffe894c4", center, ground - row, Math.max(1, Math.round(width * 0.21)));
          }
        }
        for (let i = 0; i < 5; i++) {
          const lift = (t * (6 + i * 0.6) + i * 8 + seed % 23) % 38;
          const drift = lift * 0.32 + Math.sin(t * 1.8 + i) * 2;
          dot(lift < 19 ? "#ffe094c0" : "#ee744a73", base + drift, ground - height - lift);
        }
        if (motif === "fire-water") {
          for (let i = 1; i <= 4; i++) {
            const wave = Math.sin(phase + i * 1.8);
            dot("#ffae555c", base + wave * 2 - 2, ground + i * 4, 2 + Math.round((1 + wave) * 2));
          }
        }
      }
      break;
    }
    case "rain":
    case "snow": {
      const snow = motif === "snow";
      const count = snow ? 32 : 48;
      const [[centerX, , span]] = anchors.length ? anchors : [[0.5, 0, 1]];
      const width = Math.round(cols * span);
      const left = centerX * cols - width / 2;
      for (let i = 0; i < count; i++) {
        const travel = t * (snow ? 7 + i % 7 : 51 + i % 16);
        const gx = left + ((seed % 127 + i * 37 + travel * (snow ? 0.53 : 0.32)) % width);
        const gy = ((i * 23 + travel) % (rows + 8)) - 4;
        if (snow) {
          dot(i % 5 === 0 ? "#f8f4eab8" : "#dceaf292", gx, gy, i % 5 === 0 ? 2 : 1);
        } else {
          const color = i % 5 === 0 ? "#d8edff79" : "#b3d9ef54";
          dot(color, gx, gy, 1, 2);
          dot(color, gx + 1, gy + 2, 1, 3);
        }
      }
      break;
    }
    case "steam": {
      for (const [x, y, size] of anchors) {
        for (let i = 0; i < 14; i++) {
          const lift = (t * 0.47 + i / 14) % 1;
          const gx = x * cols + Math.sin(lift * 5 + t * 1.35) * (1 + lift * 4);
          const gy = (y - lift * size) * rows;
          dot(lift < 0.58 ? "#f8e9c071" : "#efe6cd3b", gx, gy, lift < 0.45 ? 2 : 3);
        }
      }
      break;
    }
    case "embers": {
      // Rising warm red-gold sparks drifting upward along flanks & battlefield horizon
      for (let i = 0; i < 14; i++) {
        const lane = i % 2 === 0 ? (6 + (i * 19 + seed % 23) % 62) : (136 + (i * 17 + seed % 29) % 66);
        const speed = 5 + (i % 4) * 2;
        const progress = (t * speed + i * 11 + seed % 37) % (rows + 8);
        const gy = rows - progress;
        const gx = lane + Math.sin(t * 1.8 + i * 1.3) * 4;
        if (gy < 2 || gy > rows - 2) continue;
        const bright = Math.sin(t * 5 + i * 2.1) > 0;
        dot(bright ? "#ffe28ad8" : "#ff8938c4", gx, gy, 1, 1);
        if (i % 3 === 0) dot("#ff5b2470", gx, gy + 1, 1, 1);
      }
      break;
    }
    case "petals": {
      // Gentle drifting peach blossom petals across courtyard air
      for (let i = 0; i < 11; i++) {
        const gx = ((seed % 47 + i * 23 + t * (5 + (i % 3) * 1.5)) % (cols + 12)) - 6;
        const gy = ((i * 13 + t * (3.2 + (i % 2) * 1.2) + Math.sin(t * 1.6 + i) * 3) % (rows + 6)) - 3;
        // Skip the immediate central face box so petals frame rather than obscure
        if (gx > 82 && gx < 126 && gy > 18 && gy < 62) continue;
        const flip = Math.sin(t * 3 + i * 1.7) > 0;
        dot(i % 2 === 0 ? "#fbd0d4cc" : "#f3a3b0c4", gx, gy, flip ? 2 : 1, flip ? 1 : 2);
        dot("#fff0f299", gx, gy, 1, 1);
      }
      break;
    }
    case "lantern": {
      for (const [index, [x, y, size]] of anchors.entries()) {
        const pulse = 0.13 + 0.06 * Math.sin(t * 3 + index);
        const light = ctx.createRadialGradient(x * W, y * H, 0, x * W, y * H, size * H);
        light.addColorStop(0, `rgba(255, 185, 84, ${pulse})`);
        light.addColorStop(1, "rgba(255, 155, 50, 0)");
        ctx.fillStyle = light;
        const radius = size * H;
        ctx.fillRect(x * W - radius, y * H - radius, radius * 2, radius * 2);
      }
      // Floating warm lantern-gold motes bobbing softly in evening air
      for (let i = 0; i < 12; i++) {
        const baseX = i % 2 === 0 ? (8 + (i * 17 + seed % 19) % 66) : (134 + (i * 21 + seed % 23) % 66);
        const gx = baseX + Math.sin(t * 0.9 + i * 1.5) * 5;
        const gy = rows - ((t * 2.4 + i * 9 + seed % 29) % (rows - 6)) - 3;
        const glow = 0.5 + 0.5 * Math.sin(t * 3.2 + i * 1.9);
        dot(glow > 0.55 ? "#ffecaa99" : "#f6c96a66", gx, gy, 1, 1);
        if (glow > 0.78) dot("#fff8d466", gx - 1, gy, 3, 1);
      }
      break;
    }
    case "stars": {
      // Crisp twinkling night stars across upper sky flanks
      for (let i = 0; i < 14; i++) {
        const gx = 6 + ((i * 31 + seed % 41) % (cols - 12));
        const gy = 4 + ((i * 11 + seed % 13) % Math.max(12, Math.floor(rows * 0.42)));
        if (gx > 82 && gx < 126 && gy > 12) continue;
        const twinkle = Math.sin(t * 2.8 + i * 2.3);
        if (twinkle < -0.25) continue;
        dot(i % 3 === 0 ? "#c8e0f5cc" : "#fff2cecc", gx, gy, 1, 1);
        if (twinkle > 0.72) {
          dot("#ffffff66", gx - 1, gy, 3, 1);
          dot("#ffffff66", gx, gy - 1, 1, 3);
        }
      }
      break;
    }
    case "wind": {
      // Subtle translucent wind streaks sweeping across the banner frame
      for (let i = 0; i < 6; i++) {
        const speed = 26 + (i % 3) * 8;
        const gx = ((t * speed + i * 43 + seed % 31) % (cols + 30)) - 15;
        const gy = 10 + ((i * 15 + seed % 11) % (rows - 20));
        const len = 5 + (i % 4) * 2;
        dot("#eef3ea48", gx, gy, len, 1);
        dot("#ffffff68", gx + 2, gy, Math.max(2, len - 3), 1);
      }
      break;
    }
    case "dust": {
      for (let i = 0; i < 22; i++) {
        const lane = i % 2 ? cols * 0.72 : cols * 0.04;
        const width = cols * 0.24;
        const drift = (i * 17 + seed % 29 + t * (13 + i % 4 * 3)) % width;
        const gy = rows * 0.57 + (i * 5 % 22) + Math.sin(t * 1.4 + i) * 3;
        dot(i % 3 === 0 ? "#fbdfaa79" : "#d6b47a47", lane + drift, gy, 1 + i % 4);
      }
      break;
    }
    case "water":
    case "splash": {
      // Shimmering river light glints along the lower Yangtze waterline
      const [[riverX, riverY, riverWidth]] = anchors.length ? anchors : [[0.5, 0.78, 0.88]];
      const width = Math.round(cols * riverWidth);
      for (let i = 0; i < 10; i++) {
        const wave = Math.sin(t * 2.2 + i * 1.1);
        const gx = riverX * cols - width / 2 + ((i * 21 + seed % 19) % width) + wave * 2.5;
        const gy = (riverY - 0.11) * rows + ((i * 5) % Math.floor(rows * 0.22));
        dot(wave > 0 ? "#f2f4d288" : "#9bd4cc77", gx, gy, 2 + (wave > 0.3 ? 1 : 0), 1);
      }
      if (motif === "splash") {
        for (let i = 0; i < 18; i++) {
          const progress = (t * (0.9 + i % 4 * 0.09) + i * 0.37) % 1;
          const spread = 2 + i % 5;
          const gx = riverX * cols - width * 0.45 + (i * 13 % width) + progress * spread;
          const gy = riverY * rows + (i % 5) - Math.sin(progress * Math.PI) * spread * 1.7;
          dot(i % 3 === 0 ? "#f4faffb0" : "#c7e4ed7c", gx, gy);
        }
      }
      break;
    }
  }
  ctx.restore();
}

// One clock for the visible portraits. Removing a tile unregisters it immediately.
export function animatedFrame() {
  if (typeof customElements !== "undefined" && !customElements.get("pixel-portrait")) {
    const visible = new Map(), preference = matchMedia("(prefers-reduced-motion: reduce)");
    let handle = 0, last = -Infinity;
    const isPlaying = (el, seenAt, time) => !el.motionDuration || time - seenAt < el.motionDuration;
    function tick(time) {
      handle = 0;
      if (time - last >= 120) {
        for (const [el, seenAt] of visible) {
          if (isPlaying(el, seenAt, time)) el.drawFrame?.(time / 1000);
        }
        last = time;
      }
      for (const [el, seenAt] of visible) {
        if (isPlaying(el, seenAt, time)) {
          handle = requestAnimationFrame(tick);
          break;
        }
      }
    }
    function sync() {
      cancelAnimationFrame(handle);
      if (visible.size && !document.hidden && !preference.matches) handle = requestAnimationFrame(tick);
      else if (preference.matches) for (const el of visible.keys()) el.drawFrame?.(0);
    }
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (target.isConnected && isIntersecting) visible.set(target, performance.now()); else visible.delete(target);
      }
      sync();
    });
    preference.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    customElements.define("pixel-portrait", class extends HTMLElement {
      connectedCallback() { observer.observe(this); }
      disconnectedCallback() { observer.unobserve(this); visible.delete(this); sync(); }
      restartMotion() {
        if (!visible.has(this)) return;
        visible.set(this, performance.now());
        sync();
      }
    });
  }
  return document.createElement("pixel-portrait");
}
