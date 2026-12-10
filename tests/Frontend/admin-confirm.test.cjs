const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
class Node extends EventTarget {
    constructor(tag) { super(); this.tag = tag; this.children = []; this.dataset = {}; this.isConnected = true; }
    setAttribute(key, value) { this[key] = value; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    focus() { this.focused = true; }
    showModal() { this.open = true; }
    close() { this.open = false; this.dispatchEvent(new Event('close')); }
    remove() { this.isConnected = false; }
    getBoundingClientRect() { return { left: 10, right: 200, top: 10, bottom: 200 }; }
}
const source = fs.readFileSync(path.join(__dirname, '../../public/admin-confirm.js'), 'utf8');
function setup() {
    const body = new Node('body'), focus = new Node('button');
    const context = vm.createContext({ window: {}, document: { body, activeElement: focus, createElement: tag => new Node(tag) }, adminT: key => key, requestAnimationFrame: fn => fn() });
    vm.runInContext(source, context);
    return { context, body, confirm: context.window.confirmAction };
}
test('confirmation waits for a decision and accepts only the explicit continue button', async () => {
    const { body, confirm } = setup(); let completed = false;
    const answer = confirm('Leave?').then(value => { completed = true; return value; });
    await Promise.resolve(); assert.equal(completed, false);
    const dialog = body.children[0]; assert.equal(dialog.role, 'alertdialog');
    dialog.children.at(-1).children[1].dispatchEvent(new Event('click'));
    assert.equal(await answer, true); assert.equal(dialog.isConnected, false);
});
test('cancel and Escape both keep editing; simultaneous actions cannot bypass the dialog', async () => {
    const { body, confirm } = setup(); const answer = confirm('Unsaved');
    assert.equal(await confirm('Another action'), false);
    body.children[0].dispatchEvent(new Event('cancel', { cancelable: true }));
    assert.equal(await answer, false);
    const next = confirm('Next'); body.children.at(-1).children.at(-1).children[0].dispatchEvent(new Event('click'));
    assert.equal(await next, false);
});
test('an asynchronous selector cancellation restores the original value without marking content dirty', async () => {
    const { context } = setup();
    Object.assign(context, { editable: true, dirty: false, toast: () => {}, el: (tag, attrs, ...children) => { const node = new Node(tag); Object.assign(node, attrs); node.append(...children); return node; } });
    context.document.querySelector = () => null;
    const admin = fs.readFileSync(path.join(__dirname, '../../public/admin.js'), 'utf8');
    vm.runInContext(admin.slice(admin.indexOf('function selectField('), admin.indexOf('function heading(')), context);
    let decide;
    const change = () => new Promise(resolve => { decide = resolve; });
    const label = context.selectField('Language', 'ar', ['ar', 'en'], change, false), select = label.children[1];
    select.value = 'en'; select.dispatchEvent(new Event('change')); assert.equal(select.disabled, true);
    decide(false); await new Promise(resolve => setImmediate(resolve));
    assert.equal(select.value, 'ar'); assert.equal(select.disabled, false); assert.equal(context.dirty, false);
});
