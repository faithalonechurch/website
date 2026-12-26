// Astro sends usage figures to its makers unless it is told not to, and asks about it the first time. This website does neither.
// It is said here for every way of running it: npm run (kit/run.mjs), and a host that starts Astro by itself (astro.config.mjs).
process.env.ASTRO_TELEMETRY_DISABLED = '1';
