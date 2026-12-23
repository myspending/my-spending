"""2.5: My Donation. Everything is done with taps, like a person would (sample data only)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, base64, json
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
FX = {"parallel": {"buy": 1680, "sell": 1685, "publishedAt": "2026-12-17T20:11:36.000Z"}, "official": {"cbi": 1310}}
EGP, IQDM, CARD = 54.238, 1682.5, 1560
near = lambda a, b, t=0.02: abs(a - b) <= t
async def don(pg): return (await st(pg))['don']['periods']
async def give(pg, amount, how='cash', note='', cur=None, days=0):
    await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown')
    if cur:
        await pg.click('.cur-chip'); await pg.wait_for_selector('.cur-list'); await pg.click(f'.cur-list [data-code="{cur}"]'); await pg.wait_for_timeout(450)
    await keypad(pg, amount)
    if note: await pg.fill('#note', note)
    if days:
        await pg.click('[data-act="when"]'); await pg.wait_for_selector('[data-act="whenQuick"]'); await pg.click(f'[data-act="whenQuick"][data-d="{days}"]'); await pg.wait_for_timeout(450)
    await pg.click('#saveBtn' if how == 'cash' else '#saveCard'); await wait_sheet_gone(pg)
async def phone(b, label, fxok=True):
    ctx = await new_ctx(b)
    async def fx(route):
        if fxok: await route.fulfill(status=200, content_type='application/json', body=json.dumps(FX), headers={'access-control-allow-origin': '*'})
        else: await route.abort()
    await ctx.route('https://iraqsm.com/**', fx)
    pg = await ctx.new_page(); watch(pg, label)
    await pg.goto(URL); await pg.wait_for_selector('.ob')
    return ctx, pg
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx, pg = await phone(b, 'don')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 1 })")
        await pg.evaluate("(() => { const s = window.__ms.state.settings; s.ledgerOpen = 'swipe'; s.intro = 'off'; window.__ms.persistNow(); })()")
        await pg.reload(); await pg.wait_for_selector('.deck'); await pg.wait_for_function("window.__ms.state.settings.iqd && window.__ms.state.settings.rates")
        spent = await pg.evaluate("window.__ms.stats(window.__ms.state.periods.find(p => p.end == null)).total")

        print('1. Four cards: swipe and dots')
        geo = await pg.evaluate("(() => { const d = document.getElementById('deck'), r = d.getBoundingClientRect(), c = [...d.children].map(x => x.getBoundingClientRect()); return [c.length, c[1].left - r.right, document.querySelectorAll('.deck-dots button').length]; })()")
        check(geo[0] == 4 and geo[1] >= 20 and geo[2] == 4, f'four cards, the next one fully out of view, four dots ({geo})')
        for k, t in [('ledger', 'Ledger'), ('donate', 'Donations'), ('limit', 'Card limit'), ('spend', 'My Spending')]:
            await pg.evaluate(f"(() => {{ const d = document.getElementById('deck'), i = {['spend', 'ledger', 'donate', 'limit'].index(k)}; d.scrollTo({{ left: d.children[i].offsetLeft - d.children[0].offsetLeft }}); }})()")
            await pg.wait_for_function(f"document.querySelector('#view h1').textContent === '{t}'", timeout=4000)
            on = await pg.evaluate("[window.__ms.ui.deck, document.querySelector('.deck-dots .on').dataset.v]")
            check(on == [k, k], f'swiping to {k} shows {t} ({on})')
        await pg.click('.deck-dots [data-v="donate"]'); await pg.wait_for_function("document.querySelector('#view h1').textContent === 'Donations'")
        left = await pg.evaluate("(() => { const d = document.getElementById('deck'), r = d.getBoundingClientRect(), c = d.children[2].getBoundingClientRect(); return Math.round(c.left - r.left); })()")
        check(left == 16, f'a dot goes straight to its card, in the right place ({left})')

        print('2. Start a period, then add donations')
        t = await pg.inner_text('#view')
        check('Not started yet' in t and 'Start your first period' in t, 'it asks for a start date first')
        start = await pg.evaluate("(() => { const d = new Date(); d.setDate(d.getDate() - 5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })()")
        await pg.fill('#donFrom', start); await pg.click('[data-act="donStart"]'); await pg.wait_for_timeout(200)
        d = await don(pg)
        check(len(d) == 1 and d[0]['end'] is None and d[0]['currency'] == 'EGP' and 'No donations yet' in await pg.inner_text('#view'), 'the period is open, in EGP, and empty')
        await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown')
        check(await pg.inner_text('.snav-t') == 'New donation' and await pg.locator('#addCats').count() == 0, '+ opens New donation, without categories')
        check(await pg.locator('#saveBtn').is_disabled(), 'nothing to save before an amount')
        await keypad(pg, '1000')
        v = (await pg.inner_text('.dv')).split('\n')
        v = [x for x in v if x.strip()]
        check('18.44' in v and '31,021' in v and '28,762' in v, f'its value shows before saving: cash and Iraqi card ({v})')
        await pg.fill('#note', 'Food boxes'); await pg.click('#saveBtn'); await wait_sheet_gone(pg)
        i = (await don(pg))[0]['items'][0]
        check(i['amt'] == 100000 and near(i['fx']['usd'], 1000 / EGP) and near(i['fx']['iqd'], 1000 / EGP * IQDM, 1) and i['fx']['m'] == 'cash' and 'cat' not in i, f'saved with USD and IQD: {i["fx"]}')
        await give(pg, '20', 'card', 'Medicine', 'USD')
        i = next(x for x in (await don(pg))[0]['items'] if x['note'] == 'Medicine')
        check(i['oc'] == 'USD' and i['oa'] == 2000 and near(i['amt'] / 100, 20 * EGP) and i['fx']['usd'] == 20 and i['fx']['iqd'] == 20 * CARD, f'20 USD by Iraqi card: {i["amt"] / 100} EGP, {i["fx"]["iqd"]} IQD')
        await give(pg, '50000', 'cash', 'مساعدة', 'IQD', days=1)
        i = next(x for x in (await don(pg))[0]['items'] if x['note'] == 'مساعدة')
        check(near(i['fx']['usd'], 50000 / IQDM) and i['fx']['iqd'] == 50000 and near(i['amt'] / 100, 50000 / IQDM * EGP, 0.02), f'50,000 IQD goes through USD at the market rate: {i["fx"]["usd"]} USD, {i["amt"] / 100} EGP')
        d = (await don(pg))[0]
        tot, usd, iqd = sum(x['amt'] for x in d['items']) / 100, sum(x['fx']['usd'] for x in d['items']), sum(x['fx']['iqd'] for x in d['items'])
        card = (await pg.inner_text('.dnc')).replace('\n', ' ')
        check(f'{tot:,.2f}' in card and f'{round(usd)} USD' in card and f'{round(iqd):,} IQD' in card, f'the card: total in EGP, with USD and IQD ({card})')
        v = await pg.inner_text('#view')
        check('Today' in v and 'Yesterday' in v and '≈ 29.72 USD' not in v and '29.72 USD' in v, 'the list is split by day and shows each value')
        check(await pg.evaluate("window.__ms.stats(window.__ms.state.periods.find(p => p.end == null)).total") == spent, 'your spending is not touched')

        print('3. Details, edit, delete')
        await pg.click('.dnc[data-act="donCard"]'); await pg.wait_for_timeout(250)
        v = await pg.inner_text('#view')
        check(all(x in v for x in ['Total donated', 'US dollar', 'Iraqi dinar', 'GIVEN IN', 'End this period', 'All donations']), 'Details has the totals, what it was given in, and the actions')
        check(f'{usd:,.2f} USD' in v and '50,000 IQD' in v and '20 USD' in v, 'the totals and the original amounts are right')
        await pg.click('.row.gift:has-text("Food boxes")'); await pg.wait_for_selector('.sheet.full.shown')
        for _ in range(4): await pg.click('.key[data-k="back"]')
        await keypad(pg, '1500'); await pg.click('#saveBtn'); await wait_sheet_gone(pg)
        i = next(x for x in (await don(pg))[0]['items'] if x['note'] == 'Food boxes')
        check(i['amt'] == 150000 and near(i['fx']['usd'], 1500 / EGP), f'edited: {i["amt"] / 100} EGP, {i["fx"]["usd"]} USD')
        await pg.click('.row.gift:has-text("Medicine")'); await pg.wait_for_selector('.sheet.full.shown'); await pg.click('[data-act="delItem"]'); await wait_sheet_gone(pg)
        check(len((await don(pg))[0]['items']) == 2 and 'Donation deleted' in await pg.inner_text('#toast'), 'deleted')
        await pg.click('#toast [data-act="toastAction"]'); await pg.wait_for_timeout(200)
        check(len((await don(pg))[0]['items']) == 3, 'and Undo brings it back')

        print('4. PDF and CSV')
        await pg.click('.nb [data-act="pdf"]'); name, data = await wait_pdf(pg)
        pages, text = pdf_info(data, 'donation.pdf')
        check(name.startswith('My Donation') and 'Total donated' in text and 'donation' in text and 'Food boxes' in text and 'All donations' in text and 'Total spent' not in text, f'{name}: {pages} pages, about donations')
        await pg.click('.sheet [data-act="close"]'); await wait_sheet_gone(pg)
        await pg.click('[data-act="csvPeriod"]'); await pg.wait_for_function("window.__shared.length > 0"); f = (await shared(pg))[0]
        rows = base64.b64decode(f['b64']).decode('utf-8-sig').strip().split('\r\n')
        check(f['name'].startswith('My Donation') and len(rows) == 4 and rows[0].endswith('USD,IQD,Paid with') and any('Iraqi card' in r and '31200' in r for r in rows), f'CSV: {rows[0]} · {rows[-1]}')

        print('5. End the period: it is saved and a new one starts')
        await pg.click('[data-act="donEnd"]'); await pg.wait_for_selector('#endName')
        await pg.fill('#endName', 'Winter'); await pg.click('[data-act="donEndOk"]'); await wait_sheet_gone(pg); await pg.wait_for_timeout(250)
        d = await don(pg)
        check(len(d) == 2 and d[0]['name'] == 'Winter' and d[0]['end'] and len(d[0]['items']) == 3 and d[1]['end'] is None and not d[1]['items'], 'Winter is saved with its 3 donations, a new empty period is open')
        v = await pg.inner_text('#view')
        check('Past periods' in v and 'Winter' in v and 'All periods together' in v and await pg.evaluate("window.__ms.ui.deck") == 'donate', 'it shows under Past periods, still on the donation card')
        await give(pg, '200', note='New one')
        d = await don(pg)
        check(len(d[1]['items']) == 1 and len(d[0]['items']) == 3, 'the next donation goes into the new period')
        await pg.click('[data-act="openDon"]:has-text("Winter")'); await pg.wait_for_timeout(250)
        v = await pg.inner_text('#view')
        check('Winter' in v and 'Add a missed donation' in v and 'Make this the current period' in v and 'Delete period' in v, 'a past period opens with its own actions')
        await pg.click('[data-act="addTo"]'); await pg.wait_for_selector('.sheet.full.shown'); await keypad(pg, '75'); await pg.click('#saveBtn'); await wait_sheet_gone(pg)
        check(len((await don(pg))[0]['items']) == 4, 'a missed donation goes into the past period')
        await pg.click('[data-act="rename"]'); await pg.fill('#rnIn', 'Winter 26'); await pg.click('[data-act="rnOk"]'); await wait_sheet_gone(pg)
        await pg.click('[data-act="activate"]'); await pg.wait_for_selector('.sheet.shown'); t = await pg.inner_text('.sheet')
        check('Winter 26' in t and 'donation' in t and 'expense' not in t, 'making it current asks first, in the right words')
        await pg.click('.sheet [data-act="confirmOk"]'); await wait_sheet_gone(pg); await pg.wait_for_timeout(200)
        d = await don(pg)
        check([x['name'] for x in d if x['end'] is None] == ['Winter 26'] and len(d) == 2 and await pg.evaluate("window.__ms.state.periods.filter(p => p.end == null).length") == 1, 'it is the current one again; spending periods are untouched')
        await pg.click('[data-act="openDon"]:has(.row-b)'); await pg.wait_for_timeout(200)
        await pg.click('[data-act="delPeriod"]'); await pg.click('.sheet [data-act="confirmOk"]'); await wait_sheet_gone(pg); await pg.wait_for_timeout(200)
        check(len(await don(pg)) == 1 and len((await st(pg))['periods']) == 2, 'a past donation period can be deleted; spending periods stay')
        await pg.click('#toast [data-act="toastAction"]'); await pg.wait_for_timeout(200)
        check(len(await don(pg)) == 2, 'and Undo brings it back')

        print('6. Saved, and kept after closing the app')
        before = await don(pg)
        await pg.reload(); await pg.wait_for_selector('.deck')
        check(await don(pg) == before, 'the same donations after a restart')

        print('7. Cards behind, colors')
        await tab(pg, 'settings')
        t = await pg.inner_text('#view')
        check('Donation card color' in t and 'CARDS ON HOME' in t.upper() and await pg.locator('.gl.brand').count() == 4, 'Settings has My Spending, My Ledger, My Donation, My Card Limit and Cards on Home')
        await pg.click('[data-act="ledgerOpen"][data-v="behind"]')
        await pg.click('[data-act="donColor"]'); await pg.click('.ccc[data-c="champagne"]'); await tab(pg, 'home')
        check(await pg.locator('.pk').count() == 3 and await pg.locator('.pk[data-v="donate"].k-champagne.lt-card').count() == 1, 'three cards show behind, the donation one in its color')
        for k in ['donate', 'ledger', 'limit', 'spend']:
            await pg.click(f'.pk[data-v="{k}"]', position={'x': 60, 'y': 14}); await pg.wait_for_timeout(700)
            check(await pg.evaluate("window.__ms.ui.deck") == k and await pg.locator('.pk').count() == 3, f'tapping {k} brings it to the front')

        print('8. Two devices')
        r = await pg.evaluate("""(() => {
          const ms = window.__ms, c = x => JSON.parse(JSON.stringify(x)), L = c(ms.state), R = c(ms.state), now = Date.now();
          const lp = L.don.periods.find(p => p.end == null), rp = R.don.periods.find(p => p.end == null);
          lp.items.push({ id: 'onL', amt: 100, note: 'L', ts: now, c: now, u: now }); rp.items.push({ id: 'onR', amt: 200, note: 'R', ts: now, c: now, u: now });
          const gone = lp.items[0].id; lp.items.shift(); L.sync.del.g[gone] = now + 5;
          const first = rp.items.find(i => i.id !== gone && i.id !== 'onR'); first.note = 'edited'; first.u = now + 9;
          const M = ms.mergeStates(L, R), N = ms.mergeStates(R, L), mp = M.don.periods.find(p => p.end == null), ids = mp.items.map(i => i.id);
          return { both: ids.includes('onL') && ids.includes('onR'), gone: !ids.includes(gone), edited: mp.items.find(i => i.id === first.id).note, same: ms.syncSig(M) === ms.syncSig(N), open: M.don.periods.filter(p => p.end == null).length, spend: M.periods.length === L.periods.length };
        })()""")
        check(r['both'] and r['gone'] and r['edited'] == 'edited' and r['same'] and r['open'] == 1 and r['spend'], f'a merge keeps both, the newest edit, and what was deleted stays deleted ({r})')
        r = await pg.evaluate("""(() => { const ms = window.__ms, L = JSON.parse(JSON.stringify(ms.state)), R = JSON.parse(JSON.stringify(ms.state)); delete R.don; delete R.sync.del.d; delete R.sync.del.g;
          const M = ms.mergeStates(L, ms.normalize(R)); return JSON.stringify(M.don) === JSON.stringify(L.don); })()""")
        check(r, 'a copy saved by an older version (without donations) does not remove them')

        print('9. Backup file and restore on another phone')
        await tab(pg, 'settings'); await pg.click('[data-act="goBackup"]'); await pg.click('[data-act="backup"]'); await pg.wait_for_function("window.__shared.length > 0"); f = (await shared(pg))[0]
        os.makedirs(HERE + '/files', exist_ok=True)
        path = HERE + '/files/backup-donation.json'; open(path, 'wb').write(base64.b64decode(f['b64']))
        mine = await don(pg)
        ctx2, pg2 = await phone(b, 'don2')
        await pick_file(pg2, '[data-act="obRestore"]', path); await pg2.wait_for_selector('.sheet.shown [data-act="restoreOk"]')
        check(f'{sum(len(x["items"]) for x in mine)} donations' in await pg2.inner_text('.sheet'), 'it says how many donations the file has')
        await pg2.click('[data-act="restoreOk"]'); await wait_sheet_gone(pg2)
        plain = lambda ps: [dict(x, u=0, items=[dict(i, u=0) for i in x['items']]) for x in ps]   # restoring marks everything as changed now
        check(plain(await don(pg2)) == plain(mine), 'every donation is back')
        await ctx2.close()

        print('10. No rates yet: the values are filled in later')
        ctx3 = await new_ctx(b); off = {'on': True}
        async def maybe(route):
            if off['on']: await route.abort()
            elif 'iraqsm' in route.request.url: await route.fulfill(status=200, content_type='application/json', body=json.dumps(FX), headers={'access-control-allow-origin': '*'})
            else: await route.fulfill(status=200, content_type='application/json', body=json.dumps(RATES), headers={'access-control-allow-origin': '*'})
        for u in ['https://iraqsm.com/**', 'https://cdn.jsdelivr.net/**', 'https://latest.currency-api.pages.dev/**', 'https://open.er-api.com/**']: await ctx3.route(u, maybe)
        pg3 = await ctx3.new_page(); watch(pg3, 'don3'); await pg3.goto(URL); await pg3.wait_for_selector('.ob'); await pg3.click('[data-act="obGo"]'); await pg3.wait_for_timeout(200)
        await pg3.click('.pk[data-v="donate"]', position={'x': 60, 'y': 14}); await pg3.wait_for_timeout(600)
        await give(pg3, '300'); await give(pg3, '200', 'card')
        d = await don(pg3)
        check(len(d) == 1 and len(d[0]['items']) == 2 and not any('fx' in x for x in d[0]['items']), '+ works without starting a period first; offline it is saved without values')
        off['on'] = False; await pg3.reload(); await pg3.wait_for_function("window.__ms.state.don.periods[0].items.every(i => i.fx)", timeout=8000)
        f3, f4 = [next(x for x in (await don(pg3))[0]['items'] if x['amt'] == v)['fx'] for v in (30000, 20000)]
        check(near(f3['usd'], 300 / EGP) and near(f3['iqd'], 300 / EGP * IQDM, 1), f'and gets them when the rates load ({f3})')
        check(f4['m'] == 'card' and near(f4['iqd'], 200 / EGP * CARD, 1), f'the one paid with the Iraqi card at the card rate ({f4["iqd"]} IQD)')
        await ctx3.close()

        print('11. iPad')
        await pg.set_viewport_size({'width': 1024, 'height': 768}); await pg.evaluate("(() => { window.__ms.ui.stack = []; window.__ms.ui.tab = 'home'; window.__ms.ui.deck = 'donate'; window.__ms.render(); })()"); await pg.wait_for_timeout(500)
        o = await pg.evaluate("document.documentElement.scrollWidth <= innerWidth")
        check(o and await pg.locator('.dnc').count() == 1, 'fits the wide layout'); await shot(pg, 'don_ipad')
        await b.close()
    print('FAILS:', fails or 'none', '| page errors:', errors or 0)
    sys.exit(1 if fails or errors else 0)
asyncio.run(main())
