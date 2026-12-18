import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://faithalone.dev',
  // The old visit page, from before the site said plainly that it is a demonstration.
  redirects: {
    '/plan-your-visit': '/about/',
  },
});
