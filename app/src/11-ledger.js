/* ---------------- My Ledger: one debt book per person ----------------
 * S.ledger = { books: [{ id, name, col (index into PAL), c, u }],
 *              entries: [{ id, b (book id), dir: 'out' = I gave them | 'in' = they gave me, amt (cents), cur, note, ts (noon), c, u,
 *                          paid? (cents given back so far), pd? (when all of it was given back) }] }
 * Totals are in US dollars. IQD always goes through USD, at the market rate (IQWealth) or the Iraqi card rate. */
const LEDGER_LOOKS = [['wallet', 'Wallet passes', 'Colored passes, stacked like your categories'], ['notebook', 'Notebook', 'An open notebook: their page and yours'],
  ['balance', 'Balance bar', 'A clean list with a bar for each person'], ['tiles', 'Tiles', 'A colored tile for each person']];
const BOOK_COLS = [8, 4, 2, 6, 0, 9, 3, 7, 5, 10, 1, 11, 12];
const LEDGER_COLORS = [['black', 'Black']].concat(CARD_COLORS);
const CUR_NAMES = { EGP: 'Egyptian pound', USD: 'US dollar', IQD: 'Iraqi dinar', EUR: 'Euro', GBP: 'British pound', SAR: 'Saudi riyal', AED: 'UAE dirham', TRY: 'Turkish lira', JOD: 'Jordanian dinar', KWD: 'Kuwaiti dinar' };

