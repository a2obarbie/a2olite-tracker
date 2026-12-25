// Shared state and helpers for every page.
export const D = {};            // all data, loaded once from /data
export const KST = 'Asia/Seoul';
export const LOCAL_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

// ---------- data ----------
const FILES = ['site', 'members', 'events', 'todo', 'guides', 'videos', 'videos_manual', 'posts', 'feed', 'meta',
  'votes', 'stats', 'youtube_history', 'goals', 'streaming', 'albums', 'tips', 'notices', 'cheer', 'updates',
  'achievements', 'magazines', 'photocards', 'i18n', 'spotify_history', 'images'];
const FALLBACK = { site: { group: {} }, members: { members: [] }, events: { events: [] }, todo: { tasks: [] }, guides: { categories: [], guides: [] },
  videos: { videos: [] }, videos_manual: { videos: [] }, posts: { posts: [] }, feed: { items: [] }, meta: {},
  votes: { votes: [], shows: [] }, stats: { songs: [] }, youtube_history: {}, goals: { goals: [] }, streaming: { platforms: [] },
  albums: { albums: [] }, tips: { tips: [] }, notices: { notices: [] }, cheer: { fanchants: [], radio: [] }, updates: { updates: [] },
  achievements: { items: [] }, magazines: { magazines: [] }, photocards: { sets: [] }, i18n: { languages: [] }, spotify_history: { tracks: {} }, images: {} };
export async function loadAll() {
  const v = Math.floor(Date.now() / 3e5); // refresh cache every 5 min
  await Promise.all(FILES.map(async f => {
    try {
      const r = await fetch(`data/${f}.json?v=${v}`);
      if (!r.ok) throw new Error(r.status);
      D[f] = await r.json();
    } catch { D[f] = FALLBACK[f]; }
  }));
  D.memberList = D.members.members || [];
  // drafts (published: false) and disabled items (active: false) never reach the page
  const live = l => (l || []).filter(x => x && x.published !== false && x.active !== false);
  D.todo.tasks = live(D.todo.tasks); D.votes.votes = live(D.votes.votes); D.goals.goals = live(D.goals.goals);
  D.tips.tips = live(D.tips.tips); D.albums.albums = live(D.albums.albums); D.streaming.platforms = live(D.streaming.platforms);
  D.events.events = live(D.events.events); D.posts.posts = live(D.posts.posts);
  D.allVideos = buildVideos();
  D.allPosts = buildPosts();
}

// ---------- text / urls ----------
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const safeUrl = u => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
// Uploaded photos: use the light WebP copy made by the hourly update when it exists (data/images.json), else the original.
const rawAsset = p => !p ? '' : /^https?:\/\//.test(p) ? p : String(p).replace(/^\//, '');
export const asset = (p, size = 'm') => { const r = rawAsset(p), o = D.images?.[r]; return (o && o[size]) || r; };
export const thumb = p => asset(p, 't');
// member / app colours used as TEXT on the light background: darkened so pale colours (lime, yellow, mint) stay readable
export const inkOf = c => `color-mix(in srgb, ${c || '#111'} 58%, #111)`;
// text colour to write ON a coloured background: black on light colours (lime, yellow…), white on dark ones
export const onColor = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c || '').trim()); if (!m) return '#111';
  const n = parseInt(m[1], 16), lin = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
  const L = .2126 * lin(n >> 16) + .7152 * lin(n >> 8 & 255) + .0722 * lin(n & 255); return L > .36 ? '#111' : '#fff'; };
