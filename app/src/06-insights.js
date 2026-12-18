/* ---------------- Insights ---------------- */
function barsHTML(vals, labels, opts = {}) {
  const mx = Math.max(1, ...vals);
  const n = vals.length;
  return `<div class="bars${n > 16 ? ' thin' : ''}">${vals.map((v, i) => {
    const hgt = v ? Math.max(3, v / mx * (opts.h || 104)) : 2;
    const on = opts.on === i ? ' on' : '';
    const lab = labels[i] == null ? '' : labels[i];
    const inner = `<i style="height:${hgt.toFixed(1)}px"${v ? '' : ' class="z"'}></i><em>${lab}</em>`;
    return opts.act ? `<button class="b${on}" data-act="${opts.act}" data-i="${i}" aria-label="${esc(opts.aria ? opts.aria(i) : lab)}">${inner}</button>` : `<span class="b${on}">${inner}</span>`;
  }).join('')}${opts.avg ? `<span class="avg" style="bottom:${(opts.avg / mx * (opts.h || 104) + 20).toFixed(1)}px"><span>avg ${opts.avgLabel}</span></span>` : ''}</div>`;
}
function curSeg(list, code) {
  if (list.length < 2) return '';
  return `<div class="seg mt">${list.map(c => `<button data-act="icur" data-c="${c}" aria-pressed="${c === code}">${c}</button>`).join('')}</div>`;
}
TABS.insights = () => {
  const mode = ui.insights;
  let h = largeHeader('Insights');
  h += `<div class="seg">${[['period', 'Period'], ['month', 'Month'], ['year', 'Year']].map(([k, l]) => `<button data-act="imode" data-m="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}</div>`;
  if (mode === 'period') return h + insightsPeriod();
  if (mode === 'month') return h + insightsMonth();
  return h + insightsYear();
};
function insightsYear() {
  const years = yearsAvailable();
  let y = ui.iy || thisYear();
  if (!years.includes(y)) y = thisYear();
  const curs = currenciesIn(new Date(y, 0, 1).getTime(), new Date(y + 1, 0, 1).getTime() - 1);
  const code = ui.icur && curs.includes(ui.icur) ? ui.icur : (curs.includes(mainCur()) ? mainCur() : (curs[0] || mainCur()));
  const ys = yearStats(y, code);
  const i = years.indexOf(y);
  let h = `<div class="pager"><button class="pg-b" data-act="iyear" data-y="${years[i - 1] || ''}" ${i > 0 ? '' : 'disabled'} aria-label="Previous year">${ic('left', 22, 2.2)}</button><b>${y}</b>
    <button class="pg-b" data-act="iyear" data-y="${years[i + 1] || ''}" ${i < years.length - 1 ? '' : 'disabled'} aria-label="Next year">${ic('right', 22, 2.2)}</button></div>`;
  h += curSeg(curs, code);
  if (!ys.count) return h + emptyState('chart', 'Nothing here yet', `Your ${y} total, months and top categories show up here once you log expenses.`);
  h += `<div class="card"><div class="card-h"><b>${y}</b><span>${y === thisYear() ? 'Jan 1 – today' : 'Jan 1 – Dec 31'}</span></div>
    <div class="big">${money(ys.total, code)}<small>${esc(code)}</small></div><p class="card-s">Monthly average ${money(ys.monthAvg, code, { avg: true })} ${esc(code)}</p>
    ${barsHTML(ys.months, MONTHS.map(m => m[0]), { on: y === thisYear() ? ys.nowM : -1, act: 'imonth', aria: mi => `${MONTHS_LONG[mi]} ${money(ys.months[mi], code)} ${code}` })}</div>`;
  h += `<div class="stats">${ys.hiM >= 0 ? `<div><span class="k">Biggest month</span><span class="v">${MONTHS_LONG[ys.hiM]} · ${compact(ys.months[ys.hiM], code)}</span></div>` : ''}
    ${ys.loM >= 0 ? `<div><span class="k">Lowest month</span><span class="v">${MONTHS_LONG[ys.loM]} · ${compact(ys.months[ys.loM], code)}</span></div>` : ''}
    <div><span class="k">Daily average</span><span class="v">${money(ys.avg, code, { avg: true })}<small>${esc(code)}</small></span></div>
    <div><span class="k">Entries</span><span class="v">${ys.count.toLocaleString('en-US')}</span></div></div>`;
  return `<div class="igrid"><div class="i-a">${h}</div><div class="i-b">${secHead(`Top categories in ${y}`) + catBars(ys.cats, ys.total, code)}
    <button class="btn lt mt" data-act="pdfYear" data-y="${y}" data-c="${code}">${ic('pdf', 18, 2)}Export ${y} PDF report</button></div></div>`;
}
function insightsMonth() {
  const now = new Date();
  let y = ui.iy || now.getFullYear(), m = ui.im == null ? now.getMonth() : ui.im;
  const a = new Date(y, m, 1).getTime(), b = new Date(y, m + 1, 0).getTime();
  const curs = currenciesIn(a, b);
  const code = ui.icur && curs.includes(ui.icur) ? ui.icur : (curs.includes(mainCur()) ? mainCur() : (curs[0] || mainCur()));
  const ms = monthStats(y, m, code);
  const prev = monthStats(m ? y : y - 1, m ? m - 1 : 11, code);
  const isNow = y === now.getFullYear() && m === now.getMonth();
  const future = a > Date.now();
  let h = `<div class="pager"><button class="pg-b" data-act="imonthStep" data-d="-1" aria-label="Previous month">${ic('left', 22, 2.2)}</button><b>${MONTHS_LONG[m]} ${y}</b>
    <button class="pg-b" data-act="imonthStep" data-d="1" ${isNow || future ? 'disabled' : ''} aria-label="Next month">${ic('right', 22, 2.2)}</button></div>`;
  h += curSeg(curs, code);
  if (!ms.count) return h + emptyState('chart', 'No expenses this month', 'Pick another month with the arrows.');
  const days = [];
  for (let d = 1; d <= ms.daysInMonth; d++) days.push(ms.dayMap[new Date(y, m, d).setHours(0, 0, 0, 0)] || 0);
  const labels = days.map((v, i) => ((i + 1) % 5 === 0 || i === 0 ? String(i + 1) : ''));
  let vs = '';
  if (prev.total) {
    const d = (ms.avg - prev.avg) / prev.avg;
    vs = `<p class="card-s">${Math.abs(d) < 0.01 ? 'Same daily average as' : `Daily average ${Math.round(Math.abs(d) * 100)}% ${d > 0 ? 'higher' : 'lower'} than`} ${MONTHS_LONG[m ? m - 1 : 11]}</p>`;
  }
  h += `<div class="card"><div class="card-h"><b>${MONTHS_LONG[m]}</b><span>${isNow ? `${MONTHS[m]} 1 – today` : `${plural(ms.days, 'day')}`}</span></div>
    <div class="big">${money(ms.total, code)}<small>${esc(code)}</small></div><p class="card-s">Daily average ${money(ms.avg, code, { avg: true })} ${esc(code)}</p>${vs}
    ${barsHTML(days, labels, { on: isNow ? now.getDate() - 1 : -1, avg: ms.avg, avgLabel: money(ms.avg, code, { avg: true }) })}</div>`;
  return `<div class="igrid"><div class="i-a">${h}</div><div class="i-b">${secHead('Top categories') + catBars(ms.cats, ms.total, code)}
    <button class="btn lt mt" data-act="pdfRange" data-from="${a}" data-to="${Math.min(b, Date.now())}">${ic('pdf', 18, 2)}Export ${MONTHS_LONG[m]} PDF</button></div></div>`;
}
function insightsPeriod() {
  const p = cur(), st = stats(p), c = p.currency;
  const prev = savedList()[0];
  let h = '';
  if (!st.count) return emptyState('chart', 'Nothing here yet', 'Add expenses to see this period’s charts.');
  const list = dayListOf(p, st);
  const days = list.map(d => st.dayMap[d] || 0);
  const labels = list.map((d, i) => (list.length <= 14 || i % Math.ceil(list.length / 7) === 0 ? String(new Date(d).getDate()) : ''));
  let vs = '';
  if (prev && prev.currency === c) {
    const ps = stats(prev);
    if (ps.avg > 0) {
      const d = (st.avg - ps.avg) / ps.avg;
      vs = `<p class="card-s">${Math.abs(d) < 0.01 ? 'Same daily average as' : `Daily average ${Math.round(Math.abs(d) * 100)}% ${d > 0 ? 'higher' : 'lower'} than`} “<bdi>${esc(pTitle(prev))}</bdi>”</p>`;
    }
  }
  h += `<div class="card"><div class="card-h"><b>${esc(pTitle(p))}</b><span>${shortRange(p.start, Date.now())}</span></div>
    <div class="big">${money(st.total, c)}<small>${esc(c)}</small></div><p class="card-s">Daily average ${money(st.avg, c, { avg: true })} ${esc(c)} · ${plural(st.days, 'day')}</p>${vs}
    ${barsHTML(days.length > 62 ? days.slice(-62) : days, days.length > 62 ? labels.slice(-62) : labels, { on: days.length - 1 > 61 ? 61 : days.length - 1, avg: st.avg, avgLabel: money(st.avg, c, { avg: true }) })}</div>`;
  return `<div class="igrid"><div class="i-a">${h}</div><div class="i-b">${secHead('By category') + catBars(st.cats, st.total, c, { act: 'openCat', pid: p.id })}
    ${prev ? `<button class="btn lt mt" data-act="compare">${ic('swap', 18, 2)}Compare periods</button>` : ''}</div></div>`;
}

