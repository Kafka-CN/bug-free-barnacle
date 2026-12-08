// Multi-tier Three Kingdoms Trophy & Achievement Engine
// Rewards both ordinary 50M mortal discoveries (making every N/R slice meaningful)
// and Romance of the Three Kingdoms hero milestones.

const PACK_TITLES = {
  sg_all: "群雄卷",
  sg_shu: "蜀汉卷",
  sg_wei: "曹魏卷",
  sg_wu: "东吴卷",
};

export const TROPHY_CATEGORIES = Object.freeze([
  { id: "collect", label: "收集" },
  { id: "life", label: "苍生奇遇" },
  { id: "talent", label: "天赋异禀" },
  { id: "sanguo", label: "演义风流" },
  { id: "play", label: "开包与互动" },
]);

function makeReward(coins = 0, packId = null, packCount = 0, chests = 0) {
  const reward = {
    coins: Math.max(0, Math.floor(coins)),
    packId: packCount > 0 ? (packId || "sg_all") : null,
    packCount: packCount > 0 ? Math.floor(packCount) : 0,
    chests: Math.max(0, Math.floor(chests)),
  };
  return Object.freeze({
    ...reward,
    summaryText: formatRewardSummary(reward),
  });
}

export function formatRewardSummary(reward) {
  if (!reward) return "";
  const parts = [];
  if (reward.coins > 0) parts.push(`+${reward.coins} 卷钱`);
  if (reward.packCount > 0 && reward.packId) {
    parts.push(`${PACK_TITLES[reward.packId] || "群雄卷"} ×${reward.packCount}`);
  }
  if (reward.chests > 0) parts.push(`藏书宝箱 ×${reward.chests}`);
  return parts.join(" · ");
}

export function formatTrophyDesc(trophy, target) {
  return String(trophy.descTemplate || "").replace(/\{n\}/g, String(target));
}

