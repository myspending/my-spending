"""Build My Spending.

  python3 tools/build.py

makes two copies of the same app (everything is flat, ready to upload to any static host):
  dist/My Spending/   the app to publish
  dist/test/          the same app plus the test hook (window.__ms) that the tests in tests/ use

It joins app/src/*.js into app.js, makes pdf.js (PDF maker, font and report layout), stamps the release date (today in
Cairo), writes the content security policy into index.html, and checks the result."""
import base64, datetime, glob, hashlib, os, re, shutil, subprocess, zoneinfo

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = f'{ROOT}/app'
OUT = f'{ROOT}/dist'
DIST = f'{OUT}/My Spending'
TEST = f'{OUT}/test'
STAMP = "const RELEASED = '';"
TODAY = datetime.datetime.now(zoneinfo.ZoneInfo('Africa/Cairo')).strftime('%Y-%m-%d')

# The only places the app may talk to. Keep this list in step with GH_API, RATE_SOURCES and IQD_SOURCES in app/src.
CONNECT = ["'self'", 'https://api.github.com/user', 'https://api.github.com/repos/', 'https://cdn.jsdelivr.net/npm/@fawazahmed0/',
           'https://latest.currency-api.pages.dev/v1/', 'https://open.er-api.com/v6/', 'https://iraqsm.com/data/']


def read(p):
    return open(p, encoding='utf-8').read()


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


def policy(html):
    """Content security policy: only our own files run, only the listed sites are contacted, nothing can be embedded."""
    scripts = re.findall(r'<script>(.*?)</script>', html, re.S)
    assert len(scripts) == 2, len(scripts)
    hashes = ["'sha256-%s'" % base64.b64encode(hashlib.sha256(s.encode('utf-8')).digest()).decode() for s in scripts]
    return '; '.join([
        "default-src 'none'", "script-src 'self' " + ' '.join(hashes), "style-src 'self' 'unsafe-inline'", "font-src 'self'",
        "img-src 'self' data: blob:", 'connect-src ' + ' '.join(CONNECT), "worker-src 'self'", "manifest-src 'self'",
        "base-uri 'none'", "form-action 'none'", "object-src 'none'", "frame-src 'none'"])


def stamp_sums(folder):
    """Write into sw.js what each of the app's files must be (SHA-256): the offline copy checks them. Call it again after changing a file."""
    p = f'{folder}/sw.js'
    sw = read(p)
    names = [f for f in re.findall(r"'([\w.-]+)'", re.search(r'const FILES = \[(.*?)\];', sw, re.S).group(1))]
    sums = {f: base64.b64encode(hashlib.sha256(open(f'{folder}/{f}', 'rb').read()).digest()).decode() for f in names}
    sw, n = re.subn(r'const SUMS = \{[^}]*\};', lambda m: 'const SUMS = {\n' + ',\n'.join(f"  '{k}': '{v}'" for k, v in sums.items()) + '\n};', sw)
    assert n == 1
    open(p, 'w', encoding='utf-8').write(sw)
    return sw


