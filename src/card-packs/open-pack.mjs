// Pack opening & probability engine exclusively scoped to
// 「拾卷 · 三国演义 · 五千万分之一」.

import {
  RARITIES,
  SANGUO_PACKS,
  SHOP_PRODUCTS,
  TOTAL_POPULATION,
  clamp,
  hashString,
  pick,
  randomFor,
} from "../sanguo/world-data.mjs";
import {
  HERO_LIST,
  deduplicateWish,
  dramaScore,
  drawSnapshotForIdentity,
  giftIdForTier,
  identityOf,
  loadSlice,
  snapshot,
} from "../sanguo/engine.mjs";

export const DEFAULT_CARDS_PER_PACK = 5;
export const HIGH_DRAMA_THRESHOLD = 4;

const PACK_BY_ID = new Map(SANGUO_PACKS.map((p) => [p.id, p]));
const GRADES = RARITIES.map((r) => r.key); // ["N", "R", "SR", "SSR", "UR"]

// Grounded scarcity curve (aligned with 100bcards philosophy: scarcity preserved at all levels).
// Lv 1 -> Lv 100 asymptotic interpolation.
const ODDS_LV1 = [74.5, 20.5, 4.2, 0.72, 0.08];
const ODDS_LV100 = [61.5, 27.5, 8.2, 2.15, 0.65];

export const levelFor = (totalExp) => 1 + Math.floor(Math.max(0, totalExp) / 10);

export function oddsFor(level = 1) {
  if (!Number.isSafeInteger(level) || level < 1) throw new RangeError("等级必须是正整数");
  const k = 0.032;
  const t = level <= 100
    ? (1 - Math.exp(-k * (level - 1))) / (1 - Math.exp(-k * 99))
    : 1 + 0.14 * (1 - Math.exp(-0.015 * (level - 100)));
  const raw = ODDS_LV1.map((a, i) => a + (ODDS_LV100[i] - a) * t);
  const sum = raw.reduce((acc, v) => acc + v, 0);
  return GRADES.map((rarity, i) => ({
    rarity,
    tier: i,
    source: i === 4 ? "literary" : i >= 2 ? "mixed" : "mortal",
    probabilityPercent: (raw[i] / sum) * 100,
  }));
}

export const shopProducts = SHOP_PRODUCTS.map((product) => ({
  ...product,
  cardsPerPack: product.cardsPerPack ?? DEFAULT_CARDS_PER_PACK,
}));

export function listCardPacks(level = 1) {
  const odds = oddsFor(level);
  return SANGUO_PACKS.map((pack) => {
    const heroCounts = [0, 0, 0, 0, 0];
    for (const h of HERO_LIST) {
      if (!pack.filterFaction || h.faction === pack.filterFaction) {
        heroCounts[h.tier]++;
      }
    }
    return {
      ...pack,
      cardsPerPack: DEFAULT_CARDS_PER_PACK,
      rarities: odds.map((rule) => ({
        ...rule,
        heroPoolSize: heroCounts[rule.tier] || null,
      })),
    };
  });
}

function findPack(idOrName) {
  if (!idOrName) return SANGUO_PACKS[0];
  const byId = PACK_BY_ID.get(idOrName);
  if (byId) return byId;
  const byName = SANGUO_PACKS.find((p) => p.name === idOrName || p.title === idOrName);
  if (byName) return byName;
  return SANGUO_PACKS[0];
}

function resolveRandom(random, seed) {
  if (typeof random === "function") return random;
  if (seed !== undefined && seed !== null) {
    if (typeof seed === "number" && Number.isFinite(seed)) {
      return randomFor(Math.trunc(seed), 0x51a7c0de);
    }
    const text = String(seed);
    return randomFor(hashString(text), hashString(text + ":booster") ^ 0x51a7c0de);
  }
  return Math.random;
}

