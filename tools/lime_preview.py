# Picture for the user: the new icon, then the app in the Lime theme (Home light, Settings, Home dark).
import asyncio, json
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True, user_agent=UA, timezone_id='Africa/Cairo', locale='en-US')
        await ctx.add_init_script(STANDALONE); await ctx.add_init_script(SHARE); await ctx.add_init_script(path='/home/claude/build2/seed2.js')
        await ctx.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(RATES), headers={'access-control-allow-origin': '*'}))
        pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
        await pg.evaluate("(() => { window.__ms.state.settings.appearance = 'light'; window.__ms.persistNow(); window.__ms.render(); })()")
        await pg.add_style_tag(content='#toast{display:none!important}')
        await pg.click('#tabbar .tab[data-tab="settings"]'); await pg.click('[data-act="look"][data-v="lime"]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/limeshots/p-settings.png')
        await pg.click('#tabbar .tab[data-tab="home"]'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/limeshots/p-home.png')
        await pg.evaluate("(() => { window.__ms.state.settings.appearance = 'dark'; window.__ms.persistNow(); window.__ms.render(); document.documentElement.dataset.theme = 'dark'; })()"); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/limeshots/p-dark.png')
        await b.close()
    icon = Image.open('/home/claude/icon-final/icon_full.png').convert('RGB')
    shots = [Image.open(f'/tmp/limeshots/p-{n}.png').convert('RGB') for n in ['home', 'settings', 'dark']]
    W, H = 780, int(780 * shots[0].height / shots[0].width)
    pad, gap, IW = 60, 60, 520
    out = Image.new('RGB', (pad * 2 + IW + gap + 3 * W + 2 * gap, pad * 2 + H), (232, 233, 238))
    ic = icon.resize((IW, IW), Image.LANCZOS)
    m = Image.new('L', (IW, IW), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, IW - 1, IW - 1), radius=int(IW * .2237), fill=255)
    out.paste(ic, (pad, pad + (H - IW) // 2), m)
    for i, im in enumerate(shots):
        im = im.resize((W, H), Image.LANCZOS)
        mm = Image.new('L', (W, H), 0); ImageDraw.Draw(mm).rounded_rectangle((0, 0, W - 1, H - 1), radius=90, fill=255)
        out.paste(im, (pad + IW + gap + i * (W + gap), pad), mm)
    out.save('/home/claude/dist2/Lime theme.jpg', quality=88)
    print('saved', out.size)
asyncio.run(main())
