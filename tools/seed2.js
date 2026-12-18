// Sample data for tests and screenshots. Current period = the last 12 days, same numbers as the approved pictures.
window.__seed2 = function (opts) {
  opts = opts || {};
  let s = 4242;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const day0 = new Date(); day0.setHours(0, 0, 0, 0);
  const dayTs = (n, h) => { const d = new Date(day0); d.setDate(d.getDate() - n); d.setHours(h == null ? 12 : h, 0, 0, 0); return d.getTime(); };
  let id = 0;
  const it = (dBack, cat, amt, note, extra) => Object.assign({ id: 'i' + (++id), amt: Math.round(amt * 100), cat, note: note || '', ts: dayTs(dBack), c: dayTs(dBack, 12) + id * 1000 }, extra || {});
  // [days back, category, amount, note]
  const CUR = [
    [11, 'groceries', 420, 'Carrefour'], [11, 'coffee', 70, 'Latte'], [11, 'transport', 150, 'Uber'],
    [10, 'fuel', 450, 'Full tank'], [10, 'restaurants', 220, 'Lunch'],
    [9, 'groceries', 285, 'Vegetables'], [9, 'coffee', 95, ''], [9, 'health', 125, 'Pharmacy'],
    [8, 'bills', 380, 'Electricity'], [8, 'bills', 230, 'Internet'], [8, 'restaurants', 370, 'Dinner'],
    [7, 'groceries', 540, 'Hyper One'], [7, 'coffee', 75, 'Cappuccino'], [7, 'transport', 75, 'Careem'],
    [6, 'restaurants', 480, 'Pizza with friends'], [6, 'shopping', 138.2, 'Socks'], [6, 'coffee', 41.8, ''],
    [5, 'shopping', 1011.8, 'Shoes'], [5, 'groceries', 380, 'خضار وفاكهة'], [5, 'fuel', 228.2, ''],
    [4, 'groceries', 310, 'Bread & milk'], [4, 'coffee', 85, 'Latte'], [4, 'transport', 140, 'Parking'],
    [3, 'fuel', 671.8, 'Full tank'], [3, 'restaurants', 280, 'غداء مع الأصدقاء'], [3, 'coffee', 88.2, ''],
    [2, 'groceries', 760, 'Monthly shopping'], [2, 'health', 275, 'Doctor'], [2, 'restaurants', 195, 'Shawarma'],
    [1, 'groceries', 290, 'Fruit'], [1, 'transport', 121.5, 'Uber'], [1, 'coffee', 45, 'Espresso'],
    [0, 'restaurants', 95, 'Breakfast'], [0, 'groceries', 195, 'Supermarket'], [0, 'coffee', 120, 'Starbucks']
  ];
  const cats = ['groceries', 'restaurants', 'fuel', 'bills', 'shopping', 'coffee', 'transport', 'health', 'home', 'leisure', 'education', 'other'];
  const weights = [.3, .15, .13, .1, .09, .07, .06, .03, .03, .02, .01, .01];
  const NOTES = { groceries: ['Carrefour', 'Vegetables', 'Fruit', ''], restaurants: ['Dinner', 'Lunch', ''], fuel: ['Full tank', ''], bills: ['Electricity', 'Internet', 'Phone'],
    shopping: ['Clothes', 'Gift', ''], coffee: ['Latte', ''], transport: ['Uber', 'Parking'], health: ['Pharmacy'], home: ['Cleaning'], leisure: ['Cinema'], education: ['Book'], other: [''] };
  const pick = () => { let r = rnd(), a = 0; for (let i = 0; i < cats.length; i++) { a += weights[i]; if (r < a) return cats[i]; } return 'other'; };
  const start = dayTs(11, 0);
  const periods = [{ id: 'pcur', name: '', start, end: null, currency: 'EGP', items: CUR.map(x => it(x[0], x[1], x[2], x[3])) }];
  // earlier periods: whole months before the current one
  const months = opts.months == null ? 7 : opts.months;
  for (let k = 1; k <= months; k++) {
    const a = new Date(start); a.setMonth(a.getMonth() - k); a.setDate(1); a.setHours(0, 0, 0, 0);
    const b = new Date(a); b.setMonth(b.getMonth() + 1); b.setDate(0); b.setHours(20, 0, 0, 0);
    if (k === 1) { b.setTime(start - 4 * 3600e3); }
    const items = [];
    const ndays = Math.round((b - a) / 864e5) + 1;
    const target = (18000 + rnd() * 9000) * 100;
    let tot = 0;
    for (let d = 0; d < ndays && tot < target; d++) {
      const n = 1 + Math.floor(rnd() * 3);
      for (let j = 0; j < n; j++) {
        const c = pick();
        const amt = Math.round((40 + rnd() * (c === 'bills' || c === 'shopping' ? 900 : 420)) * 100);
        const ts = new Date(a); ts.setDate(ts.getDate() + d); ts.setHours(12, 0, 0, 0);
        const notes = NOTES[c];
        items.push({ id: 'i' + (++id), amt, cat: c, note: notes[Math.floor(rnd() * notes.length)], ts: ts.getTime(), c: ts.getTime() + j });
        tot += amt;
      }
    }
    periods.push({ id: 'p' + k, name: '', start: a.getTime(), end: b.getTime(), currency: 'EGP', items });
  }
  return { v: 2, createdAt: Date.now(), periods, settings: Object.assign({ mainCurrency: 'EGP', cardColor: 'sapphire', appearance: 'light', lastBackupAt: Date.now() - 2 * 864e5 }, opts.settings || {}) };
};
// version 1 data (no categories, no settings beyond backup dates)
window.__seedV1 = function () {
  const d = window.__seed2({ months: 2 });
  return { v: 1, createdAt: d.createdAt, periods: d.periods.map(p => ({ id: p.id, name: p.name, start: p.start, end: p.end, currency: p.currency,
    items: p.items.map(i => ({ id: i.id, amt: i.amt, cat: i.cat, note: i.note, ts: i.ts })) })), settings: { lastBackupAt: null, snoozeUntil: 0, changedAt: Date.now() } };
};
