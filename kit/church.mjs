// The church's facts, ready for a page to use.
import church from '../church.js';
import { hasSermons } from './sermons.mjs';

export { church };

/** '18:30' -> '6:30 pm' (or whatever `locale` says; '10:00' -> '10 am') */
export function clock(time, locale = 'en-US') {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  const text = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })
    .format(new Date(Date.UTC(2000, 0, 1, h, m)));
  return locale.startsWith('en-US') ? text.replace(':00', '').replace(' AM', ' am').replace(' PM', ' pm').replace(/\s/, '\u00a0') : text;
}

/** When a meeting is: 'Sunday, 10 am to 11:15 am', 'Wednesday evenings', 'The first Friday of the month, 7 pm' */
export function when(service) {
  const times = [service.time, service.ends].filter(Boolean).map((t) => clock(t)).join(' to ');
  return [service.when || service.day, times].filter(Boolean).join(', ');
}

/** '2026-06-01' -> 'Monday, June 1' (give Intl options for another form) */
export function day(date, options = { weekday: 'long', month: 'long', day: 'numeric' }, locale = 'en-US') {
  return new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...options }).format(new Date(date + 'T00:00:00Z'));
}

/** An address as lines: ['The Grange', '4 Hill Road', 'Springfield, IL 60000'] */
export function lines(place = church.place) {
  const town = [place.city, [place.region, place.postcode].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return [place.name, place.street, town].filter(Boolean);
}

/**
 * A link to a map, or '' when there is none to give: no street and no building's name yet, or `map: false` in church.js.
 * So write  {mapLink() && <a href={mapLink()}>Map</a>}
 */
export function mapLink(place = church.place) {
  const has = (v) => !!v && !String(v).includes('[[');
  if (place.map === false) return '';
  if (has(place.map)) return place.map;
  if (!has(place.street) && !(has(place.name) && has(place.city))) return '';
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lines(place).join(', '));
}

/** Today where the church is, as '2026-05-31', on the day the website is built. */
export function today() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: church.timezone }).format(new Date());
}

/** The menu, with `current` on the page being shown. menu(Astro.url.pathname) */
export function menu(path = '') {
  const at = path.replace(/\/?$/, '/');
  const one = (item) => {
    const items = item.items?.map(one).filter(Boolean);
    if (!hasSermons() && item.href?.startsWith('/sermons/')) return null;
    if (item.items && !items.length) return null;
    const inside = item.href && item.href !== '/' && at.startsWith(item.href.replace(/\/?$/, '/'));
    return { ...item, items, current: item.href === at || !!inside || !!items?.some((i) => i.current) };
  };
  return church.menu.map(one).filter(Boolean);
}

/**
 * What search engines read: the church, where it is and when it meets. '' when church.js says
 * tellSearchEngines: false, or when there is no name yet. A fact that is missing is left out, and a
 * meeting that is not every week at a time is too: there is no honest way to say it here.
 */
export function structuredData() {
  const has = (v) => !!v && !String(v).includes('[[');
  if (church.tellSearchEngines === false || !has(church.name)) return '';
  const { place } = church;
  const weekly = church.services.filter((s) => has(s.name) && !s.when && has(s.day) && has(s.time) && has(s.ends));
  const given = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => (Array.isArray(v) ? v.length : has(v))));
  return JSON.stringify(given({
    '@context': 'https://schema.org', '@type': 'Church', name: church.name,
    url: church.url.includes('example.org') ? '' : church.url,
    description: church.description, telephone: church.phone, email: church.email,
    address: has(place.street) && has(place.city) ? [given({
      '@type': 'PostalAddress', streetAddress: place.street, addressLocality: place.city,
      addressRegion: place.region, postalCode: place.postcode, addressCountry: place.country,
    })] : '',
    sameAs: church.elsewhere.map((e) => e.href),
    openingHoursSpecification: weekly.map((s) => ({
      '@type': 'OpeningHoursSpecification', description: s.name, dayOfWeek: 'https://schema.org/' + s.day, opens: s.time, closes: s.ends,
    })),
  })).replace(/</g, '\\u003c');
}
