import { D, esc, asset, safeUrl, photo, debutDay, fmtKey, fmtTime, LOCAL_TZ, KST, ICON, member, getBias, heart, store, todayKey, addDays, diffDays,
  fromKey, nextYearly, short, num, ago, generalNotices, alertItems, countdownText, dayKeyIn } from '../core.js';
import { memberCarousel, mountCarousel } from './carousel.js';
import { allEvents, upcoming, evRow, bindEventClicks, birthdayList, birthdayCard, cat as evCat, CATS } from './calendar.js';
import { activeTasks, sortTasks, isDone, checkRow, bindChecks } from './todo.js';
import { videoCard, bindVideoClicks, latestOfficial, latestPerformances } from './videos.js';
import { latestPosts, postCard, mountPosts } from './social.js';
import { openVotes, voteCard, bindVoteChecks } from './voting.js';
import { priorityGoals, activeGoals, goalCard, goalCurrent } from './streaming.js';
import { series, summary } from './status.js';
import { tipsFor, tipCard, sectionHead, emptyBox } from './hub.js';
import { openBiasChooser, lastUpdatedText } from '../overlays.js';

const QUICK = [['support', 'Support', 'Coordination hub', ICON.support], ['todo', 'Fan To-Do', 'Daily tasks', ICON.todo], ['voting', 'Voting', 'Open votes', ICON.vote],
  ['goals', 'Goals', 'Streaming goals', ICON.goal], ['calendar', 'Calendar', 'Every activity', ICON.calendar], ['members', 'Members', 'Profiles', ICON.members],
  ['videos', 'Videos', 'MVs & fancams', ICON.videos], ['social', 'Social', 'Official posts', ICON.social], ['status', 'Status', 'Stats', ICON.chart],
  ['streaming', 'Streaming', 'Platforms', ICON.music], ['album', 'Album', 'Releases', ICON.album], ['guides', 'Guides', 'How to support', ICON.guides]];
const MINI_FILTERS = [['all', 'All'], ['shows', 'Shows', ['musicshow', 'performance', 'live', 'interview']], ['anniv', 'Anniversaries', ['birthday', 'anniversary']], ['votes', 'Votes & events', ['voting', 'vote_deadline', 'release', 'comeback', 'official', 'fan', 'concert']]];

function alertBar() {
  if (D.site.home?.alert_bar === false) return '';
  const dismissed = store.get('alertbar.off', '');
  const v = openVotes().filter(x => x.closes && new Date(x.closes) - Date.now() < 48 * 36e5)[0];
  const pinned = alertItems().find(a => a.source === 'admin' && a.pinned);
  const item = v ? { id: 'v-' + v.id + v.closes, text: `🗳 ${v.show}${v.title ? ' · ' + v.title : ''} — ends in <span class="cd" data-cd="${esc(v.closes)}"></span>`, href: safeUrl(v.vote_url) || '#voting', label: v.app ? `Vote on ${v.app}` : 'Vote now', ext: !!safeUrl(v.vote_url) }
    : pinned ? { id: 'n-' + pinned.id, text: `🔔 ${esc(pinned.title)}`, href: pinned.link || '#notices', label: pinned.link_label || 'Open', ext: /^https?:/.test(pinned.link || '') } : null;
  if (!item || dismissed === item.id) return '';
  return `<div class="alert-bar" data-id="${esc(item.id)}"><span class="grow">${item.text}</span><a class="btn sm" href="${esc(item.href)}" ${item.ext ? 'target="_blank" rel="noopener"' : ''}>${esc(item.label)} ↗</a><button class="icon-btn" data-dismiss aria-label="Dismiss">${ICON.close}</button></div>`;
}

