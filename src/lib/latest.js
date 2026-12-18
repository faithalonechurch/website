import { site } from '../data/site.js';

// The newest sermon, published by the sermons site as latest.json.
// Returns null when it can't be fetched, and the pages fall back to a plain link.
export async function latestSermon() {
  try {
    const res = await fetch(`${site.sermons}/latest.json`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const s = await res.json();
    return s && s.title && s.url ? s : null;
  } catch {
    return null;
  }
}
