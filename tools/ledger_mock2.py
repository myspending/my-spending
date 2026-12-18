# Ledger mockups, round 2: two ways to open it, simple debt books per person, paying back by ticking a debt.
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
.h-card{overflow-x:clip}
.wst{position:relative;padding-top:46px}
.wst>.mc{z-index:2}
.pk{position:absolute;top:0;left:10px;right:10px;height:90px;border-radius:20px;overflow:hidden;z-index:1;box-shadow:0 10px 18px -12px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.2)}
.pk-in{position:absolute;top:10px;left:16px;right:16px;display:flex;align-items:center;justify-content:space-between;gap:10px}
.pk-lo{font-family:"LG Brand 2";font-weight:800;font-size:15px;display:flex;align-items:baseline;gap:5px;line-height:1}
.pk-lo b{font-family:"LG Brand";font-weight:900;font-size:19px;letter-spacing:-.03em}
.pk-r{font-size:13px;font-weight:600;white-space:nowrap;text-align:right;line-height:1.15}
.pk-r small{display:block;font-size:10.5px;font-weight:600;opacity:.7}
.pk.ink{background:radial-gradient(120%% 140%% at 100%% 0%%,rgba(182,242,58,.22),transparent 55%%),linear-gradient(160deg,#1E2712,#0B1005 60%%,#050703);color:#C6FF4A}
.pk.ink .pk-r{color:#fff}
.k-ink{background:radial-gradient(120%% 90%% at 100%% 0%%,rgba(182,242,58,.24),transparent 55%%),linear-gradient(160deg,#1E2712 0%%,#0C1105 55%%,#050703 100%%);color:#fff!important}
.k-ink .holo{opacity:.25}
.k-ink .mc-lo{font-family:"LG Brand 2";font-weight:800;color:#C6FF4A;letter-spacing:0}
.k-ink .mc-lo b{font-family:"LG Brand";font-weight:900;font-size:1.5em;letter-spacing:-.03em}
.lg2-l,.lg2-r{bottom:38px}
.lg2-l{left:20px}.lg2-r{left:54%%}
.lg2-k{display:block;font-size:12.5px;font-weight:500;opacity:.78}
.lg2-v{display:block;font-size:30px;font-weight:700;letter-spacing:-.035em;line-height:1.15;white-space:nowrap}
.lg2-v small{font-size:14px;font-weight:600;margin-left:3px;letter-spacing:0}
.lg2-l .lg2-v{color:#C6FF4A}.lg2-r .lg2-v{color:#FFB25B}
.lg2-f{left:20px;bottom:15px;font-size:11.5px;opacity:.6;font-weight:500}
.tap{position:absolute;z-index:6;width:44px;height:44px;border-radius:50%%;background:rgba(255,255,255,.35);border:2.5px solid #fff;box-shadow:0 0 0 9px rgba(182,242,58,.35),0 4px 14px rgba(0,0,0,.3);pointer-events:none}
.pager{position:relative;height:220px}
.pager>.mc{position:absolute;top:0;width:346px}
.dots{display:flex;justify-content:center;gap:7px;margin-top:12px}
.dots i{width:7px;height:7px;border-radius:50%%;background:rgba(16,26,6,.2)}
.dots i.on{background:#101A06;width:18px;border-radius:4px}
.swipe{position:absolute;z-index:6;top:92px;right:26px;display:flex;align-items:center;gap:6px;padding:7px 12px 7px 9px;border-radius:18px;background:rgba(16,26,6,.82);color:#C6FF4A;font-size:13px;font-weight:700;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.lg-rate{display:flex;align-items:center;gap:7px;margin:12px 16px 0;padding:9px 12px;border-radius:14px;background:var(--card);font-size:12.5px;color:var(--mut);font-weight:500;white-space:nowrap}
.lg-rate b{color:var(--ink);font-weight:700}
.lg-rate .src{margin-left:auto;font-size:11px;color:var(--blue);font-weight:600}
.bk{display:block;margin:0 16px 12px;width:calc(100%% - 32px);background:var(--card);border-radius:20px;padding:13px 14px 12px;box-shadow:0 1px 2px rgba(0,0,0,.05);text-align:left;color:var(--ink)}
.bk-h{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.bk-av{display:flex}
.bk-av span{width:30px;height:30px;border-radius:50%%;display:flex;align-items:center;justify-content:center;font-size:12.5px;font-weight:800;color:#fff;background:linear-gradient(180deg,var(--a),var(--b));box-shadow:0 0 0 2.5px var(--card)}
.bk-av span+span{margin-left:-8px}
.bk-av .me{background:#101A06;color:#C6FF4A;font-size:10.5px;position:relative;z-index:1}
.bk-t{flex:1;font-size:17px;font-weight:700;letter-spacing:-.015em}
.bk-h .chv{color:var(--mut)}
.bk-c{display:grid;grid-template-columns:1fr 1fr}
.bk-c>div{padding:0 12px 0 0;min-width:0}
.bk-c>div+div{padding:0 0 0 12px;border-left:1px solid var(--line)}
.bk-l{font-size:12.5px;font-weight:700;display:flex;align-items:center;gap:3px;white-space:nowrap}
.bk-l.g{color:var(--green)}.bk-l.o{color:var(--orange)}
.bk-tot{font-size:25px;font-weight:800;letter-spacing:-.03em;margin-top:4px;line-height:1.1;white-space:nowrap}
.bk-tot small{font-size:13px;font-weight:600;color:var(--mut);margin-left:3px;letter-spacing:0}
.bk-cap{font-size:10.5px;font-weight:600;color:var(--mut);text-transform:uppercase;letter-spacing:.03em;margin-top:2px}
.bk-cur{margin-top:8px;display:flex;flex-direction:column;gap:3px}
.bk-cur span{font-size:14px;font-weight:600;white-space:nowrap}
.bk-cur i{font-style:normal;color:var(--mut);font-weight:500;font-size:12px;margin-left:4px}
.bk-none{font-size:13px;color:var(--mut);margin-top:6px}
.bk-net{margin-top:12px;padding:8px 11px;border-radius:12px;background:rgba(30,158,82,.1);color:var(--green);font-size:13px;font-weight:700;display:flex;justify-content:space-between}
.bk-net.o{background:rgba(232,89,12,.1);color:var(--orange)}
.lg-add{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:2px 16px 0}
.lg-add button{display:flex;align-items:center;justify-content:center;gap:5px;height:46px;border-radius:14px;font-size:14.5px;font-weight:700}
.lg-add .g{background:rgba(30,158,82,.13);color:var(--green)}
.lg-add .o{background:rgba(232,89,12,.12);color:var(--orange)}
.pos{color:var(--green)!important}.neg{color:var(--orange)!important}
.ck{width:30px;height:30px;border-radius:50%%;border:2px solid #C5C9BC;flex:none;display:flex;align-items:center;justify-content:center;color:#fff;margin-left:2px}
.ck.done{background:var(--green);border-color:var(--green)}
.row.paid .row-t,.row.paid .row-a{text-decoration:line-through;color:var(--mut)!important}
.row.paid .row-a small{text-decoration:none}
.sh .hint{font-size:12.5px;color:var(--mut);font-weight:500}
.pb{margin:16px 16px 0;padding:14px;border-radius:18px;background:var(--card);text-align:center}
.pb .k{font-size:13px;font-weight:700;color:var(--green)}
.pb .v{font-size:34px;font-weight:800;letter-spacing:-.035em;margin-top:2px}
.pb .v small{font-size:16px;font-weight:600;color:var(--mut);margin-left:4px;letter-spacing:0}
.pb .s{font-size:13px;color:var(--mut);margin-top:2px}
.btn.sec{background:var(--fill);color:var(--ink)}
.sheet .sh-acts{padding:16px 16px 26px}
.qc{display:flex;gap:8px;justify-content:center;padding:14px 16px 0}
.qc span{padding:8px 16px;border-radius:16px;background:var(--fill);font-size:14px;font-weight:700;color:var(--ink)}
.qc span.on{background:#101A06;color:#C6FF4A}
.bkpill{display:flex;align-items:center;justify-content:center;gap:8px;padding:12px 16px 0;font-size:14px;font-weight:600;color:var(--sec)}
.snav-t.g{color:var(--green)}
''' % (F1, F2)

ME = '<span class="me">Me</span>'
def av(ini, a, b): return f'<span style="--a:{a};--b:{b}">{ini}</span>'
def cur_lines(items):
    return '<div class="bk-cur">' + ''.join(f'<span>{amt}<i>{c}</i></span>' for amt, c in items) + '</div>' if items else '<div class="bk-none">Nothing</div>'
def book(name, ini, col, owes_me, owe, tot_me, tot_owe, net=None, head=True):
    a, b = col
    h = f'<div class="bk-h"><span class="bk-av">{ME}{av(ini, a, b)}</span><span class="bk-t">Me &amp; {name}</span><span class="chv">{ic("right", 18, 2.2)}</span></div>' if head else ''
    left = (f'<div><span class="bk-l g">{ic("arrowDown", 13, 2.8)}{name} owes me</span>'
            + (f'<div class="bk-tot">{tot_me}<small>USD</small></div><div class="bk-cap">Total, all currencies</div>' if owes_me else '') + cur_lines(owes_me) + '</div>')
    right = (f'<div><span class="bk-l o">{ic("arrowUp", 13, 2.8)}I owe {name}</span>'
             + (f'<div class="bk-tot">{tot_owe}<small>USD</small></div><div class="bk-cap">Total, all currencies</div>' if owe else '') + cur_lines(owe) + '</div>')
    n = ''
    if net:
        who, v, cls = net
        n = f'<div class="bk-net{cls}"><span>{who}</span><span>{v} USD</span></div>'
    return f'<button class="bk">{h}<div class="bk-c">{left}{right}</div>{n}</button>'

AHMED = ('Ahmed', 'A', ('#3D9BFF', '#0060DF'), [('1,000', 'EGP'), ('50,000', 'IQD'), ('100', 'USD')], [('500', 'EGP')], '148', '9', ('Net: Ahmed owes you', '139', ''))
AYA = ('Aya', 'A', ('#FF5FA2', '#DE1F73'), [('750,000', 'IQD')], [('200', 'USD')], '446', '200', ('Net: Aya owes you', '246', ''))
KARIM = ('Karim', 'K', ('#FFB01F', '#EE8A00'), [('400,000', 'IQD')], [], '238', '', None)
OMAR = ('Omar', 'O', ('#C774F5', '#9B3FD6'), [], [('12,000', 'EGP')], '', '221', None)

def ledger_card(style=''):
    return (f'<div class="mc k-ink" style="{style}"><span class="holo"></span><span class="mc-lo"><b>my</b><br>ledger</span><span class="mc-cp">4 books</span>'
            '<span class="lg2-l"><span class="lg2-k">They owe you</span><span class="lg2-v">832<small>USD</small></span></span>'
            '<span class="lg2-r"><span class="lg2-k">You owe</span><span class="lg2-v">430<small>USD</small></span></span>'
            '<span class="lg2-f">All totals in US dollars</span></div>')
def rb(n): return f'<button class="rb">{ic(n, 18, 2)}</button>'
RATE = f'<div class="lg-rate">{ic("globe", 15, 2)}<span><b>1 USD = 1,682 IQD</b> market · 54.24 EGP</span><span class="src">IQWealth</span></div>'

def row(day, mon, col, title, sub, amt, cls, small, done=False):
    a, b = col
    ck = f'<span class="ck done">{ic("check", 16, 3)}</span>' if done else '<span class="ck"></span>'
    return (f'<div class="row{" paid" if done else ""}"><span class="dbg cc" style="--a:{a};--b:{b}"><b>{day}</b><span>{mon}</span></span>'
            f'<span class="row-b"><span class="row-t">{title}</span><span class="row-s">{sub}</span></span><span class="row-a {cls}">{amt}<small>{small}</small></span>{ck}</div>')
GRN, ORG, GRY = ('#3DD068', '#1B9A45'), ('#FF8A3D', '#EF5F0C'), ('#AEAEB4', '#7C7C84')
SCREEN_E = (f'<nav class="nb"><button class="nb-back">{ic("left", 24, 2.4)}<span>Ledger</span></button><span class="nb-t"></span><span class="nb-r"><button class="nb-i">{ic("pencil", 20, 2)}</button></span></nav>'
    + '<div style="height:6px"></div>' + book(*AHMED)
    + f'<div class="lg-add"><button class="g">{ic("plus", 17, 2.8)}Ahmed owes me</button><button class="o">{ic("plus", 17, 2.8)}I owe Ahmed</button></div>'
    + '<div class="sh"><h2>Not paid yet</h2><span class="hint">Tap ○ when paid back</span></div><div class="list">'
    + row('12', 'DEC', GRN, 'Phone screen', 'Ahmed owes me', '50,000 IQD', 'pos', '≈ 30 USD')
    + row('8', 'DEC', ORG, 'Lunch', 'I owe Ahmed', '500 EGP', 'neg', '≈ 9 USD')
    + row('5', 'DEC', GRN, 'Cash', 'Ahmed owes me', '100 USD', 'pos', '')
    + row('3', 'DEC', GRN, 'Cairo trip', 'Ahmed owes me', '1,000 EGP', 'pos', '≈ 18 USD')
    + '</div><div class="sh"><h2>Paid back</h2></div><div class="list">'
    + row('25', 'NOV', GRY, 'Books', 'Paid back on Dec 10', '2,000 EGP', '', '', done=True)
    + '</div><div style="height:120px"></div>')
SCREEN_D = (f'<header class="lt"><h1>Ledger</h1><div class="lt-r">{rb("plus")}</div></header><div class="hgrid">'
    '<div class="h-card"><div class="mcw"><div class="pager">'
    '<div class="mc k-lime" style="left:-344px"><span class="holo"></span></div>'
    + ledger_card('left:12px') + '</div><div class="dots"><i></i><i class="on"></i></div></div></div>'
    + RATE + f'<div class="sh"><h2>Books</h2><div class="sh-r"><button class="pill">{ic("plus", 15, 2.4)}New book</button></div></div>'
    + book(*AHMED) + book(*AYA) + book(*KARIM) + book(*OMAR) + '</div>')
SHEET_F = ('<span class="grab" aria-hidden="true"></span><div class="sh-head"><h2>Paid back?</h2><p>Cairo trip · Dec 3</p></div>'
    '<div class="pb"><div class="k">Ahmed owes me</div><div class="v">1,000<small>EGP</small></div><div class="s">≈ 18 USD</div></div>'
    f'<div class="sh-acts"><button class="btn">{ic("check", 18, 2.8)}Yes, all 1,000 EGP</button><button class="btn sec">Only part of it</button><button class="btn plain">Not yet</button></div>')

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
        # C. Settings: choose how to open the Ledger
        await pg.evaluate("""([si1, si2]) => {
            const look = [...document.querySelectorAll('#view .gl')].find(e => e.textContent.trim().toLowerCase() === 'look');
            const list = look.nextElementSibling;
            const gl = look.cloneNode(true); gl.textContent = 'Ledger';
            const nl = document.createElement('div'); nl.className = 'list';
            const r1 = list.querySelector('.row.set').cloneNode(true);
            r1.querySelector('.row-t').textContent = 'Open the Ledger'; r1.querySelector('.row-s').textContent = 'From your spending card to your debt books';
            r1.querySelector('.si').outerHTML = si1;
            const s1 = list.querySelector('.seg.in-list').cloneNode(true);
            s1.innerHTML = '<button aria-pressed="true">Card behind</button><button aria-pressed="false">Swipe</button>';
            const r2 = list.querySelector('[data-act="cardColor"]').cloneNode(true);
            r2.querySelector('.row-t').textContent = 'Dinar rate'; r2.querySelector('.row-v').textContent = 'Market · 1,682';
            r2.querySelector('.si').outerHTML = si2; const sw = r2.querySelector('.swatch'); if (sw) sw.remove();
            nl.append(r1, s1, r2);
            look.parentNode.insertBefore(gl, look); look.parentNode.insertBefore(nl, look); window.scrollTo(0, 0);
        }""", [f'<span class="si" style="background:linear-gradient(160deg,#2A3517,#0B1005);color:#C6FF4A">{ic("swap", 17, 2.2)}</span>',
               f'<span class="si" style="background:#0A84FF">{ic("globe", 17, 2)}</span>'])
        await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/ledger/C.png')
        await pg.click('#tabbar .tab[data-tab="home"]'); await pg.wait_for_timeout(500)
        # A. Option 1: the Ledger card waits behind
        peek = '<div class="pk ink"><div class="pk-in"><span class="pk-lo"><b>my</b>ledger</span><span class="pk-r"><small>they owe you</small>832 USD</span></div></div>'
        await pg.evaluate("""([peek]) => { const w = document.querySelector('#view .mcw'), mc = w.querySelector('.mc');
            const s = document.createElement('div'); s.className = 'wst'; s.innerHTML = peek + '<span class="tap" style="top:1px;left:166px"></span>';
            w.insertBefore(s, mc); s.appendChild(mc); }""", [peek])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/A.png')
        # B. Option 2: swipe the card
        await pg.evaluate("window.__ms.render()"); await pg.wait_for_timeout(300)
        await pg.evaluate("""([lc, arrow]) => { const w = document.querySelector('#view .mcw'), mc = w.querySelector('.mc');
            const pgr = document.createElement('div'); pgr.className = 'pager'; w.insertBefore(pgr, mc); pgr.appendChild(mc);
            mc.style.left = '0px'; pgr.insertAdjacentHTML('beforeend', lc);
            pgr.insertAdjacentHTML('beforeend', '<span class="swipe">' + arrow + 'Swipe</span>');
            w.insertAdjacentHTML('beforeend', '<div class="dots"><i class="on"></i><i></i></div>'); }""", [ledger_card('left:356px'), ic('left', 16, 2.8)])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/B.png')
        # D. the Ledger: one book per person
        await pg.evaluate("([h]) => { document.querySelector('#view').innerHTML = h; window.scrollTo(0, 0); }", [SCREEN_D])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/D.png')
        # E. Me & Ahmed
        await pg.evaluate("([h]) => { document.querySelector('#view').innerHTML = h; window.scrollTo(0, 0); }", [SCREEN_E])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/E.png')
        # F. paid back?
        await pg.evaluate("""([h]) => { const layer = document.querySelector('#layer'); layer.classList.add('on');
            const bd = document.createElement('div'); bd.className = 'backdrop'; bd.style.zIndex = 10;
            const el = document.createElement('section'); el.className = 'sheet'; el.style.zIndex = 11; el.innerHTML = h;
            layer.append(bd, el); requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add('shown'); el.classList.add('shown'); })); }""", [SHEET_F])
        await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/ledger/F.png')
        await pg.evaluate("(() => { const l = document.querySelector('#layer'); l.innerHTML = ''; l.classList.remove('on'); })()")
        # G. add a debt from inside the book
        await pg.evaluate("window.__ms.render()"); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__ms.openAdd()"); await pg.wait_for_selector('#amtV'); await pg.wait_for_timeout(700)
        await pg.evaluate("""([extra, down]) => { const s = document.querySelector('.sheet .add');
            const t = s.querySelector('.snav-t'); t.textContent = 'Ahmed owes me'; t.classList.add('g');
            const v = document.getElementById('amtV'); v.textContent = '1,000'; v.classList.remove('zero');
            s.querySelector('.cur-chip').innerHTML = 'EGP' + down;
            document.getElementById('addSub').innerHTML = '≈ 18 USD';
            document.getElementById('addCats').outerHTML = extra;
            document.getElementById('note').value = 'Cairo trip';
            document.getElementById('whenTxt').textContent = 'Today';
            const sb = document.getElementById('saveBtn'); sb.disabled = false; sb.textContent = 'Save'; }""",
            [f'<div><div class="bkpill"><span class="bk-av">{ME}{av("A", "#3D9BFF", "#0060DF")}</span>Me &amp; Ahmed</div>'
             '<div class="qc"><span>IQD</span><span>USD</span><span class="on">EGP</span></div></div>', ic('down', 15, 2.4)])
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/G.png')
        await b.close()

    def compose(keys, caps, out_path):
        shots = [Image.open(f'/tmp/ledger/{k}.png').convert('RGB') for k in keys]
        W = 780; H = int(W * shots[0].height / shots[0].width)
        pad, gap, capH = 60, 56, 200
        out = Image.new('RGB', (pad * 2 + len(keys) * W + (len(keys) - 1) * gap, pad + H + capH), (232, 233, 238))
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
            n, title, text = caps[i]
            d.ellipse((x, cy, x + 48, cy + 48), fill=(182, 242, 58)); d.text((x + 24, cy + 24), n, font=fn, fill=(16, 26, 6), anchor='mm')
            d.text((x + 64, cy + 24), title, font=fb, fill=(20, 20, 24), anchor='lm')
            line, y = '', cy + 66
            for w in text.split():
                t = (line + ' ' + w).strip()
                if d.textlength(t, font=fr) > W - 10:
                    d.text((x, y), line, font=fr, fill=(90, 90, 98)); y += 38; line = w
                else:
                    line = t
            d.text((x, y), line, font=fr, fill=(90, 90, 98))
        out.save(out_path, quality=88)
        print('saved', out_path, out.size)
    compose('ABC', [('1', 'Way 1: card behind', 'Tap the black card behind your spending card.'),
                    ('2', 'Way 2: swipe', 'Swipe your spending card to the left to reach the Ledger.'),
                    ('3', 'You choose', 'Settings › Ledger › Open the Ledger: Card behind or Swipe.')], '/home/claude/dist2/Ledger 1 - how to open it.jpg')
    compose('DEFG', [('4', 'Your books', 'One book per person: what they owe you and what you owe them. Totals in USD.'),
                     ('5', 'Me & Ahmed', 'Every debt by date. Tap the circle when it is paid back.'),
                     ('6', 'Paid back', 'All of it, or only part. A paid debt moves down, crossed out.'),
                     ('7', 'Add a debt', 'Amount, currency, note and date. The book is already chosen.')], '/home/claude/dist2/Ledger 2 - debt books.jpg')
asyncio.run(main())
