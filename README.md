# Faith Alone Church: the website

The website at https://faithalone.dev, built with [Astro](https://astro.build) and served
by GitHub Pages. Every push to `main` builds and publishes it.

Faith Alone Church is not a real congregation. It is the demonstration church that the
tools from [solafide.dev](https://solafide.dev) are built against and shown on: a real
website, real accounts and a real sermons site, with AI-generated test sermons. The site
says so in its own words, on the home page and on "About this demonstration", and urges
a reader to find a faithful church near them. It has no service time and no invitation
to visit; keep it that way.

## Working on it

Needs Node 22.

    npm install
    npm run dev      # preview at http://localhost:4321
    npm run build    # builds the site into dist/

## Where things are

| What | Where |
|---|---|
| The church's name, its links and accounts, the project's links, the test sermons' placeholder preacher, the menu, the leaders, the home page's words, and the words urging a reader to find a church (`find_a_church`) | `src/data/site.js` |
| Home page layout | `src/pages/index.astro` |
| About this demonstration | `src/pages/about.astro` |
| Other pages | `src/pages/` (one file per page; `.md` files are plain Markdown) |
| The old `/plan-your-visit/` address, sent to `/about/` | `astro.config.mjs` |
| Header, menu, footer, share tags | `src/layouts/Base.astro` |
| Inner page header | `src/layouts/Page.astro` |
| Colours, type and layout | `src/styles/site.css` |
| Icons and the share picture | `public/` |

Anything set to `null` in `src/data/site.js` is left off the site: an email, a giving
link, each account (and its card under "What you can look at"), the footer lines.

To add a page, add a `.md` file to `src/pages/` with this at the top:

    ---
    layout: ../layouts/Page.astro
    title: Page title
    ---

and add it to the menu in `src/data/site.js`.

## Latest sermon

The "Latest sermon" card reads `latest.json` from the sermons site
(https://sermons.faithalone.dev, built from this organisation's `church-kit`) when the
site is built, and again in the visitor's browser, so it stays current without
rebuilding this site.
