import type { Clue, ItemTemplate, QA, Story, Zone, Method, Category } from './types';

const c = (text: string, hard = false): Clue => ({ text, hard });
const qa = (q: string, a: string, wrong: string, clue: number): QA => ({ q, a, wrong, clue });

export const SOURCES = ['公交', '出租', '商场', '景区', '警务站', '学校', '群众', '企业', '地铁'] as const;

export const ITEMS: ItemTemplate[] = [
  { key: 'laorenji', name: '老人机', cat: '电子', source: '公交', place: '公交17路', tags: ['银灰色', '翻盖', '按键磨损', '橡皮筋'],
    clues: [c('通讯录里只有一个联系人：“女儿”', true), c('后盖内贴着一张写了门牌号的小纸条')],
    qa: [qa('通讯录里存了谁？', '只有“女儿”', '“老伴”', 0), qa('后盖里贴着什么？', '写门牌号的小纸条', '家人合影贴纸', 1)],
    zone: 'normal', cells: 1, value: 'mid', diff: 2, life: 10, story: 'S01' },
  { key: 'qianbao', name: '黑色钱包', cat: '包袋', source: '商场', place: '商场洗手间', tags: ['黑色', '皮质', '边角磨白', '拉链'],
    clues: [c('夹层里有一张旧电影票《第六感》', true), c('夹层里还有一张写给妻子的欠条')],
    qa: [qa('夹层里有什么票据？', '旧电影票', '地铁卡', 0), qa('还有什么手写的东西？', '一张欠条', '购物小票', 1)],
    zone: 'safe', cells: 1, value: 'high', diff: 1, life: 18, story: 'S02' },
  { key: 'yaoshi', name: '一串钥匙', cat: '钥匙', source: '群众', place: '公园长椅', tags: ['三把', '铜色', '小木牌', '掉漆'],
    clues: [c('木牌上刻着“302”', true), c('其中一把缠着红色胶带')],
    qa: [qa('木牌上刻着什么？', '302', '203', 0), qa('哪把钥匙有记号？', '缠红胶带的那把', '缠蓝胶带的那把', 1)],
    zone: 'normal', cells: 1, value: 'low', diff: 3, life: 10, story: 'S03' },
  { key: 'shuibei', name: '儿童水杯', cat: '玩具', source: '公交', place: '17路终点站', tags: ['粉色', '卡通兔子', '吸管杯'],
    clues: [c('杯底贴纸写着“朵朵”', true), c('杯盖内侧贴着幼儿园小班标签')],
    qa: [qa('杯底贴纸写着什么？', '朵朵', '乐乐', 0), qa('杯盖内侧有什么标记？', '幼儿园小班标签', '草莓贴纸', 1)],
    zone: 'normal', cells: 1, value: 'low', diff: 4, life: 10, story: 'S04' },
  { key: 'xiangji', name: '相机', cat: '电子', source: '景区', place: '景区观景台', tags: ['银色', '微单', '背带磨损', '海边挂坠'],
    clues: [c('存储卡里全是同一片海的照片'), c('机身底部刻着“金婚纪念”', true)],
    qa: [qa('存储卡里拍的是什么？', '同一片海', '雪山', 0), qa('机身底部刻着什么？', '金婚纪念', '生日快乐', 1)],
    zone: 'damp', cells: 2, value: 'high', diff: 2, life: 18, story: 'S05' },
  { key: 'huajing', name: '老花镜', cat: '其他', source: '群众', place: '菜市场', tags: ['黑框', '镜腿缠胶布', '旧'],
    clues: [c('镜腿用透明胶布缠了好几圈'), c('镜盒里放着一张菜摊价目卡', true)],
    qa: [qa('镜腿有什么特别？', '缠了胶布', '镶了金边', 0), qa('镜盒里放着什么？', '菜摊价目卡', '药盒', 1)],
    zone: 'normal', cells: 1, value: 'low', diff: 3, life: 10, story: 'S06' },
  { key: 'biyezheng', name: '毕业证', cat: '证件', source: '出租', place: '出租车后座', tags: ['红色封皮', '学士', '烫金'],
    clues: [c('学校名：城南理工大学，2024届', true), c('里面夹着一张明天上午九点的面试通知')],
    qa: [qa('毕业于哪所学校？', '城南理工大学', '城北师范大学', 0), qa('里面夹着什么？', '面试通知', '火车票', 1)],
    zone: 'normal', cells: 1, value: 'mid', diff: 2, life: 18, story: 'S07' },
  { key: 'shoubiji', name: '手写笔记本', cat: '书籍', source: '群众', place: '图书馆', tags: ['蓝色封皮', '线圈本', '贴满便利贴'],
    clues: [c('扉页没有名字，只写着“第47天”', true), c('最后一页写着“再试一次”')],
    qa: [qa('扉页写着什么？', '第47天', '第74天', 0), qa('最后一页写着什么？', '再试一次', '加油', 1)],
    zone: 'normal', cells: 1, value: 'low', diff: 4, life: 10, story: 'S08' },
  { key: 'zhuting', name: '助听器', cat: '电子', source: '群众', place: '社区医院', tags: ['肤色', '右耳', '小盒装'],
    clues: [c('外壳刻有编号“R-0473”', true), c('充电盒里夹着社区医院验配卡')],
    qa: [qa('外壳编号是多少？', 'R-0473', 'R-0437', 0), qa('盒里夹着什么？', '验配卡', '电池说明书', 1)],
    zone: 'safe', cells: 1, value: 'high', diff: 3, life: 18, story: 'S09' },
  { key: 'weijin', name: '围巾', cat: '衣物', source: '群众', place: '电影院', tags: ['浅灰色', '手织', '羊毛'],
    clues: [c('一角绣着一个“安”字', true), c('针脚里夹着一张便签：天冷多穿')],
    qa: [qa('绣的是哪个字？', '安', '平', 0), qa('便签写着什么？', '天冷多穿', '早点回家', 1)],
    zone: 'normal', cells: 1, value: 'low', diff: 3, life: 10, story: 'S10' },
  { key: 'qinhe', name: '小提琴盒', cat: '乐器', source: '地铁', place: '地铁站', tags: ['黑色', '硬壳', '金属扣', '贴纸'],
    clues: [c('盒内侧刻着学校旧编号“YY-212”', true), c('盒里有一份艺考准考证复印件')],
    qa: [qa('内侧刻着什么编号？', 'YY-212', 'YY-122', 0), qa('盒里有什么文件？', '准考证复印件', '乐谱', 1)],
    zone: 'damp', cells: 4, value: 'mid', diff: 2, life: 18, story: 'S11' },
  { key: 'jiezhi', name: '求婚戒指', cat: '首饰', source: '群众', place: '餐厅', tags: ['丝绒盒', '蓝色', '铂金'],
    clues: [c('盒里卡片：“谢谢你等我六年”', true), c('戒圈内侧刻着“L&Y”')],
    qa: [qa('卡片上写了什么？', '谢谢你等我六年', '谢谢你等我三年', 0), qa('戒圈内侧刻着什么？', 'L&Y', 'M&Y', 1)],
    zone: 'safe', cells: 1, value: 'rare', diff: 1, life: 18, story: 'S12' },
  { key: 'xueshengzheng', name: '学生证', cat: '证件', source: '学校', place: '校门口', tags: ['蓝色', '塑封', '照片褪色'],
    clues: [c('学号 2307-118', true), c('班级：高二(3)班')],
    qa: [qa('学号是多少？', '2307-118', '2307-181', 0), qa('在哪个班？', '高二(3)班', '高一(3)班', 1)],
    zone: 'normal', cells: 1, value: 'low', diff: 2, life: 18 },
  { key: 'erji', name: '蓝牙耳机', cat: '电子', source: '地铁', place: '地铁2号线', tags: ['白色', '充电盒', '有划痕'],
    clues: [c('充电盒内侧贴着字母贴“LJ”', true), c('盒盖挂绳孔里系着一根红绳')],
    qa: [qa('盒内贴着什么？', '字母“LJ”', '字母“JL”', 0), qa('挂绳孔上有什么？', '红绳', '黑绳', 1)],
    zone: 'normal', cells: 1, value: 'mid', diff: 3, life: 10 },
  { key: 'fanhe', name: '保温饭盒', cat: '日用', source: '商场', place: '美食广场', tags: ['浅绿色', '双层', '带勺'],
    clues: [c('盖子上用笔写着“少盐”', true), c('里面还有半盒没动的炒饭')],
    qa: [qa('盖子上写着什么？', '少盐', '多辣', 0), qa('盒里剩了什么？', '半盒炒饭', '一个苹果', 1)],
    zone: 'cold', cells: 1, value: 'low', diff: 2, life: 3 },
  { key: 'tuzi', name: '毛绒兔', cat: '玩具', source: '景区', place: '景区游乐场', tags: ['米白色', '一只耳朵折了', '旧'],
    clues: [c('脚底缝着名牌“小满”', true), c('肚子里有一只会响的小铃铛')],
    qa: [qa('脚底缝着什么？', '名牌“小满”', '名牌“糖糖”', 0), qa('肚子里有什么？', '小铃铛', '一张贴纸', 1)],
    zone: 'normal', cells: 1, value: 'low', diff: 4, life: 10 },
  { key: 'yusan', name: '长柄雨伞', cat: '日用', source: '公交', place: '公交32路', tags: ['深蓝色', '长柄', '木手柄'],
    clues: [c('手柄刻着“7号楼”', true), c('有一根伞骨弯了')],
    qa: [qa('手柄刻着什么？', '7号楼', '1号楼', 0), qa('伞有什么毛病？', '一根伞骨弯了', '伞面破了', 1)],
    zone: 'normal', cells: 1, value: 'low', diff: 3, life: 10 },
  { key: 'yinhangka', name: '银行卡', cat: '证件', source: '警务站', place: '派出所转交', tags: ['蓝色卡面', '磁条磨花', '带卡套'],
    clues: [c('卡面后四位是 6618', true), c('卡套里夹着一张公交卡')],
    qa: [qa('卡号后四位？', '6618', '6681', 0), qa('卡套里还有什么？', '公交卡', '会员卡', 1)],
    zone: 'safe', cells: 1, value: 'mid', diff: 2, life: 18 },
  { key: 'yumaoqiu', name: '羽毛球拍', cat: '其他', source: '学校', place: '体育馆', tags: ['黑红色', '拍柄缠绿带', '拍套破'],
    clues: [c('拍柄缠着绿色手胶', true), c('拍套里有一瓶没开的运动饮料')],
    qa: [qa('拍柄是什么颜色的手胶？', '绿色', '黄色', 0), qa('拍套里有什么？', '运动饮料', '毛巾', 1)],
    zone: 'normal', cells: 2, value: 'low', diff: 3, life: 10 },
  { key: 'gongpai', name: '员工工牌', cat: '证件', source: '企业', place: '写字楼大厅', tags: ['白色', '橙色挂绳', '公司标志'],
    clues: [c('工牌姓名：陆远，研发部', true), c('挂绳上别着一枚小徽章')],
    qa: [qa('工牌上是谁的名字？', '陆远', '陆元', 0), qa('挂绳上别着什么？', '小徽章', '钥匙扣', 1)],
    zone: 'normal', cells: 1, value: 'low', diff: 1, life: 18, corp: true },
];

