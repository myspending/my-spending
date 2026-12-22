"""Phone lost / icon deleted: new install -> Restore from GitHub with the token."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b)
        pg = await ctx.new_page()
        watch(pg, 'recover')
        gh.reset()
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 3 })")
        n0 = sum(len(x['items']) for x in (await st(pg))['periods'])
        await tab(pg, 'settings'); await pg.click('[data-act="github"]')
        await pg.fill('#ghTok', 'github_pat_TEST123'); await pg.click('[data-act="ghConnect"]')
        await pg.wait_for_selector('#toast.show')
        check(gh.content is not None, f'backup saved to GitHub ({n0} expenses)')
        # delete the icon = all data and the token on the phone are gone
        await pg.evaluate("localStorage.clear()")
        await pg.reload(); await pg.wait_for_selector('.ob')
        check(True, 'new install shows the first screen')
        await pg.click('.ob [data-act="github"]')
        await pg.wait_for_selector('#ghTok')
        await shot(pg, 'r1_github_from_start')
        await pg.fill('#ghTok', 'github_pat_TEST123'); await pg.click('[data-act="ghConnect"]')
        await pg.wait_for_selector('.sheet.shown [data-act="ghUseRemote"]')
        t = await pg.inner_text('.sheet.shown')
        check(f'{n0} expenses' in t, f'finds the backup with {n0} expenses')
        await shot(pg, 'r2_found')
        await pg.click('.sheet.shown [data-act="ghUseRemote"]')
        await pg.wait_for_selector('.mc')
        s = await st(pg)
        n1 = sum(len(x['items']) for x in s['periods'])
        check(n1 == n0, f'all {n1} expenses restored')
        check(await pg.evaluate("localStorage.getItem('myspending.github.token')") == 'github_pat_TEST123', 'still connected: new changes keep saving to GitHub')
        await add_expense(pg, '5', 'coffee', 'after restore')
        await pg.wait_for_timeout(5200)
        check('after restore' in gh.content, 'the next change is saved to GitHub')
        await shot(pg, 'r3_home_after')
        await b.close()
    print('console errors:', errors or 'none'); print('FAILED' if fails else 'ALL PASSED', fails)
asyncio.run(main())
