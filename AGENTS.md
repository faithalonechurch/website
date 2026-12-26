# Working on the website of Faith Alone Church

Read `README.md` first: what is where, and how to change a time, a person or a picture. This is the rest, from the guide of Rafters, the kit it is made with.

- It is a test church, and the website says so plainly: the strip at the top of every page, the foot of every page, and `/about/`. Keep all three.
  Its design is a church's design, and is not about that.
- The times, the address, the names and the events are samples. There are no contact details and no map, and `church.js` keeps
  `tellSearchEngines: false`, because no church meets at that address.
- No pictures of Christ.
- Quotations of Scripture are from the Berean Standard Bible, word for word.
- `/about/`, `/what-we-believe/` and `/sermons/` are addresses people have already. They have to go on leading somewhere.

## What is here

| | |
| --- | --- |
| `church.js` | The facts, said once: name, address, times, menu, a temporary place to meet. Begin here |
| `src/pages/` | One file for each page. `/visit/` is `src/pages/visit.astro` |
| `src/layouts/Page.astro` | The frame of every page, the sermon pages too |
| `src/components/` | The parts pages are made of |
| `src/styles/site.css` | The look of the whole website |
| `src/styles/sermons.css` | Gives the sermon pages your colours and fonts |
| `src/photos/`, `src/icon.svg` | Photographs, and the icon that every other icon is made from |
| `public/` | Files served as they are: a PDF, for one |
| `kit/` | The plumbing. You use it, and need not change it |

Words in `[[double brackets]]` are waiting to be written. None may be left when you are done.

## What you can reach for

```astro
import Photo from '../../kit/Photo.astro';      // makes every size of a photo in src/photos/
<Photo src="porch.jpg" alt="People talking on the porch" sizes="(min-width: 60rem) 50vw, 100vw" />
import Menu from '../../kit/Menu.astro';        // phone menu, keyboard and Escape: kit/Menu.astro says how
import Dated from '../../kit/Dated.astro';      // shows something only between two days, with no rebuild
<Dated until="2027-01-31">…</Dated>
import { church, clock, day, lines, mapLink, menu, when } from '../../kit/church.mjs';
{mapLink() && <a href={mapLink()}>Map</a>}
import { latestSermon, sermons, sermonTopics } from '../../kit/sermons.mjs';
```

- A sermon has `title, date, dateText, speaker, passage, passageHref, summary, topics, href, picture, action`.
  `action` is Listen, Watch or Read. `latestSermon()` is `null` when there are none. Any of the others may be empty: a sermon with no passage, no speaker or no picture.
- `mapLink()` is empty when there is no address, or when `church.js` says `map: false` because it is not a real one or not for everybody. So write it as above.
- When a meeting is: `when(service)` gives "Sunday, 10 am" or "Wednesday evenings". Small print about both is in `church.js`.
- Sermon search from any page: `<form action="/sermons/"><input type="search" name="q" aria-label="Search sermons"></form>`
- **Fonts come with the website,** as files, and never from another website: `npm install --save-exact @fontsource-variable/NAME` (or `@fontsource/NAME`), then
  `@import '@fontsource-variable/NAME';` at the top of `site.css`. The family is called `'Name Variable'`. A font linked from elsewhere may not load, another is drawn in its
  place, and it is easy not to notice. `npm run look` says when that has happened.
- Each page passes `title` and `description` to its layout. Link previews, icons and the site map make themselves.
- A `<style>` in an `.astro` file reaches only that file's own HTML. To reach an `<img>` made by `<Photo>`,
  write `.box :global(img)`. What every page shares goes in `site.css`.
- Longer words, such as a statement of faith, can stay in a Markdown file: `import { Content } from '../words/beliefs.md'`, then `<Content />`.

## The sermons

