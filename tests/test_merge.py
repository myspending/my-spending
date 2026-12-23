"""Sync, by brute force: two to four devices do random things (add, edit, delete, end, rename, settle ...), online and offline,
some with a wrong clock, and sync in random order through one file. After every run they must all agree, nothing that
nobody deleted may be missing, and there must be one open period. Uses the app's own code; everything is invented."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json, sys
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
RUNS, OPS = int(os.environ.get('RUNS', 240)), 45
SIM = r"""(async (from, to, OPS) => {
  const m = window.__ms, realNow = Date.now, realRandom = Math.random, copy = x => JSON.parse(JSON.stringify(x)), H = 3600e3, D = 24 * H, bad = [], count = {};
  for (let seed = from; seed < to; seed++) {
    let a = seed * 7919 + 13; const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const int = n => Math.floor(rnd() * n), pick = l => l[int(l.length)];
    let clock = Date.UTC(2026, 0, 5), n = 0; const log = [];
    const fresh = k => m.normalize({ periods: [{ id: 'start' + k, start: clock - 5 * D, end: null, currency: 'EGP', items: [] }], settings: {} });
    const shared = rnd() < .6, base = fresh('');
    const devs = Array.from({ length: 2 + int(3) }, (_, k) => ({ k, off: rnd() < .25 ? (int(800) - 400) * D : 0, st: copy(shared ? base : fresh(k)) }));
    let file = null; const alive = new Map(), doomed = new Set(), doom = l => { for (const i of l) doomed.add(i.id); };
    Math.random = rnd;
    const item = cat => { n++; const o = { id: `x${seed}_${n}`, amt: 100 + int(9000), note: 'n' + n, ts: clock, c: Date.now() }; if (cat) o.cat = cat; alive.set(o.id, cat ? 'i' : 'g'); return o; };
    const sync = d => {
      Date.now = () => clock + d.off; const R = file && m.normalize(JSON.parse(file)), L = m.normalize(copy(d.st)), M = R ? m.mergeStates(L, R) : L; d.st = copy(M);
      if (!R || m.syncSig(M) !== m.syncSig(R)) { file = JSON.stringify(M); return true; } return false;
    };
    const ops = {
      add: s => { const p = rnd() < .85 ? s.periods.find(p => p.end == null) : pick(s.periods); p.items.push(item(pick(s.categories).id)); },
      give: s => { let p = s.don.periods.find(p => p.end == null); if (!p) s.don.periods.push(p = { id: `d${seed}_${++n}`, name: '', start: clock, end: null, currency: 'EGP', items: [] }); if (rnd() < .15) p = pick(s.don.periods); p.items.push(item(null)); },
      edit: s => { const l = s.periods.concat(s.don.periods).flatMap(p => p.items); if (l.length) pick(l).amt += 1; },
      del: s => { const p = pick(s.periods.concat(s.don.periods).filter(p => p.items.length).concat([null])); if (p) doom(p.items.splice(int(p.items.length), 1)); },
      end: s => { const p = s.periods.find(p => p.end == null); if (p.items.length) { p.end = clock; s.periods.push({ id: `p${seed}_${++n}`, name: '', start: clock, end: null, currency: 'EGP', items: [] }); } },
      endGift: s => { const p = s.don.periods.find(p => p.end == null); if (p && p.items.length) { p.end = clock; s.don.periods.push({ id: `d${seed}_${++n}`, name: '', start: clock, end: null, currency: 'EGP', items: [] }); } },
      delPeriod: s => { const L = rnd() < .5 ? s.periods : s.don.periods, p = pick(L.filter(p => p.end != null).concat([null])); if (p) { doom(p.items); L.splice(L.indexOf(p), 1); } },
      reopen: s => { const L = rnd() < .5 ? s.periods : s.don.periods, p = pick(L.filter(p => p.end != null).concat([null])), o = L.find(p => p.end == null); if (p && o) { if (o.items.length) o.end = clock; else L.splice(L.indexOf(o), 1); p.end = null; } },
      name: s => { pick(s.periods.concat(s.don.periods)).name = 'name' + ++n; },
      book: s => { s.ledger.books.push({ id: `b${seed}_${++n}`, name: 'P' + n, col: 1, c: Date.now() }); },
      debt: s => { if (s.ledger.books.length) { const o = { id: `e${seed}_${++n}`, b: pick(s.ledger.books).id, dir: pick(['in', 'out']), amt: 500, cur: 'USD', note: '', ts: clock, c: Date.now() }; s.ledger.entries.push(o); alive.set(o.id, 'e'); } },
      settle: s => { const e = pick(s.ledger.entries.concat([null])); if (e) { e.paid = e.amt; e.pd = clock; } },
      delDebt: s => { if (s.ledger.entries.length) doom(s.ledger.entries.splice(int(s.ledger.entries.length), 1)); },
      delBook: s => { const b = pick(s.ledger.books.concat([null])); if (b) { doom(s.ledger.entries.filter(e => e.b === b.id)); s.ledger.entries = s.ledger.entries.filter(e => e.b !== b.id); s.ledger.books = s.ledger.books.filter(x => x !== b); } },
      card: s => { s.lim.cards.push({ id: `k${seed}_${++n}`, name: 'K' + n, col: 1, c: Date.now() }); },
      out: s => { if (s.lim.cards.length) { const o = { id: `w${seed}_${++n}`, k: pick(s.lim.cards).id, amt: 400000, cur: 'EGP', iqd: 115048, ts: clock, c: Date.now() }; s.lim.outs.push(o); alive.set(o.id, 'w'); } },
      editOut: s => { const w = pick(s.lim.outs.concat([null])); if (w) { if (rnd() < .5) w.iqd += 1; else w.k = pick(s.lim.cards).id; } },
      delOut: s => { if (s.lim.outs.length) doom(s.lim.outs.splice(int(s.lim.outs.length), 1)); },
      delCard: s => { const k = pick(s.lim.cards.concat([null])); if (k) { doom(s.lim.outs.filter(w => w.k === k.id)); s.lim.outs = s.lim.outs.filter(w => w.k !== k.id); s.lim.cards = s.lim.cards.filter(x => x !== k); } },
      rules: s => { s.lim.rules.week = 100000 * (1 + int(20)); s.lim.rules.n = [[1 + int(5), 4]]; },
      delCat: s => { const c = pick(s.categories.filter(c => c.id !== 'other')); if (c) { for (const p of s.periods) for (const i of p.items) if (i.cat === c.id) i.cat = 'other'; s.categories = s.categories.filter(x => x !== c); } } };
    const often = ['add', 'add', 'add', 'add', 'give', 'give', 'give', 'edit', 'edit', 'debt', 'debt', 'out', 'out', 'out', ...Object.keys(ops)];
    try {
      for (let k = 0; k < OPS; k++) {
        clock += 1 + int(rnd() < .5 ? 5000 : 2 * D); const d = pick(devs);
        if (rnd() < .3) { sync(d); log.push(`${d.k}:sync`); continue; }
        const op = pick(often); Date.now = () => clock + d.off; m.state = copy(d.st); ops[op](m.state); m.persistNow(); d.st = copy(m.state); log.push(`${d.k}:${op}`); count[op] = (count[op] || 0) + 1;
      }
      let rounds = 0, wrote = true; while (wrote && rounds < 12) { rounds++; wrote = false; for (const d of devs) { clock += 1000; if (sync(d)) wrote = true; } }
      const sigs = devs.map(d => m.syncSig(m.normalize(copy(d.st)))), s = devs[0].st, have = new Map(), why = [];
      for (const l of [s.periods.flatMap(p => p.items), s.don.periods.flatMap(p => p.items), s.ledger.entries, s.lim.outs]) for (const i of l) have.set(i.id, (have.get(i.id) || 0) + 1);
      if (wrote) why.push('they keep saving over each other'); if (new Set(sigs).size > 1) why.push('the devices do not agree');
      const lost = [...alive.keys()].filter(id => !doomed.has(id) && !have.has(id)); if (lost.length) why.push(`lost ${lost.length}: ${lost.map(id => alive.get(id) + ' ' + id).slice(0, 3)}`);
      if ([...have.values()].some(v => v > 1)) why.push('something is there twice'); if (s.periods.filter(p => p.end == null).length !== 1) why.push('open periods: ' + s.periods.filter(p => p.end == null).length); if (s.don.periods.filter(p => p.end == null).length > 1) why.push('two open donation periods');
      if (why.length) bad.push({ seed, devices: devs.length, clocks: devs.map(d => d.off / D), shared, why, log: log.slice(-60).join(' ') });
    } catch (e) { bad.push({ seed, why: ['ERROR ' + e.message], log: log.slice(-6).join(' ') }); }
    Date.now = realNow; Math.random = realRandom;
  }
  return { bad, count };
})"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'merge'); await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.add_style_tag(content='#view{display:none}'); bad, count = [], {}
        for k in range(0, RUNS, 20):
            r = await pg.evaluate(f'{SIM}({k}, {min(k + 20, RUNS)}, {OPS})'); bad += r['bad']
            for o, v in r['count'].items(): count[o] = count.get(o, 0) + v
        kinds = {}
        for x in bad:
            for w in x['why']: kinds.setdefault(w.split(':')[0].rstrip(' 0123456789'), []).append(x['seed'])
        for k, v in kinds.items(): print(f'       {k}: {len(v)} runs, e.g. {v[:6]}')
        if bad and os.environ.get('SHOW'): print(json.dumps(bad[0], indent=1)[:3000])
        check(not bad, f'{RUNS} runs with {sum(count.values()):,} changes ({", ".join(f"{k} {v}" for k, v in sorted(count.items(), key=lambda x: -x[1])[:6])} ...): all devices agree and nothing is lost' + (f' -> {len(bad)} bad' if bad else ''))
        await b.close()
    print('FAILS:', fails or 'none', '| page errors:', errors or 0); sys.exit(1 if fails or errors else 0)
asyncio.run(main())
