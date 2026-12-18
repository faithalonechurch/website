# Faith Alone Church: the website

The church's website at https://faithalone.dev, built with [Astro](https://astro.build)
and served by GitHub Pages. Every push to `main` builds and publishes it.

## Working on it

Needs Node 22.

    npm install
    npm run dev      # preview at http://localhost:4321
    npm run build    # builds the site into dist/

## Where things are

| What | Where |
|---|---|
| The church's name, service time, links, where it meets, the menu, the leaders, and the home page's words | `src/data/site.js` |
| Home page layout | `src/pages/index.astro` |
| Other pages | `src/pages/` (one file per page; `.md` files are plain Markdown) |
| Header, menu, footer, share tags | `src/layouts/Base.astro` |
| Inner page header | `src/layouts/Page.astro` |
| Colours, type and layout | `src/styles/site.css` |
| Icons and the share picture | `public/` |

Anything set to `null` in `src/data/site.js` is left off the site: an address, an email,
a giving link, each social link.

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
