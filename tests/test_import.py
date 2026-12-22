"""Import tests with files shaped like real exports from popular spending apps."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))   # this folder
ROOT = os.path.dirname(HERE)                         # the project folder
import asyncio, json, os, time, codecs
from playwright.async_api import async_playwright
exec(open(HERE + '/test2.py').read().split("async def main():")[0])
D = HERE + '/imp'
os.makedirs(D, exist_ok=True)


def w(name, text, enc='utf-8', bom=False):
    path = f'{D}/{name}'
    data = text.encode(enc)
    if bom and enc == 'utf-8':
        data = codecs.BOM_UTF8 + data
    if enc == 'utf-16-le':
        data = codecs.BOM_UTF16_LE + data
    open(path, 'wb').write(data)
    return path


# expected rows: (date, amount, category, note, currency)
CASES = []
CASES.append(dict(name='Monefy', file=w('monefy.csv', """date,account,category,amount,currency,converted amount,currency,description
01/11/2026,Cash,Food,-120.50,EGP,-120.50,EGP,Lunch
01/11/2026,Cash,Salary,15000,EGP,15000,EGP,
02/11/2026,Bank,Transport,-45,EGP,-45,EGP,Uber
03/11/2026,Cash,Bills,"-1,250.00",EGP,"-1,250.00",EGP,Electricity
05/11/2026,Cash,Food,-89.75,EGP,-89.75,EGP,
13/11/2026,Cash,Gifts,-500,EGP,-500,EGP,Birthday
"""), summary={'Rows in the file': 6, 'Expenses found': 5, 'Income (skipped)': 1}, new_cats={'Food', 'Gifts'},
    rows=[('2026-11-01', 120.50, 'Food', 'Lunch', 'EGP'), ('2026-11-02', 45, 'Transport', 'Uber', 'EGP'), ('2026-11-03', 1250, 'Bills', 'Electricity', 'EGP'),
          ('2026-11-05', 89.75, 'Food', '', 'EGP'), ('2026-11-13', 500, 'Gifts', 'Birthday', 'EGP')]))
CASES.append(dict(name='Money Manager', file=w('money-manager.csv', """Date,Account,Category,Subcategory,Note,EGP,Income/Expense,Description,Amount,Currency
11/20/2026 13:45,Cash,Food,Lunch,Pizza,250,Exp.,,250,EGP
11/21/2026 09:00,Card,Transportation,,Fuel,600,Exp.,,600,EGP
11/22/2026 10:00,Cash,Salary,,,20000,Income,,20000,EGP
11/23/2026 18:30,Cash,Transfer,,,1000,Transfer-Out,,1000,EGP
11/25/2026 20:10,Cash,Food,Groceries,Carrefour,"1,320.40",Exp.,,"1,320.40",EGP
"""), summary={'Rows in the file': 5, 'Expenses found': 3, 'Income (skipped)': 1, 'Transfers (skipped)': 1}, new_cats={'Food', 'Transportation'},
    rows=[('2026-11-20', 250, 'Food', 'Pizza', 'EGP'), ('2026-11-21', 600, 'Transportation', 'Fuel', 'EGP'), ('2026-11-25', 1320.40, 'Food', 'Carrefour', 'EGP')]))
CASES.append(dict(name='Spendee', file=w('spendee.csv', """Date,Wallet,Type,Category name,Amount,Currency,Note,Labels,Author
2026-10-02T08:15:00+00:00,Main,Expense,Food & Drink,-75.5,EGP,Coffee,,me
2026-10-02T13:00:00+00:00,Main,Income,Salary,18000,EGP,,,me
2026-10-04T19:45:00+00:00,Main,Expense,Shopping,-899,EGP,Shoes,,me
2026-10-06T10:00:00+00:00,Main,Expense,Transport,-60,USD,Taxi in Dubai,,me
"""), summary={'Rows in the file': 4, 'Expenses found': 3, 'Income (skipped)': 1}, new_cats={'Food & Drink'},
    rows=[('2026-10-02', 75.5, 'Food & Drink', 'Coffee', 'EGP'), ('2026-10-04', 899, 'Shopping', 'Shoes', 'EGP'), ('2026-10-06', 60, 'Transport', 'Taxi in Dubai', 'USD')]))
CASES.append(dict(name='Wallet (BudgetBakers)', file=w('wallet.csv', """account;category;currency;amount;ref_currency_amount;type;payment_type;payment_type_local;note;date;gps_latitude;gps_longitude;gps_accuracy_in_meters;warranty_in_month;transfer;payee;labels;envelope_id;custom_category
Cash;Groceries;EGP;-430.00;-430.00;Expenses;CASH;Cash;Weekly;2026-09-05T10:20:00.000Z;;;;0;false;Spinneys;;1000;false
Cash;Restaurant, fast-food;EGP;-210.00;-210.00;Expenses;CASH;Cash;;2026-09-06T21:00:00.000Z;;;;0;false;KFC;;1001;false
Cash;Transfer;EGP;-2000.00;-2000.00;Expenses;TRANSFER;Transfer;;2026-09-07T09:00:00.000Z;;;;0;true;;;20001;false
Bank;Wage, invoices;EGP;20000.00;20000.00;Income;TRANSFER;Bank transfer;;2026-09-08T09:00:00.000Z;;;;0;false;;;5000;false
"""), summary={'Rows in the file': 4, 'Expenses found': 2, 'Income (skipped)': 1, 'Transfers (skipped)': 1}, new_cats={'Restaurant, fast-food'},
    rows=[('2026-09-05', 430, 'Groceries', 'Weekly', 'EGP'), ('2026-09-06', 210, 'Restaurant, fast-food', 'KFC', 'EGP')]))
CASES.append(dict(name='Money Lover', file=w('money-lover.csv', """Id;Date;Category;Amount;Currency;Note;Wallet
1;02/08/2026;Food & Beverage;-150;EGP;Lunch;Cash
2;03/08/2026;Bills & Utilities;-900;EGP;Internet;Cash
3;03/08/2026;Salary;25000;EGP;;Bank
4;10/08/2026;Food & Beverage;-60;EGP;;Cash
"""), summary={'Rows in the file': 4, 'Expenses found': 3, 'Income (skipped)': 1}, new_cats={'Food & Beverage', 'Bills & Utilities'},
    rows=[('2026-08-02', 150, 'Food & Beverage', 'Lunch', 'EGP'), ('2026-08-03', 900, 'Bills & Utilities', 'Internet', 'EGP'), ('2026-08-10', 60, 'Food & Beverage', '', 'EGP')]))
CASES.append(dict(name='1Money', file=w('1money.csv', """DATE,TYPE,FROM ACCOUNT,TO ACCOUNT / TO CATEGORY,AMOUNT,CURRENCY,AMOUNT 2,CURRENCY 2,TAGS,NOTES
7/14/26,Expense,Cash,Groceries,320,EGP,,,,Fruit
7/15/26,Expense,Cash,Eating out,180,EGP,,,,
7/16/26,Income,Salary,Cash,20000,EGP,,,,
7/16/26,Transfer,Cash,Bank,1000,EGP,1000,EGP,,
7/18/26,Expense,Card,Health,450,EGP,,,,Pharmacy
"""), summary={'Rows in the file': 5, 'Expenses found': 3, 'Income (skipped)': 1, 'Transfers (skipped)': 1}, new_cats={'Eating out'},
    rows=[('2026-07-14', 320, 'Groceries', 'Fruit', 'EGP'), ('2026-07-15', 180, 'Eating out', '', 'EGP'), ('2026-07-18', 450, 'Health', 'Pharmacy', 'EGP')]))
CASES.append(dict(name='Bluecoins', file=w('bluecoins.csv', """Type,Date,Item or Payee,Amount,Currency,ConversionRate,Parent Category,Category,Account Type,Account,Notes,Label,Status,Split
e,2026-06-03 12:00,Carrefour,-540.00,EGP,1,Food,Groceries,Cash,Cash,,,,
e,2026-06-05 18:30,Netflix,-150.00,EGP,1,Entertainment,Subscriptions,Bank,Card,monthly,,,
i,2026-06-01 09:00,Company,20000.00,EGP,1,Income,Salary,Bank,Card,,,,
t,2026-06-07 10:00,(Transfer),-1000.00,EGP,1,(Transfer),(Transfer),Cash,Cash,,,,
t,2026-06-07 10:00,(Transfer),1000.00,EGP,1,(Transfer),(Transfer),Bank,Card,,,,
"""), summary={'Rows in the file': 5, 'Expenses found': 2, 'Income (skipped)': 1, 'Transfers (skipped)': 2}, new_cats={'Subscriptions'},
    rows=[('2026-06-03', 540, 'Groceries', 'Carrefour', 'EGP'), ('2026-06-05', 150, 'Subscriptions', 'monthly', 'EGP')]))
CASES.append(dict(name='Toshl', file=w('toshl.csv', """Date,Account,Category,Tags,Expense amount,Income amount,Currency,In main currency,Main currency,Description
05/05/2026,Cash,Food & drinks,,85.00,,EGP,85.00,EGP,Lunch
06/05/2026,Cash,Salary,,,15000.00,EGP,15000.00,EGP,
07/05/2026,Cash,Transport,,40.00,,EGP,40.00,EGP,Bus
"""), summary={'Rows in the file': 3, 'Expenses found': 2, 'Income (skipped)': 1}, new_cats={'Food & drinks'},
    rows=[('2026-05-05', 85, 'Food & drinks', 'Lunch', 'EGP'), ('2026-05-07', 40, 'Transport', 'Bus', 'EGP')]))
CASES.append(dict(name='Arabic Excel (UTF-16, tabs, Arabic digits)', file=w('arabic-excel.txt', "التاريخ\tالبيان\tالصنف\tالمبلغ\n٢٠٢٦/٠٤/٠٥\tخبز\tبقالة\t٢٥٫٥٠\n٢٠٢٦/٠٤/٠٦\tبنزين\tوقود\t٤٥٠\n٢٠٢٦/٠٤/٠٧\tدواء\tصحة\t١٢٠\n", enc='utf-16-le'),
    summary={'Rows in the file': 3, 'Expenses found': 3}, new_cats={'بقالة', 'وقود', 'صحة'},
    rows=[('2026-04-05', 25.5, 'بقالة', 'خبز', 'EGP'), ('2026-04-06', 450, 'وقود', 'بنزين', 'EGP'), ('2026-04-07', 120, 'صحة', 'دواء', 'EGP')]))
CASES.append(dict(name='Arabic CSV in Windows-1256', file=w('arabic-1256.csv', "التاريخ,المبلغ,الفئة,ملاحظة\n15/03/2026,150,مطاعم,غداء\n16/03/2026,75,مواصلات,\n", enc='cp1256'),
    summary={'Rows in the file': 2, 'Expenses found': 2}, new_cats={'مطاعم', 'مواصلات'},
    rows=[('2026-03-15', 150, 'مطاعم', 'غداء', 'EGP'), ('2026-03-16', 75, 'مواصلات', '', 'EGP')]))
CASES.append(dict(name='Dinar amounts with dots for thousands', file=w('iqd.csv', """Date,Category,Amount,Note
2026-02-01,Food,25.000,Lunch
2026-02-02,Rent,1.500.000,February rent
2026-02-03,Transport,5.000,Taxi
"""), summary={'Rows in the file': 3, 'Expenses found': 3}, new_cats={'Food', 'Rent'},
    rows=[('2026-02-01', 25000, 'Food', 'Lunch', 'EGP'), ('2026-02-02', 1500000, 'Rent', 'February rent', 'EGP'), ('2026-02-03', 5000, 'Transport', 'Taxi', 'EGP')]))
CASES.append(dict(name='Decimal comma, sep= line, dd.mm.yyyy', file=w('euro.csv', "sep=;\nDate;Category;Amount;Note\n15.01.2026;Groceries;1.234,56;Big shop\n16.01.2026;Coffee;3,50;\n17.01.2026;Fuel;45,00;\n"),
    summary={'Rows in the file': 3, 'Expenses found': 3}, new_cats=set(),
    rows=[('2026-01-15', 1234.56, 'Groceries', 'Big shop', 'EGP'), ('2026-01-16', 3.5, 'Coffee', '', 'EGP'), ('2026-01-17', 45, 'Fuel', '', 'EGP')]))
CASES.append(dict(name='Bank style: Debit/Credit, currency in amounts', file=w('bank.csv', """Transaction Date,Merchant,Debit,Credit,Balance
2025-12-05,Vodafone,EGP 300.00,,EGP 9700.00
2025-12-06,Salary,,EGP 15000.00,EGP 24700.00
2025-12-07,Amazon,$15.00,,EGP 24000.00
"""), summary={'Rows in the file': 3, 'Expenses found': 2, 'Income (skipped)': 1}, new_cats=set(),
    rows=[('2025-12-05', 300, 'Other', 'Vodafone', 'EGP'), ('2025-12-07', 15, 'Other', 'Amazon', 'USD')]))
CASES.append(dict(name='No header row', file=w('noheader.csv', """2025-11-01,Groceries,120.00,Carrefour
2025-11-02,Coffee,45.50,Latte
2025-11-03,Groceries,300.00,Spinneys
2025-11-04,Transport,60.00,Uber
"""), summary={'Rows in the file': 4, 'Expenses found': 4}, new_cats=set(),
    rows=[('2025-11-01', 120, 'Groceries', 'Carrefour', 'EGP'), ('2025-11-02', 45.5, 'Coffee', 'Latte', 'EGP'), ('2025-11-03', 300, 'Groceries', 'Spinneys', 'EGP'), ('2025-11-04', 60, 'Transport', 'Uber', 'EGP')]))
CASES.append(dict(name='Quotes, commas and line breaks in notes (BOM, CRLF)', file=w('quoted.csv', '"Date","Category","Amount","Note"\r\n"2025-10-10","Shopping","1,999.00","Shoes, size 42"\r\n"2025-10-11","Gifts","250","Flowers\nfor mom"\r\n', bom=True),
    summary={'Rows in the file': 2, 'Expenses found': 2}, new_cats={'Gifts'},
    rows=[('2025-10-10', 1999, 'Shopping', 'Shoes, size 42', 'EGP'), ('2025-10-11', 250, 'Gifts', 'Flowers for mom', 'EGP')]))
CASES.append(dict(name='Arabic headers, Arabic month names, Type column in Arabic', file=w('arabic-type.csv', """التاريخ,النوع,الفئة,المبلغ,ملاحظات
5 سبتمبر 2025,مصروف,ملابس,"1,200",قميص
6 سبتمبر 2025,دخل,راتب,"20,000",
7 سبتمبر 2025,مصروف,مطعم,350,عشاء
8 سبتمبر 2025,تحويل,بنك,"5,000",
"""), summary={'Rows in the file': 4, 'Expenses found': 2, 'Income (skipped)': 1, 'Transfers (skipped)': 1}, new_cats={'ملابس', 'مطعم'},
    rows=[('2025-09-05', 1200, 'ملابس', 'قميص', 'EGP'), ('2025-09-07', 350, 'مطعم', 'عشاء', 'EGP')]))


def summary_of(text):
    out = {}
    for k in ['Rows in the file', 'Expenses found', 'Already in the app (skipped)', 'Income (skipped)', 'Transfers (skipped)', 'No date or amount (skipped)', 'Will be imported']:
        m = re.search(re.escape(k) + r'\s*\n?\s*([\d,]+)', text)
        if m:
            out[k] = int(m.group(1).replace(',', ''))
    return out


import re


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx = await new_ctx(b)
        pg = await ctx.new_page()
        watch(pg, 'import')
        await pg.goto(URL)
        await pg.wait_for_selector('.ob')
        for c in CASES:
            print(c['name'])
            await pg.evaluate("window.__ms.state = window.__seed2({ months: 0 })")
            await pg.evaluate("window.__ms.go('importer')")
            await pg.wait_for_selector('[data-act="importPick"]')
            await pick_file(pg, '[data-act="importPick"]', c['file'])
            try:
                await pg.wait_for_selector('[data-act="importGo"]', timeout=8000)
            except Exception:
                txt = await pg.inner_text('#layer')
                check(False, f"{c['name']}: preview didn't open ({txt.strip()[:120]})")
                await pg.evaluate("document.querySelectorAll('#layer .sheet').forEach(()=>{})")
                continue
            text = await pg.inner_text('#view')
            sm = summary_of(text)
            exp = dict(c['summary'])
            okk = all(sm.get(k) == v for k, v in exp.items())
            check(okk, f"summary {sm}")
            if c['name'].startswith('Monefy'):
                await shot(pg, 'imp_preview_monefy', full=True)
            await pg.click('[data-act="importMode"][data-v="monthly"]')
            await pg.click('[data-act="importGo"]')
            await pg.wait_for_timeout(350)
            s = await st(pg)
            cats = {x['id']: x['name'] for x in s['categories']}
            items = []
            for per in s['periods']:
                for it in per['items']:
                    if it.get('imp'):
                        cur = it.get('oc') or per['currency']
                        amt = (it['oa'] if it.get('oc') else it['amt']) / 100
                        items.append((time.strftime('%Y-%m-%d', time.localtime(it['ts'] / 1000)), round(amt, 2), cats[it['cat']], it['note'], cur))
            items.sort()
            want = sorted((d, round(a, 2), cat, n, cu) for d, a, cat, n, cu in c['rows'])
            check(items == want, f"entries match exactly ({len(items)})" if items == want else f"entries differ:\n      got  {items}\n      want {want}")
            created = set(cats.values()) - {'Fuel', 'Groceries', 'Restaurants', 'Coffee', 'Transport', 'Shopping', 'Bills', 'Health', 'Leisure', 'Education', 'Home', 'Other'}
            check(created == c['new_cats'], f"new categories {sorted(created)}")
            imp_periods = [x for x in s['periods'] if x.get('imp')]
            months = sorted({w_[0][:7] for w_ in want})
            check(len(imp_periods) == len(months), f"{len(imp_periods)} new monthly period(s) for {months}")
            usd = [i for per in s['periods'] for i in per['items'] if i.get('oc') == 'USD']
            if usd:
                check(all(abs(i['amt'] - round(i['oa'] * 54.238)) <= 1 for i in usd), 'USD converted to EGP with the rate')
        # same file twice
        print('Import the same file twice')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 0 })")
        for k in range(2):
            await pg.evaluate("window.__ms.go('importer')")
            await pg.wait_for_selector('[data-act="importPick"]')
            await pick_file(pg, '[data-act="importPick"]', CASES[0]['file'])
            await pg.wait_for_selector('[data-act="importGo"]')
            if k == 0:
                await pg.click('[data-act="importGo"]')
                await pg.wait_for_timeout(300)
        t = await pg.inner_text('#view')
        sm = summary_of(t)
        check(sm.get('Already in the app (skipped)') == 5 and sm.get('Will be imported') == 0 and 'Nothing new to import' in t, f'second time: nothing new ({sm})')
        # entries that fall inside an existing period go there; the period around them is not overlapped
        print('Dates inside the current period')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 0 })")
        # the sample's current period starts 11 days ago: two entries on its first two days, one in the month before it
        import datetime as _dt
        _start = _dt.date.today() - _dt.timedelta(days=11)
        _ins = [_start, _start + _dt.timedelta(days=1)]
        _before = _start.replace(day=1) - _dt.timedelta(days=3)
        inside = w('inside.csv', "Date,Category,Amount,Note\n" + "\n".join(f"{d.isoformat()},Coffee,10,in" for d in _ins) + f"\n{_before.isoformat()},Coffee,10,before\n")
        await pg.evaluate("window.__ms.go('importer')")
        await pick_file(pg, '[data-act="importPick"]', inside)
        await pg.wait_for_selector('[data-act="importGo"]')
        t = await pg.inner_text('#view')
        await pg.click('[data-act="importMode"][data-v="monthly"]')
        t = await pg.inner_text('#view')
        check('2 entries go into 1 period you already have' in t and '1 new period is created' in t, 'preview says where entries go')
        await pg.click('[data-act="importGo"]')
        await pg.wait_for_timeout(300)
        s = await st(pg)
        cur = [x for x in s['periods'] if x['end'] is None][0]
        nov = [x for x in s['periods'] if x.get('imp')]
        check(sum(1 for i in cur['items'] if i.get('imp')) == 2 and len(nov) == 1 and nov[0]['end'] < cur['start'], 'December entries in the current period; November gets its own period, no overlap')
        # default: everything into the current period (shown on Home); its start date moves back; undo puts it back
        print('Current period (default)')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 0 })")
        s0 = await st(pg)
        start0 = [x for x in s0['periods'] if x['end'] is None][0]['start']
        await pg.evaluate("window.__ms.go('importer')")
        await pick_file(pg, '[data-act="importPick"]', CASES[0]['file'])
        await pg.wait_for_selector('[data-act="importGo"]')
        t = await pg.inner_text('#view')
        check(await pg.get_attribute('[data-act="importMode"][data-v="current"]', 'aria-pressed') == 'true', 'Current period is chosen by default')
        check('go into your current period' in t and 'start date moves from' in t and 'Nov 1, 2026' in t, 'preview says the start date moves to Nov 1, 2026')
        await shot(pg, 'imp_current_mode', full=True)
        await pg.click('[data-act="importGo"]')
        await pg.wait_for_timeout(300)
        s = await st(pg)
        curp = [x for x in s['periods'] if x['end'] is None][0]
        check(len(s['periods']) == 1 and sum(1 for i in curp['items'] if i.get('imp')) == 5, 'all 5 entries are in the current period, no new periods')
        check(time.strftime('%Y-%m-%d', time.localtime(curp['start'] / 1000)) == '2026-11-01', 'current period now starts Nov 1, 2026')
        await pg.evaluate("window.__ms.setTab ? 0 : 0")
        await pg.click('#tabbar .tab[data-tab="home"]')
        await pg.wait_for_timeout(200)
        home = await pg.inner_text('.mc')
        check('11,441.75' in home, 'Home total includes them: 9,436.50 + 2,005.25 = 11,441.75')
        await pg.evaluate("window.__ms.go('importer')")
        await pg.click('[data-act="importUndo"]')
        await pg.click('[data-act="confirmOk"]')
        await pg.wait_for_timeout(300)
        s = await st(pg)
        curp = [x for x in s['periods'] if x['end'] is None][0]
        check(curp['start'] == start0 and not any(i.get('imp') for i in curp['items']), 'undo import puts the start date back')
        # ambiguous dates: switch day/month
        print('Ambiguous dates switch')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 0 })")
        await pg.evaluate("window.__ms.go('importer')")
        await pick_file(pg, '[data-act="importPick"]', CASES[4]['file'])
        await pg.wait_for_selector('[data-act="importOrder"][data-v="mdy"]')
        await pg.click('[data-act="importOrder"][data-v="mdy"]')
        t = await pg.inner_text('#view')
        check('Feb 8' in t or 'Feb 8, 2026' in t, 'Month/Day reads 02/08/2026 as Feb 8')
        # a big file
        print('Big file (3,000 rows)')
        await pg.evaluate("window.__ms.state = window.__seed2({ months: 0 })")
        lines = ['Date,Category,Amount,Note'] + [f"2025-{(i % 12) + 1:02d}-{(i % 28) + 1:02d},Cat{i % 30},{(i % 500) + 1}.25,item {i}" for i in range(3000)]
        big = w('big.csv', '\n'.join(lines) + '\n')
        t0 = time.time()
        await pg.evaluate("window.__ms.go('importer')")
        await pick_file(pg, '[data-act="importPick"]', big)
        await pg.wait_for_selector('[data-act="importGo"]', timeout=20000)
        t1 = time.time()
        await pg.click('[data-act="importGo"]')
        await pg.wait_for_function("document.querySelector('#toast.show')", timeout=20000)
        t2 = time.time()
        s = await st(pg)
        n = sum(1 for per in s['periods'] for i in per['items'] if i.get('imp'))
        check(n == 3000 and len([c for c in s['categories'] if c['name'].startswith('Cat')]) == 30, f'3,000 entries and 30 categories imported (preview {t1 - t0:.1f}s, import {t2 - t1:.1f}s)')
        await b.close()
    print('console errors:', errors or 'none')
    print('FAILED' if fails else 'ALL PASSED', len(fails))
    for f in fails:
        print(' -', f)


asyncio.run(main())
