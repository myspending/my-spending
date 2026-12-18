import asyncio, glob, os, shutil
from playwright.async_api import async_playwright
SITE = '/tmp/upg2.TJOt/site'
URL = 'http://127.0.0.1:8792/'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True, user_agent=UA, timezone_id='Africa/Cairo')
        await ctx.add_init_script("Object.defineProperty(navigator, 'standalone', { get: () => true });")
        await ctx.add_init_script(path='/home/claude/build2/seed2.js')
        await ctx.route('https://**', lambda r: r.abort())
        pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_timeout(800)
        await pg.evaluate("window.__ms.state = window.__seed2()")
        await pg.reload(); await pg.wait_for_timeout(800)
        print('before:', await pg.evaluate("window.__ms.version"), '| controlled:', await pg.evaluate("!!navigator.serviceWorker.controller"))
        for f in ['app.css', 'app.js', 'sw.js']:
            shutil.copy('/home/claude/dist2/My Spending/' + f, SITE + '/' + f)
        await pg.evaluate("navigator.serviceWorker.getRegistration().then(r => r.update())")
        await pg.wait_for_selector('#toast.show', timeout=20000)
        print('toast:', (await pg.inner_text('#toast')).replace(chr(10), ' '))
        await pg.click('#toast button'); await pg.wait_for_load_state('load'); await pg.wait_for_timeout(800)
        s = await pg.evaluate("JSON.parse(JSON.stringify(window.__ms.state))")
        print('after:', await pg.evaluate("window.__ms.version"), '| expenses kept:', sum(len(x['items']) for x in s['periods']))
        await pg.evaluate("window.__ms.setTab ? 0 : 0")
        await pg.click('#tabbar .tab[data-tab="settings"]'); await pg.click('[data-act="cardColor"]'); await pg.wait_for_timeout(300)
        print('color card widths:', await pg.evaluate("[...document.querySelectorAll('.ccc .mini')].map(e => Math.round(e.getBoundingClientRect().width))"))
        await b.close()
asyncio.run(main())
