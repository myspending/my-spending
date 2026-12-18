# Round 4: four Ledger looks, period totals in EGP/USD/IQD, five themes.
src = open('/home/claude/build2/ledger_mock3.py').read()
exec(src.split("\nasync def main():")[0])
FC = b64('/home/claude/fonts3/node_modules/@fontsource/caveat/files/caveat-latin-700-normal.woff2')
FP = b64('/home/claude/fonts3/node_modules/@fontsource/playfair-display/files/playfair-display-latin-700-normal.woff2')
CSS += '''
@font-face{font-family:"CV";src:url(data:font/woff2;base64,%s) format("woff2");font-weight:700}
@font-face{font-family:"PF";src:url(data:font/woff2;base64,%s) format("woff2");font-weight:700}
.pa-h{position:absolute;top:14px;left:16px;right:14px;display:flex;align-items:center;justify-content:space-between;color:#fff;z-index:1}
.pa-t{font-size:18px;font-weight:800;letter-spacing:-.02em}
.pa-net{font-size:12px;font-weight:700;padding:4px 9px;border-radius:10px;background:rgba(255,255,255,.22)}
.pa-c{position:absolute;left:12px;right:12px;top:50px;bottom:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px;z-index:1}
.pa-p{background:rgba(255,255,255,.17);border-radius:14px;padding:9px 11px;display:flex;flex-direction:column;color:#fff;text-align:left}
.pa-n{font-size:15px;font-weight:800}
.pa-s{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;opacity:.75}
.pa-v{font-size:26px;font-weight:800;letter-spacing:-.03em;margin-top:2px;line-height:1.1}
.pa-v small{font-size:12px;font-weight:700;margin-left:3px;opacity:.85}
.pa-l{font-size:12.5px;font-weight:600;opacity:.92;line-height:1.4;margin-top:3px}
.nb2{display:block;width:calc(100%% - 32px);margin:0 16px 14px;border-radius:16px;background:#FBF7EE;box-shadow:0 10px 22px -14px rgba(60,40,10,.45),0 1px 0 rgba(0,0,0,.04);padding:13px 0 12px;text-align:left;color:#2B2418;position:relative;overflow:hidden}
.nb2-t{font-family:"PF";font-weight:700;font-size:20px;padding:0 16px 8px;letter-spacing:-.01em}
.nb2-p{display:grid;grid-template-columns:1fr 1fr;position:relative;background-image:repeating-linear-gradient(to bottom,transparent 0 23px,rgba(60,90,140,.15) 23px 24px)}
.nb2-p:before{content:"";position:absolute;top:-4px;bottom:-4px;left:50%%;width:16px;margin-left:-8px;background:linear-gradient(90deg,rgba(0,0,0,0),rgba(60,40,10,.10) 42%%,rgba(60,40,10,.2) 50%%,rgba(60,40,10,.10) 58%%,rgba(0,0,0,0))}
.pg{padding:0 16px 4px}.pg.r{padding-left:22px}
.nm{font-family:"CV";font-weight:700;font-size:27px;line-height:1}
.nm.o{color:#C2410C}.nm.g{color:#15803D}
.sb{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#8C8170;margin-top:2px}
.vv{font-family:"PF";font-weight:700;font-size:27px;margin-top:2px;line-height:1.15}
.vv small{font-family:Inter,system-ui,sans-serif;font-size:12px;font-weight:700;color:#8C8170;margin-left:3px}
.ln{font-size:13px;font-weight:600;line-height:24px;color:#4A3F2C}
.nb2-net{margin:6px 16px 0;padding-top:8px;border-top:1.5px dashed rgba(60,40,10,.25);font-size:13px;color:#5B503D;display:flex;justify-content:space-between}
.nb2-net b{color:#15803D}.nb2-net b.o{color:#C2410C}
.bc{display:block;width:calc(100%% - 32px);margin:0 16px 10px;background:var(--card);border-radius:18px;padding:13px 14px 12px;text-align:left;color:var(--ink);box-shadow:0 1px 2px rgba(0,0,0,.05)}
.bc-h{display:flex;justify-content:space-between;align-items:flex-end}
.bc-t{font-size:17px;font-weight:700}
.bc-net{font-size:18px;font-weight:800;text-align:right;line-height:1.1}
.bc-net small{display:block;font-size:11px;font-weight:600;color:var(--mut)}
.bc-net.g{color:var(--green)}.bc-net.o{color:var(--orange)}
.bc-bar{display:flex;height:9px;border-radius:5px;overflow:hidden;background:var(--fill);margin-top:10px;gap:2px}
.bc-bar i.o{background:var(--orange)}.bc-bar i.g{background:var(--green)}
.bc-ends{display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-top:6px}
.bc-ends .o{color:var(--orange)}.bc-ends .g{color:var(--green)}
.bc-cur{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:var(--mut);margin-top:2px}
.bc-cur span:last-child{text-align:right}
.tg4{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:0 16px}
.tl{position:relative;height:150px;border-radius:22px;padding:14px;background:linear-gradient(160deg,var(--a),var(--b));color:#fff;text-align:left;display:flex;flex-direction:column;box-shadow:0 8px 18px -10px rgba(0,0,0,.35)}
.tl-n{font-size:18px;font-weight:800}
.tl-k{font-size:11.5px;font-weight:700;opacity:.8;margin-top:auto}
.tl-v{font-size:30px;font-weight:800;letter-spacing:-.035em;line-height:1.05}
.tl-v small{font-size:13px;margin-left:3px;font-weight:700;opacity:.85}
.tl-s{font-size:11.5px;font-weight:600;opacity:.88;margin-top:4px}
.tl.new{background:transparent;border:2px dashed #C9CDBF;color:var(--mut);align-items:center;justify-content:center;gap:4px;font-weight:700;box-shadow:none}
.tot .row-v{color:var(--ink);font-weight:700}
''' % (FC, FP)
TOP = (f'<header class="lt"><h1>Ledger</h1><div class="lt-r">{rb("plus")}</div></header><div class="hgrid">'
    '<div class="h-card"><div class="mcw"><div class="pager"><div class="mc k-lime" style="left:-344px"><span class="holo"></span></div>'
    + ledger_card('left:12px') + '</div><div class="dots"><i></i><i class="on"></i></div></div></div>'
    + f'<div class="sh"><h2>Books</h2><div class="sh-r"><button class="pill">{ic("plus", 15, 2.4)}New book</button></div></div>')
