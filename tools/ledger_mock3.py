# Ledger mockups, round 3: names instead of "owes", no avatars, ledger card colour, USD/IQD value saved with each new expense.
src = open('/home/claude/build2/ledger_mock2.py').read()
exec(src.split("\nasync def main():")[0])
CSS += '''
.bk-n{font-size:16px;font-weight:800;letter-spacing:-.01em}
.bk-n.o{color:var(--orange)}.bk-n.g{color:var(--green)}
.bk-s{font-size:10.5px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.04em;margin-top:1px}
.bk-c>div{text-align:left}
.ex .row-v{color:var(--ink);font-weight:600}
.pb .s b{color:var(--ink)}
.note2{font-size:12.5px;color:var(--mut);text-align:center;padding:10px 24px 0;line-height:1.4}
.sub2{display:block;font-size:12px;color:var(--mut);margin-top:3px}
'''
def col(name, sub, cls, tot, items):
    t = f'<div class="bk-tot">{tot}<small>USD</small></div><div class="bk-cap">Total in USD</div>' if items else ''
    return f'<div><div class="bk-n {cls}">{name}</div><div class="bk-s">{sub}</div>{t}{cur_lines(items)}</div>'
def book(name, other, other_tot, me, me_tot, net=None):
    n = f'<div class="bk-net{net[2]}"><span>{net[0]}</span><span>{net[1]} USD</span></div>' if net else ''
    return (f'<button class="bk"><div class="bk-h"><span class="bk-t">Me &amp; {name}</span><span class="chv">{ic("right", 18, 2.2)}</span></div>'
            f'<div class="bk-c">{col(name, "gets back", "o", other_tot, other)}{col("Me", "get back", "g", me_tot, me)}</div>{n}</button>')
AHMED = ('Ahmed', [('500', 'EGP')], '9', [('1,000', 'EGP'), ('50,000', 'IQD'), ('100', 'USD')], '148', ('Net: you get back', '139', ''))
AYA = ('Aya', [('200', 'USD')], '200', [('750,000', 'IQD')], '446', ('Net: you get back', '246', ''))
KARIM = ('Karim', [], '', [('400,000', 'IQD')], '238', None)
OMAR = ('Omar', [('12,000', 'EGP')], '221', [], '', None)
def ledger_card(style=''):
    return (f'<div class="mc k-ink" style="{style}"><span class="holo"></span><span class="mc-lo"><b>my</b><br>ledger</span><span class="mc-cp">4 books</span>'
            '<span class="lg2-l"><span class="lg2-k">To get back</span><span class="lg2-v">832<small>USD</small></span></span>'
            '<span class="lg2-r"><span class="lg2-k">To give back</span><span class="lg2-v">430<small>USD</small></span></span>'
            '<span class="lg2-f">All totals in US dollars</span></div>')
S1 = (f'<header class="lt"><h1>Ledger</h1><div class="lt-r">{rb("plus")}</div></header><div class="hgrid">'
    '<div class="h-card"><div class="mcw"><div class="pager"><div class="mc k-lime" style="left:-344px"><span class="holo"></span></div>'
    + ledger_card('left:12px') + '</div><div class="dots"><i></i><i class="on"></i></div></div></div>'
    + RATE + f'<div class="sh"><h2>Books</h2><div class="sh-r"><button class="pill">{ic("plus", 15, 2.4)}New book</button></div></div>'
    + book(*AHMED) + book(*AYA) + book(*KARIM) + book(*OMAR) + '</div>')
S2 = (f'<nav class="nb"><button class="nb-back">{ic("left", 24, 2.4)}<span>Ledger</span></button><span class="nb-t"></span><span class="nb-r"><button class="nb-i">{ic("pencil", 20, 2)}</button></span></nav>'
    + '<div style="height:6px"></div>' + book(*AHMED)
    + f'<div class="lg-add"><button class="o">{ic("plus", 17, 2.8)}Ahmed gave me</button><button class="g">{ic("plus", 17, 2.8)}I gave Ahmed</button></div>'
    + '<div class="sh"><h2>Not settled</h2><span class="hint">Tap ○ when it comes back</span></div><div class="list">'
    + row('12', 'DEC', GRN, 'Phone screen', 'I gave Ahmed', '50,000 IQD', 'pos', '≈ 30 USD')
    + row('8', 'DEC', ORG, 'Lunch', 'Ahmed gave me', '500 EGP', 'neg', '≈ 9 USD')
    + row('5', 'DEC', GRN, 'Cash', 'I gave Ahmed', '100 USD', 'pos', '')
    + row('3', 'DEC', GRN, 'Cairo trip', 'I gave Ahmed', '1,000 EGP', 'pos', '≈ 18 USD')
    + '</div><div class="sh"><h2>Settled</h2></div><div class="list">'
    + row('25', 'NOV', GRY, 'Books', 'Got it back on Dec 10', '2,000 EGP', '', '', done=True)
    + '</div><div style="height:120px"></div>')
