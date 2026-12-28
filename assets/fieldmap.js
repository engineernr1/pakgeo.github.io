// Field-areas map in the Research section.
// Leaflet and the map tiles load only when the map scrolls into view.
// To add a place: copy an entry in PLACES. `works` link to a paper on this page
// (#id from index.html) or to an Urdu article in the reader. Urdu article entries
// have no label: their title is read from the article list on the page.
// The pin's colour follows from its works: paper, Urdu article, or half and half.
(() => {
  const PLACES = [
    {
      name: 'Chichali Nala, Surghar Range', lat: 32.93, lng: 71.40,
      works: [{ label: 'Samana Suk Formation, Chichali Nala Section (2007)', href: '#chichali-2007' }],
    },
    {
      name: 'Makarwal, Surghar Range', lat: 32.90, lng: 71.17,
      works: [{ label: 'Samana Suk Formation, Makarwal Section (2009)', href: '#makarwal-2009' }],
    },
    {
      name: 'Sheikh Budin Hill, Marwat Range', lat: 32.30, lng: 70.81,
      works: [
        { label: 'Samana Suk microfacies and diagenesis (2009)', href: '#sheikh-budin-2009' },
        { label: 'Reservoir potential of the Samana Suk Formation (2008)', href: '#reservoir-2008' },
      ],
    },
    {
      name: 'Karuli area, Central Salt Range', lat: 32.66, lng: 72.75,
      works: [
        { label: 'Sakesar Limestone microfacies (2010)', href: '#sakesar-2010' },
        { label: 'Salt tectonics of the Karuli area (2010)', href: '#salt-tectonics-2010' },
      ],
    },
    {
      name: 'District Khushab, Central Salt Range', lat: 32.52, lng: 72.20,
      works: [{ label: 'Footprints of Middle Jurassic dinosaurs (2015)', href: '#dinosaur-tracks-2015' }],
    },
    {
      name: 'Shahbaz Garh Syncline, Southern Kohat Plateau', lat: 33.05, lng: 71.05,
      works: [
        { label: 'Nagri Formation paleocurrents (2010)', href: '#kohat-paleocurrent-2010' },
        { label: 'Paleocurrents along the Shahbaz Garh Syncline (2005)', href: '#shahbazgarh-paleocurrent-2005' },
        { label: 'Geology and structure of the Shahbaz Garh Syncline (2005)', href: '#shahbazgarh-geology-2005' },
      ],
    },
    {
      name: 'Koga, Buner (nepheline syenite)', lat: 34.43, lng: 72.53,
      works: [
        { label: 'Industrial chemicals from Koga nepheline syenite (2012)', href: '#koga-chemicals-2012' },
        { label: 'Use of nepheline syenite from NWFP (1992)', href: '#nepheline-note-1992' },
        { label: 'Rock beneficiation, Bonair (2013)', href: '#bonair-2013' },
        { href: 'book1.html?pdf_type=urdu_article&file=nepheline.pdf', urdu: true },
      ],
    },
    {
      name: 'Khidirzai Nala, District Zhob', lat: 31.33, lng: 69.68,
      works: [
        { label: 'Loralai Formation sedimentology (2010)', href: '#loralai-2010' },
        { label: 'Loralai Formation microfacies (2012 abstract)', href: '#loralai-abstract-2012' },
      ],
    },
    {
      name: 'Pishin Basin, near Muslim Bagh', lat: 30.85, lng: 68.0,
      works: [
        { label: 'Multanai area petrography and biostratigraphy (2010)', href: '#multanai-2010' },
        { label: 'Nisai Formation microfacies and diagenesis (2008)', href: '#nisai-2008' },
        { label: 'Nisai Formation sedimentology (2008 abstract)', href: '#nisai-igc-2008' },
      ],
    },
    {
      name: 'Muzaffarabad, Azad Kashmir', lat: 34.37, lng: 73.47,
      works: [
        { label: 'Muzaffarabad after the 2005 earthquake (2008)', href: '#muzaffarabad-2008' },
        { href: 'book1.html?pdf_type=urdu_article&file=kashmirosarhad.pdf', urdu: true },
      ],
    },
    {
      name: 'Ziarat Valley, Balochistan', lat: 30.38, lng: 67.73,
      works: [{ href: 'book1.html?pdf_type=urdu_article&file=ziarateq.pdf', urdu: true }],
    },
    {
      name: 'Makran coast', lat: 25.27, lng: 63.48,
      works: [{ href: 'book1.html?pdf_type=urdu_article&file=paktsunami.pdf', urdu: true }],
    },
  ];

  // Pinned Leaflet 1.9.4 with integrity hashes: the browser refuses the files if
  // the copies on unpkg.com are ever changed.
  const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  const LEAFLET_CSS_SRI = 'sha384-sHL9NAb7lN7rfvG5lfHpm643Xkcjzp4jFvuavGOndn6pjVqS6ny56CAt3nsEVT4H';
  const LEAFLET_JS_SRI = 'sha384-cxOPjt7s7Iz04uaHJceBmS+qpjv2JkIHNVcuOrM+YHwZOmJGBXI00mdUXEq65HTH';

  const el = document.getElementById('fieldmap');
  if (!el) return;

  function load(tag, attrs) {
    return new Promise((resolve, reject) => {
      const node = document.createElement(tag);
      Object.assign(node, attrs, { onload: resolve, onerror: reject });
      node.crossOrigin = '';
      document.head.appendChild(node);
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Pakistan's outline, the same one the museum uses. Its points are in the museum
  // map's pixels, so turn them back into latitude and longitude.
  const getOutline = () => fetch('assets/museum/map.json').then(r => r.json()).then(m =>
    m.border.split('Z').filter(Boolean).map(ring => ring.slice(1).split('L').map(pt => {
      const [x, y] = pt.split(' ').map(Number);
      return [Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + m.y0) / m.n))) * 180 / Math.PI, (x + m.x0) / m.n * 360 - 180];
    }))).catch(() => null);                                // without it, the plain map still works

  async function init() {
    const outline = getOutline();
    try {
      await Promise.all([
        load('link', { rel: 'stylesheet', href: LEAFLET_CSS, integrity: LEAFLET_CSS_SRI }),
        load('script', { src: LEAFLET_JS, integrity: LEAFLET_JS_SRI }),
      ]);
    } catch {
      el.innerHTML = '<p class="fieldmap-fallback">The map could not be loaded. The field areas are named in each paper above.</p>';
      return;
    }

    const rings = await outline;
    el.innerHTML = '';
    const L = window.L;
    const map = L.map(el, { scrollWheelZoom: false, zoomSnap: 0.1, inertia: false, zoomControl: false });
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      maxZoom: 15,
      attribution: 'Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM · Style © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
    }).addTo(map);

    // Pakistan stays sharp; the land and sea around it fade out just past the outline.
    if (rings) {
      const world = [[-85, -360], [-85, 360], [85, 360], [85, -360]];
      const cover = { renderer: L.svg({ padding: 1 }), interactive: false, stroke: false, fillOpacity: 1, className: 'fieldmap-cover' };
      // Blur the cover, then keep only the outer half of the blur: nothing fades inside
      el.insertAdjacentHTML('beforeend', `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><filter id="fieldmap-fade" color-interpolation-filters="sRGB">
        <feGaussianBlur stdDeviation="${Math.min(44, Math.max(16, el.clientWidth * .055))}"/>
        <feComponentTransfer><feFuncA type="linear" slope="1.8" intercept="-.55"/></feComponentTransfer>
        <feComposite in2="SourceAlpha" operator="in"/></filter></svg>`);
      L.polygon([world, ...rings], cover).addTo(map);
      L.polygon(rings, { color: '#b5543a', weight: 2.5, fill: false, interactive: false, className: 'fieldmap-line' }).addTo(map);
    }

    // Urdu article titles are written once, in the Articles section of index.html.
    const urduTitle = (href) => {
      const file = new URLSearchParams(href.split('?')[1]).get('file');
      for (const a of document.querySelectorAll('.article-list a')) {
        if (new URL(a.href).searchParams.get('file') === file) return a.querySelector('.article-ur').textContent;
      }
      return file;
    };

    el.insertAdjacentHTML('beforeend', `<svg width="0" height="0" aria-hidden="true" style="position:absolute"><linearGradient id="fieldmap-both">
      <stop offset=".5" stop-color="#b5543a"/><stop offset=".5" stop-color="#d49a3a"/></linearGradient></svg>`);
    const pinColor = works => {
      const urdu = works.filter(w => w.urdu).length;
      return !urdu ? '#b5543a' : urdu === works.length ? '#d49a3a' : 'url(#fieldmap-both)';
    };

    const markers = PLACES.map(p => {
      const items = p.works.map(w => (w.urdu ? { ...w, label: urduTitle(w.href) } : w)).map(w =>
        `<li><a href="${w.href}"${w.urdu ? ' class="urdu-link" lang="ur" dir="rtl"' : ''}>${escapeHtml(w.label)}</a></li>`).join('');
      return L.circleMarker([p.lat, p.lng], {
        radius: 9,
        weight: 2,
        color: '#fff',
        fillColor: pinColor(p.works),
        fillOpacity: 0.95,
      })
        .bindTooltip(p.name)
        .bindPopup(`<strong>${escapeHtml(p.name)}</strong><ul>${items}</ul>`)
        .addTo(map);
    });

    // The starting position shows the whole country. Fully zoomed out, the map stays
    // there; once zoomed in it can be dragged, and springs back if it leaves the country.
    let home = null;
    const bounds = rings ? L.latLngBounds(rings.flat()) : L.featureGroup(markers).getBounds();
    const fit = () => {
      home = null; map.invalidateSize(); map.setMinZoom(0);
      map.fitBounds(bounds, { padding: rings ? Array(2).fill(Math.min(38, el.clientWidth * .05)) : [30, 30], animate: false });
      map.setMinZoom(map.getZoom());
      home = map.getCenter(); settle();
    };
    // After a drag, the middle of the view must still be on the country
    const stayInside = () => {
      if (!rings) return;
      const c = map.getCenter();
      const inside = rings.some(r => r.reduce((odd, [y, x], i) => {
        const [y2, x2] = r[(i || r.length) - 1];
        return (y > c.lat) !== (y2 > c.lat) && c.lng < (x2 - x) * (c.lat - y) / (y2 - y) + x ? !odd : odd;
      }, false));
      if (!inside) map.panTo(rings.flat().reduce((best, pt) => (c.distanceTo(pt) < c.distanceTo(best) ? pt : best)));
    };
    const settle = () => {
      if (!home) return;
      const out = map.getZoom() <= map.getMinZoom() + .01;
      map.dragging[out ? 'disable' : 'enable']();
      // A pop-up may nudge the map to fit; everything returns once it is closed
      if (out && !el.querySelector('.leaflet-popup') && map.latLngToContainerPoint(home).distanceTo(map.getSize().divideBy(2)) > 2) map.panTo(home);
    };
    map.on('zoomend moveend', settle).on('popupclose', () => setTimeout(settle, 300))
      .on('dragend', stayInside);
    fit();
    el.querySelector('.fieldmap-cover')?.setAttribute('filter', 'url(#fieldmap-fade)');   // drawn only once the map has a position
    let width = el.clientWidth;                            // refit when the page layout settles or changes
    new ResizeObserver(() => { if (el.clientWidth !== width) { width = el.clientWidth; fit(); } }).observe(el);

    // Scroll-wheel zoom only after the visitor clicks the map, so the page scrolls normally.
    map.once('click', () => map.scrollWheelZoom.enable());

    // Close the popup when following a link to a paper on this page.
    el.addEventListener('click', e => {
      if (e.target.closest('.leaflet-popup a[href^="#"]')) map.closePopup();
    });
  }

  if ('IntersectionObserver' in window) {
    const obs = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { obs.disconnect(); init(); }
    }, { rootMargin: '300px' });
    obs.observe(el);
  } else {
    init();
  }
})();
