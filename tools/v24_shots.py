# Screens of 2.4 for a visual check (sample data only).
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
        slow = {'on': False}
        async def fx(route):
            if slow['on']: await asyncio.sleep(2)
            await route.fulfill(status=200, content_type='application/json', body=json.dumps(FX), headers={'access-control-allow-origin': '*'})
        await ctx.route('https://iraqsm.com/**', fx)
        pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
        await pg.evaluate(SEED); await pg.evaluate("window.__ms.refreshIqd(true)")
        await pg.add_style_tag(content='#toast{display:none!important}')
        await pg.evaluate("(() => { const s = window.__ms.state.settings; s.look = 'lime'; s.cardColor = 'lime'; s.ledgerColor = 'lime'; window.__ms.persistNow(); window.__ms.render(); })()")
        shots = []
        async def snap(name):
            await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(600); await pg.screenshot(path=f'/tmp/v24/{name}.png'); shots.append(name)
        await snap('01-home')
        await pg.click('.pk', position={'x': 60, 'y': 20}); await snap('02-ledger')
        await pg.evaluate("window.__ms.go('book', { id: 'a' })"); await snap('03-card')
        for k in ['table', 'big']:
            await pg.evaluate(f"(() => {{ window.__ms.state.settings.personCard = '{k}'; window.__ms.refresh(); }})()"); await snap(f'04-{k}')
        await pg.evaluate("(() => { window.__ms.state.settings.personCard = 'card'; window.__ms.ui.stack = []; window.__ms.go('book', { id: 'o' }); })()"); await snap('05-red')
        await pg.evaluate("(() => { window.__ms.ui.stack = []; window.__ms.render(); })()")
        await tab(pg, 'settings'); await pg.evaluate("window.scrollTo(0, 0)"); await snap('06-settings')
        await pg.evaluate("window.scrollTo(0, 470)"); await snap('07-settings2')
        await pg.click('[data-act="themes"]'); await snap('08-themes')
        await tab(pg, 'home'); await pg.evaluate("window.scrollTo(0, 0)")
        await pg.click('[data-act="iqdInfo"]') if await pg.locator('[data-act="iqdInfo"]').count() else None
        await pg.wait_for_selector('[data-act="iqdRefresh"]'); await pg.wait_for_timeout(500)
        slow['on'] = True; await pg.click('[data-act="iqdRefresh"]'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/v24/09-spin.png'); shots.append('09-spin')
        await pg.wait_for_timeout(2300); await pg.screenshot(path='/tmp/v24/10-done.png'); shots.append('10-done')
        await pg.evaluate("(() => { document.querySelector('#layer').innerHTML = ''; document.querySelector('#layer').classList.remove('on'); document.documentElement.classList.remove('locked'); const s = window.__ms.state.settings; s.ledgerOpen = 'swipe'; window.__ms.ui.ledger = false; window.__ms.render(); })()"); await snap('11-swipe')
        await pg.evaluate("(() => { const s = window.__ms.state.settings; s.ledgerOpen = 'behind'; s.cardColor = 'champagne'; s.ledgerColor = 'burgundy'; s.look = 'classic'; window.__ms.render(); })()"); await snap('12-colors')
        await b.close()
    W = 260; ims = [Image.open(f'/tmp/v24/{n}.png').convert('RGB') for n in shots]; H = int(W * ims[0].height / ims[0].width)
    cols = 7; rows = (len(ims) + cols - 1) // cols
    out = Image.new('RGB', (cols * (W + 12) + 12, rows * (H + 12) + 12), (225, 226, 232))
    for i, im in enumerate(ims): out.paste(im.resize((W, H), Image.LANCZOS), (12 + (i % cols) * (W + 12), 12 + (i // cols) * (H + 12)))
    out.save('/tmp/v24/check.jpg', quality=82); print('ok', len(ims))
asyncio.run(main())
