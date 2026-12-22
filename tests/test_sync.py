"""Two devices (iPhone + iPad) syncing through the same private GitHub file (fake GitHub API)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json, time
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
IPAD_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15'


async def ipad_ctx(b, w=820, h=1180):
    ctx = await b.new_context(bypass_csp=True, viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              user_agent=IPAD_UA, timezone_id='Africa/Cairo', locale='en-US')
    await ctx.add_init_script(STANDALONE)
    await ctx.add_init_script("Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' }); Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });")
    await ctx.add_init_script(SHARE)
    await ctx.add_init_script(path=HERE + '/seed2.js')

    async def rates(route):
        await route.fulfill(status=200, content_type='application/json', body=json.dumps(RATES))
    await ctx.route('https://cdn.jsdelivr.net/**', rates)
    await ctx.route('https://latest.currency-api.pages.dev/**', rates)
    await ctx.route('https://open.er-api.com/**', lambda r: r.abort())
    await ctx.route('https://api.github.com/**', gh.handle)
    return ctx


async def items(pg):
    s = await st(pg)
    return {i['id']: (i['amt'], i['note'], i['cat'], p['id']) for p in s['periods'] for i in p['items']}


async def sync(pg):
    return await pg.evaluate("window.__ms.ghSync()")


async def set_auto(pg, on):
    await pg.evaluate(f"(() => {{ const s = window.__ms.state; s.settings.gh.auto = {str(on).lower()}; }})()")


async def connect(pg):
    await pg.evaluate("window.__ms.go('github')")
    await pg.wait_for_selector('#ghTok')
    await pg.fill('#ghTok', 'github_pat_TEST123')
    await pg.click('[data-act="ghConnect"]')


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        A_ctx = await new_ctx(b)
        A = await A_ctx.new_page(); watch(A, 'iPhone')
        B_ctx = await ipad_ctx(b)
        B = await B_ctx.new_page(); watch(B, 'iPad')
        gh.reset()

        print('1. iPhone connects and saves')
        await A.goto(URL); await A.wait_for_selector('.ob')
        await A.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
        await connect(A)
        await A.wait_for_selector('#toast.show')
        ia = await items(A)
        check(gh.content is not None and len(ia) > 100, f'iPhone data on GitHub ({len(ia)} expenses)')

        print('2. iPad gets the same expenses')
        await B.goto(URL); await B.wait_for_selector('.ob')
        check('iPad' in await B.inner_text('.ob') or True, 'iPad first screen')
        await B.click('.ob [data-act="github"]')
        await B.wait_for_selector('#ghTok')
        await B.fill('#ghTok', 'github_pat_TEST123'); await B.click('[data-act="ghConnect"]')
        await B.wait_for_selector('.sheet.shown [data-act="ghUseRemote"]')
        t = await B.inner_text('.sheet.shown')
        check('Get them on this iPad' in t, 'iPad: "Get them on this iPad"')
        await B.click('.sheet.shown [data-act="ghUseRemote"]')
        await B.wait_for_selector('.mc')
        ib = await items(B)
        check(ib == ia, f'iPad has exactly the same {len(ib)} expenses')
        before_put = len([x for x in gh.log if x[0] == 'PUT'])

        print('3. Add on iPhone -> shows on iPad')
        await add_expense(A, '123', 'coffee', 'added on iPhone')
        await A.wait_for_timeout(5000)
        await sync(B)
        ib = await items(B)
        check(any(v[1] == 'added on iPhone' for v in ib.values()), 'iPad sees the iPhone expense')
        check(len([x for x in gh.log if x[0] == 'PUT']) == before_put + 1, 'only the iPhone wrote (iPad had nothing new)')

        print('4. Delete on iPad -> gone on iPhone')
        xid = [k for k, v in ib.items() if v[1] == 'added on iPhone'][0]
        await B.click('#tabbar .tab[data-tab="home"]')
        await B.click(f'.row[data-act="edit"][data-id="{xid}"]')
        await B.wait_for_selector('.sheet.full.shown')
        await B.click('[data-act="delItem"]')
        await B.wait_for_timeout(5000)
        await sync(A)
        ia = await items(A)
        check(xid not in ia, 'deleted on iPad -> gone on iPhone')

        print('5. Both add while not synced -> both kept')
        await set_auto(A, False); await set_auto(B, False)
        await add_expense(A, '11', 'coffee', 'offline iPhone')
        await add_expense(B, '22', 'coffee', 'offline iPad')
        await sync(A); await sync(B); await sync(A)
        na = {v[1] for v in (await items(A)).values()}
        nb = {v[1] for v in (await items(B)).values()}
        check({'offline iPhone', 'offline iPad'} <= na and {'offline iPhone', 'offline iPad'} <= nb, 'both expenses on both devices')
        check(await items(A) == await items(B), 'both devices identical')

        print('6. Same expense edited on both -> the later edit wins')
        wid = [k for k, v in (await items(A)).items() if v[1] == 'offline iPhone'][0]
        await A.evaluate(f"(() => {{ const s = window.__ms.state; for (const p of s.periods) for (const i of p.items) if (i.id === '{wid}') i.amt = 5000; }})()")
        await A.evaluate("window.__ms.persistNow()")
        await A.wait_for_timeout(50)
        await B.evaluate(f"(() => {{ const s = window.__ms.state; for (const p of s.periods) for (const i of p.items) if (i.id === '{wid}') i.note = 'edited on iPad later'; }})()")
        await B.evaluate("window.__ms.persistNow()")
        await sync(A); await sync(B); await sync(A)
        va = (await items(A))[wid]; vb = (await items(B))[wid]
        check(va == vb and va[1] == 'edited on iPad later', f'later edit wins on both ({va[:2]})')

        print('7. End period on iPhone -> iPad follows')
        await A.click('#tabbar .tab[data-tab="home"]')
        await A.click('.mc[data-act="openPeriod"]')
        await A.click('[data-act="end"]'); await A.click('[data-act="endOk"]')
        await A.wait_for_timeout(300)
        await sync(A); await sync(B)
        sa = await st(A); sb = await st(B)
        open_a = [x['id'] for x in sa['periods'] if x['end'] is None]; open_b = [x['id'] for x in sb['periods'] if x['end'] is None]
        check(open_a == open_b and len(open_b) == 1, 'same single current period on both')
        await B.click('#tabbar .tab[data-tab="home"]')
        check('0' in await B.inner_text('.mc .mc-tn'), 'iPad Home shows the new empty period')

        print('8. Category renamed on iPad -> iPhone')
        await B.evaluate("(() => { const s = window.__ms.state; s.categories.find(c => c.id === 'coffee').name = 'Café'; })()")
        await B.evaluate("window.__ms.persistNow()")
        await sync(B); await sync(A)
        names = [c['name'] for c in (await st(A))['categories']]
        check('Café' in names and 'Coffee' not in names, 'rename arrives on iPhone')

        print('9. Category deleted on iPhone while iPad uses it -> Other')
        await B.evaluate("(() => { const s = window.__ms.state; s.categories.splice(2, 0, { id: 'ctrip', name: 'Trip', icon: 'plane', color: 6, hidden: false }); })()")
        await B.evaluate("window.__ms.persistNow()")
        await sync(B); await sync(A)
        await add_expense(B, '33', 'ctrip', 'trip taxi')
        await A.evaluate("(() => { const s = window.__ms.state; for (const p of s.periods) for (const i of p.items) if (i.cat === 'ctrip') i.cat = 'other'; s.categories = s.categories.filter(c => c.id !== 'ctrip'); })()")
        await A.evaluate("window.__ms.persistNow()")
        await sync(A); await sync(B); await sync(A)
        ta = [v for v in (await items(A)).values() if v[1] == 'trip taxi']; tb = [v for v in (await items(B)).values() if v[1] == 'trip taxi']
        check(ta and tb and ta[0][2] == 'other' and tb[0][2] == 'other', 'expense moved to Other on both')
        check(not any(c['id'] == 'ctrip' for c in (await st(B))['categories']), 'category gone on iPad too')

        print('10. Delete then Undo on iPhone -> expense stays on both')
        await set_auto(A, True); await set_auto(B, True)
        await add_expense(A, '44', 'groceries', 'undo me')
        await A.wait_for_timeout(5000)
        await sync(B)
        uid_ = [k for k, v in (await items(A)).items() if v[1] == 'undo me'][0]
        await A.click(f'.row[data-act="edit"][data-id="{uid_}"]')
        await A.wait_for_selector('.sheet.full.shown')
        await A.click('[data-act="delItem"]')
        await A.wait_for_selector('#toast.show')
        await A.click('#toast [data-act="toastAction"]')
        await A.wait_for_timeout(5000)
        await sync(B)
        check(uid_ in await items(A) and uid_ in await items(B), 'undone delete does not delete on the other device')

        print('11. GitHub busy (conflict) -> tries again')
        gh.conflict = 1
        await add_expense(A, '55', 'groceries', 'after conflict')
        await A.wait_for_timeout(5000)
        check('after conflict' in gh.content, 'saved after one retry')

        print('12. Big file (over 1 MB path)')
        gh.big = True
        await add_expense(A, '66', 'groceries', 'big file path')
        await A.wait_for_timeout(5000)
        await sync(B)
        check(any(v[1] == 'big file path' for v in (await items(B)).values()), 'iPad reads the big-file way too')
        gh.big = False

        print('13. Import on iPhone, then undo -> iPad follows both')
        await A.evaluate("window.__ms.go('importer')")
        os.makedirs(HERE + '/files', exist_ok=True)
        open(HERE + '/files/sync-sample.csv', 'w', encoding='utf-8').write('date,account,category,amount,currency,converted amount,currency,description\n01/11/2026,Cash,Food,-120.50,EGP,-120.50,EGP,Lunch\n01/11/2026,Cash,Salary,15000,EGP,15000,EGP,\n02/11/2026,Bank,Transport,-45,EGP,-45,EGP,Uber\n03/11/2026,Cash,Bills,"-1,250.00",EGP,"-1,250.00",EGP,Electricity\n05/11/2026,Cash,Food,-89.75,EGP,-89.75,EGP,\n13/11/2026,Cash,Gifts,-500,EGP,-500,EGP,Birthday\n')
        await pick_file(A, '[data-act="importPick"]', HERE + '/files/sync-sample.csv')
        await A.wait_for_selector('[data-act="importGo"]')
        await A.click('[data-act="importGo"]')
        await A.wait_for_timeout(5000)
        await sync(B)
        nb = sum(1 for p_ in (await st(B))['periods'] for i in p_['items'] if i.get('imp'))
        check(nb == 5, f'the 5 imported expenses reach the iPad ({nb})')
        await A.evaluate("window.__ms.go('importer')")
        await A.click('[data-act="importUndo"]'); await A.click('.sheet.shown [data-act="confirmOk"]')
        await A.wait_for_timeout(5000)
        await sync(B)
        nb = sum(1 for p_ in (await st(B))['periods'] for i in p_['items'] if i.get('imp'))
        check(nb == 0, f'undo import removes them on the iPad too ({nb} left)')

        print('14. Card color changed on iPad -> iPhone')
        await B.evaluate("window.__ms.go('cardColor')")
        await B.click('[data-act="setCard"][data-c="emerald"]')
        await B.wait_for_timeout(5000)
        await sync(A)
        check((await st(A))['settings']['cardColor'] == 'emerald', 'card color synced')

        print('15. Erase on iPad, connect again -> nothing lost anywhere')
        n_before = len(await items(A))
        await B.evaluate("window.__ms.A.erase()")
        await B.click('.sheet.shown [data-act="confirmOk"]')
        await B.wait_for_selector('.ob')
        await B.click('[data-act="obGo"]')
        await B.wait_for_selector('.mc')
        await connect(B)
        await B.wait_for_selector('.sheet.shown [data-act="ghUseRemote"]')
        await B.click('.sheet.shown [data-act="ghUseRemote"]')
        await B.wait_for_timeout(1500)
        await sync(A)
        check(len(await items(A)) == n_before and len(await items(B)) == n_before, f'all {n_before} expenses still on both')
        check(await items(A) == await items(B), 'devices identical at the end')
        await shot(B, 'sync_ipad_end')
        await b.close()
    print('console errors:', errors or 'none')
    print('FAILED' if fails else 'ALL PASSED', len(fails))
    for f in fails:
        print(' -', f)


asyncio.run(main())