def build(dist, hook):
    shutil.rmtree(dist, ignore_errors=True)
    os.makedirs(dist)
    # app.js: all source parts in order (one function that opens in 00-core.js and closes in the last file)
    parts = sorted(glob.glob(f'{SRC}/src/*.js'))
    assert [os.path.basename(p)[:2] for p in parts] == [f'{i:02d}' for i in range(len(parts))], parts
    app = '\n'.join(read(p).rstrip() + '\n' for p in parts)
    assert app.lstrip().startswith('/*') and app.rstrip().endswith('})();')
    # the test hook stays out of the app that people use
    app, n = re.subn(r'/\* TEST HOOK \*/.*?/\* END TEST HOOK \*/\n', (lambda m: m.group(0)) if hook else '', app, flags=re.S)
    assert n == 1 and ('window.__ms' in app) == hook
    assert app.count(STAMP) == 1
    app = app.replace(STAMP, f"const RELEASED = '{TODAY}';")
    open(f'{dist}/app.js', 'w', encoding='ascii').write(ascii_js(app, 'app.js'))

    # pdf.js: loaded only when needed = jsPDF (MIT, header kept) + Readex Pro font (OFL) + report layout
    ofl = read(f'{SRC}/fonts/OFL.txt').strip()
    assert '*/' not in ofl
    bundle = (read(f'{SRC}/vendor/jspdf.umd.min.js').rstrip() + '\n;\n' + '/*\nReadex Pro font, embedded below.\n' + ofl + '\n*/\n' +
              read(f'{SRC}/fonts/pdf-fonts.js').rstrip() + '\n;\n' + read(f'{SRC}/pdf-report.js'))
    open(f'{dist}/pdf.js', 'w', encoding='ascii').write(ascii_js(bundle, 'pdf.js'))

    # PDF reader for importing (pdf.js by Mozilla, Apache 2.0; licence header is in the files). Modules are always UTF-8.
    shutil.copy(f'{SRC}/vendor/pdfread.mjs', f'{dist}/pdfread.js')
    shutil.copy(f'{SRC}/vendor/pdfread.worker.mjs', f'{dist}/pdfread-worker.js')
    shutil.copy(f'{SRC}/app.css', f'{dist}/app.css')
    shutil.copy(f'{SRC}/manifest.webmanifest', f'{dist}/manifest.webmanifest')
    html = read(f'{SRC}/index.html')
    assert html.count('%CSP%') == 1
    html = html.replace('%CSP%', policy(html))
    open(f'{dist}/index.html', 'w', encoding='utf-8').write(html)
    sw = read(f'{SRC}/sw.js')
    assert sw.count(STAMP) == 1
    sw = sw.replace(STAMP, f"const RELEASED = '{TODAY}';")
    open(f'{dist}/sw.js', 'w', encoding='utf-8').write(sw)
    for f in ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png']:
        shutil.copy(f'{SRC}/icons/{f}', f'{dist}/{f}')
    # fonts (all SIL OFL 1.1) and their licences: signature opening, logo lettering, Notebook look
    for a, b in [('sign.woff2', 'sign.woff2'), ('OFL-GreatVibes.txt', 'sign-font-license.txt'), ('brand-my.woff2', 'brand-my.woff2'), ('brand-sp.woff2', 'brand-sp.woff2'),
                 ('OFL-Brand.txt', 'brand-font-license.txt'), ('nb-hand.woff2', 'nb-hand.woff2'), ('nb-serif.woff2', 'nb-serif.woff2'), ('OFL-Notebook.txt', 'notebook-font-license.txt')]:
        shutil.copy(f'{SRC}/fonts/{a}', f'{dist}/{b}')
    shutil.copy(f'{SRC}/vendor/lucide-LICENSE.txt', f'{dist}/icons-license.txt')
    shutil.copy(f'{SRC}/_headers', f'{dist}/_headers')          # for hosts that read it (Netlify, Cloudflare); GitHub Pages does not
    sw = stamp_sums(dist)
    check(dist, app, sw, html)
    return re.search(r"const VERSION = '([\d.]+)'", app).group(1)


def check(dist, app, sw, html):
    for f in ['app.js', 'pdf.js', 'sw.js']:
        r = subprocess.run(['node', '--check', f'{dist}/{f}'], capture_output=True, text=True)
        assert r.returncode == 0, (f, r.stderr)
    for f in ['pdfread.js', 'pdfread-worker.js']:
        r = subprocess.run(['node', '--input-type=module', '--check'], input=read(f'{dist}/{f}'), capture_output=True, text=True)
        assert r.returncode == 0, (f, r.stderr[:500])
    cached = re.findall(r"'([\w.-]+)'", re.search(r'const FILES = \[(.*?)\];', sw, re.S).group(1))
    for f in cached:
        assert os.path.exists(f'{dist}/{f}'), f'service worker caches a missing file: {f}'
    shipped = set(os.listdir(dist))
    assert shipped - set(cached) == {'sw.js', 'sign-font-license.txt', 'brand-font-license.txt', 'notebook-font-license.txt', 'icons-license.txt', '_headers'}, shipped - set(cached)
    assert len(re.findall(r"^  '[\w.-]+': '[\w+/]{43}='", sw, re.M)) == len(cached), 'sw.js must have a checksum for every file'
    for k in ('VERSION', 'RELEASED', 'NOTES'):
        va, vs = (re.search(r"const %s = '([^']*)'" % k, t).group(1) for t in (app, sw))
        assert va == vs and va, (k, va, vs)
    assert all(ord(c) < 128 for c in sw), 'sw.js must stay plain ASCII'
    for ref in re.findall(r'(?:href|src)="([\w.-]+)(?:\?[\w=]*)?"', html):
        assert os.path.exists(f'{dist}/{ref}'), ref
    # security: no secrets in the code, no inline event handlers, no code from text, every address the app contacts is allowed
    assert not re.search(r'(ghp_|github_pat_)[A-Za-z0-9]{8,}', app + html + sw), 'a token in the code?'
    assert not re.search(r'<[^>]*\son[a-z]+\s*=', app + html), 'an inline event handler?'
    assert not re.search(r'\beval\(|new Function\(|document\.write\(', app), 'code made from text?'
    for u in re.findall(r"url: '(https://[^']+)'", app) + [re.search(r"GH_API = '([^']+)'", app).group(1) + '/repos/x']:
        assert any(u.startswith(c) for c in CONNECT[1:]), f'the security policy does not allow {u}'


if __name__ == '__main__':
    v = build(DIST, hook=False)
    build(TEST, hook=True)
    size = sum(os.path.getsize(f'{DIST}/{f}') for f in os.listdir(DIST))
    print(f'My Spending {v} ({TODAY}): {len(os.listdir(DIST))} files, {size:,} bytes -> {os.path.relpath(DIST, ROOT)} and {os.path.relpath(TEST, ROOT)}')
