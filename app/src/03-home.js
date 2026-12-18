/* ---------------- Home ---------------- */
const TABS = {};
const PAGES = {};
const TAB_TITLES = { home: 'Home', periods: 'Periods', insights: 'Insights', settings: 'Settings' };
const PAGE_TITLES = { period: 'Details', category: 'Category', cats: 'Categories', compare: 'Compare', results: 'Results', cardColor: 'Card color',
  categories: 'Categories', favorites: 'Favorites', rates: 'Rates', backup: 'Backup', github: 'GitHub', importer: 'Import', preview: 'Preview', help: 'Help', mainCur: 'Currency' };

function todayLine(p, st, today) {
  const c = p.currency;
  if (!today) return `<span class="s">Nothing yet today</span>`;
  if (!(st.avg > 0) || st.days < 2) return `<span class="s">${plural(p.items.filter(it => sod(it.ts) === sod(Date.now())).length, 'expense')}</span>`;
  const d = (today - st.avg) / st.avg;
  if (Math.abs(d) < 0.01) return `<span class="s">Same as your average</span>`;
  const pct = Math.round(Math.abs(d) * 100);
  return d < 0 ? `<span class="s g">${ic('dnr', 12, 2.6)}${pct}% below average</span>` : `<span class="s o">${ic('upr', 12, 2.6)}${pct}% above average</span>`;
}
function tilesHTML(p, st) {
  const c = p.currency, today = todaySum(p);
  return `<div class="tiles"><div class="tile"><span class="k">Today</span><span class="v">${money(today, c)} <small>${esc(c)}</small></span>${todayLine(p, st, today)}</div>
    <div class="tile"><span class="k">Average spending</span><span class="v">${money(st.avg, c, { avg: true })} <small>${esc(c)}</small></span><span class="s">per day</span></div></div>`;
}
function backupNudge() {
  const st = S.settings, now = Date.now();
  if (ghConnected() && st.gh.auto && !st.gh.lastError) return '';
  if (now < (st.snoozeUntil || 0) || countItems(S) < 10) return '';
  if (st.lastBackupAt && !(st.changedAt > st.lastBackupAt && now - st.lastBackupAt > 14 * DAY)) return '';
  if (ghConnected() && st.gh.lastAt && now - st.gh.lastAt < 14 * DAY && !st.gh.lastError) return '';
  return `<div class="nudge"><span class="nudge-ic">${ic('shield', 20, 2)}</span><div><b>Back up your expenses</b>
    <p>${st.lastBackupAt ? `Last backup ${ago(st.lastBackupAt)}.` : 'You haven’t made a backup yet.'} Turn on GitHub backup, or save a backup file.</p>
    <div class="nudge-a"><button class="btn sm" data-act="goBackup">Back up</button><button class="btn sm plain" data-act="snooze">Later</button></div></div></div>`;
}
function catStack(p, st) {
  const s = 54, H = 150, n = st.cats.length;
  const cards = st.cats.map((x, i) => {
    const c = catById(x.id);
    const headRow = `<span class="cs-ic">${ic(c.icon, 18, 2.1)}</span><span class="cs-nm">${esc(c.name)}</span><span class="cs-pc">${pctStr(x.amt, st.total)}</span>`;
    let inner;
    if (i === 0) {
      const last = sortItems(p.items.filter(it => it.cat === x.id))[0];
      inner = `<span class="cs-row tp">${headRow}</span>
        <span class="cs-dt"><span><span class="k">Spent this period</span><span class="v">${money(x.amt, p.currency)}<small>${esc(p.currency)}</small></span></span>
        <span class="cs-ls">Last: <bdi>${esc(last.note || c.name)}</bdi><br>${dateShort(last.ts)}</span></span>
        <span class="cs-bar"><i style="width:${Math.max(2, pctOf(x.amt, st.total)).toFixed(1)}%"></i></span>`;
    } else {
      inner = `<span class="cs-row bt">${headRow}<span class="cs-am">${money(x.amt, p.currency)}<small>${esc(p.currency)}</small></span></span>`;
    }
    return `<button class="cs" data-act="openCat" data-pid="${p.id}" data-cat="${x.id}" style="top:${i * s}px;z-index:${100 - i};${catGrad(c)}" aria-label="${esc(c.name)} ${money(x.amt, p.currency)} ${esc(p.currency)}">${inner}</button>`;
  });
  return `<div class="cstack" style="height:${(n - 1) * s + H}px">${cards.join('')}</div>`;
}
// the latest expenses: today and yesterday each with its total, then older ones
function recentHTML(p) {
  const items = sortItems(p.items), t0 = sod(Date.now()), y0 = sod(addDays(t0, -1));
  const td = items.filter(it => sod(it.ts) === t0), yd = items.filter(it => sod(it.ts) === y0);
  const older = items.filter(it => sod(it.ts) < y0).slice(0, isWide() ? 8 : 5);
  const see = `<button class="lnk" data-act="openPeriod" data-id="${p.id}" data-to="exp">See all</button>`;
  const tot = list => `<span class="dh-t">${money(list.reduce((s, it) => s + it.amt, 0), p.currency)} ${esc(p.currency)}</span>`;
  const grp = (title, list, right, mode) => `<div class="sh dh"><h2>${title}</h2><div class="sh-r">${right}</div></div><div class="list">${list.map(it => itemRow(it, p, mode)).join('')}</div>`;
  let h = '';
  if (td.length) h += grp('Today', td, tot(td), 'day');
  if (yd.length) h += grp('Yesterday', yd, tot(yd), 'day');
  if (older.length) h += grp('Recent', older, see, 'recent');
  else h += `<div class="dh-see">${see}</div>`;
  return h;
}
TABS.home = () => {
  const p = cur(), st = stats(p);
  if (ui.ledger) return ledgerHome(p, st);
  let h = largeHeader('My Spending', iconBtn('filter', 'filter', 'Filter by dates') + iconBtn('pdf', 'pdf', 'Export PDF report', ` data-id="${p.id}"`));
  let g = `<div class="h-card">${homeCards(p, st, false)}</div>`;
  g += `<div class="h-tiles">${tilesHTML(p, st)}</div>`;
  const nudge = backupNudge();
  if (nudge) g += `<div class="h-nudge">${nudge}</div>`;
  if (!st.count) {
    g += `<div class="h-recent">${emptyState('plus', 'No expenses yet', 'Tap the <b>+</b> button to add your first one: type the amount, pick a category, save.')}</div>`;
    return h + `<div class="hgrid">${g}</div>`;
  }
  const hide = S.settings.hideCats;
  g += `<div class="h-cats">${secHead('Categories', `<button class="pill" data-act="toggleCats" aria-pressed="${!hide}">${ic(hide ? 'eye' : 'eyeOff', 15, 2.2)}${hide ? 'Show' : 'Hide'}</button><button class="lnk" data-act="allCats" data-pid="${p.id}">See all</button>`)}${hide ? '' : catStack(p, st)}</div>`;
  g += `<div class="h-recent">${recentHTML(p)}</div>`;
  return h + `<div class="hgrid${hide ? ' nocats' : ''}">${g}</div>`;
};

