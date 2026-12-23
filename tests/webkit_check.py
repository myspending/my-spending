"""The published app in WebKit, the engine that Safari uses, with the security policy on.

  xvfb-run -a /usr/bin/python3.12 tests/webkit_check.py [folder for pictures]
  xvfb-run -a /usr/bin/python3.12 tests/webkit_check.py --from tests/old      the update from the version that is live now

Needs (Ubuntu): apt-get install gir1.2-webkit2-4.1 python3-gi python3-gi-cairo xvfb. Not part of tools/run_tests.py.
WebKit on Linux is not an iPhone: it checks that Safari's engine accepts the policy and runs every part of the app."""
import base64, http.server, json, os, sys, tempfile, threading, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
import gi
gi.require_version('Gtk', '3.0'); gi.require_version('WebKit2', '4.1')
from gi.repository import GLib, Gtk, WebKit2
NEW = ROOT + '/dist/My Spending'
OLD = sys.argv[sys.argv.index('--from') + 1] if '--from' in sys.argv else ''
PICS = sys.argv[1] if len(sys.argv) > 1 and not OLD else ''
APP = [OLD or NEW]                                             # the folder that is served; the update check changes it
if PICS: os.makedirs(PICS, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2'}
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def log_message(self, *a): pass
    def translate_path(self, path): self.directory = APP[0]; return super().translate_path(path)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Quiet); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/'
fails = []
def check(ok, msg):
    print(('  ok   ' if ok else '  FAIL ') + msg, flush=True)
    if not ok: fails.append(msg)
def spin(ms):
    end = time.time() + ms / 1000
    while time.time() < end:
        while Gtk.events_pending(): Gtk.main_iteration_do(False)
        time.sleep(.005)
BEFORE = """window.__csp = []; window.__err = [];
addEventListener('securitypolicyviolation', e => window.__csp.push([e.effectiveDirective || e.violatedDirective, e.blockedURI, e.lineNumber].join(' ')));
addEventListener('error', e => window.__err.push('ERROR ' + (e.message || (e.target && (e.target.src || e.target.href)) || '?')), true); addEventListener('unhandledrejection', e => window.__err.push('REJECTED ' + (e.reason && (e.reason.message || e.reason))));
Object.defineProperty(navigator, 'standalone', { get: () => true });
window.__shared = []; navigator.canShare = d => !!(d && d.files);
navigator.share = async d => { const f = d.files[0], u = new Uint8Array(await f.arrayBuffer()); let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); window.__shared.push({ name: f.name, b64: btoa(b) }); };"""
tmp = tempfile.mkdtemp()
ctx = WebKit2.WebContext.new_with_website_data_manager(WebKit2.WebsiteDataManager(base_data_directory=tmp + '/data', base_cache_directory=tmp + '/cache'))
ctx.get_website_data_manager().set_network_proxy_settings(WebKit2.NetworkProxyMode.NO_PROXY, None)
ucm = WebKit2.UserContentManager(); ucm.add_script(WebKit2.UserScript.new(BEFORE, WebKit2.UserContentInjectedFrames.ALL_FRAMES, WebKit2.UserScriptInjectionTime.START, None, None))
view = WebKit2.WebView(web_context=ctx, user_content_manager=ucm)
st = view.get_settings(); st.set_user_agent(UA); st.set_hardware_acceleration_policy(WebKit2.HardwareAccelerationPolicy.NEVER); st.set_enable_developer_extras(True); st.set_enable_write_console_messages_to_stdout(False)
win = Gtk.Window(); win.set_default_size(390, 844); win.add(view); win.show_all()
picked = []
def chooser(v, req): req.select_files([picked.pop()]); return True
view.connect('run-file-chooser', chooser)
def js(code, ms=8000):
    out = {}
    def done(v, res):
        try: out['v'] = v.evaluate_javascript_finish(res).to_string()
        except Exception as e: out['e'] = str(e)
    view.evaluate_javascript('JSON.stringify((() => (' + code + '))() ?? null)', -1, None, None, None, done)
    end = time.time() + ms / 1000
    while not out and time.time() < end: spin(10)
    if 'e' in out: raise RuntimeError(out['e'] + ' in ' + code[:160])
    return json.loads(out['v']) if 'v' in out else None
def until(code, ms=8000):
    end = time.time() + ms / 1000
    while time.time() < end:
        try:
            if js(code): return True
        except RuntimeError: pass
        spin(60)
    raise TimeoutError(code)
def tap(sel, n=0):
    until(f"!!document.querySelectorAll({json.dumps(sel)})[{n}]"); js(f"document.querySelectorAll({json.dumps(sel)})[{n}].click()"); spin(120)
