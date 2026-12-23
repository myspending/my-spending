/* ---------------- first run & install screens ---------------- */
const appIcon = (size = 96) => `<span class="appi" style="width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.225)}px;font-size:${(size * 0.175).toFixed(1)}px"><span>my</span><span>spending</span></span>`;
function viewOnboarding() {
  const today = dateKey(Date.now());
  const start = ob.start ? dateKey(ob.start) : today;
  return `<div class="ob">${appIcon(96)}<h1>My Spending</h1>
    <p class="ob-t">Log every expense in seconds, see where your money goes, and get a PDF report for any period.</p>
    <p class="gl">Your currency</p>
    <div class="list"><button class="row set" data-act="obCur"><span class="cb">${esc(ob.currency)}</span><span class="row-b"><span class="row-t">${esc(curName(ob.currency))}</span></span>${chev()}</button></div>
    <p class="gl">Your first period starts</p>
    <div class="list"><label class="row set"><span class="row-b"><span class="row-t">Start date</span></span><input id="obStart" class="date-in" type="date" max="${today}" value="${start}"></label></div>
    ${footNote('Usually the 1st of the month or your salary day. A period runs until you end it, and you can change the start date later.')}
    <button class="btn mt" data-act="obGo">Start</button>
    <p class="gl">Used My Spending before?</p>
    <div class="list"><button class="row set" data-act="obRestore">${setIcon('restore', '#007AFF')}<span class="row-b"><span class="row-t">Restore from a backup file</span></span>${chev()}</button>
      <button class="row set" data-act="github">${setIcon('github', 'linear-gradient(180deg,#4A515C,#24292F)')}<span class="row-b"><span class="row-t">Restore from GitHub</span></span>${chev()}</button></div>
    <div class="pad-b"></div></div>`;
}
function viewInstall() {
  return `<div class="ob inst">${appIcon(96)}<h1>Add My Spending to your Home Screen</h1>
    <p class="ob-t">It opens full screen like a real app, works offline, and keeps your data on this ${deviceName()}.</p>
    <div class="steps">
      <div class="stp"><span class="n">1</span><div class="tx">In Safari, tap <b>Share</b> ${ic('share', 16, 2.2, 'inl')}<small>On iOS 26, tap <b>•••</b> first, then Share.</small></div></div>
      <div class="stp"><span class="n">2</span><div class="tx">Scroll down and tap <b>Add to Home Screen</b>.</div></div>
      <div class="stp"><span class="n">3</span><div class="tx">Keep <b>Open as Web App</b> on, then tap <b>Add</b>.</div></div>
      <div class="stp"><span class="n">4</span><div class="tx">Open <b>My Spending</b> from your Home Screen.</div></div></div>
    ${footNote('Already added it? Open it from the Home Screen icon. Safari and the Home Screen app keep their data separately.')}
    <button class="lnk center-b" data-act="browserOk">Use it in Safari anyway</button><div class="pad-b"></div></div>`;
}

/* ---------------- small sheets ---------------- */
const safeName = s => String(s).replace(/[–—]/g, '-').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'My Spending';
const periodFile = (p, ext) => safeName(`${isDon(p) ? 'My Donation' : 'My Spending'} ${p.end == null ? `${dateKey(p.start)} to ${dateKey(Date.now())}` : pReportTitle(p)}`) + '.' + ext;
function readNum(id) {
  const el = $('#' + id);
  const v = el ? parseAmount(el.value) : null;
  return v != null && v > 0 ? v : null;
}
// the last past period that ended before this one started (a new start date can't go before it)
const prevPeriod = p => periodsOf(p).filter(x => x.id !== p.id && x.end != null && x.end <= p.start + DAY).sort((a, b) => b.end - a.end)[0];
function openStartDate(p) {
  const first = p.items.length ? Math.min(...p.items.map(i => i.ts)) : Date.now();
  const prev = prevPeriod(p);
  const maxTs = Math.min(first, Date.now());
  const w = isDon(p) ? 'donation' : 'expense';
  openSheet(`${head('Change start date', `${w === 'donation' ? 'Donations' : 'Expenses'} already in this period stay in it.`)}
    <label class="fl">Start date<input id="sdIn" class="field" type="date" ${prev ? `min="${dateKey(prev.end)}"` : ''} max="${dateKey(maxTs)}" value="${dateKey(p.start)}"></label>
    <p class="fn">${p.items.length ? `It can’t be after your first ${w} (${fMDY(first)}).` : 'It can’t be in the future.'}${prev ? ` Your last period ended on ${fMDY(prev.end)}.` : ''}</p>
    <div class="sh-acts"><button class="btn" data-act="sdOk" data-id="${p.id}">Save</button></div>`, { kind: 'startDate' });
}
function openRename(p) {
  openSheet(`${head('Rename period')}<label class="fl">Name<input id="rnIn" class="field" type="text" maxlength="60" dir="auto" autocomplete="off" placeholder="${esc(p.end == null ? 'e.g. December' : autoName(p))}" value="${esc(p.name)}"></label>
    ${footNote(p.end == null ? 'Leave it empty and it’s named by its dates when you end it.' : `Leave it empty to use “${esc(autoName(p))}”.`)}
    <div class="sh-acts"><button class="btn" data-act="rnOk" data-id="${p.id}">Save</button></div>`, { kind: 'rename' });
}
function openManualRate(code) {
  const m = mainCur(), r = getRate(code, m), manual = !!r && r.kind === 'manual';
  const ar = autoRate(code, m), auto = ar ? ar.rate : null;
  openSheet(`${head(`${esc(code)} to ${esc(m)}`, auto ? `${autoText(ar)}: 1 ${esc(code)} = ${rateStr(auto)} ${esc(m)}.` : 'No online rate yet.')}
    <div class="rate-in"><span>1 ${esc(code)} =</span><input id="mrIn" class="field" type="text" inputmode="decimal" autocomplete="off" value="${manual ? rateStr(r.rate, true).replace(/,/g, '') : ''}" placeholder="${auto ? rateStr(auto, true).replace(/,/g, '') : ''}"><span>${esc(m)}</span></div>
    ${footNote(`Your rate is used for new ${esc(code)} expenses instead of the online rate. Expenses you already saved keep their rate.`)}
    <div class="sh-acts"><button class="btn" data-act="mrOk" data-c="${code}">Save my rate</button>${manual ? `<button class="btn plain" data-act="mrReset" data-c="${code}">Use the online rate</button>` : ''}</div>`, { kind: 'mrate' });
}
function setMainCurrency(code) {
  const st = S.settings, p = cur();
  if (code === st.mainCurrency) return;
  st.mainCurrency = code;
  if (!st.favorites.includes(code)) st.favorites.unshift(code);
  let msg = `Main currency: ${code}`;
  if (p && !p.items.length) p.currency = code;
  else if (p) msg = `New periods will use ${code}. The current period stays in ${p.currency}.`;
  persist(); refresh(); toast(msg);
}
function pickPeriodCurrency(p) {
  openCurrency(p.currency, code => {
    if (code === p.currency) return;
    const apply = () => { p.currency = code; persist(); refresh(); toast(`Period currency: ${code}`); };
    if (p.items.length) confirmSheet({ title: `Switch to ${esc(code)}?`, text: `The ${plural(p.items.length, 'expense')} in this period will show in ${esc(curName(code))}. Nothing is converted.`, ok: `Use ${code}`, onOk: apply });
    else apply();
  }, { title: 'Period currency' });
}
function eraseAll() {
  const n = countItems(S);
  confirmSheet({
    title: 'Erase all data?', danger: true, ok: 'Erase everything',
    text: `This deletes ${plural(n, 'expense')} and ${plural(S.periods.length, 'period')}, your Ledger, donations and bank cards from this ${deviceName()}.${ghConnected() ? ' GitHub is disconnected first, so your GitHub copy and your other devices stay as they are.' : ''} Backup files you saved are not touched.`,
    onOk: () => {
      const before = snapshot(), tok = ghToken();
      clearTimeout(ghTimer); ghDirty = false;
      try { localStorage.removeItem(TOKKEY); } catch (e) { /* ignore */ }
      S = blank();
      shadow = signatures(S);
      write(true);
      safetyClear();
      // older copies the app may have kept, and small preferences
      try {
        for (const k of Object.keys(localStorage)) if (k.startsWith(KEY + '.unreadable.') || k === UPD_KEY || k === UIKEY) localStorage.removeItem(k);
      } catch (e) { /* ignore */ }
      uiPrefs = uiPrefs.browserOk ? { browserOk: true } : {}; saveUiPrefs();
      ui.tab = 'home'; ui.stack = []; ui.deck = 'spend';
      render(); window.scrollTo(0, 0);
      toast('All data erased', {
        action: () => {
          if (tok) { try { localStorage.setItem(TOKKEY, tok); } catch (e) { /* ignore */ } }
          S = normalize(JSON.parse(before));
          shadow = signatures(S);
          write(true); closeAll(); render(); toast('Undone');
        }, ms: 9000
      });
    }
  });
}

