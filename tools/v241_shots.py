# Screens of 2.4.1 for a visual check (sample data only).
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
        await pg.add_style_tag(content='#toast{display:none!important}')
        await pg.evaluate("(() => { const s = window.__ms.state.settings; s.look = 'lime'; s.cardColor = 'lime'; s.ledgerColor = 'lime'; s.ledgerOpen = 'swipe'; window.__ms.ui.ledger = true; window.__ms.persistNow(); window.__ms.render(); })()")
        shots = []
        async def snap(name, y=0):
            await pg.evaluate(f"window.scrollTo(0, {y})"); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(600)
            await pg.screenshot(path=f'/tmp/v24/{name}.png'); shots.append(name)
        await snap('a1-lime-get')
        await pg.evaluate("(() => { const L = window.__ms.state.ledger; L.entries.push({ id: 'zz', b: 'o', dir: 'in', amt: 90000, cur: 'USD', note: 'Car', ts: Date.now(), c: 99 }); window.__ms.render(); })()")
        await snap('a2-lime-give')
        for c in ['sapphire', 'ruby', 'black']:
            await pg.evaluate(f"(() => {{ window.__ms.state.settings.ledgerColor = '{c}'; window.__ms.render(); }})()"); await snap(f'a3-{c}-give')
        await pg.evaluate("(() => { const s = window.__ms.state; s.ledger.entries = s.ledger.entries.filter(e => e.id !== 'zz'); s.settings.ledgerColor = 'sapphire'; window.__ms.render(); })()"); await snap('a4-sapphire-get')
        await pg.evaluate("(() => { window.__ms.state.settings.ledgerColor = 'lime'; window.__ms.go('book', { id: 'y' }); })()"); await snap('b1-card')
        for k in ['table', 'big']:
            await pg.evaluate(f"(() => {{ window.__ms.state.settings.personCard = '{k}'; window.__ms.refresh(); }})()"); await snap(f'b2-{k}')
        await pg.evaluate("(() => { window.__ms.state.settings.personCard = 'card'; window.__ms.refresh(); })()"); await snap('b3-bottom', 2000)
        await pg.click('[data-act="endBook"]'); await pg.wait_for_timeout(600); await pg.screenshot(path='/tmp/v24/b4-confirm.png'); shots.append('b4-confirm')
        await pg.click('.sheet button:has-text("End book")'); await pg.wait_for_timeout(500)
        await snap('c1-ended', 600)
        await pg.click('.list.ended [data-id="y"]'); await snap('c2-ended-page')
        await pg.click('[data-act="editBook"]'); await pg.wait_for_timeout(600); await pg.screenshot(path='/tmp/v24/c3-edit.png'); shots.append('c3-edit')
        await b.close()
    W = 250; ims = [Image.open(f'/tmp/v24/{n}.png').convert('RGB') for n in shots]; H = int(W * ims[0].height / ims[0].width)
    cols = 7; rows = (len(ims) + cols - 1) // cols
    out = Image.new('RGB', (cols * (W + 10) + 10, rows * (H + 10) + 10), (225, 226, 232))
    for i, im in enumerate(ims): out.paste(im.resize((W, H), Image.LANCZOS), (10 + (i % cols) * (W + 10), 10 + (i // cols) * (H + 10)))
    out.save('/tmp/v24/check241.jpg', quality=82); print('ok', shots)
asyncio.run(main())