def fill(sel, v): js(f"(() => {{ const e = document.querySelector({json.dumps(sel)}); e.focus(); e.value = {json.dumps(v)}; e.dispatchEvent(new Event('input', {{ bubbles: true }})); e.dispatchEvent(new Event('change', {{ bubbles: true }})); return 1; }})()"); spin(60)
def keys(s):
    for c in s: js(f"document.querySelector('.key[data-k=\"{c}\"]').click()"); spin(15)
def nosheet(): until("!document.querySelector('#layer .sheet')")
def tab(k): tap(f'#tabbar .tab[data-tab="{k}"]')
def data(): return json.loads(js("localStorage.getItem('myspending.data.v1')"))
def clean(where):
    bad = js("window.__csp.splice(0).concat(window.__err.splice(0))"); bad = [x for x in bad if 'offline' not in x]
    check(not bad, f'{where}: nothing blocked, no errors' + (f' -> {bad[:4]}' if bad else ''))
def pic(name):
    if not PICS: return
    spin(500); out = {}
    def done(v, res): out['s'] = v.get_snapshot_finish(res)
    view.get_snapshot(WebKit2.SnapshotRegion.VISIBLE, WebKit2.SnapshotOptions.NONE, None, done)
    while not out: spin(10)
    out['s'].write_to_png(f'{PICS}/{name}.png')
def shared(ms=40000):
    until("window.__shared.length > 0", ms); s = js("window.__shared.splice(0)")[0]; return s['name'], base64.b64decode(s['b64'])
def deck(k):
    js(f"(() => {{ const e = document.querySelector('.deck-dots [data-v=\"{k}\"]') || document.querySelector('.pk[data-v=\"{k}\"]'); if (e) e.click(); return 1; }})()"); spin(900)

print('WebKit', '.'.join(str(f()) for f in (WebKit2.get_major_version, WebKit2.get_minor_version, WebKit2.get_micro_version)))
if OLD:
    print('The update, as on a phone that has the live version')
    view.load_uri(URL); until("!!document.querySelector('.ob')", 15000); tap('[data-act="obGo"]'); until("!!document.querySelector('#tabbar .tab')")
    tap('.tb-add'); until("!!document.querySelector('.sheet.full.shown')"); keys('250'); tap('.ag[data-cat="groceries"]'); fill('#note', 'Before the update'); tap('#saveBtn'); nosheet()
    js("(() => { const k = 'myspending.data.v1', d = JSON.parse(localStorage.getItem(k)); Object.assign(d.settings, { look: 'lime', cardColor: 'lime', ledgerColor: 'lime', ledgerOpen: 'swipe', intro: 'lime' }); localStorage.setItem(k, JSON.stringify(d)); return 1; })()")
    until("!!(navigator.serviceWorker && navigator.serviceWorker.controller)", 20000); view.reload(); spin(4000); until("!!document.querySelector('#tabbar .tab')", 15000)
    tab('settings'); v0 = js("[...document.querySelectorAll('#view .row')].map(r => r.innerText).find(t => t.startsWith('Version'))"); before = data()
    print('  running', ' '.join(v0.split())); APP[0] = NEW
    tap('[data-act="checkUpdate"]'); until("(document.querySelector('.sheet.shown .upd h2') || {}).textContent?.includes('Update available')", 30000)
    print('  offered:', js("(document.querySelector('.sheet.shown .upd-sub') || {}).textContent")); tap('.sheet.shown [data-act="updateNow"]')
    until("(document.querySelector('.sheet.shown .upd h2') || {}).textContent?.includes('Updated to')", 60000); t = js("document.querySelector('.sheet.shown .upd').innerText").split('\n')
    print('  after:', ' / '.join(x for x in t if x.strip())[:200]); clean('the new version'); tap('.sheet.shown [data-act="close"]'); nosheet(); now = data()
    check(now['periods'] == before['periods'] and now['settings']['look'] == 'lime', 'the same expenses and settings'); check(not (now.get('lim') or {}).get('cards'), 'no bank cards yet')
    check(js("!!document.querySelector('meta[http-equiv=\"Content-Security-Policy\"]') && typeof window.__ms === 'undefined'"), 'the new page is running, with the security policy')
    tab('home'); check(js("document.querySelectorAll('.deck > .mc').length") == 4, 'four cards on Home'); view.reload(); spin(5000); until("!!document.querySelector('#tabbar .tab')", 15000); clean('after one more start')
    print('FAILS:', fails or 'none'); sys.exit(1 if fails else 0)
