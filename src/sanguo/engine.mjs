// Unified simulation, causal attribute/talent engine, and life-slice snapshot builder
// for 「拾卷 · 三国演义 · 五千万分之一」.
// Every card — whether Zhuge Liang at Wuzhang Plains or an unnamed 19-year-old boatman
// on the Yangtze in 208 AD — is a deterministic slice `personId:ageMonths` in one 50M universe.

import {
  ATTRIBUTES,
  BODY_TALENT_IDS,
  EARLY_TALENTS,
  EPOCH_BANDS,
  HAN_FEMALE_MILK,
  HAN_FEMALE_SINGLE,
  HAN_MALE_MILK,
  HAN_MALE_SINGLE,
  HAN_SURNAMES,
  MARTIAL_TALENT_IDS,
  MIND_TALENT_IDS,
  NANZHONG_NAMES,
  PROVINCES,
  PROVINCE_BY_NAME,
  RARITIES,
  REGULAR_TALENTS,
  STEPPE_NAMES,
  TALENTS,
  TOTAL_BIG,
  TOTAL_POPULATION,
  chapterEventFor,
  chapterToYear,
  clamp,
  formatReignYear,
  inverseModTotal,
  pick,
  provinceFactionAt,
  randomFor,
  weighted,
  yearToChapterInfo,
} from "./world-data.mjs";
import { HERO_BY_CODE, HERO_BY_PERSON_ID, HERO_LIST } from "./hero-profiles.mjs";
import { WISH_BY_ID, deduplicateWish, pickWishForSlice } from "./wishes.mjs";

const HERO_COUNT = HERO_LIST.length; // 1,203

// --- Gompertz adult mortality & lifespan distribution (calibrated for Late Han / Three Kingdoms) ---
const GOMPERTZ_B = 0.095;
const GOMPERTZ_SHIFT = 5.2;

function gompertzAge(meanYears, u) {
  const c = Math.exp(-GOMPERTZ_B * (meanYears + GOMPERTZ_SHIFT));
  return Math.log(Math.exp(15 * GOMPERTZ_B) - Math.log(Math.max(1e-12, u)) / c) / GOMPERTZ_B;
}

function gompertzSurvival(years, meanYears) {
  if (years <= 15) return 1;
  const c = Math.exp(-GOMPERTZ_B * (meanYears + GOMPERTZ_SHIFT));
  return Math.exp(-c * (Math.exp(GOMPERTZ_B * years) - Math.exp(15 * GOMPERTZ_B)));
}

export function lifespanSurvival(months) {
  if (months < 1) return 1;
  if (months >= 112 * 12) return 0;
  const underFiveSurv = 1 - Math.sqrt(Math.min(1, months / 59));
  const youthFrac = clamp((months - 59) / 120, 0, 1);
  const youngSurv = 1 - (Math.sqrt(0.64 + 0.8 * youthFrac) - 0.8) / 0.4;
  const years = (months + 0.5) / 12;
  let survival = 0;
  for (const band of EPOCH_BANDS) {
    const share = band.count / TOTAL_POPULATION;
    const infantRate = band.underFive * 0.36;
    const youngRate = band.young * 0.7;
    const adult = months < 180
      ? 1
      : 0.485 * gompertzSurvival(years, band.adultMean + 1.5) +
        0.515 * gompertzSurvival(years, band.adultMean - 1.5);
    survival += share * (infantRate * underFiveSurv + youngRate * youngSurv + (1 - infantRate - youngRate) * adult);
  }
  return clamp(survival, 0, 1);
}

// Lifespan rarity bands in turbulent Han-End / Three Kingdoms (75+ already rare!).
export function lifespanTier(months) {
  if (months === null || months === undefined) return 0;
  const years = months / 12;
  if (years >= 100) return 4;
  if (years >= 90) return 3;
  if (years >= 80) return 2;
  if (years >= 72) return 1;
  return 0;
}

export function lifespanPlacement(months) {
  if (months === null || months === undefined) return null;
  const longer = lifespanSurvival(months);
  const rank = clamp(1 + Math.round(longer * TOTAL_POPULATION), 1, TOTAL_POPULATION);
  const exceeded = clamp((TOTAL_POPULATION - rank) * 100 / TOTAL_POPULATION, 0, 99.9999);
  return { rank, total: TOTAL_POPULATION, exceededPercent: exceeded };
}

// --- Rank <-> Score <-> Tier math across 50,000,000 ---
const R_CUTOFF = RARITIES[1].threshold; // 500,000 (top 1%)

export function tierForRank(rank) {
  for (let i = RARITIES.length - 1; i >= 0; i--) {
    if (rank <= RARITIES[i].threshold) return i;
  }
  return 0;
}

// 0..98 for bottom 99% (percentile); 99+ uses logarithmic scale (~10 pts per decade, reaching ~170 at rank 1).
export function scoreForRank(rank) {
  const r = clamp(Math.round(rank), 1, TOTAL_POPULATION);
  if (r > R_CUTOFF) {
    return clamp(Math.floor(((TOTAL_POPULATION - r) / TOTAL_POPULATION) * 99), 0, 98);
  }
  // Map rank 500,000 -> 99, rank 5,000 -> 122, rank 200 -> 139, rank 15 -> 153, rank 1 -> 170
  return Math.min(172, Math.floor(99 + 12.4 * Math.log10(R_CUTOFF / r) + 1e-9));
}

export function rankForScore(score) {
  if (score <= 98) {
    const pct = clamp((score + 0.5) / 99, 0.0001, 0.9899);
    return clamp(Math.round(TOTAL_POPULATION * (1 - pct)), R_CUTOFF + 1, TOTAL_POPULATION);
  }
  return clamp(Math.round(R_CUTOFF * 10 ** ((99 - score) / 12.4)), 1, R_CUTOFF);
}

export function percentileOfRank(rank) {
  return clamp(((TOTAL_POPULATION - rank) * 100) / TOTAL_POPULATION, 0, 99.9999);
}

export function rankForPercentile(pct) {
  return clamp(Math.round(TOTAL_POPULATION * (1 - clamp(pct, 0, 99.9999) / 100)), 1, TOTAL_POPULATION);
}

export function exceededPercent(rank) {
  const pct = percentileOfRank(rank);
  return pct >= 99.99 ? pct.toFixed(4) : pct.toFixed(2);
}

// --- Geometric mean Card Score (cardX) & calibrated population thresholds ---
// Piecewise log-calibrated against the live 50,000,000 mortal + 1,203 Romance hero universe (136 talents):
//   N (1..99):   exact 99-quantile cutoffs across ordinary mortals (~500k per point; median 50 ≈ #25M)
//   R (100..119): X <= 2,090,000 (~673k–718k total >= 100)
//   SR (120..139): X <= 885,000 (~48k total >= 120)
//   SSR (140..159): X <= 225,000 (~1.62k total >= 140; 10 UR + 147 SSR heroes + ~1.5k gifted SSR mortals)
//   UR (160..174): X <= 24,000 (reserved for the 10 Romance UR legends; mortals cap at 159)
const X_R = 2_090_000;
const X_SR = 885_000;
const X_SSR = 225_000;
const X_UR = 24_000;
const LOG_XR = Math.log(X_R);
const LOG_XSR = Math.log(X_SR);
const LOG_XSSR = Math.log(X_SSR);
const LOG_XUR = Math.log(X_UR);
const MAX_HIST_SCORE = 176;

