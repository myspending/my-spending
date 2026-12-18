/* ---------------- data ----------------
 * S = {
 *   v: 2, createdAt,
 *   categories: [{ id, name, icon, color (index into PAL), hidden }],   order = order shown
 *   periods: [{ id, name, start, end|null, currency, imp?, items: [
 *       { id, amt (cents, in the period currency), cat, note, ts (date, noon), c (created ms),
 *         oc? (original currency), oa? (original cents), rate? (period currency per 1 original), imp? } ] }],
 *   settings: { ...see defSettings() }
 * }
 */
let S = null;
let storageOK = true;

const DEF_CATS = [
  { id: 'fuel', name: 'Fuel', icon: 'fuel', color: 3 }, { id: 'groceries', name: 'Groceries', icon: 'cart', color: 0 },
  { id: 'restaurants', name: 'Restaurants', icon: 'utensils', color: 2 }, { id: 'coffee', name: 'Coffee', icon: 'coffee', color: 11 },
  { id: 'transport', name: 'Transport', icon: 'car', color: 8 }, { id: 'shopping', name: 'Shopping', icon: 'bag', color: 4 },
  { id: 'bills', name: 'Bills', icon: 'receipt', color: 7 }, { id: 'health', name: 'Health', icon: 'pill', color: 5 },
  { id: 'leisure', name: 'Leisure', icon: 'clapper', color: 6 }, { id: 'education', name: 'Education', icon: 'book', color: 9 },
  { id: 'home', name: 'Home', icon: 'house', color: 10 }, { id: 'other', name: 'Other', icon: 'package', color: 13 }
];
const defSettings = () => ({
  lastBackupAt: null, snoozeUntil: 0, changedAt: 0,
  cardColor: 'sapphire', appearance: 'auto', look: 'classic', hideCats: false, intro: 'writing', introSec: 1.5,
  mainCurrency: 'EGP', favorites: ['EGP', 'USD', 'IQD'], recentCur: [],
  rateAuto: true, rates: null, manualRates: {},
  hiddenLooks: [], ledgerOpen: 'behind', ledgerLook: 'wallet', ledgerColor: 'black', cardRate: 1560, iqdMine: 0, iqd: null, personCard: 'card', swapAnim: 'rise',
  gh: { owner: '', repo: 'my-spending-backup', path: 'my-spending-backup.json', auto: true, lastAt: null, lastError: '' },
  imports: []
});
const blankSync = () => ({ del: { i: {}, p: {}, c: {}, b: {}, e: {} }, orderU: 0, setU: 0 });
const blank = () => ({ v: 2, createdAt: Date.now(), categories: DEF_CATS.map(c => Object.assign({ hidden: false }, c)), periods: [], ledger: { books: [], entries: [] }, settings: defSettings(), sync: blankSync() });
const okCode = c => typeof c === 'string' && /^[A-Z]{3}$/.test(c);