function normalizeFilters({
  yearRange = null,
  ageMonthsRange = null,
  female = null,
  minAttr = null,
  provinces = null,
  minTier = 0,
} = {}) {
  let cleanAge = null;
  if (Array.isArray(ageMonthsRange) && ageMonthsRange.length >= 2) {
    const lo = Math.max(0, Math.floor(Number(ageMonthsRange[0]) || 0));
    const hi = Math.max(lo, Math.floor(Number(ageMonthsRange[1]) || lo));
    cleanAge = [lo, hi];
  }

  const cleanFemale = typeof female === "boolean" ? female : null;

  let cleanAttr = null;
  if (
    Array.isArray(minAttr) &&
    minAttr.length >= 2 &&
    Number.isInteger(minAttr[0]) &&
    minAttr[0] >= 0 &&
    minAttr[0] <= 5 &&
    Number.isFinite(Number(minAttr[1]))
  ) {
    cleanAttr = [minAttr[0], Number(minAttr[1])];
  }

  const cleanProvinces = Array.isArray(provinces) && provinces.length > 0
    ? provinces.filter((p) => typeof p === "string" && p.length > 0)
    : null;

  const cleanMinTier = clamp(Math.floor(Number(minTier) || 0), 0, 4);
  const cleanYearRange = Array.isArray(yearRange) && yearRange.length >= 2
    ? [Number(yearRange[0]), Number(yearRange[1])]
    : null;

  return {
    yearRange: cleanYearRange,
    ageMonthsRange: cleanAge,
    female: cleanFemale,
    minAttr: cleanAttr,
    provinces: cleanProvinces && cleanProvinces.length ? cleanProvinces : null,
    minTier: cleanMinTier,
    hasThemeFilters: Boolean(cleanAge || cleanFemale !== null || cleanAttr || (cleanProvinces && cleanProvinces.length) || cleanMinTier > 0),
  };
}

function rollTier(
  random,
  level,
  { rareOnly = false, famousOnly = false, minTier = 0, pityR = 0, pitySR = 0, female = null } = {}
) {
  let rules = oddsFor(level).map((r) => ({ ...r }));
  if (famousOnly) {
    // Dedicated Romance hero pack: SR / SSR / UR only, generous SSR & UR spread
    rules = [
      { rarity: "SR", tier: 2, probabilityPercent: 66 },
      { rarity: "SSR", tier: 3, probabilityPercent: 28 },
      { rarity: "UR", tier: 4, probabilityPercent: 6 },
    ];
  }

  // There are no female UR heroes in the 10-legend UR roster; fold UR weight into SSR when female === true
  if (female === true) {
    const urIdx = rules.findIndex((r) => r.tier === 4);
    const ssrIdx = rules.findIndex((r) => r.tier === 3);
    if (urIdx !== -1 && ssrIdx !== -1) {
      rules[ssrIdx].probabilityPercent += rules[urIdx].probabilityPercent;
      rules.splice(urIdx, 1);
    }
  }

  const effectiveMinTier = famousOnly
    ? Math.max(2, minTier)
    : rareOnly
      ? Math.max(2, minTier)
      : minTier;

  if (effectiveMinTier > 0) {
    const filtered = rules.filter((r) => r.tier >= effectiveMinTier);
    if (filtered.length) rules = filtered;
  } else if (!famousOnly && !rareOnly) {
    // Apply hidden new-player soft pity smoothly from N pool
    if (pityR > 0) {
      const shift = Math.min(rules[0].probabilityPercent * 0.8, pityR * 100);
      rules[0].probabilityPercent -= shift;
      rules[1].probabilityPercent += shift;
    }
    if (pitySR > 0) {
      const shift = Math.min(rules[0].probabilityPercent * 0.5, pitySR * 100);
      rules[0].probabilityPercent -= shift;
      rules[2].probabilityPercent += shift;
    }
  }

  const total = rules.reduce((sum, r) => sum + r.probabilityPercent, 0);
  let point = random() * total;
  for (const r of rules) {
    point -= r.probabilityPercent;
    if (point < 0) return r.tier;
  }
  return rules[rules.length - 1].tier;
}

function matchesPackHero(hero, pack, filters) {
  if (filters.provinces) {
    if (!filters.provinces.includes(hero.province)) return false;
  } else if (pack.filterFaction && hero.faction !== pack.filterFaction) {
    return false;
  }
  if (filters.female !== null && Boolean(hero.female) !== filters.female) return false;
  if (filters.ageMonthsRange && hero.maxAgeMonths < filters.ageMonthsRange[0]) return false;
  if (filters.yearRange) {
    const minActiveAge = filters.ageMonthsRange ? Math.floor(filters.ageMonthsRange[0] / 12) : 12;
    const maxActiveAge = filters.ageMonthsRange
      ? Math.min(Math.floor(hero.maxAgeMonths / 12), Math.floor(filters.ageMonthsRange[1] / 12))
      : Math.floor(hero.maxAgeMonths / 12);
    const activeStart = hero.birth + minActiveAge;
    const activeEnd = Math.min(hero.death, hero.birth + maxActiveAge);
    if (activeEnd < filters.yearRange[0] || activeStart > filters.yearRange[1]) return false;
  }
  return true;
}

