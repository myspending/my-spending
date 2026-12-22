"""Two iPhones with the same token: changes show up on the other phone by themselves (no taps)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json, time
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
_s = open(HERE + '/test_sync.py').read()
exec(_s[_s.index("async def items(pg):"):_s.index("async def main():", _s.index("async def items(pg):"))])
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
async def wait_for(pg, js, limit=30):
    t0 = time.time()
    while time.time() - t0 < limit:
        if await pg.evaluate(js): return round(time.time() - t0, 1)
        await pg.wait_for_timeout(250)
    return None
HAS = "(() => window.__ms.state.periods.some(p => p.items.some(i => i.note === %s)))()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        gh.reset()
        A_ctx = await new_ctx(b); A = await A_ctx.new_page(); watch(A, 'iPhone 1')
        B_ctx = await new_ctx(b); B = await B_ctx.new_page(); watch(B, 'iPhone 2')
        print('1. First iPhone connects')
        await A.goto(URL); await A.wait_for_selector('.ob')
        await A.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
        await connect(A); await A.wait_for_selector('#toast.show'); await A.wait_for_timeout(1500)
        await A.click('#tabbar .tab[data-tab="home"]')
        ia = await items(A)
        check(gh.content is not None and len(ia) > 100, f'its expenses are on GitHub ({len(ia)})')
        print('2. Second iPhone gets them')
        await B.goto(URL); await B.wait_for_selector('.ob')
        await B.click('.ob [data-act="github"]'); await B.wait_for_selector('#ghTok')
        await B.fill('#ghTok', 'github_pat_TEST123'); await B.click('[data-act="ghConnect"]')
        await B.wait_for_selector('.sheet.shown [data-act="ghUseRemote"]')
        t = await B.inner_text('.sheet.shown')
        check('Get them on this iPhone' in t, 'button says "Get them on this iPhone"')
        await B.click('.sheet.shown [data-act="ghUseRemote"]'); await B.wait_for_selector('.mc')
        check(await items(B) == ia, f'second iPhone has the same {len(ia)} expenses')
        print('3. Add on iPhone 1 -> appears on iPhone 2 by itself')
        gh_before = len(gh.log)
        await add_expense(A, '250', 'coffee', 'from phone one')
        secs = await wait_for(B, HAS % json.dumps('from phone one'), 30)
        check(secs is not None and secs <= 20, f'shows on iPhone 2 after {secs} s (no taps)')
        await B.wait_for_timeout(300)
        check('from phone one' in await B.inner_text('#view'), 'and it is on its Home screen')
        print('4. Add on iPhone 2 -> appears on iPhone 1')
        await add_expense(B, '90', 'transport', 'from phone two')
        secs = await wait_for(A, HAS % json.dumps('from phone two'), 30)
        check(secs is not None and secs <= 20, f'shows on iPhone 1 after {secs} s')
        print('5. Delete on iPhone 2 -> gone on iPhone 1')
        await B.click('.row[data-act="edit"]:has-text("from phone one")'); await B.wait_for_selector('.sheet.full.shown')
        await B.click('.sheet.full [data-act="delItem"]')
        if await B.locator('.sheet.shown [data-act="confirmOk"]').count(): await B.click('.sheet.shown [data-act="confirmOk"]')
        await wait_sheet_gone(B)
        secs = await wait_for(A, "!(" + (HAS % json.dumps('from phone one')) + ")", 30)
        check(secs is not None and secs <= 20, f'removed on iPhone 1 after {secs} s')
        print('6. Both phones open at the same time, both add')
        await add_expense(A, '11', 'coffee', 'same time A')
        await add_expense(B, '22', 'coffee', 'same time B')
        sa = await wait_for(A, HAS % json.dumps('same time B'), 30)
        sb = await wait_for(B, HAS % json.dumps('same time A'), 30)
        check(sa is not None and sb is not None, f'both phones have both expenses ({sa} s, {sb} s)')
        await A.wait_for_timeout(3000)
        check(await items(A) == await items(B), f'both phones identical ({len(await items(A))} expenses)')
        remote = json.loads(gh.content)['data']
        rid = sorted(i['id'] for p in remote['periods'] for i in p['items'])
        check(rid == sorted((await items(A)).keys()), 'GitHub has the same')
        print('7. Cheap checks while nothing changes')
        await A.wait_for_timeout(16000)   # after a save, the next check reads the new copy in full once
        g0 = len([x for x in gh.log if x[0] == 'GET']); n0 = gh.n304
        await A.wait_for_timeout(31000)
        g1 = len([x for x in gh.log if x[0] == 'GET']); n1 = gh.n304
        check(n1 - n0 >= 3 and (n1 - n0) == (g1 - g0), f'{g1 - g0} checks in 31 s, all answered "not changed" ({n1 - n0})')
        e = [await A.evaluate("window.__ms.state.settings.gh.lastError"), await B.evaluate("window.__ms.state.settings.gh.lastError")]
        check(e == ['', ''], f'no sync errors {e}')
        await A_ctx.close(); await B_ctx.close(); await b.close()
    print('console errors:', errors or 'none')
    print('ALL PASSED' if not fails and not errors else f'FAILED {len(fails)}')
asyncio.run(main())