export const CARD_SCORE_THRESHOLDS = [0, 100, 120, 140, 160];

// 98 descending cardX cutoffs partitioning ordinary N-tier mortals (x > X_R) uniformly into scores 1..99.
// Empirically calibrated from 120,000 live ordinary mortal snapshots (136-talent catalog).
const N_SCORE_X = [
  39557614, 37503769, 36051804, 34887011, 33869329, 33007739, 32180891, 31444201, 30736931, 30072005,
  29432208, 28805206, 28202066, 27633906, 27076274, 26528158, 25963053, 25406938, 24827635, 24288401,
  23744802, 23186870, 22624625, 22097342, 21556011, 21014924, 20483625, 19948103, 19483030, 18987354,
  18546180, 18105190, 17692732, 17292409, 16926570, 16560093, 16232732, 15900250, 15581644, 15289458,
  14985203, 14695323, 14425729, 14142889, 13859249, 13596010, 13342566, 13079438, 12831037, 12592153,
  12345505, 12111066, 11879213, 11641032, 11398294, 11170753, 10944703, 10711429, 10500572, 10287976,
  10076348, 9866673, 9648372, 9443594, 9239688, 9034499, 8846808, 8641123, 8444919, 8246532,
  8061020, 7873948, 7692982, 7508019, 7317181, 7138385, 6957872, 6764926, 6579454, 6389680,
  6204124, 6025119, 5829109, 5653398, 5468587, 5284313, 5093730, 4916589, 4719897, 4530234,
  4332502, 4133599, 3910296, 3696070, 3453497, 3192777, 2901393, 2565887,
];

// Stratified empirical mortal score histogram across scores 0..159 (normalized to exact ORDINARY_POPULATION
// = 50,000,000 - 1,203 = 49,998,797; 0 mortals at score >= 160). Calibrated from 199,000 stratified live
// snapshots (all 1,500 SSR gifted × 6 ages + 30k SR gifted + 40k R gifted + 120k ordinary mortals).
export const MORTAL_SCORE_HISTOGRAM = Object.freeze([
  0, 470841, 485221, 487275, 495903, 495903, 481934, 500423, 509051, 507407,
  498779, 491384, 483578, 482756, 457283, 469608, 463857, 500423, 478647, 531237,
  475360, 461391, 503299, 492616, 477004, 499190, 480291, 488508, 539454, 463857,
  521376, 471252, 504531, 510283, 518911, 490973, 514803, 477004, 493438, 488919,
  496314, 496314, 469608, 460159, 535345, 528361, 496725, 496725, 525074, 485632,
  485632, 513570, 473717, 479058, 520555, 501244, 497958, 485237, 524334, 475442,
  478415, 468506, 478264, 488239, 507236, 495878, 514280, 463631, 523774, 494111,
  526105, 460811, 518217, 481521, 491122, 514125, 490312, 481619, 533203, 493761,
  495388, 506428, 493097, 531103, 477141, 488063, 515889, 515530, 466747, 529402,
  507608, 494888, 515600, 537206, 486778, 517540, 508654, 543894, 557061, 579916,
  89896, 82311, 76723, 60553, 49431, 48623, 39463, 27727, 31862, 25070,
  25105, 20750, 17549, 13525, 13482, 10665, 11275, 8498, 6087, 6399,
  8673, 6603, 5905, 6048, 4945, 3979, 2977, 2876, 1920, 1816,
  1306, 969, 690, 570, 363, 253, 145, 120, 66, 51,
  66, 25, 10, 29, 61, 106, 146, 143, 190, 184,
  158, 133, 84, 63, 39, 25, 16, 6, 3, 4,
]);

export function cardX(attributes, talents, lifeMonths, isHero = false) {
  let sum = 0;
  let count = 0;
  for (const attr of attributes) {
    sum += Math.log(Math.max(1, attr.rank));
    count++;
  }
  if (!isHero && lifeMonths !== null && lifeMonths !== undefined) {
    const lRank = 1 + lifespanSurvival(lifeMonths) * TOTAL_POPULATION;
    sum += Math.log(Math.max(1, lRank));
    count++;
  }
  for (const t of talents) {
    if (t.tier >= 1) {
      sum += Math.log(Math.max(1, t.rank));
      count++;
    }
  }
  return Math.exp(sum / Math.max(1, count));
}

function scoreExactForX(x) {
  const safeX = Math.max(1, x);
  if (safeX <= X_UR) {
    return clamp(160 + 10 * Math.log(safeX / X_UR) / Math.log(0.45), 160, 176.99);
  }
  if (safeX <= X_SSR) {
    return 140 + 20 * (LOG_XSSR - Math.log(safeX)) / (LOG_XSSR - LOG_XUR);
  }
  if (safeX <= X_SR) {
    return 120 + 20 * (LOG_XSR - Math.log(safeX)) / (LOG_XSR - LOG_XSSR);
  }
  if (safeX <= X_R) {
    return 100 + 20 * (LOG_XR - Math.log(safeX)) / (LOG_XR - LOG_XSR);
  }
  // N range (1..99): binary search descending N_SCORE_X cutoffs
  let lo = 0;
  let hi = N_SCORE_X.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (safeX <= N_SCORE_X[mid]) lo = mid + 1;
    else hi = mid;
  }
  const intScore = lo + 1; // 1..99
  const upperX = lo === 0 ? N_SCORE_X[0] * 1.35 : N_SCORE_X[lo - 1];
  const lowerX = lo === N_SCORE_X.length ? X_R : N_SCORE_X[lo];
  const frac = upperX > lowerX
    ? clamp((Math.log(upperX) - Math.log(safeX)) / (Math.log(upperX) - Math.log(lowerX)), 0, 0.9999)
    : 0.5;
  return intScore + frac;
}

export function scoreForX(x) {
  return clamp(Math.floor(scoreExactForX(x) + 1e-9), 1, MAX_HIST_SCORE);
}

export function tierForScore(score) {
  for (let i = CARD_SCORE_THRESHOLDS.length - 1; i >= 0; i--) {
    if (score >= CARD_SCORE_THRESHOLDS[i]) return i;
  }
  return 0;
}

// Peak-weighted continuous excellence score for Romance heroes:
// rewards signature mastery (top attributes + uncapped log-rank talent depth) so specialized
// legends (e.g. Zhuge Liang, Cao Cao) are not unfairly penalized for non-combat axes.
function heroComposite(attributes, talents) {
  const sorted = attributes.map((a) => a.score).sort((a, b) => b - a);
  const weightedAttr =
    sorted[0] * 0.34 +
    sorted[1] * 0.26 +
    sorted[2] * 0.15 +
    sorted[3] * 0.11 +
    sorted[4] * 0.08 +
    sorted[5] * 0.06;
  const talentMastery = talents.reduce((acc, t) => {
    const logR = Math.log10(Math.max(1, t.rank));
    return acc + Math.max(0.4, 7.6 - logR * 1.15);
  }, 0);
  return weightedAttr + talentMastery;
}

// --- Gifted Mortal Blocks (deterministic subset of the 50M ordinary population) ---
// Ensures rare ordinary prodigies (R / SR / SSR) naturally exist at fixed personIds!
const GIFT_MULT = 2654435761n;
const GIFT_OFFSET = 7919n;
const GIFT_INVERSE = inverseModTotal(GIFT_MULT);
// [tier, startSlot, count] across 50,000,000 slots:
// SSR gifted mortals: 1,500; SR gifted mortals: 45,000; R gifted mortals: 650,000
const GIFT_BLOCKS = [
  [3, 0, 1_500],
  [2, 1_500, 45_000],
  [1, 46_500, 650_000],
];

