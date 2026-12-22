/* ---------------- My Donation ----------------
 * S.don = { periods: [...] }, the same shape as the spending periods in 01-data.js, but its items have no category:
 *   { id, amt (cents, in the period's currency), note, ts (noon), c, u, oc?, oa?, rate? (given in another currency),
 *     fx? (its value in USD and IQD when it was saved) }
 * It works like spending: one period is open, ending it saves it and starts a new one, and any past one can be opened again. */
const donPeriods = () => DON().periods;
const donCur = () => openOf(donPeriods()) || null;
const donPast = () => donPeriods().filter(p => p.end != null).sort((a, b) => b.start - a.start);

// what a period adds up to: in its own currency, in USD and IQD (each donation at the rate of its day), and by the currency given
function donSums(p) {
  let total = 0, usd = 0, iqd = 0, miss = 0;
  const by = {};
  for (const it of p.items) {
    total += it.amt;
    if (it.fx) { usd += it.fx.usd; iqd += it.fx.iqd; } else miss++;
    const c = it.oc || p.currency;
    by[c] = (by[c] || 0) + (it.oc ? it.oa : it.amt);
  }
  return { p, code: p.currency, total, usd, iqd, miss, n: p.items.length, by: Object.keys(by).sort(curOrder).map(c => [by[c], c]) };
}
const donNow = () => { const p = donCur(); return p ? donSums(p) : { p: null, code: mainCur(), total: 0, usd: 0, iqd: 0, miss: 0, n: 0, by: [] }; };
// donations saved while no rate was known get their USD and IQD values when the rates arrive
function donFill() {
  if (!S || !S.don) return;
  let n = 0;
  for (const p of donPeriods()) for (const it of p.items) {
    if (it.fx) continue;
    const f = fxFor(it.oc ? it.oa : it.amt, it.oc || p.currency, it.pm === 'card' ? 'card' : 'cash', null);
    if (f && f.usd > 0 && f.iqd > 0) { it.fx = f; delete it.pm; n++; }
  }
  if (n) persist();
}
// the two colors of its icons: taken from the card, or green when the card is a light one
function donTint() {
  const c = S.settings.donColor, h = CARD_HEX[c] || CARD_HEX.emerald;
  return c === 'black' ? ['#48484A', '#1C1C1E'] : lightCard(c) ? ['#3DD068', '#1B9A45'] : [h[0], h[1]];
}
const donGrad = () => { const t = donTint(); return `--a:${t[0]};--b:${t[1]}`; };

/* ---- the card ---- */
const donEq = x => [x.code === 'USD' ? '' : `${usdStr(x.usd)} USD`, x.code === 'IQD' ? '' : `${nfmt(x.iqd)} IQD`].filter(Boolean);
function donCardHTML(opts = {}) {
  const x = opts.p ? donSums(opts.p) : donNow(), total = money(x.total, x.code), tag = opts.act ? 'button' : 'div';
  const size = total.length > 11 ? ' xs' : total.length > 8 ? ' s' : '';
  const sub = opts.sub || (x.p ? 'Current period' : 'Not started yet');
  return `<${tag} class="mc lgc dnc ${inkCls(opts.color || S.settings.donColor)}${opts.p ? ' sm' : ''}"${opts.act ? ` data-act="${opts.act}"` : ''} aria-label="My donation. Total donated ${total} ${esc(x.code)}."><span class="holo"></span><span class="dn-ic">${ic('handHeart', 148, 1.1)}</span>
    <span class="mc-lo lg-lo"><b>my</b><br>donation</span><span class="mc-cp">${esc(sub)}</span>
    <span class="lg1${size}"><span class="k">Total donated</span><span class="v">${total}<small>${esc(x.code)}</small></span></span>
    <span class="dn-eq">${donEq(x).map(t => `<i>${t}</i>`).join('')}</span>${opts.act && x.p ? `<span class="mc-det">Details${ic('right', 14, 2.6)}</span>` : ''}</${tag}>`;
}

