// Fetches the church's finished sermon pages into sermon-pages/. `npm run build` does this first, so a new build always has the newest.
// The whole branch is taken as it stands: ChurchKit's whole pages today, and its inside/ folder when there is one. kit/sermons.mjs reads either.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const FROM = process.env.SERMONS_FROM || 'https://github.com/faithalonechurch/sermons', BRANCH = 'site';
const HERE = 'sermon-pages', NEW = 'sermon-pages.new';

fs.rmSync(NEW, { recursive: true, force: true });
const got = spawnSync('git', ['clone', '--quiet', '--depth', '1', '--branch', BRANCH, FROM, NEW], { stdio: 'inherit' });
const whole = got.status === 0 && (fs.existsSync(`${NEW}/index.html`) || fs.existsSync(`${NEW}/inside/site.json`));
if (whole) {
  fs.rmSync(`${NEW}/.git`, { recursive: true, force: true });
  fs.rmSync(HERE, { recursive: true, force: true });
  fs.renameSync(NEW, HERE);
  console.log(`Sermons: the newest pages are in ${HERE}/, from ${FROM}, branch ${BRANCH}.`);
} else {
  fs.rmSync(NEW, { recursive: true, force: true });
  // On GitHub there is never an older copy, so the build stops there and the website that is up stays up.
  if (!fs.existsSync(HERE)) { console.error(`Sermons: nothing usable came from ${FROM}, branch ${BRANCH}. The website is not built without them.`); process.exit(1); }
  console.warn(`Sermons: nothing usable came from ${FROM}. Going on with the pages that are in ${HERE}/ already, which may be old.`);
}
