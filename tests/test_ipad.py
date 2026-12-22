import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
_src = open(HERE + '/ipad_shots.py').read()
exec(_src[_src.index("IPAD_UA ="):_src.index("async def run(")])
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
async def state(pg):
    return await pg.evaluate("""() => ({ w: window.__ms.wide, stack: window.__ms.ui.stack.map(x => x.page + (x.id ? ':' + x.id : '')), tab: window.__ms.ui.tab,
      back: !!document.querySelector('.split-r .nb-back, #view > .pg .nb-back, #view .nb-back'),
      backTxt: (document.querySelector('.nb-back') || {}).textContent || '',
      sel: [...document.querySelectorAll('.split-l .sel')].map(e => e.dataset.act + (e.dataset.id ? ':' + e.dataset.id : '')),
      winScroll: document.documentElement.scrollHeight - innerHeight,
      rightTitle: ((document.querySelector('.split-r h1.bt') || document.querySelector('.split-r .nb-t') || {}).textContent || '').trim() })""")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await ctx_for(b, 820, 1180)
        pg = await ctx.new_page(); watch(pg, 'ipad')
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 3 })")
        cid = await pg.evaluate("window.__ms.state.periods.find(p => p.end == null).id")
        past = await pg.evaluate("window.__ms.state.periods.filter(p => p.end != null).sort((a,b)=>b.end-a.end).map(p => p.id)")
        s = await state(pg)
        check(s['w']['wide'] and not s['w']['split'], 'iPad portrait: wide layout on Home, no list+details there')
        check(await pg.locator('.hgrid .h-cats').count() == 1, 'Home has the two-column grid')
        await pg.click('#tabbar .tab[data-tab="periods"]'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['w']['split'] and s['stack'] == [] and 'openPeriod:' + cid in s['sel'], f'Periods: list + current period details, current card marked {s["sel"]}')
        check(not s['back'], 'no back button on the first page on the right')
        check(s['winScroll'] <= 1, f'the page itself does not scroll, only the two sides ({s["winScroll"]})')
        # pick a past period on the left
        await pg.click(f'.split-l .row[data-id="{past[0]}"]'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'] == ['period:' + past[0]] and 'openPeriod:' + past[0] in s['sel'] and not s['back'], 'picking a past period shows it on the right and marks it')
        # go deeper on the right: a category
        await pg.click('.split-r [data-act="openCat"] >> nth=0'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'][0] == 'period:' + past[0] and s['stack'][1].startswith('category') and s['back'], f'category opens on the right with a back button ({s["backTxt"].strip()})')
        check('openPeriod:' + past[0] in s['sel'], 'the period stays marked on the left')
        await pg.click('.split-r .nb-back'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'] == ['period:' + past[0]], 'back returns to the period')
        # picking another period on the left replaces the right side
        await pg.click(f'.split-l .row[data-id="{past[1]}"]'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'] == ['period:' + past[1]], 'another period replaces it (no long back chain)')
        # from the default (nothing picked), deeper pages still have a way back
        await pg.click('#tabbar .tab[data-tab="periods"]'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'] == [], 'tapping the Periods tab goes back to the start')
        await pg.click('.split-r [data-act="openCat"] >> nth=0'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'][0] == 'period:' + cid and s['back'] and 'Details' in s['backTxt'], f'from the default details, a category has "Details" back ({s["stack"]})')
        await pg.click('.split-r .nb-back'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'] == ['period:' + cid] and not s['back'], 'back shows the current period again')
        # Compare from the left
        await pg.click('.split-l [data-act="compare"]'); await pg.wait_for_timeout(300)
        s = await state(pg)
        check(s['stack'] == ['compare'] and 'compare' in s['sel'], 'Compare opens on the right, its button marked')
        svgw = await pg.evaluate("(() => { const s = document.querySelector('.split-r svg.run'); return s ? [s.viewBox.baseVal.width, Math.round(s.getBoundingClientRect().width)] : null })()")
        check(svgw is not None and abs(svgw[0] - svgw[1]) <= 40, f'running-total chart drawn about as wide as its card, so it is not stretched ({svgw})')
        # Settings
        await pg.click('#tabbar .tab[data-tab="settings"]'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'] == [] and 'goBackup' in s['sel'] and 'Backup' in s['rightTitle'], f'Settings: Backup and sync shown and marked ({s["rightTitle"]})')
        await pg.click('.split-r .row[data-act="github"]'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'] == ['backup', 'github'] and s['back'] and 'goBackup' in s['sel'], f'Connect GitHub opens with a back button ({s["backTxt"].strip()})')
        await pg.click('.split-l .row[data-act="cardColor"]'); await pg.wait_for_timeout(200)
        s = await state(pg)
        check(s['stack'] == ['cardColor'] and 'cardColor' in s['sel'] and not s['back'], 'Card color from the list replaces it')
        await pg.click('.split-r [data-act="setCard"] >> nth=1'); await pg.wait_for_timeout(200)
        col = await pg.evaluate("window.__ms.state.settings.cardColor")
        check(col != 'sapphire', f'changing the card color works on the right ({col})')
        # Add an expense from the Periods tab (sheet in the middle)
        await pg.click('#tabbar .tab[data-tab="home"]')
        n0 = await pg.evaluate("window.__ms.state.periods.find(p => p.end == null).items.length")
        await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown')
        box = await pg.locator('.sheet.full').bounding_box()
        check(abs((box['x'] + box['width'] / 2) - 410) < 3 and box['y'] > 40, f'Add window in the middle of the screen ({round(box["x"])},{round(box["y"])} {round(box["width"])}x{round(box["height"])})')
        for k in '75': await pg.click(f'.key[data-k="{k}"]')
        await pg.click('.ag >> nth=2'); await pg.click('#saveBtn'); await wait_sheet_gone(pg)
        n1 = await pg.evaluate("window.__ms.state.periods.find(p => p.end == null).items.length")
        check(n1 == n0 + 1, 'adding an expense works on iPad')
        # landscape: keypad on the right
        await pg.set_viewport_size({'width': 1180, 'height': 820}); await pg.wait_for_timeout(500)
        await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown'); await pg.wait_for_timeout(350)
        kb = await pg.locator('.sheet.full .kb').bounding_box(); sc = await pg.locator('.sheet.full .add-scroll').bounding_box(); sh = await pg.locator('.sheet.full').bounding_box()
        check(kb['x'] > sc['x'] + sc['width'] - 2 and sh['y'] >= 0 and sh['y'] + sh['height'] <= 820, f'landscape: keypad beside the form, whole window on screen')
        sv = await pg.locator('#saveBtn').bounding_box(); nt = await pg.locator('#note').bounding_box()
        check(nt['y'] + nt['height'] <= sv['y'] + 1, 'landscape: the note box is not hidden behind Save')
        await pg.click('.sheet.full [data-act="close"]'); await wait_sheet_gone(pg)
        # rotate / split screen: stack is kept
        await pg.click('#tabbar .tab[data-tab="periods"]'); await pg.click(f'.split-l .row[data-id="{past[0]}"]'); await pg.wait_for_timeout(200)
        await pg.set_viewport_size({'width': 507, 'height': 1180}); await pg.wait_for_timeout(600)
        s = await state(pg)
        check(not s['w']['wide'] and await pg.locator('.split').count() == 0 and s['stack'] == ['period:' + past[0]] and s['back'], 'narrow Split View: iPhone layout, same page with a back button')
        await pg.set_viewport_size({'width': 820, 'height': 1180}); await pg.wait_for_timeout(600)
        s = await state(pg)
        check(s['w']['split'] and s['stack'] == ['period:' + past[0]], 'wide again: list + the same period')
        # iPhone: unchanged layout
        await ctx.close()
        ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'iphone')
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 3 })")
        s = await state(pg)
        has = await pg.evaluate("[document.body.classList.contains('wide'), !!document.querySelector('.split'), getComputedStyle(document.querySelector('.hgrid')).display]")
        check(not s['w']['wide'] and has == [False, False, 'block'], f'iPhone: same one-column layout ({has})')
        await pg.click('#tabbar .tab[data-tab="periods"]'); await pg.wait_for_timeout(200)
        check(await pg.locator('.split').count() == 0 and await pg.locator('.row[data-act="openPeriod"] .chv').count() > 0, 'iPhone: Periods is the normal list with arrows')
        await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown'); await pg.wait_for_timeout(350)
        sh = await pg.locator('.sheet.full').bounding_box()
        check(sh['x'] == 0 and abs(sh['y'] + sh['height'] - 844) < 2, f'iPhone: Add window still slides up from the bottom, full width ({sh})')
        await ctx.close(); await b.close()
    print('console errors:', errors or 'none')
    print('ALL PASSED' if not fails and not errors else f'FAILED {len(fails)}')
asyncio.run(main())
