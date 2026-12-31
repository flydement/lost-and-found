import { useEffect, useRef, useState } from 'react';
import { STAFF, STAFF_CAP, UPGRADES, METHOD_LABEL, SLOT_LABEL, VALUE_LABEL, ZONE_LABEL } from './engine/data';
import {
  advance, askMore, borrowWarehouse, buy, candidates, capacity, createGame, dateLabel, disposalOptions, dispose,
  DISPOSAL_LABEL, ENDINGS, fire, guide, handleCall, has, hire, inspect, kpi, load, needsDisposal, pendingCalls,
  recommendedZone, repLevel, resolveEvent, save, scoreMatch, shelve, TUTORIAL, used, useHint, verifyRows, wipe, outage,
  LAST_DAY, AUCTION_DAYS,
} from './engine/game';
import type { Call, Game, Item, Method, Zone } from './engine/types';

type Tab = 'inbox' | 'shelf' | 'calls' | 'dispose' | 'center' | 'log';
const TABS: [Tab, string][] = [['inbox', '收件'], ['shelf', '货架'], ['calls', '来电'], ['dispose', '处置'], ['center', '中心'], ['log', '日志']];
const ZONES: Zone[] = ['normal', 'safe', 'damp', 'cold'];

function deadline(g: Game, i: Item): { text: string; cls: string } {
  if (i.status === 'notice') return { text: i.noticeLeft ? `公示期 ${i.noticeLeft} 天` : '待处置', cls: 'red' };
  const left = i.life - (g.day - i.arrived);
  return { text: `剩 ${left} 天`, cls: left <= 3 ? 'red' : '' };
}