PPL = [('Ahmed', ('#3D9BFF', '#0060DF'), '9', ['500 EGP'], '148', ['1,000 EGP', '50,000 IQD', '100 USD'], 'g', '139'),
       ('Aya', ('#FF5FA2', '#DE1F73'), '200', ['200 USD'], '446', ['750,000 IQD'], 'g', '246'),
       ('Karim', ('#FFB01F', '#EE8A00'), '0', [], '238', ['400,000 IQD'], 'g', '238'),
       ('Omar', ('#C774F5', '#9B3FD6'), '221', ['12,000 EGP'], '0', [], 'o', '221')]
def netw(d): return 'You get back' if d == 'g' else 'You give back'
# A. wallet passes
nm, (a, b), ot, ol, mt, ml, d, nv = PPL[0]
A = TOP + '<div class="h-cats"><div class="cstack" style="height:398px">' + (
    f'<button class="cs" style="top:0;height:236px;z-index:100;--a:{a};--b:{b}"><span class="pa-h"><span class="pa-t">Me &amp; {nm}</span><span class="pa-net">{netw(d)} {nv} USD</span></span>'
    f'<span class="pa-c"><span class="pa-p"><span class="pa-n">{nm}</span><span class="pa-s">gets back</span><span class="pa-v">{ot}<small>USD</small></span><span class="pa-l">{"<br>".join(ol)}</span></span>'
    f'<span class="pa-p"><span class="pa-n">Me</span><span class="pa-s">get back</span><span class="pa-v">{mt}<small>USD</small></span><span class="pa-l">{"<br>".join(ml)}</span></span></span></button>'
    + ''.join(f'<button class="cs" style="top:{140 + 54 * (i - 1)}px;z-index:{100 - i};--a:{p[1][0]};--b:{p[1][1]}"><span class="cs-row bt"><span class="cs-nm">Me &amp; {p[0]}</span>'
              f'<span class="cs-pc">{netw(p[6]).lower()}</span><span class="cs-am">{p[7]}<small>USD</small></span></span></button>' for i, p in enumerate(PPL) if i)) + '</div></div></div>'
