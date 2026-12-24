import { D, esc, safeUrl, asset, store, todayKey, KST, fmtDate, fmtTime, LOCAL_TZ, countdownText, tickCountdowns } from '../core.js';
import { subnav, head, emptyBox } from './hub.js';
import { platformInfo } from './todo.js';

// Status from the dates entered in admin
export function voteStatus(v) {
  const now = Date.now(), o = v.opens ? new Date(v.opens) : null, c = v.closes ? new Date(v.closes) : null;
  if (o && now < o) return 'upcoming';
  if (c && now >= c) return 'closed';
  return 'open';
}
const STATUS = { open: 'Open', upcoming: 'Upcoming', closed: 'Closed' };
const PRIO = { high: 0, medium: 1, low: 2 };
const doneKey = v => (v.daily ? todayKey(KST) : 'once');
export const voteDone = v => store.get('votes', {})[v.id] === doneKey(v);
function setVoteDone(v, on) { const m = store.get('votes', {}); if (on) m[v.id] = doneKey(v); else delete m[v.id]; store.set('votes', m); }
export const sortVotes = l => [...l].sort((a, b) => ['open', 'upcoming', 'closed'].indexOf(voteStatus(a)) - ['open', 'upcoming', 'closed'].indexOf(voteStatus(b))
  || (PRIO[a.priority] ?? 1) - (PRIO[b.priority] ?? 1) || String(a.closes || '9').localeCompare(String(b.closes || '9')));
export const openVotes = () => sortVotes((D.votes.votes || []).filter(v => voteStatus(v) === 'open'));

const when = iso => iso ? `${fmtDate(new Date(iso), KST, { day: 'numeric', month: 'short' })} ${fmtTime(new Date(iso), KST)} KST · ${fmtDate(new Date(iso), LOCAL_TZ, { day: 'numeric', month: 'short' })} ${fmtTime(new Date(iso), LOCAL_TZ)} your time` : '—';
const btn = (url, label, cls = 'btn sm') => safeUrl(url) ? `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${label}</a>` : '';

