# Pictures of the new "Check for updates" button: where it is, the update running, and the message after it.
import asyncio, os, shutil, tempfile, threading, time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.async_api import async_playwright
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
from PIL import Image, ImageDraw

DIST = '/home/claude/dist2/My Spending'
ROOT = tempfile.mkdtemp(prefix='ms-shot-')
APP = os.path.join(ROOT, 'app')
OUTDIR = '/home/claude/dist2'

def publish(version=None):
    if os.path.isdir(APP): shutil.rmtree(APP)
    shutil.copytree(DIST, APP)
    if version:
        for f in ('sw.js', 'app.js'):
            p = os.path.join(APP, f); s = open(p, encoding='utf-8').read()
            open(p, 'w', encoding='utf-8').write(s.replace("const VERSION = '2.2.1'", f"const VERSION = '{version}'"))

class Slow(SimpleHTTPRequestHandler):
    def do_GET(self):
        if '?v=2.2.2' in self.path: time.sleep(3)   # slow download, so the picture can catch it
        return super().do_GET()
    def log_message(self, *a): pass

async def main():
    publish()
    srv = ThreadingHTTPServer(('127.0.0.1', 8792), partial(Slow, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = 'http://127.0.0.1:8792/app/'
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
            await pg.click('#tabbar .tab[data-tab="settings"]')
            await pg.wait_for_selector('[data-act="checkUpdate"]')
            await pg.evaluate("document.querySelector('[data-act=\"checkUpdate\"]').scrollIntoView({ block: 'center' })")
            await pg.wait_for_timeout(400)
            a = f'{OUTDIR}/_u1.png'; await pg.screenshot(path=a); shots.append(a)
            publish('2.2.2')
            await pg.click('[data-act="checkUpdate"]')
            await pg.wait_for_function("[...document.querySelectorAll('.upd-step .row-t')].some(e => e.textContent.startsWith('Downloading'))", timeout=20000)
            await pg.wait_for_timeout(700)
            a = f'{OUTDIR}/_u2.png'; await pg.screenshot(path=a); shots.append(a)
            await pg.wait_for_function("() => { const e = document.querySelector('#toast.show'); return e && e.textContent.includes('Updated to version 2.2.2'); }", timeout=60000)
            await pg.wait_for_timeout(450)
            a = f'{OUTDIR}/_u3.png'; await pg.screenshot(path=a); shots.append(a)
            await b.close()
    finally:
        srv.shutdown(); shutil.rmtree(ROOT, ignore_errors=True)
    # side by side, with rounded phone corners
    ims = [Image.open(s).convert('RGB') for s in shots]
    w, h = 780, int(780 * ims[0].height / ims[0].width)
    gap, pad = 60, 60
    out = Image.new('RGB', (pad * 2 + w * 3 + gap * 2, pad * 2 + h), (232, 233, 238))
    for i, im in enumerate(ims):
        im = im.resize((w, h), Image.LANCZOS)
        m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), radius=90, fill=255)
        out.paste(im, (pad + i * (w + gap), pad), m)
    out.save(f'{OUTDIR}/Check for updates.jpg', quality=88)
    for s in shots: os.remove(s)
    print('saved', out.size)

asyncio.run(main())
