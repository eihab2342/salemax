'use strict';

window.appearanceScreen = async function (locale = 'ar') {
    const settingsData = await api('/settings/' + locale);
    if (currentScreen !== 'appearance') return;
    const value = { design: 'classic', mode: 'light', primary_color: '#e60046', secondary_color: '#e9e9ec', background_color: '#fafafa', text_color: '#171719', light_background_color: '#fafafa', light_text_color: '#171719', dark_background_color: '#141416', dark_text_color: '#f1f1f3', font_family: 'system', ...(Array.isArray(settingsData.theme) ? {} : settingsData.theme) };
    const presets = [
        ['Salemax', '#e60046', '#e9e9ec', '#fafafa', '#171719', 'light'],
        [adminT('أزرق احترافي'), '#2563eb', '#c8e4ff', '#f7faff', '#172e52', 'light'],
        [adminT('بنفسجي عصري'), '#7c3aed', '#e5d6ff', '#faf8ff', '#302046', 'light'],
        [adminT('وردي دافئ'), '#d64a76', '#f7d6b0', '#fffaf7', '#432b37', 'light'],
        [adminT('داكن تقني'), '#65c5ed', '#c8ec9d', '#141416', '#f1f1f3', 'dark'],
        [adminT('داكن بنفسجي'), '#b59cff', '#e3ccff', '#171321', '#ece6f7', 'dark'],
        [adminT('سينمائي داكن'), '#e60046', '#680313', '#0b0608', '#f6eef0', 'dark'],
        [adminT('سينمائي فاتح'), '#e60046', '#f6c9d1', '#fbf6f7', '#1b0f13', 'light'],
    ];
    const palettes = {
        classic: { mode: 'light', primary_color: '#e60046', secondary_color: '#e9e9ec', background_color: '#fafafa', text_color: '#171719', light_background_color: '#fafafa', light_text_color: '#171719', dark_background_color: '#141416', dark_text_color: '#f1f1f3', font_family: 'system' },
        cinematic: { mode: 'dark', primary_color: '#e60046', secondary_color: '#680313', background_color: '#0b0608', text_color: '#f6eef0', light_background_color: '#fbf6f7', light_text_color: '#1b0f13', dark_background_color: '#0b0608', dark_text_color: '#f6eef0', font_family: 'Alexandria' },
    };
    const designs = el('div', { class: 'appearance-designs', role: 'radiogroup', 'aria-label': adminT('تصميم الموقع') });
    const renderDesigns = () => designs.replaceChildren(...[
        ['classic', adminT('التصميم الكلاسيكي'), adminT('فاتح ونظيف وهادئ — التصميم الحالي لسيل ماكس.')],
        ['cinematic', adminT('التصميم السينمائي'), adminT('داكن وجريء: توهج متحرك، جزيئات، عناوين ضخمة، كروت زجاجية وشريط متحرك. يدعم الفاتح والداكن.')],
    ].map(([key, title, description]) => {
        const button = action('', () => {
            if (value.design === key) return;
            value.design = key; Object.assign(value, palettes[key]); dirty = true; renderDesigns(); renderFields(); renderPreview();
        }, 'appearance-design', !editable);
        button.setAttribute('role', 'radio'); button.setAttribute('aria-checked', String(value.design === key));
        button.append(el('span', { class: `appearance-design-art appearance-design-${key}`, 'aria-hidden': 'true' }, el('i'), el('i'), el('i'), el('b'), el('em')),
            el('span', { class: 'appearance-design-copy' }, el('strong', {}, title), el('small', {}, description)));
        return button;
    }));
    renderDesigns();
    const adminModes = el('div', { class: 'appearance-mode-options' });
    const renderModes = () => adminModes.replaceChildren(...[['light', adminT('فاتح')], ['dark', adminT('داكن')], ['system', adminT('حسب الجهاز')]].map(([mode, label]) => {
        const button = action(label, () => { window.adminAppearance.setMode(mode); renderModes(); }, 'appearance-mode');
        button.setAttribute('aria-pressed', String(window.adminAppearance.mode() === mode)); return button;
    }));
    renderModes();
    const adminColor = el('input', { type: 'color', value: window.adminAppearance.accent(), 'aria-label': adminT('اللون المميز للداشبورد'), oninput: event => window.adminAppearance.setAccent(event.target.value) });
    const adminSwatches = el('div', { class: 'appearance-swatches' }, ['#e60046', '#2563eb', '#7c3aed', '#d64a76', '#d17c28'].map(color => {
        const button = action('', () => { window.adminAppearance.setAccent(color); adminColor.value = color; }, 'appearance-swatch');
        button.style.setProperty('--swatch', color); button.setAttribute('aria-label', color); return button;
    }));
    const preview = el('div', { class: 'appearance-website-preview' });
    const fields = el('div', { class: 'appearance-color-fields' });
    const presetGrid = el('div', { class: 'appearance-presets' });
    const renderPreview = () => {
        preview.style.background = value.background_color; preview.style.color = value.text_color; preview.dataset.design = value.design;
        const primary = el('span', { class: 'appearance-preview-button' }, adminT('زر أساسي')); primary.style.background = value.primary_color;
        const rgb = [1, 3, 5].map(index => parseInt(value.primary_color.slice(index, index + 2), 16) / 255).map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
        primary.style.color = rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722 > .179 ? '#171719' : '#fff';
        const accent = el('div', { class: 'appearance-preview-accent' }, adminT('لون ثانوي للكروت والتفاصيل')); accent.style.background = value.secondary_color; accent.style.color = '#171719';
        preview.replaceChildren(el('div', { class: 'appearance-preview-nav' }, el('strong', {}, settingsData.brand?.name || 'Salemax'), el('span', {}, adminT('معاينة الألوان'))),
            el('h3', {}, adminT('هويتك البصرية تبدأ من هنا.')), el('p', {}, adminT('جرّب الألوان ثم احفظ لتطبيقها على الموقع.')), primary, accent);
    };
    const renderFields = () => {
        fields.replaceChildren(...[
            ['primary_color', adminT('اللون الأساسي')], ['secondary_color', adminT('اللون الثانوي')], ['background_color', adminT('الخلفية')], ['text_color', adminT('لون النص')],
            ['light_background_color', adminT('خلفية الوضع الفاتح')], ['light_text_color', adminT('نص الوضع الفاتح')], ['dark_background_color', adminT('خلفية الوضع الداكن')], ['dark_text_color', adminT('نص الوضع الداكن')],
        ].map(([key, label]) => {
            const picker = el('input', { type: 'color', value: value[key], disabled: !editable, 'aria-label': label });
            const hex = el('input', { type: 'text', value: value[key], dir: 'ltr', maxlength: 7, pattern: '#[0-9a-fA-F]{6}', disabled: !editable, 'aria-label': label + ' HEX' });
            picker.addEventListener('input', () => { value[key] = picker.value; hex.value = picker.value; hex.setCustomValidity(''); dirty = true; renderPreview(); });
            hex.addEventListener('input', () => { const valid = /^#[0-9a-f]{6}$/i.test(hex.value); hex.setCustomValidity(valid ? '' : adminT('اكتب لونًا مثل #2563eb')); if (valid) { value[key] = hex.value; picker.value = hex.value; dirty = true; renderPreview(); } });
            return el('label', {}, label, el('div', { class: 'appearance-color-control' }, picker, hex));
        }), selectField(adminT('مظهر الموقع'), value.mode, [['light', adminT('فاتح')], ['dark', adminT('داكن')]], next => { value.mode = next; const tones = palettes[value.design === 'cinematic' ? 'cinematic' : 'classic']; value.background_color = next === 'dark' ? tones.dark_background_color : tones.light_background_color; value.text_color = next === 'dark' ? tones.dark_text_color : tones.light_text_color; renderFields(); renderPreview(); }),
            selectField(adminT('الخط'), value.font_family, ['system', 'Alexandria', 'Cairo', 'Tajawal', 'Inter'], next => value.font_family = next));
    };
    presets.forEach(([name, primary, secondary, background, text, mode]) => {
        const button = action('', () => {
            Object.assign(value, { primary_color: primary, secondary_color: secondary, background_color: background, text_color: text, mode }); dirty = true; renderFields(); renderPreview();
        }, 'appearance-preset', !editable);
        button.append(el('span', { class: 'appearance-preset-colors' }, [primary, secondary, background, text].map(color => { const dot = el('i'); dot.style.background = color; return dot; })), el('strong', {}, name)); presetGrid.append(button);
    });
    renderFields(); renderPreview();
    const localeSelect = selectField(adminT('لغة إعدادات الموقع'), locale, schema.locales, async next => { if (!(await modified())) return false; dirty = false; window.appearanceScreen(next).catch(error => toast(error.message, true)); }, false);
    app.replaceChildren(heading(adminT('الثيم والألوان'), adminT('تحكم واضح في مظهر الداشبورد ومظهر الموقع من مكان واحد.')),
        card(el('div', { class: 'appearance-section-title' }, el('span', { class: 'appearance-step' }, '01'), el('div', {}, el('h2', {}, adminT('مظهر الداشبورد')), el('p', {}, adminT('تفضيلاتك الشخصية — تُحفظ تلقائيًا ولا تغيّر ألوان الموقع.')))), adminModes,
            el('div', { class: 'appearance-admin-colors' }, el('span', {}, adminT('اللون المميز للداشبورد')), adminColor, adminSwatches)),
        card(el('div', { class: 'appearance-section-title' }, el('span', { class: 'appearance-step' }, '02'), el('div', {}, el('h2', {}, adminT('مظهر الموقع للزوار')), el('p', {}, adminT('إعدادات مشتركة تظهر لكل الزوار بعد الحفظ.')))), localeSelect,
            el('h3', { class: 'appearance-subtitle' }, adminT('تصميم الموقع')), designs,
            el('h3', { class: 'appearance-subtitle' }, adminT('الألوان')), presetGrid, el('div', { class: 'appearance-editor' }, fields, preview),
            el('div', { class: 'appearance-save' }, action(adminT('حفظ ألوان وثيم الموقع'), async () => {
                const invalid = fields.querySelector('input:invalid'); if (invalid) { invalid.reportValidity(); return; }
                await api(`/settings/${locale}/theme`, 'PUT', { value }); dirty = false; toast(adminT('تم تطبيق ألوان وثيم الموقع. حدّث الموقع لرؤية النتيجة.'));
            }, 'primary', !editable), el('p', { class: 'studio-hint' }, adminT('ألوان الموقع مستقلة عن اختيار الدارك واللايت الخاص بالداشبورد.')))));
};
