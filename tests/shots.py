"""Pictures of the main screens with sample data, on one sheet: python3 tests/shots.py [folder] [set]
Sets: donation (default), screens, dark. Needs the test build served at http://127.0.0.1:8790 (tools/run_tests.py --serve)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
import asyncio, json
from playwright.async_api import async_playwright
from PIL import Image
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
OUTD = sys.argv[1] if len(sys.argv) > 1 else HERE + '/out/shots'
SET = sys.argv[2] if len(sys.argv) > 2 else 'donation'
os.makedirs(OUTD, exist_ok=True)
FX = {"parallel": {"buy": 1682.5, "sell": 1682.5, "publishedAt": "2026-12-17T20:11:36.000Z"}, "official": {"cbi": 1510}}
shots = []
async def start(b, **st):
    ctx = await new_ctx(b)
    async def fx(route): await route.fulfill(status=200, content_type='application/json', body=json.dumps(FX), headers={'access-control-allow-origin': '*'})
    await ctx.route('https://iraqsm.com/**', fx)
    pg = await ctx.new_page(); watch(pg, 'shots')
    await pg.goto(URL); await pg.wait_for_selector('.ob')
    await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
    await pg.evaluate(open(HERE + '/seed_ledger.js', encoding='utf-8').read())
    await pg.evaluate("window.__ms.refreshIqd(true)")
    await pg.evaluate(f"(() => {{ Object.assign(window.__ms.state.settings, {json.dumps(st)}); window.__ms.persistNow(); window.__ms.render(); }})()")
    await pg.add_style_tag(content='#toast{display:none!important}')
    return ctx, pg
async def snap(pg, name, y=None):
    if y is not None: await pg.evaluate(f"window.scrollTo(0, {y})")
    await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(500)
    await pg.screenshot(path=f'{OUTD}/{name}.png'); shots.append(name)
async def donation(b):
    ctx, pg = await start(b, look='lime', cardColor='lime', ledgerColor='lime', ledgerOpen='swipe')
    await pg.evaluate("(() => { window.__ms.ui.deck = 'donate'; window.__ms.render(); })()"); await snap(pg, '01-first', 0)
    await pg.evaluate(open(HERE + '/seed_donation.js', encoding='utf-8').read()); await snap(pg, '02-home', 0)
    await snap(pg, '03-home-bottom', 5000)
    await pg.evaluate("window.scrollTo(0,0)"); await pg.click('.dnc[data-act="donCard"]'); await snap(pg, '04-details', 0)
    await snap(pg, '05-details-2', 560)
    await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown'); await keypad(pg, '750'); await snap(pg, '06-add')
    await pg.click('.sheet [data-act="close"]'); await wait_sheet_gone(pg)
    await pg.click('[data-act="donEnd"]'); await pg.wait_for_selector('.sheet.shown'); await snap(pg, '07-end')
    await pg.click('.sheet [data-act="close"]'); await wait_sheet_gone(pg)
    await pg.evaluate("(() => { const m = window.__ms; m.ui.stack = []; m.state.settings.ledgerOpen = 'behind'; m.state.settings.donColor = 'champagne'; m.render(); })()"); await snap(pg, '08-behind', 0)
    await pg.evaluate("(() => { const m = window.__ms; m.state.settings.donColor = 'black'; m.ui.deck = 'spend'; m.render(); })()"); await snap(pg, '09-behind-spend', 0)
    await tab(pg, 'settings'); await snap(pg, '10-settings', 420)
    await pg.evaluate("window.__ms.go('donColor')"); await snap(pg, '11-color', 0)
    await pg.evaluate("(() => { const m = window.__ms; m.ui.stack = []; m.ui.tab = 'home'; m.ui.deck = 'donate'; m.state.settings.appearance = 'dark'; m.state.settings.donColor = 'emerald'; m.render(); })()"); await snap(pg, '12-dark', 0)
    await ctx.close()
async def screens(b, dark=False):
    """The other main screens: spending, ledger, settings pages, sheets."""
    gh.reset(); pre = 'd' if dark else 'l'
    ctx, pg = await start(b, look='lime', cardColor='lime', ledgerColor='lime', donColor='emerald', ledgerOpen='swipe', appearance='dark' if dark else 'light')
    await pg.evaluate(open(HERE + '/seed_donation.js', encoding='utf-8').read())
    async def page(name, y=0, **params): await pg.evaluate(f"(() => {{ const m = window.__ms; m.ui.stack = []; m.go('{name}', {json.dumps(params)}); }})()"); await snap(pg, f'{pre}-{name}', y)
    await pg.evaluate("(() => { const m = window.__ms; m.ui.stack = []; m.ui.tab = 'home'; m.ui.deck = 'spend'; m.render(); })()"); await snap(pg, pre + '-spend', 0)
    await pg.evaluate("(() => { const m = window.__ms; m.ui.deck = 'ledger'; m.render(); })()"); await snap(pg, pre + '-ledger', 0)
    bk = await pg.evaluate("window.__ms.state.ledger.books[0].id"); await page('book', id=bk)
    await page('rates'); await pg.click('[data-act="iqdRefresh"]') if await pg.locator('#view [data-act="iqdRefresh"]').count() else None; await snap(pg, pre + '-rates2', 0)
    await tab(pg, 'settings'); await snap(pg, pre + '-settings', 0); await snap(pg, pre + '-settings2', 700); await snap(pg, pre + '-settings3', 1400); await snap(pg, pre + '-settings4', 5000)
    await pg.click('[data-act="github"]'); await pg.fill('#ghTok', 'github_pat_TEST123'); await snap(pg, pre + '-github', 0)
    await pg.click('[data-act="ghConnect"]'); await pg.wait_for_timeout(1500); await tab(pg, 'settings'); await pg.click('[data-act="goBackup"]'); await snap(pg, pre + '-backup', 0)
    await tab(pg, 'insights'); await snap(pg, pre + '-insights', 0)
    await page('help'); await page('categories')
    await pg.evaluate("document.querySelector('.cat-row .row-main').click()"); await pg.wait_for_selector('.sheet.shown'); await snap(pg, pre + '-category'); await pg.click('.sheet [data-act="close"]'); await wait_sheet_gone(pg)
    await tab(pg, 'periods'); await snap(pg, pre + '-periods', 0)
    await ctx.close()
async def dark(b): await screens(b, True)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        await globals()[SET](b)
        await b.close()
    W = 260; ims = [Image.open(f'{OUTD}/{n}.png').convert('RGB') for n in shots]; H = int(W * ims[0].height / ims[0].width); cols = 6; rows = (len(ims) + cols - 1) // cols
    out = Image.new('RGB', (cols * (W + 10) + 10, rows * (H + 10) + 10), (225, 226, 232))
    for i, im in enumerate(ims): out.paste(im.resize((W, H), Image.LANCZOS), (10 + (i % cols) * (W + 10), 10 + (i // cols) * (H + 10)))
    out.save(f'{OUTD}/sheet.jpg', quality=84); print('ok', len(shots), 'errors:', errors[:3])
if __name__ == '__main__': asyncio.run(main())
