import {
  listCardPacks,
  openBoosterPack,
  oddsFor,
  levelFor,
  shopProducts,
  previewHeroSlice,
  loadSlice,
  SANGUO_PACKS,
  HERO_LIST,
} from "/src/card-packs/open-pack.mjs";
import {
  cardScorePlacement,
  lifespanPlacement,
  exceededPercent,
  formatAgePlain,
  formatRemainingPlain,
} from "/src/sanguo/engine.mjs";
import { RARITIES, TOTAL_POPULATION } from "/src/sanguo/world-data.mjs";
import {
  TROPHIES,
  TROPHY_CATEGORIES,
  createTrophyState,
  normalizeTrophyState,
  computeTrophyProgress,
  evaluateTrophies,
  getTrophyViews,
  claimTrophyTier,
} from "/src/sanguo/trophies.mjs";
import {
  SHELF_REFRESH_MS,
  SHELF_REROLL_PRICE,
  DAILY_GIFT_LIMIT,
  THEME_MARKET_POOL,
  MARKET_PRODUCT_BY_ID,
  FREE_HERO_PACK,
  getMarketProduct,
  generateMarketShelf,
  resolveMarketProducts,
  getLocalDayKey,
  rollDailyGift,
  rollChestReward,
} from "/src/sanguo/market.mjs";
import { portrait, talentsFor } from "./portrait.mjs";
import { renderFlipCard } from "./card-plate.mjs";
import { createPack3d, paintInventoryPack } from "./pack-3d.mjs";
import { mountFxCanvas } from "./fx-particles.mjs";
import { downloadShareCard } from "./share-card.mjs";
import {
  isMuted,
  setMuted,
  toggleMute,
  unlockAudio,
  playSelectPack,
  playDragTension,
  playDragSnapBack,
  playTear,
  playAnticipation,
  playFlip,
  playCardSnap,
  playCascadeFlip,
  playPackSummary,
  playLevelToast,
  playStamp,
  playUpgradeChime,
  playTrophyUnlock,
  playChestOpen,
  playFavoriteToggle,
  playShareSnap,
  playPackDrop,
  playPackLand,
  playShopStore,
  playXpCharge,
  tearDrive,
  stopTearDrive,
  playPackBurst,
  playSwipeCard,
  playCeremonySwell,
  playCeremonyBloop,
  playCeremonySsrIntro,
  playCeremonyUrBuild,
  playCeremonyUrDrop,
  playCeremonyUrShimmer,
  playCeremonyUrLand,
  stopCeremonyAudio,
  vibrate,
} from "./fx-audio.mjs";

const $ = (selector) => document.querySelector(selector);

// DOM references
const dimEl = $("#dim");
const raysEl = $("#rays");
const beatEl = $("#beat");
const flashEl = $("#flash");
const urSplashEl = $("#ur-splash");
const packStage = $("#pack-stage");
const stageReadyPane = $("#stage-ready-pane");
const displayCase = $(".display-case");
const pouch = $("#pouch");
const pack3dCanvas = $("#pack3d");
const revealStage = $("#reveal-stage");
const revealBackBtn = $("#reveal-back");
const revealPackLabel = $("#reveal-pack-label");
const revealCounter = $("#reveal-counter");
const revealAllBtn = $("#reveal-all-btn");
const revealFavBtn = $("#reveal-fav-btn");
const revealShareBtn = $("#reveal-share-btn");
const revealCardArea = $("#reveal-card-area");
const cardStackEl = $("#card-stack");
const revealCardMount = $("#reveal-card-mount");
const ceremonySkipHint = $("#ceremony-skip-hint");
const packTray = $("#pack-tray");
const revealNextBtn = $("#reveal-next-btn");
const packSummary = $("#pack-summary");
const summaryTitle = $("#summary-title");
const summaryRewards = $("#summary-rewards");
const summaryPeakBadge = $("#summary-peak-badge");
const summaryGrid = $("#summary-grid");
const summaryToPacksBtn = $("#summary-to-packs");
const levelToast = $("#level-toast");
const levelToastBadge = $("#level-toast-badge");
const levelToastTitle = $("#level-toast-title");
const levelToastReward = $("#level-toast-reward");
const levelToastClose = $("#level-toast-close");
const trophyBanner = $("#trophy-banner");
const trophyBannerIcon = $("#trophy-banner-icon");
const trophyBannerTitle = $("#trophy-banner-title");
const trophyBannerDesc = $("#trophy-banner-desc");
const levelChestBtn = $("#level-chest");
const chestBadge = $("#chest-badge");
const navShopBadge = $("#nav-shop-badge");
const navTrophyBadge = $("#nav-trophy-badge");
const dailyGiftStatus = $("#daily-gift-status");
const dailyGiftGrid = $("#daily-gift-grid");
const shelfCountdown = $("#shelf-countdown");
const rerollShelfBtn = $("#reroll-shelf-btn");
const trophyView = $("#trophy-view");
const trophySummary = $("#trophy-summary");
const trophyCats = $("#trophy-cats");
const trophyList = $("#trophy-list");
const tabAllBtn = $("#tab-all");
const tabFavBtn = $("#tab-fav");
const collectionSort = $("#collection-sort");
const promotionDialog = $("#promotion");
const details = $("#details");
const nameSearch = $("#name-search");
const rarityFilter = $("#rarity-filter");
const factionFilter = $("#faction-filter");
const soundToggle = $("#sound-toggle");

// Constants & Pack Config
const storageKey = "shijuan.sanguo.v2";
const CARDS_PER_PACK = 5;
const packs = new Map(listCardPacks().map((pack) => [pack.id, pack]));
const rewardOrder = ["sg_shu", "sg_wei", "sg_wu", "sg_all"];
// Per-card XP stored in tenths (integer arithmetic, 10 XP = 100 tenths per level)
// Balanced for 5-card booster packs: ~3-4 normal packs per level, ~1 level on UR pull.
const xpTenthsByRarity = { N: 4, R: 8, SR: 16, SSR: 35, UR: 80 };
const coinReward = { N: 1, R: 3, SR: 8, SSR: 18, UR: 36 };
const initialStock = () => ({ sg_all: 10, sg_shu: 5, sg_wei: 5, sg_wu: 5 });
const initialBalance = 200;
const basicCooldown = 5 * 60 * 1000;
const RECENT_WISH_LIMIT = 99;
const COLLECTION_PAGE_SIZE = 60;
const DRAG_OMEN_SHIFT_THRESHOLD = 0.72;
const DRAG_RELEASE_TEAR_THRESHOLD = 0.78;
const DRAG_AUTO_TEAR_THRESHOLD = 0.985;
const ATTR_SORT_NAMES = ["体魄", "才智", "武勇", "声望", "风仪", "气运"];

const RARITY_COLORS = {
  N: ["#fff4d6", "#e8c88c", "#d6b072", "#ffffff"],
  R: ["#e6f6ff", "#8ec8f5", "#3b8ef0", "#c2e6ff"],
  SR: ["#f6ecff", "#caa0ff", "#8b4dff", "#ffe7bf"],
  SSR: ["#fff6d4", "#ffd36b", "#f5a623", "#ff7a1a"],
  UR: ["#ff3d7f", "#ff9f0a", "#f5c400", "#22d39a", "#2f9bff", "#a855f7", "#ffffff"],
};

const rareReward = FREE_HERO_PACK;
const legacyShopProducts = new Map(shopProducts.map((product) => [product.id, product]));
const basePackOrder = [...packs.keys()];

function resolvePackProduct(id) {
  if (!id || packs.has(id)) return null;
  return getMarketProduct(id) || legacyShopProducts.get(id) || null;
}

function isKnownPackId(id) {
  return Boolean(packs.has(id) || resolvePackProduct(id));
}

function packTitle(id) {
  const product = resolvePackProduct(id);
  if (product) return product.title || product.name;
  return packs.get(id)?.title || "群雄卷";
}

function packFullName(id) {
  const product = resolvePackProduct(id);
  if (product) return product.name || product.title;
  return packs.get(id)?.title || "群雄卷";
}

function getInventoryPackOrder() {
  const seen = new Set();
  const ordered = [];
  for (const id of basePackOrder) {
    seen.add(id);
    ordered.push(id);
  }
  const extraIds = [
    rareReward.id,
    ...THEME_MARKET_POOL.map((p) => p.id),
    ...legacyShopProducts.keys(),
  ];
  for (const id of extraIds) {
    if (!seen.has(id)) {
      seen.add(id);
      ordered.push(id);
    }
  }
  return ordered;
}

function ownedPackIds() {
  const ids = getInventoryPackOrder().filter((id) => (stock[id] ?? 0) > 0);
  return ids.length ? ids : ["sg_all"];
}

function rewardPack(level) {
  return rewardOrder[(level - 2) % rewardOrder.length];
}

function packEditionOf(packId) {
  const product = resolvePackProduct(packId);
  if (product?.edition) return product.edition;
  if (product?.shelfTier === "gold") return "gold";
  if (product?.shelfTier === "blue") return "blue";
  return packs.get(product?.packId ?? packId)?.edition || "cn";
}

function buildThemes() {
  const groups = [
    ["十位千古绝响 (UR)", (h) => h.tier === 4],
    ["蜀汉英杰", (h) => h.faction === "shu"],
    ["曹魏群臣", (h) => h.faction === "wei"],
    ["东吴江东", (h) => h.faction === "wu"],
    ["汉末群雄", (h) => h.faction === "other"],
    ["三国演义全人物", () => true],
  ];
  return groups.map(([name, test]) => ({
    name,
    heroIds: HERO_LIST.filter(test).map((h) => h.heroId),
  }));
}

const themes = buildThemes();

// Save-backed state
let storageFailed = false;
let stock = initialStock();
let balance = initialBalance;
let draws = 0;
let pityR = 0;
let pitySR = 0;
let gotR = false;
let gotSR = false;
let dramaCounter = 0;
let recentWishes = [];
let basicReadyAt = 0;
let rareClaimCount = 0;
let favorites = new Set();
let chests = 0;
let trophyState = createTrophyState();
let dailyGift = { day: getLocalDayKey(), claimed: [] };
let marketShelf = null;
let collectionRenderLimit = COLLECTION_PAGE_SIZE;
let favoritesOnly = false;
let collectionSortBy = "latest";
let activeTrophyCategory = "all";

let entries = readCollection() ?? new Map();
if (!marketShelf) marketShelf = generateMarketShelf(Date.now());
let activePack = ownedPackIds()[0] ?? "sg_all";

// Runtime UI / session state
let phase = "idle"; // "idle" | "tearing" | "revealing" | "summary"
let sceneId = 0;
let initialized = false;
let activeFlipCard = null;
let activeSession = null;
let ceremonyState = null;
let isSwipingOut = false;

// Anti-reroll per-pack staged booster cache (pre-rolled once on drag/hover-tear, committed on tear)
const stagedBoosters = new Map(); // Map<packId, { booster, shiftedDuringDrag }>

// Non-blocking toast, trophy banner, deferred return celebration & chest drop state
let displayedXp = experience();
let displayedChests = chests;
let pendingReturnCelebration = null;
let celebrationActive = false;
let celebrationToken = 0;
let chestDropping = false;
const chestIncomingStock = new Map(); // Map<packId, number>
let infoToastTimer = 0;
let infoToastHideTimer = 0;
const trophyBannerQueue = [];
let trophyBannerActive = false;
let trophyBannerTimer = 0;
let trophyBannerHideTimer = 0;
let lastRenderedShelfSignature = "";
let lastTraySignature = "";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// Single full-viewport inline stage FX canvas
const stageFx = mountFxCanvas(document.body);

// WebGL 3D inflated foil booster pack controller (gracefully falls back to CSS .packet)
const pack3d = pack3dCanvas
  ? createPack3d(pack3dCanvas, {
      onReadyChange(ok) {
        packStage.classList.toggle("has-pack3d", Boolean(ok));
      },
    })
  : null;
if (pack3d) {
  packStage.classList.toggle("has-pack3d", Boolean(pack3d.isReady?.()));
}

// ============================================================================
// DOM & Formatting Helpers
// ============================================================================

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function button(className, label, action) {
  const node = element("button", className, label);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function formatNum(n) {
  return Number(n).toLocaleString("zh-CN");
}

function badge(rarity) {
  return element("span", `rarity ${rarity}`, rarity);
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, reducedMotion.matches ? 0 : ms));