function normCats(list) {
  const out = [], seen = new Set();
  for (const c of Array.isArray(list) ? list : []) {
    if (!c || typeof c.id !== 'string' || !c.id || seen.has(c.id)) continue;
    const name = String(c.name || '').trim().slice(0, 30);
    if (!name) continue;
    seen.add(c.id);
    const nc = { id: c.id, name, icon: P[c.icon] ? c.icon : 'tag', color: clamp(Math.round(num(c.color)), 0, PAL.length - 1), hidden: !!c.hidden && c.id !== 'other' };
    if (num(c.u)) nc.u = num(c.u);
    out.push(nc);
  }
  if (!out.length) return DEF_CATS.map(c => Object.assign({ hidden: false }, c));
  if (!seen.has('other')) out.push(Object.assign({ hidden: false }, DEF_CATS[DEF_CATS.length - 1]));
  return out;
}
function normSettings(st) {
  const d = defSettings();
  st = st || {};
  d.lastBackupAt = num(st.lastBackupAt) || null;
  d.snoozeUntil = num(st.snoozeUntil);
  d.changedAt = num(st.changedAt);
  if (CARD_COLORS.some(c => c[0] === st.cardColor)) d.cardColor = st.cardColor;
  if (LOOKS.some(l => l[0] === st.look)) d.look = st.look;
  if (Array.isArray(st.hiddenLooks)) d.hiddenLooks = st.hiddenLooks.filter(k => k !== 'classic' && LOOKS.some(l => l[0] === k));
  if (st.ledgerOpen === 'swipe') d.ledgerOpen = 'swipe';
  if (['notebook', 'balance', 'tiles'].includes(st.ledgerLook)) d.ledgerLook = st.ledgerLook;
  if (st.ledgerColor === 'black' || CARD_COLORS.some(c => c[0] === st.ledgerColor)) d.ledgerColor = st.ledgerColor;
  if (num(st.cardRate) >= 100 && num(st.cardRate) <= 100000) d.cardRate = +st.cardRate;
  if (num(st.iqdMine) >= 100 && num(st.iqdMine) <= 100000) d.iqdMine = +st.iqdMine;
  if (['table', 'big'].includes(st.personCard)) d.personCard = st.personCard;
  if (['slide', 'flip', 'fade', 'off'].includes(st.swapAnim)) d.swapAnim = st.swapAnim;
  if (st.iqd && num(st.iqd.mid) > 0) d.iqd = { mid: +st.iqd.mid, buy: num(st.iqd.buy), sell: num(st.iqd.sell), pub: num(st.iqd.pub), off: num(st.iqd.off), at: num(st.iqd.at), src: String(st.iqd.src || '').slice(0, 40) };
  if (['auto', 'light', 'dark'].includes(st.appearance)) d.appearance = st.appearance;
  if (['writing', 'signature', 'receipt', 'count', 'wallet', 'walletsign', 'card', 'lime', 'shine', 'bounce', 'off'].includes(st.intro)) d.intro = st.intro;
  if (num(st.introSec) >= 1 && num(st.introSec) <= 5) d.introSec = Math.round(num(st.introSec) * 2) / 2;
  d.hideCats = !!st.hideCats;
  if (okCode(st.mainCurrency)) d.mainCurrency = st.mainCurrency;
  if (Array.isArray(st.favorites)) { const f = st.favorites.filter(okCode).slice(0, 12); if (f.length) d.favorites = Array.from(new Set(f)); }
  if (Array.isArray(st.recentCur)) d.recentCur = st.recentCur.filter(okCode).slice(0, 6);
  if (st.rateAuto === false) d.rateAuto = false;
  if (st.rates && st.rates.usd && typeof st.rates.usd === 'object') {
    const usd = {};
    for (const k of Object.keys(st.rates.usd)) if (okCode(k) && num(st.rates.usd[k]) > 0) usd[k] = +st.rates.usd[k];
    if (usd.USD) d.rates = { at: num(st.rates.at), date: String(st.rates.date || ''), src: String(st.rates.src || ''), usd };
  }
  if (st.manualRates && typeof st.manualRates === 'object') {
    for (const k of Object.keys(st.manualRates)) if (/^[A-Z]{3}>[A-Z]{3}$/.test(k) && num(st.manualRates[k]) > 0) d.manualRates[k] = +st.manualRates[k];
  }
  if (st.gh && typeof st.gh === 'object') {
    const g = st.gh;
    d.gh.owner = String(g.owner || '').slice(0, 60);
    if (/^[\w.-]{1,100}$/.test(g.repo || '')) d.gh.repo = g.repo;
    if (/^[\w./-]{1,120}$/.test(g.path || '')) d.gh.path = g.path;
    d.gh.auto = g.auto !== false;
    d.gh.lastAt = num(g.lastAt) || null;
    d.gh.lastError = String(g.lastError || '').slice(0, 200);
  }
  if (Array.isArray(st.imports)) d.imports = st.imports.filter(x => x && x.id).slice(-10).map(x => ({ id: String(x.id), at: num(x.at), file: String(x.file || '').slice(0, 120), count: num(x.count), periods: num(x.periods), cats: Array.isArray(x.cats) ? x.cats.map(String).slice(0, 300) : [], startWas: num(x.startWas) || null, startPid: x.startPid ? String(x.startPid) : null }));
  return d;
}
function normalize(raw) {
  const s = raw && raw.data && Array.isArray(raw.data.periods) ? raw.data : raw;
  if (!s || !Array.isArray(s.periods)) throw new Error('not-a-backup');
  const out = blank();
  out.createdAt = num(s.createdAt) || Date.now();
  out.categories = normCats(s.categories);
  out.settings = normSettings(s.settings);
  out.ledger = normLedger(s.ledger);
  const catIds = new Set(out.categories.map(c => c.id));
  const pIds = new Set(), iIds = new Set();
  for (const p of s.periods) {
    if (!p || !Number.isFinite(+p.start)) continue;
    const np = {
      id: String(p.id || uid()), name: String(p.name || '').slice(0, 60), start: +p.start,
      end: p.end == null ? null : (Number.isFinite(+p.end) ? +p.end : null),
      currency: okCode(p.currency) ? p.currency : out.settings.mainCurrency, items: []
    };
    if (p.imp) np.imp = String(p.imp);
    if (num(p.u)) np.u = num(p.u);
    if (Array.isArray(p.gaps)) {
      const g = p.gaps.filter(x => Array.isArray(x) && Number.isFinite(+x[0]) && Number.isFinite(+x[1]) && +x[0] <= +x[1]).map(x => [+x[0], +x[1]]).slice(0, 200);
      if (g.length) np.gaps = g;
    }
    if (pIds.has(np.id)) np.id = uid();
    pIds.add(np.id);
    for (const it of Array.isArray(p.items) ? p.items : []) {
      if (!it) continue;
      const amt = Math.round(+it.amt), ts = +it.ts;
      if (!(amt > 0) || !Number.isFinite(ts)) continue;
      let id = String(it.id || uid());
      if (iIds.has(id)) id = uid();
      iIds.add(id);
      const ni = { id, amt, cat: catIds.has(it.cat) ? it.cat : 'other', note: String(it.note || '').slice(0, 120), ts, c: num(it.c) || ts };
      if (okCode(it.oc) && it.oc !== np.currency && Math.round(+it.oa) > 0 && num(it.rate) > 0) { ni.oc = it.oc; ni.oa = Math.round(+it.oa); ni.rate = +it.rate; }
      if (it.imp) ni.imp = String(it.imp);
      const f = it.fx;
      if (f && (f.m === 'cash' || f.m === 'card') && okCode(f.c) && num(f.usd) > 0 && num(f.iqd) > 0 && num(f.ru) > 0)
        ni.fx = { m: f.m, c: f.c, ru: +f.ru, mq: num(f.mq), cq: num(f.cq), usd: +f.usd, iqd: +f.iqd };
      ni.u = num(it.u) || ni.c;
      np.items.push(ni);
    }
    out.periods.push(np);
  }
  out.sync = blankSync();
  const sy = s.sync && typeof s.sync === 'object' ? s.sync : {};
  for (const t of ['i', 'p', 'c', 'b', 'e']) {
    const src = sy.del && sy.del[t] && typeof sy.del[t] === 'object' ? sy.del[t] : {};
    for (const id of Object.keys(src)) if (num(src[id]) > 0) out.sync.del[t][id] = num(src[id]);
  }
  out.sync.orderU = num(sy.orderU); out.sync.setU = num(sy.setU);
  out.periods.sort((a, b) => a.start - b.start);
  const open = out.periods.filter(p => p.end == null);
  for (const p of open.slice(0, -1)) p.end = Math.max(p.start, ...p.items.map(i => i.ts));
  if (out.periods.length && !out.periods.some(p => p.end == null)) {
    const last = out.periods[out.periods.length - 1];
    out.periods.push({ id: uid(), name: '', start: sod(Math.max(Date.now(), last.end)), end: null, currency: last.currency, items: [] });
  }
  // the main currency follows the current period (1.0 kept the currency on the period only)
  const c = out.periods.find(p => p.end == null);
  if (c && !(s.settings && okCode(s.settings.mainCurrency))) out.settings.mainCurrency = c.currency;
  if (c && !out.settings.favorites.includes(c.currency)) out.settings.favorites.unshift(c.currency);
  return out;
}
// the Ledger: books (one per person) and what was given each way
function normLedger(src) {
  const out = { books: [], entries: [] }, bIds = new Set(), eIds = new Set();
  const g = src && typeof src === 'object' ? src : {};
  for (const b of Array.isArray(g.books) ? g.books : []) {
    if (!b || typeof b.id !== 'string' || !b.id || bIds.has(b.id)) continue;
    const name = String(b.name || '').trim().slice(0, 40);
    if (!name) continue;
    bIds.add(b.id);
    const nb = { id: b.id, name, col: clamp(Math.round(num(b.col)), 0, PAL.length - 1), c: num(b.c) || Date.now() };
    if (num(b.u)) nb.u = num(b.u);
    if (num(b.end) > 0) nb.end = num(b.end);
    out.books.push(nb);
  }
  for (const e of Array.isArray(g.entries) ? g.entries : []) {
    if (!e || typeof e.id !== 'string' || !e.id || eIds.has(e.id) || !bIds.has(e.b)) continue;
    const amt = Math.round(+e.amt);
    if (!(amt > 0) || !okCode(e.cur) || !Number.isFinite(+e.ts)) continue;
    eIds.add(e.id);
    const ne = { id: e.id, b: e.b, dir: e.dir === 'in' ? 'in' : 'out', amt, cur: e.cur, note: String(e.note || '').slice(0, 120), ts: +e.ts, c: num(e.c) || +e.ts };
    const paid = Math.round(num(e.paid));
    if (paid > 0) ne.paid = Math.min(paid, amt);
    if (ne.paid >= amt) ne.pd = num(e.pd) || +e.ts;
    if (num(e.u)) ne.u = num(e.u);
    out.entries.push(ne);
  }
  return out;
}
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { storageOK = false; }
  if (!raw) return blank();
  try { return normalize(JSON.parse(raw)); }
  catch (e) {
    try { localStorage.setItem(KEY + '.unreadable.' + Date.now(), raw); } catch (e2) { /* ignore */ }
    return blank();
  }
}
let saveWarned = false;
function write() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); saveWarned = false; return true; }
  catch (e) {
    if (!saveWarned) toast(`Could not save on this ${deviceName()}. Storage may be full — make a backup now.`, { ms: 9000 });
    saveWarned = true;
    return false;
  }
}
// call after every change the user makes: saves, and schedules the GitHub copy
/* ---------------- change tracking (for sync between devices) ---------------- */
const SHARED_SETTINGS = ['cardColor', 'mainCurrency', 'favorites', 'manualRates', 'cardRate', 'iqdMine'];
const sigItem = (it, pid) => JSON.stringify([pid, it.amt, it.cat, it.note, it.ts, it.oc || '', it.oa || 0, it.rate || 0, it.fx ? [it.fx.m, it.fx.usd, it.fx.iqd] : 0]);
const sigPeriod = p => JSON.stringify([p.name, p.start, p.end, p.currency, p.gaps || null]);
const sigCat = c => JSON.stringify([c.name, c.icon, c.color, c.hidden]);
const sigShared = st => JSON.stringify(SHARED_SETTINGS.map(k => st.settings[k]));
function signatures(st) {
  const m = new Map();
  for (const p of st.periods) { m.set('p:' + p.id, sigPeriod(p)); for (const it of p.items) m.set('i:' + it.id, sigItem(it, p.id)); }
  for (const c of st.categories) m.set('c:' + c.id, sigCat(c));
  const lg = st.ledger || { books: [], entries: [] };
  for (const b of lg.books) m.set('b:' + b.id, JSON.stringify([b.name, b.col, b.end || 0]));
  for (const e of lg.entries) m.set('e:' + e.id, JSON.stringify([e.b, e.dir, e.amt, e.cur, e.note, e.ts, e.paid || 0, e.pd || 0]));
  m.set('order', st.categories.map(c => c.id).join(','));
  m.set('set', sigShared(st));
  return m;
}
let shadow = null;   // what the data looked like after the last save or sync
function stampChanges() {
  const now = Date.now(), next = signatures(S), sy = S.sync || (S.sync = blankSync());
  if (shadow) {
    for (const p of S.periods) {
      if (shadow.get('p:' + p.id) !== next.get('p:' + p.id)) p.u = now;
      for (const it of p.items) if (shadow.get('i:' + it.id) !== next.get('i:' + it.id)) it.u = now;
    }
    for (const c of S.categories) if (shadow.get('c:' + c.id) !== next.get('c:' + c.id)) c.u = now;
    const lg = S.ledger || { books: [], entries: [] };
    for (const b of lg.books) if (shadow.get('b:' + b.id) !== next.get('b:' + b.id)) b.u = now;
    for (const e of lg.entries) if (shadow.get('e:' + e.id) !== next.get('e:' + e.id)) e.u = now;
    if (shadow.get('order') !== next.get('order')) sy.orderU = now;
    if (shadow.get('set') !== next.get('set')) sy.setU = now;
    for (const k of shadow.keys()) {
      const t = k[0];
      if ('ipcbe'.includes(t) && k[1] === ':' && !next.has(k)) (sy.del[t] || (sy.del[t] = {}))[k.slice(2)] = now;
    }
  }
  // something that is back (e.g. after Undo) is no longer deleted
  for (const k of next.keys()) { const t = k[0]; if ('ipcbe'.includes(t) && k[1] === ':' && sy.del[t]) delete sy.del[t][k.slice(2)]; }
  shadow = next;
}
function persist() { S.settings.changedAt = Date.now(); stampChanges(); const ok = write(); ghSchedule(); return ok; }
function askPersistent() {
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) return navigator.storage.persist(); }).catch(() => {});
  } catch (e) { /* ignore */ }
}
let uiPrefs = {};
try { uiPrefs = JSON.parse(localStorage.getItem(UIKEY) || '{}') || {}; } catch (e) { uiPrefs = {}; }
const saveUiPrefs = () => { try { localStorage.setItem(UIKEY, JSON.stringify(uiPrefs)); } catch (e) { /* ignore */ } };
const snapshot = () => JSON.stringify(S);

