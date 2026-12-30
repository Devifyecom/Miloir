/* Each Miloir featured product keeps its own price, photo and buttons on the chosen pack. */
(() => {
  if (window.miloirFeaturedReady) return;
  window.miloirFeaturedReady = true;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  const start = (root) => {
    if (root.dataset.ready) return;
    root.dataset.ready = 'true';
    const data = JSON.parse(root.querySelector('[data-mlf-variants]').textContent);
    const input = root.querySelector('[data-mlf-id]');
    const track = root.querySelector('[data-mlr-track]');
    const thumbs = [...root.querySelectorAll('[data-mlr-thumb]')];
    const slides = track ? [...track.children] : [];
    const status = root.querySelector('[data-mlf-status]');
    const bar = root.querySelector('[data-mlf-sticky]');
    const mainButton = root.querySelector('[data-mlf-main]');
    const each = (selector, run) => root.querySelectorAll(selector).forEach(run);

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
      if (input) {
        input.value = variant.id;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      each('[data-mlf-price]', (el) => { el.textContent = variant.price; });
      each('[data-mlf-compare]', (el) => { el.textContent = variant.compare; el.hidden = !variant.compare; });
      each('[data-mlf-compare-label]', (el) => { el.hidden = !variant.compare; });
      each('[data-mlf-saving]', (el) => { el.textContent = variant.saving; el.hidden = !variant.saving; });
      each('[data-mlf-pack-name]', (el) => { el.textContent = variant.title; });
      each('[data-mlf-buy]', (el) => { el.disabled = !variant.available; });
      each('[data-mlf-buy-label]', (el) => { el.textContent = variant.available ? data.add : data.soldOut; });
      each('[data-mlf-buy-price]', (el) => { el.hidden = !variant.available; });
      if (variant.image) each('[data-mlf-sticky-image]', (el) => { el.src = variant.image; });
      showSlide(slides.findIndex((slide) => slide.dataset.media === String(variant.media)));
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
      if (checked && input && checked.value !== input.value) select(checked.value);
    };
    syncRestored();
    window.addEventListener('pageshow', syncRestored);

    root.addEventListener('play', (event) => {
      each('.mlr-videos__item video', (video) => { if (video !== event.target) video.pause(); });
    }, true);

    if (bar && mainButton && 'IntersectionObserver' in window) {
      const footer = document.querySelector('.wt-footer');
      let passed = false;
      let footerVisible = false;
      const refresh = () => {
        const visible = passed && !footerVisible;
        bar.classList.toggle('is-visible', visible);
        bar.inert = !visible;
      };
      new IntersectionObserver(([entry]) => {
        passed = !entry.isIntersecting && entry.boundingClientRect.bottom < 1;
        refresh();
      }, { rootMargin: '0px 0px 100000px 0px' }).observe(mainButton);
      if (footer) new IntersectionObserver(([entry]) => { footerVisible = entry.isIntersecting; refresh(); }).observe(footer);
    }
  };

  const startAll = (scope) => scope.querySelectorAll('[data-mlf]').forEach(start);
  startAll(document);
  document.addEventListener('shopify:section:load', (event) => startAll(event.target));
})();
