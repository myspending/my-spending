# Notes: decisions, rules, history

Read `README.md` first (what the app is, folders, build, tests, data, security).

- Branch `main` = the live site. Branch `dev` = this source. Nothing on `dev` is published by itself.
- New session: `git clone -b dev https://github.com/myspending/my-spending`, then `python3 tools/build.py` and `python3 tools/run_tests.py`.

## Rules

- This repository is public: no real data, no tokens, no personal remarks, in files or in commit messages.
- The owner's token and their private backup repository are off limits for development.
- The design is Apple-like and simple: plain words, big numbers, one main action per screen, no long texts.
- The owner decides on looks. For a new feature or a visible change, show pictures first unless they said to go ahead.
- Updates reach the phone only through Settings › Check for updates, which first makes a safety copy and syncs, and puts the data back if a new version damages it.
- Old expenses without USD/IQD values stay as they are.

## Decisions

- **Ledger**: one book per person, "Me & name". Their side is on the left, mine on the right. Totals in USD. A book can be ended (moves to Ended, out of the totals) and opened again.
- **Dinar**: always through USD at the market rate (IQWealth) or the owner's own rate, never the official rate. Iraqi card: 1,560 IQD for 1 USD, can be changed.
- **Donation**: the same idea as spending periods, without categories. The card shows the total in the period's currency with its USD and IQD value. Adding a donation before a period was started opens one. A donation saved offline gets its USD and IQD values when rates arrive (`donFill`; `pm: 'card'` remembers that it was paid with the Iraqi card).
- **My Card Limit**: from the bank's written rules for cash abroad, for each card: 2 withdrawals in 4 hours, 3 in 12 hours, 5 in a day, 7 in 3 days, 500,000 IQD a week, 2,000,000 IQD a month. The message does not say how a week and a month are counted, so a week is the last 7 days (the careful reading) and a month starts on the 1st; both can be changed, like every limit. The time to wait is the latest of all the limits. A usual withdrawal is 4,000 EGP: one tap saves it (two quick taps are one). A card is a name: something that looks like a card number is refused. The bank has the last word: it can refuse for reasons of its own.
- **Home**: four cards. "Cards behind" shows the other three as strips behind the front card; "Swipe" shows one card at a time with dots.
- **Categories when adding**: sorted by use (`catLists`): the most used in the last 2 months first, at most 11, the others under More. They come back by themselves when they are used. Settings › Categories › My order switches to a fixed order. With fewer than 12 expenses nothing is hidden.
- **Lime theme**: toasts and End buttons are lime with black text (red text for ending and deleting). Main buttons are black with lime text.
- Themes other than Classic can be removed from the list and added back.

## History

- **2.6.0** (Dec 23, 2026): My Card Limit; four cards on Home; long Arabic notes are cut at their end (they lost their start before).
- **2.5.1** (Dec 23, 2026): categories sorted by use, the unused ones under More, bigger icons (4 in a row), My order as a choice; icon guesses read whole words (an import gave Transportation the sports icon; corrected once by `fixIcons`), parking icon.
- **2.5.0** (Dec 22, 2026): My Donation; three cards on Home; Settings › Cards on Home; dinar amounts in expenses also go through USD at the market rate. A security review by two sides (one built, one attacked), see README: checks on everything that is loaded, content security policy, checksums of the app's files, test hook only in the test build, the backup repository is checked again for being private, no second copy of the token, spreadsheet formulas in CSV files, leftovers after Erase all data. Sync: an entry added to a period or book that another device removed is no longer lost (this bug was there since the first sync version), change times survive a wrong clock, an answer that arrives after Erase or Disconnect is ignored, two open tabs keep both changes. "Not saved" instead of "Saved" when the storage is full. Fixed four things that were drawn wrong since 2.3 (rate box, Connected line, category color dots, Insights bar). The project was tidied: tests in `tests/`, relative paths, README.
- **2.4.2**: own dinar rate, person card with IQD and EGP under USD, start date on books, lime toasts.
- **2.4.1**: Ledger card colors by direction, ended books.
- **2.4.0**: person card styles, switch animations, Themes page, more card colors and openings.
- **2.3.0**: My Ledger, USD and IQD values on expenses, Paid cash / Iraqi card, 12 themes.
- **Before 2.3.0**: spending periods, categories, insights, PDF and CSV, import from other apps, GitHub sync, iPad layout, openings, themes, the update button with its safety copy.

## Ideas not built

- A notification when a card can withdraw again: a web app needs a server for that. The countdown is in the app.
- A passcode when the app opens (a web app cannot use Face ID to lock itself).