function matchesPackMortal(identity, pack, filters) {
  const provs = filters.provinces || pack.provinces;
  if (provs && !provs.includes(identity.province)) return false;
  if (filters.female !== null && Boolean(identity.female) !== filters.female) return false;
  if (filters.ageMonthsRange && identity.maxAgeMonths < filters.ageMonthsRange[0]) return false;

  if (filters.yearRange) {
    const minAgeM = filters.ageMonthsRange ? filters.ageMonthsRange[0] : 0;
    const maxAgeM = filters.ageMonthsRange
      ? Math.min(identity.maxAgeMonths, filters.ageMonthsRange[1])
      : identity.maxAgeMonths;
    const activeStart = identity.birth + Math.floor(minAgeM / 12);
    const activeEnd = identity.birth + Math.floor(maxAgeM / 12);
    if (activeEnd < filters.yearRange[0] || activeStart > filters.yearRange[1]) return false;
  }

  // Fast O(1) causal pruning for attribute-themed packs (zero false negatives)
  if (filters.minAttr) {
    const [axis, minScore] = filters.minAttr;
    if (axis === 5) {
      if (minScore > 85 && identity.lifeMonths < 120) return false;
      if (minScore > 48 && identity.lifeMonths < 36) return false;
    } else if (axis === 0 && minScore >= 80) {
      if (identity.lifeMonths < 30 * 12) return false;
    } else if (axis === 2 && minScore >= 75 && !filters.ageMonthsRange) {
      if (identity.maxAgeMonths < 15 * 12) return false;
    } else if (axis === 1 && minScore >= 80 && !filters.ageMonthsRange) {
      if (identity.maxAgeMonths < 12 * 12) return false;
    }
  }

  return true;
}

function matchesSliceFilters(slice, filters, enforceMinTier = true) {
  if (!slice) return false;
  if (filters.female !== null && Boolean(slice.female) !== filters.female) return false;
  if (filters.provinces && !filters.provinces.includes(slice.province)) return false;
  if (filters.ageMonthsRange) {
    if (slice.ageMonths < filters.ageMonthsRange[0] || slice.ageMonths > filters.ageMonthsRange[1]) {
      return false;
    }
  }
  if (filters.minAttr) {
    const [axis, minScore] = filters.minAttr;
    if ((slice.attributes?.[axis]?.score ?? 0) < minScore) return false;
  }
  if (enforceMinTier && filters.minTier > 0 && slice.tier < filters.minTier) return false;
  return true;
}

function sampleHeroSlice(identity, random, filters) {
  if (filters.ageMonthsRange) {
    let lo = clamp(filters.ageMonthsRange[0], 0, identity.maxAgeMonths);
    let hi = clamp(filters.ageMonthsRange[1], lo, identity.maxAgeMonths);
    if (filters.yearRange) {
      const yLo = clamp((filters.yearRange[0] - identity.birth) * 12, lo, hi);
      const yHi = clamp((filters.yearRange[1] - identity.birth) * 12, yLo, hi);
      lo = yLo;
      hi = yHi;
    }
    const ageMonths = lo + Math.floor(random() * Math.max(1, hi - lo + 1));
    return snapshot(identity, ageMonths);
  }
  return drawSnapshotForIdentity(identity, random, filters.yearRange);
}

