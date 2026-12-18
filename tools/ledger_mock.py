# Mockup of the planned Ledger (debts) feature, drawn inside the real app (Lime theme) with sample data.
import asyncio, json, re, base64
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])

core = open('/home/claude/ms2/src/00-core.js').read()
block = core[core.index('const P = {'):]
block = block[:block.index('\n};')]
P = dict(re.findall(r"(\w+): '([^']*)'", block))
def ic(n, size=20, sw=2):
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{P[n]}</svg>'
def b64(p): return base64.b64encode(open(p, 'rb').read()).decode()
F1 = b64('/home/claude/enfonts/node_modules/@fontsource/unbounded/files/unbounded-latin-900-normal.woff2')
F2 = b64('/home/claude/fonts2/node_modules/@fontsource/sora/files/sora-latin-800-normal.woff2')

CSS = '''
@font-face{font-family:"LG Brand";src:url(data:font/woff2;base64,%s) format("woff2");font-weight:900;font-display:block}
@font-face{font-family:"LG Brand 2";src:url(data:font/woff2;base64,%s) format("woff2");font-weight:800;font-display:block}
#toast{display:none!important}
.wst{position:relative;padding-top:46px}
.wst>.mc{z-index:2}
.pk{position:absolute;top:0;left:10px;right:10px;height:90px;border-radius:20px;overflow:hidden;z-index:1;box-shadow:0 10px 18px -12px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.2)}
.pk-in{position:absolute;top:13px;left:16px;right:16px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.pk-lo{font-family:"LG Brand 2";font-weight:800;font-size:15px;display:flex;align-items:baseline;gap:5px;line-height:1}
.pk-lo b{font-family:"LG Brand";font-weight:900;font-size:19px;letter-spacing:-.03em}
.pk-r{font-size:13px;font-weight:600;white-space:nowrap}
.pk.ink{background:radial-gradient(120%% 140%% at 100%% 0%%,rgba(182,242,58,.22),transparent 55%%),linear-gradient(160deg,#1E2712,#0B1005 60%%,#050703);color:#C6FF4A}
.pk.ink .pk-r{color:#fff;text-align:right;line-height:1.15}
.pk-r small{display:block;font-size:10.5px;font-weight:600;opacity:.7}
.k-ink .holo{opacity:.28}
.pk.lime{background:linear-gradient(160deg,#E4FF6B,#B6F23A 50%%,#86D21F);color:#101A06}
.k-ink{background:radial-gradient(120%% 90%% at 100%% 0%%,rgba(182,242,58,.24),transparent 55%%),linear-gradient(160deg,#1E2712 0%%,#0C1105 55%%,#050703 100%%);color:#fff!important}
.k-ink .mc-lo{font-family:"LG Brand 2";font-weight:800;color:#C6FF4A;letter-spacing:0}
.k-ink .mc-lo b{font-family:"LG Brand";font-weight:900;font-size:1.5em;letter-spacing:-.03em}
.k-ink .lg-em{top:78px;left:20px;width:40px;height:31px;border-radius:8px;background:rgba(198,255,74,.14);border:1px solid rgba(198,255,74,.34);color:#C6FF4A;display:flex;align-items:center;justify-content:center}
.k-ink .mc-tl{bottom:84px}
.k-ink .mc-tn{bottom:40px;color:#C6FF4A}
.lg-eq{left:20px;bottom:19px;font-size:12.5px;opacity:.7;font-weight:500;white-space:nowrap}
.k-ink .mc-det{opacity:1;background:rgba(198,255,74,.14);border:1px solid rgba(198,255,74,.32);color:#C6FF4A;bottom:16px;gap:5px;padding:0 12px}
.tap{position:absolute;z-index:6;width:44px;height:44px;border-radius:50%%;background:rgba(255,255,255,.35);border:2.5px solid #fff;box-shadow:0 0 0 9px rgba(182,242,58,.35),0 4px 14px rgba(0,0,0,.3);pointer-events:none}
.tap-l{position:absolute;z-index:6;font-size:12px;font-weight:700;color:#101A06;background:#C6FF4A;border-radius:10px;padding:4px 9px;box-shadow:0 3px 10px rgba(0,0,0,.25)}
.lg-cur{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:12px 16px 0}
.lg-cur .tile{padding:10px 12px 9px}
.lg-cur .tile .v{font-size:18px}
.pos{color:var(--green)!important}.neg{color:var(--orange)!important}
.lg-rate{display:flex;align-items:center;gap:7px;margin:12px 16px 0;padding:9px 12px;border-radius:14px;background:var(--card);font-size:12.5px;color:var(--mut);font-weight:500;white-space:nowrap}
.lg-rate b{color:var(--ink);font-weight:700}
.lg-rate .src{margin-left:auto;font-size:11px;color:var(--blue);font-weight:600}
.cs-ic.av{font-size:15px;font-weight:800}
.lg-chips{position:absolute;left:14px;right:14px;bottom:13px;display:flex;gap:6px;z-index:1}
.lg-chips span{font-size:11.5px;font-weight:700;padding:3px 7px;border-radius:8px;background:rgba(255,255,255,.24);white-space:nowrap}
.lg-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:14px 16px 0}
.lg-btns .b{display:flex;align-items:center;justify-content:center;gap:6px;height:46px;border-radius:14px;font-size:15.5px;font-weight:600}
.lg-btns .b.p{background:var(--btn);color:var(--btnink)}
.lg-btns .b.s{background:var(--card);color:var(--ink)}
.sw3{position:absolute;right:14px;bottom:13px;display:flex;background:rgba(255,255,255,.22);border-radius:9px;padding:2px;gap:2px;z-index:1}
.sw3 span{font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:7px}
.sw3 span.on{background:#fff;color:#B0124F}
.lg-who .gl{padding-top:12px}
.lg-ppl{display:flex;gap:12px;padding:2px 20px 0}
.lg-p{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12px;font-weight:600;color:var(--sec);width:56px;flex:none}
.lg-p .av{width:50px;height:50px;border-radius:50%%;display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:800;color:#fff;background:linear-gradient(180deg,var(--a),var(--b))}
.lg-p.on .av{box-shadow:0 0 0 3px var(--sbg,#fff),0 0 0 5.5px #7FC21A}
.lg-p.on{color:var(--ink)}
.lg-p.new .av{background:var(--fill);color:var(--ink)}
.lg-dir{margin:16px 16px 0!important;max-width:none!important}
.lg-dir button{display:flex;align-items:center;justify-content:center;gap:5px;padding:9px 8px!important;font-size:14px!important;font-weight:600!important}
.lg-dir button.on{background:var(--card);box-shadow:0 1px 3px rgba(0,0,0,.14)}
.lg-dir button.on.g{color:var(--green)}
''' % (F1, F2)