function biasCorner() {
  const b = member(getBias());
  if (!b) return `<section class="card" style="background:radial-gradient(90% 120% at 100% 0%,#ff3d6e22,transparent 60%),var(--card)">
    <div class="spread" style="flex-wrap:wrap"><div><p class="kicker" style="color:var(--hot)">Personalise the site</p><h2>Choose your bias ♥</h2><p class="small mute" style="margin-top:6px">See her fancams, posts, birthday and events first. Nothing else is hidden.</p></div>
    <button class="btn" data-bias-open>Choose your bias</button></div>
    <div class="row" style="margin-top:14px;gap:8px">${D.memberList.map(m => `<button class="avatar" data-bias-open title="${esc(m.stage_name)}" style="--c:${esc(m.color)};padding:0;background:none;cursor:pointer">${photo(m.photo, m.stage_name, { letter: m.stage_name[0], color: m.color, note: '' })}</button>`).join('')}</div></section>`;
  const mine = v => (v.members || []).includes(b.id);
  const cams = D.allVideos.filter(v => mine(v) && v.category === 'fancam').slice(0, 4), vids = D.allVideos.filter(v => mine(v) && v.category !== 'fancam').slice(0, 4);
  const posts = D.allPosts.filter(p => p.members.includes(b.id)).slice(0, 2), photos = (b.gallery || []).slice(-4).reverse(), pcs = (b.photocards || []).slice(-4).reverse();
  const evs = upcoming(3, e => (e.members || []).includes(b.id));
  const bd = b.birthday ? nextYearly(b.birthday) : null, days = bd ? diffDays(todayKey(KST), bd) : null;
  return `<section class="card" style="--c:${esc(b.color)};border-color:color-mix(in srgb,${esc(b.color)} 40%,transparent);background:radial-gradient(90% 120% at 100% 0%,color-mix(in srgb,${esc(b.color)} 16%,transparent),transparent 60%),var(--card)">
    <div class="spread" style="flex-wrap:wrap"><div class="row" style="flex-wrap:nowrap"><div class="avatar" style="width:64px;height:64px">${photo(b.photo, b.stage_name, { letter: b.stage_name[0], color: b.color, note: '' })}</div>
      <div><p class="kicker" style="color:var(--hot);margin:0">Your bias ♥</p><h2>${esc(b.stage_name)}</h2></div></div>
      <div class="row"><span class="pill">🎂 ${bd ? (days === 0 ? 'Birthday today! 🎉' : `Birthday in <b class="cd" style="margin-left:4px">D-${days}</b>`) : 'Birthday to add'}</span><a class="btn ghost sm" href="#member-${esc(b.id)}">Profile</a><button class="btn ghost sm" data-bias-open>Change</button></div></div>
    ${evs.length ? `<h3 style="margin:16px 0 4px">Her upcoming events</h3><div data-evs>${evs.map(e => evRow(e)).join('')}</div>` : ''}
    ${cams.length ? `<h3 style="margin:16px 0 8px">Latest fancams</h3><div class="hscroll">${cams.map(videoCard).join('')}</div>` : ''}
    ${vids.length ? `<h3 style="margin:16px 0 8px">Her videos</h3><div class="hscroll">${vids.map(videoCard).join('')}</div>` : ''}
    ${photos.length ? `<h3 style="margin:16px 0 8px">Latest photos</h3><div class="gallery">${photos.map(p => `<a href="#member-${esc(b.id)}" style="border-radius:14px;overflow:hidden;aspect-ratio:3/4">${photo(p.image, p.caption || b.stage_name)}</a>`).join('')}</div>` : ''}
    ${pcs.length ? `<h3 style="margin:16px 0 8px">Photocards</h3><div class="pcards">${pcs.map(p => `<a class="pcard" href="#member-${esc(b.id)}">${photo(p.image, p.name || '')}</a>`).join('')}</div>` : ''}
    ${posts.length ? `<h3 style="margin:16px 0 8px">Her posts</h3><div class="posts">${posts.map(postCard).join('')}</div>` : ''}
    ${!evs.length && !cams.length && !vids.length && !photos.length && !pcs.length && !posts.length ? '<p class="small mute" style="margin-top:12px">Her fancams, videos, photos and posts will appear here as soon as they are added.</p>' : ''}
  </section>`;
}

