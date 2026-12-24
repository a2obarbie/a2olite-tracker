import { D, esc, safeUrl, num, short, fmtKey, fmtDate, LOCAL_TZ, store } from '../core.js';
import { subnav, head, tipsFor, tipCard, emptyBox, sectionHead } from './hub.js';

// ---------- goals ----------
const PLAT_NAMES = { youtube: 'YouTube', spotify: 'Spotify', melon: 'Melon', applemusic: 'Apple Music', ytmusic: 'YouTube Music', other: 'Other' };
export function goalCurrent(g) {
  // automatic for YouTube when a video ID is given: latest view count collected by the hourly update
  if (g.platform === 'youtube' && g.youtube_id && D.youtube_history[g.youtube_id]?.points?.length) {
    const p = D.youtube_history[g.youtube_id].points.at(-1); return { value: +p.v, date: p.d, auto: true };
  }
  // automatic for Spotify: latest total from kworb.net (track found by Spotify link, or by song title)
  if (g.platform === 'spotify') {
    const tr = D.spotify_history.tracks || {}, id = (String(g.spotify_url || g.link || '').match(/track\/([A-Za-z0-9]{22})/) || [])[1]
      || Object.keys(tr).find(k => (tr[k].title || '').toLowerCase() === String(g.song || '').toLowerCase());
    const p = tr[id]?.points?.at(-1);
    if (p && (g.metric || 'total') === 'total') return { value: +p.total, date: p.d, auto: true };
    if (p && g.metric === 'daily' && p.daily != null) return { value: +p.daily, date: p.d, auto: true };
  }
  return { value: g.current === '' || g.current == null ? null : +g.current, date: g.current_date || '', auto: false };
}
export const activeGoals = () => (D.goals.goals || []).filter(g => g.status !== 'archived').sort((a, b) => (b.priority ? 1 : 0) - (a.priority ? 1 : 0) || String(a.deadline || '9').localeCompare(String(b.deadline || '9')));
export const priorityGoals = () => activeGoals().filter(g => g.priority);
export function goalCard(g) {
  const c = goalCurrent(g), target = +g.target || 0;
  const p = c.value != null && target ? Math.min(100, c.value / target * 100) : 0, done = c.value != null && target && c.value >= target;
  const unit = g.unit || (g.metric === 'daily' ? 'daily streams' : g.platform === 'youtube' ? 'views' : 'streams');
  return `<article class="card goal ${done ? 'done' : ''}">
    <div class="spread"><div class="row" style="gap:6px">${g.priority ? '<span class="pill" style="color:var(--hot)">★ Priority</span>' : ''}<span class="pill">${esc(PLAT_NAMES[g.platform] || g.platform || '')}</span>${done ? '<span class="pill" style="color:#ffe14d">🎉 Reached</span>' : ''}</div>
      ${g.deadline && !done ? `<span class="small">⏳ <span class="cd" data-cd="${esc(g.deadline)}"></span></span>` : ''}</div>
    <h3 class="task-title" style="margin-top:10px">${esc(g.song)} — ${short(target)} ${esc(unit)}</h3>
    ${g.note ? `<p class="small mute" style="margin-top:4px">${esc(g.note)}</p>` : ''}
    <div class="bar" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><div style="width:${p}%"></div></div>
    <div class="spread small"><b class="cd">${c.value != null ? p.toFixed(1) + '%' : '—'}</b><span class="mute">${c.value != null ? `${c.auto ? 'Auto' : 'Updated'} ${c.date ? fmtKey(String(c.date).slice(0, 10), { day: 'numeric', month: 'short' }) : ''}` : 'Current value to add'}</span></div>
    <div class="goal-nums"><div><span>Current</span><b>${num(c.value)}</b></div><div><span>Goal</span><b>${num(target)}</b></div><div><span>Remaining</span><b>${c.value != null ? num(Math.max(0, target - c.value)) : '—'}</b></div></div>
    ${g.deadline ? `<p class="tiny mute" style="margin-top:10px">Deadline: ${fmtDate(new Date(g.deadline), LOCAL_TZ, { day: 'numeric', month: 'long', year: 'numeric' })}</p>` : ''}
    ${safeUrl(g.link) ? `<div class="btn-row"><a class="btn sm" href="${esc(g.link)}" target="_blank" rel="noopener">${esc(g.button_label || (g.platform === 'youtube' ? 'Watch MV' : 'Stream now'))} ↗</a></div>` : ''}
  </article>`;
}
export function goalsPage() {
  const act = activeGoals(), arch = (D.goals.goals || []).filter(g => g.status === 'archived');
  return {
    title: 'Streaming goals',
    html: `${subnav('goals')}${head('Support', 'Streaming goals', 'Community goals for A2O LITE’s songs and MVs. YouTube progress updates automatically; other platforms are updated by the admins.')}
      ${act.length ? `<div class="grid g2">${act.map(goalCard).join('')}</div>` : emptyBox('No active goal yet', 'New community goals will appear here.')}
      ${arch.length ? `<details class="section"><summary class="mute small" style="cursor:pointer">Archived goals (${arch.length})</summary><div class="grid g2" style="margin-top:12px">${arch.map(goalCard).join('')}</div></details>` : ''}`,
  };
}