/* ---------------- actions (data-act="…") ---------------- */
const elPeriod = el => byId(el.dataset.id) || cur();
const A = {
  back() { back(); },
  close() { closeSheet(); },
  tab(el) {
    const t = el.dataset.tab;
    if (t === ui.tab && !ui.stack.length) {
      if (inSplit) $$('.split-l,.split-r').forEach(x => x.scrollTo({ top: 0, behavior: 'smooth' }));
      else window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setTab(t);
  },
  add() {
    const pg = topPage(), c = cur();
    if (pg && pg.page === 'book') { openDebt({ book: pg.id }); return; }
    if (pg && pg.page === 'don') { const d = byId(pg.id); openAdd(null, d && d.end == null ? d : donCur()); return; }
    if (pg && (pg.page === 'limit' || pg.page === 'limits') && ui.tab === 'home') { openLimOut({ k: pg.id }); return; }
    if (!pg && ui.tab === 'home' && ui.deck === 'limit') { openLimOut(); return; }
    if (!pg && ui.tab === 'home' && ui.deck === 'ledger') { openDebt({}); return; }
    if (!pg && ui.tab === 'home' && ui.deck === 'donate') { if (!donCur()) { donBegin(Date.now()); persist(); refresh(); } openAdd(null, donCur()); return; }
    openAdd(null, c, { cat: pg && pg.page === 'category' && pg.pid === c.id ? pg.cat : null });
  },
  toastAction() { const fn = toastFn; hideToast(); if (fn) fn(); },
  confirmOk() { const e = topSheet(); const fn = e && e.onOk; closeSheet(e); if (fn) fn(); },

  // home & pages
  filter() { openFilter(null); },
  pdf(el) { const p = elPeriod(el); exportPdf(() => (isDon(p) ? donPdfData(p) : periodPdfData(p)), periodFile(p, 'pdf')); },
  openPeriod(el) {
    const p = elPeriod(el);
    go('period', { id: p.id });
    if (el.dataset.to === 'exp') {
      const t = $('#exp'), r = inSplit && rightPane();
      if (t && r) r.scrollTop = t.getBoundingClientRect().top - r.getBoundingClientRect().top + r.scrollTop - 60;
      else if (t) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 60);
    }
  },
  toggleCats() { S.settings.hideCats = !S.settings.hideCats; write(); refresh(); },
  allCats(el) { go('cats', { pid: el.dataset.pid }); },
  openCat(el) { go('category', { pid: el.dataset.pid || cur().id, cat: el.dataset.cat }); },
  goBackup() { go('backup'); },
  snooze() { S.settings.snoozeUntil = Date.now() + 7 * DAY; write(); refresh(); },
  edit(el) { const f = findItem(el.dataset.id); if (f) openAdd(f.it, f.p); },
  editCat(el) { openCatSheet(el.dataset.cat, 'manage'); },
  yearView() { ui.tab = 'insights'; ui.insights = 'year'; ui.stack = []; render(); window.scrollTo(0, 0); },
  compare() { go('compare', Object.assign({ same: false }, compareDefaults())); },

  // add / edit expense
  key(el) { keyPress(el.dataset.k); },
  addCur() {
    const a = addState;
    if (!a) return;
    openCurrency(a.cur, code => {
      if (!addState || code === addState.cur) return;
      const old = addState.cur, p = byId(addState.pid);
      addState.cur = code;
      if (zeroDec(code) && addState.amt.includes('.')) addState.amt = addState.amt.split('.')[0];
      addState.rateKind = null;
      resolveRate();
      updateAdd();
      if (old === p.currency && code !== p.currency && !addState.rate && !addState.rateLoading) toast(`No ${code} rate yet. Tap “Enter rate”.`);
    }, { title: 'Currency' });
  },
  pickCur(el) { const e = topSheet(); const fn = e && e.onPick; closeSheet(e); if (fn) fn(el.dataset.code); },
  pickCat(el) {
    if (!addState) return;
    addState.cat = el.dataset.cat;
    if (addState.more) { addState.more = false; drawAddCats(); }      // the chosen one is in the first list now
    updateAdd();
  },
  catMore() {
    if (!addState) return;
    addState.more = true;
    drawAddCats();
    const box = $('.add-scroll'), h = $('#addCats .ag-h');
    if (box && h) box.scrollTo({ top: box.scrollTop + h.getBoundingClientRect().top - box.getBoundingClientRect().top - 8, behavior: 'smooth' });
  },
  catSort(el) { S.settings.catSort = el.dataset.v; write(); refresh(); },
  newCat(el) { openCatSheet(null, el.dataset.from || 'manage'); },
  when() { if (addState) openWhen(); },
  whenQuick(el) {
    if (!addState) return;
    addState.ts = noon(addDays(sod(Date.now()), -(+el.dataset.d || 0)));
    closeSheet(); updateAdd();
  },
  whenOk() {
    const a = addState;
    if (!a) { closeSheet(); return; }
    const p = byId(a.pid), v = parseKey(($('#wDate') || {}).value);
    if (v) {
      const lo = sod(p.start), hi = sod(p.end == null ? Date.now() : Math.min(p.end, Date.now()));
      a.ts = noon(clamp(sod(v), lo, hi));
      if (sod(v) !== sod(a.ts)) toast('Moved to the nearest day inside this period');
    }
    closeSheet(); updateAdd();
  },
  saveItem(el) { saveItem(el && el.dataset.m); },
  delItem() {
    const a = addState;
    if (!a || !a.editId) return;
    const p = byId(a.pid);
    const before = snapshot();
    p.items = p.items.filter(i => i.id !== a.editId);
    persist(); closeAll(); render();
    withUndo(a.don ? 'Donation deleted' : 'Expense deleted', before, true);
  },
  editRate() { if (addState) openRateEdit(); },
  rateOk() {
    const a = addState;
    if (!a) { closeSheet(); return; }
    const v = readNum('rateIn');
    if (!v) { toast('Type a rate, e.g. 54.25'); return; }
    const p = byId(a.pid);
    a.rate = v; a.rateKind = 'custom';
    if ($('#rateKeep') && $('#rateKeep').checked) {
      S.settings.manualRates[a.cur + '>' + p.currency] = v;
      delete S.settings.manualRates[p.currency + '>' + a.cur];
      a.rateKind = 'manual';
      persist();
    }
    closeSheet(); updateAdd();
  },
  rateAuto() {
    const a = addState;
    if (!a) { closeSheet(); return; }
    const p = byId(a.pid), r = autoRate(a.cur, p.currency);
    if (r) { a.rate = r.rate; a.rateKind = 'auto'; }
    closeSheet(); updateAdd();
  },

  // category sheet
  catColor(el) { if (catEdit) { catEdit.color = +el.dataset.i; drawCatPrev(); } },
  catIcon(el) { if (catEdit) { catEdit.icon = el.dataset.i; drawCatPrev(); } },
  catHide(el) {
    if (!catEdit) return;
    catEdit.hidden = !catEdit.hidden;
    el.classList.toggle('on', catEdit.hidden);
    el.setAttribute('aria-checked', String(catEdit.hidden));
  },
  catSave() { saveCat(); },
  catDelete() { deleteCat(); },

  // periods
  startDate(el) { openStartDate(elPeriod(el)); },
  sdOk(el) {
    const p = byId(el.dataset.id), v = parseKey(($('#sdIn') || {}).value);
    if (!p || !v) { toast('Pick a date'); return; }
    const first = p.items.length ? Math.min(...p.items.map(i => i.ts)) : Date.now();
    const prev = prevPeriod(p), hi = sod(Math.min(first, Date.now()));
    let s2 = clamp(sod(v), prev ? Math.min(sod(prev.end), hi) : -Infinity, hi);
    p.start = s2;
    persist(); closeSheet(); refresh();
    toast(`Start date: ${fMDY(s2)}`);
  },
  addTo(el) { const p = elPeriod(el); openAdd(null, p); },
  csvPeriod(el) { const p = elPeriod(el); csvExport(isDon(p) ? donCsvRows([p]) : csvRows([p]), periodFile(p, 'csv')); },
  rename(el) { openRename(elPeriod(el)); },
  rnOk(el) {
    const p = byId(el.dataset.id);
    if (!p) { closeSheet(); return; }
    p.name = (($('#rnIn') || {}).value || '').trim().slice(0, 60);
    persist(); closeSheet(); refresh();
    toast(p.name ? 'Period renamed' : 'Name removed');
  },
  end() { openEnd(); },
  endOk() { endOk(); },
  activate(el) {
    const p = elPeriod(el), don = isDon(p), c = openOf(periodsOf(p)), w = don ? 'donation' : 'expense';
    if (!canActivate(p) || !c) return;
    const title = pTitle(p), empty = !c.items.length;
    confirmSheet({
      title: `Make “${esc(title)}” the current period?`,
      text: `New ${w}s go into it and it shows on Home. ${empty ? `Your current period has no ${w}s, so it’s removed.` : `Your current period (${plural(c.items.length, w)}) is ended today and saved.`} You can switch back the same way any time.`,
      ok: 'Make it current',
      onOk: () => {
        const before = snapshot(), now = Date.now(), list = periodsOf(p);
        if (empty) list.splice(list.indexOf(c), 1);
        else c.end = now;
        // the days it was not active are not counted in its days and daily average
        const g0 = addDays(sod(p.end), 1), g1 = addDays(sod(now), -1);
        if (g0 <= g1) p.gaps = (p.gaps || []).concat([[g0, g1]]);
        p.end = null;
        persist();
        ui.tab = 'home'; ui.stack = []; ui.deck = don ? 'donate' : 'spend';
        render(); window.scrollTo(0, 0);
        withUndo(`“${title}” is now the current period`, before);
      }
    });
  },
  delPeriod(el) {
    const p = elPeriod(el), w = isDon(p) ? 'donation' : 'expense';
    if (!p || p.end == null) return;
    confirmSheet({
      title: `Delete “${esc(pTitle(p))}”?`, text: `Its ${plural(p.items.length, w)} ${p.items.length === 1 ? 'is' : 'are'} deleted too. You can undo right after.`, ok: 'Delete period', danger: true,
      onOk: () => {
        const before = snapshot(), list = periodsOf(p);
        list.splice(list.indexOf(p), 1);
        persist();
        ui.stack = ui.stack.filter(x => !(['period', 'don'].includes(x.page) && x.id === p.id) && !(x.page === 'compare' && (x.a === p.id || x.b === p.id)));
        render();
        withUndo('Period deleted', before, true);
      }
    });
  },
  periodCur(el) { pickPeriodCurrency(elPeriod(el)); },
  cmpPick(el) { openPeriodPicker(el.dataset.side); },
  cmpSet(el) {
    const pg = topPage();
    if (pg && pg.page === 'compare') pg[el.dataset.side] = el.dataset.id;
    closeSheet(); refresh();
  },
  cmpSame() { const pg = topPage(); if (pg) { pg.same = !pg.same; refresh(); } },
  pdfCompare() {
    const pg = Object.assign({}, topPage());
    exportPdf(() => comparePdfData(pg), safeName(`My Spending ${pTitle(byId(pg.a))} vs ${pTitle(byId(pg.b))}`) + '.pdf');
  },

  // insights
  imode(el) { ui.insights = el.dataset.m; uiPrefs.insights = ui.insights; saveUiPrefs(); refresh(); },
  iyear(el) { const y = +el.dataset.y; if (y) { ui.iy = y; refresh(); } },
  imonth(el) { ui.insights = 'month'; ui.im = +el.dataset.i; if (!ui.iy) ui.iy = thisYear(); render(); window.scrollTo(0, 0); },
  imonthStep(el) {
    const now = new Date();
    let y = ui.iy || now.getFullYear(), m = (ui.im == null ? now.getMonth() : ui.im) + (+el.dataset.d);
    if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
    if (new Date(y, m, 1).getTime() > Date.now()) return;
    ui.iy = y; ui.im = m; refresh();
  },
  icur(el) { ui.icur = el.dataset.c; refresh(); },
  pdfYear(el) { const y = +el.dataset.y, c = el.dataset.c; exportPdf(() => yearPdfData(y, c), `My Spending ${y} review.pdf`); },
  pdfRange(el) {
    const a = +el.dataset.from, b = +el.dataset.to;
    exportPdf(() => rangePdfData(a, b, []), `My Spending ${dateKey(a)} to ${dateKey(b)}.pdf`);
  },

  // filter
  filtPreset(el) {
    if (!filt) return;
    filt.preset = el.dataset.k;
    const r = presetRange(filt.preset);
    if (r) { filt.from = r[0]; filt.to = r[1]; }
    drawFilter();
  },
  filtAll() { if (filt) { filt.cats = []; drawFilter(); } },
  filtCat(el) {
    if (!filt) return;
    const id = el.dataset.cat, i = filt.cats.indexOf(id);
    if (i >= 0) filt.cats.splice(i, 1); else filt.cats.push(id);
    drawFilter();
  },
  filtReset() { const r = presetRange('month'); filt = { preset: 'month', from: r[0], to: r[1], cats: [] }; drawFilter(); },
  filtGo() {
    if (!filt) return;
    const f = Object.assign({}, filt, { cats: filt.cats.slice() });
    closeSheet();
    const params = { from: f.from, to: f.to, cats: f.cats, preset: f.preset, code: mainCur() };
    const pg = topPage();
    if (pg && pg.page === 'results') { Object.assign(pg, params); render(); window.scrollTo(0, 0); }
    else go('results', params);
  },
  pdfResults() {
    const pg = Object.assign({}, topPage());
    exportPdf(() => rangePdfData(pg.from, pg.to, pg.cats), `My Spending ${dateKey(pg.from)} to ${dateKey(pg.to)}.pdf`);
  },
  filterAgain() { const pg = topPage(); openFilter({ preset: pg.preset || 'custom', from: pg.from, to: pg.to, cats: (pg.cats || []).slice() }); },

  // settings
  cardColor() { go('cardColor'); },
  setCard(el) { S.settings.cardColor = el.dataset.c; persist(); refresh(); },
  checkUpdate() { checkUpdate().catch(updError); },
  updateNow() { runUpdate().catch(updError); },
  splashPick() {
    const st = S.settings;
    const opt = ([k, title, sub]) => `<button class="row set" data-act="introPick" data-v="${k}"><span class="row-b"><span class="row-t">${title}</span><span class="row-s">${sub}</span></span><span class="ck"${st.intro === k ? '' : ' hidden'}>${ic('check', 18, 2.6)}</span></button>`;
    openSheet(`${head('Opening animation', 'Plays when the app starts fresh (after you swipe it away), in your card’s color.')}
      <div class="list">${[...INTROS, ['off', 'Off', 'Opens straight away']].map(opt).join('')}</div>
      <div class="list intro-len"><div class="row set"><span class="row-b"><span class="row-t">Length</span></span><span class="row-v" id="introSecV">${secStr(st.introSec)}</span></div>
        <input type="range" id="introSec" min="1" max="5" step="0.5" value="${st.introSec}" aria-label="Length in seconds"><div class="len-ticks"><span>1 s</span><span>3 s</span><span>5 s</span></div></div>
      <div class="sh-acts"><button class="btn" data-act="introPlay">${ic('play', 18, 2)}Play it</button><button class="btn plain" data-act="close">Done</button></div>`, { kind: 'intro' });
  },
  introPick(el) {
    S.settings.intro = el.dataset.v;
    persist();
    $$('.sheet.shown [data-act="introPick"] .ck').forEach(c => { c.hidden = c.parentElement.dataset.v !== el.dataset.v; });
    refresh();
  },
  introPlay() {
    if (S.settings.intro === 'off') { toast('The opening animation is off. Pick one above to play it.'); return; }
    if (reduceMotion()) { toast('It won’t play while Reduce Motion is on in your iPhone settings.'); return; }
    splashPreview();
  },
  appear(el) { S.settings.appearance = el.dataset.v; persist(); refresh(); },
  // Lime theme: the app icon's colors; it also turns on the Lime card and the Lime opening animation
  look(el) {
    const k = el.dataset.v, lk = LOOKS.find(l => l[0] === k);
    if (!lk || S.settings.look === k) return;
    S.settings.look = k;
    if (lk[3]) S.settings.cardColor = lk[3];
    if (k === 'lime') S.settings.intro = 'lime';
    persist(); refresh();
    const card = (CARD_COLORS.find(c => c[0] === lk[3]) || ['', ''])[1];
    toast(k === 'lime' ? 'Lime theme on, with the Lime card and opening animation.' : k === 'classic' ? 'Classic theme on.' : k === 'midnight' ? 'Midnight theme on: always dark, with the Emerald card.' : `${lk[1]} theme on, with the ${card} card.`);
  },
  categories() { go('categories'); },
  mainCur() { openCurrency(mainCur(), setMainCurrency, { title: 'Main currency' }); },
  favorites() { go('favorites'); },
  favUp(el) {
    const f = S.settings.favorites, i = f.indexOf(el.dataset.c);
    if (i > 0) { f.splice(i - 1, 0, f.splice(i, 1)[0]); persist(); refresh(); }
  },
  favDel(el) { S.settings.favorites = S.settings.favorites.filter(c => c !== el.dataset.c); persist(); refresh(); },
  favAdd() {
    openCurrency(null, code => {
      if (S.settings.favorites.includes(code)) { toast(`${code} is already a favorite`); return; }
      S.settings.favorites.push(code); persist(); refresh();
    }, { title: 'Add a favorite' });
  },
  rates() { go('rates'); },
  rateAutoT() {
    S.settings.rateAuto = !S.settings.rateAuto;
    persist(); refresh();
    if (S.settings.rateAuto) refreshRates(true).then(refresh).catch(() => {});
  },
  ratesNow(el) {
    el.disabled = true;
    refreshRates(true).then(() => { refresh(); toast('Rates updated'); })
      .catch(() => { refresh(); toast('Couldn’t update. Check your internet connection.'); });
  },
  rateRow(el) { openManualRate(el.dataset.c); },
  mrOk(el) {
    const c = el.dataset.c, m = mainCur(), v = readNum('mrIn');
    if (!v) { toast('Type a rate, e.g. 54.25'); return; }
    S.settings.manualRates[c + '>' + m] = v;
    delete S.settings.manualRates[m + '>' + c];
    persist(); closeSheet(); refresh(); toast(`Your rate for ${c} is saved`);
  },
  mrReset(el) {
    const c = el.dataset.c, m = mainCur();
    delete S.settings.manualRates[c + '>' + m];
    delete S.settings.manualRates[m + '>' + c];
    persist(); closeSheet(); refresh(); toast(`${c} uses the online rate again`);
  },
  backup() { backupNow(); },
  restore() { pickFile('.json,application/json,text/plain', 'restore'); },
  restoreOk() { const e = topSheet(); if (e && e.data) restoreData(e.data); },
  github() { go('github'); },
  ghConnect() { ghConnect(); },
  ghUseRemote(el) { ghChoose(el.dataset.mode || 'replace'); },
  ghAuto() {
    const g = S.settings.gh;
    g.auto = !g.auto;
    write(); refresh();
    if (g.auto) ghSync();
  },
  async ghSaveNow() {
    const entry = openSheet(`${head('Syncing with GitHub…')}<div class="spinner"></div>`, { kind: 'gh' });
    const ok = await ghSync();
    if (ok) { closeSheet(entry); refresh(); toast('Synced with GitHub'); return; }
    if (entry.alive) entry.el.innerHTML = `${head('Couldn’t sync', esc(S.settings.gh.lastError || 'Check your internet connection and try again.'))}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`;
  },
  ghRestore() { ghRestore(); },
  ghDisconnect() {
    confirmSheet({
      title: 'Disconnect GitHub?', text: `The token is removed from this ${deviceName()}, and it stops syncing. Your expenses stay in your GitHub repository and on your other devices.`, ok: 'Disconnect', danger: true,
      onOk: () => {
        clearTimeout(ghTimer); ghDirty = false; ghCache = null;
        try { localStorage.removeItem(TOKKEY); } catch (e) { /* ignore */ }
        safetyClear();
        S.settings.gh.lastError = '';
        write(); refresh(); toast('GitHub disconnected');
      }
    });
  },
  importer() { go('importer'); },
  importPick() { pickFile('.csv,.pdf,.txt,.tsv,text/csv,text/plain,text/comma-separated-values,application/pdf', 'import'); },
  importCur() { if (importState) openCurrency(importState.fileCur, code => { importState.fileCur = code; refresh(); }, { title: 'Currency of the amounts' }); },
  importOrder(el) { if (importState) { importState.order = el.dataset.v; refresh(); } },
  importMode(el) { if (importState) { importState.mode = el.dataset.v; refresh(); } },
  importPos() { if (importState) { importState.includePositive = !importState.includePositive; refresh(); } },
  importGo() { doImport(); },
  importUndo(el) { undoImport(el.dataset.id); },
  csv() { csvExport(csvRows(S.periods), `My Spending all expenses ${dateKey(Date.now())}.csv`); },
  help() { go('help'); },
  erase() { eraseAll(); },
  pdfShare() { if (pdfFile) shareFile(pdfFile.blob, pdfFile.name, 'application/pdf'); },

  // first run
  obCur() { openCurrency(ob.currency, code => { ob.currency = code; render(); }, { title: 'Your currency' }); },
  obGo() {
    const v = parseKey(($('#obStart') || {}).value) || Date.now();
    const start = sod(Math.min(v, Date.now()));
    S.settings.mainCurrency = ob.currency;
    if (!S.settings.favorites.includes(ob.currency)) S.settings.favorites.unshift(ob.currency);
    S.periods.push({ id: uid(), name: '', start, end: null, currency: ob.currency, items: [] });
    persist(); askPersistent();
    ui.tab = 'home'; ui.stack = [];
    render(); window.scrollTo(0, 0);
    toast('You’re all set. Tap + to add an expense.');
    loadRates();
  },
  obRestore() { pickFile('.json,application/json,text/plain', 'restore'); },
  browserOk() { uiPrefs.browserOk = true; saveUiPrefs(); render(); }
};

