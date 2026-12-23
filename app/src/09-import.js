/* ---------------- import from another app (CSV or PDF) ----------------
 * Reads exports from other spending apps: finds the date, amount, category, note and currency columns
 * (English or Arabic headers, or by looking at the values), skips income and transfers, creates missing
 * categories with the same names, puts entries into existing periods or new monthly periods, skips
 * entries that are already in the app, and can be undone. */
let importState = null;
const AR_DIGITS = /[٠-٩۰-۹]/g;
const BIDI = /[‎‏؜‪-‮⁦-⁩﻿]/g;
const toAscii = s => String(s == null ? '' : s).replace(BIDI, '').replace(AR_DIGITS, d => String((d.charCodeAt(0) & 0xF) % 10)).replace(/٫/g, '.').replace(/٬/g, ',');
const MONTH_WORDS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
  'يناير': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'ابريل': 4, 'إبريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7, 'أغسطس': 8, 'اغسطس': 8,
  'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12,
  'كانون الثاني': 1, 'شباط': 2, 'آذار': 3, 'اذار': 3, 'نيسان': 4, 'أيار': 5, 'ايار': 5, 'حزيران': 6, 'تموز': 7, 'آب': 8, 'اب': 8,
  'أيلول': 9, 'ايلول': 9, 'تشرين الأول': 10, 'تشرين الاول': 10, 'تشرين الثاني': 11, 'كانون الأول': 12, 'كانون الاول': 12
};
const MONTH_RE = new RegExp('(?:^|[^a-z])(' + Object.keys(MONTH_WORDS).sort((a, b) => b.length - a.length).map(k => k.replace(/ /g, '\\s+')).join('|') + ')(?![a-z])', 'i');
const mk = (y, m, d) => {
  if (y < 100) y += 2000;
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) return null;
  const t = new Date(y, m - 1, d, 12).getTime();
  return new Date(t).getDate() === d ? t : null;
};
// order: 'dmy' or 'mdy' for numeric dates like 05/06/2026
function parseDateStr(raw, order = 'dmy') {
  const s = toAscii(raw).trim();
  if (!s) return null;
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  if (m) return mk(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?!\d)/.exec(s);
  if (m) { const a = +m[1], b = +m[2]; return order === 'mdy' ? mk(+m[3], a, b) : mk(+m[3], b, a); }
  const mw = MONTH_RE.exec(s);
  if (mw) {
    const mon = MONTH_WORDS[mw[1].toLowerCase().replace(/\s+/g, ' ')];
    const at = s.indexOf(mw[1], mw.index);
    const rest = (s.slice(0, at) + ' ' + s.slice(at + mw[1].length)).replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ').replace(/[^\d]+/g, ' ').trim().split(' ').filter(Boolean).map(Number);
    const y = rest.find(v => v >= 1990 && v <= 2100);
    const d = rest.find(v => v >= 1 && v <= 31 && v !== y);
    if (d && y) return mk(y, mon, d);
    if (d && !y) return mk(thisYear(), mon, d);
  }
  if (/^\d{5}(\.\d+)?$/.test(s)) {           // spreadsheet serial day number
    const v = +s;
    if (v > 32000 && v < 60000) { const t = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * DAY); return mk(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  }
  return null;
}
// decimal: '.' or ',' (the file's decimal mark), 'none' (only whole numbers: dots and commas group thousands), or undefined (guess per value)
function parseAmount(raw, decimal) {
  let s = toAscii(raw).trim();
  if (!s) return null;
  const neg = /^\(.*\)$/.test(s) || /^[-−–]/.test(s) || /[-−–]$/.test(s) || /^[^\d]*[-−]\s*[\d.,]/.test(s);
  s = s.replace(/[^\d.,]/g, '');
  if (!s || !/\d/.test(s)) return null;
  if (decimal === '.') s = (s.match(/\./g) || []).length > 1 ? s.replace(/[.,]/g, '') : s.replace(/,/g, '');
  else if (decimal === ',') s = (s.match(/,/g) || []).length > 1 ? s.replace(/[.,]/g, '') : s.replace(/\./g, '').replace(',', '.');
  else if (decimal === 'none') s = s.replace(/[.,]/g, '');
  else {
    const ld = s.lastIndexOf('.'), lc = s.lastIndexOf(',');
    if (ld >= 0 && lc >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (lc >= 0) { const dec = s.length - lc - 1; s = ((s.match(/,/g) || []).length === 1 && dec !== 3) ? s.replace(',', '.') : s.replace(/,/g, ''); }
    else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  }
  const v = parseFloat(s);
  if (!Number.isFinite(v)) return null;
  return neg ? -v : v;
}
// which decimal mark a column of amounts uses
function decimalOf(values) {
  let dot = 0, com = 0;
  for (const raw of values) {
    const v = toAscii(raw).replace(/\D+$/, '').trim();
    if (/\d\.\d{1,2}$/.test(v) || /\d\.\d{4,}$/.test(v)) dot++;
    if (/\d,\d{1,2}$/.test(v) || /\d,\d{4,}$/.test(v)) com++;
  }
  if (dot && !com) return '.';
  if (com && !dot) return ',';
  if (!dot && !com) return 'none';
  return undefined;
}
// read a text file whatever its encoding (UTF-8, UTF-16 from Excel, or old Arabic/Western Windows files)
async function readText(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const dec = (enc, b = buf) => new TextDecoder(enc).decode(b);
  if (buf[0] === 0xFF && buf[1] === 0xFE) return dec('utf-16le', buf.subarray(2));
  if (buf[0] === 0xFE && buf[1] === 0xFF) return dec('utf-16be', buf.subarray(2));
  let zeros = 0;
  const n = Math.min(buf.length, 2000);
  for (let i = 0; i < n; i++) if (buf[i] === 0) zeros++;
  if (n && zeros > n / 5) return dec(buf[0] === 0 ? 'utf-16be' : 'utf-16le');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch (e) {
    let high = 0;
    for (let i = 0; i < buf.length; i++) if (buf[i] > 127) high++;
    try {
      const ar = dec('windows-1256');
      const arabic = (ar.match(/[ء-ي]/g) || []).length;
      if (arabic >= high * 0.5) return ar;
    } catch (e2) { /* not supported */ }
    try { return dec('windows-1252'); } catch (e3) { return dec('utf-8'); }
  }
}
function parseCSV(text) {
  text = String(text).replace(/^﻿/, '');
  let delim = null;
  const sep = /^sep=(.)\r?\n/i.exec(text);
  if (sep) { delim = sep[1]; text = text.slice(sep[0].length); }
  if (!delim) {
    // the delimiter that splits the first lines into the same number of columns
    const lines = text.split(/\r?\n/).filter(l => l.trim()).slice(0, 12);
    let best = ',', bestScore = -1;
    for (const d of [',', ';', '\t', '|']) {
      const counts = lines.map(l => l.replace(/"[^"]*"/g, '').split(d).length - 1);
      const freq = {};
      for (const c of counts) if (c > 0) freq[c] = (freq[c] || 0) + 1;
      const top = Object.keys(freq).sort((a, b) => freq[b] - freq[a] || b - a)[0];
      const score = top ? freq[top] * 100 + +top : -1;
      if (score > bestScore) { bestScore = score; best = d; }
    }
    delim = best;
  }
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"' && cell.trim() === '') { q = true; cell = ''; }
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(c => c !== ''));
}

/* PDF: read text with pdf.js, rebuild lines and columns */
let pdfReadLib = null;
function loadPdfRead() {
  if (!pdfReadLib) {
    pdfReadLib = import('./pdfread.js').then(m => {
      const lib = m.GlobalWorkerOptions ? m : (m.default || m);
      lib.GlobalWorkerOptions.workerSrc = new URL('pdfread-worker.js', location.href).href;
      return lib;
    }).catch(e => { pdfReadLib = null; throw new Error('Couldn’t load the PDF reader. Open the app once while online, then try again.'); });
  }
  return pdfReadLib;
}
async function pdfRows(file) {
  const lib = await loadPdfRead();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, disableFontFace: true }).promise;
  const lines = [];
  for (let i = 1; i <= Math.min(doc.numPages, 300); i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    const items = tc.items.filter(t => t.str && t.str.trim()).map(t => ({ s: t.str.trim(), x: t.transform[4], y: t.transform[5], w: t.width || 0 }));
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    let ln = null;
    for (const it of items) {
      if (!ln || Math.abs(ln.y - it.y) > 3) { ln = { y: it.y, page: i, items: [] }; lines.push(ln); }
      ln.items.push(it);
    }
  }
  // merge pieces that touch each other into one cell
  const cellsOf = l => {
    const its = l.items.sort((a, b) => a.x - b.x), out = [];
    for (const it of its) {
      const last = out[out.length - 1];
      if (last && it.x - (last.x + last.w) < 4) { last.s += (it.x - (last.x + last.w) > 1 ? ' ' : '') + it.s; last.w = it.x + it.w - last.x; }
      else out.push({ s: it.s, x: it.x, w: it.w });
    }
    return out;
  };
  const cl = lines.map(cellsOf);
  // use a header line to set columns, when there is one
  let hi = -1, best = 0;
  cl.forEach((cells, i) => { const sc = headerScore(cells.map(c => c.s)); if (sc > best) { best = sc; hi = i; } });
  if (best >= 2) {
    const cols = cl[hi].map(c => ({ x: c.x, mid: c.x + c.w / 2, name: c.s }));
    const rows = [cols.map(c => c.name)];
    for (let i = hi + 1; i < cl.length; i++) {
      if (headerScore(cl[i].map(c => c.s)) >= 2) continue;   // repeated header on later pages
      const r = new Array(cols.length).fill('');
      for (const c of cl[i]) {
        let k = 0, dist = Infinity;
        cols.forEach((col, j) => { const d = Math.min(Math.abs(c.x - col.x), Math.abs(c.x + c.w / 2 - col.mid)); if (d < dist) { dist = d; k = j; } });
        r[k] = r[k] ? r[k] + ' ' + c.s : c.s;
      }
      rows.push(r);
    }
    return rows;
  }
  return cl.map(cells => cells.map(c => c.s));
}

