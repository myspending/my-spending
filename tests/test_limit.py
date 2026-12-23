"""2.6: My Card Limit. The bank's rules against a second calculation, the countdown with a clock that is moved by hand, and every
button with taps, like a person would (invented names and numbers only)."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, base64, datetime as dt, json, random, sys, time
from zoneinfo import ZoneInfo
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
FX = {"parallel": {"buy": 1680, "sell": 1685, "publishedAt": "2026-12-17T20:11:36.000Z"}, "official": {"cbi": 1310}}
TZ = ZoneInfo('Africa/Cairo')
SEC, MIN, HR, DAYMS = 1000, 60000, 3600000, 86400000
USUAL = 115048          # 4,000 EGP at 54.238 EGP and 1,560 IQD for 1 USD
ms = lambda *a: int(dt.datetime(*a, tzinfo=TZ).timestamp() * 1000)
local = lambda t: dt.datetime.fromtimestamp(t / 1000, TZ)
async def lim(pg): return (await st(pg))['lim']
async def view(pg, sel='#view'):      # the text on the screen; a number and its unit are separate pieces without a space between them
    return await pg.evaluate("s => { const w = document.createTreeWalker(document.querySelector(s), 4), o = []; while (w.nextNode()) if (w.currentNode.data.trim()) o.push(w.currentNode.data.trim()); return o.join(' ').replace(/\\s+/g, ' ').replace(/ ([.,])/g, '$1'); }", sel)
async def toast(pg): return await pg.inner_text('#toast')

# ---------- the rules, calculated a second time in another way: try every moment at which something could change ----------
def week0(t, day):          # local midnight of the day the week started (day: 0 = Sunday)
    d = local(t).date(); d -= dt.timedelta(days=((d.weekday() + 1) % 7 - day) % 7); return ms(d.year, d.month, d.day)
def month0(t, n=0):
    d = local(t); y, m = divmod(d.year * 12 + d.month - 1 + n, 12); return ms(y, m + 1, 1)
def allowed(t, outs, R, need, pre):
    for n, h in R['n']:
        if sum(1 for ts, _ in outs if t - ts < h * HR) >= n: return False
    if R['week']:
        a = t - 7 * DAYMS + 1 if R['wk'] == 'roll' else week0(t, R['wk'])
        if sum(q for ts, q in outs if ts >= a) + need > R['week']: return False
    if R['month']:
        a = t - 30 * DAYMS + 1 if R['mo'] == 'roll' else month0(t)
        if sum(q for ts, q in outs + ([pre] if pre else []) if ts >= a) + need > R['month']: return False
    return True
def first_free(now, outs, R, need, pre):
    steps = {now, month0(now, 1), month0(now, 2)}
    if R['wk'] != 'roll':
        d = local(week0(now, R['wk'])).date() + dt.timedelta(days=7); steps.add(ms(d.year, d.month, d.day))
    for ts, _ in outs + ([pre] if pre else []): steps |= {ts + h * HR for _, h in R['n']} | {ts + 7 * DAYMS, ts + 30 * DAYMS}
    return next((t for t in sorted(steps) if t >= now and allowed(t, outs, R, need, pre)), None)
def expected(now, outs, R, need, pre):
    free = first_free(now, outs, R, need, pre)
    if free != now: return [free, 0, None]
    can, sim = 0, list(outs)
    while can < 20 and allowed(now, sim, R, need, pre): sim.append((now, need)); can += 1
    return [0, can, first_free(now, sim, R, need, pre) if can < 20 else 0]
def cases(n):
    r = random.Random(26); out = []
    for k in range(n):
        now = ms(2026, 1, 1) + r.randrange(700 * DAYMS)
        if k % 9 == 0: now = month0(now, 1) - r.randrange(3 * HR)          # the last hours of a month
        R = {'n': [[2, 4], [3, 12], [5, 24], [7, 72]], 'week': 500000, 'month': 2000000, 'wk': 'roll', 'mo': 'cal', 'amt': 400000, 'cur': 'EGP', 'f': 1}
        if r.random() < .6:
            hs = sorted(r.sample([1, 2, 4, 6, 12, 24, 36, 48, 72, 168, 720], r.randrange(0, 5)))
            R.update(n=[[r.randrange(1, 9), h] for h in hs], week=r.choice([0, 115048, 300000, 500000, 900000]), month=r.choice([0, 400000, 1000000, 2000000]), wk=r.choice(['roll', 0, 1, 2, 3, 4, 5, 6]), mo=r.choice(['cal', 'roll']))
        t, outs = now - r.randrange(5 * HR), []
        for _ in range(r.randrange(0, 13)):
            outs.append((t, r.choice([USUAL, USUAL, USUAL, 57524, 200000]))); t -= r.choice([r.randrange(30 * MIN), r.randrange(6 * HR), r.randrange(4 * DAYMS), 4 * HR, DAYMS, 7 * DAYMS])
        pre = (now - r.randrange(40 * DAYMS), r.choice([115048, 700000, 1900000])) if r.random() < .3 else None
        out.append((now, outs, R, pre))
    return out

async def phone(b, label, rates=True, clock=None, ctx=None):
    ctx = ctx or await new_ctx(b)
    if rates:
        async def fx(route): await route.fulfill(status=200, content_type='application/json', body=json.dumps(FX), headers={'access-control-allow-origin': '*'})
        await ctx.route('https://iraqsm.com/**', fx)
    else:
        for u in ('https://iraqsm.com/**', 'https://cdn.jsdelivr.net/**', 'https://latest.currency-api.pages.dev/**'): await ctx.route(u, lambda r: r.abort())
    pg = await ctx.new_page(); watch(pg, label)
    if clock: await pg.clock.install(time=clock / 1000)
    await pg.goto(URL); await pg.wait_for_selector('.ob')
    return ctx, pg
async def start(pg, deck='limit', **settings):
    await pg.evaluate("a => { const s = window.__seed2({ months: 1 }); s.settings = Object.assign(s.settings || {}, { intro: 'off' }, a); window.__ms.state = s; }", settings)
    await pg.reload(); await pg.wait_for_selector('#tabbar .tab')
    await pg.evaluate(f"(() => {{ window.__ms.ui.deck = '{deck}'; window.__ms.render(); }})()")
async def rated(pg): await pg.wait_for_function("window.__ms.state.settings.rates && window.__ms.state.settings.iqd")
async def gone(pg): await wait_sheet_gone(pg)
async def add_card(pg, name, pre=''):
    await pg.click('header [data-act="limAdd"]'); await pg.wait_for_selector('#lmName'); await pg.fill('#lmName', name)
    if pre: await pg.fill('#lmPre', pre)
    await pg.click('[data-act="limSaveCard"]'); await gone(pg)
async def set_outs(pg, outs, **card):
    """outs: [(card id, hours ago)]"""
    await pg.evaluate("""([outs, card]) => { const m = window.__ms, s = m.state, now = Date.now(); Object.assign(s.lim.cards[0], card);
      s.lim.outs = outs.map(([k, h], i) => ({ id: 'z' + i, k, amt: 400000, cur: 'EGP', iqd: 115048, ts: now - h * 3600e3, c: now - h * 3600e3 })); m.persistNow(); }""", [outs, card])

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')

        print('1. The rules: 4,000 random cases against a second calculation')
        ctx, pg = await phone(b, 'rules'); await start(pg); await rated(pg)
        n, bad = 4000, []
        cs = cases(n)
        for i in range(0, n, 500):
            got = await pg.evaluate("""list => list.map(([now, outs, R, pre]) => { const m = window.__ms, k = { id: 'k', name: 'K', col: 1, c: 1 }; if (pre) k.pre = { ts: pre[0], iqd: pre[1] };
              m.state.lim = { cards: [k], outs: outs.map(([ts, iqd], i) => ({ id: 'w' + i, k: 'k', amt: 400000, cur: 'EGP', iqd, ts, c: ts })), rules: R }; const x = m.limState(k, now); return [x.free === Infinity ? null : x.free, x.can, x.can ? (x.next === Infinity ? null : x.next) : null, x.need]; })""", [list(c) for c in cs[i:i + 500]])
            for c, g in zip(cs[i:i + 500], got):
                e = expected(c[0], c[1], c[2], USUAL, c[3])
                if g[:3] != e or g[3] != USUAL: bad.append((str(local(c[0])), c[1], c[2], c[3], 'app', g, 'expected', e))
        for x in bad[:3]: print('      ', x)
        waits = sum(1 for c in cs if first_free(c[0], c[1], c[2], USUAL, c[3]) != c[0])
        check(not bad, f'{n:,} cases, {waits:,} of them have to wait: the same time to wait, the same number possible now' + (f' -> {len(bad)} different' if bad else ''))
        await ctx.close()

        print('2. A new card, step by step (the clock is moved by hand)')
        T0 = ms(2026, 12, 23, 21, 30)
        ctx, pg = await phone(b, 'steps', clock=T0); await start(pg, deck='spend'); await rated(pg)
        check(await pg.locator('.pk').count() == 3 and 'None yet' in await pg.inner_text('.pk[data-v="limit"]'), 'three cards behind My Spending; My Card Limit says: none yet')
        await pg.click('.pk[data-v="limit"]', position={'x': 80, 'y': 14}); await pg.wait_for_timeout(700)
        v = await view(pg)
        check(await pg.inner_text('#view h1') == 'Card limit' and 'Add your bank cards' in v and '2 withdrawals' in v and '500,000 IQD' in v and '2,000,000 IQD' in v, 'it opens, asks for a card and shows the bank’s limits')
        await pg.click('.tb-add'); await pg.wait_for_selector('#lmName'); check('New card' in await pg.inner_text('.snav-t'), 'with no card yet, + asks for a card'); await pg.click('.snav-l'); await gone(pg)
        await pg.click('.don-st [data-act="limAdd"]'); await pg.wait_for_selector('#lmName')
        await pg.click('[data-act="limSaveCard"]'); check('Write a name first' in await toast(pg), 'a card needs a name')
        for num in ('5123 4567 8901 2345', '٥١٢٣٤٥٦٧٨٩٠١٢٣٤٥'):
            await pg.fill('#lmName', num); await pg.click('[data-act="limSaveCard"]'); check('not the card number' in await toast(pg) and not (await lim(pg))['cards'], f'a card number is refused ({num[:4]}…)')
        await pg.fill('#lmName', 'Sara'); await pg.click('.dots .dot[data-i="4"]'); await pg.click('[data-act="limSaveCard"]'); await gone(pg)
        L = await lim(pg); k = L['cards'][0]
        check(len(L['cards']) == 1 and k['name'] == 'Sara' and k['col'] == 4 and 'pre' not in k and not L['outs'] and k['u'], f'the card is saved ({k})')
        v = await view(pg); check('Ready now 1 of 1 card' in v and 'Ready ×2' in v and '0 withdrawals' in v and '2,000,000 IQD left' in v, 'it is ready, for 2 withdrawals, with 2,000,000 left')
        await pg.click('header [data-act="limAdd"]'); await pg.fill('#lmName', 'SARA'); await pg.click('[data-act="limSaveCard"]'); check('already exists' in await toast(pg), 'the same name twice is refused'); await pg.click('.snav-l'); await gone(pg)

        await pg.click('.lm-c'); await pg.wait_for_selector('.lm-big'); v = await view(pg)
        check('You can withdraw 4,000 EGP twice now' in v and 'wait until tomorrow, 1:3' in v and 'Ready 2 withdrawals' in v, f'its page: twice now, then wait 4 hours ({v[60:190]})')
        await pg.evaluate("(() => { const b = document.querySelector('[data-act=\"limQuick\"]'); b.click(); document.querySelector('[data-act=\"limQuick\"]').click(); })()"); await pg.wait_for_timeout(150)
        L = await lim(pg); w = L['outs'][0]
        check(len(L['outs']) == 1 and w['amt'] == 400000 and w['cur'] == 'EGP' and w['iqd'] == USUAL and w['k'] == k['id'] and T0 <= w['ts'] <= T0 + 120 * SEC and w['u'], f'one tap saves 4,000 EGP now; a double tap is still one ({w["iqd"]:,} IQD)')
        check('Saved · Sara, 4,000 EGP' in await toast(pg) and 'Undo' in await toast(pg), 'it says so, with Undo')
        v = await view(pg); check('4,000 EGP once now' in v and '1 of 2' in v and '1 time · 4,000 EGP' in v and '1,884,952' in v and '3 more of 4,000 EGP' in v, 'one more now; the limits and what is left follow')
        await pg.clock.fast_forward(7 * 60 * 1000); await pg.click('[data-act="limQuick"]'); await pg.wait_for_timeout(150)
        first, second = sorted(o['ts'] for o in (await lim(pg))['outs'])
        v = await view(pg); left = await pg.inner_text('.lm-rt b')
        check(left.startswith('3:5') and 'to go' in v and '2 withdrawals in 4 hours is the limit' in v and 'Next withdrawal: tomorrow, 1:3' in v and await pg.locator('[data-act="limQuick"]').count() == 0 and 'I withdrew anyway' in v, f'after two: wait, 4 hours after the first one ({left})')
        a = await pg.inner_text('.lm-rt b'); await pg.clock.run_for(5000); c = await pg.inner_text('.lm-rt b')
        sec = lambda s: sum(int(x) * m for x, m in zip(s.split(':'), (3600, 60, 1)))
        check(4 <= sec(a) - sec(c) <= 7, f'the countdown runs ({a} → {c})')
        arc = await pg.evaluate("parseFloat(document.querySelector('[data-lr]').getAttribute('stroke-dasharray'))"); check(1 < arc < 3, f'the ring starts empty ({arc})')
        now = await pg.evaluate('Date.now()'); await pg.clock.fast_forward(first + 4 * HR - now - 20 * SEC); await pg.clock.run_for(1500); s1 = await pg.inner_text('.lm-rt b'); full = await pg.evaluate("parseFloat(document.querySelector('[data-lr]').getAttribute('stroke-dasharray'))")
        await pg.clock.run_for(22000); v = await view(pg); free = await pg.evaluate('Date.now()')
        check(s1.startswith('0:00:1') and full > 340 and 'Ready' in v and '4,000 EGP once now' in v and free >= first + 4 * HR, f'at the end the ring is full and it becomes Ready by itself ({s1} → Ready)')
        await pg.click('[data-act="limQuick"]'); await pg.wait_for_timeout(150); v = await view(pg)
        check('3 withdrawals in 12 hours is the limit' in v and await pg.inner_text('.lm-rt b') and '3 of 3' in v and '2 of 2' in v, 'the third one: now the 12 hour limit decides')
        await pg.click('#toast [data-act="toastAction"]'); await pg.wait_for_timeout(200); check(len((await lim(pg))['outs']) == 2 and 'Undone' in await toast(pg), 'Undo takes it back')

        print('3. Another amount, time, card, and the number from the bank')
        await pg.click('.nb-back'); await add_card(pg, 'Omar'); omar = (await lim(pg))['cards'][1]['id']; sara = k['id']
        await pg.click('.tb-add'); await pg.wait_for_selector('#lmAmt')
        check(await pg.locator('#lmSave').is_disabled() and await pg.input_value('#lmAmt') == '4,000' and await pg.locator('#lmCards .chp').count() == 2, '+ on Home asks which card, with 4,000 EGP filled in')
        await pg.click(f'#lmCards [data-id="{omar}"]'); await pg.click('#lmCur [data-c="USD"]'); await pg.fill('#lmAmt', '100'); check('156,000 IQD' in await pg.inner_text('#lmFx'), '100 USD is 156,000 IQD at the Iraqi card rate')
        nowl = local(await pg.evaluate('Date.now()')); fut = (nowl + dt.timedelta(hours=2)).strftime('%Y-%m-%dT%H:%M'); past = nowl - dt.timedelta(days=1, hours=3)
        await pg.fill('#lmWhen', fut); await pg.click('#lmSave'); await pg.wait_for_timeout(100); check('still to come' in await toast(pg) and len((await lim(pg))['outs']) == 2, 'a time that is still to come is refused')
        await pg.fill('#lmWhen', past.strftime('%Y-%m-%dT%H:%M')); await pg.click('#lmSave'); await gone(pg)
        w = next(o for o in (await lim(pg))['outs'] if o['k'] == omar); check(w['cur'] == 'USD' and w['amt'] == 10000 and w['iqd'] == 156000 and w['ts'] == ms(past.year, past.month, past.day, past.hour, past.minute), 'saved with its own currency and time')
        await pg.click(f'.lm-c[data-id="{sara}"]'); await pg.wait_for_selector('.lm-big'); await pg.click('[data-act="limOut"] >> nth=0'); await pg.wait_for_selector('#lmIqd')
        check(await pg.input_value('#lmIqd') == '' and await pg.get_attribute('#lmIqd', 'placeholder') == '115,048', 'an estimate shows in grey')
        await pg.fill('#lmIqd', '11623'); check('Is this number right?' in await pg.inner_text('#lmIqdN'), 'a number far from the estimate is questioned')
        await pg.fill('#lmIqd', '116,230'); t = await pg.inner_text('#lmIqdN'); await pg.click('#lmSave'); await gone(pg)
        L = await lim(pg); w = next(o for o in L['outs'] if o.get('x')); check('right?' not in t and w['iqd'] == 116230 and w['ts'] == second and abs(L['rules']['f'] - 116230 / USUAL) < 1e-4, f'the bank’s number is kept, its exact time too, and the next estimates follow it (×{L["rules"]["f"]})')
        v = await view(pg); check('116,230 IQD' in v and '≈ 116,230 IQD' not in v and '≈ 115,048 IQD' in v, 'it shows without ≈, the other one stays as it was')
        check(abs(await pg.evaluate("window.__ms.limEst(400000, 'EGP')") - 116230) <= 6 and await pg.evaluate("window.__ms.limEst(400000, 'IQD')") == 4000, 'a new 4,000 EGP is now about 116,230 IQD; dinars stay dinars')
        await pg.click('[data-act="limOut"] >> nth=0'); await pg.wait_for_selector('#lmIqd'); await pg.fill('#lmIqd', ''); await pg.click('#lmSave'); await gone(pg)
        L = await lim(pg); check(not any(o.get('x') for o in L['outs']) and L['rules']['f'] == 1 and all(o['iqd'] == USUAL for o in L['outs'] if o['k'] == sara), 'emptied: an estimate again')
        await pg.click('[data-act="limOut"] >> nth=0'); await pg.wait_for_selector('#lmCards'); await pg.click(f'#lmCards [data-id="{omar}"]'); await pg.click('#lmSave'); await gone(pg)
        L = await lim(pg); check(sum(o['k'] == omar for o in L['outs']) == 2 and sum(o['k'] == sara for o in L['outs']) == 1, 'a withdrawal saved on the wrong card moves to the right one')
        await pg.click('#toast [data-act="toastAction"]'); await pg.wait_for_timeout(200); await pg.click('[data-act="limOut"] >> nth=0'); await pg.wait_for_selector('#lmAmt'); await pg.click('[data-act="limDelOut"]'); await gone(pg)
        n1 = len((await lim(pg))['outs']); check(n1 == 2 and 'Deleted · Sara, 4,000 EGP' in await toast(pg), 'one is deleted'); await pg.click('#toast [data-act="toastAction"]'); await pg.wait_for_timeout(200); check(len((await lim(pg))['outs']) == 3, 'Undo brings it back')
        await pg.click('[data-act="limNew"]'); await pg.wait_for_selector('#lmAmt'); await pg.fill('#lmAmt', ''); check(await pg.locator('#lmSave').is_disabled(), 'no amount, nothing to save'); await pg.fill('#lmAmt', '٢٠٠٠'); check('57,524 IQD' in await pg.inner_text('#lmFx'), 'Arabic digits work too'); await pg.click('.snav-l'); await gone(pg)

        print('4. The weekly and the monthly limit')
        await pg.click('.nb-back'); await set_outs(pg, [[sara, 30], [sara, 31], [sara, 80], [sara, 100]]); await pg.wait_for_timeout(150)
        check('2d 20h' in await pg.inner_text(f'.lm-c[data-id="{sara}"]'), 'four in a week: 7 days after the oldest one')
        await pg.click(f'.lm-c[data-id="{sara}"]'); await pg.wait_for_selector('.lm-big'); v = await view(pg)
        check('500,000 IQD in 7 days is the limit' in v and 'Now only about 1,300 EGP more' in v and '39,808 IQD left' in v, 'it says why, and what still fits')
        await pg.click('.nb-back'); await set_outs(pg, [], pre={'ts': await pg.evaluate('Date.now()'), 'iqd': 1950000}); await pg.wait_for_timeout(150)
        await pg.click(f'.lm-c[data-id="{sara}"]'); await pg.wait_for_selector('.lm-big'); v = await view(pg)
        check('2,000,000 IQD a month is the limit' in v and 'Next withdrawal: Fri, Jan 1 ' in v and '50,000 IQD' in v and 'Before the app' in v and '1,700 EGP more' in v, 'the month is used up: free on the 1st')
        await pg.click('.nb [data-act="limEdit"]'); await pg.wait_for_selector('#lmPre'); check(await pg.input_value('#lmPre') == '1,950,000', 'what was withdrawn before can be corrected'); await pg.click('.snav-l'); await gone(pg)
        now = await pg.evaluate('Date.now()'); await pg.clock.fast_forward(ms(2027, 1, 1) - now - 5000); await pg.clock.run_for(12000); v = await view(pg)
        check('Ready' in v and '2,000,000' in v and 'Before the app' not in v and local(await pg.evaluate('Date.now()')).year == 2027, 'on January 1 at midnight it is ready again, by itself, with the full 2,000,000')

        print('5. Bank limits')
        await pg.click('[data-act="limits"]'); await pg.wait_for_selector('.st2'); R0 = (await lim(pg))['rules']
        check(R0['n'] == [[2, 4], [3, 12], [5, 24], [7, 72]] and R0['week'] == 500000 and R0['month'] == 2000000 and await pg.locator('[data-act="limReset"]').count() == 0, 'they start as in the bank’s message')
        await pg.click('[data-act="limStep"][data-h="4"][data-d="1"]'); await pg.click('[data-act="limStep"][data-h="4"][data-d="1"]'); check((await lim(pg))['rules']['n'][0] == [4, 4], '+ allows more')
        for _ in range(3): await pg.click('[data-act="limStep"][data-h="12"][data-d="-1"]')
        await pg.wait_for_selector('.sheet.shown [data-act="confirmOk"]'); check((await lim(pg))['rules']['n'][1] == [1, 12], 'below 1 it asks first'); await pg.click('[data-act="confirmOk"]'); await gone(pg); check([x[1] for x in (await lim(pg))['rules']['n']] == [4, 24, 72], 'and removes the limit')
        await pg.click('[data-act="limAddRule"]'); await pg.wait_for_selector('#lmRn'); await pg.click('[data-act="limRuleOk"]'); check('how many withdrawals' in await toast(pg), 'an empty limit is refused')
        await pg.fill('#lmRn', '10'); await pg.fill('#lmRd', '7'); await pg.click('[data-act="limRuleOk"]'); await gone(pg); check([10, 168] in (await lim(pg))['rules']['n'] and 'In 7 days' in await view(pg), '10 withdrawals in 7 days is added')
        await pg.click('[data-act="limMoney"][data-v="week"]'); await pg.wait_for_selector('#lmMax'); await pg.fill('#lmMax', ''); await pg.click('[data-act="limMoneyOk"]'); await gone(pg); v = await view(pg); check((await lim(pg))['rules']['week'] == 0 and 'No limit' in v and 'A week is' not in v, 'no weekly limit')
        await pg.click('[data-act="limMoney"][data-v="week"]'); await pg.wait_for_selector('#lmMax'); await pg.fill('#lmMax', '750,000'); await pg.click('[data-act="limMoneyOk"]'); await gone(pg)
        await pg.click('[data-act="limWk"]'); await pg.click('.sheet [data-act="limWkOk"][data-v="6"]'); await gone(pg); await pg.click('[data-act="limMo"]'); await pg.click('.sheet [data-act="limMoOk"][data-v="roll"]'); await gone(pg)
        await pg.click('[data-act="limUsual"]'); await pg.wait_for_selector('#lmUs'); await pg.fill('#lmUs', '3000'); await pg.click('[data-act="limUsualOk"]'); await gone(pg)
        R = (await lim(pg))['rules']; v = await view(pg); check(R['week'] == 750000 and R['wk'] == 6 and R['mo'] == 'roll' and R['amt'] == 300000 and 'From Saturday' in v and 'The last 30 days' in v and '3,000 EGP' in v and '86,286 IQD' in v, 'the week, the month and the usual amount change')
        check(await pg.evaluate("window.__ms.syncSig(window.__ms.state).includes('750000')") and R['u'] > 0, 'and they are part of what is synced')
        await pg.click('[data-act="limReset"]'); await pg.wait_for_timeout(150); R = (await lim(pg))['rules']; R.pop('u', None); R0.pop('u', None); check(R == R0, 'one tap brings the first ones back')

        print('6. All cards, colours, settings')
        await pg.click('.nb-back'); await pg.click('.nb-back'); await pg.wait_for_selector('.lmc'); await pg.clock.fast_forward(10 * HR); await set_outs(pg, [[sara, 1], [omar, 2], [omar, 3]], pre=None); await pg.wait_for_timeout(150)
        await pg.click('.lmc'); await pg.wait_for_selector('.sheet.shown'); v = await view(pg, '.sheet.shown'); check('All your cards' in v and 'Withdrawals 3' in v and '12,000 EGP' in v and '345,144' in v and '3,654,856' in v and 'not counted as expenses' in v, f'the card on Home opens all cards together' + ('' if 'Withdrawals 3' in v else ' ' + v))
        await pg.click(f'.sheet [data-act="limOpen"][data-id="{omar}"]'); await pg.wait_for_selector('.lm-big'); check('Omar' in await view(pg), 'and a card from there'); await pg.click('.nb-back')
        spent = await pg.evaluate("window.__ms.stats(window.__ms.state.periods.find(p => p.end == null)).total"); check(spent == 943650, 'withdrawals are not expenses')
        await tab(pg, 'settings'); v = await view(pg); check(await pg.locator('.gl.brand').count() == 4 and 'Bank limits 2 cards' in v and 'Card limit color' in v, 'Settings has My Card Limit')
        await pg.click('[data-act="limColor"]'); await pg.click('.ccc[data-c="gold"]'); await tab(pg, 'home'); check(await pg.locator('.lmc.k-gold.lt-card').count() == 1, 'its colour')
        await pg.click(f'.lm-c[data-id="{omar}"]'); await pg.click('.nb [data-act="limEdit"]'); await pg.wait_for_selector('#lmName'); await pg.fill('#lmName', 'Omar B'); await pg.click('[data-act="limSaveCard"]'); await gone(pg); check('Omar B' in await view(pg), 'a card is renamed')
        await pg.click('.nb [data-act="limEdit"]'); await pg.wait_for_selector('#lmName'); await pg.click('.sheet [data-act="limDelCard"]'); await pg.wait_for_selector('.sheet.shown [data-act="confirmOk"]'); await pg.wait_for_timeout(350); await pg.click('[data-act="confirmOk"]'); await gone(pg)
        L = await lim(pg); check(len(L['cards']) == 1 and all(o['k'] == sara for o in L['outs']) and await pg.locator('.lm-c').count() == 1, 'deleting a card deletes its withdrawals'); await pg.click('#toast [data-act="toastAction"]'); await pg.wait_for_timeout(200); check(len((await lim(pg))['outs']) == 3, 'Undo brings both back')
        before = await lim(pg); await pg.reload(); await pg.wait_for_selector('#tabbar .tab'); check(await lim(pg) == before, 'the same after a restart')
        await ctx.close()

        print('7. Home: swipe, all in use, long names, small and large screens')
        ctx, pg = await phone(b, 'home'); await start(pg, ledgerOpen='swipe'); await rated(pg); await pg.evaluate(open(HERE + '/seed_limit.js').read()); await pg.wait_for_timeout(300)
        order = await pg.evaluate("[...document.querySelectorAll('.lm-n')].map(e => e.innerText)"); check(order == ['Huda', 'Zaid', 'Sara', 'Omar', 'Noor'], f'ready cards first, then the soonest ({order})')
        check('Next: Omar in 2h' in (await pg.inner_text('.lmc')).replace('\n', ' '), 'the card says which one is next')
        await pg.evaluate("(() => { const m = window.__ms, now = Date.now(); m.state.lim.outs = m.state.lim.cards.flatMap((k, i) => [0, 1].map(j => ({ id: 'q' + i + j, k: k.id, amt: 400000, cur: 'EGP', iqd: 115048, ts: now - (i + 1) * 600e3, c: now }))); m.state.lim.cards[4].name = 'عبد الرحمن محمد حسن البغدادي'; m.persistNow(); })()"); await pg.wait_for_timeout(200)
        t = (await pg.inner_text('.lmc')).replace('\n', ' '); check('البغدادي' in t and '3:0' in t or '3:1' in t, 'when none is ready, the card itself counts down to the next one')
        cut = await pg.evaluate("(() => { const b = document.querySelector('.lmc .lg1 .k bdi'), r = b.getBoundingClientRect(), c = document.querySelector('.lmc').getBoundingClientRect(); return [r.right <= c.right, getComputedStyle(b).direction]; })()"); check(cut == [True, 'rtl'], 'a long Arabic name stays inside the card')
        for w, h in ((320, 568), (375, 667), (390, 844), (430, 932), (820, 1180), (1180, 820)):
            await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(120); bad = []
            for look in ('behind', 'swipe'):
                for page in (None, 'limit', 'limits'):
                    await pg.evaluate("([look, page]) => { const m = window.__ms; m.state.settings.ledgerOpen = look; m.ui.stack = []; m.ui.tab = 'home'; m.ui.deck = 'limit'; m.render(); if (page) m.go(page, { id: m.state.lim.cards[4].id }); }", [look, page])
                    r = await pg.evaluate("(() => { const W = innerWidth, o = []; if (document.documentElement.scrollWidth > W) o.push('page ' + document.documentElement.scrollWidth); for (const e of document.querySelectorAll('.lm-c, .lm-c *, .lm-big > span, .lm-rt b, .lm-r > *, .lm-why, .row.set > *, .st2, .lmc .dn-eq > *, .stats > div')) { const r = e.getBoundingClientRect(); if (r.width && !e.classList.contains('holo') && e.closest('.deck') === null && (r.right > W + .5 || r.left < -.5)) o.push(e.className); } for (const e of document.querySelectorAll('.lm-f, .lm-r .q, .lm-bk .v, .lm-rt b, .stats .v')) if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') o.push('cut ' + e.className + ' ' + e.innerText); return o.slice(0, 4); })()")
                    if r: bad.append((look, page, r))
            check(not bad, f'{w}×{h}: nothing is cut or too wide' + (f' {bad[:3]}' if bad else ''))
        await ctx.close()

        print('8. No rates yet')
        ctx, pg = await phone(b, 'offline', rates=False); await start(pg); await pg.evaluate("(() => { const s = window.__ms.state; s.settings.rates = null; s.settings.iqd = null; window.__ms.persistNow(); })()")
        await add_card(pg, 'Zaid'); await pg.click('.lm-c'); await pg.click('[data-act="limQuick"]'); await pg.wait_for_timeout(150); w = (await lim(pg))['outs'][0]; check(w['iqd'] == 0 and 'No rate yet' in await view(pg) and '1 of 2' in await view(pg), 'a withdrawal is saved and counted, its dinars wait')
        await ctx.unroute('https://cdn.jsdelivr.net/**'); await ctx.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(RATES), headers={'access-control-allow-origin': '*'}))
        await pg.evaluate("window.dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_function("window.__ms.state.lim.outs[0].iqd > 0", timeout=8000); await pg.wait_for_timeout(200)
        check((await lim(pg))['outs'][0]['iqd'] == USUAL and '115,048' in await view(pg), 'and they are filled in when the rates arrive'); errors[:] = [e for e in errors if not (e.startswith('offline') and 'Failed to load' in e)]
        await ctx.close()

        print('9. Backup, restore, erase')
        ctx, pg = await phone(b, 'files'); await start(pg); await rated(pg); await pg.evaluate(open(HERE + '/seed_limit.js').read()); L = await lim(pg)
        await tab(pg, 'settings'); await pg.click('[data-act="goBackup"]'); await pg.click('[data-act="backup"]'); await pg.wait_for_function("window.__shared.length > 0"); f = base64.b64decode((await shared(pg))[0]['b64'])
        path = OUT + '/limit-backup.json'; open(path, 'wb').write(f); check(json.loads(f)['data']['lim']['cards'] == L['cards'], 'the backup file has the cards and withdrawals')
        await tab(pg, 'settings'); await pg.click('[data-act="erase"]'); await pg.wait_for_selector('.sheet.shown [data-act="confirmOk"]'); check('bank cards' in await pg.inner_text('.sheet'), 'Erase says that the bank cards go too'); await pg.click('[data-act="confirmOk"]'); await pg.wait_for_selector('.ob'); x = await lim(pg); check(not x['cards'] and not x['outs'], 'and they do')
        await pick_file(pg, '[data-act="obRestore"]', path); await pg.wait_for_selector('.sheet.shown [data-act="restoreOk"]'); v = await view(pg, '.sheet.shown'); check('5 bank cards with 13 withdrawals' in v, 'restoring says what is in the file' + ('' if '5 bank' in v else ' ' + v)); await pg.click('[data-act="restoreOk"]'); await gone(pg); nou = lambda x: {'cards': [{k: v for k, v in c.items() if k != 'u'} for c in x['cards']], 'outs': [{k: v for k, v in c.items() if k != 'u'} for c in x['outs']], 'rules': {k: v for k, v in x['rules'].items() if k != 'u'}}; check(nou(await lim(pg)) == nou(L), 'everything is back'); await ctx.close()

        print('10. Two devices')
        gh.reset(); TOKEN = 'github_pat_TEST123'
        async def join(pg):
            await pg.evaluate("window.__ms.go('github')"); await pg.fill('#ghTok', TOKEN); await pg.click('[data-act="ghConnect"]')
        actx, A = await phone(b, 'A'); await start(A); await rated(A); await A.evaluate("window.__ms.state.settings.gh.auto = false"); await add_card(A, 'Sara'); await A.click('.lm-c'); await A.click('[data-act="limQuick"]'); await join(A); await A.wait_for_function("window.__ms.state.settings.gh.lastAt")
        bctx, B = await phone(b, 'B'); await B.click('.ob [data-act="github"]'); await B.fill('#ghTok', TOKEN); await B.click('[data-act="ghConnect"]'); await B.click('.sheet.shown [data-act="ghUseRemote"]'); await B.wait_for_selector('.mc'); await rated(B)
        la, lb = await lim(A), await lim(B); check(la['cards'] == lb['cards'] and la['outs'] == lb['outs'], 'the second device gets the card and the withdrawal')
        for pg in (A, B): await pg.evaluate("(() => { const m = window.__ms; m.state.settings.gh.auto = false; m.ui.stack = []; m.ui.tab = 'home'; m.ui.deck = 'limit'; m.render(); })()")
        await add_card(A, 'Huda'); await add_card(B, 'Zaid'); await A.wait_for_timeout(1600); await A.click(f'.lm-c[data-id="{la["cards"][0]["id"]}"]'); await A.click('[data-act="limQuick"]'); await A.wait_for_timeout(100)
        await B.click('[data-act="limits"]'); await B.click('[data-act="limStep"][data-h="4"][data-d="1"]')
        for pg in (A, B, A): await pg.evaluate("window.__ms.ghSync()")
        la, lb = await lim(A), await lim(B); check({c['name'] for c in la['cards']} == {'Sara', 'Huda', 'Zaid'} and len(la['outs']) == 2 and la['rules']['n'][0] == [3, 4] and la == lb, 'cards, withdrawals and limits from both, the same on both')
        await A.evaluate("(() => { const m = window.__ms, L = m.state.lim, k = L.cards.find(c => c.name === 'Huda'); L.cards = L.cards.filter(c => c !== k); L.outs.pop(); m.persistNow(); })()")
        for pg in (A, B, A): await pg.evaluate("window.__ms.ghSync()")
        la, lb = await lim(A), await lim(B); check({c['name'] for c in lb['cards']} == {'Sara', 'Zaid'} and len(lb['outs']) == 1 and la == lb, 'what is deleted on one goes on the other')
        # a device that still has version 2.5.1 saves the shared file without this part
        old = json.loads(gh.content); old['data'].pop('lim'); [old['data']['sync']['del'].pop(t, None) for t in 'kw']; gh.content = json.dumps(old); gh.sha = 'old1'
        for pg in (A, B): await pg.evaluate("window.__ms.ghSync()")
        check(await lim(A) == la and await lim(B) == la and json.loads(gh.content)['data']['lim']['cards'] == la['cards'], 'an older version on another device removes nothing'); await actx.close(); await bctx.close()
        await b.close()
    print('FAILS:', fails or 'none', '| page errors:', errors or 0); sys.exit(1 if fails or errors else 0)
asyncio.run(main())