export const original = p => rawAsset(p);
export const member = id => D.memberList.find(m => m.id === id);
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// ---------- storage (per device, never throws) ----------
export const store = {
  get(k, fb) { try { const v = localStorage.getItem('lt.' + k); return v == null ? fb : JSON.parse(v); } catch { return fb; } },
  set(k, v) { try { localStorage.setItem('lt.' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
};

// ---------- dates ----------
export function parts(date, tz) { // {y,m,d,h,mi,wd} of a date in a time zone
  const o = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' })
    .formatToParts(date).forEach(p => o[p.type] = p.value);
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, mi: +o.minute, wd: o.weekday };
}
export const ymd = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
export const dayKeyIn = (date, tz) => { const p = parts(date, tz); return ymd(p.y, p.m, p.d); };
export const todayKey = tz => dayKeyIn(new Date(), tz);
export const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); }; // noon UTC: safe for date-only math
export const addDays = (k, n) => { const t = fromKey(k); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 864e5);
export function fmtTime(date, tz) { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(date); }
export function fmtDate(date, tz, opts = { day: 'numeric', month: 'short', year: 'numeric' }) { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...opts }).format(date); }
export function fmtKey(k, opts = { day: 'numeric', month: 'long', year: 'numeric' }) { return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts }).format(fromKey(k)); }
export const tzLabel = tz => tz === KST ? 'KST' : 'your time';
export function ago(iso) {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (!isFinite(s)) return '';
  if (s < 3600) return `${Math.max(1, s / 60 | 0)}m ago`;
  if (s < 86400) return `${s / 3600 | 0}h ago`;
  if (s < 86400 * 7) return `${s / 86400 | 0}d ago`;
  return fmtDate(new Date(iso), LOCAL_TZ);
}
export function countdownText(target) {
  const s = (new Date(target) - Date.now()) / 1000;
  if (s <= 0) return 'Now';
  const d = s / 86400 | 0, h = s % 86400 / 3600 | 0, m = s % 3600 / 60 | 0, sec = s % 60 | 0;
  return d ? `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m` : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
export function tickCountdowns(root = document) { // elements: <span data-cd="iso">
  root.querySelectorAll('[data-cd]').forEach(el => {
    const s = (new Date(el.dataset.cd) - Date.now()) / 1000;
    el.textContent = s <= 0 ? (el.dataset.done || 'Ended') : countdownText(el.dataset.cd);
    el.classList.toggle('soon', s > 0 && s < 6 * 3600);
  });
  root.querySelectorAll('[data-cdbig]').forEach(el => {
    const s = Math.max(0, (new Date(el.dataset.cdbig) - Date.now()) / 1000);
    const v = [s / 86400 | 0, s % 86400 / 3600 | 0, s % 3600 / 60 | 0, s % 60 | 0];
    el.querySelectorAll('b').forEach((b, i) => b.textContent = String(v[i]).padStart(2, '0'));
  });
}
export const bigCountdown = iso => `<div class="cd-big" data-cdbig="${esc(iso)}">${['Days', 'Hours', 'Min', 'Sec'].map(l => `<div><b>--</b><span>${l}</span></div>`).join('')}</div>`;

// next occurrence (as day key, KST) of a yearly date "YYYY-MM-DD" or "MM-DD"
export function nextYearly(dateStr, fromKeyStr = todayKey(KST)) {
  const md = String(dateStr).slice(-5);
  if (!/^\d{2}-\d{2}$/.test(md)) return null;
  const y = +fromKeyStr.slice(0, 4);
  let k = `${y}-${md}`;
  if (k < fromKeyStr) k = `${y + 1}-${md}`;
  return k;
}
export function debutDay() { // D+N, debut day = D+1
  const d = D.site.group?.debut_date;
  return d ? diffDays(d, todayKey(KST)) + 1 : null;
}

// ---------- placeholders (real photos only: added by the admin) ----------
export function photo(src, alt, { letter = '', color = '#39ff14', note = 'Photo to add', size = 'm' } = {}) {
  const s = asset(src, size);
  if (s) return `<img class="media-img" src="${esc(s)}" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  return `<div class="ph" style="--c:${esc(color)}"><div class="ph-in">${letter ? `<span class="ph-letter">${esc(letter)}</span>` : ''}${note ? `<span class="ph-note">${esc(note)}</span>` : ''}</div></div>`;
}
export const toAdd = (label = 'To be added') => `<span class="todo-flag">${esc(label)}</span>`;

// ---------- videos ----------
export const VIDEO_CATS = [
  ['mv', 'Music videos', '#39ff14'], ['performance', 'Official performances', '#00e5ff'], ['musicshow', 'Music show stages', '#ffe14d'],
  ['fancam', 'Individual fancams', '#ff4fd8'], ['groupcam', 'Group fancams', '#ff8a3d'], ['practice', 'Dance practices', '#2bffc6'],
  ['behind', 'Behind the scenes', '#9d7bff'], ['interview', 'Interviews', '#8ec5ff'], ['entertainment', 'Entertainment', '#ff3d6e'],
  ['shorts', 'Shorts', '#c6ff3d'], ['other', 'Other', '#8d978f'],
];
export const vcat = id => VIDEO_CATS.find(c => c[0] === id) || VIDEO_CATS[VIDEO_CATS.length - 1];
export function ytId(url) {
  const m = String(url || '').match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/);
  return m ? m[1] : (/^[\w-]{11}$/.test(url || '') ? url : '');
}
function buildVideos() {
  const auto = D.videos.videos || [];
  const byId = new Map(auto.map(v => [v.id, v]));
  (D.videos_manual.videos || []).forEach(m => { // manual entries win for category/members; auto fills the rest
    const id = ytId(m.url); if (!id) return;
    const base = byId.get(id) || { id, title: 'YouTube video', channel: '', published: m.published || '' };
    byId.set(id, { ...base, title: m.title || base.title, channel: m.channel || base.channel, published: m.published || base.published,
      category: m.category || base.category || 'other', members: (m.members && m.members.length ? m.members : base.members) || [], manual: true });
  });
  return [...byId.values()].sort((a, b) => String(b.published).localeCompare(String(a.published)));
}
export const thumbOf = v => v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;

// ---------- social ----------
export const PLATFORMS = { x: ['X', '#111', 'X'], instagram: ['Instagram', '#d62976', 'IG'], tiktok: ['TikTok', '#00c2c7', 'TT'], youtube: ['YouTube', '#ff0033', 'YT'], weverse: ['Weverse', '#11d4b6', 'W'], other: ['Link', '#555', '↗'] };
export function platformOf(url) {
  const u = String(url || '');
  if (/x\.com|twitter\.com/.test(u)) return 'x';
  if (/instagram\.com/.test(u)) return 'instagram';
  if (/tiktok\.com/.test(u)) return 'tiktok';
  if (/youtube\.com|youtu\.be/.test(u)) return 'youtube';
  if (/weverse\.io/.test(u)) return 'weverse';
  return 'other';
}
function buildPosts() {
  const manual = (D.posts.posts || []).map(p => ({ ...p, platform: p.platform || platformOf(p.url), members: p.members || [] }));
  const auto = (D.feed.items || []).map(p => ({ url: p.link, platform: p.platform || platformOf(p.link), date: p.date, text: p.title, media: p.image ? [p.image] : [], members: [], auto: true }));
  const seen = new Set();
  return [...manual, ...auto].filter(p => safeUrl(p.url) && !seen.has(p.url) && seen.add(p.url))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
}

// ---------- modal ----------
const $modal = () => document.getElementById('modal');
export function openModal(html, { wide = false } = {}) {
  const m = $modal();
  m.innerHTML = `<div class="modal-box ${wide ? 'wide' : ''}"><button class="icon-btn modal-close" data-close aria-label="Close">${ICON.close}</button>${html}</div>`;
  m.hidden = false; document.body.style.overflow = 'hidden';
  m.querySelector('[data-close]').focus();
  tickCountdowns(m);
}
export function closeModal() { const m = $modal(); if (m.hidden) return; m.hidden = true; m.innerHTML = ''; document.body.style.overflow = ''; }
export function openPlayer(v) {
  openModal(`<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${esc(v.id)}?autoplay=1&rel=0" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
    <div class="spread" style="margin-top:12px;padding:0 6px 6px"><div><h3>${esc(v.title)}</h3><p class="small mute">${esc(v.channel || '')}${v.published ? ' · ' + fmtDate(new Date(v.published), LOCAL_TZ) : ''}</p></div>
    <a class="btn ghost sm" href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">Watch on YouTube ↗</a></div>`, { wide: true });
}

// ---------- icons ----------
const i = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  trophy: i('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4"/><path d="M12 13v4M8.5 20h7M10 17h4"/>'),
  magazine: i('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h5"/><circle cx="14" cy="16" r="2"/>'),
  card: i('<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M3.5 7.5 6 6.8M20.5 7.5 18 6.8"/><circle cx="12" cy="10" r="2.4"/><path d="M9 16c.6-1.6 1.6-2.3 3-2.3s2.4.7 3 2.3"/>'),
  chat: i('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),
  globe: i('<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5"/>'),
  home: i('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
  members: i('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M17 14.5c2.3.2 3.9 1.8 4.5 4.5"/>'),
  todo: i('<rect x="4" y="3.5" width="16" height="17" rx="3"/><path d="M8.5 12l2.3 2.3L15.5 9.5"/>'),
  calendar: i('<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  videos: i('<rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>'),
  social: i('<path d="M20 12a8 8 0 1 1-3.2-6.4"/><path d="M8.5 12.2l2.5 2.4 5-5.1"/>'),
  guides: i('<path d="M4 4.5h6a3 3 0 0 1 3 3V20a2.5 2.5 0 0 0-2.5-2.5H4z"/><path d="M20 4.5h-6a3 3 0 0 0-3 3"/><path d="M20 4.5v13h-6.5A2.5 2.5 0 0 0 11 20"/>'),
  more: i('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  left: i('<path d="M15 5l-7 7 7 7"/>'), right: i('<path d="M9 5l7 7-7 7"/>'), close: i('<path d="M6 6l12 12M18 6L6 18"/>'),
  play: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5v14l11-7z" fill="#041204"/></svg>',
  support: i('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  notices: i('<path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1z"/><path d="M16 9a3.5 3.5 0 0 1 0 6M18.5 6.5a7 7 0 0 1 0 11"/>'),
  bell: i('<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  search: i('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'),
  install: i('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>'),
  vote: i('<path d="M5 12l4 4 10-10"/><rect x="3" y="3" width="18" height="18" rx="4" opacity=".5"/>'),
  chart: i('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  music: i('<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  goal: i('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  album: i('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.5"/>'),
  tips: i('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>'),
  cheer: i('<path d="M4 14l12-8v12z"/><path d="M4 10v4M16 9.5a3 3 0 0 1 0 5"/><path d="M7 15.5l1.5 4"/>'),
  party: i('<path d="M4 20l5-14 9 9z"/><path d="M14 4v2M19 9h2M17 6l1.5-1.5"/>'),
  overview: i('<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>'),
  chev: i('<path d="M9 6l6 6-6 6"/>'),
  collapse: i('<path d="M15 6l-6 6 6 6"/><path d="M20 4v16" opacity=".5"/>'),
  share: i('<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/>'),
  cake: i('<path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/><path d="M4 15c2 1.5 4 1.5 6 0s4-1.5 6 0 3 1.5 4 0M12 11V8M12 5.5v.01"/>'),
};

// ---------- numbers ----------
export const num = n => n == null || n === '' || isNaN(n) ? '—' : Number(n).toLocaleString('en-US');
export const short = n => n == null || isNaN(n) ? '—' : Math.abs(n) >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : Math.abs(n) >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : num(n);
export const signed = n => n == null || isNaN(n) ? '—' : (n > 0 ? '+' : n < 0 ? '−' : '±') + num(Math.abs(n));
export const pct = (a, b) => (b ? ((a - b) / b) * 100 : null);
export const pctText = p => p == null || !isFinite(p) ? '' : `${p > 0 ? '▲' : p < 0 ? '▼' : '•'} ${Math.abs(p).toFixed(1)}%`;
export const trendClass = n => n > 0 ? 'up' : n < 0 ? 'down' : 'flat';

// ---------- bias (saved on this device; ready to sync with an account later) ----------
export const getBias = () => { const b = store.get('bias', ''); return b && b !== 'all' && member(b) ? b : ''; };
export function setBias(id) { store.set('bias', id || 'all'); document.dispatchEvent(new CustomEvent('bias-change', { detail: id })); }
export const biasChosen = () => store.get('bias', '') !== '';
export const heart = id => id && id === getBias() ? '<span class="heart" title="Your bias" aria-label="Your bias">♥</span>' : '';
export const biasFirst = (list, get = x => x.members || []) => { const b = getBias(); if (!b) return list; return [...list].sort((x, y) => get(y).includes(b) - get(x).includes(b)); };

// ---------- notices & alerts ----------
// Admin notices (scheduled with "date", hidden after "expires") + alerts generated from votes, events and goals.
export function noticeItems() {
  const now = Date.now();
  return (D.notices.notices || []).filter(n => n.published !== false && (!n.date || new Date(n.date) <= now) && (!n.expires || new Date(n.expires) > now))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.date || '').localeCompare(String(a.date || '')));
}
export function alertItems() {
  const now = Date.now(), H = 36e5, out = noticeItems().filter(n => n.kind === 'alert').map(n => ({ ...n, source: 'admin' }));
  (D.votes.votes || []).forEach(v => {
    const o = v.opens ? new Date(v.opens) : null, c = v.closes ? new Date(v.closes) : null;
    if (c && c > now && c - now < 24 * H) out.push({ id: `vote-end-${v.id}-${v.closes}`, kind: 'alert', title: `Vote closing soon: ${v.show}`, body: `${v.title || ''} — ends in ${countdownText(v.closes)}`, link: '#voting', link_label: 'Vote now', date: new Date(c - 24 * H).toISOString(), source: 'auto', urgent: true });
    if (o && o <= now && now - o < 24 * H && (!c || c > now)) out.push({ id: `vote-open-${v.id}-${v.opens}`, kind: 'alert', title: `Vote now open: ${v.show}`, body: v.title || '', link: '#voting', link_label: 'Vote now', date: o.toISOString(), source: 'auto' });
  });
  (D.events.events || []).filter(e => e.important && e.start && !/^\d{4}-\d{2}-\d{2}$/.test(e.start)).forEach(e => {
    const s = new Date(e.start); if (s > now && s - now < 24 * H) out.push({ id: `ev-${e.id}`, kind: 'alert', title: `Starting soon: ${e.title}`, body: `In ${countdownText(e.start)}`, link: '#calendar', link_label: 'Calendar', date: new Date(s - 24 * H).toISOString(), source: 'auto' });
  });
  (D.goals.goals || []).filter(g => g.priority && g.status !== 'archived' && g.deadline && new Date(g.deadline) > now && new Date(g.deadline) - now < 72 * H)
    .forEach(g => out.push({ id: `goal-${g.id}`, kind: 'alert', title: `Streaming priority: ${g.song}`, body: `Goal deadline in ${countdownText(g.deadline)}`, link: '#goals', link_label: 'See goal', date: new Date(new Date(g.deadline) - 72 * H).toISOString(), source: 'auto' }));
  return out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
export const generalNotices = () => noticeItems().filter(n => n.kind !== 'alert');
export const unread = (items, key) => { const seen = new Set(store.get(key, [])); return items.filter(i => !seen.has(i.id)).length; };
export const markRead = (items, key) => store.set(key, [...new Set([...store.get(key, []), ...items.map(i => i.id)])].slice(-300));
