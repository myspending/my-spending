import asyncio, json, os, shutil, glob
from playwright.async_api import async_playwright
URL = 'http://127.0.0.1:8791/'
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA, timezone_id='Africa/Cairo', locale='en-US')
        await ctx.add_init_script("Object.defineProperty(navigator, 'standalone', { get: () => true });")
        await ctx.add_init_script(path='/home/claude/build2/seed2.js')
        await ctx.route('https://**', lambda r: r.abort())
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL)
        await pg.wait_for_timeout(800)
        v = await pg.evaluate("window.__ms.version")
        print('running version', v)
        # put realistic 1.0 data in, like the user's phone
        await pg.evaluate("localStorage.setItem('myspending.data.v1', JSON.stringify(window.__seedV1()))")
        await pg.reload(); await pg.wait_for_timeout(800)
        print('controlled by service worker:', await pg.evaluate("!!navigator.serviceWorker.controller"))
        print('1.0 shows total:', (await pg.inner_text('#view'))[:120].replace('\n', ' | '))
        # publish 2.0 (what the user does on GitHub)
        for f in glob.glob('/tmp/upg/site/*'): os.remove(f)
        for f in glob.glob('/home/claude/dist2/My Spending/*'): shutil.copy(f, '/tmp/upg/site/')
        # iPhone checks for an update when the app opens; simulate it
        await pg.evaluate("navigator.serviceWorker.getRegistration().then(r => r.update())")
        await pg.wait_for_selector('#toast.show', timeout=20000)
        print('toast in 1.0:', await pg.inner_text('#toast'))
        await pg.click('#toast button')
        await pg.wait_for_load_state('load'); await pg.wait_for_timeout(1000)
        print('now running', await pg.evaluate("window.__ms.version"))
        s = await pg.evaluate("JSON.parse(JSON.stringify(window.__ms.state))")
        print('data after update: v', s['v'], '| periods', len(s['periods']), '| expenses', sum(len(x['items']) for x in s['periods']), '| categories', len(s['categories']))
        print('home:', (await pg.inner_text('.mc')).replace('\n', ' | '))
        await pg.screenshot(path='/home/claude/build2/out/u1_after_update.png')
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
