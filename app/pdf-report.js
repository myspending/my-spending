/* My Spending — PDF reports (2.0 design). Uses jsPDF (MIT) and Readex Pro (OFL). */
(function () {
  'use strict';
  var W = 595.28, H = 841.89, ML = 40, MR = 40, MT = 38, MB = 30;
  var CW = W - ML - MR, LIMIT = H - MB - 24;
  var C = { ink: '#0B0B0F', muted: '#8A8A90', sec: '#3C3C43', line: '#ECECF0', soft: '#F4F4F7', white: '#FFFFFF', up: '#C9261B', upBg: '#FFECEA', dn: '#18803F', dnBg: '#E5F6EA' };
  var LATIN = /^[\u0000-ÿıŒœˆ˚˜ -⁯€™←-↓−]*$/;
  var RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]/;
  var STRONG = /[A-Za-zÀ-ɏͰ-ϿЀ-ӿ֐-ࣿיִ-﷿ﹰ-﻿]/;
  function isRtl(s) { var m = STRONG.exec(s); return !!m && RTL.test(m[0]); }
  var doc, y, contTitle, accent, headName = 'My Spending';

  function clean(s) { return String(s == null ? '' : s).replace(/[   ]/g, ' ').replace(/[‎‏‪-‮]/g, ''); }
  function font(w) {
    if (w === 'b') doc.setFont('RP', 'bold');
    else if (w === 'm') doc.setFont('RPM', 'normal');
    else doc.setFont('RP', 'normal');
  }
  function fit(s, maxW) {
    if (!maxW || doc.getTextWidth(s) <= maxW) return s;
    while (s.length > 1 && doc.getTextWidth(s + '…') > maxW) s = s.slice(0, -1);
    return s.replace(/\s+$/, '') + '…';
  }
  function T(str, x, yy, size, o) {
    o = o || {};
    var s = clean(str);
    if (!s) return 0;
    var color = o.color || C.ink, align = o.align || 'left';
    var plain = s.replace(/[⁦-⁩]/g, '').replace(/→/g, '>');
    if (LATIN.test(plain)) {
      font(o.w); doc.setFontSize(size); doc.setTextColor(color);
      plain = fit(plain, o.maxW);
      doc.text(plain, x, yy, { align: align, charSpace: o.cs || 0 });
      return doc.getTextWidth(plain);
    }
    return imgText(s, x, yy, size, color, align, o.w, o.maxW);
  }
  function imgText(s, x, yy, size, color, align, w, maxW) {
    var S = 4, px = size * S;
    var weight = w === 'b' ? 600 : w === 'm' ? 500 : 400;
    var f = weight + ' ' + px + 'px -apple-system, "SF Pro Text", "Geeza Pro", "SF Arabic", "Noto Naskh Arabic", Arial, sans-serif';
    var cv = document.createElement('canvas');
    var ctx = cv.getContext('2d');
    ctx.font = f;
    if (maxW && ctx.measureText(s).width > maxW * S) {
      while (s.length > 1 && ctx.measureText(s + '…').width > maxW * S) s = s.slice(0, -1);
      s = s.replace(/\s+$/, '') + '…';
    }
    var tw = Math.ceil(ctx.measureText(s).width), padX = 6, base = Math.round(px * 1.15);
    cv.width = tw + padX * 2;
    cv.height = Math.ceil(px * 1.55);
    ctx = cv.getContext('2d');
    ctx.font = f; ctx.fillStyle = color; ctx.textBaseline = 'alphabetic';
    var rtl = isRtl(s);
    try { ctx.direction = rtl ? 'rtl' : 'ltr'; } catch (e) { /* older engines */ }
    ctx.textAlign = rtl ? 'right' : 'left';
    ctx.fillText(s, rtl ? cv.width - padX : padX, base);
    var wPt = cv.width / S, hPt = cv.height / S, tPt = tw / S;
    var left = align === 'right' ? x - tPt : align === 'center' ? x - tPt / 2 : x;
    doc.addImage(cv.toDataURL('image/png'), 'PNG', left - padX / S, yy - base / S, wPt, hPt);
    return tPt;
  }
  function hline(yy, w, color, x1, x2) { doc.setDrawColor(color); doc.setLineWidth(w); doc.line(x1 == null ? ML : x1, yy, x2 == null ? W - MR : x2, yy); }
  function rrect(x, yy, w, h, r, color) {
    if (w <= 0 || h <= 0) return;
    doc.setFillColor(color);
    r = Math.min(r, w / 2, h / 2);
    if (r > 0.2) doc.roundedRect(x, yy, w, h, r, r, 'F'); else doc.rect(x, yy, w, h, 'F');
  }
  function sq(x, yy, s, color) { rrect(x, yy, s, s, s * 0.28, color); }

  // the metal card banner, drawn on a canvas and placed as an image
  function bannerImg(colors, w, h) {
    var S = 3, cv = document.createElement('canvas');
    cv.width = Math.round(w * S); cv.height = Math.round(h * S);
    var ctx = cv.getContext('2d'), r = 16 * S;
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.beginPath();
    ctx.moveTo(r, 0); ctx.arcTo(cv.width, 0, cv.width, cv.height, r); ctx.arcTo(cv.width, cv.height, 0, cv.height, r);
    ctx.arcTo(0, cv.height, 0, 0, r); ctx.arcTo(0, 0, cv.width, 0, r); ctx.closePath(); ctx.clip();
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.hypot(cv.width, cv.height) * 0.95);
    g.addColorStop(0, colors[0]); g.addColorStop(0.45, colors[1]); g.addColorStop(1, colors[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
    var s = ctx.createLinearGradient(cv.width * 0.25, 0, cv.width * 0.75, cv.height);
    s.addColorStop(0.3, 'rgba(255,255,255,0)'); s.addColorStop(0.46, 'rgba(255,255,255,0.13)'); s.addColorStop(0.6, 'rgba(255,255,255,0)');
    ctx.fillStyle = s; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (var x = 0; x < cv.width; x += 3 * S) ctx.fillRect(x, 0, S * 0.6, cv.height);
    return cv.toDataURL('image/jpeg', 0.9);
  }
  function donutImg(parts, size) {
    var S = 4, cv = document.createElement('canvas');
    cv.width = cv.height = size * S;
    var ctx = cv.getContext('2d'), c = size * S / 2, r = c - 10 * S, lw = 15 * S;
    ctx.lineWidth = lw; ctx.lineCap = 'butt';
    var a = -Math.PI / 2, gap = parts.length > 1 ? 0.035 : 0;
    parts.forEach(function (p) {
      var sweep = Math.PI * 2 * p.frac;
      if (sweep <= gap) { a += sweep; return; }
      ctx.strokeStyle = p.color;
      ctx.beginPath(); ctx.arc(c, c, r, a + gap / 2, a + sweep - gap / 2); ctx.stroke();
      a += sweep;
    });
    return cv.toDataURL('image/png');
  }
  function banner(d) {
    var h = 122, light = d.card.light, ink = light ? '#1C1C22' : C.white, mut = light ? '#6E6E78' : '#E4E6F2';
    doc.addImage(bannerImg(d.card.colors, CW, h), 'JPEG', ML, y, CW, h);
    T('my', ML + 18, y + 22, 9.5, { w: 'b', color: ink });
    T(d.brand || 'spending', ML + 18, y + 32.5, 9.5, { w: 'b', color: ink });
    T(d.bannerTitle, W - MR - 18, y + 24, 12, { w: 'b', color: ink, align: 'right', maxW: CW - 120 });
    T(d.bannerSub, W - MR - 18, y + 38, 9.5, { color: mut, align: 'right', maxW: CW - 120 });
    T(d.totalLabel || 'Total spent', ML + 18, y + h - 44, 9.5, { color: mut });
    var tw = T(d.total, ML + 18, y + h - 16, 27, { w: 'b', color: ink });
    T(d.currency, ML + 18 + tw + 5, y + h - 16, 10.5, { w: 'b', color: mut });
    y += h + 12;
  }
  function statsRow(items) {
    var n = items.length, gap = 8, w = (CW - gap * (n - 1)) / n, h = 44;
    items.forEach(function (k, i) {
      var x = ML + i * (w + gap);
      rrect(x, y, w, h, 9, C.soft);
      T(String(k.label).toUpperCase(), x + 10, y + 15, 7.5, { color: C.muted, w: 'm', cs: 0.3, maxW: w - 20 });
      T(k.value, x + 10, y + 33, 12.5, { w: 'b', maxW: w - 20 });
    });
    y += h + 18;
  }
  function h2(title, note) {
    T(title, ML, y + 11, 12.5, { w: 'b' });
    if (note) T(note, W - MR, y + 11, 8.5, { color: C.muted, align: 'right' });
    y += 22;
  }
  function newPage() {
    doc.addPage();
    y = MT;
    T(headName, ML, y + 8, 9, { w: 'b' });
    T(contTitle, W - MR, y + 8, 9, { color: C.muted, align: 'right', maxW: CW - 120 });
    y += 24;
  }
  function ensure(h) { if (y + h > LIMIT) newPage(); }
  function catSection(d) {
    if (!d.categories.length) return;
    var rows = d.categories, RH = 18.5, tableH = rows.length * RH;
    var size = 118, blockH = Math.max(size, tableH);
    ensure(Math.min(22 + blockH + 10, LIMIT - MT - 40));
    h2('Where it went');
    var top = y;
    doc.addImage(donutImg(rows.map(function (r) { return { color: r.color, frac: r.frac }; }), size), 'PNG', ML, y, size, size);
    var x0 = ML + size + 22, x1 = W - MR;
    rows.forEach(function (r, i) {
      if (y + RH > LIMIT) { newPage(); x0 = ML; }
      var cy = y + RH / 2;
      sq(x0, cy - 5, 10, r.color);
      T(r.name, x0 + 16, cy + 3.4, 9.5, { maxW: x1 - x0 - 140 });
      T(r.amount, x1 - 40, cy + 3.4, 9.5, { w: 'b', align: 'right' });
      T(r.pct, x1, cy + 3.4, 9.5, { color: C.muted, align: 'right' });
      y += RH;
      if (i < rows.length - 1) hline(y, 0.6, C.line, x0, x1);
    });
    y = Math.max(y, top + size) + 16;
  }
  function chartSection(ch) {
    if (!ch || !ch.bars.length) return;
    ensure(150);
    h2(ch.title, ch.note);
    var n = ch.bars.length, maxH = 84, gap = n > 20 ? 3 : n > 12 ? 5 : 8, bw = Math.min(28, (CW - gap * (n - 1)) / n);
    var total = n * bw + (n - 1) * gap, x0 = ML + (CW - total) / 2, base = y + maxH + 14, mx = 1;
    ch.bars.forEach(function (b) { if (b.value > mx) mx = b.value; });
    if (ch.avg && ch.avg > mx) mx = ch.avg;
    ch.bars.forEach(function (b, i) {
      var bx = x0 + i * (bw + gap), bh = b.value > 0 ? Math.max(2, b.value / mx * maxH) : 0;
      if (bh) { rrect(bx, base - bh, bw, bh, Math.min(4, bw / 3), b.color || accent); if (bh > 2) rrect(bx, base - Math.min(bh, 3), bw, Math.min(bh, 3), 0, b.color || accent); }
      else rrect(bx, base - 1.5, bw, 1.5, 0, C.line);
      if (n <= 14 && b.value > 0) {
        font('b'); doc.setFontSize(7.5);
        var lab = doc.getTextWidth(b.full) <= bw + gap - 1 ? b.full : b.short;
        T(lab, bx + bw / 2, base - bh - 3.5, 7.5, { w: 'b', align: 'center' });
      }
      if (b.label) T(b.label, bx + bw / 2, base + 10, 7.5, { color: C.muted, align: 'center' });
    });
    hline(base, 0.6, '#D8D8DE', x0 - 4, x0 + total + 4);
    if (ch.avg) {
      var ay = base - ch.avg / mx * maxH;
      doc.setDrawColor('#9A9AA4'); doc.setLineWidth(0.6); doc.setLineDashPattern([2.5, 2.5], 0);
      doc.line(x0 - 4, ay, x0 + total + 4, ay); doc.setLineDashPattern([], 0);
      T('avg ' + ch.avgLabel, x0 + total + 4, ay - 3, 7.5, { color: C.muted, align: 'right' });
    }
    y = base + 22;
  }
  function highlights(list) {
    if (!list || !list.length) return;
    ensure(70);
    h2('Highlights');
    var n = list.length, gap = 8, w = (CW - gap * (n - 1)) / n, h = 42;
    list.forEach(function (k, i) {
      var x = ML + i * (w + gap);
      doc.setDrawColor(C.line); doc.setLineWidth(0.8); doc.roundedRect(x, y, w, h, 8, 8, 'S');
      T(k.label, x + 10, y + 15, 8.5, { color: C.muted, maxW: w - 20 });
      T(k.value, x + 10, y + 31, 10.5, { w: 'b', maxW: w - 20 });
    });
    y += h + 16;
  }
  function tableSection(t) {
    if (!t || !t.rows.length) return;
    var RH = 20, cols = t.cols;
    ensure(22 + 18 + Math.min(4, t.rows.length) * RH);
    h2(t.title, t.note);
    function headRow() {
      cols.forEach(function (c) { T(c.label, c.align === 'right' ? c.x + c.w : c.x, y + 9, 8, { color: C.muted, w: 'm', align: c.align || 'left' }); });
      y += 14; hline(y, 0.9, C.ink);
    }
    headRow();
    t.rows.forEach(function (r, i) {
      if (y + RH > LIMIT) { newPage(); headRow(); }
      var cy = y + RH / 2 + 3.3;
      cols.forEach(function (c, j) {
        var v = r.cells[j];
        if (v == null) return;
        if (j === 0 && r.color) { sq(c.x, y + RH / 2 - 5, 10, r.color); T(v, c.x + 16, cy, 9.5, { maxW: c.w - 18 }); return; }
        if (typeof v === 'object') {
          var tw = Math.min(c.w, 46);
          rrect(c.x + c.w - tw, y + RH / 2 - 6.5, tw, 13, 4, v.bg);
          T(v.text, c.x + c.w - tw / 2, cy - 0.3, 8, { w: 'b', color: v.color, align: 'center' });
          return;
        }
        T(v, c.align === 'right' ? c.x + c.w : c.x, cy, 9.5, { w: c.bold ? 'b' : '', color: c.mut ? C.muted : C.ink, align: c.align || 'left', maxW: c.w });
      });
      y += RH;
      hline(y, i === t.rows.length - 1 ? 0.9 : 0.5, i === t.rows.length - 1 ? C.ink : C.line);
    });
    y += 16;
  }
  function expenses(days, title, all) {
    if (!days || !days.length) return;
    contTitle = title + ' · ' + all.toLowerCase();
    newPage();
    T(all, ML, y + 12, 16, { w: 'b' });
    T('Amounts in ' + daysCurrency + ' · original currency shown', W - MR, y + 11, 8.5, { color: C.muted, align: 'right' });
    y += 26;
    var xC = ML + 26, xN = ML + 118, xA = W - MR - 6;
    days.forEach(function (d) {
      ensure(22 + 19);
      rrect(ML, y, CW, 19, 6, C.soft);
      T(d.label, ML + 9, y + 13, 9.5, { w: 'b' });
      T(d.total, xA, y + 13, 9.5, { w: 'b', color: C.sec, align: 'right' });
      y += 23;
      d.items.forEach(function (it) {
        if (y + 18 > LIMIT) {
          newPage();
          rrect(ML, y, CW, 19, 6, C.soft);
          T(d.label + ' (continued)', ML + 9, y + 13, 9.5, { w: 'b' });
          y += 23;
        }
        sq(ML + 6, y + 3.5, 11, it.color);
        T(it.cat, xC, y + 12, 9.5, { maxW: xN - xC - 8, color: C.sec });
        var aw = T(it.amount, xA, y + 12, 9.5, { w: 'b', align: 'right' });
        var ow = 0;
        if (it.orig) { ow = T(it.orig + ' → ', xA - aw - 2, y + 12, 8.5, { color: C.muted, align: 'right' }) + 4; }
        if (it.note) T(it.note, xN, y + 12, 9.5, { color: C.muted, maxW: xA - aw - ow - xN - 12 });
        y += 18;
        hline(y - 1.5, 0.5, '#F2F2F5', ML + 4, W - MR - 4);
      });
      y += 4;
    });
  }
  var daysCurrency = '';
  function footers(text) {
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i);
      T(text, ML, H - MB + 6, 8, { color: '#A0A0A8', maxW: CW - 90 });
      T('Page ' + i + ' of ' + n, W - MR, H - MB + 6, 8, { color: '#A0A0A8', align: 'right' });
    }
  }
  function compareTop(d) {
    var w = (CW - 10) / 2, h = 58;
    [d.a, d.b].forEach(function (s, i) {
      var x = ML + i * (w + 10);
      rrect(x, y, w, h, 10, C.soft);
      doc.setFillColor(i ? '#B4B4BC' : accent); doc.circle(x + 14, y + 15, 3.5, 'F');
      T(s.name, x + 23, y + 18, 9.5, { color: C.sec, maxW: w - 34 });
      var tw = T(s.total, x + 12, y + 44, 18, { w: 'b' });
      T(s.currency, x + 14 + tw, y + 44, 9, { w: 'b', color: C.muted });
    });
    y += h + 10;
    if (d.result) {
      rrect(ML, y, CW, 26, 8, d.result.up ? C.upBg : C.dnBg);
      T(d.result.text, ML + 12, y + 17, 10, { w: 'b', color: d.result.up ? C.up : C.dn, maxW: CW - 24 });
      y += 26 + 16;
    }
  }

  async function prepFonts() {
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
    } catch (e) { /* fall back to system fonts */ }
  }
  window.MySpendingPDF = {
    build: async function (d) {
      await prepFonts();
      var F = window.MS_PDF_FONTS;
      doc = new window.jspdf.jsPDF({ unit: 'pt', format: 'a4', compress: true });
      doc.addFileToVFS('ReadexPro-Regular.ttf', F.r); doc.addFont('ReadexPro-Regular.ttf', 'RP', 'normal');
      doc.addFileToVFS('ReadexPro-SemiBold.ttf', F.b); doc.addFont('ReadexPro-SemiBold.ttf', 'RP', 'bold');
      doc.addFileToVFS('ReadexPro-Medium.ttf', F.m); doc.addFont('ReadexPro-Medium.ttf', 'RPM', 'normal');
      doc.setProperties({ title: clean(d.docTitle), creator: 'My Spending', author: 'My Spending' });
      doc.setLineCap('round');
      contTitle = d.contTitle || d.bannerTitle;
      headName = d.head || 'My Spending';
      accent = d.card.colors[1];
      daysCurrency = d.currency;
      y = MT;
      banner(d);
      if (d.stats) statsRow(d.stats);
      if (d.kind === 'compare') { compareTop(d); tableSection(d.table); tableSection(d.catTable); }
      else {
        catSection(d);
        chartSection(d.chart);
        highlights(d.highlights);
        if (d.table) tableSection(d.table);
        if (d.days) expenses(d.days, d.contTitle || d.bannerTitle, d.daysTitle || 'All expenses');
      }
      footers(d.footer);
      var out = { blob: doc.output('blob'), pages: doc.getNumberOfPages() };
      doc = null;
      return out;
    }
  };
})();
