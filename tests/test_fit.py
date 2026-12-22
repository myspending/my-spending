"""Nothing may stick out past the screen edge on iPhone sizes (with big amounts, long names, Arabic notes)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
CHECK = """() => {
  const W = innerWidth, bad = [];
  const clipper = el => { for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) { const s = getComputedStyle(a); if (s.overflowX !== 'visible' || s.overflow === 'hidden') return a; } return null; };
  const name = el => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/).join('.') : '') + (el.textContent ? ' "' + el.textContent.trim().slice(0, 30) + '"' : '');
  for (const el of document.querySelectorAll('#view *, #layer .sheet.shown *')) {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    if (r.right > W + 0.5 || r.left < -0.5) {
      const c = clipper(el);
      if (c) { const cr = c.getBoundingClientRect(); if (cr.right <= W + 0.5 && cr.left >= -0.5) continue; }
      bad.push(name(el) + ' [' + Math.round(r.left) + '..' + Math.round(r.right) + ']');
    }
  }
  return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 6) };
}"""
BIG = """(() => {
  const s = window.__seed2({ months: 3 });
  if (!s.categories) s.categories = JSON.parse(JSON.stringify(window.__ms.state.categories));
  for (const p of s.periods) for (const it of p.items) it.amt = it.amt * 9 + 7;
  const c = s.categories.find(c => c.id === 'leisure') || s.categories[8];
  c.name = 'TRAVEL'; c.icon = 'tag'; c.color = 10;
  const cur = s.periods.find(p => p.end == null);
  const add = (note, amt, cat, d) => cur.items.push({ id: 'x' + Math.random().toString(36).slice(2), amt, cat, note, ts: Date.now() - d * 864e5, c: Date.now() });
  add('حقيبة سفر كبيرة من المطار', 512300, c.id, 1); add('تذاكر القطار', 1043200, c.id, 2); add('TRAVEL', 17500, c.id, 0);
  add('A very long note about a birthday present for the whole family', 9999999, 'shopping', 0);
  const k = s.categories.find(c => c.id === 'education'); k.name = 'Kids school supplies and books';
  return s;
})()"""
results = []
async def chk(pg, label):
    await pg.add_style_tag(content='body:not(.wide) #view{overflow-x:visible!important}')
    await pg.wait_for_timeout(250)
    r = await pg.evaluate(CHECK)
    ok = not r['bad'] and r['sw'] <= r['W']
    results.append((label, ok))
    print(('ok   ' if ok else 'BAD  ') + label + ('' if ok else f"  scrollWidth {r['sw']} > {r['W']}  {r['bad']}"))
async def safe(pg, label, fn):
    try:
        await fn(); await chk(pg, label)
    except Exception as e:
        results.append((label, False)); print('ERR  ' + label + ': ' + str(e).split('\n')[0])
async def close_sheets(pg):
    for _ in range(4):
        if not await pg.locator('#layer .sheet.shown').count(): break
        await pg.evaluate("document.querySelector('#layer .sheet.shown [data-act=\"close\"]') ? document.querySelector('#layer .sheet.shown [data-act=\"close\"]').click() : null")
        await pg.wait_for_timeout(380)
async def run(b, w):
    ctx = await b.new_context(bypass_csp=True, viewport={'width': w, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=UA, timezone_id='Africa/Cairo', locale='en-US')
    await ctx.add_init_script(STANDALONE); await ctx.add_init_script(SHARE); await ctx.add_init_script(path=HERE + '/seed2.js')
    await ctx.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(RATES)))
    await ctx.route('https://open.er-api.com/**', lambda r: r.abort())
    await ctx.route('https://api.github.com/**', gh.handle)
    pg = await ctx.new_page(); watch(pg, f'w{w}')
    await pg.goto(URL); await pg.wait_for_selector('.ob')
    await chk(pg, f'{w} first screen')
    await pg.evaluate(f"window.__ms.state = {BIG}"); await pg.wait_for_timeout(300)
    cur = await pg.evaluate("window.__ms.state.periods.find(p => p.end == null).id")
    past = await pg.evaluate("window.__ms.state.periods.filter(p => p.end != null).map(p => p.id)")
    cat = await pg.evaluate("window.__ms.state.categories.find(c => c.name === 'TRAVEL').id")
    go = lambda page, params='{}': pg.evaluate(f"window.__ms.go('{page}', {params})")
    tab = lambda t: pg.click(f'#tabbar .tab[data-tab="{t}"]')
    await safe(pg, f'{w} Home', lambda: tab('home'))
    await safe(pg, f'{w} category page (TRAVEL)', lambda: go('category', json.dumps({'pid': cur, 'cat': cat})))
    await safe(pg, f'{w} all categories', lambda: go('cats', json.dumps({'pid': cur})))
    await safe(pg, f'{w} current period details', lambda: go('period', json.dumps({'id': cur})))
    await safe(pg, f'{w} past period details', lambda: go('period', json.dumps({'id': past[0]})))
    await safe(pg, f'{w} compare', lambda: go('compare'))
    await safe(pg, f'{w} Periods tab', lambda: tab('periods'))
    for m in ['period', 'month', 'year']:
        async def ins(m=m):
            await tab('insights'); await pg.click(f'#view .seg [data-act="imode"][data-m="{m}"]')
        await safe(pg, f'{w} Insights {m}', ins)
    await safe(pg, f'{w} Settings', lambda: tab('settings'))
    for page in ['cardColor', 'categories', 'favorites', 'rates', 'backup', 'github', 'importer', 'help']:
        await safe(pg, f'{w} Settings › {page}', lambda page=page: go(page))
    await tab('home')
    async def add():
        await pg.click('.tb-add'); await pg.wait_for_selector('.sheet.full.shown')
        for k in '9999999': await pg.click(f'.key[data-k="{k}"]')
    await safe(pg, f'{w} Add window (9,999,999)', add)
    async def curp():
        await pg.click('.sheet.full [data-act="addCur"]'); await pg.wait_for_timeout(400)
    await safe(pg, f'{w} currency list', curp)
    await close_sheets(pg)
    async def edit():
        await pg.click('.h-recent .row >> nth=0'); await pg.wait_for_selector('.sheet.full.shown')
    await safe(pg, f'{w} Edit window', edit)
    async def when():
        await pg.click('.sheet.full [data-act="when"]'); await pg.wait_for_timeout(400)
    await safe(pg, f'{w} date picker', when)
    await close_sheets(pg)
    async def filt():
        await pg.click('.rb[data-act="filter"]'); await pg.wait_for_selector('.sheet.shown')
    await safe(pg, f'{w} filter window', filt)
    async def res():
        await pg.click('.sheet.shown [data-act="filtGo"]'); await pg.wait_for_timeout(400)
    await safe(pg, f'{w} filter results', res)
    await close_sheets(pg)
    async def catedit():
        await go('categories'); await pg.click('#view [data-act="editCat"] >> nth=0'); await pg.wait_for_selector('.sheet.shown')
    await safe(pg, f'{w} category editor', catedit)
    await close_sheets(pg)
    async def endp():
        await go('period', json.dumps({'id': cur})); await pg.click('#view [data-act="end"]'); await pg.wait_for_selector('.sheet.shown')
    await safe(pg, f'{w} end period window', endp)
    await close_sheets(pg)
    await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        for w in [375, 393, 430]:
            await run(b, w)
        await b.close()
    bad = [l for l, ok in results if not ok]
    print('console errors:', errors or 'none')
    print('ALL FIT' if not bad and not errors else f'PROBLEMS {len(bad)}')
asyncio.run(main())