/* ---- Home, with this card in front ---- */
function donHome(p, st) {
  const d = donCur(), past = donPast();
  let g = `<div class="h-card">${homeCards(p, st)}</div>`, c = '';
  if (d) {
    const last = sortItems(d.items)[0];
    g += `<div class="h-tiles"><div class="tiles"><div class="tile"><span class="k">Donations</span><span class="v">${d.items.length.toLocaleString('en-US')}</span><span class="s">Since ${fDay(d.start)}</span></div>
      <div class="tile"><span class="k">Last one</span><span class="v">${last ? `${money(last.oc ? last.oa : last.amt, last.oc || d.currency)} <small>${esc(last.oc || d.currency)}</small>` : '–'}</span><span class="s">${last ? dateShort(last.ts) : 'Nothing yet'}</span></div></div>${rateLine()}</div>`;
    c += d.items.length ? recentHTML(d, giftRow, 'openDon')
      : emptyState('handHeart', 'No donations yet', 'Tap the <b>+</b> button to add the first one, in any currency. Its value in USD and IQD is saved with it.');
  } else c += donStartHTML();
  if (past.length) {
    const grad = `linear-gradient(180deg,${donTint().join(',')})`;
    c += secHead('Past periods') + `<div class="list">${past.map(x => {
      const s = donSums(x);
      return `<button class="row" data-act="openDon" data-id="${x.id}">${setIcon('calendar', grad, 17)}<span class="row-b"><span class="row-t"><bdi>${esc(pTitle(x))}</bdi></span><span class="row-s">${s.n ? donEq(s).join(' · ') : 'No donations'}</span></span>
        <span class="row-a">${money(s.total, x.currency)}<small>${esc(x.currency)}</small></span>${chev()}</button>`;
    }).join('')}</div>` + donAllHTML();
  }
  return largeHeader('Donations', iconBtn('add', 'plus', 'New donation')) + `<div class="hgrid ledger-home">${g}<div class="h-cats">${c}</div></div>`;
}
// every period together
function donAllHTML() {
  const cur = {};
  let usd = 0, iqd = 0, n = 0;
  for (const p of donPeriods()) { const s = donSums(p); cur[p.currency] = (cur[p.currency] || 0) + s.total; usd += s.usd; iqd += s.iqd; n += s.n; }
  const cells = [['Donations', n.toLocaleString('en-US')]].concat(Object.keys(cur).sort(curOrder).filter(c => c !== 'USD' && c !== 'IQD').map(c => [c, money(cur[c], c)]), [['USD', usdStr(usd)], ['IQD', nfmt(iqd)]]);
  return secHead('All periods together') + `<div class="stats">${cells.map(([k, v]) => `<div><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`).join('')}</div>`;
}
function donStartHTML() {
  const today = dateKey(Date.now());
  return `<div class="don-st"><div class="empty-ic">${ic('handHeart', 28, 2)}</div><h2>Start your first period</h2>
    <p>Add what you give, in any currency. The total shows in ${esc(mainCur())}, with its value in USD and IQD. End the period whenever you like: it’s saved, and a new one starts.</p>
    <div class="list"><label class="row set"><span class="row-b"><span class="row-t">Starts on</span></span><input id="donFrom" class="date-in" type="date" max="${today}" value="${today}"></label></div>
    <button class="btn" data-act="donStart">Start period</button></div>`;
}
function donBegin(ts) { donPeriods().push({ id: uid(), name: '', start: sod(Math.min(ts, Date.now())), end: null, currency: mainCur(), items: [] }); }
// one donation: who or what for, what it is worth in the other currencies, and what was given
function giftRow(it, p, mode = 'recent') {
  const code = it.oc || p.currency, eq = [];
  if (it.oc) eq.push(`${money(it.amt, p.currency)} ${esc(p.currency)}`);
  if (it.fx && code !== 'USD' && p.currency !== 'USD') eq.push(`${nfmt(it.fx.usd, it.fx.usd < 1000 ? 2 : 0)} USD`);
  if (it.fx && code !== 'IQD' && p.currency !== 'IQD') eq.push(`${nfmt(it.fx.iqd)} IQD`);
  const side = [mode === 'day' ? '' : dateShort(it.ts), it.fx && it.fx.m === 'card' ? 'Iraqi card' : ''].filter(Boolean).join(' · ');
  return `<button class="row gift" data-act="editGift" data-id="${it.id}"><span class="sq" style="${donGrad()};width:38px;height:38px;border-radius:11px">${ic('handHeart', 20, 2)}</span><span class="row-b"><span class="row-t">${it.note ? `<bdi>${esc(it.note)}</bdi>` : 'Donation'}</span><span class="row-s">${eq.length ? '≈ ' + eq.join(' · ') : it.fx ? '' : 'No rate yet'}</span></span>
    <span class="row-a">${money(it.oc ? it.oa : it.amt, code)} ${esc(code)}${side ? `<small>${side}</small>` : ''}</span></button>`;
}
// in the add sheet: what the amount is worth, paid in cash and with the Iraqi card
function donValues(a, p) {
  const cents = amtCents(a.amt), it = a.editId ? p.items.find(i => i.id === a.editId) : null, prev = it && it.fx && it.fx.c === a.cur ? it.fx : null;
  const f = m => (cents > 0 ? fxFor(cents, a.cur, m, prev) : null), cash = f('cash'), card = f('card');
  const v = (x, k, d) => (x ? nfmt(x[k], d) : '–'), rows = [];
  if (a.cur !== 'USD') rows.push(['USD', v(cash, 'usd', 2), v(card, 'usd', 2)]);
  if (a.cur !== 'IQD') rows.push(['IQD', v(cash, 'iqd', 0), v(card, 'iqd', 0)]);
  return `<div class="dv"><div class="dv-r dv-h"><span>Worth</span><span>Cash</span><span>Iraqi card</span></div>${rows.map(r => `<div class="dv-r"><span class="cb">${r[0]}</span><b>${r[1]}</b><b>${r[2]}</b></div>`).join('')}</div>`
    + (cents > 0 && !cash && !card ? '<p class="fn center">No rate yet. The USD and IQD values are filled in when the rates load.</p>' : '');
}

