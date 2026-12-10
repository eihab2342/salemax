/* Accessible asynchronous confirmation, independent of the editor's content dialog. */
(() => {
    let pending = false;
    window.confirmAction = (message, options = {}) => {
        if (pending) return Promise.resolve(false);
        pending = true;
        return new Promise(resolve => {
            const previousFocus = document.activeElement;
            const dialog = document.createElement('dialog');
            dialog.className = 'cms-confirm';
            dialog.setAttribute('role', 'alertdialog');
            dialog.setAttribute('aria-modal', 'true');
            dialog.setAttribute('aria-labelledby', 'cms-confirm-title');
            dialog.setAttribute('aria-describedby', 'cms-confirm-message');
            const danger = options.danger ?? /حذف|delete/i.test(message);
            dialog.dataset.tone = danger ? 'danger' : 'warning';
            const icon = document.createElement('div'); icon.className = 'cms-confirm-icon'; icon.setAttribute('aria-hidden', 'true');
            icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8v5m0 3h.01"/><path d="m10.3 3.8-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.2l-8-14a2 2 0 0 0-3.4 0Z"/></svg>';
            const title = document.createElement('h2'); title.id = 'cms-confirm-title'; title.textContent = options.title || adminT('تأكيد الإجراء');
            const description = document.createElement('p'); description.id = 'cms-confirm-message'; description.textContent = message;
            const close = document.createElement('button'); close.type = 'button'; close.className = 'cms-confirm-close'; close.textContent = '×'; close.setAttribute('aria-label', adminT('إلغاء'));
            const actions = document.createElement('div'); actions.className = 'cms-confirm-actions';
            const cancel = document.createElement('button'); cancel.type = 'button'; cancel.className = 'cms-confirm-cancel'; cancel.textContent = options.cancelLabel || adminT('إلغاء'); cancel.autofocus = true;
            const accept = document.createElement('button'); accept.type = 'button'; accept.className = 'cms-confirm-accept'; accept.textContent = options.confirmLabel || (danger ? adminT('تأكيد الحذف') : adminT('متابعة'));
            actions.append(cancel, accept); dialog.append(close, icon, title, description, actions);
            let settled = false;
            const finish = result => {
                if (settled) return; settled = true;
                dialog.close(); dialog.remove(); pending = false;
                resolve(result);
                requestAnimationFrame(() => { if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true }); });
            };
            close.addEventListener('click', () => finish(false)); cancel.addEventListener('click', () => finish(false)); accept.addEventListener('click', () => finish(true));
            dialog.addEventListener('cancel', event => { event.preventDefault(); finish(false); });
            dialog.addEventListener('close', () => finish(false));
            dialog.addEventListener('click', event => {
                if (event.target !== dialog) return;
                const rect = dialog.getBoundingClientRect();
                if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) finish(false);
            });
            document.body.append(dialog); dialog.showModal(); cancel.focus({ preventScroll: true });
        });
    };
})();
