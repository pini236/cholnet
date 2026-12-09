/* Game server for the Yiddish-hi-tech quiz.
   The game runs here: joins, answers, timers and scoring. The host page is only a remote control,
   so it can be closed, reopened or opened on another device at any time.
   There is no database. The state lives in this function's memory, and every connected device
   (players and host) keeps an encrypted copy of it. If this instance is replaced, or several
   instances run side by side, the devices hand their copy back and the states are merged. */
const crypto = require('crypto'), zlib = require('zlib');

const HOST_HASH = 'b4dadda91edd4015a5dbcbe862592c2fec8d672d4091f872ba3a9466e8712a02';
const DICT_OPENS_AT = Date.parse('2026-12-10T20:00:00Z'); // 22:00 Israel time, after the tour
const DUR = 20000, LEAD = 3200, GRACE = 1300, TTL = 3 * 3600e3, MAX_PLAYERS = 60;

/* The answer key and the full dictionary are committed encrypted (api/_secret.json); the key is the QUIZ_KEY env var. */
function loadSecret() {
  try {
    const k = process.env.QUIZ_KEY;
    if (k) {
      const e = require('./_secret.json');
      const d = crypto.createDecipheriv('aes-256-gcm', crypto.createHash('sha256').update(k).digest(), Buffer.from(e.iv, 'base64'));
      d.setAuthTag(Buffer.from(e.tag, 'base64'));
      return JSON.parse(Buffer.concat([d.update(Buffer.from(e.data, 'base64')), d.final()]).toString('utf8'));
    }
  } catch (e) {}
  try { return require('../secret.local.json'); } catch (e) {}
  return null;
}
const SECRET = loadSecret();
const NQ = SECRET ? SECRET.answers.length : 0;
const XS = SECRET ? (SECRET.x || SECRET.answers.map((_, i) => (i === NQ - 1 ? 2 : 1))) : [];
const CK_KEY = crypto.createHash('sha256').update('ck:' + (process.env.QUIZ_KEY || HOST_HASH)).digest();

