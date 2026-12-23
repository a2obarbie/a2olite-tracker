import { D, esc, safeUrl, asset, photo, store, short, fmtTime, fmtDate, LOCAL_TZ, KST, fmtKey, generalNotices, alertItems, markRead, ICON } from '../core.js';
import { subnav, head, tipsFor, tipCard, tipStrip, emptyBox, sectionHead } from './hub.js';
import { activeTasks, isDone, sortTasks, checkRow, bindChecks } from './todo.js';
import { openVotes, voteCard, bindVoteChecks, voteStatus } from './voting.js';
import { activeGoals, priorityGoals, goalCard } from './streaming.js';
import { series, summary } from './status.js';
import { allEvents, evRow, bindEventClicks } from './calendar.js';
import { noticeCard, updateBadges } from '../overlays.js';

// ================================================================= OVERVIEW
export function overviewPage() {
  const tasks = activeTasks(), done = tasks.filter(isDone).length, pc = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const votes = openVotes(), up = (D.votes.votes || []).filter(v => voteStatus(v) === 'upcoming');
  const goals = activeGoals(), pri = priorityGoals();
  const yt = (D.stats.songs || []).map(s => summary(series(s, 'youtube'))).filter(Boolean);
  const ytDaily = yt.reduce((a, s) => a + (s.daily || 0), 0);
  const rel = [...(D.albums.albums || [])].sort((a, b) => String(b.release_date).localeCompare(String(a.release_date)))[0];
  const fanEv = allEvents().filter(e => ['fan', 'concert'].includes(e.cat) && e.start > Date.now());
  const guides = (D.guides.guides || []).filter(g => g.published !== false).length;
  const tile = (href, ic, title, num, text) => `<a class="card hover hub-tile" href="#${href}"><div class="spread"><b>${title}</b><span style="color:var(--neon)">${ic}</span></div><span class="num">${num}</span><span class="small mute">${text}</span></a>`;
  const nextClose = votes.filter(v => v.closes).sort((a, b) => a.closes.localeCompare(b.closes))[0];
  const today = new Intl.DateTimeFormat('en-US', { timeZone: KST, weekday: 'long' }).format(new Date());
  return {
    title: 'Support',
    html: `${subnav('support')}${head('Support A2O LITE', 'Support overview', 'Your coordination centre: today’s tasks, open votes, streaming goals, stats and guides in one place.')}
      <div class="hub-tiles">
        ${tile('todo', ICON.todo, 'To-Do', `${done}/${tasks.length}`, `${pc}% of today’s tasks done`)}
        ${tile('voting', ICON.vote, 'Voting', votes.length, nextClose ? `open · next closes in <span class="cd" data-cd="${esc(nextClose.closes)}"></span>` : up.length ? `${up.length} upcoming` : 'open votes')}
        ${tile('goals', ICON.goal, 'Streaming goals', goals.length, pri.length ? `${pri.length} priority goal${pri.length > 1 ? 's' : ''}` : 'active goals')}
        ${tile('status', ICON.chart, 'Status', yt.length ? '+' + short(ytDaily) : '—', yt.length ? 'MV views in the last day' : 'stats appear after the first update')}
        ${tile('album', ICON.album, 'Album', rel ? esc(rel.title) : '—', rel ? `${esc(rel.type || '')} · ${rel.release_date ? fmtKey(rel.release_date, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}` : 'releases')}
        ${tile('fanevents', ICON.party, 'Fan events', fanEv.length, 'upcoming concerts & fan events')}
        ${tile('guides-support', ICON.guides, 'Guides', guides, 'published guides')}
        ${tile('tips', ICON.tips, 'Tips', (D.tips.tips || []).length, 'quick streaming & voting tips')}
      </div>
      <section class="section grid g2">
        <div class="card" id="ovTasks">${sectionHead("Today’s to-do", 'todo', 'All tasks', `${done} of ${tasks.length} done`)}
          <div class="progress" style="margin:-4px 0 8px"><div style="width:${pc}%"></div></div>
          ${tasks.length ? sortTasks(tasks).slice(0, 6).map(checkRow).join('') : emptyBox('No tasks yet', '')}</div>
        <div class="card">${sectionHead('Music shows this week', 'voting', 'Voting')}
          ${(D.votes.shows || []).map(s => `<div class="mini-row"><span class="pill" style="min-width:86px;justify-content:center;${s.day === today ? 'color:var(--neon-ink);background:var(--neon)' : ''}">${esc(s.day || '')}</span><div style="flex:1"><b>${esc(s.name)}</b><div class="tiny mute">${esc(s.channel || '')}${s.vote_app ? ' · votes on ' + esc(s.vote_app) : ''}</div></div>${s.day === today ? '<span class="small" style="color:var(--neon);font-weight:700">Today</span>' : ''}</div>`).join('') || emptyBox('No show listed', '')}</div>
      </section>
      <section class="section" id="ovVotes">${sectionHead('Votes open now', 'voting', 'All votes')}
        ${votes.length ? `<div class="grid g2">${votes.slice(0, 4).map(v => voteCard(v, { compact: true })).join('')}</div>` : emptyBox('No open vote right now', up.length ? `${up.length} vote(s) opening soon — see Voting.` : 'New votes will appear here.')}</section>
      <section class="section">${sectionHead('Priority streaming goals', 'goals', 'All goals')}
        ${(pri.length ? pri : goals).length ? `<div class="grid g2">${(pri.length ? pri : goals).slice(0, 4).map(goalCard).join('')}</div>` : emptyBox('No goal yet', 'Community goals will appear here.')}</section>
      <section class="section grid g2">
        <a class="card hover" href="#guides-support"><p class="kicker">Support guides</p><h2>How to support A2O LITE</h2><p class="small mute" style="margin-top:6px">Votes, apps, comebacks, music show points, fan projects and albums.</p></a>
        <a class="card hover" href="#guides-streaming"><p class="kicker">Streaming guides</p><h2>Stream the right way</h2><p class="small mute" style="margin-top:6px">Spotify, YouTube MVs, playlists, new releases and mistakes to avoid.</p></a>
      </section>
      ${tipStrip('support', 3, 'Quick tips')}`,
    mount(root) {
      bindChecks(root.querySelector('#ovTasks'), () => {
        const all = activeTasks(), n = all.filter(isDone).length, p = all.length ? Math.round(n / all.length * 100) : 0;
        root.querySelector('#ovTasks .section-head p').textContent = `${n} of ${all.length} done`;
        root.querySelector('#ovTasks .progress div').style.width = p + '%';
      });
      bindVoteChecks(root.querySelector('#ovVotes'));
    },
  };
}

// ================================================================= NOTICES (full page)
export function noticesPage() {
  return {
    title: 'Notices',
    html: `${head('News', 'Notices & alerts', 'Announcements about A2O LITE and the site, plus urgent alerts (votes closing soon, imminent events, streaming priorities).')}
      <div class="seg" id="nk" style="margin-bottom:16px"><button data-k="notices" aria-pressed="true">📣 Notices</button><button data-k="alerts" aria-pressed="false">🔔 Alerts</button></div>
      <div id="nlist" style="max-width:760px"></div>`,
    mount(root) {
      const draw = k => {
        const items = k === 'alerts' ? alertItems() : generalNotices(), key = k === 'alerts' ? 'seen.alerts' : 'seen.notices';
        const seen = new Set(store.get(key, []));
        root.querySelector('#nlist').innerHTML = items.length ? items.map(n => noticeCard(n, seen)).join('') : emptyBox('Nothing here right now', '');
        markRead(items, key); updateBadges();
      };
      root.querySelector('#nk').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; root.querySelectorAll('#nk button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(b.dataset.k); };
      draw('notices');
    },
  };
}

// ================================================================= TIPS
const TIP_TAGS = [['', 'All'], ['streaming', 'Streaming'], ['youtube', 'YouTube'], ['spotify', 'Spotify'], ['voting', 'Voting'], ['album', 'Album'], ['support', 'Support']];
export function tipsPage() {
  return {
    title: 'Streaming tips',
    html: `${subnav('tips')}${head('Support', 'Streaming tips', 'Quick, practical tips. They also appear in Streaming, Album, Voting and on the home page.')}
      <div class="chips" id="tt">${TIP_TAGS.map(([k, l], i) => `<button class="chip" data-t="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div>
      <div class="grid g3" id="tl"></div>`,
    mount(root) {
      const draw = t => { const l = tipsFor(t); root.querySelector('#tl').innerHTML = l.length ? l.map(tipCard).join('') : emptyBox('No tip in this category', ''); };
      root.querySelector('#tt').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; root.querySelectorAll('#tt .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(b.dataset.t); };
      draw('');
    },
  };
}

// ================================================================= CHEER GUIDE (fanchants + radio requests)
export function cheerPage() {
  const fc = D.cheer.fanchants || [], radio = D.cheer.radio || [], tpl = (D.cheer.radio_templates || []).filter(Boolean);
  const kstToday = t => { if (!/^\d{1,2}:\d{2}$/.test(t || '')) return ''; const d = new Date(`${new Date().toISOString().slice(0, 10)}T${t.padStart(5, '0')}:00+09:00`); return `${fmtTime(d, LOCAL_TZ)} your time`; };
  return {
    title: 'Cheer guide',
    html: `${subnav('cheer')}${head('Support', 'Cheer guide', 'Official fanchants and radio requests: two simple ways to support A2O LITE at shows and on air.')}
      <section class="section" style="margin-top:0">${sectionHead('📣 Fanchants', '', '', 'Learn the member call and the chant for each song.')}
        ${fc.length ? `<div class="grid g2">${fc.map(f => `<article class="card"><h3 style="font-size:1.1rem">${esc(f.song)}</h3>
          ${(f.member_call || []).length ? `<p class="small mute" style="margin-top:8px">Member call (in order)</p><div class="row" style="gap:6px;margin-top:6px">${f.member_call.map(x => `<span class="pill" style="color:var(--ink)">${esc(x)}</span>`).join('')}</div>` : ''}
          ${f.text ? `<p style="white-space:pre-line;margin-top:12px;color:#d3dbd4">${esc(f.text)}</p>` : ''}
          ${asset(f.image) ? `<div style="margin-top:12px;border-radius:12px;overflow:hidden">${photo(f.image, f.song)}</div>` : ''}
          ${safeUrl(f.link) ? `<a class="btn ghost sm" style="margin-top:12px" href="${esc(f.link)}" target="_blank" rel="noopener">Official post ↗</a>` : ''}</article>`).join('')}</div>`
          : emptyBox('Fanchants to be added', 'Official fanchants will be added here as soon as they are published.')}</section>
      <section class="section">${sectionHead('📻 Radio requests', '', '', 'Requests are a free way to get the songs played on the radio. Personalise your message: identical texts are rarely picked.')}
        ${tpl.length ? `<div class="card" style="margin-bottom:14px"><label class="small mute" for="rt">Message template</label>
          <select id="rtSel" style="width:100%;margin:8px 0">${tpl.map((t, i) => `<option value="${i}">Template ${i + 1}</option>`).join('')}</select>
          <textarea id="rt" rows="4" style="width:100%;background:var(--bg2);color:var(--ink);border:1px solid var(--line2);border-radius:12px;padding:12px;font:inherit;font-size:16px">${esc(tpl[0])}</textarea>
          <div class="btn-row"><button class="btn sm" id="rtCopy">Copy</button></div></div>` : ''}
        ${radio.length ? `<div class="grid g3">${radio.map(r => `<article class="card"><b>${esc(r.program)}</b><p class="small mute">${esc(r.station || '')}${r.time_kst ? ` · ${esc(r.time_kst)} KST (${kstToday(r.time_kst.split('–')[0])})` : ''}</p>
          <div class="btn-row">${r.sms ? `<span class="pill" style="color:var(--ink)">SMS #${esc(r.sms)}</span>` : ''}${safeUrl(r.url) ? `<a class="btn sm ghost" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.app || 'Request page')} ↗</a>` : ''}</div></article>`).join('')}</div>${D.cheer.radio_note ? `<p class="tiny mute" style="margin-top:8px">${esc(D.cheer.radio_note)}</p>` : ''}`
          : emptyBox('Radio programmes to be added', 'Programmes, request numbers and apps will be listed here.')}</section>`,
    mount(root) {
      const sel = root.querySelector('#rtSel'), ta = root.querySelector('#rt'), cp = root.querySelector('#rtCopy');
      if (sel) sel.oninput = () => { ta.value = tpl[+sel.value]; };
      if (cp) cp.onclick = async () => { try { await navigator.clipboard.writeText(ta.value); cp.textContent = 'Copied ✓'; } catch { cp.textContent = 'Copy not allowed'; } setTimeout(() => cp.textContent = 'Copy', 2000); };
    },
  };
}

// ================================================================= FAN EVENTS
export function fanEventsPage() {
  const ev = allEvents().filter(e => ['fan', 'concert'].includes(e.cat));
  const future = ev.filter(e => (e.allDay ? new Date(`${e.endKey}T23:59:59+09:00`) : (e.end || e.start)) >= Date.now());
  const past = ev.filter(e => !future.includes(e)).reverse();
  return {
    title: 'Fan events',
    html: `${subnav('fanevents')}${head('Support', 'Concerts & fan events', 'Concerts, fan meetings, birthday cafés, ads and fan projects — ongoing and upcoming.')}
      <div class="grid g2">
        <section class="card">${sectionHead('🎤 Concerts & tickets', 'calendar', 'Calendar')}${future.filter(e => e.cat === 'concert').map(e => evRow(e)).join('') || '<p class="empty">No concert or fan meeting announced yet.</p>'}</section>
        <section class="card">${sectionHead('🌏 Fan events & support', 'calendar', 'Calendar')}${future.filter(e => e.cat === 'fan').map(e => evRow(e)).join('') || '<p class="empty">No fan event listed right now.</p>'}</section>
      </div>
      ${past.length ? `<details class="section"><summary class="small mute" style="cursor:pointer">Past events (${past.length})</summary><div class="card" style="margin-top:12px">${past.map(e => evRow(e)).join('')}</div></details>` : ''}`,
    mount(root) { bindEventClicks(root); },
  };
}

// ================================================================= UPDATES (site news, written in the admin)
export function updatesPage() {
  const list = (D.updates.updates || []).filter(u => u.published !== false).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const byDate = {}; list.forEach(u => (byDate[u.date || ''] ||= []).push(u));
  return {
    title: 'Updates',
    html: `${head('LITE Tracker', 'Updates', 'New features and changes on the site.')}
      <div style="max-width:760px">${list.length ? Object.entries(byDate).map(([d, us]) => `<section class="card" style="margin-bottom:14px">
        <p class="small mute" style="margin-bottom:6px">${d ? fmtKey(d.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</p>
        ${us.map(u => `<div class="mini-row" style="align-items:flex-start"><div style="flex:1"><b>${esc(u.title)}</b>${u.body ? `<p class="small" style="color:#cdd6cf;margin-top:3px">${esc(u.body)}</p>` : ''}</div>
          ${u.link ? `<a class="small" style="color:var(--neon);font-weight:700;white-space:nowrap" href="${esc(String(u.link).startsWith('#') ? u.link : safeUrl(u.link))}" ${String(u.link).startsWith('#') ? '' : 'target="_blank" rel="noopener"'}>${esc(u.link_label || 'Open')} ›</a>` : ''}</div>`).join('')}</section>`).join('')
        : emptyBox('No update yet', 'Site news will be posted here.')}</div>`,
  };
}
