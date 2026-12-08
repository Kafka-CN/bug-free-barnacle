// Contextual, era-aware, causally-driven wish generator for 「拾卷 · 三国演义 · 五千万分之一」.
// Combines age, remaining lifespan, physique, fortune, fame, intellect, occupation, and
// real Three Kingdoms historical events (184–280 AD), with sliding-window deduplication.

import { pick, randomFor } from "./world-data.mjs";

const WISH_GROUPS = new Map();
const WISH_CATALOG = new Map();

function registerWish(text, kind) {
  let item = WISH_CATALOG.get(text);
  if (!item) {
    item = { id: WISH_CATALOG.size + 1, text, kind };
    WISH_CATALOG.set(text, item);
  }
  return item;
}

function addWishLines(group, kind, pattern, ...optionStrings) {
  let lines = [pattern];
  for (const opts of optionStrings) {
    const choices = opts.split("/");
    lines = lines.flatMap((line) => choices.map((c) => line.replace("{}", c)));
  }
  let pool = WISH_GROUPS.get(group);
  if (!pool) {
    pool = [];
    WISH_GROUPS.set(group, pool);
  }
  for (const text of new Set(lines)) {
    const item = registerWish(text, kind);
    pool.push(item);
  }
}

// --- 1. 伤病与建安大疫 (low 体魄 / wartime disease) ---
const ILLNESS = "寒热/箭伤/咳血/腿疾/腹痛/瘴气/眼疾/风寒/伤口发炎/浑身乏力的毛病";
const RECOVERY = "撑到开春晒会儿太阳/再自己端起一碗热粥/睡一个不咳嗽的安稳觉/不扶墙走到村口/少拖累家里人/有力气帮家里干点农活/再去看一眼门前的桑树";
addWishLines("heal", "heal", "但愿身上的{}早点退下去，还能{}", ILLNESS, RECOVERY);
addWishLines("heal", "heal", "只求这回{}别再耽误我{}，熬过去便好", ILLNESS, "秋收打粮/赶路回家/照看老小/睡到天亮/做好手上的活");
addWishLines("plague", "heal", "听说隔壁村也在传时疫，只求{}，别让家里人染上{}", "今年冬雪早些下/药铺还买得到草药/大夫肯进村看一眼/村口井水还干净", "这场要命的寒热/那阵咳喘/卧床不起的病");

// --- 2. 乱世求生与兵祸 (historical era-linked) ---
addWishLines("war_huangjin", "peace", "只盼城外{}莫烧到村口，今年{}", "黄巾兵马/官军征粮的队伍/过路的乱兵", "地里新麦还能留半仓口粮/家里壮丁别被强拉去充军/老小还能守着这三间草屋");
addWishLines("war_dongzhuo", "peace", "听说{}已经烧成白地，只求{}", "洛阳宫阙/关东驿道/西凉军过境的县城", "趁乱带着老母逃去江南或荆州/别在官道上撞见西凉铁骑/寻个没人征兵的山坳安顿下来");
addWishLines("war_guandu", "peace", "官渡那边日日催粮催丁，但愿{}", "这趟运粮民夫能全须全尾活着回来/家里只剩的这头耕牛别被征走/仗打完后赋税能轻上两成/失散在河北的兄长还能寄回口信");
addWishLines("war_chibi", "peace", "江面上战船连天蔽日，只盼{}", "这场大仗别把渡口和渔船全烧光/江北的大军早些退回去/过江的弟兄能平平安安归乡/岸边这几亩稻田莫遭兵马践踏");
addWishLines("war_yiling", "peace", "峡口与江陵又起烽烟，但愿{}", "连营大火莫蔓延到山脚村落/被征去运粮的儿子平安回来/蜀吴两家早些息兵，江路能重新通商/今年收成能熬过兵荒");
addWishLines("war_beifa", "peace", "连年出师北伐运粮艰辛，只盼{}", "翻过秦岭栈道的粮队莫遇雪崩/今年赋役轻些，家里的男丁能留着秋收/长安与成都之间早日不再打仗/木牛流马真能省下几分脚力");
addWishLines("war_late", "peace", "乱了快一百年了，但愿{}", "有生之年真能见着天下太平的一天/不管谁坐洛阳的龙椅，莫再拉壮丁打仗了/这几亩薄田能让孙儿安稳种下去/南北驿路早些重开");

