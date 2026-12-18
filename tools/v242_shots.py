# Screens of 2.4.2 for a visual check (sample data only).
import asyncio, json
from playwright.async_api import async_playwright
from PIL import Image
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
SEED = open('/home/claude/build2/v23_shots.py').read().split('SEED = """')[1].split('"""')[0]
FX = {"parallel": {"buy": 1682.5, "sell": 1682.5, "publishedAt": "2026-12-17T20:11:36.000Z"}, "official": {"cbi": 1510}}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b)
        async def fx(route): await route.fulfill(status=200, content_type='application/json', body=json.dumps(FX), headers={'access-control-allow-origin': '*'})
        await ctx.route('https://iraqsm.com/**', fx)
        pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
        await pg.evaluate(SEED); await pg.evaluate("window.__ms.refreshIqd(true)")
        await pg.evaluate("(() => { const s = window.__ms.state.settings; s.look = 'lime'; s.cardColor = 'lime'; s.ledgerColor = 'lime'; s.ledgerOpen = 'swipe'; window.__ms.ui.ledger = true; window.__ms.persistNow(); window.__ms.render(); })()")
        shots = []
        async def snap(name, y=0, wait=600):
            await pg.evaluate(f"window.scrollTo(0, {y})"); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(wait)
            await pg.screenshot(path=f'/tmp/v24/{name}.png'); shots.append(name)
        await snap('d1-ledger', 300)
        await pg.evaluate("window.__ms.go('book', { id: 'y' })"); await snap('d2-book')
        await snap('d3-bottom', 2000)
        await pg.click('[data-act="endBook"]'); await pg.wait_for_timeout(700); await pg.screenshot(path='/tmp/v24/d4-confirm.png'); shots.append('d4-confirm')
        await pg.click('.sheet [data-act="confirmOk"]'); await pg.wait_for_timeout(700); await pg.screenshot(path='/tmp/v24/d5-toast-end.png'); shots.append('d5-toast-end')
        await pg.click('#toast [data-act="toastAction"]'); await pg.wait_for_timeout(500)
        await tab(pg, 'settings'); await pg.evaluate("window.__ms.go('rates')"); await snap('d6-rates')
        await pg.fill('#iqdMine', '1690'); await pg.click('[data-act="saveIqdMine"]'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/v24/d7-rates-mine.png'); shots.append('d7-rates-mine')
        await pg.evaluate("(() => { window.__ms.ui.stack = []; window.__ms.render(); })()"); await snap('d8-settings', 5000)
        await tab(pg, 'home'); await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('[data-act="iqdInfo"]'); await pg.wait_for_timeout(900)
        await pg.screenshot(path='/tmp/v24/d9-sheet.png'); shots.append('d9-sheet')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)
        await pg.evaluate("(() => { const s = window.__ms.state.settings; s.ledgerLook = 'notebook'; window.__ms.render(); })()"); await snap('e1-notebook', 330)
        await pg.evaluate("(() => { const s = window.__ms.state.settings; s.ledgerLook = 'balance'; window.__ms.render(); })()"); await snap('e2-balance', 330)
        await b.close()
    W = 250; ims = [Image.open(f'/tmp/v24/{n}.png').convert('RGB') for n in shots]; H = int(W * ims[0].height / ims[0].width)
    cols = 6; rows = (len(ims) + cols - 1) // cols
    out = Image.new('RGB', (cols * (W + 10) + 10, rows * (H + 10) + 10), (225, 226, 232))
    for i, im in enumerate(ims): out.paste(im.resize((W, H), Image.LANCZOS), (10 + (i % cols) * (W + 10), 10 + (i // cols) * (H + 10)))
    out.save('/tmp/v24/check242.jpg', quality=82); print('ok', shots)
asyncio.run(main())
