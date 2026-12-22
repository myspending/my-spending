(() => { const ms = window.__ms, s = ms.state, now = Date.now(), D = 864e5;
  Object.assign(s.settings, { appearance: 'light', intro: 'off', rates: { at: now, date: '2026-12-11', src: 'test', usd: { USD: 1, EGP: 54.238, IQD: 1514.67, EUR: 0.8571 } } });
  s.ledger = { books: [{ id: 'a', name: 'Ahmed', col: 8, c: 1 }, { id: 'y', name: 'Sara', col: 4, c: 2 }, { id: 'k', name: 'Karim', col: 2, c: 3 }, { id: 'o', name: 'Omar', col: 6, c: 4 }], entries: [
    { id: 'e1', b: 'a', dir: 'out', amt: 100000, cur: 'EGP', note: 'Cairo trip', ts: now - 15 * D, c: 1 }, { id: 'e2', b: 'a', dir: 'out', amt: 5000000, cur: 'IQD', note: 'Phone screen', ts: now - 6 * D, c: 2 },
    { id: 'e3', b: 'a', dir: 'out', amt: 10000, cur: 'USD', note: 'Cash', ts: now - 13 * D, c: 3 }, { id: 'e4', b: 'a', dir: 'in', amt: 50000, cur: 'EGP', note: 'Lunch', ts: now - 10 * D, c: 4 },
    { id: 'e5', b: 'a', dir: 'out', amt: 200000, cur: 'EGP', note: 'Books', ts: now - 23 * D, c: 5, paid: 200000, pd: now - 8 * D },
    { id: 'e6', b: 'y', dir: 'out', amt: 75000000, cur: 'IQD', note: 'Gold', ts: now - 6 * D, c: 6 }, { id: 'e7', b: 'y', dir: 'in', amt: 20000, cur: 'USD', note: 'Cash from Sara', ts: now - 12 * D, c: 7 },
    { id: 'e8', b: 'k', dir: 'out', amt: 40000000, cur: 'IQD', note: 'Loan', ts: now - 3 * D, c: 8 }, { id: 'e9', b: 'o', dir: 'in', amt: 1200000, cur: 'EGP', note: 'Rent share', ts: now - 2 * D, c: 9 }] };
  ms.persistNow(); ms.render(); })()