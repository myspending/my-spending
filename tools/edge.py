import asyncio, json
from playwright.async_api import async_playwright
import importlib.util, sys
spec = importlib.util.spec_from_file_location('t2', '/home/claude/build2/test2.py')
URL = 'http://127.0.0.1:8790/'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
RATES = {"date": "2026-12-11", "usd": {"usd": 1, "egp": 54.238, "iqd": 1514.67, "eur": 0.8571}}
OUT = '/home/claude/build2/out'
errs = []
async def ctxp(b, w, h):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA, timezone_id='Africa/Cairo', locale='en-US')
    await ctx.add_init_script("Object.defineProperty(navigator, 'standalone', { get: () => true });")
    await ctx.add_init_script(path='/home/claude/build2/seed2.js')
    async def rates(route): await route.fulfill(status=200, content_type='application/json', body=json.dumps(RATES))
    await ctx.route('https://cdn.jsdelivr.net/**', rates)
    await ctx.route('https://latest.currency-api.pages.dev/**', rates)
    await ctx.route('https://open.er-api.com/**', lambda r: r.abort())
    pg = await ctx.new_page()
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(URL)
    await pg.wait_for_timeout(300)
    return ctx, pg
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        # small phone
        ctx, pg = await ctxp(b, 375, 667)
        await pg.evaluate("window.__ms.state = window.__seed2()")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/x1_se_home.png')
        await pg.click('.tb-add'); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/x2_se_add.png')
        await ctx.close()
        # big phone, big numbers, IQD, long names
        ctx, pg = await ctxp(b, 430, 932)
        await pg.evaluate("""(() => { const s = window.__seed2({ months: 2 });
          const c = s.periods[0]; c.currency = 'IQD'; c.items.forEach(i => i.amt = i.amt * 1300);
          c.items.push({ id: 'big1', amt: 98765432100, cat: 'other', note: 'A very long note that keeps going and going to test truncation', ts: Date.now(), c: Date.now() });
          s.categories = undefined; s.settings.mainCurrency = 'IQD';
          window.__ms.state = s;
          const st = window.__ms.state; st.categories.push({ id: 'longc', name: 'Children school transport', icon: 'bus', color: 9, hidden: false });
          st.periods[0].items.push({ id: 'lc', amt: 1500000, cat: 'longc', note: '', ts: Date.now(), c: Date.now() + 5 });
          window.__ms.state = st; })()""")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/x3_big_home.png')
        await pg.screenshot(path=f'{OUT}/x3_big_home_full.png', full_page=True)
        await pg.click('.tb-add'); await pg.wait_for_timeout(450)
        dis = await pg.evaluate("document.querySelector('.key[data-k=\".\"]').disabled")
        print('IQD decimal key disabled:', dis)
        await pg.click('.sheet.full [data-act="close"]'); await pg.wait_for_timeout(400)
        await pg.click('.mc[data-act="openPeriod"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/x4_big_details.png')
        await ctx.close()
        # empty states + dark pages
        ctx, pg = await ctxp(b, 390, 844)
        await pg.click('[data-act="obGo"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/x5_empty_home.png')
        await pg.click('#tabbar .tab[data-tab="periods"]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f'{OUT}/x6_empty_periods.png')
        await pg.click('#tabbar .tab[data-tab="insights"]'); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f'{OUT}/x7_empty_insights.png')
        await pg.evaluate("(() => { const s = window.__seed2(); s.settings.appearance = 'dark'; window.__ms.state = s; })()")
        await pg.click('#tabbar .tab[data-tab="home"]'); await pg.wait_for_timeout(200)
        await pg.click('.mc[data-act="openPeriod"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/x8_dark_details.png')
        await pg.click('#tabbar .tab[data-tab="insights"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/x9_dark_insights.png')
        await pg.click('#tabbar .tab[data-tab="periods"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-act="compare"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/x10_dark_compare.png')
        await pg.click('[data-act="pdfCompare"]')
        await pg.wait_for_selector('[data-act="pdfShare"]', timeout=30000); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'{OUT}/x11_dark_pdf_ready.png')
        await ctx.close()
        await b.close()
    print('errors:', errs or 'none')
asyncio.run(main())