print('1. Start')
view.load_uri(URL); until("!!document.querySelector('.ob')", 15000); clean('first screen'); pic('01-first')
# rates, as if they had been loaded today (no network here)
tap('[data-act="obGo"]'); until("!!document.querySelector('#tabbar .tab')")
js("(() => { const k = 'myspending.data.v1', d = JSON.parse(localStorage.getItem(k)); d.settings.rates = { at: Date.now(), date: '2026-12-22', src: 'test', usd: { USD: 1, EGP: 54.238, IQD: 1514.67, EUR: 0.8571 } }; d.settings.iqd = { mid: 1682.5, buy: 1680, sell: 1685, pub: Date.now(), at: Date.now(), src: 'IQWealth' }; localStorage.setItem(k, JSON.stringify(d)); return 1; })()")
view.reload(); spin(1500); until("!!document.querySelector('#tabbar .tab')", 15000); js("window.__err.splice(0) && 1")
print('2. Spending, Ledger, Donation')
tap('.tb-add'); until("!!document.querySelector('.sheet.full.shown')"); keys('250'); tap('.ag[data-cat="groceries"]'); fill('#note', 'Market'); tap('#saveBtn'); nosheet()
check(data()['periods'][0]['items'][0]['amt'] == 25000, 'an expense'); clean('spending'); pic('02-spending')
deck('ledger'); tap('header [data-act="newBook"]'); fill('#bookName', 'Ahmed'); tap('[data-act="saveBook"]'); nosheet(); tap('[data-act="openBook"]'); tap('.lg-add [data-dir="out"]'); fill('#dbtAmt', '1000'); fill('#dbtNote', 'Trip'); tap('#dbtSave'); nosheet()
check(len(data()['ledger']['entries']) == 1, 'a book and a debt'); clean('ledger'); pic('03-book')
tab('home'); deck('donate'); tap('[data-act="donStart"]'); tap('.tb-add'); until("!!document.querySelector('.sheet.full.shown')"); keys('1000'); fill('#note', 'Food boxes'); pic('04-new-donation'); tap('#saveBtn'); nosheet()
x = data()['don']['periods'][0]['items'][0]; check(x['amt'] == 100000 and round(x['fx']['usd'], 2) == 18.44 and round(x['fx']['iqd']) == 31021, f'a donation with its USD and IQD ({x["fx"]["usd"]}, {x["fx"]["iqd"]})'); clean('donation'); pic('05-donation')
print('2a. My Card Limit')
tab('home'); deck('limit'); pic('05a-limit-empty'); tap('.don-st [data-act="limAdd"]'); fill('#lmName', 'Sara'); pic('05b-new-card'); tap('[data-act="limSaveCard"]'); nosheet()
for nm in ('Huda', 'أم أحمد عبد الرحمن البغدادي'): tap('header [data-act="limAdd"]'); fill('#lmName', nm); tap('[data-act="limSaveCard"]'); nosheet()
tap('.lm-c', 0); tap('[data-act="limQuick"]'); spin(1800); tap('[data-act="limQuick"]'); spin(400); L = data()['lim']; check(len(L['cards']) == 3 and len(L['outs']) == 2 and all(o['iqd'] == 115048 for o in L['outs']), 'three cards, two withdrawals with one tap each')
a = js("document.querySelector('.lm-rt b').innerText"); spin(2600); c = js("document.querySelector('.lm-rt b').innerText"); check(a.startswith('3:59:') and c.startswith('3:59:') and a > c, f'the countdown runs ({a} -> {c})'); pic('05c-wait'); clean('a card')
tap('[data-act="limNew"]'); until("!!document.querySelector('#lmWhen')"); check(js("document.querySelector('#lmWhen').type") == 'datetime-local' and js("document.querySelector('#lmWhen').offsetWidth <= document.querySelector('.dbt-body').clientWidth - 31"), 'the date and time field fits'); pic('05d-withdrawal')
y = js("(() => { const d = new Date(Date.now() - 26 * 3600e3), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; })()"); fill('#lmWhen', y); fill('#lmIqd', '116,230'); tap('#lmSave'); nosheet()
o = data()['lim']['outs'][-1]; check(o['iqd'] == 116230 and o.get('x') == 1 and 25 * 3600e3 < js('Date.now()') - o['ts'] < 27 * 3600e3, 'one from yesterday, with the bank\'s own number')
tap('.gl-r [data-act="limits"]'); tap('[data-act="limStep"][data-h="4"][data-d="1"]'); check(data()['lim']['rules']['n'][0] == [3, 4], 'the bank\'s limits change'); pic('05e-limits'); tap('[data-act="limReset"]'); tap('.nb-back'); tap('.nb-back'); pic('05f-cards'); clean('My Card Limit')
print('3. PDF, CSV and backup files')
deck('donate'); tap('.dnc[data-act="donCard"]'); tap('.nb [data-act="pdf"]'); until("!!document.querySelector('[data-act=\"pdfShare\"]')", 60000); tap('[data-act="pdfShare"]'); n, f = shared(); check(f[:5] == b'%PDF-' and len(f) > 20000, f'{n} ({len(f):,} bytes)')
tap('.sheet [data-act="close"]'); nosheet(); tap('[data-act="csvPeriod"]'); n, f = shared(); check(b'Food boxes' in f, n)
tab('settings'); tap('[data-act="goBackup"]'); tap('[data-act="backup"]'); n, f = shared(); check(json.loads(f)['data']['don']['periods'][0]['items'][0]['note'] == 'Food boxes' and len(json.loads(f)['data']['lim']['outs']) == 3, n); clean('files')
open(tmp + '/backup.json', 'wb').write(f)
print('4. Import (PDF reader and its worker), restore')
for name, wait in (('bank-export.csv', 15000), ('old-app-report.pdf', 60000)):
    if not os.path.exists(f'{HERE}/files/{name}'): print('  (run test2 first to make the sample files)'); break
    before = sum(len(p['items']) for p in data()['periods']); tab('settings'); tap('[data-act="importer"]'); picked.append(f'{HERE}/files/{name}'); tap('[data-act="importPick"]')
    until("!!document.querySelector('[data-act=\"importGo\"]')", wait); tap('[data-act="importGo"]'); spin(900); after = sum(len(p['items']) for p in data()['periods']); check(after > before, f'{name}: {after - before} expenses')
