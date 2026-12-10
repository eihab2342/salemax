'use strict';

window.navigationScreen = async function (locale = 'ar', key = 'navigation') {
    window.motionCleanup?.();
    const keys = ['navigation', 'footer', 'utilities', 'contact', 'social'];
    if (!keys.includes(key)) key = 'navigation';
    const data = await api('/settings/' + locale);
    if (currentScreen !== 'navigation') return;
    const value = structuredClone(Array.isArray(data[key]) ? {} : data[key] || {});
    const preview = el('div', { class: 'motion-preview' }, el('p', { class: 'muted' }, adminT('جاري تحميل معاينة الموقع…')));
    let frame, origin = '', ready = false, disposed = false;
    const send = () => { if (ready) frame.contentWindow?.postMessage({ type: 'salemax:chrome', key, value }, origin); };
    const receive = event => { if (frame && event.source === frame.contentWindow && event.origin === origin && event.data?.type === 'salemax:ready') { ready = true; send(); } };
    window.addEventListener('message', receive);
    window.motionCleanup = () => { disposed = true; window.removeEventListener('message', receive); window.motionCleanup = null; };
    const navigate = async (nextLocale, nextKey) => { if (!(await modified())) return false; dirty = false; window.navigationScreen(nextLocale, nextKey).catch(error => toast(error.message, true)); };
    const tabs = el('div', { class: 'navigation-tabs', role: 'navigation', 'aria-label': adminT('الهيدر والفوتر والتواصل') }, keys.map(next => {
        const button = action(schema.settings[next].label, () => navigate(locale, next));
        button.setAttribute('aria-current', next === key ? 'page' : 'false'); return button;
    }));
    const hint = key === 'navigation' ? 'القائمة البسيطة تعرض روابط مباشرة. إضافة تبويبات تحولها إلى قائمة كبيرة. الكارت الجانبي اختياري.' : key === 'utilities' ? 'أضف الروابط والأرقام الفعلية في بيانات التواصل أولاً، ثم فعّل الأزرار المطلوبة هنا.' : 'عدّل المحتوى والترتيب والإظهار. المعاينة لا تنشر التعديلات؛ الحفظ يطبقها على الموقع.';
    app.replaceChildren(heading(adminT('الهيدر والفوتر والتواصل'), adminT('روابط الموقع وأزراره في مساحة واحدة، مع معاينة قبل الحفظ.')),
        el('div', { class: 'motion-toolbar' }, selectField(adminT('لغة إعدادات الموقع'), locale, schema.locales, next => navigate(next, key), false), action(adminT('حفظ وتطبيق'), async () => { await api(`/settings/${locale}/${key}`, 'PUT', { value }); dirty = false; toast(adminT('تم حفظ الإعدادات.')); }, 'primary', !editable)),
        tabs, el('p', { class: 'studio-hint' }, adminT(hint)),
        el('div', { class: 'navigation-layout' }, card(fieldsEditor(schema.settings[key].fields, value, send)), preview));
    try {
        const pages = await api('/pages?locale=' + locale);
        const page = pages.find(item => item.slug === 'home') || pages[0];
        if (!page) { preview.replaceChildren(el('p', {}, adminT('أنشئ صفحة بهذه اللغة لعرض المعاينة.'))); return; }
        const link = await api(`/pages/${page.id}/preview-link`);
        if (disposed) return;
        origin = new URL(link.url).origin;
        frame = el('iframe', { src: link.url, title: adminT('معاينة الصفحة كاملة'), referrerpolicy: 'no-referrer' }); preview.replaceChildren(frame);
    } catch (error) { if (!disposed) preview.replaceChildren(el('p', { class: 'error' }, error.message)); }
};
