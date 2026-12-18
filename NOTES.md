# My Spending: developer notes (branch `dev`)

`main` is the live site (GitHub Pages: https://myspending.github.io/my-spending/).
`dev` holds the source, the build and the tests. Nothing on `dev` is deployed.

## What is where
- `app/`: the source. `src/00-core.js` … `src/11-boot.js` are joined into `app.js` by the build. Also `app.css`, `index.html`, `sw.js`, `manifest.webmanifest`, `icons/`, `fonts/`, `vendor/`, `pdf-report.js`.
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
- Live: 2.2.3 (Lime theme, Lime card, Lime opening animation, new icon).
- Next: the Ledger (debt books). Round 3 mockups (`tools/ledger_mock3.py`) are waiting for the user's OK:
  - Open it by tapping the card behind the spending card, or by swiping the card. Chosen in Settings › Ledger.
  - Ledger card color in Settings: the spending card's colors, plus Black (default).
  - One book per person, "Me & <name>", no avatars. Left column: the other person. Right column: Me. Each shows what that side gets back: the total in USD on top, then each currency. A net line below.
  - Entries: "I gave <name>" or "<name> gave me". Tap the circle to settle: all of it, or part (the rest stays open). Settled entries move to "Settled", crossed out.
  - Totals always in USD. IQD always goes through USD.
  - Rates: EGP and USD from the app's current source. USD to IQD from IQWealth's public file https://iraqsm.com/data/fx.json (no key; free with credit to IQWealth; 60 minutes delayed). Show "IQWealth" by the rate. Check whether the phone can fetch it directly (CORS); if not, a daily GitHub Action copies it into the repo.
  - New expenses keep their USD and IQD values (EGP to USD to IQD) from the moment they are added, shown in Add and in the expense details. Old expenses stay as they are.
