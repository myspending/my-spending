/* ---------------- Periods tab ---------------- */
TABS.periods = () => {
  const p = cur(), st = stats(p), list = savedList();
  let h = largeHeader('Periods', list.length ? `<button class="pill big" data-act="compare">${ic('swap', 17, 2.2)}Compare</button>` : '');
  h += `<div class="mcw">${mainCardHTML(p, { st, small: true, act: 'openPeriod', sub: `Current · since ${fDay(p.start)}` })}</div>`;
  if (!list.length) return h + footNote('When you end a period, it’s saved here with its totals and a PDF report, and a new period starts. Then you can compare periods.');
  const multiYear = new Set(list.map(x => yearOf(x.end))).size > 1;
  let lastY = null, open = false;
  h += secHead('Past periods', `<button class="lnk" data-act="yearView">Year view</button>`);
  for (const x of list) {
    const y = yearOf(x.end);
    if (multiYear && y !== lastY) { if (open) h += '</div>'; h += `<p class="gl">${y}</p><div class="list">`; open = true; lastY = y; }
    else if (!open) { h += '<div class="list">'; open = true; }
    const s2 = stats(x);
    h += `<button class="row" data-act="openPeriod" data-id="${x.id}">${setIcon('calendar', 'linear-gradient(180deg,#7A90E8,#3A52B8)', 17)}
      <span class="row-b"><span class="row-t"><bdi>${esc(pTitle(x))}</bdi></span><span class="row-s">${x.name ? `${shortRange(x.start, x.end)} · ` : ''}${plural(s2.days, 'day')} · ${plural(s2.count, 'expense')}</span></span>
      <span class="row-a">${money(s2.total, x.currency)}<small>${esc(x.currency)}</small></span>${chev()}</button>`;
  }
  h += '</div>' + footNote('Tap a period to see its expenses, export its PDF, or make it active again. Tap Compare to put two periods side by side.');
  return h;
};

