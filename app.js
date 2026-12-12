/*! My Spending 1.0.0 \u2014 personal expense tracker. All data stays on this device. */
(() => {
'use strict';

const VERSION = '1.0.0';
const KEY = 'myspending.data.v1';
const UIKEY = 'myspending.ui.v1';
const DAY = 864e5;
const FAV = ['EGP', 'USD', 'IQD'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* ---------------- icons (Lucide-style strokes) ---------------- */
const P = {
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  sliders: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  pdf: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/>',
  flag: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.33 2q2 0 3.07-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.53"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  backspace: '<path d="M10 5a2 2 0 0 0-1.34.52l-6.33 5.74a1 1 0 0 0 0 1.48l6.33 5.74A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/><path d="m12 9 6 6"/><path d="m18 9-6 6"/>',
  up: '<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
  down: '<path d="M16 17h6v-6"/><path d="m22 17-8.5-8.5-5 5L2 7"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  pencil: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  restore: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
  table: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
  play: '<path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0"/><path d="m10 8 6 4-6 4z"/>'
};
const svg = (paths, size = 20, sw = 2, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ic = (name, size, sw, cls) => svg(P[name], size, sw, cls);
const chev = () => ic('right', 18, 2, 'chev');

/* ---------------- categories ---------------- */
const CATS = [
  { id: 'fuel', name: 'Fuel', tint: '#FFEDD5', ink: '#C2410C', bar: '#F97316', light: '#FB923C', soft: '#FFF7ED',
    icon: '<path d="M3 22h12"/><path d="M4 9h10"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5"/>' },
  { id: 'groceries', name: 'Groceries', tint: '#CCFBF1', ink: '#0F766E', bar: '#14B8A6', light: '#2DD4BF', soft: '#F0FDFA',
    icon: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>' },
  { id: 'restaurants', name: 'Restaurants', tint: '#FEF3C7', ink: '#B45309', bar: '#F59E0B', light: '#FBBF24', soft: '#FFFBEB',
    icon: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>' },
  { id: 'coffee', name: 'Coffee', tint: '#F3E8DF', ink: '#7C4A2D', bar: '#8D5A3B', light: '#C08A63', soft: '#FBF6F2',
    icon: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M6 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>' },
  { id: 'transport', name: 'Transport', tint: '#DBEAFE', ink: '#1D4ED8', bar: '#3B82F6', light: '#60A5FA', soft: '#EFF6FF',
    icon: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>' },
  { id: 'shopping', name: 'Shopping', tint: '#FCE7F3', ink: '#BE185D', bar: '#EC4899', light: '#F472B6', soft: '#FDF2F8',
    icon: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>' },
  { id: 'bills', name: 'Bills', tint: '#E0E7FF', ink: '#4338CA', bar: '#6366F1', light: '#818CF8', soft: '#EEF2FF',
    icon: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>' },
  { id: 'health', name: 'Health', tint: '#FFE4E6', ink: '#BE123C', bar: '#E11D48', light: '#FB7185', soft: '#FFF1F2',
    icon: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>' },
  { id: 'leisure', name: 'Leisure', tint: '#F3E8FF', ink: '#7E22CE', bar: '#A855F7', light: '#C084FC', soft: '#FAF5FF',
    icon: '<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>' },
  { id: 'education', name: 'Education', tint: '#DCFCE7', ink: '#15803D', bar: '#16A34A', light: '#4ADE80', soft: '#F0FDF4',
    icon: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>' },
  { id: 'home', name: 'Home', tint: '#E2E8F0', ink: '#475569', bar: '#64748B', light: '#94A3B8', soft: '#F8FAFC',
    icon: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>' },
  { id: 'other', name: 'Other', tint: '#F4F4F5', ink: '#52525B', bar: '#71717A', light: '#A1A1AA', soft: '#FAFAFA',
    icon: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 8.7 5 8.7-5"/>' }
];
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
const cic = (cat, size = 20) => `<span class="cic" style="background:${cat.tint};color:${cat.ink}">${svg(cat.icon, size)}</span>`;

/* ---------------- small helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => (Number.isFinite(+v) ? +v : 0);
const plural = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
const sod = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const addDays = (ts, n) => { const d = new Date(ts); d.setDate(d.getDate() + n); return d.getTime(); };
const daysIncl = (a, b) => Math.round((sod(b) - sod(a)) / DAY) + 1;
const dateKey = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const timeKey = ts => { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const yearOf = ts => new Date(ts).getFullYear();
function parseDate(s, t) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  let hh = 12, mm = 0;
  const tm = /^(\d{1,2}):(\d{2})/.exec(t || '');
  if (tm) { hh = +tm[1]; mm = +tm[2]; }
  return new Date(+m[1], +m[2] - 1, +m[3], hh, mm).getTime();
}

const DF = {
  md: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }),
  mdy: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  t: new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }),
  wd: new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
  wdy: new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
};
const sp = s => s.replace(/[\u202F\u00A0]/g, ' ');
const fMD = ts => sp(DF.md.format(ts));
const fMDY = ts => sp(DF.mdy.format(ts));
const fT = ts => sp(DF.t.format(ts));
const thisYear = () => new Date().getFullYear();
const fDay = ts => (yearOf(ts) === thisYear() ? fMD(ts) : fMDY(ts));

function rangeLabel(a, b) {
  if (sod(a) === sod(b)) return fMDY(a);
  if (yearOf(a) === yearOf(b)) return `${fMD(a)} \u2013 ${fMDY(b)}`;
  return `${fMDY(a)} \u2013 ${fMDY(b)}`;
}
function autoName(p) {
  const e = p.end == null ? Date.now() : p.end;
  if (sod(p.start) === sod(e)) return fMD(p.start);
  if (yearOf(p.start) === yearOf(e)) return `${fMD(p.start)} \u2013 ${fMD(e)}`;
  return `${fMDY(p.start)} \u2013 ${fMDY(e)}`;
}
const pTitle = p => (p.name && p.name.trim()) || (p.end == null ? 'Current period' : autoName(p));
const iso = s => '\u2068' + s + '\u2069';
const pReportTitle = p => (p.name && p.name.trim()) || autoName(p);
function whenLabel(ts) {
  const t = sod(Date.now()), d = sod(ts);
  if (d === t) return fT(ts);
  if (d === sod(addDays(t, -1))) return 'Yesterday';
  return fDay(ts);
}
function dayLabel(d) {
  const t = sod(Date.now());
  if (d === t) return 'Today';
  if (d === sod(addDays(t, -1))) return 'Yesterday';
  return sp(yearOf(d) === thisYear() ? DF.wd.format(d) : DF.wdy.format(d));
}
function ago(ts) {
  const d = daysIncl(ts, Date.now()) - 1;
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 60) return `${d} days ago`;
  return `on ${fMDY(ts)}`;
}

/* ---------------- money ---------------- */
const zeroCache = {};
function zeroDec(code) {
  if (!(code in zeroCache)) {
    try { zeroCache[code] = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits === 0; }
    catch (e) { zeroCache[code] = false; }
  }
  return zeroCache[code];
}
// cents \u2192 "1,250.50"; opts.avg rounds big averages to whole units, opts.fixed always shows 2 decimals
function money(cents, code, opts = {}) {
  let c = Math.round(cents), d;
  if (zeroDec(code)) { c = Math.round(c / 100) * 100; d = 0; }
  else if (opts.avg && Math.abs(c) >= 10000) { c = Math.round(c / 100) * 100; d = 0; }
  else if (opts.fixed) d = 2;
  else d = c % 100 === 0 ? 0 : 2;
  return (c / 100).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}
function compact(cents, code) {
  const v = Math.abs(cents / 100);
  const trim = s => s.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
  if (v < 1000) return money(cents, code, { avg: true });
  if (v < 1e6) return trim((cents / 1e5).toFixed(v < 1e4 ? 1 : 0)) + 'k';
  return trim((cents / 1e8).toFixed(v < 1e7 ? 2 : 1)) + 'M';
}
function pctStr(a, total) {
  if (!total) return '0%';
  const p = a / total * 100;
  return p > 0 && p < 1 ? '<1%' : Math.round(p) + '%';
}
const sizeCls = s => (s.length > 13 ? 'xl' : s.length > 10 ? 'l' : '');

let DN = null;
try { DN = new Intl.DisplayNames(['en'], { type: 'currency' }); } catch (e) { DN = null; }
const CUR_FALLBACK = { EGP: 'Egyptian Pound', USD: 'US Dollar', IQD: 'Iraqi Dinar', EUR: 'Euro', GBP: 'British Pound', SAR: 'Saudi Riyal', AED: 'UAE Dirham', KWD: 'Kuwaiti Dinar', QAR: 'Qatari Riyal', BHD: 'Bahraini Dinar', OMR: 'Omani Rial', JOD: 'Jordanian Dinar', LBP: 'Lebanese Pound', SYP: 'Syrian Pound', TRY: 'Turkish Lira', MAD: 'Moroccan Dirham', TND: 'Tunisian Dinar', DZD: 'Algerian Dinar', LYD: 'Libyan Dinar', SDG: 'Sudanese Pound', YER: 'Yemeni Rial', INR: 'Indian Rupee', PKR: 'Pakistani Rupee', CNY: 'Chinese Yuan', JPY: 'Japanese Yen', CAD: 'Canadian Dollar', AUD: 'Australian Dollar', CHF: 'Swiss Franc', IRR: 'Iranian Rial', RUB: 'Russian Ruble', MYR: 'Malaysian Ringgit', IDR: 'Indonesian Rupiah' };
function curName(code) {
  let n = null;
  try { n = DN && DN.of(code); } catch (e) { n = null; }
  if (!n || n === code) n = CUR_FALLBACK[code] || code;
  return n;
}
let curListCache = null;
function allCurrencies() {
  if (curListCache) return curListCache;
  let codes = [];
  try { codes = Intl.supportedValuesOf('currency'); } catch (e) { codes = []; }
  if (!codes || codes.length < 20) codes = Object.keys(CUR_FALLBACK);
  const seen = new Set(), out = [];
  for (const c of codes) {
    if (seen.has(c) || !/^[A-Z]{3}$/.test(c)) continue;
    seen.add(c);
    const name = curName(c);
    if (name === c && !FAV.includes(c)) continue;
    out.push({ code: c, name });
  }
  for (const f of FAV) if (!seen.has(f)) out.push({ code: f, name: curName(f) });
  curListCache = out;
  return out;
}

/* ---------------- data ---------------- */
let S = null;          // the whole saved state
let storageOK = true;
const blank = () => ({ v: 1, createdAt: Date.now(), periods: [], settings: { lastBackupAt: null, snoozeUntil: 0, changedAt: 0 } });

function normalize(raw) {
  const s = raw && raw.data && Array.isArray(raw.data.periods) ? raw.data : raw;
  if (!s || !Array.isArray(s.periods)) throw new Error('not-a-backup');
  const out = blank();
  out.createdAt = num(s.createdAt) || Date.now();
  const st = s.settings || {};
  out.settings.lastBackupAt = num(st.lastBackupAt) || null;
  out.settings.snoozeUntil = num(st.snoozeUntil);
  out.settings.changedAt = num(st.changedAt);
  const pIds = new Set(), iIds = new Set();
  for (const p of s.periods) {
    if (!p || !Number.isFinite(+p.start)) continue;
    const np = {
      id: String(p.id || uid()), name: String(p.name || '').slice(0, 60), start: +p.start,
      end: p.end == null ? null : (Number.isFinite(+p.end) ? +p.end : null),
      currency: /^[A-Z]{3}$/.test(p.currency) ? p.currency : 'EGP', items: []
    };
    if (pIds.has(np.id)) np.id = uid();
    pIds.add(np.id);
    for (const it of Array.isArray(p.items) ? p.items : []) {
      if (!it) continue;
      const amt = Math.round(+it.amt), ts = +it.ts;
      if (!(amt > 0) || !Number.isFinite(ts)) continue;
      let id = String(it.id || uid());
      if (iIds.has(id)) id = uid();
      iIds.add(id);
      np.items.push({ id, amt, cat: CAT[it.cat] ? it.cat : 'other', note: String(it.note || '').slice(0, 120), ts });
    }
    out.periods.push(np);
  }
  out.periods.sort((a, b) => a.start - b.start);
  const open = out.periods.filter(p => p.end == null);
  for (const p of open.slice(0, -1)) p.end = Math.max(p.start, ...p.items.map(i => i.ts));
  if (out.periods.length && !out.periods.some(p => p.end == null)) {
    const last = out.periods[out.periods.length - 1];
    out.periods.push({ id: uid(), name: '', start: Math.max(Date.now(), last.end), end: null, currency: last.currency, items: [] });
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
function write() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch (e) { toast('Could not save on this iPhone. Storage may be full \u2014 make a backup now.', { ms: 9000 }); return false; }
}
function persist() { S.settings.changedAt = Date.now(); return write(); }
function askPersistent() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persisted().then(p => { if (!p) return navigator.storage.persist(); }).catch(() => {});
    }
  } catch (e) { /* ignore */ }
}
let uiPrefs = {};
try { uiPrefs = JSON.parse(localStorage.getItem(UIKEY) || '{}') || {}; } catch (e) { uiPrefs = {}; }
const saveUiPrefs = () => { try { localStorage.setItem(UIKEY, JSON.stringify(uiPrefs)); } catch (e) { /* ignore */ } };

const cur = () => S.periods.find(p => p.end == null);
const byId = id => S.periods.find(p => p.id === id);
const savedList = () => S.periods.filter(p => p.end != null).sort((a, b) => b.start - a.start);
const countItems = st => st.periods.reduce((n, p) => n + p.items.length, 0);
function findItem(id) {
  for (const p of S.periods) { const it = p.items.find(i => i.id === id); if (it) return { p, it }; }
  return null;
}
function stats(p, now = Date.now()) {
  const end = p.end == null ? now : p.end;
  const days = Math.max(1, daysIncl(p.start, end));
  let total = 0;
  const m = {};
  for (const it of p.items) { total += it.amt; m[it.cat] = (m[it.cat] || 0) + it.amt; }
  const cats = Object.keys(m).map(id => ({ id, amt: m[id] })).sort((a, b) => b.amt - a.amt);
  return { total, days, avg: total / days, count: p.items.length, cats, end };
}
function sumSince(from, code) {
  let s = 0;
  for (const p of S.periods) if (p.currency === code) for (const it of p.items) if (it.ts >= from) s += it.amt;
  return s;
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
function yearCurrencies(y) {
  const y0 = new Date(y, 0, 1).getTime(), y1 = new Date(y + 1, 0, 1).getTime(), now = Date.now(), set = [];
  for (const p of S.periods) if (p.start < y1 && (p.end == null ? now : p.end) >= y0 && !set.includes(p.currency)) set.push(p.currency);
  return set;
}
function yearStats(y, code) {
  const now = Date.now();
  const y0 = new Date(y, 0, 1).getTime(), y1 = new Date(y + 1, 0, 1).getTime();
  const lastDay = sod(Math.min(y1 - 1, now));
  const ps = S.periods.filter(p => p.currency === code && p.start < y1 && (p.end == null ? now : p.end) >= y0).sort((a, b) => a.start - b.start);
  const iv = ps.map(p => [Math.max(sod(p.start), y0), Math.min(sod(p.end == null ? now : p.end), lastDay)]).filter(r => r[0] <= r[1]).sort((a, b) => a[0] - b[0]);
  let days = 0, ca = null, cb = null;
  for (const [a, b] of iv) {
    if (ca === null) { ca = a; cb = b; }
    else if (a <= addDays(cb, 1)) cb = Math.max(cb, b);
    else { days += daysIncl(ca, cb); ca = a; cb = b; }
  }
  if (ca !== null) days += daysIncl(ca, cb);
  let total = 0, count = 0;
  const m = {}, months = new Array(12).fill(0);
  for (const p of ps) for (const it of p.items) {
    if (it.ts < y0 || it.ts >= y1) continue;
    total += it.amt; count++;
    m[it.cat] = (m[it.cat] || 0) + it.amt;
    months[new Date(it.ts).getMonth()] += it.amt;
  }
  const cats = Object.keys(m).map(id => ({ id, amt: m[id] })).sort((a, b) => b.amt - a.amt);
  const rows = ps.map(p => ({ p, st: stats(p, now) }));
  const done = rows.filter(r => r.p.end != null && r.st.count);
  let hi = null, lo = null;
  if (done.length >= 2) {
    hi = done.reduce((a, b) => (b.st.avg > a.st.avg ? b : a));
    lo = done.reduce((a, b) => (b.st.avg < a.st.avg ? b : a));
  }
  return { y, code, rows, days, total, count, avg: days ? total / days : 0, cats, months, hi, lo };
}
function needsBackup() {
  const st = S.settings, now = Date.now();
  if (now < (st.snoozeUntil || 0)) return false;
  if (countItems(S) < 10) return false;
  if (!st.lastBackupAt) return true;
  return st.changedAt > st.lastBackupAt && now - st.lastBackupAt > 14 * DAY;
}

/* ---------------- UI state ---------------- */
const ui = { tab: 'home', detail: null, year: null, ycur: null, month: null };
let ob = { currency: 'EGP', start: null };
let addState = null;
let pdfFile = null;

const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
const gate = () => isIOS && !standalone && !uiPrefs.browserOk;

/* ---------------- rendering ---------------- */
function render() {
  let html, noTabs = false;
  if (gate()) { html = viewInstall(); noTabs = true; }
  else if (!S.periods.length) { html = viewOnboarding(); noTabs = true; }
  else if (ui.detail && byId(ui.detail.id)) html = viewDetail();
  else {
    ui.detail = null;
    html = ui.tab === 'periods' ? viewPeriods() : ui.tab === 'insights' ? viewInsights() : ui.tab === 'settings' ? viewSettings() : viewHome();
  }
  document.body.classList.toggle('no-tabs', noTabs);
  $('#view').innerHTML = html;
  $$('#tabbar .tab').forEach(b => { if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}

function stackHTML(cats, total, key, rest, max = 5) {
  if (!total) return '';
  const top = cats.slice(0, max);
  const restAmt = total - top.reduce((s, x) => s + x.amt, 0);
  return top.map(x => `<span style="flex:${x.amt};background:${CAT[x.id][key]}"></span>`).join('') +
    (restAmt > 0 ? `<span style="flex:${restAmt};background:${rest}"></span>` : '');
}
function catRow(x, st, code, opt = {}) {
  const cat = CAT[x.id];
  const w = Math.max(2, x.amt / st.cats[0].amt * 100).toFixed(1);
  const cls = 'li' + (opt.tap ? ' tap' : '') + (opt.on ? ' on' : '') + (opt.dim ? ' dim' : '');
  const inner = `${cic(cat)}<span class="li-body"><span class="li-line"><span class="li-name">${cat.name}</span><span class="li-amt">${money(x.amt, code)}</span></span><span class="bar-row"><span class="bar"><span style="width:${w}%;background:${cat.bar}"></span></span><span class="pct">${pctStr(x.amt, st.total)}</span></span></span>`;
  return opt.tap ? `<button class="${cls}" data-act="filter" data-cat="${x.id}">${inner}</button>` : `<div class="${cls}">${inner}</div>`;
}
function itemRow(it, p, mode) {
  const cat = CAT[it.cat];
  const when = mode === 'day' ? fT(it.ts) : whenLabel(it.ts);
  const sub = it.note ? `<bdi>${esc(it.note)}</bdi> \u00B7 ${when}` : when;
  return `<button class="li tap" data-act="edit" data-id="${it.id}">${cic(cat)}<span class="li-body"><span class="li-name">${cat.name}</span><span class="li-sub">${sub}</span></span><span class="li-amt">${money(it.amt, p.currency)}</span></button>`;
}
function backupCard() {
  if (!needsBackup()) return '';
  const lb = S.settings.lastBackupAt;
  return `<section class="sec"><div class="note-card"><span class="note-ic">${ic('shield', 20)}</span><div class="note-body"><b>Back up your expenses</b><p>${lb ? `Last backup ${ago(lb)}.` : 'You haven\u2019t made a backup yet.'} Your data lives only on this iPhone \u2014 save a copy to Files, iCloud Drive or Google Drive.</p><div class="note-actions"><button class="btn-sm" data-act="backup">Back up now</button><button class="btn-sm ghost" data-act="snooze">Later</button></div></div></div></section>`;
}

function viewHome() {
  const p = cur(), st = stats(p), c = p.currency, now = Date.now();
  const today = sumSince(sod(now), c), week = sumSince(sod(addDays(now, -6)), c);
  const total = money(st.total, c);
  let h = `<header class="top">
    <div><p class="eyebrow">Current period \u00B7 Day ${st.days}</p><h1 class="title">Since ${fMDY(p.start)}</h1></div>
    <button class="icon-btn" data-act="pdf" data-id="${p.id}" aria-label="Export PDF report">${ic('pdf', 22, 1.8)}</button>
  </header>
  <section class="hero">
    <div class="hero-top"><span class="hero-label">Total spent this period</span><button class="pill-dark" data-act="end">${ic('flag', 15)}End period</button></div>
    <div class="hero-amt"><span class="n ${sizeCls(total)}">${total}</span><span class="hero-cur">${esc(c)}</span></div>
    <div class="stack${st.total ? '' : ' none'}" aria-hidden="true">${stackHTML(st.cats, st.total, 'light', '#475569')}</div>
    <div class="hero-stats">
      <div><span class="k">Daily average</span><span class="v mint">${money(st.avg, c, { avg: true })} <small>${esc(c)}</small></span></div>
      <div><span class="k">Days</span><span class="v">${st.days}</span></div>
      <div><span class="k">Entries</span><span class="v">${st.count}</span></div>
    </div>
  </section>
  <div class="duo">
    <div class="tile"><span class="k">Today</span><span class="v">${money(today, c)} <small>${esc(c)}</small></span></div>
    <div class="tile"><span class="k">Last 7 days</span><span class="v">${money(week, c)} <small>${esc(c)}</small></span></div>
  </div>
  ${backupCard()}`;
  if (!st.count) {
    h += `<section class="sec"><div class="empty"><div class="empty-ic">${ic('plus', 26, 2.2)}</div><h2>No expenses yet</h2><p>Tap the <b>+</b> button below to log your first one: type the amount, pick a category, save.</p></div></section>`;
  } else {
    const recent = p.items.slice().sort((a, b) => b.ts - a.ts).slice(0, 5);
    h += `<section class="sec"><div class="sec-h"><h2>By category</h2><button class="link" data-act="open" data-id="${p.id}">See all</button></div>
      <div class="list">${st.cats.slice(0, 3).map(x => catRow(x, st, c)).join('')}</div></section>
      <section class="sec"><div class="sec-h"><h2>Recent</h2><button class="link" data-act="open" data-id="${p.id}" data-to="exp">See all</button></div>
      <div class="list">${recent.map(it => itemRow(it, p, 'recent')).join('')}</div></section>`;
  }
  return h;
}

function viewPeriods() {
  const p = cur(), st = stats(p), list = savedList();
  const rows = list.map(x => ({ p: x, st: stats(x) }));
  const maxAvg = Math.max(1, ...rows.map(r => r.st.avg));
  const multiYear = new Set(rows.map(r => yearOf(r.p.end))).size > 1;
  let h = `<header class="top big"><div><h1 class="title-lg">Periods</h1><p class="sub">${list.length ? plural(list.length, 'saved period') : 'No saved periods yet'}</p></div>
    <button class="pill navy" data-act="tab" data-tab="insights">${ic('chart', 16)}Year review</button></header>
  <button class="pcard current" data-act="open" data-id="${p.id}">
    <span class="pc-top"><span class="pc-name">${esc(p.name || 'Current period')}</span><span class="badge">Active</span></span>
    <span class="pc-sub">Since ${fDay(p.start)} \u00B7 Day ${st.days}</span>
    <span class="pc-bottom"><span class="pc-total">${money(st.total, p.currency)} <small>${esc(p.currency)}</small></span><span class="pc-avg">${money(st.avg, p.currency, { avg: true })} <small>/ day</small></span></span>
  </button>`;
  if (!list.length) return h + `<p class="hint">When you end a period, it\u2019s saved here with its totals and a PDF report \u2014 and a new period starts.</p>`;
  let lastY = null;
  if (!multiYear) h += `<h2 class="group-h">Saved</h2><div class="pcards">`;
  for (const r of rows) {
    const y = yearOf(r.p.end);
    if (multiYear && y !== lastY) { h += `${lastY !== null ? '</div>' : ''}<h2 class="group-h">${y}</h2><div class="pcards">`; lastY = y; }
    const title = pTitle(r.p);
    const range = yearOf(r.p.start) === yearOf(r.p.end) ? `${fMD(r.p.start)} \u2013 ${fMD(r.p.end)}` : `${fMDY(r.p.start)} \u2013 ${fMDY(r.p.end)}`;
    const other = r.p.currency !== p.currency ? ` <small>${esc(r.p.currency)}</small>` : '';
    h += `<div class="pcard" data-act="open" data-id="${r.p.id}" role="button" tabindex="0">
      <span class="pc-main"><span class="pc-line"><span class="pc-name"><bdi>${esc(title)}</bdi></span><span class="pc-amt">${money(r.st.total, r.p.currency)}${other}</span></span>
      <span class="pc-sub">${r.p.name ? (sod(r.p.start) === sod(r.p.end) ? fDay(r.p.start) : range) + ' \u00B7 ' : ''}${plural(r.st.days, 'day')}</span>
      <span class="bar-row"><span class="bar"><span style="width:${Math.max(2, r.st.avg / maxAvg * 100).toFixed(1)}%;background:var(--navy)"></span></span><span class="pc-day">${money(r.st.avg, r.p.currency, { avg: true })} / day</span></span></span>
      <button class="icon-btn soft" data-act="pdf" data-id="${r.p.id}" aria-label="Export PDF for ${esc(title)}">${ic('pdf', 20, 1.8)}</button>
    </div>`;
  }
  return h + '</div>';
}

function viewDetail() {
  const p = byId(ui.detail.id), st = stats(p), c = p.currency, isCur = p.end == null;
  const f = ui.detail.cat || '';
  const items = p.items.filter(it => !f || it.cat === f).sort((a, b) => b.ts - a.ts);
  const top = st.cats[0];
  const groups = [];
  let g = null;
  for (const it of items) {
    const k = sod(it.ts);
    if (!g || g.k !== k) { g = { k, items: [], total: 0 }; groups.push(g); }
    g.items.push(it); g.total += it.amt;
  }
  const backTo = ui.detail.from === 'home' ? 'Home' : ui.detail.from === 'insights' ? 'Insights' : ui.detail.from === 'settings' ? 'Settings' : 'Periods';
  const reopenable = canReopen(p);
  return `<div class="navbar"><button class="back" data-act="back">${ic('left', 24)}${backTo}</button></div>
  <header class="dhead"><div class="dtitle"><h1><bdi>${esc(pTitle(p))}</bdi></h1>${isCur ? '<span class="badge">Active</span>' : ''}</div>
    <p class="sub">${rangeLabel(p.start, st.end)} \u00B7 ${plural(st.days, 'day')}${isCur ? ' so far' : ''}</p></header>
  <div class="kpis">
    <div class="kpi dark"><span class="k">Total spent</span><span class="v">${money(st.total, c)}</span><span class="s">${esc(c)}</span></div>
    <div class="kpi"><span class="k">Daily average</span><span class="v mint-ink">${money(st.avg, c, { avg: true })}</span><span class="s">${esc(c)} per day</span></div>
    <div class="kpi"><span class="k">Entries</span><span class="v">${st.count}</span><span class="s">${st.count === 1 ? 'expense' : 'expenses'}</span></div>
    <div class="kpi"><span class="k">Top category</span><span class="v">${top ? CAT[top.id].name : '\u2014'}</span><span class="s">${top ? pctStr(top.amt, st.total) + ' of total' : 'Nothing yet'}</span></div>
  </div>
  <div class="act-row"><button class="btn outline" data-act="pdf" data-id="${p.id}">${ic('pdf', 19)}Export PDF report</button></div>
  ${st.count ? `<section class="sec"><div class="sec-h"><h2>By category</h2>${f ? '<button class="link" data-act="filter" data-cat="">Show all</button>' : '<span class="hint-s">Tap one to filter</span>'}</div>
    <div class="list">${st.cats.map(x => catRow(x, st, c, { tap: true, on: f === x.id, dim: !!f && f !== x.id })).join('')}</div></section>` : ''}
  <section class="sec" id="exp"><div class="sec-h"><h2>${f ? CAT[f].name : 'All expenses'}</h2><span class="hint-s">${plural(items.length, 'item')}</span></div>
    ${groups.length ? groups.map(gr => `<div class="day"><div class="day-h"><span>${dayLabel(gr.k)}</span><span>${money(gr.total, c)}</span></div><div class="list">${gr.items.map(it => itemRow(it, p, 'day')).join('')}</div></div>`).join('')
      : `<div class="empty small"><p>${isCur ? 'No expenses in this period yet. Tap + to add one.' : 'No expenses in this period.'}</p></div>`}
  </section>
  <section class="sec"><div class="list menu">
    ${!isCur ? `<button class="li tap" data-act="addTo" data-id="${p.id}">${ic('plus', 20)}<span class="li-body"><span class="li-name">Add a missed expense</span><span class="li-sub">Dated inside this period</span></span>${chev()}</button>` : ''}
    <button class="li tap" data-act="rename" data-id="${p.id}">${ic('pencil', 20)}<span class="li-body"><span class="li-name">Rename period</span></span>${chev()}</button>
    ${isCur ? `<button class="li tap" data-act="startDate">${ic('calendar', 20)}<span class="li-body"><span class="li-name">Change start date</span><span class="li-sub">Currently ${fMDY(p.start)}</span></span>${chev()}</button>
    <button class="li tap" data-act="end">${ic('flag', 20)}<span class="li-body"><span class="li-name">End this period</span><span class="li-sub">Save it and start a new one today</span></span>${chev()}</button>` : ''}
    ${reopenable ? `<button class="li tap" data-act="reopen" data-id="${p.id}">${ic('restore', 20)}<span class="li-body"><span class="li-name">Reopen this period</span><span class="li-sub">Continue it as your current period</span></span>${chev()}</button>` : ''}
    ${!isCur ? `<button class="li tap danger" data-act="delPeriod" data-id="${p.id}">${ic('trash', 20)}<span class="li-body"><span class="li-name">Delete period</span></span></button>` : ''}
  </div></section>`;
}
function canReopen(p) {
  if (p.end == null) return false;
  const c = cur();
  if (!c || c.items.length) return false;
  const last = savedList()[0];
  return !!last && last.id === p.id;
}

function viewInsights() {
  const years = yearsAvailable();
  let y = ui.year || thisYear();
  if (!years.includes(y)) y = thisYear();
  const curs = yearCurrencies(y), p = cur();
  const code = ui.ycur && curs.includes(ui.ycur) ? ui.ycur : (curs.includes(p.currency) ? p.currency : (curs[0] || p.currency));
  const ys = yearStats(y, code);
  const i = years.indexOf(y);
  let h = `<header class="top big"><div><div class="yr">
      <button class="yr-btn" data-act="year" data-y="${years[i - 1] || ''}" ${i > 0 ? '' : 'disabled'} aria-label="Previous year">${ic('left', 22)}</button>
      <h1 class="title-lg">${y} review</h1>
      <button class="yr-btn" data-act="year" data-y="${years[i + 1] || ''}" ${i < years.length - 1 ? '' : 'disabled'} aria-label="Next year">${ic('right', 22)}</button></div>
      <p class="sub">${plural(ys.rows.length, 'period')} \u00B7 ${plural(ys.days, 'day')}</p></div>
    <button class="pill outline" data-act="pdfYear" data-y="${y}" data-c="${code}" ${ys.count ? '' : 'disabled'}>${ic('pdf', 16)}PDF report</button></header>`;
  if (curs.length > 1) h += `<div class="seg" role="group" aria-label="Currency">${curs.map(cc => `<button data-act="ycur" data-c="${cc}" aria-pressed="${cc === code}">${cc}</button>`).join('')}</div>`;
  if (!ys.count) {
    return h + `<section class="sec"><div class="empty"><div class="empty-ic">${ic('chart', 26)}</div><h2>Nothing to review yet</h2><p>Your yearly total, daily average, period comparison and top categories show up here once you log expenses.</p></div></section>`;
  }
  const total = money(ys.total, code);
  h += `<section class="hero y"><span class="hero-label">Total spent in ${y}</span>
    <div class="hero-amt"><span class="n ${sizeCls(total)}">${total}</span><span class="hero-cur">${esc(code)}</span></div>
    <div class="hero-grid2"><div><span class="k">Daily average</span><span class="v mint">${money(ys.avg, code, { avg: true })} <small>${esc(code)}</small></span></div>
    <div><span class="k">Every 30 days</span><span class="v">${money(ys.avg * 30, code, { avg: true })} <small>${esc(code)}</small></span></div></div></section>`;

  // daily average per period
  const maxV = Math.max(ys.avg, ...ys.rows.map(r => r.st.avg)) || 1;
  const mk = ys.avg / maxV * 100;
  h += `<section class="card"><h2>Daily average by period</h2>${ys.rows.map(r => {
    const isC = r.p.end == null;
    const color = isC ? '#3B5B8C' : r === ys.hi ? '#EA580C' : r === ys.lo ? '#059669' : '#0B1B33';
    const vcol = isC ? '' : r === ys.hi ? 'color:#C2410C' : r === ys.lo ? 'color:#047857' : '';
    const w = r.st.avg / maxV * 100;
    return `<div class="prow"><span class="nm${isC ? ' b' : ''}"><bdi>${esc(isC ? (r.p.name || 'Current') : pTitle(r.p))}</bdi></span><span class="trk"><span class="fil" style="width:${w.toFixed(1)}%;background:${color}"></span><span class="mk" style="left:${mk.toFixed(1)}%;background:${w >= mk ? '#FFFFFF' : '#9AA3B2'}"></span></span><span class="val" style="${vcol}">${money(r.st.avg, code, { avg: true })}</span></div>`;
  }).join('')}<p class="legend-line"><i></i>Grey line: year average ${money(ys.avg, code, { avg: true })}</p></section>`;

  // highlights
  const lines = [];
  if (ys.hi) lines.push(`<p>${svg(P.up, 18, 2).replace('currentColor', '#C2410C')}<span>Highest: <bdi>${esc(pTitle(ys.hi.p))}</bdi>, ${money(ys.hi.st.avg, code, { avg: true })} a day</span></p>`);
  if (ys.lo) lines.push(`<p>${svg(P.down, 18, 2).replace('currentColor', '#047857')}<span>Lowest: <bdi>${esc(pTitle(ys.lo.p))}</bdi>, ${money(ys.lo.st.avg, code, { avg: true })} a day</span></p>`);
  const cr = ys.rows.find(r => r.p.end == null);
  if (cr && ys.rows.length >= 2 && ys.avg > 0 && cr.st.count) {
    const d = (cr.st.avg - ys.avg) / ys.avg;
    const txt = Math.abs(d) < 0.01 ? 'Current period is in line with the year average' : `Current period is ${Math.round(Math.abs(d) * 100)}% ${d > 0 ? 'above' : 'below'} the year average`;
    lines.push(`<p>${svg(P.info, 18, 2).replace('currentColor', '#3B5B8C')}<span>${txt}</span></p>`);
  }
  if (!lines.length) lines.push(`<p>${svg(P.info, 18, 2).replace('currentColor', '#3B5B8C')}<span>End a period to start comparing periods.</span></p>`);
  h += `<section class="card ins">${lines.join('')}</section>`;

  // categories
  const top5 = ys.cats.slice(0, 5), restAmt = ys.total - top5.reduce((s, x) => s + x.amt, 0);
  h += `<section class="card"><h2>Top categories in ${y}</h2><div class="stack w" aria-hidden="true">${stackHTML(ys.cats, ys.total, 'bar', '#CBD2DC')}</div>
    <div class="leg">${top5.map(x => `<span><i style="background:${CAT[x.id].bar}"></i>${CAT[x.id].name} ${pctStr(x.amt, ys.total)}</span>`).join('')}${restAmt > 0 ? `<span><i style="background:#CBD2DC"></i>All others ${pctStr(restAmt, ys.total)}</span>` : ''}</div></section>`;

  // months
  const maxM = Math.max(1, ...ys.months);
  const nowM = y === thisYear() ? new Date().getMonth() : -1;
  let sel = ui.month;
  if (sel == null || !ys.months[sel]) sel = ys.months.indexOf(Math.max(...ys.months));
  h += `<section class="card"><h2>By month</h2><div class="months">${ys.months.map((v, mi) => {
    const hgt = v ? Math.max(3, v / maxM * 76) : 2;
    const col = mi === sel ? '#EA580C' : mi === nowM ? '#3B5B8C' : '';
    return `<button class="mcol" data-act="month" data-m="${mi}" aria-pressed="${mi === sel}" aria-label="${MONTHS[mi]} ${money(v, code)} ${esc(code)}"><span class="mbar${v ? '' : ' zero'}" style="height:${hgt.toFixed(1)}px${col ? `;background:${col}` : ''}"></span><span class="mlab">${MONTHS[mi]}</span></button>`;
  }).join('')}</div><p class="mcap"><b>${MONTHS[sel]} ${y}</b> \u00B7 ${money(ys.months[sel], code)} ${esc(code)}${sel === ys.months.indexOf(Math.max(...ys.months)) ? ' \u00B7 highest month' : ''}</p></section>`;
  return h;
}

function viewSettings() {
  const p = cur(), lb = S.settings.lastBackupAt, n = countItems(S);
  let kb = 0;
  try { kb = Math.max(1, Math.round((localStorage.getItem(KEY) || '').length / 1024)); } catch (e) { kb = 0; }
  return `<header class="top big"><div><h1 class="title-lg">Settings</h1></div></header>
  <section class="sec"><h2 class="group-t">Currency</h2><div class="list menu">
    <button class="li tap" data-act="currency"><span class="cur-code">${esc(p.currency)}</span><span class="li-body"><span class="li-name">${esc(curName(p.currency))}</span><span class="li-sub">Used for the current period</span></span>${chev()}</button>
  </div><p class="foot">Changing it relabels the current period only. Amounts are not converted.</p></section>
  <section class="sec"><h2 class="group-t">Backup</h2><div class="list menu">
    <button class="li tap" data-act="backup">${ic('upload', 20)}<span class="li-body"><span class="li-name">Back up now</span><span class="li-sub">${lb ? 'Last backup ' + ago(lb) : 'No backup yet'}</span></span>${chev()}</button>
    <button class="li tap" data-act="restore">${ic('restore', 20)}<span class="li-body"><span class="li-name">Restore from a backup</span><span class="li-sub">Replaces the data in this app</span></span>${chev()}</button>
  </div><p class="foot">Your expenses are stored only on this iPhone, inside this app. Save a backup to Files, iCloud Drive or Google Drive now and then: if the app is removed from the Home Screen, its data is removed too.</p></section>
  <section class="sec"><h2 class="group-t">Export</h2><div class="list menu">
    <button class="li tap" data-act="csv">${ic('table', 20)}<span class="li-body"><span class="li-name">Export all expenses (CSV)</span><span class="li-sub">Opens in Numbers, Excel or Google Sheets</span></span>${chev()}</button>
  </div></section>
  <section class="sec"><h2 class="group-t">About</h2><div class="list menu">
    <div class="li">${ic('phone', 20)}<span class="li-body"><span class="li-name">My Spending ${VERSION}</span><span class="li-sub">${plural(n, 'expense')} \u00B7 ${plural(S.periods.length, 'period')} \u00B7 ${kb} KB on this iPhone</span></span></div>
  </div></section>
  <section class="sec"><div class="list menu"><button class="li tap danger" data-act="erase">${ic('trash', 20)}<span class="li-body"><span class="li-name">Erase all data</span></span></button></div></section>`;
}

function obIcon() { return '<div class="ob-icon" aria-hidden="true"><span>my</span><span>spending</span></div>'; }
function viewOnboarding() {
  const codes = FAV.includes(ob.currency) ? FAV : FAV.concat(ob.currency);
  const today = dateKey(Date.now());
  return `<div class="ob">${obIcon()}
    <h1 class="ob-title">My Spending</h1>
    <p class="ob-text">Log every expense in seconds and see where your money goes, in periods you start and end yourself.</p>
    <h2 class="group-t">Currency</h2>
    <div class="list menu">${codes.map(code => `<button class="li tap" data-act="obCur" data-code="${code}" aria-pressed="${ob.currency === code}"><span class="cur-code">${code}</span><span class="li-body"><span class="li-name">${esc(curName(code))}</span></span>${ob.currency === code ? `<span class="tick">${ic('check', 20, 2.4)}</span>` : ''}</button>`).join('')}
      <button class="li tap" data-act="obMore"><span class="cur-code">\u00B7\u00B7\u00B7</span><span class="li-body"><span class="li-name">Other currency</span></span>${chev()}</button></div>
    <h2 class="group-t">First period</h2>
    <div class="list menu"><label class="li"><span class="li-body"><span class="li-name">Starts on</span><span class="li-sub">End it any time</span></span><input id="obStart" class="date-inline" type="date" max="${today}" value="${esc(ob.start || today)}"></label></div>
    <button class="btn ob-go" data-act="obGo">Start tracking</button>
    <button class="btn text" data-act="restore">Restore from a backup</button>
    <p class="foot center">Everything stays on this iPhone. Nothing is uploaded.</p></div>`;
}
function viewInstall() {
  return `<div class="ob">${obIcon()}
    <h1 class="ob-title">Add My Spending to your Home Screen</h1>
    <p class="ob-text">It then opens full screen like a normal app, and works offline.</p>
    <ol class="steps">
      <li>In Safari, tap <b>Share</b>. On iOS 26, tap <b>\u2022\u2022\u2022</b> first, then <b>Share</b>.</li>
      <li>Scroll down and tap <b>Add to Home Screen</b>. Keep <b>Open as Web App</b> on, then tap <b>Add</b>.</li>
      <li>Open <b>My Spending</b> from your Home Screen and start there.</li>
    </ol>
    <p class="foot">The Home Screen app keeps its own data. Anything entered here in Safari stays separate from it.</p>
    <button class="btn text" data-act="browserOk">Continue in Safari anyway</button></div>`;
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
  el.className = 'sheet' + (opts.full ? ' full' : '') + (opts.tall ? ' tall' : '');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.style.zIndex = z + 1;
  el.innerHTML = html;
  layer.append(bd, el);
  const entry = Object.assign({ el, bd, alive: true }, opts);
  stack.push(entry);
  requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add('shown'); el.classList.add('shown'); }));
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
  if (entry.kind === 'add') addState = null;
  if (!stack.length) {
    document.documentElement.classList.remove('locked');
    $('#layer').classList.remove('on');
    window.scrollTo(0, lockY);
  }
}
function closeAll() { while (stack.length) closeSheet(); }
const head = (title, text) => `<span class="handle" aria-hidden="true"></span><div><h2 class="sh-title">${title}</h2>${text ? `<p class="sh-text">${text}</p>` : ''}</div>`;
function confirmSheet({ title, text, ok, danger = false, onOk, extra = '' }) {
  return openSheet(`${head(title, text)}${extra}<div class="sh-actions"><button class="btn${danger ? ' danger' : ''}" data-act="confirmOk">${esc(ok)}</button><button class="btn text" data-act="close">Cancel</button></div>`, { kind: 'confirm', onOk });
}
function infoSheet(title, text) {
  return openSheet(`${head(title, text)}<div class="sh-actions"><button class="btn" data-act="close">OK</button></div>`, { kind: 'info' });
}

/* ---------------- toast & undo ---------------- */
let toastTimer = null, toastFn = null;
function toast(msg, opt = {}) {
  const t = $('#toast');
  toastFn = opt.action || null;
  t.innerHTML = `<span>${esc(msg)}</span>${opt.action ? `<button data-act="toastAction">${esc(opt.label || 'Undo')}</button>` : ''}`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, opt.ms || (opt.action ? 6000 : 3200));
}
function hideToast() { $('#toast').classList.remove('show'); toastFn = null; }
function withUndo(msg, before) {
  toast(msg, {
    action: () => {
      S = normalize(JSON.parse(before));
      persist(); closeAll(); render();
      toast('Undone');
    }
  });
}

/* ---------------- add / edit expense ---------------- */
function amtCents(s) { const v = parseFloat(s); return Number.isFinite(v) ? Math.round(v * 100) : 0; }
function amtString(cents, code) {
  if (zeroDec(code)) return String(Math.round(cents / 100));
  const s = (cents / 100).toFixed(2);
  return s.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}
function amtDisplay(s) {
  if (!s) return '0';
  const parts = s.split('.');
  const i = parts[0] ? Number(parts[0]).toLocaleString('en-US') : '0';
  return parts.length > 1 ? `${i}.${parts[1]}` : i;
}
function openAdd(item, period) {
  const p = period || cur();
  addState = { pid: p.id, editId: item ? item.id : null, amt: item ? amtString(item.amt, p.currency) : '', cat: item ? item.cat : null, note: item ? item.note : '', ts: item ? item.ts : (p.end == null ? null : sod(p.end) + 12 * 3600e3) };
  if (addState.ts != null && p.end != null && addState.ts > p.end) addState.ts = p.end;
  const isCur = p.end == null;
  const html = `<div class="add">
    <header class="add-head"><button class="hd-btn" data-act="close">Cancel</button><h2 class="hd-title">${item ? 'Edit expense' : 'New expense'}</h2>${item ? '<button class="hd-btn right danger" data-act="delItem">Delete</button>' : '<span></span>'}</header>
    <div class="add-body">
      <div class="amt-wrap"><div class="amt-line"><span id="amtV" class="amt zero">0</span><span class="amt-cur">${esc(p.currency)}</span></div>
        <p class="add-sub">${ic('calendar', 15)}<span>${isCur ? `Adds to current period \u00B7 since ${fDay(p.start)}` : `In \u201C<bdi>${esc(pTitle(p))}</bdi>\u201D`}</span></p></div>
      <div class="cats" role="group" aria-label="Category">${CATS.map(c => `<button class="cat" data-act="pickCat" data-cat="${c.id}" aria-pressed="false" style="--c:${c.bar};--soft:${c.soft}">${cic(c, 22)}${c.name}</button>`).join('')}</div>
    </div>
    <div class="tray">
      <div class="tray-row"><input id="note" class="field note" type="text" maxlength="120" placeholder="Note, e.g. lunch with friends" autocomplete="off" enterkeyhint="done" dir="auto" value="${esc(addState.note)}">
        <button class="field when-btn" data-act="when">${ic('clock', 17)}<span id="whenTxt">Now</span></button></div>
      <div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'].map(k => `<button class="key" data-act="key" data-k="${k}"${k === '.' ? ' aria-label="Decimal point"' : k === 'back' ? ' aria-label="Delete last digit"' : ''}>${k === 'back' ? ic('backspace', 26, 1.8) : k}</button>`).join('')}</div>
      <button id="saveBtn" class="btn" data-act="saveItem" disabled>Type the amount</button>
    </div></div>`;
  openSheet(html, { full: true, kind: 'add' });
  updateAdd();
}
function updateAdd() {
  const a = addState;
  if (!a) return;
  const p = byId(a.pid);
  const el = $('#amtV');
  const shown = amtDisplay(a.amt);
  el.textContent = shown;
  el.className = 'amt' + (a.amt ? '' : ' zero') + (shown.length > 11 ? ' xl' : shown.length > 8 ? ' l' : '');
  $$('.cat').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === a.cat)));
  const dot = $('.key[data-k="."]');
  if (dot) dot.disabled = zeroDec(p.currency);
  let wt = 'Now';
  if (a.ts != null) { const d = sod(a.ts), t = sod(Date.now()); wt = d === t ? fT(a.ts) : d === sod(addDays(t, -1)) ? 'Yesterday' : fDay(a.ts); }
  $('#whenTxt').textContent = wt;
  const cents = amtCents(a.amt), btn = $('#saveBtn');
  btn.disabled = !(cents > 0 && a.cat);
  btn.textContent = !(cents > 0) ? 'Type the amount' : !a.cat ? 'Pick a category' : `Save ${amtDisplay(a.amt)} ${p.currency}`;
}
function keyPress(k) {
  const a = addState;
  if (!a) return;
  const p = byId(a.pid);
  let s = a.amt;
  if (k === 'back') s = s.slice(0, -1);
  else if (k === '.') { if (zeroDec(p.currency) || s.includes('.')) return; s = (s || '0') + '.'; }
  else if (/^\d$/.test(k)) {
    if (s.includes('.')) { if (s.split('.')[1].length >= 2) return; }
    else if (s.replace(/^0+/, '').length >= 9) return;
    s = s === '0' ? k : s + k;
  } else return;
  a.amt = s;
  updateAdd();
}
function saveItem() {
  const a = addState;
  if (!a) return;
  const p = byId(a.pid);
  const cents = amtCents(a.amt);
  if (!(cents > 0) || !a.cat || !p) return;
  const note = ($('#note') ? $('#note').value : a.note).trim().slice(0, 120);
  let ts = a.ts == null ? Date.now() : a.ts;
  const before = JSON.stringify(S);
  if (a.editId) {
    const it = p.items.find(i => i.id === a.editId);
    if (!it) { closeSheet(); return; }
    Object.assign(it, { amt: cents, cat: a.cat, note, ts });
  } else {
    p.items.push({ id: uid(), amt: cents, cat: a.cat, note, ts });
  }
  const msg = `${a.editId ? 'Updated' : 'Saved'} \u00B7 ${CAT[a.cat].name} ${money(cents, p.currency)} ${p.currency}`;
  persist();
  closeAll();
  render();
  withUndo(msg, before);
}
function openWhen() {
  const a = addState, p = byId(a.pid);
  const ts = a.ts == null ? Date.now() : a.ts;
  const maxTs = p.end == null ? Date.now() : p.end;
  openSheet(`${head('When was it?')}
    <div class="when"><label class="field-l">Date<input id="wDate" class="field" type="date" min="${dateKey(p.start)}" max="${dateKey(maxTs)}" value="${dateKey(ts)}"></label>
    <label class="field-l">Time<input id="wTime" class="field" type="time" value="${timeKey(ts)}"></label></div>
    <p class="sh-text small">${p.end == null ? `The current period started on ${fMDY(p.start)}.` : `This period ran from ${fMDY(p.start)} to ${fMDY(p.end)}.`}</p>
    <div class="sh-actions"><button class="btn" data-act="whenOk">Done</button>${p.end == null ? '<button class="btn outline" data-act="whenNow">Use the current time</button>' : ''}</div>`, { kind: 'when' });
}

/* ---------------- periods ---------------- */
function openEnd() {
  const p = cur(), st = stats(p), c = p.currency;
  if (!st.count) {
    confirmSheet({
      title: 'Nothing to save yet', text: 'This period has no expenses. Do you want to restart it from today instead?', ok: 'Restart from today',
      onOk: () => { p.start = sod(Date.now()); persist(); render(); toast('Period restarted from today'); }
    });
    return;
  }
  const top = st.cats[0];
  openSheet(`${head('End current period?', 'It will be saved in Periods, and a new period starts today.')}
    <div class="sum-box"><div class="sum-top"><span>${rangeLabel(p.start, Date.now())}</span><span class="chip-navy">${plural(st.days, 'day')}</span></div>
      <div class="sum-grid">
        <div><span class="k">Total spent</span><span class="v">${money(st.total, c)} <small>${esc(c)}</small></span></div>
        <div><span class="k">Daily average</span><span class="v mint-ink">${money(st.avg, c, { avg: true })} <small>${esc(c)}</small></span></div>
        <div><span class="k">Entries</span><span class="v">${st.count}</span></div>
        <div><span class="k">Top category</span><span class="v">${CAT[top.id].name} <small>${pctStr(top.amt, st.total)}</small></span></div>
      </div></div>
    <label class="field-l">Period name (optional)<input id="endName" class="field" type="text" maxlength="60" dir="auto" autocomplete="off" placeholder="${esc(autoName(p))}" value="${esc(p.name)}"></label>
    <div class="sh-actions"><button class="btn" data-act="endOk">Save &amp; start new period</button>
      <button class="btn outline" data-act="pdf" data-id="${p.id}">${ic('pdf', 19)}Export PDF first</button>
      <button class="btn text" data-act="close">Cancel</button></div>`, { kind: 'end' });
}
function endOk() {
  const p = cur();
  const name = (($('#endName') || {}).value || '').trim().slice(0, 60);
  const before = JSON.stringify(S), now = Date.now();
  p.name = name;
  p.end = now;
  S.periods.push({ id: uid(), name: '', start: now, end: null, currency: p.currency, items: [] });
  persist();
  closeAll();
  ui.tab = 'home'; ui.detail = null;
  render();
  window.scrollTo(0, 0);
  withUndo(`\u201C${pTitle(p)}\u201D saved. New period started.`, before);
}

/* ---------------- files: share, backup, restore, CSV ---------------- */
async function shareFile(blob, name, type, alt) {
  if (navigator.canShare && navigator.share) {
    let file = null;
    for (const t of alt ? [type, alt] : [type]) {
      const f = new File([blob], name, { type: t });
      let ok = false;
      try { ok = navigator.canShare({ files: [f] }); } catch (e) { ok = false; }
      if (ok) { file = f; break; }
    }
    if (file) {
      try { await navigator.share({ files: [file] }); return true; }
      catch (e) { if (e && e.name === 'AbortError') return false; }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}
function backupNow() {
  const payload = { app: 'My Spending', format: 1, version: VERSION, exportedAt: new Date().toISOString(), data: S };
  const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
  shareFile(blob, `My Spending backup ${dateKey(Date.now())}.json`, 'application/json', 'text/plain').then(ok => {
    if (!ok) return;
    S.settings.lastBackupAt = Date.now();
    write(); render();
    toast('Backup created. Keep the file somewhere safe.');
  });
}
function pickRestore() {
  const inp = $('#fileIn');
  inp.value = '';
  inp.click();
}
async function readRestore(file) {
  let text;
  try { text = await file.text(); } catch (e) { infoSheet('Couldn\u2019t read that file', 'Try picking it again.'); return; }
  let data;
  try { data = normalize(JSON.parse(text)); }
  catch (e) { infoSheet('That\u2019s not a My Spending backup', 'Pick the .json file you saved with \u201CBack up now\u201D. Its name starts with \u201CMy Spending backup\u201D.'); return; }
  const n = countItems(data);
  if (!data.periods.length) { infoSheet('This backup is empty', 'It doesn\u2019t contain any periods or expenses.'); return; }
  const first = data.periods[0].start, curN = countItems(S);
  const c = data.periods.find(p => p.end == null) || data.periods[data.periods.length - 1];
  openSheet(`${head('Restore this backup?')}
    <div class="sum-box"><div class="sum-grid">
      <div><span class="k">Expenses</span><span class="v">${n.toLocaleString('en-US')}</span></div>
      <div><span class="k">Periods</span><span class="v">${data.periods.length}</span></div>
      <div><span class="k">Since</span><span class="v">${fMDY(first)}</span></div>
      <div><span class="k">Currency</span><span class="v">${esc(c.currency)}</span></div>
    </div></div>
    ${curN ? `<p class="warn">This replaces the ${plural(curN, 'expense')} currently in the app.</p>` : ''}
    <div class="sh-actions"><button class="btn${curN ? ' danger' : ''}" data-act="restoreOk">${curN ? 'Replace my data' : 'Restore'}</button><button class="btn text" data-act="close">Cancel</button></div>`, { kind: 'restore', data });
}
function csvExport() {
  const cell = v => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = [['Date', 'Time', 'Period', 'Category', 'Note', 'Amount', 'Currency']];
  for (const p of S.periods.slice().sort((a, b) => a.start - b.start)) {
    const title = pReportTitle(p);
    for (const it of p.items.slice().sort((a, b) => a.ts - b.ts)) {
      rows.push([dateKey(it.ts), timeKey(it.ts), title, CAT[it.cat].name, it.note, zeroDec(p.currency) ? String(Math.round(it.amt / 100)) : (it.amt / 100).toFixed(2), p.currency]);
    }
  }
  const csv = '\uFEFF' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
  shareFile(new Blob([csv], { type: 'text/csv' }), `My Spending expenses ${dateKey(Date.now())}.csv`, 'text/csv', 'text/plain');
}

/* ---------------- PDF ---------------- */
let pdfLib = null;
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.async = false;
    s.onload = () => res();
    s.onerror = () => rej(new Error('Couldn\u2019t load ' + src + '. Open the app once while online, then try again.'));
    document.head.appendChild(s);
  });
}
function loadPdfLib() {
  if (!pdfLib) {
    pdfLib = loadScript('pdf.js').catch(e => { pdfLib = null; throw e; });
  }
  return pdfLib;
}
const catRowsForPdf = (cats, total, code) => cats.map(x => ({ name: CAT[x.id].name, color: CAT[x.id].bar, amount: money(x.amt, code, { fixed: true }), pct: pctStr(x.amt, total), frac: x.amt / cats[0].amt }));
function periodPdfData(p) {
  const st = stats(p), c = p.currency, now = Date.now(), isCur = p.end == null;
  const top = st.cats[0];
  let chart;
  const nW = Math.ceil(st.days / 7);
  if (nW <= 16) {
    const w = new Array(nW).fill(0);
    for (const it of p.items) {
      const di = Math.round((sod(it.ts) - sod(p.start)) / DAY);
      w[Math.min(nW - 1, Math.max(0, Math.floor(di / 7)))] += it.amt;
    }
    const lastLen = st.days - (nW - 1) * 7;
    const partialIdx = lastLen < 7 && nW > 1 ? nW - 1 : -1;
    let hiIdx = -1;
    w.forEach((v, i) => { if (i !== partialIdx && v > 0 && (hiIdx < 0 || v > w[hiIdx])) hiIdx = i; });
    chart = {
      title: 'By week',
      note: partialIdx >= 0 ? `Week ${nW} has ${plural(lastLen, 'day')} only` : (nW === 1 && lastLen < 7 ? `${plural(lastLen, 'day')} so far` : ''),
      bars: w.map((v, i) => ({ label: 'W' + (i + 1), value: v, full: money(v, c, { avg: true }), short: compact(v, c), color: i === partialIdx ? '#9AA8BE' : i === hiIdx && nW > 1 ? '#EA580C' : '#0B1B33' }))
    };
  } else {
    const keys = [], vals = {};
    const d = new Date(p.start); d.setDate(1); d.setHours(0, 0, 0, 0);
    while (d.getTime() <= st.end) { const k = d.getFullYear() * 12 + d.getMonth(); keys.push(k); vals[k] = 0; d.setMonth(d.getMonth() + 1); }
    for (const it of p.items) { const t = new Date(it.ts), k = t.getFullYear() * 12 + t.getMonth(); if (k in vals) vals[k] += it.amt; }
    let hiK = keys[0];
    for (const k of keys) if (vals[k] > vals[hiK]) hiK = k;
    chart = { title: 'By month', note: 'First and last months may be partial', bars: keys.map(k => ({ label: MONTHS[k % 12], value: vals[k], full: money(vals[k], c, { avg: true }), short: compact(vals[k], c), color: k === hiK ? '#EA580C' : '#0B1B33' })) };
  }
  const days = [];
  let g = null;
  for (const it of p.items.slice().sort((a, b) => a.ts - b.ts)) {
    const k = sod(it.ts);
    if (!g || g.k !== k) { g = { k, label: sp(yearOf(k) === yearOf(p.start) ? DF.wd.format(k) : DF.wdy.format(k)), sum: 0, items: [] }; days.push(g); }
    g.sum += it.amt;
    g.items.push({ time: fT(it.ts), cat: CAT[it.cat].name, color: CAT[it.cat].bar, note: it.note, amount: money(it.amt, c, { fixed: true }) });
  }
  days.forEach(x => { x.total = money(x.sum, c, { fixed: true }); });
  return {
    kind: 'period',
    docTitle: `My Spending \u2014 ${pReportTitle(p)}`,
    kindLabel: `${isCur ? 'Period report (in progress)' : 'Period report'} \u00B7 Exported ${fMDY(now)}`,
    title: pReportTitle(p),
    subtitle: `${rangeLabel(p.start, st.end)} \u00B7 ${plural(st.days, 'day')}${isCur ? ' so far' : ''}`,
    kpis: [
      { label: 'Total spent', value: money(st.total, c), sub: c, dark: true },
      { label: 'Daily average', value: money(st.avg, c, { avg: true }), sub: `${c} per day`, green: true },
      { label: 'Entries', value: String(st.count), sub: st.count === 1 ? 'expense' : 'expenses' },
      { label: 'Top category', value: top ? CAT[top.id].name : '\u2014', sub: top ? `${pctStr(top.amt, st.total)} of total` : 'No expenses' }
    ],
    currency: c,
    categories: catRowsForPdf(st.cats, st.total, c),
    total: money(st.total, c, { fixed: true }),
    chart,
    biggest: p.items.slice().sort((a, b) => b.amt - a.amt || a.ts - b.ts).slice(0, 5).map(it => ({ title: CAT[it.cat].name + (it.note ? ' \u00B7 ' + iso(it.note) : ''), sub: fMDY(it.ts), amount: money(it.amt, c) })),
    days,
    count: st.count,
    footer: `Exported from My Spending \u00B7 Amounts in ${curName(c)} (${c})`
  };
}
function yearPdfData(y, code) {
  const ys = yearStats(y, code), now = Date.now();
  const maxV = Math.max(ys.avg, ...ys.rows.map(r => r.st.avg)) || 1;
  const hiM = ys.months.indexOf(Math.max(...ys.months));
  const nowM = y === thisYear() ? new Date().getMonth() : -1;
  const cr = ys.rows.find(r => r.p.end == null);
  const ins = [];
  if (ys.hi) ins.push({ color: '#EA580C', text: `Highest period: ${iso(pTitle(ys.hi.p))}, ${money(ys.hi.st.avg, code, { avg: true })} ${code} a day` });
  if (ys.lo) ins.push({ color: '#059669', text: `Lowest period: ${iso(pTitle(ys.lo.p))}, ${money(ys.lo.st.avg, code, { avg: true })} ${code} a day` });
  if (cr && ys.rows.length >= 2 && ys.avg > 0 && cr.st.count) {
    const d = (cr.st.avg - ys.avg) / ys.avg;
    ins.push({ color: '#3B5B8C', text: Math.abs(d) < 0.01 ? 'Current period is in line with the year average' : `Current period is ${Math.round(Math.abs(d) * 100)}% ${d > 0 ? 'above' : 'below'} the year average` });
  }
  if (ys.months[hiM] > 0) ins.push({ color: '#0B1B33', text: `Highest month: ${MONTHS[hiM]}, ${money(ys.months[hiM], code)} ${code}` });
  if (ys.cats[0]) ins.push({ color: CAT[ys.cats[0].id].bar, text: `Top category: ${CAT[ys.cats[0].id].name}, ${pctStr(ys.cats[0].amt, ys.total)} of the year` });
  return {
    kind: 'year',
    docTitle: `My Spending \u2014 ${y} review`,
    kindLabel: `Year report \u00B7 Exported ${fMDY(now)}`,
    title: `${y} review`,
    subtitle: `${plural(ys.rows.length, 'period')} \u00B7 ${plural(ys.days, 'day')} tracked`,
    kpis: [
      { label: 'Total spent', value: money(ys.total, code), sub: code, dark: true },
      { label: 'Daily average', value: money(ys.avg, code, { avg: true }), sub: `${code} per day`, green: true },
      { label: 'Every 30 days', value: money(ys.avg * 30, code, { avg: true }), sub: `${code} on average` },
      { label: 'Expenses', value: ys.count.toLocaleString('en-US'), sub: `in ${plural(ys.rows.length, 'period')}` }
    ],
    currency: code,
    insights: ins,
    periods: ys.rows.map(r => {
      const isC = r.p.end == null;
      const color = isC ? '#3B5B8C' : r === ys.hi ? '#EA580C' : r === ys.lo ? '#059669' : '#0B1B33';
      return { name: isC ? (r.p.name || 'Current period') : pTitle(r.p), dates: rangeLabel(r.p.start, r.st.end), days: String(r.st.days), total: money(r.st.total, code), perDay: money(r.st.avg, code, { avg: true }), frac: r.st.avg / maxV, color, valueColor: isC ? '#0B1220' : r === ys.hi ? '#C2410C' : r === ys.lo ? '#047857' : '#0B1220' };
    }),
    avgFrac: ys.avg / maxV,
    avgLabel: money(ys.avg, code, { avg: true }),
    months: ys.months.map((v, i) => ({ label: MONTHS[i], value: v, full: money(v, code, { avg: true }), short: compact(v, code), color: i === hiM && v > 0 ? '#EA580C' : i === nowM ? '#3B5B8C' : '#0B1B33' })),
    categories: catRowsForPdf(ys.cats, ys.total, code),
    total: money(ys.total, code, { fixed: true }),
    footer: `Exported from My Spending \u00B7 Amounts in ${curName(code)} (${code})`
  };
}
function exportPdf(makeData, fileName) {
  const entry = openSheet(`${head('Preparing your report\u2026')}<div class="spinner" role="progressbar" aria-label="Preparing the PDF"></div>`, { kind: 'pdf' });
  loadPdfLib()
    .then(() => window.MySpendingPDF.build(makeData()))
    .then(res => {
      if (!entry.alive) return;
      pdfFile = { blob: res.blob, name: fileName };
      entry.el.innerHTML = `${head('Your report is ready')}
        <div class="file-card"><span class="file-ic">${ic('pdf', 24, 1.8)}</span><div><b>${esc(fileName)}</b><span>${plural(res.pages, 'page')} \u00B7 ${Math.max(1, Math.round(res.blob.size / 1024))} KB</span></div></div>
        <div class="sh-actions"><button class="btn" data-act="pdfShare">${ic('share', 19)}Save or share PDF</button><button class="btn text" data-act="close">Done</button></div>
        <p class="foot center">Choose \u201CSave to Files\u201D to keep it on your iPhone or in iCloud Drive, or send it to any app.</p>`;
    })
    .catch(e => {
      if (window.console) console.error(e);
      if (!entry.alive) return;
      entry.el.innerHTML = `${head('Couldn\u2019t create the PDF', esc((e && e.message) || String(e)))}<div class="sh-actions"><button class="btn" data-act="close">Close</button></div>`;
    });
}

/* ---------------- actions ---------------- */
const A = {
  tab(el) { ui.tab = el.dataset.tab; ui.detail = null; render(); window.scrollTo(0, 0); },
  add() { if (S.periods.length) openAdd(); },
  open(el) {
    ui.detail = { id: el.dataset.id, cat: '', from: ui.detail ? ui.detail.from : ui.tab, y: window.scrollY };
    render();
    const to = el.dataset.to && document.getElementById(el.dataset.to);
    if (to) to.scrollIntoView(); else window.scrollTo(0, 0);
  },
  back() { const y = ui.detail ? ui.detail.y : 0; ui.detail = null; render(); window.scrollTo(0, y); },
  filter(el) { if (!ui.detail) return; const y = window.scrollY; ui.detail.cat = el.dataset.cat === ui.detail.cat ? '' : el.dataset.cat; render(); window.scrollTo(0, y); },
  edit(el) { const f = findItem(el.dataset.id); if (f) openAdd(f.it, f.p); },
  addTo(el) { const p = byId(el.dataset.id); if (p) openAdd(null, p); },
  close() { closeSheet(); },
  confirmOk() { const e = topSheet(); const fn = e && e.onOk; closeSheet(); if (fn) fn(); },
  toastAction() { const fn = toastFn; hideToast(); if (fn) fn(); },

  key(el) { keyPress(el.dataset.k); },
  pickCat(el) { if (addState) { addState.cat = el.dataset.cat; updateAdd(); } },
  saveItem() { saveItem(); },
  when() { if (addState) openWhen(); },
  whenNow() { if (addState) { addState.ts = null; closeSheet(); updateAdd(); } },
  whenOk() {
    const a = addState;
    if (!a) return;
    const p = byId(a.pid);
    const ts = parseDate($('#wDate').value, $('#wTime').value);
    if (!ts) { toast('Pick a date first'); return; }
    if (sod(ts) < sod(p.start)) { toast(`This period started on ${fMDY(p.start)}. Pick that day or later.`); return; }
    const maxTs = p.end == null ? Date.now() : p.end;
    if (sod(ts) > sod(maxTs)) { toast(p.end == null ? 'That date is in the future.' : `This period ended on ${fMDY(p.end)}.`); return; }
    a.ts = ts; closeSheet(); updateAdd();
  },
  delItem() {
    const a = addState;
    if (!a || !a.editId) return;
    const p = byId(a.pid), before = JSON.stringify(S);
    p.items = p.items.filter(i => i.id !== a.editId);
    persist(); closeAll(); render();
    withUndo('Expense deleted', before);
  },

  end() { openEnd(); },
  endOk() { endOk(); },
  rename(el) {
    const p = byId(el.dataset.id);
    if (!p) return;
    openSheet(`${head('Rename period')}<label class="field-l">Name<input id="rnName" class="field" type="text" maxlength="60" dir="auto" autocomplete="off" value="${esc(p.name)}" placeholder="${esc(p.end == null ? 'Current period' : autoName(p))}"></label>
      <p class="sh-text small">Leave it empty to use the dates as the name.</p>
      <div class="sh-actions"><button class="btn" data-act="renameOk" data-id="${p.id}">Save</button><button class="btn text" data-act="close">Cancel</button></div>`, { kind: 'rename' });
  },
  renameOk(el) { const p = byId(el.dataset.id); if (!p) return; p.name = ($('#rnName').value || '').trim().slice(0, 60); persist(); closeSheet(); render(); },
  startDate() {
    const p = cur(), prev = savedList()[0];
    const earliest = p.items.length ? Math.min(...p.items.map(i => i.ts)) : Date.now();
    const maxD = Math.min(earliest, Date.now());
    openSheet(`${head('Change start date', p.items.length ? `Expenses already logged must stay inside the period, so it can start ${fMDY(maxD)} at the latest.` : 'Pick the day this period began.')}
      <label class="field-l">Starts on<input id="sdDate" class="field" type="date" ${prev ? `min="${dateKey(prev.end)}"` : ''} max="${dateKey(maxD)}" value="${dateKey(p.start)}"></label>
      ${prev ? `<p class="sh-text small">The previous period ended on ${fMDY(prev.end)}.</p>` : ''}
      <div class="sh-actions"><button class="btn" data-act="startOk">Save</button><button class="btn text" data-act="close">Cancel</button></div>`, { kind: 'start' });
  },
  startOk() {
    const p = cur(), prev = savedList()[0];
    const ts = parseDate($('#sdDate').value, '00:00');
    if (!ts) { toast('Pick a date first'); return; }
    const earliest = p.items.length ? Math.min(...p.items.map(i => i.ts)) : Date.now();
    if (sod(ts) > sod(Math.min(earliest, Date.now()))) { toast(`Pick ${fMDY(Math.min(earliest, Date.now()))} or earlier.`); return; }
    if (prev && sod(ts) < sod(prev.end)) { toast(`The previous period ended on ${fMDY(prev.end)}. Pick that day or later.`); return; }
    p.start = sod(ts); persist(); closeSheet(); render(); toast(`Start date set to ${fMDY(p.start)}`);
  },
  reopen(el) {
    const p = byId(el.dataset.id);
    if (!p || !canReopen(p)) return;
    confirmSheet({
      title: 'Reopen this period?', text: `\u201C${esc(pTitle(p))}\u201D becomes your current period again, and the empty period that started on ${fMDY(cur().start)} is removed.`, ok: 'Reopen period',
      onOk: () => { const before = JSON.stringify(S); const c = cur(); S.periods = S.periods.filter(x => x !== c); p.end = null; persist(); ui.detail = null; ui.tab = 'home'; render(); window.scrollTo(0, 0); withUndo('Period reopened', before); }
    });
  },
  delPeriod(el) {
    const p = byId(el.dataset.id);
    if (!p || p.end == null) return;
    const st = stats(p);
    confirmSheet({
      title: `Delete \u201C${esc(pTitle(p))}\u201D?`, text: `Its ${plural(st.count, 'expense')} (${money(st.total, p.currency)} ${p.currency}) will be removed from this iPhone.`, ok: 'Delete period', danger: true,
      onOk: () => { const before = JSON.stringify(S); S.periods = S.periods.filter(x => x !== p); persist(); ui.detail = null; ui.tab = 'periods'; render(); withUndo('Period deleted', before); }
    });
  },

  pdf(el) {
    const p = byId(el.dataset.id);
    if (!p) return;
    const e = p.end == null ? Date.now() : p.end;
    exportPdf(() => periodPdfData(p), `My Spending report ${dateKey(p.start)} to ${dateKey(e)}.pdf`);
  },
  pdfYear(el) { const y = +el.dataset.y, c = el.dataset.c; exportPdf(() => yearPdfData(y, c), `My Spending ${y} review.pdf`); },
  pdfShare() { if (pdfFile) shareFile(pdfFile.blob, pdfFile.name, 'application/pdf'); },

  year(el) { const y = +el.dataset.y; if (y) { ui.year = y; ui.month = null; render(); } },
  ycur(el) { ui.ycur = el.dataset.c; ui.month = null; render(); },
  month(el) { ui.month = +el.dataset.m; const y = window.scrollY; render(); window.scrollTo(0, y); },

  currency() {
    const p = cur();
    openCurrency(p.currency, code => {
      if (code === p.currency) return;
      const apply = () => { p.currency = code; persist(); render(); toast(`Currency set to ${code}`); };
      if (p.items.length) confirmSheet({ title: `Switch to ${code}?`, text: `The ${plural(p.items.length, 'expense')} already in this period will show in ${esc(curName(code))}. Nothing is converted.`, ok: `Use ${code}`, onOk: apply });
      else apply();
    });
  },
  pickCur(el) { const e = topSheet(); const fn = e && e.onPick; const code = el.dataset.code; closeSheet(); if (fn) fn(code); },
  backup() { backupNow(); },
  snooze() { S.settings.snoozeUntil = Date.now() + 3 * DAY; write(); render(); },
  restore() { pickRestore(); },
  restoreOk() {
    const e = topSheet();
    if (!e || !e.data) return;
    const data = e.data, hadData = countItems(S) > 0, before = JSON.stringify(S);
    closeAll();
    S = data;
    persist(); askPersistent();
    ui.tab = 'home'; ui.detail = null; ui.year = null; ui.ycur = null;
    render(); window.scrollTo(0, 0);
    if (hadData) withUndo('Backup restored', before); else toast('Backup restored');
  },
  csv() { csvExport(); },
  erase() {
    const n = countItems(S);
    confirmSheet({
      title: 'Erase all data?', text: `This deletes ${plural(n, 'expense')} and ${plural(S.periods.length, 'period')} from this iPhone. Make a backup first if you might need them.`, ok: 'Erase everything', danger: true,
      onOk: () => { const before = JSON.stringify(S); S = blank(); write(); ui.tab = 'home'; ui.detail = null; render(); window.scrollTo(0, 0); withUndo('All data erased', before); }
    });
  },

  obCur(el) { ob.start = ($('#obStart') || {}).value || ob.start; ob.currency = el.dataset.code; render(); },
  obMore() { ob.start = ($('#obStart') || {}).value || ob.start; openCurrency(ob.currency, code => { ob.currency = code; render(); }); },
  obGo() {
    const v = ($('#obStart') || {}).value || dateKey(Date.now());
    let start = parseDate(v, '00:00') || Date.now();
    if (start > Date.now()) start = Date.now();
    S = blank();
    S.periods.push({ id: uid(), name: '', start: sod(start), end: null, currency: ob.currency, items: [] });
    persist(); askPersistent();
    ui.tab = 'home';
    render(); window.scrollTo(0, 0);
    toast('You\u2019re all set. Tap + to add an expense.');
  },
  browserOk() { uiPrefs.browserOk = true; saveUiPrefs(); render(); }
};

function openCurrency(selected, onPick) {
  const all = allCurrencies();
  const favs = FAV.map(c => all.find(x => x.code === c) || { code: c, name: curName(c) });
  const others = all.filter(x => !FAV.includes(x.code)).sort((a, b) => a.name.localeCompare(b.name));
  const row = x => `<button class="li tap" data-act="pickCur" data-code="${x.code}" data-q="${esc((x.code + ' ' + x.name).toLowerCase())}"><span class="cur-code">${x.code}</span><span class="li-body"><span class="li-name">${esc(x.name)}</span></span>${x.code === selected ? `<span class="tick">${ic('check', 20, 2.4)}</span>` : ''}</button>`;
  openSheet(`<span class="handle" aria-hidden="true"></span><div class="sh-row"><h2 class="sh-title">Currency</h2><button class="sh-x" data-act="close" aria-label="Close">${ic('x', 20, 2.2)}</button></div>
    <div class="cur-search"><input id="curSearch" class="field" type="search" placeholder="Search, e.g. euro or SAR" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
    <div class="cur-list"><p class="cur-group" data-g="fav">Favorites</p><div class="list">${favs.map(row).join('')}</div>
    <p class="cur-group" data-g="all">All currencies</p><div class="list">${others.map(row).join('')}</div></div>`, { kind: 'currency', onPick, tall: true });
}
function filterCurrencies(q) {
  q = q.trim().toLowerCase();
  const e = topSheet();
  if (!e) return;
  $$('.cur-list [data-q]', e.el).forEach(b => { b.hidden = !!q && !b.dataset.q.includes(q); });
  $$('.cur-group', e.el).forEach(h => { h.hidden = !!q; });
}

/* ---------------- events ---------------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.act];
  if (!fn) return;
  e.preventDefault();
  fn(el, e);
});
document.addEventListener('keydown', e => {
  const t = e.target;
  if (e.key === 'Enter' && t && t.matches && t.matches('[role="button"][data-act]')) { e.preventDefault(); t.click(); return; }
  if (e.key === 'Escape' && stack.length) { closeSheet(); return; }
  const tp = topSheet();
  if (!tp || tp.kind !== 'add' || !addState) return;
  if (t && t.tagName === 'INPUT') {
    if (e.key === 'Enter') { e.preventDefault(); t.blur(); }
    return;
  }
  if (/^\d$/.test(e.key)) keyPress(e.key);
  else if (e.key === '.' || e.key === ',') keyPress('.');
  else if (e.key === 'Backspace') { e.preventDefault(); keyPress('back'); }
  else if (e.key === 'Enter') saveItem();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'note' && addState) addState.note = t.value;
  else if (t.id === 'curSearch') filterCurrencies(t.value);
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'obStart') ob.start = t.value;
  else if (t.id === 'fileIn' && t.files && t.files[0]) readRestore(t.files[0]);
});
document.addEventListener('focusout', e => {
  if (e.target && e.target.id === 'note' && stack.length) setTimeout(() => window.scrollTo(0, lockY), 60);
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && !stack.length && S) render(); });

/* ---------------- boot ---------------- */
function buildTabbar() {
  const tab = (id, label, icon) => `<button class="tab" data-act="tab" data-tab="${id}">${ic(icon, 24)}<span>${label}</span></button>`;
  $('#tabbar').innerHTML = tab('home', 'Home', 'home') + tab('periods', 'Periods', 'calendar') +
    `<button class="tab-add" data-act="add" aria-label="Add expense">${ic('plus', 28, 2.4)}</button>` +
    tab('insights', 'Insights', 'chart') + tab('settings', 'Settings', 'sliders');
}
function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (had) toast('My Spending was updated.', { action: () => location.reload(), label: 'Reload', ms: 12000 });
    had = true;
  });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
function boot() {
  S = load();
  buildTabbar();
  render();
  if (!storageOK) infoSheet('Storage is blocked', 'This browser isn\u2019t letting My Spending save data. Open it from the Home Screen icon, or turn off Private Browsing.');
  if (S.periods.length) askPersistent();
  registerSW();
}
window.__ms = { get state() { return S; }, render, version: VERSION };
boot();
})();
