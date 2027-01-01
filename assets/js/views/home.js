// Home: small member photos, latest stage (+ its fancams + latest MV), folded latest videos and posts.
// Right column: highlights, votes closing soon, upcoming calendar, notices.
import { D, esc, asset, thumb, safeUrl, photo, debutDay, fmtKey, fmtTime, LOCAL_TZ, KST, ICON, store, todayKey, addDays, diffDays,
  fromKey, ago, generalNotices, dayKeyIn, thumbOf, openPlayer, vcat, getBias, heart, biasFirst, inkOf, ytId, onColor } from '../core.js';
import { allEvents, upcoming, evRow, bindEventClicks, birthdayList, cat as evCat } from './calendar.js';
import { videoCard, bindVideoClicks } from './videos.js';
import { latestPosts, postCard, mountPosts } from './social.js';
import { openVotes, voteStatus, sortVotes } from './voting.js';
import { emptyBox } from './hub.js';
import { platformInfo } from './todo.js';

const MINI_FILTERS = [['all', 'All'], ['shows', 'Shows', ['musicshow', 'performance', 'live', 'interview']], ['anniv', 'Anniversaries', ['birthday', 'anniversary']], ['votes', 'Votes & events', ['voting', 'vote_deadline', 'release', 'comeback', 'official', 'fan', 'concert']]];

// ---------- latest stage + its fancams ----------
// A "stage" is a music show / performance video. Its fancams are found by the broadcast date code in the title (e.g. 261129),
// or failing that, fancams posted within 3 days after the stage.
const dateCode = t => (String(t).match(/(?:^|\D)(2\d[01]\d[0-3]\d)(?!\d)/) || [])[1] || '';
// Manual choice from the admin (Site settings > Home page > Latest stage): a pinned video and/or a title of your own.
function pinned() {
  const c = D.site.home?.stage || {}, id = ytId(c.video || '');
  if (!id) return null;
  let v = D.allVideos.find(x => x.id === id);
  if (!v) { v = { id, title: c.title || 'A2O LITE stage', channel: c.label || '', published: c.date ? c.date + 'T12:00:00+09:00' : '', category: 'musicshow', members: [], manualPin: true }; D.allVideos.unshift(v); }
  return { ...v, title: c.title || v.title, channel: c.label || v.channel, published: c.date ? c.date + 'T12:00:00+09:00' : v.published, pinned: true };
}
function stages() {
  const notStage = /full ?cam|풀캠|playlist|모음|compilation|\.zip|stage ?mix|교차편집|full episode|full ver|ep\.?\s?\d+|episode/i;
  const c = D.site.home?.stage || {}, pin = pinned();
  let auto = D.allVideos.filter(v => !v.manualPin && ['musicshow', 'performance'].includes(v.category) && !notStage.test(v.title));
  if (pin) auto = auto.filter(v => v.id !== pin.id);
  else if (c.title && auto[0]) auto[0] = { ...auto[0], title: c.title, channel: c.label || auto[0].channel };
  return [...(pin ? [pin] : []), ...auto].slice(0, 8);
}
// Fancams shown next to the stage: the ones picked in the admin for the pinned stage ("Fancams from this stage"),
// otherwise simply the latest fancams — automatic matching by title was not reliable enough.
function fancamsOf(st) {
  const picked = st.pinned ? (D.site.home?.stage?.fancams || []).map(ytId).filter(Boolean).map(id => D.allVideos.find(v => v.id === id) || (D.allVideos.push({ id, title: 'Fancam', category: 'fancam', members: [], manualPin: true }), D.allVideos.at(-1))) : [];
  if (picked.length) return { picked: true, list: picked.slice(0, 6) };
  const latest = D.allVideos.filter(v => !v.manualPin && ['fancam', 'groupcam'].includes(v.category))
    .sort((x, y) => String(y.published || '').localeCompare(String(x.published || '')));
  return { picked: false, list: biasFirst(latest.slice(0, 12)).slice(0, 6) };
}
const thumbBtn = (v, big = false) => `<button class="vcard" data-vid="${esc(v.id)}" aria-label="Play ${esc(v.title)}">
  <div class="vthumb"><img src="${esc(thumbOf(v))}" alt="" loading="lazy"><div class="play"><span>${ICON.play}</span></div></div>
  ${big ? '' : `<h3 style="font-size:.8rem;margin-top:6px">${esc((v.members || []).map(id => D.memberList.find(m => m.id === id)?.stage_name).filter(Boolean).join(', ') || v.title)}</h3>`}</button>`;
