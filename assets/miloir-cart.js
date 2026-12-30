/* Sends Miloir add-to-cart forms through the theme's existing cart drawer.
   Without JavaScript the same forms post to /cart/add as normal. */
(() => {
  if (window.miloirCartReady) return;
  window.miloirCartReady = true;

  document.addEventListener('submit', async (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.matches('[data-mlr-cart-form]')) return;

    const cart = document.querySelector('cart-drawer');
    const canUseDrawer =
      cart && cart.dataset.cartType === 'drawer' && typeof cart.renderContents === 'function';
    if (!canUseDrawer) return;

    event.preventDefault();
    if (form.getAttribute('aria-busy') === 'true') return;

    const button = event.submitter || form.querySelector('[type="submit"]');
    const message = form.querySelector('[data-mlr-error]');
    const data = new FormData(form);
    if (button && button.name) data.set(button.name, button.value);
    data.append('sections', cart.getSectionsToRender().map((section) => section.id));
    data.append('sections_url', window.location.pathname);

    form.setAttribute('aria-busy', 'true');
    if (button) button.setAttribute('aria-disabled', 'true');
    if (message) message.textContent = '';

    try {
      const response = await fetch(window.routes.cart_add_url, {
        method: 'POST',
        headers: { Accept: 'application/javascript', 'X-Requested-With': 'XMLHttpRequest' },
        body: data,
      });
      const result = await response.json();

      if (!response.ok || result.status) {
        if (message) message.textContent = result.description || result.message || window.cartStrings.error;
        return;
      }

      if (typeof publish === 'function') {
        publish(PUB_SUB_EVENTS.cartUpdate, {
          source: 'miloir-cart',
          productVariantId: data.get('id'),
          cartData: result,
        });
      }

      cart.classList.remove('is-empty');
      if (button) button.removeAttribute('aria-disabled');
      const packs = button ? button.closest('details') : null;
      if (packs) packs.open = false;
      cart.openerEl = packs ? packs.querySelector('summary') : button;
      cart.renderContents(result, !document.body.classList.contains('page-overlay-cart-on'));
    } catch (error) {
      if (message) message.textContent = window.cartStrings.error;
    } finally {
      form.removeAttribute('aria-busy');
      if (button) button.removeAttribute('aria-disabled');
    }
  });

  const openPacks = () => document.querySelectorAll('.mlr-card__packs[open]');

  document.addEventListener('click', (event) => {
    openPacks().forEach((packs) => {
      if (!packs.contains(event.target)) packs.open = false;
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    openPacks().forEach((packs) => {
      const hadFocus = packs.contains(document.activeElement);
      packs.open = false;
      if (hadFocus) packs.querySelector('summary').focus();
    });
  });
})();
