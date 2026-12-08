import { getCustomPortrait } from "./portrait-manifest.mjs";
import { describePortrait } from "./portrait-setting.mjs";
import { paintScene, sceneWidth, sceneHeight } from "./pixel-scene.mjs";
import { animatedFrame, sceneryMotion, portraitOverlayMotion } from "./portrait-motion.mjs";

const customCanvasWidth = 624;
const customCanvasHeight = 281;

const palettes = [
  ["#2f6a60", "#72aa8d", "#f2cd7b"], ["#85463e", "#cd8251", "#f5d9a0"],
  ["#434a77", "#778ab2", "#c9e3e4"], ["#5b563c", "#949767", "#d9e2a3"],
];

// Authentic mineral-pigment palettes for Han / Three Kingdoms attire:
// [base cloth, highlight, trim/gold accent, deep shade]
const hanPalettes = {
  moonwhite: ["#cdd5cf", "#eef1e8", "#506473", "#8c9a99"],
  indigo:    ["#394b63", "#5e7590", "#d4b06a", "#263345"],
  pine:      ["#2d594b", "#4c806a", "#dfb564", "#1d3d33"],
  crimson:   ["#8f342d", "#bc5145", "#e6bc69", "#60201d"],
  plum:      ["#5c3b56", "#875c7d", "#e3ba6b", "#3d253a"],
  obsidian:  ["#2d3039", "#4b505d", "#e2b65a", "#1c1e25"],
  ochre:     ["#9e7338", "#c99c58", "#f3d896", "#6b4c23"],
  silver:    ["#9aa7b0", "#d5dfe5", "#5a7288", "#65717a"],
  celadon:   ["#5e8a87", "#8cb8b2", "#ebd08e", "#3d6160"],
  rose:      ["#a85a64", "#d6848a", "#f2d694", "#783b44"],
  apricot:   ["#bd8752", "#e3b37a", "#9c473e", "#875c35"],
};
const robeOrder = ["moonwhite", "indigo", "pine", "crimson", "plum", "obsidian", "ochre"];
const armorOrder = ["obsidian", "crimson", "pine", "silver", "indigo", "ochre"];
const ladyOrder = ["rose", "celadon", "plum", "apricot", "crimson", "indigo"];

// Base, shadow and highlight stay together so facial features read at card size.
const skinTones = [
  ["#f2c399", "#c88f72", "#ffdab3"], ["#cd9877", "#a66f59", "#e6b38c"],
  ["#ab795f", "#875947", "#c89674"], ["#875f50", "#69483f", "#a47a66"],
];
const eastAsianSkins = [
  ["#f2caa2", "#c89574", "#ffe0be"],
  ["#e5b890", "#bc896a", "#f6d0ab"],
  ["#d9a982", "#b07f62", "#ecc09b"],
];
const russetSkin = ["#c96d54", "#984838", "#e28c70"];

const hairTones = [
  ["#35313b", "#54505b"], ["#463530", "#735448"], ["#362e30", "#604540"],
];
const eastAsianHair = [
  ["#25232b", "#45424e"],
  ["#2c272c", "#50474d"],
];
const elderHair = ["#a8a49c", "#d6d0c0"];

const jawlines = [
  ["...xspppppppsx..", "....xspbbppssx..", ".....xppppssx...", "......xxxxxx...."],
  ["..xspppppppppsx.", "..xssppbbpppssx.", "...xsspppppssx..", "....xxxxxxxxx..."],
  ["...xspppppppsx..", "....xspbbppsx...", ".....xsppsx.....", "......xxxx......"],
];

const signatures = {
  "CN-3B1-001": { redCoast: true },
  "HIS-SG-001": { prop: "fan" },
  "HIS-SG-003": { redFace: true, beard: "long" },
  "HIS-SG-009": { serpentSpear: true },
  "HIS-SG-415": { halberd: true },
  "FAN-XY-001": { hair: "circlet", prop: "staff" },
  "FAN-LO-002": { hair: "pointed-hat", beard: "long", prop: "staff", grey: true },
};

// Shared cache so revisiting a bespoke UR portrait across modal/details/collection never flickers.
const imageCache = new Map();

