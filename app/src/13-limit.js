/* ---------------- My Card Limit ----------------
 * How often and how much each bank card can still withdraw, and when it can withdraw again.
 * S.lim = { cards: [{ id, name, col (index into PAL), c, u, pre?: { ts, iqd } (withdrawn that month before the app knew the card) }],
 *           outs:  [{ id, k (card id), amt (cents), cur, iqd (whole dinars; 0 until a rate is known), x? (1: iqd is the bank's own number),
 *                     ts (the exact time), c, u }],
 *           rules: { n: [[withdrawals, hours], ...], week, month (dinars, 0 = no limit), wk: 'roll' (the last 7 days) or 0-6 (the day a week
 *                    starts), mo: 'cal' (from the 1st) or 'roll' (the last 30 days), amt (cents), cur: the usual withdrawal,
 *                    f: the bank's own number compared with the estimate, u } }
 * The limits are the same for every card, and each card is counted alone. Withdrawals are not expenses. */
const LIM = () => S.lim || (S.lim = blankLim());
const limCardOf = id => LIM().cards.find(k => k.id === id);
const limOutOf = id => LIM().outs.find(w => w.id === id);
const limOutsOf = id => LIM().outs.filter(w => w.k === id).sort((a, b) => b.ts - a.ts || b.c - a.c);
const limGrad = k => { const p = PAL[k.col] || PAL[8]; return `--a:${p[0]};--b:${p[1]}`; };
const HOUR = 3600e3;
const monthStart = (now = Date.now(), n = 0) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); };
const weekStart = (now, day) => { const t = sod(now); return sod(addDays(t, -((new Date(t).getDay() - day + 7) % 7))); };

// the dinars a withdrawal takes from the limits: through USD at the Iraqi card rate, corrected by what the bank said last time
function limEst(cents, code) {
  const f = fxFor(cents, code, 'card', null);
  return f ? Math.max(1, Math.round(f.iqd * (code === 'IQD' ? 1 : LIM().rules.f))) : 0;
}
const limIqd = w => w.iqd || limEst(w.amt, w.cur);
// withdrawals saved while no rate was known get their dinars when the rates arrive
function limFill() {
  if (!S || !S.lim) return;
  let n = 0;
  for (const w of LIM().outs) if (!w.iqd) { const q = limEst(w.amt, w.cur); if (q) { w.iqd = q; n++; } }
  if (n) persist();
}
// dinars withdrawn before the app knew the card, while they still count
function limPre(k, now = Date.now()) {
  if (!k.pre) return 0;
  return (LIM().rules.mo === 'roll' ? now - k.pre.ts < 30 * DAY : k.pre.ts >= monthStart(now)) ? k.pre.iqd : 0;
}
/* What one card has used of each limit at `now`, and from when the usual withdrawal is possible again (free: 0 = now already,
 * Infinity = never, it is more than the limit itself). ws: its withdrawals, newest first; need: the usual withdrawal in dinars. */
function limCalc(ws, pre, now, need) {
  const R = LIM().rules, rows = [];
  for (const [n, h] of R.n) {
    const used = ws.filter(w => now - w.ts < h * HOUR).length;
    rows.push({ k: 'n', h, max: n, used, free: used >= n ? ws[n - 1].ts + h * HOUR : 0 });       // the n-th newest one has to be old enough
  }
  // list: the ones that count now, newest first; win: each one counts for this long, or end: all of them stop counting then
  const cash = (k, max, list, win, end) => {
    if (!max) return;
    const used = list.reduce((s, w) => s + w.iqd, 0), fits = sum => (need ? sum + need <= max : sum < max);
    let free = 0;
    if (!fits(used)) {
      free = Infinity;
      if (end) { if (fits(0)) free = end; }
      else for (let i = list.length - 1, sum = used; i >= 0; i--) { sum -= list[i].iqd; if (fits(sum)) { free = list[i].ts + win; break; } }
    }
    const left = Math.max(0, max - used);
    rows.push({ k, max, used, left, free, fit: need ? Math.floor(left / need) : 0 });
  };
  if (R.wk === 'roll') cash('week', R.week, ws.filter(w => now - w.ts < 7 * DAY), 7 * DAY, 0);
  else { const a = weekStart(now, R.wk); cash('week', R.week, ws.filter(w => w.ts >= a), 0, sod(addDays(a, 7))); }
  const all = pre ? ws.concat({ ts: pre.ts, iqd: pre.iqd }).sort((a, b) => b.ts - a.ts) : ws;
  if (R.mo === 'roll') cash('month', R.month, all.filter(w => now - w.ts < 30 * DAY), 30 * DAY, 0);
  else { const a = monthStart(now); cash('month', R.month, all.filter(w => w.ts >= a), 0, monthStart(now, 1)); }
  return { rows, free: Math.max(0, ...rows.map(r => r.free)) };
}
const LIM_MANY = 20;       // this many in a row: no limit worth showing
function limState(k, now = Date.now()) {
  const R = LIM().rules, need = limEst(R.amt, R.cur);
  // no limit looks back further than 60 days
  const ws = limOutsOf(k.id).filter(w => now - w.ts < 61 * DAY).map(w => (w.iqd ? w : Object.assign({}, w, { iqd: limIqd(w) })));
  const { rows, free } = limCalc(ws, k.pre, now, need);
  // how many usual withdrawals are possible now, one after the other, and when the next one is after those
  let can = 0, next = 0;
  if (!free) for (let sim = ws; can < LIM_MANY && !next;) { sim = [{ ts: now, iqd: need }].concat(sim).sort((a, b) => b.ts - a.ts); can++; next = limCalc(sim, k.pre, now, need).free; }
  // only the money is short: what still fits now, in round amounts a cash machine gives
  let part = 0;
  const cashRows = rows.filter(r => r.k !== 'n');
  if (free && need && cashRows.length && !rows.some(r => r.k === 'n' && r.free)) {
    const v = Math.min(...cashRows.map(r => r.left)) / need * R.amt, step = R.cur === 'IQD' ? 1e5 : v >= 1e5 ? 1e4 : 1e3;
    part = Math.min(Math.floor(v / step) * step, R.amt - step);
  }
  const from = R.mo === 'roll' ? now - 30 * DAY + 1 : monthStart(now), mine = ws.filter(w => w.ts >= from), pre = limPre(k, now);
  const used = mine.reduce((s, w) => s + w.iqd, 0) + pre, one = new Set(mine.map(w => w.cur));
  return { k, ws, rows, free, can, next, part: Math.max(0, part), need, pre, why: free ? rows.find(r => r.free === free) : null,
    count: mine.length, used, left: R.month ? Math.max(0, R.month - used) : null, cash: one.size === 1 ? [mine.reduce((s, w) => s + w.amt, 0), mine[0].cur] : null };
}
// every card: the ones that can withdraw first (most possible, then most left), then the soonest
function limNow(now = Date.now()) {
  const list = LIM().cards.map(k => limState(k, now)).sort((a, b) => (b.can ? 1 : 0) - (a.can ? 1 : 0) || (a.can ? b.can - a.can || (b.left || 0) - (a.left || 0) : a.free === b.free ? 0 : a.free - b.free) || a.k.c - b.k.c);
  const next = list.find(x => !x.can && x.free < Infinity) || null;
  return { list, n: list.length, ready: list.filter(x => x.can).length, next, left: LIM().rules.month ? list.reduce((s, x) => s + x.left, 0) : null };
}

