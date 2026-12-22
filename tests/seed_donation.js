// Sample donations for tests and screenshots: one ended period and the current one.
(() => {
  const ms = window.__ms, s = ms.state, now = Date.now(), day = n => { const d = new Date(now); d.setDate(d.getDate() - n); d.setHours(12, 0, 0, 0); return d.getTime(); };
  let n = 0;
  const g = (back, egp, note, o = {}) => {
    const usd = o.usd || egp / 54.15, q = o.m === 'card' ? 1560 : 1682.5, id = 'g' + (++n);
    const it = { id, amt: Math.round(egp * 100), note, ts: day(back), c: day(back) + n, u: day(back) + n,
      fx: { m: o.m || 'cash', c: o.cur || 'EGP', ru: o.cur === 'USD' ? 1 : o.cur === 'IQD' ? q : 54.15, mq: 1682.5, cq: 1560, usd: Math.round(usd * 100) / 100, iqd: Math.round(usd * q) } };
    if (o.cur) Object.assign(it, { oc: o.cur, oa: Math.round(o.amt * 100), rate: egp / o.amt });
    return it;
  };
  s.don = { periods: [
    { id: 'dp1', name: '', start: new Date(day(52)).setHours(0, 0, 0, 0), end: day(22), currency: 'EGP', items: [g(50, 1000, 'Food boxes'), g(41, 2707.5, 'School fees', { cur: 'USD', amt: 50, usd: 50 }), g(30, 750, '')] },
    { id: 'dp2', name: '', start: new Date(day(21)).setHours(0, 0, 0, 0), end: null, currency: 'EGP', items: [
      g(16, 1200, 'Blankets for winter'), g(9, 1609.4, 'مساعدة عائلة', { cur: 'IQD', amt: 50000, usd: 50000 / 1682.5 }), g(4, 1083, 'Medicine', { cur: 'USD', amt: 20, usd: 20, m: 'card' }),
      g(1, 300, 'Hot meals'), g(0, 500, 'Food for a family')] } ] };
  ms.persistNow(); ms.render();
})()
