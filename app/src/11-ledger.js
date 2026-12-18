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
  { url: 'https://iraqsm.com/data/fx.json', parse: j => j && j.parallel ? { buy: +j.parallel.buy, sell: +j.parallel.sell, pub: Date.parse(j.parallel.publishedAt) || 0, off: j.official ? num(j.official.cbi) : 0 } : null }
];
// where the dinar rate in use comes from: the market (IQWealth), your own rate, or the online rates
function iqdKind() { if (iqdMine()) return 'Yours'; if (iqdMarket()) return 'Market'; const r = getRate('USD', 'IQD'); return r && r.kind === 'manual' ? 'Yours' : 'Online'; }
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
const iqdMine = () => { const v = +S.settings.iqdMine; return v >= 100 ? v : 0; };
// IQD for 1 USD: the market rate, else your own rate, else the online one
function iqdRate() { const y = iqdMine(); if (y) return y; const m = iqdMarket(); if (m) return m; const r = getRate('USD', 'IQD'); return r ? r.rate : 0; }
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
const openBooks = () => LDG().books.filter(b => !b.end);
function sortedBooks() {
  return openBooks().map(bookSums).sort((x, y) => ((y.me.length + y.them.length ? 1 : 0) - (x.me.length + x.them.length ? 1 : 0)) || Math.abs(y.net) - Math.abs(x.net) || x.b.c - y.b.c);
}
function ledgerAll() {
  let getU = 0, giveU = 0;
  const bs = openBooks();
  for (const b of bs) { const s = bookSums(b); getU += s.meU; giveU += s.themU; }
  return { getU, giveU, n: bs.length };
}
// ended books: kept with all their entries, shown under Ended, left out of every total
const endedBooks = () => LDG().books.filter(b => b.end).sort((a, z) => z.end - a.end).map(bookSums);
// the same amount in your other currencies, e.g. "or 116,412 IQD · or 3,736 EGP"
function altAmounts(usd) {
  const a = Math.abs(usd), pref = ['IQD', 'EGP'], rank = k => (pref.indexOf(k) + 1) || 9;
  const ks = S.settings.favorites.filter(k => k !== 'USD').sort((x, y) => rank(x) - rank(y)).slice(0, 2);
  return ks.map(k => { const r = perUsd(k); return r ? `${nfmt(Math.round(a * r))} ${esc(k)}` : ''; }).filter(Boolean);
}
// when a book started: the day it was made, or its oldest entry if that is earlier
function bookStart(b) { let t = b.c > 1.5e12 ? b.c : Infinity; for (const e of LDG().entries) if (e.b === b.id && e.ts < t) t = e.ts; return Number.isFinite(t) ? t : Date.now(); }
function netText(x) { return x.net >= 0.005 ? ['You will get back', 'g'] : x.net <= -0.005 ? ['You will give back', 'r'] : [x.me.length + x.them.length ? 'All even' : 'All settled', 'z']; }
const nameOf = (list, k) => (list.find(l => l[0] === k) || list[0])[1];
const brandLabel = w => `<p class="gl brand"><b>my</b>${w}</p>`;
const PERSON_CARDS = [['card', 'Card', 'A colored card with both sides and the net'], ['table', 'Table', 'Each currency in its own row'], ['big', 'Big total', 'The net first, in big numbers']];
const SWAP_ANIMS = [['rise', 'Rise', 'The card behind comes to the front'], ['slide', 'Slide', 'The new card slides in from the side'], ['flip', 'Flip', 'The new card flips down into place'], ['fade', 'Fade', 'A soft fade'], ['off', 'Off', 'No animation']];
const curLines = (lines, sep = '<br>') => lines.length ? lines.map(([c, k]) => `${money(c, k)} <i>${esc(k)}</i>`).join(sep) : '<span class="none">Nothing</span>';

