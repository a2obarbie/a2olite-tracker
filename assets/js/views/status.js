import { D, esc, safeUrl, num, short, todayKey, signed, pct, pctText, trendClass, fmtKey, ago, KST, fmtDate } from '../core.js';
import { subnav, head, emptyBox, sectionHead } from './hub.js';
import { goalCard, activeGoals } from './streaming.js';

// ---------- series ----------
// Spotify totals are typed in admin (with source); YouTube MV views are collected automatically every day.
export function ytIdFor(song) {
  if (song.youtube_id) return song.youtube_id;
  const t = song.title.toLowerCase();
  const v = D.allVideos.find(x => x.category === 'mv' && x.title.toLowerCase().includes(t));
  return v?.id || '';
}
export const spotifyTrackId = song => (String(song.spotify_url || '').match(/track\/([A-Za-z0-9]{22})/) || [])[1] || (song.id || '').replace(/^sp-/, '');
// Songs listed in Status: those from the admin space, plus any A2O LITE track found automatically on kworb.
export function statusSongs() {
  const songs = [...(D.stats.songs || [])], linked = new Set(songs.map(spotifyTrackId));
  Object.entries(D.spotify_history.tracks || {}).forEach(([id, t]) => { if (!linked.has(id) && !t.feature) songs.push({ id: 'sp-' + id, title: t.title, spotify_url: 'https://open.spotify.com/track/' + id, auto: true }); });
  return songs;
}
export function series(song, platform) {
  let pts = [];
  if (platform === 'spotify') {
    // automatic points (kworb.net, daily) + points typed in the admin space; a typed point wins on the same day
    const tid = spotifyTrackId(song), auto = (D.spotify_history.tracks || {})[tid]?.points || [], by = new Map();
    auto.forEach(p => by.set(p.d, { d: p.d, v: +p.total, kd: p.daily ?? null, src: 'kworb.net' }));
    (song.spotify || []).filter(p => p.date && p.total !== '' && p.total != null).forEach(p => by.set(String(p.date).slice(0, 10), { d: String(p.date).slice(0, 10), v: +p.total, src: p.source }));
    pts = [...by.values()];
  }
  else { const id = ytIdFor(song); pts = (D.youtube_history[id]?.points || []).map(p => ({ d: p.d, v: +p.v })); }
  pts = pts.filter(p => !isNaN(p.v)).sort((a, b) => a.d.localeCompare(b.d));
  const out = pts.map((p, i) => ({ ...p, daily: p.kd != null ? p.kd : i && dayGap(pts[i - 1].d, p.d) === 1 ? p.v - pts[i - 1].v : null }));
  // YouTube: today (KST) isn't over yet, so its daily figure would look like a drop — keep its total, not its daily
  if (platform !== 'spotify' && out.length && out.at(-1).d === todayKey(KST)) out.at(-1).daily = null;
  return out;
}
const dayGap = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);
export function summary(pts) {
  const last = pts[pts.length - 1]; if (!last) return null;
  const withD = pts.filter(p => p.daily != null), ld = withD.at(-1), pd = withD.at(-2);
  const daily = ld?.daily ?? null, prevDaily = pd && ld && dayGap(pd.d, ld.d) === 1 ? pd.daily : null;
  return { total: last.v, date: last.d, daily, dDaily: daily != null && prevDaily != null ? daily - prevDaily : null, pDaily: daily != null && prevDaily ? pct(daily, prevDaily) : null };
}
const cell = s => !s ? '<td class="n mute">—</td><td class="n mute">—</td>'
  : `<td class="n"><b>${num(s.total)}</b><span class="tiny mute" style="display:block">${fmtKey(s.date, { day: 'numeric', month: 'short' })}</span></td>
     <td class="n">${s.daily != null ? `<b class="up">+${num(s.daily)}</b>` : '<span class="mute">—</span>'}${s.dDaily != null ? `<span class="delta ${trendClass(s.dDaily)}">${signed(s.dDaily)} ${pctText(s.pDaily)}</span>` : ''}</td>`;

