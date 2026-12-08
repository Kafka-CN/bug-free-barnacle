// Names and life details are original, setting-inspired material for generated residents.
const centralSurnames = [
  "陈", "林", "许", "沈", "陆", "顾", "周", "吴",
  "郑", "何", "冯", "钱", "曹", "梁", "范", "邵",
];
const northernSurnames = [
  "赵", "孙", "李", "丁", "周", "王", "郑", "武",
  "杜", "孟", "石", "郭", "田", "任", "薛", "贺",
];

const songNames = {
  order: "family-first",
  family: centralSurnames,
  given: [
    "安之", "守常", "应春", "新禾", "承平", "青篱", "松年", "竹青",
    "宜宁", "长顺", "素云", "春生", "小满", "桂枝", "元吉", "成礼",
  ],
};
const northernSongNames = {
  order: "family-first",
  family: northernSurnames,
  given: [
    "宽厚", "行简", "永宁", "长庚", "秋禾", "玉娘", "春燕", "庆年",
    "兴业", "素秋", "守俭", "怀信", "令芳", "望之", "端成", "余庆",
  ],
};
const mingNames = {
  order: "family-first",
  family: northernSurnames,
  given: [
    "守义", "允成", "学礼", "仲和", "成业", "兴善", "长贵", "连升",
    "秀兰", "桂娘", "阿杏", "梅生", "顺良", "青禾", "二成", "大有",
  ],
};
const lateYuanNames = {
  order: "family-first",
  family: centralSurnames,
  given: [
    "信成", "应祥", "添福", "叶青", "文顺", "寿良", "桂香", "三保",
    "英娘", "初成", "天佑", "春耕", "福娘", "瑞禾", "来兴", "兴德",
  ],
};
const earlyQingNames = {
  order: "family-first",
  family: northernSurnames,
  given: [
    "存厚", "其顺", "有庆", "庆福", "安良", "庆元", "守和", "遇春",
    "梅玉", "春巧", "云卿", "素心", "长发", "桂珍", "启荣", "安泰",
  ],
};
const lowerYangtzeNames = {
  order: "family-first",
  family: centralSurnames,
  given: [
    "来福", "喜生", "桂荣", "宜春", "安平", "小雪", "庆和", "阿桃",
    "如意", "素荷", "秋绫", "正清", "惠娘", "惠安", "丰年", "长青",
  ],
};
const steppeNames = {
  order: "given-only",
  family: [],
  given: [
    "朝鲁", "阿木尔", "哈日", "乌力吉", "孟和", "巴雅尔", "哈丹", "阿古拉",
    "苏和", "乌兰", "格日勒", "特木尔", "巴特尔", "阿拉坦", "额尔敦", "那仁",
  ],
};
const daliNames = {
  order: "family-first",
  family: [
    "高", "董", "段", "杨", "白", "张", "李", "王",
    "何", "赵", "周", "罗", "苏", "陶", "蒋", "马",
  ],
  given: [
    "阿泉", "春畦", "秀枝", "有良", "文寿", "玉泉", "守山", "来安",
    "平生", "细雨", "映莲", "阿桐", "永和", "永良", "秀云", "得顺",
  ],
};
const oasisNames = {
  order: "given-only",
  family: [],
  given: [
    "伊斯玛仪", "艾合买提", "木合买提", "玉素甫", "阿不都拉", "艾力",
    "沙迪克", "哈桑", "哈里木", "苏来曼", "马木提", "伊卜拉音",
    "阿依莎", "古丽", "玛依努尔", "孜巴",
  ],
};

