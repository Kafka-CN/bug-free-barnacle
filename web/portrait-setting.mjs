// Three Kingdoms portrait setting & visual archetype mapper.
// Directly reflects each slice's age, gender, province, faction, occupation, and plot scene.

const sceneNames = {
  fields: "汉末田埂",
  courtyard: "村舍庭院",
  study: "乡塾书斋",
  kitchen: "灶间酒肆",
  market: "郡城街市",
  orchard: "岭南果林",
  dock: "江岸渡口",
  coast: "东海渔岸",
  steppe: "塞北草原",
  "han-gate": "汉关城楼",
  camp: "军营帅帐",
  "river-fort": "江岸水寨",
  mountain: "巴蜀山径",
  court: "宫苑官衙",
};

const sgHeroProfiles = {
  "诸葛亮": { scene: "camp", outfit: "robe", hair: "kerchief", prop: "fan", beard: "goatee", palette: "moonwhite" },
  "曹操": { scene: "court", outfit: "robe", hair: "imperial-crown", prop: "sword", beard: "full", palette: "obsidian" },
  "关羽": { scene: "han-gate", outfit: "armor", hair: "green-wrap", prop: "glaive", beard: "long", palette: "pine", redFace: true },
  "周瑜": { scene: "river-fort", outfit: "armor", hair: "coronet", prop: "sword", beard: "none", palette: "crimson" },
  "张飞": { scene: "han-gate", outfit: "armor", hair: "war-helm", prop: "spear", beard: "full", palette: "obsidian" },
  "刘备": { scene: "court", outfit: "robe", hair: "imperial-crown", prop: "sword", beard: "goatee", palette: "ochre" },
  "孙权": { scene: "river-fort", outfit: "robe", hair: "coronet", prop: "sword", beard: "goatee", palette: "plum" },
  "赵云": { scene: "camp", outfit: "armor", hair: "war-helm", prop: "spear", beard: "none", palette: "silver" },
  "吕布": { scene: "han-gate", outfit: "armor", hair: "feather-crown", prop: "glaive", beard: "none", palette: "crimson" },
  "司马懿": { scene: "camp", outfit: "robe", hair: "coronet", prop: "scroll", beard: "goatee", palette: "indigo" },
};

const wordSet = (text) => new Set(text.split(/\s+/));

