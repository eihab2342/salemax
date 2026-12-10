// The approved library is shared by both dashboard languages. Historical schemas remain restorable.
const studioApprovedTypes = ['hero', 'gallery', 'projects', 'project_detail', 'work_showcase', 'solutions', 'benefits', 'project_journey', 'project_builder', 'showcase_wall', 'device_story', 'case_spotlight', 'form', 'text'];
function studioApprovedVariants(type) {
    if (type === 'work_showcase') return [['classic', adminT('كروت كبيرة بعمودين')]];
    if (type === 'benefits') return [['classic', adminT('بنود مرقمة متراكبة')]];
    if (type === 'hero') return [['editorial', adminT('صورة ونص جنبًا إلى جنب')], ['spotlight', adminT('خلفية كاملة وعنوان بالمنتصف')]];
    if (type === 'gallery') return [['spotlight', adminT('سلايدر المشاريع المتحرك')]];
    if (type === 'solutions') return [['editorial', adminT('خدمات بصور وأزرار')]];
    if (type === 'projects') return [['classic', adminT('كروت مشاريع متراكبة')]];
    return [['classic', adminT('التصميم الأصلي')]];
}
import { DraftHistory, hasPublishedChanges, moveSection, normalizePage, pageDocument, publicationState } from './studio-state.mjs?v=20261104-i18n';

let studioHistory, studioSelection = -1, studioDevice = 'desktop', studioPanel = 'content';
let studioCanvas, studioTree, studioInspector, studioStatus, studioUndo, studioRedo, studioTimer;
let studioForms = [], studioBrand = {}, studioDragged = null, studioNeedReveal = false;
let studioFilter = '', studioMode = 'all';
let studioFrame = null, studioFrameOrigin = '', studioFrameReady = false, studioFrameLoading = false, studioResize;
const studioCardTypes = ['features', 'solutions', 'resources', 'pricing', 'clients', 'partners', 'testimonials', 'team', 'gallery', 'contact', 'stats'];

function studioCardControls(section) {
    const value = section.settings;
    const layout = value.cards_layout || 'inherit';
    const redraw = () => { studioChange(); studioRenderInspector(); };
    const picker = el('div', { class: 'card-layout-picker' });
    [['inherit', 'حسب التصميم الحالي', '◩'], ['grid', 'شبكة كروت', '▦'], ['carousel', 'سلايدر بالسحب', '↔'], ['stacked', 'كروت متراكبة', '▱']].forEach(([key, label, icon]) => {
        const button = action('', () => { value.cards_layout = key; if (key === 'stacked') { value.show_numbers ??= true; value.image_position ??= 'side'; } redraw(); }, 'card-layout-option', !editable);
        button.setAttribute('aria-pressed', String(layout === key));
        button.append(el('span', { 'aria-hidden': 'true' }, icon), el('strong', {}, adminT(label))); picker.append(button);
    });
    const wrap = el('section', { class: 'card-design-controls' }, el('h3', {}, adminT('طريقة عرض الكروت')), picker,
        studioNote(adminT('غيّر طريقة العرض بدون إعادة كتابة المحتوى. ارجع للتصميم الحالي لاستعادة شكل القسم الأصلي.')));
    if (layout === 'inherit') return wrap;
    const numeric = (key, label, fallback, choices) => selectField(adminT(label), String(value[key] ?? fallback), choices.map(number => [String(number), String(number)]), next => value[key] = Number(next));
    if (layout === 'grid') wrap.append(el('div', { class: 'card-control-grid' }, numeric('columns', 'أعمدة الكمبيوتر', 3, [1, 2, 3, 4]), numeric('tablet_columns', 'أعمدة التابلت', 2, [1, 2, 3]), numeric('mobile_columns', 'أعمدة الموبايل', 1, [1, 2])));
    if (layout === 'carousel') wrap.append(numeric('card_width', 'عرض الكارت في السلايدر', 380, [260, 320, 380, 440, 520, 640]), field(adminT('إظهار أسهم التنقل'), value.show_arrows !== false, next => value.show_arrows = next, 'checkbox'), field(adminT('إظهار نقاط التنقل'), value.show_dots !== false, next => value.show_dots = next, 'checkbox'));
    if (layout !== 'stacked') wrap.append(selectField(adminT('مكان عنوان القسم'), value.heading_position || 'top', [['top', adminT('أعلى الكروت')], ['side', adminT('بجانب الكروت')]], next => value.heading_position = next));
    wrap.append(selectField(adminT('ستايل الكارت'), value.card_style || 'outline', [['outline', adminT('إطار بسيط')], ['soft', adminT('خلفية ناعمة')], ['solid', adminT('لون مصمت')]], next => value.card_style = next),
        selectField(adminT('مكان صورة الكارت'), value.image_position || 'top', [['top', adminT('أعلى المحتوى')], ['bottom', adminT('أسفل المحتوى')], ['side', adminT('بجانب المحتوى')], ['hidden', adminT('إخفاء الصورة')]], next => value.image_position = next),
        selectField(adminT('نسبة أبعاد الصور'), value.image_ratio || 'landscape', [['auto', adminT('الأبعاد الأصلية')], ['square', adminT('مربع')], ['landscape', adminT('أفقي')], ['portrait', adminT('رأسي')]], next => value.image_ratio = next),
        el('div', { class: 'card-control-grid' }, numeric('card_gap', 'المسافة بين الكروت', 24, [8, 16, 24, 32, 48, 64]), numeric('card_padding', 'المساحة داخل الكارت', 28, [12, 20, 28, 36, 48, 64]), numeric('card_radius', 'استدارة زوايا الكارت', 24, [0, 8, 16, 24, 32, 48])),
        field(adminT('إظهار أرقام الكروت'), !!value.show_numbers, next => value.show_numbers = next, 'checkbox'),
        field(adminT('عكس ترتيب الكروت'), !!value.reverse_cards, next => value.reverse_cards = next, 'checkbox'));
    return wrap;
}

