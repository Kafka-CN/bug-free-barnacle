// Dynamic Rotating Theme Market Shelf, Daily Gifts & Level Chest Rewards
// for 「拾卷 · 三国演义 · 五千万分之一」.

import { clamp, hashString, randomFor } from "./world-data.mjs";

export const SHELF_REFRESH_MS = 30 * 60 * 1000; // 30 minutes
export const SHELF_REROLL_PRICE = 20;
export const DAILY_GIFT_LIMIT = 3;

const PACK_TITLES = {
  sg_all: "群雄卷",
  sg_shu: "蜀汉卷",
  sg_wei: "曹魏卷",
  sg_wu: "东吴卷",
};

const FACTION_PACKS = ["sg_shu", "sg_wei", "sg_wu"];

function makeProduct({
  id,
  title,
  name,
  cover,
  code,
  tag,
  subtitle,
  desc,
  price,
  packId = "sg_all",
  shelfTier = "normal",
  shelfGroup = "attr",
  edition = "cn",
  cardsPerPack = 5,
  rarityKeys = null,
  filter = {},
}) {
  const frozenFilter = Object.freeze({ ...filter });
  const resolvedTitle = title || String(name || "").replace(/包$/, "");
  const resolvedSubtitle = subtitle || tag || cover || "";
  return Object.freeze({
    id,
    title: resolvedTitle,
    name,
    cover,
    code: code || "TM0",
    tag,
    subtitle: resolvedSubtitle,
    desc,
    price,
    packId,
    shelfTier,
    shelfGroup,
    edition,
    cardsPerPack,
    ...(Array.isArray(rarityKeys) ? { rarityKeys: Object.freeze([...rarityKeys]) } : {}),
    filter: frozenFilter,
    // Also expose filter keys at top-level for zero-friction wiring with openBoosterPack
    ...frozenFilter,
  });
}

