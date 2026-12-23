/* ---------------- UI state, navigation ---------------- */
// deck: which card is in front on Home: 'spend', 'ledger', 'donate' or 'limit'
const ui = { tab: 'home', stack: [], deck: 'spend', insights: ['period', 'month', 'year'].includes(uiPrefs.insights) ? uiPrefs.insights : 'year', iy: null, im: null, icur: null };
let ob = { currency: 'EGP', start: null };

const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isIPad = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function deviceName() { return isIPad ? 'iPad' : isIOS ? 'iPhone' : 'device'; }
const standalone = window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
const gate = () => isIOS && !standalone && !uiPrefs.browserOk;

/* iPad and other wide screens: two columns, and a list with its details side by side for Periods and Settings */
let mqWide = null;
try { mqWide = window.matchMedia('(min-width: 700px) and (min-height: 500px)'); } catch (e) { mqWide = null; }
const isWide = () => !!(mqWide && mqWide.matches);
const SPLIT_TABS = { periods: true, settings: true };
let inSplit = false, clickFromLeft = false;
const rightPane = () => $('.split-r');
function scrollTopNow(y = 0) { const r = inSplit && rightPane(); if (r) r.scrollTop = y; else window.scrollTo(0, y); }

const topPage = () => ui.stack[ui.stack.length - 1];
// what the right side shows before anything is picked
const splitDefault = () => ui.tab === 'periods' ? { page: 'period', id: cur().id, y: 0 } : { page: 'backup', y: 0 };
function go(page, params = {}) {
  // in the list + detail layout, something picked in the list replaces what's on the right;
  // going deeper from the right side keeps a way back
  if (inSplit && clickFromLeft) ui.stack = [];
  else if (inSplit && !ui.stack.length) ui.stack.push(splitDefault());
  ui.stack.push(Object.assign({ page, y: inSplit && rightPane() ? rightPane().scrollTop : window.scrollY }, params));
  render();
  scrollTopNow(0);
}
function back() {
  const top = ui.stack.pop();
  render();
  scrollTopNow(top ? top.y : 0);
}
function setTab(t) { ui.tab = t; ui.stack = []; render(); scrollTopNow(0); window.scrollTo(0, 0); }

/* ---------------- theme ---------------- */
let mq = null;
try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch (e) { mq = null; }
const isDark = () => S && (S.settings.look === 'midnight' || S.settings.appearance === 'dark' || (S.settings.appearance === 'auto' && mq && mq.matches));
// the opening animation is on screen (the status bar takes the card's color meanwhile)
let splashOn = document.documentElement.classList.contains('app-open');
function applyTheme() {
  const root = document.documentElement;
  const st = S ? S.settings : defSettings();
  root.dataset.theme = st.look === 'midnight' ? 'dark' : st.appearance;
  root.dataset.card = st.cardColor;
  const lk = LOOKS.find(l => l[0] === st.look) || LOOKS[0];
  root.dataset.look = lk[0];
  const dark = isDark();
  const meta = $('meta[name="theme-color"]');
  const sp = root.getAttribute('data-splash') || '';
  if (meta) meta.setAttribute('content', splashOn ? (sp === 'lime' ? '#D4FB58' : (CARD_HEX[st.cardColor] || CARD_HEX.sapphire)[/^wallet/.test(sp) ? 2 : 1])
    : dark ? '#000000' : lk[4]);
  const cs = $('meta[name="color-scheme"]');
  if (cs) cs.setAttribute('content', st.appearance === 'auto' ? 'light dark' : st.appearance);
}
if (mq && mq.addEventListener) mq.addEventListener('change', () => { if (S) applyTheme(); });

