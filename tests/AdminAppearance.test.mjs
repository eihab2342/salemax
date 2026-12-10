import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

test('dashboard appearance saves only personal preferences and validates colors', () => {
    const saved = new Map(), styles = new Map();
    const root = { dataset: {}, classList: { toggle() {} }, style: { setProperty: (key, value) => styles.set(key, value) } };
    const window = { addEventListener() {} };
    const document = { documentElement: root, querySelectorAll: () => [], addEventListener() {} };
    const localStorage = { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key) };
    vm.runInNewContext(readFileSync(new URL('../public/admin-theme.js', import.meta.url), 'utf8'), { window, document, localStorage, matchMedia: () => ({ matches: false, addEventListener() {} }) });
    window.adminAppearance.setMode('dark');
    assert.equal(root.dataset.theme, 'dark');
    window.adminAppearance.setAccent('#2563eb');
    assert.equal(styles.get('--admin-accent'), '#2563eb');
    window.adminAppearance.setAccent('url(unsafe)');
    assert.equal(styles.get('--admin-accent'), '#2563eb');
    window.adminAppearance.setMode('system');
    assert.equal(root.dataset.theme, 'light');
    assert.equal(saved.has('salemax.admin.theme'), false);
    assert.deepEqual([...saved.keys()], ['salemax.admin.accent']);
});
