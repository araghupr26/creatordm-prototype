(async () => {
// Hauls: builds the main-story prototype as native Figma layers.
// Run once in an empty Figma design file (Scripter plugin, or Plugins > Development).
// Creates: Theme variables (Dark/Light), a Components page (variants + one interactive
// component), a Flow page with 9 linked screens and notes, and a Cover page.

const LOG = [];
async function step(name, fn) {
  try { await fn(); LOG.push('OK  ' + name); }
  catch (e) { LOG.push('ERR ' + name + ': ' + (e && e.message ? e.message : e)); }
}

const STYLES = ['Regular', 'Medium', 'Semi Bold', 'Bold'];
for (const s of STYLES) await figma.loadFontAsync({ family: 'Inter', style: s });

const hex = h => { h = h.replace('#', ''); return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 }; };
const W = 393, H = 852;

// ---------- Theme variables ----------
const V = {};
let THEME, DARK, LIGHT, ALIAS;
await step('Theme variables', async () => {
  THEME = figma.variables.createVariableCollection('Hauls theme');
  DARK = THEME.modes[0].modeId; THEME.renameMode(DARK, 'Dark');
  LIGHT = THEME.addMode('Light');
  const TOK = [
    ['bg', '#000000', '#FFFFFF'], ['surface', '#1E1E22', '#F2F2F5'], ['raised', '#2A2A30', '#E8E8EE'],
    ['text', '#F5F5F5', '#111111'], ['muted', '#A8A8A8', '#6B6B73'], ['line', '#2E2E33', '#DBDBDB'],
    ['accent', '#7C5CFF', '#6A40F0'], ['cream', '#FFF3D6', '#FFF3D6'], ['creamText', '#3D2A00', '#3D2A00'],
    ['danger', '#FF5C6C', '#E0243A'], ['ok', '#2FBF71', '#1E9E5A'],
  ];
  for (const [k, d, l] of TOK) {
    const v = figma.variables.createVariable(k, THEME, 'COLOR');
    v.setValueForMode(DARK, hex(d)); v.setValueForMode(LIGHT, hex(l)); V[k] = v;
  }
  ALIAS = figma.variables.createVariable('aliasLabel', THEME, 'STRING');
  ALIAS.setValueForMode(DARK, '(add alias)'); ALIAS.setValueForMode(LIGHT, '(add alias)');
});

const solid = h => ({ type: 'SOLID', color: hex(h) });
function paint(k) {
  const base = { type: 'SOLID', color: { r: .5, g: .5, b: .5 } };
  return V[k] ? figma.variables.setBoundVariableForPaint(base, 'color', V[k]) : base;
}
function T(str, size = 14, weight = 'Regular', color = 'text') {
  const n = figma.createText();
  n.fontName = { family: 'Inter', style: weight };
  n.characters = str; n.fontSize = size; n.fills = [paint(color)];
  return n;
}
// auto layout frame
function AL(dir, o = {}) {
  const f = o.component ? figma.createComponent() : figma.createFrame();
  f.name = o.name || (dir === 'VERTICAL' ? 'Stack' : 'Row');
  f.layoutMode = dir;
  f.itemSpacing = o.gap ?? 8;
  f.paddingLeft = f.paddingRight = o.px ?? 0;
  f.paddingTop = f.paddingBottom = o.py ?? 0;
  f.primaryAxisSizingMode = 'AUTO'; f.counterAxisSizingMode = 'AUTO';
  f.fills = o.fill ? [o.fill.startsWith('#') ? solid(o.fill) : paint(o.fill)] : [];
  if (o.radius) f.cornerRadius = o.radius;
  if (o.stroke) { f.strokes = [paint(o.stroke)]; f.strokeWeight = o.strokeW || 1; }
  if (o.align) f.counterAxisAlignItems = o.align;
  if (o.justify) f.primaryAxisAlignItems = o.justify;
  return f;
}
function add(parent, child, fillW) { parent.appendChild(child); if (fillW) child.layoutSizingHorizontal = 'FILL'; return child; }
function fixedW(f, w) { f.resize(w, Math.max(f.height, 1)); f.layoutSizingHorizontal = 'FIXED'; return f; }
function avatar(letter, color, size = 44) {
  const a = AL('HORIZONTAL', { name: 'Avatar', fill: color, radius: size / 2, align: 'CENTER', justify: 'CENTER' });
  a.primaryAxisSizingMode = 'FIXED'; a.counterAxisSizingMode = 'FIXED'; a.resize(size, size);
  const t = T(letter, size * .4, 'Bold'); t.fills = [solid('#FFFFFF')]; a.appendChild(t);
  return a;
}
function thumb(color, w, h, name = 'Thumbnail') {
  const f = AL('HORIZONTAL', { name, fill: color, radius: 10, align: 'CENTER', justify: 'CENTER' });
  f.primaryAxisSizingMode = 'FIXED'; f.counterAxisSizingMode = 'FIXED'; f.resize(w, h);
  const p = figma.createPolygon(); p.name = 'Play'; p.pointCount = 3; p.resize(16, 16); p.rotation = -90;
  p.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: .85 }];
  f.appendChild(p);
  return f;
}
function pill(text, fillK = 'raised', colorK = 'text', name = 'Pill') {
  const p = AL('HORIZONTAL', { name, fill: fillK, radius: 99, px: 10, py: 5, align: 'CENTER' });
  p.appendChild(T(text, 12, 'Semi Bold', colorK));
  return p;
}