function loadPortraitImage(src, onSettled) {
  if (typeof Image === "undefined") return { status: "error", img: null };
  let entry = imageCache.get(src);
  if (!entry) {
    const img = new Image();
    img.decoding = "async";
    entry = { status: "loading", img, listeners: new Set() };
    imageCache.set(src, entry);
    const finish = status => {
      entry.status = status;
      for (const cb of entry.listeners) cb(status);
      entry.listeners.clear();
    };
    img.addEventListener("load", () => finish(img.naturalWidth > 0 ? "ready" : "error"), { once: true });
    img.addEventListener("error", () => finish("error"), { once: true });
    img.src = src;
    if (img.complete && img.naturalWidth > 0) entry.status = "ready";
  }
  if (entry.status === "loading" && onSettled) entry.listeners.add(onSettled);
  return entry;
}

function drawCoverImage(ctx, img, focalY = 0.30) {
  const sw = img.naturalWidth || img.width;
  const sh = img.naturalHeight || img.height;
  const dw = ctx.canvas.width;
  const dh = ctx.canvas.height;
  if (!sw || !sh || !dw || !dh) return false;
  const sa = sw / sh;
  const da = dw / dh;
  let sx = 0, sy = 0, cw = sw, ch = sh;
  if (Math.abs(sa - da) > 0.015) {
    if (sa < da) {
      cw = sw;
      ch = Math.round(sw / da);
      const targetY = Math.round(sh * focalY - ch * 0.42);
      sy = Math.max(0, Math.min(sh - ch, targetY));
    } else {
      ch = sh;
      cw = Math.round(sh * da);
      sx = Math.round((sw - cw) / 2);
    }
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, cw, ch, 0, 0, dw, dh);
  return true;
}

function hash(text) {
  let value = 2166136261;
  for (const char of String(text ?? "")) value = Math.imul(value ^ char.codePointAt(0), 16777619);
  return value >>> 0;
}

function createProceduralRenderer(card, setting, key, signature) {
  let skin, shadow, highlight;
  if (signature.redCoast) {
    [skin, shadow, highlight] = ["#e4b699", "#b77d65", "#f5caa1"];
  } else if (setting.redFace || signature.redFace) {
    [skin, shadow, highlight] = russetSkin;
  } else if (setting.eastAsian) {
    [skin, shadow, highlight] = eastAsianSkins[(key >>> 6) % eastAsianSkins.length];
  } else {
    [skin, shadow, highlight] = skinTones[(key >>> 6) % skinTones.length];
  }

  const sprite = drawPerson(setting, key, signature, skin, shadow, highlight);
  const x = 99 + (key >>> 8) % 13;
  const y = 84 - sprite.height;
  const backdrop = document.createElement("canvas");
  backdrop.width = sceneWidth;
  backdrop.height = sceneHeight;
  paintScene(backdrop.getContext("2d"), setting, key);
  let blink;

  return (targetCtx, seconds) => {
    const time = seconds + key % 59;
    targetCtx.imageSmoothingEnabled = false;
    targetCtx.drawImage(backdrop, 0, 0);
    sceneryMotion(targetCtx, setting.scene, key, time);
    const breath = seconds && Math.sin(time * 2.1) > 0.25 ? 1 : 0;
    const closed = seconds > 0 && time % 4.1 < 0.22;
    if (closed && !blink) {
      blink = sprite.cloneNode();
      const eyes = blink.getContext("2d");
      if (eyes) {
        eyes.drawImage(sprite, 0, 0);
        for (const ex of [19, 24]) {
          eyes.fillStyle = skin;
          eyes.fillRect(ex, 18, 2, setting.eastAsian ? 1 : 2);
          eyes.fillStyle = "#49393b";
          eyes.fillRect(ex, 19, 2, 1);
        }
      }
    }
    const pose = closed && blink ? blink : sprite;
    // Draw at native 1:1 pixel resolution so nearest-neighbor scaling never drops eye columns.
    targetCtx.drawImage(pose, x - Math.floor(pose.width / 2), y - breath);
  };
}