function studioSendPreview() {
    if (!studioFrameReady || !studioFrame?.contentWindow || !currentPage) return;
    studioFrame.contentWindow.postMessage({ type: 'salemax:preview', page: pageDocument(currentPage), selected: studioSelection, reveal: studioNeedReveal }, studioFrameOrigin);
    studioNeedReveal = false;
}
window.addEventListener('message', event => {
    if (!studioFrame || event.source !== studioFrame.contentWindow || event.origin !== studioFrameOrigin) return;
    if (event.data?.type === 'salemax:ready') { studioFrameReady = true; studioSendPreview(); }
    if (event.data?.type === 'salemax:select' && Number.isInteger(event.data.index) && currentPage?.sections[event.data.index]) {
        studioSelection = event.data.index; studioRenderTree(); studioRenderInspector();
        studioSendPreview();
    }
});
function studioFitPreview() {
    if (!studioFrame || !studioCanvas?.isConnected) return;
    // Borders consume two pixels of the phone shell. Fitting a 390px frame
    // into that 388px content box used to raster-scale every glyph.
    const available = Math.floor(studioCanvas.clientWidth);
    if (!available) return;
    const width = studioDevice === 'mobile' ? Math.min(390, available) : { desktop: 1440, tablet: 820 }[studioDevice];
    const scale = Math.min(1, available / width);
    studioFrame.style.width = width + 'px';
    studioFrame.style.height = Math.max(400, studioCanvas.clientHeight / scale) + 'px';
    studioFrame.style.transform = 'none';
    studioFrame.style.zoom = String(scale);
}
const originalScreen = screen;
const originalSave = savePage;
const sectionIcons = { hero: '◩', features: '▦', solutions: '◈', stats: '↗', clients: '◎', testimonials: '❞', partners: '⌘', resources: '▤', pricing: '▥', faq: '？', cta: '➜', story: '≋', team: '♙', contact: '⌖', form: '☷', text: 'T', gallery: '▧', projects: '▣', showcase_wall: '▚', device_story: '▯', case_spotlight: '◱' };

function studioIcon(type) { return el('span', { class: 'studio-icon', 'aria-hidden': 'true' }, sectionIcons[type] || '◩'); }
function studioNote(text) { return el('p', { class: 'studio-hint' }, text); }
function studioChange() {
    if (!currentPage || !document.body.classList.contains('studio-active')) return;
    studioHistory.record(pageDocument(currentPage));
    dirty = studioHistory.dirty;
    currentPage.has_unpublished_changes = hasPublishedChanges(currentPage);
    studioRefreshStatus();
    clearTimeout(studioTimer);
    studioTimer = setTimeout(() => { studioRenderCanvas(); studioRenderTree(); }, 160);
}
function studioRefreshStatus() {
    if (!studioStatus) return;
    studioStatus.className = 'save-indicator' + (dirty ? ' pending' : '');
    studioStatus.textContent = dirty ? adminT('● تغييرات غير محفوظة') : adminT('✓ المسودة محفوظة');
    if (studioUndo) studioUndo.disabled = !editable || !studioHistory.canUndo;
    if (studioRedo) studioRedo.disabled = !editable || !studioHistory.canRedo;
}
function studioRestoreHistory(direction) {
    Object.assign(currentPage, direction === 'undo' ? studioHistory.undo() : studioHistory.redo());
    normalizePage(currentPage);
    studioSelection = Math.min(studioSelection, currentPage.sections.length - 1);
    dirty = studioHistory.dirty;
    studioRenderTree(); studioRenderInspector(); studioRenderCanvas(); studioRefreshStatus();
}
async function studioSave() {
    if (!dirty) { toast(adminT('المسودة محدثة بالفعل.')); return; }
    studioStatus.textContent = adminT('◌ جاري حفظ المسودة…');
    try {
        await originalSave();
        studioHistory.markSaved(pageDocument(currentPage));
        studioInspector.querySelector('.studio-validation')?.remove();
        studioRefreshStatus();
    } catch (error) {
        const firstField = Object.keys(error.fields || {})[0];
        if (firstField) {
            const match = firstField.match(/^sections\.(\d+)/);
            studioChoose(match ? Number(match[1]) : -1);
            studioInspector.prepend(el('div', { class: 'error studio-validation', role: 'alert' },
                el('strong', {}, adminT('راجع البيانات قبل الحفظ')), el('p', {}, error.message)));
            studioInspector.scrollTop = 0;
        }
        studioStatus.textContent = adminT('تعذر الحفظ — تعديلاتك ما زالت في المحرر'); throw error;
    }
}
function studioChoose(index, panel = 'content') {
    studioSelection = index; studioPanel = panel; studioNeedReveal = true;
    studioRenderTree(); studioRenderInspector(); studioRenderCanvas();
}

window.screen = async function (name) {
    const previous = document.body.classList.contains('studio-active');
    if (dirty && !(await modified())) return;
    dirty = false;
    document.body.classList.remove('studio-active');
    clearTimeout(studioTimer);
    await originalScreen(name);
    if (previous) studioSelection = -1;
};

window.openPage = async function (id) {
    if (!(await modified())) return;
    window.pagePreviewCleanup?.();
    window.motionCleanup?.();
    const page = normalizePage(await api('/pages/' + id));
    const [forms, brand, linkedPages] = await Promise.all([api('/forms'), api('/settings/' + page.locale), api('/pages')]);
    window.projectLinkPages = linkedPages.filter(item => item.locale === page.locale && item.slug.startsWith('project-'));
    currentPage = page; studioForms = forms.filter(form => form.locale === page.locale); studioBrand = brand;
    studioSelection = page.sections.length ? 0 : -1; studioPanel = 'content';
    dirty = false; studioHistory = new DraftHistory(pageDocument(page));
    renderPage();
};