Object.assign(A, LEDGER_A, DONATE_A, LIMIT_A);

/* ---------------- events ---------------- */
// an app, not a web page: no pinch-zoom (iOS gesture events, two-finger moves) and no double-tap zoom (CSS)
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = has(A, el.dataset.act) ? A[el.dataset.act] : null;
  if (!fn) return;
  e.preventDefault();
  clickFromLeft = !!el.closest('.split-l');
  try { const r = fn(el, e); if (r && r.catch) r.catch(err => console.error(err)); }
  catch (err) { console.error(err); toast('Something went wrong. Please try again.'); }
  finally { clickFromLeft = false; }
});
// turning the iPad or resizing (split screen) can change the layout: draw it again
let lastW = window.innerWidth, resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (!S || window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    const a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return;
    refresh();
  }, 200);
});
document.addEventListener('keydown', e => {
  const t = e.target;
  if (e.key === 'Escape' && stack.length) { closeSheet(); return; }
  const tp = topSheet();
  if (t && t.tagName === 'INPUT' && e.key === 'Enter') {
    e.preventDefault();
    if (t.id === 'catName') { saveCat(); return; }
    if (t.id === 'rnIn') { $('[data-act="rnOk"]').click(); return; }
    t.blur();
    return;
  }
  if (!tp || tp.kind !== 'add' || !addState || (t && /^(INPUT|TEXTAREA)$/.test(t.tagName))) return;
  if (/^\d$/.test(e.key)) keyPress(e.key);
  else if (e.key === '.' || e.key === ',') keyPress('.');
  else if (e.key === 'Backspace') { e.preventDefault(); keyPress('back'); }
  else if (e.key === 'Enter') saveItem();
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'note' && addState) addState.note = t.value;
  else if (t.id === 'curSearch') filterCurrencies(t.value);
  else if (t.id === 'catName') drawCatPrev();
  else if (t.id === 'introSec') {
    S.settings.introSec = Math.min(5, Math.max(1, Math.round(+t.value * 2) / 2));
    const v = $('#introSecV'); if (v) v.textContent = secStr(S.settings.introSec);
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'introSec') { persist(); refresh(); return; }
  if (t.id === 'obStart') ob.start = parseKey(t.value);
  else if ((t.id === 'fFrom' || t.id === 'fTo') && filt) {
    const v = parseKey(t.value);
    if (!v) return;
    filt.preset = 'custom';
    if (t.id === 'fFrom') filt.from = sod(v); else filt.to = sod(v);
    if (filt.from > filt.to) { const x = filt.from; filt.from = filt.to; filt.to = x; }
    drawFilter();
  } else if (t.id === 'fileIn' && t.files && t.files[0]) {
    const f = t.files[0], purpose = t.dataset.purpose;
    t.value = '';
    if (purpose === 'import') importFile(f); else readRestore(f);
  }
});
// on iOS the page can stay scrolled after the keyboard closes inside a sheet
document.addEventListener('focusout', e => {
  if (e.target && e.target.tagName === 'INPUT' && stack.length) setTimeout(() => { if (stack.length) window.scrollTo(0, lockY); }, 80);
});
document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-drag]')) dragStart(e); });
document.addEventListener('pointermove', e => { if (drag) dragMove(e); }, { passive: false });
document.addEventListener('pointerup', e => { if (drag) dragEnd(e); });
document.addEventListener('pointercancel', e => { if (drag) dragEnd(e); });
// stop the page from scrolling while a category is being dragged
document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });

