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
      .then(function (j) { clearTimeout(tm); if (j && j.now) note(t0, Date.now(), j.now); return j; }, function (e) { clearTimeout(tm); throw e; });
  }
  var ls = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k + sfx)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k + sfx, JSON.stringify(v)); } catch (e) {} }
  };
  return {
    room: room,
    post: function (body) { if (room) body.r = room; return call('/api/g', body); },
    state: function (e, v) { return call('/api/g?op=state&e=' + (e || 0) + '&v=' + (v == null ? -1 : v) + (room ? '&r=' + room : '')); },
    now: function () { return Date.now() + off; },
    alive: function () { return Date.now() - lastOk < 6000; },
    ls: ls,
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  };
})();