// ---------- Pages ----------
const cover = figma.currentPage; cover.name = 'Cover';
const compPage = figma.createPage(); compPage.name = 'Components';
const flowPage = figma.createPage(); flowPage.name = 'Flow';

const C = {}; // components
await figma.setCurrentPageAsync(compPage);

// Inbox row: Type = Friend / Creator / Hauls
await step('Component: Inbox row (3 variants)', async () => {
  const mk = (type, name, prev, time, letter, color) => {
    const c = AL('HORIZONTAL', { component: true, name: 'Type=' + type, gap: 12, px: 16, py: 8, align: 'CENTER', fill: 'bg' });
    c.primaryAxisSizingMode = 'FIXED'; c.resize(W, 64);
    c.appendChild(avatar(letter, color));
    const col = AL('VERTICAL', { name: 'Text', gap: 2 });
    const n = T(name, 14, 'Semi Bold'); n.name = 'Name';
    const pv = T(prev, 13, 'Regular', 'muted'); pv.name = 'Preview';
    col.appendChild(n); col.appendChild(pv);
    add(c, col); col.layoutGrow = 1;
    const tm = T(time, 12, 'Regular', 'muted'); tm.name = 'Time'; c.appendChild(tm);
    return c;
  };
  const a = mk('Friend', 'emily', 'did you see what Olivia posted lol', '4h', 'E', '#F4515F');
  const b = mk('Creator', 'fitwithtara', 'Last call: 30% off my full program', '1d', 'F', '#E8457A');
  const h = mk('Hauls', 'Hauls', '14 creators · 19 links · 4 waiting on you', 'now', 'H', '#6A40F0');
  const set = figma.combineAsVariants([a, b, h], compPage);
  set.name = 'Inbox row'; set.layoutMode = 'VERTICAL'; set.itemSpacing = 12; set.paddingLeft = set.paddingRight = set.paddingTop = set.paddingBottom = 16;
  set.primaryAxisSizingMode = 'AUTO'; set.counterAxisSizingMode = 'AUTO';
  set.x = 0; set.y = 0;
  C.row = { Friend: a, Creator: b, Hauls: h };
});

// Resource card: State = Default / Pinned / Dead link
await step('Component: Resource card (3 variants)', async () => {
  const mk = (state, title, sub, color) => {
    const c = AL('VERTICAL', { component: true, name: 'State=' + state, gap: 6 });
    c.counterAxisSizingMode = 'FIXED'; c.resize(150, 10);
    const th = thumb(color, 150, 190); c.appendChild(th);
    if (state === 'Pinned') { const b = pill('Pinned', 'cream', 'creamText', 'Pin badge'); th.appendChild(b); b.layoutPositioning = 'ABSOLUTE'; b.x = 8; b.y = 8; }
    const t = T(title, 13, 'Semi Bold'); t.name = 'Title'; add(c, t, true); t.textAutoResize = 'HEIGHT';
    const s = T(sub, 12, 'Regular', state === 'Dead link' ? 'danger' : 'muted'); s.name = 'Sub'; add(c, s, true); s.textAutoResize = 'HEIGHT';
    return c;
  };
  const d = mk('Default', 'Fermentation starter kit', 'Reel · @fitwithtara', '#F4515F');
  const p = mk('Pinned', 'PRD template', 'Reel · @pmwithjay', '#3B4FD8');
  const x = mk('Dead link', 'Summer reading list', 'Link no longer works', '#7C4DEB');
  const set = figma.combineAsVariants([d, p, x], compPage);
  set.name = 'Resource card'; set.layoutMode = 'HORIZONTAL'; set.itemSpacing = 16; set.paddingLeft = set.paddingRight = set.paddingTop = set.paddingBottom = 16;
  set.primaryAxisSizingMode = 'AUTO'; set.counterAxisSizingMode = 'AUTO'; set.x = 460; set.y = 0;
  C.card = { 'Default': d, 'Pinned': p, 'Dead link': x };
});

// Button: Kind = Primary / Secondary
await step('Component: Button (2 variants)', async () => {
  const mk = (kind) => {
    const c = AL('HORIZONTAL', { component: true, name: 'Kind=' + kind, px: 18, py: 11, radius: 10, align: 'CENTER', justify: 'CENTER', fill: kind === 'Primary' ? 'text' : 'raised' });
    const t = T(kind === 'Primary' ? 'Open link' : 'Go to chat', 14, 'Semi Bold', kind === 'Primary' ? 'bg' : 'text'); t.name = 'Label';
    c.appendChild(t); return c;
  };
  const a = mk('Primary'), b = mk('Secondary');
  const set = figma.combineAsVariants([a, b], compPage);
  set.name = 'Button'; set.layoutMode = 'HORIZONTAL'; set.itemSpacing = 12; set.paddingLeft = set.paddingRight = set.paddingTop = set.paddingBottom = 16;
  set.primaryAxisSizingMode = 'AUTO'; set.counterAxisSizingMode = 'AUTO'; set.x = 1000; set.y = 0;
  C.btn = { Primary: a, Secondary: b };
});