let shownDay = sod(Date.now());
document.addEventListener('visibilitychange', () => {
  if (!S) return;
  if (document.hidden) { ghFlush(); return; }
  if (sod(Date.now()) !== shownDay && !stack.length) { shownDay = sod(Date.now()); refresh(); }
  limTick();
  ghPull();
  loadRates();
  if (swReg) swReg.update().catch(() => {});
});
window.addEventListener('online', () => { if (S) ghPull(); });
// the app open twice (two browser tabs): show what the other one saved, so that neither overwrites the other
window.addEventListener('storage', e => {
  if (!S || (e.key !== KEY && e.key !== TOKKEY)) return;
  if (e.key === KEY) {
    if (!e.newValue || e.newValue === lastRaw) return;
    let n;
    try { n = normalize(JSON.parse(e.newValue)); } catch (x) { return; }
    // saved at the same moment: the other tab had not seen this one's last change
    const both = e.oldValue && e.oldValue !== lastRaw && n.periods.length && S.periods.length;
    lastRaw = e.newValue;
    S = both ? mergeStates(S, n) : n;
    shadow = signatures(S);
    hideToast();            // an Undo from before would undo the other tab's change too
    if (both && syncSig(S) !== syncSig(n)) write();
  }
  refresh();
});
window.addEventListener('pagehide', () => { if (S) ghFlush(); });