const sgLadies = wordSet(
  "貂蝉 大乔 小乔 孙尚香 孙夫人 甄姬 甄氏 甄夫人 蔡文姬 蔡琰 黄月英 黄氏 祝融 祝融夫人 辛宪英 " +
  "伏后 伏皇后 吴国太 吴太夫人 糜夫人 甘夫人 王异 邹氏 何太后 何后 董太后 唐妃 张春华 步练师 " +
  "孙鲁班 孙鲁育 夏侯氏 夏侯令女 樊氏 马云騄 卞氏 郭贵妃 郭夫人 潘夫人 严氏 蔡夫人 吴氏 董贵人 " +
  "曹贵人 王美人 张皇后 张后 毛后 全后 朱太后 崔夫人 徐夫人 王夫人 孙氏 舞阳君 云英 李春香"
);
const sgWarriorLadies = wordSet("孙尚香 孙夫人 祝融 祝融夫人 马云騄");
const sgStrategists = wordSet(
  "郭嘉 荀彧 荀攸 贾诩 程昱 陈宫 庞统 法正 徐庶 马谡 马良 蒋琬 费祎 董允 鲁肃 陆逊 陆绩 陆抗 " +
  "张昭 张纮 张松 诸葛瑾 诸葛恪 诸葛瞻 步骘 顾雍 羊祜 杜预 田丰 沮授 许攸 陈群 杨修 孔融 蔡邕 " +
  "王允 董承 曹植 黄权 司马师 司马昭 华佗 左慈 于吉 张角 张宝 张梁 张鲁 张让 司马徽 水镜 管辂 祢衡"
);
const sgGenerals = wordSet(
  "张辽 张郃 张绣 张任 张苞 夏侯惇 夏侯渊 夏侯霸 曹仁 曹洪 曹昂 曹休 曹彰 曹真 典韦 许褚 徐晃 " +
  "于禁 乐进 李典 李严 庞德 庞会 邓艾 钟会 锺会 郝昭 毌丘俭 诸葛诞 文钦 文鸯 黄忠 马超 魏延 姜维 " +
  "严颜 关平 关兴 廖化 王平 王濬 甘宁 太史慈 周泰 黄盖 程普 韩当 吕蒙 凌统 丁奉 徐盛 孙策 朱然 " +
  "潘璋 颜良 文丑 高顺 华雄 文聘 纪灵 孟获 孟达 李傕 郭汜 韩遂 何进"
);
const sgEmperors = wordSet("刘宏 刘辩 刘协 刘禅 曹丕 曹睿 曹叡 曹髦 孙皓 司马炎");
const sgLords = wordSet("董卓 袁绍 袁术 刘焉 刘虞 刘表 刘璋 刘琦 刘琮 刘谌 曹爽 孙坚 马腾 公孙瓒 陶谦");
const sgSteppe = wordSet("轲比能 蹋顿");
const sgMystics = wordSet("华佗 左慈 于吉 张角 张宝 张梁 张鲁 南华老仙 司马徽 水镜 管辂");
const sgWuRiver = wordSet(
  "孙策 孙坚 孙皓 周泰 甘宁 太史慈 黄盖 程普 韩当 吕蒙 凌统 丁奉 徐盛 朱然 潘璋 鲁肃 陆逊 陆绩 " +
  "陆抗 张昭 张纮 诸葛瑾 诸葛恪 步骘 顾雍 大乔 小乔 吴国太 吴太夫人 步练师 孙鲁班 孙鲁育"
);
const sgSpears = wordSet("马超 姜维 张苞 文鸯 太史慈 公孙瓒 文钦 夏侯霸 孙策 凌统");
const sgGlaives = wordSet("张辽 关平 关兴 夏侯惇 颜良 文丑 庞德 华雄 纪灵 严颜 典韦 许褚 徐晃 魏延 周泰 甘宁 孟获");
const sgBanners = wordSet("邓艾 钟会 锺会 曹仁 曹真 吕蒙 陆逊 陆抗 羊祜 杜预 郝昭 司马师 司马昭");
const sgFemaleNameRe = /(氏|夫人|太后|皇后|贵妃|贵人|美人|昭仪|婕妤|公主|令女|小姐|母|婆|妾)$|[后妃娘姬娥蝉]$/;

function hashId(text) {
  let value = 2166136261;
  for (const char of String(text ?? "")) value = Math.imul(value ^ char.codePointAt(0), 16777619);
  return value >>> 0;
}

function resolveAgeStage(card) {
  if (typeof card.age === "number" && Number.isFinite(card.age) && card.age >= 0) {
    if (card.age < 13) return "child";
    if (card.age < 22) return "young";
    if (card.age >= 58) return "elder";
    return "adult";
  }
  return "adult";
}

function sceneFromProvinceAndRole(card, role, h) {
  if (card.sceneOverride && sceneNames[card.sceneOverride]) return card.sceneOverride;
  if (/酒肆|厨娘|酿酒|茶棚|茶肆/.test(role)) return "kitchen";
  if (/蒙师|书院|太学|抄书/.test(role)) return "study";
  if (/渡口|船夫|艄公|舵手|纤夫|水师|造船/.test(role)) return "river-fort";
  if (/海滨|渔民|采珠/.test(role)) return "coast";
  if (/商贩|货郎|掌柜|布贩|市井|账房|说书/.test(role)) return "market";
  if (/戍卒|兵卒|卒伍|义兵|斥候|铁匠|马厩|弓手/.test(role)) return h % 2 ? "camp" : "han-gate";
  if (/农|佃|麦|稻|桑|牧童|拾穗|养蚕|磨坊/.test(role)) return "fields";
  if (/牧马|牧羊|牧民|驼夫|塞北/.test(role + (card.province || ""))) return "steppe";
  if (/采药|山民|山路|栈道|猎手|猎户|南中/.test(role + (card.province || ""))) return "mountain";
  if (card.province === "扬州" || card.province === "荆州") return "river-fort";
  if (card.province === "益州" || card.province === "南中") return "mountain";
  if (card.province === "凉州" || card.province === "塞北") return "steppe";
  if (card.province === "青州") return "coast";
  if (card.province === "交州") return "orchard";
  return ["han-gate", "fields", "courtyard", "camp"][h % 4];
}