/* ---- the Ledger card on Home (behind the spending card, or one swipe away) ---- */
const ledgerCls = (col = S.settings.ledgerColor) => (col === 'black' ? 'k-ink' : `k-${col}`) + (lightCard(col) ? ' lt-card' : '');
function ledgerNet() {
  const t = ledgerAll(), net = t.getU - t.giveU;
  return { t, net, cls: net >= 0.005 ? 'g' : net <= -0.005 ? 'r' : 'z', label: net >= 0.005 ? 'You will get back' : net <= -0.005 ? 'You will give back' : 'All even' };
}
// one number: what all your books add up to
function ledgerCardHTML(opts = {}) {
  const { t, net, cls, label } = ledgerNet(), tag = opts.act ? 'button' : 'div';
  return `<${tag} class="mc lgc ${ledgerCls(opts.color)}"${opts.act ? ` data-act="${opts.act}"` : ''} aria-label="My ledger. ${label} ${usdStr(net)} US dollars."><span class="holo"></span>
    <span class="mc-lo lg-lo"><b>my</b><br>ledger</span><span class="mc-cp">${plural(t.n, 'book')}</span>
    <span class="lg1 ${cls}"><span class="k">${label}</span><span class="v">${usdStr(net)}<small>USD</small></span></span>
    <span class="lg2f">All your books together, in US dollars</span></${tag}>`;
}
function peekHTML(which, p, st) {
  if (which === 'ledger') {
    const { net, label, cls } = ledgerNet();
    return `<button class="pk ${ledgerCls()}" data-act="ledgerSwap" aria-label="Open my ledger"><span class="pk-in"><span class="pk-lo"><b>my</b>ledger</span><span class="pk-r ${cls}"><small>${label.toLowerCase()}</small>${usdStr(net)} USD</span></span></button>`;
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
let pagerT = null, swapFx = false;
// after each render: put the swipe pager on the card that is showing, and switch when a swipe ends on the other one
function ledgerAfter() {
  const pg = document.getElementById('pager');
  if (pg) {
    pg.scrollLeft = ui.ledger ? pg.scrollWidth : 0;
    pg.addEventListener('scroll', () => {
      clearTimeout(pagerT);
      pagerT = setTimeout(() => {
        const max = pg.scrollWidth - pg.clientWidth;
        if (max <= 0 || !pg.isConnected) return;
        const on = pg.scrollLeft > max / 2;
        if (on !== !!ui.ledger) { ui.ledger = on; swapFx = true; render(); }
      }, 140);
    }, { passive: true });
  }
  if (swapFx) { swapFx = false; playSwap(); }
}
// the move between the spending card and the Ledger (Settings > My Ledger > Switch animation)
function playSwap() {
  const k = S.settings.swapAnim;
  if (k === 'off' || reduceMotion() || !document.body.animate) return;
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  const front = $('#view .h-card .wst > .mc'), pk = $('#view .h-card .wst > .pk');
  if (front) {
    const kf = k === 'slide' ? [{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }]
      : k === 'flip' ? [{ transform: 'perspective(900px) rotateX(72deg)', transformOrigin: '50% 0', opacity: 0 }, { transform: 'perspective(900px) rotateX(0deg)', transformOrigin: '50% 0', opacity: 1 }]
      : k === 'fade' ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: 'translateY(-46px) scale(.93)', opacity: .55 }, { transform: 'none', opacity: 1 }];
    front.animate(kf, { duration: k === 'flip' ? 540 : 440, easing: ease });
    if (pk) pk.animate(k === 'rise' ? [{ transform: 'translateY(46px) scale(1.04)', opacity: 0 }, { transform: 'none', opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 90, easing: ease, fill: 'backwards' });
  }
  $$('#view .hgrid > :not(.h-card)').forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 90 + i * 45, easing: ease, fill: 'backwards' }));
  const h = $('#view header.lt');
  if (h) h.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
}
function rateLine() {
  const q = S.settings.iqd, m = iqdRate(), mc = S.settings.mainCurrency;
  const parts = [];
  if (m) parts.push(`<b>1 USD = ${rateFmt(m)} IQD</b> ${iqdKind().toLowerCase()}`);
  if (mc !== 'USD' && mc !== 'IQD') { const r = perUsd(mc); if (r) parts.push(`${rateStr(r)} ${esc(mc)}`); }
  return `<button class="lg-rate" data-act="iqdInfo">${ic('globe', 15, 2)}<span>${parts.join(' · ') || 'No dinar rate yet'}</span><span class="src">${iqdMine() ? 'Your rate' : q && q.mid ? 'IQWealth' : 'Rates'}</span></button>`;
}
function ledgerHome(p, st) {
  let h = largeHeader('Ledger', iconBtn('newBook', 'plus', 'New book'));
  let g = `<div class="h-card">${homeCards(p, st, true)}</div><div class="h-tiles">${rateLine()}</div>`;
  const books = sortedBooks(), ended = endedBooks(), newPill = `<button class="pill" data-act="newBook">${ic('plus', 15, 2.4)}New book</button>`;
  let c = '';
  if (books.length) c += secHead('Books', newPill) + booksHTML(books);
  else if (ended.length) c += secHead('Books', newPill) + footNote('No open books. Tap <b>New book</b> to start one.');
  else c += emptyState('book', 'No books yet', 'Tap <b>+</b> at the top and write a name. Each person gets a book: what you gave them, and what they gave you.');
  if (ended.length) c += secHead('Ended', '<span class="hint">Not in your totals</span>') + `<div class="list ended">${ended.map(endedRow).join('')}</div>`;
  g += `<div class="h-cats">${c}</div>`;
  return h + `<div class="hgrid ledger-home">${g}</div>`;
}

