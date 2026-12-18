"""Build the deployable, flat 'My Spending' folder for version 2 from /home/claude/ms2."""
import datetime, glob, os, re, shutil, subprocess, zipfile, zoneinfo

SRC = '/home/claude/ms2'
OUT = '/home/claude/dist2'
DIST = f'{OUT}/My Spending'
ZIP = f'{OUT}/My Spending 2.0.2 full.zip'


def ascii_js(text, name):
    """Write every non-ASCII character as a \\u escape, so the file works whatever charset it is served with."""
    out = []
    for i, ch in enumerate(text):
        o = ord(ch)
        if o < 128:
            out.append(ch)
            continue
        assert text[i - 1] != '\\', f'{name}: non-ASCII character right after a backslash at {i}'
        if o > 0xFFFF:
            o -= 0x10000
            out.append('\\u%04x\\u%04x' % (0xD800 + (o >> 10), 0xDC00 + (o & 0x3FF)))
        else:
            out.append('\\u%04x' % o)
    return ''.join(out)


# the release date shown by Check for updates: the day of the build, in Cairo
TODAY = datetime.datetime.now(zoneinfo.ZoneInfo('Africa/Cairo')).strftime('%Y-%m-%d')
STAMP = "const RELEASED = '';"

shutil.rmtree(DIST, ignore_errors=True)
os.makedirs(DIST)

# app.js: all source parts in order (one IIFE that opens in 00-core.js and closes in 11-boot.js)
parts = sorted(glob.glob(f'{SRC}/src/*.js'))
assert [os.path.basename(p)[:2] for p in parts] == [f'{i:02d}' for i in range(len(parts))], parts
app = '\n'.join(open(p, encoding='utf-8').read().rstrip() + '\n' for p in parts)
assert app.lstrip().startswith('/*') and app.rstrip().endswith('})();')
assert app.count(STAMP) == 1
app = app.replace(STAMP, f"const RELEASED = '{TODAY}';")
open(f'{DIST}/app.js', 'w', encoding='ascii').write(ascii_js(app, 'app.js'))

# pdf.js: lazily loaded PDF maker = jsPDF (MIT, header kept) + Readex Pro font (OFL) + report layout
ofl = open(f'{SRC}/fonts/OFL.txt', encoding='utf-8').read().strip()
assert '*/' not in ofl
bundle = (open(f'{SRC}/vendor/jspdf.umd.min.js', encoding='utf-8').read().rstrip() + '\n;\n' +
          '/*\nReadex Pro font, embedded below.\n' + ofl + '\n*/\n' +
          open(f'{SRC}/fonts/pdf-fonts.js', encoding='utf-8').read().rstrip() + '\n;\n' +
          open(f'{SRC}/pdf-report.js', encoding='utf-8').read())
open(f'{DIST}/pdf.js', 'w', encoding='ascii').write(ascii_js(bundle, 'pdf.js'))

# PDF reader for importing (pdf.js by Mozilla, Apache 2.0; licence header is in the files). Modules are always UTF-8.
shutil.copy(f'{SRC}/vendor/pdfread.mjs', f'{DIST}/pdfread.js')
shutil.copy(f'{SRC}/vendor/pdfread.worker.mjs', f'{DIST}/pdfread-worker.js')

for f in ['index.html', 'app.css', 'sw.js', 'manifest.webmanifest']:
    shutil.copy(f'{SRC}/{f}', f'{DIST}/{f}')
_sw = open(f'{DIST}/sw.js', encoding='utf-8').read()
assert _sw.count(STAMP) == 1
open(f'{DIST}/sw.js', 'w', encoding='utf-8').write(_sw.replace(STAMP, f"const RELEASED = '{TODAY}';"))
for f in ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']:
    shutil.copy(f'{SRC}/icons/{f}', f'{DIST}/{f}')
# handwriting font for the Signature opening animation (Great Vibes, SIL OFL 1.1) and its licence
shutil.copy(f'{SRC}/fonts/sign.woff2', f'{DIST}/sign.woff2')
shutil.copy(f'{SRC}/fonts/OFL-GreatVibes.txt', f'{DIST}/sign-font-license.txt')
# the Lime theme's two tiny fonts (Unbounded and Sora subsets, SIL OFL 1.1) and their licence
shutil.copy(f'{SRC}/fonts/brand-my.woff2', f'{DIST}/brand-my.woff2')
shutil.copy(f'{SRC}/fonts/brand-sp.woff2', f'{DIST}/brand-sp.woff2')
shutil.copy(f'{SRC}/fonts/OFL-Brand.txt', f'{DIST}/brand-font-license.txt')
# the Ledger's Notebook look: Caveat and Playfair Display subsets (SIL OFL 1.1) and their licence
shutil.copy(f'{SRC}/fonts/nb-hand.woff2', f'{DIST}/nb-hand.woff2')
shutil.copy(f'{SRC}/fonts/nb-serif.woff2', f'{DIST}/nb-serif.woff2')
shutil.copy(f'{SRC}/fonts/OFL-Notebook.txt', f'{DIST}/notebook-font-license.txt')

# checks
for f in ['app.js', 'pdf.js', 'sw.js']:
    r = subprocess.run(['node', '--check', f'{DIST}/{f}'], capture_output=True, text=True)
    assert r.returncode == 0, (f, r.stderr)
for f in ['pdfread.js', 'pdfread-worker.js']:
    r = subprocess.run(['node', '--input-type=module', '--check'], input=open(f'{DIST}/{f}', encoding='utf-8').read(), capture_output=True, text=True)
    assert r.returncode == 0, (f, r.stderr[:500])
sw = open(f'{DIST}/sw.js').read()
cached = re.findall(r"'([\w.-]+\.(?:html|css|js|webmanifest|png|woff2))'", sw)
for f in cached:
    assert os.path.exists(f'{DIST}/{f}'), f'service worker caches a missing file: {f}'
shipped = set(os.listdir(DIST))
assert shipped - set(cached) == {'sw.js', 'sign-font-license.txt', 'brand-font-license.txt', 'notebook-font-license.txt'}, shipped - set(cached)
ver_app = re.search(r"const VERSION = '([\d.]+)'", app).group(1)
ver_sw = re.search(r"const VERSION = '([\d.]+)'", sw).group(1)
assert ver_app == ver_sw, (ver_app, ver_sw)
for k in ('RELEASED', 'NOTES'):
    va = re.search(r"const %s = '([^']*)'" % k, app).group(1)
    vs = re.search(r"const %s = '([^']*)'" % k, sw).group(1)
    assert va == vs and va, (k, va, vs)
assert all(ord(c) < 128 for c in sw), 'sw.js must stay plain ASCII'
html = open(f'{DIST}/index.html').read()
for ref in re.findall(r'(?:href|src)="([\w.-]+)(?:\?[\w=]*)?"', html):
    assert os.path.exists(f'{DIST}/{ref}'), ref
assert 'ghp_' not in app and 'github_pat_' not in app.replace("placeholder=\"github_pat_…\"", ''), 'a token in the code?'

for f in sorted(os.listdir(DIST)):
    print(f'{os.path.getsize(f"{DIST}/{f}"):>10,}  {f}')
if os.path.exists(ZIP):
    os.remove(ZIP)
with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    for f in sorted(os.listdir(DIST)):
        z.write(f'{DIST}/{f}', f'My Spending/{f}')
print('version', ver_app, '| zip', f'{os.path.getsize(ZIP):,}', 'bytes')
