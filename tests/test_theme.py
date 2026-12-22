# Lime: the theme made from the app icon, the Lime card color, and the new icon files.
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json
from playwright.async_api import async_playwright
from PIL import Image
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
fails, errors = [], []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg, flush=True)
    if not ok: fails.append(msg)
VARS = "(() => { const c = getComputedStyle(document.documentElement); return ['--btn', '--btnink', '--blue', '--bg'].map(v => c.getPropertyValue(v).trim()); })()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'theme')
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
        await pg.evaluate("(() => { window.__ms.state.settings.appearance = 'light'; window.__ms.state.settings.cardColor = 'emerald'; window.__ms.state.settings.intro = 'writing'; window.__ms.persistNow(); window.__ms.render(); })()")
        print('1. Classic by default')
        check(await pg.evaluate("document.documentElement.dataset.look") == 'classic', 'classic theme to start')
        check(await pg.evaluate(VARS) == ['#0B0B0F', '#FFFFFF', '#007AFF', '#F2F2F7'], 'classic colors')
        print('2. Turn on Lime in Settings')
        await pg.click('#tabbar .tab[data-tab="settings"]')
        check('Theme' in await pg.inner_text('#view') and await pg.locator('[data-act="themes"]').count() == 1, 'Settings has a Theme row')
        await pg.click('[data-act="themes"]'); await pg.wait_for_timeout(200)
        t = await pg.inner_text('#view')
        check('Classic' in t and 'Lime' in t and 'Ocean' in t, 'the Theme page lists the themes')
        await pg.click('[data-act="look"][data-v="lime"]'); await pg.wait_for_timeout(300)
        s = await pg.evaluate("window.__ms.state.settings")
        check(s['look'] == 'lime' and s['cardColor'] == 'lime' and s['intro'] == 'lime', f'Lime theme, Lime card and Lime animation all on ({s["look"]}, {s["cardColor"]}, {s["intro"]})')
        check(await pg.evaluate("document.documentElement.dataset.look") == 'lime', 'page uses the Lime theme')
        check(await pg.evaluate(VARS) == ['#101A06', '#C6FF4A', '#3B7300', '#F2F2F7'], f'lime colors in light mode (Classic background) {await pg.evaluate(VARS)}')
        check(await pg.evaluate("document.querySelector('[data-act=look][data-v=lime]').getAttribute('aria-pressed')") == 'true', 'Lime is marked')
        check('Lime theme on' in await pg.inner_text('#toast'), 'says so')
        check(await pg.evaluate("JSON.parse(localStorage.getItem('myspending.data.v1')).settings.look") == 'lime', 'saved')
        await pg.click('#tabbar .tab[data-tab="home"]'); await pg.wait_for_timeout(500)   # the tab color fades in over 0.2 s
        card = await pg.evaluate("""(() => { const c = document.querySelector('#view .mc'), lo = c.querySelector('.mc-lo'), b = lo.querySelector('b');
          return { cls: c.className, color: getComputedStyle(c).color, lo: lo.innerText.replace(/\\s+/g, ' '), fam: getComputedStyle(b).fontFamily, fam2: getComputedStyle(lo).fontFamily,
            add: getComputedStyle(document.querySelector('.tb-add')).backgroundImage.slice(0, 15), tab: getComputedStyle(document.querySelector('.tab[aria-current=page]')).backgroundColor }; })()""")
        check('k-lime' in card['cls'] and card['color'] == 'rgb(16, 26, 6)', f'Home card is Lime with dark text ({card["color"]})')
        check(card['lo'] == 'my spending' and 'MS Brand' in card['fam'] and 'MS Brand 2' in card['fam2'], f'card name in the icon fonts ({card["fam"]} / {card["fam2"]})')
        check(card['add'].startswith('linear-gradient') and card['tab'] == 'rgb(182, 242, 58)', f'lime + button and lime selected tab ({card["add"]}, {card["tab"]})')
        await pg.wait_for_timeout(400)
        check(await pg.evaluate("document.fonts.check('900 20px \"MS Brand\"', 'my') && document.fonts.check('800 20px \"MS Brand 2\"', 'spending')"), 'icon fonts loaded')
        print('3. Dark mode')
        await pg.evaluate("(() => { window.__ms.state.settings.appearance = 'dark'; window.__ms.persistNow(); window.__ms.render(); })()"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.documentElement.dataset.theme = 'dark'")
        check(await pg.evaluate(VARS) == ['#B6F23A', '#101A06', '#B6F23A', '#000000'], f'lime colors in dark mode {await pg.evaluate(VARS)}')
        print('4. Before the app loads (no flash)')
        await pg.evaluate("(() => { window.__ms.state.settings.appearance = 'light'; window.__ms.persistNow(); })()")
        await pg.route('**/app.js', lambda r: r.abort())
        await pg.reload(); await pg.wait_for_timeout(300)
        check(await pg.evaluate("document.documentElement.dataset.look") == 'lime', 'theme set by the page head, before app.js')
        await pg.unroute('**/app.js'); await pg.reload(); await pg.wait_for_selector('#tabbar')
        print('5. Back to Classic')
        await pg.click('#tabbar .tab[data-tab="settings"]'); await pg.click('[data-act="themes"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-act="look"][data-v="classic"]'); await pg.wait_for_timeout(300)
        s = await pg.evaluate("window.__ms.state.settings")
        check(s['look'] == 'classic' and await pg.evaluate("document.documentElement.dataset.look") == 'classic', 'classic again')
        check(s['cardColor'] == 'lime' and s['intro'] == 'lime', 'the card and animation stay as chosen (change them in their own rows)')
        check(await pg.evaluate(VARS) == ['#0B0B0F', '#FFFFFF', '#007AFF', '#F2F2F7'], 'classic colors back')
        print('6. Bad saved values')
        await pg.evaluate("(() => { const d = JSON.parse(localStorage.getItem('myspending.data.v1')); d.settings.look = 'zzz'; localStorage.setItem('myspending.data.v1', JSON.stringify(d)); })()")
        await pg.reload(); await pg.wait_for_selector('#tabbar')
        check(await pg.evaluate("window.__ms.state.settings.look") == 'classic', 'unknown theme goes back to Classic')
        await ctx.close(); await b.close()
    print('7. The icon files')
    D = ROOT + '/dist/test'
    for f, size in [('apple-touch-icon.png', 180), ('icon-192.png', 192), ('icon-512.png', 512), ('icon-maskable-512.png', 512)]:
        im = Image.open(f'{D}/{f}').convert('RGB')
        px = im.getpixel((size // 2, 4))
        check(im.size == (size, size) and px[1] > 200 and px[2] < 140, f'{f}: {im.size[0]} px, lime ({px})')
    errs = [e for e in errors if 'accounts.google.com' not in e]
    for e in errs: print('ERROR', e)
    print('\nFAILS:', fails if fails else 'none', '| page errors:', len(errs))
asyncio.run(main())
