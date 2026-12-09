/* Bnei Brak "Leil Shishi" tour site. Vanilla JS, no build step. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var START = Date.parse('2026-12-10T16:30:00Z'); /* 18:30 Israel time */

  /* ================= hero city ================= */
  var cityEl = $('#city'), layers = null;
  function drawCity() {
    var vw = window.innerWidth, vh = Math.max(620, window.innerHeight);
    var wide = vw > 900;
    var w = wide ? Math.min(2000, Math.max(1500, vw * 1.3)) : Math.max(520, vw), h = Math.round(w * vh / vw);
    cityEl.innerHTML = BBCity.render({
      w: w, h: h, seed: 7, ground: h - (wide ? 70 : 96),
      gap: wide ? [w * 0.56, w * 0.75] : [w * 0.5, w * 0.92],
      moon: [w * (wide ? 0.1 : 0.13), h * (wide ? 0.16 : 0.075)]
    });
    layers = {
      moon: $('.moon', cityEl), far: $('.l-far', cityEl), mid: $('.l-mid', cityEl), mid2: $('.l-mid2', cityEl)
    };
  }
  var lastW = 0;
  function maybeRedraw() { if (Math.abs(window.innerWidth - lastW) > 40) { lastW = window.innerWidth; drawCity(); } }
  maybeRedraw();
  window.addEventListener('resize', maybeRedraw);

  /* ---- peek into the windows: every tap opens a little scene ---- */
  var WARM = ['#ffd98a', '#ffc76b', '#ffe6ad', '#e6efff'];
  var SCENES = [
    ['📖', 'חברותא על דף גמרא. Pair programming, גרסת המקור.'],
    ['🕎', 'נר שביעי דולק. לא לגעת, זה production.'],
    ['👶', 'התינוק התעורר. זה ה־on-call האמיתי.'],
    ['🍲', 'הטשולנט כבר על הפלטה. ETA: שבת בצהריים.'],
    ['💻', 'מתכנת עובד מהבית. האינטרנט מסונן, הקוד לא.'],
    ['📞', 'מקשיבים לקו נייעס. שלוחה 3, מבזקים.'],
    ['🧺', 'מקפלים כביסה של תשעה ילדים. Batch job.'],
    ['🥔', 'קיגל בתנור. לא לפתוח עד הבוקר!'],
    ['🎻', 'חזרות על ניגון חדש לטיש.'],
    ['🐟', 'הרינג ובצל. ה־smoke test עבר.'],
    ['📚', 'ארון ספרים מקיר לקיר. Documentation.'],
    ['📐', 'מודדים את המרפסת. Push בקרוב.'],
    ['🕯️', 'מכינים נרות שבת. Scheduled task.'],
    ['🛏️', 'שמונה ילדים בחדר אחד. Horizontal scaling.'],
    ['🍩', 'סופגניות אחרונות של חנוכה. ה־sprint goal הושג.'],
    ['☎️', 'טלפון כשר מצלצל. אין ווטסאפ, יש שקט.'],
    ['🧵', 'תופרים שמלה לחתונה של מחר, מהגמ״ח.'],
    ['🥖', 'חלות עולות על השיש. Build עבר.'],
    ['🎲', 'סביבון על הרצפה. נס גדול היה ב־production.'],
    ['🧮', 'סוגרים את חשבון הגמ״ח. Open source, אבל עם ספרים.'],
    ['🍵', 'כוס תה ושקט. סוף סוף idle.'],
    ['👵', 'סבתא ממלאת קישקע. Backend בעבודת יד.']
  ];
  var OFFS = ['כיבו את האור. Dark mode.', 'ששש… כאן כבר ישנים.', 'לילה טוב, וגוט שאבעס.', 'תריס מוגף. Do not disturb.'];
  var SPOTS = [
    ['.opera', '🕍 בית המדרש של נדבורנה. כנפי מלאכים, לא סידני.'],
    ['.moon', '🌙 ירח דקיק של ראש חודש טבת. Sprint חדש.'],
    ['.chan', '🕎 חנוכייה בחלון. פרסומי ניסא, בלי אלגוריתם.'],
    ['.ppl', ['״גוט שאבעס!״', '״א פרייליכן חנוכה!״', '״סליחה, ממהר למניין.״', '״ראית איזה תור אצל מוטי׳ס?״', '״איפה קונים פה קיגל?״ (או קוגל. פונה לשתי ההגיות.)']]
  ];
  var hero = $('#top'), hint = $('#tapHint'), peek = document.createElement('div'), peekT = null, deck = [], lit = 0, taps = 0;
  peek.className = 'peek'; peek.setAttribute('role', 'status'); hero.appendChild(peek);
  function nextScene() {
    if (!deck.length) { deck = SCENES.slice(); for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = deck[i]; deck[i] = deck[j]; deck[j] = t; } }
    return deck.pop();
  }
  function say(html, cx, cy) {
    var hr = hero.getBoundingClientRect();
    peek.innerHTML = html;
    peek.classList.remove('on'); void peek.offsetWidth;
    var pw = peek.offsetWidth, ph = peek.offsetHeight;
    var x = Math.max(8, Math.min(hr.width - pw - 8, cx - hr.left - pw / 2)), y = cy - hr.top - ph - 14;
    if (y < 8) y = cy - hr.top + 26;
    peek.style.left = x + 'px'; peek.style.top = y + 'px';
    peek.style.setProperty('--ax', Math.max(14, Math.min(pw - 14, cx - hr.left - x)) + 'px');
    peek.classList.add('on');
    clearTimeout(peekT); peekT = setTimeout(function () { peek.classList.remove('on'); }, 3600);
  }
  function nearestWindow(x, y) {
    var best = null, bd = 30 * 30, ws = cityEl.querySelectorAll('[data-w]');
    for (var i = 0; i < ws.length; i++) {
      var r = ws[i].getBoundingClientRect();
      if (r.bottom < y - 40 || r.top > y + 40) continue;
      var dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom), d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = ws[i]; }
    }
    return best;
  }
  function setWindow(r, on) {
    var NS = 'http://www.w3.org/2000/svg';
    r.setAttribute('data-w', on ? '1' : '0');
    r.setAttribute('fill', on ? WARM[Math.floor(Math.random() * WARM.length)] : '#1d2050');
    r.classList.remove('blink');
    if (r._em) { r._em.parentNode.removeChild(r._em); r._em = null; }
    if (!on) return null;
    var sc = nextScene(), x = +r.getAttribute('x'), y = +r.getAttribute('y'), w = +r.getAttribute('width'), h = +r.getAttribute('height');
    var t = document.createElementNS(NS, 'text');
    t.setAttribute('x', x + w / 2); t.setAttribute('y', y + h / 2);
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('dominant-baseline', 'central');
    t.setAttribute('font-size', Math.max(11, Math.min(w, h) * 1.02));
    t.setAttribute('class', 'wem');
    t.textContent = sc[0];
    r.parentNode.appendChild(t); r._em = t;
    return sc;
  }
  cityEl.addEventListener('click', function (e) {
    var x = e.clientX, y = e.clientY, i, el;
    if (++taps === 1 && hint) hint.style.opacity = 0;
    var r = nearestWindow(x, y);
    if (!r) {
      for (i = 0; i < SPOTS.length; i++) {
        el = e.target.closest && e.target.closest(SPOTS[i][0]);
        if (el) { var m = SPOTS[i][1]; say('<span>' + esc(typeof m === 'string' ? m : m[Math.floor(Math.random() * m.length)]) + '</span>', x, y); return; }
      }
      return;
    }
    var b = r.getBoundingClientRect(), cx = b.left + b.width / 2;
    /* a lit window that we have not peeked into yet opens its scene; a peeked one goes to sleep */
    if (r.getAttribute('data-w') === '1' && r._em) {
      setWindow(r, false); lit--;
      say('<span>' + esc(OFFS[Math.floor(Math.random() * OFFS.length)]) + '</span>', cx, b.top);
    } else {
      var sc = setWindow(r, true); lit++;
      say('<b>' + sc[0] + '</b><span>' + esc(sc[1]) + '</span>' + (lit === 7 ? '<i>🕎 שבעה חלונות דולקים. נר שביעי, שכוייח!</i>' : ''), cx, b.top);
    }
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (err) {}
  });

  /* ================= countdown ================= */
  var cd = $('#cd');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function tick() {
    var d = START - Date.now();
    if (d > 0) {
      var s = Math.floor(d / 1000), days = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
      cd.innerHTML = 'יוצאים בעוד ' + (days ? '<b>' + days + '</b>' + (days === 1 ? 'יום ' : 'ימים ') : '') +
        '<b dir="ltr">' + pad(hh) + ':' + pad(mm) + ':' + pad(ss) + '</b>';
    } else if (d > -4.5 * 3600e3) cd.innerHTML = '🔴 הסיור בעיצומו. בתיאבון!';
    else cd.innerHTML = 'היה טעים. שבת שלום!';
    markNow();
  }
  /* highlight the stop we are at, during the tour itself */
  var stops = $$('.stop');
  function markNow() {
    var now = Date.now(), cur = null;
    if (now >= START && now < START + 4 * 3600e3) {
      stops.forEach(function (st) {
        var t = st.getAttribute('data-t').split(':');
        var at = Date.parse('2026-12-10T00:00:00Z') + ((+t[0] - 2) * 60 + +t[1]) * 60e3;
        if (now >= at) cur = st;
      });
    }
    stops.forEach(function (st) { st.classList.toggle('now', st === cur); });
  }
  tick(); setInterval(tick, 1000);

  /* ================= reveal on scroll ================= */
  $$('.sec > .kicker, .sec > h2, .sec > .lead, .stop, .n, .squeeze, .bgame, .kiosk, .vs, .fact, .wall, .flip, .foot .k').forEach(function (el) { el.classList.add('rv'); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      if (e.target.classList.contains('n')) count($('b', e.target));
      if (e.target.id === 'kiosk') startMeter();
      io.unobserve(e.target);
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  function observeAll() { $$('.rv:not(.in)').forEach(function (el) { io.observe(el); }); }

  function count(b) {
    var n = +b.getAttribute('data-n'), plain = b.hasAttribute('data-plain'), t0 = performance.now(), dur = reduce ? 1 : 1500;
    var fmt = function (v) { return plain ? String(v) : v.toLocaleString('en-US'); };
    (function step(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      b.textContent = fmt(Math.round(n * e));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ================= scroll: parallax, timeline, dock ================= */
  var tl = $('#tl'), fill = $('#tlFill'), van = $('#van'), ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY, vh = window.innerHeight;
      if (layers && y < vh * 1.2 && !reduce) {
        if (layers.moon) layers.moon.style.transform = 'translate3d(0,' + (y * 0.42) + 'px,0)';
        if (layers.far) layers.far.style.transform = 'translate3d(0,' + (y * 0.26) + 'px,0)';
        if (layers.mid) layers.mid.style.transform = 'translate3d(0,' + (y * 0.14) + 'px,0)';
        if (layers.mid2) layers.mid2.style.transform = 'translate3d(0,' + (y * 0.07) + 'px,0)';
      }
      var r = tl.getBoundingClientRect(), H = r.height - 20;
      var p = Math.max(0, Math.min(1, (vh * 0.55 - r.top - 10) / H));
      fill.style.height = (p * 100) + '%';
      van.style.top = (p * 100) + '%';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var dock = $('.dock'), links = $$('.dock a[href^="#"]');
  var secIO = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) {
        var on = a.getAttribute('href') === '#' + e.target.id;
        a.classList.toggle('on', on);
        if (on) dock.scrollTo({ left: a.offsetLeft - dock.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('section.sec').forEach(function (s) { secIO.observe(s); });

  /* ================= balconies: open-source architecture ================= */
  var bsvg = $('#bsvg'), bterm = $('#bterm'), bcount = $('#bcount'), pushBtn = $('#pushBtn');
  var BX = 104, BW = 152, FLOORS = 5, FH = 62, TOP = 82, GROUND = 392;
  var KINDS = [
    { n: 'מרפסת סוכה', c: '#e7b27a', open: true },
    { n: 'סגירת מרפסת', c: '#c98a7a' },
    { n: 'חדר ילדים', c: '#8fb7d9' },
    { n: 'מחסן', c: '#a9a3c9' },
    { n: 'יחידת דיור', c: '#9bc7a4' },
    { n: 'מרפסת שירות', c: '#d9c58f', open: true },
    { n: 'חדר לימוד', c: '#d7a2c4' }
  ];
  var slots = [], used = 0, roofN = 0, lines = [];
  function baseBuilding() {
    var s = '<defs><linearGradient id="bg1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#efe3c8"/><stop offset="1" stop-color="#d9c9a6"/></linearGradient></defs>';
    for (var i = 0; i < 26; i++) s += '<circle cx="' + (Math.random() * 360).toFixed(0) + '" cy="' + (Math.random() * 150).toFixed(0) + '" r="' + (0.5 + Math.random()).toFixed(1) + '" fill="#fff" opacity="' + (0.3 + Math.random() * 0.6).toFixed(2) + '"/>';
    s += '<path d="M44 46a17 17 0 1 0 0 34a13 17 0 1 1 0-34z" fill="#fff3d0"/>';
    s += '<rect x="0" y="' + GROUND + '" width="360" height="28" fill="#0d0f2e"/><rect x="0" y="' + GROUND + '" width="360" height="4" fill="#33377a"/>';
    s += '<g id="bAdds"></g>';
    s += '<rect x="' + BX + '" y="' + TOP + '" width="' + BW + '" height="' + (GROUND - TOP) + '" fill="url(#bg1)"/>';
    s += '<rect x="' + (BX - 4) + '" y="' + (TOP - 6) + '" width="' + (BW + 8) + '" height="8" fill="#b9a783"/>';
    for (var f = 0; f < FLOORS; f++) {
      var y = TOP + f * FH;
      s += '<rect x="' + BX + '" y="' + (y + FH - 2) + '" width="' + BW + '" height="2" fill="#bfae8a"/>';
      [BX + 20, BX + 64, BX + 108].forEach(function (x, k) {
        var lit = (f * 3 + k) % 4 !== 1;
        s += '<rect x="' + x + '" y="' + (y + 16) + '" width="24" height="28" rx="2" fill="' + (lit ? (k === 1 ? '#e6efff' : '#ffd98a') : '#2a2d6b') + '"/>' +
          '<path d="M' + (x + 12) + ' ' + (y + 16) + 'v28M' + x + ' ' + (y + 28) + 'h24" stroke="#5a4f3a" stroke-width="1.2" opacity=".6"/>';
      });
    }
    s += '<rect x="' + (BX + 64) + '" y="' + (GROUND - 40) + '" width="24" height="40" rx="2" fill="#5a4630"/>';
    s += '<g id="bRoof"></g><g id="bFront"></g>';
    bsvg.innerHTML = s;
    slots = [];
    for (var layer = 0; layer < 2; layer++) for (f = 0; f < FLOORS; f++) { slots.push({ f: f, side: -1, layer: layer }); slots.push({ f: f, side: 1, layer: layer }); }
    /* inner layer first (shuffled), then the outer one */
    var a = slots.slice(0, 10), b = slots.slice(10);
    var sh = function (arr) { for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; };
    slots = sh(a).concat(sh(b));
    used = 0; roofN = 0;
    bcount.textContent = '0';
  }
  function svgEl(markup) {
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'add');
    g.innerHTML = markup;
    return g;
  }
  function addBalcony(sl, kind) {
    var w = 44, h = 44, x = sl.side < 0 ? BX - w * (sl.layer + 1) : BX + BW + w * sl.layer, y = TOP + sl.f * FH + 12;
    var m = '';
    /* pillars down to the pavement */
    var px = sl.side < 0 ? x + 4 : x + w - 7;
    m += '<rect x="' + px + '" y="' + (y + h) + '" width="3" height="' + (GROUND - y - h) + '" fill="#8d8aa8" opacity=".85"/>';
    m += '<rect x="' + x + '" y="' + (y + h - 4) + '" width="' + w + '" height="5" fill="#8a7a5c"/>';
    if (kind.open) {
      m += '<rect x="' + x + '" y="' + (y + 20) + '" width="' + w + '" height="' + (h - 24) + '" fill="' + kind.c + '"/>';
      for (var i = 4; i < w; i += 8) m += '<rect x="' + (x + i) + '" y="' + (y + 20) + '" width="1.6" height="' + (h - 24) + '" fill="#5a4630" opacity=".55"/>';
      if (kind.n.indexOf('סוכה') > -1) {
        m += '<path d="M' + x + ' ' + (y + 3) + 'h' + w + '" stroke="#5f9a57" stroke-width="5" stroke-linecap="round"/><path d="M' + (x + 3) + ' ' + (y + 5) + 'v16M' + (x + w - 3) + ' ' + (y + 5) + 'v16" stroke="#8a7a5c" stroke-width="2"/>';
      } else {
        m += '<path d="M' + (x + 3) + ' ' + (y + 10) + 'h' + (w - 6) + '" stroke="#d9dcf5" stroke-width="1"/>';
        ['#ff8a7a', '#fff', '#8fd3ff'].forEach(function (c, k) { m += '<rect x="' + (x + 7 + k * 11) + '" y="' + (y + 10) + '" width="7" height="9" fill="' + c + '"/>'; });
      }
    } else {
      m += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + (h - 3) + '" fill="' + kind.c + '"/>';
      m += '<rect x="' + (x + 9) + '" y="' + (y + 9) + '" width="' + (w - 18) + '" height="20" rx="1.5" fill="' + (Math.random() < 0.7 ? '#ffe2a0' : '#2a2d6b') + '"/>';
      m += '<path d="M' + (x + w / 2) + ' ' + (y + 9) + 'v20" stroke="#5a4630" stroke-width="1.1" opacity=".6"/>';
      if (Math.random() < 0.5) m += '<rect x="' + (sl.side < 0 ? x + 2 : x + w - 14) + '" y="' + (y + h - 13) + '" width="12" height="8" rx="1" fill="#e9ecff"/><path d="M' + (sl.side < 0 ? x + 4 : x + w - 12) + ' ' + (y + h - 9) + 'h8" stroke="#8f98d4"/>';
    }
    $('#bAdds', bsvg).appendChild(svgEl(m));
  }
  function addRoof() {
    var k = roofN++, m = '';
    if (k === 0) m = '<rect x="' + (BX + 10) + '" y="' + (TOP - 50) + '" width="' + (BW - 20) + '" height="44" fill="#c9b892"/><rect x="' + (BX + 30) + '" y="' + (TOP - 38) + '" width="22" height="22" rx="2" fill="#ffd98a"/><rect x="' + (BX + 92) + '" y="' + (TOP - 38) + '" width="22" height="22" rx="2" fill="#e6efff"/>';
    else if (k === 1) m = '<g transform="translate(' + (BX + 34) + ' ' + (TOP - 50) + ')"><path d="M-3 0V-10M13 0V-10" stroke="#a9b0dc" stroke-width="1.6"/><rect x="-8" y="-20" width="26" height="11" rx="5.5" fill="#e9ecff"/><path d="M16 0L36 0L29 -16L9 -16Z" fill="#1b2152" stroke="#8f98d4"/></g>';
    else m = '<path d="M' + (BX + 100) + ' ' + (TOP - 50) + 'v-34" stroke="#c9ccea" stroke-width="2"/><path d="M' + (BX + 90) + ' ' + (TOP - 78) + 'h20M' + (BX + 93) + ' ' + (TOP - 70) + 'h14" stroke="#c9ccea" stroke-width="1.6"/><circle cx="' + (BX + 100) + '" cy="' + (TOP - 86) + '" r="2.4" fill="#ff6b5e"/>';
    $('#bRoof', bsvg).appendChild(svgEl(m));
    return ['קומה שישית', 'דוד שמש שלישי', 'אנטנה לקו נייעס'][k];
  }
  function log(html, rtl) {
    lines.push('<div' + (rtl ? ' dir="rtl"' : '') + '>' + html + '</div>');
    if (lines.length > 7) lines = lines.slice(-7);
    bterm.innerHTML = lines.join('');
  }
  var hash = function () { return Math.random().toString(16).slice(2, 9); };
  function push() {
    if (used >= slots.length && roofN >= 3) {
      baseBuilding(); lines = [];
      log('<span class="mut">$ git reset --hard origin/tabu</span>');
      log('<span class="wr">⚠ בשטח אין דבר כזה. מתחילים מחדש רק כאן.</span>', 1);
      pushBtn.innerHTML = '<span dir="ltr">git push</span> מרפסת';
      return;
    }
    var what, where;
    if (used < slots.length) {
      var sl = slots[used++], kind = KINDS[Math.floor(Math.random() * KINDS.length)];
      addBalcony(sl, kind);
      what = kind.n; where = 'קומה ' + (FLOORS - sl.f) + (sl.layer ? ', שכבה שנייה' : '');
    } else { what = addRoof(); where = 'גג'; }
    var total = used + roofN;
    bcount.textContent = total;
    bsvg.classList.remove('shake'); void bsvg.getBoundingClientRect(); bsvg.classList.add('shake');
    log('<span class="mut">$ git push origin main --force</span>');
    log('<span class="ok">✔ ' + hash() + ' merged</span> <span class="mut">(reviewers: 0)</span>');
    log('+ ' + esc(what) + ', ' + esc(where), 1);
    if (total === 4) log('<span class="wr">⚠ השכן מלמטה: ״חוסם לי את השמש״. נפתר: גם הוא בונה.</span>', 1);
    if (total === 8) log('<span class="wr">⚠ העירייה פתחה issue. נסגר כ־won\'t fix.</span>', 1);
    if (total === 13) log('<span class="wr">⚠ merge conflict עם הבניין ממול. נפתר בבית דין.</span>', 1);
    if (total === 20) log('<span class="wr">⚠ נגמר המקום בצדדים. עולים לגג.</span>', 1);
    if (used >= slots.length && roofN >= 3) {
      log('<span class="wr">✖ אין יותר לאן. הבניין הגיע ל־v1.0, מזל טוב!</span>', 1);
      pushBtn.innerHTML = '<span dir="ltr">git reset --hard</span> ולהתחיל מחדש';
    }
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
  }
  baseBuilding();
  log('<span class="mut">$ git status</span>');
  log('On branch main. nothing to commit.');
  log('יש מקום למרפסת.', 1);
  pushBtn.addEventListener('click', push);

  /* ================= kiosk: the human sandbox ================= */
  var SITES = {
    mail: ['gmail.com', 'ok', 'מאושר ✔', 'מייל הוא כלי עבודה. התמונות בחתימות? ממתינות לבודק.'],
    bank: ['bank.co.il', 'ok', 'מאושר ✔', 'בנק, קופת חולים, משרדי ממשלה. בשביל זה באים לכאן.'],
    monday: ['monday.com', 'ok', 'מאושר ✔', 'לוח משימות זה כלי עבודה. גם כאן אוהבים לוחות, רק שלהם מודבקים על קיר.'],
    so: ['stackoverflow.com', 'ok', 'מאושר ✔', 'קושיות, תירוצים והצבעות. בעצם דף גמרא עם syntax highlighting.'],
    yt: ['youtube.com', 'no', 'חסום ✖', 'אתר וידאו. אפשר להגיש בקשה לסרטון מסוים, ובודק אנושי יחליט.'],
    ai: ['claude.ai', 'wait', 'ממתין לאישור משגיח ⏳', 'סוכן מבקש גישה לרשת, והפעם מישהו אחר מחליט עליו. מרגיש מוכר?'],
    news: ['ynet.co.il', 'no', 'חסום ✖', 'חדשות מקבלים בקו נייעס, בטלפון. או בפשקוויל.'],
    tt: ['tiktok.com', 'no', 'חסום ✖', 'אפילו לא העלו את זה לוועדה.']
  };
  var kUrl = $('#kUrl'), kOut = $('#kOut'), kMeter = $('#kMeter'), kTimer = null, meter = 0, meterOn = false;
  function startMeter() {
    if (meterOn) return; meterOn = true;
    setInterval(function () { meter += 0.01; kMeter.textContent = '₪' + meter.toFixed(2); }, 1000);
  }
  $('#kSites').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var s = SITES[b.getAttribute('data-s')], i = 0;
    clearInterval(kTimer);
    kUrl.textContent = '';
    kOut.className = 'k-out'; kOut.textContent = 'בודק מול הרשימה הלבנה…';
    meter += 0.05; kMeter.textContent = '₪' + meter.toFixed(2);
    kTimer = setInterval(function () {
      kUrl.textContent = s[0].slice(0, ++i);
      if (i >= s[0].length) {
        clearInterval(kTimer);
        kTimer = setTimeout(function () {
          kOut.className = 'k-out ' + s[1];
          kOut.innerHTML = '<b>' + s[2] + '</b>' + esc(s[3]);
          b.className = s[1];
        }, 480);
      }
    }, reduce ? 1 : 42);
  });

  /* ================= pashkevilim ================= */
  var PK = [
    ['גילוי דעת', 0, 'הננו להודיע בשער בת רבים כי אין לדחוף ל־<span>main</span> בערב שבת אחר חצות היום, ואין צריך לומר בערב חג. וכל המוסיף, מוסיף <span>rollback</span>.', 'בד״ץ ה־CI/CD'],
    ['דרוש קיגל', 0, 'למשרה מלאה בליל שישי: קיגל תפוחי אדמה, עם ניסיון של לילה שלם בתנור. חום, רך, פינות שרופות יתרון. תנאים טובים למתאימים.', 'הכתוב בלשון קיגל מטעמי נוחות בלבד. המודעה פונה לקוגל ולקיגל כאחד'],
    ['מחאה גלויה', 1, 'על פריצת הגדר של <span>Dark Mode</span>, שנכנס למחנה בלי לשאול את ה־<span>Design System</span>. אבותינו קראו שחור על גבי לבן, וכך ננהג.', 'ועד משמרת ה־UI'],
    ['דרוש', 0, 'שבעס גוי (<span>AI Agent</span>) לעבודות <span>production</span> בסופ״ש. ניסיון ב־<span>on-call</span> חובה. הרשאות יינתנו בתוך ה־<span>Sandbox</span> בלבד.', 'לפרטים: בערוץ agents#'],
    ['אזהרה חמורה', 1, 'נמצא סוכן שמריץ סקריפטים מחוץ ל־<span>Sandbox</span>. כל היודע דבר מתבקש להשיבו ל־<span>container</span> שלו, ויפה שעה אחת קודם.', 'ועד משמרת הסייגים'],
    ['מזל טוב', 0, 'לצוות היקר, לרגל עליית הגרסה ל־<span>production</span> בלי <span>rollback</span>. שתזכו לדפלוי שקט, ל־<span>dashboards</span> ירוקים ולנחת מה־<span>logs</span>.', 'המאחלים: ה־QA וכל בית ישראל'],
    ['השבת אבידה', 0, 'נמצא <span>branch</span> יתום בסמוך ל־<span>main</span>. סימנים: 400 <span>commits</span>, אפס <span>tests</span>. בעליו יבוא, ייתן סימנים וייטול.', 'גמ״ח ה־branches']
  ];
  var pkStack = $('#pkStack'), pkI = 0;
  function paste() {
    var p = PK[pkI++ % PK.length], el = document.createElement('div');
    var rot = (Math.random() * 5 - 2.5).toFixed(1), dx = (Math.random() * 14 - 7).toFixed(0), dy = (Math.random() * 12).toFixed(0);
    el.className = 'pk';
    el.style.setProperty('--r0', rot + 'deg');
    el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + 'deg)';
    el.innerHTML = '<div class="in"><h4' + (p[1] ? ' class="red"' : '') + '>' + p[0] + '</h4><p>' + p[2] + '</p><small>' + p[3] + '</small></div>';
    pkStack.appendChild(el);
    while (pkStack.children.length > 4) pkStack.removeChild(pkStack.firstChild);
  }
  paste();
  $('#pasteBtn').addEventListener('click', paste);

  /* ================= flip cards ================= */
  var CARDS = [
    ['🍲', 'ליל שישי', 'חמישי בלילה. בישיבות לומדים ״משמר״ אל תוך הלילה, והסירים של שבת כבר על האש. מישהו טעם, מישהו פתח דלפק, ומאז העיר לא ישנה.', 'Pre-release: טועמים לפני ה־GA'],
    ['🤝', 'גמ״ח', 'גמילות חסדים. מאגרי השאלה בחינם לכל דבר: שמלות כלה, מקדחות, תרופות, מוצצים בשתיים בלילה, ואפילו בדיקות היריון.', 'Open source של חפצים'],
    ['📞', 'קו נייעס', 'חדשות בטלפון. מחייגים, מקישים שלוחה ושומעים מבזקים, שיעורים ופרשנות. פודקאסט, רק בלי אפליקציה ובלי מסך.', 'IVR as a platform'],
    ['📱', 'טלפון כשר', 'מכשיר לשיחות בלבד: בלי אינטרנט ובלי אפליקציות. למספרים יש קידומות מזוהות, כך שרואים מיד מי בפנים.', 'Allowlist ברמת החומרה'],
    ['⚖️', 'חוק דתיים שלובים', 'חוק לא כתוב: חומרה שמתחילה אצל שכן אחד מגיעה מהר מאוד לכל הבניין. מי שמחמיר, קובע את הגובה.', 'Config drift, רק כלפי מעלה'],
    ['🕍', 'איצקוביץ׳', 'בית כנסת שפתוח מסביב לשעון. מניין חדש יוצא כל כמה דקות, בכמה חדרים במקביל. חסר עשירי? חכו רגע בפתח.', 'Minyan as a Service, 24/7'],
    ['🎩', 'חסידים, ליטאים, ספרדים', 'חסידים: רבי, חצר, ניגון וטיש. ליטאים: ישיבה, עיון וראש ישיבה. ספרדים: מסורת ונוסח משלהם. כולם באותו רחוב.', 'שלושה frameworks, אותו runtime'],
    ['🏝️', 'שני בתי כנסת', 'יהודי ניצל מאי בודד, ומצאו שבנה בו שני בתי כנסת. למה שניים? ״באחד אני מתפלל. לשני, כף רגלי לא תדרוך.״', 'קודם fork, אחר כך שאלות'],
    ['🛗', 'מעלית שבת', 'עוצרת מעצמה בכל קומה, כדי שלא יצטרכו ללחוץ. לאט. לכן לא בונים כאן לגובה, והצפיפות מתפשטת לרוחב ולמרפסות.', 'Polling במקום events'],
    ['🕎', 'נר שביעי', 'הערב מדליקים שבעה נרות. חפשו חנוכיות בחלונות ובפתחי הבתים, בתוך קופסת זכוכית נגד הרוח. מדליקים סמוך לשקיעה.', 'Status: 7/8, כמעט GA']
  ];
  $('#flipGrid').innerHTML = CARDS.map(function (c) {
    return '<button class="flip" aria-label="' + esc(c[1]) + '"><span class="flip-in">' +
      '<span class="face f"><span class="ic">' + c[0] + '</span><b>' + esc(c[1]) + '</b><i>לגעת כדי להפוך ↻</i></span>' +
      '<span class="face b"><span>' + esc(c[2]) + '</span><em>' + esc(c[3]) + '</em></span></span></button>';
  }).join('');
  $('#flipGrid').addEventListener('click', function (e) { var f = e.target.closest('.flip'); if (f) f.classList.toggle('on'); });
  $$('.flip').forEach(function (el, i) { el.classList.add('rv'); el.style.transitionDelay = (i % 2 * 0.08) + 's'; });

  /* ================= dictionary (locked until the quiz ends) ================= */
  var TEASE = [['רבי (רעבע)', 'CEO'], ['קרפלעך', '10Bis'], ['קומזיץ', 'Town Hall / All Hands']];
  var dList = $('#dictList'), dSearch = $('#dictSearch'), dLead = $('#dictLead'), dCta = $('#dictCta'), dict = null, dPoll = null;
  function row(p, i, lock) { return '<div class="de' + (lock ? ' lock' : '') + '" style="animation-delay:' + Math.min(i * 0.03, 0.6) + 's"><b>' + esc(p[0]) + '</b><span>' + esc(p[1]) + '</span></div>'; }
  function renderLocked() {
    var h = TEASE.map(function (p, i) { return row(p, i); }).join('');
    for (var i = 0; i < 4; i++) h += row(['▒▒▒▒▒▒▒', '▒▒▒▒▒ ▒▒▒▒'], 3 + i, true);
    dList.innerHTML = h + '<p class="lockmsg">🔒 עוד ' + 27 + ' מילים ייפתחו כשהחידון יסתיים</p>';
  }
  function renderOpen(q) {
    q = (q || '').trim().toLowerCase();
    var list = dict.filter(function (p) { return !q || p[0].toLowerCase().indexOf(q) > -1 || p[1].toLowerCase().indexOf(q) > -1; });
    dList.innerHTML = list.length ? list.map(function (p, i) { return row(p, q ? 0 : i); }).join('') : '<p class="lockmsg">גורנישט. אין מילה כזאת.</p>';
  }
  function loadDict() {
    fetch('/api/g?op=dict', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.open || !j.dict) return;
      dict = j.dict; clearInterval(dPoll);
      dLead.textContent = 'החידון נגמר, המילון נפתח. ' + dict.length + ' מילים שכל הייטקיסט צריך להכיר לפני הסטנדאפ.';
      dSearch.hidden = false; dCta.hidden = true;
      renderOpen('');
    }).catch(function () {});
  }
  renderLocked(); loadDict();
  dPoll = setInterval(loadDict, 20000);
  dSearch.addEventListener('input', function () { renderOpen(dSearch.value); });

  /* ================= footer city ================= */
  var cf = $('#cityFoot');
  if (cf) cf.innerHTML = BBCity.render({ w: 900, h: 300, seed: 33, ground: 286, people: false, gap: [2000, 2001], moon: [-200, -200] });

  observeAll();
})();