function endedRow(x) {
  const b = x.b, [nt, cls] = netText(x);
  return `<button class="row set ebk" data-act="openBook" data-id="${b.id}"><span class="ebk-dot" style="${bookGrad(b)}"></span><span class="row-b"><span class="row-t">Me &amp; ${esc(b.name)}</span><span class="row-s">Ended ${fDay(b.end)} · ${cls === 'z' ? nt.toLowerCase() : `${nt.toLowerCase()} ${usdStr(x.net)} USD`}</span></span>${chev()}</button>`;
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
  const s = 54, n = books.length;
  const lines = Math.max(1, books[0].me.length, books[0].them.length), H = 168 + 18 * lines;
  const cards = books.map((x, i) => {
    const b = x.b, [nt, cls] = netText(x), nm = esc(b.name);
    if (i === 0) return `<button class="cs pa" data-act="openBook" data-id="${b.id}" style="top:0;height:${H}px;z-index:100;${bookGrad(b)}"><span class="pa-h"><span class="pa-t">Me &amp; ${nm}</span><span class="pa-d">Started ${fDay(bookStart(b))}</span></span>
      <span class="pa-c"><span class="pa-p"><span class="pa-s">${nm} gave you</span><span class="pa-v">${usdStr(x.themU)}<small>USD</small></span><span class="pa-l">${curLines(x.them)}</span></span>
      <span class="pa-p"><span class="pa-s">You gave ${nm}</span><span class="pa-v">${usdStr(x.meU)}<small>USD</small></span><span class="pa-l">${curLines(x.me)}</span></span></span>
      <span class="pa-net ${cls}"><span>${nt}</span>${cls !== 'z' ? `<b>${usdStr(x.net)} USD</b>` : ''}</span></button>`;
    return `<button class="cs" data-act="openBook" data-id="${b.id}" style="top:${H - 150 + s * i}px;z-index:${100 - i};${bookGrad(b)}"><span class="cs-row bt"><span class="cs-nm">Me &amp; ${nm}</span><span class="cs-pc">${nt.toLowerCase()}</span>${cls !== 'z' ? `<span class="cs-am">${usdStr(x.net)}<small>USD</small></span>` : ''}</span></button>`;
  });
  return `<div class="cstack bstack" style="height:${n > 1 ? H - 150 + s * (n - 1) + 150 : H}px">${cards.join('')}</div>`;
}
function notebookBook(x) {
  const b = x.b, [nt, cls] = netText(x), nm = esc(b.name);
  return `<button class="nb2" data-act="openBook" data-id="${b.id}"><span class="nb2-t"><span>Me &amp; ${nm}</span><small>Started ${fDay(bookStart(b))}</small></span><span class="nb2-p">
    <span class="nbp"><span class="nm r">${nm}</span><span class="sb">gave you</span><span class="vv">${usdStr(x.themU)}<small>USD</small></span><span class="ln">${curLines(x.them)}</span></span>
    <span class="nbp rt"><span class="nm g">You</span><span class="sb">gave ${nm}</span><span class="vv">${usdStr(x.meU)}<small>USD</small></span><span class="ln">${curLines(x.me)}</span></span></span>
    <span class="nb2-net"><span>${nt}</span>${cls !== 'z' ? `<b class="${cls}">${usdStr(x.net)} USD</b>` : ''}</span></button>`;
}
function balanceBook(x) {
  const b = x.b, [nt, cls] = netText(x), nm = esc(b.name), o = x.themU, m = x.meU, w = o + m > 0 ? 100 * o / (o + m) : 50;
  const bars = (o > 0 ? `<i class="r" style="width:${Math.max(3, w).toFixed(1)}%"></i>` : '') + (m > 0 ? `<i class="g" style="width:${Math.max(3, 100 - w).toFixed(1)}%"></i>` : '');
  return `<button class="bc" data-act="openBook" data-id="${b.id}"><span class="bc-h"><span class="bc-t">Me &amp; ${nm}<small>Started ${fDay(bookStart(b))}</small></span><span class="bc-net ${cls}"><small>${nt.toLowerCase()}</small>${cls !== 'z' ? `${usdStr(x.net)} USD` : ''}</span></span>
    <span class="bc-bar">${bars}</span><span class="bc-ends"><span class="r">${nm} gave you · ${usdStr(o)} USD</span><span class="g">You gave ${nm} · ${usdStr(m)} USD</span></span>
    <span class="bc-cur"><span>${curLines(x.them, ' · ')}</span><span>${curLines(x.me, ' · ')}</span></span></button>`;
}
function tileBook(x) {
  const b = x.b, [nt, cls] = netText(x), nm = esc(b.name);
  return `<button class="tl" data-act="openBook" data-id="${b.id}" style="${bookGrad(b)}"><span class="tl-n">${nm}</span><span class="tl-k">${nt}</span><span class="tl-v">${cls !== 'z' ? usdStr(x.net) : '0'}<small>USD</small></span><span class="tl-s">You gave ${usdStr(x.meU)} · ${nm} ${usdStr(x.themU)}</span></button>`;
}
// the card at the top of a person's page, in three styles (Settings > My Ledger > Person card)
function sideLines(lines) {
  const fav = S.settings.favorites.slice(0, 3), m = new Map(lines.map(([v, k]) => [k, v]));
  return fav.concat(lines.map(l => l[1]).filter(k => !fav.includes(k))).map(k => [m.get(k) || 0, k]);
}
function personCard(x) {
  const b = x.b, nm = esc(b.name), [nt, cls] = netText(x), look = S.settings.personCard;
  const amt = (v, k) => (v ? money(v, k) : '–');
  const alt = cls !== 'z' ? altAmounts(x.net) : [];
  const netRow = `<div class="pc-net ${cls}"><div class="pc-n1"><span>${nt}</span>${cls !== 'z' ? `<b>${usdStr(x.net)} USD</b>` : ''}</div>${alt.map(v => `<div class="pc-n1 alt"><i>or</i><b>${v}</b></div>`).join('')}</div>`;
  if (look === 'table') {
    const them = new Map(x.them.map(([v, k]) => [k, v])), me = new Map(x.me.map(([v, k]) => [k, v]));
    const fav = S.settings.favorites.slice(0, 3), keys = fav.concat(Array.from(new Set(x.them.concat(x.me).map(l => l[1]))).filter(k => !fav.includes(k)));
    return `<div class="pc pc-table"><div class="pt-row pt-h"><span></span><span class="r">${nm} gave you</span><span class="g">You gave ${nm}</span></div>
      ${keys.map(k => `<div class="pt-row"><span class="pt-c">${esc(k)}</span><span>${amt(them.get(k), k)}</span><span>${amt(me.get(k), k)}</span></div>`).join('')}
      <div class="pt-row pt-tot"><span>Total in USD</span><span>${usdStr(x.themU)}</span><span>${usdStr(x.meU)}</span></div>${netRow}</div>`;
  }
  const side = lines => sideLines(lines).map(([v, k]) => `${amt(v, k)} <i>${esc(k)}</i>`).join('<br>');
  if (look === 'big') {
    const o = x.themU, m = x.meU, w = o + m > 0 ? 100 * o / (o + m) : 50;
    return `<div class="pc pc-big"><div class="pcb-k ${cls}">${nt}</div><div class="pcb-v ${cls}">${cls === 'z' ? '0' : usdStr(x.net)}<small>USD</small></div>${alt.length ? `<div class="pcb-alt ${cls}">${alt.map(v => `<span><i>or</i> <b>${v}</b></span>`).join('')}</div>` : ''}
      <div class="pcb-bar">${o > 0 ? `<i class="r" style="width:${Math.max(3, w).toFixed(1)}%"></i>` : ''}${m > 0 ? `<i class="g" style="width:${Math.max(3, 100 - w).toFixed(1)}%"></i>` : ''}</div>
      <div class="pcb-ends"><div><span class="r">${nm} gave you</span><b>${usdStr(o)} USD</b><span class="pcb-l">${side(x.them)}</span></div>
      <div class="rt"><span class="g">You gave ${nm}</span><b>${usdStr(m)} USD</b><span class="pcb-l">${side(x.me)}</span></div></div></div>`;
  }
  const col = (label, tot, lines) => `<div class="pc-col"><div class="pc-l">${label}</div><div class="pc-v">${usdStr(tot)}<small>USD</small></div><div class="pc-lines">${sideLines(lines).map(([v, k]) => `<span><b>${amt(v, k)}</b> ${esc(k)}</span>`).join('')}</div></div>`;
  return `<div class="pc pc-card" style="${bookGrad(b)}"><div class="pc-cols">${col(`${nm} gave you`, x.themU, x.them)}${col(`You gave ${nm}`, x.meU, x.me)}</div>${netRow}</div>`;
}

