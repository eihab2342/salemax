/* Same-origin session authentication. No credentials or marketing content in browser storage. */
'use strict';
const app = document.querySelector('#app');
const editable = document.body.dataset.role !== 'viewer';
let schema, dirty = false, currentPage = null, currentScreen = 'overview', toastTimer;
let modalDirtyBaseline = false, modalModified = false;

function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
        if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
        else if (key === 'class') node.className = value;
        else if (key === 'checked' || key === 'disabled') node[key] = Boolean(value);
        else node.setAttribute(key, value);
    }
    for (const child of children.flat(Infinity)) {
        if (child !== null && child !== undefined) node.append(child instanceof Node ? child : document.createTextNode(String(child)));
    }
    return node;
}
function toast(message, error = false) {
    if (window.$wireui?.notify) {
        window.$wireui.notify({ title: error ? adminT('تعذر تنفيذ الطلب') : adminT('تم بنجاح'), description: message, icon: error ? 'error' : 'success' });
        return;
    }
    const node = document.querySelector('#toast');
    node.textContent = message; node.className = error ? 'error-toast' : ''; node.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { node.hidden = true; }, error ? 12000 : 4500);
}
async function api(path, method = 'GET', body) {
    const headers = { Accept: 'application/json', 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content };
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const mutation = method !== 'GET';
    if (mutation) { app.inert = true; document.querySelector('#modal-content').inert = true; document.querySelector('.sidebar').inert = true; }
    let response;
    try { response = await fetch('/admin/api' + path, { method, credentials: 'same-origin', headers, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined }); }
    finally { if (mutation) { app.inert = false; document.querySelector('#modal-content').inert = false; document.querySelector('.sidebar').inert = false; } }
    if (response.status === 401 || response.status === 419) { location.href = '/admin/login'; throw new Error(adminT('انتهت جلسة الدخول.')); }
    const payload = response.status === 204 ? {} : await response.json();
    if (!response.ok) {
        const error = new Error(payload.errors ? Object.values(payload.errors).flat().join('\n') : payload.message || adminT('تعذر تنفيذ الطلب.'));
        error.fields = payload.errors || {};
        throw error;
    }
    return payload.data;
}
function action(label, fn, cls = '', disabled = false) {
    const template = document.querySelector('#wireui-action');
    const button = template ? template.content.firstElementChild.cloneNode(true) : el('button');
    button.type = 'button';
    button.dataset.cmsAction = '';
    button.classList.add(...cls.split(/\s+/).filter(Boolean));
    button.disabled = disabled;
    const caption = button.querySelector('[data-action-label]');
    if (caption) caption.textContent = label; else button.textContent = label;
    button.addEventListener('click', async event => {
        const button = event.currentTarget; button.disabled = true;
        try { await fn(); } catch (error) { toast(error.message, true); }
        finally { button.disabled = disabled; }
    });
    return button;
}
function field(label, value, change, type = 'text', attrs = {}) {
    const tag = type === 'textarea' ? 'textarea' : 'input';
    const template = ['checkbox', 'color', 'file'].includes(type) ? null : document.querySelector('#wireui-' + tag);
    const input = template ? template.content.querySelector(tag).cloneNode(true) : el(tag);
    input.setAttribute('dir', 'auto');
    if (tag === 'input') input.type = type;
    for (const [key, attribute] of Object.entries(attrs)) input.setAttribute(key, attribute);
    if (type === 'checkbox') input.checked = Boolean(value); else input.value = value ?? '';
    input.disabled = !editable;
    input.addEventListener('input', () => { change(type === 'checkbox' ? input.checked : input.value); dirty = true; });
    return el('label', { class: type === 'checkbox' ? 'check' : '' }, label, input);
}
function selectField(label, value, options, change, trackDirty = true) {
    let previous = value ?? (typeof options[0] === 'string' ? options[0] : options[0]?.[0]) ?? '';
    const template = document.querySelector('#wireui-select');
    const select = template ? template.content.querySelector('select').cloneNode(true) : el('select');
    select.addEventListener('change', async event => {
        const next = event.target.value, wasDisabled = select.disabled;
        select.disabled = true;
        try {
            if (await change(next) === false) { select.value = previous; return; }
            previous = next; if (trackDirty) dirty = true;
        } catch (error) { select.value = previous; toast(error.message, true); }
        finally { select.disabled = wasDisabled; }
    });
    select.disabled = !editable && trackDirty;
    select.replaceChildren(...options.map(option => {
        const entry = typeof option === 'string' ? [option, option] : option;
        return el('option', { value: entry[0] }, entry[1]);
    }));
    select.value = previous;
    return el('label', {}, label, select);
}
function heading(title, description, actions = []) { return el('div', { class: 'page-heading' }, el('div', {}, el('h1', {}, title), el('p', {}, description)), el('div', { class: 'actions' }, actions)); }
function card(...children) { return el('section', { class: 'card' }, children); }
function table(headers, rows) { return el('div', { class: 'table-wrap' }, el('table', {}, el('thead', {}, el('tr', {}, headers.map(v => el('th', {}, v)))), el('tbody', {}, rows.map(row => el('tr', {}, row.map(v => el('td', {}, v))))))); }
function dialog(title, content) {
    modalDirtyBaseline = dirty; modalModified = false;
    content.addEventListener('input', event => { if (!event.target.matches('[type=search]')) modalModified = true; });
    content.addEventListener('change', event => { if (!event.target.matches('[type=search]')) modalModified = true; });
    document.querySelector('#modal-title').textContent = title;
    document.querySelector('#modal-content').replaceChildren(content);
    document.querySelector('#modal').showModal();
}
async function closeDialog() {
    if (modalModified && !(await confirmAction(adminT('إغلاق النافذة وترك التعديلات غير المحفوظة فيها؟'), { title: adminT('تعديلات غير محفوظة'), confirmLabel: adminT('إغلاق بدون حفظ'), cancelLabel: adminT('الرجوع للتعديل') }))) return false;
    dirty = modalDirtyBaseline; document.querySelector('#modal').close(); return true;
}
document.querySelector('#modal-close').onclick = closeDialog;
document.querySelector('#modal').addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
async function modified() { return !dirty || await confirmAction(adminT('فيه تعديلات غير محفوظة. تخرج من غير حفظ؟'), { title: adminT('تعديلاتك لسه مش محفوظة'), confirmLabel: adminT('مغادرة بدون حفظ'), cancelLabel: adminT('الرجوع للتعديل') }); }
window.clearPendingChanges = () => { dirty = false; modalModified = false; };
window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

