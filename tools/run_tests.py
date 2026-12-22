"""Build the app and run every test.

  python3 tools/run_tests.py              build, then run them all (about 15 minutes)
  python3 tools/run_tests.py test_swap    only some of them
  python3 tools/run_tests.py --serve      build and keep serving the test build at http://127.0.0.1:8790

Needs: Python 3.10+, node, Google Chrome at /usr/bin/google-chrome, and: pip install playwright pillow reportlab pypdf"""
import os, subprocess, sys, threading, time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIVE = 'https://github.com/myspending/my-spending'
TESTS = ['test_donation', 'test_security', 'test_prod', 'test_swap', 'test_ledger', 'test_update', 'test_theme', 'test_intros', 'test2', 'test3', 'test_sync', 'test_recover',
         'test_upgrade_sync', 'test_two_iphones', 'test_splash', 'test_ipad', 'test_fit', 'test_periods_dec12', 'test_import', 'test_big', 'test_merge']


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve(folder, port):
    s = ThreadingHTTPServer(('127.0.0.1', port), partial(Quiet, directory=folder))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def main():
    args = sys.argv[1:]
    subprocess.run([sys.executable, f'{ROOT}/tools/build.py'], check=True)
    serve(f'{ROOT}/dist/test', 8790)
    if '--serve' in args:
        print('http://127.0.0.1:8790  (Ctrl+C to stop)', flush=True)
        while True: time.sleep(3600)
    # the update test starts from the version that is live now
    old = f'{ROOT}/tests/old'
    if not os.path.exists(f'{old}/sw.js') and (not args or 'test_update' in args):
        subprocess.run(['git', 'clone', '-q', '--depth', '1', '--branch', 'main', LIVE, old], check=True)
    os.makedirs(f'{ROOT}/tests/out', exist_ok=True)
    bad = []
    for t in args or TESTS:
        t0 = time.time()
        with open(f'{ROOT}/tests/out/{t}.log', 'w') as log:
            code = subprocess.run([sys.executable, f'{ROOT}/tests/{t}.py'], stdout=log, stderr=subprocess.STDOUT).returncode
        text = open(f'{ROOT}/tests/out/{t}.log').read()
        failed = code != 0 or any(l.strip().startswith(('FAIL ', 'BAD ', 'ERR ')) for l in text.splitlines())
        print(f'{"FAIL" if failed else "ok  "} {t} ({time.time() - t0:.0f}s)', flush=True)
        if failed: bad.append(t)
    print('ALL PASSED' if not bad else 'FAILED: ' + ', '.join(bad), flush=True)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