// colours chosen in the admin (Home page > Latest stage text colours); label text turns black or white to stay readable
function stageColors() {
  const h = D.site.home || {}, t = h.stage_title_color, l = h.stage_label_color;
  return `${t ? `--st-title:${t};` : ''}${l ? `--st-label:${l};--st-label-ink:${onColor(l)};` : ''}`;
}
function stageBlock(i) {
  const list = stages(), mv = D.allVideos.find(v => v.category === 'mv');
  if (!list.length && !mv) return emptyBox('No stage yet', 'The latest music show stage and its fancams will appear here after the automatic update.');
  const st = list[i], fc = st ? fancamsOf(st) : { picked: false, list: [] }, cams = fc.list;
  return `<div class="stage">
    ${st ? `<div class="stage-main"><button class="vcard" data-vid="${esc(st.id)}" aria-label="Play ${esc(st.title)}"><div class="vthumb"><img src="${esc(thumbOf(st))}" alt="" loading="lazy"><div class="play"><span>${ICON.play}</span></div>
      <div class="stage-cap" style="${stageColors()}"><span class="pill stage-pill">${esc(st.channel || vcat(st.category)[1])}${st.published ? ' · ' + fmtKey(dayKeyIn(new Date(st.published), KST), { day: 'numeric', month: 'short' }) : ''}</span><b>${esc(st.title)}</b></div></div></button></div>` : ''}
    <div class="stage-side">
      <div class="spread"><h3 class="small">${fc.picked ? 'Fancams from this stage' : 'Latest fancams'}</h3><a class="small" href="#videos-fancam" style="color:var(--neon)">All ›</a></div>
      ${cams.length ? `<div class="stage-cams">${cams.slice(0, 4).map(v => thumbBtn(v)).join('')}</div>` : '<p class="small mute" style="margin:6px 0 10px">No fancam yet.</p>'}
      ${mv ? `<div class="spread" style="margin-top:12px"><h3 class="small">Latest MV</h3><a class="small" href="#videos-mv" style="color:var(--neon)">MV ›</a></div>
        <button class="vcard mv-row" data-vid="${esc(mv.id)}"><div class="vthumb"><img src="${esc(thumbOf(mv))}" alt="" loading="lazy"></div><span class="small" style="font-weight:600">${esc(mv.title)}</span></button>` : ''}
    </div></div>`;
}