SH3 = ('<span class="grab" aria-hidden="true"></span><div class="sh-head"><h2>Did Ahmed give it back?</h2><p>Cairo trip · Dec 3</p></div>'
    '<div class="pb"><div class="k">I gave Ahmed</div><div class="v">1,000<small>EGP</small></div><div class="s">≈ 18 USD</div></div>'
    f'<div class="sh-acts"><button class="btn">{ic("check", 18, 2.8)}Yes, all 1,000 EGP</button><button class="btn sec">Only part of it</button><button class="btn plain">Not yet</button></div>')
SH6 = ('<span class="grab" aria-hidden="true"></span><div class="sh-head"><h2>Supermarket</h2><p>Groceries · Today, 10:20</p></div>'
    '<div class="pb"><div class="k">Spent</div><div class="v">50<small>EGP</small></div><div class="s"><b>0.92 USD</b> · <b>1,551 IQD</b></div></div>'
    '<div class="list ex" style="margin-top:14px">'
    '<div class="row"><span class="row-b"><span class="row-t">In US dollars</span></span><span class="row-v">0.92 USD</span></div>'
    '<div class="row"><span class="row-b"><span class="row-t">In Iraqi dinars</span><span class="row-s">EGP → USD → IQD</span></span><span class="row-v">1,551 IQD</span></div>'
    '<div class="row"><span class="row-b"><span class="row-t">Rates when added</span><span class="row-s">1 USD = 54.24 EGP · 1,682 IQD (market)</span></span></div></div>'
    '<p class="note2">Saved the moment you added it, so it stays the same when rates change.</p>'
    '<div class="sh-acts"><button class="btn sec">Edit</button></div>')
