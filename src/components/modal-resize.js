/** Optional right-edge handle. A centred frame grows equally on both sides. */
export function modalResize(dialog, options) {
    const handle = document.createElement('div');
    handle.className = 'modal-resize';
    handle.setAttribute('part', 'resize');
    handle.tabIndex = 0;
    handle.setAttribute('role','separator');
    handle.setAttribute('aria-orientation','vertical');
    handle.setAttribute('aria-label','Resize modal');
    handle.title = 'Drag or use Left and Right. Double-click to reset.';
    dialog.append(handle);
    let preferred, drag;
    const controller = new AbortController();
    const {signal} = controller;
    const key = options.resizeKey;
    if (key) {
        try { preferred = Number(localStorage.getItem(key)) || undefined; } catch {}
    }
    function bounds() {
        const max = Math.max(1, Math.min(Math.floor(innerWidth * .9), Number(options.maxResizeSize) || Infinity));
        return {min:Math.min(max, Math.max(1, Number(options.minResizeSize) || 280)), max};
    }
    function width() {
        return dialog.offsetWidth || parseFloat(dialog.style.width) || 400;
    }
    function apply() {
        const {min,max} = bounds();
        const value = Math.round(Math.min(max, Math.max(min, preferred || width())));
        dialog.style.boxSizing = 'border-box';
        dialog.style.minWidth = min + 'px';
        dialog.style.maxWidth = preferred ? max + 'px' : 'min(var(--dm-modal-width, 600px), ' + max + 'px)';
        if (preferred) dialog.style.width = value + 'px';
        handle.setAttribute('aria-valuemin', String(min));
        handle.setAttribute('aria-valuemax', String(max));
        handle.setAttribute('aria-valuenow', String(value));
        handle.setAttribute('aria-valuetext', value + ' pixels wide');
    }
    function save() {
        if (!key) return;
        try {
            if (preferred) localStorage.setItem(key, String(preferred));
            else localStorage.removeItem(key);
        } catch { /* Storage is optional. */ }
    }
    function set(value) {
        const {min,max} = bounds();
        preferred = Math.round(Math.min(max, Math.max(min, value)));
        apply();
    }
    function reset() {
        preferred = undefined;
        dialog.style.removeProperty('width');
        apply();
        save();
    }
    function finish(event) {
        if (!drag || (event && event.pointerId !== drag.id)) return;
        const id = drag.id;
        drag = null;
        if (handle.hasPointerCapture?.(id)) handle.releasePointerCapture(id);
        save();
    }
    handle.addEventListener('pointerdown', event => {
        if (event.button !== 0 || drag) return;
        event.preventDefault();
        drag = {id:event.pointerId, x:event.clientX, width:width()};
        handle.setPointerCapture?.(event.pointerId);
    }, {signal});
    handle.addEventListener('pointermove', event => {
        if (drag && drag.id === event.pointerId) set(drag.width + 2 * (event.clientX - drag.x));
    }, {signal});
    for (const name of ['pointerup','pointercancel','lostpointercapture']) handle.addEventListener(name, finish, {signal});
    handle.addEventListener('dblclick', reset, {signal});
    handle.addEventListener('keydown', event => {
        const step = event.shiftKey ? 96 : 32;
        const {min,max} = bounds();
        const sizes = {ArrowLeft:width()-step, ArrowRight:width()+step, Home:min, End:max};
        if (!Object.hasOwn(sizes,event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        set(sizes[event.key]);
        save();
    }, {signal});
    window.addEventListener('resize', apply, {signal});
    return {apply, reset, finish, destroy() { finish(); controller.abort(); handle.remove(); }};
}