/* ---------------- render ---------------- */
// Settings pages and the row that opens each (to mark the open one in the list)
const SETTINGS_ROW = { cardColor: 'cardColor', themes: 'themes', ledgerColor: 'ledgerColor', donColor: 'donColor', limColor: 'limColor', limits: 'limits', categories: 'categories', favorites: 'favorites', rates: 'rates', backup: 'goBackup', github: 'github', importer: 'importer', preview: 'importer', help: 'help' };
function render() {
  applyTheme();
  let html, noTabs = false;
  const wide = isWide();
  inSplit = false;
  if (gate()) { html = viewInstall(); noTabs = true; }
  else if (!S.periods.length) {
    // before the first period only the GitHub page can open (to restore from GitHub)
    const pg = topPage();
    if (pg && pg.page !== 'github') ui.stack = [];
    html = pg && pg.page === 'github' ? `<div class="pg">${PAGES.github(pg)}</div>` : viewOnboarding();
    noTabs = true;
  }
  else {
    inSplit = wide && !!SPLIT_TABS[ui.tab];
    html = null;
    // a page returns null when what it shows no longer exists (e.g. a deleted period); then go back
    while (ui.stack.length) {
      const pg = topPage(), fn = PAGES[pg.page];
      html = fn ? fn(pg) : null;
      if (html != null) break;
      ui.stack.pop();
    }
    if (inSplit) {
      let right = html;
      if (right == null) { const d = splitDefault(); right = PAGES[d.page](d); }
      html = `<div class="split"><div class="split-l"><div class="pane">${TABS[ui.tab]()}</div></div><div class="split-r"><div class="pg pane">${right}</div></div></div>`;
    } else if (html != null) html = `<div class="pg">${html}</div>`;
    else html = TABS[ui.tab]();
  }
  document.body.classList.toggle('no-tabs', noTabs);
  document.body.classList.toggle('wide', wide);
  document.body.classList.toggle('split-on', inSplit);
  $('#view').innerHTML = html;
  deckAfter();
  limClock();
  if (inSplit) markSelected();
  $$('#tabbar .tab').forEach(b => { if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}
// show which row's details are open on the right
function markSelected() {
  const root = ui.stack[0] || splitDefault();
  let sel = null;
  if (ui.tab === 'periods') {
    if (root.page === 'period') sel = $(`.split-l [data-act="openPeriod"][data-id="${root.id}"]`);
    else if (root.page === 'compare') sel = $('.split-l [data-act="compare"]');
  } else if (ui.tab === 'settings') {
    const act = SETTINGS_ROW[root.page];
    if (act) sel = $(`.split-l .row[data-act="${act}"]`);
  }
  if (sel) sel.classList.add('sel');
}
// re-render keeping the scroll positions
function refresh() {
  const y = window.scrollY, l = $('.split-l'), r = $('.split-r');
  const ly = l ? l.scrollTop : 0, ry = r ? r.scrollTop : 0;
  render();
  window.scrollTo(0, y);
  const l2 = $('.split-l'), r2 = $('.split-r');
  if (l2) l2.scrollTop = ly;
  if (r2) r2.scrollTop = ry;
}

/* ---------------- shared bits of HTML ---------------- */
const largeHeader = (title, right = '') => `<header class="lt"><h1>${title}</h1>${right ? `<div class="lt-r">${right}</div>` : ''}</header>`;
const iconBtn = (act, icon, label, extra = '') => `<button class="rb" data-act="${act}" aria-label="${label}"${extra}>${ic(icon, 18, 2)}</button>`;
function navBar(title = '', right = '') {
  const prev = !S.periods.length ? 'Back' : ui.stack.length > 1 ? (PAGE_TITLES[ui.stack[ui.stack.length - 2].page] || 'Back') : (TAB_TITLES[ui.tab] || 'Back');
  const backBtn = inSplit && ui.stack.length <= 1 ? '<span></span>' : `<button class="nb-back" data-act="back">${ic('left', 24, 2.4)}<span>${esc(prev)}</span></button>`;
  return `<nav class="nb">${backBtn}<span class="nb-t">${esc(title)}</span><span class="nb-r">${right}</span></nav>`;
}
const bigTitle = t => `<h1 class="bt">${t}</h1>`;
const secHead = (title, right = '') => `<div class="sh"><h2>${title}</h2>${right ? `<div class="sh-r">${right}</div>` : ''}</div>`;
const groupLabel = t => `<p class="gl">${t}</p>`;
const footNote = t => `<p class="fn">${t}</p>`;
const setIcon = (icon, bg, glyph = 17) => `<span class="si" style="background:${bg}">${ic(icon, glyph, 2)}</span>`;
function toggle(on, act, extra = '') { return `<button class="tg${on ? ' on' : ''}" role="switch" aria-checked="${on}" data-act="${act}"${extra}><span></span></button>`; }

function mainCardHTML(p, opts = {}) {
  const st = opts.st || stats(p), c = p.currency, color = opts.color || S.settings.cardColor;
  const sub = opts.sub || (p.end == null ? 'Current period' : shortRange(p.start, p.end));
  const total = money(st.total, c);
  const size = total.length > 12 ? ' xs' : total.length > 9 ? ' s' : '';
  const tag = opts.act ? `button data-act="${opts.act}" data-id="${p.id}"` : 'div';
  return `<${tag} class="mc k-${color}${opts.small ? ' sm' : ''}"><span class="holo"></span><span class="mc-lo"><b>my</b><br>spending</span><span class="mc-cp">${esc(sub)}</span>
    ${opts.small ? '' : '<span class="chip"></span>'}<span class="mc-tl">Total spent</span><span class="mc-tn${size}">${total}<small>${esc(c)}</small></span>
    ${opts.details ? `<span class="mc-det">Details${ic('right', 14, 2.6)}</span>` : ''}</${opts.act ? 'button' : 'div'}>`;
}
// one expense row; mode 'recent' shows category + date, 'day' shows category only, 'cat' shows a date badge
function itemRow(it, p, mode = 'recent') {
  const c = catById(it.cat);
  const title = it.note ? `<bdi>${esc(it.note)}</bdi>` : esc(c.name);
  const sub = mode === 'day' ? (it.note ? esc(c.name) : '') : mode === 'cat' ? '' : `${esc(c.name)} · ${dateShort(it.ts)}`;
  const icon = mode === 'cat'
    ? `<span class="dbg cc" style="${catGrad(c)}"><b>${new Date(it.ts).getDate()}</b><span>${MONTHS[new Date(it.ts).getMonth()].toUpperCase()}</span></span>`
    : catIcon(it.cat, 38, 19);
  const amt = it.oc
    ? `${money(it.oa, it.oc)} ${esc(it.oc)}<small>≈ ${money(it.amt, p.currency)} ${esc(p.currency)}</small>`
    : `${money(it.amt, p.currency)}${mode === 'cat' ? `<small>${esc(p.currency)}</small>` : ''}`;
  return `<button class="row" data-act="edit" data-id="${it.id}">${icon}<span class="row-b"><span class="row-t">${title}</span>${sub ? `<span class="row-s">${sub}</span>` : ''}</span><span class="row-a">${amt}</span></button>`;
}
function dayGroups(items, p, row = itemRow) {
  const groups = [];
  let g = null;
  for (const it of sortItems(items)) {
    const k = sod(it.ts);
    if (!g || g.k !== k) { g = { k, items: [], total: 0 }; groups.push(g); }
    g.items.push(it); g.total += it.amt;
  }
  return groups.map(gr => `<div class="day"><div class="day-h"><span>${dayLabel(gr.k)}</span><span>${money(gr.total, p.currency)} ${esc(p.currency)}</span></div>
    <div class="list">${gr.items.map(it => row(it, p, 'day')).join('')}</div></div>`).join('');
}
function catBars(cats, total, code, opts = {}) {
  if (!cats.length) return '';
  const max = cats[0].amt || 1;
  return `<div class="list pad">${cats.map(x => {
    const c = catById(x.id);
    const inner = `${catIcon(x.id, 32, 17, 9)}<span class="cb-m"><span class="cb-t"><span>${esc(c.name)}</span><b>${money(x.amt, code)}</b></span>
      <span class="cb-tr"><i style="width:${Math.max(2, x.amt / max * 100).toFixed(1)}%;background:linear-gradient(90deg,${catLight(c)},${catSolid(c)})"></i></span></span>
      <span class="cb-p">${pctStr(x.amt, total)}</span>`;
    return opts.act ? `<button class="cbr" data-act="${opts.act}" data-cat="${x.id}"${opts.pid ? ` data-pid="${opts.pid}"` : ''}>${inner}</button>` : `<div class="cbr">${inner}</div>`;
  }).join('')}</div>`;
}
function stackBar(cats, total) {
  if (!total) return '';
  return `<div class="stk">${cats.map(x => `<span style="flex:${x.amt};background:${catSolid(catById(x.id))}"></span>`).join('')}</div>`;
}
function legend(cats, code, max = 4) {
  return `<div class="lgd">${cats.slice(0, max).map(x => `<span><i style="background:${catSolid(catById(x.id))}"></i>${esc(catName(x.id))} ${money(x.amt, code, { avg: true })}</span>`).join('')}</div>`;
}
function emptyState(icon, title, text) {
  return `<div class="empty"><div class="empty-ic">${ic(icon, 26, 2.2)}</div><h2>${title}</h2><p>${text}</p></div>`;
}

/* ---------------- sheets ---------------- */
const stack = [];
let lockY = 0;
function openSheet(html, opts = {}) {
  const layer = $('#layer');
  if (!stack.length) { lockY = window.scrollY; document.documentElement.classList.add('locked'); layer.classList.add('on'); }
  hideToast();
  const z = 10 + stack.length * 2;
  const bd = document.createElement('div');
  bd.className = 'backdrop';
  bd.style.zIndex = z;
  if (!opts.full) bd.dataset.act = 'close';
  const el = document.createElement('section');
  el.className = 'sheet' + (opts.full ? ' full' : '') + (opts.tall ? ' tall' : '') + (opts.cls ? ' ' + opts.cls : '');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.style.zIndex = z + 1;
  el.innerHTML = html;
  layer.append(bd, el);
  const entry = Object.assign({ el, bd, alive: true }, opts);
  stack.push(entry);
  // a sheet closed before it finished opening must not slide back in
  requestAnimationFrame(() => requestAnimationFrame(() => { if (entry.alive) { bd.classList.add('shown'); el.classList.add('shown'); } }));
  return entry;
}
const topSheet = () => stack[stack.length - 1];
function closeSheet(entry = topSheet()) {
  if (!entry) return;
  const i = stack.indexOf(entry);
  if (i < 0) return;
  stack.splice(i, 1);
  entry.alive = false;
  entry.el.classList.remove('shown');
  entry.bd.classList.remove('shown');
  setTimeout(() => { entry.el.remove(); entry.bd.remove(); }, 320);
  if (entry.onClose) entry.onClose();
  if (!stack.length) {
    document.documentElement.classList.remove('locked');
    $('#layer').classList.remove('on');
    window.scrollTo(0, lockY);
  }
}
function closeAll() { while (stack.length) closeSheet(); }
const grab = '<span class="grab" aria-hidden="true"></span>';
// iOS-style sheet header: Cancel | title | action
function sheetNav(title, right = '', left = 'Cancel') {
  return `${grab}<div class="snav"><button class="snav-l" data-act="close">${left}</button><h2 class="snav-t">${title}</h2><span class="snav-r">${right}</span></div>`;
}
const head = (title, text) => `${grab}<div class="sh-head"><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}</div>`;
function confirmSheet({ title, text, ok, danger = false, onOk, extra = '', okCls = '' }) {
  return openSheet(`${head(title, text)}${extra}<div class="sh-acts"><button class="btn${danger ? ' red' : ''}${okCls ? ' ' + okCls : ''}" data-act="confirmOk">${esc(ok)}</button><button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'confirm', onOk });
}
function infoSheet(title, text) {
  return openSheet(`${head(title, text)}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`, { kind: 'info' });
}

/* ---------------- toast & undo ---------------- */
let toastTimer = null, toastFn = null;
function toast(msg, opt = {}) {
  const t = $('#toast');
  if (!t) return;
  if (saveBad) {      // nothing may say "Saved" when it wasn't
    msg = `Not saved: the storage on this ${deviceName()} is full or blocked. Open Settings › Backup and sync and ${ghConnected() ? 'tap Sync now' : 'save a backup file'} now.`;
    opt = Object.assign({}, opt, { ms: 12000, end: true });
  }
  toastFn = opt.action || null;
  t.classList.toggle('end', !!opt.end);
  t.innerHTML = `<span>${esc(msg)}</span>${opt.action ? `<button data-act="toastAction">${esc(opt.label || 'Undo')}</button>` : ''}`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, opt.ms || (opt.action ? 6000 : 3200));
}
function hideToast() { const t = $('#toast'); if (t) t.classList.remove('show'); toastFn = null; }
function withUndo(msg, before, end = false) {
  toast(msg, {
    end,
    action: () => {
      S = normalize(JSON.parse(before));
      persist(); closeAll(); render();
      toast('Undone');
    }
  });
}
