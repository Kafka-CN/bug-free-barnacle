// Work-specific settings, ordinary occupations and original roster notes.
const books = [
 ["HIS-SG","三国演义","汉末三国","荆州城郊","军粮记账吏","粮车迟到时，翻出渡口的收据核对石数。","驿亭马夫","每逢换马，先把夜路危险的渡口说给信使听。",[]],
 ["HIS-SH","水浒传","北宋（小说设定）","山东梁山泊","渡口船夫","把水浅的地方标在篙上，好让夜船避过芦根。","山寨炊事人","灶膛余火未熄，下一班巡山人的饭已经下锅。",[
 ["宋江","UR","梁山首领","聚义厅里的每一张交椅，都牵着一段他须照顾的情义。"],["林冲","UR","禁军教头","一杆花枪随他从东京走到雪夜的山神庙。"],["鲁智深","SSR","行脚僧人","见人受欺时，他向来很难袖手旁观。"],["武松","SSR","景阳冈打虎人","从景阳冈下来，他才发现自己的名字已走在前头。"]]],
 ["HIS-HL","红楼梦","架空古代","贾府大观园","园中花匠","春雨之后，先给低处的花圃挖一条排水沟。","藏书抄手","抄完一册诗稿，再对着底本细校人名。",[
 ["林黛玉","UR","潇湘馆诗人","花落潇湘馆时，她常将眼前景物写入诗中。"],["贾宝玉","UR","怡红院公子","旁人催他读仕途文章，他更惦念园中人的喜悲。"],["薛宝钗","SSR","蘅芜苑主人","诗社聚会时，她的诗与待人的分寸一样引人留意。"],["王熙凤","SSR","荣国府管家","府里的账目与人情，她都得一并理清。"]]],
 ["FAN-XY","西游记","唐代神魔世界","西行山路","山路向导","雨后循石刻辨认岔路，替过客找到歇脚的驿舍。","斋棚伙计","把新盛的清粥留给翻山而来的行脚人。",[
 ["孙悟空","UR","护法行者","山路看似平静，他却总要再辨一辨来客的真身。"],["唐僧","UR","取经僧人","每过一处关隘，他都把西行的志愿再坚定一分。"],["猪八戒","SSR","取经人","肩上的钉耙伴着他走过村庄和荒岭。"],["沙悟净","SSR","取经人","过了流沙河，他便一路护送师父西行。"]]],
 ["FAN-LO","指环王","中土第三纪元末","中土驿道","驿站信使","沿旧道运送书信时，把断桥的位置也记在羊皮纸上。","行旅补给员","每天按下一处水源的距离，替旅人分装干粮。",[
 ["弗罗多","UR","持戒者","离开夏尔后，他要背负一件比行囊更沉重的托付。"],["甘道夫","UR","巫师","他穿行于各地，设法让分散的盟友共抗阴影。"],["山姆","SSR","园丁","即使远离家乡，他也记得园里的泥土与种子。"],["阿拉贡","SSR","游侠","在王者与游侠的身份之间，他选择先保护同行的人。"]]],
 ["FAN-HP","哈利·波特","二十世纪末魔法世界","英国魔法校园","魔药园艺员","按月相记录温室苗床的变化，免得采错药叶。","魔法书修补员","遇到自行翻页的旧书，要先把松脱的书脊固定好。",[
 ["哈利·波特","UR","格兰芬多学生","在霍格沃茨，他第一次找到愿意并肩面对危险的朋友。"],["赫敏·格兰杰","UR","学生巫师","她总能从读过的书里找出帮助朋友的线索。"],["罗恩·韦斯莱","SSR","学生巫师","面对棋盘时，他比平时更能看清下一步的代价。"],["米勒娃·麦格","SSR","变形术教授","她对课堂纪律的要求，和她保护学生的决心一样坚定。"]]]
];
export const historicalWorks={}, fantasyWorks={}, expansionCards=[], expansionOriginals=[];
export const previousHistory=["CN-LYC","CN-TWC","CN-MNG"];
for(const [id,title,era,region,job,story,second,other,cast] of books){
  const history=id.startsWith("HIS");
  const west=["FAN-LO","FAN-HP"].includes(id);
  const names=west?{order:"given-first",given:["艾琳","埃文","米拉","诺拉"],family:["灰桥","石溪","榆木","西岸"]}:{order:"family-first",family:["陆","陶","温","柳","裴","宋"],given:["怀川","知秋","明远","春和","青禾","云舒"]};
  (history?historicalWorks:fantasyWorks)[id]={title,source:title,profiles:[{id,era,region,names,occupations:[{title:job,experiences:[story]},{title:second,experiences:[other]}]}]};
  cast.forEach(([name,rarity,identity,description],i)=>expansionCards.push({id:id+"-00"+(i+1),workId:id,name,rarity,identity,description,characterType:id==="HIS-SG"?"历史人物（小说形象）":"文学角色"}));
  expansionOriginals.push([id,id,({"HIS-SG":"秦守仓","HIS-SH":"邹芦生","HIS-HL":"许园青","FAN-XY":"石听泉","FAN-LO":"贝伦·苇岸","FAN-HP":"露西·灰藤"})[id],job,story]);
}
