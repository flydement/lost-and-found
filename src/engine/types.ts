export type Category = '证件' | '电子' | '包袋' | '钥匙' | '衣物' | '书籍' | '玩具' | '首饰' | '乐器' | '日用' | '其他';
export type Zone = 'normal' | 'safe' | 'damp' | 'cold';
export type Method = 'door' | 'mail' | 'visit';
export type Slot = 0 | 1 | 2;
export type Disposal = 'donate' | 'auction' | 'transfer' | 'destroy' | 'police';

export interface Clue {
  text: string;
  hard: boolean;
}
export interface QA {
  q: string;
  /** 真失主的答案 */
  a: string;
  /** 冒领者会说的错误答案 */
  wrong: string;
  /** 需要先查出的线索序号 */
  clue: number;
}
export interface ItemTemplate {
  key: string;
  name: string;
  cat: Category;
  source: string;
  place: string;
  tags: string[];
  clues: Clue[];
  qa: QA[];
  zone: Zone;
  cells: number;
  value: 'low' | 'mid' | 'high' | 'rare';
  diff: 1 | 2 | 3 | 4 | 5;
  /** 保管天数（原型按 1/3 周期压缩） */
  life: number;
  corp?: boolean;
  story?: string;
}
export interface Story {
  id: string;
  title: string;
  /** 最佳归还方式 */
  best: Method;
  good: string;
  plain: string;
  rep: number;
  donation: number;
  perk?: string;
}

export interface Item {
  id: number;
  key: string;
  name: string;
  cat: Category;
  source: string;
  place: string;
  tags: string[];
  clues: Clue[];
  qa: QA[];
  zone: Zone;
  cells: number;
  value: ItemTemplate['value'];
  diff: number;
  life: number;
  corp: boolean;
  story?: string;
  arrived: number;
  /** 已细查次数 */
  inspected: number;
  condition: number;
  status: 'inbox' | 'shelf' | 'notice' | 'returned' | 'disposed' | 'pendingAuction';
  at?: Zone;
  noticeLeft: number;
  claimed?: boolean;
  doneDay?: number;
}

export type CallerType = 'anxious' | 'careful' | 'fake' | 'corp';
export interface Call {
  id: number;
  type: CallerType;
  name: string;
  /** 真正对应的失物（冒领者为其觊觎的失物） */
  itemId: number;
  catHint: Category;
  placeHint: string;
  timeHint: string;
  lostDay: number;
  more: string | null;
  askedMore: boolean;
  features: string[];
  /** 描述里是否带有一条具体线索 */
  mentionsClue: number | null;
  /** 描述文本 */
  text: string;
  answers: { q: string; a: string; clue: number }[];
  day: number;
  expires: number;
  handled?: boolean;
}

export interface GameEvent {
  id: string;
  title: string;
  text: string;
  choices: { label: string; key: string }[];
}

export interface Stats {
  returned: number;
  received: number;
  fakeCaught: number;
  fakeFooled: number;
  complaints: number;
  donations: number;
  disposed: number;
  totalDays: number;
  storiesDone: string[];
  income: number;
  expense: number;
}

export interface Upgrades {
  shelves: number;
  safe: boolean;
  damp: boolean;
  cold: boolean;
  computer: boolean;
  online: boolean;
  subway: boolean;
  warehouseUntil: number;
}

export interface Game {
  seed: number;
  nextId: number;
  day: number;
  slot: Slot;
  ap: number;
  money: number;
  rep: number;
  items: Item[];
  calls: Call[];
  staff: string[];
  up: Upgrades;
  stats: Stats;
  log: string[];
  event: GameEvent | null;
  eventsDone: string[];
  flags: Record<string, number>;
  hintsLeft: number;
  ended: string | null;
  inspectedToday: number;
  callsToday: number;
}
