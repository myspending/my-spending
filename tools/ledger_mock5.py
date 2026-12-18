# Round 5: five more themes, and Recent split into Today / Yesterday / Recent.
src = open('/home/claude/build2/ledger_mock4.py').read()
exec(src.split("\nasync def main():")[0])
CSS += '''
.dh{display:flex;justify-content:space-between;align-items:baseline;padding:16px 20px 7px}
.dh span:first-child{font-size:20px;font-weight:700;letter-spacing:-.02em}
.dh span:last-child{font-size:14px;font-weight:600;color:var(--mut)}
.dh .lnk{color:var(--blue)}
'''
T2 = [('Rose', 'rose', dict(btn='#3A0A1E', btnink='#FFB3CF', link='#C2185B', acc1='#FFB3CF', acc2='#E23D7E', bg='#FBEFF3', main='#FF6FA5', g0='#FFC1D9', g2='#E23D7E', addink='#3A0A1E', tabink='#3A0A1E')),
      ('Forest', 'emerald', dict(btn='#0E2416', btnink='#A8E6B8', link='#1E7A3E', acc1='#A8E6B8', acc2='#1F8A47', bg='#EEF4EE', main='#3FBF6A', g0='#A8E6B8', g2='#1F8A47', addink='#0E2416', tabink='#0E2416')),
      ('Ruby', 'ruby', dict(btn='#2B0A0A', btnink='#FFB0A8', link='#B91C1C', acc1='#FFB0A8', acc2='#D62828', bg='#FBF0EE', main='#FF5A4F', g0='#FFB0A8', g2='#D62828', addink='#2B0A0A', tabink='#2B0A0A')),
      ('Mono', 'titanium', dict(btn='#111113', btnink='#FFFFFF', link='#111113', acc1='#D1D1D6', acc2='#3A3A3C', bg='#F2F2F4', main='#1C1C1E', g0='#48484A', g2='#000000', addink='#FFFFFF', tabink='#FFFFFF')),
      ('Coffee', 'gold', dict(btn='#2B1A0F', btnink='#E6C2A0', link='#8C5A33', acc1='#E6C2A0', acc2='#8C5A33', bg='#F5EFE8', main='#C08552', g0='#E6C2A0', g2='#8C5A33', addink='#2B1A0F', tabink='#2B1A0F'))]
def tcss(t):
    sel = 'html[data-look="lime"][data-mock]'; r, g, b = (int(t['bg'][i:i + 2], 16) for i in (1, 3, 5))
    return (f"{sel}{{--btn:{t['btn']};--btnink:{t['btnink']};--blue:{t['link']};--acc1:{t['acc1']};--acc2:{t['acc2']};--bg:{t['bg']};--sbg:{t['bg']};--navbg:rgba({r},{g},{b},.82);--fade0:rgba({r},{g},{b},0);--fade1:rgba({r},{g},{b},.94)}}"
            f"{sel} .tb-add{{background:linear-gradient(160deg,{t['g0']} 0%,{t['main']} 50%,{t['g2']} 100%);color:{t['addink']}}}"
            f"{sel} .tab[aria-current=\"page\"]{{background:{t['main']};color:{t['tabink']}}}{sel} .tg.on{{background:{t['acc2']}}}")
