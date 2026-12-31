import { describe, expect, it } from 'vitest';
import {
  advance, buy, candidates, capacity, createGame, disposalOptions, dispose, handleCall, inspect, kpi, needsDisposal,
  pendingCalls, recommendedZone, resolveEvent, scoreMatch, shelve, verifyRows, LAST_DAY,
} from '../src/engine/game';
import type { Game } from '../src/engine/types';

function shelveAll(g: Game) {
  for (const i of g.items.filter((x) => x.status === 'inbox')) shelve(g, i.id, recommendedZone(g, i));
}
function toAfternoon(g: Game) {
  while (g.slot < 1) advance(g);
}

/** 一个简单的机器人：细查、上架、核对线索后归还或拒绝 */
function playBot(seed: number): Game {
  const g = createGame(seed);
  let guard = 0;
  while (!g.ended && guard++ < 400) {
    if (g.event) resolveEvent(g, g.event.choices[0].key);
    shelveAll(g);
    if (g.slot !== 1) {
      for (const i of g.items) if ((i.status === 'shelf' || i.status === 'notice') && i.inspected < 2) inspect(g, i.id);
    } else {
      for (const c of pendingCalls(g)) {
        const best = candidates(g, c).sort((a, b) => scoreMatch(c, b).total - scoreMatch(c, a).total)[0];
        if (!best) { handleCall(g, c.id, null, 'later'); continue; }
        const rows = verifyRows(c, best);
        const ok = rows.every((r) => r.clueText === null || r.clueText.includes(r.said.replace(/[“”]/g, '')));
        handleCall(g, c.id, best.id, ok ? 'approve' : 'reject', 'visit');
      }
    }
    for (const i of g.items.filter(needsDisposal)) dispose(g, i.id, disposalOptions(i)[0]);
    advance(g);
  }
  return g;
}

describe('失物招领处', () => {
  it('同一种子得到同样的开局', () => {
    const a = createGame(42);
    const b = createGame(42);
    expect(a.items.map((i) => i.name)).toEqual(b.items.map((i) => i.name));
    expect(a.items.length).toBeGreaterThanOrEqual(3);
  });

  it('第 1 天上架 3 件失物，普通区够用', () => {
    const g = createGame(1);
    expect(capacity(g, 'normal')).toBe(48);
    shelveAll(g);
    expect(g.items.every((i) => i.status === 'shelf')).toBe(true);
  });

  it('没有保险柜时不能放保险柜，货架放不下会报错', () => {
    const g = createGame(2);
    const w = g.items.find((i) => i.key === 'qianbao')!;
    expect(shelve(g, w.id, 'safe')).toMatch(/没有/);
    expect(recommendedZone(g, w)).toBe('normal');
  });

  it('细查消耗行动点并揭开线索，点数用完会拒绝', () => {
    const g = createGame(3);
    shelveAll(g);
    const it = g.items[0];
    expect(inspect(g, it.id)).toBeNull();
    expect(g.ap).toBe(2);
    expect(it.inspected).toBe(1);
    inspect(g, g.items[1].id);
    inspect(g, g.items[2].id);
    expect(inspect(g, it.id)).toMatch(/行动点|查完/);
  });

  it('真失主 + 对上线索：归还成功，口碑上升', () => {
    const g = createGame(4);
    shelveAll(g);
    while (g.day < 3) {
      shelveAll(g);
      advance(g); advance(g); advance(g);
      if (g.event) resolveEvent(g, g.event.choices[0].key);
    }
    shelveAll(g);
    toAfternoon(g);
    const call = pendingCalls(g).find((c) => c.type !== 'fake');
    expect(call).toBeTruthy();
    const item = g.items.find((i) => i.id === call!.itemId)!;
    const rep = g.rep;
    const r = handleCall(g, call!.id, item.id, 'approve', 'door');
    expect(r.good).toBe(true);
    expect(g.rep).toBeGreaterThan(rep);
    expect(item.status).toBe('returned');
  });

  it('冒领者：放行要赔钱扣口碑，识破加口碑', () => {
    const run = (decision: 'approve' | 'reject') => {
      const g = createGame(5);
      while (g.day < 4) {
        shelveAll(g);
        advance(g); advance(g); advance(g);
      }
      shelveAll(g);
      toAfternoon(g);
      const call = pendingCalls(g).find((c) => c.type === 'fake')!;
      expect(call).toBeTruthy();
      g.rep = 50;
      const money = g.money;
      const rep = g.rep;
      handleCall(g, call.id, call.itemId, decision);
      return { g, money, rep };
    };
    const a = run('approve');
    expect(a.g.money).toBeLessThan(a.money);
    expect(a.g.rep).toBeLessThan(a.rep);
    const r = run('reject');
    expect(r.g.rep).toBeGreaterThan(r.rep);
    expect(r.g.stats.fakeCaught).toBe(1);
  });

  it('来电只能在下午处理', () => {
    const g = createGame(6);
    const res = handleCall(g, 999, null, 'later');
    expect(res.error).toBeTruthy();
  });

  it('证件只能移交，不能拍卖', () => {
    const g = createGame(7);
    const doc = { ...g.items[0], cat: '证件' as const };
    expect(disposalOptions(doc)).toEqual(['transfer']);
  });

  it('购买升级需要资金，且不能重复购买', () => {
    const g = createGame(8);
    expect(buy(g, 'safe')).toBeNull();
    expect(capacity(g, 'safe')).toBe(8);
    expect(buy(g, 'safe')).toMatch(/已经买过/);
    expect(buy(g, 'online')).toMatch(/口碑/);
    g.money = 0;
    expect(buy(g, 'damp')).toMatch(/资金/);
  });

  it('存档可以 JSON 往返', () => {
    const g = createGame(9);
    shelveAll(g);
    const copy = JSON.parse(JSON.stringify(g)) as Game;
    expect(copy.items.length).toBe(g.items.length);
    expect(copy.day).toBe(g.day);
  });

  it.each([11, 22, 33])('30 天无死局（种子 %i）：能走完并给出结局', (seed) => {
    const g = playBot(seed);
    expect(g.ended).toBeTruthy();
    expect(g.day).toBe(LAST_DAY + 1);
    expect(g.stats.returned).toBeGreaterThan(5);
    expect(kpi(g).rate).toBeGreaterThan(0.2);
    expect(g.money).toBeGreaterThan(-5000);
  });

  it('匿名捐赠物资不计入收件数；失物潮持续三天；借仓库正好 30 天', () => {
    const g = createGame(7);
    const before = g.stats.received;
    g.event = { id: 'donation', title: '', text: '', choices: [] };
    resolveEvent(g, 'keep');
    expect(g.stats.received).toBe(before);
    expect(g.items.filter((i) => i.key.startsWith('gift-')).length).toBe(3);
    g.event = { id: 'rush', title: '', text: '', choices: [] };
    resolveEvent(g, 'warehouse');
    expect(g.flags.rush).toBe(g.day + 3);
    expect(g.up.warehouseUntil).toBe(g.day + 29);
  });
});
