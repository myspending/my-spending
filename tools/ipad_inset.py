import asyncio, json
from playwright.async_api import async_playwright
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
_src = open('/home/claude/build2/ipad_shots.py').read()
exec(_src[_src.index("IPAD_UA ="):_src.index("async def run(")])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await ctx_for(b, 1180, 820)
        pg = await ctx.new_page(); watch(pg, 'inset')
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.add_style_tag(content=':root{--st:24px!important;--sb:20px!important}#toast{display:none!important}')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 3 })")
        await pg.click('#tabbar .tab[data-tab="periods"]'); await pg.wait_for_timeout(200)
        await pg.click('.split-l .row[data-act="openPeriod"] >> nth=0'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelector('.split-r').scrollTop = 500"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f'{OUT}/ip_inset_scrolled.png')
        await ctx.close(); await b.close()
    print('errors:', errors or 'none')
asyncio.run(main())