/** 命名失物的到达日（第 1—7 天承担新手引导） */
export const SCHEDULE: Record<string, number> = {
  laorenji: 1, qianbao: 1, yaoshi: 1, shuibei: 2, huajing: 3, biyezheng: 4, shoubiji: 5, weijin: 5, xiangji: 6,
  gongpai: 7, zhuting: 8, qinhe: 9, jiezhi: 10, xueshengzheng: 11, erji: 12, fanhe: 13, tuzi: 14,
  yusan: 15, yinhangka: 16, yumaoqiu: 17,
};

export const STORIES: Story[] = [
  { id: 'S01', title: '第一次独自出门的老人', best: 'visit', rep: 10, donation: 100,
    good: '你把老人机送到了老人手里。他说是第一次一个人坐车去找老友，晚上就给老友打了电话。',
    plain: '女儿来领走了手机，在柜台前多聊了两句，说爸爸一直不肯用新手机。' },
  { id: 'S02', title: '钱包里的欠条', best: 'visit', rep: 12, donation: 150, perk: '社区商铺赞助 ¥300',
    good: '你上门送还时，夫妻俩正为这件事冷战。欠条读完，两个人都笑了。商铺老板听说后赞助了中心。',
    plain: '钱包物归原主。失主没多说，只是把欠条小心折好放回了夹层。' },
  { id: 'S03', title: '搬来第一周', best: 'visit', rep: 8, donation: 0, perk: '房东减免本月房租 ¥200',
    good: '新租客在楼下等了一晚。你把钥匙送到楼下，房东听说后减了房租。',
    plain: '租客到店领回了钥匙，说幸好当晚朋友借了沙发。' },
  { id: 'S04', title: '朵朵的杯子', best: 'visit', rep: 15, donation: 50, perk: '新收件源：幼儿园',
    good: '你在幼儿园门口把杯子还给朵朵，家长群里全是点赞。园长问能不能以后把捡到的东西也送来。',
    plain: '妈妈到店领走了水杯，说朵朵每晚都要问一遍。' },
  { id: 'S05', title: '金婚的那片海', best: 'mail', rep: 18, donation: 200,
    good: '你把存储卡里的照片洗了出来，连同相机一起寄回。老人回信说，他们又把那一天过了一遍。',
    plain: '相机直接领走了，老人当场翻出照片给你看。' },
  { id: 'S06', title: '胶布缠了又缠', best: 'visit', rep: 10, donation: 0, perk: '菜市场同意设合作收件点',
    good: '你把老花镜送到菜摊。奶奶戴上就笑了，说这副戴了二十年，换新的看不清价钱。',
    plain: '奶奶到店领走了眼镜，顺手塞给你一把青菜。' },
  { id: 'S07', title: '差一点错过的面试', best: 'mail', rep: 12, donation: 0, perk: '企业委托费提高',
    good: '你加急把毕业证寄到了面试公司。他赶在九点前拿到，后来成了那里的新同事。',
    plain: '毕业证普通邮寄过去，晚了半天。他说面试改约了，但很紧张。' },
  { id: 'S08', title: '第47天', best: 'door', rep: 14, donation: 0,
    good: '归还时你在便签上写了一句“你已经走了很远”。过几天，柜台收到一封来信：第48天，她上岸了。',
    plain: '她到店领走了笔记本，翻到最后一页，没说话。' },
  { id: 'S09', title: '听不清的三回', best: 'visit', rep: 15, donation: 0, perk: '社区医院成为合作单位',
    good: '你上门帮老人戴好并调试助听器。他说，今天才听清楼下孩子的笑声。',
    plain: '老人到店领走了助听器，说了三遍谢谢。' },
  { id: 'S10', title: '那个“安”字', best: 'mail', rep: 10, donation: 0, perk: '冬季捐赠衣物增加',
    good: '你把围巾寄到了孩子的学校。她回信：室友都问是谁织的，她说，是妈妈。',
    plain: '母亲到店领走了围巾，说孩子明年冬天回来戴。' },
  { id: 'S11', title: '后天的考试', best: 'visit', rep: 20, donation: 0, perk: '本地媒体报道',
    good: '你抢在考试前把琴盒送到考场。琴声响起时，监考老师也抬头看了一眼。',
    plain: '家长及时赶来领走了琴盒，孩子的考试没有耽误。' },
  { id: 'S12', title: '谢谢你等我六年', best: 'door', rep: 15, donation: 0, perk: '拍卖返还金提升',
    good: '你核验后悄悄交还，没有多问一个字。第二天，一对戒指的照片寄到了柜台。',
    plain: '失主红着眼眶领走了戒指，说差一点就毁了那一天。' },
];

