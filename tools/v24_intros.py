# Frames of the Shine, Bounce and Lime openings (sample data only).
import asyncio, json, time
from playwright.async_api import async_playwright
from PIL import Image
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
_s = open('/home/claude/build2/test_splash.py').read(); _a = _s.index('NOT_AUTOMATED =')
exec(_s[_a:_s.index('async def main():', _a)])
exec(_s[_s.index('async def ctx_with'):_s.index('SHOWN =')])
shots = []
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for intro, color in [('shine', 'sapphire'), ('bounce', 'burgundy'), ('shine', 'champagne'), ('lime', 'sapphire')]:
            ctx = await ctx_with(b); pg = await ctx.new_page()
            await with_data(pg, intro=intro, introSec=3, cardColor=color)
            await pg.reload(); await pg.wait_for_function("document.getElementById('splash')", timeout=3000); t = 0
            for ms in ([200, 700, 1300, 2300, 2750] if intro != 'lime' else [1300, 2300]):
                await pg.wait_for_timeout(ms - t); t = ms
                n = f'i-{intro}-{color}-{ms}'; await pg.screenshot(path=f'/tmp/v24/{n}.png'); shots.append(n)
            await ctx.close()
        await b.close()
    W = 210; ims = [Image.open(f'/tmp/v24/{n}.png').convert('RGB') for n in shots]; H = int(W * ims[0].height / ims[0].width)
    cols = 9; rows = (len(ims) + cols - 1) // cols
    out = Image.new('RGB', (cols * (W + 8) + 8, rows * (H + 8) + 8), (225, 226, 232))
    for i, im in enumerate(ims): out.paste(im.resize((W, H), Image.LANCZOS), (8 + (i % cols) * (W + 8), 8 + (i // cols) * (H + 8)))
    out.save('/tmp/v24/intros.jpg', quality=80); print('ok', len(shots))
asyncio.run(main())