// List chip
await step('Component: List chip', async () => {
  const c = AL('HORIZONTAL', { component: true, name: 'List chip', gap: 6, px: 10, py: 5, radius: 99, align: 'CENTER', fill: 'surface', stroke: 'line' });
  const g = figma.createRectangle(); g.name = 'Grid icon'; g.resize(10, 10); g.cornerRadius = 2; g.fills = [paint('accent')]; c.appendChild(g);
  const t = T('In list: Weekend projects', 12, 'Semi Bold'); t.name = 'Label'; c.appendChild(t);
  c.x = 1000; c.y = 120; C.chip = c;
});

// Waiting on you: interactive component (Collapsed <-> Expanded)
await step('Interactive component: Waiting on you', async () => {
  const head = (open) => {
    const r = AL('HORIZONTAL', { name: 'Header', gap: 10, px: 14, py: 12, align: 'CENTER' });
    r.appendChild(T('Waiting on you', 14, 'Semi Bold'));
    const sp = figma.createFrame(); sp.name = 'Spacer'; sp.fills = []; sp.resize(10, 10); add(r, sp); sp.layoutGrow = 1;
    r.appendChild(pill('4', 'cream', 'creamText', 'Count'));
    r.appendChild(T(open ? 'Hide' : 'Show', 12, 'Medium', 'muted'));
    return r;
  };
  const item = (who, ask, cta) => {
    const r = AL('HORIZONTAL', { name: 'Item', gap: 10, px: 14, py: 10, align: 'CENTER' });
    r.appendChild(avatar(who[0].toUpperCase(), '#3B4FD8', 32));
    const col = AL('VERTICAL', { name: 'Text', gap: 2 });
    col.appendChild(T(who, 13, 'Semi Bold')); col.appendChild(T(ask, 12, 'Regular', 'muted'));
    add(r, col); col.layoutGrow = 1;
    const b = AL('HORIZONTAL', { name: 'Creator button', px: 12, py: 7, radius: 8, fill: 'accent' });
    const bt = T(cta, 12, 'Semi Bold'); bt.fills = [solid('#FFFFFF')]; b.appendChild(bt); r.appendChild(b);
    return r;
  };
  const mk = (open) => {
    const c = AL('VERTICAL', { component: true, name: 'State=' + (open ? 'Expanded' : 'Collapsed'), radius: 14, fill: 'surface' });
    c.counterAxisSizingMode = 'FIXED'; c.resize(361, 10);
    add(c, head(open), true);
    if (open) {
      add(c, item('notionwithmike', 'Follow first to get the link', 'Follow'), true);
      add(c, item('mealprepmandy', 'Reply YES to get the plan', 'Reply'), true);
    }
    return c;
  };
  const a = mk(false), b = mk(true);
  const set = figma.combineAsVariants([a, b], compPage);
  set.name = 'Waiting on you'; set.layoutMode = 'VERTICAL'; set.itemSpacing = 16; set.paddingLeft = set.paddingRight = set.paddingTop = set.paddingBottom = 16;
  set.primaryAxisSizingMode = 'AUTO'; set.counterAxisSizingMode = 'AUTO'; set.x = 0; set.y = 320;
  const toggle = (dest) => [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: dest.id, navigation: 'CHANGE_TO', transition: { type: 'SMART_ANIMATE', easing: { type: 'EASE_OUT' }, duration: 0.25 }, preserveScrollPosition: true }] }];
  await a.setReactionsAsync(toggle(b));
  await b.setReactionsAsync(toggle(a));
  C.wait = { Collapsed: a, Expanded: b };
});

