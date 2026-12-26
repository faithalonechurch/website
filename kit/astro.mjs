// What the kit adds to Astro: icons and the link picture made from one file each, a site map,
// and everything the sermon pages need beside themselves.
import './quiet.mjs';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import church from '../church.js';
import { canonical, folder, hasSermons, sermonFiles, wholePages } from './sermons.mjs';
import { sermonStyles, websiteClassesStayOutside } from './sermon-styles.mjs';

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.xml': 'application/xml', '.txt': 'text/plain', '.html': 'text/html' };
const own = (file) => file && fs.existsSync(path.resolve(file)) && path.resolve(file);

function ico(png, size) {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head[6] = size; head[7] = size;
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  return Buffer.concat([head, png]);
}

const MADE = {
  '/favicon.svg': (icon) => (icon.endsWith('.svg') ? fs.readFileSync(icon) : null),
  '/favicon.ico': async (icon) => ico(await sharp(icon, { density: 300 }).resize(48, 48, { fit: 'contain', background: '#0000' }).png().toBuffer(), 48),
  '/apple-touch-icon.png': (icon) => sharp(icon, { density: 600 }).resize(180, 180, { fit: 'contain', background: '#fff' }).flatten({ background: '#fff' }).png().toBuffer(),
  '/share.jpg': async (icon) => {
    const photo = own(church.sharePicture);
    if (church.sharePicture && !photo) throw new Error(`church.js: sharePicture is '${church.sharePicture}', and there is no such file.`);
    if (photo) return sharp(photo).rotate().resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82 }).toBuffer();
    const mark = await sharp(icon, { density: 600 }).resize(360, 360, { fit: 'contain', background: '#0000' }).png().toBuffer();
    return sharp({ create: { width: 1200, height: 630, channels: 3, background: '#fff' } }).composite([{ input: mark }]).jpeg({ quality: 88 }).toBuffer();
  },
};

/** One of the files above, unless the website has its own in public/. */
async function made(name) {
  if (!MADE[name] || fs.existsSync(path.resolve('public' + name))) return null;
  const icon = own(church.icon);
  if (!icon) throw new Error(`church.js: icon is '${church.icon}', and there is no such file.`);
  return MADE[name](icon);
}

/** One file under /sermons/, or null. */
function sermonFile(name) {
  if (!hasSermons()) return null;
  if (wholePages && name === 'styles.css') return Buffer.from(sermonStyles(fs.readFileSync(path.join(folder, 'assets/style.css'), 'utf8')));
  const file = sermonFiles().find(([at]) => at === name)?.[1];
  return file ? fs.readFileSync(file) : null;
}

function html(dir, at = '') {
  return fs.readdirSync(path.join(dir, at), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? html(dir, path.posix.join(at, e.name)) : e.name === 'index.html' ? [at] : []);
}

export default function kit() {
  return {
    name: 'rafters',
    hooks: {
      'astro:config:setup': ({ updateConfig }) => {
        if (hasSermons() && wholePages) updateConfig({ vite: { css: { postcss: { plugins: [websiteClassesStayOutside()] } } } });
      },
      // While working: the same files, made as they are asked for.
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(async (req, res, next) => {
          const url = decodeURIComponent(req.url.split('?')[0]);
          try {
            const body = url.startsWith('/sermons/') && path.extname(url) ? sermonFile(url.slice(9)) : await made(url);
            if (!body) return next();
            res.setHeader('content-type', TYPES[path.extname(url)] || 'application/octet-stream');
            res.end(body);
          } catch (err) { next(err); }
        });
      },
      'astro:build:done': async ({ dir, logger }) => {
        const out = new URL(dir).pathname;
        for (const name of Object.keys(MADE)) {
          const body = await made(name);
          if (body) fs.writeFileSync(path.join(out, name), body);
        }
        if (hasSermons()) {
          for (const [name, file] of sermonFiles()) {
            const to = path.join(out, 'sermons', name);
            fs.mkdirSync(path.dirname(to), { recursive: true });
            fs.copyFileSync(file, to);
          }
          if (wholePages) fs.writeFileSync(path.join(out, 'sermons', 'styles.css'), sermonFile('styles.css'));
          logger.info(`sermons: taken in from ${folder}`);
        } else logger.info(`no sermon pages in ${folder}: the website is built without them`);
        const site = church.url.replace(/\/$/, '');
        // A page that search engines are to know by another address stays out of it.
        const urls = html(out).map((at) => [`${site}/${at ? encodeURI(at) + '/' : ''}`, canonical(`/${at}/`)]).filter(([url, other]) => !other || other === url).map(([url]) => `<url><loc>${url}</loc></url>`);
        if (!fs.existsSync(path.join(out, 'sitemap.xml'))) fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
        if (!fs.existsSync(path.join(out, 'robots.txt'))) fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`);
      },
    },
  };
}
