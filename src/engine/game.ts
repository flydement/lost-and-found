import {
  CHARMS, COLORS, SLOT_LABEL, COMPANIES, FILLER_THINGS, ITEM_BY_KEY, NAMES, REP_LEVELS, SCHEDULE, SOURCES, STAFF, STAFF_CAP,
  STORY_BY_ID, UPGRADES, ZONE_LABEL,
} from './data';
import type { Call, CallerType, Category, Disposal, Game, GameEvent, Item, ItemTemplate, Method, Zone } from './types';

export const LAST_DAY = 30;
export const AUCTION_DAYS = [15, 30];
const LOSS = { low: 100, mid: 300, high: 600, rare: 1000 } as const;
const PRICE = { low: 80, mid: 300, high: 800, rare: 2000 } as const;
const WRONG_TAGS = ['红色', '金属', '大号', '透明', '木质', '皮质', '黄色', '带贴纸'];

/* ---------- 随机数 ---------- */
export function rnd(g: Game): number {
  g.seed = (g.seed + 0x6d2b79f5) | 0;
  let t = g.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (g: Game, a: number, b: number) => a + Math.floor(rnd(g) * (b - a + 1));
function pick<T>(g: Game, xs: readonly T[]): T {
  return xs[Math.floor(rnd(g) * xs.length)];
}
function shuffle<T>(g: Game, xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd(g) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const dateLabel = (day: number) => (day <= 31 ? `3月${day}日` : `4月${day - 31}日`);
export const repLevel = (rep: number) => REP_LEVELS.find((l) => rep >= l.min)!;
export const has = (g: Game, id: string) => g.staff.includes(id);

function note(g: Game, text: string) {
  g.log.unshift(`${dateLabel(g.day)} ${text}`);
  if (g.log.length > 80) g.log.length = 80;
}
const addMoney = (g: Game, n: number) => {
  g.money += n;
  if (n >= 0) g.stats.income += n;
  else g.stats.expense -= n;
};
const addRep = (g: Game, n: number) => {
  g.rep = Math.max(0, g.rep + n);
};

/* ---------- 创建 ---------- */
export function createGame(seed = Math.floor(Math.random() * 2 ** 31)): Game {
  const g: Game = {
    seed, nextId: 1, day: 1, slot: 0, ap: 3, money: 8000, rep: 0, items: [], calls: [], staff: [],
    up: { shelves: 0, safe: false, damp: false, cold: false, computer: false, online: false, subway: false, warehouseUntil: 0 },
    stats: { returned: 0, received: 0, fakeCaught: 0, fakeFooled: 0, complaints: 0, donations: 0, disposed: 0, totalDays: 0, storiesDone: [], income: 0, expense: 0 },
    log: [], event: null, eventsDone: [], flags: {}, hintsLeft: 0, ended: null, inspectedToday: 0, callsToday: 0,
  };
  note(g, '街道腾出一间 20㎡ 的临街小屋，“城南失物招领中心”挂牌了。（本作为虚构设定）');
  beginDay(g);
  return g;
}

/* ---------- 容量 ---------- */
export function capacity(g: Game, z: Zone): number {
  switch (z) {
    case 'normal': return 48 + 12 * g.up.shelves + (g.up.warehouseUntil >= g.day ? 24 : 0);
    case 'safe': return g.up.safe ? 8 : 0;
    case 'damp': return g.up.damp ? 4 : 0;
    case 'cold': return g.up.cold ? 4 : 0;
  }
}
const onShelf = (i: Item) => i.status === 'shelf' || i.status === 'notice' || i.status === 'pendingAuction';
export function used(g: Game, z: Zone): number {
  return g.items.filter((i) => onShelf(i) && i.at === z).reduce((s, i) => s + i.cells, 0);
}

/* ---------- 失物生成 ---------- */
function makeItem(g: Game, t: ItemTemplate, owned: boolean): Item {
  const item: Item = {
    id: g.nextId++, key: t.key, name: t.name, cat: t.cat, source: t.source, place: t.place, tags: [...t.tags],
    clues: t.clues.map((c) => ({ ...c })), qa: t.qa.map((q) => ({ ...q })), zone: t.zone, cells: t.cells, value: t.value,
    diff: t.diff, life: t.life, corp: !!t.corp, story: t.story, arrived: g.day, inspected: 0, condition: 100,
    status: 'inbox', noticeLeft: t.life <= 3 ? 0 : 3, claimed: owned,
  };
  g.items.push(item);
  g.stats.received++;
  return item;
}
function fillerTemplate(g: Game, corp: boolean): ItemTemplate {
  const th = pick(g, FILLER_THINGS);
  const color = pick(g, COLORS);
  const ab = String.fromCharCode(65 + int(g, 0, 25)) + String.fromCharCode(65 + int(g, 0, 25));
  const ab2 = ab[1] + ab[0];
  const charm = pick(g, CHARMS);
  const other = pick(g, CHARMS.filter((c) => c !== charm));
  const source = corp ? '地铁' : pick(g, SOURCES.filter((s) => s !== '企业'));
  return {
    key: 'filler', name: `${color}${th.name}`, cat: th.cat, source, place: `${source}转交`, tags: [color, ...th.mat],
    clues: [{ text: `内侧写着缩写“${ab}”`, hard: true }, { text: `挂着${charm}挂件`, hard: false }],
    qa: [
      { q: '里面写着什么缩写？', a: ab, wrong: ab === ab2 ? 'ZZ' : ab2, clue: 0 },
      { q: '挂着什么挂件？', a: charm, wrong: other, clue: 1 },
    ],
    zone: th.zone, cells: 1, value: 'low', diff: 2, life: 10, corp,
  };
}

/* ---------- 来电生成 ---------- */
function buildCall(g: Game, item: Item, type: CallerType, day: number): Call {
  const fake = type === 'fake';
  const n = type === 'anxious' ? 2 : fake ? 2 : 3;
  const tags = shuffle(g, item.tags);
  let feats = tags.slice(0, Math.min(n, tags.length));
  let more: string | null = tags[feats.length] ?? null;
  if (fake) {
    const wrong = pick(g, WRONG_TAGS.filter((w) => !item.tags.includes(w)));
    feats = [feats[0], wrong];
    more = pick(g, WRONG_TAGS.filter((w) => !item.tags.includes(w) && w !== wrong));
  }
  const placeHint = type === 'anxious' && rnd(g) < 0.15 ? pick(g, SOURCES.filter((s) => s !== item.source)) : item.source;
  const lostDay = type === 'anxious' && rnd(g) < 0.4 ? item.arrived - 1 + pick(g, [-2, 2]) : item.arrived - 1;
  let mentions: number | null = null;
  if (!fake && type !== 'anxious' && item.qa.length > 0 && rnd(g) < 0.5) mentions = Math.max(0, item.clues.findIndex((c) => c.hard));
  const answers = item.qa.map((q) => ({ q: q.q, a: q.a, clue: q.clue }));
  if (fake && answers.length) {
    const w = rnd(g) < 0.6 ? 0 : 1;
    answers[w] = { q: item.qa[w].q, a: item.qa[w].wrong, clue: item.qa[w].clue };
  }
  const name = type === 'corp' ? `${pick(g, COMPANIES)}行政` : pick(g, NAMES);
  const f = feats.join('、');
  const detail = mentions !== null ? item.qa[Math.min(mentions, item.qa.length - 1)].a : '';
  let text: string;
  if (type === 'anxious') text = `“喂！我的${item.cat}丢了！${f}的那种，好像是在${placeHint}那边丢的，就前两天……”`;
  else if (type === 'careful') text = `“您好，我第${lostDay}天在${placeHint}附近丢了一件${item.cat}，特征是${f}。${detail ? `我还记得一个细节：${detail}。` : ''}”`;
  else if (type === 'corp') text = `“【${name}】来电，员工遗失一件${item.cat}，${f}。${detail ? `（备注：${detail}）` : ''}”`;
  else text = `“我的${item.cat}丢了，${f}，应该就是在${placeHint}。我急着用，今天能拿吗？”`;
  return {
    id: g.nextId++, type, name, itemId: item.id, catHint: item.cat, placeHint, timeHint: `第${lostDay}天`, lostDay,
    features: feats, more, askedMore: false, mentionsClue: mentions, text, answers, day,
    expires: day + (type === 'anxious' ? 3 : 2),
  };
}
const DELAY: Record<number, [number, number]> = { 1: [1, 2], 2: [2, 3], 3: [3, 5], 4: [4, 7], 5: [6, 9] };
function scheduleGenuine(g: Game, item: Item) {
  const [a, b] = DELAY[item.diff];
  let d = item.arrived + Math.max(1, int(g, a, b) - (g.up.online ? 1 : 0));
  if (item.key === 'laorenji') d = item.arrived + 1;
  if (item.key === 'qianbao') d = item.arrived + 5;
  const type: CallerType = item.corp ? 'corp' : rnd(g) < 0.5 ? 'anxious' : 'careful';
  g.calls.push(buildCall(g, item, type, d));
}
function scheduleCalls(g: Game, item: Item) {
  if (item.claimed) scheduleGenuine(g, item);
  const chance = item.key === 'qianbao' ? 1 : item.value === 'rare' || item.value === 'high' ? 0.7 : item.value === 'mid' && item.key !== 'filler' ? 0.2 : 0;
  if (rnd(g) < chance) {
    const d = item.key === 'qianbao' ? item.arrived + 3 : item.arrived + int(g, 1, 3);
    g.calls.push(buildCall(g, item, 'fake', d));
  }
}

/* ---------- 匹配 ---------- */
export interface Score { total: number; cat: number; place: number; time: number; feat: number; clue: number }
export function scoreMatch(call: Call, item: Item): Score {
  const cat = call.catHint === item.cat ? 30 : 0;
  const place = call.placeHint === item.source ? 20 : 0;
  const time = Math.abs(call.lostDay - (item.arrived - 1)) <= 1 ? 15 : 0;
  const feats = [...call.features, ...(call.askedMore && call.more ? [call.more] : [])];
  const feat = Math.min(4, feats.filter((f) => item.tags.includes(f)).length) * 8;
  const clue = call.mentionsClue !== null && item.inspected > call.mentionsClue && call.itemId === item.id && call.type !== 'fake' ? 15 : 0;
  return { cat, place, time, feat, clue, total: Math.min(100, cat + place + time + feat + clue) };
}
export const outage = (g: Game) => (g.flags.outage ?? 0) >= g.day;
export function candidates(g: Game, call: Call): Item[] {
  const list = g.items.filter((i) => i.status === 'shelf' || i.status === 'notice');
  if (g.up.computer && !outage(g)) return list.sort((a, b) => scoreMatch(call, b).total - scoreMatch(call, a).total);
  return list.sort((a, b) => a.id - b.id);
}
export function verifyRows(call: Call, item: Item) {
  return call.answers.map((a) => ({ q: a.q, said: a.a, clueText: item.inspected > a.clue ? item.clues[a.clue].text : null }));
}
export const pendingCalls = (g: Game) => g.calls.filter((c) => !c.handled && c.day <= g.day && g.day <= c.expires);

/* ---------- 每日开始 ---------- */
function beginDay(g: Game) {
  g.slot = 0;
  g.inspectedToday = 0;
  g.callsToday = 0;
  g.ap = apFor(g);
  if (g.day % 7 === 1) g.hintsLeft = 2 + (has(g, 'laowei') ? 2 : 0);
  const arrivals: Item[] = [];
  for (const [key, d] of Object.entries(SCHEDULE)) if (d === g.day) arrivals.push(makeItem(g, ITEM_BY_KEY[key], true));
  if (g.day <= 24) {
    const rush = (g.flags.rush ?? 0) >= g.day ? 2 : 1;
    for (let k = 0; k < rush; k++) if (rnd(g) < 0.5) arrivals.push(makeItem(g, fillerTemplate(g, false), rnd(g) < 0.65));
  }
  if (g.up.subway && g.day <= 26) arrivals.push(makeItem(g, fillerTemplate(g, true), true));
  for (const it of arrivals) scheduleCalls(g, it);
  if (arrivals.length) note(g, `今天送来 ${arrivals.length} 件失物：${arrivals.map((a) => a.name).join('、')}。`);
  if (has(g, 'laowei')) {
    const t = g.items.filter((i) => i.status !== 'returned' && i.status !== 'disposed' && i.inspected < i.clues.length).sort((a, b) => b.diff - a.diff)[0];
    if (t) {
      t.inspected++;
      note(g, `老魏顺手细查了「${t.name}」：${t.clues[t.inspected - 1].text}`);
    }
  }
  g.event = pickEvent(g);
}
function apFor(g: Game): number {
  let ap = 3;
  if (g.slot === 1 && has(g, 'chenjie')) ap++;
  if (g.rep >= 50 && (g.day % 7 === 6 || g.day % 7 === 0)) ap++;
  return ap;
}

/* ---------- 事件 ---------- */
function pickEvent(g: Game): GameEvent | null {
  const done = (id: string) => g.eventsDone.includes(id);
  const mk = (id: string, title: string, text: string, choices: [string, string][]): GameEvent => {
    g.eventsDone.push(id);
    return { id, title, text, choices: choices.map(([label, key]) => ({ label, key })) };
  };
  if (g.day === 8 && !done('rush')) return mk('rush', '失物潮', '假期返程，交通枢纽集中送来大批失物，接下来三天收件翻倍。', [['向街道借隔壁仓库 30 天（+24 格，每天 ¥50）', 'warehouse'], ['咬牙硬撑，货架自己想办法', 'tough']]);
  if (g.day === 12 && !done('rain')) return mk('rain', '暴雨预警', '雨水正沿着窗缝渗进来，普通区里的电子产品、书、衣物和乐器有受潮风险。', [['紧急转移到高处（¥150）', 'move'], ['来不及了，听天由命', 'ignore']]);
  if (g.day === 14 && !done('cash')) return mk('cash', '夹着现金的信封', '一位市民送来一个信封，里面夹着 ¥1,200 现金，没有任何证明。', [['登记为贵重物品，全程留痕', 'register'], ['先收起来，之后再说', 'pocket']]);
  if (g.rep >= 50 && g.day >= 10 && !done('media')) return mk('media', '媒体采访', '本地记者想来拍一条“最暖归还”。', [['展示一件归还的故事', 'show'], ['低调婉拒', 'decline']]);
  if (g.stats.storiesDone.length >= 3 && !done('donation')) return mk('donation', '神秘捐赠', '一位匿名市民送来一箱旧书和玩具，什么也没留下。', [['转赠给社区图书角', 'give'], ['入库，留作公益捐赠物资', 'keep']]);
  if (g.up.computer && g.day >= 18 && !done('outage')) return mk('outage', '系统故障', '档案系统突然打不开了。', [['手工翻找（两天内处理来电多耗 1 点行动点）', 'manual'], ['花 ¥300 请人抢修', 'repair']]);
  if (g.up.subway && g.day === 20 && !done('subway')) return mk('subway', '合作网点撤并', '地铁站要整改，合作柜面临撤除。', [['花 ¥4,000 续约', 'renew'], ['撤掉合作柜，转去社区', 'drop']]);
  return null;
}
export function resolveEvent(g: Game, key: string): string | null {
  const ev = g.event;
  if (!ev) return '没有待处理的事件';
  switch (`${ev.id}:${key}`) {
    case 'rush:warehouse': g.up.warehouseUntil = g.day + 29; g.flags.rush = g.day + 3; note(g, '借来了隔壁仓库，普通区 +24 格。'); break;
    case 'rush:tough': g.flags.rush = g.day + 3; note(g, '没有额外空间，大家在过道里堆满了纸箱。'); break;
    case 'rain:move': addMoney(g, -150); note(g, '大家把怕潮的东西搬到了高处，没有损失。'); break;
    case 'rain:ignore': {
      let n = 0;
      for (const i of g.items) if (onShelf(i) && i.at === 'normal' && ['电子', '书籍', '衣物', '乐器'].includes(i.cat)) { i.condition = Math.max(0, i.condition - 25); n++; }
      note(g, `雨水渗进来，${n} 件失物受潮。`);
      break;
    }
    case 'cash:register': addRep(g, 3); note(g, '现金登记留痕，交由街道保管。口碑 +3。'); break;
    case 'cash:pocket':
      if (rnd(g) < 0.6) { addRep(g, -25); note(g, '私下收起现金的事被人举报，口碑 -25。'); } else { addMoney(g, 300); note(g, '没人追究，但你心里不踏实。+¥300。'); }
      break;
    case 'media:show': addRep(g, g.stats.storiesDone.length ? 12 : 4); note(g, '采访播出，来领东西的人多了。'); break;
    case 'media:decline': addRep(g, 2); note(g, '你婉拒了采访，街坊说你实在。口碑 +2。'); break;
    case 'donation:give': addRep(g, 5); g.stats.donations++; note(g, '旧书和玩具转赠社区图书角。口碑 +5。'); break;
    case 'donation:keep':
      for (const [k, name, cat] of [['b1', '旧童话书', '书籍'], ['b2', '积木盒', '玩具'], ['b3', '旧连环画', '书籍']] as [string, string, Category][]) {
        const it = makeItem(g, { key: `gift-${k}`, name, cat, source: '群众', place: '匿名捐赠', tags: ['旧'], clues: [{ text: '无记号', hard: false }], qa: [], zone: 'normal', cells: 1, value: 'low', diff: 5, life: 10 }, false);
        it.status = 'shelf';
        it.at = 'normal';
        g.stats.received--; // 捐赠物资不是失物，不计入归还率分母
      }
      note(g, '三件捐赠物资入库，到期后可以转赠。');
      break;
    case 'outage:manual': g.flags.outage = g.day + 1; note(g, '手工翻找档案，两天内处理来电更费劲。'); break;
    case 'outage:repair': addMoney(g, -300); note(g, '师傅修好了系统。-¥300。'); break;
    case 'subway:renew': addMoney(g, -4000); note(g, '续约成功。'); break;
    case 'subway:drop': g.up.subway = false; note(g, '地铁合作柜撤除，收件减少。'); break;
    case 'auction:open': addMoney(g, g.flags.auctionPot ?? 0); addRep(g, 4); note(g, '你把拍卖账目贴在门口，街坊没有异议。口碑 +4。'); g.flags.auctionPot = 0; break;
    case 'auction:donate': addRep(g, 10); note(g, '拍卖款全部捐给了公益项目。口碑 +10。'); g.flags.auctionPot = 0; break;
    default: return '无效选择';
  }
  g.event = null;
  return null;
}

/* ---------- 玩家动作 ---------- */
const blocked = (g: Game): string | null => (g.ended ? '游戏已结束' : g.event ? '请先处理眼前的事件' : null);
const find = (g: Game, id: number) => g.items.find((i) => i.id === id);

export function shelve(g: Game, id: number, zone: Zone): string | null {
  const b = blocked(g);
  if (b) return b;
  const it = find(g, id);
  if (!it || it.status !== 'inbox') return '这件失物不在待登记区';
  if (capacity(g, zone) === 0) return `没有${ZONE_LABEL[zone]}`;
  if (used(g, zone) + it.cells > capacity(g, zone)) return `${ZONE_LABEL[zone]}放不下（需要 ${it.cells} 格）`;
  it.status = 'shelf';
  it.at = zone;
  return null;
}
export function recommendedZone(g: Game, it: Item): Zone {
  for (const z of [it.zone, 'normal'] as Zone[]) if (capacity(g, z) > 0 && used(g, z) + it.cells <= capacity(g, z)) return z;
  return 'normal';
}
export function inspect(g: Game, id: number): string | null {
  const b = blocked(g);
  if (b) return b;
  const it = find(g, id);
  if (!it || it.status === 'returned' || it.status === 'disposed') return '无法细查';
  if (it.inspected >= it.clues.length) return '线索已经查完';
  const free = has(g, 'xiaoxia') && g.inspectedToday < 2;
  if (!free && g.ap < 1) return '行动点不够，结束这个时段吧';
  if (!free) g.ap--;
  g.inspectedToday++;
  it.inspected++;
  note(g, `细查「${it.name}」：${it.clues[it.inspected - 1].text}`);
  return null;
}
export function useHint(g: Game, id: number): string | null {
  const b = blocked(g);
  if (b) return b;
  const it = find(g, id);
  if (!it || it.inspected >= it.clues.length) return '没有可提示的线索';
  if (g.hintsLeft < 1) return '本周求助次数用完了';
  g.hintsLeft--;
  it.inspected++;
  note(g, `老魏提示「${it.name}」：${it.clues[it.inspected - 1].text}`);
  return null;
}
export function askMore(g: Game, callId: number): string | null {
  const b = blocked(g);
  if (b) return b;
  const c = g.calls.find((x) => x.id === callId);
  if (!c || c.askedMore) return '已经多问过了';
  c.askedMore = true;
  return null;
}

export interface HandleResult { error?: string; message?: string; good?: boolean }
export function handleCall(g: Game, callId: number, itemId: number | null, decision: 'approve' | 'reject' | 'later', method: Method = 'door'): HandleResult {
  const b = blocked(g);
  if (b) return { error: b };
  const call = g.calls.find((c) => c.id === callId);
  if (!call || call.handled) return { error: '这通来电已经处理过了' };
  if (g.slot !== 1) return { error: '来电和来访集中在下午处理' };
  if (decision === 'later') {
    call.handled = true;
    if (call.type !== 'fake') retry(g, call);
    return { message: '你记下了对方的描述，约好有消息再通知。' };
  }
  const it = itemId === null ? undefined : find(g, itemId);
  if (!it || !(it.status === 'shelf' || it.status === 'notice')) return { error: '请先选一件在架的失物' };
  const visitAp = method === 'visit' ? (has(g, 'ayong') ? 0 : 1) : 0;
  const cost = 1 + visitAp + (outage(g) ? 1 : 0);
  if (g.ap < cost) return { error: `行动点不够（需要 ${cost} 点）` };
  const mailFee = method === 'mail' && !has(g, 'ayong') ? 20 : 0;
  const visitFee = method === 'visit' ? 40 : 0;
  g.ap -= cost;
  g.callsToday++;
  call.handled = true;
  const correct = call.type !== 'fake' && call.itemId === it.id;
  if (decision === 'reject') {
    if (call.type === 'fake') {
      g.stats.fakeCaught++;
      addRep(g, 3);
      note(g, `识破了来领「${it.name}」的冒领者，口碑 +3。`);
      return { message: '你问了几个细节，对方支支吾吾挂了电话。冒领被识破，口碑 +3。', good: true };
    }
    if (correct) {
      g.stats.complaints++;
      addRep(g, -5);
      retry(g, call);
      note(g, '把真失主当成冒领者拒了，招来投诉，口碑 -5。');
      return { message: '对方很委屈：“东西明明是我的！”投诉一次，口碑 -5。过两天对方可能再来。', good: false };
    }
    retry(g, call);
    return { message: '你说这件不是，对方说再想想，过两天再来。', good: true };
  }
  addMoney(g, -(mailFee + visitFee));
  if (!correct) {
    const loss = LOSS[it.value];
    addMoney(g, -loss);
    addRep(g, -15);
    g.stats.fakeFooled++;
    it.status = 'disposed';
    it.doneDay = g.day;
    note(g, `「${it.name}」被${call.type === 'fake' ? '冒领者' : '错误的人'}领走，赔付 ¥${loss}，口碑 -15。`);
    if (call.type !== 'fake') retry(g, call);
    return { message: `领走的不是真失主。赔付 ¥${loss}，口碑 -15。`, good: false };
  }
  return { message: completeReturn(g, it, method), good: true };
}
function retry(g: Game, call: Call) {
  const it = find(g, call.itemId);
  if (!it || !(it.status === 'shelf' || it.status === 'notice' || it.status === 'inbox')) return;
  if (g.flags[`retry${it.id}`]) return;
  g.flags[`retry${it.id}`] = 1;
  g.calls.push(buildCall(g, it, call.type === 'corp' ? 'corp' : 'careful', g.day + 2));
}
function completeReturn(g: Game, it: Item, method: Method): string {
  const base = Math.min(5, 1 + it.diff);
  const bonus = method === 'visit' ? 2 : method === 'mail' ? 1 : 0;
  const mul = it.condition < 40 ? 0.5 : 1;
  let rep = Math.round((base + bonus) * mul) + int(g, 1, 3);
  let money = 0;
  if (rnd(g) < 0.6) money += int(g, 20, 200);
  if (it.corp) money += int(g, 30, 80);
  let text = `物归原主：「${it.name}」。`;
  if (it.story) {
    const s = STORY_BY_ID[it.story];
    if (method === s.best) {
      rep += s.rep;
      money += s.donation;
      if (s.perk) {
        money += s.id === 'S02' ? 300 : 200;
        text += `${s.perk}。`;
      }
      text += s.good;
    } else {
      rep += Math.floor(s.rep / 2);
      text += s.plain;
    }
    if (!g.stats.storiesDone.includes(s.id)) g.stats.storiesDone.push(s.id);
  }
  addRep(g, rep);
  addMoney(g, money);
  it.status = 'returned';
  it.doneDay = g.day;
  g.stats.returned++;
  g.stats.totalDays += g.day - it.arrived;
  const summary = `口碑 +${rep}${money ? `，收入 ¥${money}` : ''}`;
  note(g, `${text}（${summary}）`);
  return `${text}（${summary}）`;
}

/* ---------- 无主物 ---------- */
export function disposalOptions(it: Item): Disposal[] {
  if (it.cat === '证件') return ['transfer'];
  if (it.zone === 'cold') return ['destroy'];
  if (['衣物', '书籍', '玩具', '日用'].includes(it.cat)) return it.condition >= 70 ? ['donate', 'destroy'] : ['destroy'];
  if (it.value === 'mid' || it.value === 'high' || it.value === 'rare' || ['首饰', '电子', '乐器'].includes(it.cat)) return it.condition >= 40 ? ['auction', 'police'] : ['destroy'];
  return ['destroy'];
}
export const DISPOSAL_LABEL: Record<Disposal, string> = { donate: '公益捐赠', auction: '送拍（季度拍卖）', transfer: '移交制证机关', destroy: '无害化销毁', police: '移交公安' };
export const needsDisposal = (it: Item) => it.status === 'notice' && it.noticeLeft === 0;
export function dispose(g: Game, id: number, how: Disposal): string | null {
  const b = blocked(g);
  if (b) return b;
  const it = find(g, id);
  if (!it || !needsDisposal(it)) return '这件失物还在公示期';
  if (!disposalOptions(it).includes(how)) return '这类物品不能这样处理';
  if (how === 'auction') {
    it.status = 'pendingAuction';
    note(g, `「${it.name}」报名参加下一场拍卖（第 ${AUCTION_DAYS.find((d) => d >= g.day) ?? 30} 天）。`);
    return null;
  }
  if (how === 'donate') {
    addRep(g, 3 + Math.floor(it.condition / 25));
    g.stats.donations++;
  } else if (how === 'destroy') addMoney(g, -10);
  else addRep(g, 1);
  it.status = 'disposed';
  it.doneDay = g.day;
  g.stats.disposed++;
  note(g, `「${it.name}」已${DISPOSAL_LABEL[how]}。`);
  return null;
}

/* ---------- 团队与升级 ---------- */
export function hire(g: Game, id: string): string | null {
  const b = blocked(g);
  if (b) return b;
  if (g.staff.includes(id)) return '已经在岗了';
  if (g.staff.length >= STAFF_CAP) return `20㎡ 的小屋最多容纳 ${STAFF_CAP} 名员工`;
  const s = STAFF.find((x) => x.id === id);
  if (!s) return '没有这个人';
  g.staff.push(id);
  note(g, `${s.name}加入了中心。`);
  return null;
}
export function fire(g: Game, id: string): string | null {
  g.staff = g.staff.filter((s) => s !== id);
  return null;
}
export function buy(g: Game, id: string): string | null {
  const b = blocked(g);
  if (b) return b;
  const u = UPGRADES.find((x) => x.id === id);
  if (!u) return '没有这项升级';
  if (u.repMin && g.rep < u.repMin) return `口碑需达到 ${u.repMin}`;
  if (g.money < u.cost) return '资金不足';
  if (id === 'shelves') {
    if (g.up.shelves >= 3) return '货架已经到顶';
    g.up.shelves++;
  } else if ((g.up as unknown as Record<string, boolean>)[id]) return '已经买过了';
  else (g.up as unknown as Record<string, boolean>)[id] = true;
  addMoney(g, -u.cost);
  note(g, `购入「${u.name}」。`);
  return null;
}
export function borrowWarehouse(g: Game): string | null {
  const b = blocked(g);
  if (b) return b;
  if (g.up.warehouseUntil >= g.day) return '仓库还在借用中';
  g.up.warehouseUntil = g.day + 29;
  note(g, '街道同意借出隔壁仓库 30 天，每天 ¥50。');
  return null;
}

/* ---------- 时段推进 ---------- */
export function advance(g: Game): string | null {
  const b = blocked(g);
  if (b) return b;
  if (g.slot < 2) {
    g.slot = (g.slot + 1) as 0 | 1 | 2;
    g.ap = apFor(g);
    return null;
  }
  endDay(g);
  return null;
}
function endDay(g: Game) {
  const today = g.day;
  for (const i of g.items) {
    if (!onShelf(i) || !i.at) continue;
    if (i.zone === i.at || i.zone === 'normal') continue;
    const d = i.zone === 'cold' ? 34 : i.zone === 'damp' ? 8 : 3;
    i.condition = Math.max(0, i.condition - d);
    if (i.condition === 0) {
      i.status = 'disposed';
      i.doneDay = today;
      note(g, `「${i.name}」因保管不当已经报废。`);
      addRep(g, -3);
    }
  }
  for (const i of g.items) {
    if (i.status === 'shelf' && today + 1 - i.arrived >= i.life) {
      i.status = 'notice';
      note(g, `「${i.name}」保管期满，进入公示期${i.noticeLeft ? `（${i.noticeLeft} 天）` : '，需要立即处理'}。`);
    } else if (i.status === 'notice' && i.noticeLeft > 0) i.noticeLeft--;
    else if (i.status === 'notice' && (i.cat === '证件' || i.zone === 'cold')) {
      addRep(g, -3);
      g.stats.complaints++;
      note(g, `「${i.name}」逾期未处理，被投诉，口碑 -3。`);
    }
  }
  for (const c of g.calls) {
    if (!c.handled && c.expires <= today && c.day <= today) {
      c.handled = true;
      const it = find(g, c.itemId);
      if (c.type !== 'fake' && it && (it.status === 'shelf' || it.status === 'notice')) {
        addRep(g, -2);
        retry(g, c);
        note(g, `${c.name}的来电没人接上，口碑 -2。`);
      }
    }
  }
  const wages = Math.round(g.staff.reduce((s, id) => s + (STAFF.find((x) => x.id === id)?.wage ?? 0), 0) / 30);
  addMoney(g, -(33 + wages + (g.up.warehouseUntil >= today ? 50 : 0)));
  if (today % 10 === 0) {
    const k = kpi(g);
    const pay = Math.round(1000 * (0.7 + 0.15 * k.pts));
    addMoney(g, pay);
    note(g, `街道结算本期服务费 ¥${pay}（KPI 达标 ${k.pts}/4）。`);
  }
  if (AUCTION_DAYS.includes(today)) runAuction(g);
  g.day++;
  if (g.day > LAST_DAY) {
    g.ended = computeEnding(g);
    return;
  }
  beginDay(g);
  if (g.flags.auctionPot && !g.event) {
    g.event = { id: 'auction', title: '拍卖争议', text: `拍卖成交 ¥${g.flags.auctionPot * 2}，有人说“凭啥卖我的东西”。`, choices: [{ label: `公开账目，中心留存 ¥${g.flags.auctionPot}`, key: 'open' }, { label: '全部捐给公益项目', key: 'donate' }] };
  }
}
function runAuction(g: Game) {
  const lots = g.items.filter((i) => i.status === 'pendingAuction');
  if (!lots.length) return;
  let total = 0;
  for (const i of lots) {
    total += Math.round(((PRICE[i.value] * i.condition) / 100) * (0.8 + rnd(g) * 0.5));
    i.status = 'disposed';
    i.doneDay = g.day;
    g.stats.disposed++;
  }
  const half = Math.round(total / 2);
  note(g, `拍卖 ${lots.length} 件，成交 ¥${total}，其中 ¥${half} 作为运营公益金。`);
  if (!g.eventsDone.includes('auction') && g.day < LAST_DAY) {
    g.eventsDone.push('auction');
    g.flags.auctionPot = half;
  } else addMoney(g, half);
}

/* ---------- KPI 与结局 ---------- */
export function kpi(g: Game) {
  const s = g.stats;
  const rate = s.received ? s.returned / s.received : 0;
  const avgDays = s.returned ? s.totalDays / s.returned : 0;
  const accuracy = 1 - s.fakeFooled / Math.max(1, s.returned + s.fakeFooled);
  const complaintRate = s.complaints / Math.max(1, s.returned);
  const pts = (rate >= 0.55 ? 1 : 0) + (s.returned > 0 && avgDays <= 5 ? 1 : 0) + (accuracy >= 0.98 ? 1 : 0) + (complaintRate <= 0.1 ? 1 : 0);
  return { rate, avgDays, accuracy, complaintRate, pts };
}
export const ENDINGS: Record<string, { title: string; text: string }> = {
  card: { title: '城市名片', text: '归还率与口碑双高。街道把你们的中心写进了年度总结，市民说：丢了东西，先去城南那间小屋。' },
  detective: { title: '寻主神探', text: '你破解了最多的线索，把好些“没希望”的东西送回了主人手里。同行开始向你请教。' },
  hub: { title: '公益枢纽', text: '捐赠与公益拍卖让中心成了街区的善意中转站。到期的东西，也找到了新的去处。' },
  closed: { title: '清算撤并', text: '归还率太低，街道决定把小屋并入别的单位。你把钥匙交了出去，希望它被好好用着。' },
  steady: { title: '街坊小站', text: '三十天过去了，小屋稳稳地开着。有人记住了你，也有人还没来。你可以再试一次，换一种思路。' },
};
export function computeEnding(g: Game): string {
  const k = kpi(g);
  if (k.rate >= 0.55 && g.rep >= 150) return 'card';
  if (g.stats.storiesDone.length >= 8) return 'detective';
  if (g.stats.donations >= 6 && g.rep >= 80) return 'hub';
  if (k.rate < 0.25 && g.rep < 60) return 'closed';
  return 'steady';
}

/* ---------- 引导 ---------- */
export const TUTORIAL: Record<number, string> = {
  1: '第 1 天：把新到的 3 件失物“上架”，再点“细查”看看它们有什么线索。上午做完后点“结束上午”。',
  2: '第 2 天：下午会有第一通来电（老人机）。接电话前先把线索查一查。',
  3: '第 3 天：细查能揭开线索。钥匙的木牌刻字是找到失主的关键。',
  4: '第 4 天：今天有人来领黑色钱包。看对方说的细节和你查到的线索对不对得上，对不上就拒绝。',
  5: '第 5 天：失物有保管期限，到期后要公示、处置。留意“货架”页卡片上的剩余天数。',
  6: '第 6 天：有的失物背后有故事。用对归还方式，口碑和奖励更多。',
  7: '第 7 天：到周末了。多看看“中心”页：升级货架、招员工、开网点。',
};
export function guide(g: Game): string {
  if (g.ended) return '三十天结束了。看看你的成绩。';
  if (g.event) return '先处理眼前的事件。';
  if (g.items.some((i) => i.status === 'inbox')) return '有新到的失物，去“收件”页上架。';
  if (g.items.some(needsDisposal)) return '有失物公示期结束，去“处置”页处理。';
  if (g.slot === 1 && pendingCalls(g).length) return '去“来电”页处理失主来电。';
  if (g.slot === 0 && g.items.some((i) => (i.status === 'shelf' || i.status === 'notice') && i.inspected < i.clues.length)) return '行动点用来“细查”线索。线索越多，核验越准。';
  return g.slot < 2 ? `没有急事了，点“结束${SLOT_LABEL[g.slot]}”进入下一个时段。` : '今天的事做完了，点“结束今天”。';
}

/* ---------- 存档 ---------- */
const KEY = 'lost-and-found-save-v1';
export function save(g: Game) {
  try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { /* 存档不可用 */ }
}
export function load(): Game | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const g = JSON.parse(raw) as Game;
    return g && typeof g.day === 'number' && Array.isArray(g.items) ? g : null;
  } catch { return null; }
}
export function wipe() {
  try { localStorage.removeItem(KEY); } catch { /* 忽略 */ }
}
