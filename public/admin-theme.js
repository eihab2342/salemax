/* UI preference only; this does not change the public website theme. */
(() => {
    const root = document.documentElement;
    const system = matchMedia('(prefers-color-scheme: dark)');
    let saved;
    try { saved = localStorage.getItem('salemax.admin.theme'); } catch {}
    const apply = mode => {
        root.dataset.theme = mode;
        root.classList.toggle('dark', mode === 'dark');
        document.querySelectorAll('.theme-toggle').forEach(button => {
            button.textContent = mode === 'dark' ? adminT('☀ الوضع الفاتح') : adminT('☾ الوضع الداكن');
            button.setAttribute('aria-pressed', String(mode === 'dark'));
        });
    };
    const setMode = mode => {
        saved = mode === 'dark' || mode === 'light' ? mode : null;
        try { if (saved) localStorage.setItem('salemax.admin.theme', saved); else localStorage.removeItem('salemax.admin.theme'); } catch {}
        apply(saved || (system.matches ? 'dark' : 'light'));
    };
    const setAccent = (color, persist = true) => {
        if (!/^#[0-9a-f]{6}$/i.test(color)) return;
        root.dataset.adminAccent = color;
        root.style.setProperty('--admin-accent', color);
        root.style.setProperty('--accent', color);
        const rgb = [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16) / 255).map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
        root.style.setProperty('--admin-accent-ink', rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722 > .179 ? '#13252a' : '#fff');
        if (persist) { try { localStorage.setItem('salemax.admin.accent', color); } catch {} }
    };
    setAccent('#e60046', false);
    try { const accent = localStorage.getItem('salemax.admin.accent'); if (accent && accent !== '#236452') setAccent(accent, false); } catch {}
    window.adminAppearance = { setMode, setAccent, mode: () => saved || 'system', accent: () => root.dataset.adminAccent || '#e60046' };
    apply(saved === 'dark' || saved === 'light' ? saved : system.matches ? 'dark' : 'light');
    system.addEventListener('change', () => { if (!saved) apply(system.matches ? 'dark' : 'light'); });
    document.addEventListener('DOMContentLoaded', () => {
        apply(root.dataset.theme);
        document.querySelectorAll('.theme-toggle').forEach(button => button.addEventListener('click', () => {
            setMode(root.dataset.theme === 'dark' ? 'light' : 'dark');
        }));
    });
    window.addEventListener('storage', event => { if (event.key === 'salemax.admin.theme') { saved = event.newValue; apply(saved === 'dark' ? 'dark' : saved === 'light' ? 'light' : system.matches ? 'dark' : 'light'); } });
})();