LAYER = """([h]) => { const layer = document.querySelector('#layer'); layer.innerHTML = ''; layer.classList.add('on');
    const bd = document.createElement('div'); bd.className = 'backdrop'; bd.style.zIndex = 10;
    const el = document.createElement('section'); el.className = 'sheet'; el.style.zIndex = 11; el.innerHTML = h;
    layer.append(bd, el); requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add('shown'); el.classList.add('shown'); })); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, is_mobile=True, has_touch=True, user_agent=UA, timezone_id='Africa/Cairo', locale='en-US')
        await ctx.add_init_script(STANDALONE); await ctx.add_init_script(SHARE); await ctx.add_init_script(path='/home/claude/build2/seed2.js')
        await ctx.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(RATES), headers={'access-control-allow-origin': '*'}))
        pg = await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_selector('.ob')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
        await pg.evaluate("(() => { Object.assign(window.__ms.state.settings, { appearance: 'light', intro: 'off' }); window.__ms.persistNow(); window.__ms.render(); })()")
        await pg.add_style_tag(content=CSS)
        await pg.click('#tabbar .tab[data-tab="settings"]'); await pg.click('[data-act="look"][data-v="lime"]'); await pg.wait_for_timeout(400)
        await pg.evaluate("""([si1, si2]) => {
            const look = [...document.querySelectorAll('#view .gl')].find(e => e.textContent.trim().toLowerCase() === 'look');
            const list = look.nextElementSibling;
            const gl = look.cloneNode(true); gl.textContent = 'Ledger';
            const nl = document.createElement('div'); nl.className = 'list';
            const r1 = list.querySelector('.row.set').cloneNode(true);
            r1.querySelector('.row-t').textContent = 'Open the Ledger'; r1.querySelector('.row-s').textContent = 'From your spending card to your books';
            r1.querySelector('.si').outerHTML = si1;
            const s1 = list.querySelector('.seg.in-list').cloneNode(true);
            s1.innerHTML = '<button aria-pressed="true">Card behind</button><button aria-pressed="false">Swipe</button>';
            const cc = list.querySelector('[data-act="cardColor"]');
            const r2 = cc.cloneNode(true); r2.querySelector('.row-t').textContent = 'Ledger card color'; r2.querySelector('.row-v').textContent = 'Black';
            const sw = r2.querySelector('.swatch'); sw.className = 'swatch'; sw.style.background = 'linear-gradient(160deg,#2A3517,#050703)';
            const r3 = cc.cloneNode(true); r3.querySelector('.row-t').textContent = 'Dinar rate'; r3.querySelector('.row-v').textContent = 'Market · 1,682';
            r3.querySelector('.si').outerHTML = si2; r3.querySelector('.swatch').remove();
            nl.append(r1, s1, r2, r3);
            look.parentNode.insertBefore(gl, look); look.parentNode.insertBefore(nl, look); window.scrollTo(0, 0);
        }""", [f'<span class="si" style="background:linear-gradient(160deg,#2A3517,#0B1005);color:#C6FF4A">{ic("swap", 17, 2.2)}</span>',
               f'<span class="si" style="background:#0A84FF">{ic("globe", 17, 2)}</span>'])
        await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/ledger/r3-4.png')
        await pg.click('#tabbar .tab[data-tab="home"]'); await pg.wait_for_timeout(400)
        await pg.evaluate("([h]) => { document.querySelector('#view').innerHTML = h; window.scrollTo(0, 0); }", [S1])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/r3-1.png')
        await pg.evaluate("([h]) => { document.querySelector('#view').innerHTML = h; window.scrollTo(0, 0); }", [S2])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/r3-2.png')
        await pg.evaluate(LAYER, [SH3]); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/ledger/r3-3.png')
        await pg.evaluate("(() => { const l = document.querySelector('#layer'); l.innerHTML = ''; l.classList.remove('on'); window.__ms.render(); })()"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__ms.openAdd()"); await pg.wait_for_selector('#amtV'); await pg.wait_for_timeout(700)
        try:
            await pg.click('#addCats >> text=Groceries', timeout=3000); await pg.wait_for_timeout(300)
        except Exception as e:
            print('no category click', e)
        await pg.evaluate("""() => { const v = document.getElementById('amtV'); v.textContent = '50'; v.classList.remove('zero');
            const sb = document.getElementById('saveBtn'); sb.disabled = false; sb.textContent = 'Save';
            document.getElementById('addSub').innerHTML = '≈ 0.92 USD · ≈ 1,551 IQD<span class="sub2">via USD: 1 USD = 54.24 EGP = 1,682 IQD (market)</span>'; }""")
        await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/ledger/r3-5.png')
        await pg.evaluate("(() => { const l = document.querySelector('#layer'); l.innerHTML = ''; l.classList.remove('on'); document.documentElement.classList.remove('locked'); window.__ms.render(); })()"); await pg.wait_for_timeout(300)
        await pg.evaluate(LAYER, [SH6]); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/ledger/r3-6.png')
        await b.close()
    def compose(keys, caps, out_path, W=780, cap=True):
        shots = [Image.open(f'/tmp/ledger/r3-{k}.png').convert('RGB') for k in keys]
        H = int(W * shots[0].height / shots[0].width); pad, gap, capH = W // 13, W // 14, (200 if cap else 0)
        out = Image.new('RGB', (pad * 2 + len(keys) * W + (len(keys) - 1) * gap, pad + H + capH + (0 if cap else pad)), (232, 233, 238))
        d = ImageDraw.Draw(out)
        fb = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 40); fr = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf', 29); fn = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 30)
        for i, im in enumerate(shots):
            x = pad + i * (W + gap); im = im.resize((W, H), Image.LANCZOS)
            m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, W - 1, H - 1), radius=W * 9 // 78, fill=255); out.paste(im, (x, pad), m)
            if not cap: continue
            cy = pad + H + 34; n, title, text = caps[i]
            d.ellipse((x, cy, x + 48, cy + 48), fill=(182, 242, 58)); d.text((x + 24, cy + 24), n, font=fn, fill=(16, 26, 6), anchor='mm')
            d.text((x + 64, cy + 24), title, font=fb, fill=(20, 20, 24), anchor='lm')
            line, y = '', cy + 66
            for w in text.split():
                t = (line + ' ' + w).strip()
                if d.textlength(t, font=fr) > W - 10: d.text((x, y), line, font=fr, fill=(90, 90, 98)); y += 38; line = w
                else: line = t
            d.text((x, y), line, font=fr, fill=(90, 90, 98))
        out.save(out_path, quality=86); print('saved', out_path, out.size)
    compose('123', [('1', 'Your books', 'Each book: Ahmed on the left, you on the right. What each one gets back, totals in USD.'),
                    ('2', 'Me & Ahmed', 'Record who gave the money: “I gave Ahmed” or “Ahmed gave me”. Tap ○ when it comes back.'),
                    ('3', 'Got it back?', 'All of it, or only part. A settled debt moves down, crossed out.')], '/home/claude/dist2/Ledger 3 - books.jpg')
    compose('456', [('4', 'Settings', 'How the Ledger opens, and its card color: the same colors as My Spending, plus Black.'),
                    ('5', 'Add an expense', '50 EGP shows its value in USD, and in IQD through USD at the market rate.'),
                    ('6', 'Kept with the rate', 'Each new expense keeps its USD and IQD values from the moment you add it.')], '/home/claude/dist2/Ledger 3 - settings and expenses.jpg')
    compose('123456', None, '/tmp/ledger/r3-check.jpg', W=300, cap=False)
asyncio.run(main())
