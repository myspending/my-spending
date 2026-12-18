import asyncio, json
from playwright.async_api import async_playwright
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
# Safari keeps <button> at its content width inside grid cells; force the same here to check the fix
EMUL = 'button{justify-self:start!important} #toast{display:none!important}'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b)
        pg = await ctx.new_page()
        watch(pg, 'emul')
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.add_style_tag(content=EMUL)
        await pg.evaluate("window.__ms.state = window.__seed2()")
        await pg.wait_for_timeout(400); await pg.screenshot(path=f'{OUT}/s1.png')
        await tab(pg, 'settings'); await pg.click('[data-act="cardColor"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/s2.png')
        await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown'); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'{OUT}/s3.png')
        await pg.click('.ag.new'); await pg.wait_for_selector('#catName'); await pg.wait_for_timeout(400)
        await pg.screenshot(path=f'{OUT}/s4.png')
        await pg.locator('.sheet.shown').last.locator('[data-act="close"]').first.click(); await pg.wait_for_timeout(400)
        await pg.click('.sheet.full [data-act="close"]'); await wait_sheet_gone(pg)
        await tab(pg, 'periods'); await pg.click('[data-act="compare"]'); await pg.wait_for_selector('.cmpsel'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/s5.png')
        w = await pg.evaluate("[...document.querySelectorAll('.psel')].map(e => Math.round(e.getBoundingClientRect().width))")
        print('compare card widths', w)
        await tab(pg, 'settings'); await pg.click('[data-act="cardColor"]')
        w = await pg.evaluate("[...document.querySelectorAll('.ccc .mini')].map(e => Math.round(e.getBoundingClientRect().width))")
        print('color card widths', w)
        await b.close()
    print('errors', errors or 'none')
asyncio.run(main())