window.renderPage = function () {
    studioResize?.disconnect(); studioFrame = null; studioFrameReady = false; studioFrameLoading = false;
    normalizePage(currentPage);
    // Opening, publishing and restoring each establish a fresh server-backed baseline.
    studioHistory = new DraftHistory(pageDocument(currentPage)); dirty = false;
    currentPage.has_unpublished_changes = hasPublishedChanges(currentPage);
    document.body.classList.add('studio-active');
    studioStatus = el('span', { class: 'save-indicator', role: 'status' });
    studioUndo = action('↶', () => studioRestoreHistory('undo'), 'studio-tool', !editable); studioUndo.title = adminT('تراجع');
    studioRedo = action('↷', () => studioRestoreHistory('redo'), 'studio-tool', !editable); studioRedo.title = adminT('إعادة');
    const title = el('strong', { class: 'studio-page-title' }, currentPage.title);
    const deviceControls = el('div', { class: 'device-controls', role: 'group', 'aria-label': adminT('حجم المعاينة') },
        [['desktop', adminT('▱ كمبيوتر')], ['tablet', adminT('▯ تابلت')], ['mobile', adminT('▯ موبايل')]].map(([device, label]) => action(label, () => {
            studioDevice = device;
            deviceControls.querySelectorAll('button').forEach(button => button.classList.toggle('selected', button.textContent === label));
            studioRenderCanvas();
        }, device === studioDevice ? 'selected' : '')));
    const toolbar = el('header', { class: 'studio-toolbar' },
        el('div', { class: 'studio-title-group' }, action('→', () => screen('pages'), 'studio-tool'), el('span', { class: 'brand-mark' }, 'S'),
            el('div', {}, el('span', { class: 'studio-eyebrow' }, 'PAGE STUDIO'), title)),
        deviceControls,
        el('div', { class: 'actions' }, studioStatus, studioUndo, studioRedo,
            action(currentPage.locale === 'ar' ? adminT('المحتوى الإنجليزي') : adminT('المحتوى العربي'), async () => {
                if (dirty) await studioSave();
                const target = currentPage.locale === 'ar' ? 'en' : 'ar';
                const translations = await api('/pages?locale=' + target);
                const existing = translations.find(page => page.slug === currentPage.slug);
                if (existing) return openPage(existing.id);
                if (!editable) return toast(adminT('لا توجد نسخة بهذه اللغة بعد.'), true);
                const copy = await api(`/pages/${currentPage.id}/translation`, 'POST', { locale: target, version: currentPage.version });
                await openPage(copy.id);
                toast(adminT('تم تجهيز مسودة اللغة الأخرى. اكتب الترجمة ثم انشرها عندما تكتمل.'));
            }),
            action(adminT('معاينة الموقع'), async () => {
                const previewWindow = window.open('about:blank', '_blank');
                if (previewWindow) previewWindow.opener = null;
                try {
                    if (dirty && editable) await studioSave();
                    const result = await api(`/pages/${currentPage.id}/preview-link`);
                    if (previewWindow) previewWindow.location.href = result.url;
                    else dialog(adminT('معاينة تصميم الموقع'), el('a', { href: result.url, target: '_blank', rel: 'noopener noreferrer', class: 'button primary' }, adminT('افتح معاينة الموقع ←')));
                } catch (error) { previewWindow?.close(); throw error; }
            }),
            action(adminT('حفظ المسودة'), studioSave, '', !editable), action(adminT('نشر الصفحة ↗'), studioPublishDialog, 'primary', !editable)));
    studioTree = el('aside', { class: 'studio-tree' });
    studioCanvas = el('div', { class: 'studio-canvas live-canvas', 'data-device': studioDevice });
    studioInspector = el('aside', { class: 'studio-inspector' });
    const canvasArea = el('section', { class: 'studio-stage' },
        el('div', { class: 'stage-topline' }, el('span', { class: 'studio-eyebrow' }, 'LIVE EDITOR'), el('span', {}, adminT('اضغط على القسم لتعديله'))),
        el('div', { class: 'studio-canvas-scroll' }, studioCanvas),
        el('div', { class: 'stage-caption' }, adminT('معاينة حقيقية · التغييرات تظهر فورًا · النشر خطوة مستقلة')));
    app.replaceChildren(toolbar, el('div', { class: 'studio-grid' }, studioTree, canvasArea, studioInspector));
    // One observer per studio root; field edits never rebuild the active input.
    ['input', 'change', 'click'].forEach(event => app.addEventListener(event, studioAfterInteraction));
    studioRenderTree(); studioRenderInspector(); studioRenderCanvas(); studioRefreshStatus();
};

function studioAfterInteraction() { queueMicrotask(studioChange); }
document.querySelector('#modal-content').addEventListener('click', studioAfterInteraction);
document.addEventListener('keydown', event => {
    if (!currentPage || !document.body.classList.contains('studio-active')) return;
    if (document.querySelector('#modal').open) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault(); if (editable && !app.inert) studioSave().catch(error => toast(error.message, true));
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.target.matches('input,textarea,[contenteditable]')) {
        event.preventDefault(); if (editable && !app.inert) studioRestoreHistory(event.shiftKey ? 'redo' : 'undo');
    }
});

