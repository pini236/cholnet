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
  return {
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
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  };
})();