// ---------- chart (SVG, interactive) ----------
function drawChart(box, pts, mode, color) {
  const W = box.clientWidth || 600, H = 280, P = { l: 56, r: 12, t: 14, b: 28 };
  const vals = pts.map(p => mode === 'daily' ? p.daily : p.v);
  const okVals = vals.filter(v => v != null);
  if (pts.length < 2 || !okVals.length) { box.innerHTML = emptyBox('Not enough data yet', 'The chart needs at least two days of figures for this song.'); return; }
  const hi = Math.max(...okVals), lo = Math.min(...okVals), pad = (hi - lo || hi || 1) * .12;
  const max = hi + pad, min = Math.max(0, lo - pad);
  const x = i => P.l + (pts.length === 1 ? 0 : i * (W - P.l - P.r) / (pts.length - 1));
  const y = v => P.t + (H - P.t - P.b) * (1 - (v - min) / ((max - min) || 1));
  const ticks = [0, .25, .5, .75, 1].map(f => min + (max - min) * f);
  const grid = ticks.map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" stroke="#20262d" stroke-dasharray="2 4"/><text x="${P.l - 8}" y="${y(t) + 4}" text-anchor="end" font-size="11" fill="#8d978f">${short(Math.round(t))}</text>`).join('');
  // connected dots: smooth line through each day, soft glow area underneath; a missing day breaks the line
  const segs = []; let cur = [];
  vals.forEach((v, i) => { if (v == null) { if (cur.length) segs.push(cur); cur = []; } else cur.push([x(i), y(v)]); }); if (cur.length) segs.push(cur);
  const curve = sg => sg.map(([px, py], i) => { if (!i) return `M${px},${py}`; const [qx, qy] = sg[i - 1], mx = (qx + px) / 2; return `C${mx},${qy} ${mx},${py} ${px},${py}`; }).join('');
  const gid = 'g' + Math.random().toString(36).slice(2, 7), r = pts.length > 90 ? 1.8 : pts.length > 45 ? 2.6 : 3.6;
  const body = `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${segs.map(sg => sg.length > 1 ? `<path d="${curve(sg)} L${sg.at(-1)[0]},${y(min)} L${sg[0][0]},${y(min)}Z" fill="url(#${gid})"/>` : '').join('')}
    ${segs.map(sg => `<path d="${curve(sg)}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" style="filter:drop-shadow(0 0 4px ${color}88)"/>`).join('')}
    ${segs.flat().map(([px, py]) => `<circle cx="${px}" cy="${py}" r="${r}" fill="#0b0d0b" stroke="${color}" stroke-width="2"/>`).join('')}`;
  const labels = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].filter((v, i, a) => a.indexOf(v) === i)
    .map(i => `<text x="${x(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}" font-size="11" fill="#8d978f">${fmtKey(pts[i].d, { day: 'numeric', month: 'short' })}</text>`).join('');
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Chart">${grid}${body}${labels}<line id="cx" y1="${P.t}" y2="${H - P.b}" stroke="#f2f6f1" stroke-dasharray="3 3" opacity="0"/><circle id="cdot" r="6" fill="${color}" stroke="#0b0d0b" stroke-width="2" opacity="0"/></svg><div class="chart-tip" hidden></div>`;
  const svg = box.querySelector('svg'), tip = box.querySelector('.chart-tip'), cx = svg.querySelector('#cx'), dot = svg.querySelector('#cdot');
  const move = e => {
    const r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) * W / r.width;
    const i = Math.max(0, Math.min(pts.length - 1, Math.round((mx - P.l) / ((W - P.l - P.r) / Math.max(1, pts.length - 1)))));
    const p = pts[i], v = mode === 'daily' ? p.daily : p.v;
    cx.setAttribute('x1', x(i)); cx.setAttribute('x2', x(i)); cx.setAttribute('opacity', .4);
    if (v != null) { dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(v)); dot.setAttribute('opacity', 1); }
    tip.hidden = false; tip.style.left = `${x(i) / W * 100}%`; tip.style.top = `${(v != null ? y(v) : P.t) / H * 280}px`;
    tip.innerHTML = `<b>${fmtKey(p.d, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</b><br>Total: ${num(p.v)}${p.daily != null ? `<br>Daily: <span class="up">+${num(p.daily)}</span>` : ''}`;
  };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move);
  svg.addEventListener('pointerleave', () => { tip.hidden = true; cx.setAttribute('opacity', 0); dot.setAttribute('opacity', 0); });
}