export const THEME_MARKET_POOL = Object.freeze([
  // --- Attribute / Trait Themed (normal) ---
  makeProduct({
    id: "theme_warrior",
    title: "天下猛将",
    name: "天下猛将包",
    cover: "沙场点兵",
    code: "TM1",
    tag: "武勇 ≥ 85",
    desc: "每张皆为武勇 85 以上的乱世豪杰与沙场锐士",
    price: 40,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "attr",
    edition: "history",
    filter: { minAttr: [2, 85] },
  }),
  makeProduct({
    id: "theme_scholar",
    title: "乱世谋臣",
    name: "乱世谋臣包",
    cover: "帷幄筹谋",
    code: "TM2",
    tag: "才智 ≥ 85",
    desc: "汇聚才智 85 以上的经学名士、军师与巧匠智者",
    price: 40,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "attr",
    edition: "fantasy",
    filter: { minAttr: [1, 85] },
  }),
  makeProduct({
    id: "theme_beauty",
    title: "汉末佳人",
    name: "汉末佳人包",
    cover: "洛神惊鸿",
    code: "TM3",
    tag: "红颜 · 风仪 ≥ 75",
    desc: "全卷收录风仪出众的汉末三国女子切片",
    price: 40,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "attr",
    edition: "history",
    rarityKeys: ["N", "R", "SR", "SSR"],
    filter: { female: true, minAttr: [4, 75] },
  }),
  makeProduct({
    id: "theme_lucky",
    title: "天命气运",
    name: "天命气运包",
    cover: "星辰眷顾",
    code: "TM4",
    tag: "气运 ≥ 85",
    desc: "皆为乱世逢凶化吉、气运 85 以上的天选之人",
    price: 42,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "attr",
    edition: "cn",
    filter: { minAttr: [5, 85] },
  }),
  makeProduct({
    id: "theme_body",
    title: "铁骨铜躯",
    name: "铁骨铜躯包",
    cover: "虎背熊腰",
    code: "TM5",
    tag: "体魄 ≥ 85",
    desc: "聚焦体魄 85 以上的长寿健硕之躯与健卒力士",
    price: 38,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "attr",
    edition: "cn",
    filter: { minAttr: [0, 85] },
  }),
  makeProduct({
    id: "theme_child",
    title: "神童幼才",
    name: "神童幼才包",
    cover: "总角初露",
    code: "TM6",
    tag: "3–14 岁",
    desc: "定格 3 至 14 岁汉末少年与神童的鲜活人生切片",
    price: 35,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "attr",
    edition: "foreign",
    filter: { ageMonthsRange: [36, 168] },
  }),
  makeProduct({
    id: "theme_elder",
    title: "古稀寿星",
    name: "古稀寿星包",
    cover: "鹤发苍松",
    code: "TM7",
    tag: "65 岁以上",
    desc: "穿越乱世活至 65 岁以上的高寿长者与百岁传奇",
    price: 45,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "attr",
    edition: "cn",
    filter: { ageMonthsRange: [780, 1400] },
  }),

  // --- Era Themed (normal) ---
  makeProduct({
    id: "theme_chibi",
    title: "赤壁风云",
    name: "赤壁风云包",
    cover: "赤壁烽烟",
    code: "ER1",
    tag: "207–210 年",
    desc: "限定建安十二至十五年 · 赤壁前后人物与高概率演义名将",
    price: 40,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "era",
    edition: "history",
    filter: { yearRange: [207, 210], famousBoost: 2.5 },
  }),
  makeProduct({
    id: "theme_taoyuan",
    title: "黄巾初起",
    name: "黄巾初起包",
    cover: "桃园烽火",
    code: "ER2",
    tag: "184–195 年",
    desc: "限定中平元年至兴平二年 · 汉末初乱风云人物切片",
    price: 40,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "era",
    edition: "cn",
    filter: { yearRange: [184, 195], famousBoost: 2.5 },
  }),
  makeProduct({
    id: "theme_wuzhang",
    title: "北伐秋风",
    name: "北伐秋风包",
    cover: "五丈星夜",
    code: "ER3",
    tag: "227–263 年",
    desc: "限定建兴五年至景耀六年 · 三国后期名局切片",
    price: 40,
    packId: "sg_all",
    shelfTier: "normal",
    shelfGroup: "era",
    edition: "fantasy",
    filter: { yearRange: [227, 263], famousBoost: 2.5 },
  }),

  // --- Region Themed (normal) ---
  makeProduct({
    id: "theme_nanzhong",
    title: "南中秘境",
    name: "南中秘境包",
    cover: "七纵南蛮",
    code: "RG1",
    tag: "南中 · 益州",
    desc: "深入巴蜀山道与西南秘境 · 收录南中与益州人物切片",
    price: 40,
    packId: "sg_shu",
    shelfTier: "normal",
    shelfGroup: "region",
    edition: "history",
    filter: { provinces: ["南中", "益州"] },
  }),
  makeProduct({
    id: "theme_steppe",
    title: "塞北铁骑",
    name: "塞北铁骑包",
    cover: "大漠秋风",
    code: "RG2",
    tag: "边塞四州",
    desc: "凉州、并州、幽州与塞北诸部的边塞健儿与铁骑风骨",
    price: 40,
    packId: "sg_wei",
    shelfTier: "normal",
    shelfGroup: "region",
    edition: "fantasy",
    filter: { provinces: ["凉州", "并州", "幽州", "塞北"] },
  }),
  makeProduct({
    id: "theme_jiangnan",
    title: "江东水乡",
    name: "江东水乡包",
    cover: "烟雨江南",
    code: "RG3",
    tag: "扬荆交三州",
    desc: "长江中下游与岭南水乡的艄公、名士与江东俊彦",
    price: 40,
    packId: "sg_wu",
    shelfTier: "normal",
    shelfGroup: "region",
    edition: "foreign",
    filter: { provinces: ["扬州", "荆州", "交州"] },
  }),

  // --- High-Tier Rare / Gold Shelf ---
  makeProduct({
    id: "theme_rare_blue",
    title: "百里挑一",
    name: "百里挑一蓝包",
    cover: "蔚蓝精粹",
    code: "RB1",
    tag: "保底全 R 起",
    desc: "摒除凡常 N 卡 · 全 5 张保底 R 稀有度起，惊喜翻倍",
    price: 85,
    packId: "sg_all",
    shelfTier: "blue",
    shelfGroup: "blue",
    edition: "blue",
    rarityKeys: ["R", "SR", "SSR", "UR"],
    filter: { minTier: 1 },
  }),
  makeProduct({
    id: "theme_sr_violet",
    title: "万里挑一",
    name: "万里挑一紫包",
    cover: "紫气东来",
    code: "RV1",
    tag: "保底全 SR 起",
    desc: "全 5 张 SR 起步 · 兼收演义名将与凡人中的绝世奇才",
    price: 130,
    packId: "sg_all",
    shelfTier: "blue",
    shelfGroup: "blue",
    edition: "blue",
    rarityKeys: ["SR", "SSR", "UR"],
    filter: { rareOnly: true },
  }),
  makeProduct({
    id: "theme_gold_heroes",
    title: "黄金演义",
    name: "黄金演义包",
    cover: "群英列传",
    code: "GD1",
    tag: "5 张演义名将",
    desc: "必出 5 张《三国演义》登场名将切片 · 高概率 SSR / UR",
    price: 170,
    packId: "sg_all",
    shelfTier: "gold",
    shelfGroup: "gold",
    edition: "gold",
    rarityKeys: ["SR", "SSR", "UR"],
    filter: { rareOnly: true, famousOnly: true },
  }),
]);