// --- 3. 温饱与农桑生计 ---
const GRAIN_TIME = "秋霜落下来之前/大雪封路之前/兵马过境之前/春荒最难熬的那两月";
const GRAIN_FOOD = "一口热粟米粥/一顿扎实麦饼/足够一家人过冬的陈粮/能带在逃难路上的干粮";
addWishLines("food", "food", "只求{}，家里老小都能吃上{}", GRAIN_TIME, GRAIN_FOOD);
addWishLines("farm", "food", "盼着今年{}，到了冬月{}", "风调雨顺莫闹蝗灾/屯田官租能按旧例收/水渠修好别再旱裂/桑叶长得厚实些", "仓里还能多留两石谷子/能给孩子添件厚麻衣/不用卖掉最后那口铜锅/能请邻里吃顿热饭");

// --- 4. 亲情与盼活（与剩余寿命形成极致戏剧张力！） ---
const KIN = "母亲/父亲/老妻/最小的孩子/被征去从军的兄长/失散在关东的亲人/一路相依的同伴";
const REUNION = "再安安稳稳吃一顿热饭/一起看看来年的桃花/平平安安熬过这个乱世/等到他解甲归田那一天/再并肩走一遍村口石桥/把欠下的那句话慢慢说完";
addWishLines("cherish", "stayTogether", "想和{}，{}", KIN, REUNION);
addWishLines("cherish", "longLife", "希望能多活些年头，亲眼等到{}", "天下真正太平的那一天/最小的孩子长成大人/从军的兄长活着推开院门/家里重新盖起遮雨的瓦房/亲手把这门手艺传给后辈/这乱世不再拉丁抽粮");
addWishLines("cherish", "familyLives", "愿{}都平平安安活得比我久，不再{}", "父母老小/家里几个孩子/远在军中的亲人/同村照应的乡邻", "挨冻受饿/流离失所/提心吊胆听半夜马蹄声");

// --- 5. 孩童愿望 (chronology-safe: timeless vs post-warlords) ---
addWishLines("child", "growUp", "想快点长高长大，好{}", "帮阿爹牵牛下田/护着家里老小不受欺负/一个人走到县城集市买糖吃/再也不怕夜里城外响起号角声/学认竹简上的大字/替家里多挣些口粮");
addWishLines("child", "play", "想和{}一起{}，最好天黑前不用急着回家", "村口的小伙伴/阿兄/邻家小孩", "去河滩摸小鱼/拿木棍演练阵前搏杀/在晒谷场上捉迷藏/听茶棚老爷爷讲古来名将的故事/爬到村外高坡看云");
addWishLines("child_late", "play", "想和{}一起{}，最好天黑前不用急着回家", "村口的小伙伴/阿兄/邻家小孩", "拿木棍比划三英战吕布/听茶棚老爷爷讲长坂坡七进七出/学着赤壁水师折纸船放进水沟/假装自己是桃园结义的豪杰");
addWishLines("childHeal", "heal", "希望{}赶紧好起来，好让我{}", "发烧/咳嗽/肚子疼/脚上的伤", "再和小伙伴跑去田埂玩/吃下一整碗热粥/听完昨晚没听完的英雄故事");

// --- 6. 暮年愿望 ---
addWishLines("elder", "seeFuture", "趁身子骨还撑得住，想{}", "再回一趟年轻时逃荒离开的故乡/亲眼看着孙儿成家立业/把这一辈子记下的农谚手艺教给后生/在太阳底下和老伙计再喝半碗浊酒/听人说说如今洛阳与成都谁占了上风");