PEOPLE = [  # name, initial, colours, direction, approx USD, chips
    ('Aya', 'A', ('#FF5FA2', '#DE1F73'), 'owes you', 338, ['750,000 IQD', '5,000 EGP', '−200 USD']),
    ('Karim', 'K', ('#FFB01F', '#EE8A00'), 'owes you', 238, ['400,000 IQD']),
    ('Omar', 'O', ('#C774F5', '#9B3FD6'), 'you owe', 221, ['12,000 EGP']),
    ('Hassan', 'H', ('#3D9BFF', '#0060DF'), 'you owe', 150, ['150 USD']),
]
def people_stack():
    s, H, n = 54, 150, len(PEOPLE)
    out = []
    for i, (nm, ini, (a, b), d, usd, chips) in enumerate(PEOPLE):
        head = f'<span class="cs-ic av">{ini}</span><span class="cs-nm">{nm}</span><span class="cs-pc">{d}</span>'
        if i == 0:
            inner = (f'<span class="cs-row tp">{head}</span><span class="cs-dt"><span><span class="k">{nm} owes you · approx.</span>'
                     f'<span class="v">{usd}<small>USD</small></span></span><span class="cs-ls">Last: Gold bracelet<br>Dec 12</span></span>'
                     f'<span class="lg-chips">{"".join(f"<span>{c}</span>" for c in chips)}</span>')
        else:
            inner = f'<span class="cs-row bt">{head}<span class="cs-am">{usd}<small>USD</small></span></span>'
        out.append(f'<button class="cs" style="top:{i*s}px;z-index:{100-i};--a:{a};--b:{b}">{inner}</button>')
    return f'<div class="cstack" style="height:{(n-1)*s+H}px">{"".join(out)}</div>'

def rb(n): return f'<button class="rb">{ic(n, 18, 2)}</button>'
LEDGER_CARD = (f'<button class="mc k-ink"><span class="holo"></span><span class="mc-lo"><b>my</b><br>ledger</span><span class="mc-cp">4 people</span>'
               f'<span class="lg-em">{ic("swap", 20, 2.2)}</span><span class="mc-tl">Net balance · they owe you</span>'
               f'<span class="mc-tn">205<small>USD</small></span><span class="lg-eq">≈ 344,220 IQD · ≈ 11,100 EGP</span>'
               f'<span class="mc-det">USD{ic("swap", 13, 2.4)}</span></button>')