// ---------- Screens ----------
await figma.setCurrentPageAsync(flowPage);
const S = [];
function screen(i, name, note, scroll) {
  const f = figma.createFrame();
  f.name = String(i).padStart(2, '0') + ' ' + name;
  f.resize(W, H); f.x = (i - 1) * (W + 120); f.y = 0;
  f.fills = [paint('bg')]; f.clipsContent = true;
  f.layoutMode = 'VERTICAL'; f.itemSpacing = 0;
  f.primaryAxisSizingMode = 'FIXED'; f.counterAxisSizingMode = 'FIXED';
  if (scroll) f.overflowDirection = 'VERTICAL';
  try { if (THEME) f.setExplicitVariableModeForCollection(THEME, DARK); } catch (e) { }
  const sb = AL('HORIZONTAL', { name: 'Status bar', px: 24, py: 14, align: 'CENTER' });
  sb.appendChild(T('9:41', 15, 'Semi Bold'));
  const sp = figma.createFrame(); sp.name = 'Spacer'; sp.fills = []; sp.resize(10, 10); add(sb, sp); sp.layoutGrow = 1;
  sb.appendChild(T('5G', 13, 'Semi Bold'));
  add(f, sb, true);
  // note above the screen
  const n = AL('VERTICAL', { name: 'Note ' + i, gap: 6, px: 14, py: 12, radius: 12, fill: '#FFF3D6' });
  n.counterAxisSizingMode = 'FIXED'; n.resize(W, 10);
  const nh = T(String(i).padStart(2, '0') + ' · ' + name, 14, 'Bold'); nh.fills = [solid('#3D2A00')]; add(n, nh, true);
  const nb = T(note, 13, 'Regular'); nb.fills = [solid('#3D2A00')]; add(n, nb, true); nb.textAutoResize = 'HEIGHT';
  n.x = f.x; n.y = -40 - 120;
  S[i] = f; return f;
}
function header(f, title, back) {
  const h = AL('HORIZONTAL', { name: 'Header', gap: 12, px: 16, py: 10, align: 'CENTER' });
  if (back) { const b = T('‹ Back', 15, 'Semi Bold', 'accent'); b.name = 'Back'; h.appendChild(b); }
  h.appendChild(T(title, 18, 'Bold'));
  add(f, h, true); return h;
}
function search(f, text) {
  const wrap = AL('VERTICAL', { name: 'Search wrap', px: 16, py: 6 });
  const s = AL('HORIZONTAL', { name: 'Search', px: 12, py: 10, radius: 10, fill: 'surface' });
  s.appendChild(T(text, 14, 'Regular', 'muted'));
  add(wrap, s, true); add(f, wrap, true); return s;
}
function sectionTitle(f, text, sub) {
  const r = AL('HORIZONTAL', { name: 'Section ' + text, gap: 8, px: 16, py: 10, align: 'CENTER' });
  r.appendChild(T(text, 16, 'Bold'));
  if (sub) r.appendChild(pill(sub, 'surface', 'muted'));
  add(f, r, true); return r;
}
function rowInst(type, name, prev, time, letter, color) {
  const i = C.row[type].createInstance();
  const set = (n, v) => { const t = i.findOne(x => x.name === n && x.type === 'TEXT'); if (t) t.characters = v; };
  set('Name', name); set('Preview', prev); set('Time', time);
  const av = i.findOne(x => x.name === 'Avatar');
  if (av) { av.fills = [solid(color)]; const l = av.findOne(x => x.type === 'TEXT'); if (l) l.characters = letter; }
  return i;
}
function cardInst(variant, title, sub, color) {
  const i = C.card[variant].createInstance();
  const t = i.findOne(x => x.name === 'Title'); if (t) t.characters = title;
  const s = i.findOne(x => x.name === 'Sub'); if (s) s.characters = sub;
  const th = i.findOne(x => x.name === 'Thumbnail'); if (th) th.fills = [solid(color)];
  return i;
}
function btnInst(kind, label) { const b = C.btn[kind].createInstance(); const t = b.findOne(x => x.name === 'Label'); if (t) t.characters = label; return b; }
const go = (dest, nav = 'NAVIGATE', trans = 'SMART_ANIMATE') => ({ type: 'NODE', destinationId: dest.id, navigation: nav, transition: trans ? { type: trans, easing: { type: 'EASE_OUT' }, duration: 0.3 } : null, preserveScrollPosition: false });
const LINKS = [];
const link = (node, dest, extra) => LINKS.push([node, dest, extra]);

await step('Screen 01 Feed', async () => {
  const f = screen(1, 'Feed', 'Nora sees a reel: "Comment GUIDE for my fermentation starter kit." Tap Comment.');
  const top = AL('HORIZONTAL', { name: 'Top bar', px: 16, py: 8 }); top.appendChild(T('For you', 18, 'Bold')); add(f, top, true);
  const ph = AL('HORIZONTAL', { name: 'Post header', gap: 10, px: 16, py: 8, align: 'CENTER' });
  ph.appendChild(avatar('F', '#E8457A', 32)); ph.appendChild(T('fitwithtara', 14, 'Semi Bold')); add(f, ph, true);
  const reel = AL('VERTICAL', { name: 'Reel', fill: '#E8457A', align: 'CENTER', justify: 'CENTER', gap: 8 });
  reel.primaryAxisSizingMode = 'FIXED'; reel.resize(W, 470); add(f, reel, true);
  const big = T('Comment\nGUIDE', 52, 'Bold'); big.fills = [solid('#FFFFFF')]; big.textAlignHorizontal = 'CENTER'; reel.appendChild(big);
  const sm = T('for my fermentation starter kit', 15, 'Semi Bold'); sm.fills = [solid('#FFFFFF')]; reel.appendChild(sm);
  const acts = AL('HORIZONTAL', { name: 'Actions', gap: 18, px: 16, py: 12, align: 'CENTER' });
  acts.appendChild(T('Like 2,184', 14, 'Semi Bold'));
  const cm = AL('HORIZONTAL', { name: 'Comment button', px: 10, py: 6, radius: 99, fill: 'surface' }); cm.appendChild(T('Comment 312', 14, 'Semi Bold')); acts.appendChild(cm);
  acts.appendChild(T('Share 96', 14, 'Semi Bold')); add(f, acts, true);
  const cap = T('fitwithtara Start fermenting at home, no fancy gear. Comment GUIDE and I\'ll DM you the full kit list.', 13, 'Regular');
  const cw = AL('VERTICAL', { name: 'Caption', px: 16 }); add(cw, cap, true); cap.textAutoResize = 'HEIGHT'; add(f, cw, true);
  link(cm, 2);
});

