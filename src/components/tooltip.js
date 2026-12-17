/**
 * Tooltip - E.tooltip(selector, options).
 *
 * Nothing wraps the target: the bubble is a page-level `.domma-tooltip` on
 * document.body, `position: fixed` at the target (the way Popover places its panel),
 * styled by elements.css. Every match of a selector gets its own instance; the first
 * is returned, with a non-enumerable `all()` for the rest.
 *
 * Events: show, hide - as `onShow` / `onHide`, `.on()` and `dm:tooltip:show|hide`.
 */

import {visibleRect, loadContent, stopLoad} from './floating.js';
import Component, {instanceOf} from '../component.js';
import {fill, flag, num, uniqueId} from './shared.js';

const OPPOSITE = {top: 'bottom', bottom: 'top', left: 'right', right: 'left'};

// The bubble lives on <body>, so a target taken off the page (a row re-rendered by the
// click that was hovering it) never gets its mouseleave. One observer, running only while
// a tooltip is showing, hides the bubbles whose targets have gone.
const showing = new Set();
let observer = null;

// A pointer hover need not move keyboard focus to the trigger.
function escapeHover(event) {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.repeat) return;
    if (event.target !== document.body && event.target !== document) return;
    const hint = [...showing].reverse().find(item => item._hovered);
    if (!hint) return;
    event.preventDefault();
    event.stopPropagation();
    hint.close({immediate:true});
}

function watch(tooltip) {
    document.addEventListener('keydown', escapeHover, true);
    showing.add(tooltip);
    if (observer || typeof MutationObserver === 'undefined' || !document.body) return;
    observer = new MutationObserver(() => {
        for (const t of [...showing]) {
            if (!t.element || !t.element.isConnected) t.close({immediate: true});
        }
    });
    observer.observe(document.body, {childList: true, subtree: true});
}

function unwatch(tooltip) {
    showing.delete(tooltip);
    if (!showing.size) document.removeEventListener('keydown', escapeHover, true);
    if (!showing.size && observer) {
        observer.disconnect();
        observer = null;
    }
}

/**
 * Show / hide delays in ms.
 * @typedef {object} TooltipDelay
 * @property {number} [show]
 * @property {number} [hide]
 */

/**
 * @typedef {object} TooltipOptions
 * @property {(request: {target:HTMLElement, signal:AbortSignal}) => string|Node|Promise<string|Node>} [load] - Load fresh text or a node on open
 * @property {string} [loadingText] - Pending message
 * @property {string} [errorText] - Message after a failed load
 * @property {(error:unknown) => void} [onLoadError] - Handle load errors
 * @property {boolean} [touch=false] - Toggle a hover tooltip by tapping its trigger
 * @property {boolean} [flip=true] - Try other sides when the preferred side is full
 * @property {string|Node|((target: HTMLElement) => string|Node)} [content] - Tooltip content (falls back to data-tooltip, then title)
 * @property {import('../elements.js').TooltipPosition} [position='top'] - Position relative to element (flips when there is no room)
 * @property {import('../elements.js').TooltipPosition} [placement] - Alias of `position`
 * @property {'hover'|'click'|'focus'|'manual'|(string & {})} [trigger='hover'] - How to trigger; several separated by spaces ('hover focus')
 * @property {number|TooltipDelay} [delay=0] - Show delay in ms, or {show, hide}
 * @property {number} [hideDelay=0] - Hide delay in ms
 * @property {boolean} [animation=true] - Fade in and out
 * @property {number} [offset=8] - Gap in px between target and bubble
 * @property {boolean} [html=false] - String content is HTML (sanitised unless `safe: false`), not text
 * @property {boolean} [safe=true] - Sanitise HTML content
 * @property {boolean} [visible=false] - Show at once
 * @property {string} [className] - Extra classes on the bubble
 * @property {number|string|null} [maxWidth] - Any CSS width; numbers are px
 * @property {((tooltip: TooltipInstance) => void)|null} [onShow] - When the tooltip shows
 * @property {((tooltip: TooltipInstance) => void)|null} [onHide] - When the tooltip hides
 */

/** @typedef {Tooltip} TooltipInstance */

export class Tooltip extends Component {
    static componentName = 'tooltip';

    static defaults = {
        content: '',
        position: 'top',            // 'top' | 'bottom' | 'left' | 'right' (alias: placement)
        trigger: 'hover',           // 'hover' | 'click' | 'focus' | 'manual', or several: 'hover focus'
        delay: 0,                   // ms, or {show, hide}
        hideDelay: 0,
        animation: true,
        offset: 8,
        html: false,
        safe: true,
        visible: false,
        className: '',
        maxWidth: null,
        onShow: null,
        onHide: null
    };

