"""Opening animation: card color, two styles + off, only on a fresh start in the Home Screen app, app usable after."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json, time
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
NOT_AUTOMATED = "Object.defineProperty(navigator, 'webdriver', { get: () => false });"
fails = []
def check(ok, msg):
    print(('PASS ' if ok else 'FAIL ') + msg)
    if not ok: fails.append(msg)
async def ctx_with(b, standalone=True, reduced=False, w=393, h=852, ipad=False):
    ua = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15' if ipad else UA
    ctx = await b.new_context(bypass_csp=True, viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True, user_agent=ua,
                              timezone_id='Africa/Cairo', locale='en-US', reduced_motion='reduce' if reduced else 'no-preference')
    if standalone: await ctx.add_init_script(STANDALONE)
    await ctx.add_init_script(NOT_AUTOMATED); await ctx.add_init_script(SHARE); await ctx.add_init_script(path=HERE + '/seed2.js')
    await ctx.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(RATES)))
    await ctx.route('https://open.er-api.com/**', lambda r: r.abort())
    return ctx
async def with_data(pg, **settings):
    await pg.goto(URL); await pg.wait_for_selector('#view .ob, #view .mc', timeout=8000)
    await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
    if settings:
        await pg.evaluate(f"(() => {{ Object.assign(window.__ms.state.settings, {json.dumps(settings)}); window.__ms.persistNow(); }})()")
SHOWN = "(() => { const e = document.getElementById('splash'); return e ? getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' : false })()"
BAR = "document.querySelector('meta[name=theme-color]').content"
async def fresh_start(pg, label, bar_expect=None, card_class=None):
    t0 = time.time(); await pg.reload()
    check(await pg.evaluate(SHOWN), f'{label}: shows on a fresh start')
    if bar_expect: 
        bar = await pg.evaluate(BAR); check(bar == bar_expect, f'{label}: status bar in the card color ({bar})')
    if card_class:
        cls = await pg.evaluate("document.getElementById('spCard').className")
        check(card_class in cls, f'{label}: uses the card color ({cls})')
    await pg.wait_for_function("!document.getElementById('splash')", timeout=6000)
    dt = time.time() - t0
    check(dt < 2.5, f'{label}: gone after {dt:.2f} s')
    cls = await pg.evaluate("document.documentElement.className")
    check('app-open' not in cls, f'{label}: cleaned up')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        print('1. Card, Sapphire')
        ctx = await ctx_with(b); pg = await ctx.new_page(); watch(pg, 'card')
        await with_data(pg, intro='card')
        # watch the name land on the card's logo
        await pg.add_init_script("""
          window.__land = null;
          document.addEventListener('DOMContentLoaded', () => {
            const el = document.getElementById('splash'); if (!el) return;
            const orig = el.animate.bind(el);
            el.animate = (k, o) => { const a = orig(k, o);
              if (k && k[0] && 'opacity' in k[0]) { const n = el.querySelector('.sp-name').getBoundingClientRect();
                setTimeout(() => { const nn = el.querySelector('.sp-name').getBoundingClientRect(), lo = document.querySelector('#view .mc .mc-lo').getBoundingClientRect(),
                  c = document.getElementById('spCard').getBoundingClientRect(), t = document.querySelector('#view .mc').getBoundingClientRect();
                  window.__land = { name: [nn.left - lo.left, nn.top - lo.top, nn.width / lo.width], card: [c.left - t.left, c.top - t.top, c.width - t.width, c.height - t.height] }; }, 600); }
              return a; };
          });""")
        await fresh_start(pg, 'Card', '#2C44B0', 'k-sapphire')
        land = await pg.evaluate("window.__land")
        ok = land and all(abs(v) < 1.5 for v in land['name'][:2]) and abs(land['name'][2] - 1) < 0.05 and all(abs(v) < 1.5 for v in land['card'])
        check(bool(ok), f'the screen ends exactly on the card and the name on its logo {land}')
        check(await pg.evaluate(BAR) == '#F2F2F7', 'status bar back to normal')
        n0 = await pg.evaluate("window.__ms.state.periods.find(p => p.end == null).items.length")
        await add_expense(pg, '45', 'coffee', 'after splash')
        check(await pg.evaluate("window.__ms.state.periods.find(p => p.end == null).items.length") == n0 + 1, 'the app works right after')
        await pg.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))")
        await pg.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'))")
        await pg.wait_for_timeout(300)
        check(not await pg.evaluate(SHOWN), 'no animation when you come back to the app')
        print('2. Card color follows the dashboard card (Emerald, then Pearl)')
        await pg.evaluate("window.__ms.state.settings.cardColor = 'emerald'; window.__ms.persistNow()")
        await fresh_start(pg, 'Emerald', '#157159', 'k-emerald')
        await pg.evaluate("window.__ms.state.settings.cardColor = 'pearl'; window.__ms.persistNow()")
        await pg.reload()
        col = await pg.evaluate("getComputedStyle(document.querySelector('.sp-name')).color")
        check(col == 'rgb(28, 28, 34)', f'Pearl (light card): dark letters like the card ({col})')
        await pg.wait_for_function("!document.getElementById('splash')", timeout=6000)
        await ctx.close()
        print('3. Writing (the default now), Ruby')
        ctx = await ctx_with(b); pg = await ctx.new_page(); watch(pg, 'writing')
        await with_data(pg, cardColor='ruby')
        check(await pg.evaluate("window.__ms.state.settings.intro") == 'writing', 'Writing is the default')
        t0 = time.time(); await pg.reload()
        check(await pg.evaluate("document.documentElement.getAttribute('data-splash')") == 'writing', 'Writing plays')
        await pg.wait_for_function("document.querySelector('#splash.go')", timeout=3000)
        await pg.wait_for_timeout(330)
        mid = await pg.evaluate("[...document.querySelectorAll('#splash .sp-name b')].map(b => getComputedStyle(b).clipPath.includes('100%') ? 0 : 1)")
        check(0 < sum(mid) < 10, f'letters are written one after another ({sum(mid)} of 10 after 0.33 s)')
        await pg.wait_for_timeout(560)
        end = await pg.evaluate("[...document.querySelectorAll('#splash .sp-name b')].map(b => getComputedStyle(b).clipPath.includes('100%') ? 0 : 1)")
        check(sum(end) == 10, f'the whole name is written before it moves up ({sum(end)} of 10)')
        size = await pg.evaluate("parseFloat(getComputedStyle(document.querySelector('#splash .sp-name')).fontSize)")
        check(size >= 62, f'the name is big ({size:.0f}px)')
        await pg.wait_for_function("!document.getElementById('splash')", timeout=6000)
        dt = time.time() - t0
        check(1.25 <= dt <= 2.4, f'about a second and a half in all ({dt:.2f} s)')
        check(await pg.evaluate(BAR) == '#F2F2F7', 'status bar back to normal')
        await ctx.close()
        print('4. Off')
        ctx = await ctx_with(b); pg = await ctx.new_page(); watch(pg, 'off')
        await with_data(pg, intro='off')
        await pg.reload(); await pg.wait_for_timeout(120)
        check(not await pg.evaluate(SHOWN), 'Off: no animation')
        print('5. Choosing it in Settings plays it on Home')
        await pg.click('#tabbar .tab[data-tab="settings"]')
        t = await pg.inner_text('.row[data-act="splashPick"]')
        check('Opening animation' in t and 'Off' in t, f'Settings row ({" ".join(t.split())})')
        await pg.click('.row[data-act="splashPick"]'); await pg.wait_for_selector('.sheet.shown [data-act="introPick"]')
        await pg.click('.sheet.shown [data-act="introPick"][data-v="writing"]'); await pg.click('.sheet.shown [data-act="introPlay"]')
        await pg.wait_for_timeout(100)
        shown = await pg.evaluate(SHOWN); tab = await pg.evaluate("window.__ms.ui.tab")
        check(shown and tab == 'home', 'picking Writing and Play it plays it on Home')
        await pg.wait_for_function("!document.getElementById('splash')", timeout=6000)
        check(await pg.evaluate("window.__ms.state.settings.intro") == 'writing', 'and saves it')
        await pg.click('#tabbar .tab[data-tab="settings"]'); await pg.click('.row[data-act="splashPick"]'); await pg.wait_for_selector('.sheet.shown [data-act="introPick"]')
        await pg.click('.sheet.shown [data-act="introPick"][data-v="card"]'); await pg.click('.sheet.shown [data-act="introPlay"]'); await pg.wait_for_timeout(100)
        check(await pg.evaluate(SHOWN), 'Card plays too')
        await pg.wait_for_function("!document.getElementById('splash')", timeout=6000)
        await ctx.close()
        print('6. First time (no card yet) and iPad')
        ctx = await ctx_with(b); pg = await ctx.new_page(); watch(pg, 'first')
        await pg.goto(URL); await pg.wait_for_selector('#view .ob')
        check(await pg.evaluate(SHOWN), 'first screen: shows')
        await pg.wait_for_function("!document.getElementById('splash')", timeout=6000)
        check(True, 'first screen: goes away (no card to land on)')
        await ctx.close()
        ctx = await ctx_with(b, w=820, h=1180, ipad=True); pg = await ctx.new_page(); watch(pg, 'ipad')
        await with_data(pg)
        await fresh_start(pg, 'iPad', '#2C44B0', 'k-sapphire')
        sw = await pg.evaluate("[getComputedStyle(document.documentElement).scrollbarWidth, getComputedStyle(document.body).scrollbarWidth]")
        check(sw == ['none', 'none'], f'no scroll bars ({sw})')
        await ctx.close()
        print('7. Not in Safari, not with Reduce Motion, not under automation')
        for kw, label in [({'standalone': False}, 'Safari'), ({'reduced': True}, 'Reduce Motion')]:
            ctx = await ctx_with(b, **kw); pg = await ctx.new_page(); watch(pg, label)
            await pg.goto(URL); await pg.wait_for_timeout(120)
            check(not await pg.evaluate(SHOWN), f'not in {label}')
            await ctx.close()
        ctx = await new_ctx(b); pg = await ctx.new_page(); watch(pg, 'auto')
        await pg.goto(URL); await pg.wait_for_timeout(100)
        check(not await pg.evaluate(SHOWN), 'skipped under automation')
        await ctx.close(); await b.close()
    print('console errors:', errors or 'none')
    print('ALL PASSED' if not fails and not errors else f'FAILED {len(fails)}')
asyncio.run(main())