/* ---- one period (Details) ---- */
PAGES.don = pg => {
  const p = donPeriods().find(x => x.id === pg.id);
  if (!p) return null;
  const st = stats(p), x = donSums(p), c = p.currency, isCur = p.end == null;
  let h = navBar(isCur ? 'Details' : '', `<button class="nb-i" data-act="pdf" data-id="${p.id}" aria-label="Export PDF">${ic('pdf', 20, 1.9)}</button>`);
  if (!isCur) h += bigTitle(`<bdi>${esc(pTitle(p))}</bdi>`);
  h += `<div class="mcw">${donCardHTML({ p, color: isCur ? '' : 'titanium', sub: isCur ? `Since ${fMDY(p.start)}` : rangeLabel(p.start, p.end) })}</div>`;
  const big = p.items.reduce((m, i) => (!m || i.amt > m.amt ? i : m), null);
  const cells = [['Start date', fMDY(p.start)], ['Days', `${st.days}${isCur ? '<small>so far</small>' : ''}`], ['Donations', String(x.n)],
    ['Average', x.n ? `${money(x.total / x.n, c, { avg: true })}<small>${esc(c)}</small>` : '–'], ['Biggest', big ? `${compact(big.amt, c)} · ${fMD(big.ts)}` : '–'], ['Given in', x.by.map(b => esc(b[1])).join(' · ') || '–']];
  h += `<div class="stats">${cells.map(([k, v]) => `<div><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>` + donTotals(p, x);
  const act = (a, icon, bg, label, sub = '', red = false) => `<button class="row set" data-act="${a}" data-id="${p.id}">${setIcon(icon, bg)}<span class="row-b"><span class="row-t${red ? ' red' : ''}">${label}</span>${sub ? `<span class="row-s">${sub}</span>` : ''}</span>${chev()}</button>`;
  h += groupLabel('Actions') + '<div class="list">' + (isCur ? act('startDate', 'calendar', '#FF9500', 'Change start date', `Now ${fMDY(p.start)}`) : act('addTo', 'plus', '#34C759', 'Add a missed donation', 'Dated inside this period'))
    + act('pdf', 'pdf', '#007AFF', 'Export PDF report') + act('csvPeriod', 'table', '#34C759', 'Export CSV') + act('rename', 'pencil', '#8E8E93', 'Rename period', p.name ? esc(p.name) : '')
    + (isCur ? act('donEnd', 'flag', '#FF3B30', 'End this period', 'Save it and start a new one', true)
      : act('activate', 'restore', '#5856D6', 'Make this the current period', 'Add donations to it again. The current one is saved.') + act('delPeriod', 'trash', '#FF3B30', 'Delete period', '', true)) + '</div>';
  if (isCur) h += footNote('Ending keeps everything and starts a new period.');
  if (x.n) h += `<div id="exp">${secHead('All donations', `<span class="sh-n">${plural(x.n, 'entry', 'entries')}</span>`)}${dayGroups(p.items, p, giftRow)}</div>`;
  else h += footNote(isCur ? 'No donations yet. Tap + to add one.' : 'No donations in this period.');
  return h;
};
function donTotals(p, x) {
  const row = (code, sub, val) => `<div class="row"><span class="cb">${esc(code)}</span><span class="row-b"><span class="row-t">${esc(CUR_NAMES[code] || code)}</span><span class="row-s">${sub}</span></span><span class="row-v">${val}</span></div>`;
  const ok = x.n > x.miss;
  let h = groupLabel('Totals') + '<div class="list tot">' + row(x.code, 'All donations here', `${money(x.total, x.code)} ${esc(x.code)}`);
  if (x.code !== 'USD') h += row('USD', 'Each at its day’s rate', ok ? `${nfmt(x.usd, 2)} USD` : '–');
  if (x.code !== 'IQD') h += row('IQD', 'Via USD, cash or card', ok ? `${nfmt(x.iqd)} IQD` : '–');
  h += '</div>';
  if (x.miss) h += footNote(`${plural(x.miss, 'donation')} ${x.miss === 1 ? 'has' : 'have'} no USD and IQD value yet. ${x.miss === 1 ? 'It’s' : 'They’re'} filled in when the rates load.`);
  if (x.by.length > 1) h += groupLabel('Given in') + `<div class="list tot">${x.by.map(([v, k]) => row(k, 'As you gave it', `${money(v, k)} ${esc(k)}`)).join('')}</div>`;
  return h;
}

/* ---- ending a period ---- */
function openDonEnd() {
  const p = donCur();
  if (!p) return;
  const x = donSums(p), c = p.currency;
  if (!x.n) {
    confirmSheet({ title: 'Nothing to save yet', text: 'This period has no donations. Restart it from today instead?', ok: 'Restart from today',
      onOk: () => { p.start = sod(Date.now()); persist(); render(); toast('Period restarted from today'); } });
    return;
  }
  openSheet(`${head('End this donation period?', 'It’s saved under Past periods, and a new period starts today.')}
    <div class="stats in-sheet"><div><span class="k">Total donated</span><span class="v">${money(x.total, c)}<small>${esc(c)}</small></span></div><div><span class="k">Donations</span><span class="v">${x.n}</span></div>
      ${donEq(x).map((t, i) => `<div><span class="k">${i ? 'In dinars' : c === 'USD' ? 'In dinars' : 'In dollars'}</span><span class="v">${t}</span></div>`).join('')}</div>
    <label class="fl">Period name<input id="endName" class="field" type="text" maxlength="60" dir="auto" autocomplete="off" placeholder="${esc(autoName(p))}" value="${esc(p.name || autoName(p))}"></label>
    <p class="fn">Named by its dates. You can type another name.</p>
    <div class="sh-acts"><button class="btn" data-act="donEndOk">Save and start new period</button>
      <button class="btn plain" data-act="pdf" data-id="${p.id}">${ic('pdf', 18)}Export PDF first</button><button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'end' });
}
function donEndOk() {
  const p = donCur();
  if (!p) { closeSheet(); return; }
  const name = (($('#endName') || {}).value || '').trim().slice(0, 60), before = snapshot();
  p.end = Date.now();
  p.name = name && name !== autoName(p) ? name : '';
  donBegin(Date.now());
  persist(); closeAll();
  ui.tab = 'home'; ui.stack = []; ui.deck = 'donate';
  render(); window.scrollTo(0, 0);
  withUndo(`“${pTitle(p)}” saved. New period started.`, before);
}

