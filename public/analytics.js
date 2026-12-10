'use strict';

window.analyticsPanel = function () {
    const root = el('section', { class: 'card analytics-panel', 'aria-label': adminT('إحصائيات الموقع') });
    const body = el('div', { class: 'analytics-body', 'aria-live': 'polite' });
    let days = 30, serial = 0;
    const period = el('select', { 'aria-label': adminT('الفترة الزمنية للإحصائيات'), onchange: event => { days = Number(event.target.value); load(); } },
        [7, 30, 90].map(value => el('option', { value }, adminT`آخر ${value} يومًا`)));
    period.value = String(days);
    const refresh = action(adminT('تحديث ↻'), () => load(), 'small');
    root.append(el('div', { class: 'analytics-heading' }, el('div', {}, el('span', { class: 'studio-eyebrow' }, 'WEBSITE PULSE'), el('h2', {}, adminT('نبض موقعك')), el('p', {}, adminT('الزيارات الفعلية، في صورة أوضح.'))),
        el('div', { class: 'actions' }, period, refresh)), body,
        el('p', { class: 'analytics-footnote' }, adminT('الزائر الفريد تقدير لمتصفح مجهول، وليس شخصًا مؤكّدًا. تُستبعد المعاينات والروبوتات المعروفة وطلبات عدم التتبع. يبدأ العد من تفعيل الإضافة؛ لا توجد بيانات تاريخية مستوردة. توقيت القاهرة.')));
    const trend = (current, previous) => previous ? adminT`${current >= previous ? '↑' : '↓'} ${Math.abs(Math.round((current - previous) / previous * 100))}% مقارنة بالفترة السابقة` : adminT('لا توجد فترة سابقة للمقارنة');
    const grouped = (title, rows, key, labels = {}) => {
        const total = rows.reduce((sum, row) => sum + Number(row.views), 0);
        return el('div', { class: 'analytics-ranking' }, el('h3', {}, title), rows.length ? rows.map(row => el('div', { class: 'analytics-rank' },
            el('div', {}, el('span', { dir: key === 'device' ? 'rtl' : 'ltr' }, labels[row[key]] || row[key]), el('strong', {}, Number(row.views).toLocaleString(adminLocale()))),
            el('progress', { value: row.views, max: total || 1, 'aria-label': labels[row[key]] || row[key] }))) : el('p', { class: 'muted' }, adminT('لسه مفيش زيارات مسجلة في الفترة دي.')));
    };
    async function load() {
        const request = ++serial;
        body.setAttribute('aria-busy', 'true');
        body.replaceChildren(el('p', { class: 'muted' }, adminT('جاري قراءة إحصائيات الموقع…')));
        try {
            const data = await api('/analytics?days=' + days);
            if (request !== serial || !root.isConnected) return;
            const cards = [
                [adminT('مشاهدات الصفحات'), data.views, trend(data.views, data.previous_views)],
                [adminT('زوار فريدون'), data.visitors, trend(data.visitors, data.previous_visitors)],
                [adminT('مشاهدات اليوم'), data.today, adminT('حسب توقيت القاهرة')],
                [adminT('نشط خلال آخر 5 دقائق'), data.active, adminT('متصفحات أرسلت مشاهدة مؤخرًا')],
            ];
            const max = Math.max(1, ...data.series.map(day => day.views));
            const chart = el('div', { class: 'analytics-chart', role: 'img', 'aria-label': adminT('مشاهدات الصفحات يوميًا؛ القيم التفصيلية في الجدول التالي') }, data.series.map(day => {
                const bar = el('span', { title: adminT`${day.date}: ${day.views} مشاهدة`, class: day.views ? '' : 'empty-bar' });
                bar.style.height = Math.max(2, day.views / max * 100) + '%'; return bar;
            }));
            body.replaceChildren(el('div', { class: 'analytics-totals' }, cards.map(([label, count, caption]) => el('div', {}, el('span', {}, label), el('strong', {}, Number(count).toLocaleString(adminLocale())), el('small', {}, caption)))),
                el('div', { class: 'analytics-chart-heading' }, el('h3', {}, adminT('حركة الزيارات')), el('span', {}, `${data.series[0].date} — ${data.series.at(-1).date}`)), chart,
                el('details', { class: 'analytics-table' }, el('summary', {}, adminT('عرض الأرقام يومًا بيوم')), table([adminT('التاريخ'), adminT('المشاهدات'), adminT('الزوار')], data.series.map(day => [day.date, day.views, day.visitors]))),
                el('div', { class: 'analytics-breakdown' }, grouped(adminT('أكثر الصفحات زيارة'), data.pages, 'path'), grouped(adminT('مصادر الزيارات'), data.sources, 'source', { direct: adminT('مباشر / داخل الموقع') }), grouped(adminT('الأجهزة'), data.devices, 'device', { desktop: adminT('كمبيوتر'), mobile: adminT('موبايل'), tablet: adminT('تابلت') })));
        } catch (error) {
            if (request === serial && root.isConnected) body.replaceChildren(el('div', { class: 'error' }, error.message), action(adminT('إعادة المحاولة'), load));
        } finally { if (request === serial) body.removeAttribute('aria-busy'); }
    }
    // Allow the panel to be attached before the initial asynchronous request finishes.
    queueMicrotask(load);
    return root;
};