/* ---- one book ---- */
PAGES.book = pg => {
  const b = bookById(pg.id);
  if (!b) return null;
  const x = bookSums(b), nm = esc(b.name);
  let h = navBar('', `<button class="nb-i" data-act="editBook" data-id="${b.id}" aria-label="Rename or delete this book">${ic('pencil', 20, 2)}</button>`);
  h += bigTitle(`Me &amp; ${nm}`) + `<p class="sub-t bk-st">Started ${fDay(bookStart(b))}</p>`;
  if (b.end) h += `<div class="ended-bn"><span>Ended ${fDay(b.end)}. It isn’t counted in your totals.</span><button class="pill" data-act="reopenBook" data-id="${b.id}">Reopen</button></div>`;
  h += personCard(x);
  if (!b.end) h += `<div class="lg-add"><button class="o" data-act="addDebt" data-id="${b.id}" data-dir="in">${ic('plus', 17, 2.8)}${nm} gave me</button><button class="g" data-act="addDebt" data-id="${b.id}" data-dir="out">${ic('plus', 17, 2.8)}I gave ${nm}</button></div>`;
  const es = LDG().entries.filter(e => e.b === b.id).sort((a, z) => z.ts - a.ts || z.c - a.c);
  const open = es.filter(e => left(e) > 0), done = es.filter(e => !(left(e) > 0)).sort((a, z) => (z.pd || 0) - (a.pd || 0));
  if (!es.length) h += footNote(`Nothing written yet. Tap “I gave ${nm}” when you give ${nm} money or pay for them, and “${nm} gave me” when it’s the other way round.`);
  if (open.length) h += secHead('Not settled', '<span class="hint">Tap ○ when it comes back</span>') + `<div class="list">${open.map(e => debtRow(e, b)).join('')}</div>`;
  if (done.length) h += secHead('Settled') + `<div class="list">${done.map(e => debtRow(e, b)).join('')}</div>`;
  if (x.miss) h += footNote('Some currencies have no rate yet, so they are left out of the USD totals.');
  if (!b.end) h += `<button class="btn endb end-bk" data-act="endBook" data-id="${b.id}">${ic('check', 17, 2.6)}End this book</button>` + footNote('Ending moves the book to Ended, under your books, and leaves it out of your totals. Nothing is deleted, and you can reopen it.');
  return h + rateNote();
};
function rateNote() {
  const q = S.settings.iqd;
  return footNote(`USD totals use today’s rates.${iqdMine() ? ` Dinar: 1 USD = ${rateFmt(iqdMine())} IQD, your own rate.` : q && q.mid ? ` Dinar: 1 USD = ${rateFmt(q.mid)} IQD, market rate from <a href="https://iraqsm.com/fx" target="_blank" rel="noopener">IQWealth (iraqsm.com)</a>.` : ''}`);
}
function debtRow(e, b) {
  const out = e.dir === 'out', l = left(e), done = !(l > 0), nm = esc(b.name);
  const c = done ? ['#AEAEB4', '#7C7C84'] : out ? ['#3DD068', '#1B9A45'] : ['#FF6B6B', '#D93025'];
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
    <p class="fn">The book is called “Me &amp; name”.</p>${b ? `<button class="btn ${b.end ? 'sec' : 'endb'} mt2" data-act="${b.end ? 'reopenBook' : 'endBook'}" data-id="${b.id}">${b.end ? 'Reopen this book' : 'End this book'}</button>` : ''}${b ? `<button class="btn red mt2" data-act="delBook" data-id="${b.id}">${ic('trash', 18, 2)}Delete this book</button>` : ''}</div>`;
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
    withUndo(`Deleted · Me & ${b.name}`, before, true);
  } });
}
function endBook(id) {
  const b = bookById(id);
  if (!b || b.end) return;
  const x = bookSums(b), [nt, cls] = netText(x);
  const now = cls === 'z' ? 'Everything in it is settled.' : `Not settled yet: ${nt.toLowerCase()} ${usdStr(x.net)} USD.`;
  confirmSheet({ title: `End “Me &amp; ${esc(b.name)}”?`, text: `${now} It moves to Ended and is left out of your totals. Nothing is deleted, and you can reopen it anytime.`, ok: 'End book', okCls: 'endb', onOk: () => {
    const before = snapshot();
    b.end = Date.now();
    persist(); closeAll();
    if (topPage() && topPage().page === 'book') ui.stack.pop();
    render();
    withUndo(`Ended · Me & ${b.name}`, before, true);
  } });
}
function reopenBook(id) {
  const b = bookById(id);
  if (!b || !b.end) return;
  const before = snapshot();
  delete b.end;
  persist(); closeAll(); refresh();
  withUndo(`Reopened · Me & ${b.name}`, before);
}
let debtState = null;
function openDebt(o = {}) {
  const e = o.entry, books = openBooks();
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
  if (ppl) ppl.innerHTML = openBooks().map(x => `<button class="chp${x.id === d.book ? ' on' : ''}" data-act="dbtBook" data-id="${x.id}">${esc(x.name)}</button>`).join('') + `<button class="chp" data-act="newBook" data-from="debt">${ic('plus', 14, 2.6)}New</button>`;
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
  withUndo(`Deleted · ${money(e.amt, e.cur)} ${e.cur}`, before, true);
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
  const act = new Set(openBooks().map(b => b.id));
  for (const e of LDG().entries) { const l = left(e); if (!(l > 0) || !act.has(e.b)) continue; const o = e.dir === 'out' ? me : them; o[e.cur] = (o[e.cur] || 0) + l; }
  const t = ledgerAll();
  const rows = (o, cls) => Object.keys(o).sort(curOrder).map(c => { const u = c === 'USD' ? null : toUsd(o[c], c); return `<div class="row"><span class="cb">${esc(c)}</span><span class="row-b"><span class="row-t ${cls}">${money(o[c], c)} ${esc(c)}</span></span><span class="row-v">${u != null ? `≈ ${usdStr(u)} USD` : ''}</span></div>`; }).join('')
    || '<div class="row"><span class="row-b"><span class="row-t mut">Nothing</span></span></div>';
  const ln = ledgerNet();
  openSheet(`${grab}<div class="sh-head"><h2>${ln.label} ${usdStr(ln.net)} USD</h2><p>${plural(t.n, 'book')} · totals in US dollars</p></div>
    <p class="gl">You gave them · ${usdStr(t.getU)} USD</p><div class="list">${rows(me, 'pos')}</div>
    <p class="gl">They gave you · ${usdStr(t.giveU)} USD</p><div class="list">${rows(them, 'neg')}</div>${rateNote()}
    <div class="sh-acts"><button class="btn plain" data-act="close">Close</button></div>`, { cls: 'lsh', kind: 'lsum' });
}
function openIqdInfo() { openSheet(iqdInfoHTML(), { cls: 'lsh', kind: 'iqd' }); }
function iqdInfoHTML() {
  const q = S.settings.iqd, m = iqdRate(), mine = iqdMine(), mk = iqdMarket();
  return `${grab}<div class="sh-head"><h2>Dinar rate</h2><p>IQD always goes through the US dollar.</p></div>
    <div class="pb"><div class="k">${mine ? 'Your rate' : mk ? 'Market rate, Baghdad' : 'Dinar rate'}</div><div class="v">${m ? rateFmt(m) : '–'}<small>IQD</small></div>
      <div class="s">${mine ? `for 1 USD${mk ? ` · market rate ${rateFmt(mk)}` : ''}` : mk ? `for 1 USD${q.pub ? ` · published ${fDay(q.pub)}` : ''}` : 'Not loaded yet'}</div></div>
    <p class="fn">${mk ? `Data from <a href="https://iraqsm.com/fx" target="_blank" rel="noopener">IQWealth (iraqsm.com)</a>, checked ${ago(q.at)}.${q.off ? ` Official rate: ${nfmt(q.off)}.` : ''}` : 'The app gets the market rate from IQWealth (iraqsm.com) when you are online.'} ${mine ? 'Your rate is used instead, in the Ledger and for expenses paid in cash.' : 'Used in the Ledger and for expenses paid in cash.'}</p>
    <p class="gl">Your rate</p><div class="list">${iqdMineRow()}</div>
    <p class="gl">Iraqi card</p><div class="list"><div class="row"><span class="row-b"><span class="row-t">1 USD on the Iraqi card</span><span class="row-s">For expenses saved with “Iraqi card”</span></span><input id="cardRate" class="field rate-in" type="text" inputmode="decimal" value="${S.settings.cardRate}" aria-label="IQD for 1 USD on the Iraqi card"><span class="row-v">IQD</span></div></div>
    <div class="sh-acts"><button class="btn" data-act="saveCardRate">Save</button><button class="btn sec" data-act="iqdRefresh">${ic('refresh', 17, 2.4)}Check the market rate now</button></div>`;
}
function iqdMineRow() {
  const mine = iqdMine(), mk = iqdMarket();
  return `<div class="row wrap"><span class="row-b"><span class="row-t">1 USD = your rate</span><span class="row-s">${mine ? 'In use instead of the market rate. Clear it to go back.' : 'If IQWealth is down or wrong. Leave it empty to use the market rate.'}</span></span><input id="iqdMine" class="field rate-in" type="text" inputmode="decimal" value="${mine || ''}" placeholder="${mk ? rateFmt(mk) : 'e.g. 1,690'}" aria-label="Your IQD for 1 USD"><span class="row-v">IQD</span></div>`;
}
// Settings > Exchange rates: the Iraqi dinar market rate, and your own rate for when IQWealth is down
function iqdRatesHTML() {
  const q = S.settings.iqd, mk = iqdMarket(), mine = iqdMine();
  return groupLabel('Iraqi dinar, market') + `<div class="list"><button class="row set" data-act="iqdInfo"><span class="cb">IQD</span><span class="row-b"><span class="row-t">1 USD = ${mk ? rateFmt(mk) : '–'} IQD</span><span class="row-s">${mk ? `IQWealth${q.pub ? ` · published ${fDay(q.pub)}` : ''}${mine ? ' · not in use' : ''}` : 'Can’t load the market rate right now'}</span></span>${chev()}</button>${iqdMineRow()}</div>`
    + `<div class="pg-acts"><button class="btn" data-act="saveIqdMine">Save my rate</button>${mine ? '<button class="btn plain" data-act="clearIqdMine">Use the market rate again</button>' : ''}</div>`;
}
function readIqdMine() {
  const el = $('#iqdMine');
  if (!el) return null;
  const raw = String(el.value || '').replace(/[^\d.]/g, '');
  if (!raw) return 0;
  const v = +raw;
  return v >= 100 && v <= 100000 ? Math.round(v * 100) / 100 : -1;
}
// while you check the rate by hand, the sheet keeps its loading circle and check mark until they are done
let iqdManual = false;
function redrawIqd() { if (iqdManual) return; const t = topSheet(); if (t && t.kind === 'iqd' && !(document.activeElement && document.activeElement.id === 'cardRate')) t.el.innerHTML = iqdInfoHTML(); }
function openPicker(title, sub, list, cur, act) {
  openSheet(`${grab}<div class="sh-head"><h2>${title}</h2><p>${sub}</p></div><div class="list">${list.map(([k, n, d]) => `<button class="row set" data-act="${act}" data-v="${k}"><span class="row-b"><span class="row-t">${n}</span><span class="row-s">${d}</span></span>${cur === k ? `<span class="okk">${ic('check', 18, 2.8)}</span>` : ''}</button>`).join('')}</div>
    <div class="sh-acts"><button class="btn plain" data-act="close">Close</button></div>`, { cls: 'lsh', kind: 'pick' });
}
PAGES.ledgerColor = () => {
  const lc = S.settings.ledgerColor;
  return navBar('') + bigTitle('Ledger card color') + `<div class="mcw">${ledgerCardHTML()}</div>
    <div class="ccg">${LEDGER_COLORS.map(([k, n]) => `<button class="ccc" data-act="setLedgerColor" data-c="${k}" aria-pressed="${lc === k}"><span class="mini ${k === 'black' ? 'k-ink' : 'k-' + k}"><span class="holo"></span><span class="mini-lo">my<br>ledger</span></span>
      <span class="ccn"><span>${n}</span>${lc === k ? `<span class="ck">${ic('check', 17, 2.8)}</span>` : ''}</span></button>`).join('')}</div>` + footNote('Changes the Ledger card on Home.');
};
/* ---- themes: pick one, remove the ones you don't want ---- */
PAGES.themes = () => {
  const st = S.settings, hid = st.hiddenLooks || [];
  const row = ([k, n, g], removed) => `<div class="row thm">${removed ? `<span class="row-main"><span class="thsw" style="background:${g}"></span><span class="row-b"><span class="row-t">${n}</span></span></span>`
    : `<button class="row-main" data-act="look" data-v="${k}" aria-pressed="${st.look === k}"><span class="thsw" style="background:${g}"></span><span class="row-b"><span class="row-t">${n}</span>${st.look === k ? '<span class="row-s">In use</span>' : ''}</span>${st.look === k ? `<span class="okk">${ic('check', 18, 2.8)}</span>` : ''}</button>`}
    ${k === 'classic' || st.look === k ? '' : removed ? `<button class="pill" data-act="lookShow" data-v="${k}">Add back</button>` : `<button class="pill red" data-act="lookHide" data-v="${k}">Remove</button>`}</div>`;
  return navBar('') + bigTitle('Theme') + '<p class="sub-t">Each theme comes with its card color. Remove the ones you don’t want; you can add them back below.</p>'
    + `<div class="list">${LOOKS.filter(l => !hid.includes(l[0])).map(l => row(l, false)).join('')}</div>`
    + (hid.length ? groupLabel('Removed') + `<div class="list">${LOOKS.filter(l => hid.includes(l[0])).map(l => row(l, true)).join('')}</div>` : '');
};
const LEDGER_A = {
  ledgerSwap() { ui.ledger = !ui.ledger; swapFx = true; render(); },
  ledgerCard() { openLedgerSummary(); },
  newBook(el) { openBookSheet(null, !!(el && el.dataset.from === 'debt')); },
  editBook(el) { const b = bookById(el.dataset.id); if (b) openBookSheet(b); },
  saveBook(el) { saveBook(el.dataset.id || null); },
  delBook(el) { deleteBook(el.dataset.id); },
  endBook(el) { endBook(el.dataset.id); },
  reopenBook(el) { reopenBook(el.dataset.id); },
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
  ledgerLookPick() { openPicker('Books look', 'How your books show in the Ledger.', LEDGER_LOOKS, S.settings.ledgerLook, 'setLedgerLook'); },
  personCardPick() { openPicker('Person card', 'The card at the top of each person’s page.', PERSON_CARDS, S.settings.personCard, 'setPersonCard'); },
  setPersonCard(el) { S.settings.personCard = el.dataset.v; write(); closeSheet(); refresh(); toast(`Person card: ${nameOf(PERSON_CARDS, el.dataset.v)}`); },
  swapAnimPick() { openPicker('Switch animation', 'When you move between your spending card and the Ledger.', SWAP_ANIMS, S.settings.swapAnim, 'setSwapAnim'); },
  setSwapAnim(el) { S.settings.swapAnim = el.dataset.v; write(); closeSheet(); refresh(); toast(`Switch animation: ${nameOf(SWAP_ANIMS, el.dataset.v)}`); },
  setLedgerLook(el) { S.settings.ledgerLook = el.dataset.v; write(); closeSheet(); refresh(); toast(`Books look: ${(LEDGER_LOOKS.find(l => l[0] === el.dataset.v) || ['', ''])[1]}`); },
  ledgerColor() { go('ledgerColor'); },
  setLedgerColor(el) { S.settings.ledgerColor = el.dataset.c; write(); refresh(); },
  iqdInfo() { openIqdInfo(); refreshIqd().then(() => { redrawIqd(); refresh(); }).catch(() => {}); },
  iqdRefresh(el) {
    if (!el || iqdManual) return;
    iqdManual = true;
    const label = el.innerHTML, t0 = Date.now();
    el.classList.add('busy'); el.innerHTML = '<span class="spin" aria-hidden="true"></span>Checking…';
    refreshIqd(true).then(() => setTimeout(() => {
      if (!el.isConnected) { iqdManual = false; refresh(); return; }
      el.classList.remove('busy'); el.classList.add('ok'); el.innerHTML = `<span class="okc" aria-hidden="true">${ic('check', 15, 3.2)}</span>Updated`;
      setTimeout(() => { iqdManual = false; redrawIqd(); refresh(); }, 1100);
    }, Math.max(0, 700 - (Date.now() - t0)))).catch(() => {
      iqdManual = false;
      if (el.isConnected) { el.classList.remove('busy'); el.innerHTML = label; }
      toast('Can’t reach the rate right now. The last one is kept.');
    });
  },
  saveCardRate() {
    const v = +String(($('#cardRate') || {}).value || '').replace(/[^\d.]/g, ''), y = readIqdMine();
    if (!(v >= 100 && v <= 100000)) { toast('Type the IQD you pay for 1 USD, e.g. 1560.'); return; }
    if (y === -1) { toast('Type your IQD for 1 USD, e.g. 1690, or leave it empty.'); return; }
    const had = iqdMine();
    S.settings.cardRate = Math.round(v * 100) / 100;
    if (y !== null) S.settings.iqdMine = y;
    persist(); closeSheet(); refresh();
    toast(y && y !== had ? `Your dinar rate: 1 USD = ${rateFmt(y)} IQD` : !y && had ? 'Back to the market rate from IQWealth' : `Iraqi card: 1 USD = ${nfmt(S.settings.cardRate)} IQD`);
  },
  saveIqdMine() {
    const y = readIqdMine();
    if (y === -1) { toast('Type your IQD for 1 USD, e.g. 1690.'); return; }
    if (!y) { LEDGER_A.clearIqdMine(); return; }
    S.settings.iqdMine = y; persist(); refresh(); toast(`Your dinar rate: 1 USD = ${rateFmt(y)} IQD`);
  },
  clearIqdMine() { S.settings.iqdMine = 0; persist(); refresh(); toast('Back to the market rate from IQWealth'); },
  themes() { go('themes'); },
  lookHide(el) { const h = S.settings.hiddenLooks || (S.settings.hiddenLooks = []); if (!h.includes(el.dataset.v)) h.push(el.dataset.v); write(); refresh(); },
  lookShow(el) { S.settings.hiddenLooks = (S.settings.hiddenLooks || []).filter(k => k !== el.dataset.v); write(); refresh(); }
};