export const jinYongWorks = {
  "CN-EGL": {
    title: "射雕英雄传",
    source: "https://tibet.overdrive.com/media/12857858",
    profiles: [
      {
        id: "mongolian-steppe",
        era: "十三世纪初",
        region: "蒙古草原",
        names: steppeNames,
        occupations: [
          { title: "牧马人", experiences: ["夜里听出哪匹马踢翻了拴桩，披衣去把它领回。", "春风刮过枯草原时，总先把小马驹赶到背风的洼地。"] },
          { title: "擀毡匠", experiences: ["把新剪的羊毛搓洗干净，和邻人牵着毡卷来回滚动。", "旧毡帐的下沿最先受潮，总挑晴天揭开重缝。"] },
          { title: "草原铁匠", experiences: ["跟着营地迁徙，炉子拆开后能分装在两匹驮马上。", "替牧人修短刀和马具，报酬常是一袋干酪或一卷羊毛。"] },
          { title: "羊群看护人", experiences: ["顺着地上的羊粪找回走散的几只羔羊。", "河水一涨，就改带羊群去浅滩下游饮水。"] },
        ],
      },
      {
        id: "southern-song-river-town",
        era: "南宋后期",
        region: "江南水乡（市镇取景）",
        names: songNames,
        occupations: [
          { title: "渡船船工", experiences: ["丰水时把渡口往上游挪几丈，免得船被回流带偏。", "替两岸村民捎话，从不收急着请郎中那一趟的船钱。"] },
          { title: "草席织工", experiences: ["收来的席草要先按粗细分开，细草留给枕席收边。", "梅雨一到，整屋草席都得垫高，免得半夜返潮。"] },
          { title: "食肆灶工", experiences: ["清早把鱼市剩下的碎鱼熬汤，照例给孩子们盛得稠些。", "忙过中午才吃自己的那一碗饭，锅里余下的汤也照价卖。"] },
          { title: "鱼市挑夫", experiences: ["过桥时把两只鱼筐轻轻往里收，给迎面的人让路。", "雨天要用稻草垫上滑石板，免得清早头一担就摔了。"] },
        ],
      },
    ],
  },
  "CN-CND": {
    title: "神雕侠侣",
    source: "https://www.heritagemuseum.gov.hk/tc/resources/past_events/renzhe.html",
    profiles: [
      {
        id: "xiangyang-outskirts",
        era: "南宋末年",
        region: "襄阳城郊",
        names: songNames,
        occupations: [
          { title: "灯油摊贩", experiences: ["入夜前给巷口铺户量油，空瓶都串在一根麻绳上。", "梅雨里灯芯不好晾，就在自家灶边多烘一阵。"] },
          { title: "城郊菜农", experiences: ["进城卖菜前从井里汲水，洗掉叶根沾着的黄泥。", "遇上城门闭得早，卖剩的菜就捎去换一天的柴。"] },
          { title: "城门车匠", experiences: ["大车过门洞有异响，就从轮毂露出的木屑辨认松动处。", "临近收摊仍留一副旧车轴，供急着出城的客人换用。"] },
          { title: "水边篾匠", experiences: ["把竹条刮出内外两面，较韧的那一面留给鱼篓提梁。", "城里有人来订菜篮，也有人拿去年的旧筐换一回修补。"] },
        ],
      },
    ],
  },
  "CN-HSW": {
    title: "倚天屠龙记",
    source: "https://www.hkpl.gov.hk/sc/common/attachments/hkcl/resources/resources_lr_04.pdf#page=9",
    profiles: [
      {
        id: "late-yuan-ford",
        era: "元末",
        region: "江淮渡镇（取景设定）",
        names: lateYuanNames,
        occupations: [
          { title: "渡口茶棚伙计", experiences: ["一早烧两锅水，第一锅洗茶盏，第二锅留给等船的人。", "大雨耽误渡船时，把长凳挪进棚里让行客借坐。"] },
          { title: "磨坊帮工", experiences: ["先听出石磨哪边压得过重，才敢把整袋谷子倒下去。", "粮价涨了，帮邻居留少许糠皮，拌进家里养鸡的食里。"] },
          { title: "铁锅修补匠", experiences: ["在檐下排开待补的铁锅，按锅底裂口的长短分活。", "补完锅先盛水验一遍，远路的客人不用再来找漏处。"] },
          { title: "运粮车脚夫", experiences: ["路过多水的田段就解下一半粮袋，分两趟推车。", "入镇前把草绳再紧一遍，沾了雨的袋子不能挨着干粮。"] },
        ],
      },
    ],
  },
  "CN-SMP": {
    title: "笑傲江湖",
    source: "https://www.hkpl.gov.hk/sc/common/attachments/hkcl/resources/resources_lr_04.pdf#page=13",
    profiles: [
      {
        id: "wuxia-foothill-market",
        era: "架空古代（不锁定朝代）",
        region: "山麓集镇（取景设定）",
        names: {
          order: "family-first",
          family: northernSurnames,
          given: [
            "守拙", "松声", "行远", "宁之", "友成", "望山", "长安", "云归",
            "林泉", "秋原", "禾生", "青岚", "小荷", "春宁", "香芹", "月枝",
          ],
        },
        occupations: [
          { title: "蒸饼铺伙计", experiences: ["逢集天未亮就蒸第一笼，给走山路的人包两张热饼。", "等最后一笼出灶，才收拾压在案板下面的面钱。"] },
          { title: "修伞匠", experiences: ["常有人顶着破伞来赶集，换一截竹骨还能撑到下山。", "给老客修伞只记修补位置，把原来磨旧的伞柄留着。"] },
          { title: "山路樵夫", experiences: ["入秋后改走向阳坡，把晾透的松枝分成小捆。", "遇见行路人问水源，便指给他们自己早晨取水的石泉。"] },
          { title: "纸墨铺帮工", experiences: ["把习字纸裁成能塞进行囊的小张，留给外地来客。", "柜角常备松烟墨，雨季得天天翻看，免得盒里发霉。"] },
        ],
      },
    ],
  },
  "CN-DMS": {
    title: "天龙八部",
    source: "https://opac.cdclib.cn/opac/book/1002906863?flag=printer&view=simple",
    profiles: [
      {
        id: "northern-song-market",
        era: "北宋后期",
        region: "中原州县（取景设定）",
        names: northernSongNames,
        occupations: [
          { title: "香药铺伙计", experiences: ["开门先把香药包挨个称过，记下哪些料受了潮。", "乡客拿错纸包时，往往认得出来，只因每种货的纸结扎法不同。"] },
          { title: "驴车车夫", experiences: ["按路上泥坑的深浅换走法，尽量不给同车婴孩颠醒。", "上坡前让乘客下来走一截，把省出的力气留给驴。"] },
          { title: "酒坊挑水人", experiences: ["邻井水淡，城边泉水甜，酿酒师只让自己挑后者。", "寒天木桶结冰，先拿温水把桶沿焐开才好盖严。"] },
          { title: "瓦匠", experiences: ["领着帮工替人铺屋脊，先把晾好的瓦按颜色排一遍。", "下雨后跑去看修过的屋子，听主人说还漏在哪一间。"] },
        ],
      },
      {
        id: "dali-town",
        era: "北宋后期·大理国",
        region: "大理城郊（汉字姓名）",
        names: daliNames,
        occupations: [
          { title: "山道运盐人", experiences: ["每回上路都把盐袋缝口朝上，两边各留一袋干草防潮。", "过坡时听见铃声停了，便回头看看哪匹驮畜落了队。"] },
          { title: "湖边种蒜人", experiences: ["水退后才去整畦，赶在下一场大雨前把青苗分好。", "卖剩的蒜带回家挂在檐下，等山里来客用柴换。"] },
          { title: "陶器摊主", experiences: ["把易磕的陶碗垫上稻草，再装进从坡下背来的篓子。", "遇见母亲带孩子来买碗，先请孩子挑自己拿得稳的那一只。"] },
          { title: "石阶修工", experiences: ["村路总被雨冲出浅沟，选到合手的石片就顺道挑回。", "把最高一级凿低半寸，邻家老人过坡便能少歇一趟。"] },
        ],
      },
    ],
  },
  "CN-DCE": {
    title: "鹿鼎记",
    source: "https://www.hkpl.gov.hk/sc/common/attachments/hkcl/resources/resources_lr_04.pdf#page=16",
    profiles: [
      {
        id: "early-qing-capital",
        era: "清初·康熙年间",
        region: "京城街巷",
        names: earlyQingNames,
        occupations: [
          { title: "糊窗纸工", experiences: ["寒风一起，胡同里的糊窗活就能从这头排到那头。", "给老人家糊窗时特留半扇较透亮的窗纸，白天做针线看得清。"] },
          { title: "杂货店伙计", experiences: ["早班替掌柜清点粗盐、灯油和蜡烛，账末另写赊了几家。", "街上刮土最厉害的一阵，就挑着小窗把买好的货递出去。"] },
          { title: "修弦匠", experiences: ["把断弦收好带回去，和新线比粗细才知道该配哪一股。", "来客取琴时常当场试一曲，这一会儿街上倒显得安静。"] },
          { title: "骡车车脚", experiences: ["出城前从车轴上扒掉旧泥，才好看木头有没有松裂。", "帮常走的运货客留住车位，到了收摊时也愿意再等一刻。"] },
        ],
      },
      {
        id: "yangzhou-canal",
        era: "清初·康熙年间",
        region: "扬州运河沿岸",
        names: lowerYangtzeNames,
        occupations: [
          { title: "运河缆工", experiences: ["冬天靠麻绳磨过手的感觉辨认哪一道缆快要断。", "客船靠岸太快时先叫孩子退开，再帮船家接绳。"] },
          { title: "油饼摊主", experiences: ["码头晚市散后才有空坐下，把漏在筐底的小饼拾给邻家小狗。", "从灶上铲第一张饼时，总能听见隔街茶馆有人拍醒木。"] },
          { title: "染坊漂洗工", experiences: ["风向不对就晒不干料子，只能搬进院里另搭竹架。", "洗完一垛布后分得清哪桶清水可再用，能替同屋省一趟挑水。"] },
          { title: "货船伙房帮工", experiences: ["夜里起雾便提早点火熬粥，让等天亮起航的人先暖暖手。", "学会借停船时间淘米，可以少让一锅湿柴呛进船舱。"] },
        ],
      },
    ],
  },
  "CN-RSS": {
    title: "碧血剑",
    source: "https://www.hkpl.gov.hk/sc/common/attachments/hkcl/resources/resources_lr_04.pdf#page=17",
    profiles: [
      {
        id: "late-ming-huashan",
        era: "明末·崇祯年间",
        region: "华山山麓（村落取景）",
        names: mingNames,
        occupations: [
          { title: "山脚脚店店工", experiences: ["有客准备天不亮上山，就把干粮和热水提前放在门旁。", "下雨后柴不干，烧火时把昨夜留下的一小束松枝塞在锅底。"] },
          { title: "山坡种麦人", experiences: ["寒雨泡坏上坡的种子，便和邻人商量下一季谁家多分一些。", "地边的石坎年年挪动，修好后才敢让孩子牵骡子下来。"] },
          { title: "编背篓匠", experiences: ["背篓常磨断肩带，替出远门的人将接缝多扣一道。", "收竹子不只挑挺直的，稍弯的那截反而适合做提拎处。"] },
          { title: "山路向导", experiences: ["只带行客沿村路进出，出发前先去泉旁看看水位。", "遇见山雾落到石梁上，宁可一起在路亭等风过去。"] },
        ],
      },
      {
        id: "late-ming-beijing",
        era: "明末·崇祯年间",
        region: "北京顺天府",
        names: mingNames,
        occupations: [
          { title: "旧衣铺改衣工", experiences: ["城里有客来换冬衣，便多留一批还扛风的旧棉絮。", "裁下的细布头攒在小盒里，给怕磨脚的孩子垫鞋里。"] },
          { title: "磨刀人", experiences: ["傍晚出巷时把磨石倒干净，藏好明早出门要用的砂泥。", "传来有路段不安稳的消息，就把沿街揽活改到熟人店门前。"] },
          { title: "烧水店伙计", experiences: ["煤省着添，先把壶里的余热让给门口隔夜排队的人。", "新来的学徒不懂听开水声，亲手教他辨认小泡和翻滚。"] },
          { title: "家具搬工", experiences: ["搬笨重家具前领人丈量门洞，宽一点都不敢凭眼猜。", "一整包麻绳用了许多年，绳头断了也舍不得全换。"] },
        ],
      },
    ],
  },
  "CN-BTS": {
    title: "书剑恩仇录",
    source: "https://www.hkpl.gov.hk/sc/common/attachments/hkcl/resources/resources_lr_04.pdf#page=11",
    profiles: [
      {
        id: "qianlong-lower-yangtze",
        era: "清·乾隆年间",
        region: "海宁与杭州一带",
        names: lowerYangtzeNames,
        occupations: [
          { title: "潮边渔篓匠", experiences: ["在岸边试过新篓能否放稳，才知道提梁还欠不欠力。", "涨潮前把竹篾都收到石阶上，天黑了再回去取。"] },
          { title: "绸庄验布人", experiences: ["同一批绸料换到窗边再看，才能分清是哪一匹掉了经线。", "边角料留着给布庄学徒练手，错一寸也不心疼。"] },
          { title: "湖岸茶贩", experiences: ["拎水时把水瓮口朝向背风处，少让湖岸的碎叶飘进去。", "雨天石阶打滑，就在近处支摊，把茶具摞在不积水的地方。"] },
          { title: "河埠账房学徒", experiences: ["替客商记下卸货时辰，有的收货人总比约好的晚半日。", "流过手里的纸票多，给老掌柜写字时便用最粗的那支笔。"] },
        ],
      },
      {
        id: "qianlong-western-oasis",
        era: "清·乾隆年间",
        region: "西域绿洲（市镇取景）",
        names: oasisNames,
        occupations: [
          { title: "绿洲果农", experiences: ["夏夜守着分水小沟，轮到自家园子时再把木板抬起。", "晒杏用竹帘隔开地上的尘，天起沙风就先收回屋里。"] },
          { title: "商旅驮工", experiences: ["货包装得不匀会磨伤骆驼背，每过一段都停下来摸摸衬垫。", "电光闪过远山时赶紧记下当日扎营处，翌晨好找回水路。"] },
          { title: "馕坊帮工", experiences: ["要等馕坑热透才把饼贴上去，火急时也不省这一道。", "外来的驮队走得早，第一批烤好的饼就按人头分着包。"] },
          { title: "清渠工", experiences: ["入冬检修沟道，几个邻里商量哪一段要先挖掉沉沙。", "记下被洪水冲走的石记号，第二年开渠才找得回旧界。"] },
        ],
      },
    ],
  },
};