function studioRenderTree() {
    const sections = currentPage.sections;
    const status = publicationState(currentPage);
    studioTree.replaceChildren(
        el('div', { class: 'tree-page' }, el('div', { class: 'actions' }, el('span', { class: 'badge ' + status.key }, status.label), el('span', { class: 'muted' }, currentPage.locale.toUpperCase())),
            el('h2', {}, currentPage.title), el('span', { class: 'studio-url', dir: 'ltr' }, '/' + currentPage.slug)),
        el('div', { class: 'tree-heading' }, el('strong', {}, adminT('أقسام الصفحة')), el('span', { class: 'count' }, sections.length)),
        el('div', { class: 'tree-items' }, sections.map((section, index) => {
            const row = el('div', { class: 'tree-row' + (studioSelection === index ? ' active' : '') + (!section.is_visible ? ' is-hidden' : ''), draggable: editable ? 'true' : 'false' },
                el('span', { class: 'tree-grip', 'aria-hidden': 'true' }, '⠿'),
                action('', () => studioChoose(index), 'tree-select'),
                action(section.is_visible ? '◉' : '⊘', () => { section.is_visible = !section.is_visible; studioChange(); studioRenderTree(); studioRenderCanvas(); }, 'visibility-button', !editable));
            const button = row.querySelector('.tree-select');
            button.append(studioIcon(section.type), el('span', {}, section.name || schema.sections[section.type]?.label));
            row.querySelector('.visibility-button').title = section.is_visible ? adminT('إخفاء القسم') : adminT('إظهار القسم');
            row.addEventListener('dragstart', event => { studioDragged = index; event.dataTransfer.setData('text/plain', String(index)); row.classList.add('dragging'); });
            row.addEventListener('dragend', () => { studioDragged = null; row.classList.remove('dragging'); });
            row.addEventListener('dragover', event => { if (studioDragged !== null) event.preventDefault(); });
            row.addEventListener('drop', event => {
                event.preventDefault();
                if (editable && moveSection(sections, studioDragged, index)) { studioDragged = null; studioSelection = index; studioChange(); studioChoose(index); }
            });
            return row;
        })),
        el('div', { class: 'tree-bottom' }, action(adminT('+ أضف قسمًا جديدًا'), studioPalette, 'add-section-button', !editable),
            action(adminT('⚙ إعدادات الصفحة وSEO'), () => studioChoose(-1), 'tree-settings'),
            action(adminT('◷ سجل الإصدارات'), () => revisions(currentPage.id), 'tree-settings'),
            studioNote(adminT('اسحب الأقسام لتغيير ترتيبها. إخفاء القسم يحافظ على محتواه.'))));
}