/* ---- files ---- */
function donCsvRows(periods) {
  const num2 = (cents, code) => (zeroDec(code) ? String(Math.round(cents / 100)) : (cents / 100).toFixed(2));
  const rows = [['Date', 'Period', 'Note', 'Given', 'Currency', 'In period currency', 'Period currency', 'USD', 'IQD', 'Paid with']];
  for (const p of periods) for (const it of p.items.slice().sort((a, b) => a.ts - b.ts || a.c - b.c)) {
    const code = it.oc || p.currency;
    rows.push([dateKey(it.ts), csvText(pReportTitle(p)), csvText(it.note), num2(it.oc ? it.oa : it.amt, code), code, num2(it.amt, p.currency), p.currency,
      it.fx ? it.fx.usd.toFixed(2) : '', it.fx ? String(Math.round(it.fx.iqd)) : '', it.fx ? (it.fx.m === 'card' ? 'Iraqi card' : 'Cash') : '']);
  }
  return rows;
}
function donPdfData(p) {
  const st = stats(p), x = donSums(p), c = p.currency, isCur = p.end == null, title = pReportTitle(p);
  const col = S.settings.donColor, colors = CARD_HEX[col] || ['#3A4527', '#1E2712', '#050703'], color = donTint()[1];
  const days = daysPdf(p.items.map(it => ({ it, p })), c);
  for (const d of days) for (const i of d.items) { i.cat = 'Donation'; i.color = color; }
  const big = p.items.reduce((m, i) => (!m || i.amt > m.amt ? i : m), null);
  const cols = [{ label: 'Currency', x: 40, w: 190 }, { label: 'Total', x: 236, w: 150, bold: true }, { label: 'How', x: 392, w: 163, mut: true }];
  const rows = [{ cells: [CUR_NAMES[c] || c, `${money(x.total, c)} ${c}`, 'All donations in this period'] }];
  if (c !== 'USD' && x.n > x.miss) rows.push({ cells: [CUR_NAMES.USD, `${nfmt(x.usd, 2)} USD`, 'Each at the rate of its day'] });
  if (c !== 'IQD' && x.n > x.miss) rows.push({ cells: [CUR_NAMES.IQD, `${nfmt(x.iqd)} IQD`, 'Through USD, cash or card rate'] });
  return {
    kind: 'donation', docTitle: `My Donation — ${title}`, card: { colors, light: lightCard(col) }, brand: 'donation', head: 'My Donation', totalLabel: 'Total donated', daysTitle: 'All donations',
    bannerTitle: isCur ? 'Donations report' : title, bannerSub: `${rangeLabel(p.start, st.end)}${isCur ? ' · in progress' : ''}`, contTitle: title,
    total: money(x.total, c), currency: c,
    stats: [{ label: 'Start date', value: fMDY(p.start) }, { label: 'Days', value: String(st.days) }, { label: 'Donations', value: String(x.n) }, { label: 'Average', value: x.n ? `${money(x.total / x.n, c, { avg: true })} ${c}` : '–' }],
    categories: [], chart: x.n > 1 ? chartPdf(dayListOf(p, st), st.dayMap, c, 0, color) : null,
    highlights: big ? [{ label: 'Biggest donation', value: `${big.note || 'Donation'} · ${money(big.amt, c, { avg: true })} ${c}` }] : [],
    table: { title: 'Totals', note: '', cols, rows }, days, footer: `My Donation · made ${fMDY(Date.now())}`
  };
}

PAGES.donColor = () => inkColorPage('Donation card color', donCardHTML(), 'donation', S.settings.donColor, 'setDonColor', 'Changes the Donation card on Home and in its PDF report.');
const DONATE_A = {
  deckTo(el) { const k = el.dataset.v; if (!DECK.includes(k) || k === ui.deck) return; ui.deck = k; swapFx = true; render(); },
  donCard() { const p = donCur(); if (p) { go('don', { id: p.id }); return; } const i = $('#donFrom'); if (i) i.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  openDon(el) {
    go('don', { id: el.dataset.id });
    const t = el.dataset.to === 'exp' && $('#exp');
    if (t) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 60);
  },
  editGift(el) { for (const p of donPeriods()) { const it = p.items.find(i => i.id === el.dataset.id); if (it) { openAdd(it, p); return; } } },
  donStart() {
    if (donCur()) return;
    donBegin(parseKey(($('#donFrom') || {}).value) || Date.now());
    persist(); render(); toast('Donation period started. Tap + to add a donation.');
  },
  donEnd() { openDonEnd(); },
  donEndOk() { donEndOk(); },
  donColor() { go('donColor'); },
  setDonColor(el) { S.settings.donColor = el.dataset.c; write(); refresh(); }
};