/* ---------------- filter by dates ---------------- */
let filt = null;
function presetRange(k) {
  const t = sod(Date.now()), d = new Date(t);
  if (k === '7') return [addDays(t, -6), t];
  if (k === 'month') return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), t];
  if (k === '30') return [addDays(t, -29), t];
  if (k === '3m') { const a = new Date(t); a.setMonth(a.getMonth() - 3); return [addDays(a.getTime(), 1), t]; }
  if (k === 'year') return [new Date(d.getFullYear(), 0, 1).getTime(), t];
  return null;
}
const PRESETS = [['7', 'Last 7 days'], ['month', 'This month'], ['30', 'Last 30 days'], ['3m', 'Last 3 months'], ['year', 'This year'], ['custom', 'Custom']];
function openFilter(prev) {
  const t = sod(Date.now());
  filt = prev ? Object.assign({}, prev) : { preset: 'month', from: presetRange('month')[0], to: t, cats: [] };
  openSheet(`${sheetNav('Filter', `<button class="snav-a" data-act="filtReset">Reset</button>`)}<div id="filtBody"></div>
    <button class="btn mt" data-act="filtGo">Show results</button>`, { kind: 'filter', tall: true, cls: 'fit' });
  drawFilter();
}
function drawFilter() {
  const f = filt, box = $('#filtBody');
  if (!f || !box) return;
  const used = new Set();
  for (const p of S.periods) for (const it of p.items) used.add(it.cat);
  const cats = S.categories.filter(c => used.has(c.id) || !c.hidden);
  box.innerHTML = `<p class="gl">Time frame</p><div class="chips">${PRESETS.map(([k, l]) => `<button class="chp" data-act="filtPreset" data-k="${k}" aria-pressed="${f.preset === k}">${l}</button>`).join('')}</div>
    <p class="gl">${f.preset === 'custom' ? 'Custom dates' : 'Dates'}</p><div class="list">
      <label class="row set"><span class="row-b"><span class="row-t">From</span></span><input id="fFrom" class="date-in" type="date" max="${dateKey(Date.now())}" value="${dateKey(f.from)}"></label>
      <label class="row set"><span class="row-b"><span class="row-t">To</span></span><input id="fTo" class="date-in" type="date" max="${dateKey(Date.now())}" value="${dateKey(f.to)}"></label></div>
    <p class="gl gl-r"><span>Categories</span><button class="lnk sm" data-act="filtAll">${f.cats.length ? 'Select all' : 'All selected'}</button></p>
    <div class="chips">${cats.map(c => `<button class="chp" data-act="filtCat" data-cat="${c.id}" aria-pressed="${f.cats.includes(c.id)}"><i style="background:${catSolid(c)}"></i>${esc(c.name)}</button>`).join('')}</div>
    <p class="fn">${f.cats.length ? `Showing ${plural(f.cats.length, 'category', 'categories')}.` : 'All categories are included. Tap some to show only those.'}</p>`;
}
PAGES.results = pg => {
  const code = pg.code || mainCur();
  const r = rangeData(pg.from, pg.to, pg.cats, code);
  let h = navBar(shortRange(pg.from, pg.to), `<button class="nb-i" data-act="pdfResults" aria-label="Export PDF">${ic('share', 20, 2)}</button>`);
  const catTxt = pg.cats && pg.cats.length ? (pg.cats.length === 1 ? catName(pg.cats[0]) : plural(pg.cats.length, 'category', 'categories')) : 'All categories';
  h += `<div class="card"><div class="card-h"><b>Total spent</b><span>${plural(r.days, 'day')}</span></div><div class="big">${money(r.total, code)}<small>${esc(code)}</small></div>
    <p class="card-s">Daily average ${money(r.avg, code, { avg: true })} ${esc(code)} · ${esc(catTxt)}</p>${stackBar(r.cats, r.total)}${legend(r.cats, code)}</div>`;
  if (r.other) h += footNote(`${plural(r.other, 'expense')} in other currencies ${r.other === 1 ? 'isn’t' : 'aren’t'} included.`);
  h += `<div class="actrow"><button class="btn lt" data-act="pdfResults">${ic('pdf', 18, 2)}Export PDF for these dates</button><button class="btn lt" data-act="filterAgain">${ic('filter', 17, 2)}Change</button></div>`;
  if (!r.count) return h + footNote('No expenses match.');
  if (r.cats.length > 1) h += secHead('By category') + catBars(r.cats, r.total, code);
  h += secHead('Entries', `<span class="sh-n">${plural(r.count, 'entry', 'entries')}</span>`);
  const groups = [];
  let g = null;
  for (const row of r.rows) {
    const k = sod(row.it.ts);
    if (!g || g.k !== k) { g = { k, rows: [], total: 0 }; groups.push(g); }
    g.rows.push(row); g.total += row.it.amt;
  }
  h += groups.slice(0, 120).map(gr => `<div class="day"><div class="day-h"><span>${dayLabel(gr.k)}</span><span>${money(gr.total, code)} ${esc(code)}</span></div>
    <div class="list">${gr.rows.map(x => itemRow(x.it, x.p, 'day')).join('')}</div></div>`).join('');
  if (groups.length > 120) h += footNote('Showing the latest 120 days. The PDF has everything.');
  return h;
};
