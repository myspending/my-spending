/* ---------------- add / edit an expense or a donation ----------------
 * A donation (a.don) has no category: in its place the sheet shows what the amount is worth in EGP, USD and IQD. */
let addState = null;
function amtCents(s) { const v = parseFloat(s); return Number.isFinite(v) ? Math.round(v * 100) : 0; }
function amtString(cents, code) {
  if (zeroDec(code)) return String(Math.round(cents / 100));
  const s = (cents / 100).toFixed(2);
  return s.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}
function amtDisplay(s) {
  if (!s) return '0';
  const parts = s.split('.');
  const i = parts[0] ? Number(parts[0]).toLocaleString('en-US') : '0';
  return parts.length > 1 ? `${i}.${parts[1]}` : i;
}
function openAdd(item, period, opts = {}) {
  const p = period || cur();
  const pc = p.currency;
  if (item) {
    addState = { pid: p.id, editId: item.id, cur: item.oc || pc, amt: amtString(item.oc ? item.oa : item.amt, item.oc || pc), cat: item.cat,
      note: item.note, ts: noon(item.ts), rate: item.oc ? item.rate : 1, rateKind: item.oc ? 'custom' : 'same' };
  } else {
    const ts = p.end == null ? noon(Date.now()) : noon(Math.min(p.end, Date.now()));
    addState = { pid: p.id, editId: null, cur: pc, amt: '', cat: opts.cat || null, note: '', ts, rate: 1, rateKind: 'same' };
  }
  const a = addState, don = isDon(p);
  a.don = don;
  const html = `<div class="add${don ? ' don' : ''}">${grab}
    <div class="snav"><button class="snav-l" data-act="close">Cancel</button><h2 class="snav-t">${don ? (item ? 'Edit donation' : 'New donation') : item ? 'Edit expense' : 'New expense'}</h2>
      <span class="snav-r">${item ? `<button class="snav-a red" data-act="delItem">Delete</button>` : ''}</span></div>
    <div class="add-scroll">
      <div class="amt-wrap"><div class="amt-line"><span id="amtV" class="amt zero">0</span><button class="cur-chip" data-act="addCur">${esc(a.cur)}${ic('down', 15, 2.4)}</button></div>
        <p id="addSub" class="add-sub"></p><p id="addFx" class="add-sub fx"></p></div>
      ${don ? '<div id="addVals" class="add-vals" aria-live="polite"></div>' : '<div id="addCats" class="add-cats" role="group" aria-label="Category"></div>'}
      <div class="add-fields"><input id="note" class="field grow" type="text" maxlength="120" placeholder="${don ? 'Who or what for? (optional)' : 'Note (optional)'}" autocomplete="off" enterkeyhint="done" dir="auto" value="${esc(a.note)}">
        <button class="field when" data-act="when">${ic('calendar', 16, 2)}<span id="whenTxt"></span></button></div>
      <div class="save-wrap save2"><button id="saveBtn" class="btn save" data-act="saveItem" data-m="cash" disabled>Type the amount</button><button id="saveCard" class="btn save card" data-act="saveItem" data-m="card" hidden>Iraqi card</button></div>
    </div>
    <div class="kb"><div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'].map(k => `<button class="key${k === 'back' ? ' del' : ''}" data-act="key" data-k="${k}"${k === '.' ? ' aria-label="Decimal point"' : k === 'back' ? ' aria-label="Delete last digit"' : ''}>${k === 'back' ? ic('backspace', 26, 1.8) : k}</button>`).join('')}</div></div>
  </div>`;
  openSheet(html, { full: true, kind: 'add', onClose: () => { if (addState === a) addState = null; } });
  if (a.cur !== pc && a.rateKind !== 'custom') resolveRate();
  drawAddCats();
  updateAdd();
  // the dinar's market rate can be missing or a few hours old: get it while the amount is typed
  const q = S.settings.iqd;
  refreshIqd().then(n => { if (n === q || addState !== a) return; if (a.rateKind === 'auto') resolveRate(); updateAdd(); }).catch(() => {});
}
function drawAddCats() {
  const a = addState, box = $('#addCats');
  if (!a || !box) return;
  const { main, rest } = catLists(a.cat), big = main.length < 12;       // with More or New: 3 rows of 4
  const tile = c => `<button class="ag" data-act="pickCat" data-cat="${c.id}" aria-pressed="${c.id === a.cat}">${catIcon(c.id, big ? 54 : 48, big ? 26 : 23)}<span>${esc(c.name)}</span></button>`;
  const add = `<button class="ag new" data-act="newCat" data-from="add"><span class="sq">${ic('plus', 22, 2.2)}</span><span>New</span></button>`;
  const more = `<button class="ag more" data-act="catMore" aria-label="More categories"><span class="sq">${ic('more', 24, 2.6)}</span><span>More</span></button>`;
  box.classList.toggle('big', big);
  box.innerHTML = main.map(tile).join('') + (!rest.length ? add : !a.more ? more : `<p class="ag-h">More categories</p>${rest.map(tile).join('')}${add}`);
  // a long name gets smaller letters before it is cut
  for (const el of $$('.ag>span:last-child', box)) for (let px = big ? 12 : 11.5; el.scrollWidth > el.clientWidth && px > 9; px -= .5) el.style.fontSize = px - .5 + 'px';
}
function resolveRate() {
  const a = addState, p = byId(a.pid);
  a.rateFail = false;
  if (a.cur === p.currency) { a.rate = 1; a.rateKind = 'same'; return; }
  const r = getRate(a.cur, p.currency);
  if (r) { a.rate = r.rate; a.rateKind = r.kind; } else { a.rate = null; a.rateKind = null; }
  if (S.settings.rateAuto && (!r || r.kind === 'auto')) {
    a.rateLoading = !r;
    refreshRates().then(() => {
      if (addState !== a || a.rateKind === 'custom' || a.rateKind === 'manual') return;
      const r2 = getRate(a.cur, p.currency);
      a.rateLoading = false;
      if (r2) { a.rate = r2.rate; a.rateKind = r2.kind; }
      updateAdd();
    }).catch(() => { if (addState === a) { a.rateLoading = false; a.rateFail = !a.rate; updateAdd(); } });
  }
}
function addBase() {
  const a = addState;
  const cents = amtCents(a.amt);
  if (a.rateKind === 'same') return cents;
  return a.rate ? Math.round(cents * a.rate) : 0;
}
function updateAdd() {
  const a = addState;
  if (!a) return;
  const p = byId(a.pid);
  if (!p) return;
  const el = $('#amtV');
  if (!el) return;
  const shown = amtDisplay(a.amt);
  el.textContent = shown;
  el.className = 'amt' + (a.amt ? '' : ' zero') + (shown.length > 10 ? ' xl' : shown.length > 7 ? ' l' : '');
  const chip = $('.cur-chip');
  if (chip) chip.innerHTML = `${esc(a.cur)}${ic('down', 15, 2.4)}`;
  $$('#addCats .ag[data-cat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === a.cat)));
  const dot = $('.key[data-k="."]');
  if (dot) dot.disabled = zeroDec(a.cur);
  // line under the amount
  let sub;
  if (a.cur === p.currency) sub = `${ic('calendar', 14, 2)}<span>${p.end == null ? 'Adds to this period' : `Adds to “<bdi>${esc(pTitle(p))}</bdi>”`}</span>`;
  else if (a.rate) {
    const base = addBase();
    sub = `<span>≈ <b>${money(base || 0, p.currency, { fixed: true })} ${esc(p.currency)}</b> · 1 ${esc(a.cur)} = ${rateStr(a.rate)}${a.rateKind === 'manual' || a.rateKind === 'custom' ? ' (yours)' : ''}</span><button class="lnk sm" data-act="editRate">${ic('pencil', 12, 2.4)}Edit</button>`;
  } else if (a.rateLoading) sub = `<span>Getting today’s ${esc(a.cur)} rate…</span>`;
  else sub = `<span>No ${esc(a.cur)} rate${a.rateFail ? ' (offline)' : ''}.</span><button class="lnk sm" data-act="editRate">Enter rate</button>`;
  $('#addSub').innerHTML = sub;
  // date
  const d = sod(a.ts), t = sod(Date.now());
  $('#whenTxt').textContent = d === t ? 'Today' : d === sod(addDays(t, -1)) ? 'Yesterday' : fDay(a.ts);
  const cents = amtCents(a.amt), btn = $('#saveBtn');
  const needRate = a.cur !== p.currency && !a.rate;
  btn.disabled = !(cents > 0 && (a.don || a.cat)) || needRate;
  const card = $('#saveCard'), item = a.editId ? p.items.find(i => i.id === a.editId) : null, was = item && item.fx ? item.fx.m : '';
  if (btn.disabled) { btn.textContent = !(cents > 0) ? 'Type the amount' : !a.don && !a.cat ? 'Pick a category' : 'Enter the rate first'; btn.removeAttribute('aria-label'); if (card) card.hidden = true; }
  else {
    btn.innerHTML = `${ic('coins', 18, 2.2)}<span>Paid cash</span>`;
    btn.setAttribute('aria-label', `Save ${amtDisplay(a.amt)} ${a.cur}, paid cash`);
    btn.classList.toggle('was', was === 'cash');
    if (card) { card.hidden = false; card.innerHTML = `${ic('card', 18, 2.2)}<span>Iraqi card</span>`; card.setAttribute('aria-label', `Save ${amtDisplay(a.amt)} ${a.cur}, paid with the Iraqi card`); card.classList.toggle('was', was === 'card'); }
  }
  const fxl = $('#addFx'), vals = $('#addVals');
  if (vals) vals.innerHTML = donValues(a, p);
  else if (fxl) fxl.innerHTML = addFxText(a, p);
}
function keyPress(k) {
  const a = addState;
  if (!a) return;
  let s = a.amt;
  if (k === 'back') s = s.slice(0, -1);
  else if (k === '.') { if (zeroDec(a.cur) || s.includes('.')) return; s = (s || '0') + '.'; }
  else if (/^\d$/.test(k)) {
    if (s.includes('.')) { if (s.split('.')[1].length >= 2) return; }
    else if (s.replace(/^0+/, '').length >= 10) return;
    s = s === '0' ? k : s + k;
  } else return;
  a.amt = s;
  updateAdd();
}
function saveItem(method) {
  const a = addState;
  if (!a) return;
  const p = byId(a.pid);
  const cents = amtCents(a.amt);
  if (!(cents > 0) || !(a.don || a.cat) || !p) return;
  const foreign = a.cur !== p.currency;
  if (foreign && !a.rate) return;
  const base = addBase();
  if (!(base > 0)) { toast('That amount is too small after converting.'); return; }
  const note = ($('#note') ? $('#note').value : a.note).trim().slice(0, 120);
  const before = snapshot();
  const fields = { amt: base, note, ts: noon(a.ts) };
  if (!a.don) fields.cat = a.cat;
  let it;
  if (a.editId) {
    it = p.items.find(i => i.id === a.editId);
    if (!it) { closeSheet(); return; }
    Object.assign(it, fields);
  } else {
    it = Object.assign({ id: uid(), c: Date.now() }, fields);
    p.items.push(it);
  }
  if (foreign) Object.assign(it, { oc: a.cur, oa: cents, rate: a.rate });
  else { delete it.oc; delete it.oa; delete it.rate; }
  // its value in USD and IQD, kept from today (only for expenses added from version 2.3 on)
  const m = method === 'card' ? 'card' : 'cash';
  const wait = a.don && m === 'cash' && iqdJob && !iqdMine() && !iqdMarket();      // the market rate is on its way: donFill adds the values when it is here
  if (!a.editId) { const f = wait ? null : fxFor(cents, a.cur, m, null); if (f) it.fx = f; }
  else if (it.fx || a.don) { const f = fxFor(cents, a.cur, m, it.fx || null); if (f) it.fx = f; }
  if (a.don) { if (it.fx || m !== 'card') delete it.pm; else it.pm = 'card'; }
  if (foreign) {
    const rc = S.settings.recentCur.filter(c => c !== a.cur);
    rc.unshift(a.cur);
    S.settings.recentCur = rc.slice(0, 6);
  }
  const msg = `${a.editId ? 'Updated' : a.don ? 'Donation saved' : 'Saved'} · ${a.don ? '' : catName(a.cat) + ' '}${amtDisplay(a.amt)} ${a.cur}${m === 'card' ? ' · Iraqi card' : ''}`;
  persist();
  closeAll();
  render();
  withUndo(msg, before);
}
function openWhen() {
  const a = addState, p = byId(a.pid);
  const maxTs = p.end == null ? Date.now() : Math.min(p.end, Date.now());
  const t = sod(Date.now());
  const quick = p.end == null
    ? `<div class="chips"><button class="chp" data-act="whenQuick" data-d="0">Today</button><button class="chp" data-act="whenQuick" data-d="1">Yesterday</button><button class="chp" data-act="whenQuick" data-d="2">${fMD(addDays(t, -2))}</button></div>` : '';
  openSheet(`${head('Which day?', 'Only the date is saved.')}${quick}
    <label class="fl">Date<input id="wDate" class="field" type="date" min="${dateKey(p.start)}" max="${dateKey(maxTs)}" value="${dateKey(a.ts)}"></label>
    <p class="fn">${p.end == null ? `This period started on ${fMDY(p.start)}.` : `This period ran from ${fMDY(p.start)} to ${fMDY(p.end)}.`}</p>
    <div class="sh-acts"><button class="btn" data-act="whenOk">Done</button></div>`, { kind: 'when' });
}

/* ---------------- currency picker ---------------- */
function openCurrency(selected, onPick, opts = {}) {
  const all = allCurrencies();
  const find = c => all.find(x => x.code === c) || { code: c, name: curName(c) };
  const favs = S.settings.favorites.map(find);
  const recent = S.settings.recentCur.filter(c => !S.settings.favorites.includes(c)).map(find);
  const row = x => `<button class="row cur" data-act="pickCur" data-code="${x.code}" data-q="${esc((x.code + ' ' + x.name).toLowerCase())}"><span class="cb">${x.code}</span><span class="row-b"><span class="row-t">${esc(x.name)}${x.code === mainCur() ? ' <small>· main</small>' : ''}</span></span>${x.code === selected ? `<span class="ck">${ic('check', 20, 2.6)}</span>` : ''}</button>`;
  openSheet(`${sheetNav(opts.title || 'Currency', '', 'Cancel')}
    <div class="search"><span>${ic('search', 17, 2.2)}</span><input id="curSearch" type="search" placeholder="Search currency" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
    <div class="cur-list"><p class="gl" data-g="1">Favorites</p><div class="list">${favs.map(row).join('')}</div>
    ${recent.length ? `<p class="gl" data-g="1">Recent</p><div class="list">${recent.map(row).join('')}</div>` : ''}
    <p class="gl" data-g="1">All currencies</p><div class="list">${all.filter(x => !S.settings.favorites.includes(x.code)).map(row).join('')}</div></div>`, { kind: 'currency', onPick, tall: true });
}
function filterCurrencies(q) {
  q = q.trim().toLowerCase();
  const e = topSheet();
  if (!e) return;
  $$('.cur-list [data-q]', e.el).forEach(b => { b.hidden = !!q && !b.dataset.q.includes(q); });
  $$('.cur-list [data-g]', e.el).forEach(h => { h.hidden = !!q; });
}
function openRateEdit() {
  const a = addState, p = byId(a.pid);
  const ar = autoRate(a.cur, p.currency), auto = ar ? ar.rate : null;
  openSheet(`${head(`${a.cur} to ${p.currency} rate`, auto ? `${autoText(ar)}: 1 ${a.cur} = ${rateStr(auto)} ${p.currency}.` : 'Type how many ' + esc(p.currency) + ' you get for 1 ' + esc(a.cur) + '.')}
    <div class="rate-in"><span>1 ${esc(a.cur)} =</span><input id="rateIn" class="field" type="text" inputmode="decimal" autocomplete="off" value="${a.rate ? rateStr(a.rate, true).replace(/,/g, '') : ''}"><span>${esc(p.currency)}</span></div>
    <label class="chk"><input id="rateKeep" type="checkbox"> Always use this rate for ${esc(a.cur)}</label>
    <div class="sh-acts"><button class="btn" data-act="rateOk">Use this rate</button>${auto ? `<button class="btn plain" data-act="rateAuto">Use the online rate</button>` : ''}</div>`, { kind: 'rate' });
}

/* ---------------- new / edit category ---------------- */
let catEdit = null;
function openCatSheet(id, from) {
  const c = id ? S.categories.find(x => x.id === id) : null;
  const used = new Set(S.categories.map(x => x.color));
  const freeColor = PAL.findIndex((x, i) => !used.has(i) && i !== 13);
  catEdit = { id: c ? c.id : null, name: c ? c.name : '', icon: c ? c.icon : 'tag', color: c ? c.color : (freeColor >= 0 ? freeColor : 1), hidden: c ? c.hidden : false, from };
  const e = catEdit;
  const count = c ? S.periods.reduce((n, p) => n + p.items.filter(it => it.cat === c.id).length, 0) : 0;
  openSheet(`${sheetNav(c ? 'Edit category' : 'New category', `<button class="snav-a" data-act="catSave">${c ? 'Save' : 'Add'}</button>`)}
    <div class="cat-prev"><span id="catPrev"></span><b id="catPrevName"></b></div>
    <p class="gl">Name</p><div class="list"><input id="catName" class="field in-list" type="text" maxlength="30" dir="auto" autocomplete="off" placeholder="e.g. Travel" value="${esc(e.name)}"></div>
    <p class="gl">Color</p><div class="dots">${PAL.map((x, i) => `<button class="dot" data-act="catColor" data-i="${i}" style="background:linear-gradient(180deg,${x[0]},${x[1]})" aria-label="Color ${i + 1}"></button>`).join('')}</div>
    <p class="gl">Icon</p><div class="igr">${CAT_ICONS.map(n => `<button class="ig" data-act="catIcon" data-i="${n}" aria-label="${n}">${ic(n, 21, 1.9)}</button>`).join('')}</div>
    ${c ? `${c.id !== 'other' ? `<div class="list mt"><div class="row set"><span class="row-b"><span class="row-t">Keep under More</span><span class="row-s">Not in the first list when you add an expense</span></span>${toggle(e.hidden, 'catHide')}</div></div>` : ''}
      ${c.id !== 'other' ? `<button class="btn red mt" data-act="catDelete">${ic('trash', 18, 2)}Delete category</button><p class="fn center">${count ? `Its ${plural(count, 'expense')} will move to Other.` : 'It has no expenses.'}</p>` : '<p class="fn center">“Other” can’t be deleted. You can rename it.</p>'}` : '<p class="fn">You can change it any time in Settings › Categories.</p>'}`, { kind: 'cat', tall: true, cls: 'fit' });
  drawCatPrev();
}
function drawCatPrev() {
  const e = catEdit;
  if (!e) return;
  const p = PAL[e.color];
  $('#catPrev').innerHTML = `<span class="sq" style="--a:${p[0]};--b:${p[1]};width:64px;height:64px;border-radius:19px">${ic(e.icon, 30, 2)}</span>`;
  const nm = ($('#catName') && $('#catName').value.trim()) || e.name || 'New category';
  $('#catPrevName').textContent = nm;
  $$('.dots .dot').forEach(b => b.classList.toggle('on', +b.dataset.i === e.color));
  $$('.igr .ig').forEach(b => { const on = b.dataset.i === e.icon; b.classList.toggle('on', on); b.style.cssText = on ? `background:linear-gradient(180deg,${p[0]},${p[1]});color:#fff` : ''; });
}
function saveCat() {
  const e = catEdit;
  if (!e) return;
  const name = ($('#catName').value || '').trim().slice(0, 30);
  if (!name) { toast('Type a name first'); return; }
  const clash = S.categories.find(c => c.name.toLowerCase() === name.toLowerCase() && c.id !== e.id);
  if (clash) { toast(`“${name}” already exists`); return; }
  const before = snapshot();
  let id = e.id;
  if (id) Object.assign(S.categories.find(c => c.id === id), { name, icon: e.icon, color: e.color, hidden: e.hidden });
  else {
    id = 'c' + uid();
    const otherIdx = S.categories.findIndex(c => c.id === 'other');
    S.categories.splice(otherIdx < 0 ? S.categories.length : otherIdx, 0, { id, name, icon: e.icon, color: e.color, hidden: false });
  }
  persist();
  closeSheet();
  if (e.from === 'add' && addState) { addState.cat = id; addState.more = false; drawAddCats(); updateAdd(); }
  else { refresh(); toast(e.id ? 'Category saved' : `“${name}” added`); }
  if (!e.id && e.from !== 'add') withUndo(`“${name}” added`, before);
}
function deleteCat() {
  const e = catEdit;
  if (!e || !e.id || e.id === 'other') return;
  const c = S.categories.find(x => x.id === e.id);
  confirmSheet({
    title: `Delete “${esc(c.name)}”?`, text: 'Its expenses move to Other. You can undo right after.', ok: 'Delete category', danger: true,
    onOk: () => {
      const before = snapshot();
      for (const p of S.periods) for (const it of p.items) if (it.cat === c.id) it.cat = 'other';
      S.categories = S.categories.filter(x => x.id !== c.id);
      persist(); closeAll(); render();
      withUndo(`“${c.name}” deleted`, before, true);
    }
  });
}