export default function App() {
  const [g, setG] = useState<Game>(() => load() ?? createGame());
  const [tab, setTab] = useState<Tab>('inbox');
  const [toast, setToastText] = useState<{ text: string; tone: 'bad' | 'good' | ''; n: number }>({ text: '', tone: '', n: 0 });
  const setToast = (text: string, tone: 'bad' | 'good' | '' = 'bad') => setToastText((t) => ({ text, tone, n: t.n + 1 }));
  const modalRef = useRef<HTMLDivElement>(null);
  const [callId, setCallId] = useState<number | null>(null);
  const [itemId, setItemId] = useState<number | null>(null);
  const [catFilter, setCatFilter] = useState<string>('全部');

  useEffect(() => { save(g); }, [g]);
  // 事件弹窗出现时把焦点移进去，键盘和读屏用户能直接选择
  useEffect(() => { if (g.event) modalRef.current?.querySelector('button')?.focus(); }, [g.event?.id, g.day]);

  /** 对游戏状态的副本执行动作，返回错误文字则提示 */
  const act = (fn: (x: Game) => string | null | void) => {
    const copy = structuredClone(g);
    const err = fn(copy);
    if (err) setToast(err);
    else if (toast.text) setToast('', '');
    if (!err) setG(copy);
  };
  const restart = () => {
    if (!confirm('重新开始会清除当前存档，确定吗？')) return;
    wipe();
    setG(createGame());
    setTab('inbox');
    setCallId(null);
    setItemId(null);
    setToast('', '');
  };

  const pend = pendingCalls(g);
  const inbox = g.items.filter((i) => i.status === 'inbox');
  const lvl = repLevel(g.rep);
  const k = kpi(g);

  if (g.ended) {
    const e = ENDINGS[g.ended];
    return (
      <div className="app">
        <div className="end card">
          <h1>{e.title}</h1>
          <p>{e.text}</p>
          <table>
            <tbody>
              <tr><td>归还</td><td>{g.stats.returned} / {g.stats.received} 件（{Math.round(k.rate * 100)}%）</td></tr>
              <tr><td>口碑</td><td>{g.rep}（{lvl.name}）</td></tr>
              <tr><td>资金</td><td>¥{g.money}</td></tr>
              <tr><td>完成故事</td><td>{g.stats.storiesDone.length} / 12</td></tr>
              <tr><td>识破冒领 / 被骗</td><td>{g.stats.fakeCaught} / {g.stats.fakeFooled}</td></tr>
              <tr><td>捐赠 / 处置</td><td>{g.stats.donations} / {g.stats.disposed}</td></tr>
            </tbody>
          </table>
          <button className="primary" onClick={() => { wipe(); setG(createGame()); setTab('inbox'); setCallId(null); setItemId(null); setToast('', ''); }}>再来一局</button>
          <p className="muted">本作为虚构设定。现实中的公共失物招领多为公益服务，通常不向失主收取高额费用。</p>
        </div>
      </div>
    );
  }

  // 处理完一通来电后自动切到下一通，而不是让面板消失
  const call = pend.find((c) => c.id === callId) ?? pend[0] ?? null;

  return (
    <div className="app">
      <header className="top">
        <div className="title">失物招领处</div>
        <div className="stat"><b>{dateLabel(g.day)} · {SLOT_LABEL[g.slot]}</b><small>第 {g.day}/{LAST_DAY} 天</small></div>
        <div className="stat"><b>行动点 {g.ap}</b><small>{'●'.repeat(Math.max(0, g.ap))}</small></div>
        <div className="stat"><b>¥{g.money}</b><small>资金</small></div>
        <div className="stat"><b>{g.rep}</b><small>{lvl.name}</small></div>
        <div className="stat"><b>{Math.round(k.rate * 100)}%</b><small>归还率 · KPI {k.pts}/4</small></div>
        <button className="primary" onClick={() => act((x) => advance(x))} disabled={!!g.event}>
          {g.slot < 2 ? `结束${SLOT_LABEL[g.slot]}` : '结束今天'}
        </button>
      </header>

      {outage(g) && <div className="warn">档案系统故障中：匹配度暂不可用，处理来电多耗 1 点行动点。</div>}
      <div className="guide">
        <b>{guide(g)}</b>
        {TUTORIAL[g.day] && <span> {TUTORIAL[g.day]}</span>}
      </div>
      <div aria-live="polite">{toast.text && <div key={toast.n} className={`toast ${toast.tone}`} role="status">{toast.text}</div>}</div>

      <nav className="tabs" aria-label="页面">
        {TABS.map(([id, label]) => (
          <button key={id} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            {label}
            {id === 'inbox' && inbox.length > 0 && <i>{inbox.length}</i>}
            {id === 'calls' && pend.length > 0 && <i>{pend.length}</i>}
            {id === 'dispose' && g.items.some(needsDisposal) && <i>!</i>}
          </button>
        ))}
      </nav>

      <main>
        {tab === 'inbox' && (
          <section>
            <h2>待登记（{inbox.length}）</h2>
            {inbox.length === 0 && <p className="muted">没有待登记的失物。明天早上会有新的送来。</p>}
            <div className="grid">
              {inbox.map((i) => (
                <ItemCard key={i.id} g={g} i={i}>
                  <div className="row">
                    {ZONES.filter((z) => capacity(g, z) > 0).map((z) => (
                      <button key={z} className={z === recommendedZone(g, i) ? 'primary' : ''} onClick={() => act((x) => shelve(x, i.id, z))}>
                        放{ZONE_LABEL[z]}
                      </button>
                    ))}
                    <InspectBtn g={g} i={i} act={act} />
                  </div>
                </ItemCard>
              ))}
            </div>
          </section>
        )}

        {tab === 'shelf' && (
          <section>
            <h2>货架</h2>
            <div className="zones">
              {ZONES.filter((z) => capacity(g, z) > 0).map((z) => (
                <div className="zone" key={z}>
                  <h3>{ZONE_LABEL[z]} <small>{used(g, z)} / {capacity(g, z)} 格</small></h3>
                  <div className="cells">
                    {Array.from({ length: capacity(g, z) }, (_, n) => n).map((n) => <span key={n} className="cell" />)}
                  </div>
                  <div className="grid">
                    {g.items.filter((i) => i.at === z && (i.status === 'shelf' || i.status === 'notice' || i.status === 'pendingAuction')).map((i) => (
                      <ItemCard key={i.id} g={g} i={i}>
                        <div className="row"><InspectBtn g={g} i={i} act={act} /></div>
                      </ItemCard>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {used(g, 'normal') > capacity(g, 'normal') * 0.8 && <p className="warn">普通区快满了。可以去“中心”页扩容，或借用隔壁仓库。</p>}
          </section>
        )}

        {tab === 'calls' && (
          <section>
            <h2>来电来访（{pend.length}）</h2>
            {g.slot !== 1 && <p className="warn">来电集中在下午处理。现在是{SLOT_LABEL[g.slot]}，可以先细查线索。</p>}
            {pend.length === 0 && <p className="muted">现在没有等待处理的来电。</p>}
            <div className="split">
              <div className="list">
                {pend.map((c) => (
                  <button key={c.id} className={`callrow ${call?.id === c.id ? 'on' : ''}`} onClick={() => { setCallId(c.id); setItemId(null); }}>
                    <b>{c.name}</b> <small>{typeLabel(c)}</small>
                    <span>{c.text.slice(0, 28)}…</span>
                  </button>
                ))}
              </div>
              {call && !call.handled && (
                <CallPanel g={g} call={call} itemId={itemId} setItemId={setItemId} catFilter={catFilter} setCatFilter={setCatFilter} act={act} setToast={setToast} setG={setG} />
              )}
            </div>
          </section>
        )}

        {tab === 'dispose' && (
          <section>
            <h2>无主物处置</h2>
            <p className="muted">保管期满先公示，公示结束后才能处置。证件只能移交，不能出售。拍卖日：第 {AUCTION_DAYS.join('、')} 天。</p>
            <div className="grid">
              {g.items.filter((i) => i.status === 'notice' || i.status === 'pendingAuction').map((i) => (
                <ItemCard key={i.id} g={g} i={i}>
                  {i.status === 'pendingAuction' && <p className="muted">已报名拍卖，等待拍卖日。</p>}
                  {needsDisposal(i) && (
                    <div className="row">
                      {disposalOptions(i).map((d) => <button key={d} onClick={() => act((x) => dispose(x, i.id, d))}>{DISPOSAL_LABEL[d]}</button>)}
                    </div>
                  )}
                  {i.status === 'notice' && !needsDisposal(i) && <p className="muted">公示中，失主仍可来领。</p>}
                </ItemCard>
              ))}
            </div>
          </section>
        )}

        {tab === 'center' && (
          <section>
            <h2>团队（最多 {STAFF_CAP} 人）</h2>
            <div className="grid">
              {STAFF.map((s) => (
                <div className="card" key={s.id}>
                  <h3>{s.name} <small>月薪 ¥{s.wage}</small></h3>
                  <p>{s.desc}</p>
                  {has(g, s.id) ? <button onClick={() => act((x) => fire(x, s.id))}>辞退</button> : <button onClick={() => act((x) => hire(x, s.id))}>招聘</button>}
                </div>
              ))}
            </div>
            <h2>升级</h2>
            <div className="grid">
              {UPGRADES.map((u) => {
                const owned = u.id === 'shelves' ? g.up.shelves >= 3 : (g.up as unknown as Record<string, boolean>)[u.id];
                return (
                  <div className="card" key={u.id}>
                    <h3>{u.name} <small>¥{u.cost}{u.id === 'shelves' ? `（已买 ${g.up.shelves}）` : ''}</small></h3>
                    <p>{u.desc}</p>
                    <button disabled={owned} onClick={() => act((x) => buy(x, u.id))}>{owned ? '已拥有' : '购买'}</button>
                  </div>
                );
              })}
              <div className="card">
                <h3>借用隔壁仓库 <small>¥50/天</small></h3>
                <p>普通区 +24 格，30 天。爆仓时用。</p>
                <button disabled={g.up.warehouseUntil >= g.day} onClick={() => act((x) => borrowWarehouse(x))}>{g.up.warehouseUntil >= g.day ? '借用中' : '借用'}</button>
              </div>
            </div>
            <h2>KPI</h2>
            <p>归还率 {Math.round(k.rate * 100)}%（目标 ≥55%） · 平均处理 {k.avgDays.toFixed(1)} 天（≤5） · 准确率 {Math.round(k.accuracy * 100)}%（≥98%） · 投诉率 {Math.round(k.complaintRate * 100)}%（原型放宽到 ≤10%）。</p>
            <p className="muted">每 10 天街道按 KPI 结算服务费。原型把保管期压缩为 1/3，仅走 30 天。</p>
          </section>
        )}

        {tab === 'log' && (
          <section>
            <h2>日志</h2>
            <ul className="log">{g.log.map((l, n) => <li key={n}>{l}</li>)}</ul>
            <button onClick={restart}>重新开始</button>
          </section>
        )}
      </main>

      {g.event && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ev-title">
          <div className="card" ref={modalRef}>
            <h2 id="ev-title">{g.event.title}</h2>
            <p>{g.event.text}</p>
            <div className="col">
              {g.event.choices.map((c) => <button key={c.key} onClick={() => act((x) => resolveEvent(x, c.key))}>{c.label}</button>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function typeLabel(c: Call) {
  return c.type === 'anxious' ? '焦急' : c.type === 'careful' ? '认真' : c.type === 'corp' ? '企业' : '来访';
}

function InspectBtn({ g, i, act }: { g: Game; i: Item; act: (f: (x: Game) => string | null | void) => void }) {
  const done = i.inspected >= i.clues.length;
  return (
    <>
      <button disabled={done} onClick={() => act((x) => inspect(x, i.id))}>细查{done ? '（已查完）' : ` (${i.inspected}/${i.clues.length})`}</button>
      {!done && g.hintsLeft > 0 && <button onClick={() => act((x) => useHint(x, i.id))}>问老魏（{g.hintsLeft}）</button>}
    </>
  );
}

function ItemCard({ g, i, children }: { g: Game; i: Item; children?: React.ReactNode }) {
  const d = i.status === 'inbox' ? null : deadline(g, i);
  return (
    <div className={`card item v-${i.value}`}>
      <h3>{i.name} <small>{i.cat} · {i.source}</small></h3>
      <div className="tags">{i.tags.map((t) => <span key={t}>{t}</span>)}</div>
      <p className="muted">拾获：{i.place} · {i.cells} 格 · 价值{VALUE_LABEL[i.value]} · 建议{ZONE_LABEL[i.zone]}</p>
      <ul className="clues">
        {i.clues.map((c, n) => <li key={n} className={n < i.inspected ? 'seen' : 'hidden'}>{n < i.inspected ? c.text : '？？？（未查明）'}</li>)}
      </ul>
      <div className="bars">
        <span className="state" style={{ width: `${i.condition}%` }} title={`状态 ${i.condition}`} />
      </div>
      {d && <p className={`dl ${d.cls}`}>{d.text} · 状态 {i.condition}</p>}
      {children}
    </div>
  );
}

function CallPanel(p: {
  g: Game; call: Call; itemId: number | null; setItemId: (n: number | null) => void; catFilter: string; setCatFilter: (s: string) => void;
  act: (f: (x: Game) => string | null | void) => void; setToast: (s: string, tone?: 'bad' | 'good' | '') => void; setG: (g: Game) => void;
}) {
  const { g, call, itemId, setItemId, catFilter, setCatFilter, act } = p;
  const list = candidates(g, call);
  const cats = ['全部', ...Array.from(new Set(list.map((i) => i.cat)))];
  const shown = list.filter((i) => catFilter === '全部' || i.cat === catFilter);
  const sel = list.find((i) => i.id === itemId) ?? null;
  const showScore = g.up.computer && !outage(g);

  const run = (decision: 'approve' | 'reject' | 'later', method: Method = 'door') => {
    const copy = structuredClone(g);
    const r = handleCall(copy, call.id, sel?.id ?? null, decision, method);
    if (r.error) { p.setToast(r.error); return; }
    p.setToast(r.message ?? '', r.good ? 'good' : r.good === false ? 'bad' : '');
    setItemId(null);
    p.setG(copy);
  };

  return (
    <div className="panel card">
      <h3>{call.name} <small>{typeLabel(call)}</small></h3>
      <p className="quote">{call.text}</p>
      <p className="muted">
        描述：{call.catHint} · 来源 {call.placeHint} · {call.timeHint}丢失 · {[...call.features, ...(call.askedMore && call.more ? [call.more] : [])].join('、')}
      </p>
      <div className="row">
        <button disabled={call.askedMore} onClick={() => act((x) => askMore(x, call.id))}>再多问一句</button>
        <button onClick={() => run('later')}>没有匹配，记录等通知</button>
      </div>
      <div className="chips">
        {cats.map((c) => <button key={c} className={c === catFilter ? 'on' : ''} onClick={() => setCatFilter(c)}>{c}</button>)}
      </div>
      <div className="cands">
        {shown.map((i) => {
          const s = scoreMatch(call, i);
          return (
            <button key={i.id} className={`cand ${i.id === itemId ? 'on' : ''}`} onClick={() => setItemId(i.id)}>
              <b>{i.name}</b> <small>{i.cat} · {i.tags.join('、')}</small>
              {showScore && <em className={s.total >= 70 ? 'ok' : s.total >= 50 ? 'mid' : ''}>{s.total}</em>}
            </button>
          );
        })}
        {shown.length === 0 && <p className="muted">这个分类下没有在架的失物。</p>}
      </div>
      {sel && (
        <div className="verify">
          <h4>核验：{sel.name}</h4>
          <p className="muted">对方说的和你查到的，对得上吗？没查到的线索只能凭运气，先去细查。</p>
          <table>
            <tbody>
              {verifyRows(call, sel).map((r) => (
                <tr key={r.q}>
                  <td>{r.q}</td>
                  <td>对方：<b>{r.said}</b></td>
                  <td>{r.clueText ? <>你查到：{r.clueText}</> : <i>未查明</i>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="row">
            {(['door', 'mail', 'visit'] as Method[]).map((m) => (
              <button key={m} className="primary" onClick={() => run('approve', m)}>
                放行：{METHOD_LABEL[m]}{m === 'mail' ? '（¥20）' : m === 'visit' ? '（¥40，整个下午）' : ''}
              </button>
            ))}
            <button onClick={() => run('reject')}>拒绝（核验不通过）</button>
          </div>
        </div>
      )}
    </div>
  );
}
