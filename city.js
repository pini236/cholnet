/* Bnei Brak night skyline — procedural SVG illustration.
   BBCity.render({w,h,seed,ground,people,signs}) -> SVG markup string. */
(function (root) {
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  var WARM = ['#ffd98a', '#ffc766', '#ffb14f', '#ffe3a8'];
  var COOL = ['#e6efff', '#d5e4ff', '#f4f8ff'];
  var FACADE = ['#3b3777', '#453c82', '#34407c', '#4a3a78', '#3d4686'];
  var ADDON = ['#5d52a0', '#6c5bb0', '#8a5278', '#356f86', '#7a6a4f', '#56609f', '#94607a', '#4b7d7a'];
  var SIGNS = ['מאפייה', 'ספרים', 'קיגל', 'טשולנט', 'מעדנים', 'גמ״ח', 'יודאיקה', 'חלות'];

  function render(o) {
    o = o || {};
    var W = o.w || 1080, H = o.h || 760, R = rng(o.seed || 7);
    var ground = o.ground != null ? o.ground : H - 54;
    var s = [];
    var r = function (a, b) { return a + R() * (b - a); };
    var ri = function (a, b) { return Math.floor(r(a, b + 1)); };
    var pick = function (arr) { return arr[Math.floor(R() * arr.length)]; };
    var f = function (n) { return Math.round(n * 10) / 10; };
    var rect = function (x, y, w, h, fill, extra) {
      return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + fill + '"' + (extra || '') + '/>';
    };

    s.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMax slice" class="bbcity" role="img" aria-label="איור: קו הרקיע של בני ברק בלילה, מרפסות וחנוכיות">');
    s.push('<defs>' +
      '<linearGradient id="bbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#080b22"/><stop offset=".45" stop-color="#171a4a"/><stop offset=".8" stop-color="#3a2c72"/><stop offset="1" stop-color="#7a4a86"/></linearGradient>' +
      '<radialGradient id="bbGlow" cx=".5" cy="1" r=".75"><stop offset="0" stop-color="#ffb46b" stop-opacity=".75"/><stop offset=".45" stop-color="#d9708a" stop-opacity=".3"/><stop offset="1" stop-color="#d9708a" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="bbFl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffb347" stop-opacity=".5"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>' +
      '</defs>');

    /* ---------- sky ---------- */
    s.push('<g class="l-sky">');
    s.push(rect(0, 0, W, H, 'url(#bbSky)'));
    s.push('<ellipse cx="' + W / 2 + '" cy="' + ground + '" rx="' + W * 0.8 + '" ry="' + H * 0.55 + '" fill="url(#bbGlow)"/>');
    for (var i = 0; i < 90; i++) {
      var sy = Math.pow(R(), 1.6) * (ground - 220), sx = R() * W, sr = r(0.5, 1.7);
      s.push('<circle class="star' + (R() < 0.4 ? ' tw' : '') + '" style="animation-delay:' + f(r(0, 5)) + 's" cx="' + f(sx) + '" cy="' + f(sy) + '" r="' + f(sr) + '" fill="#fff" opacity="' + f(r(0.35, 0.95)) + '"/>');
    }
    /* thin crescent — it is Rosh Chodesh */
    var mx = o.moon ? o.moon[0] : W * 0.16, my = o.moon ? o.moon[1] : H * 0.13;
    s.push('<g class="moon"><circle cx="' + mx + '" cy="' + my + '" r="62" fill="#fff3d0" opacity=".05"/><path d="M' + (mx + 10) + ' ' + (my - 30) + ' a30 30 0 1 0 0 60 a23.5 30 0 1 1 0 -60z" fill="#fff3d0"/></g>');
    s.push('</g>');

    /* ---------- far silhouettes ---------- */
    function tank(x, y, k, col) {
      k = k || 1;
      return '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + k + ')">' +
        '<path d="M-3 0V-9M11 0V-9" stroke="' + (col || '#a9b0dc') + '" stroke-width="1.4"/>' +
        '<rect x="-7" y="-17" width="22" height="9" rx="4.5" fill="' + (col || '#e9ecff') + '"/>' +
        '<path d="M14 0 L30 0 L24 -13 L8 -13Z" fill="' + (col ? col : '#1b2152') + '" stroke="' + (col || '#8f98d4') + '" stroke-width="1"/></g>';
    }
    function farRow(cls, baseH, varH, col, winCol, dens, step) {
      s.push('<g class="' + cls + '">');
      var x = -30;
      while (x < W + 30) {
        var w = r(step * 0.7, step * 1.5), h = baseH + r(0, varH), y = ground - h;
        s.push(rect(x, y, w, h + 60, col));
        if (R() < 0.6) s.push(rect(x + r(4, w * 0.5), y - r(8, 18), r(14, 26), 20, col));
        if (R() < 0.75) s.push(tank(x + r(6, w - 34), y, 0.62, col));
        if (R() < 0.3) s.push('<path d="M' + f(x + w * 0.7) + ' ' + f(y) + 'v-' + f(r(18, 34)) + '" stroke="' + col + '" stroke-width="1.5"/>');
        for (var wy = y + 12; wy < ground - 14; wy += 17) {
          for (var wx = x + 7; wx < x + w - 9; wx += 13) {
            if (R() < dens) s.push('<rect class="fw' + (R() < 0.12 ? ' blink' : '') + '" style="animation-delay:' + f(r(0, 9)) + 's" x="' + f(wx) + '" y="' + f(wy) + '" width="5" height="7" fill="' + (R() < 0.3 ? pick(COOL) : pick(WARM)) + '" opacity="' + winCol + '"/>');
          }
        }
        x += w + r(-2, 5);
      }
      s.push('</g>');
    }
    farRow('l-far', H * 0.2, H * 0.14, '#1a1c4e', 0.5, 0.2, 90);

    /* ---------- the "opera house" beit midrash + a domed shul ---------- */
    s.push('<g class="l-mid">');
    farRow('l-mid2', H * 0.13, H * 0.13, '#23265e', 0.7, 0.3, 110);
    var gap = o.gap || [W * 0.56, W * 0.75], osc = o.operaScale || ((gap[1] - gap[0]) / 215), ox = (gap[0] + gap[1]) / 2 - 60 * osc, oy = ground - 90 * osc;
    s.push('<g class="opera" transform="translate(' + f(ox) + ' ' + f(oy) + ') scale(' + f(osc) + ')">' +
      '<ellipse cx="80" cy="6" rx="150" ry="70" fill="#ffd9a0" opacity=".10"/>' +
      '<path d="M-30 0 C-24 -52 6 -96 52 -118 C40 -78 34 -38 36 0Z" fill="#e9e4ff"/>' +
      '<path d="M22 0 C30 -44 56 -84 100 -104 C86 -66 82 -32 84 0Z" fill="#d6cff7"/>' +
      '<path d="M72 0 C80 -34 100 -64 138 -80 C126 -50 122 -24 124 0Z" fill="#c2b9ee"/>' +
      '<path d="M114 0 C120 -24 134 -44 162 -56 C154 -34 152 -16 154 0Z" fill="#aea4e2"/>' +
      '<rect x="-44" y="0" width="212" height="90" fill="#2a2c68"/>' +
      '<g fill="#ffd98a" opacity=".85"><rect x="-30" y="12" width="10" height="26" rx="5"/><rect x="-8" y="12" width="10" height="26" rx="5"/><rect x="14" y="12" width="10" height="26" rx="5"/><rect x="36" y="12" width="10" height="26" rx="5"/><rect x="58" y="12" width="10" height="26" rx="5"/><rect x="80" y="12" width="10" height="26" rx="5"/><rect x="102" y="12" width="10" height="26" rx="5"/><rect x="124" y="12" width="10" height="26" rx="5"/><rect x="146" y="12" width="10" height="26" rx="5"/></g></g>');
    s.push('</g>');

    /* ---------- front buildings ---------- */
    var FH = 50, BW = 46, SHOP = 62;
    function chanukia(cx, cy, n, k) {
      k = k || 1; var g = '<g class="chan" transform="translate(' + f(cx) + ' ' + f(cy) + ') scale(' + k + ')">';
      g += '<path d="M-16 0H16" stroke="#e8c36a" stroke-width="1.6"/>';
      for (var i = 0; i < 8; i++) {
        var px = -14 + i * 4;
        g += '<path d="M' + px + ' 0v-4" stroke="#e8c36a" stroke-width="1.2"/>';
        if (i < n) g += '<circle cx="' + px + '" cy="-6" r="5" fill="url(#bbFl)"/><ellipse class="flame" style="animation-delay:' + f(r(0, 1.2)) + 's" cx="' + px + '" cy="-6.2" rx="1" ry="2" fill="#fff1c0"/>';
      }
      g += '<path d="M-19 0v-8" stroke="#e8c36a" stroke-width="1.2"/><circle cx="-19" cy="-10.5" r="5.5" fill="url(#bbFl)"/><ellipse class="flame" cx="-19" cy="-10.6" rx="1.1" ry="2.2" fill="#fff1c0"/>';
      return g + '</g>';
    }
    function win(x, y, w, h, lit, opts) {
      opts = opts || {};
      var c = lit ? (R() < 0.38 ? pick(COOL) : pick(WARM)) : '#1d2050';
      var g = '';
      if (lit) g += rect(x - 4, y - 4, w + 8, h + 8, c, ' opacity=".13" rx="3"');
      g += rect(x, y, w, h, c, ' rx="1.5" data-w="' + (lit ? 1 : 0) + '"' + (lit && R() < 0.1 ? ' class="blink" style="animation-delay:' + f(r(0, 8)) + 's"' : ''));
      if (!opts.plain) g += '<path d="M' + f(x + w / 2) + ' ' + f(y) + 'v' + h + 'M' + f(x) + ' ' + f(y + h * 0.42) + 'h' + w + '" stroke="#262a66" stroke-width="1.3" opacity=".75"/>';
      if (lit && R() < 0.28) { /* half-closed shutter */
        var sh = h * r(0.3, 0.6);
        g += rect(x, y, w, sh, '#2a2d6b', ' opacity=".92"');
        for (var yy = y + 3; yy < y + sh; yy += 4) g += '<path d="M' + f(x) + ' ' + f(yy) + 'h' + w + '" stroke="#4a4f95" stroke-width=".8"/>';
      }
      if (lit && opts.chan && R() < opts.chan) g += chanukia(x + w / 2 + 2, y + h - 1.5, 7, Math.min(1, w / 40));
      return g;
    }
    function laundry(x1, y, x2) {
      var mid = (x1 + x2) / 2, sag = 9, g = '<path d="M' + f(x1) + ' ' + f(y) + 'Q' + f(mid) + ' ' + f(y + sag * 2) + ' ' + f(x2) + ' ' + f(y) + '" stroke="#b9bfe8" stroke-width=".9" fill="none" opacity=".8"/>';
      var n = Math.floor((x2 - x1) / 15);
      for (var i = 1; i < n; i++) {
        var t = i / n, px = x1 + (x2 - x1) * t, py = y + sag * 4 * t * (1 - t) * 1.0, k = R();
        if (k < 0.4) g += '<path class="cloth" d="M' + f(px - 5) + ' ' + f(py) + 'h10l3 4-3 2v9h-10v-9l-3-2z" fill="#f4f6ff" opacity=".9"/>';
        else if (k < 0.65) g += '<g class="cloth"><rect x="' + f(px - 4.5) + '" y="' + f(py) + '" width="9" height="13" fill="#f4f6ff" opacity=".9"/><path d="M' + f(px - 2.5) + ' ' + f(py + 13) + 'v4M' + f(px + 2.5) + ' ' + f(py + 13) + 'v4" stroke="#f4f6ff" stroke-width=".8"/><path d="M' + f(px - 4.5) + ' ' + f(py + 4) + 'h9M' + f(px - 4.5) + ' ' + f(py + 7) + 'h9" stroke="#30356f" stroke-width="1"/></g>';
        else if (k < 0.85) g += '<rect class="cloth" x="' + f(px - 3) + '" y="' + f(py) + '" width="6" height="15" fill="' + pick(['#9fb4ff', '#f0a7b9', '#f6d58a']) + '" opacity=".85"/>';
      }
      return g;
    }
    function pashk(x, y, w, h, rot) {
      var g = '<g transform="translate(' + f(x) + ' ' + f(y) + ') rotate(' + f(rot) + ')">' + rect(0, 0, w, h, pick(['#f3ead2', '#efe3c4', '#f7f0dc', '#e9dfc6']));
      g += rect(w * 0.14, h * 0.12, w * 0.72, h * 0.16, R() < 0.3 ? '#b3261e' : '#1a1a1a');
      for (var yy = h * 0.38; yy < h * 0.9; yy += h * 0.13) g += rect(w * 0.12, yy, w * (0.5 + R() * 0.26), h * 0.045, '#2b2b2b');
      return g + '</g>';
    }

    s.push('<g class="l-front">');
    var signs = (o.signs || SIGNS).slice(), bx = o.startX != null ? o.startX : -r(10, 50), prevTop = null, prevRight = null, bi = 0;
    while (bx < W + 20) {
      var bays = ri(3, 5), floors = ri(4, 6), bw = bays * BW + 16, top = ground - SHOP - floors * FH;
      if (bx + bw > gap[0] + 6 && bx < gap[1]) { if (bx < gap[0] - 70) { bays = Math.max(1, Math.floor((gap[0] - bx - 16) / BW)); bw = bays * BW + 16; } else { bx = gap[1] + r(0, 10); prevRight = null; continue; } }
      var col = FACADE[bi % FACADE.length];
      var g = [];
      /* pillars for the stacked add-on column */
      var colBay = R() < 0.85 ? ri(0, bays - 1) : -1, colSpan = (colBay >= 0 && colBay < bays - 1 && R() < 0.5) ? 2 : 1;
      g.push(rect(bx, top, bw, ground - top, col));
      g.push(rect(bx, top, bw, 5, '#5a5fa8', ' opacity=".55"'));
      g.push(rect(bx + bw - 7, top, 7, ground - top, '#000', ' opacity=".14"'));
      /* roof furniture */
      var nt = ri(1, 3);
      for (var t = 0; t < nt; t++) g.push(tank(bx + 12 + t * (bw - 50) / Math.max(1, nt - 1 || 1) * (nt > 1 ? 1 : R()), top, 1));
      if (R() < 0.7) { var rw = r(44, 70), rx0 = bx + r(8, bw - rw - 8); g.push(rect(rx0, top - 34, rw, 34, pick(ADDON))); g.push(rect(rx0 - 3, top - 38, rw + 6, 5, '#c9cdf2', ' opacity=".5"')); g.push(win(rx0 + 9, top - 25, 16, 16, R() < 0.8, { chan: 0.25 })); if (rw > 54) g.push(win(rx0 + rw - 25, top - 25, 16, 16, R() < 0.5)); }
      if (R() < 0.6) g.push('<path d="M' + f(bx + bw * r(0.2, 0.8)) + ' ' + f(top) + 'v-' + f(r(26, 46)) + 'm-7 8h14m-11 6h8" stroke="#8088c8" stroke-width="1.3" fill="none"/>');
      /* floors */
      for (var fl = 0; fl < floors; fl++) {
        var fy = top + fl * FH + 6;
        g.push('<path d="M' + f(bx) + ' ' + f(fy + FH - 6) + 'h' + bw + '" stroke="#000" stroke-width="1" opacity=".12"/>');
        for (var b = 0; b < bays; b++) {
          var wx = bx + 8 + b * BW, inCol = colBay >= 0 && b >= colBay && b < colBay + colSpan;
          if (inCol) continue;
          var k = R(), lit = R() < 0.62;
          if (k < 0.5) {
            g.push(win(wx + 10, fy + 9, 24, 27, lit, { chan: 0.3 }));
            if (R() < 0.22) g.push(rect(wx + 13, fy + 39, 18, 7, '#c8cbe8', ' rx="1.5" opacity=".75"') + '<path d="M' + f(wx + 16) + ' ' + f(fy + 42.5) + 'h12" stroke="#5b60a0" stroke-width="1"/>');
          } else if (k < 0.78) { /* open balcony */
            g.push(win(wx + 12, fy + 6, 20, 32, lit, { plain: true, chan: 0 }));
            g.push(rect(wx + 2, fy + 38, 42, 3.5, '#c9cdf2', ' opacity=".8"'));
            g.push(rect(wx + 3, fy + 22, 40, 16, '#1b1e52', ' opacity=".35"'));
            var bars = ''; for (var q = 0; q <= 8; q++) bars += 'M' + f(wx + 3 + q * 5) + ' ' + f(fy + 22) + 'v16';
            g.push('<path d="' + bars + 'M' + f(wx + 2) + ' ' + f(fy + 22) + 'h42" stroke="#aab1e6" stroke-width="1.1" fill="none"/>');
            if (R() < 0.3) g.push(chanukia(wx + 24, fy + 21, 7, 0.9));
            else if (R() < 0.35) g.push(laundry(wx + 3, fy + 26, wx + 43));
          } else { /* closed add-on balcony, sticking out */
            var ac = pick(ADDON), ww = BW + r(-2, 8), hh = FH - r(4, 12), ax = wx - r(0, 5), ay = fy + (FH - 6 - hh);
            g.push(rect(ax + 3, ay + 4, ww, hh, '#000', ' opacity=".22"'));
            g.push(rect(ax, ay, ww, hh, ac));
            g.push(rect(ax - 2, ay - 3, ww + 4, 4, '#d8dbf5', ' opacity=".55"'));
            g.push(win(ax + 6, ay + 8, ww - 12, hh - 20, lit, { chan: 0.4 }));
          }
        }
      }
      /* the stacked column of add-ons on pillars */
      if (colBay >= 0) {
        var cx0 = bx + 8 + colBay * BW - 4, cw = colSpan * BW + 8, startFl = R() < 0.5 ? 0 : 1;
        g.push(rect(cx0 + 3, top + startFl * FH + 10, 5, ground - top, '#b9bde6', ' opacity=".75"'));
        g.push(rect(cx0 + cw - 8, top + startFl * FH + 10, 5, ground - top, '#b9bde6', ' opacity=".75"'));
        for (fl = startFl; fl < floors; fl++) {
          if (R() < 0.1) continue;
          var ac2 = pick(ADDON), jx = r(-5, 5), jw = cw + r(-6, 10), hh2 = FH - r(2, 9), ay2 = top + fl * FH + 6 + (FH - 6 - hh2);
          g.push(rect(cx0 + jx + 4, ay2 + 4, jw, hh2, '#000', ' opacity=".22"'));
          g.push(rect(cx0 + jx, ay2, jw, hh2, ac2));
          g.push(rect(cx0 + jx - 2, ay2 - 3, jw + 4, 4, '#d8dbf5', ' opacity=".5"'));
          var st = R();
          if (st < 0.55) g.push(win(cx0 + jx + 6, ay2 + 8, jw - 12, hh2 - 19, R() < 0.75, { chan: 0.45 }));
          else { g.push(win(cx0 + jx + 6, ay2 + 8, jw / 2 - 9, hh2 - 19, R() < 0.7, { chan: 0.3 })); g.push(win(cx0 + jx + jw / 2 + 3, ay2 + 8, jw / 2 - 9, hh2 - 19, R() < 0.7, { chan: 0.3 })); }
        }
      }
      /* side overhangs beyond the building edge */
      for (fl = 1; fl < floors; fl++) {
        if (R() < 0.3) {
          var left = R() < 0.5, ow = r(16, 28), oh = FH - r(6, 14), oyy = top + fl * FH + 6 + (FH - 6 - oh), oxx = left ? bx - ow : bx + bw;
          g.push(rect(oxx, oyy, ow, oh, pick(ADDON)));
          g.push(rect(oxx - 1, oyy - 3, ow + 2, 4, '#d8dbf5', ' opacity=".5"'));
          g.push(win(oxx + 4, oyy + 8, ow - 8, oh - 20, R() < 0.7, { plain: true }));
          g.push('<path d="M' + f(left ? oxx : oxx + ow) + ' ' + f(oyy + oh) + 'L' + f(left ? bx : bx + bw) + ' ' + f(oyy + oh + 16) + '" stroke="#b9bde6" stroke-width="2" opacity=".7"/>');
        }
      }
      /* shop floor */
      var sy0 = ground - SHOP;
      g.push(rect(bx, sy0, bw, SHOP, '#20225a'));
      var nshop = bw > 180 ? 2 : 1, shw = (bw - 12) / nshop;
      for (var q2 = 0; q2 < nshop; q2++) {
        var shx = bx + 6 + q2 * shw, open = R() < 0.72;
        g.push(rect(shx + 3, sy0 + 20, shw - 6, SHOP - 20, open ? pick(WARM) : '#2b2e6b', open ? ' opacity=".92"' : ''));
        if (open) { g.push(rect(shx - 2, sy0 + 16, shw + 4, SHOP - 12, pick(WARM), ' opacity=".12"')); g.push('<path d="M' + f(shx + shw * 0.45) + ' ' + f(sy0 + 20) + 'v' + (SHOP - 20) + '" stroke="#7a5a2a" stroke-width="1.5" opacity=".5"/>'); for (var sh2 = 0; sh2 < 3; sh2++) g.push(rect(shx + 8 + sh2 * (shw - 16) / 3, sy0 + 36 + (sh2 % 2) * 6, (shw - 16) / 3 - 5, 4, '#7a4d1e', ' opacity=".55"')); }
        else { for (var yy2 = sy0 + 24; yy2 < ground - 2; yy2 += 5) g.push('<path d="M' + f(shx + 3) + ' ' + f(yy2) + 'h' + f(shw - 6) + '" stroke="#40448a" stroke-width="1"/>'); }
        var sg = signs.length ? signs.splice(Math.floor(R() * signs.length), 1)[0] : pick(SIGNS);
        var sc = pick(['#f6c667', '#ff8f6b', '#7fd3c4', '#f3ead2']);
        g.push(rect(shx + 2, sy0 + 3, shw - 4, 15, sc, ' rx="2"'));
        g.push('<text x="' + f(shx + shw / 2) + '" y="' + f(sy0 + 14.5) + '" text-anchor="middle" font-family="Karantina, Heebo, sans-serif" font-weight="700" font-size="14" fill="#1b1d4d" direction="rtl">' + sg + '</text>');
      }
      /* pashkevilim on the wall */
      if (R() < 0.9) { var pn = ri(2, 4); for (var p = 0; p < pn; p++) g.push(pashk(bx + bw - 10 - p * 13 - r(0, 4), sy0 + r(22, 34), 12, 16, r(-7, 7))); }
      /* laundry line to the previous building */
      if (prevRight != null && bx - prevRight > 4 && R() < 0.9) {
        var ly = Math.max(top, prevTop) + r(30, 90);
        g.push(laundry(prevRight - 2, ly, bx + 2));
      }
      s.push('<g class="bld" data-i="' + bi + '">' + g.join('') + '</g>');
      prevTop = top; prevRight = bx + bw; bx += bw + r(10, 34); bi++;
    }
    /* overhead wires */
    s.push('<path d="M-10 ' + f(ground - 190) + ' Q' + W * 0.25 + ' ' + f(ground - 150) + ' ' + W * 0.5 + ' ' + f(ground - 196) + ' T' + (W + 10) + ' ' + f(ground - 180) + '" stroke="#0c0e2c" stroke-width="1.2" fill="none" opacity=".7"/>');
    s.push('</g>');

    /* ---------- street ---------- */
    s.push('<g class="l-street">');
    s.push(rect(0, ground, W, H - ground, '#0d0f2e'));
    s.push(rect(0, ground, W, 5, '#33377a'));
    if (o.people !== false) {
      var person = function (x, k, kind) {
        var g = '<g class="ppl" transform="translate(' + f(x) + ' ' + f(ground + 4) + ') scale(' + k + ')">';
        if (kind === 'stroller') g += '<path d="M-2 -30 q14 -20 26 -4 l-4 14 h-22z" fill="#07081f"/><circle cx="2" cy="-4" r="4.5" fill="#07081f"/><circle cx="20" cy="-4" r="4.5" fill="#07081f"/><path d="M24 -20 l10 -16" stroke="#07081f" stroke-width="2.4"/>';
        else {
          g += '<path d="M-9 0 L-8 -34 Q0 -42 8 -34 L9 0Z" fill="#07081f"/><circle cx="0" cy="-45" r="6" fill="#07081f"/>';
          if (kind === 'hat') g += '<ellipse cx="0" cy="-49.5" rx="11" ry="2.4" fill="#07081f"/><rect x="-6.5" y="-58" width="13" height="9" rx="2" fill="#07081f"/>';
          if (kind === 'bag') g += '<ellipse cx="0" cy="-49.5" rx="11" ry="2.4" fill="#07081f"/><rect x="-6.5" y="-58" width="13" height="9" rx="2" fill="#07081f"/><rect x="9" y="-22" width="11" height="13" rx="2" fill="#f3ead2" opacity=".9"/><path d="M11 -22q3.5 -8 7 0" stroke="#f3ead2" fill="none" stroke-width="1.2"/>';
          if (kind === 'kid') g += '<path d="M-6.5 -49q6.5 -5 13 0z" fill="#07081f"/>';
        }
        return g + '</g>';
      };
      var px = W * 0.08;
      var kinds = ['hat', 'kid', 'bag', 'stroller', 'hat', 'hat', 'kid', 'bag'];
      for (i = 0; i < kinds.length && px < W - 30; i++) {
        s.push(person(px, kinds[i] === 'kid' ? 0.52 : 0.78, kinds[i]));
        px += kinds[i] === 'hat' && kinds[i + 1] === 'kid' ? 16 : r(70, 190);
      }
    }
    s.push('</g></svg>');
    return s.join('');
  }
  root.BBCity = { render: render };
  if (typeof module !== 'undefined') module.exports = root.BBCity;
})(typeof window !== 'undefined' ? window : globalThis);