function studioRenderInspector() {
    if (studioSelection < 0 || !currentPage.sections[studioSelection]) {
        studioInspector.replaceChildren(el('div', { class: 'inspector-heading' }, el('h2', {}, adminT('إعدادات الصفحة')), studioNote(adminT('الرابط واللغة والظهور في محركات البحث.'))),
            el('div', { class: 'inspector-content' }, field(adminT('عنوان الصفحة'), currentPage.title, value => { currentPage.title = value; document.querySelector('.studio-page-title').textContent = value; }),
                field(adminT('الرابط المختصر'), currentPage.slug, value => currentPage.slug = value),
                studioNote(adminT('حروف إنجليزية صغيرة وشرطات. الصفحة المنشورة تحتاج إلغاء النشر قبل تغيير الرابط.')),
                selectField(adminT('اللغة'), currentPage.locale, schema.locales, value => currentPage.locale = value),
                el('h3', { class: 'inspector-divider' }, adminT('الظهور في البحث')),
                field(adminT('عنوان نتائج البحث'), currentPage.seo.title, value => currentPage.seo.title = value),
                field(adminT('الوصف'), currentPage.seo.description, value => currentPage.seo.description = value, 'textarea'),
                window.imageField(adminT('رابط صورة المشاركة'), currentPage.seo.image, value => currentPage.seo.image = value),
                field(adminT('منع فهرسة الصفحة'), currentPage.seo.noindex, value => currentPage.seo.noindex = value, 'checkbox'),
                el('div', { class: 'search-snippet' }, el('small', {}, adminT('معاينة عنوان البحث')), el('strong', {}, currentPage.seo.title || currentPage.title), el('p', {}, currentPage.seo.description || adminT('أضف وصفًا يوضح فائدة الصفحة للزائر.'))),
                el('div', { class: 'inspector-divider' }, action(adminT('نسخ الصفحة'), studioDuplicatePage, 'full', !editable)),
                action(adminT('حذف الصفحة'), async () => {
                    if (!await confirmAction(adminT('حذف الصفحة وإصداراتها؟ يجب إلغاء نشرها أولًا.'))) return;
                    await api('/pages/' + currentPage.id, 'DELETE', { version: currentPage.version }); dirty = false; await screen('pages');
                }, 'danger full', !editable)));
        return;
    }
    const section = currentPage.sections[studioSelection];
    const definition = schema.sections[section.type];
    const tabs = el('div', { class: 'inspector-tabs' },
        action(adminT('المحتوى'), () => { studioPanel = 'content'; studioRenderInspector(); }, studioPanel === 'content' ? 'selected' : ''),
        action(adminT('المظهر'), () => { studioPanel = 'design'; studioRenderInspector(); }, studioPanel === 'design' ? 'selected' : ''));
    const body = el('div', { class: 'inspector-content' });
    if (studioPanel === 'content') {
        body.append(action(adminT('اختر تصميم القسم'), () => { studioPanel = 'design'; studioRenderInspector(); }, 'full'));
        body.append(field(adminT('اسم القسم داخل الإدارة'), section.name, value => section.name = value));
        if (section.type === 'form' || section.type === 'project_builder') {
            const choices = [['', adminT('اختر نموذجًا')], ...studioForms.map(form => [form.slug, form.title + (form.is_active ? '' : adminT(' — معطّل'))])];
            if (section.content.form_slug && !choices.some(([slug]) => slug === section.content.form_slug)) choices.push([section.content.form_slug, section.content.form_slug]);
            body.append(selectField(adminT('النموذج المرتبط بالقسم'), section.content.form_slug || (section.type === 'project_builder' ? 'contact' : ''), choices, value => section.content.form_slug = value));
            const fields = { ...definition.fields }; delete fields.form_slug;
            body.append(fieldsEditor(fields, section.content));
        } else {
            const fields = { ...definition.fields };
            if (section.type === 'hero') Object.keys(fields).filter(key => ['preview_columns', 'preview_badge', 'preview_badge_text', 'preview_note'].includes(key)).forEach(key => delete fields[key]);
            if (section.type === 'features' && section.settings.cards_layout && section.settings.cards_layout !== 'inherit') delete fields.layout;
            body.append(fieldsEditor(fields, section.content));
        }
    } else {
        const variants = el('div', { class: 'variant-picker' });
        studioApprovedVariants(section.type).forEach(([key, label]) => {
            const button = action('', () => { section.settings.variant = key; if (studioCardTypes.includes(section.type)) section.settings.cards_layout = 'inherit'; studioChange(); studioRenderInspector(); }, 'variant-card' + ((section.settings.variant || 'classic') === key ? ' selected' : ''), !editable);
            button.setAttribute('aria-pressed', String((section.settings.variant || 'classic') === key));
            const thumbnail = studioWireframe(section.type); thumbnail.dataset.variant = key;
            button.append(thumbnail, el('strong', {}, label)); variants.append(button);
        });
        body.append(el('h3', { class: 'variant-title' }, adminT('اختر تصميم القسم')), variants,
            studioNote(adminT('نفس المحتوى، بتصميم مختلف. يمكنك التبديل والتراجع في أي وقت.')),
            ...(studioCardTypes.includes(section.type) && !(section.type === 'gallery' && section.settings.variant === 'spotlight') && !(section.type === 'solutions' && section.settings.variant === 'editorial') ? [studioCardControls(section)] : []),
            el('h3', { class: 'variant-title' }, adminT('حركة هذا القسم')),
            selectField(adminT('طريقة ظهور المحتوى'), section.settings.motion || 'inherit', [['inherit', adminT('حسب إعدادات الموقع')], ['none', adminT('بدون حركة')], ['rise', adminT('ظهور من أسفل')], ['fade', adminT('تلاشي ناعم')], ['slide', adminT('دخول جانبي')], ['zoom', adminT('تكبير خفيف')]], value => section.settings.motion = value),
            selectField(adminT('مدة الحركة'), String(section.settings.motion_duration || 'inherit'), [['inherit', adminT('حسب إعدادات الموقع')], ['450', '0.45s'], ['700', '0.7s'], ['1000', '1s'], ['1400', '1.4s']], value => { if (value === 'inherit') delete section.settings.motion_duration; else section.settings.motion_duration = Number(value); }),
            selectField(adminT('تأخير ظهور القسم'), String(section.settings.motion_delay || 0), ['0', '100', '200', '400', '800', '1200'].map(value => [value, value + 'ms']), value => section.settings.motion_delay = Number(value)),
            field(adminT('تشغيل الظهور مرة واحدة'), section.settings.motion_once !== false, value => section.settings.motion_once = value, 'checkbox'),
            studioNote(adminT('التغييرات تظهر في المعاينة وتنتقل للزوار بعد نشر الصفحة. إعداد تقليل الحركة لدى الزائر له الأولوية.')),
            field(adminT('ظاهر في الموقع'), section.is_visible, value => section.is_visible = value, 'checkbox'),
            field(adminT('لون الخلفية (اختياري)'), section.settings.background, value => section.settings.background = value, 'text', { placeholder: '#ffffff', dir: 'ltr' }),
            selectField(adminT('المحاذاة'), section.settings.alignment || 'start', [['start', adminT('البداية')], ['center', adminT('المنتصف')], ['end', adminT('النهاية')]], value => section.settings.alignment = value),
            selectField(adminT('المسافة حول القسم'), section.settings.spacing || 'normal', [['compact', adminT('صغيرة')], ['normal', adminT('متوسطة')], ['large', adminT('كبيرة')]], value => section.settings.spacing = value),
            selectField(adminT('عرض محتوى القسم'), section.settings.content_width || 'normal', [['narrow', adminT('ضيق')], ['normal', adminT('عادي')], ['wide', adminT('واسع')]], value => section.settings.content_width = value),
            field(adminT('معرف الوصول للقسم'), section.settings.anchor, value => section.settings.anchor = value, 'text', { placeholder: 'features', dir: 'ltr' }),
            studioNote(adminT('يمكن ربط زر بالقسم باستخدام # متبوعة بالمعرف.')));
    }
    studioInspector.replaceChildren(el('div', { class: 'inspector-heading' }, el('div', { class: 'actions' }, studioIcon(section.type), el('h2', {}, definition.label)), studioNote(adminT('التعديل يظهر في المعاينة. النشر يتم بخطوة مستقلة.'))), tabs, body,
        el('div', { class: 'inspector-footer' },
            action('↑', () => studioMove(-1), 'small', !editable || studioSelection === 0),
            action('↓', () => studioMove(1), 'small', !editable || studioSelection === currentPage.sections.length - 1),
            action(adminT('تكرار'), () => { currentPage.sections.splice(studioSelection + 1, 0, structuredClone(section)); studioSelection++; studioChange(); studioChoose(studioSelection); }, 'small', !editable),
            action(adminT('حذف'), async () => { if (await confirmAction(adminT('حذف القسم؟ تقدر تتراجع قبل مغادرة المحرر.'))) { currentPage.sections.splice(studioSelection, 1); studioSelection = Math.min(studioSelection, currentPage.sections.length - 1); studioChange(); studioChoose(studioSelection); } }, 'danger small', !editable)));
}
function studioMove(delta) {
    if (moveSection(currentPage.sections, studioSelection, studioSelection + delta)) { studioSelection += delta; studioChange(); studioChoose(studioSelection); }
}

