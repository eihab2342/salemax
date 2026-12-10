'use strict';

window.motionScreen = async function (locale = 'ar') {
    window.motionCleanup?.();
    const data = await api('/settings/' + locale);
    if (currentScreen !== 'motion') return;
    const defaults = { enabled: true, reveal: 'rise', duration: '700', intensity: 'normal', stagger: true, hover: true, magnetic: true, sheen: true, glow: true, parallax: true, floating: true, micro: true, counters: true, marquee: true, progress: true, mobile: true };
    const value = Object.fromEntries(Object.entries(defaults).map(([key, fallback]) => [key, data.motion?.[key] ?? fallback]));
    const inspector = el('div', { class: 'motion-options' });
    const preview = el('div', { class: 'motion-preview' }, el('p', { class: 'muted' }, adminT('جاري تحميل معاينة الموقع…')));
    let frame = null, origin = '', ready = false, disposed = false;
    const send = (replay = false) => { if (ready) frame.contentWindow?.postMessage({ type: 'salemax:motion', value, replay }, origin); };
    const receive = event => { if (frame && event.source === frame.contentWindow && event.origin === origin && event.data?.type === 'salemax:ready') { ready = true; send(); } };
    window.addEventListener('message', receive);
    window.motionCleanup = () => { disposed = true; window.removeEventListener('message', receive); window.motionCleanup = null; };
    const labels = { rise: adminT('ظهور من أسفل'), fade: adminT('تلاشي ناعم'), slide: adminT('دخول جانبي'), zoom: adminT('تكبير خفيف'), none: adminT('بدون حركة'), subtle: adminT('هادئة'), normal: adminT('متوازنة'), expressive: adminT('قوية') };
    const render = () => {
        inspector.replaceChildren(...Object.entries(schema.settings.motion.fields).map(([key, definition]) => definition.type === 'boolean'
            ? field(definition.label, value[key], next => { value[key] = next; send(); }, 'checkbox')
            : selectField(definition.label, value[key], definition.options.map(option => [option, labels[option] || Number(option) / 1000 + 's']), next => { value[key] = next; send(); })));
    };
    render();
    const preset = (label, overrides) => action(label, () => { Object.assign(value, defaults, overrides); dirty = true; render(); send(true); }, '', !editable);
    app.replaceChildren(heading(adminT('الحركة والتأثيرات'), adminT('تحكم في كل تأثير وشاهد النتيجة على الموقع الحقيقي قبل الحفظ.')),
        el('div', { class: 'motion-toolbar' }, selectField(adminT('لغة إعدادات الموقع'), locale, schema.locales, async next => { if (!(await modified())) return false; dirty = false; window.motionScreen(next).catch(error => toast(error.message, true)); }, false),
            preset(adminT('هادئة'), { intensity: 'subtle', duration: '1000', hover: false, magnetic: false, parallax: false }), preset(adminT('وكالة إبداعية'), { intensity: 'expressive', duration: '1000' }), preset(adminT('بدون حركة'), { enabled: false }),
            action(adminT('إعادة تشغيل المعاينة'), () => send(true)),
            action(adminT('حفظ وتطبيق الحركة'), async () => { await api(`/settings/${locale}/motion`, 'PUT', { value }); dirty = false; toast(adminT('تم تطبيق إعدادات الحركة على الموقع.')); }, 'primary', !editable)),
        el('p', { class: 'studio-hint' }, adminT('المعاينة لا تحفظ التعديلات. الإعدادات العامة تطبق بعد الحفظ. يمكنك تخصيص حركة كل قسم من تبويب المظهر داخل محرر الصفحة.')),
        el('div', { class: 'motion-layout' }, card(inspector), preview));
    try {
        const pages = await api('/pages?locale=' + locale);
        const page = pages.find(item => item.slug === 'home') || pages[0];
        if (!page) { preview.replaceChildren(el('p', { class: 'muted' }, adminT('أنشئ صفحة بهذه اللغة لعرض المعاينة.'))); return; }
        const link = await api(`/pages/${page.id}/preview-link`);
        if (disposed) return;
        origin = new URL(link.url).origin;
        frame = el('iframe', { src: link.url, title: adminT('معاينة الصفحة كاملة'), referrerpolicy: 'no-referrer' }); preview.replaceChildren(frame);
    } catch (error) { if (!disposed) preview.replaceChildren(el('p', { class: 'error' }, error.message)); }
};
