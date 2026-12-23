import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, base64, csv, io, json, os, re, subprocess, sys, time
from playwright.async_api import async_playwright

URL = 'http://127.0.0.1:8790/'
OUT = HERE + '/out'
os.makedirs(OUT, exist_ok=True)
UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
STANDALONE = "Object.defineProperty(navigator, 'standalone', { get: () => true });"
SHARE = """
window.__shared = [];
navigator.canShare = d => !!(d && d.files);
navigator.share = async d => {
  const f = d.files[0]; const u8 = new Uint8Array(await f.arrayBuffer());
  let bin = ''; for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  window.__shared.push({ name: f.name, type: f.type, b64: btoa(bin) });
};
"""
RATES = {"date": "2026-12-11", "usd": {"usd": 1, "egp": 54.238, "iqd": 1514.67, "eur": 0.8571, "sar": 3.75, "aed": 3.6725, "gbp": 0.7468}}
fails, errors = [], []


def check(cond, msg):
    print(('  ok   ' if cond else '  FAIL ') + msg, flush=True)
    if not cond:
        fails.append(msg)


class GH:
    """A tiny fake of the GitHub API parts the app uses."""
    def __init__(self):
        self.reset()

    def reset(self, private=True, content=None, big=False, conflict=0):
        self.private, self.content, self.sha, self.log = private, content, ('s0' if content else None), []
        self.big, self.conflict = big, conflict   # big: answer like GitHub does for files over 1 MB; conflict: refuse this many saves
        self.etag = os.environ.get('GH_ETAG', '1') == '1'   # send ETag and answer 304 like the real API
        self.n304 = 0

    async def handle(self, route):
        req = route.request
        path = req.url.replace('https://api.github.com', '')
        auth = req.headers.get('authorization', '')
        self.log.append((req.method, path))
        if auth != 'Bearer github_pat_TEST123':
            return await route.fulfill(status=401, body='{}')
        if path == '/user':
            return await route.fulfill(status=200, content_type='application/json', body=json.dumps({'login': 'myspending'}))
        if path == '/repos/myspending/my-spending-backup':
            return await route.fulfill(status=200, content_type='application/json', body=json.dumps({'private': self.private}))
        if path.startswith('/repos/myspending/my-spending-backup/contents/my-spending-backup.json'):
            if req.method == 'GET':
                if self.content is None:
                    return await route.fulfill(status=404, body='{}')
                if 'raw' in req.headers.get('accept', ''):
                    return await route.fulfill(status=200, content_type='application/octet-stream', body=self.content)
                hdr = {'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag, Link, x-ratelimit-remaining, X-Poll-Interval'}
                tag = 'W/"e-%s"' % self.sha
                if self.etag:
                    hdr['etag'] = tag
                    if req.headers.get('if-none-match') == tag:
                        self.n304 += 1
                        self.log.append(('304', path))
                        return await route.fulfill(status=304, headers=hdr, body='')
                if self.big:
                    return await route.fulfill(status=200, headers=hdr, content_type='application/json', body=json.dumps({'sha': self.sha, 'content': '', 'encoding': 'none'}))
                b64 = base64.b64encode(self.content.encode('utf-8')).decode()
                b64 = '\n'.join(b64[i:i + 60] for i in range(0, len(b64), 60))
                return await route.fulfill(status=200, headers=hdr, content_type='application/json', body=json.dumps({'sha': self.sha, 'content': b64, 'encoding': 'base64'}))
            if req.method == 'PUT':
                body = json.loads(req.post_data)
                if self.conflict > 0:
                    self.conflict -= 1
                    return await route.fulfill(status=409, body='{}')
                if self.content is not None and body.get('sha') != self.sha:
                    return await route.fulfill(status=409, body='{}')
                self.content = base64.b64decode(body['content']).decode('utf-8')
                self.sha = 's%d' % (len(self.log))
                return await route.fulfill(status=201, content_type='application/json', body=json.dumps({'content': {'sha': self.sha}}))
        return await route.fulfill(status=404, body='{}')


gh = GH()


async def st(pg):
    return await pg.evaluate("JSON.parse(JSON.stringify(window.__ms.state))")


async def keypad(pg, s):
    for ch in s:
        await pg.click(f'.key[data-k="{ch}"]')


async def wait_sheet_gone(pg):
    await pg.wait_for_function("!document.querySelector('#layer .sheet')", timeout=5000)


async def pick_cat(pg, cat):
    if not await pg.locator(f'.ag[data-cat="{cat}"]').count(): await pg.click('.ag.more')      # not used lately: it waits under More
    await pg.click(f'.ag[data-cat="{cat}"]')
async def add_expense(pg, amount, cat, note=''):
    await pg.click('.tb-add')
    await pg.wait_for_selector('.sheet.full.shown')
    await keypad(pg, amount)
    await pick_cat(pg, cat)
    if note:
        await pg.fill('#note', note)
    await pg.click('#saveBtn')
    await wait_sheet_gone(pg)


async def shared(pg, clear=True):
    s = await pg.evaluate("window.__shared")
    if clear:
        await pg.evaluate("window.__shared = []")
    return s


async def tab(pg, name):
    await pg.click(f'#tabbar .tab[data-tab="{name}"]')
    await pg.wait_for_timeout(120)


async def shot(pg, name, full=False):
    await pg.wait_for_timeout(380)
    await pg.screenshot(path=f'{OUT}/{name}.png', full_page=full)