function pickHeroSlice(tier, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, famousOnly = false }) {
  let pool = HERO_LIST.filter((h) => h.tier === tier && matchesPackHero(h, pack, filters));
  if (pack.eligibleHeroes) {
    pool = pack.eligibleHeroes.filter((hero) => hero.tier === tier && matchesPackHero(hero, pack, filters));
    if (!pool.length) pool = pack.eligibleHeroes.filter((hero) => matchesPackHero(hero, pack, filters));
    if (!pool.length) pool = pack.eligibleHeroes;
  }

  // If themed filters yield 0 heroes at this exact tier (e.g. female UR or Nanzhong UR),
  // prefer heroes from nearby eligible tiers that STRICTLY satisfy the theme filters!
  if (!pool.length && filters.hasThemeFilters) {
    const altTiers = [3, 2, 4].filter((t) => t !== tier && t >= filters.minTier && (filters.female !== true || t < 4));
    for (const alt of altTiers) {
      const altPool = HERO_LIST.filter((h) => h.tier === alt && matchesPackHero(h, pack, filters));
      if (altPool.length) {
        pool = altPool;
        break;
      }
    }
    // If still empty and not famousOnly, let caller fall back to 50M mortal pool which matches theme strictly
    if (!pool.length && !famousOnly) return null;
  }

  if (!pool.length) pool = HERO_LIST.filter((h) => h.tier === tier && (!pack.filterFaction || h.faction === pack.filterFaction));
  if (!pool.length) pool = HERO_LIST.filter((h) => h.tier === tier);
  if (!pool.length) return null;

  const freshHeroPool = packPersonIds?.size
    ? pool.filter((h) => !packPersonIds.has(h.personId))
    : pool;
  const primaryPool = freshHeroPool.length ? freshHeroPool : pool;

  let distinctHeroFallback = null;
  let unusedSliceFallback = null;
  const maxAttempts = filters.minAttr || filters.ageMonthsRange ? 96 : 48;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const hero = pick(primaryPool, random);
    const slice = sampleHeroSlice({ ...hero, isHero: true }, random, filters);
    if (!matchesSliceFilters(slice, filters)) continue;
    if (packSliceKeys?.has(slice.sliceKey)) continue;
    if (!ownedKeys.has(slice.sliceKey)) return slice;
    if (!distinctHeroFallback && !packPersonIds?.has(hero.personId)) {
      distinctHeroFallback = slice;
    }
    if (!unusedSliceFallback) unusedSliceFallback = slice;
  }

  if (distinctHeroFallback) return distinctHeroFallback;
  if (unusedSliceFallback) return unusedSliceFallback;

  // Deterministic scan across eligible heroes to guarantee 0 intra-pack duplicate sliceKeys & theme compliance.
  const orderedHeroes = freshHeroPool.length
    ? [...freshHeroPool, ...pool.filter((h) => packPersonIds?.has(h.personId))]
    : pool;
  for (const hero of orderedHeroes) {
    const identity = { ...hero, isHero: true };
    for (let attempt = 0; attempt < 16; attempt++) {
      const slice = sampleHeroSlice(identity, random, filters);
      if (matchesSliceFilters(slice, filters) && !packSliceKeys?.has(slice.sliceKey)) return slice;
    }
    if (!filters.ageMonthsRange) {
      const maxAge = Math.max(0, identity.maxAgeMonths || 0);
      const startAge = Math.floor(random() * (maxAge + 1));
      const step = Math.max(1, Math.floor(maxAge / 24));
      for (let offset = 0; offset <= maxAge; offset += step) {
        const age = (startAge + offset) % (maxAge + 1);
        const slice = snapshot(identity, age);
        if (matchesSliceFilters(slice, filters) && !packSliceKeys?.has(slice.sliceKey)) return slice;
      }
    }
  }

  // If strict attribute/age filter had no hero match and not famousOnly, let caller use 50M mortals!
  if (filters.hasThemeFilters && !famousOnly) return null;

  return sampleHeroSlice({ ...pick(pool, random), isHero: true }, random, filters);
}

function sampleMortalSlice(ident, isGifted, random, filters) {
  if (filters.ageMonthsRange) {
    let lo = clamp(filters.ageMonthsRange[0], 0, ident.maxAgeMonths);
    let hi = clamp(filters.ageMonthsRange[1], lo, ident.maxAgeMonths);
    if (filters.yearRange) {
      const yLo = clamp((filters.yearRange[0] - ident.birth) * 12, lo, hi);
      const yHi = clamp((filters.yearRange[1] - ident.birth) * 12, yLo, hi);
      lo = yLo;
      hi = yHi;
    }
    return snapshot(ident, lo + Math.floor(random() * Math.max(1, hi - lo + 1)));
  }

  // For attribute-themed packs without an explicit age window, sample prime adult years
  // so high-score slices hit quickly while remaining 100% genuine slices in the 50M engine.
  if (filters.minAttr && !filters.yearRange) {
    const [axis] = filters.minAttr;
    const windows = [
      [16 * 12, 46 * 12], // 0: 体魄
      [16 * 12, 62 * 12], // 1: 才智
      [18 * 12, 46 * 12], // 2: 武勇
      [25 * 12, 65 * 12], // 3: 声望
      [16 * 12, 38 * 12], // 4: 风仪
      [14 * 12, 62 * 12], // 5: 气运
    ];
    const [wLo, wHi] = windows[axis] || [16 * 12, 50 * 12];
    const lo = clamp(wLo, 0, ident.maxAgeMonths);
    const hi = clamp(wHi, lo, ident.maxAgeMonths);
    return snapshot(ident, lo + Math.floor(random() * Math.max(1, hi - lo + 1)));
  }

  if (isGifted && !filters.yearRange) {
    return snapshot(
      ident,
      clamp(Math.floor(ident.maxAgeMonths * (0.25 + random() * 0.68)), 0, ident.maxAgeMonths)
    );
  }
  return drawSnapshotForIdentity(ident, random, filters.yearRange);
}