# B. notebook
def nbk(p):
    nm, _, ot, ol, mt, ml, d, nv = p
    lines = lambda l: '<br>'.join(l) if l else '<span style="color:#A89E8C">Nothing</span>'
    return (f'<button class="nb2"><div class="nb2-t">Me &amp; {nm}</div><div class="nb2-p">'
            f'<div class="pg"><div class="nm o">{nm}</div><div class="sb">gets back</div><div class="vv">{ot}<small>USD</small></div><div class="ln">{lines(ol)}</div></div>'
            f'<div class="pg r"><div class="nm g">Me</div><div class="sb">get back</div><div class="vv">{mt}<small>USD</small></div><div class="ln">{lines(ml)}</div></div></div>'
            f'<div class="nb2-net"><span>Net: {netw(d).lower()}</span><b class="{"" if d == "g" else "o"}">{nv} USD</b></div></button>')
B = TOP + ''.join(nbk(p) for p in PPL) + '</div>'
# C. balance bar
def bal(p):
    nm, _, ot, ol, mt, ml, d, nv = p
    o, m = float(ot), float(mt); w = 100 * o / (o + m)
    bars = (f'<i class="o" style="width:{w:.0f}%"></i>' if o else '') + (f'<i class="g" style="width:{100 - w:.0f}%"></i>' if m else '')
    return (f'<button class="bc"><div class="bc-h"><span class="bc-t">Me &amp; {nm}</span><span class="bc-net {d}"><small>{netw(d).lower()}</small>{nv} USD</span></div>'
            f'<div class="bc-bar">{bars}</div><div class="bc-ends"><span class="o">{nm} · {ot} USD</span><span class="g">Me · {mt} USD</span></div>'
            f'<div class="bc-cur"><span>{" · ".join(ol) or "—"}</span><span>{" · ".join(ml) or "—"}</span></div></button>')
C = TOP + ''.join(bal(p) for p in PPL) + '</div>'
# D. tiles
D = TOP + '<div class="tg4">' + ''.join(
    f'<button class="tl" style="--a:{p[1][0]};--b:{p[1][1]}"><span class="tl-n">{p[0]}</span><span class="tl-k">{netw(p[6])}</span><span class="tl-v">{p[7]}<small>USD</small></span><span class="tl-s">Me {p[4]} · {p[0]} {p[2]}</span></button>' for p in PPL
    ) + f'<button class="tl new">{ic("plus", 22, 2.4)}New book</button></div></div>'
TOT = ('<div class="sh"><h2>Totals</h2></div><div class="list tot">'
    '<div class="row"><span class="cb">EGP</span><span class="row-b"><span class="row-t">Egyptian pound</span><span class="row-s">What you spent</span></span><span class="row-v">9,436.50 EGP</span></div>'
    '<div class="row"><span class="cb">USD</span><span class="row-b"><span class="row-t">US dollar</span><span class="row-s">Each day’s own rate</span></span><span class="row-v">174.10 USD</span></div>'
    '<div class="row"><span class="cb">IQD</span><span class="row-b"><span class="row-t">Iraqi dinar</span><span class="row-s">Via USD, market rate</span></span><span class="row-v">292,840 IQD</span></div></div>'
    '<p class="note2" style="text-align:left;padding:8px 32px 0">Counts expenses added after the update. Older ones stay as they were.</p>')
THEMES = [('Ocean', 'sapphire', '#061B2E', '#2EC4FF', '#8FE9FF', '#0A8FD6', '#0A6FB0', '#8FDDFF', '#1BA3E6', '#EAF3F8', '#7FE0FF', False),
          ('Sunset', 'orange', '#2A0F05', '#FF8A4C', '#FFC58F', '#F2512B', '#C2410C', '#FFB38A', '#F2512B', '#FBF1EA', '#FFB38A', False),
          ('Royal', 'amethyst', '#1E0F33', '#B98AFF', '#E0CCFF', '#8A4FE8', '#6D28D9', '#D9BFFF', '#8A4FE8', '#F3EFFA', '#D9BFFF', False),
          ('Desert', 'gold', '#2A2010', '#E8B84F', '#F8E2A0', '#C28E25', '#8A6210', '#F3D891', '#C28E25', '#F6F1E6', '#F3D891', False),
          ('Midnight', 'emerald', '#04140D', '#3DFFB5', '#A6FFE0', '#12D08C', '#3DFFB5', '#7DFFD0', '#12D08C', '#000000', '#04140D', True)]