function onThisDay() {
  if (D.site.home?.show_on_this_day === false) return '';
  const t = todayKey(KST), [y, m, d] = t.split('-').map(Number);
  const monthAgo = (() => { const dt = new Date(Date.UTC(y, m - 2, d)); return dt.getUTCDate() === d ? dt.toISOString().slice(0, 10) : ''; })();
  const yearsAgo = [1, 2, 3].map(n => `${y - n}-${t.slice(5)}`);
  const vKey = v => v.published ? dayKeyIn(new Date(v.published), KST) : '';
  const pick = keys => [...D.allVideos.filter(v => keys.includes(vKey(v))).map(v => ({ v })), ...allEvents().filter(e => !e.auto && keys.includes(e.allDay ? e.date : dayKeyIn(e.start, KST))).map(e => ({ e }))];
  const groups = [...yearsAgo.map((k, i) => [`${i + 1} year${i ? 's' : ''} ago today`, pick([k])]), ['A month ago today', monthAgo ? pick([monthAgo]) : []]].filter(g => g[1].length);
  if (!groups.length) return '';
  return `<section class="section" id="otd">${sectionHead('📅 On this day', '', '')}${groups.map(([label, items]) => `<h3 style="margin:10px 0 8px">${label}</h3>
    <div class="hscroll">${items.map(x => x.v ? videoCard(x.v) : `<div class="card" data-ev="${esc(x.e.id)}" role="button" tabindex="0" style="cursor:pointer">${evRow(x.e).replace('class="ev"', 'class="ev" style="border:0;padding:0"')}</div>`).join('')}</div>`).join('')}</section>`;
}

function rail() {
  const today = todayKey(KST);
  const bd = birthdayList().find(b => b.next);
  const milestone = upcoming(20, e => e.cat === 'anniversary')[0];
  const todays = allEvents().filter(e => (e.allDay ? e.date <= today && e.endKey >= today : dayKeyIn(e.start, KST) === today));
  const yt = (D.stats.songs || []).map(s => ({ s, sm: summary(series(s, 'youtube')) })).filter(x => x.sm);
  const ytDaily = yt.reduce((a, x) => a + (x.sm.daily || 0), 0);
  const g = priorityGoals()[0] || activeGoals()[0];
  const gc = g ? goalCurrent(g) : null;
  const notices = generalNotices().slice(0, 2);
  const tips = tipsFor('home'); const tip = tips.length ? tips[Math.floor(Date.now() / 864e5) % tips.length] : null;
  return `<aside class="home-rail">
    <div class="card">
      ${bd ? `<a class="mini-row" href="#member-${esc(bd.m.id)}"><div class="avatar" style="--c:${esc(bd.m.color)};width:40px;height:40px">${photo(bd.m.photo, '', { letter: bd.m.stage_name[0], color: bd.m.color, note: '' })}</div><div style="flex:1"><b>🎂 ${esc(bd.m.stage_name)}’s birthday${heart(bd.m.id)}</b><div class="tiny mute">${fmtKey(bd.next, { day: 'numeric', month: 'long' })}</div></div><b class="cd">${bd.days === 0 ? 'Today' : 'D-' + bd.days}</b></a>`
        : '<div class="mini-row"><span>🎂</span><div style="flex:1" class="small mute">Member birthdays to add</div></div>'}
      ${milestone ? `<div class="mini-row" data-ev="${esc(milestone.id)}" role="button" tabindex="0" style="cursor:pointer"><span>🎉</span><div style="flex:1"><b>${esc(milestone.title)}</b><div class="tiny mute">${fmtKey(milestone.date, { day: 'numeric', month: 'long', year: 'numeric' })}</div></div><b class="cd">D-${diffDays(today, milestone.date)}</b></div>` : ''}
    </div>
    <div class="card"><div class="spread"><h3>📅 Today · ${todays.length}</h3><a class="small" href="#calendar" style="color:var(--neon)">Calendar →</a></div>
      ${todays.length ? todays.slice(0, 4).map(e => `<div class="mini-row" data-ev="${esc(e.id)}" role="button" tabindex="0" style="cursor:pointer"><span class="pill" style="color:${evCat(e.cat)[2]}">${e.allDay ? 'All day' : fmtTime(e.start, KST) + ' KST'}</span><span class="small" style="flex:1;font-weight:600">${esc(e.title)}</span></div>`).join('') : '<p class="small mute" style="margin-top:6px">Nothing scheduled today.</p>'}</div>
    <div class="card"><h3>📈 Since yesterday</h3>
      <div class="mini-row"><span class="small mute" style="flex:1">MV views (all MVs)</span><b class="${yt.length ? 'up' : 'mute'}">${yt.length ? '+' + short(ytDaily) : '—'}</b></div>
      ${g && gc?.value != null ? `<a class="mini-row" href="#goals"><span class="small" style="flex:1">🎯 <b>${num(Math.max(0, (+g.target || 0) - gc.value))}</b> to go until ${esc(g.song)} hits ${short(+g.target)}</span></a>` : ''}
      <a class="small" href="#status" style="color:var(--neon);font-weight:700">All stats →</a></div>
    ${activeGoals().length ? `<div class="card"><div class="spread"><h3>🎯 Community goals</h3><a class="small" href="#goals" style="color:var(--neon)">All →</a></div>${(priorityGoals().length ? priorityGoals() : activeGoals()).slice(0, 3).map(x => { const c = goalCurrent(x), p = c.value != null && +x.target ? Math.min(100, c.value / +x.target * 100) : 0;
      return `<div class="goal" style="margin-top:12px"><div class="spread small"><b>${esc(x.song)}</b><span class="mute">${short(+x.target)} · ${c.value != null ? p.toFixed(0) + '%' : '—'}</span></div><div class="bar" style="margin:6px 0 0;height:10px"><div style="width:${p}%"></div></div></div>`; }).join('')}</div>` : ''}
    <div class="card" id="miniCal"></div>
    ${notices.length ? `<div class="card"><div class="spread"><h3>📣 Notices</h3><a class="small" href="#notices" style="color:var(--neon)">All →</a></div>${notices.map(n => `<a class="mini-row" href="#notices"><div><b class="small">${esc(n.title)}</b><div class="tiny mute">${n.date ? ago(n.date) : ''}</div></div></a>`).join('')}</div>` : ''}
    ${tip ? `<div>${tipCard(tip)}</div>` : ''}
  </aside>`;
}