await step('Screen 02 Comments', async () => {
  const f = screen(2, 'Comment GUIDE', 'She comments GUIDE. The creator\'s automation replies "Check your DMs," and a message request arrives. Tap the banner.');
  header(f, 'Comments');
  const c = (who, txt, color, indent) => {
    const r = AL('HORIZONTAL', { name: 'Comment', gap: 10, px: indent ? 56 : 16, py: 8 });
    r.appendChild(avatar(who[0].toUpperCase(), color, indent ? 24 : 32));
    const col = AL('VERTICAL', { name: 'Text', gap: 2 }); col.appendChild(T(who, 13, 'Semi Bold')); col.appendChild(T(txt, 13)); r.appendChild(col);
    add(f, r, true);
  };
  c('fitwithtara', 'Comment GUIDE and I\'ll DM you the full kit list', '#E8457A');
  c('jake', 'GUIDE', '#3B4FD8'); c('fitwithtara', 'Sent ✨', '#E8457A', true);
  c('megan', 'GUIDE please!!', '#7C4DEB'); c('fitwithtara', 'Just sent it over!', '#E8457A', true);
  c('you', 'GUIDE', '#1F9D8A'); c('fitwithtara', 'Check your DMs', '#E8457A', true);
  const sp = figma.createFrame(); sp.name = 'Spacer'; sp.fills = []; sp.resize(10, 10); add(f, sp, true); sp.layoutGrow = 1;
  const bw = AL('VERTICAL', { name: 'Banner wrap', px: 16, py: 24 });
  const ban = AL('HORIZONTAL', { name: 'Request banner', gap: 10, px: 14, py: 12, radius: 14, fill: 'raised', align: 'CENTER' });
  ban.appendChild(avatar('F', '#E8457A', 32));
  const bt = AL('VERTICAL', { name: 'Text', gap: 2 }); bt.appendChild(T('fitwithtara wants to send you a message', 13, 'Semi Bold')); bt.appendChild(T('Message request · now', 12, 'Regular', 'muted')); ban.appendChild(bt);
  add(bw, ban, true); add(f, bw, true);
  link(ban, 3);
});

await step('Screen 03 Message request', async () => {
  const f = screen(3, 'Message request', 'The DM lands in Requests. Accept, tap the button, follow, tap again: four steps before the link. Tap Accept.');
  header(f, 'Message request', true);
  const prof = AL('VERTICAL', { name: 'Profile', gap: 6, py: 24, align: 'CENTER' });
  prof.appendChild(avatar('F', '#E8457A', 72)); prof.appendChild(T('fitwithtara', 16, 'Bold')); prof.appendChild(T('48.2K followers · You don\'t follow each other', 12, 'Regular', 'muted'));
  add(f, prof, true);
  const bw = AL('VERTICAL', { name: 'Bubble wrap', px: 16 });
  const bub = AL('VERTICAL', { name: 'Bubble', px: 14, py: 10, radius: 18, fill: 'raised' });
  const bt = T('Hey! Thanks for commenting. Follow me first and I\'ll send the kit list.', 14); bub.appendChild(bt);
  add(bw, bub, true); bt.layoutSizingHorizontal = 'FILL'; bt.textAutoResize = 'HEIGHT'; add(f, bw, true);
  const sp = figma.createFrame(); sp.name = 'Spacer'; sp.fills = []; sp.resize(10, 10); add(f, sp, true); sp.layoutGrow = 1;
  const row = AL('HORIZONTAL', { name: 'Request actions', gap: 10, px: 16, py: 24 });
  const del = btnInst('Secondary', 'Delete'); add(row, del); del.layoutGrow = 1;
  const acc = btnInst('Primary', 'Accept'); add(row, acc); acc.layoutGrow = 1;
  add(f, row, true);
  link(acc, 4);
  const back = f.findOne(x => x.name === 'Back'); if (back) link(back, 2);
});

