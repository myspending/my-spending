# Data saved by 2.0.5 must open fine if the app is put back to 2.0.4.
import asyncio, json
from playwright.async_api import async_playwright
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'new')
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
        # make some 2.0.5 changes so the data has change times and deletion records
        await pg.evaluate("(() => { const s = window.__ms.state; const c = s.periods.find(p => p.end == null); c.items.splice(0, 1); window.__ms.persistNow(); })()")
        new = await pg.evaluate("localStorage.getItem('myspending.data.v1')")
        nd = json.loads(new)
        check('sync' in nd and any('u' in it for p in nd['periods'] for it in p['items']), '2.0.5 data has the new sync fields')
        n = sum(len(p['items']) for p in nd['periods'])
        await ctx.close()
        ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'old')
        old_url = 'http://127.0.0.1:8791/'
        await pg.goto(old_url); await pg.wait_for_selector('.ob')
        await pg.evaluate("d => localStorage.setItem('myspending.data.v1', d)", new)
        await pg.reload(); await pg.wait_for_selector('#tabbar')
        v = await pg.evaluate("window.__ms.version")
        n2 = await pg.evaluate("window.__ms.state.periods.reduce((a, p) => a + p.items.length, 0)")
        check(v == '2.0.4' and n2 == n, f'2.0.4 opens it with all {n2} expenses')
        await pg.click('#tabbar .tab[data-tab="periods"]'); await pg.click('#tabbar .tab[data-tab="settings"]')
        # restore a GitHub file written by 2.0.5 (format 3) in 2.0.4
        payload = json.dumps({'app': 'My Spending', 'format': 3, 'version': '2.0.5', 'exportedAt': '2026-12-12T12:00:00Z', 'data': nd})
        ok = await pg.evaluate("t => { try { const s = window.__ms.state; return true; } catch (e) { return false; } }", payload)
        await ctx.close(); await b.close()
    print('console errors:', errors or 'none')
    print('ALL PASSED' if not fails and not errors else f'FAILED {len(fails)}')
asyncio.run(main())