function studioWireframe(type) {
    return el('div', { class: 'section-wireframe wire-' + type, 'aria-hidden': 'true' },
        el('i', { class: 'wire-line short' }), el('i', { class: 'wire-line' }),
        el('div', { class: 'wire-blocks' }, el('i'), el('i'), el('i')));
}
function studioPalette() {
    const search = el('input', { placeholder: adminT('ابحث عن قسم…'), type: 'search', 'aria-label': adminT('ابحث في مكتبة الأقسام') });
    const grid = el('div', { class: 'section-library' });
    const draw = () => {
        const entries = Object.entries(schema.sections).filter(([type, item]) => studioApprovedTypes.includes(type) && (item.label + type).includes(search.value.trim()));
        grid.replaceChildren(...entries.map(([type, item]) => {
            const tile = action('', () => {
                const index = studioSelection < 0 ? currentPage.sections.length : studioSelection + 1;
                currentPage.sections.splice(index, 0, { type, name: item.label, is_visible: true, content: defaultData(item.fields), settings: { variant: studioApprovedVariants(type)[0][0], cards_layout: 'inherit' } });
                document.querySelector('#modal').close(); studioSelection = index; studioChange(); studioChoose(index);
            }, 'section-library-card', !editable);
            const thumbnail = studioWireframe(type); thumbnail.dataset.variant = studioApprovedVariants(type)[0][0];
            tile.append(thumbnail, el('div', { class: 'actions' }, studioIcon(type), el('strong', {}, item.label)), el('span', { class: 'studio-hint' }, adminT('إضافة بعد القسم المحدد +')));
            return tile;
        }));
        if (!entries.length) grid.append(el('p', { class: 'empty' }, adminT('لا توجد أقسام تطابق البحث.')));
    };
    search.addEventListener('input', draw); draw();
    dialog(adminT('مكتبة الأقسام'), el('div', {}, studioNote(adminT('اختار نوع القسم، وبعدها املأ محتواه من لوحة التعديل.')), search, grid));
}

function studioRenderCanvas() {
    if (!studioCanvas || !currentPage) return;
    studioCanvas.dataset.device = studioDevice;
    if (!studioFrame && !studioFrameLoading) {
        studioFrameLoading = true;
        const canvas = studioCanvas;
        const pageId = currentPage.id;
        canvas.replaceChildren(el('p', { class: 'preview-loading', role: 'status' }, adminT('جاري تحميل معاينة الموقع…')));
        // Preview links read the current saved draft; subsequent edits stay in memory.
        api(`/pages/${pageId}/preview-link`).then(result => {
            if (canvas !== studioCanvas || !canvas.isConnected || currentPage.id !== pageId) return;
            studioFrameOrigin = new URL(result.url).origin;
            studioFrame = el('iframe', { src: result.url, title: adminT('معاينة الصفحة كاملة'), class: 'studio-live-frame', referrerpolicy: 'no-referrer' });
            canvas.replaceChildren(studioFrame);
            studioResize = new ResizeObserver(studioFitPreview); studioResize.observe(canvas);
            studioFitPreview();
        }).catch(error => { if (canvas !== studioCanvas) return; studioFrameLoading = false; if (canvas.isConnected) canvas.replaceChildren(el('p', { class: 'error' }, error.message), action(adminT('إعادة المحاولة'), () => studioRenderCanvas())); });
    }
    studioFitPreview(); studioSendPreview();
    return;
}

function studioPublishDialog() {
    const date = el('input', { type: 'datetime-local' });
    dialog(adminT('جاهز لنشر الصفحة؟'), el('div', { class: 'publish-dialog' },
        el('div', { class: 'publish-summary' }, el('span', { class: 'publish-orbit' }, '↗'), el('h2', {}, currentPage.title),
            el('p', {}, adminT`${currentPage.sections.filter(section => section.is_visible).length} أقسام ظاهرة · ${currentPage.sections.length} أقسام إجمالًا`)),
        studioNote(adminT('سيتم حفظ التعديلات الحالية ثم إظهارها للزوار. النسخة المنشورة الحالية تبقى كما هي حتى تنفذ النشر.')),
        !currentPage.published_at ? el('label', {}, adminT('جدولة الإطلاق (اختياري)'), date) : null,
        action(adminT('تأكيد ونشر ↗'), async () => {
            if (dirty) await studioSave();
            currentPage = normalizePage(await api(`/pages/${currentPage.id}/publish`, 'POST', { version: currentPage.version, published_at: date.value ? new Date(date.value).toISOString() : null }));
            currentPage.has_unpublished_changes = false;
            studioHistory = new DraftHistory(pageDocument(currentPage)); dirty = false;
            document.querySelector('#modal').close(); renderPage(); toast(adminT('تم نشر الصفحة بنجاح.'));
        }, 'primary full', !editable),
        currentPage.published_at ? action(adminT('إلغاء نشر الصفحة'), async () => {
            if (!await confirmAction(adminT('إخفاء الصفحة المنشورة عن الزوار؟'))) return;
            const result = await api(`/pages/${currentPage.id}/unpublish`, 'POST', { version: currentPage.version });
            // Unpublishing must not discard unsaved fields in this browser.
            currentPage.version = result.version; currentPage.published_at = null; currentPage.published_snapshot = null;
            document.querySelector('#modal').close(); studioRenderTree(); toast(adminT('تم إلغاء النشر، وتعديلات المحرر محفوظة في الجلسة الحالية.'));
        }, 'danger full', !editable) : null));
}

async function studioDuplicatePage() {
    if (dirty) await studioSave();
    window.newPage(currentPage);
}