export function page() {
  const songs = statusSongs();
  const rows = songs.map(s => ({ s, sp: summary(series(s, 'spotify')), yt: summary(series(s, 'youtube')) }));
  const sum = (k, f) => rows.reduce((a, r) => a + (r[k]?.[f] ?? 0), 0);
  const anySp = rows.some(r => r.sp), anyYt = rows.some(r => r.yt);
  const spDate = rows.map(r => r.sp?.date).filter(Boolean).sort().pop(), ytDate = rows.map(r => r.yt?.date).filter(Boolean).sort().pop();
  const spSources = [...new Set([...songs.flatMap(s => (s.spotify || []).map(p => p.source)), D.spotify_history.source].filter(Boolean))];
  const kpi = (label, val, sub, cls = '') => `<div class="card kpi"><span>${label}</span><b class="${cls}">${val}</b><small class="mute">${sub}</small></div>`;
  return {
    title: 'Status',
    html: `${subnav('status')}${head('Support', 'Status', 'How A2O LITE’s songs perform on Spotify and YouTube, day by day. Every figure shows its source and date.')}
      <div class="kpis">
        ${kpi('Spotify daily plays (all songs)', anySp ? '+' + short(sum('sp', 'daily')) : '—', anySp ? `as of ${fmtKey(spDate, { day: 'numeric', month: 'short' })}` : 'No data yet', anySp ? 'up' : '')}
        ${kpi('Spotify total streams', anySp ? short(sum('sp', 'total')) : '—', anySp ? 'all tracked songs' : 'Entered in the admin space')}
        ${kpi('YouTube MV views (24h)', anyYt ? '+' + short(sum('yt', 'daily')) : '—', anyYt ? `as of ${fmtKey(ytDate, { day: 'numeric', month: 'short' })}` : 'Collected automatically', anyYt ? 'up' : '')}
        ${kpi('YouTube MV views (total)', anyYt ? short(sum('yt', 'total')) : '—', anyYt ? 'all tracked MVs' : 'Starts after the first update')}
      </div>
      <section class="section">${sectionHead('Songs', '', '', 'Tap a song to see its chart. Daily = gain since the day before; ▲▼ compares with the previous day.')}
        ${songs.length ? `<div class="table-wrap"><table class="data"><thead><tr><th>Song</th><th class="n">Spotify total</th><th class="n">Spotify daily</th><th class="n">YouTube MV views</th><th class="n">YouTube daily</th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr data-song="${i}" class="${i === 0 ? 'sel' : ''}"><td><b>${esc(r.s.title)}</b><div class="tiny mute">${r.s.release_date ? 'Released ' + fmtKey(r.s.release_date, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</div></td>${cell(r.sp)}${cell(r.yt)}</tr>`).join('')}</tbody></table></div>`
          : emptyBox('No songs tracked yet', 'Add songs in the admin space (Status statistics).')}
      </section>
      ${songs.length ? `<section class="section card"><div class="spread" style="flex-wrap:wrap"><h2 id="chartTitle">${esc(songs[0].title)}</h2>
          <div class="row"><div class="seg" id="cplat"><button data-p="spotify" aria-pressed="true">Spotify</button><button data-p="youtube" aria-pressed="false">YouTube</button></div>
          <div class="seg" id="cmode"><button data-m="daily" aria-pressed="true">Daily</button><button data-m="total" aria-pressed="false">Total</button></div>
          <div class="seg" id="cper"><button data-r="1">24h</button><button data-r="7">7 days</button><button data-r="30" aria-pressed="true">30 days</button><button data-r="0">Since release</button></div></div></div>
        <div id="chartInfo" class="row small mute" style="margin-top:8px"></div><div class="chart-box" id="chart"></div></section>` : ''}
      <section class="section">${sectionHead('Streaming goals in progress', 'goals', 'All goals')}
        ${activeGoals().length ? `<div class="grid g2">${activeGoals().slice(0, 4).map(goalCard).join('')}</div>` : emptyBox('No active goal', 'Community goals will appear here.')}</section>
      <section class="section card small mute">
        <h3 style="color:var(--ink);margin-bottom:6px">Sources & updates</h3>
        <p><b style="color:var(--ink)">YouTube</b>: official view counts from the YouTube Data API, collected automatically every day${D.meta.updatedAt ? ` (last run ${ago(D.meta.updatedAt)})` : ''}. History starts on the day tracking began.</p>
        <p style="margin-top:6px"><b style="color:var(--ink)">Spotify</b>: Spotify has no public API for play counts, so totals are entered by the admins from the Spotify app or a named source${spSources.length ? ` (${spSources.map(esc).join(', ')})` : ''}.${D.stats.source_note ? ' ' + esc(D.stats.source_note) : ''}</p>
      </section>`,
    mount(root) {
      if (!songs.length) return;
      const S = { song: 0, plat: 'spotify', mode: 'daily', range: 30 };
      const box = root.querySelector('#chart');
      const draw = () => {
        let pts = series(songs[S.song], S.plat);
        if (S.range) pts = pts.slice(-(S.range + 1));
        root.querySelector('#chartTitle').textContent = songs[S.song].title;
        const sm = summary(series(songs[S.song], S.plat));
        root.querySelector('#chartInfo').innerHTML = sm ? `<span>Total <b style="color:var(--ink)">${num(sm.total)}</b></span><span>· Last day <b class="up">${sm.daily != null ? '+' + num(sm.daily) : '—'}</b></span>${sm.dDaily != null ? `<span class="${trendClass(sm.dDaily)}">${signed(sm.dDaily)} ${pctText(sm.pDaily)} vs previous day</span>` : ''}<span>· as of ${fmtKey(sm.date, { day: 'numeric', month: 'short', year: 'numeric' })}</span>` : '';
        drawChart(box, pts, S.mode, S.plat === 'spotify' ? '#39ff14' : '#ff3d6e');
      };
      const seg = (sel, key, attr, conv = v => v) => root.querySelector(sel).addEventListener('click', e => { const b = e.target.closest(`[${attr}]`); if (!b) return; S[key] = conv(b.getAttribute(attr)); root.querySelectorAll(`${sel} button`).forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
      seg('#cplat', 'plat', 'data-p'); seg('#cmode', 'mode', 'data-m'); seg('#cper', 'range', 'data-r', Number);
      root.querySelectorAll('#cper button').forEach(b => b.hasAttribute('aria-pressed') || b.setAttribute('aria-pressed', 'false'));
      root.querySelector('tbody').addEventListener('click', e => { const tr = e.target.closest('[data-song]'); if (!tr) return; S.song = +tr.dataset.song; root.querySelectorAll('tr[data-song]').forEach(x => x.classList.toggle('sel', x === tr)); draw(); });
      const ro = new ResizeObserver(() => draw()); ro.observe(box);
      return () => ro.disconnect();
    },
  };
}
