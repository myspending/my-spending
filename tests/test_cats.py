"""Categories in the order they are used: the most used first, the others under More (invented data only)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json, sys
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
# use: { category: [how many, days ago of the first, days ago of the last] }; extra categories: [id, name, icon]
SET = """(({ use, extra, hide, mine, fixed }) => { const D = 864e5, now = Date.now(), noon = n => { const d = new Date(now - n * D); d.setHours(12, 0, 0, 0); return d.getTime(); }; let n = 0; const items = [];
  for (const [cat, [times, a, b]] of Object.entries(use)) for (let i = 0; i < times; i++) items.push({ id: 'k' + (++n), amt: 1000 + n, cat, note: '', ts: noon(Math.round(a + (b - a) * (times > 1 ? i / (times - 1) : 0))), c: now - n });
  const cats = window.__ms.normalize({ periods: [{ id: 'x', start: 1, end: null, currency: 'EGP', items: [] }] }).categories, k = cats.findIndex(c => c.id === 'other');
  cats.splice(k, 0, ...(extra || []).map(([id, name, icon], i) => ({ id, name, icon, color: i, hidden: false }))); for (const c of cats) if ((hide || []).includes(c.id)) c.hidden = true;
  window.__ms.ui.stack = []; window.__ms.ui.tab = 'home'; window.__ms.state = { v: 2, categories: cats, periods: [{ id: 'p1', name: '', start: noon(400), end: null, currency: 'EGP', items }], settings: Object.assign({ mainCurrency: 'EGP', intro: 'off', iconFix: fixed !== false }, mine ? { catSort: 'mine' } : {}) }; })"""
async def setup(pg, use, **o): await pg.evaluate(f"{SET}({json.dumps(dict(use=use, **o))})"); await pg.evaluate("window.__ms.persistNow()")
async def tiles(pg): return await pg.evaluate("[...document.querySelectorAll('#addCats > *')].map(e => e.classList.contains('more') ? 'MORE' : e.classList.contains('new') ? 'NEW' : e.classList.contains('ag-h') ? '---' : e.dataset.cat)")
async def add(pg): await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown'); await pg.wait_for_timeout(80); return await tiles(pg)
async def close(pg): await pg.click('.sheet.full [data-act="close"]'); await wait_sheet_gone(pg)
async def on(pg): return await pg.evaluate("[...document.querySelectorAll('#addCats .ag[aria-pressed=\"true\"]')].map(e => e.dataset.cat)")
DEF = ['fuel', 'groceries', 'restaurants', 'coffee', 'transport', 'shopping', 'bills', 'health', 'leisure', 'education', 'home', 'other']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'cats')
        print('1. A new user')
        await pg.goto(URL); await pg.wait_for_selector('.ob'); await pg.click('[data-act="obGo"]'); await pg.wait_for_selector('#tabbar .tab')
        check(await add(pg) == DEF + ['NEW'], 'sees every category, and New'); await close(pg)
        await setup(pg, {'coffee': [5, 9, 1], 'bills': [3, 5, 2]}); t = await add(pg)
        check(t == ['coffee', 'bills'] + [c for c in DEF if c not in ('coffee', 'bills')] + ['NEW'], f'after a few expenses: the used ones first, nothing hidden yet ({t[:4]})'); await close(pg)

        print('2. Sorted by use')
        USE = {'groceries': [12, 50, 1], 'coffee': [9, 40, 0], 'fuel': [4, 30, 6], 'health': [4, 30, 2], 'transport': [1, 59, 59]}
        await setup(pg, USE); t = await add(pg)
        check(t == ['groceries', 'coffee', 'health', 'fuel', 'transport', 'MORE'], f'most used first, with the same use the latest one first, and the rest under More ({t})')
        box = await pg.evaluate("[getComputedStyle(document.getElementById('addCats')).gridTemplateColumns.split(' ').length, document.querySelector('#addCats .sq').getBoundingClientRect().width]"); check(box == [4, 54], f'bigger icons, 4 in a row ({box})')
        await pg.click('.ag.more'); await pg.wait_for_timeout(500); t = await tiles(pg)
        check(t == ['groceries', 'coffee', 'health', 'fuel', 'transport', '---'] + [c for c in DEF if c not in USE] + ['NEW'], f'More shows all the others, and New ({t[5:]})')
        await pg.click('.ag[data-cat="education"]'); t = await tiles(pg)
        check(t == ['groceries', 'coffee', 'health', 'fuel', 'transport', 'education', 'MORE'] and await on(pg) == ['education'], 'picking one puts it in the first list and closes More')
        await pg.click('.ag[data-cat="coffee"]'); check(await on(pg) == ['coffee'] and await tiles(pg) == t, 'changing your mind works, nothing jumps')
        await pg.click('.ag[data-cat="education"]'); await keypad(pg, '40'); await pg.click('#saveBtn'); await wait_sheet_gone(pg)
        t = await add(pg); check(t == ['groceries', 'coffee', 'health', 'fuel', 'education', 'transport', 'MORE'], f'next time it is there by itself ({t})'); await close(pg)

        print('3. Two months, counted from the last expense')
        await setup(pg, {'groceries': [20, 160, 100], 'bills': [30, 300, 165], 'home': [2, 159, 159]}); t = await add(pg)
        check(t == ['groceries', 'home', 'MORE'], f'after a long break the list is still yours, and older use does not count ({t})'); await close(pg)

        print('4. Many categories in use')
        X = [[f'x{i}', f'Extra {i}', 'tag'] for i in range(6)]
        await setup(pg, {**{c: [30 - i, 40, 1] for i, c in enumerate(DEF[:9])}, **{f'x{i}': [6 - i, 30, 2] for i in range(5)}}, extra=X); t = await add(pg)
        check(len(t) == 12 and t[-1] == 'MORE' and t[:9] == DEF[:9] and t[9:11] == ['x0', 'x1'], f'at most 11 and More: always 3 rows ({t})')
        await pg.click('.ag.more'); t = await tiles(pg); check(t[12:15] == ['x2', 'x3', 'x4'], f'under More the used ones come first too ({t[12:]})')
        await pg.click('.ag[data-cat="x4"]'); t = await tiles(pg); check(len(t) == 12 and t[10] == 'x4' and 'x1' not in t, 'a chosen one takes the last place, still 3 rows'); await close(pg)

        print('5. Kept under More by hand')
        await setup(pg, USE, hide=['coffee']); t = await add(pg); check('coffee' not in t and t[-1] == 'MORE', 'not in the first list, although it is used a lot'); await pg.click('.ag.more'); check((await tiles(pg))[5] == 'coffee', 'it is the first one under More'); await close(pg)

        print('6. Editing and adding from a category page')
        await setup(pg, USE); await pg.evaluate("(() => { const p = window.__ms.state.periods[0]; p.items.push({ id: 'old1', amt: 500, cat: 'leisure', note: 'Cinema long ago', ts: Date.now() - 200 * 864e5, c: 1 }); window.__ms.persistNow(); const m = window.__ms; m.ui.stack = []; m.go('category', { pid: 'p1', cat: 'leisure' }); })()")
        await pg.click('.nb [data-act="add"], .nb-i[data-act="add"]') if await pg.locator('.nb [data-act="add"], .nb-i[data-act="add"]').count() else await pg.click('.tb-add')
        await pg.wait_for_selector('.sheet.full.shown'); t = await tiles(pg); check(t[-2:] == ['leisure', 'MORE'] and await on(pg) == ['leisure'], f'the category of the page is chosen and visible ({t})'); await close(pg)
        await pg.locator('#view [data-act="edit"]').first.click(); await pg.wait_for_selector('.sheet.full.shown'); check(await on(pg) == ['leisure'], 'so is the one of an old expense'); await close(pg)

        print('7. New categories')
        await add(pg); await pg.click('.ag.more'); await pg.click('.ag.new'); await pg.wait_for_selector('#catName'); await pg.fill('#catName', 'Garden'); await pg.click('[data-act="catSave"]'); await pg.wait_for_timeout(450)
        gid = await pg.evaluate("window.__ms.state.categories.find(c => c.name === 'Garden').id"); t = await tiles(pg); check(await on(pg) == [gid] and t[-1] == 'MORE' and '---' not in t, 'made while adding: chosen right away'); await close(pg)
        t = await add(pg); check(gid in t[:-1], 'and it stays in the first list for a week, even if it is not used yet'); await close(pg)
        await pg.evaluate(f"(() => {{ const c = window.__ms.state.categories.find(c => c.id === '{gid}'); c.u = Date.now() - 8 * 864e5; }})()"); t = await add(pg); check(gid not in t, 'after that it waits under More'); await close(pg)

        print('8. Settings')
        await setup(pg, USE, hide=['fuel']); await tab(pg, 'settings'); await pg.click('[data-act="categories"]'); rows = "[...document.querySelectorAll('#view .cat-row')].map(e => e.dataset.id)"
        r = await pg.evaluate(rows); check(r[:4] == ['groceries', 'coffee', 'health', 'transport'] and r[4] == 'fuel' and len(r) == 12, f'the same order as when you add ({r})')
        t = await pg.inner_text('#view'); check('Used 12 times in 2 months' in t and 'kept under More' in t and 'Not used yet' in t and await pg.locator('[data-drag]').count() == 0, 'it says how often, and why something is under More')
        await pg.click('[data-act="catSort"][data-v="mine"]'); r = await pg.evaluate(rows); check(r == DEF and await pg.locator('[data-drag]').count() == 12, 'My order: the own order, with handles')
        await tab(pg, 'home'); t = await add(pg); check(t == [c for c in DEF if c != 'fuel'] + ['MORE'], f'and the add window follows it; only what was put under More is there ({t})'); await close(pg)
        await pg.reload(); await pg.wait_for_selector('#tabbar .tab'); t = await add(pg); check(t[0] == 'groceries' and t[1] == 'restaurants', 'the choice is kept after a restart'); await close(pg)
        await tab(pg, 'settings'); await pg.click('[data-act="categories"]'); await pg.click('[data-act="editCat"][data-cat="coffee"]'); await pg.wait_for_selector('#catName'); check(await pg.get_attribute('[data-act="catHide"]', 'aria-checked') == 'false', '"Keep under More" is off'); await pg.click('[data-act="catHide"]'); await pg.click('[data-act="catSave"]'); await pg.wait_for_timeout(400)
        check(await pg.evaluate("window.__ms.state.categories.find(c => c.id === 'coffee').hidden") is True, 'and can be turned on'); await pg.click('[data-act="editCat"][data-cat="other"]'); await pg.wait_for_selector('#catName'); check(await pg.locator('[data-act="catHide"]').count() == 0, 'Other has no such switch'); await pg.click('.sheet [data-act="close"]'); await wait_sheet_gone(pg)

        print('9. Filter')
        await setup(pg, USE); await pg.click('#view [data-act="filter"]'); await pg.wait_for_selector('#filtBody .chp[data-cat]'); r = await pg.evaluate("[...document.querySelectorAll('#filtBody .chp[data-cat]')].map(e => e.dataset.cat)"); check(r[:3] == ['groceries', 'coffee', 'health'] and len(r) == 12, 'the filter uses the same order'); await pg.click('.sheet [data-act="close"]'); await wait_sheet_gone(pg)

        print('10. Icons that an earlier import got wrong')
        await setup(pg, USE, extra=[['t1', 'Transportation', 'dumbbell'], ['t2', 'Parking', 'tag'], ['t3', 'Accommodation', 'tag'], ['t4', 'Sports club', 'dumbbell'], ['t5', 'Whatever', 'tag'], ['t6', 'Hotel', 'smile'], ['t7', 'موقف السيارة', 'tag']], fixed=False)
        await pg.reload(); await pg.wait_for_selector('#tabbar .tab'); r = await pg.evaluate("window.__ms.state.categories.filter(c => c.id.startsWith('t') && c.id.length === 2).map(c => c.icon)")
        check(r == ['bus', 'parking', 'bed', 'dumbbell', 'tag', 'smile', 'parking'], f'are corrected; icons that you chose stay ({r})')
        await pg.evaluate("(() => { window.__ms.state.categories.find(c => c.id === 't2').icon = 'tag'; window.__ms.persistNow(); })()"); await pg.reload(); await pg.wait_for_selector('#tabbar .tab'); check(await pg.evaluate("window.__ms.state.categories.find(c => c.id === 't2').icon") == 'tag', 'only once: a tag you choose later stays a tag')
        r = await pg.evaluate("['Transportation', 'Business', 'Parent', 'Chair', 'Bus', 'Public transport', 'Car', 'Card fees', 'Pets', 'Education', 'مواصلات', 'صيدلية'].map(window.__ms.guessIcon)"); check(r == ['bus', 'tag', 'tag', 'tag', 'bus', 'bus', 'car', 'tag', 'paw', 'book', 'bus', 'pill'], f'names are read by whole words ({r})')

        print('11. Long names and other screens')
        LONG = [['l1', 'Transportation', 'bus'], ['l2', 'Accommodation', 'bed'], ['l3', 'Entertainment', 'clapper']]
        await setup(pg, {**USE, 'l1': [3, 20, 5], 'l2': [3, 20, 5], 'l3': [2, 20, 5]}, extra=LONG)
        CUT = "[...document.querySelectorAll('#addCats .ag>span:last-child')].filter(e => e.scrollWidth > e.clientWidth).map(e => e.textContent)"
        for w, h in ((390, 844), (430, 932), (375, 667)):
            await pg.set_viewport_size({'width': w, 'height': h}); await add(pg); r = await pg.evaluate(CUT); small = await pg.evaluate("Math.min(...[...document.querySelectorAll('#addCats .ag>span:last-child')].map(e => parseFloat(getComputedStyle(e).fontSize)))")
            over = await pg.evaluate("document.querySelector('.add-scroll').scrollWidth - document.querySelector('.add-scroll').clientWidth"); check(not r and over <= 0, f'{w} px: no name is cut ({r or "smallest letters " + str(small) + " px"})'); await close(pg)
        await ctx.close(); ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'ipad'); await pg.set_viewport_size({'width': 1024, 'height': 1366}); await pg.goto(URL); await pg.wait_for_selector('.ob'); await setup(pg, USE); t = await add(pg)
        check(t[-1] == 'MORE' and await pg.evaluate("getComputedStyle(document.getElementById('addCats')).gridTemplateColumns.split(' ').length") == 6, 'iPad: 6 in a row'); await ctx.close(); await b.close()
    print('FAILS:', fails or 'none', '| page errors:', errors or 0); sys.exit(1 if fails or errors else 0)
asyncio.run(main())