async def wait_pdf(pg, timeout=30000):
    await pg.wait_for_selector('[data-act="pdfShare"]', timeout=timeout)
    await pg.click('[data-act="pdfShare"]')
    await pg.wait_for_function("window.__shared.length > 0", timeout=10000)
    s = await shared(pg)
    data = base64.b64decode(s[0]['b64'])
    return s[0]['name'], data


def pdf_info(data, name):
    path = f'{OUT}/{name}'
    open(path, 'wb').write(data)
    from pypdf import PdfReader
    r = PdfReader(path)
    text = '\n'.join((p.extract_text() or '') for p in r.pages)
    subprocess.run(['pdftoppm', '-png', '-r', '70', '-f', '1', '-l', '2', path, path[:-4]], check=True)
    return len(r.pages), text


async def pick_file(pg, act_selector, path):
    async with pg.expect_file_chooser() as fc:
        await pg.click(act_selector)
    f = await fc.value
    await f.set_files(path)


async def new_ctx(b, standalone=True, offline_routes=True):
    ctx = await b.new_context(bypass_csp=True, viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True,
                              user_agent=UA, timezone_id='Africa/Cairo', locale='en-US')
    if standalone:
        await ctx.add_init_script(STANDALONE)
    await ctx.add_init_script(SHARE)
    await ctx.add_init_script(path=HERE + '/seed2.js')

    async def rates(route):
        await route.fulfill(status=200, content_type='application/json', body=json.dumps(RATES), headers={'access-control-allow-origin': '*'})
    await ctx.route('https://cdn.jsdelivr.net/**', rates)
    await ctx.route('https://latest.currency-api.pages.dev/**', rates)
    await ctx.route('https://open.er-api.com/**', lambda r: r.abort())
    await ctx.route('https://api.github.com/**', gh.handle)
    return ctx


def watch(pg, label):
    def on_console(m):
        if m.type == 'error' and 'Failed to load resource' not in m.text:
            errors.append(f'{label}: {m.text}')
    pg.on('console', on_console)
    pg.on('pageerror', lambda e: errors.append(f'{label}: PAGEERROR {e}'))


def make_files():
    os.makedirs(HERE + '/files', exist_ok=True)
    # 1) Arabic CSV, day/month dates, semicolons, categories in Arabic and English
    rows = [['التاريخ', 'المبلغ', 'الفئة', 'ملاحظة']]
    import random
    random.seed(7)
    cats = ['بقالة', 'مطاعم', 'Fuel', 'Gym', 'صيدلية']
    for m in (8, 9, 10):
        for d in range(1, 29, 2):
            rows.append([f'{d:02d}/{m:02d}/2026', f'{random.randint(20, 900)}.{random.choice(["00", "50", "25"])}', random.choice(cats), random.choice(['', 'Carrefour', 'غداء', 'Shell'])])
    rows.append(['13/10/2026', '', 'بقالة', 'no amount'])
    with open(HERE + '/files/old-app-arabic.csv', 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f, delimiter=';')
        w.writerows(rows)
    # 2) English bank-style export: month/day dates, negative = expense, positive = income, currency column
    with open(HERE + '/files/bank-export.csv', 'w', encoding='utf-8', newline='') as f:
        w = csv.writer(f)
        w.writerow(['Date', 'Description', 'Category', 'Amount', 'Currency'])
        w.writerow(['07/14/2026', 'Salary', 'Income', '25000.00', 'EGP'])
        w.writerow(['07/15/2026', 'Uber', 'Transport', '-120.50', 'EGP'])
        w.writerow(['07/16/2026', 'Hotel Dubai', 'Travel', '-150.00', 'USD'])
        w.writerow(['07/20/2026', 'Groceries Spinneys', 'Groceries', '-1,250.75', 'EGP'])
        w.writerow(['07/22/2026', 'Refund', 'Shopping', '300.00', 'EGP'])
        w.writerow(['07/25/2026', 'Dinner', 'Restaurants', '-640.00', 'EGP'])
    # 3) PDF table export
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas
    c = canvas.Canvas(HERE + '/files/old-app-report.pdf', pagesize=A4)
    c.setFont('Helvetica-Bold', 16)
    c.drawString(50, 800, 'Expense report - June 2026')
    c.setFont('Helvetica-Bold', 10)
    y = 760
    for x, h in [(50, 'Date'), (140, 'Category'), (260, 'Note'), (450, 'Amount')]:
        c.drawString(x, y, h)
    c.setFont('Helvetica', 10)
    data = [('2026-06-02', 'Groceries', 'Carrefour', '540.00'), ('2026-06-03', 'Coffee', 'Latte', '75.00'), ('2026-06-05', 'Pets', 'Cat food', '320.00'),
            ('2026-06-09', 'Fuel', 'Full tank', '700.00'), ('2026-06-12', 'Restaurants', 'Dinner out', '1,150.00'), ('2026-06-18', 'Pets', 'Vet', '450.00'),
            ('2026-06-21', 'Groceries', 'Vegetables', '210.50'), ('2026-06-28', 'Transport', 'Uber', '96.00')]
    for row in data:
        y -= 20
        for x, v in zip((50, 140, 260, 450), row):
            c.drawString(x, y, v)
    c.drawString(50, y - 30, 'Total: 3,541.50')
    c.save()


