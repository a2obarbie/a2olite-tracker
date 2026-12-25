import { D, esc, safeUrl, asset, thumb, store, todayKey, KST, fmtDate, fmtTime, LOCAL_TZ, countdownText, tickCountdowns, onColor } from '../core.js';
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

export function voteCard(v, { compact = false, noSteps = false } = {}) {
  const st = voteStatus(v), done = voteDone(v);
  const p = platformInfo(v.app_id || 'other'), logo = thumb(v.logo);
  const cd = st === 'open' && v.closes ? `<span class="cd" data-cd="${esc(v.closes)}"></span> left` : st === 'upcoming' && v.opens ? `Opens in <span class="cd" data-cd="${esc(v.opens)}"></span>` : '';
  const steps = (v.instructions || []).filter(Boolean);
  const guide = String(v.guide || '').startsWith('http') ? safeUrl(v.guide) : '';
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
        ${steps.length && noSteps ? `<a class="small vi-jump" href="#vs-${esc(v.id)}">📋 See the voting instructions</a>` : ''}${steps.length && !noSteps ? `<div class="vote-steps"><b>📋 Voting instructions</b>${steps.length > 1 ? `<ol>${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : `<p>${esc(steps[0])}</p>`}</div>` : ''}`}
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
const stepsOf = txt => String(txt || '').split(/\n+/).map(x => x.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean);
const stepsHtml = l => l.length > 1 ? `<ol>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : l.length ? `<p>${esc(l[0])}</p>` : '';
const handleLink = (name, link) => { const u = safeUrl(link) || (/^@\w+/.test(name || '') ? `https://x.com/${String(name).slice(1)}` : ''); return name ? (u ? `<a class="vi-handle" href="${esc(u)}" target="_blank" rel="noopener">${esc(name)} ↗</a>` : `<span class="vi-handle">${esc(name)}</span>`) : ''; };
// Left column: general notes from the voting team + the instructions of each open / upcoming vote.
function instructionsColumn(list) {
  const t = D.votes.team || {}, notes = (t.notes || []).filter(n => n && (n.title || n.text));
  const per = list.filter(v => voteStatus(v) !== 'closed' && (v.instructions || []).some(Boolean));
  const head = `<div class="vi-head"><h2>📣 ${esc(t.title || 'Voting instructions')}</h2>${t.updated ? `<span class="tiny mute">Updated ${esc(t.updated)}</span>` : ''}</div>`;
  const teamCards = notes.map(n => `<article class="vi-card"><h3>🔥 ${esc(n.title || 'Current strategy')}</h3>${stepsHtml(stepsOf(n.text))}${handleLink(n.handle || t.name, n.link || t.link)}</article>`).join('');
  const voteCards = per.map(v => { const l = (v.instructions || []).filter(Boolean).flatMap(stepsOf);
    return `<article class="vi-card" id="vs-${esc(v.id)}"><h3>🗳️ ${esc(short(v))}${v.title ? ` <span>${esc(v.title)}</span>` : ''}</h3><p class="tiny mute" style="margin:-2px 0 6px">${esc(v.app || '')}${v.closes ? ' · ends ' + fmtDate(new Date(v.closes), KST, { day: 'numeric', month: 'short' }) + ' ' + fmtTime(new Date(v.closes), KST) + ' KST' : ''}</p>
      ${stepsHtml(l)}${handleLink(t.name, t.link)}</article>`; }).join('');
  if (!teamCards && !voteCards) return '';
  return head + teamCards + voteCards;
}

// ---------- calendar ----------
const DAY = 864e5, kKey = d => new Intl.DateTimeFormat('en-CA', { timeZone: KST }).format(d);
const keyDate = k => new Date(k + 'T00:00:00+09:00');
const addD = (k, n) => kKey(new Date(+keyDate(k) + n * DAY + 6 * 36e5));
const mondayOf = k => { const d = new Date(+keyDate(k) + 9 * 36e5); return addD(k, -((d.getUTCDay() + 6) % 7)); };
const hm = iso => fmtTime(new Date(iso), KST);
const PALETTE = ['#ff3d6e', '#3b6cff', '#ff8a1f', '#9b30ff', '#00a37a', '#e0a400', '#ff5fd2', '#2bb6c4'];
let COLORS = new Map();
const setColors = l => { COLORS = new Map(); let i = 0; l.forEach(v => { const c = platformInfo(v.app_id || 'other')[1]; COLORS.set(v.id, !c || c === '#3a424b' || [...COLORS.values()].includes(c) ? PALETTE[i++ % PALETTE.length] : c); }); };
const colorOf = v => v.color || COLORS.get(v.id) || '#111';
const short = v => v.short || v.show.replace(/\s*\(.*?\)\.?$/, '').replace(/^\d{4}\s+/, '').replace(/^\d+(st|nd|rd|th)\s+/, '');
const overlaps = (v, a, b) => (v.opens ? +new Date(v.opens) : -Infinity) < b && (v.closes ? +new Date(v.closes) : Infinity) > a;

function weekView(list, wk) {
  const days = Array.from({ length: 7 }, (_, i) => addD(wk, i)), a = +keyDate(wk), b = a + 7 * DAY, today = todayKey(KST), now = Date.now();
  const rows = list.filter(v => overlaps(v, a, b));
  const head = `<div class="wk-row wk-head"><span class="wk-name">${fmtDate(keyDate(wk), KST, { day: 'numeric', month: 'short' })} – ${fmtDate(keyDate(days[6]), KST, { day: 'numeric', month: 'short' })}</span><div class="wk-days">${days.map(k => `<span class="${k === today ? 'td' : ''}"><b>${new Intl.DateTimeFormat('en-GB', { timeZone: KST, weekday: 'short' }).format(keyDate(k))}</b>${+k.slice(8)}</span>`).join('')}</div></div>`;
  const nowPct = now >= a && now < b ? (now - a) / (7 * DAY) * 100 : null;
  return head + (rows.length ? rows.map(v => {
    const o = v.opens ? Math.max(a, +new Date(v.opens)) : a, c = v.closes ? Math.min(b, +new Date(v.closes)) : b;
    const l = (o - a) / (7 * DAY) * 100, w = Math.max(3, (c - o) / (7 * DAY) * 100), c0 = colorOf(v);
    const startsHere = v.opens && +new Date(v.opens) >= a, endsHere = v.closes && +new Date(v.closes) <= b;
    return `<div class="wk-row"><a class="wk-name" href="#vi-${esc(v.id)}"><i style="background:${c0}"></i><span><b>${esc(short(v))}</b><small>${esc(v.app || '')}${v.vote_type ? ' · ' + esc(v.vote_type) : ''}</small></span></a>
      <div class="wk-track">${days.map(k => `<span class="${k === today ? 'td' : ''}"></span>`).join('')}
        <a class="wk-bar ${startsHere ? '' : 'cont-l'} ${endsHere ? '' : 'cont-r'}" href="#vi-${esc(v.id)}" style="left:${l}%;width:${w}%;--c:${c0};--t:${onColor(c0)}">
          <span>${startsHere ? hm(v.opens) : '◀'}</span><span>${endsHere ? hm(v.closes) : '▶'}</span></a>
        ${nowPct != null ? `<i class="wk-now" style="left:${nowPct}%"></i>` : ''}</div></div>`; }).join('')
    : `<p class="small mute" style="padding:18px 0;text-align:center">No vote this week.</p>`);
}
function monthView(list, mk) {
  const first = mk + '-01', start = mondayOf(first), today = todayKey(KST), m = mk.slice(5, 7);
  const [yy, mm] = mk.split('-').map(Number), last = new Date(Date.UTC(yy, mm, 0)).toISOString().slice(0, 10);
  const weeks = []; for (let k = start; k <= last; k = addD(k, 7)) weeks.push(k);
  const dayIdx = (iso, wk) => Math.round((+keyDate(kKey(new Date(iso))) - +keyDate(wk)) / DAY);
  const shown = new Set();
  const weekHtml = wk => {
    const days = Array.from({ length: 7 }, (_, i) => addD(wk, i)), a = +keyDate(wk), b = a + 7 * DAY;
    const on = list.filter(v => overlaps(v, a, b)); on.forEach(v => shown.add(v));
    const bg = days.map((k, i) => `<span class="mw-bg ${k.slice(5, 7) !== m ? 'out' : ''} ${k === today ? 'td' : ''}" style="grid-column:${i + 1}"></span>`).join('');
    const nums = days.map((k, i) => `<span class="mw-n ${k === today ? 'td' : ''} ${k.slice(5, 7) !== m ? 'out' : ''}" style="grid-column:${i + 1}">${+k.slice(8)}</span>`).join('');
    const bars = on.map((v, lane) => {
      const s0 = v.opens && +new Date(v.opens) >= a ? dayIdx(v.opens, wk) : 0;
      const e0 = v.closes && +new Date(v.closes) <= b ? dayIdx(new Date(+new Date(v.closes) - 1).toISOString(), wk) : 6;
      const sIn = v.opens && +new Date(v.opens) >= a, eIn = v.closes && +new Date(v.closes) <= b;
      return `<a class="mw-bar ${sIn ? '' : 'cont-l'} ${eIn ? '' : 'cont-r'}" href="#vi-${esc(v.id)}" title="${esc(v.show)}" style="grid-column:${Math.max(0, s0) + 1}/${Math.min(6, Math.max(s0, e0)) + 2};grid-row:${lane + 2};--c:${colorOf(v)};--t:${onColor(colorOf(v))}">
        <span>${sIn ? hm(v.opens) + ' · ' : ''}${esc(short(v))}</span>${eIn ? `<span class="mw-end">${hm(v.closes)}</span>` : ''}</a>`; }).join('');
    return `<div class="mw" style="grid-template-rows:auto repeat(${Math.max(1, on.length)},auto)">${bg}${nums}${bars}</div>`;
  };
  const body = weeks.map(weekHtml).join('');
  return `<div class="mc-dows">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<span>${d}</span>`).join('')}</div>${body}
    <div class="mc-legend">${[...shown].map(v => `<a href="#vi-${esc(v.id)}"><i style="background:${colorOf(v)}"></i>${esc(short(v))}<small>${v.opens ? fmtDate(new Date(v.opens), KST, { day: 'numeric', month: 'short' }) : ''} → ${v.closes ? fmtDate(new Date(v.closes), KST, { day: 'numeric', month: 'short' }) + ' ' + hm(v.closes) : ''}</small></a>`).join('')}</div>
    <p class="tiny mute" style="margin-top:8px">Times in KST.</p>`;
}

export function page() {
  const all = D.votes.votes || [];
  const nType = t => all.filter(v => (t === 'award') === (v.type === 'award') && voteStatus(v) !== 'closed').length;
  return {
    title: 'Voting',
    html: `${subnav('voting')}${head('Support', 'Voting', 'When and where to vote for A2O LITE. All times in Korean time (KST).')}
      <div class="vt-layout"><aside class="vt-left" id="vleft"></aside><div class="vt-right">
      <div class="toolbar"><div class="seg" id="vtype"><button data-t="musicshow">📺 Shows <span class="mute">${nType('musicshow')}</span></button><button data-t="award">🏆 Music awards <span class="mute">${nType('award')}</span></button></div>
        <div class="seg" id="vview"><button data-v="week">Week</button><button data-v="month">Month</button></div></div>
      <section class="card vcal"><div class="vcal-nav"><button class="icon-btn" data-nav="-1" aria-label="Previous">‹</button><b id="vcalTitle"></b><button class="icon-btn" data-nav="1" aria-label="Next">›</button><button class="btn sm ghost" data-nav="0">Today</button></div>
        <div id="vcal"></div></section>
      <section class="section"><div class="section-head"><div><h2>Votes & links</h2><p>Apps, dates and where to vote.</p></div></div><div id="vlist" class="grid" style="gap:14px"></div>
        <details class="section" id="vclosed"><summary class="small mute" style="cursor:pointer">Closed votes</summary><div class="grid" style="gap:14px;margin-top:12px"></div></details></section>
      <section class="section" id="shows"></section></div></div>`,
    mount(root) {
      const pref = store.get('vt.type', ''), today = todayKey(KST);
      const S = { t: pref && nType(pref) ? pref : nType('musicshow') || !nType('award') ? 'musicshow' : 'award', v: store.get('vt.view', ''), wk: mondayOf(today), mk: today.slice(0, 7) };
      if (!S.v) S.v = S.t === 'award' ? 'month' : 'week';
      const press = () => { root.querySelectorAll('#vtype button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.t === S.t))); root.querySelectorAll('#vview button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === S.v))); };
      const mine = () => all.filter(v => S.t === 'award' ? v.type === 'award' : v.type !== 'award');
      const drawCal = () => {
        const l = sortVotes(mine()); setColors(l);
        if (S.v === 'week') { root.querySelector('#vcal').className = 'wk'; root.querySelector('#vcal').innerHTML = weekView(l, S.wk); root.querySelector('#vcalTitle').textContent = S.wk === mondayOf(today) ? 'This week' : 'Week of ' + fmtDate(keyDate(S.wk), KST, { day: 'numeric', month: 'long' }); }
        else { root.querySelector('#vcal').className = 'mc'; root.querySelector('#vcal').innerHTML = monthView(l, S.mk); root.querySelector('#vcalTitle').textContent = fmtDate(keyDate(S.mk + '-15'), KST, { month: 'long', year: 'numeric' }); }
      };
      const drawLeft = () => { const h = instructionsColumn(sortVotes(mine())), el = root.querySelector('#vleft'); el.innerHTML = h; root.querySelector('.vt-layout').classList.toggle('has-left', !!h); };
      const drawList = () => {
        const l = sortVotes(mine()), act = l.filter(v => voteStatus(v) !== 'closed'), cl = l.filter(v => voteStatus(v) === 'closed');
        root.querySelector('#vlist').innerHTML = act.length ? act.map(v => `<div id="vi-${esc(v.id)}">${voteCard(v, { noSteps: true })}</div>`).join('') : emptyBox(all.length ? 'No open or upcoming vote here' : 'No votes yet', 'New votes appear here as soon as they are added in the admin space.');
        root.querySelector('#vclosed').hidden = !cl.length; root.querySelector('#vclosed .grid').innerHTML = cl.map(v => `<div id="vi-${esc(v.id)}">${voteCard(v)}</div>`).join('');
        tickCountdowns(root.querySelector('#vlist'));
      };
      const drawShows = () => {
        const shows = D.votes.shows || [];
        if (S.t !== 'musicshow' || !shows.length) { root.querySelector('#shows').innerHTML = ''; return; }
        const td = new Intl.DateTimeFormat('en-US', { timeZone: KST, weekday: 'long' }).format(new Date());
        const cols = ['digital', 'album', 'votes', 'video', 'broadcast', 'other'].filter(k => shows.some(s => s.weights?.[k]));
        root.querySelector('#shows').innerHTML = `<div class="section-head"><div><h2>Music shows this week</h2><p>Weekly shows, their voting app and how the winner is scored.</p></div></div>
          <div class="table-wrap"><table class="data"><thead><tr><th>Show</th><th>Day (KST)</th><th>Voting app</th>${cols.map(c => `<th class="n">${c[0].toUpperCase() + c.slice(1)} %</th>`).join('')}<th>Music sites counted</th></tr></thead><tbody>
          ${shows.map(s => `<tr ${s.day === td ? 'class="sel"' : ''}><td><b>${esc(s.name)}</b><div class="tiny mute">${esc(s.channel || '')}</div></td><td>${esc(s.day || '')}${s.day === td ? ' <span class="pill" style="color:var(--neon)">Today</span>' : ''}</td>
            <td>${safeUrl(s.vote_app_url) ? `<a href="${esc(s.vote_app_url)}" target="_blank" rel="noopener" style="color:var(--neon)">${esc(s.vote_app || 'App')} ↗</a>` : esc(s.vote_app) || '<span class="todo-flag">To be added</span>'}</td>
            ${cols.map(c => `<td class="n">${esc(s.weights?.[c] || '—')}</td>`).join('')}<td class="small">${esc(s.platforms || '') || '<span class="todo-flag">To be added</span>'}</td></tr>`).join('')}</tbody></table></div>
          <p class="tiny mute" style="margin-top:8px">${cols.length ? `Numbers are % of the total score. ${D.votes.weights_checked ? 'Checked ' + esc(D.votes.weights_checked) + '. ' : ''}${D.votes.weights_source ? 'Source: ' + esc(D.votes.weights_source) : ''}` : 'Score weights will be added from official broadcaster notices.'}</p>`;
      };
      const all3 = () => { press(); drawLeft(); drawCal(); drawList(); drawShows(); };
      root.querySelector('#vtype').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; S.t = b.dataset.t; store.set('vt.type', S.t); all3(); };
      root.querySelector('#vview').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; S.v = b.dataset.v; store.set('vt.view', S.v); press(); drawCal(); };
      root.querySelector('.vcal-nav').onclick = e => { const b = e.target.closest('[data-nav]'); if (!b) return; const n = +b.dataset.nav;
        if (S.v === 'week') S.wk = n ? addD(S.wk, 7 * n) : mondayOf(today);
        else { if (!n) S.mk = today.slice(0, 7); else { const [y, m] = S.mk.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + n, 1)); S.mk = d.toISOString().slice(0, 7); } }
        drawCal(); };
      root.addEventListener('click', e => { const a = e.target.closest('a[href^="#vi-"],a[href^="#vs-"]'); if (!a) return; e.preventDefault();
        const t = root.querySelector(a.getAttribute('href')); if (!t) return; if (t.closest('#vclosed')) root.querySelector('#vclosed').open = true;
        t.scrollIntoView({ behavior: 'smooth', block: 'start' }); t.classList.add('flash'); setTimeout(() => t.classList.remove('flash'), 1400); });
      bindVoteChecks(root);
      all3();
    },
  };
}