/* ---- words ---- */
const limAmt = R => `${money(R.amt, R.cur)} ${esc(R.cur)}`;
const limSpan = h => (h % 24 ? plural(h, 'hour') : plural(h / 24, 'day'));
const limName = r => (r.k === 'n' ? `In ${limSpan(r.h)}` : r.k === 'week' ? (LIM().rules.wk === 'roll' ? 'In 7 days' : 'This week') : LIM().rules.mo === 'roll' ? 'In 30 days' : 'This month');
const limReason = r => (r.k === 'n' ? `${plural(r.max, 'withdrawal')} in ${limSpan(r.h)}` : `${nfmt(r.max)} IQD ${r.k === 'week' ? (LIM().rules.wk === 'roll' ? 'in 7 days' : 'a week') : LIM().rules.mo === 'roll' ? 'in 30 days' : 'a month'}`) + ' is the limit.';
// a time from now on: "1:05 AM", "tomorrow, 1:05 AM", "Tue, Dec 29, 9:05 PM"; at: "at 1:05 AM", "on Tue, Dec 29 at 9:05 PM"
function limWhen(ts, at = false) {
  const t = Math.ceil(ts / 60000) * 60000, d = Math.round((sod(t) - sod(Date.now())) / DAY), hm = t === sod(t) ? '' : fT(t);
  const day = d <= 0 ? '' : d === 1 ? 'tomorrow' : sp(LIM_DAY.format(t));
  if (at) return [day && d > 1 ? `on ${day}` : day, hm ? `at ${hm}` : ''].filter(Boolean).join(' ') || 'at midnight';
  return [day, hm].filter(Boolean).join(', ') || 'midnight';
}
const LIM_DAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
// the time to go: "2:45:12", from a day on "2d 19h"; short: "2h 45m"
function limLeft(ms, short = false) {
  const s = Math.max(0, Math.ceil(ms / 1000)), two = (a, x, b, y) => `${a}${x}${b ? ` ${b}${y}` : ''}`;
  if (s >= 86400) return two(Math.floor(s / 86400), 'd', Math.floor(s % 86400 / 3600), 'h');
  if (short) { const m = Math.ceil(s / 60); return m >= 60 ? two(Math.floor(m / 60), 'h', m % 60, 'm') : `${m}m`; }
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`;
}
// text that counts down by itself (see limTick)
const limTimer = (ts, short = false) => `<span data-lt="${ts}"${short ? ' data-s="1"' : ''}>${limLeft(ts - Date.now(), short)}</span>`;

/* ---- the clock: once a second while a countdown is on the screen ---- */
let limClockT = null;
function limClock() {
  const on = !!$('[data-lt]');
  if (on && !limClockT) limClockT = setInterval(limTick, 1000);
  else if (!on && limClockT) { clearInterval(limClockT); limClockT = null; }
}
function limTick() {
  if (document.hidden || !S) return;
  const now = Date.now();
  let due = false;
  for (const el of $$('[data-lt]')) {
    const ms = +el.dataset.lt - now;
    if (ms <= 0) due = true;
    else { const t = limLeft(ms, !!el.dataset.s); if (el.textContent !== t) el.textContent = t; }
  }
  for (const c of $$('[data-lr]')) { const [a, b] = c.dataset.lr.split(',').map(Number); c.setAttribute('stroke-dasharray', limArc((now - a) / (b - a))); }
  if (due) refresh();      // one of them can withdraw again
}
const LIM_C = 2 * Math.PI * 55;
const limArc = p => `${(LIM_C * clamp(p || 0, 0.004, 1)).toFixed(1)} ${LIM_C.toFixed(1)}`;

/* ---- the card on Home ---- */
function limCardHTML(opts = {}) {
  const x = limNow(), tag = opts.act ? 'button' : 'div', nm = x.next ? esc(x.next.k.name) : '';
  let big, chips = [];
  if (!x.n) big = ['Count your bank cards', 'Add a card', ' s'];
  else if (x.ready) {
    big = ['Ready now', `${x.ready}<small>of ${plural(x.n, 'card')}</small>`, ''];
    if (x.next) chips.push(`<i class="nx"><span>Next:</span><bdi>${nm}</bdi><span>in ${limTimer(x.next.free, true)}</span></i>`);
  } else if (x.next) big = [`<span>Next:</span><bdi>${nm}</bdi>`, limTimer(x.next.free), ''];
  else big = ['No card can withdraw', 'Check the limits', ' s'];
  if (x.n && x.left != null) chips.push(`<i>${nfmt(x.left)} IQD left</i>`);
  return `<${tag} class="mc lgc lmc ${inkCls(opts.color || S.settings.limColor)}"${opts.act ? ` data-act="${opts.act}"` : ''} aria-label="My card limit. ${x.n ? `${x.ready} of ${plural(x.n, 'card')} ready` : 'No cards yet'}."><span class="holo"></span><span class="lm-ic">${ic('timer', 156, 1.1)}</span>
    <span class="mc-lo lg-lo"><b>my</b><br>card limit</span><span class="mc-cp">${x.n ? plural(x.n, 'card') : ''}</span>
    <span class="lg1${big[2]}"><span class="k">${big[0]}</span><span class="v">${big[1]}</span></span>${chips.length ? `<span class="dn-eq">${chips.join('')}</span>` : ''}</${tag}>`;
}
// what the strip says when this card is behind another one
function limPeek() {
  const x = limNow();
  return !x.n ? '<small>bank cards</small>None yet' : x.ready || !x.next ? `<small>ready now</small>${x.ready} of ${x.n}` : `<small>next card in</small>${limTimer(x.next.free, true)}`;
}
function limPill(x) {
  if (x.can) return `<span class="lm-s ok">${ic('check', 15, 3)}Ready${x.can > 1 && x.can < LIM_MANY ? `<b>×${x.can}</b>` : ''}</span>`;
  return `<span class="lm-s wait">${ic('timer', 16, 2.6)}${x.free < Infinity ? limTimer(x.free) : 'Not possible'}</span>`;
}
function limRow(x) {
  const m = LIM().rules.month, w = plural(x.count, 'withdrawal');
  return `<button class="lm-c" data-act="limOpen" data-id="${x.k.id}" style="${limGrad(x.k)}"><span class="lm-h"><span class="lm-mini"><i></i></span><span class="lm-n"><bdi>${esc(x.k.name)}</bdi></span>${limPill(x)}</span>
    ${m ? `<span class="lm-bar"><i style="width:${clamp(x.used / m * 100, 0, 100).toFixed(1)}%"></i></span>` : ''}<span class="lm-f"><span>${w}</span><span>${m ? `<b>${nfmt(x.left)}</b> IQD left` : `<b>${nfmt(x.used)}</b> IQD`}</span></span></button>`;
}
function limHome(p, st) {
  const x = limNow();
  let c;
  if (x.n) c = secHead('Your cards', `<span class="hint">${LIM().rules.mo === 'roll' ? 'The last 30 days' : 'This month'}</span>`) + `<div class="lm-l">${x.list.map(limRow).join('')}</div>`;
  else {
    const R = LIM().rules, rows = R.n.map(([n, h]) => [`In ${limSpan(h)}`, plural(n, 'withdrawal')]).concat(R.week ? [['In a week', `${nfmt(R.week)} IQD`]] : [], R.month ? [['In a month', `${nfmt(R.month)} IQD`]] : []);
    c = `<div class="don-st"><div class="empty-ic">${ic('timer', 28, 2)}</div><h2>Add your bank cards</h2>
      <p>Give each card a name. Tap once when you withdraw: the app counts it, shows what is left, and when you can withdraw again.</p>
      <button class="btn" data-act="limAdd">${ic('plus', 20, 2.6)}Add a card</button></div>`
      + groupLabel('Your bank’s limits, for each card') + `<div class="list">${rows.map(([a, b]) => `<button class="row set" data-act="limits"><span class="row-b"><span class="row-t">${a}</span></span><span class="row-v">${b}</span></button>`).join('')}</div>` + footNote('Tap one to change it.');
  }
  return largeHeader('Card limit', iconBtn('limits', 'sliders', 'Bank limits') + iconBtn('limAdd', 'plus', 'Add a card'))
    + `<div class="hgrid ledger-home"><div class="h-card">${homeCards(p, st)}</div><div class="h-cats">${c}</div></div>`;
}

/* ---- one bank card ---- */
function limBig(x) {
  const k = x.k, wait = !x.can && x.free < Infinity, from = x.ws[0] ? x.ws[0].ts : k.pre ? k.pre.ts : Date.now(), R = LIM().rules;
  const arc = wait ? limArc((Date.now() - from) / (x.free - from)) : limArc(1);
  const long = wait && x.free - Date.now() >= 10 * HOUR && x.free - Date.now() < DAY ? ' class="lo"' : '';       // "10:54:00" is a little wide for the ring
  const mid = x.can ? `<b>Ready</b><small>${x.can < LIM_MANY ? plural(x.can, 'withdrawal') : 'withdraw now'}</small>` : wait ? `<b${long}>${limTimer(x.free)}</b><small>to go</small>` : '<b>Wait</b><small>see below</small>';
  return `<div class="mc lm-big" style="${limGrad(k)}"><span class="holo"></span><span class="lm-bn"><bdi>${esc(k.name)}</bdi></span><span class="chip"></span>
    <span class="lm-ring"><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="55"/><circle cx="64" cy="64" r="55" stroke-dasharray="${arc}"${wait ? ` data-lr="${from},${x.free}"` : ''}/></svg><span class="lm-rt">${mid}</span></span>
    <span class="lm-bk"><span class="k">${R.month ? 'Left' : 'Withdrawn'} ${R.mo === 'roll' ? 'in 30 days' : 'this month'}</span><span class="v">${nfmt(R.month ? x.left : x.used)}<small>IQD</small></span></span></div>`;
}
function limWhy(x) {
  const a = limAmt(LIM().rules), part = x.part ? `Now only about <b>${money(x.part, LIM().rules.cur)} ${esc(LIM().rules.cur)}</b> more.` : '';
  if (x.can >= LIM_MANY) return `You can withdraw ${a} now.`;
  if (x.can) return `You can withdraw ${a} <b>${x.can === 1 ? 'once' : x.can === 2 ? 'twice' : `${x.can} times`}</b> now.${x.next < Infinity ? `<br>After that, wait until <b>${limWhen(x.next)}</b>.` : ''}`;
  if (x.free === Infinity) return `${a} is too much: ${limReason(x.why)}<br>${part || 'Change the usual amount in Bank limits.'}`;
  return `Next withdrawal: <b>${limWhen(x.free)}</b><br>${limReason(x.why)}${part ? `<br>${part}` : ''}`;
}
function limRuleRow(r) {
  const when = !r.free ? '' : r.free < Infinity ? `Free ${limWhen(r.free, true)}` : 'Less than the usual amount', cls = `lm-r${r.free ? ' full' : ''}`;
  if (r.k === 'n') {
    const dots = r.max <= 8 ? `<span class="lm-d">${Array.from({ length: r.max }, (_, i) => `<i${i < r.used ? ' class="on"' : ''}></i>`).join('')}</span>` : '';
    return `<div class="${cls}"><span class="t">${limName(r)}</span><span class="q">${dots}${r.used} of ${r.max}</span>${when ? `<span class="fr">${when}</span>` : ''}</div>`;
  }
  const more = when || (r.fit ? `${r.fit} more of ${limAmt(LIM().rules)}` : '');
  return `<div class="${cls}"><span class="t">${limName(r)}</span><span class="q">${nfmt(r.used)} <small>of ${nfmt(r.max)} IQD</small></span><span class="lm-bar"><i style="width:${clamp(r.used / r.max * 100, 0, 100).toFixed(1)}%"></i></span>
    <span class="fr">${nfmt(r.left)} IQD left${more ? ` · ${more}` : ''}</span></div>`;
}
function limOutRow(w, k) {
  const q = limIqd(w);
  return `<button class="row" data-act="limOut" data-id="${w.id}"><span class="sq" style="${limGrad(k)};width:38px;height:38px;border-radius:11px">${ic('banknote', 20, 2)}</span><span class="row-b"><span class="row-t">${money(w.amt, w.cur)} ${esc(w.cur)}</span><span class="row-s">${q ? `${w.x ? '' : '≈ '}${nfmt(q)} IQD` : 'No rate yet'}</span></span>
    <span class="row-a">${fT(w.ts)}<small>${dateShort(w.ts)}</small></span></button>`;
}
PAGES.limit = pg => {
  const k = limCardOf(pg.id);
  if (!k) return null;
  const x = limState(k), R = LIM().rules, all = limOutsOf(k.id), shown = pg.all ? all : all.slice(0, 20), a = limAmt(R);
  let h = navBar('', `<button class="nb-i" data-act="limEdit" data-id="${k.id}" aria-label="Edit card">${ic('pencil', 20, 2)}</button>`);
  h += `<div class="mcw">${limBig(x)}</div><p class="lm-why">${limWhy(x)}</p>`;
  h += x.can ? `<button class="btn lm-go" data-act="limQuick" data-id="${k.id}">${ic('plus', 22, 2.6)}I withdrew ${a}</button><button class="btn plain" data-act="limNew" data-id="${k.id}">Other amount or time</button>`
    : `<button class="btn plain" data-act="limNew" data-id="${k.id}">I withdrew anyway</button>`;
  h += `<div class="stats"><div><span class="k">Withdrawn ${R.mo === 'roll' ? 'in 30 days' : 'this month'}</span><span class="v">${x.count}<small>${x.count === 1 ? 'time' : 'times'}${x.cash ? ` · ${money(x.cash[0], x.cash[1])} ${esc(x.cash[1])}` : ''}</small></span></div>
    <div><span class="k">In dinars</span><span class="v">${nfmt(x.used)}<small>IQD</small></span></div></div>`;
  h += `<div class="gl gl-r"><span>Bank limits</span><button class="lnk" data-act="limits">Change</button></div>` + (x.rows.length ? `<div class="list">${x.rows.map(limRuleRow).join('')}</div>` : footNote('No limits. Tap Change to add them.'));
  if (all.length || x.pre) {
    h += secHead('Withdrawals', `<span class="sh-n">${plural(all.length, 'entry', 'entries')}</span>`) + `<div class="list">${shown.map(w => limOutRow(w, k)).join('')}`
      + (x.pre ? `<button class="row" data-act="limEdit" data-id="${k.id}"><span class="sq" style="${limGrad(k)};width:38px;height:38px;border-radius:11px">${ic('restore', 19, 2)}</span><span class="row-b"><span class="row-t">Before the app</span><span class="row-s">Counted in the month</span></span><span class="row-a">${nfmt(x.pre)}<small>IQD</small></span></button>` : '') + '</div>';
    if (shown.length < all.length) h += `<button class="btn plain" data-act="limAll">Show all ${all.length}</button>`;
    if (shown.some(w => !w.x && w.cur !== 'IQD')) h += footNote('≈ is an estimate at the Iraqi card rate. Tap a withdrawal to write the number from your bank’s message.');
  }
  return h;
};

/* ---- add or edit a bank card ---- */
let limEd = null;
function openLimCard(id) {
  const k = id ? limCardOf(id) : null, used = new Set(LIM().cards.map(c => c.col)), free = BOOK_COLS.find(i => !used.has(i));
  const e = limEd = { id: k ? k.id : null, col: k ? k.col : free == null ? BOOK_COLS[LIM().cards.length % BOOK_COLS.length] : free };
  const n = k ? LIM().outs.filter(w => w.k === k.id).length : 0, pre = k ? limPre(k) : 0, R = LIM().rules, one = limEst(R.amt, R.cur);
  openSheet(`${sheetNav(k ? 'Edit card' : 'New card', `<button class="snav-a" data-act="limSaveCard">${k ? 'Save' : 'Add'}</button>`)}
    <p class="gl">Name</p><div class="list"><input id="lmName" class="field in-list" type="text" maxlength="30" dir="auto" autocomplete="off" enterkeyhint="done" placeholder="e.g. Sara" value="${k ? esc(k.name) : ''}"></div>
    <p class="fn">Any name you know it by. Never the card number.</p>
    <p class="gl">Color</p><div class="dots">${PAL.map((x, i) => `<button class="dot${i === e.col ? ' on' : ''}" data-act="limCol" data-i="${i}" style="background:linear-gradient(180deg,${x[0]},${x[1]})" aria-label="Color ${i + 1}"></button>`).join('')}</div>
    <p class="gl">Already withdrawn ${R.mo === 'roll' ? 'in 30 days' : 'this month'}</p><div class="list"><label class="row set"><span class="row-b"><span class="row-t">In dinars</span></span><input id="lmPre" class="field rt-in wide" type="text" inputmode="numeric" autocomplete="off" placeholder="0" value="${pre ? nfmt(pre) : ''}" aria-label="Already withdrawn, in dinars"><span class="row-v">IQD</span></label></div>
    <p class="fn">Optional.${one ? ` One of ${limAmt(R)} is about ${nfmt(one)} IQD.` : ''} The countdown needs the last 7 days: leave those out here, and add them one by one after this.</p>
    ${k ? `<button class="btn red mt" data-act="limDelCard" data-id="${k.id}">${ic('trash', 18, 2)}Delete card</button><p class="fn center">${n ? `Its ${plural(n, 'withdrawal')} ${n === 1 ? 'is' : 'are'} deleted too.` : 'It has no withdrawals.'}</p>` : ''}`, { kind: 'limcard', onClose: () => { if (limEd === e) limEd = null; } });
  const i = $('#lmName');
  if (i) { i.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); i.blur(); } }); if (!k) setTimeout(() => { if (i.isConnected) i.focus(); }, 350); }
}
const limDinars = id => okIqd(parseAmount((($(id) || {}).value || ''), '.') || 0);
function saveLimCard() {
  const e = limEd;
  if (!e) return;
  const name = (($('#lmName') || {}).value || '').trim().slice(0, 30);
  if (!name) { toast('Write a name first.'); return; }
  if (toAscii(name).replace(/[\s.-]/g, '').match(/\d{10}/)) { toast('Use a name, not the card number.'); return; }       // it would end up in backups
  if (LIM().cards.some(c => c.id !== e.id && c.name.toLowerCase() === name.toLowerCase())) { toast(`“${name}” already exists`); return; }
  const before = snapshot(), iqd = limDinars('#lmPre');
  let k = e.id ? limCardOf(e.id) : null;
  if (e.id && !k) { closeSheet(); return; }
  if (!k) { k = { id: uid(), name, col: e.col, c: Date.now() }; LIM().cards.push(k); }
  else { k.name = name; k.col = e.col; }
  if (!iqd) delete k.pre;
  else if (iqd !== limPre(k)) k.pre = { ts: Date.now(), iqd };
  persist(); closeSheet(); refresh();
  withUndo(e.id ? `Saved · ${name}` : `Added · ${name}`, before);
}
function deleteLimCard(id) {
  const k = limCardOf(id);
  if (!k) return;
  const n = LIM().outs.filter(w => w.k === id).length;
  confirmSheet({ title: `Delete “${esc(k.name)}”?`, text: n ? `Its ${plural(n, 'withdrawal')} ${n === 1 ? 'is' : 'are'} deleted too.` : 'It has no withdrawals.', ok: 'Delete', danger: true, onOk: () => {
    const before = snapshot(), L = LIM();
    L.cards = L.cards.filter(c => c.id !== id);
    L.outs = L.outs.filter(w => w.k !== id);
    persist(); closeAll();
    if (topPage() && topPage().page === 'limit') ui.stack.pop();
    render();
    withUndo(`Deleted · ${k.name}`, before, true);
  } });
}

/* ---- a withdrawal ---- */
// one tap: the usual amount, now
let limTapAt = 0;
function limQuick(id) {
  const k = limCardOf(id), R = LIM().rules, now = Date.now();
  if (!k || (now >= limTapAt && now - limTapAt < 1500)) return;         // two quick taps are one withdrawal
  limTapAt = now;
  const before = snapshot();
  LIM().outs.push({ id: uid(), k: k.id, amt: R.amt, cur: R.cur, iqd: limEst(R.amt, R.cur), ts: now, c: now });
  persist(); refresh();
  withUndo(`Saved · ${k.name}, ${money(R.amt, R.cur)} ${R.cur}`, before);
}
const isoMin = ts => { const d = new Date(ts); return `${dateKey(ts)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
let limOt = null;
// o: { out: the one to edit } or { k: the card it is for }
function openLimOut(o = {}) {
  const w = o.out || null, R = LIM().rules, cards = LIM().cards;
  if (!cards.length) { openLimCard(null); return; }
  const now = Date.now(), e = limOt = { id: w ? w.id : null, k: w ? w.k : o.k || (cards.length === 1 ? cards[0].id : null), cur: w ? w.cur : R.cur, ts0: w ? w.ts : 0, when0: isoMin(w ? w.ts : now) };
  openSheet(`<div class="dbt">${sheetNav(w ? 'Edit withdrawal' : 'New withdrawal', w ? `<button class="snav-a red" data-act="limDelOut" data-id="${w.id}">Delete</button>` : '')}
    <div class="dbt-body">${cards.length > 1 ? `<p class="gl">${e.k ? 'Card' : 'Which card?'}</p><div class="chips" id="lmCards"></div>` : ''}
      <div class="dbt-amt"><input id="lmAmt" type="text" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Amount" value="${amtDisplay(amtString(w ? w.amt : R.amt, w ? w.cur : R.cur))}"></div>
      <div class="chips dbt-cur" id="lmCur"></div><p class="add-sub" id="lmFx"></p>
      <p class="gl">When</p><input id="lmWhen" class="field" type="datetime-local" value="${e.when0}" max="${isoMin(now)}" aria-label="When">
      <p class="gl">From the bank’s message (optional)</p><div class="list"><label class="row set"><span class="row-b"><span class="row-t">In dinars</span></span><input id="lmIqd" class="field rt-in wide" type="text" inputmode="numeric" autocomplete="off" value="${w && w.x ? nfmt(w.iqd) : ''}" aria-label="In dinars, from the bank’s message"><span class="row-v">IQD</span></label></div>
      <p class="fn" id="lmIqdN"></p>
      <button class="btn mt" id="lmSave" data-act="limSaveOut">Save</button></div></div>`, { cls: 'lsh', kind: 'limout', onClose: () => { if (limOt === e) limOt = null; } });
  drawLimOut();
  for (const id of ['#lmAmt', '#lmIqd']) { const i = $(id); if (i) i.addEventListener('input', drawLimOut); }
}
function drawLimOut() {
  const e = limOt;
  if (!e) return;
  const w = e.id ? limOutOf(e.id) : null, cents = okAmt((parseAmount(($('#lmAmt') || {}).value || '', '.') || 0) * 100), exact = limDinars('#lmIqd');
  const cs = $('#lmCards'), cu = $('#lmCur'), fx = $('#lmFx'), iq = $('#lmIqd'), nt = $('#lmIqdN'), sv = $('#lmSave');
  if (cs) cs.innerHTML = LIM().cards.map(k => `<button class="chp${k.id === e.k ? ' on' : ''}" data-act="limOutCard" data-id="${k.id}"><i style="background:${(PAL[k.col] || PAL[8])[1]}"></i>${esc(k.name)}</button>`).join('');
  const favs = Array.from(new Set([e.cur, LIM().rules.cur].concat(S.settings.favorites))).slice(0, 5);
  if (cu) cu.innerHTML = favs.map(c => `<button class="chp${c === e.cur ? ' on' : ''}" data-act="limOutCur" data-c="${c}">${c}</button>`).join('') + '<button class="chp" data-act="limOutMore">More</button>';
  const est = w && !w.x && w.amt === cents && w.cur === e.cur && w.iqd ? w.iqd : cents ? limEst(cents, e.cur) : 0;
  if (fx) fx.innerHTML = exact ? `<b>${nfmt(exact)} IQD</b> of the limit` : est ? `≈ <b>${nfmt(est)} IQD</b> of the limit` : cents ? 'The dinars are added when the rates load.' : '';
  if (iq) iq.placeholder = est ? nfmt(est) : '0';
  const odd = exact && est && (exact < est * .7 || exact > est * 1.4);
  if (nt) { nt.textContent = odd ? `The estimate is ${nfmt(est)} IQD. Is this number right?` : 'The exact number the bank took. It also corrects the next estimates.'; nt.classList.toggle('o', !!odd); }
  if (sv) sv.disabled = !(cents > 0) || !limCardOf(e.k);
}
function saveLimOut() {
  const e = limOt;
  if (!e) return;
  const cents = okAmt((parseAmount(($('#lmAmt') || {}).value || '', '.') || 0) * 100), k = limCardOf(e.k), v = ($('#lmWhen') || {}).value || '', L = LIM();
  if (!cents || !k) return;
  // an unchanged time keeps its seconds: the countdown needs them
  const ts = !v || v === e.when0 ? e.ts0 || Date.now() : new Date(v).getTime();
  if (!(ts > T_MIN)) { toast('Pick the date and time.'); return; }
  if (ts > Date.now() + 60000) { toast('That time is still to come.'); return; }
  const before = snapshot(), exact = limDinars('#lmIqd');
  let w = e.id ? limOutOf(e.id) : null;
  if (e.id && !w) { closeSheet(); return; }
  const keep = w && !w.x && w.amt === cents && w.cur === e.cur ? w.iqd : 0, had = !!(w && w.x);
  if (!w) { w = { id: uid(), c: Date.now() }; L.outs.push(w); }
  Object.assign(w, { k: k.id, amt: cents, cur: e.cur, ts });
  if (exact) { w.iqd = exact; w.x = 1; limLearn(w); }
  else { delete w.x; if (had && !L.outs.some(o => o.x)) L.rules.f = 1; w.iqd = keep || limEst(cents, e.cur); }
  persist(); closeSheet(); refresh();
  withUndo(`Saved · ${k.name}, ${money(cents, e.cur)} ${e.cur}`, before);
}
// The bank's own number for a withdrawal corrects the next estimates: its rate and fees are a little different.
function limLearn(w) {
  const L = LIM();
  if (w.cur === 'IQD' || L.outs.some(o => o !== w && o.x && o.cur !== 'IQD' && o.ts > w.ts)) return;        // only the latest one
  const f = fxFor(w.amt, w.cur, 'card', null), r = f && f.iqd ? w.iqd / f.iqd : 0;
  if (r >= .7 && r <= 1.4) L.rules.f = Math.round(r * 1e4) / 1e4;
}
function deleteLimOut(id) {
  const w = limOutOf(id), k = w && limCardOf(w.k), before = snapshot(), L = LIM();
  if (!w) { closeSheet(); return; }
  L.outs = L.outs.filter(o => o.id !== id);
  persist(); closeSheet(); refresh();
  withUndo(`Deleted · ${k ? k.name + ', ' : ''}${money(w.amt, w.cur)} ${w.cur}`, before, true);
}

/* ---- all cards together ---- */
function openLimSum() {
  const x = limNow(), R = LIM().rules;
  if (!x.n) { openLimCard(null); return; }
  const used = x.list.reduce((s, c) => s + c.used, 0), n = x.list.reduce((s, c) => s + c.count, 0), cash = {};
  for (const c of x.list) if (c.cash) cash[c.cash[1]] = (cash[c.cash[1]] || 0) + c.cash[0];
  const cs = Object.keys(cash).sort(curOrder), row = c => `<button class="row set" data-act="limOpen" data-id="${c.k.id}"><span class="lm-mini" style="${limGrad(c.k)}"><i></i></span><span class="row-b"><span class="row-t"><bdi>${esc(c.k.name)}</bdi></span><span class="row-s">${plural(c.count, 'withdrawal')}</span></span><span class="row-v ink">${nfmt(R.month ? c.left : c.used)} IQD</span></button>`;
  openSheet(`${head('All your cards', R.mo === 'roll' ? 'The last 30 days' : MONTHS_LONG[new Date().getMonth()])}
    <div class="stats in-sheet"><div><span class="k">Withdrawals</span><span class="v">${n}</span></div><div><span class="k">In cash</span><span class="v">${cs.length ? `${money(cash[cs[0]], cs[0])}<small>${esc(cs[0])}</small>` : '–'}</span></div>
      <div><span class="k">Withdrawn</span><span class="v">${nfmt(used)}<small>IQD</small></span></div>${R.month ? `<div><span class="k">Left</span><span class="v">${nfmt(x.left)}<small>IQD</small></span></div>` : ''}</div>
    <p class="gl">${R.month ? 'Left on each card' : 'Withdrawn with each card'}</p><div class="list">${x.list.map(row).join('')}</div>
    <p class="fn">Withdrawals are not counted as expenses.</p>
    <div class="sh-acts"><button class="btn plain" data-act="close">Close</button></div>`, { kind: 'limsum' });
}

/* ---- the bank's limits ---- */
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const limIsBank = R => sigRules(Object.assign({}, R, { f: 1 })) === sigRules(limRules0());
PAGES.limits = () => {
  const R = LIM().rules, est = limEst(R.amt, R.cur);
  const val = (act, t, v, s = '', d = '') => `<button class="row set" data-act="${act}"${d}><span class="row-b"><span class="row-t">${t}</span>${s ? `<span class="row-s">${s}</span>` : ''}</span><span class="row-v">${v}</span>${chev()}</button>`;
  const step = ([n, h]) => `<div class="row set"><span class="row-b"><span class="row-t">In ${limSpan(h)}</span></span><span class="st2"><button data-act="limStep" data-h="${h}" data-d="-1" aria-label="Fewer">−</button><b>${n}</b><button data-act="limStep" data-h="${h}" data-d="1" aria-label="More">+</button></span></div>`;
  return navBar('') + bigTitle('Bank limits') + '<p class="sub-t">What your bank allows for each card. Change them here if the bank does.</p>'
    + groupLabel('Withdrawals at most') + `<div class="list">${R.n.map(step).join('')}<button class="row set" data-act="limAddRule"><span class="row-b"><span class="row-t blue">Add a limit</span></span></button></div>`
    + groupLabel('Money at most') + `<div class="list">${val('limMoney', 'In a week', R.week ? `${nfmt(R.week)} IQD` : 'No limit', '', ' data-v="week"')}${R.week ? val('limWk', 'A week is', R.wk === 'roll' ? 'The last 7 days' : `From ${WEEKDAYS[R.wk]}`) : ''}
      ${val('limMoney', 'In a month', R.month ? `${nfmt(R.month)} IQD` : 'No limit', '', ' data-v="month"')}${val('limMo', 'A month is', R.mo === 'roll' ? 'The last 30 days' : 'From the 1st')}</div>`
    + groupLabel('Each withdrawal') + `<div class="list">${val('limUsual', 'Usual amount', limAmt(R), est ? `≈ ${nfmt(est)} IQD${R.f !== 1 ? ', like your bank’s last message' : ''}` : '')}${val('iqdInfo', 'Iraqi card rate', `${rateFmt(S.settings.cardRate)} IQD`, 'for 1 USD')}</div>`
    + footNote('The bank counts in dinars. The app estimates them from the amount, so its numbers can be a little different from the bank’s.')
    + (limIsBank(R) ? '' : '<button class="btn plain" data-act="limReset">Back to the first limits</button>');
};
function limChange(fn, msg = '') {
  const before = snapshot();
  fn(LIM().rules);
  LIM().rules.n.sort((a, b) => a[1] - b[1]);
  persist(); refresh();
  if (msg) withUndo(msg, before);
}
function openLimMoney(k) {
  const R = LIM().rules;
  openSheet(`${head(k === 'week' ? 'Money in a week' : 'Money in a month', 'The most one card can withdraw, in dinars.')}
    <div class="rate-in"><input id="lmMax" class="field" type="text" inputmode="numeric" autocomplete="off" value="${R[k] ? nfmt(R[k]) : ''}" placeholder="No limit" aria-label="Dinars"><span>IQD</span></div>
    <p class="fn">Leave it empty for no limit.</p><div class="sh-acts"><button class="btn" data-act="limMoneyOk" data-v="${k}">Save</button></div>`, { kind: 'limmoney' });
}
function openLimUsual() {
  const R = LIM().rules;
  limUs = { cur: R.cur };
  openSheet(`${head('Usual amount', 'One tap on a card saves this withdrawal.')}<div class="dbt-amt"><input id="lmUs" type="text" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Usual amount" value="${amtDisplay(amtString(R.amt, R.cur))}"></div>
    <div class="chips dbt-cur" id="lmUsCur"></div><div class="sh-acts"><button class="btn" data-act="limUsualOk">Save</button></div>`, { kind: 'limusual', onClose: () => { limUs = null; } });
  drawLimUsual();
}
let limUs = null;
function drawLimUsual() {
  const el = $('#lmUsCur');
  if (el && limUs) el.innerHTML = Array.from(new Set([limUs.cur].concat(S.settings.favorites))).slice(0, 5).map(c => `<button class="chp${c === limUs.cur ? ' on' : ''}" data-act="limUsCur" data-c="${c}">${c}</button>`).join('');
}
function openLimRule() {
  openSheet(`${head('Add a limit', 'For example 10 withdrawals in 7 days.')}
    <div class="list"><label class="row set"><span class="row-b"><span class="row-t">Withdrawals</span></span><input id="lmRn" class="field rt-in" type="text" inputmode="numeric" autocomplete="off" placeholder="10"></label>
      <label class="row set"><span class="row-b"><span class="row-t">In how many days</span></span><input id="lmRd" class="field rt-in" type="text" inputmode="numeric" autocomplete="off" placeholder="7"></label>
      <label class="row set"><span class="row-b"><span class="row-t">Or in how many hours</span></span><input id="lmRh" class="field rt-in" type="text" inputmode="numeric" autocomplete="off" placeholder=""></label></div>
    <div class="sh-acts"><button class="btn" data-act="limRuleOk">Add</button><button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'limrule' });
}
const limNumber = id => Math.round(parseAmount((($(id) || {}).value || ''), '.') || 0);

PAGES.limColor = () => inkColorPage('Card limit color', limCardHTML(), 'limit', S.settings.limColor, 'setLimColor', 'Changes the Card Limit card on Home.');
const LIMIT_A = {
  limSum() { openLimSum(); },
  limOpen(el) { closeAll(); go('limit', { id: el.dataset.id }); },
  limAll() { const pg = topPage(); if (pg) { pg.all = true; refresh(); } },
  limAdd() { openLimCard(null); },
  limEdit(el) { if (limCardOf(el.dataset.id)) openLimCard(el.dataset.id); },
  limCol(el) { if (limEd) { limEd.col = +el.dataset.i; $$('.dots .dot').forEach(b => b.classList.toggle('on', +b.dataset.i === limEd.col)); } },
  limSaveCard() { saveLimCard(); },
  limDelCard(el) { deleteLimCard(el.dataset.id); },
  limQuick(el) { limQuick(el.dataset.id); },
  limNew(el) { openLimOut({ k: el.dataset.id }); },
  limOut(el) { const w = limOutOf(el.dataset.id); if (w) openLimOut({ out: w }); },
  limOutCard(el) { if (limOt) { limOt.k = el.dataset.id; drawLimOut(); } },
  limOutCur(el) { if (limOt) { limOt.cur = el.dataset.c; drawLimOut(); } },
  limOutMore() { if (limOt) openCurrency(limOt.cur, code => { if (limOt) { limOt.cur = code; drawLimOut(); } }, { title: 'Currency' }); },
  limSaveOut() { saveLimOut(); },
  limDelOut(el) { deleteLimOut(el.dataset.id); },
  limits() { go('limits'); },
  limStep(el) {
    const h = +el.dataset.h, r = LIM().rules.n.find(x => x[1] === h), n = r ? r[0] + +el.dataset.d : 0;
    if (!r || n > 99) return;
    if (n >= 1) { limChange(() => { r[0] = n; }); return; }
    confirmSheet({ title: 'Remove this limit?', text: `The app stops checking withdrawals in ${limSpan(h)}.`, ok: 'Remove', danger: true, onOk: () => limChange(R => { R.n = R.n.filter(x => x[1] !== h); }, `Removed · In ${limSpan(h)}`) });
  },
  limAddRule() { openLimRule(); },
  limRuleOk() {
    const n = limNumber('#lmRn'), h = limNumber('#lmRh') || limNumber('#lmRd') * 24;
    if (!(n >= 1 && n <= 99)) { toast('Write how many withdrawals, 1 to 99.'); return; }
    if (!(h >= 1 && h <= 1440)) { toast('Write in how many days or hours, up to 60 days.'); return; }
    if (LIM().rules.n.length >= 8 && !LIM().rules.n.some(x => x[1] === h)) { toast('8 limits at most.'); return; }
    closeSheet();
    limChange(R => { R.n = R.n.filter(x => x[1] !== h).concat([[n, h]]); }, `Added · ${plural(n, 'withdrawal')} in ${limSpan(h)}`);
  },
  limMoney(el) { openLimMoney(el.dataset.v === 'week' ? 'week' : 'month'); },
  limMoneyOk(el) { const k = el.dataset.v === 'week' ? 'week' : 'month', v = limDinars('#lmMax'); closeSheet(); limChange(R => { R[k] = v; }, v ? `Saved · ${nfmt(v)} IQD in a ${k}` : `No limit in a ${k}`); },
  limWk() { openPicker('A week is', 'How your bank counts the weekly limit.', [['roll', 'The last 7 days', 'Each withdrawal counts for 7 days']].concat([6, 0, 1, 2, 3, 4, 5].map(d => [String(d), `From ${WEEKDAYS[d]}`, `Starts again every ${WEEKDAYS[d]}`])), String(LIM().rules.wk), 'limWkOk'); },
  limWkOk(el) { const v = el.dataset.v; closeSheet(); limChange(R => { R.wk = v === 'roll' ? 'roll' : clamp(+v || 0, 0, 6); }); },
  limMo() { openPicker('A month is', 'How your bank counts the monthly limit.', [['cal', 'From the 1st', 'Starts again on the 1st of every month'], ['roll', 'The last 30 days', 'Each withdrawal counts for 30 days']], LIM().rules.mo, 'limMoOk'); },
  limMoOk(el) { const v = el.dataset.v; closeSheet(); limChange(R => { R.mo = v === 'roll' ? 'roll' : 'cal'; }); },
  limUsual() { openLimUsual(); },
  limUsCur(el) { if (limUs) { limUs.cur = el.dataset.c; drawLimUsual(); } },
  limUsualOk() {
    const v = okAmt((parseAmount(($('#lmUs') || {}).value || '', '.') || 0) * 100), c = limUs ? limUs.cur : 'EGP';
    if (!v) { toast('Write an amount first.'); return; }
    closeSheet(); limChange(R => { R.amt = v; R.cur = c; }, `Usual amount: ${money(v, c)} ${c}`);
  },
  limReset() { const f = LIM().rules.f; limChange(R => { Object.assign(R, limRules0(), { f }); }, 'Back to the first limits'); },
  limColor() { go('limColor'); },
  setLimColor(el) { S.settings.limColor = el.dataset.c; write(); refresh(); }
};