// ---------- streaming by platform ----------
const linkRow = (title, url, label) => safeUrl(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(title)}<span>${label} ↗</span></a>` : `<a aria-disabled="true">${esc(title)}<span class="mute">Link to add</span></a>`;
export function page(arg) {
  const plats = D.streaming.platforms || [];
  const pl = D.streaming.playlist || {};
  return {
    title: 'Streaming',
    html: `${subnav('streaming')}${head('Support', 'Streaming', 'Where and what to stream, platform by platform. Pick your platform below.')}
      <section class="card glow" style="margin-bottom:18px"><div class="spread" style="flex-wrap:wrap"><div><p class="kicker">Focus song</p><h2 style="font-size:1.6rem">${esc(D.streaming.focus_song || '—')}</h2></div>
        <div class="row">${plats.slice(0, 3).map(p => safeUrl(p.stream_url) ? `<a class="btn ${p.id === 'youtube' ? 'ghost' : ''}" href="${esc(p.stream_url)}" target="_blank" rel="noopener">${p.id === 'youtube' ? 'Watch MV' : 'Open ' + esc(p.name)} ↗</a>` : '').join('')}</div></div></section>
      <div class="chips" id="plats">${plats.map((p, i) => `<button class="chip" data-p="${esc(p.id)}" aria-pressed="false"><i style="background:${esc(p.color || '#888')}"></i>${esc(p.name)}</button>`).join('')}</div>
      <div id="plat"></div>
      <section class="section grid g2">
        <div class="card"><div class="spread"><h2>${esc(pl.title || 'Daily streaming playlist')}</h2>${(pl.tracks || []).length ? '<button class="btn ghost sm" id="copyList">Copy list</button>' : ''}</div>
          ${pl.note ? `<p class="small mute" style="margin-top:4px">${esc(pl.note)}</p>` : ''}
          ${(pl.tracks || []).length ? `<ol class="tracks" style="margin-top:8px">${pl.tracks.map(t => `<li><span style="flex:1">${esc(t)}</span></li>`).join('')}</ol>` : emptyBox('Playlist to add', '')}</div>
        <div class="card"><h2 style="margin-bottom:10px">Streaming guides</h2><p class="small mute">Step-by-step guides for each platform and the mistakes to avoid.</p>
          <div class="btn-row"><a class="btn" href="#guides-streaming">View streaming guides</a><a class="btn ghost" href="#tips">Streaming tips</a><a class="btn ghost" href="#goals">Goals</a></div></div>
      </section>`,
    mount(root) {
      const sel = plats.find(p => p.id === arg) ? arg : store.get('stream.plat', plats[0]?.id);
      const show = id => {
        const p = plats.find(x => x.id === id) || plats[0]; if (!p) { root.querySelector('#plat').innerHTML = emptyBox('No platform yet', ''); return; }
        store.set('stream.plat', p.id);
        root.querySelectorAll('#plats .chip').forEach(c => c.setAttribute('aria-pressed', String(c.dataset.p === p.id)));
        const goals = (D.goals.goals || []).filter(g => g.status !== 'archived' && (g.platform === p.id || (p.id === 'ytmusic' && g.platform === 'youtube' && false)));
        const tips = [...(p.tips || []).map(t => ({ title: t, text: '', icon: '✔️' })), ...tipsFor(p.id)];
        const guide = p.guide ? (String(p.guide).startsWith('http') ? safeUrl(p.guide) : `#guide-${p.guide}`) : '#guides-streaming';
        root.querySelector('#plat').innerHTML = `<section class="card" style="margin-top:6px">
          <div class="spread" style="flex-wrap:wrap"><div class="plat-head"><span class="plat-ic" style="background:${esc(p.color || '#333')}">${esc(p.name.slice(0, 2).toUpperCase())}</span><div><h2>${esc(p.name)}</h2><p class="small mute">Songs, playlists and MVs to play</p></div></div>
            <div class="row">${safeUrl(p.stream_url) ? `<a class="btn" href="${esc(p.stream_url)}" target="_blank" rel="noopener">Stream now ↗</a>` : ''}<a class="btn ghost" href="${esc(guide)}">View streaming guide</a></div></div>
          <div class="grid g3" style="margin-top:18px">
            <div><h3 style="margin-bottom:6px">Priority songs</h3><div class="link-list">${(p.songs || []).length ? p.songs.map(s => linkRow(s.title, s.url, 'Stream now')).join('') : '<p class="small mute">To be added</p>'}</div></div>
            <div><h3 style="margin-bottom:6px">Recommended playlists</h3><div class="link-list">${(p.playlists || []).length ? p.playlists.map(s => linkRow(s.name, s.url, 'Open playlist')).join('') : '<p class="small mute">To be added</p>'}</div></div>
            <div><h3 style="margin-bottom:6px">Music videos</h3><div class="link-list">${(p.mvs || []).length ? p.mvs.map(s => linkRow(s.title, s.url, 'Watch MV')).join('') : '<p class="small mute">—</p>'}</div></div>
          </div></section>
          ${goals.length ? `<section class="section">${sectionHead(`${esc(p.name)} goals`, 'goals', 'All goals')}<div class="grid g2">${goals.map(goalCard).join('')}</div></section>` : ''}
          ${tips.length ? `<section class="section">${sectionHead(`${esc(p.name)} tips`, 'tips', 'All tips')}<div class="grid g3">${tips.map(tipCard).join('')}</div></section>` : ''}`;
      };
      root.querySelector('#plats').onclick = e => { const b = e.target.closest('[data-p]'); if (b) show(b.dataset.p); };
      const copy = root.querySelector('#copyList');
      if (copy) copy.onclick = async () => { try { await navigator.clipboard.writeText((pl.tracks || []).map((t, i) => `${i + 1}. ${t}`).join('\n')); copy.textContent = 'Copied ✓'; } catch { copy.textContent = 'Copy not allowed'; } setTimeout(() => copy.textContent = 'Copy list', 2000); };
      show(sel);
    },
  };
}
