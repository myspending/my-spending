# Frames of the new opening animations and the card switch, plus the other book looks (sample data only).
import asyncio, json
from playwright.async_api import async_playwright
from PIL import Image
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
SEED = open('/home/claude/build2/v23_shots.py').read().split('SEED = """')[1].split('"""')[0]
FX = {"parallel": {"buy": 1682.5, "sell": 1682.5, "publishedAt": "2026-12-17T20:11:36.000Z"}, "official": {"cbi": 1510}}
shots = []
async def page(b, **st):
    ctx = await new_ctx(b)
    async def fx(route): await route.fulfill(status=200, content_type='application/json', body=json.dumps(FX), headers={'access-control-allow-origin': '*'})
    await ctx.route('https://iraqsm.com/**', fx)
    pg = await ctx.new_page(); await pg.goto(URL); await pg.wait_for_selector('.ob')
    await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })"); await pg.evaluate(SEED)
    await pg.evaluate(f"(() => {{ Object.assign(window.__ms.state.settings, {json.dumps(st)}); window.__ms.persistNow(); window.__ms.render(); }})()")
    await pg.add_style_tag(content='#toast{display:none!important}')
    return ctx, pg
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for intro, color in [('shine', 'sapphire'), ('bounce', 'burgundy'), ('lime', 'sapphire')]:
            ctx, pg = await page(b, intro=intro, introSec=3, cardColor=color)
            await pg.reload(); t = 0
            for ms in ([250, 900, 1700, 2500] if intro != 'lime' else [1400]):
                await pg.wait_for_timeout(ms - t); t = ms
                n = f'i-{intro}-{ms}'; await pg.screenshot(path=f'/tmp/v24/{n}.png'); shots.append(n)
            await ctx.close()
        ctx, pg = await page(b, look='classic', cardColor='sapphire', ledgerColor='burgundy')
        for k in ['rise', 'slide', 'flip', 'fade']:
            await pg.evaluate(f"(() => {{ window.__ms.state.settings.swapAnim = '{k}'; window.__ms.ui.ledger = false; window.__ms.render(); }})()"); await pg.wait_for_timeout(300)
            await pg.click('.pk', position={'x': 60, 'y': 20}); await pg.wait_for_timeout(150)
            n = f's-{k}'; await pg.screenshot(path=f'/tmp/v24/{n}.png'); shots.append(n)
        await pg.wait_for_timeout(700)
        for look in ['notebook', 'balance', 'tiles']:
            await pg.evaluate(f"(() => {{ window.__ms.state.settings.ledgerLook = '{look}'; window.__ms.render(); }})()"); await pg.wait_for_timeout(400)
            await pg.evaluate("window.scrollTo(0, 330)"); await pg.wait_for_timeout(300)
            n = f'l-{look}'; await pg.screenshot(path=f'/tmp/v24/{n}.png'); shots.append(n)
        await ctx.close()
        ctx, pg = await page(b, look='midnight', cardColor='sapphire', ledgerColor='black', personCard='table')
        await pg.evaluate("window.__ms.go('book', { id: 'a' })"); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/v24/d-table.png'); shots.append('d-table')
        await pg.evaluate("(() => { window.__ms.state.settings.personCard = 'big'; window.__ms.refresh(); })()"); await pg.wait_for_timeout(400)
        await pg.screenshot(path='/tmp/v24/d-big.png'); shots.append('d-big')
        await ctx.close(); await b.close()
    W = 230; ims = [Image.open(f'/tmp/v24/{n}.png').convert('RGB') for n in shots]; H = int(W * ims[0].height / ims[0].width)
    cols = 8; rows = (len(ims) + cols - 1) // cols
    out = Image.new('RGB', (cols * (W + 10) + 10, rows * (H + 10) + 10), (225, 226, 232))
    for i, im in enumerate(ims): out.paste(im.resize((W, H), Image.LANCZOS), (10 + (i % cols) * (W + 10), 10 + (i // cols) * (H + 10)))
    out.save('/tmp/v24/frames.jpg', quality=80); print('ok', shots)
asyncio.run(main())
