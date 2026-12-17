import Component from '../component.js';

/**
 * @typedef {object} ButtonOptions
 * @property {'primary'|'secondary'|'success'|'danger'|'warning'|'info'} [variant]
 * @property {'solid'|'outline'|'soft'|'ghost'|'link'|'raised'} [appearance]
 * @property {'xs'|'sm'|'md'|'lg'|'xl'} [size]
 * @property {string} [icon]
 * @property {'start'|'end'} [iconPosition]
 * @property {string|number} [badge]
 * @property {boolean} [toggle]
 * @property {boolean} [pressed]
 * @property {string} [confirm] - Label for the second click. Escape cancels.
 * @property {boolean} [preventDoubleClick=true]
 * @property {string} [loadingText]
 * @property {string} [successText]
 * @property {string} [errorText]
 * @property {number} [feedbackMs=1800]
 * @property {(pressed: boolean) => void} [onChange]
 * @property {(event: MouseEvent, button: Button) => void|Promise<unknown>} [action]
 * @property {(error: unknown) => void} [onError]
 * @property {Array<{text: string, value: string, description?: string, icon?: string}>} [menu]
 * @property {string} [menuLabel]
 * @property {(value: string) => void} [onSelect]
 */

const tones = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const looks = ['solid', 'outline', 'soft', 'ghost', 'link', 'raised'];
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'];
export const unavailable = el => el.matches(':disabled, .disabled, [aria-disabled="true"]');

function restoreAttributes(el, keys) {
    const saved = keys.map(k => [k, el.getAttribute(k)]);
    return () => saved.forEach(([k, v]) => v === null ? el.removeAttribute(k) : el.setAttribute(k, v));
}

/** Enhance a native button. Keep the original label nodes and listeners through every state. */
export default class Button extends Component {
    static componentName = 'button';
    static defaults = {loadingText: 'Working…', successText: 'Done', errorText: 'Try again', feedbackMs: 1800, preventDoubleClick: true};

    /** @param {HTMLElement} el @param {ButtonOptions} options @param {Function} navbar */
    constructor(el, options, navbar) {
        super(el, options);
        this._restore = restoreAttributes(el, ['aria-pressed']);
        const initial = new Set(el.classList);
        this._generation = 0;
        this.state = 'idle';
        el.classList.add('btn');
        for (const [choices, value] of [[tones, options.variant], [looks, options.appearance], [sizes, options.size]]) {
            if (!choices.includes(value)) continue;
            el.classList.remove(...choices.map(k => 'btn-' + k));
            el.classList.add('btn-' + value);
        }
        this._added = [...el.classList].filter(c => !initial.has(c));
        this._removed = [...initial].filter(c => !el.classList.contains(c));
        if (options.icon) {
            const icon = document.createElement('span');
            icon.setAttribute('aria-hidden', 'true');
            const placeholder = document.createElement('span');
            placeholder.dataset.icon = options.icon;
            placeholder.dataset.size = '16';
            icon.append(placeholder);
            icon.className = 'btn-symbol';
            if (options.iconPosition === 'end') el.append(icon);
            else el.prepend(icon);
            window.Domma?.icons?.scan(icon);
            this._icon = icon;
        }
        if (options.badge != null) this.badge(options.badge);
        if (options.toggle) el.setAttribute('aria-pressed', String(options.pressed ?? (el.getAttribute('aria-pressed') === 'true')));
        if (options.menu?.length) this._split(navbar);
        this._addEventListener(el, 'keydown', e => {
            if (e.key === 'Escape' && this.state === 'confirm') this.reset();
        });
        this._addEventListener(el, 'blur', () => {
            if (this.state === 'confirm') this.reset();
        });
        this._capture = event => this._activate(event);
        el.addEventListener('click', this._capture, true);
    }

