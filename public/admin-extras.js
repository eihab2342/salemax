'use strict';

(() => {
    let searchRequest = 0;
    async function quickSearch() {
        if (document.querySelector('#modal').open) return;
        const request = ++searchRequest;
        const results = el('div', { class: 'quick-results', 'aria-live': 'polite' }, el('p', { class: 'muted' }, adminT('جاري تحميل الصفحات…')));
        const input = el('input', { type: 'search', placeholder: adminT('اكتب اسم الصفحة أو رابطها…'), 'aria-label': adminT('ابحث باسم الصفحة أو رابطها'), autocomplete: 'off' });
        dialog(adminT('الوصول السريع للصفحات'), el('div', { class: 'quick-search' }, input, results));
        input.focus();
        try {
            const pages = await api('/pages');
            if (request !== searchRequest) return;
            const render = () => {
                const query = input.value.trim().toLocaleLowerCase();
                const matches = pages.filter(page => `${page.title} ${page.slug} ${page.locale}`.toLocaleLowerCase().includes(query));
                results.replaceChildren(...(matches.length ? matches.map(page => {
                    const button = action('', async () => { if (!(await closeDialog())) return; return openPage(page.id); }, 'quick-result');
                    button.append(el('strong', {}, page.title), el('small', { dir: 'ltr' }, `${page.locale.toUpperCase()} /${page.slug === 'home' ? '' : page.slug}`));
                    return button;
                }) : [el('p', { class: 'empty' }, adminT('لا توجد صفحات تطابق البحث.'))]));
            };
            input.addEventListener('input', render); render();
            input.addEventListener('keydown', event => {
                if (event.key === 'ArrowDown') { event.preventDefault(); results.querySelector('button')?.focus(); }
                if (event.key === 'Enter') { event.preventDefault(); results.querySelector('button')?.click(); }
            });
        } catch (error) { results.replaceChildren(el('p', { class: 'error' }, error.message)); }
    }
    document.querySelector('#quick-search')?.addEventListener('click', quickSearch);
    document.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); quickSearch(); }
    });
})();

window.healthScreen = async function () {
    const data = await api('/content-health');
    if (currentScreen !== 'health') return;
    const affected = data.filter(page => page.issues.length);
    const issueCount = data.reduce((sum, page) => sum + page.issues.length, 0);
    const list = el('div', { class: 'health-pages' });
    const query = el('input', { type: 'search', placeholder: adminT('ابحث في نتائج الفحص…'), 'aria-label': adminT('البحث في جاهزية المحتوى') });
    const toggle = el('input', { type: 'checkbox', checked: true });
    const render = () => {
        const text = query.value.trim().toLocaleLowerCase();
        const entries = (toggle.checked ? affected : data).filter(page => `${page.title} ${page.slug}`.toLocaleLowerCase().includes(text));
        list.replaceChildren(...(entries.length ? entries.map(page => card(
            el('div', { class: 'health-page-heading' }, el('div', {}, el('h2', {}, page.title), el('small', { dir: 'ltr' }, `${page.locale.toUpperCase()} /${page.slug}`)),
                action(editable ? adminT('راجع الصفحة ←') : adminT('افتح الصفحة ←'), () => openPage(page.id))),
            page.issues.length ? el('ul', { class: 'health-issues' }, page.issues.map(issue => el('li', {}, el('span', { 'aria-hidden': 'true' }, '○'), issue.label))) : el('p', { class: 'health-ok' }, adminT('✓ اجتازت الفحوصات الحالية'))
        )) : [card(el('p', { class: 'empty' }, adminT('لا توجد ملاحظات تطابق هذا الفلتر.')))]));
    };
    query.addEventListener('input', render); toggle.addEventListener('change', render); render();
    app.replaceChildren(heading(adminT('جاهزية المحتوى'), adminT('فحص عملي للمسودات الحالية قبل النشر. الملاحظات لا تعدّل المحتوى تلقائيًا.'), [action(adminT('إعادة الفحص ↻'), () => window.healthScreen())]),
        el('div', { class: 'health-summary' },
            card(el('span', {}, adminT('صفحات تم فحصها')), el('strong', {}, data.length)),
            card(el('span', {}, adminT('صفحات تحتاج مراجعة')), el('strong', {}, affected.length)),
            card(el('span', {}, adminT('ملاحظات قابلة للتحسين')), el('strong', {}, issueCount))),
        el('div', { class: 'health-toolbar' }, query, el('label', { class: 'check' }, toggle, adminT('الصفحات التي بها ملاحظات فقط'))), list,
        el('p', { class: 'studio-hint' }, adminT('الفحص يشمل عنوان ووصف SEO والأقسام الظاهرة والعناصر الفارغة والنماذج المعطلة. اجتياز الفحص لا يضمن ترتيبًا معينًا في محركات البحث.')));
};
