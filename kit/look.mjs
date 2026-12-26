// npm run look                      build, measure every page at many widths, take pictures, and say what is broken
// npm run look -- /visit/ /         only these pages
// npm run look -- --no-build        the site as it was last built
// npm run look -- --no-pictures     only build and measure: the quick way to see whether a fault is gone
//
// Pictures and report.md go into look/. What it reports are facts a program can measure, and what it is not
// sure of it leaves out. Whether the website is any good is for you to see in the pictures.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { parse } from 'node-html-parser';
import sharp from 'sharp';
import { inside } from './look-page.mjs';

sharp.concurrency(1);
const args = process.argv.slice(2);
const only = args.filter((a) => a.startsWith('/')).map((a) => a.replace(/\/?$/, '/'));
const DIST = path.resolve('dist'), OUT = path.resolve('look');
const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } };
const PICTURES = !args.includes('--no-pictures');
const began = Date.now();
let lap = began; const spent = {};
const time = (what) => { spent[what] = ((Date.now() - lap) / 1000).toFixed(1); lap = Date.now(); };
// So many tabs at once in the one browser: as the processor allows, and fewer where little memory is free. The browser takes about 300 MB
// with one tab, and each tab more about 200 MB to measure and 300 MB to take pictures. LOOK_TABS=1 sets the number by hand.
let fewer = '';
const tabs = (each, most) => {
  if (Number(process.env.LOOK_TABS)) return Number(process.env.LOOK_TABS);
  const cores = Math.max(2, Math.min(most, os.availableParallelism() - 1)), free = Math.round(process.availableMemory() / 1048576);
  const room = Math.max(1, Math.floor((free - 550) / each));
  if (room < cores) fewer = `, ${room} at a time because ${free} MB of memory is free`;
  return Math.min(cores, room);
};

async function browserMaker() {
  const places = [process.cwd(), import.meta.dirname, process.env.PLAYWRIGHT_DIR].filter(Boolean);
  for (const p of places) {
    try {
      const found = createRequire(path.join(p, 'x.js')).resolve('playwright');
      const mod = await import(pathToFileURL(found).href);
      return mod.chromium || mod.default.chromium;
    } catch { /* the next place */ }
  }
  console.error(`No Playwright here, which is what measures the pages and takes the pictures. Get it once, in this folder:
  npm install --save-dev playwright
  npx playwright install chromium
On a Linux machine or container with no desktop, the second is  npx playwright install --with-deps chromium  (it asks for sudo).
If it is somewhere already, say where: PLAYWRIGHT_DIR=/a/folder npm run look   (the folder that has it in its node_modules).`);
  process.exit(1);
}
const chromium = await browserMaker();

if (!args.includes('--no-build')) {
  const made = spawnSync(process.execPath, [path.join(import.meta.dirname, 'run.mjs'), 'build'], { encoding: 'utf8' });
  if (made.status !== 0) { console.error((made.stdout + made.stderr).split('\n').slice(-40).join('\n')); console.error('\nThe website did not build. Nothing was looked at.'); process.exit(1); }
  time('building');
}

// ---- what can be read from the files ----
const facts = new Map(); // what is wrong -> where
const say = (kind, what, where) => { const k = `${kind}\n${what}`; if (!facts.has(k)) facts.set(k, new Set()); facts.get(k).add(where); };

