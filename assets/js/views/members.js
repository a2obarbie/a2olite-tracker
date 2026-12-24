import { D, esc, asset, photo, toAdd, member, fmtKey, nextYearly, diffDays, todayKey, KST, openModal, getBias, setBias, heart } from '../core.js';
import { photocardsBlock, bindPhotocards, pcSets, magazinesOf, magCard } from './extras.js';
import { memberCarousel, mountCarousel } from './carousel.js';
import { videoCard, bindVideoClicks } from './videos.js';
import { postCard, mountPosts } from './social.js';

export function listPage() {
  return {
    title: 'Members',
    html: `<div class="page-head"><div><p class="kicker">${D.memberList.length} members</p><h1>Meet A2O LITE</h1>
        <p>Swipe or drag the carousel, then tap a member to open her full profile.</p></div></div>
      ${memberCarousel()}
      <section class="section"><div class="section-head"><h2>All members</h2></div>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr))">${D.memberList.map(m => `
          <a class="card hover row" href="#member-${esc(m.id)}" style="--c:${esc(m.color)};flex-wrap:nowrap">
            <div class="avatar">${photo(m.photo, m.stage_name, { letter: m.stage_name[0], color: m.color, note: '' })}</div>
            <div><b style="font-size:1.05rem">${esc(m.stage_name)}${heart(m.id)}</b>${m.native_name ? ` <span class="mute small">${esc(m.native_name)}</span>` : ''}
              <div class="small mute">${[m.position_confirmed && m.position ? m.position : '', m.nationality, ageOf(m) != null ? ageOf(m) + ' years old' : ''].filter(Boolean).map(esc).join(' · ')}</div>
              <span class="small" style="color:${esc(m.color)};font-weight:700">View profile →</span></div></a>`).join('')}</div></section>`,
    mount: root => mountCarousel(root.querySelector('.carousel')),
  };
}

// International age, computed from the birth date (Korean date), so it updates by itself every birthday.
export function ageOf(m) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.birthday || '')) return null;
  const [y, mo, d] = todayKey(KST).split('-').map(Number), [by, bm, bd] = m.birthday.split('-').map(Number);
  return y - by - ((mo < bm || (mo === bm && d < bd)) ? 1 : 0);
}

const TABS = [['overview', 'Overview'], ['photos', 'Photos'], ['fancams', 'Fancams'], ['videos', 'Videos'], ['posts', 'Posts'], ['photocards', 'Photocards'], ['magazines', 'Magazines']];