export const STORY_BY_ID: Record<string, Story> = Object.fromEntries(STORIES.map((s) => [s.id, s]));
export const ITEM_BY_KEY: Record<string, ItemTemplate> = Object.fromEntries(ITEMS.map((i) => [i.key, i]));

export interface FillerThing { name: string; cat: Category; zone: Zone; mat: string[] }
export const FILLER_THINGS: FillerThing[] = [
  { name: '雨伞', cat: '日用', zone: 'normal', mat: ['折叠', '长柄'] },
  { name: '帆布包', cat: '包袋', zone: 'normal', mat: ['帆布', '双肩'] },
  { name: '保温杯', cat: '日用', zone: 'normal', mat: ['不锈钢', '带杯套'] },
  { name: 'U盘', cat: '电子', zone: 'normal', mat: ['小巧', '带挂绳'] },
  { name: '手套', cat: '衣物', zone: 'normal', mat: ['针织', '一只'] },
  { name: '小说', cat: '书籍', zone: 'normal', mat: ['平装', '书页卷边'] },
  { name: '玩具车', cat: '玩具', zone: 'normal', mat: ['塑料', '带遥控'] },
];
export const COLORS = ['红色', '黑色', '灰色', '黄色', '绿色', '紫色', '橙色'];
export const CHARMS = ['小熊', '铃铛', '星星', '钥匙扣', '红绳', '贴纸'];
export const NAMES = ['李阿姨', '王先生', '赵女士', '陈师傅', '周同学', '吴大爷', '郑小姐', '孙先生', '何女士', '马老师'];
export const COMPANIES = ['远航科技', '城南物业', '蓝鲸传媒', '云帆软件'];

