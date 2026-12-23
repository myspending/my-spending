/* ---------------- data ----------------
 * S = {
 *   v: 2, createdAt,
 *   categories: [{ id, name, icon, color (index into PAL), hidden }],   order = order shown
 *   periods: [{ id, name, start, end|null, currency, imp?, items: [
 *       { id, amt (cents, in the period currency), cat, note, ts (date, noon), c (created ms),
 *         oc? (original currency), oa? (original cents), rate? (period currency per 1 original), imp?,
 *         fx? (its value in USD and IQD when it was saved, see fxFor) } ] }],
 *   ledger: { books, entries }        see 11-ledger.js
 *   don: { periods: [...] }           My Donation: the same shape as the periods above, but items have no category
 *   lim: { cards, outs, rules }       My Card Limit: bank cards, withdrawals and the bank's limits, see 13-limit.js
 *   settings: { ...see defSettings() },
 *   sync: { del: { type: { id: when it was deleted } }, orderU, setU }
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
  hiddenLooks: [], ledgerOpen: 'behind', ledgerLook: 'wallet', ledgerColor: 'black', cardRate: 1560, iqdMine: 0, iqd: null, personCard: 'card', swapAnim: 'rise', donColor: 'emerald', limColor: 'sapphire',
  catSort: 'use', iconFix: true,      // data from before 2.5.1 has no iconFix: see fixIcons
  gh: { owner: '', repo: 'my-spending-backup', path: 'my-spending-backup.json', auto: true, lastAt: null, lastError: '' },
  imports: []
});
// what can be deleted on one device and must stay deleted on the others: item, period, category, ledger book, ledger entry, donation period, gift,
// bank card, withdrawal
const SYNC_TYPES = ['i', 'p', 'c', 'b', 'e', 'd', 'g', 'k', 'w'];
const blankDel = () => { const o = {}; for (const t of SYNC_TYPES) o[t] = {}; return o; };
const blankSync = () => ({ del: blankDel(), orderU: 0, setU: 0 });
// My Card Limit (13-limit.js): what the bank allows for one card, from the bank's message
const limRules0 = () => ({ n: [[2, 4], [3, 12], [5, 24], [7, 72]], week: 500000, month: 2000000, wk: 'roll', mo: 'cal', amt: 400000, cur: 'EGP', f: 1 });
const blankLim = () => ({ cards: [], outs: [], rules: limRules0() });
const blank = () => ({ v: 2, createdAt: Date.now(), categories: DEF_CATS.map(c => Object.assign({ hidden: false }, c)), periods: [], ledger: { books: [], entries: [] }, don: { periods: [] }, lim: blankLim(), settings: defSettings(), sync: blankSync() });
const okCode = c => typeof c === 'string' && /^[A-Z]{3}$/.test(c);

/* ---------------- checking data that comes in ----------------
 * Everything that is loaded (from this device, a backup file, GitHub or Undo) goes through normalize(): only known fields
 * are kept and each one is checked, because names, notes and ids end up in the page. */
const T_MIN = Date.UTC(1900, 0, 1), T_MAX = Date.UTC(2100, 0, 1), MAX_AMT = 1e15;
const okDate = v => clamp(+v, T_MIN, T_MAX);                                      // a date that must be there
const okWhen = v => { const n = num(v); return n > 0 ? Math.min(n, T_MAX) : 0; };  // a time that can be missing (0)
// change times (u and deletions) are only compared with each other, never shown. A nonsense one from a broken file must
// still leave room for later ones.
const okStamp = v => { const n = Math.round(num(v)); return n > 0 ? (n > 9e15 ? 8e15 : n) : 0; };
const okAmt = v => { const n = Math.round(+v); return n > 0 ? Math.min(n, MAX_AMT) : 0; };
const okVal = v => { const n = num(v); return n > 0 ? Math.min(n, MAX_AMT) : 0; };
const okText = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').slice(0, max);
// ids are written into the page and used as keys: only letters, digits, _ and -. Anything else becomes a plain id made
// from it (the same one on every device, so things that point to each other still do).
function safeId(v) {
  const s = String(v);
  if (/^[\w-]{1,60}$/.test(s) && !(s in {})) return s;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return 'x' + h.toString(36) + s.length.toString(36);
}

