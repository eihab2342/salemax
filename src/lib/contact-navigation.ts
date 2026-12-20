import type { MouseEvent } from 'react';

export function navigateToContactForm(event: MouseEvent<HTMLAnchorElement>) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.currentTarget.target === '_blank') return;
  const target = new URL(event.currentTarget.href);
  const current = new URL(window.location.href);
  if (target.origin !== current.origin || target.pathname !== current.pathname || target.search !== current.search || target.hash !== '#contact-form') return;
  const form = document.getElementById('contact-form');
  if (!form) return;
  event.preventDefault();
  // Keep the router state and avoid a navigation/refetch of the current page.
  window.history.replaceState(window.history.state, '', target.href);
  requestAnimationFrame(() => {
    form.focus({ preventScroll: true });
    const header = document.querySelector('.site-header');
    const top = window.scrollY + form.getBoundingClientRect().top - (header?.getBoundingClientRect().height || 0) - 24;
    window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
  });
}
