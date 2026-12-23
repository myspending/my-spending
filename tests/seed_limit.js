// Sample bank cards for tests and screenshots (invented names and numbers).
(() => {
  const ms = window.__ms, s = ms.state, now = Date.now(), H = 3600e3, D = 24 * H;
  let n = 0;
  const w = (k, back, x) => { const ts = Math.round(now - back); return Object.assign({ id: 'w' + (++n), k, amt: 400000, cur: 'EGP', iqd: 115048, ts, c: ts, u: ts }, x || {}); };
  s.lim = {
    cards: [{ id: 'k1', name: 'Sara', col: 8 }, { id: 'k2', name: 'Huda', col: 4 }, { id: 'k3', name: 'Zaid', col: 2 }, { id: 'k4', name: 'Omar', col: 6 }, { id: 'k5', name: 'Noor', col: 1 }].map((k, i) => Object.assign(k, { c: now - 40 * D + i * 1000, u: now - 40 * D })),
    outs: [
      w('k1', 3.5 * H), w('k1', 2.2 * D), w('k1', 5.1 * D),
      w('k3', 13 * H), w('k3', 3.3 * D),
      w('k4', 1.247 * H), w('k4', 1.36 * H), w('k4', 9 * D), w('k4', 9.1 * D, { iqd: 116230, x: 1 }),
      w('k5', 1.2 * D), w('k5', 1.25 * D), w('k5', 4.2 * D), w('k5', 4.21 * D)
    ],
    rules: s.lim.rules
  };
  ms.persistNow(); ms.render();
})()
