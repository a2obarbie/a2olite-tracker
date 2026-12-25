import { D, esc, safeUrl, asset, photo, num, fmtKey, KST, todayKey } from '../core.js';
import { subnav, head, emptyBox } from './hub.js';

const PLAT = { spotify: 'Spotify', applemusic: 'Apple Music', youtube: 'YouTube', ytmusic: 'YouTube Music', melon: 'Melon', genie: 'Genie', bugs: 'Bugs', flo: 'FLO', other: 'Listen' };
function albumBlock(a, open) {
  const upcoming = a.status === 'upcoming' || (a.release_date && a.release_date > todayKey(KST));
  const latestSales = (a.sales || []).filter(s => s.value !== '' && s.value != null).sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')))[0];
  const goal = +a.sales_goal || 0, gp = latestSales && goal ? Math.min(100, +latestSales.value / goal * 100) : 0;
  const preorderOpen = a.preorder_until && new Date(a.preorder_until) > Date.now();
  const guide = String(a.guide || '').startsWith('http') ? safeUrl(a.guide) : '';
  return `<details class="card al-item" id="al-${esc(a.id)}" ${open ? 'open' : ''}><summary class="al-sum">
      <span class="al-thumb">${photo(a.cover, a.title, { letter: a.title[0], note: '' })}</span>
      <span class="al-meta"><b>${esc(a.title)}</b><span class="tiny mute">${esc(a.type || 'Release')} · ${a.release_date ? fmtKey(a.release_date, { day: 'numeric', month: 'short', year: 'numeric' }) : 'TBA'}</span></span>
      <span class="status-pill ${upcoming ? 'st-upcoming' : 'st-open'}">${upcoming ? 'Upcoming' : 'Released'}</span><span class="al-chev" aria-hidden="true">▾</span></summary><div class="album">
    <div><div class="album-cover">${photo(a.cover, a.title, { letter: a.title[0], note: 'Official cover to add' })}</div>
      ${(a.versions || []).length ? `<h3 style="margin:16px 0 8px">Versions</h3><div class="pcards" style="grid-template-columns:repeat(auto-fill,minmax(90px,1fr))">${a.versions.map(v => `<div><div class="pcard" style="aspect-ratio:1">${photo(v.image, v.name, { note: '' })}</div><p class="tiny" style="margin-top:4px;font-weight:700">${esc(v.name)}</p>${v.note ? `<p class="tiny mute">${esc(v.note)}</p>` : ''}</div>`).join('')}</div>` : ''}</div>
    <div>
      <div class="row" style="gap:6px"><span class="pill">${esc(a.type || 'Release')}</span><span class="status-pill ${upcoming ? 'st-upcoming' : 'st-open'}">${upcoming ? 'Upcoming' : 'Released'}</span>${preorderOpen ? '<span class="status-pill st-upcoming">Pre-order open</span>' : ''}</div>
      <p class="mute" style="margin-top:8px">${a.release_date ? fmtKey(a.release_date, { day: 'numeric', month: 'long', year: 'numeric' }) : 'Release date to be announced'}${a.release_time ? ' · ' + esc(a.release_time) : ''}</p>
      ${upcoming && a.release_date ? `<p style="margin-top:8px">Release in <span class="cd" data-cd="${esc(a.release_date)}T18:00:00+09:00"></span></p>` : ''}
      ${a.description ? `<p style="margin-top:12px;color:var(--ink2)">${esc(a.description)}</p>` : ''}
      ${a.comeback_info ? `<div class="card" style="margin-top:12px;border-color:#39ff1455"><b>Comeback info</b><p class="small" style="margin-top:4px;white-space:pre-line">${esc(a.comeback_info)}</p></div>` : ''}
      <div class="grid g2" style="margin-top:18px">
        <div><h3 style="margin-bottom:6px">Tracklist</h3>${(a.tracklist || []).length ? `<ol class="tracks">${a.tracklist.map(t => `<li><span style="flex:1">${esc(t.title)}</span>${t.title_track ? '<span class="pill" style="color:var(--neon)">Title</span>' : ''}</li>`).join('')}</ol>` : '<span class="todo-flag">To be added</span>'}</div>
        <div><h3 style="margin-bottom:6px">Listen</h3><div class="link-list">${(a.listen_links || []).filter(l => safeUrl(l.url)).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(PLAT[l.platform] || l.platform)}<span>Stream now ↗</span></a>`).join('') || '<p class="small mute">Links to add</p>'}</div></div>
      </div>
      <h3 style="margin:18px 0 6px">Buy the album</h3>
      ${(a.buy_links || []).filter(l => safeUrl(l.url)).length ? `<div class="link-list">${a.buy_links.filter(l => safeUrl(l.url)).map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener"><span style="color:var(--ink)">${esc(l.store)}${l.preorder ? ' <span class="pill" style="color:#ffe14d">Pre-order</span>' : ''}${l.note ? `<span class="tiny mute" style="display:block;font-weight:500">${esc(l.note)}</span>` : ''}</span><span>Buy ↗</span></a>`).join('')}</div>`
        : '<p class="small mute">Official stores to add. Only buy from stores that report to the charts.</p>'}
      ${preorderOpen ? `<p class="small" style="margin-top:8px">Pre-orders close in <span class="cd" data-cd="${esc(a.preorder_until)}"></span></p>` : ''}
      ${(a.sales || []).length || goal ? `<h3 style="margin:18px 0 6px">Sales</h3>
        ${latestSales ? `<p><b style="font-family:var(--f-display);font-size:1.5rem">${num(latestSales.value)}</b> <span class="small mute">${esc(latestSales.label || 'copies')} · ${esc(latestSales.source || '')}${latestSales.date ? ' · ' + fmtKey(String(latestSales.date).slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</span></p>` : ''}
        ${goal ? `<div class="goal"><div class="bar"><div style="width:${gp}%"></div></div><p class="small mute">Goal: ${num(goal)} · ${gp.toFixed(1)}%</p></div>` : ''}` : ''}
      ${guide ? `<div class="btn-row"><a class="btn ghost" href="${esc(guide)}" target="_blank" rel="noopener">Album buying guide ↗</a></div>` : ''}
    </div></div></details>`;
}
export function page(arg) {
  const albums = [...(D.albums.albums || [])].sort((a, b) => String(b.release_date || '9').localeCompare(String(a.release_date || '9')));
  return {
    title: 'Album',
    html: `${subnav('album')}${head('Support', 'Albums & singles', 'Tap a release for its tracklist, where to listen and where to buy.')}
      ${albums.length ? `<div class="al-list">${albums.map(a => albumBlock(a, arg === a.id)).join('')}</div>` : emptyBox('No release yet', '')}`,
    mount(root) { if (arg) setTimeout(() => root.querySelector(`#al-${CSS.escape(arg)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); },
  };
}