/* Two rooms: the real game, and "test" for rehearsals that must not touch it. */
const ROOMS = (globalThis.__bbq3 = globalThis.__bbq3 || {});
const room = (r) => { r = r === 'test' ? 'test' : 'main'; return ROOMS[r] || (ROOMS[r] = { st: null, seal: null }); };

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const isHost = (key) => {
  if (typeof key !== 'string' || key.length > 64) return false;
  const a = Buffer.from(sha(key)), b = Buffer.from(HOST_HASH);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const stable = (o) => (o && typeof o === 'object'
  ? (Array.isArray(o) ? '[' + o.map(stable).join(',') + ']' : '{' + Object.keys(o).sort().map((k) => JSON.stringify(k) + ':' + stable(o[k])).join(',') + '}')
  : JSON.stringify(o === undefined ? null : o));

/* ---------- state ----------
   e: game id (creation time)   pin: 4-digit join code   closed: 1 when the host closed the quiz
   step: 0 lobby, 2k+1 question k is open, 2k+2 question k is revealed, 2*NQ+1 final
   players: {pid: {n: name, j: joined at, nt: name set at, b: 1 for a bot}}
   ans: {k: {pid: [choice, ms]}}   dict: [open, changed at]   m: change counter   ts: last change */
const fresh = (now, pin) => ({ e: now, pin: /^\d{4}$/.test(pin || '') ? pin : String(1000 + crypto.randomInt(9000)), closed: 0, step: 0, qStart: 0, players: {}, ans: {}, dict: [0, 0], m: 1, ts: now });
const hashOf = (st) => { const c = Object.assign({}, st); delete c.m; delete c.ts; return sha(stable(c)).slice(0, 10); };
const touch = (st, now) => { st.m++; st.ts = now; };
const phaseOf = (st) => (st.closed ? 'closed' : st.step === 0 ? 'lobby' : st.step > 2 * NQ ? 'final' : st.step % 2 ? 'q' : 'reveal');
const qiOf = (st) => (st.step === 0 ? -1 : Math.min(NQ - 1, Math.floor((st.step - 1) / 2)));

/* bots answer deterministically, so every instance agrees on what they did */
const rnd = (pid, k, salt) => parseInt(sha(pid + ':' + k + ':' + salt).slice(0, 8), 16) / 4294967296;
const botAns = (pid, k) => [rnd(pid, k, 'c') < 0.6 ? SECRET.answers[k] : Math.floor(rnd(pid, k, 'w') * 4), Math.round(1500 + rnd(pid, k, 't') * 14000)];
const answered = (st, id, k, now) => !!((st.ans[k] || {})[id]) || (!!st.players[id].b && now >= st.qStart + botAns(id, k)[1]);

function reveal(st, now) {
  const k = qiOf(st), cur = st.ans[k] || (st.ans[k] = {}), end = Math.min(now, st.qStart + DUR);
  for (const id of Object.keys(st.players)) {
    if (st.players[id].b && !cur[id]) { const a = botAns(id, k); if (st.qStart + a[1] <= end) cur[id] = a; }
  }
  st.step++; touch(st, now);
}
/* timers are evaluated lazily, on every request */
function advance(st, now) {
  if (!st || phaseOf(st) !== 'q') return;
  const k = qiOf(st), ids = Object.keys(st.players);
  const all = ids.length > 0 && ids.every((id) => answered(st, id, k, now));
  if (now > st.qStart + DUR + GRACE || (all && now > st.qStart + 800)) reveal(st, now);
}

/* what the players see: scores are always derived from the recorded answers */
function view(st, now) {
  const ph = phaseOf(st), qi = qiOf(st), rev = st.step === 0 ? 0 : Math.min(NQ, Math.floor(st.step / 2));
  const ps = Object.keys(st.players).map((id) => {
    const p = st.players[id]; let s = 0, s0 = 0, streak = 0, lp = 0, lc = false, lch = null;
    for (let k = 0; k < rev; k++) {
      const a = (st.ans[k] || {})[id], ok = !!a && a[0] === SECRET.answers[k];
      const pts = ok ? Math.round((1000 - 500 * Math.min(DUR, Math.max(0, a[1])) / DUR) * XS[k]) : 0;
      s += pts; streak = ok ? streak + 1 : 0;
      if (k === rev - 1) { lp = pts; lc = ok; lch = a ? a[0] : null; s0 = s - pts; }
    }
    const o = { id, name: p.n, s, s0, st: streak, a: ph === 'q' ? answered(st, id, qi, now) : false, j: p.j };
    if (ph === 'reveal' || ph === 'final') { o.lp = lp; o.lc = lc; o.lch = lch; }
    return o;
  }).sort((a, b) => b.s - a.s || a.j - b.j);
  /* pr: the place before the last question, so the screens can show who climbed */
  if ((ph === 'reveal' || ph === 'final') && rev >= 2) ps.slice().sort((a, b) => b.s0 - a.s0 || a.j - b.j).forEach((p, i) => { p.pr = i + 1; });
  ps.forEach((p) => { delete p.j; delete p.s0; });
  let rv = null;
  if (ph === 'reveal') {
    const counts = [0, 0, 0, 0], cur = st.ans[qi] || {}; let fast = null;
    for (const id of Object.keys(cur)) if (st.players[id]) {
      counts[cur[id][0]]++;
      if (cur[id][0] === SECRET.answers[qi] && (!fast || cur[id][1] < cur[fast][1])) fast = id;
    }
    rv = { c: SECRET.answers[qi], counts, note: SECRET.notes[qi], fast: ps.length > 1 ? fast : null };
  }
  return { e: st.e, v: st.m, h: hashOf(st), step: st.step, phase: ph, qi, n: NQ, qStart: st.qStart, qEnd: st.qStart + DUR, dur: DUR, x: XS[qi] || 1, dictOpen: !!st.dict[0], players: ps, reveal: rv };
}

/* two copies of the same game are merged, never overwritten: nothing a device reported is lost */
function merge(a, b) {
  if (!a) return b; if (!b) return a;
  if (a.e !== b.e) return a.e > b.e ? a : b;
  const hi = a.step >= b.step ? a : b, lo = hi === a ? b : a, r = JSON.parse(JSON.stringify(hi));
  if (a.step === b.step && lo.qStart && lo.qStart < r.qStart) r.qStart = lo.qStart;
  for (const id of Object.keys(lo.players)) { const p = lo.players[id], q = r.players[id]; if (!q || (p.nt || 0) > (q.nt || 0)) r.players[id] = p; }
  for (const k of Object.keys(lo.ans)) {
    const dst = r.ans[k] || (r.ans[k] = {});
    for (const id of Object.keys(lo.ans[k])) { const x = lo.ans[k][id]; if (!dst[id] || x[1] < dst[id][1]) dst[id] = x; }
  }
  if (lo.dict[1] > r.dict[1]) r.dict = lo.dict;
  r.ts = Math.max(a.ts, b.ts);
  /* the result keeps a version number only if it is exactly the copy that already carried the highest one */
  const h = hashOf(r);
  r.m = h === hashOf(a) && a.m >= b.m ? a.m : h === hashOf(b) && b.m >= a.m ? b.m : Math.max(a.m, b.m) + 1;
  return r;
}

/* the encrypted copy that devices keep */
function seal(G) {
  const st = G.st, tag = st.e + ':' + st.m + ':' + hashOf(st);
  if (G.seal && G.seal.tag === tag) return G.seal.ck;
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', CK_KEY, iv);
  const data = Buffer.concat([c.update(zlib.deflateRawSync(JSON.stringify(st))), c.final()]);
  const ck = { e: st.e, v: st.m, h: hashOf(st), s: st.step, d: Buffer.concat([iv, c.getAuthTag(), data]).toString('base64') };
  G.seal = { tag, ck };
  return ck;
}
function unseal(d) {
  try {
    const b = Buffer.from(String(d), 'base64');
    if (b.length < 30 || b.length > 400000) return null;
    const c = crypto.createDecipheriv('aes-256-gcm', CK_KEY, b.subarray(0, 12)); c.setAuthTag(b.subarray(12, 28));
    const st = JSON.parse(zlib.inflateRawSync(Buffer.concat([c.update(b.subarray(28)), c.final()])).toString('utf8'));
    return st && typeof st.e === 'number' && st.players && st.ans ? st : null;
  } catch (e) { return null; }
}

function uniq(st, name, self) {
  const names = Object.keys(st.players).filter((id) => id !== self).map((id) => st.players[id].n);
  let n = name, i = 2;
  while (names.indexOf(n) >= 0) n = name + ' ' + (i++);
  return n;
}

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const now = Date.now();
  const q = req.query || {};
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  body = body && typeof body === 'object' ? body : {};
  const op = body.op || q.op || 'state';
  const G = room(body.r || q.r);
  if (!SECRET) return res.status(503).json({ error: 'secret' });
  if (G.st && now - G.st.ts > TTL) G.st = null;
  advance(G.st, now);

  /* every reply says which version this instance holds, so devices know when to hand their copy back */
  let badCk = false;
  const reply = (extra, withSnap, withCk) => {
    const st = G.st, out = Object.assign({ now: Date.now(), sv: st ? { e: st.e, v: st.m, h: hashOf(st), s: st.step } : null }, extra || {});
    if (badCk) out.bad = true;
    if (withSnap) out.snap = st ? view(st, now) : null;
    if (withCk && st) out.ck = seal(G);
    return res.status(200).json(out);
  };

  /* any request may carry the sender's copy of the game, so it lands on the newest state even on a fresh instance */
  if (body.ck) {
    const inc = unseal(body.ck);
    if (!inc || now - inc.ts > TTL) badCk = true;
    else { G.st = merge(G.st, inc); advance(G.st, now); }
  }

  if (op === 'state') {
    const st = G.st, a = body.op ? body : q, k = String(a.k) === '1';
    if (st && String(st.e) === String(a.e) && String(st.m) === String(a.v) && hashOf(st) === a.h) return reply({ same: true }, false, k);
    return reply(null, true, k);
  }

  if (op === 'dict') {
    const M = room('main');
    const open = now >= DICT_OPENS_AT || !!(M.st && M.st.dict[0]);
    return res.status(200).json({ open, dict: open ? SECRET.dict : null });
  }

  if (op === 'restore') return reply(null, true);

  if (op === 'act') {
    const tok = clean(body.tok, 64);
    if (tok.length < 16) return res.status(400).json({ error: 'tok' });
    const pid = sha(tok).slice(0, 10), st = G.st;
    if (body.kind === 'join') {
      const name = clean(body.name, 18);
      if (!name) return res.status(400).json({ error: 'name' });
      if (!st || st.closed) return reply({ pid, err: 'closed' }, true);
      if (String(body.pin) !== st.pin) return reply({ pid, err: 'pin' }, true);
      const p = st.players[pid];
      if (!p) { if (Object.keys(st.players).length < MAX_PLAYERS) { st.players[pid] = { n: uniq(st, name), r: name, j: now, nt: now }; touch(st, now); } }
      else if (p.r !== name) { p.r = name; p.n = uniq(st, name, pid); p.nt = now; touch(st, now); }
    } else if (body.kind === 'ans') {
      const qi = body.qi | 0, c = body.c | 0;
      if (c < 0 || c > 3) return res.status(400).json({ error: 'ans' });
      if (st && phaseOf(st) === 'q' && qiOf(st) === qi && st.players[pid] && now <= st.qStart + DUR + 1500) {
        const cur = st.ans[qi] || (st.ans[qi] = {});
        if (!cur[pid]) { cur[pid] = [c, Math.min(DUR, Math.max(0, now - st.qStart))]; touch(st, now); advance(st, now); }
      }
    } else return res.status(400).json({ error: 'kind' });
    return reply({ pid }, true, true);
  }

  /* the host's remote control */
  if (op === 'host') {
    if (!isHost(body.key)) return res.status(403).json({ error: 'forbidden' });
    let st = G.st;
    const here = st ? phaseOf(st) + ':' + qiOf(st) : 'none';
    const inSync = body.from === here; // a button only acts on the screen the host was actually looking at
    if (!inSync) { /* stale press: just answer with the current state */ }
    else if (body.do === 'new') { st = G.st = fresh(Math.max(now, st ? st.e + 1 : 0), body.pin); }
    else if (body.do === 'close') { st = G.st = fresh(Math.max(now, st ? st.e + 1 : 0)); st.closed = 1; }
    else if (st && !st.closed) {
      const ph = phaseOf(st);
      if (body.do === 'next' && ph === 'lobby' && Object.keys(st.players).length) { st.step = 1; st.qStart = now + LEAD; touch(st, now); }
      else if (body.do === 'next' && ph === 'reveal') {
        st.step++; touch(st, now);
        if (phaseOf(st) === 'final') st.dict = [1, now]; else st.qStart = now + LEAD;
      }
      else if (body.do === 'reveal' && ph === 'q') reveal(st, now);
      else if (body.do === 'bots') {
        const names = ['בוט יענקי', 'בוט שרוליק', 'בוט מוישי', 'בוט חיימקה', 'בוט בערל', 'בוט פייגי'];
        const have = Object.keys(st.players).filter((id) => st.players[id].b).length;
        for (let i = 0; i < 3 && Object.keys(st.players).length < MAX_PLAYERS; i++) st.players['bot' + crypto.randomBytes(4).toString('hex')] = { n: uniq(st, names[(have + i) % names.length]), j: now + i, nt: now, b: 1 };
        touch(st, now);
      }
      else if (body.do === 'dict') { st.dict = [st.dict[0] ? 0 : 1, now]; touch(st, now); }
    }
    const extra = { pin: st && !st.closed ? st.pin : null };
    if (body.wantSecret) extra.secret = { answers: SECRET.answers, notes: SECRET.notes };
    return reply(extra, true, body.do !== 'ping' || !st || body.ckv !== st.e + ':' + st.m + ':' + hashOf(st));
  }

  return res.status(400).json({ error: 'op' });
};