await step('Screen 04 Flooded inbox', async () => {
  const f = screen(4, 'Three weeks later', '14 creator threads later, Emily\'s chat is 18th. Scroll to find her. Then tap "See it with Hauls."', true);
  header(f, 'your_username');
  search(f, 'Search');
  const cta = AL('HORIZONTAL', { name: 'Hauls CTA', px: 14, py: 10, radius: 10, fill: 'accent', justify: 'CENTER' });
  const ct = T('See it with Hauls  →', 14, 'Semi Bold'); ct.fills = [solid('#FFFFFF')]; cta.appendChild(ct);
  const cw = AL('VERTICAL', { name: 'CTA wrap', px: 16, py: 6 }); add(cw, cta, true); add(f, cw, true);
  const rows = [
    ['Creator', 'fitwithtara', 'Last call: 30% off my full program', '1d', '#E8457A'],
    ['Creator', '15minkitchen', 'New recipe drop tomorrow 🍝', '1d', '#F28C28'],
    ['Friend', 'tyler', 'you around tonight?', '3h', '#1F3A8A'],
    ['Creator', 'aiwithnate', 'Did you try tool #3 yet?', '2d', '#3B4FD8'],
    ['Creator', 'glowbymia', 'My routine is 20% off this week', '2d', '#F4515F'],
    ['Creator', 'pmwithjay', 'Webinar replay is up', '2d', '#2F8F5B'],
    ['Friend', 'brandon', 'what was that resume template again?', '5h', '#2F8F5B'],
    ['Creator', 'notionwithmike', 'Follow me to unlock the template', '3d', '#555555'],
    ['Creator', 'glowwithkayla', 'Here\'s the product list 💄', '3d', '#C2185B'],
    ['Creator', 'mealprepmandy', 'Reply YES for the meal plan', '4d', '#F28C28'],
    ['Creator', 'breadbyben', 'Day 5: feed your starter', '4d', '#A0522D'],
    ['Creator', 'laurenlifts', 'Week 2 calendar is ready', '5d', '#7C4DEB'],
    ['Friend', 'jessica', 'did you see what Emily posted lol', '6h', '#B23A48'],
    ['Creator', 'resumewithrachel', 'Template inside ⬇️', '6d', '#1F9D8A'],
    ['Creator', 'bookshelfbeth', 'Summer list, as promised', '1w', '#7C4DEB'],
    ['Creator', 'freelancewithfern', '30 prompts for client emails', '1w', '#3B4FD8'],
    ['Creator', 'moneywithmaya', 'Budget sheet, copy to use', '1w', '#2F8F5B'],
    ['Friend', 'emily', 'are we still on for Saturday?', '1d', '#F4515F'],
    ['Friend', 'sophia', 'omg same', '2d', '#7C4DEB'],
    ['Friend', 'olivia', 'biscuit says hi 🐶', '2d', '#F4515F'],
  ];
  rows.forEach(([t, n, p, tm, c], i) => {
    const r = rowInst(t, n, p, tm, n[0].toUpperCase(), c); add(f, r, true);
    if (n === 'emily') { r.name = 'Emily (18th)'; r.appendChild(pill('18th', 'cream', 'creamText', 'Position')); }
  });
  link(cta, 5);
});

await step('Screen 05 Friends first', async () => {
  const f = screen(5, 'Friends first', 'Creator threads fold into one Hauls row. Nothing is deleted. Emily is back to 4th. Tap the Hauls row.');
  header(f, 'your_username');
  search(f, 'Search');
  const hr = rowInst('Hauls', 'Hauls', '14 creators · 19 links · 4 waiting on you', 'now', 'H', '#6A40F0'); hr.name = 'Hauls row'; add(f, hr, true);
  [['tyler', 'you around tonight?', '3h', '#1F3A8A'], ['brandon', 'what was that resume template again?', '5h', '#2F8F5B'], ['jessica', 'did you see what Emily posted lol', '6h', '#B23A48'], ['emily', 'are we still on for Saturday?', '1d', '#F4515F'], ['sophia', 'omg same', '2d', '#7C4DEB'], ['olivia', 'biscuit says hi 🐶', '2d', '#F4515F']]
    .forEach(([n, p, tm, c]) => { const r = rowInst('Friend', n, p, tm, n[0].toUpperCase(), c); add(f, r, true); if (n === 'emily') { r.name = 'Emily (4th)'; r.appendChild(pill('4th', 'cream', 'creamText', 'Position')); } });
  link(hr, 6);
});