export const TROPHIES = Object.freeze([
  // --- Play & Pack Opening ---
  {
    id: "packs_opened",
    name: "初启竹简",
    category: "play",
    icon: "📜",
    descTemplate: "开启 {n} 包卡包",
    tiers: [
      { target: 1, reward: makeReward(25, "sg_all", 1, 0) },
      { target: 5, reward: makeReward(50, "sg_all", 2, 0) },
      { target: 20, reward: makeReward(100, "sg_shu", 3, 1) },
      { target: 50, reward: makeReward(220, "sg_all", 5, 2) },
    ],
  },
  // --- Collection ---
  {
    id: "slices_owned",
    name: "芸芸众生",
    category: "collect",
    icon: "👥",
    descTemplate: "收集 {n} 张不同人生切片",
    tiers: [
      { target: 5, reward: makeReward(20, "sg_all", 1, 0) },
      { target: 25, reward: makeReward(55, "sg_wei", 2, 0) },
      { target: 100, reward: makeReward(120, "sg_wu", 3, 1) },
      { target: 300, reward: makeReward(260, "sg_all", 5, 2) },
    ],
  },
  {
    id: "rarities_seen",
    name: "五彩斑斓",
    category: "collect",
    icon: "🌈",
    descTemplate: "集齐 {n} 种稀有度",
    tiers: [
      { target: 3, reward: makeReward(45, "sg_all", 2, 0) },
      { target: 4, reward: makeReward(100, "sg_all", 3, 1) },
      { target: 5, reward: makeReward(240, "sg_all", 5, 2) },
    ],
  },
  {
    id: "high_rarity",
    name: "乱世人杰",
    category: "collect",
    icon: "⚔️",
    descTemplate: "拥有 {n} 张 SR 及以上切片",
    tiers: [
      { target: 1, reward: makeReward(35, "sg_all", 1, 0) },
      { target: 5, reward: makeReward(70, "sg_shu", 2, 0) },
      { target: 20, reward: makeReward(140, "sg_wei", 3, 1) },
      { target: 50, reward: makeReward(280, "sg_all", 5, 2) },
    ],
  },
  {
    id: "legend_ur",
    name: "千古绝响",
    category: "sanguo",
    icon: "👑",
    descTemplate: "收录 {n} 张 UR 演义绝响切片",
    tiers: [
      { target: 1, reward: makeReward(120, "sg_all", 3, 1) },
      { target: 3, reward: makeReward(240, "sg_all", 4, 2) },
      { target: 10, reward: makeReward(500, "sg_all", 6, 3) },
    ],
  },
  // --- Life / Mortal Oddities ---
  {
    id: "provinces_visited",
    name: "行遍十三州",
    category: "life",
    icon: "🗺️",
    descTemplate: "收集来自 {n} 个不同州郡的人",
    tiers: [
      { target: 4, reward: makeReward(25, "sg_all", 1, 0) },
      { target: 8, reward: makeReward(55, "sg_wu", 2, 0) },
      { target: 12, reward: makeReward(110, "sg_shu", 3, 1) },
      { target: 15, reward: makeReward(220, "sg_all", 4, 2) },
    ],
  },
  {
    id: "elders_80",
    name: "鹤发童颜",
    category: "life",
    icon: "🕊️",
    descTemplate: "收集 {n} 位一生寿命满 80 岁的高寿者",
    tiers: [
      { target: 1, reward: makeReward(35, "sg_all", 1, 0) },
      { target: 3, reward: makeReward(75, "sg_wu", 2, 1) },
      { target: 10, reward: makeReward(170, "sg_all", 4, 1) },
    ],
  },
  {
    id: "centenarian",
    name: "百岁人瑞",
    category: "life",
    icon: "🐢",
    descTemplate: "收集 {n} 位活过 95 岁的百岁级传奇",
    tiers: [
      { target: 1, reward: makeReward(90, "sg_all", 2, 1) },
      { target: 3, reward: makeReward(240, "sg_all", 4, 2) },
    ],
  },
  {
    id: "infants",
    name: "襁褓之叹",
    category: "life",
    icon: "👶",
    descTemplate: "抽到 {n} 个不满 1 岁的初生婴孩",
    tiers: [
      { target: 1, reward: makeReward(25, "sg_all", 1, 0) },
      { target: 5, reward: makeReward(60, "sg_all", 2, 0) },
      { target: 15, reward: makeReward(130, "sg_all", 3, 1) },
    ],
  },
  // --- Talents & Attributes ---
  {
    id: "hexagon",
    name: "六边形奇人",
    category: "talent",
    icon: "🔷",
    descTemplate: "拥有 {n} 张六维属性全都不低于 60 的切片",
    tiers: [
      { target: 1, reward: makeReward(45, "sg_all", 1, 0) },
      { target: 3, reward: makeReward(90, "sg_wei", 2, 1) },
      { target: 10, reward: makeReward(190, "sg_all", 4, 1) },
    ],
  },
  {
    id: "peak_stat",
    name: "登峰造极",
    category: "talent",
    icon: "⭐",
    descTemplate: "拥有 {n} 张单项属性达到 SSR 的切片",
    tiers: [
      { target: 1, reward: makeReward(45, "sg_all", 1, 0) },
      { target: 5, reward: makeReward(95, "sg_shu", 2, 1) },
      { target: 15, reward: makeReward(200, "sg_all", 4, 2) },
    ],
  },
  {
    id: "multi_talent",
    name: "天纵多才",
    category: "talent",
    icon: "✨",
    descTemplate: "拥有 {n} 张同时携带 3 项及以上天赋的切片",
    tiers: [
      { target: 1, reward: makeReward(35, "sg_all", 1, 0) },
      { target: 5, reward: makeReward(75, "sg_all", 2, 0) },
      { target: 20, reward: makeReward(160, "sg_all", 3, 1) },
    ],
  },
  {
    id: "distinct_talents",
    name: "百艺博览",
    category: "talent",
    icon: "🎨",
    descTemplate: "见识 {n} 种不同的三国天赋",
    tiers: [
      { target: 10, reward: makeReward(35, "sg_all", 1, 0) },
      { target: 30, reward: makeReward(75, "sg_wu", 2, 0) },
      { target: 65, reward: makeReward(150, "sg_wei", 3, 1) },
      { target: 100, reward: makeReward(280, "sg_all", 5, 2) },
    ],
  },
  {
    id: "born_early",
    name: "生得太早",
    category: "talent",
    icon: "⏳",
    descTemplate: "邂逅 {n} 位身怀跨时代奇才的「生得太早」苍生",
    tiers: [
      { target: 1, reward: makeReward(55, "sg_all", 2, 0) },
      { target: 3, reward: makeReward(120, "sg_all", 3, 1) },
      { target: 8, reward: makeReward(260, "sg_all", 5, 2) },
    ],
  },
  {
    id: "unfulfilled",
    name: "怀才不遇",
    category: "life",
    icon: "🕯️",
    descTemplate: "遇见 {n} 位怀才不遇的乱世异人",
    tiers: [
      { target: 1, reward: makeReward(40, "sg_all", 1, 0) },
      { target: 5, reward: makeReward(90, "sg_shu", 2, 1) },
      { target: 15, reward: makeReward(190, "sg_all", 4, 1) },
    ],
  },
  // --- Sanguo Heroes ---
  {
    id: "same_hero_multi",
    name: "一生两面",
    category: "sanguo",
    icon: "🎭",
    descTemplate: "收集同一位演义人物的 {n} 组不同年岁切片",
    tiers: [
      { target: 1, reward: makeReward(55, "sg_all", 2, 0) },
      { target: 3, reward: makeReward(120, "sg_wei", 3, 1) },
      { target: 10, reward: makeReward(250, "sg_all", 5, 2) },
    ],
  },
  {
    id: "heroes_owned",
    name: "演义群英",
    category: "sanguo",
    icon: "📖",
    descTemplate: "收录 {n} 位不同《三国演义》登场人物",
    tiers: [
      { target: 1, reward: makeReward(35, "sg_all", 1, 0) },
      { target: 10, reward: makeReward(85, "sg_shu", 2, 1) },
      { target: 40, reward: makeReward(180, "sg_wei", 4, 1) },
      { target: 120, reward: makeReward(360, "sg_all", 6, 3) },
    ],
  },
  {
    id: "factions_all",
    name: "三分天下",
    category: "sanguo",
    icon: "⚖️",
    descTemplate: "蜀汉、曹魏、东吴演义人物各至少收录 {n} 位",
    tiers: [
      { target: 1, reward: makeReward(60, "sg_all", 2, 0) },
      { target: 5, reward: makeReward(130, "sg_all", 3, 1) },
      { target: 20, reward: makeReward(280, "sg_all", 5, 2) },
    ],
  },
  {
    id: "silver_legend",
    name: "银发传奇",
    category: "life",
    icon: "🌙",
    descTemplate: "收集 {n} 位抽到时已满 65 岁且携带稀有天赋的长者",
    tiers: [
      { target: 1, reward: makeReward(40, "sg_all", 1, 0) },
      { target: 3, reward: makeReward(85, "sg_wu", 2, 1) },
      { target: 10, reward: makeReward(180, "sg_all", 4, 1) },
    ],
  },
  // --- Play / Meta Interactions ---
  {
    id: "favorites_saved",
    name: "珍藏入册",
    category: "play",
    icon: "❤️",
    descTemplate: "星标收藏 {n} 张难忘切片",
    tiers: [
      { target: 1, reward: makeReward(20, "sg_all", 1, 0) },
      { target: 5, reward: makeReward(55, "sg_all", 2, 0) },
      { target: 20, reward: makeReward(120, "sg_all", 3, 1) },
    ],
  },
  {
    id: "shares_done",
    name: "丹青传世",
    category: "play",
    icon: "🖼️",
    descTemplate: "生成并保存 {n} 次晒卡 PNG",
    tiers: [
      { target: 1, reward: makeReward(35, "sg_all", 1, 0) },
      { target: 3, reward: makeReward(75, "sg_all", 2, 0) },
      { target: 10, reward: makeReward(160, "sg_all", 3, 1) },
    ],
  },
  {
    id: "daily_gifts",
    name: "日日有礼",
    category: "play",
    icon: "🎁",
    descTemplate: "领取 {n} 份每日礼物",
    tiers: [
      { target: 1, reward: makeReward(25, "sg_all", 1, 0) },
      { target: 3, reward: makeReward(60, "sg_shu", 2, 0) },
      { target: 10, reward: makeReward(130, "sg_wei", 3, 1) },
      { target: 30, reward: makeReward(260, "sg_all", 5, 2) },
    ],
  },
  {
    id: "market_buys",
    name: "市集常客",
    category: "play",
    icon: "🏮",
    descTemplate: "在市集开启 {n} 次主题卡包",
    tiers: [
      { target: 1, reward: makeReward(30, "sg_all", 1, 0) },
      { target: 5, reward: makeReward(80, "sg_wu", 2, 1) },
      { target: 15, reward: makeReward(180, "sg_all", 4, 1) },
    ],
  },
  {
    id: "level_reach",
    name: "藏书大成",
    category: "collect",
    icon: "🏛️",
    descTemplate: "藏书等级达到 {n} 级",
    tiers: [
      { target: 3, reward: makeReward(40, "sg_all", 2, 0) },
      { target: 10, reward: makeReward(95, "sg_shu", 3, 1) },
      { target: 25, reward: makeReward(180, "sg_wei", 4, 1) },
      { target: 50, reward: makeReward(360, "sg_all", 6, 2) },
    ],
  },
]);

