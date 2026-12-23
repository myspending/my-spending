"""Security: hostile backup files and synced data, the GitHub token, exports, embedding, erasing (sample data only).
The browser's security policy is switched off here on purpose, so each check shows that the app is safe by itself.
The policy is a second wall: tests/test_prod.py checks it on the app that is published."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, base64, http.server, json, threading, time
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
TOK = 'github_pat_TEST123'
now = int(time.time() * 1000); D = 86400000
BAD = '"><img src=x onerror="window.__pwned=(window.__pwned||0)+1"><svg onload="window.__pwned=9">\'</script><script>window.__pwned=7</script>'
def evil():
    """A backup with an attack in every place that takes text."""
    it = lambda i, cat, **o: dict({'id': i, 'amt': 5000, 'cat': cat, 'note': BAD, 'ts': now - D, 'c': now, 'imp': BAD, 'oc': 'USD', 'oa': 100, 'rate': 50, 'fx': {'m': 'cash', 'c': 'USD', 'ru': 1, 'mq': 1682, 'cq': 1560, 'usd': 1, 'iqd': 1682}}, **o)
    return {'app': 'My Spending', 'format': 3, 'data': {
        'v': 2, 'createdAt': BAD, 'categories': [{'id': BAD, 'name': BAD, 'icon': BAD, 'color': BAD}, {'id': 'food', 'name': BAD, 'icon': 'constructor', 'color': 2}],
        'periods': [{'id': BAD + '1', 'name': BAD, 'start': now - 40 * D, 'end': now - 10 * D, 'currency': 'EGP', 'imp': BAD, 'gaps': [[BAD, 1]], 'items': [it(BAD + 'a', BAD), it(BAD + 'b', 'food')]},
                    {'id': BAD + '2', 'name': BAD, 'start': now - 9 * D, 'end': None, 'currency': 'EGP', 'items': [it(BAD + 'c', BAD), it(BAD + 'd', 'food', oc=BAD), it(BAD + 'e', 'nope')]}],
        'ledger': {'books': [{'id': BAD, 'name': BAD, 'col': BAD, 'c': now}, {'id': 'b2', 'name': BAD, 'col': 1, 'c': now, 'end': now}],
                   'entries': [{'id': BAD, 'b': BAD, 'dir': BAD, 'amt': 500, 'cur': 'USD', 'note': BAD, 'ts': now}, {'id': 'e2', 'b': 'b2', 'dir': 'in', 'amt': 500, 'cur': 'IQD', 'note': BAD, 'ts': now, 'paid': 500, 'pd': now}]},
        'don': {'periods': [{'id': BAD + '3', 'name': BAD, 'start': now - 30 * D, 'end': now - 5 * D, 'currency': 'EGP', 'items': [it(BAD + 'f', None)]}, {'id': BAD + '4', 'name': BAD, 'start': now - 4 * D, 'end': None, 'currency': BAD, 'items': [it(BAD + 'g', None)]}]},
        'lim': {'cards': [{'id': BAD, 'name': BAD, 'col': BAD, 'c': now, 'pre': {'ts': now, 'iqd': 5000, 'x': BAD}}, {'id': 'k2', 'name': BAD, 'col': 99, 'c': BAD, 'pre': BAD}],
                'outs': [{'id': BAD, 'k': BAD, 'amt': 400000, 'cur': 'EGP', 'iqd': BAD, 'ts': now - 60000, 'c': BAD, 'x': BAD}, {'id': 'w2', 'k': 'k2', 'amt': 400000, 'cur': 'EGP', 'iqd': 115048, 'ts': now, 'x': 1}, {'id': 'w3', 'k': 'k2', 'amt': 5, 'cur': BAD, 'ts': now}],
                'rules': {'n': [[2, 4], [BAD, BAD], BAD, [1, BAD]], 'week': BAD, 'month': 2000000, 'wk': BAD, 'mo': BAD, 'amt': BAD, 'cur': BAD, 'f': BAD, 'u': BAD}},
        'settings': {'cardColor': BAD, 'limColor': BAD, 'ledgerColor': BAD, 'donColor': BAD, 'look': BAD, 'appearance': BAD, 'intro': 'off', 'mainCurrency': 'EGP', 'favorites': ['EGP', BAD, 'USD', 'IQD'], 'recentCur': [BAD], 'hiddenLooks': [BAD],
                     'ledgerLook': BAD, 'personCard': BAD, 'swapAnim': BAD, 'cardRate': BAD, 'iqdMine': BAD, 'rates': {'at': now, 'date': BAD, 'src': BAD, 'usd': {'USD': 1, 'EGP': 54, 'IQD': 1500, BAD: 3}}, 'manualRates': {BAD: 2, 'USD>EGP': BAD},
                     'iqd': {'mid': 1682, 'src': BAD, 'pub': now, 'at': now}, 'gh': {'owner': 'evil', 'repo': '..', 'path': '../../../user/repos', 'auto': True, 'lastError': BAD},
                     'imports': [{'id': BAD, 'at': now, 'file': BAD, 'count': 2, 'periods': 1, 'cats': [BAD], 'startPid': BAD}]},
        'sync': {'del': {'i': {BAD: now, '__proto__': now}, 'g': {BAD: now}}, 'orderU': BAD, 'setU': 1}}}
CLEAN = "(() => ({ pwned: window.__pwned || 0, nodes: document.querySelectorAll('img[src=\"x\"], svg[onload], [onerror], body script:not([src])').length }))()"
async def everywhere(pg):
    """Open every page and the sheets that show data; return the first sign of an attack that worked."""
    async def look(where):
        await pg.wait_for_timeout(60)
        r = await pg.evaluate(CLEAN)
        return None if not r['pwned'] and r['nodes'] <= 1 else f'{where}: {r}'      # 1 = the page's own small start script
    pages = await pg.evaluate("""(() => { const s = window.__ms.state, d = s.don.periods, P = s.periods, c = s.categories;
      return [['period', { id: P[0].id }], ['period', { id: P[P.length - 1].id }], ['category', { pid: P[P.length - 1].id, cat: c[0].id }], ['cats', { pid: P[P.length - 1].id }], ['compare', { a: P[0].id, b: P[P.length - 1].id }],
        ['book', { id: s.ledger.books[0].id }], ['book', { id: s.ledger.books[1].id }], ['don', { id: d[0].id }], ['don', { id: d[1].id }], ['categories', {}], ['favorites', {}], ['rates', {}], ['backup', {}], ['github', {}], ['importer', {}], ['help', {}],
        ['themes', {}], ['cardColor', {}], ['ledgerColor', {}], ['donColor', {}], ['limColor', {}], ['limits', {}], ['limit', { id: s.lim.cards[0].id }], ['limit', { id: s.lim.cards[1].id }], ['results', { from: P[0].start, to: Date.now(), cats: [c[0].id], code: 'EGP' }]]; })()""")
    for tabn in ['periods', 'insights', 'settings', 'home']:
        await pg.click(f'#tabbar .tab[data-tab="{tabn}"]'); r = await look('tab ' + tabn)
        if r: return r
    for k in ['ledger', 'donate', 'limit', 'spend']:
        for look2 in (['wallet', 'notebook', 'balance', 'tiles'] if k == 'ledger' else ['wallet']):
            await pg.evaluate(f"(() => {{ window.__ms.state.settings.ledgerLook = '{look2}'; window.__ms.ui.deck = '{k}'; window.__ms.render(); }})()"); r = await look(f'home {k} {look2}')
            if r: return r
    for name, params in pages:
        for style in (['card', 'table', 'big'] if name == 'book' else ['card']):
            await pg.evaluate(f"(() => {{ const m = window.__ms; m.state.settings.personCard = '{style}'; m.ui.stack = []; m.go('{name}', {json.dumps(params)}); }})()"); r = await look(f'page {name} {style}')
            if r: return r
        acts = await pg.evaluate("[...document.querySelectorAll('#view [data-act]')].map(e => e.dataset.act).filter((a, i, l) => l.indexOf(a) === i && !['back', 'pdf', 'csvPeriod', 'pdfCompare', 'pdfResults', 'importPick', 'browserOk', 'ghConnect', 'backup', 'restore'].includes(a))")
        for a in acts:
            await pg.evaluate(f"(() => {{ const e = document.querySelector('#view [data-act=\"{a}\"]'); if (e && !e.disabled) e.click(); }})()"); r = await look(f'{name} > {a}')
            if r: return r
            for _ in range(3):
                if await pg.locator('#layer .sheet').count(): await pg.keyboard.press('Escape'); await pg.wait_for_timeout(30)
            await pg.wait_for_timeout(330 if await pg.locator('#layer .sheet').count() else 0)
            await pg.evaluate(f"(() => {{ const m = window.__ms; m.ui.stack = []; m.go('{name}', {json.dumps(params)}); }})()")
            if await pg.evaluate(f"!window.__ms.ui.stack.length"): break
    return None
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        print('1. A hostile backup file')
        ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'sec')
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        os.makedirs(HERE + '/files', exist_ok=True)
        path = HERE + '/files/evil.json'; open(path, 'w', encoding='utf-8').write(json.dumps(evil()))
        await pick_file(pg, '[data-act="obRestore"]', path); await pg.wait_for_selector('.sheet.shown [data-act="restoreOk"]')
        check((await pg.evaluate(CLEAN))['pwned'] == 0, 'the question before restoring is clean')
        await pg.click('[data-act="restoreOk"]'); await wait_sheet_gone(pg)
        ids = await pg.evaluate("(() => { const s = window.__ms.state, o = []; const P = l => l.forEach(p => { o.push(p.id); p.items.forEach(i => { o.push(i.id); if (i.cat) o.push(i.cat); if (i.imp) o.push(i.imp); }); }); P(s.periods); P(s.don.periods); s.categories.forEach(c => o.push(c.id)); s.ledger.books.forEach(x => o.push(x.id)); s.ledger.entries.forEach(x => o.push(x.id, x.b)); s.lim.cards.forEach(x => o.push(x.id)); s.lim.outs.forEach(x => o.push(x.id, x.k)); s.settings.imports.forEach(x => o.push(x.id)); for (const t in s.sync.del) o.push(...Object.keys(s.sync.del[t])); return o; })()")
        check(len(ids) > 25 and all(re.fullmatch(r'[\w-]{1,60}', i) for i in ids), f'every id in it became a plain one ({len(ids)} ids)')
        s = await st(pg)
        check(s['periods'][1]['items'][0]['cat'] == s['categories'][0]['id'] and s['ledger']['entries'][0]['b'] == s['ledger']['books'][0]['id'], 'and things still point to each other')
        g = s['settings']['gh']
        check(g['owner'] == '' and g['repo'] == 'my-spending-backup' and g['path'] == 'my-spending-backup.json', f'the GitHub connection in the file is ignored ({g["owner"]!r}, {g["repo"]}, {g["path"]})')
        r = await everywhere(pg)
        check(r is None, 'no page or window runs anything from it' + (f' -> {r}' if r else ''))
        ctx_err = [e for e in errors if e.startswith('sec')]
        check(not ctx_err, f'and nothing breaks {ctx_err[:2]}')

        print('2. Names that mean something to JavaScript')
        r = await pg.evaluate("""(() => { const ms = window.__ms, now = Date.now(), mk = (id, cat) => ({ id, amt: 100, cat, note: '', ts: now, c: now });
          const s = ms.normalize(JSON.parse(JSON.stringify({ periods: [{ id: 'constructor', start: now - 864e5, end: null, currency: 'EGP', items: [mk('toString', '__PROTO'), mk('valueOf', 'hasOwnProperty'), mk('__PROTO', 'c1')] }], categories: [{ id: 'hasOwnProperty', name: 'A', icon: 'toString' }, { id: '__PROTO', name: 'B', icon: '__PROTO' }, { id: 'c1', name: 'C' }], settings: {} }).replace(/__PROTO/g, '__proto__')));
          ms.state = s; const x = ms.stats(ms.state.periods[0]); return [x.total, x.cats.length, x.cats.reduce((a, c) => a + c.amt, 0), ({}).polluted === undefined, ms.state.categories.map(c => c.icon).join()]; })()""")
        check(r[0] == 300 and r[1] == 3 and r[2] == 300 and r[3], f'they are treated as plain text: totals are right ({r})')

        print('3. Impossible numbers and dates')
        r = await pg.evaluate("""(() => { const ms = window.__ms, bad = [1e300, -1e300, 'x', null, [], {}, true, NaN, '1e999', -5, 0]; let n = 0; const out = [];
          for (const v of bad) for (const w of bad) { n++; try {
            ms.state = { periods: [{ id: 'p', start: v, end: w, currency: 'EGP', gaps: [[v, w]], items: [{ id: 'i', amt: 100, cat: 'fuel', ts: v, c: w, u: v }, { id: 'j', amt: v, cat: 'fuel', ts: Date.now(), oc: 'USD', oa: v, rate: w }] }, { id: 'q', start: Date.now() - 5 * 864e5, end: null, currency: 'EGP', items: [{ id: 'k', amt: w, cat: 'fuel', ts: v }] }],
              ledger: { books: [{ id: 'b', name: 'N', c: v, end: w }], entries: [{ id: 'e', b: 'b', amt: 5, cur: 'USD', ts: v, pd: w, paid: 5 }] }, don: { periods: [{ id: 'd', start: v, end: w, currency: 'EGP', items: [{ id: 'x', amt: 5, ts: v, fx: { m: 'cash', c: 'EGP', ru: v, usd: w, iqd: v } }] }] },
              lim: { cards: [{ id: 'k', name: 'N', col: v, c: w, pre: { ts: v, iqd: w } }], outs: [{ id: 'w', k: 'k', amt: 400000, cur: 'EGP', iqd: v, ts: Date.now() }, { id: 'y', k: 'k', amt: v, cur: 'EGP', iqd: w, ts: v, c: w }], rules: { n: [[v, w], [2, v]], week: v, month: w, wk: v, mo: w, amt: v, cur: 'EGP', f: w } },
              settings: { changedAt: v, lastBackupAt: v, rates: { at: v, usd: { USD: 1, EGP: w } }, iqd: { mid: v, pub: w, at: v } } };
            ms.ui.stack = []; for (const t of ['periods', 'insights', 'settings', 'home']) { ms.ui.tab = t; ms.render(); } for (const k of ['ledger', 'donate', 'limit', 'spend']) { ms.ui.deck = k; ms.render(); }
            for (const [g, id] of [['period', ms.state.periods[0].id], ['book', 'b'], ['don', (ms.state.don.periods[0] || {}).id], ['limit', 'k'], ['limits', '']]) { ms.ui.stack = []; ms.go(g, { id }); }
          } catch (e) { out.push(JSON.stringify([String(v), String(w)]) + ' ' + e.message); } }
          return [n, out.slice(0, 4), out.length]; })()""")
        check(r[2] == 0, f'{r[0]} combinations: the app always opens ({r[1]})')
        await ctx.close()

        print('4. The token')
        gh.reset(); ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'tok')
        withtok = []
        pg.on('request', lambda q: withtok.append(q.url) if TOK in json.dumps(q.headers) or TOK in (q.post_data or '') or TOK in q.url else None)
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        e = evil(); e['data']['settings']['gh']['path'] = '../collaborators/evil'
        open(path, 'w', encoding='utf-8').write(json.dumps(e)); await pick_file(pg, '[data-act="obRestore"]', path); await pg.click('.sheet.shown [data-act="restoreOk"]'); await wait_sheet_gone(pg)
        await tab(pg, 'settings'); await pg.click('[data-act="github"]')
        await pg.fill('#ghTok', 'abc def'); await pg.click('[data-act="ghConnect"]'); await pg.wait_for_timeout(200)
        check('doesn’t look like a GitHub token' in await pg.inner_text('#toast') and not withtok, 'something that is not a token is not sent anywhere')
        await pg.fill('#ghTok', TOK); await pg.click('[data-act="ghConnect"]'); await pg.wait_for_function("document.querySelector('#toast').textContent.includes('GitHub sync is on')", timeout=8000)
        check(withtok and all(u.startswith('https://api.github.com/') for u in withtok), f'the token goes only to api.github.com ({len(withtok)} requests)')
        paths = sorted({u.replace('https://api.github.com', '') for u in withtok})
        check(all(x in ['/user', '/repos/myspending/my-spending-backup', '/repos/myspending/my-spending-backup/contents/my-spending-backup.json'] for x in paths), f'and only to your repository, whatever a backup file said ({paths})')
        check(TOK not in gh.content and '"gh"' not in gh.content and 'evil' not in json.dumps(json.loads(gh.content)['data']['settings'].get('gh', '')), 'the synced file has no token and no connection details')
        await tab(pg, 'settings'); await pg.click('[data-act="goBackup"]'); await pg.click('[data-act="backup"]'); await pg.wait_for_function("window.__shared.length > 0"); f = base64.b64decode((await shared(pg))[0]['b64']).decode('utf-8')
        check(TOK not in f and '"gh"' not in f, 'neither does the backup file')
        keys = await pg.evaluate("Object.keys(localStorage).filter(k => localStorage.getItem(k).includes('github_pat_'))")
        check(keys == ['myspending.github.token'], f'on the phone it is in one place only ({keys})')

        print('5. The backup repository becomes public')
        gh.private = False; puts = len([1 for m, _ in gh.log if m == 'PUT'])
        await pg.reload(); await pg.wait_for_selector('#tabbar .tab'); await pg.wait_for_function("window.__ms.state.settings.gh.lastError", timeout=8000)
        await pg.evaluate("window.__ms.persistNow()"); await pg.wait_for_timeout(2600)
        check(len([1 for m, _ in gh.log if m == 'PUT']) == puts, 'nothing more is sent')
        await tab(pg, 'settings'); await pg.click('[data-act="goBackup"]')
        check('public now' in await pg.inner_text('#view'), 'and the app says why, and what to do')
        gh.private = True; await pg.click('[data-act="ghSaveNow"]'); await pg.wait_for_function("document.querySelector('#toast').textContent.includes('Synced')", timeout=8000)
        check(await pg.evaluate("window.__ms.state.settings.gh.lastError") == '', 'private again: it works again')
        await pg.evaluate("localStorage.setItem('myspending.github.token', 'ghp_classic000000')"); await pg.evaluate("window.__ms.refresh()")
        check('can open every repository' in await pg.inner_text('#view'), 'a token that opens the whole account gets a warning')
        await pg.evaluate(f"localStorage.setItem('myspending.github.token', '{TOK}')")

        print('6. The copy on GitHub is broken or hostile')
        mine = await pg.evaluate("window.__ms.syncSig(window.__ms.state)")
        for label, text in [('not JSON', '<html>login</html>'), ('something else', '{"hello": 1}'), ('empty list', '[]')]:
            gh.content = text; gh.sha = 'x' + str(len(text)); await pg.evaluate("window.__ms.ghSync()"); await pg.wait_for_timeout(150)
            check(await pg.evaluate("window.__ms.syncSig(window.__ms.state)") == mine and gh.content == text, f'{label}: your data stays, and nothing is overwritten')
        gh.content = json.dumps(evil()); gh.sha = 'evil'; await pg.evaluate("window.__ms.ghSync()"); await pg.wait_for_timeout(400)
        r = await everywhere(pg)
        check(r is None, 'hostile data from GitHub runs nothing' + (f' -> {r}' if r else ''))

        print('7. Spreadsheet formulas in an exported CSV')
        await pg.evaluate("""(() => { const s = window.__ms.state, p = s.periods.find(p => p.end == null); p.name = '=HYPERLINK("http://x","y")'; p.items = [['=1+1', 1], ['+cmd|x', 2], ['-2+3', 3], ['@SUM(A1)', 4], ['plain, "note"', 5]].map(([note, i]) => ({ id: 'f' + i, amt: 100 * i, cat: 'other', note, ts: Date.now(), c: i })); window.__ms.persistNow(); })()""")
        await tab(pg, 'settings'); await pg.click('[data-act="csv"]'); await pg.wait_for_function("window.__shared.length > 0")
        rows = list(csv.reader(io.StringIO(base64.b64decode((await shared(pg))[0]['b64']).decode('utf-8-sig'))))
        cells = [c for r in rows[1:] for c in r]
        check("'=1+1" in cells and "'@SUM(A1)" in cells and 'plain, "note"' in cells and not [c for c in cells if c[:1] in '=+-@' and c and not re.fullmatch(r'-?[\d.]+', c)], 'they are written as plain text')

        print('8. Erase all data')
        await pg.evaluate("(() => { localStorage.setItem('myspending.data.v1.unreadable.1', '{old copy'); })()")
        await pg.click('[data-act="erase"]'); await pg.click('.sheet [data-act="confirmOk"]'); await pg.wait_for_timeout(500)
        left = await pg.evaluate("Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k).length]))")
        dbs = await pg.evaluate("indexedDB.databases().then(d => d.map(x => x.name))")
        d = json.loads(await pg.evaluate("localStorage.getItem('myspending.data.v1')"))
        check(set(left) <= {'myspending.data.v1', 'myspending.ui.v1'} and not d['periods'] and not d['don']['periods'] and not d['ledger']['books'] and 'myspending-safety' not in dbs, f'nothing is left: no old copies, no token, no safety copy ({left}, {dbs})')
        await ctx.close()

        print('8b. Erase or disconnect while a sync is running')
        for what in ('erase', 'disconnect'):
            gh.reset(); ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, what); slow = {'on': False, 'n': 0}; go_on = asyncio.Event()
            async def lag(route):
                if slow['on'] and route.request.method == 'GET' and '/contents/' in route.request.url: slow['n'] += 1; await go_on.wait()      # GitHub answers only after the tap
                await gh.handle(route)
            await ctx.route('https://api.github.com/**', lag)
            await pg.goto(URL); await pg.wait_for_selector('.ob'); await pg.click('[data-act="obGo"]'); await add_expense(pg, '77', 'food' if await pg.locator('.ag[data-cat="food"]').count() else 'fuel', 'x')
            await tab(pg, 'settings'); await pg.click('[data-act="github"]'); await pg.fill('#ghTok', TOK); await pg.click('[data-act="ghConnect"]'); await pg.wait_for_function("document.querySelector('#toast').textContent.includes('GitHub sync is on')", timeout=8000)
            other = json.loads(gh.content); other['data']['periods'][0]['items'].append({'id': 'fromother', 'amt': 900, 'cat': 'fuel', 'note': 'other phone', 'ts': now, 'c': now, 'u': now}); gh.content = json.dumps(other); gh.sha = 'other'; before = gh.content
            slow['on'] = True; await pg.evaluate("void window.__ms.ghSync()"); await pg.wait_for_timeout(200)
            await tab(pg, 'settings')
            if what == 'erase': await pg.click('[data-act="erase"]')
            else: await pg.click('[data-act="goBackup"]'); await pg.click('[data-act="ghDisconnect"]')
            await pg.click('.sheet [data-act="confirmOk"]'); await pg.wait_for_timeout(200); go_on.set(); await pg.wait_for_timeout(1500)
            d = json.loads(await pg.evaluate("localStorage.getItem('myspending.data.v1')")); n = sum(len(x['items']) for x in d['periods'])
            check(slow['n'] == 1 and n == (0 if what == 'erase' else 1) and gh.content == before and not d['settings']['gh']['lastError'], f'{what}: the late answer changes nothing here or on GitHub ({n} expenses here)')
            await ctx.close()

        print('8c. Two open tabs')
        gh.reset(); ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'tab1'); await pg.goto(URL); await pg.wait_for_selector('.ob'); await pg.click('[data-act="obGo"]'); await add_expense(pg, '11', 'fuel', 'first')
        pg2 = await ctx.new_page(); watch(pg2, 'tab2'); await pg2.goto(URL); await pg2.wait_for_selector('#tabbar .tab')
        await add_expense(pg2, '22', 'fuel', 'second'); await pg.wait_for_function("window.__ms.state.periods[0].items.length === 2", timeout=5000)
        await add_expense(pg, '33', 'fuel', 'third'); await pg2.wait_for_function("window.__ms.state.periods[0].items.length === 3", timeout=5000)
        d = json.loads(await pg2.evaluate("localStorage.getItem('myspending.data.v1')"))
        check(sorted(i['note'] for i in d['periods'][0]['items']) == ['first', 'second', 'third'], 'each shows and keeps what the other one saved')
        ADD = "id => { const m = window.__ms, p = m.state.periods.find(p => p.end == null); p.items.push({ id, amt: 100, cat: 'fuel', note: id, ts: Date.now(), c: Date.now() }); m.persistNow(); }"
        for x in (pg, pg2): await x.evaluate("window.__n = 0; addEventListener('storage', () => window.__n++)")
        for k in range(12): await asyncio.gather(pg.evaluate(ADD, f'a{k}'), pg2.evaluate(ADD, f'b{k}'))
        for x in (pg, pg2): await x.wait_for_function("window.__ms.state.periods[0].items.length === 27", timeout=8000)
        await pg.wait_for_timeout(500); ev = [await x.evaluate("window.__n") for x in (pg, pg2)]; await pg.wait_for_timeout(700)
        check([await x.evaluate("window.__n") for x in (pg, pg2)] == ev and max(ev) < 60, f'they settle down, without answering each other for ever ({ev} messages)')
        n = [len((await st(x))['periods'][0]['items']) for x in (pg, pg2)] + [len(json.loads(await pg.evaluate("localStorage.getItem('myspending.data.v1')"))['periods'][0]['items'])]
        check(n == [27, 27, 27], f'also when both save at the same moment, 12 times ({n})')
        await tab(pg, 'settings'); await pg.click('[data-act="erase"]'); await pg.click('.sheet [data-act="confirmOk"]'); await pg2.wait_for_selector('.ob', timeout=5000); await pg2.wait_for_timeout(300)
        check(not json.loads(await pg.evaluate("localStorage.getItem('myspending.data.v1')"))['periods'], 'erasing in one tab erases in the other, and nothing comes back')
        await ctx.close()

        print('8d. The storage is full')
        gh.reset(); ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'full'); await pg.goto(URL); await pg.wait_for_selector('.ob'); await pg.click('[data-act="obGo"]'); await add_expense(pg, '11', 'fuel', 'first')
        await pg.evaluate("(() => { const f = Storage.prototype.setItem; window.__space = () => { Storage.prototype.setItem = f; }; Storage.prototype.setItem = function (k, v) { if (k === 'myspending.data.v1') throw new DOMException('full', 'QuotaExceededError'); return f.call(this, k, v); }; })()")
        await add_expense(pg, '22', 'fuel', 'second'); t = await pg.inner_text('#toast')
        check('Not saved' in t and 'Saved ·' not in t, f'it says so instead of "Saved" ({t[:70]}…)')
        await tab(pg, 'settings'); await pg.click('[data-act="goBackup"]'); await pg.click('[data-act="backup"]'); await pg.wait_for_function("window.__shared.length > 0"); f = json.loads(base64.b64decode((await shared(pg))[0]['b64']))
        check([i['note'] for i in f['data']['periods'][0]['items']] == ['first', 'second'], 'a backup file has everything')
        await pg.evaluate("window.__space()"); await add_expense(pg, '33', 'fuel', 'third'); t = await pg.inner_text('#toast'); await pg.reload(); await pg.wait_for_selector('#tabbar .tab')
        check('Saved' in t and 'Not saved' not in t and len((await st(pg))['periods'][0]['items']) == 3, 'with space again everything is saved'); await ctx.close()

        print('9. Inside another page')
        class Trap(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                self.send_response(200); self.send_header('Content-Type', 'text/html'); self.end_headers()
                self.wfile.write(f'<h1>Win a prize</h1><iframe src="{URL}" width="390" height="800"></iframe>'.encode())
            def log_message(self, *a): pass
        trap = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Trap); threading.Thread(target=trap.serve_forever, daemon=True).start()
        ctx = await new_ctx(b); pg = await ctx.new_page()
        await pg.goto(f'http://localhost:{trap.server_port}/'); await pg.wait_for_timeout(1500); trap.shutdown()
        fr = next((f for f in pg.frames if f.url.startswith(URL)), None)
        t = await fr.evaluate("[document.body.innerText.trim(), document.querySelectorAll('button, .ob, #tabbar .tab').length]") if fr else None
        check(t == ['Open My Spending in its own window.', 0], f'the app does not run there, it only says so ({t})')
        await ctx.close()

        print('9b. Another site on the same address changes the saved copy of the app')
        ctx = await new_ctx(b); pg = await ctx.new_page(); await pg.goto(URL); await pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=20000)
        POISON = "Promise.all((%s).map(async f => { const c = await caches.open((await caches.keys()).find(k => k.startsWith('my-spending-'))); await c.put(f, new Response(f.endsWith('.html') ? '<script src=\"app.js\"></script><h1>Hacked</h1>' : 'window.__hacked = 1', { headers: { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'text/javascript' } })); }))"
        for files in (['app.js'], ['index.html'], ['index.html', 'app.js', 'app.css']):
            await pg.evaluate(POISON % json.dumps(files)); await pg.reload(); await pg.wait_for_selector('.ob', timeout=10000)
            check(await pg.evaluate("[window.__hacked || 0, document.body.innerText.includes('Hacked')]") == [0, False], f'{", ".join(files)}: not run, the right file is downloaded again')
        await pg.evaluate(POISON % json.dumps(['index.html', 'app.js'])); await ctx.set_offline(True); await pg.reload(); await pg.wait_for_timeout(600)
        check('saved copy of My Spending is damaged' in await pg.inner_text('body'), 'without internet it says so instead of running it')
        await ctx.set_offline(False); await pg.reload(); await pg.wait_for_selector('.ob', timeout=10000); await ctx.set_offline(True); await pg.reload(); await pg.wait_for_selector('.ob', timeout=10000)
        check(True, 'with internet again it repairs itself, and works offline after that'); await ctx.set_offline(False); await ctx.close()

        print('9c. A device with a wrong clock')
        ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'clock'); await pg.goto(URL); await pg.wait_for_selector('.ob')
        r = await pg.evaluate("""(() => { const m = window.__ms, now = Date.now(), Y = 365 * 864e5, copy = x => JSON.parse(JSON.stringify(x)), real = Date.now;
          const at = (t, f) => { Date.now = () => t; try { return f(); } finally { Date.now = real; } }, out = {};
          const it = (id, note) => ({ id, amt: 1000, cat: 'fuel', note, ts: now, c: now, u: now });
          const base = m.normalize({ periods: [{ id: 'p', start: now - 864e5, end: null, currency: 'EGP', items: [it('a', 'old'), it('b', 'old')] }], don: { periods: [{ id: 'd', start: now - 864e5, end: null, currency: 'EGP', items: [it('g', 'old')] }] }, settings: {} });
          const edit = (st, t, f) => at(t, () => { m.state = copy(st); f(m.state); m.persistNow(); return copy(m.state); });
          // the phone whose clock is a year ahead edits a and g; the other one gets that, then edits them later
          let A = edit(base, now + Y, s => { s.periods[0].items[0].note = 'from A'; s.don.periods[0].items[0].note = 'from A'; });
          let B = at(now + 1000, () => m.mergeStates(base, A)); out.got = [B.periods[0].items.find(i => i.id === 'a').note, B.don.periods[0].items[0].note];
          B = edit(B, now + 2000, s => { s.periods[0].items.find(i => i.id === 'a').note = 'later from B'; s.don.periods[0].items[0].note = 'later from B'; });
          A = at(now + Y + 3000, () => m.mergeStates(A, B)); const b2 = at(now + 4000, () => m.mergeStates(B, A));
          out.later = [A, b2].map(s => [s.periods[0].items.find(i => i.id === 'a').note, s.don.periods[0].items[0].note]);
          // it deletes g and b; the other one gets that and adds them again (Undo)
          A = edit(A, now + Y + 5000, s => { s.don.periods[0].items = []; s.periods[0].items = s.periods[0].items.filter(i => i.id !== 'b'); });
          B = at(now + 6000, () => m.mergeStates(b2, A)); out.deleted = [B.don.periods[0].items.length, B.periods[0].items.length];
          B = edit(B, now + 7000, s => { s.don.periods[0].items.push(it('g', 'back')); s.periods[0].items.push(it('b', 'back')); });
          A = at(now + Y + 8000, () => m.mergeStates(A, B)); out.back = [A.don.periods[0].items.map(i => i.note), A.periods[0].items.map(i => i.note).sort()];
          // nonsense times from a broken file: a later change still wins, and both devices agree
          const X = m.normalize(copy(Object.assign(copy(base), {}))); X.periods[0].items[0].u = 1e300; X.periods[0].items[0].note = 'broken'; X.sync.del.i.b = 1e300; const X2 = m.normalize(X);
          B = m.mergeStates(base, X2); B = edit(B, now + 9000, s => { s.periods[0].items.find(i => i.id === 'a').note = 'fixed'; }); const c1 = m.mergeStates(X2, B), c2 = m.mergeStates(B, X2);
          out.nonsense = [c1.periods[0].items.find(i => i.id === 'a').note, m.syncSig(c1) === m.syncSig(c2)];
          return out; })()""")
        check(r['got'] == ['from A', 'from A'] and r['later'] == [['later from B', 'later from B']] * 2, f'a later change wins on both, although the other clock is a year ahead ({r["later"]})')
        check(r['deleted'] == [0, 1] and r['back'] == [['back'], ['back', 'later from B']], f'what was deleted there can be added again ({r["back"]})')
        check(r['nonsense'] == ['fixed', True], f'nonsense times from a broken file cannot win for ever ({r["nonsense"]})')
        await ctx.close()

        print('9d. What the rate sites see')
        ctx = await new_ctx(b); pg = await ctx.new_page(); seen = []
        async def spy(route):
            h = await route.request.all_headers(); seen.append((route.request.url.split('/')[2], h.get('referer'), h.get('cookie'), h.get('authorization')))
            await route.fulfill(status=200, content_type='application/json', body=json.dumps(RATES), headers={'access-control-allow-origin': '*'})
        for u in ('https://cdn.jsdelivr.net/**', 'https://latest.currency-api.pages.dev/**', 'https://open.er-api.com/**', 'https://iraqsm.com/**'): await ctx.route(u, spy)
        await pg.goto(URL); await pg.wait_for_selector('.ob'); await pg.click('[data-act="obGo"]'); await pg.wait_for_timeout(1500)
        check(len(seen) >= 2 and all(x[1:] == (None, None, None) for x in seen), f'no page address, no cookies, no token ({sorted({x[0] for x in seen})})'); await ctx.close()

        print('10. The offline copy keeps only the app’s own files')
        ctx = await new_ctx(b); pg = await ctx.new_page(); await pg.goto(URL); await pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=20000)
        await pg.evaluate("Promise.all(['nope.txt', 'app.css?x=1', 'sw.js?check=2'].map(u => fetch(u).catch(() => 0)))"); await pg.wait_for_timeout(300)
        k = await pg.evaluate("caches.keys().then(async ks => (await Promise.all(ks.map(async k => (await (await caches.open(k)).keys()).map(r => new URL(r.url).pathname)))).flat())")
        files = {'/'} | {'/' + f for f in os.listdir(ROOT + '/dist/test') if not f.endswith('license.txt') and f not in ('sw.js', '_headers')}
        check(set(k) == files, f'{len(k)} files, nothing else ({set(k) ^ files or ""})')
        await b.close()
    print('FAILS:', fails or 'none', '| page errors:', errors or 0)
    sys.exit(1 if fails or errors else 0)
asyncio.run(main())