    _activate(event) {
        const {action, confirm, toggle, preventDoubleClick} = this.options;
        const blocked = unavailable(this.element) || (preventDoubleClick && this._locked);
        if (blocked || (confirm && this.state !== 'confirm')) {
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!blocked) this._show('confirm', confirm, false, 5000);
            return;
        }
        if (this.state !== 'idle') this.reset();
        if (preventDoubleClick && !toggle) {
            this._locked = true;
            this._unlock = setTimeout(() => { this._locked = false; }, 350);
        }
        if (toggle) this.toggle();
        if (!action) return;
        event.preventDefault();
        const generation = ++this._generation;
        const fail = err => {
            if (generation !== this._generation) return;
            this.error();
            this._fire('error', err);
        };
        try {
            const result = action(event, this);
            if (result?.then) {
                if (generation === this._generation && this.state !== 'progress') this.loading();
                Promise.resolve(result).then(() => {
                    if (generation === this._generation) this.success();
                }, fail);
            }
        } catch (err) { fail(err); }
    }

    _split(navbar) {
        const {menu, menuLabel = 'More actions'} = this.options;
        const wrap = document.createElement('div');
        wrap.className = 'btn-split';
        this.element.before(wrap);
        const host = document.createElement('div');
        wrap.append(this.element, host);
        this._wrap = wrap;
        // Only pass plain, escaped action labels to Navbar, which supports HTML labels.
        const items = menu.map(item => ({
            text: String(item.text).replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
            icon: /^[\w-]+$/.test(item.icon || '') ? item.icon : undefined,
            description: item.description
        }));
        this._nav = navbar(host, {
            dropdown: 'cards', collapsible: false, variant: 'transparent',
            items: [{text: '', panel: {columns: 1}, items}],
            onItemClick: (_, i) => {
                if (!unavailable(this.element)) this._fire('select', menu[i].value);
                this._trigger.focus();
            }
        });
        host.setAttribute('role', 'group');
        this._trigger = host.querySelector('.navbar-dropdown-toggle');
        this._trigger.setAttribute('aria-label', menuLabel);
        this._trigger.classList.add('btn', 'btn-outline');
        this._trigger.disabled = unavailable(this.element);
        this._addEventListener(this._trigger, 'keydown', event => {
            if (event.key !== 'ArrowDown') return;
            event.preventDefault();
            if (this._trigger.getAttribute('aria-expanded') !== 'true') this._trigger.click();
            host.querySelector('.navbar-dropdown-item')?.focus();
        });
        this._observer = new MutationObserver(() => {
            this._trigger.disabled = unavailable(this.element);
            if (this._trigger.disabled && this._trigger.getAttribute('aria-expanded') === 'true') {
                this._nav.closeDropdowns();
            }
        });
        this._observer.observe(this.element, {attributes: true, attributeFilter: ['class', 'disabled', 'aria-disabled']});
    }

    /** @param {string|number|null} value */
    badge(value) {
        if (value == null) {
            this._badge?.remove();
            this._badge = null;
        } else {
            if (!this._badge) {
                this._badge = document.createElement('span');
                this._badge.className = 'btn-badge';
                (this._content || this.element).append(this._badge);
            }
            this._badge.textContent = String(value);
        }
        return this;
    }

    /** @param {boolean} [pressed] */
    toggle(pressed = this.element.getAttribute('aria-pressed') !== 'true') {
        if (unavailable(this.element) || String(pressed) === this.element.getAttribute('aria-pressed')) return this;
        this.element.setAttribute('aria-pressed', String(pressed));
        this._fire('change', pressed);
        return this;
    }

    _show(state, text, busy, timeout = 0) {
        if (this._destroyed) return this;
        const el = this.element;
        this._clear();
        this._restoreState = restoreAttributes(el, ['disabled', 'aria-disabled', 'aria-label', 'aria-busy', 'data-btn-state']);
        this._minWidth = el.style.minWidth;
        this._progress = el.style.getPropertyValue('--dm-btn-progress');
        const width = el.getBoundingClientRect().width;
        if (width) el.style.minWidth = width + 'px';
        this._content = document.createDocumentFragment();
        this._content.append(...el.childNodes);
        el.dataset.btnState = this.state = state;
        if (busy) el.setAttribute('aria-busy', 'true');
        if (busy || state === 'countdown') {
            if (el.tagName === 'BUTTON') el.setAttribute('disabled', '');
            el.setAttribute('aria-disabled', 'true');
        }
        const label = document.createElement('span');
        label.textContent = text;
        el.append(label);
        if (text) el.setAttribute('aria-label', text);
        if (!this._status) {
            this._status = document.createElement('span');
            this._status.className = 'sr-only';
            this._status.setAttribute('role', 'status');
            (this._wrap || el).after(this._status);
        }
        this._status.textContent = state === 'progress' || state === 'countdown' ? '' : text;
        if (timeout > 0) this._timer = setTimeout(() => this.reset(), timeout);
        return this;
    }

    loading(text = this.options.loadingText) { return this._show('loading', text, true); }
    success(text = this.options.successText) { return this._show('success', text, false, this.options.feedbackMs); }
    error(text = this.options.errorText) { return this._show('error', text, false, this.options.feedbackMs); }

    /** @param {number} percent */
    progress(percent) {
        if (this._destroyed) return this;
        const value = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
        this._show('progress', value + '%', true);
        this.element.style.setProperty('--dm-btn-progress', value + '%');
        return this;
    }

    /** @param {number} seconds @param {string} [label] */
    countdown(seconds, label = 'Retry in') {
        const end = Date.now() + seconds * 1000;
        const tick = () => {
            const left = Math.ceil((end - Date.now()) / 1000);
            if (!(left > 0) || !Number.isFinite(left)) return this.reset();
            this._show('countdown', label + ' ' + left + 's', false);
            this._timer = setTimeout(tick, 1000);
        };
        tick();
        return this;
    }

    _clear() {
        clearTimeout(this._timer);
        if (!this._content) return;
        this.element.replaceChildren(this._content);
        this._content = null;
        this.element.style.minWidth = this._minWidth;
        this.element.style.setProperty('--dm-btn-progress', this._progress);
        this._restoreState();
        this.state = 'idle';
    }

    reset() {
        this._generation++;
        this._clear();
        if (this._status) this._status.textContent = '';
        return this;
    }

    destroy() {
        if (this._destroyed) return;
        this._destroyed = true;
        this.reset();
        clearTimeout(this._unlock);
        this.element.removeEventListener('click', this._capture, true);
        this._observer?.disconnect();
        this._nav?.destroy();
        this._wrap?.replaceWith(this.element);
        this._status?.remove();
        this._icon?.remove();
        this._badge?.remove();
        this.element.classList.remove(...this._added);
        this.element.classList.add(...this._removed);
        this._restore();
        this._onDestroy?.();
        super.destroy();
    }
}
