import asyncio
from playwright.async_api import async_playwright
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'iphone')
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.add_style_tag(content='#toast{display:none!important}')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 3 })"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/iph_home.png')
        await pg.click('#tabbar .tab[data-tab="periods"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/iph_periods.png')
        await pg.click('[data-act="compare"]'); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/iph_compare.png', full_page=True)
        await ctx.close(); await b.close()
    print('errors:', errors or 'none')
asyncio.run(main())