/* ---- the dinar's market rate (IQWealth, iraqsm.com: free with credit, 60 minutes late) ---- */
const IQD_SOURCES = [
  { url: 'https://iraqsm.com/data/fx.json', parse: j => j && j.parallel ? { buy: +j.parallel.buy, sell: +j.parallel.sell, pub: Date.parse(j.parallel.publishedAt) || 0, off: j.official ? num(j.official.cbi) : 0 } : null },
  // a copy made every few hours by this app's GitHub repository, for phones that can't read the site directly
  { url: 'https://raw.githubusercontent.com/myspending/my-spending/rates/iqd.json', parse: j => j && j.buy ? { buy: +j.buy, sell: +j.sell, pub: num(j.pub), off: num(j.off) } : null }
];
let iqdJob = null;
function refreshIqd(force = false) {
  const q = S.settings.iqd;
  if (!force && q && Date.now() - q.at < 3 * 3600e3) return Promise.resolve(q);
  if (iqdJob) return iqdJob;
  iqdJob = (async () => {
    for (const src of IQD_SOURCES) {
      try {
        const r = src.parse(await fetchJSON(src.url, 8000));
        if (!r || !(r.buy > 0) || !(r.sell > 0)) continue;
        const mid = Math.round((r.buy + r.sell) / 2 * 100) / 100;
        if (mid < 300 || mid > 10000) continue;
        S.settings.iqd = { mid, buy: r.buy, sell: r.sell, pub: r.pub, off: r.off, at: Date.now(), src: 'IQWealth' };
        write();
        return S.settings.iqd;
      } catch (e) { /* try the next source */ }
    }
    throw new Error('offline');
  })().finally(() => { iqdJob = null; });
  return iqdJob;
}
const iqdMarket = () => { const q = S.settings.iqd; return q && q.mid > 0 ? q.mid : 0; };
// IQD for 1 USD: the market rate, else your own rate, else the online one
function iqdRate() { const m = iqdMarket(); if (m) return m; const r = getRate('USD', 'IQD'); return r ? r.rate : 0; }
// how many of `code` make 1 USD (0 when unknown)
function perUsd(code) { if (code === 'USD') return 1; if (code === 'IQD') return iqdRate(); const r = getRate('USD', code); return r ? r.rate : 0; }
const toUsd = (cents, code) => { const r = perUsd(code); return r ? cents / 100 / r : null; };
const rateFmt = v => nfmt(v, v % 1 ? 1 : 0);
const nfmt = (v, d = 0) => (+v || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
function usdStr(v) { const a = Math.abs(v || 0); return a >= 10 || a === 0 ? nfmt(Math.round(a)) : nfmt(a, 2); }
const parseAmt = s => amtCents(String(s || '').replace(/[^\d.]/g, ''));

/* ---- each expense's value in USD and IQD, kept from the moment it is saved ---- */
// m: 'cash' (IQD at the market rate) or 'card' (the Iraqi card's fixed rate); prev: the rates it was saved with
function fxFor(cents, code, m, prev) {
  const amount = cents / 100;
  const mq = (prev && prev.mq) || iqdRate(), cq = (prev && prev.cq) || S.settings.cardRate;
  const q = m === 'card' ? cq : mq;
  if (!(q > 0) || !(amount > 0)) return null;
  let usd, iqd, ru;
  if (code === 'IQD') { ru = q; usd = amount / q; iqd = amount; }
  else {
    ru = (prev && prev.c === code && prev.ru) || perUsd(code);
    if (!(ru > 0)) return null;
    usd = amount / ru; iqd = usd * q;
  }
  return { m, c: code, ru, mq, cq, usd: Math.round(usd * 100) / 100, iqd: Math.round(iqd) };
}
function addFxText(a, p) {
  const cents = amtCents(a.amt);
  if (!(cents > 0)) return '';
  const it = a.editId ? p.items.find(i => i.id === a.editId) : null;
  if (it && !it.fx) return '';                    // expenses from before keep no USD and IQD values
  const prev = it && it.fx && it.fx.c === a.cur ? it.fx : null;
  const cash = fxFor(cents, a.cur, 'cash', prev), card = fxFor(cents, a.cur, 'card', prev);
  if (!cash && !card) return `<span>No USD rate for ${esc(a.cur)} yet</span>`;
  const was = it ? `<span class="fx-was">${it.fx.m === 'card' ? 'Iraqi card' : 'Cash'}</span> ` : '';
  if (a.cur === 'IQD') return `${was}≈ <b>${nfmt(cash ? cash.usd : 0, 2)} USD</b> cash · <b>${nfmt(card ? card.usd : 0, 2)} USD</b> Iraqi card`;
  const usd = (cash || card).usd;
  return `${was}${a.cur === 'USD' ? '' : `≈ <b>${nfmt(usd, 2)} USD</b> · `}IQD <b>${cash ? nfmt(cash.iqd) : '–'}</b> cash · <b>${card ? nfmt(card.iqd) : '–'}</b> Iraqi card`;
}
// Details: the period in its own currency, in USD and in IQD
function periodTotals(p, st) {
  const fx = p.items.filter(it => it.fx);
  const n = fx.length;
  if (!n && p.end != null) return '';
  const u = fx.reduce((s, it) => s + it.fx.usd, 0), q = fx.reduce((s, it) => s + it.fx.iqd, 0), c = p.currency;
  const row = (code, sub, val) => `<div class="row"><span class="cb">${esc(code)}</span><span class="row-b"><span class="row-t">${esc(CUR_NAMES[code] || code)}</span><span class="row-s">${sub}</span></span><span class="row-v">${val}</span></div>`;
  let h = groupLabel('Totals') + '<div class="list tot">' + row(c, 'What you spent', `${money(st.total, c)} ${esc(c)}`);
  if (c !== 'USD') h += row('USD', 'Each at its day’s rate', n ? `${nfmt(u, 2)} USD` : '–');
  if (c !== 'IQD') h += row('IQD', 'Via USD, cash or card', n ? `${nfmt(q)} IQD` : '–');
  h += '</div>';
  if (n < st.count) h += footNote(n ? `USD and IQD count ${n} of ${plural(st.count, 'expense')}: the ones added since version 2.3.` : 'USD and IQD count the expenses you add from now on.');
  return h;
}

/* ---- the ledger's data ---- */
const LDG = () => S.ledger || (S.ledger = { books: [], entries: [] });
const bookById = id => LDG().books.find(b => b.id === id);
const entryById = id => LDG().entries.find(e => e.id === id);
const left = e => Math.max(0, e.amt - (e.paid || 0));
const bookGrad = b => { const p = PAL[b.col] || PAL[8]; return `--a:${p[0]};--b:${p[1]}`; };
function nextCol() { const used = new Set(LDG().books.map(b => b.col)); const f = BOOK_COLS.find(c => !used.has(c)); return f == null ? BOOK_COLS[LDG().books.length % BOOK_COLS.length] : f; }
function curOrder(a, b) { const f = S.settings.favorites, ia = f.indexOf(a), ib = f.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || (a < b ? -1 : a > b ? 1 : 0); }
function bookSums(b) {
  const me = {}, them = {};
  for (const e of LDG().entries) {
    if (e.b !== b.id) continue;
    const r = left(e);
    if (!(r > 0)) continue;
    const side = e.dir === 'out' ? me : them;
    side[e.cur] = (side[e.cur] || 0) + r;
  }
  let meU = 0, themU = 0, miss = false;
  for (const c of Object.keys(me)) { const u = toUsd(me[c], c); if (u == null) miss = true; else meU += u; }
  for (const c of Object.keys(them)) { const u = toUsd(them[c], c); if (u == null) miss = true; else themU += u; }
  const lines = o => Object.keys(o).sort(curOrder).map(c => [o[c], c]);
  return { b, me: lines(me), them: lines(them), meU, themU, net: meU - themU, miss };
}
function sortedBooks() {
  return LDG().books.map(bookSums).sort((x, y) => ((y.me.length + y.them.length ? 1 : 0) - (x.me.length + x.them.length ? 1 : 0)) || Math.abs(y.net) - Math.abs(x.net) || x.b.c - y.b.c);
}
function ledgerAll() {
  let getU = 0, giveU = 0;
  for (const b of LDG().books) { const s = bookSums(b); getU += s.meU; giveU += s.themU; }
  return { getU, giveU, n: LDG().books.length };
}
function netText(x) { return x.net >= 0.005 ? ['You get back', 'g'] : x.net <= -0.005 ? ['You give back', 'o'] : [x.me.length + x.them.length ? 'Even' : 'All settled', 'z']; }
const curLines = (lines, sep = '<br>') => lines.length ? lines.map(([c, k]) => `${money(c, k)} <i>${esc(k)}</i>`).join(sep) : '<span class="none">Nothing</span>';

/* ---- the Ledger card on Home (behind the spending card, or one swipe away) ---- */
const ledgerCls = (col = S.settings.ledgerColor) => (col === 'black' ? 'k-ink' : `k-${col}`) + (lightCard(col) ? ' lt-card' : '');
function ledgerCardHTML(opts = {}) {
  const t = ledgerAll(), tag = opts.act ? 'button' : 'div';
  return `<${tag} class="mc lgc ${ledgerCls(opts.color)}"${opts.act ? ` data-act="${opts.act}"` : ''} aria-label="My ledger. To get back ${usdStr(t.getU)} US dollars. To give back ${usdStr(t.giveU)} US dollars."><span class="holo"></span>
    <span class="mc-lo lg-lo"><b>my</b><br>ledger</span><span class="mc-cp">${plural(t.n, 'book')}</span>
    <span class="lg2 l"><span class="k">To get back</span><span class="v">${usdStr(t.getU)}<small>USD</small></span></span>
    <span class="lg2 r"><span class="k">To give back</span><span class="v">${usdStr(t.giveU)}<small>USD</small></span></span>
    <span class="lg2f">All totals in US dollars</span></${tag}>`;
}
function peekHTML(which, p, st) {
  if (which === 'ledger') {
    const t = ledgerAll();
    return `<button class="pk ${ledgerCls()}" data-act="ledgerSwap" aria-label="Open my ledger"><span class="pk-in"><span class="pk-lo"><b>my</b>ledger</span><span class="pk-r"><small>to get back</small>${usdStr(t.getU)} USD</span></span></button>`;
  }
  const c = S.settings.cardColor;
  return `<button class="pk k-${c}${lightCard(c) ? ' lt-card' : ''}" data-act="ledgerSwap" aria-label="Back to my spending"><span class="pk-in"><span class="pk-lo"><b>my</b>spending</span><span class="pk-r"><small>total spent</small>${money(st.total, p.currency)} ${esc(p.currency)}</span></span></button>`;
}
function homeCards(p, st, onLedger) {
  const spend = mainCardHTML(p, { st, act: 'openPeriod', details: true });
  if (S.settings.ledgerOpen === 'swipe') {
    return `<div class="mcw pgw"><div class="pager" id="pager">${spend}${ledgerCardHTML({ act: 'ledgerCard' })}</div>
      <div class="dots" aria-hidden="true"><i${onLedger ? '' : ' class="on"'}></i><i${onLedger ? ' class="on"' : ''}></i></div></div>`;
  }
  return `<div class="mcw wst">${onLedger ? peekHTML('spend', p, st) + ledgerCardHTML({ act: 'ledgerCard' }) : peekHTML('ledger', p, st) + spend}</div>`;
}
let pagerT = null;
// after each render: put the swipe pager on the card that is showing, and switch when a swipe ends on the other one
function ledgerAfter() {
  const pg = document.getElementById('pager');
  if (!pg) return;
  pg.scrollLeft = ui.ledger ? pg.scrollWidth : 0;
  pg.addEventListener('scroll', () => {
    clearTimeout(pagerT);
    pagerT = setTimeout(() => {
      const max = pg.scrollWidth - pg.clientWidth;
      if (max <= 0 || !pg.isConnected) return;
      const on = pg.scrollLeft > max / 2;
      if (on !== !!ui.ledger) { ui.ledger = on; render(); }
    }, 140);
  }, { passive: true });
}
function rateLine() {
  const q = S.settings.iqd, m = iqdRate(), mc = S.settings.mainCurrency;
  const parts = [];
  if (m) parts.push(`<b>1 USD = ${rateFmt(m)} IQD</b>${q && q.mid ? ' market' : ''}`);
  if (mc !== 'USD' && mc !== 'IQD') { const r = perUsd(mc); if (r) parts.push(`${rateStr(r)} ${esc(mc)}`); }
  return `<button class="lg-rate" data-act="iqdInfo">${ic('globe', 15, 2)}<span>${parts.join(' · ') || 'No dinar rate yet'}</span><span class="src">${q && q.mid ? 'IQWealth' : 'Rates'}</span></button>`;
}
function ledgerHome(p, st) {
  let h = largeHeader('Ledger', iconBtn('newBook', 'plus', 'New book'));
  let g = `<div class="h-card">${homeCards(p, st, true)}</div><div class="h-tiles">${rateLine()}</div>`;
  const books = sortedBooks();
  if (!books.length) g += `<div class="h-cats">${emptyState('book', 'No books yet', 'Tap <b>+</b> at the top and write a name. Each person gets a book: what you gave them, and what they gave you.')}</div>`;
  else g += `<div class="h-cats">${secHead('Books', `<button class="pill" data-act="newBook">${ic('plus', 15, 2.4)}New book</button>`)}${booksHTML(books)}</div>`;
  return h + `<div class="hgrid ledger-home">${g}</div>`;
}

/* ---- the four looks for the list of books ---- */
function booksHTML(books) {
  const look = S.settings.ledgerLook;
  if (look === 'notebook') return books.map(notebookBook).join('');
  if (look === 'balance') return books.map(balanceBook).join('');
  if (look === 'tiles') return `<div class="tg4">${books.map(tileBook).join('')}<button class="tl new" data-act="newBook">${ic('plus', 22, 2.4)}New book</button></div>`;
  return walletBooks(books);
}
function walletBooks(books) {
  const s = 54, H = 236, n = books.length;
  const cards = books.map((x, i) => {
    const b = x.b, [nt, cls] = netText(x), nm = esc(b.name);
    if (i === 0) return `<button class="cs pa" data-act="openBook" data-id="${b.id}" style="top:0;height:${H}px;z-index:100;${bookGrad(b)}"><span class="pa-h"><span class="pa-t">Me &amp; ${nm}</span><span class="pa-net">${nt}${cls !== 'z' ? ` ${usdStr(x.net)} USD` : ''}</span></span>
      <span class="pa-c"><span class="pa-p"><span class="pa-n">${nm}</span><span class="pa-s">gets back</span><span class="pa-v">${usdStr(x.themU)}<small>USD</small></span><span class="pa-l">${curLines(x.them)}</span></span>
      <span class="pa-p"><span class="pa-n">Me</span><span class="pa-s">get back</span><span class="pa-v">${usdStr(x.meU)}<small>USD</small></span><span class="pa-l">${curLines(x.me)}</span></span></span></button>`;
    return `<button class="cs" data-act="openBook" data-id="${b.id}" style="top:${H - 150 + s * i}px;z-index:${100 - i};${bookGrad(b)}"><span class="cs-row bt"><span class="cs-nm">Me &amp; ${nm}</span><span class="cs-pc">${nt.toLowerCase()}</span>${cls !== 'z' ? `<span class="cs-am">${usdStr(x.net)}<small>USD</small></span>` : ''}</span></button>`;
  });
  return `<div class="cstack bstack" style="height:${n > 1 ? H - 150 + s * (n - 1) + 150 : H}px">${cards.join('')}</div>`;
}
function notebookBook(x) {
  const b = x.b, [nt, cls] = netText(x), nm = esc(b.name);
  return `<button class="nb2" data-act="openBook" data-id="${b.id}"><span class="nb2-t">Me &amp; ${nm}</span><span class="nb2-p">
    <span class="nbp"><span class="nm o">${nm}</span><span class="sb">gets back</span><span class="vv">${usdStr(x.themU)}<small>USD</small></span><span class="ln">${curLines(x.them)}</span></span>
    <span class="nbp r"><span class="nm g">Me</span><span class="sb">get back</span><span class="vv">${usdStr(x.meU)}<small>USD</small></span><span class="ln">${curLines(x.me)}</span></span></span>
    <span class="nb2-net"><span>${cls === 'z' ? nt : 'Net: ' + nt.toLowerCase()}</span>${cls !== 'z' ? `<b class="${cls}">${usdStr(x.net)} USD</b>` : ''}</span></button>`;
}
function balanceBook(x) {
  const b = x.b, [nt, cls] = netText(x), nm = esc(b.name), o = x.themU, m = x.meU, w = o + m > 0 ? 100 * o / (o + m) : 50;
  const bars = (o > 0 ? `<i class="o" style="width:${Math.max(3, w).toFixed(1)}%"></i>` : '') + (m > 0 ? `<i class="g" style="width:${Math.max(3, 100 - w).toFixed(1)}%"></i>` : '');
  return `<button class="bc" data-act="openBook" data-id="${b.id}"><span class="bc-h"><span class="bc-t">Me &amp; ${nm}</span><span class="bc-net ${cls}"><small>${nt.toLowerCase()}</small>${cls !== 'z' ? `${usdStr(x.net)} USD` : ''}</span></span>
    <span class="bc-bar">${bars}</span><span class="bc-ends"><span class="o">${nm} · ${usdStr(o)} USD</span><span class="g">Me · ${usdStr(m)} USD</span></span>
    <span class="bc-cur"><span>${curLines(x.them, ' · ')}</span><span>${curLines(x.me, ' · ')}</span></span></button>`;
}
function tileBook(x) {
  const b = x.b, [nt, cls] = netText(x), nm = esc(b.name);
  return `<button class="tl" data-act="openBook" data-id="${b.id}" style="${bookGrad(b)}"><span class="tl-n">${nm}</span><span class="tl-k">${nt}</span><span class="tl-v">${cls !== 'z' ? usdStr(x.net) : '0'}<small>USD</small></span><span class="tl-s">Me ${usdStr(x.meU)} · ${nm} ${usdStr(x.themU)}</span></button>`;
}

/* ---- one book ---- */
PAGES.book = pg => {
  const b = bookById(pg.id);
  if (!b) return null;
  const x = bookSums(b), [nt, cls] = netText(x), nm = esc(b.name);
  const col = (name, sub, c, tot, lines) => `<div><div class="bk-n ${c}">${name}</div><div class="bk-s">${sub}</div>${lines.length ? `<div class="bk-tot">${usdStr(tot)}<small>USD</small></div><div class="bk-cap">Total in USD</div>` : ''}<div class="bk-cur">${lines.length ? lines.map(([v, k]) => `<span>${money(v, k)}<i>${esc(k)}</i></span>`).join('') : '<span class="none">Nothing</span>'}</div></div>`;
  let h = navBar('', `<button class="nb-i" data-act="editBook" data-id="${b.id}" aria-label="Rename or delete this book">${ic('pencil', 20, 2)}</button>`);
  h += bigTitle(`Me &amp; ${nm}`);
  h += `<div class="bk"><div class="bk-c">${col(nm, 'gets back', 'o', x.themU, x.them)}${col('Me', 'get back', 'g', x.meU, x.me)}</div>
    <div class="bk-net ${cls}"><span>${cls === 'z' ? nt : 'Net: ' + nt.toLowerCase()}</span>${cls !== 'z' ? `<span>${usdStr(x.net)} USD</span>` : ''}</div></div>`;
  h += `<div class="lg-add"><button class="o" data-act="addDebt" data-id="${b.id}" data-dir="in">${ic('plus', 17, 2.8)}${nm} gave me</button><button class="g" data-act="addDebt" data-id="${b.id}" data-dir="out">${ic('plus', 17, 2.8)}I gave ${nm}</button></div>`;
  const es = LDG().entries.filter(e => e.b === b.id).sort((a, z) => z.ts - a.ts || z.c - a.c);
  const open = es.filter(e => left(e) > 0), done = es.filter(e => !(left(e) > 0)).sort((a, z) => (z.pd || 0) - (a.pd || 0));
  if (!es.length) h += footNote(`Nothing written yet. Tap “I gave ${nm}” when you give ${nm} money or pay for them, and “${nm} gave me” when it’s the other way round.`);
  if (open.length) h += secHead('Not settled', '<span class="hint">Tap ○ when it comes back</span>') + `<div class="list">${open.map(e => debtRow(e, b)).join('')}</div>`;
  if (done.length) h += secHead('Settled') + `<div class="list">${done.map(e => debtRow(e, b)).join('')}</div>`;
  if (x.miss) h += footNote('Some currencies have no rate yet, so they are left out of the USD totals.');
  return h + rateNote();
};
function rateNote() {
  const q = S.settings.iqd;
  return footNote(`USD totals use today’s rates.${q && q.mid ? ` Dinar: 1 USD = ${rateFmt(q.mid)} IQD, market rate from <a href="https://iraqsm.com/fx" target="_blank" rel="noopener">IQWealth (iraqsm.com)</a>.` : ''}`);
}
function debtRow(e, b) {
  const out = e.dir === 'out', l = left(e), done = !(l > 0), nm = esc(b.name);
  const c = done ? ['#AEAEB4', '#7C7C84'] : out ? ['#3DD068', '#1B9A45'] : ['#FF8A3D', '#EF5F0C'];
  const d = new Date(e.ts), who = out ? `I gave ${nm}` : `${nm} gave me`;
  const sub = done ? (out ? `Got it back on ${fDay(e.pd || e.ts)}` : `Gave it back on ${fDay(e.pd || e.ts)}`)
    : e.paid ? `${who} · ${money(e.paid, e.cur)} back, ${money(l, e.cur)} left` : who;
  const u = e.cur === 'USD' ? null : toUsd(done ? e.amt : l, e.cur);
  return `<div class="row dbt${done ? ' paid' : ''}"><button class="row-main" data-act="editDebt" data-id="${e.id}"><span class="dbg cc" style="--a:${c[0]};--b:${c[1]}"><b>${d.getDate()}</b><span>${MONTHS[d.getMonth()].toUpperCase()}</span></span>
    <span class="row-b"><span class="row-t">${esc(e.note || (out ? 'Money I gave' : 'Money I got'))}</span><span class="row-s">${sub}</span></span>
    <span class="row-a ${done ? '' : out ? 'pos' : 'neg'}">${money(done ? e.amt : l, e.cur)} ${esc(e.cur)}${u != null ? `<small>≈ ${usdStr(u)} USD</small>` : ''}</span></button>
    <button class="stl${done ? ' done' : ''}" data-act="settle" data-id="${e.id}" aria-label="${done ? 'Settled. Tap to undo' : 'Mark as given back'}">${done ? ic('check', 16, 3) : ''}</button></div>`;
}

/* ---- sheets: a book, a debt, giving it back ---- */
let bookFromDebt = false;
function bookSheetHTML(b) {
  return `${grab}<div class="snav"><button class="snav-l" data-act="close">Cancel</button><h2 class="snav-t">${b ? 'Edit book' : 'New book'}</h2><span class="snav-r"><button class="snav-a" data-act="saveBook"${b ? ` data-id="${b.id}"` : ''}>${b ? 'Save' : 'Add'}</button></span></div>
    <div class="dbt-body"><p class="gl">Who is it with?</p><input id="bookName" class="field" type="text" maxlength="40" placeholder="A name, e.g. Ahmed" autocomplete="off" enterkeyhint="done" dir="auto" value="${b ? esc(b.name) : ''}">
    <p class="fn">The book is called “Me &amp; name”.</p>${b ? `<button class="btn red mt2" data-act="delBook" data-id="${b.id}">${ic('trash', 18, 2)}Delete this book</button>` : ''}</div>`;
}
function openBookSheet(b, fromDebt = false) {
  bookFromDebt = fromDebt;
  openSheet(bookSheetHTML(b), { cls: 'lsh', kind: 'book' });
  const i = $('#bookName');
  if (i) {
    i.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); saveBook(b ? b.id : null); } });
    if (!b) setTimeout(() => { if (i.isConnected) i.focus(); }, 350);
  }
}
function saveBook(id) {
  const el = $('#bookName'), name = el ? el.value.trim().slice(0, 40) : '';
  if (!name) { toast('Write a name first.'); return; }
  const before = snapshot();
  let b;
  if (id) { b = bookById(id); if (!b) { closeSheet(); return; } b.name = name; }
  else { b = { id: uid(), name, col: nextCol(), c: Date.now() }; LDG().books.push(b); }
  persist();
  closeSheet();
  if (!id && bookFromDebt && debtState) { debtState.book = b.id; drawDebt(); refresh(); return; }
  bookFromDebt = false;
  refresh();
  withUndo(id ? `Renamed to Me & ${name}` : `Added · Me & ${name}`, before);
}
function deleteBook(id) {
  const b = bookById(id);
  if (!b) return;
  const n = LDG().entries.filter(e => e.b === id).length;
  confirmSheet({ title: `Delete “Me &amp; ${esc(b.name)}”?`, text: n ? `Its ${plural(n, 'entry', 'entries')} are deleted too.` : 'It has no entries.', ok: 'Delete', danger: true, onOk: () => {
    const before = snapshot();
    S.ledger.books = LDG().books.filter(x => x.id !== id);
    S.ledger.entries = LDG().entries.filter(e => e.b !== id);
    persist(); closeAll();
    if (topPage() && topPage().page === 'book') ui.stack.pop();
    render();
    withUndo(`Deleted · Me & ${b.name}`, before);
  } });
}
let debtState = null;
function openDebt(o = {}) {
  const e = o.entry, books = LDG().books;
  if (!books.length && !e) { openBookSheet(null); return; }
  debtState = { id: e ? e.id : null, book: e ? e.b : (o.book || (books.length === 1 ? books[0].id : null)), dir: e ? e.dir : (o.dir === 'in' ? 'in' : 'out'),
    cur: e ? e.cur : (uiPrefs.ledgerCur || S.settings.favorites[0] || S.settings.mainCurrency), pick: !o.book && !e };
  const d = debtState;
  const html = `<div class="dbt">${grab}<div class="snav"><button class="snav-l" data-act="close">Cancel</button><h2 class="snav-t" id="dbtTitle"></h2><span class="snav-r">${e ? `<button class="snav-a red" data-act="delDebt" data-id="${e.id}">Delete</button>` : ''}</span></div>
    <div class="dbt-body">
      ${d.pick ? '<p class="gl">Who</p><div class="chips dbt-ppl" id="dbtPpl"></div>' : ''}
      <div class="seg dbt-dir" id="dbtDir"></div>
      <div class="dbt-amt"><input id="dbtAmt" type="text" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Amount" value="${e ? amtString(e.amt, e.cur) : ''}"></div>
      <div class="chips dbt-cur" id="dbtCur"></div>
      <p class="add-sub" id="dbtFx"></p>
      <div class="add-fields"><input id="dbtNote" class="field grow" type="text" maxlength="120" placeholder="What for? (optional)" autocomplete="off" enterkeyhint="done" dir="auto" value="${e ? esc(e.note) : ''}">
        <label class="field when dbt-date"><input id="dbtDate" type="date" value="${isoDay(e ? e.ts : Date.now())}" max="${isoDay(Date.now())}" aria-label="Date"></label></div>
      <button class="btn" id="dbtSave" data-act="saveDebt" disabled>Save</button>
    </div></div>`;
  openSheet(html, { cls: 'lsh', kind: 'debt', onClose: () => { if (debtState === d) debtState = null; } });
  drawDebt();
  const a = $('#dbtAmt');
  if (a) { a.addEventListener('input', drawDebtFx); if (!e) setTimeout(() => { if (a.isConnected) a.focus(); }, 350); }
}
function isoDay(ts) { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function drawDebt() {
  const d = debtState;
  if (!d) return;
  const b = d.book && bookById(d.book), nm = b ? esc(b.name) : '…';
  const t = $('#dbtTitle');
  if (t) { t.textContent = d.dir === 'out' ? `I gave ${b ? b.name : '…'}` : `${b ? b.name : '…'} gave me`; t.className = 'snav-t ' + (d.dir === 'out' ? 'g' : 'o'); }
  const ppl = $('#dbtPpl');
  if (ppl) ppl.innerHTML = LDG().books.map(x => `<button class="chp${x.id === d.book ? ' on' : ''}" data-act="dbtBook" data-id="${x.id}">${esc(x.name)}</button>`).join('') + `<button class="chp" data-act="newBook" data-from="debt">${ic('plus', 14, 2.6)}New</button>`;
  const dir = $('#dbtDir');
  if (dir) dir.innerHTML = `<button data-act="dbtDir" data-v="in" class="o" aria-pressed="${d.dir === 'in'}">${nm} gave me</button><button data-act="dbtDir" data-v="out" class="g" aria-pressed="${d.dir === 'out'}">I gave ${nm}</button>`;
  const favs = Array.from(new Set([d.cur].concat(S.settings.favorites))).slice(0, 5);
  const cu = $('#dbtCur');
  if (cu) cu.innerHTML = favs.map(c => `<button class="chp${c === d.cur ? ' on' : ''}" data-act="dbtCur" data-c="${c}">${c}</button>`).join('') + '<button class="chp" data-act="dbtMore">More</button>';
  drawDebtFx();
}
function drawDebtFx() {
  const d = debtState, el = $('#dbtFx');
  if (!d || !el) return;
  const cents = parseAmt(($('#dbtAmt') || {}).value);
  const u = cents > 0 && d.cur !== 'USD' ? toUsd(cents, d.cur) : null;
  el.innerHTML = cents > 0 && d.cur !== 'USD' ? (u == null ? `No ${esc(d.cur)} rate yet: it won’t count in the USD totals.` : `≈ <b>${usdStr(u)} USD</b>${d.cur === 'IQD' ? ' at the market rate' : ''}`) : '';
  const s = $('#dbtSave');
  if (s) { s.disabled = !(cents > 0) || !d.book; s.textContent = !d.book ? 'Pick a person' : !(cents > 0) ? 'Type the amount' : 'Save'; }
}
function saveDebt() {
  const d = debtState;
  if (!d) return;
  const cents = parseAmt($('#dbtAmt').value);
  if (!(cents > 0) || !d.book) return;
  const note = $('#dbtNote').value.trim().slice(0, 120), dv = $('#dbtDate').value;
  let ts = dv ? noon(new Date(dv + 'T12:00:00').getTime()) : noon(Date.now());
  if (!Number.isFinite(ts) || ts > noon(Date.now())) ts = noon(Date.now());
  const before = snapshot();
  let e;
  if (d.id) {
    e = entryById(d.id);
    if (!e) { closeSheet(); return; }
    Object.assign(e, { b: d.book, dir: d.dir, amt: cents, cur: d.cur, note, ts });
    if (e.paid >= e.amt) { e.paid = e.amt; e.pd = e.pd || Date.now(); } else delete e.pd;
  } else {
    e = { id: uid(), b: d.book, dir: d.dir, amt: cents, cur: d.cur, note, ts, c: Date.now() };
    LDG().entries.push(e);
  }
  uiPrefs.ledgerCur = d.cur; saveUiPrefs();
  const b = bookById(d.book);
  persist(); closeAll(); refresh();
  withUndo(`${d.id ? 'Updated' : 'Saved'} · ${d.dir === 'out' ? `I gave ${b.name}` : `${b.name} gave me`} ${money(cents, d.cur)} ${d.cur}`, before);
}
function deleteDebt(id) {
  const e = entryById(id);
  if (!e) return;
  const before = snapshot();
  S.ledger.entries = LDG().entries.filter(x => x.id !== id);
  persist(); closeAll(); refresh();
  withUndo(`Deleted · ${money(e.amt, e.cur)} ${e.cur}`, before);
}
function openSettle(e) {
  const b = bookById(e.b);
  if (!b) return;
  const out = e.dir === 'out', l = left(e), nm = esc(b.name);
  if (!(l > 0)) {
    confirmSheet({ title: 'Not settled after all?', text: `${money(e.amt, e.cur)} ${esc(e.cur)} goes back to “Not settled”.`, ok: 'Mark as not settled', onOk: () => {
      const before = snapshot(); delete e.paid; delete e.pd; persist(); refresh(); withUndo('Marked as not settled', before);
    } });
    return;
  }
  const u = e.cur === 'USD' ? null : toUsd(l, e.cur);
  openSheet(`${grab}<div class="sh-head"><h2>${out ? `Did ${nm} give it back?` : `Did you give it back to ${nm}?`}</h2><p>${esc(e.note || (out ? 'Money I gave' : 'Money I got'))} · ${fDay(e.ts)}</p></div>
    <div class="pb"><div class="k ${out ? 'g' : 'o'}">${out ? `I gave ${nm}` : `${nm} gave me`}</div><div class="v">${money(l, e.cur)}<small>${esc(e.cur)}</small></div>
      <div class="s">${e.paid ? `${money(e.paid, e.cur)} ${esc(e.cur)} already back` : u != null ? `≈ ${usdStr(u)} USD` : ''}</div></div>
    <div class="part" id="partBox" hidden><input id="partAmt" type="text" inputmode="decimal" placeholder="How much came back?" autocomplete="off" aria-label="Amount given back"><span>${esc(e.cur)}</span></div>
    <div class="sh-acts"><button class="btn" data-act="settleAll" data-id="${e.id}">${ic('check', 18, 2.8)}Yes, all ${money(l, e.cur)} ${esc(e.cur)}</button>
      <button class="btn sec" id="partBtn" data-act="settlePart" data-id="${e.id}">Only part of it</button>
      <button class="btn plain" data-act="close">Not yet</button></div>`, { cls: 'lsh', kind: 'settle' });
}
function settleAll(id) {
  const e = entryById(id);
  if (!e) return;
  const before = snapshot(), b = bookById(e.b);
  e.paid = e.amt; e.pd = Date.now();
  persist(); closeAll(); refresh();
  withUndo(`Settled · ${money(e.amt, e.cur)} ${e.cur}${b ? ` with ${b.name}` : ''}`, before);
}
function settlePart(id) {
  const e = entryById(id), box = $('#partBox');
  if (!e || !box) return;
  if (box.hidden) {
    box.hidden = false;
    const btn = $('#partBtn'); if (btn) btn.textContent = 'Save this part';
    const i = $('#partAmt'); if (i) i.focus();
    return;
  }
  const v = parseAmt($('#partAmt').value), l = left(e);
  if (!(v > 0)) { toast('Type how much came back.'); return; }
  if (v >= l) { settleAll(id); return; }
  const before = snapshot();
  e.paid = (e.paid || 0) + v;
  persist(); closeAll(); refresh();
  withUndo(`${money(v, e.cur)} ${e.cur} back · ${money(left(e), e.cur)} ${e.cur} left`, before);
}
function openLedgerSummary() {
  const me = {}, them = {};
  for (const e of LDG().entries) { const l = left(e); if (!(l > 0)) continue; const o = e.dir === 'out' ? me : them; o[e.cur] = (o[e.cur] || 0) + l; }
  const t = ledgerAll();
  const rows = (o, cls) => Object.keys(o).sort(curOrder).map(c => { const u = c === 'USD' ? null : toUsd(o[c], c); return `<div class="row"><span class="cb">${esc(c)}</span><span class="row-b"><span class="row-t ${cls}">${money(o[c], c)} ${esc(c)}</span></span><span class="row-v">${u != null ? `≈ ${usdStr(u)} USD` : ''}</span></div>`; }).join('')
    || '<div class="row"><span class="row-b"><span class="row-t mut">Nothing</span></span></div>';
  openSheet(`${grab}<div class="sh-head"><h2>My ledger</h2><p>${plural(t.n, 'book')} · totals in US dollars</p></div>
    <p class="gl">To get back · ${usdStr(t.getU)} USD</p><div class="list">${rows(me, 'pos')}</div>
    <p class="gl">To give back · ${usdStr(t.giveU)} USD</p><div class="list">${rows(them, 'neg')}</div>${rateNote()}
    <div class="sh-acts"><button class="btn plain" data-act="close">Close</button></div>`, { cls: 'lsh', kind: 'lsum' });
}
function openIqdInfo() { openSheet(iqdInfoHTML(), { cls: 'lsh', kind: 'iqd' }); }
function iqdInfoHTML() {
  const q = S.settings.iqd, m = iqdRate();
  return `${grab}<div class="sh-head"><h2>Dinar rate</h2><p>IQD always goes through the US dollar.</p></div>
    <div class="pb"><div class="k">${q && q.mid ? 'Market rate, Baghdad' : 'Dinar rate'}</div><div class="v">${m ? rateFmt(m) : '–'}<small>IQD</small></div>
      <div class="s">${q && q.mid ? `for 1 USD${q.pub ? ` · published ${fDay(q.pub)}` : ''}` : 'Not loaded yet'}</div></div>
    <p class="fn">${q && q.mid ? `Data from <a href="https://iraqsm.com/fx" target="_blank" rel="noopener">IQWealth (iraqsm.com)</a>, checked ${ago(q.at)}.${q.off ? ` Official rate: ${nfmt(q.off)}.` : ''}` : 'The app gets the market rate from IQWealth (iraqsm.com) when you are online.'} Used in the Ledger and for expenses paid in cash.</p>
    <p class="gl">Iraqi card</p><div class="list"><div class="row"><span class="row-b"><span class="row-t">1 USD on the Iraqi card</span><span class="row-s">For expenses saved with “Iraqi card”</span></span><input id="cardRate" class="field rate-in" type="text" inputmode="decimal" value="${S.settings.cardRate}" aria-label="IQD for 1 USD on the Iraqi card"><span class="row-v">IQD</span></div></div>
    <div class="sh-acts"><button class="btn" data-act="saveCardRate">Save</button><button class="btn sec" data-act="iqdRefresh">${ic('refresh', 17, 2.4)}Check the market rate now</button></div>`;
}
function redrawIqd() { const t = topSheet(); if (t && t.kind === 'iqd' && !(document.activeElement && document.activeElement.id === 'cardRate')) t.el.innerHTML = iqdInfoHTML(); }
function openLookPicker() {
  openSheet(`${grab}<div class="sh-head"><h2>Books look</h2><p>How your books show in the Ledger.</p></div><div class="list">${LEDGER_LOOKS.map(([k, n, d]) => `<button class="row set" data-act="setLedgerLook" data-v="${k}"><span class="row-b"><span class="row-t">${n}</span><span class="row-s">${d}</span></span>${S.settings.ledgerLook === k ? `<span class="okk">${ic('check', 18, 2.8)}</span>` : ''}</button>`).join('')}</div>
    <div class="sh-acts"><button class="btn plain" data-act="close">Close</button></div>`, { cls: 'lsh', kind: 'llook' });
}
PAGES.ledgerColor = () => {
  const lc = S.settings.ledgerColor;
  return navBar('') + bigTitle('Ledger card color') + `<div class="mcw">${ledgerCardHTML()}</div>
    <div class="ccg">${LEDGER_COLORS.map(([k, n]) => `<button class="ccc" data-act="setLedgerColor" data-c="${k}" aria-pressed="${lc === k}"><span class="mini ${k === 'black' ? 'k-ink' : 'k-' + k}"><span class="holo"></span><span class="mini-lo">my<br>ledger</span></span>
      <span class="ccn"><span>${n}</span>${lc === k ? `<span class="ck">${ic('check', 17, 2.8)}</span>` : ''}</span></button>`).join('')}</div>` + footNote('Changes the Ledger card on Home.');
};
/* ---- themes: pick one, remove the ones you don't want ---- */
function themeChips() {
  const st = S.settings, hid = st.hiddenLooks || [];
  return `<div class="thr">${LOOKS.filter(l => !hid.includes(l[0]) || l[0] === st.look).map(([k, n, g]) => `<button class="thc" data-act="look" data-v="${k}" aria-pressed="${st.look === k}"><i style="background:${g}"></i><span>${n}</span></button>`).join('')}
    <button class="thc mng" data-act="themes" aria-label="Manage themes"><i>${ic('pencil', 18, 2.2)}</i><span>Manage</span></button></div>`;
}
function themesHTML() {
  const st = S.settings, hid = st.hiddenLooks || [];
  const row = ([k, n, g]) => `<div class="row"><span class="thsw" style="background:${g}"></span><span class="row-b"><span class="row-t">${n}</span>${st.look === k ? '<span class="row-s">In use</span>' : ''}</span>${k === 'classic' || st.look === k ? '' : hid.includes(k) ? `<button class="pill" data-act="lookShow" data-v="${k}">Add back</button>` : `<button class="pill red" data-act="lookHide" data-v="${k}">Remove</button>`}</div>`;
  return `${grab}<div class="sh-head"><h2>Themes</h2><p>Remove the ones you don’t want. You can add them back here any time.</p></div>
    <div class="list">${LOOKS.filter(l => !hid.includes(l[0])).map(row).join('')}</div>${hid.length ? `<p class="gl">Removed</p><div class="list">${LOOKS.filter(l => hid.includes(l[0])).map(row).join('')}</div>` : ''}
    <div class="sh-acts"><button class="btn" data-act="close">Done</button></div>`;
}
function redrawThemes() { const t = topSheet(); if (t && t.kind === 'themes') t.el.innerHTML = themesHTML(); refresh(); }

const LEDGER_A = {
  ledgerSwap() { ui.ledger = !ui.ledger; render(); },
  ledgerCard() { openLedgerSummary(); },
  newBook(el) { openBookSheet(null, !!(el && el.dataset.from === 'debt')); },
  editBook(el) { const b = bookById(el.dataset.id); if (b) openBookSheet(b); },
  saveBook(el) { saveBook(el.dataset.id || null); },
  delBook(el) { deleteBook(el.dataset.id); },
  openBook(el) { go('book', { id: el.dataset.id }); },
  addDebt(el) { openDebt({ book: el.dataset.id, dir: el.dataset.dir }); },
  editDebt(el) { const e = entryById(el.dataset.id); if (e) openDebt({ entry: e }); },
  saveDebt() { saveDebt(); },
  delDebt(el) { deleteDebt(el.dataset.id); },
  dbtBook(el) { if (debtState) { debtState.book = el.dataset.id; drawDebt(); } },
  dbtDir(el) { if (debtState) { debtState.dir = el.dataset.v === 'in' ? 'in' : 'out'; drawDebt(); } },
  dbtCur(el) { if (debtState) { debtState.cur = el.dataset.c; drawDebt(); } },
  dbtMore() { if (debtState) openCurrency(debtState.cur, c => { if (debtState) { debtState.cur = c; drawDebt(); } }, { title: 'Currency' }); },
  settle(el) { const e = entryById(el.dataset.id); if (e) openSettle(e); },
  settleAll(el) { settleAll(el.dataset.id); },
  settlePart(el) { settlePart(el.dataset.id); },
  ledgerOpen(el) { S.settings.ledgerOpen = el.dataset.v === 'swipe' ? 'swipe' : 'behind'; write(); refresh(); toast(S.settings.ledgerOpen === 'swipe' ? 'Swipe your spending card to reach the Ledger.' : 'Tap the card behind your spending card to open the Ledger.'); },
  ledgerLookPick() { openLookPicker(); },
  setLedgerLook(el) { S.settings.ledgerLook = el.dataset.v; write(); closeSheet(); refresh(); toast(`Books look: ${(LEDGER_LOOKS.find(l => l[0] === el.dataset.v) || ['', ''])[1]}`); },
  ledgerColor() { go('ledgerColor'); },
  setLedgerColor(el) { S.settings.ledgerColor = el.dataset.c; write(); refresh(); },
  iqdInfo() { openIqdInfo(); refreshIqd().then(() => { redrawIqd(); refresh(); }).catch(() => {}); },
  iqdRefresh() { refreshIqd(true).then(() => { redrawIqd(); refresh(); toast('Dinar rate updated.'); }).catch(() => toast('Can’t reach the rate right now. The last one is kept.')); },
  saveCardRate() {
    const v = +String(($('#cardRate') || {}).value || '').replace(/[^\d.]/g, '');
    if (!(v >= 100 && v <= 100000)) { toast('Type the IQD you pay for 1 USD, e.g. 1560.'); return; }
    S.settings.cardRate = Math.round(v * 100) / 100; persist(); closeSheet(); refresh(); toast(`Iraqi card: 1 USD = ${nfmt(S.settings.cardRate)} IQD`);
  },
  themes() { openSheet(themesHTML(), { cls: 'lsh', kind: 'themes' }); },
  lookHide(el) { const h = S.settings.hiddenLooks || (S.settings.hiddenLooks = []); if (!h.includes(el.dataset.v)) h.push(el.dataset.v); write(); redrawThemes(); },
  lookShow(el) { S.settings.hiddenLooks = (S.settings.hiddenLooks || []).filter(k => k !== el.dataset.v); write(); redrawThemes(); }
};
