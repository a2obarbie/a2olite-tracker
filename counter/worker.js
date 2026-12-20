// LITE Tracker visitor counter — Cloudflare Worker + D1 (free tier).
// Counts unique daily visitors without cookies and without storing IP addresses:
// each visit is stored as a one-way hash of (day + IP + browser + secret salt), so it can't be traced back to a person
// and a new hash is made every day. The daily count resets at midnight in TIMEZONE (default Asia/Seoul).
const json = (data, status, env) => new Response(JSON.stringify(data), { status, headers: {
  'content-type': 'application/json', 'cache-control': 'no-store',
  'access-control-allow-origin': env.ALLOWED_ORIGIN || '*', 'access-control-allow-headers': 'authorization', 'access-control-allow-methods': 'GET,POST,OPTIONS' } });
const dayIn = (tz, d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
async function sha256(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const count = async (env, day) => (await env.DB.prepare('SELECT COUNT(*) AS n FROM visits WHERE day = ?').bind(day).first())?.n ?? 0;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), tz = env.TIMEZONE || 'Asia/Seoul', day = dayIn(tz);
    if (req.method === 'OPTIONS') return json({}, 204, env);
    if (url.pathname === '/hit' && req.method === 'POST') {
      const ip = req.headers.get('cf-connecting-ip') || '', ua = req.headers.get('user-agent') || '';
      const hash = await sha256(`${day}|${ip}|${ua}|${env.SALT || ''}`);
      await env.DB.batch([
        env.DB.prepare('INSERT OR IGNORE INTO visits (day, hash) VALUES (?, ?)').bind(day, hash),
        env.DB.prepare('INSERT INTO views (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1').bind(day),
      ]);
      if (Math.random() < 0.01) await env.DB.prepare('DELETE FROM visits WHERE day < ?').bind(dayIn(tz, new Date(Date.now() - 400 * 864e5))).run();
      return json({ day, timezone: tz, today: await count(env, day) }, 200, env);
    }
    if (url.pathname === '/today') return json({ day, timezone: tz, today: await count(env, day) }, 200, env);
    if (url.pathname === '/stats') {
      if (!env.ADMIN_KEY || req.headers.get('authorization') !== `Bearer ${env.ADMIN_KEY}`) return json({ error: 'unauthorized' }, 401, env);
      const days = Math.min(365, Math.max(1, +url.searchParams.get('days') || 30));
      const since = dayIn(tz, new Date(Date.now() - (days - 1) * 864e5));
      const u = await env.DB.prepare('SELECT day, COUNT(*) AS uniques FROM visits WHERE day >= ? GROUP BY day').bind(since).all();
      const v = await env.DB.prepare('SELECT day, n AS views FROM views WHERE day >= ?').bind(since).all();
      const map = {}; u.results.forEach(r => (map[r.day] ||= { day: r.day }).uniques = r.uniques); v.results.forEach(r => (map[r.day] ||= { day: r.day }).views = r.views);
      return json({ timezone: tz, days: Object.values(map).sort((a, b) => a.day.localeCompare(b.day)) }, 200, env);
    }
    return json({ error: 'not found' }, 404, env);
  },
};
