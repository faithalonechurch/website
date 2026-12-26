// For whole pages only (see sermons-today.mjs): ChurchKit's own stylesheet, made into one that a website can hold.
//
// ChurchKit styles a whole page: its body, its headings, every link. Inside a church's website
// those are the website's. So this keeps what ChurchKit says about its own parts (a player, a
// row in a list, a card for a topic), holds it inside .ck, and leaves the rest to you:
//   - bare rules for body, headings and links go: yours apply
//   - its colours and fonts become variables named --ck-…, set in src/styles/sermons.css
//   - a class of yours with the same name (.card, .row, .hero) does not reach in
import postcss from 'postcss';

export const SCOPE = '.ck';

// What each variable is until src/styles/sermons.css says otherwise. They follow the text's
// own colour, so the pages can be read before anybody has set one.
export const DEFAULTS = {
  bg: 'transparent',
  surface: 'Canvas',
  text: 'currentColor',
  muted: 'var(--ck-text, currentColor)',
  line: 'color-mix(in srgb, currentColor 25%, transparent)',
  accent: 'LinkText',
  'on-accent': 'Canvas',
  'accent-soft': 'color-mix(in srgb, currentColor 8%, transparent)',
  mark: 'Mark',
  reading: 'color-mix(in srgb, currentColor 7%, transparent)',
  'band-text': 'var(--ck-text, currentColor)',
  'band-muted': 'var(--ck-muted, currentColor)',
  'band-line': 'var(--ck-line, color-mix(in srgb, currentColor 25%, transparent))',
  shadow: 'none',
  display: 'inherit',
  sans: 'inherit',
  radius: '0px',
  'pill-radius': '0px',
  'logo-height': '2rem',
  'wordmark-case': 'none',
  'wordmark-spacing': 'normal',
  'heading-case': 'none',
  'heading-spacing': 'normal',
  width: 'none',
};

const FRAME = /^\.(bar|brand|mark|wordmark|site-footer|band)\b/;
const BARE = /^(\*|html|body|h1|h2|h1, h2)$/;

export function sermonStyles(css) {
  const root = postcss.parse(css);
  const classes = new Set();

  // Its colours, light and dark, are the website's to say. The print sheet keeps its own.
  root.walkAtRules('media', (at) => { if (/prefers-color-scheme/.test(at.params)) at.remove(); });

  root.walkRules((rule) => {
    const print = rule.parent.type === 'atrule' && /print/.test(rule.parent.params);
    if (rule.parent.type === 'atrule' && /keyframes|page/.test(rule.parent.name)) return;
    if (rule.selector === ':root') {
      if (!print) return rule.remove();
      rule.walkDecls((d) => { d.prop = d.prop.replace(/^--/, '--ck-'); d.important = true; });
      return;
    }
    const kept = rule.selectors.map((s) => {
      if (print && /^(html|body)$/.test(s)) return s;
      if (BARE.test(s) || FRAME.test(s) || s === ':focus-visible') return null;
      for (const [, name] of s.matchAll(/\.([a-zA-Z_][\w-]*)/g)) classes.add(name);
      // A bare link rule is for ChurchKit's own links, the ones with a class. Others are yours.
      if (/^a(:[\w-]+)?$/.test(s)) return `${SCOPE} :where(${s})[class]`;
      return `${SCOPE} ${s}`;
    }).filter(Boolean);
    if (kept.length) rule.selectors = kept; else rule.remove();
  });

  root.walkDecls((d) => {
    if (d.prop.startsWith('--ck-')) return;
    // `font: 600 0.8rem var(--sans)` cannot take `inherit`, so it is said in parts.
    const font = d.prop === 'font' && d.value.match(/^(\d+) (\S+?)(?:\/\S+)? (var\(--(?:sans|display)\))$/);
    if (font) {
      d.cloneBefore({ prop: 'font-weight', value: font[1] });
      d.cloneBefore({ prop: 'font-size', value: font[2] });
      d.prop = 'font-family'; d.value = font[3];
    }
    d.value = d.value.replace(/var\(--([\w-]+)\)/g, (_, name) => `var(--ck-${name}, ${DEFAULTS[name] ?? 'initial'})`);
  });
  root.walkAtRules((at) => { if (at.nodes && !at.nodes.length) at.remove(); });

  const own = [...classes].filter((c) => !['print-only'].includes(c)).map((c) => '.' + c).join(', ');
  return `/* Made by kit/sermon-styles.mjs from ChurchKit's stylesheet. Change src/styles/sermons.css, not this. */
${SCOPE} :is(${own}) { all: revert; box-sizing: border-box; }
${SCOPE} *, ${SCOPE} *::before, ${SCOPE} *::after { box-sizing: border-box; }
${root.toString()}
/* The website's own frame decides how wide the page is and what is around it. */
${SCOPE} .wrap { max-width: var(--ck-width, none); padding-inline: 0; }
${SCOPE} .hero, ${SCOPE} .hero.slim { padding-block: 0 1.5rem; }
${SCOPE} :is(.jump, .books, .pager) a { text-decoration: none; }
${SCOPE} :is(.jump, .books, .pager) a:hover { text-decoration: underline; }
${SCOPE} #q { background: var(--ck-surface, Canvas); color: var(--ck-text, inherit); border-color: var(--ck-line, color-mix(in srgb, currentColor 40%, transparent)); }
${SCOPE} #q::placeholder { color: var(--ck-muted, var(--ck-text, currentColor)); opacity: 1; }
${SCOPE} .search-box svg { stroke: var(--ck-muted, var(--ck-text, currentColor)); }
${SCOPE} mark { background: var(--ck-mark, Mark); color: var(--ck-on-mark, inherit); border-radius: 3px; padding: 0 2px; }
${SCOPE} .player { top: var(--ck-sticky-top, 0.5rem); }
${SCOPE} .transcript p[data-t] { scroll-margin-block: 9rem; }
${SCOPE} [hidden] { display: none !important; }
${SCOPE}.overlays { position: static; }
@media print {
  body *:not(:has(${SCOPE})):not(${SCOPE}):not(${SCOPE} *) { display: none !important; }
}
`;
}