function giftSlot(indexBig) {
  return Number((GIFT_MULT * indexBig + GIFT_OFFSET) % TOTAL_BIG);
}

export function giftIdForTier(tier, u) {
  const block = GIFT_BLOCKS.find(([t]) => t === tier);
  if (!block) return 1 + Math.floor(u * TOTAL_POPULATION);
  const slot = block[1] + Math.floor(u * block[2]);
  return Number((((BigInt(slot) - GIFT_OFFSET + TOTAL_BIG) % TOTAL_BIG) * GIFT_INVERSE) % TOTAL_BIG) + 1;
}

function giftTierOf(personId) {
  const slot = giftSlot(BigInt(personId - 1));
  for (const [tier, first, count] of GIFT_BLOCKS) {
    if (slot >= first && slot < first + count) return tier;
  }
  return 0;
}

// --- Global Collision-Free Hero-Avoidance Talent Rank Bijection ---
// For every one of the 136 talents, collect the exact sorted unique ranks held by the 1,203 heroes.
export const HERO_TAKEN_RANKS = Object.freeze((() => {
  const buckets = Array.from({ length: TALENTS.length }, () => []);
  for (const hero of HERO_LIST) {
    for (const t of hero.talents) {
      if (t.i >= 0 && t.i < TALENTS.length) {
        buckets[t.i].push(t.rank);
      }
    }
  }
  return buckets.map((arr) => Int32Array.from([...new Set(arr)].sort((a, b) => a - b)));
})());

// Strictly order-preserving O(log k) bijection mapping rawRank in 1..TOTAL_POPULATION onto
// the complement of takenSorted so NO mortal can EVER collide with any hero's talent rank!
export function skipTakenRanks(rawRank, takenSorted) {
  if (!takenSorted || !takenSorted.length) return rawRank;
  let lo = 0;
  let hi = takenSorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (takenSorted[mid] - mid <= rawRank) lo = mid + 1;
    else hi = mid;
  }
  return Math.min(TOTAL_POPULATION, rawRank + lo);
}

const naturalAttrRank = (attr, indexBig) => Number((attr.multiplier * indexBig + attr.offset) % TOTAL_BIG) + 1;
const rawTalentRank = (talent, indexBig) => Number((talent.multiplier * indexBig + talent.offset) % TOTAL_BIG) + 1;
const naturalTalentRank = (talent, indexBig) => skipTakenRanks(rawTalentRank(talent, indexBig), HERO_TAKEN_RANKS[talent.id]);

// Build deterministic standout overrides for a gifted mortal so their rarity is genuinely earned.
const giftOverrideCache = new Map();
function giftOverridesFor(personId) {
  const tier = giftTierOf(personId);
  if (!tier) return null;
  if (giftOverrideCache.has(personId)) return giftOverrideCache.get(personId);

  const rng = randomFor(personId, 0x91f70001);
  const attrMap = new Map();
  const talentMap = new Map();

  // Pick standout attributes (body/intellect/charm first so they hold across ages) + innate talents (minAge=0).
  const innateTalents = REGULAR_TALENTS.filter((t) => t.minAge === 0);
  const eligibleAttrs = [0, 1, 4, 2, 5];
  const shuffledAttrs = eligibleAttrs.slice(0, 3).sort(() => rng() - 0.5).concat(eligibleAttrs.slice(3).sort(() => rng() - 0.5));
  const attrCount = tier === 3 ? 2 : tier === 2 ? 1 : 2;
  const talentCount = tier === 3 ? 2 : tier === 2 ? 2 : 1;

  for (let k = 0; k < attrCount; k++) {
    const ax = shuffledAttrs[k];
    const targetRank = tier === 3
      ? 24 + Math.floor(rng() * 170)
      : tier === 2
        ? 600 + Math.floor(rng() * 4200)
        : 20_000 + Math.floor(rng() * 340_000);
    attrMap.set(ax, targetRank);
  }

  const chosenTalents = innateTalents.slice().sort(() => rng() - 0.5);
  for (let k = 0; k < talentCount; k++) {
    const t = chosenTalents[k];
    const rawTarget = tier === 3
      ? 24 + Math.floor(rng() * 170)
      : tier === 2
        ? 500 + Math.floor(rng() * 4300)
        : 18_000 + Math.floor(rng() * 320_000);
    // Avoid colliding with any hero rank for this talent!
    talentMap.set(t.id, skipTakenRanks(rawTarget, HERO_TAKEN_RANKS[t.id]));
  }

  const result = { tier, attrMap, talentMap };
  if (giftOverrideCache.size > 2000) giftOverrideCache.delete(giftOverrideCache.keys().next().value);
  giftOverrideCache.set(personId, result);
  return result;
}

// --- Mortal Identity Generation (deterministic for every personId in 1..50,000,000) ---
function generateMortalName(provinceName, female, rng) {
  if (provinceName === "南中") {
    return pick(female ? NANZHONG_NAMES.female : NANZHONG_NAMES.male, rng);
  }
  if (provinceName === "塞北") {
    return pick(female ? STEPPE_NAMES.female : STEPPE_NAMES.male, rng);
  }
  const surname = pick(HAN_SURNAMES, rng);
  const styleRoll = rng();
  if (styleRoll < 0.12) {
    // Milk name / colloquial name (very vivid for peasants & children)
    const milk = pick(female ? HAN_FEMALE_MILK : HAN_MALE_MILK, rng);
    return rng() < 0.5 ? surname + milk.slice(-1) : surname + milk;
  }
  const pool = female ? HAN_FEMALE_SINGLE : HAN_MALE_SINGLE;
  if (styleRoll < 0.82) {
    // Classic Eastern Han single-character given name (~70%!)
    return surname + pick(pool, rng);
  }
  const a = pick(pool, rng);
  let b = pick(pool, rng);
  if (b === a) b = pick(pool, rng);
  return surname + a + b;
}

function mortalOccupation(province, ageMonths, year, female, rng) {
  const ageYears = ageMonths / 12;
  if (ageYears < 5) return "襁褓幼童";
  if (ageYears < 13) {
    if (female) return pick(["采桑女童", "牧鹅女童", "乡间女孩", "帮厨女童", "织坊学徒"], rng);
    return pick(["牧童", "塾童", "拾穗孩童", "铁匠铺小厮", "渡口帮工童"], rng);
  }
  const urbanCities = new Set(["洛阳", "长安", "许昌", "邺城", "成都", "建业", "襄阳", "吴郡", "下邳"]);
  const isUrban = urbanCities.has(province.place) || rng() < 0.22;

  if (female) {
    const femaleJobs = isUrban
      ? ["丝绸织娘", "刺绣绣娘", "茶肆女掌柜", "酒肆厨娘", "药铺抓药妇", "乐坊琴女", "针黹女工", "接生稳婆", "市集布贩"]
      : ["桑蚕织妇", "农家主妇", "采茶女", "渔家女", "纺纱织女", "采药村姑", "磨坊帮工", "养蚕妇人"];
    return pick(femaleJobs, rng);
  }

  // Wartime conscription / logistics surge in major conflict eras
  if (year >= 184 && ageYears >= 16 && ageYears <= 45 && rng() < 0.24) {
    return pick(["守城卒伍", "运粮民夫", "乡勇义兵", "驿站信使", "军械铁匠", "马厩饲夫", "屯田兵卒", "哨探斥候"], rng);
  }
  if (isUrban && rng() < 0.45) {
    return pick(["竹简抄书吏", "县衙小吏", "乡间蒙师", "市井商贩", "行脚货郎", "酒肆伙计", "茶棚茶博士", "说书闲人", "药铺学徒", "漆器匠人", "算卦游方人", "商船账房"], rng);
  }
  return pick(province.jobs, rng);
}