    /**
     * @param {string|Element} element
     * @param {TooltipOptions} [options]
     */
    constructor(element, options = {}) {
        super(element, Tooltip.normalise(options));
        if (!this.element) return;
        this._visible = false;
        this._bubble = null;
        this._timers = {};
        this._takeTitle();
        this._bindTrigger();
        if (flag(this.options.visible)) this.show();
    }

    /**
     * Option aliases the old wrapper accepted.
     * @param {TooltipOptions} [options]
     * @returns {TooltipOptions}
     */
    static normalise(options = {}) {
        const o = {...options};
        if (o.placement && !o.position) o.position = o.placement;
        if (o.delay && typeof o.delay === 'object') {
            if (o.delay.hide !== undefined && o.hideDelay === undefined) o.hideDelay = o.delay.hide;
            o.delay = o.delay.show ?? 0;
        }
        return o;
    }

    /** Content falls back to data-tooltip / title; a title is held aside so the browser's own does not show too. */
    _takeTitle() {
        const el = this.element;
        const c = this.options.content;
        if ((c === undefined || c === null || c === '') && !el.dataset.tooltip && el.hasAttribute('title')) {
            this._title = el.getAttribute('title');
            el.removeAttribute('title');
        }
    }

    _content() {
        const c = this.options.content;
        if (c !== undefined && c !== null && c !== '') return typeof c === 'function' ? c(this.element) : c;
        return this.element.dataset.tooltip || this._title || '';
    }

