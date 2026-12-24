// Hourly data update (run by GitHub Actions — see .github/workflows/update.yml).
// - YouTube: official channel uploads, A2O LITE videos from agency / music show / media channels,
//   fancams per member, and details for videos added by link in the admin space.
// - RSS feeds listed in data/site.json (optional).
// - calendar.ics for calendar subscriptions.
// Each part fails on its own: if a source breaks, the previous data for that part is kept.
import fs from 'node:fs/promises';
import { XMLParser } from 'fast-xml-parser';

const KEY = process.env.YT_API_KEY;
const read = async (f, fb) => { try { return JSON.parse(await fs.readFile(f, 'utf8')); } catch { return fb; } };
const write = (f, d) => fs.writeFile(f, JSON.stringify(d, null, 1) + '\n');
const log = (...a) => console.log('[update]', ...a);
const hour = new Date().getUTCHours();

const site = await read('data/site.json', {});
const members = (await read('data/members.json', { members: [] })).members;
const manual = (await read('data/videos_manual.json', { videos: [] })).videos;
const prev = await read('data/videos.json', { videos: [] });

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const groupRe = new RegExp((site.group?.search_terms || ['A2O LITE']).map(escRe).join('|'), 'i');
const memberRes = members.map(m => ({ id: m.id, re: new RegExp(`(^|[^\\p{L}])(${(m.search_names?.length ? m.search_names : [m.stage_name]).map(escRe).join('|')})(?=$|[^\\p{L}])`, 'iu') }));
const decode = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const isoDur = s => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(s || '') || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };
const ytId = u => (String(u || '').match(/(?:youtu\.be\/|v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || [])[1] || '';

async function yt(path, params) {
  const u = new URL('https://www.googleapis.com/youtube/v3/' + path);
  Object.entries({ ...params, key: KEY }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u);
  if (!r.ok) throw new Error(`YouTube ${path} ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}
async function details(ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 50) {
    const r = await yt('videos', { part: 'snippet,statistics,contentDetails', id: ids.slice(i, i + 50).join(',') });
    r.items.forEach(v => out[v.id] = v);
  }
  return out;
}

// Category from title + channel type. Admin can override any video from the "Add videos" list.
function classify(title, seconds, chType, memberIds) {
  const t = title.toLowerCase();
  if (/fancam|직캠|facecam|페이스캠|focus ?cam|full ?cam|풀캠|앵콜캠|encore ?cam|\bcam\b/.test(t)) return memberIds.length === 1 && !/full ?cam|풀캠|group|단체/.test(t) ? 'fancam' : 'groupcam';
  if (/#shorts/.test(t) || (seconds && seconds <= 60)) return 'shorts';
  if (/dance practice|안무 ?연습|practice/.test(t)) return 'practice';
  if (/\bm\/?v\b|music video|official video|뮤직비디오/.test(t)) return 'mv';
  if (/interview|인터뷰/.test(t)) return 'interview';
  if (/behind|비하인드|making|메이킹|vlog|log\b|recording/.test(t)) return 'behind';
  if (chType === 'musicshow' || /m ?countdown|music bank|inkigayo|show champion|music core|the show|엠카|뮤직뱅크|인기가요|음악중심|쇼챔/.test(t)) return 'musicshow';
  if (/performance|stage|live|choreography|무대|special clip/.test(t)) return 'performance';
  if (/reality|variety|game|challenge|ep\.?\s?\d|episode|예능|reaction/.test(t)) return 'entertainment';
  return 'other';
}
const membersIn = title => memberRes.filter(m => m.re.test(title)).map(m => m.id);
function toVideo(v, chType, extra = {}) {
  const title = decode(v.snippet.title), sec = isoDur(v.contentDetails?.duration), mem = extra.members || membersIn(title);
  return { id: v.id, title, published: v.snippet.publishedAt, channel: v.snippet.channelTitle, channel_id: v.snippet.channelId || '', channel_type: chType,
    thumb: v.snippet.thumbnails?.high?.url || v.snippet.thumbnails?.medium?.url || '', seconds: sec,
    views: +v.statistics?.viewCount || 0, members: mem, category: extra.category || classify(title, sec, chType, mem) };
}

async function channelVideoIds(ch, pages) {
  const p = ch.channel_id ? { id: ch.channel_id } : { forHandle: ch.handle };
  const r = await yt('channels', { part: 'contentDetails,snippet', ...p });
  if (!r.items?.length) throw new Error(`Channel not found: ${ch.label} (${ch.handle || ch.channel_id})`);
  const ids = []; let pageToken = '';
  for (let i = 0; i < pages; i++) {
    const pl = await yt('playlistItems', { part: 'contentDetails', playlistId: r.items[0].contentDetails.relatedPlaylists.uploads, maxResults: 50, ...(pageToken && { pageToken }) });
    pl.items.forEach(x => ids.push(x.contentDetails.videoId));
    if (!(pageToken = pl.nextPageToken)) break;
  }
  return { ids, channelId: r.items[0].id };
}

async function updateVideos() {
  if (!KEY) { log('No YT_API_KEY secret: YouTube skipped.'); return prev.videos; }
  // Fancam mode (Site settings > YouTube auto-import): "channels" (default) = only the channels listed in admin,
  // "all" = search all of YouTube, "off" = no fancam search.
  const mode = site.youtube?.fancam_search || 'channels';
  const listed = (site.youtube?.channels || []).filter(c => c.handle || c.channel_id);
  const allowed = new Set(), manualIds = new Set(manual.map(m => ytId(m.url)).filter(Boolean));
  listed.forEach(c => c.channel_id && allowed.add(c.channel_id));
  const map = new Map();
  for (const ch of listed) {
    try {
      const official = ch.type === 'official';
      const { ids, channelId } = await channelVideoIds(ch, official ? 6 : 1); // official: up to 300 videos, others: latest 50
      allowed.add(channelId); ch._id = channelId;
      const det = await details(ids);
      let n = 0;
      Object.values(det).forEach(v => { if (official || groupRe.test(v.snippet.title)) { map.set(v.id, toVideo(v, ch.type)); n++; } });
      log(`${ch.label}: ${n} videos kept`);
    } catch (e) { log('Channel failed:', e.message); }
  }
  // keep previous videos only if they come from a listed channel (or were added by hand); old results from a YouTube-wide search are removed
  prev.videos.forEach(v => { if (map.has(v.id)) return;
    if (manualIds.has(v.id) || mode === 'all' || (v.channel_type !== 'search' && (!v.channel_id || allowed.has(v.channel_id)))) map.set(v.id, v); });
  // fancams (search costs 100 units per call: only every N hours)
  if (mode !== 'off' && hour % (site.youtube?.fancam_every_hours || 6) === 0) {
    const since = new Date(Date.now() - (site.youtube?.fancam_days || 30) * 864e5).toISOString();
    const term = site.group?.search_terms?.[0] || 'A2O LITE';
    const found = new Map();
    // "channels": search each listed channel (not only its latest 50 uploads) for the group name, so older stages and fancams are found too
    const scopes = mode === 'all' ? [null] : listed.filter(c => c._id && c.type !== 'official').map(c => c._id);
    const typeOf = Object.fromEntries(listed.map(c => [c._id, c.type]));
    for (const scope of scopes) {
      try {
        const r = await yt('search', { part: 'snippet', type: 'video', order: 'date', maxResults: 50, publishedAfter: since, q: scope ? term : `${term} fancam`, ...(scope && { channelId: scope }) });
        r.items.filter(i => groupRe.test(decode(i.snippet.title))).forEach(i => found.set(i.id.videoId, membersIn(decode(i.snippet.title))));
      } catch (e) { log('Fancam search failed', scope || 'all', e.message); }
    }
    const det = await details([...found.keys()]);
    Object.values(det).forEach(v => {
      if (mode !== 'all' && !allowed.has(v.snippet.channelId)) return;
      const mem = found.get(v.id) || [];
      const vid = toVideo(v, mode === 'all' ? 'search' : typeOf[v.snippet.channelId] || 'media', mode === 'all' ? { members: mem } : {});
      if (mode === 'all' && !['fancam', 'groupcam'].includes(vid.category)) return;
      map.set(v.id, vid);
    });
    log(`Channel search (${mode}):`, found.size, 'results');
  }
  // videos added by link in the admin space: fill title / channel / date / thumbnail
  const missing = manual.map(m => ytId(m.url)).filter(id => id && !map.has(id));
  if (missing.length) { const det = await details(missing); Object.values(det).forEach(v => map.set(v.id, toVideo(v, 'manual'))); log('Manual videos filled:', Object.keys(det).length); }
  return [...map.values()].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 1500);
}

async function updateFeed() {
  const feeds = (site.feeds || []).filter(f => f.url);
  const old = await read('data/feed.json', { items: [] });
  if (!feeds.length) return old;
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@' });
  const items = [];
  for (const f of feeds) {
    try {
      const doc = parser.parse(await (await fetch(f.url, { headers: { 'user-agent': 'LITE-Tracker/1.0' } })).text());
      [].concat(doc.rss?.channel?.item || doc.feed?.entry || []).slice(0, 30).forEach(it => {
        const link = typeof it.link === 'string' ? it.link : it.link?.['@href'] || [].concat(it.link || [])[0]?.['@href'] || '';
        const img = it.enclosure?.['@url'] || it['media:content']?.['@url'] || it['media:thumbnail']?.['@url'] || (String(it.description || '').match(/<img[^>]+src="([^"]+)"/) || [])[1] || '';
        const title = decode(String(it.title?.['#text'] ?? it.title ?? '').replace(/<[^>]+>/g, '')).slice(0, 500);
        if (link) items.push({ platform: f.platform || '', link, title, image: img, date: new Date(it.pubDate || it.published || it.updated || Date.now()).toISOString() });
      });
    } catch (e) { log('Feed failed', f.url, e.message); }
  }
  const seen = new Set(), all = [...items, ...old.items].filter(i => !seen.has(i.link) && seen.add(i.link));
  return { items: all.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 300) };
}

async function writeCalendar() {
  const { events = [] } = await read('data/events.json', {});
  const z = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const e = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LITE Tracker//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:A2O LITE', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H'];
  const allDay = (id, title, day, endDay = day) => { const nx = new Date(endDay + 'T00:00:00Z'); nx.setUTCDate(nx.getUTCDate() + 1);
    L.push('BEGIN:VEVENT', `UID:${id}@lite-tracker`, `DTSTAMP:${z(Date.now())}`, `DTSTART;VALUE=DATE:${day.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${nx.toISOString().slice(0, 10).replace(/-/g, '')}`, `SUMMARY:${e(title)}`, 'END:VEVENT'); };
  const fx = t => String(t || '').trim().replace(/T(\d)(?=:)/, 'T0$1'), seen = new Map();
  events.forEach(ev0 => { try {
    if (!ev0.start) return;
    const n = (seen.get(ev0.id) || 0) + 1; seen.set(ev0.id, n);
    const ev = { ...ev0, id: n > 1 ? `${ev0.id}-${n}` : ev0.id, start: fx(ev0.start), end: ev0.end ? fx(ev0.end) : '' };
    if (isNaN(new Date(ev.start))) return log('Calendar: skipped event with an invalid date:', ev0.id);
    if (ev.all_day || /^\d{4}-\d{2}-\d{2}$/.test(ev.start)) return allDay(ev.id, 'A2O LITE · ' + ev.title, ev.start.slice(0, 10), (ev.end || ev.start).slice(0, 10));
    const end = ev.end && !isNaN(new Date(ev.end)) ? new Date(ev.end) : new Date(new Date(ev.start).getTime() + 36e5);
    L.push('BEGIN:VEVENT', `UID:${ev.id}@lite-tracker`, `DTSTAMP:${z(Date.now())}`, `DTSTART:${z(ev.start)}`, `DTEND:${z(end)}`, `SUMMARY:${e('A2O LITE · ' + ev.title)}`,
      ...(ev.location ? [`LOCATION:${e(ev.location)}`] : []), ...(ev.description ? [`DESCRIPTION:${e(ev.description)}`] : []), ...(ev.link ? [`URL:${ev.link}`] : []), 'END:VEVENT');
  } catch (err) { log('Calendar: skipped event', ev0.id, err.message); } });
  const y = new Date().getUTCFullYear();
  members.filter(m => /^\d{4}-\d{2}-\d{2}$/.test(m.birthday || '')).forEach(m => { for (const yy of [y, y + 1]) allDay(`bday-${m.id}-${yy}`, `${m.stage_name}'s birthday 🎂`, `${yy}${m.birthday.slice(4)}`); });
  const d = site.group?.debut_date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(d || '')) for (let n = 1; n <= 5; n++) allDay(`anniv-${n}`, `A2O LITE debut anniversary #${n}`, `${+d.slice(0, 4) + n}${d.slice(4)}`);
  L.push('END:VCALENDAR');
  await fs.writeFile('calendar.ics', L.join('\r\n') + '\r\n');
}

// Daily view history for MVs, songs (Status) and YouTube goals — one point per day (KST), overwritten each hour.
async function updateHistory(videos) {
  const hist = await read('data/youtube_history.json', {});
  if (!KEY) return hist;
  const stats = (await read('data/stats.json', { songs: [] })).songs, goals = (await read('data/goals.json', { goals: [] })).goals;
  const ids = new Set(videos.filter(v => v.category === 'mv').map(v => v.id));
  stats.forEach(s => s.youtube_id && ids.add(s.youtube_id)); goals.forEach(g => g.youtube_id && ids.add(g.youtube_id));
  const known = new Map(videos.map(v => [v.id, v]));
  const missing = [...ids].filter(id => !known.has(id));
  if (missing.length) Object.values(await details(missing)).forEach(v => known.set(v.id, { id: v.id, title: decode(v.snippet.title), views: +v.statistics?.viewCount || 0 }));
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  ids.forEach(id => { const v = known.get(id); if (!v || !v.views) return;
    const h = hist[id] ||= { title: v.title, points: [] }; h.title = v.title;
    const last = h.points.at(-1); if (last?.d === day) last.v = v.views; else h.points.push({ d: day, v: v.views });
    if (h.points.length > 1100) h.points.splice(0, h.points.length - 1100); });
  log('View history:', ids.size, 'videos');
  return hist;
}

// Spotify streams from kworb.net (Spotify has no public API for play counts). kworb refreshes once a day,
// so the page is read every 3 hours. Points go to data/spotify_history.json (one per kworb day, per track).
const numOf = t => { const d = String(t).replace(/<[^>]+>/g, '').replace(/[^\d]/g, ''); return d ? +d : null; };
export function parseKworb(html) {
  const up = /Last updated:\s*(\d{4})\/(\d{2})\/(\d{2})/i.exec(html);
  const date = up ? `${up[1]}-${up[2]}-${up[3]}` : null;
  const tracks = [];
  for (const [, row] of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const link = /<a[^>]+href="[^"]*track\/([A-Za-z0-9]{22})[^"]*"[^>]*>([\s\S]*?)<\/a>/i.exec(row); if (!link) continue;
    const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(m => m[1]);
    const nums = cells.filter(c => !/track\//.test(c)).map(numOf);
    if (nums[0] == null) continue;
    const cellWithLink = cells.find(c => /track\//.test(c)) || '';
    tracks.push({ id: link[1], title: decode(link[2].replace(/<[^>]+>/g, '').trim()), feature: /^\s*(<[^>]+>\s*)*\*/.test(cellWithLink), total: nums[0], daily: nums[1] ?? null });
  }
  return { date, tracks };
}
async function updateSpotify() {
  const prev = await read('data/spotify_history.json', { tracks: {} });
  const stats = (await read('data/stats.json', { songs: [] })).songs;
  let url = site.spotify?.kworb_url || '';
  if (!url) url = stats.flatMap(s => (s.spotify || []).map(p => p.source)).find(x => /kworb\.net\/spotify\/artist\//.test(x || '')) || '';
  if (!url) { log('Spotify: no kworb page set'); return prev; }
  if (prev.checked && Date.now() - new Date(prev.checked) < 2.5 * 36e5 && !process.env.FORCE_SPOTIFY) return prev;
  const r = await fetch(url, { headers: { 'user-agent': 'LITE-Tracker fan site (GitHub Actions)' } });
  if (!r.ok) throw new Error('kworb ' + r.status);
  const { date, tracks } = parseKworb(await r.text());
  if (!tracks.length) throw new Error('kworb: no track found on the page');
  const day = date || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
  const out = { source: url, checked: new Date().toISOString(), kworb_date: date, tracks: prev.tracks || {} };
  for (const t of tracks) {
    const h = out.tracks[t.id] ||= { title: t.title, points: [] }; h.title = t.title; h.feature = t.feature;
    const last = h.points.at(-1), pt = { d: day, total: t.total, ...(t.daily != null ? { daily: t.daily } : {}) };
    if (last?.d === day) Object.assign(last, pt); else if (!last || last.d < day) h.points.push(pt);
    if (h.points.length > 1100) h.points.splice(0, h.points.length - 1100);
  }
  log('Spotify (kworb):', tracks.length, 'tracks, data of', day);
  return out;
}

const safe = async (name, fn, fb) => { try { return await fn(); } catch (e) { console.error(`[update] ${name} failed:`, e.message); return fb; } };
const videos = await safe('videos', updateVideos, prev.videos);
const feed = await safe('feed', updateFeed, await read('data/feed.json', { items: [] }));
await safe('calendar', writeCalendar);
const history = await safe('history', () => updateHistory(videos), await read('data/youtube_history.json', {}));
await write('data/youtube_history.json', history);
const spotify = await safe('spotify', updateSpotify, null);
if (spotify) await write('data/spotify_history.json', spotify);
await write('data/videos.json', { videos });
await write('data/feed.json', feed);
await write('data/meta.json', { updatedAt: new Date().toISOString() });
log('Done.');