function pickMortalSlice(tier, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, minDrama = 0 }) {
  const isGifted = tier >= 1;
  const hasTheme = filters.hasThemeFilters;
  let best = null;
  let bestDrama = -1;

  // Separate cheap O(1) identity pre-filter budget from actual snapshot budget
  // so strict themed filters (e.g. 65+ elders, female charm >= 75, Nanzhong) run in < 5ms!
  const maxSnapTries = hasTheme
    ? (isGifted ? 260 : 220)
    : (isGifted ? 260 : minDrama >= HIGH_DRAMA_THRESHOLD ? 220 : 120);
  const maxIdTries = hasTheme ? 4000 : maxSnapTries * 5;

  let snapTries = 0;
  for (let i = 0; i < maxIdTries && snapTries < maxSnapTries; i++) {
    const personId = isGifted
      ? giftIdForTier(tier, random())
      : 1 + Math.floor(random() * TOTAL_POPULATION);
    const ident = identityOf(personId);
    if (ident.isHero) continue;
    if (packPersonIds?.has(ident.personId)) continue;
    if (!matchesPackMortal(ident, pack, filters)) continue;

    snapTries++;
    const slice = sampleMortalSlice(ident, isGifted, random, filters);
    if (slice.tier !== tier) continue;
    if (!matchesSliceFilters(slice, filters)) continue;
    if (packSliceKeys?.has(slice.sliceKey)) continue;
    if (ownedKeys.has(slice.sliceKey)) continue;

    const d = dramaScore(slice);
    if (d >= minDrama) return slice;
    if (d > bestDrama) {
      bestDrama = d;
      best = slice;
    }
  }

  if (best) return best;

  // Theme-strict fallback: relax exact tier match (still enforcing minTier!) and ownedKeys,
  // while strictly preserving theme filters (ageMonthsRange, female, minAttr, provinces).
  if (hasTheme) {
    let themedFallback = null;
    for (let i = 0; i < 3000; i++) {
      const useGifted = isGifted || filters.minTier >= 1;
      const targetGiftTier = Math.max(1, tier, filters.minTier);
      const personId = useGifted
        ? giftIdForTier(targetGiftTier, random())
        : 1 + Math.floor(random() * TOTAL_POPULATION);
      const ident = identityOf(personId);
      if (ident.isHero || packPersonIds?.has(ident.personId)) continue;
      if (!matchesPackMortal(ident, pack, filters)) continue;
      const slice = sampleMortalSlice(ident, useGifted, random, filters);
      if (!matchesSliceFilters(slice, filters)) continue;
      if (packSliceKeys?.has(slice.sliceKey)) continue;
      if (slice.tier === tier) return slice;
      if (!themedFallback) themedFallback = slice;
    }
    if (themedFallback) return themedFallback;
  }

  if (pack.region) {
    return pickHeroSlice(tier, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters });
  }

  // Fallback 1: relax province/year constraint while avoiding owned & intra-pack duplicates
  const relaxedFilters = { ...filters, yearRange: null, provinces: null };
  let fallbackBest = null;
  let fallbackDrama = -1;
  for (let i = 0; i < 240; i++) {
    const personId = isGifted ? giftIdForTier(tier, random()) : 1 + Math.floor(random() * TOTAL_POPULATION);
    const ident = identityOf(personId);
    if (ident.isHero || packPersonIds?.has(ident.personId)) continue;
    if (!matchesPackMortal(ident, { ...pack, provinces: null }, relaxedFilters)) continue;
    const slice = sampleMortalSlice(ident, isGifted, random, relaxedFilters);
    if (slice.tier !== tier) continue;
    if (!matchesSliceFilters(slice, relaxedFilters)) continue;
    if (packSliceKeys?.has(slice.sliceKey) || ownedKeys.has(slice.sliceKey)) continue;
    const d = dramaScore(slice);
    if (d >= minDrama) return slice;
    if (d > fallbackDrama) {
      fallbackDrama = d;
      fallbackBest = slice;
    }
  }
  if (fallbackBest) return fallbackBest;

  // Fallback 2: relax ownedKeys & packPersonIds, still strictly avoiding intra-pack duplicate sliceKey
  for (let i = 0; i < 240; i++) {
    const personId = isGifted ? giftIdForTier(tier, random()) : 1 + Math.floor(random() * TOTAL_POPULATION);
    const ident = identityOf(personId);
    if (ident.isHero) continue;
    const slice = sampleMortalSlice(ident, isGifted, random, relaxedFilters);
    if (slice.tier >= filters.minTier && !packSliceKeys?.has(slice.sliceKey)) return slice;
  }

  // Ultimate fallback: any mortal slice guaranteed not to collide with current pack
  for (let i = 0; i < 500; i++) {
    const ident = identityOf(1 + Math.floor(random() * TOTAL_POPULATION));
    if (ident.isHero) continue;
    const slice = drawSnapshotForIdentity(ident, random, null);
    if (!packSliceKeys?.has(slice.sliceKey)) return slice;
  }
  return drawSnapshotForIdentity(identityOf(1 + Math.floor(random() * TOTAL_POPULATION)), random, null);
}