async def main():
    make_files()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b)
        pg = await ctx.new_page()
        watch(pg, 'main')

        print('1. first run')
        await pg.goto(URL)
        await pg.wait_for_selector('.ob')
        check(await pg.is_visible('[data-act="obGo"]'), 'onboarding shows Start')
        await pg.click('[data-act="obCur"]')
        await pg.wait_for_selector('#curSearch')
        await pg.fill('#curSearch', 'iraq')
        vis = await pg.eval_on_selector_all('.cur-list [data-q]', "els => els.filter(e => !e.hidden).map(e => e.dataset.code)")
        check(vis == ['IQD'], f'currency search finds Iraqi Dinar ({vis})')
        await pg.click('.cur-list [data-code="IQD"]')
        await wait_sheet_gone(pg)
        check('Iraqi Dinar' in await pg.inner_text('.ob'), 'onboarding shows the picked currency')
        await pg.click('[data-act="obCur"]')
        await pg.click('.cur-list [data-code="EGP"]')
        await wait_sheet_gone(pg)
        await pg.click('[data-act="obGo"]')
        await pg.wait_for_selector('.mc')
        s = await st(pg)
        check(len(s['periods']) == 1 and s['periods'][0]['currency'] == 'EGP' and s['settings']['mainCurrency'] == 'EGP', 'first period created in EGP')
        check(await pg.is_visible('.empty'), 'empty state on Home')

        print('2. add, undo, edit, delete')
        await add_expense(pg, '250', 'groceries', 'Carrefour')
        s = await st(pg)
        it = s['periods'][0]['items']
        check(len(it) == 1 and it[0]['amt'] == 25000 and it[0]['cat'] == 'groceries' and it[0]['note'] == 'Carrefour', 'expense saved (250 Groceries Carrefour)')
        check('250' in await pg.inner_text('.mc-tn'), 'card total shows 250')
        await pg.click('#toast [data-act="toastAction"]')
        await pg.wait_for_timeout(200)
        check(len((await st(pg))['periods'][0]['items']) == 0, 'undo removes it')
        await add_expense(pg, '250', 'groceries', 'Carrefour')
        await add_expense(pg, '12.5', 'coffee', 'Latte')
        s = await st(pg)
        check(sorted(i['amt'] for i in s['periods'][0]['items']) == [1250, 25000], 'decimal amount 12.5 saved as 1250')
        await pg.click('.list .row[data-act="edit"]')
        await pg.wait_for_selector('.sheet.full.shown')
        check('Edit expense' in await pg.inner_text('.sheet.full .snav-t'), 'edit sheet opens')
        check(await pg.inner_text('#amtV') == '12.5', 'edit shows the saved amount 12.5')
        for _ in range(4):
            await pg.click('.key[data-k="back"]')
        await keypad(pg, '10')
        await pg.click('#saveBtn')
        await wait_sheet_gone(pg)
        s = await st(pg)
        check(sorted(i['amt'] for i in s['periods'][0]['items']) == [1000, 25000], 'edit changed 12.5 to 10')
        await pg.click('.list .row[data-act="edit"]')
        await pg.wait_for_selector('.sheet.full.shown')
        await pg.click('[data-act="delItem"]')
        await wait_sheet_gone(pg)
        check(len((await st(pg))['periods'][0]['items']) == 1, 'delete works')
        await pg.click('#toast [data-act="toastAction"]')
        await pg.wait_for_timeout(200)
        check(len((await st(pg))['periods'][0]['items']) == 2, 'undo brings it back')

        print('3. other currency')
        await pg.click('.tb-add')
        await pg.wait_for_selector('.sheet.full.shown')
        await pg.click('.cur-chip')
        await pg.wait_for_selector('#curSearch')
        await pg.click('.cur-list [data-code="USD"]')
        await pg.wait_for_function("document.querySelector('#addSub') && document.querySelector('#addSub').textContent.includes('≈')", timeout=5000)
        await keypad(pg, '10')
        sub = await pg.inner_text('#addSub')
        check('542.38' in sub and '54.24' in sub, f'converted with the online rate ({sub.strip()})')
        await pg.click('.ag[data-cat="coffee"]')
        await shot(pg, 'a1_add_usd')
        await pg.click('#saveBtn')
        await wait_sheet_gone(pg)
        it = [i for i in (await st(pg))['periods'][0]['items'] if i.get('oc')]
        check(len(it) == 1 and it[0]['oc'] == 'USD' and it[0]['oa'] == 1000 and it[0]['amt'] == 54238, f'USD expense stored with original amount ({it})')
        check('≈' in await pg.inner_text('.list'), 'recent list shows ≈ converted amount')
        # my own rate
        await pg.click('.tb-add')
        await pg.wait_for_selector('.sheet.full.shown')
        await pg.click('.cur-chip')
        await pg.click('.cur-list [data-code="USD"]')
        await pg.wait_for_selector('[data-act="editRate"]')
        await pg.click('[data-act="editRate"]')
        await pg.fill('#rateIn', '50')
        await pg.check('#rateKeep')
        await pg.click('[data-act="rateOk"]')
        await pg.wait_for_timeout(300)
        check('(yours)' in await pg.inner_text('#addSub'), 'own rate shown as (yours)')
        check((await st(pg))['settings']['manualRates'].get('USD>EGP') == 50, 'own rate saved for USD')
        await pg.click('.sheet.full [data-act="close"]')
        await wait_sheet_gone(pg)

        print('4. new category from Add expense')
        await pg.click('.tb-add')
        await pg.wait_for_selector('.sheet.full.shown')
        if await pg.locator('.ag.more').count(): await pg.click('.ag.more')
        await pg.click('.ag.new')
        await pg.wait_for_selector('#catName')
        await pg.fill('#catName', 'Travel')
        await pg.click('.dot[data-i="6"]')
        await pg.click('.ig[data-i="plane"]')
        await shot(pg, 'a2_new_category')
        await pg.click('[data-act="catSave"]')
        await pg.wait_for_timeout(400)
        s = await st(pg)
        trav = [c for c in s['categories'] if c['name'] == 'Travel']
        check(len(trav) == 1 and trav[0]['icon'] == 'plane' and trav[0]['color'] == 6, 'category Travel created with icon and color')
        sel = await pg.get_attribute(f'.ag[data-cat="{trav[0]["id"]}"]', 'aria-pressed')
        check(sel == 'true', 'new category is selected in Add expense')
        await keypad(pg, '1000')
        await pg.click('#saveBtn')
        await wait_sheet_gone(pg)

        print('5. categories manager')
        await tab(pg, 'settings')
        await pg.click('[data-act="categories"]')
        await pg.click('[data-act="catSort"][data-v="mine"]')
        await pg.wait_for_selector('#catList')
        before = [c['id'] for c in (await st(pg))['categories']]
        h = await pg.query_selector('.cat-row:nth-child(1) [data-drag]')
        bb = await h.bounding_box()
        await pg.mouse.move(bb['x'] + 20, bb['y'] + 20)
        await pg.mouse.down()
        for k in range(1, 9):
            await pg.mouse.move(bb['x'] + 20, bb['y'] + 20 + k * 15)
        await pg.mouse.up()
        await pg.wait_for_timeout(300)
        after = [c['id'] for c in (await st(pg))['categories']]
        check(after[0] == before[1] and before[0] in after[1:4], f'drag to reorder ({before[:3]} -> {after[:3]})')
        await pg.click(f'.row-main[data-cat="{trav[0]["id"]}"]')
        await pg.wait_for_selector('#catName')
        await pg.fill('#catName', 'Trips')
        await pg.click('[data-act="catHide"]')
        await pg.click('[data-act="catSave"]')
        await pg.wait_for_timeout(350)
        c = [x for x in (await st(pg))['categories'] if x['id'] == trav[0]['id']][0]
        check(c['name'] == 'Trips' and c['hidden'], 'rename + hide saved')
        await pg.click(f'.row-main[data-cat="{trav[0]["id"]}"]')
        await pg.click('[data-act="catDelete"]')
        await pg.click('[data-act="confirmOk"]')
        await pg.wait_for_timeout(350)
        s = await st(pg)
        check(not any(x['id'] == trav[0]['id'] for x in s['categories']) and any(i['cat'] == 'other' and i['amt'] == 100000 for i in s['periods'][0]['items']), 'delete moves its expenses to Other')
        await pg.click('#toast [data-act="toastAction"]')
        await pg.wait_for_timeout(200)
        check(any(x['id'] == trav[0]['id'] for x in (await st(pg))['categories']), 'undo brings the category back')

        print('6. sample data, Home, card colors, dark mode')
        await pg.evaluate("window.__ms.state = window.__seed2()")
        await tab(pg, 'home')
        await shot(pg, 'b1_home')
        txt = await pg.inner_text('#view')
        check('9,436.50' in txt and '410' in txt and '786' in txt, 'Home numbers match the pictures (9,436.50 / 410 / 786)')
        check('48% below average' in txt, 'Today line: 48% below average')
        names = await pg.eval_on_selector_all('.cs .cs-nm', "e => e.map(x => x.textContent)")
        check(names[:4] == ['Groceries', 'Restaurants', 'Fuel', 'Shopping'], f'category cards sorted high to low ({names[:4]})')
        check('Date' not in txt and 'Entries' not in txt, 'no start date / entries on Home')
        await pg.click('[data-act="toggleCats"]')
        await pg.wait_for_timeout(150)
        check(await pg.query_selector('.cstack') is None and 'Show' in await pg.inner_text('[data-act="toggleCats"]'), 'Hide hides the cards; button says Show')
        await shot(pg, 'b2_home_hidden')
        await pg.click('[data-act="toggleCats"]')
        await pg.evaluate("window.scrollTo(0, 2000)")
        await shot(pg, 'b3_home_bottom')
        await pg.evaluate("window.scrollTo(0, 0)")
        await tab(pg, 'settings')
        await pg.click('[data-act="cardColor"]')
        for k in ['sapphire', 'emerald', 'titanium', 'pearl', 'rose', 'ruby', 'amethyst', 'gold', 'lime', 'orange']:
            await pg.click(f'[data-act="setCard"][data-c="{k}"]')
            await pg.wait_for_timeout(60)
            dc = await pg.evaluate("document.documentElement.dataset.card")
            check(dc == k and (await st(pg))['settings']['cardColor'] == k, f'card color {k}')
        await shot(pg, 'b4_card_colors')
        await tab(pg, 'home')
        await shot(pg, 'b5_home_orange')
        await tab(pg, 'settings')
        await pg.click('[data-act="cardColor"]')
        await pg.click('[data-act="setCard"][data-c="sapphire"]')
        await tab(pg, 'settings')
        await pg.click('[data-act="appear"][data-v="dark"]')
        check(await pg.evaluate("document.documentElement.dataset.theme") == 'dark', 'dark mode on')
        bg = await pg.evaluate("getComputedStyle(document.body).backgroundColor")
        check(bg == 'rgb(0, 0, 0)', f'dark background ({bg})')
        await shot(pg, 'b6_settings_dark')
        await tab(pg, 'home')
        await shot(pg, 'b7_home_dark')
        await pg.click('.tb-add')
        await pg.wait_for_selector('.sheet.full.shown')
        await shot(pg, 'b8_add_dark')
        await pg.click('.sheet.full [data-act="close"]')
        await wait_sheet_gone(pg)
        await tab(pg, 'settings')
        await pg.click('[data-act="appear"][data-v="auto"]')
        await pg.emulate_media(color_scheme='dark')
        await pg.wait_for_timeout(100)
        bg = await pg.evaluate("getComputedStyle(document.body).backgroundColor")
        check(bg == 'rgb(0, 0, 0)', 'Automatic follows the phone (dark)')
        await pg.emulate_media(color_scheme='light')
        await pg.wait_for_timeout(100)
        bg = await pg.evaluate("getComputedStyle(document.body).backgroundColor")
        check(bg == 'rgb(242, 242, 247)', 'Automatic follows the phone (light)')
        await shot(pg, 'b9_settings')

        print('7. Details page, start date, rename, CSV, PDF')
        await tab(pg, 'home')
        await pg.click('.mc[data-act="openPeriod"]')
        await pg.wait_for_selector('.stats')
        t = await pg.inner_text('.stats')
        check('12' in t and '35' in t, 'Details shows 12 days and 35 entries')
        await shot(pg, 'c1_details')
        await shot(pg, 'c1_details_full', full=True)
        await pg.click('[data-act="csvPeriod"]')
        await pg.wait_for_function("window.__shared.length > 0")
        s = await shared(pg)
        csvtext = base64.b64decode(s[0]['b64']).decode('utf-8-sig')
        lines = csvtext.strip().split('\r\n')
        check(lines[0].startswith('Date,Period,Category,Note,Amount,Currency') and len(lines) == 36, f'CSV has header + 35 rows ({len(lines)})')
        await pg.click('[data-act="pdf"][data-id]')
        name, data = await wait_pdf(pg)
        n, text = pdf_info(data, 'r_period.pdf')
        check(n >= 2 and 'Where it went' in text and 'All expenses' in text and 'Groceries' in text, f'period PDF ({name}, {n} pages)')
        await pg.click('[data-act="close"]')
        await wait_sheet_gone(pg)
        await pg.click('[data-act="rename"]')
        await pg.fill('#rnIn', 'December')
        await pg.click('[data-act="rnOk"]')
        await wait_sheet_gone(pg)
        check((await st(pg))['periods'][-1]['name'] == 'December' or any(pp['name'] == 'December' for pp in (await st(pg))['periods']), 'rename period')
        await pg.click('[data-act="startDate"]')
        await pg.wait_for_selector('#sdIn')
        mx = await pg.get_attribute('#sdIn', 'max')
        check(mx is not None, f'start date limited to first expense ({mx})')
        await pg.click('[data-act="close"]')
        await wait_sheet_gone(pg)

        print('8. category page, all categories')
        await pg.click('[data-act="back"]')
        await pg.click('.cs[data-cat="groceries"]')
        await pg.wait_for_selector('.cs.big')
        t = await pg.inner_text('#view')
        check('3,180' in t and '8 entries' in t, 'Groceries page: 3,180 and 8 entries')
        await shot(pg, 'c2_category')
        await pg.click('.tb-add')
        await pg.wait_for_selector('.sheet.full.shown')
        check(await pg.get_attribute('.ag[data-cat="groceries"]', 'aria-pressed') == 'true', '+ on a category page preselects that category')
        await pg.click('.sheet.full [data-act="close"]')
        await wait_sheet_gone(pg)
        await pg.click('[data-act="back"]')
        await pg.click('[data-act="allCats"]')
        await pg.wait_for_selector('.cbr')
        check(await pg.locator('.cbr').count() == 8, 'See all lists 8 categories')
        await pg.click('[data-act="back"]')

        print('9. filter & results')
        await pg.click('.rb[data-act="filter"]')
        await pg.wait_for_selector('#filtBody')
        await pg.click('[data-act="filtPreset"][data-k="7"]')
        await pg.click('[data-act="filtCat"][data-cat="groceries"]')
        await shot(pg, 'd1_filter')
        await pg.click('[data-act="filtGo"]')
        await pg.wait_for_selector('.actrow')
        t = await pg.inner_text('#view')
        # last 7 days groceries: 380(5) + 310(4) + 760(2) + 290(1) + 195(0) = 1,935
        check('1,935' in t, 'filter: last 7 days of groceries = 1,935')
        await shot(pg, 'd2_results')
        await pg.click('.actrow [data-act="pdfResults"]')
        name, data = await wait_pdf(pg)
        n, text = pdf_info(data, 'r_range.pdf')
        check(n >= 1 and 'Groceries' in text, f'range PDF ({name}, {n} pages)')
        await pg.click('[data-act="close"]')
        await wait_sheet_gone(pg)
        await pg.click('[data-act="filterAgain"]')
        await pg.wait_for_selector('#fFrom')
        await pg.fill('#fFrom', '2026-12-05')
        await pg.dispatch_event('#fFrom', 'change')
        await pg.click('[data-act="filtAll"]')
        await pg.click('[data-act="filtGo"]')
        await pg.wait_for_timeout(300)
        t = await pg.inner_text('#view')
        check('Dec 5' in t, 'custom dates in the results title')
        await tab(pg, 'home')

        print('10. end period, periods tab, compare, reopen')
        await pg.click('.mc[data-act="openPeriod"]')
        await pg.click('[data-act="end"]')
        await pg.wait_for_selector('#endName')
        await pg.click('[data-act="endOk"]')
        await pg.wait_for_timeout(400)
        s = await st(pg)
        cur = [pp for pp in s['periods'] if pp['end'] is None]
        check(len(cur) == 1 and len(cur[0]['items']) == 0, 'ended: a new empty period started')
        await tab(pg, 'periods')
        await shot(pg, 'e1_periods')
        check(await pg.locator('.row[data-act="openPeriod"]').count() == 8, 'Periods lists 8 past periods')
        await pg.click('[data-act="compare"]')
        await pg.wait_for_selector('.cmpsel')
        await shot(pg, 'e2_compare')
        await shot(pg, 'e2_compare_full', full=True)
        t = await pg.inner_text('#view')
        check('December' in t and ('more' in t or 'less' in t), 'compare: December vs previous, with result line')
        await pg.click('[data-act="cmpSame"]')
        await pg.wait_for_timeout(150)
        check('first 12 days' in await pg.inner_text('#view'), 'same number of days: first 12 days')
        await pg.click('[data-act="cmpPick"][data-side="b"]')
        await pg.wait_for_selector('[data-act="cmpSet"]')
        await pg.click('[data-act="cmpSet"][data-side="b"] >> nth=3')
        await pg.wait_for_timeout(250)
        await pg.click('[data-act="pdfCompare"]')
        name, data = await wait_pdf(pg)
        n, text = pdf_info(data, 'r_compare.pdf')
        check(n >= 1 and 'By category' in text, f'compare PDF ({name})')
        await pg.click('[data-act="close"]')
        await wait_sheet_gone(pg)
        await tab(pg, 'periods')
        await pg.click('.row[data-act="openPeriod"] >> nth=0')
        await pg.wait_for_selector('[data-act="activate"]')
        await pg.click('[data-act="activate"]')
        await pg.click('.sheet.shown [data-act="confirmOk"]')
        await pg.wait_for_timeout(300)
        s = await st(pg)
        cur = [pp for pp in s['periods'] if pp['end'] is None]
        check(len(cur) == 1 and cur[0]['name'] == 'December' and len(cur[0]['items']) == 35, 'reopen makes December current again')

        print('11. insights')
        await tab(pg, 'insights')
        await shot(pg, 'f1_insights_year')
        await pg.click('[data-act="imonth"][data-i="10"]')
        await pg.wait_for_timeout(200)
        check('November 2026' in await pg.inner_text('.pager'), 'tap a month bar opens that month')
        await shot(pg, 'f2_insights_month')
        await pg.click('[data-act="imonthStep"][data-d="-1"]')
        check('October 2026' in await pg.inner_text('.pager'), 'month arrows')
        await pg.click('[data-act="imode"][data-m="period"]')
        await shot(pg, 'f3_insights_period')
        await pg.click('[data-act="imode"][data-m="year"]')
        await pg.click('[data-act="pdfYear"]')
        name, data = await wait_pdf(pg)
        n, text = pdf_info(data, 'r_year.pdf')
        check(n >= 1 and 'review' in text and 'Periods' in text, f'year PDF ({name})')
        await pg.click('[data-act="close"]')
        await wait_sheet_gone(pg)

        print('12. backup, erase, restore')
        await tab(pg, 'settings')
        await pg.click('[data-act="goBackup"]')
        await pg.wait_for_selector('[data-act="backup"]')
        await shot(pg, 'g1_backup')
        await pg.click('[data-act="backup"]')
        await pg.wait_for_function("window.__shared.length > 0")
        s = await shared(pg)
        bk = json.loads(base64.b64decode(s[0]['b64']).decode('utf-8'))
        check(bk['format'] == 3 and bk['app'] == 'My Spending' and len(bk['data']['periods']) == 8, f'backup file ({s[0]["name"]})')
        open(HERE + '/files/backup-v2.json', 'w').write(json.dumps(bk))
        await tab(pg, 'settings')
        await pg.click('[data-act="erase"]')
        await pg.click('[data-act="confirmOk"]')
        await pg.wait_for_selector('.ob')
        check(len((await st(pg))['periods']) == 0, 'erase all data -> first-run screen')
        await pick_file(pg, '[data-act="obRestore"]', HERE + '/files/backup-v2.json')
        await pg.wait_for_selector('.sheet.shown [data-act="restoreOk"]')
        await pg.click('.sheet.shown [data-act="restoreOk"]')
        await pg.wait_for_selector('.mc')
        s = await st(pg)
        check(len(s['periods']) == 8 and sum(len(pp['items']) for pp in s['periods']) == sum(len(pp['items']) for pp in bk['data']['periods']), 'restore from file brings everything back')
        # a 1.0 backup file
        v1 = await pg.evaluate("window.__seedV1()")
        open(HERE + '/files/backup-v1.json', 'w').write(json.dumps({'app': 'My Spending', 'format': 1, 'version': '1.0.0', 'exportedAt': '2026-12-12T08:00:00Z', 'data': v1}))
        await tab(pg, 'settings')
        await pg.click('[data-act="goBackup"]')
        await pick_file(pg, '[data-act="restore"]', HERE + '/files/backup-v1.json')
        await pg.wait_for_selector('.sheet.shown [data-act="restoreOk"]')
        check('Replace my data' in await pg.inner_text('.sheet.shown [data-act="restoreOk"]'), 'restore over existing data asks to replace')
        await pg.click('.sheet.shown [data-act="restoreOk"]')
        await pg.wait_for_timeout(400)
        s = await st(pg)
        check(s['v'] == 2 and len(s['periods']) == 3 and len(s['categories']) == 12 and s['settings']['mainCurrency'] == 'EGP', 'version 1.0 backup restores into 2.0')

        print('13. 1.0 data upgrade on first open')
        await pg.evaluate("localStorage.setItem('myspending.data.v1', JSON.stringify(window.__seedV1()))")
        await pg.reload()
        await pg.wait_for_selector('.mc')
        s = await st(pg)
        check(s['v'] == 2 and len(s['periods'][-1]['items']) == 35 and '9,436.50' in await pg.inner_text('.mc'), '1.0 data is read and shown (9,436.50)')

        print('14. import CSV')
        await tab(pg, 'settings')
        await pg.click('[data-act="importer"]')
        await pg.wait_for_selector('[data-act="importPick"]')
        await shot(pg, 'h1_import')
        await pick_file(pg, '[data-act="importPick"]', HERE + '/files/old-app-arabic.csv')
        await pg.wait_for_selector('[data-act="importGo"]', timeout=10000)
        t = await pg.inner_text('#view')
        check('42 expenses' in t and 'بقالة' in t and 'Gym' in t, 'Arabic CSV: 42 expenses and its categories found')
        check('Day/Month' in t, 'day/month dates detected')
        await shot(pg, 'h2_preview')
        await shot(pg, 'h2_preview_full', full=True)
        await pg.click('[data-act="importMode"][data-v="monthly"]')
        await pg.click('[data-act="importGo"]')
        await pg.wait_for_timeout(500)
        s = await st(pg)
        names = [c['name'] for c in s['categories']]
        imp = [i for pp in s['periods'] for i in pp['items'] if i.get('imp')]
        check(all(n in names for n in ['بقالة', 'مطاعم', 'Gym', 'صيدلية']) and 'Fuel' in names and names.count('Fuel') == 1, 'categories created with the same names (Fuel matched the existing one)')
        check(len(imp) == 42, f'42 entries imported ({len(imp)})')
        aug = [pp for pp in s['periods'] if pp.get('imp') and time.gmtime(pp['start'] / 1000).tm_mon in (7, 8)]
        check(len([pp for pp in s['periods'] if pp.get('imp')]) == 2, 'monthly periods created for Aug and Sep (Oct entries went into the existing October period)')
        await pick_file(pg, '[data-act="importPick"]', HERE + '/files/old-app-arabic.csv')
        await pg.wait_for_selector('[data-act="importGo"]', timeout=10000)
        t = await pg.inner_text('#view')
        check('Nothing new to import' in t and re.search(r'Already in the app \(skipped\)\s*42', t) is not None, 'importing the same file again skips duplicates')
        await pg.click('[data-act="back"]')
        await pg.wait_for_selector('[data-act="importUndo"]')
        await pg.click('[data-act="importUndo"]')
        await pg.click('[data-act="confirmOk"]')
        await pg.wait_for_timeout(400)
        s = await st(pg)
        check(not any(i.get('imp') for pp in s['periods'] for i in pp['items']) and 'Gym' not in [c['name'] for c in s['categories']], 'undo import removes entries, periods and new categories')
        await pick_file(pg, '[data-act="importPick"]', HERE + '/files/bank-export.csv')
        await pg.wait_for_selector('[data-act="importGo"]', timeout=10000)
        t = await pg.inner_text('#view')
        check('Month/Day' in t and '4 expenses' in t and 'income' in t.lower(), f'bank CSV: month/day, 4 expenses, income skipped')
        await pg.click('[data-act="importGo"]')
        await pg.wait_for_timeout(400)
        s = await st(pg)
        imp = [i for pp in s['periods'] for i in pp['items'] if i.get('imp')]
        usd = [i for i in imp if i.get('oc') == 'USD']
        check(len(imp) == 4 and len(usd) == 1 and usd[0]['oa'] == 15000, 'bank CSV imported, USD row kept its currency')
        check(any(i['amt'] == 125075 for i in imp), '1,250.75 read correctly')

        print('15. import PDF')
        await pick_file(pg, '[data-act="importPick"]', HERE + '/files/old-app-report.pdf')
        await pg.wait_for_selector('[data-act="importGo"]', timeout=30000)
        t = await pg.inner_text('#view')
        check('8 expenses' in t and 'Pets' in t, f'PDF table read: 8 expenses, new category Pets')
        await pg.click('[data-act="importGo"]')
        await pg.wait_for_timeout(400)
        s = await st(pg)
        jun = [i for pp in s['periods'] for i in pp['items'] if i.get('imp') and time.localtime(i['ts'] / 1000).tm_mon == 6]
        check(len(jun) == 8 and sum(i['amt'] for i in jun) == 354150, f'PDF import total 3,541.50 ({sum(i["amt"] for i in jun)})')

        print('16. GitHub backup')
        gh.reset()
        await tab(pg, 'settings')
        await pg.click('[data-act="github"]')
        await pg.wait_for_selector('#ghTok')
        await shot(pg, 'g2_github_setup')
        await pg.fill('#ghTok', 'github_pat_WRONG')
        await pg.click('[data-act="ghConnect"]')
        await pg.wait_for_selector('.sheet .sh-head h2:has-text("The token didn’t work")')
        await pg.click('.sheet [data-act="close"]')
        await wait_sheet_gone(pg)
        gh.reset(private=False)
        await pg.fill('#ghTok', 'github_pat_TEST123')
        await pg.click('[data-act="ghConnect"]')
        await pg.wait_for_selector('.sheet .sh-head h2:has-text("public")')
        check(await pg.evaluate("localStorage.getItem('myspending.github.token')") is None, 'public repository refused, token not kept')
        await pg.click('.sheet [data-act="close"]')
        await wait_sheet_gone(pg)
        gh.reset(private=True)
        await pg.click('[data-act="ghConnect"]')
        await pg.wait_for_selector('#toast.show')
        check(await pg.evaluate("localStorage.getItem('myspending.github.token')") == 'github_pat_TEST123', 'token kept on the phone')
        check(gh.content is not None and 'github_pat' not in gh.content and json.loads(gh.content)['format'] == 3, 'first backup saved to GitHub, without the token')
        n_put = len([x for x in gh.log if x[0] == 'PUT'])
        await tab(pg, 'home')
        await add_expense(pg, '77', 'coffee', 'Auto save test')
        await pg.wait_for_timeout(5200)
        puts = len([x for x in gh.log if x[0] == 'PUT'])
        check(puts == n_put + 1 and 'Auto save test' in gh.content, 'saved to GitHub automatically after a change')
        await tab(pg, 'settings')
        await pg.click('[data-act="goBackup"]')
        await shot(pg, 'g3_backup_connected')
        await pg.click('[data-act="ghRestore"]')
        await pg.wait_for_selector('.sheet.shown [data-act="restoreOk"]')
        check('data with GitHub’s?' in await pg.inner_text('.sheet.shown'), 'restore from GitHub asks first')
        await pg.click('.sheet.shown [data-act="restoreOk"]')
        await pg.wait_for_timeout(400)
        check(await pg.evaluate("localStorage.getItem('myspending.github.token')") == 'github_pat_TEST123', 'still connected after restore')
        await tab(pg, 'settings')
        await pg.click('[data-act="goBackup"]')
        await pg.click('[data-act="ghDisconnect"]')
        await pg.click('[data-act="confirmOk"]')
        await pg.wait_for_timeout(200)
        check(await pg.evaluate("localStorage.getItem('myspending.github.token')") is None, 'disconnect removes the token')
        # existing backup on GitHub: asks before replacing
        await tab(pg, 'settings')
        await pg.click('[data-act="github"]')
        await pg.fill('#ghTok', 'github_pat_TEST123')
        before_content = gh.content
        await pg.click('[data-act="ghConnect"]')
        await pg.wait_for_selector('[data-act="ghUseRemote"]')
        check(gh.content == before_content, 'existing GitHub backup not overwritten without asking')
        await shot(pg, 'g4_github_choice')
        await pg.click('.sheet [data-act="close"]')
        await wait_sheet_gone(pg)
        check(await pg.evaluate("localStorage.getItem('myspending.github.token')") is None, 'cancel leaves GitHub disconnected')

        print('17. offline')
        await pg.goto(URL)
        await pg.wait_for_selector('.mc')
        ctrl = await pg.evaluate("navigator.serviceWorker.ready.then(() => !!navigator.serviceWorker.controller)")
        if not ctrl:
            await pg.reload()
            await pg.wait_for_selector('.mc')
        await ctx.set_offline(True)
        await pg.reload()
        await pg.wait_for_selector('.mc', timeout=8000)
        check(True, 'app opens offline')
        await tab(pg, 'home')
        await pg.click('.rb[data-act="pdf"]')
        name, data = await wait_pdf(pg)
        check(len(data) > 5000, 'PDF export works offline')
        await pg.click('[data-act="close"]')
        await ctx.set_offline(False)

        # install screen in Safari (not added to the Home Screen)
        print('18. install screen')
        ctx2 = await new_ctx(b, standalone=False)
        p2 = await ctx2.new_page()
        watch(p2, 'install')
        await p2.goto(URL)
        await p2.wait_for_selector('.inst')
        await p2.screenshot(path=f'{OUT}/i1_install.png')
        check('Add to Home Screen' in await p2.inner_text('.inst'), 'Safari shows the Add to Home Screen steps')
        await p2.click('[data-act="browserOk"]')
        await p2.wait_for_selector('.ob')
        check(True, 'Use it in Safari anyway works')
        await ctx2.close()

        await b.close()
    print()
    print('console errors:', errors if errors else 'none')
    print('FAILED:' if fails else 'ALL PASSED', len(fails))
    for f in fails:
        print(' -', f)


asyncio.run(main())
