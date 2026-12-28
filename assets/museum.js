// Virtual museum. Everything shown comes from assets/museum/samples.json, so a new
// sample appears on the map, on the timeline and in the collection by itself.
const DIR = 'assets/museum/';
const get = async (f) => { const r = await fetch(DIR + f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f); return r.json(); };
const [data, geo] = await Promise.all([get('samples.json'), get('map.json')]);

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');

// Colours of the International Chronostratigraphic Chart, in the order of the Ages sheet
const COLOURS = ['#f0637f', '#7fa056', '#009e7a', '#b3e1b6', '#cb8c37', '#67a599', '#f04028', '#a04bb3', '#34b2c9', '#7fc64e', '#fd9a52', '#ffe619', '#f9f97f'];
const WORDS = {
  en: { title: 'The stones he brought home', intro: 'Rocks, minerals and fossils collected across Pakistan by Dr. Abdur Rauf Nizami.', begin: 'Explore the map', places: 'Choose a place', placesHint: 'Each spot is an area where he collected. Click one to see what it holds.', onward: 'The collection', whole: 'Whole map', all: (n, a) => `All ${n} from ${a}`, moreSamples: 'Show more samples', seeAll: 'See these in the collection', allAges: 'Show all ages', only: (a) => `Only ${a} samples`, tapAge: 'Tap a colour to choose an age', prev: 'Previous', next: 'Next', browse: 'Browse the collection', proto: 'Prototype. The samples shown are drawn placeholders, not pieces from the collection.', collection: 'The collection', hint: 'Choose an area on the map, or an age on the timeline below.', search: 'Search', reset: 'Show all', more: 'Look closer', Rock: 'Rocks', Mineral: 'Minerals', Fossil: 'Fossils', of: (n, t) => n === t ? `${t} sample${t === 1 ? '' : 's'}` : `${n} of ${t} samples`, none: 'No samples match. Try another area or age.', my: 'million years', area: 'Found in', age: 'Age', formation: 'Rock formation', collected: 'Collected', size: 'Size', number: 'Sample no.', paper: 'His paper', tag: 'Placeholder, not a piece from the collection', zoom: 'Zoom in or out' },
  ur: { title: 'پتھر جو وہ گھر لائے', intro: 'ڈاکٹر عبدالرؤف نظامی کے پاکستان بھر سے جمع کیے ہوئے پتھر، معدنیات اور فوسل۔', begin: 'نقشہ دیکھیں', places: 'علاقہ منتخب کریں', placesHint: 'ہر نقطہ ایک علاقہ ہے جہاں سے انہوں نے نمونے جمع کیے۔ دیکھنے کے لیے کلک کریں۔', onward: 'مجموعہ', whole: 'پورا نقشہ', all: (n, a) => `${a} کے تمام ${n} نمونے`, moreSamples: 'مزید نمونے دکھائیں', seeAll: 'یہ نمونے مجموعے میں دیکھیں', allAges: 'تمام ادوار دکھائیں', only: (a) => `صرف ${a} کے نمونے`, tapAge: 'دور چننے کے لیے کسی رنگ کو چھوئیں', prev: 'پچھلا', next: 'اگلا', browse: 'مجموعہ دیکھیں', proto: 'آزمائشی نمونہ۔ یہاں دکھائے گئے پتھر عارضی خاکے ہیں، اصل مجموعے کا حصہ نہیں۔', collection: 'مجموعہ', hint: 'نقشے پر علاقہ یا نیچے وقت کی پٹی پر دور منتخب کریں۔', search: 'تلاش', reset: 'سب دکھائیں', more: 'قریب سے دیکھیں', Rock: 'چٹانیں', Mineral: 'معدنیات', Fossil: 'فوسل', of: (n, t) => n === t ? `${t} نمونے` : `${t} میں سے ${n} نمونے`, none: 'کوئی نمونہ نہیں ملا۔ دوسرا علاقہ یا دور منتخب کریں۔', my: 'ملین سال', area: 'علاقہ', age: 'دور', formation: 'چٹانی فارمیشن', collected: 'کب جمع کیا', size: 'سائز', number: 'نمونہ نمبر', paper: 'ان کا مقالہ', tag: 'عارضی خاکہ، اصل مجموعے کا حصہ نہیں', zoom: 'بڑا یا چھوٹا کریں' },
};