window.newPage = function (source = null) {
    const data = { title: source ? source.title + adminT(' — نسخة') : '', slug: source ? source.slug + '-copy' : '', locale: source?.locale || 'ar', template: 'landing' };
    const choices = el('div', { class: 'template-library' });
    if (!source) Object.entries(schema.templates).forEach(([key, template]) => {
        const button = action('', () => {
            data.template = key; choices.querySelectorAll('button').forEach(item => item.classList.toggle('selected', item === button));
        }, 'template-card' + (key === data.template ? ' selected' : ''));
        button.append(studioWireframe(key === 'blank' ? 'text' : 'features'), el('strong', {}, template.label), el('small', {}, template.description)); choices.append(button);
    });
    dialog(source ? adminT('نسخة جديدة من الصفحة') : adminT('صفحة جديدة، بداية سهلة'), el('div', {},
        el('div', { class: 'fields-grid' }, field(adminT('عنوان الصفحة'), data.title, value => data.title = value), field(adminT('الرابط المختصر'), data.slug, value => data.slug = value),
            selectField(adminT('اللغة'), data.locale, schema.locales, value => data.locale = value)),
        source ? studioNote(adminT('سيتم نسخ المحتوى كمسودة مستقلة. الصفحة الأصلية لن تتغير.')) : choices,
        action(source ? adminT('إنشاء النسخة') : adminT('إنشاء وفتح الاستوديو ←'), async () => {
            if (!source && data.template === 'project' && data.slug && !data.slug.startsWith('project-')) data.slug = 'project-' + data.slug;
            const body = source ? { ...data, version: source.version } : data;
            const page = await api(source ? `/pages/${source.id}/duplicate` : '/pages', 'POST', body);
            dirty = false; document.querySelector('#modal').close(); await openPage(page.id);
        }, 'primary full', !editable)));
};

window.pages = async function () {
    const data = await api('/pages');
    const listing = el('div', { class: 'page-library' });
    const search = el('input', { type: 'search', placeholder: adminT('ابحث عن صفحة بالاسم أو الرابط…'), 'aria-label': adminT('البحث في الصفحات') }); search.value = studioFilter;
    const filters = el('div', { class: 'page-filters' });
    let contentLocale = '';
    const localeFilter = selectField(adminT('لغة المحتوى'), '', [['', adminT('كل اللغات')], ['ar', 'العربية'], ['en', 'English']], value => { contentLocale = value; draw(); }, false);
    function draw() {
        const matches = data.filter(page => {
            const state = publicationState(page).key;
            return (!contentLocale || page.locale === contentLocale) && (page.title + page.slug).toLowerCase().includes(studioFilter.toLowerCase()) &&
                (studioMode === 'all' || studioMode === 'live' && ['live', 'changed'].includes(state) || studioMode === state);
        });
        listing.replaceChildren(...matches.map(page => {
            const state = publicationState(page);
            return el('article', { class: 'page-tile' },
                el('div', { class: 'page-tile-art' }, el('span', { class: 'badge ' + state.key }, state.label), window.pagePreviewArt(page), el('span', { class: 'page-language' }, page.locale.toUpperCase())),
                el('div', { class: 'page-tile-info' }, el('h2', {}, page.title), el('span', { class: 'studio-url', dir: 'ltr' }, '/' + page.slug),
                    el('div', { class: 'page-tile-meta' }, el('span', {}, page.sections_count + adminT(' أقسام')), el('span', {}, adminT('آخر تعديل ') + new Date(page.updated_at).toLocaleDateString(adminLocale()))),
                    el('div', { class: 'actions' }, action(adminT('معاينة الصفحة'), () => window.previewPage(page)), action(adminT('فتح استوديو الصفحة ←'), () => openPage(page.id)))));
        }));
        if (!matches.length) listing.append(el('div', { class: 'empty' }, adminT('لا توجد صفحات تطابق البحث.')));
        window.mountPagePreviews(listing, matches);
    }
    [['all', adminT('كل الصفحات')], ['live', adminT('المنشورة')], ['draft', adminT('المسودات')], ['changed', adminT('تعديلات غير منشورة')]].forEach(([key, label]) => {
        const button = action(label, () => { studioMode = key; filters.querySelectorAll('button').forEach(item => item.classList.toggle('selected', item === button)); draw(); }, key === studioMode ? 'selected' : ''); filters.append(button);
    });
    search.addEventListener('input', () => { studioFilter = search.value; draw(); });
    draw();
    app.replaceChildren(heading(adminT('صفحات تصنع الانطباع الأول'), adminT('اختار الصفحة، عدّل محتواها، وشوف التغيير قبل النشر.'), [action(adminT('+ صفحة جديدة'), () => newPage(), 'primary', !editable)]),
        el('div', { class: 'page-library-toolbar' }, filters, localeFilter, search), listing);
};