/* ---------------- boot ---------------- */
function buildTabbar() {
  const tab = (id, label, icon) => `<button class="tab" data-act="tab" data-tab="${id}">${ic(icon, 22, 2)}<span>${label}</span></button>`;
  $('#tabbar').innerHTML = `<div class="tb-cap">${tab('home', 'Home', 'house')}${tab('periods', 'Periods', 'calendar')}${tab('insights', 'Insights', 'chart')}${tab('settings', 'Settings', 'sliders')}</div>
    <button class="tb-add" data-act="add" aria-label="Add">${ic('plus', 26, 2.4)}</button>`;
}
let swReg = null, updating = false;
function updError(e) {
  updating = false;
  try { localStorage.removeItem(UPD_KEY); } catch (x) { /* ignore */ }
  console.error(e); closeAll(); toast('Something went wrong. Please try again.');
}
function registerSW() {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  let had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (had && !updating) toast('My Spending was updated.', { action: () => location.reload(), label: 'Reload', ms: 15000 });
    had = true;
  });
  navigator.serviceWorker.register('sw.js').then(r => { swReg = r; }).catch(() => {});
}
/* ---------------- app updates: Settings › Check for updates ----------------
 * Tap: looks on GitHub for a newer version and says clearly what it found: "You’re up to date", or "Update available"
 * with its date and what’s new. The update starts only after you tap Update now. Then your latest data goes to GitHub
 * (when sync is on), a safety copy of your data and your GitHub key is kept on this phone, the new version is
 * downloaded and the app restarts. Updating never deletes data; after the restart the app checks that everything is
 * still here and puts back anything missing by itself, from the safety copy or from GitHub, without asking for the key. */