export function identityOf(personId) {
  const id = clamp(Math.floor(Number(personId) || 1), 1, TOTAL_POPULATION);
  const hero = HERO_BY_PERSON_ID.get(id);
  if (hero) {
    return { ...hero, isHero: true };
  }

  const rng = randomFor(id, 0x243f6a88);
  const band = EPOCH_BANDS.find((b) => id >= b.startId && id <= b.endId) || EPOCH_BANDS[0];
  const frac = (id - band.startId) / Math.max(1, band.count);
  const spanMonths = (band.end - band.start + 1) * 12;
  const birthMonth = band.start * 12 + Math.floor(frac * spanMonths);
  const birth = Math.floor(birthMonth / 12);
  const month = birthMonth - birth * 12;

  const provinceObj = weighted(
    PROVINCES.map((p) => [p.weights[band.index], p]),
    rng
  );
  const place = pick(provinceObj.places, rng);
  const female = rng() < 0.485;
  const name = generateMortalName(provinceObj.name, female, rng);

  // Lifespan from infant + youth + wartime Gompertz adult survival.
  // Keep realistic mortality (~16% infant/child, ~84% youth/adult/elder) so draws showcase vivid Three Kingdoms lives.
  const mortRoll = rng();
  const infantRate = band.underFive * 0.36;
  const youngRate = band.young * 0.7;
  let lifeMonths;
  if (mortRoll < infantRate) {
    lifeMonths = 3 + Math.floor(57 * rng() ** 1.4);
  } else if (mortRoll < infantRate + youngRate) {
    lifeMonths = 60 + Math.floor(120 * rng());
  } else {
    const adultYears = gompertzAge(band.adultMean + (female ? 1.5 : -1.5), rng());
    lifeMonths = clamp(Math.round(adultYears * 12), 180, 110 * 12);
  }

  // Ensure slice stays inside the active Three Kingdoms window (up to 285 AD)
  const capMonths = Math.max(6, (285 - birth) * 12);
  const maxAgeMonths = Math.max(1, Math.min(lifeMonths - 1, capMonths));

  return {
    personId: id,
    isHero: false,
    name,
    female,
    birth,
    month,
    birthMonth,
    lifeMonths,
    maxAgeMonths,
    epochIndex: band.index,
    epochLabel: band.label,
    province: provinceObj.name,
    region: provinceObj.region,
    place,
    packFaction: provinceObj.packFaction,
    defaultScene: provinceObj.scene,
    characterType: "汉末苍生",
  };
}

// --- Talents for a Life Slice ---
function talentsForSlice(identity, ageMonths, year) {
  if (identity.isHero) {
    return identity.talents
      .filter((t) => ageMonths >= (t.fromAge ?? 0))
      .map((t) => {
        const meta = TALENTS[t.i] || TALENTS[0];
        return {
          i: meta.id,
          name: meta.name,
          rank: t.rank,
          tier: tierForRank(t.rank),
          rarity: RARITIES[tierForRank(t.rank)].key,
          early: false,
          description: meta.description,
          examples: meta.examples,
        };
      });
  }

  const indexBig = BigInt(identity.personId - 1);
  const gift = giftOverridesFor(identity.personId);
  const out = [];

  for (const t of REGULAR_TALENTS) {
    if (ageMonths < t.minAge) continue;
    const rank = gift?.talentMap.get(t.id) ?? naturalTalentRank(t, indexBig);
    if (rank <= R_CUTOFF) {
      const tier = tierForRank(rank);
      out.push({
        i: t.id,
        name: t.name,
        rank,
        tier,
        rarity: RARITIES[tier].key,
        early: false,
        description: t.description,
        examples: t.examples,
      });
    }
  }

  // Rare "生得太早" anachronistic talent easter egg for mortals >= 12 years old
  if (ageMonths >= 144) {
    const lucky = randomFor(identity.personId, 0x7e1a0c31)() < 0.018;
    let bestEarly = null;
    for (const t of EARLY_TALENTS) {
      const rank = naturalTalentRank(t, indexBig);
      if (rank <= RARITIES[2].threshold || (lucky && rank <= R_CUTOFF)) {
        if (!bestEarly || rank < bestEarly.rank) {
          const tier = tierForRank(rank);
          bestEarly = {
            i: t.id,
            name: t.name,
            rank,
            tier,
            rarity: RARITIES[tier].key,
            early: true,
            sinceYear: t.sinceYear,
            description: t.description,
            examples: t.examples,
          };
        }
      }
    }
    if (bestEarly) out.push(bestEarly);
  }

  return out.sort((a, b) => a.rank - b.rank);
}

// --- Hard Causal Luck Cap (no infant dying at age 2 can have 95 Fortune!) ---
function luckCapForLife(lifeMonths) {
  if (lifeMonths === null || lifeMonths === undefined) return 175;
  if (lifeMonths < 36) return 48;
  if (lifeMonths < 120) return 85;
  if (lifeMonths < 240) return 96;
  return 175;
}

function talentFloorPct(talents, idSet) {
  let floor = 0;
  for (const t of talents) {
    if (!idSet.has(t.i)) continue;
    const f = [0, 74, 88, 96, 99.1][t.tier] || 0;
    if (f > floor) floor = f;
  }
  return floor;
}