export const TROPHY_BY_ID = new Map(TROPHIES.map((t) => [t.id, t]));

export function createTrophyState() {
  return {
    claimed: {},
    notified: {},
    counters: {
      packs: 0,
      shares: 0,
      gifts: 0,
      marketBuys: 0,
      chestsOpened: 0,
    },
  };
}

export function normalizeTrophyState(raw) {
  const base = createTrophyState();
  if (!raw || typeof raw !== "object") return base;

  if (raw.claimed && typeof raw.claimed === "object") {
    for (const [id, arr] of Object.entries(raw.claimed)) {
      if (!TROPHY_BY_ID.has(id) || !Array.isArray(arr)) continue;
      const maxTier = TROPHY_BY_ID.get(id).tiers.length;
      const clean = [...new Set(arr.filter((n) => Number.isInteger(n) && n >= 0 && n < maxTier))].sort((a, b) => a - b);
      if (clean.length) base.claimed[id] = clean;
    }
  }

  if (raw.notified && typeof raw.notified === "object") {
    for (const [id, arr] of Object.entries(raw.notified)) {
      if (!TROPHY_BY_ID.has(id) || !Array.isArray(arr)) continue;
      const maxTier = TROPHY_BY_ID.get(id).tiers.length;
      const clean = [...new Set(arr.filter((n) => Number.isInteger(n) && n >= 0 && n < maxTier))].sort((a, b) => a - b);
      if (clean.length) base.notified[id] = clean;
    }
  }

  // Any already-claimed tier is implicitly notified.
  for (const [id, claimedArr] of Object.entries(base.claimed)) {
    const merged = new Set([...(base.notified[id] || []), ...claimedArr]);
    base.notified[id] = [...merged].sort((a, b) => a - b);
  }

  if (raw.counters && typeof raw.counters === "object") {
    for (const key of Object.keys(base.counters)) {
      const val = Number(raw.counters[key]);
      if (Number.isFinite(val) && val >= 0) {
        base.counters[key] = Math.floor(val);
      }
    }
  }

  return base;
}