/* ---------------- lookups ---------------- */
const cur = () => S.periods.find(p => p.end == null);
const byId = id => S.periods.find(p => p.id === id);
const savedList = () => S.periods.filter(p => p.end != null).sort((a, b) => b.start - a.start);
const countItems = st => st.periods.reduce((n, p) => n + p.items.length, 0);
const mainCur = () => S.settings.mainCurrency;
function findItem(id) {
  for (const p of S.periods) { const it = p.items.find(i => i.id === id); if (it) return { p, it }; }
  return null;
}
const catById = id => S.categories.find(c => c.id === id) || S.categories.find(c => c.id === 'other') || { id: 'other', name: 'Other', icon: 'package', color: 13 };
const catName = id => catById(id).name;
const catGrad = c => { const p = PAL[c.color] || PAL[13]; return `--a:${p[0]};--b:${p[1]}`; };
const catSolid = c => (PAL[c.color] || PAL[13])[1];
const catLight = c => (PAL[c.color] || PAL[13])[0];
function catIcon(id, size = 36, glyph = 19, r) {
  const c = catById(id);
  r = r == null ? Math.round(size * 0.29) : r;
  return `<span class="sq" style="${catGrad(c)};width:${size}px;height:${size}px;border-radius:${r}px">${ic(c.icon, glyph, 2)}</span>`;
}
const pTitle = p => (p.name && p.name.trim()) || (p.end == null ? 'Current period' : autoName(p));
// a period without its own name is named by its dates, e.g. "Dec 1 – Dec 31, 2026"
function autoName(p) {
  return rangeLabel(p.start, p.end == null ? Date.now() : p.end);
}
const pReportTitle = p => (p.name && p.name.trim()) || autoName(p);
const sortItems = items => items.slice().sort((a, b) => b.ts - a.ts || b.c - a.c);

