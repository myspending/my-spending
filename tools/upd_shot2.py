# Pictures of the new Check for updates messages, in the order the user meets them:
# the update they do next (2.2.1 -> this version), then "You're up to date", then what a future update looks like.
import asyncio, json, os, re, shutil, tempfile, threading, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.async_api import async_playwright
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
from PIL import Image, ImageDraw

DIST = '/home/claude/dist2/My Spending'
OLD = '/home/claude/build2/old-2.2.1'
ROOT = tempfile.mkdtemp(prefix='ms-shot-')
APP = os.path.join(ROOT, 'app')
OUTDIR = '/home/claude/dist2'
SW0 = open(f'{DIST}/sw.js', encoding='utf-8').read()
CUR = re.search(r"const VERSION = '([\d.]+)'", SW0).group(1)
NOTES0 = re.search(r"const NOTES = '([^']*)'", SW0).group(1)
_T = [0.0]

def publish(src=DIST, version=None, notes=None):
    if os.path.isdir(APP): shutil.rmtree(APP)
    shutil.copytree(src, APP, ignore=shutil.ignore_patterns('.git', '_headers'), copy_function=shutil.copy)
    _T[0] = max(time.time(), _T[0] + 2)
    for f in os.listdir(APP): os.utime(os.path.join(APP, f), (_T[0], _T[0]))
    if version:
        for f in ('sw.js', 'app.js'):
            p = os.path.join(APP, f); s = open(p, encoding='utf-8').read()
            s = s.replace(f"const VERSION = '{CUR}'", f"const VERSION = '{version}'")
            if notes: s = s.replace(f"const NOTES = '{NOTES0}'", f"const NOTES = '{notes}'")
            open(p, 'w', encoding='utf-8').write(s); os.utime(p, (_T[0], _T[0]))

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

async def main():
    publish(OLD)
    srv = ThreadingHTTPServer(('127.0.0.1', 8794), partial(Quiet, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:8794/app/'
    shots = []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True,
                                      user_agent=UA, timezone_id='Africa/Cairo', locale='en-US')
            await ctx.add_init_script(STANDALONE)
            await ctx.add_init_script(path='/home/claude/build2/seed2.js')
            await ctx.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(RATES), headers={'access-control-allow-origin': '*'}))
            await ctx.route('https://latest.currency-api.pages.dev/**', lambda r: r.abort())
            await ctx.route('https://open.er-api.com/**', lambda r: r.abort())
            pg = await ctx.new_page()
            await pg.goto(url); await pg.wait_for_selector('.ob')
            await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
            await pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller", timeout=20000)
            publish()
            await pg.click('#tabbar .tab[data-tab="settings"]')
            async with pg.expect_navigation(timeout=60000):
                await pg.click('[data-act="checkUpdate"]')
            await pg.wait_for_function("() => { const h = document.querySelector('.sheet.shown .upd h2'); return h && h.textContent.startsWith('Updated'); }", timeout=30000)
            await pg.wait_for_timeout(700)
            a = f'{OUTDIR}/_s2.png'; await pg.screenshot(path=a); shots.append(a)
            await pg.click('.sheet.shown [data-act="close"]'); await pg.wait_for_timeout(500)
            await pg.click('#tabbar .tab[data-tab="settings"]')
            await pg.click('[data-act="checkUpdate"]')
            await pg.wait_for_function("() => { const h = document.querySelector('.sheet.shown .upd h2'); return h && h.textContent.includes('up to date'); }", timeout=20000)
            await pg.wait_for_timeout(700)
            a = f'{OUTDIR}/_s3.png'; await pg.screenshot(path=a); shots.append(a)
            await pg.click('.sheet.shown [data-act="close"]'); await pg.wait_for_timeout(500)
            nxt = '.'.join(CUR.split('.')[:2] + [str(int(CUR.split('.')[2]) + 1)])
            publish(version=nxt, notes='Example: the changes in a new version are listed here')
            await pg.click('[data-act="checkUpdate"]')
            await pg.wait_for_function("() => { const h = document.querySelector('.sheet.shown .upd h2'); return h && h.textContent.includes('Update available'); }", timeout=20000)
            await pg.wait_for_timeout(700)
            a = f'{OUTDIR}/_s1.png'; await pg.screenshot(path=a); shots.append(a)
            await b.close()
    finally:
        srv.shutdown(); shutil.rmtree(ROOT, ignore_errors=True)
    ims = [Image.open(s).convert('RGB') for s in shots]
    w, h = 780, int(780 * ims[0].height / ims[0].width)
    gap, pad = 60, 60
    out = Image.new('RGB', (pad * 2 + w * 3 + gap * 2, pad * 2 + h), (232, 233, 238))
    for i, im in enumerate(ims):
        im = im.resize((w, h), Image.LANCZOS)
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), radius=90, fill=255)
        out.paste(im, (pad + i * (w + gap), pad), m)
    out.save(f'{OUTDIR}/Update messages.jpg', quality=88)
    for s in shots: os.remove(s)
    print('saved', out.size)

asyncio.run(main())