export function portrait(card) {
  const key = hash(card.id);
  const setting = describePortrait(card);
  const custom = getCustomPortrait(card);
  const frame = animatedFrame();
  frame.className = "landscape";
  frame.dataset.scene = setting.scene;
  frame.dataset.portraitMode = custom ? "custom" : "procedural";
  if (custom?.stage) frame.motionDuration = 4800;

  const canvas = document.createElement("canvas");
  canvas.width = custom ? customCanvasWidth : sceneWidth;
  canvas.height = custom ? customCanvasHeight : sceneHeight;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", card.name + " · " + (custom?.label || setting.label));
  if (custom) {
    const focalPct = Math.round((custom.focalY ?? 0.30) * 100);
    canvas.style.objectPosition = `50% ${focalPct}%`;
  }
  frame.append(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) return frame;
  ctx.imageSmoothingEnabled = false;

  const signature = signatures[card.heroId] ?? signatures[card.id] ?? {};

  if (!custom) {
    const drawProcedural = createProceduralRenderer(card, setting, key, signature);
    frame.drawFrame = seconds => drawProcedural(ctx, seconds);
    frame.drawFrame(0);
    return frame;
  }

  // Hybrid custom portrait: immediate upgraded procedural fallback until PNG loads,
  // seamless swap on load (and clean permanent fallback if asset fails to load).
  let fallbackBuffer = null;
  let fallbackCtx = null;
  let drawProcedural = null;

  function renderFallback(seconds) {
    if (!drawProcedural) {
      fallbackBuffer = document.createElement("canvas");
      fallbackBuffer.width = sceneWidth;
      fallbackBuffer.height = sceneHeight;
      fallbackCtx = fallbackBuffer.getContext("2d");
      drawProcedural = createProceduralRenderer(card, setting, key, signature);
    }
    if (!fallbackCtx) return;
    drawProcedural(fallbackCtx, seconds);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(fallbackBuffer, 0, 0, canvas.width, canvas.height);
  }

  const entry = loadPortraitImage(custom.src, status => {
    frame.dataset.portraitState = status === "ready" ? "ready" : "fallback";
    frame.drawFrame?.(0);
    if (custom.stage && status === "ready") frame.restartMotion?.();
  });
  frame.dataset.portraitState = entry.status === "ready" ? "ready" : (entry.status === "error" ? "fallback" : "loading");

  frame.drawFrame = seconds => {
    if (entry.status === "ready" && entry.img && drawCoverImage(ctx, entry.img, custom.focalY ?? 0.30)) {
      if (custom.motif) portraitOverlayMotion(ctx, custom.motif, key, seconds + key % 59, custom.anchors);
    } else {
      renderFallback(seconds);
    }
  };
  frame.drawFrame(0);
  return frame;
}

function resolveHanPalette(outfit, paletteKey, key) {
  if (paletteKey && hanPalettes[paletteKey]) return hanPalettes[paletteKey];
  const order = outfit === "armor" ? armorOrder : outfit === "han-lady" ? ladyOrder : robeOrder;
  return hanPalettes[order[(key >>> 2) % order.length]];
}