/* ---------------- one period (Details) ---------------- */
// any past period can be made the current one again
const canActivate = p => !!p && p.end != null;
PAGES.period = pg => {
  const p = byId(pg.id);
  if (!p) return null;
  const st = stats(p), c = p.currency, isCur = p.end == null;
  let h = navBar(isCur ? 'Details' : '', `<button class="nb-i" data-act="pdf" data-id="${p.id}" aria-label="Export PDF">${ic('pdf', 20, 1.9)}</button>`);
  if (!isCur) h += bigTitle(`<bdi>${esc(pTitle(p))}</bdi>`);
  h += `<div class="mcw">${mainCardHTML(p, { st, small: true, color: isCur ? S.settings.cardColor : 'titanium', sub: isCur ? `Since ${fMDY(p.start)}` : rangeLabel(p.start, p.end) })}</div>`;
  const hi = st.hiDay;
  const cells = [
    ['Start date', fMDY(p.start)], ['Days', `${st.days}${isCur ? '<small>so far</small>' : ''}`], ['Entries', String(st.count)],
    ['Daily average', `${money(st.avg, c, { avg: true })}<small>${esc(c)}</small>`], ['Highest day', hi ? `${fMD(hi.ts)} · ${compact(hi.amt, c)}` : '–'],
    ['Currencies', st.currencies.join(' · ')]
  ];
  h += `<div class="stats">${cells.map(([k, v]) => `<div><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>`;
  const act = (a, icon, bg, label, sub = '', red = false, extra = '') => `<button class="row set" data-act="${a}" data-id="${p.id}"${extra}>${setIcon(icon, bg)}<span class="row-b"><span class="row-t${red ? ' red' : ''}">${label}</span>${sub ? `<span class="row-s">${sub}</span>` : ''}</span>${chev()}</button>`;
  h += periodTotals(p, st);
  h += groupLabel('Actions') + '<div class="list">';
  if (isCur) h += act('startDate', 'calendar', '#FF9500', 'Change start date', `Now ${fMDY(p.start)}`);
  else h += act('addTo', 'plus', '#34C759', 'Add a missed expense', 'Dated inside this period');
  h += act('pdf', 'pdf', '#007AFF', 'Export PDF report') + act('csvPeriod', 'table', '#34C759', 'Export CSV') + act('rename', 'pencil', '#8E8E93', 'Rename period', p.name ? esc(p.name) : '');
  if (isCur) h += act('end', 'flag', '#FF3B30', 'End this period', 'Save it and start a new one', true);
  if (canActivate(p)) h += act('activate', 'restore', '#5856D6', 'Make this the current period', 'Add expenses to it again. The current one is saved.');
  if (!isCur) h += act('delPeriod', 'trash', '#FF3B30', 'Delete period', '', true);
  h += '</div>';
  if (isCur) h += footNote('Ending keeps everything and starts a new period.');
  if (p.gaps && p.gaps.length) h += footNote(`Not counted in its days (another period was active then): ${p.gaps.map(g => shortRange(g[0], g[1])).join(', ')}.`);
  if (st.count) {
    h += secHead('By category') + catBars(st.cats, st.total, c, { act: 'openCat', pid: p.id });
    h += `<div id="exp">${secHead('All expenses', `<span class="sh-n">${plural(st.count, 'entry', 'entries')}</span>`)}${dayGroups(p.items, p)}</div>`;
  } else h += footNote(isCur ? 'No expenses yet. Tap + to add one.' : 'No expenses in this period.');
  return h;
};

/* ---------------- end / reopen / rename / start date ---------------- */
function openEnd() {
  const p = cur(), st = stats(p), c = p.currency;
  if (!st.count) {
    confirmSheet({
      title: 'Nothing to save yet', text: 'This period has no expenses. Restart it from today instead?', ok: 'Restart from today',
      onOk: () => { p.start = sod(Date.now()); persist(); render(); toast('Period restarted from today'); }
    });
    return;
  }
  const top = st.cats[0];
  openSheet(`${head('End current period?', 'It’s saved in Periods, and a new period starts today.')}
    <div class="stats in-sheet"><div><span class="k">Total spent</span><span class="v">${money(st.total, c)}<small>${esc(c)}</small></span></div>
      <div><span class="k">Daily average</span><span class="v">${money(st.avg, c, { avg: true })}<small>${esc(c)}</small></span></div>
      <div><span class="k">Days</span><span class="v">${st.days}</span></div><div><span class="k">Top category</span><span class="v">${esc(catName(top.id))}</span></div></div>
    <label class="fl">Period name<input id="endName" class="field" type="text" maxlength="60" dir="auto" autocomplete="off" placeholder="${esc(autoName(p))}" value="${esc(p.name || autoName(p))}"></label>
    <p class="fn">Named by its dates. You can type another name.</p>
    <div class="sh-acts"><button class="btn" data-act="endOk">Save and start new period</button>
      <button class="btn plain" data-act="pdf" data-id="${p.id}">${ic('pdf', 18)}Export PDF first</button>
      <button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'end' });
}
function endOk() {
  const p = cur();
  const name = (($('#endName') || {}).value || '').trim().slice(0, 60);
  const before = snapshot(), now = Date.now();
  p.end = now;
  // the dates are not saved as a name, so the name stays right if the period is made active and ended again
  p.name = name && name !== autoName(p) ? name : '';
  S.periods.push({ id: uid(), name: '', start: sod(now), end: null, currency: mainCur(), items: [] });
  persist();
  closeAll();
  ui.tab = 'home'; ui.stack = [];
  render();
  window.scrollTo(0, 0);
  withUndo(`“${pTitle(p)}” saved. New period started.`, before);
}