// --- Causal 6-Axis Attributes: [体魄, 才智, 武勇, 声望, 风仪, 气运] ---
function attributesForHero(identity, ageMonths, stage, talents) {
  const rng = randomFor(identity.personId, 0x4a17c3);
  const ageYears = ageMonths / 12;
  const lifeYears = identity.lifeMonths / 12;

  if (identity.curated) {
    const scores = identity.curated.base.slice();
    if (stage?.mods) {
      for (const [axisKey, val] of Object.entries(stage.mods)) {
        scores[Number(axisKey)] = val;
      }
    }
    // Age-based natural adjustment if drawn very young outside a specific stage mod
    if (ageYears < 14 && stage?.mods?.[2] === undefined) {
      scores[2] = Math.min(scores[2], 58);
    }
    const defaultWhy = [
      `参考其一生寿考（约 ${Math.round(lifeYears)} 岁）与演义沙场/政务负荷。`,
      "参考《三国演义》中计谋、治政或学识表现。",
      "参考《三国演义》阵前搏杀、统兵勇略与兵器造诣。",
      `在五千万汉末三国生灵中，演义声望位列前 ${identity.fameRank} 位。`,
      "参考史书与演义对其相貌、仪度与气场的描写。",
      "参考其一生际遇、成败转折与寿数长短。",
    ];
    return ATTRIBUTES.map((attr, i) => {
      const s = clamp(Math.round(scores[i]), 5, 172);
      const rank = i === 3 && !stage?.mods?.[3]
        ? Math.min(rankForScore(s), identity.fameRank)
        : rankForScore(s);
      const finalScore = i === 3 && !stage?.mods?.[3] ? Math.max(s, scoreForRank(rank)) : s;
      return {
        index: i,
        name: attr.name,
        score: finalScore,
        rank,
        tier: tierForRank(rank),
        rarity: RARITIES[tierForRank(rank)].key,
        basis: identity.curated.why?.[i] || defaultWhy[i],
      };
    });
  }

  // Synthesized causal attributes for the other ~1,150 Romance characters
  const tierBonus = identity.tier === 3 ? 24 : 8; // SSR vs SR baseline lift
  const jitter = (span) => (rng() - 0.5) * span;
  const arch = identity.archetype;

  let body = clamp(62 + (lifeYears - 48) * 0.65 + (arch === "general" || arch === "naval" || arch === "warriorLady" ? 36 : arch === "lord" ? 16 : 4) + tierBonus * 0.6 + jitter(18), 28, 152);
  let mind = clamp(58 + (arch === "strategist" || arch === "scholar" || arch === "minister" ? 44 : arch === "doctor" || arch === "mystic" ? 38 : arch === "lord" ? 26 : arch === "lady" ? 18 : 6) + tierBonus * 0.65 + jitter(20), 26, 154);
  let martial = clamp(42 + (arch === "general" || arch === "naval" ? 56 : arch === "warriorLady" ? 46 : arch === "lord" ? 24 : arch === "strategist" ? 4 : -8) + tierBonus * 0.65 + jitter(22), 14, 156);
  let charm = clamp(58 + (arch === "lady" ? 44 : arch === "scholar" ? 26 : arch === "lord" ? 22 : arch === "strategist" || arch === "minister" ? 18 : 10) + tierBonus * 0.4 + jitter(24), 24, 154);
  let luck = clamp(54 + (lifeYears - 48) * 0.75 - (identity.diedInNovel && lifeYears < 45 ? 16 : 0) + jitter(26), 16, 146);

  // Youth / near-end causal adjustments
  if (ageYears < 15) {
    martial = Math.min(martial, 52);
  }
  if (identity.lifeMonths - ageMonths <= 12 && identity.diedInNovel) {
    luck = Math.min(luck, 46);
  }
  luck = Math.min(luck, luckCapForLife(identity.lifeMonths));

  // Enforce consistency with character's own talents!
  const bodyFloor = talentFloorPct(talents, BODY_TALENT_IDS);
  const mindFloor = talentFloorPct(talents, MIND_TALENT_IDS);
  const martialFloor = talentFloorPct(talents, MARTIAL_TALENT_IDS);
  if (bodyFloor >= 88) body = Math.max(body, 108);
  if (mindFloor >= 88) mind = Math.max(mind, 110);
  if (martialFloor >= 88) martial = Math.max(martial, 112);

  // Fame directly anchored to 1..1203 rank (lower if drawn before debut age!)
  const debutAgeYears = Math.max(16, chapterToYear(identity.firstChapter) - identity.birth);
  const fameRank = ageYears < debutAgeYears - 2
    ? Math.min(TOTAL_POPULATION, identity.fameRank * 45)
    : identity.fameRank;
  const fameScore = scoreForRank(fameRank);

  const scores = [body, mind, martial, fameScore, charm, luck];
  const bases = [
    `参考其约 ${Math.round(lifeYears)} 岁寿数与「${identity.identity}」的体能负荷。`,
    `依其演义定位（${identity.identity}）与谋略/学识天赋综合推演。`,
    `依其演义武职定位、年龄（${Math.floor(ageYears)} 岁）与兵刃天赋推演。`,
    `《三国演义》第 ${identity.firstChapter} 回登场人物，声望在五千万生灵中名列前茅。`,
    "参考人物出身、仪态与年龄气度综合估算。",
    identity.diedInNovel
      ? `演义第 ${identity.lastChapter} 回载其亡故，结合约 ${Math.round(lifeYears)} 岁寿数估算乱世气运。`
      : `结合约 ${Math.round(lifeYears)} 岁寿数与汉末乱世际遇估算。`,
  ];

  return ATTRIBUTES.map((attr, i) => {
    const score = clamp(Math.round(scores[i]), 5, 166);
    const rank = i === 3 ? fameRank : rankForScore(score);
    return {
      index: i,
      name: attr.name,
      score: i === 3 ? scoreForRank(rank) : score,
      rank,
      tier: tierForRank(rank),
      rarity: RARITIES[tierForRank(rank)].key,
      basis: bases[i],
    };
  });
}