function drawSingleSlice(
  pack,
  {
    tier,
    random,
    ownedKeys,
    packSliceKeys,
    packPersonIds,
    filters,
    famousOnly = false,
    famousBoost = 1,
    minDrama = 0,
  }
) {
  let slice = null;
  if (tier === 4) {
    slice = pickHeroSlice(4, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, famousOnly });
  } else if (tier === 3) {
    const heroChance = famousOnly ? 1 : Math.min(0.96, 0.86 * famousBoost);
    slice = random() < heroChance
      ? pickHeroSlice(3, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, famousOnly })
      : pickMortalSlice(3, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, minDrama });
    if (!slice) {
      slice = pickMortalSlice(3, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, minDrama });
    }
  } else if (tier === 2) {
    const heroChance = famousOnly ? 1 : Math.min(0.92, 0.72 * famousBoost);
    slice = random() < heroChance
      ? pickHeroSlice(2, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, famousOnly })
      : pickMortalSlice(2, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, minDrama });
    if (!slice) {
      slice = pickMortalSlice(2, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, minDrama });
    }
  } else {
    slice = pickMortalSlice(tier, pack, { random, ownedKeys, packSliceKeys, packPersonIds, filters, minDrama });
  }

  if (!slice) {
    slice = pickMortalSlice(Math.max(0, filters.minTier), pack, {
      random,
      ownedKeys,
      packSliceKeys,
      packPersonIds,
      filters,
      minDrama: 0,
    });
  }
  return slice;
}

function dedupeCardWish(slice, wishWindow, packWishIds) {
  let out = deduplicateWish(slice, wishWindow);
  if (out.wishId > 0 && packWishIds?.has(out.wishId)) {
    out = deduplicateWish(slice, [...packWishIds]);
  }
  return out;
}

function enrichSlice(slice, pack) {
  return {
    ...slice,
    packId: pack.id,
    pack: pack.title,
    packName: pack.name,
    dramaScore: dramaScore(slice),
  };
}

function compareCardPrestige(a, b) {
  if (a.tier !== b.tier) return a.tier - b.tier;
  if (Boolean(a.isHero) !== Boolean(b.isHero)) return a.isHero ? 1 : -1;
  if (a.score !== b.score) return a.score - b.score;
  const dramaDiff = (a.dramaScore ?? 0) - (b.dramaScore ?? 0);
  if (dramaDiff !== 0) return dramaDiff;
  return a.personId - b.personId;
}

function computeOmen(peakTier, random) {
  let hasUpgradeFakeout = false;
  let omenTier = peakTier;
  if (peakTier === 4 && random() < 0.65) {
    // UR "金变彩" surprise: starts telegraphing SSR on tear seam
    hasUpgradeFakeout = true;
    omenTier = 3;
  } else if (peakTier === 3 && random() < 0.25) {
    // SSR "紫变金" surprise: starts telegraphing SR on tear seam
    hasUpgradeFakeout = true;
    omenTier = 2;
  }
  return {
    peakTier,
    peakRarity: GRADES[peakTier],
    omenTier,
    omenRarity: GRADES[omenTier],
    hasUpgradeFakeout,
  };
}

