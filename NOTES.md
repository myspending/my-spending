# My Spending: developer notes (branch `dev`)

`main` is the live site (GitHub Pages: https://myspending.github.io/my-spending/).
`dev` holds the source, the build and the tests. Nothing on `dev` is deployed.

## What is where
- `app/`: the source. `src/00-core.js` … `src/12-boot.js` are joined into `app.js` by the build. Also `app.css`, `index.html`, `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/`, `vendor/`, `pdf-report.js`.
- `tools/`: `build.py`, the tests (`test*.py`, Playwright with Chrome), sample data (`seed2.js`), mockup scripts (`ledger_mock3.py` is the latest Ledger round), icon and intro scripts.

## Set up in a new session
```
git clone -b dev https://github.com/myspending/my-spending /home/claude/msdev
ln -sfn /home/claude/msdev/app /home/claude/ms2
ln -sfn /home/claude/msdev/tools /home/claude/build2
pip install playwright --break-system-packages        # Chrome: /usr/bin/google-chrome
# only for mockups (brand fonts at full size):
npm i --prefix /home/claude/enfonts @fontsource/unbounded
npm i --prefix /home/claude/fonts2 @fontsource/sora
```
The scripts use these absolute paths.

## Build, test, publish
- Build: `python3 /home/claude/build2/build.py` writes `/home/claude/dist2/My Spending/`. It stamps RELEASED with today's Cairo date and checks that VERSION and NOTES match in `app.js` and `sw.js`.
- Serve for tests: `python3 -m http.server 8790 --bind 127.0.0.1` in that folder. Restart it after every build (the build deletes the folder).
- Tests: test_update (needs the version now live copied to `/home/claude/build2/old-<version>`, taken from `main`; set OLD in the test), test_theme, test_intros, test2, test3, test_sync, test_recover, test_upgrade_sync, test_two_iphones, test_splash, test_ipad, test_fit, test_periods_dec12, test_import.
- Release: bump VERSION and NOTES in `src/00-core.js` and `sw.js`. Users update from Settings › Check for updates.
- Publish: clone `main` to `/home/claude/my-spending`, copy the files from the build folder over (keep `_headers`), commit, push a branch `update-X`, then push `update-X:main`. Wait for the Pages run, then check that `https://myspending.github.io/my-spending/sw.js?v=<new>` shows the new VERSION.

## Rules
- The user's GitHub token lives only on their device (localStorage `myspending.github.token` and the update safety copy). Never put it in files, backups, exports, commits or chat.
- Never open the private backup repo: it holds the user's real data. Never use real user data in tests or samples.
- Backups go to a private repo only; refuse a public one.
- Sync must never push deletions that wipe the remote copy after an erase.
- The user writes in Arabic and wants short answers. Show mockup pictures and get an OK before changing the app.

## Status (Dec 18, 2026)
- Live: 2.3.0 (published Dec 18). The user has not confirmed updating yet.
- 2.3.0 added: My Ledger (src/11-ledger.js: books per person, entries `I gave` / `they gave me`, settle all or part, four books looks, card behind or swipe, Ledger card color, totals in USD), per-expense USD/IQD values (`fx` on items; two save buttons Paid cash / Iraqi card; card rate 1,560 by default, Settings > Ledger > Dinar rate), Details totals (EGP/USD/IQD, only expenses with `fx`), Home Recent split into Today / Yesterday / Recent, 12 themes with Manage (hide/restore), sync and backup of the ledger (`S.ledger`, tombstones `del.b`, `del.e`).
- Dinar market rate: the app reads https://iraqsm.com/data/fx.json directly (IQWealth says its data files are free, no key, CORS open; cite "IQWealth (iraqsm.com)" with the date). A GitHub Action copy was tried and removed: iraqsm.com answers 403 to GitHub's servers. Not verified on the user's phone yet.
- To do next release: drop the dead mirror source (raw.githubusercontent.com .../rates/iqd.json) in IQD_SOURCES; when the market rate can't load, label the fallback rate as "online" (not market) and offer "your rate" in the Dinar rate sheet.
- Tests: tools/test_ledger.py covers 2.3. test_update.py: OLD = the version live before (copy it from `main`); its "newer" versions start at 2.4.x.