export function memberPage(id) {
  const m = member(id);
  if (!m) return { title: 'Member not found', html: `<div class="empty"><b>Member not found</b><a href="#members" style="color:var(--neon)">See all members</a></div>` };
  const idx = D.memberList.indexOf(m), prev = D.memberList[(idx - 1 + D.memberList.length) % D.memberList.length], next = D.memberList[(idx + 1) % D.memberList.length];
  const mine = v => (v.members || []).includes(m.id);
  const data = {
    photos: m.gallery || [], photocards: m.photocards || [], magazines: magazinesOf(m.id),
    pcCount: pcSets().reduce((n, s) => n + (s.cards || []).filter(c => c.member === m.id).length, 0),
    fancams: D.allVideos.filter(v => mine(v) && v.category === 'fancam'),
    videos: D.allVideos.filter(v => mine(v) && v.category !== 'fancam'),
    posts: D.allPosts.filter(p => p.members.includes(m.id)),
  };
  const bdNext = m.birthday ? nextYearly(m.birthday) : null;
  const fact = (label, val) => `<div class="fact"><span>${label}</span><b>${val || toAdd()}</b></div>`;
  return {
    title: m.stage_name,
    html: `<a class="small" href="#members" style="color:var(--neon);font-weight:700">← All members</a>
      <section class="mhero" style="--c:${esc(m.color)};margin-top:12px">
        <div class="mhero-photo">${photo(m.cover || m.photo, m.stage_name, { letter: m.stage_name[0], color: m.color, note: 'Main photo to add' })}</div>
        <div><p class="kicker" style="color:${esc(m.color)}">A2O LITE</p>
          <h1>${esc(m.stage_name)}<small>${m.native_name ? esc(m.native_name) + ' · ' : ''}${m.full_name ? esc(m.full_name) : 'Full name: ' + toAdd()}</small></h1>
          <div class="facts">${fact('Birth date · Age', m.birthday ? `${esc(fmtKey(m.birthday, { day: 'numeric', month: 'long', year: 'numeric' }))}${ageOf(m) != null ? `<span class="small mute" style="display:block">${ageOf(m)} years old</span>` : ''}` : '')}
            ${fact('Nationality', esc(m.nationality))}
            ${fact('Position', m.position_confirmed && m.position ? esc(m.position) : '<span class="mute">Not officially confirmed</span>')}
            ${fact('Next birthday', bdNext ? `<span class="cd">${diffDays(todayKey(KST), bdNext) === 0 ? 'Today!' : 'D-' + diffDays(todayKey(KST), bdNext)}</span>` : '')}</div>
        </div>
      </section>
      <div class="tabs" role="tablist" aria-label="${esc(m.stage_name)} profile sections" style="--c:${esc(m.color)}">
        ${TABS.map(([k, l], i) => `<button role="tab" id="tab-${k}" aria-controls="panel" aria-selected="${i === 0}" data-tab="${k}">${l}${k !== 'overview' ? `<span>${k === 'photocards' ? data.photocards.length + data.pcCount : data[k].length}</span>` : ''}</button>`).join('')}</div>
      <div id="panel" role="tabpanel"></div>
      <div class="mnav"><a class="btn ghost" href="#member-${esc(prev.id)}">← ${esc(prev.stage_name)}</a><a class="btn ghost" href="#member-${esc(next.id)}">${esc(next.stage_name)} →</a></div>`,
    mount(root) {
      const panel = root.querySelector('#panel');
      const empty = (what, how) => `<div class="empty"><b>No ${what} yet</b>${how}</div>`;
      const R = {
        overview: () => `<div class="grid split">
          <div class="card"><h2 style="margin-bottom:6px">Profile</h2><dl class="info-table" style="margin:0">
            ${[['Stage name', esc(m.stage_name)], ['Native name', esc(m.native_name)], ['Full name', esc(m.full_name)],
              ['Birth date', m.birthday ? esc(fmtKey(m.birthday, { day: 'numeric', month: 'long', year: 'numeric' })) : ''], ['Age', ageOf(m) != null ? `${ageOf(m)} years old` : ''], ['Nationality', esc(m.nationality)],
              ['Position', m.position_confirmed && m.position ? esc(m.position) : '<span class="mute">Not officially confirmed</span>']]
              .map(([k, v]) => `<div class="info-row"><dt>${k}</dt><dd>${v || toAdd()}</dd></div>`).join('')}</dl></div>
          <div class="card"><h2 style="margin-bottom:12px">Signature</h2>${asset(m.signature) ? `<div class="signature"><img src="${esc(asset(m.signature))}" alt="${esc(m.stage_name)} signature"></div>` : `<div style="aspect-ratio:2/1;border-radius:14px;overflow:hidden">${photo('', '', { color: m.color, note: 'Signature to add' })}</div>`}</div>
          <div class="card" style="grid-column:1/-1"><h2 style="margin-bottom:10px">Biography</h2>${m.bio ? `<p style="white-space:pre-line;color:#d3dbd4;max-width:75ch">${esc(m.bio)}</p>` : toAdd('Biography to add')}</div>
          <div class="card" style="grid-column:1/-1"><h2 style="margin-bottom:10px">Facts & trivia</h2>${(m.facts || []).length ? `<ul style="margin:0;padding-left:1.2rem;line-height:1.8;color:#d3dbd4">${m.facts.map(f => `<li>${esc(typeof f === 'string' ? f : f.text)}${f.source ? ` <span class="tiny mute">(${esc(f.source)})</span>` : ''}</li>`).join('')}</ul>` : toAdd('Facts to add')}</div></div>`,
        photos: () => data.photos.length ? `<div class="gallery">${data.photos.map((p, i) => `<button data-photo="${i}" aria-label="Open photo ${i + 1}"><img src="${esc(asset(p.image))}" alt="${esc(p.caption || m.stage_name)}" loading="lazy"></button>`).join('')}</div>`
          : empty('photos', 'Official photos will be added from the admin space.'),
        fancams: () => data.fancams.length ? `<div class="vgrid">${data.fancams.map(videoCard).join('')}</div>` : empty('fancams', 'Fancams appear automatically after each update, or can be added from a YouTube link.'),
        videos: () => data.videos.length ? `<div class="vgrid">${data.videos.map(videoCard).join('')}</div>` : empty('videos', 'Videos tagged with this member will appear here.'),
        posts: () => data.posts.length ? `<div class="posts">${data.posts.map(postCard).join('')}</div>` : empty('posts', 'Posts tagged with this member will appear here.'),
        photocards: () => `${data.pcCount ? photocardsBlock(m.id) : ''}${data.photocards.length ? `<div class="pcards" style="margin-top:14px">${data.photocards.map((p, i) => `<div><button class="pcard" data-pc="${i}" style="border:0;padding:0;width:100%;background:none"><img src="${esc(asset(p.image))}" alt="${esc(p.name || 'Photocard')}" loading="lazy"></button>
            <p class="small" style="margin-top:6px;font-weight:700">${esc(p.name || '')}</p><p class="tiny mute">${esc(p.release || '')}</p></div>`).join('')}</div>` : ''}${!data.pcCount && !data.photocards.length ? empty('photocards', 'Photocards will be added from the admin space.') : ''}
          <p class="small" style="margin-top:12px"><a href="#photocards-${esc(m.id)}" style="color:var(--neon);font-weight:700">Full photocard collection →</a></p>`,
        magazines: () => data.magazines.length ? `<div class="mag-grid">${data.magazines.map(magCard).join('')}</div>` : empty('magazine covers', 'Magazine covers featuring this member will appear here.'),
      };
      const show = k => {
        root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === k)));
        panel.innerHTML = `<div class="tab-panel">${R[k]()}</div>`;
        if (k === 'posts') mountPosts(panel);
      };
      bindPhotocards(panel); 
      root.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) show(b.dataset.tab); });
      root.querySelector('.tabs').addEventListener('keydown', e => {
        if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
        const bs = [...root.querySelectorAll('[data-tab]')], i = bs.findIndex(b => b.getAttribute('aria-selected') === 'true');
        const n = bs[(i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length]; n.focus(); show(n.dataset.tab);
      });
      panel.addEventListener('click', e => {
        const ph = e.target.closest('[data-photo],[data-pc]'); if (!ph) return;
        const item = ph.dataset.photo != null ? data.photos[+ph.dataset.photo] : data.photocards[+ph.dataset.pc];
        openModal(`<div class="lightbox"><img src="${esc(asset(item.image))}" alt=""></div><p class="small mute" style="margin-top:10px">${esc(item.caption || item.name || '')}${item.source ? ' · Source: ' + esc(item.source) : ''}</p>`, { wide: true });
      });
      bindVideoClicks(panel);
      show('overview');
    },
  };
}