function findHighDramaIndex(cards) {
  let bestIdx = -1;
  let bestDrama = HIGH_DRAMA_THRESHOLD - 1;
  for (let i = 0; i < cards.length; i++) {
    const d = cards[i].dramaScore ?? 0;
    if (d > bestDrama || (d === bestDrama && bestIdx !== -1)) {
      bestDrama = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function openPack(
  idOrName = "sg_all",
  {
    random = null,
    seed = null,
    level = 1,
    rareOnly = false,
    famousOnly = false,
    yearRange = null,
    ageMonthsRange = null,
    female = null,
    minAttr = null,
    provinces = null,
    minTier = 0,
    famousBoost = 1,
    isFirstDraw = false,
    pityR = 0,
    pitySR = 0,
    minDrama = 0,
    ownedKeys = new Set(),
    recentWishes = [],
  } = {}
) {
  const pack = findPack(idOrName);
  const rng = resolveRandom(random, seed);
  const owned = new Set(ownedKeys || []);
  const filters = normalizeFilters({ yearRange, ageMonthsRange, female, minAttr, provinces, minTier });

  // First single draw of a brand-new player is always an evocative N-tier mortal slice,
  // establishing the 50,000,000-mortal baseline before legends appear.
  const tier = isFirstDraw && !rareOnly && !famousOnly && !filters.hasThemeFilters
    ? 0
    : rollTier(rng, level, {
        rareOnly,
        famousOnly,
        minTier: filters.minTier,
        pityR,
        pitySR,
        female: filters.female,
      });

  const slice = drawSingleSlice(pack, {
    tier,
    random: rng,
    ownedKeys: owned,
    packSliceKeys: null,
    packPersonIds: null,
    filters,
    famousOnly,
    famousBoost,
    minDrama,
  });

  return enrichSlice(deduplicateWish(slice, recentWishes), pack);
}

export function openBoosterPack(
  idOrName = "sg_all",
  {
    count = DEFAULT_CARDS_PER_PACK,
    random = null,
    seed = null,
    level = 1,
    rareOnly = false,
    famousOnly = false,
    urOnly = false,
    region = null,
    professionNames = null,
    yearRange = null,
    ageMonthsRange = null,
    female = null,
    minAttr = null,
    provinces = null,
    minTier = 0,
    famousBoost = 1,
    isFirstDraw = false,
    pityR = 0,
    pitySR = 0,
    minDrama = 0,
    ownedKeys = new Set(),
    recentWishes = [],
  } = {}
) {
  const pack = { ...findPack(idOrName) };
  if (region || professionNames) {
    pack.eligibleHeroes = HERO_LIST.filter((hero) => (!region || hero.province === region)
      && (!professionNames || professionNames.includes(hero.name)));
    if (!pack.eligibleHeroes.length) throw new Error("该主题缺少可抽取的人物");
    if (region) Object.assign(pack, { region, provinces: [region] });
  }

  const filters = normalizeFilters({
    yearRange,
    ageMonthsRange,
    female,
    minAttr,
    provinces: provinces || (region ? [region] : null),
    minTier,
  });

  const rng = resolveRandom(random, seed);
  const cardCount = clamp(Math.floor(Number(count) || DEFAULT_CARDS_PER_PACK), 1, 50);

  // Validate level upfront even on scripted first draw
  oddsFor(level);

  const owned = new Set(ownedKeys || []);
  const packSliceKeys = new Set();
  const packPersonIds = new Set();
  const packWishIds = new Set();
  const wishWindow = Array.isArray(recentWishes)
    ? recentWishes.filter((id) => Number.isSafeInteger(id) && id > 0)
    : [];

  const cards = [];

  const recordCard = (rawSlice) => {
    if (urOnly && (rawSlice.rarity !== "UR" || !rawSlice.isHero)) {
      throw new Error("UR 包只能抽取 UR 角色");
    }
    const deduped = dedupeCardWish(rawSlice, wishWindow, packWishIds);
    const enriched = enrichSlice(deduped, pack);
    packSliceKeys.add(enriched.sliceKey);
    owned.add(enriched.sliceKey);
    packPersonIds.add(enriched.personId);
    if (enriched.wishId > 0) {
      packWishIds.add(enriched.wishId);
      wishWindow.push(enriched.wishId);
    }
    cards.push(enriched);
    return enriched;
  };

  if (isFirstDraw && !professionNames && !rareOnly && !famousOnly && !urOnly && !filters.hasThemeFilters) {
    // Brand-new player's first booster pack:
    // Slots 0..count-2 are evocative N mortals (establishing the 50M baseline);
    // Final slot is a standout R / high-drama mortal so the player immediately feels rising cadence!
    if (cardCount === 1) {
      const slice = pickMortalSlice(0, pack, {
        random: rng,
        ownedKeys: owned,
        packSliceKeys,
        packPersonIds,
        filters,
        minDrama: Math.max(minDrama, 2),
      });
      recordCard(slice);
    } else {
      const ordinaryCount = cardCount - 1;
      for (let i = 0; i < ordinaryCount; i++) {
        // Mix grounded everyday mortals with evocative higher-drama N mortals
        const slotDrama = i >= Math.floor(ordinaryCount / 2) ? Math.max(minDrama, 2) : 0;
        const slice = pickMortalSlice(0, pack, {
          random: rng,
          ownedKeys: owned,
          packSliceKeys,
          packPersonIds,
          filters,
          minDrama: slotDrama,
        });
        recordCard(slice);
      }
      const finale = pickMortalSlice(1, pack, {
        random: rng,
        ownedKeys: owned,
        packSliceKeys,
        packPersonIds,
        filters,
        minDrama: Math.max(minDrama, HIGH_DRAMA_THRESHOLD),
      });
      recordCard(finale);
    }
  } else {
    let activePityR = Math.max(0, Number(pityR) || 0);
    let activePitySR = Math.max(0, Number(pitySR) || 0);
    let remainingMinDrama = Math.max(0, Number(minDrama) || 0);

    for (let i = 0; i < cardCount; i++) {
      const tier = urOnly
        ? GRADES.indexOf("UR")
        : rollTier(rng, level, {
            rareOnly,
            famousOnly,
            minTier: filters.minTier,
            pityR: activePityR,
            pitySR: activePitySR,
            female: filters.female,
          });
      if (tier >= 1) activePityR = 0;
      if (tier >= 2) activePitySR = 0;

      const slotMinDrama = remainingMinDrama > 0 && !famousOnly && !filters.hasThemeFilters && (tier <= 1 || i === cardCount - 1)
        ? remainingMinDrama
        : 0;

      const draw = professionNames
        ? (p, options) => pickHeroSlice(options.tier, p, options)
        : drawSingleSlice;
      const slice = draw(pack, {
        tier,
        random: rng,
        ownedKeys: owned,
        packSliceKeys,
        packPersonIds,
        filters,
        famousOnly,
        famousBoost,
        minDrama: slotMinDrama,
      });

      const card = recordCard(slice);
      if (remainingMinDrama > 0 && card.dramaScore >= remainingMinDrama) {
        remainingMinDrama = 0;
      }
    }
  }

  // Back-loaded suspense ordering:
  // Ordinary lower-tier/lower-score cards come first (0..count-2);
  // Peak card (highest tier -> isHero -> score -> dramaScore) is ALWAYS placed in final slot!
  cards.sort(compareCardPrestige);

  const peakIndex = cards.length - 1;
  const peakCard = cards[peakIndex];
  const omen = computeOmen(peakCard.tier, rng);
  const highDramaIndex = findHighDramaIndex(cards);

  return {
    cards,
    pack: {
      ...findPack(idOrName),
      cardsPerPack: cards.length,
    },
    count: cards.length,
    peakIndex,
    peakTier: omen.peakTier,
    peakRarity: omen.peakRarity,
    omenTier: omen.omenTier,
    omenRarity: omen.omenRarity,
    hasUpgradeFakeout: omen.hasUpgradeFakeout,
    highDramaIndex,
    seed: seed ?? null,
  };
}

export function previewHeroSlice(rarity = "UR", heroId = null, packId = "sg_all", random = Math.random) {
  const pack = findPack(packId);
  if (heroId) {
    const hero = HERO_LIST.find((h) => h.heroId === heroId);
    if (hero) {
      const slice = drawSnapshotForIdentity({ ...hero, isHero: true }, random, null);
      return enrichSlice(slice, pack);
    }
  }
  const tier = GRADES.indexOf(rarity);
  const resolvedTier = tier >= 2 ? tier : 4;
  const curatedPool = HERO_LIST.filter((h) => h.tier === resolvedTier && h.curated && (!pack.filterFaction || h.faction === pack.filterFaction));
  const pool = curatedPool.length ? curatedPool : HERO_LIST.filter((h) => h.tier === resolvedTier);
  const hero = pick(pool, random);
  const slice = drawSnapshotForIdentity({ ...hero, isHero: true }, random, null);
  return enrichSlice(slice, pack);
}

export { loadSlice, SANGUO_PACKS, HERO_LIST };
