// ChurchKit's finished sermon pages, ready for this website to put its own frame around. Nothing here is
// copied by hand: replace the folder, build again, and it is done.
//
// They come in one of two forms, and only this file knows which:
//   sermon-pages/inside/   made for a church's website: pages without a frame. This file reads them (form 1)
//   sermon-pages/ alone    whole pages, as ChurchKit makes them for an address of their own. sermons-today.mjs takes them apart
import fs from 'node:fs';
import path from 'node:path';
import church from '../church.js';
import today from './sermons-today.mjs';

export const folder = path.resolve(process.cwd(), church.sermonPages || 'sermon-pages');
const AT = '/sermons/', KNOWN = 1;

function withoutFrame(at) {
  const json = (name) => JSON.parse(fs.readFileSync(path.join(at, name), 'utf8'));
  const site = json('site.json');
  if (site.form > KNOWN) throw new Error(`The sermon pages in ${at} are in a newer form (${site.form}) than this website knows (${KNOWN}). The website has to be taught it before it can be built with them: kit/sermons.mjs is what reads them. Until then, the sermon pages it had before still work.`);
  if (site.base !== AT) throw new Error(`The sermon pages in ${at} were made for the address ${site.url}, and this website has them at ${AT}. Set the address in ChurchKit's settings to this website's own, with /sermons at its end, and make them again.`);
  const pages = new Map(json('pages.json').map((p) => [p.path.replace(/\/$/, ''), p]));
  const files = (dir = '') => fs.readdirSync(path.join(at, 'files', dir), { withFileTypes: true }).flatMap((e) => { const name = path.posix.join(dir, e.name); return e.isDirectory() ? files(name) : [[name, path.join(at, 'files', name)]]; });
  return {
    has: () => site.count > 0,
    paths: () => [...pages.keys()],
    canonical: (name) => pages.get(name)?.canonical,
    page(name) {
      const p = pages.get(name), part = (file) => fs.readFileSync(path.join(at, 'pages', name, file), 'utf8');
      return {
        path: name, kind: p.kind, title: p.title, description: p.description, picture: p.picture,
        nav: site.sections.map((s) => ({ label: s.label, href: s.href, current: s.kind === p.section })),
        styles: site.styles, top: part('top.html'), main: part('main.html'),
        notes: site.must_show.map((l) => l.html), listen: site.listen,
        scripts: p.scripts.map((src) => `<script type="module" src="${src}"></script>`).join('\n'),
      };
    },
    sermons: (count) => json('sermons.json').slice(0, count).map(({ id, title, date, date_text: dateText, speaker, passage, passage_href: passageHref, summary, topics, href, picture, action }) => ({ id, title, date, dateText, speaker, passage, passageHref, summary, topics, href, picture, action })),
    topics: () => site.topics.map(({ name, about, sermons, href }) => ({ name, about, sermons, href })),
    files,
  };
}

/** Whether they are whole pages, whose stylesheet has to be made fit for a website (sermon-styles.mjs). */
export const wholePages = !fs.existsSync(path.join(folder, 'inside/site.json'));
const source = wholePages ? today(folder) : withoutFrame(path.join(folder, 'inside'));

/** Whether there are sermon pages, with at least one sermon among them. */
export const hasSermons = () => source.has();

/** For getStaticPaths in src/pages/sermons/[...path].astro: one entry for each sermon page. */
export const sermonPaths = () => (hasSermons() ? source.paths().map((dir) => ({ params: { path: dir || undefined } })) : []);

/**
 * One finished page, in parts:
 *   title, description, picture   for the head of the page
 *   kind      'search' | 'all' | 'sermon' | 'topics' | 'topic' | 'scripture' | 'book' | 'speakers'
 *   nav       [{ label, href, current }]  the ways around the sermons
 *   top       HTML: the heading of the page (an h1) and what goes with it. On the search page, the search box
 *   main      HTML: the rest of it
 *   notes     [HTML]  lines that must be somewhere on the page: whose Bible translation it is, and so on
 *   listen    { label, href } | null
 *   styles, scripts   what gives the players and the search their form, and makes them work
 */
export const sermonPage = (at = '') => source.page(at);

/**
 * The address search engines are to know a sermon page by, when ChurchKit names one: while a church has its sermons at two
 * addresses, it is the old one. '' for every other page.
 */
export const canonical = (pathname) => (hasSermons() && pathname.startsWith(AT) && source.canonical?.(pathname.slice(AT.length).replace(/\/$/, ''))) || '';

/** The newest sermons, newest first: { title, date, dateText, speaker, passage, passageHref, summary, topics, href, picture, action } */
export const sermons = (count = Infinity) => (hasSermons() ? source.sermons(count) : []);

/** The newest sermon, or null when there are none. */
export const latestSermon = () => sermons(1)[0] || null;

/** Every topic preached on: { name, about, sermons, href } */
export const sermonTopics = () => (hasSermons() ? source.topics() : []);

/** Every file the pages need beside themselves, as [name below /sermons/, where it is]: pictures, scripts, the search index, the Bible's words. */
export const sermonFiles = () => source.files();
