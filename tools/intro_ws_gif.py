# GIF of the Wallet + Signature opening animation, as it looks on an iPhone at the start of the app
import asyncio, json, os, time, subprocess, tempfile
from playwright.async_api import async_playwright
exec(open('/home/claude/build2/test2.py').read().split("async def main():")[0])
VID = tempfile.mkdtemp()
async def record(b, style, color, out_name, D):
    ctx = await b.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=1, is_mobile=True, has_touch=True, user_agent=UA,
                              timezone_id='Africa/Cairo', locale='en-US', record_video_dir=VID, record_video_size={'width': 393, 'height': 852})
    await ctx.add_init_script(STANDALONE); await ctx.add_init_script("Object.defineProperty(navigator, 'webdriver', { get: () => false });")
    await ctx.add_init_script(SHARE); await ctx.add_init_script(path='/home/claude/build2/seed2.js')
    await ctx.route('https://cdn.jsdelivr.net/**', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(RATES)))
    pg = await ctx.new_page()
    t_start = time.time()
    await pg.goto(URL); await pg.wait_for_selector('#view .ob, #view .mc')
    await pg.evaluate("window.__ms.state = window.__seed2({ months: 2 })")
    await pg.evaluate(f"(() => {{ Object.assign(window.__ms.state.settings, {{ intro: '{style}', introSec: {D}, cardColor: '{color}' }}); window.__ms.persistNow(); }})()")
    await pg.add_style_tag(content='#toast{display:none!important}')
    await pg.wait_for_timeout(800)
    t_reload = time.time()
    await pg.reload()
    await pg.add_style_tag(content='#toast{display:none!important}')
    await pg.wait_for_function("!document.getElementById('splash')", timeout=10000, polling=50)
    await pg.wait_for_timeout(900)
    t_end = time.time()
    path = await pg.video.path()
    await ctx.close()
    ss = max(0, t_reload - t_start + 0.05); dur = t_end - t_reload
    out = f'/home/claude/dist2/{out_name}'
    pal = os.path.join(VID, 'pal.png')
    vf = 'fps=24,scale=320:-1:flags=lanczos'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{ss:.2f}', '-t', f'{dur:.2f}', '-i', path, '-vf', vf + ',palettegen=stats_mode=diff', pal], check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{ss:.2f}', '-t', f'{dur:.2f}', '-i', path, '-i', pal, '-lavfi', vf + '[x];[x][1:v]paletteuse=dither=sierra2_4a', '-loop', '0', out], check=True)
    strip = f'/home/claude/build2/out/strip_{style}.png'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{ss:.2f}', '-t', f'{dur:.2f}', '-i', path, '-vf', f'fps={8/dur:.3f},scale=180:-1,tile=8x1:padding=8:color=white', '-frames:v', '1', strip], check=True)
    print(style, f'{dur:.2f}s', os.path.getsize(out) // 1024, 'KB')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        await record(b, 'walletsign', 'sapphire', 'Intro - Wallet + Signature.gif', 2.5)
        await b.close()
asyncio.run(main())