// --- 7. 百业手艺与建功抱负 (occupation-matched craft helper + combinatorial pools) ---
addWishLines("craft", "skill", "想把手里这门营生练得更精，做到{}", "十里八乡一提起便认得我的字号/荒年也能靠这手艺养活一家老小/哪怕换个州郡落脚也不愁没饭吃/做出一件能留给后世看的好器物/能收两个肯吃苦的徒弟传下去/让过路的商队和官军都放心托付");
addWishLines("ambition", "recognition", "乱世浮沉纵是一介布衣，也希望能{}", "遇上一位真正识才重义的贵人/凭本事挣回安身立命的田宅/进州牧幕府一展胸中所学/留下自己的姓名而不白活这一遭/护住乡梓父老不受乱兵侵扰");
addWishLines("scholar", "learn", "但愿{}，好让我把{}", "战火莫烧毁郡里的藏书阁/攒够买竹简和墨锭的铜钱/能拜入颍川或荆州名师门下/乱世里还能保住一盏夜读油灯", "先人留下的经史抄录完整/心中的治世方略写给当世贤达看/满腹经学传给村里肯读书的孩童/眼前这卷残简校勘清楚");
addWishLines("quiet", "quiet", "声名太盛在乱世反而是祸，只盼{}", "州牧别再派人来征辟，让我安安静静隐居山林/辞去官印携家眷去江南寻几亩薄田/没人再打听我的名字，每天喝茶读书便足矣/趁风波未起归隐乡野守着清净日子");
addWishLines("strength", "strength", "想再把筋骨练得更结实些，好{}", "能拉开硬弓护住村口坞堡/扛得动两袋军粮不掉队/遇上乱兵流寇也能把家人护在身后/走完百里山路也不喘粗气");

// --- 8. 演义登场人物丰富阶段愿望（组合展开，避免重复） ---
addWishLines("hero_general", "recognition", "{}，但愿{}",
  "既生于汉末沙场/铁甲在身、兵刃在手/听见帐外三通战鼓/今番奉命出征/驻守在这座雄关",
  "随主公再破一阵，把名号刻进史册/守住眼前这座关隘，寸土不让敌军/马革裹尸亦无悔，只盼袍泽弟兄少折损些/有生之年能见着天下重归一统/阵前斩将夺旗，不负平生所学武艺/趁敌军立足未稳抢下先机/护住后方粮道与城中百姓");
addWishLines("hero_general_late", "longLife", "{}，只盼{}",
  "披甲征战半生伤痕累累/两鬓已霜犹自按剑巡营/历经数十场生死血战/旧箭伤每逢阴雨便隐隐作痛",
  "最后这一仗能全身而退/主公霸业得成，莫负弟兄们当年流的血/还能回故里看一眼老宅院墙/临阵莫堕了一世威名/把带兵打仗的本事教给年轻部将/趁还能上马再替主公挡一回锋芒");
addWishLines("hero_strategist", "recognition", "{}，只盼{}",
  "灯下反复推演眼前这盘棋局/胸中自有安邦定国之策/看透敌军虚实却忧心局势多变/身在幕府参赞军机",
  "主公肯听进我这一番逆耳忠言/此计能替大军少折损数万士卒/乱局早定，苍生免受兵戈之苦/身后不落个误国之名/料中的那场风势或粮机莫要失算/能在乱世寻得可托平生之明主");
addWishLines("hero_lord", "recognition", "{}，但愿{}",
  "手握一方州郡兵马/环顾四周强邻虎视眈眈/坐镇府衙批阅各地急报/连年征战府库渐空",
  "账下猛将谋士同心协力，莫生内乱/今年粮草足支三军，进可争雄退可自守/这片基业能稳稳交到后人手中/能网罗天下英才共定乾坤/护住治下百姓免遭兵火蹂躏");
addWishLines("hero_lady", "stayTogether", "{}，只盼{}",
  "身处乱世深院由不得自己做主/凭栏遥望城外烽火烟尘/剪烛独坐听着檐外秋雨/听闻前线军报频传",
  "夫君出征早日平安归来/家中小儿能避开兵祸安稳长大/乱局莫牵连家族老小/留得几分清净守住本心/这一生聚散莫太仓促/远方亲人皆安好无恙");
addWishLines("hero_mystic", "quiet", "{}，唯愿{}",
  "世人争权夺利不过浮云/行脚名山大川观天下气运/采药烹茶静听松涛",
  "采足山中药草救几个有缘苦人/静观天象消长，不卷入凡尘刀兵/寻一位有慧根的弟子传下衣钵/点化迷途众生少起杀伐之念");
addWishLines("hero_scholar", "learn", "{}，只盼{}",
  "乱世烟尘之中手不释卷/灯下校勘经传文稿/与海内名士清谈时局",
  "汉家经史典籍莫毁于兵火/满腹文章经义能传与后世学子/朝堂之上多些清明公允之声/写就一部无愧于此生的传世著述");

