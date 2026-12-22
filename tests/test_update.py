# Settings > Check for updates.
# A. The update the user does next: the 2.2.1 on the phone (old button, no question) updates to this version,
#    and this version then says clearly that it updated and what is new.
# B. This version's button: says clearly "You're up to date" or "Update available" (with its date and what's new),
#    updates only after "Update now", backs up, keeps a safety copy, restarts, and puts back anything missing
#    by itself (from the safety copy or from GitHub) without asking for the key.
# Runs against a private copy of the app on its own port, so a "new version" can be published mid-test.
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json, os, re, shutil, subprocess, tempfile, time
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
fails, errors = [], []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg, flush=True)
    if not ok: fails.append(msg)

DIST = ROOT + '/dist/test'
sys.path.insert(0, ROOT + '/tools')
from build import stamp_sums      # sw.js holds a checksum of every file: write them again after changing one
OLD = HERE + '/old'          # the version on the user's phone now
ROOT = tempfile.mkdtemp(prefix='ms-upd-')
APP = os.path.join(ROOT, 'app')
PORT = 8791
URL2 = f'http://127.0.0.1:{PORT}/app/'
TOK = 'github_pat_TEST123'
SW0 = open(f'{DIST}/sw.js', encoding='utf-8').read()
OLDV = re.search(r"const VERSION = '([\d.]+)'", open(f'{OLD}/sw.js', encoding='utf-8').read()).group(1)   # taken from the live site by tools/run_tests.py
CUR = re.search(r"const VERSION = '([\d.]+)'", SW0).group(1)
REL = re.search(r"const RELEASED = '([\d-]*)'", SW0).group(1)
NOTES = re.search(r"const NOTES = '([^']*)'", SW0).group(1).split('|')
M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
def nice(d): y, m, dd = d.split('-'); return f'{M[int(m) - 1]} {int(dd)}, {y}'

_T = [0.0]
def publish(version=None, prefix='', src=DIST, date=None, notes=None):
    """Put the app on the test server; with a version, as that new version (prefix = code run first)."""
    if os.path.isdir(APP): shutil.rmtree(APP)
    # plain copies: fresh file times, like a new upload (copy2 would keep old times and the test server would answer 304)
    shutil.copytree(src, APP, ignore=shutil.ignore_patterns('.git', '_headers'), copy_function=shutil.copy)
    # every publish gets clearly newer file times (the test server answers 304 for files not newer than the last copy)
    _T[0] = max(time.time(), _T[0] + 2)
    for f in os.listdir(APP): os.utime(os.path.join(APP, f), (_T[0], _T[0]))
    if version:
        for f in ('sw.js', 'app.js'):
            p = os.path.join(APP, f); s = open(p, encoding='utf-8').read()
            assert f"const VERSION = '{CUR}'" in s
            s = s.replace(f"const VERSION = '{CUR}'", f"const VERSION = '{version}'")
            if date: s = s.replace(f"const RELEASED = '{REL}'", f"const RELEASED = '{date}'")
            if notes: s = s.replace("const NOTES = '" + '|'.join(NOTES) + "'", "const NOTES = '" + '|'.join(notes) + "'")
            if f == 'app.js': s = prefix + s
            open(p, 'w', encoding='utf-8').write(s)
        stamp_sums(APP)
        for f in ('sw.js', 'app.js'): os.utime(os.path.join(APP, f), (_T[0], _T[0]))

# what a broken new version could do on its first start
WIPE = "if(!sessionStorage.getItem('w1')){sessionStorage.setItem('w1','1');localStorage.removeItem('myspending.data.v1');}\n"
WIPE_ALL = "if(!sessionStorage.getItem('w2')){sessionStorage.setItem('w2','1');localStorage.removeItem('myspending.data.v1');localStorage.removeItem('myspending.github.token');}\n"
DROP = ("if(!sessionStorage.getItem('w3')){sessionStorage.setItem('w3','1');indexedDB.deleteDatabase('myspending-safety');"
        "const d=JSON.parse(localStorage.getItem('myspending.data.v1'));d.periods[d.periods.length-1].items=[];"
        "localStorage.setItem('myspending.data.v1',JSON.stringify(d));}\n")
