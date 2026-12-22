"""Put everything in one ZIP for the owner: the ready app, this source and a start page.

  python3 tools/package.py        -> dist/My Spending <version>.zip      (run tools/build.py first)

Only files that git knows (or would add) go in, so test output and old copies stay out."""
import os, re, subprocess, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = f'{ROOT}/dist/My Spending'
VERSION = re.search(r"const VERSION = '([\d.]+)'", open(f'{APP}/sw.js', encoding='utf-8').read()).group(1)
assert f"const VERSION = '{VERSION}'" in open(f'{ROOT}/app/sw.js', encoding='utf-8').read(), 'build first'
OUT = f'{ROOT}/dist/My Spending {VERSION}.zip'
SECRET = re.compile(rb'(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{30,})')

files = subprocess.run(['git', 'ls-files', '-co', '--exclude-standard'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.splitlines()
files = sorted(f for f in set(files) if os.path.exists(f'{ROOT}/{f}'))
todo = [(f'{APP}/{f}', f'Ready app/{f}') for f in sorted(os.listdir(APP))] + [(f'{ROOT}/{f}', f'Source/{f}') for f in files]
with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    z.writestr('START HERE.txt', '\ufeff' + open(f'{ROOT}/tools/START HERE.txt', encoding='utf-8').read().replace('%VERSION%', VERSION))
    for src, name in todo:
        data = open(src, 'rb').read()
        assert not SECRET.search(data), f'something that looks like a token in {name}'
        z.writestr(name, data)
print(f'{os.path.relpath(OUT, ROOT)}: {len(todo) + 1} files, {os.path.getsize(OUT):,} bytes')