// --- 9. 怀才不遇：高阶技艺/文雅/武艺天赋与当前生计错位（28 项核心技艺映射） ---
// [talentName, matchingRoleRegex, unfulfilledWishTemplates[]]
export const CAREER_TALENT_FIT = [
  ["书法", /抄书|书院|太学|蒙师|小吏|记账/, [
    "闲来总拿树枝在黄土地上练字，真想攒钱买一方好砚与新帛，把心中那笔楷隶好好写给世人看",
    "握笔总比握农具更稳当，只盼哪日能进郡府书阁抄碑刻石，莫让这手字一辈子埋没在乡野",
  ]],
  ["丹青绘画", /画|漆器|刺绣|绣娘|织锦/, [
    "满眼山河风云都在胸中打转，只盼有朝一日能备齐朱砂石青，亲手绘一幅传世长卷",
    "日日为生计奔忙，只得拿炭条在土墙上勾画人影，真想拜入画坊一展丹青之才",
  ]],
  ["抚琴雅乐", /琴女|乐坊|乐师/, [
    "手边连一张像样的桐木古琴都买不起，却总听见风里藏着曲调，真想有朝一日抚琴酬知音",
    "生计所迫整日奔波劳碌，夜深才敢轻哼琴谱，只盼乱世安稳后能寻一把好琴静心弹奏",
  ]],
  ["清商歌咏", /歌|乐坊|琴女|说书/, [
    "满腔清越嗓音只敢在田头渡口悄悄哼唱，真盼哪天能登雅堂唱一曲动人的汉魏乐府",
    "每逢佳节听见乐声便心头滚烫，只愿这副好歌喉莫白白老去在风尘杂役里",
  ]],
  ["舞艺乐舞", /舞|乐坊|琴女/, [
    "听见鼓点节拍身子便不自觉起舞，真盼有朝一日能换上长袖舞衣，让满座见识我的风神",
    "整日困于琐碎生计不得舒展，只盼偷得半日闲在月下起舞，不负这副天生轻灵身段",
  ]],
  ["围棋博弈", /蒙师|书院|太学|茶博士|说书/, [
    "脑中常推演黑白十九路劫争，村里却寻不到能下完一局的对手，真想去州郡会会天下棋手",
    "夜里拿石子在泥地上摆残局，只盼有朝一日能与真正的高手坐下来痛快手谈三百回合",
  ]],
  ["诗赋文采", /蒙师|抄书|太学|书院|说书/, [
    "胸中满是感怀乱世的诗句却无人可诵，真想攒够竹简笔墨，把这一世悲欢写成传世诗赋",
    "看尽世间聚散离合，心头词章翻涌不止，只盼能遇上一位懂诗的雅士共赏几篇拙作",
  ]],
  ["经学渊博", /蒙师|抄书|太学|书院|小吏/, [
    "虽生于寒门买不起整架经卷，却过目便通圣贤微言，只盼能入太学讲论经史而不老死阡陌",
    "满腹诗书礼易无处施展，每天只为柴米发愁，但愿乱世里还能寻个讲学著书的去处",
  ]],
  ["岐黄医术", /医|药铺|草药|稳婆/, [
    "见乡邻染疫苦痛却苦无行医本钱，真盼能进药堂悬壶济世，不负这一身辨脉开方的悟性",
    "心里明明白白哪味草药能退寒热，却困于眼前杂役，只愿早日攒钱开一间乡间小药铺",
  ]],
  ["机关木作", /木匠|木作|造船|铁匠|修补/, [
    "脑子里总转着水车连弩的榫卯巧构，只盼哪天能进官府作坊，亲手做出几件惊世巧器",
    "闲暇拿废木头削出的巧机关总把邻里惊住，真想找一处大工坊把胸中图样全都造出来",
  ]],
  ["造船修舰", /造船|船夫|艄公|船工|舵手|水师|摆渡/, [
    "一看见江上楼船便知龙骨哪处吃水不稳，只盼哪日能进江东船厂亲手造一艘破浪大战舰",
    "满脑子都是水密船舱的法子，却整日守在旱地谋生，真想回大江之畔造船行舟",
  ]],
  ["锻铁铸兵", /铁匠|炉工|军械/, [
    "总觉得自己能掌住百炼钢刀的淬火火候，只盼哪天能进官营铁坊，亲手铸一口吹毛断发的宝刃",
    "见惯了粗劣铁器心里直痒，真想架起一座好炭炉，把心里琢磨的锻造法门试个明白",
  ]],
  ["相马识驹", /马夫|饲夫|牧马|马贩|驯马|驿/, [
    "远远瞥一眼马匹步态便知是不是千里良驹，只可惜守着寻常生计，无缘去西凉马市挑一匹好马",
    "胸中藏着一身相马调驯的本事，只盼哪日能进军营马政司，莫让千里马老死槽枥之间",
  ]],
  ["织锦刺绣", /织|绣|蚕|针黹|布贩/, [
    "眼里全是绚丽锦纹与针脚配色，却整日忙于粗活杂务，真想坐到织机前织一匹惊艳成都的蜀锦",
    "闲时绣出的花鸟连货郎都赞不绝口，只盼哪天能进大织坊专心刺绣，莫埋没这双手",
  ]],
  ["制陶烧窑", /窑工|陶|瓷/, [
    "摸一把河泥便知火候釉色，真盼哪天能自己盘一座青瓷龙窑，烧出温润如玉的好器皿",
    "每回瞧见粗糙土瓮便暗自惋惜，总想找机会钻研窑火釉料，烧出传得下去的青瓷",
  ]],
  ["漆器髹饰", /漆器|木匠|木作/, [
    "心里早想好了朱黑生漆的彩绘纹样，只盼攒够本钱开间漆坊，做出光鉴照人的精巧漆器",
    "困于当下杂活难碰漆料，只愿哪日能拜入名家漆坊，把脑中雅器一件件髹饰成型",
  ]],
  ["玉石雕刻", /玉|雕|匠/, [
    "瞧见一块顽石便能看出里头藏着的玉纹，真想握起刻刀琢出一方传世印玺与佩玉",
    "十指生来便适合操刀雕琢，却终日为温饱奔走，只盼哪天能进玉坊雕几件称心礼器",
  ]],
  ["酿酒烹调", /厨|酒肆|酿酒|炊/, [
    "闻着谷香便知怎么调曲酿出清冽好酒，只盼攒下本钱开间小酒肆，让满城都飘我的酒香",
    "心里满是炙肉脍鱼的巧手火候，却困于眼前营生，真想掌一口好灶做出让人难忘的滋味",
  ]],
  ["茶艺煎茗", /茶肆|茶棚|茶博士|采茶/, [
    "尝一口山泉便知配什么茗叶最甘醇，只盼乱世平定后开一间静雅茶肆，日日烹茶会客",
    "奔波劳碌之余最念那一碗清苦回甘的煎茶，真想专心制茶煮茗，莫负这份舌尖悟性",
  ]],
  ["说书讲古", /说书|茶博士|茶肆/, [
    "一开口便能把古今兴亡讲得眉飞色舞，只可惜整日埋头苦作，真想去热闹茶棚拍醒木说史",
    "听来的十三州奇闻在肚里攒了一箩筐，只盼哪日能在市集酒肆前说书讲古、博个满堂彩",
  ]],
  ["商贾算账", /商|掌柜|账房|货郎|布贩|记账|易物/, [
    "一眼便算清南北盐铁的差价周转，却苦无启动本钱，真想组建一支商队闯出一番家业",
    "每天替人做苦力时心里都在盘算市价盈亏，只盼哪天能掌一家商铺账房、不再受穷",
  ]],
  ["货殖鉴宝", /商|掌柜|账房|货郎|易物/, [
    "金银成色、铜钱真伪到手一掂便知，却困在乡野不见大市，真想去洛阳建业大市做鉴宝行家",
    "天生一双辨真识宝的火眼，偏偏守着清贫生计，只盼哪天靠这手眼力挣出安身家业",
  ]],
  ["水利修堰", /水工|农|稻|麦|屯田|都江堰/, [
    "站在河岸一眼便看出哪处该筑陂蓄水、哪处该疏渠排涝，真想主持修一条惠及百里的灌溉大堰",
    "见乡里年年受旱涝所苦心里焦急，只盼州郡官府肯听我的治水法子，造福一方农桑",
  ]],
  ["行舟驾船", /船夫|艄公|船工|舵手|渡|摆渡|渔|水师/, [
    "天生懂得看江风辨暗礁，却终日困在陆上谋生，真想掌一叶风帆顺长江直下吴会",
    "每回经过大河渡口都手痒想掌舵，只盼哪天能攒钱置条木船，纵横江汉做个自在艄公",
  ]],
  ["枪矛精绝", /卒|兵|勇|斥候|弓手|猎/, [
    "日日在乡间扛锄挑担，可一握长杆便觉浑身劲力无处使，真想披甲执枪去沙场挣一番功名",
    "天生一手使枪使矛的好架势，却困于市井杂役，只盼乱世能遇一位明主领我建功立业",
  ]],
  ["刀戟无双", /卒|兵|勇|斥候|弓手|猎/, [
    "每回抡起砍柴斧都觉得轻飘飘不趁手，真想提一口百炼大刀投军入伍、斩将立功",
    "胸中沸腾着沙场豪气却只能守着寻常营生，只盼哪天能握起刀戟护卫一方百姓",
  ]],
  ["骑射神技", /卒|兵|勇|斥候|弓手|猎|马|牧/, [
    "一跨上马背拉弓便如臂使指，偏偏买不起好弓好马，只盼有朝一日能纵马百步穿杨",
    "这身马上射艺困在田舍间实在可惜，但愿哪日能入精骑营阵，一展箭无虚发之能",
  ]],
  ["弓弩善射", /卒|兵|勇|斥候|弓手|猎/, [
    "手里哪怕只握一把自削桑木弓也能百发百中，真想进守城弩兵营，护住关隘免遭兵祸",
    "天生眼疾手稳善射硬弩，却终日埋头杂活，只盼哪天能凭这手箭术挣一份安稳前程",
  ]],
];