const UPD_KEY = 'myspending.update.v1';
const verParts = v => String(v).split('.').map(n => parseInt(n, 10) || 0);
function newerVersion(a, b) {
  const x = verParts(a), y = verParts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
}
const relDate = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? `${MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}` : ''; };
const verLine = (v, d) => `Version ${esc(v)}${relDate(d) ? ' · ' + relDate(d) : ''}`;
const noteList = t => String(t || '').split('|').map(x => x.trim().replace(/ > /g, ' › ')).filter(Boolean);
// the version on GitHub right now, its date and what's new (a unique address skips any older copy kept along the way)
async function latestInfo() {
  const r = await fetch('sw.js?check=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const t = await r.text(), v = t.match(/const VERSION = '([\d.]+)'/);
  if (!v) throw new Error('no version');
  const d = t.match(/const RELEASED = '([\d-]*)'/), n = t.match(/const NOTES = '([^']*)'/);
  return { version: v[1], date: d ? d[1] : '', notes: noteList(n && n[1]) };
}
const latestVersion = async () => (await latestInfo()).version;
// the version the offline copy on this phone is running
function swVersion(w) {
  return new Promise(res => {
    if (!w) { res(''); return; }
    const ch = new MessageChannel(), t = setTimeout(() => res(''), 1500);
    ch.port1.onmessage = e => { clearTimeout(t); res(String(e.data || '')); };
    try { w.postMessage('version', [ch.port2]); } catch (e) { clearTimeout(t); res(''); }
  });
}
// safety copy, kept apart from the app's normal storage, on this phone only
function safetyDB(mode, fn) {
  return new Promise((resolve, reject) => {
    let open;
    try { open = indexedDB.open('myspending-safety', 1); } catch (e) { reject(e); return; }
    open.onupgradeneeded = () => open.result.createObjectStore('kv');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      let tx, req;
      try { tx = db.transaction('kv', mode); req = fn(tx.objectStore('kv')); } catch (e) { db.close(); reject(e); return; }
      tx.oncomplete = () => { db.close(); resolve(req ? req.result : undefined); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
const safetySave = rec => safetyDB('readwrite', st => st.put(rec, 'last'));
const safetyLoad = () => safetyDB('readonly', st => st.get('last'));
// the safety copy keeps the GitHub key only while an update is running: once the key is back in its place, that second copy goes
async function safetyForget() {
  try {
    if (!(await indexedDB.databases()).some(d => d.name === 'myspending-safety')) return;   // nothing kept: don't create it
  } catch (e) { /* older iOS: just look */ }
  try { const r = await safetyLoad(); if (r && r.token) await safetySave(Object.assign({}, r, { token: '' })); } catch (e) { /* ignore */ }
}
// erasing your data or disconnecting GitHub removes the safety copy too
function safetyClear() { try { indexedDB.deleteDatabase('myspending-safety'); } catch (e) { /* ignore */ } }
const sleep = ms => new Promise(r => setTimeout(r, ms));
// the update sheet says one clear thing at a time: a big icon, a title, a line under it, then the rest
const UPD_IC = {
  wait: '<span class="upd-big wait"><span class="spinner"></span></span>',
  ok: `<span class="upd-big ok">${ic('check', 34, 3)}</span>`,
  new: `<span class="upd-big new">${ic('download', 30, 2.4)}</span>`,
  warn: `<span class="upd-big warn">${ic('info', 32, 2.4)}</span>`,
};
const updView = (icon, title, sub, rest = '') => `${grab}<div class="upd">${UPD_IC[icon]}<h2>${title}</h2>${sub ? `<p class="upd-sub">${sub}</p>` : ''}</div>${rest}`;
const updOK = '<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>';
const whatsNew = notes => notes && notes.length ? `<div class="upd-new"><b>What’s new</b><ul>${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : '';
let updOffer = null;   // what Update now installs
async function checkUpdate() {
  if (updating) { toast('Updating… please wait.'); return; }
  const entry = openSheet(updView('wait', 'Checking for updates…', `You have version ${esc(VERSION)}`), { kind: 'update' });
  const show = (...a) => { if (entry.alive) entry.el.innerHTML = updView(...a); };
  const t0 = Date.now();
  let info;
  try { info = await latestInfo(); }
  catch (e) {
    show('warn', 'Can’t check right now', navigator.onLine === false ? 'You’re offline. Connect to the internet and try again.' : 'Couldn’t reach GitHub. Try again in a moment.', updOK);
    return;
  }
  await sleep(Math.max(0, 700 - (Date.now() - t0)));   // long enough to see that it really checked
  if (!entry.alive) return;
  if (!newerVersion(info.version, VERSION)) {
    show('ok', 'You’re up to date', `My Spending ${verLine(VERSION, RELEASED).replace('Version ', '')}`, updOK);
    return;
  }
  updOffer = { entry, info };
  show('new', 'Update available', verLine(info.version, info.date), whatsNew(info.notes)
    + `<p class="upd-note">Your data stays on this ${deviceName()}. Before updating, ${ghConnected() ? 'it’s saved to GitHub and ' : ''}a safety copy is kept.</p>`
    + '<div class="sh-acts"><button class="btn" data-act="updateNow">Update now</button><button class="btn plain" data-act="close">Not now</button></div>');
}
async function runUpdate() {
  const offer = updOffer;
  updOffer = null;
  if (!offer || updating || !offer.entry.alive) return;
  const { entry, info } = offer, latest = info.version;
  updating = true;
  entry.el.innerHTML = `${grab}<div class="upd"><h2>Updating to ${esc(latest)}…</h2><p class="upd-sub">Keep the app open. It restarts by itself.</p></div><div class="list upd-steps"></div>`;
  const steps = $('.upd-steps', entry.el);
  const step = t => {
    steps.insertAdjacentHTML('beforeend', `<div class="row set upd-step"><span class="upd-ic"><span class="spinner sm"></span></span><span class="row-b"><span class="row-t">${esc(t)}</span><span class="row-s"></span></span></div>`);
    const row = steps.lastElementChild;
    return (ok, note = '') => {
      $('.upd-ic', row).innerHTML = ok === true ? `<span class="upd-ok">${ic('check', 15, 3)}</span>` : ok === false ? `<span class="upd-no">${ic('x', 14, 3)}</span>` : '<span class="upd-skip">–</span>';
      $('.row-s', row).textContent = note;
    };
  };
  const stop = async (title, sub) => {
    updating = false;
    try { localStorage.removeItem(UPD_KEY); } catch (e) { /* ignore */ }
    safetyForget();
    await sleep(700);
    if (entry.alive) entry.el.innerHTML = updView('warn', title, sub, updOK);
  };
  // 1. your latest data to GitHub (this also brings in changes from your other devices)
  let done = step('Backup to GitHub');
  if (ghConnected()) {
    const ok = await ghSync().catch(() => false);
    done(!!ok, ok ? 'Up to date' : 'Couldn’t reach GitHub. Your data is still on this phone.');
  } else done(null, 'GitHub sync is off');
  // 2. safety copy on this phone
  done = step('Safety copy on this phone');
  const flag = { from: VERSION, to: latest, at: Date.now(), items: countItems(S), periods: S.periods.length, all: countAll(S), safeAt: 0 };
  if (!write()) {      // a restart would lose what couldn't be saved
    done(false, 'The storage is full');
    await stop('Can’t update yet', `This ${deviceName()} couldn’t save your latest changes: its storage is full or blocked. Save a backup file first (Settings › Backup and sync), make some space, then try again.`);
    return;
  }
  try {
    const at = Date.now();
    await safetySave({ at, version: VERSION, data: localStorage.getItem(KEY) || '', token: ghToken() });
    flag.safeAt = at;
    done(true, plural(flag.items, 'expense') + ' kept safe');
  } catch (e) { done(false, 'Couldn’t make one. Your data stays where it is.'); }
  // 3. download the new version, then restart
  done = step(`Downloading version ${latest}`);
  try { localStorage.setItem(UPD_KEY, JSON.stringify(flag)); } catch (e) { /* ignore */ }
  const restart = async () => {
    done(true); step('Restarting'); await sleep(400);
    try { history.scrollRestoration = 'manual'; } catch (e) { /* ignore */ }   // the new version opens at the top
    window.scrollTo(0, 0);
    location.reload();
  };
  const sw = 'serviceWorker' in navigator ? navigator.serviceWorker : null;
  const reg = sw ? await sw.getRegistration().catch(() => null) : null;
  if (!reg) { await restart(); return; }
  const swapped = new Promise(res => sw.addEventListener('controllerchange', () => res(true), { once: true }));
  try { await reg.update(); } catch (e) { /* checked below */ }
  let nw = reg.installing || reg.waiting;
  if (!nw) {
    // already downloaded (the phone can fetch a new version by itself when the app opens)
    if (await swVersion(reg.active) === latest) { await restart(); return; }
    if (await Promise.race([swapped, sleep(1500).then(() => false)])) { await restart(); return; }
    nw = reg.installing || reg.waiting;
  }
  if (!nw) { done(false, 'Not ready yet'); await stop('Almost ready', `GitHub is still publishing version ${esc(latest)}. Try again in a few minutes.`); return; }
  const failed = new Promise(res => nw.addEventListener('statechange', () => { if (nw.state === 'redundant') res(false); }));
  if (!await Promise.race([swapped, failed, sleep(120000).then(() => false)])) {
    done(false, 'The download didn’t finish');
    await stop('Update didn’t finish', 'Nothing was changed. Check your internet connection and try again in a few minutes.');
    return;
  }
  await restart();
}
// after an update: make sure everything is still here; put back anything missing by itself, then say clearly how it went
async function afterUpdate() {
  let u = null;
  try { u = JSON.parse(localStorage.getItem(UPD_KEY) || 'null'); localStorage.removeItem(UPD_KEY); } catch (e) { u = null; }
  if (!u || typeof u !== 'object') { safetyForget(); return; }
  const missing = () => countItems(S) < (u.items || 0) || S.periods.length < (u.periods || 0) || countAll(S) < (u.all || 0);
  const more = (a, b) => countItems(a) >= countItems(b) && a.periods.length >= b.periods.length && countAll(a) >= countAll(b) && (countAll(a) > countAll(b) || a.periods.length > b.periods.length);
  let rec = null, from = '';
  try { rec = await safetyLoad(); } catch (e) { rec = null; }
  if (!rec || !u.safeAt || rec.at !== u.safeAt) rec = null;   // only the copy made for this update
  if (rec && rec.token && !ghToken()) { try { localStorage.setItem(TOKKEY, rec.token); } catch (e) { /* ignore */ } }
  if (missing() && rec && rec.data) {
    try {
      const back = normalize(JSON.parse(rec.data));
      if (more(back, S)) { S = back; shadow = signatures(S); write(true); from = 'the safety copy'; }
    } catch (e) { /* unreadable: try GitHub below */ }
  }
  if (missing() && ghConnected()) { if (await ghSync().catch(() => false) && !missing()) from = 'GitHub'; }
  if (from) { closeAll(); ui.tab = 'home'; ui.stack = []; render(); }
  if (ghToken() || !rec || !rec.token) safetyForget();
  const reached = !newerVersion(u.to, VERSION), lost = missing();
  const view = updView(reached && !lost ? 'ok' : 'warn', reached ? `Updated to ${esc(VERSION)}` : 'Update didn’t finish',
    lost ? 'Some expenses are missing. Open Settings › Backup and sync to get them back from GitHub.'
      : reached ? `${from ? 'Your data was put back from ' + from : 'Your data is safe'} · ${plural(countItems(S), 'expense')}`
        : `You still have version ${esc(VERSION)}. Your data is safe. Try again in a few minutes.`,
    (reached && !lost ? whatsNew(noteList(NOTES)) : '') + updOK);
  // shown once the opening animation is over
  const show = () => { if (splashOn) setTimeout(show, 250); else openSheet(view, { kind: 'update' }); };
  show();
}
/* ---------------- opening animation ----------------
 * Shown on a fresh start only (a new page load of the Home Screen app), never when you come back to it. */
const INTROS = [
  ['writing', 'Writing', 'The name is written, then moves up'],
  ['signature', 'Signature', 'The name is signed by hand, then opens like doors'],
  ['receipt', 'Receipt', 'A receipt prints this period’s total, then tears off'],
  ['count', 'Count up', 'This period’s total counts up'],
  ['wallet', 'Wallet', 'Your card flips in and slides into place'],
  ['walletsign', 'Wallet + Signature', 'Your card flips in, the name is signed on it by hand, then it slides into place'],
  ['card', 'Card', 'The screen shrinks into your card'],
  ['lime', 'Lime', 'The app icon pops up, then slides away'],
  ['shine', 'Shine', 'Your logo appears as a light passes over it, then the screen opens'],
  ['bounce', 'Bounce', 'The letters jump in one by one, then slide away'],
];
const secStr = n => (n % 1 ? n.toFixed(1) : String(n)) + ' s';
const introLabel = () => S.settings.intro === 'off' ? 'Off' : ((INTROS.find(x => x[0] === S.settings.intro) || INTROS[0])[1] + ' · ' + secStr(S.settings.introSec));
const reduceMotion = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
// starts once the app is drawn underneath; lasts the chosen length (D, in ms)
function playSplash() {
  const el = $('#splash');
  if (!el) return;
  if (!splashOn) { el.remove(); return; }
  const fn = { signature: introSignature, receipt: introReceipt, count: introCount, wallet: introWallet, walletsign: introWalletSign, card: introCard, lime: introLime, shine: introShine, bounce: introBounce }[document.documentElement.getAttribute('data-splash')] || introWriting;
  const D = Math.round((S ? S.settings.introSec : 1.5) * 1000);
  const done = () => { el.remove(); document.documentElement.classList.remove('app-open'); splashOn = false; applyTheme(); };
  requestAnimationFrame(() => requestAnimationFrame(() => {
    try { if (!el.animate) throw new Error('no animations'); fn(el, D, done); }
    catch (e) { console.error(e); done(); }
  }));
}
const barBack = () => { splashOn = false; applyTheme(); };   // status bar back to normal as the app shows
// writing: letters appear one by one with a pen line; the end moves everything up
function introWriting(el, D, done) {
  const E = Math.min(700, Math.max(380, D * 0.3)), step = (D - E) * 0.8 / 10.6;
  el.style.setProperty('--st', step + 'ms');
  el.classList.add('go');
  setTimeout(() => {
    barBack();
    const name = el.querySelector('.sp-name'), ease = 'cubic-bezier(.65,0,.35,1)';
    if (name) name.animate([{ transform: 'translate(-50%, -50%)', opacity: 1 }, { transform: 'translate(-50%, calc(-50% - 110px))', opacity: .5 }], { duration: E, easing: ease, fill: 'forwards' });
    el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: E, easing: ease, fill: 'forwards' }).onfinish = done;
  }, D - E);
}
// signature: the name is signed by hand with a glowing pen, a flourish underlines it, then the screen opens like doors
function introSignature(el, D, done) {
  const E = Math.min(800, Math.max(420, D * 0.28)), body = D - E;
  el.style.setProperty('--sw', Math.round(body * 0.62) + 'ms');
  el.style.setProperty('--fw', Math.round(body * 0.22) + 'ms');
  el.classList.add('go');
  setTimeout(() => { barBack(); splashDoors(el, E, done); }, body);
}
// split what's on screen into two halves that slide apart
function splashDoors(el, E, done) {
  el.classList.add('fin');
  const top = document.createElement('div'), bot = document.createElement('div');
  top.className = 'sp-door top'; bot.className = 'sp-door bot';
  for (const k of [...el.children]) {
    const c = k.cloneNode(true);
    c.removeAttribute('id');
    bot.appendChild(c); top.appendChild(k);
  }
  el.append(top, bot);
  const o = { duration: E, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' };
  top.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-52%)' }], o);
  bot.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(52%)' }], o).onfinish = done;
}
// receipt: a paper receipt with this period's total feeds out of a printer slot, tears off and flies away
function receiptHTML() {
  const p = S.periods.length ? cur() : null, st = p ? stats(p) : null;
  const code = p ? p.currency : mainCur(), total = st ? Math.max(0, st.total) : 0;
  const fixed = total % 100 !== 0 && !zeroDec(code), now = new Date(), two = n => String(n).padStart(2, '0');
  const day = d => `${MONTHS[d.getMonth()].toUpperCase()} ${d.getDate()}, ${d.getFullYear()}`;
  const row = (a, b, cls = '') => `<div class="r-row${cls ? ' ' + cls : ''}"><span>${esc(a)}</span><span>${esc(b)}</span></div>`;
  return `<div class="sp-paper"><div class="r-name">MY SPENDING</div><div class="r-sub">PERSONAL RECEIPT</div>`
    + row('DATE', day(now)) + row('TIME', `${two(now.getHours())}:${two(now.getMinutes())}`) + '<div class="r-cut"></div>'
    + (p ? row('SINCE', day(new Date(p.start))) + row('ENTRIES', String(p.items.length)) : row('PERIOD', 'NEW'))
    + row('TOTAL', `${fixed ? money(total, code, { fixed: true }) : money(total, code)} ${code}`, 'r-tot')
    + '<div class="r-cut"></div><div class="r-thx">THANK YOU</div><div class="r-bar"></div></div>';
}
function introReceipt(el, D, done) {
  const box = el.querySelector('.sp-rcpt');
  if (!box) { done(); return; }
  box.innerHTML = receiptHTML();
  const H = box.firstElementChild.offsetHeight;
  const E = Math.min(900, Math.max(450, D * 0.3)), body = D - E;
  box.animate([{ height: '0px' }, { height: H + 'px' }], { duration: body * 0.82, easing: 'cubic-bezier(.3,.15,.55,1)', fill: 'forwards' });
  setTimeout(() => {
    barBack();
    const fly = box.animate([
      { transform: 'translateX(-50%) translateY(0) rotate(0deg)' },
      { transform: 'translateX(-50%) translateY(7px) rotate(-1.6deg)', offset: .16 },
      { transform: 'translateX(-50%) translateY(-125vh) rotate(-9deg)' }], { duration: E, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    for (const x of [$('#spCard'), el.querySelector('.sp-slot')]) {
      if (x) x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: E * 0.55, delay: E * 0.45, easing: 'ease-out', fill: 'forwards' });
    }
    fly.onfinish = done;
  }, body);
}
// count up: this period's total counts from 0, then it all zooms away
function introCount(el, D, done) {
  const box = el.querySelector('.sp-num'), out = box && box.querySelector('b');
  const E = Math.min(650, Math.max(350, D * 0.25)), C = (D - E) * 0.72;
  const p = S.periods.length ? cur() : null, total = p ? Math.max(0, stats(p).total) : 0, code = p ? p.currency : mainCur();
  const fixed = total % 100 !== 0 && !zeroDec(code);
  const show = v => fixed ? money(v, code, { fixed: true }) : money(Math.round(v / 100) * 100, code);
  if (box) box.querySelector('small').textContent = code;
  if (out) out.textContent = show(0);
  el.classList.add('go');
  const t0 = performance.now();
  const tick = now => {
    const k = Math.min(1, (now - t0) / C);
    if (out) out.textContent = show(total * (1 - Math.pow(1 - k, 3)));
    if (k < 1 && el.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  setTimeout(() => {
    barBack();
    if (out) out.textContent = show(total);
    el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.08)' }], { duration: E, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = done;
  }, D - E);
}
// your card, as it is on Home, in the middle of the screen (Wallet and Wallet + Signature)
function walletCard(el) {
  const target = $('#view .mc'), t = target && target.getBoundingClientRect();
  const W = innerWidth, H = innerHeight, cw = t ? t.width : Math.min(W - 32, 360), ch = t ? t.height : 220;
  let card;
  if (target) card = target.cloneNode(true);
  else {
    card = document.createElement('div');
    card.className = 'mc k-' + S.settings.cardColor;
    card.innerHTML = '<span class="holo"></span><span class="mc-lo"><b>my</b><br>spending</span><span class="chip"></span>';
  }
  card.removeAttribute('data-act'); card.removeAttribute('data-id');
  card.classList.add('sp-wcard');
  card.insertAdjacentHTML('beforeend', '<span class="sp-shine"></span>');
  const x = (W - cw) / 2, y = (H - ch) / 2 - 12;
  Object.assign(card.style, { left: x + 'px', top: y + 'px', width: cw + 'px', height: ch + 'px' });
  el.appendChild(card);
  return { card, t, x, y, cw, ch };
}
const FLIP_IN = [{ transform: 'perspective(1200px) rotateY(-100deg) scale(.86)', opacity: 0 },
  { transform: 'perspective(1200px) rotateY(10deg) scale(1.02)', opacity: 1, offset: .72 },
  { transform: 'perspective(1200px) rotateY(0deg) scale(1)', opacity: 1 }];
const shineOver = (card, duration, delay) => card.querySelector('.sp-shine').animate(
  [{ transform: 'translateX(-160%) skewX(-18deg)' }, { transform: 'translateX(300%) skewX(-18deg)' }], { duration, delay, easing: 'ease-in-out', fill: 'forwards' });
// the card slides into its place on Home while the background fades, then the rest fades
function walletLand(el, w, Y, done) {
  barBack();
  const back = $('#spCard'), { card, t, x, y } = w;
  if (back) back.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Y, easing: 'ease-out', fill: 'forwards' });
  const end = t ? [{ transform: 'translate(0px, 0px)', opacity: 1 }, { transform: `translate(${t.left - x}px, ${t.top - y}px)`, opacity: 1 }]
    : [{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: 'translateY(-50px) scale(.92)', opacity: 0 }];
  card.animate(end, { duration: Y, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' }).onfinish = () => {
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'ease-out', fill: 'forwards' }).onfinish = done;
  };
}
// wallet: your card flips in, a light passes over it, then it slides into its place on Home
function introWallet(el, D, done) {
  const w = walletCard(el);
  const F = Math.min(1100, Math.max(450, D * 0.3)), Y = Math.min(800, Math.max(480, D * 0.25)), hold = Math.max(0, D - F - Y - 140);
  w.card.animate(FLIP_IN, { duration: F, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  shineOver(w.card, Math.max(520, hold + F * 0.35), F * 0.65);
  setTimeout(() => walletLand(el, w, Y, done), F + hold);
}
// wallet + signature: your card flips in, "My Spending" is signed on it by hand with a glowing pen and underlined
// with a flourish, a light passes, then the card slides into its place on Home as the signature turns into the card's name
const CARD_INFO = '.mc-lo,.mc-cp,.mc-tl,.mc-tn,.mc-det';
function introWalletSign(el, D, done) {
  const w = walletCard(el), { card, cw } = w;
  card.classList.add('signing');
  card.insertAdjacentHTML('beforeend', '<span class="sp-csign"><span class="sp-sig">My Spending</span><svg class="sp-flourish" viewBox="0 0 300 44" aria-hidden="true">'
    + '<path pathLength="1" d="M8 30 C 64 44, 132 40, 178 26 S 262 6, 292 16"/></svg><span class="sp-nib"></span></span>');
  const sign = card.querySelector('.sp-csign');
  sign.style.fontSize = Math.round(Math.min(cw * 0.13, 54)) + 'px';   // fits under the chip
  const F = Math.min(950, Math.max(380, D * 0.24)), Y = Math.min(750, Math.max(460, D * 0.22));
  const start = Math.round(F * 0.6), body = Math.max(380, D - start - Y - 90);   // writing starts as the card turns to face you
  const sw = Math.round(body * 0.7), fw = Math.round(body * 0.24);
  sign.style.setProperty('--sd', start + 'ms'); sign.style.setProperty('--sw', sw + 'ms'); sign.style.setProperty('--fw', fw + 'ms');
  card.animate(FLIP_IN, { duration: F, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  sign.classList.add('go');
  shineOver(card, Math.max(480, body * 0.45), start + sw * 0.8);
  setTimeout(() => {
    // the signature shrinks into the card's name; the card's own details come back as it lands
    const lo = card.querySelector('.mc-lo'), a = sign.getBoundingClientRect(), b = lo ? lo.getBoundingClientRect() : null;
    const o = { duration: Math.round(Y * 0.7), easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' };
    if (b && a.width) {
      const dx = (b.left + b.width / 2) - (a.left + a.width / 2), dy = (b.top + b.height / 2) - (a.top + a.height / 2), k = Math.max(.18, b.width / a.width);
      sign.animate([{ transform: 'translate(-50%, -50%)', opacity: 1 }, { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${k})`, opacity: 0 }], o);
    } else sign.animate([{ opacity: 1 }, { opacity: 0 }], o);
    for (const k of card.querySelectorAll(CARD_INFO)) k.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.round(Y * 0.75), delay: Math.round(Y * 0.15), easing: 'ease-out', fill: 'both' });
    card.classList.remove('signing');
    walletLand(el, w, Y, done);
  }, start + body);
}
// lime: the app icon's bold "my" pops up on lime, "spending" slides in under it, then it all slides up and away
function introLime(el, D, done) {
  const box = el.querySelector('.sp-lime'), my = box && box.querySelector('b'), sp = box && box.querySelector('span');
  if (!box || !my || !sp) { done(); return; }
  const E = Math.min(800, Math.max(380, D * 0.3)), P = Math.min(950, Math.max(430, (D - E) * 0.62));
  my.animate([{ opacity: 0, transform: 'scale(.45)' }, { opacity: 1, transform: 'scale(1.07)', offset: .62 }, { opacity: 1, transform: 'scale(1)' }],
    { duration: P, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  sp.animate([{ opacity: 0, transform: 'translateY(45%)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: Math.round(P * .7), delay: Math.round(P * .42), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' });
  setTimeout(() => {
    barBack();
    const o = { duration: E, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' };
    box.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-24vh)' }], o);
    el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], o).onfinish = done;
  }, D - E);
}
// shine: the logo comes in on your card color as a light passes over it, then the screen opens up
function introShine(el, D, done) {
  const box = el.querySelector('.sp-lime'), my = box && box.querySelector('b'), sp = box && box.querySelector('span');
  if (!box || !my || !sp) { done(); return; }
  const E = Math.min(700, Math.max(360, D * 0.28)), P = Math.min(900, Math.max(420, (D - E) * 0.55)), ease = 'cubic-bezier(.2,.8,.2,1)';
  my.animate([{ opacity: 0, transform: 'translateY(18px) scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: P, easing: ease, fill: 'both' });
  sp.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: P, delay: Math.round(P * 0.25), easing: ease, fill: 'both' });
  const sh = document.createElement('div');
  sh.className = 'sp-shine';
  el.appendChild(sh);
  sh.animate([{ transform: 'translateX(0) skewX(-18deg)' }, { transform: `translateX(${Math.round(innerWidth * 2.6)}px) skewX(-18deg)` }],
    { duration: Math.max(520, Math.round((D - E) * 0.55)), delay: Math.round(P * 0.55), easing: 'cubic-bezier(.45,0,.2,1)', fill: 'both' });
  setTimeout(() => {
    barBack();
    el.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.12)' }], { duration: E, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = done;
  }, D - E);
}
// bounce: the letters of the name jump in one by one, then everything slides up
function introBounce(el, D, done) {
  const box = el.querySelector('.sp-lime'), my = box && box.querySelector('b'), sp = box && box.querySelector('span');
  if (!box || !my || !sp) { done(); return; }
  const split = n => { const t = n.textContent; n.textContent = ''; n.style.opacity = 1; return Array.from(t).map(ch => { const s = document.createElement('i'); s.className = 'lt'; s.textContent = ch; n.appendChild(s); return s; }); };
  const letters = split(my).concat(split(sp));
  const E = Math.min(800, Math.max(380, D * 0.3)), step = Math.min(70, Math.max(28, (D - E) * 0.45 / letters.length));
  letters.forEach((l, i) => l.animate([{ opacity: 0, transform: 'translateY(70%) scale(.6)' }, { opacity: 1, transform: 'translateY(-14%) scale(1.06)', offset: 0.6 }, { opacity: 1, transform: 'none' }],
    { duration: 520, delay: Math.round(i * step), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' }));
  setTimeout(() => {
    barBack();
    const o = { duration: E, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' };
    box.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-24vh)' }], o);
    el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], o).onfinish = done;
  }, D - E);
}
// card: the name shows while a light passes, then the screen shrinks into the card on Home
function introCard(el, D, done) {
  const M = Math.min(900, Math.max(560, D * 0.4)), F = 180, hold = Math.max(0, D - M - F + 60);
  if (hold > 250) { el.style.setProperty('--hold', hold + 'ms'); el.classList.add('go'); }
  setTimeout(() => { barBack(); splashCard(el, done, M, F); }, hold);
}
function splashCard(el, done, M = 640, F = 200) {
  const card = $('#spCard'), name = el.querySelector('.sp-name'), sweep = el.querySelector('.sp-sweep');
  const target = $('#view .mc'), logo = target && target.querySelector('.mc-lo');
  const t = target && target.getBoundingClientRect();
  if (sweep) sweep.style.display = 'none';
  if (!card || !name || !logo || t.bottom < 0 || t.top > innerHeight) {
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'forwards' }).onfinish = done;
    return;
  }
  const n = name.getBoundingClientRect(), g = logo.getBoundingClientRect();
  const sc = parseFloat(getComputedStyle(logo).fontSize) / parseFloat(getComputedStyle(name).fontSize);
  Object.assign(name.style, { left: n.left + 'px', top: n.top + 'px', transform: 'none' });
  const o = { duration: M, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'forwards' };
  card.animate([{ left: '0px', top: '0px', width: innerWidth + 'px', height: innerHeight + 'px', borderRadius: '0px' },
    { left: t.left + 'px', top: t.top + 'px', width: t.width + 'px', height: t.height + 'px', borderRadius: getComputedStyle(target).borderTopLeftRadius }], o);
  name.animate([{ transform: 'translate(0px, 0px) scale(1)' }, { transform: `translate(${g.left - n.left}px, ${g.top - n.top}px) scale(${sc})` }], o);
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: F, delay: M - 60, easing: 'ease-out', fill: 'forwards' }).onfinish = done;
}
const SPLASH_LETTERS = [['m',0],['y',1],['s',2.6],['p',3.6],['e',4.6],['n',5.6],['d',6.6],['i',7.6],['n',8.6],['g',9.6]];   // letter, when the pen reaches it
const splashHTML = () => `<div id="splash" aria-hidden="true"><div id="spCard" class="mc sp-bg k-${S.settings.cardColor}"><span class="holo"></span></div><span class="sp-sweep"></span><div class="sp-name">`
  + [SPLASH_LETTERS.slice(0, 2), SPLASH_LETTERS.slice(2)].map(w => `<span class="w">${w.map(([ch, d]) => `<i style="--d:${d}"><b>${ch}</b></i>`).join('')}</span>`).join('')
  + '</div><div class="sp-num"><span class="sp-l">Spent this period</span><b>0</b><small></small></div>'
  + '<div class="sp-sign"><span class="sp-sig">My Spending</span><svg class="sp-flourish" viewBox="0 0 300 44" aria-hidden="true"><path pathLength="1" d="M8 30 C 64 44, 132 40, 178 26 S 262 6, 292 16"/></svg><span class="sp-nib"></span></div>'
  + '<div class="sp-slot"></div><div class="sp-rcpt"></div><div class="sp-lime"><b>my</b><span>spending</span></div></div>';
