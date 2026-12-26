// node kit/run.mjs build     Astro, told first to send nothing to anybody. npm run build and npm run dev come through here.
import './quiet.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
await import(pathToFileURL(path.resolve('node_modules/astro/bin/astro.mjs')).href);
