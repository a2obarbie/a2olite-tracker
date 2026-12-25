import { D, esc, member, VIDEO_CATS, vcat, thumbOf, openPlayer, fmtDate, LOCAL_TZ, ago, ICON, getBias, heart, inkOf } from '../core.js';

const dur = s => !s ? '' : s >= 3600 ? `${s / 3600 | 0}:${String(s % 3600 / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`;
export function videoCard(v) {
  const c = vcat(v.category);
  const mem = (v.members || []).map(member).filter(Boolean);
  return `<button class="vcard" data-vid="${esc(v.id)}" aria-label="Play ${esc(v.title)}">
    <div class="vthumb"><img src="${esc(thumbOf(v))}" alt="" loading="lazy" decoding="async">
      <div class="play"><span>${ICON.play}</span></div>${v.seconds ? `<span class="dur">${dur(v.seconds)}</span>` : ''}</div>
    <h3>${esc(v.title)}</h3>
    <div class="meta"><span class="pill" style="color:${c[2]}"><i></i>${esc(c[1])}</span>
      ${mem.map(m => `<span style="color:${inkOf(m.color)};font-weight:700">${esc(m.stage_name)}${heart(m.id)}</span>`).join(' ')}</div>
    <div class="meta">${esc(v.channel || '')}${v.published ? ` · <time datetime="${esc(v.published)}">${ago(v.published)}</time>` : ''}</div>
  </button>`;
}
export function bindVideoClicks(root) {
  root.addEventListener('click', e => { const b = e.target.closest('[data-vid]'); if (!b) return; const v = D.allVideos.find(x => x.id === b.dataset.vid); if (v) openPlayer(v); });
}
const OFFICIAL = ['mv', 'performance', 'practice', 'behind', 'interview', 'entertainment', 'shorts', 'other'];
export const latestOfficial = n => D.allVideos.filter(v => OFFICIAL.includes(v.category) && v.channel_type !== 'musicshow').slice(0, n);
export const latestPerformances = n => D.allVideos.filter(v => ['performance', 'musicshow', 'practice'].includes(v.category)).slice(0, n);

export function page(arg) {
  const counts = Object.fromEntries(VIDEO_CATS.map(([k]) => [k, D.allVideos.filter(v => v.category === k).length]));
  return {
    title: 'Videos',
    html: `<div class="page-head"><div><p class="kicker">Official content library</p><h1>Videos & fancams</h1>
        <p>Music videos, stages, fancams and more, played from YouTube. New uploads from the official and music show channels are added automatically.</p></div></div>
      <div id="biasRow"></div>
      <div class="chips" id="vcats" aria-label="Category"><button class="chip" data-cat="all" aria-pressed="true">All <span class="mute">${D.allVideos.length}</span></button>
        ${VIDEO_CATS.map(([k, l, c]) => `<button class="chip" data-cat="${k}" aria-pressed="false"><i style="background:${c}"></i>${l} <span class="mute">${counts[k]}</span></button>`).join('')}</div>
      <div class="toolbar">
        <input type="search" id="vq" placeholder="Search titles…" aria-label="Search videos">
        <select id="vmem" aria-label="Member"><option value="">All members</option>${D.memberList.map(m => `<option value="${esc(m.id)}">${esc(m.stage_name)}</option>`).join('')}</select>
        <select id="vdate" aria-label="Published"><option value="">Any date</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 3 months</option><option value="365">Last year</option></select>
        <select id="vsort" aria-label="Sort"><option value="new">Newest first</option><option value="old">Oldest first</option></select>
      </div>
      <p class="small mute" id="vcount"></p>
      <div class="vgrid" id="vlist" style="margin-top:12px"></div>
      <div style="text-align:center;margin-top:24px"><button class="btn ghost" id="vmore" hidden>Show more</button></div>`,
    mount(root) {
      const S = { cat: VIDEO_CATS.some(c => c[0] === arg) ? arg : 'all', limit: 24 };
      root.querySelectorAll('#vcats .chip').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.cat === S.cat)));
      const b = member(getBias());
      if (b) { const mine = D.allVideos.filter(v => (v.members || []).includes(b.id)).slice(0, 8);
        root.querySelector('#biasRow').innerHTML = mine.length ? `<section style="margin-bottom:22px"><div class="section-head"><h2>${esc(b.stage_name)} <span class="heart">♥</span> first</h2><a href="#member-${esc(b.id)}">Her profile →</a></div><div class="hscroll">${mine.map(videoCard).join('')}</div></section>` : ''; }
      const $ = s => root.querySelector(s);
      function list() {
        const q = $('#vq').value.trim().toLowerCase(), m = $('#vmem').value, days = +$('#vdate').value, sort = $('#vsort').value;
        let l = D.allVideos.filter(v => (S.cat === 'all' || v.category === S.cat) && (!m || (v.members || []).includes(m))
          && (!q || String(v.title).toLowerCase().includes(q)) && (!days || (v.published && Date.now() - new Date(v.published) < days * 864e5)));
        if (sort === 'old') l = l.reverse();
        return l;
      }
      function draw() {
        const l = list();
        $('#vcount').textContent = `${l.length} video${l.length === 1 ? '' : 's'}`;
        $('#vlist').innerHTML = l.length ? l.slice(0, S.limit).map(videoCard).join('')
          : `<div class="empty" style="grid-column:1/-1"><b>${D.allVideos.length ? 'No video matches these filters' : 'No videos yet'}</b>${D.allVideos.length ? 'Try another member, category or date.' : 'Videos appear after the first automatic update, or when one is added from its YouTube link in the admin space.'}</div>`;
        $('#vmore').hidden = l.length <= S.limit;
      }
      $('#vcats').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; S.cat = b.dataset.cat; S.limit = 24;
        root.querySelectorAll('#vcats .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
      ['#vq', '#vmem', '#vdate', '#vsort'].forEach(s => $(s).addEventListener('input', () => { S.limit = 24; draw(); }));
      $('#vmore').onclick = () => { S.limit += 24; draw(); };
      bindVideoClicks(root);
      draw();
    },
  };
}
