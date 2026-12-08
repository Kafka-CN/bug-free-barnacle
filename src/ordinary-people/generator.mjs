import { historicalWorks, fantasyWorks, previousHistory } from "../card-packs/expansion.mjs";
import { chineseWorks } from "./profiles/china.mjs";
import { foreignWorks } from "./profiles/foreign.mjs";
import { jinYongWorks } from "./profiles/jinyong.mjs";
import { threeBodyWorks } from "./profiles/three-body.mjs";

// A new version gives changed generation rules their own card IDs.
const generatorVersion = 1;
const mask64 = (1n << 64n) - 1n;
const packs = [
  {id:"history",label:"历史人物",works:historicalWorks},
  {id:"fantasy",label:"幻想人物",works:fantasyWorks},
  { id: "cn", label: "中国文学", works: { ...threeBodyWorks, ...chineseWorks, ...jinYongWorks } },
  { id: "foreign", label: "外国文学", works: foreignWorks },
];

const works = packs.flatMap(({ id: packId, label: pack, works }) =>
  Object.entries(works).map(([id, work]) => ({ ...work, id, packId, pack })),
);

function hash(...parts) {
  let value = 0xcbf29ce484222325n;
  for (const character of JSON.stringify([generatorVersion, ...parts])) {
    value ^= BigInt(character.codePointAt(0));
    value = (value * 0x100000001b3n) & mask64;
  }
  return value;
}

function randomFor(...key) {
  let state = hash(...key);
  // SplitMix64 uses explicit integer arithmetic so the same seed works in Node and browsers.
  return () => {
    state = (state + 0x9e3779b97f4a7c15n) & mask64;
    let value = ((state ^ (state >> 30n)) * 0xbf58476d1ce4e5b9n) & mask64;
    value = ((value ^ (value >> 27n)) * 0x94d049bb133111ebn) & mask64;
    return Number((value ^ (value >> 31n)) >> 11n) / (2 ** 53);
  };
}

function pick(items, next) {
  return items[Math.floor(next() * items.length)];
}

function makeName({ order, family, given }, next) {
  const givenName = pick(given, next);
  if (order === "given-only") return givenName;

  const familyName = pick(family, next);
  return order === "given-first" ? `${givenName}·${familyName}` : familyName + givenName;
}

function selectWorks(pack, workId) {
  const selectedPack = pack === undefined ? undefined : packs.find(({ id, label }) => id === pack || label === pack);
  if (pack !== undefined && !selectedPack) throw new RangeError(`未知卡包：${pack}`);

  if (workId === undefined) {
    return selectedPack ? works.filter((work) => work.packId === selectedPack.id || (selectedPack.id==="history" && previousHistory.includes(work.id))) : works;
  }

  const work = works.find(({ id, title }) => id === workId || title === workId);
  if (!work) throw new RangeError(`未知作品：${workId}`);
  if (selectedPack && work.packId !== selectedPack.id && !(selectedPack.id==="history" && previousHistory.includes(work.id))) {
    throw new RangeError(`《${work.title}》属于${work.pack}，请选择相应卡包`);
  }
  return [work];
}

export function listOrdinaryWorks({ pack, workId } = {}) {
  return selectWorks(pack, workId).map(({ id, title, packId, pack, profiles, source }) => ({
    id,
    title,
    packId,
    pack,
    settingSource: source,
    settings: profiles.map(({ id, era, region }) => ({ id, era, region })),
  }));
}

export function generateOrdinaryPeople({
  workId, pack, settingId, seed, startIndex = 0, count = 1,
} = {}) {
  if (!Number.isSafeInteger(startIndex) || startIndex < 0) throw new RangeError("起始编号必须是非负整数");
  if (!Number.isSafeInteger(count) || count < 1) throw new RangeError("人数必须是正整数");
  if (count - 1 > Number.MAX_SAFE_INTEGER - startIndex) throw new RangeError("人物编号超出安全整数范围");

  if (seed !== undefined && typeof seed !== "string" && !Number.isSafeInteger(seed)) {
    throw new TypeError("种子必须是文字或安全整数");
  }
  const seedText = String(seed ?? globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);
  if (!seedText.trim()) throw new RangeError("种子不能为空");

  if (settingId !== undefined && workId === undefined) {
    throw new RangeError("指定场景时，请同时指定作品");
  }
  const candidates = selectWorks(pack, workId);
  const fixedProfile = candidates[0].profiles.find(({ id }) => id === settingId);
  if (settingId !== undefined && !fixedProfile) throw new RangeError(`作品中没有场景：${settingId}`);

  return Array.from({ length: count }, (_, offset) => {
    const index = startIndex + offset;
    const work = pick(candidates, randomFor("book", seedText, index));
    const profile = fixedProfile ?? pick(work.profiles, randomFor("setting", seedText, index, work.id));
    const key = [seedText, index, work.id, profile.id];
    const next = randomFor("person", ...key);
    const name = makeName(profile.names, next);
    const occupation = pick(profile.occupations, next);

    return {
      id: `ordinary-v${generatorVersion}-${work.id}-${hash("id", ...key).toString(16).padStart(16, "0")}`,
      characterType: "虚构普通人",
      name,
      pack: work.pack,
      packId: work.packId,
      workId: work.id,
      workTitle: work.title,
      settingId: profile.id,
      era: profile.era,
      region: profile.region,
      occupation: occupation.title,
      experience: pick(occupation.experiences, next),
      settingSource: work.source,
      seed: seedText,
      index,
      generatorVersion,
    };
  });
}

export function generateOrdinaryPerson({ index = 0, ...options } = {}) {
  return generateOrdinaryPeople({ ...options, startIndex: index, count: 1 })[0];
}