picked.append(tmp + '/backup.json'); tab('settings'); tap('[data-act="goBackup"]'); tap('[data-act="restore"]'); tap('.sheet.shown [data-act="restoreOk"]'); nosheet(); check(sum(len(p['items']) for p in data()['periods']) == 1, 'restored from the backup file'); clean('import and restore')
print('5. Every page and theme')
for t in ('periods', 'insights', 'settings', 'home'): tab(t)
for a in ('cardColor', 'ledgerColor', 'donColor', 'limColor', 'limits', 'themes', 'categories', 'favorites', 'rates', 'help', 'goBackup', 'github', 'ledgerLookPick', 'personCardPick', 'swapAnimPick', 'intro'):
    tab('settings')
    if js(f"!!document.querySelector('#view [data-act=\"{a}\"]')"):
        tap(f'#view [data-act="{a}"]')
        for act in ('setCard', 'setLedgerColor', 'setDonColor', 'setLimColor', 'setLook', 'setTheme'):
            for k in range(js(f"document.querySelectorAll('#view [data-act=\"{act}\"]').length") or 0): js(f"(() => {{ const e = document.querySelectorAll('#view [data-act=\"{act}\"]')[{k}]; if (e) e.click(); return 1; }})()"); spin(30)
        js("(() => { document.querySelectorAll('.sheet [data-act=\"close\"]').forEach(e => e.click()); return 1; })()"); spin(350)