/* ---------------- compare two periods ---------------- */
function compareDefaults() {
  const list = savedList(), c = cur();
  const all = [c].concat(list).filter(Boolean);
  const done = list;
  if (done.length >= 2) return { a: done[0].id, b: done[1].id };
  if (all.length >= 2) return { a: all[0].id, b: all[1].id };
  return { a: all[0] && all[0].id, b: all[0] && all[0].id };
}
function chgChip(a, b, invert = false) {
  if (!b) return a ? '<span class="chg up">new</span>' : '<span class="chg eq">–</span>';
  const p = Math.round((a - b) / b * 100);
  if (!p) return '<span class="chg eq">0%</span>';
  const up = invert ? p < 0 : p > 0;
  return `<span class="chg ${up ? 'up' : 'dn'}">${p > 0 ? '+' : ''}${p}%</span>`;
}
// width of a chart inside a card: the screen (or the right side on iPad) minus margins
function chartW() {
  const vw = window.innerWidth;
  let w = inSplit ? vw - Math.max(360, vw * 0.4) : vw;
  if (isWide()) w = Math.min(w, 760);
  return Math.max(250, Math.round(w - 64));
}
function runningSvg(A, B, nDays, code) {
  const w = chartW(), h = 128, pad = 6, right = 52;
  const cum = x => {
    const out = []; let acc = 0;
    for (const d of dayListOf(x.p, x.st)) { acc += x.st.dayMap[d] || 0; out.push(acc); }
    return out;
  };
  const a = cum(A), b = cum(B);
  const mx = Math.max(1, a[a.length - 1] || 0, b[b.length - 1] || 0);
  const n = Math.max(a.length, b.length, 2);
  const X = i => pad + i * (w - right - pad) / (n - 1), Y = v => h - 14 - v / mx * (h - 30);
  const path = arr => arr.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const ea = [X(a.length - 1), Y(a[a.length - 1] || 0)], eb = [X(b.length - 1), Y(b[b.length - 1] || 0)];
  const close = Math.abs(ea[1] - eb[1]) < 14;
  return `<svg class="run" viewBox="0 0 ${w} ${h + 10}" width="100%" height="${h + 10}" preserveAspectRatio="none">
    <line x1="${pad}" y1="${h - 14}" x2="${w - right}" y2="${h - 14}" class="axis"/>
    <path d="${path(b)}" class="lb"/><path d="${path(a)}" class="la"/>
    <circle cx="${eb[0].toFixed(1)}" cy="${eb[1].toFixed(1)}" r="4" class="db"/><circle cx="${ea[0].toFixed(1)}" cy="${ea[1].toFixed(1)}" r="4" class="da"/>
    <text x="${(ea[0] + 8).toFixed(1)}" y="${(ea[1] + (close && ea[1] <= eb[1] ? -2 : 4)).toFixed(1)}" class="ta">${compact(a[a.length - 1] || 0, code)}</text>
    <text x="${(eb[0] + 8).toFixed(1)}" y="${(eb[1] + (close && eb[1] < ea[1] ? -2 : 12)).toFixed(1)}" class="tb">${compact(b[b.length - 1] || 0, code)}</text>
    <text x="${pad}" y="${h + 6}" class="tx">Day 1</text><text x="${w - right}" y="${h + 6}" class="tx" text-anchor="end">Day ${n}</text></svg>`;
}
PAGES.compare = pg => {
  const pa = byId(pg.a), pb = byId(pg.b);
  if (!pa || !pb) return null;
  const sameDays = !!pg.same;
  const full = [stats(pa), stats(pb)];
  const lim = sameDays ? Math.min(full[0].days, full[1].days) : 0;
  const A = { p: pa, st: lim ? stats(pa, Date.now(), lim) : full[0] }, B = { p: pb, st: lim ? stats(pb, Date.now(), lim) : full[1] };
  const code = pa.currency, mixed = pa.currency !== pb.currency;
  const nameA = pTitle(pa), nameB = pTitle(pb);
  const sel = (x, side) => `<button class="psel ${side}${side === 'a' ? ' k-' + S.settings.cardColor : ''}" data-act="cmpPick" data-side="${side}">
      <span class="t1"><span><i class="cdot"></i> Period ${side.toUpperCase()}</span>${ic('down', 14, 2.4)}</span>
      <span><b><bdi>${esc(pTitle(x.p))}</bdi></b><small>${x.p.name || x.p.end == null ? `${shortRange(x.p.start, x.p.end == null ? Date.now() : x.p.end)} · ` : ''}${plural(stats(x.p).days, 'day')}</small></span></button>`;
  let h = navBar('Compare', `<button class="nb-i" data-act="pdfCompare" aria-label="Export comparison PDF">${ic('share', 20, 2)}</button>`);
  h += `<div class="cmpsel">${sel(A, 'a')}<span class="vs">vs</span>${sel(B, 'b')}</div>`;
  if (mixed) h += `<p class="warn">These periods use different currencies (${esc(pa.currency)} and ${esc(pb.currency)}). Amounts are shown as saved, not converted.</p>`;
  const d = A.st.total - B.st.total;
  const res = !B.st.total && !A.st.total ? '' : d === 0 ? `<div class="res eq">You spent the same in both</div>`
    : `<div class="res ${d > 0 ? 'up' : 'dn'}">${ic(d > 0 ? 'arrowUp' : 'arrowDown', 16, 2.6)}<span>You spent ${money(Math.abs(d), code)} ${esc(code)} ${d > 0 ? 'more' : 'less'} in <bdi>${esc(nameA)}</bdi>${B.st.total ? ` (${d > 0 ? '+' : '−'}${Math.abs(Math.round(d / B.st.total * 100))}%)` : ''}</span></div>`;
  h += `<div class="card"><b class="card-t">Total spent${lim ? ` · first ${plural(lim, 'day')}` : ''}</b><div class="two">
      <div><span class="tk"><i class="cdot a"></i><bdi>${esc(nameA)}</bdi></span><span class="tv">${money(A.st.total, pa.currency)}<small>${esc(pa.currency)}</small></span></div>
      <div><span class="tk"><i class="cdot b"></i><bdi>${esc(nameB)}</bdi></span><span class="tv">${money(B.st.total, pb.currency)}<small>${esc(pb.currency)}</small></span></div></div>${res}</div>`;
  const hiA = A.st.hiDay, hiB = B.st.hiDay;
  const rows = [
    ['Daily average', money(A.st.avg, code, { avg: true }), money(B.st.avg, pb.currency, { avg: true }), chgChip(A.st.avg, B.st.avg)],
    ['Entries', String(A.st.count), String(B.st.count), chgChip(A.st.count, B.st.count)],
    ['Days', String(A.st.days), String(B.st.days), '<span class="chg eq">–</span>'],
    ['Highest day', hiA ? `${compact(hiA.amt, code)}<small>${fMD(hiA.ts)}</small>` : '–', hiB ? `${compact(hiB.amt, pb.currency)}<small>${fMD(hiB.ts)}</small>` : '–', hiA && hiB ? chgChip(hiA.amt, hiB.amt) : '']
  ];
  h += `<div class="card ct"><div class="crow h"><span></span><span>A</span><span>B</span><span>Change</span></div>
    ${rows.map(r => `<div class="crow"><span class="m">${r[0]}</span><span class="a">${r[1]}</span><span class="b">${r[2]}</span>${r[3] || '<span></span>'}</div>`).join('')}
    <div class="crow sw"><span class="m">Same number of days</span>${toggle(sameDays, 'cmpSame')}</div></div>`;
  h += footNote('Turn on “Same number of days” when one period is still running, for a fair comparison.');
  h += `<div class="card"><div class="card-h"><b>Running total</b><span>day by day</span></div>${runningSvg(A, B, lim, code)}
    <div class="lgd"><span><i class="cdot a"></i><bdi>${esc(nameA)}</bdi></span><span><i class="cdot b"></i><bdi>${esc(nameB)}</bdi></span></div></div>`;
  const ids = Array.from(new Set(A.st.cats.map(x => x.id).concat(B.st.cats.map(x => x.id))));
  const amtA = id => (A.st.cats.find(x => x.id === id) || { amt: 0 }).amt, amtB = id => (B.st.cats.find(x => x.id === id) || { amt: 0 }).amt;
  ids.sort((x, y) => (amtA(y) - amtA(x)) || (amtB(y) - amtB(x)));
  const mx = Math.max(1, ...ids.map(id => Math.max(amtA(id), amtB(id))));
  h += `<div class="card"><div class="card-h"><b>By category</b><span>highest first</span></div>${ids.map(id => {
    const va = amtA(id), vb = amtB(id);
    return `<div class="ccat"><div class="ccat-t">${catIcon(id, 28, 15, 8)}<b>${esc(catName(id))}</b>${chgChip(va, vb)}</div>
      <div class="br a"><i style="width:${(va / mx * 78).toFixed(1)}%"></i><span>${money(va, code, { avg: true })}</span></div>
      <div class="br b"><i style="width:${(vb / mx * 78).toFixed(1)}%"></i><span>${money(vb, pb.currency, { avg: true })}</span></div></div>`;
  }).join('') || '<p class="fn">No expenses in these periods.</p>'}</div>`;
  return h;
};
function openPeriodPicker(side) {
  const pg = topPage();
  const list = [cur()].concat(savedList()).filter(Boolean);
  const selected = side === 'a' ? pg.a : pg.b;
  openSheet(`${sheetNav(`Period ${side.toUpperCase()}`, '', 'Cancel')}<div class="list">${list.map(p => {
    const st = stats(p);
    return `<button class="row" data-act="cmpSet" data-side="${side}" data-id="${p.id}"><span class="row-b"><span class="row-t"><bdi>${esc(pTitle(p))}</bdi></span><span class="row-s">${shortRange(p.start, p.end == null ? Date.now() : p.end)} · ${money(st.total, p.currency)} ${esc(p.currency)}</span></span>${p.id === selected ? `<span class="ck">${ic('check', 20, 2.6)}</span>` : ''}</button>`;
  }).join('')}</div>`, { kind: 'cmpPick', tall: true });
}
