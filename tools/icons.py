"""Draws the app icon again ("my spending" on lime) at 1024 px and saves the sizes the app needs in app/icons.

  python3 tools/icons.py

The two fonts in app/fonts hold only the letters of the logo, so other words need the full fonts (Unbounded, Sora)."""
import asyncio, os, tempfile
from PIL import Image
from playwright.async_api import async_playwright
S = 1024
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MY = f'file://{ROOT}/app/fonts/brand-my.woff2'
SP = f'file://{ROOT}/app/fonts/brand-sp.woff2'
TMP = tempfile.mkdtemp()
def page(my_w, my_h, my_y, sp_w, sp_h, sp_y):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:BMy;font-weight:900;src:url({MY}) format('woff2')}}
@font-face{{font-family:BSp;font-weight:800;src:url({SP}) format('woff2')}}
html,body{{margin:0;background:#000}}
.ic{{position:relative;width:{S}px;height:{S}px;overflow:hidden;background:linear-gradient(160deg,#E4FF6B 0%,#B6F23A 50%,#86D21F 100%)}}
.f{{position:absolute;left:50%;transform:translate(-50%,-50%);white-space:nowrap;line-height:1;color:#101A06}}
#my{{font-family:BMy;font-weight:900;letter-spacing:-.03em;top:{my_y}%}}
#sp{{font-family:BSp;font-weight:800;letter-spacing:.005em;top:{sp_y}%}}
</style></head><body><div class="ic" id="ic"><div class="f" id="my" data-w="{my_w}" data-h="{my_h}">my</div><div class="f" id="sp" data-w="{sp_w}" data-h="{sp_h}">spending</div></div>
<script>window.fit=()=>{{for(const t of document.querySelectorAll('.f')){{const w=+t.dataset.w*{S},h=+t.dataset.h*{S};let s=200;t.style.fontSize=s+'px';const r=t.getBoundingClientRect();
s=Math.min(s*w/r.width,s*h/r.height);t.style.fontSize=s+'px';}}}};</script></body></html>"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = await b.new_page(viewport={'width': S, 'height': S}, device_scale_factor=1)
        for tag, args in [('full', (.8, .6, 42, .68, .15, 75.5)), ('mask', (.6, .45, 43, .51, .113, 68))]:
            path = f'{TMP}/icon_{tag}.html'
            open(path, 'w').write(page(*args))
            await pg.goto('file://' + path); await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(150)
            await pg.evaluate("fit()"); await pg.wait_for_timeout(60)
            print(tag, 'fonts', await pg.evaluate("[document.fonts.check('900 40px BMy','my'), document.fonts.check('800 40px BSp','spending')]"))
            await pg.locator('#ic').screenshot(path=f'{TMP}/icon_{tag}.png')
        await b.close()
    full = Image.open(f'{TMP}/icon_full.png').convert('RGB')
    mask = Image.open(f'{TMP}/icon_mask.png').convert('RGB')
    for name, size, im in [('apple-touch-icon', 180, full), ('icon-192', 192, full), ('icon-512', 512, full), ('icon-maskable-512', 512, mask)]:
        im.resize((size, size), Image.LANCZOS).save(f'{ROOT}/app/icons/{name}.png')
        print(name, size)
asyncio.run(main())