SCREEN2 = (f'<header class="lt"><h1>Ledger</h1><div class="lt-r">{rb("search")}{rb("pdf")}</div></header><div class="hgrid">'
    f'<div class="h-card"><div class="mcw"><div class="wst"><div class="pk lime"><div class="pk-in"><span class="pk-lo"><b>my</b>spending</span><span class="pk-r">9,436.50 EGP</span></div></div>{LEDGER_CARD}</div></div></div>'
    '<div class="h-tiles"><div class="tiles"><div class="tile"><span class="k">They owe you</span><span class="v pos">576 <small>USD</small></span><span class="s g">Aya, Karim</span></div>'
    '<div class="tile"><span class="k">You owe</span><span class="v neg">371 <small>USD</small></span><span class="s o">Omar, Hassan</span></div></div>'
    '<div class="lg-cur"><div class="tile"><span class="k">IQD</span><span class="v pos">1,150,000</span><span class="s g">owed to you</span></div>'
    '<div class="tile"><span class="k">USD</span><span class="v neg">350</span><span class="s o">you owe</span></div>'
    '<div class="tile"><span class="k">EGP</span><span class="v neg">7,000</span><span class="s o">you owe</span></div></div>'
    f'<div class="lg-rate">{ic("globe", 15, 2)}<span><b>1 USD = 1,682 IQD</b> · market rate, Baghdad</span><span class="src">IQWealth</span></div></div>'
    f'<div class="h-cats"><div class="sh"><h2>People</h2><div class="sh-r"><button class="lnk">See all</button></div></div>{people_stack()}</div></div>')

def hrow(color, icon, title, sub, amt, cls, small):
    a, b = color
    return (f'<div class="row"><span class="sq" style="--a:{a};--b:{b};width:38px;height:38px;border-radius:11px">{ic(icon, 19, 2.4)}</span>'
            f'<span class="row-b"><span class="row-t">{title}</span><span class="row-s">{sub}</span></span><span class="row-a {cls}">{amt}<small>{small}</small></span></div>')
GRN, ORG, GRY = ('#3DD068', '#1B9A45'), ('#FF8A3D', '#EF5F0C'), ('#AEAEB4', '#7C7C84')
SCREEN3 = (f'<nav class="nb"><button class="nb-back">{ic("left", 24, 2.4)}<span>Ledger</span></button><span class="nb-t"></span><span class="nb-r"><button class="nb-i">{ic("pencil", 20, 2)}</button></span></nav>'
    '<h1 class="bt">Aya</h1>'
    '<div class="cs big" style="--a:#FF5FA2;--b:#DE1F73"><span class="cs-row tp"><span class="cs-ic av">A</span><span class="cs-nm">Total, all currencies</span><span class="cs-pc">approx.</span></span>'
    '<span class="cs-dt"><span><span class="k">Aya owes you</span><span class="v">338<small>USD</small></span></span><span class="cs-ls">= 568,660 IQD<br>= 18,340 EGP</span></span>'
    '<span class="sw3"><span class="on">USD</span><span>IQD</span><span>EGP</span></span></div>'
    '<div class="sh"><h2>By currency</h2></div><div class="list">'
    + hrow(GRN, 'arrowDown', 'Iraqi dinar', 'Aya owes you', '750,000 IQD', 'pos', '≈ 446 USD')
    + hrow(GRN, 'arrowDown', 'Egyptian pound', 'Aya owes you', '5,000 EGP', 'pos', '≈ 92 USD')
    + hrow(ORG, 'arrowUp', 'US dollar', 'You owe Aya', '200 USD', 'neg', 'you owe')
    + f'</div><div class="lg-btns"><button class="b p">{ic("plus", 18, 2.6)}Add</button><button class="b s">{ic("check", 18, 2.6)}Settle up</button></div>'
    '<div class="sh"><h2>History</h2></div><div class="list">'
    + hrow(GRN, 'arrowDown', 'Gold bracelet', 'Aya owes you · Dec 12', '500,000 IQD', 'pos', '≈ 297 USD')
    + hrow(GRN, 'arrowDown', 'Shopping in Cairo', 'Aya owes you · Dec 10', '5,000 EGP', 'pos', '≈ 92 USD')
    + hrow(ORG, 'arrowUp', 'Cash from Aya', 'You owe Aya · Dec 6', '200 USD', 'neg', '')
    + hrow(GRY, 'check', 'Paid back', 'Aya paid you · Nov 28', '100,000 IQD', '', '≈ 59 USD')
    + '</div>')