def theme_css(t):
    _, _, ink, main, g0, g2, link, acc1, acc2, bg, btnink, dark = t
    r, g, b = int(bg[1:3], 16), int(bg[3:5], 16), int(bg[5:7], 16)
    sel = 'html[data-look="lime"][data-mock]' + ('[data-theme="dark"]' if dark else '')
    v = (f'--btn:{main};--btnink:{ink};--blue:{main};--bg:#000000;--sbg:#1C1C1E;--navbg:rgba(0,0,0,.82);--fade0:rgba(0,0,0,0);--fade1:rgba(0,0,0,.94)' if dark else
         f'--btn:{ink};--btnink:{btnink};--blue:{link};--acc1:{acc1};--acc2:{acc2};--bg:{bg};--sbg:{bg};--navbg:rgba({r},{g},{b},.82);--fade0:rgba({r},{g},{b},0);--fade1:rgba({r},{g},{b},.94)')
    return (f'{sel}{{{v}}}{sel} .tb-add{{background:linear-gradient(160deg,{g0} 0%,{main} 50%,{g2} 100%);color:{ink}}}'
            f'{sel} .tab[aria-current="page"]{{background:{main};color:{ink}}}{sel} .tg.on{{background:{acc2}}}')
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
        await pg.click('#tabbar .tab[data-tab="home"]'); await pg.wait_for_timeout(400)
        for k, h in zip('ABCD', [A, B, C, D]):
            await pg.evaluate("([h]) => { document.querySelector('#view').innerHTML = h; window.scrollTo(0, 0); }", [h])
            await pg.evaluate("document.fonts.ready"); await pg.wait_for_timeout(400); await pg.screenshot(path=f'/tmp/ledger/r4-{k}.png')
        await pg.evaluate("window.__ms.render()"); await pg.wait_for_timeout(300)
        await pg.click('#view .mc'); await pg.wait_for_timeout(900)
        ok = await pg.evaluate("""([h]) => { const root = document.querySelector('#layer.on .sheet:last-of-type') || document.querySelector('#view');
            const gl = [...root.querySelectorAll('.gl')].find(e => e.textContent.trim().toLowerCase() === 'actions');
            if (!gl) return 'no actions label'; gl.insertAdjacentHTML('beforebegin', h); const blk = gl; root.scrollTop = 0; window.scrollTo(0, 0); return (root.id || root.className) + ' / ' + blk.className; }""", [TOT])
        print('period page:', ok)
        await pg.wait_for_timeout(400); await pg.screenshot(path='/tmp/ledger/r4-T.png')
        await pg.evaluate("(() => { const l = document.querySelector('#layer'); l.innerHTML = ''; l.classList.remove('on'); document.documentElement.classList.remove('locked'); document.documentElement.dataset.mock = '1'; })()")
        await pg.add_style_tag(content='/*themes*/')
        for i, t in enumerate(THEMES, 1):
            await pg.evaluate("""([css, card, dark]) => { let s = document.getElementById('thm'); if (!s) { s = document.createElement('style'); s.id = 'thm'; document.head.appendChild(s); } s.textContent = css;
                Object.assign(window.__ms.state.settings, { cardColor: card, appearance: dark ? 'dark' : 'light' }); window.__ms.persistNow(); window.__ms.go ? window.__ms.go('home') : 0; window.__ms.render(); window.scrollTo(0, 0); }""", [theme_css(t), t[1], t[11]])
            await pg.click('#tabbar .tab[data-tab="home"]'); await pg.wait_for_timeout(500); await pg.screenshot(path=f'/tmp/ledger/r4-{i}.png')
        await b.close()
    def compose(keys, caps, out_path, W=780, cap=True):
        shots = [Image.open(f'/tmp/ledger/r4-{k}.png').convert('RGB') for k in keys]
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
    compose('ABCD', [('A', 'Wallet passes', 'Each book is a colored pass, stacked like your categories.'),
                     ('B', 'Notebook', 'Each book is an open notebook: their page on the left, yours on the right.'),
                     ('C', 'Balance bar', 'A clean list. One bar shows who gets back more.'),
                     ('D', 'Tiles', 'One colored tile per person, with the net in USD.')], '/home/claude/dist2/Ledger looks.jpg')
    compose('T', [('✓', 'Period totals', 'EGP as now, plus USD and IQD added up from each new expense’s own rate.')], '/home/claude/dist2/Period totals.jpg')
    compose('12345', [('1', 'Ocean', 'Navy and sky blue, with the Sapphire card.'), ('2', 'Sunset', 'Warm orange and coral, with the Orange card.'),
                      ('3', 'Royal', 'Soft purple, with the Amethyst card.'), ('4', 'Desert', 'Sand and gold, with the Gold card.'),
                      ('5', 'Midnight', 'Black and mint, made for dark mode.')], '/home/claude/dist2/Themes.jpg')
    compose('ABCDT12345', None, '/tmp/ledger/r4-check.jpg', W=230, cap=False)
asyncio.run(main())