function drawPerson(setting, key, signature, skin, shadow, highlight) {
  const { outfit, age, eastAsian, gender } = setting;
  const hair = signature.hair ?? setting.hair;
  const prop = signature.prop ?? setting.prop;
  const beard = signature.beard === true ? "long" : (signature.beard ?? setting.beard ?? "none");
  const isYeWenjie = signature.redCoast;
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 52;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const costumes = {
    cotton:  ["#4b6370", "#81919a", "#c5baa0"],
    flight:  ["#4a617a", "#91b0c2", "#dba569"],
    labcoat: ["#c0c5c2", "#f1eedc", "#588590"],
    miner:   ["#536879", "#8495a0", "#edc16a"],
    rider:   ["#775849", "#af8364", "#d6bb80"],
    doublet: ["#71485c", "#ac7881", "#e6cd9f"],
    linen:   ["#b99c79", "#e3cf9f", "#77644e"],
    apron:   ["#576a72", "#97a6a2", "#e7d6ac"],
    scholar: ["#46536b", "#768499", "#afb1a3"],
  };

  const isChineseAttire = outfit === "robe" || outfit === "armor" || outfit === "han-lady";
  let cloth, light, accent, deep;
  if (isYeWenjie) {
    [cloth, light, accent] = ["#485769", "#738496", "#cbb99a"];
    deep = "#2f3a47";
  } else if (isChineseAttire) {
    [cloth, light, accent, deep] = resolveHanPalette(outfit, setting.palette, key);
  } else {
    [cloth, light, accent] = costumes[outfit] ?? palettes[key % palettes.length];
    deep = "#3b3847";
  }

  const ink = "#20232d";
  const rect = (color, x, y, width, height) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };

  // Shared pixel masks keep each costume aligned with the face, arms and objects.
  const colors = {
    x: ink, d: "#403851", h: "#3b343e", l: "#665059",
    c: cloth, t: light, a: accent, q: deep,
    p: skin, s: shadow, f: highlight, w: "#f3dfbd",
    k: "#655552", b: "#795741", g: "#d8ad58",
    m: "#7f8c96", v: "#c2ced6", r: "#a8382d",
    e: "#2b6e52", y: "#4c9674", z: "#e7a58d",
  };
  function stamp(x, y, rows) {
    rows.forEach((row, dy) => [...row].forEach((pixel, dx) => {
      if (pixel !== "." && colors[pixel]) rect(colors[pixel], x + dx, y + dy, 1, 1);
    }));
  }

  if (age === "elder" || signature.grey) [colors.h, colors.l] = elderHair;
  else if (!isYeWenjie) {
    const bank = eastAsian ? eastAsianHair : hairTones;
    [colors.h, colors.l] = bank[(key >>> 12) % bank.length];
  }

  // Ground shadow
  rect("#302f392c", 10, 46, 23, 3);
  rect("#302f3952", 13, 46, 17, 2);

  if (outfit === "robe") {
    // Authentic Han/Three Kingdoms scholar & official cross-collar wide-sleeve robe (交领右衽广袖长袍)
    stamp(14, 41, [
      ".xqqx....xqqx.",
      ".xbbx....xbbx.",
      "xxbbxx..xxbbxx",
      "xxxxxx..xxxxxx",
    ]);
    stamp(10, 24, [
      "........xxxxxxx.......",
      "......xxpppppppxx.....",
      "....xxccwppppwacxxx...",
      "...xctttcwppwaccctcx..",
      "..xcttttccwaacccctccx.",
      ".xctttccccwaacccccttcx",
      ".xcttcccccqwaaccccttcx",
      "xcttccqccqqwacccqcctcx",
      "xcttcx.xcccqqacccxctcx",
      "xattcx.xccccqacccxctax",
      "xpppx..xaaaaaaaaa.xppx",
      ".xpsx..xaaagggaaa.xpsx",
      "..xx...xctccaccccx.xx.",
      "......xctcccacccccx...",
      "......xcttccacccccx...",
      ".....xcttcccqccccccx..",
      ".....xctccccqccccccx..",
      ".....xctccccqccccccx..",
      ".....xctccaaqaaccccx..",
      "......xxxxxxxxxxxxx...",
    ]);
  } else if (outfit === "armor") {
    // Authentic Han/Three Kingdoms lamellar armor, pauldrons, cloak & tiger-head belt (汉末甲胄)
    // Flowing rear war cloak
    const cloak = setting.palette === "pine" ? "#1d4a3a"
      : setting.palette === "silver" ? "#45586b"
      : (setting.palette === "obsidian" || setting.palette === "crimson") ? "#8c2f27" : "#44374a";
    rect(cloak, 10, 28, 3, 15);
    rect(cloak, 30, 28, 3, 15);
    // Iron-shod war boots & greaves
    stamp(14, 39, [
      ".xxxx...xxxxx.",
      ".xmqmx..xmqmx.",
      ".xmmmx..xmmmx.",
      ".xqqqx..xqqqx.",
      ".xbbbx..xbbbx.",
      "xxbbbx..xbbbbx",
      "xbbbxx..xxbbbx",
      "xxxxxx..xxxxxx",
    ]);
    // Pauldrons, lamellar scale chestplate, tiger-head buckle & tassets
    stamp(10, 24, [
      "........xxxxxxx.......",
      "......xxpppppppxx.....",
      "...xxggccwppwccggxx...",
      "..xgttcccmwacmcccggx..",
      ".xgttcccmvmcmvmccctgx.",
      ".xggccccqmqcqmqcccggx.",
      "xcttcx.xmvmamvmx.xctcx",
      "xcttcx.xqqqaqqqx.xctcx",
      "xgttcx.xmvmamvmx.xctgx",
      "xpppx..xgggggggx..xppx",
      ".xpsx..xgggrgggx..xpsx",
      "..xx...xcqmcqmccx..xx.",
      "......xcqmccqmcxcx....",
      "......xctmccqmcxtx....",
      "......xggcccccccgx....",
      ".......xxxxxxxxxx.....",
    ]);
  } else if (outfit === "han-lady") {
    // Authentic Hanfu Ruqun: silk shawl (披帛), crossed collar, high waist sash & flowing pleated skirt
    // Soft draped silk shawl curving behind elbows
    stamp(10, 29, [
      "..ww................ww..",
      ".w....................w.",
      ".w....................w.",
      "w......................w",
      "w......................w",
      "w......................w",
      ".w....................w.",
      ".w....................w.",
      "..w..................w..",
    ]);
    // Delicate embroidered slippers meeting the skirt hem cleanly with zero gap
    stamp(16, 43, [
      ".xxx....xxx.",
      ".xrx....xrx.",
      "xxxxx..xxxxx",
    ]);
    stamp(11, 24, [
      ".......xxxxxxx......",
      ".....xxpppppppxx....",
      "....xctwppppwaccx...",
      "...xcttcwppwacctcx..",
      "..xcttcccwaacccctcx.",
      "..xcttccccwacccctcx.",
      ".xcttc.xcaaaac.xctcx",
      ".xattc.xaaagaa.xctax",
      ".xpppx.xctaaac.xpppx",
      "..xpsx.xcttacc.xpsx.",
      "...xx.xcttccacccx...",
      "......xcttccacccx...",
      ".....xcttcccaccccx..",
      ".....xcttccqaccccx..",
      "....xcttcccqacccccx.",
      "....xcttcccqacccccx.",
      "....xctccccqccccccx.",
      "....xctccccqccccccx.",
      "....xctcaaaqaaacccx.",
      "....xxxxxxxxxxxxxxx.",
    ]);
  } else {
    // Original Western & modern costumes (preserved cleanly for non-historical-Chinese works)
    stamp(14, 39, [
      ".xxxx...xxxxx.", ".xdkkx..xdkkx.", ".xkkkx..xkkkx.", ".xdkkx..xdkkx.",
      ".xbbbx..xbbbx.", "xxbbbx..xbbbbx", "xbbbxx..xxbbbx", "xxxxxx..xxxxxx",
    ]);
    stamp(11, 24, [
      ".......xxxxxxx......", ".....xxpppppppxx....", "...xxctwppppwtccxx..", "..xctttcwppwcttcccx.",
      ".xctttcccwactccctccx", ".xcttcccccactcccctcx", "xcttccctccactcccctcx", "xctcc.xcccactcc.xccx",
      "xctcc.xcccactcc.xccx", "xctcx.xcccactcc.xccx", "xpppx.xcccactcc.xppx", ".xpsx.xcccactcc.xpsx",
      "..xx..xccaaccct..xx.", ".....xctccaccctcx...", ".....xctcccccctcx...", ".....xctcccccccx....",
      ".....xxcccccccxx....", ".......xxxxxxx......",
    ]);
    if (outfit === "scholar") {
      rect(cloth, 17, 30, 12, 13); rect(light, 17, 30, 2, 12);
      for (const y of [29, 32, 35]) rect(accent, 25, y, 2, 1);
    } else if (outfit === "coat" || outfit === "linen") {
      stamp(15, 37, [".xcttttaaaccccx.", ".xccccccttccccx.", "xctcccccttcccccx", "xcttcccccttccccx", "xxctcccccttcccxx", ".xxxxxxxxxxxxxx."]);
    } else if (outfit === "apron") {
      stamp(17, 29, ["..a...a..", "..aaaaa..", "..aaaaa..", ".aaaaaaa.", ".aaaggaa.", ".aaaaaaa.", "aaaaaaaaa", "aaaaaaaaa"]);
    } else if (outfit === "cotton") {
      stamp(18, 27, [".tttt..", ".ccct..", "....ax.", "....cx.", "....ax.", "....cx.", "....ax."]);
    } else if (["rider", "flight", "miner"].includes(outfit)) {
      rect(accent, 16, 36, 14, 2); stamp(24, 27, ["xxxx", "xwwx", "xatx", "xxxx"]);
    } else {
      stamp(18, 28, ["w...aw", ".w.aw.", ".cwac.", "..ca..", "..xa.."]);
      rect(accent, 26, 32, 3, 1);
    }
  }

  // Head & facial features: refined East Asian narrow dark eyes vs Western eyes
  const eyeRows = eastAsian
    ? (gender === "female" || outfit === "han-lady"
      ? [".xhppphppphhpshx", ".xpppxxpppxxpsx.", ".xsppppfpppppsx.", ".xspzppppppzpsx."]
      : [".xhpphhppphhpshx", ".xpppxxpppxxpsx.", ".xsppsppppspppx.", ".xsppppppfpppsx."])
    : [".xhpphhppphhpshx", ".xpppxwpppxwpsx.", ".xsppxppppxpppx.", ".xsppppppfpppsx."];

  stamp(14, 9, [
    ".....xxxxxxx....",
    "...xxhhhllhhxx..",
    "..xhlllhhhhllhx.",
    ".xhllhhhhhhhhlhx",
    ".xlhhhhxxhxxhhxx",
    "xhhxxppffpppxhhx",
    "xhhxppffffppphhx",
    "xhhppppfffpppshx",
    ...eyeRows,
    "..xsppppsspppsx.",
    ...jawlines[isYeWenjie || gender === "female" ? 0 : (key >>> 16) % jawlines.length],
  ]);

  // Scholarly & martial beards for mature male characters (clean mustache + chin beard)
  if (beard === "long") {
    stamp(17, 22, [
      "..hh..hh..",
      ".h......h.",
      "..hhllhh..",
      "..hhllhh..",
      "...hllh...",
      "...hlhh...",
      "...hhh....",
      "....hh....",
      "....h.....",
    ]);
  } else if (beard === "goatee") {
    stamp(18, 22, [
      ".hh..hh.",
      "........",
      "..hhhh..",
      "...hl...",
      "...hh...",
      "....h...",
    ]);
  } else if (beard === "full") {
    stamp(16, 21, [
      ".h........h.",
      ".h.hh..hh.h.",
      ".hh......hh.",
      "..hhhhhhhh..",
      "..hhllllhh..",
      "...hhhhhh...",
      "....hhhh....",
      ".....hh.....",
    ]);
  }

  // Headwear & hairstyles
  switch (hair) {
    case "kerchief":
      // Zhuge Liang / Han scholar lunjin (纶巾 / 儒巾)
      stamp(11, 3, [
        "......xxxxxxx.....",
        ".....xhdldddhx....",
        "....xhddlddddhx...",
        "....xhdddddddhx...",
        "...xxhdddddddhxx..",
        "...xhhddgwgddhhx..",
        "..xhhxdddddddxhx..",
        ".xhh..xxxxxxx.....",
        "xhh...............",
        "xh................",
      ]);
      break;
    case "coronet": {
      // Han/Jin gold topknot coronet with trailing silk ribbons (汉晋束发金冠 / 进贤冠)
      const isDarkCoronet = setting.palette === "indigo";
      const cPrev = colors.g;
      if (isDarkCoronet) colors.g = "#8ca1b8";
      stamp(11, 4, [
        "........xxxx......",
        ".......xggggx.....",
        "......xgghhggx....",
        ".....xxggagggxx...",
        "....xhhgggggghhx..",
        "...xhh.xxxxxx.....",
        "..xhh.............",
        ".xh...............",
      ]);
      colors.g = cPrev;
      break;
    }
    case "war-helm": {
      // Han / Three Kingdoms iron helmet with crimson tassel plume (兜鍪 / 红缨铁盔)
      const isSilver = setting.palette === "silver";
      const isDark = setting.palette === "obsidian";
      const mPrev = colors.m, vPrev = colors.v;
      if (isSilver) { colors.m = "#b8c6ce"; colors.v = "#eef5f8"; }
      else if (isDark) { colors.m = "#3b414d"; colors.v = "#6d7584"; }
      stamp(12, 1, [
        "........rr........",
        ".......rrrr.......",
        ".......rrrr.......",
        "......xxggxx......",
        "....xxmvvvmmxx....",
        "...xmvvvmmmmmmx...",
        "..xmvvmmmmmmmmmx..",
        "..xmmggggggggmmx..",
        ".xmxmmggggggmmxmx.",
        ".xmx..........xmx.",
        ".xmx..........xmx.",
      ]);
      colors.m = mPrev; colors.v = vPrev;
      break;
    }
    case "imperial-crown":
      // Black lacquer & gold Han imperial crown with hanging jade pearls (玄黑鎏金冠冕)
      stamp(12, 3, [
        "xxxxxxxxxxxxxxxxxxxx",
        "xggggggggggggggggggx",
        "xddddddddddddddddddx",
        ".w..xxggggggggxx..w.",
        ".w...xddgddgddx...w.",
        ".....xggggggggx.....",
        ".....xxxxxxxxxx.....",
      ]);
      break;
    case "feather-crown":
      // Lu Bu purple-gold coronet with twin arching pheasant-tail plumes (紫金冠 + 双雉鸡翎)
      stamp(5, 0, [
        "..gg............................gg..",
        ".grgg..........................ggrg.",
        "gr..gg........................gg..rg",
        ".....gg.......xxggggxx.......gg.....",
        "......gg.....xgdaggadgx.....gg......",
        ".......gg...xgdggggggdgx...gg.......",
        "........g..xxggggggggggxx..g........",
        "............xxxxxxxxxxxx............",
      ]);
      break;
    case "green-wrap":
      // Guan Yu emerald martial headscarf with gold brow seal (青绿武巾)
      stamp(11, 6, [
        "......xxxxxxxx....",
        "....xxeyyyeeeexx..",
        "...xeyyeeeeeeeex..",
        "..xeyeeeeggeeeeex.",
        ".xeexeeeeeeeeeexx.",
        ".xee..............",
        "xee...............",
        "xe................",
      ]);
      break;
    case "bun":
      // Ancient Chinese lady cloud-bun hairdo with gold hairpin & dangling pearl buyao (云髻金钗步摇)
      stamp(13, 4, [
        "......xxxxxx......",
        "....xxhlllhhxx....",
        "...xhllhhhhhhx....",
        "...xhhhhggghhhg...",
        "..xhhhggggghhhgr..",
        ".xhh..xxxxxx..hhx.",
        ".xh............hx.",
        "xhh............hhx",
        "xh..............hx",
        "xh..............hx",
      ]);
      break;
    case "circlet":
      stamp(14, 13, [".gggaagagaaaggg.", ".aaagagagagaaaa."]);
      break;
    case "pointed-hat":
      stamp(12, 2, [
        ".........dd.......", "........ddl.......", ".......ddlld......", "......ddlldd......",
        ".....ddlldddd.....", "....ddlldddddd....", "...dddddddddddd...", "..lllllllllllddd..",
        "dddddddddddddddddd",
      ]);
      break;
    case "knot":
      stamp(18, 5, ["...xxxxx....", "..xhlhlhx...", "..xhllhhx...", "..xhhhhhx...", "xxaaagaagxxx"]);
      break;
    case "cap":
    case "court-cap":
      stamp(13, 6, [
        "......xxxxx......", "....xxdddddxx....", "...xdddddddldx...", "..xdddddddddddx..",
        ".xxddddakddddxx..", "xxxxxxxxxxxxxxxxx",
      ]);
      break;
    case "crown":
      stamp(15, 6, ["g...g...g..g.", "ag.gag.gagag.", "gaaaagaaaagg.", ".agaaaaaaag.."]);
      break;
    case "wrap":
      stamp(14, 8, [
        "...tttttttt...", "..tttccctttt..", ".ttcccccccatt.", "ttaaaaaaaatt..",
        "tt..........t.", "t...........tt",
      ]);
      break;
    case "helmet":
      stamp(12, 6, [
        "......ggggg......", "....gaaaaaaag....", "...gaaaawwwaag...", "..gaaaaawwwaaag..",
        ".ggggggggggggggg.", "gggaaaaaaaaaggggg",
      ]);
      break;
    case "braid":
      stamp(13, 14, ["hlh", "hhl", ".hh", ".hl", ".lh", ".hh", ".lh", ".hl", ".ah", "..h"]);
      break;
    case "waves":
      stamp(13, 10, [
        "..hhlhhlhhlhh..", ".hllhllhhlhhlh.", "hh.hh..hh..hhlh", "hl..........hlh", ".h...........hh",
      ]);
      break;
    case "shaved":
      stamp(16, 11, ["..sssssssss..", ".sppppppppps.", "sppfffffpppps", "ppfffffffpppp", "pppfffffppppp"]);
      break;
    case "part":
      stamp(17, 11, ["..lllhhhhhh", "lllhhh.hhhh", "lhhhh...hhh"]);
      break;
  }

  if (isYeWenjie) {
    // Red Coast portrait: side-parted black hair, tied braids and a work jacket.
    colors.h = "#292931"; colors.l = "#48434a";
    stamp(14, 9, [
      ".....hhhhhhh....", "...hhhlllhlhhh..", "..hhlllhhhhhhhh.", ".hhllhhh.hhhhhhh",
      ".hllhhh...hhhlhh", ".hlhhh.....hhhh.", "hhhhh.......hhhh", "hhh..........hhh",
    ]);
    for (const bx of [14, 28]) stamp(bx, 19, ["hlh", "hhl", ".hh", ".lh", "hlh", "hhl", ".hh", ".aa", "..h"]);
    stamp(19, 28, ["tw..wt", ".twwt.", "..cc..", "..ca..", "..cc..", "..ca.."]);
    stamp(30, 32, [".xxxxxx", "xwwwwwx", "xbggggx", "xbwwggx", "xbggggx", "xwwwwwx", ".xxxxx."]);
  }

  // Character props & authentic Three Kingdoms weapons
  switch (prop) {
    case "fan":
      stamp(28, 25, [
        "......ww.w.", "...ww.wwww.", "..wwwwwwwg.", "..wwwwwwgg.", ".wwwwwwgg..",
        "..wwwwgg...", "...wwgg....", "....gg.....", "...gg......", "..gg.......",
      ]);
      break;
    case "spear":
      // Tall war spear / Zhang Fei serpent spear (长枪 / 丈八蛇矛)
      rect("#5f4534", 35, 13, 2, 34);
      rect("#8b674c", 35, 13, 1, 34);
      if (signature.serpentSpear) {
        stamp(33, 3, [
          "...v..",
          "..vv..",
          "...mv.",
          "..vm..",
          "...mv.",
          "..vm..",
          "...mv.",
          "..gg..",
          ".rrrr.",
          ".rr.rr",
        ]);
      } else {
        stamp(33, 3, [
          "...v..",
          "..vvv.",
          "..vmv.",
          "..vmv.",
          "..vmv.",
          "...m..",
          "..ggg.",
          ".rrrr.",
          ".rr.r.",
        ]);
      }
      break;
    case "glaive":
      // Crescent dragon glaive / Lu Bu halberd (青龙偃月刀 / 方天画戟)
      if (signature.halberd) {
        rect("#5b4332", 38, 15, 2, 32);
        rect("#8c684c", 38, 15, 1, 32);
        stamp(33, 5, [
          ".....v.....",
          "....vvv....",
          ".v..vmv..v.",
          "vvm.vmv.mvv",
          ".vmmgmgmmv.",
          "..v.ggg.v..",
          "....rrr....",
          "...rr.rr...",
        ]);
      } else {
        rect("#5b4332", 35, 14, 2, 33);
        rect("#8c684c", 35, 14, 1, 33);
        stamp(32, 4, [
          "....vvv..",
          "...vvvvv.",
          "..vmmmvvv",
          "..vmmmvv.",
          "...vmmvv.",
          "...vmvv..",
          "...ggg...",
          "..rrrr...",
          "..rr.r...",
        ]);
      }
      break;
    case "scroll":
      // Rolled bamboo / silk scroll (竹简 / 兵书)
      stamp(29, 29, [
        "..bbbbbb..",
        ".bwwwwwwb.",
        ".bwkwwkwb.",
        ".bwwwwwwb.",
        ".bwkwwkwb.",
        ".bwwwwwwb.",
        ".gbbbbbbg.",
      ]);
      break;
    case "banner":
      // War command pennant (令旗)
      rect("#5c4433", 34, 8, 2, 39);
      rect("#e0b458", 34, 7, 2, 2);
      stamp(36, 9, [
        "rrrrrr..",
        "rggggrrr",
        "rgrrgrrr",
        "rggggrr.",
        "rrrrr...",
        "rrr.....",
      ]);
      break;
    case "staff":
      rect("#775239", 32, 15, 2, 30); rect("#e4b85e", 32, 15, 2, 4); rect("#e4b85e", 32, 41, 2, 4);
      break;
    case "flute":
      rect("#d3a15c", 29, 32, 12, 2); rect("#6d5848", 35, 32, 1, 1);
      break;
    case "ladle":
      stamp(31, 24, ["..wwww", "..wkkw", "...kk.", ".kk...", ".k....", "k....."]);
      break;
    case "book":
      stamp(29, 32, [".xxxxxx.", "xbwwwwgx", "xbgggggx", "xbwwbggx", "xbggbggx", "xbgggggx", "xwwwwwgx", ".xxxxxx."]);
      break;
    case "lamp":
      rect("#44352b", 33, 27, 2, 5); stamp(30, 31, ["..xxx..", ".xgagx.", "xwwaawx", "xwaagax", ".xgagx.", "..xxx.."]);
      break;
    case "pole":
    case "hoe":
      rect("#71533d", 32, 20, 2, 25); if (prop === "hoe") stamp(32, 19, [".xxxxx", "ggkkkx", "....kx"]);
      break;
    case "case":
    case "parcel":
      stamp(29, 31, ["..xxxx..", ".x....x.", "xggggggx", "xbbaabbx", "xbbaabbx", "xggggggx", "xxxxxxxx"]);
      break;
    case "tool":
      stamp(30, 25, ["k..k", "w..k", "kwwk", ".kk.", ".kk.", ".kk.", ".dx.", ".dx."]);
      break;
    case "sword":
      stamp(30, 22, [
        ".........v", "........vm", ".......vm.", "......vm..", ".....vm...",
        "....vm....", ".g.vm.....", "..gg......", "..bg......", ".bb.g.....",
      ]);
      break;
    case "meter":
      stamp(29, 30, [".xxxxx.", "xwtttax", "xttttax", "xgggaax", "xxxxxxx"]);
      break;
    case "lute":
      stamp(29, 23, [
        "......gg", "......gg", ".....gg.", ".....gg.", "....gg..", "...ggg..",
        "..gaag..", ".gaaggg.", "gaaaxag.", "gagaagg.", ".ggggg..",
      ]);
      break;
  }
  return canvas;
}

export { talentsFor } from "./talents.mjs";
