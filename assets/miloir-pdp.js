/* Keeps price, saving, photo, main button and sticky bar on the same pack. */
(() => {
  const root = document.querySelector('[data-mlr-pdp]');
  if (!root || root.dataset.ready) return;
  root.dataset.ready = 'true';

  const data = JSON.parse(root.querySelector('[data-mlr-variants]').textContent);
  const input = root.querySelector('[data-mlr-id]');
  const track = root.querySelector('[data-mlr-track]');
  const thumbs = [...root.querySelectorAll('[data-mlr-thumb]')];
  const slides = track ? [...track.children] : [];
  const status = root.querySelector('[data-mlr-status]');
  const bar = root.querySelector('[data-mlr-sticky]');
  const mainButton = root.querySelector('[data-mlr-main-button]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const each = (selector, run) => document.querySelectorAll(selector).forEach(run);
  input.disabled = false;

  const showSlide = (index) => {
    if (!slides[index]) return;
    track.scrollTo({ left: slides[index].offsetLeft, behavior: calm.matches ? 'auto' : 'smooth' });
  };

  thumbs.forEach((thumb, index) => thumb.addEventListener('click', () => showSlide(index)));
  if (track && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver(
      (entries) => entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const current = slides.indexOf(entry.target);
        thumbs.forEach((thumb, index) => thumb.setAttribute('aria-current', index === current ? 'true' : 'false'));
      }),
      { root: track, threshold: 0.6 },
    );
    slides.forEach((slide) => seen.observe(slide));
  }

  const select = (id) => {
    const variant = data.variants.find((item) => String(item.id) === String(id));
    if (!variant) return;
    input.value = variant.id;
    input.dispatchEvent(new Event('change', { bubbles: true }));

    each('[data-mlr-price]', (el) => { el.textContent = variant.price; });
    each('[data-mlr-compare]', (el) => { el.textContent = variant.compare; el.hidden = !variant.compare; });
    each('[data-mlr-compare-label]', (el) => { el.hidden = !variant.compare; });
    each('[data-mlr-saving]', (el) => { el.textContent = variant.saving; el.hidden = !variant.saving; });
    each('[data-mlr-pack-name]', (el) => { el.textContent = variant.title; });
    each('[data-mlr-buy]', (el) => { el.disabled = !variant.available; });
    each('[data-mlr-buy-label]', (el) => { el.textContent = variant.available ? data.add : data.soldOut; });
    each('[data-mlr-buy-price]', (el) => { el.hidden = !variant.available; });
    if (variant.image) each('[data-mlr-sticky-image]', (el) => { el.removeAttribute('srcset'); el.src = variant.image; });
    showSlide(slides.findIndex((slide) => slide.dataset.media === String(variant.media)));

    const url = new URL(window.location.href);
    url.searchParams.set('variant', variant.id);
    window.history.replaceState(window.history.state, '', url);

    if (status) {
      status.textContent = '';
      requestAnimationFrame(() => { status.textContent = `${variant.title}, ${variant.price}`; });
    }
  };

  root.addEventListener('change', (event) => {
    if (event.target.matches('[data-mlr-pack]')) select(event.target.value);
  });

  // Browsers can restore an older choice after going back.
  const syncRestored = () => {
    const checked = root.querySelector('[data-mlr-pack]:checked');
    if (checked && checked.value !== input.value) select(checked.value);
  };
  syncRestored();
  window.addEventListener('pageshow', syncRestored);

  if (bar && mainButton && 'IntersectionObserver' in window) {
    const footer = document.querySelector('.wt-footer');
    let buttonPassed = false;
    let footerVisible = false;
    const refresh = () => {
      const visible = buttonPassed && !footerVisible;
      bar.classList.toggle('is-visible', visible);
      bar.inert = !visible;
    };
    new IntersectionObserver(([entry]) => {
      buttonPassed = !entry.isIntersecting && entry.boundingClientRect.bottom < 1; // true only once it has scrolled off the top
      refresh();
    }, { rootMargin: '0px 0px 100000px 0px' }).observe(mainButton);
    if (footer) {
      new IntersectionObserver(([entry]) => { footerVisible = entry.isIntersecting; refresh(); }).observe(footer);
    }
  }

  document.addEventListener('play', (event) => {
    if (!event.target.matches('.mlr-videos__item video')) return;
    each('.mlr-videos__item video', (video) => { if (video !== event.target) video.pause(); });
  }, true);
})();