function getElementCenter(el) {
  const rect = el?.getBoundingClientRect();
  if (rect && rect.width > 0 && rect.height > 0) {
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

function getCardCenterRect(el) {
  const rect = el?.getBoundingClientRect();
  if (rect && rect.width > 0 && rect.height > 0) {
    return [rect.left + rect.width / 2, rect.top + rect.height / 2, rect];
  }
  const fallback = { left: window.innerWidth / 2 - 150, top: window.innerHeight / 2 - 220, width: 300, height: 440, bottom: window.innerHeight / 2 + 220 };
  return [window.innerWidth / 2, window.innerHeight / 2, fallback];
}

function setStageState(nextState, grade = "") {
  packStage.dataset.stageState = nextState;
  packStage.dataset.grade = grade || "";
  const isReadyOrTear = nextState === "ready" || nextState === "tearing";
  stageReadyPane.hidden = !isReadyOrTear;
  revealStage.hidden = nextState !== "revealing";
  packSummary.hidden = nextState !== "summary";
  const onPacks = !$("#packs-view").hidden;
  document.body.classList.toggle("card-focus", onPacks && (nextState === "revealing" || nextState === "summary"));
}

// ============================================================================
// Sound Toggle
// ============================================================================

function syncSoundToggle() {
  if (!soundToggle) return;
  const enabled = !isMuted();
  soundToggle.setAttribute("aria-pressed", String(enabled));
  soundToggle.setAttribute("aria-label", enabled ? "关闭音效" : "开启音效");
  soundToggle.classList.toggle("is-muted", !enabled);
  const label = soundToggle.querySelector(".sound-label");
  if (label) label.textContent = enabled ? "音效开" : "静音";
}

if (soundToggle) {
  syncSoundToggle();
  soundToggle.addEventListener("click", () => {
    unlockAudio();
    const muted = toggleMute();
    syncSoundToggle();
    if (!muted) playSelectPack();
  });
}

document.addEventListener("pointerdown", () => unlockAudio(), { once: true, passive: true });
document.addEventListener("keydown", () => unlockAudio(), { once: true, passive: true });

// ============================================================================
// Persistence (shijuan.sanguo.v2 compatible)
// ============================================================================

function hydrateCard(sliceKey, wishId, packId) {
  const slice = loadSlice(sliceKey, wishId || 0);
  if (!slice) return null;
  const pack = packs.get(packId) ?? packs.get("sg_all");
  return {
    ...slice,
    packId: pack.id,
    pack: pack.title,
    packName: pack.name,
  };
}

function readCollection() {
  try {
    const raw = localStorage.getItem(storageKey);
    const today = getLocalDayKey();
    const now = Date.now();
    if (!raw) {
      stock = initialStock();
      balance = initialBalance;
      draws = 0;
      pityR = 0;
      pitySR = 0;
      gotR = false;
      gotSR = false;
      dramaCounter = 0;
      recentWishes = [];
      basicReadyAt = 0;
      rareClaimCount = 0;
      favorites = new Set();
      chests = 0;
      trophyState = createTrophyState();
      dailyGift = { day: today, claimed: [] };
      if (!marketShelf || !Array.isArray(marketShelf.productIds) || marketShelf.expiresAt <= now) {
        marketShelf = generateMarketShelf(now);
      }
      return new Map();
    }
    const save = JSON.parse(raw);
    if (!save || !Array.isArray(save.items)) throw new TypeError("Invalid save");

    const loaded = new Map();
    for (const item of save.items) {
      if (!item || typeof item.sliceKey !== "string") continue;
      if (!Number.isSafeInteger(item.count) || item.count <= 0) continue;
      const card = hydrateCard(item.sliceKey, item.wishId || 0, item.packId || "sg_all");
      if (!card) continue;
      loaded.set(card.sliceKey, {
        sliceKey: card.sliceKey,
        wishId: card.wishId || 0,
        packId: card.packId,
        count: item.count,
        card,
      });
    }

    const nextStock = initialStock();
    if (save.stock && typeof save.stock === "object") {
      for (const [id, qty] of Object.entries(save.stock)) {
        if (!isKnownPackId(id)) continue;
        if (!Number.isSafeInteger(qty)) continue;
        if (packs.has(id) ? qty >= 0 : qty > 0) {
          nextStock[id] = qty;
        }
      }
    }
    stock = nextStock;

    balance = Number.isSafeInteger(save.balance) && save.balance >= 0 ? save.balance : initialBalance;
    draws = Number.isSafeInteger(save.draws) && save.draws >= 0
      ? save.draws
      : Math.ceil([...loaded.values()].reduce((s, x) => s + x.count, 0) / CARDS_PER_PACK);
    pityR = typeof save.pityR === "number" && save.pityR >= 0 ? save.pityR : 0;
    pitySR = typeof save.pitySR === "number" && save.pitySR >= 0 ? save.pitySR : 0;
    gotR = Boolean(save.gotR || [...loaded.values()].some((x) => x.card.tier >= 1));
    gotSR = Boolean(save.gotSR || [...loaded.values()].some((x) => x.card.tier >= 2));
    dramaCounter = Number.isSafeInteger(save.dramaCounter) && save.dramaCounter >= 0 ? save.dramaCounter : 0;
    recentWishes = Array.isArray(save.recentWishes)
      ? save.recentWishes.filter((id) => Number.isSafeInteger(id) && id > 0).slice(-RECENT_WISH_LIMIT)
      : [];
    basicReadyAt = Number.isSafeInteger(save.basicReadyAt) ? save.basicReadyAt : 0;
    rareClaimCount = Number.isSafeInteger(save.rareClaimCount) && save.rareClaimCount >= 0 ? save.rareClaimCount : 0;

    // New meta-game fields (100% optional & backward compatible with legacy v2 saves)
    favorites = new Set(
      Array.isArray(save.favorites)
        ? save.favorites.filter((key) => typeof key === "string" && key.length > 0)
        : []
    );
    chests = Number.isSafeInteger(save.chests) && save.chests >= 0 ? save.chests : 0;
    trophyState = normalizeTrophyState(save.trophy);
    trophyState.counters.packs = Math.max(trophyState.counters.packs || 0, draws);

    if (
      save.dailyGift &&
      typeof save.dailyGift === "object" &&
      save.dailyGift.day === today &&
      Array.isArray(save.dailyGift.claimed)
    ) {
      const cleanClaimed = [
        ...new Set(save.dailyGift.claimed.filter((i) => Number.isInteger(i) && i >= 0 && i < DAILY_GIFT_LIMIT)),
      ].sort((a, b) => a - b);
      dailyGift = { day: today, claimed: cleanClaimed };
    } else {
      dailyGift = { day: today, claimed: [] };
    }

    if (
      save.market &&
      typeof save.market === "object" &&
      Array.isArray(save.market.productIds) &&
      save.market.productIds.length > 0 &&
      Number.isFinite(save.market.expiresAt) &&
      save.market.expiresAt > now &&
      save.market.productIds.every((id) => MARKET_PRODUCT_BY_ID.has(id))
    ) {
      marketShelf = {
        seed: save.market.seed ?? `shelf-${save.market.generatedAt || now}`,
        generatedAt: Number(save.market.generatedAt) || (save.market.expiresAt - SHELF_REFRESH_MS),
        expiresAt: Number(save.market.expiresAt),
        productIds: save.market.productIds.slice(),
        boughtIds: Array.isArray(save.market.boughtIds)
          ? [...new Set(save.market.boughtIds.filter((id) => typeof id === "string" && MARKET_PRODUCT_BY_ID.has(id)))]
          : [],
      };
    } else if (!marketShelf || !Array.isArray(marketShelf.productIds) || marketShelf.expiresAt <= now) {
      marketShelf = generateMarketShelf(now, { excludeIds: save.market?.productIds || [] });
    }

    return loaded;
  } catch {
    storageFailed = true;
    return null;
  }
}

function serializeSave() {
  const cleanStock = {};
  for (const id of basePackOrder) {
    cleanStock[id] = Math.max(0, Math.floor(stock[id] ?? 0));
  }
  for (const [id, qty] of Object.entries(stock)) {
    if (packs.has(id)) continue;
    if (isKnownPackId(id) && Number.isSafeInteger(qty) && qty > 0) {
      cleanStock[id] = qty;
    }
  }
  return JSON.stringify({
    v: 2,
    items: [...entries.values()].map(({ sliceKey, wishId, packId, count }) => ({
      sliceKey,
      wishId,
      packId,
      count,
    })),
    stock: cleanStock,
    balance,
    draws,
    pityR,
    pitySR,
    gotR,
    gotSR,
    dramaCounter,
    recentWishes,
    basicReadyAt,
    rareClaimCount,
    favorites: [...favorites],
    chests,
    trophy: trophyState,
    dailyGift,
    market: marketShelf,
  });
}

function experienceTenths(cards = entries) {
  return [...cards.values()].reduce(
    (sum, { card, count }) => sum + (xpTenthsByRarity[card.rarity] || 4) * count,
    0
  );
}

function experience(cards = entries) {
  return Math.floor(experienceTenths(cards) / 10);
}

function totalCardsDrawn() {
  return [...entries.values()].reduce((sum, item) => sum + item.count, 0);
}

function ownedHeroSet() {
  const set = new Set();
  for (const { card } of entries.values()) {
    if (card.heroId) set.add(card.heroId);
  }
  return set;
}

async function updateCollection(change) {
  const commit = () => {
    if (!storageFailed) entries = readCollection() ?? entries;
    const result = change();
    if (result && !storageFailed) {
      try {
        localStorage.setItem(storageKey, serializeSave());
      } catch {
        storageFailed = true;
      }
    }
    return result;
  };
  if (navigator.locks) {
    try {
      return await navigator.locks.request(storageKey, commit);
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
    }
  }
  return commit();
}

// ============================================================================
// Anti-Reroll Booster Staging & 5-Card Commit
// ============================================================================

function rollBoosterForPack(packId, product = null) {
  const level = levelFor(experience());
  const ownedKeys = new Set(entries.keys());
  const isFirstDraw = draws === 0 && !product;
  const wantDrama = !product && !isFirstDraw && ((dramaCounter + 1) % 3 === 0);
  const f = product?.filter || product || {};
  const femaleOpt = typeof (f.female ?? product?.female) === "boolean"
    ? (f.female ?? product?.female)
    : null;

  return openBoosterPack(packId, {
    count: product?.cardsPerPack || CARDS_PER_PACK,
    level,
    rareOnly: Boolean(f.rareOnly ?? product?.rareOnly),
    famousOnly: Boolean(f.famousOnly ?? product?.famousOnly),
    urOnly: Boolean(f.urOnly ?? product?.urOnly),
    professionNames: f.professionNames ?? product?.professionNames ?? null,
    region: f.region ?? product?.region ?? null,
    yearRange: f.yearRange ?? product?.yearRange ?? null,
    ageMonthsRange: f.ageMonthsRange ?? product?.ageMonthsRange ?? null,
    female: femaleOpt,
    minAttr: f.minAttr ?? product?.minAttr ?? null,
    provinces: f.provinces ?? product?.provinces ?? null,
    minTier: f.minTier ?? product?.minTier ?? 0,
    famousBoost: f.famousBoost ?? product?.famousBoost ?? 1,
    isFirstDraw,
    pityR: !product && !gotR ? pityR : 0,
    pitySR: !product && !gotSR ? pitySR : 0,
    minDrama: wantDrama ? 4 : 0,
    ownedKeys,
    recentWishes,
  });
}

function getOrStageBooster(packId) {
  if ((stock[packId] ?? 0) < 1) return null;
  if (stagedBoosters.has(packId)) {
    return stagedBoosters.get(packId);
  }
  const product = resolvePackProduct(packId);
  const booster = rollBoosterForPack(product?.packId ?? packId, product);
  const entry = { booster, shiftedDuringDrag: false };
  stagedBoosters.set(packId, entry);
  return entry;
}

function applyBoosterCommit(booster, product) {
  const xpBeforeTenths = experienceTenths();
  const xpBefore = Math.floor(xpBeforeTenths / 10);
  const before = levelFor(xpBefore);
  const isFirstPack = draws === 0 && !product;
  let earnedCoins = 0;
  let addedXpTenths = 0;
  const committedCards = [];

  for (const card of booster.cards) {
    const existing = entries.get(card.sliceKey);
    const count = (existing?.count ?? 0) + 1;
    const isNew = count === 1;

    earnedCoins += (coinReward[card.rarity] ?? 1) + (isNew ? 1 : 0);
    addedXpTenths += xpTenthsByRarity[card.rarity] || 4;

    if (card.wishId > 0) {
      recentWishes.push(card.wishId);
    }

    entries.set(card.sliceKey, {
      sliceKey: card.sliceKey,
      wishId: card.wishId || 0,
      packId: card.packId,
      count,
      card,
    });

    committedCards.push({ card, count, isNew });
  }

  if (recentWishes.length > RECENT_WISH_LIMIT) {
    recentWishes = recentWishes.slice(-RECENT_WISH_LIMIT);
  }

  balance += earnedCoins;
  draws++;
  dramaCounter++;
  trophyState.counters.packs = Math.max(trophyState.counters.packs || 0, draws);

  if (!product && !isFirstPack) {
    if (booster.peakTier >= 1) {
      gotR = true;
      pityR = 0;
    } else if (!gotR && draws >= 2) {
      pityR = Math.min(0.65, pityR + 0.2);
    }
    if (booster.peakTier >= 2) {
      gotSR = true;
      pitySR = 0;
    } else if (!gotSR && draws >= 3) {
      pitySR = Math.min(0.3, pitySR + 0.05);
    }
  }

  const xpAfter = Math.floor((xpBeforeTenths + addedXpTenths) / 10);
  const after = levelFor(xpAfter);
  const earnedXP = +(addedXpTenths / 10).toFixed(1);
  const grantedPacks = [];
  let grantedChests = 0;

  if (after > before) {
    for (let lv = before + 1; lv <= after; lv++) {
      const rewardId = rewardPack(lv);
      stock[rewardId] = (stock[rewardId] || 0) + 5;
      grantedPacks.push(rewardId);
      chests++;
      grantedChests++;
    }
  }

  return {
    booster,
    cards: committedCards,
    xpBefore,
    xpAfter,
    before,
    after,
    earnedXP,
    earnedCoins,
    grantedPacks,
    grantedChests,
  };
}

function commitBoosterPack(stockId, product, stagedEntry) {
  return updateCollection(() => {
    if ((stock[stockId] ?? 0) < 1 || !stagedEntry) return null;
    stock[stockId]--;
    stagedBoosters.delete(stockId);
    return applyBoosterCommit(stagedEntry.booster, product);
  });
}

// ============================================================================
// Non-Blocking Toast, Trophy Unlock Banner, Level Chest, Favorites & Share PNG
// ============================================================================

function hideInfoToast({ immediate = false } = {}) {
  if (!levelToast) return;
  if (infoToastTimer) { clearTimeout(infoToastTimer); infoToastTimer = 0; }
  if (infoToastHideTimer) { clearTimeout(infoToastHideTimer); infoToastHideTimer = 0; }
  if (immediate) {
    levelToast.classList.remove("is-visible", "is-leaving");
    levelToast.hidden = true;
    return;
  }
  if (levelToast.hidden) return;
  levelToast.classList.remove("is-visible");
  levelToast.classList.add("is-leaving");
  infoToastHideTimer = setTimeout(() => {
    infoToastHideTimer = 0;
    levelToast.classList.remove("is-leaving");
    levelToast.hidden = true;
  }, 260);
}

function showInfoToast({ badgeText = "提示", title = "", rewardText = "", durationMs = 4200 } = {}) {
  if (!levelToast || isCardFocusActive()) return;
  if (infoToastTimer) { clearTimeout(infoToastTimer); infoToastTimer = 0; }
  if (infoToastHideTimer) { clearTimeout(infoToastHideTimer); infoToastHideTimer = 0; }
  if (levelToastBadge) levelToastBadge.textContent = badgeText;
  if (levelToastTitle) levelToastTitle.textContent = title;
  if (levelToastReward) levelToastReward.textContent = rewardText;
  levelToast.classList.remove("is-leaving");
  levelToast.hidden = false;
  void levelToast.offsetWidth;
  levelToast.classList.add("is-visible");
  infoToastTimer = setTimeout(() => {
    infoToastTimer = 0;
    hideInfoToast();
  }, durationMs);
}

if (levelToastClose) {
  levelToastClose.addEventListener("click", () => hideInfoToast());
}

function buildTrophyMeta() {
  return {
    level: levelFor(experience()),
    favoritesCount: favorites.size,
    draws,
    counters: trophyState.counters,
  };
}

function dismissTrophyBanner({ advance = true, immediate = false } = {}) {
  if (!trophyBanner) return;
  if (trophyBannerTimer) { clearTimeout(trophyBannerTimer); trophyBannerTimer = 0; }
  if (trophyBannerHideTimer) { clearTimeout(trophyBannerHideTimer); trophyBannerHideTimer = 0; }
  if (immediate) {
    trophyBanner.classList.remove("is-visible", "is-leaving");
    trophyBanner.hidden = true;
    trophyBannerActive = false;
    if (advance) pumpTrophyBanner();
    return;
  }
  trophyBanner.classList.remove("is-visible");
  trophyBanner.classList.add("is-leaving");
  trophyBannerHideTimer = setTimeout(() => {
    trophyBannerHideTimer = 0;
    trophyBanner.classList.remove("is-leaving");
    trophyBanner.hidden = true;
    trophyBannerActive = false;
    if (advance) pumpTrophyBanner();
  }, 260);
}

function suspendFloatingNotifications() {
  hideInfoToast({ immediate: true });
  dismissTrophyBanner({ advance: false, immediate: true });
}

function pumpTrophyBanner() {
  if (!trophyBanner || trophyBannerActive || !trophyBannerQueue.length || isCardFocusActive() || promotionDialog?.open) return;
  const next = trophyBannerQueue.shift();
  trophyBannerActive = true;
  if (trophyBannerIcon) trophyBannerIcon.textContent = next.icon || "🏆";
  if (trophyBannerTitle) trophyBannerTitle.textContent = `奖杯解锁 · ${next.title}`;
  if (trophyBannerDesc) {
    const rewardNote = next.reward?.summaryText ? ` · ${next.reward.summaryText}` : "";
    trophyBannerDesc.textContent = `${next.desc}${rewardNote}`;
  }
  trophyBanner.classList.remove("is-leaving");
  trophyBanner.hidden = false;
  void trophyBanner.offsetWidth;
  trophyBanner.classList.add("is-visible");
  playTrophyUnlock();
  trophyBannerTimer = setTimeout(() => {
    trophyBannerTimer = 0;
    dismissTrophyBanner({ advance: true });
  }, 4500);
}

if (trophyBanner) {
  trophyBanner.addEventListener("click", () => {
    unlockAudio();
    trophyBannerQueue.length = 0;
    dismissTrophyBanner({ advance: false });
    if (location.hash === "#trophy") {
      renderTrophies();
    } else {
      location.hash = "trophy";
    }
  });
}

function syncNavBadges() {
  const today = getLocalDayKey();
  const claimedToday = dailyGift?.day === today ? dailyGift.claimed.length : 0;
  const remainingGifts = Math.max(0, DAILY_GIFT_LIMIT - claimedToday);
  if (navShopBadge) {
    navShopBadge.textContent = remainingGifts > 0 ? String(remainingGifts) : "";
    navShopBadge.hidden = remainingGifts <= 0;
  }

  if (navTrophyBadge) {
    const views = getTrophyViews(trophyState, entries.values(), buildTrophyMeta());
    let claimable = 0;
    for (const v of views) {
      for (const t of v.tiers) {
        if (t.reached && !t.claimed) claimable++;
      }
    }
    navTrophyBadge.textContent = claimable > 0 ? String(claimable) : "";
    navTrophyBadge.hidden = claimable <= 0;
  }
}

function isCardFocusActive() {
  return phase === "tearing" || phase === "revealing" || phase === "summary";
}

async function runTrophyCheck() {
  let unlocked = [];
  await updateCollection(() => {
    const res = evaluateTrophies(trophyState, entries.values(), buildTrophyMeta());
    unlocked = res.newlyUnlocked || [];
    return unlocked.length > 0;
  });
  syncNavBadges();
  if (trophyView && !trophyView.hidden) {
    renderTrophies();
  }
  if (unlocked.length > 0) {
    if (isCardFocusActive() || pendingReturnCelebration) {
      if (!pendingReturnCelebration) {
        pendingReturnCelebration = {
          beforeXp: displayedXp,
          afterXp: experience(),
          beforeLevel: levelFor(displayedXp),
          afterLevel: levelFor(experience()),
          chestsGained: Math.max(0, chests - displayedChests),
          grantedPacks: [],
          unlockedTrophies: [],
        };
      }
      pendingReturnCelebration.unlockedTrophies.push(...unlocked);
    } else {
      for (const item of unlocked) trophyBannerQueue.push(item);
      pumpTrophyBanner();
    }
  }
}

function visualStock(id) {
  return Math.max(0, (stock[id] ?? 0) - (chestIncomingStock.get(id) ?? 0));
}

function renderLevelStrip(xpValue, highlightPip = -1) {
  const safeXp = Math.max(0, Math.floor(xpValue));
  const lv = levelFor(safeXp);
  const meterVal = safeXp % 10;
  $("#level-status").textContent = lv + " 级";
  $("#level-meter").replaceChildren(
    ...Array.from({ length: 10 }, (_, i) => {
      const cls = i < meterVal ? (i === highlightPip ? "filled just-charged" : "filled") : "";
      return element("i", cls);
    })
  );
  $("#level-meter").setAttribute("aria-valuenow", String(meterVal));
  $("#level-count").textContent = `${meterVal} / 10`;
}

function syncChestUI(count = displayedChests) {
  if (!levelChestBtn || !chestBadge) return;
  const safeCount = Math.max(0, Math.floor(count));
  const has = safeCount > 0;
  chestBadge.textContent = String(safeCount);
  chestBadge.hidden = !has;
  levelChestBtn.classList.toggle("has-chest", has);
  levelChestBtn.dataset.count = String(safeCount);
  levelChestBtn.setAttribute(
    "aria-label",
    has ? `开启升级宝箱（当前 ${safeCount} 个）` : "藏书宝箱（升级、每日赠礼或奖杯可获赠）"
  );
  levelChestBtn.title = has
    ? `点击开启藏书宝箱（剩余 ${safeCount} 个）`
    : "藏书升级、每日赠礼或奖杯皆可获赠宝箱";
}

function formatGrantedPacksSummary(packIds) {
  const counts = new Map();
  for (const id of packIds || []) {
    counts.set(id, (counts.get(id) ?? 0) + 5);
  }
  return Array.from(counts, ([id, qty]) => `${packTitle(id)} ×${qty}`).join(" · ");
}

async function flushReturnCelebration(cel) {
  if (!cel) return;
  const token = ++celebrationToken;
  celebrationActive = true;
  let levelRewardShown = false;

  const startXp = Math.max(0, Math.floor(cel.beforeXp));
  const endXp = Math.max(startXp, Math.floor(experience()));
  const beforeLv = levelFor(startXp);
  const afterLv = levelFor(endXp);

  const presentLevelUp = () => {
    if (levelRewardShown || afterLv <= beforeLv) return;
    levelRewardShown = true;
    const gainedChests = Math.max(afterLv - beforeLv, cel.chestsGained || 0);
    const packSummaryText = formatGrantedPacksSummary(cel.grantedPacks);
    const rewardParts = [];
    if (gainedChests > 0) rewardParts.push(`藏书宝箱 ×${gainedChests}`);
    if (packSummaryText) rewardParts.push(packSummaryText);
    const rewardNoteText = rewardParts.length
      ? `获赠 ${rewardParts.join(" · ")}`
      : "各稀有度抽取概率已平滑提升";

    const opened = showPromotionDialog({
      beforeLevel: beforeLv,
      afterLevel: afterLv,
      rewardNoteText,
    });
    if (!opened) {
      showInfoToast({
        badgeText: `Lv.${afterLv}`,
        title: `藏书升阶 · ${beforeLv} → ${afterLv} 级`,
        rewardText: rewardNoteText,
        durationMs: 5200,
      });
      playLevelToast();
      if (levelChestBtn && !reducedMotion.matches) {
        levelChestBtn.classList.remove("is-opening");
        void levelChestBtn.offsetWidth;
        levelChestBtn.classList.add("is-opening");
        setTimeout(() => levelChestBtn.classList.remove("is-opening"), 520);
      }
    }
  };

  try {
    if (!reducedMotion.matches) {
      await pause(160);
      if (token !== celebrationToken || phase !== "idle" || $("#packs-view").hidden) {
        if (afterLv > beforeLv && !levelRewardShown) {
          if (phase === "idle" && !$("#packs-view").hidden) presentLevelUp();
          else pendingReturnCelebration = cel;
        }
        return;
      }
    }

    const totalDelta = endXp - startXp;
    if (totalDelta > 0 && !reducedMotion.matches) {
      const maxSteps = Math.min(10, totalDelta);
      for (let s = 1; s <= maxSteps; s++) {
        if (token !== celebrationToken || phase !== "idle" || $("#packs-view").hidden) {
          if (afterLv > beforeLv && !levelRewardShown) {
            if (phase === "idle" && !$("#packs-view").hidden) presentLevelUp();
            else pendingReturnCelebration = cel;
          }
          return;
        }
        const stepXp = s === maxSteps ? endXp : startXp + Math.round((totalDelta * s) / maxSteps);
        displayedXp = stepXp;
        const pipIdx = (stepXp % 10) - 1;
        renderLevelStrip(displayedXp, pipIdx >= 0 ? pipIdx : 9);
        playXpCharge(s - 1);
        if (s < maxSteps) await pause(42);
      }
    }

    if (token !== celebrationToken) {
      if (afterLv > beforeLv && !levelRewardShown) {
        if (phase === "idle" && !$("#packs-view").hidden) presentLevelUp();
        else pendingReturnCelebration = cel;
      }
      return;
    }
    displayedXp = experience();
    displayedChests = chests;
    celebrationActive = false;
    renderStats();

    presentLevelUp();

    if (cel.unlockedTrophies?.length) {
      for (const item of cel.unlockedTrophies) trophyBannerQueue.push(item);
    }
    if (trophyBannerQueue.length > 0) {
      pumpTrophyBanner();
    }
  } finally {
    if (token === celebrationToken) {
      celebrationActive = false;
      displayedXp = experience();
      displayedChests = chests;
      renderLevelStrip(displayedXp);
      syncChestUI(displayedChests);
    }
  }
}

function cancelPendingChestDrops() {
  if (!chestDropping && chestIncomingStock.size === 0) return;
  chestDropping = false;
  chestIncomingStock.clear();
  levelChestBtn?.removeAttribute("aria-busy");
  for (const node of document.querySelectorAll(".chest-drop-pack")) {
    node.remove();
  }
  syncInventoryTray();
  pouch.dataset.count = "×" + visualStock(activePack);
}

function pulseTrayReceive(el) {
  if (!el || reducedMotion.matches) return;
  el.classList.remove("is-receiving");
  void el.offsetWidth;
  el.classList.add("is-receiving");
  setTimeout(() => el.classList.remove("is-receiving"), 460);
}

function animateSingleChestDrop(packId, chestRect, index, totalCount) {
  return new Promise((resolve) => {
    const finishLand = () => {
      const prev = chestIncomingStock.get(packId) ?? 0;
      if (prev <= 1) chestIncomingStock.delete(packId);
      else chestIncomingStock.set(packId, prev - 1);
      syncInventoryTray();
      pouch.dataset.count = "×" + visualStock(activePack);
      const targetBtn = document.querySelector(`.stage-foot .pack-options [data-pack="${CSS.escape(packId)}"]`) || pouch;
      pulseTrayReceive(targetBtn);
      playPackLand();
      if (!reducedMotion.matches && targetBtn) {
        stageFx.emitCardSnap?.("SSR", getElementCenter(targetBtn));
      }
      resolve();
    };

    if (reducedMotion.matches || $("#packs-view").hidden || phase !== "idle") {
      finishLand();
      return;
    }

    const targetBtn = document.querySelector(`.stage-foot .pack-options [data-pack="${CSS.escape(packId)}"]`) || pouch;
    targetBtn?.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "instant" });
    const targetRect = targetBtn?.getBoundingClientRect();
    if (!targetRect || !targetRect.width || !chestRect?.width) {
      finishLand();
      return;
    }

    const meta = packFaceMetadata(packId);
    const flyer = element("div", "chest-drop-pack");
    flyer.dataset.edition = meta.edition;
    flyer.setAttribute("aria-hidden", "true");

    const startX = chestRect.left + chestRect.width / 2;
    const startY = chestRect.top + chestRect.height / 2;
    const endX = targetRect.left + targetRect.width / 2;
    const endY = targetRect.top + targetRect.height / 2;
    const dx = endX - startX;
    const dy = endY - startY;
    const spreadX = (index - (totalCount - 1) / 2) * 28;
    const peakRot = clamp(spreadX * 0.45, -24, 24);

    flyer.style.left = `${(startX - 18).toFixed(1)}px`;
    flyer.style.top = `${(startY - 27).toFixed(1)}px`;
    document.body.append(flyer);
    playPackDrop();

    const anim = flyer.animate(
      [
        { transform: "translate3d(0, 0, 0) scale(0.45) rotate(0deg)", opacity: 0.9 },
        {
          transform: `translate3d(${spreadX.toFixed(1)}px, -42px, 0) scale(1.1) rotate(${peakRot.toFixed(1)}deg)`,
          opacity: 1,
          offset: 0.28,
        },
        {
          transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.68) rotate(${(Math.sign(spreadX || 1) * 6).toFixed(1)}deg)`,
          opacity: 0.96,
        },
      ],
      {
        duration: 580,
        easing: "cubic-bezier(.32, .02, .68, 1)",
        fill: "forwards",
      }
    );

    anim.finished.then(
      () => {
        flyer.remove();
        finishLand();
      },
      () => {
        flyer.remove();
        finishLand();
      }
    );
  });
}

async function openLevelChest() {
  unlockAudio();
  if (chestDropping || phase !== "idle") return;
  if (chests < 1 || displayedChests < 1) {
    showInfoToast({
      badgeText: "宝箱",
      title: "暂无藏书宝箱",
      rewardText: "藏书升阶、每日赠礼或奖杯皆可获赠宝箱",
      durationMs: 2800,
    });
    return;
  }

  chestDropping = true;
  levelChestBtn?.setAttribute("aria-busy", "true");
  const level = levelFor(experience());
  const chestRect = levelChestBtn?.getBoundingClientRect();

  // Commit entire chest reward atomically to save upfront so a refresh mid-animation never loses items
  const reward = await updateCollection(() => {
    if (chests < 1) return null;
    chests--;
    const rolled = rollChestReward(level);
    if (rolled.coins > 0) balance += rolled.coins;
    if (rolled.packId && rolled.packCount > 0) {
      stock[rolled.packId] = (stock[rolled.packId] ?? 0) + rolled.packCount;
    }
    if (rolled.bonusPackId && rolled.bonusPackCount > 0) {
      stock[rolled.bonusPackId] = (stock[rolled.bonusPackId] ?? 0) + rolled.bonusPackCount;
    }
    trophyState.counters.chestsOpened = (trophyState.counters.chestsOpened || 0) + 1;
    return rolled;
  });

  if (!reward) {
    chestDropping = false;
    levelChestBtn?.removeAttribute("aria-busy");
    return;
  }

  const drops = [];
  if (reward.packId && reward.packCount > 0) {
    for (let i = 0; i < reward.packCount; i++) drops.push(reward.packId);
  }
  if (reward.bonusPackId && reward.bonusPackCount > 0) {
    for (let i = 0; i < reward.bonusPackCount; i++) drops.push(reward.bonusPackId);
  }

  // Hold visual stock back so each tray slot visibly ticks up as each pack lands!
  for (const id of drops) {
    chestIncomingStock.set(id, (chestIncomingStock.get(id) ?? 0) + 1);
  }

  displayedChests = chests;
  syncChestUI(displayedChests);
  rebuildInventoryTray();
  syncInventoryTray();
  pouch.dataset.count = "×" + visualStock(activePack);

  if (levelChestBtn && !reducedMotion.matches) {
    levelChestBtn.classList.remove("is-opening");
    void levelChestBtn.offsetWidth;
    levelChestBtn.classList.add("is-opening");
    setTimeout(() => levelChestBtn.classList.remove("is-opening"), 520);
  }
  playChestOpen();
  if (!reducedMotion.matches && chestRect) {
    stageFx.emitChestBurst?.(chestRect);
  }
  showInfoToast({
    badgeText: "宝箱",
    title: `开启${reward.title}`,
    rewardText: `获赠 ${reward.summaryText}`,
    durationMs: 4600,
  });

  try {
    if (reducedMotion.matches || drops.length === 0) {
      chestIncomingStock.clear();
    } else {
      const flightPromises = [];
      for (let i = 0; i < drops.length; i++) {
        if (!chestDropping || phase !== "idle" || $("#packs-view").hidden) break;
        const liveRect = levelChestBtn?.getBoundingClientRect() || chestRect;
        flightPromises.push(animateSingleChestDrop(drops[i], liveRect, i, drops.length));
        if (i < drops.length - 1) await pause(130);
      }
      await Promise.all(flightPromises);
    }
  } finally {
    chestIncomingStock.clear();
    chestDropping = false;
    levelChestBtn?.removeAttribute("aria-busy");
    refresh();
    runTrophyCheck();
  }
}

if (levelChestBtn) {
  levelChestBtn.addEventListener("click", () => openLevelChest());
}

function syncFavButtonNode(btn, isFav) {
  if (!btn) return;
  btn.classList.toggle("is-fav", isFav);
  btn.setAttribute("aria-pressed", String(isFav));
  if (btn.classList.contains("detail-fav-btn")) {
    btn.textContent = isFav ? "♥ 已收藏" : "♡ 收藏";
    btn.setAttribute("aria-label", isFav ? "取消星标收藏" : "加入星标收藏");
  } else {
    btn.textContent = isFav ? "♥" : "♡";
    btn.setAttribute("aria-label", isFav ? "取消星标收藏" : "收藏此切片");
  }
}

async function toggleFavorite(sliceKey) {
  if (!sliceKey) return;
  unlockAudio();
  let nextState = false;
  await updateCollection(() => {
    if (favorites.has(sliceKey)) {
      favorites.delete(sliceKey);
      nextState = false;
    } else {
      favorites.add(sliceKey);
      nextState = true;
    }
    return true;
  });

  playFavoriteToggle(nextState);
  for (const node of document.querySelectorAll("[data-fav-key]")) {
    if (node.dataset.favKey === sliceKey) syncFavButtonNode(node, nextState);
  }
  syncRevealUtilityButtons();
  if (!$("#collection-view").hidden && favoritesOnly) {
    renderCollection();
  }
  runTrophyCheck();
}

async function handleShareCard(card, getPortraitEl, btnEl) {
  if (!card || !btnEl || btnEl.dataset.busy === "1") return;
  unlockAudio();
  btnEl.dataset.busy = "1";
  const originalText = btnEl.dataset.origLabel || btnEl.textContent;
  btnEl.dataset.origLabel = originalText;
  btnEl.textContent = "生成中…";
  try {
    const portraitEl = typeof getPortraitEl === "function" ? getPortraitEl() : getPortraitEl;
    await downloadShareCard(card, portraitEl || null);
    playShareSnap();
    await updateCollection(() => {
      trophyState.counters.shares = (trophyState.counters.shares || 0) + 1;
      return true;
    });
    btnEl.textContent = "已保存 ✓";
    btnEl.classList.add("is-saved");
    runTrophyCheck();
    setTimeout(() => {
      if (btnEl.isConnected) {
        btnEl.textContent = originalText;
        btnEl.classList.remove("is-saved");
      }
      delete btnEl.dataset.busy;
    }, 1500);
  } catch (err) {
    console.error("Share card export failed:", err);
    btnEl.textContent = "导出失败";
    setTimeout(() => {
      if (btnEl.isConnected) btnEl.textContent = originalText;
      delete btnEl.dataset.busy;
    }, 1500);
  }
}

// ============================================================================
// Deferred Level-Up Probability Dialog (#promotion, shown on return to Home)
// ============================================================================

function showPromotionDialog({ beforeLevel, afterLevel, rewardNoteText }) {
  if (!promotionDialog || isCardFocusActive() || details.open || $("#packs-view").hidden) return false;
  $("#level-change").textContent = `${beforeLevel} → ${afterLevel} 级`;
  $("#reward-note").textContent = rewardNoteText;
  const prevOdds = oddsFor(beforeLevel);
  const nextOdds = oddsFor(afterLevel);
  $("#level-rates").replaceChildren(
    ...nextOdds.map((rule, index) => {
      const row = element("div");
      row.append(
        badge(rule.rarity),
        element("span", "", `${prevOdds[index].probabilityPercent.toFixed(2)}%`),
        element("span", "", "→"),
        element("strong", "", `${rule.probabilityPercent.toFixed(2)}%`)
      );
      return row;
    })
  );
  // Suspend lingering toast/banner so the probability modal takes clean center stage
  suspendFloatingNotifications();
  if (!promotionDialog.open) promotionDialog.showModal();
  playLevelToast();
  return true;
}

if (promotionDialog) {
  promotionDialog.addEventListener("click", (event) => {
    if (event.target !== promotionDialog) return;
    const bounds = promotionDialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      promotionDialog.close();
    }
  });
  promotionDialog.addEventListener("close", () => {
    if (levelChestBtn && chests > 0 && !reducedMotion.matches && !$("#packs-view").hidden) {
      levelChestBtn.classList.remove("is-opening");
      void levelChestBtn.offsetWidth;
      levelChestBtn.classList.add("is-opening");
      setTimeout(() => levelChestBtn.classList.remove("is-opening"), 520);
    }
    if (!isCardFocusActive() && trophyBannerQueue.length > 0) {
      pumpTrophyBanner();
    }
  });
}


details.addEventListener("click", (event) => {
  if (event.target !== details) return;
  const bounds = details.getBoundingClientRect();
  if (
    event.clientX < bounds.left ||
    event.clientX > bounds.right ||
    event.clientY < bounds.top ||
    event.clientY > bounds.bottom
  ) {
    details.close();
  }
});

// ============================================================================
// On-Demand 50,000,000 Rank & Archive Detail Modal (#details ONLY)
// ============================================================================

function renderTalents(talents, onClickTalent = null) {
  const row = element("div", "talents");
  talents.forEach((talent, index) => {
    const chip = onClickTalent ? element("button", "talent") : element("span", "talent");
    if (onClickTalent) {
      chip.type = "button";
      chip.setAttribute("aria-label", `${talent.name}（${talent.rarity}），点击查看五千万人排名`);
      chip.addEventListener("click", (e) => {
        e.stopPropagation();
        onClickTalent(talent);
      });
    }
    chip.dataset.grade = talent.rarity;
    chip.style.setProperty("--i", String(index));
    chip.append(badge(talent.rarity), element("span", "talent-name", talent.name));
    if (talent.early) {
      chip.append(element("em", "early-mark", "早"));
    }
    row.append(chip);
  });
  return row;
}

function inspectCard(kind, card, item = null, returnAction = null) {
  details.classList.remove("talents-only");
  const target = $("#details-content");
  const body = element("div", "detail-body");

  if (kind === "score") {
    const p = cardScorePlacement(card);
    const pct = p.exceededPercent >= 99.99 ? p.exceededPercent.toFixed(4) : p.exceededPercent.toFixed(2);
    $("#details-title").textContent = `${card.name} · 综合评分排名`;
    const panel = element("div", `rank-panel ${card.rarity}`);
    const head = element("div", "rank-head");
    head.append(badge(card.rarity), element("span", "", `综合评分 ${card.score} 分`));
    panel.append(
      head,
      element("div", "rank-main", `第 ${formatNum(p.rank)} 名`),
      element("div", "rank-sub", `全三国 ${formatNum(TOTAL_POPULATION)} 生灵中 · 超越 ${pct}%`)
    );
    const mortalCount = TOTAL_POPULATION - HERO_LIST.length;
    const sameBucketNote = p.tiedCount > 1
      ? `（全三国${p.tiedCount <= 20 ? "共" : "约"} ${formatNum(p.tiedCount)} 人同处 ${card.score} 分段，按连续综合实力精排）`
      : "";
    const copyText = card.isHero
      ? `此卡定格于公元 ${card.year} 年（${card.reignYear}）${formatAgePlain(card.ageMonths)}的「${card.sliceTitle || "演义切片"}」。排名依据全三国 ${formatNum(mortalCount)} 苍生与 ${formatNum(HERO_LIST.length)} 位演义人物的真实分值分布推算${sameBucketNote}，同一人物在不同年岁的分值与位次亦会随境遇起伏。`
      : `综合分由「体魄、才智、武勇、声望、风仪、气运」六维属性、一生寿数与稀有天赋的几何平均自然涌现。排名依据全三国 ${formatNum(mortalCount)} 苍生与 ${formatNum(HERO_LIST.length)} 位演义人物的真实分值分布推算${sameBucketNote}。`;
    body.append(panel, element("p", "rank-copy", copyText));
  } else if (kind === "lifespan") {
    const p = lifespanPlacement(card.lifeMonths);
    const pct = p ? (p.exceededPercent >= 99.99 ? p.exceededPercent.toFixed(4) : p.exceededPercent.toFixed(2)) : "—";
    $("#details-title").textContent = `${card.name} · 一生寿命排名`;
    const panel = element("div", `rank-panel ${card.lifespanRarity || "N"}`);
    const head = element("div", "rank-head");
    head.append(badge(card.lifespanRarity || "N"), element("span", "", `一生寿命 ${formatAgePlain(card.lifeMonths)}`));
    panel.append(
      head,
      element("div", "rank-main", p ? `第 ${formatNum(p.rank)} 名` : "未详"),
      element("div", "rank-sub", `全三国 ${formatNum(TOTAL_POPULATION)} 生灵中 · 超越 ${pct}%`)
    );
    const lifeCopy = `公元 ${card.birthYear} 年生于${card.region}。抽到时年方 ${formatAgePlain(card.ageMonths)}（公元 ${card.year} 年 · ${card.reignYear}），此后尚余 ${formatRemainingPlain(card.remainingMonths)} 光阴。汉末三国兵燹瘟疫频仍，活过七十二岁便已是百里挑一的高寿。`;
    body.append(panel, element("p", "rank-copy", lifeCopy));
  } else if (kind === "attribute" && item) {
    $("#details-title").textContent = `${card.name} · ${item.name}排名`;
    const panel = element("div", `rank-panel ${item.rarity}`);
    const head = element("div", "rank-head");
    head.append(badge(item.rarity), element("span", "", `${item.name} ${item.score} 分`));
    panel.append(
      head,
      element("div", "rank-main", `第 ${formatNum(item.rank)} 名`),
      element("div", "rank-sub", `全三国 ${formatNum(TOTAL_POPULATION)} 生灵中 · 超越 ${exceededPercent(item.rank)}%`)
    );
    body.append(
      panel,
      element("h3", "", "因果推演依据"),
      element("p", "rank-copy", item.basis || "综合当前人生阶段、寿数与天生禀赋推演。")
    );
  } else if (kind === "talent" && item) {
    $("#details-title").textContent = `${item.name} · 天赋排名`;
    const panel = element("div", `rank-panel ${item.rarity}`);
    const head = element("div", "rank-head");
    head.append(badge(item.rarity), element("span", "", item.early ? "生得太早 · 跨时代奇才" : "百里挑一天赋"));
    panel.append(
      head,
      element("div", "rank-main", `第 ${formatNum(item.rank)} 名`),
      element("div", "rank-sub", `全三国 ${formatNum(TOTAL_POPULATION)} 生灵中 · 超越 ${exceededPercent(item.rank)}%`)
    );
    body.append(panel, element("p", "rank-copy", item.description));
    if (item.examples) {
      body.append(element("p", "rank-examples", `可体现于：${item.examples}`));
    }
    if (item.early) {
      const box = element(
        "div",
        "rank-early-box",
        `生得太早：此艺要到公元 ${item.sinceYear} 年前后方才真正现世。身处公元 ${card.year} 年的汉末三国，这份罕世灵光无处施展，只能随荒年尘土隐没于史册之外。`
      );
      body.append(box);
    }
  }

  if (typeof returnAction === "function") {
    body.append(button("secondary detail-back", "← 返回上一页", returnAction));
  }

  target.replaceChildren(body);
  details.scrollTop = 0;
  if (!details.open) details.showModal();
}

function showDetails(card, talentsOnly = false) {
  details.classList.toggle("talents-only", talentsOnly);
  const talents = talentsFor(card);

  if (talentsOnly) {
    $("#details-title").textContent = `${card.name} · 全部天赋（点击查排名）`;
    const wrap = element("div", "detail-body");
    wrap.append(
      renderTalents(talents, (talent) => inspectCard("talent", card, talent, () => showDetails(card, true))),
      button("secondary detail-back", "查看完整人物档案", () => showDetails(card, false))
    );
    $("#details-content").replaceChildren(wrap);
    details.scrollTop = 0;
    if (!details.open) details.showModal();
    return;
  }

  $("#details-title").textContent = `${card.name} · 人生切片档案`;
  const target = $("#details-content");
  const body = element("div", "detail-body");
  const owned = entries.get(card.sliceKey)?.count ?? 0;

  const head = element("div", "detail-head");
  const headLeft = element("div", "detail-head-left");
  headLeft.append(badge(card.rarity), element("span", "detail-serial", card.serial || ""));
  const headActions = element("div", "detail-head-actions");
  const favBtn = button("fav-btn detail-fav-btn", "", () => toggleFavorite(card.sliceKey));
  favBtn.dataset.favKey = card.sliceKey;
  syncFavButtonNode(favBtn, favorites.has(card.sliceKey));
  const scoreBtn = element("button", `card-score-pill ${card.rarity}`, `${card.score} 分 ↗`);
  scoreBtn.type = "button";
  scoreBtn.addEventListener("click", () => inspectCard("score", card, null, () => showDetails(card, false)));
  headActions.append(favBtn, scoreBtn);
  head.append(headLeft, headActions);

  const detailActions = element("div", "detail-actions");
  const shareBtn = button("share-btn detail-share-btn", "保存晒卡 PNG", () => {
    handleShareCard(card, () => body.querySelector("pixel-portrait, .landscape"), shareBtn);
  });
  shareBtn.setAttribute("aria-label", `保存${card.name}的晒卡 PNG 图片`);
  detailActions.append(shareBtn);

  const info = element("div");
  const chapterLine = card.chapter
    ? `演义第 ${card.chapter} 回 · ${card.reignYear}（公元 ${card.year} 年）`
    : `${card.reignYear || ""} · 公元 ${card.year} 年`;
  info.append(
    element("p", "card-origin", chapterLine),
    element("p", "", `${card.gender} · ${card.region} · ${card.role}${card.sliceTitle ? ` · 【${card.sliceTitle}】` : ""}`),
    element(
      "p",
      "card-origin",
      `${card.factionLabel || "汉末"} · ${card.characterType}${owned ? ` · 此切片已藏 ${owned} 张` : " · 试阅未入藏"}`
    )
  );
  if (card.aliases) info.append(element("p", "card-origin", `字号 / 别名：${card.aliases}`));
  if (card.firstChapter || card.lastChapter) {
    info.append(element("p", "card-origin", `演义跨度：第 ${card.firstChapter || "—"} 回 — 第 ${card.lastChapter || "—"} 回`));
  }

  const lifeDl = element("dl", "detail-life");
  const dNow = element("div");
  dNow.append(element("dt", "", "抽到时"), element("dd", "", formatAgePlain(card.ageMonths ?? 0)));
  const dRem = element("div", card.remainingMonths <= 12 ? "is-urgent" : "");
  dRem.append(element("dt", "", "还能活"), element("dd", "", formatRemainingPlain(card.remainingMonths)));
  const dLife = element("div");
  const lifeDt = element("dt");
  const lifeBtn = button("life-rank-btn", "一生寿命 ↗", () => inspectCard("lifespan", card, null, () => showDetails(card, false)));
  if (card.lifespanTier) lifeBtn.append(" ", badge(card.lifespanRarity));
  lifeDt.append(lifeBtn);
  dLife.append(lifeDt, element("dd", "", formatAgePlain(card.lifeMonths ?? 0)));
  lifeDl.append(dNow, dRem, dLife);

  body.append(head, portrait(card), detailActions, info, lifeDl);

  if (card.wish) {
    const wishBox = element("div", "detail-wish");
    wishBox.append(element("b", "", "此时的愿望"), `「${card.wish}」`);
    body.append(wishBox);
  }

  if (card.description) {
    body.append(element("h3", "", card.isHero ? "演义切片记事" : "苍生纪事"), element("p", "", card.description));
  }

  body.append(element("h3", "", "六维因果属性（点击查排名与依据）"));
  const attrGrid = element("div", "detail-attrs");
  for (const attr of card.attributes || []) {
    const isRareAttr = attr.tier >= 1 || (attr.rarity && attr.rarity !== "N");
    const btn = element("button", `detail-attr-btn${isRareAttr ? ` grade-${attr.rarity}` : ""}`);
    btn.type = "button";
    btn.dataset.rarity = attr.rarity || "N";
    btn.append(element("span", "", attr.name), element("strong", "", String(attr.score)));
    if (isRareAttr) btn.append(badge(attr.rarity));
    btn.addEventListener("click", () => inspectCard("attribute", card, attr, () => showDetails(card, false)));
    attrGrid.append(btn);
  }
  body.append(attrGrid);

  body.append(element("h3", "", "三国天赋（点击查排名）"));
  if (talents.length > 0) {
    body.append(renderTalents(talents, (talent) => inspectCard("talent", card, talent, () => showDetails(card, false))));
  } else {
    body.append(element("p", "card-origin", "凡人之姿 · 此生未觉醒百里挑一天赋。"));
  }

  target.replaceChildren(body);
  details.scrollTop = 0;
  if (!details.open) details.showModal();
}

// ============================================================================
// Stats, Progress & Pack Picker Rendering
// ============================================================================

function renderStats() {
  const totalCards = totalCardsDrawn();
  const realXp = experience();
  const realLevel = levelFor(realXp);
  const heroesOwned = ownedHeroSet().size;

  if (!isCardFocusActive() && !pendingReturnCelebration && !celebrationActive) {
    displayedXp = realXp;
    displayedChests = chests;
  }

  if ((stock[activePack] ?? 0) === 0 && (phase === "idle" || phase === "summary")) {
    const fallback = ownedPackIds()[0] ?? "sg_all";
    if (fallback !== activePack) {
      selectPack(fallback, { animate: initialized && phase === "idle", sound: false });
    }
  }

  rebuildInventoryTray();
  syncInventoryTray();
  const shownActiveStock = visualStock(activePack);
  pouch.dataset.count = "×" + shownActiveStock;
  const hasStock = (stock[activePack] ?? 0) > 0;
  const openBtn = $("#open-selected");
  openBtn.disabled = false; // Clicking with 0 stock navigates smoothly to #shop
  openBtn.classList.toggle("is-empty", !hasStock);
  openBtn.innerHTML = hasStock ? '开启卡包 · 5张 <span aria-hidden="true">⟶</span>' : "库存不足 · 去市集领取";

  renderLevelStrip(displayedXp);
  syncChestUI(displayedChests);
  syncNavBadges();

  $("#odds").replaceChildren(...oddsFor(realLevel).map((rule) => {
    const item = element("div");
    item.append(badge(rule.rarity), element("span", "", rule.probabilityPercent.toFixed(2) + "%"));
    return item;
  }));

  for (const target of [$("#home-stats"), $("#collection-stats")]) {
    target.replaceChildren(
      ...[
        [entries.size, "已藏切片"],
        [heroesOwned, "演义人物"],
        [draws || Math.ceil(totalCards / CARDS_PER_PACK), "累计开包"],
      ].map(([number, label]) => {
        const box = element("div");
        box.append(element("strong", "", String(number)), element("span", "", label));
        return box;
      })
    );
  }

  const status = $("#save-status");
  status.textContent = storageFailed ? "仅本次有效" : "本地存档";
  status.classList.toggle("error", storageFailed);
}

function renderProgress() {
  const heroesOwned = ownedHeroSet();
  for (const target of [$("#home-progress"), $("#collection-progress")]) {
    target.replaceChildren(
      ...themes.map(({ name, heroIds }) => {
        const value = heroIds.filter((id) => heroesOwned.has(id)).length;
        const row = element("div", "progress-row");
        const caption = element("div");
        caption.append(element("span", "", name), element("span", "", `${value} / ${heroIds.length}`));
        const meter = element("progress");
        meter.max = heroIds.length;
        meter.value = value;
        meter.setAttribute("aria-label", name);
        row.append(caption, meter);
        return row;
      })
    );
  }
}

// ============================================================================
// Hover 3D Tilt & Pack Switching on Ready Stage (Synced with WebGL #pack3d)
// ============================================================================

const hoverState = {
  active: false,
  tx: 0,
  ty: 0,
  x: 0,
  y: 0,
  gx: 50,
  gy: 35,
  th: 0,
  h: 0,
  raf: 0,
};

function stepHoverTilt() {
  hoverState.raf = 0;
  hoverState.x += (hoverState.tx - hoverState.x) * 0.16;
  hoverState.y += (hoverState.ty - hoverState.y) * 0.16;
  hoverState.h += (hoverState.th - hoverState.h) * 0.18;
  displayCase.style.setProperty("--px", hoverState.x.toFixed(4));
  displayCase.style.setProperty("--py", hoverState.y.toFixed(4));
  displayCase.style.setProperty("--gx", hoverState.gx.toFixed(1) + "%");
  displayCase.style.setProperty("--gy", hoverState.gy.toFixed(1) + "%");
  displayCase.style.setProperty("--hover", hoverState.h.toFixed(4));
  pack3d?.setTilt(hoverState.x, hoverState.y);

  const settled =
    Math.abs(hoverState.tx - hoverState.x) < 0.003 &&
    Math.abs(hoverState.ty - hoverState.y) < 0.003 &&
    Math.abs(hoverState.th - hoverState.h) < 0.003;
  if (!settled) {
    hoverState.raf = requestAnimationFrame(stepHoverTilt);
  } else if (!hoverState.active) {
    displayCase.classList.remove("hovering");
    displayCase.style.setProperty("--px", "0");
    displayCase.style.setProperty("--py", "0");
    displayCase.style.setProperty("--hover", "0");
    pack3d?.setTilt(0, 0);
  }
}

function scheduleHoverTilt() {
  if (!hoverState.raf && !reducedMotion.matches) {
    hoverState.raf = requestAnimationFrame(stepHoverTilt);
  }
}

function clearHoverTilt(immediate = false) {
  hoverState.active = false;
  hoverState.tx = 0;
  hoverState.ty = 0;
  hoverState.th = 0;
  if (immediate || reducedMotion.matches) {
    if (hoverState.raf) cancelAnimationFrame(hoverState.raf);
    hoverState.raf = 0;
    hoverState.x = 0;
    hoverState.y = 0;
    hoverState.h = 0;
    displayCase.classList.remove("hovering");
    displayCase.style.setProperty("--px", "0");
    displayCase.style.setProperty("--py", "0");
    displayCase.style.setProperty("--hover", "0");
    pack3d?.setTilt(0, 0);
  } else {
    scheduleHoverTilt();
  }
}

let finishPackSwap = null;

function rarityKeysForPack(product) {
  if (product?.professionNames) {
    const tiers = new Set(HERO_LIST.filter(h => product.professionNames.includes(h.name)).map(h => h.rarity));
    return RARITIES.map(r => r.key).filter(key => tiers.has(key));
  }
  const f = product?.filter || product || {};
  if (f.female === true) {
    const minT = Math.max(0, Number(f.minTier) || 0);
    return RARITIES.slice(minT, 4).map(r => r.key);
  }
  if (product?.region && !HERO_LIST.some(h => h.province === product.region && h.tier === 4)) return RARITIES.slice(0, 4).map(r => r.key);
  const minimumTier = f.urOnly ? 4 : f.rareOnly || f.famousOnly ? 2 : Math.max(0, Number(f.minTier) || 0);
  return RARITIES.slice(minimumTier).map(rarity => rarity.key);
}

function packFaceMetadata(id, product = resolvePackProduct(id)) {
  const pack = packs.get(product?.packId ?? id) ?? SANGUO_PACKS[0];
  const edition = product?.edition
    || (product?.shelfTier === "gold" ? "gold" : product?.shelfTier === "blue" ? "blue" : pack.edition);
  return {
    rarityKeys: product?.rarityKeys || rarityKeysForPack(product),
    id: product ? product.id : pack.id,
    title: product ? (product.title || product.name) : pack.title,
    name: product ? (product.cover || product.subtitle || product.tag || "演义专柜") : pack.name,
    code: product ? (product.code || "SP") : pack.code,
    edition,
    subtitle: product ? (product.subtitle || product.tag || product.desc || pack.subtitle) : pack.subtitle,
    cardsPerPack: product?.cardsPerPack ?? pack.cardsPerPack,
  };
}

const swapLayers = [];

function applyPackFace(id, product = resolvePackProduct(id)) {
  const meta = packFaceMetadata(id, product);
  const cardsCount = meta.cardsPerPack || CARDS_PER_PACK;
  const stockKey = product?.id ?? id;
  pouch.dataset.count = "×" + visualStock(stockKey);
  displayCase.dataset.edition = meta.edition;
  packStage.dataset.edition = meta.edition;
  $("#pack-name").textContent = meta.title;
  $("#pack-edition").textContent = meta.name;
  const codeEl = $("#pack-code");
  if (codeEl) codeEl.textContent = meta.code;
  const badgeEl = $("#pack-cards-badge");
  if (badgeEl) badgeEl.textContent = `${cardsCount}张`;
  pouch.setAttribute("aria-label", `打开${packFullName(stockKey)}（${cardsCount}张）卡包`);

  $(".pack-rarities").replaceChildren(...meta.rarityKeys.map(key => element("i", `r-pill ${key}`, key)));
  pack3d?.setPack(meta);
}

function cancelSwitchAnim() {
  finishPackSwap?.();
  applyPackFace(activePack);
}

function selectPack(id, { animate = true, sound = true } = {}) {
  if (phase !== "idle" || !isKnownPackId(id)) return;
  if ((stock[id] ?? 0) === 0 && getInventoryPackOrder().some((pid) => (stock[pid] ?? 0) > 0)) return;
  finishPackSwap?.();
  const prev = activePack;
  const faceFor = key => document.querySelector(`.stage-foot [data-pack="${CSS.escape(key)}"] canvas`);
  const incoming = faceFor(id);
  const origin = incoming?.getBoundingClientRect();
  activePack = id;
  syncInventoryTray();
  if (prev === id || !animate || reducedMotion.matches || $("#packs-view").hidden) {
    cancelSwitchAnim();
    return;
  }
  if (sound) {
    unlockAudio();
    playSelectPack();
  }
  applyPackFace(id);
  const outgoing = faceFor(prev);
  if (!origin?.width || !outgoing || !stock[prev]) return;
  const destination = outgoing.getBoundingClientRect();
  if (!destination.width || !pack3d?.isReady()) return;
  const center = pack3dCanvas.getBoundingClientRect();
  if (!center.width) return;
  if (!swapLayers.length) {
    for (let i = 0; i < 2; i++) {
      const layer = element("canvas", "pack-swap-flight");
      layer.setAttribute("aria-hidden", "true");
      swapLayers.push({ layer, renderer: createPack3d(layer, { manual: true }) });
    }
  }
  if (!swapLayers.every(({ renderer }) => renderer.isReady())) return;

  const landing = outgoing.closest(".inventory-pouch");
  const flights = [
    { key: prev, from: center, to: destination, dir: -1 },
    { key: id, from: origin, to: center, dir: 1 },
  ];
  swapLayers.forEach(({ layer, renderer }, i) => {
    Object.assign(layer.style, { left: "0", top: "0", width: center.width + "px",
      height: center.height + "px", transformOrigin: "0 0" });
    document.body.append(layer);
    renderer.setPack(packFaceMetadata(flights[i].key));
  });
  let frame;
  const finish = () => {
    cancelAnimationFrame(frame);
    finishPackSwap = null;
    pouch.classList.remove("swap-in-flight");
    landing.classList.remove("swap-in-flight");
    for (const { layer } of swapLayers) layer.remove();
  };
  finishPackSwap = finish;
  const start = performance.now();
  function paint(now) {
    if (document.hidden || !swapLayers.every(({renderer}) => renderer.isReady())) { finish(); return; }
    const t = Math.min(1, (now - start) / 700);
    const e = t * t * (3 - 2 * t);
    flights.forEach(({ from, to, dir }, i) => {
      const { layer, renderer } = swapLayers[i];
      const mini = dir < 0 ? to : from;
      const small = mini.height * 1.38 / center.height;
      const scale = dir < 0 ? 1 + (small - 1) * e : small + (1 - small) * e;
      const x = (from.x + from.width / 2) * (1-e) + (to.x + to.width / 2) * e
        + dir * Math.sin(Math.PI * e) * Math.min(68, innerWidth * .15);
      const y = (from.y + from.height / 2) * (1-e) + (to.y + to.height / 2) * e;
      layer.style.transform = `translate(${x - center.width * scale / 2}px,${y - center.height * scale / 2}px) scale(${scale})`;
      renderer.draw(now, dir * Math.PI * 2 * e);
    });
    if (t < 1) frame = requestAnimationFrame(paint);
    else finish();
  }
  pouch.classList.add("swap-in-flight");
  landing.classList.add("swap-in-flight");
  paint(start);
}

// ============================================================================
// Ceremony Theater Layers & Helpers
// ============================================================================

function dimTo(value) {
  if (dimEl) dimEl.style.opacity = String(value);
}

function triggerScreenFlash(grade) {
  if (!flashEl || reducedMotion.matches) return;
  flashEl.className = `ceremony-flash ${grade}`;
  void flashEl.offsetWidth;
  flashEl.classList.add("go");
}

function triggerUrSplash(text, cls) {
  if (!urSplashEl || reducedMotion.matches) return;
  const word = urSplashEl.querySelector("b");
  if (word) word.textContent = text;
  urSplashEl.className = `ur-splash ${cls}`;
  void urSplashEl.offsetWidth;
  urSplashEl.classList.add("go");
}

function triggerBeatPulse() {
  if (!beatEl || reducedMotion.matches) return;
  beatEl.classList.remove("go");
  void beatEl.offsetWidth;
  beatEl.classList.add("go");
}

function triggerOmenShiftFx(fromGrade, toGrade) {
  displayCase.dataset.omen = toGrade;
  displayCase.classList.add("omen-upgrade", "omen-shifted");
  pack3d?.setOmen(toGrade);
  playUpgradeChime();
  if (!reducedMotion.matches) {
    const rect = pouch.getBoundingClientRect();
    if (typeof stageFx.emitOmenShift === "function") {
      stageFx.emitOmenShift(rect, fromGrade, toGrade);
    } else {
      stageFx.flash(toGrade);
      stageFx.burst(toGrade, getElementCenter(pouch));
    }
  }
  vibrate([15, 22, 20]);
}

function endCeremony({ clearFx = false } = {}) {
  if (ceremonyState) {
    for (const t of ceremonyState.timers) clearTimeout(t);
    ceremonyState.timers.length = 0;
    try { ceremonyState.cancelShed?.(); } catch {}
    ceremonyState.cancelShed = null;
    ceremonyState = null;
  }
  stopCeremonyAudio();
  document.body.classList.remove("in-ceremony");
  dimTo(0);
  raysEl?.classList.remove("go");
  beatEl?.classList.remove("go");
  urSplashEl?.classList.remove("go");
  flashEl?.classList.remove("go");
  if (ceremonySkipHint) ceremonySkipHint.hidden = true;
  revealCardArea?.classList.remove("stack-pending");
  activeFlipCard?.plate?.classList.remove("foil", "dissolve");
  if (clearFx) stageFx.clear();
}

function skipCeremony() {
  if (!ceremonyState) return;
  const { flipCard, slot, slotIndex, grade, sessionId, slotToken } = ceremonyState;
  endCeremony({ clearFx: false });

  if (!activeSession || activeSession.id !== sessionId || activeSession.slotToken !== slotToken) return;

  packStage.dataset.grade = grade;
  flipCard.finishImmediate();
  slot.revealed = true;
  slot.flipDone = true;
  syncTrayUI(slotIndex);
  renderCardStack(countUnrevealed(activeSession));
  updateRevealControls();
  playCardSnap(grade);

  if (!reducedMotion.matches && (grade === "SSR" || grade === "UR")) {
    requestAnimationFrame(() => {
      if (activeSession?.id === sessionId && activeSession.slotToken === slotToken) {
        stageFx.emitCardAura(grade, flipCard.plate);
      }
    });
  }
}

// ============================================================================
// Physical Stacked Card Deck & Inline 5-Card Tray
// ============================================================================

function renderCardStack(behindCount) {
  if (!cardStackEl) return;
  const behind = Math.min(4, Math.max(0, behindCount));
  revealCardArea.classList.toggle("with-stack", behind > 0);
  if (behind <= 0) {
    cardStackEl.replaceChildren();
    return;
  }
  const sheets = Array.from({ length: behind }, (_, i) => {
    const sheet = element("div", "stack-sheet");
    sheet.style.setProperty("--stack-depth", String(behind - i));
    return sheet;
  });
  cardStackEl.replaceChildren(...sheets);
}

function renderTraySlotContent(slotEl, slotData, index) {
  slotEl.replaceChildren();
  slotEl.dataset.slot = String(index);
  slotEl.classList.toggle("is-active", activeSession?.currentIndex === index);

  if (!slotData.revealed) {
    slotEl.dataset.state = "sealed";
    delete slotEl.dataset.rarity;
    slotEl.classList.remove("is-new", "is-hero");
    slotEl.setAttribute("aria-label", `第 ${index + 1} 张未翻开切片，点击翻开`);
    slotEl.append(
      element("span", "tray-slot-index", String(index + 1)),
      element("span", "tray-slot-seal", "未启")
    );
    return;
  }

  const { card, isNew } = slotData;
  slotEl.dataset.state = "revealed";
  slotEl.dataset.rarity = card.rarity;
  slotEl.classList.toggle("is-new", Boolean(isNew));
  slotEl.classList.toggle("is-hero", Boolean(card.isHero));
  slotEl.setAttribute("aria-label", `第 ${index + 1} 张 ${card.rarity} ${card.name}，${card.score} 分，点击查看`);

  const head = element("span", "tray-slot-head");
  head.append(badge(card.rarity), element("span", "tray-slot-score", `${card.score}`));
  const subText = card.sliceTitle
    ? `${card.year}年 · ${card.sliceTitle}`
    : `${card.year}年 · ${card.role}`;
  slotEl.append(
    head,
    element("strong", "tray-slot-name", card.name),
    element("small", "tray-slot-sub", subText)
  );
  if (isNew) {
    const dot = element("i", "tray-new-dot", "新");
    dot.setAttribute("aria-label", "新藏");
    slotEl.append(dot);
  }
}

function buildPackTray(session) {
  if (session.isPreview || session.cards.length <= 1) {
    packTray.hidden = true;
    packTray.replaceChildren();
    return;
  }
  packTray.hidden = false;
  const nodes = session.cards.map((slotData, index) => {
    const slotBtn = element("button", "tray-slot");
    slotBtn.type = "button";
    slotBtn.setAttribute("role", "listitem");
    renderTraySlotContent(slotBtn, slotData, index);
    slotBtn.addEventListener("click", () => {
      if (!activeSession || activeSession.id !== session.id || activeSession.cascading || isSwipingOut) return;
      unlockAudio();
      if (index === activeSession.currentIndex && ceremonyState) {
        skipCeremony();
        return;
      }
      showSlot(index);
    });
    return slotBtn;
  });
  packTray.replaceChildren(...nodes);
}

function syncTrayUI(pulseIndex = -1) {
  if (!activeSession || packTray.hidden) return;
  const slots = packTray.querySelectorAll(".tray-slot");
  slots.forEach((slotEl, index) => {
    const data = activeSession.cards[index];
    if (!data) return;
    renderTraySlotContent(slotEl, data, index);
    if (index === pulseIndex) {
      slotEl.classList.remove("just-revealed");
      void slotEl.offsetWidth;
      slotEl.classList.add("just-revealed");
    }
  });
}

function countUnrevealed(session) {
  if (!session) return 0;
  return session.cards.filter((s) => !s.revealed).length;
}

function findNextUnrevealedIndex(session) {
  if (!session) return -1;
  for (let i = session.currentIndex + 1; i < session.cards.length; i++) {
    if (!session.cards[i].revealed) return i;
  }
  for (let i = 0; i < session.cards.length; i++) {
    if (!session.cards[i].revealed) return i;
  }
  return -1;
}

function syncRevealUtilityButtons() {
  if (!revealFavBtn || !revealShareBtn) return;
  const session = activeSession;
  const slot = session?.cards?.[session.currentIndex];
  const visible =
    phase === "revealing" &&
    Boolean(session) &&
    Boolean(slot?.revealed) &&
    !ceremonyState &&
    !session.cascading;

  revealFavBtn.hidden = !visible;
  revealShareBtn.hidden = !visible;
  if (!visible || !slot?.card) return;

  const key = slot.card.sliceKey;
  revealFavBtn.dataset.favKey = key;
  syncFavButtonNode(revealFavBtn, favorites.has(key));
  if (revealShareBtn.dataset.busy !== "1") {
    revealShareBtn.textContent = "晒卡";
    revealShareBtn.classList.remove("is-saved");
  }
}

function updateRevealControls() {
  const session = activeSession;
  if (!session) {
    syncRevealUtilityButtons();
    return;
  }

  const remaining = countUnrevealed(session);
  const inCeremony = Boolean(ceremonyState);

  revealCounter.textContent = session.isPreview
    ? "试阅"
    : `${session.currentIndex + 1} / ${session.cards.length}`;
  revealAllBtn.hidden = session.isPreview || remaining === 0 || session.cascading;
  revealAllBtn.disabled = session.cascading;
  syncRevealUtilityButtons();

  if (session.isPreview) {
    revealBackBtn.textContent = "← 返回藏录";
    revealNextBtn.disabled = false;
    revealNextBtn.innerHTML = inCeremony
      ? '跳过演出 <span aria-hidden="true">✦</span>'
      : '前往开包 <span aria-hidden="true">⟶</span>';
    return;
  }

  revealBackBtn.textContent = "← 返回卡包";
  revealNextBtn.disabled = session.cascading;

  if (inCeremony) {
    revealNextBtn.innerHTML = '跳过演出 <span aria-hidden="true">✦</span>';
  } else if (remaining > 0) {
    revealNextBtn.innerHTML = '下一张 <span aria-hidden="true">→</span>';
  } else {
    revealNextBtn.innerHTML = '五卡总览 <span aria-hidden="true">✦</span>';
  }

}

function cleanupCardSurface() {
  endCeremony({ clearFx: false });
  isSwipingOut = false;
  if (activeFlipCard) {
    try { activeFlipCard.destroy(); } catch {}
    activeFlipCard = null;
  }
  stageFx.stopAura();
}

// ============================================================================
// 100bcards-Grade Ceremony Director + Slot Presentation
// ============================================================================

function runCardCeremony(slot, index, flipCard, sessionId, slotToken) {
  const session = activeSession;
  if (!session || session.id !== sessionId || session.slotToken !== slotToken) return;

  const grade = slot.card.rarity;
  const big = Math.max(window.innerWidth, window.innerHeight);

  // Reduced motion: instant crisp reveal with no ceremony timers, dimming, or dissolve
  if (reducedMotion.matches) {
    packStage.dataset.grade = grade;
    flipCard.finishImmediate();
    slot.revealed = true;
    slot.flipDone = true;
    syncTrayUI(index);
    renderCardStack(countUnrevealed(session));
    updateRevealControls();
    playFlip(grade);
    return;
  }

  // Tier 0 (N): instant snappy ~180ms reveal, ZERO dim
  if (grade === "N") {
    packStage.dataset.grade = "N";
    slot.revealed = true;
    syncTrayUI(index);
    renderCardStack(countUnrevealed(session));
    updateRevealControls();

    const origin = getElementCenter(flipCard.stage);
    playCardSnap("N");
    stageFx.emitCardSnap?.("N", origin);
    flipCard.flip().then(() => {
      if (!activeSession || activeSession.id !== sessionId || activeSession.slotToken !== slotToken) return;
      slot.flipDone = true;
      updateRevealControls();
    });
    return;
  }

  // Tier 1 (R): crisp ~350ms + 2 ripples + cyan floatDots, ZERO dim
  if (grade === "R") {
    packStage.dataset.grade = "R";
    slot.revealed = true;
    syncTrayUI(index);
    renderCardStack(countUnrevealed(session));
    updateRevealControls();

    const origin = getElementCenter(flipCard.stage);
    playCardSnap("R");
    stageFx.emitCardSnap?.("R", origin);
    flipCard.flip().then(() => {
      if (!activeSession || activeSession.id !== sessionId || activeSession.slotToken !== slotToken) return;
      const [cx, cy, rect] = getCardCenterRect(flipCard.stage);
      stageFx.ripples?.(cx, cy, RARITY_COLORS.R, 2, big * 0.45, 1.35, 0.24);
      stageFx.floatDots?.(cx, cy, "R", 24, rect.width * 0.85);
      slot.flipDone = true;
      updateRevealControls();
    });
    return;
  }

  // Tier 2/3/4 (SR / SSR / UR): Full skippable theater ceremony!
  const state = {
    sessionId,
    slotToken,
    grade,
    slot,
    slotIndex: index,
    flipCard,
    timers: [],
    cancelShed: null,
  };
  ceremonyState = state;

  const isAlive = () =>
    ceremonyState === state &&
    activeSession?.id === sessionId &&
    activeSession.slotToken === slotToken;

  const at = (ms, fn) => {
    const t = setTimeout(() => {
      if (isAlive()) fn();
    }, ms);
    state.timers.push(t);
  };

  document.body.classList.add("in-ceremony");
  revealCardArea.classList.add("stack-pending");
  if (ceremonySkipHint) ceremonySkipHint.hidden = false;
  updateRevealControls();

  // --- SR Ceremony (~2.1s, skippable anytime) ---
  if (grade === "SR") {
    packStage.dataset.grade = "SR";
    dimTo(0.48);
    playCeremonySwell("SR");
    stageFx.band?.(["#efe4ff", "#b98cff", "#8b4dff", "#efe4ff"], {
      duration: 1.4,
      thick: 0.48,
      amp: 18,
      alpha: 0.58,
    });
    stageFx.band?.(["#fbf6ff", "#d9c2ff", "#fbf6ff"], {
      duration: 1.55,
      thick: 0.28,
      amp: 12,
      alpha: 0.44,
      delay: 0.16,
    });
    stageFx.bubble?.(window.innerWidth / 2, window.innerHeight + 10, 28, {
      colors: RARITY_COLORS.SR,
      spreadX: window.innerWidth * 0.5,
      size: [3, 11],
      rise: [120, 250],
      life: [1.5, 2.3],
      window: 0.9,
    });

    at(480, () => {
      revealCardArea.classList.remove("stack-pending");
      flipCard.present();
      playFlip("SR");
      slot.revealed = true;
      syncTrayUI(index);
      renderCardStack(countUnrevealed(activeSession));
      flipCard.flip();
    });

    at(1100, () => {
      const [cx, cy, rect] = getCardCenterRect(flipCard.stage);
      stageFx.ripples?.(cx, cy, RARITY_COLORS.SR, 4, big * 0.78, 1.6, 0.22);
      stageFx.floatDots?.(cx, cy, "SR", 50, rect.width * 1.15);
      vibrate([12]);
      playCeremonyBloop("SR");
    });
    at(1280, () => playCeremonyBloop("SR"));
    at(1460, () => playCeremonyBloop("SR"));

    at(2100, () => {
      dimTo(0);
      document.body.classList.remove("in-ceremony");
      if (ceremonySkipHint) ceremonySkipHint.hidden = true;
      ceremonyState = null;
      slot.flipDone = true;
      updateRevealControls();
    });
    return;
  }

  // --- SSR Ceremony (~3.9s, skippable anytime) ---
  if (grade === "SSR") {
    packStage.dataset.grade = "SSR";
    dimTo(0.68);
    playCeremonySsrIntro();
    const gold = ["#fff1cc", "#ffd36b", "#f5a623", "#ff7a1a", "#ffd36b", "#fff1cc"];
    stageFx.band?.(gold, { duration: 2.2, thick: 1.25, amp: 24, alpha: 0.85 });
    stageFx.band?.(gold.slice().reverse(), { duration: 2.4, thick: 0.58, amp: 16, alpha: 0.45, delay: 0.22 });
    stageFx.bubble?.(window.innerWidth / 2, window.innerHeight + 10, 55, {
      colors: RARITY_COLORS.SSR,
      spreadX: window.innerWidth * 0.55,
      size: [4, 15],
      rise: [140, 310],
      life: [1.9, 3.0],
      window: 1.6,
    });

    at(220, () => triggerUrSplash("SSR", "ssr"));

    at(1750, () => {
      urSplashEl?.classList.remove("go");
      revealCardArea.classList.remove("stack-pending");
      flipCard.present();
      playFlip("SSR");
      triggerScreenFlash("SSR");
      slot.revealed = true;
      syncTrayUI(index);
      renderCardStack(countUnrevealed(activeSession));
      flipCard.flip();
      vibrate([20, 36, 26]);
    });

    at(2550, () => {
      const [cx, cy, rect] = getCardCenterRect(flipCard.stage);
      stageFx.ripples?.(cx, cy, RARITY_COLORS.SSR, 6, big * 0.92, 2.0, 0.22);
      stageFx.floatDots?.(cx, cy, "SSR", 75, rect.width * 1.35);
      stageFx.bubble?.(cx, rect.bottom, 20, {
        colors: RARITY_COLORS.SSR,
        spreadX: rect.width * 0.8,
        size: [2, 6],
        rise: [40, 145],
        life: [1.4, 2.2],
        window: 1.2,
      });
      stageFx.emitCardAura?.("SSR", flipCard.plate);
      playCeremonyBloop("SSR");
    });
    at(2750, () => playCeremonyBloop("SSR"));
    at(2950, () => playCeremonyBloop("SSR"));
    at(3180, () => playCeremonyBloop("SSR"));

    at(3900, () => {
      dimTo(0);
      document.body.classList.remove("in-ceremony");
      if (ceremonySkipHint) ceremonySkipHint.hidden = true;
      ceremonyState = null;
      slot.flipDone = true;
      updateRevealControls();
    });
    return;
  }

  // --- UR Ceremony (~6.0s: 4-beat build + Drop + Liquid Holographic Foil Dissolve + Landing Rain) ---
  packStage.dataset.grade = "UR";
  dimTo(0.88);
  if (raysEl) {
    raysEl.classList.remove("go");
    void raysEl.offsetWidth;
    raysEl.classList.add("go");
  }
  playCeremonyUrBuild();

  const holo = ["#ff3d7f", "#ff9f0a", "#f5c400", "#22d39a", "#2f9bff", "#a855f7", "#ff3d7f"];
  const beatSchedule = [0, 600, 1100, 1500];
  beatSchedule.forEach((ms, k) => {
    at(ms, () => {
      triggerBeatPulse();
      stageFx.ripples?.(
        window.innerWidth / 2,
        window.innerHeight * 0.45,
        [holo[k % 6]],
        1,
        big * (0.34 + k * 0.1),
        0.85,
        0
      );
      stageFx.floatDots?.(
        window.innerWidth / 2,
        window.innerHeight * 0.45,
        "UR",
        6,
        window.innerWidth * 0.28
      );
      vibrate([14]);
    });
  });

  // 1650ms Drop: prismatic flash, giant UR splash, aurora bands & rising orbs
  at(1650, () => {
    playCeremonyUrDrop();
    triggerScreenFlash("UR");
    triggerUrSplash("UR", "ur");
    stageFx.band?.(holo, { duration: 2.6, thick: 1.45, amp: 26, alpha: 0.9 });
    stageFx.band?.(holo.slice().reverse(), { duration: 2.8, thick: 0.68, amp: 18, alpha: 0.48, delay: 0.25 });
    stageFx.bubble?.(window.innerWidth / 2, window.innerHeight + 10, 50, {
      colors: holo,
      spreadX: window.innerWidth * 0.55,
      size: [4, 15],
      rise: [140, 310],
      life: [2.1, 3.2],
      window: 1.8,
    });
    vibrate([24, 30, 42]);
  });

  // 3150ms Arrival: card flips in completely wrapped in solid liquid holographic foil!
  at(3150, () => {
    urSplashEl?.classList.remove("go");
    revealCardArea.classList.remove("stack-pending");
    flipCard.plate.classList.add("foil");
    flipCard.present();
    playFlip("UR");
    slot.revealed = true;
    syncTrayUI(index);
    renderCardStack(countUnrevealed(activeSession));
    flipCard.flip({ skipEntrance: true });
  });

  // 3950ms Foil Melt: holographic sheath dissolves top-to-bottom spraying rainbow sparks!
  at(3950, () => {
    playCeremonyUrShimmer();
    flipCard.plate.classList.add("dissolve");
    const rect = flipCard.plate.getBoundingClientRect();
    if (typeof stageFx.shedFoil === "function") {
      state.cancelShed = stageFx.shedFoil(rect, 1100);
    }
  });

  // 5100ms Monumental Landing: foil melts off, radar & vermilion stamp ignite + rainbow rain!
  at(5100, () => {
    state.cancelShed = null;
    playCeremonyUrLand();
    flipCard.plate.classList.remove("foil", "dissolve");
    flipCard.plate.playCardEntrance();
    const [cx, cy, rect] = getCardCenterRect(flipCard.stage);
    stageFx.ripples?.(cx, cy, holo, 6, big * 1.05, 2.3, 0.22);
    stageFx.floatDots?.(cx, cy, "UR", 80, rect.width * 1.4);
    stageFx.emitCardAura?.("UR", flipCard.plate);
    vibrate([24, 32, 24, 32, 56]);

    const rainWave = () => {
      stageFx.emit?.(window.innerWidth / 2, -12, 28, {
        colors: holo,
        angle: Math.PI / 2,
        spread: Math.PI * 0.9,
        speed: [40, 175],
        life: [2.2, 3.4],
        size: [2.2, 4.2],
        gravity: 155,
        drag: 1.1,
        jitter: window.innerWidth * 0.55,
      });
    };
    rainWave();
    at(5320 - 5100, rainWave);
    at(5540 - 5100, rainWave);
  });

  // 6000ms Ceremony complete
  at(6000, () => {
    dimTo(0);
    raysEl?.classList.remove("go");
    beatEl?.classList.remove("go");
    document.body.classList.remove("in-ceremony");
    if (ceremonySkipHint) ceremonySkipHint.hidden = true;
    ceremonyState = null;
    slot.flipDone = true;
    updateRevealControls();
  });
}

async function showSlot(index) {
  const session = activeSession;
  if (!session || index < 0 || index >= session.cards.length) return;

  const slotToken = ++session.slotToken;
  const sessionId = session.id;
  cleanupCardSurface();

  session.currentIndex = index;
  const slot = session.cards[index];
  const { card, count } = slot;
  const grade = card.rarity;
  const isCeremonyTier = grade === "SR" || grade === "SSR" || grade === "UR";
  const alreadyRevealed = slot.revealed;

  syncTrayUI();
  renderCardStack(session.isPreview ? 0 : countUnrevealed(session) - (alreadyRevealed ? 0 : 1));
  packStage.dataset.grade = grade;

  const flipCard = renderFlipCard(
    card,
    count,
    showDetails,
    { element, badge, button, renderTalents },
    {
      alreadyRevealed,
      deferReveal: !alreadyRevealed && isCeremonyTier && !reducedMotion.matches,
      onInspect(kind, targetCard, item) {
        inspectCard(kind, targetCard, item);
      },
      onStamp(sealEl) {
        if (!activeSession || activeSession.id !== sessionId || activeSession.slotToken !== slotToken) return;
        playStamp();
        if (sealEl) stageFx.emitStampImpact(sealEl.getBoundingClientRect());
      },
      onBackClick() {
        if (ceremonyState) {
          unlockAudio();
          skipCeremony();
        }
      },
    }
  );
  activeFlipCard = flipCard;

  revealCardMount.replaceChildren(flipCard.stage);
  updateRevealControls();

  // Revisiting an already-revealed card -> instant face-up, zero ceremony replay
  if (alreadyRevealed) {
    renderCardStack(session.isPreview ? 0 : countUnrevealed(session));
    if (!reducedMotion.matches && (grade === "SSR" || grade === "UR")) {
      requestAnimationFrame(() => {
        if (activeSession?.id === sessionId && activeSession.slotToken === slotToken) {
          stageFx.emitCardAura(grade, flipCard.plate);
        }
      });
    }
    return;
  }

  runCardCeremony(slot, index, flipCard, sessionId, slotToken);
}

async function revealAllRemaining() {
  const session = activeSession;
  if (!session || session.isPreview || session.cascading) return;
  unlockAudio();
  session.cascading = true;
  session.slotToken++;
  cleanupCardSurface();
  renderCardStack(0);
  updateRevealControls();

  const id = session.id;
  const unrevealedIndices = [];
  session.cards.forEach((slot, i) => {
    if (!slot.revealed) unrevealedIndices.push(i);
  });

  const trayButtons = packTray.querySelectorAll(".tray-slot");

  for (let step = 0; step < unrevealedIndices.length; step++) {
    if (!activeSession || activeSession.id !== id) return;
    const idx = unrevealedIndices[step];
    const slot = session.cards[idx];
    slot.revealed = true;
    slot.flipDone = true;
    session.currentIndex = idx;
    syncTrayUI(idx);
    playCascadeFlip(step, slot.card.rarity);
    if (!reducedMotion.matches) {
      const slotEl = trayButtons[idx];
      const origin = getElementCenter(slotEl || revealCardArea);
      if (typeof stageFx.emitCardSnap === "function") {
        stageFx.emitCardSnap(slot.card.rarity, origin);
      } else {
        stageFx.burst(slot.card.rarity, origin);
      }
    }
    if (!reducedMotion.matches && step < unrevealedIndices.length - 1) {
      await pause(80);
    }
  }

  if (!activeSession || activeSession.id !== id) return;
  if (!reducedMotion.matches && unrevealedIndices.length > 0) {
    await pause(150);
  }
  if (!activeSession || activeSession.id !== id) return;
  session.cascading = false;
  enterPackSummary();
}

function advanceReveal() {
  const session = activeSession;
  if (!session || phase !== "revealing" || session.cascading || isSwipingOut) return;
  unlockAudio();

  if (ceremonyState) {
    skipCeremony();
    return;
  }

  if (session.isPreview) {
    returnToReadyStage();
    return;
  }

  const nextIdx = findNextUnrevealedIndex(session);
  if (nextIdx >= 0) {
    showSlot(nextIdx);
  } else {
    enterPackSummary();
  }
}

// ============================================================================
// Tinder-Style Horizontal Swipe Gesture on Active Card
// ============================================================================

let swipeGesture = null;
let blockCardClickUntil = 0;

function canSwipeCard() {
  return (
    phase === "revealing" &&
    !details.open &&
    Boolean(activeSession) &&
    !activeSession.cascading &&
    !activeSession.isPreview &&
    !ceremonyState &&
    !isSwipingOut &&
    Boolean(activeFlipCard?.isFlipped)
  );
}

function resetCardSwipeVisual(stageEl, settle = false) {
  if (!stageEl) return;
  stageEl.classList.toggle("swipe-reset", settle);
  stageEl.classList.remove("is-swiping");
  stageEl.style.removeProperty("--swipe-x");
  stageEl.style.removeProperty("--swipe-y");
  stageEl.style.removeProperty("--swipe-angle");
}

async function flingAndAdvance(direction = -1) {
  if (!canSwipeCard() || !activeFlipCard) return;
  const session = activeSession;
  const id = session.id;
  const stageEl = activeFlipCard.stage;

  isSwipingOut = true;
  playSwipeCard();

  try {
    if (!reducedMotion.matches && typeof stageEl.animate === "function") {
      const startTransform = getComputedStyle(stageEl).transform;
      const exitX = direction * (window.innerWidth * 0.55 + Math.max(200, stageEl.offsetWidth * 0.6));
      const slide = stageEl.animate(
        [
          { transform: startTransform === "none" ? "translate3d(0,0,0)" : startTransform, opacity: 1 },
          { transform: `translate3d(${exitX}px, 18px, 0) rotate(${direction * 14}deg)`, opacity: 0 },
        ],
        { duration: 215, easing: "cubic-bezier(.18, .65, .37, 1)", fill: "forwards" }
      );
      try { await slide.finished; } catch {} finally { slide.cancel(); }
    }
  } finally {
    resetCardSwipeVisual(stageEl, false);
    isSwipingOut = false;
    if (phase === "revealing" && activeSession?.id === id) {
      const nextIdx = findNextUnrevealedIndex(activeSession);
      if (nextIdx >= 0) showSlot(nextIdx);
      else enterPackSummary();
    }
  }
}

revealCardArea.addEventListener(
  "pointerdown",
  (event) => {
    if (!event.isPrimary || event.button !== 0 || !canSwipeCard()) return;
    blockCardClickUntil = 0;
    const stageEl = activeFlipCard?.stage;
    if (!stageEl) return;
    resetCardSwipeVisual(stageEl, false);
    swipeGesture = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      horizontal: false,
      stageEl,
    };
  },
  { passive: true }
);

window.addEventListener(
  "pointermove",
  (event) => {
    if (swipeGesture?.id !== event.pointerId) return;
    const dx = event.clientX - swipeGesture.x;
    const dy = event.clientY - swipeGesture.y;
    if (!swipeGesture.horizontal) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
      if (Math.abs(dx) <= Math.abs(dy) * 1.25) {
        swipeGesture = null;
        return;
      }
      swipeGesture.horizontal = true;
    }
    if (reducedMotion.matches) return;
    const { stageEl } = swipeGesture;
    stageEl.classList.remove("swipe-reset");
    stageEl.classList.add("is-swiping");
    stageEl.style.setProperty("--swipe-x", `${dx.toFixed(1)}px`);
    stageEl.style.setProperty("--swipe-y", `${(dy * 0.22).toFixed(1)}px`);
    stageEl.style.setProperty("--swipe-angle", `${clamp(dx * 0.075, -13, 13).toFixed(2)}deg`);
  },
  { passive: true }
);

function endCardSwipe(event) {
  if (swipeGesture?.id !== event.pointerId) return;
  const { x, y, horizontal, stageEl } = swipeGesture;
  swipeGesture = null;
  const dx = event.clientX - x;
  const dy = event.clientY - y;
  const horizontalRelease = event.type === "pointerup" && Math.abs(dx) > Math.abs(dy) * 1.4;
  if (horizontal || (horizontalRelease && Math.abs(dx) > 64)) {
    blockCardClickUntil = performance.now() + 360;
  }
  if (horizontalRelease && Math.abs(dx) > 64 && canSwipeCard()) {
    flingAndAdvance(Math.sign(dx));
  } else {
    resetCardSwipeVisual(stageEl, horizontal);
  }
}

window.addEventListener("pointerup", endCardSwipe, { passive: true });
window.addEventListener("pointercancel", endCardSwipe, { passive: true });

revealCardArea.addEventListener(
  "click",
  (event) => {
    if (event.detail && performance.now() < blockCardClickUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true
);

// Tap anywhere on the stage / dimmed backdrop during an active ceremony to skip instantly!
document.addEventListener(
  "click",
  (event) => {
    if (!ceremonyState || details.open) return;
    if (
      event.target?.closest?.(
        ".site-header, .bottom-dock, #level-toast, #trophy-banner, #details, #reveal-back, #reveal-all-btn, #reveal-fav-btn, #reveal-share-btn, .tray-slot"
      )
    ) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    unlockAudio();
    skipCeremony();
  },
  true
);

// ============================================================================
// Inline 5-Card Pack Summary
// ============================================================================

function enterPackSummary() {
  const session = activeSession;
  if (!session || session.isPreview) {
    returnToReadyStage();
    return;
  }

  cleanupCardSurface();
  renderCardStack(0);
  phase = "summary";
  setStageState("summary", session.peakRarity);

  const newCount = session.cards.filter((s) => s.isNew).length;
  summaryTitle.textContent = `${session.packTitle} · 五卷毕览`;
  summaryRewards.textContent = `藏书经验 +${session.earnedXP} · 获赠 ${session.earnedCoins} 卷钱 · 新藏 ${newCount} 张`;
  summaryPeakBadge.className = `rarity ${session.peakRarity}`;
  summaryPeakBadge.textContent = session.peakRarity;

  const cardsMarkup = session.cards.map((slot, index) => {
    const { card, isNew } = slot;
    const isPeak = index === session.peakIndex;
    const isHighDrama = index === session.highDramaIndex || (card.dramaScore ?? 0) >= 4;

    const btn = element("button", "summary-card");
    btn.type = "button";
    btn.setAttribute("role", "listitem");
    btn.dataset.rarity = card.rarity;
    btn.style.setProperty("--i", String(index));
    if (isPeak) btn.classList.add("is-peak");
    if (isNew) btn.classList.add("is-new");
    if (card.isHero) btn.classList.add("is-hero");
    btn.setAttribute("aria-label", `${card.rarity} ${card.name}，${card.score} 分，点击查看完整人物档案`);

    const top = element("div", "summary-card-top");
    top.append(badge(card.rarity), element("span", "summary-score", `${card.score} 分`));

    const portraitWrap = element("div", "summary-portrait");
    portraitWrap.append(portrait(card));

    const body = element("div", "summary-card-body");
    body.append(
      element("strong", "summary-name", card.name),
      element("span", "summary-meta", `公元${card.year}年 · ${formatAgePlain(card.ageMonths)}`),
      element("span", "summary-role", card.sliceTitle ? `【${card.sliceTitle}】` : `${card.province} · ${card.role}`)
    );

    const tags = element("div", "summary-tags");
    if (isNew) tags.append(element("em", "tag-new", "新藏"));
    if (card.isHero) tags.append(element("em", "tag-hero", "演义"));
    if (isHighDrama && !card.isHero) tags.append(element("em", "tag-drama", "高光"));
    if (tags.childElementCount > 0) body.append(tags);

    btn.append(top, portraitWrap, body);
    btn.addEventListener("click", () => showDetails(card, false));
    return btn;
  });

  summaryGrid.replaceChildren(...cardsMarkup);

  if ((stock[activePack] ?? 0) === 0) {
    const fallback = ownedPackIds()[0] ?? "sg_all";
    if (fallback !== activePack) {
      activePack = fallback;
      applyPackFace(activePack);
    }
  }

  playPackSummary(session.peakRarity);
  if (!reducedMotion.matches && (session.peakRarity === "SSR" || session.peakRarity === "UR")) {
    requestAnimationFrame(() => {
      if (phase === "summary" && activeSession?.id === session.id) {
        stageFx.burst(session.peakRarity, getElementCenter(summaryGrid));
      }
    });
  }
}

// ============================================================================
// Physical Tear Gesture, Velocity Sparks, Spring-Back & Animated Tap-Tear
// ============================================================================

let dragStart = null;
let lastPull = 0;
let lastSparkAt = 0;
let suppressClick = false;
let tearRaf = 0;

function cancelTearRaf() {
  if (tearRaf) {
    cancelAnimationFrame(tearRaf);
    tearRaf = 0;
  }
}

function getActiveTearPoint(pull) {
  if (pack3d?.isReady?.()) {
    const pt = pack3d.getTearPoint();
    if (Array.isArray(pt) && Number.isFinite(pt[0]) && Number.isFinite(pt[1])) {
      return pt;
    }
  }
  const rect = pouch.getBoundingClientRect();
  return [rect.left + rect.width * clamp(pull, 0, 1), rect.top + rect.height * 0.165];
}

function emitDirectionalTearSparks(pull, delta, omenGrade) {
  if (reducedMotion.matches) return;
  const [tx, ty] = getActiveTearPoint(pull);
  if (typeof stageFx.emit === "function") {
    const colors = RARITY_COLORS[omenGrade] || RARITY_COLORS.N;
    stageFx.emit(tx, ty, delta > 0.028 ? 4 : 2, {
      colors,
      angle: -Math.PI / 2.4,
      spread: 1.9,
      speed: [45, 235],
      life: [0.3, 0.72],
      size: [1.1, 2.5],
      gravity: 380,
      drag: 2.2,
    });
  } else {
    stageFx.emitTearSparks(pull, pouch.getBoundingClientRect(), omenGrade);
  }
}

function resetDrag({ keepOmen = false } = {}) {
  cancelTearRaf();
  stopTearDrive();
  dragStart = null;
  lastPull = 0;
  displayCase.style.removeProperty("--pull");
  displayCase.classList.remove("pulling", "snap-back");
  if (!keepOmen) {
    displayCase.classList.remove("omen-upgrade", "omen-shifted");
    delete displayCase.dataset.omen;
    pack3d?.setTear(0);
    pack3d?.setOmen("N");
  }
}

function springBackDrag(fromPull) {
  cancelTearRaf();
  stopTearDrive();
  dragStart = null;
  lastPull = 0;
  displayCase.classList.remove("pulling", "omen-upgrade", "omen-shifted");

  const startDist = clamp(fromPull, 0, 1);
  if (startDist <= 0.002 || reducedMotion.matches) {
    displayCase.style.removeProperty("--pull");
    delete displayCase.dataset.omen;
    pack3d?.setTear(0);
    pack3d?.setOmen("N");
    return;
  }

  playDragSnapBack();
  displayCase.classList.add("snap-back");
  const t0 = performance.now();
  const freq = 16;

  function step(now) {
    const sec = Math.max(0, (now - t0) / 1000);
    const left = startDist * (1 + freq * sec) * Math.exp(-freq * sec);
    if (left < 0.002 || sec > 0.52) {
      tearRaf = 0;
      displayCase.classList.remove("snap-back");
      displayCase.style.removeProperty("--pull");
      delete displayCase.dataset.omen;
      pack3d?.setTear(0);
      pack3d?.setOmen("N");
      return;
    }
    displayCase.style.setProperty("--pull", left.toFixed(4));
    pack3d?.setTear(left);
    tearRaf = requestAnimationFrame(step);
  }
  tearRaf = requestAnimationFrame(step);
}

function animateTearSweep({ id, fromPull, durationMs, getOmen, onProgress }) {
  cancelTearRaf();
  if (reducedMotion.matches || durationMs <= 0 || fromPull >= 0.99) {
    displayCase.style.setProperty("--pull", "1");
    pack3d?.setTear(1);
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const start = performance.now();
    let prev = fromPull;
    let sparkAt = 0;

    function tick(now) {
      if (id !== sceneId) {
        tearRaf = 0;
        stopTearDrive();
        resolve();
        return;
      }
      const linear = clamp((now - start) / durationMs, 0, 1);
      const eased = linear < 0.5 ? 2 * linear * linear : 1 - Math.pow(-2 * linear + 2, 2) / 2;
      const val = fromPull + (1 - fromPull) * eased;
      const delta = Math.max(0, val - prev);
      prev = val;

      displayCase.style.setProperty("--pull", val.toFixed(4));
      pack3d?.setTear(val);
      onProgress?.(val);

      const omen = getOmen();
      tearDrive(delta, val, omen);
      if (now - sparkAt >= 26) {
        sparkAt = now;
        emitDirectionalTearSparks(val, delta, omen);
      }

      if (linear < 1) {
        tearRaf = requestAnimationFrame(tick);
      } else {
        tearRaf = 0;
        stopTearDrive();
        resolve();
      }
    }

    tearRaf = requestAnimationFrame(tick);
  });
}

// ============================================================================
// Core Opening & Preview Entrypoints
// ============================================================================

function navigateToPacksInline() {
  if (location.hash !== "#packs" && location.hash !== "") {
    history.replaceState(null, "", "#packs");
  }
  showView();
  window.scrollTo(0, 0);
}

async function presentCommittedBooster({
  id,
  packId,
  product = null,
  committed,
  fromDrag = false,
  initialPull = 0,
  alreadyShiftedDuringDrag = false,
}) {
  const { booster, cards, xpBefore, xpAfter, before, after, earnedXP, earnedCoins, grantedPacks, grantedChests } = committed;
  // Defer level-up, XP charge, chest badge increment & trophy unlock banners until player clicks 「返回卡包」
  if (!pendingReturnCelebration) {
    pendingReturnCelebration = {
      beforeXp: displayedXp,
      afterXp: xpAfter,
      beforeLevel: levelFor(displayedXp),
      afterLevel: after,
      chestsGained: grantedChests,
      grantedPacks: [...grantedPacks],
      unlockedTrophies: [],
    };
  } else {
    pendingReturnCelebration.afterXp = xpAfter;
    pendingReturnCelebration.afterLevel = after;
    pendingReturnCelebration.chestsGained += grantedChests;
    pendingReturnCelebration.grantedPacks.push(...grantedPacks);
  }
  // Suspend any lingering Home toasts/banners so pure card-focus stays pristine
  suspendFloatingNotifications();

  const meta = packFaceMetadata(product?.id ?? packId, product);
  const packObj = packs.get(packId) ?? SANGUO_PACKS[0];

  phase = "tearing";
  activeSession = null;
  cleanupCardSurface();

  if ($("#packs-view").hidden) {
    navigateToPacksInline();
  }
  applyPackFace(product?.id ?? packId, product);
  setStageState("tearing", "");
  pack3d?.resize();
  pack3d?.wake();

  let omenShiftedOnTear = alreadyShiftedDuringDrag;
  let currentOmen = omenShiftedOnTear ? booster.peakRarity : booster.omenRarity;
  const shouldFakeoutMidTear = booster.hasUpgradeFakeout && !omenShiftedOnTear;

  displayCase.dataset.omen = currentOmen;
  pack3d?.setOmen(currentOmen);
  if (omenShiftedOnTear) {
    displayCase.classList.add("omen-upgrade", "omen-shifted");
  }

  if (!reducedMotion.matches) {
    const startPull = fromDrag ? clamp(initialPull, 0, 1) : 0;
    if (startPull < 0.98) {
      displayCase.classList.add("pulling");
      const sweepDur = Math.round((fromDrag ? 220 : 540) * (1 - startPull));
      await animateTearSweep({
        id,
        fromPull: startPull,
        durationMs: sweepDur,
        getOmen: () => currentOmen,
        onProgress(val) {
          if (shouldFakeoutMidTear && !omenShiftedOnTear && val >= DRAG_OMEN_SHIFT_THRESHOLD) {
            omenShiftedOnTear = true;
            currentOmen = booster.peakRarity;
            triggerOmenShiftFx(booster.omenRarity, currentOmen);
          }
        },
      });
      if (id !== sceneId) return;
      displayCase.classList.remove("pulling");
    } else if (shouldFakeoutMidTear && !omenShiftedOnTear) {
      omenShiftedOnTear = true;
      currentOmen = booster.peakRarity;
      triggerOmenShiftFx(booster.omenRarity, currentOmen);
    }

    // Physical tear completion: parabolic top-strip launch + multi-channel burst!
    displayCase.classList.add("tearing");
    pack3d?.launchTearFly();
    playPackBurst(booster.peakRarity);
    triggerScreenFlash(booster.peakRarity);
    if (typeof stageFx.burstFx === "function") {
      stageFx.burstFx(pouch.getBoundingClientRect(), booster.peakRarity);
    } else {
      stageFx.burst(booster.peakRarity, getElementCenter(pouch));
    }

    await pause(430);
    if (id !== sceneId) return;

    displayCase.classList.remove("tearing", "omen-upgrade", "omen-shifted");
    delete displayCase.dataset.omen;
    resetDrag();
    pack3d?.reset();
  } else {
    playTear(booster.peakRarity);
    playPackBurst(booster.peakRarity);
    await pause(45);
    if (id !== sceneId) return;
    resetDrag();
    pack3d?.reset();
  }

  refresh();
  runTrophyCheck();

  phase = "revealing";
  activeSession = {
    id,
    slotToken: 0,
    packId,
    packTitle: product ? (product.name || product.title) : packObj.title,
    edition: meta.edition,
    product: product || null,
    isPreview: false,
    cards: cards.map((c) => ({ ...c, revealed: false, flipDone: false })),
    peakIndex: booster.peakIndex,
    peakRarity: booster.peakRarity,
    omenRarity: booster.omenRarity,
    hasUpgradeFakeout: booster.hasUpgradeFakeout,
    highDramaIndex: booster.highDramaIndex,
    omenAlreadyShifted: omenShiftedOnTear,
    earnedXP,
    earnedCoins,
    currentIndex: 0,
    cascading: false,
  };

  packStage.dataset.edition = meta.edition;
  revealPackLabel.textContent = activeSession.packTitle;
  buildPackTray(activeSession);
  setStageState("revealing", activeSession.cards[0]?.card.rarity || "");

  await showSlot(0);
}

async function tearPack({ fromDrag = false, initialPull = 0 } = {}) {
  if (phase !== "idle") return;

  if ((stock[activePack] ?? 0) < 1) {
    location.hash = "shop";
    return;
  }
  cancelPendingChestDrops();
  // Capture pre-pack visible XP & chests cleanly before committing
  if (!pendingReturnCelebration && !celebrationActive) {
    displayedXp = experience();
    displayedChests = chests;
  }
  celebrationToken++;
  celebrationActive = false;

  const stockId = activePack;
  const product = resolvePackProduct(stockId);
  phase = "tearing";
  suspendFloatingNotifications();

  unlockAudio();
  cancelSwitchAnim();
  clearHoverTilt(true);
  cancelTearRaf();
  stopTearDrive();
  dragStart = null;
  lastPull = 0;

  const id = ++sceneId;
  const packId = product?.packId ?? activePack;
  const stagedEntry = getOrStageBooster(stockId);
  const alreadyShiftedDuringDrag = Boolean(stagedEntry?.shiftedDuringDrag);

  const committed = await commitBoosterPack(stockId, product, stagedEntry);
  if (id !== sceneId) return;
  if (!committed) {
    returnToReadyStage({ flushCelebration: false });
    refresh();
    return;
  }

  await presentCommittedBooster({
    id,
    packId,
    product,
    committed,
    fromDrag,
    initialPull,
    alreadyShiftedDuringDrag,
  });
}

async function revealPreview(previewGrade, heroId = null) {
  if (phase === "tearing") return;
  unlockAudio();
  clearHoverTilt(true);
  resetDrag();
  cleanupCardSurface();

  const id = ++sceneId;
  const card = previewHeroSlice(previewGrade || "UR", heroId || null, activePack);
  if (!card) {
    returnToReadyStage();
    return;
  }

  navigateToPacksInline();
  phase = "revealing";
  suspendFloatingNotifications();
  activeSession = {
    id,
    slotToken: 0,
    packId: activePack,
    packTitle: `演义切片试阅 · ${heroId ? card.name : previewGrade}`,
    edition: packEditionOf(activePack),
    product: null,
    isPreview: true,
    cards: [{ card, count: null, isNew: false, revealed: false, flipDone: false }],
    peakIndex: 0,
    peakRarity: card.rarity,
    omenRarity: card.rarity,
    hasUpgradeFakeout: false,
    highDramaIndex: 0,
    omenAlreadyShifted: false,
    earnedXP: 0,
    earnedCoins: 0,
    currentIndex: 0,
    cascading: false,
  };

  packStage.dataset.edition = activeSession.edition;
  revealPackLabel.textContent = activeSession.packTitle;
  buildPackTray(activeSession);
  renderCardStack(0);
  setStageState("revealing", card.rarity);

  await showSlot(0);
}

function returnToReadyStage({ flushCelebration = true } = {}) {
  finishPackSwap?.();
  sceneId++;
  phase = "idle";
  activeSession = null;
  cleanupCardSurface();
  renderCardStack(0);
  stageFx.clear();
  displayCase.classList.remove("tearing", "omen-upgrade", "omen-shifted");
  delete displayCase.dataset.omen;
  resetDrag();

  // Auto-select next owned pack if current pack ran out (e.g. finished last market pack)
  if ((stock[activePack] ?? 0) === 0) {
    activePack = ownedPackIds()[0] ?? "sg_all";
  }

  applyPackFace(activePack);
  setStageState("ready", "");
  pack3d?.reset();
  requestAnimationFrame(() => {
    pack3d?.resize();
    pack3d?.wake();
  });

  const pendingCel = pendingReturnCelebration;
  if (flushCelebration && pendingCel && !$("#packs-view").hidden) {
    // Keep pre-pack displayedXp / displayedChests visible for one crisp beat before charging up!
    celebrationActive = true;
    pendingReturnCelebration = null;
    refresh();
    flushReturnCelebration(pendingCel);
  } else {
    pendingReturnCelebration = null;
    celebrationToken++;
    celebrationActive = false;
    displayedXp = experience();
    displayedChests = chests;
    refresh();
    if (pendingCel) {
      const beforeLv = levelFor(Math.floor(pendingCel.beforeXp));
      const afterLv = levelFor(experience());
      if (afterLv > beforeLv) {
        showLevelReward({
          before: beforeLv,
          after: afterLv,
          grantedPacks: pendingCel.grantedPacks || [],
          grantedChests: Math.max(afterLv - beforeLv, pendingCel.chestsGained || 0),
        });
      }
    }
    if (pendingCel?.unlockedTrophies?.length) {
      for (const item of pendingCel.unlockedTrophies) trophyBannerQueue.push(item);
    }
    if (trophyBannerQueue.length > 0) {
      pumpTrophyBanner();
    }
  }
}

// ============================================================================
// Pouch Pointer Drag & Hover Events
// ============================================================================

pouch.addEventListener("pointerdown", (event) => {
  if (phase !== "idle" || !event.isPrimary || event.button !== 0) return;
  unlockAudio();
  cancelTearRaf();
  displayCase.classList.remove("snap-back");
  clearHoverTilt(true);
  suppressClick = false;
  if ((stock[activePack] ?? 0) < 1) return;
  const staged = getOrStageBooster(activePack);
  if (staged) {
    const omen = staged.shiftedDuringDrag ? staged.booster.peakRarity : staged.booster.omenRarity;
    pack3d?.setOmen(omen);
  }
  pack3d?.wake();
  dragStart = event.clientX;
  lastPull = 0;
  pouch.setPointerCapture(event.pointerId);
});

pouch.addEventListener("pointermove", (event) => {
  if (dragStart !== null) {
    if (!event.isPrimary || phase !== "idle") return;
    const distance = event.clientX - dragStart;
    if (Math.abs(distance) > 7) suppressClick = true;
    if (distance <= 0 && !displayCase.classList.contains("pulling")) return;

    const staged = getOrStageBooster(activePack);
    if (!staged) return;

    displayCase.classList.remove("snap-back");
    displayCase.classList.add("pulling");
    const travel = Math.max(88, Math.min(165, pouch.offsetWidth * 0.56));
    const pull = clamp(distance / travel, 0, 1);
    const delta = pull - lastPull;

    displayCase.style.setProperty("--pull", pull.toFixed(4));
    pack3d?.setTear(pull);

    let currentOmen = staged.shiftedDuringDrag ? staged.booster.peakRarity : staged.booster.omenRarity;
    if (
      staged.booster.hasUpgradeFakeout &&
      !staged.shiftedDuringDrag &&
      pull >= DRAG_OMEN_SHIFT_THRESHOLD
    ) {
      staged.shiftedDuringDrag = true;
      currentOmen = staged.booster.peakRarity;
      triggerOmenShiftFx(staged.booster.omenRarity, currentOmen);
    } else if (pull >= 0.04) {
      displayCase.dataset.omen = currentOmen;
      pack3d?.setOmen(currentOmen);
    }

    tearDrive(Math.abs(delta), pull, currentOmen);

    const now = performance.now();
    if (delta > 0.004 && now - lastSparkAt >= 26) {
      lastSparkAt = now;
      emitDirectionalTearSparks(pull, delta, currentOmen);
    }
    if (pull > 0.04 && Math.abs(delta) > 0.018 && !pack3d?.isReady?.()) {
      playDragTension(pull, currentOmen);
    }
    lastPull = pull;

    if (pull >= DRAG_AUTO_TEAR_THRESHOLD) {
      suppressClick = true;
      stopTearDrive();
      if (pouch.hasPointerCapture?.(event.pointerId)) {
        try { pouch.releasePointerCapture(event.pointerId); } catch {}
      }
      tearPack({ fromDrag: true, initialPull: 1 });
    }
    return;
  }

  if (phase !== "idle" || event.pointerType !== "mouse" || reducedMotion.matches) return;
  const rect = pouch.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const nx = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  const ny = clamp((event.clientY - rect.top) / rect.height, 0, 1);
  hoverState.active = true;
  hoverState.tx = (nx - 0.5) * 2;
  hoverState.ty = (ny - 0.5) * 2;
  hoverState.gx = nx * 100;
  hoverState.gy = ny * 100;
  hoverState.th = 1;
  displayCase.classList.add("hovering");
  pack3d?.wake();
  scheduleHoverTilt();
});

pouch.addEventListener("pointerleave", () => {
  if (dragStart === null) clearHoverTilt(false);
});

pouch.addEventListener("pointerup", (event) => {
  if (dragStart === null || !event.isPrimary) return;
  stopTearDrive();
  const travel = Math.max(88, Math.min(165, pouch.offsetWidth * 0.56));
  const distance = event.clientX - dragStart;
  const pull = clamp(distance / travel, 0, 1);
  const torn = pull >= DRAG_RELEASE_TEAR_THRESHOLD;
  const pulled = displayCase.classList.contains("pulling") && lastPull > 0.03;

  if (torn) {
    suppressClick = true;
    tearPack({ fromDrag: true, initialPull: pull });
  } else if (pulled) {
    suppressClick = true;
    // Anti-reroll safe: stagedBoosters preserves this pack's staged roll untouched!
    springBackDrag(lastPull);
  } else {
    resetDrag();
  }
});

pouch.addEventListener("pointercancel", () => {
  if (dragStart === null) return;
  stopTearDrive();
  const pulled = displayCase.classList.contains("pulling") && lastPull > 0.03;
  suppressClick = true;
  if (pulled) springBackDrag(lastPull);
  else resetDrag();
});

pouch.addEventListener("click", (event) => {
  if (!suppressClick || event.detail === 0) tearPack();
  suppressClick = false;
});

$("#open-selected").addEventListener("click", () => tearPack());

// Inline reveal & summary controls
revealBackBtn.addEventListener("click", () => {
  const session = activeSession;
  if (session?.isPreview) {
    returnToReadyStage();
    location.hash = "record";
    return;
  }
  returnToReadyStage();
});

revealNextBtn.addEventListener("click", () => advanceReveal());
revealAllBtn.addEventListener("click", () => revealAllRemaining());

if (revealFavBtn) {
  revealFavBtn.addEventListener("click", () => {
    const slot = activeSession?.cards?.[activeSession.currentIndex];
    if (slot?.revealed && slot.card?.sliceKey) {
      toggleFavorite(slot.card.sliceKey);
    }
  });
}

if (revealShareBtn) {
  revealShareBtn.addEventListener("click", () => {
    const slot = activeSession?.cards?.[activeSession.currentIndex];
    if (!slot?.revealed || !slot.card) return;
    handleShareCard(
      slot.card,
      () => activeFlipCard?.plate?.querySelector("pixel-portrait, .landscape") || null,
      revealShareBtn
    );
  });
}

summaryToPacksBtn.addEventListener("click", () => returnToReadyStage({ flushCelebration: true }));

// Keyboard shortcuts for brisk pack stepping & instant ceremony skip
document.addEventListener("keydown", (event) => {
  if (details.open || promotionDialog?.open || $("#packs-view").hidden) return;
  const targetTag = event.target?.tagName;
  const isTextInput = targetTag === "INPUT" || targetTag === "TEXTAREA" || targetTag === "SELECT";
  if (isTextInput) return;

  if (phase === "revealing" && activeSession && !activeSession.cascading) {
    if (ceremonyState && (event.key === " " || event.key === "Enter" || event.key === "ArrowRight")) {
      event.preventDefault();
      unlockAudio();
      skipCeremony();
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      advanceReveal();
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (!ceremonyState && activeSession.currentIndex > 0) {
        showSlot(activeSession.currentIndex - 1);
      }
      return;
    }
    if ((event.key === " " || event.key === "Enter") && !event.target?.closest?.("button, a")) {
      event.preventDefault();
      advanceReveal();
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      revealBackBtn.click();
      return;
    }
  } else if (phase === "summary") {
    if (event.key === "Escape") {
      event.preventDefault();
      returnToReadyStage();
    }
  }
});

// Record preview buttons
for (const control of document.querySelectorAll("[data-preview]")) {
  control.addEventListener("click", () => {
    revealPreview(control.dataset.preview, control.dataset.hero || null);
  });
}

// Window resize & tab visibility sync for WebGL 3D pack
window.addEventListener("resize", () => pack3d?.resize());
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && phase === "idle" && !$("#packs-view").hidden) {
    pack3d?.resize();
    pack3d?.wake();
  }
});

// ============================================================================
// Collection Search & Filters
// ============================================================================

function matchesCollectionFilter(card) {
  if (favoritesOnly && !favorites.has(card.sliceKey)) return false;

  const q = (nameSearch?.value || "").trim().toLowerCase();
  if (q) {
    const hay = [
      card.name,
      card.aliases,
      card.region,
      card.province,
      card.place,
      card.role,
      card.sliceTitle,
      card.reignYear,
      card.serial,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }

  const rVal = rarityFilter?.value || "";
  if (rVal && card.rarity !== rVal) return false;

  const fVal = factionFilter?.value || "";
  if (fVal) {
    if (fVal === "hero" && !card.isHero) return false;
    if (fVal === "mortal" && card.isHero) return false;
    if (["shu", "wei", "wu", "other"].includes(fVal) && card.faction !== fVal) return false;
  }

  return true;
}

function getSortMetric(card) {
  if (collectionSortBy === "life") {
    return {
      value: card.lifeMonths ?? 0,
      pill: `寿命 ${formatAgePlain(card.lifeMonths ?? 0)}`,
      rarity: card.lifespanTier ? card.lifespanRarity : "",
    };
  }
  if (collectionSortBy.startsWith("attr:")) {
    const axis = Number(collectionSortBy.slice(5));
    if (Number.isInteger(axis) && axis >= 0 && axis <= 5) {
      const attr = card.attributes?.[axis];
      const score = attr?.score ?? 0;
      return {
        value: score,
        pill: `${ATTR_SORT_NAMES[axis]} ${score}`,
        rarity: attr?.tier >= 1 ? attr.rarity : "",
      };
    }
  }
  if (collectionSortBy === "score") {
    return { value: card.score ?? 0, pill: "", rarity: "" };
  }
  return { value: 0, pill: "", rarity: "" };
}

function syncCollectionTabs() {
  if (tabAllBtn) tabAllBtn.setAttribute("aria-pressed", String(!favoritesOnly));
  if (tabFavBtn) {
    tabFavBtn.setAttribute("aria-pressed", String(favoritesOnly));
    const ownedFavCount = [...entries.keys()].filter((k) => favorites.has(k)).length;
    tabFavBtn.textContent = ownedFavCount > 0 ? `已收藏 ♥ (${ownedFavCount})` : "已收藏 ♥";
  }
}

function renderCollection() {
  syncCollectionTabs();
  const indexed = [...entries.values()].map((item, idx) => ({ ...item, _order: idx }));
  const filtered = indexed.filter(({ card }) => matchesCollectionFilter(card));

  if (collectionSortBy === "latest") {
    filtered.sort((a, b) => b._order - a._order);
  } else if (collectionSortBy === "score") {
    filtered.sort(
      (a, b) =>
        (b.card.score ?? 0) - (a.card.score ?? 0) ||
        (b.card.tier ?? 0) - (a.card.tier ?? 0) ||
        b._order - a._order
    );
  } else if (collectionSortBy === "life") {
    filtered.sort(
      (a, b) =>
        (b.card.lifeMonths ?? 0) - (a.card.lifeMonths ?? 0) ||
        (b.card.score ?? 0) - (a.card.score ?? 0) ||
        b._order - a._order
    );
  } else if (collectionSortBy.startsWith("attr:")) {
    const axis = Number(collectionSortBy.slice(5));
    filtered.sort(
      (a, b) =>
        (b.card.attributes?.[axis]?.score ?? 0) - (a.card.attributes?.[axis]?.score ?? 0) ||
        (b.card.score ?? 0) - (a.card.score ?? 0) ||
        b._order - a._order
    );
  }

  const target = $("#card-list");
  if (!filtered.length) {
    const empty = element("div", "empty paper");
    const emptyMsg = !entries.size
      ? "图鉴尚空，快去抽取你的第一位汉末三国苍生吧。"
      : favoritesOnly
        ? "尚未星标收藏切片，点击卡面右上角 ♡ 即可收入珍藏。"
        : "当前筛选条件下暂无已藏切片。";
    empty.append(element("p", "", emptyMsg));
    if (!entries.size) {
      const link = element("a", "primary", "去开一包");
      link.href = "#packs";
      empty.append(link);
    }
    target.replaceChildren(empty);
    return;
  }

  const visible = filtered.slice(0, collectionRenderLimit);
  const nodes = visible.map(({ card, count }) => {
    const tile = element("article", "collection-card paper");
    tile.setAttribute("role", "button");
    tile.tabIndex = 0;
    tile.dataset.rarity = card.rarity;
    tile.addEventListener("click", () => showDetails(card, false));
    tile.addEventListener("keydown", (event) => {
      if (event.target !== tile) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        showDetails(card, false);
      }
    });

    const favBtn = button("fav-btn tile-fav-btn", "", (event) => {
      event.stopPropagation();
      toggleFavorite(card.sliceKey);
    });
    favBtn.dataset.favKey = card.sliceKey;
    syncFavButtonNode(favBtn, favorites.has(card.sliceKey));

    const copy = element("div", "mini-copy");
    const miniHead = element("div", "mini-head");
    miniHead.append(badge(card.rarity), element("span", "mini-score", `${card.score} 分`));
    const metric = getSortMetric(card);
    const moment = card.sliceTitle
      ? `公元 ${card.year} 年 · ${card.sliceTitle}`
      : `公元 ${card.year} 年 · ${card.role}`;
    const countLabel = count > 1
      ? `${formatAgePlain(card.ageMonths)} · 藏 ${count} 张`
      : `${formatAgePlain(card.ageMonths)} · ${card.province}`;
    copy.append(miniHead);
    if (metric.pill) {
      const pill = element(
        "span",
        "mini-sort-pill" + (metric.rarity ? ` grade-${metric.rarity}` : ""),
        metric.pill
      );
      copy.append(pill);
    }
    copy.append(element("strong", "", card.name), element("span", "", moment), element("span", "", countLabel));
    tile.append(portrait(card), favBtn, copy);
    return tile;
  });

  if (filtered.length > visible.length) {
    nodes.push(
      button("load-more-btn", `加载更多（已显示 ${visible.length} / ${filtered.length}）`, () => {
        collectionRenderLimit += COLLECTION_PAGE_SIZE;
        renderCollection();
      })
    );
  }
  target.replaceChildren(...nodes);
}

// ============================================================================
// Trophy View (#trophy)
// ============================================================================

function renderTrophyCategories() {
  if (!trophyCats) return;
  const items = [{ id: "all", label: "全部" }, ...TROPHY_CATEGORIES];
  const buttons = items.map((cat) => {
    const btn = button("trophy-cat-btn", cat.label, () => {
      activeTrophyCategory = cat.id;
      renderTrophies();
    });
    btn.dataset.cat = cat.id;
    btn.setAttribute("aria-pressed", String(activeTrophyCategory === cat.id));
    return btn;
  });
  trophyCats.replaceChildren(...buttons);
}

async function claimTrophy(trophyId, tierIndex, btnEl) {
  unlockAudio();
  const rect = btnEl?.getBoundingClientRect();
  const reward = await updateCollection(() => {
    const liveProgress = computeTrophyProgress(entries.values(), buildTrophyMeta());
    const liveVal = liveProgress.get(trophyId) ?? 0;
    const claimed = claimTrophyTier(trophyState, trophyId, tierIndex, liveVal);
    if (!claimed) return null;
    if (claimed.coins > 0) balance += claimed.coins;
    if (claimed.packId && claimed.packCount > 0) {
      stock[claimed.packId] = (stock[claimed.packId] ?? 0) + claimed.packCount;
    }
    if (claimed.chests > 0) chests += claimed.chests;
    return claimed;
  });

  if (!reward) return;

  playTrophyUnlock();
  if (!reducedMotion.matches && rect) {
    stageFx.emitTrophyBurst?.(rect);
  }
  showInfoToast({
    badgeText: "奖杯",
    title: "奖杯奖励已入账",
    rewardText: reward.summaryText,
    durationMs: 3600,
  });
  refresh();
  runTrophyCheck();
}

function renderTrophies() {
  if (!trophyList) return;
  if (trophyCats) {
    for (const btn of trophyCats.querySelectorAll(".trophy-cat-btn")) {
      btn.setAttribute("aria-pressed", String(btn.dataset.cat === activeTrophyCategory));
    }
  }

  const allViews = getTrophyViews(trophyState, entries.values(), buildTrophyMeta());
  const doneTiers = allViews.reduce((s, v) => s + v.completedTiers, 0);
  const totalTiers = allViews.reduce((s, v) => s + v.totalTiers, 0);
  const claimableTiers = allViews.reduce(
    (s, v) => s + v.tiers.filter((t) => t.reached && !t.claimed).length,
    0
  );
  if (trophySummary) {
    trophySummary.textContent = claimableTiers > 0
      ? `已达成 ${doneTiers} / ${totalTiers} 阶 · ${claimableTiers} 项可领`
      : `已达成 ${doneTiers} / ${totalTiers} 阶`;
  }

  const filtered = activeTrophyCategory === "all"
    ? allViews
    : allViews.filter((v) => v.category === activeTrophyCategory);

  const cards = filtered.map((v) => {
    const card = element(
      "article",
      "trophy-card" + (v.hasClaimable ? " is-claimable" : v.isAllDone ? " is-completed is-done" : "")
    );
    card.dataset.status = v.status;
    card.dataset.state = v.status;

    const head = element("div", "trophy-card-head");
    const iconEl = element("span", "trophy-icon", v.icon || "🏆");
    iconEl.setAttribute("aria-hidden", "true");
    const titleWrap = element("div", "trophy-title-wrap");
    const titleRow = element("div", "trophy-title-row");
    const pips = element("div", "trophy-pips");
    pips.setAttribute("aria-label", `已完成 ${v.completedTiers} / ${v.totalTiers} 阶`);
    for (const tier of v.tiers) {
      const pip = element(
        "i",
        tier.claimed ? "is-done" : tier.reached ? "is-claimable" : ""
      );
      pips.append(pip);
    }
    titleRow.append(element("h3", "", v.name), pips);
    titleWrap.append(titleRow, element("p", "trophy-desc", v.desc));
    head.append(iconEl, titleWrap);

    const progWrap = element("div", "trophy-progress-wrap");
    const progMeta = element("div", "trophy-progress-meta");
    const shownTier = v.isAllDone ? v.totalTiers : Math.min(v.nextTierIndex + 1, v.totalTiers);
    progMeta.append(
      element("span", "", `第 ${shownTier} / ${v.totalTiers} 阶`),
      element("span", "", `${Math.min(v.current, v.target)} / ${v.target}`)
    );
    const meter = element("progress");
    meter.max = Math.max(1, v.target);
    meter.value = Math.min(v.current, v.target);
    progWrap.append(progMeta, meter);

    const foot = element("div", "trophy-card-foot");
    const rewardEl = element("span", "trophy-reward", v.reward?.summaryText || "");
    let cta;
    if (v.hasClaimable) {
      cta = button("trophy-claim", "领取奖励", (event) => {
        claimTrophy(v.id, v.claimableTierIndex, event.currentTarget);
      });
    } else if (v.isAllDone) {
      cta = element("span", "trophy-done-tag", "已领全阶 ✓");
    } else {
      cta = element("button", "trophy-claim", `进行中 · ${Math.round(v.progressRatio * 100)}%`);
      cta.type = "button";
      cta.disabled = true;
    }
    foot.append(rewardEl, cta);

    card.append(head, progWrap, foot);
    return card;
  });

  trophyList.replaceChildren(...cards);
}

// ============================================================================
// Daily Gifts & Dynamic Rotating Theme Market Shelf
// ============================================================================

async function claimDailyGiftSlot(slotIndex, slotBtn) {
  unlockAudio();
  const rect = slotBtn?.getBoundingClientRect();
  const claimedGift = await updateCollection(() => {
    const today = getLocalDayKey();
    if (!dailyGift || dailyGift.day !== today) {
      dailyGift = { day: today, claimed: [] };
    }
    if (dailyGift.claimed.includes(slotIndex) || slotIndex !== dailyGift.claimed.length) {
      return null;
    }
    const gift = rollDailyGift(today, slotIndex, levelFor(experience()));
    dailyGift.claimed = [...dailyGift.claimed, slotIndex].sort((a, b) => a - b);
    if (gift.coins > 0) balance += gift.coins;
    if (gift.packId && gift.packCount > 0) {
      stock[gift.packId] = (stock[gift.packId] ?? 0) + gift.packCount;
    }
    if (gift.chests > 0) chests += gift.chests;
    trophyState.counters.gifts = (trophyState.counters.gifts || 0) + 1;
    return gift;
  });

  if (!claimedGift) return;

  playChestOpen();
  if (!reducedMotion.matches && rect) {
    stageFx.emitTrophyBurst?.(rect);
  }
  $("#shop-notice").textContent = `已领取每日赠礼「${claimedGift.title}」：${claimedGift.summaryText}。`;
  refresh();
  runTrophyCheck();
}

function renderDailyGifts() {
  if (!dailyGiftGrid) return;
  const today = getLocalDayKey();
  if (!dailyGift || dailyGift.day !== today) {
    dailyGift = { day: today, claimed: [] };
  }
  const claimedCount = dailyGift.claimed.length;
  const level = levelFor(experience());
  if (dailyGiftStatus) {
    dailyGiftStatus.textContent = `今日已领 ${claimedCount} / ${DAILY_GIFT_LIMIT}`;
  }

  const nodes = Array.from({ length: DAILY_GIFT_LIMIT }, (_, i) => {
    const gift = rollDailyGift(today, i, level);
    const isClaimed = dailyGift.claimed.includes(i);
    const isReady = !isClaimed && i === claimedCount;
    const isLocked = !isClaimed && !isReady;

    const slot = button(
      "daily-gift-slot" + (isClaimed ? " is-claimed" : isReady ? " is-ready" : " is-locked"),
      "",
      (event) => {
        if (isReady) claimDailyGiftSlot(i, event.currentTarget);
      }
    );
    slot.disabled = !isReady;
    slot.dataset.slot = String(i);
    slot.append(
      element("span", "daily-slot-step", `第 ${i + 1} 礼`),
      element("strong", "daily-slot-title", gift.title),
      element("small", "daily-slot-reward", gift.summaryText),
      element(
        "span",
        "daily-gift-cta",
        isClaimed ? "已领取 ✓" : isReady ? "点击领取" : "依次解锁"
      )
    );
    return slot;
  });

  dailyGiftGrid.replaceChildren(...nodes);
}

function ensureMarketShelfFresh() {
  const now = Date.now();
  if (
    !marketShelf ||
    !Array.isArray(marketShelf.productIds) ||
    marketShelf.productIds.length === 0 ||
    !Number.isFinite(marketShelf.expiresAt) ||
    now >= marketShelf.expiresAt
  ) {
    const prevIds = marketShelf?.productIds || [];
    marketShelf = generateMarketShelf(now, { excludeIds: prevIds });
    lastRenderedShelfSignature = "";
    if (initialized && !storageFailed) {
      try {
        localStorage.setItem(storageKey, serializeSave());
      } catch {
        storageFailed = true;
      }
    }
    return true;
  }
  return false;
}

function updateShelfClock() {
  const rotated = ensureMarketShelfFresh();
  if (rotated) {
    renderMarketShelf(true);
  }
  if (shelfCountdown && marketShelf) {
    const left = Math.max(0, Math.ceil((marketShelf.expiresAt - Date.now()) / 1000));
    const mm = String(Math.floor(left / 60)).padStart(2, "0");
    const ss = String(left % 60).padStart(2, "0");
    shelfCountdown.textContent = `下次换新 ${mm}:${ss}`;
  }
  if (rerollShelfBtn) {
    rerollShelfBtn.disabled = balance < SHELF_REROLL_PRICE;
    rerollShelfBtn.textContent = `换一批 · ${SHELF_REROLL_PRICE} 卷钱`;
  }
}

async function rerollMarketShelf() {
  unlockAudio();
  if (balance < SHELF_REROLL_PRICE) {
    $("#shop-notice").textContent = `卷钱不足，换一批需要 ${SHELF_REROLL_PRICE} 卷钱。`;
    return;
  }
  const ok = await updateCollection(() => {
    if (balance < SHELF_REROLL_PRICE) return false;
    balance -= SHELF_REROLL_PRICE;
    marketShelf = generateMarketShelf(Date.now(), { excludeIds: marketShelf?.productIds || [] });
    return true;
  });
  if (!ok) return;
  playSelectPack();
  lastRenderedShelfSignature = "";
  $("#shop-notice").textContent = "主题货架已换新！";
  refresh();
}

function animateMarketFlyToHome(control, product) {
  if (reducedMotion.matches || !control) return;
  const homeTab = document.querySelector('.bottom-dock a[href="#packs"]');
  if (!homeTab) return;
  const cover = control.closest("article")?.querySelector(".shop-cover") || control;
  const fromRect = cover.getBoundingClientRect();
  const toRect = homeTab.getBoundingClientRect();
  if (!fromRect.width || !toRect.width) return;

  const meta = packFaceMetadata(product?.id || "sg_all", product || null);
  const flyer = element("div", "market-fly-pack");
  flyer.dataset.edition = meta.edition;
  flyer.setAttribute("aria-hidden", "true");

  const startX = fromRect.left + fromRect.width / 2;
  const startY = fromRect.top + fromRect.height / 2;
  const endX = toRect.left + toRect.width / 2;
  const endY = toRect.top + toRect.height / 2;
  const dx = endX - startX;
  const dy = endY - startY;

  flyer.style.left = `${(startX - 17).toFixed(1)}px`;
  flyer.style.top = `${(startY - 25).toFixed(1)}px`;
  document.body.append(flyer);

  const anim = flyer.animate(
    [
      { transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)", opacity: 0.98 },
      { transform: `translate3d(${(dx * 0.42).toFixed(1)}px, ${(Math.min(0, dy * 0.3) - 44).toFixed(1)}px, 0) scale(1.12) rotate(-10deg)`, opacity: 1, offset: 0.36 },
      { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(0.45) rotate(8deg)`, opacity: 0.85 },
    ],
    {
      duration: 540,
      easing: "cubic-bezier(.25, .1, .35, 1)",
      fill: "forwards",
    }
  );
  anim.finished.then(
    () => {
      flyer.remove();
      pulseTrayReceive(homeTab);
    },
    () => flyer.remove()
  );
}

async function buyThemedProduct(product, control) {
  if (!product) return;
  unlockAudio();
  if (marketShelf?.boughtIds?.includes(product.id)) {
    $("#shop-notice").textContent = `「${product.name}」本轮已购买，可点击「换一批」刷新货架。`;
    return;
  }
  if (balance < product.price) {
    $("#shop-notice").textContent = "卷钱不足，开启卡包或领取每日赠礼即可获得卷钱。";
    return;
  }

  const bought = await updateCollection(() => {
    if (!marketShelf || !marketShelf.productIds.includes(product.id)) return false;
    if (marketShelf.boughtIds.includes(product.id)) return false;
    if (balance < product.price) return false;
    balance -= product.price;
    marketShelf.boughtIds = [...marketShelf.boughtIds, product.id];
    stock[product.id] = (stock[product.id] ?? 0) + 1;
    trophyState.counters.marketBuys = (trophyState.counters.marketBuys || 0) + 1;
    return true;
  });

  if (!bought) {
    refresh();
    $("#shop-notice").textContent = balance < product.price ? "卷钱不足。" : "该主题卡包本轮已售罄，请刷新货架。";
    return;
  }

  playShopStore();
  animateMarketClaim(control, 1, Boolean(product.rareOnly || product.urOnly || product.shelfTier === "gold"));
  animateMarketFlyToHome(control, product);
  $("#shop-notice").textContent = `已将「${product.name}」存入首页卡包库存！`;
  refresh();
  runTrophyCheck();
}

function renderMarketShelf(force = false) {
  const host = $("#shop-products");
  if (!host) return;
  ensureMarketShelfFresh();
  const products = resolveMarketProducts(marketShelf);
  const sig = `${marketShelf.seed}:${marketShelf.productIds.join(",")}:${marketShelf.boughtIds.join(",")}`;

  if (force || sig !== lastRenderedShelfSignature || host.childElementCount !== products.length) {
    lastRenderedShelfSignature = sig;
    const cards = products.map((product) => {
      const item = element("article", "shop-product" + (product.isSold ? " is-sold" : ""));
      item.dataset.productId = product.id;
      item.dataset.shelf = product.shelfTier || "normal";
      item.dataset.rare = String(Boolean(product.rareOnly || product.urOnly || product.shelfTier === "gold"));

      const cover = element("span", "shop-cover", product.cover || "三国演义");
      cover.setAttribute("aria-hidden", "true");
      showMarketPack(cover, product.id, product);

      const info = element("div");
      if (product.tag) info.append(element("span", "shop-tag", product.tag));
      info.append(
        element("h3", "", product.name),
        element("p", "", product.desc),
        element("small", "owned-count", "")
      );

      const buy = button("market-button", "", (event) => buyThemedProduct(product, event.currentTarget));
      buy.setAttribute("aria-label", `花费 ${product.price} 卷钱购买${product.name}存入库存`);
      item.append(cover, info, buy);
      return item;
    });
    host.replaceChildren(...cards);
  }

  for (const product of products) {
    const item = host.querySelector(`[data-product-id="${product.id}"]`);
    const buy = item?.querySelector(".market-button");
    const ownedEl = item?.querySelector(".owned-count");
    if (!item || !buy) continue;
    item.classList.toggle("is-sold", Boolean(product.isSold));
    const ownedQty = stock[product.id] ?? 0;
    if (ownedEl) {
      ownedEl.textContent = product.isSold
        ? `本轮已购 · 库存 ${ownedQty} 包`
        : ownedQty > 0
          ? `库存 ${ownedQty} 包 · 购后入库`
          : "每包 5 张 · 购后入库";
    }
    if (product.isSold) {
      buy.disabled = true;
      buy.textContent = "本轮已购";
    } else if (balance < product.price) {
      buy.disabled = true;
      buy.textContent = "卷钱不足";
    } else {
      buy.disabled = false;
      buy.textContent = `购买 · ${product.price} 卷钱`;
    }
  }
}

// ============================================================================
// Shop, Routing & Initialization
// ============================================================================

function updateBasicClock() {
  const left = Math.max(0, Math.ceil((basicReadyAt - Date.now()) / 1000));
  $("#claim-basic").disabled = left > 0;
  $("#basic-progress").textContent = left
    ? "下次领取 " + Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")
    : "领取后加入首页「群雄卷」库存";
}

function refresh() {
  const level = levelFor(experience());
  const available = Math.floor(level / 10) - rareClaimCount;
  $("#claim-rare").disabled = available < 1;
  $("#rare-progress").textContent = available > 0
    ? `可领取 ${available} 包`
    : `当前 ${level} 级 / ${(rareClaimCount + 1) * 10} 级`;
  updateBasicClock();
  $("#shop-balance").textContent = `可用卷钱 ${balance}`;
  renderDailyGifts();
  updateShelfClock();
  renderMarketShelf();
  renderStats();
  renderProgress();
  if (!$("#collection-view").hidden) renderCollection();
  if (trophyView && !trophyView.hidden) renderTrophies();
}

function showView() {
  const collection = location.hash === "#collection";
  const record = location.hash === "#record";
  const shop = location.hash === "#shop";
  const trophy = location.hash === "#trophy";
  const onPacks = !(collection || record || shop || trophy);
  if (!onPacks) {
    document.body.classList.remove("card-focus");
    cancelPendingChestDrops();
  }
  $("#shop-view").hidden = !shop;
  if (trophyView) trophyView.hidden = !trophy;
  $("#shelf-record").hidden = !record;
  $("#packs-view").hidden = !onPacks;
  $("#collection-view").hidden = !collection;
  const targetHash = collection
    ? "#collection"
    : record
      ? "#record"
      : shop
        ? "#shop"
        : trophy
          ? "#trophy"
          : "#packs";
  for (const link of document.querySelectorAll("nav a")) {
    if (link.hash === targetHash) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  refresh();
  if (onPacks && phase === "idle") {
    requestAnimationFrame(() => {
      pack3d?.resize();
      pack3d?.wake();
    });
  }
}

function rebuildInventoryTray(force = false) {
  const ids = ownedPackIds();
  const sig = ids.join(",");
  if (!force && sig === lastTraySignature) return;
  lastTraySignature = sig;

  for (const tray of document.querySelectorAll(".pack-options")) {
    const buttons = ids.map((id, idx) => {
      const product = resolvePackProduct(id);
      const meta = packFaceMetadata(id, product);
      const control = button("", "", () => selectPack(id));
      control.dataset.pack = id;
      control.dataset.edition = meta.edition;
      if (product?.shelfTier) control.dataset.shelf = product.shelfTier;
      const cover = element("span", "inventory-pouch");
      cover.setAttribute("aria-hidden", "true");
      cover.style.setProperty("--sway-delay", `${-idx * 0.77}s`);
      const face = element("canvas");
      paintInventoryPack(face, meta);
      cover.append(face);
      control.append(cover, element("span", "", meta.title));
      return control;
    });
    tray.replaceChildren(...buttons);
  }
}

function syncInventoryTray() {
  for (const tab of document.querySelectorAll(".pack-options [data-pack]")) {
    const id = tab.dataset.pack;
    const count = visualStock(id);
    const selected = activePack === id;
    tab.hidden = false;
    tab.setAttribute("aria-pressed", String(selected));
    tab.setAttribute("aria-label", `${packFullName(id)}，库存 ${count} 包`);
    tab.dataset.count = "×" + count;
  }
}

// Clicking Home / Brand while already on #packs during reveal/summary returns smoothly to ready stage
for (const homeLink of document.querySelectorAll('a[href="#packs"]')) {
  homeLink.addEventListener("click", () => {
    if ((location.hash === "" || location.hash === "#packs") && (phase === "revealing" || phase === "summary")) {
      returnToReadyStage();
    }
  });
}

if (nameSearch) {
  nameSearch.addEventListener("input", () => {
    collectionRenderLimit = COLLECTION_PAGE_SIZE;
    renderCollection();
  });
}
if (rarityFilter) {
  rarityFilter.addEventListener("change", () => {
    collectionRenderLimit = COLLECTION_PAGE_SIZE;
    renderCollection();
  });
}
if (factionFilter) {
  factionFilter.addEventListener("change", () => {
    collectionRenderLimit = COLLECTION_PAGE_SIZE;
    renderCollection();
  });
}
if (tabAllBtn) {
  tabAllBtn.addEventListener("click", () => {
    if (!favoritesOnly) return;
    favoritesOnly = false;
    collectionRenderLimit = COLLECTION_PAGE_SIZE;
    renderCollection();
  });
}
if (tabFavBtn) {
  tabFavBtn.addEventListener("click", () => {
    if (favoritesOnly) return;
    favoritesOnly = true;
    collectionRenderLimit = COLLECTION_PAGE_SIZE;
    renderCollection();
  });
}
if (collectionSort) {
  collectionSort.addEventListener("change", () => {
    collectionSortBy = collectionSort.value || "latest";
    collectionRenderLimit = COLLECTION_PAGE_SIZE;
    renderCollection();
  });
}
if (rerollShelfBtn) {
  rerollShelfBtn.addEventListener("click", () => rerollMarketShelf());
}

window.addEventListener("hashchange", () => {
  if (details.open) details.close();
  if (promotionDialog?.open) promotionDialog.close();
  cancelPendingChestDrops();
  const goingHome = location.hash === "" || location.hash === "#packs";
  returnToReadyStage({ flushCelebration: goingHome });
  showView();
  window.scrollTo(0, 0);
});

window.addEventListener("storage", ({ key, newValue }) => {
  if (!storageFailed && (key === storageKey || key === null)) {
    stagedBoosters.clear();
    entries = readCollection() ?? entries;
    if (!isCardFocusActive() && !pendingReturnCelebration) {
      displayedXp = experience();
      displayedChests = chests;
    }
    lastTraySignature = "";
    refresh();
  }
  if (key === "shijuan.sound.muted" || key === null) {
    setMuted(newValue === "true" || newValue === "1");
    syncSoundToggle();
  }
});

function animateMarketClaim(control, quantity, rare) {
  if (reducedMotion.matches) return;
  const cover = control.closest("article").querySelector(".shop-cover");
  cover.getAnimations().forEach(animation => animation.cancel());
  cover.querySelector(".claim-burst")?.remove();
  cover.animate([
    { transform: "none" },
    { transform: "translateY(-14px) scale(1.07)", offset: .4 },
    { transform: "translateY(1px) scale(.96)", offset: .83 },
    { transform: "none" },
  ], { duration: 560, easing: "ease-in-out" });
  const burst = element("span", "claim-burst");
  burst.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 22; i++) {
    const dot = element("i");
    const angle = (i + Math.random() * .6) * Math.PI * 2 / 22;
    const radius = 24 + Math.random() * 35;
    dot.style.setProperty("--dx", Math.cos(angle) * radius + "px");
    dot.style.setProperty("--dy", Math.sin(angle) * radius - 12 + "px");
    dot.style.backgroundColor = (rare ? ["#fff5bf", "#e6adff", "#ffda80"] : ["#ffdf8e", "#fff7da", "#e8a755"])[i % 3];
    burst.append(dot);
  }
  const count = element("b", "", `+${quantity} 包`);
  burst.append(count);
  cover.append(burst);
  count.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0, transform: "translateY(-12px)" }],
    { duration: 850 }).finished.then(() => burst.remove(), () => burst.remove());
}

