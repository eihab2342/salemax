'use strict';

(() => {
    const links = new Map();
    async function previewLink(page) {
        const key = page.id + ':' + page.updated_at;
        const cached = links.get(key);
        if (cached && cached.until > Date.now()) return cached.url;
        const result = await api(`/pages/${page.id}/preview-link`);
        const url = new URL(result.url);
        if (!['https:', 'http:'].includes(url.protocol)) throw new Error(adminT('تعذر تحميل المعاينة.'));
        links.set(key, { url: url.href, until: Date.now() + 45 * 60 * 1000 });
        return url.href;
    }
    function fit(frame, stage, width, thumbnail) {
        const scale = Math.min(1, stage.clientWidth / width);
        if (!scale) return;
        frame.style.width = width + 'px';
        frame.style.height = (thumbnail ? 950 : Math.max(400, stage.clientHeight / scale)) + 'px';
        frame.style.transform = 'none';
        frame.style.zoom = String(scale);
        frame.style.left = Math.max(0, (stage.clientWidth - width * scale) / 2) + 'px';
    }
    window.pagePreviewArt = page => el('button', { type: 'button', class: 'page-preview-art', 'data-preview-page': page.id, 'aria-label': adminT('معاينة الصفحة') + ': ' + page.title, onclick: () => window.previewPage(page) },
        el('span', { class: 'page-preview-stage', 'aria-hidden': 'true' }),
        el('span', { class: 'page-preview-status' }, adminT('جاري تحميل المعاينة…')),
        el('span', { class: 'page-preview-zoom' }, adminT('تكبير المعاينة ↗')));

    window.mountPagePreviews = (root, pages) => {
        window.pagePreviewCleanup?.();
        let disposed = false, loading = 0;
        const pending = [], records = new Map();
        const byId = new Map(pages.map(page => [String(page.id), page]));
        const resize = new ResizeObserver(entries => entries.forEach(({ target }) => { const record = records.get(target); if (record?.frame) fit(record.frame, record.stage, 1440, true); }));
        const pump = () => {
            while (!disposed && loading < 2 && pending.length) {
                const record = pending.shift();
                if (!record.visible || record.frame || record.busy || !record.card.isConnected) continue;
                load(record);
            }
        };
        const clear = record => {
            record.generation = (record.generation || 0) + 1;
            clearTimeout(record.timer);
            record.frame?.remove(); record.frame = null;
            if (record.busy) { record.busy = false; loading--; }
        };
        const load = async record => {
            const generation = record.generation = (record.generation || 0) + 1;
            record.busy = true; loading++;
            record.timer = setTimeout(() => fail(record), 30000);
            record.status.hidden = false; record.status.textContent = adminT('جاري تحميل المعاينة…');
            try {
                const url = await previewLink(record.page);
                if (record.generation !== generation) return;
                if (disposed || !record.visible || !record.card.isConnected) { clear(record); pump(); return; }
                record.origin = new URL(url).origin;
                record.frame = el('iframe', { src: url, title: record.page.title, tabindex: '-1', 'aria-hidden': 'true', referrerpolicy: 'no-referrer', sandbox: 'allow-scripts allow-same-origin' });
                record.stage.replaceChildren(record.frame); fit(record.frame, record.stage, 1440, true);
                clearTimeout(record.timer);
                record.timer = setTimeout(() => fail(record), 30000);
            } catch { if (!disposed && record.generation === generation) fail(record); }
        };
        const fail = record => {
            clear(record);
            record.status.hidden = false; record.status.textContent = adminT('تعذر تحميل الصورة المصغرة. اضغط لفتح المعاينة.');
            pump();
        };
        const receive = event => {
            for (const record of records.values()) {
                if (!record.frame || event.source !== record.frame.contentWindow || event.origin !== record.origin || event.data?.type !== 'salemax:ready') continue;
                clearTimeout(record.timer);
                record.frame.contentWindow.postMessage({ type: 'salemax:motion', value: { enabled: false } }, record.origin);
                record.status.hidden = true;
                if (record.busy) { record.busy = false; loading--; pump(); }
                break;
            }
        };
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                const record = records.get(entry.target); record.visible = entry.isIntersecting;
                if (record.visible && !record.frame && !record.busy) pending.push(record);
                else if (!record.visible) clear(record);
            }); pump();
        }, { rootMargin: '80px' });
        root.querySelectorAll('[data-preview-page]').forEach(card => {
            const record = { card, page: byId.get(card.dataset.previewPage), stage: card.querySelector('.page-preview-stage'), status: card.querySelector('.page-preview-status'), visible: false, busy: false, frame: null };
            records.set(card, record); observer.observe(card); resize.observe(card);
        });
        window.addEventListener('message', receive);
        window.pagePreviewCleanup = () => { disposed = true; observer.disconnect(); resize.disconnect(); window.removeEventListener('message', receive); records.forEach(clear); window.pagePreviewCleanup = null; };
    };

    window.previewPage = async page => {
        const modal = el('dialog', { class: 'page-preview-modal', 'aria-label': adminT('معاينة الصفحة') + ': ' + page.title });
        let frame, origin = '', disposed = false, timer;
        let width = 1440;
        const stage = el('div', { class: 'page-full-preview-stage' });
        const status = el('p', { class: 'page-preview-status', role: 'status' }, adminT('جاري تحميل المعاينة…'));
        const receive = event => { if (frame && event.source === frame.contentWindow && event.origin === origin && event.data?.type === 'salemax:ready') { clearTimeout(timer); status.hidden = true; } };
        const observer = new ResizeObserver(() => { if (frame) fit(frame, stage, width, false); }); observer.observe(stage);
        modal.addEventListener('close', () => { disposed = true; clearTimeout(timer); observer.disconnect(); window.removeEventListener('message', receive); modal.remove(); });
        const close = action(adminT('إغلاق'), () => modal.close());
        const sizes = el('div', { class: 'actions' });
        [[1440, adminT('كمبيوتر')], [820, adminT('تابلت')], [390, adminT('موبايل')]].forEach(([size, label]) => {
            const button = action(label, () => { width = size; if (frame) fit(frame, stage, width, false); sizes.querySelectorAll('button').forEach(node => node.setAttribute('aria-pressed', String(node === button))); });
            button.setAttribute('aria-pressed', String(size === width)); sizes.append(button);
        });
        const retry = action(adminT('إعادة تحميل المعاينة'), () => { modal.close(); return window.previewPage(page); });
        modal.append(el('header', { class: 'page-preview-modal-header' }, el('div', {}, el('strong', {}, page.title), el('small', {}, adminT('معاينة المسودة الحالية · لا تنشر أي تعديلات'))), sizes, close), el('div', { class: 'page-preview-modal-body' }, stage, status), el('footer', { class: 'actions' }, retry, action(adminT('فتح استوديو الصفحة ←'), async () => { modal.close(); await openPage(page.id); }, 'primary')));
        document.body.append(modal); modal.showModal(); window.addEventListener('message', receive);
        try {
            const url = await previewLink(page);
            if (disposed) return;
            origin = new URL(url).origin;
            frame = el('iframe', { src: url, title: adminT('معاينة الصفحة') + ': ' + page.title, referrerpolicy: 'no-referrer', sandbox: 'allow-scripts allow-same-origin' });
            stage.append(frame); fit(frame, stage, width, false);
            timer = setTimeout(() => { status.hidden = false; status.textContent = adminT('تعذر تحميل المعاينة. حاول إعادة التحميل.'); }, 30000);
        } catch (error) { if (!disposed) status.textContent = error.message; }
    };
})();
