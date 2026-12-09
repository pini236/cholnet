/* Tiny network helper shared by the player and host pages: JSON calls + server clock estimate. */
window.GNet = (function () {
  var off = 0, best = 1e9, lastOk = 0;
  /* ?room=test plays in a separate rehearsal room, with its own saved state */
  var room = /[?&]room=test\b/.test(location.search) ? 'test' : '', sfx = room ? ':' + room : '';
  function note(t0, t1, serverNow) {
    var rtt = t1 - t0;
    if (rtt <= best * 1.3 + 20) { off = serverNow - (t0 + rtt / 2); best = Math.min(best, rtt); }
    best *= 1.01; lastOk = t1;
  }
  function call(url, body) {
    var t0 = Date.now();
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var tm = setTimeout(function () { if (ctl) ctl.abort(); }, 6000);
    return fetch(url, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl && ctl.signal, cache: 'no-store' } : { signal: ctl && ctl.signal, cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { j._status = r.status; return j; }); })
      .then(function (j) { clearTimeout(tm); if (j && j.now) note(t0, Date.now(), j.now); if (j) keep(j); return j; }, function (e) { clearTimeout(tm); throw e; });
  }
  /* Every device keeps the server's latest encrypted copy of the game. If a reply shows that the server
     holds an older game state than this copy (it restarted, or another instance answered), hand it back:
     at once, and then with each of the next few requests, so that every instance gets it. */
  var ck = null, lastGive = 0, lastAsk = 0, carry = 0;
  function keep(j) {
    if (j.ck && !older(j.ck, ck)) { ck = j.ck; ls.set('bbq_ck', ck); }
    if (j.bad) { ck = null; carry = 0; ls.set('bbq_ck', null); return; }
    if (!ck || !('sv' in j)) return;
    var sv = j.sv, behind = !sv || older(sv, ck) || (sv.e === ck.e && sv.s === ck.s && sv.v === ck.v && sv.h !== ck.h);
    if (behind) carry = 8;
    if (behind && Date.now() - lastGive > 1000) { lastGive = Date.now(); call('/api/g', { op: 'restore', ck: ck.d, r: room || undefined }).catch(function () {}); }
  }
  /* order of two copies of a game: newer game, then further along, then more changes */
  function older(a, b) { return !!b && (a.e < b.e || (a.e === b.e && ((a.s || 0) < (b.s || 0) || ((a.s || 0) === (b.s || 0) && a.v < b.v)))); }
  function wantCk(e, v, h) {
    if (ck && ck.e === e && ck.v === v && ck.h === h) return false;
    if (Date.now() - lastAsk < 900) return false;
    lastAsk = Date.now(); return true;
  }
  var ls = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k + sfx)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k + sfx, JSON.stringify(v)); } catch (e) {} }
  };
  ck = ls.get('bbq_ck');
  /* ---------- a little Bnei Brak character for every player, always the same for the same player ---------- */
  var BG = ['#ff6b5e', '#22b3a0', '#f0ae2c', '#8f73ff', '#4a9eff', '#e86fb0', '#5cc46a', '#ff9a4a'];
  var SKIN = ['#f6d2b0', '#eec39a', '#d9a577', '#b9825a', '#fbe0c8'];
  var HAIR = ['#2a2019', '#5a3a22', '#8a5a2b', '#b5501f', '#9a9aa6', '#e9e6dc'];
  function avatar(id, cls) {
    var h = 2166136261, i; id = String(id);
    for (i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul ? Math.imul(h, 16777619) : (h * 16777619) | 0; }
    function pick(n) { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % n); }
    var bg = BG[pick(BG.length)], skin = SKIN[pick(SKIN.length)], hair = HAIR[pick(HAIR.length)], hat = pick(6), beard = pick(4), gl = pick(3) === 0, pe = pick(2) === 0, hc = BG[pick(BG.length)], mouth = pick(3);
    if (hat === 3) { beard = 0; pe = false; } // headscarf
    if (hc === bg) hc = '#fff3d6';
    var o = '<svg class="av ' + (cls || '') + '" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="' + bg + '"/>';
    if (hat === 5) o += '<path d="M11.5 27Q10 10 24 10Q38 10 36.5 27Q36 17 24 16Q12 17 11.5 27z" fill="' + hair + '"/>';
    if (pe) o += '<path d="M12.6 24q-2.2 3 0 5.2q2.2 2.2 0 5M35.4 24q2.2 3 0 5.2q-2.2 2.2 0 5" fill="none" stroke="' + hair + '" stroke-width="2" stroke-linecap="round"/>';
    if (beard === 3) o += '<path d="M13 27C12 39 18 46.5 24 46.5C30 46.5 36 39 35 27z" fill="' + hair + '"/>';
    o += '<circle cx="24" cy="27" r="11" fill="' + skin + '"/>';
    if (beard === 2) o += '<path d="M13.2 28C13.5 36 19 39.5 24 39.5C29 39.5 34.5 36 34.8 28C31 31.5 17 31.5 13.2 28z" fill="' + hair + '"/>';
    if (beard === 3) o += '<path d="M13.2 28C13 36 18 44 24 44C30 44 35 36 34.8 28C31 31.5 17 31.5 13.2 28z" fill="' + hair + '"/>';
    if (beard === 1) o += '<path d="M19.5 33.5Q24 37.5 28.5 33.5Q24 35.2 19.5 33.5z" fill="' + hair + '" opacity=".75"/>';
    o += '<circle cx="19.8" cy="25.6" r="1.45" fill="#1b1430"/><circle cx="28.2" cy="25.6" r="1.45" fill="#1b1430"/>';
    o += mouth === 0 ? '<path d="M20.5 30.6Q24 33.8 27.5 30.6" fill="none" stroke="#1b1430" stroke-width="1.5" stroke-linecap="round"/>' : mouth === 1 ? '<path d="M20.8 30.4Q24 34.6 27.2 30.4z" fill="#fff" stroke="#1b1430" stroke-width="1.1" stroke-linejoin="round"/>' : '<path d="M21 31.4Q24 32.6 27.4 30.4" fill="none" stroke="#1b1430" stroke-width="1.5" stroke-linecap="round"/>';
    if (gl) o += '<g fill="rgba(255,255,255,.25)" stroke="#1b1430" stroke-width="1.2"><circle cx="19.8" cy="25.6" r="3.5"/><circle cx="28.2" cy="25.6" r="3.5"/><path d="M23.3 25.6h1.4" fill="none"/></g>';
    if (hat === 0) o += '<ellipse cx="24" cy="15.6" rx="15.5" ry="6.4" fill="#5a3a22"/><path d="M10 15.5q3-3 5 .5q3-4 5 0q2.500-4 4.500 0q3-4 5 0q2.500-3.500 4.500 0q2-3 4.500-.5" fill="none" stroke="#3b2414" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="24" cy="11.6" rx="8.5" ry="3.6" fill="#17131c"/>';
    if (hat === 1) o += '<path d="M14.5 17V9.800Q24 5.500 33.500 9.800V17z" fill="#17131c"/><ellipse cx="24" cy="17.2" rx="16.5" ry="3.1" fill="#17131c"/><path d="M14.500 14.300h19v2.200h-19z" fill="#3a3344"/>';
    if (hat === 2) o += '<path d="M11.5 27Q10 11 24 11Q38 11 36.500 27Q36 18 24 17Q12 18 11.500 27z" fill="' + hair + '"/><path d="M15.500 15.500Q24 6.500 32.500 15.500Q24 12.500 15.500 15.500z" fill="' + hc + '" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>';
    if (hat === 3) o += '<path d="M11.200 28Q9.500 8.500 24 8.500Q38.500 8.500 36.800 28Q35.500 18.500 24 17.800Q12.500 18.500 11.200 28z" fill="' + hc + '"/><path d="M12 19Q24 12.500 36 19" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1.2"/><circle cx="37.200" cy="28.500" r="2.600" fill="' + hc + '"/>';
    if (hat === 4) o += '<path d="M12.500 19.500Q12.500 8.500 24 8.500Q35.500 8.500 35.500 19.500z" fill="' + hc + '"/><path d="M33 19.500h10.500q-1.500-4.200-10.500-3.600z" fill="' + hc + '" stroke="rgba(0,0,0,.25)" stroke-width=".8"/><circle cx="24" cy="8.800" r="1.300" fill="rgba(0,0,0,.3)"/>';
    return o + '</svg>';
  }
  /* what is worth announcing after a question: streaks, the fastest answer, climbers */
  function highlights(s) {
    var ps = s.players || [], out = [], i, p, fire = [], best = null, fast = null;
    if (s.phase !== 'reveal' && s.phase !== 'final') return out;
    for (i = 0; i < ps.length; i++) {
      p = ps[i];
      if (p.st >= 3) fire.push(p);
      if (p.pr && p.pr - (i + 1) >= 1 && (!best || p.pr - (i + 1) > best.d)) best = { p: p, d: p.pr - (i + 1) };
      if (s.reveal && s.reveal.fast === p.id) fast = p;
    }
    fire.sort(function (a, b) { return b.st - a.st; });
    if (s.reveal && s.reveal.counts && !s.reveal.counts[s.reveal.c]) out.push('🙈 אף אחד לא ידע את זה');
    if (ps[0] && ps[0].pr > 1) out.push('👑 מקום ראשון חדש: ' + esc(ps[0].name));
    if (fire.length === 1) out.push('🔥 ' + esc(fire[0].name) + ' on fire · ' + fire[0].st + ' ברצף');
    else if (fire.length) out.push('🔥 ' + fire.slice(0, 3).map(function (p) { return esc(p.name) + ' (' + p.st + ')'; }).join(', ') + (fire.length > 3 ? ' ועוד ' + (fire.length - 3) : '') + ' · on fire');
    if (fast) out.push('⚡ התשובה הכי מהירה: ' + esc(fast.name));
    if (best && !(ps[0] === best.p && ps[0].pr > 1)) out.push('🚀 ' + esc(best.p.name) + ' · ' + (best.d === 1 ? 'מקום אחד למעלה' : best.d + ' מקומות למעלה'));
    return out;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  return {
    avatar: avatar, highlights: highlights,
    room: room,
    post: function (body) {
      if (room) body.r = room;
      if (ck) {
        body.ckv = ck.e + ':' + ck.v + ':' + ck.h;
        if (body.do !== 'ping' || carry > 0) { body.ck = ck.d; if (carry > 0) carry--; }
      }
      return call('/api/g', body);
    },
    /* The server is the truth, but one reply that is older than what this device already saw may come from
       an instance that is still catching up: only a few in a row are believed. Returns the snapshot to show. */
    pick: function (cur, s, c) {
      if (!s) { if (!cur || ++c.n >= 3) { c.n = 0; return null; } return cur; }
      if (cur && older({ e: s.e, s: s.step, v: s.v }, { e: cur.e, s: cur.step, v: cur.v })) { if (++c.n >= 3) { c.n = 0; return s; } return cur; }
      c.n = 0; return s;
    },
    state: function (e, v, h) {
      var k = wantCk(e, v, h);
      if (ck && carry > 0) { carry--; return call('/api/g', { op: 'state', e: e || 0, v: v == null ? -1 : v, h: h || '', k: k ? 1 : 0, ck: ck.d, r: room || undefined }); }
      return call('/api/g?op=state&e=' + (e || 0) + '&v=' + (v == null ? -1 : v) + '&h=' + (h || '') + (k ? '&k=1' : '') + (room ? '&r=' + room : ''));
    },
    now: function () { return Date.now() + off; },
    alive: function () { return Date.now() - lastOk < 6000; },
    ls: ls,
    esc: esc
  };
})();
