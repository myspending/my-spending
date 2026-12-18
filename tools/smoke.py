import asyncio, json, sys
from playwright.async_api import async_playwright
URL = 'http://127.0.0.1:8790/'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
RATES = {"date": "2026-12-11", "usd": {"usd": 1, "egp": 54.238, "iqd": 1514.67, "eur": 0.8571, "sar": 3.75, "aed": 3.6725, "gbp": 0.7468}}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                                  user_agent=UA, timezone_id='Africa/Cairo', locale='en-US')
        await ctx.add_init_script("Object.defineProperty(navigator, 'standalone', { get: () => true });")
        await ctx.add_init_script(path='/home/claude/build2/seed2.js')
        async def rates(route): await route.fulfill(status=200, content_type='application/json', body=json.dumps(RATES))
        await ctx.route('https://cdn.jsdelivr.net/**', rates)
        await ctx.route('https://latest.currency-api.pages.dev/**', rates)
        await ctx.route('https://open.er-api.com/**', lambda r: r.abort())
        pg = await ctx.new_page()
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await pg.goto(URL)
        await pg.wait_for_timeout(600)
        await pg.screenshot(path='/home/claude/build2/out/s0_onboarding.png')
        await pg.evaluate("window.__ms.state = window.__seed2()")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='/home/claude/build2/out/s1_home.png')
        await pg.screenshot(path='/home/claude/build2/out/s1_home_full.png', full_page=True)
        print('errors:', errs)
        await b.close()
asyncio.run(main())
