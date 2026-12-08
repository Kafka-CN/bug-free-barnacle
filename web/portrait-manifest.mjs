// Registry of bespoke pixel-art portraits for Three Kingdoms UR heroes.
// Supports both legacy hero IDs ("HIS-SG-004") and life-slice cards via `card.heroId`.

export const portraitManifest = {
  "HIS-SG-004": {
    src: "/web/art/portraits/HIS-SG-004-v2.png",
    label: "赤壁烽火 · 江东都督",
    motif: "embers",
    focalY: 0.25,
  },
  "HIS-SG-079": {
    src: "/web/art/portraits/HIS-SG-079.png",
    label: "桃园春色 · 仁德汉室",
    motif: "petals",
    focalY: 0.28,
  },
  "HIS-SG-001": { src: "/web/art/portraits/HIS-SG-001.png", label: "羽扇纶巾 · 隆中星火", motif: "lantern", focalY: 0.30 },
  "HIS-SG-002": { src: "/web/art/portraits/HIS-SG-002.png", label: "横槊赋诗 · 铜雀烽烟", motif: "embers", focalY: 0.30 },
  "HIS-SG-003": { src: "/web/art/portraits/HIS-SG-003.png", label: "青龙偃月 · 汉寿秋风", motif: "wind", focalY: 0.30 },
  "HIS-SG-009": { src: "/web/art/portraits/HIS-SG-009.png", label: "丈八蛇矛 · 长坂雷声", motif: "embers", focalY: 0.30 },
  "HIS-SG-190": { src: "/web/art/portraits/HIS-SG-190.png", label: "碧眼紫髯 · 坐断东南", motif: "water", focalY: 0.30 },
  "HIS-SG-342": { src: "/web/art/portraits/HIS-SG-342.png", label: "银甲白袍 · 长坂孤骑", motif: "wind", focalY: 0.30 },
  "HIS-SG-415": { src: "/web/art/portraits/HIS-SG-415.png", label: "方天画戟 · 虎牢赤焰", motif: "embers", focalY: 0.26 },
  "HIS-SG-539": { src: "/web/art/portraits/HIS-SG-539.png", label: "狼顾鹰视 · 五丈星夜", motif: "stars", focalY: 0.30 },
};

// Stage art is keyed by the curated chapter, shared by all ages in that stage.
const stagePortraits = {
  "HIS-SG-001": {
    36: ["longzhong", "petals"],
    38: ["three-visits", "lantern", [[0.62, 0.40, 0.25]]],
    49: ["east-wind", "wind"],
    63: ["governing-shu", "water", [[0.72, 0.74, 0.22]]],
    85: ["baidi-counsel", "lantern", [[0.91, 0.21, 0.22]]],
    104: ["wuzhang", "lantern", [[0.12, 0.25, 0.20], [0.18, 0.48, 0.21], [0.14, 0.67, 0.23]]],
  },
  "HIS-SG-002": {
    1: ["luoyang", "lantern", [[0.18, 0.21, 0.22]]],
    5: ["raise-army", "dust"],
    30: ["wuchao", "fire", [[0.050, 0.44, 0.09], [0.11, 0.41, 0.13], [0.17, 0.46, 0.08]]],
    48: ["short-song", "water", [[0.81, 0.73, 0.30]]],
    78: ["last-orders", "lantern", [[0.056, 0.80, 0.20]]],
  },
  "HIS-SG-003": {
    1: ["peach-oath", "petals"],
    5: ["warm-wine", "steam", [[0.73, 0.67, 0.18]]],
    27: ["thousand-li", "wind"],
    74: ["treatment", "rain", [[0.81, 0.51, 0.34]]],
    77: ["maicheng", "snow"],
  },
  "HIS-SG-004": {
    15: ["sun-ce", "water", [[0.79, 0.49, 0.34]]],
    49: ["red-cliffs", "fire-water", [[0.65, 0.66, 0.08], [0.73, 0.64, 0.11], [0.80, 0.65, 0.12], [0.88, 0.66, 0.10], [0.95, 0.66, 0.08]]],
    57: ["baqiu", "lantern", [[0.065, 0.49, 0.24]]],
  },
  "HIS-SG-009": {
    1: ["gather-volunteers", "petals"],
    42: ["changban-bridge", "dust"],
    81: ["langzhong", "fire", [[0.08, 0.49, 0.10]]],
  },
  "HIS-SG-079": {
    1: ["weaving", "dust"],
    37: ["refugees", "splash", [[0.49, 0.88, 0.33]]],
    73: ["chengdu", "lantern", [[0.28, 0.09, 0.20], [0.76, 0.09, 0.20]]],
    85: ["baidi-bequest", "lantern", [[0.95, 0.28, 0.20]]],
  },
  "HIS-SG-190": {
    29: ["inherit-wu", "water", [[0.76, 0.60, 0.40]]],
    44: ["split-table", "lantern", [[0.055, 0.13, 0.22], [0.96, 0.19, 0.18]]],
    98: ["wu-emperor", "water", [[0.77, 0.72, 0.39]]],
  },
  "HIS-SG-342": {
    7: ["pan-river", "splash", [[0.73, 0.85, 0.42]]],
    41: ["rescue-a-dou", "dust"],
    92: ["fengming", "dust"],
  },
  "HIS-SG-415": {
    5: ["hulao", "dust"],
    16: ["archery", "wind"],
    19: ["baimen", "rain"],
  },
  "HIS-SG-539": {
    39: ["wolf-glance", "rain"],
    103: ["shangfang", "rain"],
    107: ["gaoping", "snow"],
  },
};

export function getCustomPortrait(card) {
  if (!card) return null;
  const key = card.heroId || card.id;
  if (typeof key !== "string") return null;
  const stage = stagePortraits[key]?.[card.chapter];
  if (stage && card.sliceTitle) {
    const [slug, motif, anchors] = stage;
    return {
      src: `/web/art/portraits/stages/${key}-${slug}.png`,
      label: card.sliceTitle,
      motif,
      anchors,
      stage: true,
    };
  }
  return portraitManifest[key] ?? null;
}
