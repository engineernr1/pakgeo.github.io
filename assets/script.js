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
