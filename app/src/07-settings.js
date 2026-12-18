/* ---------------- Settings ---------------- */
TABS.settings = () => {
  const st = S.settings;
  const r = (act, icon, bg, label, val = '', extra = '') => `<button class="row set" data-act="${act}">${setIcon(icon, bg)}<span class="row-b"><span class="row-t">${label}</span></span>${extra}${val ? `<span class="row-v">${val}</span>` : ''}${chev()}</button>`;
  const cc = CARD_COLORS.find(c => c[0] === st.cardColor) || CARD_COLORS[0];
  const gh = ghConnected() ? (st.gh.lastError ? '<span class="warn-dot"></span>Check' : st.gh.auto ? 'On' : 'Manual') : 'Off';
  const lastB = Math.max(st.lastBackupAt || 0, st.gh.lastAt || 0);
  let kb = 0;
  try { kb = Math.max(1, Math.round((localStorage.getItem(KEY) || '').length / 1024)); } catch (e) { kb = 0; }
  return largeHeader('Settings') +
    brandLabel('spending') + `<div class="list">
      ${r('themes', 'sliders', 'linear-gradient(160deg,#D9FF5A,#86D21F)', 'Theme', esc(nameOf(LOOKS, st.look)))}
      ${r('cardColor', 'palette', '#007AFF', 'Card color', esc(cc[1]), `<span class="swatch k-${cc[0]}"></span>`)}
      <div class="row set">${setIcon('moon', '#5856D6')}<span class="row-b"><span class="row-t">Appearance</span></span></div>
      <div class="seg in-list">${[['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button data-act="appear" data-v="${k}" aria-pressed="${st.appearance === k}">${l}</button>`).join('')}</div>
      ${r('splashPick', 'sparkles', '#AF52DE', 'Opening animation', introLabel())}</div>` +
    brandLabel('ledger') + `<div class="list">
      <div class="row set">${setIcon('swap', 'linear-gradient(160deg,#2A3517,#0B1005)')}<span class="row-b"><span class="row-t">Open the Ledger</span><span class="row-s">From your spending card to your books</span></span></div>
      <div class="seg in-list">${[['behind', 'Card behind'], ['swipe', 'Swipe']].map(([k, l]) => `<button data-act="ledgerOpen" data-v="${k}" aria-pressed="${st.ledgerOpen === k}">${l}</button>`).join('')}</div>
      ${r('ledgerLookPick', 'book', '#FF9500', 'Books look', esc((LEDGER_LOOKS.find(l => l[0] === st.ledgerLook) || LEDGER_LOOKS[0])[1]))}
      ${r('personCardPick', 'card', '#FF2D55', 'Person card', esc(nameOf(PERSON_CARDS, st.personCard)))}
      ${r('swapAnimPick', 'sparkles', '#AF52DE', 'Switch animation', esc(nameOf(SWAP_ANIMS, st.swapAnim)))}
      ${r('ledgerColor', 'palette', '#3A3A3C', 'Ledger card color', esc((LEDGER_COLORS.find(c => c[0] === st.ledgerColor) || LEDGER_COLORS[0])[1]), `<span class="swatch ${st.ledgerColor === 'black' ? 'k-ink' : 'k-' + st.ledgerColor}"></span>`)}
      ${r('iqdInfo', 'globe', '#0A84FF', 'Dinar rate', iqdRate() ? `${iqdKind()} · ${rateFmt(iqdRate())}` : 'Not loaded')}</div>` +
    groupLabel('Money') + `<div class="list">
      ${r('categories', 'tagI', '#FF9500', 'Categories', String(S.categories.length))}
      ${r('mainCur', 'coins', '#34C759', 'Main currency', esc(st.mainCurrency))}
      ${r('favorites', 'star', '#FFCC00', 'Favorites', esc(st.favorites.slice(0, 3).join(', ') + (st.favorites.length > 3 ? '…' : '')))}
      ${r('rates', 'swap', '#30B0C7', 'Exchange rates', st.rateAuto ? 'Automatic' : 'Manual')}</div>` +
    groupLabel('Your data') + `<div class="list">
      ${r('goBackup', 'shield', '#007AFF', 'Backup and sync', lastB ? dateShort(lastB) : 'Never')}
      ${r('github', 'github', 'linear-gradient(180deg,#4A515C,#24292F)', 'GitHub sync', gh)}
      ${r('importer', 'importI', '#5856D6', 'Import from another app')}
      ${r('csv', 'table', '#34C759', 'Export CSV')}</div>` +
    groupLabel('About') + `<div class="list">
      ${r('checkUpdate', 'refresh', '#007AFF', 'Check for updates')}
      <div class="row set">${setIcon('info', '#8E8E93')}<span class="row-b"><span class="row-t">Version</span><span class="row-s">${plural(countItems(S), 'expense')} · ${plural(S.periods.length, 'period')} · ${kb} KB</span></span><span class="row-v">${VERSION}</span></div>
      ${r('help', 'help', '#FF2D55', 'Help')}</div>` +
    `<button class="btn red mt2" data-act="erase">${ic('trash', 18, 2)}Erase all data</button>`;
};

PAGES.cardColor = () => {
  const st = S.settings, p = cur();
  return navBar('') + bigTitle('Card color') + `<div class="mcw">${mainCardHTML(p, { small: true })}</div>
    <div class="ccg">${CARD_COLORS.map(([k, n]) => `<button class="ccc" data-act="setCard" data-c="${k}" aria-pressed="${st.cardColor === k}"><span class="mini k-${k}"><span class="holo"></span><span class="mini-lo">my<br>spending</span><span class="chip"></span></span>
      <span class="ccn"><span>${n}</span>${st.cardColor === k ? `<span class="ck">${ic('check', 17, 2.8)}</span>` : ''}</span></button>`).join('')}</div>` +
    footNote('Changes the card on Home, in Details and in the PDF report. You can change it any time.');
};

/* categories manager with drag to reorder */
PAGES.categories = () => {
  const used = {};
  for (const p of S.periods) for (const it of p.items) used[it.cat] = (used[it.cat] || 0) + 1;
  return navBar('', `<button class="nb-i" data-act="newCat" aria-label="New category">${ic('plus', 24, 2.4)}</button>`) + bigTitle('Categories') +
    `<p class="sub-t">Hold ${ic('grip', 14, 2.6)} and drag to reorder. Tap a category to rename it or change its icon and color.</p>
    <div class="list" id="catList">${S.categories.map(c => `<div class="row cat-row${c.hidden ? ' dim' : ''}" data-id="${c.id}">
      <button class="row-main" data-act="editCat" data-cat="${c.id}">${catIcon(c.id, 34, 18, 10)}<span class="row-b"><span class="row-t">${esc(c.name)}</span><span class="row-s">${used[c.id] ? `Used ${plural(used[c.id], 'time')}` : 'Not used yet'}${c.hidden ? ' · hidden' : ''}</span></span></button>
      <span class="drag" data-drag="1" aria-label="Drag to reorder">${ic('grip', 22, 2.4)}</span></div>`).join('')}</div>` +
    footNote('Hidden categories don’t show when you add an expense, but their old expenses stay.');
};
let drag = null;
function dragStart(e) {
  const h = e.target.closest('[data-drag]');
  if (!h) return;
  const row = h.closest('.cat-row'), list = $('#catList');
  if (!row || !list) return;
  e.preventDefault();
  const rows = $$('.cat-row', list);
  const rect = row.getBoundingClientRect();
  drag = { row, list, startY: e.clientY, h: rect.height, from: rows.indexOf(row), to: rows.indexOf(row), rows, pid: e.pointerId };
  row.classList.add('lift');
  try { h.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
}
function dragMove(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  e.preventDefault();
  const dy = e.clientY - drag.startY;
  drag.row.style.transform = `translateY(${dy}px)`;
  const to = clamp(drag.from + Math.round(dy / drag.h), 0, drag.rows.length - 1);
  if (to !== drag.to) {
    drag.to = to;
    drag.rows.forEach((r, i) => {
      if (r === drag.row) return;
      let shift = 0;
      if (drag.from < to && i > drag.from && i <= to) shift = -drag.h;
      if (drag.from > to && i < drag.from && i >= to) shift = drag.h;
      r.style.transform = shift ? `translateY(${shift}px)` : '';
    });
  }
}
function dragEnd(e) {
  if (!drag || (e && e.pointerId !== drag.pid)) return;
  const d = drag;
  drag = null;
  d.rows.forEach(r => { r.style.transform = ''; r.classList.remove('lift'); });
  if (d.to !== d.from) {
    const [c] = S.categories.splice(d.from, 1);
    S.categories.splice(d.to, 0, c);
    persist();
  }
  refresh();
}

PAGES.favorites = () => {
  const favs = S.settings.favorites;
  return navBar('') + bigTitle('Favorites') + `<p class="sub-t">These currencies show first when you pick a currency.</p>
    <div class="list">${favs.map((c, i) => `<div class="row set"><span class="cb">${c}</span><span class="row-b"><span class="row-t">${esc(curName(c))}${c === mainCur() ? ' <small>· main</small>' : ''}</span></span>
      ${i > 0 ? `<button class="nb-i" data-act="favUp" data-c="${c}" aria-label="Move up">${ic('up', 18, 2.4)}</button>` : ''}
      ${c !== mainCur() ? `<button class="nb-i red" data-act="favDel" data-c="${c}" aria-label="Remove">${ic('minus', 18, 2.6)}</button>` : ''}</div>`).join('')}
    <button class="row set" data-act="favAdd">${setIcon('plus', '#34C759')}<span class="row-b"><span class="row-t">Add a currency</span></span>${chev()}</button></div>`;
};
PAGES.rates = () => {
  const st = S.settings, t = st.rates, m = mainCur();
  const list = Array.from(new Set(st.favorites.concat(st.recentCur))).filter(c => c !== m);
  const row = c => {
    const r = getRate(c, m);
    const manual = r && r.kind === 'manual';
    return `<button class="row set" data-act="rateRow" data-c="${c}"><span class="cb">${c}</span><span class="row-b"><span class="row-t">1 ${c} = ${r ? rateStr(r.rate) : '–'} ${m}</span>
      <span class="row-s">${manual ? 'Your rate · tap to change or reset' : r ? 'Online rate' : 'No rate yet'}</span></span>${chev()}</button>`;
  };
  return navBar('') + bigTitle('Exchange rates') +
    `<div class="list"><div class="row set"><span class="row-b"><span class="row-t">Get rates online</span><span class="row-s">Updated daily. Free, no account needed.</span></span>${toggle(st.rateAuto, 'rateAutoT')}</div>
    <button class="row set" data-act="ratesNow">${setIcon('refresh', '#30B0C7')}<span class="row-b"><span class="row-t">Update now</span><span class="row-s">${t ? `Last updated ${whenText(t.at)}${t.date ? ` · rates of ${esc(t.date)}` : ''}` : 'Not downloaded yet'}</span></span></button></div>` +
    groupLabel(`Against ${m}`) + `<div class="list">${list.length ? list.map(row).join('') : '<div class="row set"><span class="row-b"><span class="row-s">Add favorite currencies to see their rates here.</span></span></div>'}</div>` +
    footNote('When you add an expense in another currency, it’s converted to the period’s currency with the latest rate. You can change the rate for any single expense. Sources: currency-api (fawazahmed0) and ExchangeRate-API.');
};
PAGES.help = () => navBar('') + bigTitle('Help') + `<div class="faq">
  <details open><summary>Where is my data?</summary><p>On this ${deviceName()}, inside the My Spending app on your Home Screen. If you connect GitHub, it’s also saved in your own private GitHub repository after every change.</p></details>
  <details><summary>More than one iPhone or iPad</summary><p>Connect GitHub on each one (Settings › GitHub sync) with the same repository and the same token. They then show the same expenses: a change is sent about 2 seconds after you make it, and the others get it when the app opens, and every 15 seconds while it’s open.</p></details>
  <details><summary>Important: removing the app</summary><p>If you remove My Spending from the Home Screen, its data on that device is deleted too. Your GitHub copy, your other device and your backup files stay safe. To get everything back: add the app again, tap “Restore from GitHub” and paste your token.</p></details>
  <details><summary>How do I restore my data?</summary><p>Settings › Backup and sync › Restore from a file, or connect GitHub and get your expenses from there.</p></details>
  <details><summary>Other currencies</summary><p>Tap the currency next to the amount when you add an expense. It’s converted to your period’s currency with the latest online rate, and you can type your own rate.</p></details>
  <details><summary>Periods</summary><p>A period runs until you end it (for example a month, or a trip). End it from Home › Details: it’s named by its dates unless you type a name. Past periods are in the Periods tab, where you can compare two of them, or open one and tap “Make this the current period” to add expenses to it again (the current one is saved).</p></details>
  <details><summary>Updates</summary><p>When a new version is published, the app shows “My Spending was updated” with a Reload button.</p></details></div>`;