const CAREER_FIT_BY_NAME = new Map();
for (const [talentName, fitRegex, templates] of CAREER_TALENT_FIT) {
  const groupKey = `unfulfilled_${talentName}`;
  CAREER_FIT_BY_NAME.set(talentName, { fitRegex, groupKey });
  for (const line of templates) {
    addWishLines(groupKey, "unfulfilled", line);
  }
}

export const WISH_BY_ID = [null, ...WISH_CATALOG.values()];
export const RECENT_WISH_LIMIT = 99;

function choose(group, rng) {
  const pool = WISH_GROUPS.get(group);
  return pool && pool.length ? pick(pool, rng) : null;
}

function warGroupForYear(year) {
  if (year <= 188) return "war_huangjin";
  if (year <= 195) return "war_dongzhuo";
  if (year <= 207) return "war_guandu";
  if (year <= 219) return "war_chibi";
  if (year <= 226) return "war_yiling";
  if (year <= 263) return "war_beifa";
  return "war_late";
}

function findUnfulfilledTalentGroup(talents, role, rng) {
  if (!Array.isArray(talents) || !talents.length) return null;
  let bestR = null;
  for (const t of talents) {
    if (t.early) continue;
    const fit = CAREER_FIT_BY_NAME.get(t.name);
    if (!fit || fit.fitRegex.test(role)) continue;
    if (t.tier >= 2) return fit.groupKey;
    if (!bestR && t.tier === 1) bestR = fit.groupKey;
  }
  if (bestR && rng() < 0.25) return bestR;
  return null;
}