export interface StaffDef { id: string; name: string; wage: number; desc: string }
export const STAFF: StaffDef[] = [
  { id: 'laowei', name: '老魏', wage: 3800, desc: '退休民警。每天自动细查一件；每周求助次数 +2。' },
  { id: 'xiaoxia', name: '小夏', wage: 3000, desc: '会用表格。每天前 2 次细查不耗行动点。' },
  { id: 'ayong', name: '阿勇', wage: 3600, desc: '认路一流。上门送还少耗 1 点，邮寄免费。' },
  { id: 'chenjie', name: '陈姐', wage: 3200, desc: '电话接待。下午多 1 点行动点。' },
];
export const STAFF_CAP = 2;

export interface UpgradeDef { id: string; name: string; cost: number; desc: string; repMin?: number }
export const UPGRADES: UpgradeDef[] = [
  { id: 'shelves', name: '货架扩容', cost: 1800, desc: '普通区 +12 格（最多 3 次）' },
  { id: 'safe', name: '保险柜', cost: 3500, desc: '8 格贵重物品专用区' },
  { id: 'damp', name: '防潮柜', cost: 1200, desc: '4 格乐器、相机防潮区' },
  { id: 'cold', name: '小冷藏箱', cost: 2000, desc: '4 格生鲜、药品冷藏区' },
  { id: 'computer', name: '电脑档案系统', cost: 4000, desc: '来电时显示匹配度并自动排序' },
  { id: 'online', name: '线上失物平台', cost: 12000, desc: '失主自助检索，来电更多（口碑 150）', repMin: 150 },
  { id: 'subway', name: '地铁站合作柜', cost: 6000, desc: '每天多一件委托失物，每件服务费 ¥30（口碑 50）', repMin: 50 },
];

export const REP_LEVELS = [
  { min: 700, name: '归还率标杆' },
  { min: 350, name: '城市名片' },
  { min: 150, name: '全城知晓' },
  { min: 50, name: '街坊放心' },
  { min: 0, name: '巷口小窗' },
];

export const METHOD_LABEL: Record<Method, string> = { door: '到店领取', mail: '邮寄寄还', visit: '上门送还' };
export const ZONE_LABEL: Record<Zone, string> = { normal: '普通区', safe: '保险柜', damp: '防潮柜', cold: '冷藏箱' };
export const VALUE_LABEL = { low: '低', mid: '中', high: '高', rare: '贵重' } as const;
export const SLOT_LABEL = ['上午', '下午', '晚上'] as const;
