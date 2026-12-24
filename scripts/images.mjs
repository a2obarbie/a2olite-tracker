// Makes light copies of every uploaded photo, so pages load fast.
// For each file in assets/uploads: a medium WebP (max 1600 px) and a small WebP (max 480 px) in assets/opt/.
// The site uses them automatically (list in data/images.json); originals are never changed.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SRC = 'assets/uploads', OUT = 'assets/opt', LIST = 'data/images.json';
const SIZES = { m: 1600, t: 480 };
const list = JSON.parse(await fs.readFile(LIST, 'utf8').catch(() => '{}'));
await fs.mkdir(OUT, { recursive: true });
const files = (await fs.readdir(SRC).catch(() => [])).filter(f => /\.(png|jpe?g|webp|avif|tiff?)$/i.test(f));
let made = 0, failed = 0;
for (const f of files) {
  const src = `${SRC}/${f}`, base = path.parse(f).name, key = src;
  const st = await fs.stat(src);
  const prev = list[key];
  if (prev && prev.size === st.size && Object.keys(SIZES).every(k => prev[k])) continue; // already done (checkout times change, sizes don't)
  try {
    const entry = { size: st.size };
    for (const [k, w] of Object.entries(SIZES)) {
      const out = `${OUT}/${base}-${k}.webp`;
      await sharp(src, { failOn: 'none' }).rotate().resize({ width: w, height: w, fit: 'inside', withoutEnlargement: true })
        .toColorspace('srgb').webp({ quality: k === 'm' ? 82 : 76, effort: 4 }).toFile(out);
      entry[k] = out;
    }
    list[key] = entry; made++;
  } catch (e) { failed++; console.log('[images] could not convert', f, e.message); }
}
// forget files that were deleted from uploads
for (const k of Object.keys(list)) if (!files.includes(path.basename(k))) {
  for (const s of Object.keys(SIZES)) if (list[k][s]) await fs.rm(list[k][s], { force: true });
  delete list[k];
}
await fs.writeFile(LIST, JSON.stringify(list, null, 1) + '\n');
console.log(`[images] ${made} new, ${failed} failed, ${Object.keys(list).length} total`);