export function voteCard(v, { compact = false } = {}) {
  const st = voteStatus(v), done = voteDone(v);
  const p = platformInfo(v.app_id || 'other'), logo = asset(v.logo);
  const cd = st === 'open' && v.closes ? `<span class="cd" data-cd="${esc(v.closes)}"></span> left` : st === 'upcoming' && v.opens ? `Opens in <span class="cd" data-cd="${esc(v.opens)}"></span>` : '';
  const steps = (v.instructions || []).filter(Boolean);
  const guide = v.guide ? (String(v.guide).startsWith('http') ? safeUrl(v.guide) : `#guide-${v.guide}`) : '';
  return `<article class="card vote ${done ? 'done' : ''}" data-vote="${esc(v.id)}">
    <div class="logo" style="background:${p[1]}">${logo ? `<img src="${esc(logo)}" alt="${esc(v.show)}">` : esc((v.show || '?').slice(0, 2).toUpperCase())}</div>
    <div>
      <div class="row" style="gap:6px"><span class="status-pill st-${st}">${STATUS[st]}</span><span class="pill">${v.type === 'award' ? '🏆 Award' : '📺 Music show'}</span>
        <span class="pill prio-${esc(v.priority || 'medium')}">${esc((v.priority || 'medium').replace(/^./, c => c.toUpperCase()))} priority</span>${v.daily ? '<span class="pill">Daily vote</span>' : ''}</div>
      <h3 class="task-title" style="margin-top:8px">${esc(v.show)}${v.title ? ` — <span class="mute">${esc(v.title)}</span>` : ''}</h3>
      ${cd ? `<p class="small" style="margin-top:6px">${cd}</p>` : ''}
      ${compact ? '' : `<dl>
        <div><dt>Voting app</dt><dd>${esc(v.app || '—')}</dd></div><div><dt>Vote type</dt><dd>${esc(v.vote_type || '—')}</dd></div>
        <div><dt>Opens</dt><dd class="small">${when(v.opens)}</dd></div><div><dt>Closes</dt><dd class="small">${when(v.closes)}</dd></div>
        <div><dt>Votes allowed</dt><dd>${esc(v.votes_allowed || '—')}</dd></div></dl>
        ${steps.length ? `<details style="margin-top:10px"><summary class="small" style="color:var(--neon);font-weight:700;cursor:pointer">How to vote (${steps.length} steps)</summary><ol style="margin:8px 0 0;padding-left:1.2rem;font-size:.9rem;color:#cdd6cf">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>` : ''}`}
      <div class="btn-row">
        ${st !== 'closed' ? btn(v.vote_url, 'Vote now ↗') : ''}
        ${compact ? '' : btn(v.download_url, 'Download app', 'btn sm ghost') + btn(v.app_store_url, ' App Store', 'btn sm store') + btn(v.google_play_url, '▶ Google Play', 'btn sm store')}
        ${!compact && guide ? `<a class="btn sm ghost" href="${esc(guide)}" ${guide.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>Voting guide</a>` : ''}
        ${st === 'open' ? `<label class="check" style="margin-left:auto"><input type="checkbox" data-vdone="${esc(v.id)}" ${done ? 'checked' : ''}> ${done ? 'Done' : 'Mark as done'}</label>` : ''}
      </div>
    </div></article>`;
}
export function bindVoteChecks(root, after) {
  root.addEventListener('change', e => {
    const b = e.target.closest('[data-vdone]'); if (!b) return;
    const v = (D.votes.votes || []).find(x => x.id === b.dataset.vdone); if (!v) return;
    setVoteDone(v, b.checked); b.closest('.vote').classList.toggle('done', b.checked);
    b.parentElement.lastChild.textContent = b.checked ? ' Done' : ' Mark as done'; after?.();
  });
}

// ---------- voting team instructions (admin: Voting > Voting team instructions) ----------
function teamBlock() {
  const t = D.votes.team || {}, notes = (t.notes || []).filter(n => n && (n.title || n.text));
  if (!notes.length) return '';
  return `<section class="card team-card"><details ${store.get('vt.team', true) ? 'open' : ''} id="teamBox"><summary class="fold"><h2>📣 ${esc(t.title || 'Voting team instructions')}</h2>
    <span class="small mute">${esc(t.name || '')}${t.updated ? ' · updated ' + esc(t.updated) : ''}</span></summary>
    <div class="team-notes">${notes.map(n => `<div class="team-note">${n.title ? `<b>${esc(n.title)}</b>` : ''}${n.text ? `<p>${esc(n.text)}</p>` : ''}</div>`).join('')}</div></details></section>`;
}

// ---------- timeline (period of each vote) ----------
const DAY = 864e5;
const kstDay = d => new Date(new Date(d).toLocaleString('en-US', { timeZone: KST }));
function windowFor(type) {
  const today = new Date(todayKey(KST) + 'T00:00:00+09:00');
  const back = type === 'award' ? 3 : 1, len = type === 'award' ? 35 : 14;
  return { start: new Date(+today - back * DAY), days: len, today };
}
function timelineHead(w) {
  return Array.from({ length: w.days }, (_, i) => { const d = new Date(+w.start + i * DAY), k = new Intl.DateTimeFormat('en-CA', { timeZone: KST }).format(d);
    const isToday = k === todayKey(KST), dd = +k.slice(8), show = w.days <= 14 || i % 7 === 0 || isToday;
    return `<span class="${isToday ? 'td' : ''}">${show ? `${w.days <= 14 ? new Intl.DateTimeFormat('en-GB', { timeZone: KST, weekday: 'narrow' }).format(d) + '<br>' : ''}${dd}` : ''}</span>`; }).join('');
}
function bar(v, w, color) {
  const end = +w.start + w.days * DAY, o = v.opens ? +new Date(v.opens) : +w.start - DAY, c = v.closes ? +new Date(v.closes) : end + DAY;
  if (c < +w.start || o > end) return `<span class="tl-out">${o > end ? 'Later →' : '← Ended'}</span>`;
  const l = Math.max(0, (o - w.start) / (end - w.start)) * 100, r = Math.min(1, (c - w.start) / (end - w.start)) * 100;
  return `<span class="tl-bar ${o < +w.start ? 'cut-l' : ''} ${c > end ? 'cut-r' : ''}" style="left:${l}%;width:${Math.max(1.5, r - l)}%;--c:${color}" title="${esc(v.opens ? 'Opens ' + fmtDate(new Date(v.opens), KST, { day: 'numeric', month: 'short' }) : '')} → ${esc(v.closes ? 'closes ' + fmtDate(new Date(v.closes), KST, { day: 'numeric', month: 'short' }) + ' ' + fmtTime(new Date(v.closes), KST) + ' KST' : '')}"></span>`;
}
function rowHtml(v, w) {
  const st = voteStatus(v), p = platformInfo(v.app_id || 'other'), logo = asset(v.logo), url = safeUrl(v.vote_url), done = voteDone(v);
  const todayPct = (+w.today + (Date.now() - +w.today) - w.start) / (w.days * DAY) * 100;
  const cd = st === 'open' && v.closes ? `<span class="cd" data-cd="${esc(v.closes)}"></span><span class="tiny mute">left</span>` : st === 'upcoming' && v.opens ? `<span class="tiny mute">opens in</span><span class="cd" data-cd="${esc(v.opens)}"></span>` : '<span class="tiny mute">Closed</span>';
  return `<div class="vt-row st-row-${st} ${done ? 'is-done' : ''}" data-vrow="${esc(v.id)}">
    <button class="vt-info" data-open="${esc(v.id)}" aria-expanded="false"><span class="logo" style="background:${p[1]}">${logo ? `<img src="${esc(logo)}" alt="">` : esc((v.show || '?').slice(0, 2).toUpperCase())}</span>
      <span class="vt-name"><b>${esc(v.show)}</b>${v.title ? `<span>${esc(v.title)}</span>` : ''}${v.vote_type ? `<em>${esc(v.vote_type)}</em>` : ''}</span></button>
    <span class="vt-app"><span class="app-dot" style="background:${p[1]}"></span>${esc(v.app || '—')}</span>
    <span class="vt-tl" style="--days:${w.days}">${bar(v, w, p[1] === '#3a424b' ? '#39ff14' : p[1])}<i class="tl-today" style="left:${todayPct}%"></i></span>
    <span class="vt-act"><span class="vt-cd">${cd}</span>${st !== 'closed' && url ? `<a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener">Vote ↗</a>` : ''}</span>
  </div><div class="vt-detail" id="vd-${esc(v.id)}" hidden></div>`;
}

export function page() {
  const all = D.votes.votes || [];
  const nType = t => all.filter(v => (t === 'award') === (v.type === 'award') && voteStatus(v) !== 'closed').length;
  return {
    title: 'Voting',
    html: `${subnav('voting')}${head('Support', 'Voting', 'Every vote for A2O LITE, with its app and its voting period. Tap a vote for the instructions and links.')}
      ${teamBlock()}
      <div class="toolbar"><div class="seg" role="tablist" id="vtype"><button data-t="musicshow" aria-pressed="true">📺 Shows <span class="mute">${nType('musicshow')}</span></button><button data-t="award" aria-pressed="false">🏆 Music awards <span class="mute">${nType('award')}</span></button></div>
        <div class="chips" id="vst" style="padding:0">${[['active', 'Open & upcoming'], ['open', 'Open'], ['upcoming', 'Upcoming'], ['closed', 'Closed']].map(([k, l], i) => `<button class="chip" data-s="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div></div>
      <section class="card vt" id="vt"></section>
      <section class="section" id="shows"></section>`,
    mount(root) {
      const pref = store.get('vt.type', ''), S = { t: pref && nType(pref) ? pref : nType('musicshow') || !nType('award') ? 'musicshow' : 'award', s: 'active' };
      root.querySelectorAll('#vtype button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.t === S.t)));
      const draw = () => {
        const w = windowFor(S.t);
        const l = sortVotes(all.filter(v => (S.t === 'award' ? v.type === 'award' : v.type !== 'award') && (S.s === 'active' ? voteStatus(v) !== 'closed' : voteStatus(v) === S.s)));
        root.querySelector('#vt').innerHTML = l.length ? `<div class="vt-head"><span>${S.t === 'award' ? 'Award' : 'Show'}</span><span>App</span><span class="vt-days" style="--days:${w.days}">${timelineHead(w)}</span><span></span></div>${l.map(v => rowHtml(v, w)).join('')}
          <p class="tiny mute" style="margin-top:10px">Bars show each voting period (Korean dates). The line marks now. Times are converted to your time in the details.</p>`
          : emptyBox(all.length ? 'No vote here right now' : 'No votes yet', 'New votes appear here as soon as they are added in the admin space.');
        tickCountdowns(root.querySelector('#vt'));
        drawShows();
      };
      const drawShows = () => {
        const shows = D.votes.shows || [];
        if (S.t !== 'musicshow' || !shows.length) { root.querySelector('#shows').innerHTML = ''; return; }
        const today = new Intl.DateTimeFormat('en-US', { timeZone: KST, weekday: 'long' }).format(new Date());
        const cols = ['digital', 'album', 'votes', 'video', 'broadcast', 'other'].filter(k => shows.some(s => s.weights?.[k]));
        root.querySelector('#shows').innerHTML = `<div class="section-head"><div><h2>Music shows this week</h2><p>Weekly shows, their voting app and how the winner is scored.</p></div></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>Show</th><th>Day (KST)</th><th>Voting app</th>${cols.map(c => `<th class="n">${c[0].toUpperCase() + c.slice(1)} %</th>`).join('')}<th>Music sites counted</th></tr></thead><tbody>
          ${shows.map(s => `<tr ${s.day === today ? 'class="sel"' : ''}><td><b>${esc(s.name)}</b><div class="tiny mute">${esc(s.channel || '')}</div></td><td>${esc(s.day || '')}${s.day === today ? ' <span class="pill" style="color:var(--neon)">Today</span>' : ''}</td>
            <td>${safeUrl(s.vote_app_url) ? `<a href="${esc(s.vote_app_url)}" target="_blank" rel="noopener" style="color:var(--neon)">${esc(s.vote_app || 'App')} ↗</a>` : esc(s.vote_app) || '<span class="todo-flag">To be added</span>'}</td>
            ${cols.map(c => `<td class="n">${esc(s.weights?.[c] || '—')}</td>`).join('')}<td class="small">${esc(s.platforms || '') || '<span class="todo-flag">To be added</span>'}</td></tr>`).join('')}</tbody></table></div>
          <p class="tiny mute" style="margin-top:8px">${cols.length ? `Numbers are % of the total score. ${D.votes.weights_checked ? 'Checked ' + esc(D.votes.weights_checked) + '. ' : ''}${D.votes.weights_source ? 'Source: ' + esc(D.votes.weights_source) : ''}` : 'Score weights will be added from official broadcaster notices.'}</p>`;
      };
      root.querySelector('#vtype').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; S.t = b.dataset.t; store.set('vt.type', S.t); root.querySelectorAll('#vtype button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); };
      root.querySelector('#vst').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; S.s = b.dataset.s; root.querySelectorAll('#vst .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); };
      root.querySelector('#vt').addEventListener('click', e => {
        const b = e.target.closest('[data-open]'); if (!b) return;
        const box = root.querySelector('#vd-' + CSS.escape(b.dataset.open)), v = all.find(x => x.id === b.dataset.open);
        const open = box.hidden; box.hidden = !open; b.setAttribute('aria-expanded', String(open));
        if (open) { box.innerHTML = voteCard(v); tickCountdowns(box); }
      });
      root.querySelector('#teamBox')?.addEventListener('toggle', e => store.set('vt.team', e.target.open));
      bindVoteChecks(root);
      draw();
    },
  };
}