function unwrapCard(item) {
  if (!item) return null;
  if (Array.isArray(item) && item.length >= 2) {
    const val = item[1];
    return val?.card || val || null;
  }
  if (item.card && typeof item.card === "object") return item.card;
  if (typeof item === "object" && (item.sliceKey || item.id || item.attributes)) return item;
  return null;
}

// Fast single-pass progress computation across all collected entries + meta counters.
export function computeTrophyProgress(entriesIterable, meta = {}) {
  const level = Math.max(1, Math.floor(Number(meta?.level) || 1));
  const favoritesCount = Number.isFinite(Number(meta?.favoritesCount))
    ? Math.max(0, Math.floor(Number(meta.favoritesCount)))
    : (meta?.favorites?.size ?? meta?.favorites?.length ?? 0);
  const counters = meta?.counters || {};

  let slicesOwned = 0;
  let highRarity = 0;
  let legendUr = 0;
  let elders80 = 0;
  let centenarian = 0;
  let infants = 0;
  let hexagon = 0;
  let peakStat = 0;
  let multiTalent = 0;
  let bornEarly = 0;
  let unfulfilled = 0;
  let silverLegend = 0;

  const seenSlices = new Set();
  const raritiesSeen = new Set();
  const provincesSeen = new Set();
  const distinctTalents = new Set();
  const heroSliceCounts = new Map();
  const factionHeroes = {
    shu: new Set(),
    wei: new Set(),
    wu: new Set(),
  };

  if (entriesIterable && typeof entriesIterable[Symbol.iterator] === "function") {
    for (const rawItem of entriesIterable) {
      const card = unwrapCard(rawItem);
      if (!card) continue;
      const key = card.sliceKey || card.id || `${card.personId}:${card.ageMonths}`;
      if (seenSlices.has(key)) continue;
      seenSlices.add(key);
      slicesOwned++;

      const tier = Number.isInteger(card.tier)
        ? card.tier
        : ({ N: 0, R: 1, SR: 2, SSR: 3, UR: 4 }[card.rarity] ?? 0);
      raritiesSeen.add(tier);
      if (tier >= 2) highRarity++;
      if (tier === 4 || card.rarity === "UR") legendUr++;

      if (card.province) provincesSeen.add(card.province);

      const lifeMonths = Number(card.lifeMonths ?? 0);
      if (lifeMonths >= 80 * 12) elders80++;
      if (lifeMonths >= 95 * 12) centenarian++;

      const ageMonths = Number(
        card.ageMonths !== undefined && card.ageMonths !== null
          ? card.ageMonths
          : (card.age ?? 0) * 12
      );
      if (ageMonths < 12) infants++;

      const attrs = Array.isArray(card.attributes) ? card.attributes : [];
      if (attrs.length === 6) {
        let allAtLeast60 = true;
        let hasSsrAttr = false;
        for (let i = 0; i < 6; i++) {
          const a = attrs[i];
          if ((a?.score ?? 0) < 60) allAtLeast60 = false;
          if ((a?.tier ?? 0) >= 3 || a?.rarity === "SSR" || a?.rarity === "UR") hasSsrAttr = true;
        }
        if (allAtLeast60) hexagon++;
        if (hasSsrAttr) peakStat++;
      }

      const talents = Array.isArray(card.talents) ? card.talents : [];
      if (talents.length >= 3) multiTalent++;
      let hasEarly = false;
      let hasRareTalent = false;
      for (const t of talents) {
        if (!t) continue;
        if (t.name) distinctTalents.add(t.name);
        if (t.early) hasEarly = true;
        if ((t.tier ?? 1) >= 1) hasRareTalent = true;
      }
      if (hasEarly) bornEarly++;
      if (ageMonths >= 65 * 12 && hasRareTalent) silverLegend++;

      if (card.wishKind === "unfulfilled") unfulfilled++;

      if (card.isHero && card.heroId) {
        heroSliceCounts.set(card.heroId, (heroSliceCounts.get(card.heroId) || 0) + 1);
        if (card.faction === "shu" || card.faction === "wei" || card.faction === "wu") {
          factionHeroes[card.faction].add(card.heroId);
        }
      }
    }
  }

  let sameHeroMulti = 0;
  for (const count of heroSliceCounts.values()) {
    if (count >= 2) sameHeroMulti++;
  }

  const factionsAll = Math.min(
    factionHeroes.shu.size,
    factionHeroes.wei.size,
    factionHeroes.wu.size
  );

  const packsOpened = Math.max(
    Math.floor(Number(counters.packs) || 0),
    Math.floor(Number(meta?.draws) || 0)
  );

  const progress = new Map([
    ["packs_opened", packsOpened],
    ["slices_owned", slicesOwned],
    ["rarities_seen", raritiesSeen.size],
    ["high_rarity", highRarity],
    ["legend_ur", legendUr],
    ["provinces_visited", provincesSeen.size],
    ["elders_80", elders80],
    ["centenarian", centenarian],
    ["infants", infants],
    ["hexagon", hexagon],
    ["peak_stat", peakStat],
    ["multi_talent", multiTalent],
    ["distinct_talents", distinctTalents.size],
    ["born_early", bornEarly],
    ["unfulfilled", unfulfilled],
    ["same_hero_multi", sameHeroMulti],
    ["heroes_owned", heroSliceCounts.size],
    ["factions_all", factionsAll],
    ["silver_legend", silverLegend],
    ["favorites_saved", favoritesCount],
    ["shares_done", Math.max(0, Math.floor(Number(counters.shares) || 0))],
    ["daily_gifts", Math.max(0, Math.floor(Number(counters.gifts) || 0))],
    ["market_buys", Math.max(0, Math.floor(Number(counters.marketBuys) || 0))],
    ["level_reach", level],
  ]);

  return progress;
}