/* which column is which: exact header names first, then headers that contain a known word */
const HDR = {
  date: { exact: ['date', 'day', 'datetime', 'date time', 'date & time', 'date and time', 'transaction date', 'booking date', 'posted', 'posted date', 'time', 'timestamp', 'created', 'التاريخ', 'تاريخ', 'اليوم', 'التاريخ والوقت'], re: /(date|التاريخ|تاريخ)/i },
  amount: { exact: ['amount', 'value', 'price', 'cost', 'sum', 'expense', 'expenses', 'expense amount', 'debit', 'debit amount', 'spent', 'paid', 'outflow', 'withdrawal', 'المبلغ', 'مبلغ', 'القيمة', 'قيمة', 'المصروف', 'المصروفات', 'السعر', 'المدفوع'], re: /(amount|value|price|cost|debit|paid|spent|outflow|withdraw|المبلغ|مبلغ|القيمة|قيمة|المصروف|السعر)/i },
  category: { exact: ['category', 'categories', 'category name', 'group', 'الفئة', 'الفئه', 'التصنيف', 'تصنيف', 'القسم', 'البند', 'الصنف', 'الفئات'], re: /(categor|group|class|الفئة|الفئه|التصنيف|تصنيف|القسم|البند|الصنف)/i },
  note: { exact: ['note', 'notes', 'memo', 'description', 'details', 'title', 'name', 'payee', 'merchant', 'comment', 'comments', 'remarks', 'item', 'ملاحظة', 'ملاحظات', 'الملاحظات', 'الوصف', 'وصف', 'البيان', 'تفاصيل', 'التفاصيل'], re: /(note|memo|descr|detail|title|payee|merchant|comment|remark|item|ملاحظ|الوصف|وصف|البيان|تفاصيل)/i },
  currency: { exact: ['currency', 'curr', 'ccy', 'currency code', 'العملة', 'عملة'], re: /^(currency|العملة)/i },
  type: { exact: ['type', 'kind', 'transaction type', 'income/expense', 'expense/income', 'in/out', 'direction', 'النوع', 'نوع', 'نوع العملية', 'نوع الحركة'], re: /^(type|النوع)$/i },
  income: { exact: ['income', 'credit', 'deposit', 'inflow', 'income amount', 'credit amount', 'الدخل', 'دخل', 'ايراد', 'إيراد', 'وارد'], re: /^(income|credit|deposit|inflow)( amount)?$/i },
  transfer: { exact: ['transfer', 'is transfer', 'تحويل'], re: /^transfer$/i }
};
const HDR_KEYS = ['date', 'currency', 'type', 'transfer', 'income', 'category', 'amount', 'note'];
const normH = h => toAscii(h).trim().toLowerCase().replace(/[\s_]+/g, ' ').replace(/\s*\(.*\)\s*$/, '');
const headerKey = h => {
  const n = normH(h);
  if (!n) return null;
  for (const k of HDR_KEYS) if (HDR[k].exact.includes(n)) return k;
  for (const k of HDR_KEYS) if (HDR[k].re.test(n)) return k;
  return null;
};
function headerScore(cells) {
  const found = new Set(cells.map(headerKey).filter(k => k && ['date', 'amount', 'category', 'note', 'currency'].includes(k)));
  return found.size;
}
let curSet = null;
const knownCur = c => { if (!curSet) curSet = new Set(allCurrencies().map(x => x.code)); return curSet.has(c); };
// currency written next to the amount, e.g. "USD 12.50", "$12.50", "50 ج.م"
function curInAmount(raw) {
  const s = String(raw || '');
  const iso = /(?:^|[^A-Za-z])([A-Z]{3})(?![A-Za-z])/.exec(s);
  if (iso && knownCur(iso[1])) return iso[1];
  if (/E£|ج\.?\s?م|جنيه/.test(s)) return 'EGP';
  if (/د\.?\s?ع|دينار عراقي/.test(s)) return 'IQD';
  if (/\$/.test(s)) return 'USD';
  if (/€/.test(s)) return 'EUR';
  return '';
}
function analyze(rows, fileName) {
  if (!rows.length) return null;
  let hi = -1, best = 0;
  rows.slice(0, 20).forEach((r, i) => { const sc = headerScore(r); if (sc > best) { best = sc; hi = i; } });
  const width = Math.max(...rows.map(r => r.length));
  const header = best >= 2 ? rows[hi] : null;
  const body = (best >= 2 ? rows.slice(hi + 1) : rows).map(r => { const x = r.slice(); while (x.length < width) x.push(''); return x; });
  const col = { date: -1, amount: -1, category: -1, note: -1, currency: -1, type: -1, income: -1, transfer: -1, note2: -1 };
  if (header) {
    const n = header.map(normH);
    n.forEach((h, i) => { for (const k of HDR_KEYS) if (col[k] < 0 && HDR[k].exact.includes(h)) { col[k] = i; break; } });
    n.forEach((h, i) => {
      if (!h || Object.values(col).includes(i)) return;
      for (const k of HDR_KEYS) if (col[k] < 0 && HDR[k].re.test(h)) { col[k] = i; break; }
    });
    // a second text column (e.g. Payee next to Note) fills in notes that are empty
    if (col.note >= 0) n.forEach((h, i) => { if (col.note2 < 0 && h && !Object.values(col).includes(i) && (HDR.note.exact.includes(h) || HDR.note.re.test(h))) col.note2 = i; });
  }
  const sample = body.slice(0, 300);
  const share = (i, f) => { let n = 0, t = 0; for (const r of sample) { if (!r[i]) continue; t++; if (f(r[i])) n++; } return t ? n / t : 0; };
  const taken = () => Object.values(col).filter(v => v >= 0);
  // a header column that has no dates in it is not the date column
  if (col.date >= 0 && share(col.date, v => parseDateStr(v) || parseDateStr(v, 'mdy')) < 0.3) col.date = -1;
  if (col.date < 0) {
    let b = -1, bs = 0.5;
    for (let i = 0; i < width; i++) { if (taken().includes(i)) continue; const s = share(i, v => parseDateStr(v) || parseDateStr(v, 'mdy')); if (s > bs) { bs = s; b = i; } }
    col.date = b;
  }
  if (col.amount >= 0 && share(col.amount, v => parseAmount(v) != null) < 0.3) col.amount = -1;
  if (col.amount < 0) {
    let b = -1, bs = 0.6;
    for (let i = 0; i < width; i++) {
      if (taken().includes(i)) continue;
      const s = share(i, v => parseAmount(v) != null && !parseDateStr(v));
      if (s > bs || (s === bs && b >= 0 && i > b)) { bs = s; b = i; }
    }
    col.amount = b;
  }
  if (col.currency < 0) {
    for (let i = 0; i < width; i++) { if (!taken().includes(i) && share(i, v => /^[A-Z]{3}$/.test(v.trim())) > 0.8) { col.currency = i; break; } }
  }
  const textCols = [];
  for (let i = 0; i < width; i++) {
    if (taken().includes(i)) continue;
    const vals = sample.map(r => r[i]).filter(Boolean);
    if (vals.length < Math.min(3, sample.length) * 0.5) continue;
    if (share(i, v => parseAmount(v) != null && !/[A-Za-z؀-ۿ]/.test(v)) > 0.7) continue;
    if (share(i, v => parseDateStr(v)) > 0.5) continue;
    const distinct = new Set(vals.map(v => v.toLowerCase())).size;
    textCols.push({ i, distinct, ratio: distinct / vals.length });
  }
  if (col.category < 0 && textCols.length) {
    const known = new Set(S.categories.map(c => c.name.toLowerCase()));
    const scored = textCols.map(t => ({ t, hit: share(t.i, v => known.has(v.trim().toLowerCase())) }));
    scored.sort((a, b) => b.hit - a.hit || a.t.ratio - b.t.ratio);
    const pick = scored[0];
    if (pick.hit > 0.2 || (textCols.length > 1 && pick.t.ratio < 0.6) || (textCols.length === 1 && pick.t.distinct <= 25 && pick.t.ratio < 0.5)) col.category = pick.t.i;
  }
  if (col.note < 0) {
    const rest = textCols.filter(t => t.i !== col.category).sort((a, b) => b.distinct - a.distinct);
    if (rest.length) col.note = rest[0].i;
  }
  if (col.date < 0 || col.amount < 0) return { error: col.date < 0 ? 'date' : 'amount', fileName, header };
  // day/month order for numeric dates: look at every row
  let order = 'dmy', sure = false;
  for (const r of body) {
    const m = /^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(toAscii(r[col.date]).trim());
    if (!m) continue;
    if (+m[1] > 12) { order = 'dmy'; sure = true; break; }
    if (+m[2] > 12) { order = 'mdy'; sure = true; break; }
  }
  const numericDates = body.some(r => /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/.test(toAscii(r[col.date]).trim()));
  const amountVals = body.map(r => r[col.amount]).filter(Boolean);
  const decimal = decimalOf(amountVals);
  // currency written in the amounts, when there is no currency column
  let fileCur = mainCur();
  if (col.currency < 0) {
    const cnt = {};
    for (const v of amountVals.slice(0, 300)) { const c = curInAmount(v); if (c) cnt[c] = (cnt[c] || 0) + 1; }
    const top = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0];
    if (top && cnt[top] >= amountVals.slice(0, 300).length * 0.5) fileCur = top;
  }
  return { fileName, header, body, col, order, orderSure: sure || !numericDates, numericDates, decimal, mode: 'current', includePositive: false, fileCur };
}
const INCOME_RE = /^(i|in|\+|income|incomes|credit|deposit|inflow|refund|salary|دخل|الدخل|ايراد|إيراد|ايرادات|إيرادات|وارد)$/i;
const INCOME_IN = /(^|[^a-z])(income|deposit)([^a-z]|$)|دخل|ايراد|إيراد/i;
const TRANSFER_RE = /^(t|transfer|transfer-in|transfer-out|تحويل)$/i;
const TRANSFER_IN = /(transfer|تحويل)/i;
// turn the analyzed table into clean rows using the current options
function buildRows(a) {
  const out = [];
  let incomeSkipped = 0, transfers = 0, bad = 0, total = 0;
  const amounts = a.body.map(r => parseAmount(r[a.col.amount], a.decimal));
  const hasNeg = amounts.some(v => v != null && v < 0), hasPos = amounts.some(v => v != null && v > 0);
  const hasType = a.col.type >= 0 && a.body.some(r => String(r[a.col.type] || '').trim());
  // without a type column, minus = expense and plus = income when the file has both
  const signMode = !hasType && hasNeg && hasPos ? 'neg' : 'abs';
  a.body.forEach((r, i) => {
    if (!r.some(Boolean)) return;
    total++;
    const ts = parseDateStr(r[a.col.date], a.order);
    let v = amounts[i];
    if (hasType) {
      const t = toAscii(r[a.col.type]).trim().toLowerCase();
      if (TRANSFER_RE.test(t) || TRANSFER_IN.test(t)) { transfers++; return; }
      if (INCOME_RE.test(t) || INCOME_IN.test(t)) { incomeSkipped++; return; }
    }
    if (a.col.transfer >= 0 && /^(true|yes|1|نعم)$/i.test(String(r[a.col.transfer]).trim())) { transfers++; return; }
    if (ts && (v == null || v === 0) && a.col.income >= 0 && parseAmount(r[a.col.income], a.decimal)) { incomeSkipped++; return; }
    if (!ts || v == null || v === 0) { bad++; return; }
    if (signMode === 'neg' && v > 0 && !a.includePositive) { incomeSkipped++; return; }
    v = Math.abs(v);
    let code = a.col.currency >= 0 ? toAscii(r[a.col.currency]).trim().toUpperCase() : '';
    if (!okCode(code)) code = (a.col.currency < 0 && curInAmount(r[a.col.amount])) || a.fileCur;
    const cents = zeroDec(code) ? Math.round(v) * 100 : Math.round(v * 100);
    if (!(cents > 0) || cents > MAX_AMT) { bad++; return; }
    const cat = a.col.category >= 0 ? String(r[a.col.category] || '').replace(BIDI, '').trim().replace(/\s+/g, ' ').slice(0, 30) : '';
    const txt = c => (c >= 0 ? String(r[c] || '').replace(BIDI, '').trim().replace(/\s+/g, ' ') : '');
    const note = (txt(a.col.note) || txt(a.col.note2)).slice(0, 120);
    out.push({ ts, cents, code, cat: cat || 'Other', note });
  });
  out.sort((x, y) => x.ts - y.ts);
  return { rows: out, total, incomeSkipped, transfers, bad, signMode };
}
// English words count from their first letter, so "transportation" is not a sport and "business" is not a bus
const ICON_GUESS = [
  [/\bpharm|صيدل|دواء/i, 'pill'], [/\b(doctor|medic|clinic|hospital|health)|طبيب|علاج|مستشفى|صحة/i, 'steth'], [/\b(gym|sport|fitness)|رياضة|جيم/i, 'dumbbell'],
  [/\bgift|هدي/i, 'gift'], [/\b(kid|child|baby|school)|اطفال|أطفال|طفل/i, 'baby'], [/\bparking|\bgarage|موقف|مواقف|كراج/i, 'parking'],
  [/\b(hotel|hostel|accommodation|lodging|airbnb)|فندق|اقامة|إقامة|سكن/i, 'bed'], [/\b(rent|house|home)|ايجار|إيجار|بيت|منزل/i, 'house'],
  [/\b(internet|wi-?fi)|انترنت|إنترنت/i, 'wifi'], [/\b(phone|mobile)|هاتف|موبايل|جوال/i, 'phone'], [/\b(taxi|uber|careem|cars?\b)|تكسي|تاكسي|سيارة/i, 'car'],
  [/\b(travel|trip|flight)|سفر|طيران|رحلة/i, 'plane'], [/\b(food|restaurant|lunch|dinner)|مطعم|اكل|أكل|طعام/i, 'utensils'],
  [/\b(grocer|super ?market|market)|سوبر|بقال|خضار/i, 'cart'], [/\belectric|كهرباء/i, 'zap'], [/\bwater|ماء|مياه/i, 'droplet'], [/\bgas\b|غاز/i, 'flame'],
  [/\b(fuel|petrol|gasoline|benzin)|بنزين|وقود/i, 'fuel'], [/\b(cloth|shirt)|ملابس/i, 'shirt'], [/\b(coffee|cafe|café)|قهوة|كافيه/i, 'coffee'], [/\bshop|تسوق/i, 'bag'],
  [/\b(book|educat|course|study)|تعليم|كتب|دراسة/i, 'book'], [/\b(cinema|movie|fun\b|entertain)|سينما|ترفيه/i, 'clapper'], [/\b(pets?\b|cats?\b|dogs?\b)|حيوان/i, 'paw'],
  [/\bbill|فاتور/i, 'receipt'], [/\b(bus(es)?\b|metro|train\b|transport|transit)|مترو|قطار|باص|مواصلات|نقل/i, 'bus'], [/\b(beauty|salon|hair|barber)|حلاق|صالون/i, 'scissors'], [/\b(repair|fix)|تصليح/i, 'wrench']
];
const guessIcon = name => { for (const [re, icon] of ICON_GUESS) if (re.test(name)) return icon; return 'tag'; };
// once: categories that an earlier import left with the plain tag, or gave a wrong icon (transportation got the one for sports)
function fixIcons() {
  if (S.settings.iconFix) return;
  S.settings.iconFix = true;
  let n = 0;
  for (const c of S.categories) {
    if (c.icon !== 'tag' && !(c.icon === 'dumbbell' && /transport/i.test(c.name))) continue;
    const g = guessIcon(c.name);
    if (g !== c.icon && g !== 'tag') { c.icon = g; n++; }
  }
  if (n) persist(); else write();
}
// palette colors for new categories: unused colors first, the same in the preview and the import
function newCatColors(n) {
  const used = new Set(S.categories.map(c => c.color)), out = [];
  for (let i = 0, k = 0; i < n; i++) {
    let color = PAL.findIndex((x, j) => j !== 13 && !used.has(j));
    if (color < 0) color = (k++ * 5 + 1) % 13;
    used.add(color);
    out.push(color);
  }
  return out;
}
// where each entry goes: an existing period that covers its date, or a new period (by month, or one for all).
// New periods never overlap existing ones. Used by the preview and by the import, so both agree.
function placement(rows, mode) {
  const now = Date.now();
  if (mode === 'current') {
    const c = cur();
    const first = rows.length ? Math.min(...rows.map(r => sod(r.ts))) : null;
    return { into: new Map(rows.length ? [[c.id, rows.slice()]] : []), fresh: [], moveStart: first != null && first < sod(c.start) ? first : null };
  }
  const periods = S.periods.map(p => ({ p, a: sod(p.start), b: p.end == null ? Infinity : sod(p.end) }));
  const into = new Map(), left = [];
  for (const r of rows) {
    const d = sod(r.ts);
    const hit = periods.find(x => x.a <= d && d <= x.b);
    if (hit) { if (!into.has(hit.p.id)) into.set(hit.p.id, []); into.get(hit.p.id).push(r); }
    else left.push(r);
  }
  const groups = new Map();
  for (const r of left) {
    const t = new Date(r.ts), k = mode === 'single' ? 'all' : `${t.getFullYear()}-${t.getMonth()}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  const fresh = [];
  for (const [k, list] of groups) {
    list.sort((x, y) => x.ts - y.ts);
    // split where an existing period sits between two entries
    let run = [list[0]];
    const runs = [run];
    for (let i = 1; i < list.length; i++) {
      const a = sod(list[i - 1].ts), b = sod(list[i].ts);
      if (periods.some(x => x.a > a && x.a < b)) { run = [list[i]]; runs.push(run); } else run.push(list[i]);
    }
    for (const rr of runs) {
      const lo = sod(rr[0].ts), hi = sod(rr[rr.length - 1].ts);
      let start = lo, end = hi + DAY - 1;
      if (k !== 'all' && runs.length === 1) {
        const t = new Date(lo), ms = new Date(t.getFullYear(), t.getMonth(), 1).getTime(), me = new Date(t.getFullYear(), t.getMonth() + 1, 1).getTime() - 1;
        if (!periods.some(x => x.a <= me && x.b >= ms)) { start = ms; end = Math.min(me, Math.max(now, end)); }
      }
      fresh.push({ start, end, rows: rr });
    }
  }
  fresh.sort((x, y) => x.start - y.start);
  return { into, fresh };
}
function importPlan() {
  const a = importState;
  const b = buildRows(a);
  const byName = new Map(S.categories.map(c => [c.name.toLowerCase(), c]));
  const newCats = [], seenNew = new Set(), existing = new Set(), catCount = Object.create(null);   // keyed by names from the file
  for (const r of b.rows) {
    const k = r.cat.toLowerCase();
    catCount[k] = (catCount[k] || 0) + 1;
    if (byName.has(k)) existing.add(byName.get(k).name);
    else if (!seenNew.has(k)) { seenNew.add(k); newCats.push(r.cat); }
  }
  // duplicates: same day, amount, currency, category and note as an expense already in the app
  const keyOf = (ts, cents, code, cat, note) => [dateKey(ts), cents, code, cat.toLowerCase(), note.toLowerCase()].join('|');
  const have = new Set();
  for (const p of S.periods) for (const it of p.items) have.add(keyOf(it.ts, it.oc ? it.oa : it.amt, it.oc || p.currency, catName(it.cat), it.note));
  let dups = 0;
  const fresh = b.rows.filter(r => { const k = keyOf(r.ts, r.cents, r.code, r.cat, r.note); if (have.has(k)) { dups++; return false; } return true; });
  const place = placement(fresh, a.mode);
  // entries in another currency need an exchange rate
  const target = new Map();
  for (const [pid, list] of place.into) for (const r of list) target.set(r, byId(pid).currency);
  for (const np of place.fresh) {
    const cnt = {};
    for (const r of np.rows) cnt[r.code] = (cnt[r.code] || 0) + 1;
    np.currency = cnt[mainCur()] ? mainCur() : Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0];
    for (const r of np.rows) target.set(r, np.currency);
  }
  const noRate = {};
  for (const r of fresh) { const t = target.get(r); if (r.code !== t && !getRate(r.code, t)) noRate[r.code] = (noRate[r.code] || 0) + 1; }
  return Object.assign(b, { newCats, catCount, existing: Array.from(existing), dups, fresh, place, target, noRate,
    first: b.rows.length ? b.rows[0].ts : null, last: b.rows.length ? b.rows[b.rows.length - 1].ts : null });
}
PAGES.importer = () => {
  const last = S.settings.imports[S.settings.imports.length - 1];
  const ok = (t, s) => `<div class="row set"><span class="okc">${ic('ccheck', 20, 2.2)}</span><span class="row-b"><span class="row-t">${t}</span><span class="row-s">${s}</span></span></div>`;
  return navBar('') + bigTitle('Import') +
    `<button class="drop" data-act="importPick"><span class="drop-ic">${ic('upload', 26, 2.2)}</span><b>Choose a file</b><span>CSV or PDF from Files, iCloud Drive<br>or an email attachment</span></button>` +
    groupLabel('Works with') + `<div class="list">${ok('CSV file', 'Best and most reliable')}${ok('PDF file', 'Only if it has real text, not a scan or photo')}</div>` +
    groupLabel('How it works') + `<div class="steps"><div class="stp"><span class="n">1</span><div class="tx">Pick the file you exported from your old app</div></div>
      <div class="stp"><span class="n">2</span><div class="tx">Check the preview: entries, dates and categories</div></div>
      <div class="stp"><span class="n">3</span><div class="tx">Import. Entries go into your current period, so they show on Home (or by month, if you choose). Categories that aren’t in the app yet are created with the same names as in your file. You can undo it later here.</div></div></div>` +
    (last ? groupLabel('Last import') + `<div class="list"><div class="row set"><span class="row-b"><span class="row-t">${esc(last.file || 'File')}</span><span class="row-s">${plural(last.count, 'entry', 'entries')} · ${fMDY(last.at)}</span></span>
      <button class="btn sm plain red" data-act="importUndo" data-id="${esc(last.id)}">Undo import</button></div></div>` : '');
};
async function importFile(file) {
  const name = file.name || 'file';
  const isPdf = /\.pdf$/i.test(name) || file.type === 'application/pdf';
  const fail = (t, x) => `${head(t, x)}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`;
  const entry = openSheet(`${head(isPdf ? 'Reading the PDF…' : 'Reading the file…')}<div class="spinner"></div>`, { kind: 'reading' });
  if (/\.(xlsx|xls|numbers|ods)$/i.test(name)) {
    if (entry.alive) entry.el.innerHTML = fail('This is a spreadsheet file', 'In your old app choose to export as CSV. Or open this file in Numbers or Excel and export it as CSV, then import that.');
    return;
  }
  if (file.size > MAX_FILE) { if (entry.alive) entry.el.innerHTML = fail('That file is too big', 'Export a shorter range of dates from your old app and try again.'); return; }
  let rows;
  try {
    rows = isPdf ? await pdfRows(file) : parseCSV(await readText(file));
  } catch (e) {
    if (entry.alive) entry.el.innerHTML = fail('Couldn’t read that file', esc(e && e.message && /PDF reader/.test(e.message) ? e.message : isPdf ? 'This PDF has no readable text (it may be a scan or a photo), or it’s protected. Try exporting CSV from your old app.' : 'Make sure it’s a CSV file.'));
    return;
  }
  let a = null;
  try { a = analyze(rows, name); } catch (e) { console.error(e); }
  if (!a || a.error) {
    if (entry.alive) entry.el.innerHTML = `${head('No expenses found', a && a.error === 'amount' ? 'I found dates but no amounts in this file.' : a && a.error === 'date' ? 'I couldn’t find a column with dates in this file.' : 'The file looks empty.')}
      <p class="fn">Try exporting it as CSV with a date and an amount on every row.</p><div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`;
    return;
  }
  importState = a;
  const plan = importPlan();
  if (!plan.rows.length) {
    if (entry.alive) entry.el.innerHTML = fail('No expenses found', plan.incomeSkipped || plan.transfers ? 'The file only has income or transfers.' : 'The file has rows, but none with both a date and an amount.');
    return;
  }
  closeSheet(entry);
  go('preview');
  // foreign amounts need exchange rates: get them now if they're missing
  if (Object.keys(plan.noRate).length && S.settings.rateAuto) refreshRates(true).then(() => { if (topPage() && topPage().page === 'preview') refresh(); }).catch(() => {});
}
PAGES.preview = () => {
  const a = importState;
  if (!a) return null;
  const plan = importPlan();
  const colName = k => a.col[k] >= 0 ? (a.header ? `column “${esc(a.header[a.col[k]])}”` : `column ${a.col[k] + 1}`) : null;
  const rowsFound = [['Date', colName('date')], ['Amount', colName('amount')], ['Category', colName('category')], ['Note', colName('note')], ['Currency', colName('currency')]];
  if (a.col.type >= 0) rowsFound.push(['Type', colName('type')]);
  let h = navBar('') + bigTitle('Preview');
  h += `<div class="filec"><span class="fi">${/\.pdf$/i.test(a.fileName) ? 'PDF' : 'CSV'}</span><span><b>${esc(a.fileName)}</b><span>${plural(plan.rows.length, 'expense')}${plan.first ? ` · ${rangeLabel(plan.first, plan.last)}` : ''}</span></span></div>`;
  // every row of the file is accounted for
  const lines = [[`Rows in the file`, plan.total], ['Expenses found', plan.rows.length]];
  if (plan.dups) lines.push(['Already in the app (skipped)', plan.dups]);
  if (plan.incomeSkipped) lines.push([`Income (skipped)`, plan.incomeSkipped]);
  if (plan.transfers) lines.push(['Transfers (skipped)', plan.transfers]);
  if (plan.bad) lines.push(['No date or amount (skipped)', plan.bad]);
  lines.push(['Will be imported', plan.fresh.length]);
  h += groupLabel('Summary') + `<div class="list">${lines.map(([k, v], i) => `<div class="row set"><span class="row-b"><span class="row-t">${k}</span></span><span class="row-v${i === lines.length - 1 ? ' ink' : ''}">${v.toLocaleString('en-US')}</span></div>`).join('')}</div>`;
  const nr = Object.keys(plan.noRate);
  if (nr.length) h += `<p class="warn">${nr.map(c => `${plural(plan.noRate[c], 'entry', 'entries')} in ${esc(c)}`).join(', ')} need an exchange rate, which isn’t loaded yet. Connect to the internet (rates load automatically), or set the rate in Settings › Exchange rates. Without a rate they’re skipped.</p>`;
  h += groupLabel('Found in your file') + `<div class="list">${rowsFound.map(([k, v]) => `<div class="row set"><span class="${v ? 'okc' : 'nok'}">${ic(v ? 'ccheck' : 'minus', 18, 2.2)}</span><span class="row-b"><span class="row-t">${k}</span></span><span class="row-v">${v || (k === 'Currency' ? `all ${esc(a.fileCur)}` : k === 'Category' ? 'all “Other”' : 'none')}</span></div>`).join('')}</div>`;
  if (a.col.currency < 0) h += `<div class="list mt"><button class="row set" data-act="importCur"><span class="row-b"><span class="row-t">Currency of the amounts</span></span><span class="row-v">${esc(a.fileCur)}</span>${chev()}</button></div>`;
  if (a.numericDates) h += `<div class="list mt"><div class="row set"><span class="row-b"><span class="row-t">Dates are</span><span class="row-s">e.g. ${esc(a.body.find(r => r[a.col.date])[a.col.date])}</span></span>
    <div class="seg sm">${[['dmy', 'Day/Month'], ['mdy', 'Month/Day']].map(([k, l]) => `<button data-act="importOrder" data-v="${k}" aria-pressed="${a.order === k}">${l}</button>`).join('')}</div></div></div>`;
  const colors = newCatColors(plan.newCats.length);
  if (plan.newCats.length) h += groupLabel(`New categories (${plan.newCats.length}, same names as your file)`) + `<div class="chips">${plan.newCats.map((n, i) => `<span class="chp"><i style="background:${PAL[colors[i]][1]}"></i><bdi>${esc(n)}</bdi> <small class="cnt">${plan.catCount[n.toLowerCase()]}</small></span>`).join('')}</div>`;
  if (plan.existing.length) h += footNote(`Matched to categories already in the app: ${plan.existing.map(esc).join(', ')}.`);
  h += groupLabel('Put the entries into') + `<div class="seg">${[['current', 'Current period'], ['monthly', 'By month'], ['single', 'One period']].map(([k, l]) => `<button data-act="importMode" data-v="${k}" aria-pressed="${a.mode === k}">${l}</button>`).join('')}</div>`;
  if (a.mode === 'current') {
    const c = cur();
    let t = `All ${plural(plan.fresh.length, 'entry', 'entries')} go into your current period, so they show on Home, like you added them one by one.`;
    if (plan.place.moveStart) t += ` Its start date moves from ${fMDY(c.start)} to <b>${fMDY(plan.place.moveStart)}</b>.`;
    const overlap = plan.place.moveStart ? savedList().filter(p => p.end >= plan.place.moveStart).length : 0;
    if (overlap) t += ` ${overlap === 1 ? '1 past period has' : `${overlap} past periods have`} dates inside that range.`;
    h += footNote(t);
  } else {
    const inExisting = Array.from(plan.place.into.values()).reduce((n, l) => n + l.length, 0);
    const parts = [];
    if (inExisting) parts.push(`${plural(inExisting, 'entry', 'entries')} go into ${plural(plan.place.into.size, 'period')} you already have`);
    if (plan.place.fresh.length) parts.push(`${plan.place.fresh.length === 1 ? '1 new period is' : `${plan.place.fresh.length} new periods are`} created${plan.place.fresh.length > 1 ? ` (${shortRange(plan.place.fresh[0].start, plan.place.fresh[plan.place.fresh.length - 1].end)})` : ''}`);
    if (parts.length) h += footNote(parts.join('. ') + '.');
  }
  if (plan.signMode === 'neg' || a.includePositive) h += `<div class="info"><p>${a.includePositive ? 'Positive amounts are imported as expenses too.' : 'Your file has minus and plus amounts: minus = expense, plus = income (skipped).'}</p><button class="lnk sm" data-act="importPos">${a.includePositive ? 'Skip positive amounts (income)' : 'Import positive amounts too'}</button></div>`;
  h += groupLabel('First entries') + `<div class="list">${plan.rows.slice(0, 5).map(r => `<div class="row set"><span class="row-b"><span class="row-t"><bdi>${esc(r.note || r.cat)}</bdi></span><span class="row-s"><bdi>${esc(r.cat)}</bdi> · ${fMDY(r.ts)}</span></span><span class="row-v ink">${money(r.cents, r.code)} ${esc(r.code)}</span></div>`).join('')}</div>`;
  h += `<button class="btn mt" data-act="importGo" ${plan.fresh.length ? '' : 'disabled'}>${plan.fresh.length ? `Import ${plural(plan.fresh.length, 'entry', 'entries')}` : 'Nothing new to import'}</button><div class="pad-b"></div>`;
  return h;
};
function doImport() {
  const a = importState;
  if (!a) return;
  const plan = importPlan();
  if (!plan.fresh.length) return;
  const before = snapshot(), impId = 'i' + uid();
  const byName = new Map(S.categories.map(c => [c.name.toLowerCase(), c]));
  const created = [];
  const colors = newCatColors(plan.newCats.length);
  const colorOf = new Map(plan.newCats.map((n, i) => [n.toLowerCase(), colors[i]]));
  const catFor = name => {
    const k = name.toLowerCase();
    if (byName.has(k)) return byName.get(k).id;
    const color = colorOf.has(k) ? colorOf.get(k) : 1;
    const c = { id: 'c' + uid(), name, icon: guessIcon(name), color, hidden: false };
    const oi = S.categories.findIndex(x => x.id === 'other');
    S.categories.splice(oi < 0 ? S.categories.length : oi, 0, c);
    byName.set(k, c); created.push(c.id);
    return c.id;
  };
  let added = 0, noRate = 0;
  const now = Date.now();
  const place = (p, r) => {
    const it = { id: uid(), c: now + added, cat: catFor(r.cat), note: r.note, ts: r.ts, imp: impId };
    if (r.code === p.currency) it.amt = r.cents;
    else {
      const rt = getRate(r.code, p.currency);
      if (!rt) { noRate++; return; }
      Object.assign(it, { amt: Math.max(1, Math.round(r.cents * rt.rate)), oc: r.code, oa: r.cents, rate: rt.rate });
    }
    p.items.push(it); added++;
  };
  let startWas = null, startPid = null;
  if (plan.place.moveStart) { const c = cur(); startWas = c.start; startPid = c.id; c.start = plan.place.moveStart; }
  for (const [pid, list] of plan.place.into) { const p = byId(pid); for (const r of list) place(p, r); }
  let newPeriods = 0;
  for (const np of plan.place.fresh) {
    const p = { id: uid(), name: a.mode === 'single' ? 'Imported' : '', start: np.start, end: np.end, currency: np.currency, items: [], imp: impId };
    for (const r of np.rows) place(p, r);
    if (p.items.length) { S.periods.push(p); newPeriods++; }
  }
  S.periods.sort((x, y) => x.start - y.start);
  S.settings.imports.push({ id: impId, at: now, file: a.fileName, count: added, periods: newPeriods, cats: created, startWas, startPid });
  S.settings.imports = S.settings.imports.slice(-10);
  persist();
  importState = null;
  ui.stack = ui.stack.filter(x => x.page !== 'preview');
  render();
  window.scrollTo(0, 0);
  withUndo(`Imported ${plural(added, 'entry', 'entries')}${noRate ? ` (${noRate} skipped: no exchange rate)` : ''}`, before);
}
function undoImport(id) {
  const rec = S.settings.imports.find(x => x.id === id);
  if (!rec) return;
  confirmSheet({
    title: 'Undo this import?', text: `Removes the ${plural(rec.count, 'entry', 'entries')} it added${rec.periods ? ` and its ${plural(rec.periods, 'period')}` : ''}. Expenses you added yourself stay.`, ok: 'Undo import', danger: true,
    onOk: () => {
      const before = snapshot();
      for (const p of S.periods) p.items = p.items.filter(it => it.imp !== id);
      S.periods = S.periods.filter(p => !(p.imp === id && !p.items.length));
      // the import moved the current period's start date back: put it back (not after an expense still in it)
      const sp = rec.startWas && byId(rec.startPid);
      if (sp) sp.start = Math.min(rec.startWas, ...sp.items.map(it => sod(it.ts)));
      const inUse = new Set();
      for (const p of S.periods) for (const it of p.items) inUse.add(it.cat);
      S.categories = S.categories.filter(c => !(rec.cats || []).includes(c.id) || inUse.has(c.id));
      S.settings.imports = S.settings.imports.filter(x => x.id !== id);
      persist(); render();
      withUndo('Import removed', before, true);
    }
  });
}
