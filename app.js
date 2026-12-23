/*! My Spending \u2014 personal expense tracker.
 * Your data is saved on this iPhone. If you turn on GitHub backup, a copy is also saved in your own private GitHub repository.
 * Source is split into small files (src/*.js) that the build joins into app.js. */
(() => {
'use strict';
// never run inside another page: it could be used to trick you into tapping things here
if (window.top !== window.self) { document.documentElement.innerHTML = '<body><p style="font:17px system-ui;padding:24px">Open My Spending in its own window.</p></body>'; return; }

const VERSION = '2.6.0';
const RELEASED = '2026-12-23';   // the day this version was made (filled in by the build)
const NOTES = 'New card on Home: My Card Limit. Add your bank cards by name and tap once when you withdraw. The app counts each card against the limits of your bank, shows what is left this month, and counts down to when it can withdraw again.|The limits come from the message of your bank. Change them in Settings > Bank limits.|A long Arabic note is now cut at its end, not at its start.';   // what is new in this version, one line per |
const KEY = 'myspending.data.v1';          // same key as 1.0, so existing data is found and upgraded
const UIKEY = 'myspending.ui.v1';
const TOKKEY = 'myspending.github.token';  // GitHub token: kept on this iPhone only, never exported
const DAY = 864e5;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/* ---------------- icons (Lucide, ISC licence; see vendor/lucide-LICENSE.txt) ---------------- */
const P = {
  home: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  sliders: '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  pdf: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54Z"/>',
  flag: '<path d="M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.33 2q2 0 3.07-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.53"/>',
  backspace: '<path d="M10 5a2 2 0 0 0-1.34.52l-6.33 5.74a1 1 0 0 0 0 1.48l6.33 5.74A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z"/><path d="m12 9 6 6"/><path d="m18 9-6 6"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  arrowUp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
  arrowDown: '<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
  dnr: '<path d="m7 7 10 10"/><path d="M17 7v10H7"/>',
  upr: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  ccheck: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  pencil: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/>',
  share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="m16 6-4-4-4 4"/><path d="M12 2v13"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  restore: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
  table: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  github: '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>',
  sparkles: '<path d="M9.94 15.5a2 2 0 0 0-1.44-1.44l-6.13-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/><path d="M20 3v4M22 5h-4M4 17v2M5 18H3"/>',
  play: '<path d="M7.5 4.8v14.4a.8.8 0 0 0 1.2.7l11.5-7.2a.8.8 0 0 0 0-1.4L8.7 4.1a.8.8 0 0 0-1.2.7z" fill="currentColor" stroke="none"/>',
  palette: '<circle cx="13.5" cy="6.5" r="1.2" fill="currentColor"/><circle cx="17.5" cy="10.5" r="1.2" fill="currentColor"/><circle cx="8.5" cy="7.5" r="1.2" fill="currentColor"/><circle cx="6.5" cy="12.5" r="1.2" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  tagI: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
  swap: '<path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/>',
  grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>',
  ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  importI: '<path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M8 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-4"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>',
  banknote: '<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>',
  handHeart: '<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"/><path d="m2 15 6 6"/><path d="M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',

  /* category icons */
  fuel: '<path d="M3 22h12"/><path d="M4 9h10"/><path d="M14 22V4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v18"/><path d="M14 13h2a2 2 0 0 1 2 2v2a2 2 0 0 0 4 0V9.83a2 2 0 0 0-.59-1.42L18 5"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  coffee: '<path d="M10 2v2"/><path d="M14 2v2"/><path d="M6 2v2"/><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
  pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z"/><path d="m8.5 8.5 7 7"/>',
  clapper: '<path d="M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3Z"/><path d="m6.2 5.3 3.1 3.9"/><path d="m12.4 3.4 3.1 4"/><path d="M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  house: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 8.7 5 8.7-5"/>',
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  bed: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  parking: '<circle cx="12" cy="12" r="10"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
  bus: '<path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>',
  train: '<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>',
  bike: '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>',
  shirt: '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  baby: '<path d="M9 12h.01"/><path d="M15 12h.01"/><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M19 6.3a9 9 0 0 1 1.8 3.9 2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/>',
  paw: '<circle cx="11" cy="4" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="20" cy="16" r="2"/><path d="M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.84 1.045Q6.52 17.48 4.46 16.84A3.5 3.5 0 0 1 5.5 10Z"/>',
  dumbbell: '<path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  wrench: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
  wifi: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
  laptop: '<path d="M20 16V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9m16 0H4m16 0 1.28 2.55a1 1 0 0 1-.9 1.45H3.62a1 1 0 0 1-.9-1.45L4 16"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  game: '<line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/>',
  bank: '<line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  wine: '<path d="M8 22h8"/><path d="M7 10h10"/><path d="M12 15v7"/><path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z"/>',
  apple: '<path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z"/><path d="M10 2c1 .5 2 2 2 5"/>',
  tv: '<rect width="20" height="15" x="2" y="7" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
  umbrella: '<path d="M22 12a10.06 10.06 1 0 0-20 0Z"/><path d="M12 12v8a2 2 0 0 0 4 0"/><path d="M12 2v1"/>',
  briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
  hammer: '<path d="m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"/><path d="m18 15 4-4"/><path d="m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"/>',
  key: '<path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4"/><path d="m21 2-9.6 9.6"/><circle cx="7.5" cy="15.5" r="5.5"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" x2="9.01" y1="9" y2="9"/><line x1="15" x2="15.01" y1="9" y2="9"/>',
  grad: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  steth: '<path d="M11 2v2"/><path d="M5 2v2"/><path d="M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1"/><path d="M8 15a6 6 0 0 0 12 0v-3"/><circle cx="20" cy="10" r="2"/>',
  piggy: '<path d="M11 17h3v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-3a3.16 3.16 0 0 0 2-2h1a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1h-1a5 5 0 0 0-2-4V3a4 4 0 0 0-3.2 1.6l-.3.4H11a6 6 0 0 0-6 6v1a5 5 0 0 0 2 4v3a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1z"/><path d="M16 10h.01"/><path d="M2 8v1a2 2 0 0 0 2 2h1"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>'
};
// icons a category can use (order shown in the icon picker)
const CAT_ICONS = ['cart', 'utensils', 'fuel', 'coffee', 'car', 'bag', 'receipt', 'pill', 'clapper', 'book', 'house', 'package',
  'plane', 'bed', 'bus', 'train', 'bike', 'parking', 'gift', 'shirt', 'heart', 'baby', 'paw', 'dumbbell', 'scissors', 'wrench', 'hammer',
  'wifi', 'phone', 'laptop', 'tv', 'music', 'game', 'camera', 'ticket', 'wine', 'apple', 'zap', 'droplet', 'flame', 'umbrella',
  'briefcase', 'grad', 'steth', 'bank', 'card', 'piggy', 'key', 'pin', 'smile', 'globe', 'tag', 'coins'];
const svg = (paths, size = 20, sw = 2, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const ic = (name, size, sw, cls) => svg(has(P, name) ? P[name] : P.package, size, sw, cls);
const chev = () => `<span class="chv">${ic('right', 18, 2.2)}</span>`;

/* category color palette: [light, dark] gradient pairs */
const PAL = [
  ['#3DD068', '#1B9A45'], ['#3FE0C8', '#0D9488'], ['#FFB01F', '#EE8A00'], ['#FF8A3D', '#EF5F0C'], ['#FF5FA2', '#DE1F73'],
  ['#FF6F66', '#FF3B30'], ['#C774F5', '#9B3FD6'], ['#8E8BFF', '#5856D6'], ['#3D9BFF', '#0060DF'], ['#62CFFF', '#1EA1E6'],
  ['#4FD6C5', '#16A394'], ['#B07A50', '#7E5130'], ['#B5E655', '#6FAF1A'], ['#AEAEB4', '#7C7C84']
];
const CARD_COLORS = [['sapphire', 'Sapphire'], ['emerald', 'Emerald'], ['titanium', 'Titanium'], ['pearl', 'Pearl'],
  ['rose', 'Rose gold'], ['ruby', 'Ruby'], ['orange', 'Orange'], ['amethyst', 'Amethyst'], ['gold', 'Gold'], ['lime', 'Lime'], ['burgundy', 'Burgundy'], ['champagne', 'Champagne']];
// solid colors used for each card in charts and the PDF banner
const CARD_HEX = { sapphire: ['#5B7BEA', '#2C44B0', '#111B57'], emerald: ['#36B08D', '#157159', '#093A2E'], titanium: ['#50505A', '#28282D', '#111113'],
  pearl: ['#FFFFFF', '#E4F2F8', '#F0EDF9'], rose: ['#FBE2DC', '#DDA9A0', '#B27C74'], ruby: ['#E2506A', '#A31E36', '#4E0915'], orange: ['#FFB061', '#F26A00', '#8A3300'],
  amethyst: ['#A77BF3', '#6A3FC9', '#2C1260'], gold: ['#FFF1C1', '#E6BE5A', '#A87A1F'], lime: ['#E4FF6B', '#B6F23A', '#86D21F'],
  burgundy: ['#B5465F', '#6E1630', '#2E0612'], champagne: ['#FFF9EE', '#EAD7B1', '#B99A63'] };
const lightCard = c => c === 'pearl' || c === 'rose' || c === 'gold' || c === 'lime' || c === 'champagne';
// themes: [id, name, swatch, the card color it comes with, background in light mode]
const LOOKS = [
  ['classic', 'Classic', 'linear-gradient(160deg,#5B7BEA,#2C44B0)', '', '#F2F2F7'],
  ['lime', 'Lime', 'linear-gradient(160deg,#E4FF6B,#B6F23A 50%,#86D21F)', 'lime', '#F2F2F7'],
  ['ocean', 'Ocean', 'linear-gradient(160deg,#8FE9FF,#2EC4FF 50%,#0A6FB0)', 'sapphire', '#EAF3F8'],
  ['sunset', 'Sunset', 'linear-gradient(160deg,#FFC58F,#FF8A4C 50%,#F2512B)', 'orange', '#FBF1EA'],
  ['royal', 'Royal', 'linear-gradient(160deg,#E0CCFF,#B98AFF 50%,#8A4FE8)', 'amethyst', '#F3EFFA'],
  ['desert', 'Desert', 'linear-gradient(160deg,#F8E2A0,#E8B84F 50%,#C28E25)', 'gold', '#F6F1E6'],
  ['midnight', 'Midnight', 'linear-gradient(160deg,#2C2C2E,#04140D 55%,#3DFFB5)', 'emerald', '#000000'],
  ['rose', 'Rose', 'linear-gradient(160deg,#FFC1D9,#FF6FA5 50%,#E23D7E)', 'rose', '#FBEFF3'],
  ['forest', 'Forest', 'linear-gradient(160deg,#A8E6B8,#3FBF6A 50%,#1F8A47)', 'emerald', '#EEF4EE'],
  ['ruby', 'Ruby', 'linear-gradient(160deg,#FFB0A8,#FF5A4F 50%,#D62828)', 'ruby', '#FBF0EE'],
  ['mono', 'Mono', 'linear-gradient(160deg,#8E8E93,#3A3A3C 50%,#111113)', 'titanium', '#F2F2F4'],
  ['coffee', 'Coffee', 'linear-gradient(160deg,#E6C2A0,#C08552 50%,#8C5A33)', 'gold', '#F5EFE8']
];

/* ---------------- small helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => (Number.isFinite(+v) ? +v : 0);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const plural = (n, w, ws) => `${n.toLocaleString('en-US')} ${n === 1 ? w : (ws || w + 's')}`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sod = ts => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const noon = ts => { const d = new Date(ts); d.setHours(12, 0, 0, 0); return d.getTime(); };
const addDays = (ts, n) => { const d = new Date(ts); d.setDate(d.getDate() + n); return d.getTime(); };
const daysIncl = (a, b) => Math.round((sod(b) - sod(a)) / DAY) + 1;
const dateKey = ts => { const d = new Date(ts); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const yearOf = ts => new Date(ts).getFullYear();
const thisYear = () => new Date().getFullYear();
function parseKey(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3], 12).getTime() : null;
}
const DF = {
  md: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }),
  mdy: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  wd: new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
  wdy: new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }),
  t: new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
};
const sp = s => s.replace(/[\u202f\u00a0]/g, ' ');
const fMD = ts => sp(DF.md.format(ts));
const fMDY = ts => sp(DF.mdy.format(ts));
const fDay = ts => (yearOf(ts) === thisYear() ? fMD(ts) : fMDY(ts));
const fT = ts => sp(DF.t.format(ts));
function rangeLabel(a, b) {
  if (sod(a) === sod(b)) return fMDY(a);
  if (yearOf(a) === yearOf(b)) return `${fMD(a)} \u2013 ${fMDY(b)}`;
  return `${fMDY(a)} \u2013 ${fMDY(b)}`;
}
function shortRange(a, b) {
  if (sod(a) === sod(b)) return fDay(a);
  if (yearOf(a) === yearOf(b) && yearOf(a) === thisYear()) return `${fMD(a)} \u2013 ${fMD(b)}`;
  return rangeLabel(a, b);
}
function dayLabel(d) {
  const t = sod(Date.now());
  if (sod(d) === t) return 'Today';
  if (sod(d) === sod(addDays(t, -1))) return 'Yesterday';
  return sp(yearOf(d) === thisYear() ? DF.wd.format(d) : DF.wdy.format(d));
}
function dateShort(ts) {
  const t = sod(Date.now()), d = sod(ts);
  if (d === t) return 'Today';
  if (d === sod(addDays(t, -1))) return 'Yesterday';
  return fDay(ts);
}
function ago(ts) {
  const d = daysIncl(ts, Date.now()) - 1;
  if (d <= 0) return 'today';
  if (d === 1) return 'yesterday';
  if (d < 60) return `${d} days ago`;
  return `on ${fMDY(ts)}`;
}
function whenText(ts) {
  if (!ts) return 'Never';
  const d = sod(ts), t = sod(Date.now());
  if (d === t) return `Today, ${fT(ts)}`;
  if (d === sod(addDays(t, -1))) return `Yesterday, ${fT(ts)}`;
  return fDay(ts);
}
const iso = s => '\u2068' + s + '\u2069';

/* ---------------- money ---------------- */
const zeroCache = {};
function zeroDec(code) {
  if (!(code in zeroCache)) {
    try { zeroCache[code] = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits === 0; }
    catch (e) { zeroCache[code] = false; }
  }
  return zeroCache[code];
}
// cents -> "1,250.50"; opts.avg rounds large averages to whole units, opts.fixed always shows 2 decimals
function money(cents, code, opts = {}) {
  let c = Math.round(cents), d;
  if (zeroDec(code)) { c = Math.round(c / 100) * 100; d = 0; }
  else if (opts.avg && Math.abs(c) >= 10000) { c = Math.round(c / 100) * 100; d = 0; }
  else if (opts.fixed) d = 2;
  else d = c % 100 === 0 ? 0 : 2;
  return (c / 100).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}
function compact(cents, code) {
  const v = Math.abs(cents / 100);
  const trim = s => s.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
  if (v < 1000) return money(cents, code, { avg: true });
  if (v < 1e6) return trim((cents / 1e5).toFixed(v < 1e4 ? 1 : 0)) + 'k';
  return trim((cents / 1e8).toFixed(v < 1e7 ? 2 : 1)) + 'M';
}
function pctOf(a, total) {
  if (!total) return 0;
  return a / total * 100;
}
function pctStr(a, total) {
  const p = pctOf(a, total);
  return p > 0 && p < 1 ? '<1%' : Math.round(p) + '%';
}
function rateStr(r, exact = false) {
  if (!Number.isFinite(r) || r <= 0) return '\u2013';
  const d = exact ? (r >= 1 ? 4 : 8) : r >= 1 ? 2 : r >= 0.01 ? 4 : 6;
  return r.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: d });
}

let DN = null;
try { DN = new Intl.DisplayNames(['en'], { type: 'currency' }); } catch (e) { DN = null; }
const CUR_FALLBACK = { EGP: 'Egyptian Pound', USD: 'US Dollar', IQD: 'Iraqi Dinar', EUR: 'Euro', GBP: 'British Pound', SAR: 'Saudi Riyal', AED: 'UAE Dirham', KWD: 'Kuwaiti Dinar', QAR: 'Qatari Riyal', BHD: 'Bahraini Dinar', OMR: 'Omani Rial', JOD: 'Jordanian Dinar', LBP: 'Lebanese Pound', SYP: 'Syrian Pound', TRY: 'Turkish Lira', MAD: 'Moroccan Dirham', TND: 'Tunisian Dinar', DZD: 'Algerian Dinar', LYD: 'Libyan Dinar', SDG: 'Sudanese Pound', YER: 'Yemeni Rial', INR: 'Indian Rupee', PKR: 'Pakistani Rupee', CNY: 'Chinese Yuan', JPY: 'Japanese Yen', CAD: 'Canadian Dollar', AUD: 'Australian Dollar', CHF: 'Swiss Franc', IRR: 'Iranian Rial', RUB: 'Russian Ruble', MYR: 'Malaysian Ringgit', IDR: 'Indonesian Rupiah' };
function curName(code) {
  let n = null;
  try { n = DN && DN.of(code); } catch (e) { n = null; }
  if (!n || n === code) n = CUR_FALLBACK[code] || code;
  return n;
}
let curListCache = null;
function allCurrencies() {
  if (curListCache) return curListCache;
  let codes = [];
  try { codes = Intl.supportedValuesOf('currency'); } catch (e) { codes = []; }
  if (!codes || codes.length < 20) codes = Object.keys(CUR_FALLBACK);
  const seen = new Set(), out = [];
  for (const c of codes) {
    if (seen.has(c) || !/^[A-Z]{3}$/.test(c)) continue;
    seen.add(c);
    const name = curName(c);
    if (name === c && !CUR_FALLBACK[c]) continue;
    out.push({ code: c, name });
  }
  for (const f of Object.keys(CUR_FALLBACK)) if (!seen.has(f)) out.push({ code: f, name: curName(f) });
  out.sort((a, b) => a.name.localeCompare(b.name));
  curListCache = out;
  return out;
}

/* ---------------- data ----------------
 * S = {
 *   v: 2, createdAt,
 *   categories: [{ id, name, icon, color (index into PAL), hidden }],   order = order shown
 *   periods: [{ id, name, start, end|null, currency, imp?, items: [
 *       { id, amt (cents, in the period currency), cat, note, ts (date, noon), c (created ms),
 *         oc? (original currency), oa? (original cents), rate? (period currency per 1 original), imp?,
 *         fx? (its value in USD and IQD when it was saved, see fxFor) } ] }],
 *   ledger: { books, entries }        see 11-ledger.js
 *   don: { periods: [...] }           My Donation: the same shape as the periods above, but items have no category
 *   lim: { cards, outs, rules }       My Card Limit: bank cards, withdrawals and the bank's limits, see 13-limit.js
 *   settings: { ...see defSettings() },
 *   sync: { del: { type: { id: when it was deleted } }, orderU, setU }
 * }
 */
let S = null;
let storageOK = true;

const DEF_CATS = [
  { id: 'fuel', name: 'Fuel', icon: 'fuel', color: 3 }, { id: 'groceries', name: 'Groceries', icon: 'cart', color: 0 },
  { id: 'restaurants', name: 'Restaurants', icon: 'utensils', color: 2 }, { id: 'coffee', name: 'Coffee', icon: 'coffee', color: 11 },
  { id: 'transport', name: 'Transport', icon: 'car', color: 8 }, { id: 'shopping', name: 'Shopping', icon: 'bag', color: 4 },
  { id: 'bills', name: 'Bills', icon: 'receipt', color: 7 }, { id: 'health', name: 'Health', icon: 'pill', color: 5 },
  { id: 'leisure', name: 'Leisure', icon: 'clapper', color: 6 }, { id: 'education', name: 'Education', icon: 'book', color: 9 },
  { id: 'home', name: 'Home', icon: 'house', color: 10 }, { id: 'other', name: 'Other', icon: 'package', color: 13 }
];
const defSettings = () => ({
  lastBackupAt: null, snoozeUntil: 0, changedAt: 0,
  cardColor: 'sapphire', appearance: 'auto', look: 'classic', hideCats: false, intro: 'writing', introSec: 1.5,
  mainCurrency: 'EGP', favorites: ['EGP', 'USD', 'IQD'], recentCur: [],
  rateAuto: true, rates: null, manualRates: {},
  hiddenLooks: [], ledgerOpen: 'behind', ledgerLook: 'wallet', ledgerColor: 'black', cardRate: 1560, iqdMine: 0, iqd: null, personCard: 'card', swapAnim: 'rise', donColor: 'emerald', limColor: 'sapphire',
  catSort: 'use', iconFix: true,      // data from before 2.5.1 has no iconFix: see fixIcons
  gh: { owner: '', repo: 'my-spending-backup', path: 'my-spending-backup.json', auto: true, lastAt: null, lastError: '' },
  imports: []
});
// what can be deleted on one device and must stay deleted on the others: item, period, category, ledger book, ledger entry, donation period, gift,
// bank card, withdrawal
const SYNC_TYPES = ['i', 'p', 'c', 'b', 'e', 'd', 'g', 'k', 'w'];
const blankDel = () => { const o = {}; for (const t of SYNC_TYPES) o[t] = {}; return o; };
const blankSync = () => ({ del: blankDel(), orderU: 0, setU: 0 });
// My Card Limit (13-limit.js): what the bank allows for one card, from the bank's message
const limRules0 = () => ({ n: [[2, 4], [3, 12], [5, 24], [7, 72]], week: 500000, month: 2000000, wk: 'roll', mo: 'cal', amt: 400000, cur: 'EGP', f: 1 });
const blankLim = () => ({ cards: [], outs: [], rules: limRules0() });
const blank = () => ({ v: 2, createdAt: Date.now(), categories: DEF_CATS.map(c => Object.assign({ hidden: false }, c)), periods: [], ledger: { books: [], entries: [] }, don: { periods: [] }, lim: blankLim(), settings: defSettings(), sync: blankSync() });
const okCode = c => typeof c === 'string' && /^[A-Z]{3}$/.test(c);

/* ---------------- checking data that comes in ----------------
 * Everything that is loaded (from this device, a backup file, GitHub or Undo) goes through normalize(): only known fields
 * are kept and each one is checked, because names, notes and ids end up in the page. */
const T_MIN = Date.UTC(1900, 0, 1), T_MAX = Date.UTC(2100, 0, 1), MAX_AMT = 1e15;
const okDate = v => clamp(+v, T_MIN, T_MAX);                                      // a date that must be there
const okWhen = v => { const n = num(v); return n > 0 ? Math.min(n, T_MAX) : 0; };  // a time that can be missing (0)
// change times (u and deletions) are only compared with each other, never shown. A nonsense one from a broken file must
// still leave room for later ones.
const okStamp = v => { const n = Math.round(num(v)); return n > 0 ? (n > 9e15 ? 8e15 : n) : 0; };
const okAmt = v => { const n = Math.round(+v); return n > 0 ? Math.min(n, MAX_AMT) : 0; };
const okVal = v => { const n = num(v); return n > 0 ? Math.min(n, MAX_AMT) : 0; };
const okText = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').slice(0, max);
// ids are written into the page and used as keys: only letters, digits, _ and -. Anything else becomes a plain id made
// from it (the same one on every device, so things that point to each other still do).
function safeId(v) {
  const s = String(v);
  if (/^[\w-]{1,60}$/.test(s) && !(s in {})) return s;
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return 'x' + h.toString(36) + s.length.toString(36);
}

function normCats(list) {
  const out = [], seen = new Set();
  for (const c of Array.isArray(list) ? list : []) {
    if (!c || typeof c.id !== 'string' || !c.id) continue;
    const id = safeId(c.id), name = okText(c.name, 200).trim().slice(0, 30);
    if (!name || seen.has(id)) continue;
    seen.add(id);
    const nc = { id, name, icon: typeof c.icon === 'string' && has(P, c.icon) ? c.icon : 'tag', color: clamp(Math.round(num(c.color)), 0, PAL.length - 1), hidden: !!c.hidden && id !== 'other' };
    if (okStamp(c.u)) nc.u = okStamp(c.u);
    out.push(nc);
  }
  if (!out.length) return DEF_CATS.map(c => Object.assign({ hidden: false }, c));
  if (!seen.has('other')) out.push(Object.assign({ hidden: false }, DEF_CATS[DEF_CATS.length - 1]));
  return out;
}
const GH_OWNER = /^[A-Za-z0-9][\w-]{0,59}$/;
const okRepo = r => typeof r === 'string' && /^[\w.-]{1,100}$/.test(r) && !/^\.+$/.test(r);
function normSettings(st) {
  const d = defSettings();
  st = st || {};
  d.lastBackupAt = okWhen(st.lastBackupAt) || null;
  d.snoozeUntil = okWhen(st.snoozeUntil);
  d.changedAt = okWhen(st.changedAt);
  if (CARD_COLORS.some(c => c[0] === st.cardColor)) d.cardColor = st.cardColor;
  if (LOOKS.some(l => l[0] === st.look)) d.look = st.look;
  if (st.catSort === 'mine') d.catSort = 'mine';
  d.iconFix = !!st.iconFix;
  if (Array.isArray(st.hiddenLooks)) d.hiddenLooks = st.hiddenLooks.filter(k => k !== 'classic' && LOOKS.some(l => l[0] === k));
  if (st.ledgerOpen === 'swipe') d.ledgerOpen = 'swipe';
  if (['notebook', 'balance', 'tiles'].includes(st.ledgerLook)) d.ledgerLook = st.ledgerLook;
  if (st.ledgerColor === 'black' || CARD_COLORS.some(c => c[0] === st.ledgerColor)) d.ledgerColor = st.ledgerColor;
  if (st.donColor === 'black' || CARD_COLORS.some(c => c[0] === st.donColor)) d.donColor = st.donColor;
  if (st.limColor === 'black' || CARD_COLORS.some(c => c[0] === st.limColor)) d.limColor = st.limColor;
  if (num(st.cardRate) >= 100 && num(st.cardRate) <= 100000) d.cardRate = +st.cardRate;
  if (num(st.iqdMine) >= 100 && num(st.iqdMine) <= 100000) d.iqdMine = +st.iqdMine;
  if (['table', 'big'].includes(st.personCard)) d.personCard = st.personCard;
  if (['slide', 'flip', 'fade', 'off'].includes(st.swapAnim)) d.swapAnim = st.swapAnim;
  if (st.iqd && okVal(st.iqd.mid)) d.iqd = { mid: okVal(st.iqd.mid), buy: okVal(st.iqd.buy), sell: okVal(st.iqd.sell), pub: okWhen(st.iqd.pub), off: okVal(st.iqd.off), at: okWhen(st.iqd.at), src: okText(st.iqd.src, 40) };
  if (['auto', 'light', 'dark'].includes(st.appearance)) d.appearance = st.appearance;
  if (['writing', 'signature', 'receipt', 'count', 'wallet', 'walletsign', 'card', 'lime', 'shine', 'bounce', 'off'].includes(st.intro)) d.intro = st.intro;
  if (num(st.introSec) >= 1 && num(st.introSec) <= 5) d.introSec = Math.round(num(st.introSec) * 2) / 2;
  d.hideCats = !!st.hideCats;
  if (okCode(st.mainCurrency)) d.mainCurrency = st.mainCurrency;
  if (Array.isArray(st.favorites)) { const f = st.favorites.filter(okCode).slice(0, 12); if (f.length) d.favorites = Array.from(new Set(f)); }
  if (Array.isArray(st.recentCur)) d.recentCur = st.recentCur.filter(okCode).slice(0, 6);
  if (st.rateAuto === false) d.rateAuto = false;
  if (st.rates && st.rates.usd && typeof st.rates.usd === 'object') {
    const usd = {};
    for (const k of Object.keys(st.rates.usd)) if (okCode(k) && okVal(st.rates.usd[k])) usd[k] = okVal(st.rates.usd[k]);
    if (usd.USD) d.rates = { at: okWhen(st.rates.at), date: okText(st.rates.date, 24), src: okText(st.rates.src, 40), usd };
  }
  if (st.manualRates && typeof st.manualRates === 'object') {
    for (const k of Object.keys(st.manualRates)) if (/^[A-Z]{3}>[A-Z]{3}$/.test(k) && okVal(st.manualRates[k])) d.manualRates[k] = okVal(st.manualRates[k]);
  }
  if (st.gh && typeof st.gh === 'object') {
    const g = st.gh;
    // these make up the address the token is sent to: plain names only, never a path
    if (GH_OWNER.test(g.owner || '')) d.gh.owner = g.owner;
    if (okRepo(g.repo)) d.gh.repo = g.repo;
    if (/^[\w-][\w.-]{0,80}\.json$/.test(g.path || '')) d.gh.path = g.path;
    d.gh.auto = g.auto !== false;
    d.gh.lastAt = okWhen(g.lastAt) || null;
    d.gh.lastError = okText(g.lastError, 200);
  }
  if (Array.isArray(st.imports)) d.imports = st.imports.filter(x => x && x.id).slice(-10).map(x => ({ id: safeId(x.id), at: okWhen(x.at), file: okText(x.file, 120), count: num(x.count), periods: num(x.periods), cats: Array.isArray(x.cats) ? x.cats.slice(0, 300).map(safeId) : [], startWas: okWhen(x.startWas) || null, startPid: x.startPid ? safeId(x.startPid) : null }));
  return d;
}
// a list of periods with their items (catIds: the categories an expense can have; donations have none)
function normPeriods(list, mainCurrency, catIds) {
  const out = [], pIds = new Set(), iIds = new Set();
  for (const p of Array.isArray(list) ? list : []) {
    if (!p || p.start == null || !Number.isFinite(+p.start)) continue;
    const np = {
      id: p.id ? safeId(p.id) : uid(), name: okText(p.name, 60), start: okDate(p.start),
      end: p.end == null || !Number.isFinite(+p.end) ? null : okDate(p.end),
      currency: okCode(p.currency) ? p.currency : mainCurrency, items: []
    };
    if (np.end != null && np.end < np.start) np.end = np.start;
    if (p.imp) np.imp = safeId(p.imp);
    if (okStamp(p.u)) np.u = okStamp(p.u);
    if (Array.isArray(p.gaps)) {
      const g = p.gaps.filter(x => Array.isArray(x) && Number.isFinite(+x[0]) && Number.isFinite(+x[1]) && +x[0] <= +x[1]).map(x => [okDate(x[0]), okDate(x[1])]).slice(0, 200);
      if (g.length) np.gaps = g;
    }
    if (pIds.has(np.id)) np.id = uid();
    pIds.add(np.id);
    for (const it of Array.isArray(p.items) ? p.items : []) {
      if (!it || it.ts == null || !Number.isFinite(+it.ts)) continue;
      const amt = okAmt(it.amt), ts = okDate(it.ts);
      if (!amt) continue;
      let id = it.id ? safeId(it.id) : uid();
      if (iIds.has(id)) id = uid();
      iIds.add(id);
      const ni = { id, amt };
      if (catIds) { const c = it.cat == null ? '' : safeId(it.cat); ni.cat = catIds.has(c) ? c : 'other'; }
      ni.note = okText(it.note, 120); ni.ts = ts; ni.c = okWhen(it.c) || ts;
      if (okCode(it.oc) && it.oc !== np.currency && okAmt(it.oa) && okVal(it.rate)) { ni.oc = it.oc; ni.oa = okAmt(it.oa); ni.rate = okVal(it.rate); }
      if (it.imp) ni.imp = safeId(it.imp);
      const f = it.fx;
      if (f && (f.m === 'cash' || f.m === 'card') && okCode(f.c) && okVal(f.usd) && okVal(f.iqd) && okVal(f.ru))
        ni.fx = { m: f.m, c: f.c, ru: okVal(f.ru), mq: okVal(f.mq), cq: okVal(f.cq), usd: okVal(f.usd), iqd: okVal(f.iqd) };
      else if (!catIds && it.pm === 'card') ni.pm = 'card';       // a donation still waiting for its values (see donFill)
      ni.u = okStamp(it.u) || ni.c;
      np.items.push(ni);
    }
    out.push(np);
  }
  // exactly one period is open: the current one
  out.sort((a, b) => a.start - b.start);
  const open = out.filter(p => p.end == null);
  for (const p of open.slice(0, -1)) p.end = p.items.reduce((m, i) => Math.max(m, i.ts), p.start);
  if (out.length && !open.length) {
    const last = out[out.length - 1];
    out.push({ id: uid(), name: '', start: sod(Math.max(Date.now(), last.end)), end: null, currency: last.currency, items: [] });
  }
  return out;
}
function normalize(raw) {
  const s = raw && raw.data && Array.isArray(raw.data.periods) ? raw.data : raw;
  if (!s || !Array.isArray(s.periods)) throw new Error('not-a-backup');
  const out = blank();
  out.createdAt = okWhen(s.createdAt) || Date.now();
  out.categories = normCats(s.categories);
  out.settings = normSettings(s.settings);
  out.ledger = normLedger(s.ledger);
  const mc = out.settings.mainCurrency;
  out.periods = normPeriods(s.periods, mc, new Set(out.categories.map(c => c.id)));
  out.don = { periods: normPeriods(s.don && s.don.periods, mc, null) };
  out.lim = normLimit(s.lim);
  out.sync = blankSync();
  const sy = s.sync && typeof s.sync === 'object' ? s.sync : {};
  for (const t of SYNC_TYPES) {
    const src = sy.del && sy.del[t] && typeof sy.del[t] === 'object' ? sy.del[t] : {};
    for (const id of Object.keys(src)) if (okStamp(src[id])) out.sync.del[t][safeId(id)] = okStamp(src[id]);
  }
  out.sync.orderU = okStamp(sy.orderU); out.sync.setU = okStamp(sy.setU);
  // the main currency follows the current period (1.0 kept the currency on the period only)
  const c = out.periods.find(p => p.end == null);
  if (c && !(s.settings && okCode(s.settings.mainCurrency))) out.settings.mainCurrency = c.currency;
  if (c && !out.settings.favorites.includes(c.currency)) out.settings.favorites.unshift(c.currency);
  return out;
}
// the Ledger: books (one per person) and what was given each way
function normLedger(src) {
  const out = { books: [], entries: [] }, bIds = new Set(), eIds = new Set();
  const g = src && typeof src === 'object' ? src : {};
  for (const b of Array.isArray(g.books) ? g.books : []) {
    if (!b || typeof b.id !== 'string' || !b.id) continue;
    const id = safeId(b.id), name = okText(b.name, 200).trim().slice(0, 40);
    if (!name || bIds.has(id)) continue;
    bIds.add(id);
    const nb = { id, name, col: clamp(Math.round(num(b.col)), 0, PAL.length - 1), c: okWhen(b.c) || Date.now() };
    if (okStamp(b.u)) nb.u = okStamp(b.u);
    if (okWhen(b.end)) nb.end = okWhen(b.end);
    out.books.push(nb);
  }
  for (const e of Array.isArray(g.entries) ? g.entries : []) {
    if (!e || typeof e.id !== 'string' || !e.id || e.ts == null || !Number.isFinite(+e.ts)) continue;
    const id = safeId(e.id), b = safeId(e.b), amt = okAmt(e.amt), ts = okDate(e.ts);
    if (eIds.has(id) || !bIds.has(b) || !amt || !okCode(e.cur)) continue;
    eIds.add(id);
    const ne = { id, b, dir: e.dir === 'in' ? 'in' : 'out', amt, cur: e.cur, note: okText(e.note, 120), ts, c: okWhen(e.c) || ts };
    const paid = okAmt(e.paid);
    if (paid > 0) ne.paid = Math.min(paid, amt);
    if (ne.paid >= amt) ne.pd = okWhen(e.pd) || ts;
    if (okStamp(e.u)) ne.u = okStamp(e.u);
    out.entries.push(ne);
  }
  return out;
}
// My Card Limit: the bank cards, what was withdrawn with each, and the bank's limits
const okIqd = v => { const n = Math.round(num(v)); return n > 0 ? Math.min(n, 1e12) : 0; };
function normLimit(src) {
  const g = src && typeof src === 'object' ? src : {}, out = blankLim(), kIds = new Set(), wIds = new Set();
  for (const k of Array.isArray(g.cards) ? g.cards : []) {
    if (!k || typeof k.id !== 'string' || !k.id) continue;
    const id = safeId(k.id), name = okText(k.name, 200).trim().slice(0, 30);
    if (!name || kIds.has(id)) continue;
    kIds.add(id);
    const nk = { id, name, col: clamp(Math.round(num(k.col)), 0, PAL.length - 1), c: okWhen(k.c) || Date.now() };
    if (okStamp(k.u)) nk.u = okStamp(k.u);
    if (k.pre && okWhen(k.pre.ts) && okIqd(k.pre.iqd)) nk.pre = { ts: okWhen(k.pre.ts), iqd: okIqd(k.pre.iqd) };
    out.cards.push(nk);
  }
  for (const w of Array.isArray(g.outs) ? g.outs : []) {
    if (!w || typeof w.id !== 'string' || !w.id || !okWhen(w.ts)) continue;
    const id = safeId(w.id), k = safeId(w.k), amt = okAmt(w.amt);
    if (wIds.has(id) || !kIds.has(k) || !amt || !okCode(w.cur)) continue;
    wIds.add(id);
    const nw = { id, k, amt, cur: w.cur, iqd: okIqd(w.iqd), ts: okWhen(w.ts), c: okWhen(w.c) || okWhen(w.ts) };
    if (w.x && nw.iqd) nw.x = 1;
    if (okStamp(w.u)) nw.u = okStamp(w.u);
    out.outs.push(nw);
  }
  const r = g.rules && typeof g.rules === 'object' ? g.rules : {}, d = out.rules;
  if (Array.isArray(r.n)) {
    const by = new Map();      // one limit for each length of time
    for (const x of r.n.slice(0, 40)) if (Array.isArray(x) && num(x[0]) >= 1 && num(x[1]) >= 1) by.set(clamp(Math.round(num(x[1])), 1, 1440), clamp(Math.round(num(x[0])), 1, 99));
    d.n = Array.from(by, ([h, n]) => [n, h]).sort((a, b) => a[1] - b[1]).slice(0, 8);
  }
  if (r.week != null) d.week = okIqd(r.week);
  if (r.month != null) d.month = okIqd(r.month);
  if (Number.isInteger(r.wk) && r.wk >= 0 && r.wk <= 6) d.wk = r.wk;
  if (r.mo === 'roll') d.mo = 'roll';
  if (okAmt(r.amt) && okCode(r.cur)) { d.amt = okAmt(r.amt); d.cur = r.cur; }
  if (num(r.f) >= .7 && num(r.f) <= 1.4) d.f = Math.round(num(r.f) * 1e4) / 1e4;
  if (okStamp(r.u)) d.u = okStamp(r.u);
  return out;
}
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { storageOK = false; }
  lastRaw = raw;
  if (!raw) return blank();
  try { return normalize(JSON.parse(raw)); }
  catch (e) {
    try { localStorage.setItem(KEY + '.unreadable.' + Date.now(), raw); } catch (e2) { /* ignore */ }
    return blank();
  }
}
let saveBad = false;   // the last save didn't work: until one does, every message at the bottom of the screen says so (see toast)
// Safari counts 2 bytes for every letter once a text has one that isn't Latin, so a single Arabic note would halve the room
// for the data (5 MB). Written as \uXXXX they keep it whole, and JSON.parse reads them back as they were.
const packed = o => JSON.stringify(o).replace(/[\u0080-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
let lastRaw = null;    // what the storage held when this copy of the app last read or wrote it
// alone: put this data in place whatever another open tab saved (after Erase or Replace)
function write(alone = false) {
  try {
    const raw = localStorage.getItem(KEY);
    if (!alone && raw !== null && raw !== lastRaw) joinTab(raw);
    const text = packed(S);
    localStorage.setItem(KEY, text);
    lastRaw = text; saveBad = false;
    return true;
  }
  catch (e) {
    const first = !saveBad;
    saveBad = true;
    if (first) toast('');
    return false;
  }
}
// another open tab saved something this one had not seen: keep both
function joinTab(raw) {
  let n;
  try { n = normalize(JSON.parse(raw)); } catch (e) { return; }
  if (!n.periods.length || !S.periods.length) return;
  S = mergeStates(S, n);
  shadow = signatures(S);
}
// call after every change the user makes: saves, and schedules the GitHub copy
/* ---------------- change tracking (for sync between devices) ---------------- */
const SHARED_SETTINGS = ['cardColor', 'mainCurrency', 'favorites', 'manualRates', 'cardRate', 'iqdMine'];
const sigItem = (it, pid) => JSON.stringify([pid, it.amt, it.cat, it.note, it.ts, it.oc || '', it.oa || 0, it.rate || 0, it.fx ? [it.fx.m, it.fx.usd, it.fx.iqd] : 0]);
const sigPeriod = p => JSON.stringify([p.name, p.start, p.end, p.currency, p.gaps || null]);
const sigCat = c => JSON.stringify([c.name, c.icon, c.color, c.hidden]);
const sigShared = st => JSON.stringify(SHARED_SETTINGS.map(k => st.settings[k]));
const sigRules = r => JSON.stringify([r.n, r.week, r.month, r.wk, r.mo, r.amt, r.cur, r.f]);
function signatures(st) {
  const m = new Map();
  for (const p of st.periods) { m.set('p:' + p.id, sigPeriod(p)); for (const it of p.items) m.set('i:' + it.id, sigItem(it, p.id)); }
  for (const c of st.categories) m.set('c:' + c.id, sigCat(c));
  const lg = st.ledger || { books: [], entries: [] };
  for (const b of lg.books) m.set('b:' + b.id, JSON.stringify([b.name, b.col, b.end || 0]));
  for (const e of lg.entries) m.set('e:' + e.id, JSON.stringify([e.b, e.dir, e.amt, e.cur, e.note, e.ts, e.paid || 0, e.pd || 0]));
  for (const p of (st.don ? st.don.periods : [])) { m.set('d:' + p.id, sigPeriod(p)); for (const it of p.items) m.set('g:' + it.id, sigItem(it, p.id)); }
  const lm = st.lim || blankLim();
  for (const k of lm.cards) m.set('k:' + k.id, JSON.stringify([k.name, k.col, k.pre || 0]));
  for (const w of lm.outs) m.set('w:' + w.id, JSON.stringify([w.k, w.amt, w.cur, w.iqd, w.ts, w.x || 0]));
  m.set('rules', sigRules(lm.rules));
  m.set('order', st.categories.map(c => c.id).join(','));
  m.set('set', sigShared(st));
  return m;
}
let shadow = null;   // what the data looked like after the last save or sync
// the time to write on a change: now, but always later than every change this data has seen. So a device whose clock is
// (or was) wrong cannot make its old changes win over newer ones.
let topStamp = 0;
function nextStamp(...states) {
  const see = v => { if (v > topStamp) topStamp = v; };
  for (const st of states) {
    for (const list of [st.periods, st.don ? st.don.periods : []]) for (const p of list) { see(p.u); for (const it of p.items) see(it.u); }
    for (const c of st.categories) see(c.u);
    if (st.ledger) { for (const b of st.ledger.books) see(b.u); for (const e of st.ledger.entries) see(e.u); }
    if (st.lim) { for (const k of st.lim.cards) see(k.u); for (const w of st.lim.outs) see(w.u); see(st.lim.rules.u); }
    if (st.sync) { see(st.sync.orderU); see(st.sync.setU); for (const t of SYNC_TYPES) for (const id of Object.keys(st.sync.del[t] || {})) see(st.sync.del[t][id]); }
  }
  return topStamp = Math.max(Date.now(), topStamp + 1);
}
function stampChanges() {
  const now = nextStamp(S), next = signatures(S), sy = S.sync || (S.sync = blankSync());
  if (shadow) {
    for (const p of S.periods) {
      if (shadow.get('p:' + p.id) !== next.get('p:' + p.id)) p.u = now;
      for (const it of p.items) if (shadow.get('i:' + it.id) !== next.get('i:' + it.id)) it.u = now;
    }
    for (const c of S.categories) if (shadow.get('c:' + c.id) !== next.get('c:' + c.id)) c.u = now;
    const lg = S.ledger || { books: [], entries: [] };
    for (const b of lg.books) if (shadow.get('b:' + b.id) !== next.get('b:' + b.id)) b.u = now;
    for (const e of lg.entries) if (shadow.get('e:' + e.id) !== next.get('e:' + e.id)) e.u = now;
    for (const p of (S.don ? S.don.periods : [])) {
      if (shadow.get('d:' + p.id) !== next.get('d:' + p.id)) p.u = now;
      for (const it of p.items) if (shadow.get('g:' + it.id) !== next.get('g:' + it.id)) it.u = now;
    }
    for (const k of S.lim.cards) if (shadow.get('k:' + k.id) !== next.get('k:' + k.id)) k.u = now;
    for (const w of S.lim.outs) if (shadow.get('w:' + w.id) !== next.get('w:' + w.id)) w.u = now;
    if (shadow.get('rules') !== next.get('rules')) S.lim.rules.u = now;
    if (shadow.get('order') !== next.get('order')) sy.orderU = now;
    if (shadow.get('set') !== next.get('set')) sy.setU = now;
    for (const k of shadow.keys()) {
      const t = k[0];
      if (SYNC_TYPES.includes(t) && k[1] === ':' && !next.has(k)) (sy.del[t] || (sy.del[t] = {}))[k.slice(2)] = now;
    }
  }
  // something that is back (e.g. after Undo) is no longer deleted
  for (const k of next.keys()) { const t = k[0]; if (SYNC_TYPES.includes(t) && k[1] === ':' && sy.del[t]) delete sy.del[t][k.slice(2)]; }
  shadow = next;
}
function persist() { S.settings.changedAt = Date.now(); stampChanges(); const ok = write(); ghSchedule(); return ok; }
function askPersistent() {
  try {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) return navigator.storage.persist(); }).catch(() => {});
  } catch (e) { /* ignore */ }
}
let uiPrefs = {};
try { uiPrefs = JSON.parse(localStorage.getItem(UIKEY) || '{}') || {}; } catch (e) { uiPrefs = {}; }
const saveUiPrefs = () => { try { localStorage.setItem(UIKEY, JSON.stringify(uiPrefs)); } catch (e) { /* ignore */ } };
const snapshot = () => JSON.stringify(S);

/* ---------------- lookups ---------------- */
const cur = () => S.periods.find(p => p.end == null);
// spending periods and donation periods work the same way: these find the right list for either kind
const DON = () => S.don || (S.don = { periods: [] });
const isDon = p => !!p && DON().periods.includes(p);
const periodsOf = p => (isDon(p) ? DON().periods : S.periods);
const openOf = list => list.find(p => p.end == null);
const byId = id => S.periods.find(p => p.id === id) || DON().periods.find(p => p.id === id);
const savedList = () => S.periods.filter(p => p.end != null).sort((a, b) => b.start - a.start);
const countItems = st => st.periods.reduce((n, p) => n + p.items.length, 0);
const countGifts = st => (st.don ? st.don.periods : []).reduce((n, p) => n + p.items.length, 0);
const countDebts = st => (st.ledger ? st.ledger.entries.length : 0);
const countOuts = st => (st.lim ? st.lim.outs.length : 0);
const countAll = st => countItems(st) + countGifts(st) + countDebts(st) + countOuts(st) + (st.lim ? st.lim.cards.length : 0);
const mainCur = () => S.settings.mainCurrency;
function findItem(id) {
  for (const p of S.periods) { const it = p.items.find(i => i.id === id); if (it) return { p, it }; }
  return null;
}
const catById = id => S.categories.find(c => c.id === id) || S.categories.find(c => c.id === 'other') || { id: 'other', name: 'Other', icon: 'package', color: 13 };
const catName = id => catById(id).name;
const catGrad = c => { const p = PAL[c.color] || PAL[13]; return `--a:${p[0]};--b:${p[1]}`; };
const catSolid = c => (PAL[c.color] || PAL[13])[1];
const catLight = c => (PAL[c.color] || PAL[13])[0];
/* ---------------- which categories come first when you add an expense ----------------
 * "use": the ones used most in the last 2 months first, at most CAT_MAX. The others (not used for 2 months, or kept there by
 *        hand) wait under More and come back by themselves when they are used.
 * "mine": the order from Settings \u203a Categories. Only the ones kept there by hand are under More. */
const CAT_DAYS = 60, CAT_MAX = 11, CAT_FEW = 12;
function catUse() {
  const n = new Map(), last = new Map(), ever = new Set(), today = sod(Date.now());
  let ref = 0, total = 0;
  for (const p of S.periods) for (const it of p.items) { ever.add(it.cat); if (it.ts > ref) ref = it.ts; }
  // counted back from the last expense, so nothing changes while the app is not used
  const from = Math.min(sod(ref), today) - CAT_DAYS * DAY;
  for (const p of S.periods) for (const it of p.items) {
    if (it.ts < from) continue;
    total++;
    n.set(it.cat, (n.get(it.cat) || 0) + 1);
    if (it.ts > (last.get(it.cat) || 0)) last.set(it.cat, it.ts);
  }
  return { n, last, ever, total };
}
// keep: a category that must be in the first list, because it is chosen now
function catLists(keep) {
  const u = catUse(), all = S.categories, open = all.filter(c => !c.hidden);
  const byUse = (a, b) => (u.n.get(b.id) || 0) - (u.n.get(a.id) || 0) || (u.last.get(b.id) || 0) - (u.last.get(a.id) || 0);
  let main, max = Infinity;
  if (S.settings.catSort === 'mine') main = open;
  else {
    const sorted = open.slice().sort(byUse);       // the same use: the own order decides
    if (u.total < CAT_FEW) main = sorted;          // too early to tell what is used
    else {
      const fresh = sorted.filter(c => !u.ever.has(c.id) && (c.u || 0) > Date.now() - 7 * DAY);      // just made
      max = CAT_MAX;
      main = sorted.filter(c => u.n.has(c.id)).slice(0, Math.max(0, max - fresh.length)).concat(fresh.slice(0, max));
    }
  }
  const k = keep && !main.some(c => c.id === keep) && all.find(c => c.id === keep);
  if (k) main = main.slice(0, max - 1).concat(k);
  return { main, rest: all.filter(c => !main.includes(c)).sort(byUse), use: u };
}
function catIcon(id, size = 36, glyph = 19, r) {
  const c = catById(id);
  r = r == null ? Math.round(size * 0.29) : r;
  return `<span class="sq" style="${catGrad(c)};width:${size}px;height:${size}px;border-radius:${r}px">${ic(c.icon, glyph, 2)}</span>`;
}
const pTitle = p => (p.name && p.name.trim()) || (p.end == null ? 'Current period' : autoName(p));
// a period without its own name is named by its dates, e.g. "Dec 1 \u2013 Dec 31, 2026"
function autoName(p) {
  return rangeLabel(p.start, p.end == null ? Date.now() : p.end);
}
const pReportTitle = p => (p.name && p.name.trim()) || autoName(p);
const sortItems = items => items.slice().sort((a, b) => b.ts - a.ts || b.c - a.c);

/* ---------------- stats ---------------- */
// days a period counts: from its start to its end (or today), without the days it was paused
// (a period made active again is paused from its old end until the day it became active)
const inGap = (p, d) => !!p.gaps && p.gaps.some(g => d >= g[0] && d <= g[1]);
function activeDays(p, endTs) {
  const out = [], last = sod(endTs);
  for (let d = sod(p.start), i = 0; d <= last && i < 20000; d = addDays(d, 1), i++) if (!inGap(p, d)) out.push(d);
  return out.length ? out : [sod(p.start)];
}
function stats(p, now = Date.now(), limitDays = 0) {
  const end = p.end == null ? now : p.end;
  let dayList = p.gaps && p.gaps.length ? activeDays(p, end) : null;
  let days = dayList ? dayList.length : Math.max(1, daysIncl(p.start, end));
  let items = p.items;
  if (limitDays && limitDays < days) {
    const last = dayList ? dayList[limitDays - 1] : sod(addDays(p.start, limitDays - 1));
    items = items.filter(it => sod(it.ts) <= last);
    if (dayList) dayList = dayList.slice(0, limitDays);
    days = limitDays;
  }
  let total = 0;
  const m = {}, dayMap = {};
  for (const it of items) {
    total += it.amt;
    m[it.cat] = (m[it.cat] || 0) + it.amt;
    const k = sod(it.ts);
    dayMap[k] = (dayMap[k] || 0) + it.amt;
  }
  const cats = Object.keys(m).map(id => ({ id, amt: m[id] })).sort((a, b) => b.amt - a.amt);
  let hiDay = null;
  for (const k of Object.keys(dayMap)) if (!hiDay || dayMap[k] > hiDay.amt) hiDay = { ts: +k, amt: dayMap[k] };
  const curSet = new Set([p.currency]);
  for (const it of items) if (it.oc) curSet.add(it.oc);
  return { total, days, avg: total / days, count: items.length, cats, end, dayMap, hiDay, currencies: Array.from(curSet), items, dayList };
}
// the days of a period, one by one (for charts)
const dayListOf = (p, st) => st.dayList || Array.from({ length: st.days }, (x, i) => sod(addDays(p.start, i)));
function todaySum(p) {
  const t = sod(Date.now());
  let s = 0;
  for (const it of p.items) if (sod(it.ts) === t) s += it.amt;
  return s;
}
// all items (with their period) between two days, optionally only some categories, only in one currency
function rangeData(from, to, cats, code) {
  const a = sod(from), b = sod(to);
  const out = [];
  let other = 0;
  for (const p of S.periods) {
    for (const it of p.items) {
      const d = sod(it.ts);
      if (d < a || d > b) continue;
      if (cats && cats.length && !cats.includes(it.cat)) continue;
      if (p.currency !== code) { other++; continue; }
      out.push({ it, p });
    }
  }
  out.sort((x, y) => y.it.ts - x.it.ts || y.it.c - x.it.c);
  let total = 0;
  const m = {}, dayMap = {};
  for (const { it } of out) {
    total += it.amt; m[it.cat] = (m[it.cat] || 0) + it.amt;
    const k = sod(it.ts); dayMap[k] = (dayMap[k] || 0) + it.amt;
  }
  const days = daysIncl(a, b);
  const catsArr = Object.keys(m).map(id => ({ id, amt: m[id] })).sort((x, y) => y.amt - x.amt);
  let hiDay = null;
  for (const k of Object.keys(dayMap)) if (!hiDay || dayMap[k] > hiDay.amt) hiDay = { ts: +k, amt: dayMap[k] };
  return { rows: out, total, days, avg: total / days, cats: catsArr, dayMap, other, count: out.length, hiDay, from: a, to: b };
}
function yearsAvailable() {
  let lo = thisYear(), hi = thisYear();
  for (const p of S.periods) {
    lo = Math.min(lo, yearOf(p.start));
    for (const it of p.items) { const y = yearOf(it.ts); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  }
  const out = [];
  for (let y = lo; y <= hi; y++) out.push(y);
  return out;
}
function currenciesIn(from, to) {
  const set = [];
  for (const p of S.periods) {
    const e = p.end == null ? Date.now() : p.end;
    if (p.start <= to && e >= from && !set.includes(p.currency)) set.push(p.currency);
  }
  return set;
}
function yearStats(y, code) {
  const y0 = new Date(y, 0, 1).getTime(), y1 = new Date(y + 1, 0, 1).getTime() - 1;
  const r = rangeData(y0, Math.min(y1, Date.now()), null, code);
  const months = new Array(12).fill(0);
  for (const { it } of r.rows) months[new Date(it.ts).getMonth()] += it.amt;
  const nowM = y === thisYear() ? new Date().getMonth() : 11;
  const used = months.slice(0, nowM + 1);
  const activeMonths = used.filter(v => v > 0).length || 1;
  let hiM = -1, loM = -1;
  used.forEach((v, i) => {
    if (v <= 0) return;
    if (hiM < 0 || v > used[hiM]) hiM = i;
    if (i !== nowM || y !== thisYear()) { if (loM < 0 || v < used[loM]) loM = i; }
  });
  return Object.assign(r, { y, code, months, monthAvg: r.total / activeMonths, hiM, loM, nowM });
}
function monthStats(y, m, code) {
  const a = new Date(y, m, 1).getTime(), b = new Date(y, m + 1, 0).getTime();
  const r = rangeData(a, Math.min(b, Date.now()), null, code);
  return Object.assign(r, { y, m, daysInMonth: new Date(y, m + 1, 0).getDate() });
}

/* ---------------- exchange rates ----------------
 * Free sources, no key needed. Rates are stored as "units per 1 USD" and crossed for any pair. */
const RATE_SOURCES = [
  { url: 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json', parse: j => j && j.usd ? { date: j.date, usd: j.usd } : null, name: 'currency-api' },
  { url: 'https://latest.currency-api.pages.dev/v1/currencies/usd.min.json', parse: j => j && j.usd ? { date: j.date, usd: j.usd } : null, name: 'currency-api' },
  { url: 'https://open.er-api.com/v6/latest/USD', parse: j => j && j.result === 'success' ? { date: (j.time_last_update_utc || '').slice(5, 16), usd: j.rates } : null, name: 'ExchangeRate-API' }
];
let rateJob = null;
async function fetchJSON(url, ms = 9000) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const t = setTimeout(() => ctl && ctl.abort(), ms);
  try {
    const r = await fetch(url, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: ctl ? ctl.signal : undefined });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}
function refreshRates(force = false) {
  const st = S.settings;
  if (!force && st.rates && Date.now() - st.rates.at < 12 * 3600e3) return Promise.resolve(st.rates);
  if (rateJob) return rateJob;
  rateJob = (async () => {
    for (const src of RATE_SOURCES) {
      try {
        const res = src.parse(await fetchJSON(src.url));
        if (!res || !res.usd) continue;
        const usd = {};
        for (const k of Object.keys(res.usd)) { const K = k.toUpperCase(); if (/^[A-Z]{3}$/.test(K) && +res.usd[k] > 0) usd[K] = +res.usd[k]; }
        if (!usd.EGP || !usd.EUR) continue;
        usd.USD = 1;
        S.settings.rates = { at: Date.now(), date: okText(res.date, 24), src: src.name, usd };
        write();
        if (iqdMine() || iqdMarket()) donFill();       // else it waits for the dinar's market rate, see refreshIqd
        limFill();
        return S.settings.rates;
      } catch (e) { /* try the next source */ }
    }
    throw new Error('offline');
  })().finally(() => { rateJob = null; });
  return rateJob;
}
// the automatic rate: how many `to` for 1 `from`; null when unknown.
// The dinar always goes through the dollar, at your own rate or the market rate (IQWealth), never at the official one.
function autoRate(from, to) {
  const t = S.settings.rates, q = iqdMine() || iqdMarket();
  if (q && (from === 'IQD') !== (to === 'IQD')) {
    const other = from === 'IQD' ? to : from, per = other === 'USD' ? 1 : t && t.usd[other];   // of the other currency for 1 USD
    if (per) return { rate: from === 'IQD' ? per / q : q / per, kind: 'auto', via: iqdMine() ? 'your' : 'the market', at: t ? t.at : 0 };
  }
  if (t && t.usd[from] && t.usd[to]) return { rate: t.usd[to] / t.usd[from], kind: 'auto', at: t.at };
  return null;
}
// the rate to use: one you typed yourself, else the automatic one
function getRate(from, to) {
  if (from === to) return { rate: 1, kind: 'same' };
  const m = S.settings.manualRates;
  if (m[from + '>' + to]) return { rate: m[from + '>' + to], kind: 'manual' };
  if (m[to + '>' + from]) return { rate: 1 / m[to + '>' + from], kind: 'manual' };
  return autoRate(from, to);
}
// where an automatic rate comes from, in words
const autoText = r => (r.via ? `Through USD at ${r.via} dinar rate` : `Online rate${S.settings.rates && S.settings.rates.date ? ` of ${esc(S.settings.rates.date)}` : ''}`);

/* ---------------- UI state, navigation ---------------- */
// deck: which card is in front on Home: 'spend', 'ledger', 'donate' or 'limit'
const ui = { tab: 'home', stack: [], deck: 'spend', insights: ['period', 'month', 'year'].includes(uiPrefs.insights) ? uiPrefs.insights : 'year', iy: null, im: null, icur: null };
let ob = { currency: 'EGP', start: null };

const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isIPad = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function deviceName() { return isIPad ? 'iPad' : isIOS ? 'iPhone' : 'device'; }
const standalone = window.navigator.standalone === true || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
const gate = () => isIOS && !standalone && !uiPrefs.browserOk;

/* iPad and other wide screens: two columns, and a list with its details side by side for Periods and Settings */
let mqWide = null;
try { mqWide = window.matchMedia('(min-width: 700px) and (min-height: 500px)'); } catch (e) { mqWide = null; }
const isWide = () => !!(mqWide && mqWide.matches);
const SPLIT_TABS = { periods: true, settings: true };
let inSplit = false, clickFromLeft = false;
const rightPane = () => $('.split-r');
function scrollTopNow(y = 0) { const r = inSplit && rightPane(); if (r) r.scrollTop = y; else window.scrollTo(0, y); }

const topPage = () => ui.stack[ui.stack.length - 1];
// what the right side shows before anything is picked
const splitDefault = () => ui.tab === 'periods' ? { page: 'period', id: cur().id, y: 0 } : { page: 'backup', y: 0 };
function go(page, params = {}) {
  // in the list + detail layout, something picked in the list replaces what's on the right;
  // going deeper from the right side keeps a way back
  if (inSplit && clickFromLeft) ui.stack = [];
  else if (inSplit && !ui.stack.length) ui.stack.push(splitDefault());
  ui.stack.push(Object.assign({ page, y: inSplit && rightPane() ? rightPane().scrollTop : window.scrollY }, params));
  render();
  scrollTopNow(0);
}
function back() {
  const top = ui.stack.pop();
  render();
  scrollTopNow(top ? top.y : 0);
}
function setTab(t) { ui.tab = t; ui.stack = []; render(); scrollTopNow(0); window.scrollTo(0, 0); }

/* ---------------- theme ---------------- */
let mq = null;
try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch (e) { mq = null; }
const isDark = () => S && (S.settings.look === 'midnight' || S.settings.appearance === 'dark' || (S.settings.appearance === 'auto' && mq && mq.matches));
// the opening animation is on screen (the status bar takes the card's color meanwhile)
let splashOn = document.documentElement.classList.contains('app-open');
function applyTheme() {
  const root = document.documentElement;
  const st = S ? S.settings : defSettings();
  root.dataset.theme = st.look === 'midnight' ? 'dark' : st.appearance;
  root.dataset.card = st.cardColor;
  const lk = LOOKS.find(l => l[0] === st.look) || LOOKS[0];
  root.dataset.look = lk[0];
  const dark = isDark();
  const meta = $('meta[name="theme-color"]');
  const sp = root.getAttribute('data-splash') || '';
  if (meta) meta.setAttribute('content', splashOn ? (sp === 'lime' ? '#D4FB58' : (CARD_HEX[st.cardColor] || CARD_HEX.sapphire)[/^wallet/.test(sp) ? 2 : 1])
    : dark ? '#000000' : lk[4]);
  const cs = $('meta[name="color-scheme"]');
  if (cs) cs.setAttribute('content', st.appearance === 'auto' ? 'light dark' : st.appearance);
}
if (mq && mq.addEventListener) mq.addEventListener('change', () => { if (S) applyTheme(); });

/* ---------------- render ---------------- */
// Settings pages and the row that opens each (to mark the open one in the list)
const SETTINGS_ROW = { cardColor: 'cardColor', themes: 'themes', ledgerColor: 'ledgerColor', donColor: 'donColor', limColor: 'limColor', limits: 'limits', categories: 'categories', favorites: 'favorites', rates: 'rates', backup: 'goBackup', github: 'github', importer: 'importer', preview: 'importer', help: 'help' };
function render() {
  applyTheme();
  let html, noTabs = false;
  const wide = isWide();
  inSplit = false;
  if (gate()) { html = viewInstall(); noTabs = true; }
  else if (!S.periods.length) {
    // before the first period only the GitHub page can open (to restore from GitHub)
    const pg = topPage();
    if (pg && pg.page !== 'github') ui.stack = [];
    html = pg && pg.page === 'github' ? `<div class="pg">${PAGES.github(pg)}</div>` : viewOnboarding();
    noTabs = true;
  }
  else {
    inSplit = wide && !!SPLIT_TABS[ui.tab];
    html = null;
    // a page returns null when what it shows no longer exists (e.g. a deleted period); then go back
    while (ui.stack.length) {
      const pg = topPage(), fn = PAGES[pg.page];
      html = fn ? fn(pg) : null;
      if (html != null) break;
      ui.stack.pop();
    }
    if (inSplit) {
      let right = html;
      if (right == null) { const d = splitDefault(); right = PAGES[d.page](d); }
      html = `<div class="split"><div class="split-l"><div class="pane">${TABS[ui.tab]()}</div></div><div class="split-r"><div class="pg pane">${right}</div></div></div>`;
    } else if (html != null) html = `<div class="pg">${html}</div>`;
    else html = TABS[ui.tab]();
  }
  document.body.classList.toggle('no-tabs', noTabs);
  document.body.classList.toggle('wide', wide);
  document.body.classList.toggle('split-on', inSplit);
  $('#view').innerHTML = html;
  deckAfter();
  limClock();
  if (inSplit) markSelected();
  $$('#tabbar .tab').forEach(b => { if (b.dataset.tab === ui.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
}
// show which row's details are open on the right
function markSelected() {
  const root = ui.stack[0] || splitDefault();
  let sel = null;
  if (ui.tab === 'periods') {
    if (root.page === 'period') sel = $(`.split-l [data-act="openPeriod"][data-id="${root.id}"]`);
    else if (root.page === 'compare') sel = $('.split-l [data-act="compare"]');
  } else if (ui.tab === 'settings') {
    const act = SETTINGS_ROW[root.page];
    if (act) sel = $(`.split-l .row[data-act="${act}"]`);
  }
  if (sel) sel.classList.add('sel');
}
// re-render keeping the scroll positions
function refresh() {
  const y = window.scrollY, l = $('.split-l'), r = $('.split-r');
  const ly = l ? l.scrollTop : 0, ry = r ? r.scrollTop : 0;
  render();
  window.scrollTo(0, y);
  const l2 = $('.split-l'), r2 = $('.split-r');
  if (l2) l2.scrollTop = ly;
  if (r2) r2.scrollTop = ry;
}

/* ---------------- shared bits of HTML ---------------- */
const largeHeader = (title, right = '') => `<header class="lt"><h1>${title}</h1>${right ? `<div class="lt-r">${right}</div>` : ''}</header>`;
const iconBtn = (act, icon, label, extra = '') => `<button class="rb" data-act="${act}" aria-label="${label}"${extra}>${ic(icon, 18, 2)}</button>`;
function navBar(title = '', right = '') {
  const prev = !S.periods.length ? 'Back' : ui.stack.length > 1 ? (PAGE_TITLES[ui.stack[ui.stack.length - 2].page] || 'Back') : (TAB_TITLES[ui.tab] || 'Back');
  const backBtn = inSplit && ui.stack.length <= 1 ? '<span></span>' : `<button class="nb-back" data-act="back">${ic('left', 24, 2.4)}<span>${esc(prev)}</span></button>`;
  return `<nav class="nb">${backBtn}<span class="nb-t">${esc(title)}</span><span class="nb-r">${right}</span></nav>`;
}
const bigTitle = t => `<h1 class="bt">${t}</h1>`;
const secHead = (title, right = '') => `<div class="sh"><h2>${title}</h2>${right ? `<div class="sh-r">${right}</div>` : ''}</div>`;
const groupLabel = t => `<p class="gl">${t}</p>`;
const footNote = t => `<p class="fn">${t}</p>`;
const setIcon = (icon, bg, glyph = 17) => `<span class="si" style="background:${bg}">${ic(icon, glyph, 2)}</span>`;
function toggle(on, act, extra = '') { return `<button class="tg${on ? ' on' : ''}" role="switch" aria-checked="${on}" data-act="${act}"${extra}><span></span></button>`; }

function mainCardHTML(p, opts = {}) {
  const st = opts.st || stats(p), c = p.currency, color = opts.color || S.settings.cardColor;
  const sub = opts.sub || (p.end == null ? 'Current period' : shortRange(p.start, p.end));
  const total = money(st.total, c);
  const size = total.length > 12 ? ' xs' : total.length > 9 ? ' s' : '';
  const tag = opts.act ? `button data-act="${opts.act}" data-id="${p.id}"` : 'div';
  return `<${tag} class="mc k-${color}${opts.small ? ' sm' : ''}"><span class="holo"></span><span class="mc-lo"><b>my</b><br>spending</span><span class="mc-cp">${esc(sub)}</span>
    ${opts.small ? '' : '<span class="chip"></span>'}<span class="mc-tl">Total spent</span><span class="mc-tn${size}">${total}<small>${esc(c)}</small></span>
    ${opts.details ? `<span class="mc-det">Details${ic('right', 14, 2.6)}</span>` : ''}</${opts.act ? 'button' : 'div'}>`;
}
// one expense row; mode 'recent' shows category + date, 'day' shows category only, 'cat' shows a date badge
function itemRow(it, p, mode = 'recent') {
  const c = catById(it.cat);
  const title = it.note ? `<bdi>${esc(it.note)}</bdi>` : esc(c.name);
  const sub = mode === 'day' ? (it.note ? esc(c.name) : '') : mode === 'cat' ? '' : `${esc(c.name)} \u00b7 ${dateShort(it.ts)}`;
  const icon = mode === 'cat'
    ? `<span class="dbg cc" style="${catGrad(c)}"><b>${new Date(it.ts).getDate()}</b><span>${MONTHS[new Date(it.ts).getMonth()].toUpperCase()}</span></span>`
    : catIcon(it.cat, 38, 19);
  const amt = it.oc
    ? `${money(it.oa, it.oc)} ${esc(it.oc)}<small>\u2248 ${money(it.amt, p.currency)} ${esc(p.currency)}</small>`
    : `${money(it.amt, p.currency)}${mode === 'cat' ? `<small>${esc(p.currency)}</small>` : ''}`;
  return `<button class="row" data-act="edit" data-id="${it.id}">${icon}<span class="row-b"><span class="row-t">${title}</span>${sub ? `<span class="row-s">${sub}</span>` : ''}</span><span class="row-a">${amt}</span></button>`;
}
function dayGroups(items, p, row = itemRow) {
  const groups = [];
  let g = null;
  for (const it of sortItems(items)) {
    const k = sod(it.ts);
    if (!g || g.k !== k) { g = { k, items: [], total: 0 }; groups.push(g); }
    g.items.push(it); g.total += it.amt;
  }
  return groups.map(gr => `<div class="day"><div class="day-h"><span>${dayLabel(gr.k)}</span><span>${money(gr.total, p.currency)} ${esc(p.currency)}</span></div>
    <div class="list">${gr.items.map(it => row(it, p, 'day')).join('')}</div></div>`).join('');
}
function catBars(cats, total, code, opts = {}) {
  if (!cats.length) return '';
  const max = cats[0].amt || 1;
  return `<div class="list pad">${cats.map(x => {
    const c = catById(x.id);
    const inner = `${catIcon(x.id, 32, 17, 9)}<span class="cb-m"><span class="cb-t"><span>${esc(c.name)}</span><b>${money(x.amt, code)}</b></span>
      <span class="cb-tr"><i style="width:${Math.max(2, x.amt / max * 100).toFixed(1)}%;background:linear-gradient(90deg,${catLight(c)},${catSolid(c)})"></i></span></span>
      <span class="cb-p">${pctStr(x.amt, total)}</span>`;
    return opts.act ? `<button class="cbr" data-act="${opts.act}" data-cat="${x.id}"${opts.pid ? ` data-pid="${opts.pid}"` : ''}>${inner}</button>` : `<div class="cbr">${inner}</div>`;
  }).join('')}</div>`;
}
function stackBar(cats, total) {
  if (!total) return '';
  return `<div class="stk">${cats.map(x => `<span style="flex:${x.amt};background:${catSolid(catById(x.id))}"></span>`).join('')}</div>`;
}
function legend(cats, code, max = 4) {
  return `<div class="lgd">${cats.slice(0, max).map(x => `<span><i style="background:${catSolid(catById(x.id))}"></i>${esc(catName(x.id))} ${money(x.amt, code, { avg: true })}</span>`).join('')}</div>`;
}
function emptyState(icon, title, text) {
  return `<div class="empty"><div class="empty-ic">${ic(icon, 26, 2.2)}</div><h2>${title}</h2><p>${text}</p></div>`;
}

/* ---------------- sheets ---------------- */
const stack = [];
let lockY = 0;
function openSheet(html, opts = {}) {
  const layer = $('#layer');
  if (!stack.length) { lockY = window.scrollY; document.documentElement.classList.add('locked'); layer.classList.add('on'); }
  hideToast();
  const z = 10 + stack.length * 2;
  const bd = document.createElement('div');
  bd.className = 'backdrop';
  bd.style.zIndex = z;
  if (!opts.full) bd.dataset.act = 'close';
  const el = document.createElement('section');
  el.className = 'sheet' + (opts.full ? ' full' : '') + (opts.tall ? ' tall' : '') + (opts.cls ? ' ' + opts.cls : '');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.style.zIndex = z + 1;
  el.innerHTML = html;
  layer.append(bd, el);
  const entry = Object.assign({ el, bd, alive: true }, opts);
  stack.push(entry);
  // a sheet closed before it finished opening must not slide back in
  requestAnimationFrame(() => requestAnimationFrame(() => { if (entry.alive) { bd.classList.add('shown'); el.classList.add('shown'); } }));
  return entry;
}
const topSheet = () => stack[stack.length - 1];
function closeSheet(entry = topSheet()) {
  if (!entry) return;
  const i = stack.indexOf(entry);
  if (i < 0) return;
  stack.splice(i, 1);
  entry.alive = false;
  entry.el.classList.remove('shown');
  entry.bd.classList.remove('shown');
  setTimeout(() => { entry.el.remove(); entry.bd.remove(); }, 320);
  if (entry.onClose) entry.onClose();
  if (!stack.length) {
    document.documentElement.classList.remove('locked');
    $('#layer').classList.remove('on');
    window.scrollTo(0, lockY);
  }
}
function closeAll() { while (stack.length) closeSheet(); }
const grab = '<span class="grab" aria-hidden="true"></span>';
// iOS-style sheet header: Cancel | title | action
function sheetNav(title, right = '', left = 'Cancel') {
  return `${grab}<div class="snav"><button class="snav-l" data-act="close">${left}</button><h2 class="snav-t">${title}</h2><span class="snav-r">${right}</span></div>`;
}
const head = (title, text) => `${grab}<div class="sh-head"><h2>${title}</h2>${text ? `<p>${text}</p>` : ''}</div>`;
function confirmSheet({ title, text, ok, danger = false, onOk, extra = '', okCls = '' }) {
  return openSheet(`${head(title, text)}${extra}<div class="sh-acts"><button class="btn${danger ? ' red' : ''}${okCls ? ' ' + okCls : ''}" data-act="confirmOk">${esc(ok)}</button><button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'confirm', onOk });
}
function infoSheet(title, text) {
  return openSheet(`${head(title, text)}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`, { kind: 'info' });
}

/* ---------------- toast & undo ---------------- */
let toastTimer = null, toastFn = null;
function toast(msg, opt = {}) {
  const t = $('#toast');
  if (!t) return;
  if (saveBad) {      // nothing may say "Saved" when it wasn't
    msg = `Not saved: the storage on this ${deviceName()} is full or blocked. Open Settings \u203a Backup and sync and ${ghConnected() ? 'tap Sync now' : 'save a backup file'} now.`;
    opt = Object.assign({}, opt, { ms: 12000, end: true });
  }
  toastFn = opt.action || null;
  t.classList.toggle('end', !!opt.end);
  t.innerHTML = `<span>${esc(msg)}</span>${opt.action ? `<button data-act="toastAction">${esc(opt.label || 'Undo')}</button>` : ''}`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, opt.ms || (opt.action ? 6000 : 3200));
}
function hideToast() { const t = $('#toast'); if (t) t.classList.remove('show'); toastFn = null; }
function withUndo(msg, before, end = false) {
  toast(msg, {
    end,
    action: () => {
      S = normalize(JSON.parse(before));
      persist(); closeAll(); render();
      toast('Undone');
    }
  });
}

/* ---------------- Home ---------------- */
const TABS = {};
const PAGES = {};
const TAB_TITLES = { home: 'Home', periods: 'Periods', insights: 'Insights', settings: 'Settings' };
const PAGE_TITLES = { period: 'Details', category: 'Category', cats: 'Categories', compare: 'Compare', results: 'Results', cardColor: 'Card color',
  categories: 'Categories', favorites: 'Favorites', rates: 'Rates', backup: 'Backup', github: 'GitHub', importer: 'Import', preview: 'Preview', help: 'Help', mainCur: 'Currency', book: 'Book', don: 'Donations', themes: 'Theme', ledgerColor: 'Card color', donColor: 'Card color', limColor: 'Card color', limit: 'Card', limits: 'Limits' };

function todayLine(p, st, today) {
  const c = p.currency;
  if (!today) return `<span class="s">Nothing yet today</span>`;
  if (!(st.avg > 0) || st.days < 2) return `<span class="s">${plural(p.items.filter(it => sod(it.ts) === sod(Date.now())).length, 'expense')}</span>`;
  const d = (today - st.avg) / st.avg;
  if (Math.abs(d) < 0.01) return `<span class="s">Same as your average</span>`;
  const pct = Math.round(Math.abs(d) * 100);
  return d < 0 ? `<span class="s g">${ic('dnr', 12, 2.6)}${pct}% below average</span>` : `<span class="s o">${ic('upr', 12, 2.6)}${pct}% above average</span>`;
}
function tilesHTML(p, st) {
  const c = p.currency, today = todaySum(p);
  return `<div class="tiles"><div class="tile"><span class="k">Today</span><span class="v">${money(today, c)} <small>${esc(c)}</small></span>${todayLine(p, st, today)}</div>
    <div class="tile"><span class="k">Average spending</span><span class="v">${money(st.avg, c, { avg: true })} <small>${esc(c)}</small></span><span class="s">per day</span></div></div>`;
}
function backupNudge() {
  const st = S.settings, now = Date.now();
  if (ghConnected() && st.gh.auto && !st.gh.lastError) return '';
  if (now < (st.snoozeUntil || 0) || countItems(S) < 10) return '';
  if (st.lastBackupAt && !(st.changedAt > st.lastBackupAt && now - st.lastBackupAt > 14 * DAY)) return '';
  if (ghConnected() && st.gh.lastAt && now - st.gh.lastAt < 14 * DAY && !st.gh.lastError) return '';
  return `<div class="nudge"><span class="nudge-ic">${ic('shield', 20, 2)}</span><div><b>Back up your expenses</b>
    <p>${st.lastBackupAt ? `Last backup ${ago(st.lastBackupAt)}.` : 'You haven\u2019t made a backup yet.'} Turn on GitHub backup, or save a backup file.</p>
    <div class="nudge-a"><button class="btn sm" data-act="goBackup">Back up</button><button class="btn sm plain" data-act="snooze">Later</button></div></div></div>`;
}
function catStack(p, st) {
  const s = 54, H = 150, n = st.cats.length;
  const cards = st.cats.map((x, i) => {
    const c = catById(x.id);
    const headRow = `<span class="cs-ic">${ic(c.icon, 18, 2.1)}</span><span class="cs-nm">${esc(c.name)}</span><span class="cs-pc">${pctStr(x.amt, st.total)}</span>`;
    let inner;
    if (i === 0) {
      const last = sortItems(p.items.filter(it => it.cat === x.id))[0];
      inner = `<span class="cs-row tp">${headRow}</span>
        <span class="cs-dt"><span><span class="k">Spent this period</span><span class="v">${money(x.amt, p.currency)}<small>${esc(p.currency)}</small></span></span>
        <span class="cs-ls">Last: <bdi>${esc(last.note || c.name)}</bdi><br>${dateShort(last.ts)}</span></span>
        <span class="cs-bar"><i style="width:${Math.max(2, pctOf(x.amt, st.total)).toFixed(1)}%"></i></span>`;
    } else {
      inner = `<span class="cs-row bt">${headRow}<span class="cs-am">${money(x.amt, p.currency)}<small>${esc(p.currency)}</small></span></span>`;
    }
    return `<button class="cs" data-act="openCat" data-pid="${p.id}" data-cat="${x.id}" style="top:${i * s}px;z-index:${100 - i};${catGrad(c)}" aria-label="${esc(c.name)} ${money(x.amt, p.currency)} ${esc(p.currency)}">${inner}</button>`;
  });
  return `<div class="cstack" style="height:${(n - 1) * s + H}px">${cards.join('')}</div>`;
}
// the latest expenses (or donations): today and yesterday each with its total, then older ones
function recentHTML(p, row = itemRow, open = 'openPeriod') {
  const items = sortItems(p.items), t0 = sod(Date.now()), y0 = sod(addDays(t0, -1));
  const td = items.filter(it => sod(it.ts) === t0), yd = items.filter(it => sod(it.ts) === y0);
  const older = items.filter(it => sod(it.ts) < y0).slice(0, isWide() ? 8 : 5);
  const see = `<button class="lnk" data-act="${open}" data-id="${p.id}" data-to="exp">See all</button>`;
  const tot = list => `<span class="dh-t">${money(list.reduce((s, it) => s + it.amt, 0), p.currency)} ${esc(p.currency)}</span>`;
  const grp = (title, list, right, mode) => `<div class="sh dh"><h2>${title}</h2><div class="sh-r">${right}</div></div><div class="list">${list.map(it => row(it, p, mode)).join('')}</div>`;
  let h = '';
  if (td.length) h += grp('Today', td, tot(td), 'day');
  if (yd.length) h += grp('Yesterday', yd, tot(yd), 'day');
  if (older.length) h += grp('Recent', older, see, 'recent');
  else h += `<div class="dh-see">${see}</div>`;
  return h;
}
/* ---- the cards on Home: My Spending, My Ledger, My Donation, My Card Limit ----
 * One is in front (ui.deck). The others are one swipe away, or show as strips behind it (Settings > Cards on Home). */
const DECK = ['spend', 'ledger', 'donate', 'limit'];
const DECK_NAMES = { spend: 'my spending', ledger: 'my ledger', donate: 'my donation', limit: 'my card limit' };
function deckCard(k, p, st) {
  if (k === 'ledger') return ledgerCardHTML({ act: 'ledgerCard' });
  if (k === 'donate') return donCardHTML({ act: 'donCard' });
  if (k === 'limit') return limCardHTML({ act: 'limSum' });
  return mainCardHTML(p, { st, act: 'openPeriod', details: true });
}
// the strip of a card that is behind; n: 1 = right behind the front card, 3 = furthest
function peekHTML(k, p, st, n) {
  let cls, info;
  if (k === 'ledger') { const x = ledgerNet(); cls = ledgerCls(); info = `<span class="pk-r ${x.cls}"><small>${x.label.toLowerCase()}</small>${usdStr(x.net)} USD</span>`; }
  else if (k === 'donate') { const x = donNow(); cls = inkCls(S.settings.donColor); info = `<span class="pk-r"><small>donated</small>${money(x.total, x.code)} ${esc(x.code)}</span>`; }
  else if (k === 'limit') { cls = inkCls(S.settings.limColor); info = `<span class="pk-r">${limPeek()}</span>`; }
  else { const c = S.settings.cardColor; cls = `k-${c}${lightCard(c) ? ' lt-card' : ''}`; info = `<span class="pk-r"><small>total spent</small>${money(st.total, p.currency)} ${esc(p.currency)}</span>`; }
  return `<button class="pk pk${n} ${cls}" data-act="deckTo" data-v="${k}" aria-label="Open ${DECK_NAMES[k]}"><span class="pk-in"><span class="pk-lo"><b>my</b>${DECK_NAMES[k].slice(3)}</span>${info}</span></button>`;
}
function homeCards(p, st) {
  if (S.settings.ledgerOpen === 'swipe') {
    return `<div class="mcw pgw"><div class="deck" id="deck">${DECK.map(k => deckCard(k, p, st)).join('')}</div>
      <div class="deck-dots">${DECK.map(k => `<button data-act="deckTo" data-v="${k}" aria-label="Show ${DECK_NAMES[k]}"${k === ui.deck ? ' class="on" aria-current="true"' : ''}><i></i></button>`).join('')}</div></div>`;
  }
  const behind = DECK.filter(k => k !== ui.deck);
  return `<div class="mcw wst">${behind.map((k, i) => peekHTML(k, p, st, i + 1)).reverse().join('')}${deckCard(ui.deck, p, st)}</div>`;
}
let deckT = null, swapFx = false;
// after each render: scroll the deck to the card in front, and change the page when a swipe ends on another card
function deckAfter() {
  const el = document.getElementById('deck');
  if (el) {
    const step = () => (el.children.length > 1 ? el.children[1].offsetLeft - el.children[0].offsetLeft : el.clientWidth) || 1;
    el.scrollLeft = DECK.indexOf(ui.deck) * step();
    el.addEventListener('scroll', () => {
      clearTimeout(deckT);
      deckT = setTimeout(() => {
        if (!el.isConnected || !el.clientWidth) return;
        const k = DECK[clamp(Math.round(el.scrollLeft / step()), 0, DECK.length - 1)];
        if (k !== ui.deck) { ui.deck = k; swapFx = true; render(); }
      }, 140);
    }, { passive: true });
  }
  if (swapFx) { swapFx = false; playSwap(); }
}
// the move from one card to another (Settings > Cards on Home > Switch animation)
function playSwap() {
  const k = S.settings.swapAnim;
  if (k === 'off' || reduceMotion() || !document.body.animate) return;
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  const front = $('#view .h-card .wst > .mc');
  if (front) {
    const kf = k === 'slide' ? [{ transform: 'translateX(70px)', opacity: 0 }, { transform: 'none', opacity: 1 }]
      : k === 'flip' ? [{ transform: 'perspective(900px) rotateX(72deg)', transformOrigin: '50% 0', opacity: 0 }, { transform: 'perspective(900px) rotateX(0deg)', transformOrigin: '50% 0', opacity: 1 }]
      : k === 'fade' ? [{ opacity: 0 }, { opacity: 1 }]
      : [{ transform: 'translateY(-46px) scale(.93)', opacity: .55 }, { transform: 'none', opacity: 1 }];
    front.animate(kf, { duration: k === 'flip' ? 540 : 440, easing: ease });
    for (const pk of $$('#view .h-card .wst > .pk')) pk.animate(k === 'rise' ? [{ transform: 'translateY(46px) scale(1.04)', opacity: 0 }, { transform: 'none', opacity: 1 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: 420, delay: 90, easing: ease, fill: 'backwards' });
  }
  $$('#view .hgrid > :not(.h-card)').forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: 90 + i * 45, easing: ease, fill: 'backwards' }));
  const h = $('#view header.lt');
  if (h) h.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
}
TABS.home = () => {
  const p = cur(), st = stats(p);
  if (ui.deck === 'ledger') return ledgerHome(p, st);
  if (ui.deck === 'donate') return donHome(p, st);
  if (ui.deck === 'limit') return limHome(p, st);
  let h = largeHeader('My Spending', iconBtn('filter', 'filter', 'Filter by dates') + iconBtn('pdf', 'pdf', 'Export PDF report', ` data-id="${p.id}"`));
  let g = `<div class="h-card">${homeCards(p, st)}</div>`;
  g += `<div class="h-tiles">${tilesHTML(p, st)}</div>`;
  const nudge = backupNudge();
  if (nudge) g += `<div class="h-nudge">${nudge}</div>`;
  if (!st.count) {
    g += `<div class="h-recent">${emptyState('plus', 'No expenses yet', 'Tap the <b>+</b> button to add your first one: type the amount, pick a category, save.')}</div>`;
    return h + `<div class="hgrid">${g}</div>`;
  }
  const hide = S.settings.hideCats;
  g += `<div class="h-cats">${secHead('Categories', `<button class="pill" data-act="toggleCats" aria-pressed="${!hide}">${ic(hide ? 'eye' : 'eyeOff', 15, 2.2)}${hide ? 'Show' : 'Hide'}</button><button class="lnk" data-act="allCats" data-pid="${p.id}">See all</button>`)}${hide ? '' : catStack(p, st)}</div>`;
  g += `<div class="h-recent">${recentHTML(p)}</div>`;
  return h + `<div class="hgrid${hide ? ' nocats' : ''}">${g}</div>`;
};

/* one category inside a period */
PAGES.category = pg => {
  const p = byId(pg.pid), c = S.categories.find(x => x.id === pg.cat);
  if (!p || !c) return null;
  const st = stats(p), items = p.items.filter(it => it.cat === c.id), code = p.currency;
  const amt = items.reduce((s, it) => s + it.amt, 0);
  const avg = items.length ? amt / items.length : 0;
  let h = navBar('', `<button class="nb-i" data-act="editCat" data-cat="${c.id}" aria-label="Edit category">${ic('pencil', 20, 2)}</button>`);
  h += bigTitle(esc(c.name));
  h += `<div class="cs big" style="${catGrad(c)}"><span class="cs-row tp"><span class="cs-ic">${ic(c.icon, 18, 2.1)}</span><span class="cs-nm">${esc(c.name)}</span><span class="cs-pc">${pctStr(amt, st.total)} of total</span></span>
    <span class="cs-dt"><span><span class="k">${p.end == null ? 'Spent this period' : esc(pTitle(p))}</span><span class="v">${money(amt, code)}<small>${esc(code)}</small></span></span>
    <span class="cs-ls">${plural(items.length, 'entry', 'entries')}${items.length ? `<br>Average ${money(avg, code, { avg: true })}` : ''}</span></span>
    <span class="cs-bar"><i style="width:${Math.max(2, pctOf(amt, st.total)).toFixed(1)}%"></i></span></div>`;
  h += secHead('Entries');
  h += items.length ? `<div class="list">${sortItems(items).map(it => itemRow(it, p, 'cat')).join('')}</div>` : `<p class="fn">No ${esc(c.name)} expenses in this period.</p>`;
  return h;
};

/* all categories of a period */
PAGES.cats = pg => {
  const p = byId(pg.pid);
  if (!p) return null;
  const st = stats(p);
  let h = navBar('Categories') + `<p class="sub-t">${esc(pTitle(p))} \u00b7 ${money(st.total, p.currency)} ${esc(p.currency)}</p>`;
  if (!st.count) return h + `<p class="fn">No expenses yet.</p>`;
  h += `${stackBar(st.cats, st.total)}`.replace('class="stk"', 'class="stk wide"');
  h += catBars(st.cats, st.total, p.currency, { act: 'openCat', pid: p.id });
  const unused = S.categories.filter(c => !st.cats.some(x => x.id === c.id));
  if (unused.length) h += footNote(`Nothing spent yet on ${unused.map(c => esc(c.name)).join(', ')}.`);
  return h;
};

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
  if (a.cur === p.currency) sub = `${ic('calendar', 14, 2)}<span>${p.end == null ? 'Adds to this period' : `Adds to \u201c<bdi>${esc(pTitle(p))}</bdi>\u201d`}</span>`;
  else if (a.rate) {
    const base = addBase();
    sub = `<span>\u2248 <b>${money(base || 0, p.currency, { fixed: true })} ${esc(p.currency)}</b> \u00b7 1 ${esc(a.cur)} = ${rateStr(a.rate)}${a.rateKind === 'manual' || a.rateKind === 'custom' ? ' (yours)' : ''}</span><button class="lnk sm" data-act="editRate">${ic('pencil', 12, 2.4)}Edit</button>`;
  } else if (a.rateLoading) sub = `<span>Getting today\u2019s ${esc(a.cur)} rate\u2026</span>`;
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
  const msg = `${a.editId ? 'Updated' : a.don ? 'Donation saved' : 'Saved'} \u00b7 ${a.don ? '' : catName(a.cat) + ' '}${amtDisplay(a.amt)} ${a.cur}${m === 'card' ? ' \u00b7 Iraqi card' : ''}`;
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
  const row = x => `<button class="row cur" data-act="pickCur" data-code="${x.code}" data-q="${esc((x.code + ' ' + x.name).toLowerCase())}"><span class="cb">${x.code}</span><span class="row-b"><span class="row-t">${esc(x.name)}${x.code === mainCur() ? ' <small>\u00b7 main</small>' : ''}</span></span>${x.code === selected ? `<span class="ck">${ic('check', 20, 2.6)}</span>` : ''}</button>`;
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
      ${c.id !== 'other' ? `<button class="btn red mt" data-act="catDelete">${ic('trash', 18, 2)}Delete category</button><p class="fn center">${count ? `Its ${plural(count, 'expense')} will move to Other.` : 'It has no expenses.'}</p>` : '<p class="fn center">\u201cOther\u201d can\u2019t be deleted. You can rename it.</p>'}` : '<p class="fn">You can change it any time in Settings \u203a Categories.</p>'}`, { kind: 'cat', tall: true, cls: 'fit' });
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
  if (clash) { toast(`\u201c${name}\u201d already exists`); return; }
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
  else { refresh(); toast(e.id ? 'Category saved' : `\u201c${name}\u201d added`); }
  if (!e.id && e.from !== 'add') withUndo(`\u201c${name}\u201d added`, before);
}
function deleteCat() {
  const e = catEdit;
  if (!e || !e.id || e.id === 'other') return;
  const c = S.categories.find(x => x.id === e.id);
  confirmSheet({
    title: `Delete \u201c${esc(c.name)}\u201d?`, text: 'Its expenses move to Other. You can undo right after.', ok: 'Delete category', danger: true,
    onOk: () => {
      const before = snapshot();
      for (const p of S.periods) for (const it of p.items) if (it.cat === c.id) it.cat = 'other';
      S.categories = S.categories.filter(x => x.id !== c.id);
      persist(); closeAll(); render();
      withUndo(`\u201c${c.name}\u201d deleted`, before, true);
    }
  });
}

/* ---------------- Periods tab ---------------- */
TABS.periods = () => {
  const p = cur(), st = stats(p), list = savedList();
  let h = largeHeader('Periods', list.length ? `<button class="pill big" data-act="compare">${ic('swap', 17, 2.2)}Compare</button>` : '');
  h += `<div class="mcw">${mainCardHTML(p, { st, small: true, act: 'openPeriod', sub: `Current \u00b7 since ${fDay(p.start)}` })}</div>`;
  if (!list.length) return h + footNote('When you end a period, it\u2019s saved here with its totals and a PDF report, and a new period starts. Then you can compare periods.');
  const multiYear = new Set(list.map(x => yearOf(x.end))).size > 1;
  let lastY = null, open = false;
  h += secHead('Past periods', `<button class="lnk" data-act="yearView">Year view</button>`);
  for (const x of list) {
    const y = yearOf(x.end);
    if (multiYear && y !== lastY) { if (open) h += '</div>'; h += `<p class="gl">${y}</p><div class="list">`; open = true; lastY = y; }
    else if (!open) { h += '<div class="list">'; open = true; }
    const s2 = stats(x);
    h += `<button class="row" data-act="openPeriod" data-id="${x.id}">${setIcon('calendar', 'linear-gradient(180deg,#7A90E8,#3A52B8)', 17)}
      <span class="row-b"><span class="row-t"><bdi>${esc(pTitle(x))}</bdi></span><span class="row-s">${x.name ? `${shortRange(x.start, x.end)} \u00b7 ` : ''}${plural(s2.days, 'day')} \u00b7 ${plural(s2.count, 'expense')}</span></span>
      <span class="row-a">${money(s2.total, x.currency)}<small>${esc(x.currency)}</small></span>${chev()}</button>`;
  }
  h += '</div>' + footNote('Tap a period to see its expenses, export its PDF, or make it active again. Tap Compare to put two periods side by side.');
  return h;
};

/* ---------------- one period (Details) ---------------- */
// any past period can be made the current one again
const canActivate = p => !!p && p.end != null;
PAGES.period = pg => {
  const p = byId(pg.id);
  if (!p) return null;
  const st = stats(p), c = p.currency, isCur = p.end == null;
  let h = navBar(isCur ? 'Details' : '', `<button class="nb-i" data-act="pdf" data-id="${p.id}" aria-label="Export PDF">${ic('pdf', 20, 1.9)}</button>`);
  if (!isCur) h += bigTitle(`<bdi>${esc(pTitle(p))}</bdi>`);
  h += `<div class="mcw">${mainCardHTML(p, { st, small: true, color: isCur ? S.settings.cardColor : 'titanium', sub: isCur ? `Since ${fMDY(p.start)}` : rangeLabel(p.start, p.end) })}</div>`;
  const hi = st.hiDay;
  const cells = [
    ['Start date', fMDY(p.start)], ['Days', `${st.days}${isCur ? '<small>so far</small>' : ''}`], ['Entries', String(st.count)],
    ['Daily average', `${money(st.avg, c, { avg: true })}<small>${esc(c)}</small>`], ['Highest day', hi ? `${fMD(hi.ts)} \u00b7 ${compact(hi.amt, c)}` : '\u2013'],
    ['Currencies', st.currencies.join(' \u00b7 ')]
  ];
  h += `<div class="stats">${cells.map(([k, v]) => `<div><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>`;
  const act = (a, icon, bg, label, sub = '', red = false, extra = '') => `<button class="row set" data-act="${a}" data-id="${p.id}"${extra}>${setIcon(icon, bg)}<span class="row-b"><span class="row-t${red ? ' red' : ''}">${label}</span>${sub ? `<span class="row-s">${sub}</span>` : ''}</span>${chev()}</button>`;
  h += periodTotals(p, st);
  h += groupLabel('Actions') + '<div class="list">';
  if (isCur) h += act('startDate', 'calendar', '#FF9500', 'Change start date', `Now ${fMDY(p.start)}`);
  else h += act('addTo', 'plus', '#34C759', 'Add a missed expense', 'Dated inside this period');
  h += act('pdf', 'pdf', '#007AFF', 'Export PDF report') + act('csvPeriod', 'table', '#34C759', 'Export CSV') + act('rename', 'pencil', '#8E8E93', 'Rename period', p.name ? esc(p.name) : '');
  if (isCur) h += act('end', 'flag', '#FF3B30', 'End this period', 'Save it and start a new one', true);
  if (canActivate(p)) h += act('activate', 'restore', '#5856D6', 'Make this the current period', 'Add expenses to it again. The current one is saved.');
  if (!isCur) h += act('delPeriod', 'trash', '#FF3B30', 'Delete period', '', true);
  h += '</div>';
  if (isCur) h += footNote('Ending keeps everything and starts a new period.');
  if (p.gaps && p.gaps.length) h += footNote(`Not counted in its days (another period was active then): ${p.gaps.map(g => shortRange(g[0], g[1])).join(', ')}.`);
  if (st.count) {
    h += secHead('By category') + catBars(st.cats, st.total, c, { act: 'openCat', pid: p.id });
    h += `<div id="exp">${secHead('All expenses', `<span class="sh-n">${plural(st.count, 'entry', 'entries')}</span>`)}${dayGroups(p.items, p)}</div>`;
  } else h += footNote(isCur ? 'No expenses yet. Tap + to add one.' : 'No expenses in this period.');
  return h;
};

/* ---------------- end / reopen / rename / start date ---------------- */
function openEnd() {
  const p = cur(), st = stats(p), c = p.currency;
  if (!st.count) {
    confirmSheet({
      title: 'Nothing to save yet', text: 'This period has no expenses. Restart it from today instead?', ok: 'Restart from today',
      onOk: () => { p.start = sod(Date.now()); persist(); render(); toast('Period restarted from today'); }
    });
    return;
  }
  const top = st.cats[0];
  openSheet(`${head('End current period?', 'It\u2019s saved in Periods, and a new period starts today.')}
    <div class="stats in-sheet"><div><span class="k">Total spent</span><span class="v">${money(st.total, c)}<small>${esc(c)}</small></span></div>
      <div><span class="k">Daily average</span><span class="v">${money(st.avg, c, { avg: true })}<small>${esc(c)}</small></span></div>
      <div><span class="k">Days</span><span class="v">${st.days}</span></div><div><span class="k">Top category</span><span class="v">${esc(catName(top.id))}</span></div></div>
    <label class="fl">Period name<input id="endName" class="field" type="text" maxlength="60" dir="auto" autocomplete="off" placeholder="${esc(autoName(p))}" value="${esc(p.name || autoName(p))}"></label>
    <p class="fn">Named by its dates. You can type another name.</p>
    <div class="sh-acts"><button class="btn" data-act="endOk">Save and start new period</button>
      <button class="btn plain" data-act="pdf" data-id="${p.id}">${ic('pdf', 18)}Export PDF first</button>
      <button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'end' });
}
function endOk() {
  const p = cur();
  const name = (($('#endName') || {}).value || '').trim().slice(0, 60);
  const before = snapshot(), now = Date.now();
  p.end = now;
  // the dates are not saved as a name, so the name stays right if the period is made active and ended again
  p.name = name && name !== autoName(p) ? name : '';
  S.periods.push({ id: uid(), name: '', start: sod(now), end: null, currency: mainCur(), items: [] });
  persist();
  closeAll();
  ui.tab = 'home'; ui.stack = [];
  render();
  window.scrollTo(0, 0);
  withUndo(`\u201c${pTitle(p)}\u201d saved. New period started.`, before);
}

/* ---------------- compare two periods ---------------- */
function compareDefaults() {
  const list = savedList(), c = cur();
  const all = [c].concat(list).filter(Boolean);
  const done = list;
  if (done.length >= 2) return { a: done[0].id, b: done[1].id };
  if (all.length >= 2) return { a: all[0].id, b: all[1].id };
  return { a: all[0] && all[0].id, b: all[0] && all[0].id };
}
function chgChip(a, b, invert = false) {
  if (!b) return a ? '<span class="chg up">new</span>' : '<span class="chg eq">\u2013</span>';
  const p = Math.round((a - b) / b * 100);
  if (!p) return '<span class="chg eq">0%</span>';
  const up = invert ? p < 0 : p > 0;
  return `<span class="chg ${up ? 'up' : 'dn'}">${p > 0 ? '+' : ''}${p}%</span>`;
}
// width of a chart inside a card: the screen (or the right side on iPad) minus margins
function chartW() {
  const vw = window.innerWidth;
  let w = inSplit ? vw - Math.max(360, vw * 0.4) : vw;
  if (isWide()) w = Math.min(w, 760);
  return Math.max(250, Math.round(w - 64));
}
function runningSvg(A, B, nDays, code) {
  const w = chartW(), h = 128, pad = 6, right = 52;
  const cum = x => {
    const out = []; let acc = 0;
    for (const d of dayListOf(x.p, x.st)) { acc += x.st.dayMap[d] || 0; out.push(acc); }
    return out;
  };
  const a = cum(A), b = cum(B);
  const mx = Math.max(1, a[a.length - 1] || 0, b[b.length - 1] || 0);
  const n = Math.max(a.length, b.length, 2);
  const X = i => pad + i * (w - right - pad) / (n - 1), Y = v => h - 14 - v / mx * (h - 30);
  const path = arr => arr.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const ea = [X(a.length - 1), Y(a[a.length - 1] || 0)], eb = [X(b.length - 1), Y(b[b.length - 1] || 0)];
  const close = Math.abs(ea[1] - eb[1]) < 14;
  return `<svg class="run" viewBox="0 0 ${w} ${h + 10}" width="100%" height="${h + 10}" preserveAspectRatio="none">
    <line x1="${pad}" y1="${h - 14}" x2="${w - right}" y2="${h - 14}" class="axis"/>
    <path d="${path(b)}" class="lb"/><path d="${path(a)}" class="la"/>
    <circle cx="${eb[0].toFixed(1)}" cy="${eb[1].toFixed(1)}" r="4" class="db"/><circle cx="${ea[0].toFixed(1)}" cy="${ea[1].toFixed(1)}" r="4" class="da"/>
    <text x="${(ea[0] + 8).toFixed(1)}" y="${(ea[1] + (close && ea[1] <= eb[1] ? -2 : 4)).toFixed(1)}" class="ta">${compact(a[a.length - 1] || 0, code)}</text>
    <text x="${(eb[0] + 8).toFixed(1)}" y="${(eb[1] + (close && eb[1] < ea[1] ? -2 : 12)).toFixed(1)}" class="tb">${compact(b[b.length - 1] || 0, code)}</text>
    <text x="${pad}" y="${h + 6}" class="tx">Day 1</text><text x="${w - right}" y="${h + 6}" class="tx" text-anchor="end">Day ${n}</text></svg>`;
}
PAGES.compare = pg => {
  const pa = byId(pg.a), pb = byId(pg.b);
  if (!pa || !pb) return null;
  const sameDays = !!pg.same;
  const full = [stats(pa), stats(pb)];
  const lim = sameDays ? Math.min(full[0].days, full[1].days) : 0;
  const A = { p: pa, st: lim ? stats(pa, Date.now(), lim) : full[0] }, B = { p: pb, st: lim ? stats(pb, Date.now(), lim) : full[1] };
  const code = pa.currency, mixed = pa.currency !== pb.currency;
  const nameA = pTitle(pa), nameB = pTitle(pb);
  const sel = (x, side) => `<button class="psel ${side}${side === 'a' ? ' k-' + S.settings.cardColor : ''}" data-act="cmpPick" data-side="${side}">
      <span class="t1"><span><i class="cdot"></i> Period ${side.toUpperCase()}</span>${ic('down', 14, 2.4)}</span>
      <span><b><bdi>${esc(pTitle(x.p))}</bdi></b><small>${x.p.name || x.p.end == null ? `${shortRange(x.p.start, x.p.end == null ? Date.now() : x.p.end)} \u00b7 ` : ''}${plural(stats(x.p).days, 'day')}</small></span></button>`;
  let h = navBar('Compare', `<button class="nb-i" data-act="pdfCompare" aria-label="Export comparison PDF">${ic('share', 20, 2)}</button>`);
  h += `<div class="cmpsel">${sel(A, 'a')}<span class="vs">vs</span>${sel(B, 'b')}</div>`;
  if (mixed) h += `<p class="warn">These periods use different currencies (${esc(pa.currency)} and ${esc(pb.currency)}). Amounts are shown as saved, not converted.</p>`;
  const d = A.st.total - B.st.total;
  const res = !B.st.total && !A.st.total ? '' : d === 0 ? `<div class="res eq">You spent the same in both</div>`
    : `<div class="res ${d > 0 ? 'up' : 'dn'}">${ic(d > 0 ? 'arrowUp' : 'arrowDown', 16, 2.6)}<span>You spent ${money(Math.abs(d), code)} ${esc(code)} ${d > 0 ? 'more' : 'less'} in <bdi>${esc(nameA)}</bdi>${B.st.total ? ` (${d > 0 ? '+' : '\u2212'}${Math.abs(Math.round(d / B.st.total * 100))}%)` : ''}</span></div>`;
  h += `<div class="card"><b class="card-t">Total spent${lim ? ` \u00b7 first ${plural(lim, 'day')}` : ''}</b><div class="two">
      <div><span class="tk"><i class="cdot a"></i><bdi>${esc(nameA)}</bdi></span><span class="tv">${money(A.st.total, pa.currency)}<small>${esc(pa.currency)}</small></span></div>
      <div><span class="tk"><i class="cdot b"></i><bdi>${esc(nameB)}</bdi></span><span class="tv">${money(B.st.total, pb.currency)}<small>${esc(pb.currency)}</small></span></div></div>${res}</div>`;
  const hiA = A.st.hiDay, hiB = B.st.hiDay;
  const rows = [
    ['Daily average', money(A.st.avg, code, { avg: true }), money(B.st.avg, pb.currency, { avg: true }), chgChip(A.st.avg, B.st.avg)],
    ['Entries', String(A.st.count), String(B.st.count), chgChip(A.st.count, B.st.count)],
    ['Days', String(A.st.days), String(B.st.days), '<span class="chg eq">\u2013</span>'],
    ['Highest day', hiA ? `${compact(hiA.amt, code)}<small>${fMD(hiA.ts)}</small>` : '\u2013', hiB ? `${compact(hiB.amt, pb.currency)}<small>${fMD(hiB.ts)}</small>` : '\u2013', hiA && hiB ? chgChip(hiA.amt, hiB.amt) : '']
  ];
  h += `<div class="card ct"><div class="crow h"><span></span><span>A</span><span>B</span><span>Change</span></div>
    ${rows.map(r => `<div class="crow"><span class="m">${r[0]}</span><span class="a">${r[1]}</span><span class="b">${r[2]}</span>${r[3] || '<span></span>'}</div>`).join('')}
    <div class="crow sw"><span class="m">Same number of days</span>${toggle(sameDays, 'cmpSame')}</div></div>`;
  h += footNote('Turn on \u201cSame number of days\u201d when one period is still running, for a fair comparison.');
  h += `<div class="card"><div class="card-h"><b>Running total</b><span>day by day</span></div>${runningSvg(A, B, lim, code)}
    <div class="lgd"><span><i class="cdot a"></i><bdi>${esc(nameA)}</bdi></span><span><i class="cdot b"></i><bdi>${esc(nameB)}</bdi></span></div></div>`;
  const ids = Array.from(new Set(A.st.cats.map(x => x.id).concat(B.st.cats.map(x => x.id))));
  const amtA = id => (A.st.cats.find(x => x.id === id) || { amt: 0 }).amt, amtB = id => (B.st.cats.find(x => x.id === id) || { amt: 0 }).amt;
  ids.sort((x, y) => (amtA(y) - amtA(x)) || (amtB(y) - amtB(x)));
  const mx = Math.max(1, ...ids.map(id => Math.max(amtA(id), amtB(id))));
  h += `<div class="card"><div class="card-h"><b>By category</b><span>highest first</span></div>${ids.map(id => {
    const va = amtA(id), vb = amtB(id);
    return `<div class="ccat"><div class="ccat-t">${catIcon(id, 28, 15, 8)}<b>${esc(catName(id))}</b>${chgChip(va, vb)}</div>
      <div class="br a"><i style="width:${(va / mx * 78).toFixed(1)}%"></i><span>${money(va, code, { avg: true })}</span></div>
      <div class="br b"><i style="width:${(vb / mx * 78).toFixed(1)}%"></i><span>${money(vb, pb.currency, { avg: true })}</span></div></div>`;
  }).join('') || '<p class="fn">No expenses in these periods.</p>'}</div>`;
  return h;
};
function openPeriodPicker(side) {
  const pg = topPage();
  const list = [cur()].concat(savedList()).filter(Boolean);
  const selected = side === 'a' ? pg.a : pg.b;
  openSheet(`${sheetNav(`Period ${side.toUpperCase()}`, '', 'Cancel')}<div class="list">${list.map(p => {
    const st = stats(p);
    return `<button class="row" data-act="cmpSet" data-side="${side}" data-id="${p.id}"><span class="row-b"><span class="row-t"><bdi>${esc(pTitle(p))}</bdi></span><span class="row-s">${shortRange(p.start, p.end == null ? Date.now() : p.end)} \u00b7 ${money(st.total, p.currency)} ${esc(p.currency)}</span></span>${p.id === selected ? `<span class="ck">${ic('check', 20, 2.6)}</span>` : ''}</button>`;
  }).join('')}</div>`, { kind: 'cmpPick', tall: true });
}

/* ---------------- Insights ---------------- */
function barsHTML(vals, labels, opts = {}) {
  const mx = Math.max(1, ...vals);
  const n = vals.length;
  return `<div class="bars${n > 16 ? ' thin' : ''}">${vals.map((v, i) => {
    const hgt = v ? Math.max(3, v / mx * (opts.h || 104)) : 2;
    const on = opts.on === i ? ' on' : '';
    const lab = labels[i] == null ? '' : labels[i];
    const inner = `<i style="height:${hgt.toFixed(1)}px"${v ? '' : ' class="z"'}></i><em>${lab}</em>`;
    return opts.act ? `<button class="b${on}" data-act="${opts.act}" data-i="${i}" aria-label="${esc(opts.aria ? opts.aria(i) : lab)}">${inner}</button>` : `<span class="b${on}">${inner}</span>`;
  }).join('')}${opts.avg ? `<span class="avg" style="bottom:${(opts.avg / mx * (opts.h || 104) + 20).toFixed(1)}px"><span>avg ${opts.avgLabel}</span></span>` : ''}</div>`;
}
function curSeg(list, code) {
  if (list.length < 2) return '';
  return `<div class="seg mt">${list.map(c => `<button data-act="icur" data-c="${c}" aria-pressed="${c === code}">${c}</button>`).join('')}</div>`;
}
TABS.insights = () => {
  const mode = ui.insights;
  let h = largeHeader('Insights');
  h += `<div class="seg">${[['period', 'Period'], ['month', 'Month'], ['year', 'Year']].map(([k, l]) => `<button data-act="imode" data-m="${k}" aria-pressed="${mode === k}">${l}</button>`).join('')}</div>`;
  if (mode === 'period') return h + insightsPeriod();
  if (mode === 'month') return h + insightsMonth();
  return h + insightsYear();
};
function insightsYear() {
  const years = yearsAvailable();
  let y = ui.iy || thisYear();
  if (!years.includes(y)) y = thisYear();
  const curs = currenciesIn(new Date(y, 0, 1).getTime(), new Date(y + 1, 0, 1).getTime() - 1);
  const code = ui.icur && curs.includes(ui.icur) ? ui.icur : (curs.includes(mainCur()) ? mainCur() : (curs[0] || mainCur()));
  const ys = yearStats(y, code);
  const i = years.indexOf(y);
  let h = `<div class="pager"><button class="pg-b" data-act="iyear" data-y="${years[i - 1] || ''}" ${i > 0 ? '' : 'disabled'} aria-label="Previous year">${ic('left', 22, 2.2)}</button><b>${y}</b>
    <button class="pg-b" data-act="iyear" data-y="${years[i + 1] || ''}" ${i < years.length - 1 ? '' : 'disabled'} aria-label="Next year">${ic('right', 22, 2.2)}</button></div>`;
  h += curSeg(curs, code);
  if (!ys.count) return h + emptyState('chart', 'Nothing here yet', `Your ${y} total, months and top categories show up here once you log expenses.`);
  h += `<div class="card"><div class="card-h"><b>${y}</b><span>${y === thisYear() ? 'Jan 1 \u2013 today' : 'Jan 1 \u2013 Dec 31'}</span></div>
    <div class="big">${money(ys.total, code)}<small>${esc(code)}</small></div><p class="card-s">Monthly average ${money(ys.monthAvg, code, { avg: true })} ${esc(code)}</p>
    ${barsHTML(ys.months, MONTHS.map(m => m[0]), { on: y === thisYear() ? ys.nowM : -1, act: 'imonth', aria: mi => `${MONTHS_LONG[mi]} ${money(ys.months[mi], code)} ${code}` })}</div>`;
  h += `<div class="stats">${ys.hiM >= 0 ? `<div><span class="k">Biggest month</span><span class="v">${MONTHS_LONG[ys.hiM]} \u00b7 ${compact(ys.months[ys.hiM], code)}</span></div>` : ''}
    ${ys.loM >= 0 ? `<div><span class="k">Lowest month</span><span class="v">${MONTHS_LONG[ys.loM]} \u00b7 ${compact(ys.months[ys.loM], code)}</span></div>` : ''}
    <div><span class="k">Daily average</span><span class="v">${money(ys.avg, code, { avg: true })}<small>${esc(code)}</small></span></div>
    <div><span class="k">Entries</span><span class="v">${ys.count.toLocaleString('en-US')}</span></div></div>`;
  return `<div class="igrid"><div class="i-a">${h}</div><div class="i-b">${secHead(`Top categories in ${y}`) + catBars(ys.cats, ys.total, code)}
    <button class="btn lt mt" data-act="pdfYear" data-y="${y}" data-c="${code}">${ic('pdf', 18, 2)}Export ${y} PDF report</button></div></div>`;
}
function insightsMonth() {
  const now = new Date();
  let y = ui.iy || now.getFullYear(), m = ui.im == null ? now.getMonth() : ui.im;
  const a = new Date(y, m, 1).getTime(), b = new Date(y, m + 1, 0).getTime();
  const curs = currenciesIn(a, b);
  const code = ui.icur && curs.includes(ui.icur) ? ui.icur : (curs.includes(mainCur()) ? mainCur() : (curs[0] || mainCur()));
  const ms = monthStats(y, m, code);
  const prev = monthStats(m ? y : y - 1, m ? m - 1 : 11, code);
  const isNow = y === now.getFullYear() && m === now.getMonth();
  const future = a > Date.now();
  let h = `<div class="pager"><button class="pg-b" data-act="imonthStep" data-d="-1" aria-label="Previous month">${ic('left', 22, 2.2)}</button><b>${MONTHS_LONG[m]} ${y}</b>
    <button class="pg-b" data-act="imonthStep" data-d="1" ${isNow || future ? 'disabled' : ''} aria-label="Next month">${ic('right', 22, 2.2)}</button></div>`;
  h += curSeg(curs, code);
  if (!ms.count) return h + emptyState('chart', 'No expenses this month', 'Pick another month with the arrows.');
  const days = [];
  for (let d = 1; d <= ms.daysInMonth; d++) days.push(ms.dayMap[new Date(y, m, d).setHours(0, 0, 0, 0)] || 0);
  const labels = days.map((v, i) => ((i + 1) % 5 === 0 || i === 0 ? String(i + 1) : ''));
  let vs = '';
  if (prev.total) {
    const d = (ms.avg - prev.avg) / prev.avg;
    vs = `<p class="card-s">${Math.abs(d) < 0.01 ? 'Same daily average as' : `Daily average ${Math.round(Math.abs(d) * 100)}% ${d > 0 ? 'higher' : 'lower'} than`} ${MONTHS_LONG[m ? m - 1 : 11]}</p>`;
  }
  h += `<div class="card"><div class="card-h"><b>${MONTHS_LONG[m]}</b><span>${isNow ? `${MONTHS[m]} 1 \u2013 today` : `${plural(ms.days, 'day')}`}</span></div>
    <div class="big">${money(ms.total, code)}<small>${esc(code)}</small></div><p class="card-s">Daily average ${money(ms.avg, code, { avg: true })} ${esc(code)}</p>${vs}
    ${barsHTML(days, labels, { on: isNow ? now.getDate() - 1 : -1, avg: ms.avg, avgLabel: money(ms.avg, code, { avg: true }) })}</div>`;
  return `<div class="igrid"><div class="i-a">${h}</div><div class="i-b">${secHead('Top categories') + catBars(ms.cats, ms.total, code)}
    <button class="btn lt mt" data-act="pdfRange" data-from="${a}" data-to="${Math.min(b, Date.now())}">${ic('pdf', 18, 2)}Export ${MONTHS_LONG[m]} PDF</button></div></div>`;
}
function insightsPeriod() {
  const p = cur(), st = stats(p), c = p.currency;
  const prev = savedList()[0];
  let h = '';
  if (!st.count) return emptyState('chart', 'Nothing here yet', 'Add expenses to see this period\u2019s charts.');
  const list = dayListOf(p, st);
  const days = list.map(d => st.dayMap[d] || 0);
  const labels = list.map((d, i) => (list.length <= 14 || i % Math.ceil(list.length / 7) === 0 ? String(new Date(d).getDate()) : ''));
  let vs = '';
  if (prev && prev.currency === c) {
    const ps = stats(prev);
    if (ps.avg > 0) {
      const d = (st.avg - ps.avg) / ps.avg;
      vs = `<p class="card-s">${Math.abs(d) < 0.01 ? 'Same daily average as' : `Daily average ${Math.round(Math.abs(d) * 100)}% ${d > 0 ? 'higher' : 'lower'} than`} \u201c<bdi>${esc(pTitle(prev))}</bdi>\u201d</p>`;
    }
  }
  h += `<div class="card"><div class="card-h"><b>${esc(pTitle(p))}</b><span>${shortRange(p.start, Date.now())}</span></div>
    <div class="big">${money(st.total, c)}<small>${esc(c)}</small></div><p class="card-s">Daily average ${money(st.avg, c, { avg: true })} ${esc(c)} \u00b7 ${plural(st.days, 'day')}</p>${vs}
    ${barsHTML(days.length > 62 ? days.slice(-62) : days, days.length > 62 ? labels.slice(-62) : labels, { on: days.length - 1 > 61 ? 61 : days.length - 1, avg: st.avg, avgLabel: money(st.avg, c, { avg: true }) })}</div>`;
  return `<div class="igrid"><div class="i-a">${h}</div><div class="i-b">${secHead('By category') + catBars(st.cats, st.total, c, { act: 'openCat', pid: p.id })}
    ${prev ? `<button class="btn lt mt" data-act="compare">${ic('swap', 18, 2)}Compare periods</button>` : ''}</div></div>`;
}

/* ---------------- filter by dates ---------------- */
let filt = null;
function presetRange(k) {
  const t = sod(Date.now()), d = new Date(t);
  if (k === '7') return [addDays(t, -6), t];
  if (k === 'month') return [new Date(d.getFullYear(), d.getMonth(), 1).getTime(), t];
  if (k === '30') return [addDays(t, -29), t];
  if (k === '3m') { const a = new Date(t); a.setMonth(a.getMonth() - 3); return [addDays(a.getTime(), 1), t]; }
  if (k === 'year') return [new Date(d.getFullYear(), 0, 1).getTime(), t];
  return null;
}
const PRESETS = [['7', 'Last 7 days'], ['month', 'This month'], ['30', 'Last 30 days'], ['3m', 'Last 3 months'], ['year', 'This year'], ['custom', 'Custom']];
function openFilter(prev) {
  const t = sod(Date.now());
  filt = prev ? Object.assign({}, prev) : { preset: 'month', from: presetRange('month')[0], to: t, cats: [] };
  openSheet(`${sheetNav('Filter', `<button class="snav-a" data-act="filtReset">Reset</button>`)}<div id="filtBody"></div>
    <button class="btn mt" data-act="filtGo">Show results</button>`, { kind: 'filter', tall: true, cls: 'fit' });
  drawFilter();
}
function drawFilter() {
  const f = filt, box = $('#filtBody');
  if (!f || !box) return;
  const { main, rest, use } = catLists(), cats = main.concat(rest).filter(c => use.ever.has(c.id) || !c.hidden);
  box.innerHTML = `<p class="gl">Time frame</p><div class="chips">${PRESETS.map(([k, l]) => `<button class="chp" data-act="filtPreset" data-k="${k}" aria-pressed="${f.preset === k}">${l}</button>`).join('')}</div>
    <p class="gl">${f.preset === 'custom' ? 'Custom dates' : 'Dates'}</p><div class="list">
      <label class="row set"><span class="row-b"><span class="row-t">From</span></span><input id="fFrom" class="date-in" type="date" max="${dateKey(Date.now())}" value="${dateKey(f.from)}"></label>
      <label class="row set"><span class="row-b"><span class="row-t">To</span></span><input id="fTo" class="date-in" type="date" max="${dateKey(Date.now())}" value="${dateKey(f.to)}"></label></div>
    <p class="gl gl-r"><span>Categories</span><button class="lnk sm" data-act="filtAll">${f.cats.length ? 'Select all' : 'All selected'}</button></p>
    <div class="chips">${cats.map(c => `<button class="chp" data-act="filtCat" data-cat="${c.id}" aria-pressed="${f.cats.includes(c.id)}"><i style="background:${catSolid(c)}"></i>${esc(c.name)}</button>`).join('')}</div>
    <p class="fn">${f.cats.length ? `Showing ${plural(f.cats.length, 'category', 'categories')}.` : 'All categories are included. Tap some to show only those.'}</p>`;
}
PAGES.results = pg => {
  const code = pg.code || mainCur();
  const r = rangeData(pg.from, pg.to, pg.cats, code);
  let h = navBar(shortRange(pg.from, pg.to), `<button class="nb-i" data-act="pdfResults" aria-label="Export PDF">${ic('share', 20, 2)}</button>`);
  const catTxt = pg.cats && pg.cats.length ? (pg.cats.length === 1 ? catName(pg.cats[0]) : plural(pg.cats.length, 'category', 'categories')) : 'All categories';
  h += `<div class="card"><div class="card-h"><b>Total spent</b><span>${plural(r.days, 'day')}</span></div><div class="big">${money(r.total, code)}<small>${esc(code)}</small></div>
    <p class="card-s">Daily average ${money(r.avg, code, { avg: true })} ${esc(code)} \u00b7 ${esc(catTxt)}</p>${stackBar(r.cats, r.total)}${legend(r.cats, code)}</div>`;
  if (r.other) h += footNote(`${plural(r.other, 'expense')} in other currencies ${r.other === 1 ? 'isn\u2019t' : 'aren\u2019t'} included.`);
  h += `<div class="actrow"><button class="btn lt" data-act="pdfResults">${ic('pdf', 18, 2)}Export PDF for these dates</button><button class="btn lt" data-act="filterAgain">${ic('filter', 17, 2)}Change</button></div>`;
  if (!r.count) return h + footNote('No expenses match.');
  if (r.cats.length > 1) h += secHead('By category') + catBars(r.cats, r.total, code);
  h += secHead('Entries', `<span class="sh-n">${plural(r.count, 'entry', 'entries')}</span>`);
  const groups = [];
  let g = null;
  for (const row of r.rows) {
    const k = sod(row.it.ts);
    if (!g || g.k !== k) { g = { k, rows: [], total: 0 }; groups.push(g); }
    g.rows.push(row); g.total += row.it.amt;
  }
  h += groups.slice(0, 120).map(gr => `<div class="day"><div class="day-h"><span>${dayLabel(gr.k)}</span><span>${money(gr.total, code)} ${esc(code)}</span></div>
    <div class="list">${gr.rows.map(x => itemRow(x.it, x.p, 'day')).join('')}</div></div>`).join('');
  if (groups.length > 120) h += footNote('Showing the latest 120 days. The PDF has everything.');
  return h;
};

/* ---------------- Settings ---------------- */
TABS.settings = () => {
  const st = S.settings;
  const r = (act, icon, bg, label, val = '', extra = '') => `<button class="row set" data-act="${act}">${setIcon(icon, bg)}<span class="row-b"><span class="row-t">${label}</span></span>${extra}${val ? `<span class="row-v">${val}</span>` : ''}${chev()}</button>`;
  const cc = CARD_COLORS.find(c => c[0] === st.cardColor) || CARD_COLORS[0];
  const gh = ghConnected() ? (st.gh.lastError ? '<span class="warn-dot"></span>Check' : st.gh.auto ? 'On' : 'Manual') : 'Off';
  const lastB = Math.max(st.lastBackupAt || 0, st.gh.lastAt || 0);
  return largeHeader('Settings') +
    brandLabel('spending') + `<div class="list">
      ${r('themes', 'sliders', 'linear-gradient(160deg,#D9FF5A,#86D21F)', 'Theme', esc(nameOf(LOOKS, st.look)))}
      ${r('cardColor', 'palette', '#007AFF', 'Card color', esc(cc[1]), `<span class="swatch k-${cc[0]}"></span>`)}
      <div class="row set">${setIcon('moon', '#5856D6')}<span class="row-b"><span class="row-t">Appearance</span></span></div>
      <div class="seg in-list">${[['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button data-act="appear" data-v="${k}" aria-pressed="${st.appearance === k}">${l}</button>`).join('')}</div>
      ${r('splashPick', 'sparkles', '#AF52DE', 'Opening animation', introLabel())}</div>` +
    brandLabel('ledger') + `<div class="list">
      ${r('ledgerLookPick', 'book', '#FF9500', 'Books look', esc((LEDGER_LOOKS.find(l => l[0] === st.ledgerLook) || LEDGER_LOOKS[0])[1]))}
      ${r('personCardPick', 'card', '#FF2D55', 'Person card', esc(nameOf(PERSON_CARDS, st.personCard)))}
      ${r('ledgerColor', 'palette', '#3A3A3C', 'Ledger card color', esc(nameOf(LEDGER_COLORS, st.ledgerColor)), `<span class="swatch ${st.ledgerColor === 'black' ? 'k-ink' : 'k-' + st.ledgerColor}"></span>`)}
      ${r('iqdInfo', 'globe', '#0A84FF', 'Dinar rate', iqdRate() ? `${iqdKind()} \u00b7 ${rateFmt(iqdRate())}` : 'Not loaded')}</div>` +
    brandLabel('donation') + `<div class="list">
      ${r('donColor', 'palette', '#1B9A45', 'Donation card color', esc(nameOf(LEDGER_COLORS, st.donColor)), `<span class="swatch ${st.donColor === 'black' ? 'k-ink' : 'k-' + st.donColor}"></span>`)}</div>` +
    brandLabel('card limit') + `<div class="list">
      ${r('limits', 'timer', '#2C44B0', 'Bank limits', `${plural(S.lim.cards.length, 'card')}`)}
      ${r('limColor', 'palette', '#5B7BEA', 'Card limit color', esc(nameOf(LEDGER_COLORS, st.limColor)), `<span class="swatch ${st.limColor === 'black' ? 'k-ink' : 'k-' + st.limColor}"></span>`)}</div>` +
    groupLabel('Cards on Home') + `<div class="list">
      <div class="row set">${setIcon('swap', 'linear-gradient(160deg,#2A3517,#0B1005)')}<span class="row-b"><span class="row-t">Move between cards</span><span class="row-s">Spending, Ledger, Donation, Card Limit</span></span></div>
      <div class="seg in-list">${[['behind', 'Cards behind'], ['swipe', 'Swipe']].map(([k, l]) => `<button data-act="ledgerOpen" data-v="${k}" aria-pressed="${st.ledgerOpen === k}">${l}</button>`).join('')}</div>
      ${r('swapAnimPick', 'sparkles', '#AF52DE', 'Switch animation', esc(nameOf(SWAP_ANIMS, st.swapAnim)))}</div>` +
    groupLabel('Money') + `<div class="list">
      ${r('categories', 'tagI', '#FF9500', 'Categories', String(S.categories.length))}
      ${r('mainCur', 'coins', '#34C759', 'Main currency', esc(st.mainCurrency))}
      ${r('favorites', 'star', '#FFCC00', 'Favorites', esc(st.favorites.slice(0, 3).join(', ') + (st.favorites.length > 3 ? '\u2026' : '')))}
      ${r('rates', 'swap', '#30B0C7', 'Exchange rates', st.rateAuto ? 'Automatic' : 'Manual')}</div>` +
    groupLabel('Your data') + `<div class="list">
      ${r('goBackup', 'shield', '#007AFF', 'Backup and sync', lastB ? dateShort(lastB) : 'Never')}
      ${r('github', 'github', 'linear-gradient(180deg,#4A515C,#24292F)', 'GitHub sync', gh)}
      ${r('importer', 'importI', '#5856D6', 'Import from another app')}
      ${r('csv', 'table', '#34C759', 'Export CSV')}</div>` +
    groupLabel('About') + `<div class="list">
      ${r('checkUpdate', 'refresh', '#007AFF', 'Check for updates')}
      <div class="row set">${setIcon('info', '#8E8E93')}<span class="row-b"><span class="row-t">Version</span></span><span class="row-v">${VERSION}</span></div>
      ${r('help', 'help', '#FF2D55', 'Help')}</div>` +
    `<button class="btn red mt2" data-act="erase">${ic('trash', 18, 2)}Erase all data</button>`;
};

PAGES.cardColor = () => {
  const st = S.settings, p = cur();
  return navBar('') + bigTitle('Card color') + `<div class="mcw">${mainCardHTML(p, { small: true })}</div>
    <div class="ccg">${CARD_COLORS.map(([k, n]) => `<button class="ccc" data-act="setCard" data-c="${k}" aria-pressed="${st.cardColor === k}"><span class="mini k-${k}"><span class="holo"></span><span class="mini-lo">my<br>spending</span><span class="chip"></span></span>
      <span class="ccn"><span>${n}</span>${st.cardColor === k ? `<span class="ck">${ic('check', 17, 2.8)}</span>` : ''}</span></button>`).join('')}</div>` +
    footNote('Changes the card on Home, in Details and in the PDF report. You can change it any time.');
};

/* categories: sorted by use, or in the own order (drag to reorder) */
PAGES.categories = () => {
  const mine = S.settings.catSort === 'mine', { main, rest, use } = catLists(), times = {};
  for (const p of S.periods) for (const it of p.items) times[it.cat] = (times[it.cat] || 0) + 1;
  const sub = c => {
    const n = mine ? times[c.id] : use.n.get(c.id);
    return (n ? `Used ${plural(n, 'time')}${mine ? '' : ' in 2 months'}` : !times[c.id] ? 'Not used yet' : 'Not used for 2 months') + (c.hidden ? ' \u00b7 kept under More' : '');
  };
  const row = c => `<div class="row cat-row${mine && c.hidden ? ' dim' : ''}" data-id="${c.id}">
      <button class="row-main" data-act="editCat" data-cat="${c.id}">${catIcon(c.id, 34, 18, 10)}<span class="row-b"><span class="row-t">${esc(c.name)}</span><span class="row-s">${sub(c)}</span></span>${mine ? '' : chev()}</button>
      ${mine ? `<span class="drag" data-drag="1" aria-label="Drag to reorder">${ic('grip', 22, 2.4)}</span>` : ''}</div>`;
  return navBar('', `<button class="nb-i" data-act="newCat" aria-label="New category">${ic('plus', 24, 2.4)}</button>`) + bigTitle('Categories') +
    `<div class="seg">${[['use', 'Most used first'], ['mine', 'My order']].map(([k, l]) => `<button data-act="catSort" data-v="${k}" aria-pressed="${mine === (k === 'mine')}">${l}</button>`).join('')}</div>
    <p class="sub-t cat-t">${mine ? `Hold ${ic('grip', 14, 2.6)} and drag to reorder. Tap a category to change it.` : 'What you use most comes first when you add an expense. What you haven\u2019t used for 2 months waits under More, and comes back when you use it.'}</p>` +
    (mine ? `<div class="list" id="catList">${S.categories.map(row).join('')}</div>` + footNote('A category you keep under More stays out of the first list. Its old expenses stay as they are.')
      : `${groupLabel('In this order')}<div class="list">${main.map(row).join('')}</div>${rest.length ? `${groupLabel('Under More')}<div class="list">${rest.map(row).join('')}</div>` : ''}`);
};
let drag = null;
function dragStart(e) {
  const h = e.target.closest('[data-drag]');
  if (!h) return;
  const row = h.closest('.cat-row'), list = $('#catList');
  if (!row || !list) return;
  e.preventDefault();
  const rows = $$('.cat-row', list);
  const rect = row.getBoundingClientRect();
  drag = { row, list, startY: e.clientY, h: rect.height, from: rows.indexOf(row), to: rows.indexOf(row), rows, pid: e.pointerId };
  row.classList.add('lift');
  try { h.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
}
function dragMove(e) {
  if (!drag || e.pointerId !== drag.pid) return;
  e.preventDefault();
  const dy = e.clientY - drag.startY;
  drag.row.style.transform = `translateY(${dy}px)`;
  const to = clamp(drag.from + Math.round(dy / drag.h), 0, drag.rows.length - 1);
  if (to !== drag.to) {
    drag.to = to;
    drag.rows.forEach((r, i) => {
      if (r === drag.row) return;
      let shift = 0;
      if (drag.from < to && i > drag.from && i <= to) shift = -drag.h;
      if (drag.from > to && i < drag.from && i >= to) shift = drag.h;
      r.style.transform = shift ? `translateY(${shift}px)` : '';
    });
  }
}
function dragEnd(e) {
  if (!drag || (e && e.pointerId !== drag.pid)) return;
  const d = drag;
  drag = null;
  d.rows.forEach(r => { r.style.transform = ''; r.classList.remove('lift'); });
  if (d.to !== d.from) {
    const [c] = S.categories.splice(d.from, 1);
    S.categories.splice(d.to, 0, c);
    persist();
  }
  refresh();
}

PAGES.favorites = () => {
  const favs = S.settings.favorites;
  return navBar('') + bigTitle('Favorites') + `<p class="sub-t">These currencies show first when you pick a currency.</p>
    <div class="list">${favs.map((c, i) => `<div class="row set"><span class="cb">${c}</span><span class="row-b"><span class="row-t">${esc(curName(c))}${c === mainCur() ? ' <small>\u00b7 main</small>' : ''}</span></span>
      ${i > 0 ? `<button class="nb-i" data-act="favUp" data-c="${c}" aria-label="Move up">${ic('up', 18, 2.4)}</button>` : ''}
      ${c !== mainCur() ? `<button class="nb-i red" data-act="favDel" data-c="${c}" aria-label="Remove">${ic('minus', 18, 2.6)}</button>` : ''}</div>`).join('')}
    <button class="row set" data-act="favAdd">${setIcon('plus', '#34C759')}<span class="row-b"><span class="row-t">Add a currency</span></span>${chev()}</button></div>`;
};
PAGES.rates = () => {
  const st = S.settings, t = st.rates, m = mainCur();
  const list = Array.from(new Set(st.favorites.concat(st.recentCur))).filter(c => c !== m);
  const row = c => {
    const r = getRate(c, m);
    const manual = r && r.kind === 'manual';
    return `<button class="row set" data-act="rateRow" data-c="${c}"><span class="cb">${c}</span><span class="row-b"><span class="row-t">1 ${c} = ${r ? rateStr(r.rate) : '\u2013'} ${m}</span>
      <span class="row-s">${manual ? 'Your rate \u00b7 tap to change or reset' : r ? (r.via ? autoText(r) : 'Online rate') : 'No rate yet'}</span></span>${chev()}</button>`;
  };
  return navBar('') + bigTitle('Exchange rates') +
    `<div class="list"><div class="row set"><span class="row-b"><span class="row-t">Get rates online</span><span class="row-s">Updated daily. Free, no account needed.</span></span>${toggle(st.rateAuto, 'rateAutoT')}</div>
    <button class="row set" data-act="ratesNow">${setIcon('refresh', '#30B0C7')}<span class="row-b"><span class="row-t">Update now</span><span class="row-s">${t ? `Last updated ${whenText(t.at)}${t.date ? ` \u00b7 rates of ${esc(t.date)}` : ''}` : 'Not downloaded yet'}</span></span></button></div>` +
    groupLabel(`Against ${m}`) + `<div class="list">${list.length ? list.map(row).join('') : '<div class="row set"><span class="row-b"><span class="row-s">Add favorite currencies to see their rates here.</span></span></div>'}</div>` +
    iqdRatesHTML() +
    footNote('When you add an expense in another currency, it\u2019s converted to the period\u2019s currency with the latest rate. You can change the rate for any single expense. Sources: currency-api (fawazahmed0) and ExchangeRate-API.');
};
PAGES.help = () => navBar('') + bigTitle('Help') + `<div class="faq">
  <details open><summary>Where is my data?</summary><p>On this ${deviceName()}, inside the My Spending app on your Home Screen. If you connect GitHub, it\u2019s also saved in your own private GitHub repository after every change.</p></details>
  <details><summary>Is it private?</summary><p>There is no My Spending server and no tracking. The app contacts only GitHub (your private repository), and the sites that give exchange rates. Those see that someone opened this app, like any website you visit, but nothing about your money. Your GitHub token stays on this ${deviceName()}: it\u2019s never in backup files, exports or the synced data. Turn on two-factor sign-in for your GitHub account, and give the token access to the backup repository only.</p></details>
  <details><summary>My Ledger and My Donation</summary><p>On Home, swipe the card (or tap a card behind it) to move between My Spending, My Ledger, My Donation and My Card Limit. In My Donation you start a period and add what you give, in any currency. The total shows in ${esc(mainCur())} with its value in USD and IQD. End the period from Details: it\u2019s saved, and a new one starts.</p></details>
  <details><summary>My Card Limit</summary><p>For bank cards that can withdraw only so often. Add a card with a name, open it when you withdraw and tap \u201cI withdrew\u201d. The app counts that card\u2019s withdrawals against your bank\u2019s limits (Settings \u203a Bank limits), shows what is left this month, and counts down to when it can withdraw again. The dinars are an estimate until you write the number from your bank\u2019s message, and the bank has the last word: its own count can differ. The app can\u2019t send a notification when the time is up: open it to see the countdown.</p></details>
  <details><summary>More than one iPhone or iPad</summary><p>Connect GitHub on each one (Settings \u203a GitHub sync) with the same repository and the same token, and keep the same version of the app on all of them. They then show the same expenses: a change is sent about 2 seconds after you make it, and the others get it when the app opens, and every 15 seconds while it\u2019s open.</p></details>
  <details><summary>Important: removing the app</summary><p>If you remove My Spending from the Home Screen, its data on that device is deleted too. Your GitHub copy, your other device and your backup files stay safe. To get everything back: add the app again, tap \u201cRestore from GitHub\u201d and paste your token.</p></details>
  <details><summary>How do I restore my data?</summary><p>Settings \u203a Backup and sync \u203a Restore from a file, or connect GitHub and get your expenses from there. Only open backup files that you saved yourself.</p></details>
  <details><summary>Other currencies</summary><p>Tap the currency next to the amount when you add an expense. It\u2019s converted to your period\u2019s currency with the latest online rate, and you can type your own rate.</p></details>
  <details><summary>Periods</summary><p>A period runs until you end it (for example a month, or a trip). End it from Home \u203a Details: it\u2019s named by its dates unless you type a name. Past periods are in the Periods tab, where you can compare two of them, or open one and tap \u201cMake this the current period\u201d to add expenses to it again (the current one is saved).</p></details>
  <details><summary>Updates</summary><p>Settings \u203a Check for updates. It shows what is new and asks before it updates. Your data stays where it is.</p></details></div>`;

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
// what leaves this device (backup file, GitHub): your data, without this device's GitHub connection. The token is never part of the data.
const forExport = st => Object.assign({}, st, { settings: Object.assign({}, st.settings, { gh: undefined }) });
const backupPayload = () => ({ app: 'My Spending', format: 3, version: VERSION, exportedAt: new Date().toISOString(), data: forExport(S) });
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
  if (!data.periods.length) { infoSheet('This backup is empty', 'It doesn\u2019t contain any periods or expenses.'); return; }
  const first = data.periods[0].start, curN = countAll(S), more = [];
  if (countDebts(data)) more.push(plural(countDebts(data), 'Ledger entry', 'Ledger entries'));
  if (countGifts(data)) more.push(plural(countGifts(data), 'donation'));
  if (data.lim.cards.length) more.push(`${plural(data.lim.cards.length, 'bank card')} with ${plural(countOuts(data), 'withdrawal')}`);
  const c = data.periods.find(p => p.end == null) || data.periods[data.periods.length - 1];
  openSheet(`${head(source === 'gh' ? `Replace this ${deviceName()}\u2019s data with GitHub\u2019s?` : 'Restore this backup?')}
    <div class="stats in-sheet"><div><span class="k">Expenses</span><span class="v">${n.toLocaleString('en-US')}</span></div>
      <div><span class="k">Periods</span><span class="v">${data.periods.length}</span></div>
      <div><span class="k">Since</span><span class="v">${fMDY(first)}</span></div>
      <div><span class="k">Currency</span><span class="v">${esc(c.currency)}</span></div></div>
    ${more.length ? `<p class="fn center">Also in it: ${more.join(' and ')}.</p>` : ''}
    ${curN ? `<p class="warn">This replaces everything now in the app (${plural(countItems(S), 'expense')})${ghConnected() && source !== 'gh' ? ', on every device synced with GitHub' : ''}. You can undo right after.</p>` : ''}
    <div class="sh-acts"><button class="btn${curN ? ' red' : ''}" data-act="restoreOk">${curN ? 'Replace my data' : 'Restore'}</button><button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'restore', data, source });
}
const MAX_FILE = 40 * 1024 * 1024;   // no real backup or export is this big; reading one could freeze the phone
async function readRestore(file) {
  let text;
  if (file.size > MAX_FILE) { infoSheet('That file is too big', 'A My Spending backup is much smaller. Pick the .json file you saved from the app.'); return; }
  try { text = await file.text(); } catch (e) { infoSheet('Couldn\u2019t read that file', 'Try picking it again.'); return; }
  let data;
  try { data = normalize(JSON.parse(text)); }
  catch (e) { infoSheet('That\u2019s not a My Spending backup', 'Pick the .json file you saved with \u201cSave backup file\u201d. Its name starts with \u201cMy Spending backup\u201d. To bring in entries from another app, use Settings \u203a Import.'); return; }
  confirmRestore(data, 'file');
}
// fromGitHub: the data is GitHub's copy, so nothing is marked as changed or deleted on this device
function restoreData(data, fromGitHub = false) {
  const hadData = countAll(S) > 0, before = snapshot();
  const keepGh = S.settings.gh;
  closeAll();
  S = data;
  // the GitHub connection belongs to this device: one written in a backup file is never used
  S.settings.gh = Object.assign({}, keepGh, { lastError: '' });
  if (fromGitHub) { shadow = signatures(S); write(true); }
  else persist();
  askPersistent();
  ui.tab = 'home'; ui.stack = [];
  render(); window.scrollTo(0, 0);
  if (hadData) withUndo('Backup restored', before); else toast('Backup restored');
  loadRates();
}
// a name or note that starts like a formula gets a ' in front, so Excel and Numbers show it instead of running it
const csvText = v => { const s = String(v == null ? '' : v); return /^[=+\-@\t\r]/.test(s) ? "'" + s : s; };
function csvRows(periods) {
  const rows = [['Date', 'Period', 'Category', 'Note', 'Amount', 'Currency', 'Original amount', 'Original currency', 'Rate']];
  for (const p of periods.slice().sort((a, b) => a.start - b.start)) {
    const title = csvText(pReportTitle(p));
    for (const it of p.items.slice().sort((a, b) => a.ts - b.ts || a.c - b.c)) {
      const amt = zeroDec(p.currency) ? String(Math.round(it.amt / 100)) : (it.amt / 100).toFixed(2);
      rows.push([dateKey(it.ts), title, csvText(catName(it.cat)), csvText(it.note), amt, p.currency,
        it.oc ? (zeroDec(it.oc) ? String(Math.round(it.oa / 100)) : (it.oa / 100).toFixed(2)) : '', it.oc || '', it.oc ? String(it.rate) : '']);
    }
  }
  return rows;
}
function csvExport(rows, name) {
  const cell = v => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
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
    h += groupLabel('GitHub \u00b7 private') + `<div class="list">
      <div class="row set"><span class="row-b"><span class="row-t">Status</span></span>${err ? `<span class="row-v red">Needs attention</span>` : `<span class="okc">${ic('ccheck', 18, 2.2)}Connected</span>`}</div>
      <div class="row set"><span class="row-b"><span class="row-t">Repository</span></span><span class="row-v">${ic('lock', 13, 2.4)}${esc(g.repo)}</span></div>
      <div class="row set"><span class="row-b"><span class="row-t">Last synced</span></span><span class="row-v">${g.lastAt ? whenText(g.lastAt) : 'Not yet'}</span></div>
      <div class="row set"><span class="row-b"><span class="row-t">Sync automatically</span><span class="row-s">When you open the app and after every change</span></span>${toggle(g.auto, 'ghAuto')}</div></div>
      ${err ? `<p class="warn">${esc(err)}</p>` : ''}
      ${ghBroad() ? '<p class="warn">Your token is a \u201cclassic\u201d one: it can open every repository in your GitHub account. Safer: make a token for only this repository (Disconnect, then follow the steps to connect again), and delete the old one on GitHub.</p>' : ''}
      <div class="list mt">
      <button class="row set" data-act="ghSaveNow">${setIcon('refresh', 'linear-gradient(180deg,#4A515C,#24292F)')}<span class="row-b"><span class="row-t">Sync now</span></span>${chev()}</button>
      <button class="row set" data-act="ghRestore">${setIcon('restore', 'linear-gradient(180deg,#4A515C,#24292F)')}<span class="row-b"><span class="row-t">Replace this ${dev}\u2019s data with GitHub\u2019s</span></span>${chev()}</button>
      <button class="row set" data-act="ghDisconnect"><span class="row-b"><span class="row-t red">Disconnect GitHub</span></span></button></div>`;
  } else {
    h += groupLabel('GitHub \u00b7 private') + `<div class="list"><button class="row set" data-act="github">${setIcon('github', 'linear-gradient(180deg,#4A515C,#24292F)')}<span class="row-b"><span class="row-t">Connect GitHub</span><span class="row-s">One-time setup, about 3 minutes</span></span>${chev()}</button></div>`;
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
const GH_API = 'https://api.github.com', GH_PUBLIC = -2;
let ghTimer = null, ghRun = null, ghDirty = false, ghAgain = false;
function ghToken() { try { return localStorage.getItem(TOKKEY) || ''; } catch (e) { return ''; } }
const ghBroad = () => /^(ghp_|gho_)/.test(ghToken());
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
// the only place the token is used: always sent to api.github.com, never to an address that comes from data
async function ghFetch(path, opts = {}) {
  const headers = { Accept: opts.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', Authorization: 'Bearer ' + (opts.token || ghToken()), 'X-GitHub-Api-Version': '2022-11-28' };
  if (opts.body) headers['Content-Type'] = 'application/json';
  if (opts.etag) headers['If-None-Match'] = opts.etag;
  return fetch(GH_API + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' });
}
function ghErrText(status) {
  if (status === GH_PUBLIC) return 'Your backup repository is public now, so anyone could read it. Nothing was sent. On GitHub open the repository \u203a Settings \u203a Change visibility \u203a Private, then tap Sync now.';
  if (status === 401) return 'GitHub didn\u2019t accept the token. It may have expired or been deleted. Disconnect and connect again with a new token.';
  if (status === 403) return 'The token can\u2019t write to this repository. Give it Contents: Read and write for this repository.';
  if (status === 404) return 'Repository not found. Check the name, and that the token has access to it.';
  if (status === 409 || status === 422) return 'GitHub refused the save. It will try again.';
  if (status === 0) return 'Couldn\u2019t reach GitHub. It will try again when you\u2019re online.';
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
  const notBackup = () => ghErr(-1, `The file ${g.path} in GitHub isn\u2019t a My Spending backup.`);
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
// the repository was private when you connected it; look again now and then, and stop if it became public
let ghPrivateAt = 0;
async function ghStillPrivate() {
  if (Date.now() - ghPrivateAt < 6 * 3600e3) return;
  const g = S.settings.gh;
  let r;
  try { r = await ghFetch(`/repos/${encodeURIComponent(g.owner)}/${encodeURIComponent(g.repo)}`); } catch (e) { throw ghErr(0); }
  if (!r.ok) return;                         // a wrong token or name is reported by the next request
  const info = await r.json().catch(() => null);
  if (info && info.private === false) throw ghErr(GH_PUBLIC);
  if (info && info.private === true) ghPrivateAt = Date.now();
}
async function ghPut(data, sha, token) {
  const g = S.settings.gh;
  const body = { message: `My Spending ${deviceName()} ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`, content: b64utf8(JSON.stringify({ app: 'My Spending', format: 3, version: VERSION, exportedAt: new Date().toISOString(), data: forExport(data) })) };
  if (sha) body.sha = sha;
  let r;
  ghCache = null;                            // GitHub's copy is changing: read it in full next time
  try { r = await ghFetch(ghFilePath(g), { method: 'PUT', body, token }); } catch (e) { throw ghErr(0); }
  if (!r.ok) throw ghErr(r.status);
}

/* merge two copies of the data: everything from both, the newest version of each thing, minus what was deleted */
const SYNC_PERIOD_KEYS = ['name', 'start', 'end', 'currency', 'gaps', 'imp', 'u'];
function mergeStates(L, R) {
  const now = nextStamp(L, R);
  const M = JSON.parse(JSON.stringify(L));            // this device's own settings stay as they are
  const del = blankDel();
  for (const t of SYNC_TYPES) for (const st of [L, R]) {
    const src = (st.sync && st.sync.del && st.sync.del[t]) || {};
    for (const id of Object.keys(src)) del[t][id] = Math.max(del[t][id] || 0, src[id]);
  }
  const gone = (t, id, u) => del[t][id] != null && del[t][id] >= (u || 0);
  const newer = (a, b) => (b.u || 0) > (a.u || 0);
  // A deleted period or book comes back when it holds something that was not deleted with it: the other device added or
  // changed that without knowing. Nothing you wrote may disappear just because another device removed the place it is in.
  const stays = (t, x, n) => { if (!gone(t, x.id, x.u)) return true; if (!n) return false; x.u = del[t][x.id] + 1; return true; };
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
  // periods with their items: spending, then donations (which have no categories)
  const mergePeriods = (Lp, Rp, tp, ti, cats2) => {
    const per = new Map();
    const head = p => { const o = { id: p.id, items: [] }; for (const k of SYNC_PERIOD_KEYS) if (p[k] !== undefined) o[k] = JSON.parse(JSON.stringify(p[k])); return o; };
    for (const p of Lp) per.set(p.id, head(p));
    for (const p of Rp) { const l = per.get(p.id); if (!l || newer(l, p)) per.set(p.id, Object.assign(head(p), { currency: p.currency })); }
    // the newest version of each item, in the period that version is in
    const items = new Map();
    for (const list of [Lp, Rp]) for (const p of list) for (const it of p.items) {
      const cur = items.get(it.id);
      if (!cur || newer(cur.it, it)) items.set(it.id, { it, pid: p.id });
    }
    for (const { it, pid } of items.values()) {
      if (gone(ti, it.id, it.u)) continue;
      const c = JSON.parse(JSON.stringify(it));
      if (cats2 && !cats2.has(c.cat)) c.cat = 'other';        // its category was deleted on the other device
      per.get(pid).items.push(c);
    }
    const periods = Array.from(per.values()).filter(p => stays(tp, p, p.items.length)).sort((a, b) => a.start - b.start);
    // only one period can be the current one
    const open = periods.filter(p => p.end == null);
    if (open.length > 1) {
      const full = open.filter(p => p.items.length);
      const keep = (full.length ? full : open).slice().sort((a, b) => (full.length ? b.start - a.start : 0) || (b.u || 0) - (a.u || 0) || b.start - a.start)[0];
      for (const p of open) {
        if (p === keep) continue;
        if (!p.items.length) { periods.splice(periods.indexOf(p), 1); del[tp][p.id] = now; }
        else { p.end = p.items.reduce((m, i) => Math.max(m, i.ts), p.start); p.u = now; }
      }
    }
    return periods;
  };
  M.periods = mergePeriods(L.periods, R.periods, 'p', 'i', catIds);
  M.don = { periods: mergePeriods(L.don ? L.don.periods : [], R.don ? R.don.periods : [], 'd', 'g', null) };
  // the Ledger: newest version of each book and entry; an entry goes with its book
  const lb = new Map(), le = new Map();
  for (const st of [L, R]) {
    const g = st.ledger || { books: [], entries: [] };
    for (const b of g.books || []) { const c = lb.get(b.id); if (!c || newer(c, b)) lb.set(b.id, b); }
    for (const e of g.entries || []) { const c = le.get(e.id); if (!c || newer(c, e)) le.set(e.id, e); }
  }
  const entries = Array.from(le.values()).filter(e => lb.has(e.b) && !gone('e', e.id, e.u)).map(e => JSON.parse(JSON.stringify(e)));
  const used = new Set(entries.map(e => e.b));
  const books = Array.from(lb.values()).map(b => JSON.parse(JSON.stringify(b))).filter(b => stays('b', b, used.has(b.id) ? 1 : 0)).sort((a, b) => (a.c || 0) - (b.c || 0));
  M.ledger = { books, entries };
  // My Card Limit: newest version of each card and withdrawal, and the bank's limits as they were changed last
  const kc = new Map(), kw = new Map(), copy = x => JSON.parse(JSON.stringify(x));
  for (const st of [L, R]) {
    const g = st.lim || blankLim();
    for (const k of g.cards) { const c = kc.get(k.id); if (!c || newer(c, k)) kc.set(k.id, k); }
    for (const w of g.outs) { const c = kw.get(w.id); if (!c || newer(c, w)) kw.set(w.id, w); }
  }
  const outs = Array.from(kw.values()).filter(w => kc.has(w.k) && !gone('w', w.id, w.u)).map(copy), usedK = new Set(outs.map(w => w.k));
  const lr = (L.lim || blankLim()).rules, rr = (R.lim || blankLim()).rules;
  M.lim = { cards: Array.from(kc.values()).map(copy).filter(k => stays('k', k, usedK.has(k.id) ? 1 : 0)).sort((a, b) => (a.c || 0) - (b.c || 0)), outs, rules: copy(newer(lr, rr) ? rr : lr) };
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
function limSig(st) {
  const g = st.lim || blankLim(), by = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  return [g.cards.map(k => [k.id, k.u || 0, k.name, k.col, k.pre || 0]).sort(by), g.outs.map(w => [w.id, w.u || 0, w.k, w.amt, w.cur, w.iqd, w.ts, w.x || 0]).sort(by), sigRules(g.rules), g.rules.u || 0];
}
function periodsSig(list) {
  const items = [], by = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const per = list.map(p => { for (const it of p.items) items.push([it.id, p.id, it.u || 0, it.amt, it.cat || '', it.note, it.ts, it.oc || '', it.oa || 0, it.fx ? [it.fx.m, it.fx.usd, it.fx.iqd] : 0]); return [p.id, p.u || 0, p.name, p.start, p.end, p.currency, p.gaps || null]; });
  return [per.sort(by), items.sort(by)];
}
function syncSig(st) {
  const del = {};
  for (const t of SYNC_TYPES) del[t] = Object.keys((st.sync && st.sync.del[t]) || {}).sort().map(k => [k, st.sync.del[t][k]]);
  return JSON.stringify([ledgerSig(st), limSig(st), periodsSig(st.periods), periodsSig(st.don ? st.don.periods : []), st.categories.map(c => [c.id, c.u || 0, c.name, c.icon, c.color, c.hidden]), SHARED_SETTINGS.map(k => st.settings[k]), del, st.sync ? [st.sync.orderU, st.sync.setU] : 0]);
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
  // erased, disconnected or connected to something else while waiting for GitHub: then its answer is not used any more
  const tok = ghToken(), same = () => ghToken() === tok;
  ghRun = (async () => {
    const hadError = !!S.settings.gh.lastError;
    try {
      await ghStillPrivate();
      for (let attempt = 0; ; attempt++) {
        if (!same()) return false;
        const { data: remote, sha } = await ghGet(undefined, undefined, attempt > 0);
        if (!same()) return false;
        const merged = remote ? mergeStates(S, remote) : S;
        const sig = syncSig(merged);
        if (remote && sig !== syncSig(S)) applyMerged(merged);
        if (!remote || sig !== syncSig(remote)) {
          try { await ghPut(S, sha); }
          catch (e) { if ((e.status === 409 || e.status === 422) && attempt < 3) continue; throw e; }
        }
        break;
      }
      if (!same()) return false;
      S.settings.gh.lastAt = Date.now(); S.settings.gh.lastError = '';
      write();
      if (hadError || (topPage() && topPage().page === 'backup')) refresh();
      return true;
    } catch (e) {
      if (!same()) return false;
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
      <small>Only you can see it. Already made one on your other device? Skip this step.</small><a class="lk" href="https://github.com/new" target="_blank" rel="noopener noreferrer">Open GitHub ${ic('ext', 14, 2.2)}</a></div></div>
    <div class="stp"><span class="n">2</span><div class="tx"><b>Create a token</b> for that repository only.
      <small>Repository access: Only select repositories \u203a ${esc(g.repo)}. Permissions: Contents \u203a Read and write. Expiration: No expiration (or the longest you like). Using the same token on all your devices is fine.</small>
      <a class="lk" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Open token page ${ic('ext', 14, 2.2)}</a></div></div>
    <div class="stp"><span class="n">3</span><div class="tx"><b>Paste the token here</b>
      <input id="ghTok" class="field mono" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_\u2026">
      <span class="mini-l">Repository name</span><input id="ghRepo" class="field mono" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(g.repo)}"></div></div></div>`;
  return navBar('') + bigTitle('Connect GitHub') + `<p class="sub-t">One-time setup on each device. It takes about 3 minutes.</p>` + steps +
    `<button class="btn mt" data-act="ghConnect">${ic('github', 18, 2)}Connect</button>` +
    `<p class="fn center">${ic('lock', 13, 2.4)} The token is saved only on this ${deviceName()}. It\u2019s never included in backups or exports.</p>`;
};
let ghPending = null;
async function ghConnect() {
  const tok = ($('#ghTok').value || '').trim(), repo = ($('#ghRepo').value || '').trim();
  if (!tok) { toast('Paste the token first'); return; }
  if (!/^[\w.-]{10,1000}$/.test(tok)) { toast('That doesn\u2019t look like a GitHub token. Copy it again from GitHub.'); return; }
  if (!okRepo(repo)) { toast('Check the repository name'); return; }
  const entry = openSheet(`${head('Connecting to GitHub\u2026')}<div class="spinner"></div>`, { kind: 'gh' });
  const fail = (t, x) => { if (entry.alive) entry.el.innerHTML = `${head(t, x)}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`; };
  try {
    let r = await ghFetch('/user', { token: tok });
    if (r.status === 401) return fail('The token didn\u2019t work', 'Copy it again from GitHub and paste the whole token.');
    if (!r.ok) return fail('Couldn\u2019t connect', ghErrText(r.status));
    const owner = String((await r.json()).login || '');
    if (!GH_OWNER.test(owner)) return fail('Couldn\u2019t connect', 'GitHub didn\u2019t say whose token this is. Try again.');
    r = await ghFetch(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, { token: tok });
    if (r.status === 404) return fail('Repository not found', `Check that \u201c${esc(owner)}/${esc(repo)}\u201d exists and that the token was given access to it.`);
    if (!r.ok) return fail('Couldn\u2019t connect', ghErrText(r.status));
    const info = await r.json();
    if (info.private !== true) return fail('This repository is public', 'Anyone could see your expenses. On GitHub, open the repository \u203a Settings \u203a Change visibility \u203a Private, then connect again.');
    // what's already on GitHub decides what to ask
    let existing = null;
    try { existing = (await ghGet(tok, { owner, repo, path: S.settings.gh.path })).data; }
    catch (e) { return fail('Couldn\u2019t check the repository', esc(e.message)); }
    const dev = deviceName();
    ghPrivateAt = Date.now();
    if (existing && countAll(existing) > 0) {
      ghPending = { tok, owner, repo, data: existing };
      const n = countItems(existing), mine = countAll(S);
      if (entry.alive) entry.el.innerHTML = mine
        ? `${head('GitHub already has expenses', `${plural(n, 'expense')} in ${plural(existing.periods.length, 'period')}. This ${dev} has ${plural(countItems(S), 'expense')}.`)}
          <div class="sh-acts"><button class="btn" data-act="ghUseRemote" data-mode="merge">Combine both</button>
          <button class="btn plain" data-act="ghUseRemote" data-mode="replace">Use only GitHub\u2019s</button>
          <button class="btn plain" data-act="close">Cancel</button></div>
          <p class="fn center">\u201cCombine both\u201d keeps every expense from GitHub and from this ${dev}. \u201cUse only GitHub\u2019s\u201d replaces what\u2019s on this ${dev}.</p>`
        : `${head('Your expenses are on GitHub', `${plural(n, 'expense')} in ${plural(existing.periods.length, 'period')}${existing.settings.changedAt ? `, last changed ${fMDY(existing.settings.changedAt)}` : ''}.`)}
          <div class="sh-acts"><button class="btn" data-act="ghUseRemote" data-mode="replace">Get them on this ${dev}</button>
          <button class="btn plain" data-act="close">Cancel</button></div>`;
      return;
    }
    if (!ghCommit(tok, owner, repo)) return fail('Couldn\u2019t save the token', `Storage on this ${dev} is blocked or full.`);
    if (entry.alive) entry.el.innerHTML = `${head('Saving to GitHub\u2026')}<div class="spinner"></div>`;
    await ghSync();
    if (S.settings.gh.lastError) return fail('Connected, but the first save failed', esc(S.settings.gh.lastError));
    closeSheet(entry);
    if (topPage() && topPage().page === 'github') back(); else refresh();
    toast('GitHub sync is on. Your expenses are saved in 2 places.');
  } catch (e) {
    fail('Couldn\u2019t reach GitHub', 'Check your internet connection and try again.');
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
  if (!ghCommit(pend.tok, pend.owner, pend.repo)) { closeAll(); infoSheet('Couldn\u2019t save the token', `Storage on this ${deviceName()} is blocked or full.`); return; }
  if (topPage() && topPage().page === 'github') ui.stack.pop();
  if (mode === 'replace') {
    restoreData(pend.data, true);
    S.settings.gh.lastAt = Date.now(); write();
    toast('Done. This device now shows your GitHub expenses.');
    return;
  }
  const entry = topSheet();
  if (entry) entry.el.innerHTML = `${head('Combining\u2026')}<div class="spinner"></div>`;
  ghDirty = true;
  await ghSync();
  closeAll(); ui.tab = 'home'; ui.stack = []; render();
  if (S.settings.gh.lastError) infoSheet('Connected, but syncing failed', esc(S.settings.gh.lastError));
  else toast('Combined. Your devices now show the same expenses.');
}
async function ghRestore() {
  const entry = openSheet(`${head('Getting your expenses from GitHub\u2026')}<div class="spinner"></div>`, { kind: 'gh' });
  try {
    const data = (await ghGet()).data;
    closeSheet(entry);
    if (!data) { infoSheet('Nothing on GitHub yet', 'Tap \u201cSync now\u201d first.'); return; }
    confirmRestore(data, 'gh');
  } catch (e) {
    if (entry.alive) entry.el.innerHTML = `${head('Couldn\u2019t get your expenses', esc(e.status ? e.message : 'Check your internet connection and try again.'))}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`;
  }
}

/* ---------------- import from another app (CSV or PDF) ----------------
 * Reads exports from other spending apps: finds the date, amount, category, note and currency columns
 * (English or Arabic headers, or by looking at the values), skips income and transfers, creates missing
 * categories with the same names, puts entries into existing periods or new monthly periods, skips
 * entries that are already in the app, and can be undone. */
let importState = null;
const AR_DIGITS = /[\u0660-\u0669\u06f0-\u06f9]/g;
const BIDI = /[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069\ufeff]/g;
const toAscii = s => String(s == null ? '' : s).replace(BIDI, '').replace(AR_DIGITS, d => String((d.charCodeAt(0) & 0xF) % 10)).replace(/\u066b/g, '.').replace(/\u066c/g, ',');
const MONTH_WORDS = {
  jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
  sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
  '\u064a\u0646\u0627\u064a\u0631': 1, '\u0641\u0628\u0631\u0627\u064a\u0631': 2, '\u0645\u0627\u0631\u0633': 3, '\u0623\u0628\u0631\u064a\u0644': 4, '\u0627\u0628\u0631\u064a\u0644': 4, '\u0625\u0628\u0631\u064a\u0644': 4, '\u0645\u0627\u064a\u0648': 5, '\u064a\u0648\u0646\u064a\u0648': 6, '\u064a\u0648\u0644\u064a\u0648': 7, '\u0623\u063a\u0633\u0637\u0633': 8, '\u0627\u063a\u0633\u0637\u0633': 8,
  '\u0633\u0628\u062a\u0645\u0628\u0631': 9, '\u0623\u0643\u062a\u0648\u0628\u0631': 10, '\u0627\u0643\u062a\u0648\u0628\u0631': 10, '\u0646\u0648\u0641\u0645\u0628\u0631': 11, '\u062f\u064a\u0633\u0645\u0628\u0631': 12,
  '\u0643\u0627\u0646\u0648\u0646 \u0627\u0644\u062b\u0627\u0646\u064a': 1, '\u0634\u0628\u0627\u0637': 2, '\u0622\u0630\u0627\u0631': 3, '\u0627\u0630\u0627\u0631': 3, '\u0646\u064a\u0633\u0627\u0646': 4, '\u0623\u064a\u0627\u0631': 5, '\u0627\u064a\u0627\u0631': 5, '\u062d\u0632\u064a\u0631\u0627\u0646': 6, '\u062a\u0645\u0648\u0632': 7, '\u0622\u0628': 8, '\u0627\u0628': 8,
  '\u0623\u064a\u0644\u0648\u0644': 9, '\u0627\u064a\u0644\u0648\u0644': 9, '\u062a\u0634\u0631\u064a\u0646 \u0627\u0644\u0623\u0648\u0644': 10, '\u062a\u0634\u0631\u064a\u0646 \u0627\u0644\u0627\u0648\u0644': 10, '\u062a\u0634\u0631\u064a\u0646 \u0627\u0644\u062b\u0627\u0646\u064a': 11, '\u0643\u0627\u0646\u0648\u0646 \u0627\u0644\u0623\u0648\u0644': 12, '\u0643\u0627\u0646\u0648\u0646 \u0627\u0644\u0627\u0648\u0644': 12
};
const MONTH_RE = new RegExp('(?:^|[^a-z])(' + Object.keys(MONTH_WORDS).sort((a, b) => b.length - a.length).map(k => k.replace(/ /g, '\\s+')).join('|') + ')(?![a-z])', 'i');
const mk = (y, m, d) => {
  if (y < 100) y += 2000;
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1990 || y > 2100) return null;
  const t = new Date(y, m - 1, d, 12).getTime();
  return new Date(t).getDate() === d ? t : null;
};
// order: 'dmy' or 'mdy' for numeric dates like 05/06/2026
function parseDateStr(raw, order = 'dmy') {
  const s = toAscii(raw).trim();
  if (!s) return null;
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/.exec(s);
  if (m) return mk(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?!\d)/.exec(s);
  if (m) { const a = +m[1], b = +m[2]; return order === 'mdy' ? mk(+m[3], a, b) : mk(+m[3], b, a); }
  const mw = MONTH_RE.exec(s);
  if (mw) {
    const mon = MONTH_WORDS[mw[1].toLowerCase().replace(/\s+/g, ' ')];
    const at = s.indexOf(mw[1], mw.index);
    const rest = (s.slice(0, at) + ' ' + s.slice(at + mw[1].length)).replace(/\d{1,2}:\d{2}(:\d{2})?/g, ' ').replace(/[^\d]+/g, ' ').trim().split(' ').filter(Boolean).map(Number);
    const y = rest.find(v => v >= 1990 && v <= 2100);
    const d = rest.find(v => v >= 1 && v <= 31 && v !== y);
    if (d && y) return mk(y, mon, d);
    if (d && !y) return mk(thisYear(), mon, d);
  }
  if (/^\d{5}(\.\d+)?$/.test(s)) {           // spreadsheet serial day number
    const v = +s;
    if (v > 32000 && v < 60000) { const t = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * DAY); return mk(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
  }
  return null;
}
// decimal: '.' or ',' (the file's decimal mark), 'none' (only whole numbers: dots and commas group thousands), or undefined (guess per value)
function parseAmount(raw, decimal) {
  let s = toAscii(raw).trim();
  if (!s) return null;
  const neg = /^\(.*\)$/.test(s) || /^[-\u2212\u2013]/.test(s) || /[-\u2212\u2013]$/.test(s) || /^[^\d]*[-\u2212]\s*[\d.,]/.test(s);
  s = s.replace(/[^\d.,]/g, '');
  if (!s || !/\d/.test(s)) return null;
  if (decimal === '.') s = (s.match(/\./g) || []).length > 1 ? s.replace(/[.,]/g, '') : s.replace(/,/g, '');
  else if (decimal === ',') s = (s.match(/,/g) || []).length > 1 ? s.replace(/[.,]/g, '') : s.replace(/\./g, '').replace(',', '.');
  else if (decimal === 'none') s = s.replace(/[.,]/g, '');
  else {
    const ld = s.lastIndexOf('.'), lc = s.lastIndexOf(',');
    if (ld >= 0 && lc >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (lc >= 0) { const dec = s.length - lc - 1; s = ((s.match(/,/g) || []).length === 1 && dec !== 3) ? s.replace(',', '.') : s.replace(/,/g, ''); }
    else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  }
  const v = parseFloat(s);
  if (!Number.isFinite(v)) return null;
  return neg ? -v : v;
}
// which decimal mark a column of amounts uses
function decimalOf(values) {
  let dot = 0, com = 0;
  for (const raw of values) {
    const v = toAscii(raw).replace(/\D+$/, '').trim();
    if (/\d\.\d{1,2}$/.test(v) || /\d\.\d{4,}$/.test(v)) dot++;
    if (/\d,\d{1,2}$/.test(v) || /\d,\d{4,}$/.test(v)) com++;
  }
  if (dot && !com) return '.';
  if (com && !dot) return ',';
  if (!dot && !com) return 'none';
  return undefined;
}
// read a text file whatever its encoding (UTF-8, UTF-16 from Excel, or old Arabic/Western Windows files)
async function readText(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const dec = (enc, b = buf) => new TextDecoder(enc).decode(b);
  if (buf[0] === 0xFF && buf[1] === 0xFE) return dec('utf-16le', buf.subarray(2));
  if (buf[0] === 0xFE && buf[1] === 0xFF) return dec('utf-16be', buf.subarray(2));
  let zeros = 0;
  const n = Math.min(buf.length, 2000);
  for (let i = 0; i < n; i++) if (buf[i] === 0) zeros++;
  if (n && zeros > n / 5) return dec(buf[0] === 0 ? 'utf-16be' : 'utf-16le');
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch (e) {
    let high = 0;
    for (let i = 0; i < buf.length; i++) if (buf[i] > 127) high++;
    try {
      const ar = dec('windows-1256');
      const arabic = (ar.match(/[\u0621-\u064a]/g) || []).length;
      if (arabic >= high * 0.5) return ar;
    } catch (e2) { /* not supported */ }
    try { return dec('windows-1252'); } catch (e3) { return dec('utf-8'); }
  }
}
function parseCSV(text) {
  text = String(text).replace(/^\ufeff/, '');
  let delim = null;
  const sep = /^sep=(.)\r?\n/i.exec(text);
  if (sep) { delim = sep[1]; text = text.slice(sep[0].length); }
  if (!delim) {
    // the delimiter that splits the first lines into the same number of columns
    const lines = text.split(/\r?\n/).filter(l => l.trim()).slice(0, 12);
    let best = ',', bestScore = -1;
    for (const d of [',', ';', '\t', '|']) {
      const counts = lines.map(l => l.replace(/"[^"]*"/g, '').split(d).length - 1);
      const freq = {};
      for (const c of counts) if (c > 0) freq[c] = (freq[c] || 0) + 1;
      const top = Object.keys(freq).sort((a, b) => freq[b] - freq[a] || b - a)[0];
      const score = top ? freq[top] * 100 + +top : -1;
      if (score > bestScore) { bestScore = score; best = d; }
    }
    delim = best;
  }
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"' && cell.trim() === '') { q = true; cell = ''; }
    else if (ch === delim) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(c => c.trim())).filter(r => r.some(c => c !== ''));
}

/* PDF: read text with pdf.js, rebuild lines and columns */
let pdfReadLib = null;
function loadPdfRead() {
  if (!pdfReadLib) {
    pdfReadLib = import('./pdfread.js').then(m => {
      const lib = m.GlobalWorkerOptions ? m : (m.default || m);
      lib.GlobalWorkerOptions.workerSrc = new URL('pdfread-worker.js', location.href).href;
      return lib;
    }).catch(e => { pdfReadLib = null; throw new Error('Couldn\u2019t load the PDF reader. Open the app once while online, then try again.'); });
  }
  return pdfReadLib;
}
async function pdfRows(file) {
  const lib = await loadPdfRead();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, disableFontFace: true }).promise;
  const lines = [];
  for (let i = 1; i <= Math.min(doc.numPages, 300); i++) {
    const page = await doc.getPage(i);
    const tc = await page.getTextContent();
    const items = tc.items.filter(t => t.str && t.str.trim()).map(t => ({ s: t.str.trim(), x: t.transform[4], y: t.transform[5], w: t.width || 0 }));
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    let ln = null;
    for (const it of items) {
      if (!ln || Math.abs(ln.y - it.y) > 3) { ln = { y: it.y, page: i, items: [] }; lines.push(ln); }
      ln.items.push(it);
    }
  }
  // merge pieces that touch each other into one cell
  const cellsOf = l => {
    const its = l.items.sort((a, b) => a.x - b.x), out = [];
    for (const it of its) {
      const last = out[out.length - 1];
      if (last && it.x - (last.x + last.w) < 4) { last.s += (it.x - (last.x + last.w) > 1 ? ' ' : '') + it.s; last.w = it.x + it.w - last.x; }
      else out.push({ s: it.s, x: it.x, w: it.w });
    }
    return out;
  };
  const cl = lines.map(cellsOf);
  // use a header line to set columns, when there is one
  let hi = -1, best = 0;
  cl.forEach((cells, i) => { const sc = headerScore(cells.map(c => c.s)); if (sc > best) { best = sc; hi = i; } });
  if (best >= 2) {
    const cols = cl[hi].map(c => ({ x: c.x, mid: c.x + c.w / 2, name: c.s }));
    const rows = [cols.map(c => c.name)];
    for (let i = hi + 1; i < cl.length; i++) {
      if (headerScore(cl[i].map(c => c.s)) >= 2) continue;   // repeated header on later pages
      const r = new Array(cols.length).fill('');
      for (const c of cl[i]) {
        let k = 0, dist = Infinity;
        cols.forEach((col, j) => { const d = Math.min(Math.abs(c.x - col.x), Math.abs(c.x + c.w / 2 - col.mid)); if (d < dist) { dist = d; k = j; } });
        r[k] = r[k] ? r[k] + ' ' + c.s : c.s;
      }
      rows.push(r);
    }
    return rows;
  }
  return cl.map(cells => cells.map(c => c.s));
}

/* which column is which: exact header names first, then headers that contain a known word */
const HDR = {
  date: { exact: ['date', 'day', 'datetime', 'date time', 'date & time', 'date and time', 'transaction date', 'booking date', 'posted', 'posted date', 'time', 'timestamp', 'created', '\u0627\u0644\u062a\u0627\u0631\u064a\u062e', '\u062a\u0627\u0631\u064a\u062e', '\u0627\u0644\u064a\u0648\u0645', '\u0627\u0644\u062a\u0627\u0631\u064a\u062e \u0648\u0627\u0644\u0648\u0642\u062a'], re: /(date|\u0627\u0644\u062a\u0627\u0631\u064a\u062e|\u062a\u0627\u0631\u064a\u062e)/i },
  amount: { exact: ['amount', 'value', 'price', 'cost', 'sum', 'expense', 'expenses', 'expense amount', 'debit', 'debit amount', 'spent', 'paid', 'outflow', 'withdrawal', '\u0627\u0644\u0645\u0628\u0644\u063a', '\u0645\u0628\u0644\u063a', '\u0627\u0644\u0642\u064a\u0645\u0629', '\u0642\u064a\u0645\u0629', '\u0627\u0644\u0645\u0635\u0631\u0648\u0641', '\u0627\u0644\u0645\u0635\u0631\u0648\u0641\u0627\u062a', '\u0627\u0644\u0633\u0639\u0631', '\u0627\u0644\u0645\u062f\u0641\u0648\u0639'], re: /(amount|value|price|cost|debit|paid|spent|outflow|withdraw|\u0627\u0644\u0645\u0628\u0644\u063a|\u0645\u0628\u0644\u063a|\u0627\u0644\u0642\u064a\u0645\u0629|\u0642\u064a\u0645\u0629|\u0627\u0644\u0645\u0635\u0631\u0648\u0641|\u0627\u0644\u0633\u0639\u0631)/i },
  category: { exact: ['category', 'categories', 'category name', 'group', '\u0627\u0644\u0641\u0626\u0629', '\u0627\u0644\u0641\u0626\u0647', '\u0627\u0644\u062a\u0635\u0646\u064a\u0641', '\u062a\u0635\u0646\u064a\u0641', '\u0627\u0644\u0642\u0633\u0645', '\u0627\u0644\u0628\u0646\u062f', '\u0627\u0644\u0635\u0646\u0641', '\u0627\u0644\u0641\u0626\u0627\u062a'], re: /(categor|group|class|\u0627\u0644\u0641\u0626\u0629|\u0627\u0644\u0641\u0626\u0647|\u0627\u0644\u062a\u0635\u0646\u064a\u0641|\u062a\u0635\u0646\u064a\u0641|\u0627\u0644\u0642\u0633\u0645|\u0627\u0644\u0628\u0646\u062f|\u0627\u0644\u0635\u0646\u0641)/i },
  note: { exact: ['note', 'notes', 'memo', 'description', 'details', 'title', 'name', 'payee', 'merchant', 'comment', 'comments', 'remarks', 'item', '\u0645\u0644\u0627\u062d\u0638\u0629', '\u0645\u0644\u0627\u062d\u0638\u0627\u062a', '\u0627\u0644\u0645\u0644\u0627\u062d\u0638\u0627\u062a', '\u0627\u0644\u0648\u0635\u0641', '\u0648\u0635\u0641', '\u0627\u0644\u0628\u064a\u0627\u0646', '\u062a\u0641\u0627\u0635\u064a\u0644', '\u0627\u0644\u062a\u0641\u0627\u0635\u064a\u0644'], re: /(note|memo|descr|detail|title|payee|merchant|comment|remark|item|\u0645\u0644\u0627\u062d\u0638|\u0627\u0644\u0648\u0635\u0641|\u0648\u0635\u0641|\u0627\u0644\u0628\u064a\u0627\u0646|\u062a\u0641\u0627\u0635\u064a\u0644)/i },
  currency: { exact: ['currency', 'curr', 'ccy', 'currency code', '\u0627\u0644\u0639\u0645\u0644\u0629', '\u0639\u0645\u0644\u0629'], re: /^(currency|\u0627\u0644\u0639\u0645\u0644\u0629)/i },
  type: { exact: ['type', 'kind', 'transaction type', 'income/expense', 'expense/income', 'in/out', 'direction', '\u0627\u0644\u0646\u0648\u0639', '\u0646\u0648\u0639', '\u0646\u0648\u0639 \u0627\u0644\u0639\u0645\u0644\u064a\u0629', '\u0646\u0648\u0639 \u0627\u0644\u062d\u0631\u0643\u0629'], re: /^(type|\u0627\u0644\u0646\u0648\u0639)$/i },
  income: { exact: ['income', 'credit', 'deposit', 'inflow', 'income amount', 'credit amount', '\u0627\u0644\u062f\u062e\u0644', '\u062f\u062e\u0644', '\u0627\u064a\u0631\u0627\u062f', '\u0625\u064a\u0631\u0627\u062f', '\u0648\u0627\u0631\u062f'], re: /^(income|credit|deposit|inflow)( amount)?$/i },
  transfer: { exact: ['transfer', 'is transfer', '\u062a\u062d\u0648\u064a\u0644'], re: /^transfer$/i }
};
const HDR_KEYS = ['date', 'currency', 'type', 'transfer', 'income', 'category', 'amount', 'note'];
const normH = h => toAscii(h).trim().toLowerCase().replace(/[\s_]+/g, ' ').replace(/\s*\(.*\)\s*$/, '');
const headerKey = h => {
  const n = normH(h);
  if (!n) return null;
  for (const k of HDR_KEYS) if (HDR[k].exact.includes(n)) return k;
  for (const k of HDR_KEYS) if (HDR[k].re.test(n)) return k;
  return null;
};
function headerScore(cells) {
  const found = new Set(cells.map(headerKey).filter(k => k && ['date', 'amount', 'category', 'note', 'currency'].includes(k)));
  return found.size;
}
let curSet = null;
const knownCur = c => { if (!curSet) curSet = new Set(allCurrencies().map(x => x.code)); return curSet.has(c); };
// currency written next to the amount, e.g. "USD 12.50", "$12.50", "50 \u062c.\u0645"
function curInAmount(raw) {
  const s = String(raw || '');
  const iso = /(?:^|[^A-Za-z])([A-Z]{3})(?![A-Za-z])/.exec(s);
  if (iso && knownCur(iso[1])) return iso[1];
  if (/E\u00a3|\u062c\.?\s?\u0645|\u062c\u0646\u064a\u0647/.test(s)) return 'EGP';
  if (/\u062f\.?\s?\u0639|\u062f\u064a\u0646\u0627\u0631 \u0639\u0631\u0627\u0642\u064a/.test(s)) return 'IQD';
  if (/\$/.test(s)) return 'USD';
  if (/\u20ac/.test(s)) return 'EUR';
  return '';
}
function analyze(rows, fileName) {
  if (!rows.length) return null;
  let hi = -1, best = 0;
  rows.slice(0, 20).forEach((r, i) => { const sc = headerScore(r); if (sc > best) { best = sc; hi = i; } });
  const width = Math.max(...rows.map(r => r.length));
  const header = best >= 2 ? rows[hi] : null;
  const body = (best >= 2 ? rows.slice(hi + 1) : rows).map(r => { const x = r.slice(); while (x.length < width) x.push(''); return x; });
  const col = { date: -1, amount: -1, category: -1, note: -1, currency: -1, type: -1, income: -1, transfer: -1, note2: -1 };
  if (header) {
    const n = header.map(normH);
    n.forEach((h, i) => { for (const k of HDR_KEYS) if (col[k] < 0 && HDR[k].exact.includes(h)) { col[k] = i; break; } });
    n.forEach((h, i) => {
      if (!h || Object.values(col).includes(i)) return;
      for (const k of HDR_KEYS) if (col[k] < 0 && HDR[k].re.test(h)) { col[k] = i; break; }
    });
    // a second text column (e.g. Payee next to Note) fills in notes that are empty
    if (col.note >= 0) n.forEach((h, i) => { if (col.note2 < 0 && h && !Object.values(col).includes(i) && (HDR.note.exact.includes(h) || HDR.note.re.test(h))) col.note2 = i; });
  }
  const sample = body.slice(0, 300);
  const share = (i, f) => { let n = 0, t = 0; for (const r of sample) { if (!r[i]) continue; t++; if (f(r[i])) n++; } return t ? n / t : 0; };
  const taken = () => Object.values(col).filter(v => v >= 0);
  // a header column that has no dates in it is not the date column
  if (col.date >= 0 && share(col.date, v => parseDateStr(v) || parseDateStr(v, 'mdy')) < 0.3) col.date = -1;
  if (col.date < 0) {
    let b = -1, bs = 0.5;
    for (let i = 0; i < width; i++) { if (taken().includes(i)) continue; const s = share(i, v => parseDateStr(v) || parseDateStr(v, 'mdy')); if (s > bs) { bs = s; b = i; } }
    col.date = b;
  }
  if (col.amount >= 0 && share(col.amount, v => parseAmount(v) != null) < 0.3) col.amount = -1;
  if (col.amount < 0) {
    let b = -1, bs = 0.6;
    for (let i = 0; i < width; i++) {
      if (taken().includes(i)) continue;
      const s = share(i, v => parseAmount(v) != null && !parseDateStr(v));
      if (s > bs || (s === bs && b >= 0 && i > b)) { bs = s; b = i; }
    }
    col.amount = b;
  }
  if (col.currency < 0) {
    for (let i = 0; i < width; i++) { if (!taken().includes(i) && share(i, v => /^[A-Z]{3}$/.test(v.trim())) > 0.8) { col.currency = i; break; } }
  }
  const textCols = [];
  for (let i = 0; i < width; i++) {
    if (taken().includes(i)) continue;
    const vals = sample.map(r => r[i]).filter(Boolean);
    if (vals.length < Math.min(3, sample.length) * 0.5) continue;
    if (share(i, v => parseAmount(v) != null && !/[A-Za-z\u0600-\u06ff]/.test(v)) > 0.7) continue;
    if (share(i, v => parseDateStr(v)) > 0.5) continue;
    const distinct = new Set(vals.map(v => v.toLowerCase())).size;
    textCols.push({ i, distinct, ratio: distinct / vals.length });
  }
  if (col.category < 0 && textCols.length) {
    const known = new Set(S.categories.map(c => c.name.toLowerCase()));
    const scored = textCols.map(t => ({ t, hit: share(t.i, v => known.has(v.trim().toLowerCase())) }));
    scored.sort((a, b) => b.hit - a.hit || a.t.ratio - b.t.ratio);
    const pick = scored[0];
    if (pick.hit > 0.2 || (textCols.length > 1 && pick.t.ratio < 0.6) || (textCols.length === 1 && pick.t.distinct <= 25 && pick.t.ratio < 0.5)) col.category = pick.t.i;
  }
  if (col.note < 0) {
    const rest = textCols.filter(t => t.i !== col.category).sort((a, b) => b.distinct - a.distinct);
    if (rest.length) col.note = rest[0].i;
  }
  if (col.date < 0 || col.amount < 0) return { error: col.date < 0 ? 'date' : 'amount', fileName, header };
  // day/month order for numeric dates: look at every row
  let order = 'dmy', sure = false;
  for (const r of body) {
    const m = /^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/.exec(toAscii(r[col.date]).trim());
    if (!m) continue;
    if (+m[1] > 12) { order = 'dmy'; sure = true; break; }
    if (+m[2] > 12) { order = 'mdy'; sure = true; break; }
  }
  const numericDates = body.some(r => /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/.test(toAscii(r[col.date]).trim()));
  const amountVals = body.map(r => r[col.amount]).filter(Boolean);
  const decimal = decimalOf(amountVals);
  // currency written in the amounts, when there is no currency column
  let fileCur = mainCur();
  if (col.currency < 0) {
    const cnt = {};
    for (const v of amountVals.slice(0, 300)) { const c = curInAmount(v); if (c) cnt[c] = (cnt[c] || 0) + 1; }
    const top = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0];
    if (top && cnt[top] >= amountVals.slice(0, 300).length * 0.5) fileCur = top;
  }
  return { fileName, header, body, col, order, orderSure: sure || !numericDates, numericDates, decimal, mode: 'current', includePositive: false, fileCur };
}
const INCOME_RE = /^(i|in|\+|income|incomes|credit|deposit|inflow|refund|salary|\u062f\u062e\u0644|\u0627\u0644\u062f\u062e\u0644|\u0627\u064a\u0631\u0627\u062f|\u0625\u064a\u0631\u0627\u062f|\u0627\u064a\u0631\u0627\u062f\u0627\u062a|\u0625\u064a\u0631\u0627\u062f\u0627\u062a|\u0648\u0627\u0631\u062f)$/i;
const INCOME_IN = /(^|[^a-z])(income|deposit)([^a-z]|$)|\u062f\u062e\u0644|\u0627\u064a\u0631\u0627\u062f|\u0625\u064a\u0631\u0627\u062f/i;
const TRANSFER_RE = /^(t|transfer|transfer-in|transfer-out|\u062a\u062d\u0648\u064a\u0644)$/i;
const TRANSFER_IN = /(transfer|\u062a\u062d\u0648\u064a\u0644)/i;
// turn the analyzed table into clean rows using the current options
function buildRows(a) {
  const out = [];
  let incomeSkipped = 0, transfers = 0, bad = 0, total = 0;
  const amounts = a.body.map(r => parseAmount(r[a.col.amount], a.decimal));
  const hasNeg = amounts.some(v => v != null && v < 0), hasPos = amounts.some(v => v != null && v > 0);
  const hasType = a.col.type >= 0 && a.body.some(r => String(r[a.col.type] || '').trim());
  // without a type column, minus = expense and plus = income when the file has both
  const signMode = !hasType && hasNeg && hasPos ? 'neg' : 'abs';
  a.body.forEach((r, i) => {
    if (!r.some(Boolean)) return;
    total++;
    const ts = parseDateStr(r[a.col.date], a.order);
    let v = amounts[i];
    if (hasType) {
      const t = toAscii(r[a.col.type]).trim().toLowerCase();
      if (TRANSFER_RE.test(t) || TRANSFER_IN.test(t)) { transfers++; return; }
      if (INCOME_RE.test(t) || INCOME_IN.test(t)) { incomeSkipped++; return; }
    }
    if (a.col.transfer >= 0 && /^(true|yes|1|\u0646\u0639\u0645)$/i.test(String(r[a.col.transfer]).trim())) { transfers++; return; }
    if (ts && (v == null || v === 0) && a.col.income >= 0 && parseAmount(r[a.col.income], a.decimal)) { incomeSkipped++; return; }
    if (!ts || v == null || v === 0) { bad++; return; }
    if (signMode === 'neg' && v > 0 && !a.includePositive) { incomeSkipped++; return; }
    v = Math.abs(v);
    let code = a.col.currency >= 0 ? toAscii(r[a.col.currency]).trim().toUpperCase() : '';
    if (!okCode(code)) code = (a.col.currency < 0 && curInAmount(r[a.col.amount])) || a.fileCur;
    const cents = zeroDec(code) ? Math.round(v) * 100 : Math.round(v * 100);
    if (!(cents > 0) || cents > MAX_AMT) { bad++; return; }
    const cat = a.col.category >= 0 ? String(r[a.col.category] || '').replace(BIDI, '').trim().replace(/\s+/g, ' ').slice(0, 30) : '';
    const txt = c => (c >= 0 ? String(r[c] || '').replace(BIDI, '').trim().replace(/\s+/g, ' ') : '');
    const note = (txt(a.col.note) || txt(a.col.note2)).slice(0, 120);
    out.push({ ts, cents, code, cat: cat || 'Other', note });
  });
  out.sort((x, y) => x.ts - y.ts);
  return { rows: out, total, incomeSkipped, transfers, bad, signMode };
}
// English words count from their first letter, so "transportation" is not a sport and "business" is not a bus
const ICON_GUESS = [
  [/\bpharm|\u0635\u064a\u062f\u0644|\u062f\u0648\u0627\u0621/i, 'pill'], [/\b(doctor|medic|clinic|hospital|health)|\u0637\u0628\u064a\u0628|\u0639\u0644\u0627\u062c|\u0645\u0633\u062a\u0634\u0641\u0649|\u0635\u062d\u0629/i, 'steth'], [/\b(gym|sport|fitness)|\u0631\u064a\u0627\u0636\u0629|\u062c\u064a\u0645/i, 'dumbbell'],
  [/\bgift|\u0647\u062f\u064a/i, 'gift'], [/\b(kid|child|baby|school)|\u0627\u0637\u0641\u0627\u0644|\u0623\u0637\u0641\u0627\u0644|\u0637\u0641\u0644/i, 'baby'], [/\bparking|\bgarage|\u0645\u0648\u0642\u0641|\u0645\u0648\u0627\u0642\u0641|\u0643\u0631\u0627\u062c/i, 'parking'],
  [/\b(hotel|hostel|accommodation|lodging|airbnb)|\u0641\u0646\u062f\u0642|\u0627\u0642\u0627\u0645\u0629|\u0625\u0642\u0627\u0645\u0629|\u0633\u0643\u0646/i, 'bed'], [/\b(rent|house|home)|\u0627\u064a\u062c\u0627\u0631|\u0625\u064a\u062c\u0627\u0631|\u0628\u064a\u062a|\u0645\u0646\u0632\u0644/i, 'house'],
  [/\b(internet|wi-?fi)|\u0627\u0646\u062a\u0631\u0646\u062a|\u0625\u0646\u062a\u0631\u0646\u062a/i, 'wifi'], [/\b(phone|mobile)|\u0647\u0627\u062a\u0641|\u0645\u0648\u0628\u0627\u064a\u0644|\u062c\u0648\u0627\u0644/i, 'phone'], [/\b(taxi|uber|careem|cars?\b)|\u062a\u0643\u0633\u064a|\u062a\u0627\u0643\u0633\u064a|\u0633\u064a\u0627\u0631\u0629/i, 'car'],
  [/\b(travel|trip|flight)|\u0633\u0641\u0631|\u0637\u064a\u0631\u0627\u0646|\u0631\u062d\u0644\u0629/i, 'plane'], [/\b(food|restaurant|lunch|dinner)|\u0645\u0637\u0639\u0645|\u0627\u0643\u0644|\u0623\u0643\u0644|\u0637\u0639\u0627\u0645/i, 'utensils'],
  [/\b(grocer|super ?market|market)|\u0633\u0648\u0628\u0631|\u0628\u0642\u0627\u0644|\u062e\u0636\u0627\u0631/i, 'cart'], [/\belectric|\u0643\u0647\u0631\u0628\u0627\u0621/i, 'zap'], [/\bwater|\u0645\u0627\u0621|\u0645\u064a\u0627\u0647/i, 'droplet'], [/\bgas\b|\u063a\u0627\u0632/i, 'flame'],
  [/\b(fuel|petrol|gasoline|benzin)|\u0628\u0646\u0632\u064a\u0646|\u0648\u0642\u0648\u062f/i, 'fuel'], [/\b(cloth|shirt)|\u0645\u0644\u0627\u0628\u0633/i, 'shirt'], [/\b(coffee|cafe|caf\u00e9)|\u0642\u0647\u0648\u0629|\u0643\u0627\u0641\u064a\u0647/i, 'coffee'], [/\bshop|\u062a\u0633\u0648\u0642/i, 'bag'],
  [/\b(book|educat|course|study)|\u062a\u0639\u0644\u064a\u0645|\u0643\u062a\u0628|\u062f\u0631\u0627\u0633\u0629/i, 'book'], [/\b(cinema|movie|fun\b|entertain)|\u0633\u064a\u0646\u0645\u0627|\u062a\u0631\u0641\u064a\u0647/i, 'clapper'], [/\b(pets?\b|cats?\b|dogs?\b)|\u062d\u064a\u0648\u0627\u0646/i, 'paw'],
  [/\bbill|\u0641\u0627\u062a\u0648\u0631/i, 'receipt'], [/\b(bus(es)?\b|metro|train\b|transport|transit)|\u0645\u062a\u0631\u0648|\u0642\u0637\u0627\u0631|\u0628\u0627\u0635|\u0645\u0648\u0627\u0635\u0644\u0627\u062a|\u0646\u0642\u0644/i, 'bus'], [/\b(beauty|salon|hair|barber)|\u062d\u0644\u0627\u0642|\u0635\u0627\u0644\u0648\u0646/i, 'scissors'], [/\b(repair|fix)|\u062a\u0635\u0644\u064a\u062d/i, 'wrench']
];
const guessIcon = name => { for (const [re, icon] of ICON_GUESS) if (re.test(name)) return icon; return 'tag'; };
// once: categories that an earlier import left with the plain tag, or gave a wrong icon (transportation got the one for sports)
function fixIcons() {
  if (S.settings.iconFix) return;
  S.settings.iconFix = true;
  let n = 0;
  for (const c of S.categories) {
    if (c.icon !== 'tag' && !(c.icon === 'dumbbell' && /transport/i.test(c.name))) continue;
    const g = guessIcon(c.name);
    if (g !== c.icon && g !== 'tag') { c.icon = g; n++; }
  }
  if (n) persist(); else write();
}
// palette colors for new categories: unused colors first, the same in the preview and the import
function newCatColors(n) {
  const used = new Set(S.categories.map(c => c.color)), out = [];
  for (let i = 0, k = 0; i < n; i++) {
    let color = PAL.findIndex((x, j) => j !== 13 && !used.has(j));
    if (color < 0) color = (k++ * 5 + 1) % 13;
    used.add(color);
    out.push(color);
  }
  return out;
}
// where each entry goes: an existing period that covers its date, or a new period (by month, or one for all).
// New periods never overlap existing ones. Used by the preview and by the import, so both agree.
function placement(rows, mode) {
  const now = Date.now();
  if (mode === 'current') {
    const c = cur();
    const first = rows.length ? Math.min(...rows.map(r => sod(r.ts))) : null;
    return { into: new Map(rows.length ? [[c.id, rows.slice()]] : []), fresh: [], moveStart: first != null && first < sod(c.start) ? first : null };
  }
  const periods = S.periods.map(p => ({ p, a: sod(p.start), b: p.end == null ? Infinity : sod(p.end) }));
  const into = new Map(), left = [];
  for (const r of rows) {
    const d = sod(r.ts);
    const hit = periods.find(x => x.a <= d && d <= x.b);
    if (hit) { if (!into.has(hit.p.id)) into.set(hit.p.id, []); into.get(hit.p.id).push(r); }
    else left.push(r);
  }
  const groups = new Map();
  for (const r of left) {
    const t = new Date(r.ts), k = mode === 'single' ? 'all' : `${t.getFullYear()}-${t.getMonth()}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  const fresh = [];
  for (const [k, list] of groups) {
    list.sort((x, y) => x.ts - y.ts);
    // split where an existing period sits between two entries
    let run = [list[0]];
    const runs = [run];
    for (let i = 1; i < list.length; i++) {
      const a = sod(list[i - 1].ts), b = sod(list[i].ts);
      if (periods.some(x => x.a > a && x.a < b)) { run = [list[i]]; runs.push(run); } else run.push(list[i]);
    }
    for (const rr of runs) {
      const lo = sod(rr[0].ts), hi = sod(rr[rr.length - 1].ts);
      let start = lo, end = hi + DAY - 1;
      if (k !== 'all' && runs.length === 1) {
        const t = new Date(lo), ms = new Date(t.getFullYear(), t.getMonth(), 1).getTime(), me = new Date(t.getFullYear(), t.getMonth() + 1, 1).getTime() - 1;
        if (!periods.some(x => x.a <= me && x.b >= ms)) { start = ms; end = Math.min(me, Math.max(now, end)); }
      }
      fresh.push({ start, end, rows: rr });
    }
  }
  fresh.sort((x, y) => x.start - y.start);
  return { into, fresh };
}
function importPlan() {
  const a = importState;
  const b = buildRows(a);
  const byName = new Map(S.categories.map(c => [c.name.toLowerCase(), c]));
  const newCats = [], seenNew = new Set(), existing = new Set(), catCount = Object.create(null);   // keyed by names from the file
  for (const r of b.rows) {
    const k = r.cat.toLowerCase();
    catCount[k] = (catCount[k] || 0) + 1;
    if (byName.has(k)) existing.add(byName.get(k).name);
    else if (!seenNew.has(k)) { seenNew.add(k); newCats.push(r.cat); }
  }
  // duplicates: same day, amount, currency, category and note as an expense already in the app
  const keyOf = (ts, cents, code, cat, note) => [dateKey(ts), cents, code, cat.toLowerCase(), note.toLowerCase()].join('|');
  const have = new Set();
  for (const p of S.periods) for (const it of p.items) have.add(keyOf(it.ts, it.oc ? it.oa : it.amt, it.oc || p.currency, catName(it.cat), it.note));
  let dups = 0;
  const fresh = b.rows.filter(r => { const k = keyOf(r.ts, r.cents, r.code, r.cat, r.note); if (have.has(k)) { dups++; return false; } return true; });
  const place = placement(fresh, a.mode);
  // entries in another currency need an exchange rate
  const target = new Map();
  for (const [pid, list] of place.into) for (const r of list) target.set(r, byId(pid).currency);
  for (const np of place.fresh) {
    const cnt = {};
    for (const r of np.rows) cnt[r.code] = (cnt[r.code] || 0) + 1;
    np.currency = cnt[mainCur()] ? mainCur() : Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0];
    for (const r of np.rows) target.set(r, np.currency);
  }
  const noRate = {};
  for (const r of fresh) { const t = target.get(r); if (r.code !== t && !getRate(r.code, t)) noRate[r.code] = (noRate[r.code] || 0) + 1; }
  return Object.assign(b, { newCats, catCount, existing: Array.from(existing), dups, fresh, place, target, noRate,
    first: b.rows.length ? b.rows[0].ts : null, last: b.rows.length ? b.rows[b.rows.length - 1].ts : null });
}
PAGES.importer = () => {
  const last = S.settings.imports[S.settings.imports.length - 1];
  const ok = (t, s) => `<div class="row set"><span class="okc">${ic('ccheck', 20, 2.2)}</span><span class="row-b"><span class="row-t">${t}</span><span class="row-s">${s}</span></span></div>`;
  return navBar('') + bigTitle('Import') +
    `<button class="drop" data-act="importPick"><span class="drop-ic">${ic('upload', 26, 2.2)}</span><b>Choose a file</b><span>CSV or PDF from Files, iCloud Drive<br>or an email attachment</span></button>` +
    groupLabel('Works with') + `<div class="list">${ok('CSV file', 'Best and most reliable')}${ok('PDF file', 'Only if it has real text, not a scan or photo')}</div>` +
    groupLabel('How it works') + `<div class="steps"><div class="stp"><span class="n">1</span><div class="tx">Pick the file you exported from your old app</div></div>
      <div class="stp"><span class="n">2</span><div class="tx">Check the preview: entries, dates and categories</div></div>
      <div class="stp"><span class="n">3</span><div class="tx">Import. Entries go into your current period, so they show on Home (or by month, if you choose). Categories that aren\u2019t in the app yet are created with the same names as in your file. You can undo it later here.</div></div></div>` +
    (last ? groupLabel('Last import') + `<div class="list"><div class="row set"><span class="row-b"><span class="row-t">${esc(last.file || 'File')}</span><span class="row-s">${plural(last.count, 'entry', 'entries')} \u00b7 ${fMDY(last.at)}</span></span>
      <button class="btn sm plain red" data-act="importUndo" data-id="${esc(last.id)}">Undo import</button></div></div>` : '');
};
async function importFile(file) {
  const name = file.name || 'file';
  const isPdf = /\.pdf$/i.test(name) || file.type === 'application/pdf';
  const fail = (t, x) => `${head(t, x)}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`;
  const entry = openSheet(`${head(isPdf ? 'Reading the PDF\u2026' : 'Reading the file\u2026')}<div class="spinner"></div>`, { kind: 'reading' });
  if (/\.(xlsx|xls|numbers|ods)$/i.test(name)) {
    if (entry.alive) entry.el.innerHTML = fail('This is a spreadsheet file', 'In your old app choose to export as CSV. Or open this file in Numbers or Excel and export it as CSV, then import that.');
    return;
  }
  if (file.size > MAX_FILE) { if (entry.alive) entry.el.innerHTML = fail('That file is too big', 'Export a shorter range of dates from your old app and try again.'); return; }
  let rows;
  try {
    rows = isPdf ? await pdfRows(file) : parseCSV(await readText(file));
  } catch (e) {
    if (entry.alive) entry.el.innerHTML = fail('Couldn\u2019t read that file', esc(e && e.message && /PDF reader/.test(e.message) ? e.message : isPdf ? 'This PDF has no readable text (it may be a scan or a photo), or it\u2019s protected. Try exporting CSV from your old app.' : 'Make sure it\u2019s a CSV file.'));
    return;
  }
  let a = null;
  try { a = analyze(rows, name); } catch (e) { console.error(e); }
  if (!a || a.error) {
    if (entry.alive) entry.el.innerHTML = `${head('No expenses found', a && a.error === 'amount' ? 'I found dates but no amounts in this file.' : a && a.error === 'date' ? 'I couldn\u2019t find a column with dates in this file.' : 'The file looks empty.')}
      <p class="fn">Try exporting it as CSV with a date and an amount on every row.</p><div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`;
    return;
  }
  importState = a;
  const plan = importPlan();
  if (!plan.rows.length) {
    if (entry.alive) entry.el.innerHTML = fail('No expenses found', plan.incomeSkipped || plan.transfers ? 'The file only has income or transfers.' : 'The file has rows, but none with both a date and an amount.');
    return;
  }
  closeSheet(entry);
  go('preview');
  // foreign amounts need exchange rates: get them now if they're missing
  if (Object.keys(plan.noRate).length && S.settings.rateAuto) refreshRates(true).then(() => { if (topPage() && topPage().page === 'preview') refresh(); }).catch(() => {});
}
PAGES.preview = () => {
  const a = importState;
  if (!a) return null;
  const plan = importPlan();
  const colName = k => a.col[k] >= 0 ? (a.header ? `column \u201c${esc(a.header[a.col[k]])}\u201d` : `column ${a.col[k] + 1}`) : null;
  const rowsFound = [['Date', colName('date')], ['Amount', colName('amount')], ['Category', colName('category')], ['Note', colName('note')], ['Currency', colName('currency')]];
  if (a.col.type >= 0) rowsFound.push(['Type', colName('type')]);
  let h = navBar('') + bigTitle('Preview');
  h += `<div class="filec"><span class="fi">${/\.pdf$/i.test(a.fileName) ? 'PDF' : 'CSV'}</span><span><b>${esc(a.fileName)}</b><span>${plural(plan.rows.length, 'expense')}${plan.first ? ` \u00b7 ${rangeLabel(plan.first, plan.last)}` : ''}</span></span></div>`;
  // every row of the file is accounted for
  const lines = [[`Rows in the file`, plan.total], ['Expenses found', plan.rows.length]];
  if (plan.dups) lines.push(['Already in the app (skipped)', plan.dups]);
  if (plan.incomeSkipped) lines.push([`Income (skipped)`, plan.incomeSkipped]);
  if (plan.transfers) lines.push(['Transfers (skipped)', plan.transfers]);
  if (plan.bad) lines.push(['No date or amount (skipped)', plan.bad]);
  lines.push(['Will be imported', plan.fresh.length]);
  h += groupLabel('Summary') + `<div class="list">${lines.map(([k, v], i) => `<div class="row set"><span class="row-b"><span class="row-t">${k}</span></span><span class="row-v${i === lines.length - 1 ? ' ink' : ''}">${v.toLocaleString('en-US')}</span></div>`).join('')}</div>`;
  const nr = Object.keys(plan.noRate);
  if (nr.length) h += `<p class="warn">${nr.map(c => `${plural(plan.noRate[c], 'entry', 'entries')} in ${esc(c)}`).join(', ')} need an exchange rate, which isn\u2019t loaded yet. Connect to the internet (rates load automatically), or set the rate in Settings \u203a Exchange rates. Without a rate they\u2019re skipped.</p>`;
  h += groupLabel('Found in your file') + `<div class="list">${rowsFound.map(([k, v]) => `<div class="row set"><span class="${v ? 'okc' : 'nok'}">${ic(v ? 'ccheck' : 'minus', 18, 2.2)}</span><span class="row-b"><span class="row-t">${k}</span></span><span class="row-v">${v || (k === 'Currency' ? `all ${esc(a.fileCur)}` : k === 'Category' ? 'all \u201cOther\u201d' : 'none')}</span></div>`).join('')}</div>`;
  if (a.col.currency < 0) h += `<div class="list mt"><button class="row set" data-act="importCur"><span class="row-b"><span class="row-t">Currency of the amounts</span></span><span class="row-v">${esc(a.fileCur)}</span>${chev()}</button></div>`;
  if (a.numericDates) h += `<div class="list mt"><div class="row set"><span class="row-b"><span class="row-t">Dates are</span><span class="row-s">e.g. ${esc(a.body.find(r => r[a.col.date])[a.col.date])}</span></span>
    <div class="seg sm">${[['dmy', 'Day/Month'], ['mdy', 'Month/Day']].map(([k, l]) => `<button data-act="importOrder" data-v="${k}" aria-pressed="${a.order === k}">${l}</button>`).join('')}</div></div></div>`;
  const colors = newCatColors(plan.newCats.length);
  if (plan.newCats.length) h += groupLabel(`New categories (${plan.newCats.length}, same names as your file)`) + `<div class="chips">${plan.newCats.map((n, i) => `<span class="chp"><i style="background:${PAL[colors[i]][1]}"></i><bdi>${esc(n)}</bdi> <small class="cnt">${plan.catCount[n.toLowerCase()]}</small></span>`).join('')}</div>`;
  if (plan.existing.length) h += footNote(`Matched to categories already in the app: ${plan.existing.map(esc).join(', ')}.`);
  h += groupLabel('Put the entries into') + `<div class="seg">${[['current', 'Current period'], ['monthly', 'By month'], ['single', 'One period']].map(([k, l]) => `<button data-act="importMode" data-v="${k}" aria-pressed="${a.mode === k}">${l}</button>`).join('')}</div>`;
  if (a.mode === 'current') {
    const c = cur();
    let t = `All ${plural(plan.fresh.length, 'entry', 'entries')} go into your current period, so they show on Home, like you added them one by one.`;
    if (plan.place.moveStart) t += ` Its start date moves from ${fMDY(c.start)} to <b>${fMDY(plan.place.moveStart)}</b>.`;
    const overlap = plan.place.moveStart ? savedList().filter(p => p.end >= plan.place.moveStart).length : 0;
    if (overlap) t += ` ${overlap === 1 ? '1 past period has' : `${overlap} past periods have`} dates inside that range.`;
    h += footNote(t);
  } else {
    const inExisting = Array.from(plan.place.into.values()).reduce((n, l) => n + l.length, 0);
    const parts = [];
    if (inExisting) parts.push(`${plural(inExisting, 'entry', 'entries')} go into ${plural(plan.place.into.size, 'period')} you already have`);
    if (plan.place.fresh.length) parts.push(`${plan.place.fresh.length === 1 ? '1 new period is' : `${plan.place.fresh.length} new periods are`} created${plan.place.fresh.length > 1 ? ` (${shortRange(plan.place.fresh[0].start, plan.place.fresh[plan.place.fresh.length - 1].end)})` : ''}`);
    if (parts.length) h += footNote(parts.join('. ') + '.');
  }
  if (plan.signMode === 'neg' || a.includePositive) h += `<div class="info"><p>${a.includePositive ? 'Positive amounts are imported as expenses too.' : 'Your file has minus and plus amounts: minus = expense, plus = income (skipped).'}</p><button class="lnk sm" data-act="importPos">${a.includePositive ? 'Skip positive amounts (income)' : 'Import positive amounts too'}</button></div>`;
  h += groupLabel('First entries') + `<div class="list">${plan.rows.slice(0, 5).map(r => `<div class="row set"><span class="row-b"><span class="row-t"><bdi>${esc(r.note || r.cat)}</bdi></span><span class="row-s"><bdi>${esc(r.cat)}</bdi> \u00b7 ${fMDY(r.ts)}</span></span><span class="row-v ink">${money(r.cents, r.code)} ${esc(r.code)}</span></div>`).join('')}</div>`;
  h += `<button class="btn mt" data-act="importGo" ${plan.fresh.length ? '' : 'disabled'}>${plan.fresh.length ? `Import ${plural(plan.fresh.length, 'entry', 'entries')}` : 'Nothing new to import'}</button><div class="pad-b"></div>`;
  return h;
};
function doImport() {
  const a = importState;
  if (!a) return;
  const plan = importPlan();
  if (!plan.fresh.length) return;
  const before = snapshot(), impId = 'i' + uid();
  const byName = new Map(S.categories.map(c => [c.name.toLowerCase(), c]));
  const created = [];
  const colors = newCatColors(plan.newCats.length);
  const colorOf = new Map(plan.newCats.map((n, i) => [n.toLowerCase(), colors[i]]));
  const catFor = name => {
    const k = name.toLowerCase();
    if (byName.has(k)) return byName.get(k).id;
    const color = colorOf.has(k) ? colorOf.get(k) : 1;
    const c = { id: 'c' + uid(), name, icon: guessIcon(name), color, hidden: false };
    const oi = S.categories.findIndex(x => x.id === 'other');
    S.categories.splice(oi < 0 ? S.categories.length : oi, 0, c);
    byName.set(k, c); created.push(c.id);
    return c.id;
  };
  let added = 0, noRate = 0;
  const now = Date.now();
  const place = (p, r) => {
    const it = { id: uid(), c: now + added, cat: catFor(r.cat), note: r.note, ts: r.ts, imp: impId };
    if (r.code === p.currency) it.amt = r.cents;
    else {
      const rt = getRate(r.code, p.currency);
      if (!rt) { noRate++; return; }
      Object.assign(it, { amt: Math.max(1, Math.round(r.cents * rt.rate)), oc: r.code, oa: r.cents, rate: rt.rate });
    }
    p.items.push(it); added++;
  };
  let startWas = null, startPid = null;
  if (plan.place.moveStart) { const c = cur(); startWas = c.start; startPid = c.id; c.start = plan.place.moveStart; }
  for (const [pid, list] of plan.place.into) { const p = byId(pid); for (const r of list) place(p, r); }
  let newPeriods = 0;
  for (const np of plan.place.fresh) {
    const p = { id: uid(), name: a.mode === 'single' ? 'Imported' : '', start: np.start, end: np.end, currency: np.currency, items: [], imp: impId };
    for (const r of np.rows) place(p, r);
    if (p.items.length) { S.periods.push(p); newPeriods++; }
  }
  S.periods.sort((x, y) => x.start - y.start);
  S.settings.imports.push({ id: impId, at: now, file: a.fileName, count: added, periods: newPeriods, cats: created, startWas, startPid });
  S.settings.imports = S.settings.imports.slice(-10);
  persist();
  importState = null;
  ui.stack = ui.stack.filter(x => x.page !== 'preview');
  render();
  window.scrollTo(0, 0);
  withUndo(`Imported ${plural(added, 'entry', 'entries')}${noRate ? ` (${noRate} skipped: no exchange rate)` : ''}`, before);
}
function undoImport(id) {
  const rec = S.settings.imports.find(x => x.id === id);
  if (!rec) return;
  confirmSheet({
    title: 'Undo this import?', text: `Removes the ${plural(rec.count, 'entry', 'entries')} it added${rec.periods ? ` and its ${plural(rec.periods, 'period')}` : ''}. Expenses you added yourself stay.`, ok: 'Undo import', danger: true,
    onOk: () => {
      const before = snapshot();
      for (const p of S.periods) p.items = p.items.filter(it => it.imp !== id);
      S.periods = S.periods.filter(p => !(p.imp === id && !p.items.length));
      // the import moved the current period's start date back: put it back (not after an expense still in it)
      const sp = rec.startWas && byId(rec.startPid);
      if (sp) sp.start = Math.min(rec.startWas, ...sp.items.map(it => sod(it.ts)));
      const inUse = new Set();
      for (const p of S.periods) for (const it of p.items) inUse.add(it.cat);
      S.categories = S.categories.filter(c => !(rec.cats || []).includes(c.id) || inUse.has(c.id));
      S.settings.imports = S.settings.imports.filter(x => x.id !== id);
      persist(); render();
      withUndo('Import removed', before, true);
    }
  });
}

/* ---------------- PDF reports (data for pdf-report.js) ---------------- */
let pdfLib = null, pdfFile = null;
function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.async = false;
    s.onload = () => res();
    s.onerror = () => rej(new Error('Couldn\u2019t load ' + src + '. Open the app once while online, then try again.'));
    document.head.appendChild(s);
  });
}
function loadPdfLib() {
  if (!pdfLib) pdfLib = loadScript('pdf.js').catch(e => { pdfLib = null; throw e; });
  return pdfLib;
}
const cardInfo = () => ({ colors: CARD_HEX[S.settings.cardColor] || CARD_HEX.sapphire, light: lightCard(S.settings.cardColor) });
const catRowsPdf = (cats, total, code) => cats.map(x => { const c = catById(x.id); return { name: c.name, color: catSolid(c), amount: money(x.amt, code, { fixed: true }), pct: pctStr(x.amt, total), frac: total ? x.amt / total : 0 }; });
function daysPdf(rows, code) {
  const days = [];
  let g = null;
  for (const { it } of rows.slice().sort((a, b) => a.it.ts - b.it.ts || a.it.c - b.it.c)) {
    const k = sod(it.ts);
    if (!g || g.k !== k) { g = { k, label: sp(DF.wdy.format(k)), sum: 0, items: [] }; days.push(g); }
    g.sum += it.amt;
    const c = catById(it.cat);
    g.items.push({ cat: c.name, color: catSolid(c), note: it.note, amount: money(it.amt, code, { fixed: true }), orig: it.oc ? `${money(it.oa, it.oc)} ${it.oc}` : '' });
  }
  days.forEach(x => { x.total = money(x.sum, code, { fixed: true }) + ' ' + code; });
  return days;
}
// bars for a list of days: one bar a day, a week, or a month, depending on how many days there are
function chartPdf(list, dayMap, code, avg, accent = (CARD_HEX[S.settings.cardColor] || CARD_HEX.sapphire)[1]) {
  const bar = (label, v) => ({ label, value: v, full: money(v, code, { avg: true }), short: compact(v, code), color: accent });
  const days = list.length;
  if (days <= 31) {
    const f = new Date(list[0]);
    return { title: 'Day by day', note: days > 16 ? `${MONTHS[f.getMonth()]} ${f.getDate()} onward` : '', bars: list.map((d, i) => bar(days <= 16 || i % 2 === 0 ? String(new Date(d).getDate()) : '', dayMap[d] || 0)), avg, avgLabel: money(avg, code, { avg: true }) };
  }
  if (days <= 7 * 20) {
    const w = new Array(Math.ceil(days / 7)).fill(0);
    list.forEach((d, i) => { w[Math.floor(i / 7)] += dayMap[d] || 0; });
    return { title: 'By week', note: days % 7 ? `The last week has ${plural(days % 7, 'day')}` : '', bars: w.map((v, i) => bar('W' + (i + 1), v)) };
  }
  const vals = new Map();
  for (const d of list) { const t = new Date(d), k = t.getFullYear() * 12 + t.getMonth(); vals.set(k, (vals.get(k) || 0) + (dayMap[d] || 0)); }
  const keys = Array.from(vals.keys()).sort((x, y) => x - y).slice(-24);
  return { title: 'By month', note: '', bars: keys.map(k => bar(MONTHS[k % 12], vals.get(k))) };
}
function highlightsPdf(st, rows, code) {
  const out = [];
  if (st.hiDay) out.push({ label: 'Highest day', value: `${fMD(st.hiDay.ts)} \u00b7 ${money(st.hiDay.amt, code, { avg: true })} ${code}` });
  const big = rows.slice().sort((a, b) => b.it.amt - a.it.amt)[0];
  if (big) out.push({ label: 'Biggest expense', value: `${big.it.note || catName(big.it.cat)} \u00b7 ${money(big.it.amt, code, { avg: true })} ${code}` });
  if (st.cats[0]) out.push({ label: 'Top category', value: `${catName(st.cats[0].id)} \u00b7 ${pctStr(st.cats[0].amt, st.total)}` });
  return out;
}
const footerText = () => `My Spending \u00b7 made ${fMDY(Date.now())}`;
function periodPdfData(p) {
  const st = stats(p), c = p.currency, isCur = p.end == null;
  const rows = p.items.map(it => ({ it, p }));
  const title = pReportTitle(p);
  return {
    kind: 'period', docTitle: `My Spending \u2014 ${title}`, card: cardInfo(),
    bannerTitle: isCur ? 'Spending report' : title, bannerSub: `${rangeLabel(p.start, st.end)}${isCur ? ' \u00b7 in progress' : ''}`, contTitle: title,
    total: money(st.total, c), currency: c,
    stats: [{ label: 'Start date', value: fMDY(p.start) }, { label: 'Days', value: String(st.days) }, { label: 'Entries', value: String(st.count) },
      { label: 'Daily average', value: `${money(st.avg, c, { avg: true })} ${c}` }],
    categories: catRowsPdf(st.cats, st.total, c),
    chart: chartPdf(dayListOf(p, st), st.dayMap, c, st.avg),
    highlights: highlightsPdf(st, rows, c),
    days: daysPdf(rows, c), footer: footerText()
  };
}
function rangePdfData(from, to, cats) {
  const code = mainCur(), r = rangeData(from, to, cats, code);
  const catTxt = cats && cats.length ? cats.map(catName).join(', ') : 'All categories';
  return {
    kind: 'range', docTitle: `My Spending \u2014 ${rangeLabel(from, to)}`, card: cardInfo(),
    bannerTitle: 'Spending report', bannerSub: rangeLabel(from, to), contTitle: rangeLabel(from, to),
    total: money(r.total, code), currency: code,
    stats: [{ label: 'Days', value: String(r.days) }, { label: 'Entries', value: String(r.count) }, { label: 'Daily average', value: `${money(r.avg, code, { avg: true })} ${code}` },
      { label: 'Categories', value: cats && cats.length ? String(cats.length) : 'All' }],
    categories: catRowsPdf(r.cats, r.total, code),
    chart: chartPdf(Array.from({ length: r.days }, (x, i) => sod(addDays(r.from, i))), r.dayMap, code, r.avg),
    highlights: highlightsPdf({ hiDay: r.hiDay, cats: r.cats, total: r.total }, r.rows, code).concat(cats && cats.length ? [] : []),
    days: daysPdf(r.rows, code), footer: `${footerText()} \u00b7 ${catTxt}${r.other ? ` \u00b7 ${plural(r.other, 'expense')} in other currencies not included` : ''}`
  };
}
function yearPdfData(y, code) {
  const ys = yearStats(y, code);
  const accent = (CARD_HEX[S.settings.cardColor] || CARD_HEX.sapphire)[1];
  const periods = S.periods.filter(p => p.currency === code && yearOf(p.start) <= y && yearOf(p.end == null ? Date.now() : p.end) >= y && p.items.length).sort((a, b) => a.start - b.start);
  const hl = [];
  if (ys.hiM >= 0) hl.push({ label: 'Biggest month', value: `${MONTHS_LONG[ys.hiM]} \u00b7 ${money(ys.months[ys.hiM], code, { avg: true })} ${code}` });
  if (ys.loM >= 0) hl.push({ label: 'Lowest month', value: `${MONTHS_LONG[ys.loM]} \u00b7 ${money(ys.months[ys.loM], code, { avg: true })} ${code}` });
  if (ys.cats[0]) hl.push({ label: 'Top category', value: `${catName(ys.cats[0].id)} \u00b7 ${pctStr(ys.cats[0].amt, ys.total)}` });
  return {
    kind: 'year', docTitle: `My Spending \u2014 ${y} review`, card: cardInfo(),
    bannerTitle: `${y} review`, bannerSub: y === thisYear() ? `Jan 1 \u2013 ${fMDY(Date.now())}` : `Jan 1 \u2013 Dec 31, ${y}`, contTitle: `${y} review`,
    total: money(ys.total, code), currency: code,
    stats: [{ label: 'Entries', value: ys.count.toLocaleString('en-US') }, { label: 'Daily average', value: `${money(ys.avg, code, { avg: true })} ${code}` },
      { label: 'Monthly average', value: `${money(ys.monthAvg, code, { avg: true })} ${code}` }, { label: 'Periods', value: String(periods.length) }],
    categories: catRowsPdf(ys.cats, ys.total, code),
    chart: { title: 'By month', note: '', bars: ys.months.map((v, i) => ({ label: MONTHS[i], value: v, full: money(v, code, { avg: true }), short: compact(v, code), color: accent })) },
    highlights: hl,
    table: periods.length ? {
      title: 'Periods', note: `Amounts in ${code}`,
      cols: [{ label: 'Period', x: 40, w: 190 }, { label: 'Dates', x: 236, w: 150, mut: true }, { label: 'Total', x: 392, w: 75, align: 'right', bold: true }, { label: 'Per day', x: 475, w: 80, align: 'right' }],
      rows: periods.map(p => { const s2 = stats(p); return { cells: [pTitle(p), shortRange(p.start, s2.end), money(s2.total, code), money(s2.avg, code, { avg: true })] }; })
    } : null,
    footer: footerText()
  };
}
function comparePdfData(pg) {
  const pa = byId(pg.a), pb = byId(pg.b);
  const full = [stats(pa), stats(pb)], lim = pg.same ? Math.min(full[0].days, full[1].days) : 0;
  const A = lim ? stats(pa, Date.now(), lim) : full[0], B = lim ? stats(pb, Date.now(), lim) : full[1];
  const code = pa.currency;
  const chip = (a, b) => {
    if (!b) return { text: a ? 'new' : '\u2013', bg: '#F0F0F3', color: '#8A8A90' };
    const p = Math.round((a - b) / b * 100);
    return { text: `${p > 0 ? '+' : ''}${p}%`, bg: p > 0 ? '#FFECEA' : p < 0 ? '#E5F6EA' : '#F0F0F3', color: p > 0 ? '#C9261B' : p < 0 ? '#18803F' : '#8A8A90' };
  };
  const d = A.total - B.total;
  const ids = Array.from(new Set(A.cats.map(x => x.id).concat(B.cats.map(x => x.id))));
  const va = id => (A.cats.find(x => x.id === id) || { amt: 0 }).amt, vb = id => (B.cats.find(x => x.id === id) || { amt: 0 }).amt;
  ids.sort((x, y2) => va(y2) - va(x) || vb(y2) - vb(x));
  return {
    kind: 'compare', docTitle: `My Spending \u2014 ${pTitle(pa)} vs ${pTitle(pb)}`, card: cardInfo(),
    bannerTitle: 'Comparison', bannerSub: `${pTitle(pa)} vs ${pTitle(pb)}${lim ? ` \u00b7 first ${plural(lim, 'day')}` : ''}`, contTitle: 'Comparison',
    totalLabel: 'Difference', total: `${d > 0 ? '+' : d < 0 ? '\u2212' : ''}${money(Math.abs(d), code)}`, currency: code,
    a: { name: pTitle(pa), total: money(A.total, pa.currency), currency: pa.currency }, b: { name: pTitle(pb), total: money(B.total, pb.currency), currency: pb.currency },
    result: d ? { up: d > 0, text: `You spent ${money(Math.abs(d), code)} ${code} ${d > 0 ? 'more' : 'less'} in ${pTitle(pa)}${B.total ? ` (${d > 0 ? '+' : '\u2212'}${Math.abs(Math.round(d / B.total * 100))}%)` : ''}` } : null,
    table: { title: 'At a glance', note: '', cols: [{ label: '', x: 40, w: 170 }, { label: 'A', x: 215, w: 120, bold: true }, { label: 'B', x: 340, w: 120 }, { label: 'Change', x: 470, w: 85, align: 'right' }],
      rows: [
        { cells: ['Daily average', money(A.avg, code, { avg: true }), money(B.avg, pb.currency, { avg: true }), chip(A.avg, B.avg)] },
        { cells: ['Entries', String(A.count), String(B.count), chip(A.count, B.count)] },
        { cells: ['Days', String(A.days), String(B.days), { text: '\u2013', bg: '#F0F0F3', color: '#8A8A90' }] },
        { cells: ['Highest day', A.hiDay ? `${fMD(A.hiDay.ts)} \u00b7 ${compact(A.hiDay.amt, code)}` : '\u2013', B.hiDay ? `${fMD(B.hiDay.ts)} \u00b7 ${compact(B.hiDay.amt, pb.currency)}` : '\u2013', A.hiDay && B.hiDay ? chip(A.hiDay.amt, B.hiDay.amt) : { text: '\u2013', bg: '#F0F0F3', color: '#8A8A90' }] }
      ] },
    catTable: { title: 'By category', note: 'highest first', cols: [{ label: 'Category', x: 40, w: 170 }, { label: 'A', x: 215, w: 120, bold: true }, { label: 'B', x: 340, w: 120 }, { label: 'Change', x: 470, w: 85, align: 'right' }],
      rows: ids.map(id => ({ color: catSolid(catById(id)), cells: [catName(id), money(va(id), code), money(vb(id), pb.currency), chip(va(id), vb(id))] })) },
    footer: footerText()
  };
}
function exportPdf(makeData, fileName) {
  const entry = openSheet(`${head('Preparing your report\u2026')}<div class="spinner" role="progressbar" aria-label="Preparing the PDF"></div>`, { kind: 'pdf' });
  loadPdfLib()
    .then(() => window.MySpendingPDF.build(makeData()))
    .then(res => {
      if (!entry.alive) return;
      pdfFile = { blob: res.blob, name: fileName };
      entry.el.innerHTML = `${head('Your report is ready')}
        <div class="filec in-sheet"><span class="fi pdf">PDF</span><span><b>${esc(fileName)}</b><span>${plural(res.pages, 'page')} \u00b7 ${Math.max(1, Math.round(res.blob.size / 1024))} KB</span></span></div>
        <div class="sh-acts"><button class="btn" data-act="pdfShare">${ic('share', 18, 2)}Save or share PDF</button><button class="btn plain" data-act="close">Done</button></div>
        <p class="fn center">Choose \u201cSave to Files\u201d to keep it on your ${deviceName()} or in iCloud Drive, or send it to any app.</p>`;
    })
    .catch(e => {
      if (window.console) console.error(e);
      if (!entry.alive) return;
      entry.el.innerHTML = `${head('Couldn\u2019t create the PDF', esc((e && e.message) || String(e)))}<div class="sh-acts"><button class="btn" data-act="close">Close</button></div>`;
    });
}

/* ---------------- My Ledger: one debt book per person ----------------
 * S.ledger = { books: [{ id, name, col (index into PAL), c, u }],
 *              entries: [{ id, b (book id), dir: 'out' = I gave them | 'in' = they gave me, amt (cents), cur, note, ts (noon), c, u,
 *                          paid? (cents given back so far), pd? (when all of it was given back) }] }
 * Totals are in US dollars. IQD always goes through USD, at the market rate (IQWealth) or the Iraqi card rate. */
const LEDGER_LOOKS = [['wallet', 'Wallet passes', 'Colored passes, stacked like your categories'], ['notebook', 'Notebook', 'An open notebook: their page and yours'],
  ['balance', 'Balance bar', 'A clean list with a bar for each person'], ['tiles', 'Tiles', 'A colored tile for each person']];
const BOOK_COLS = [8, 4, 2, 6, 0, 9, 3, 7, 5, 10, 1, 11, 12];
const LEDGER_COLORS = [['black', 'Black']].concat(CARD_COLORS);
const CUR_NAMES = { EGP: 'Egyptian pound', USD: 'US dollar', IQD: 'Iraqi dinar', EUR: 'Euro', GBP: 'British pound', SAR: 'Saudi riyal', AED: 'UAE dirham', TRY: 'Turkish lira', JOD: 'Jordanian dinar', KWD: 'Kuwaiti dinar' };

/* ---- the dinar's market rate (IQWealth, iraqsm.com: free with credit, 60 minutes late) ---- */
const IQD_SOURCES = [
  { url: 'https://iraqsm.com/data/fx.json', parse: j => j && j.parallel ? { buy: +j.parallel.buy, sell: +j.parallel.sell, pub: Date.parse(j.parallel.publishedAt) || 0, off: j.official ? num(j.official.cbi) : 0 } : null }
];
// where the dinar rate in use comes from: the market (IQWealth), your own rate, or the online rates
function iqdKind() { if (iqdMine()) return 'Yours'; if (iqdMarket()) return 'Market'; const r = getRate('USD', 'IQD'); return r && r.kind === 'manual' ? 'Yours' : 'Online'; }
let iqdJob = null;
function refreshIqd(force = false) {
  const q = S.settings.iqd;
  if (!force && q && Date.now() - q.at < 3 * 3600e3) return Promise.resolve(q);
  if (iqdJob) return iqdJob;
  iqdJob = (async () => {
    for (const src of IQD_SOURCES) {
      try {
        const r = src.parse(await fetchJSON(src.url, 8000));
        if (!r || !(r.buy > 0) || !(r.sell > 0)) continue;
        const mid = Math.round((r.buy + r.sell) / 2 * 100) / 100;
        if (mid < 300 || mid > 10000) continue;
        S.settings.iqd = { mid, buy: r.buy, sell: r.sell, pub: r.pub, off: r.off, at: Date.now(), src: 'IQWealth' };
        write();
        return S.settings.iqd;
      } catch (e) { /* try the next source */ }
    }
    throw new Error('offline');
  })().finally(() => { iqdJob = null; donFill(); });     // without a market rate, the online one is used
  return iqdJob;
}
// get the exchange rates that are missing or old, quietly; the open screen shows them when they arrive
function loadRates() {
  if (!S || !S.periods.length) return;
  limFill();
  const had = S.settings.iqd, hadR = S.settings.rates;
  const show = () => { if (ui.deck !== 'spend' || (topPage() && ['book', 'don', 'limit', 'limits'].includes(topPage().page))) refresh(); };
  if (S.settings.rateAuto) refreshRates().then(r => { if (r !== hadR) show(); }).catch(() => {});
  refreshIqd().then(q => { if (q !== had) show(); }).catch(() => {});
}
const iqdMarket = () => { const q = S.settings.iqd; return q && q.mid > 0 ? q.mid : 0; };
const iqdMine = () => { const v = +S.settings.iqdMine; return v >= 100 ? v : 0; };
// IQD for 1 USD: the market rate, else your own rate, else the online one
function iqdRate() { const y = iqdMine(); if (y) return y; const m = iqdMarket(); if (m) return m; const r = getRate('USD', 'IQD'); return r ? r.rate : 0; }
// how many of `code` make 1 USD (0 when unknown)
function perUsd(code) { if (code === 'USD') return 1; if (code === 'IQD') return iqdRate(); const r = getRate('USD', code); return r ? r.rate : 0; }
const toUsd = (cents, code) => { const r = perUsd(code); return r ? cents / 100 / r : null; };
const rateFmt = v => nfmt(v, v % 1 ? 1 : 0);
const nfmt = (v, d = 0) => (+v || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
function usdStr(v) { const a = Math.abs(v || 0); return a >= 10 || a === 0 ? nfmt(Math.round(a)) : nfmt(a, 2); }
const parseAmt = s => amtCents(String(s || '').replace(/[^\d.]/g, ''));

/* ---- each expense's value in USD and IQD, kept from the moment it is saved ---- */
// m: 'cash' (IQD at the market rate) or 'card' (the Iraqi card's fixed rate); prev: the rates it was saved with
function fxFor(cents, code, m, prev) {
  const amount = cents / 100;
  const mq = (prev && prev.mq) || iqdRate(), cq = (prev && prev.cq) || S.settings.cardRate;
  const q = m === 'card' ? cq : mq;
  if (!(q > 0) || !(amount > 0)) return null;
  let usd, iqd, ru;
  if (code === 'IQD') { ru = q; usd = amount / q; iqd = amount; }
  else {
    ru = (prev && prev.c === code && prev.ru) || perUsd(code);
    if (!(ru > 0)) return null;
    usd = amount / ru; iqd = usd * q;
  }
  return { m, c: code, ru, mq, cq, usd: Math.round(usd * 100) / 100, iqd: Math.round(iqd) };
}
function addFxText(a, p) {
  const cents = amtCents(a.amt);
  if (!(cents > 0)) return '';
  const it = a.editId ? p.items.find(i => i.id === a.editId) : null;
  if (it && !it.fx) return '';                    // expenses from before keep no USD and IQD values
  const prev = it && it.fx && it.fx.c === a.cur ? it.fx : null;
  const cash = fxFor(cents, a.cur, 'cash', prev), card = fxFor(cents, a.cur, 'card', prev);
  if (!cash && !card) return `<span>No USD rate for ${esc(a.cur)} yet</span>`;
  const was = it ? `<span class="fx-was">${it.fx.m === 'card' ? 'Iraqi card' : 'Cash'}</span> ` : '';
  if (a.cur === 'IQD') return `${was}\u2248 <b>${nfmt(cash ? cash.usd : 0, 2)} USD</b> cash \u00b7 <b>${nfmt(card ? card.usd : 0, 2)} USD</b> Iraqi card`;
  const usd = (cash || card).usd;
  return `${was}${a.cur === 'USD' ? '' : `\u2248 <b>${nfmt(usd, 2)} USD</b> \u00b7 `}IQD <b>${cash ? nfmt(cash.iqd) : '\u2013'}</b> cash \u00b7 <b>${card ? nfmt(card.iqd) : '\u2013'}</b> Iraqi card`;
}
// Details: the period in its own currency, in USD and in IQD
function periodTotals(p, st) {
  const fx = p.items.filter(it => it.fx);
  const n = fx.length;
  if (!n && p.end != null) return '';
  const u = fx.reduce((s, it) => s + it.fx.usd, 0), q = fx.reduce((s, it) => s + it.fx.iqd, 0), c = p.currency;
  const row = (code, sub, val) => `<div class="row"><span class="cb">${esc(code)}</span><span class="row-b"><span class="row-t">${esc(CUR_NAMES[code] || code)}</span><span class="row-s">${sub}</span></span><span class="row-v">${val}</span></div>`;
  let h = groupLabel('Totals') + '<div class="list tot">' + row(c, 'What you spent', `${money(st.total, c)} ${esc(c)}`);
  if (c !== 'USD') h += row('USD', 'Each at its day\u2019s rate', n ? `${nfmt(u, 2)} USD` : '\u2013');
  if (c !== 'IQD') h += row('IQD', 'Via USD, cash or card', n ? `${nfmt(q)} IQD` : '\u2013');
  h += '</div>';
  if (n < st.count) h += footNote(n ? `USD and IQD count ${n} of ${plural(st.count, 'expense')}: the ones added since version 2.3.` : 'USD and IQD count the expenses you add from now on.');
  return h;
}

/* ---- the ledger's data ---- */
const LDG = () => S.ledger || (S.ledger = { books: [], entries: [] });
const bookById = id => LDG().books.find(b => b.id === id);
const entryById = id => LDG().entries.find(e => e.id === id);
const left = e => Math.max(0, e.amt - (e.paid || 0));
const bookGrad = b => { const p = PAL[b.col] || PAL[8]; return `--a:${p[0]};--b:${p[1]}`; };
function nextCol() { const used = new Set(LDG().books.map(b => b.col)); const f = BOOK_COLS.find(c => !used.has(c)); return f == null ? BOOK_COLS[LDG().books.length % BOOK_COLS.length] : f; }
function curOrder(a, b) { const f = S.settings.favorites, ia = f.indexOf(a), ib = f.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || (a < b ? -1 : a > b ? 1 : 0); }
function bookSums(b) {
  const me = {}, them = {};
  for (const e of LDG().entries) {
    if (e.b !== b.id) continue;
    const r = left(e);
    if (!(r > 0)) continue;
    const side = e.dir === 'out' ? me : them;
    side[e.cur] = (side[e.cur] || 0) + r;
  }
  let meU = 0, themU = 0, miss = false;
  for (const c of Object.keys(me)) { const u = toUsd(me[c], c); if (u == null) miss = true; else meU += u; }
  for (const c of Object.keys(them)) { const u = toUsd(them[c], c); if (u == null) miss = true; else themU += u; }
  const lines = o => Object.keys(o).sort(curOrder).map(c => [o[c], c]);
  return { b, me: lines(me), them: lines(them), meU, themU, net: meU - themU, miss };
}
const openBooks = () => LDG().books.filter(b => !b.end);
function sortedBooks() {
  return openBooks().map(bookSums).sort((x, y) => ((y.me.length + y.them.length ? 1 : 0) - (x.me.length + x.them.length ? 1 : 0)) || Math.abs(y.net) - Math.abs(x.net) || x.b.c - y.b.c);
}
function ledgerAll() {
  let getU = 0, giveU = 0;
  const bs = openBooks();
  for (const b of bs) { const s = bookSums(b); getU += s.meU; giveU += s.themU; }
  return { getU, giveU, n: bs.length };
}
// ended books: kept with all their entries, shown under Ended, left out of every total
const endedBooks = () => LDG().books.filter(b => b.end).sort((a, z) => z.end - a.end).map(bookSums);
// the same amount in your other currencies, e.g. "or 116,412 IQD \u00b7 or 3,736 EGP"
function altAmounts(usd) {
  const a = Math.abs(usd), pref = ['IQD', 'EGP'], rank = k => (pref.indexOf(k) + 1) || 9;
  const ks = S.settings.favorites.filter(k => k !== 'USD').sort((x, y) => rank(x) - rank(y)).slice(0, 2);
  return ks.map(k => { const r = perUsd(k); return r ? `${nfmt(Math.round(a * r))} ${esc(k)}` : ''; }).filter(Boolean);
}
// when a book started: the day it was made, or its oldest entry if that is earlier
function bookStart(b) { let t = b.c > 1.5e12 ? b.c : Infinity; for (const e of LDG().entries) if (e.b === b.id && e.ts < t) t = e.ts; return Number.isFinite(t) ? t : Date.now(); }
function netText(x) { return x.net >= 0.005 ? ['You will get back', 'g'] : x.net <= -0.005 ? ['You will give back', 'r'] : [x.me.length + x.them.length ? 'All even' : 'All settled', 'z']; }
const nameOf = (list, k) => (list.find(l => l[0] === k) || list[0])[1];
const brandLabel = w => `<p class="gl brand"><b>my</b>${w}</p>`;
const PERSON_CARDS = [['card', 'Card', 'A colored card with both sides and the net'], ['table', 'Table', 'Each currency in its own row'], ['big', 'Big total', 'The net first, in big numbers']];
const SWAP_ANIMS = [['rise', 'Rise', 'The card behind comes to the front'], ['slide', 'Slide', 'The new card slides in from the side'], ['flip', 'Flip', 'The new card flips down into place'], ['fade', 'Fade', 'A soft fade'], ['off', 'Off', 'No animation']];
const curLines = (lines, sep = '<br>') => lines.length ? lines.map(([c, k]) => `${money(c, k)} <i>${esc(k)}</i>`).join(sep) : '<span class="none">Nothing</span>';

/* ---- the Ledger card on Home ---- */
// the classes of a card color, for the Ledger and Donation cards (which can also be black)
const inkCls = col => (col === 'black' ? 'k-ink' : `k-${col}`) + (lightCard(col) ? ' lt-card' : '');
const ledgerCls = (col = S.settings.ledgerColor) => inkCls(col);
function ledgerNet() {
  const t = ledgerAll(), net = t.getU - t.giveU;
  return { t, net, cls: net >= 0.005 ? 'g' : net <= -0.005 ? 'r' : 'z', label: net >= 0.005 ? 'You will get back' : net <= -0.005 ? 'You will give back' : 'All even' };
}
// one number: what all your books add up to
function ledgerCardHTML(opts = {}) {
  const { t, net, cls, label } = ledgerNet(), tag = opts.act ? 'button' : 'div';
  return `<${tag} class="mc lgc ${ledgerCls(opts.color)}"${opts.act ? ` data-act="${opts.act}"` : ''} aria-label="My ledger. ${label} ${usdStr(net)} US dollars."><span class="holo"></span>
    <span class="mc-lo lg-lo"><b>my</b><br>ledger</span><span class="mc-cp">${plural(t.n, 'book')}</span>
    <span class="lg1 ${cls}"><span class="k">${label}</span><span class="v">${usdStr(net)}<small>USD</small></span></span>
    <span class="lg2f">All your books together, in US dollars</span></${tag}>`;
}
function rateLine() {
  const q = S.settings.iqd, m = iqdRate(), mc = S.settings.mainCurrency;
  const parts = [];
  if (m) parts.push(`<b>1 USD = ${rateFmt(m)} IQD</b> ${iqdKind().toLowerCase()}`);
  if (mc !== 'USD' && mc !== 'IQD') { const r = perUsd(mc); if (r) parts.push(`${rateStr(r)} ${esc(mc)}`); }
  return `<button class="lg-rate" data-act="iqdInfo">${ic('globe', 15, 2)}<span>${parts.join(' \u00b7 ') || 'No dinar rate yet'}</span><span class="src">${iqdMine() ? 'Your rate' : q && q.mid ? 'IQWealth' : 'Rates'}</span></button>`;
}
function ledgerHome(p, st) {
  let h = largeHeader('Ledger', iconBtn('newBook', 'plus', 'New book'));
  let g = `<div class="h-card">${homeCards(p, st)}</div><div class="h-tiles">${rateLine()}</div>`;
  const books = sortedBooks(), ended = endedBooks(), newPill = `<button class="pill" data-act="newBook">${ic('plus', 15, 2.4)}New book</button>`;
  let c = '';
  if (books.length) c += secHead('Books', newPill) + booksHTML(books);
  else if (ended.length) c += secHead('Books', newPill) + footNote('No open books. Tap <b>New book</b> to start one.');
  else c += emptyState('book', 'No books yet', 'Tap <b>+</b> at the top and write a name. Each person gets a book: what you gave them, and what they gave you.');
  if (ended.length) c += secHead('Ended', '<span class="hint">Not in your totals</span>') + `<div class="list ended">${ended.map(endedRow).join('')}</div>`;
  g += `<div class="h-cats">${c}</div>`;
  return h + `<div class="hgrid ledger-home">${g}</div>`;
}

function endedRow(x) {
  const b = x.b, [nt, cls] = netText(x);
  return `<button class="row set ebk" data-act="openBook" data-id="${b.id}"><span class="ebk-dot" style="${bookGrad(b)}"></span><span class="row-b"><span class="row-t">Me &amp; ${esc(b.name)}</span><span class="row-s">Ended ${fDay(b.end)} \u00b7 ${cls === 'z' ? nt.toLowerCase() : `${nt.toLowerCase()} ${usdStr(x.net)} USD`}</span></span>${chev()}</button>`;
}

/* ---- the four looks for the list of books ---- */
function booksHTML(books) {
  const look = S.settings.ledgerLook;
  if (look === 'notebook') return books.map(notebookBook).join('');
  if (look === 'balance') return books.map(balanceBook).join('');
  if (look === 'tiles') return `<div class="tg4">${books.map(tileBook).join('')}<button class="tl new" data-act="newBook">${ic('plus', 22, 2.4)}New book</button></div>`;
  return walletBooks(books);
}
function walletBooks(books) {
  const s = 54, n = books.length;
  const lines = Math.max(1, books[0].me.length, books[0].them.length), H = 168 + 18 * lines;
  const cards = books.map((x, i) => {
    const b = x.b, [nt, cls] = netText(x), nm = esc(b.name);
    if (i === 0) return `<button class="cs pa" data-act="openBook" data-id="${b.id}" style="top:0;height:${H}px;z-index:100;${bookGrad(b)}"><span class="pa-h"><span class="pa-t">Me &amp; ${nm}</span><span class="pa-d">Started ${fDay(bookStart(b))}</span></span>
      <span class="pa-c"><span class="pa-p"><span class="pa-s">${nm} gave you</span><span class="pa-v">${usdStr(x.themU)}<small>USD</small></span><span class="pa-l">${curLines(x.them)}</span></span>
      <span class="pa-p"><span class="pa-s">You gave ${nm}</span><span class="pa-v">${usdStr(x.meU)}<small>USD</small></span><span class="pa-l">${curLines(x.me)}</span></span></span>
      <span class="pa-net ${cls}"><span>${nt}</span>${cls !== 'z' ? `<b>${usdStr(x.net)} USD</b>` : ''}</span></button>`;
    return `<button class="cs" data-act="openBook" data-id="${b.id}" style="top:${H - 150 + s * i}px;z-index:${100 - i};${bookGrad(b)}"><span class="cs-row bt"><span class="cs-nm">Me &amp; ${nm}</span><span class="cs-pc">${nt.toLowerCase()}</span>${cls !== 'z' ? `<span class="cs-am">${usdStr(x.net)}<small>USD</small></span>` : ''}</span></button>`;
  });
  return `<div class="cstack bstack" style="height:${n > 1 ? H - 150 + s * (n - 1) + 150 : H}px">${cards.join('')}</div>`;
}
function notebookBook(x) {
  const b = x.b, [nt, cls] = netText(x), nm = esc(b.name);
  return `<button class="nb2" data-act="openBook" data-id="${b.id}"><span class="nb2-t"><span>Me &amp; ${nm}</span><small>Started ${fDay(bookStart(b))}</small></span><span class="nb2-p">
    <span class="nbp"><span class="nm r">${nm}</span><span class="sb">gave you</span><span class="vv">${usdStr(x.themU)}<small>USD</small></span><span class="ln">${curLines(x.them)}</span></span>
    <span class="nbp rt"><span class="nm g">You</span><span class="sb">gave ${nm}</span><span class="vv">${usdStr(x.meU)}<small>USD</small></span><span class="ln">${curLines(x.me)}</span></span></span>
    <span class="nb2-net"><span>${nt}</span>${cls !== 'z' ? `<b class="${cls}">${usdStr(x.net)} USD</b>` : ''}</span></button>`;
}
function balanceBook(x) {
  const b = x.b, [nt, cls] = netText(x), nm = esc(b.name), o = x.themU, m = x.meU, w = o + m > 0 ? 100 * o / (o + m) : 50;
  const bars = (o > 0 ? `<i class="r" style="width:${Math.max(3, w).toFixed(1)}%"></i>` : '') + (m > 0 ? `<i class="g" style="width:${Math.max(3, 100 - w).toFixed(1)}%"></i>` : '');
  return `<button class="bc" data-act="openBook" data-id="${b.id}"><span class="bc-h"><span class="bc-t">Me &amp; ${nm}<small>Started ${fDay(bookStart(b))}</small></span><span class="bc-net ${cls}"><small>${nt.toLowerCase()}</small>${cls !== 'z' ? `${usdStr(x.net)} USD` : ''}</span></span>
    <span class="bc-bar">${bars}</span><span class="bc-ends"><span class="r">${nm} gave you \u00b7 ${usdStr(o)} USD</span><span class="g">You gave ${nm} \u00b7 ${usdStr(m)} USD</span></span>
    <span class="bc-cur"><span>${curLines(x.them, ' \u00b7 ')}</span><span>${curLines(x.me, ' \u00b7 ')}</span></span></button>`;
}
function tileBook(x) {
  const b = x.b, [nt, cls] = netText(x), nm = esc(b.name);
  return `<button class="tl" data-act="openBook" data-id="${b.id}" style="${bookGrad(b)}"><span class="tl-n">${nm}</span><span class="tl-k">${nt}</span><span class="tl-v">${cls !== 'z' ? usdStr(x.net) : '0'}<small>USD</small></span><span class="tl-s">You gave ${usdStr(x.meU)} \u00b7 ${nm} ${usdStr(x.themU)}</span></button>`;
}
// the card at the top of a person's page, in three styles (Settings > My Ledger > Person card)
function sideLines(lines) {
  const fav = S.settings.favorites.slice(0, 3), m = new Map(lines.map(([v, k]) => [k, v]));
  return fav.concat(lines.map(l => l[1]).filter(k => !fav.includes(k))).map(k => [m.get(k) || 0, k]);
}
function personCard(x) {
  const b = x.b, nm = esc(b.name), [nt, cls] = netText(x), look = S.settings.personCard;
  const amt = (v, k) => (v ? money(v, k) : '\u2013');
  const alt = cls !== 'z' ? altAmounts(x.net) : [];
  const netRow = `<div class="pc-net ${cls}"><div class="pc-n1"><span>${nt}</span>${cls !== 'z' ? `<b>${usdStr(x.net)} USD</b>` : ''}</div>${alt.map(v => `<div class="pc-n1 alt"><i>or</i><b>${v}</b></div>`).join('')}</div>`;
  if (look === 'table') {
    const them = new Map(x.them.map(([v, k]) => [k, v])), me = new Map(x.me.map(([v, k]) => [k, v]));
    const fav = S.settings.favorites.slice(0, 3), keys = fav.concat(Array.from(new Set(x.them.concat(x.me).map(l => l[1]))).filter(k => !fav.includes(k)));
    return `<div class="pc pc-table"><div class="pt-row pt-h"><span></span><span class="r">${nm} gave you</span><span class="g">You gave ${nm}</span></div>
      ${keys.map(k => `<div class="pt-row"><span class="pt-c">${esc(k)}</span><span>${amt(them.get(k), k)}</span><span>${amt(me.get(k), k)}</span></div>`).join('')}
      <div class="pt-row pt-tot"><span>Total in USD</span><span>${usdStr(x.themU)}</span><span>${usdStr(x.meU)}</span></div>${netRow}</div>`;
  }
  const side = lines => sideLines(lines).map(([v, k]) => `${amt(v, k)} <i>${esc(k)}</i>`).join('<br>');
  if (look === 'big') {
    const o = x.themU, m = x.meU, w = o + m > 0 ? 100 * o / (o + m) : 50;
    return `<div class="pc pc-big"><div class="pcb-k ${cls}">${nt}</div><div class="pcb-v ${cls}">${cls === 'z' ? '0' : usdStr(x.net)}<small>USD</small></div>${alt.length ? `<div class="pcb-alt ${cls}">${alt.map(v => `<span><i>or</i> <b>${v}</b></span>`).join('')}</div>` : ''}
      <div class="pcb-bar">${o > 0 ? `<i class="r" style="width:${Math.max(3, w).toFixed(1)}%"></i>` : ''}${m > 0 ? `<i class="g" style="width:${Math.max(3, 100 - w).toFixed(1)}%"></i>` : ''}</div>
      <div class="pcb-ends"><div><span class="r">${nm} gave you</span><b>${usdStr(o)} USD</b><span class="pcb-l">${side(x.them)}</span></div>
      <div class="rt"><span class="g">You gave ${nm}</span><b>${usdStr(m)} USD</b><span class="pcb-l">${side(x.me)}</span></div></div></div>`;
  }
  const col = (label, tot, lines) => `<div class="pc-col"><div class="pc-l">${label}</div><div class="pc-v">${usdStr(tot)}<small>USD</small></div><div class="pc-lines">${sideLines(lines).map(([v, k]) => `<span><b>${amt(v, k)}</b> ${esc(k)}</span>`).join('')}</div></div>`;
  return `<div class="pc pc-card" style="${bookGrad(b)}"><div class="pc-cols">${col(`${nm} gave you`, x.themU, x.them)}${col(`You gave ${nm}`, x.meU, x.me)}</div>${netRow}</div>`;
}

/* ---- one book ---- */
PAGES.book = pg => {
  const b = bookById(pg.id);
  if (!b) return null;
  const x = bookSums(b), nm = esc(b.name);
  let h = navBar('', `<button class="nb-i" data-act="editBook" data-id="${b.id}" aria-label="Rename or delete this book">${ic('pencil', 20, 2)}</button>`);
  h += bigTitle(`Me &amp; ${nm}`) + `<p class="sub-t bk-st">Started ${fDay(bookStart(b))}</p>`;
  if (b.end) h += `<div class="ended-bn"><span>Ended ${fDay(b.end)}. It isn\u2019t counted in your totals.</span><button class="pill" data-act="reopenBook" data-id="${b.id}">Reopen</button></div>`;
  h += personCard(x);
  if (!b.end) h += `<div class="lg-add"><button class="o" data-act="addDebt" data-id="${b.id}" data-dir="in">${ic('plus', 17, 2.8)}${nm} gave me</button><button class="g" data-act="addDebt" data-id="${b.id}" data-dir="out">${ic('plus', 17, 2.8)}I gave ${nm}</button></div>`;
  const es = LDG().entries.filter(e => e.b === b.id).sort((a, z) => z.ts - a.ts || z.c - a.c);
  const open = es.filter(e => left(e) > 0), done = es.filter(e => !(left(e) > 0)).sort((a, z) => (z.pd || 0) - (a.pd || 0));
  if (!es.length) h += footNote(`Nothing written yet. Tap \u201cI gave ${nm}\u201d when you give ${nm} money or pay for them, and \u201c${nm} gave me\u201d when it\u2019s the other way round.`);
  if (open.length) h += secHead('Not settled', '<span class="hint">Tap \u25cb when it comes back</span>') + `<div class="list">${open.map(e => debtRow(e, b)).join('')}</div>`;
  if (done.length) h += secHead('Settled') + `<div class="list">${done.map(e => debtRow(e, b)).join('')}</div>`;
  if (x.miss) h += footNote('Some currencies have no rate yet, so they are left out of the USD totals.');
  if (!b.end) h += `<button class="btn endb end-bk" data-act="endBook" data-id="${b.id}">${ic('check', 17, 2.6)}End this book</button>` + footNote('Ending moves the book to Ended, under your books, and leaves it out of your totals. Nothing is deleted, and you can reopen it.');
  return h + rateNote();
};
function rateNote() {
  const q = S.settings.iqd;
  return footNote(`USD totals use today\u2019s rates.${iqdMine() ? ` Dinar: 1 USD = ${rateFmt(iqdMine())} IQD, your own rate.` : q && q.mid ? ` Dinar: 1 USD = ${rateFmt(q.mid)} IQD, market rate from <a href="https://iraqsm.com/fx" target="_blank" rel="noopener noreferrer">IQWealth (iraqsm.com)</a>.` : ''}`);
}
function debtRow(e, b) {
  const out = e.dir === 'out', l = left(e), done = !(l > 0), nm = esc(b.name);
  const c = done ? ['#AEAEB4', '#7C7C84'] : out ? ['#3DD068', '#1B9A45'] : ['#FF6B6B', '#D93025'];
  const d = new Date(e.ts), who = out ? `I gave ${nm}` : `${nm} gave me`;
  const sub = done ? (out ? `Got it back on ${fDay(e.pd || e.ts)}` : `Gave it back on ${fDay(e.pd || e.ts)}`)
    : e.paid ? `${who} \u00b7 ${money(e.paid, e.cur)} back, ${money(l, e.cur)} left` : who;
  const u = e.cur === 'USD' ? null : toUsd(done ? e.amt : l, e.cur);
  return `<div class="row dbt${done ? ' paid' : ''}"><button class="row-main" data-act="editDebt" data-id="${e.id}"><span class="dbg cc" style="--a:${c[0]};--b:${c[1]}"><b>${d.getDate()}</b><span>${MONTHS[d.getMonth()].toUpperCase()}</span></span>
    <span class="row-b"><span class="row-t">${esc(e.note || (out ? 'Money I gave' : 'Money I got'))}</span><span class="row-s">${sub}</span></span>
    <span class="row-a ${done ? '' : out ? 'pos' : 'neg'}">${money(done ? e.amt : l, e.cur)} ${esc(e.cur)}${u != null ? `<small>\u2248 ${usdStr(u)} USD</small>` : ''}</span></button>
    <button class="stl${done ? ' done' : ''}" data-act="settle" data-id="${e.id}" aria-label="${done ? 'Settled. Tap to undo' : 'Mark as given back'}">${done ? ic('check', 16, 3) : ''}</button></div>`;
}

/* ---- sheets: a book, a debt, giving it back ---- */
let bookFromDebt = false;
function bookSheetHTML(b) {
  return `${grab}<div class="snav"><button class="snav-l" data-act="close">Cancel</button><h2 class="snav-t">${b ? 'Edit book' : 'New book'}</h2><span class="snav-r"><button class="snav-a" data-act="saveBook"${b ? ` data-id="${b.id}"` : ''}>${b ? 'Save' : 'Add'}</button></span></div>
    <div class="dbt-body"><p class="gl">Who is it with?</p><input id="bookName" class="field" type="text" maxlength="40" placeholder="A name, e.g. Ahmed" autocomplete="off" enterkeyhint="done" dir="auto" value="${b ? esc(b.name) : ''}">
    <p class="fn">The book is called \u201cMe &amp; name\u201d.</p>${b ? `<button class="btn ${b.end ? 'sec' : 'endb'} mt2" data-act="${b.end ? 'reopenBook' : 'endBook'}" data-id="${b.id}">${b.end ? 'Reopen this book' : 'End this book'}</button>` : ''}${b ? `<button class="btn red mt2" data-act="delBook" data-id="${b.id}">${ic('trash', 18, 2)}Delete this book</button>` : ''}</div>`;
}
function openBookSheet(b, fromDebt = false) {
  bookFromDebt = fromDebt;
  openSheet(bookSheetHTML(b), { cls: 'lsh', kind: 'book' });
  const i = $('#bookName');
  if (i) {
    i.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); saveBook(b ? b.id : null); } });
    if (!b) setTimeout(() => { if (i.isConnected) i.focus(); }, 350);
  }
}
function saveBook(id) {
  const el = $('#bookName'), name = el ? el.value.trim().slice(0, 40) : '';
  if (!name) { toast('Write a name first.'); return; }
  const before = snapshot();
  let b;
  if (id) { b = bookById(id); if (!b) { closeSheet(); return; } b.name = name; }
  else { b = { id: uid(), name, col: nextCol(), c: Date.now() }; LDG().books.push(b); }
  persist();
  closeSheet();
  if (!id && bookFromDebt && debtState) { debtState.book = b.id; drawDebt(); refresh(); return; }
  bookFromDebt = false;
  refresh();
  withUndo(id ? `Renamed to Me & ${name}` : `Added \u00b7 Me & ${name}`, before);
}
function deleteBook(id) {
  const b = bookById(id);
  if (!b) return;
  const n = LDG().entries.filter(e => e.b === id).length;
  confirmSheet({ title: `Delete \u201cMe &amp; ${esc(b.name)}\u201d?`, text: n ? `Its ${plural(n, 'entry', 'entries')} are deleted too.` : 'It has no entries.', ok: 'Delete', danger: true, onOk: () => {
    const before = snapshot();
    S.ledger.books = LDG().books.filter(x => x.id !== id);
    S.ledger.entries = LDG().entries.filter(e => e.b !== id);
    persist(); closeAll();
    if (topPage() && topPage().page === 'book') ui.stack.pop();
    render();
    withUndo(`Deleted \u00b7 Me & ${b.name}`, before, true);
  } });
}
function endBook(id) {
  const b = bookById(id);
  if (!b || b.end) return;
  const x = bookSums(b), [nt, cls] = netText(x);
  const now = cls === 'z' ? 'Everything in it is settled.' : `Not settled yet: ${nt.toLowerCase()} ${usdStr(x.net)} USD.`;
  confirmSheet({ title: `End \u201cMe &amp; ${esc(b.name)}\u201d?`, text: `${now} It moves to Ended and is left out of your totals. Nothing is deleted, and you can reopen it anytime.`, ok: 'End book', okCls: 'endb', onOk: () => {
    const before = snapshot();
    b.end = Date.now();
    persist(); closeAll();
    if (topPage() && topPage().page === 'book') ui.stack.pop();
    render();
    withUndo(`Ended \u00b7 Me & ${b.name}`, before, true);
  } });
}
function reopenBook(id) {
  const b = bookById(id);
  if (!b || !b.end) return;
  const before = snapshot();
  delete b.end;
  persist(); closeAll(); refresh();
  withUndo(`Reopened \u00b7 Me & ${b.name}`, before);
}
let debtState = null;
function openDebt(o = {}) {
  const e = o.entry, books = openBooks();
  if (!books.length && !e) { openBookSheet(null); return; }
  debtState = { id: e ? e.id : null, book: e ? e.b : (o.book || (books.length === 1 ? books[0].id : null)), dir: e ? e.dir : (o.dir === 'in' ? 'in' : 'out'),
    cur: e ? e.cur : (uiPrefs.ledgerCur || S.settings.favorites[0] || S.settings.mainCurrency), pick: !o.book && !e };
  const d = debtState;
  const html = `<div class="dbt">${grab}<div class="snav"><button class="snav-l" data-act="close">Cancel</button><h2 class="snav-t" id="dbtTitle"></h2><span class="snav-r">${e ? `<button class="snav-a red" data-act="delDebt" data-id="${e.id}">Delete</button>` : ''}</span></div>
    <div class="dbt-body">
      ${d.pick ? '<p class="gl">Who</p><div class="chips dbt-ppl" id="dbtPpl"></div>' : ''}
      <div class="seg dbt-dir" id="dbtDir"></div>
      <div class="dbt-amt"><input id="dbtAmt" type="text" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Amount" value="${e ? amtString(e.amt, e.cur) : ''}"></div>
      <div class="chips dbt-cur" id="dbtCur"></div>
      <p class="add-sub" id="dbtFx"></p>
      <div class="add-fields"><input id="dbtNote" class="field grow" type="text" maxlength="120" placeholder="What for? (optional)" autocomplete="off" enterkeyhint="done" dir="auto" value="${e ? esc(e.note) : ''}">
        <label class="field when dbt-date"><input id="dbtDate" type="date" value="${isoDay(e ? e.ts : Date.now())}" max="${isoDay(Date.now())}" aria-label="Date"></label></div>
      <button class="btn" id="dbtSave" data-act="saveDebt" disabled>Save</button>
    </div></div>`;
  openSheet(html, { cls: 'lsh', kind: 'debt', onClose: () => { if (debtState === d) debtState = null; } });
  drawDebt();
  const a = $('#dbtAmt');
  if (a) { a.addEventListener('input', drawDebtFx); if (!e) setTimeout(() => { if (a.isConnected) a.focus(); }, 350); }
}
function isoDay(ts) { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function drawDebt() {
  const d = debtState;
  if (!d) return;
  const b = d.book && bookById(d.book), nm = b ? esc(b.name) : '\u2026';
  const t = $('#dbtTitle');
  if (t) { t.textContent = d.dir === 'out' ? `I gave ${b ? b.name : '\u2026'}` : `${b ? b.name : '\u2026'} gave me`; t.className = 'snav-t ' + (d.dir === 'out' ? 'g' : 'o'); }
  const ppl = $('#dbtPpl');
  if (ppl) ppl.innerHTML = openBooks().map(x => `<button class="chp${x.id === d.book ? ' on' : ''}" data-act="dbtBook" data-id="${x.id}">${esc(x.name)}</button>`).join('') + `<button class="chp" data-act="newBook" data-from="debt">${ic('plus', 14, 2.6)}New</button>`;
  const dir = $('#dbtDir');
  if (dir) dir.innerHTML = `<button data-act="dbtDir" data-v="in" class="o" aria-pressed="${d.dir === 'in'}">${nm} gave me</button><button data-act="dbtDir" data-v="out" class="g" aria-pressed="${d.dir === 'out'}">I gave ${nm}</button>`;
  const favs = Array.from(new Set([d.cur].concat(S.settings.favorites))).slice(0, 5);
  const cu = $('#dbtCur');
  if (cu) cu.innerHTML = favs.map(c => `<button class="chp${c === d.cur ? ' on' : ''}" data-act="dbtCur" data-c="${c}">${c}</button>`).join('') + '<button class="chp" data-act="dbtMore">More</button>';
  drawDebtFx();
}
function drawDebtFx() {
  const d = debtState, el = $('#dbtFx');
  if (!d || !el) return;
  const cents = parseAmt(($('#dbtAmt') || {}).value);
  const u = cents > 0 && d.cur !== 'USD' ? toUsd(cents, d.cur) : null;
  el.innerHTML = cents > 0 && d.cur !== 'USD' ? (u == null ? `No ${esc(d.cur)} rate yet: it won\u2019t count in the USD totals.` : `\u2248 <b>${usdStr(u)} USD</b>${d.cur === 'IQD' ? ' at the market rate' : ''}`) : '';
  const s = $('#dbtSave');
  if (s) { s.disabled = !(cents > 0) || !d.book; s.textContent = !d.book ? 'Pick a person' : !(cents > 0) ? 'Type the amount' : 'Save'; }
}
function saveDebt() {
  const d = debtState;
  if (!d) return;
  const cents = parseAmt($('#dbtAmt').value);
  if (!(cents > 0) || !d.book) return;
  const note = $('#dbtNote').value.trim().slice(0, 120), dv = $('#dbtDate').value;
  let ts = dv ? noon(new Date(dv + 'T12:00:00').getTime()) : noon(Date.now());
  if (!Number.isFinite(ts) || ts > noon(Date.now())) ts = noon(Date.now());
  const before = snapshot();
  let e;
  if (d.id) {
    e = entryById(d.id);
    if (!e) { closeSheet(); return; }
    Object.assign(e, { b: d.book, dir: d.dir, amt: cents, cur: d.cur, note, ts });
    if (e.paid >= e.amt) { e.paid = e.amt; e.pd = e.pd || Date.now(); } else delete e.pd;
  } else {
    e = { id: uid(), b: d.book, dir: d.dir, amt: cents, cur: d.cur, note, ts, c: Date.now() };
    LDG().entries.push(e);
  }
  uiPrefs.ledgerCur = d.cur; saveUiPrefs();
  const b = bookById(d.book);
  persist(); closeAll(); refresh();
  withUndo(`${d.id ? 'Updated' : 'Saved'} \u00b7 ${d.dir === 'out' ? `I gave ${b.name}` : `${b.name} gave me`} ${money(cents, d.cur)} ${d.cur}`, before);
}
function deleteDebt(id) {
  const e = entryById(id);
  if (!e) return;
  const before = snapshot();
  S.ledger.entries = LDG().entries.filter(x => x.id !== id);
  persist(); closeAll(); refresh();
  withUndo(`Deleted \u00b7 ${money(e.amt, e.cur)} ${e.cur}`, before, true);
}
function openSettle(e) {
  const b = bookById(e.b);
  if (!b) return;
  const out = e.dir === 'out', l = left(e), nm = esc(b.name);
  if (!(l > 0)) {
    confirmSheet({ title: 'Not settled after all?', text: `${money(e.amt, e.cur)} ${esc(e.cur)} goes back to \u201cNot settled\u201d.`, ok: 'Mark as not settled', onOk: () => {
      const before = snapshot(); delete e.paid; delete e.pd; persist(); refresh(); withUndo('Marked as not settled', before);
    } });
    return;
  }
  const u = e.cur === 'USD' ? null : toUsd(l, e.cur);
  openSheet(`${grab}<div class="sh-head"><h2>${out ? `Did ${nm} give it back?` : `Did you give it back to ${nm}?`}</h2><p>${esc(e.note || (out ? 'Money I gave' : 'Money I got'))} \u00b7 ${fDay(e.ts)}</p></div>
    <div class="pb"><div class="k ${out ? 'g' : 'o'}">${out ? `I gave ${nm}` : `${nm} gave me`}</div><div class="v">${money(l, e.cur)}<small>${esc(e.cur)}</small></div>
      <div class="s">${e.paid ? `${money(e.paid, e.cur)} ${esc(e.cur)} already back` : u != null ? `\u2248 ${usdStr(u)} USD` : ''}</div></div>
    <div class="part" id="partBox" hidden><input id="partAmt" type="text" inputmode="decimal" placeholder="How much came back?" autocomplete="off" aria-label="Amount given back"><span>${esc(e.cur)}</span></div>
    <div class="sh-acts"><button class="btn" data-act="settleAll" data-id="${e.id}">${ic('check', 18, 2.8)}Yes, all ${money(l, e.cur)} ${esc(e.cur)}</button>
      <button class="btn sec" id="partBtn" data-act="settlePart" data-id="${e.id}">Only part of it</button>
      <button class="btn plain" data-act="close">Not yet</button></div>`, { cls: 'lsh', kind: 'settle' });
}
function settleAll(id) {
  const e = entryById(id);
  if (!e) return;
  const before = snapshot(), b = bookById(e.b);
  e.paid = e.amt; e.pd = Date.now();
  persist(); closeAll(); refresh();
  withUndo(`Settled \u00b7 ${money(e.amt, e.cur)} ${e.cur}${b ? ` with ${b.name}` : ''}`, before);
}
function settlePart(id) {
  const e = entryById(id), box = $('#partBox');
  if (!e || !box) return;
  if (box.hidden) {
    box.hidden = false;
    const btn = $('#partBtn'); if (btn) btn.textContent = 'Save this part';
    const i = $('#partAmt'); if (i) i.focus();
    return;
  }
  const v = parseAmt($('#partAmt').value), l = left(e);
  if (!(v > 0)) { toast('Type how much came back.'); return; }
  if (v >= l) { settleAll(id); return; }
  const before = snapshot();
  e.paid = (e.paid || 0) + v;
  persist(); closeAll(); refresh();
  withUndo(`${money(v, e.cur)} ${e.cur} back \u00b7 ${money(left(e), e.cur)} ${e.cur} left`, before);
}
function openLedgerSummary() {
  const me = {}, them = {};
  const act = new Set(openBooks().map(b => b.id));
  for (const e of LDG().entries) { const l = left(e); if (!(l > 0) || !act.has(e.b)) continue; const o = e.dir === 'out' ? me : them; o[e.cur] = (o[e.cur] || 0) + l; }
  const t = ledgerAll();
  const rows = (o, cls) => Object.keys(o).sort(curOrder).map(c => { const u = c === 'USD' ? null : toUsd(o[c], c); return `<div class="row"><span class="cb">${esc(c)}</span><span class="row-b"><span class="row-t ${cls}">${money(o[c], c)} ${esc(c)}</span></span><span class="row-v">${u != null ? `\u2248 ${usdStr(u)} USD` : ''}</span></div>`; }).join('')
    || '<div class="row"><span class="row-b"><span class="row-t mut">Nothing</span></span></div>';
  const ln = ledgerNet();
  openSheet(`${grab}<div class="sh-head"><h2>${ln.label} ${usdStr(ln.net)} USD</h2><p>${plural(t.n, 'book')} \u00b7 totals in US dollars</p></div>
    <p class="gl">You gave them \u00b7 ${usdStr(t.getU)} USD</p><div class="list">${rows(me, 'pos')}</div>
    <p class="gl">They gave you \u00b7 ${usdStr(t.giveU)} USD</p><div class="list">${rows(them, 'neg')}</div>${rateNote()}
    <div class="sh-acts"><button class="btn plain" data-act="close">Close</button></div>`, { cls: 'lsh', kind: 'lsum' });
}
function openIqdInfo() { openSheet(iqdInfoHTML(), { cls: 'lsh', kind: 'iqd' }); }
function iqdInfoHTML() {
  const q = S.settings.iqd, m = iqdRate(), mine = iqdMine(), mk = iqdMarket();
  return `${grab}<div class="sh-head"><h2>Dinar rate</h2><p>IQD always goes through the US dollar.</p></div>
    <div class="pb"><div class="k">${mine ? 'Your rate' : mk ? 'Market rate, Baghdad' : 'Dinar rate'}</div><div class="v">${m ? rateFmt(m) : '\u2013'}<small>IQD</small></div>
      <div class="s">${mine ? `for 1 USD${mk ? ` \u00b7 market rate ${rateFmt(mk)}` : ''}` : mk ? `for 1 USD${q.pub ? ` \u00b7 published ${fDay(q.pub)}` : ''}` : 'Not loaded yet'}</div></div>
    <p class="fn">${mk ? `Data from <a href="https://iraqsm.com/fx" target="_blank" rel="noopener noreferrer">IQWealth (iraqsm.com)</a>, checked ${ago(q.at)}.${q.off ? ` Official rate: ${nfmt(q.off)}.` : ''}` : 'The app gets the market rate from IQWealth (iraqsm.com) when you are online.'} ${mine ? 'Your rate is used instead, in the Ledger and for expenses paid in cash.' : 'Used in the Ledger and for expenses paid in cash.'}</p>
    <p class="gl">Your rate</p><div class="list">${iqdMineRow()}</div>
    <p class="gl">Iraqi card</p><div class="list"><div class="row"><span class="row-b"><span class="row-t">1 USD on the Iraqi card</span><span class="row-s">For expenses saved with \u201cIraqi card\u201d</span></span><input id="cardRate" class="field rt-in" type="text" inputmode="decimal" value="${S.settings.cardRate}" aria-label="IQD for 1 USD on the Iraqi card"><span class="row-v">IQD</span></div></div>
    <div class="sh-acts"><button class="btn" data-act="saveCardRate">Save</button><button class="btn sec" data-act="iqdRefresh">${ic('refresh', 17, 2.4)}Check the market rate now</button></div>`;
}
function iqdMineRow() {
  const mine = iqdMine(), mk = iqdMarket();
  return `<div class="row wrap"><span class="row-b"><span class="row-t">1 USD = your rate</span><span class="row-s">${mine ? 'In use instead of the market rate. Clear it to go back.' : 'If IQWealth is down or wrong. Leave it empty to use the market rate.'}</span></span><input id="iqdMine" class="field rt-in" type="text" inputmode="decimal" value="${mine || ''}" placeholder="${mk ? rateFmt(mk) : 'e.g. 1,690'}" aria-label="Your IQD for 1 USD"><span class="row-v">IQD</span></div>`;
}
// Settings > Exchange rates: the Iraqi dinar market rate, and your own rate for when IQWealth is down
function iqdRatesHTML() {
  const q = S.settings.iqd, mk = iqdMarket(), mine = iqdMine();
  return groupLabel('Iraqi dinar, market') + `<div class="list"><button class="row set" data-act="iqdInfo"><span class="cb">IQD</span><span class="row-b"><span class="row-t">1 USD = ${mk ? rateFmt(mk) : '\u2013'} IQD</span><span class="row-s">${mk ? `IQWealth${q.pub ? ` \u00b7 published ${fDay(q.pub)}` : ''}${mine ? ' \u00b7 not in use' : ''}` : 'Can\u2019t load the market rate right now'}</span></span>${chev()}</button>${iqdMineRow()}</div>`
    + `<div class="pg-acts"><button class="btn" data-act="saveIqdMine">Save my rate</button>${mine ? '<button class="btn plain" data-act="clearIqdMine">Use the market rate again</button>' : ''}</div>`;
}
function readIqdMine() {
  const el = $('#iqdMine');
  if (!el) return null;
  const raw = String(el.value || '').replace(/[^\d.]/g, '');
  if (!raw) return 0;
  const v = +raw;
  return v >= 100 && v <= 100000 ? Math.round(v * 100) / 100 : -1;
}
// while you check the rate by hand, the sheet keeps its loading circle and check mark until they are done
let iqdManual = false;
function redrawIqd() { if (iqdManual) return; const t = topSheet(); if (t && t.kind === 'iqd' && !(document.activeElement && document.activeElement.id === 'cardRate')) t.el.innerHTML = iqdInfoHTML(); }
function openPicker(title, sub, list, cur, act) {
  openSheet(`${grab}<div class="sh-head"><h2>${title}</h2><p>${sub}</p></div><div class="list">${list.map(([k, n, d]) => `<button class="row set" data-act="${act}" data-v="${k}"><span class="row-b"><span class="row-t">${n}</span><span class="row-s">${d}</span></span>${cur === k ? `<span class="okk">${ic('check', 18, 2.8)}</span>` : ''}</button>`).join('')}</div>
    <div class="sh-acts"><button class="btn plain" data-act="close">Close</button></div>`, { cls: 'lsh', kind: 'pick' });
}
// the color page of the Ledger card and of the Donation card
function inkColorPage(title, preview, word, cur, act, note) {
  return navBar('') + bigTitle(title) + `<div class="mcw">${preview}</div>
    <div class="ccg">${LEDGER_COLORS.map(([k, n]) => `<button class="ccc" data-act="${act}" data-c="${k}" aria-pressed="${cur === k}"><span class="mini ${k === 'black' ? 'k-ink' : 'k-' + k}"><span class="holo"></span><span class="mini-lo">my<br>${word}</span></span>
      <span class="ccn"><span>${n}</span>${cur === k ? `<span class="ck">${ic('check', 17, 2.8)}</span>` : ''}</span></button>`).join('')}</div>` + footNote(note);
}
PAGES.ledgerColor = () => inkColorPage('Ledger card color', ledgerCardHTML(), 'ledger', S.settings.ledgerColor, 'setLedgerColor', 'Changes the Ledger card on Home.');
/* ---- themes: pick one, remove the ones you don't want ---- */
PAGES.themes = () => {
  const st = S.settings, hid = st.hiddenLooks || [];
  const row = ([k, n, g], removed) => `<div class="row thm">${removed ? `<span class="row-main"><span class="thsw" style="background:${g}"></span><span class="row-b"><span class="row-t">${n}</span></span></span>`
    : `<button class="row-main" data-act="look" data-v="${k}" aria-pressed="${st.look === k}"><span class="thsw" style="background:${g}"></span><span class="row-b"><span class="row-t">${n}</span>${st.look === k ? '<span class="row-s">In use</span>' : ''}</span>${st.look === k ? `<span class="okk">${ic('check', 18, 2.8)}</span>` : ''}</button>`}
    ${k === 'classic' || st.look === k ? '' : removed ? `<button class="pill" data-act="lookShow" data-v="${k}">Add back</button>` : `<button class="pill red" data-act="lookHide" data-v="${k}">Remove</button>`}</div>`;
  return navBar('') + bigTitle('Theme') + '<p class="sub-t">Each theme comes with its card color. Remove the ones you don\u2019t want; you can add them back below.</p>'
    + `<div class="list">${LOOKS.filter(l => !hid.includes(l[0])).map(l => row(l, false)).join('')}</div>`
    + (hid.length ? groupLabel('Removed') + `<div class="list">${LOOKS.filter(l => hid.includes(l[0])).map(l => row(l, true)).join('')}</div>` : '');
};
const LEDGER_A = {
  ledgerCard() { openLedgerSummary(); },
  newBook(el) { openBookSheet(null, !!(el && el.dataset.from === 'debt')); },
  editBook(el) { const b = bookById(el.dataset.id); if (b) openBookSheet(b); },
  saveBook(el) { saveBook(el.dataset.id || null); },
  delBook(el) { deleteBook(el.dataset.id); },
  endBook(el) { endBook(el.dataset.id); },
  reopenBook(el) { reopenBook(el.dataset.id); },
  openBook(el) { go('book', { id: el.dataset.id }); },
  addDebt(el) { openDebt({ book: el.dataset.id, dir: el.dataset.dir }); },
  editDebt(el) { const e = entryById(el.dataset.id); if (e) openDebt({ entry: e }); },
  saveDebt() { saveDebt(); },
  delDebt(el) { deleteDebt(el.dataset.id); },
  dbtBook(el) { if (debtState) { debtState.book = el.dataset.id; drawDebt(); } },
  dbtDir(el) { if (debtState) { debtState.dir = el.dataset.v === 'in' ? 'in' : 'out'; drawDebt(); } },
  dbtCur(el) { if (debtState) { debtState.cur = el.dataset.c; drawDebt(); } },
  dbtMore() { if (debtState) openCurrency(debtState.cur, c => { if (debtState) { debtState.cur = c; drawDebt(); } }, { title: 'Currency' }); },
  settle(el) { const e = entryById(el.dataset.id); if (e) openSettle(e); },
  settleAll(el) { settleAll(el.dataset.id); },
  settlePart(el) { settlePart(el.dataset.id); },
  ledgerOpen(el) { S.settings.ledgerOpen = el.dataset.v === 'swipe' ? 'swipe' : 'behind'; write(); refresh(); toast(S.settings.ledgerOpen === 'swipe' ? 'Swipe the card on Home to move between your cards.' : 'Tap a card behind to bring it to the front.'); },
  ledgerLookPick() { openPicker('Books look', 'How your books show in the Ledger.', LEDGER_LOOKS, S.settings.ledgerLook, 'setLedgerLook'); },
  personCardPick() { openPicker('Person card', 'The card at the top of each person\u2019s page.', PERSON_CARDS, S.settings.personCard, 'setPersonCard'); },
  setPersonCard(el) { S.settings.personCard = el.dataset.v; write(); closeSheet(); refresh(); toast(`Person card: ${nameOf(PERSON_CARDS, el.dataset.v)}`); },
  swapAnimPick() { openPicker('Switch animation', 'When you move between the cards on Home.', SWAP_ANIMS, S.settings.swapAnim, 'setSwapAnim'); },
  setSwapAnim(el) { S.settings.swapAnim = el.dataset.v; write(); closeSheet(); refresh(); toast(`Switch animation: ${nameOf(SWAP_ANIMS, el.dataset.v)}`); },
  setLedgerLook(el) { S.settings.ledgerLook = el.dataset.v; write(); closeSheet(); refresh(); toast(`Books look: ${(LEDGER_LOOKS.find(l => l[0] === el.dataset.v) || ['', ''])[1]}`); },
  ledgerColor() { go('ledgerColor'); },
  setLedgerColor(el) { S.settings.ledgerColor = el.dataset.c; write(); refresh(); },
  iqdInfo() { openIqdInfo(); refreshIqd().then(() => { redrawIqd(); refresh(); }).catch(() => {}); },
  iqdRefresh(el) {
    if (!el || iqdManual) return;
    iqdManual = true;
    const label = el.innerHTML, t0 = Date.now();
    el.classList.add('busy'); el.innerHTML = '<span class="spin" aria-hidden="true"></span>Checking\u2026';
    refreshIqd(true).then(() => setTimeout(() => {
      if (!el.isConnected) { iqdManual = false; refresh(); return; }
      el.classList.remove('busy'); el.classList.add('ok'); el.innerHTML = `<span class="okd" aria-hidden="true">${ic('check', 15, 3.2)}</span>Updated`;
      setTimeout(() => { iqdManual = false; redrawIqd(); refresh(); }, 1100);
    }, Math.max(0, 700 - (Date.now() - t0)))).catch(() => {
      iqdManual = false;
      if (el.isConnected) { el.classList.remove('busy'); el.innerHTML = label; }
      toast('Can\u2019t reach the rate right now. The last one is kept.');
    });
  },
  saveCardRate() {
    const v = +String(($('#cardRate') || {}).value || '').replace(/[^\d.]/g, ''), y = readIqdMine();
    if (!(v >= 100 && v <= 100000)) { toast('Type the IQD you pay for 1 USD, e.g. 1560.'); return; }
    if (y === -1) { toast('Type your IQD for 1 USD, e.g. 1690, or leave it empty.'); return; }
    const had = iqdMine();
    S.settings.cardRate = Math.round(v * 100) / 100;
    if (y !== null) S.settings.iqdMine = y;
    persist(); closeSheet(); refresh();
    toast(y && y !== had ? `Your dinar rate: 1 USD = ${rateFmt(y)} IQD` : !y && had ? 'Back to the market rate from IQWealth' : `Iraqi card: 1 USD = ${nfmt(S.settings.cardRate)} IQD`);
  },
  saveIqdMine() {
    const y = readIqdMine();
    if (y === -1) { toast('Type your IQD for 1 USD, e.g. 1690.'); return; }
    if (!y) { LEDGER_A.clearIqdMine(); return; }
    S.settings.iqdMine = y; persist(); refresh(); toast(`Your dinar rate: 1 USD = ${rateFmt(y)} IQD`);
  },
  clearIqdMine() { S.settings.iqdMine = 0; persist(); refresh(); toast('Back to the market rate from IQWealth'); },
  themes() { go('themes'); },
  lookHide(el) { const h = S.settings.hiddenLooks || (S.settings.hiddenLooks = []); if (!h.includes(el.dataset.v)) h.push(el.dataset.v); write(); refresh(); },
  lookShow(el) { S.settings.hiddenLooks = (S.settings.hiddenLooks || []).filter(k => k !== el.dataset.v); write(); refresh(); }
};

/* ---------------- My Donation ----------------
 * S.don = { periods: [...] }, the same shape as the spending periods in 01-data.js, but its items have no category:
 *   { id, amt (cents, in the period's currency), note, ts (noon), c, u, oc?, oa?, rate? (given in another currency),
 *     fx? (its value in USD and IQD when it was saved) }
 * It works like spending: one period is open, ending it saves it and starts a new one, and any past one can be opened again. */
const donPeriods = () => DON().periods;
const donCur = () => openOf(donPeriods()) || null;
const donPast = () => donPeriods().filter(p => p.end != null).sort((a, b) => b.start - a.start);

// what a period adds up to: in its own currency, in USD and IQD (each donation at the rate of its day), and by the currency given
function donSums(p) {
  let total = 0, usd = 0, iqd = 0, miss = 0;
  const by = {};
  for (const it of p.items) {
    total += it.amt;
    if (it.fx) { usd += it.fx.usd; iqd += it.fx.iqd; } else miss++;
    const c = it.oc || p.currency;
    by[c] = (by[c] || 0) + (it.oc ? it.oa : it.amt);
  }
  return { p, code: p.currency, total, usd, iqd, miss, n: p.items.length, by: Object.keys(by).sort(curOrder).map(c => [by[c], c]) };
}
const donNow = () => { const p = donCur(); return p ? donSums(p) : { p: null, code: mainCur(), total: 0, usd: 0, iqd: 0, miss: 0, n: 0, by: [] }; };
// donations saved while no rate was known get their USD and IQD values when the rates arrive
function donFill() {
  if (!S || !S.don) return;
  let n = 0;
  for (const p of donPeriods()) for (const it of p.items) {
    if (it.fx) continue;
    const f = fxFor(it.oc ? it.oa : it.amt, it.oc || p.currency, it.pm === 'card' ? 'card' : 'cash', null);
    if (f && f.usd > 0 && f.iqd > 0) { it.fx = f; delete it.pm; n++; }
  }
  if (n) persist();
}
// the two colors of its icons: taken from the card, or green when the card is a light one
function donTint() {
  const c = S.settings.donColor, h = CARD_HEX[c] || CARD_HEX.emerald;
  return c === 'black' ? ['#48484A', '#1C1C1E'] : lightCard(c) ? ['#3DD068', '#1B9A45'] : [h[0], h[1]];
}
const donGrad = () => { const t = donTint(); return `--a:${t[0]};--b:${t[1]}`; };

/* ---- the card ---- */
const donEq = x => [x.code === 'USD' ? '' : `${usdStr(x.usd)} USD`, x.code === 'IQD' ? '' : `${nfmt(x.iqd)} IQD`].filter(Boolean);
function donCardHTML(opts = {}) {
  const x = opts.p ? donSums(opts.p) : donNow(), total = money(x.total, x.code), tag = opts.act ? 'button' : 'div';
  const size = total.length > 11 ? ' xs' : total.length > 8 ? ' s' : '';
  const sub = opts.sub || (x.p ? 'Current period' : 'Not started yet');
  return `<${tag} class="mc lgc dnc ${inkCls(opts.color || S.settings.donColor)}${opts.p ? ' sm' : ''}"${opts.act ? ` data-act="${opts.act}"` : ''} aria-label="My donation. Total donated ${total} ${esc(x.code)}."><span class="holo"></span><span class="dn-ic">${ic('handHeart', 148, 1.1)}</span>
    <span class="mc-lo lg-lo"><b>my</b><br>donation</span><span class="mc-cp">${esc(sub)}</span>
    <span class="lg1${size}"><span class="k">Total donated</span><span class="v">${total}<small>${esc(x.code)}</small></span></span>
    <span class="dn-eq">${donEq(x).map(t => `<i>${t}</i>`).join('')}</span>${opts.act && x.p ? `<span class="mc-det">Details${ic('right', 14, 2.6)}</span>` : ''}</${tag}>`;
}

/* ---- Home, with this card in front ---- */
function donHome(p, st) {
  const d = donCur(), past = donPast();
  let g = `<div class="h-card">${homeCards(p, st)}</div>`, c = '';
  if (d) {
    const last = sortItems(d.items)[0];
    g += `<div class="h-tiles"><div class="tiles"><div class="tile"><span class="k">Donations</span><span class="v">${d.items.length.toLocaleString('en-US')}</span><span class="s">Since ${fDay(d.start)}</span></div>
      <div class="tile"><span class="k">Last one</span><span class="v">${last ? `${money(last.oc ? last.oa : last.amt, last.oc || d.currency)} <small>${esc(last.oc || d.currency)}</small>` : '\u2013'}</span><span class="s">${last ? dateShort(last.ts) : 'Nothing yet'}</span></div></div>${rateLine()}</div>`;
    c += d.items.length ? recentHTML(d, giftRow, 'openDon')
      : emptyState('handHeart', 'No donations yet', 'Tap the <b>+</b> button to add the first one, in any currency. Its value in USD and IQD is saved with it.');
  } else c += donStartHTML();
  if (past.length) {
    const grad = `linear-gradient(180deg,${donTint().join(',')})`;
    c += secHead('Past periods') + `<div class="list">${past.map(x => {
      const s = donSums(x);
      return `<button class="row" data-act="openDon" data-id="${x.id}">${setIcon('calendar', grad, 17)}<span class="row-b"><span class="row-t"><bdi>${esc(pTitle(x))}</bdi></span><span class="row-s">${s.n ? donEq(s).join(' \u00b7 ') : 'No donations'}</span></span>
        <span class="row-a">${money(s.total, x.currency)}<small>${esc(x.currency)}</small></span>${chev()}</button>`;
    }).join('')}</div>` + donAllHTML();
  }
  return largeHeader('Donations', iconBtn('add', 'plus', 'New donation')) + `<div class="hgrid ledger-home">${g}<div class="h-cats">${c}</div></div>`;
}
// every period together
function donAllHTML() {
  const cur = {};
  let usd = 0, iqd = 0, n = 0;
  for (const p of donPeriods()) { const s = donSums(p); cur[p.currency] = (cur[p.currency] || 0) + s.total; usd += s.usd; iqd += s.iqd; n += s.n; }
  const cells = [['Donations', n.toLocaleString('en-US')]].concat(Object.keys(cur).sort(curOrder).filter(c => c !== 'USD' && c !== 'IQD').map(c => [c, money(cur[c], c)]), [['USD', usdStr(usd)], ['IQD', nfmt(iqd)]]);
  return secHead('All periods together') + `<div class="stats">${cells.map(([k, v]) => `<div><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`).join('')}</div>`;
}
function donStartHTML() {
  const today = dateKey(Date.now());
  return `<div class="don-st"><div class="empty-ic">${ic('handHeart', 28, 2)}</div><h2>Start your first period</h2>
    <p>Add what you give, in any currency. The total shows in ${esc(mainCur())}, with its value in USD and IQD. End the period whenever you like: it\u2019s saved, and a new one starts.</p>
    <div class="list"><label class="row set"><span class="row-b"><span class="row-t">Starts on</span></span><input id="donFrom" class="date-in" type="date" max="${today}" value="${today}"></label></div>
    <button class="btn" data-act="donStart">Start period</button></div>`;
}
function donBegin(ts) { donPeriods().push({ id: uid(), name: '', start: sod(Math.min(ts, Date.now())), end: null, currency: mainCur(), items: [] }); }
// one donation: who or what for, what it is worth in the other currencies, and what was given
function giftRow(it, p, mode = 'recent') {
  const code = it.oc || p.currency, eq = [];
  if (it.oc) eq.push(`${money(it.amt, p.currency)} ${esc(p.currency)}`);
  if (it.fx && code !== 'USD' && p.currency !== 'USD') eq.push(`${nfmt(it.fx.usd, it.fx.usd < 1000 ? 2 : 0)} USD`);
  if (it.fx && code !== 'IQD' && p.currency !== 'IQD') eq.push(`${nfmt(it.fx.iqd)} IQD`);
  const side = [mode === 'day' ? '' : dateShort(it.ts), it.fx && it.fx.m === 'card' ? 'Iraqi card' : ''].filter(Boolean).join(' \u00b7 ');
  return `<button class="row gift" data-act="editGift" data-id="${it.id}"><span class="sq" style="${donGrad()};width:38px;height:38px;border-radius:11px">${ic('handHeart', 20, 2)}</span><span class="row-b"><span class="row-t">${it.note ? `<bdi>${esc(it.note)}</bdi>` : 'Donation'}</span><span class="row-s">${eq.length ? '\u2248 ' + eq.join(' \u00b7 ') : it.fx ? '' : 'No rate yet'}</span></span>
    <span class="row-a">${money(it.oc ? it.oa : it.amt, code)} ${esc(code)}${side ? `<small>${side}</small>` : ''}</span></button>`;
}
// in the add sheet: what the amount is worth, paid in cash and with the Iraqi card
function donValues(a, p) {
  const cents = amtCents(a.amt), it = a.editId ? p.items.find(i => i.id === a.editId) : null, prev = it && it.fx && it.fx.c === a.cur ? it.fx : null;
  const f = m => (cents > 0 ? fxFor(cents, a.cur, m, prev) : null), cash = f('cash'), card = f('card');
  const v = (x, k, d) => (x ? nfmt(x[k], d) : '\u2013'), rows = [];
  if (a.cur !== 'USD') rows.push(['USD', v(cash, 'usd', 2), v(card, 'usd', 2)]);
  if (a.cur !== 'IQD') rows.push(['IQD', v(cash, 'iqd', 0), v(card, 'iqd', 0)]);
  return `<div class="dv"><div class="dv-r dv-h"><span>Worth</span><span>Cash</span><span>Iraqi card</span></div>${rows.map(r => `<div class="dv-r"><span class="cb">${r[0]}</span><b>${r[1]}</b><b>${r[2]}</b></div>`).join('')}</div>`
    + (cents > 0 && !cash && !card ? '<p class="fn center">No rate yet. The USD and IQD values are filled in when the rates load.</p>' : '');
}

/* ---- one period (Details) ---- */
PAGES.don = pg => {
  const p = donPeriods().find(x => x.id === pg.id);
  if (!p) return null;
  const st = stats(p), x = donSums(p), c = p.currency, isCur = p.end == null;
  let h = navBar(isCur ? 'Details' : '', `<button class="nb-i" data-act="pdf" data-id="${p.id}" aria-label="Export PDF">${ic('pdf', 20, 1.9)}</button>`);
  if (!isCur) h += bigTitle(`<bdi>${esc(pTitle(p))}</bdi>`);
  h += `<div class="mcw">${donCardHTML({ p, color: isCur ? '' : 'titanium', sub: isCur ? `Since ${fMDY(p.start)}` : rangeLabel(p.start, p.end) })}</div>`;
  const big = p.items.reduce((m, i) => (!m || i.amt > m.amt ? i : m), null);
  const cells = [['Start date', fMDY(p.start)], ['Days', `${st.days}${isCur ? '<small>so far</small>' : ''}`], ['Donations', String(x.n)],
    ['Average', x.n ? `${money(x.total / x.n, c, { avg: true })}<small>${esc(c)}</small>` : '\u2013'], ['Biggest', big ? `${compact(big.amt, c)} \u00b7 ${fMD(big.ts)}` : '\u2013'], ['Given in', x.by.map(b => esc(b[1])).join(' \u00b7 ') || '\u2013']];
  h += `<div class="stats">${cells.map(([k, v]) => `<div><span class="k">${k}</span><span class="v">${v}</span></div>`).join('')}</div>` + donTotals(p, x);
  const act = (a, icon, bg, label, sub = '', red = false) => `<button class="row set" data-act="${a}" data-id="${p.id}">${setIcon(icon, bg)}<span class="row-b"><span class="row-t${red ? ' red' : ''}">${label}</span>${sub ? `<span class="row-s">${sub}</span>` : ''}</span>${chev()}</button>`;
  h += groupLabel('Actions') + '<div class="list">' + (isCur ? act('startDate', 'calendar', '#FF9500', 'Change start date', `Now ${fMDY(p.start)}`) : act('addTo', 'plus', '#34C759', 'Add a missed donation', 'Dated inside this period'))
    + act('pdf', 'pdf', '#007AFF', 'Export PDF report') + act('csvPeriod', 'table', '#34C759', 'Export CSV') + act('rename', 'pencil', '#8E8E93', 'Rename period', p.name ? esc(p.name) : '')
    + (isCur ? act('donEnd', 'flag', '#FF3B30', 'End this period', 'Save it and start a new one', true)
      : act('activate', 'restore', '#5856D6', 'Make this the current period', 'Add donations to it again. The current one is saved.') + act('delPeriod', 'trash', '#FF3B30', 'Delete period', '', true)) + '</div>';
  if (isCur) h += footNote('Ending keeps everything and starts a new period.');
  if (x.n) h += `<div id="exp">${secHead('All donations', `<span class="sh-n">${plural(x.n, 'entry', 'entries')}</span>`)}${dayGroups(p.items, p, giftRow)}</div>`;
  else h += footNote(isCur ? 'No donations yet. Tap + to add one.' : 'No donations in this period.');
  return h;
};
function donTotals(p, x) {
  const row = (code, sub, val) => `<div class="row"><span class="cb">${esc(code)}</span><span class="row-b"><span class="row-t">${esc(CUR_NAMES[code] || code)}</span><span class="row-s">${sub}</span></span><span class="row-v">${val}</span></div>`;
  const ok = x.n > x.miss;
  let h = groupLabel('Totals') + '<div class="list tot">' + row(x.code, 'All donations here', `${money(x.total, x.code)} ${esc(x.code)}`);
  if (x.code !== 'USD') h += row('USD', 'Each at its day\u2019s rate', ok ? `${nfmt(x.usd, 2)} USD` : '\u2013');
  if (x.code !== 'IQD') h += row('IQD', 'Via USD, cash or card', ok ? `${nfmt(x.iqd)} IQD` : '\u2013');
  h += '</div>';
  if (x.miss) h += footNote(`${plural(x.miss, 'donation')} ${x.miss === 1 ? 'has' : 'have'} no USD and IQD value yet. ${x.miss === 1 ? 'It\u2019s' : 'They\u2019re'} filled in when the rates load.`);
  if (x.by.length > 1) h += groupLabel('Given in') + `<div class="list tot">${x.by.map(([v, k]) => row(k, 'As you gave it', `${money(v, k)} ${esc(k)}`)).join('')}</div>`;
  return h;
}

/* ---- ending a period ---- */
function openDonEnd() {
  const p = donCur();
  if (!p) return;
  const x = donSums(p), c = p.currency;
  if (!x.n) {
    confirmSheet({ title: 'Nothing to save yet', text: 'This period has no donations. Restart it from today instead?', ok: 'Restart from today',
      onOk: () => { p.start = sod(Date.now()); persist(); render(); toast('Period restarted from today'); } });
    return;
  }
  openSheet(`${head('End this donation period?', 'It\u2019s saved under Past periods, and a new period starts today.')}
    <div class="stats in-sheet"><div><span class="k">Total donated</span><span class="v">${money(x.total, c)}<small>${esc(c)}</small></span></div><div><span class="k">Donations</span><span class="v">${x.n}</span></div>
      ${donEq(x).map((t, i) => `<div><span class="k">${i ? 'In dinars' : c === 'USD' ? 'In dinars' : 'In dollars'}</span><span class="v">${t}</span></div>`).join('')}</div>
    <label class="fl">Period name<input id="endName" class="field" type="text" maxlength="60" dir="auto" autocomplete="off" placeholder="${esc(autoName(p))}" value="${esc(p.name || autoName(p))}"></label>
    <p class="fn">Named by its dates. You can type another name.</p>
    <div class="sh-acts"><button class="btn" data-act="donEndOk">Save and start new period</button>
      <button class="btn plain" data-act="pdf" data-id="${p.id}">${ic('pdf', 18)}Export PDF first</button><button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'end' });
}
function donEndOk() {
  const p = donCur();
  if (!p) { closeSheet(); return; }
  const name = (($('#endName') || {}).value || '').trim().slice(0, 60), before = snapshot();
  p.end = Date.now();
  p.name = name && name !== autoName(p) ? name : '';
  donBegin(Date.now());
  persist(); closeAll();
  ui.tab = 'home'; ui.stack = []; ui.deck = 'donate';
  render(); window.scrollTo(0, 0);
  withUndo(`\u201c${pTitle(p)}\u201d saved. New period started.`, before);
}

/* ---- files ---- */
function donCsvRows(periods) {
  const num2 = (cents, code) => (zeroDec(code) ? String(Math.round(cents / 100)) : (cents / 100).toFixed(2));
  const rows = [['Date', 'Period', 'Note', 'Given', 'Currency', 'In period currency', 'Period currency', 'USD', 'IQD', 'Paid with']];
  for (const p of periods) for (const it of p.items.slice().sort((a, b) => a.ts - b.ts || a.c - b.c)) {
    const code = it.oc || p.currency;
    rows.push([dateKey(it.ts), csvText(pReportTitle(p)), csvText(it.note), num2(it.oc ? it.oa : it.amt, code), code, num2(it.amt, p.currency), p.currency,
      it.fx ? it.fx.usd.toFixed(2) : '', it.fx ? String(Math.round(it.fx.iqd)) : '', it.fx ? (it.fx.m === 'card' ? 'Iraqi card' : 'Cash') : '']);
  }
  return rows;
}
function donPdfData(p) {
  const st = stats(p), x = donSums(p), c = p.currency, isCur = p.end == null, title = pReportTitle(p);
  const col = S.settings.donColor, colors = CARD_HEX[col] || ['#3A4527', '#1E2712', '#050703'], color = donTint()[1];
  const days = daysPdf(p.items.map(it => ({ it, p })), c);
  for (const d of days) for (const i of d.items) { i.cat = 'Donation'; i.color = color; }
  const big = p.items.reduce((m, i) => (!m || i.amt > m.amt ? i : m), null);
  const cols = [{ label: 'Currency', x: 40, w: 190 }, { label: 'Total', x: 236, w: 150, bold: true }, { label: 'How', x: 392, w: 163, mut: true }];
  const rows = [{ cells: [CUR_NAMES[c] || c, `${money(x.total, c)} ${c}`, 'All donations in this period'] }];
  if (c !== 'USD' && x.n > x.miss) rows.push({ cells: [CUR_NAMES.USD, `${nfmt(x.usd, 2)} USD`, 'Each at the rate of its day'] });
  if (c !== 'IQD' && x.n > x.miss) rows.push({ cells: [CUR_NAMES.IQD, `${nfmt(x.iqd)} IQD`, 'Through USD, cash or card rate'] });
  return {
    kind: 'donation', docTitle: `My Donation \u2014 ${title}`, card: { colors, light: lightCard(col) }, brand: 'donation', head: 'My Donation', totalLabel: 'Total donated', daysTitle: 'All donations',
    bannerTitle: isCur ? 'Donations report' : title, bannerSub: `${rangeLabel(p.start, st.end)}${isCur ? ' \u00b7 in progress' : ''}`, contTitle: title,
    total: money(x.total, c), currency: c,
    stats: [{ label: 'Start date', value: fMDY(p.start) }, { label: 'Days', value: String(st.days) }, { label: 'Donations', value: String(x.n) }, { label: 'Average', value: x.n ? `${money(x.total / x.n, c, { avg: true })} ${c}` : '\u2013' }],
    categories: [], chart: x.n > 1 ? chartPdf(dayListOf(p, st), st.dayMap, c, 0, color) : null,
    highlights: big ? [{ label: 'Biggest donation', value: `${big.note || 'Donation'} \u00b7 ${money(big.amt, c, { avg: true })} ${c}` }] : [],
    table: { title: 'Totals', note: '', cols, rows }, days, footer: `My Donation \u00b7 made ${fMDY(Date.now())}`
  };
}

PAGES.donColor = () => inkColorPage('Donation card color', donCardHTML(), 'donation', S.settings.donColor, 'setDonColor', 'Changes the Donation card on Home and in its PDF report.');
const DONATE_A = {
  deckTo(el) { const k = el.dataset.v; if (!DECK.includes(k) || k === ui.deck) return; ui.deck = k; swapFx = true; render(); },
  donCard() { const p = donCur(); if (p) { go('don', { id: p.id }); return; } const i = $('#donFrom'); if (i) i.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  openDon(el) {
    go('don', { id: el.dataset.id });
    const t = el.dataset.to === 'exp' && $('#exp');
    if (t) window.scrollTo(0, t.getBoundingClientRect().top + window.scrollY - 60);
  },
  editGift(el) { for (const p of donPeriods()) { const it = p.items.find(i => i.id === el.dataset.id); if (it) { openAdd(it, p); return; } } },
  donStart() {
    if (donCur()) return;
    donBegin(parseKey(($('#donFrom') || {}).value) || Date.now());
    persist(); render(); toast('Donation period started. Tap + to add a donation.');
  },
  donEnd() { openDonEnd(); },
  donEndOk() { donEndOk(); },
  donColor() { go('donColor'); },
  setDonColor(el) { S.settings.donColor = el.dataset.c; write(); refresh(); }
};

/* ---------------- My Card Limit ----------------
 * How often and how much each bank card can still withdraw, and when it can withdraw again.
 * S.lim = { cards: [{ id, name, col (index into PAL), c, u, pre?: { ts, iqd } (withdrawn that month before the app knew the card) }],
 *           outs:  [{ id, k (card id), amt (cents), cur, iqd (whole dinars; 0 until a rate is known), x? (1: iqd is the bank's own number),
 *                     ts (the exact time), c, u }],
 *           rules: { n: [[withdrawals, hours], ...], week, month (dinars, 0 = no limit), wk: 'roll' (the last 7 days) or 0-6 (the day a week
 *                    starts), mo: 'cal' (from the 1st) or 'roll' (the last 30 days), amt (cents), cur: the usual withdrawal,
 *                    f: the bank's own number compared with the estimate, u } }
 * The limits are the same for every card, and each card is counted alone. Withdrawals are not expenses. */
const LIM = () => S.lim || (S.lim = blankLim());
const limCardOf = id => LIM().cards.find(k => k.id === id);
const limOutOf = id => LIM().outs.find(w => w.id === id);
const limOutsOf = id => LIM().outs.filter(w => w.k === id).sort((a, b) => b.ts - a.ts || b.c - a.c);
const limGrad = k => { const p = PAL[k.col] || PAL[8]; return `--a:${p[0]};--b:${p[1]}`; };
const HOUR = 3600e3;
const monthStart = (now = Date.now(), n = 0) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth() + n, 1).getTime(); };
const weekStart = (now, day) => { const t = sod(now); return sod(addDays(t, -((new Date(t).getDay() - day + 7) % 7))); };

// the dinars a withdrawal takes from the limits: through USD at the Iraqi card rate, corrected by what the bank said last time
function limEst(cents, code) {
  const f = fxFor(cents, code, 'card', null);
  return f ? Math.max(1, Math.round(f.iqd * (code === 'IQD' ? 1 : LIM().rules.f))) : 0;
}
const limIqd = w => w.iqd || limEst(w.amt, w.cur);
// withdrawals saved while no rate was known get their dinars when the rates arrive
function limFill() {
  if (!S || !S.lim) return;
  let n = 0;
  for (const w of LIM().outs) if (!w.iqd) { const q = limEst(w.amt, w.cur); if (q) { w.iqd = q; n++; } }
  if (n) persist();
}
// dinars withdrawn before the app knew the card, while they still count
function limPre(k, now = Date.now()) {
  if (!k.pre) return 0;
  return (LIM().rules.mo === 'roll' ? now - k.pre.ts < 30 * DAY : k.pre.ts >= monthStart(now)) ? k.pre.iqd : 0;
}
/* What one card has used of each limit at `now`, and from when the usual withdrawal is possible again (free: 0 = now already,
 * Infinity = never, it is more than the limit itself). ws: its withdrawals, newest first; need: the usual withdrawal in dinars. */
function limCalc(ws, pre, now, need) {
  const R = LIM().rules, rows = [];
  for (const [n, h] of R.n) {
    const used = ws.filter(w => now - w.ts < h * HOUR).length;
    rows.push({ k: 'n', h, max: n, used, free: used >= n ? ws[n - 1].ts + h * HOUR : 0 });       // the n-th newest one has to be old enough
  }
  // list: the ones that count now, newest first; win: each one counts for this long, or end: all of them stop counting then
  const cash = (k, max, list, win, end) => {
    if (!max) return;
    const used = list.reduce((s, w) => s + w.iqd, 0), fits = sum => (need ? sum + need <= max : sum < max);
    let free = 0;
    if (!fits(used)) {
      free = Infinity;
      if (end) { if (fits(0)) free = end; }
      else for (let i = list.length - 1, sum = used; i >= 0; i--) { sum -= list[i].iqd; if (fits(sum)) { free = list[i].ts + win; break; } }
    }
    const left = Math.max(0, max - used);
    rows.push({ k, max, used, left, free, fit: need ? Math.floor(left / need) : 0 });
  };
  if (R.wk === 'roll') cash('week', R.week, ws.filter(w => now - w.ts < 7 * DAY), 7 * DAY, 0);
  else { const a = weekStart(now, R.wk); cash('week', R.week, ws.filter(w => w.ts >= a), 0, sod(addDays(a, 7))); }
  const all = pre ? ws.concat({ ts: pre.ts, iqd: pre.iqd }).sort((a, b) => b.ts - a.ts) : ws;
  if (R.mo === 'roll') cash('month', R.month, all.filter(w => now - w.ts < 30 * DAY), 30 * DAY, 0);
  else { const a = monthStart(now); cash('month', R.month, all.filter(w => w.ts >= a), 0, monthStart(now, 1)); }
  return { rows, free: Math.max(0, ...rows.map(r => r.free)) };
}
const LIM_MANY = 20;       // this many in a row: no limit worth showing
function limState(k, now = Date.now()) {
  const R = LIM().rules, need = limEst(R.amt, R.cur);
  // no limit looks back further than 60 days
  const ws = limOutsOf(k.id).filter(w => now - w.ts < 61 * DAY).map(w => (w.iqd ? w : Object.assign({}, w, { iqd: limIqd(w) })));
  const { rows, free } = limCalc(ws, k.pre, now, need);
  // how many usual withdrawals are possible now, one after the other, and when the next one is after those
  let can = 0, next = 0;
  if (!free) for (let sim = ws; can < LIM_MANY && !next;) { sim = [{ ts: now, iqd: need }].concat(sim).sort((a, b) => b.ts - a.ts); can++; next = limCalc(sim, k.pre, now, need).free; }
  // only the money is short: what still fits now, in round amounts a cash machine gives
  let part = 0;
  const cashRows = rows.filter(r => r.k !== 'n');
  if (free && need && cashRows.length && !rows.some(r => r.k === 'n' && r.free)) {
    const v = Math.min(...cashRows.map(r => r.left)) / need * R.amt, step = R.cur === 'IQD' ? 1e5 : v >= 1e5 ? 1e4 : 1e3;
    part = Math.min(Math.floor(v / step) * step, R.amt - step);
  }
  const from = R.mo === 'roll' ? now - 30 * DAY + 1 : monthStart(now), mine = ws.filter(w => w.ts >= from), pre = limPre(k, now);
  const used = mine.reduce((s, w) => s + w.iqd, 0) + pre, one = new Set(mine.map(w => w.cur));
  return { k, ws, rows, free, can, next, part: Math.max(0, part), need, pre, why: free ? rows.find(r => r.free === free) : null,
    count: mine.length, used, left: R.month ? Math.max(0, R.month - used) : null, cash: one.size === 1 ? [mine.reduce((s, w) => s + w.amt, 0), mine[0].cur] : null };
}
// every card: the ones that can withdraw first (most possible, then most left), then the soonest
function limNow(now = Date.now()) {
  const list = LIM().cards.map(k => limState(k, now)).sort((a, b) => (b.can ? 1 : 0) - (a.can ? 1 : 0) || (a.can ? b.can - a.can || (b.left || 0) - (a.left || 0) : a.free === b.free ? 0 : a.free - b.free) || a.k.c - b.k.c);
  const next = list.find(x => !x.can && x.free < Infinity) || null;
  return { list, n: list.length, ready: list.filter(x => x.can).length, next, left: LIM().rules.month ? list.reduce((s, x) => s + x.left, 0) : null };
}

/* ---- words ---- */
const limAmt = R => `${money(R.amt, R.cur)} ${esc(R.cur)}`;
const limSpan = h => (h % 24 ? plural(h, 'hour') : plural(h / 24, 'day'));
const limName = r => (r.k === 'n' ? `In ${limSpan(r.h)}` : r.k === 'week' ? (LIM().rules.wk === 'roll' ? 'In 7 days' : 'This week') : LIM().rules.mo === 'roll' ? 'In 30 days' : 'This month');
const limReason = r => (r.k === 'n' ? `${plural(r.max, 'withdrawal')} in ${limSpan(r.h)}` : `${nfmt(r.max)} IQD ${r.k === 'week' ? (LIM().rules.wk === 'roll' ? 'in 7 days' : 'a week') : LIM().rules.mo === 'roll' ? 'in 30 days' : 'a month'}`) + ' is the limit.';
// a time from now on: "1:05 AM", "tomorrow, 1:05 AM", "Tue, Dec 29, 9:05 PM"; at: "at 1:05 AM", "on Tue, Dec 29 at 9:05 PM"
function limWhen(ts, at = false) {
  const t = Math.ceil(ts / 60000) * 60000, d = Math.round((sod(t) - sod(Date.now())) / DAY), hm = t === sod(t) ? '' : fT(t);
  const day = d <= 0 ? '' : d === 1 ? 'tomorrow' : sp(LIM_DAY.format(t));
  if (at) return [day && d > 1 ? `on ${day}` : day, hm ? `at ${hm}` : ''].filter(Boolean).join(' ') || 'at midnight';
  return [day, hm].filter(Boolean).join(', ') || 'midnight';
}
const LIM_DAY = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
// the time to go: "2:45:12", from a day on "2d 19h"; short: "2h 45m"
function limLeft(ms, short = false) {
  const s = Math.max(0, Math.ceil(ms / 1000)), two = (a, x, b, y) => `${a}${x}${b ? ` ${b}${y}` : ''}`;
  if (s >= 86400) return two(Math.floor(s / 86400), 'd', Math.floor(s % 86400 / 3600), 'h');
  if (short) { const m = Math.ceil(s / 60); return m >= 60 ? two(Math.floor(m / 60), 'h', m % 60, 'm') : `${m}m`; }
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`;
}
// text that counts down by itself (see limTick)
const limTimer = (ts, short = false) => `<span data-lt="${ts}"${short ? ' data-s="1"' : ''}>${limLeft(ts - Date.now(), short)}</span>`;

/* ---- the clock: once a second while a countdown is on the screen ---- */
let limClockT = null;
function limClock() {
  const on = !!$('[data-lt]');
  if (on && !limClockT) limClockT = setInterval(limTick, 1000);
  else if (!on && limClockT) { clearInterval(limClockT); limClockT = null; }
}
function limTick() {
  if (document.hidden || !S) return;
  const now = Date.now();
  let due = false;
  for (const el of $$('[data-lt]')) {
    const ms = +el.dataset.lt - now;
    if (ms <= 0) due = true;
    else { const t = limLeft(ms, !!el.dataset.s); if (el.textContent !== t) el.textContent = t; }
  }
  for (const c of $$('[data-lr]')) { const [a, b] = c.dataset.lr.split(',').map(Number); c.setAttribute('stroke-dasharray', limArc((now - a) / (b - a))); }
  if (due) refresh();      // one of them can withdraw again
}
const LIM_C = 2 * Math.PI * 55;
const limArc = p => `${(LIM_C * clamp(p || 0, 0.004, 1)).toFixed(1)} ${LIM_C.toFixed(1)}`;

/* ---- the card on Home ---- */
function limCardHTML(opts = {}) {
  const x = limNow(), tag = opts.act ? 'button' : 'div', nm = x.next ? esc(x.next.k.name) : '';
  let big, chips = [];
  if (!x.n) big = ['Count your bank cards', 'Add a card', ' s'];
  else if (x.ready) {
    big = ['Ready now', `${x.ready}<small>of ${plural(x.n, 'card')}</small>`, ''];
    if (x.next) chips.push(`<i class="nx"><span>Next:</span><bdi>${nm}</bdi><span>in ${limTimer(x.next.free, true)}</span></i>`);
  } else if (x.next) big = [`<span>Next:</span><bdi>${nm}</bdi>`, limTimer(x.next.free), ''];
  else big = ['No card can withdraw', 'Check the limits', ' s'];
  if (x.n && x.left != null) chips.push(`<i>${nfmt(x.left)} IQD left</i>`);
  return `<${tag} class="mc lgc lmc ${inkCls(opts.color || S.settings.limColor)}"${opts.act ? ` data-act="${opts.act}"` : ''} aria-label="My card limit. ${x.n ? `${x.ready} of ${plural(x.n, 'card')} ready` : 'No cards yet'}."><span class="holo"></span><span class="lm-ic">${ic('timer', 156, 1.1)}</span>
    <span class="mc-lo lg-lo"><b>my</b><br>card limit</span><span class="mc-cp">${x.n ? plural(x.n, 'card') : ''}</span>
    <span class="lg1${big[2]}"><span class="k">${big[0]}</span><span class="v">${big[1]}</span></span>${chips.length ? `<span class="dn-eq">${chips.join('')}</span>` : ''}</${tag}>`;
}
// what the strip says when this card is behind another one
function limPeek() {
  const x = limNow();
  return !x.n ? '<small>bank cards</small>None yet' : x.ready || !x.next ? `<small>ready now</small>${x.ready} of ${x.n}` : `<small>next card in</small>${limTimer(x.next.free, true)}`;
}
function limPill(x) {
  if (x.can) return `<span class="lm-s ok">${ic('check', 15, 3)}Ready${x.can > 1 && x.can < LIM_MANY ? `<b>\u00d7${x.can}</b>` : ''}</span>`;
  return `<span class="lm-s wait">${ic('timer', 16, 2.6)}${x.free < Infinity ? limTimer(x.free) : 'Not possible'}</span>`;
}
function limRow(x) {
  const m = LIM().rules.month, w = plural(x.count, 'withdrawal');
  return `<button class="lm-c" data-act="limOpen" data-id="${x.k.id}" style="${limGrad(x.k)}"><span class="lm-h"><span class="lm-mini"><i></i></span><span class="lm-n"><bdi>${esc(x.k.name)}</bdi></span>${limPill(x)}</span>
    ${m ? `<span class="lm-bar"><i style="width:${clamp(x.used / m * 100, 0, 100).toFixed(1)}%"></i></span>` : ''}<span class="lm-f"><span>${w}</span><span>${m ? `<b>${nfmt(x.left)}</b> IQD left` : `<b>${nfmt(x.used)}</b> IQD`}</span></span></button>`;
}
function limHome(p, st) {
  const x = limNow();
  let c;
  if (x.n) c = secHead('Your cards', `<span class="hint">${LIM().rules.mo === 'roll' ? 'The last 30 days' : 'This month'}</span>`) + `<div class="lm-l">${x.list.map(limRow).join('')}</div>`;
  else {
    const R = LIM().rules, rows = R.n.map(([n, h]) => [`In ${limSpan(h)}`, plural(n, 'withdrawal')]).concat(R.week ? [['In a week', `${nfmt(R.week)} IQD`]] : [], R.month ? [['In a month', `${nfmt(R.month)} IQD`]] : []);
    c = `<div class="don-st"><div class="empty-ic">${ic('timer', 28, 2)}</div><h2>Add your bank cards</h2>
      <p>Give each card a name. Tap once when you withdraw: the app counts it, shows what is left, and when you can withdraw again.</p>
      <button class="btn" data-act="limAdd">${ic('plus', 20, 2.6)}Add a card</button></div>`
      + groupLabel('Your bank\u2019s limits, for each card') + `<div class="list">${rows.map(([a, b]) => `<button class="row set" data-act="limits"><span class="row-b"><span class="row-t">${a}</span></span><span class="row-v">${b}</span></button>`).join('')}</div>` + footNote('Tap one to change it.');
  }
  return largeHeader('Card limit', iconBtn('limits', 'sliders', 'Bank limits') + iconBtn('limAdd', 'plus', 'Add a card'))
    + `<div class="hgrid ledger-home"><div class="h-card">${homeCards(p, st)}</div><div class="h-cats">${c}</div></div>`;
}

/* ---- one bank card ---- */
function limBig(x) {
  const k = x.k, wait = !x.can && x.free < Infinity, from = x.ws[0] ? x.ws[0].ts : k.pre ? k.pre.ts : Date.now(), R = LIM().rules;
  const arc = wait ? limArc((Date.now() - from) / (x.free - from)) : limArc(1);
  const long = wait && x.free - Date.now() >= 10 * HOUR && x.free - Date.now() < DAY ? ' class="lo"' : '';       // "10:54:00" is a little wide for the ring
  const mid = x.can ? `<b>Ready</b><small>${x.can < LIM_MANY ? plural(x.can, 'withdrawal') : 'withdraw now'}</small>` : wait ? `<b${long}>${limTimer(x.free)}</b><small>to go</small>` : '<b>Wait</b><small>see below</small>';
  return `<div class="mc lm-big" style="${limGrad(k)}"><span class="holo"></span><span class="lm-bn"><bdi>${esc(k.name)}</bdi></span><span class="chip"></span>
    <span class="lm-ring"><svg viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="55"/><circle cx="64" cy="64" r="55" stroke-dasharray="${arc}"${wait ? ` data-lr="${from},${x.free}"` : ''}/></svg><span class="lm-rt">${mid}</span></span>
    <span class="lm-bk"><span class="k">${R.month ? 'Left' : 'Withdrawn'} ${R.mo === 'roll' ? 'in 30 days' : 'this month'}</span><span class="v">${nfmt(R.month ? x.left : x.used)}<small>IQD</small></span></span></div>`;
}
function limWhy(x) {
  const a = limAmt(LIM().rules), part = x.part ? `Now only about <b>${money(x.part, LIM().rules.cur)} ${esc(LIM().rules.cur)}</b> more.` : '';
  if (x.can >= LIM_MANY) return `You can withdraw ${a} now.`;
  if (x.can) return `You can withdraw ${a} <b>${x.can === 1 ? 'once' : x.can === 2 ? 'twice' : `${x.can} times`}</b> now.${x.next < Infinity ? `<br>After that, wait until <b>${limWhen(x.next)}</b>.` : ''}`;
  if (x.free === Infinity) return `${a} is too much: ${limReason(x.why)}<br>${part || 'Change the usual amount in Bank limits.'}`;
  return `Next withdrawal: <b>${limWhen(x.free)}</b><br>${limReason(x.why)}${part ? `<br>${part}` : ''}`;
}
function limRuleRow(r) {
  const when = !r.free ? '' : r.free < Infinity ? `Free ${limWhen(r.free, true)}` : 'Less than the usual amount', cls = `lm-r${r.free ? ' full' : ''}`;
  if (r.k === 'n') {
    const dots = r.max <= 8 ? `<span class="lm-d">${Array.from({ length: r.max }, (_, i) => `<i${i < r.used ? ' class="on"' : ''}></i>`).join('')}</span>` : '';
    return `<div class="${cls}"><span class="t">${limName(r)}</span><span class="q">${dots}${r.used} of ${r.max}</span>${when ? `<span class="fr">${when}</span>` : ''}</div>`;
  }
  const more = when || (r.fit ? `${r.fit} more of ${limAmt(LIM().rules)}` : '');
  return `<div class="${cls}"><span class="t">${limName(r)}</span><span class="q">${nfmt(r.used)} <small>of ${nfmt(r.max)} IQD</small></span><span class="lm-bar"><i style="width:${clamp(r.used / r.max * 100, 0, 100).toFixed(1)}%"></i></span>
    <span class="fr">${nfmt(r.left)} IQD left${more ? ` \u00b7 ${more}` : ''}</span></div>`;
}
function limOutRow(w, k) {
  const q = limIqd(w);
  return `<button class="row" data-act="limOut" data-id="${w.id}"><span class="sq" style="${limGrad(k)};width:38px;height:38px;border-radius:11px">${ic('banknote', 20, 2)}</span><span class="row-b"><span class="row-t">${money(w.amt, w.cur)} ${esc(w.cur)}</span><span class="row-s">${q ? `${w.x ? '' : '\u2248 '}${nfmt(q)} IQD` : 'No rate yet'}</span></span>
    <span class="row-a">${fT(w.ts)}<small>${dateShort(w.ts)}</small></span></button>`;
}
PAGES.limit = pg => {
  const k = limCardOf(pg.id);
  if (!k) return null;
  const x = limState(k), R = LIM().rules, all = limOutsOf(k.id), shown = pg.all ? all : all.slice(0, 20), a = limAmt(R);
  let h = navBar('', `<button class="nb-i" data-act="limEdit" data-id="${k.id}" aria-label="Edit card">${ic('pencil', 20, 2)}</button>`);
  h += `<div class="mcw">${limBig(x)}</div><p class="lm-why">${limWhy(x)}</p>`;
  h += x.can ? `<button class="btn lm-go" data-act="limQuick" data-id="${k.id}">${ic('plus', 22, 2.6)}I withdrew ${a}</button><button class="btn plain" data-act="limNew" data-id="${k.id}">Other amount or time</button>`
    : `<button class="btn plain" data-act="limNew" data-id="${k.id}">I withdrew anyway</button>`;
  h += `<div class="stats"><div><span class="k">Withdrawn ${R.mo === 'roll' ? 'in 30 days' : 'this month'}</span><span class="v">${x.count}<small>${x.count === 1 ? 'time' : 'times'}${x.cash ? ` \u00b7 ${money(x.cash[0], x.cash[1])} ${esc(x.cash[1])}` : ''}</small></span></div>
    <div><span class="k">In dinars</span><span class="v">${nfmt(x.used)}<small>IQD</small></span></div></div>`;
  h += `<div class="gl gl-r"><span>Bank limits</span><button class="lnk" data-act="limits">Change</button></div>` + (x.rows.length ? `<div class="list">${x.rows.map(limRuleRow).join('')}</div>` : footNote('No limits. Tap Change to add them.'));
  if (all.length || x.pre) {
    h += secHead('Withdrawals', `<span class="sh-n">${plural(all.length, 'entry', 'entries')}</span>`) + `<div class="list">${shown.map(w => limOutRow(w, k)).join('')}`
      + (x.pre ? `<button class="row" data-act="limEdit" data-id="${k.id}"><span class="sq" style="${limGrad(k)};width:38px;height:38px;border-radius:11px">${ic('restore', 19, 2)}</span><span class="row-b"><span class="row-t">Before the app</span><span class="row-s">Counted in the month</span></span><span class="row-a">${nfmt(x.pre)}<small>IQD</small></span></button>` : '') + '</div>';
    if (shown.length < all.length) h += `<button class="btn plain" data-act="limAll">Show all ${all.length}</button>`;
    if (shown.some(w => !w.x && w.cur !== 'IQD')) h += footNote('\u2248 is an estimate at the Iraqi card rate. Tap a withdrawal to write the number from your bank\u2019s message.');
  }
  return h;
};

/* ---- add or edit a bank card ---- */
let limEd = null;
function openLimCard(id) {
  const k = id ? limCardOf(id) : null, used = new Set(LIM().cards.map(c => c.col)), free = BOOK_COLS.find(i => !used.has(i));
  const e = limEd = { id: k ? k.id : null, col: k ? k.col : free == null ? BOOK_COLS[LIM().cards.length % BOOK_COLS.length] : free };
  const n = k ? LIM().outs.filter(w => w.k === k.id).length : 0, pre = k ? limPre(k) : 0, R = LIM().rules, one = limEst(R.amt, R.cur);
  openSheet(`${sheetNav(k ? 'Edit card' : 'New card', `<button class="snav-a" data-act="limSaveCard">${k ? 'Save' : 'Add'}</button>`)}
    <p class="gl">Name</p><div class="list"><input id="lmName" class="field in-list" type="text" maxlength="30" dir="auto" autocomplete="off" enterkeyhint="done" placeholder="e.g. Sara" value="${k ? esc(k.name) : ''}"></div>
    <p class="fn">Any name you know it by. Never the card number.</p>
    <p class="gl">Color</p><div class="dots">${PAL.map((x, i) => `<button class="dot${i === e.col ? ' on' : ''}" data-act="limCol" data-i="${i}" style="background:linear-gradient(180deg,${x[0]},${x[1]})" aria-label="Color ${i + 1}"></button>`).join('')}</div>
    <p class="gl">Already withdrawn ${R.mo === 'roll' ? 'in 30 days' : 'this month'}</p><div class="list"><label class="row set"><span class="row-b"><span class="row-t">In dinars</span></span><input id="lmPre" class="field rt-in wide" type="text" inputmode="numeric" autocomplete="off" placeholder="0" value="${pre ? nfmt(pre) : ''}" aria-label="Already withdrawn, in dinars"><span class="row-v">IQD</span></label></div>
    <p class="fn">Optional.${one ? ` One of ${limAmt(R)} is about ${nfmt(one)} IQD.` : ''} The countdown needs the last 7 days: leave those out here, and add them one by one after this.</p>
    ${k ? `<button class="btn red mt" data-act="limDelCard" data-id="${k.id}">${ic('trash', 18, 2)}Delete card</button><p class="fn center">${n ? `Its ${plural(n, 'withdrawal')} ${n === 1 ? 'is' : 'are'} deleted too.` : 'It has no withdrawals.'}</p>` : ''}`, { kind: 'limcard', onClose: () => { if (limEd === e) limEd = null; } });
  const i = $('#lmName');
  if (i) { i.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); i.blur(); } }); if (!k) setTimeout(() => { if (i.isConnected) i.focus(); }, 350); }
}
const limDinars = id => okIqd(parseAmount((($(id) || {}).value || ''), '.') || 0);
function saveLimCard() {
  const e = limEd;
  if (!e) return;
  const name = (($('#lmName') || {}).value || '').trim().slice(0, 30);
  if (!name) { toast('Write a name first.'); return; }
  if (toAscii(name).replace(/[\s.-]/g, '').match(/\d{10}/)) { toast('Use a name, not the card number.'); return; }       // it would end up in backups
  if (LIM().cards.some(c => c.id !== e.id && c.name.toLowerCase() === name.toLowerCase())) { toast(`\u201c${name}\u201d already exists`); return; }
  const before = snapshot(), iqd = limDinars('#lmPre');
  let k = e.id ? limCardOf(e.id) : null;
  if (e.id && !k) { closeSheet(); return; }
  if (!k) { k = { id: uid(), name, col: e.col, c: Date.now() }; LIM().cards.push(k); }
  else { k.name = name; k.col = e.col; }
  if (!iqd) delete k.pre;
  else if (iqd !== limPre(k)) k.pre = { ts: Date.now(), iqd };
  persist(); closeSheet(); refresh();
  withUndo(e.id ? `Saved \u00b7 ${name}` : `Added \u00b7 ${name}`, before);
}
function deleteLimCard(id) {
  const k = limCardOf(id);
  if (!k) return;
  const n = LIM().outs.filter(w => w.k === id).length;
  confirmSheet({ title: `Delete \u201c${esc(k.name)}\u201d?`, text: n ? `Its ${plural(n, 'withdrawal')} ${n === 1 ? 'is' : 'are'} deleted too.` : 'It has no withdrawals.', ok: 'Delete', danger: true, onOk: () => {
    const before = snapshot(), L = LIM();
    L.cards = L.cards.filter(c => c.id !== id);
    L.outs = L.outs.filter(w => w.k !== id);
    persist(); closeAll();
    if (topPage() && topPage().page === 'limit') ui.stack.pop();
    render();
    withUndo(`Deleted \u00b7 ${k.name}`, before, true);
  } });
}

/* ---- a withdrawal ---- */
// one tap: the usual amount, now
let limTapAt = 0;
function limQuick(id) {
  const k = limCardOf(id), R = LIM().rules, now = Date.now();
  if (!k || (now >= limTapAt && now - limTapAt < 1500)) return;         // two quick taps are one withdrawal
  limTapAt = now;
  const before = snapshot();
  LIM().outs.push({ id: uid(), k: k.id, amt: R.amt, cur: R.cur, iqd: limEst(R.amt, R.cur), ts: now, c: now });
  persist(); refresh();
  withUndo(`Saved \u00b7 ${k.name}, ${money(R.amt, R.cur)} ${R.cur}`, before);
}
const isoMin = ts => { const d = new Date(ts); return `${dateKey(ts)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
let limOt = null;
// o: { out: the one to edit } or { k: the card it is for }
function openLimOut(o = {}) {
  const w = o.out || null, R = LIM().rules, cards = LIM().cards;
  if (!cards.length) { openLimCard(null); return; }
  const now = Date.now(), e = limOt = { id: w ? w.id : null, k: w ? w.k : o.k || (cards.length === 1 ? cards[0].id : null), cur: w ? w.cur : R.cur, ts0: w ? w.ts : 0, when0: isoMin(w ? w.ts : now) };
  openSheet(`<div class="dbt">${sheetNav(w ? 'Edit withdrawal' : 'New withdrawal', w ? `<button class="snav-a red" data-act="limDelOut" data-id="${w.id}">Delete</button>` : '')}
    <div class="dbt-body">${cards.length > 1 ? `<p class="gl">${e.k ? 'Card' : 'Which card?'}</p><div class="chips" id="lmCards"></div>` : ''}
      <div class="dbt-amt"><input id="lmAmt" type="text" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Amount" value="${amtDisplay(amtString(w ? w.amt : R.amt, w ? w.cur : R.cur))}"></div>
      <div class="chips dbt-cur" id="lmCur"></div><p class="add-sub" id="lmFx"></p>
      <p class="gl">When</p><input id="lmWhen" class="field" type="datetime-local" value="${e.when0}" max="${isoMin(now)}" aria-label="When">
      <p class="gl">From the bank\u2019s message (optional)</p><div class="list"><label class="row set"><span class="row-b"><span class="row-t">In dinars</span></span><input id="lmIqd" class="field rt-in wide" type="text" inputmode="numeric" autocomplete="off" value="${w && w.x ? nfmt(w.iqd) : ''}" aria-label="In dinars, from the bank\u2019s message"><span class="row-v">IQD</span></label></div>
      <p class="fn" id="lmIqdN"></p>
      <button class="btn mt" id="lmSave" data-act="limSaveOut">Save</button></div></div>`, { cls: 'lsh', kind: 'limout', onClose: () => { if (limOt === e) limOt = null; } });
  drawLimOut();
  for (const id of ['#lmAmt', '#lmIqd']) { const i = $(id); if (i) i.addEventListener('input', drawLimOut); }
}
function drawLimOut() {
  const e = limOt;
  if (!e) return;
  const w = e.id ? limOutOf(e.id) : null, cents = okAmt((parseAmount(($('#lmAmt') || {}).value || '', '.') || 0) * 100), exact = limDinars('#lmIqd');
  const cs = $('#lmCards'), cu = $('#lmCur'), fx = $('#lmFx'), iq = $('#lmIqd'), nt = $('#lmIqdN'), sv = $('#lmSave');
  if (cs) cs.innerHTML = LIM().cards.map(k => `<button class="chp${k.id === e.k ? ' on' : ''}" data-act="limOutCard" data-id="${k.id}"><i style="background:${(PAL[k.col] || PAL[8])[1]}"></i>${esc(k.name)}</button>`).join('');
  const favs = Array.from(new Set([e.cur, LIM().rules.cur].concat(S.settings.favorites))).slice(0, 5);
  if (cu) cu.innerHTML = favs.map(c => `<button class="chp${c === e.cur ? ' on' : ''}" data-act="limOutCur" data-c="${c}">${c}</button>`).join('') + '<button class="chp" data-act="limOutMore">More</button>';
  const est = w && !w.x && w.amt === cents && w.cur === e.cur && w.iqd ? w.iqd : cents ? limEst(cents, e.cur) : 0;
  if (fx) fx.innerHTML = exact ? `<b>${nfmt(exact)} IQD</b> of the limit` : est ? `\u2248 <b>${nfmt(est)} IQD</b> of the limit` : cents ? 'The dinars are added when the rates load.' : '';
  if (iq) iq.placeholder = est ? nfmt(est) : '0';
  const odd = exact && est && (exact < est * .7 || exact > est * 1.4);
  if (nt) { nt.textContent = odd ? `The estimate is ${nfmt(est)} IQD. Is this number right?` : 'The exact number the bank took. It also corrects the next estimates.'; nt.classList.toggle('o', !!odd); }
  if (sv) sv.disabled = !(cents > 0) || !limCardOf(e.k);
}
function saveLimOut() {
  const e = limOt;
  if (!e) return;
  const cents = okAmt((parseAmount(($('#lmAmt') || {}).value || '', '.') || 0) * 100), k = limCardOf(e.k), v = ($('#lmWhen') || {}).value || '', L = LIM();
  if (!cents || !k) return;
  // an unchanged time keeps its seconds: the countdown needs them
  const ts = !v || v === e.when0 ? e.ts0 || Date.now() : new Date(v).getTime();
  if (!(ts > T_MIN)) { toast('Pick the date and time.'); return; }
  if (ts > Date.now() + 60000) { toast('That time is still to come.'); return; }
  const before = snapshot(), exact = limDinars('#lmIqd');
  let w = e.id ? limOutOf(e.id) : null;
  if (e.id && !w) { closeSheet(); return; }
  const keep = w && !w.x && w.amt === cents && w.cur === e.cur ? w.iqd : 0, had = !!(w && w.x);
  if (!w) { w = { id: uid(), c: Date.now() }; L.outs.push(w); }
  Object.assign(w, { k: k.id, amt: cents, cur: e.cur, ts });
  if (exact) { w.iqd = exact; w.x = 1; limLearn(w); }
  else { delete w.x; if (had && !L.outs.some(o => o.x)) L.rules.f = 1; w.iqd = keep || limEst(cents, e.cur); }
  persist(); closeSheet(); refresh();
  withUndo(`Saved \u00b7 ${k.name}, ${money(cents, e.cur)} ${e.cur}`, before);
}
// The bank's own number for a withdrawal corrects the next estimates: its rate and fees are a little different.
function limLearn(w) {
  const L = LIM();
  if (w.cur === 'IQD' || L.outs.some(o => o !== w && o.x && o.cur !== 'IQD' && o.ts > w.ts)) return;        // only the latest one
  const f = fxFor(w.amt, w.cur, 'card', null), r = f && f.iqd ? w.iqd / f.iqd : 0;
  if (r >= .7 && r <= 1.4) L.rules.f = Math.round(r * 1e4) / 1e4;
}
function deleteLimOut(id) {
  const w = limOutOf(id), k = w && limCardOf(w.k), before = snapshot(), L = LIM();
  if (!w) { closeSheet(); return; }
  L.outs = L.outs.filter(o => o.id !== id);
  persist(); closeSheet(); refresh();
  withUndo(`Deleted \u00b7 ${k ? k.name + ', ' : ''}${money(w.amt, w.cur)} ${w.cur}`, before, true);
}

/* ---- all cards together ---- */
function openLimSum() {
  const x = limNow(), R = LIM().rules;
  if (!x.n) { openLimCard(null); return; }
  const used = x.list.reduce((s, c) => s + c.used, 0), n = x.list.reduce((s, c) => s + c.count, 0), cash = {};
  for (const c of x.list) if (c.cash) cash[c.cash[1]] = (cash[c.cash[1]] || 0) + c.cash[0];
  const cs = Object.keys(cash).sort(curOrder), row = c => `<button class="row set" data-act="limOpen" data-id="${c.k.id}"><span class="lm-mini" style="${limGrad(c.k)}"><i></i></span><span class="row-b"><span class="row-t"><bdi>${esc(c.k.name)}</bdi></span><span class="row-s">${plural(c.count, 'withdrawal')}</span></span><span class="row-v ink">${nfmt(R.month ? c.left : c.used)} IQD</span></button>`;
  openSheet(`${head('All your cards', R.mo === 'roll' ? 'The last 30 days' : MONTHS_LONG[new Date().getMonth()])}
    <div class="stats in-sheet"><div><span class="k">Withdrawals</span><span class="v">${n}</span></div><div><span class="k">In cash</span><span class="v">${cs.length ? `${money(cash[cs[0]], cs[0])}<small>${esc(cs[0])}</small>` : '\u2013'}</span></div>
      <div><span class="k">Withdrawn</span><span class="v">${nfmt(used)}<small>IQD</small></span></div>${R.month ? `<div><span class="k">Left</span><span class="v">${nfmt(x.left)}<small>IQD</small></span></div>` : ''}</div>
    <p class="gl">${R.month ? 'Left on each card' : 'Withdrawn with each card'}</p><div class="list">${x.list.map(row).join('')}</div>
    <p class="fn">Withdrawals are not counted as expenses.</p>
    <div class="sh-acts"><button class="btn plain" data-act="close">Close</button></div>`, { kind: 'limsum' });
}

/* ---- the bank's limits ---- */
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const limIsBank = R => sigRules(Object.assign({}, R, { f: 1 })) === sigRules(limRules0());
PAGES.limits = () => {
  const R = LIM().rules, est = limEst(R.amt, R.cur);
  const val = (act, t, v, s = '', d = '') => `<button class="row set" data-act="${act}"${d}><span class="row-b"><span class="row-t">${t}</span>${s ? `<span class="row-s">${s}</span>` : ''}</span><span class="row-v">${v}</span>${chev()}</button>`;
  const step = ([n, h]) => `<div class="row set"><span class="row-b"><span class="row-t">In ${limSpan(h)}</span></span><span class="st2"><button data-act="limStep" data-h="${h}" data-d="-1" aria-label="Fewer">\u2212</button><b>${n}</b><button data-act="limStep" data-h="${h}" data-d="1" aria-label="More">+</button></span></div>`;
  return navBar('') + bigTitle('Bank limits') + '<p class="sub-t">What your bank allows for each card. Change them here if the bank does.</p>'
    + groupLabel('Withdrawals at most') + `<div class="list">${R.n.map(step).join('')}<button class="row set" data-act="limAddRule"><span class="row-b"><span class="row-t blue">Add a limit</span></span></button></div>`
    + groupLabel('Money at most') + `<div class="list">${val('limMoney', 'In a week', R.week ? `${nfmt(R.week)} IQD` : 'No limit', '', ' data-v="week"')}${R.week ? val('limWk', 'A week is', R.wk === 'roll' ? 'The last 7 days' : `From ${WEEKDAYS[R.wk]}`) : ''}
      ${val('limMoney', 'In a month', R.month ? `${nfmt(R.month)} IQD` : 'No limit', '', ' data-v="month"')}${val('limMo', 'A month is', R.mo === 'roll' ? 'The last 30 days' : 'From the 1st')}</div>`
    + groupLabel('Each withdrawal') + `<div class="list">${val('limUsual', 'Usual amount', limAmt(R), est ? `\u2248 ${nfmt(est)} IQD${R.f !== 1 ? ', like your bank\u2019s last message' : ''}` : '')}${val('iqdInfo', 'Iraqi card rate', `${rateFmt(S.settings.cardRate)} IQD`, 'for 1 USD')}</div>`
    + footNote('The bank counts in dinars. The app estimates them from the amount, so its numbers can be a little different from the bank\u2019s.')
    + (limIsBank(R) ? '' : '<button class="btn plain" data-act="limReset">Back to the first limits</button>');
};
function limChange(fn, msg = '') {
  const before = snapshot();
  fn(LIM().rules);
  LIM().rules.n.sort((a, b) => a[1] - b[1]);
  persist(); refresh();
  if (msg) withUndo(msg, before);
}
function openLimMoney(k) {
  const R = LIM().rules;
  openSheet(`${head(k === 'week' ? 'Money in a week' : 'Money in a month', 'The most one card can withdraw, in dinars.')}
    <div class="rate-in"><input id="lmMax" class="field" type="text" inputmode="numeric" autocomplete="off" value="${R[k] ? nfmt(R[k]) : ''}" placeholder="No limit" aria-label="Dinars"><span>IQD</span></div>
    <p class="fn">Leave it empty for no limit.</p><div class="sh-acts"><button class="btn" data-act="limMoneyOk" data-v="${k}">Save</button></div>`, { kind: 'limmoney' });
}
function openLimUsual() {
  const R = LIM().rules;
  limUs = { cur: R.cur };
  openSheet(`${head('Usual amount', 'One tap on a card saves this withdrawal.')}<div class="dbt-amt"><input id="lmUs" type="text" inputmode="decimal" placeholder="0" autocomplete="off" aria-label="Usual amount" value="${amtDisplay(amtString(R.amt, R.cur))}"></div>
    <div class="chips dbt-cur" id="lmUsCur"></div><div class="sh-acts"><button class="btn" data-act="limUsualOk">Save</button></div>`, { kind: 'limusual', onClose: () => { limUs = null; } });
  drawLimUsual();
}
let limUs = null;
function drawLimUsual() {
  const el = $('#lmUsCur');
  if (el && limUs) el.innerHTML = Array.from(new Set([limUs.cur].concat(S.settings.favorites))).slice(0, 5).map(c => `<button class="chp${c === limUs.cur ? ' on' : ''}" data-act="limUsCur" data-c="${c}">${c}</button>`).join('');
}
function openLimRule() {
  openSheet(`${head('Add a limit', 'For example 10 withdrawals in 7 days.')}
    <div class="list"><label class="row set"><span class="row-b"><span class="row-t">Withdrawals</span></span><input id="lmRn" class="field rt-in" type="text" inputmode="numeric" autocomplete="off" placeholder="10"></label>
      <label class="row set"><span class="row-b"><span class="row-t">In how many days</span></span><input id="lmRd" class="field rt-in" type="text" inputmode="numeric" autocomplete="off" placeholder="7"></label>
      <label class="row set"><span class="row-b"><span class="row-t">Or in how many hours</span></span><input id="lmRh" class="field rt-in" type="text" inputmode="numeric" autocomplete="off" placeholder=""></label></div>
    <div class="sh-acts"><button class="btn" data-act="limRuleOk">Add</button><button class="btn plain" data-act="close">Cancel</button></div>`, { kind: 'limrule' });
}
const limNumber = id => Math.round(parseAmount((($(id) || {}).value || ''), '.') || 0);

PAGES.limColor = () => inkColorPage('Card limit color', limCardHTML(), 'limit', S.settings.limColor, 'setLimColor', 'Changes the Card Limit card on Home.');
const LIMIT_A = {
  limSum() { openLimSum(); },
  limOpen(el) { closeAll(); go('limit', { id: el.dataset.id }); },
  limAll() { const pg = topPage(); if (pg) { pg.all = true; refresh(); } },
  limAdd() { openLimCard(null); },
  limEdit(el) { if (limCardOf(el.dataset.id)) openLimCard(el.dataset.id); },
  limCol(el) { if (limEd) { limEd.col = +el.dataset.i; $$('.dots .dot').forEach(b => b.classList.toggle('on', +b.dataset.i === limEd.col)); } },
  limSaveCard() { saveLimCard(); },
  limDelCard(el) { deleteLimCard(el.dataset.id); },
  limQuick(el) { limQuick(el.dataset.id); },
  limNew(el) { openLimOut({ k: el.dataset.id }); },
  limOut(el) { const w = limOutOf(el.dataset.id); if (w) openLimOut({ out: w }); },
  limOutCard(el) { if (limOt) { limOt.k = el.dataset.id; drawLimOut(); } },
  limOutCur(el) { if (limOt) { limOt.cur = el.dataset.c; drawLimOut(); } },
  limOutMore() { if (limOt) openCurrency(limOt.cur, code => { if (limOt) { limOt.cur = code; drawLimOut(); } }, { title: 'Currency' }); },
  limSaveOut() { saveLimOut(); },
  limDelOut(el) { deleteLimOut(el.dataset.id); },
  limits() { go('limits'); },
  limStep(el) {
    const h = +el.dataset.h, r = LIM().rules.n.find(x => x[1] === h), n = r ? r[0] + +el.dataset.d : 0;
    if (!r || n > 99) return;
    if (n >= 1) { limChange(() => { r[0] = n; }); return; }
    confirmSheet({ title: 'Remove this limit?', text: `The app stops checking withdrawals in ${limSpan(h)}.`, ok: 'Remove', danger: true, onOk: () => limChange(R => { R.n = R.n.filter(x => x[1] !== h); }, `Removed \u00b7 In ${limSpan(h)}`) });
  },
  limAddRule() { openLimRule(); },
  limRuleOk() {
    const n = limNumber('#lmRn'), h = limNumber('#lmRh') || limNumber('#lmRd') * 24;
    if (!(n >= 1 && n <= 99)) { toast('Write how many withdrawals, 1 to 99.'); return; }
    if (!(h >= 1 && h <= 1440)) { toast('Write in how many days or hours, up to 60 days.'); return; }
    if (LIM().rules.n.length >= 8 && !LIM().rules.n.some(x => x[1] === h)) { toast('8 limits at most.'); return; }
    closeSheet();
    limChange(R => { R.n = R.n.filter(x => x[1] !== h).concat([[n, h]]); }, `Added \u00b7 ${plural(n, 'withdrawal')} in ${limSpan(h)}`);
  },
  limMoney(el) { openLimMoney(el.dataset.v === 'week' ? 'week' : 'month'); },
  limMoneyOk(el) { const k = el.dataset.v === 'week' ? 'week' : 'month', v = limDinars('#lmMax'); closeSheet(); limChange(R => { R[k] = v; }, v ? `Saved \u00b7 ${nfmt(v)} IQD in a ${k}` : `No limit in a ${k}`); },
  limWk() { openPicker('A week is', 'How your bank counts the weekly limit.', [['roll', 'The last 7 days', 'Each withdrawal counts for 7 days']].concat([6, 0, 1, 2, 3, 4, 5].map(d => [String(d), `From ${WEEKDAYS[d]}`, `Starts again every ${WEEKDAYS[d]}`])), String(LIM().rules.wk), 'limWkOk'); },
  limWkOk(el) { const v = el.dataset.v; closeSheet(); limChange(R => { R.wk = v === 'roll' ? 'roll' : clamp(+v || 0, 0, 6); }); },
  limMo() { openPicker('A month is', 'How your bank counts the monthly limit.', [['cal', 'From the 1st', 'Starts again on the 1st of every month'], ['roll', 'The last 30 days', 'Each withdrawal counts for 30 days']], LIM().rules.mo, 'limMoOk'); },
  limMoOk(el) { const v = el.dataset.v; closeSheet(); limChange(R => { R.mo = v === 'roll' ? 'roll' : 'cal'; }); },
  limUsual() { openLimUsual(); },
  limUsCur(el) { if (limUs) { limUs.cur = el.dataset.c; drawLimUsual(); } },
  limUsualOk() {
    const v = okAmt((parseAmount(($('#lmUs') || {}).value || '', '.') || 0) * 100), c = limUs ? limUs.cur : 'EGP';
    if (!v) { toast('Write an amount first.'); return; }
    closeSheet(); limChange(R => { R.amt = v; R.cur = c; }, `Usual amount: ${money(v, c)} ${c}`);
  },
  limReset() { const f = LIM().rules.f; limChange(R => { Object.assign(R, limRules0(), { f }); }, 'Back to the first limits'); },
  limColor() { go('limColor'); },
  setLimColor(el) { S.settings.limColor = el.dataset.c; write(); refresh(); }
};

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
      <div class="stp"><span class="n">1</span><div class="tx">In Safari, tap <b>Share</b> ${ic('share', 16, 2.2, 'inl')}<small>On iOS 26, tap <b>\u2022\u2022\u2022</b> first, then Share.</small></div></div>
      <div class="stp"><span class="n">2</span><div class="tx">Scroll down and tap <b>Add to Home Screen</b>.</div></div>
      <div class="stp"><span class="n">3</span><div class="tx">Keep <b>Open as Web App</b> on, then tap <b>Add</b>.</div></div>
      <div class="stp"><span class="n">4</span><div class="tx">Open <b>My Spending</b> from your Home Screen.</div></div></div>
    ${footNote('Already added it? Open it from the Home Screen icon. Safari and the Home Screen app keep their data separately.')}
    <button class="lnk center-b" data-act="browserOk">Use it in Safari anyway</button><div class="pad-b"></div></div>`;
}

/* ---------------- small sheets ---------------- */
const safeName = s => String(s).replace(/[\u2013\u2014]/g, '-').replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'My Spending';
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
    <p class="fn">${p.items.length ? `It can\u2019t be after your first ${w} (${fMDY(first)}).` : 'It can\u2019t be in the future.'}${prev ? ` Your last period ended on ${fMDY(prev.end)}.` : ''}</p>
    <div class="sh-acts"><button class="btn" data-act="sdOk" data-id="${p.id}">Save</button></div>`, { kind: 'startDate' });
}
function openRename(p) {
  openSheet(`${head('Rename period')}<label class="fl">Name<input id="rnIn" class="field" type="text" maxlength="60" dir="auto" autocomplete="off" placeholder="${esc(p.end == null ? 'e.g. December' : autoName(p))}" value="${esc(p.name)}"></label>
    ${footNote(p.end == null ? 'Leave it empty and it\u2019s named by its dates when you end it.' : `Leave it empty to use \u201c${esc(autoName(p))}\u201d.`)}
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

/* ---------------- actions (data-act="\u2026") ---------------- */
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
      if (old === p.currency && code !== p.currency && !addState.rate && !addState.rateLoading) toast(`No ${code} rate yet. Tap \u201cEnter rate\u201d.`);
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
      title: `Make \u201c${esc(title)}\u201d the current period?`,
      text: `New ${w}s go into it and it shows on Home. ${empty ? `Your current period has no ${w}s, so it\u2019s removed.` : `Your current period (${plural(c.items.length, w)}) is ended today and saved.`} You can switch back the same way any time.`,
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
        withUndo(`\u201c${title}\u201d is now the current period`, before);
      }
    });
  },
  delPeriod(el) {
    const p = elPeriod(el), w = isDon(p) ? 'donation' : 'expense';
    if (!p || p.end == null) return;
    confirmSheet({
      title: `Delete \u201c${esc(pTitle(p))}\u201d?`, text: `Its ${plural(p.items.length, w)} ${p.items.length === 1 ? 'is' : 'are'} deleted too. You can undo right after.`, ok: 'Delete period', danger: true,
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
    openSheet(`${head('Opening animation', 'Plays when the app starts fresh (after you swipe it away), in your card\u2019s color.')}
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
    if (reduceMotion()) { toast('It won\u2019t play while Reduce Motion is on in your iPhone settings.'); return; }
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
      .catch(() => { refresh(); toast('Couldn\u2019t update. Check your internet connection.'); });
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
    const entry = openSheet(`${head('Syncing with GitHub\u2026')}<div class="spinner"></div>`, { kind: 'gh' });
    const ok = await ghSync();
    if (ok) { closeSheet(entry); refresh(); toast('Synced with GitHub'); return; }
    if (entry.alive) entry.el.innerHTML = `${head('Couldn\u2019t sync', esc(S.settings.gh.lastError || 'Check your internet connection and try again.'))}<div class="sh-acts"><button class="btn" data-act="close">OK</button></div>`;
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
    toast('You\u2019re all set. Tap + to add an expense.');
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
/* ---------------- app updates: Settings \u203a Check for updates ----------------
 * Tap: looks on GitHub for a newer version and says clearly what it found: "You\u2019re up to date", or "Update available"
 * with its date and what\u2019s new. The update starts only after you tap Update now. Then your latest data goes to GitHub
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
const verLine = (v, d) => `Version ${esc(v)}${relDate(d) ? ' \u00b7 ' + relDate(d) : ''}`;
const noteList = t => String(t || '').split('|').map(x => x.trim().replace(/ > /g, ' \u203a ')).filter(Boolean);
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
const whatsNew = notes => notes && notes.length ? `<div class="upd-new"><b>What\u2019s new</b><ul>${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>` : '';
let updOffer = null;   // what Update now installs
async function checkUpdate() {
  if (updating) { toast('Updating\u2026 please wait.'); return; }
  const entry = openSheet(updView('wait', 'Checking for updates\u2026', `You have version ${esc(VERSION)}`), { kind: 'update' });
  const show = (...a) => { if (entry.alive) entry.el.innerHTML = updView(...a); };
  const t0 = Date.now();
  let info;
  try { info = await latestInfo(); }
  catch (e) {
    show('warn', 'Can\u2019t check right now', navigator.onLine === false ? 'You\u2019re offline. Connect to the internet and try again.' : 'Couldn\u2019t reach GitHub. Try again in a moment.', updOK);
    return;
  }
  await sleep(Math.max(0, 700 - (Date.now() - t0)));   // long enough to see that it really checked
  if (!entry.alive) return;
  if (!newerVersion(info.version, VERSION)) {
    show('ok', 'You\u2019re up to date', `My Spending ${verLine(VERSION, RELEASED).replace('Version ', '')}`, updOK);
    return;
  }
  updOffer = { entry, info };
  show('new', 'Update available', verLine(info.version, info.date), whatsNew(info.notes)
    + `<p class="upd-note">Your data stays on this ${deviceName()}. Before updating, ${ghConnected() ? 'it\u2019s saved to GitHub and ' : ''}a safety copy is kept.</p>`
    + '<div class="sh-acts"><button class="btn" data-act="updateNow">Update now</button><button class="btn plain" data-act="close">Not now</button></div>');
}
async function runUpdate() {
  const offer = updOffer;
  updOffer = null;
  if (!offer || updating || !offer.entry.alive) return;
  const { entry, info } = offer, latest = info.version;
  updating = true;
  entry.el.innerHTML = `${grab}<div class="upd"><h2>Updating to ${esc(latest)}\u2026</h2><p class="upd-sub">Keep the app open. It restarts by itself.</p></div><div class="list upd-steps"></div>`;
  const steps = $('.upd-steps', entry.el);
  const step = t => {
    steps.insertAdjacentHTML('beforeend', `<div class="row set upd-step"><span class="upd-ic"><span class="spinner sm"></span></span><span class="row-b"><span class="row-t">${esc(t)}</span><span class="row-s"></span></span></div>`);
    const row = steps.lastElementChild;
    return (ok, note = '') => {
      $('.upd-ic', row).innerHTML = ok === true ? `<span class="upd-ok">${ic('check', 15, 3)}</span>` : ok === false ? `<span class="upd-no">${ic('x', 14, 3)}</span>` : '<span class="upd-skip">\u2013</span>';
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
    done(!!ok, ok ? 'Up to date' : 'Couldn\u2019t reach GitHub. Your data is still on this phone.');
  } else done(null, 'GitHub sync is off');
  // 2. safety copy on this phone
  done = step('Safety copy on this phone');
  const flag = { from: VERSION, to: latest, at: Date.now(), items: countItems(S), periods: S.periods.length, all: countAll(S), safeAt: 0 };
  if (!write()) {      // a restart would lose what couldn't be saved
    done(false, 'The storage is full');
    await stop('Can\u2019t update yet', `This ${deviceName()} couldn\u2019t save your latest changes: its storage is full or blocked. Save a backup file first (Settings \u203a Backup and sync), make some space, then try again.`);
    return;
  }
  try {
    const at = Date.now();
    await safetySave({ at, version: VERSION, data: localStorage.getItem(KEY) || '', token: ghToken() });
    flag.safeAt = at;
    done(true, plural(flag.items, 'expense') + ' kept safe');
  } catch (e) { done(false, 'Couldn\u2019t make one. Your data stays where it is.'); }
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
    done(false, 'The download didn\u2019t finish');
    await stop('Update didn\u2019t finish', 'Nothing was changed. Check your internet connection and try again in a few minutes.');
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
  const view = updView(reached && !lost ? 'ok' : 'warn', reached ? `Updated to ${esc(VERSION)}` : 'Update didn\u2019t finish',
    lost ? 'Some expenses are missing. Open Settings \u203a Backup and sync to get them back from GitHub.'
      : reached ? `${from ? 'Your data was put back from ' + from : 'Your data is safe'} \u00b7 ${plural(countItems(S), 'expense')}`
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
  ['receipt', 'Receipt', 'A receipt prints this period\u2019s total, then tears off'],
  ['count', 'Count up', 'This period\u2019s total counts up'],
  ['wallet', 'Wallet', 'Your card flips in and slides into place'],
  ['walletsign', 'Wallet + Signature', 'Your card flips in, the name is signed on it by hand, then it slides into place'],
  ['card', 'Card', 'The screen shrinks into your card'],
  ['lime', 'Lime', 'The app icon pops up, then slides away'],
  ['shine', 'Shine', 'Your logo appears as a light passes over it, then the screen opens'],
  ['bounce', 'Bounce', 'The letters jump in one by one, then slide away'],
];
const secStr = n => (n % 1 ? n.toFixed(1) : String(n)) + ' s';
const introLabel = () => S.settings.intro === 'off' ? 'Off' : ((INTROS.find(x => x[0] === S.settings.intro) || INTROS[0])[1] + ' \u00b7 ' + secStr(S.settings.introSec));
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
  if (!storageOK) infoSheet('Storage is blocked', 'This browser isn\u2019t letting My Spending save data. Open it from the Home Screen icon, or turn off Private Browsing.');
  if (S.periods.length) {
    askPersistent();
    loadRates();
    if (ghConnected() && S.settings.gh.auto) setTimeout(ghPull, 800);
  }
  registerSW();
  playSplash();
  afterUpdate();
}
boot();
})();
