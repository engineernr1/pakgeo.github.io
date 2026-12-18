// Site behaviour: mobile menu, sticky-header state, active nav link,
// reveal-on-scroll, and the image viewer for the gallery.
document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', () => {
  // ----- Footer year -----
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ----- Mobile menu -----
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('.main-nav');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    toggle.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
        setMenu(false);
      }
    });
    window.matchMedia('(min-width: 821px)').addEventListener('change', (e) => {
      if (e.matches) setMenu(false);
    });
  }

  // ----- Header shadow once the page scrolls -----
  const header = document.querySelector('.site-header');
  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // ----- Reveal on scroll + active nav link -----
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

    const links = new Map();
    document.querySelectorAll('.main-nav a[href^="#"]').forEach(a => {
      const id = a.getAttribute('href').slice(1);
      if (!links.has(id)) links.set(id, a);
    });
    const sectionObs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const link = links.get(entry.target.id);
        if (link && entry.isIntersecting) {
          links.forEach(l => l.classList.remove('is-active'));
          link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) sectionObs.observe(section);
    });
  } else {
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
  }

  // ----- Links to items inside collapsed lists -----
  // Older papers sit in closed <details>. When a link (for example a map pin) or the
  // address bar points at one of them, open its list first so the item can be seen.
  const revealTarget = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    if (!el) return;
    let opened = false;
    for (let d = el.closest('details'); d; d = d.parentElement?.closest('details')) {
      if (!d.open) { d.open = true; opened = true; }
    }
    if (opened) requestAnimationFrame(() => el.scrollIntoView({ block: 'center' }));
  };
  window.addEventListener('hashchange', revealTarget);
  revealTarget();

  // ----- Video lectures -----
  // Shows a thumbnail until someone presses play, then swaps in the YouTube player
  // (privacy-enhanced youtube-nocookie.com). Choosing a lecture from the list plays it.
  const player = document.getElementById('video-player');
  if (player) {
    const caption = document.getElementById('video-caption');
    const items = document.querySelectorAll('.video-item');

    const embed = (id) => {
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      frame.title = caption.textContent;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      player.querySelector('.video-facade, iframe')?.replaceWith(frame);
    };

    player.addEventListener('click', (e) => {
      if (e.target.closest('.video-facade')) embed(player.dataset.video);
    });

    items.forEach(btn => btn.addEventListener('click', () => {
      items.forEach(b => b.removeAttribute('aria-current'));
      btn.setAttribute('aria-current', 'true');
      player.dataset.video = btn.dataset.video;
      caption.textContent = btn.dataset.title;
      embed(btn.dataset.video);
      if (window.innerWidth < 900) player.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
  }

  // ----- Image viewer -----
  const modal = document.getElementById('modal');
  const modalImg = document.getElementById('modal-img');
  const modalCaption = document.getElementById('modal-caption');
  const modalClose = modal?.querySelector('.modal-close');
  let lastFocus = null;

  function openModal(src, title, alt) {
    lastFocus = document.activeElement;
    modalImg.src = src;
    modalImg.alt = alt || title || '';
    modalCaption.textContent = title || '';
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modalClose?.focus();
  }
  function closeModal() {
    if (!modal || modal.getAttribute('aria-hidden') === 'true') return;
    modal.setAttribute('aria-hidden', 'true');
    modalImg.src = '';
    modalCaption.textContent = '';
    document.body.style.overflow = '';
    lastFocus?.focus();
  }

  document.querySelectorAll('.thumb').forEach(btn => {
    btn.addEventListener('click', () => {
      const full = btn.dataset.full;
      if (full) openModal(full, btn.dataset.title || '', btn.querySelector('img')?.alt || '');
    });
  });
  modalClose?.addEventListener('click', closeModal);
  modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    closeModal();
    if (nav?.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });
});
