import { parseArgs } from "node:util";
import {
  DEFAULT_CARDS_PER_PACK,
  listCardPacks,
  openBoosterPack,
} from "../src/card-packs/open-pack.mjs";

function parsePositiveInt(raw, fallback, label) {
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isSafeInteger(n) || n < 1) {
    throw new RangeError(`${label} 必须是正整数（收到: ${raw}）`);
  }
  return n;
}

try {
  const { values } = parseArgs({
    options: {
      pack: { type: "string" },
      count: { type: "string" },
      level: { type: "string" },
      seed: { type: "string" },
      first: { type: "boolean" },
      rare: { type: "boolean" },
      famous: { type: "boolean" },
      list: { type: "boolean" },
      help: { type: "boolean" },
    },
  });

  if (values.help) {
    console.log([
      "拾卷 · 三国演义 · 五千万分之一",
      "  node scripts/open-pack.mjs --pack sg_all",
      "  node scripts/open-pack.mjs --pack 蜀汉卷 --count 5",
      "  node scripts/open-pack.mjs --pack sg_all --seed demo-1 --level 10",
      "  node scripts/open-pack.mjs --list",
      `每次开包默认返回 ${DEFAULT_CARDS_PER_PACK} 张汉末三国人生/情节切片卡（后置压轴排序 + 撕包预兆元数据）。`,
      "可用参数：--pack <卷名/id> --count <张数> --level <等级> --seed <随机种子> --first --rare --famous --list",
    ].join("\n"));
  } else {
    const level = parsePositiveInt(values.level, 1, "--level");
    if (values.list) {
      console.log(JSON.stringify(listCardPacks(level), null, 2));
    } else {
      const count = parsePositiveInt(values.count, DEFAULT_CARDS_PER_PACK, "--count");
      const result = openBoosterPack(values.pack, {
        count,
        level,
        seed: values.seed ?? null,
        isFirstDraw: Boolean(values.first),
        rareOnly: Boolean(values.rare),
        famousOnly: Boolean(values.famous),
      });
      console.log(JSON.stringify(result, null, 2));
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