function defaultData(fields) {
    return Object.fromEntries(Object.entries(fields).map(([key, definition]) => [key,
        definition.default ?? (definition.type === 'list' ? [] : definition.type === 'boolean' ? false : definition.type === 'select' ? definition.options[0] : '')]));
}
function fieldsEditor(fields, data, onChange = () => {}) {
    const wrap = el('div', { class: 'fields-grid' });
    for (const [key, definition] of Object.entries(fields)) {
        const set = value => { data[key] = value; onChange(); };
        if (definition.type === 'list') {
            const list = Array.isArray(data[key]) ? data[key] : [];
            const listWrap = el('div', { class: 'repeat-list' });
            let openIndex = -1;
            const render = () => {
                listWrap.replaceChildren(el('h3', {}, definition.label, el('span', { class: 'count' }, list.length)));
                list.forEach((item, index) => {
                    const caption = () => item.title || item.name || item.question || item.label || item.text || adminT('عنصر ') + (index + 1);
                    const title = el('strong', { class: 'repeat-caption' }, caption());
                    const controls = el('div', { class: 'actions repeat-controls' },
                        action('↑', () => { [list[index - 1], list[index]] = [list[index], list[index - 1]]; set(list); dirty = true; render(); }, 'small', !editable || index === 0),
                        action('↓', () => { [list[index + 1], list[index]] = [list[index], list[index + 1]]; set(list); dirty = true; render(); }, 'small', !editable || index === list.length - 1),
                        action(adminT('نسخ'), () => { list.splice(index + 1, 0, structuredClone(item)); openIndex = index + 1; set(list); dirty = true; render(); }, 'small', !editable),
                        action('×', async () => { if (await confirmAction(adminT('حذف العنصر؟'))) { list.splice(index, 1); set(list); dirty = true; render(); } }, 'danger small', !editable));
                    controls.addEventListener('click', event => event.preventDefault());
                    const record = el('details', { class: 'repeat-item' }, el('summary', { class: 'repeat-summary' },
                        el('span', { class: 'badge' }, String(index + 1)), title, el('span', { class: 'repeat-chevron' }, '⌄')),
                        el('div', { class: 'repeat-content' }, controls, fieldsEditor(definition.fields, item, () => { set(list); title.textContent = caption(); })));
                    record.open = openIndex === index;
                    listWrap.append(record);
                });
                listWrap.append(action(adminT('+ إضافة عنصر'), () => { list.push(defaultData(definition.fields)); openIndex = list.length - 1; set(list); dirty = true; render(); }, 'small', !editable));
            };
            render(); wrap.append(listWrap);
        } else if (definition.type === 'select') {
            wrap.append(selectField(definition.label, data[key], definition.options, set));
        } else if (definition.type === 'page') {
            const pages = window.projectLinkPages || [];
            const options = [['', adminT('اختر صفحة المشروع')], ...pages.map(page => ['/' + page.slug, page.title])];
            if (data[key] && !options.some(([value]) => value === data[key])) options.push([data[key], data[key]]);
            const group = el('div', {}, selectField(definition.label, data[key] || '', options, set),
                el('small', {}, adminT('أنشئ صفحة بقالب تفاصيل مشروع ورابط يبدأ بـ project- ثم اخترها هنا.')));
            group.append(action(adminT('تعديل صفحة المشروع'), () => {
                const page = pages.find(page => '/' + page.slug === data[key]);
                if (page) window.openPage(page.id);
            }, 'small', !editable));
            wrap.append(group);
        } else if (definition.type === 'image') {
            wrap.append(window.imageField(definition.label, data[key], set));
        } else {
            const input = field(definition.label, data[key] ?? definition.default, set, definition.type === 'boolean' ? 'checkbox' : definition.type === 'textarea' ? 'textarea' : definition.type === 'email' ? 'email' : definition.type === 'color' ? 'color' : 'text');
            if (definition.type === 'textarea') input.classList.add('wide');
            wrap.append(input);
        }
    }
    return wrap;
}
async function screen(name) {
    if (!(await modified())) return;
    window.pagePreviewCleanup?.();
    window.motionCleanup?.();
    dirty = false; currentScreen = name; currentPage = null;
    history.replaceState(null, '', '#' + name);
    document.querySelectorAll('[data-screen]').forEach(button => button.classList.toggle('active', button.dataset.screen === name));
    const activeButton = document.querySelector(`.sidebar [data-screen="${name}"]`);
    const screenLabel = document.querySelector('#screen-label');
    if (screenLabel && activeButton) screenLabel.textContent = activeButton.textContent.trim();
    document.querySelectorAll('.sidebar [data-screen]').forEach(button => button.setAttribute('aria-current', button.dataset.screen === name ? 'page' : 'false'));
    app.replaceChildren(el('p', { class: 'muted' }, adminT('جاري التحميل…')));
    try { await ({ overview, pages, settings, media: mediaScreen, forms, submissions, users, audit, health: window.healthScreen, appearance: window.appearanceScreen, motion: window.motionScreen, navigation: window.navigationScreen })[name](); }
    catch (error) { app.replaceChildren(el('div', { class: 'error' }, error.message), action(adminT('إعادة المحاولة'), () => screen(name))); }
}
document.querySelectorAll('[data-screen]').forEach(button => button.onclick = () => screen(button.dataset.screen));
async function overview() {
    const data = await api('/overview');
    app.replaceChildren(heading(adminT('محتوى موقعك، في مكان واحد'), adminT('أدر صفحات Salemax وطلبات العملاء من مساحة العمل.')),
        el('div', { class: 'grid' }, [[adminT('الصفحات'), data.pages], [adminT('الصفحات المنشورة'), data.published], [adminT('الملفات'), data.media], [adminT('طلبات جديدة'), data.new_submissions]].map(([title, count]) => card(el('span', { class: 'muted' }, title), el('div', { class: 'stat-number' }, count)))),
        card(el('h2', {}, adminT('ابدأ من صفحات الموقع')), el('p', { class: 'muted' }, adminT('التقسيمة مجهزة على سياق الموقع المرجعي: التعريف، المميزات والحلول، العملاء، الآراء، الشركاء، المحتوى والتواصل. الصفحات الأولية مسودات حتى تراجع محتواها وتنشرها.')), action(adminT('افتح الصفحات ←'), () => screen('pages'), 'primary')),
        el('div', { class: 'note' }, adminT('حفظ الصفحة ينشئ مسودة. الزائر يرى آخر نسخة منشورة حتى تختار نشر التعديلات.')));
}
async function pages() {
    const data = await api('/pages');
    app.replaceChildren(heading(adminT('الصفحات والسكاشن'), adminT('أضف صفحات، وركّب أقسامها ورتّبها وانشرها.'), [action(adminT('+ صفحة جديدة'), newPage, 'primary', !editable)]),
        card(data.length ? table([adminT('الصفحة'), adminT('الرابط'), adminT('اللغة'), adminT('الحالة'), ''], data.map(page => [
            page.title, '/' + page.slug, page.locale,
            el('span', { class: 'badge ' + (page.published_at ? 'live' : 'draft') }, page.published_at ? new Date(page.published_at) > new Date() ? adminT('مجدولة') : adminT('منشورة') : adminT('مسودة')),
            action(adminT('فتح المحرر ←'), () => openPage(page.id), 'small'),
        ])) : el('p', { class: 'empty' }, adminT('لا توجد صفحات. أنشئ أول صفحة.'))));
}
function newPage() {
    const data = { title: '', slug: '', locale: 'ar' };
    dialog(adminT('صفحة جديدة'), el('div', {}, field(adminT('عنوان الصفحة'), '', value => data.title = value), field(adminT('معرف الرابط (حروف إنجليزية وشرطات)'), '', value => data.slug = value),
        selectField(adminT('اللغة'), 'ar', schema.locales, value => data.locale = value),
        action(adminT('إنشاء الصفحة'), async () => { const page = await api('/pages', 'POST', data); dirty = false; document.querySelector('#modal').close(); await openPage(page.id); }, 'primary')));
}
async function openPage(id) {
    if (!(await modified())) return;
    currentPage = await api('/pages/' + id); dirty = false; renderPage();
}
async function savePage() {
    const page = currentPage;
    const data = { title: page.title, slug: page.slug, locale: page.locale, seo: page.seo, version: page.version,
        sections: page.sections.map((section, index) => ({ type: section.type, name: section.name, position: index,
            is_visible: section.is_visible, content: section.content, settings: section.settings })) };
    const updated = await api('/pages/' + page.id, 'PUT', data);
    // Keep object identity for editor event handlers; update concurrency token only.
    page.version = updated.version; dirty = false; toast(adminT('تم حفظ المسودة.'));
}
async function revisions(id, pageNumber = 1) {
    const data = await api(`/pages/${id}/revisions?page=${pageNumber}`);
    dialog(adminT('سجل إصدارات الصفحة'), el('div', {}, el('p', { class: 'note' }, adminT('الاسترجاع يعدّل المسودة فقط؛ انشرها لتحديث الموقع.')),
        table([adminT('الإصدار'), adminT('التاريخ'), adminT('الحدث'), ''], data.data.map(revision => [revision.id, new Date(revision.created_at).toLocaleString(adminLocale()), revision.action,
            action(adminT('استرجاع'), async () => { if (!await confirmAction(adminT('استرجاع الإصدار واستبدال المسودة الحالية؟'))) return;
                currentPage = await api(`/pages/${id}/revisions/${revision.id}/restore`, 'POST', { version: currentPage.version });
                dirty = false; document.querySelector('#modal').close(); renderPage(); toast(adminT('تم استرجاع المسودة.')); }, 'small', !editable)])),
        pagination(data, page => revisions(id, page))));
}
function preview(data) {
    const wrap = el('div', {}, el('p', { class: 'note' }, adminT('معاينة المحتوى المحفوظ. تنسيق الموقع النهائي سيُنفّذ في واجهة Next.js.')));
    function renderValues(value, parent) {
        for (const [key, item] of Object.entries(value || {})) {
            if (item === null || item === '' || typeof item === 'boolean') continue;
            if (Array.isArray(item)) { const grid = el('div', { class: 'grid' }); item.forEach(entry => { const node = el('div', { class: 'preview-item' }); renderValues(entry, node); grid.append(node); }); parent.append(grid); }
            else if (typeof item === 'object') renderValues(item, parent);
            else if (key === 'image' && /^(https?:\/\/|\/[^/])/.test(item)) parent.append(el('img', { src: item, alt: value.alt || value.image_alt || value.name || '' }));
            else parent.append(el(['title', 'name', 'question'].includes(key) ? 'h3' : 'p', {}, String(item)));
        }
    }
    data.sections.forEach(section => { const node = el('section', { class: 'preview-section' }); renderValues(section.content, node); wrap.append(node); });
    dialog(data.title, wrap);
}
async function settings(locale = 'ar', key = 'brand') {
    const data = await api('/settings/' + locale);
    const value = data[key] && !Array.isArray(data[key]) ? data[key] : {};
    const localeSelect = selectField(adminT('اللغة'), locale, schema.locales, async selected => {
        if (!(await modified())) return false; dirty = false; settings(selected, key).catch(e => toast(e.message, true));
    }, false);
    const categorySelect = selectField(adminT('مجموعة الإعدادات'), key, Object.entries(schema.settings).map(([id, item]) => [id, item.label]), async selected => {
        if (!(await modified())) return false; dirty = false; settings(locale, selected).catch(e => toast(e.message, true));
    }, false);
    // Selection controls are navigation, not content edits.
    [localeSelect, categorySelect].forEach(node => { node.querySelector('select').disabled = false; });
    app.replaceChildren(heading(adminT('الهوية والقوائم والإعدادات'), adminT('اللوجو، الهيدر، الفوتر، الألوان، الروابط وبيانات التواصل.')),
        el('div', { class: 'toolbar' }, localeSelect, categorySelect),
        card(el('h2', {}, schema.settings[key].label), fieldsEditor(schema.settings[key].fields, value),
            el('p', { class: 'note' }, adminT('حفظ الإعدادات العامة يطبّقها مباشرة على الموقع.')),
            action(adminT('حفظ الإعدادات'), async () => { await api(`/settings/${locale}/${key}`, 'PUT', { value }); dirty = false; toast(adminT('تم حفظ الإعدادات.')); }, 'primary', !editable)));
}
function pagination(data, load) {
    return el('div', { class: 'pagination' },
        action(adminT('السابق'), () => load(data.current_page - 1), '', data.current_page <= 1),
        el('span', { class: 'badge' }, `${data.current_page} / ${data.last_page}`),
        action(adminT('التالي'), () => load(data.current_page + 1), '', data.current_page >= data.last_page));
}
async function mediaGrid(page = 1, pick) {
    const data = await api('/media?page=' + page + (pick ? '&kind=image' : ''));
    const grid = el('div', { class: 'media-grid' }, data.data.map(item => card(
        item.mime_type.startsWith('image/') ? el('img', { src: item.url, alt: item.alt, loading: 'lazy' }) : el('div', { class: 'file-thumb' }, item.mime_type.split('/')[1]),
        el('p', {}, item.original_name), el('p', { class: 'muted' }, Math.ceil(item.size / 1024) + ' KB'),
        el('div', { class: 'actions' }, pick ? action(adminT('اختيار'), () => { pick(item); document.querySelector('#modal').close(); }, 'primary') :
            action(adminT('نسخ الرابط'), async () => { if (navigator.clipboard) { await navigator.clipboard.writeText(item.url); toast(adminT('تم نسخ الرابط.')); } else prompt(adminT('رابط الملف'), item.url); }, 'small'),
            pick ? null : action(adminT('وصف الصورة'), () => { const alt = prompt(adminT('وصف الصورة'), item.alt); if (alt !== null) return api('/media/' + item.id, 'PUT', { alt }).then(() => mediaScreen(page)); }, 'small', !editable),
            pick ? null : action(adminT('حذف'), async () => { if (await confirmAction(adminT('حذف الملف؟ الملفات المستخدمة محمية من الحذف.'))) { await api('/media/' + item.id, 'DELETE'); await mediaScreen(page); } }, 'danger small', !editable)))));
    grid.querySelectorAll('.card').forEach(node => node.classList.add('media-card'));
    return el('div', {}, grid, pagination(data, next => pick ? pickMedia(pick, next) : mediaScreen(next)));
}
async function pickMedia(callback, page = 1) { dialog(adminT('اختر ملفًا من المكتبة'), await mediaGrid(page, callback)); }
async function mediaScreen(page = 1) {
    const file = el('input', { type: 'file', accept: '.jpg,.jpeg,.png,.webp,.gif,.ico,.pdf,.mp4,.webm', disabled: !editable });
    const alt = el('input', { placeholder: adminT('وصف الملف / الصورة'), disabled: !editable });
    app.replaceChildren(heading(adminT('مكتبة الملفات'), adminT('ارفع صور النظام والشعارات والفيديوهات والملفات التعريفية.')),
        card(el('div', { class: 'toolbar' }, file, alt, action(adminT('رفع الملف'), async () => {
            if (!file.files.length) throw new Error(adminT('اختر الملف أولًا.'));
            const body = new FormData(); body.append('file', file.files[0]); body.append('alt', alt.value);
            await api('/media', 'POST', body); await mediaScreen(); toast(adminT('تم رفع الملف.'));
        }, 'primary', !editable)), el('p', { class: 'field-hint' }, adminT('الحد الأقصى 20 ميجابايت. الصور وPDF وMP4 وWebM مسموحة.'))),
        await mediaGrid(page));
}
async function forms() {
    const data = await api('/forms');
    app.replaceChildren(heading(adminT('نماذج التواصل والتجربة'), adminT('عدّل حقول النماذج ورسائلها وفعل استقبال الطلبات.'), [action(adminT('+ نموذج جديد'), () => editForm({ slug: '', locale: 'ar', title: '', success_message: '', submit_label: adminT('إرسال'), notification_email: '', fields: [], is_active: false }), 'primary', !editable)]),
        card(table([adminT('النموذج'), adminT('المعرف'), adminT('اللغة'), adminT('الحالة'), ''], data.map(form => [form.title, form.slug, form.locale, form.is_active ? adminT('مفعّل') : adminT('معطّل'),
            el('div', { class: 'actions' }, action(adminT('تعديل'), () => editForm(form), 'small'), action(adminT('حذف'), async () => { if (await confirmAction(adminT('حذف النموذج؟'))) { await api('/forms/' + form.id, 'DELETE'); await forms(); } }, 'danger small', !editable))]))));
}
function editForm(original) {
    const form = structuredClone(original);
    const fieldSchema = {
        fields: { label: adminT('حقول النموذج'), type: 'list', fields: {
            name: { label: adminT('المعرف (إنجليزي، بدون مسافات)'), type: 'text' }, label: { label: adminT('العنوان الظاهر'), type: 'text' },
            type: { label: adminT('نوع الحقل'), type: 'select', options: ['text', 'textarea', 'email', 'tel', 'select', 'checkbox', 'date'] },
            required: { label: adminT('حقل إلزامي'), type: 'boolean' },
            _options: { label: adminT('اختيارات القائمة (كل اختيار في سطر)'), type: 'textarea' },
        } },
    };
    form.fields.forEach(item => item._options = (item.options || []).join('\n'));
    const editor = el('div', {}, el('div', { class: 'fields-grid' },
        field(adminT('اسم النموذج'), form.title, v => form.title = v), field(adminT('معرف النموذج'), form.slug, v => form.slug = v),
        selectField(adminT('اللغة'), form.locale, schema.locales, v => form.locale = v), field(adminT('مفعّل'), form.is_active, v => form.is_active = v, 'checkbox')),
        field(adminT('نص زر الإرسال'), form.submit_label || adminT('إرسال'), v => form.submit_label = v),
        field(adminT('بريد إشعار الإدارة (اختياري؛ غير ظاهر للزائر)'), form.notification_email, v => form.notification_email = v, 'email'),
        field(adminT('رسالة نجاح الإرسال'), form.success_message, v => form.success_message = v, 'textarea'), fieldsEditor(fieldSchema, form),
        action(adminT('حفظ النموذج'), async () => {
            const body = { title: form.title, slug: form.slug, locale: form.locale, success_message: form.success_message,
                submit_label: form.submit_label || adminT('إرسال'), notification_email: form.notification_email, is_active: form.is_active,
                fields: form.fields.map(item => ({ name: item.name, label: item.label, type: item.type, required: item.required, options: (item._options || '').split('\n').map(v => v.trim()).filter(Boolean) })) };
            await api('/forms' + (form.id ? '/' + form.id : ''), form.id ? 'PUT' : 'POST', body);
            dirty = false; document.querySelector('#modal').close(); await forms(); toast(adminT('تم حفظ النموذج.'));
        }, 'primary', !editable));
    dialog(adminT('إدارة النموذج'), editor);
}
async function submissions(page = 1, status = '') {
    const data = await api(`/submissions?page=${page}&status=${status}`);
    const filter = selectField(adminT('الحالة'), status, [['', adminT('كل الحالات')], ['new', adminT('جديد')], ['in_progress', adminT('قيد المتابعة')], ['closed', adminT('مغلق')], ['spam', adminT('غير مرغوب')]], value => { dirty = false; submissions(1, value).catch(e => toast(e.message, true)); }, false);
    filter.querySelector('select').disabled = false;
    app.replaceChildren(heading(adminT('الطلبات الواردة'), adminT('طلبات التواصل والعروض التوضيحية محفوظة مع تعريف الحقول وقت الإرسال.')), filter,
        card(table([adminT('الرقم'), adminT('النموذج'), adminT('التاريخ'), adminT('الحالة'), ''], data.data.map(item => [item.id, item.form_snapshot.title, new Date(item.created_at).toLocaleString(adminLocale()), adminCode(item.status, 'status'),
            action(adminT('عرض ومتابعة'), () => {
                const statusLabels = [['new', adminT('جديد')], ['in_progress', adminT('قيد المتابعة')], ['closed', adminT('مغلق')], ['spam', adminT('غير مرغوب')]];
                dialog(adminT('طلب #') + item.id, el('div', {}, table([adminT('الحقل'), adminT('القيمة')], item.form_snapshot.fields.map(f => [f.label, String(item.data[f.name] ?? '')])),
                    selectField(adminT('الحالة'), item.status, statusLabels, v => item.status = v), field(adminT('ملاحظات داخلية'), item.notes, v => item.notes = v, 'textarea'),
                    action(adminT('حفظ المتابعة'), async () => { await api('/submissions/' + item.id, 'PUT', { status: item.status, notes: item.notes });
                        dirty = false; document.querySelector('#modal').close(); await submissions(page, status); toast(adminT('تم تحديث الطلب.')); }, 'primary', !editable)));
            }, 'small')]))), pagination(data, next => submissions(next, status)));
}
async function users() {
    const data = await api('/users');
    app.replaceChildren(heading(adminT('فريق الإدارة والصلاحيات'), adminT('مدير: كل الوظائف. محرر: المحتوى والطلبات. مشاهد: قراءة فقط.'), [action(adminT('+ مستخدم جديد'), () => editUser({ name: '', email: '', role: 'editor', is_active: true }), 'primary')]),
        card(table([adminT('الاسم'), adminT('البريد'), adminT('الصلاحية'), adminT('الحالة'), ''], data.map(user => [user.name, user.email, adminCode(user.role, 'role'), user.is_active ? adminT('مفعّل') : adminT('معطّل'), action(adminT('تعديل'), () => editUser(user), 'small')]))));
}
function editUser(original) {
    const user = { ...original, password: '' };
    dialog(adminT('حساب الإدارة'), el('div', {}, field(adminT('الاسم'), user.name, v => user.name = v), field(adminT('البريد'), user.email, v => user.email = v, 'email'),
        field(adminT('كلمة المرور (12 حرفًا مع حرف كبير وصغير ورقم؛ اتركها فارغة للاحتفاظ بالحالية)'), '', v => user.password = v, 'password'),
        selectField(adminT('الصلاحية'), user.role, ['admin', 'editor', 'viewer'].map(role => [role, adminCode(role, 'role')]), v => user.role = v), field(adminT('مفعّل'), user.is_active, v => user.is_active = v, 'checkbox'),
        action(adminT('حفظ المستخدم'), async () => {
            await api('/users' + (user.id ? '/' + user.id : ''), user.id ? 'PUT' : 'POST', { name: user.name, email: user.email, role: user.role, is_active: user.is_active, password: user.password || null });
            if (String(user.id) === document.body.dataset.userId) { dirty = false; location.reload(); return; }
            dirty = false; document.querySelector('#modal').close(); await users(); toast(adminT('تم حفظ المستخدم.'));
        }, 'primary')));
}
async function audit(page = 1) {
    const data = await api('/audit?page=' + page);
    app.replaceChildren(heading(adminT('سجل النشاط'), adminT('سجل دخول وتعديلات ونشر واسترجاع المحتوى.')),
        card(table([adminT('التاريخ'), adminT('المستخدم'), adminT('الحدث'), adminT('النوع'), adminT('المعرف')], data.data.map(log => [new Date(log.created_at).toLocaleString(adminLocale()), log.user_id ?? '—', adminCode(log.action, 'action'), adminCode(log.subject_type, 'subject'), log.subject_id]))), pagination(data, audit));
}
api('/schema').then(data => {
    schema = data;
    const requested = location.hash.slice(1);
    const allowed = ['overview', 'pages', 'settings', 'media', 'forms', 'submissions', 'health', 'appearance', 'motion', 'navigation'];
    if (document.body.dataset.role === 'admin') allowed.push('users', 'audit');
    return screen(allowed.includes(requested) ? requested : 'overview');
}).catch(error => app.replaceChildren(el('div', { class: 'error' }, error.message)));
