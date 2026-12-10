(() => {
    const language = document.documentElement.lang === 'en' ? 'en' : 'ar';
    const messages = window.adminMessages || {};
    window.adminLocale = () => language === 'en' ? 'en-GB' : 'ar-EG';
    window.adminT = (key, ...values) => {
        const tagged = Array.isArray(key);
        const original = tagged ? key.map((part, i) => part + (i < values.length ? `{${i}}` : '')).join('') : String(key);
        const translated = language === 'en' ? messages[original] || original : original;
        return tagged ? translated.replace(/\{(\d+)\}/g, (_, index) => String(values[Number(index)] ?? '')) : translated;
    };
    window.adminCode = (code, group) => {
        const labels = {
            role: { admin: 'مدير الموقع', editor: 'محرر المحتوى', viewer: 'مشاهد' },
            status: { new: 'جديد', in_progress: 'قيد المتابعة', closed: 'مغلق', spam: 'غير مرغوب' },
            action: { created: 'تم الإنشاء', updated: 'تم التعديل', deleted: 'تم الحذف', uploaded: 'تم الرفع', duplicated: 'تم النسخ', published: 'تم النشر', unpublished: 'تم إلغاء النشر', restored: 'تم الاسترجاع', login: 'تسجيل الدخول', before_update: 'قبل التعديل', before_restore: 'قبل الاسترجاع' },
            subject: { Page: 'الصفحة', User: 'المستخدم', Media: 'الملفات', SiteSetting: 'مجموعة الإعدادات', ContactForm: 'النموذج', FormSubmission: 'الطلبات الواردة' },
        };
        const key = group === 'subject' ? String(code || '').split('\\').pop() : code;
        return window.adminT(labels[group]?.[key] || code || '—');
    };
    document.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('.language-toggle').forEach(button => button.addEventListener('click', async () => {
            if (typeof window.modified === 'function' && !(await window.modified())) return;
            window.clearPendingChanges?.();
            const next = language === 'en' ? 'ar' : 'en';
            document.cookie = `cms_ui_locale=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
            location.reload();
        }));
    });
})();