// The other half: the website's own CSS. It is written for the pages without a frame, where every name of ChurchKit's begins with ck-.
//   - `.ck-row` and `#ck-q` become `.row` and `#q`, held inside .ck
//   - a class of the website's never means something inside a sermon page: `.hero h1` becomes
//     `.hero:not(:where(.ck *)) h1`, so ChurchKit's own .hero, and what is in it, is let alone. It adds nothing to a rule's weight
const OUTSIDE = `:not(:where(${SCOPE} *))`;
const OURS = /[.#]ck(?![\w-])|[.#]ck-/;

function inside(selector) {
  const named = selector.replace(/\.ck-(?!top\b|main\b)([\w-]+)/g, '.$1').replace(/#ck-([\w-]+)/g, '#$1');
  return /\.ck(?![\w-])|\.ck-(top|main)\b/.test(named) ? named : `:where(${SCOPE}) ${named.trim()}`;
}

export function keepOutside(selector) {
  if (OURS.test(selector)) return inside(selector);
  let out = '', depth = 0, not = 0;
  for (let i = 0; i < selector.length;) {
    const rest = selector.slice(i);
    const skip = rest.match(/^(\[(?:"[^"]*"|'[^']*'|[^\]])*\]|"[^"]*"|'[^']*'|\\.)/);
    if (skip) { out += skip[0]; i += skip[0].length; continue; }
    if (rest[0] === '(') { depth++; if (!not && /:not$/.test(out)) not = depth; }
    if (rest[0] === ')') { if (not === depth) not = 0; depth--; }
    const name = rest.match(/^\.(?:\\.|[\w-]|[^\x00-\x7F])+/);
    if (name) { out += name[0] + (not ? '' : OUTSIDE); i += name[0].length; continue; }
    out += rest[0]; i++;
  }
  return out;
}

export const websiteClassesStayOutside = () => ({
  postcssPlugin: 'rafters',
  Rule(rule) {
    if (rule.parent?.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
    const next = rule.selectors.map(keepOutside);
    if (next.join() !== rule.selectors.join()) rule.selectors = next;
  },
});
websiteClassesStayOutside.postcss = true;