GROUP = """([mode]) => {
  const sec = document.querySelector('#view .h-recent'); if (!sec) return 'no recent';
  const rows = [...sec.querySelectorAll('.row')]; const info = rows.map(r => (r.querySelector('.row-s') || {}).textContent || '');
  let g = { t: [], y: [], r: [] }, used = 'text';
  rows.forEach((r, i) => (/today/i.test(info[i]) ? g.t : /yesterday/i.test(info[i]) ? g.y : g.r).push(r));
  if (!g.t.length && !g.y.length) { used = 'fallback'; g = { t: rows.slice(0, 2), y: rows.slice(2, 5), r: rows.slice(5) }; }
  rows.forEach(r => { const s = r.querySelector('.row-s'); if (s) s.textContent = s.textContent.replace(/(^|·\\s*)(Today|Yesterday)[,·\\s]*/i, '$1').replace(/·\\s*$/, '').trim(); });
  if (!g.r.length) {
    const pick = cat => rows.find(r => ((r.querySelector('.row-s') || {}).textContent || '').startsWith(cat)) || rows[0];
    const mk = (cat, title, date, amt) => { const c = pick(cat).cloneNode(true); c.querySelector('.row-t').textContent = title; c.querySelector('.row-s').textContent = cat + ' · ' + date;
      const a = c.querySelector('.row-a'); if (a && a.firstChild) a.firstChild.textContent = amt; return c; };
    g.r = [mk('Groceries', 'Carrefour', 'Dec 15', '640'), mk('Restaurants', 'Dinner out', 'Dec 14', '520'), mk('Transport', 'Uber', 'Dec 14', '88')];
  }
  if (mode === 'b') g.t = [];
  const num = r => { const m = ((r.querySelector('.row-a') || {}).textContent || '').replace(/,/g, '').match(/[\\d.]+/); return m ? parseFloat(m[0]) : 0; };
  const fmt = n => n % 1 ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : n.toLocaleString('en-US');
  const block = (title, rs, right) => rs.length ? `<div class="dh"><span>${title}</span><span>${right || fmt(rs.reduce((a, r) => a + num(r), 0)) + ' EGP'}</span></div><div class="list">${rs.map(r => r.outerHTML).join('')}</div>` : '';
  sec.innerHTML = block('Today', g.t) + block('Yesterday', g.y) + block('Recent', g.r, '<span class="lnk">See all</span>');
  window.scrollTo(0, sec.getBoundingClientRect().top + window.scrollY - 104);
  return [...sec.querySelectorAll('.list:last-of-type .row')].map(r => r.textContent.replace(/\\s+/g, ' ').trim()).join(' | ') + ' || ' + used + ' ' + g.t.length + '/' + g.y.length + '/' + g.r.length + ' | ' + info.slice(0, 5).join(' ; ');
}"""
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
        for m in 'ab':
            await pg.evaluate("window.__ms.render()"); await pg.wait_for_timeout(300)
            print('recent', m, await pg.evaluate(GROUP, [m])); await pg.wait_for_timeout(500); await pg.screenshot(path=f'/tmp/ledger/r5-{m}.png')
        await pg.evaluate("(() => { document.documentElement.dataset.mock = '1'; window.scrollTo(0, 0); })()")
        for i, (name, card, t) in enumerate(T2, 6):
            await pg.evaluate("""([css, card]) => { let s = document.getElementById('thm'); if (!s) { s = document.createElement('style'); s.id = 'thm'; document.head.appendChild(s); } s.textContent = css;
                Object.assign(window.__ms.state.settings, { cardColor: card, appearance: 'light' }); window.__ms.persistNow(); window.__ms.render(); window.scrollTo(0, 0); }""", [tcss(t), card])
            await pg.wait_for_timeout(500); await pg.screenshot(path=f'/tmp/ledger/r5-{i}.png')
        await b.close()
    def compose(keys, caps, out_path, W=780, cap=True):
        shots = [Image.open(f'/tmp/ledger/r5-{k}.png').convert('RGB') for k in keys]
        H = int(W * shots[0].height / shots[0].width); pad, gap, capH = W // 13, W // 14, (200 if cap else 0)
        out = Image.new('RGB', (pad * 2 + len(keys) * W + (len(keys) - 1) * gap, pad + H + capH + (0 if cap else pad)), (232, 233, 238))
        d = ImageDraw.Draw(out)
        fb = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 40); fr = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf', 29); fn = ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Bold.otf', 26)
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
    compose(['6', '7', '8', '9', '10'], [('6', 'Rose', 'Blush pink, with the Rose card.'), ('7', 'Forest', 'Deep green and sage, with the Emerald card.'),
             ('8', 'Ruby', 'Red and cream, with the Ruby card.'), ('9', 'Mono', 'Black, white and grey, with the Titanium card.'),
             ('10', 'Coffee', 'Coffee brown and cream, with the Gold card.')], '/home/claude/dist2/Themes 6-10.jpg')
    compose('ab', [('a', 'Spent today', 'Today, then Yesterday, then Recent. Each day shows its total.'),
                   ('b', 'Nothing today', 'It starts with Yesterday, then Recent.')], '/home/claude/dist2/Recent by day.jpg')
    compose(['a', 'b', '6', '7', '8', '9', '10'], None, '/tmp/ledger/r5-check.jpg', W=260, cap=False)
asyncio.run(main())