function ensureStateBuckets(trophyState) {
  if (!trophyState.claimed || typeof trophyState.claimed !== "object") trophyState.claimed = {};
  if (!trophyState.notified || typeof trophyState.notified !== "object") trophyState.notified = {};
  if (!trophyState.counters || typeof trophyState.counters !== "object") {
    trophyState.counters = { packs: 0, shares: 0, gifts: 0, marketBuys: 0, chestsOpened: 0 };
  }
}

export function evaluateTrophies(trophyState, entriesIterable, meta = {}) {
  const state = trophyState || createTrophyState();
  ensureStateBuckets(state);

  const progressMap = computeTrophyProgress(entriesIterable, {
    ...meta,
    counters: meta?.counters || state.counters,
  });

  const newlyUnlocked = [];
  let claimableCount = 0;

  for (const trophy of TROPHIES) {
    const current = progressMap.get(trophy.id) ?? 0;
    const claimedArr = Array.isArray(state.claimed[trophy.id]) ? state.claimed[trophy.id] : [];
    const notifiedArr = Array.isArray(state.notified[trophy.id]) ? state.notified[trophy.id] : [];

    for (let tierIndex = 0; tierIndex < trophy.tiers.length; tierIndex++) {
      const tier = trophy.tiers[tierIndex];
      if (current < tier.target) continue;

      const isClaimed = claimedArr.includes(tierIndex);
      if (!isClaimed) claimableCount++;

      if (!notifiedArr.includes(tierIndex)) {
        notifiedArr.push(tierIndex);
        notifiedArr.sort((a, b) => a - b);
        state.notified[trophy.id] = notifiedArr;
        newlyUnlocked.push({
          trophy,
          trophyId: trophy.id,
          tierIndex,
          target: tier.target,
          title: trophy.name,
          icon: trophy.icon,
          desc: formatTrophyDesc(trophy, tier.target),
          reward: { ...tier.reward },
        });
      }
    }
  }

  return { newlyUnlocked, claimableCount, progressMap };
}