/* one category inside a period */
PAGES.category = pg => {
  const p = byId(pg.pid), c = S.categories.find(x => x.id === pg.cat);
  if (!p || !c) return null;
  const st = stats(p), items = p.items.filter(it => it.cat === c.id), code = p.currency;
  const amt = items.reduce((s, it) => s + it.amt, 0);
  const avg = items.length ? amt / items.length : 0;
  let h = navBar('', `<button class="nb-i" data-act="editCat" data-cat="${c.id}" aria-label="Edit category">${ic('pencil', 20, 2)}</button>`);
  h += bigTitle(esc(c.name));
  h += `<div class="cs big" style="${catGrad(c)}"><span class="cs-row tp"><span class="cs-ic">${ic(c.icon, 18, 2.1)}</span><span class="cs-nm">${esc(c.name)}</span><span class="cs-pc">${pctStr(amt, st.total)} of total</span></span>
    <span class="cs-dt"><span><span class="k">${p.end == null ? 'Spent this period' : esc(pTitle(p))}</span><span class="v">${money(amt, code)}<small>${esc(code)}</small></span></span>
    <span class="cs-ls">${plural(items.length, 'entry', 'entries')}${items.length ? `<br>Average ${money(avg, code, { avg: true })}` : ''}</span></span>
    <span class="cs-bar"><i style="width:${Math.max(2, pctOf(amt, st.total)).toFixed(1)}%"></i></span></div>`;
  h += secHead('Entries');
  h += items.length ? `<div class="list">${sortItems(items).map(it => itemRow(it, p, 'cat')).join('')}</div>` : `<p class="fn">No ${esc(c.name)} expenses in this period.</p>`;
  return h;
};

/* all categories of a period */
PAGES.cats = pg => {
  const p = byId(pg.pid);
  if (!p) return null;
  const st = stats(p);
  let h = navBar('Categories') + `<p class="sub-t">${esc(pTitle(p))} · ${money(st.total, p.currency)} ${esc(p.currency)}</p>`;
  if (!st.count) return h + `<p class="fn">No expenses yet.</p>`;
  h += `${stackBar(st.cats, st.total)}`.replace('class="stk"', 'class="stk wide"');
  h += catBars(st.cats, st.total, p.currency, { act: 'openCat', pid: p.id });
  const unused = S.categories.filter(c => !st.cats.some(x => x.id === c.id));
  if (unused.length) h += footNote(`Nothing spent yet on ${unused.map(c => esc(c.name)).join(', ')}.`);
  return h;
};
