// Virtual museum. Everything shown comes from assets/museum/samples.json, so a new
// sample appears in the journey, on the map and on the timeline by itself.
const DIR = 'assets/museum/';
const get = async (f) => { const r = await fetch(DIR + f, { cache: 'no-cache' }); if (!r.ok) throw new Error(f); return r.json(); };
const [data, geo] = await Promise.all([get('samples.json'), get('map.json')]);

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const narrow = matchMedia('(max-width: 860px)');

// Colours of the International Chronostratigraphic Chart, in the order of the Ages sheet
const COLOURS = ['#f0637f', '#7fa056', '#009e7a', '#b3e1b6', '#cb8c37', '#67a599', '#f04028', '#a04bb3', '#34b2c9', '#7fc64e', '#fd9a52', '#ffe619', '#f9f97f'];
const WORDS = {
  en: { title: 'The stones he brought home', intro: 'Rocks, minerals and fossils collected across Pakistan by Dr. Abdur Rauf Nizami.', begin: 'Begin the journey', browse: 'Browse the collection', proto: 'Prototype. The samples shown are drawn placeholders, not pieces from the collection.', collection: 'The collection', hint: 'Choose an area on the map, or an age on the timeline below.', search: 'Search', reset: 'Show all', more: 'Look closer', Rock: 'Rocks', Mineral: 'Minerals', Fossil: 'Fossils', of: (n, t) => n === t ? `${t} sample${t === 1 ? '' : 's'}` : `${n} of ${t} samples`, none: 'No samples match. Try another area or age.', my: 'million years', area: 'Found in', age: 'Age', formation: 'Rock formation', collected: 'Collected', size: 'Size', number: 'Sample no.', paper: 'His paper', tag: 'Placeholder, not a piece from the collection', zoom: 'Zoom in or out' },
  ur: { title: 'پتھر جو وہ گھر لائے', intro: 'ڈاکٹر عبدالرؤف نظامی کے پاکستان بھر سے جمع کیے ہوئے پتھر، معدنیات اور فوسل۔', begin: 'سفر شروع کریں', browse: 'مجموعہ دیکھیں', proto: 'آزمائشی نمونہ۔ یہاں دکھائے گئے پتھر عارضی خاکے ہیں، اصل مجموعے کا حصہ نہیں۔', collection: 'مجموعہ', hint: 'نقشے پر علاقہ یا نیچے وقت کی پٹی پر دور منتخب کریں۔', search: 'تلاش', reset: 'سب دکھائیں', more: 'قریب سے دیکھیں', Rock: 'چٹانیں', Mineral: 'معدنیات', Fossil: 'فوسل', of: (n, t) => n === t ? `${t} نمونے` : `${t} میں سے ${n} نمونے`, none: 'کوئی نمونہ نہیں ملا۔ دوسرا علاقہ یا دور منتخب کریں۔', my: 'ملین سال', area: 'علاقہ', age: 'دور', formation: 'چٹانی فارمیشن', collected: 'کب جمع کیا', size: 'سائز', number: 'نمونہ نمبر', paper: 'ان کا مقالہ', tag: 'عارضی خاکہ، اصل مجموعے کا حصہ نہیں', zoom: 'بڑا یا چھوٹا کریں' },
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

/* ---------- Journey: position depends only on scroll, so it also runs backwards ---------- */
const chosen = samples.filter((s) => s.tour);
const tour = chosen.length ? chosen : samples.slice(0, 10);
const journey = $('journey'), tourMap = new MapView($('tour-map'));
journey.style.height = `${tour.length * 170 + 100}vh`;
const dot = document.createElement('i'); dot.className = 'dot'; tourMap.el.append(dot);
let stops = [], shown = -1, eased = null;

function drawTour() {
  $('tour').innerHTML = tour.map((s) => `<article class="stop"><button type="button" class="piece" data-open="${s.id}"><img src="${pic(s)}" alt="${esc(pick(s.name)[0])}" loading="lazy"></button>
    <div class="words"><div>${tag('h2', s.name)}${second(s)}<p class="where" lang="${lang}">${esc(where(s))}, ${s.ma} ${w('my')}</p>${tag('p', s.text)}<button type="button" data-open="${s.id}" lang="${lang}">${w('more')}</button></div></div></article>`).join('');
  stops = [...$('tour').children].map((el) => ({ el, piece: el.querySelector('.piece'), words: el.querySelector('.words') }));
  shown = -1; eased = null;
}

function journeyFrame() {
  const box = journey.getBoundingClientRect(), vh = $('stage').clientHeight, vw = $('stage').clientWidth;
  const target = clamp(-box.top / (box.height - vh)) * tour.length;
  if (eased === null || still.matches || Math.abs(target - eased) > 1.6) eased = target;
  eased = Math.abs(target - eased) < .0005 ? target : mix(eased, target, .14);
  const i = Math.min(tour.length - 1, Math.floor(eased)), last = i === tour.length - 1;
  const f = still.matches ? .75 : eased - i, s = tour[i], small = narrow.matches;
  const pin = small ? [.5, .2] : [.2, .5], spot = small ? [.5, .4] : [.46, .48];

  // Camera: glide from the previous place, rising a little on long trips
  const view = (n) => { if (n < 0) { const c = tourMap.fit(); return small ? { ...c, ay: .36 } : { ...c, ax: .4 }; } const a = areaOf[tour[n].area]; return { x: a.x, y: a.y, z: small ? 1 : 1.35, ax: pin[0], ay: pin[1] }; };
  const A = view(i - 1), B = view(i), e = smooth(clamp(f / .32)), c = {};
  for (const k in A) c[k] = mix(A[k], B[k], e);
  c.z *= 1 - Math.min(.45, Math.hypot(A.x - B.x, A.y - B.y) / 1500) * Math.sin(Math.PI * e) * (i ? 1 : 0);
  const at = tourMap.set(c)(areaOf[s.area]);

  const land = smooth(clamp((f - .2) / .1)), rise = smooth(clamp((f - .3) / .24)), read = smooth(clamp((f - .5) / .1));
  const gone = last ? 0 : smooth(clamp((f - .9) / .1));
  dot.style.transform = `translate(${at.x}px,${at.y - (1 - land) * 70}px) scale(${land})`;
  if (i !== shown) {
    stops.forEach((x, n) => x.el.classList.toggle('on', n === i));
    document.documentElement.style.setProperty('--age', ageOf[s.age].colour); shown = i;
  }
  const { piece, words } = stops[i], half = piece.offsetWidth / 2;
  const px = mix(at.x, spot[0] * vw, rise), py = mix(at.y, spot[1] * vh, rise) - gone * 60;
  piece.style.transform = `translate(${px - half}px,${py - half}px) scale(${mix(.03, 1, rise)}) rotate(${(1 - rise) * -50}deg)`;
  piece.style.opacity = clamp(rise * 5) * (1 - gone);
  words.style.opacity = read * (1 - gone); words.style.transform = `translateY(${(1 - read) * 34 - gone * 30}px)`;
  words.style.pointerEvents = piece.style.pointerEvents = read > .5 && gone < .5 ? '' : 'none';
  const line = $('thread'); [['x1', at.x], ['y1', at.y], ['x2', px], ['y2', py]].forEach(([k, v]) => line.setAttribute(k, v));
  line.style.opacity = clamp(rise * 3) * (1 - gone) * .9;
  mark(i ? mix(rulerAt(tour[i - 1]), rulerAt(s), e) : rulerAt(s), s.age);
}

/* ---------- Time ruler ---------- */
let markAt = null;
function mark(pos, name) {
  const m = $('marker'); m.style.opacity = pos === null ? 0 : 1;
  if (pos !== null) m.style.transform = `translateX(${pos / ages.length * $('cells').clientWidth}px)`;
  const label = name ? pick(ageOf[name])[0] : '';
  if (label !== markAt) { $('ruler-now').textContent = markAt = label; $('ruler-now').lang = lang; }
}

/* ---------- Explore: map, timeline, type and search all narrow the same list ---------- */
const want = { type: '', area: '', age: '', q: '' };
const plain = (s) => s.normalize('NFKD').toLowerCase();
const text = Object.fromEntries(samples.map((s) => [s.id, plain([s.id, s.type, s.name.en, s.name.ur, s.area, areaOf[s.area].ur, s.age, ageOf[s.age].ur, s.formation, s.text.en, s.text.ur].join(' '))]));
const fits = (s, skip) => ['type', 'area', 'age'].every((k) => k === skip || !want[k] || s[k] === want[k]) && plain(want.q).split(/\s+/).every((t) => text[s.id].includes(t));
const map = new MapView($('map'));
let list = samples;

function drawPins() {
  map.pins.forEach((p) => p.el.remove());
  map.pins = Object.values(areaOf).map((a) => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'pin'; el.dataset.area = a.en;
    el.innerHTML = `<b></b>${tag('span', a)}`; map.el.append(el);
    return { el, x: a.x, y: a.y, a };
  });
  if (map.at) map.set(map.at);
}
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
  $('cells').innerHTML = ages.map((a) => {
    const n = samples.filter((s) => s.age === a.en && fits(s, 'age')).length;
    return `<button type="button" data-age="${a.en}" lang="${pick(a)[1]}" style="--c:${a.colour}" ${n || want.age === a.en ? '' : 'disabled'} aria-pressed="${want.age === a.en}" aria-label="${esc(pick(a)[0])}, ${a.from}–${a.to} ${w('my')}, ${w('of')(n, n)}">${esc(pick(a)[0])}<em>${n || ''}</em></button>`;
  }).join('');
  $('count').textContent = list.length ? w('of')(list.length, samples.length) : w('none'); $('count').lang = lang;
  $('reset').hidden = !Object.values(want).some(Boolean);
  $('cards').innerHTML = list.map((s) => `<li><button type="button" class="card" data-open="${s.id}" data-in="${esc(s.area)}"><span class="pic"><img src="${pic(s, true)}" alt="" width="480" height="480" loading="lazy"></span>${tag('strong', s.name)}<small lang="${lang}"><i style="--c:${ageOf[s.age].colour}"></i>${esc(where(s))}</small></button></li>`).join('');
  if (fan && !still.matches) fanOut();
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
function show(id, from) {
  const s = open = byId[id]; if (!s) return;
  const group = list.includes(s) ? list : samples, k = group.indexOf(s);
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
  else if (d.open) show(d.open, b.querySelector('img'));
  else if (d.area) explore({ area: want.area === d.area ? '' : d.area });
  else if (d.type) { explore({ type: want.type === d.type ? '' : d.type }); $('types').querySelector(`[data-type="${d.type}"]`).focus(); }
  else if (d.age) { explore({ age: want.age === d.age ? '' : d.age }); $('cells').querySelector(`[data-age="${d.age}"]`).focus({ preventScroll: true }); toExplore(); }
  else if (d.to) show(d.to);
  else if (d.n) photo(+d.n);
  else if (d.goto) { const s = open; view.close(); $('q').value = ''; explore({ type: '', q: '', area: '', age: '', [d.goto]: s[d.goto] }); toExplore(); }
  else if (b.id === 'reset') { $('q').value = ''; explore({ type: '', area: '', age: '', q: '' }); $('q').focus({ preventScroll: true }); }
  else if (b.id === 'close') view.close();
});
$('q').addEventListener('input', (e) => explore({ q: e.target.value }, false));
for (const [type, on] of [['pointerover', true], ['pointerout', false]]) $('cards').addEventListener(type, (e) => { const a = e.target.closest('.card')?.dataset.in; map.pins.find((p) => p.a.en === a)?.el.classList.toggle('hot', on); });

function speak() {
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = w(el.dataset.t); el.lang = lang; });
  document.querySelectorAll('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  $('q').placeholder = w('search'); $('q').lang = lang; document.fonts?.ready.then(() => { map.pins.forEach((p) => { p.w = null; }); if (map.at) map.set(map.at); });
  markAt = null; drawTour(); drawPins(); explore({}, false);
}

/* ---------- Start ---------- */
$('hall-piece').src = pic(tour[tour.length >> 1]);
$('proto').hidden = !samples.some((s) => s.placeholder);
speak();
if (location.hash.length === 5) show(location.hash.slice(1));
addEventListener('resize', () => map.set(camera()));
(function frame() {
  const j = journey.getBoundingClientRect(), h = innerHeight, inside = j.top < h && j.bottom > h * .5;
  $('ruler').classList.toggle('show', j.top < h * .5);
  if (inside) journeyFrame(); else { eased = null; mark(null, want.age); }
  requestAnimationFrame(frame);
})();