await step('Screen 06 Hauls', async () => {
  const f = screen(6, 'Hauls', 'Every link, shown as the reel you commented on. Tap "Waiting on you" to expand it (interactive component). Tap the fermentation kit.', true);
  const h = header(f, 'Hauls', true);
  search(f, 'Search what you remember');
  const ww = AL('VERTICAL', { name: 'Waiting wrap', px: 16, py: 6 }); const wi = C.wait.Collapsed.createInstance(); add(ww, wi, true); add(f, ww, true);
  sectionTitle(f, 'Pinned');
  const pr = AL('HORIZONTAL', { name: 'Pinned row', gap: 12, px: 16 });
  pr.appendChild(cardInst('Pinned', 'PRD template', 'Reel · @pmwithjay', '#3B4FD8'));
  pr.appendChild(cardInst('Pinned', 'Resume template for PMs', 'Post · @resumewithrachel', '#1F9D8A'));
  add(f, pr, true);
  sectionTitle(f, 'Your lists', 'Made by you');
  const lw = AL('HORIZONTAL', { name: 'Lists row', px: 16 });
  const tile = AL('VERTICAL', { name: 'List tile', gap: 4 });
  const mos = figma.createFrame(); mos.name = 'Mosaic'; mos.resize(150, 150); mos.cornerRadius = 14; mos.clipsContent = true; mos.fills = [];
  [['#E8457A', 0, 0, 150, 74], ['#A0522D', 0, 76, 74, 74], ['#F28C28', 76, 76, 74, 74]].forEach(([c, x, y, w, hh]) => { const r = figma.createRectangle(); r.resize(w, hh); r.x = x; r.y = y; r.fills = [solid(c)]; mos.appendChild(r); });
  tile.appendChild(mos); tile.appendChild(T('Weekend projects', 14, 'Bold')); tile.appendChild(T('3 links · 2 creators', 12, 'Regular', 'muted'));
  lw.appendChild(tile); add(f, lw, true);
  sectionTitle(f, 'Recent');
  const rr = AL('HORIZONTAL', { name: 'Recent row', gap: 12, px: 16, py: 0 });
  const kit = cardInst('Default', 'Fermentation starter kit', 'Reel · @fitwithtara', '#F4515F'); kit.name = 'Fermentation kit card'; rr.appendChild(kit);
  rr.appendChild(cardInst('Dead link', 'Summer reading list', 'Link no longer works', '#7C4DEB'));
  add(f, rr, true);
  sectionTitle(f, 'Cooking', 'Auto · Muse');
  const cr = AL('HORIZONTAL', { name: 'Cooking row', gap: 12, px: 16 });
  cr.appendChild(cardInst('Default', '15-minute garlic pasta', 'Reel · @15minkitchen', '#F28C28'));
  cr.appendChild(cardInst('Default', 'Sourdough starter guide', 'Reel · @breadbyben', '#A0522D'));
  add(f, cr, true);
  const pad = figma.createFrame(); pad.name = 'Bottom space'; pad.fills = []; pad.resize(10, 40); add(f, pad, true);
  link(kit, 7);
  const back = h.findOne(x => x.name === 'Back'); if (back) link(back, 5);
});

await step('Screen 07 Resource card', async () => {
  const f = screen(7, 'Resource card', 'What the creator promised, what Muse found inside, and the link. Tap (add alias) to rename it, or Go to chat.');
  const h = header(f, 'Resource', true);
  const body = AL('VERTICAL', { name: 'Body', gap: 10, px: 16, py: 8 });
  add(body, thumb('#F4515F', 361, 190), true);
  const tr = AL('HORIZONTAL', { name: 'Title row', gap: 6, align: 'CENTER' });
  tr.appendChild(T('Fermentation starter kit', 17, 'Bold'));
  const al = T('(add alias)', 14, 'Semi Bold', 'accent'); al.name = 'Alias'; tr.appendChild(al);
  try { al.setBoundVariable('characters', ALIAS); } catch (e) { LOG.push('ERR alias text binding: ' + e.message); }
  add(body, tr, true);
  body.appendChild(T('@fitwithtara · Oct 3 · Cooking', 12, 'Regular', 'muted'));
  const pr = T('A fermentation starter kit with equipment list, recipes and a day-by-day schedule.', 14); add(body, pr, true); pr.textAutoResize = 'HEIGHT';
  const muse = AL('VERTICAL', { name: 'What\'s inside', gap: 6, px: 12, py: 10, radius: 12, stroke: 'line' });
  const mh = AL('HORIZONTAL', { name: 'Head', align: 'CENTER' }); mh.appendChild(T('WHAT\'S INSIDE', 11, 'Bold', 'muted'));
  const sp = figma.createFrame(); sp.name = 'Spacer'; sp.fills = []; sp.resize(10, 10); add(mh, sp); sp.layoutGrow = 1; mh.appendChild(pill('✦ Muse', 'raised', 'accent'));
  add(muse, mh, true);
  const mr = (k, v, colorK) => { const r = AL('HORIZONTAL', { name: k, gap: 10 }); const kk = T(k, 12, 'Regular', 'muted'); r.appendChild(kk); kk.resize(74, kk.height); const vv = T(v, 13, 'Medium', colorK || 'text'); add(r, vv); vv.layoutGrow = 1; vv.textAutoResize = 'HEIGHT'; add(muse, r, true); };
  mr('In the reel', 'Two-jar setup on camera: cabbage, salt, a weight. Day 1 to day 7.');
  mr('Link opens', '● Free PDF · 9 pages', 'ok');
  add(body, muse, true);
  const bt = AL('HORIZONTAL', { name: 'Actions', gap: 10 });
  const ol = btnInst('Primary', 'Open link'); add(bt, ol); ol.layoutGrow = 1;
  const gc = btnInst('Secondary', 'Go to chat'); add(bt, gc); gc.layoutGrow = 1;
  add(body, bt, true);
  add(f, body, true);
  link(al, 8); link(gc, 9);
  const back = h.findOne(x => x.name === 'Back'); if (back) link(back, 6);
});

