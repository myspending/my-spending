/* ---------------- files: share, backup, restore, CSV ---------------- */
async function shareFile(blob, name, type, alt) {
  if (navigator.canShare && navigator.share) {
    let file = null;
    for (const t of alt ? [type, alt] : [type]) {
      const f = new File([blob], name, { type: t });
      let ok = false;
      try { ok = navigator.canShare({ files: [f] }); } catch (e) { ok = false; }
      if (ok) { file = f; break; }
    }
    if (file) {
      try { await navigator.share({ files: [file] }); return true; }
      catch (e) { if (e && e.name === 'AbortError') return false; }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}
const backupPayload = () => ({ app: 'My Spending', format: 2, version: VERSION, exportedAt: new Date().toISOString(), data: S });
function backupNow() {
  const blob = new Blob([JSON.stringify(backupPayload())], { type: 'application/json' });
  shareFile(blob, `My Spending backup ${dateKey(Date.now())}.json`, 'application/json', 'text/plain').then(ok => {
    if (!ok) return;
    S.settings.lastBackupAt = Date.now();
    write(); refresh();
    toast('Backup file saved. Keep it somewhere safe.');
  });
}
function pickFile(accept, purpose) {
  const inp = $('#fileIn');
  inp.value = '';
  inp.accept = accept || '';
  inp.dataset.purpose = purpose;
  inp.click();
}
function confirmRestore(data, source) {
  const n = countItems(data);
  if (!data.periods.length) { infoSheet('This backup is empty', 'It doesn’t contain any periods or expenses.'); return; }
  const first = data.periods[0].start, curN = countItems(S);
  const c = data.periods.find(p => p.end == null) || data.periods[data.periods.length - 1];
  openSheet(`${head(source === 'gh' ? `Replace this ${deviceName()}’s data with GitHub’s?` : 'Restore this backup?')}
    <div class="stats in-sheet"><div><span class="k">Expenses</span><span class="v">${n.toLocaleString('en-US')}</span></div>
      <div><span class="k">Periods</span><span class="v">${data.periods.length}</span></div>
      <div><span class="k">Since</span><span class="v">${fMDY(first)}</span></div>
      <div><span class="k">Currency</span><span class="v">${esc(c.currency)}</span></div></div>
    ${curN ? `<p class="warn">This replaces the ${plural(curN, 'expense')} now in the app${ghConnected() && source !== 'gh' ? ', on every device synced with GitHub' : ''}. You can undo right after.</p>` : ''}
    <div class="sh-acts"><button class="btn${curN ? ' red' : ''}" data-act="restoreOk">${curN ? 'Replace my data' : 'Restore'}</button><button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'restore', data, source });
}
async function readRestore(file) {
  let text;
  try { text = await file.text(); } catch (e) { infoSheet('Couldn’t read that file', 'Try picking it again.'); return; }
  let data;
  try { data = normalize(JSON.parse(text)); }
  catch (e) { infoSheet('That’s not a My Spending backup', 'Pick the .json file you saved with “Save backup file”. Its name starts with “My Spending backup”. To bring in entries from another app, use Settings › Import.'); return; }
  confirmRestore(data, 'file');
}
// fromGitHub: the data is GitHub's copy, so nothing is marked as changed or deleted on this device
function restoreData(data, fromGitHub = false) {
  const hadData = countItems(S) > 0, before = snapshot();
  const keepGh = S.settings.gh;
  closeAll();
  S = data;
  // the GitHub connection belongs to this device, not to the backup
  if (ghToken()) S.settings.gh = Object.assign({}, S.settings.gh, { owner: keepGh.owner, repo: keepGh.repo, path: keepGh.path, auto: keepGh.auto, lastAt: keepGh.lastAt, lastError: '' });
  if (fromGitHub) { shadow = signatures(S); write(); }
  else persist();
  askPersistent();
  ui.tab = 'home'; ui.stack = [];
  render(); window.scrollTo(0, 0);
  if (hadData) withUndo('Backup restored', before); else toast('Backup restored');
}
function csvRows(periods) {
  const rows = [['Date', 'Period', 'Category', 'Note', 'Amount', 'Currency', 'Original amount', 'Original currency', 'Rate']];
  for (const p of periods.slice().sort((a, b) => a.start - b.start)) {
    const title = pReportTitle(p);
    for (const it of p.items.slice().sort((a, b) => a.ts - b.ts || a.c - b.c)) {
      const amt = zeroDec(p.currency) ? String(Math.round(it.amt / 100)) : (it.amt / 100).toFixed(2);
      rows.push([dateKey(it.ts), title, catName(it.cat), it.note, amt, p.currency,
        it.oc ? (zeroDec(it.oc) ? String(Math.round(it.oa / 100)) : (it.oa / 100).toFixed(2)) : '', it.oc || '', it.oc ? String(it.rate) : '']);
    }
  }
  return rows;
}
function csvExport(periods, name) {
  const cell = v => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = '﻿' + csvRows(periods).map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
  shareFile(new Blob([csv], { type: 'text/csv' }), name, 'text/csv', 'text/plain');
}

PAGES.backup = () => {
  const st = S.settings, g = st.gh, con = ghConnected(), dev = deviceName();
  let h = navBar('') + bigTitle('Backup and sync');
  h += `<div class="two-c"><span class="ics"><span style="background:linear-gradient(180deg,#5B7BEA,#2C44B0)">${ic('phone', 22, 2)}</span>
    <span style="background:linear-gradient(180deg,#4A515C,#24292F)${con ? '' : ';opacity:.35'}">${ic('github', 22, 2)}</span></span>
    <span><b>${con ? 'Synced with your private GitHub' : `Saved on this ${dev} only`}</b><small>${con ? `Every device connected with the same token shows the same expenses. Every change is saved there too.` : 'Connect GitHub to keep a private copy online and to use the same expenses on your other iPhones and iPads.'}</small></span></div>`;
  if (con) {
    const err = g.lastError;
    h += groupLabel('GitHub · private') + `<div class="list">
      <div class="row set"><span class="row-b"><span class="row-t">Status</span></span>${err ? `<span class="row-v red">Needs attention</span>` : `<span class="okc">${ic('ccheck', 18, 2.2)}Connected</span>`}</div>
      <div class="row set"><span class="row-b"><span class="row-t">Repository</span></span><span class="row-v">${ic('lock', 13, 2.4)}${esc(g.repo)}</span></div>
      <div class="row set"><span class="row-b"><span class="row-t">Last synced</span></span><span class="row-v">${g.lastAt ? whenText(g.lastAt) : 'Not yet'}</span></div>
      <div class="row set"><span class="row-b"><span class="row-t">Sync automatically</span><span class="row-s">When you open the app and after every change</span></span>${toggle(g.auto, 'ghAuto')}</div></div>
      ${err ? `<p class="warn">${esc(err)}</p>` : ''}
      <div class="list mt">
      <button class="row set" data-act="ghSaveNow">${setIcon('refresh', 'linear-gradient(180deg,#4A515C,#24292F)')}<span class="row-b"><span class="row-t">Sync now</span></span>${chev()}</button>
      <button class="row set" data-act="ghRestore">${setIcon('restore', 'linear-gradient(180deg,#4A515C,#24292F)')}<span class="row-b"><span class="row-t">Replace this ${dev}’s data with GitHub’s</span></span>${chev()}</button>
      <button class="row set" data-act="ghDisconnect"><span class="row-b"><span class="row-t red">Disconnect GitHub</span></span></button></div>`;
  } else {
    h += groupLabel('GitHub · private') + `<div class="list"><button class="row set" data-act="github">${setIcon('github', 'linear-gradient(180deg,#4A515C,#24292F)')}<span class="row-b"><span class="row-t">Connect GitHub</span><span class="row-s">One-time setup, about 3 minutes</span></span>${chev()}</button></div>`;
  }
  h += groupLabel(`On this ${dev}`) + `<div class="list">
    <button class="row set" data-act="backup">${setIcon('download', '#007AFF')}<span class="row-b"><span class="row-t">Save backup file</span><span class="row-s">${st.lastBackupAt ? `Last: ${dateShort(st.lastBackupAt)}` : 'To Files, iCloud Drive or Google Drive'}</span></span>${chev()}</button>
    <button class="row set" data-act="restore">${setIcon('restore', '#007AFF')}<span class="row-b"><span class="row-t">Restore from a file</span></span>${chev()}</button></div>`;
  h += footNote(`If you remove My Spending from your Home Screen, its data on this ${dev} is deleted too. Your GitHub copy and backup files stay safe.`);
  return h;
};

/* ---------------- GitHub sync ----------------
 * One file in the user's private repository holds everything. Each device reads it, merges it with what it has
 * (newest change wins for each expense, period and category; deletions are remembered), and writes the result back.
 * The token stays on the device and is never put in the file. */
const GH_API = 'https://api.github.com';
let ghTimer = null, ghRun = null, ghDirty = false, ghAgain = false;
function ghToken() { try { return localStorage.getItem(TOKKEY) || ''; } catch (e) { return ''; } }
function ghConnected() { return !!(S && ghToken() && S.settings.gh.owner && S.settings.gh.repo); }
function b64utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function utf8b64(b64) {
  const bin = atob(String(b64).replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}
async function ghFetch(path, opts = {}) {
  const headers = { Accept: opts.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', Authorization: 'Bearer ' + (opts.token || ghToken()), 'X-GitHub-Api-Version': '2022-11-28' };
  if (opts.body) headers['Content-Type'] = 'application/json';
  if (opts.etag) headers['If-None-Match'] = opts.etag;
  return fetch(GH_API + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' });
}
function ghErrText(status) {
  if (status === 401) return 'GitHub didn’t accept the token. It may have expired or been deleted. Disconnect and connect again with a new token.';
  if (status === 403) return 'The token can’t write to this repository. Give it Contents: Read and write for this repository.';
  if (status === 404) return 'Repository not found. Check the name, and that the token has access to it.';
  if (status === 409 || status === 422) return 'GitHub refused the save. It will try again.';
  if (status === 0) return 'Couldn’t reach GitHub. It will try again when you’re online.';
  return `GitHub error ${status}. It will try again.`;
}
const ghErr = (status, msg) => Object.assign(new Error(msg || ghErrText(status)), { status });
const ghFilePath = g => `/repos/${encodeURIComponent(g.owner)}/${encodeURIComponent(g.repo)}/contents/${g.path.split('/').map(encodeURIComponent).join('/')}`;
// read the file: { data (or null when there's no file yet), sha }
// the last copy read from GitHub (in memory only). Next time GitHub is asked "changed since then?":
// if not, it answers 304 with no data, which is quick and doesn't count against GitHub's hourly limit.
let ghCache = null;
async function ghGet(token, g = S.settings.gh, fresh = false) {
  const path = ghFilePath(g), key = path + '|' + (token || ghToken());
  const c = !fresh && ghCache && ghCache.key === key ? ghCache : null;
  const notBackup = () => ghErr(-1, `The file ${g.path} in GitHub isn’t a My Spending backup.`);
  let r;
  try { r = await ghFetch(path, { token, etag: c ? c.etag : '' }); } catch (e) { throw ghErr(0); }
  const pi = +r.headers.get('X-Poll-Interval');
  if (pi > 0) ghNextPoll = Date.now() + pi * 1000;
  if (r.status === 304 && c) {
    try { return { data: normalize(JSON.parse(c.text)), sha: c.sha }; } catch (e) { ghCache = null; return ghGet(token, g, true); }
  }
  if (r.status === 404) { ghCache = null; return { data: null, sha: null }; }
  if (!r.ok) throw ghErr(r.status);
  let j;
  try { j = await r.json(); } catch (e) { if (c) return ghGet(token, g, true); throw notBackup(); }
  let text;
  if (j.content && j.encoding === 'base64') text = utf8b64(j.content);
  else {                                     // files over 1 MB come without content: ask for the raw file
    let r2;
    try { r2 = await ghFetch(path, { raw: true, token }); } catch (e) { throw ghErr(0); }
    if (!r2.ok) throw ghErr(r2.status);
    text = await r2.text();
  }
  let data;
  try { data = normalize(JSON.parse(text)); }
  catch (e) { if (c) return ghGet(token, g, true); throw notBackup(); }
  const etag = r.headers.get('ETag');
  ghCache = etag ? { key, etag, sha: j.sha || null, text } : null;
  return { data, sha: j.sha || null };
}
async function ghPut(data, sha, token) {
  const g = S.settings.gh;
  const body = { message: `My Spending ${deviceName()} ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, content: b64utf8(JSON.stringify({ app: 'My Spending', format: 3, version: VERSION, exportedAt: new Date().toISOString(), data })) };
  if (sha) body.sha = sha;
  let r;
  ghCache = null;                            // GitHub's copy is changing: read it in full next time
  try { r = await ghFetch(ghFilePath(g), { method: 'PUT', body, token }); } catch (e) { throw ghErr(0); }
  if (!r.ok) throw ghErr(r.status);
}

/* merge two copies of the data: everything from both, the newest version of each thing, minus what was deleted */
const SYNC_PERIOD_KEYS = ['name', 'start', 'end', 'currency', 'gaps', 'imp', 'u'];
function mergeStates(L, R) {
  const now = Date.now();
  const M = JSON.parse(JSON.stringify(L));            // this device's own settings stay as they are
  const del = { i: {}, p: {}, c: {}, b: {}, e: {} };
  for (const t of ['i', 'p', 'c', 'b', 'e']) for (const st of [L, R]) {
    const src = (st.sync && st.sync.del && st.sync.del[t]) || {};
    for (const id of Object.keys(src)) del[t][id] = Math.max(del[t][id] || 0, src[id]);
  }
  const gone = (t, id, u) => del[t][id] != null && del[t][id] >= (u || 0);
  const newer = (a, b) => (b.u || 0) > (a.u || 0);
  // categories (and their order: the device that changed the order last wins)
  const cats = new Map();
  for (const c of L.categories) cats.set(c.id, c);
  for (const c of R.categories) { const l = cats.get(c.id); if (!l || newer(l, c)) cats.set(c.id, c); }
  const lo = (L.sync && L.sync.orderU) || 0, ro = (R.sync && R.sync.orderU) || 0;
  const order = (ro > lo ? R : L).categories.map(c => c.id);
  const pos = id => { const i = order.indexOf(id); return id === 'other' ? 1e9 : i < 0 ? 1e8 : i; };
  M.categories = Array.from(cats.values()).filter(c => c.id === 'other' || !gone('c', c.id, c.u)).map(c => JSON.parse(JSON.stringify(c)));
  M.categories.sort((a, b) => pos(a.id) - pos(b.id));
  const catIds = new Set(M.categories.map(c => c.id));
  // periods
  const per = new Map();
  const head = p => { const o = { id: p.id, items: [] }; for (const k of SYNC_PERIOD_KEYS) if (p[k] !== undefined) o[k] = JSON.parse(JSON.stringify(p[k])); return o; };
  for (const p of L.periods) per.set(p.id, head(p));
  for (const p of R.periods) { const l = per.get(p.id); if (!l || newer(l, p)) per.set(p.id, Object.assign(head(p), { currency: p.currency })); }
  // expenses: newest version of each, in the period that version is in
  const items = new Map();
  for (const st of [L, R]) for (const p of st.periods) for (const it of p.items) {
    const cur = items.get(it.id);
    if (!cur || newer(cur.it, it)) items.set(it.id, { it, pid: p.id });
  }
  const periods = Array.from(per.values()).filter(p => !gone('p', p.id, p.u));
  const pmap = new Map(periods.map(p => [p.id, p]));
  for (const { it, pid } of items.values()) {
    if (gone('i', it.id, it.u)) continue;
    const p = pmap.get(pid);
    if (!p) continue;
    const c = JSON.parse(JSON.stringify(it));
    if (!catIds.has(c.cat)) c.cat = 'other';        // its category was deleted on the other device
    p.items.push(c);
  }
  periods.sort((a, b) => a.start - b.start);
  // only one period can be the current one
  const open = periods.filter(p => p.end == null);
  if (open.length > 1) {
    const full = open.filter(p => p.items.length);
    const keep = (full.length ? full : open).slice().sort((a, b) => (full.length ? b.start - a.start : 0) || (b.u || 0) - (a.u || 0) || b.start - a.start)[0];
    for (const p of open) {
      if (p === keep) continue;
      if (!p.items.length) { periods.splice(periods.indexOf(p), 1); del.p[p.id] = now; }
      else { p.end = Math.max(p.start, ...p.items.map(i => i.ts)); p.u = now; }
    }
  }
  M.periods = periods;
  // the Ledger: newest version of each book and entry; an entry goes with its book
  const lb = new Map(), le = new Map();
  for (const st of [L, R]) {
    const g = st.ledger || { books: [], entries: [] };
    for (const b of g.books || []) { const c = lb.get(b.id); if (!c || newer(c, b)) lb.set(b.id, b); }
    for (const e of g.entries || []) { const c = le.get(e.id); if (!c || newer(c, e)) le.set(e.id, e); }
  }
  const books = Array.from(lb.values()).filter(b => !gone('b', b.id, b.u)).sort((a, b) => (a.c || 0) - (b.c || 0));
  const bset = new Set(books.map(b => b.id));
  M.ledger = { books: books.map(b => JSON.parse(JSON.stringify(b))), entries: Array.from(le.values()).filter(e => bset.has(e.b) && !gone('e', e.id, e.u)).map(e => JSON.parse(JSON.stringify(e))) };
  // settings shared by all devices (card color, main currency, favorites, your exchange rates)
  const ls = (L.sync && L.sync.setU) || 0, rs = (R.sync && R.sync.setU) || 0;
  if (rs > ls) for (const k of SHARED_SETTINGS) if (R.settings[k] !== undefined) M.settings[k] = JSON.parse(JSON.stringify(R.settings[k]));
  M.sync = { del, orderU: Math.max(lo, ro), setU: Math.max(ls, rs) };
  return normalize(M);
}
// the parts that are synced, written the same way whatever order they came in
function ledgerSig(st) {
  const g = st.ledger || { books: [], entries: [] }, by = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  return [g.books.map(b => [b.id, b.u || 0, b.name, b.col, b.end || 0]).sort(by), g.entries.map(e => [e.id, e.u || 0, e.b, e.dir, e.amt, e.cur, e.note, e.ts, e.paid || 0, e.pd || 0]).sort(by)];
}
function syncSig(st) {
  const items = [];
  const per = st.periods.map(p => { for (const it of p.items) items.push([it.id, p.id, it.u || 0, it.amt, it.cat, it.note, it.ts, it.oc || '', it.oa || 0, it.fx ? [it.fx.m, it.fx.usd, it.fx.iqd] : 0]); return [p.id, p.u || 0, p.name, p.start, p.end, p.currency, p.gaps || null]; }).sort();
  items.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const del = {};
  for (const t of ['i', 'p', 'c', 'b', 'e']) del[t] = Object.keys((st.sync && st.sync.del[t]) || {}).sort().map(k => [k, st.sync.del[t][k]]);
  return JSON.stringify([ledgerSig(st), per, items, st.categories.map(c => [c.id, c.u || 0, c.name, c.icon, c.color, c.hidden]), SHARED_SETTINGS.map(k => st.settings[k]), del, st.sync ? [st.sync.orderU, st.sync.setU] : 0]);
}
// put merged data in place (not a local edit: nothing gets new change times)
function applyMerged(M) {
  const keep = S.settings;
  for (const k of SHARED_SETTINGS) keep[k] = M.settings[k];
  M.settings = keep;
  S = M;
  shadow = signatures(S);
  write();
  hideToast();                 // an Undo from before the sync would undo the other device's changes too
  refresh();
}
// returns true when this device and GitHub have the same data afterwards
function ghSync() {
  if (!ghConnected()) return Promise.resolve(false);
  if (ghRun) { ghAgain = true; return ghRun; }
  if (navigator.onLine === false) { ghDirty = true; return Promise.resolve(false); }
  ghDirty = false;
  ghRun = (async () => {
    const hadError = !!S.settings.gh.lastError;
    try {
      for (let attempt = 0; ; attempt++) {
        const { data: remote, sha } = await ghGet(undefined, undefined, attempt > 0);
        const merged = remote ? mergeStates(S, remote) : S;
        const sig = syncSig(merged);
        if (remote && sig !== syncSig(S)) applyMerged(merged);
        if (!remote || sig !== syncSig(remote)) {
          try { await ghPut(S, sha); }
          catch (e) { if ((e.status === 409 || e.status === 422) && attempt < 3) continue; throw e; }
        }
        break;
      }
      S.settings.gh.lastAt = Date.now(); S.settings.gh.lastError = '';
      write();
      if (hadError || (topPage() && topPage().page === 'backup')) refresh();
      return true;
    } catch (e) {
      ghDirty = true;
      // being offline is normal: try again later without alarming anyone
      if (e.status !== 0) { S.settings.gh.lastError = e.message || String(e); write(); refresh(); }
      return false;
    }
  })().finally(() => {
    ghRun = null;
    if (ghAgain) { ghAgain = false; ghSchedule(1200); }
  });
  return ghRun;
}
// after a change: send it 2 seconds later (several quick changes go together)
function ghSchedule(ms = 2000) {
  if (!S || !ghConnected() || !S.settings.gh.auto) return;
  ghDirty = true;
  clearTimeout(ghTimer);
  ghTimer = setTimeout(ghSync, ms);
}
async function ghFlush() {
  clearTimeout(ghTimer);
  if (!ghDirty || !ghConnected() || !S.settings.gh.auto) return;
  return ghSync();
}
// get the other devices' changes: when the app opens or comes back, and every 15 seconds while it's open
const GH_POLL = 15000;
let ghNextPoll = 0;
function ghPull() {
  if (S && ghConnected() && S.settings.gh.auto && !document.hidden) ghSync();
}
setInterval(() => { if (Date.now() >= ghNextPoll) ghPull(); }, GH_POLL);

PAGES.github = () => {
  const g = S.settings.gh;
  const steps = `<div class="steps">
    <div class="stp"><span class="n">1</span><div class="tx"><b>Create a private repository</b> on GitHub named <span class="nowrap">${esc(g.repo)}</span>. Choose <b>Private</b>.
      <small>Only you can see it. Already made one on your other device? Skip this step.</small><a class="lk" href="https://github.com/new" target="_blank" rel="noopener">Open GitHub ${ic('ext', 14, 2.2)}</a></div></div>
    <div class="stp"><span class="n">2</span><div class="tx"><b>Create a token</b> for that repository only.
      <small>Repository access: Only select repositories › ${esc(g.repo)}. Permissions: Contents › Read and write. Expiration: No expiration (or the longest you like). Using the same token on all your devices is fine.</small>
      <a class="lk" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Open token page ${ic('ext', 14, 2.2)}</a></div></div>
    <div class="stp"><span class="n">3</span><div class="tx"><b>Paste the token here</b>
      <input id="ghTok" class="field mono" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…">
      <span class="mini-l">Repository name</span><input id="ghRepo" class="field mono" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(g.repo)}"></div></div></div>`;
  return navBar('') + bigTitle('Connect GitHub') + `<p class="sub-t">One-time setup on each device. It takes about 3 minutes.</p>` + steps +
    `<button class="btn mt" data-act="ghConnect">${ic('github', 18, 2)}Connect</button>` +
    `<p class="fn center">${ic('lock', 13, 2.4)} The token is saved only on this ${deviceName()}. It’s never included in backups or exports.</p>`;
};
let ghPending = null;
async function ghConnect() {
  const tok = ($('#ghTok').value || '').trim(), repo = ($('#ghRepo').value || '').trim();
  if (!tok) { toast('Paste the token first'); return; }
  if (!/^[\w.-]{1,100}$/.test(repo)) { toast('Check the repository name'); return; }
  const entry = openSheet(`${head('Connecting to GitHub…')}<div class="spinner"></div>`, { kind: 'gh' });
  const fail = (t, x) => { if (entry.alive) entry.el.innerHTML = `${head(t, x)}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`; };
  try {
    let r = await ghFetch('/user', { token: tok });
    if (r.status === 401) return fail('The token didn’t work', 'Copy it again from GitHub and paste the whole token.');
    if (!r.ok) return fail('Couldn’t connect', ghErrText(r.status));
    const owner = (await r.json()).login;
    r = await ghFetch(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { token: tok });
    if (r.status === 404) return fail('Repository not found', `Check that “${esc(owner)}/${esc(repo)}” exists and that the token was given access to it.`);
    if (!r.ok) return fail('Couldn’t connect', ghErrText(r.status));
    const info = await r.json();
    if (!info.private) return fail('This repository is public', 'Anyone could see your expenses. On GitHub, open the repository › Settings › Change visibility › Private, then connect again.');
    // what's already on GitHub decides what to ask
    let existing = null;
    try { existing = (await ghGet(tok, { owner, repo, path: S.settings.gh.path })).data; }
    catch (e) { return fail('Couldn’t check the repository', esc(e.message)); }
    const dev = deviceName();
    if (existing && countItems(existing) > 0) {
      ghPending = { tok, owner, repo, data: existing };
      const n = countItems(existing), mine = countItems(S);
      if (entry.alive) entry.el.innerHTML = mine
        ? `${head('GitHub already has expenses', `${plural(n, 'expense')} in ${plural(existing.periods.length, 'period')}. This ${dev} has ${plural(mine, 'expense')}.`)}
          <div class="sh-acts"><button class="btn" data-act="ghUseRemote" data-mode="merge">Combine both</button>
          <button class="btn plain" data-act="ghUseRemote" data-mode="replace">Use only GitHub’s</button>
          <button class="btn plain" data-act="close">Cancel</button></div>
          <p class="fn center">“Combine both” keeps every expense from GitHub and from this ${dev}. “Use only GitHub’s” replaces what’s on this ${dev}.</p>`
        : `${head('Your expenses are on GitHub', `${plural(n, 'expense')} in ${plural(existing.periods.length, 'period')}${existing.settings.changedAt ? `, last changed ${fMDY(existing.settings.changedAt)}` : ''}.`)}
          <div class="sh-acts"><button class="btn" data-act="ghUseRemote" data-mode="replace">Get them on this ${dev}</button>
          <button class="btn plain" data-act="close">Cancel</button></div>`;
      return;
    }
    if (!ghCommit(tok, owner, repo)) return fail('Couldn’t save the token', `Storage on this ${dev} is blocked or full.`);
    if (entry.alive) entry.el.innerHTML = `${head('Saving to GitHub…')}<div class="spinner"></div>`;
    await ghSync();
    if (S.settings.gh.lastError) return fail('Connected, but the first save failed', esc(S.settings.gh.lastError));
    closeSheet(entry);
    if (topPage() && topPage().page === 'github') back(); else refresh();
    toast('GitHub sync is on. Your expenses are saved in 2 places.');
  } catch (e) {
    fail('Couldn’t reach GitHub', 'Check your internet connection and try again.');
  }
}
function ghCommit(tok, owner, repo) {
  try { localStorage.setItem(TOKKEY, tok); } catch (e) { return false; }
  S.settings.gh.owner = owner; S.settings.gh.repo = repo; S.settings.gh.lastError = '';
  write();
  return true;
}
// mode 'replace': take GitHub's data; 'merge': combine both and sync
async function ghChoose(mode) {
  const pend = ghPending;
  ghPending = null;
  if (!pend) { closeAll(); return; }
  if (!ghCommit(pend.tok, pend.owner, pend.repo)) { closeAll(); infoSheet('Couldn’t save the token', `Storage on this ${deviceName()} is blocked or full.`); return; }
  if (topPage() && topPage().page === 'github') ui.stack.pop();
  if (mode === 'replace') {
    restoreData(pend.data, true);
    S.settings.gh.lastAt = Date.now(); write();
    toast('Done. This device now shows your GitHub expenses.');
    return;
  }
  const entry = topSheet();
  if (entry) entry.el.innerHTML = `${head('Combining…')}<div class="spinner"></div>`;
  ghDirty = true;
  await ghSync();
  closeAll(); ui.tab = 'home'; ui.stack = []; render();
  if (S.settings.gh.lastError) infoSheet('Connected, but syncing failed', esc(S.settings.gh.lastError));
  else toast('Combined. Your devices now show the same expenses.');
}
async function ghRestore() {
  const entry = openSheet(`${head('Getting your expenses from GitHub…')}<div class="spinner"></div>`, { kind: 'gh' });
  try {
    const data = (await ghGet()).data;
    closeSheet(entry);
    if (!data) { infoSheet('Nothing on GitHub yet', 'Tap “Sync now” first.'); return; }
    confirmRestore(data, 'gh');
  } catch (e) {
    if (entry.alive) entry.el.innerHTML = `${head('Couldn’t get your expenses', esc(e.status ? e.message : 'Check your internet connection and try again.'))}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`;
  }
}
