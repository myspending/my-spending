"""Render the Sapphire app icon (white 'my' / 'spending', same size) at 1024 px, then scale down."""
import asyncio
from PIL import Image
from playwright.async_api import async_playwright
F = 'file:///home/claude/fonts2/node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2'
S = 1024
def page(scale):
    fs = S * 0.175 * scale
    u = S / 180  # brushed lines sized like 1px every 3px on the 180 px icon
    return f"""<!doctype html><html><head><style>
@font-face{{font-family:I;font-weight:600;src:url({F}) format('woff2')}}
html,body{{margin:0;padding:0;background:#111B57}}
.ic{{position:relative;width:{S}px;height:{S}px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:radial-gradient(125% 95% at 0% 0%,#5B7BEA 0%,#2C44B0 42%,#111B57 100%)}}
.ic:before{{content:'';position:absolute;inset:0;background:linear-gradient(118deg,transparent 30%,rgba(255,255,255,.14) 46%,transparent 60%),
  repeating-linear-gradient(90deg,rgba(255,255,255,.03) 0 {u:.2f}px,transparent {u:.2f}px {3*u:.2f}px)}}
.ic span{{position:relative;z-index:2;display:block;color:#fff;font-family:I;font-weight:600;font-size:{fs:.1f}px;letter-spacing:-0.025em;line-height:1.04}}
</style></head><body><div class="ic" id="ic"><span>my</span><span>spending</span></div></body></html>"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for tag, scale in [('full', 1.0), ('mask', 0.78)]:
            pg = await b.new_page(viewport={'width': S, 'height': S}, device_scale_factor=1)
            open(f'/home/claude/build2/icon_{tag}.html', 'w').write(page(scale))
            await pg.goto(f'file:///home/claude/build2/icon_{tag}.html')
            await pg.evaluate("document.fonts.ready")
            await pg.wait_for_timeout(200)
            print(tag, 'font loaded:', await pg.evaluate("document.fonts.check('600 20px I')"))
            await pg.locator('#ic').screenshot(path=f'/home/claude/build2/icon_{tag}.png')
            await pg.close()
        await b.close()
    full = Image.open('/home/claude/build2/icon_full.png').convert('RGB')
    mask = Image.open('/home/claude/build2/icon_mask.png').convert('RGB')
    for name, size, im in [('apple-touch-icon', 180, full), ('icon-192', 192, full), ('icon-512', 512, full), ('icon-maskable-512', 512, mask)]:
        im.resize((size, size), Image.LANCZOS).save(f'/home/claude/ms2/icons/{name}.png')
        print(name, size)
asyncio.run(main())