export const FREE_HERO_PACK = makeProduct({
  id: "free_hero",
  title: "演义名将",
  name: "演义名将包",
  cover: "群英点将",
  code: "HR1",
  tag: "必出演义 · SR起",
  subtitle: "必出演义 · SR起",
  desc: "演义名将特赠包 · 必出 5 张《三国演义》登场人物切片，SR 起步",
  price: 0,
  packId: "sg_all",
  shelfTier: "gold",
  shelfGroup: "special",
  edition: "gold",
  cardsPerPack: 5,
  rarityKeys: ["SR", "SSR", "UR"],
  filter: { rareOnly: true, famousOnly: true },
});

export const MARKET_PRODUCT_BY_ID = new Map(THEME_MARKET_POOL.map((p) => [p.id, p]));

export function getMarketProduct(id) {
  if (id === FREE_HERO_PACK.id) return FREE_HERO_PACK;
  return MARKET_PRODUCT_BY_ID.get(id) || null;
}

function resolveSeedRng(seed) {
  if (typeof seed === "number" && Number.isFinite(seed)) {
    return randomFor(Math.trunc(seed), 0x4a81f21d);
  }
  const text = String(seed);
  return randomFor(hashString(text), hashString(text + ":shelf") ^ 0x4a81f21d);
}