clean('pages and themes')
print('5a. Categories sorted by use')
js("(() => { const k = 'myspending.data.v1', d = JSON.parse(localStorage.getItem(k)), p = d.periods.find(p => p.end == null), t = Date.now(); for (let i = 0; i < 14; i++) p.items.push({ id: 'wk' + i, amt: 100, cat: i < 8 ? 'coffee' : i < 12 ? 'bills' : 'health', note: '', ts: t, c: t - i }); localStorage.setItem(k, JSON.stringify(d)); return 1; })()")
view.reload(); spin(1500); until("!!document.querySelector('#tabbar .tab')", 15000); tap('.tb-add'); until("!!document.querySelector('.sheet.full.shown')"); spin(400)
r = js("[...document.querySelectorAll('#addCats .ag')].map(e => e.dataset.cat || 'more')"); check(r[:3] == ['coffee', 'bills', 'health'] and r[-1] == 'more', f'the most used first, the rest under More ({r})'); pic('07a-categories')
tap('.ag.more'); spin(700); pic('07b-more'); tap('.ag[data-cat="home"]'); r = js("[...document.querySelectorAll('#addCats .ag')].map(e => (e.dataset.cat || 'more') + (e.getAttribute('aria-pressed') === 'true' ? '*' : ''))"); check(r[-2:] == ['home*', 'more'], f'one from More is chosen ({r})')
check(js("[...document.querySelectorAll('#addCats .ag>span:last-child')].every(e => e.scrollWidth <= e.clientWidth)"), 'no name is cut'); tap('.sheet.full [data-act="close"]'); nosheet(); clean('categories')
print('5b. Lime theme, swiping between the cards, iPad size')
js("(() => { const k = 'myspending.data.v1', d = JSON.parse(localStorage.getItem(k)); Object.assign(d.settings, { look: 'lime', cardColor: 'lime', ledgerColor: 'lime', donColor: 'emerald', ledgerOpen: 'swipe', intro: 'off' }); localStorage.setItem(k, JSON.stringify(d)); return 1; })()")
view.reload(); spin(1500); until("!!document.querySelector('#deck')", 15000)
for i, (k, t) in enumerate((('spend', 'My Spending'), ('ledger', 'Ledger'), ('donate', 'Donations'), ('limit', 'Card limit'), ('ledger', 'Ledger'), ('spend', 'My Spending'))):
    n = ['spend', 'ledger', 'donate', 'limit'].index(k)
    js(f"(() => {{ const d = document.getElementById('deck'); d.scrollTo({{ left: d.children[{n}].offsetLeft - d.children[0].offsetLeft, behavior: 'smooth' }}); return 1; }})()"); spin(1500)
    r = js("[document.querySelector('#view h1').textContent, Math.round(document.getElementById('deck').children[" + str(n) + "].getBoundingClientRect().left), document.querySelector('.deck-dots .on').dataset.v]")
    check(r[0] == t and abs(r[1] - 16) <= 1 and r[2] == k, f'swipe to {t} ({r})')
    if i in (1, 2, 3): pic(f'07-swipe-{k}')
win.resize(1024, 1366); spin(900); view.reload(); spin(1500); until("!!document.querySelector('#tabbar .tab')", 15000)
for t in ('periods', 'insights', 'settings', 'home'): tab(t)
deck('donate'); pic('08-ipad'); check(js("document.documentElement.scrollWidth <= innerWidth"), f'iPad size: nothing wider than the screen ({js("innerWidth")} px)'); win.resize(390, 844); spin(900); view.reload(); spin(1500); until("!!document.querySelector('#tabbar .tab')", 15000); clean('Lime, Swipe and iPad')
print('6. Addresses the policy must allow, and must stop')
js("(() => { window.__r = 0; Promise.all(['https://api.github.com/user', 'https://api.github.com/repos/a/b/contents/c.json', 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json', 'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json', 'https://open.er-api.com/v6/latest/USD', 'https://iraqsm.com/data/fx.json'].map(u => fetch(u, { cache: 'no-store' }).catch(() => 0))).then(() => { window.__r = 1; }); return 1; })()"); until("window.__r === 1", 30000)
v = js("window.__csp.splice(0)"); check(not v, f'GitHub and the rate sites are allowed {v or ""}')
js("(() => { window.__hit = 0; const v = document.getElementById('view'); v.insertAdjacentHTML('beforeend', '<img src=\"none.png\" onerror=\"window.__hit++\"><button id=\"oc\" onclick=\"window.__hit++\">x</button>'); document.getElementById('oc').click(); const s = document.createElement('script'); s.textContent = 'window.__hit++'; document.body.append(s); fetch('https://evil.example/').catch(() => 0); fetch('https://api.github.com/gists').catch(() => 0); new Image().src = 'https://evil.example/x.png'; return 1; })()"); spin(900)
v = js("window.__csp.splice(0)"); check(js("window.__hit") == 0 and sum('evil.example' in x or 'gists' in x for x in v) >= 3, f'added code does not run and other addresses are stopped ({len(v)} attempts)'); js("window.__err.splice(0) && 1")
print('7. Without internet')
try: until("!!(navigator.serviceWorker && navigator.serviceWorker.controller)", 20000); sw = True
except TimeoutError: sw = False
check(sw, 'the offline part is running')
if sw:
    srv.shutdown(); srv.server_close(); view.reload(); spin(2500); until("!!document.querySelector('#tabbar .tab')", 20000)
    n0 = sum(len(p['items']) for p in data()['periods']); tab('home'); deck('spend'); tap('.tb-add'); until("!!document.querySelector('.sheet.full.shown')"); keys('30'); tap('.ag[data-cat="coffee"]'); tap('#saveBtn'); nosheet()
    check(sum(len(p['items']) for p in data()['periods']) == n0 + 1, 'the app opens and saves with the server switched off'); pic('06-offline')
print('FAILS:', fails or 'none'); sys.exit(1 if fails else 0)
