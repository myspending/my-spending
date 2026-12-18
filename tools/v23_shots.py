# Screens of 2.3 for a visual check (sample data only).
import asyncio, json
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
FX = {"parallel": {"buy": 1682.5, "sell": 1682.5, "publishedAt": "2026-12-17T20:11:36.000Z"}, "official": {"cbi": 1510}}
SEED = """(() => { const ms = window.__ms, s = ms.state, now = Date.now(), D = 864e5;
  Object.assign(s.settings, { appearance: 'light', intro: 'off', rates: { at: now, date: '2026-12-11', src: 'test', usd: { USD: 1, EGP: 54.238, IQD: 1514.67, EUR: 0.8571 } } });
  s.ledger = { books: [{ id: 'a', name: 'Ahmed', col: 8, c: 1 }, { id: 'y', name: 'Aya', col: 4, c: 2 }, { id: 'k', name: 'Karim', col: 2, c: 3 }, { id: 'o', name: 'Omar', col: 6, c: 4 }], entries: [
    { id: 'e1', b: 'a', dir: 'out', amt: 100000, cur: 'EGP', note: 'Cairo trip', ts: now - 15 * D, c: 1 }, { id: 'e2', b: 'a', dir: 'out', amt: 5000000, cur: 'IQD', note: 'Phone screen', ts: now - 6 * D, c: 2 },
    { id: 'e3', b: 'a', dir: 'out', amt: 10000, cur: 'USD', note: 'Cash', ts: now - 13 * D, c: 3 }, { id: 'e4', b: 'a', dir: 'in', amt: 50000, cur: 'EGP', note: 'Lunch', ts: now - 10 * D, c: 4 },
    { id: 'e5', b: 'a', dir: 'out', amt: 200000, cur: 'EGP', note: 'Books', ts: now - 23 * D, c: 5, paid: 200000, pd: now - 8 * D },
    { id: 'e6', b: 'y', dir: 'out', amt: 75000000, cur: 'IQD', note: 'Gold', ts: now - 6 * D, c: 6 }, { id: 'e7', b: 'y', dir: 'in', amt: 20000, cur: 'USD', note: 'Cash from Aya', ts: now - 12 * D, c: 7 },
    { id: 'e8', b: 'k', dir: 'out', amt: 40000000, cur: 'IQD', note: 'Loan', ts: now - 3 * D, c: 8 }, { id: 'e9', b: 'o', dir: 'in', amt: 1200000, cur: 'EGP', note: 'Rent share', ts: now - 2 * D, c: 9 }] };
  ms.persistNow(); ms.render(); })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b)
        await ctx.route('https://iraqsm.com/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(FX), headers={'access-control-allow-origin': '*'}))
        pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
        await pg.evaluate(SEED); await pg.evaluate("window.__ms.refreshIqd(true)")
        await pg.add_style_tag(content='#toast{display:none!important}')
        await tab(pg, 'settings'); await pg.click('.thc[data-v="lime"]'); await tab(pg, 'home'); await pg.wait_for_timeout(300)
        shots = []
        async def snap(name):
            await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(350); await pg.screenshot(path=f'/tmp/v23/{name}.png'); shots.append(name)
        await snap('1-home')
        await pg.click('.pk', position={'x': 60, 'y': 20}); await snap('2-ledger-wallet')
        for look in ['notebook', 'balance', 'tiles']:
            await pg.evaluate(f"(() => {{ window.__ms.state.settings.ledgerLook = '{look}'; window.__ms.render(); }})()"); await snap(f'3-{look}')
        await pg.evaluate("(() => { window.__ms.state.settings.ledgerLook = 'wallet'; window.__ms.render(); })()")
        await pg.evaluate("window.__ms.go('book', { id: 'a' })"); await snap('4-book')
        await pg.locator('.row.dbt', has_text='Cairo trip').locator('.stl').click(); await pg.wait_for_timeout(500); await snap('5-settle')
        await pg.click('.sheet [data-act="close"]'); await wait_sheet_gone(pg)
        await pg.click('.lg-add [data-dir="out"]'); await pg.wait_for_selector('#dbtAmt'); await pg.fill('#dbtAmt', '250000'); await pg.click('#dbtCur [data-c="IQD"]'); await pg.wait_for_timeout(300); await snap('6-debt')
        await pg.click('.sheet [data-act="close"]'); await wait_sheet_gone(pg); await pg.click('.nb-back')
        await pg.click('.pk', position={'x': 60, 'y': 20}); await pg.wait_for_timeout(200)
        await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown'); await keypad(pg, '50'); await pg.click('.ag[data-cat="groceries"]'); await snap('7-add')
        await pg.click('#saveCard'); await wait_sheet_gone(pg)
        await pg.evaluate("window.scrollTo(0, document.querySelector('.h-recent').getBoundingClientRect().top + scrollY - 110)"); await snap('8-recent')
        await pg.evaluate("window.scrollTo(0, 0)"); await pg.click('#view .mc[data-act="openPeriod"]'); await pg.wait_for_timeout(200)
        await pg.evaluate("window.scrollTo(0, document.querySelector('.tot').getBoundingClientRect().top + scrollY - 160)"); await snap('9-totals')
        await pg.click('.nb-back'); await tab(pg, 'settings'); await pg.evaluate("window.scrollTo(0, 0)"); await snap('10-settings')
        await pg.click('.thc[data-v="ocean"]'); await tab(pg, 'home'); await pg.evaluate("window.scrollTo(0, 0)"); await snap('11-ocean')
        await pg.evaluate("(() => { window.__ms.state.settings.ledgerOpen = 'swipe'; window.__ms.render(); })()"); await snap('12-swipe')
        await b.close()
    W = 260; ims = [Image.open(f'/tmp/v23/{n}.png').convert('RGB') for n in shots]; H = int(W * ims[0].height / ims[0].width)
    cols = 6; rows = (len(ims) + cols - 1) // cols
    out = Image.new('RGB', (cols * (W + 12) + 12, rows * (H + 12) + 12), (225, 226, 232))
    for i, im in enumerate(ims): out.paste(im.resize((W, H), Image.LANCZOS), (12 + (i % cols) * (W + 12), 12 + (i // cols) * (H + 12)))
    out.save('/tmp/v23/check.jpg', quality=82); print('ok', len(ims))
asyncio.run(main())
