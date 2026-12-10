import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const messages = JSON.parse(readFileSync(new URL('../lang/en.json', import.meta.url), 'utf8'));
const script = readFileSync(new URL('../public/admin-i18n.js', import.meta.url), 'utf8');
function runtime(lang) {
    const window = { adminMessages: messages };
    vm.runInNewContext(script, { window, document: { documentElement: { lang }, addEventListener() {} } });
    return window;
}
test('English UI translation preserves interpolated Arabic content', () => {
    const { adminT } = runtime('en');
    assert.equal(adminT('الصفحات'), 'Pages');
    assert.equal(adminT(['آخر ', ' يومًا'], 30), 'Last 30 days');
    assert.equal(adminT(['', ': ', ' مشاهدة'], 'اسم مخصص', 7), 'اسم مخصص: 7 views');
    assert.equal(adminT('Unlisted user content'), 'Unlisted user content');
});
test('Arabic uses original UI text and localized number formatting', () => {
    const ar = runtime('ar');
    assert.equal(ar.adminT('الصفحات'), 'الصفحات');
    assert.equal(ar.adminT(['آخر ', ' يومًا'], 7), 'آخر 7 يومًا');
    assert.equal(ar.adminLocale(), 'ar-EG');
    assert.equal(runtime('en').adminLocale(), 'en-GB');
});
