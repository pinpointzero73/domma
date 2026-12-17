// Modals and slideovers share keyboard order. Dialogs handle Escape earlier,
// during window capture. Preserve the site's own layer styles when unstacking.
const stack = [];
let overflow;

function escape(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.repeat) return;
    const panel = topPanel();
    if (!panel) return;
    const {keyboard, closeOnEscape} = panel.options;
    if ([keyboard, closeOnEscape].some(value => value === false || value === 'false')) return;
    event.preventDefault();
    panel.close();
}

function layout() {
    const slides = stack.some(layer => layer.slide);
    if (slides && overflow === undefined) {
        overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
    } else if (!slides && overflow !== undefined) {
        document.body.style.overflow = overflow;
        overflow = undefined;
    }
    stack.forEach(({node, backdrop, original}, index) => {
        // Leave the dialog layer at 10000 free, including above a nested modal.
        const level = slides ? 9999 - 2 * (stack.length - 1 - index) : 1050 + index * 10;
        node.style.zIndex = stack.length > 1 ? String(level) : original;
        if (backdrop) backdrop.style.zIndex = String(level - 1);
    });
    if (!stack.length) document.removeEventListener('keydown', escape);
}

export function topPanel() {
    for (const {panel, node} of [...stack]) {
        if (!node.isConnected) leavePanel(panel);
    }
    return stack.at(-1)?.panel;
}

export function enterPanel(panel, slide = false) {
    topPanel();
    message(panel, '');
    const node = panel._host || panel.element;
    stack.push({panel, node, slide, original:node.style.zIndex, backdrop:slide ? panel._backdrop : null});
    document.addEventListener('keydown', escape);
    layout();
}

export function leavePanel(panel) {
    const i = stack.findIndex(layer => layer.panel === panel);
    if (i < 0) return;
    const [layer] = stack.splice(i, 1);
    layer.node.style.zIndex = layer.original;
    layout();
}

function message(panel, text) {
    const container = panel._dialog || panel.element;
    let box = container.querySelector(':scope > [data-panel-error]');
    if (!text && !box) return;
    if (!box) {
        box = document.createElement('div');
        box.dataset.panelError = '';
        box.setAttribute('role','alert');
        box.style.cssText = 'padding:.75rem 1rem;overflow-wrap:anywhere;color:var(--dm-danger,#b91c1c)';
        container.append(box);
    }
    box.hidden = !text;
    box.textContent = text || '';
}

// Each operation owns its state. An old completion cannot close a new panel.
export function cancelAction(panel) {
    panel._pending?.restore();
}

export async function runAction(panel, task, close = false, button, label) {
    if (!panel._isOpen || panel._pending || panel._destroyed) return false;
    message(panel, '');
    const host = panel.element;
    const busy = host.getAttribute('aria-busy');
    const text = button?.textContent;
    const pending = {
        restore() {
            if (panel._pending !== pending) return;
            panel._pending = null;
            if (busy === null) host.removeAttribute('aria-busy');
            else host.setAttribute('aria-busy', busy);
            if (button) {
                button.disabled = false;
                button.textContent = text;
            }
        }
    };
    panel._pending = pending;
    host.setAttribute('aria-busy','true');
    if (button) {
        button.disabled = true;
        button.textContent = label || 'Working…';
    }
    let result;
    try {
        result = await task(panel);
    } catch (error) {
        if (panel._pending !== pending) return false;
        pending.restore();
        message(panel, panel.options.errorText || 'Could not complete the action. Please try again.');
        panel._fire('actionError', error, panel);
        if (topPanel() === panel) button?.focus();
        return false;
    }
    if (panel._pending !== pending) return false;
    pending.restore();
    if (result === false) return false;
    if (close) panel.close();
    return true;
}

// Keep close() chainable and synchronous unless the option returns a promise.
// A synchronous listener or cancelable DOM event can still veto the close.
export function requestClose(panel, finish) {
    if (panel._forceClose) {
        cancelAction(panel);
        finish();
        return;
    }
    if (panel._pending || panel._checkingClose) return;
    panel._checkingClose = true;
    let answer, allowed;
    try {
        const handler = panel._optionFor('beforeclose');
        if (typeof handler === 'function') answer = handler.call(panel.options, panel);
        allowed = panel._emit('beforeclose', panel);
    } finally {
        panel._checkingClose = false;
    }
    if (answer?.then) {
        runAction(panel, () => answer).then(ok => {
            if (ok && allowed && panel._isOpen && !panel._destroyed) finish();
        });
    } else if (allowed && answer !== false && !panel._destroyed) finish();
}
