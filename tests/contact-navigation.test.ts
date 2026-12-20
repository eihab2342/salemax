import test from 'node:test';
import assert from 'node:assert/strict';
import { navigateToContactForm } from '../src/lib/contact-navigation.ts';

test('repeated contact clicks scroll and focus without replacing router state or reloading', t => {
  const previous = ['window', 'document', 'requestAnimationFrame'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  t.after(() => previous.forEach(([key, descriptor]) => {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else Reflect.deleteProperty(globalThis, key);
  }));
  let focusCount = 0;
  let prevented = 0;
  const scrolls: unknown[] = [];
  const state = { router: 'preserved' };
  const location = { href: 'https://example.com/contact?lang=en#contact-form' };
  const updates: unknown[][] = [];
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    location, scrollY: 200,
    history: { state, replaceState: (...args: unknown[]) => updates.push(args) },
    scrollTo: (options: unknown) => scrolls.push(options),
  } });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    getElementById: () => ({ focus: (options: unknown) => { assert.deepEqual(options, { preventScroll: true }); focusCount++; }, getBoundingClientRect: () => ({ top: 600 }) }),
    querySelector: () => ({ getBoundingClientRect: () => ({ height: 92 }) }),
  } });
  Object.defineProperty(globalThis, 'requestAnimationFrame', { configurable: true, value: (callback: () => void) => callback() });
  const event = { button: 0, currentTarget: { href: location.href }, preventDefault: () => { prevented++; } } as unknown as Parameters<typeof navigateToContactForm>[0];
  navigateToContactForm(event);
  navigateToContactForm(event);
  assert.equal(prevented, 2);
  assert.equal(focusCount, 2);
  assert.deepEqual(scrolls, [{ top: 684, behavior: 'instant' }, { top: 684, behavior: 'instant' }]);
  assert.ok(updates.every(args => args[0] === state));
  for (const changes of [{ ctrlKey: true }, { defaultPrevented: true }, { currentTarget: { href: 'https://example.com/solutions#contact-form' } }, { currentTarget: { href: 'https://example.com/contact?lang=ar#contact-form' } }]) {
    navigateToContactForm({ ...event, ...changes } as Parameters<typeof navigateToContactForm>[0]);
  }
  assert.equal(prevented, 2);
});