[ChurchKit](https://github.com/solafide-dev/church-kit) makes finished sermon pages. `npm run sermons` fetches them into `sermon-pages/`, and `npm run build` does so first by itself.
Every page appears below `/sermons/` in this website's frame, with search, players and transcripts working. `npm run look` does not fetch: run `npm run sermons` once before it.

- Your part is two files. `src/styles/sermons.css` points each `--ck-…` name at one of your colours or fonts.
  `src/pages/sermons/[...path].astro` is the layout around them: its width, the space at its sides, the row of links.
- Your styles for `h1`, `h2`, `p`, `a` reach them: their headings are your headings. Your classes do not, whatever they are called. To change one of ChurchKit's own parts,
  begin the rule with `body .ck`, in `sermons.css`: `body .ck .ck-player { … }`.
- The lines in `page.notes` have to be shown: whose Bible translation it is, and that transcripts are made by a machine.
- Never edit what is in `sermon-pages/`: the next delivery replaces it.
- Give them no parent with `overflow: hidden`, or the player stops staying in view.
- ChurchKit has them in two forms, whole pages and pages without a frame (`sermon-pages/inside/`). The kit takes either, and nothing you write has to know which.

## How to see your work

```sh
npm run look                     # builds, measures every page, takes pictures, reports what is broken: about half a minute
npm run look -- /visit/          # this page only
npm run look -- --no-pictures    # builds and measures only: quicker, to see whether a fault is gone
```

**Then open the pictures in `look/` and look at them.** It names four to open first: the first page and the sermons, on a desktop and
a phone. Then the sheets of all pages (`sheet-desktop…`, `sheet-phone…`), and any page that looks different from what you meant. For each, say to
yourself what is there from top to bottom: is the heading there, does anything touch the edge, stop short or lie over something else? A page's file is named for it: `home-desktop-1.png`, `visit-phone.png`. A phone page is cut into columns, read left to right. If the website has a dark look, each comes in `-light` and `-dark`.
A bar that is fixed to the screen appears once, where the first screen ends.

**The report** is of things a program can measure: broken links, text that cannot be read, a font that did not load, a page that scrolls sideways, something outside its own
box or over something else, a control the keyboard cannot reach, brackets not filled in, words of the example. It measures every page, all kinds of sermon page among them, from 320 to 2560
wide, and on both sides of every width at which your CSS changes something. What it is not sure of it leaves out, so each line is a real fault: it says at which widths, and
`look/fault-1.png` and so on show the place. Put them all right.

**Nothing to put right does not mean finished.** It cannot tell whether the website is good, or whether it is this church's. You can, from the pictures. Look, change, and look again, more than once.

### Playwright

`npm run look` needs a browser of its own, which Playwright fetches. Once, in the website's folder:

```sh
npm install --save-dev --save-exact playwright
npx playwright install --only-shell chromium
```

That is about 135 MB to download, from `cdn.playwright.dev` (and, for some systems and versions, `storage.googleapis.com`), and up to 300 MB on the disk. **If your owner has to approve what you download, say so
beforehand,** so that they are asked once and know what for. On a Linux machine with no desktop, `npx playwright install-deps chromium` adds the system's own libraries when they
are missing; that one needs an administrator. If Playwright is somewhere already, `PLAYWRIGHT_DIR=/that/folder npm run look` uses it.

With little memory free it does less at a time and takes longer, and says so. One gigabyte is enough. The website itself builds without any of this.

### Node

Building needs [Node](https://nodejs.org) 22.23.4 or later (`node --version`); a version with an even number, 22 or 24, is best. Without it, and without administrator rights, it goes in a folder of your own:

```sh
V=v24.24.0; S=linux-x64        # or linux-arm64, darwin-arm64 (a newer Mac), darwin-x64
mkdir -p ~/.local && curl -fsSL https://nodejs.org/dist/$V/node-$V-$S.tar.gz | tar -xz -C ~/.local
export PATH="$HOME/.local/node-$V-$S/bin:$PATH"        # and the same line at the end of ~/.profile
```

On Windows, unpack `node-v24.24.0-win-x64.zip` from the same place and put its folder in the user's own `Path`.

## Years from now

A church may leave its website alone for years and then change one line, and it must still build. So the versions in `package.json` are exact, and `package-lock.json` holds everything
below them: keep both in the repository, install with `npm ci`, and add a package only when there is no way without it, with `--save-exact`. There are the two fonts (`@fontsource-variable/…`), and these four:

| | |
| --- | --- |
| `astro` | Makes the pages |
| `sharp` | Makes every size of a photograph, and the icons |
| `node-html-parser` | Reads the sermon pages, and the finished pages for the report |
| `postcss` | Makes the stylesheet of whole sermon pages fit for a website |

Astro is told to send no usage figures, however it is started: `kit/quiet.mjs`.

## Done

`npm run look` finds nothing to put right, you have looked at every page at both widths, and the church's own words,
people and place are what is on them. The website is the folder `dist/`, plain files for any host, at the top of its address: `example.org/`, not `example.org/church/`.