function attributesForMortal(identity, ageMonths, year, role, talents) {
  const indexBig = BigInt(identity.personId - 1);
  const gift = giftOverridesFor(identity.personId);
  const ageYears = ageMonths / 12;
  const lifeYears = identity.lifeMonths / 12;
  const band = EPOCH_BANDS[identity.epochIndex] || EPOCH_BANDS[0];

  const rawRanks = ATTRIBUTES.map((attr, i) => gift?.attrMap.get(i) ?? naturalAttrRank(attr, indexBig));
  const rawPcts = rawRanks.map(percentileOfRank);

  // 1. 体魄: coupled to lifespan & body talents (children dying under 12 cannot hold gifted superhuman physique)
  const lifeDelta = lifeYears < 15 ? -10 : clamp((lifeYears - band.adultMean) * 0.65, -14, 22);
  const longevityFloor = lifeYears >= 95 ? 95 : lifeYears >= 85 ? 84 : lifeYears >= 75 ? 66 : 0;
  const bodyTalentFloor = lifeYears >= 12 ? talentFloorPct(talents, BODY_TALENT_IDS) : 0;
  const bodyPct = clamp(Math.max(longevityFloor, bodyTalentFloor, rawPcts[0] + lifeDelta), 1, lifeYears < 10 ? 78 : 98.9);
  const displacedBodyGift = rawRanks[0] <= R_CUTOFF && lifeYears < 12 ? rawRanks[0] : null;
  const bodyRank = rawRanks[0] <= R_CUTOFF && lifeYears >= 12 ? rawRanks[0] : rankForPercentile(bodyPct);

  // 2. 才智: coupled to cognitive/strategy talents & literate roles (absorbs displaced gifted-child slot as early brilliance)
  const mindTalentFloor = talentFloorPct(talents, MIND_TALENT_IDS);
  const literateBonus = /蒙师|抄书|太学|书院|账房|小吏|药铺|医/.test(role) ? 10 : 0;
  const mindPct = clamp(Math.max(mindTalentFloor, rawPcts[1] + literateBonus), 1, 98.9);
  const mindRank = rawRanks[1] <= R_CUTOFF
    ? rawRanks[1]
    : displacedBodyGift !== null
      ? displacedBodyGift
      : rankForPercentile(mindPct);

  // 3. 武勇: coupled to age, physique, martial talents, & military/hunter livelihood
  const martialTalentFloor = talentFloorPct(talents, MARTIAL_TALENT_IDS);
  const ageMartialMod = ageYears < 6 ? -38 : ageYears < 14 ? -18 : ageYears >= 65 ? -14 : 4;
  const roleMartialBonus = /卒|兵|弓手|猎手|猎户|铁匠|斥候|驯马/.test(role) ? 16 : 0;
  const martialPct = clamp(
    Math.max(ageYears >= 14 ? martialTalentFloor : 0, rawPcts[2] + (bodyPct - 50) * 0.28 + ageMartialMod + roleMartialBonus),
    1,
    ageYears < 12 ? 72 : 98.9
  );
  const martialRank = rawRanks[2] <= R_CUTOFF && ageYears >= 14 ? rawRanks[2] : rankForPercentile(martialPct);

  // 4. 声望: mortals never outrank the 1,203 named heroes; affected by city, age, & public role
  const majorCity = ["洛阳", "长安", "许昌", "邺城", "成都", "建业", "襄阳", "吴郡"].includes(identity.place);
  const publicRole = /蒙师|掌柜|说书|货郎|账房|小吏|稳婆|医|游方|商/.test(role);
  const ageFameMod = ageYears < 8 ? -20 : ageYears < 18 ? -8 : Math.min(12, (ageYears - 18) * 0.35);
  const famePct = clamp(rawPcts[3] * 0.72 + (majorCity ? 10 : 0) + (publicRole ? 14 : -4) + ageFameMod, 1, 98.9);
  const fameRank = Math.max(HERO_COUNT + 100, rankForPercentile(famePct));

  // 5. 风仪: coupled mildly to physique & age
  const ageCharmMod = ageYears >= 16 && ageYears <= 36 ? 5 : ageYears >= 65 ? -6 : 0;
  const charmPct = clamp(rawPcts[4] + (bodyPct - 50) * 0.1 + ageCharmMod, 1, 98.9);
  const charmRank = rawRanks[4] <= R_CUTOFF ? rawRanks[4] : rankForPercentile(charmPct);

  // 6. 气运: coupled to relative lifespan + HARD lifespan cap!
  const luckCap = luckCapForLife(identity.lifeMonths);
  const luckRawPct = clamp(rawPcts[5] + clamp((lifeYears - band.adultMean) * 0.28, -12, 14), 1, 98.9);
  let luckRank = rawRanks[5] <= R_CUTOFF && luckCap > 99 ? rawRanks[5] : rankForPercentile(luckRawPct);
  if (scoreForRank(luckRank) > luckCap) {
    const rng = randomFor(identity.personId, 0x1ac7);
    const cappedScore = Math.max(2, Math.floor(luckCap - rng() * Math.min(18, luckCap * 0.3)));
    luckRank = rankForScore(cappedScore);
  }

  const spreadFloor = (rank, axis) => {
    if (rank < TOTAL_POPULATION * 0.985) return rank;
    const jitter = randomFor(identity.personId, 0x5b10 + axis)();
    return clamp(Math.round(TOTAL_POPULATION * (0.94 + jitter * 0.058)), 1, TOTAL_POPULATION);
  };
  const finalRanks = [bodyRank, mindRank, martialRank, fameRank, charmRank, luckRank].map(spreadFloor);
  const bases = [
    `生于「${band.label}」，终年约 ${Math.max(1, Math.round(lifeYears))} 岁，体魄受寿数与先天身体天赋共同制约。`,
    `结合其生计（${role}）及先天心智、技艺天赋推演。`,
    `结合当前年龄（${formatAgePlain(ageMonths)}）、体魄底子与乱世行伍/劳作历练推演。`,
    `生于${identity.province}${identity.place}，声望受地域繁华度、年龄与职业接触面影响（演义千余名将居榜首）。`,
    `结合体魄状态与当前年岁气韵推演。`,
    lifeYears < 20
      ? "年少夭折于汉末乱世，气运受寿数硬性封顶制约。"
      : `历经「${band.label}」活至约 ${Math.round(lifeYears)} 岁，气运结合乱世存续与际遇推演。`,
  ];

  return ATTRIBUTES.map((attr, i) => {
    const rank = finalRanks[i];
    const score = scoreForRank(rank);
    const tier = tierForRank(rank);
    return {
      index: i,
      name: attr.name,
      score,
      rank,
      tier,
      rarity: RARITIES[tier].key,
      basis: bases[i],
    };
  });
}

// --- Formatting helpers ---
export function formatAgePlain(months) {
  if (months < 12) return `${Math.max(1, months)}个月`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return m && y < 6 ? `${y}岁${m}个月` : `${y}岁`;
}

export function formatRemainingPlain(months) {
  if (months === null || months === undefined) return "未详";
  if (months < 12) return `${Math.max(1, months)}个月`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return y < 3 && m ? `${y}年${m}个月` : `${y}年`;
}

export function formatSerial(personId) {
  return "NO. " + String(personId).padStart(8, "0");
}