N = "window.__ms.state.periods.reduce((n, p) => n + p.items.length, 0)"
SAFE_DB = "indexedDB.databases().then(d => d.map(x => x.name).includes('myspending-safety'))"
SHEET = """(() => { const s = document.querySelector('.sheet.shown'); if (!s) return null; const h = s.querySelector('.upd h2');
  return { title: h ? h.textContent : '', sub: (s.querySelector('.upd-sub') || {}).textContent || '', icon: ((s.querySelector('.upd-big') || {}).className || '').replace('upd-big ', ''),
    news: [...s.querySelectorAll('.upd-new li')].map(x => x.textContent), note: (s.querySelector('.upd-note') || {}).textContent || '',
    buttons: [...s.querySelectorAll('.sh-acts .btn')].map(x => x.textContent.trim()) }; })()"""
STEPLOG = """window.addEventListener('DOMContentLoaded', () => {
  new MutationObserver(() => {
    const rows = [...document.querySelectorAll('.upd-step')].map(r => r.querySelector('.row-t').textContent + ' ' + r.querySelector('.row-s').textContent
      + (r.querySelector('.upd-ok') ? ' [ok]' : r.querySelector('.upd-no') ? ' [x]' : r.querySelector('.upd-skip') ? ' [-]' : ' [..]')).join(' | ');
    if (rows && rows !== window.__lr) { window.__lr = rows; console.log('STEPS: ' + rows); }
    const t = document.querySelector('#toast.show');
    if (t && t.textContent !== window.__lt) { window.__lt = t.textContent; console.log('TOAST: ' + t.textContent); }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
});"""

async def settings(pg):
    await pg.click('#tabbar .tab[data-tab="settings"]')
    await pg.wait_for_selector('[data-act="checkUpdate"]')

async def sheet(pg, title, timeout=20000):
    await pg.wait_for_function("t => { const h = document.querySelector('.sheet.shown .upd h2'); return h && h.textContent.includes(t); }", arg=title, timeout=timeout)
    return await pg.evaluate(SHEET)

async def close_sheet(pg):
    await pg.click('.sheet.shown [data-act="close"]'); await wait_sheet_gone(pg)

async def page(ctx, logs, label):
    pg = await ctx.new_page(); watch(pg, label)
    pg.on('console', lambda m: logs.append(m.text) if m.text.startswith(('STEPS: ', 'TOAST: ')) else None)
    return pg

async def fresh_phone(b, label, months=2):
    ctx = await new_ctx(b); await ctx.add_init_script(STEPLOG)
    logs = []; pg = await page(ctx, logs, label)
    await pg.goto(URL2); await pg.wait_for_selector('.ob')
    await pg.evaluate(f"window.__ms.state = window.__seed2({{ months: {months} }})")
    await pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=20000)
    return ctx, pg, logs

async def update_to(pg, logs, expect, old_button=False):
    """Tap the button (and Update now), wait for the restart; return the offer, the sheet after it, the steps and toasts."""
    logs.clear()
    await settings(pg)
    offer = None
    if old_button:
        async with pg.expect_navigation(timeout=60000):
            await pg.click('[data-act="checkUpdate"]')
    else:
        await pg.click('[data-act="checkUpdate"]')
        offer = await sheet(pg, 'Update available')
        async with pg.expect_navigation(timeout=60000):
            await pg.click('.sheet.shown [data-act="updateNow"]')
    await pg.wait_for_selector('#tabbar')
    after = await sheet(pg, expect, timeout=30000)
    steps = [l for l in logs if l.startswith('STEPS: ')]
    return offer, after, (steps[-1] if steps else ''), [l for l in logs if l.startswith('TOAST: ')]