async function acquireProduct(product, control) {
  unlockAudio();
  const acquired = await updateCollection(() => {
    if (product === rareReward) {
      if (rareClaimCount >= Math.floor(levelFor(experience()) / 10)) return false;
      rareClaimCount++;
    } else {
      if (balance < product.price) return false;
      balance -= product.price;
    }
    stock[product.id] = (stock[product.id] ?? 0) + 1;
    return true;
  });
  refresh();
  if (acquired) {
    playShopStore();
    animateMarketClaim(control, 1, Boolean(product.rareOnly || product.urOnly || product.shelfTier === "gold"));
    animateMarketFlyToHome(control, product);
    runTrophyCheck();
  }
  $("#shop-notice").textContent = acquired
    ? `已将「${product.name}」存入首页卡包库存，现有 ${stock[product.id]} 包！`
    : product === rareReward ? "当前暂无可领名将包。" : "卷钱不足。";
}

$("#claim-rare").addEventListener("click", event => acquireProduct(rareReward, event.currentTarget));
$("#claim-basic").addEventListener("click", async event => {
  unlockAudio();
  const control = event.currentTarget;
  const granted = await updateCollection(() => {
    const now = Date.now();
    if (now < basicReadyAt) return false;
    stock.sg_all = (stock.sg_all || 0) + 5;
    basicReadyAt = now + basicCooldown;
    return true;
  });
  refresh();
  if (granted) {
    playShopStore();
    animateMarketClaim(control, 5, false);
    animateMarketFlyToHome(control, null);
    $("#shop-notice").textContent = "已将 5 包「群雄卷」存入首页卡包库存！";
  }
});

setInterval(() => {
  if (!document.hidden && !$("#shop-view").hidden) {
    updateBasicClock();
    updateShelfClock();
    const today = getLocalDayKey();
    if (dailyGift?.day !== today) {
      dailyGift = { day: today, claimed: [] };
      renderDailyGifts();
      syncNavBadges();
    }
  }
}, 1000);

function showMarketPack(cover, id, product) {
  const face = element("canvas", "market-pack-face");
  paintInventoryPack(face, packFaceMetadata(id, product));
  cover.replaceChildren(face);
}

showMarketPack($(".cover-gold"), rareReward.id, rareReward);
showMarketPack($(".cover-blue"), "sg_all");
renderTrophyCategories();
renderDailyGifts();
renderMarketShelf(true);
rebuildInventoryTray(true);

applyPackFace(activePack);
setStageState("ready", "");
syncInventoryTray();
showView();
initialized = true;