window.overview = async function () {
    const [totals, pagesList] = await Promise.all([api('/overview'), api('/pages')]);
    const published = pagesList.filter(page => ['live', 'changed'].includes(publicationState(page).key)).length;
    const percentage = pagesList.length ? Math.round(published / pagesList.length * 100) : 0;
    const latest = [...pagesList].sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)).slice(0, 5);
    const attention = pagesList.filter(page => ['draft', 'changed'].includes(publicationState(page).key)).length;
    app.replaceChildren(
        el('div', { class: 'overview-kicker' }, el('span', {}, adminT('مساحة العمل')), el('span', {}, new Date().toLocaleDateString(adminLocale(), { day: 'numeric', month: 'long', year: 'numeric' }))),
        el('section', { class: 'overview-hero' },
            el('div', {}, el('span', { class: 'studio-eyebrow' }, 'YOUR BRAND. YOUR STORY.'), el('h1', {}, adminT('كل تفاصيل موقعك، تحت سيطرتك.')),
                el('p', {}, adminT('من أول عنوان لآخر زر. ابنِ صفحاتك، رتّب محتواها، وانشرها وقت ما تكون جاهزة.')),
                el('div', { class: 'actions' }, action(adminT('+ أنشئ صفحة جديدة'), () => newPage(), 'primary', !editable), action(adminT('استكشف صفحات الموقع ←'), () => screen('pages')))),
            el('div', { class: 'overview-art', 'aria-hidden': 'true' },
                el('div', { class: 'overview-art-page' }, studioWireframe('hero'), el('div', { class: 'art-lines' }, el('i'), el('i'), el('i'))),
                el('span', { class: 'art-tag art-tag-one' }, adminT('◩ محتوى يصنع الفرق')), el('span', { class: 'art-tag art-tag-two' }, adminT('✓ أنت تتحكم في كل التفاصيل')))),
        el('div', { class: 'overview-metrics' }, [
            ['▤', adminT('صفحات الموقع'), totals.pages, adminT('كل صفحاتك ومحتواها'), 'pages'],
            ['↗', adminT('صفحات منشورة'), totals.published, adminT('ظاهرة لزوار الموقع'), 'pages'],
            ['▧', adminT('ملفات المكتبة'), totals.media, adminT('صور وفيديوهات ومستندات'), 'media'],
            ['☷', adminT('طلبات جديدة'), totals.new_submissions, adminT('تواصل وطلبات تجربة'), 'submissions'],
        ].map(([icon, label, count, hint, target]) => {
            const tile = action('', () => screen(target), 'overview-metric');
            tile.append(el('span', { class: 'metric-icon' }, icon), el('span', { class: 'metric-label' }, label), el('strong', {}, count), el('small', {}, hint)); return tile;
        })),
        document.body.dataset.role === 'admin' ? window.analyticsPanel?.() : null,
        card(el('div', { class: 'overview-section-heading' }, el('div', {}, el('h2', {}, adminT('محتاج انتباهك')), el('p', {}, adminT('خطوات صغيرة تحافظ على موقعك جاهزًا.')))),
            el('div', { class: 'attention-actions' },
                attention ? action(adminT`${attention} صفحات تحتاج مراجعة المحتوى ←`, () => screen('pages')) : el('span', { class: 'badge live' }, adminT('كل الصفحات منشورة دون تغييرات معلقة')),
                totals.new_submissions ? action(adminT`${totals.new_submissions} طلبات جديدة تنتظر الرد ←`, () => screen('submissions'), 'primary') : el('span', { class: 'muted' }, adminT('لا توجد طلبات جديدة')),
                action(adminT('راجع نماذج التواصل وتفعيلها ←'), () => screen('forms')))),
        el('div', { class: 'overview-columns' },
            card(el('div', { class: 'overview-section-heading' }, el('div', {}, el('h2', {}, adminT('آخر ما اشتغلت عليه')), el('p', {}, adminT('ارجع لصفحتك وكمل من حيث توقفت.'))), action(adminT('كل الصفحات ←'), () => screen('pages'), 'small')),
                latest.length ? el('div', { class: 'recent-pages' }, latest.map(page => {
                    const state = publicationState(page);
                    return el('div', { class: 'recent-page' }, studioIcon(page.slug === 'home' ? 'hero' : 'text'),
                        el('div', { class: 'recent-page-name' }, el('strong', {}, page.title), el('small', {}, page.sections_count + adminT(' أقسام · ') + page.locale.toUpperCase())),
                        el('span', { class: 'badge ' + state.key }, state.label), action(adminT('تعديل ←'), () => openPage(page.id), 'small'));
                })) : el('div', { class: 'empty' }, adminT('ابدأ بإنشاء أول صفحة.'))),
            el('div', {}, card(el('span', { class: 'studio-eyebrow' }, 'PUBLISHING OVERVIEW'), el('h2', {}, adminT('رحلة محتواك للنشر')),
                el('div', { class: 'publication-ratio' }, el('strong', {}, percentage + '%'), el('span', {}, adminT('من صفحاتك منشور حاليًا'))),
                el('progress', { max: '100', value: String(percentage), 'aria-label': adminT('نسبة الصفحات المنشورة') }),
                el('p', { class: 'studio-hint' }, attention ? adminT`${attention} صفحات فيها مسودات أو تعديلات تنتظر المراجعة.` : adminT('كل صفحاتك الحالية منشورة، أو لسه لم تنشئ صفحات.')),
                action(adminT('راجع المحتوى ←'), () => screen('pages'), 'full')),
                card(el('h2', {}, adminT('لمستك في كل مكان')), el('p', { class: 'studio-hint' }, adminT('اللوجو، الألوان، القوائم وبيانات التواصل. عدّل هوية الموقع من مكان واحد.')),
                    action(adminT('افتح إعدادات الهوية ←'), () => screen('settings'), 'full')))));
};

const topbar = document.querySelector('.topbar');
topbar.append(el('div', { class: 'actions' }, action(adminT('كيف أبدأ؟'), () => dialog(adminT('من الفكرة للنشر في 3 خطوات'), el('div', { class: 'studio-guide' },
    [['01', adminT('اختار الصفحة'), adminT('ابدأ من صفحة موجودة أو اختار قالبًا لصفحة جديدة.')], ['02', adminT('خلّيها بصوتك'), adminT('اضغط على أي قسم في المعاينة، عدّل محتواه، وأضف صورك وروابطك.')], ['03', adminT('راجع، واحفظ، وانشر'), adminT('حفظ المسودة مستقل عن النشر. تقدر تتراجع وترجع لإصدار سابق.')]].map(([number, title, description]) => el('div', {}, el('span', {}, number), el('h3', {}, title), el('p', {}, description)))))),
    action(adminT('+ صفحة جديدة'), () => newPage(), 'primary', !editable)));
if (typeof schema !== 'undefined' && schema && currentScreen === 'overview' && !currentPage) overview().catch(error => toast(error.message, true));
