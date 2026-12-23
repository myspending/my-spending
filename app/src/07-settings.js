/* ---------------- Settings ---------------- */
TABS.settings = () => {
  const st = S.settings;
  const r = (act, icon, bg, label, val = '', extra = '') => `<button class="row set" data-act="${act}">${setIcon(icon, bg)}<span class="row-b"><span class="row-t">${label}</span></span>${extra}${val ? `<span class="row-v">${val}</span>` : ''}${chev()}</button>`;
  const cc = CARD_COLORS.find(c => c[0] === st.cardColor) || CARD_COLORS[0];
  const gh = ghConnected() ? (st.gh.lastError ? '<span class="warn-dot"></span>Check' : st.gh.auto ? 'On' : 'Manual') : 'Off';
  const lastB = Math.max(st.lastBackupAt || 0, st.gh.lastAt || 0);
  return largeHeader('Settings') +
    brandLabel('spending') + `<div class="list">
      ${r('themes', 'sliders', 'linear-gradient(160deg,#D9FF5A,#86D21F)', 'Theme', esc(nameOf(LOOKS, st.look)))}
      ${r('cardColor', 'palette', '#007AFF', 'Card color', esc(cc[1]), `<span class="swatch k-${cc[0]}"></span>`)}
      <div class="row set">${setIcon('moon', '#5856D6')}<span class="row-b"><span class="row-t">Appearance</span></span></div>
      <div class="seg in-list">${[['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button data-act="appear" data-v="${k}" aria-pressed="${st.appearance === k}">${l}</button>`).join('')}</div>
      ${r('splashPick', 'sparkles', '#AF52DE', 'Opening animation', introLabel())}</div>` +
    brandLabel('ledger') + `<div class="list">
      ${r('ledgerLookPick', 'book', '#FF9500', 'Books look', esc((LEDGER_LOOKS.find(l => l[0] === st.ledgerLook) || LEDGER_LOOKS[0])[1]))}
      ${r('personCardPick', 'card', '#FF2D55', 'Person card', esc(nameOf(PERSON_CARDS, st.personCard)))}
      ${r('ledgerColor', 'palette', '#3A3A3C', 'Ledger card color', esc(nameOf(LEDGER_COLORS, st.ledgerColor)), `<span class="swatch ${st.ledgerColor === 'black' ? 'k-ink' : 'k-' + st.ledgerColor}"></span>`)}
      ${r('iqdInfo', 'globe', '#0A84FF', 'Dinar rate', iqdRate() ? `${iqdKind()} · ${rateFmt(iqdRate())}` : 'Not loaded')}</div>` +
    brandLabel('donation') + `<div class="list">
      ${r('donColor', 'palette', '#1B9A45', 'Donation card color', esc(nameOf(LEDGER_COLORS, st.donColor)), `<span class="swatch ${st.donColor === 'black' ? 'k-ink' : 'k-' + st.donColor}"></span>`)}</div>` +
    brandLabel('card limit') + `<div class="list">
      ${r('limits', 'timer', '#2C44B0', 'Bank limits', `${plural(S.lim.cards.length, 'card')}`)}
      ${r('limColor', 'palette', '#5B7BEA', 'Card limit color', esc(nameOf(LEDGER_COLORS, st.limColor)), `<span class="swatch ${st.limColor === 'black' ? 'k-ink' : 'k-' + st.limColor}"></span>`)}</div>` +
    groupLabel('Cards on Home') + `<div class="list">
      <div class="row set">${setIcon('swap', 'linear-gradient(160deg,#2A3517,#0B1005)')}<span class="row-b"><span class="row-t">Move between cards</span><span class="row-s">Spending, Ledger, Donation, Card Limit</span></span></div>
      <div class="seg in-list">${[['behind', 'Cards behind'], ['swipe', 'Swipe']].map(([k, l]) => `<button data-act="ledgerOpen" data-v="${k}" aria-pressed="${st.ledgerOpen === k}">${l}</button>`).join('')}</div>
      ${r('swapAnimPick', 'sparkles', '#AF52DE', 'Switch animation', esc(nameOf(SWAP_ANIMS, st.swapAnim)))}</div>` +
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
      <div class="row set">${setIcon('info', '#8E8E93')}<span class="row-b"><span class="row-t">Version</span></span><span class="row-v">${VERSION}</span></div>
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

/* categories: sorted by use, or in the own order (drag to reorder) */
PAGES.categories = () => {
  const mine = S.settings.catSort === 'mine', { main, rest, use } = catLists(), times = {};
  for (const p of S.periods) for (const it of p.items) times[it.cat] = (times[it.cat] || 0) + 1;
  const sub = c => {
    const n = mine ? times[c.id] : use.n.get(c.id);
    return (n ? `Used ${plural(n, 'time')}${mine ? '' : ' in 2 months'}` : !times[c.id] ? 'Not used yet' : 'Not used for 2 months') + (c.hidden ? ' · kept under More' : '');
  };
  const row = c => `<div class="row cat-row${mine && c.hidden ? ' dim' : ''}" data-id="${c.id}">
      <button class="row-main" data-act="editCat" data-cat="${c.id}">${catIcon(c.id, 34, 18, 10)}<span class="row-b"><span class="row-t">${esc(c.name)}</span><span class="row-s">${sub(c)}</span></span>${mine ? '' : chev()}</button>
      ${mine ? `<span class="drag" data-drag="1" aria-label="Drag to reorder">${ic('grip', 22, 2.4)}</span>` : ''}</div>`;
  return navBar('', `<button class="nb-i" data-act="newCat" aria-label="New category">${ic('plus', 24, 2.4)}</button>`) + bigTitle('Categories') +
    `<div class="seg">${[['use', 'Most used first'], ['mine', 'My order']].map(([k, l]) => `<button data-act="catSort" data-v="${k}" aria-pressed="${mine === (k === 'mine')}">${l}</button>`).join('')}</div>
    <p class="sub-t cat-t">${mine ? `Hold ${ic('grip', 14, 2.6)} and drag to reorder. Tap a category to change it.` : 'What you use most comes first when you add an expense. What you haven’t used for 2 months waits under More, and comes back when you use it.'}</p>` +
    (mine ? `<div class="list" id="catList">${S.categories.map(row).join('')}</div>` + footNote('A category you keep under More stays out of the first list. Its old expenses stay as they are.')
      : `${groupLabel('In this order')}<div class="list">${main.map(row).join('')}</div>${rest.length ? `${groupLabel('Under More')}<div class="list">${rest.map(row).join('')}</div>` : ''}`);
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
      <span class="row-s">${manual ? 'Your rate · tap to change or reset' : r ? (r.via ? autoText(r) : 'Online rate') : 'No rate yet'}</span></span>${chev()}</button>`;
  };
  return navBar('') + bigTitle('Exchange rates') +
    `<div class="list"><div class="row set"><span class="row-b"><span class="row-t">Get rates online</span><span class="row-s">Updated daily. Free, no account needed.</span></span>${toggle(st.rateAuto, 'rateAutoT')}</div>
    <button class="row set" data-act="ratesNow">${setIcon('refresh', '#30B0C7')}<span class="row-b"><span class="row-t">Update now</span><span class="row-s">${t ? `Last updated ${whenText(t.at)}${t.date ? ` · rates of ${esc(t.date)}` : ''}` : 'Not downloaded yet'}</span></span></button></div>` +
    groupLabel(`Against ${m}`) + `<div class="list">${list.length ? list.map(row).join('') : '<div class="row set"><span class="row-b"><span class="row-s">Add favorite currencies to see their rates here.</span></span></div>'}</div>` +
    iqdRatesHTML() +
    footNote('When you add an expense in another currency, it’s converted to the period’s currency with the latest rate. You can change the rate for any single expense. Sources: currency-api (fawazahmed0) and ExchangeRate-API.');
};
PAGES.help = () => navBar('') + bigTitle('Help') + `<div class="faq">
  <details open><summary>Where is my data?</summary><p>On this ${deviceName()}, inside the My Spending app on your Home Screen. If you connect GitHub, it’s also saved in your own private GitHub repository after every change.</p></details>
  <details><summary>Is it private?</summary><p>There is no My Spending server and no tracking. The app contacts only GitHub (your private repository), and the sites that give exchange rates. Those see that someone opened this app, like any website you visit, but nothing about your money. Your GitHub token stays on this ${deviceName()}: it’s never in backup files, exports or the synced data. Turn on two-factor sign-in for your GitHub account, and give the token access to the backup repository only.</p></details>
  <details><summary>My Ledger and My Donation</summary><p>On Home, swipe the card (or tap a card behind it) to move between My Spending, My Ledger, My Donation and My Card Limit. In My Donation you start a period and add what you give, in any currency. The total shows in ${esc(mainCur())} with its value in USD and IQD. End the period from Details: it’s saved, and a new one starts.</p></details>
  <details><summary>My Card Limit</summary><p>For bank cards that can withdraw only so often. Add a card with a name, open it when you withdraw and tap “I withdrew”. The app counts that card’s withdrawals against your bank’s limits (Settings › Bank limits), shows what is left this month, and counts down to when it can withdraw again. The dinars are an estimate until you write the number from your bank’s message, and the bank has the last word: its own count can differ. The app can’t send a notification when the time is up: open it to see the countdown.</p></details>
  <details><summary>More than one iPhone or iPad</summary><p>Connect GitHub on each one (Settings › GitHub sync) with the same repository and the same token, and keep the same version of the app on all of them. They then show the same expenses: a change is sent about 2 seconds after you make it, and the others get it when the app opens, and every 15 seconds while it’s open.</p></details>
  <details><summary>Important: removing the app</summary><p>If you remove My Spending from the Home Screen, its data on that device is deleted too. Your GitHub copy, your other device and your backup files stay safe. To get everything back: add the app again, tap “Restore from GitHub” and paste your token.</p></details>
  <details><summary>How do I restore my data?</summary><p>Settings › Backup and sync › Restore from a file, or connect GitHub and get your expenses from there. Only open backup files that you saved yourself.</p></details>
  <details><summary>Other currencies</summary><p>Tap the currency next to the amount when you add an expense. It’s converted to your period’s currency with the latest online rate, and you can type your own rate.</p></details>
  <details><summary>Periods</summary><p>A period runs until you end it (for example a month, or a trip). End it from Home › Details: it’s named by its dates unless you type a name. Past periods are in the Periods tab, where you can compare two of them, or open one and tap “Make this the current period” to add expenses to it again (the current one is saved).</p></details>
  <details><summary>Updates</summary><p>Settings › Check for updates. It shows what is new and asks before it updates. Your data stays where it is.</p></details></div>`;
