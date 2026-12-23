# My Spending

A personal money app for iPhone and iPad: a Home Screen web app (PWA) with no server and no accounts. Four cards on Home:

- **My Spending**: expenses in periods that the user starts and ends (not calendar months).
- **My Ledger**: who owes whom, one "book" per person ("Me & Ahmed").
- **My Donation**: donations in periods, in any currency, with the total also in USD and IQD.
- **My Card Limit**: the owner's bank cards, how much each one can still withdraw, and a countdown to when it can withdraw again.

Live: https://myspending.github.io/my-spending/ (GitHub Pages, branch `main` of `myspending/my-spending`). This folder is the source (branch `dev`).

If you are an AI or a developer who takes this over: read this file, then `NOTES.md` (decisions and history). Everything needed to change, test and publish the app is here. There is no other hidden source.

## Folders

| Path | What |
|---|---|
| `app/` | The source. `src/00-core.js` to `src/14-boot.js` are joined in order into one `app.js` (one function, plain JavaScript, no framework). `app.css`, `index.html`, `sw.js` (offline and updates), `pdf-report.js`, `fonts/`, `icons/`, `vendor/` (jsPDF 4.2.1, pdf.js 4.10.38) |
| `tools/build.py` | Makes `dist/My Spending/` (the app to publish) and `dist/test/` (the same with a test hook), and checks the result |
| `tools/run_tests.py` | Builds and runs all tests (`--serve` keeps the test build on http://127.0.0.1:8790) |
| `tools/icons.py` | Draws the app icon again |
| `tools/package.py` | Puts the ready app and this source in one ZIP for the owner |
| `tests/` | Browser tests (Playwright with Chrome) with invented sample data, `shots.py` for pictures of the screens |

| Source file | Holds |
|---|---|
| `00-core.js` | version, release notes, icons, colors, themes, text helpers (`esc`), money and date formats |
| `01-data.js` | the data shape, **checking of everything that is loaded** (`normalize`), saving, change times for sync, exchange rates |
| `02-ui.js` | pages, sheets, toasts, undo, headers, tab bar |
| `03-home.js` | Home, the four cards (behind or swipe), recent lists |
| `04-add.js` | the add/edit sheet for expenses and donations, currency picker, categories |
| `05-periods.js`, `06-insights.js` | periods, details, compare, insights |
| `07-settings.js` | Settings and its pages, Help |
| `08-backup.js` | backup file, CSV, GitHub sync (merge, conflicts, privacy checks) |
| `09-import.js` | import from CSV or PDF of other apps |
| `10-pdf.js` | PDF reports (layout in `pdf-report.js`) |
| `11-ledger.js` | My Ledger, dinar rates, USD/IQD values of an amount (`fxFor`) |
| `12-donate.js` | My Donation |
| `13-limit.js` | My Card Limit: the bank's rules (`limCalc`, `limState`), the countdown (`limTick`), its pages and sheets |
| `14-boot.js` | taps (`data-act` → action map `A`), opening animation, update button, start |

## Build, test, publish

Needs Python 3.10+, Node, Google Chrome, and `pip install playwright pillow reportlab pypdf`.

```
python3 tools/build.py                 # -> dist/My Spending and dist/test
python3 tools/run_tests.py             # build and run everything (about 15 minutes)
python3 tools/run_tests.py test_prod   # one test
```

To release: raise `VERSION` and rewrite `NOTES` in **both** `app/src/00-core.js` and `app/sw.js` (parts are separated by `|`), build, run all tests, copy **all** files of `dist/My Spending/` over the files on branch `main` (unchanged: `sw.js` holds their checksums), commit, push. Then commit the source on `dev`, and push the same commit as a branch `source-<version>` (`source-2.6.0`). The user taps Settings › Check for updates. `tests/old/` is the test build of the version that is live (made by `run_tests.py` from that branch); delete it after each release so the update test starts from the new one.

It is all static files, so any static host works (`_headers` adds a few security headers on Netlify and Cloudflare Pages; GitHub Pages ignores it). A new address means a new empty app on the phone: save a backup file first and restore it there (data belongs to the address).

## Data

Everything is one JSON object in `localStorage['myspending.data.v1']`:

```
{ v: 2, createdAt,
  categories: [{ id, name, icon, color, hidden (= kept under More), u }],
  periods: [{ id, name, start, end | null, currency, u, items: [{ id, amt, cat, note, ts, c, u, oc?, oa?, rate?, fx?, imp? }] }],
  ledger: { books: [{ id, name, col, c, end?, u }], entries: [{ id, b, dir: 'out'|'in', amt, cur, note, ts, c, paid?, pd?, u }] },
  don: { periods: [ same as periods; items have no cat ] },
  lim: { cards: [{ id, name, col, c, u, pre? }], outs: [{ id, k, amt, cur, iqd, x?, ts, c, u }], rules: { n, week, month, wk, mo, amt, cur, f, u } },
  settings: { ... see defSettings() },
  sync: { del: { i, p, c, b, e, d, g, k, w: { id: time deleted } }, orderU, setU } }
```

- `amt` is in hundredths of the period's currency. `oc`/`oa`/`rate`: original currency, original amount, rate used. `ts` is the day (at noon), `c` when it was added, `u` when it last changed.
- Exactly one spending period is open (`end: null`). Donations: none before the first start, then exactly one.
- `fx` is the value in USD and IQD, kept from the day it was saved: `{ m: 'cash'|'card', c, ru, mq, cq, usd, iqd }`. Expenses from before version 2.3 have none and stay that way.
- Ledger `dir`: `out` = I gave, `in` = they gave me.
- `lim`: bank cards (`name` only, never a card number; `pre` = dinars withdrawn that month before the app knew the card), withdrawals (`k` = card, `ts` = the exact time, `iqd` = whole dinars, an estimate unless `x` is 1) and one set of bank limits for all cards: `n` = pairs of withdrawals and hours, `week` and `month` in dinars (0 = no limit), `wk`/`mo` = how the bank counts a week and a month, `amt`/`cur` = the usual withdrawal, `f` = the bank's own number compared with the estimate. The limits carry their own `u`, so a device with an older version cannot reset them.
- Other keys: `myspending.ui.v1` (small screen preferences), `myspending.update.v1` (while updating), `myspending.github.token` (the token, only there), IndexedDB `myspending-safety` (copy of the data made before an update).

## Money rules

- Rates come from currency-api (jsDelivr, then its mirror), then ExchangeRate-API. The **dinar never uses the official rate** while a market rate is known: it goes through USD at the user's own rate if set (`iqdMine`), else the market rate of IQWealth (https://iraqsm.com/data/fx.json, free to use; name the source and its date), else the online rate.
- Two ways to pay: "Paid cash" (market rate) and "Iraqi card" (`cardRate`, 1,560 IQD for 1 USD, can be changed).
- Ledger totals are in USD.
- Withdrawals (My Card Limit) are not expenses. Their dinars are estimated at the Iraqi card rate until the owner writes the number from the bank's message; the latest such number also corrects the next estimates.

## Sync

Optional. One file, `my-spending-backup.json`, in the user's own **private** repository, written with a fine-grained token limited to that repository (Contents: read and write). `ghSync()` reads it, merges (`mergeStates`: everything from both sides, newest `u` wins, deletions kept as tombstones in `sync.del`; a deleted period or book comes back if another device added something to it meanwhile; `nextStamp` makes every change later than all changes the data has seen, so a wrong clock on one device cannot undo later work), saves back if something changed, and retries when another device was faster. It runs 2 seconds after a change, when the app opens, and every 15 seconds while it is open (`ETag`, so an unchanged file costs nothing). "Erase all data" disconnects first, so it can never empty the copy on GitHub.

## Security: what protects what

1. **Nothing from outside is trusted.** Data from this device, a backup file, GitHub, Undo or an import goes through `normalize()`: known fields only, right type, limited length and range; ids become plain letters and digits (`safeId`). Text is written into the page with `esc()`.
2. **Content security policy** in `index.html` (made by the build): only the app's own files run, no inline code, no code from text, no plugins or frames, and connections only to GitHub's API, the three rate services and IQWealth. The build fails if the code contacts any other address, has an inline handler, or contains something that looks like a token.
3. **The GitHub token** is on the device only (during an update also in the safety copy, and removed from it right after), is sent only to `api.github.com`, only for the connected repository, and is never in backups, exports, the synced file or logs. The connection details in a backup file are ignored. A token that can open every repository gets a warning.
4. **The backup repository must be private.** This is checked when connecting and again every 6 hours; if it became public, nothing more is sent and the app says so.
5. The app refuses to run inside another page. Links open without a way back to the app. The service worker serves only this app's folder and keeps only the app's own files. It holds a SHA-256 of each one (`SUMS`, written by the build): a damaged download is not installed, and a saved copy that something else changed is not run but downloaded again.
6. CSV exports write `=`, `+`, `-`, `@` at the start of a text as plain text.
7. The test hook (`window.__ms`) is only in `dist/test`.

Known limits: the data is kept in `localStorage`, which holds about 5 MB (more than 20,000 entries); if a save ever fails, every message says "Not saved" and tells what to do, and an update is refused. Someone who can open the unlocked phone can open the app (a web app cannot ask for Face ID); data in the browser's storage is protected by the phone, not encrypted by the app; other pages on the same address (`myspending.github.io/...`) can read the browser's storage of this app when both are opened in the same browser (apps on the iPhone Home Screen each have their own storage), so only put trusted apps there, or give them another address; whoever controls the GitHub account controls the app and the backup, so two-factor sign-in matters.

**Never** put real user data or tokens in this repository (it is public), in tests or in pictures. Never open the private backup repository for development.

## Tests

`test_limit` My Card Limit: 4,000 random cases against a second calculation, the countdown with a clock moved by hand, every button · `test_donation` My Donation · `test_security` hostile files and synced data, token, exports, erase, embedding · `test_prod` the published build with the policy on, main flows, offline · `test_ledger`, `test_swap` ledger and cards · `test_update` the update button, also when it is interrupted or a version damages data · `test_sync`, `test_two_iphones`, `test_upgrade_sync`, `test_recover` sync and recovery · `test2`, `test3` spending, periods, PDF, import · `test_import` files shaped like exports of other apps · `test_big` years of data · `test_cats` the order of the categories · `test_merge` random changes on several devices, synced in random order: they must agree and nothing may be lost · `test_theme`, `test_intros`, `test_splash`, `test_ipad`, `test_fit`, `test_periods_dec12`.

They run in Chrome sized like an iPhone. `tests/webkit_check.py` (needs a Linux WebKit, see its first lines) runs the published build in WebKit, the engine that Safari uses; run it before every release. Neither is a real iPhone.

## Licences

App code: made for its owner. Libraries and fonts keep their licences: jsPDF (MIT), pdf.js (Apache 2.0), Lucide icons (ISC, some from Feather, MIT), Readex Pro, Great Vibes, Unbounded, Sora, Caveat and Playfair Display (SIL OFL 1.1). The texts are in `app/vendor/` and `app/fonts/`.