// Pick a causally grounded wish for an ordinary mortal or non-curated Romance character.
export function pickWishForSlice(identity, ageMonths, year, attributes, role, remainingMonths, talents = []) {
  if (ageMonths < 60) return null; // Under 5 years old: too young for a verbalized life wish.
  const rng = randomFor(identity.personId, 0x51d729a3 ^ Math.imul(ageMonths, 0x9e3779b9));
  const [body, intellect, martial, fame, , luck] = attributes.map((a) => a.score);
  const ageYears = ageMonths / 12;

  // Named Romance character without hand-written stage wish
  if (identity.isHero) {
    if (remainingMonths !== null && remainingMonths <= 12 && rng() < 0.45) {
      return choose(identity.archetype === "lady" ? "cherish" : "hero_general_late", rng);
    }
    if (body <= 35 && rng() < 0.35) return choose("heal", rng);
    const byArchetype = {
      general: ageYears >= 48 ? "hero_general_late" : "hero_general",
      naval: ageYears >= 48 ? "hero_general_late" : "hero_general",
      warriorLady: "hero_general",
      strategist: "hero_strategist",
      minister: "hero_strategist",
      scholar: "hero_scholar",
      lord: "hero_lord",
      lady: "hero_lady",
      mystic: "hero_mystic",
      doctor: "hero_mystic",
    };
    return choose(byArchetype[identity.archetype] || "hero_general", rng);
  }

  // Ordinary mortal in Late Han / Three Kingdoms
  const isChild = ageYears < 14;
  const isElder = ageYears >= 56;
  const isPlagueYear = (year >= 208 && year <= 209) || (year >= 217 && year <= 219);
  const imminentEnd = remainingMonths !== null && remainingMonths <= 12;

  // 1. Health crisis (always takes priority when critically ill or imminent end)
  const healChance = body <= 20 ? 0.44 : body <= 38 ? 0.16 : isPlagueYear ? 0.18 : 0.04;
  if (rng() < healChance) {
    if (isChild) return choose("childHeal", rng);
    return choose(isPlagueYear && rng() < 0.55 ? "plague" : "heal", rng);
  }

  // 2. Child wishes (strictly chronological: no Three Kingdoms legends before they happened!)
  if (isChild) {
    if (rng() < 0.22) return choose("food", rng);
    if (year >= 210 && rng() < 0.35) return choose("child_late", rng);
    return choose("child", rng);
  }

  // 3. Poignant "怀才不遇" unfulfilled rare craft/art/martial talent wish (age >= 15, unless dying soon)
  if (!imminentEnd && ageMonths >= 15 * 12) {
    const unfulfilledGroup = findUnfulfilledTalentGroup(talents, role, rng);
    if (unfulfilledGroup) return choose(unfulfilledGroup, rng);
  }

  // 3. High fame seeking peace in turbulent times
  if (fame >= 92 && rng() < 0.32) return choose("quiet", rng);

  // 4. High fortune or close-to-end poignant family/longevity wish
  const cherishChance = luck >= 82 ? 0.32 : remainingMonths !== null && remainingMonths <= 18 ? 0.38 : 0.14;
  if (rng() < cherishChance) return choose("cherish", rng);

  // 5. Wartime anxiety matching exact Three Kingdoms historical period
  if (year >= 184 && rng() < 0.28) {
    return choose(warGroupForYear(year), rng);
  }

  // 6. High intellect or martial ambition
  if (intellect >= 84 && rng() < 0.28) return choose(rng() < 0.5 ? "scholar" : "ambition", rng);
  if (martial >= 84 && rng() < 0.25) return choose(rng() < 0.55 ? "ambition" : "strength", rng);
  if (body <= 18 && rng() < 0.25) return choose("strength", rng);

  // 7. Elder wishes
  if (isElder && rng() < 0.36) return choose("elder", rng);

  // 8. Occupation / livelihood wishes (strictly aligned to their craft!)
  if (/匠|织|绣|窑|医|药|算|账|船|艄|木|铁|盐|酒|酿|漆|染|补/.test(role) && rng() < 0.45) {
    return choose("craft", rng);
  }
  if (/蒙师|抄书|太学|书院|小吏/.test(role) && rng() < 0.4) {
    return choose("scholar", rng);
  }
  if (/农|佃|麦|稻|桑|牧|渔|猎/.test(role) && rng() < 0.45) {
    return choose(rng() < 0.55 ? "farm" : "food", rng);
  }

  const fallbackPool = ["food", "farm", "cherish", "craft", warGroupForYear(year)];
  return choose(pick(fallbackPool, rng), rng);
}

// Replace a recently seen wish with a fresh one of the same semantic kind (99-draw memory).
export function deduplicateWish(slice, recentWishIds = []) {
  if (!slice.wishId || slice.isCuratedWish) return slice;
  const seen = new Set(recentWishIds.slice(-RECENT_WISH_LIMIT));
  if (!seen.has(slice.wishId)) return slice;

  const sameKind = [];
  for (const item of WISH_CATALOG.values()) {
    if (item.kind === slice.wishKind && !seen.has(item.id)) sameKind.push(item);
  }
  if (!sameKind.length) return slice;
  const rng = randomFor(slice.personId, 0x275694a1 ^ Math.imul(slice.ageMonths, 0x7feb352d));
  const alt = pick(sameKind, rng);
  return { ...slice, wish: alt.text, wishId: alt.id };
}