function sampleUnique(pool, count, rng, excludeSet) {
  const fresh = pool.filter((item) => !excludeSet.has(item.id));
  const stale = pool.filter((item) => excludeSet.has(item.id));

  const shuffle = (arr) => {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const ordered = [...shuffle(fresh), ...shuffle(stale)];
  return ordered.slice(0, Math.min(count, ordered.length));
}

// Generate a balanced 6-item rotating market shelf:
// 2 attribute/trait themes + 1 era theme + 1 region theme + 1 blue/violet rare pack + 1 gold hero pack.
export function generateMarketShelf(nowMs = Date.now(), { seed = null, excludeIds = [] } = {}) {
  const safeNow = Number.isFinite(Number(nowMs)) ? Math.floor(Number(nowMs)) : Date.now();
  const resolvedSeed = seed !== null && seed !== undefined
    ? seed
    : `shelf-${Math.floor(safeNow / SHELF_REFRESH_MS)}-${Math.floor(Math.random() * 1e9)}`;
  const rng = resolveSeedRng(resolvedSeed);
  const excludeSet = new Set(Array.isArray(excludeIds) ? excludeIds : []);

  const attrPool = THEME_MARKET_POOL.filter((p) => p.shelfGroup === "attr");
  const eraPool = THEME_MARKET_POOL.filter((p) => p.shelfGroup === "era");
  const regionPool = THEME_MARKET_POOL.filter((p) => p.shelfGroup === "region");
  const bluePool = THEME_MARKET_POOL.filter((p) => p.shelfGroup === "blue");
  const goldPool = THEME_MARKET_POOL.filter((p) => p.shelfGroup === "gold");

  const picked = [
    ...sampleUnique(attrPool, 2, rng, excludeSet),
    ...sampleUnique(eraPool, 1, rng, excludeSet),
    ...sampleUnique(regionPool, 1, rng, excludeSet),
    ...sampleUnique(bluePool, 1, rng, excludeSet),
    ...sampleUnique(goldPool, 1, rng, excludeSet),
  ];

  return {
    seed: resolvedSeed,
    generatedAt: safeNow,
    expiresAt: safeNow + SHELF_REFRESH_MS,
    productIds: picked.map((p) => p.id),
    boughtIds: [],
  };
}

export function resolveMarketProducts(shelf) {
  if (!shelf || !Array.isArray(shelf.productIds)) return [];
  const boughtSet = new Set(Array.isArray(shelf.boughtIds) ? shelf.boughtIds : []);
  const out = [];
  for (const id of shelf.productIds) {
    const product = MARKET_PRODUCT_BY_ID.get(id);
    if (!product) continue;
    out.push({
      ...product,
      isSold: boughtSet.has(id),
    });
  }
  return out;
}

export function getLocalDayKey(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatBundleSummary({ coins = 0, packId = null, packCount = 0, bonusPackId = null, bonusPackCount = 0, chests = 0 }) {
  const parts = [];
  if (chests > 0) parts.push(`藏书宝箱 ×${chests}`);
  if (packCount > 0 && packId) parts.push(`${PACK_TITLES[packId] || "群雄卷"} ×${packCount}`);
  if (bonusPackCount > 0 && bonusPackId) parts.push(`${PACK_TITLES[bonusPackId] || "群雄卷"} ×${bonusPackCount}`);
  if (coins > 0) parts.push(`+${coins} 卷钱`);
  return parts.join(" · ");
}

// Deterministic per-day, per-slot daily gift reward (giftIndex: 0, 1, 2).
export function rollDailyGift(dayKey, giftIndex, level = 1) {
  const safeDay = String(dayKey || getLocalDayKey());
  const slot = clamp(Math.floor(Number(giftIndex) || 0), 0, DAILY_GIFT_LIMIT - 1);
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  const levelBonus = Math.min(30, Math.floor((safeLevel - 1) / 3) * 3);
  const rng = randomFor(hashString(`${safeDay}:daily:${slot}`), 0x61f7a321);

  if (slot === 0) {
    const coins = 30 + levelBonus;
    const packId = "sg_all";
    const packCount = 2;
    const chests = 0;
    const summaryText = formatBundleSummary({ coins, packId, packCount, chests });
    return {
      slot,
      title: "晨间赠礼",
      desc: summaryText,
      summaryText,
      coins,
      packId,
      packCount,
      chests,
      bonusProductId: null,
    };
  }

  if (slot === 1) {
    const packId = FACTION_PACKS[Math.floor(rng() * FACTION_PACKS.length)];
    const packCount = 2;
    const coins = 40 + levelBonus;
    const chests = 0;
    const summaryText = formatBundleSummary({ coins, packId, packCount, chests });
    return {
      slot,
      title: "州郡礼匣",
      desc: summaryText,
      summaryText,
      coins,
      packId,
      packCount,
      chests,
      bonusProductId: null,
    };
  }

  // Slot 2 (3rd daily gift): generous chest + packs + coins!
  const grantChest = rng() < 0.75;
  const packId = grantChest ? "sg_all" : FACTION_PACKS[Math.floor(rng() * FACTION_PACKS.length)];
  const packCount = grantChest ? 2 : 3;
  const chests = grantChest ? 1 : 0;
  const coins = 50 + levelBonus;
  const summaryText = formatBundleSummary({ coins, packId, packCount, chests });
  return {
    slot,
    title: grantChest ? "藏书秘匣" : "日暮厚礼",
    desc: summaryText,
    summaryText,
    coins,
    packId,
    packCount,
    chests,
    bonusProductId: null,
  };
}

// Rewarding surprise bundle when opening a Level Chest (scales gracefully with level).
export function rollChestReward(level = 1, rng = Math.random) {
  const safeLevel = Math.max(1, Math.floor(Number(level) || 1));
  const rand = typeof rng === "function" ? rng : Math.random;
  const lvBonus = Math.min(60, Math.floor((safeLevel - 1) * 2.5));
  const factionPack = FACTION_PACKS[Math.floor(rand() * FACTION_PACKS.length)];
  const roll = rand();

  let title, coins, packId, packCount, bonusPackId, bonusPackCount;

  if (roll < 0.16) {
    // Golden Jackpot Chest (~16%)
    title = "鎏金御赐宝匣";
    coins = 110 + lvBonus + Math.floor(rand() * 35);
    packId = "sg_all";
    packCount = 3;
    bonusPackId = factionPack;
    bonusPackCount = 3;
  } else if (roll < 0.52) {
    // Faction Bounty Chest (~36%)
    title = `${PACK_TITLES[factionPack]}锦匣`;
    coins = 60 + lvBonus + Math.floor(rand() * 25);
    packId = factionPack;
    packCount = 3;
    bonusPackId = "sg_all";
    bonusPackCount = 1;
  } else {
    // Classic Lacquer Book Chest (~48%)
    title = "朱漆藏书宝箱";
    coins = 50 + lvBonus + Math.floor(rand() * 25);
    packId = "sg_all";
    packCount = 2;
    bonusPackId = factionPack;
    bonusPackCount = 2;
  }

  const summaryText = formatBundleSummary({ coins, packId, packCount, bonusPackId, bonusPackCount });
  return {
    title,
    coins,
    packId,
    packCount,
    bonusPackId,
    bonusPackCount,
    summaryText,
  };
}