let lang = 'en';
try { lang = localStorage.getItem('museum-lang') === 'ur' ? 'ur' : 'en'; } catch { /* storage blocked */ }
const other = () => (lang === 'en' ? 'ur' : 'en');
const w = (k) => WORDS[lang][k];
const pick = (o) => (o[lang] ? [o[lang], lang] : [o[other()], other()]);          // falls back to the other language
const tag = (el, o, cls = '') => { const [t, l] = pick(o); return t ? `<${el} lang="${l}"${cls && ` class="${cls}"`}>${esc(t)}</${el}>` : ''; };
const second = (s) => (s.name.en && s.name.ur ? `<p class="second" lang="${other()}">${esc(s.name[other()])}</p>` : '');

const ages = data.ages.map((a, i) => ({ ...a, i, colour: COLOURS[i] || '#dda94b' }));
const ageOf = Object.fromEntries(ages.map((a) => [a.en, a]));
const project = (lng, lat) => ({ x: (lng + 180) / 360 * geo.n - geo.x0, y: (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * geo.n - geo.y0 });
const areaOf = Object.fromEntries(data.areas.map((a) => [a.en, { ...a, ...project(a.lng, a.lat) }]));
const samples = data.samples;
const byId = Object.fromEntries(samples.map((s) => [s.id, s]));
const pic = (s, small, n = 0) => `${DIR}img/${s.photos[n].file}${small ? '-small' : ''}.webp`;
// On the map and in the collection: the cut-out. 'Look closer' shows the real photo.
const piece = (s, small) => (s.cut ? `src="${DIR}img/${s.photos[0].file}-cut${small ? '-small' : ''}.webp"` : `class="plain" src="${pic(s, small)}"`);
const where = (s) => `${pick(areaOf[s.area])[0]}${lang === 'ur' ? '، ' : ', '}${pick(ageOf[s.age])[0]}`;
const rulerAt = (s) => { const a = ageOf[s.age]; return a.i + clamp((a.from - s.ma) / (a.from - a.to), .04, .96); };

/* ---------- Map ---------- */
class MapView {
  constructor(el) {
    this.el = el;
    el.innerHTML = `<div class="cam" style="width:${geo.w}px;height:${geo.h}px"><img src="${DIR}map.webp" alt=""><svg viewBox="0 0 ${geo.w} ${geo.h}" aria-hidden="true"><path class="rivers" d="${geo.rivers}"/><path class="border" d="${geo.border}"/></svg></div>`;
    this.cam = el.firstChild; this.pins = []; this.at = null;
  }
  fit(pad = .94) { return { x: geo.w * .5, y: geo.h * .505, z: Math.min(this.el.clientWidth / (geo.w * .9), this.el.clientHeight / (geo.h * .92)) * pad, ax: .5, ay: .5 }; }
  set(c) {
    this.at = c;
    const ox = c.ax * this.el.clientWidth - c.x * c.z, oy = c.ay * this.el.clientHeight - c.y * c.z;
    this.cam.style.transform = `translate(${ox}px,${oy}px) scale(${c.z})`;
    const spots = this.pins.map((p) => ({ x: ox + p.x * c.z, y: oy + p.y * c.z }));
    for (let round = 0; round < 24; round++) {        // nudge crowded pins apart so each can be tapped
      let moved = false;
      for (let i = 0; i < spots.length; i++) for (let j = 0; j < i; j++) {
        const a = spots[i], b = spots[j], dx = a.x - b.x || .1, dy = a.y - b.y, gap = 46 - Math.hypot(dx, dy);
        if (gap <= .5) continue;
        const k = gap / 2 / Math.hypot(dx, dy); a.x += dx * k; a.y += dy * k; b.x -= dx * k; b.y -= dy * k; moved = true;
      }
      if (!moved) break;
    }
    // Each name goes right or left of its pin, whichever is free; otherwise it shows on hover
    const boxes = spots.map((q) => [q.x - 20, q.y - 16, q.x + 20, q.y + 16]);
    const free = (r) => boxes.every((b) => r[2] < b[0] || r[0] > b[2] || r[3] < b[1] || r[1] > b[3]);
    this.pins.forEach((p, i) => {
      const { x, y } = spots[i], lw = p.w ??= p.el.lastChild.offsetWidth;
      const right = [x + 21, y - 10, x + 24 + lw, y + 10], left = [x - 24 - lw, y - 10, x - 21, y + 10];
      const side = right[2] < this.el.clientWidth && free(right) ? 'right' : left[0] > 0 && free(left) ? 'left' : 'none';
      if (side !== 'none') boxes.push(side === 'right' ? right : left);
      p.el.dataset.side = side; p.el.style.transform = `translate(${x}px,${y}px)`;
    });
    return (p) => ({ x: ox + p.x * c.z, y: oy + p.y * c.z });
  }
  fly(to, ms = 1100) {
    cancelAnimationFrame(this.raf);
    const from = this.at;
    if (!from || still.matches || !ms) return this.set(to);
    const t0 = performance.now();
    const step = (now) => {
      const t = clamp((now - t0) / ms), e = 1 - (1 - t) ** 4, c = {};
      for (const k in to) c[k] = k === 'z' ? from.z * (to.z / from.z) ** e : mix(from[k], to[k], e);
      this.set(c); if (t < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}

function addPins(view, kind) {
  view.pins.forEach((p) => p.el.remove());
  view.pins = Object.values(areaOf).map((a) => {
    const el = document.createElement('button'); el.type = 'button'; el.className = `pin ${kind}`; el.dataset[kind] = a.en;
    el.innerHTML = `<b></b>${tag('span', a)}`; if (kind === 'spot') el.lastChild.insertAdjacentHTML('beforeend', ' <em></em>');
    view.el.append(el);
    return { el, x: a.x, y: a.y, a };
  });
  if (view.at) view.set(view.at);
}

/* ---------- The map room: whole map -> an area's samples -> one sample in front ---------- */
const PER_PAGE = 6;
const sharpen = () => {                       // swap in the detailed map the first time someone zooms
  const img = new Image(); img.src = `${DIR}map-large.webp`;
  img.decode().then(() => { world.cam.querySelector('img').src = img.src; }).catch(() => {});
};
const atlas = $('atlas'), world = new MapView($('world'));
atlas.addEventListener('pointerenter', sharpen, { once: true });
let here = '', front = null, page = 0;
const inArea = (en) => samples.filter((s) => s.area === en && (!want.age || s.age === want.age)).sort((a, b) => b.star - a.star);
const worldCam = () => {
  const small = narrow.matches, a = areaOf[here], all = world.fit(small ? 1 : .98);
  if (!a) return { ...all, ax: small ? .5 : .56, ay: small ? .56 : .5 };
  return { x: a.x, y: a.y, z: Math.max(small ? 1.5 : 2.1, all.z * 3.2), ax: front && !small ? .2 : .5, ay: small ? (front ? .16 : .34) : .5 };
};
const spotAt = () => { const c = worldCam(), r = $('stage').getBoundingClientRect(); return { x: r.left + c.ax * r.width, y: r.top + c.ay * r.height }; };
const EASE = 'cubic-bezier(.2,.7,.2,1)';

// from: where a sample flies in from ('spot', an element's box, or nothing for a simple fade)
function room(change = {}, from) {
  const before = here;
  if ('here' in change) { here = change.here; front = null; page = 0; }
  if ('front' in change) front = change.front;
  if ('page' in change) page = change.page;
  let group = here ? inArea(here) : [];
  if (here && !group.length) { here = ''; front = null; group = []; }
  if (front && !group.includes(front)) front = null;
  if (group.length === 1) front ??= group[0];
  const small = narrow.matches, arriving = here && here !== before, wait = arriving ? 520 : 0;
  atlas.dataset.view = front ? 'front' : here ? 'area' : 'whole';
  if (front) document.documentElement.style.setProperty('--age', ageOf[front.age].colour);

  for (const { el, a } of world.pins) {
    const n = inArea(a.en).length, away = here && here !== a.en;
    el.querySelector('em').textContent = n; el.hidden = !n; el.inert = Boolean(here); el.classList.toggle('away', Boolean(away));
    el.setAttribute('aria-label', `${pick(a)[0]}, ${w('of')(n, n)}`);
  }
  world.fly(worldCam(), 1300);

  // Samples of the area, settled round the spot (a row to swipe on phones)
  const pages = Math.ceil(group.length / PER_PAGE), some = small ? group : group.slice(page * PER_PAGE, (page + 1) * PER_PAGE);
  const ring = here && !front ? some : [];
  const turn = ring.length === 4 ? 45 : 0, stage = $('stage').getBoundingClientRect(), lines = [];
  $('ring').innerHTML = ring.map((s, k) => {
    const t = (180 + turn + k * 360 / ring.length) * Math.PI / 180, x = 50 + Math.cos(t) * 31, y = 50 + Math.sin(t) * (ring.length < 3 ? 0 : 27);
    lines.push([x, y]);
    return `<button type="button" class="chip-piece" data-piece="${s.id}" style="left:${x}%;top:${y}%"><img ${piece(s, true)} alt="" width="420" height="420">${tag('strong', s.name)}</button>`;
  }).join('');
  $('ring').scrollLeft = 0;
  $('threads').innerHTML = small ? '' : lines.map(([x, y]) => `<line x1="${mix(50, x, .36)}%" y1="${mix(50, y, .36)}%" x2="${x}%" y2="${y}%"/>`).join('');

  // One sample in front, with its story
  const k = group.indexOf(front), many = group.length > 1;
  $('front').innerHTML = front ? `<button type="button" class="piece" data-open="${front.id}"><img ${piece(front)} alt="${esc(pick(front.name)[0])}"></button>
    <div class="words">${tag('h2', front.name)}${second(front)}<p class="where" lang="${lang}">${esc(where(front))}, ${front.ma} ${w('my')}</p>${tag('p', front.text)}<button type="button" class="link" data-open="${front.id}" lang="${lang}">${w('more')}</button>
    ${many ? `<p class="turn"><button type="button" data-step="-1" aria-label="${w('prev')}">←</button><span>${k + 1} / ${group.length}</span><button type="button" data-step="1" aria-label="${w('next')}">→</button></p>` : ''}</div>` : '';

  const name = here && pick(areaOf[here])[0], btn = (id, t, cls = '') => `<button type="button" id="${id}" lang="${lang}" class="${cls}">${esc(t)}</button>`;
  $('steps').innerHTML = [
    here && btn('whole', w('whole'), 'main'),
    front && many && btn('back', w('all')(group.length, name)),
    here && !front && !small && pages > 1 && `<button type="button" id="more" lang="${lang}">${esc(w('moreSamples'))}</button><span>${page * PER_PAGE + 1}–${page * PER_PAGE + some.length} / ${group.length}</span>`,
    here && !front && btn('see-all', w('seeAll')),
    want.age && `<span class="only" lang="${lang}">${esc(w('only')(pick(ageOf[want.age])[0]))}</span>`, want.age && btn('all-ages', w('allAges')),
  ].filter(Boolean).join('');
  drawCells(); mark(front ? rulerAt(front) : null, front?.age || want.age);
  if (still.matches || !from) return;

  const spot = spotAt();
  [...$('ring').children].forEach((el, n) => {
    const r = el.getBoundingClientRect();
    el.animate([{ transform: `translate(${spot.x - r.left - r.width / 2}px,${spot.y - r.top - r.height / 2}px) scale(.05) rotate(-40deg)`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none' }], { duration: 950, delay: wait + n * 80, easing: EASE, fill: 'backwards' });
  });
  $('threads').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: wait + 700, fill: 'backwards' });
  const lead = $('front').querySelector('.piece'); if (!lead) return;
  const r = lead.getBoundingClientRect(), o = from === 'spot' ? { left: spot.x, top: spot.y, width: r.width * .05, height: 0 } : from;
  const start = from === 'step' ? { transform: 'scale(.86)', opacity: 0 } : { transform: `translate(${o.left + o.width / 2 - r.left - r.width / 2}px,${o.top + o.height / 2 - r.top - r.height / 2}px) scale(${o.width / r.width})`, opacity: from === 'spot' ? 0 : 1 };
  lead.animate([start, { transform: 'none', opacity: 1 }], { duration: from === 'step' ? 420 : 900, delay: wait, easing: EASE, fill: 'backwards' });
  $('front').querySelector('.words').animate([{ opacity: 0, transform: 'translateY(28px)' }, { opacity: 1, transform: 'none' }], { duration: 550, delay: wait + (from === 'step' ? 80 : 420), easing: 'ease-out', fill: 'backwards' });
}
const focus = (sel) => atlas.querySelector(sel)?.focus({ preventScroll: true });
function stepBack() {
  if (front && inArea(here).length > 1) { const id = front.id; room({ front: null }, 'spot'); (atlas.querySelector(`[data-piece="${id}"]`) || atlas.querySelector('[data-piece]'))?.focus({ preventScroll: true }); }
  else if (here) { const a = here; room({ here: '' }); focus(`[data-spot="${a}"]`); }
}
const settle = () => { if (Math.abs(atlas.getBoundingClientRect().top) > 4) atlas.scrollIntoView(); };

/* ---------- Time ruler ---------- */
let markAt = null;
function mark(pos, name) {
  const m = $('marker'); m.style.opacity = pos === null ? 0 : 1;
  if (pos !== null) m.style.transform = `translateX(${pos / ages.length * $('cells').clientWidth}px)`;
  const label = name ? pick(ageOf[name])[0] : w('tapAge');
  if (label !== markAt) { $('ruler-now').textContent = markAt = label; $('ruler-now').lang = lang; }
}

/* ---------- Explore: map, timeline, type and search all narrow the same list ---------- */
const want = { type: '', area: '', age: '', q: '' };
const plain = (s) => s.normalize('NFKD').toLowerCase();
const text = Object.fromEntries(samples.map((s) => [s.id, plain([s.id, s.type, s.name.en, s.name.ur, s.area, areaOf[s.area].ur, s.age, ageOf[s.age].ur, s.formation, s.text.en, s.text.ur].join(' '))]));
const fits = (s, skip) => ['type', 'area', 'age'].every((k) => k === skip || !want[k] || s[k] === want[k]) && plain(want.q).split(/\s+/).every((t) => text[s.id].includes(t));
const map = new MapView($('map'));
let list = samples, place = 'atlas';

const camera = () => { const a = areaOf[want.area]; return a ? { x: a.x, y: a.y, z: map.fit().z * 2.6, ax: .5, ay: .5 } : map.fit(); };

function explore(change = {}, fan = true) {
  const moved = 'area' in change && change.area !== want.area;
  Object.assign(want, change);
  list = samples.filter((s) => fits(s));
  for (const { el, a } of map.pins) {
    const n = samples.filter((s) => s.area === a.en && fits(s, 'area')).length;
    el.querySelector('b').textContent = n; el.disabled = !n && want.area !== a.en;
    el.setAttribute('aria-pressed', want.area === a.en); el.setAttribute('aria-label', `${pick(a)[0]}, ${w('of')(n, n)}`);
  }
  if (moved || !map.at) map.fly(camera());
  $('types').innerHTML = ['Rock', 'Mineral', 'Fossil'].map((t) => `<button type="button" data-type="${t}" lang="${lang}" aria-pressed="${want.type === t}">${w(t)}</button>`).join('');
  drawCells();
  $('count').textContent = list.length ? w('of')(list.length, samples.length) : w('none'); $('count').lang = lang;
  $('reset').hidden = !Object.values(want).some(Boolean);
  $('cards').innerHTML = list.map((s) => `<li><button type="button" class="card" data-open="${s.id}" data-in="${esc(s.area)}"><span class="pic"><img ${piece(s, true)} alt="" width="420" height="420" loading="lazy"></span>${tag('strong', s.name)}<small lang="${lang}"><i style="--c:${ageOf[s.age].colour}"></i>${esc(where(s))}</small></button></li>`).join('');
  if (fan && !still.matches) fanOut();
}

// Ages that can be chosen: in the map room, those of the area in view; below, those matching the other filters
function drawCells() {
  $('cells').innerHTML = ages.map((a) => {
    const n = samples.filter((s) => s.age === a.en && (place === 'atlas' ? !here || s.area === here : fits(s, 'age'))).length;
    return `<button type="button" data-age="${a.en}" lang="${pick(a)[1]}" style="--c:${a.colour}" ${n || want.age === a.en ? '' : 'disabled'} aria-pressed="${want.age === a.en}" aria-label="${esc(pick(a)[0])}, ${a.from}–${a.to} ${w('my')}, ${w('of')(n, n)}">${esc(pick(a)[0])}<em>${n || ''}</em></button>`;
  }).join('');
}

// Cards fly out of the chosen pin (or simply rise when no area is chosen)
function fanOut() {
  const pin = want.area && !narrow.matches ? map.el.getBoundingClientRect() : null;
  [...$('cards').children].slice(0, 24).forEach((li, n) => {
    const r = li.getBoundingClientRect();
    const x = pin ? pin.left + pin.width / 2 - r.left - r.width / 2 : 0, y = pin ? pin.top + pin.height / 2 - r.top - r.height / 2 : 40;
    li.animate([{ transform: `translate(${x}px,${y}px) scale(${pin ? .1 : .94})`, opacity: 0 }, { opacity: 1, offset: .4 }, { transform: 'none' }], { duration: 850, delay: n * 55, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
  });
}

/* ---------- Specimen view ---------- */
const view = $('view'), zoom = $('zoom'), img = $('view-img');
let open = null, titles = null;
async function paperTitle(id) {           // paper titles are written once, in index.html
  titles ??= fetch('index.html').then((r) => r.text()).then((t) => new DOMParser().parseFromString(t, 'text/html'));
  return (await titles).getElementById(id)?.querySelector('.paper-title')?.textContent;
}
function photo(n) {
  const s = open, p = s.photos[n]; zoom.classList.remove('in');
  img.src = pic(s, false, n); img.width = p.w; img.height = p.h; img.alt = pick(s.name)[0];
  [...$('thumbs').children].forEach((b, k) => b.setAttribute('aria-pressed', k === n));
}
let around = null;
function show(id, from, set) {
  const s = open = byId[id]; if (!s) return;
  if (!view.open) around = set || list;
  const group = around.includes(s) ? around : samples, k = group.indexOf(s);
  $('prev').dataset.to = group[(k - 1 + group.length) % group.length].id; $('next').dataset.to = group[(k + 1) % group.length].id;
  $('thumbs').innerHTML = s.photos.length > 1 ? s.photos.map((p, n) => `<button type="button" data-n="${n}" aria-label="Photo ${n + 1}"><img src="${pic(s, true, n)}" alt=""></button>`).join('') : '';
  const row = (k2, v) => (v ? `<dt>${w(k2)}</dt><dd>${v}</dd>` : '');
  $('view-text').innerHTML = `${s.placeholder ? `<p class="tag" lang="${lang}">${w('tag')}</p>` : ''}${tag('h2', s.name).replace('<h2', '<h2 id="view-name"')}${second(s)}${tag('p', s.text)}${tag('p', s.story, 'story')}
    <dl lang="${lang}">${row('area', `<button type="button" data-goto="area">${esc(pick(areaOf[s.area])[0])}</button>`)}${row('age', `<button type="button" data-goto="age">${esc(pick(ageOf[s.age])[0])}</button>, ${s.ma} ${w('my')}`)}${row('formation', esc(s.formation))}${row('collected', esc(s.collected))}${row('size', esc(s.size))}${row('number', s.id)}</dl>`;
  if (s.paper) paperTitle(s.paper).then((t) => { if (t && open === s) $('view-text').querySelector('dl').insertAdjacentHTML('beforeend', row('paper', `<a lang="en" href="index.html#${esc(s.paper)}">${esc(t)}</a>`)); }).catch(() => {});
  photo(0); zoom.setAttribute('aria-label', w('zoom')); $('view-text').scrollTop = 0; history.replaceState(null, '', `#${id}`);
  if (!view.open) view.showModal();
  if (from && !still.matches) {
    const a = from.getBoundingClientRect(), b = zoom.getBoundingClientRect();
    img.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / Math.min(b.width, b.height)})` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.7,.2,1)' });
    $('view-text').animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 500, delay: 200, fill: 'backwards', easing: 'ease-out' });
  } else if (!still.matches) img.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
}
view.addEventListener('close', () => { open = null; history.replaceState(null, '', location.pathname); });
const aim = (e) => { const r = zoom.getBoundingClientRect(); img.style.transformOrigin = `${clamp((e.clientX - r.left) / r.width) * 100}% ${clamp((e.clientY - r.top) / r.height) * 100}%`; };
zoom.addEventListener('pointermove', (e) => { if (zoom.classList.contains('in')) aim(e); });
zoom.addEventListener('click', (e) => { if (e.detail) aim(e); zoom.classList.toggle('in'); });
view.addEventListener('keydown', (e) => { const b = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key]; if (b) show($(b).dataset.to); });

/* ---------- One place for clicks ---------- */
const toExplore = () => $('explore').scrollIntoView();
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const d = b.dataset;
  if (d.lang) { lang = d.lang; try { localStorage.setItem('museum-lang', lang); } catch { /* storage blocked */ } speak(); }
  else if (d.spot) { settle(); room({ here: d.spot }, 'spot'); focus('[data-piece], .piece'); }
  else if (d.piece) { room({ front: byId[d.piece] }, b.querySelector('img').getBoundingClientRect()); focus('.piece'); }
  else if (d.step) { const g = inArea(here), k = g.indexOf(front); room({ front: g[(k + +d.step + g.length) % g.length] }, 'step'); focus(`[data-step="${d.step}"]`); }
  else if (b.id === 'more') { room({ page: (page + 1) % Math.ceil(inArea(here).length / PER_PAGE) }, 'spot'); focus('#more'); }
  else if (b.id === 'back') stepBack();
  else if (b.id === 'whole') { const a = here; room({ here: '' }); focus(`[data-spot="${a}"]`); }
  else if (b.id === 'see-all') { $('q').value = ''; explore({ type: '', q: '', area: here }, false); toExplore(); }
  else if (b.id === 'all-ages') { explore({ age: '' }, false); room({}, 'step'); }
  else if (d.open) show(d.open, b.querySelector('img'), atlas.contains(b) ? inArea(here) : null);
  else if (d.area) explore({ area: want.area === d.area ? '' : d.area });
  else if (d.type) { explore({ type: want.type === d.type ? '' : d.type }); $('types').querySelector(`[data-type="${d.type}"]`).focus(); }
  else if (d.age) { explore({ age: want.age === d.age ? '' : d.age }, place === 'explore'); room({}, 'step'); $('cells').querySelector(`[data-age="${d.age}"]`).focus({ preventScroll: true }); if (place === 'explore') toExplore(); }
  else if (d.to) show(d.to);
  else if (d.n) photo(+d.n);
  else if (d.goto) { const s = open; view.close(); $('q').value = ''; explore({ type: '', q: '', area: '', age: '', [d.goto]: s[d.goto] }); room(); toExplore(); }
  else if (b.id === 'reset') { $('q').value = ''; explore({ type: '', area: '', age: '', q: '' }); room(); $('q').focus({ preventScroll: true }); }
  else if (b.id === 'close') view.close();
});
$('stage').addEventListener('click', (e) => { if (here && !e.target.closest('button, a, .words')) stepBack(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !view.open && here && place === 'atlas') stepBack(); });
$('q').addEventListener('input', (e) => explore({ q: e.target.value }, false));
for (const [type, on] of [['pointerover', true], ['pointerout', false]]) $('cards').addEventListener(type, (e) => { const a = e.target.closest('.card')?.dataset.in; map.pins.find((p) => p.a.en === a)?.el.classList.toggle('hot', on); });

function speak() {
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = w(el.dataset.t); el.lang = lang; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  $('q').placeholder = w('search'); $('q').lang = lang; document.fonts?.ready.then(() => { [map, world].forEach((m) => { m.pins.forEach((p) => { p.w = null; }); if (m.at) m.set(m.at); }); });
  markAt = null; addPins(world, 'spot'); addPins(map, 'area'); explore({}, false); room();
}

/* ---------- Start ---------- */
const stars = samples.filter((s) => s.star);
const guest = (stars.length ? stars : samples)[(stars.length || samples.length) >> 1];
$('hall-piece').outerHTML = `<img class="hall-piece${guest.cut ? '' : ' plain'}" src="${guest.cut ? `${DIR}img/${guest.photos[0].file}-cut.webp` : pic(guest)}" alt="">`;
$('proto').hidden = !samples.some((s) => s.placeholder);
speak();
if (location.hash.length === 5) show(location.hash.slice(1));
addEventListener('resize', () => { map.set(camera()); world.fly(worldCam(), 0); });
const onScroll = () => {
  const r = atlas.getBoundingClientRect(), now = r.bottom > innerHeight * .5 ? 'atlas' : 'explore';
  $('ruler').classList.toggle('show', r.top < innerHeight * .5);
  if (now !== place) { place = now; drawCells(); mark(now === 'atlas' && front ? rulerAt(front) : null, (now === 'atlas' && front?.age) || want.age); }
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();