const walk = (dir) => fs.readdirSync(path.join(DIST, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.posix.join(dir, e.name)) : [path.posix.join(dir, e.name)]));
const files = new Set(walk(''));
const htmlFiles = [...files].filter((f) => f.endsWith('.html'));
const address = (f) => '/' + f.replace(/index\.html$/, '');
const fileFor = (p) => { const f = decodeURI(p).replace(/^\//, ''); return f === '' || f.endsWith('/') ? f + 'index.html' : files.has(f) ? f : files.has(f + '/index.html') ? f + '/index.html' : f; };
const parsed = new Map();
for (const f of htmlFiles) {
  const doc = parse(fs.readFileSync(path.join(DIST, f), 'utf8'), { comment: false });
  parsed.set(f, { ids: new Set(doc.querySelectorAll('[id], a[name]').flatMap((e) => [e.getAttribute('id'), e.getAttribute('name')]).filter(Boolean)), doc });
}
const titles = new Map();
const { default: church } = await import(pathToFileURL(path.resolve('church.js')).href);
for (const [f, { doc }] of parsed) {
  const at = address(f), mine = !at.startsWith('/sermons/');
  if (only.length && !only.includes(at.replace(/\/?$/, '/'))) continue;
  const refs = [];
  for (const e of doc.querySelectorAll('[href], [src], [srcset], [poster], form[action]')) {
    for (const name of ['href', 'src', 'poster', 'action']) if (e.getAttribute(name)) refs.push(e.getAttribute(name));
    for (const part of (e.getAttribute('srcset') || '').split(/,\s+/)) if (part.trim()) refs.push(part.trim().split(/\s+/)[0]);
  }
  for (const m of doc.querySelectorAll('meta[property="og:image"]')) refs.push(m.getAttribute('content'));
  for (let r of refs) {
    if (r === doc.querySelector('link[rel="canonical"]')?.getAttribute('href')) continue;
    if (r.startsWith(church.url)) r = r.slice(church.url.replace(/\/$/, '').length) || '/';
    if (/^([a-z][a-z+.-]*:|\/\/)/i.test(r)) continue;
    const u = new URL(r, 'http://x' + at);
    const to = fileFor(u.pathname);
    if (!files.has(to)) say('Broken links and missing files', u.pathname, at);
    // ChurchKit links a passage to its chapter even where the chapter has no sermon, which only lands at the top of the book.
    else if (u.hash.length > 1 && to.endsWith('.html') && !to.startsWith('sermons/scripture/') && !parsed.get(to).ids.has(decodeURIComponent(u.hash.slice(1)))) say('Broken links and missing files', `${u.pathname}${u.hash}: the page is there, and nothing on it has that id`, at);
  }
  for (const a of doc.querySelectorAll('a')) if (['', '#'].includes(a.getAttribute('href') ?? 'x')) say('Broken links and missing files', `a link that goes nowhere: "${a.text.trim().slice(0, 50)}"`, at);
  if (!mine) continue;
  const title = doc.querySelector('title')?.text.trim();
  if (!title) say('The page itself', 'no <title>', at);
  else if (titles.has(title)) say('The page itself', `the same <title> as another page: "${title}"`, at); else titles.set(title, at);
  if (!doc.querySelector('meta[name="description"]')?.getAttribute('content')) say('The page itself', 'no description for search engines', at);
  if (!doc.querySelector('meta[name="viewport"]')) say('The page itself', 'no <meta name="viewport">: a phone shows it as a small picture of a wide page', at);
  if (!doc.querySelector('html')?.getAttribute('lang')) say('The page itself', '<html> has no lang', at);
  const h1 = doc.querySelectorAll('h1').length;
  if (h1 !== 1) say('The page itself', `${h1} h1 headings where one is expected`, at);
  const html = fs.readFileSync(path.join(DIST, f), 'utf8');
  for (const [, words] of html.replace(/<script(?![^>]*ld\+json)[\s\S]*?<\/script>/g, '').matchAll(/\[\[([^\]]{1,90})/g)) say('Not filled in yet', `[[${words}]]`, at);
}
// Begun from an example: its words, its church's facts and its pictures are about a church that is not this one. What is looked
// for is what a visitor would meet: a sentence that is only in a file, or a photograph that no page shows, is not reported.
if (fs.existsSync('kit/example.json')) {
  const was = JSON.parse(fs.readFileSync('kit/example.json', 'utf8')), left = `Still the example's (${was.name})`;
  if (church.name === was.church) console.log(`church.js names ${was.church}, the church of the example ${was.name}, so its words are taken to be meant. With this church's name there, what is left of the example is listed.\n`);
  else {
    const plain = (t) => t.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ');
    const words = [...(was.facts || []), ...(was.words || [])].map((t) => [t, plain(t)]);
    const shown = new Set();
    for (const [f, { doc }] of parsed) {
      const at = address(f); if (only.length && !only.includes(at.replace(/\/?$/, '/'))) continue;
      const page = at.startsWith('/sermons/') ? parse(doc.outerHTML) : doc;
      for (const e of page.querySelectorAll('.ck, .sermon-pages')) e.remove(); // ChurchKit's part, about the church's own sermons
      const attributes = page.querySelectorAll('[alt], [title], [aria-label], [placeholder], [content], [href], [src], [srcset]').flatMap((e) => Object.values(e.attributes));
      for (const a of attributes) for (const [m] of a.matchAll(/[^\s,/]+\.(?:jpe?g|png|webp|avif|gif|svg)/gi)) shown.add(m);
      const text = plain([page.querySelector('title')?.text, page.querySelector('body')?.text, ...attributes].join(' \n '));
      const here = words.filter(([, t]) => text.includes(t));
      for (const [t, p] of here) if (!here.some(([, o]) => o !== p && o.includes(p))) say(left, `"${t.slice(0, 90)}${t.length > 90 ? '…' : ''}"`, at.startsWith('/sermons/') ? 'the sermon pages, around the sermons' : at);
    }
    // Pictures, wherever they are kept.
    const SKIP = new Set(['node_modules', 'dist', 'look', '.astro', '.git', 'kit', path.normalize(church.sermonPages || 'sermon-pages')]);
    const own = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (SKIP.has(path.join(dir, e.name)) ? [] : e.isDirectory() ? own(path.join(dir, e.name)) : [path.join(dir, e.name)]));
    for (const f of own('.')) if (/\.(jpe?g|png|webp|avif|gif|svg)$/i.test(f) && was.pictures?.[createHash('sha256').update(fs.readFileSync(f)).digest('hex')]) {
      const name = path.parse(f).name, set = [church.icon, church.sharePicture].filter(Boolean).map((x) => path.normalize(x)).includes(f);
      const inCss = [...files].some((x) => x.endsWith('.css') && fs.readFileSync(path.join(DIST, x), 'utf8').includes(name + '.'));
      if (set || inCss || [...shown].some((x) => x.startsWith(name + '.'))) say(left, `the picture ${f}`, set ? 'church.js' : 'a page that shows it');
    }
  }
}
for (const f of [...files].filter((f) => f.endsWith('.css'))) {
  for (const [, u] of fs.readFileSync(path.join(DIST, f), 'utf8').matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    if (/^(data:|https?:|\/\/|#)/.test(u)) continue;
    const to = new URL(u, 'http://x/' + f).pathname;
    if (!files.has(decodeURI(to).slice(1))) say('Broken links and missing files', to, f);
  }
}

// ---- which pages ----
const all = htmlFiles.map(address).filter((a) => a !== '/404.html').sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
const others = all.filter((a) => !a.startsWith('/sermons/'));
const last404 = files.has('404.html') ? ['/404.html'] : [];
// The sermon pages, by kind: /sermons/ and the lists, and then all that are a sermon, a topic or a book of the Bible.
const kinds = new Map();
for (const a of all) if (a.startsWith('/sermons/')) { const [, , kind, one] = a.split('/'); const k = one ? kind : ''; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(a); }
const size = (a) => fs.statSync(path.join(DIST, fileFor(a))).size;
const most = (list, how) => list.map((a) => [a, how(a)]).sort((a, b) => b[1] - a[1])[0]?.[0];
// With more than so many of a kind, those that stretch a page the most, and a scattering of the rest.
const MANY = 70;
function choose(list) {
  if (list.length <= MANY) return list;
  const doc = (a) => parsed.get(fileFor(a)).doc, h1 = (a) => doc(a).querySelector('h1')?.text.trim() || '';
  const passages = new Map(list.map((a) => [a, doc(a).querySelectorAll('.passages a, .ck-passages a').map((e) => e.text.trim())]));
  const longest = (words) => Math.max(0, ...words.map((w) => w.length));
  const picked = new Set([
    list.at(-1), list[0],
    most(list, size), most(list, (a) => -size(a)),
    most(list, (a) => h1(a).length), most(list, (a) => longest(h1(a).split(/\s+/))),
    most(list, (a) => longest(passages.get(a))), most(list, (a) => passages.get(a).length), list.find((a) => !passages.get(a).length),
    list.find((a) => !doc(a).querySelector('meta[property="og:image"]')?.getAttribute('content')?.includes('/pictures/')),
    most(list, (a) => doc(a).querySelectorAll('.topics a, .ck-topics a').length), most(list, (a) => longest(doc(a).querySelectorAll('.topics a, .ck-topics a, .speaker').map((e) => e.text.trim()))),
  ].filter(Boolean));
  for (let i = 0; picked.size < MANY && i < MANY; i++) picked.add(list[Math.floor((i * list.length) / MANY)]);
  return [...picked];
}
// Pictures: every page of the website's own, and one of each kind of sermon page. Measured: all of them.
const fullest = (k) => kinds.has(k) && most(kinds.get(k), size);
let look = [...others, ...(kinds.get('') || []), kinds.get('sermon')?.at(-1), fullest('topics'), fullest('scripture'), ...last404].filter(Boolean);
if (all.includes('/sermons/')) look.push('/sermons/?q=the');
let measured = [...others, ...[...kinds.values()].flatMap(choose), ...last404];
if (look.length > 40 && !only.length) { console.log(`${look.length} pages; pictures are taken of the first 40. Name others to see them.`); look = look.slice(0, 40); }
if (only.length) { look = only.map((a) => a === '/404/' ? '/404.html' : a); measured = look; for (const a of look) if (a !== '/404.html' && !all.includes(a)) { console.error(`There is no page ${a}. There is: ${others.join(' ')}`); process.exit(1); } }

// ---- at which widths: from the narrowest phone to a very wide screen, and on both sides of every width at which the CSS changes something ----
const css = [...[...files].filter((f) => f.endsWith('.css') && !f.startsWith('sermons/pagefind')).map((f) => fs.readFileSync(path.join(DIST, f), 'utf8')), ...[...parsed.values()].flatMap(({ doc }) => doc.querySelectorAll('style').map((e) => e.text))].join('\n');
const WIDTHS = new Set([320, 345, 375, 390, 430, 520, 640, 768, 900, 1024, 1280, 1440, 1920, 2560]);
for (const [, rule] of css.matchAll(/@media([^{]*)\{/g)) for (const [, n, unit] of rule.matchAll(/width\s*(?::|[<>]=?)\s*([\d.]+)(px|r?em)/g)) {
  const at = Math.ceil(n * (unit === 'px' ? 1 : 16) - 0.02);
  for (const w of [at - 1, at]) if (w >= 320 && w <= 2560 && WIDTHS.size < 30) WIDTHS.add(w);
}
const widths = [...WIDTHS].sort((a, b) => a - b);
const nameOf = (a) => (a === '/' ? 'home' : a.includes('?') ? 'sermons-search' : a.replace(/^\/|\/$|\.html/g, '').replace(/^sermons\/sermon\/.*/, 'sermons-one').replace(/\//g, '-'));

// ---- a server for the built files ----
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', woff2: 'font/woff2', woff: 'font/woff', ico: 'image/x-icon', mp3: 'audio/mpeg', mp4: 'video/mp4', pdf: 'application/pdf' };
const server = http.createServer((req, res) => {
  let f; try { f = fileFor(req.url.split('?')[0]); } catch { f = ''; }
  const ok = files.has(f);
  if (!ok) f = '404.html';
  res.writeHead(ok ? 200 : 404, { 'cache-control': 'max-age=3600', 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' });
  res.end(files.has(f) ? fs.readFileSync(path.join(DIST, f)) : 'not found');
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const site = `http://127.0.0.1:${server.address().port}`;

const lum = ([r, g, b]) => { const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const shots = []; // { name, address, size, scheme, file, height }
const faults = new Map(); // faults in where things stand: one for each kind and place, with every page and width it was seen at
const LIMIT = 9000;
try {
  if (!only.length && PICTURES) fs.rmSync('look', { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });

  const stand = (f, page, width) => {
    const k = f.kind + '\n' + f.key;
    if (!faults.has(k)) faults.set(k, { kind: f.kind, worst: null, pages: new Map() });
    const one = faults.get(k);
    if (!one.pages.has(page)) one.pages.set(page, new Set());
    one.pages.get(page).add(width);
    if (!one.worst || f.much > one.worst.much) one.worst = { ...f, page, width };
  };
  const quiet = async (context) => { await context.route(/\.(mp3|m4a|mp4|webm)($|\?)/, (r) => r.abort()); await context.route((u) => u.hostname !== '127.0.0.1', (r) => (/^(stylesheet|font|image)$/.test(r.request().resourceType()) ? r.continue() : r.abort())); };

  // A tab may be taken down by a machine with too little to spare. Then the page is done once more, in a new one.
  const again = async (work, before = () => {}) => { try { return await work(); } catch (e) { if (!/crashed|has been closed/i.test(e.message)) throw e; await before(); return work(); } };

  // ---- measure: every page, at every width, side by side in this browser ----
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
    await quiet(context);
    const waiting = [...measured];
    const tab = async () => {
      let p = await context.newPage();
      const measure = async (where) => {
        await p.goto(site + where, { waitUntil: 'load' });
        await p.evaluate(inside); await p.evaluate(() => window.__look.ready(false));
        for (const x of await p.evaluate(() => window.__look.fontsMissing())) say('Fonts that did not load', x, where);
        for (const width of widths) {
          await p.setViewportSize({ width, height: width < 600 ? 800 : 900 });
          for (const f of await p.evaluate(() => window.__look.geometry())) stand(f, where, width);
        }
        // The first page once more, with the menu open, wherever a button opens it.
        if (where === measured[0]) for (const width of widths) {
          await p.setViewportSize({ width, height: 800 });
          const open = await p.evaluate(() => { const b = [...document.querySelectorAll('kit-menu [data-menu-button]')].find((e) => e.checkVisibility()); if (!b) return false; b.click(); return true; });
          if (!open) continue;
          for (const f of await p.evaluate(() => window.__look.geometry())) if (/^(Wider|Text touching|Text cut)/.test(f.kind)) stand({ ...f, menu: true }, where, width);
          await p.keyboard.press('Escape');
        }
      };
      for (let where; (where = waiting.shift());) await again(() => measure(where), async () => { await p.close().catch(() => {}); p = await context.newPage(); });
      await p.close();
    };
    await Promise.all(Array.from({ length: Math.min(tabs(200, 8), measured.length) }, tab));
    await context.close();
    time('measuring');
  }

  // Is there a dark look? The first page is seen both ways.
  let dark = false;
  if (PICTURES) {
    const seen = [];
    for (const colorScheme of ['light', 'dark']) {
      const p = await browser.newPage({ viewport: SIZES.desktop, colorScheme, reducedMotion: 'reduce' });
      await p.goto(site + '/', { waitUntil: 'load' });
      seen.push(await p.screenshot()); await p.close();
    }
    dark = Buffer.compare(...seen) !== 0;
  }

  async function visit(size, scheme, where) {
    const label = `${where} (${size}${dark ? ', ' + scheme : ''})`;
    const context = await browser.newContext({ viewport: SIZES[size], colorScheme: scheme, reducedMotion: 'reduce', isMobile: size === 'phone', hasTouch: size === 'phone' });
    const p = await context.newPage();
    p.on('pageerror', (e) => say('Errors while the page ran', e.message.split('\n')[0], label));
    p.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(site) && !(where === '/404.html')) say('Broken links and missing files', r.url().slice(site.length), label); });
    p.on('requestfailed', (r) => { if (!r.url().startsWith(site) && !/audio|media/.test(r.resourceType())) say('Could not be loaded from elsewhere (it may only be this machine)', r.url().slice(0, 90), where); });
    await p.goto(site + where, { waitUntil: 'load' });
    // Go down the page once, so that what loads or appears on the way has done so.
    await p.evaluate(inside); await p.evaluate(() => window.__look.ready(true));
    if (where.includes('?q=')) await p.waitForSelector('.result, .ck-result', { timeout: 5000 }).catch(() => say('Errors while the page ran', 'the sermon search found nothing for "the"', label));
    await p.waitForTimeout(200);
    const height = await p.evaluate(() => Math.ceil(Math.max(document.documentElement.scrollHeight, innerHeight)));
    const clip = { x: 0, y: 0, width: SIZES[size].width, height: Math.min(height, LIMIT), scale: 1 };
    const chrome = await context.newCDPSession(p);
    const photo = async () => Buffer.from((await chrome.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, optimizeForSpeed: true, clip })).data, 'base64');
    const raw = (png) => sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const png = await photo();
    const name = `${nameOf(where)}-${size}${dark ? '-' + scheme : ''}`;
    if (shots.some((s) => s.name === name)) shots.splice(shots.findIndex((s) => s.name === name), 1); // once more, after a crash
    shots.push({ name, where, size, scheme, png, height: clip.height });

    // Text against what is really behind its letters. Two more pictures: the letters see-through, which is what is behind them,
    // and the letters in a colour nobody uses, which is where they are. Only their fill changes, so borders and lines stay as they were.
    const { out: texts, hidden } = await p.evaluate(() => window.__look.words());
    if (texts.length) {
      const style = await p.addStyleTag({ content: '/* */' });
      const fill = async (c) => { await style.evaluate((e, c) => { e.textContent = `*, *::before, *::after, *::placeholder, *::first-letter, *::first-line, *::marker { -webkit-text-fill-color: ${c} !important; transition: none !important; caret-color: transparent !important }`; }, c); return raw(await photo()); };
      const front = await raw(png), bare = await fill('transparent'), ink = await fill('#ff00fe');
      await style.evaluate((e) => e.remove());
      const { width: w, height: h } = bare.info, INK = [255, 0, 254];
      for (const t of texts) {
        const seen = [];
        for (const [l, top, r, bottom] of t.boxes) for (let y = Math.max(0, Math.floor(top)); y < Math.min(h, bottom); y++) for (let x = Math.max(0, Math.floor(l)); x < Math.min(w, r); x++) {
          const k = (y * w + x) * 3, behind = [bare.data[k], bare.data[k + 1], bare.data[k + 2]];
          // How much of this dot the letter covers, by how far it went towards that colour.
          let far = 0, went = 0; for (let n = 0; n < 3; n++) { const d = INK[n] - behind[n]; far += d * d; went += d * (ink.data[k + n] - behind[n]); }
          const cover = far > 3000 ? went / far : 0;
          if (cover < 0.6 * t.opacity) continue;
          for (const one of t.inks) {
            const a = one.col[3] / 255;
            // Is it this text that is here, in its own colour? Another's letters, or a sign that brings its own colours, are not.
            if ([0, 1, 2].some((n) => Math.abs(behind[n] + cover * a * (one.col[n] - behind[n]) - front.data[k + n]) > 40)) continue;
            seen.push([contrast([0, 1, 2].map((n) => behind[n] + t.opacity * a * (one.col[n] - behind[n])), behind), one.large ? 3 : 4.5]); break;
          }
        }
        if (seen.length < 12) continue;
        seen.sort((a, b) => a[0] / a[1] - b[0] / b[1]);
        const [low, need] = seen[Math.floor(seen.length * 0.1)];
        if (low < need - 0.05) say('Text that cannot be read against its background', `${low.toFixed(1)} to 1 where ${need} is the least: ${t.tag} "${t.words}"`, label);
      }
    }
    for (const h of new Set(hidden)) say('Text that never appears', `"${h}" is see-through (opacity 0) after the page has been scrolled to its end`, label);

    if (scheme === 'light') for (const f of await p.evaluate(() => window.__look.geometry())) stand(f, where, SIZES[size].width);
    for (const x of await p.evaluate(() => window.__look.fontsMissing())) say('Fonts that did not load', x, where);
    const b = await p.evaluate(() => window.__look.parts());
    for (const x of b.stretched) say('Stretched pictures', x, label);
    for (const x of b.broken) say('Broken links and missing files', x + ' is not a picture that can be shown', label);
    for (const x of b.alt) say('Pictures with no alt text', x, where);
    for (const x of b.nameless) say('Controls with no name', x, where);
    for (const x of b.unreachable) say('Cannot be reached by keyboard', x, label);
    for (const x of await p.evaluate(() => window.__look.realWidths())) say('Pictures drawn larger than they are', x, label);

    // The keyboard, once for each size: press Tab from the top to the end, and see what was passed over.
    if (scheme === 'light') {
      const count = await p.evaluate(() => { 
        // Begin above everything, also where the page has put the cursor in a box of its own.
        const top = document.createElement('span'); top.tabIndex = -1; document.body.prepend(top); top.focus({ preventScroll: true }); scrollTo(0, 0); window.__met = new Set(); return window.__controls.length; });
      if (count && count <= 160) {
        for (let i = 0; i < count + 25; i++) {
          await p.keyboard.press('Tab');
          if (!(await p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return false; window.__met.add(a); return true; }))) break;
        }
        const missed = await p.evaluate(() => window.__controls.filter((el) => !window.__met.has(el) && el.checkVisibility({ visibilityProperty: true })).map((el) => `<${el.tagName.toLowerCase()}> "${(el.getAttribute('aria-label') || el.textContent || el.name || '').trim().slice(0, 40)}" was passed over by Tab`));
        for (const x of missed) say('Cannot be reached by keyboard', x, label);
      }
      // The menu on a phone, opened by keyboard.
      if (size === 'phone' && where === look[0]) {
        const at = await p.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); const links = () => [...document.querySelectorAll('nav a')].filter((a) => a.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length; const button = [...document.querySelectorAll('[aria-expanded]')].find((e) => e.checkVisibility()); button?.focus(); return { button: !!button, links: links(), nav: !!document.querySelector('nav a') }; });
        if (at.button) {
          await p.keyboard.press('Enter'); await p.waitForTimeout(450);
          fs.writeFileSync(path.join(OUT, `menu-phone${dark ? '-' + scheme : ''}.png`), await p.screenshot());
          const after = await p.evaluate(() => { const w = innerWidth; const l = [...document.querySelectorAll('nav a')].filter((a) => a.checkVisibility({ visibilityProperty: true, opacityProperty: true })); return { links: l.length, off: l.filter((a) => { const r = a.getBoundingClientRect(); return r.right < 1 || r.left > w - 1; }).length }; });
          if (after.links <= at.links) say('Cannot be reached by keyboard', 'the menu: Enter on its button showed no more links than before', label);
          if (after.off) say('Wider than the screen', `${after.off} links of the open menu are off the screen`, label);
        } else if (!at.links && at.nav) say('Cannot be reached by keyboard', 'the menu: no link in a <nav> is showing, and there is no button with aria-expanded', label);
      }
    }
    await context.close();
  }

  if (PICTURES) {
  const jobs = [];
  for (const scheme of dark ? ['light', 'dark'] : ['light']) for (const size of Object.keys(SIZES)) for (const where of look) jobs.push([size, scheme, where]);
  const order = new Map(jobs.map((j, i) => [j.join(), i]));
  const next = async () => { for (let j; (j = jobs.shift());) await again(() => visit(...j)); };
  await Promise.all(Array.from({ length: tabs(300, 6) }, next));
  shots.sort((a, b) => order.get([a.size, a.scheme, a.where].join()) - order.get([b.size, b.scheme, b.where].join()));

  // Each page in pieces that can be read: a desktop page one screen and a half at a time, a phone page in columns.
  for (const s of shots) {
    const { width } = SIZES[s.size];
    if (s.size === 'desktop') {
      const step = 1500, n = Math.max(1, Math.ceil((s.height - 200) / step));
      s.files = [];
      for (let i = 0; i < Math.min(n, 6); i++) {
        const top = i * step, h = i === n - 1 ? s.height - top : step;
        const file = n > 1 ? `${s.name}-${i + 1}.png` : `${s.name}.png`;
        await sharp(s.png).extract({ left: 0, top, width, height: Math.min(h, s.height - top) }).toFile(path.join(OUT, file)); s.files.push(file);
      }
    } else {
      const step = 1400, n = Math.min(6, Math.ceil(s.height / step)), gap = 24;
      const pieces = await Promise.all([...Array(n).keys()].map(async (i) => ({ input: await sharp(s.png).extract({ left: 0, top: i * step, width, height: Math.min(step, s.height - i * step) }).toBuffer(), left: i * (width + gap), top: 0 })));
      await sharp({ create: { width: n * width + (n - 1) * gap, height: Math.min(step, s.height), channels: 3, background: '#d0d0d0' } }).composite(pieces).png().toFile(path.join(OUT, `${s.name}.png`));
      s.files = [`${s.name}.png`];
    }
  }
  // Sheets: every page at once.
  if (!only.length) {
    for (const scheme of dark ? ['light', 'dark'] : ['light']) for (const size of Object.keys(SIZES)) {
      const mine = shots.filter((s) => s.scheme === scheme && s.size === size);
      const w = size === 'phone' ? 180 : 370, max = size === 'phone' ? 640 : 560;
      const cells = await Promise.all(mine.map(async (s) => `<figure><img src="data:image/jpeg;base64,${(await sharp(s.png).extract({ left: 0, top: 0, width: SIZES[size].width, height: Math.min(s.height, Math.round((max * SIZES[size].width) / w)) }).resize(w).jpeg({ quality: 80 }).toBuffer()).toString('base64')}"><figcaption>${s.where.replace(/(sermon\/).*/, '$1…')}</figcaption></figure>`));
      const p = await browser.newPage({ viewport: { width: 1560, height: 400 } });
      await p.setContent(`<style>body{margin:0;padding:12px;background:#bbb;display:flex;flex-wrap:wrap;gap:12px;font:13px sans-serif;color:#000}figure{margin:0;width:${w}px}img{display:block;width:100%}figcaption{padding:4px 0}</style>${cells.join('')}`);
      await p.screenshot({ path: path.join(OUT, `sheet-${size}${dark ? '-' + scheme : ''}.png`), fullPage: true });
      await p.close();
    }
  }

  time('pictures');
  }

  // ---- the faults in where things stand: the worst of each, where it was seen, and a picture of it ----
  const span = (set) => { const w = [...set].sort((a, b) => a - b), all = widths.filter((x) => x >= w[0] && x <= w.at(-1)); return w.length === 1 ? `at ${w[0]} wide` : `from ${w[0]} to ${w.at(-1)} wide${all.every((x) => set.has(x)) ? '' : ' (not at all between)'}`; };
  const standing = [...faults.values()].sort((a, b) => b.pages.size - a.pages.size);
  const context = standing.length ? await browser.newContext({ colorScheme: 'light', reducedMotion: 'reduce' }) : null;
  if (context) await quiet(context);
  if (!only.length || !PICTURES) for (const f of fs.readdirSync(OUT)) if (/^fault-\d+\.png$/.test(f)) fs.rmSync(path.join(OUT, f));
  const turn = [...standing.keys()], one = async () => { for (let i; (i = turn.shift()) !== undefined;) await describe(standing[i], i); };
  const describe = async (f, i) => {
    const { worst, pages } = f, allWidths = new Set([...pages.values()].flatMap((s) => [...s]));
    let picture = '';
    if (i < 12) {
      const p = await context.newPage(); await p.setViewportSize({ width: worst.width, height: worst.width < 600 ? 800 : 900 });
      await p.goto(site + worst.page, { waitUntil: 'load' }); await p.evaluate(inside); await p.evaluate(() => window.__look.ready(false));
      if (worst.menu) await p.evaluate(() => document.querySelector('kit-menu [data-menu-button]')?.click());
      const [x, y, w, h] = worst.at;
      await p.evaluate(([x, y, w, h]) => { const e = document.createElement('div'); e.style.cssText = `all:initial;position:absolute;z-index:2147483647;left:${x - 3}px;top:${y - 3}px;width:${w + 6}px;height:${h + 6}px;outline:3px solid #f0f;pointer-events:none`; document.documentElement.append(e); }, worst.at);
      picture = `fault-${i + 1}.png`;
      const top = Math.max(0, y - 250);
      await p.screenshot({ path: path.join(OUT, picture), fullPage: true, clip: { x: 0, y: top, width: Math.min(2600, Math.max(worst.width, x + w + 10)), height: Math.min(900, h + 500) } }).catch(() => { picture = ''; });
      await p.close();
    }
    const list = [...pages.keys()];
    f.line = `${worst.what}\n  ${worst.width} wide on ${worst.page}${worst.menu ? ' with the menu open' : ''}${picture ? ` (look/${picture})` : ''}. Seen ${span(allWidths)}, on ${list.length === 1 ? 'that page' : `${list.length} pages (${list.slice(0, 3).join(' ')}${list.length > 3 ? ' …' : ''})`}`;
  };
  await Promise.all(Array.from({ length: tabs(200, 4) }, one));
  await context?.close();
  time('faults');

  // ---- the report ----
  const report = new Map();
  for (const f of standing) { if (!report.has(f.kind)) report.set(f.kind, []); report.get(f.kind).push(f.line); }
  for (const [k, where] of facts) { const [kind, what] = k.split('\n'); if (!report.has(kind)) report.set(kind, []); report.get(kind).push(`${what}\n  on ${[...where].slice(0, 4).join('; ')}${where.size > 4 ? ` and ${where.size - 4} more` : ''}`); }
  const total = facts.size + standing.length;
  const body = [...report].map(([kind, list]) => `## ${kind} (${list.length})\n\n${list.map((l) => '- ' + l).join('\n')}`).join('\n\n');
  const extent = `${measured.length} pages${measured.length < all.length + last404.length && !only.length ? ` of ${all.length + last404.length} (with so many sermons: the longest, the shortest, those with something missing, and some of the rest)` : ''} measured at ${widths.length} widths, ${widths[0]} to ${widths.at(-1)}`;
  const took = `${Math.round((Date.now() - began) / 1000)}s (${Object.entries(spent).filter(([, s]) => s >= 0.5).map(([k, s]) => `${k} ${Math.round(s)}`).join(', ')}${fewer})`;
  const sheets = fs.readdirSync(OUT).filter((f) => f.startsWith('sheet'));
  const listing = [`Sheets of all pages: ${sheets.join(', ') || '(made when no page is named)'}`, ...(fs.existsSync(path.join(OUT, 'menu-phone.png')) || fs.existsSync(path.join(OUT, 'menu-phone-light.png')) ? ['The open menu on a phone: menu-phone' + (dark ? '-light' : '') + '.png'] : []), ...shots.map((s) => `${s.where}  ${s.size}${dark ? ' ' + s.scheme : ''}: ${s.files.join(', ')}`)];
  fs.writeFileSync(path.join(OUT, 'report.md'), `# What a program can see\n\n${extent}.\n\n${total ? body : 'Nothing broken was found.'}\n\n## Pictures\n\n${PICTURES ? listing.map((l) => '- ' + l).join('\n') : 'None were taken this time.'}\n\nNot looked at: links to other websites, ${dark ? '' : 'a dark look that only a button turns on, '}and whether any of it is good.\n`);
  // The same for a program to read.
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify([...standing.map((f) => ({ kind: f.kind, what: f.worst.what, at: f.worst.at, on: Object.fromEntries([...f.pages].map(([p, w]) => [p, [...w].sort((x, y) => x - y)])) })), ...[...facts].map(([k, where]) => ({ kind: k.split('\n')[0], what: k.split('\n')[1], on: [...where] }))], null, 1) + '\n');
  const shortened = body.split('\n');
  console.log(total ? shortened.slice(0, 90).join('\n') : 'Nothing broken was found.');
  if (shortened.length > 90) console.log(`… the rest is in look/report.md`);
  const things = `${total} thing${total === 1 ? '' : 's'} to put right`;
  if (!PICTURES) console.log(`\n${things}. ${extent}. ${took}.\nNo pictures were taken, and what needs them (whether text can be read, the keyboard) was not looked at: npm run look`);
  else {
    // The four that show most, by name: a sheet is too small to see what is wrong in it.
    const see = only.length ? shots.flatMap((s) => s.files) : [['/', 'desktop'], ['/', 'phone'], [look.find((a) => a.startsWith('/sermons/sermon/')), 'desktop'], ['/sermons/', 'phone']].flatMap(([a, z]) => shots.find((s) => s.where === a && s.size === z)?.files[0] || []);
    console.log(`\n${things}. ${extent}; ${look.length} pictured, ${dark ? 'light and dark' : 'in one look (they do not change in dark mode)'}. ${took}.
That is what can be measured. It says nothing about whether the pages are any good, or even whole. Open these now, at full size:
  ${see.slice(0, 8).map((f) => 'look/' + f).join('\n  ')}
then the sheets of every page (${sheets.map((f) => 'look/' + f).join(', ') || 'made when no page is named'}). All the pictures are listed at the end of look/report.md.`);
  }
} finally {
  await browser.close();
  server.close();
}
