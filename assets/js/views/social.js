import { D, esc, safeUrl, asset, member, PLATFORMS, ago, fmtDate, LOCAL_TZ, getBias, heart, inkOf } from '../core.js';

// Official embeds are loaded only for posts added without text or media, so nothing is ever made up.
const EMBED_JS = { x: 'https://platform.twitter.com/widgets.js', instagram: 'https://www.instagram.com/embed.js', tiktok: 'https://www.tiktok.com/embed.js' };
function embedHtml(p) {
  if (p.platform === 'x') return `<blockquote class="twitter-tweet" data-theme="dark" data-dnt="true"><a href="${esc(p.url.replace('x.com', 'twitter.com'))}">View post on X</a></blockquote>`;
  if (p.platform === 'instagram') return `<blockquote class="instagram-media" data-instgrm-permalink="${esc(p.url)}" style="background:#fff;border-radius:12px;min-width:0;width:100%;margin:0"><a href="${esc(p.url)}">View post on Instagram</a></blockquote>`;
  if (p.platform === 'tiktok') { const id = (p.url.match(/video\/(\d+)/) || [])[1]; return id ? `<blockquote class="tiktok-embed" cite="${esc(p.url)}" data-video-id="${id}" style="margin:0;max-width:100%"><a href="${esc(p.url)}">View on TikTok</a></blockquote>` : ''; }
  return '';
}
function loadEmbeds(root) {
  const need = new Set([...root.querySelectorAll('[data-embed]')].map(e => e.dataset.embed));
  need.forEach(pl => {
    if (pl === 'x' && window.twttr?.widgets) return window.twttr.widgets.load(root);
    if (pl === 'instagram' && window.instgrm) return window.instgrm.Embeds.process();
    if (!EMBED_JS[pl] || document.querySelector(`script[src="${EMBED_JS[pl]}"]`)) return;
    const s = document.createElement('script'); s.src = EMBED_JS[pl]; s.async = true; document.body.appendChild(s);
  });
}
export function postCard(p) {
  const pl = PLATFORMS[p.platform] || PLATFORMS.other;
  const media = (p.media || []).map(asset).filter(Boolean);
  const mem = (p.members || []).map(member).filter(Boolean);
  const bare = !p.text && !media.length;
  const emb = bare ? embedHtml(p) : '';
  return `<article class="card post">
    <div class="spread"><div class="row" style="gap:10px"><span class="plat" style="background:${pl[1]}">${esc(pl[2])}</span>
      <div><b class="small">${esc(pl[0])}</b><div class="tiny mute">${p.date ? `<time datetime="${esc(p.date)}" title="${esc(fmtDate(new Date(p.date), LOCAL_TZ))}">${ago(p.date)}</time>` : ''}</div></div></div>
      <a class="btn ghost sm" href="${esc(p.url)}" target="_blank" rel="noopener">Open ↗</a></div>
    ${p.text ? `<p class="post-text">${esc(p.text)}</p>` : ''}
    ${media.length ? `<div class="post-media">${media.slice(0, 4).map(m => `<img src="${esc(m)}" alt="" loading="lazy">`).join('')}</div>` : ''}
    ${emb ? `<div data-embed="${esc(p.platform)}" style="margin-top:12px">${emb}</div>` : bare ? `<p class="small mute" style="margin-top:10px">Open the post to see it on ${esc(pl[0])}.</p>` : ''}
    ${mem.length ? `<div class="row" style="margin-top:10px;gap:6px">${mem.map(m => `<a class="pill" href="#member-${esc(m.id)}" style="color:${inkOf(m.color)}">${esc(m.stage_name)}${heart(m.id)}</a>`).join('')}</div>` : ''}
  </article>`;
}
export const latestPosts = n => D.allPosts.slice(0, n);
export function mountPosts(root) { loadEmbeds(root); }

export function page() {
  const plats = ['x', 'instagram', 'tiktok', 'youtube'].map(k => [k, PLATFORMS[k][0], D.allPosts.filter(p => p.platform === k).length]);
  const socials = (D.site.socials || []).filter(s => safeUrl(s.url));
  return {
    title: 'Social updates',
    html: `<div class="page-head"><div><p class="kicker">Official accounts</p><h1>Social updates</h1>
        <p>The latest official posts on X, Instagram, TikTok and YouTube, newest first. Each card links to the original post.</p></div>
        ${socials.length ? `<div class="row">${socials.map(s => `<a class="btn ghost sm" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join('')}</div>` : ''}</div>
      <div class="toolbar"><div class="chips" id="plats" style="padding:0"><button class="chip" data-pl="all" aria-pressed="true">All <span class="mute">${D.allPosts.length}</span></button>
        ${plats.map(([k, l, n]) => `<button class="chip" data-pl="${k}" aria-pressed="false">${l} <span class="mute">${n}</span></button>`).join('')}</div>
        <select id="pmem" aria-label="Member"><option value="">All members</option>${D.memberList.map(m => `<option value="${esc(m.id)}">${esc(m.stage_name)}</option>`).join('')}</select></div>
      <div id="pbias"></div><div class="posts" id="plist"></div>`,
    mount(root) {
      let pl = 'all';
      const draw = () => {
        const m = root.querySelector('#pmem').value;
        const l = D.allPosts.filter(p => (pl === 'all' || p.platform === pl) && (!m || p.members.includes(m)));
        const b = member(getBias()), mine = b && !m ? l.filter(p => p.members.includes(b.id)).slice(0, 3) : [];
        root.querySelector('#pbias').innerHTML = mine.length ? `<div class="section-head"><h2>Latest from ${esc(b.stage_name)} <span class="heart">♥</span></h2></div><div class="posts" style="margin-bottom:20px">${mine.map(postCard).join('')}</div><div class="section-head"><h2>All posts</h2></div>` : '';
        root.querySelector('#plist').innerHTML = l.length ? l.map(postCard).join('')
          : `<div class="empty"><b>${D.allPosts.length ? 'No post matches these filters' : 'No posts yet'}</b>${D.allPosts.length ? 'Try another platform or member.' : 'Posts appear here when they are added from their link in the admin space, or automatically once a feed is connected.'}</div>`;
        loadEmbeds(root);
      };
      root.querySelector('#plats').addEventListener('click', e => { const b = e.target.closest('[data-pl]'); if (!b) return; pl = b.dataset.pl;
        root.querySelectorAll('#plats .chip').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
      root.querySelector('#pmem').addEventListener('input', draw);
      draw();
    },
  };
}