/* ---------------- stats ---------------- */
// days a period counts: from its start to its end (or today), without the days it was paused
// (a period made active again is paused from its old end until the day it became active)
const inGap = (p, d) => !!p.gaps && p.gaps.some(g => d >= g[0] && d <= g[1]);
function activeDays(p, endTs) {
  const out = [], last = sod(endTs);
  for (let d = sod(p.start), i = 0; d <= last && i < 20000; d = addDays(d, 1), i++) if (!inGap(p, d)) out.push(d);
  return out.length ? out : [sod(p.start)];
}
function stats(p, now = Date.now(), limitDays = 0) {
  const end = p.end == null ? now : p.end;
  let dayList = p.gaps && p.gaps.length ? activeDays(p, end) : null;
  let days = dayList ? dayList.length : Math.max(1, daysIncl(p.start, end));
  let items = p.items;
  if (limitDays && limitDays < days) {
    const last = dayList ? dayList[limitDays - 1] : sod(addDays(p.start, limitDays - 1));
    items = items.filter(it => sod(it.ts) <= last);
    if (dayList) dayList = dayList.slice(0, limitDays);
    days = limitDays;
  }
  let total = 0;
  const m = {}, dayMap = {};
  for (const it of items) {
    total += it.amt;
    m[it.cat] = (m[it.cat] || 0) + it.amt;
    const k = sod(it.ts);
    dayMap[k] = (dayMap[k] || 0) + it.amt;
  }
  const cats = Object.keys(m).map(id => ({ id, amt: m[id] })).sort((a, b) => b.amt - a.amt);
  let hiDay = null;
  for (const k of Object.keys(dayMap)) if (!hiDay || dayMap[k] > hiDay.amt) hiDay = { ts: +k, amt: dayMap[k] };
  const curSet = new Set([p.currency]);
  for (const it of items) if (it.oc) curSet.add(it.oc);
  return { total, days, avg: total / days, count: items.length, cats, end, dayMap, hiDay, currencies: Array.from(curSet), items, dayList };
}
// the days of a period, one by one (for charts)
const dayListOf = (p, st) => st.dayList || Array.from({ length: st.days }, (x, i) => sod(addDays(p.start, i)));
function todaySum(p) {
  const t = sod(Date.now());
  let s = 0;
  for (const it of p.items) if (sod(it.ts) === t) s += it.amt;
  return s;
}
// all items (with their period) between two days, optionally only some categories, only in one currency
function rangeData(from, to, cats, code) {
  const a = sod(from), b = sod(to);
  const out = [];
  let other = 0;
  for (const p of S.periods) {
    for (const it of p.items) {
      const d = sod(it.ts);
      if (d < a || d > b) continue;
      if (cats && cats.length && !cats.includes(it.cat)) continue;
      if (p.currency !== code) { other++; continue; }
      out.push({ it, p });
    }
  }
  out.sort((x, y) => y.it.ts - x.it.ts || y.it.c - x.it.c);
  let total = 0;
  const m = {}, dayMap = {};
  for (const { it } of out) {
    total += it.amt; m[it.cat] = (m[it.cat] || 0) + it.amt;
    const k = sod(it.ts); dayMap[k] = (dayMap[k] || 0) + it.amt;
  }
  const days = daysIncl(a, b);
  const catsArr = Object.keys(m).map(id => ({ id, amt: m[id] })).sort((x, y) => y.amt - x.amt);
  let hiDay = null;
  for (const k of Object.keys(dayMap)) if (!hiDay || dayMap[k] > hiDay.amt) hiDay = { ts: +k, amt: dayMap[k] };
  return { rows: out, total, days, avg: total / days, cats: catsArr, dayMap, other, count: out.length, hiDay, from: a, to: b };
}
function yearsAvailable() {
  let lo = thisYear(), hi = thisYear();
  for (const p of S.periods) {
    lo = Math.min(lo, yearOf(p.start));
    for (const it of p.items) { const y = yearOf(it.ts); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  }
  const out = [];
  for (let y = lo; y <= hi; y++) out.push(y);
  return out;
}
function currenciesIn(from, to) {
  const set = [];
  for (const p of S.periods) {
    const e = p.end == null ? Date.now() : p.end;
    if (p.start <= to && e >= from && !set.includes(p.currency)) set.push(p.currency);
  }
  return set;
}
function yearStats(y, code) {
  const y0 = new Date(y, 0, 1).getTime(), y1 = new Date(y + 1, 0, 1).getTime() - 1;
  const r = rangeData(y0, Math.min(y1, Date.now()), null, code);
  const months = new Array(12).fill(0);
  for (const { it } of r.rows) months[new Date(it.ts).getMonth()] += it.amt;
  const nowM = y === thisYear() ? new Date().getMonth() : 11;
  const used = months.slice(0, nowM + 1);
  const activeMonths = used.filter(v => v > 0).length || 1;
  let hiM = -1, loM = -1;
  used.forEach((v, i) => {
    if (v <= 0) return;
    if (hiM < 0 || v > used[hiM]) hiM = i;
    if (i !== nowM || y !== thisYear()) { if (loM < 0 || v < used[loM]) loM = i; }
  });
  return Object.assign(r, { y, code, months, monthAvg: r.total / activeMonths, hiM, loM, nowM });
}
function monthStats(y, m, code) {
  const a = new Date(y, m, 1).getTime(), b = new Date(y, m + 1, 0).getTime();
  const r = rangeData(a, Math.min(b, Date.now()), null, code);
  return Object.assign(r, { y, m, daysInMonth: new Date(y, m + 1, 0).getDate() });
}

/* ---------------- exchange rates ----------------
 * Free sources, no key needed. Rates are stored as "units per 1 USD" and crossed for any pair. */
const RATE_SOURCES = [
  { url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json', parse: j => j && j.usd ? { date: j.date, usd: j.usd } : null, name: 'currency-api' },
  { url: 'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json', parse: j => j && j.usd ? { date: j.date, usd: j.usd } : null, name: 'currency-api' },
  { url: 'https://open.er-api.com/v6/latest/USD', parse: j => j && j.result === 'success' ? { date: (j.time_last_update_utc || '').slice(5, 16), usd: j.rates } : null, name: 'ExchangeRate-API' }
];
let rateJob = null;
async function fetchJSON(url, ms = 9000) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = setTimeout(() => ctl && ctl.abort(), ms);
  try {
    const r = await fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
function refreshRates(force = false) {
  const st = S.settings;
  if (!force && st.rates && Date.now() - st.rates.at < 12 * 3600e3) return Promise.resolve(st.rates);
  if (rateJob) return rateJob;
  rateJob = (async () => {
    for (const src of RATE_SOURCES) {
      try {
        const res = src.parse(await fetchJSON(src.url));
        if (!res || !res.usd) continue;
        const usd = {};
        for (const k of Object.keys(res.usd)) { const K = k.toUpperCase(); if (/^[A-Z]{3}$/.test(K) && +res.usd[k] > 0) usd[K] = +res.usd[k]; }
        if (!usd.EGP || !usd.EUR) continue;
        usd.USD = 1;
        S.settings.rates = { at: Date.now(), date: String(res.date || ''), src: src.name, usd };
        write();
        return S.settings.rates;
      } catch (e) { /* try the next source */ }
    }
    throw new Error('offline');
  })().finally(() => { rateJob = null; });
  return rateJob;
}
// how many `to` for 1 `from`; null when unknown
function getRate(from, to) {
  if (from === to) return { rate: 1, kind: 'same' };
  const m = S.settings.manualRates;
  if (m[from + '>' + to]) return { rate: m[from + '>' + to], kind: 'manual' };
  if (m[to + '>' + from]) return { rate: 1 / m[to + '>' + from], kind: 'manual' };
  const t = S.settings.rates;
  if (t && t.usd[from] && t.usd[to]) return { rate: t.usd[to] / t.usd[from], kind: 'auto', at: t.at };
  return null;
}
