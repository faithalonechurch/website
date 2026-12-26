// Sermon pages as ChurchKit makes them today: whole pages, each with a header, a menu and a footer of its own. This takes them
// apart into the same pieces as the pages without a frame (sermons.mjs reads those), so that nothing else has to know which it was.
// When no church has such pages any more, this file and sermon-styles.mjs can go, with the lines that name them.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'node-html-parser';

export default function today(folder) {
const AT = '/sermons/';
const read = (file) => fs.readFileSync(path.join(folder, file), 'utf8');
const there = (file) => fs.existsSync(path.join(folder, file));

// The address ChurchKit made the pages for: '/sermons/', '/' or another.
function base() {
  if (there('made.json')) {
    const found = JSON.parse(read('made.json')).base;
    if (found) return found;
  }
  return read('index.html').match(/SITE_BASE\s*=\s*"([^"]*)"/)?.[1] || AT;
}

// Links between the pages, moved to /sermons/ when they were made for another address.
function moved(html, from) {
  if (from === AT) return html;
  return html.replace(/(\s(?:href|src|poster|action)=")([^"]*)"/g, (all, name, url) =>
    url.startsWith(from) && !url.startsWith('//') ? `${name}${AT}${url.slice(from.length)}"` : all);
}

function ids() {
  if (!there('sermon')) return [];
  return fs.readdirSync(path.join(folder, 'sermon')).filter((id) => there(`sermon/${id}/index.html`)).sort().reverse();
}

function pages(dir = '') {
  const found = [];
  for (const e of fs.readdirSync(path.join(folder, dir), { withFileTypes: true })) {
    if (e.isDirectory()) { if (!(dir === '' && ['bible', 'pagefind', 'refs', 'assets', 'pictures'].includes(e.name))) found.push(...pages(path.posix.join(dir, e.name))); }
    else if (e.name === 'index.html') found.push(dir);
  }
  return found;
}

// The passage that opens over the text is placed from the corner of the page, so it is moved out of whatever box the layout has put the sermon in.
const OVERLAYS = `<script>addEventListener('DOMContentLoaded', () => { const over = ['verse-pop', 'match-nav'].map((id) => document.getElementById(id)).filter(Boolean); if (!over.length) return; const box = document.createElement('div'); box.className = 'ck overlays'; box.append(...over); document.body.append(box); });</script>`;

function sermonPage(at = '') {
  const from = base();
  const doc = parse(moved(read(path.posix.join(at, 'index.html')), from), { comment: false });
  const meta = (name) => doc.querySelector(`meta[property="${name}"], meta[name="${name}"]`)?.getAttribute('content') || '';
  const header = doc.querySelector('header.band');
  const main = doc.querySelector('main');
  const footer = doc.querySelector('footer.site-footer');
  if (!header || !main) throw new Error(`The sermon page ${path.join(folder, at, 'index.html')} is not in the form the kit knows: it looks for <header class="band"> and <main>. ChurchKit may have changed; kit/sermons.mjs is what reads it.`);

  const href = `${AT}${at ? at + '/' : ''}`;
  const nav = header.querySelectorAll('nav a').map((a) => {
    const to = a.getAttribute('href');
    return { label: a.text.trim(), href: to, current: to === href || (to !== AT && href.startsWith(to)) };
  });
  header.querySelector('.bar')?.remove();
  // The search box asks for the keyboard as the page opens. Inside a website that skips the menu.
  header.querySelector('#q')?.removeAttribute('autofocus');

  const lines = footer?.querySelectorAll('p') || [];
  const follow = lines[0]?.querySelectorAll('a').find((a) => /^(Listen|Watch) on /.test(a.text.trim()));
  const scripts = doc.querySelectorAll('body script').map((s) => s.outerHTML).join('\n');
  const siteName = meta('og:site_name');
  const title = (doc.querySelector('title')?.text || '').trim();
  const [first, second] = at.split('/');
  const picture = meta('og:image');
  return {
    path: at,
    kind: !first ? 'search' : first === 'scripture' ? (second ? 'book' : 'scripture') : first === 'topics' ? (second ? 'topic' : 'topics') : first,
    title: !at ? 'Sermons' : title.replace(new RegExp(` · ${siteName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), ''),
    description: meta('description'),
    picture: picture.includes('/pictures/') ? AT + picture.slice(picture.indexOf('/pictures/') + 1) : '',
    nav,
    styles: [AT + 'styles.css'],
    top: `<div class="ck ck-top">${header.innerHTML}</div>`,
    // A label with nothing in it would show as an empty box.
    main: `<div class="ck ck-main">${main.innerHTML.replace(/<span class="pill">\s*<\/span>/g, '')}</div>\n${OVERLAYS}`,
    notes: lines.slice(1).map((p) => p.innerHTML.trim()),
    listen: follow ? { label: follow.text.trim(), href: follow.getAttribute('href') } : null,
    scripts: `<script>window.SITE_BASE = "${AT}";</script>\n${scripts}`,
  };
}

const below = (href) => (href ? AT + href.slice(base().length) : '');
const about = new Map();
function sermon(id) {
  if (about.has(id)) return about.get(id);
  const doc = parse(read(`sermon/${id}/index.html`));
  const part = (name) => doc.querySelector(`[data-pagefind-meta^="${name}"]`);
  const picture = doc.querySelector('meta[property="og:image"]')?.getAttribute('content') || '';
  const found = {
    id,
    title: part('title')?.text.trim() || '',
    date: part('date')?.getAttribute('data-pagefind-sort')?.replace('date:', '') || id.slice(0, 10),   // '2026-05-24'
    dateText: part('date')?.text.trim() || '',                                                            // 'May 24, 2026'
    speaker: part('speaker')?.text.trim() || '',
    passage: part('passage')?.getAttribute('data-pagefind-meta')?.split(':').slice(1).join(':') || part('passage')?.text.trim() || '',
    passageHref: below(doc.querySelector('.passages a')?.getAttribute('href')),                          // its place in the Scripture index, or ''
    summary: part('summary')?.text.trim() || '',
    topics: doc.querySelectorAll('.topics a').map((a) => a.text.trim()),
    href: `${AT}sermon/${id}/`,
    picture: picture.includes('/pictures/') ? AT + picture.slice(picture.indexOf('/pictures/') + 1) : '',
    action: doc.querySelector('[data-player]:not([hidden])')?.getAttribute('data-player') === 'youtube' ? 'Watch' : doc.querySelector('[data-player]') ? 'Listen' : 'Read',
  };
  about.set(id, found);
  return found;
}

function topics() {
  const found = read('index.html').match(/window\.TOPICS = (\[.*?\]); window\.BOOKS/s);
  return found ? JSON.parse(found[1]).map((t) => ({ name: t.name, about: t.about, sermons: t.sermons, href: AT + t.url })) : [];
}

// Every file the pages need beside themselves: its name below /sermons/, and where it is.
function files(dir = '') {
  return fs.readdirSync(path.join(folder, dir), { withFileTypes: true }).flatMap((e) => {
    const at = path.posix.join(dir, e.name);
    if (e.isDirectory()) return files(at);
    if (at.endsWith('index.html') || e.name.startsWith('.') || ['favicon.ico', 'made.json'].includes(at) || /^assets\/(style\.css|.*\.(svg|png|ico))$/.test(at)) return [];
    return [[at, path.join(folder, at)]];
  });
}

return {
  has: () => there('index.html') && ids().length > 0,
  paths: () => pages(),
  page: sermonPage,
  sermons: (count) => ids().slice(0, count).map(sermon),
  topics, files,
};
}
