import { D, esc, safeUrl, photo, fmtKey } from '../core.js';
import { subnav } from './hub.js';

const published = () => (D.guides.guides || []).filter(g => g.published !== false);
const catOf = id => (D.guides.categories || []).find(c => c.id === id);
const updated = g => /^\d{4}-\d{2}-\d{2}/.test(g.updated || '') ? `Updated ${fmtKey(g.updated.slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' })}` : '';

const SECTIONS = { support: ['Support guides', 'How to support A2O LITE: votes, apps, comebacks, music shows, points, fan projects and albums.'],
  streaming: ['Streaming guides', 'How to stream well: Spotify, every platform, YouTube MVs, playlists, new releases, good practices and mistakes to avoid.'],
  site: ['How to use the site', 'Everything about LITE Tracker.'] };
export function hubPage(section) {
  const sec = SECTIONS[section] ? section : '';
  const cats = (D.guides.categories || []).filter(c => !sec || (c.section || 'support') === sec);
  return {
    title: sec ? SECTIONS[sec][0] : 'Guides',
    html: `${sec === 'support' ? subnav('guides-support') : ''}<div class="page-head"><div><p class="kicker">Learn how to support</p><h1>${sec ? SECTIONS[sec][0] : 'Guides & tutorials'}</h1>
        <p>${sec ? SECTIONS[sec][1] : 'Step-by-step guides for voting, streaming and comebacks. New guides are added regularly.'}</p></div></div>
      <div class="seg" style="margin-bottom:14px">${[['', 'All guides'], ['support', 'Support'], ['streaming', 'Streaming'], ['site', 'Site']].map(([k, l]) => `<a href="#guides${k ? '-' + k : ''}" style="padding:7px 14px;border-radius:999px;font-weight:700;font-size:.82rem;${k === sec ? 'background:var(--neon);color:var(--neon-ink)' : 'color:var(--mute)'}">${l}</a>`).join('')}</div>
      <div class="chips">${cats.map(c => `<a class="chip" href="#guides" data-jump="${esc(c.id)}">${esc(c.title)}</a>`).join('')}</div>
      ${cats.map(c => { const gs = published().filter(g => g.category === c.id);
        return `<section class="gcat" id="gc-${esc(c.id)}"><div class="section-head"><div><h2>${esc(c.title)}</h2><p>${esc(c.description || '')}</p></div></div>
          <div class="grid g3">${gs.length ? gs.map(g => `<a class="card gcard" href="#guide-${esc(g.slug)}"><span class="tiny mute">${esc(updated(g))}</span>
            <h3 style="font-size:1.1rem">${esc(g.title)}</h3><p class="small mute">${esc(g.intro || '')}</p><span class="small" style="color:var(--neon);margin-top:auto;font-weight:700">Read guide →</span></a>`).join('')
          : `<div class="card gcard soon"><span class="todo-flag" style="align-self:flex-start">Guide coming soon</span><p class="small mute">This guide hasn't been written yet.</p></div>`}</div></section>`; }).join('')}`,
    mount(root) {
      root.addEventListener('click', e => { const a = e.target.closest('[data-jump]'); if (!a) return; e.preventDefault();
        root.querySelector('#gc-' + a.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    },
  };
}

export function guidePage(slug) {
  const g = published().find(x => x.slug === slug);
  if (!g) return { title: 'Guide not found', html: `<div class="empty"><b>Guide not found</b><a href="#guides" style="color:var(--neon)">Back to all guides</a></div>` };
  const c = catOf(g.category), links = (g.links || []).filter(l => safeUrl(l.url));
  const sib = published().filter(x => x.category === g.category), i = sib.indexOf(g);
  return {
    title: g.title,
    html: `<nav class="crumbs"><a href="#guides">Guides</a><span>/</span><a href="#guides-${esc(c?.section || 'support')}">${esc(SECTIONS[c?.section || 'support']?.[0] || '')}</a><span>/</span><span>${esc(c?.title || '')}</span></nav>
      <article class="prose" style="max-width:860px">
        <h1>${esc(g.title)}</h1><p class="small mute" style="margin-top:10px">${esc(updated(g))}</p>
        ${g.cover ? `<div style="margin-top:20px;border-radius:18px;overflow:hidden;aspect-ratio:16/7">${photo(g.cover, g.title)}</div>` : ''}
        <p style="font-size:1.1rem;color:var(--ink);margin-top:18px">${esc(g.intro || '')}</p>
        <div class="steps">${(g.steps || []).map(s => `<div class="step"><div><h3 style="font-size:1.08rem;margin-top:10px">${esc(s.title || '')}</h3>
          <p>${esc(s.text || '')}</p>${s.image ? `<div class="shot">${photo(s.image, s.title || '')}</div>` : ''}</div></div>`).join('')}</div>
        ${links.length ? `<section class="section"><h2>Useful links</h2><div class="row" style="margin-top:12px">${links.map(l => `<a class="btn ghost sm" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label || l.url)} ↗</a>`).join('')}</div></section>` : ''}
      </article>
      <div class="mnav">${i > 0 ? `<a class="btn ghost" href="#guide-${esc(sib[i - 1].slug)}">← ${esc(sib[i - 1].title)}</a>` : '<span></span>'}
        ${i < sib.length - 1 ? `<a class="btn ghost" href="#guide-${esc(sib[i + 1].slug)}">${esc(sib[i + 1].title)} →</a>` : `<a class="btn ghost" href="#guides">All guides</a>`}</div>`,
  };
}
