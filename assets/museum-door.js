// Brings the museum entrance on the home page to life: a blinking spot for each area,
// and pieces from the collection that appear beside the map in turn. Everything comes
// from the museum's own data, so it stays up to date by itself.
const door = document.querySelector('.museum-door'), map = door?.querySelector('.door-map');
const DIR = 'assets/museum/', calm = matchMedia('(prefers-reduced-motion: reduce)');
// Places beside the map where pieces appear, in % of the map drawing (see .door-piece)
const SLOTS = [[17, 27], [87, 53], [67, 81]];

async function start() {
  const [data, geo] = await Promise.all(['samples.json', 'map.json'].map(async (f) => (await fetch(DIR + f)).json()));
  const spot = Object.fromEntries(data.areas.map((a) => [a.en, [
    ((a.lng + 180) / 360 * geo.n - geo.x0) / geo.w * 100,
    ((1 - Math.asinh(Math.tan(a.lat * Math.PI / 180)) / Math.PI) / 2 * geo.n - geo.y0) / geo.h * 100]]));
  map.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${geo.w} ${geo.h}"><path d="${geo.border}"/></svg><svg class="door-lines"></svg>`
    + data.areas.map((a, i) => `<i class="door-spot" style="left:${spot[a.en][0]}%;top:${spot[a.en][1]}%;animation-delay:${i * -.37}s"></i>`).join(''));
  const spots = [...map.querySelectorAll('.door-spot')], lines = map.querySelector('.door-lines');

  // Best pieces first, one area after another, so neighbours in the queue differ
  const queue = data.samples.filter((s) => s.cut).sort((a, b) => b.star - a.star), order = [], left = [...queue];
  while (left.length) { const last = order.at(-1)?.area, k = Math.max(0, left.findIndex((s) => s.area !== last)); order.push(...left.splice(k, 1)); }
  if (!order.length) return;
  const slots = SLOTS.map(() => null); let next = 0, turn = 0;

  function put(n) {
    const s = order[next++ % order.length], [x, y] = SLOTS[n], [px, py] = spot[s.area], old = slots[n];
    if (old) { old.forEach((el) => el.classList.remove('in')); setTimeout(() => old.forEach((el) => el.remove()), 700); }
    const fig = document.createElement('span'), img = new Image(), name = document.createElement('b');
    fig.className = 'door-piece'; fig.style.cssText = `left:${x}%;top:${y}%;--dx:${(px - x) * 2.5}px;--dy:${(py - y) * 2.5}px`;
    img.src = `${DIR}img/${s.photos[0].file}-cut-small.webp`; img.alt = ''; name.textContent = s.name.en; fig.append(img, name);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    for (const [k, v] of [['x1', px], ['y1', py], ['x2', x], ['y2', y]]) line.setAttribute(k, `${v}%`);
    map.append(fig); lines.append(line); slots[n] = [fig, line];
    img.decode().catch(() => {}).then(() => requestAnimationFrame(() => { fig.classList.add('in'); line.classList.add('in'); }));
    spots.forEach((el, i) => el.classList.toggle('lit', data.areas[i].en === s.area));
  }
  const count = Math.min(SLOTS.length, order.length);
  if (calm.matches) { for (let n = 0; n < count; n++) put(n); return; }
  let timer;
  const step = () => { put(turn++ % count); timer = setTimeout(step, turn < count ? 900 : 2600); };
  if (order.length <= SLOTS.length) { for (let n = 0; n < count; n++) setTimeout(() => put(n), n * 900); return; }
  new IntersectionObserver(([e]) => { clearTimeout(timer); if (e.isIntersecting) step(); }, { threshold: .25 }).observe(door);
}

if (map) new IntersectionObserver((seen, watch) => {
  if (seen.some((e) => e.isIntersecting)) { watch.disconnect(); start().catch(() => {}); }   // the plain map stays if anything fails
}, { rootMargin: '300px' }).observe(door);
