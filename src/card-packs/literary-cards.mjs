import { expansionCards } from "./expansion.mjs";
import { sanguoCards } from "./sanguo-cards.mjs";
// Character IDs, identities and descriptions are from the first literary roster.
// Rarity is a game-design assignment for the standard packs.
export const literaryCards = [...expansionCards, ...sanguoCards,

  // 三体
  {"id": "CN-3B1-001", "rarity": "UR", "name": "叶文洁", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "天体物理学家", "description": "在与世隔绝的红岸基地里，她把目光投向了群星。"},
  {"id": "CN-3B1-002", "rarity": "UR", "name": "汪淼", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "纳米材料研究员", "description": "一次调查将这位纳米材料专家带进了不可思议的三体游戏。"},
  {"id": "CN-3B1-003", "rarity": "SSR", "name": "史强", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "刑警", "description": "科学家们争论理论时，他习惯先查清楚谁在说谎。", "aliases": "大史"},
  {"id": "CN-3B1-004", "rarity": "SSR", "name": "丁仪", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "理论物理学家", "description": "面对反常的实验结果，他追问的是实验背后的物理规律。"},
  {"id": "CN-3B1-005", "rarity": "SSR", "name": "杨冬", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "物理学家", "description": "她从粒子实验里寻找答案，却遇到比实验本身更棘手的问题。"},
  {"id": "CN-3B1-006", "rarity": "SSR", "name": "常伟思", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "军方指挥官", "description": "当一连串异常事件浮出水面，他将军人、警察和科学家召集到一起。"},
  {"id": "CN-3B1-007", "rarity": "SSR", "name": "申玉菲", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "物理学家", "description": "她经由科学边界结识汪淼，也让他接触到一个陌生的研究圈子。"},
  {"id": "CN-3B1-008", "rarity": "SSR", "name": "魏成", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "数学研究者", "description": "别人在游戏里经历乱纪元，他试图用数学解开三颗太阳的难题。"},
  {"id": "CN-3B1-009", "rarity": "SSR", "name": "麦克·伊文斯", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "环保主义者", "description": "他远赴中国西北种树，只为给一种濒危鸟类留下栖身之地。", "aliases": "Mike Evans"},
  {"id": "CN-3B1-010", "rarity": "SSR", "name": "叶哲泰", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "物理学教授", "description": "面对时代的狂热，他仍坚持按物理学的原理讲授物理。"},
  {"id": "CN-3B1-011", "rarity": "SSR", "name": "杨卫宁", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "红岸基地总工程师", "description": "他把叶文洁带到红岸基地，也为她安排了继续研究的机会。"},
  {"id": "CN-3B1-012", "rarity": "SSR", "name": "雷志成", "workId": "CN-3B1", "characterType": "虚构角色", "identity": "红岸基地政委", "description": "有天体物理背景的他，在红岸同时关注科研进度和人员纪律。"},

  // 三体Ⅱ：黑暗森林
  {"id": "CN-3B2-001", "rarity": "UR", "name": "罗辑", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "天文学家、社会学家", "description": "一个对宏大使命没什么兴趣的学者，突然被选入面壁计划。"},
  {"id": "CN-3B2-002", "rarity": "UR", "name": "章北海", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "海军军官", "description": "在新舰尚未建成时，他已开始考虑人类应当如何迈向太空。"},
  {"id": "CN-3B2-003", "rarity": "SSR", "name": "弗雷德里克·泰勒", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "前美国国防部长、面壁者", "description": "防务生涯把他带进面壁计划，他得独自决定如何使用手中的资源。", "aliases": "Frederick Tyler"},
  {"id": "CN-3B2-004", "rarity": "SSR", "name": "曼努尔·雷迪亚兹", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "委内瑞拉总统、面壁者", "description": "习惯在力量悬殊时思考对策的他，面对的这一次是整个太空舰队。", "aliases": "Manuel Rey Diaz"},
  {"id": "CN-3B2-005", "rarity": "SSR", "name": "比尔·希恩斯", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "脑科学家、面壁者", "description": "其他人把目光投向太空，他把目光投向人类自己的大脑。", "aliases": "Bill Hines"},
  {"id": "CN-3B2-006", "rarity": "SSR", "name": "山杉惠子", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "脑科学研究者", "description": "她和希恩斯共同研究大脑，这次两人的研究被摆上了世界舞台。", "aliases": "Keiko Yamasuki"},
  {"id": "CN-3B2-007", "rarity": "SSR", "name": "庄颜", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "国画创作者", "description": "一位中央美院毕业的年轻人，因为一次相识走进罗辑的生活。"},
  {"id": "CN-3B2-008", "rarity": "SSR", "name": "吴岳", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "海军舰长", "description": "站在尚未完工的唐号面前，他开始思索海军正在迎来的变化。"},
  {"id": "CN-3B2-009", "rarity": "SSR", "name": "东方延绪", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "太空舰队舰长", "description": "成长于低重力环境的她，指挥着一艘名为自然选择的战舰。"},
  {"id": "CN-3B2-010", "rarity": "SSR", "name": "萨伊", "workId": "CN-3B2", "characterType": "虚构角色", "identity": "联合国秘书长", "description": "她向世界宣布面壁者名单，也必须面对这项特殊计划带来的争议。"},

  // 三体Ⅲ：死神永生
  {"id": "CN-3B3-001", "rarity": "UR", "name": "程心", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "航天工程师", "description": "她从火箭发动机研究走进行星防御工作，并提出了阶梯计划。"},
  {"id": "CN-3B3-002", "rarity": "UR", "name": "云天明", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "阶梯计划志愿者", "description": "他留给旧同学一份以恒星为名的礼物，也面临一个关于远航的选择。"},
  {"id": "CN-3B3-003", "rarity": "SSR", "name": "艾AA", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "天文观测研究者", "description": "她用新的观测方法，发现一颗遥远恒星身边还有两颗行星。", "aliases": "AA"},
  {"id": "CN-3B3-004", "rarity": "SSR", "name": "托马斯·维德", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "战略情报局局长", "description": "他负责把预算、技术和时间拼到一起，去推动一项近乎不可能的任务。", "aliases": "Thomas Wade"},
  {"id": "CN-3B3-005", "rarity": "SSR", "name": "关一帆", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "随舰宇宙学研究员", "description": "在万有引力号的舰尾，他有一间研究宇宙的工作室。"},
  {"id": "CN-3B3-006", "rarity": "SSR", "name": "褚岩", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "蓝色空间号舰长", "description": "他指挥一艘远离太阳系的战舰，得在陌生航域判断什么值得相信。"},
  {"id": "CN-3B3-007", "rarity": "SSR", "name": "毕云峰", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "粒子加速器设计师", "description": "他从旧时代来到未来，这一次摆在面前的是公共决策。"},
  {"id": "CN-3B3-008", "rarity": "SSR", "name": "曹彬", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "物理学家", "description": "他借冬眠来到新的时代，又被推到文明安全的争论之中。"},
  {"id": "CN-3B3-009", "rarity": "SSR", "name": "智子", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "三体世界的仿生使者", "description": "谈判桌旁，她以仿生机器人的形象向地球人传达三体世界的消息。"},
  {"id": "CN-3B3-010", "rarity": "SSR", "name": "歌者", "workId": "CN-3B3", "characterType": "虚构角色", "identity": "外星文明的信号监听员", "description": "他在飞行中的种子船上辨认星海来信，判断哪些信号值得追查。"},

  // 活着
  {"id": "CN-LIV-001", "rarity": "UR", "name": "福贵", "workId": "CN-LIV", "characterType": "虚构角色", "identity": "讲述往事的农夫", "description": "田埂上的老人牵着一头牛，也牵出徐家几代人的往事。", "aliases": "徐福贵"},
  {"id": "CN-LIV-002", "rarity": "SSR", "name": "家珍", "workId": "CN-LIV", "characterType": "虚构角色", "identity": "福贵的妻子", "description": "家里的日子骤然变样，她还在想怎样让一家人都有饭吃。"},
  {"id": "CN-LIV-003", "rarity": "SSR", "name": "凤霞", "workId": "CN-LIV", "characterType": "虚构角色", "identity": "福贵与家珍的长女", "description": "不能开口的凤霞常用动作表达心事，从小就疼爱弟弟有庆。", "aliases": "徐凤霞"},
  {"id": "CN-LIV-004", "rarity": "SSR", "name": "有庆", "workId": "CN-LIV", "characterType": "虚构角色", "identity": "福贵与家珍的儿子", "description": "上学和放羊是他每天的两件大事，田间小路越跑越熟。", "aliases": "徐有庆"},
  {"id": "CN-LIV-005", "rarity": "SSR", "name": "二喜", "workId": "CN-LIV", "characterType": "虚构角色", "identity": "凤霞的丈夫", "description": "这个城里来的工人说话直，第一次进徐家便张罗起手边的活。", "aliases": "万二喜"},
  {"id": "CN-LIV-006", "rarity": "SSR", "name": "苦根", "workId": "CN-LIV", "characterType": "虚构角色", "identity": "福贵的外孙", "description": "这个跟着外公下地的小孩年纪不大，已经知道该把草拔到哪一边。"},
  {"id": "CN-LIV-007", "rarity": "SSR", "name": "春生", "workId": "CN-LIV", "characterType": "虚构角色", "identity": "福贵的战友", "description": "和福贵一起挨过战场的寒夜，年轻时最大的念想是开汽车。"},

  // 白鹿原
  {"id": "CN-WDP-001", "rarity": "UR", "name": "白嘉轩", "workId": "CN-WDP", "characterType": "虚构角色", "identity": "白鹿村族长", "description": "他把祠堂和乡约看得极重，白家晚辈的每一次出格都在考验他的规矩。"},
  {"id": "CN-WDP-002", "rarity": "SSR", "name": "鹿子霖", "workId": "CN-WDP", "characterType": "虚构角色", "identity": "鹿家主事人", "description": "比起祠堂里的家规，他更熟悉乡里人情该如何周旋。"},
  {"id": "CN-WDP-003", "rarity": "SSR", "name": "田小娥", "workId": "CN-WDP", "characterType": "虚构角色", "identity": "与黑娃结伴的女子", "description": "她想和黑娃在原上安顿下来，村里的规矩却连一扇祠堂门都不肯为她打开。"},
  {"id": "CN-WDP-004", "rarity": "SSR", "name": "黑娃", "workId": "CN-WDP", "characterType": "虚构角色", "identity": "长工鹿三的儿子", "description": "从小跟着父亲在白家干活，却总想着走出别人替他定下的那条路。", "aliases": "鹿兆谦"},
  {"id": "CN-WDP-005", "rarity": "SSR", "name": "白孝文", "workId": "CN-WDP", "characterType": "虚构角色", "identity": "白嘉轩的长子", "description": "白嘉轩把他当作下一任族长来教，他从小便得学着在众人的目光下行事。", "aliases": "马驹"},
  {"id": "CN-WDP-006", "rarity": "SSR", "name": "白灵", "workId": "CN-WDP", "characterType": "虚构角色", "identity": "白嘉轩的女儿", "description": "白家的小女儿惦记着进城读书，家里越拦，她越想走出去看看。"},
  {"id": "CN-WDP-007", "rarity": "SSR", "name": "鹿兆鹏", "workId": "CN-WDP", "characterType": "虚构角色", "identity": "鹿子霖的长子", "description": "他把在外读书接触到的新思想带回白鹿原，家里的安排却总在身后紧追。"},
  {"id": "CN-WDP-008", "rarity": "SSR", "name": "朱先生", "workId": "CN-WDP", "characterType": "虚构角色", "identity": "白鹿书院先生", "description": "原上的人遇到难断的事，常来书院听这位先生先问几个问题。"},

  // 长安的荔枝
  {"id": "CN-LYC-001", "rarity": "UR", "name": "李善德", "workId": "CN-LYC", "characterType": "虚构角色", "identity": "上林署小吏", "description": "接下限期从岭南送来鲜荔枝的差事后，他先摊开地图计算路程。"},
  {"id": "CN-LYC-002", "rarity": "SSR", "name": "阿僮", "workId": "CN-LYC", "characterType": "虚构角色", "identity": "岭南荔枝园主", "description": "李善德从长安带来一张差牒，阿僮带他看的却是枝头真正成熟的荔枝。"},
  {"id": "CN-LYC-003", "rarity": "SSR", "name": "苏谅", "workId": "CN-LYC", "characterType": "虚构角色", "identity": "在岭南经商的胡商", "description": "他熟悉商船、货物和各地门路，李善德的差事让他想到了另一笔生意。"},
  {"id": "CN-LYC-004", "rarity": "SSR", "name": "何履光", "workId": "CN-LYC", "characterType": "历史人物", "identity": "岭南经略使", "description": "来自长安的小吏要在岭南调动人手和运输，少不了与这位地方长官打交道。"},
  {"id": "CN-LYC-005", "rarity": "SSR", "name": "赵辛民", "workId": "CN-LYC", "characterType": "虚构角色", "identity": "岭南官府幕僚", "description": "比起荔枝能保鲜几天，他更擅长盘算衙门里谁该接这道差事。"},
  {"id": "CN-LYC-006", "rarity": "SSR", "name": "杨国忠", "workId": "CN-LYC", "characterType": "历史人物", "identity": "当朝右相", "description": "在李善德忙着计算里程时，朝堂上的杨国忠掌握着这趟差事所需的权力。"},
  {"id": "CN-LYC-007", "rarity": "SSR", "name": "高力士", "workId": "CN-LYC", "characterType": "历史人物", "identity": "唐玄宗近侍", "description": "他常在御前侍奉，岭南果园和长安宫城之间隔着怎样的官场门槛，他比李善德熟悉。"},

  // 两京十五日
  {"id": "CN-TWC-001", "rarity": "UR", "name": "朱瞻基", "workId": "CN-TWC", "characterType": "历史人物", "identity": "在南京的明朝太子", "description": "从南京赶往北京的时限只有十五天，这位太子得先弄清谁还值得信任。", "aliases": "明宣宗、宣德帝", "relatedWorks": "明朝那些事儿"},
  {"id": "CN-TWC-002", "rarity": "UR", "name": "吴定缘", "workId": "CN-TWC", "characterType": "虚构角色", "identity": "南京应天府的捕吏", "description": "对南京街巷和市井人情了如指掌，偏偏遇上一桩要离开这座城才能办的事。"},
  {"id": "CN-TWC-003", "rarity": "SSR", "name": "苏荆溪", "workId": "CN-TWC", "characterType": "虚构角色", "identity": "随行女医", "description": "当这支临时凑成的队伍忙着赶路，她既要替人诊治，也得判断谁的话可信。"},
  {"id": "CN-TWC-004", "rarity": "SSR", "name": "于谦", "workId": "CN-TWC", "characterType": "历史人物", "identity": "随太子赶路的年轻官员", "description": "此时的他还没有后来的声名，眼前最紧要的是帮朱瞻基走完这段运河路。", "aliases": "于廷益、于忠肃", "relatedWorks": "明朝那些事儿"},
  {"id": "CN-TWC-005", "rarity": "SSR", "name": "朱高炽", "workId": "CN-TWC", "characterType": "历史人物", "identity": "在北京的明朝皇帝", "description": "他留在北京，太子却身在南京。宫里传来的消息，将两座都城同时牵动。", "aliases": "明仁宗、洪熙帝", "relatedWorks": "明朝那些事儿"},
  {"id": "CN-TWC-006", "rarity": "SSR", "name": "朱高煦", "workId": "CN-TWC", "characterType": "历史人物", "identity": "朱瞻基的叔父", "description": "他远在乐安州，京城却无法忽略这位藩王的动静。", "aliases": "汉王", "relatedWorks": "明朝那些事儿"},
  {"id": "CN-TWC-007", "rarity": "SSR", "name": "梁兴甫", "workId": "CN-TWC", "characterType": "虚构角色", "identity": "卷入运河追逐的武人", "description": "他能单手提起沉重的腰开弩，一出现在水路上，就让赶路的人不得不变换打算。"},

  // 平凡的世界
  {"id": "CN-OWD-001", "rarity": "UR", "name": "孙少安", "workId": "CN-OWD", "characterType": "虚构角色", "identity": "双水村农民", "description": "年纪轻轻就挑起了家里的担子，后来又想把心思用在一座砖窑上。"},
  {"id": "CN-OWD-002", "rarity": "UR", "name": "孙少平", "workId": "CN-OWD", "characterType": "虚构角色", "identity": "孙少安的弟弟", "description": "从原西县的学生走到外出揽工，艰苦的活计没有挤掉他读书的时间。"},
  {"id": "CN-OWD-003", "rarity": "SSR", "name": "田晓霞", "workId": "CN-OWD", "characterType": "虚构角色", "identity": "田福军的女儿", "description": "她和孙少平从读书谈到远方，后来做记者，把好奇心带进了自己的工作。"},
  {"id": "CN-OWD-004", "rarity": "SSR", "name": "田润叶", "workId": "CN-OWD", "characterType": "虚构角色", "identity": "双水村走出来的教师", "description": "她从村里走进县城教书，遇到难以开口的事，惦记着的还是一起长大的少安。"},
  {"id": "CN-OWD-005", "rarity": "SSR", "name": "贺秀莲", "workId": "CN-OWD", "characterType": "虚构角色", "identity": "孙少安的妻子", "description": "从山西来到双水村后，她和少安一起顾家，也一起为砖窑的生计奔忙。"},
  {"id": "CN-OWD-006", "rarity": "SSR", "name": "金波", "workId": "CN-OWD", "characterType": "虚构角色", "identity": "孙少平的好友", "description": "少平在县城上学时，金波是他能交心的同乡朋友。那段情谊一路延续到成年。"},
  {"id": "CN-OWD-007", "rarity": "SSR", "name": "田福军", "workId": "CN-OWD", "characterType": "虚构角色", "identity": "地方干部、田晓霞的父亲", "description": "他下乡时愿意去听农户怎样过日子，也常为这些实情和办公室里的人争论。"},

  // 明朝那些事儿
  {"id": "CN-MNG-001", "rarity": "UR", "name": "朱元璋", "workId": "CN-MNG", "characterType": "历史人物", "identity": "明朝开国皇帝", "description": "出身贫寒的朱重八从起义军中崛起。开国之后，治天下又成了另一场考验。", "aliases": "朱重八、明太祖、洪武帝"},
  {"id": "CN-MNG-002", "rarity": "SSR", "name": "朱棣", "workId": "CN-MNG", "characterType": "历史人物", "identity": "明朝第三位皇帝", "description": "做燕王时镇守北平，登基后仍把北方视为大明的要地。", "aliases": "燕王、明成祖、永乐帝"},
  {"id": "CN-MNG-003", "rarity": "SSR", "name": "张居正", "workId": "CN-MNG", "characterType": "历史人物", "identity": "万历初年内阁首辅", "description": "皇帝年少，天下政务纷繁，他把考核官员和清理赋役都列进了改革日程。", "aliases": "张太岳"},
  {"id": "CN-MNG-004", "rarity": "SSR", "name": "王阳明", "workId": "CN-MNG", "characterType": "历史人物", "identity": "明代思想家、官员", "description": "讲堂上谈心学，任上又要处理军政事务。他把如何去做看得和如何去想一样重要。", "aliases": "王守仁、阳明先生"},
  {"id": "CN-MNG-005", "rarity": "SSR", "name": "戚继光", "workId": "CN-MNG", "characterType": "历史人物", "identity": "明代抗倭将领", "description": "他到东南沿海后先从招兵和操练做起，要让一支新募的队伍在战场上彼此照应。", "aliases": "戚南塘"},
  {"id": "CN-MNG-006", "rarity": "SSR", "name": "海瑞", "workId": "CN-MNG", "characterType": "历史人物", "identity": "明代官员", "description": "从地方办差到向皇帝进谏，他宁可把话说得难听，也要把看见的问题讲明白。", "aliases": "海刚峰"},
  {"id": "CN-MNG-007", "rarity": "SSR", "name": "朱厚熜", "workId": "CN-MNG", "characterType": "历史人物", "identity": "由兴王一脉入继的明朝皇帝", "description": "初入北京便要与群臣争论该怎样称呼自己的生父。皇帝和朝臣都把这当成大事。", "aliases": "明世宗、嘉靖帝"},

  // 射雕英雄传
  {"id": "CN-EGL-001", "rarity": "UR", "name": "郭靖", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "侠客", "description": "在蒙古长大的少年，性情朴直，南下后在几位师父的指点下闯荡江湖。", "relatedWorks": "神雕侠侣"},
  {"id": "CN-EGL-002", "rarity": "UR", "name": "黄蓉", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "桃花岛传人", "description": "黄药师之女，机敏善辩，熟悉桃花岛武学，也擅长用巧思化解困局。", "relatedWorks": "神雕侠侣"},
  {"id": "CN-EGL-003", "rarity": "SSR", "name": "杨康", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "金国王府公子", "description": "在金国王府长大的少年，聪敏好强，复杂的身世让他面对不同的归属。", "aliases": "完颜康"},
  {"id": "CN-EGL-004", "rarity": "SSR", "name": "穆念慈", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "江湖侠女", "description": "随义父杨铁心行走江湖，性情坚韧，有自己的情义与取舍。"},
  {"id": "CN-EGL-005", "rarity": "SSR", "name": "洪七公", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "丐帮帮主", "description": "行事爽快、爱寻美味的丐帮前辈，以降龙十八掌和打狗棒法闻名。", "aliases": "北丐", "relatedWorks": "神雕侠侣"},
  {"id": "CN-EGL-006", "rarity": "SSR", "name": "黄药师", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "桃花岛岛主", "description": "通晓武艺、音律和阵法的桃花岛主人，行事常有自己的规矩。", "aliases": "东邪", "relatedWorks": "神雕侠侣"},
  {"id": "CN-EGL-007", "rarity": "SSR", "name": "欧阳锋", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "白驼山高手", "description": "来自西域白驼山，精于用毒和蛤蟆功，对武学秘笈志在必得。", "aliases": "西毒", "relatedWorks": "神雕侠侣"},
  {"id": "CN-EGL-008", "rarity": "SSR", "name": "周伯通", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "全真派高人", "description": "把练武当作乐事的全真派前辈，喜欢新鲜招式，也常按自己的兴致行事。", "aliases": "老顽童", "relatedWorks": "神雕侠侣"},
  {"id": "CN-EGL-009", "rarity": "SSR", "name": "欧阳克", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "白驼山公子", "description": "跟随欧阳锋闯荡中原，熟悉白驼山武学，待人风流而轻佻。"},
  {"id": "CN-EGL-010", "rarity": "SSR", "name": "梅超风", "workId": "CN-EGL", "characterType": "虚构角色", "identity": "桃花岛旧徒", "description": "桃花岛门下旧人，与陈玄风并称黑风双煞，行踪一度牵动几个江湖门派。", "aliases": "铁尸"},

  // 神雕侠侣
  {"id": "CN-CND-001", "rarity": "UR", "name": "杨过", "workId": "CN-CND", "characterType": "虚构角色", "identity": "江湖侠客", "description": "个性倔强、重情义的少年，在古墓派学艺，也常与江湖旧规发生冲突。"},
  {"id": "CN-CND-002", "rarity": "UR", "name": "小龙女", "workId": "CN-CND", "characterType": "虚构角色", "identity": "古墓派传人", "description": "长居古墓的女侠，熟悉古墓派武学，初涉江湖时仍保有自己的处世方式。", "aliases": "龙姑娘"},
  {"id": "CN-CND-003", "rarity": "SSR", "name": "郭襄", "workId": "CN-CND", "characterType": "虚构角色", "identity": "郭家次女", "description": "郭靖与黄蓉的小女儿，喜欢结识江湖人物，对世间人情有自己的判断。", "aliases": "小东邪", "relatedWorks": "倚天屠龙记"},
  {"id": "CN-CND-004", "rarity": "SSR", "name": "李莫愁", "workId": "CN-CND", "characterType": "虚构角色", "identity": "古墓派出身的道姑", "description": "武艺凌厉的江湖道姑，和师妹小龙女有着同出古墓派的渊源。", "aliases": "赤练仙子"},
  {"id": "CN-CND-005", "rarity": "SSR", "name": "金轮法王", "workId": "CN-CND", "characterType": "虚构角色", "identity": "蒙古高手", "description": "精通密宗武功的蒙古高手，常以金轮等兵器对敌，与中原群雄数度交手。", "aliases": "金轮国师（新修版）"},
  {"id": "CN-CND-006", "rarity": "SSR", "name": "陆无双", "workId": "CN-CND", "characterType": "虚构角色", "identity": "江湖侠女", "description": "自幼经历江湖纷争，性情直率而倔强，和表姐程英相互牵念。"},
  {"id": "CN-CND-007", "rarity": "SSR", "name": "程英", "workId": "CN-CND", "characterType": "虚构角色", "identity": "桃花岛弟子", "description": "黄药师门下，懂武艺也通音律，与表妹陆无双在江湖中彼此照应。"},
  {"id": "CN-CND-008", "rarity": "SSR", "name": "公孙绿萼", "workId": "CN-CND", "characterType": "虚构角色", "identity": "绝情谷谷主之女", "description": "在绝情谷长大的姑娘，熟知谷中规矩，待人心软而真诚。"},
  {"id": "CN-CND-009", "rarity": "SSR", "name": "公孙止", "workId": "CN-CND", "characterType": "虚构角色", "identity": "绝情谷谷主", "description": "掌管绝情谷，精通谷中武学，极力维持自己在谷中的权威。"},
  {"id": "CN-CND-010", "rarity": "SSR", "name": "郭芙", "workId": "CN-CND", "characterType": "虚构角色", "identity": "郭家长女", "description": "郭靖与黄蓉的大女儿，在武林名门中长大，直来直去的脾气常引发争执。"},

  // 倚天屠龙记
  {"id": "CN-HSW-001", "rarity": "UR", "name": "张无忌", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "明教教主", "description": "张翠山和殷素素之子，兼有医术与武学本领，常在不同门派之间奔走。"},
  {"id": "CN-HSW-002", "rarity": "UR", "name": "赵敏", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "蒙古郡主", "description": "汝阳王之女，擅长布局调度，对来往江湖的各路高手抱有自己的打算。", "aliases": "敏敏特穆尔"},
  {"id": "CN-HSW-003", "rarity": "SSR", "name": "周芷若", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "峨眉派弟子", "description": "在峨眉派学艺的年轻女子，面对师门期许与个人情义时承受着重重压力。"},
  {"id": "CN-HSW-004", "rarity": "SSR", "name": "张三丰", "workId": "CN-HSW", "characterType": "历史原型", "identity": "武当派祖师", "description": "武当派开山祖师，武学造诣深厚，以师长身份牵连数代江湖人物。", "aliases": "张君宝", "relatedWorks": "神雕侠侣"},
  {"id": "CN-HSW-005", "rarity": "SSR", "name": "谢逊", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "明教护教法王", "description": "明教四大护教法王之一，武艺高强，与张无忌有深厚的义父子情。", "aliases": "金毛狮王"},
  {"id": "CN-HSW-006", "rarity": "SSR", "name": "小昭", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "明教侍女", "description": "聪慧机警的年轻姑娘，懂得辨识西域文字，也常在张无忌身边帮忙。"},
  {"id": "CN-HSW-007", "rarity": "SSR", "name": "殷离", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "江湖侠女", "description": "天鹰教殷家后辈，练习千蛛万毒手，以倔强而直接的方式面对江湖。", "aliases": "蛛儿"},
  {"id": "CN-HSW-008", "rarity": "SSR", "name": "杨逍", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "明教光明左使", "description": "熟通武学、行事自负的明教高层，常被卷入教内纷争与名门冲突。"},
  {"id": "CN-HSW-009", "rarity": "SSR", "name": "纪晓芙", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "峨眉派弟子", "description": "峨眉名师门下，性情温厚，在门派立场和私人感情之间面对抉择。"},
  {"id": "CN-HSW-010", "rarity": "SSR", "name": "成昆", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "江湖高手", "description": "熟练混元功的武林人物，亦以少林僧人身份活动，行事隐秘。", "aliases": "混元霹雳手、圆真"},
  {"id": "CN-HSW-011", "rarity": "SSR", "name": "黛绮丝", "workId": "CN-HSW", "characterType": "虚构角色", "identity": "明教护教法王之一", "description": "她从波斯来到中土，江湖上流传着她以不同身份行走的故事。", "aliases": "紫衫龙王、金花婆婆"},

  // 笑傲江湖
  {"id": "CN-SMP-001", "rarity": "UR", "name": "令狐冲", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "华山派弟子", "description": "华山派大弟子，爱酒也爱结交江湖朋友，常因性情疏放与门规冲突。"},
  {"id": "CN-SMP-002", "rarity": "UR", "name": "任盈盈", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "日月神教圣姑", "description": "在日月神教颇有声望，擅长音律，待亲近的人有一份细密的关照。", "aliases": "圣姑"},
  {"id": "CN-SMP-003", "rarity": "SSR", "name": "岳不群", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "华山派掌门", "description": "执掌华山派，教导令狐冲等弟子，在各派争衡中重视华山的名声与地位。", "aliases": "君子剑"},
  {"id": "CN-SMP-004", "rarity": "SSR", "name": "林平之", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "福威镖局少主", "description": "福威镖局的年轻继承人，出身镖门，家门的风波推动他踏入武林。"},
  {"id": "CN-SMP-005", "rarity": "SSR", "name": "东方不败", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "日月神教教主", "description": "掌管日月神教的武学高手，在教中地位显赫，以非同寻常的身手震动江湖。"},
  {"id": "CN-SMP-006", "rarity": "SSR", "name": "任我行", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "日月神教前教主", "description": "任盈盈之父，性情强横，好论天下武林人物，擅长吸星大法。"},
  {"id": "CN-SMP-007", "rarity": "SSR", "name": "风清扬", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "华山派前辈", "description": "在华山隐居的剑术高人，以武学见解和独孤九剑影响新一辈习剑者。"},
  {"id": "CN-SMP-008", "rarity": "SSR", "name": "仪琳", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "恒山派弟子", "description": "善良而坦诚的恒山小师妹，对在江湖中遇见的人怀有自己的牵挂。"},
  {"id": "CN-SMP-009", "rarity": "SSR", "name": "向问天", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "日月神教高手", "description": "行事果断的神教人物，江湖中少有畏惧，对任我行一系情义深重。", "aliases": "天王老子"},
  {"id": "CN-SMP-010", "rarity": "SSR", "name": "宁中则", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "华山派师长", "description": "岳不群的妻子，也是华山弟子敬重的师长，待人坦率而讲情义。", "aliases": "宁女侠"},
  {"id": "CN-SMP-011", "rarity": "SSR", "name": "岳灵珊", "workId": "CN-SMP", "characterType": "虚构角色", "identity": "华山弟子", "description": "她随父母在华山练剑，与师兄们一同长大。"},

  // 天龙八部
  {"id": "CN-DMS-001", "rarity": "UR", "name": "乔峰", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "丐帮帮主", "description": "素有威望的丐帮高手，重义善战，自己的身世却成为江湖纷争的焦点。", "aliases": "萧峰"},
  {"id": "CN-DMS-002", "rarity": "UR", "name": "段誉", "workId": "CN-DMS", "characterType": "历史原型", "identity": "大理王子", "description": "自大理出游的年轻王子，原本更爱读书和谈佛理，在江湖上屡遇武学奇缘。"},
  {"id": "CN-DMS-003", "rarity": "UR", "name": "虚竹", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "少林僧人", "description": "敦厚朴实的少林僧人，习惯依寺中规矩行事，却屡被意外卷入江湖。"},
  {"id": "CN-DMS-004", "rarity": "SSR", "name": "阿朱", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "慕容家侍女", "description": "在姑苏慕容家长大，熟悉易容之术，对身边人的心思格外敏锐。"},
  {"id": "CN-DMS-005", "rarity": "SSR", "name": "王语嫣", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "武学博闻者", "description": "熟记许多门派的招式和渊源，能在旁观时认出常人难辨的武学。"},
  {"id": "CN-DMS-006", "rarity": "SSR", "name": "慕容复", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "姑苏慕容氏传人", "description": "姑苏慕容家的少主，擅长借力反制，背负振兴家族的愿望。", "aliases": "南慕容"},
  {"id": "CN-DMS-007", "rarity": "SSR", "name": "阿紫", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "星宿派弟子", "description": "从星宿派走入江湖，机灵而任性，擅用门中毒物和暗器。"},
  {"id": "CN-DMS-008", "rarity": "SSR", "name": "鸠摩智", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "吐蕃国师", "description": "兼通讲经与习武的吐蕃名僧，极想领略各地的上乘武学。", "aliases": "大轮明王"},
  {"id": "CN-DMS-009", "rarity": "SSR", "name": "丁春秋", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "星宿派掌门", "description": "星宿派的创立者，以毒功震慑门人，身边常聚着争相奉承的弟子。", "aliases": "星宿老怪"},
  {"id": "CN-DMS-010", "rarity": "SSR", "name": "天山童姥", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "灵鹫宫主人", "description": "常居天山灵鹫宫，辈分极高，对山下群雄颇有号召力。"},
  {"id": "CN-DMS-011", "rarity": "SSR", "name": "扫地僧", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "少林寺藏经阁老僧", "description": "藏经阁里日常扫地的老僧，对访客练过的武功一清二楚。", "aliases": "无名老僧"},
  {"id": "CN-DMS-012", "rarity": "SSR", "name": "段延庆", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "四大恶人之首", "description": "他拄杖行走，以腹语说话，始终记得自己与大理段氏的旧账。", "aliases": "恶贯满盈"},
  {"id": "CN-DMS-013", "rarity": "SSR", "name": "萧远山", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "契丹武人", "description": "雁门关的一场伏击牵动了他的家人与往后的行踪。"},
  {"id": "CN-DMS-014", "rarity": "SSR", "name": "慕容博", "workId": "CN-DMS", "characterType": "虚构角色", "identity": "姑苏慕容氏前辈", "description": "慕容氏的复国旧志传到他手里，也牵出了多年前的江湖纷争。"},

  // 鹿鼎记
  {"id": "CN-DCE-001", "rarity": "UR", "name": "韦小宝", "workId": "CN-DCE", "characterType": "虚构角色", "identity": "市井少年", "description": "在扬州市井长大，机警善变，阴差阳错进入宫廷，周旋于朝廷和江湖之间。", "aliases": "小桂子"},
  {"id": "CN-DCE-002", "rarity": "SSR", "name": "康熙", "workId": "CN-DCE", "characterType": "历史人物", "identity": "清朝皇帝", "description": "小说中的少年皇帝在宫中遇到韦小宝，既待他亲近，也须应对复杂的朝局。", "aliases": "玄烨、小玄子"},
  {"id": "CN-DCE-003", "rarity": "SSR", "name": "陈近南", "workId": "CN-DCE", "characterType": "虚构角色", "identity": "天地会总舵主", "description": "天地会的领袖，重视江湖义气，与韦小宝结下师徒关系。"},
  {"id": "CN-DCE-004", "rarity": "SSR", "name": "鳌拜", "workId": "CN-DCE", "characterType": "历史人物", "identity": "清廷辅政大臣", "description": "小说中的清廷权臣，依靠军功和威望在朝中握有重权。"},
  {"id": "CN-DCE-005", "rarity": "SSR", "name": "双儿", "workId": "CN-DCE", "characterType": "虚构角色", "identity": "庄家侍女", "description": "来自庄家的年轻女子，懂武艺也善照料人，常在变故中和韦小宝互相照应。"},
  {"id": "CN-DCE-006", "rarity": "SSR", "name": "建宁公主", "workId": "CN-DCE", "characterType": "历史原型", "identity": "清宫公主", "description": "在宫中长大的公主，行事大胆好动，与韦小宝的来往时常打破宫中常规。"},
  {"id": "CN-DCE-007", "rarity": "SSR", "name": "苏荃", "workId": "CN-DCE", "characterType": "虚构角色", "identity": "神龙教教主夫人", "description": "在神龙教中负责许多事务，处事敏锐，懂得如何在教中复杂关系里立足。"},
  {"id": "CN-DCE-008", "rarity": "SSR", "name": "沐剑屏", "workId": "CN-DCE", "characterType": "虚构角色", "identity": "沐王府郡主", "description": "云南沐王府的年轻郡主，待人直率真诚，随府中人物进入京城风波。", "aliases": "小郡主"},
  {"id": "CN-DCE-009", "rarity": "SSR", "name": "方怡", "workId": "CN-DCE", "characterType": "虚构角色", "identity": "沐王府门人", "description": "与沐王府渊源深厚，遇事冷静，在京城行动中结识韦小宝。"},
  {"id": "CN-DCE-010", "rarity": "SSR", "name": "洪安通", "workId": "CN-DCE", "characterType": "虚构角色", "identity": "神龙教教主", "description": "掌管神龙岛上的教众，以武艺与严苛规矩维系自己的统治。"},

  // 碧血剑
  {"id": "CN-RSS-001", "rarity": "UR", "name": "袁承志", "workId": "CN-RSS", "characterType": "虚构角色", "identity": "华山派侠客", "description": "袁崇焕之子，自幼在华山学艺，下山后面对江湖与时局的双重考验。"},
  {"id": "CN-RSS-002", "rarity": "SSR", "name": "夏青青", "workId": "CN-RSS", "characterType": "虚构角色", "identity": "江湖侠女", "description": "自温家长大的女子，性情爽利，对自己的身世和江湖来往颇有主见。", "aliases": "温青青"},
  {"id": "CN-RSS-003", "rarity": "SSR", "name": "阿九", "workId": "CN-RSS", "characterType": "历史原型", "identity": "明朝公主", "description": "在宫廷与江湖间往来的少女，举止端庄，身世与明末皇室密切相连。", "aliases": "长平公主、九难", "relatedWorks": "鹿鼎记"},
  {"id": "CN-RSS-004", "rarity": "SSR", "name": "穆人清", "workId": "CN-RSS", "characterType": "虚构角色", "identity": "华山派掌门", "description": "华山派的剑术名家，以师父身份指点袁承志武艺和行走江湖的规矩。", "aliases": "神剑仙猿"},
  {"id": "CN-RSS-005", "rarity": "SSR", "name": "夏雪宜", "workId": "CN-RSS", "characterType": "虚构角色", "identity": "江湖剑客", "description": "因金蛇剑和独门手法得名，行踪与旧事牵引着温家及江湖后辈。", "aliases": "金蛇郎君"},
  {"id": "CN-RSS-006", "rarity": "SSR", "name": "何铁手", "workId": "CN-RSS", "characterType": "虚构角色", "identity": "五毒教教主", "description": "五毒教的年轻掌门，善用毒物与铁钩，后来也以另一名字行走江湖。", "aliases": "何惕守", "relatedWorks": "鹿鼎记"},
  {"id": "CN-RSS-007", "rarity": "SSR", "name": "温仪", "workId": "CN-RSS", "characterType": "虚构角色", "identity": "温家女子", "description": "出身温家，和夏雪宜的往事牵连两家旧怨，也是夏青青的母亲。"},
  {"id": "CN-RSS-008", "rarity": "SSR", "name": "玉真子", "workId": "CN-RSS", "characterType": "虚构角色", "identity": "铁剑门高手", "description": "精于剑法的道士，与铁剑门旧人多有纠葛，也参与明末江湖纷争。"},
  {"id": "CN-RSS-009", "rarity": "SSR", "name": "归辛树", "workId": "CN-RSS", "characterType": "虚构角色", "identity": "华山派高手", "description": "穆人清的弟子，拳法精深，与妻子在中原一带行走江湖。", "aliases": "神拳无敌", "relatedWorks": "鹿鼎记"},

  // 书剑恩仇录
  {"id": "CN-BTS-001", "rarity": "UR", "name": "陈家洛", "workId": "CN-BTS", "characterType": "虚构角色", "identity": "红花会总舵主", "description": "出身书香之家，兼好诗文和武艺，年轻时便担负起红花会的事务。"},
  {"id": "CN-BTS-002", "rarity": "SSR", "name": "霍青桐", "workId": "CN-BTS", "characterType": "虚构角色", "identity": "部族首领之女", "description": "熟悉部族与边地情势，擅于谋划和领队，与红花会人物有过合作。", "aliases": "翠羽黄衫"},
  {"id": "CN-BTS-003", "rarity": "SSR", "name": "香香公主", "workId": "CN-BTS", "characterType": "虚构角色", "identity": "部族首领之女", "description": "霍青桐的妹妹，待人真挚，因与陈家洛的相遇走入朝廷和红花会的纷争。", "aliases": "喀丝丽"},
  {"id": "CN-BTS-004", "rarity": "SSR", "name": "乾隆", "workId": "CN-BTS", "characterType": "历史人物", "identity": "清朝皇帝", "description": "小说把这位清朝皇帝写入红花会的纷争，也为他和陈家洛安排了特殊的身世联系。", "aliases": "弘历"},
  {"id": "CN-BTS-005", "rarity": "SSR", "name": "赵半山", "workId": "CN-BTS", "characterType": "虚构角色", "identity": "红花会首领", "description": "红花会排行第三的当家，擅使暗器与太极拳，待会中同伴颇有长者风范。", "aliases": "千臂如来", "relatedWorks": "飞狐外传"},
  {"id": "CN-BTS-006", "rarity": "SSR", "name": "无尘道长", "workId": "CN-BTS", "characterType": "虚构角色", "identity": "红花会首领", "description": "红花会的二当家，以快剑闻名，临阵行动果断。", "aliases": "追魂夺命剑"},
  {"id": "CN-BTS-007", "rarity": "SSR", "name": "文泰来", "workId": "CN-BTS", "characterType": "虚构角色", "identity": "红花会首领", "description": "红花会的四当家，掌法刚猛，为人重义，与妻子骆冰一同行走江湖。", "aliases": "奔雷手"},
  {"id": "CN-BTS-008", "rarity": "SSR", "name": "骆冰", "workId": "CN-BTS", "characterType": "虚构角色", "identity": "红花会首领", "description": "红花会的一位当家，刀法灵活，熟悉同伴间的联络与救援。", "aliases": "鸳鸯刀"},
  {"id": "CN-BTS-009", "rarity": "SSR", "name": "余鱼同", "workId": "CN-BTS", "characterType": "虚构角色", "identity": "红花会首领", "description": "带着金笛行走江湖的年轻会众，书生气十足，也有过人的武艺。", "aliases": "金笛秀才"},
  {"id": "CN-BTS-010", "rarity": "SSR", "name": "李沅芷", "workId": "CN-BTS", "characterType": "虚构角色", "identity": "官家小姐", "description": "官员李可秀的女儿，向陆菲青学过武艺，对江湖生活颇有好奇心。"},

  // 东方快车谋杀案
  {"id": "INT-OE-001", "rarity": "UR", "name": "赫尔克里·波洛", "workId": "INT-OE", "characterType": "虚构角色", "identity": "比利时侦探", "description": "大雪截停了列车。波洛开始逐个询问车厢里的乘客。", "aliases": "波洛、Hercule Poirot"},
  {"id": "INT-OE-002", "rarity": "SSR", "name": "玛丽·德贝纳姆", "workId": "INT-OE", "characterType": "虚构角色", "identity": "家庭教师", "description": "东行归来的途中，她与一群陌生人被大雪困在同一趟车上。", "aliases": "Mary Debenham"},
  {"id": "INT-OE-003", "rarity": "SSR", "name": "拉特切特", "workId": "INT-OE", "characterType": "虚构角色", "identity": "东方快车乘客", "description": "登车之后，他主动找波洛商量一件关系到自身安危的事。", "aliases": "Ratchett"},

  // 无人生还
  {"id": "INT-AN-001", "rarity": "SSR", "name": "维拉·克莱索恩", "workId": "INT-AN", "characterType": "虚构角色", "identity": "受邀赴岛的年轻女子", "description": "她按约前往海岛上任，到了才发现雇主没有出面迎接。", "aliases": "Vera Claythorne"},
  {"id": "INT-AN-002", "rarity": "SSR", "name": "菲利普·隆巴德", "workId": "INT-AN", "characterType": "虚构角色", "identity": "受雇赴岛的冒险者", "description": "一份说得含糊的差事，让他和几名陌生人搭上了同一艘渡船。", "aliases": "Philip Lombard"},
  {"id": "INT-AN-003", "rarity": "SSR", "name": "沃格雷夫法官", "workId": "INT-AN", "characterType": "虚构角色", "identity": "退休法官", "description": "他以客人的身份登岛，仍习惯听完各方说法再作判断。", "aliases": "劳伦斯·沃格雷夫、Lawrence Wargrave"},

  // 尼罗河上的惨案
  {"id": "INT-DN-001", "rarity": "SSR", "name": "琳内特·里奇韦", "workId": "INT-DN", "characterType": "虚构角色", "identity": "继承大笔财产的年轻女子", "description": "新婚旅行把她带上尼罗河的游船，也带到了熟人面前。", "aliases": "Linnet Ridgeway"},
  {"id": "INT-DN-002", "rarity": "SSR", "name": "杰奎琳·德·贝尔福特", "workId": "INT-DN", "characterType": "虚构角色", "identity": "琳内特的旧友", "description": "她一路追到埃及，正好与那对新婚夫妇碰面。", "aliases": "Jacqueline de Bellefort"},

  // 谋杀启事
  {"id": "INT-MA-001", "rarity": "UR", "name": "简·马普尔", "workId": "INT-MA", "characterType": "虚构角色", "identity": "善于观察人情的业余侦探", "description": "村里的报纸刊登了一则古怪启事，马普尔留意起了附近几户人家的动静。", "aliases": "马普尔小姐、Jane Marple"},
  {"id": "INT-MA-002", "rarity": "SSR", "name": "莱蒂西娅·布莱克洛克", "workId": "INT-MA", "characterType": "虚构角色", "identity": "小围场宅邸主人", "description": "一则报纸启事把邻居们引到她家，她只好照常开门招呼来客。", "aliases": "Letitia Blacklock"},

  // 哈姆雷特
  {"id": "INT-HM-001", "rarity": "UR", "name": "哈姆雷特", "workId": "INT-HM", "characterType": "虚构角色", "identity": "丹麦王子", "description": "父王去世后，他从外地回到宫廷，发现连熟人也变得难以信任。", "aliases": "Hamlet"},
  {"id": "INT-HM-002", "rarity": "SSR", "name": "奥菲莉娅", "workId": "INT-HM", "characterType": "虚构角色", "identity": "波洛涅斯之女", "description": "父亲和兄长对她与王子的来往各有意见，她得在宫廷里维系自己的判断。", "aliases": "Ophelia"},
  {"id": "INT-HM-003", "rarity": "SSR", "name": "克劳狄斯", "workId": "INT-HM", "characterType": "虚构角色", "identity": "丹麦国王", "description": "他刚戴上王冠，便要应付返乡的侄子与朝中的不安。", "aliases": "Claudius"},

  // 罗密欧与朱丽叶
  {"id": "INT-RJ-001", "rarity": "UR", "name": "罗密欧", "workId": "INT-RJ", "characterType": "虚构角色", "identity": "蒙太古家的青年", "description": "他混进仇家举办的舞会，在那里遇到了朱丽叶。", "aliases": "Romeo"},
  {"id": "INT-RJ-002", "rarity": "UR", "name": "朱丽叶", "workId": "INT-RJ", "characterType": "虚构角色", "identity": "凯普莱特家的女儿", "description": "家人忙着为她挑选婚事，她在舞会上有了自己的打算。", "aliases": "Juliet"},

  // 麦克白
  {"id": "INT-MB-001", "rarity": "UR", "name": "麦克白", "workId": "INT-MB", "characterType": "历史原型", "identity": "苏格兰贵族与将领（戏剧）", "description": "凯旋路上，三位女巫对他说起了一顶尚未戴上的王冠。", "aliases": "Macbeth"},
  {"id": "INT-MB-002", "rarity": "SSR", "name": "麦克白夫人", "workId": "INT-MB", "characterType": "历史原型", "identity": "麦克白的妻子（戏剧）", "description": "她读完丈夫寄来的信，开始准备接待即将到访的国王。", "aliases": "Lady Macbeth"},

  // 威尼斯商人
  {"id": "INT-MV-001", "rarity": "UR", "name": "鲍西娅", "workId": "INT-MV", "characterType": "虚构角色", "identity": "贝尔蒙特的女继承人", "description": "求婚者远道而来，她只能依照父亲留下的办法考验他们。", "aliases": "Portia"},
  {"id": "INT-MV-002", "rarity": "SSR", "name": "夏洛克", "workId": "INT-MV", "characterType": "虚构角色", "identity": "威尼斯的犹太放贷人", "description": "安东尼奥前来借款，他提出了一份出人意料的契约。", "aliases": "Shylock"},
  {"id": "INT-MV-003", "rarity": "SSR", "name": "安东尼奥", "workId": "INT-MV", "characterType": "虚构角色", "identity": "威尼斯商人", "description": "他的货船尚未归港，好友却急着用钱，于是他答应为对方担保。", "aliases": "Antonio"},
];