// play it now (from Settings), on Home, as it looks when the app starts
function splashPreview() {
  closeAll();
  if (ui.tab !== 'home' || ui.stack.length) setTab('home');
  window.scrollTo(0, 0);
  const old = $('#splash');
  if (old) old.remove();
  const h = document.documentElement;
  h.setAttribute('data-splash', S.settings.intro);
  h.classList.add('app-open');
  document.body.insertAdjacentHTML('afterbegin', splashHTML());
  splashOn = true; applyTheme();
  playSplash();
}
function boot() {
  S = load();
  shadow = signatures(S);
  if (S.periods.length) fixIcons();
  if (!S.periods.length) ob.currency = S.settings.mainCurrency || 'EGP';
  buildTabbar();
  render();
  if (!storageOK) infoSheet('Storage is blocked', 'This browser isn’t letting My Spending save data. Open it from the Home Screen icon, or turn off Private Browsing.');
  if (S.periods.length) {
    askPersistent();
    loadRates();
    if (ghConnected() && S.settings.gh.auto) setTimeout(ghPull, 800);
  }
  registerSW();
  playSplash();
  afterUpdate();
}
/* TEST HOOK */
// for the automated tests: the build leaves this out of the app that people use
window.__ms = {
  get state() { return S; }, set state(v) { S = normalize(v); shadow = signatures(S); write(true); render(); },
  render, refresh, version: VERSION, A, go, openAdd, mergeStates, syncSig, refreshIqd, fxFor, normalize, stats, rangeData, parseCSV, analyze, buildRows, parseDateStr, parseAmount, importFile, getRate,
  get ui() { return ui; }, get wide() { return { wide: isWide(), split: inSplit }; }, get importState() { return importState; }, safetyLoad, latestVersion, latestInfo, newerVersion, get gh() { return { busy: !!ghRun, dirty: ghDirty }; }, ghFlush, ghSync, guessIcon, persistNow() { persist(); refresh(); }, donSums, donCur, safeId, ghPut, limState, limNow, limCalc, limEst, limWhen, limLeft
};
Object.defineProperty(ui, 'ledger', { get() { return ui.deck === 'ledger'; }, set(v) { ui.deck = v ? 'ledger' : 'spend'; } });   // the older tests' name for it
/* END TEST HOOK */
boot();
})();