export function getTrophyViews(trophyState, entriesIterable, meta = {}) {
  const state = trophyState || createTrophyState();
  ensureStateBuckets(state);

  const progressMap = meta?.progressMap instanceof Map
    ? meta.progressMap
    : computeTrophyProgress(entriesIterable, {
        ...meta,
        counters: meta?.counters || state.counters,
      });

  const views = TROPHIES.map((trophy, orderIdx) => {
    const current = progressMap.get(trophy.id) ?? 0;
    const claimedSet = new Set(Array.isArray(state.claimed[trophy.id]) ? state.claimed[trophy.id] : []);
    const totalTiers = trophy.tiers.length;

    let claimableTierIndex = -1;
    let firstUnclaimedIndex = -1;
    let reachedTiers = 0;

    const tiers = trophy.tiers.map((t, idx) => {
      const reached = current >= t.target;
      const claimed = claimedSet.has(idx);
      if (reached) reachedTiers++;
      if (!claimed && firstUnclaimedIndex === -1) firstUnclaimedIndex = idx;
      if (reached && !claimed && claimableTierIndex === -1) claimableTierIndex = idx;
      return {
        tierIndex: idx,
        target: t.target,
        reached,
        claimed,
        reward: { ...t.reward },
      };
    });

    const completedTiers = claimedSet.size;
    const isAllDone = completedTiers >= totalTiers;
    const nextTierIndex = claimableTierIndex >= 0
      ? claimableTierIndex
      : (firstUnclaimedIndex >= 0 ? firstUnclaimedIndex : totalTiers - 1);
    const activeTier = trophy.tiers[nextTierIndex];
    const ratio = activeTier.target > 0 ? Math.min(1, current / activeTier.target) : 1;
    const status = claimableTierIndex >= 0 ? "claimable" : isAllDone ? "completed" : "in_progress";

    return {
      id: trophy.id,
      name: trophy.name,
      icon: trophy.icon,
      category: trophy.category,
      current,
      nextTierIndex,
      target: activeTier.target,
      desc: formatTrophyDesc(trophy, activeTier.target),
      claimableTierIndex,
      hasClaimable: claimableTierIndex >= 0,
      reward: { ...activeTier.reward },
      completedTiers,
      reachedTiers,
      totalTiers,
      isAllDone,
      status,
      progressRatio: ratio,
      tiers,
      _order: orderIdx,
    };
  });

  const rankOf = { claimable: 0, in_progress: 1, completed: 2 };
  views.sort((a, b) => {
    if (rankOf[a.status] !== rankOf[b.status]) return rankOf[a.status] - rankOf[b.status];
    if (a.status === "in_progress" && b.progressRatio !== a.progressRatio) {
      return b.progressRatio - a.progressRatio;
    }
    return a._order - b._order;
  });

  return views.map(({ _order, ...rest }) => rest);
}

export function claimTrophyTier(trophyState, trophyId, tierIndex, currentVal) {
  if (!trophyState || typeof trophyState !== "object") return null;
  ensureStateBuckets(trophyState);

  const trophy = TROPHY_BY_ID.get(trophyId);
  if (!trophy) return null;
  if (!Number.isInteger(tierIndex) || tierIndex < 0 || tierIndex >= trophy.tiers.length) return null;

  const tier = trophy.tiers[tierIndex];
  if (!Number.isFinite(Number(currentVal)) || Number(currentVal) < tier.target) return null;

  const claimedArr = Array.isArray(trophyState.claimed[trophyId])
    ? trophyState.claimed[trophyId]
    : (trophyState.claimed[trophyId] = []);
  if (claimedArr.includes(tierIndex)) return null;

  claimedArr.push(tierIndex);
  claimedArr.sort((a, b) => a - b);

  const notifiedArr = Array.isArray(trophyState.notified[trophyId])
    ? trophyState.notified[trophyId]
    : (trophyState.notified[trophyId] = []);
  if (!notifiedArr.includes(tierIndex)) {
    notifiedArr.push(tierIndex);
    notifiedArr.sort((a, b) => a - b);
  }

  return { ...tier.reward };
}
