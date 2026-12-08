import { parseArgs } from "node:util";
import { generateOrdinaryPeople, listOrdinaryWorks } from "../src/ordinary-people/generator.mjs";

const help = `文学卡包普通人生成器

用法
  node scripts/generate-ordinary.mjs --work 长安的荔枝 --seed 开包01 --count 3
  node scripts/generate-ordinary.mjs --list --pack 中国文学

选项
  --work      作品名或作品 ID
  --pack      中国文学（cn）或外国文学（foreign）
  --setting   场景 ID，搭配 --work 使用
  --seed      复现人物用的种子，省略时自动生成
  --start     人物起始编号，默认为 0
  --count     生成人数，默认为 1
  --list      列出作品和场景，可以按卡包或作品筛选
  --help      显示帮助`;

function integerArgument(value, flag) {
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(value)) throw new RangeError(`${flag} 需要整数`);
  return Number(value);
}

try {
  const { values } = parseArgs({
    options: {
      work: { type: "string" },
      pack: { type: "string" },
      setting: { type: "string" },
      seed: { type: "string" },
      start: { type: "string" },
      count: { type: "string" },
      list: { type: "boolean" },
      help: { type: "boolean" },
    },
  });

  if (values.help) {
    console.log(help);
  } else {
    const scope = { workId: values.work, pack: values.pack };
    const result = values.list ? listOrdinaryWorks(scope) : generateOrdinaryPeople({
      ...scope,
      settingId: values.setting,
      seed: values.seed,
      startIndex: integerArgument(values.start, "--start"),
      count: integerArgument(values.count, "--count"),
    });
    console.log(JSON.stringify(result, null, 2));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
