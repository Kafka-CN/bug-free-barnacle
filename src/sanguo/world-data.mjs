// Core universe data for 「拾卷 · 三国演义 · 五千万分之一」.
// Covers ~50,000,000 lives across Late Eastern Han & Three Kingdoms (160–280 AD),
// aligning every named Romance character and every mortal in one causal math space.

export const TOTAL_POPULATION = 50_000_000;
export const TOTAL_BIG = BigInt(TOTAL_POPULATION);

export const RARITIES = [
  { key: "N", threshold: TOTAL_POPULATION, label: "芸芸众生", rank: "常见分布", short: "凡俗" },
  { key: "R", threshold: 500_000, label: "百里挑一", rank: "前百分之一", short: "前 1%" },
  { key: "SR", threshold: 5_000, label: "万里挑一", rank: "前万分之一", short: "前 0.01%" },
  { key: "SSR", threshold: 200, label: "乱世人杰", rank: "前二十五万分之一", short: "前 200" },
  { key: "UR", threshold: 15, label: "千古绝响", rank: "五千万中前十五", short: "前 15" },
];

export const ATTRIBUTE_NAMES = ["体魄", "才智", "武勇", "声望", "风仪", "气运"];

// Deterministic 64-bit SplitMix / xoshiro-style PRNG seeded by integer id + salt.
export function randomFor(id, salt = 0) {
  const mix = (seed) => {
    let x = Math.imul(seed ^ (seed >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return x ^ (x >>> 15);
  };
  const num = Number(id);
  const high = Math.floor(num / 4294967296);
  let a = mix((num | 0) ^ salt);
  let b = mix(high ^ salt ^ 0x85ebca6b);
  let c = mix((num | 0) ^ 0x9e3779b9);
  let d = mix(high ^ 0x6d2b79f5);
  return () => {
    const value = (a + b + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (((c << 21) | (c >>> 11)) + value) | 0;
    return (value >>> 0) / 4294967296;
  };
}

export function hashString(text) {
  let h = 2166136261;
  for (const ch of String(text ?? "")) {
    h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  }
  return h >>> 0;
}

export function pick(items, rng) {
  return items[Math.floor(rng() * items.length)];
}

export function weighted(items, rng) {
  let total = 0;
  for (const [w] of items) total += w;
  let value = rng() * total;
  for (const [w, item] of items) {
    value -= w;
    if (value < 0) return item;
  }
  return items[items.length - 1][1];
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Compute modular inverse of odd multiplier mod TOTAL_POPULATION (50,000,000 = 2^7 * 5^7).
export function inverseModTotal(multiplier) {
  let t = 0n, newT = 1n;
  let r = TOTAL_BIG, newR = BigInt(multiplier);
  while (newR !== 0n) {
    const q = r / newR;
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  return t < 0n ? t + TOTAL_BIG : t;
}

function makeCoprimeMultiplier(seed, salt) {
  const rng = randomFor(seed, salt);
  let m = 2 * Math.floor(rng() * (TOTAL_POPULATION / 2)) + 1;
  while (m % 5 === 0) m += 2;
  return BigInt(m % TOTAL_POPULATION || 1);
}

// Six attributes with bijective rank permutations across 50,000,000 people.
export const ATTRIBUTES = ATTRIBUTE_NAMES.map((name, i) => {
  const multiplier = makeCoprimeMultiplier(18401 + i * 977, 0x6b55193d);
  const offset = BigInt(Math.floor(randomFor(18401 + i * 977, 0x3c6ef372)() * TOTAL_POPULATION));
  return { name, index: i, multiplier, offset, inverse: inverseModTotal(multiplier) };
});

// 7 historical demographic eras spanning birth years 145–275 AD (active 160–280 AD).
// Note: Births begin ~145 AD so elders alive during Yellow Turban (184 AD) exist naturally.
// [id, label, startYear, endYear, birthShare, underFiveMortality, youthMortality, adultMeanAge, warLevel]
export const EPOCHS = [
  { id: "han-late", label: "汉末承平", start: 145, end: 183, share: 0.28, underFive: 0.34, young: 0.09, adultMean: 53, war: 0.15 },
  { id: "yellow-turban", label: "黄巾董卓之乱", start: 184, end: 191, share: 0.11, underFive: 0.43, young: 0.13, adultMean: 44, war: 0.95 },
  { id: "warlords", label: "群雄逐鹿", start: 192, end: 207, share: 0.16, underFive: 0.42, young: 0.12, adultMean: 46, war: 0.85 },
  { id: "chibi", label: "赤壁鼎立", start: 208, end: 219, share: 0.13, underFive: 0.40, young: 0.11, adultMean: 48, war: 0.75 },
  { id: "three-kingdoms", label: "三国鼎立", start: 220, end: 234, share: 0.12, underFive: 0.36, young: 0.10, adultMean: 51, war: 0.55 },
  { id: "late-tripartite", label: "鼎立后期", start: 235, end: 263, share: 0.14, underFive: 0.35, young: 0.09, adultMean: 52, war: 0.45 },
  { id: "jin-unify", label: "三分归晋", start: 264, end: 279, share: 0.06, underFive: 0.34, young: 0.09, adultMean: 53, war: 0.35 },
];

// Cumulative birth ordinal boundaries across 1..50,000,000.
export const EPOCH_BANDS = (() => {
  const totalShare = EPOCHS.reduce((s, e) => s + e.share, 0);
  let cursor = 0;
  return EPOCHS.map((epoch, idx) => {
    const startId = cursor + 1;
    const count = idx === EPOCHS.length - 1
      ? TOTAL_POPULATION - cursor
      : Math.round((epoch.share / totalShare) * TOTAL_POPULATION);
    cursor += count;
    return { ...epoch, index: idx, startId, endId: cursor, count };
  });
})();

// Historically authentic reign-year formatter (145–280 AD).
const REIGN_ERAS = [
  [145, "永憙"], [146, "本初"], [147, "建和"], [150, "和平"], [151, "元嘉"],
  [153, "永兴"], [155, "永寿"], [158, "延熹"], [167, "永康"], [168, "建宁"],
  [172, "熹平"], [178, "光和"], [184, "中平"], [189, "光熹"], [190, "初平"],
  [194, "兴平"], [196, "建安"], [220, "延康"],
];
const WEI_REIGNS = [
  [220, "黄初"], [227, "太和"], [233, "青龙"], [237, "景初"], [240, "正始"],
  [249, "嘉平"], [254, "正元"], [256, "甘露"], [260, "景元"], [264, "咸熙"],
  [265, "泰始"], [275, "咸宁"], [280, "太康"],
];
const SHU_REIGNS = [
  [221, "章武"], [223, "建兴"], [238, "延熙"], [258, "景耀"], [263, "炎兴"],
];
const WU_REIGNS = [
  [222, "黄武"], [229, "黄龙"], [232, "嘉禾"], [238, "赤乌"], [251, "太元"],
  [252, "建兴"], [254, "五凤"], [256, "太平"], [258, "永安"], [264, "元兴"],
  [265, "甘露"], [266, "宝鼎"], [269, "建衡"], [272, "凤凰"], [275, "天册"],
  [276, "天玺"], [277, "天纪"],
];

const CN_NUM = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
function formatYearOrdinal(n) {
  if (n <= 1) return "元";
  if (n <= 10) return CN_NUM[n];
  if (n < 20) return "十" + CN_NUM[n - 10];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return CN_NUM[tens] + "十" + (ones ? CN_NUM[ones] : "");
}

export function formatReignYear(year, faction = "wei") {
  const y = clamp(Math.round(year), 145, 280);
  let table = REIGN_ERAS;
  if (y >= 221) {
    if (faction === "shu" && y <= 263) table = SHU_REIGNS;
    else if (faction === "wu" && y >= 222 && y <= 280) table = WU_REIGNS;
    else table = WEI_REIGNS;
  }
  let entry = table[0];
  for (const row of table) {
    if (row[0] <= y) entry = row;
    else break;
  }
  return `${entry[1]}${formatYearOrdinal(y - entry[0] + 1)}年`;
}

// Romance of the Three Kingdoms 120-chapter chronicle anchors:
// [startChapter, endChapter, startYear, endYear, eventLabel, conflictProvinces]
export const CHAPTER_ARCS = [
  [1, 2, 184, 185, "桃园结义 · 黄巾初起", ["幽州", "冀州", "豫州", "司隶"]],
  [3, 4, 189, 189, "董卓进京 · 废立汉帝", ["司隶", "凉州"]],
  [5, 6, 190, 191, "虎牢关三英战吕布 · 火烧洛阳", ["司隶", "兖州", "豫州"]],
  [7, 9, 191, 192, "磐河会战 · 凤仪亭连环计", ["司隶", "冀州", "荆州", "幽州"]],
  [10, 12, 193, 195, "曹操征徐州 · 兖州争锋", ["徐州", "兖州", "豫州"]],
  [13, 15, 195, 196, "李郭乱长安 · 孙策平江东", ["司隶", "扬州", "豫州"]],
  [16, 19, 197, 198, "辕门射戟 · 白门楼陨吕布", ["徐州", "豫州", "兖州"]],
  [20, 22, 199, 200, "衣带诏 · 煮酒论英雄", ["豫州", "徐州", "冀州"]],
  [23, 28, 200, 200, "关公千里走单骑 · 古城相会", ["豫州", "司隶", "冀州"]],
  [29, 31, 200, 201, "官渡之战 · 乌巢劫粮", ["豫州", "冀州", "扬州"]],
  [32, 34, 202, 207, "平定河北 · 蔡瑁谋刘备", ["冀州", "青州", "幽州", "荆州"]],
  [35, 38, 207, 207, "三顾茅庐 · 隆中定三分", ["荆州", "豫州"]],
  [39, 42, 208, 208, "火烧博望 · 长坂坡单骑救主", ["荆州", "扬州"]],
  [43, 50, 208, 208, "舌战群儒 · 火烧赤壁", ["荆州", "扬州"]],
  [51, 57, 209, 210, "三气周瑜 · 卧龙吊孝", ["荆州", "扬州"]],
  [58, 60, 211, 212, "潼关战马超 · 张松献西川图", ["司隶", "凉州", "益州"]],
  [61, 65, 213, 214, "落凤坡陨庞统 · 刘备取益州", ["益州", "荆州", "扬州"]],
  [66, 70, 215, 218, "单刀赴会 · 濡须口逍遥津", ["扬州", "荆州", "益州"]],
  [71, 73, 219, 219, "定军山斩夏侯 · 汉中王称雄", ["益州", "凉州", "荆州"]],
  [74, 77, 219, 219, "水淹七军 · 败走麦城", ["荆州", "扬州", "豫州"]],
  [78, 80, 220, 221, "曹操病逝 · 曹丕称帝建魏", ["司隶", "豫州", "益州"]],
  [81, 84, 221, 222, "夷陵烽火 · 陆逊火烧连营", ["荆州", "益州", "扬州"]],
  [85, 86, 223, 223, "白帝城托孤 · 五路退兵", ["益州", "荆州", "扬州"]],
  [87, 90, 225, 225, "诸葛亮南征 · 七擒孟获", ["南中", "益州"]],
  [91, 96, 227, 228, "出师表 · 失街亭空城退敌", ["益州", "凉州", "司隶"]],
  [97, 102, 229, 233, "六出祁山 · 木牛流马运粮", ["益州", "凉州", "司隶"]],
  [103, 105, 234, 235, "上方谷大火 · 秋风五丈原", ["司隶", "益州", "凉州"]],
  [106, 108, 238, 252, "高平陵之变 · 东兴大捷", ["司隶", "幽州", "扬州", "豫州"]],
  [109, 114, 253, 261, "姜维九伐中原 · 淮南起兵", ["益州", "凉州", "豫州", "司隶"]],
  [115, 118, 262, 263, "邓艾偷渡阴平 · 蜀汉覆亡", ["益州", "司隶", "凉州"]],
  [119, 120, 264, 280, "司马炎代魏 · 王濬楼船平吴", ["司隶", "扬州", "荆州", "益州"]],
];

export function chapterToYear(chapter) {
  const c = clamp(Math.round(chapter || 1), 1, 120);
  for (const [c0, c1, y0, y1] of CHAPTER_ARCS) {
    if (c >= c0 && c <= c1) {
      const t = c1 === c0 ? 0.5 : (c - c0) / (c1 - c0);
      return Math.round(y0 + (y1 - y0) * t);
    }
  }
  return 208;
}

export function yearToChapterInfo(year) {
  if (year < 184) {
    return { chapter: 1, event: "黄巾前夜 · 汉室风雨", conflictProvinces: ["司隶"] };
  }
  for (const [c0, c1, y0, y1, event, conflictProvinces] of CHAPTER_ARCS) {
    if (year <= y1) {
      const t = y1 === y0 ? 0.5 : clamp((year - y0) / (y1 - y0), 0, 1);
      const chapter = Math.round(c0 + (c1 - c0) * t);
      return { chapter, event, conflictProvinces };
    }
  }
  return { chapter: 120, event: "三分归晋 · 烽烟暂歇", conflictProvinces: ["扬州"] };
}

export function chapterEventFor(chapter) {
  const c = clamp(Math.round(chapter || 1), 1, 120);
  for (const [c0, c1, , , event] of CHAPTER_ARCS) {
    if (c >= c0 && c <= c1) return event;
  }
  return "汉末三国风云";
}

// 13 Han provinces + 2 frontier territories with realistic demographic shifts across the 7 epochs.
export const PROVINCES = [
  {
    name: "司隶",
    region: "中原关中",
    packFaction: "wei",
    scene: "han-gate",
    weights: [12, 10, 7, 7, 8, 9, 9],
    places: ["洛阳", "长安", "弘农", "河东", "河内", "京兆", "潼关"],
    jobs: ["屯田农户", "城门守卒", "车马驿夫", "竹简抄书吏", "市井商贩", "军械铁匠", "太学门役", "酒肆伙计"],
  },
  {
    name: "豫州",
    region: "中原腹地",
    packFaction: "wei",
    scene: "fields",
    weights: [13, 12, 11, 11, 11, 11, 11],
    places: ["许昌", "谯县", "汝南", "颍川", "沛国", "陈留", "官渡"],
    jobs: ["屯田农户", "磨坊帮工", "运粮民夫", "乡塾蒙师", "桑蚕织户", "书院抄手", "铁匠铺学徒", "驿亭马夫"],
  },
  {
    name: "冀州",
    region: "河北",
    packFaction: "wei",
    scene: "camp",
    weights: [13, 13, 12, 11, 11, 11, 11],
    places: ["邺城", "巨鹿", "常山", "渤海", "中山", "河间", "广宗"],
    jobs: ["麦田佃农", "城防兵卒", "织布工匠", "盐场灶户", "车马脚夫", "县衙小吏", "粮仓记账吏", "草鞋匠"],
  },
  {
    name: "兖州",
    region: "中原东境",
    packFaction: "wei",
    scene: "fields",
    weights: [9, 9, 8, 8, 8, 8, 8],
    places: ["濮阳", "鄄城", "陈留", "山阳", "泰山", "济阴", "东郡"],
    jobs: ["屯田农户", "陶器窑工", "木匠", "染布工", "行脚货郎", "运粮车夫", "乡勇义兵", "补锅匠"],
  },
  {
    name: "徐州",
    region: "淮泗",
    packFaction: "wei",
    scene: "han-gate",
    weights: [8, 8, 7, 7, 7, 7, 7],
    places: ["下邳", "彭城", "琅邪", "广陵", "东海", "小沛"],
    jobs: ["淮畔农人", "渡口艄公", "运盐船工", "织席工", "铁器匠", "茶棚伙计", "乡里啬夫", "采药人"],
  },
  {
    name: "青州",
    region: "齐鲁东海",
    packFaction: "wei",
    scene: "coast",
    weights: [7, 7, 7, 7, 7, 7, 7],
    places: ["北海", "临淄", "平原", "东莱", "济南", "乐安"],
    jobs: ["海滨渔民", "煮盐灶户", "桑蚕织户", "麦农", "木船修补匠", "市集商贩", "蒙学先生", "酿酒匠"],
  },
  {
    name: "荆州",
    region: "荆襄江汉",
    packFaction: "shu",
    scene: "river-fort",
    weights: [10, 11, 13, 13, 12, 11, 11],
    places: ["襄阳", "南阳", "江陵", "江夏", "新野", "长沙", "零陵", "桂阳", "武陵"],
    jobs: ["江汉船夫", "稻田农人", "军粮记账吏", "水寨造船匠", "采茶山民", "渡口摆渡人", "药铺学徒", "纤夫"],
  },
  {
    name: "扬州",
    region: "江东吴会",
    packFaction: "wu",
    scene: "river-fort",
    weights: [8, 9, 12, 14, 15, 15, 15],
    places: ["建业", "吴郡", "会稽", "柴桑", "合肥", "寿春", "丹阳", "濡须口", "庐江"],
    jobs: ["江南稻农", "造船木匠", "水师舵手", "丝绸织工", "茶肆茶博士", "江岸渔民", "漆器匠人", "商船账房"],
  },
  {
    name: "益州",
    region: "巴蜀汉中",
    packFaction: "shu",
    scene: "mountain",
    weights: [9, 10, 12, 12, 12, 12, 12],
    places: ["成都", "汉中", "梓潼", "绵竹", "巴郡", "永安白帝", "剑阁", "涪城"],
    jobs: ["蜀锦织工", "都江堰水工", "栈道背夫", "盐井灶户", "山路向导", "稻农", "木作工匠", "运粮民夫"],
  },
  {
    name: "凉州",
    region: "西凉陇右",
    packFaction: "wei",
    scene: "steppe",
    weights: [3, 3, 3, 3, 3, 3, 3],
    places: ["武威", "天水", "陇西", "金城", "敦煌", "祁山", "街亭"],
    jobs: ["牧马牧人", "边关戍卒", "丝路驼夫", "皮甲匠", "驿道信使", "旱地农人", "马厩饲夫", "铁匠"],
  },
  {
    name: "并州",
    region: "三晋边塞",
    packFaction: "wei",
    scene: "han-gate",
    weights: [3, 3, 2, 2, 2, 2, 2],
    places: ["晋阳", "上党", "雁门", "西河", "太原", "五原"],
    jobs: ["边塞屯卒", "牧羊人", "冶铁炉工", "谷农", "弓箭木匠", "车夫", "驿站杂役", "猎户"],
  },
  {
    name: "幽州",
    region: "燕赵幽蓟",
    packFaction: "wei",
    scene: "han-gate",
    weights: [3, 3, 3, 2, 2, 2, 2],
    places: ["涿郡", "蓟城", "右北平", "辽东", "渔阳", "范阳"],
    jobs: ["织席贩履者", "边郡弓手", "皮毛猎户", "马贩帮工", "旱田农夫", "铁匠", "伐木工", "驿卒"],
  },
  {
    name: "交州",
    region: "岭南交趾",
    packFaction: "wu",
    scene: "orchard",
    weights: [1.2, 1.3, 1.8, 2.0, 2.0, 2.0, 2.0],
    places: ["番禺", "交趾", "苍梧", "合浦", "南海"],
    jobs: ["采珠渔户", "果园农人", "海港搬运工", "草药采药人", "竹编匠", "渡船船夫"],
  },
  {
    name: "南中",
    region: "西南夷地",
    packFaction: "shu",
    scene: "mountain",
    weights: [0.5, 0.5, 0.7, 0.8, 0.8, 0.8, 0.8],
    places: ["建宁", "永昌", "牂牁", "越巂", "泸水畔"],
    jobs: ["山林猎手", "梯田农人", "藤编匠", "采矿工", "山涧渡工", "草药师"],
  },
  {
    name: "塞北",
    region: "漠南草原",
    packFaction: "wei",
    scene: "steppe",
    weights: [0.3, 0.3, 0.5, 0.5, 0.5, 0.5, 0.5],
    places: ["白狼山", "代郡塞外", "辽西草原", "阴山南麓"],
    jobs: ["草原牧民", "逐鹿猎手", "毡帐缝皮人", "驯马手", "边市易物客"],
  },
];

export const PROVINCE_BY_NAME = new Map(PROVINCES.map((p) => [p.name, p]));

// Determine historical faction controlling a province at a given AD year.
export function provinceFactionAt(provinceName, year) {
  if (year < 190) return "东汉";
  if (year < 208) {
    if (["扬州"].includes(provinceName)) return year >= 195 ? "江东孙氏" : "汉末群雄";
    if (["荆州"].includes(provinceName)) return "荆州刘表";
    if (["益州", "南中"].includes(provinceName)) return "益州刘璋";
    if (["兖州", "豫州", "司隶", "徐州"].includes(provinceName)) return year >= 196 ? "曹操阵营" : "群雄割据";
    if (["冀州", "青州", "幽州", "并州"].includes(provinceName)) return year >= 205 ? "曹操阵营" : "河北袁氏";
    if (provinceName === "凉州") return "西凉诸侯";
    if (provinceName === "塞北") return "塞外诸部";
    return "交州士氏";
  }
  if (year < 220) {
    if (["扬州", "交州"].includes(provinceName)) return "江东孙权";
    if (["益州", "南中"].includes(provinceName)) return year >= 214 ? "汉中王刘备" : "益州刘璋";
    if (provinceName === "荆州") return year >= 219 ? "江东孙权" : "刘备阵营";
    if (provinceName === "塞北") return "塞外诸部";
    return "曹操阵营";
  }
  if (year <= 263) {
    if (["益州", "南中"].includes(provinceName)) return "蜀汉";
    if (["扬州", "荆州", "交州"].includes(provinceName)) return "东吴";
    if (provinceName === "塞北") return "塞外诸部";
    return "曹魏";
  }
  if (year < 280) {
    if (["扬州", "荆州", "交州"].includes(provinceName)) return "东吴";
    if (provinceName === "塞北") return "塞外诸部";
    return year >= 265 ? "西晋" : "曹魏";
  }
  return "西晋";
}

// Historically authentic Han/Three Kingdoms naming pools.
// Eastern Han strongly favored single-character given names (~70%), plus some two-char & milk names.
export const HAN_SURNAMES = (
  "刘 张 陈 王 李 赵 孙 周 吴 郑 冯 曹 马 黄 徐 朱 何 吕 高 郭 杨 胡 董 荀 陆 顾 庞 杜 蒋 廖 严 韩 邓 关 许 潘 程 田 沮 " +
  "魏 蔡 袁 孔 华 陶 崔 卢 韦 薛 丁 任 姚 姜 沈 钱 宋 谢 唐 彭 曾 萧 梁 汪 戴 夏 范 方 石 贺 傅 钟 孟 史 贾 纪 步 凌 " +
  "甘 鲁 费 秦 樊 尹 辛 糜 简 乐 于 满 郝 臧 蒯 傅 牵 牵 桓 邴 管 焦 牵 邹 鲍 雷 韦 耿 窦 梁 阎 麴 " +
  "夏侯 诸葛 司马 公孙 皇甫 太史 鲜于 淳于 毌丘 令狐"
).split(/\s+/);

export const HAN_MALE_SINGLE = (
  "平 安 康 宁 忠 义 仁 信 礼 智 勇 毅 刚 强 威 武 雄 杰 豪 俊 彦 良 贤 德 茂 盛 昌 隆 兴 旺 达 通 顺 泰 恒 永 久 长 " +
  "明 亮 朗 昭 晖 曜 景 昊 昱 晨 曙 旭 阳 熙 融 和 睦 谦 逊 恭 敬 肃 严 端 正 直 诚 实 朴 厚 敦 笃 宽 宏 博 渊 深 远 " +
  "青 松 柏 桐 梓 桂 兰 芝 禾 谷 丰 登 稔 岁 庆 嘉 瑞 祥 福 禄 寿 禧 喜 乐 欢 悦 欣 舒 畅 逸 闲 静 默 慎 审 察 敏 捷 " +
  "锐 锋 利 坚 固 磐 岩 岳 峰 岭 峦 川 河 江 淮 济 渊 泽 沛 润 澄 清 澈 洁 素 皓 白 玄 苍 墨 羽 翼 鸿 鹏 鹤 鹰 虎 豹 " +
  "龙 麟 骥 骏 驹 彪 猛 烈 炎 焕 煜 烨 炽 铸 铭 钧 铎 钟 鼎 玉 璋 珪 璧 瑾 瑜 琥 珀 珣 琏 珩 琮 琰 琛 琦 琳 琼 瑶 " +
  "策 略 谋 筹 算 衡 权 钧 枢 机 范 模 矩 规 宪 章 典 籍 经 纬 纲 纪 绪 统 续 承 继 嗣 宗 祖 孝 悌 友 睦 邻 里 乡 邦"
).split(/\s+/);

export const HAN_MALE_MILK = (
  "阿牛 阿虎 阿狗 阿石 阿福 阿顺 阿喜 阿成 阿安 阿平 阿生 阿满 阿保 阿贵 阿旺 阿禄 大柱 二柱 石头 铁蛋 麦生 禾生 栓柱 狗剩"
).split(/\s+/);

export const HAN_FEMALE_SINGLE = (
  "婉 静 娴 淑 贞 洁 素 雅 端 庄 惠 贤 柔 顺 温 良 恭 谨 敏 慧 灵 巧 聪 颖 兰 蕙 芝 芳 芬 芸 芷 芹 苓 莲 荷 芙 蓉 梅 " +
  "桃 杏 梨 棠 柳 桑 榆 桐 桂 菊 萱 葵 萍 藻 菱 苇 菁 蔓 蕾 蕊 娥 婵 娟 妍 娇 娆 婷 娜 姿 容 仪 韵 影 霞 霓 虹 雯 霏 " +
  "雪 霜 露 雾 云 烟 晴 曦 晖 昭 映 月 娥 皎 洁 冰 玉 珠 玑 珍 宝 琼 瑶 瑜 瑾 瑛 琪 琳 璃 翠 碧 黛 青 绿 红 绛 绯 丹 " +
  "朱 彤 茜 紫 素 皓 皎 锦 绣 绫 罗 绮 绡 纱 纨 素 琴 瑟 笙 箫 筝 笛 诗 书 画 墨 韵 音 律 声 歌 舞 燕 莺 鹂 凤 鸾 凰 " +
  "春 夏 秋 冬 暖 阳 熙 宁 安 康 泰 瑞 祥 福 寿 喜 乐 欢 悦 欣 舒 怡 恬 淡 悠 然 依 念 思 忆 惜 怜 爱 慕 盼 望 归"
).split(/\s+/);

export const HAN_FEMALE_MILK = (
  "阿莲 阿梅 阿桃 阿菊 阿兰 阿桑 阿巧 阿绣 阿禾 阿满 阿玉 阿珠 阿月 阿春 阿秋 阿冬 阿静 阿珍 小满 谷雨 春娘 秋娘 巧娘 秀娘"
).split(/\s+/);

export const NANZHONG_NAMES = {
  male: ["阿木", "孟沙", "朵鲁", "乌戈", "阿迪", "木罕", "沙柯", "那鲁", "巴勒", "阿会", "卡布", "罗甸", "苴兰", "夷朗", "阿古", "蒙舍"],
  female: ["阿依", "朵兰", "沙玛", "依诺", "阿布", "乌兰", "玛依", "那西", "阿诗", "吉克", "曲比", "阿芝", "云朵", "花蔓"],
};

export const STEPPE_NAMES = {
  male: ["步度根", "轲比", "楼班", "速仆", "难楼", "能臣", "素利", "弥加", "厥机", "秃发", "拓跋", "慕容", "宇文", "呼厨", "去卑", "阿罗"],
  female: ["阿史", "乌云", "其木格", "萨仁", "娜仁", "塔娜", "阿茹", "苏和", "巴雅", "兰芝", "昭儿", "呼兰"],
};

// Complete Three Kingdoms Talents & Skills Catalog (exact 136 entries:
// 28 bodyTrait + 28 mindTrait + 10 martialSkill + 12 strategySkill + 12 artSkill + 34 craftSkill + 12 early).
// [name, category, minAgeYears, sinceYear, description, examples]
const RAW_TALENTS = [
  // --- 1. 先天体魄与感官禀赋 (bodyTrait: 28, minAge 0y) ---
  ["臂力惊人", "bodyTrait", 0, 0, "双臂气力远超常人，举鼎开硬弓不费余力。", "开强弓、挥重兵、扛粮负重"],
  ["耐力过人", "bodyTrait", 0, 0, "行军跋涉、昼夜耕作而久战不疲。", "长途奔袭、急行军、农忙抢收"],
  ["身手矫健", "bodyTrait", 0, 0, "步法腾挪轻捷，闪避攀越极稳。", "马战闪避、攀城登梯、山径奔行"],
  ["眼力锐利", "bodyTrait", 0, 0, "百步之外可辨旌旗动向与箭簇落点。", "远射瞄准、哨探瞭望、辨识微瑕"],
  ["水性极佳", "bodyTrait", 0, 0, "入水沉稳自如，逆浪潜行如履平地。", "江河泅渡、水战凿船、滩头救溺"],
  ["耐寒耐暑", "bodyTrait", 0, 0, "严冬风雪与盛夏瘴疠皆能强撑不倒。", "北伐祁山、南征泸水、塞外戍边"],
  ["愈合极快", "bodyTrait", 0, 0, "箭创刀伤与劳损复原快于寻常人。", "久战沙场、带伤突围、苦役求生"],
  ["胆气过人", "bodyTrait", 0, 0, "临阵见千军万马而面不改色。", "单骑冲阵、夜袭劫营、临危守城"],
  ["手稳心细", "bodyTrait", 0, 0, "双手稳如磐石，极细处亦不抖半分。", "穿针刺绣、诊脉施针、雕刻印章"],
  ["铁骨耐痛", "bodyTrait", 0, 0, "身受重创犹能咬牙持兵作战。", "拔矢啖睛、刮骨疗毒、死守孤城"],
  ["步履轻捷", "bodyTrait", 0, 0, "日行百里而足不起泡，山岭如飞。", "急递军报、山道探路、暗度险关"],
  ["饮酒海量", "bodyTrait", 0, 0, "千杯不醉，酒后反增豪气与机警。", "宴席周旋、军中犒赏、诗酒唱和"],
  ["爆发力", "bodyTrait", 0, 0, "起跑、挥刃与纵马跃涧刹那间迸发惊人劲道。", "冲阵抢先、翻墙越濠、短距突刺"],
  ["握力", "bodyTrait", 0, 0, "十指扣合如铁钳，久持重兵或拉弦绝不脱手。", "紧攥缰绳、死握长戟、悬崖攀绳"],
  ["平衡感", "bodyTrait", 0, 0, "舟船颠簸、栈道独木与疾驰鞍上皆稳如平地。", "楼船甲板立身、骑射脱镫、栈道挑担"],
  ["反应速度", "bodyTrait", 0, 0, "箭矢流石临身前便已本能闪避格挡。", "格开冷箭、马上避枪、乱军脱险"],
  ["手指灵活", "bodyTrait", 0, 0, "十指纤巧迅捷，繁复结绳、机括与抚弦一学即会。", "飞梭织锦、调校弩机、急弦弹奏"],
  ["运动模仿", "bodyTrait", 0, 0, "看一遍招式步法与劳作手法便能学得八九不离十。", "演武习阵、观摩名匠、学舞习剑"],
  ["夜视", "bodyTrait", 0, 0, "残月微星之下仍能辨清林间小径与人马轮廓。", "夜袭劫营、夜间巡城、摸黑赶路"],
  ["听觉定位", "bodyTrait", 0, 0, "风吹草动、伏地听蹄即可判别来敌方向与远近。", "夜听马蹄、辨识暗箭、雾江听桨"],
  ["嗅觉辨别", "bodyTrait", 0, 0, "隔着半里便能嗅出药草真伪、酒醋火候与烟火异味。", "识辨毒草、察觉火攻烟气、品酒辨茶"],
  ["味觉辨别", "bodyTrait", 0, 0, "入口一抿便知茶汤泉水、盐卤五味与药汁细微差别。", "辨识井水甘苦、试药尝汤、酿酒调味"],
  ["触觉分辨", "bodyTrait", 0, 0, "指尖轻抚即可分清丝绸经纬、玉石温润与脉象浮沉。", "诊脉辨证、鉴玉摸布、探查器物暗裂"],
  ["色彩辨别", "bodyTrait", 0, 0, "对朱砂石青、染布色差与天色云气极为敏锐。", "织锦配色、丹青调彩、观云辨雨"],
  ["估距", "bodyTrait", 0, 0, "一眼便能估准步数、箭程、河宽与山坡高低。", "百步瞄射、架桥测河、布阵量距"],
  ["耐渴", "bodyTrait", 0, 0, "行经旱原戈壁或围城断水时比常人撑得更久。", "西凉驰援、孤城死守、盛夏长途押粮"],
  ["消化力", "bodyTrait", 0, 0, "糙米野菜、干粮冷水皆能化作筋骨气力而不病。", "军中啃干粮、荒年熬灾、四海奔波"],
  ["晨间精力", "bodyTrait", 0, 0, "鸡鸣即起头脑清明，五更点卯与晨耕效率惊人。", "五更治政、清晨练兵、赶早市挑货"],

  // --- 2. 先天心智与人情禀赋 (mindTrait: 28, minAge 0y) ---
  ["过目不忘", "mindTrait", 0, 0, "简牍书册与人名面孔一阅即铭记于心。", "诵读典籍、军簿核账、默录亡书"],
  ["临危不乱", "mindTrait", 0, 0, "大变骤起时反倒头脑澄明、决断如常。", "空城退敌、城破安民、乱军稳阵"],
  ["识人之明", "mindTrait", 0, 0, "观一言一行便能断其器量与忠奸。", "举贤荐能、辨奸防叛、用人不疑"],
  ["隐忍候时", "mindTrait", 0, 0, "能咽常人难咽之辱，静待天时一击定局。", "韬光养晦、高平陵发难、逆境守拙"],
  ["洞察人心", "mindTrait", 0, 0, "极敏锐地察觉他人言外之意与动摇瞬间。", "离间计策、安抚降卒、市井谈价"],
  ["格局远见", "mindTrait", 0, 0, "能跳出眼前一城一地，推演十年天下大势。", "隆中对策、榻上宏论、乱世避祸"],
  ["算学直觉", "mindTrait", 0, 0, "对钱粮、兵数、日程与里程一算即准。", "核算军粮、商贸记账、测算行期"],
  ["辞令机敏", "mindTrait", 0, 0, "出口成章、随机应变，三言两语折服满座。", "出使结盟、舌战群儒、衙门陈词"],
  ["音律敏锐", "mindTrait", 0, 0, "一弦错音、一阵风声皆逃不过双耳。", "顾曲辨误、军乐定阵、琴箫雅集"],
  ["号召聚众", "mindTrait", 0, 0, "自带令人信服的气度，一呼而群起相从。", "聚义起兵、乱世安民、行帮领头"],
  ["仁厚共情", "mindTrait", 0, 0, "发自肺腑体恤苍生疾苦，极易得民心。", "携民渡江、施粥赈灾、乡里调解"],
  ["机变百出", "mindTrait", 0, 0, "绝境之中总能另辟蹊径，化险为夷。", "借箭草船、智激强敌、急智脱身"],
  ["方向感强", "mindTrait", 0, 0, "深山迷雾与荒原夜路从不失方向。", "引军抄近、驿道夜行、商队向导"],
  ["坚忍不拔", "mindTrait", 0, 0, "认准一件事纵经九挫仍咬牙前行。", "九伐中原、乱世守家、十年寒窗"],
  ["审美出众", "mindTrait", 0, 0, "一眼便辨器物、书画与衣饰的高下雅俗。", "织锦配色、书画品鉴、营造雅舍"],
  ["察言辩伪", "mindTrait", 0, 0, "极善拆穿假情报、伪书信与虚张声势。", "识破诈降、审案断狱、辨伪防骗"],
  ["逻辑推理", "mindTrait", 0, 0, "抽丝剥茧、由果溯因，从零碎线索推出严密结论。", "断案追凶、破译军情、推演敌谋"],
  ["空间推理", "mindTrait", 0, 0, "脑中可凭空勾勒山川起伏、城防立体与机括咬合。", "沙盘推演、设计榫卯、勘测水道"],
  ["创意联想", "mindTrait", 0, 0, "善将风马牛不相及的旧法融合成出人意表的新巧思。", "改良农器、自创奇阵、别出新裁"],
  ["专注力", "mindTrait", 0, 0, "外间喧嚣炮火皆不能分心，一门心思直抵精微。", "伏案注经、潜心雕玉、对弈忘时"],
  ["面孔记忆", "mindTrait", 0, 0, "哪怕十年前擦肩而过的市井生面孔亦能一眼认出。", "盘查细作、认出故交、郡县核户"],
  ["时间感", "mindTrait", 0, 0, "不凭漏刻日晷亦能精准把握更漏时辰与潮汐火候。", "掐准夜袭时刻、掌控烧窑火候、依时赴约"],
  ["语言习得", "mindTrait", 0, 0, "南腔北调、胡语夷言听上几日便能通晓大意。", "南中通译、边市互市、游历十三州"],
  ["口音模仿", "mindTrait", 0, 0, "张口即可学出荆楚吴越或关西乡音，难辨真假。", "扮作商旅打探、说书扮角、暗入敌营"],
  ["耐心", "mindTrait", 0, 0, "经年累月打磨枯燥细活而心平气静、毫不躁进。", "校勘万卷竹简、岁修堤堰、慢火髹漆"],
  ["幽默感", "mindTrait", 0, 0, "三言两语化解僵局，苦中作乐令满营笑声顿起。", "帐中宽慰将士、酒肆解围、乡邻说笑"],
  ["说服力", "mindTrait", 0, 0, "析理切中利害又动之以情，极易令对手改弦易辙。", "劝降城池、促成盟约、说动乡绅出粮"],
  ["感染力", "mindTrait", 0, 0, "言谈举止自带炽热情绪，能瞬间点燃满场士气。", "阵前誓师、高歌壮行、茶棚讲古动人"],

  // --- 3. 武艺与战阵技艺 (martialSkill: 10 + strategySkill: 12 = 22) ---
  ["枪矛精绝", "martialSkill", 14, 0, "一杆长枪丈八蛇矛使得滴水不漏、直取中军。", "冲阵破敌、长坂突围、马上单挑"],
  ["刀戟无双", "martialSkill", 14, 0, "大刀画戟挥洒如风，斩将夺旗势不可挡。", "温酒斩将、虎牢独战、水陆镇守"],
  ["骑射神技", "martialSkill", 13, 0, "疾驰马上百步穿杨，辕门射戟毫厘不差。", "铁骑袭扰、定军神射、草原围猎"],
  ["剑术高妙", "martialSkill", 13, 0, "青釭雌雄、倚天古锭，贴身搏杀游刃有余。", "贴身护主、侠客防身、帐前比剑"],
  ["水战统御", "martialSkill", 15, 0, "深谙江流潮汐、艨艟斗舰与风向变幻。", "赤壁水战、白衣渡江、楼船东下"],
  ["步战搏杀", "martialSkill", 14, 0, "短兵相接、攻城巷战中以一当十。", "宛城死战、夜劫敌营、守关肉搏"],
  ["弓弩善射", "martialSkill", 12, 0, "善用连弩强弓，依托险隘压制千军。", "城楼守御、密林伏击、山中狩猎"],
  ["骑术驯马", "martialSkill", 12, 0, "无论西凉铁骑还是劣马，一跨鞍便帖服如飞。", "西凉铁骑、千里急报、牧场驯驹"],
  ["角抵摔跤", "martialSkill", 12, 0, "赤手近身缠斗、借力摔跌，军中角抵鲜有敌手。", "徒手夺刃、营中角力、近身擒敌"],
  ["暗器投掷", "martialSkill", 12, 0, "飞刀短戟出手如电，数十步内例无虚发。", "飞刀擒将、短矛投射、险境自保"],

  ["军阵调度", "strategySkill", 16, 0, "排兵布阵、奇正相生，八阵图与连营皆熟稔于胸。", "统兵对垒、奇兵设伏、稳固防线"],
  ["火攻妙算", "strategySkill", 16, 0, "善借干风、枯草与水道布设连天烈焰。", "火烧博望、赤壁东风、火烧连营"],
  ["筑城守御", "strategySkill", 15, 0, "善依山川地势修筑营垒，以少敌众坚不可摧。", "陈仓死守、汉中布防、修筑坞堡"],
  ["奇兵突袭", "strategySkill", 15, 0, "敢走无人敢走之险道，出其不意直捣腹心。", "白狼山奔袭、暗度阴平、八百破十万"],
  ["奇谋断势", "strategySkill", 16, 0, "善从乱局中一眼切中要害，定出奇制胜之策。", "十胜十败、连环巧计、奇袭定局"],
  ["治政安民", "strategySkill", 16, 0, "理赋税、定户籍、安流民，让一方郡县重焕生机。", "镇守后方、休养生息、州郡长官"],
  ["粮道统筹", "strategySkill", 15, 0, "算尽千军日耗与车船转运，稳住大军命脉。", "千里督粮、木牛流马、仓廪核算"],
  ["屯田垦殖", "strategySkill", 14, 0, "组织军民开荒修渠，让战乱焦土重出麦浪。", "许下屯田、汉中耕战、乡里兴农"],
  ["纵横游说", "strategySkill", 16, 0, "凭三寸不烂之舌促成盟约、瓦解强敌。", "联吴抗曹、劝降郡县、合纵连横"],
  ["刑律断狱", "strategySkill", 16, 0, "熟谙汉律典章，明辨是非曲直、赏罚严明。", "修律定法、法治蜀川、郡县断案"],
  ["观星历法", "strategySkill", 15, 0, "仰观星象分野与四时气候，洞悉天时节令。", "夜观天象、借风测候、农时历算"],
  ["斥候潜踪", "strategySkill", 13, 0, "潜行侦察、反制伏兵、辨识踪迹，常探得敌军虚实。", "刺探军情、夜潜敌营、查明埋伏"],

  // --- 4. 经史文雅与乐舞书画 (artSkill: 12, minAge 10-14y) ---
  ["经学渊博", "artSkill", 14, 0, "通晓诗书礼易春秋，深受海内士林敬仰。", "太学讲学、注经著书、乡塾授徒"],
  ["诗赋文采", "artSkill", 13, 0, "横槊赋诗、七步成章，建安风骨跃然简上。", "建安诗赋、登楼作赋、洛神绝唱"],
  ["书法", "artSkill", 11, 0, "篆隶楷草笔势雄逸，石碑简牍皆见风骨。", "熹平石经、楷书范帖、诏书题匾"],
  ["丹青绘画", "artSkill", 11, 0, "设色勾线形神兼备，山水人物与山川舆图皆精。", "绘西川地形图、人物肖像、屏风壁画"],
  ["抚琴雅乐", "artSkill", 11, 0, "焦尾瑶琴一曲动人，悲欢离合尽在弦上。", "胡笳十八拍、城楼抚琴、江畔雅集"],
  ["清商歌咏", "artSkill", 10, 0, "嗓音清越婉转，善唱汉魏乐府与相和清商古调。", "宴席清唱、江舟渔歌、乐府传唱"],
  ["舞艺乐舞", "artSkill", 10, 0, "长袖盘鼓翩若惊鸿，剑舞雅乐皆富神韵。", "凤仪亭起舞、铜雀乐舞、剑器浑脱"],
  ["围棋博弈", "artSkill", 12, 0, "黑白十九路间算尽劫争大势，胜负静于胸中。", "刮骨弈棋、帐中对弈、江东名手"],
  ["文章著述", "artSkill", 14, 0, "长于檄文表章、史论政议，一纸能抵十万雄兵。", "讨曹檄文、出师表章、史书编纂"],
  ["抄书校勘", "artSkill", 13, 0, "抄写竹简帛纸工整无误，善校脱漏错字。", "石经校勘、官府文书、藏书整理"],
  ["方言通译", "artSkill", 12, 0, "熟谙十三州方言及羌胡南蛮土语，善充通译。", "使节传译、边关互市、安抚南中"],
  ["造纸装裱", "artSkill", 13, 0, "精于蔡侯麻纸抄造与帛画卷轴装裱修复。", "抄造麻纸、装裱书画、修补古籍"],

  // --- 5. 汉末三国百业技艺 (craftSkill: 34, minAge 10-14y) ---
  ["岐黄医术", "craftSkill", 14, 0, "精通本草脉理与金疮外科，乱世悬壶济世。", "麻沸散疗伤、瘟疫开方、乡间行医"],
  ["机关木作", "craftSkill", 13, 0, "精于榫卯机括，能造连弩、水车与运粮巧器。", "木牛流马、指南车、龙骨翻车"],
  ["造船修舰", "craftSkill", 14, 0, "通晓龙骨水密之法，可造斗舰楼船与江岸渡舟。", "江东水师船厂、荆州楼船、乡渡木舟"],
  ["锻铁铸兵", "craftSkill", 13, 0, "掌炭火淬炼之术，百炼钢刀与农具皆出其手。", "蒲元淬刀、军械铸造、打制犁铧"],
  ["相马识驹", "craftSkill", 12, 0, "一眼便辨千里良驹与军马脚力疾苦。", "军营选马、西凉马市、驿站护马"],
  ["农桑精作", "craftSkill", 10, 0, "深谙节气土壤、选种育秧与养蚕缫丝。", "精耕细作、灾年保收、养蚕治丝"],
  ["织锦刺绣", "craftSkill", 10, 0, "经纬飞梭间织就蜀锦吴绫与精巧纹样。", "成都锦官城、江南织坊、闺阁针黹"],
  ["制陶烧窑", "craftSkill", 11, 0, "善调陶泥火候，烧出青瓷瓦当与日用器皿。", "江东越窑、城垣制瓦、乡窑烧瓮"],
  ["商贾算账", "craftSkill", 13, 0, "精通市价行情、借贷周转与南北货路。", "盐铁转运、丝路行商、铺面掌柜"],
  ["酿酒烹调", "craftSkill", 11, 0, "善酿清酒浊醪与炙肉脍鱼，香飘十里。", "青梅煮酒、军营炊事、市集酒肆"],
  ["采药辨草", "craftSkill", 10, 0, "入深山识百草药性与毒物，解毒止血极验。", "巴蜀采药、南中解瘴、乡间草医"],
  ["水利修堰", "craftSkill", 14, 0, "善测水势修筑陂塘沟渠，旱涝保收。", "都江堰岁修、芍陂灌溉、疏通运河"],
  ["行舟驾船", "craftSkill", 11, 0, "熟知暗礁急流与顺逆风帆，险滩稳渡。", "三峡行舟、江夏夜渡、运粮漕船"],
  ["行旅认路", "craftSkill", 11, 0, "记住天下驿道、山隘渡口与暗哨避路。", "栈道向导、乱世逃难、急信传驿"],
  ["渔猎生计", "craftSkill", 10, 0, "懂设网垂钓与山林设陷，荒年亦能糊口。", "江畔捕鱼、深山狩猎、山野设伏"],
  ["说书讲古", "craftSkill", 12, 0, "声音抑扬顿挫，能把战事轶闻讲得满座屏息。", "茶棚说史、村口闲话、军中鼓气"],
  ["煮盐制卤", "craftSkill", 12, 0, "懂凿盐井与煎海成盐，握乱世紧要生计。", "巴蜀盐井、齐鲁海盐、盐道转运"],
  ["修补器物", "craftSkill", 10, 0, "无论破锅烂履还是断轴农具，到手里便能续用。", "乡间杂匠、军中修车、织席补履"],
  ["木石营造", "craftSkill", 13, 0, "懂斗拱梁架与夯土筑石，可起楼台亭阁与城垣。", "建铜雀台、修栈道桥梁、盖瓦房坞堡"],
  ["玉石雕刻", "craftSkill", 12, 0, "操砣琢玉刻印，刀锋所至纹理细腻温润。", "雕琢玉玺印章、玉佩礼器、石碑刻字"],
  ["漆器髹饰", "craftSkill", 12, 0, "熟谙生漆调朱黑彩绘与阴干打磨，器成光鉴照人。", "汉漆耳杯、朱漆盾牌、贵胄奁盒"],
  ["制革制甲", "craftSkill", 12, 0, "善鞣牛皮犀革与编缀铁札，造出轻韧护甲鞍具。", "编缀明光铠、缝制皮甲、打造马鞍"],
  ["纺纱织布", "craftSkill", 10, 0, "纺车机杼起落均匀，麻布葛布密实耐穿。", "军衣布料、乡间织布、桑麻生计"],
  ["印染配色", "craftSkill", 11, 0, "善用蓝草茜草紫草调色固染，旗帜锦帛历久不褪。", "染制三军旌旗、青蓝布匹、蜀锦套染"],
  ["竹藤编织", "craftSkill", 10, 0, "剖篾编藤灵巧结实，从粮筐草席到藤盾皆精。", "织席贩履、编粮筐竹筏、南中藤甲"],
  ["畜牧放养", "craftSkill", 10, 0, "深谙牛羊猪马习性与草场轮牧，牲畜膘肥体壮。", "西凉牧马、乡里养耕牛、军营饲牲"],
  ["食物腌储", "craftSkill", 10, 0, "善制肉脯咸菜与干粮窖藏，大军行粮经月不坏。", "备制军中肉脯、地窖储粮、度荒腌菜"],
  ["发酵酿醋", "craftSkill", 11, 0, "精控酒曲米醋与豆豉酱醪，酸香醇厚远近闻名。", "酿制米醋、晒制豆豉、酒坊制曲"],
  ["野外求生", "craftSkill", 11, 0, "荒山大泽中善取火寻水、辨毒避兽与结棚过夜。", "乱世逃荒、绝境脱险、阴平潜行"],
  ["医护接生", "craftSkill", 14, 0, "沉稳熟稔妇幼接生、包扎护伤与疫后照料。", "乡间稳婆、军营包扎伤卒、产后调理"],
  ["乡塾蒙教", "craftSkill", 14, 0, "善循循善诱讲授识字明理，顽童亦能静心向学。", "村塾开蒙、世家坐馆、讲习礼法"],
  ["货殖鉴宝", "craftSkill", 13, 0, "一眼辨清金银成色、铜钱真伪与古玩玉器良窳。", "市集验钱、鉴赏古器、丝路估货"],
  ["纠纷调解", "craftSkill", 14, 0, "处事公允善解怨结，田界家产与邻里争执一言平息。", "乡里三老、平息宗族争水、调处商讼"],
  ["茶艺煎茗", "craftSkill", 11, 0, "精于采青制饼与炙茶煎煮，清苦回甘令雅士倾心。", "巴蜀煮茗、江南茶肆、清谈煎茶"],

  // --- 6. 「生得太早」后世奇才彩蛋 (early: 12, minAge 14-16y, 古近代科技跃迁) ---
  ["活字印刷", "early", 14, 1041, "天生便琢磨出以泥木刻单字、随拼随印的巧思。", "北宋毕昇方才发明，生于汉末无处施展"],
  ["火药配制", "early", 15, 904, "对硝石硫磺木炭的配比有着惊人的直觉与想象。", "唐末宋初方入军用，汉末尚只作炼丹方术"],
  ["航海罗盘", "early", 14, 1088, "直觉般懂得将磁石针化作远洋辨向之器。", "北宋方用于航海，汉末司南尚未成此制"],
  ["远洋巨舰", "early", 15, 1405, "脑中常浮现跨海万里、多桅水密的宝船构型。", "千年后大航海时代方能落地的造船天才"],
  ["微积算学", "early", 16, 1665, "能凭空以无穷分割之念推演曲线面积与瞬时之变。", "千余年后牛顿莱布尼茨方成体系，汉末仅止于割圆术"],
  ["机械钟表", "early", 14, 1300, "对擒纵齿轮与精密计时结构有着匪夷所思的悟性。", "远超汉末铜壶滴漏的精密机械天赋"],
  ["望远镜光学", "early", 15, 1608, "对着磨制水晶琉璃镜片竟推想出凹凸相合窥望千里之理。", "十七世纪方才问世，汉末尚无精磨光学镜组"],
  ["经纬海图", "early", 15, 1761, "心中自成以星高与精密计时测定大地经纬坐标的法度。", "十八世纪航海钟普及后方成实学，汉末仅止于计里画方"],
  ["蒸汽机操控", "early", 16, 1780, "见沸水冲掀锅盖便生出以汽缸活塞驱动车船的奇想。", "十八世纪工业革命方落地，汉末无冶金气密条件"],
  ["电报通信", "early", 15, 1838, "总揣摩以金属长线传通瞬息讯号、替代八百里加急驿马。", "十九世纪方得实现，汉末尚只凭烽燧驿骑"],
  ["摄影成像", "early", 15, 1839, "窥见小孔成像便幻想以药膜留住光影真容，胜过丹青描摹。", "十九世纪银版摄影方问世，汉末仅停于墨子小孔之说"],
  ["无菌外科", "early", 16, 1865, "直觉认定刀刃沸煮、净水洗创可避金疮溃烂化脓。", "十九世纪消毒外科学方立，汉末虽有刮骨仍不知微生物"],
];

export const TALENTS = RAW_TALENTS.map(([name, category, minAgeYears, sinceYear, description, examples], i) => {
  const multiplier = makeCoprimeMultiplier(7001 + i * 857, 0xbb67ae85);
  const offset = BigInt(Math.floor(randomFor(7001 + i * 857, 0x510e527f)() * TOTAL_POPULATION));
  return {
    id: i,
    name,
    category,
    minAge: minAgeYears * 12,
    sinceYear,
    early: category === "early",
    description,
    examples,
    multiplier,
    offset,
    inverse: inverseModTotal(multiplier),
  };
});

export const TALENT_BY_NAME = new Map(TALENTS.map((t) => [t.name, t]));
export const BODY_TALENT_IDS = new Set(TALENTS.filter((t) => t.category === "bodyTrait" || t.category === "martialSkill").map((t) => t.id));
export const MIND_TALENT_IDS = new Set(TALENTS.filter((t) => t.category === "mindTrait" || t.category === "strategySkill" || t.category === "artSkill").map((t) => t.id));
export const MARTIAL_TALENT_IDS = new Set(
  TALENTS.filter(
    (t) =>
      t.category === "martialSkill" ||
      ["臂力惊人", "身手矫健", "眼力锐利", "胆气过人", "铁骨耐痛", "爆发力", "握力", "反应速度"].includes(t.name)
  ).map((t) => t.id)
);
export const EARLY_TALENTS = TALENTS.filter((t) => t.early);
export const REGULAR_TALENTS = TALENTS.filter((t) => !t.early);

// Pack definitions strictly scoped to Romance of the Three Kingdoms.
export const SANGUO_PACKS = [
  {
    id: "sg_all",
    title: "群雄卷",
    name: "全三国苍生",
    code: "SG1",
    edition: "cn",
    subtitle: "五千万生灵 · 十三州全回目",
    filterFaction: null,
    provinces: null,
  },
  {
    id: "sg_shu",
    title: "蜀汉卷",
    name: "蜀汉荆益",
    code: "SG2",
    edition: "history",
    subtitle: "桃园隆中 · 巴蜀荆襄人物",
    filterFaction: "shu",
    provinces: ["益州", "荆州", "南中", "幽州"],
  },
  {
    id: "sg_wei",
    title: "曹魏卷",
    name: "曹魏中原",
    code: "SG3",
    edition: "fantasy",
    subtitle: "建安风骨 · 中原河北西凉人物",
    filterFaction: "wei",
    provinces: ["司隶", "豫州", "冀州", "兖州", "徐州", "青州", "凉州", "并州", "幽州", "塞北"],
  },
  {
    id: "sg_wu",
    title: "东吴卷",
    name: "东吴江东",
    code: "SG4",
    edition: "foreign",
    subtitle: "赤壁江风 · 江东荆南水乡人物",
    filterFaction: "wu",
    provinces: ["扬州", "荆州", "交州"],
  },
];

export const SHOP_PRODUCTS = [
  {
    id: "shop_chibi",
    name: "赤壁风云包",
    cover: "赤壁烽烟",
    desc: "限定建安十三至十五年 · 演义赤壁切片高概率",
    price: 40,
    packId: "sg_all",
    yearRange: [207, 210],
    rareOnly: false,
    famousBoost: 2.5,
  },
  {
    id: "shop_taoyuan",
    name: "黄巾初起包",
    cover: "桃园烽火",
    desc: "限定中平元年至兴平二年 · 汉末初乱切片",
    price: 40,
    packId: "sg_all",
    yearRange: [184, 195],
    rareOnly: false,
    famousBoost: 2.5,
  },
  {
    id: "shop_wuzhang",
    name: "北伐秋风包",
    cover: "五丈星夜",
    desc: "限定建兴五年至景耀六年 · 三国后期名局切片",
    price: 40,
    packId: "sg_all",
    yearRange: [227, 263],
    rareOnly: false,
    famousBoost: 2.5,
  },
  {
    id: "shop_heroes",
    name: "演义点将包",
    cover: "群英列传",
    desc: "必出演义登场人物切片 · SR 起（高概率 SSR / UR）",
    price: 160,
    packId: "sg_all",
    rareOnly: true,
    famousOnly: true,
  },
  {
    id: "shop_yangzhou", name: "扬州包", cover: "江淮人物", packId: "sg_all",
    desc: "只收录籍贯为扬州的人物", price: 40, region: "扬州",
  },
  {
    id: "shop_literati", name: "文人包", cover: "建安文章", packId: "sg_all",
    desc: "只收录诗赋、文章作者的人生切片", price: 120,
    professionNames: ["蔡邕", "曹植", "王粲", "陈琳", "孔融", "曹丕", "徐干", "阮瑀", "应玚", "刘桢"],
  },
];
