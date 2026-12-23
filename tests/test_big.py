"""Years of data: 20,000 expenses in 60 periods, 3,000 donations, 2,000 ledger entries and 1,600 withdrawals (invented). Nothing may feel slow."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json, time
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
MAKE = """(() => { const D = 864e5, now = Date.now(), day = t => { const d = new Date(t); d.setHours(12, 0, 0, 0); return d.getTime(); }, cats = ['fuel', 'groceries', 'restaurants', 'coffee', 'transport', 'shopping', 'bills', 'health', 'other'];
  let n = 0; const fx = v => ({ m: n % 3 ? 'cash' : 'card', c: 'EGP', ru: 54.2, mq: 1682.5, cq: 1560, usd: Math.round(v / 54.2) / 100, iqd: Math.round(v / 54.2 * 16.8) });
  const per = (k, count, days, gift) => { const start = now - (k + 1) * days * D, end = k ? now - k * days * D : null, items = []; for (let i = 0; i < count; i++) { n++; const amt = 1000 + (n * 7919) % 90000, ts = day(start + D + (i * (days - 2) * D) / count); const it = { id: 'n' + n, amt, note: n % 4 ? (n % 3 ? 'Note number ' + n : 'ملاحظة ' + n) : '', ts: Math.min(ts, now), c: ts, u: ts, fx: fx(amt) }; if (!gift) it.cat = cats[n % cats.length]; items.push(it); } return { id: (gift ? 'd' : 'p') + k, name: '', start, end, currency: 'EGP', items }; };
  const periods = [], don = []; for (let k = 0; k < 60; k++) periods.push(per(k, 334, 30, false)); for (let k = 0; k < 20; k++) don.push(per(k, 150, 90, true));
  const books = [], entries = []; for (let b = 0; b < 20; b++) { books.push({ id: 'b' + b, name: 'Person ' + b, col: b % 12, c: now - 900 * D }); for (let i = 0; i < 100; i++) { const paid = i % 3 ? 5000 : 0; entries.push({ id: `e${b}x${i}`, b: 'b' + b, dir: i % 2 ? 'in' : 'out', amt: 5000, cur: i % 5 ? 'EGP' : 'IQD', note: 'Entry ' + i, ts: day(now - i * 5 * D), c: now, paid, pd: paid ? now : 0 }); } }
  const cards = [], outs = []; for (let k = 0; k < 8; k++) { cards.push({ id: 'k' + k, name: 'Card ' + k, col: k, c: now - 900 * D }); for (let i = 0; i < 200; i++) { const ts = now - (i * 1.7 + k / 9) * D; outs.push({ id: `w${k}x${i}`, k: 'k' + k, amt: 400000, cur: 'EGP', iqd: 115048, ts, c: ts }); } }
  return { v: 2, categories: undefined, periods, don: { periods: don }, ledger: { books, entries }, lim: { cards, outs }, settings: { mainCurrency: 'EGP', intro: 'off', rates: { at: now, date: '2026-12-22', src: 'test', usd: { USD: 1, EGP: 54.238, IQD: 1514.67 } }, iqd: { mid: 1682.5, at: now, pub: now, src: 'IQWealth' } } }; })()"""
LIMIT = 1000      # milliseconds on the test computer
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        gh.reset(); ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'big'); await pg.goto(URL); await pg.wait_for_selector('.ob')
        async def timed(label, js, limit=LIMIT):
            ms = await pg.evaluate(f"(async () => {{ const t = performance.now(); await (async () => {{ {js} }})(); document.body.offsetHeight; return Math.round(performance.now() - t); }})()"); check(ms <= limit, f'{label}: {ms} ms'); return ms
        await pg.evaluate(f"window.__ms.state = {MAKE}"); n = await pg.evaluate("[window.__ms.state.periods.reduce((n, p) => n + p.items.length, 0), window.__ms.state.don.periods.reduce((n, p) => n + p.items.length, 0), localStorage.getItem('myspending.data.v1').length]")
        print(f'{n[0]:,} expenses, {n[1]:,} donations, {n[2] / 1e6:.1f} million characters saved')
        check(await pg.evaluate("/^[\\x00-\\x7f]*$/.test(localStorage.getItem('myspending.data.v1')) && window.__ms.state.periods[3].items.some(i => i.note.startsWith('ملاحظة'))"), 'Arabic notes are saved without taking twice the room')
        t0 = time.time(); await pg.reload(); await pg.wait_for_selector('#tabbar .tab'); await pg.wait_for_function("document.querySelector('.mc')"); check(time.time() - t0 < 4, f'the app opens in {time.time() - t0:.1f} s'); check(await pg.evaluate("window.__ms.state.periods[3].items.some(i => i.note.startsWith('ملاحظة'))"), 'and read back as they were')
        await timed('save one change', "const m = window.__ms, p = m.state.periods.find(p => p.end == null); p.items.push({ id: 'new1', amt: 100, cat: 'fuel', note: '', ts: Date.now(), c: Date.now() }); m.persistNow();")
        for name in ('periods', 'insights', 'settings', 'home'): await timed('tab ' + name, f"window.__ms.ui.stack = []; window.__ms.ui.tab = '{name}'; window.__ms.render();")
        for k in ('ledger', 'donate', 'limit', 'spend'): await timed('card ' + k, f"window.__ms.ui.deck = '{k}'; window.__ms.render();")
        for page, params in (('period', {'id': 'p1'}), ('don', {'id': 'd1'}), ('book', {'id': 'b1'}), ('limit', {'id': 'k3'}), ('compare', {'a': 'p1', 'b': 'p2'}), ('category', {'pid': 'p1', 'cat': 'fuel'}), ('categories', {}), ('backup', {})): await timed('page ' + page, f"window.__ms.ui.stack = []; window.__ms.go('{page}', {json.dumps(params)});")
        await timed('results over all years', "const m = window.__ms; m.ui.stack = []; m.go('results', { from: m.state.periods[0].start, to: Date.now(), cats: ['fuel', 'groceries', 'coffee', 'other'], code: 'EGP' });", 3000)
        await timed('merge with another device', "const m = window.__ms, o = JSON.parse(JSON.stringify(m.state)); o.periods[5].items[3].note = 'changed there'; o.periods[5].items[3].u = Date.now() + 5; window.__m = m.mergeStates(m.state, o);", 2000)
        check(await pg.evaluate("window.__m.periods.reduce((n, p) => n + p.items.length, 0) === window.__ms.state.periods.reduce((n, p) => n + p.items.length, 0)"), 'nothing is lost in the merge')
        await pg.evaluate("window.__ms.ui.stack = []; window.__ms.render()"); t0 = time.time(); await pg.click('.mc[data-act="openPeriod"]'); await pg.click('[data-act="pdf"][data-id]'); await pg.wait_for_selector('[data-act="pdfShare"]', timeout=60000); check(time.time() - t0 < 15, f'a PDF report of the current period in {time.time() - t0:.1f} s')
        await b.close()
    print('FAILS:', fails or 'none', '| page errors:', errors or 0); sys.exit(1 if fails or errors else 0)
asyncio.run(main())
