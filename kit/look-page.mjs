// What `npm run look` runs inside each page. It measures, and holds no opinion: what it cannot be
// sure of it leaves out. Put into a page once by look.mjs; then window.__look has these functions.
export function inside() {
  const px = (v) => parseFloat(v) || 0;
  let styles = new Map(), shown = new Map();
  const fresh = () => { styles = new Map(); shown = new Map(); };
  const style = (e) => { let s = styles.get(e); if (!s) styles.set(e, s = getComputedStyle(e)); return s; };
  const seen = (e) => {
    let v = shown.get(e);
    if (v === undefined) { v = e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); if (v) { const b = e.getBoundingClientRect(); v = b.width > 1 && b.height > 1; } shown.set(e, v); }
    return v;
  };
  const short = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '');
  const say = (e) => { const w = (e.getAttribute('aria-label') || e.textContent || e.getAttribute('alt') || e.getAttribute('src') || '').trim().replace(/\s+/g, ' ').slice(0, 40); return `<${short(e)}>${w ? ` "${w}"` : ''}`; };
  // Where a thing stands, without its words: the same fault on two pages has the same one.
  const place = (e) => { const out = []; for (let a = e; a && a !== document.documentElement && out.length < 4; a = a.parentElement) out.unshift(short(a)); return out.join(' > '); };
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  canvas.canvas.width = canvas.canvas.height = 1;
  const colours = new Map();
  const colour = (v) => { let c = colours.get(v); if (!c) { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = '#000'; canvas.fillStyle = v; canvas.fillRect(0, 0, 1, 1); colours.set(v, c = [...canvas.getImageData(0, 0, 1, 1).data]); } return c; };
  const fonts = new Map();
  const font = (s) => {
    const name = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    let f = fonts.get(name);
    if (!f) { canvas.font = name; const m = canvas.measureText('x'); fonts.set(name, f = { up: m.fontBoundingBoxAscent, down: m.fontBoundingBoxDescent, x: m.actualBoundingBoxAscent }); }
    return f;
  };
  const SILENT = 'script, style, noscript, template, svg, option, [aria-hidden="true"]';
  const texts = function* () { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) if (n.data.trim() && !n.parentElement.closest(SILENT)) yield n; };
  const rectsOf = (n) => { const r = document.createRange(); r.selectNodeContents(n); return [...r.getClientRects()]; };
  // How much of what is behind it a thing hides: 1 all of it, 0 none, null not to be known.
  const hides = (e) => {
    if (e.matches('svg, svg *, canvas, video, iframe, object, embed')) return null;
    const s = style(e);
    for (let a = e; a; a = a.parentElement) if (+style(a).opacity < 1 || style(a).mixBlendMode !== 'normal') return null;
    if (s.clipPath !== 'none' || s.maskImage !== 'none') return null;
    if (e.tagName === 'IMG') return /\.jpe?g($|\?)/i.test(e.currentSrc) ? 1 : null;
    const a = colour(s.backgroundColor)[3];
    return a === 255 ? 1 : a || s.backgroundImage !== 'none' || s.backdropFilter !== 'none' ? null : 0;
  };

  /** Every fault in where things stand, at the width the window has now. */
  async function geometry() {
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); // the page has answered to its new width
    fresh(); scrollTo(0, 0);
    const vw = document.documentElement.clientWidth, found = [];
    const add = (kind, e, much, what, at, key) => { const b = at || e.getBoundingClientRect(); found.push({ kind, key: key || place(e), much: Math.round(much), what, at: [b.left + scrollX, b.top + scrollY, b.right - b.left, b.bottom - b.top].map(Math.round) }); };
    const everything = [...document.body.querySelectorAll('*')];
    const over = document.documentElement.scrollWidth - vw, pageWide = over > 1;

    // ---- wider than the screen ----
    const bad = [];
    for (const el of everything) {
      if (el.closest('svg') && el.tagName !== 'svg') continue;
      const b = el.getBoundingClientRect();
      if ((b.right <= vw + 1.5 && b.left >= -1.5) || b.right <= 0 || !seen(el)) continue;   // left of the screen: out of sight on purpose, as a skip link is
      let held = false, scrolls = false; const fixed = style(el).position === 'fixed';
      for (let e = el.parentElement; e && e !== document.documentElement; e = e.parentElement) { const o = style(e).overflowX; if (/auto|scroll/.test(o)) scrolls = true; if (/hidden|clip/.test(o)) held = true; }
      if (scrolls || (fixed && b.left >= vw) || (b.left >= vw && held)) continue;
      const words = !el.closest('[aria-hidden="true"]') && [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim() && rectsOf(n).some((r) => r.width > 3 && (r.right > vw + 1.5 || r.left < -1.5)));
      if ((pageWide && !held && b.right > vw + 1.5) || words) bad.push([el, b.right - vw, b.left]);
    }
    const last = new Set(bad.map(([el]) => el)); for (const [el] of bad) for (let a = el.parentElement; a; a = a.parentElement) last.delete(a);
    // What goes the furthest stands for all that go with it: they have one cause.
    const deepest = bad.filter(([el]) => last.has(el)).sort((a, b) => Math.max(b[1], -b[2]) - Math.max(a[1], -a[2]));
    const too = new Set(deepest.map(([el]) => el));
    if (deepest.length) {
      const [el, right, left] = deepest[0], more = deepest.length > 1 ? `, and ${deepest.length - 1} more with it` : '';
      add('Wider than the screen', el, Math.max(right, -left), right > 1 ? `${say(el)} goes ${Math.round(right)}px past the right edge${more}${pageWide ? ', and the page scrolls sideways' : ''}` : `${say(el)} begins ${Math.round(-left)}px off the left edge${more}`);
    }
    if (pageWide && !deepest.length) add('Wider than the screen', document.body, over, `the page scrolls sideways: it is ${over}px wider than the screen`, { left: 0, right: vw, top: 0, bottom: 300 });

    // ---- content that sticks out of the space its container keeps at the side ----
    // The container is the nearest box with padding or a margin there. Not counted: what is placed or shifted on purpose
    // (position, transform, a negative margin), what scrolls or is cut off, and what runs exactly to the edge of a box or of the screen.
    const shows = (e) => e.matches('img, video, audio, iframe, input, select, textarea, button, table') || e.textContent.trim();
    const taken = new Set();
    const shifted = (c) => /absolute|fixed/.test(c.position) || c.transform !== 'none' || c.translate !== 'none' || c.rotate !== 'none' || px(c.marginLeft) < 0 || px(c.marginRight) < 0 || (c.position === 'relative' && (px(c.left) || px(c.right)));
    const boxes = everything.filter((e) => seen(e) && !e.closest('svg, select, [aria-hidden="true"]')).reverse(); // the innermost first
    for (const side of ['Right', 'Left']) {
      const right = side === 'Right', past = (r, limit) => (right ? r.right - limit : limit - r.left);
      const edges = (e) => { const out = [right ? vw : 0]; for (let a = e; a && a !== document.documentElement; a = a.parentElement) { const b = a.getBoundingClientRect(); out.push(right ? b.right : b.left); } return out; };
      for (const box of boxes) {
        const s = style(box);
        if (/inline|contents|table-row|none/.test(s.display) && !/inline-(block|flex|grid)/.test(s.display)) continue;
        const pad = px(s['padding' + side]), margin = px(s['margin' + side]);
        if ((pad < 4 && !(margin >= 4 && box.clientWidth > 120)) || !/visible/.test(s.overflowX)) continue;
        if (box.clientWidth - px(s.paddingLeft) - px(s.paddingRight) < 24) continue;
        const b = box.getBoundingClientRect();
        const limit = right ? b.right - px(s.borderRightWidth) - pad : b.left + px(s.borderLeftWidth) + pad;
        let worst = null;
        const go = (el) => {
          for (const n of el.childNodes) {
            if (n.nodeType === 3 && n.data.trim()) for (const c of rectsOf(n)) { const o = past(c, limit); if (c.width > 3 && o > 3 && (!worst || o > worst.over)) worst = { over: o, el, at: c }; }
            if (n.nodeType !== 1 || n.matches('script, style, svg, option, [aria-hidden="true"]') || !seen(n)) continue;
            const c = style(n);
            if (shifted(c)) continue;
            const r = n.getBoundingClientRect(), o = past(r, limit);
            if (o > 3 && c.display !== 'inline' && c.display !== 'contents' && shows(n)) { if (!worst || o > worst.over) worst = { over: o, el: n, at: r }; continue; }
            if (/visible/.test(c.overflowX)) go(n);
          }
        };
        go(box);
        if (!worst) continue;
        const end = right ? worst.at.right : worst.at.left;
        if (edges(box).some((e) => Math.abs(e - end) < 1.5)) continue;
        if ([...taken].some((t) => t.contains(worst.el) || worst.el.contains(t))) continue;
        taken.add(worst.el);
        // What in it cannot get any narrower: the innermost thing that is too wide even at its narrowest.
        let cause = box, needs = 0, room = 0;
        const narrowest = (e) => { const was = e.getAttribute('style'); e.style.cssText += ';width:min-content!important;min-width:0!important;max-width:none!important;flex:none!important'; const w = e.getBoundingClientRect().width; if (was === null) e.removeAttribute('style'); else e.setAttribute('style', was); return w; };
        for (let next = cause; next;) {
          cause = next; next = null;
          for (const k of cause.children) {
            if (!seen(k) || k.closest('svg') || /absolute|fixed/.test(style(k).position)) continue;
            const r = k.getBoundingClientRect(), whole = cause.getBoundingClientRect(), space = Math.abs(limit - (right ? r.left : r.right)), w = narrowest(k);
            // Too wide by itself, and not only pushed along by what stands before it.
            if (w > space + 3 && w > Math.abs(limit - Math[right ? 'max' : 'min'](right ? whole.left : whole.right, right ? b.left : b.right)) - (cause === box ? pad : 0)) { next = k; needs = w; room = space; break; }
          }
        }
        add('Sticks out of its container', worst.el, worst.over, `${say(box)} keeps ${Math.round(right ? b.right - limit : limit - b.left) || Math.round(margin)}px at its ${side.toLowerCase()}, and what is in it goes ${Math.round(worst.over)}px past that${needs ? `: ${say(cause)} cannot be narrower than ${Math.round(needs)}px, and has room for ${Math.round(room)}px` : `: ${say(worst.el)}`}`, worst.at);
      }
    }

    // ---- every line of text: where its letters certainly are ----
    // From the baseline up to the height of an x. The box a browser gives a line is taller, by as much as the font likes.
    const lines = [], cut = new Set(), out = new Set(), edge = { left: [], right: [] };
    for (const n of texts()) {
      const el = n.parentElement;
      if (!seen(el)) continue;
      const s = style(el), f = font(s);
      let unsure = s.writingMode !== 'horizontal-tb', loose = false, scrolls = false; const clips = [];
      for (let e = el; e && e !== document.body; e = e.parentElement) {
        const c = style(e);
        if (c.rotate !== 'none' || c.scale !== 'none' || (c.transform !== 'none' && !/^matrix\(1, 0, 0, 1,/.test(c.transform)) || +c.opacity < 0.3 || c.webkitLineClamp !== 'none') unsure = true;
        if (/fixed|sticky/.test(c.position)) loose = true;
        if (/auto|scroll/.test(c.overflowX + c.overflowY)) scrolls = true;
        if (/hidden|clip/.test(c.overflowX + c.overflowY) || c.clipPath !== 'none') clips.push([e, c]);
      }
      const at = rectsOf(n).filter((c) => c.width > 3 && c.height > 3);
      if (!scrolls && !clips.some(([, c]) => c.position === 'absolute' && c.clipPath !== 'none')) {
        if (at.some((c) => c.left > -c.width && c.left < 4)) edge.left.push(el);
        if (!pageWide && at.some((c) => c.right > vw - 4 && c.left < vw - 4)) edge.right.push(el); // past it is another fault, said above
      }
      if (unsure) continue;
      for (const c of at) {
        // A first letter of its own size, or another font than the one asked for: where its letters are is not known.
        if (Math.abs(c.height - (f.up + f.down)) > 2.5) continue;
        const base = c.top + f.up, line = { el, n, left: c.left, right: c.right, top: base - f.x, bottom: base, loose };
        let whole = true;
        for (const [e, k] of clips) {
          const b = e.getBoundingClientRect();
          if (line.left < b.left - 1 || line.right > b.right + 1 || line.top < b.top - 1 || line.bottom > b.bottom + 1) whole = false;
          // Letters cut off at the side, where nothing can bring them back.
          const lost = Math.max(line.right - b.right, b.left - line.left);
          if (lost > 4 && line.left < b.right - 4 && line.right > b.left + 4 && b.width > 24 && b.bottom > line.bottom && b.top < line.top && !scrolls && k.clipPath === 'none' && k.textOverflow === 'clip' && style(el).textOverflow === 'clip' && !cut.has(el)) {
            let placed = false; for (let a = el; a && a !== e; a = a.parentElement) if (shifted(style(a))) placed = true;
            if (!placed) { cut.add(el); add('Text cut off', el, lost, `${say(el)} loses ${Math.round(lost)}px of its words at the side of ${say(e).split(' "')[0]}`, line); }
          }
        }
        if (whole) lines.push(line);
        // Out of the coloured or bordered box it is in.
        if (!whole || scrolls || too.has(el) || out.has(el) || [...taken].some((t) => t.contains(el) || el.contains(t))) continue;
        for (let e = el; e && e !== document.body; e = e.parentElement) {
          const k = style(e); if (k.display === 'contents') continue;
          const inline = k.display === 'inline', b = e.getBoundingClientRect();
          const bordered = ['Top', 'Right', 'Bottom', 'Left'].every((d) => px(k[`border${d}Width`]) && colour(k[`border${d}Color`])[3] > 40);
          if (!inline && (bordered || colour(k.backgroundColor)[3] > 40)) {
            const [much, where] = [[line.right - b.right, 'right'], [b.left - line.left, 'left'], [line.bottom - b.bottom, 'bottom'], [b.top - line.top, 'top']].sort((p, q) => q[0] - p[0])[0];
            if (much > 3) { out.add(el); add('Sticks out of its container', el, much, `${say(el)} goes ${Math.round(much)}px past the ${where} of the box it is in, ${say(e).split(' "')[0]}`, line); }
            break;
          }
          if (shifted(k)) break;
        }
      }
    }
    for (const side of ['left', 'right']) if (edge[side].length) { const e = edge[side][0]; add('Text touching the edge of the screen', e, 1, `${say(e)}${edge[side].length > 1 ? ' and others' : ''} at the ${side} edge, with less than 4px between`, null, side); }

    // ---- one thing over another ----
    // Seen from above at that spot: which is on top, and does anything between hide the lower one?
    const stack = (x, y) => { scrollTo(0, Math.max(0, y - innerHeight / 2)); const st = document.elementsFromPoint(x, y - scrollY); scrollTo(0, 0); return st; };
    const steady = lines.filter((l) => !l.loose).sort((a, b) => a.top - b.top);
    const met = new Set();
    for (let i = 0; i < steady.length && met.size < 6; i++) for (let j = i + 1; j < steady.length && steady[j].top < steady[i].bottom - 2; j++) {
      const a = steady[i], b = steady[j];
      const deep = Math.min(a.bottom, b.bottom) - b.top, wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      if (deep < Math.max(2, 0.35 * Math.min(a.bottom - a.top, b.bottom - b.top)) || wide < 5 || met.has(b.el)) continue;
      const st = stack(Math.max(a.left, b.left) + wide / 2, b.top + deep / 2), ia = st.indexOf(a.el), ib = st.indexOf(b.el);
      if (ia < 0 || ib < 0) continue;
      const between = st.slice(Math.min(ia, ib), Math.max(ia, ib));
      if (between.some((e) => hides(e) !== 0)) continue;
      met.add(b.el); add('One thing over another', b.el, deep, a.el === b.el ? `the lines of ${say(a.el)} run into each other` : `${say(a.el)} and ${say(b.el)} are written over each other`, b);
    }
    scrollTo(0, 0);
    // Something solid that lies across part of a line, with the rest of the line showing.
    const solid = everything.filter((e) => seen(e) && (e.tagName === 'IMG' || colour(style(e).backgroundColor)[3] === 255) && hides(e) === 1 && !/fixed|sticky/.test(style(e).position)).map((e) => ({ e, b: e.getBoundingClientRect() }));
    const hidden = new Set();
    for (const l of steady) for (const { e, b } of solid) {
      if (hidden.size > 5 || hidden.has(l.el)) break;
      const wide = Math.min(l.right, b.right) - Math.max(l.left, b.left), y = (l.top + l.bottom) / 2;
      if (wide < 6 || b.top > y - 1 || b.bottom < y + 1 || (b.left <= l.left && b.right >= l.right) || e.contains(l.el) || l.el.contains(e)) continue;
      let moving = false; for (let a = e; a; a = a.parentElement) if (/fixed|sticky/.test(style(a).position)) moving = true;
      if (moving) continue;
      const x = Math.max(l.left, b.left) + wide / 2, st = stack(x, y), it = st.indexOf(e), text = st.indexOf(l.el);
      if (it >= 0 && text > it) { hidden.add(l.el); add('One thing over another', l.el, wide, `${say(e)} lies over ${Math.round(wide)}px of the words of ${say(l.el)}`, l, `${place(l.el)} covered`); }
      scrollTo(0, 0);
    }
    scrollTo(0, 0);

    // ---- a coloured bar that stops partway, because a rule for every <p> (or other plain element) limits how wide it is ----
    const rules = [];
    const read = (list) => { for (const r of list) { if (r.cssRules && r.media && !matchMedia(r.media.mediaText).matches) continue; if (r.selectorText && r.style?.maxWidth) rules.push(r); if (r.cssRules) read(r.cssRules); } };
    for (const sheet of document.styleSheets) { try { read(sheet.cssRules); } catch { /* another website's */ } }
    if (rules.length) for (const el of boxes) {
      const s = style(el);
      if (s.maxWidth === 'none' || s.display !== 'block' || s.float !== 'none' || /absolute|fixed/.test(s.position) || el.style.maxWidth) continue;
      if (s.backgroundImage === 'none' && !colour(s.backgroundColor)[3]) continue;
      const b = el.getBoundingClientRect(), up = el.parentElement.getBoundingClientRect();
      if (b.left > 1 || up.left > 1 || up.right < vw - 1 || b.right > vw - 8 || Math.abs(b.width - px(s.maxWidth)) > 1) continue;
      const mine = rules.filter((r) => { try { return el.matches(r.selectorText); } catch { return false; } });
      if (mine.length && mine.every((r) => r.selectorText.split(',').filter((x) => { try { return el.matches(x); } catch { return false; } }).every((x) => !/[.#[]/.test(x)))) add('A bar that stops partway', el, vw - b.right, `${say(el)} is a coloured bar that begins at the left edge of the screen and stops at ${Math.round(b.right)}px of ${vw}: the rule "${mine[0].selectorText} { max-width: ${mine[0].style.maxWidth} }" limits it`);
    }
    return found;
  }

  /** Every piece of text: where it is, the colours it is written in, and whether it is large. Then look.mjs finds its letters in the picture. */
  function words() {
    fresh();
    const out = [], hidden = [];
    const add = (el, rects, words, pseudo) => {
      const s = style(el);
      if (s.visibility !== 'visible' || !words.trim()) return;
      let opacity = 1, unsure = false;
      for (let e = el; e; e = e.parentElement) { const c = style(e); opacity *= +c.opacity; if (c.filter !== 'none' || c.mixBlendMode !== 'normal' || /text/.test(c.backgroundClip)) unsure = true; }
      if (opacity < 0.05) { if (!el.closest('nav, dialog, kit-menu, [aria-hidden="true"], [popover]')) hidden.push(words.trim().slice(0, 50)); return; }
      if (unsure || px(s.webkitTextStrokeWidth) || el.closest('svg, option, [aria-hidden="true"], :disabled')) return;
      const paint = (c) => { const v = c.webkitTextFillColor !== c.color ? c.webkitTextFillColor : c.color, size = px(c.fontSize); return { col: colour(v), large: size >= 24 || (size >= 18.66 && +c.fontWeight >= 700) }; };
      const inks = [paint(pseudo ? getComputedStyle(el, pseudo) : s)];
      // A drop capital is a colour, and a size, of its own. The rule may stand on a box around this one.
      if (!pseudo) for (let e = el; e && e !== document.body; e = e.parentElement) { const first = paint(getComputedStyle(e, '::first-letter')); if (first.col.join() !== paint(style(e)).col.join()) inks.push(first); if (style(e).display !== 'inline') break; }
      const boxes = rects.filter((r) => r.width > 3 && r.height > 3).map((r) => [r.left + scrollX, r.top + scrollY, r.right + scrollX, r.bottom + scrollY]);
      if (boxes.length) out.push({ words: words.trim().replace(/\s+/g, ' ').slice(0, 50), boxes: boxes.slice(0, 6), inks, opacity, tag: short(el) });
    };
    for (const n of texts()) { if (out.length > 1500) break; if (n.parentElement.checkVisibility()) add(n.parentElement, rectsOf(n), n.data); }
    for (const el of document.querySelectorAll('input, textarea, select')) {
      if (!el.checkVisibility() || /^(checkbox|radio|range|color|hidden)$/.test(el.type)) continue;
      add(el, [el.getBoundingClientRect()], el.tagName === 'SELECT' ? el.selectedOptions[0]?.textContent || '' : el.value || el.placeholder, !el.value && el.placeholder ? '::placeholder' : '');
    }
    return { out, hidden };
  }

  /** Pictures, names and what a keyboard can reach. */
  function parts() {
    fresh();
    const found = { stretched: [], broken: [], alt: [], nameless: [], unreachable: [] };
    for (const img of document.querySelectorAll('img')) {
      if (!img.hasAttribute('alt') && img.getAttribute('role') !== 'presentation') found.alt.push(`<img src="${img.getAttribute('src')?.slice(0, 80)}">`);
      if (!seen(img) || !img.complete) continue;
      const src = (img.currentSrc || img.src).replace(location.origin, '').slice(0, 80);
      if (!img.naturalWidth) { found.broken.push(src); continue; }
      const s = style(img);
      const w = img.clientWidth - px(s.paddingLeft) - px(s.paddingRight), h = img.clientHeight - px(s.paddingTop) - px(s.paddingBottom);
      const real = img.naturalWidth / img.naturalHeight, drawn = w / h;
      if (s.objectFit === 'fill' && Math.abs(drawn / real - 1) > 0.03 && !/\.svg/.test(src)) found.stretched.push(`${src} is ${real.toFixed(2)} wide for 1 high, and drawn ${drawn.toFixed(2)}`);
      img.dataset.lookWidth = s.objectFit === 'cover' ? Math.max(w, h * real) : w;
    }
    const named = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent.trim() || (el.getAttribute('aria-labelledby') || '').split(' ').map((i) => document.getElementById(i)?.textContent).join('') || [...el.querySelectorAll('img[alt], svg title')].map((e) => e.getAttribute('alt') || e.textContent).join('')).trim();
    for (const el of document.querySelectorAll('a[href], button, summary, [role="button"]')) if (seen(el) && !named(el) && !el.closest('[aria-hidden="true"]')) found.nameless.push(`${say(el)} has no words for someone who cannot see it`);
    for (const el of document.querySelectorAll('input:not([type=hidden], [type=submit], [type=button]), select, textarea')) if (seen(el) && !el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.title) found.nameless.push(`${say(el)} has no label`);
    // What a mouse can use and a keyboard cannot get to
    const CAN = 'a[href], button, input, select, textarea, summary, audio[controls], video[controls], iframe, [tabindex], [contenteditable]';
    window.__controls = [];
    for (const el of document.querySelectorAll('a, button, input, select, textarea, summary, [role="button"], [role="link"], [role="tab"], [onclick], [style*="cursor"], label, li, div, span')) {
      if (!seen(el) || el.closest('[aria-hidden="true"], [inert]') || el.disabled) continue;
      const native = el.matches('a[href], button, input, select, textarea, summary');
      const acts = native || el.matches('[role="button"], [role="link"], [onclick]') || (style(el).cursor === 'pointer' && style(el.parentElement).cursor !== 'pointer' && !el.closest(CAN) && !el.querySelector(CAN) && !(el.closest('label')));
      if (!acts || el.type === 'radio') continue;
      if (el.tabIndex < 0) found.unreachable.push(say(el)); else if (native) window.__controls.push(el);
    }
    return found;
  }

  async function realWidths() {
    const out = [];
    for (const img of document.querySelectorAll('img[data-look-width]')) {
      const src = img.currentSrc || img.src; if (/\.svg/.test(src)) continue;
      const i = new Image(); i.src = src; try { await i.decode(); } catch { continue; }
      if (+img.dataset.lookWidth > i.naturalWidth * 1.25) out.push(`${src.replace(location.origin, '').slice(0, 80)} is ${i.naturalWidth}px wide and drawn ${Math.round(+img.dataset.lookWidth)}px wide`);
    }
    return out;
  }

  /** Everything loaded: fonts, and pictures also where they wait to be scrolled to. */
  async function ready(scroll) {
    for (const i of document.images) i.loading = 'eager';
    if (scroll) for (let y = 0; y < Math.min(document.body.scrollHeight, 12000); y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 25)); }
    scrollTo(0, 0);
    await document.fonts.ready;
    await Promise.race([Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; }))), new Promise((r) => setTimeout(r, 4000))]);
  }
  /**
   * The fonts the page asks for first, that are not what its words are drawn in. A font of its own whose file did not come, or one with
   * no file, no @font-face and no place on this machine. Fonts that computers bring with them are not reported: this one may only lack them.
   */
  function fontsMissing() {
    fresh();
    const COMMON = /^(-apple-system|blinkmacsystemfont|arial|arial black|arial narrow|helvetica|helvetica neue|georgia|times|times new roman|verdana|tahoma|trebuchet ms|courier|courier new|segoe ui.*|sf .*|new york|roboto|roboto mono|ubuntu|cantarell|noto sans|noto serif|menlo|monaco|consolas|cascadia .*|palatino.*|book antiqua|garamond|cambria|calibri|candara|charter|iowan old style|baskerville|didot|optima|avenir.*|futura|gill sans.*|impact|lucida.*|apple color emoji|bitstream charter|sitka text|rockwell|franklin gothic.*|century gothic|copperplate|american typewriter|big caslon|hoefler text|comic sans ms|liberation .*|dejavu .*|ui-.*|system-ui|serif|sans-serif|monospace|cursive|fantasy|math|emoji|inherit|initial)$/i;
    const bare = (f) => f.trim().replace(/^["']|["']$/g, ''), asked = new Map(), out = [];
    for (const n of texts()) if (seen(n.parentElement)) { const f = bare(style(n.parentElement).fontFamily.split(',')[0]); if (!asked.has(f)) asked.set(f, n.parentElement); }
    const drawn = (family) => { canvas.font = `80px ${family}`; return canvas.measureText('mmMWliI1@').width; };
    for (const [f, el] of asked) {
      const faces = [...document.fonts].filter((x) => bare(x.family) === f);
      if (faces.some((x) => x.status === 'loaded')) continue;
      if (faces.some((x) => x.status === 'error')) out.push(`"${f}": its file could not be loaded, and ${say(el)} is drawn in another font`);
      else if (!faces.length && !COMMON.test(f) && ['monospace', 'serif'].every((g) => drawn(`"${f}", ${g}`) === drawn(g))) out.push(`"${f}": there is no file for it, and ${say(el)} is drawn in another font`);
    }
    return out;
  }
  window.__look = { geometry, words, parts, realWidths, ready, fontsMissing };
}