export function describePortrait(card) {
  const role = card.role ?? card.identity ?? "";
  const isHero = Boolean(card.isHero || card.source === "literary");
  const h = hashId(card.heroId || card.personId || card.id || card.name);
  const age = resolveAgeStage(card);
  const isFemale = Boolean(card.female || card.gender === "女" || sgLadies.has(card.name) || sgFemaleNameRe.test(card.name));

  let scene = sceneFromProvinceAndRole(card, role, h);
  let outfit = isFemale ? "han-lady" : "robe";
  let hair = isFemale ? "bun" : "knot";
  let prop = "none";
  let beard = "none";
  let palette = null;
  let redFace = false;
  let gender = isFemale ? "female" : "male";

  // 1. Hand-tuned UR hero profiles (still dynamically reflecting slice age & sceneOverride!)
  const hero = isHero ? sgHeroProfiles[card.name] : null;
  if (hero) {
    scene = card.sceneOverride && sceneNames[card.sceneOverride] ? card.sceneOverride : hero.scene;
    outfit = hero.outfit;
    hair = hero.hair;
    prop = hero.prop;
    palette = hero.palette ?? null;
    redFace = Boolean(hero.redFace);
    // Young slices (e.g. 20yo Zhuge Liang / 18yo Sun Quan) wear lighter garb / no heavy beard!
    if (age === "young" || age === "child") {
      beard = "none";
      if (card.name === "刘备" && role.includes("织席")) { outfit = "robe"; hair = "knot"; prop = "parcel"; }
      if (card.name === "曹操" && role.includes("北部尉")) { hair = "coronet"; }
    } else {
      beard = hero.beard;
    }
  } else if (!isHero) {
    // 2. Ordinary Late Han / Three Kingdoms mortal (50,000,000 pool)
    if (card.province === "塞北") {
      outfit = "rider";
      hair = "wrap";
      prop = isFemale ? "none" : (h % 2 ? "spear" : "none");
      beard = !isFemale && age !== "child" && age !== "young" ? "full" : "none";
    } else if (isFemale) {
      outfit = "han-lady";
      hair = age === "child" ? "braid" : "bun";
      if (/织|绣|纺/.test(role)) prop = "parcel";
      else if (/医|药/.test(role)) prop = "case";
      else if (/琴|乐/.test(role)) prop = "lute";
      else if (/厨|酒/.test(role)) prop = "ladle";
      else if (/农|采茶|渔/.test(role)) prop = "hoe";
    } else {
      if (/卒|兵|弓手|斥候|义兵/.test(role)) {
        outfit = "armor";
        hair = "war-helm";
        prop = h % 2 ? "spear" : "sword";
      } else {
        outfit = "robe";
        hair = /蒙师|书院|抄书|小吏|账房/.test(role) ? "kerchief" : "knot";
        if (/农|佃|麦|稻|垦|牧|采/.test(role)) prop = "hoe";
        else if (/船|艄|舵|纤|渔/.test(role)) prop = "pole";
        else if (/抄书|蒙师|账房|小吏|太学|记账/.test(role)) prop = "scroll";
        else if (/铁匠|木匠|窑|修补|造船|漆/.test(role)) prop = "tool";
        else if (/商|货郎|掌柜|布贩|运粮|民夫|织席/.test(role)) prop = "parcel";
        else if (/医|药/.test(role)) prop = "case";
        else if (/厨|酒|茶/.test(role)) prop = "ladle";
        else if (/猎/.test(role)) prop = "spear";
      }
      if (age === "elder") beard = "long";
      else if (age === "adult" && (h >>> 4) % 3 === 0) beard = "goatee";
    }
  } else if (sgSteppe.has(card.name) || card.province === "塞北") {
    scene = "steppe";
    outfit = "rider";
    hair = "wrap";
    prop = "spear";
    beard = age === "young" ? "none" : "full";
  } else if (isFemale) {
    outfit = "han-lady";
    hair = "bun";
    beard = "none";
    if (sgWarriorLadies.has(card.name)) {
      prop = "sword";
      scene = sgWuRiver.has(card.name) ? "river-fort" : "camp";
    } else if (card.name === "蔡琰" || card.name === "蔡文姬" || card.name === "貂蝉") {
      prop = "lute";
    } else if (card.name === "黄氏" || card.name === "黄月英" || card.name === "辛宪英") {
      prop = "scroll";
    } else {
      prop = ["fan", "lute", "scroll", "none"][(h >>> 5) % 4];
    }
  } else if (sgEmperors.has(card.name)) {
    scene = card.sceneOverride || (sgWuRiver.has(card.name) ? "river-fort" : "court");
    outfit = "robe";
    hair = "imperial-crown";
    prop = (h & 4) ? "sword" : "scroll";
    beard = age === "child" || age === "young" ? "none" : "goatee";
    palette = (h & 8) ? "ochre" : "obsidian";
  } else if (sgLords.has(card.name)) {
    scene = card.sceneOverride || (sgWuRiver.has(card.name) ? "river-fort" : ["court", "han-gate", "camp"][(h >>> 2) % 3]);
    outfit = card.name === "孙坚" || card.name === "公孙瓒" || card.name === "马腾" ? "armor" : "robe";
    hair = outfit === "armor" ? "war-helm" : ((h & 2) ? "imperial-crown" : "coronet");
    prop = outfit === "armor" ? (sgSpears.has(card.name) ? "spear" : "sword") : ((h & 4) ? "sword" : "scroll");
    beard = age === "young" ? "none" : (age === "elder" ? "long" : "full");
  } else if (sgStrategists.has(card.name)) {
    scene = card.sceneOverride || (sgMystics.has(card.name) ? "mountain" : sgWuRiver.has(card.name) ? "river-fort" : ["camp", "court", "han-gate"][(h >>> 2) % 3]);
    outfit = card.name === "陆逊" || card.name === "羊祜" || card.name === "杜预" ? "armor" : "robe";
    hair = outfit === "armor" ? "coronet" : ((h & 4) || sgMystics.has(card.name) ? "kerchief" : "coronet");
    if (sgMystics.has(card.name)) prop = (h & 2) ? "staff" : "scroll";
    else if (sgBanners.has(card.name)) prop = "banner";
    else prop = (h & 2) ? "scroll" : "fan";
    beard = age === "young" ? "none" : (age === "elder" ? "long" : ["goatee", "long", "none"][(h >>> 5) % 3]);
  } else if (sgGenerals.has(card.name)) {
    scene = card.sceneOverride || (sgWuRiver.has(card.name) ? "river-fort" : ["han-gate", "camp"][(h >>> 2) % 2]);
    outfit = "armor";
    hair = age === "young" ? "coronet" : ((h & 4) ? "war-helm" : "coronet");
    if (sgSpears.has(card.name)) prop = "spear";
    else if (sgGlaives.has(card.name)) prop = "glaive";
    else if (sgBanners.has(card.name)) prop = "banner";
    else prop = ["spear", "glaive", "sword", "banner"][(h >>> 5) % 4];
    beard = age === "young" ? "none" : (age === "elder" ? "long" : ["full", "goatee", "none"][(h >>> 7) % 3]);
  } else if (/僧|禅师|和尚|普净/.test(card.name + role)) {
    scene = "mountain"; outfit = "robe"; hair = "shaved"; prop = "staff"; beard = "none";
  } else if (/道人|道士|仙|真人|法师/.test(card.name + role)) {
    scene = "mountain"; outfit = "robe"; hair = "kerchief"; prop = "staff"; beard = "long";
  } else {
    // 1,046 SR Romance officers & officials
    const bucket = h % 20;
    if (bucket <= 10) {
      outfit = "armor";
      hair = age === "young" ? "coronet" : "war-helm";
      prop = ["spear", "glaive", "sword", "banner"][(h >>> 4) % 4];
      beard = age === "young" ? "none" : (age === "elder" ? "long" : ["full", "goatee", "none"][(h >>> 7) % 3]);
    } else {
      outfit = "robe";
      hair = bucket <= 15 ? "coronet" : "kerchief";
      prop = ["scroll", "fan", "sword"][(h >>> 4) % 3];
      beard = age === "young" ? "none" : (age === "elder" ? "long" : ["goatee", "none"][(h >>> 7) % 2]);
    }
  }

  return {
    scene,
    label: sceneNames[scene] ?? "汉关城楼",
    age,
    outfit,
    hair,
    prop,
    era: card.era || "汉末三国",
    region: card.region || card.province || "",
    ox: scene === "fields" && /耕牛|牵牛|牧童/.test((card.wish || "") + role),
    japanese: false,
    europeanDrama: false,
    eastAsian: true,
    historicalChina: true,
    beard,
    palette,
    redFace,
    gender,
  };
}
