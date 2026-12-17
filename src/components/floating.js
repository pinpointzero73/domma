// Coordinates of fixed overlays are relative to the layout viewport. The visible
// rectangle can be smaller and offset after pinch zoom or a mobile keyboard.
export function visibleRect() {
    const view = window.visualViewport;
    const root = document.documentElement;
    const width = Math.min(view?.width || Infinity, root.clientWidth || window.innerWidth);
    const height = Math.min(view?.height || Infinity, root.clientHeight || window.innerHeight);
    const left = view?.offsetLeft || 0;
    const top = view?.offsetTop || 0;
    return {width, height, left, top, right:left + width, bottom:top + height};
}

// A dropdown is portalled to the body, even when its trigger is in a popover.
export const menuTriggers = new WeakMap();

export function stopLoad(owner) {
    owner._loading?.abort();
    owner._loading = null;
}

export async function loadContent(owner, body, update, retry) {
    stopLoad(owner);
    const options = owner.options;
    if (typeof options.load !== 'function') return;
    const controller = new AbortController();
    owner._loading = controller;
    const {signal} = controller;
    const status = document.createElement('div');
    status.setAttribute('role','status');
    status.textContent = options.loadingText || 'Loading…';
    body.replaceChildren(status);
    body.setAttribute('aria-busy','true');
    signal.addEventListener('abort', () => body.removeAttribute('aria-busy'), {once:true});
    update();
    try {
        const value = await options.load({target:owner.element, signal});
        if (signal.aborted) return;
        // Remote strings always stay text, even when the static content uses HTML.
        body.replaceChildren(value ?? '');
    } catch (error) {
        if (signal.aborted) return;
        status.setAttribute('role','alert');
        status.textContent = options.errorText || 'Could not load content.';
        if (retry) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-sm';
            button.textContent = 'Retry';
            button.addEventListener('click', retry);
            status.append(' ', button);
        }
        owner._fire('loaderror', error, owner);
    } finally {
        if (!signal.aborted) {
            owner._loading = null;
            body.removeAttribute('aria-busy');
            update();
        }
    }
}