// --- Core Snapshot Builder: turns (identity, ageMonths) into a complete Life/Plot Slice Card ---
export function snapshot(identity, ageMonths) {
  const safeAge = clamp(Math.floor(ageMonths), 0, identity.maxAgeMonths);
  const year = identity.birth + Math.floor(((identity.month || 0) + safeAge) / 12);
  const remainingMonths = Math.max(1, identity.lifeMonths - safeAge);

  let stage = null;
  let role, scene, chapter, sliceTitle, snippet, wishObj, isCuratedWish = false;

  if (identity.isHero && identity.curated?.stages?.length) {
    const ageYears = safeAge / 12;
    stage = identity.curated.stages[0];
    for (const s of identity.curated.stages) {
      if (ageYears >= s.fromAge) stage = s;
    }
    role = stage.role || identity.identity;
    scene = stage.scene || null;
    chapter = stage.chapter || identity.firstChapter || 1;
    sliceTitle = stage.title || "";
    snippet = stage.snippet || identity.description;
  } else if (identity.isHero) {
    const chInfo = yearToChapterInfo(year);
    chapter = clamp(chInfo.chapter, identity.firstChapter || 1, identity.lastChapter || 120);
    role = safeAge < 168 ? "少年" : identity.identity;
    scene = null;
    sliceTitle = chapterEventFor(chapter);
    snippet = identity.description;
  } else {
    const prov = PROVINCE_BY_NAME.get(identity.province) || PROVINCES[0];
    const roleRng = randomFor(identity.personId, 0xc3194a51);
    role = mortalOccupation({ ...prov, place: identity.place }, safeAge, year, identity.female, roleRng);
    scene = prov.scene;
    const chInfo = yearToChapterInfo(year);
    chapter = chInfo.chapter;
    sliceTitle = chInfo.event;
    snippet = `公元 ${year} 年（${formatReignYear(year, identity.packFaction)}），${identity.province}${identity.place}的一名${role}。`;
  }

  const talents = talentsForSlice(identity, safeAge, year);
  const attributes = identity.isHero
    ? attributesForHero(identity, safeAge, stage, talents)
    : attributesForMortal(identity, safeAge, year, role, talents);

  if (stage?.wish !== undefined) {
    wishObj = stage.wish ? { id: 0, text: stage.wish, kind: "curated" } : null;
    isCuratedWish = true;
  } else {
    wishObj = pickWishForSlice(identity, safeAge, year, attributes, role, remainingMonths, talents);
  }

  // Emergent score & rarity!
  // For Romance heroes, anchor their rarity to their canonical tier while allowing genuine numeric variation inside that band.
  const rawX = cardX(attributes, talents, identity.lifeMonths, identity.isHero);
  const exactMortalScore = scoreExactForX(rawX);
  let score = clamp(Math.floor(exactMortalScore + 1e-9), 1, MAX_HIST_SCORE);
  let tier = tierForScore(score);
  let scoreComposite = -Math.log(Math.max(1, rawX));
  let scoreFraction = clamp(exactMortalScore - score, 0, 0.9999);

  if (identity.isHero) {
    // Keep canonical hero tier faithful while preserving genuine score spread across life stages & heroes.
    const targetTier = identity.tier;
    const lo = CARD_SCORE_THRESHOLDS[targetTier];
    const hi = targetTier === 4 ? 174 : CARD_SCORE_THRESHOLDS[targetTier + 1] - 1;
    const composite = heroComposite(attributes, talents);
    const minRef = targetTier === 4 ? 180 : targetTier === 3 ? 112 : 92;
    const maxRef = targetTier === 4 ? 232 : targetTier === 3 ? 180 : 128;
    const norm = clamp((composite - minRef) / (maxRef - minRef), targetTier === 4 ? 0 : 0.02, 0.99);
    const exactHeroScore = lo + norm * (hi - lo);
    score = clamp(Math.round(exactHeroScore), lo, hi);
    scoreComposite = composite;
    scoreFraction = clamp(exactHeroScore - (score - 0.5), 0, 1);
    tier = targetTier;
  } else if (tier === 4) {
    // Reserve UR strictly for Romance legends; peak mortals cap at top SSR (159)
    tier = 3;
    score = 159;
    scoreFraction = 0.99;
  }

  const rarity = RARITIES[tier].key;
  const factionLabel = identity.isHero
    ? ({ shu: "蜀汉", wei: "曹魏", wu: "东吴", other: "群雄/汉室" }[identity.faction] || "汉末群雄")
    : provinceFactionAt(identity.province, year);
  const factionCode = identity.isHero ? identity.faction : identity.packFaction;
  const reignYear = formatReignYear(year, factionCode);
  const lifeTier = lifespanTier(identity.lifeMonths);
  const sliceKey = `${identity.personId}:${safeAge}`;

  return {
    // Unified identifiers
    id: sliceKey,
    sliceKey,
    personId: identity.personId,
    serial: formatSerial(identity.personId),
    heroId: identity.isHero ? identity.heroId : null,
    fameRank: identity.isHero ? identity.fameRank : null,
    isHero: identity.isHero,
    source: identity.isHero ? "literary" : "mortal",
    workId: "HIS-SG",
    workTitle: "三国演义",

    // Identity & life/plot slice metadata
    name: identity.name,
    aliases: identity.aliases || "",
    female: identity.female,
    gender: identity.female ? "女" : "男",
    characterType: identity.characterType,
    identity: role,
    role,
    province: identity.province,
    place: identity.place,
    region: `${identity.province} · ${identity.place}`,
    faction: factionCode,
    factionLabel,
    era: `${reignYear} · 公元 ${year} 年`,
    reignYear,
    birthYear: identity.birth,
    year,
    age: Math.floor(safeAge / 12),
    ageMonths: safeAge,
    lifeMonths: identity.lifeMonths,
    remainingMonths,
    lifespanTier: lifeTier,
    lifespanRarity: RARITIES[lifeTier].key,

    // Plot slice & heartfelt wish
    chapter,
    sliceTitle,
    firstChapter: identity.firstChapter || null,
    lastChapter: identity.lastChapter || null,
    description: snippet,
    wish: wishObj?.text || "",
    wishId: wishObj?.id || 0,
    wishKind: wishObj?.kind || "",
    isCuratedWish,
    sceneOverride: scene,

    // Emergent score, rarity, causal attributes & ranked talents
    rarity,
    tier,
    score,
    scoreComposite,
    scoreFraction,
    attributes,
    talents,
  };
}

// --- Real 1,203 Hero Prime-Stage Baselines & Histogram (deterministic, zero RNG) ---
const EMPTY_BUCKET = Object.freeze([]);
const _heroBaselines = [];
const _heroScoreHistogram = new Array(MAX_HIST_SCORE + 1).fill(0);
const _heroBaselinesByScore = Array.from({ length: MAX_HIST_SCORE + 1 }, () => []);
const HERO_BASELINE_BY_ID = new Map();

for (const hero of HERO_LIST) {
  const ident = { ...hero, isHero: true };
  let primeSnap = null;
  if (hero.curated?.stages?.length) {
    const stages = hero.curated.stages;
    for (let idx = 0; idx < stages.length; idx++) {
      const stage = stages[idx];
      const nextAge = stages[idx + 1]?.fromAge ?? (hero.maxAgeMonths / 12);
      const midMonths = clamp(
        Math.round(((stage.fromAge + nextAge) / 2) * 12),
        Math.round(stage.fromAge * 12),
        hero.maxAgeMonths
      );
      const candidate = snapshot(ident, midMonths);
      if (!primeSnap || candidate.scoreComposite > primeSnap.scoreComposite) {
        primeSnap = candidate;
      }
    }
  } else {
    const startYear = Math.max(hero.birth + 15, chapterToYear(hero.firstChapter) - 2);
    const endYear = Math.min(hero.death, chapterToYear(hero.lastChapter) + 2);
    const lo = clamp((startYear - hero.birth) * 12, 12, hero.maxAgeMonths);
    const hi = clamp(Math.max(lo, (endYear - hero.birth) * 12), lo, hero.maxAgeMonths);
    primeSnap = snapshot(ident, Math.round((lo + hi) / 2));
  }

  const entry = Object.freeze({
    heroId: hero.heroId,
    personId: hero.personId,
    name: hero.name,
    tier: hero.tier,
    fameRank: hero.fameRank,
    score: primeSnap.score,
    composite: primeSnap.scoreComposite,
    ageMonths: primeSnap.ageMonths,
    sliceTitle: primeSnap.sliceTitle,
  });
  _heroBaselines.push(entry);
  _heroScoreHistogram[entry.score]++;
  _heroBaselinesByScore[entry.score].push(entry);
  HERO_BASELINE_BY_ID.set(entry.heroId, entry);
}

export const HERO_BASELINES = Object.freeze(_heroBaselines);
export const HERO_SCORE_HISTOGRAM = Object.freeze(_heroScoreHistogram);