function drawMiniCal(box, S) {
  const today = todayKey(LOCAL_TZ), [y, m] = S.cursor.split('-').map(Number);
  const first = `${y}-${String(m).padStart(2, '0')}-01`, start = addDays(first, -fromKey(first).getUTCDay());
  const f = MINI_FILTERS.find(x => x[0] === S.f), ok = e => S.f === 'all' || f[2].includes(e.cat);
  const map = {}; allEvents().filter(ok).forEach(e => { const k = e.allDay ? e.date : dayKeyIn(e.start, LOCAL_TZ); (map[k] ||= []).push(e); });
  const list = upcoming(5, ok);
  box.innerHTML = `<div class="spread"><h3>Upcoming</h3><a class="small" style="color:var(--neon)" href="#calendar">Full calendar →</a></div>
    <div class="chips" style="margin-top:8px">${MINI_FILTERS.map(([k, l]) => `<button class="chip" style="min-height:32px;font-size:.76rem" data-mf="${k}" aria-pressed="${S.f === k}">${l}</button>`).join('')}</div>
    <div class="spread" style="margin:4px 0 8px"><button class="icon-btn" style="width:34px;height:34px" data-mn="-1" aria-label="Previous month">${ICON.left}</button><b class="small">${fmtKey(first, { month: 'long', year: 'numeric' })}</b><button class="icon-btn" style="width:34px;height:34px" data-mn="1" aria-label="Next month">${ICON.right}</button></div>
    <div class="minical">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<span>${d}</span>`).join('')}${Array.from({ length: 42 }, (_, i) => { const k = addDays(start, i), ev = map[k] || [];
      return `<button class="${+k.slice(5, 7) !== m ? 'o' : ''} ${k === today ? 't' : ''}" data-mday="${k}" aria-label="${fmtKey(k)}${ev.length ? ', ' + ev.length + ' events' : ''}">${+k.slice(8)}${ev.length ? `<i>${ev.slice(0, 3).map(e => `<b style="background:${evCat(e.cat)[2]}"></b>`).join('')}</i>` : ''}</button>`; }).join('')}</div>
    <div id="miniList" style="margin-top:10px">${S.day ? (map[S.day] || []).map(e => evRow(e)).join('') || `<p class="small mute">No event on ${fmtKey(S.day, { day: 'numeric', month: 'short' })}.</p>` : list.map(e => evRow(e)).join('') || '<p class="small mute">No upcoming event.</p>'}</div>
    <a class="btn ghost sm" style="margin-top:10px" href="${new URL('calendar.ics', location.href).href.replace(/^https?:/, 'webcal:')}">📅 Subscribe to calendar</a>`;
}

export function page() {
  const g = D.site.group || {}, dd = debutDay(), hero = asset(D.site.hero_image);
  const tasks = sortTasks(activeTasks()), doneN = tasks.filter(isDone).length;
  const votes = openVotes(), goals = priorityGoals();
  const official = latestOfficial(8), perf = latestPerformances(6), posts = latestPosts(4);
  const upd = lastUpdatedText();
  return {
    title: '',
    html: `${alertBar()}
    <section class="hero compact">
      <div class="hero-media ${hero ? '' : 'ph'}">${hero ? `<img class="media-img" src="${esc(hero)}" alt="A2O LITE" fetchpriority="high">` : ''}</div>
      ${hero ? (D.site.hero_credit ? `<span class="tiny hero-ph-note" style="color:#fff9">${esc(D.site.hero_credit)}</span>` : '') : '<span class="ph-note hero-ph-note">Group photo to add</span>'}
      <div class="hero-body">
        <p class="kicker">${esc(g.tagline || '')}</p>
        <h1>A2O <span>LITE</span></h1>
        <div class="hero-meta">
          ${dd ? `<span class="stat-chip"><b class="neon">D+${dd}</b> since debut</span>` : ''}
          ${g.debut_date ? `<span class="stat-chip">Debut <b>${esc(fmtKey(g.debut_date, { day: 'numeric', month: 'short', year: 'numeric' }))}</b></span>` : ''}
          <span class="stat-chip"><b>${D.memberList.length}</b> members</span>
          ${upd ? `<span class="stat-chip">Updated <b>${esc(upd)}</b></span>` : ''}
        </div>
        <div class="row" style="margin-top:6px"><a class="btn" href="#todo">Today’s to-do · ${doneN}/${tasks.length}</a><a class="btn ghost" href="#support">Support hub</a><a class="btn ghost" href="#calendar">Calendar</a></div>
      </div>
    </section>

    <section class="section" style="margin-top:28px">${sectionHead('The members', 'members', 'All profiles', 'Swipe, drag or use the arrows — tap a member for her profile.')}${memberCarousel('homecar')}</section>

    <div class="home-cols">
      <div class="home-main">
        <section class="card" id="homeTasks">${sectionHead('✅ To do today', 'support', 'Support', `${doneN} of ${tasks.length} done`)}
          <div class="progress" style="margin:-4px 0 6px"><div style="width:${tasks.length ? doneN / tasks.length * 100 : 0}%"></div></div>
          ${tasks.length ? tasks.slice(0, 6).map(checkRow).join('') : emptyBox('No tasks yet', 'Votes and streaming tasks will appear here.')}
          ${tasks.length > 6 ? `<a class="small" href="#todo" style="color:var(--neon);font-weight:700;display:inline-block;margin-top:10px">+${tasks.length - 6} more tasks →</a>` : ''}</section>

        <section class="section" id="homeVotes">${sectionHead('🗳 Votes open now', 'voting', 'All votes')}
          ${votes.length ? `<div class="grid g2">${votes.slice(0, 4).map(v => voteCard(v, { compact: true })).join('')}</div>` : emptyBox('No open vote right now', 'New votes appear here with a countdown.')}</section>

        <section class="section">${sectionHead('🎧 Streaming priorities', 'streaming', 'Streaming')}
          <div class="card glow"><div class="spread" style="flex-wrap:wrap"><div><p class="kicker">Focus song</p><h2 style="font-size:1.5rem">${esc(D.streaming.focus_song || '—')}</h2></div>
            <div class="row">${(D.streaming.platforms || []).slice(0, 3).map(p => safeUrl(p.stream_url) ? `<a class="btn sm ${p.id === 'youtube' ? 'ghost' : ''}" href="${esc(p.stream_url)}" target="_blank" rel="noopener">${p.id === 'youtube' ? 'Watch MV' : 'Open ' + esc(p.name)} ↗</a>` : '').join('')}</div></div></div>
          ${goals.length ? `<div class="grid g2" style="margin-top:14px">${goals.slice(0, 2).map(goalCard).join('')}</div>` : ''}</section>

        <section class="section" id="biasCorner">${biasCorner()}</section>

        ${onThisDay()}

        <section class="section" id="homeVideos"><div class="section-head"><h2>🎬 Latest videos</h2><a href="#videos">Video library →</a></div>
          <div class="chips" id="hvTabs">${[['all', 'All'], ['mv', 'MV'], ['perf', 'Performances'], ['fancam', 'Fancams'], ['shorts', 'Shorts']].map(([k, l], i) => `<button class="chip" data-hv="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div>
          <div id="hvList"></div></section>

        <section class="section" id="homePerf">${sectionHead('🎤 Latest performances', 'videos-musicshow', 'All stages')}
          ${perf.length ? `<div class="hscroll">${perf.map(videoCard).join('')}</div>` : emptyBox('No performances yet', 'Music show stages and performance videos will appear here.')}</section>

        <section class="section" id="homePosts">${sectionHead('💬 Latest official posts', 'social', 'Social updates')}
          ${posts.length ? `<div class="posts">${posts.map(postCard).join('')}</div>` : emptyBox('No posts yet', 'Official posts appear here once they are added or a feed is connected.')}</section>
      </div>
      ${rail()}
    </div>

    <section class="section">${sectionHead('Upcoming birthdays', 'calendar-birthdays', 'All birthdays')}
      ${birthdayList().filter(b => b.next).length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">${birthdayList().filter(b => b.next).slice(0, 6).map(birthdayCard).join('')}</div>` : emptyBox('Birthdays to add', 'Member birthdays will appear here with a countdown once they are filled in.')}</section>

    <section class="section">${sectionHead('Quick access', '', '')}<div class="quick">${QUICK.map(([k, t, s, ic]) => `<a href="#${k}">${ic}<div><b>${t}</b><span>${s}</span></div></a>`).join('')}</div></section>`,
    mount(root) {
      const stop = mountCarousel(root.querySelector('#homecar'));
      bindEventClicks(root);
      bindChecks(root.querySelector('#homeTasks'), () => {
        const all = activeTasks(), n = all.filter(isDone).length;
        root.querySelector('#homeTasks .section-head p').textContent = `${n} of ${all.length} done`;
        root.querySelector('#homeTasks .progress div').style.width = (all.length ? n / all.length * 100 : 0) + '%';
        const cta = root.querySelector('.hero .btn'); if (cta) cta.textContent = `Today’s to-do · ${n}/${all.length}`;
      });
      bindVoteChecks(root.querySelector('#homeVotes'));
      bindVideoClicks(root);
      mountPosts(root.querySelector('#homePosts'));
      root.addEventListener('click', e => {
        if (e.target.closest('[data-bias-open]')) return openBiasChooser();
        const d = e.target.closest('[data-dismiss]'); if (d) { const bar = d.closest('.alert-bar'); store.set('alertbar.off', bar.dataset.id); bar.remove(); }
      });
      // latest videos tabs
      const hv = k => {
        const l = k === 'mv' ? D.allVideos.filter(v => v.category === 'mv') : k === 'perf' ? latestPerformances(12) : k === 'fancam' ? D.allVideos.filter(v => ['fancam', 'groupcam'].includes(v.category)) : k === 'shorts' ? D.allVideos.filter(v => v.category === 'shorts') : official.length ? D.allVideos : [];
        root.querySelector('#hvList').innerHTML = l.length ? `<div class="hscroll">${l.slice(0, 10).map(videoCard).join('')}</div>` : emptyBox('No videos yet', 'New uploads from the official YouTube channels are added automatically.');
      };
      root.querySelector('#hvTabs').onclick = e => { const b = e.target.closest('[data-hv]'); if (!b) return; root.querySelectorAll('#hvTabs .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); hv(b.dataset.hv); };
      hv('all');
      // mini calendar
      const S = { cursor: todayKey(LOCAL_TZ), f: 'all', day: '' }, box = root.querySelector('#miniCal');
      drawMiniCal(box, S);
      box.addEventListener('click', e => {
        const t = e.target.closest('[data-mf],[data-mn],[data-mday]'); if (!t) return;
        if (t.dataset.mf) S.f = t.dataset.mf;
        if (t.dataset.mn) { const [y, m] = S.cursor.split('-').map(Number); S.cursor = new Date(Date.UTC(y, m - 1 + +t.dataset.mn, 1)).toISOString().slice(0, 10); S.day = ''; }
        if (t.dataset.mday) S.day = S.day === t.dataset.mday ? '' : t.dataset.mday;
        drawMiniCal(box, S);
      });
      return stop;
    },
  };
}