WHO = ('<div class="lg-who"><p class="gl">Who</p><div class="lg-ppl">'
    + ''.join(f'<span class="lg-p{" on" if i == 0 else ""}"><span class="av" style="--a:{a};--b:{b}">{ini}</span><span>{nm}</span></span>' for i, (nm, ini, (a, b), *_r) in enumerate(PEOPLE))
    + f'<span class="lg-p new"><span class="av">{ic("plus", 22, 2.4)}</span><span>New</span></span></div>'
    + f'<div class="seg lg-dir"><button class="on g">{ic("arrowDown", 15, 2.6)}Aya owes me</button><button>{ic("arrowUp", 15, 2.6)}I owe Aya</button></div></div>')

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
        await pg.click('#tabbar .tab[data-tab="home"]'); await pg.wait_for_timeout(500)
        await pg.evaluate("document.fonts.ready")
        # 1. Home: the Ledger card waits behind the spending card
        peek = '<div class="pk ink"><div class="pk-in"><span class="pk-lo"><b>my</b>ledger</span><span class="pk-r"><small>owed to you</small>205 USD</span></div></div>'
        await pg.evaluate("""([peek]) => { const w = document.querySelector('#view .mcw'), mc = w.querySelector('.mc');
            const s = document.createElement('div'); s.className = 'wst'; s.innerHTML = peek + '<span class="tap" style="top:1px;left:166px"></span>';
            w.insertBefore(s, mc); s.appendChild(mc); }""", [peek])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/1.png')
        # 2. Ledger in front
        await pg.evaluate("([h]) => { document.querySelector('#view').innerHTML = h; window.scrollTo(0, 0); }", [SCREEN2])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/2.png')
        # 3. One person
        await pg.evaluate("([h]) => { document.querySelector('#view').innerHTML = h; window.scrollTo(0, 0); }", [SCREEN3])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/3.png')
        # 4. Add an entry (the real Add sheet, changed for the Ledger)
        await pg.evaluate("window.__ms.render()"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__ms.openAdd()"); await pg.wait_for_selector('#amtV'); await pg.wait_for_timeout(700)
        await pg.evaluate("""([who, down]) => { const s = document.querySelector('.sheet .add');
            s.querySelector('.snav-t').textContent = 'New entry';
            const v = document.getElementById('amtV'); v.textContent = '250,000'; v.classList.remove('zero');
            s.querySelector('.cur-chip').innerHTML = 'IQD' + down;
            document.getElementById('addSub').innerHTML = '≈ 149 USD · market rate 1 USD = 1,682 IQD';
            document.getElementById('addCats').outerHTML = who;
            document.getElementById('note').value = 'Gold bracelet';
            document.getElementById('whenTxt').textContent = 'Today';
            const sb = document.getElementById('saveBtn'); sb.disabled = false; sb.textContent = 'Save'; }""", [WHO, ic('down', 15, 2.4)])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/4.png')
        await b.close()

    caps = [('Home', 'Your Ledger card waits behind the spending card. Tap it to bring it to the front.'),
            ('Ledger', 'Who owes you and whom you owe, per currency, plus one total.'),
            ('One person', 'Aya: dinars, pounds and dollars apart, then one total in USD, IQD or EGP.'),
            ('Add', 'Pick the person, which way, the amount and its currency.')]
    shots = [Image.open(f'/tmp/ledger/{i}.png').convert('RGB') for i in range(1, 5)]
    W = 780; H = int(W * shots[0].height / shots[0].width)
    pad, gap, capH = 60, 56, 190
    out = Image.new('RGB', (pad * 2 + 4 * W + 3 * gap, pad + H + capH), (232, 233, 238))
    d = ImageDraw.Draw(out)
    fb = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 40)
    fr = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf', 29)
    fn = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 30)
    for i, im in enumerate(shots):
        x = pad + i * (W + gap)
        im = im.resize((W, H), Image.LANCZOS)
        m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, W - 1, H - 1), radius=90, fill=255)
        out.paste(im, (x, pad), m)
        cy = pad + H + 34
        d.ellipse((x, cy, x + 48, cy + 48), fill=(182, 242, 58)); d.text((x + 24, cy + 24), str(i + 1), font=fn, fill=(16, 26, 6), anchor='mm')
        d.text((x + 64, cy + 24), caps[i][0], font=fb, fill=(20, 20, 24), anchor='lm')
        words, line, y = caps[i][1].split(), '', cy + 66
        for w in words:
            t = (line + ' ' + w).strip()
            if d.textlength(t, font=fr) > W - 10:
                d.text((x, y), line, font=fr, fill=(90, 90, 98)); y += 38; line = w
            else:
                line = t
        d.text((x, y), line, font=fr, fill=(90, 90, 98))
    out.save('/home/claude/dist2/Ledger idea.jpg', quality=88)
    print('saved', out.size)
asyncio.run(main())