async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')

            print(f'A. The phone has {OLDV}; GitHub gets {CUR}')
            publish(src=OLD)
            await asyncio.sleep(0.5)
            ctx, pg, logs = await fresh_phone(b, 'iPhone-old')
            check(await pg.evaluate("window.__ms.version") == OLDV, f'starts on {OLDV}')
            n0 = await pg.evaluate(N)
            publish()
            offer, after, steps, toasts = await update_to(pg, logs, f'Updated to {CUR}')
            check(offer['sub'] == f'Version {CUR} · {nice(REL)}' and offer['news'] == [n.replace(' > ', ' › ') for n in NOTES], f'offer: {offer["sub"]}, {len(offer["news"])} notes')
            print('   ', steps)
            check(await pg.evaluate("window.__ms.version") == CUR, f'now running {CUR}')
            check(after['icon'] == 'ok' and after['title'] == f'Updated to {CUR}', f'clear message: "{after["title"]}"')
            check(after['sub'] == f'Your data is safe · {n0} expenses', f'"{after["sub"]}"')
            check(after['news'] == [n.replace(' > ', ' › ') for n in NOTES], f"what's new: {after['news']}")
            check(after['buttons'] == ['OK'], 'one OK button')
            check(await pg.evaluate(N) == n0, f'all {n0} expenses still there')
            check(not any('was updated' in x or 'Updated to' in x for x in toasts), f'no extra toast {toasts}')
            await close_sheet(pg)

            print('B1. Up to date')
            await settings(pg)
            row = await pg.inner_text('[data-act="checkUpdate"]')
            check('Check for updates' in row, 'Settings has the "Check for updates" row')
            t0 = time.time()
            await pg.click('[data-act="checkUpdate"]')
            first = await sheet(pg, 'Checking for updates')
            check(first['icon'] == 'wait' and first['sub'] == f'You have version {CUR}', f'shows it is checking: {first["title"]} / {first["sub"]}')
            s = await sheet(pg, 'up to date')
            check(time.time() - t0 >= 0.6, 'the "checking" step stays long enough to be seen')
            check(s['icon'] == 'ok' and s['title'] == 'You’re up to date', f'"{s["title"]}"')
            check(s['sub'] == f'My Spending {CUR} · {nice(REL)}', f'version and date: "{s["sub"]}"')
            check(s['buttons'] == ['OK'], 'OK button')
            await close_sheet(pg)

            print('B2. No connection')
            await pg.route('**/sw.js?check=*', lambda r: r.abort())
            await pg.click('[data-act="checkUpdate"]')
            s = await sheet(pg, 'Can’t check')
            check(s['icon'] == 'warn' and s['sub'] == 'Couldn’t reach GitHub. Try again in a moment.', f'"{s["title"]}" / "{s["sub"]}"')
            await close_sheet(pg); await pg.unroute('**/sw.js?check=*')

            print('B3. Update available, then "Not now"')
            publish('2.99.0', date='2026-12-20', notes=['First new thing', 'Second new thing'])
            await pg.click('[data-act="checkUpdate"]')
            s = await sheet(pg, 'Update available')
            check(s['icon'] == 'new' and s['sub'] == 'Version 2.99.0 · Dec 20, 2026', f'version and date: "{s["sub"]}"')
            check(s['news'] == ['First new thing', 'Second new thing'], f"what's new, from GitHub: {s['news']}")
            check(s['note'] == 'Your data stays on this iPhone. Before updating, a safety copy is kept.', f'"{s["note"]}"')
            check(s['buttons'] == ['Update now', 'Not now'], f'asks first: {s["buttons"]}')
            await pg.click('.sheet.shown [data-act="close"]'); await wait_sheet_gone(pg)
            await pg.wait_for_timeout(1500)
            check(await pg.evaluate("window.__ms.version") == CUR and await pg.evaluate("localStorage.getItem('myspending.update.v1')") is None, '"Not now" changes nothing')
            check(await pg.evaluate("navigator.serviceWorker.getRegistration().then(r => !r.installing && !r.waiting)"), '…and downloads nothing')

            print('B4. Not on GitHub yet')
            publish()
            await pg.route('**/sw.js?check=*', lambda r: r.fulfill(status=200, content_type='text/javascript', body="const VERSION = '9.9.9';\nconst RELEASED = '2026-12-31';\nconst NOTES = 'x';"))
            await pg.click('[data-act="checkUpdate"]')
            await sheet(pg, 'Update available')
            await pg.click('.sheet.shown [data-act="updateNow"]')
            s = await sheet(pg, 'Almost ready')
            check(s['icon'] == 'warn' and s['sub'] == 'GitHub is still publishing version 9.9.9. Try again in a few minutes.', f'"{s["sub"]}"')
            check(await pg.evaluate("localStorage.getItem('myspending.update.v1')") is None and await pg.evaluate(N) == n0, 'nothing half-done, data untouched')
            await close_sheet(pg); await pg.unroute('**/sw.js?check=*')
            await pg.click('[data-act="checkUpdate"]')
            await sheet(pg, 'up to date')
            check(True, 'the button works again afterwards')
            await close_sheet(pg)

            print('B5. Real update after "Update now"')
            publish('2.99.0', date='2026-12-20', notes=['First new thing', 'Second new thing'])
            offer, after, steps, toasts = await update_to(pg, logs, 'Updated to 2.99.0')
            print('   ', steps)
            check(await pg.evaluate("window.__ms.version") == '2.99.0', 'the new version is running')
            check('Backup to GitHub GitHub sync is off [-]' in steps and f'Safety copy on this phone {n0} expenses kept safe [ok]' in steps
                  and 'Downloading version 2.99.0' in steps and 'Restarting' in steps, 'steps: GitHub (off), safety copy, download, restart')
            check(after['title'] == 'Updated to 2.99.0' and after['sub'] == f'Your data is safe · {n0} expenses', f'after: "{after["title"]}" / "{after["sub"]}"')
            check(after['news'] == ['First new thing', 'Second new thing'], f"what's new after: {after['news']}")
            check(await pg.evaluate(N) == n0, 'nothing lost')
            check(not any('was updated' in x for x in toasts), 'no second "was updated" message')
            check(await pg.evaluate("window.scrollY") == 0, 'opens at the top')
            await close_sheet(pg)
            await ctx.close()

            print('B6. A new version loses the data on its first start: put back from the safety copy')
            publish()
            ctx, pg, logs = await fresh_phone(b, 'iPhone')
            n0 = await pg.evaluate(N)
            publish('2.99.1', WIPE)
            _, after, steps, _t = await update_to(pg, logs, 'Updated to 2.99.1')
            check(await pg.evaluate("sessionStorage.getItem('w1')") == '1', '(the new version really wiped the data)')
            check(await pg.evaluate(N) == n0, f'all {n0} expenses are back')
            check(after['sub'] == f'Your data was put back from the safety copy · {n0} expenses', f'"{after["sub"]}"')
            check(await pg.evaluate("!!document.querySelector('.ob')") is False, 'home screen, not the first-run screen')
            await close_sheet(pg)
            await pg.reload(); await pg.wait_for_selector('#tabbar'); await pg.wait_for_timeout(500)
            check(await pg.evaluate(N) == n0, 'still all there after closing and opening the app')

            print('B7. Erase all data removes the safety copy too')
            check(await pg.evaluate(SAFE_DB), 'safety copy exists before erasing')
            await settings(pg)
            await pg.click('[data-act="erase"]'); await pg.click('[data-act="confirmOk"]')
            await pg.wait_for_timeout(600)
            check(not await pg.evaluate(SAFE_DB), 'safety copy gone after "Erase all data"')
            await ctx.close()

            print('B8. With GitHub: backed up first, key never asked again')
            publish(); gh.reset()
            ctx, pg, logs = await fresh_phone(b, 'iPhone-gh')
            await pg.evaluate("window.__ms.go('github')"); await pg.wait_for_selector('#ghTok')
            await pg.fill('#ghTok', TOK); await pg.click('[data-act="ghConnect"]')
            await pg.wait_for_function("() => document.querySelector('#toast.show')", timeout=15000)
            await pg.wait_for_timeout(800)
            await pg.evaluate("(() => { const s = window.__ms.state; const p = s.periods[s.periods.length - 1]; const it = JSON.parse(JSON.stringify(p.items[0])); it.id = 'upd-test-1'; it.n = 'Before update'; p.items.push(it); window.__ms.state = s; })()")
            n1 = await pg.evaluate(N)
            puts = sum(1 for m, _ in gh.log if m == 'PUT')
            publish('2.99.2', WIPE_ALL)
            offer, after, steps, _t = await update_to(pg, logs, 'Updated to 2.99.2')
            print('   ', steps)
            check(offer['note'] == 'Your data stays on this iPhone. Before updating, it’s saved to GitHub and a safety copy is kept.', f'"{offer["note"]}"')
            check('Backup to GitHub Up to date [ok]' in steps, 'backed up to GitHub first')
            check(sum(1 for m, _ in gh.log if m == 'PUT') > puts and 'upd-test-1' in (gh.content or ''), 'the newest expense reached GitHub before updating')
            check(await pg.evaluate("sessionStorage.getItem('w2')") == '1', '(the new version really wiped data and key)')
            check(await pg.evaluate("localStorage.getItem('myspending.github.token')") == TOK, 'GitHub key put back by itself')
            check(await pg.evaluate(N) == n1 and 'put back from the safety copy' in after['sub'], f'all {n1} expenses back: "{after["sub"]}"')
            await close_sheet(pg)
            await settings(pg)
            gh_row = await pg.inner_text('[data-act="github"]')
            check('Off' not in gh_row, f'GitHub sync still connected ({gh_row.split(chr(10))[-1]})')

            print('B9. Safety copy unavailable: missing expenses come back from GitHub')
            publish('2.99.3', DROP)
            _, after, steps, _t = await update_to(pg, logs, 'Updated to 2.99.3')
            check(await pg.evaluate("sessionStorage.getItem('w3')") == '1', '(the new version really dropped expenses and the safety copy)')
            check(await pg.evaluate(N) == n1 and after['sub'] == f'Your data was put back from GitHub · {n1} expenses', f'"{after["sub"]}"')
            await close_sheet(pg)

            print('B10. No second copy of the key stays behind; Disconnect removes the safety copy')
            publish('2.99.4')
            _, after, steps, _t = await update_to(pg, logs, 'Updated to 2.99.4')
            check(after['sub'] == f'Your data is safe · {n1} expenses', 'normal update while connected')
            await close_sheet(pg)
            await pg.wait_for_function("window.__ms.safetyLoad().then(r => r && r.token === '')", timeout=5000)
            check(await pg.evaluate("window.__ms.safetyLoad().then(r => r && r.data.length > 100)"), 'after the update the safety copy keeps the data, but no copy of the key')
            await settings(pg); await pg.click('[data-act="goBackup"]')
            await pg.click('[data-act="ghDisconnect"]'); await pg.click('[data-act="confirmOk"]')
            await pg.wait_for_timeout(600)
            check(not await pg.evaluate(SAFE_DB), 'safety copy gone after Disconnect')
            check(await pg.evaluate("localStorage.getItem('myspending.github.token')") is None, 'key gone from this phone')
            await ctx.close()

            print('B12. A file that is not what the new version says it is')
            publish()
            ctx, pg, logs = await fresh_phone(b, 'iPhone-4', months=1); n = await pg.evaluate(N)
            publish('2.99.7')
            p7 = os.path.join(APP, 'app.js'); s7 = open(p7, encoding='utf-8').read(); open(p7, 'w', encoding='utf-8').write('window.__swapped = 1;\n' + s7)      # changed after the checksums were written
            await settings(pg); await pg.click('[data-act="checkUpdate"]'); await sheet(pg, 'Update available'); await pg.click('.sheet.shown [data-act="updateNow"]')
            s = await sheet(pg, 'didn’t finish', timeout=30000)
            check(s['icon'] == 'warn' and 'Nothing was changed' in s['sub'], f'"{s["title"]}" / "{s["sub"]}"')
            await close_sheet(pg); await pg.reload(); await pg.wait_for_selector('#tabbar .tab')
            check(await pg.evaluate("[window.__ms.version, window.__swapped || 0]") == [CUR, 0] and await pg.evaluate(N) == n, 'the changed file was never run; this version and your data stay')
            open(p7, 'w', encoding='utf-8').write(s7)
            _, after, steps, _t = await update_to(pg, logs, 'Updated to 2.99.7')
            check(after['sub'] == f'Your data is safe · {n} expenses', 'once the right file is there, the update works')
            await ctx.close()

            print('B13. The storage is full: no update, because a restart would lose the last changes')
            publish(); ctx, pg, logs = await fresh_phone(b, 'iPhone-5', months=1); publish('2.99.8')
            await pg.evaluate("(() => { const f = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'myspending.data.v1') throw new DOMException('full', 'QuotaExceededError'); return f.call(this, k, v); }; })()")
            await settings(pg); await pg.click('[data-act="checkUpdate"]'); await sheet(pg, 'Update available'); await pg.click('.sheet.shown [data-act="updateNow"]')
            s = await sheet(pg, 'Can’t update yet', timeout=15000); check('Save a backup file first' in s['sub'] and await pg.evaluate("window.__ms.version") == CUR, f'"{s["title"]}" / "{s["sub"][:80]}…"')
            await ctx.close()

            print('B11. Interrupted update: honest message on the next start')
            publish()
            ctx, pg, logs = await fresh_phone(b, 'iPhone-3', months=1)
            await pg.evaluate("localStorage.setItem('myspending.update.v1', JSON.stringify({ from: '2.2.1', to: '3.0.0', at: Date.now(), items: 1, periods: 1, safeAt: 0 }))")
            await pg.reload(); await pg.wait_for_selector('#tabbar')
            s = await sheet(pg, 'didn’t finish', timeout=10000)
            check(s['icon'] == 'warn' and s['sub'] == f'You still have version {CUR}. Your data is safe. Try again in a few minutes.', f'"{s["title"]}" / "{s["sub"]}"')
            await ctx.close()
            await b.close()
    finally:
        srv.terminate()
        shutil.rmtree(ROOT, ignore_errors=True)
    errs = [e for e in errors if 'accounts.google.com' not in e]
    for e in errs: print('ERROR', e)
    print('\nFAILS:', fails if fails else 'none', '| page errors:', len(errs))

asyncio.run(main())
