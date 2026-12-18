/* ---------------- PDF reports (data for pdf-report.js) ---------------- */
let pdfLib = null, pdfFile = null;
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.async = false;
    s.onload = () => res();
    s.onerror = () => rej(new Error('Couldn’t load ' + src + '. Open the app once while online, then try again.'));
    document.head.appendChild(s);
  });
}
function loadPdfLib() {
  if (!pdfLib) pdfLib = loadScript('pdf.js').catch(e => { pdfLib = null; throw e; });
  return pdfLib;
}
const cardInfo = () => ({ colors: CARD_HEX[S.settings.cardColor] || CARD_HEX.sapphire, light: lightCard(S.settings.cardColor) });
const catRowsPdf = (cats, total, code) => cats.map(x => { const c = catById(x.id); return { name: c.name, color: catSolid(c), amount: money(x.amt, code, { fixed: true }), pct: pctStr(x.amt, total), frac: total ? x.amt / total : 0 }; });
function daysPdf(rows, code) {
  const days = [];
  let g = null;
  for (const { it } of rows.slice().sort((a, b) => a.it.ts - b.it.ts || a.it.c - b.it.c)) {
    const k = sod(it.ts);
    if (!g || g.k !== k) { g = { k, label: sp(DF.wdy.format(k)), sum: 0, items: [] }; days.push(g); }
    g.sum += it.amt;
    const c = catById(it.cat);
    g.items.push({ cat: c.name, color: catSolid(c), note: it.note, amount: money(it.amt, code, { fixed: true }), orig: it.oc ? `${money(it.oa, it.oc)} ${it.oc}` : '' });
  }
  days.forEach(x => { x.total = money(x.sum, code, { fixed: true }) + ' ' + code; });
  return days;
}
// bars for a list of days: one bar a day, a week, or a month, depending on how many days there are
function chartPdf(list, dayMap, code, avg) {
  const accent = (CARD_HEX[S.settings.cardColor] || CARD_HEX.sapphire)[1];
  const bar = (label, v) => ({ label, value: v, full: money(v, code, { avg: true }), short: compact(v, code), color: accent });
  const days = list.length;
  if (days <= 31) {
    const f = new Date(list[0]);
    return { title: 'Day by day', note: days > 16 ? `${MONTHS[f.getMonth()]} ${f.getDate()} onward` : '', bars: list.map((d, i) => bar(days <= 16 || i % 2 === 0 ? String(new Date(d).getDate()) : '', dayMap[d] || 0)), avg, avgLabel: money(avg, code, { avg: true }) };
  }
  if (days <= 7 * 20) {
    const w = new Array(Math.ceil(days / 7)).fill(0);
    list.forEach((d, i) => { w[Math.floor(i / 7)] += dayMap[d] || 0; });
    return { title: 'By week', note: days % 7 ? `The last week has ${plural(days % 7, 'day')}` : '', bars: w.map((v, i) => bar('W' + (i + 1), v)) };
  }
  const vals = new Map();
  for (const d of list) { const t = new Date(d), k = t.getFullYear() * 12 + t.getMonth(); vals.set(k, (vals.get(k) || 0) + (dayMap[d] || 0)); }
  const keys = Array.from(vals.keys()).sort((x, y) => x - y).slice(-24);
  return { title: 'By month', note: '', bars: keys.map(k => bar(MONTHS[k % 12], vals.get(k))) };
}
function highlightsPdf(st, rows, code) {
  const out = [];
  if (st.hiDay) out.push({ label: 'Highest day', value: `${fMD(st.hiDay.ts)} · ${money(st.hiDay.amt, code, { avg: true })} ${code}` });
  const big = rows.slice().sort((a, b) => b.it.amt - a.it.amt)[0];
  if (big) out.push({ label: 'Biggest expense', value: `${big.it.note || catName(big.it.cat)} · ${money(big.it.amt, code, { avg: true })} ${code}` });
  if (st.cats[0]) out.push({ label: 'Top category', value: `${catName(st.cats[0].id)} · ${pctStr(st.cats[0].amt, st.total)}` });
  return out;
}
const footerText = () => `My Spending · made ${fMDY(Date.now())}`;
function periodPdfData(p) {
  const st = stats(p), c = p.currency, isCur = p.end == null;
  const rows = p.items.map(it => ({ it, p }));
  const title = pReportTitle(p);
  return {
    kind: 'period', docTitle: `My Spending — ${title}`, card: cardInfo(),
    bannerTitle: isCur ? 'Spending report' : title, bannerSub: `${rangeLabel(p.start, st.end)}${isCur ? ' · in progress' : ''}`, contTitle: title,
    total: money(st.total, c), currency: c,
    stats: [{ label: 'Start date', value: fMDY(p.start) }, { label: 'Days', value: String(st.days) }, { label: 'Entries', value: String(st.count) },
      { label: 'Daily average', value: `${money(st.avg, c, { avg: true })} ${c}` }],
    categories: catRowsPdf(st.cats, st.total, c),
    chart: chartPdf(dayListOf(p, st), st.dayMap, c, st.avg),
    highlights: highlightsPdf(st, rows, c),
    days: daysPdf(rows, c), footer: footerText()
  };
}
function rangePdfData(from, to, cats) {
  const code = mainCur(), r = rangeData(from, to, cats, code);
  const catTxt = cats && cats.length ? cats.map(catName).join(', ') : 'All categories';
  return {
    kind: 'range', docTitle: `My Spending — ${rangeLabel(from, to)}`, card: cardInfo(),
    bannerTitle: 'Spending report', bannerSub: rangeLabel(from, to), contTitle: rangeLabel(from, to),
    total: money(r.total, code), currency: code,
    stats: [{ label: 'Days', value: String(r.days) }, { label: 'Entries', value: String(r.count) }, { label: 'Daily average', value: `${money(r.avg, code, { avg: true })} ${code}` },
      { label: 'Categories', value: cats && cats.length ? String(cats.length) : 'All' }],
    categories: catRowsPdf(r.cats, r.total, code),
    chart: chartPdf(Array.from({ length: r.days }, (x, i) => sod(addDays(r.from, i))), r.dayMap, code, r.avg),
    highlights: highlightsPdf({ hiDay: r.hiDay, cats: r.cats, total: r.total }, r.rows, code).concat(cats && cats.length ? [] : []),
    days: daysPdf(r.rows, code), footer: `${footerText()} · ${catTxt}${r.other ? ` · ${plural(r.other, 'expense')} in other currencies not included` : ''}`
  };
}
function yearPdfData(y, code) {
  const ys = yearStats(y, code);
  const accent = (CARD_HEX[S.settings.cardColor] || CARD_HEX.sapphire)[1];
  const periods = S.periods.filter(p => p.currency === code && yearOf(p.start) <= y && yearOf(p.end == null ? Date.now() : p.end) >= y && p.items.length).sort((a, b) => a.start - b.start);
  const hl = [];
  if (ys.hiM >= 0) hl.push({ label: 'Biggest month', value: `${MONTHS_LONG[ys.hiM]} · ${money(ys.months[ys.hiM], code, { avg: true })} ${code}` });
  if (ys.loM >= 0) hl.push({ label: 'Lowest month', value: `${MONTHS_LONG[ys.loM]} · ${money(ys.months[ys.loM], code, { avg: true })} ${code}` });
  if (ys.cats[0]) hl.push({ label: 'Top category', value: `${catName(ys.cats[0].id)} · ${pctStr(ys.cats[0].amt, ys.total)}` });
  return {
    kind: 'year', docTitle: `My Spending — ${y} review`, card: cardInfo(),
    bannerTitle: `${y} review`, bannerSub: y === thisYear() ? `Jan 1 – ${fMDY(Date.now())}` : `Jan 1 – Dec 31, ${y}`, contTitle: `${y} review`,
    total: money(ys.total, code), currency: code,
    stats: [{ label: 'Entries', value: ys.count.toLocaleString('en-US') }, { label: 'Daily average', value: `${money(ys.avg, code, { avg: true })} ${code}` },
      { label: 'Monthly average', value: `${money(ys.monthAvg, code, { avg: true })} ${code}` }, { label: 'Periods', value: String(periods.length) }],
    categories: catRowsPdf(ys.cats, ys.total, code),
    chart: { title: 'By month', note: '', bars: ys.months.map((v, i) => ({ label: MONTHS[i], value: v, full: money(v, code, { avg: true }), short: compact(v, code), color: accent })) },
    highlights: hl,
    table: periods.length ? {
      title: 'Periods', note: `Amounts in ${code}`,
      cols: [{ label: 'Period', x: 40, w: 190 }, { label: 'Dates', x: 236, w: 150, mut: true }, { label: 'Total', x: 392, w: 75, align: 'right', bold: true }, { label: 'Per day', x: 475, w: 80, align: 'right' }],
      rows: periods.map(p => { const s2 = stats(p); return { cells: [pTitle(p), shortRange(p.start, s2.end), money(s2.total, code), money(s2.avg, code, { avg: true })] }; })
    } : null,
    footer: footerText()
  };
}
function comparePdfData(pg) {
  const pa = byId(pg.a), pb = byId(pg.b);
  const full = [stats(pa), stats(pb)], lim = pg.same ? Math.min(full[0].days, full[1].days) : 0;
  const A = lim ? stats(pa, Date.now(), lim) : full[0], B = lim ? stats(pb, Date.now(), lim) : full[1];
  const code = pa.currency;
  const chip = (a, b) => {
    if (!b) return { text: a ? 'new' : '–', bg: '#F0F0F3', color: '#8A8A90' };
    const p = Math.round((a - b) / b * 100);
    return { text: `${p > 0 ? '+' : ''}${p}%`, bg: p > 0 ? '#FFECEA' : p < 0 ? '#E5F6EA' : '#F0F0F3', color: p > 0 ? '#C9261B' : p < 0 ? '#18803F' : '#8A8A90' };
  };
  const d = A.total - B.total;
  const ids = Array.from(new Set(A.cats.map(x => x.id).concat(B.cats.map(x => x.id))));
  const va = id => (A.cats.find(x => x.id === id) || { amt: 0 }).amt, vb = id => (B.cats.find(x => x.id === id) || { amt: 0 }).amt;
  ids.sort((x, y2) => va(y2) - va(x) || vb(y2) - vb(x));
  return {
    kind: 'compare', docTitle: `My Spending — ${pTitle(pa)} vs ${pTitle(pb)}`, card: cardInfo(),
    bannerTitle: 'Comparison', bannerSub: `${pTitle(pa)} vs ${pTitle(pb)}${lim ? ` · first ${plural(lim, 'day')}` : ''}`, contTitle: 'Comparison',
    totalLabel: 'Difference', total: `${d > 0 ? '+' : d < 0 ? '−' : ''}${money(Math.abs(d), code)}`, currency: code,
    a: { name: pTitle(pa), total: money(A.total, pa.currency), currency: pa.currency }, b: { name: pTitle(pb), total: money(B.total, pb.currency), currency: pb.currency },
    result: d ? { up: d > 0, text: `You spent ${money(Math.abs(d), code)} ${code} ${d > 0 ? 'more' : 'less'} in ${pTitle(pa)}${B.total ? ` (${d > 0 ? '+' : '−'}${Math.abs(Math.round(d / B.total * 100))}%)` : ''}` } : null,
    table: { title: 'At a glance', note: '', cols: [{ label: '', x: 40, w: 170 }, { label: 'A', x: 215, w: 120, bold: true }, { label: 'B', x: 340, w: 120 }, { label: 'Change', x: 470, w: 85, align: 'right' }],
      rows: [
        { cells: ['Daily average', money(A.avg, code, { avg: true }), money(B.avg, pb.currency, { avg: true }), chip(A.avg, B.avg)] },
        { cells: ['Entries', String(A.count), String(B.count), chip(A.count, B.count)] },
        { cells: ['Days', String(A.days), String(B.days), { text: '–', bg: '#F0F0F3', color: '#8A8A90' }] },
        { cells: ['Highest day', A.hiDay ? `${fMD(A.hiDay.ts)} · ${compact(A.hiDay.amt, code)}` : '–', B.hiDay ? `${fMD(B.hiDay.ts)} · ${compact(B.hiDay.amt, pb.currency)}` : '–', A.hiDay && B.hiDay ? chip(A.hiDay.amt, B.hiDay.amt) : { text: '–', bg: '#F0F0F3', color: '#8A8A90' }] }
      ] },
    catTable: { title: 'By category', note: 'highest first', cols: [{ label: 'Category', x: 40, w: 170 }, { label: 'A', x: 215, w: 120, bold: true }, { label: 'B', x: 340, w: 120 }, { label: 'Change', x: 470, w: 85, align: 'right' }],
      rows: ids.map(id => ({ color: catSolid(catById(id)), cells: [catName(id), money(va(id), code), money(vb(id), pb.currency), chip(va(id), vb(id))] })) },
    footer: footerText()
  };
}
function exportPdf(makeData, fileName) {
  const entry = openSheet(`${head('Preparing your report…')}<div class="spinner" role="progressbar" aria-label="Preparing the PDF"></div>`, { kind: 'pdf' });
  loadPdfLib()
    .then(() => window.MySpendingPDF.build(makeData()))
    .then(res => {
      if (!entry.alive) return;
      pdfFile = { blob: res.blob, name: fileName };
      entry.el.innerHTML = `${head('Your report is ready')}
        <div class="filec in-sheet"><span class="fi pdf">PDF</span><span><b>${esc(fileName)}</b><span>${plural(res.pages, 'page')} · ${Math.max(1, Math.round(res.blob.size / 1024))} KB</span></span></div>
        <div class="sh-acts"><button class="btn" data-act="pdfShare">${ic('share', 18, 2)}Save or share PDF</button><button class="btn plain" data-act="close">Done</button></div>
        <p class="fn center">Choose “Save to Files” to keep it on your ${deviceName()} or in iCloud Drive, or send it to any app.</p>`;
    })
    .catch(e => {
      if (window.console) console.error(e);
      if (!entry.alive) return;
      entry.el.innerHTML = `${head('Couldn’t create the PDF', esc((e && e.message) || String(e)))}<div class="sh-acts"><button class="btn" data-act="close">Close</button></div>`;
    });
}
