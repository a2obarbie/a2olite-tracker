import { D, esc, safeUrl, asset, store, todayKey, KST, fmtDate, fmtTime, LOCAL_TZ, countdownText } from '../core.js';
import { subnav, head, tipStrip, emptyBox } from './hub.js';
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

export function page() {
  const all = D.votes.votes || [];
  const count = (type, st) => all.filter(v => (!type || v.type === type || (type === 'musicshow' && v.type !== 'award')) && (!st || voteStatus(v) === st)).length;
  return {
    title: 'Voting',
    html: `${subnav('voting')}${head('Support', 'Voting', 'Every open vote for A2O LITE, split into music shows and awards. Times are shown in Korean time and in your time.')}
      <div class="toolbar"><div class="seg" role="tablist" id="vtype"><button data-t="musicshow" aria-pressed="true">📺 Music shows <span class="mute">${count('musicshow')}</span></button><button data-t="award" aria-pressed="false">🏆 Awards <span class="mute">${count('award')}</span></button></div>
        <div class="chips" id="vst" style="padding:0">${[['all', 'All'], ['open', 'Open'], ['upcoming', 'Upcoming'], ['closed', 'Closed']].map(([k, l], i) => `<button class="chip" data-s="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div></div>
      <div class="grid" id="vlist"></div>
      <section class="section" id="shows"></section>
      ${tipStrip('voting', 3, 'Voting tips')}`,
    mount(root) {
      const S = { t: 'musicshow', s: 'all' };
      const draw = () => {
        const l = sortVotes(all.filter(v => (S.t === 'award' ? v.type === 'award' : v.type !== 'award') && (S.s === 'all' || voteStatus(v) === S.s)));
        root.querySelector('#vlist').innerHTML = l.length ? l.map(v => voteCard(v)).join('')
          : emptyBox(all.length ? 'No vote matches this filter' : 'No votes yet', 'New votes appear here as soon as they are added in the admin space, with their links, dates and instructions.');
        drawShows();
      };
      const drawShows = () => {
        const shows = D.votes.shows || [];
        if (S.t !== 'musicshow' || !shows.length) { root.querySelector('#shows').innerHTML = ''; return; }
        const today = new Intl.DateTimeFormat('en-US', { timeZone: KST, weekday: 'long' }).format(new Date());
        const has = k => shows.some(s => s.weights?.[k]);
        const cols = ['digital', 'album', 'votes', 'video', 'broadcast', 'other'].filter(has);
        root.querySelector('#shows').innerHTML = `<div class="section-head"><div><h2>Music shows this week</h2><p>Weekly shows, their voting app and how the winner is scored.</p></div></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>Show</th><th>Day (KST)</th><th>Voting app</th>${cols.map(c => `<th class="n">${c[0].toUpperCase() + c.slice(1)} %</th>`).join('')}<th>Music sites counted</th></tr></thead><tbody>
          ${shows.map(s => `<tr ${s.day === today ? 'class="sel"' : ''}><td><b>${esc(s.name)}</b><div class="tiny mute">${esc(s.channel || '')}</div></td><td>${esc(s.day || '')}${s.day === today ? ' <span class="pill" style="color:var(--neon)">Today</span>' : ''}</td>
            <td>${safeUrl(s.vote_app_url) ? `<a href="${esc(s.vote_app_url)}" target="_blank" rel="noopener" style="color:var(--neon)">${esc(s.vote_app || 'App')} ↗</a>` : esc(s.vote_app) || '<span class="todo-flag">To be added</span>'}</td>
            ${cols.map(c => `<td class="n">${esc(s.weights?.[c] || '—')}</td>`).join('')}<td class="small">${esc(s.platforms || '') || '<span class="todo-flag">To be added</span>'}</td></tr>`).join('')}</tbody></table></div>
          <p class="tiny mute" style="margin-top:8px">${cols.length ? `Numbers are % of the total score. ${D.votes.weights_checked ? 'Checked ' + esc(D.votes.weights_checked) + '. ' : ''}${D.votes.weights_source ? 'Source: ' + esc(D.votes.weights_source) : ''}` : 'Score weights will be added from official broadcaster notices.'}</p>`;
      };
      root.querySelector('#vtype').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; S.t = b.dataset.t; root.querySelectorAll('#vtype button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); };
      root.querySelector('#vst').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; S.s = b.dataset.s; root.querySelectorAll('#vst .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); };
      bindVoteChecks(root);
      draw();
    },
  };
}
