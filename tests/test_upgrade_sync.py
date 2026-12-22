# The iPhone already backs up to GitHub with 2.0.4 (old file format, no change times).
# After updating to 2.0.5, the first sync must keep every expense on both sides.
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json, time
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
OLD = """(() => {
  const d = JSON.parse(localStorage.getItem('myspending.data.v1'));
  delete d.sync;
  for (const p of d.periods) { delete p.u; for (const it of p.items) delete it.u; }
  for (const c of d.categories) delete c.u;
  d.settings.gh = { owner: 'myspending', repo: 'my-spending-backup', path: 'my-spending-backup.json', auto: true, lastAt: Date.now() - 3600e3, lastError: '' };
  return d;
})()"""
def ids(d): return sorted(it['id'] for p in d['periods'] for it in p['items'])
async def run(b, tag, tweak_remote=None):
    ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, tag)
    await pg.goto(URL); await pg.wait_for_selector('.ob')
    await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
    old = await pg.evaluate(OLD)
    remote = json.loads(json.dumps(old))
    if tweak_remote: tweak_remote(remote)
    gh.reset(content=json.dumps({'app': 'My Spending', 'format': 2, 'version': '2.0.4', 'exportedAt': '2026-12-12T10:00:00Z', 'data': remote}))
    await pg.evaluate("d => { localStorage.setItem('myspending.data.v1', JSON.stringify(d)); localStorage.setItem('myspending.github.token', 'github_pat_TEST123'); }", old)
    await pg.reload(); await pg.wait_for_selector('#tabbar')
    await pg.wait_for_timeout(3500)
    local = await pg.evaluate("JSON.parse(localStorage.getItem('myspending.data.v1'))")
    rem = json.loads(gh.content)
    err = local['settings']['gh'].get('lastError') or ''
    return old, remote, local, rem, err, ctx
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        print('1. GitHub file the same as the iPhone')
        old, remote, local, rem, err, ctx = await run(b, 'same')
        check(ids(local) == ids(old), f'iPhone keeps all {len(ids(old))} expenses')
        check(ids(rem['data']) == ids(old), f'GitHub file has the same expenses (format {rem.get("format")}, not rewritten when nothing changed)')
        check(not err, f'no sync error ({err})')
        await ctx.close()
        print('2. last backup was older (iPhone added one after it)')
        def drop_last(r):
            p = [x for x in r['periods'] if x['end'] is None][0]; p['items'].pop()
        old, remote, local, rem, err, ctx = await run(b, 'older', drop_last)
        check(ids(local) == ids(old) and ids(rem['data']) == ids(old), f'the newer expense is kept and sent to GitHub ({len(ids(old))})')
        check(not err, 'no sync error')
        await ctx.close()
        print('3. an expense edited on the iPhone after the last backup')
        def old_amount(r):
            p = [x for x in r['periods'] if x['end'] is None][0]; p['items'][0]['amt'] += 100
        old, remote, local, rem, err, ctx = await run(b, 'edited', old_amount)
        pid = [x for x in old['periods'] if x['end'] is None][0]['items'][0]['id']
        find = lambda d: [it for p in d['periods'] for it in p['items'] if it['id'] == pid][0]['amt']
        check(find(local) == find(old) and find(rem['data']) == find(old), 'the iPhone’s amount wins (not the old backup)')
        await ctx.close()
        print('4. a new iPad gets everything from the old-format GitHub file')
        _src = open(HERE + '/ipad_shots.py').read()
        exec(_src[_src.index("IPAD_UA ="):_src.index("async def run(")], globals())
        gh.reset(content=json.dumps({'app': 'My Spending', 'format': 2, 'version': '2.0.4', 'exportedAt': '2026-12-12T10:00:00Z', 'data': old}))
        ctx = await ctx_for(b, 820, 1180); await ctx.route('https://api.github.com/**', gh.handle)
        B = await ctx.new_page(); watch(B, 'ipad-new')
        await B.goto(URL); await B.wait_for_selector('.ob')
        await B.click('.ob [data-act="github"]'); await B.wait_for_selector('#ghTok')
        await B.fill('#ghTok', 'github_pat_TEST123'); await B.click('[data-act="ghConnect"]')
        await B.wait_for_selector('.sheet.shown [data-act="ghUseRemote"]')
        t = await B.inner_text('.sheet.shown')
        await B.click('.sheet.shown [data-act="ghUseRemote"]'); await B.wait_for_timeout(1500)
        d = await B.evaluate("JSON.parse(localStorage.getItem('myspending.data.v1'))")
        check(ids(d) == ids(old) and 'iPad' in t, f'iPad has all {len(ids(d))} expenses, and the button says iPad')
        wide = await B.evaluate("[document.body.classList.contains('wide'), !!document.querySelector('.hgrid')]")
        check(wide == [True, True], 'and it opens in the iPad layout')
        await ctx.close(); await b.close()
    print('console errors:', errors or 'none')
    print('ALL PASSED' if not fails and not errors else f'FAILED {len(fails)}')
asyncio.run(main())