await step('Screen 08 Rename', async () => {
  const f = screen(8, 'Rename it your way', 'A private name for one link. Save sets a variable, so the card now shows "(ferment kit)". Lists are separate: they group many links.');
  const h = header(f, 'Name it your way', true);
  const body = AL('VERTICAL', { name: 'Body', gap: 12, px: 16, py: 12 });
  body.appendChild(T('Original: Fermentation starter kit', 13, 'Regular', 'muted'));
  const inp = AL('HORIZONTAL', { name: 'Input', px: 14, py: 12, radius: 10, fill: 'surface', stroke: 'accent', strokeW: 1.5 });
  inp.appendChild(T('ferment kit|', 16, 'Medium')); add(body, inp, true);
  body.appendChild(T('Only you see this name. Search finds it too.', 12, 'Regular', 'muted'));
  const sv = btnInst('Primary', 'Save'); add(body, sv, true);
  add(f, body, true);
  link(sv, 7, { type: 'SET_VARIABLE', variableId: ALIAS ? ALIAS.id : null, variableValue: { type: 'STRING', resolvedType: 'STRING', value: '(ferment kit)' } });
  const back = h.findOne(x => x.name === 'Back'); if (back) link(back, 7);
});

await step('Screen 09 Chat', async () => {
  const f = screen(9, 'Jump to the message', 'Go to chat opens Tara\'s thread on the link, not at the bottom. The chip shows the list it\'s saved to. Later promos are tucked away.');
  const h = header(f, 'fitwithtara', true);
  const body = AL('VERTICAL', { name: 'Thread', gap: 10, px: 16, py: 12 });
  const hl = AL('VERTICAL', { name: 'Link message (highlighted)', gap: 8, px: 14, py: 12, radius: 18, fill: 'raised', stroke: 'cream', strokeW: 2 });
  const m = T('Thanks for following! Here\'s your fermentation starter kit.', 14); add(hl, m, true); m.textAutoResize = 'HEIGHT';
  add(hl, btnInst('Primary', 'Get the kit'), true);
  add(body, hl, true);
  body.appendChild(C.chip.createInstance());
  const promo = (t) => { const p = AL('VERTICAL', { name: 'Promo', gap: 4, px: 14, py: 10, radius: 18, fill: 'surface' }); const pt = T(t, 13, 'Regular', 'muted'); add(p, pt, true); pt.textAutoResize = 'HEIGHT'; add(body, p, true); body.appendChild(T('Tucked away in Hauls', 11, 'Medium', 'muted')); };
  promo('Tag me when you start your first jar!'); promo('Did you check the kit yet?'); promo('Last call: 30% off my full program');
  add(f, body, true);
  const back = h.findOne(x => x.name === 'Back'); if (back) link(back, 6);
});

// ---------- Prototype links ----------
await step('Prototype links', async () => {
  for (const [node, destI, extra] of LINKS) {
    const dest = S[destI]; if (!dest || !node) continue;
    const actions = [];
    if (extra && extra.variableId) actions.push(extra);
    actions.push(go(dest));
    await node.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions }]);
  }
  flowPage.flowStartingPoints = [{ nodeId: S[1].id, name: 'Hauls: main story' }];
});

// ---------- Cover ----------
await figma.setCurrentPageAsync(cover);
await step('Cover', async () => {
  const c = AL('VERTICAL', { name: 'Cover', gap: 14, px: 64, py: 64, fill: '#121117', radius: 24 });
  c.counterAxisSizingMode = 'FIXED'; c.resize(1200, 10);
  const k = T('INSTAGRAM DMS · CONCEPT', 14, 'Bold'); k.fills = [solid('#9B7BFF')]; c.appendChild(k);
  const t = T('Hauls', 96, 'Bold'); t.fills = [solid('#F2F1F6')]; c.appendChild(t);
  const s = T('Treat comment-to-DM as a save, not a conversation. Main story prototype by Archana Raghu Prasad.', 22, 'Medium'); s.fills = [solid('#C9C6D6')]; add(c, s, true); s.textAutoResize = 'HEIGHT';
  const l = T('In this file\n· Flow: 9 linked screens, from the reel to the chat (Present from "Hauls: main story")\n· Components: inbox row, resource card and button with variants, list chip\n· Interactive component: Waiting on you expands and collapses\n· Variables: Dark and Light theme modes, plus an alias variable set by Save\n· Notes above every screen explain what it shows', 16, 'Regular'); l.fills = [solid('#C9C6D6')]; add(c, l, true); l.textAutoResize = 'HEIGHT';
  const d = T('Live demo: araghupr26.github.io/creatordm-prototype', 14, 'Semi Bold'); d.fills = [solid('#9B7BFF')]; c.appendChild(d);
  c.x = 0; c.y = 0;
});

await figma.setCurrentPageAsync(flowPage);
figma.viewport.scrollAndZoomIntoView(S.filter(Boolean));
const errs = LOG.filter(l => l.startsWith('ERR'));
figma.notify(errs.length ? `Hauls built with ${errs.length} issue(s). See console.` : 'Hauls built: Cover, Components, Flow.');
console.log(LOG.join('\n'));
if (typeof print === 'function') print(LOG.join('\n'));

figma.closePlugin();
})().catch(e => figma.closePlugin('Hauls builder error: ' + (e && e.message ? e.message : e)));
