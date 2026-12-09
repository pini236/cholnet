/* Relay for the Yiddish-hi-tech quiz. Holds no database: the host's browser is the source of truth
   and re-posts a snapshot every second; this function only relays it and queues players' actions. */
const crypto = require('crypto');

const HOST_HASH = 'b4dadda91edd4015a5dbcbe862592c2fec8d672d4091f872ba3a9466e8712a02';
const DICT_OPENS_AT = Date.parse('2026-12-10T20:00:00Z'); // 22:00 Israel time, after the tour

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

/* Two rooms: the real game, and "test" for rehearsals that must not touch it. */
const ROOMS = (globalThis.__bbq2 = globalThis.__bbq2 || {});
const room = (r) => { r = r === 'test' ? 'test' : 'main'; return ROOMS[r] || (ROOMS[r] = { snap: null, inbox: new Map(), pin: null, seen: 0 }); };
const LIVE_MS = 9000; // a host page that stopped syncing for this long counts as closed

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const isHost = (key) => {
  if (typeof key !== 'string' || key.length > 64) return false;
  const a = Buffer.from(sha(key)), b = Buffer.from(HOST_HASH);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const now = Date.now();
  const q = req.query || {};
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  body = body && typeof body === 'object' ? body : {};
  const op = body.op || q.op || 'state';
  const G = room(body.r || q.r), live = now - G.seen < LIVE_MS;

  if (op === 'state') {
    const s = G.snap;
    if (s && String(s.e) === String(q.e) && String(s.v) === String(q.v)) return res.status(200).json({ now, live, same: true });
    return res.status(200).json({ now, live, snap: s });
  }

  if (op === 'dict') {
    const M = room('main'), open = now >= DICT_OPENS_AT || !!(M.snap && M.snap.dictOpen);
    return res.status(200).json({ open, dict: open && SECRET ? SECRET.dict : null });
  }

  if (op === 'act') {
    const tok = clean(body.tok, 64);
    if (tok.length < 16) return res.status(400).json({ error: 'tok' });
    const pid = sha(tok).slice(0, 10);
    let key = null, item = null;
    if (body.kind === 'join') {
      const name = clean(body.name, 18);
      if (!name) return res.status(400).json({ error: 'name' });
      if (!live || !G.pin) return res.status(200).json({ now, live: false, err: 'closed' });
      if (String(body.pin) !== G.pin) return res.status(200).json({ now, live, err: 'pin' });
      key = 'j:' + pid; item = { k: key, pid, kind: 'join', name, t: now };
    } else if (body.kind === 'ans') {
      const qi = body.qi | 0, c = body.c | 0;
      if (qi < 0 || qi > 99 || c < 0 || c > 3) return res.status(400).json({ error: 'ans' });
      key = 'a:' + qi + ':' + pid; item = { k: key, pid, kind: 'ans', qi, c, t: now };
    } else return res.status(400).json({ error: 'kind' });
    if (!G.inbox.has(key) && G.inbox.size < 2000) G.inbox.set(key, item);
    return res.status(200).json({ now, live, pid, snap: G.snap });
  }

  if (op === 'sync') {
    if (!isHost(body.key)) return res.status(403).json({ error: 'forbidden' });
    const s = body.snap;
    if (s && typeof s === 'object' && JSON.stringify(s).length < 60000) {
      const cur = G.snap;
      if (!cur || s.e > cur.e || (s.e === cur.e && s.v >= cur.v)) {
        G.snap = s; G.seen = now;
        if (typeof body.pin === 'string' && /^\d{4}$/.test(body.pin)) G.pin = body.pin;
      }
    }
    if (Array.isArray(body.ack)) for (const k of body.ack) G.inbox.delete(String(k));
    const out = { now: Date.now(), cur: G.snap ? G.snap.e : 0, inbox: Array.from(G.inbox.values()) };
    if (body.wantSecret) out.secret = SECRET ? { answers: SECRET.answers, notes: SECRET.notes } : null;
    return res.status(200).json(out);
  }

  return res.status(400).json({ error: 'op' });
};
