'use strict';

window.imageField = function (title, initialValue, change) {
    let timer, currentImage, loadedUrl = '';
    const container = el('div', { class: 'image-field' });
    const caption = el('p', { class: 'image-field-status', role: 'status', 'aria-live': 'polite' });
    const preview = el('button', { type: 'button', class: 'image-field-preview', disabled: true, 'aria-label': adminT('تكبير الصورة') });
    const placeholder = () => el('span', { class: 'image-field-placeholder' }, el('span', { 'aria-hidden': 'true' }, '▧'), el('span', {}, adminT('معاينة الصورة')));
    const update = (value, immediately = false) => {
        clearTimeout(timer);
        loadedUrl = ''; currentImage = null; preview.disabled = true; preview.replaceChildren(placeholder());
        remove.disabled = !editable || !value;
        const url = String(value || '').trim();
        caption.classList.remove('is-error');
        if (!url) { caption.textContent = adminT('اختر صورة من المكتبة أو أدخل رابطها لمعاينتها.'); return; }
        if (!/^(https?:\/\/|\/(?!\/))/i.test(url) || /[\\\u0000-\u0020]/u.test(url)) {
            caption.textContent = adminT('استخدم رابط صورة http/https أو مسارًا داخليًا.'); caption.classList.add('is-error'); return;
        }
        caption.textContent = adminT('جاري تحميل الصورة…');
        const load = () => {
            const img = el('img', { alt: title, decoding: 'async', referrerpolicy: 'no-referrer' }); currentImage = img;
            img.addEventListener('load', () => {
                if (currentImage !== img) return;
                loadedUrl = url; preview.disabled = false; preview.replaceChildren(img);
                caption.textContent = `${img.naturalWidth} × ${img.naturalHeight} px`;
            }, { once: true });
            img.addEventListener('error', () => {
                if (currentImage !== img) return;
                caption.textContent = adminT('تعذر عرض الصورة. راجع الرابط أو اختر صورة أخرى.'); caption.classList.add('is-error');
            }, { once: true });
            img.src = url;
        };
        if (immediately) load(); else timer = setTimeout(load, 250);
    };
    const label = field(title, initialValue, value => { change(value); update(value); }, 'text', { dir: 'ltr', autocomplete: 'off' });
    const input = label.querySelector('input');
    const remove = el('button', { type: 'button', class: 'small image-field-remove', disabled: !editable, onclick: () => { input.value = ''; change(''); dirty = true; update('', true); } }, adminT('إزالة الصورة'));
    const picker = action(adminT('اختيار من المكتبة'), () => pickMedia(media => { input.value = media.url; change(media.url); dirty = true; update(media.url, true); }), 'small', !editable);
    preview.addEventListener('click', () => { if (loadedUrl) window.previewImage(loadedUrl, title); });
    container.append(label, el('div', { class: 'image-field-actions' }, picker, remove), preview, caption);
    update(initialValue, true);
    return container;
};

window.previewImage = function (url, title) {
    let viewer = document.querySelector('#image-lightbox');
    if (!viewer) {
        viewer = el('dialog', { id: 'image-lightbox', class: 'image-lightbox' }); document.body.append(viewer);
        viewer.addEventListener('click', event => {
            if (event.target !== viewer) return;
            const box = viewer.getBoundingClientRect();
            if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
        });
        viewer.addEventListener('close', () => viewer.replaceChildren());
    }
    const close = el('button', { type: 'button', autofocus: true, onclick: () => viewer.close() }, adminT('إغلاق'));
    viewer.setAttribute('aria-label', title || adminT('معاينة الصورة'));
    viewer.replaceChildren(el('div', { class: 'image-lightbox-heading' }, el('h2', {}, title || adminT('معاينة الصورة')), close),
        el('div', { class: 'image-lightbox-body' }, el('img', { src: url, alt: title || '', referrerpolicy: 'no-referrer' })));
    if (!viewer.open) viewer.showModal();
};
