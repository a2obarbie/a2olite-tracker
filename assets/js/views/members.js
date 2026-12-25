import { D, esc, asset, thumb, photo, toAdd, member, fmtKey, nextYearly, diffDays, todayKey, KST, openModal, getBias, setBias, heart } from '../core.js';
import { photocardsBlock, bindPhotocards, pcSets, magazinesOf, magCard, bindMagazines } from './extras.js';
import { memberCarousel, mountCarousel } from './carousel.js';
import { videoCard, bindVideoClicks } from './videos.js';
import { postCard, mountPosts } from './social.js';

export function listPage() {
  return {
    title: 'Members',
    html: `<div class="page-head"><div><p class="kicker">${D.memberList.length} members</p><h1>Meet A2O LITE</h1>
        <p>Swipe or drag the carousel, then tap a member to open her full profile.</p></div></div>
      ${memberCarousel()}`,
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


// ---- profile tags: zodiac signs are worked out from the birth date; others come from the admin (Members > Profile tags)
const ZODIAC = [['Capricorn', '♑', 120], ['Aquarius', '♒', 219], ['Pisces', '♓', 320], ['Aries', '♈', 420], ['Taurus', '♉', 521], ['Gemini', '♊', 621], ['Cancer', '♋', 722], ['Leo', '♌', 823], ['Virgo', '♍', 923], ['Libra', '♎', 1023], ['Scorpio', '♏', 1122], ['Sagittarius', '♐', 1222], ['Capricorn', '♑', 1231]];
const CNY = { 2000: '0205', 2001: '0124', 2002: '0212', 2003: '0201', 2004: '0122', 2005: '0209', 2006: '0129', 2007: '0218', 2008: '0207', 2009: '0126', 2010: '0214', 2011: '0203', 2012: '0123', 2013: '0210', 2014: '0131', 2015: '0219' };
const ANIMALS = [['Rat', '🐀'], ['Ox', '🐂'], ['Tiger', '🐅'], ['Rabbit', '🐇'], ['Dragon', '🐉'], ['Snake', '🐍'], ['Horse', '🐎'], ['Goat', '🐐'], ['Monkey', '🐒'], ['Rooster', '🐓'], ['Dog', '🐕'], ['Pig', '🐖']];
function profileTags(m) {
  const out = [];
  if (m.birthday && /^\d{4}-\d{2}-\d{2}$/.test(m.birthday)) {
    const y = +m.birthday.slice(0, 4), md = +m.birthday.slice(5, 7) * 100 + +m.birthday.slice(8, 10);
    // Chinese zodiac: lunar new year and the solar term Ipchun (about 4 Feb) can give different animals for
    // births in late January / February — in that case the tag is left out rather than guessed.
    if (CNY[y]) { const lunar = md < +CNY[y] ? y - 1 : y, ipchun = md < 204 ? y - 1 : md > 205 ? y : null;
      if (ipchun === lunar) { const a = ANIMALS[((lunar - 2008) % 12 + 12) % 12]; out.push({ label: 'Chinese zodiac', value: a[0], icon: a[1] }); } }
    // Western sign: left out within a day of a sign change (the exact change moves by a day from year to year)
    const z = ZODIAC.find(z => md < z[2]) || ZODIAC[0], cusp = ZODIAC.some(z => Math.abs(md - z[2]) <= 1 || Math.abs(md - (z[2] - 1)) <= 1);
    if (!cusp) out.push({ label: 'Zodiac sign', value: z[0], icon: z[1] });
  }
  (m.tags || []).filter(t => t && t.value).forEach(t => out.push(t));
  return out;
}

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
    html: `<a class="mp-back" href="#members">← All members</a>
      <section class="mp" style="--c:${esc(m.color)}">
        <div class="mp-left"><span class="mp-v">A2O LITE · MEMBER PROFILE · ${String(D.memberList.indexOf(m) + 1).padStart(2, '0')}/${String(D.memberList.length).padStart(2, '0')}</span>
          <div class="mp-photo">${photo(m.cover || m.photo, m.stage_name, { letter: m.stage_name[0], color: m.color, note: 'Main photo to add' })}</div></div>
        <div class="mp-right">
          <div class="mp-top">
            <div class="mp-id"><h1 class="mp-name">${esc(m.stage_name)}${m.native_name ? `<sup>${esc(m.native_name)}</sup>` : ''}${heart(m.id)}</h1>
              <p class="mp-full">${m.full_name ? esc(m.full_name) : 'Full name: ' + toAdd()}</p>
              <div class="mp-tags">${profileTags(m).map(t => `<div class="mp-tag"><span class="mp-tag-l">${esc(t.label)}</span><span class="mp-tag-box">${esc(t.icon || '◆')}</span><b>${esc(t.value)}</b></div>`).join('')}</div></div>
            <div class="mp-mini">${photo(m.photo, '', { letter: m.stage_name[0], color: m.color, note: '', size: 't' })}</div>
          </div>
          <div class="mp-mid"><div class="mp-logo">a2o lite</div>${D.site.group?.description ? `<p>${esc(D.site.group.description)}</p>` : ''}
            <div class="mp-facts"><span><em>Born</em>${m.birthday ? esc(fmtKey(m.birthday, { day: 'numeric', month: 'short', year: 'numeric' })) + (ageOf(m) != null ? ` · ${ageOf(m)} y.o.` : '') : toAdd()}</span>
              <span><em>From</em>${esc(m.nationality) || toAdd()}</span>
              <span><em>Position</em>${m.position_confirmed && m.position ? esc(m.position) : '<i class="mute">Not confirmed</i>'}</span>
              ${bdNext ? `<span><em>Birthday</em>${diffDays(todayKey(KST), bdNext) === 0 ? 'Today!' : 'D-' + diffDays(todayKey(KST), bdNext)}</span>` : ''}
              <button class="bias-toggle ${getBias() === m.id ? 'on' : ''}" id="biasToggle" style="--c:${esc(m.color)}">${getBias() === m.id ? '♥ My bias' : '♡ Set as my bias'}</button></div></div>
          <nav class="mp-strip" aria-label="Other members">${D.memberList.filter(x => x.id !== m.id).map(x => `<a href="#member-${esc(x.id)}" style="--c:${esc(x.color)}"><span class="mp-strip-l">${esc(x.stage_name)}</span><span class="mp-strip-p">${photo(x.photo, x.stage_name, { letter: x.stage_name[0], color: x.color, note: '', size: 't' })}</span></a>`).join('')}</nav>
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
          <div class="card" style="grid-column:1/-1"><h2 style="margin-bottom:10px">Biography</h2>${m.bio ? `<p style="white-space:pre-line;color:var(--ink2);max-width:75ch">${esc(m.bio)}</p>` : toAdd('Biography to add')}</div>
          <div class="card" style="grid-column:1/-1"><h2 style="margin-bottom:10px">Facts & trivia</h2>${(m.facts || []).length ? `<ul style="margin:0;padding-left:1.2rem;line-height:1.8;color:var(--ink2)">${m.facts.map(f => `<li>${esc(typeof f === 'string' ? f : f.text)}${f.source ? ` <span class="tiny mute">(${esc(f.source)})</span>` : ''}</li>`).join('')}</ul>` : toAdd('Facts to add')}</div></div>`,
        photos: () => data.photos.length ? `<div class="gallery">${data.photos.map((p, i) => `<button data-photo="${i}" aria-label="Open photo ${i + 1}"><img src="${esc(thumb(p.image))}" alt="${esc(p.caption || m.stage_name)}" loading="lazy" decoding="async"></button>`).join('')}</div>`
          : empty('photos', 'Official photos will be added from the admin space.'),
        fancams: () => data.fancams.length ? `<div class="vgrid">${data.fancams.map(videoCard).join('')}</div>` : empty('fancams', 'Fancams appear automatically after each update, or can be added from a YouTube link.'),
        videos: () => data.videos.length ? `<div class="vgrid">${data.videos.map(videoCard).join('')}</div>` : empty('videos', 'Videos tagged with this member will appear here.'),
        posts: () => data.posts.length ? `<div class="posts">${data.posts.map(postCard).join('')}</div>` : empty('posts', 'Posts tagged with this member will appear here.'),
        photocards: () => `${data.pcCount ? photocardsBlock(m.id) : ''}${data.photocards.length ? `<div class="pcards" style="margin-top:14px">${data.photocards.map((p, i) => `<div><button class="pcard" data-pc="${i}" style="border:0;padding:0;width:100%;background:none"><img src="${esc(thumb(p.image))}" alt="${esc(p.name || 'Photocard')}" loading="lazy" decoding="async"></button>
            <p class="small" style="margin-top:6px;font-weight:700">${esc(p.name || '')}</p><p class="tiny mute">${esc(p.release || '')}</p></div>`).join('')}</div>` : ''}${!data.pcCount && !data.photocards.length ? empty('photocards', 'Photocards will be added from the admin space.') : ''}
          <p class="small" style="margin-top:12px"><a href="#photocards-${esc(m.id)}" style="color:var(--neon);font-weight:700">Full photocard collection →</a></p>`,
        magazines: () => data.magazines.length ? `<div class="mag-grid">${data.magazines.map(g => magCard(g, m.id)).join('')}</div>` : empty('magazine covers', 'Magazine covers featuring this member will appear here.'),
      };
      const show = k => {
        root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === k)));
        panel.innerHTML = `<div class="tab-panel">${R[k]()}</div>`;
        if (k === 'posts') mountPosts(panel);
      };
      bindPhotocards(panel); bindMagazines(panel);
      root.querySelector('#biasToggle').onclick = () => { setBias(getBias() === m.id ? 'all' : m.id); };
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