    _bindTrigger() {
        for (const {element, event, handler} of this._eventHandlers) element.removeEventListener(event, handler);
        this._eventHandlers = [];
        const el = this.element;
        const touch = flag(this.options.touch);
        this._touching = this._hovered = false;
        if (touch) {
            this._addEventListener(el, 'pointerdown', e => { this._touching = e.pointerType === 'touch'; });
            this._addEventListener(el, 'pointerenter', e => { this._touching = e.pointerType === 'touch'; });
            this._addEventListener(el, 'pointercancel', () => { this._touching = false; });
        }
        const triggers = String(this.options.trigger || 'hover').split(/\s+/);
        if (triggers.includes('hover')) {
            this._addEventListener(el, 'mouseenter', () => {
                if (this._touching) return;
                this._hovered = true;
                this.show();
            });
            this._addEventListener(el, 'mouseleave', () => {
                this._hovered = false;
                if (!this._touching) this.hide();
            });
        }
        if (triggers.includes('focus') || triggers.includes('hover')) {
            // A hover tooltip shows for keyboard focus too, not for the focus a click gives.
            const keyboardOnly = !triggers.includes('focus');
            this._addEventListener(el, 'focusin', (e) => {
                let visible = true;
                try { visible = e.target.matches(':focus-visible'); } catch { /* old engine */ }
                if (!this._touching && (!keyboardOnly || visible)) this.show();
            });
            this._addEventListener(el, 'focusout', () => this.hide());
        }
        if (touch || triggers.includes('click')) {
            this._addEventListener(el, 'click', e => {
                if (triggers.includes('click') || (this._touching && e.detail !== 0)) this.toggle();
                this._touching = false;
            });
        }
        this._addEventListener(el, 'keydown', (e) => {
            if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.repeat || (!this._visible && !this._timers.show)) return;
            e.preventDefault();
            e.stopPropagation();
            this.hide({immediate:true});
        });
    }

    _clear(name) {
        clearTimeout(this._timers[name]);
        this._timers[name] = null;
    }

    _make() {
        const o = this.options;
        const bubble = document.createElement('div');
        bubble.className = `domma-tooltip${o.className ? ' ' + o.className : ''}`;
        bubble.id = uniqueId('dm-tooltip');
        bubble.setAttribute('role', 'tooltip');

        if (!flag(o.animation, true)) bubble.style.transition = 'none';
        this._bubble = bubble;
        document.body.appendChild(bubble);
        const ids = (this.element.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
        if (!ids.includes(bubble.id)) this.element.setAttribute('aria-describedby', [...ids, bubble.id].join(' '));
    }

    _write() {
        if (!this._bubble) return;
        const c = this._content();
        fill(this._bubble, c, {text: !flag(this.options.html), safe: this.options.safe});
    }

    _unmake() {
        const bubble = this._bubble;
        if (!bubble) return;
        this._bubble = null;
        bubble.remove();
        const ids = (this.element.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== bubble.id);
        if (ids.length) this.element.setAttribute('aria-describedby', ids.join(' '));
        else this.element.removeAttribute('aria-describedby');
    }

    /** Place the bubble beside the target, flipping to the other side when it would leave the viewport. */
    _place() {
        const bubble = this._bubble;
        if (!bubble) return;
        const r = this.element.getBoundingClientRect();
        const view = visibleRect();
        const width = this.options.maxWidth;
        const limit = typeof width === 'number' ? width + 'px' : width;
        bubble.style.setProperty('--dm-visible-width', Math.max(1, view.width - 16) + 'px');
        bubble.style.maxWidth = limit ? 'min(' + limit + ', var(--dm-visible-width))' : '';
        bubble.style.maxHeight = Math.max(1, view.height - 16) + 'px';
        bubble.style.overflow = bubble.scrollHeight > bubble.clientHeight ? 'hidden' : '';
        const b = bubble.getBoundingClientRect();
        const gap = num(this.options.offset, 8);

        const at = (side) => {
            switch (side) {
                case 'bottom': return {top: r.bottom + gap, left: r.left + (r.width - b.width) / 2};
                case 'left': return {top: r.top + (r.height - b.height) / 2, left: r.left - b.width - gap};
                case 'right': return {top: r.top + (r.height - b.height) / 2, left: r.right + gap};
                default: return {top: r.top - b.height - gap, left: r.left + (r.width - b.width) / 2};
            }
        };
        const room = {
            top:r.top - view.top, bottom:view.bottom - r.bottom,
            left:r.left - view.left, right:view.right - r.right
        };
        const surplus = side => room[side] - gap - 8 - (['left','right'].includes(side) ? b.width : b.height);
        const best = Object.keys(room).sort((a,b) => surplus(b) - surplus(a));
        const preferred = this.options.position;
        let side = preferred === 'auto' ? best[0] : OPPOSITE[preferred] ? preferred : 'top';
        if (flag(this.options.flip, true) && surplus(side) < 0) {
            side = surplus(OPPOSITE[side]) >= 0 ? OPPOSITE[side] : best[0];
        }
        const pos = at(side);
        pos.left = Math.max(view.left + 8, Math.min(pos.left, view.right - b.width - 8));
        pos.top = Math.max(view.top + 8, Math.min(pos.top, view.bottom - b.height - 8));
        const vertical = side === 'top' || side === 'bottom';
        const centre = vertical ? r.left + r.width / 2 - pos.left : r.top + r.height / 2 - pos.top;
        const limitArrow = (vertical ? b.width : b.height) - 10;
        bubble.style.setProperty('--dm-tooltip-arrow', Math.max(10, Math.min(limitArrow, centre)) + 'px');
        bubble.style.top = `${Math.round(pos.top)}px`;
        bubble.style.left = `${Math.round(pos.left)}px`;
        bubble.dataset.position = side;
    }

    _outside = event => {
        if (!this.element.contains(event.target)) this.close({immediate:true});
    };

    _unbindOpen() {
        window.removeEventListener('scroll', this._onScroll, {capture:true});
        window.removeEventListener('resize', this._onScroll);
        window.visualViewport?.removeEventListener('resize', this._onScroll);
        window.visualViewport?.removeEventListener('scroll', this._onScroll);
        document.removeEventListener('pointerdown', this._outside, true);
        this._observer?.disconnect();
        this._observer = null;
        stopLoad(this);
    }

    _onScroll = () => {
        if (!this._visible) return;
        if (!this.element.isConnected) this.close({immediate: true});
        else this._place();
    };

    // ---- public API -----------------------------------------------------

    /**
     * Show the tooltip (after `delay`).
     * @returns {this}
     */
    open() {
        if (this._destroyed) return this;
        this._clear('hide');
        if (this._visible || this._timers.show) return this;
        const run = () => {
            this._timers.show = null;
            if (!this.element.isConnected) {
                this._unbindOpen();
                return;
            }
            this._clear('fade');
            if (!this._bubble) this._make();
            this._visible = true;
            this.reload();
            if (!this._visible) return;
            void this._bubble.offsetHeight;
            this._bubble.classList.add('show');
            window.addEventListener('scroll', this._onScroll, {capture: true, passive: true});
            window.addEventListener('resize', this._onScroll, {passive: true});
            window.visualViewport?.addEventListener('resize', this._onScroll);
            window.visualViewport?.addEventListener('scroll', this._onScroll);
            if (typeof ResizeObserver !== 'undefined') {
                this._observer = new ResizeObserver(this._onScroll);
                this._observer.observe(this._bubble);
                this._observer.observe(this.element);
            }
            watch(this);
            this._fire('show', this);
        };
        if (flag(this.options.touch)) document.addEventListener('pointerdown', this._outside, true);
        const ms = num(this.options.delay, 0);
        if (ms > 0) this._timers.show = setTimeout(run, ms);
        else run();
        return this;
    }

    /**
     * Hide the tooltip (after `hideDelay`, unless `immediate`).
     * @param {{immediate?: boolean}} [opts]
     * @returns {this}
     */
    close(opts = {}) {
        this._clear('show');
        if (opts.immediate) this._clear('hide');
        if (!this._visible) {
            document.removeEventListener('pointerdown', this._outside, true);
            return this;
        }
        if (this._timers.hide) return this;
        const run = () => {
            this._timers.hide = null;
            this._visible = false;
            unwatch(this);
            this._unbindOpen();
            const bubble = this._bubble;
            if (bubble) bubble.classList.remove('show');
            const fade = flag(this.options.animation, true) && !opts.immediate ? 150 : 0;
            if (fade) this._timers.fade = setTimeout(() => { if (!this._visible) this._unmake(); }, fade);
            else this._unmake();
            this._fire('hide', this);
        };
        const ms = opts.immediate ? 0 : num(this.options.hideDelay, 0);
        if (ms > 0) this._timers.hide = setTimeout(run, ms);
        else run();
        return this;
    }

    /**
     * Permanent alias of open(), by name.
     * @returns {this}
     */
    show(...args) {
        return this.open(...args);
    }

    /**
     * Permanent alias of close(), by name.
     * @param {...{immediate?: boolean}} args
     * @returns {this}
     */
    hide(...args) {
        return this.close(...args);
    }

    /**
     * Toggle tooltip visibility.
     * @returns {this}
     */
    toggle() {
        return this._visible || this._timers.show ? this.close() : this.open();
    }

    /** @returns {boolean} */
    isVisible() {
        return this._visible;
    }

    /** @returns {boolean} */
    isOpen() {
        return this._visible;
    }

    /** Refresh a visible tooltip, cancelling an unfinished load. */
    reload() {
        if (!this._visible) return this;
        if (typeof this.options.load === 'function') {
            loadContent(this, this._bubble, () => this._place());
        } else {
            stopLoad(this);
            this._write();
            this._place();
        }
        return this;
    }

    /**
     * Update tooltip content.
     * @param {TooltipOptions['content']} content
     * @returns {this}
     */
    setContent(content) {
        stopLoad(this);
        this.options.content = content;
        this._write();
        if (this._visible) this._place();
        return this;
    }

    /**
     * @param {import('../elements.js').TooltipPosition} position
     * @returns {this}
     */
    setPosition(position) {
        this.options.position = position;
        if (this._visible) this._place();
        return this;
    }

    /**
     * @param {TooltipOptions} [newOptions]
     * @returns {this}
     */
    setOptions(newOptions = {}) {
        return super.setOptions(Tooltip.normalise(newOptions));
    }

    _applyOptions() {
        this._bindTrigger();
        document.removeEventListener('pointerdown', this._outside, true);
        if (flag(this.options.touch) && (this._visible || this._timers.show)) {
            document.addEventListener('pointerdown', this._outside, true);
        }
        this.reload();
    }

    destroy() {
        Object.values(this._timers || {}).forEach(clearTimeout);
        this._destroyed = true;
        this._unbindOpen();
        this._unmake();
        this._visible = false;
        unwatch(this);
        if (this._title !== undefined && this.element && !this.element.hasAttribute('title')) {
            this.element.setAttribute('title', this._title);
        }
        super.destroy();
    }
}

/**
 * E.tooltip: an instance per matched element (an existing one is updated, not doubled).
 * @param {Element[]} elements
 * @param {TooltipOptions} [options]
 * @returns {Tooltip[]}
 */
export function tooltipsFor(elements, options = {}) {
    return elements.map((el) => {
        const existing = instanceOf(el, 'tooltip');
        if (existing) return existing.setOptions(options);
        return new Tooltip(el, options);
    });
}

export default Tooltip;