// ---------- right column ----------
function highlights() {
  const today = todayKey(KST), b = getBias(), all = birthdayList().filter(x => x.next);
  const bdBias = all.find(x => x.m.id === b), bdNext = [...all].sort((x, y) => x.days - y.days).find(x => x.m.id !== b);
  const ms = upcoming(20, e => e.cat === 'anniversary')[0];
  const bdRow = bd => `<a class="mini-row" href="#member-${esc(bd.m.id)}"><div class="avatar" style="--c:${esc(bd.m.color)};width:36px;height:36px">${photo(bd.m.photo, '', { letter: bd.m.stage_name[0], color: bd.m.color, note: '', size: 't' })}</div><span style="flex:1"><b>🎂 ${esc(bd.m.stage_name)}’s birthday</b>${heart(bd.m.id)}</span><b class="cd">${bd.days === 0 ? 'Today' : 'D-' + bd.days}</b></a>`;
  const todays = allEvents().filter(e => (e.allDay ? e.date <= today && e.endKey >= today : dayKeyIn(e.start, KST) === today));
  return `<div class="card">
    ${bdBias ? bdRow(bdBias) : ''}${bdNext ? bdRow(bdNext) : ''}
    ${ms ? `<div class="mini-row" data-ev="${esc(ms.id)}" role="button" tabindex="0" style="cursor:pointer"><span style="flex:1">🎉 <b>${esc(ms.title)}</b></span><b class="cd">D-${diffDays(today, ms.date)}</b></div>` : ''}
    <a class="mini-row" href="#calendar"><span style="flex:1">📅 <b>Today · ${todays.length}</b></span>${todays.slice(0, 2).map(e => `<span class="pill" style="color:${inkOf(e.color || evCat(e.cat)[2])}">${e.allDay ? esc(e.title.slice(0, 14)) : fmtTime(e.start, KST)}</span>`).join('')}<span class="mute">›</span></a>
  </div>`;
}
function votesCard() {
  const l = sortVotes((D.votes.votes || []).filter(v => voteStatus(v) === 'open' && v.closes)).sort((a, b) => a.closes.localeCompare(b.closes)).slice(0, 5);
  const n = openVotes().length;
  return `<div class="card votes-card"><div class="spread"><h3>⏰ Votes closing soon <span class="vc-count">${n}</span></h3><a class="small" href="#voting" style="color:var(--neon)">See all ›</a></div>
    ${l.length ? l.map(v => { const p = platformInfo(v.app_id || 'other'), logo = thumb(v.logo), urgent = new Date(v.closes) - Date.now() < 24 * 36e5, url = safeUrl(v.vote_url);
      return `<div class="vc-row ${urgent ? 'urgent' : ''}">
        <span class="logo" style="background:${p[1]}">${logo ? `<img src="${esc(logo)}" alt="">` : esc((v.app || v.show || '?').slice(0, 2).toUpperCase())}</span>
        <div class="vc-txt"><b>${esc(v.show)}</b>${v.title ? `<span class="vc-sub">${esc(v.title)}</span>` : ''}
          <span class="tiny mute">${esc(v.app || '')}${v.app ? ' · ' : ''}ends ${fmtKey(dayKeyIn(new Date(v.closes), LOCAL_TZ), { day: 'numeric', month: 'short' })}, ${fmtTime(new Date(v.closes), LOCAL_TZ)} your time</span></div>
        <div class="vc-act"><span class="vc-cd cd" data-cd="${esc(v.closes)}"></span>${url ? `<a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener">Vote ↗</a>` : `<a class="btn sm ghost" href="#voting">Details</a>`}</div></div>`; }).join('')
      : '<p class="small mute" style="margin-top:8px">No open vote right now.</p>'}</div>`;
}
function drawMiniCal(box, S) {
  const today = todayKey(LOCAL_TZ), [y, m] = S.cursor.split('-').map(Number);
  const first = `${y}-${String(m).padStart(2, '0')}-01`, start = addDays(first, -fromKey(first).getUTCDay());
  const f = MINI_FILTERS.find(x => x[0] === S.f), ok = e => S.f === 'all' || f[2].includes(e.cat);
  const map = {}; allEvents().filter(ok).forEach(e => { const k = e.allDay ? e.date : dayKeyIn(e.start, LOCAL_TZ); (map[k] ||= []).push(e); });
  const list = upcoming(4, e => ok(e) && e.cat !== 'voting'); // votes already have their own card
  box.innerHTML = `<div class="spread"><h3>Upcoming</h3><a class="small" style="color:var(--neon)" href="#calendar">Full calendar ›</a></div>
    <div class="chips" style="margin-top:8px">${MINI_FILTERS.map(([k, l]) => `<button class="chip" style="min-height:32px;font-size:.76rem" data-mf="${k}" aria-pressed="${S.f === k}">${l}</button>`).join('')}</div>
    <div class="spread" style="margin:4px 0 8px"><button class="icon-btn" style="width:34px;height:34px" data-mn="-1" aria-label="Previous month">${ICON.left}</button><b class="small">${fmtKey(first, { month: 'long', year: 'numeric' })}</b><button class="icon-btn" style="width:34px;height:34px" data-mn="1" aria-label="Next month">${ICON.right}</button></div>
    <div class="minical">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<span>${d}</span>`).join('')}${Array.from({ length: 42 }, (_, i) => { const k = addDays(start, i), ev = map[k] || [];
      return `<button class="${+k.slice(5, 7) !== m ? 'o' : ''} ${k === today ? 't' : ''}" data-mday="${k}" aria-label="${fmtKey(k)}${ev.length ? ', ' + ev.length + ' events' : ''}">${+k.slice(8)}${ev.length ? `<i>${ev.slice(0, 3).map(e => `<b style="background:${e.color || evCat(e.cat)[2]}"></b>`).join('')}</i>` : ''}</button>`; }).join('')}</div>
    <div style="margin-top:10px">${S.day ? (map[S.day] || []).map(e => evRow(e)).join('') || `<p class="small mute">No event on ${fmtKey(S.day, { day: 'numeric', month: 'short' })}.</p>` : list.map(e => evRow(e)).join('') || '<p class="small mute">No upcoming event.</p>'}</div>
    <a class="small" style="color:var(--neon);font-weight:700;display:inline-block;margin-top:8px" href="${new URL('calendar.ics', location.href).href.replace(/^https?:/, 'webcal:')}">📅 Subscribe to calendar</a>`;
}
function alertBar() {
  if (D.site.home?.alert_bar === false) return '';
  const v = openVotes().filter(x => x.closes && new Date(x.closes) - Date.now() < 48 * 36e5).sort((a, b) => a.closes.localeCompare(b.closes))[0];
  if (!v || store.get('alertbar.off', '') === v.id + v.closes) return '';
  const url = safeUrl(v.vote_url);
  return `<div class="alert-bar" data-id="${esc(v.id + v.closes)}"><span class="grow">🗳 ${esc(v.show)}${v.title ? ' · ' + esc(v.title) : ''} — ends in <span class="cd" data-cd="${esc(v.closes)}"></span></span>
    <a class="btn sm" href="${esc(url || '#voting')}" ${url ? 'target="_blank" rel="noopener"' : ''}>${esc(v.app ? 'Vote on ' + v.app : 'Vote now')} ↗</a><button class="icon-btn" data-dismiss aria-label="Dismiss">${ICON.close}</button></div>`;
}

export function page() {
  const g = D.site.group || {}, dd = debutDay(), posts = latestPosts(6);
  const nVideos = D.allVideos.length;
  return {
    title: '',
    html: `
    <div class="home-title">${g.era ? `<p class="era-kicker">${esc(g.era)} ERA</p>` : ''}<h1>${esc(g.name || 'A2O LITE').replace('LITE', '<span>LITE</span>')}${dd ? ` <em>D+${dd}</em>` : ''}</h1>${g.debut_date ? `<p class="small mute">Debut ${esc(g.debut_date.replace(/-/g, '.'))}</p>` : ''}</div>
    <nav class="member-dots" aria-label="Members">${[...D.memberList].sort((x, y) => (y.id === getBias()) - (x.id === getBias())).map(m => `<a href="#member-${esc(m.id)}" class="${m.id === getBias() ? 'is-bias' : ''}" style="--c:${esc(m.color)}" title="${esc(m.stage_name)}">
      <span class="avatar">${photo(m.photo, m.stage_name, { letter: m.stage_name[0], color: m.color, note: '', size: 't' })}${m.id === getBias() ? '<i class="dot-heart">♥</i>' : ''}</span><span class="nm">${esc(m.stage_name)}</span></a>`).join('')}</nav>
    ${alertBar()}
    <div class="home-grid">
      <section class="card hg-stage"><details open><summary class="fold"><h2>Latest stage</h2><span class="stage-nav" id="stageNav"></span></summary><div id="stage">${stageBlock(0)}</div></details></section>
      <aside class="hg-rail">${highlights()}${votesCard()}<div class="card" id="miniCal"></div>
        ${generalNotices().length ? `<div class="card"><div class="spread"><h3>📣 Notices</h3><a class="small" href="#notices" style="color:var(--neon)">All ›</a></div>${generalNotices().slice(0, 2).map(n => `<a class="mini-row" href="#notices"><div><b class="small">${esc(n.title)}</b><div class="tiny mute">${n.date ? ago(n.date) : ''}</div></div></a>`).join('')}</div>` : ''}</aside>
      <div class="hg-fold">
        <section class="card"><details id="foldVideos"><summary class="fold"><h2>Latest videos</h2><span class="mute small">${nVideos}</span></summary>
          <div class="chips" id="hvTabs" style="margin-top:12px">${[...(getBias() ? [['bias', '♥ ' + (D.memberList.find(m => m.id === getBias())?.stage_name || 'Bias')]] : []), ['all', 'All'], ['mv', 'MV'], ['perf', 'Performances'], ['fancam', 'Fancams'], ['shorts', 'Shorts']].map(([k, l], i) => `<button class="chip" data-hv="${k}" aria-pressed="${i === 0}">${l}</button>`).join('')}</div>
          <div id="hvList"></div></details></section>
        <section class="card" id="homePosts"><details><summary class="fold"><h2>Latest official posts</h2><span class="mute small">${D.allPosts.length}</span></summary>
          <div style="margin-top:12px">${posts.length ? `<div class="posts">${posts.map(postCard).join('')}</div><a class="small" href="#social" style="color:var(--neon);font-weight:700">All posts ›</a>` : emptyBox('No posts yet', 'Official posts appear here once they are added.')}</div></details></section>
      </div>
    </div>`,
    mount(root) {
      bindEventClicks(root);
      bindVideoClicks(root);
      // stage arrows
      let si = 0; const n = stages().length;
      const nav = () => { root.querySelector('#stageNav').innerHTML = n > 1 ? `<button class="icon-btn" data-sn="-1" aria-label="Previous stage" ${si === 0 ? 'disabled' : ''}>${ICON.left}</button><span class="small mute">${si + 1}/${n}</span><button class="icon-btn" data-sn="1" aria-label="Next stage" ${si === n - 1 ? 'disabled' : ''}>${ICON.right}</button>` : ''; };
      root.querySelector('#stageNav').addEventListener('click', e => { const b = e.target.closest('[data-sn]'); if (!b) return; e.preventDefault(); e.stopPropagation(); si = Math.max(0, Math.min(n - 1, si + +b.dataset.sn)); root.querySelector('#stage').innerHTML = stageBlock(si); nav(); });
      nav();
      // latest videos tabs (filled when opened)
      const hv = k => {
        const l = k === 'bias' ? D.allVideos.filter(v => (v.members || []).includes(getBias())) : k === 'fancam' ? biasFirst(D.allVideos.filter(v => ['fancam', 'groupcam'].includes(v.category))) : k === 'mv' ? D.allVideos.filter(v => v.category === 'mv') : k === 'perf' ? D.allVideos.filter(v => ['musicshow', 'performance', 'practice'].includes(v.category)) : k === 'fancam' ? D.allVideos.filter(v => ['fancam', 'groupcam'].includes(v.category)) : k === 'shorts' ? D.allVideos.filter(v => v.category === 'shorts') : D.allVideos;
        root.querySelector('#hvList').innerHTML = l.length ? `<div class="hscroll">${l.slice(0, 12).map(videoCard).join('')}</div>` : emptyBox('No videos here yet', '');
      };
      root.querySelector('#hvTabs').onclick = e => { const b = e.target.closest('[data-hv]'); if (!b) return; root.querySelectorAll('#hvTabs .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); hv(b.dataset.hv); };
      hv(getBias() ? 'bias' : 'all');
      root.querySelector('#homePosts details').addEventListener('toggle', e => { if (e.target.open) mountPosts(root.querySelector('#homePosts')); }, { once: true });
      root.addEventListener('click', e => { const d = e.target.closest('[data-dismiss]'); if (d) { const bar = d.closest('.alert-bar'); store.set('alertbar.off', bar.dataset.id); bar.remove(); } });
      const S = { cursor: todayKey(LOCAL_TZ), f: 'all', day: '' }, box = root.querySelector('#miniCal');
      drawMiniCal(box, S);
      box.addEventListener('click', e => {
        const t = e.target.closest('[data-mf],[data-mn],[data-mday]'); if (!t) return;
        if (t.dataset.mf) S.f = t.dataset.mf;
        if (t.dataset.mn) { const [y, m] = S.cursor.split('-').map(Number); S.cursor = new Date(Date.UTC(y, m - 1 + +t.dataset.mn, 1)).toISOString().slice(0, 10); S.day = ''; }
        if (t.dataset.mday) S.day = S.day === t.dataset.mday ? '' : t.dataset.mday;
        drawMiniCal(box, S);
      });
    },
  };
}
