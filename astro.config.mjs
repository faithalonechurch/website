import { defineConfig } from 'astro/config';
import church from './church.js';
import kit from './kit/astro.mjs';

export default defineConfig({
  site: church.url,
  integrations: [kit()],
  // An address from the first website, which may still be linked to.
  redirects: { '/plan-your-visit': '/sundays/' },
  devToolbar: { enabled: false },
  // The minifier joins `font: 800 2rem/1 X` and `font-stretch: 75%` into a rule no browser reads.
  vite: { build: { cssMinify: false } },
});