// Accurate 50,000,000-population score placement (49,998,797 calibrated mortals + 1,203 named heroes).
// Accepts either a full card slice `cardScorePlacement(card)` or a numeric score `cardScorePlacement(score)`.
export function cardScorePlacement(scoreOrCard, maybeCard = null) {
  const card = (scoreOrCard && typeof scoreOrCard === "object")
    ? scoreOrCard
    : (maybeCard && typeof maybeCard === "object" ? maybeCard : null);
  const rawScore = card ? Number(card.score) : Number(scoreOrCard);
  const score = clamp(Number.isFinite(rawScore) ? Math.round(rawScore) : 0, 0, MAX_HIST_SCORE);

  const selfHeroId = card?.isHero && card.heroId ? card.heroId : null;
  const selfBaseline = selfHeroId ? HERO_BASELINE_BY_ID.get(selfHeroId) : null;

  // 1. Exact count strictly above `score` across all mortals + heroes (excluding self hero baseline).
  let strictlyAbove = 0;
  for (let s = score + 1; s <= MAX_HIST_SCORE; s++) {
    strictlyAbove += (MORTAL_SCORE_HISTOGRAM[s] || 0) + (HERO_SCORE_HISTOGRAM[s] || 0);
  }
  if (selfBaseline && selfBaseline.score > score) {
    strictlyAbove = Math.max(0, strictlyAbove - 1);
  }

  // 2. Within-bucket placement among people sharing integer `score`.
  const mortalAtScore = MORTAL_SCORE_HISTOGRAM[score] || 0;
  const heroesAtScore = _heroBaselinesByScore[score] || EMPTY_BUCKET;
  const otherHeroesAtScore = selfBaseline && selfBaseline.score === score
    ? heroesAtScore.filter((h) => h.heroId !== selfHeroId)
    : heroesAtScore;

  const tiedCount = mortalAtScore + heroesAtScore.length + (selfBaseline && selfBaseline.score !== score ? 1 : 0);

  let heroAboveInBucket = 0;
  let mortalAboveInBucket = 0;

  if (card) {
    const frac = typeof card.scoreFraction === "number" && Number.isFinite(card.scoreFraction)
      ? clamp(card.scoreFraction, 0, 1)
      : 0.5;

    if (card.isHero) {
      const comp = typeof card.scoreComposite === "number" && Number.isFinite(card.scoreComposite)
        ? card.scoreComposite
        : (selfBaseline?.composite ?? 0);
      const fame = card.fameRank ?? selfBaseline?.fameRank ?? HERO_COUNT + 1;
      for (const other of otherHeroesAtScore) {
        if (other.composite > comp + 1e-9 || (Math.abs(other.composite - comp) <= 1e-9 && other.fameRank < fame)) {
          heroAboveInBucket++;
        }
      }
      mortalAboveInBucket = Math.round((1 - frac) * mortalAtScore);
    } else {
      heroAboveInBucket = Math.round((1 - frac) * otherHeroesAtScore.length);
      mortalAboveInBucket = Math.round((1 - frac) * Math.max(0, mortalAtScore - 1));
    }
  } else {
    const bucketTotal = mortalAtScore + heroesAtScore.length;
    mortalAboveInBucket = Math.floor(Math.max(0, bucketTotal - 1) * 0.5);
  }

  const above = strictlyAbove + heroAboveInBucket + mortalAboveInBucket;
  const rank = clamp(1 + Math.round(above), 1, TOTAL_POPULATION);
  const exceededPercent = percentileOfRank(rank);

  return {
    rank,
    total: TOTAL_POPULATION,
    exceededPercent,
    strictlyAbove: Math.round(strictlyAbove),
    tiedCount: Math.round(tiedCount),
  };
}

// Pick a meaningful age snapshot for a hero (weighted toward their iconic plot stages) or mortal.
export function drawSnapshotForIdentity(identity, rng = Math.random, yearRange = null) {
  if (identity.isHero && identity.curated?.stages?.length) {
    const stages = identity.curated.stages;
    // Filter stages by yearRange if requested (e.g. Chibi specialty pack)
    let eligible = stages;
    if (yearRange) {
      const matched = stages.filter((s, idx) => {
        const nextAge = stages[idx + 1]?.fromAge ?? identity.lifeMonths / 12;
        const y0 = identity.birth + s.fromAge;
        const y1 = identity.birth + nextAge;
        return y1 >= yearRange[0] && y0 <= yearRange[1];
      });
      if (matched.length) eligible = matched;
    }
    const chosenIdx = Math.floor(rng() * eligible.length);
    const chosen = eligible[chosenIdx];
    const origIdx = stages.indexOf(chosen);
    const startMonths = Math.round(chosen.fromAge * 12);
    const endMonths = origIdx < stages.length - 1
      ? Math.max(startMonths + 1, Math.round(stages[origIdx + 1].fromAge * 12) - 1)
      : identity.maxAgeMonths;
    const ageMonths = startMonths + Math.floor(rng() * Math.max(1, endMonths - startMonths + 1));
    return snapshot(identity, ageMonths);
  }

  if (identity.isHero) {
    const startYear = yearRange
      ? Math.max(identity.birth + 12, yearRange[0])
      : Math.max(identity.birth + 15, chapterToYear(identity.firstChapter) - 2);
    const endYear = yearRange
      ? Math.min(identity.death, yearRange[1])
      : Math.min(identity.death, chapterToYear(identity.lastChapter) + 2);
    const lo = clamp((startYear - identity.birth) * 12, 12, identity.maxAgeMonths);
    const hi = clamp(Math.max(lo, (endYear - identity.birth) * 12), lo, identity.maxAgeMonths);
    const ageMonths = lo + Math.floor(rng() * Math.max(1, hi - lo + 1));
    return snapshot(identity, ageMonths);
  }

  // Ordinary mortal: if yearRange specified, clamp slice age into that year window
  if (yearRange) {
    const lo = clamp((yearRange[0] - identity.birth) * 12, 0, identity.maxAgeMonths);
    const hi = clamp((yearRange[1] - identity.birth) * 12, lo, identity.maxAgeMonths);
    const ageMonths = lo + Math.floor(rng() * Math.max(1, hi - lo + 1));
    return snapshot(identity, ageMonths);
  }
  return snapshot(identity, Math.floor(rng() * (identity.maxAgeMonths + 1)));
}

// Reconstruct any collected slice cleanly from "personId:ageMonths" (+ optional saved wishId).
export function loadSlice(sliceKey, savedWishId = 0) {
  const [idStr, ageStr] = String(sliceKey).split(":");
  const personId = Number(idStr);
  const ageMonths = Number(ageStr);
  if (!Number.isSafeInteger(personId) || personId < 1 || personId > TOTAL_POPULATION) return null;
  if (!Number.isSafeInteger(ageMonths) || ageMonths < 0) return null;
  const slice = snapshot(identityOf(personId), ageMonths);
  if (savedWishId && !slice.isCuratedWish && WISH_BY_ID[savedWishId]) {
    return { ...slice, wish: WISH_BY_ID[savedWishId].text, wishId: savedWishId, wishKind: WISH_BY_ID[savedWishId].kind };
  }
  return slice;
}

// --- Drama Scorer: surfaces poignant contrasts even on N / R draws ---
export function dramaScore(slice) {
  const [body, mind, martial, fame, charm, luck] = slice.attributes.map((a) => a.score);
  const high = Math.max(body, mind, martial, fame, charm, luck);
  const low = Math.min(body, mind, martial, fame, charm, luck);
  let score = 0;

  // Poignant remaining-life vs wish contrast
  if (slice.remainingMonths <= 12 && ["longLife", "growUp", "stayTogether", "familyLives", "peace"].includes(slice.wishKind)) {
    score += slice.remainingMonths <= 2 ? 7 : 4;
  }
  // Poignant "怀才不遇" unfulfilled talent vs livelihood contrast
  if (slice.wishKind === "unfulfilled") score += 3;
  // Anachronistic "生得太早" talent
  if (slice.talents.some((t) => t.early)) score += 5;
  // Extreme attribute skew
  if (high >= 99 && low <= 8) score += 3;
  else if (high >= 92 && low <= 14) score += 2;
  // Lucky or unlucky serial Easter egg
  const digits = String(slice.personId);
  if (/(\d)\1{3,}|520|1314|12345|54321/.test(digits)) score += 2;
  // Fragile body yet lived long, or young child with rare talents
  if (slice.lifeMonths >= 80 * 12 && body <= 35) score += 2;
  if (slice.ageMonths <= 24 && slice.lifeMonths <= 36 && slice.talents.length >= 2) score += 2;
  // Famous yet wants quiet
  if (fame >= 92 && slice.wishKind === "quiet") score += 3;

  return Math.min(10, score);
}

export { deduplicateWish, HERO_BY_CODE, HERO_BY_PERSON_ID, HERO_LIST };