function normCats(list) {
  const out = [], seen = new Set();
  for (const c of Array.isArray(list) ? list : []) {
    if (!c || typeof c.id !== 'string' || !c.id) continue;
    const id = safeId(c.id), name = okText(c.name, 200).trim().slice(0, 30);
    if (!name || seen.has(id)) continue;
    seen.add(id);
    const nc = { id, name, icon: typeof c.icon === 'string' && has(P, c.icon) ? c.icon : 'tag', color: clamp(Math.round(num(c.color)), 0, PAL.length - 1), hidden: !!c.hidden && id !== 'other' };
    if (okStamp(c.u)) nc.u = okStamp(c.u);
    out.push(nc);
  }
  if (!out.length) return DEF_CATS.map(c => Object.assign({ hidden: false }, c));
  if (!seen.has('other')) out.push(Object.assign({ hidden: false }, DEF_CATS[DEF_CATS.length - 1]));
  return out;
}
const GH_OWNER = /^[A-Za-z0-9][\w-]{0,59}$/;
const okRepo = r => typeof r === 'string' && /^[\w.-]{1,100}$/.test(r) && !/^\.+$/.test(r);
function normSettings(st) {
  const d = defSettings();
  st = st || {};
  d.lastBackupAt = okWhen(st.lastBackupAt) || null;
  d.snoozeUntil = okWhen(st.snoozeUntil);
  d.changedAt = okWhen(st.changedAt);
  if (CARD_COLORS.some(c => c[0] === st.cardColor)) d.cardColor = st.cardColor;
  if (LOOKS.some(l => l[0] === st.look)) d.look = st.look;
  if (st.catSort === 'mine') d.catSort = 'mine';
  d.iconFix = !!st.iconFix;
  if (Array.isArray(st.hiddenLooks)) d.hiddenLooks = st.hiddenLooks.filter(k => k !== 'classic' && LOOKS.some(l => l[0] === k));
  if (st.ledgerOpen === 'swipe') d.ledgerOpen = 'swipe';
  if (['notebook', 'balance', 'tiles'].includes(st.ledgerLook)) d.ledgerLook = st.ledgerLook;
  if (st.ledgerColor === 'black' || CARD_COLORS.some(c => c[0] === st.ledgerColor)) d.ledgerColor = st.ledgerColor;
  if (st.donColor === 'black' || CARD_COLORS.some(c => c[0] === st.donColor)) d.donColor = st.donColor;
  if (st.limColor === 'black' || CARD_COLORS.some(c => c[0] === st.limColor)) d.limColor = st.limColor;
  if (num(st.cardRate) >= 100 && num(st.cardRate) <= 100000) d.cardRate = +st.cardRate;
  if (num(st.iqdMine) >= 100 && num(st.iqdMine) <= 100000) d.iqdMine = +st.iqdMine;
  if (['table', 'big'].includes(st.personCard)) d.personCard = st.personCard;
  if (['slide', 'flip', 'fade', 'off'].includes(st.swapAnim)) d.swapAnim = st.swapAnim;
  if (st.iqd && okVal(st.iqd.mid)) d.iqd = { mid: okVal(st.iqd.mid), buy: okVal(st.iqd.buy), sell: okVal(st.iqd.sell), pub: okWhen(st.iqd.pub), off: okVal(st.iqd.off), at: okWhen(st.iqd.at), src: okText(st.iqd.src, 40) };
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
    for (const k of Object.keys(st.rates.usd)) if (okCode(k) && okVal(st.rates.usd[k])) usd[k] = okVal(st.rates.usd[k]);
    if (usd.USD) d.rates = { at: okWhen(st.rates.at), date: okText(st.rates.date, 24), src: okText(st.rates.src, 40), usd };
  }
  if (st.manualRates && typeof st.manualRates === 'object') {
    for (const k of Object.keys(st.manualRates)) if (/^[A-Z]{3}>[A-Z]{3}$/.test(k) && okVal(st.manualRates[k])) d.manualRates[k] = okVal(st.manualRates[k]);
  }
  if (st.gh && typeof st.gh === 'object') {
    const g = st.gh;
    // these make up the address the token is sent to: plain names only, never a path
    if (GH_OWNER.test(g.owner || '')) d.gh.owner = g.owner;
    if (okRepo(g.repo)) d.gh.repo = g.repo;
    if (/^[\w-][\w.-]{0,80}\.json$/.test(g.path || '')) d.gh.path = g.path;
    d.gh.auto = g.auto !== false;
    d.gh.lastAt = okWhen(g.lastAt) || null;
    d.gh.lastError = okText(g.lastError, 200);
  }
  if (Array.isArray(st.imports)) d.imports = st.imports.filter(x => x && x.id).slice(-10).map(x => ({ id: safeId(x.id), at: okWhen(x.at), file: okText(x.file, 120), count: num(x.count), periods: num(x.periods), cats: Array.isArray(x.cats) ? x.cats.slice(0, 300).map(safeId) : [], startWas: okWhen(x.startWas) || null, startPid: x.startPid ? safeId(x.startPid) : null }));
  return d;
}
// a list of periods with their items (catIds: the categories an expense can have; donations have none)
function normPeriods(list, mainCurrency, catIds) {
  const out = [], pIds = new Set(), iIds = new Set();
  for (const p of Array.isArray(list) ? list : []) {
    if (!p || p.start == null || !Number.isFinite(+p.start)) continue;
    const np = {
      id: p.id ? safeId(p.id) : uid(), name: okText(p.name, 60), start: okDate(p.start),
      end: p.end == null || !Number.isFinite(+p.end) ? null : okDate(p.end),
      currency: okCode(p.currency) ? p.currency : mainCurrency, items: []
    };
    if (np.end != null && np.end < np.start) np.end = np.start;
    if (p.imp) np.imp = safeId(p.imp);
    if (okStamp(p.u)) np.u = okStamp(p.u);
    if (Array.isArray(p.gaps)) {
      const g = p.gaps.filter(x => Array.isArray(x) && Number.isFinite(+x[0]) && Number.isFinite(+x[1]) && +x[0] <= +x[1]).map(x => [okDate(x[0]), okDate(x[1])]).slice(0, 200);
      if (g.length) np.gaps = g;
    }
    if (pIds.has(np.id)) np.id = uid();
    pIds.add(np.id);
    for (const it of Array.isArray(p.items) ? p.items : []) {
      if (!it || it.ts == null || !Number.isFinite(+it.ts)) continue;
      const amt = okAmt(it.amt), ts = okDate(it.ts);
      if (!amt) continue;
      let id = it.id ? safeId(it.id) : uid();
      if (iIds.has(id)) id = uid();
      iIds.add(id);
      const ni = { id, amt };
      if (catIds) { const c = it.cat == null ? '' : safeId(it.cat); ni.cat = catIds.has(c) ? c : 'other'; }
      ni.note = okText(it.note, 120); ni.ts = ts; ni.c = okWhen(it.c) || ts;
      if (okCode(it.oc) && it.oc !== np.currency && okAmt(it.oa) && okVal(it.rate)) { ni.oc = it.oc; ni.oa = okAmt(it.oa); ni.rate = okVal(it.rate); }
      if (it.imp) ni.imp = safeId(it.imp);
      const f = it.fx;
      if (f && (f.m === 'cash' || f.m === 'card') && okCode(f.c) && okVal(f.usd) && okVal(f.iqd) && okVal(f.ru))
        ni.fx = { m: f.m, c: f.c, ru: okVal(f.ru), mq: okVal(f.mq), cq: okVal(f.cq), usd: okVal(f.usd), iqd: okVal(f.iqd) };
      else if (!catIds && it.pm === 'card') ni.pm = 'card';       // a donation still waiting for its values (see donFill)
      ni.u = okStamp(it.u) || ni.c;
      np.items.push(ni);
    }
    out.push(np);
  }
  // exactly one period is open: the current one
  out.sort((a, b) => a.start - b.start);
  const open = out.filter(p => p.end == null);
  for (const p of open.slice(0, -1)) p.end = p.items.reduce((m, i) => Math.max(m, i.ts), p.start);
  if (out.length && !open.length) {
    const last = out[out.length - 1];
    out.push({ id: uid(), name: '', start: sod(Math.max(Date.now(), last.end)), end: null, currency: last.currency, items: [] });
  }
  return out;
}
function normalize(raw) {
  const s = raw && raw.data && Array.isArray(raw.data.periods) ? raw.data : raw;
  if (!s || !Array.isArray(s.periods)) throw new Error('not-a-backup');
  const out = blank();
  out.createdAt = okWhen(s.createdAt) || Date.now();
  out.categories = normCats(s.categories);
  out.settings = normSettings(s.settings);
  out.ledger = normLedger(s.ledger);
  const mc = out.settings.mainCurrency;
  out.periods = normPeriods(s.periods, mc, new Set(out.categories.map(c => c.id)));
  out.don = { periods: normPeriods(s.don && s.don.periods, mc, null) };
  out.lim = normLimit(s.lim);
  out.sync = blankSync();
  const sy = s.sync && typeof s.sync === 'object' ? s.sync : {};
  for (const t of SYNC_TYPES) {
    const src = sy.del && sy.del[t] && typeof sy.del[t] === 'object' ? sy.del[t] : {};
    for (const id of Object.keys(src)) if (okStamp(src[id])) out.sync.del[t][safeId(id)] = okStamp(src[id]);
  }
  out.sync.orderU = okStamp(sy.orderU); out.sync.setU = okStamp(sy.setU);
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
    if (!b || typeof b.id !== 'string' || !b.id) continue;
    const id = safeId(b.id), name = okText(b.name, 200).trim().slice(0, 40);
    if (!name || bIds.has(id)) continue;
    bIds.add(id);
    const nb = { id, name, col: clamp(Math.round(num(b.col)), 0, PAL.length - 1), c: okWhen(b.c) || Date.now() };
    if (okStamp(b.u)) nb.u = okStamp(b.u);
    if (okWhen(b.end)) nb.end = okWhen(b.end);
    out.books.push(nb);
  }
  for (const e of Array.isArray(g.entries) ? g.entries : []) {
    if (!e || typeof e.id !== 'string' || !e.id || e.ts == null || !Number.isFinite(+e.ts)) continue;
    const id = safeId(e.id), b = safeId(e.b), amt = okAmt(e.amt), ts = okDate(e.ts);
    if (eIds.has(id) || !bIds.has(b) || !amt || !okCode(e.cur)) continue;
    eIds.add(id);
    const ne = { id, b, dir: e.dir === 'in' ? 'in' : 'out', amt, cur: e.cur, note: okText(e.note, 120), ts, c: okWhen(e.c) || ts };
    const paid = okAmt(e.paid);
    if (paid > 0) ne.paid = Math.min(paid, amt);
    if (ne.paid >= amt) ne.pd = okWhen(e.pd) || ts;
    if (okStamp(e.u)) ne.u = okStamp(e.u);
    out.entries.push(ne);
  }
  return out;
}
// My Card Limit: the bank cards, what was withdrawn with each, and the bank's limits
const okIqd = v => { const n = Math.round(num(v)); return n > 0 ? Math.min(n, 1e12) : 0; };
function normLimit(src) {
  const g = src && typeof src === 'object' ? src : {}, out = blankLim(), kIds = new Set(), wIds = new Set();
  for (const k of Array.isArray(g.cards) ? g.cards : []) {
    if (!k || typeof k.id !== 'string' || !k.id) continue;
    const id = safeId(k.id), name = okText(k.name, 200).trim().slice(0, 30);
    if (!name || kIds.has(id)) continue;
    kIds.add(id);
    const nk = { id, name, col: clamp(Math.round(num(k.col)), 0, PAL.length - 1), c: okWhen(k.c) || Date.now() };
    if (okStamp(k.u)) nk.u = okStamp(k.u);
    if (k.pre && okWhen(k.pre.ts) && okIqd(k.pre.iqd)) nk.pre = { ts: okWhen(k.pre.ts), iqd: okIqd(k.pre.iqd) };
    out.cards.push(nk);
  }
  for (const w of Array.isArray(g.outs) ? g.outs : []) {
    if (!w || typeof w.id !== 'string' || !w.id || !okWhen(w.ts)) continue;
    const id = safeId(w.id), k = safeId(w.k), amt = okAmt(w.amt);
    if (wIds.has(id) || !kIds.has(k) || !amt || !okCode(w.cur)) continue;
    wIds.add(id);
    const nw = { id, k, amt, cur: w.cur, iqd: okIqd(w.iqd), ts: okWhen(w.ts), c: okWhen(w.c) || okWhen(w.ts) };
    if (w.x && nw.iqd) nw.x = 1;
    if (okStamp(w.u)) nw.u = okStamp(w.u);
    out.outs.push(nw);
  }
  const r = g.rules && typeof g.rules === 'object' ? g.rules : {}, d = out.rules;
  if (Array.isArray(r.n)) {
    const by = new Map();      // one limit for each length of time
    for (const x of r.n.slice(0, 40)) if (Array.isArray(x) && num(x[0]) >= 1 && num(x[1]) >= 1) by.set(clamp(Math.round(num(x[1])), 1, 1440), clamp(Math.round(num(x[0])), 1, 99));
    d.n = Array.from(by, ([h, n]) => [n, h]).sort((a, b) => a[1] - b[1]).slice(0, 8);
  }
  if (r.week != null) d.week = okIqd(r.week);
  if (r.month != null) d.month = okIqd(r.month);
  if (Number.isInteger(r.wk) && r.wk >= 0 && r.wk <= 6) d.wk = r.wk;
  if (r.mo === 'roll') d.mo = 'roll';
  if (okAmt(r.amt) && okCode(r.cur)) { d.amt = okAmt(r.amt); d.cur = r.cur; }
  if (num(r.f) >= .7 && num(r.f) <= 1.4) d.f = Math.round(num(r.f) * 1e4) / 1e4;
  if (okStamp(r.u)) d.u = okStamp(r.u);
  return out;
}
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { storageOK = false; }
  lastRaw = raw;
  if (!raw) return blank();
  try { return normalize(JSON.parse(raw)); }
  catch (e) {
    try { localStorage.setItem(KEY + '.unreadable.' + Date.now(), raw); } catch (e2) { /* ignore */ }
    return blank();
  }
}
let saveBad = false;   // the last save didn't work: until one does, every message at the bottom of the screen says so (see toast)
// Safari counts 2 bytes for every letter once a text has one that isn't Latin, so a single Arabic note would halve the room
// for the data (5 MB). Written as \uXXXX they keep it whole, and JSON.parse reads them back as they were.
const packed = o => JSON.stringify(o).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
let lastRaw = null;    // what the storage held when this copy of the app last read or wrote it
// alone: put this data in place whatever another open tab saved (after Erase or Replace)
function write(alone = false) {
  try {
    const raw = localStorage.getItem(KEY);
    if (!alone && raw !== null && raw !== lastRaw) joinTab(raw);
    const text = packed(S);
    localStorage.setItem(KEY, text);
    lastRaw = text; saveBad = false;
    return true;
  }
  catch (e) {
    const first = !saveBad;
    saveBad = true;
    if (first) toast('');
    return false;
  }
}
// another open tab saved something this one had not seen: keep both
function joinTab(raw) {
  let n;
  try { n = normalize(JSON.parse(raw)); } catch (e) { return; }
  if (!n.periods.length || !S.periods.length) return;
  S = mergeStates(S, n);
  shadow = signatures(S);
}
// call after every change the user makes: saves, and schedules the GitHub copy
/* ---------------- change tracking (for sync between devices) ---------------- */
const SHARED_SETTINGS = ['cardColor', 'mainCurrency', 'favorites', 'manualRates', 'cardRate', 'iqdMine'];
const sigItem = (it, pid) => JSON.stringify([pid, it.amt, it.cat, it.note, it.ts, it.oc || '', it.oa || 0, it.rate || 0, it.fx ? [it.fx.m, it.fx.usd, it.fx.iqd] : 0]);
const sigPeriod = p => JSON.stringify([p.name, p.start, p.end, p.currency, p.gaps || null]);
const sigCat = c => JSON.stringify([c.name, c.icon, c.color, c.hidden]);
const sigShared = st => JSON.stringify(SHARED_SETTINGS.map(k => st.settings[k]));
const sigRules = r => JSON.stringify([r.n, r.week, r.month, r.wk, r.mo, r.amt, r.cur, r.f]);
function signatures(st) {
  const m = new Map();
  for (const p of st.periods) { m.set('p:' + p.id, sigPeriod(p)); for (const it of p.items) m.set('i:' + it.id, sigItem(it, p.id)); }
  for (const c of st.categories) m.set('c:' + c.id, sigCat(c));
  const lg = st.ledger || { books: [], entries: [] };
  for (const b of lg.books) m.set('b:' + b.id, JSON.stringify([b.name, b.col, b.end || 0]));
  for (const e of lg.entries) m.set('e:' + e.id, JSON.stringify([e.b, e.dir, e.amt, e.cur, e.note, e.ts, e.paid || 0, e.pd || 0]));
  for (const p of (st.don ? st.don.periods : [])) { m.set('d:' + p.id, sigPeriod(p)); for (const it of p.items) m.set('g:' + it.id, sigItem(it, p.id)); }
  const lm = st.lim || blankLim();
  for (const k of lm.cards) m.set('k:' + k.id, JSON.stringify([k.name, k.col, k.pre || 0]));
  for (const w of lm.outs) m.set('w:' + w.id, JSON.stringify([w.k, w.amt, w.cur, w.iqd, w.ts, w.x || 0]));
  m.set('rules', sigRules(lm.rules));
  m.set('order', st.categories.map(c => c.id).join(','));
  m.set('set', sigShared(st));
  return m;
}
let shadow = null;   // what the data looked like after the last save or sync
// the time to write on a change: now, but always later than every change this data has seen. So a device whose clock is
// (or was) wrong cannot make its old changes win over newer ones.
let topStamp = 0;
function nextStamp(...states) {
  const see = v => { if (v > topStamp) topStamp = v; };
  for (const st of states) {
    for (const list of [st.periods, st.don ? st.don.periods : []]) for (const p of list) { see(p.u); for (const it of p.items) see(it.u); }
    for (const c of st.categories) see(c.u);
    if (st.ledger) { for (const b of st.ledger.books) see(b.u); for (const e of st.ledger.entries) see(e.u); }
    if (st.lim) { for (const k of st.lim.cards) see(k.u); for (const w of st.lim.outs) see(w.u); see(st.lim.rules.u); }
    if (st.sync) { see(st.sync.orderU); see(st.sync.setU); for (const t of SYNC_TYPES) for (const id of Object.keys(st.sync.del[t] || {})) see(st.sync.del[t][id]); }
  }
  return topStamp = Math.max(Date.now(), topStamp + 1);
}
function stampChanges() {
  const now = nextStamp(S), next = signatures(S), sy = S.sync || (S.sync = blankSync());
  if (shadow) {
    for (const p of S.periods) {
      if (shadow.get('p:' + p.id) !== next.get('p:' + p.id)) p.u = now;
      for (const it of p.items) if (shadow.get('i:' + it.id) !== next.get('i:' + it.id)) it.u = now;
    }
    for (const c of S.categories) if (shadow.get('c:' + c.id) !== next.get('c:' + c.id)) c.u = now;
    const lg = S.ledger || { books: [], entries: [] };
    for (const b of lg.books) if (shadow.get('b:' + b.id) !== next.get('b:' + b.id)) b.u = now;
    for (const e of lg.entries) if (shadow.get('e:' + e.id) !== next.get('e:' + e.id)) e.u = now;
    for (const p of (S.don ? S.don.periods : [])) {
      if (shadow.get('d:' + p.id) !== next.get('d:' + p.id)) p.u = now;
      for (const it of p.items) if (shadow.get('g:' + it.id) !== next.get('g:' + it.id)) it.u = now;
    }
    for (const k of S.lim.cards) if (shadow.get('k:' + k.id) !== next.get('k:' + k.id)) k.u = now;
    for (const w of S.lim.outs) if (shadow.get('w:' + w.id) !== next.get('w:' + w.id)) w.u = now;
    if (shadow.get('rules') !== next.get('rules')) S.lim.rules.u = now;
    if (shadow.get('order') !== next.get('order')) sy.orderU = now;
    if (shadow.get('set') !== next.get('set')) sy.setU = now;
    for (const k of shadow.keys()) {
      const t = k[0];
      if (SYNC_TYPES.includes(t) && k[1] === ':' && !next.has(k)) (sy.del[t] || (sy.del[t] = {}))[k.slice(2)] = now;
    }
  }
  // something that is back (e.g. after Undo) is no longer deleted
  for (const k of next.keys()) { const t = k[0]; if (SYNC_TYPES.includes(t) && k[1] === ':' && sy.del[t]) delete sy.del[t][k.slice(2)]; }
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
// spending periods and donation periods work the same way: these find the right list for either kind
const DON = () => S.don || (S.don = { periods: [] });
const isDon = p => !!p && DON().periods.includes(p);
const periodsOf = p => (isDon(p) ? DON().periods : S.periods);
const openOf = list => list.find(p => p.end == null);
const byId = id => S.periods.find(p => p.id === id) || DON().periods.find(p => p.id === id);
const savedList = () => S.periods.filter(p => p.end != null).sort((a, b) => b.start - a.start);
const countItems = st => st.periods.reduce((n, p) => n + p.items.length, 0);
const countGifts = st => (st.don ? st.don.periods : []).reduce((n, p) => n + p.items.length, 0);
const countDebts = st => (st.ledger ? st.ledger.entries.length : 0);
const countOuts = st => (st.lim ? st.lim.outs.length : 0);
const countAll = st => countItems(st) + countGifts(st) + countDebts(st) + countOuts(st) + (st.lim ? st.lim.cards.length : 0);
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
/* ---------------- which categories come first when you add an expense ----------------
 * "use": the ones used most in the last 2 months first, at most CAT_MAX. The others (not used for 2 months, or kept there by
 *        hand) wait under More and come back by themselves when they are used.
 * "mine": the order from Settings › Categories. Only the ones kept there by hand are under More. */
const CAT_DAYS = 60, CAT_MAX = 11, CAT_FEW = 12;
function catUse() {
  const n = new Map(), last = new Map(), ever = new Set(), today = sod(Date.now());
  let ref = 0, total = 0;
  for (const p of S.periods) for (const it of p.items) { ever.add(it.cat); if (it.ts > ref) ref = it.ts; }
  // counted back from the last expense, so nothing changes while the app is not used
  const from = Math.min(sod(ref), today) - CAT_DAYS * DAY;
  for (const p of S.periods) for (const it of p.items) {
    if (it.ts < from) continue;
    total++;
    n.set(it.cat, (n.get(it.cat) || 0) + 1);
    if (it.ts > (last.get(it.cat) || 0)) last.set(it.cat, it.ts);
  }
  return { n, last, ever, total };
}
// keep: a category that must be in the first list, because it is chosen now
function catLists(keep) {
  const u = catUse(), all = S.categories, open = all.filter(c => !c.hidden);
  const byUse = (a, b) => (u.n.get(b.id) || 0) - (u.n.get(a.id) || 0) || (u.last.get(b.id) || 0) - (u.last.get(a.id) || 0);
  let main, max = Infinity;
  if (S.settings.catSort === 'mine') main = open;
  else {
    const sorted = open.slice().sort(byUse);       // the same use: the own order decides
    if (u.total < CAT_FEW) main = sorted;          // too early to tell what is used
    else {
      const fresh = sorted.filter(c => !u.ever.has(c.id) && (c.u || 0) > Date.now() - 7 * DAY);      // just made
      max = CAT_MAX;
      main = sorted.filter(c => u.n.has(c.id)).slice(0, Math.max(0, max - fresh.length)).concat(fresh.slice(0, max));
    }
  }
  const k = keep && !main.some(c => c.id === keep) && all.find(c => c.id === keep);
  if (k) main = main.slice(0, max - 1).concat(k);
  return { main, rest: all.filter(c => !main.includes(c)).sort(byUse), use: u };
}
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
    const r = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl ? ctl.signal : undefined });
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
        S.settings.rates = { at: Date.now(), date: okText(res.date, 24), src: src.name, usd };
        write();
        if (iqdMine() || iqdMarket()) donFill();       // else it waits for the dinar's market rate, see refreshIqd
        limFill();
        return S.settings.rates;
      } catch (e) { /* try the next source */ }
    }
    throw new Error('offline');
  })().finally(() => { rateJob = null; });
  return rateJob;
}
// the automatic rate: how many `to` for 1 `from`; null when unknown.
// The dinar always goes through the dollar, at your own rate or the market rate (IQWealth), never at the official one.
function autoRate(from, to) {
  const t = S.settings.rates, q = iqdMine() || iqdMarket();
  if (q && (from === 'IQD') !== (to === 'IQD')) {
    const other = from === 'IQD' ? to : from, per = other === 'USD' ? 1 : t && t.usd[other];   // of the other currency for 1 USD
    if (per) return { rate: from === 'IQD' ? per / q : q / per, kind: 'auto', via: iqdMine() ? 'your' : 'the market', at: t ? t.at : 0 };
  }
  if (t && t.usd[from] && t.usd[to]) return { rate: t.usd[to] / t.usd[from], kind: 'auto', at: t.at };
  return null;
}
// the rate to use: one you typed yourself, else the automatic one
function getRate(from, to) {
  if (from === to) return { rate: 1, kind: 'same' };
  const m = S.settings.manualRates;
  if (m[from + '>' + to]) return { rate: m[from + '>' + to], kind: 'manual' };
  if (m[to + '>' + from]) return { rate: 1 / m[to + '>' + from], kind: 'manual' };
  return autoRate(from, to);
}
// where an automatic rate comes from, in words
const autoText = r => (r.via ? `Through USD at ${r.via} dinar rate` : `Online rate${S.settings.rates && S.settings.rates.date ? ` of ${esc(S.settings.rates.date)}` : ''}`);
