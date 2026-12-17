/**
 * Domma Elements Module
 * UI Components: Cards, Modals, Tabs, Accordions, Tooltips, BackToTop
 *
 * Note: ThemeRoller, QuickRoller, and Editor are in the separate tools bundle (domma-tools.min.js)
 */

import {cancelAction, enterPanel, leavePanel, requestClose, runAction} from './components/panel-state.js';
import {attachSlideoverResize} from './slideover-resize.js';
import {buildNavbarCards, placeNavbarCard} from './navbar-cards.js';
import Button, {unavailable} from './components/button.js';
import Component, {instanceOf, register, unregister} from './component.js';
import TreeView from './treeview.js';
import ContextMenu from './context-menu.js';
import Sortable from './sortable.js';
import InputGroup from './input-group.js';
import skeletonFactory from './skeleton.js';
import avatarFactory, {avatarGroup as avatarGroupFactory} from './avatar.js';
import Popover from './popover.js';
import sanitizeModule from './sanitize.js';
import {escapeHtml} from './escape.js';
import {loadOption} from './globals.js';

// One implementation per component (src/components/); the <domma-*> tags are shells over them
import Card from './components/card.js';
import Modal, {createModal, showModal} from './components/modal.js';
import {menuTriggers} from './components/floating.js';
import Tooltip, {tooltipsFor} from './components/tooltip.js';
import ThemePicker from './components/theme-picker.js';
import Badge, {NumberBadge} from './components/badge.js';
import Loader from './components/loader.js';
import BackToTop from './components/back-to-top.js';
import {toast as toastApi} from './components/toast.js';
import FocusTrap, {createFocusTrap, tabbables as tabbablesIn} from './components/focus-trap.js';
import CommandPalette, {claimsHotkey, formatShortcut, fuzzyMatch} from './components/command-palette.js';
import SplitPane, {splitPaneFor} from './components/split-pane.js';
import VirtualList, {virtualListFor} from './components/virtual-list.js';
import Dropzone, {dropzoneFor} from './components/dropzone.js';
import RangeSlider, {rangeSliderFor} from './components/range-slider.js';
import {layerAbove, resolveAll, resolveElement, reuse} from './components/shared.js';
import {registerComponents as defineTags} from './web-components/index.js';

// ============================================
// Common types
// ============================================

/** @typedef {'fade'|'slide'|'zoom'|'none'} AnimationType */
/** @typedef {'top'|'bottom'|'left'|'right'|'auto'} TooltipPosition */
/**
 * @typedef {'bottom-start'|'bottom-end'|'top-start'|'top-end'|'left-start'|'left-end'|'right-start'|'right-end'} DropdownPosition
 */
/** @typedef {'top-left'|'top-right'|'top-center'|'bottom-left'|'bottom-right'|'bottom-center'} ToastPosition */
/** @typedef {'default'|'success'|'error'|'warning'|'info'} ToastType */
/** @typedef {'primary'|'secondary'|'success'|'danger'|'warning'|'info'|'light'|'dark'} BadgeVariant */
/** @typedef {'small'|'medium'|'large'} BadgeSize */
/** @typedef {'none'|'small'|'medium'|'large'} ShadowSize */
/** @typedef {'bottom-right'|'bottom-left'} BackToTopPosition */

/**
 * E.tooltip, E.buttonGroup and E.listGroup set up every match and return the first
 * instance, with a non-enumerable all() for the list.
 * @param {Object[]} instances - one per matched element, in document order
 * @returns {Object|null} the first instance; null when nothing matched
 */
function firstOfMatches(instances) {
    if (!instances.length) return null;
    const first = instances[0];
    const list = instances.slice();
    Object.defineProperty(first, 'all', {value: () => list.slice(), configurable: true, writable: true});
    return first;
}

// ============================================
// Tabs Component
// ============================================

/**
 * Fired when the active tab changes (onChange option / `.on('change')`).
 * @typedef {object} TabChangeEvent
 * @property {number} index - The new active index
 * @property {number} oldIndex - The previous active index
 * @property {HTMLElement} tab - The new active tab
 * @property {HTMLElement} panel - Its panel
 */
/**
 * @typedef {object} TabsOptions
 * @property {number|string} [active=0] - Initially active index, data-tab or href
 * @property {number|string} [activeIndex] - Alias used when active is omitted
 * @property {'horizontal'|'vertical'} [orientation] - Defaults to the markup's orientation
 * @property {'auto'|'manual'} [activation='auto'] - Select on focus movement or wait for Enter or Space
 * @property {'scroll'|'wrap'} [overflow] - Layout for wide tab lists. Omit to keep existing CSS
 * @property {string} [storageKey] - Remember the active tab in local storage
 * @property {((event: TabChangeEvent) => boolean|void)|null} [onBeforeChange] - Return false to cancel
 * @property {(request: {index:number, tab:HTMLElement, panel:HTMLElement, signal:AbortSignal}) => string|Node|void|Promise<string|Node|void>} [load] - Load each panel on first activation
 * @property {(error: unknown, index: number) => void} [onLoadError] - Called after a load fails
 * @property {'fade'|'none'|boolean} [animation='fade'] - Panel animation
 * @property {number} [animationDuration=200] - Animation duration in ms
 * @property {string} [tabSelector='.tab-item, [data-tab]'] - Selector for tab items
 * @property {string} [panelSelector='.tab-panel, [data-panel]'] - Selector for tab panels
 * @property {string} [activeClass='active'] - CSS class for the active tab
 * @property {((event: TabChangeEvent) => void)|null} [onChange] - Called when the active tab changes
 */
/**
 * Tabs: tab items paired by index with panels, with ARIA roles set up.
 * @typedef {Tabs} TabsInstance
 */
/**
 * Tabs component.
 */
class Tabs extends Component {
    static componentName = 'tabs';

    static defaults = {
        active: 0,
        animation: 'fade',
        animationDuration: 200,
        tabSelector: '.tab-item, [data-tab]',
        panelSelector: '.tab-panel, [data-panel]',
        activeClass: 'active',
        onChange: null
    };

    /**
     * @param {string|HTMLElement} selector - The tabs container
     * @param {TabsOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._activeIndex = -1;
        this._loaded = new WeakSet();
        this._requests = new Map();
        this._original = new Map();
        if (options.active === undefined && options.activeIndex !== undefined) this.options.active = options.activeIndex;
        this._init();
    }

    _init() {
        if (!this.element) return;

        const opts = this.options;
        // A panel may carry data-tab itself or contain another complete tab set.
        const owns = node => {
            for (let parent = node.parentElement; parent && parent !== this.element; parent = parent.parentElement) {
                if (parent.matches(opts.panelSelector)) return false;
            }
            return true;
        };
        this._panels = [...this.element.querySelectorAll(opts.panelSelector)].filter(owns);
        this._tabs = [...this.element.querySelectorAll(opts.tabSelector)]
            .filter(node => owns(node) && !node.matches(opts.panelSelector));
        const list = [...this.element.querySelectorAll('.tabs-list, .tab-list, .tabs-nav, .nav-tabs, [data-tab-list], [role=tablist]')]
            .find(node => owns(node) && node.contains(this._tabs[0] || null));
        this._list = list || this.element;
        this._vertical = opts.orientation ? opts.orientation === 'vertical' :
            this.element.classList.contains('tabs-vertical') || this._list.getAttribute('aria-orientation') === 'vertical';
        this._remember(this._list, ['role','aria-orientation','data-dm-overflow','data-dm-direction']);
        if (!this._list.hasAttribute('role')) this._list.setAttribute('role', 'tablist');
        this._list.setAttribute('aria-orientation', this._vertical ? 'vertical' : 'horizontal');
        if (list) {
            if (opts.overflow) list.dataset.dmOverflow = opts.overflow;
            if (opts.orientation || this._vertical) list.dataset.dmDirection = this._vertical ? 'vertical' : 'horizontal';
        }
        let start = this._resolve(opts.active);
        if (opts.storageKey) {
            try {
                const saved = JSON.parse(localStorage.getItem(opts.storageKey));
                const restored = this._resolve(saved?.key ?? saved?.index);
                if (this._enabled(restored)) start = restored;
            } catch { /* Storage is optional. */ }
        }
        this._activeIndex = this._enabled(start) ? start : this._tabs.findIndex((_, i) => this._enabled(i));

        this._tabs.forEach((tab, index) => {
            this._remember(tab, ['role','id','aria-controls','aria-selected','tabindex']);
            if (!tab.hasAttribute('role')) tab.setAttribute('role', 'tab');
            const panel = this._panels[index];
            if (panel) {
                this._remember(panel, ['role','id','aria-labelledby','aria-hidden','tabindex','hidden']);
                if (!panel.hasAttribute('tabindex')) panel.tabIndex = 0;
                if (!panel.hasAttribute('role')) panel.setAttribute('role', 'tabpanel');
                if (!tab.id) tab.id = 'dm-tab-' + Math.random().toString(36).substring(2, 9);
                if (!panel.id) panel.id = 'dm-panel-' + Math.random().toString(36).substring(2, 9);
                if (!tab.hasAttribute('aria-controls')) tab.setAttribute('aria-controls', panel.id);
                if (!panel.hasAttribute('aria-labelledby')) panel.setAttribute('aria-labelledby', tab.id);
            }

            this._addEventListener(tab, 'keydown', e => this._key(e, index));
            this._addEventListener(tab, 'click', (e) => {
                e.preventDefault();
                this.activate(index);
            });
        });

        if (list && opts.overflow === 'scroll' && typeof ResizeObserver !== 'undefined') {
            this._observer = new ResizeObserver(() => {
                if (this._destroyed) return;
                const focused = this._tabs.indexOf(document.activeElement);
                this._reveal(focused < 0 ? this._activeIndex : focused);
            });
            this._observer.observe(list);
        }
        if (opts.activation === 'manual') {
            this._addEventListener(this._list, 'focusout', event => {
                if (!this._tabs.includes(event.relatedTarget)) {
                    this._tabs.forEach((tab, i) => { tab.tabIndex = i === this._activeIndex ? 0 : -1; });
                }
            });
        }
        this._updateState();
    }

    _remember(node, names) {
        const attrs = names.map(name => [name, node.getAttribute(name)]);
        const activeClass = this.options.activeClass;
        const active = node.classList.contains(activeClass);
        const styles = names.includes('aria-hidden') ?
            ['display', 'opacity', 'transition'].map(key => [key, node.style[key]]) : [];
        this._original.set(node, () => {
            for (const [name, value] of attrs) {
                if (value === null) node.removeAttribute(name);
                else node.setAttribute(name, value);
            }
            if (node !== this._list) node.classList.toggle(activeClass, active);
            for (const [key, value] of styles) node.style[key] = value;
        });
    }

    _resolve(value) {
        if (typeof value !== 'string') return Number.isInteger(value) ? value : -1;
        if (!value.trim()) return -1;
        const index = this._tabs.findIndex(tab => tab.dataset.tab === value ||
            tab.getAttribute('href') === value || tab.getAttribute('href') === '#' + value);
        return index >= 0 ? index : /^\d+$/.test(value) ? Number(value) : -1;
    }

    _enabled(index) {
        const tab = this._tabs?.[index];
        return !!tab && !tab.matches(':disabled, [disabled], .disabled, [aria-disabled="true"], [hidden]');
    }

    _step(from, delta) {
        const count = this._tabs?.length || 0;
        for (let n = 1; n <= count; n++) {
            const index = (from + delta * n + count) % count;
            if (this._enabled(index)) return index;
        }
        return -1;
    }

    _key(event, index) {
        if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
            event.target !== this._tabs[index]) return;
        const key = event.key;
        let target;
        if (key === 'Home') target = this._step(-1, 1);
        else if (key === 'End') target = this._step(0, -1);
        else if (key === 'Enter' || key === ' ') {
            event.preventDefault();
            this.activate(index);
            return;
        } else {
            const keys = this._vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
            if (!keys.includes(key)) return;
            const rtl = !this._vertical && getComputedStyle(this._list).direction === 'rtl';
            target = this._step(index, (key === keys[0] ? -1 : 1) * (rtl ? -1 : 1));
        }
        event.preventDefault();
        if (target < 0) return;
        if (this.options.activation !== 'manual') {
            this.activate(target);
            if (this._activeIndex !== target) return;
        }
        this._tabs.forEach((tab, i) => { tab.tabIndex = i === target ? 0 : -1; });
        const tab = this._tabs[target];
        tab.focus({preventScroll:true});
        this._reveal(target);
        const rect = tab.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight || rect.left < 0 || rect.right > window.innerWidth) {
            tab.scrollIntoView?.({block:'nearest', inline:'nearest'});
        }
    }

    _reveal(index) {
        const list = this._list;
        if (!this._tabs[index] || list === this.element || this.options.overflow !== 'scroll') return;
        const row = list.getBoundingClientRect();
        const tab = this._tabs[index].getBoundingClientRect();
        if (this._vertical) list.scrollTop += Math.min(0, tab.top - row.top) + Math.max(0, tab.bottom - row.bottom);
        else list.scrollLeft += Math.min(0, tab.left - row.left) + Math.max(0, tab.right - row.right);
    }

    /**
     * Activate a tab by index, or by its `data-tab` / `href` value.
     * @param {number|string} index
     * @returns {this}
     */
    activate(index) {
        if (this._destroyed || !this._tabs) return this;
        index = this._resolve(index);
        if (index === this._activeIndex || !this._enabled(index)) return this;
        const tab = this._tabs[index];
        const change = {index, oldIndex:this._activeIndex, tab, panel:this._panels[index]};
        if (this._changing) return this;
        this._changing = true;
        try {
            if (this._fire('beforechange', change) === false || this._destroyed) return this;
        } finally {
            this._changing = false;
        }
        this._activeIndex = index;
        if (this.options.storageKey) {
            try {
                const key = tab.dataset.tab || tab.getAttribute('href') || undefined;
                localStorage.setItem(this.options.storageKey, JSON.stringify({key, index}));
            } catch { /* Private browsing and quota limits do not block navigation. */ }
        }
        this._updateState();
        this._fire('change', change);
        return this;
    }

    _updateState() {
        const opts = this.options;

        this._tabs.forEach((tab, i) => {
            const isActive = i === this._activeIndex;
            tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
            tab.setAttribute('tabindex', isActive ? '0' : '-1');
            if (isActive) {
                tab.classList.add(opts.activeClass);
            } else {
                tab.classList.remove(opts.activeClass);
            }
        });

        this._panels.forEach((panel, i) => {
            const isActive = i === this._activeIndex;
            panel.setAttribute('aria-hidden', isActive ? 'false' : 'true');
            panel.classList.toggle(opts.activeClass, isActive);
            if (isActive) panel.hidden = false;
            if (isActive) {
                panel.style.display = 'block';
                if ((opts.animation === 'fade' || opts.animation === true) &&
                    !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
                    panel.style.opacity = '0';
                    panel.style.transition = `opacity ${opts.animationDuration}ms ease`;
                    panel.offsetHeight;
                    panel.style.opacity = '1';
                }
            } else {
                panel.style.display = 'none';
            }
        });
        this._reveal(this._activeIndex);
        this._load(this._activeIndex);
    }

    async _load(index) {
        const panel = this._panels[index];
        const load = this.options.load;
        if (!panel || typeof load !== 'function' || this._loaded.has(panel) || this._requests.has(panel)) return;
        const controller = new AbortController();
        const {signal} = controller;
        const busy = panel.getAttribute('aria-busy');
        const status = document.createElement('div');
        status.setAttribute('role', 'status');
        status.textContent = 'Loading…';
        panel.append(status);
        panel.setAttribute('aria-busy', 'true');
        const clear = () => {
            status.remove();
            if (busy === null) panel.removeAttribute('aria-busy');
            else panel.setAttribute('aria-busy', busy);
            this._requests.delete(panel);
        };
        this._requests.set(panel, () => { clear(); controller.abort(); });
        try {
            const content = await load({index, tab:this._tabs[index], panel, signal});
            if (signal.aborted) return;
            if (content != null) panel.replaceChildren(content);
            this._loaded.add(panel);
            clear();
        } catch (error) {
            if (signal.aborted) return;
            clear();
            status.setAttribute('role', 'alert');
            status.textContent = 'Could not load this tab. ';
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'btn btn-sm';
            retry.textContent = 'Retry';
            retry.addEventListener('click', () => this.reload(index));
            status.append(retry);
            panel.append(status);
            this._requests.set(panel, clear);
            this._fire('loaderror', error, index);
        }
    }

    /**
     * Request fresh content for a tab, cancelling its pending request.
     * @param {number|string} [index] - Defaults to the active tab
     * @returns {this}
     */
    reload(index = this._activeIndex) {
        if (this._destroyed || !this._tabs) return this;
        const resolved = this._resolve(index);
        const panel = this._panels[resolved];
        if (!panel || !this._enabled(resolved)) return this;
        this._requests.get(panel)?.();
        this._loaded.delete(panel);
        this._load(resolved);
        return this;
    }

    /** Cancel unfinished loads and release keyboard and pointer handlers. */
    destroy() {
        if (this._destroyed) return;
        this._destroyed = true;
        this._observer?.disconnect();
        for (const cancel of this._requests.values()) cancel();
        for (const restore of this._original.values()) restore();
        this._original.clear();
        super.destroy();
    }

    /**
     * The active tab index.
     * @returns {number}
     */
    getActive() {
        return this._activeIndex;
    }

    // Alias for activate
    /**
     * Alias of activate().
     * @param {number|string} index
     * @returns {this}
     */
    show(index) {
        return this.activate(index);
    }

    /**
     * Go to the next tab (wraps).
     * @returns {this}
     */
    next() {
        return this.activate(this._step(this._activeIndex, 1));
    }

    /**
     * Go to the previous tab (wraps).
     * @returns {this}
     */
    prev() {
        return this.activate(this._step(this._activeIndex, -1));
    }
}

// ============================================
// Accordion Component
// ============================================

/**
 * Fired when a panel opens or closes through toggle() (onChange option / `.on('change')`).
 * @typedef {object} AccordionChangeEvent
 * @property {number} index
 * @property {boolean} isOpen - Whether the panel is now open
 * @property {HTMLElement} header
 * @property {HTMLElement} content
 */
/**
 * @typedef {object} AccordionOptions
 * @property {boolean} [controls=false] - Show expand and collapse buttons
 * @property {string} [storageKey] - Remember open sections under a local storage key
 * @property {(request: {index:number, header:HTMLElement, content:HTMLElement, signal:AbortSignal}) => string|Node|void|Promise<string|Node|void>} [load] - Load each section once on first opening
 * @property {(error: unknown, index: number) => void} [onLoadError] - Handle a failed section load
 * @property {boolean} [allowMultiple=false] - Allow several panels open at once
 * @property {boolean|null} [multiExpand=null] - Alias of allowMultiple (wins when set)
 * @property {number|number[]|null} [activeIndex=null] - Initially open panel index(es); null keeps the markup's active class
 * @property {boolean} [animation=true] - Animate the height
 * @property {number} [animationDuration=300] - Animation duration in ms
 * @property {string} [headerSelector='.accordion-header, [data-accordion-header]'] - Selector for headers
 * @property {string} [contentSelector='.accordion-body, .accordion-content, [data-accordion-content]'] - Selector for panels (outermost matches only)
 * @property {string} [activeClass='active'] - Class put on the open item (the header's parent)
 * @property {((event: AccordionChangeEvent) => void)|null} [onChange] - Called when toggle() opens or closes a panel
 */
/**
 * @typedef {Accordion} AccordionInstance
 */
/**
 * Accordion component.
 */
class Accordion extends Component {
    static componentName = 'accordion';

    static defaults = {
        allowMultiple: false,
        multiExpand: null,  // Alias for allowMultiple
        activeIndex: null,  // Initially open panel(s)
        animation: true,
        animationDuration: 300,
        headerSelector: '.accordion-header, [data-accordion-header]',
        contentSelector: '.accordion-body, .accordion-content, [data-accordion-content]',
        activeClass: 'active',
        onChange: null
    };

    /**
     * @param {string|HTMLElement} selector - The accordion container
     * @param {AccordionOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        // Support multiExpand as alias for allowMultiple
        if (this.options.multiExpand !== null) {
            this.options.allowMultiple = this.options.multiExpand;
        }
        this._init();
    }

    _init() {
        const opts = this.options;
        this._headers = [];
        this._contents = [];
        this._triggers = [];
        this._original = [];
        this._timers = new Map();
        this._requests = new Map();
        this._loaded = new WeakSet();
        if (!this.element) return;

        // Pair only outer headers and panels. A CMS body contains a second
        // .accordion-content match and may also contain a complete accordion.
        const outer = selector => [...this.element.querySelectorAll(selector)].filter(node => {
            for (let p = node.parentElement; p && p !== this.element; p = p.parentElement) {
                if (p.matches(opts.contentSelector)) return false;
            }
            return true;
        });
        this._headers = outer(opts.headerSelector);
        this._contents = outer(opts.contentSelector);
        const saved = this._readState();
        const initial = opts.activeIndex;
        this._headers.forEach((header, index) => {
            const content = this._contents[index];
            if (!content) return;
            const parent = header.parentElement;
            const trigger = header.querySelector('button.accordion-button') || header;
            this._triggers[index] = trigger;
            const active = parent.classList.contains(opts.activeClass);
            this._original.push(() => parent.classList.toggle(opts.activeClass, active));
            this._remember(header, ['role','tabindex','id','aria-controls','aria-expanded']);
            if (trigger !== header) this._remember(trigger, ['aria-controls','aria-expanded']);
            this._remember(content, ['id','aria-labelledby','role','aria-hidden','inert','hidden']);
            const {height, overflow, transition} = content.style;
            this._original.push(() => Object.assign(content.style, {height, overflow, transition}));

            if (trigger === header) {
                if (!header.hasAttribute('role') && header.tagName !== 'BUTTON') header.setAttribute('role','button');
                if (!header.hasAttribute('tabindex')) header.tabIndex = 0;
            }
            if (!header.id) header.id = 'dm-accordion-hdr-' + Math.random().toString(36).substring(2, 9);
            if (!content.id) content.id = 'dm-accordion-body-' + Math.random().toString(36).substring(2, 9);
            if (!header.hasAttribute('aria-controls')) header.setAttribute('aria-controls', content.id);
            if (!trigger.hasAttribute('aria-controls')) trigger.setAttribute('aria-controls', content.id);
            if (!content.hasAttribute('aria-labelledby')) content.setAttribute('aria-labelledby', header.id);
            if (!content.hasAttribute('role')) content.setAttribute('role','region');
            content.style.overflow = 'hidden';
            const open = saved ? saved.has(this._key(index)) :
                initial === null ? active : Array.isArray(initial) ? initial.includes(index) : initial === index;
            this._set(index, open, true);

            this._addEventListener(header, 'click', event => {
                if (this._disabled(index) || this._independent(event.target, trigger)) return;
                this.toggle(index);
            });
            this._addEventListener(header, 'keydown', event => this._navigate(event, index));
        });
        if (opts.controls) this._addControls();
    }

    _remember(node, names) {
        const attrs = names.map(name => [name, node.getAttribute(name)]);
        this._original.push(() => {
            for (const [name, value] of attrs) {
                if (value === null) node.removeAttribute(name);
                else node.setAttribute(name, value);
            }
        });
    }

    _independent(target, trigger) {
        const action = target.closest('a,button,input,select,textarea,[contenteditable=true]');
        return action && action !== trigger && !action.contains(trigger);
    }

    _disabled(index) {
        return [this._headers[index], this._triggers[index]].some(node =>
            !node || node.matches(':disabled,[disabled],[aria-disabled="true"],[hidden],.disabled'));
    }

    _navigate(event, index) {
        if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
            this._independent(event.target, this._triggers[index])) return;
        const key = event.key;
        if (key === 'Enter' || key === ' ') {
            event.preventDefault();
            if (!event.repeat && !this._disabled(index)) this.toggle(index);
            return;
        }
        if (!['ArrowDown','ArrowUp','Home','End'].includes(key)) return;
        event.preventDefault();
        const length = this._headers.length;
        const step = key === 'ArrowUp' || key === 'End' ? -1 : 1;
        const start = key === 'Home' ? -1 : key === 'End' ? 0 : index;
        for (let n = 1; n <= length; n++) {
            const target = (start + step * n + length) % length;
            if (!this._disabled(target)) {
                this._triggers[target].focus();
                break;
            }
        }
    }

    _addControls() {
        const bar = this._controls = document.createElement('div');
        bar.className = 'dm-accordion-controls';
        for (const [label, method] of [['Expand all','openAll'], ['Collapse all','closeAll']]) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn btn-sm btn-outline';
            button.textContent = label;
            this._addEventListener(button, 'click', () => this[method]());
            bar.append(button);
        }
        this.element.prepend(bar);
    }

    _key(index) {
        const header = this._headers[index];
        return header.dataset.accordionKey || header.parentElement.dataset.entryId || String(index);
    }

    _readState() {
        if (!this.options.storageKey) return null;
        try {
            const keys = JSON.parse(localStorage.getItem(this.options.storageKey));
            if (Array.isArray(keys) && (!keys.length || this._headers.some((_, i) => keys.includes(this._key(i))))) {
                return new Set(keys);
            }
        } catch { /* Storage is optional. */ }
        return null;
    }

    _save() {
        if (!this.options.storageKey || this._destroyed) return;
        try {
            localStorage.setItem(this.options.storageKey, JSON.stringify(this.getOpen().map(i => this._key(i))));
        } catch { /* Quota limits do not block opening a section. */ }
    }

    /** @returns {number[]} Open panel indexes in document order. */
    getOpen() {
        return this._headers.map((_, i) => i).filter(i => this.isOpen(i));
    }

    /** @param {number} index */
    isOpen(index) {
        return this._headers[index]?.getAttribute('aria-expanded') === 'true';
    }

    /** Toggle one panel and emit the existing change event.
     * @param {number} index
     * @returns {this}
     */
    toggle(index) {
        if (this._destroyed || !this._triggers[index]) return this;
        const isOpen = !this.isOpen(index);
        if (!this.options.allowMultiple) {
            this._headers.forEach((_, i) => {
                if (i !== Number(index) && this.isOpen(i)) this._set(i, false);
            });
        }
        this._set(index, isOpen);
        this._save();
        this._fire('change', {index, isOpen, header:this._headers[index], content:this._contents[index]});
        return this;
    }

    _set(index, open, initial = false) {
        const trigger = this._triggers[index];
        if (!trigger || this._destroyed || (!initial && this.isOpen(index) === open)) return;
        const header = this._headers[index];
        const content = this._contents[index];
        const opts = this.options;
        const duration = !initial && opts.animation && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
            ? Math.max(0, Number(opts.animationDuration)) : 0;
        clearTimeout(this._timers.get(content));
        this._timers.delete(content);
        // Freeze an in-progress transition at its rendered height before reversing.
        const from = duration && !content.hidden ? getComputedStyle(content).height : '0px';
        if (!open && !initial && content.contains(document.activeElement)) trigger.focus({preventScroll:true});
        header.parentElement.classList.toggle(opts.activeClass, open);
        header.setAttribute('aria-expanded', String(open));
        trigger.setAttribute('aria-expanded', String(open));
        content.setAttribute('aria-hidden', String(!open));
        content.toggleAttribute('inert', !open);
        content.hidden = false;
        content.style.transition = 'none';
        content.style.height = from;
        if (open) this._load(index);
        if (this._destroyed || this.isOpen(index) !== open) return;
        const finish = () => {
            this._timers.delete(content);
            content.style.height = open ? 'auto' : '0px';
            content.hidden = !open;
        };
        if (!duration) return finish();
        content.offsetHeight;
        content.style.transition = 'height ' + duration + 'ms ease';
        content.style.height = open ? content.scrollHeight + 'px' : '0px';
        this._timers.set(content, setTimeout(finish, duration));
    }

    /** @param {number} index */
    open(index) {
        this._set(index, true);
        this._save();
        return this;
    }

    /** @param {number} index */
    close(index) {
        this._set(index, false);
        this._save();
        return this;
    }

    /** Open every panel, including in single-expand mode. */
    openAll() {
        this._headers.forEach((_, i) => this._set(i, true));
        this._save();
        return this;
    }

    /** Close every panel. */
    closeAll() {
        this._headers.forEach((_, i) => this._set(i, false));
        this._save();
        return this;
    }

    async _load(index) {
        const load = this.options.load;
        const content = this._contents[index];
        if (typeof load !== 'function' || this._loaded.has(content) || this._requests.has(content)) return;
        const target = content.querySelector(':scope > .accordion-content') || content;
        const controller = new AbortController();
        const {signal} = controller;
        const status = document.createElement('div');
        status.setAttribute('role', 'status');
        status.textContent = 'Loading…';
        target.append(status);
        const busy = content.getAttribute('aria-busy');
        content.setAttribute('aria-busy', 'true');
        const clear = () => {
            status.remove();
            if (busy === null) content.removeAttribute('aria-busy');
            else content.setAttribute('aria-busy', busy);
            this._requests.delete(content);
        };
        this._requests.set(content, () => { clear(); controller.abort(); });
        try {
            const result = await load({index, header:this._headers[index], content, signal});
            if (signal.aborted) return;
            if (result != null) target.replaceChildren(result);
            this._loaded.add(content);
            clear();
        } catch (error) {
            if (signal.aborted) return;
            clear();
            status.setAttribute('role','alert');
            status.textContent = 'Could not load this section. ';
            const retry = document.createElement('button');
            retry.type = 'button';
            retry.className = 'btn btn-sm';
            retry.textContent = 'Retry';
            retry.addEventListener('click', () => {
                if (document.activeElement === retry) this._triggers[index].focus({preventScroll:true});
                this.reload(index);
            });
            status.append(retry);
            target.append(status);
            this._requests.set(content, clear);
            this._fire('loaderror', error, index);
        }
    }

    /** Reload an open panel or mark a closed one for its next opening.
     * @param {number} index
     */
    reload(index) {
        if (this._destroyed || !this._triggers[index]) return this;
        const content = this._contents[index];
        this._requests.get(content)?.();
        this._loaded.delete(content);
        if (this.isOpen(index)) this._load(index);
        return this;
    }

    destroy() {
        if (this._destroyed) return;
        this._destroyed = true;
        for (const timer of this._timers.values()) clearTimeout(timer);
        this._timers.clear();
        for (const cancel of this._requests.values()) cancel();
        this._controls?.remove();
        for (const restore of this._original) restore();
        this._original = [];
        super.destroy();
    }
}

// ============================================
// ListGroup Component
// ============================================

/**
 * @typedef {'primary'|'secondary'|'success'|'danger'|'warning'|'info'} ListGroupVariant
 */
/**
 * @typedef {object} ListGroupOptions
 * @property {boolean} [selectable=false] - Items can be selected (role="listbox")
 * @property {boolean} [multiSelect=false] - Allow several selected items at once
 * @property {string} [activeClass='active'] - Class on selected items
 * @property {string} [disabledClass='disabled'] - Class marking disabled items
 * @property {string} [itemSelector='.list-group-item'] - Selector for the items
 * @property {boolean} [keyboard=true] - Arrow keys, Home/End, Enter/Space
 * @property {boolean} [loop=true] - Keyboard navigation wraps from last to first
 * @property {boolean} [focusOnInit=false] - Focus the first enabled item on init
 * @property {((selected: HTMLElement[], event: Event|null) => void)|null} [onChange] - Selection changed; the selected items
 * @property {((item: HTMLElement, index: number, event: Event|null) => void)|null} [onSelect] - An item was selected
 * @property {((item: HTMLElement, index: number, event: Event|null) => void)|null} [onDeselect] - An item was deselected
 */
/**
 * A list group. `E.listGroup()` returns the first instance; `all()` (non-enumerable) lists every
 * instance the selector made.
 * @typedef {ListGroup & {all(): ListGroup[]}} ListGroupInstance
 */
/**
 * ListGroup component.
 */
class ListGroup extends Component {
    static componentName = 'list-group';

    static defaults = {
        selectable: false,
        multiSelect: false,
        activeClass: 'active',
        disabledClass: 'disabled',
        itemSelector: '.list-group-item',
        keyboard: true,
        loop: true,
        focusOnInit: false,
        onChange: null,
        onSelect: null,
        onDeselect: null
    };

    /**
     * @param {string|HTMLElement} selector - The list-group element
     * @param {ListGroupOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._items = [];
        this._focusedIndex = -1;
        this._init();
    }

    _init() {
        if (!this.element) return;

        this.refresh();

        if (this.options.selectable) {
            this.element.setAttribute('role', 'listbox');

            if (this.options.multiSelect) {
                this.element.setAttribute('aria-multiselectable', 'true');
            }
        }

        // Delegated click handler - works for items added after init (e.g. via refresh())
        this._addEventListener(this.element, 'click', (e) => {
            if (!this.options.selectable) return;
            const item = e.target.closest(this.options.itemSelector);
            if (!item || !this.element.contains(item)) return;
            if (item.classList.contains(this.options.disabledClass)) return;
            const index = this._items.indexOf(item);
            if (index === -1) return;
            this._handleItemClick(index, e);
        });

        // Delegated focus handler - keeps roving tabindex tracking correct for new items
        this._addEventListener(this.element, 'focusin', (e) => {
            const item = e.target.closest(this.options.itemSelector);
            if (!item || !this.element.contains(item)) return;
            const index = this._items.indexOf(item);
            if (index !== -1) this._focusedIndex = index;
        });

        this._items.forEach((item) => {
            if (item.classList.contains(this.options.disabledClass)) {
                item.setAttribute('aria-disabled', 'true');
            }
        });

        if (this.options.keyboard) {
            this._setupKeyboard();
        }

        this._initTabindex();

        if (this.options.focusOnInit && this._items.length > 0) {
            const firstEnabled = this._items.findIndex(
                item => !item.classList.contains(this.options.disabledClass)
            );
            if (firstEnabled !== -1) {
                this._moveFocus(firstEnabled);
            }
        }
    }

    _initTabindex() {
        const firstEnabled = this._items.findIndex(
            item => !item.classList.contains(this.options.disabledClass)
        );

        this._items.forEach((item, index) => {
            item.setAttribute('tabindex', index === firstEnabled ? '0' : '-1');
        });

        if (firstEnabled !== -1) {
            this._focusedIndex = firstEnabled;
        }
    }

    _setupKeyboard() {
        this._addEventListener(this.element, 'keydown', (e) => {
            switch (e.key) {
                case 'ArrowDown':
                case 'ArrowRight':
                    e.preventDefault();
                    this._moveFocus(this._nextEnabledIndex(this._focusedIndex, 1));
                    break;
                case 'ArrowUp':
                case 'ArrowLeft':
                    e.preventDefault();
                    this._moveFocus(this._nextEnabledIndex(this._focusedIndex, -1));
                    break;
                case 'Home':
                    e.preventDefault();
                    this._moveFocus(this._firstEnabledIndex());
                    break;
                case 'End':
                    e.preventDefault();
                    this._moveFocus(this._lastEnabledIndex());
                    break;
                case 'Enter':
                case ' ':
                    e.preventDefault();
                    if (this.options.selectable && this._focusedIndex !== -1) {
                        const item = this._items[this._focusedIndex];
                        if (item && !item.classList.contains(this.options.disabledClass)) {
                            this._handleItemClick(this._focusedIndex, e);
                        }
                    }
                    break;
            }
        });

        // Focus tracking is now handled by the delegated focusin listener set up in _init()
    }

    _nextEnabledIndex(from, direction) {
        const total = this._items.length;
        if (total === 0) return -1;

        let index = from;
        let steps = 0;

        do {
            index = index + direction;

            if (this.options.loop) {
                index = ((index % total) + total) % total;
            } else {
                if (index < 0) return this._firstEnabledIndex();
                if (index >= total) return this._lastEnabledIndex();
            }

            steps++;
            if (steps > total) return -1; // All items disabled - no valid target
        } while (this._items[index].classList.contains(this.options.disabledClass));

        return index;
    }

    _firstEnabledIndex() {
        return this._items.findIndex(
            item => !item.classList.contains(this.options.disabledClass)
        );
    }

    _lastEnabledIndex() {
        for (let i = this._items.length - 1; i >= 0; i--) {
            if (!this._items[i].classList.contains(this.options.disabledClass)) {
                return i;
            }
        }
        return -1;
    }

    _moveFocus(index) {
        if (index === -1 || index >= this._items.length) return;

        // Update roving tabindex
        if (this._focusedIndex !== -1 && this._items[this._focusedIndex]) {
            this._items[this._focusedIndex].setAttribute('tabindex', '-1');
        }

        this._items[index].setAttribute('tabindex', '0');
        this._items[index].focus({ preventScroll: true });
        this._focusedIndex = index;
    }

    _handleItemClick(index, event) {
        const item = this._items[index];
        const isSelected = item.classList.contains(this.options.activeClass);

        if (!this.options.multiSelect) {
            // Single select - deselect all others first
            const previouslySelected = this._items.filter(
                (el, i) => i !== index && el.classList.contains(this.options.activeClass)
            );
            previouslySelected.forEach(el => {
                el.classList.remove(this.options.activeClass);
                if (this.options.selectable) {
                    el.setAttribute('aria-selected', 'false');
                }
                const i = this._items.indexOf(el);
                this._fire('deselect', el, i, event);
            });

            if (!isSelected) {
                item.classList.add(this.options.activeClass);
                if (this.options.selectable) {
                    item.setAttribute('aria-selected', 'true');
                }
                this._fire('select', item, index, event);
            } else {
                // Item was already selected - deselect it and fire callbacks
                item.classList.remove(this.options.activeClass);
                if (this.options.selectable) {
                    item.setAttribute('aria-selected', 'false');
                }
                this._fire('deselect', item, index, event);
                this._fire('change', this.getSelected(), event);
                return;
            }
        } else {
            // Multi select - toggle this item
            if (isSelected) {
                item.classList.remove(this.options.activeClass);
                if (this.options.selectable) {
                    item.setAttribute('aria-selected', 'false');
                }
                this._fire('deselect', item, index, event);
            } else {
                item.classList.add(this.options.activeClass);
                if (this.options.selectable) {
                    item.setAttribute('aria-selected', 'true');
                }
                this._fire('select', item, index, event);
            }
        }

        this._fire('change', this.getSelected(), event);
    }

    _updateAriaSelected() {
        if (!this.options.selectable) return;

        this._items.forEach(item => {
            item.setAttribute(
                'aria-selected',
                String(item.classList.contains(this.options.activeClass))
            );
        });
    }

    // ------------------------------
    // Public API
    // ------------------------------

    /**
     * Select item at index
     * @param {number} index
     * @returns {this}
     */
    select(index) {
        if (index < 0 || index >= this._items.length) return this;
        const item = this._items[index];
        if (item.classList.contains(this.options.disabledClass)) return this;

        if (!this.options.multiSelect) {
            this._items.forEach((el, i) => {
                if (el.classList.contains(this.options.activeClass)) {
                    el.classList.remove(this.options.activeClass);
                    if (this.options.selectable) el.setAttribute('aria-selected', 'false');
                    this._fire('deselect', el, i, null);
                }
            });
        }

        item.classList.add(this.options.activeClass);
        if (this.options.selectable) item.setAttribute('aria-selected', 'true');

        this._fire('select', item, index, null);
        this._fire('change', this.getSelected(), null);

        return this;
    }

    /**
     * Deselect item at index
     * @param {number} index
     * @returns {this}
     */
    deselect(index) {
        if (index < 0 || index >= this._items.length) return this;
        const item = this._items[index];

        item.classList.remove(this.options.activeClass);
        if (this.options.selectable) item.setAttribute('aria-selected', 'false');

        this._fire('deselect', item, index, null);
        this._fire('change', this.getSelected(), null);

        return this;
    }

    /**
     * Toggle selection at index
     * @param {number} index
     * @returns {this}
     */
    toggle(index) {
        if (index < 0 || index >= this._items.length) return this;
        const item = this._items[index];

        if (item.classList.contains(this.options.activeClass)) {
            return this.deselect(index);
        }
        return this.select(index);
    }

    /**
     * Select all non-disabled items (multiSelect mode only)
     * @returns {this}
     */
    selectAll() {
        if (!this.options.multiSelect) return this;

        this._items.forEach((item, index) => {
            if (!item.classList.contains(this.options.disabledClass)) {
                item.classList.add(this.options.activeClass);
                if (this.options.selectable) item.setAttribute('aria-selected', 'true');
                this._fire('select', item, index, null);
            }
        });

        this._fire('change', this.getSelected(), null);

        return this;
    }

    /**
     * Deselect all items
     * @returns {this}
     */
    deselectAll() {
        this._items.forEach((item, index) => {
            if (item.classList.contains(this.options.activeClass)) {
                item.classList.remove(this.options.activeClass);
                if (this.options.selectable) item.setAttribute('aria-selected', 'false');
                this._fire('deselect', item, index, null);
            }
        });

        this._fire('change', this.getSelected(), null);

        return this;
    }

    /**
     * Return array of selected DOM elements
     * @returns {HTMLElement[]}
     */
    getSelected() {
        return this._items.filter(item =>
            item.classList.contains(this.options.activeClass)
        );
    }

    /**
     * Return whether item at index is selected
     * @param {number} index
     * @returns {boolean}
     */
    isSelected(index) {
        if (index < 0 || index >= this._items.length) return false;
        return this._items[index].classList.contains(this.options.activeClass);
    }

    /**
     * Enable item at index (remove disabled class)
     * @param {number} index
     * @returns {this}
     */
    enable(index) {
        if (index < 0 || index >= this._items.length) return this;
        const item = this._items[index];
        item.classList.remove(this.options.disabledClass);
        item.removeAttribute('aria-disabled');
        return this;
    }

    /**
     * Disable item at index (add disabled class)
     * @param {number} index
     * @returns {this}
     */
    disable(index) {
        if (index < 0 || index >= this._items.length) return this;
        const item = this._items[index];
        item.classList.add(this.options.disabledClass);
        item.setAttribute('aria-disabled', 'true');
        return this;
    }

    /**
     * Return all item elements as array
     * @returns {HTMLElement[]}
     */
    getItems() {
        return [...this._items];
    }

    /**
     * Return single item element at index
     * @param {number} index
     * @returns {HTMLElement|null}
     */
    getItem(index) {
        return this._items[index] || null;
    }

    /**
     * Re-query items from the DOM (call after dynamic DOM changes)
     * @returns {this}
     */
    refresh() {
        if (!this.element) return this;

        this._items = Array.from(
            this.element.querySelectorAll(this.options.itemSelector)
        );

        // Sync aria-selected with current DOM state (handles pre-existing activeClass and new items)
        if (this.options.selectable) {
            this._items.forEach(item => {
                item.setAttribute('aria-selected',
                    item.classList.contains(this.options.activeClass) ? 'true' : 'false');
            });
        }

        this._items.forEach(item => {
            if (item.classList.contains(this.options.disabledClass)) {
                item.setAttribute('aria-disabled', 'true');
            } else {
                item.removeAttribute('aria-disabled');
            }
        });

        this._initTabindex();

        return this;
    }

    /**
     * Remove event listeners, restore tabindex, and clean up ARIA attributes
     */
    destroy() {
        this._items.forEach(item => {
            item.removeAttribute('tabindex');
            item.removeAttribute('aria-disabled');
        });

        if (this.options.selectable) {
            this.element.removeAttribute('role');
            this.element.removeAttribute('aria-multiselectable');

            this._items.forEach(item => {
                item.removeAttribute('aria-selected');
            });
        }

        super.destroy();
    }
}

// ============================================
// Dropdown Component
// ============================================

/**
 * A menu item. A plain string is an item whose label and value are the string.
 * @typedef {object} DropdownItem
 * @property {(DropdownItem|string)[]} [submenu] - Child items opened in the same panel
 * @property {string} [label] - Display text
 * @property {string} [text] - Alternative to label
 * @property {string} [name] - Alternative to label
 * @property {any} [value] - Value when selected (default: the item's index)
 * @property {string} [icon] - Icon HTML
 * @property {boolean} [disabled] - Shown greyed, not selectable
 * @property {boolean} [divider] - Render as a divider
 * @property {string} [header] - Render as a header with this text
 */
/**
 * Passed to onSelect / `.on('select')`.
 * @typedef {object} DropdownSelectEvent
 * @property {DropdownItem|string} item
 * @property {number} index
 * @property {number[]} [path] - Index path for a nested choice
 * @property {string[]} [values] - Current selection in multiple mode
 * @property {any} value
 */
/**
 * @typedef {object} DropdownOptions
 * @property {'click'|'hover'} [trigger='click'] - 'hover' also opens on click (touch has no hover)
 * @property {DropdownPosition} [position='bottom-start'] - Preferred menu position - flipped or clamped if it would open off screen
 * @property {[number, number]} [offset=[0, 4]] - Position offset [x, y]
 * @property {boolean} [flip=true] - Flip to the opposite side and clamp to the viewport rather than open off screen
 * @property {boolean} [animation=true] - Fade the menu
 * @property {number} [animationDuration=150] - Animation duration in ms
 * @property {number} [hoverOpenDelay=0] - ms before a hover opens the menu
 * @property {number} [hoverCloseDelay=300] - ms of grace before a hover menu closes once the pointer has left trigger, menu and the gap between
 * @property {boolean} [searchable=false] - Filter by label, including nested choices
 * @property {string} [searchPlaceholder] - Search field label
 * @property {boolean} [multiple=false] - Toggle checked items and keep the menu open by default
 * @property {string[]} [selected] - Initial values for multiple mode
 * @property {boolean} [closeOnSelect=true] - Close after an item is chosen
 * @property {boolean} [closeOnClickOutside=true] - Close on a click outside
 * @property {boolean} [closeOnEscape=true] - Close on Esc and restore focus to the trigger
 * @property {boolean} [closeOthers=true] - Opening this dropdown closes any other open one
 * @property {(DropdownItem|string)[]} [items=[]] - Menu items
 * @property {any} [model=null] - A Domma Model holding the items array (with modelKey)
 * @property {string|null} [modelKey=null] - Model key for the items array
 * @property {string} [selectedKey] - Model key the selected value is written to (default `<modelKey>_selected`)
 * @property {((item: DropdownItem, index: number) => string)|null} [itemTemplate=null] - Item HTML for object items
 * @property {((dropdown: DropdownInstance) => boolean|void)|null} [onBeforeOpen] - Return false to keep it closed
 * @property {((dropdown: DropdownInstance) => void)|null} [onOpen] - Menu opened
 * @property {((dropdown: DropdownInstance) => boolean|void)|null} [onBeforeClose] - Return false to keep it open
 * @property {((dropdown: DropdownInstance) => void)|null} [onClose] - Menu closed
 * @property {((event: DropdownSelectEvent, dropdown: DropdownInstance) => void)|null} [onSelect] - An item was chosen
 */
/**
 * @typedef {Dropdown} DropdownInstance
 */
/**
 * Dropdown menu attached to a trigger element.
 */
class Dropdown extends Component {
    static componentName = 'dropdown';

    static defaults = {
        trigger: 'click',           // 'click' | 'hover' - click works in both
        position: 'bottom-start',   // bottom|top|left|right + -start|-end
        offset: [0, 4],
        animation: true,
        animationDuration: 150,
        hoverOpenDelay: 0,          // grace period before a hover opens the menu
        hoverCloseDelay: 300,       // grace period before a hover closes it
        searchable: false,
        searchPlaceholder: 'Search menu',
        multiple: false,
        closeOnSelect: true,
        closeOnClickOutside: true,
        closeOnEscape: true,
        closeOthers: true,          // opening this one closes every other dropdown
        flip: true,                 // flip/clamp to stay inside the viewport
        items: [],
        model: null,
        modelKey: null,
        itemTemplate: null,
        onBeforeOpen: null,         // return false to keep it closed
        onOpen: null,
        onBeforeClose: null,        // return false to keep it open
        onClose: null,
        onSelect: null
    };

    // Every currently open dropdown. Instances used to know only about
    // themselves, so a click-opened menu and a hover-opened menu could sit on
    // screen at the same time, each convinced it was the only one.
    static _open = new Set();

    /**
     * @param {string|HTMLElement} selector - The trigger element
     * @param {DropdownOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._menu = null;
        this._isOpen = false;
        this._items = [...this.options.items];
        this._selectedValue = null;
        this._values = new Set(this.options.multiple && Array.isArray(this.options.selected) ? this.options.selected.map(String) : []);
        if (this.options.multiple && options.closeOnSelect === undefined) this.options.closeOnSelect = false;
        this._trail = [];
        this._modelUnsubscribe = null;
        this._hoverOpenTimer = null;
        this._hoverCloseTimer = null;
        this._removeTimer = null;
        this._init();
    }

    _init() {
        if (!this.element) return;

        const opts = this.options;

        this._originalAria = ['aria-haspopup', 'aria-expanded'].map(name => [name, this.element.getAttribute(name)]);
        this.element.setAttribute('aria-haspopup', 'true');
        this._addEventListener(this.element, 'keydown', e => this._navigate(e));
        this.element.setAttribute('aria-expanded', 'false');

        // Click is bound for both trigger modes. Hover is a pointer-only
        // affordance - a touch device never sends mouseenter - so a hover
        // dropdown with no click path simply could not be opened on a phone.
        // On a hover dropdown the click only ever opens: toggling would close
        // the menu the pointer is already sitting in, which reads as the menu
        // refusing the click rather than as a deliberate dismiss.
        this._addEventListener(this.element, 'click', e => {
            if (opts.trigger === 'hover') {
                this.open();
            } else {
                this.toggle();
            }
            if (e.detail === 0 && this._isOpen && !this._search) this._focusFirst();
        });

        if (opts.trigger === 'hover') {
            this._addEventListener(this.element, 'mouseenter', () => this._hoverIn());
            this._addEventListener(this.element, 'mouseleave', () => this._hoverOut());
        }

        // Close on click outside. Note there is deliberately no
        // stopPropagation() on the trigger: swallowing the click stopped every
        // *other* dropdown's outside-click handler from ever seeing it, which is
        // why opening a second menu left the first one hanging open.
        if (opts.closeOnClickOutside) {
            this._outsideClickHandler = (e) => {
                if (!this._isOpen) return;
                if (this.element.contains(e.target)) return;
                if (this._menu && (e.composedPath().includes(this._menu) || this._menu.contains(e.target))) return;
                this.close();
            };
            document.addEventListener('click', this._outsideClickHandler);
        }

        if (opts.closeOnEscape) {
            this._keydownHandler = (e) => {
                if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.repeat ||
                    e.target.closest?.('.dm-context-menu') ||
                    !this._isOpen || [...Dropdown._open].at(-1) !== this) return;
                e.preventDefault();
                e.stopPropagation();
                if (this._search?.value) {
                    this._search.value = '';
                    this._filter();
                    this._search.focus();
                } else if (this._trail.length) this._back();
                else {
                    this.close();
                    if (!this._isOpen) this.element.focus();
                }
            };
            document.addEventListener('keydown', this._keydownHandler, true);
        }

        // Bind to model if specified
        if (opts.model && opts.modelKey) {
            this._bindToModel(opts.model, opts.modelKey);
        }
    }

    _bindToModel(model, key) {
        // Check if model has the expected interface
        if (model && typeof model.get === 'function') {
            // Get initial value
            const value = model.get(key);
            if (Array.isArray(value)) {
                this._items = [...value];
            }

            // Subscribe to changes.
            // onFieldChange fires only for this key and passes the value
            // positionally; onChange passes a single {field, newValue} object.
            const onFieldValue = (newVal) => {
                if (!Array.isArray(newVal)) return;
                this._trail = [];
                this._items = [...newVal];
                if (this._isOpen) {
                    this._renderMenu();
                    this._positionMenu();
                }
            };

            if (typeof model.onFieldChange === 'function') {
                this._modelUnsubscribe = model.onFieldChange(key, onFieldValue);
            } else if (typeof model.onChange === 'function') {
                this._modelUnsubscribe = model.onChange(({field, newValue}) => {
                    if (field === key) onFieldValue(newValue);
                });
            }
        }
    }

    /**
     * Open the menu (onBeforeOpen may refuse).
     * @returns {this}
     */
    open() {
        clearTimeout(this._hoverOpenTimer);
        clearTimeout(this._hoverCloseTimer);
        this._hoverOpenTimer = this._hoverCloseTimer = null;

        if (!this._isOpen && this._fire('beforeopen', this) === false) return this;

        // A close that has not finished fading still owns a live menu node.
        // Reclaim it rather than stacking a fresh one on top of it: re-opening
        // inside the animation window used to leave orphaned menus in the DOM,
        // each with its own listeners, which is what made a fast sweep between
        // trigger and menu behave differently every time.
        if (this._removeTimer) {
            clearTimeout(this._removeTimer);
            this._removeTimer = null;
        }

        if (this._isOpen) return this;

        const opts = this.options;

        if (opts.closeOthers) {
            Dropdown._open.forEach(other => {
                if (other !== this) other.close();
            });
        }

        this._fire('open', this);
        this._trail = [];

        if (this._menu) {
            // Reused node - refresh it, since setItems() may have run while closed.
            this._renderMenu();
            this._menu.inert = false;
            this._menu.style.pointerEvents = '';
            this._menu.classList.add('show');
        } else {
            this._createMenu();
        }

        this._isOpen = true;
        Dropdown._open.add(this);
        this.element.setAttribute('aria-expanded', 'true');

        this._positionMenu();
        this._bindOpenListeners();
        if (opts.trigger !== 'hover') this._search?.focus({preventScroll:true});

        return this;
    }

    /**
     * Close the menu (onBeforeClose may refuse).
     * @returns {this}
     */
    close() {
        clearTimeout(this._hoverOpenTimer);
        clearTimeout(this._hoverCloseTimer);
        this._hoverOpenTimer = this._hoverCloseTimer = null;

        if (!this._isOpen) return this;
        if (!this._mayClose(this)) return this;

        const opts = this.options;
        const duration = opts.animation ? opts.animationDuration : 0;

        this._isOpen = false;
        Dropdown._open.delete(this);
        this.element.setAttribute('aria-expanded', 'false');
        this._unbindOpenListeners();

        clearTimeout(this._typingTimer);
        this._typed = '';
        const menu = this._menu;

        if (menu) {
            menu.classList.remove('show');
            // Drop it out of hit-testing immediately. While it faded it stayed
            // hoverable and clickable, so a menu that had already closed could
            // still swallow the pointer and then vanish underneath it.
            menu.style.pointerEvents = 'none';
            menu.inert = true;
            // The timer owns *this* node, and open() cancels it, so _menu and
            // the visible menu can never disagree.
            this._removeTimer = setTimeout(() => {
                this._removeTimer = null;
                this._menu = this._search = this._list = null;
                menu.remove();
            }, duration);
        }

        this._fire('close', this);

        return this;
    }

    /**
     * @returns {this}
     */
    toggle() {
        return this._isOpen ? this.close() : this.open();
    }

    // Permanent aliases. They look open/close up by name at call time, so a guard
    // patched onto instance.close still runs.
    show(...args) { return this.open(...args); }
    hide(...args) { return this.close(...args); }
    isVisible() { return this.isOpen(); }

    // ---- hover ----------------------------------------------------------

    _hoverIn() {
        clearTimeout(this._hoverCloseTimer);
        this._hoverCloseTimer = null;

        if (this._isOpen) return;

        const delay = this.options.hoverOpenDelay;
        if (!delay) {
            this.open();
            return;
        }
        clearTimeout(this._hoverOpenTimer);
        this._hoverOpenTimer = setTimeout(() => this.open(), delay);
    }

    _hoverOut() {
        clearTimeout(this._hoverOpenTimer);
        this._hoverOpenTimer = null;
        this._scheduleHoverClose();
    }

    _scheduleHoverClose() {
        clearTimeout(this._hoverCloseTimer);
        this._hoverCloseTimer = setTimeout(() => {
            this._hoverCloseTimer = null;
            this.close();
        }, this.options.hoverCloseDelay);
    }

    /**
     * Is the pointer somewhere that should keep a hover menu open?
     *
     * mouseenter/mouseleave alone cannot answer this. The menu is a document.body
     * sibling separated from its trigger by `offset`, so the two boxes never
     * touch, and the path a user takes between them is whatever angle they
     * happen to choose. Leaving the trigger therefore looks identical to leaving
     * for good, and the menu closed out from under the pointer.
     *
     * So while the menu is open we watch the pointer itself and treat three
     * regions as "still here": the trigger, the menu, and the corridor spanning
     * the gap between them. That is geometric, so it holds for any `offset`, for
     * a diagonal approach, and for a menu that has been flipped to the other
     * side of its trigger.
     */
    _pointerInSafeZone(x, y) {
        if (!this.element) return false;

        const pad = 2; // sub-pixel rects and integer pointer coordinates
        const trigger = this.element.getBoundingClientRect();
        const menu = this._menu ? this._menu.getBoundingClientRect() : null;
        const inside = (r) => !!r &&
            x >= r.left - pad && x <= r.right + pad &&
            y >= r.top - pad && y <= r.bottom + pad;

        if (inside(trigger)) return true;
        if (!menu) return false;
        if (inside(menu)) return true;

        // Outside both, but possibly in the gap between them.
        if (x < Math.min(trigger.left, menu.left) - pad) return false;
        if (x > Math.max(trigger.right, menu.right) + pad) return false;
        if (y < Math.min(trigger.top, menu.top) - pad) return false;
        if (y > Math.max(trigger.bottom, menu.bottom) + pad) return false;

        // Accept only the band that actually separates the two, so a corner
        // beside the menu does not count as travelling towards it.
        if (menu.top >= trigger.bottom) {
            if (y >= trigger.bottom - pad && y <= menu.top + pad) return true;
        } else if (trigger.top >= menu.bottom) {
            if (y >= menu.bottom - pad && y <= trigger.top + pad) return true;
        }
        if (menu.left >= trigger.right) {
            if (x >= trigger.right - pad && x <= menu.left + pad) return true;
        } else if (trigger.left >= menu.right) {
            if (x >= menu.right - pad && x <= trigger.left + pad) return true;
        }

        return false;
    }

    _bindOpenListeners() {
        if (this._openListenersBound) return;
        this._openListenersBound = true;

        this._repositionHandler = () => this._positionMenu();
        window.addEventListener('resize', this._repositionHandler);
        // Capture, so a scroll inside any ancestor container is caught too.
        window.addEventListener('scroll', this._repositionHandler, true);

        if (this.options.trigger !== 'hover') return;

        this._pointerMoveHandler = (e) => {
            if (!this._isOpen) return;
            if (this._pointerInSafeZone(e.clientX, e.clientY)) {
                clearTimeout(this._hoverCloseTimer);
                this._hoverCloseTimer = null;
            } else if (!this._hoverCloseTimer) {
                this._scheduleHoverClose();
            }
        };
        document.addEventListener('mousemove', this._pointerMoveHandler, true);

        // The pointer leaving the window sends no further mousemove, so close on
        // the way out rather than waiting for an event that will not arrive.
        this._pointerLeaveHandler = () => this._scheduleHoverClose();
        document.documentElement.addEventListener('mouseleave', this._pointerLeaveHandler);
    }

    _unbindOpenListeners() {
        if (!this._openListenersBound) return;
        this._openListenersBound = false;

        if (this._repositionHandler) {
            window.removeEventListener('resize', this._repositionHandler);
            window.removeEventListener('scroll', this._repositionHandler, true);
            this._repositionHandler = null;
        }
        if (this._pointerMoveHandler) {
            document.removeEventListener('mousemove', this._pointerMoveHandler, true);
            this._pointerMoveHandler = null;
        }
        if (this._pointerLeaveHandler) {
            document.documentElement.removeEventListener('mouseleave', this._pointerLeaveHandler);
            this._pointerLeaveHandler = null;
        }
    }

    // ---- rendering ------------------------------------------------------

    _createMenu() {
        const opts = this.options;

        this._menu = document.createElement('div');
        this._menu.className = 'domma-dropdown-menu';
        menuTriggers.set(this._menu, this.element);
        if (!opts.animation) this._menu.style.transition = 'none';
        this._renderMenu();
        document.body.appendChild(this._menu);
        // The menu is disposable. Keep its listeners on the node itself.
        this._menu.addEventListener('keydown', e => this._navigate(e));
        this._menu.addEventListener('click', e => {
            if (!this._isOpen) return;
            if (e.target.closest('.domma-dropdown-back')) return this._back();
            const row = e.target.closest('.domma-dropdown-item');
            if (!row || row.classList.contains('disabled')) return;
            const entry = this._entries.get(row);
            if (!entry) return;
            const {item, index, path} = entry;
            if (row.hasAttribute('aria-haspopup')) {
                this._trail.push(entry);
                this._renderMenu();
                this._positionMenu();
                this._focusFirst();
                return;
            }
            this._selectItem(item, index, row.dataset.value, path);
        });
        if (opts.trigger === 'hover') {
            this._menu.addEventListener('mouseenter', () => {
                clearTimeout(this._hoverCloseTimer);
                this._hoverCloseTimer = null;
            });
            this._menu.addEventListener('mouseleave', () => this._scheduleHoverClose());
        }

        // Trigger animation
        this._menu.offsetHeight;
        this._menu.classList.add('show');
    }

    _renderMenu() {
        if (!this._menu) return;

        this._menu.replaceChildren();
        const current = this._trail.at(-1);
        this._search = null;
        if (current) {
            const back = document.createElement('button');
            back.type = 'button';
            back.className = 'domma-dropdown-back';
            back.textContent = '‹ ' + current.label;
            back.setAttribute('aria-label', 'Back from ' + current.label);
            this._menu.append(back);
        }
        if (this.options.searchable) {
            const input = this._search = document.createElement('input');
            input.type = 'search';
            input.className = 'form-input domma-dropdown-search';
            input.placeholder = this.options.searchPlaceholder;
            input.setAttribute('aria-label', input.placeholder);
            input.addEventListener('input', () => this._filter());
            this._menu.append(input);
        }
        this._list = this._menu;
        if (this._search || current) {
            this._list = document.createElement('div');
            this._menu.append(this._list);
            this._menu.removeAttribute('role');
        }
        this._list.setAttribute('role', 'menu');
        this._renderRows();
    }

    _filter() {
        this._renderRows();
        this._positionMenu();
        this._menu.scrollTop = 0;
    }

    _renderRows() {
        const opts = this.options;
        const current = this._trail.at(-1);
        const query = this._search?.value.trim().toLowerCase();
        this._list.replaceChildren();
        this._entries = new WeakMap();
        const visit = (items, prefix, parents = []) => items.forEach((item, index) => {
            const path = [...prefix, index];
            const label = typeof item === 'string' ? item : String(item.label || item.text || item.name || '');
            const branch = Array.isArray(item.submenu) && item.submenu.length > 0;
            if (query) {
                if (item.divider || item.header) return;
                if (branch && !item.disabled) return visit(item.submenu, path, [...parents, label]);
                if (![...parents, label].join(' ').toLowerCase().includes(query)) return;
            }
            const menuItem = document.createElement('div');
            menuItem.className = 'domma-dropdown-item';
            menuItem.setAttribute('role', 'menuitem');
            menuItem.dataset.index = index;

            // Handle different item formats
            if (typeof item === 'string') {
                menuItem.textContent = item;
                menuItem.dataset.value = item;
            } else if (item.divider) {
                menuItem.className = 'domma-dropdown-divider';
                menuItem.setAttribute('role', 'separator');
                this._list.appendChild(menuItem);
                return;
            } else if (item.header) {
                menuItem.className = 'domma-dropdown-header';
                menuItem.setAttribute('role', 'presentation');
                menuItem.textContent = item.header;
                this._list.appendChild(menuItem);
                return;
            } else {
                if (opts.itemTemplate) {
                    menuItem.innerHTML = opts.itemTemplate(item, index);
                } else {
                    menuItem.textContent = item.label || item.text || item.name || '';
                }
                menuItem.dataset.value = item.value !== undefined ? item.value : path.join('.');

                if (item.disabled) {
                    menuItem.classList.add('disabled');
                    menuItem.setAttribute('aria-disabled', 'true');
                }

                if (item.icon) {
                    const iconSpan = document.createElement('span');
                    iconSpan.className = 'domma-dropdown-icon';
                    iconSpan.innerHTML = item.icon;
                    menuItem.insertBefore(iconSpan, menuItem.firstChild);
                }
            }

            menuItem.tabIndex = -1;
            this._entries.set(menuItem, {item, index, path, label});
            if (parents.length) menuItem.prepend(parents.join(' › ') + ' › ');
            if (branch) menuItem.setAttribute('aria-haspopup', 'menu');
            else if (opts.multiple) {
                menuItem.setAttribute('role', 'menuitemcheckbox');
                menuItem.setAttribute('aria-checked', String(this._values.has(menuItem.dataset.value)));
            }
            this._list.appendChild(menuItem);
        });
        visit(current ? current.item.submenu : this._items, current?.path || []);
        if (this._search && !this._list.childElementCount) {
            const empty = document.createElement('div');
            empty.className = 'domma-dropdown-header';
            empty.setAttribute('role', 'status');
            empty.textContent = 'No matching items';
            this._list.append(empty);
        }
    }

    _rows() {
        return Array.from(this._list.querySelectorAll('.domma-dropdown-item:not(.disabled)'));
    }

    _focusFirst() {
        (this._rows()[0] || this._search || this._menu.querySelector('.domma-dropdown-back'))?.focus();
    }

    _back() {
        const parent = this._trail.pop();
        this._renderMenu();
        this._positionMenu();
        this._rows().find(row => this._entries.get(row).item === parent.item)?.focus();
    }

    _navigate(e) {
        if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
        const key = e.key;
        const trigger = e.currentTarget === this.element;
        if (trigger && !['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) return;
        // Preserve native button/link clicks and custom controls in item templates.
        if (trigger && (key === 'Enter' || key === ' ') && this.element.matches('button, a[href], input')) return;
        if (!trigger && e.target !== this._search && e.target.closest('input, textarea, select, [contenteditable=true]')) return;
        if (key === 'Tab') {
            this.close();
            if (!this._isOpen) this.element.focus({preventScroll:true});
            return;
        }
        if (trigger) {
            e.preventDefault();
            if (key === 'Enter' || key === ' ') this.toggle();
            else this.open();
            if (!this._isOpen || (this._search && !key.startsWith('Arrow'))) return;
        }
        const rows = this._rows();
        const i = rows.indexOf(e.target);
        const editing = e.target === this._search;
        let target;
        if (trigger) target = rows.at(key === 'ArrowUp' ? -1 : 0);
        else if (key === 'ArrowDown') target = rows[(i + 1) % rows.length];
        else if (key === 'ArrowUp') target = i <= 0 ? (i === 0 && this._search || rows.at(-1)) : rows[i-1];
        else if (editing && key !== 'Enter') return;
        else if (key === 'Home') target = rows[0];
        else if (key === 'End') target = rows.at(-1);
        else if (key === 'ArrowLeft' && this._trail.length) this._back();
        else if (key === 'Enter' || key === ' ' || (key === 'ArrowRight' && rows[i]?.hasAttribute('aria-haspopup'))) {
            if (e.target.closest('.domma-dropdown-back')) return;
            (editing ? rows[0] : rows[i])?.click();
        } else if (key.length === 1) {
            clearTimeout(this._typingTimer);
            this._typed = (this._typed || '') + key.toLowerCase();
            this._typingTimer = setTimeout(() => { this._typed = ''; }, 600);
            target = rows.find(row => this._entries.get(row).label.toLowerCase().startsWith(this._typed));
        } else return;
        e.preventDefault();
        target?.focus({preventScroll:true});
        target?.scrollIntoView?.({block:'nearest'});
    }

    _selectItem(item, index, value, path) {
        const opts = this.options;

        this._selectedValue = value;

        const event = {item, index, value};
        if (path.length > 1) event.path = path;
        if (opts.multiple) {
            if (!this._values.delete(value)) this._values.add(value);
            event.values = this.getSelected();
            this._syncChecks();
        }
        const focused = this._menu.contains(document.activeElement);
        this._fire('select', event, this);

        // Update model if bound
        if (opts.model && opts.modelKey && typeof opts.model.set === 'function') {
            // If there's a separate selectedKey, use that
            const selectedKey = opts.selectedKey || opts.modelKey + '_selected';
            opts.model.set(selectedKey, this.getSelected());
        }

        if (opts.closeOnSelect) {
            this.close();
            if (focused && !this._isOpen && (this._menu?.contains(document.activeElement) ||
                document.activeElement === document.body)) this.element.focus();
        }
    }

    /**
     * Place the menu against its trigger and keep it on screen. `position` is a
     * preference, not a promise: a menu that would run off the bottom or the
     * right edge is flipped to the opposite side when there is room there, and
     * clamped to the viewport either way.
     */
    _positionMenu() {
        if (!this._menu || !this.element) return;
        layerAbove(this.element, this._menu);

        const opts = this.options;
        const rect = this.element.getBoundingClientRect();
        const [offsetX, offsetY] = opts.offset;
        const width = this._menu.offsetWidth;
        const height = this._menu.offsetHeight;
        const viewW = document.documentElement.clientWidth;
        const viewH = document.documentElement.clientHeight;
        const margin = 8; // viewport safety margin (px)

        const place = (pos) => {
            switch (pos) {
                case 'bottom-end':  return [rect.bottom + offsetY, rect.right - width + offsetX];
                case 'top-start':   return [rect.top - height - offsetY, rect.left + offsetX];
                case 'top-end':     return [rect.top - height - offsetY, rect.right - width + offsetX];
                case 'left-start':  return [rect.top + offsetY, rect.left - width - offsetX];
                case 'left-end':    return [rect.bottom - height + offsetY, rect.left - width - offsetX];
                case 'right-start': return [rect.top + offsetY, rect.right + offsetX];
                case 'right-end':   return [rect.bottom - height + offsetY, rect.right + offsetX];
                case 'bottom-start':
                default:            return [rect.bottom + offsetY, rect.left + offsetX];
            }
        };

        const parts = String(opts.position || 'bottom-start').split('-');
        const side = ['bottom', 'top', 'left', 'right'].includes(parts[0]) ? parts[0] : 'bottom';
        const align = parts[1] === 'end' ? 'end' : 'start';

        let [top, left] = place(`${side}-${align}`);

        if (opts.flip) {
            const opposite = {bottom: 'top', top: 'bottom', left: 'right', right: 'left'};
            const roomBelow = viewH - margin - (rect.bottom + offsetY);
            const roomAbove = rect.top - offsetY - margin;
            const roomRight = viewW - margin - (rect.right + offsetX);
            const roomLeft = rect.left - offsetX - margin;

            const shouldFlip =
                (side === 'bottom' && height > roomBelow && roomAbove >= height) ||
                (side === 'top' && height > roomAbove && roomBelow >= height) ||
                (side === 'right' && width > roomRight && roomLeft >= width) ||
                (side === 'left' && width > roomLeft && roomRight >= width);

            if (shouldFlip) {
                [top, left] = place(`${opposite[side]}-${align}`);
            }

            // Clamp on both axes, but only where the menu actually fits - a menu
            // taller than the viewport would otherwise be dragged over its trigger.
            if (width <= viewW - margin * 2) {
                left = Math.max(margin, Math.min(left, viewW - width - margin));
            }
            if (height <= viewH - margin * 2) {
                top = Math.max(margin, Math.min(top, viewH - height - margin));
            }
        }

        // Add scroll offset
        top += window.scrollY;
        left += window.scrollX;

        this._menu.style.top = top + 'px';
        this._menu.style.left = left + 'px';
    }

    /**
     * Replace the menu items.
     * @param {(DropdownItem|string)[]} items
     * @returns {this}
     */
    setItems(items) {
        this._trail = [];
        this._items = [...items];
        if (this._isOpen) {
            this._renderMenu();
            this._positionMenu();
        }
        return this;
    }

    /**
     * @param {DropdownItem|string} item
     * @returns {this}
     */
    addItem(item) {
        this._trail = [];
        this._items.push(item);
        if (this._isOpen) {
            this._renderMenu();
            this._positionMenu();
        }
        return this;
    }

    /**
     * @param {number} index
     * @returns {this}
     */
    removeItem(index) {
        this._trail = [];
        this._items.splice(index, 1);
        if (this._isOpen) {
            this._renderMenu();
            this._positionMenu();
        }
        return this;
    }

    /**
     * The last value or null, or a fresh array of values in multiple mode.
     * @returns {any}
     */
    getSelected() {
        return this.options.multiple ? [...this._values] : this._selectedValue;
    }

    _syncChecks() {
        for (const row of this._menu?.querySelectorAll('[role=menuitemcheckbox]') || []) {
            row.setAttribute('aria-checked', String(this._values.has(row.dataset.value)));
        }
    }

    /** Clear the selection without firing a select event. */
    clearSelection() {
        this._selectedValue = null;
        this._values.clear();
        this._syncChecks();
        const {model, modelKey, selectedKey} = this.options;
        if (modelKey) model?.set?.(selectedKey || modelKey + '_selected', this.getSelected());
        return this;
    }

    /**
     * @returns {boolean}
     */
    isOpen() {
        return this._isOpen;
    }

    /**
     * @returns {void}
     */
    destroy() {
        super.destroy();
        clearTimeout(this._hoverOpenTimer);
        clearTimeout(this._hoverCloseTimer);
        clearTimeout(this._removeTimer);
        this._unbindOpenListeners();
        Dropdown._open.delete(this);
        if (this._outsideClickHandler) {
            document.removeEventListener('click', this._outsideClickHandler);
            this._outsideClickHandler = null;
        }
        if (this._keydownHandler) {
            document.removeEventListener('keydown', this._keydownHandler, true);
            this._keydownHandler = null;
        }
        if (this._modelUnsubscribe && typeof this._modelUnsubscribe === 'function') {
            this._modelUnsubscribe();
        }
        if (this._menu) {
            this._menu.remove();
            this._menu = null;
        }
        this._isOpen = false;
        this._search = this._list = null;
        clearTimeout(this._typingTimer);
        for (const [name, value] of this._originalAria || []) {
            if (value === null) this.element.removeAttribute(name);
            else this.element.setAttribute(name, value);
        }
    }
}

// ============================================
// DesktopNotification Component
// ============================================

/**
 * @typedef {object} DesktopNotificationOptions
 * @property {boolean} [fallback=false] - Show a text toast on native failure
 * @property {boolean} [requestPermission=true] - Allow prompting when permission is undecided
 * @property {string} [title='Notification'] - Notification title
 * @property {string} [body=''] - Body text
 * @property {string|null} [icon=null] - Icon URL
 * @property {string|null} [badge=null] - Badge URL
 * @property {string|null} [tag=null] - Tag: a new notification with the same tag replaces the old one
 * @property {boolean} [requireInteraction=false] - Stay until the user dismisses it
 * @property {boolean} [silent=false] - No sound or vibration
 * @property {any} [data=null] - Data kept on the native notification
 * @property {((event: Event, notification: DesktopNotification) => void)|null} [onClick] - Notification clicked
 * @property {((event: Event, notification: DesktopNotification) => void)|null} [onClose] - Notification closed
 * @property {((error: Error|Event, notification?: DesktopNotification) => void)|null} [onError] - Unsupported, permission denied, or the native notification failed
 * @property {((event: Event, notification: DesktopNotification) => void)|null} [onShow] - Notification shown
 */
/**
 * DesktopNotification - Browser native notification wrapper
 * Provides a clean API for desktop notifications with permission handling
 */
class DesktopNotification {
    // Static properties
    static permission = typeof Notification !== 'undefined' ? Notification.permission : 'denied';
    static isSupported = typeof Notification !== 'undefined';
    static _instances = [];

    // Static defaults
    static defaults = {
        title: 'Notification',
        body: '',
        icon: null,
        badge: null,
        tag: null,
        requireInteraction: false,
        silent: false,
        data: null,
        onClick: null,
        onClose: null,
        onError: null,
        onShow: null
    };

    /**
     * Request notification permission
     * @returns {Promise<NotificationPermission>} Permission state: 'granted', 'denied', or 'default'
     */
    static async requestPermission() {
        if (!DesktopNotification.isSupported) {
            console.warn('Notifications are not supported in this browser');
            return 'denied';
        }

        try {
            const permission = await Notification.requestPermission();
            DesktopNotification.permission = permission;
            return permission;
        } catch (error) {
            console.error('Error requesting notification permission:', error);
            return 'denied';
        }
    }

    /**
     * Quick static method to show a notification
     * @param {string} title - Notification title
     * @param {DesktopNotificationOptions} [options] - Notification options
     * @returns {DesktopNotification} The notification (shown asynchronously; onError reports unsupported/denied)
     */
    static notify(title, options = {}) {
        const notification = new DesktopNotification({title, ...options});
        notification.show();
        return notification;
    }

    /**
     * Close all active notifications
     * @returns {void}
     */
    static closeAll() {
        for (const instance of [...DesktopNotification._instances]) instance.close();
    }

    /**
     * Constructor
     * @param {DesktopNotificationOptions} [options] - Notification options
     */
    constructor(options = {}) {
        /** The options in force. @type {DesktopNotificationOptions} */
        this.options = {...DesktopNotification.defaults, ...options};
        /** The native notification once shown. @type {Notification|null} */
        this.notification = null;
        this._shown = false;
    }

    _forget() {
        this._shown = false;
        const index = DesktopNotification._instances.indexOf(this);
        if (index >= 0) DesktopNotification._instances.splice(index, 1);
    }

    _failed(error) {
        this._forget();
        if (this.options.fallback) {
            const toast = toastApi(this.options.body || '', {
                title: this.options.title, duration: this.options.requireInteraction ? 0 : 5000,
                onClose: () => {
                    if (this._toast === toast) {
                        this._toast = null;
                        this._forget();
                    }
                }
            });
            this._toast = toast;
            this._shown = true;
            DesktopNotification._instances.push(this);
        }
        this.options.onError?.(error, this);
        return this;
    }

    /** @returns {Promise<this>} */
    async show() {
        if (this._shown || this._pending) return this;
        if (!DesktopNotification.isSupported) return this._failed(new Error('Notifications not supported'));
        DesktopNotification._instances.push(this);
        let permission = DesktopNotification.permission = Notification.permission;
        if (permission === 'default' && this.options.requestPermission !== false) {
            const token = this._pending = {};
            permission = await DesktopNotification.requestPermission();
            if (this._pending !== token) return this;
            this._pending = null;
        }
        if (permission !== 'granted') return this._failed(new Error('Permission denied'));

        try {
            // Create notification options
            const notificationOptions = {};
            if (this.options.body) notificationOptions.body = this.options.body;
            if (this.options.icon) notificationOptions.icon = this.options.icon;
            if (this.options.badge) notificationOptions.badge = this.options.badge;
            if (this.options.tag) notificationOptions.tag = this.options.tag;
            if (this.options.requireInteraction !== undefined) {
                notificationOptions.requireInteraction = this.options.requireInteraction;
            }
            if (this.options.silent !== undefined) notificationOptions.silent = this.options.silent;
            if (this.options.data) notificationOptions.data = this.options.data;

            // Create native notification
            this.notification = new Notification(this.options.title, notificationOptions);
            this._shown = true;

            const current = this.notification;
            current.onclick = event => this.options.onClick?.(event, this);
            current.onshow = event => this.options.onShow?.(event, this);
            current.onclose = event => {
                if (this.notification === current) {
                    this.notification = null;
                    this._forget();
                }
                this.options.onClose?.(event, this);
            };
            current.onerror = event => {
                if (this.notification !== current) return;
                this.notification = null;
                this._failed(event);
            };
        } catch (error) {
            return this._failed(error);
        }
        return this;
    }

    /** @returns {this} */
    close() {
        this._pending = null;
        this._forget();
        const native = this.notification;
        this.notification = null;
        native?.close();
        this._toast?.close();
        this._toast = null;
        return this;
    }

    /**
     * Check if notification is currently shown
     * @returns {boolean}
     */
    isShown() {
        return this._shown;
    }
}

// ============================================
// Timer Component
// ============================================

/**
 * @typedef {object} TimerOptions
 * @property {number} [duration=60000] - Countdown length in ms
 * @property {boolean} [autoStart=false] - Start at once
 * @property {'hh:mm:ss'|'mm:ss'|'ss'|string} [format='mm:ss'] - Display format (case-insensitive)
 * @property {boolean} [showControls=false] - Show start/pause/reset buttons
 * @property {number} [updateInterval=100] - Tick interval in ms
 * @property {boolean} [notification=false] - Desktop notification on completion
 * @property {DesktopNotificationOptions} [notificationOptions] - Options for that notification
 * @property {boolean} [sound=false] - Play soundUrl on completion
 * @property {string|null} [soundUrl=null] - Sound to play
 * @property {((remaining: number) => void)|null} [onTick] - Every tick, with the ms remaining
 * @property {(() => void)|null} [onComplete] - Reached zero
 * @property {(() => void)|null} [onStart] - Started
 * @property {(() => void)|null} [onPause] - Paused
 * @property {(() => void)|null} [onReset] - Reset
 */
/**
 * @typedef {Timer} TimerInstance
 */
/**
 * Timer - Countdown timer with optional visual display
 * Works in both visual mode (with DOM element) and headless mode (pure logic)
 */
class Timer extends Component {
    static componentName = 'timer';

    static defaults = {
        duration: 60000,          // 1 minute default (ms)
        autoStart: false,
        format: 'mm:ss',          // Display format: HH:MM:SS, MM:SS, SS
        showControls: false,      // Show start/pause/reset buttons
        updateInterval: 100,      // Update frequency (ms)
        notification: false,      // Desktop notification on complete
        notificationOptions: {},
        sound: false,
        soundUrl: null,
        onTick: null,             // (remaining) => {}
        onComplete: null,         // () => {}
        onStart: null,
        onPause: null,
        onReset: null
    };

    /**
     * @param {string|HTMLElement|null} [selector] - Where to draw the display; null for a headless timer
     * @param {TimerOptions} [options]
     */
    constructor(selector, options = {}) {
        // Must call super before accessing 'this' in derived class
        super(selector, options);

        // Headless mode: Allow null/undefined selector (no DOM element)
        if (!selector) {
            this.element = null;
            this.options = {...Timer.defaults, ...options};
        }

        this._running = false;
        this._remaining = this.options.duration;
        this._intervalId = null;
        this._startTime = null;
        this._pausedTime = null;
        this._display = null;
        this._controls = null;
        this._audio = null;

        this._init();
    }

    _init() {
        // If element exists, create display
        if (this.element) {
            this._createDisplay();
            if (this.options.showControls) {
                this._createControls();
            }
        }

        // Preload audio if sound enabled
        if (this.options.sound && this.options.soundUrl) {
            this._audio = new Audio(this.options.soundUrl);
        }

        if (this.options.autoStart) {
            this.start();
        }
    }

    /**
     * Create visual display
     * @private
     */
    _createDisplay() {
        if (!this.element) return;

        // Create timer container
        const container = document.createElement('div');
        container.className = 'dm-timer';

        // Create display
        this._display = document.createElement('div');
        this._display.className = 'dm-timer-display';

        const timeSpan = document.createElement('span');
        timeSpan.className = 'dm-timer-time';
        timeSpan.textContent = this._formatTime(this._remaining);

        this._display.appendChild(timeSpan);
        container.appendChild(this._display);

        // Clear element and add container
        this.element.innerHTML = '';
        this.element.appendChild(container);

        this._container = container;
    }

    /**
     * Create control buttons
     * @private
     */
    _createControls() {
        if (!this.element || !this._container) return;

        const controlsDiv = document.createElement('div');
        controlsDiv.className = 'dm-timer-controls';

        // Start button
        this._startBtn = document.createElement('button');
        this._startBtn.className = 'dm-timer-button dm-timer-start';
        this._startBtn.textContent = 'Start';
        this._startBtn.addEventListener('click', () => this.start());

        // Pause button
        this._pauseBtn = document.createElement('button');
        this._pauseBtn.className = 'dm-timer-button dm-timer-pause';
        this._pauseBtn.textContent = 'Pause';
        this._pauseBtn.style.display = 'none';
        this._pauseBtn.addEventListener('click', () => this.pause());

        // Reset button
        this._resetBtn = document.createElement('button');
        this._resetBtn.className = 'dm-timer-button dm-timer-reset';
        this._resetBtn.textContent = 'Reset';
        this._resetBtn.addEventListener('click', () => this.reset());

        controlsDiv.appendChild(this._startBtn);
        controlsDiv.appendChild(this._pauseBtn);
        controlsDiv.appendChild(this._resetBtn);

        this._container.appendChild(controlsDiv);
        this._controls = controlsDiv;
    }

    /**
     * Update visual display
     * @private
     */
    _updateDisplay() {
        if (!this._display) return;

        const timeSpan = this._display.querySelector('.dm-timer-time');
        if (timeSpan) {
            timeSpan.textContent = this._formatTime(this._remaining);
        }
    }

    /**
     * Format milliseconds to time string
     * @param {number} ms - Milliseconds
     * @returns {string} Formatted time
     * @private
     */
    _formatTime(ms) {
        const totalSeconds = Math.max(0, Math.floor(ms / 1000));
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        const format = this.options.format.toLowerCase();

        if (format === 'hh:mm:ss') {
            return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        } else if (format === 'mm:ss') {
            const totalMinutes = Math.floor(totalSeconds / 60);
            return `${String(totalMinutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        } else if (format === 'ss') {
            return String(totalSeconds).padStart(2, '0');
        } else {
            // Default to mm:ss
            return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }
    }

    /**
     * Timer tick - called on each update interval
     * @private
     */
    _tick() {
        if (!this._running) return;

        const now = Date.now();
        const elapsed = now - this._startTime;
        this._remaining = Math.max(0, this.options.duration - elapsed);

        // Update display
        this._updateDisplay();

        // Call onTick callback
        this._fire('tick', this._remaining);

        // Check if complete
        if (this._remaining === 0) {
            this._complete();
        }
    }

    /**
     * Timer completion handler
     * @private
     */
    _complete() {
        this.stop();

        // Play sound if enabled
        if (this.options.sound && this._audio) {
            this._audio.play().catch(err => {
                console.warn('Failed to play timer sound:', err);
            });
        }

        // Show notification if enabled
        if (this.options.notification && DesktopNotification.isSupported) {
            const notifOptions = {
                title: 'Timer Complete',
                body: 'Your countdown has finished',
                ...this.options.notificationOptions
            };
            DesktopNotification.notify(notifOptions.title, notifOptions);
        }

        // Call onComplete callback
        this._fire('complete');
    }

    /**
     * Start the timer
     * @returns {this}
     */
    start() {
        if (this._running) return this;

        this._running = true;
        this._startTime = Date.now() - (this.options.duration - this._remaining);

        // Start interval
        this._intervalId = setInterval(() => this._tick(), this.options.updateInterval);

        // Update button states
        if (this._startBtn) {
            this._startBtn.style.display = 'none';
        }
        if (this._pauseBtn) {
            this._pauseBtn.style.display = 'inline-block';
        }

        // Call onStart callback
        this._fire('start');

        return this;
    }

    /**
     * Pause the timer
     * @returns {this}
     */
    pause() {
        if (!this._running) return this;

        this._running = false;
        this._pausedTime = Date.now();

        // Clear interval
        if (this._intervalId) {
            clearInterval(this._intervalId);
            this._intervalId = null;
        }

        // Update button states
        if (this._startBtn) {
            this._startBtn.style.display = 'inline-block';
        }
        if (this._pauseBtn) {
            this._pauseBtn.style.display = 'none';
        }

        // Call onPause callback
        this._fire('pause');

        return this;
    }

    /**
     * Reset the timer to initial duration
     * @returns {this}
     */
    reset() {
        this.stop();
        this._remaining = this.options.duration;
        this._updateDisplay();

        // Update button states
        if (this._startBtn) {
            this._startBtn.style.display = 'inline-block';
        }
        if (this._pauseBtn) {
            this._pauseBtn.style.display = 'none';
        }

        // Call onReset callback
        this._fire('reset');

        return this;
    }

    /**
     * Stop the timer (pause without resuming)
     * @returns {this}
     */
    stop() {
        this._running = false;

        // Clear interval
        if (this._intervalId) {
            clearInterval(this._intervalId);
            this._intervalId = null;
        }

        return this;
    }

    /**
     * Add time to the timer
     * @param {number} ms - Milliseconds to add
     * @returns {this}
     */
    add(ms) {
        this._remaining = Math.min(this._remaining + ms, 24 * 60 * 60 * 1000); // Max 24 hours
        this._updateDisplay();
        return this;
    }

    /**
     * Subtract time from the timer
     * @param {number} ms - Milliseconds to subtract
     * @returns {this}
     */
    subtract(ms) {
        this._remaining = Math.max(0, this._remaining - ms);
        this._updateDisplay();

        // Check if we hit zero
        if (this._remaining === 0 && this._running) {
            this._complete();
        }

        return this;
    }

    /**
     * Set a new duration
     * @param {number} ms - New duration in milliseconds
     * @returns {this}
     */
    setDuration(ms) {
        this.options.duration = ms;
        if (!this._running) {
            this._remaining = ms;
            this._updateDisplay();
        }
        return this;
    }

    /**
     * Check if timer is running
     * @returns {boolean}
     */
    isRunning() {
        return this._running;
    }

    /**
     * Get remaining time
     * @returns {number} Remaining time in milliseconds
     */
    getRemaining() {
        return this._remaining;
    }

    /**
     * Get elapsed time
     * @returns {number} Elapsed time in milliseconds
     */
    getElapsed() {
        return this.options.duration - this._remaining;
    }

    /**
     * Destroy the timer
     * @returns {void}
     */
    destroy() {
        this.stop();

        // Remove event listeners if controls exist
        if (this._startBtn) {
            this._startBtn.removeEventListener('click', this.start);
        }
        if (this._pauseBtn) {
            this._pauseBtn.removeEventListener('click', this.pause);
        }
        if (this._resetBtn) {
            this._resetBtn.removeEventListener('click', this.reset);
        }

        // Clear display
        if (this.element && this._container) {
            this.element.removeChild(this._container);
        }

        // Clear references
        this._display = null;
        this._controls = null;
        this._audio = null;
        this._container = null;

        if (super.destroy) {
            super.destroy();
        }
    }
}

// ============================================
// Alarm Component
// ============================================

/**
 * One alarm. add() fills in the defaults and the id.
 * @typedef {object} AlarmItem
 * @property {string} [id] - Assigned by add() ('alarm-<n>')
 * @property {string} time - Time of day, 'HH:MM'
 * @property {string} [label] - Shown in the notification
 * @property {boolean} [enabled=true]
 * @property {null|'daily'|'weekdays'|'weekends'|string[]} [repeat=null] - null = once; an array of day names ('monday', ...)
 * @property {boolean} [notification=true] - Desktop notification when it goes off
 * @property {DesktopNotificationOptions} [notificationOptions] - Options for that notification
 * @property {boolean} [sound=false] - Play soundUrl
 * @property {string|null} [soundUrl=null]
 * @property {number|null} [lastTriggered=null] - Timestamp (ms) it last went off
 * @property {number|null} [snoozedUntil=null] - Timestamp (ms) a snooze ends
 * @property {Date} [nextTrigger] - Set on the copy getNextAlarm() returns
 */
/**
 * @typedef {object} AlarmOptions
 * @property {AlarmItem[]} [alarms=[]] - Initial alarms, used when storage holds none
 * @property {string} [timezone='local'] - Not read: times are local
 * @property {number} [checkInterval=30000] - How often alarms are checked, in ms
 * @property {string} [storageKey='domma-alarms'] - localStorage key
 * @property {((alarm: AlarmItem) => void)|null} [onTrigger] - An alarm went off
 * @property {((alarm: AlarmItem, duration: number) => void)|null} [onSnooze] - An alarm was snoozed
 * @property {(() => void)|null} [onDismiss] - Not called by the current code
 * @property {((alarm: AlarmItem) => void)|null} [onAlarmAdd] - add() added one
 * @property {((alarm: AlarmItem) => void)|null} [onAlarmRemove] - removeAlarm() removed one
 */
/**
 * @typedef {Alarm} AlarmInstance
 */
/**
 * Alarm - Scheduled time-based alerts with localStorage persistence
 * Singleton pattern - only one instance manages all alarms
 */
class Alarm {
    static defaults = {
        alarms: [],
        timezone: 'local',
        checkInterval: 30000,     // Check every 30 seconds
        storageKey: 'domma-alarms',
        onTrigger: null,
        onSnooze: null,
        onDismiss: null,
        onAlarmAdd: null,
        onAlarmRemove: null
    };

    static _instance = null;      // Singleton
    static _checkInterval = null;
    static _nextAlarmId = 1;

    /**
     * Constructor - implements singleton pattern
     * @param {AlarmOptions} [options] - Alarm options (ignored once the instance exists)
     */
    constructor(options = {}) {
        // Singleton pattern - return existing instance if it exists
        if (Alarm._instance) {
            return Alarm._instance;
        }

        /** @type {AlarmOptions} */
        this.options = {...Alarm.defaults, ...options};
        this._alarms = [];
        this._init();

        Alarm._instance = this;
    }

    /**
     * Initialize alarm system
     * @private
     */
    _init() {
        this._loadAlarms();
        this._startChecking();
    }

    /**
     * Load alarms from localStorage
     * @private
     */
    _loadAlarms() {
        try {
            const stored = localStorage.getItem(this.options.storageKey);
            if (stored) {
                const parsed = JSON.parse(stored);
                this._alarms = Array.isArray(parsed) ? parsed : [];

                // Update nextAlarmId based on existing alarms
                if (this._alarms.length > 0) {
                    const maxId = Math.max(...this._alarms.map(a => {
                        const match = String(a.id).match(/\d+$/);
                        return match ? parseInt(match[0]) : 0;
                    }));
                    Alarm._nextAlarmId = maxId + 1;
                }
            } else if (this.options.alarms && this.options.alarms.length > 0) {
                // Use initial alarms from options
                this._alarms = this.options.alarms.map(alarm => ({
                    id: `alarm-${Alarm._nextAlarmId++}`,
                    enabled: true,
                    notification: true,
                    notificationOptions: {},
                    sound: false,
                    soundUrl: null,
                    repeat: null,
                    lastTriggered: null,
                    snoozedUntil: null,
                    ...alarm
                }));
                this._saveAlarms();
            }
        } catch (error) {
            console.error('Failed to load alarms from localStorage:', error);
            this._alarms = [];
        }
    }

    /**
     * Save alarms to localStorage
     * @private
     */
    _saveAlarms() {
        try {
            localStorage.setItem(this.options.storageKey, JSON.stringify(this._alarms));
        } catch (error) {
            console.error('Failed to save alarms to localStorage:', error);
        }
    }

    /**
     * Start checking alarms at regular interval
     * @private
     */
    _startChecking() {
        if (Alarm._checkInterval) return;

        Alarm._checkInterval = setInterval(() => {
            this._checkAlarms();
        }, this.options.checkInterval);

        // Also check immediately
        this._checkAlarms();
    }

    /**
     * Stop checking alarms
     * @private
     */
    _stopChecking() {
        if (Alarm._checkInterval) {
            clearInterval(Alarm._checkInterval);
            Alarm._checkInterval = null;
        }
    }

    /**
     * Check all alarms and trigger if needed
     * @private
     */
    _checkAlarms() {
        const now = new Date();

        this._alarms.forEach(alarm => {
            if (!alarm.enabled) return;

            // Check if snoozed
            if (alarm.snoozedUntil && now < new Date(alarm.snoozedUntil)) {
                return;
            }

            // Clear snooze if past snooze time
            if (alarm.snoozedUntil && now >= new Date(alarm.snoozedUntil)) {
                alarm.snoozedUntil = null;
                this._saveAlarms();
            }

            if (this._shouldTrigger(alarm, now)) {
                this._triggerAlarm(alarm);
            }
        });
    }

    /**
     * Check if alarm should trigger at the given time
     * @param {Object} alarm - Alarm object
     * @param {Date} now - Current time
     * @returns {boolean}
     * @private
     */
    _shouldTrigger(alarm, now) {
        // Parse alarm time
        const {hours, minutes} = this._parseTime(alarm.time);

        // Check if current time matches alarm time (within check interval tolerance)
        const currentHours = now.getHours();
        const currentMinutes = now.getMinutes();

        if (currentHours !== hours || currentMinutes !== minutes) {
            return false;
        }

        // Check if already triggered in the last minute to avoid double-firing
        if (alarm.lastTriggered) {
            const lastTrigger = new Date(alarm.lastTriggered);
            const timeSinceLastTrigger = now - lastTrigger;

            // Don't trigger if triggered in the last 50 seconds
            if (timeSinceLastTrigger < 50000) {
                return false;
            }
        }

        // Check repeat pattern
        if (!this._matchesRepeatPattern(alarm, now)) {
            return false;
        }

        return true;
    }

    /**
     * Parse time string (HH:MM format)
     * @param {string} timeString - Time in HH:MM format
     * @returns {Object} { hours, minutes }
     * @private
     */
    _parseTime(timeString) {
        const [hours, minutes] = timeString.split(':').map(n => parseInt(n, 10));
        return {hours, minutes};
    }

    /**
     * Check if alarm matches repeat pattern for given date
     * @param {Object} alarm - Alarm object
     * @param {Date} date - Date to check
     * @returns {boolean}
     * @private
     */
    _matchesRepeatPattern(alarm, date) {
        if (!alarm.repeat) {
            // One-time alarm - always match (user needs to disable after first trigger)
            return true;
        }

        const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday

        if (alarm.repeat === 'daily') {
            return true;
        }

        if (alarm.repeat === 'weekdays') {
            return dayOfWeek >= 1 && dayOfWeek <= 5; // Monday-Friday
        }

        if (alarm.repeat === 'weekends') {
            return dayOfWeek === 0 || dayOfWeek === 6; // Saturday-Sunday
        }

        if (Array.isArray(alarm.repeat)) {
            // Custom days array: ['mon', 'wed', 'fri']
            const dayNames = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
            const currentDayName = dayNames[dayOfWeek];
            return alarm.repeat.includes(currentDayName);
        }

        return false;
    }

    /**
     * Trigger an alarm
     * @param {Object} alarm - Alarm to trigger
     * @private
     */
    _triggerAlarm(alarm) {
        // Update lastTriggered timestamp
        alarm.lastTriggered = Date.now();
        this._saveAlarms();

        // Play sound if enabled
        if (alarm.sound && alarm.soundUrl) {
            const audio = new Audio(alarm.soundUrl);
            audio.play().catch(err => {
                console.warn('Failed to play alarm sound:', err);
            });
        }

        // Show notification if enabled
        if (alarm.notification && DesktopNotification.isSupported) {
            const notifOptions = {
                title: 'Alarm',
                body: alarm.label || `Alarm at ${alarm.time}`,
                requireInteraction: true,
                ...alarm.notificationOptions
            };
            DesktopNotification.notify(notifOptions.title, notifOptions);
        }

        // Call onTrigger callback
        if (this.options.onTrigger) {
            this.options.onTrigger(alarm);
        }

        // Disable one-time alarms after triggering
        if (!alarm.repeat) {
            alarm.enabled = false;
            this._saveAlarms();
        }
    }

    /**
     * Add a new alarm
     * @param {AlarmItem} alarm - Alarm configuration
     * @returns {AlarmItem} Created alarm with ID
     */
    add(alarm) {
        const newAlarm = {
            id: `alarm-${Alarm._nextAlarmId++}`,
            enabled: true,
            notification: true,
            notificationOptions: {},
            sound: false,
            soundUrl: null,
            repeat: null,
            lastTriggered: null,
            snoozedUntil: null,
            ...alarm
        };

        this._alarms.push(newAlarm);
        this._saveAlarms();

        if (this.options.onAlarmAdd) {
            this.options.onAlarmAdd(newAlarm);
        }

        return newAlarm;
    }

    /**
     * Remove an alarm by ID. remove(id) is a permanent alias - removeAlarm is the name,
     * because remove() means "take this component away" elsewhere and destroy() does that here.
     * @param {string} id - Alarm ID
     * @returns {boolean} True if removed
     */
    removeAlarm(id) {
        const index = this._alarms.findIndex(a => a.id === id);
        if (index === -1) return false;

        const removed = this._alarms.splice(index, 1)[0];
        this._saveAlarms();

        if (this.options.onAlarmRemove) {
            this.options.onAlarmRemove(removed);
        }

        return true;
    }

    /**
     * Alias of removeAlarm(id), looked up by name at call time.
     * @param {string} id
     * @returns {boolean}
     */
    remove(id) {
        return this.removeAlarm(id);
    }

    /**
     * Update an alarm
     * @param {string} id - Alarm ID
     * @param {Partial<AlarmItem>} changes - Changes to apply
     * @returns {AlarmItem|null} Updated alarm or null if not found
     */
    update(id, changes) {
        const alarm = this._alarms.find(a => a.id === id);
        if (!alarm) return null;

        Object.assign(alarm, changes);
        this._saveAlarms();

        return alarm;
    }

    /**
     * Enable an alarm
     * @param {string} id - Alarm ID
     * @returns {boolean} True if enabled
     */
    enable(id) {
        return this.update(id, {enabled: true}) !== null;
    }

    /**
     * Disable an alarm
     * @param {string} id - Alarm ID
     * @returns {boolean} True if disabled
     */
    disable(id) {
        return this.update(id, {enabled: false}) !== null;
    }

    /**
     * Toggle alarm enabled state
     * @param {string} id - Alarm ID
     * @returns {boolean|null} New enabled state or null if not found
     */
    toggle(id) {
        const alarm = this._alarms.find(a => a.id === id);
        if (!alarm) return null;

        alarm.enabled = !alarm.enabled;
        this._saveAlarms();

        return alarm.enabled;
    }

    /**
     * Snooze an alarm for a duration
     * @param {string} id - Alarm ID
     * @param {number} [duration=300000] - Snooze duration in milliseconds (default 5 minutes)
     * @returns {boolean} True if snoozed
     */
    snooze(id, duration = 300000) {
        const alarm = this._alarms.find(a => a.id === id);
        if (!alarm) return false;

        alarm.snoozedUntil = Date.now() + duration;
        this._saveAlarms();

        if (this.options.onSnooze) {
            this.options.onSnooze(alarm, duration);
        }

        return true;
    }

    /**
     * Get all alarms
     * @returns {AlarmItem[]} Array of alarm objects
     */
    getAlarms() {
        return [...this._alarms];
    }

    /**
     * Get a specific alarm by ID
     * @param {string} id - Alarm ID
     * @returns {AlarmItem|null} Alarm object or null
     */
    getAlarm(id) {
        return this._alarms.find(a => a.id === id) || null;
    }

    /**
     * Get the next alarm that will trigger
     * @returns {AlarmItem|null} Next alarm object with trigger time (`nextTrigger`)
     */
    getNextAlarm() {
        const now = new Date();
        let nextAlarm = null;
        let nextTime = null;

        this._alarms.forEach(alarm => {
            if (!alarm.enabled) return;

            const occurrence = this._getNextOccurrence(alarm, now);
            if (!occurrence) return;

            if (!nextTime || occurrence < nextTime) {
                nextTime = occurrence;
                nextAlarm = {
                    ...alarm,
                    nextTrigger: occurrence
                };
            }
        });

        return nextAlarm;
    }

    /**
     * Get next occurrence time for an alarm
     * @param {Object} alarm - Alarm object
     * @param {Date} from - Start date
     * @returns {Date|null} Next occurrence date
     * @private
     */
    _getNextOccurrence(alarm, from) {
        const {hours, minutes} = this._parseTime(alarm.time);
        const now = new Date(from);

        // Start checking from today
        const checkDate = new Date(now);
        checkDate.setHours(hours, minutes, 0, 0);

        // If time already passed today, start from tomorrow
        if (checkDate <= now) {
            checkDate.setDate(checkDate.getDate() + 1);
        }

        // Check next 7 days to find matching repeat pattern
        for (let i = 0; i < 7; i++) {
            if (this._matchesRepeatPattern(alarm, checkDate)) {
                return checkDate;
            }
            checkDate.setDate(checkDate.getDate() + 1);
        }

        return null;
    }

    /**
     * Clear all alarms
     * @returns {this}
     */
    clearAll() {
        this._alarms = [];
        this._saveAlarms();
        return this;
    }

    /**
     * Destroy alarm system
     */
    destroy() {
        this._stopChecking();
        this._alarms = [];
        Alarm._instance = null;
    }
}

// ============================================
// Carousel Component
// ============================================

/**
 * Passed to onChange / `.on('change')`.
 * @typedef {object} CarouselChangeEvent
 * @property {number} index
 * @property {number} oldIndex
 * @property {HTMLElement} slide
 */
/**
 * @typedef {object} CarouselOptions
 * @property {boolean} [autoplay=false] - Advance on a timer
 * @property {number} [interval=5000] - Autoplay interval in ms
 * @property {boolean} [pauseOnHover=true] - Pause autoplay on hover
 * @property {boolean} [loop=true] - Wrap from the last slide to the first
 * @property {'slide'|'fade'|'crossfade'} [animation='slide'] - 'slide' (track translate), 'fade' (clean swap), or 'crossfade' (overlapping opacity)
 * @property {number} [animationDuration=500] - Animation duration in ms
 * @property {string} [animationEasing='ease'] - Any CSS timing function ('ease', 'linear', 'ease-in-out', 'cubic-bezier(...)' etc.)
 * @property {'crop'|'average'} [heightMode='crop'] - Image carousels: 'crop' = the shortest image, 'average' = halfway between shortest and tallest
 * @property {number|null} [height=null] - Fixed viewport height in px
 * @property {boolean} [showArrows=true] - Previous / next arrows
 * @property {boolean} [showIndicators=true] - Indicator dots
 * @property {string} [slideSelector='.carousel-slide, [data-slide]'] - Selector for slides
 * @property {string} [activeClass='active'] - Class on the active slide
 * @property {((event: CarouselChangeEvent) => void)|null} [onChange] - The slide changed
 */
/**
 * @typedef {Carousel} CarouselInstance
 */
/**
 * Carousel component.
 */
class Carousel extends Component {
    static componentName = 'carousel';

    static defaults = {
        autoplay: false,
        interval: 5000,
        pauseOnHover: true,
        loop: true,
        animation: 'slide',          // 'slide' | 'fade' | 'crossfade'
        animationDuration: 500,
        animationEasing: 'ease',     // any CSS timing function ('ease', 'linear', 'ease-in-out', 'cubic-bezier(...)', etc.)
        heightMode: 'crop',          // 'crop' (shortest image) | 'average' (shortest + tallest) / 2
        height: null,                // optional fixed viewport height in pixels
        showArrows: true,
        showIndicators: true,
        slideSelector: '.carousel-slide, [data-slide]',
        activeClass: 'active',
        onChange: null
    };

    /**
     * @param {string|HTMLElement} selector - The carousel element
     * @param {CarouselOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._currentIndex = 0;
        this._autoplayTimer = null;
        this._isAnimating = false;
        this._init();
    }

    _init() {
        if (!this.element) return;

        const opts = this.options;
        this._slides = this.element.querySelectorAll(opts.slideSelector);
        this._track = this.element.querySelector('.carousel-track');

        if (this._slides.length === 0) return;

        // Setup container styles
        this.element.style.position = 'relative';
        this.element.style.overflow = 'hidden';

        const isOverlay = opts.animation === 'fade' || opts.animation === 'crossfade';

        // Setup slides
        this._slides.forEach((slide, i) => {
            if (isOverlay) {
                // First slide stays relative to maintain container height
                // Other slides are absolutely positioned on top
                slide.style.position = i === 0 ? 'relative' : 'absolute';
                slide.style.top = '0';
                slide.style.left = '0';
                slide.style.width = '100%';
                slide.style.opacity = i === 0 ? '1' : '0';
                slide.style.zIndex = i === 0 ? '1' : '0';
                slide.style.transition = `opacity ${opts.animationDuration}ms ${opts.animationEasing}`;
            } else {
                slide.style.position = 'relative';
                slide.style.width = '100%';
                slide.style.flexShrink = '0';
            }
        });

        // Setup track for slide animation
        if (opts.animation === 'slide' && this._track) {
            this._track.style.display = 'flex';
            this._track.style.transition = `transform ${opts.animationDuration}ms ${opts.animationEasing}`;
        }

        this._initHeight();

        // Create arrows
        if (opts.showArrows) {
            this._createArrows();
        }

        // Create indicators
        if (opts.showIndicators) {
            this._createIndicators();
        }

        // Autoplay
        if (opts.autoplay) {
            this._startAutoplay();

            if (opts.pauseOnHover) {
                this._addEventListener(this.element, 'mouseenter', () => this._stopAutoplay());
                this._addEventListener(this.element, 'mouseleave', () => this._startAutoplay());
            }
        }

        // Keyboard navigation
        this._addEventListener(this.element, 'keydown', (e) => {
            if (e.key === 'ArrowLeft') this.prev();
            if (e.key === 'ArrowRight') this.next();
        });

        // Make focusable
        this.element.tabIndex = 0;

        // Initial state
        this._updateState();
    }

    _initHeight() {
        // Only leading slide images determine the viewport. Images in captions
        // and block content keep their normal sizing; text-only carousels stay in flow.
        this._images = Array.from(this._slides, slide => slide.querySelector(':scope > img')).filter(Boolean);
        this._originalHeight = this.element.style.getPropertyValue('--dm-carousel-height');
        this._originalHeightPriority = this.element.style.getPropertyPriority('--dm-carousel-height');
        this._wasSized = this.element.classList.contains('carousel-sized');
        const resize = () => this._sizeSlides();
        for (const image of this._images) {
            this._addEventListener(image, 'load', resize);
            this._addEventListener(image, 'error', resize);
        }
        if (typeof ResizeObserver !== 'undefined') {
            this._heightObserver = new ResizeObserver(resize);
            this._heightObserver.observe(this.element);
        } else {
            this._addEventListener(window, 'resize', resize);
        }
        resize();
    }

    _sizeSlides() {
        const width = this.element.clientWidth;
        const fixed = Number(this.options.height);
        let height = fixed > 0 && Number.isFinite(fixed) ? fixed : 0;
        if (!height) {
            const heights = this._images
                .filter(image => image.naturalWidth > 0 && image.naturalHeight > 0)
                .map(image => width * image.naturalHeight / image.naturalWidth);
            if (!heights.length || !width) return;
            const min = Math.min(...heights);
            height = this.options.heightMode === 'average' ? (min + Math.max(...heights)) / 2 : min;
            // A mixed carousel must leave enough room for its text-only slides.
            for (const slide of this._slides) {
                if (!slide.querySelector(':scope > img')) {
                    const original = slide.style.height;
                    slide.style.height = 'auto';
                    height = Math.max(height, slide.scrollHeight);
                    slide.style.height = original;
                }
            }
        }
        const value = `${height}px`;
        // Avoid triggering another ResizeObserver delivery with an unchanged size.
        if (this.element.style.getPropertyValue('--dm-carousel-height') !== value) {
            this.element.style.setProperty('--dm-carousel-height', value);
        }
        this.element.classList.add('carousel-sized');
    }

    _applyOptions() {
        if (this._images) this._sizeSlides();
    }

    _createArrows() {
        const prevBtn = document.createElement('button');
        prevBtn.className = 'carousel-arrow carousel-prev';
        prevBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>';
        prevBtn.style.cssText = `
            position: absolute;
            top: 50%;
            left: 1rem;
            transform: translateY(-50%);
            z-index: 10;
            background: rgba(255,255,255,0.9);
            border: none;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s ease;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        `;
        this._addEventListener(prevBtn, 'click', () => this.prev());
        this._addEventListener(prevBtn, 'mouseenter', () => prevBtn.style.background = '#fff');
        this._addEventListener(prevBtn, 'mouseleave', () => prevBtn.style.background = 'rgba(255,255,255,0.9)');

        const nextBtn = document.createElement('button');
        nextBtn.className = 'carousel-arrow carousel-next';
        nextBtn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>';
        nextBtn.style.cssText = prevBtn.style.cssText.replace('left: 1rem', 'right: 1rem');
        this._addEventListener(nextBtn, 'click', () => this.next());
        this._addEventListener(nextBtn, 'mouseenter', () => nextBtn.style.background = '#fff');
        this._addEventListener(nextBtn, 'mouseleave', () => nextBtn.style.background = 'rgba(255,255,255,0.9)');

        this.element.appendChild(prevBtn);
        this.element.appendChild(nextBtn);

        this._prevBtn = prevBtn;
        this._nextBtn = nextBtn;
    }

    _createIndicators() {
        const indicators = document.createElement('div');
        indicators.className = 'carousel-indicators';
        indicators.style.cssText = `
            position: absolute;
            bottom: 1rem;
            left: 50%;
            transform: translateX(-50%);
            display: flex;
            gap: 0.5rem;
            z-index: 10;
        `;

        this._slides.forEach((_, i) => {
            const dot = document.createElement('button');
            dot.className = 'carousel-indicator';
            dot.style.cssText = `
                width: 10px;
                height: 10px;
                border-radius: 50%;
                border: none;
                background: rgba(255,255,255,0.5);
                cursor: pointer;
                padding: 0;
                transition: all 0.2s ease;
            `;
            this._addEventListener(dot, 'click', () => this.goTo(i));
            indicators.appendChild(dot);
        });

        this.element.appendChild(indicators);
        this._indicators = indicators;
    }

    _updateState(oldIndex = null) {
        const opts = this.options;

        // Update slides
        if (opts.animation === 'fade') {
            this._slides.forEach((slide, i) => {
                const isActive = i === this._currentIndex;
                // Active slide is relative to maintain container height
                slide.style.position = isActive ? 'relative' : 'absolute';
                slide.style.opacity = isActive ? '1' : '0';
                slide.style.zIndex = isActive ? '1' : '0';
            });
        } else if (opts.animation === 'crossfade') {
            if (oldIndex === null || oldIndex === this._currentIndex) {
                // Initial render / no real transition - fall back to fade-style setup
                this._slides.forEach((slide, i) => {
                    const isActive = i === this._currentIndex;
                    slide.style.position = isActive ? 'relative' : 'absolute';
                    slide.style.opacity = isActive ? '1' : '0';
                    slide.style.zIndex = isActive ? '1' : '0';
                });
            } else {
                this._applyCrossfade(oldIndex, this._currentIndex);
            }
        } else if (this._track) {
            this._track.style.transform = `translateX(-${this._currentIndex * 100}%)`;
        }

        // Update indicators
        if (this._indicators) {
            const dots = this._indicators.querySelectorAll('.carousel-indicator');
            dots.forEach((dot, i) => {
                dot.style.background = i === this._currentIndex
                    ? 'rgba(255,255,255,1)'
                    : 'rgba(255,255,255,0.5)';
                dot.style.transform = i === this._currentIndex ? 'scale(1.2)' : 'scale(1)';
            });
        }

        // Update arrow visibility if not looping
        if (!opts.loop && this._prevBtn && this._nextBtn) {
            this._prevBtn.style.opacity = this._currentIndex === 0 ? '0.3' : '1';
            this._prevBtn.style.pointerEvents = this._currentIndex === 0 ? 'none' : 'auto';
            this._nextBtn.style.opacity = this._currentIndex === this._slides.length - 1 ? '0.3' : '1';
            this._nextBtn.style.pointerEvents = this._currentIndex === this._slides.length - 1 ? 'none' : 'auto';
        }
    }

    _applyCrossfade(oldIndex, newIndex) {
        const oldSlide = this._slides[oldIndex];
        const newSlide = this._slides[newIndex];

        // Stage incoming slide on top, invisible - outgoing stays in flow
        // (position: relative) so the container keeps its height for the
        // whole overlap, not just at the end.
        newSlide.style.position = 'absolute';
        newSlide.style.opacity = '0';
        newSlide.style.zIndex = '2';

        oldSlide.style.position = 'relative';
        oldSlide.style.opacity = '1';
        oldSlide.style.zIndex = '1';

        // Park every other slide out of the way
        this._slides.forEach((slide, i) => {
            if (i !== oldIndex && i !== newIndex) {
                slide.style.position = 'absolute';
                slide.style.opacity = '0';
                slide.style.zIndex = '0';
            }
        });

        // Force a reflow so the staged opacity is committed before we change it,
        // otherwise the browser may collapse both writes into one frame and skip the transition.
        void newSlide.offsetWidth;

        // Trigger the simultaneous opacity swap on the next frame
        requestAnimationFrame(() => {
            newSlide.style.opacity = '1';
            oldSlide.style.opacity = '0';
        });

        // After the transition, promote the new slide to the height-keeper role
        if (this._crossfadeSwapTimer) clearTimeout(this._crossfadeSwapTimer);
        this._crossfadeSwapTimer = setTimeout(() => {
            newSlide.style.position = 'relative';
            newSlide.style.zIndex = '1';
            oldSlide.style.position = 'absolute';
            oldSlide.style.zIndex = '0';
            this._crossfadeSwapTimer = null;
        }, this.options.animationDuration);
    }

    _startAutoplay() {
        if (this._autoplayTimer) return;

        this._autoplayTimer = setInterval(() => {
            this.next();
        }, this.options.interval);
    }

    _stopAutoplay() {
        if (this._autoplayTimer) {
            clearInterval(this._autoplayTimer);
            this._autoplayTimer = null;
        }
    }

    /**
     * Go to a slide (wraps when loop is on; ignored mid-animation).
     * @param {number} index
     * @returns {this}
     */
    goTo(index) {
        if (this._isAnimating) return this;

        const opts = this.options;
        const oldIndex = this._currentIndex;
        const maxIndex = this._slides.length - 1;

        // Handle bounds
        if (opts.loop) {
            if (index < 0) index = maxIndex;
            if (index > maxIndex) index = 0;
        } else {
            if (index < 0 || index > maxIndex) return this;
        }

        if (index === this._currentIndex) return this;

        this._isAnimating = true;
        this._currentIndex = index;
        this._updateState(oldIndex);

        setTimeout(() => {
            this._isAnimating = false;
        }, opts.animationDuration);

        this._fire('change', {index, oldIndex, slide: this._slides[index]});

        return this;
    }

    /**
     * @returns {this}
     */
    next() {
        return this.goTo(this._currentIndex + 1);
    }

    /**
     * @returns {this}
     */
    prev() {
        return this.goTo(this._currentIndex - 1);
    }

    /**
     * Start autoplay.
     * @returns {this}
     */
    play() {
        this._startAutoplay();
        return this;
    }

    /**
     * Stop autoplay.
     * @returns {this}
     */
    pause() {
        this._stopAutoplay();
        return this;
    }

    /**
     * The current slide index.
     * @returns {number}
     */
    getIndex() {
        return this._currentIndex;
    }

    /**
     * A slide element (default: the current one).
     * @param {number} [index]
     * @returns {HTMLElement|undefined}
     */
    getSlide(index = this._currentIndex) {
        return this._slides[index];
    }

    /**
     * @returns {void}
     */
    destroy() {
        super.destroy();
        this._stopAutoplay();
        this._heightObserver?.disconnect();
        if (this.element && this._images) {
            if (!this._wasSized) this.element.classList.remove('carousel-sized');
            if (this._originalHeight) {
                this.element.style.setProperty('--dm-carousel-height', this._originalHeight, this._originalHeightPriority);
            } else {
                this.element.style.removeProperty('--dm-carousel-height');
            }
        }
        if (this._crossfadeSwapTimer) {
            clearTimeout(this._crossfadeSwapTimer);
            this._crossfadeSwapTimer = null;
        }
    }
}

// ============================================
// CookieConsent Component
// ============================================

/**
 * A cookie category in the customise panel.
 * @typedef {object} CookieCategory
 * @property {string} label
 * @property {string} [description]
 * @property {boolean} [required] - Always on; cannot be switched off
 */
/**
 * @typedef {'accepted'|'rejected'|'customized'|'undecided'} CookieConsentState
 */
/**
 * @typedef {object} CookieConsentOptions
 * @property {string} [message] - Banner text
 * @property {string} [acceptAllText='Accept All']
 * @property {string} [rejectAllText='Reject All']
 * @property {string} [customizeText='Customize']
 * @property {string} [savePreferencesText='Save Preferences']
 * @property {string} [privacyPolicyText='Privacy Policy']
 * @property {string|null} [privacyPolicyUrl='/privacy-policy']
 * @property {string} [cookiePolicyText='Cookie Policy']
 * @property {string|null} [cookiePolicyUrl=null]
 * @property {Record<string, CookieCategory>} [categories] - Default: necessary, functional, analytics, marketing
 * @property {'bottom'|'top'|'bottom-left'|'bottom-right'|'center-modal'} [position='bottom']
 * @property {'light'|'dark'|'auto'} [theme='light'] - 'auto' follows the system
 * @property {'bar'|'box'|'modal'} [layout='bar']
 * @property {boolean} [animation=true]
 * @property {boolean} [backdrop=false] - Backdrop behind the modal layout
 * @property {boolean} [autoShow=true] - Show on a first visit
 * @property {boolean} [hideAfterAction=true] - Hide once a choice is made
 * @property {string} [reopenSelector='[data-cookie-consent-open]'] - Elements that reopen the banner
 * @property {string} [storageKey='domma-cookie-consent']
 * @property {number} [storageDuration=365] - Days the choice is remembered
 * @property {CookieConsentState} [defaultState='undecided']
 * @property {boolean} [requireExplicitConsent=true] - GDPR mode: optional categories start off
 * @property {string} [consentVersion='1.0'] - Bump when the policy changes to ask again
 * @property {((oldVersion: string, newVersion: string) => void)|null} [onVersionMismatch] - The stored choice was for another version
 * @property {((preferences: Record<string, boolean>) => void)|null} [onAccept] - Accept all, or saved custom preferences
 * @property {(() => void)|null} [onReject]
 * @property {((preferences: Record<string, boolean>) => void)|null} [onCustomize] - The customise panel opened
 * @property {((state: CookieConsentState, preferences: Record<string, boolean>) => void)|null} [onChange]
 * @property {(() => void)|null} [onShow]
 * @property {(() => void)|null} [onHide]
 */
/**
 * @typedef {CookieConsent} CookieConsentInstance
 */
/**
 * Cookie consent banner (one per page).
 */
class CookieConsent extends Component {
    static componentName = 'cookie-consent';

    static defaults = {
        // Text content
        message: 'We use cookies to enhance your browsing experience, serve personalized content, and analyze our traffic. By clicking "Accept All", you consent to our use of cookies.',
        acceptAllText: 'Accept All',
        rejectAllText: 'Reject All',
        customizeText: 'Customize',
        savePreferencesText: 'Save Preferences',
        privacyPolicyText: 'Privacy Policy',
        privacyPolicyUrl: '/privacy-policy',
        cookiePolicyText: 'Cookie Policy',
        cookiePolicyUrl: null,

        // Cookie categories (for customize modal)
        categories: {
            necessary: {
                label: 'Necessary Cookies',
                description: 'These cookies are essential for the website to function properly.',
                required: true
            },
            functional: {
                label: 'Functional Cookies',
                description: 'These cookies enable personalized features and functionality.',
                required: false
            },
            analytics: {
                label: 'Analytics Cookies',
                description: 'These cookies help us understand how visitors interact with our website.',
                required: false
            },
            marketing: {
                label: 'Marketing Cookies',
                description: 'These cookies are used to deliver relevant ads and marketing campaigns.',
                required: false
            }
        },

        // Appearance
        position: 'bottom',     // 'bottom', 'top', 'bottom-left', 'bottom-right', 'center-modal'
        theme: 'light',         // 'light', 'dark', 'auto' (follows system)
        layout: 'bar',          // 'bar', 'box', 'modal'
        animation: true,
        backdrop: false,        // Show backdrop for modal layout

        // Behavior
        autoShow: true,         // Auto show on first visit
        hideAfterAction: true,  // Hide after user makes a choice
        reopenSelector: '[data-cookie-consent-open]', // Selector for reopen triggers
        storageKey: 'domma-cookie-consent',
        storageDuration: 365,   // Days to remember consent

        // Compliance
        defaultState: 'undecided', // 'accepted', 'rejected', 'undecided'
        requireExplicitConsent: true, // GDPR compliance mode
        consentVersion: '1.0',  // Version of consent - bump when privacy policy changes
        onVersionMismatch: null, // (oldVersion, newVersion) => {} - called when version mismatch detected

        // Callbacks
        onAccept: null,         // (categories) => {}
        onReject: null,         // () => {}
        onCustomize: null,      // (categories) => {}
        onChange: null,         // (state, categories) => {}
        onShow: null,
        onHide: null
    };

    /**
     * @param {CookieConsentOptions} [options]
     */
    constructor(options = {}) {
        super(null, options);  // No selector needed
        this._state = null;
        this._preferences = {};
        this._customizeModal = null;
        this._isVisible = false;
        this._init();
    }

    _init() {
        // Load saved preferences
        this._loadPreferences();

        // Create consent UI
        this._createUI();

        // Setup event handlers
        this._setupEventHandlers();

        // Auto show if needed
        if (this.options.autoShow && !this._hasConsented()) {
            this.open();
        }

        // Setup reopen triggers
        this._setupReopenTriggers();
    }

    _loadPreferences() {
        const stored = Domma.storage.get(this.options.storageKey);
        if (stored && stored.timestamp) {
            const daysSinceConsent = (Date.now() - stored.timestamp) / (1000 * 60 * 60 * 24);
            if (daysSinceConsent <= this.options.storageDuration) {
                // Check consent version match
                if (stored.version && stored.version !== this.options.consentVersion) {
                    // Version mismatch - privacy policy may have changed, require re-consent
                    this._state = 'undecided';
                    this._preferences = {};

                    // Set default preferences
                    Object.keys(this.options.categories).forEach(key => {
                        const category = this.options.categories[key];
                        this._preferences[key] = category.required || !this.options.requireExplicitConsent;
                    });

                    // Notify about version mismatch
                    this._fire('versionmismatch', stored.version, this.options.consentVersion);

                    return;
                }

                this._state = stored.state;
                this._preferences = stored.preferences || {};
                return;
            }
        }

        // Set default state
        this._state = this.options.defaultState;
        this._preferences = {};

        // Set default preferences based on requireExplicitConsent
        Object.keys(this.options.categories).forEach(key => {
            const category = this.options.categories[key];
            this._preferences[key] = category.required || !this.options.requireExplicitConsent;
        });
    }

    _savePreferences() {
        Domma.storage.set(this.options.storageKey, {
            state: this._state,
            preferences: this._preferences,
            timestamp: Date.now(),
            version: this.options.consentVersion
        });
    }

    _hasConsented() {
        return this._state === 'accepted' || this._state === 'rejected' || this._state === 'customized';
    }

    _createUI() {
        // Create main container
        this.element = document.createElement('div');
        // Made here rather than passed to the constructor, so register it for E.get() here too.
        this.element._dommaComponent = this;
        register(this.element, this);
        this.element.className = `dm-cookie-consent dm-cookie-consent-${this.options.position} dm-cookie-consent-${this.options.layout} dm-cookie-consent-${this.options.theme}`;
        this.element.setAttribute('role', 'dialog');
        this.element.setAttribute('aria-label', 'Cookie consent');
        this.element.style.display = 'none';

        if (this.options.animation) {
            this.element.classList.add('dm-cookie-consent-animated');
        }

        // Build content based on layout
        let html = '<div class="dm-cookie-consent-content">';

        // Message
        html += `<div class="dm-cookie-consent-message">${this.options.message}`;

        // Add policy links
        const links = [];
        if (this.options.privacyPolicyUrl) {
            links.push(`<a href="${this.options.privacyPolicyUrl}" target="_blank" rel="noopener">${this.options.privacyPolicyText}</a>`);
        }
        if (this.options.cookiePolicyUrl) {
            links.push(`<a href="${this.options.cookiePolicyUrl}" target="_blank" rel="noopener">${this.options.cookiePolicyText}</a>`);
        }
        if (links.length > 0) {
            html += ` ${links.join(' | ')}`;
        }

        html += '</div>';

        // Buttons
        html += '<div class="dm-cookie-consent-buttons">';

        if (Object.keys(this.options.categories).length > 1) {
            html += `<button type="button" class="btn btn-outline dm-cookie-consent-customize">${this.options.customizeText}</button>`;
        }

        html += `<button type="button" class="btn btn-outline dm-cookie-consent-reject">${this.options.rejectAllText}</button>`;
        html += `<button type="button" class="btn btn-primary dm-cookie-consent-accept">${this.options.acceptAllText}</button>`;

        html += '</div></div>';

        // Add backdrop if needed
        if (this.options.backdrop && this.options.layout === 'modal') {
            html = `<div class="dm-cookie-consent-backdrop"></div>${html}`;
        }

        this.element.innerHTML = html;
        document.body.appendChild(this.element);
    }

    _createCustomizeModal() {
        if (this._customizeModal) return;

        this._customizeModal = document.createElement('div');
        this._customizeModal.className = 'dm-cookie-consent-modal';
        this._customizeModal.setAttribute('role', 'dialog');
        this._customizeModal.setAttribute('aria-label', 'Customize cookie preferences');

        let html = '<div class="dm-cookie-consent-modal-content">';
        html += '<div class="dm-cookie-consent-modal-header">';
        html += '<h3>Cookie Preferences</h3>';
        html += '<button type="button" class="dm-cookie-consent-modal-close" aria-label="Close">&times;</button>';
        html += '</div>';

        html += '<div class="dm-cookie-consent-modal-body">';

        // Category toggles
        Object.entries(this.options.categories).forEach(([key, category]) => {
            const checked = this._preferences[key] ? 'checked' : '';
            const disabled = category.required ? 'disabled' : '';

            html += `<div class="dm-cookie-consent-category">`;
            html += `<label class="dm-cookie-consent-category-label">`;
            html += `<input type="checkbox" class="dm-cookie-consent-category-toggle" data-category="${key}" ${checked} ${disabled}>`;
            html += `<div class="dm-cookie-consent-category-info">`;
            html += `<div class="dm-cookie-consent-category-name">${category.label}`;
            if (category.required) {
                html += ' <span class="dm-cookie-consent-required">(Required)</span>';
            }
            html += '</div>';
            html += `<div class="dm-cookie-consent-category-description">${category.description}</div>`;
            html += '</div></label></div>';
        });

        html += '</div>';

        html += '<div class="dm-cookie-consent-modal-footer">';
        html += `<button type="button" class="btn btn-outline dm-cookie-consent-modal-cancel">Cancel</button>`;
        html += `<button type="button" class="btn btn-primary dm-cookie-consent-modal-save">${this.options.savePreferencesText}</button>`;
        html += '</div></div>';

        // Add backdrop
        html = `<div class="dm-cookie-consent-modal-backdrop"></div>${html}`;

        // Note: html is internally generated, not user input - safe to use directly
        this._customizeModal.innerHTML = html;
        document.body.appendChild(this._customizeModal);

        // Setup modal event handlers
        this._setupModalHandlers();
    }

    _setupEventHandlers() {
        // Accept button
        const acceptBtn = this.element.querySelector('.dm-cookie-consent-accept');
        if (acceptBtn) {
            acceptBtn.addEventListener('click', () => this.accept());
        }

        // Reject button
        const rejectBtn = this.element.querySelector('.dm-cookie-consent-reject');
        if (rejectBtn) {
            rejectBtn.addEventListener('click', () => this.reject());
        }

        // Customize button
        const customizeBtn = this.element.querySelector('.dm-cookie-consent-customize');
        if (customizeBtn) {
            customizeBtn.addEventListener('click', () => this.showCustomize());
        }

        // Backdrop click (for modal layout)
        if (this.options.backdrop && this.options.layout === 'modal') {
            const backdrop = this.element.querySelector('.dm-cookie-consent-backdrop');
            if (backdrop) {
                backdrop.addEventListener('click', () => {
                    if (!this.options.requireExplicitConsent) {
                        this.close();
                    }
                });
            }
        }
    }

    _setupModalHandlers() {
        if (!this._customizeModal) return;

        // Close button
        const closeBtn = this._customizeModal.querySelector('.dm-cookie-consent-modal-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.hideCustomize());
        }

        // Cancel button
        const cancelBtn = this._customizeModal.querySelector('.dm-cookie-consent-modal-cancel');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.hideCustomize());
        }

        // Save button
        const saveBtn = this._customizeModal.querySelector('.dm-cookie-consent-modal-save');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveCustomPreferences());
        }

        // Backdrop click
        const backdrop = this._customizeModal.querySelector('.dm-cookie-consent-modal-backdrop');
        if (backdrop) {
            backdrop.addEventListener('click', () => this.hideCustomize());
        }
    }

    _setupReopenTriggers() {
        if (!this.options.reopenSelector) return;

        document.addEventListener('click', (e) => {
            const trigger = e.target.closest(this.options.reopenSelector);
            if (trigger) {
                e.preventDefault();
                this.open();
            }
        });
    }

    /**
     * Show the banner.
     * @returns {this}
     */
    open() {
        if (this._isVisible) return this;

        this.element.style.display = '';

        if (this.options.animation) {
            requestAnimationFrame(() => {
                this.element.classList.add('dm-cookie-consent-visible');
            });
        } else {
            this.element.classList.add('dm-cookie-consent-visible');
        }

        this._isVisible = true;

        if (this.options.onShow) {
            this.options.onShow.call(this);
        }
        this._emit('show');
        return this;
    }

    /**
     * Hide the banner.
     * @returns {this}
     */
    close() {
        if (!this._isVisible) return this;

        const cleanup = () => {
            this.element.style.display = 'none';
            this._isVisible = false;

            if (this.options.onHide) {
                this.options.onHide.call(this);
            }
            this._emit('hide');
        };

        if (this.options.animation) {
            this.element.classList.remove('dm-cookie-consent-visible');
            setTimeout(cleanup, 300);
        } else {
            this.element.classList.remove('dm-cookie-consent-visible');
            cleanup();
        }
        return this;
    }

    /**
     * @returns {this}
     */
    toggle() {
        return this.isOpen() ? this.close() : this.open();
    }

    /**
     * @returns {boolean}
     */
    isOpen() {
        return this._isVisible;
    }

    // Permanent aliases. They look open/close up by name at call time, so a guard
    // patched onto instance.close still runs.
    /**
     * Alias of open().
     * @param {...any} args
     * @returns {this}
     */
    show(...args) { return this.open(...args); }
    /**
     * Alias of close().
     * @param {...any} args
     * @returns {this}
     */
    hide(...args) { return this.close(...args); }
    /**
     * Alias of isOpen().
     * @returns {boolean}
     */
    isVisible() { return this.isOpen(); }

    /**
     * Accept every category.
     * @returns {void}
     */
    accept() {
        // Accept all categories
        Object.keys(this.options.categories).forEach(key => {
            this._preferences[key] = true;
        });

        this._state = 'accepted';
        this._savePreferences();

        if (this.options.onAccept) {
            this.options.onAccept.call(this, this._preferences);
        }
        this._emit('accept', this._preferences);

        if (this.options.onChange) {
            this.options.onChange.call(this, this._state, this._preferences);
        }
        this._emit('change', this._state, this._preferences);

        if (this.options.hideAfterAction) {
            this.close();
        }
    }

    /**
     * Reject every optional category.
     * @returns {void}
     */
    reject() {
        // Reject all non-necessary categories
        Object.entries(this.options.categories).forEach(([key, category]) => {
            this._preferences[key] = category.required;
        });

        this._state = 'rejected';
        this._savePreferences();

        if (this.options.onReject) {
            this.options.onReject.call(this);
        }
        this._emit('reject');

        if (this.options.onChange) {
            this.options.onChange.call(this, this._state, this._preferences);
        }
        this._emit('change', this._state, this._preferences);

        if (this.options.hideAfterAction) {
            this.close();
        }
    }

    /**
     * Open the customise panel.
     * @returns {void}
     */
    showCustomize() {
        this._createCustomizeModal();

        // Update toggles to match current preferences
        this._customizeModal.querySelectorAll('.dm-cookie-consent-category-toggle').forEach(toggle => {
            const category = toggle.dataset.category;
            toggle.checked = this._preferences[category] || false;
        });

        this._customizeModal.style.display = 'flex';

        if (this.options.animation) {
            requestAnimationFrame(() => {
                this._customizeModal.classList.add('dm-cookie-consent-modal-visible');
            });
        } else {
            this._customizeModal.classList.add('dm-cookie-consent-modal-visible');
        }

        if (this.options.onCustomize) {
            this.options.onCustomize.call(this, this._preferences);
        }
        this._emit('customize', this._preferences);
    }

    /**
     * @returns {void}
     */
    hideCustomize() {
        if (!this._customizeModal) return;

        const cleanup = () => {
            this._customizeModal.style.display = 'none';
        };

        if (this.options.animation) {
            this._customizeModal.classList.remove('dm-cookie-consent-modal-visible');
            setTimeout(cleanup, 300);
        } else {
            this._customizeModal.classList.remove('dm-cookie-consent-modal-visible');
            cleanup();
        }
    }

    /**
     * Save the customise panel's toggles.
     * @returns {void}
     */
    saveCustomPreferences() {
        // Update preferences from toggles
        this._customizeModal.querySelectorAll('.dm-cookie-consent-category-toggle').forEach(toggle => {
            const category = toggle.dataset.category;
            this._preferences[category] = toggle.checked;
        });

        this._state = 'customized';
        this._savePreferences();

        this.hideCustomize();

        if (this.options.onAccept) {
            this.options.onAccept.call(this, this._preferences);
        }
        this._emit('accept', this._preferences);

        if (this.options.onChange) {
            this.options.onChange.call(this, this._state, this._preferences);
        }
        this._emit('change', this._state, this._preferences);

        if (this.options.hideAfterAction) {
            this.close();
        }
    }

    /**
     * @returns {CookieConsentState|null}
     */
    getState() {
        return this._state;
    }

    /**
     * A copy of the per-category choices.
     * @returns {Record<string, boolean>}
     */
    getPreferences() {
        return {...this._preferences};
    }

    /**
     * Whether a category was accepted, or (no category) whether consent was given.
     * @param {string|null} [category]
     * @returns {boolean}
     */
    isAccepted(category = null) {
        if (category) {
            return this._preferences[category] === true;
        }
        return this._state === 'accepted' || this._state === 'customized';
    }

    /**
     * Forget the stored choice.
     * @returns {void}
     */
    reset() {
        this._state = this.options.defaultState;
        this._preferences = {};

        Object.keys(this.options.categories).forEach(key => {
            const category = this.options.categories[key];
            this._preferences[key] = category.required || !this.options.requireExplicitConsent;
        });

        Domma.storage.remove(this.options.storageKey);

        if (this.options.onChange) {
            this.options.onChange.call(this, this._state, this._preferences);
        }
        this._emit('change', this._state, this._preferences);
    }

    /**
     * @returns {void}
     */
    destroy() {
        this.close();
        this.hideCustomize();
        super.destroy();
        // The factory keeps one per page; a destroyed one must not be handed out again.
        if (elements._instances.get('cookieConsent') === this) elements._instances.delete('cookieConsent');

        if (this.element) {
            this.element.remove();
            this.element = null;
        }

        if (this._customizeModal) {
            this._customizeModal.remove();
            this._customizeModal = null;
        }
    }
}

// ============================================
// Dialog Component (Alert, Confirm, Prompt)
// ============================================

/**
 * Options for E.alert / E.confirm / E.prompt (and E.dialog.*).
 * @typedef {object} DialogOptions
 * @property {string} [title=''] - Heading (basic HTML, sanitised)
 * @property {string} [message=''] - Message (basic HTML, sanitised); the first argument wins
 * @property {string} [confirmText='OK'] - Confirm button label
 * @property {string} [cancelText='Cancel'] - Cancel button label (confirm and prompt)
 * @property {string} [inputPlaceholder=''] - Prompt: input placeholder
 * @property {string} [inputValue=''] - Prompt: initial value
 * @property {string} [inputType='text'] - Prompt: input type
 * @property {string} [inputLabel] - Visible prompt label
 * @property {boolean} [inputRequired=false] - Prompt: reject empty and invalid native input
 * @property {string} [confirmPhrase] - Confirm: type this exact text to enable the action
 * @property {(value:string) => string|boolean|void|Promise<string|boolean|void>} [validate] - Prompt: return a message or false to stay open
 * @property {(value:string|boolean|undefined) => string|boolean|void|Promise<string|boolean|void>} [beforeConfirm] - Check or save before resolving. Return false or a message to retry
 * @property {string} [busyText] - Action label while waiting
 * @property {string} [errorText] - Safe fallback when a callback throws or returns false
 * @property {'small'|'medium'|'large'|'xl'} [size] - Width preset
 * @property {boolean} [animation=true]
 * @property {boolean} [backdrop=true]
 * @property {boolean} [backdropClose=false] - A backdrop click cancels
 * @property {boolean} [keyboard=true] - Esc cancels, Enter confirms
 * @property {boolean} [danger=false] - Danger-styled confirm; focus starts on Cancel
 * @property {boolean} [trapFocus=true] - Tab stays in the dialog
 * @property {boolean} [returnFocus=true] - Answering puts focus back where it was
 * @property {string} [className=''] - Extra class on the dialog
 */

/**
 * Promise-based alert, confirm and prompt dialogs.
 */
const Dialog = {
    _container: null,
    _sequence: 0,
    // Open dialogs ({overlay, handler}), oldest first; only the top one answers.
    _stack: [],

    // The top-most dialog still on the page (a dialog whose overlay was
    // removed from outside never blocks the ones opened after it).
    _topHandler() {
        for (let i = this._stack.length - 1; i >= 0; i--) {
            if (this._stack[i].overlay.isConnected) return this._stack[i].handler;
        }
        return null;
    },
    _defaults: {
        title: '',
        message: '',
        confirmText: 'OK',
        cancelText: 'Cancel',
        inputPlaceholder: '',
        inputValue: '',
        inputType: 'text',
        animation: true,
        backdrop: true,
        backdropClose: false,
        keyboard: true,
        danger: false,
        trapFocus: true,        // Tab stays in the dialog
        returnFocus: true,      // answering puts focus back where it was
        className: ''
    },

    _ensureContainer() {
        if (!this._container || !this._container.isConnected) {
            this._container = document.createElement('div');
            this._container.className = 'dm-dialog-container';
            document.body.appendChild(this._container);
        }
        return this._container;
    },

    _createDialog(type, options) {
        const opts = {...this._defaults, ...options};
        const container = this._ensureContainer();

        return new Promise((resolve) => {
            const id = 'dm-question-' + (++Dialog._sequence);
            const phrase = type === 'confirm' && typeof opts.confirmPhrase === 'string' ? opts.confirmPhrase : '';
            const animate = opts.animation && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            const opener = document.activeElement;
            // Create dialog elements
            const overlay = document.createElement('div');
            overlay.className = `dm-dialog-overlay${animate ? ' dm-dialog-animate' : ''}`;

            const dialog = document.createElement('div');
            dialog.className = `dm-dialog dm-dialog-${type}${opts.className ? ' ' + opts.className : ''}`;
            if (!opts.backdrop) overlay.classList.add('dm-dialog-clear');
            if (['small','medium','large','xl'].includes(opts.size)) dialog.classList.add('dm-dialog-' + opts.size);
            dialog.setAttribute('role', 'dialog');
            dialog.setAttribute('aria-modal', 'true');

            // Build dialog content (sanitize all user-provided strings)
            let html = '<div class="dm-dialog-content">';

            if (opts.title) {
                const safeTitle = sanitizeModule.sanitise(String(opts.title), {preset: 'basic'});
                html += `<div class="dm-dialog-header"><h3 class="dm-dialog-title">${safeTitle}</h3></div>`;
            }

            html += '<div class="dm-dialog-body">';
            if (opts.message) {
                const safeMessage = sanitizeModule.sanitise(String(opts.message), {preset: 'basic'});
                html += `<p class="dm-dialog-message">${safeMessage}</p>`;
            }

            if (type === 'prompt' || phrase) {
                const label = phrase ? 'Type “' + phrase + '” to confirm' : opts.inputLabel;
                if (label) html += `<label class="form-label" for="${id}-input">${escapeHtml(label)}</label>`;
                const placeholder = escapeHtml(phrase ? '' : opts.inputPlaceholder);
                const value = escapeHtml(phrase ? '' : opts.inputValue);
                const inputType = phrase ? 'text' : escapeHtml(opts.inputType);
                html += `<input id="${id}-input" type="${inputType}" class="dm-dialog-input form-input" placeholder="${placeholder}" value="${value}" aria-describedby="${id}-error">`;
            }
            html += `<div id="${id}-error" class="dm-dialog-error" role="alert" hidden></div>`;
            html += '</div>';

            // Footer with buttons
            html += '<div class="dm-dialog-footer">';

            if (type === 'confirm' || type === 'prompt') {
                html += `<button type="button" class="btn btn-outline dm-dialog-cancel">${sanitizeModule.sanitise(String(opts.cancelText), {preset:'basic'})}</button>`;
            }

            const confirmVariant = opts.danger ? 'btn-danger' : 'btn-primary';
            html += `<button type="button" class="btn ${confirmVariant} dm-dialog-confirm">${sanitizeModule.sanitise(String(opts.confirmText), {preset:'basic'})}</button>`;
            html += '</div></div>';

            dialog.innerHTML = html;
            overlay.appendChild(dialog);
            container.appendChild(overlay);

            // Get elements
            const confirmBtn = dialog.querySelector('.dm-dialog-confirm');
            const cancelBtn = dialog.querySelector('.dm-dialog-cancel');
            const input = dialog.querySelector('.dm-dialog-input');

            const heading = dialog.querySelector('.dm-dialog-title');
            const message = dialog.querySelector('.dm-dialog-message');
            const error = dialog.querySelector('.dm-dialog-error');
            if (heading) heading.id = id + '-title';
            if (message) message.id = id + '-message';
            if (heading || message) dialog.setAttribute('aria-labelledby', (heading || message).id);
            else dialog.setAttribute('aria-label', type);
            if (heading && message) dialog.setAttribute('aria-describedby', message.id);
            if (input && !phrase && !opts.inputLabel) {
                if (message || heading) input.setAttribute('aria-labelledby', (message || heading).id);
                else input.setAttribute('aria-label', opts.inputPlaceholder || 'Answer');
            }
            if (input && opts.inputRequired) input.required = true;
            if (phrase) confirmBtn.disabled = true;

            // Tab stays in the dialog until it is answered. Started before anything inside
            // takes focus (select() below does, in Chrome), so it knows where to hand focus
            // back; the first focus is placed below, after 50ms as it always was.
            const trap = opts.trapFocus !== false && opts.trapFocus !== 'false'
                ? createFocusTrap(dialog, {
                    initialFocus: false,
                    returnFocus: true,
                    escapeDeactivates: false,   // Escape is the dialog's (cancel)
                    allowOutsideClick: true,
                    allowOutsideFocus: 'layers',
                    allowScriptFocus: true,
                    register: false
                })
                : null;
            trap?.activate();

            // Focus management - a destructive confirm starts on Cancel, so a
            // stray Enter or Space never throws anything away.
            const focusTarget = input || (opts.danger && cancelBtn) || confirmBtn;
            // Not once answered: focus has gone back to where it was by then.
            const focusTimer = setTimeout(() => {
                if (!settled && !busy && Dialog._topHandler() === handleKeydown && !dialog.contains(document.activeElement)) {
                    focusTarget?.focus();
                }
            }, 50);

            // Select input text if present
            if (input) {
                input.select();
            }


            // Cleanup function - settles once, whichever way the dialog closes
            let settled = false;
            let busy = false;
            let detachKeys = () => {};
            const cleanup = (result) => {
                if (settled) return;
                settled = true;
                clearTimeout(focusTimer);
                const restore = Dialog._topHandler() === handleKeydown && opts.returnFocus !== false && opts.returnFocus !== 'false';
                detachKeys();
                if (trap) {
                    trap.deactivate({returnFocus: restore});
                    trap.destroy();
                }
                if (!trap && restore && opener?.isConnected) opener.focus?.();
                if (animate) {
                    overlay.inert = true;
                    overlay.classList.add('dm-dialog-closing');
                    setTimeout(() => {
                        overlay.remove();
                        resolve(result);
                    }, 200);
                } else {
                    overlay.remove();
                    resolve(result);
                }
            };

            // Event handlers
            const originalLabel = confirmBtn.innerHTML;
            const setBusy = value => {
                busy = value;
                dialog.setAttribute('aria-busy', String(value));
                confirmBtn.disabled = value || (!!phrase && input.value !== phrase);
                if (cancelBtn) cancelBtn.disabled = value;
                if (input) input.readOnly = value;
                if (value) confirmBtn.textContent = opts.busyText || 'Working…';
                else confirmBtn.innerHTML = originalLabel;
            };
            const clearError = () => {
                error.hidden = true;
                error.textContent = '';
                input?.removeAttribute('aria-invalid');
                if (phrase) confirmBtn.disabled = busy || input.value !== phrase;
            };
            input?.addEventListener('input', clearError);
            const retry = reason => {
                if (busy) setBusy(false);
                error.textContent = typeof reason === 'string' && reason ? reason : opts.errorText || 'Please try again.';
                error.hidden = false;
                input?.setAttribute('aria-invalid', 'true');
                if (Dialog._topHandler() === handleKeydown) (input || confirmBtn).focus();
            };
            const handleConfirm = async () => {
                if (settled || busy || Dialog._topHandler() !== handleKeydown) return;
                clearError();
                if (phrase && input.value !== phrase) return;
                if (input && opts.inputRequired && (!input.value.trim() || !input.validity.valid)) {
                    retry(input.validationMessage || opts.errorText || 'Enter a value.');
                    return;
                }
                const result = type === 'prompt' ? input.value : type === 'confirm' ? true : undefined;
                const checks = [type === 'prompt' && opts.validate, opts.beforeConfirm];
                for (const check of checks) {
                    if (typeof check !== 'function') continue;
                    if (!busy) setBusy(true);
                    try {
                        const outcome = await check(result);
                        if (outcome === false || (typeof outcome === 'string' && outcome)) {
                            retry(outcome);
                            return;
                        }
                    } catch {
                        retry(false);
                        return;
                    }
                }
                cleanup(result);
            };

            const handleCancel = () => {
                if (settled || busy || Dialog._topHandler() !== handleKeydown) return;
                if (type === 'prompt') {
                    cleanup(null);
                } else {
                    cleanup(false);
                }
            };

            confirmBtn.addEventListener('click', handleConfirm);
            cancelBtn?.addEventListener('click', handleCancel);

            // Backdrop click
            if (opts.backdropClose) {
                overlay.addEventListener('click', (e) => {
                    if (e.target === overlay) {
                        handleCancel();
                    }
                });
            }

            // Keyboard handling
            //
            // The dialog never acts on the key event that opened it. A dialog
            // opened from a keydown handler (Enter on a list row whose action
            // asks "Throw away the changes?") is opened mid-dispatch, and a
            // document listener added then still receives that same event as
            // it bubbles - which used to answer OK on the user's behalf. The
            // listener is therefore attached on the next task, after the
            // opening event has finished propagating, and a held key's
            // auto-repeat is ignored until the key is pressed afresh.
            const freshKeys = new Set();
            const blockRepeat = (e) => {
                if (!e.repeat) freshKeys.add(e.key);
                if ((e.key === 'Enter' || e.key === ' ') && e.repeat && !freshKeys.has(e.key)) {
                    // Stop a held key activating a dialog button natively.
                    e.preventDefault();
                }
            };
            dialog.addEventListener('keydown', blockRepeat);

            // The listener runs in the capture phase on window, so it hears
            // the key before anything beneath the dialog (an open slideover,
            // a modal, the page) and stops what it answers: Escape on a
            // confirm over a slideover closes the confirm, not both. Only the
            // top-most dialog answers; a dialog with keyboard: false answers
            // nothing but still keeps Escape from the layers beneath it.
            const consume = (e) => {
                e.preventDefault();
                e.stopImmediatePropagation();
            };
            const handleKeydown = (e) => {
                if (Dialog._topHandler() !== handleKeydown || e.isComposing || e.keyCode === 229) return;
                if (busy && (e.key === 'Enter' || e.key === 'Escape')) return consume(e);
                if (!e.repeat) freshKeys.add(e.key);
                if (e.key === 'Escape') {
                    consume(e);
                    if (opts.keyboard) handleCancel();
                } else if (e.key === 'Enter' && opts.keyboard) {
                    // A held Enter from before the dialog opened is not an answer.
                    if (e.repeat && !freshKeys.has('Enter')) return;
                    // A focused dialog button answers for itself (Enter on Cancel cancels).
                    if (typeof e.target?.closest === 'function' && e.target.closest('button, a[href]') && dialog.contains(e.target)) return;
                    // A destructive confirm is answered only through a focused
                    // button; a stray Enter is kept from the page but does nothing.
                    if ((opts.danger || phrase) && type === 'confirm') {
                        consume(e);
                        return;
                    }
                    if (type !== 'prompt' || e.target === input) {
                        consume(e);
                        handleConfirm();
                    }
                }
            };
            Dialog._stack.push({overlay, handler: handleKeydown});
            let attached = false;
            const timer = setTimeout(() => {
                if (settled) return;
                attached = true;
                window.addEventListener('keydown', handleKeydown, true);
            }, 0);
            detachKeys = () => {
                clearTimeout(timer);
                const i = Dialog._stack.findIndex((d) => d.handler === handleKeydown);
                if (i !== -1) Dialog._stack.splice(i, 1);
                if (attached) window.removeEventListener('keydown', handleKeydown, true);
            };
        });
    },

    /**
     * Show an alert dialog
     * @param {string|DialogOptions} message - The message to display, or the options
     * @param {DialogOptions} [options] - Optional configuration
     * @returns {Promise<undefined|false>} Resolves undefined on OK, false when dismissed (Esc / backdrop)
     */
    alert(message, options = {}) {
        if (typeof message === 'object') {
            options = message;
            message = options.message || '';
        }
        return this._createDialog('alert', {...options, message});
    },

    /**
     * Show a confirm dialog
     * @param {string|DialogOptions} message - The message to display, or the options
     * @param {DialogOptions} [options] - Optional configuration
     * @returns {Promise<boolean>} - True if confirmed, false if cancelled
     */
    confirm(message, options = {}) {
        if (typeof message === 'object') {
            options = message;
            message = options.message || '';
        }
        return this._createDialog('confirm', {...options, message});
    },

    /**
     * Show a prompt dialog
     * @param {string|DialogOptions} message - The message to display, or the options
     * @param {DialogOptions} [options] - Optional configuration
     * @returns {Promise<string|null>} - Input value if confirmed, null if cancelled
     */
    prompt(message, options = {}) {
        if (typeof message === 'object') {
            options = message;
            message = options.message || '';
        }
        return this._createDialog('prompt', {...options, message});
    }
};

// ============================================
// ButtonGroup Component
// ============================================

/**
 * @typedef {object} ButtonGroupOptions
 * @property {false} [named=false] - Index mode. Use named: true for unique data-value strings
 * @property {boolean} [notifyOnSet=false] - Emit change for setValue calls
 * @property {'single'|'multiple'} [mode='single'] - 'single' behaves like radios, 'multiple' like checkboxes
 * @property {string} [activeClass='active'] - Class on active buttons
 * @property {boolean} [allowEmpty=false] - Single mode: clicking the active button deselects it
 * @property {((value: number|number[]|null, index: number, button: HTMLElement|null) => void)|null} [onChange] - Selection changed (index -1 from selectAll/deselectAll)
 */
/**
 * @typedef {Omit<ButtonGroupOptions, 'named'|'onChange'> & {named: true, onChange?: (value: string|string[]|null, index: number, button: HTMLElement|null) => void}} NamedButtonGroupOptions
 */
/**
 * A button group. `E.buttonGroup()` returns the first instance; `all()` (non-enumerable) lists every
 * instance the selector made.
 * @typedef {ButtonGroup & {all(): ButtonGroup[]}} ButtonGroupInstance
 */
/**
 * Toggle group over a container's `.btn` children.
 * @template {number|string} [T=number]
 */
class ButtonGroup extends Component {
    static componentName = 'button-group';

    static defaults = {
        mode: 'single',           // 'single' (radio) or 'multiple' (checkbox)
        activeClass: 'active',
        allowEmpty: false,        // Allow no selection in single mode
        onChange: null
    };

    /**
     * @param {string|HTMLElement} selector - The group container
     * @param {ButtonGroupOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._init();
    }

    _init() {
        const el = this.element;
        if (!el) return;
        // A toolbar can contain an independent split action or nested group.
        this.buttons = Array.from(el.querySelectorAll('.btn')).filter(btn => {
            const owner = btn.parentElement.closest('.btn-split, .navbar, .btn-group, .btn-group-vertical, .btn-group-segmented, [data-dm-button-group]');
            return owner === el || !el.contains(owner);
        });
        this._original = this.buttons.map(btn => ['data-index', 'aria-pressed'].map(key => [key, btn.getAttribute(key)]));
        this._role = el.getAttribute('role');
        el.setAttribute('data-dm-button-group', '');
        if (!this._role) el.setAttribute('role', 'group');
        this.buttons.forEach((btn, index) => {
            btn.dataset.index = index;
            this._addEventListener(btn, 'click', e => {
                e.preventDefault();
                this.toggle(this._value(btn));
            });
            this._addEventListener(btn, 'keydown', e => {
                if (e.altKey || e.ctrlKey || e.metaKey) return;
                const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
                if (!keys.includes(e.key)) return;
                e.preventDefault();
                const enabled = this.buttons.filter(b => !unavailable(b) && !b.hidden);
                if (!enabled.length) return;
                const dir = ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1;
                const next = e.key === 'Home' ? enabled[0] : e.key === 'End' ? enabled.at(-1)
                    : enabled[(enabled.indexOf(btn) + dir + enabled.length) % enabled.length];
                next.focus();
                if (this.options.mode === 'single') this._apply([next], this.buttons.indexOf(next));
            });
        });
        this._sync();
    }

    _value(btn) {
        return this.options.named ? btn.dataset.value ?? btn.value : Number(btn.dataset.index);
    }

    _sync() {
        let found = false;
        for (const btn of this.buttons) {
            if (found && this.options.mode === 'single') btn.classList.remove(this.options.activeClass);
            const pressed = btn.classList.contains(this.options.activeClass);
            btn.setAttribute('aria-pressed', String(pressed));
            found ||= pressed;
        }
    }

    _apply(chosen, index = -1, notify = true) {
        const before = this.buttons.map(b => b.classList.contains(this.options.activeClass));
        this.buttons.forEach(btn => btn.classList.toggle(this.options.activeClass, chosen.includes(btn)));
        this._sync();
        if (notify && this.buttons.some((btn, i) => before[i] !== btn.classList.contains(this.options.activeClass))) {
            this._fire('change', this.getValue(), index, this.buttons[index] || null);
        }
        return this;
    }

    _selected() {
        return this.buttons.filter(btn => btn.classList.contains(this.options.activeClass));
    }

    /** @returns {T|T[]|null} */
    getValue() {
        const selected = this._selected().map(b => this._value(b));
        return this.options.mode === 'single' ? selected[0] ?? null : selected;
    }

    /** @returns {HTMLElement|HTMLElement[]|null} */
    getActive() {
        const selected = this._selected();
        return this.options.mode === 'single' ? selected[0] ?? null : selected;
    }

    /** @param {T|T[]|null} value */
    setValue(value) {
        const values = Array.isArray(value) ? value : [value];
        const chosen = this.buttons.filter(b => !unavailable(b) && values.includes(this._value(b)));
        if (!chosen.length && values.length && value != null) return this;
        return this._apply(chosen, -1, !!this.options.notifyOnSet);
    }

    /** @param {T} value */
    toggle(value) {
        const btn = this.buttons.find(b => this._value(b) === value);
        if (!btn || unavailable(btn)) return this;
        const chosen = this._selected();
        const index = this.buttons.indexOf(btn);
        if (this.options.mode === 'single') {
            return this._apply(chosen.includes(btn) && this.options.allowEmpty ? [] : [btn], index);
        }
        return this._apply(chosen.includes(btn) ? chosen.filter(b => b !== btn) : [...chosen, btn], index);
    }

    selectAll() {
        return this.options.mode === 'multiple' ? this._apply(this.buttons.filter(b => !unavailable(b))) : this;
    }

    deselectAll() {
        return this._apply([]);
    }

    destroy() {
        this.buttons.forEach((btn, i) => {
            for (const [key, value] of this._original[i]) {
                if (value === null) btn.removeAttribute(key);
                else btn.setAttribute(key, value);
            }
        });
        if (!this._role) this.element.removeAttribute('role');
        this.element.removeAttribute('data-dm-button-group');
        this._onDestroy?.();
        super.destroy();
    }
}

// ============================================
// Breadcrumbs Component
// ============================================

/**
 * A breadcrumb. A plain string is a crumb with that text and no link.
 * @typedef {object} BreadcrumbItem
 * @property {string} text - Label (HTML)
 * @property {string} [url] - Link (default '#'); the last item is never a link
 * @property {boolean} [active] - Render as the current page
 */
/**
 * @typedef {object} BreadcrumbsOptions
 * @property {(BreadcrumbItem|string)[]} [items=[]]
 * @property {'/'|'>'|'→'|'chevron'|string} [separator='/'] - A preset, or custom HTML
 * @property {boolean} [homeIcon=false] - Home icon on the first item
 * @property {boolean} [responsive=true] - Collapse on small screens
 * @property {((item: BreadcrumbItem|string, index: number, event: MouseEvent) => void)|null} [onChange] - A crumb link was clicked (setting it prevents navigation)
 */
/**
 * @typedef {Breadcrumbs} BreadcrumbsInstance
 */
/**
 * Breadcrumb trail rendered into an element.
 */
class Breadcrumbs extends Component {
    static componentName = 'breadcrumbs';

    static defaults = {
        items: [],
        separator: '/',        // '/', '>', '→', 'chevron', or custom HTML
        homeIcon: false,       // Show home icon for first item
        responsive: true,      // Collapse on mobile
        onChange: null         // Callback when item clicked
    };

    static separators = {
        '/': '/',
        '>': '›',
        '→': '→',
        'chevron': '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>'
    };

    /**
     * @param {string|HTMLElement} selector - The element to render into
     * @param {BreadcrumbsOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._init();
    }

    _init() {
        if (!this.element) return;
        this._render();
        this._bindEvents();
    }

    _getSeparatorHTML() {
        const {separator} = this.options;
        return Breadcrumbs.separators[separator] || separator;
    }

    _render() {
        const {items, homeIcon, responsive} = this.options;
        const separatorHTML = this._getSeparatorHTML();

        this.element.className = 'dm-breadcrumbs';
        if (responsive) {
            this.element.classList.add('dm-breadcrumbs-responsive');
        }

        this.element.setAttribute('aria-label', 'Breadcrumb');

        let html = '';
        items.forEach((item, index) => {
            const isLast = index === items.length - 1;
            const isFirst = index === 0;

            // Add separator (except before first item)
            if (index > 0) {
                html += `<span class="dm-breadcrumbs-separator" aria-hidden="true">${separatorHTML}</span>`;
            }

            // Item content
            let content = item.text || item;
            if (isFirst && homeIcon) {
                content = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align: middle; margin-right: 4px;"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>${content}`;
            }

            if (isLast || item.active) {
                html += `<span class="dm-breadcrumbs-item active" aria-current="page">${content}</span>`;
            } else {
                html += `<a href="${item.url || '#'}" class="dm-breadcrumbs-item dm-breadcrumbs-link" data-index="${index}">${content}</a>`;
            }
        });

        this.element.innerHTML = html;

        // Add hover styles
        this._injectStyles();
    }

    _injectStyles() {
        // Styling handled by elements.css
    }

    _bindEvents() {
        this._addEventListener(this.element, 'click', (e) => {
            const link = e.target.closest('.dm-breadcrumbs-link');
            if (link) {
                const index = parseInt(link.dataset.index, 10);
                if (this.options.onChange) e.preventDefault();
                this._fire('change', this.options.items[index], index, e);
            }
        });
    }

    /**
     * @param {(BreadcrumbItem|string)[]} items
     * @returns {this}
     */
    setItems(items) {
        this.options.items = items;
        this._render();
        return this;
    }

    /**
     * Append a crumb (it becomes the current page).
     * @param {BreadcrumbItem|string} item
     * @returns {this}
     */
    addItem(item) {
        // Remove active from previous last item
        if (this.options.items.length > 0) {
            const last = this.options.items[this.options.items.length - 1];
            if (typeof last === 'object') {
                last.active = false;
            }
        }
        this.options.items.push(item);
        this._render();
        return this;
    }

    /**
     * @param {number} index
     * @returns {this}
     */
    removeItem(index) {
        if (index >= 0 && index < this.options.items.length) {
            this.options.items.splice(index, 1);
            this._render();
        }
        return this;
    }

    /**
     * @returns {(BreadcrumbItem|string)[]}
     */
    getItems() {
        return [...this.options.items];
    }
}

// ============================================
// Navbar Component
// ============================================

/**
 * @typedef {object} NavbarPanel
 * @property {string} [heading]
 * @property {{text:string, url:string}} [link] - Header link
 * @property {1|2|3|4} [columns] - Defaults to two for up to four entries, otherwise three
 * @property {string} [chipsLabel]
 * @property {{title?:string, eyebrow?:string, points?:string[], tone?:'dark'|'light'|'accent', button?:{text:string, url:string}}} [feature]
 */
/**
 * A navbar link; `items` makes it a dropdown (nested `items` make flyouts).
 * @typedef {object} NavbarItem
 * @property {string} [text] - Label
 * @property {string} [url] - Link
 * @property {string} [icon] - Domma icon name
 * @property {boolean} [active] - Highlighted as the current page
 * @property {boolean} [external] - Opens in a new tab
 * @property {boolean} [divider] - Inside a dropdown: a divider
 * @property {NavbarItem[]} [items] - Dropdown entries
 * @property {boolean} [multiSelect] - Override multi-select for this top-level card
 * @property {boolean} [selected] - Initially checked in a multi-select card
 * @property {string|number} [value] - Application value for this choice
 * @property {NavbarPanel} [panel] - Optional card heading, feature and chip label
 * @property {string} [description] - Plain text under a card link
 * @property {boolean} [chip] - Move this link to the card footer
 * @property {boolean} [tiled] - Override icon tiles for this link
 * @property {string} [tile] - Hex colour for this icon tile
 */
/**
 * @typedef {object} NavbarBrand
 * @property {string} [text]
 * @property {string} [logo] - Logo image URL
 * @property {string} [url] - Brand link
 * @property {string} [html] - Brand markup instead of text/logo
 */
/**
 * @typedef {object} NavbarAction
 * @property {string} [text]
 * @property {string} [url]
 * @property {string} [icon] - Domma icon name
 * @property {string} [variant] - Button variant ('primary', 'outline', ...)
 */
/**
 * @typedef {object} NavbarOptions
 * @property {NavbarBrand|null} [brand=null]
 * @property {NavbarItem[]} [items=[]]
 * @property {'list'|'cards'} [dropdown='list'] - Layout for top-level dropdowns
 * @property {'rainbow'|'accent'|'neutral'|'none'} [tiles='rainbow'] - Card icon treatment
 * @property {boolean} [multiSelect=false] - Keep cards open while toggling choices
 * @property {(selected: NavbarItem[], changed: NavbarItem, event: MouseEvent) => void} [onSelectionChange] - Checked items across cards, in menu order
 * @property {boolean} [morph=false] - Animate switching between open cards
 * @property {'static'|'fixed'|'sticky'} [position='static']
 * @property {'light'|'dark'|'transparent'|string} [variant='light']
 * @property {boolean} [collapsible=true] - Hamburger menu on small screens
 * @property {number} [collapseAt=993] - Below this width (px) the bar is collapsed
 * @property {boolean} [appearOnHover=false] - Desktop: open dropdowns/flyouts on hover (click still works)
 * @property {number} [hoverCloseDelay=250] - ms of grace when the pointer leaves the bar
 * @property {NavbarAction[]} [actions=[]] - Right-side buttons
 * @property {((item: NavbarItem, index: number, event: MouseEvent, parent?: NavbarItem) => void)|null} [onItemClick] - A link was clicked (sub-items also get the parent)
 */
/**
 * @typedef {Navbar} NavbarInstance
 */
/**
 * Responsive navigation bar rendered into an element.
 */
class Navbar extends Component {
    static componentName = 'navbar';

    static defaults = {
        brand: null,            // { text, logo, url }
        items: [],              // [{ text, url, active, items (for dropdown) }]
        position: 'static',     // 'static', 'fixed', 'sticky'
        variant: 'light',       // 'light', 'dark', 'transparent'
        collapsible: true,      // Mobile hamburger menu
        collapseAt: 993,        // Below this width the bar is collapsed. Matches the
                                //   `@media (min-width: 993px)` switch in elements.css -
                                //   at 768 the JS thought it was on desktop while the
                                //   stylesheet was already showing the mobile drawer.
        dropdown: 'list',
        multiSelect: false,
        tiles: 'rainbow',
        morph: false,
        appearOnHover: false,   // Desktop: reveal dropdowns/flyouts on hover (click still works as fallback)
        hoverCloseDelay: 250,   // ms of grace when the pointer leaves the bar, so the
                                //   gap between a toggle and its menu can be crossed
        actions: [],            // Right-side buttons/elements [{ text, url, variant }]
        onItemClick: null
    };

    /**
     * @param {string|HTMLElement} selector - The element to render into
     * @param {NavbarOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._isCollapsed = true;
        this._choices = new Map();
        this._pinned = null;          // dropdown a click has pinned open
        this._hoverSuppressed = null; // dropdown a click has just closed
        this._navCloseTimer = null;
        this._init();
    }

    _init() {
        if (!this.element) return;
        this._render();
        this._bindEvents();
    }

    _render() {
        const {brand, items, position, variant, collapsible, actions} = this.options;

        // Set up navbar element
        this.element.className = 'navbar';
        this.element.classList.add(`navbar-${variant}`);
        if (position !== 'static') {
            this.element.classList.add(`navbar-${position}`);
        }

        this.element.setAttribute('role', 'navigation');

        let html = '<div class="navbar-container">';

        // Brand section
        if (brand) {
            html += '<div class="navbar-brand">';
            if (brand.url) {
                html += `<a href="${brand.url}" class="navbar-brand-link">`;
            }
            // Support custom HTML or standard logo/text
            if (brand.html) {
                html += brand.html;
            } else {
                if (brand.logo) {
                    html += `<img src="${brand.logo}" alt="${brand.text || ''}" class="navbar-logo">`;
                }
                if (brand.text) {
                    html += `<span class="navbar-brand-text">${brand.text}</span>`;
                }
            }
            if (brand.url) {
                html += '</a>';
            }
            html += '</div>';
        }

        // Mobile toggle button
        if (collapsible) {
            html += `
                <button type="button" class="navbar-toggle" aria-label="Toggle navigation" aria-expanded="false">
                    <span class="navbar-toggle-icon"></span>
                </button>
            `;
        }

        // Nav items container
        html += '<div class="navbar-collapse">';
        html += '<ul class="navbar-nav">';

        // Render items recursively so dropdowns can nest to any depth.
        html += this._renderItems(items, 0, '');

        html += '</ul>';

        // Actions section
        if (actions && actions.length > 0) {
            html += '<div class="navbar-actions">';
            actions.forEach((action, index) => {
                const variant = action.variant || 'primary';
                const actionIconHTML = action.icon ? `<span data-icon="${action.icon}" data-size="16" style="margin-right: 6px; vertical-align: middle;"></span>` : '';
                html += `<a href="${action.url || '#'}" class="navbar-action dm-btn dm-btn-${variant} btn btn-${variant}" data-action="${index}">${actionIconHTML}${action.text}</a>`;
            });
            html += '</div>';
        }

        html += '</div>'; // .navbar-collapse
        html += '</div>'; // .navbar-container

        this.element.innerHTML = html;

        // Store references
        this._toggle = this.element.querySelector('.navbar-toggle');
        this._collapse = this.element.querySelector('.navbar-collapse');

        this._pinned = this._hoverSuppressed = null;
        this._isCollapsed = true;
        this._scanIcons();
        if (this.options.dropdown === 'cards') this.useDropdownCards();
    }

    /**
     * Apply cards after a host has decorated the links with badges or custom labels.
     * @param {{tiles?: NavbarOptions['tiles'], morph?: boolean, renderEntry?: (link: HTMLAnchorElement, item: NavbarItem, index: number, tiles: string) => void}} [options]
     * @returns {this}
     */
    useDropdownCards(options = {}) {
        Object.assign(this.options, {dropdown: 'cards'}, options);
        buildNavbarCards(this.element, this.options.items, this.options, this._choices);
        this._scanIcons();
        this._syncCardGroups();
        return this;
    }

    /** @returns {NavbarItem[]} Checked choices, in original item order. */
    getSelectedItems() {
        return [...this._choices].filter(([, choice]) => choice.checked)
            .sort(([a], [b]) => a.localeCompare(b, 'en', {numeric: true}))
            .map(([, choice]) => choice.item);
    }

    /** Dismiss open dropdowns without moving focus. */
    closeDropdowns() {
        this._pinned = null;
        this._reconcileDropdowns(null, true);
        return this;
    }

    _syncCardGroups() {
        const desktop = window.innerWidth >= 993;
        for (const button of this.element.querySelectorAll('.dm-nc-group > .navbar-submenu-toggle')) {
            button.disabled = desktop;
            if (desktop) button.removeAttribute('aria-expanded');
            else button.setAttribute('aria-expanded', String(button.parentElement.classList.contains('open')));
        }
    }

    /**
     * Render a list of nav items as <li> markup, recursing into `items` so
     * dropdowns can nest to arbitrary depth.
     *   depth 0  -> top-level bar items (button toggle / plain link)
     *   depth >0 -> dropdown-menu entries (submenu toggle / dropdown item)
     * `pathPrefix` is the dotted index path of the parent ('' at the root),
     * emitted as data-path so click handling works at any depth.
     */
    _renderItems(list, depth, pathPrefix) {
        let html = '';
        (list || []).forEach((item, i) => {
            const path = pathPrefix === '' ? `${i}` : `${pathPrefix}.${i}`;
            if (item.divider) {
                html += `<li class="navbar-dropdown-divider"></li>`;
                return;
            }
            const hasChildren = item.items && item.items.length > 0;
            const iconSize = depth === 0 ? 18 : 16;
            const iconHTML = item.icon ? `<span data-icon="${item.icon}" data-size="${iconSize}" style="margin-right: 6px; vertical-align: middle;"></span>` : '';
            const caret = `<svg class="navbar-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>`;

            if (hasChildren) {
                if (depth === 0) {
                    html += `<li class="navbar-item navbar-dropdown">`;
                    html += `<button type="button" aria-expanded="false" class="navbar-link navbar-dropdown-toggle" data-index="${i}" data-path="${path}">${iconHTML}${item.text}${caret}</button>`;
                    html += `<ul class="navbar-dropdown-menu">`;
                } else {
                    // Nested submenu: a toggle styled like a dropdown item that
                    // flies the child menu out to the side.
                    html += `<li class="navbar-item navbar-dropdown navbar-dropdown-sub">`;
                    html += `<button type="button" aria-expanded="false" class="navbar-dropdown-toggle navbar-submenu-toggle" data-path="${path}">${iconHTML}${item.text}${caret}</button>`;
                    html += `<ul class="navbar-dropdown-menu navbar-dropdown-submenu">`;
                }
                html += this._renderItems(item.items, depth + 1, path);
                html += `</ul></li>`;
            } else {
                const url = item.url || '#';
                const isExternal = item.external || url.startsWith('http://') || url.startsWith('https://');
                const target = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
                if (depth === 0) {
                    html += `<li class="navbar-item"><a href="${url}"${item.active ? ' aria-current="page"' : ''} class="navbar-link${item.active ? ' active' : ''}" data-index="${i}" data-path="${path}"${target}>${iconHTML}${item.text}</a></li>`;
                } else {
                    // Preserve the legacy data-index/data-subindex pair on the
                    // first dropdown level so existing onItemClick callers keep working.
                    const compat = depth === 1 ? ` data-index="${pathPrefix}" data-subindex="${i}"` : '';
                    html += `<li><a href="${url}" class="navbar-dropdown-item" data-path="${path}"${compat}${target}>${iconHTML}${item.text}</a></li>`;
                }
            }
        });
        return html;
    }

    _scanIcons() {
        if (typeof window.Domma !== 'undefined' && window.Domma.icons && window.Domma.icons.scan) {
            window.Domma.icons.scan(this.element);
        }
    }

    _bindEvents() {
        // Delegate so replacing the items also leaves the mobile toggle working.
        this._addEventListener(this.element, 'click', e => {
            if (this._toggle && this._toggle.contains(e.target)) this.toggle();
            if (this.options.dropdown === 'cards' && e.target.closest('.dm-nc-card a')) {
                this._pinned = null;
                this._reconcileDropdowns(null, true);
                if (window.innerWidth < this.options.collapseAt) this.collapse();
            }
        });
        this._addEventListener(this.element, 'keydown', e => {
            if (e.key !== 'Escape') return;
            const open = this.element.querySelector('.navbar-nav > .navbar-dropdown.open');
            if (!open) return;
            this._pinned = null;
            this._hoverSuppressed = open;
            this._reconcileDropdowns(null, true);
            open.querySelector('.navbar-dropdown-toggle')?.focus();
        });

        // Nav link clicks
        this._addEventListener(this.element, 'click', (e) => {
            const link = e.target.closest('.navbar-link:not(.navbar-dropdown-toggle)');
            if (link) {
                const index = parseInt(link.dataset.index, 10);
                if (this.options.onItemClick) e.preventDefault();
                this._fire('itemclick', this.options.items[index], index, e);
                // Collapse on mobile after click
                if (window.innerWidth < this.options.collapseAt) {
                    this.collapse();
                }
            }

            // Dropdown item clicks (resolved by data-path, any depth)
            const dropdownItem = e.target.closest('.navbar-dropdown-item');
            if (dropdownItem) {
                const path = dropdownItem.dataset.path;
                const choice = this._choices.get(path);
                if (choice) {
                    e.preventDefault();
                    this._pinned = dropdownItem.closest('.dm-nc-multiple');
                    choice.checked = !choice.checked;
                    dropdownItem.setAttribute('aria-checked', String(choice.checked));
                    this._fire('selectionchange', this.getSelectedItems(), choice.item, e);
                    return;
                }
                if (this.options.onItemClick) e.preventDefault();
                const parts = path
                    ? path.split('.').map(n => parseInt(n, 10))
                    : [parseInt(dropdownItem.dataset.index, 10), parseInt(dropdownItem.dataset.subindex, 10)];
                let parent = {items: this.options.items};
                for (let k = 0; k < parts.length - 1; k++) parent = parent.items[parts[k]];
                const subIndex = parts[parts.length - 1];
                const item = parent.items[subIndex];
                const parentItem = parent.items === this.options.items ? null : parent;
                this._fire('itemclick', item, subIndex, e, parentItem);
            }
        });

        // Dropdown toggle. A click *pins* the dropdown: it stays open until it is
        // clicked again, or something outside it is. Pinning is what makes the
        // click meaningful when appearOnHover is also on - a plain class toggle
        // was undone by the very next mousemove, so the menu appeared to ignore
        // the click. It also closes sibling dropdowns, which a toggle did not.
        this._addEventListener(this.element, 'click', (e) => {
            const toggle = e.target.closest('.navbar-dropdown-toggle');
            if (!toggle) return;

            const dropdown = toggle.closest('.navbar-dropdown');

            // Keep the parent pinned when a mobile group is expanded or collapsed.
            const multiple = dropdown.closest('.dm-nc-multiple');
            if (multiple && multiple !== dropdown) {
                this._pinned = multiple;
                this._reconcileDropdowns(dropdown.classList.contains('open') ? dropdown.parentElement : dropdown);
                return;
            }
            if (this._pinned === dropdown || (multiple && dropdown.classList.contains('open'))) {
                this._pinned = null;
                // The pointer has not moved, so hover would reopen this one
                // immediately. Hold it shut until the pointer leaves it.
                this._hoverSuppressed = dropdown;
                this._reconcileDropdowns(null, true);
                return;
            }

            this._pinned = dropdown;
            this._hoverSuppressed = null;
            this._reconcileDropdowns(dropdown);
        });

        // Close dropdowns on outside click
        this._addEventListener(document, 'click', (e) => {
            if (this._pinned?.classList.contains('dm-nc-multiple')) return;
            if (!this.element.contains(e.target) || !e.target.closest('.navbar-dropdown')) {
                this._pinned = null;
                this._hoverSuppressed = null;
                this._reconcileDropdowns(null, true);
            }
        });

        // Handle resize
        this._addEventListener(window, 'resize', () => {
            if (this.options.dropdown === 'cards') {
                this._syncCardGroups();
                if (window.innerWidth >= 993 || this.element.closest('.btn-split')) {
                    this.element.querySelectorAll('.navbar-dropdown.open > .dm-nc-card').forEach(menu => placeNavbarCard(menu));
                }
            }
            if (window.innerWidth >= this.options.collapseAt) {
                this._collapse?.classList.remove('show');
                this._isCollapsed = true;
                if (this._toggle) {
                    this._toggle.setAttribute('aria-expanded', 'false');
                }
            }
        });

        // Optional hover-to-reveal (desktop). Delegated on this.element - like the
        // click handlers above - so it survives setItems()/setActive() re-renders,
        // which replace the inner DOM. Click stays a working fallback for touch and
        // keyboard users. mouseover/mouseout bubble (unlike mouseenter/mouseleave),
        // so one pair of listeners covers every present and future dropdown.
        if (this.options.appearOnHover) {
            this._addEventListener(this.element, 'mouseover', (e) => {
                if (window.innerWidth < this.options.collapseAt) return;
                if (!e.target.closest('.navbar-dropdown')) return;
                if (this._pinned?.classList.contains('dm-nc-multiple') || e.target.closest('.dm-nc-multiple')) return;
                // A click has just closed this one - respect that until the
                // pointer moves off it, or the two fight over the same node.
                if (this._hoverSuppressed && this._hoverSuppressed.contains(e.target)) return;
                this._hoverSuppressed = null;
                clearTimeout(this._navCloseTimer);
                this._reconcileDropdowns(e.target);
            });

            this._addEventListener(this.element, 'mouseout', (e) => {
                if (window.innerWidth < this.options.collapseAt) return;
                // Ignore moves that stay inside the navbar; only act on a real exit.
                if (e.relatedTarget && this.element.contains(e.relatedTarget)) return;
                clearTimeout(this._navCloseTimer);
                // The menu hangs a few px below its toggle, so the pointer crosses
                // a strip of page on the way down. Closing on the instant of that
                // mouseout is what made a hover menu vanish unless you moved fast
                // enough to jump the gap between two pointer events.
                this._navCloseTimer = setTimeout(() => {
                    this._reconcileDropdowns(null);
                }, this.options.hoverCloseDelay);
            });
        }
    }

    /**
     * Open every .navbar-dropdown on the path from `target` up to the navbar - so
     * a hovered flyout keeps its parents open - and close the rest. A pinned
     * dropdown is added to that path whatever the pointer is doing, unless
     * `force` says the pin itself is being cleared.
     */
    _reconcileDropdowns(target, force = false) {
        const chain = new Set();
        const addChain = (node) => {
            for (let n = node; n && n !== this.element; n = n.parentElement) {
                if (n.classList && n.classList.contains('navbar-dropdown')) chain.add(n);
            }
        };

        addChain(target);
        if (!force && this._pinned) addChain(this._pinned);

        const previous = this.options.morph && this.options.dropdown === 'cards'
            ? this.element.querySelector('.navbar-dropdown.open > .dm-nc-card')?.getBoundingClientRect() : null;
        this.element.querySelectorAll('.navbar-dropdown').forEach((dd) => {
            const toggle = dd.querySelector(':scope > .navbar-dropdown-toggle');
            if (toggle && !toggle.disabled) toggle.setAttribute('aria-expanded', String(chain.has(dd)));
            if (chain.has(dd)) {
                if (!dd.classList.contains('open')) {
                    dd.classList.add('open');
                    this._positionMenu(dd, previous);
                }
            } else {
                if (dd.classList.contains('open')) {
                    dd.classList.remove('open');
                    const card = dd.querySelector(':scope > .dm-nc-card');
                    if (card) delete card.dataset.ncMorph;
                }
            }
        });
    }

    /**
     * Keep an opening dropdown/flyout inside the viewport. Dropdown menus are
     * absolutely positioned (top-level opens downward at left:0; nested submenus
     * fly out at left:100%/top:0) with no built-in collision handling, so deep or
     * low menus would run off the right/bottom edge and be unreachable. On open we
     * measure and reposition: flip horizontally past the right edge, and either
     * shift a flyout up or cap+scroll a top-level list past the bottom edge.
     * Desktop only - below collapseAt the menu renders inline in the drawer.
     */
    _positionMenu(dropdown, previous = null) {
        if (this.options.dropdown === 'cards') {
            if (dropdown.classList.contains('dm-nc-group')) return;
            const card = dropdown.querySelector(':scope > .dm-nc-card');
            if (card) {
                if (window.innerWidth >= 993 || card.closest('.btn-split')) placeNavbarCard(card, previous);
                return;
            }
        }
        if (window.innerWidth < this.options.collapseAt) return;
        const menu = dropdown.querySelector(':scope > .navbar-dropdown-menu');
        if (!menu) return;
        const isSub = menu.classList.contains('navbar-dropdown-submenu');
        const M = 8; // viewport safety margin (px)
        // Reset any previous adjustment so each open re-measures cleanly.
        menu.classList.remove('navbar-dropdown-flip-x', 'navbar-dropdown-flip-end');
        menu.style.top = '';
        menu.style.maxHeight = '';
        menu.style.overflowY = '';
        requestAnimationFrame(() => {
            let r = menu.getBoundingClientRect();
            if (!r.width && !r.height) return; // not actually visible
            // Horizontal: flip a sideways flyout to the left, or right-align a
            // top-level menu, when it overruns the right edge.
            if (r.right > window.innerWidth - M) {
                menu.classList.add(isSub ? 'navbar-dropdown-flip-x' : 'navbar-dropdown-flip-end');
                r = menu.getBoundingClientRect();
            }
            // Vertical: a flyout can move up freely; a top-level list is anchored
            // under the bar, so cap its height and scroll instead - but only when
            // it has no nested flyouts of its own (which scrolling would clip).
            const over = r.bottom - (window.innerHeight - M);
            if (over > 0) {
                if (isSub) {
                    menu.style.top = (-Math.min(Math.ceil(over), Math.floor(r.top - M))) + 'px';
                } else if (!menu.querySelector('.navbar-dropdown-sub')) {
                    menu.style.maxHeight = Math.max(120, Math.floor(window.innerHeight - r.top - M)) + 'px';
                    menu.style.overflowY = 'auto';
                }
            }
        });
    }

    /**
     * Mark one top-level item active.
     * @param {number} index
     * @returns {this}
     */
    setActive(index) {
        this.options.items.forEach((item, i) => {
            item.active = i === index;
        });
        this._render();
        return this;
    }

    /**
     * @param {NavbarItem[]} items
     * @returns {this}
     */
    setItems(items) {
        this._choices.clear();
        this.options.items = items;
        this._render();
        return this;
    }

    /**
     * Open the collapsed (mobile) menu.
     * @returns {this}
     */
    expand() {
        if (this._collapse) {
            this._collapse.classList.add('show');
            this._isCollapsed = false;
            if (this._toggle) {
                this._toggle.setAttribute('aria-expanded', 'true');
            }
        }
        return this;
    }

    /**
     * Close the collapsed (mobile) menu.
     * @returns {this}
     */
    collapse() {
        if (this._collapse) {
            this._collapse.classList.remove('show');
            this._isCollapsed = true;
            if (this._toggle) {
                this._toggle.setAttribute('aria-expanded', 'false');
            }
        }
        return this;
    }

    /**
     * @returns {this}
     */
    toggle() {
        return this._isCollapsed ? this.expand() : this.collapse();
    }

    /**
     * @returns {boolean}
     */
    isCollapsed() {
        return this._isCollapsed;
    }

    /**
     * @returns {void}
     */
    destroy() {
        clearTimeout(this._navCloseTimer);
        this._pinned = null;
        this._hoverSuppressed = null;
        super.destroy();
    }
}


// ============================================
// Sidebar Component
// ============================================

/**
 * A sidebar entry: a link, a heading, a divider, or (with `items`) an expandable group.
 * @typedef {object} SidebarItem
 * @property {string} [text] - Label (HTML)
 * @property {string} [url] - Link
 * @property {string} [icon] - Domma icon name
 * @property {string} [section] - Section key; setActive(section) highlights it, and clicking it makes it active
 * @property {string|number} [badge] - Badge text
 * @property {string} [heading] - Render as a heading with this text
 * @property {boolean} [divider] - Render as a divider
 * @property {SidebarItem[]} [items] - Children (an expandable group)
 */
/**
 * @typedef {object} SidebarOptions
 * @property {boolean} [favourites=false] - Pin section links and filter navigation
 * @property {string} [favouritesKey] - Optional local storage key for pinned sections
 * @property {boolean} [revealActive=false] - Expand ancestors of the active section
 * @property {'left'|'right'} [position='left']
 * @property {boolean} [fixed=true] - Fixed rather than static positioning
 * @property {string} [width='250px']
 * @property {string} [top='0'] - Top offset, e.g. '60px' under a navbar
 * @property {{title?: string, toggle?: boolean, icon?: string}|null} [header=null] - Header; `toggle: false` hides its close button
 * @property {SidebarItem[]} [items=[]]
 * @property {{text?: string, html?: string}|null} [footer=null]
 * @property {'light'|'dark'|'theme'} [variant='dark'] - 'theme' follows the active theme
 * @property {boolean} [collapsible=true] - Toggle on small screens
 * @property {number} [collapseAt=768] - Breakpoint in px
 * @property {string|null} [activeSection=null] - Initially active section
 * @property {string[]} [expandedSections=[]] - Initially expanded groups (their paths)
 * @property {boolean} [persistExpanded=false] - Remember expanded groups in localStorage
 * @property {string|null} [persistKey=null] - Storage key for that
 * @property {number} [animationDuration=200] - ms
 * @property {boolean} [push=true] - Push the content aside rather than overlay it
 * @property {string} [contentSelector='.main-content'] - The content pushed aside
 * @property {boolean} [scrollSpy=false] - Track the active section while scrolling
 * @property {string} [scrollSpyOffset='-100px 0px -50% 0px'] - IntersectionObserver rootMargin
 * @property {number} [scrollSpyThreshold=0.5] - IntersectionObserver threshold
 * @property {boolean} [floating=false] - Floating toggle at the bottom left
 * @property {string|null} [customContent=null] - HTML to show instead of items
 * @property {boolean} [collapsibleDesktop=false] - Desktop collapse to icons only
 * @property {string} [collapsedWidth='60px'] - Width when collapsed
 * @property {boolean} [persistCollapsed=false] - Remember the collapsed state
 * @property {string|null} [persistCollapseKey=null] - Storage key for that
 * @property {((item: SidebarItem|null, path: string, event: MouseEvent) => void)|null} [onItemClick] - A link was clicked; path is its index path ('2.0')
 * @property {(() => boolean|void)|null} [onBeforeOpen] - Return false to keep it closed
 * @property {(() => boolean|void)|null} [onBeforeClose] - Return false to keep it open
 * @property {((isOpen: boolean) => void)|null} [onToggle] - Opened or closed
 * @property {((item?: SidebarItem, depth?: number) => void)|null} [onExpand] - A group expanded (no arguments: the desktop sidebar expanded)
 * @property {((item?: SidebarItem, depth?: number) => void)|null} [onCollapse] - A group collapsed (no arguments: the desktop sidebar collapsed)
 */
/**
 * @typedef {Sidebar} SidebarInstance
 */
/**
 * Navigation sidebar rendered into an element.
 */
class Sidebar extends Component {
    static componentName = 'sidebar';

    static defaults = {
        position: 'left',           // 'left', 'right'
        fixed: true,                // Fixed or static positioning
        width: '250px',             // Sidebar width
        top: '0',                   // Top offset (e.g., '60px' for navbar)
        header: null,               // { title, toggle: true/false, icon }
        items: [],                  // Navigation items array
        footer: null,               // Footer content { text, html }
        variant: 'dark',            // 'light', 'dark', or 'theme' to follow the active theme
        collapsible: true,          // Mobile toggle behaviour
        collapseAt: 768,            // Breakpoint
        activeSection: null,        // Current active section
        expandedSections: [],       // Initially expanded sections (for persistence)
        persistExpanded: false,     // Persist expanded state to localStorage
        persistKey: null,           // Storage key for persistence
        animationDuration: 200,     // Animation duration in ms
        push: true,                 // Push content instead of overlay
        contentSelector: '.main-content', // Element to push when sidebar opens
        scrollSpy: false,           // Enable scroll-spy active tracking
        scrollSpyOffset: '-100px 0px -50% 0px', // IntersectionObserver rootMargin
        scrollSpyThreshold: 0.5,    // Intersection threshold
        floating: false,            // Bottom-left floating position
        customContent: null,        // HTML to inject instead of items
        collapsibleDesktop: false,  // Enable desktop collapse (icon-only mode)
        collapsedWidth: '60px',     // Width when collapsed
        persistCollapsed: false,    // Save collapsed state to localStorage
        persistCollapseKey: null,   // localStorage key for collapsed state
        onItemClick: null,          // Click callback (item, index, event)
        onBeforeOpen: null,         // return false to keep it closed
        onBeforeClose: null,        // return false to keep it open
        onToggle: null,             // Toggle callback (isOpen)
        onExpand: null,             // Submenu expand callback (item, depth)
        onCollapse: null            // Submenu collapse callback (item, depth)
    };

    /**
     * @param {string|HTMLElement} selector - The element to render into
     * @param {SidebarOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._isOpen = false;
        this._isCollapsed = false;
        this._expandedItems = new Set(this.options.expandedSections || []);
        this._favourites = new Set();
        if (this.options.favourites && this.options.favouritesKey) {
            try {
                const keys = JSON.parse(localStorage.getItem(this.options.favouritesKey) || '[]');
                if (Array.isArray(keys)) this._favourites = new Set(keys.filter(key => typeof key === 'string'));
            } catch { /* Storage is optional. */ }
        }
        this._init();
    }

    _init() {
        if (!this.element) return;
        this._loadExpandedState();
        this._loadCollapsedState();
        this._findContentElement();
        this._render();
        this._bindEvents();
        this._scanIcons();
        this._handleInitialPushState();

        // Initialize scroll-spy if enabled
        if (this.options.scrollSpy) {
            this._initScrollSpy();
        }

        // Create floating toggle if initially collapsed
        if (this._isCollapsed && this.options.collapsibleDesktop) {
            // Wait for next tick to ensure DOM is ready
            this._toggleTimer = setTimeout(() => {
                if (this._isCollapsed) this._createFloatingToggle();
            }, 0);
        }
    }

    _findContentElement() {
        if (this.options.push && this.options.contentSelector) {
            this._contentElement = document.querySelector(this.options.contentSelector);
            if (!this._contentElement) {
                console.warn(`[Sidebar] Push mode enabled but content element "${this.options.contentSelector}" not found`);
            }
        }
    }

    _handleInitialPushState() {
        // For non-collapsible or desktop sidebars that are always visible, apply push immediately
        if (this.options.push && this._contentElement) {
            const isDesktop = window.innerWidth >= this.options.collapseAt;
            const alwaysVisible = !this.options.collapsible || isDesktop;

            if (alwaysVisible) {
                this._applyPush();
            }
        }
    }

    _render() {
        const {position, fixed, width, top, header, items, footer, variant, collapsible, collapsibleDesktop, collapsedWidth} = this.options;

        // Set up sidebar element
        this.element.className = 'sidebar';
        this.element.classList.add(`sidebar-${variant}`);
        this.element.classList.add(`sidebar-${position}`);

        if (fixed) {
            this.element.classList.add('sidebar-fixed');
        }

        // Enable desktop collapse mode
        if (collapsibleDesktop) {
            this.element.classList.add('sidebar-desktop-collapsible');
        }

        // Apply collapsed state if loaded from storage
        if (this._isCollapsed && collapsibleDesktop) {
            this.element.classList.add('sidebar-collapsed');
        }

        // Apply custom styles
        if (width) {
            this.element.style.setProperty('--sidebar-width', width);
            this.element.style.width = width;
        }
        if (collapsedWidth) {
            this.element.style.setProperty('--sidebar-collapsed-width', collapsedWidth);
        }
        if (top && fixed) {
            this.element.style.top = top;
            // Calculate height based on top offset
            this.element.style.height = `calc(100vh - ${top})`;
        }

        this.element.setAttribute('role', 'navigation');
        this.element.setAttribute('aria-label', 'Sidebar navigation');

        let html = '';

        // Header section
        if (header) {
            html += '<div class="sidebar-header">';
            if (header.icon) {
                html += `<span class="sidebar-header-icon" data-icon="${header.icon}" data-size="24"></span>`;
            }
            if (header.title) {
                html += `<h3 class="sidebar-header-title">${header.title}</h3>`;
            }
            if (collapsible && header.toggle !== false) {
                // Use appropriate icon based on collapse state and position
                const collapseIcon = this.options.position === 'right' ? 'chevron-right' : 'chevron-left';
                const currentIcon = (this._isCollapsed && collapsibleDesktop) ? 'chevron-right' : collapseIcon;

                html += `
                    <button type="button" class="sidebar-toggle-btn" aria-label="Toggle sidebar" aria-expanded="${this._isOpen}">
                        <span class="sidebar-toggle-icon" data-icon="${currentIcon}" data-size="20"></span>
                    </button>
                `;
            }
            html += '</div>';
        }

        if (this.options.favourites) {
            html += '<button type="button" class="dm-favourite-filter" aria-pressed="false">Favourites only</button>';
        }

        // Navigation items
        html += '<nav class="sidebar-nav">';
        html += this._renderItems(items);
        html += '</nav>';

        // Footer section
        if (footer) {
            html += '<div class="sidebar-footer">';
            if (footer.html) {
                html += footer.html;
            } else if (footer.text) {
                html += `<p class="sidebar-footer-text">${footer.text}</p>`;
            }
            html += '</div>';
        }

        this.element.innerHTML = html;

        // Store references
        this._toggle = this.element.querySelector('.sidebar-toggle-btn');
        this._nav = this.element.querySelector('.sidebar-nav');
        this._syncNavigation();
        this._overlay = null; // Created on demand
        this._floatingToggle = null; // Created when collapsed
    }

    _renderItems(items, depth = 0, parentPath = '') {
        if (!items || items.length === 0) return '';

        let html = `<ul class="sidebar-menu" data-depth="${depth}">`;

        items.forEach((item, index) => {
            const itemPath = parentPath ? `${parentPath}.${index}` : `${index}`;

            // Divider
            if (item.divider) {
                html += '<li class="sidebar-divider"></li>';
                return;
            }

            // Section heading
            if (item.heading) {
                html += `<li class="sidebar-heading">${item.heading}</li>`;
                return;
            }

            const hasChildren = item.items && item.items.length > 0;
            const isExpanded = this._expandedItems.has(itemPath);
            const isActive = item.section === this.options.activeSection;

            html += `<li class="sidebar-item ${hasChildren ? 'has-children' : ''} ${isExpanded ? 'open' : ''}" data-path="${itemPath}" data-depth="${depth}">`;

            // Render link or toggle
            if (hasChildren) {
                html += `
                    <button type="button" aria-expanded="${isExpanded}" class="sidebar-link sidebar-link-toggle ${isActive ? 'active' : ''}" data-path="${itemPath}">
                        ${item.icon ? `<span class="sidebar-icon" data-icon="${item.icon}" data-size="18"></span>` : ''}
                        <span class="sidebar-text">${item.text}</span>
                        ${item.badge ? `<span class="sidebar-badge">${item.badge}</span>` : ''}
                        <svg class="sidebar-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M9 18l6-6-6-6"/>
                        </svg>
                    </button>
                `;
            } else {
                html += `
                    <a href="${item.url || '#'}" class="sidebar-link ${isActive ? 'active' : ''}" data-path="${itemPath}" ${item.section ? `data-section="${item.section}"` : ''}>
                        ${item.icon ? `<span class="sidebar-icon" data-icon="${item.icon}" data-size="18"></span>` : ''}
                        <span class="sidebar-text">${item.text}</span>
                        ${item.badge ? `<span class="sidebar-badge">${item.badge}</span>` : ''}
                    </a>
                `;
            }

            // Recursively render children
            if (hasChildren) {
                html += `<div class="sidebar-submenu" ${isExpanded ? 'style="display: block;"' : ''}>`;
                html += this._renderItems(item.items, depth + 1, itemPath);
                html += '</div>';
            }

            html += '</li>';
        });

        html += '</ul>';
        return html;
    }

    _refreshNavigation() {
        this._nav.innerHTML = this._renderItems(this.options.items);
        this._syncNavigation();
        this._scanIcons();
        if (this.options.scrollSpy) {
            this._scrollSpyObserver?.disconnect();
            this._initScrollSpy();
        }
    }

    _syncNavigation() {
        if (this.options.favourites) {
            this._nav.querySelectorAll('a[data-section]').forEach(link => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'dm-favourite';
                button.setAttribute('aria-label', 'Favourite ' + link.querySelector('.sidebar-text').textContent);
                link.after(button);
            });
            this._filterFavourites();
        }
        if (this.options.activeSection) this.setActive(this.options.activeSection);
    }

    _filterFavourites() {
        const filter = this.element.querySelector('.dm-favourite-filter');
        filter.setAttribute('aria-pressed', String(!!this._onlyFavourites));
        this._nav.querySelectorAll('.dm-favourite').forEach(button => {
            const selected = this._favourites.has(button.previousElementSibling.dataset.section);
            button.setAttribute('aria-pressed', String(selected));
            button.textContent = selected ? '★' : '☆';
        });
        this._nav.querySelectorAll('li').forEach(row => {
            row.hidden = !!this._onlyFavourites && !row.querySelector('.dm-favourite[aria-pressed="true"]');
        });
    }

    /** @returns {string[]} */
    getFavourites() { return [...this._favourites]; }

    _bindEvents() {
        if (this.options.favourites) this._addEventListener(this.element, 'click', event => {
            const button = event.target.closest('.dm-favourite, .dm-favourite-filter');
            if (!button) return;
            if (button.classList.contains('dm-favourite-filter')) {
                this._onlyFavourites = !this._onlyFavourites;
            } else {
                const key = button.previousElementSibling.dataset.section;
                if (this._favourites.has(key)) this._favourites.delete(key);
                else this._favourites.add(key);
                if (this.options.favouritesKey) {
                    try { localStorage.setItem(this.options.favouritesKey, JSON.stringify(this.getFavourites())); }
                    catch { /* Retain changes in memory. */ }
                }
            }
            this._filterFavourites();
            if (button.closest('[hidden]')) this.element.querySelector('.dm-favourite-filter').focus();
        });
        this._addEventListener(this.element, 'keydown', event => {
            if (event.key === 'Escape' && this._isOpen && !event.defaultPrevented) {
                this.close();
                if (!this._isOpen) event.preventDefault();
            }
        });
        // Toggle button - handles both mobile open/close and desktop collapse
        if (this._toggle) {
            this._addEventListener(this._toggle, 'click', (e) => {
                e.stopPropagation();

                const isDesktop = window.innerWidth >= this.options.collapseAt;

                // Desktop: toggle collapse/expand if collapsibleDesktop enabled
                if (isDesktop && this.options.collapsibleDesktop) {
                    this.toggleCollapse();
                } else {
                    // Mobile: toggle open/close
                    this.toggle();
                }
            });
        }

        // Item clicks
        this._addEventListener(this.element, 'click', (e) => {
            const link = e.target.closest('.sidebar-link:not(.sidebar-link-toggle)');
            if (link) {
                const path = link.dataset.path;
                const item = this._getItemByPath(path);

                // Update active state
                if (item && item.section) {
                    this.setActive(item.section);
                }

                this._fire('itemclick', item, path, e);

                // Close sidebar on mobile after click
                if (window.innerWidth < this.options.collapseAt) {
                    this.close();
                }
            }
        });

        // Submenu toggle clicks
        this._addEventListener(this.element, 'click', (e) => {
            const toggle = e.target.closest('.sidebar-link-toggle');
            if (toggle) {
                e.preventDefault();
                const path = toggle.dataset.path;
                const item = toggle.closest('.sidebar-item');

                this._toggleSubmenu(item, path);
            }
        });

        // Handle resize
        this._addEventListener(window, 'resize', () => {
            if (window.innerWidth >= this.options.collapseAt) {
                this.close();
            }
        });

        // Close on outside click (mobile)
        this._addEventListener(document, 'click', (e) => {
            if (this._isOpen && !this.element.contains(e.target)) {
                if (window.innerWidth < this.options.collapseAt) {
                    this.close();
                }
            }
        });
    }

    _toggleSubmenu(itemElement, path) {
        const submenu = itemElement.querySelector(':scope > .sidebar-submenu');
        if (!submenu) return;

        const isExpanded = itemElement.classList.contains('open');
        const item = this._getItemByPath(path);
        const depth = parseInt(itemElement.dataset.depth, 10);

        if (isExpanded) {
            // Collapse
            this._collapseSubmenu(itemElement, submenu);
            this._expandedItems.delete(path);

            this._fire('collapse', item, depth);
        } else {
            // Expand
            this._expandSubmenu(itemElement, submenu);
            this._expandedItems.add(path);

            this._fire('expand', item, depth);
        }

        this._saveExpandedState();
    }

    _expandSubmenu(itemElement, submenu) {
        itemElement.querySelector(':scope > button').setAttribute('aria-expanded', 'true');
        itemElement.classList.add('open');
        submenu.style.display = 'block';

        // Animate height
        const height = submenu.scrollHeight;
        submenu.style.height = '0';
        submenu.style.overflow = 'hidden';

        requestAnimationFrame(() => {
            submenu.style.transition = `height ${this.options.animationDuration}ms ease`;
            submenu.style.height = `${height}px`;

            setTimeout(() => {
                submenu.style.height = '';
                submenu.style.overflow = '';
                submenu.style.transition = '';
            }, this.options.animationDuration);
        });
    }

    _collapseSubmenu(itemElement, submenu) {
        itemElement.querySelector(':scope > button').setAttribute('aria-expanded', 'false');
        itemElement.classList.remove('open');
        submenu.style.display = 'block';
        const height = submenu.scrollHeight;
        submenu.style.height = `${height}px`;
        submenu.style.overflow = 'hidden';

        requestAnimationFrame(() => {
            submenu.style.transition = `height ${this.options.animationDuration}ms ease`;
            submenu.style.height = '0';

            setTimeout(() => {
                if (itemElement.classList.contains('open')) return;
                submenu.style.display = '';
                submenu.style.height = '';
                submenu.style.overflow = '';
                submenu.style.transition = '';
            }, this.options.animationDuration);
        });
    }

    _getItemByPath(path) {
        if (!path) return null;
        const indices = path.split('.').map(i => parseInt(i, 10));
        let current = this.options.items;

        for (const index of indices) {
            if (!current || !current[index]) return null;
            current = current[index];
            if (current.items && indices.indexOf(index) < indices.length - 1) {
                current = current.items;
            }
        }

        return current;
    }

    _scanIcons() {
        // Trigger Domma icon scanning if available
        if (typeof window.Domma !== 'undefined' && window.Domma.icons && window.Domma.icons.scan) {
            window.Domma.icons.scan(this.element);
        }
    }

    _loadExpandedState() {
        if (!this.options.persistExpanded || !this.options.persistKey) return;

        try {
            const key = `domma:sidebar:expanded:${this.options.persistKey}`;
            const stored = localStorage.getItem(key);
            if (stored) {
                const expanded = JSON.parse(stored);
                this._expandedItems = new Set(expanded);
            }
        } catch (e) {
            console.warn('Failed to load sidebar expanded state:', e);
        }
    }

    _saveExpandedState() {
        if (!this.options.persistExpanded || !this.options.persistKey) return;

        try {
            const key = `domma:sidebar:expanded:${this.options.persistKey}`;
            const expanded = Array.from(this._expandedItems);
            localStorage.setItem(key, JSON.stringify(expanded));
        } catch (e) {
            console.warn('Failed to save sidebar expanded state:', e);
        }
    }

    _loadCollapsedState() {
        if (!this.options.persistCollapsed || !this.options.persistCollapseKey) return;

        try {
            const key = `domma:sidebar:collapsed:${this.options.persistCollapseKey}`;
            const stored = localStorage.getItem(key);
            if (stored !== null) {
                this._isCollapsed = stored === 'true';
            }
        } catch (e) {
            console.warn('Failed to load sidebar collapsed state:', e);
        }
    }

    _saveCollapsedState() {
        if (!this.options.persistCollapsed || !this.options.persistCollapseKey) return;

        try {
            const key = `domma:sidebar:collapsed:${this.options.persistCollapseKey}`;
            localStorage.setItem(key, this._isCollapsed.toString());
        } catch (e) {
            console.warn('Failed to save sidebar collapsed state:', e);
        }
    }

    _initScrollSpy() {
        // Collect all sections that have corresponding sidebar items
        const sectionsToObserve = [];
        const links = this.element.querySelectorAll('.sidebar-link[data-section]');

        links.forEach(link => {
            const sectionId = link.dataset.section;
            const section = document.getElementById(sectionId);
            if (section) {
                sectionsToObserve.push({ element: section, id: sectionId, link });
            }
        });

        if (sectionsToObserve.length === 0) return;

        // Create IntersectionObserver
        this._scrollSpyObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    // Find the link for this section
                    const sectionData = sectionsToObserve.find(s => s.element === entry.target);
                    if (sectionData) {
                        // Update active state
                        this.setActive(sectionData.id);
                    }
                }
            });
        }, {
            threshold: this.options.scrollSpyThreshold,
            rootMargin: this.options.scrollSpyOffset
        });

        // Observe all sections
        sectionsToObserve.forEach(({ element }) => {
            this._scrollSpyObserver.observe(element);
        });
    }

    _createOverlay() {
        if (this._overlay) return;

        this._overlay = document.createElement('div');
        this._overlay.className = 'sidebar-overlay active';
        document.body.appendChild(this._overlay);

        this._overlay.onclick = () => this.close();
    }

    _removeOverlay() {
        if (this._overlay) {
            this._overlay.remove();
            this._overlay = null;
        }
    }

    _applyPush() {
        if (!this.options.push || !this._contentElement) return;

        const pushClass = this.options.position === 'right'
            ? 'sidebar-push-active-right'
            : 'sidebar-push-active';

        this._contentElement.classList.add(pushClass);
        this._contentElement.style.setProperty('--sidebar-push-width', this.options.width);
    }

    _removePush() {
        if (!this.options.push || !this._contentElement) return;

        this._contentElement.classList.remove('sidebar-push-active', 'sidebar-push-active-right');
    }

    // Public API

    /**
     * Open (small screens; onBeforeOpen may refuse).
     * @returns {this}
     */
    open() {
        if (this._isOpen) return this;
        if (this._fire('beforeopen') === false) return this;

        this._isOpen = true;
        this.element.classList.add('open');

        if (this._toggle) {
            this._toggle.setAttribute('aria-expanded', 'true');
        }

        // Create overlay on mobile
        if (window.innerWidth < this.options.collapseAt) {
            this._createOverlay();
        }

        // Apply push to content element
        this._applyPush();

        this._fire('toggle', true);

        return this;
    }

    /**
     * Close (onBeforeClose may refuse).
     * @returns {this}
     */
    close() {
        if (!this._isOpen) return this;
        if (!this._mayClose()) return this;

        this._isOpen = false;
        this.element.classList.remove('open');

        if (this._toggle) {
            this._toggle.setAttribute('aria-expanded', 'false');
        }

        this._removeOverlay();

        // Remove push from content element
        this._removePush();

        this._fire('toggle', false);

        return this;
    }

    /**
     * @returns {this}
     */
    toggle() {
        return this._isOpen ? this.close() : this.open();
    }

    /**
     * @returns {boolean}
     */
    isOpen() {
        return this._isOpen;
    }

    // Permanent aliases. They look open/close up by name at call time, so a guard
    // patched onto instance.close still runs.
    /**
     * Alias of open().
     * @param {...any} args
     * @returns {this}
     */
    show(...args) { return this.open(...args); }
    /**
     * Alias of close().
     * @param {...any} args
     * @returns {this}
     */
    hide(...args) { return this.close(...args); }
    /**
     * Alias of isOpen().
     * @returns {boolean}
     */
    isVisible() { return this.isOpen(); }

    /**
     * Desktop: collapse to icons only (collapsibleDesktop).
     * @returns {this}
     */
    collapse() {
        if (!this.options.collapsibleDesktop || this._isCollapsed) return this;

        this._isCollapsed = true;
        this.element.classList.add('sidebar-collapsed');
        this._saveCollapsedState();

        // Create floating toggle button
        this._createFloatingToggle();

        // Remove content push
        this._removePush();

        this._fire('collapse');

        return this;
    }

    /**
     * Desktop: expand from icons only.
     * @returns {this}
     */
    expand() {
        if (!this.options.collapsibleDesktop || !this._isCollapsed) return this;

        this._isCollapsed = false;
        this.element.classList.remove('sidebar-collapsed');
        this._saveCollapsedState();

        // Remove floating toggle button
        this._removeFloatingToggle();

        // Re-apply content push
        this._applyPush();

        // Update toggle icon back to chevron-left (collapse icon)
        const collapseIcon = this.options.position === 'right' ? 'chevron-right' : 'chevron-left';
        this._updateToggleIcon(collapseIcon);

        this._fire('expand');

        return this;
    }

    _createFloatingToggle() {
        // Don't create if already exists
        if (this._floatingToggle) return;

        // Create floating button
        this._floatingToggle = document.createElement('button');
        this._floatingToggle.className = 'sidebar-floating-toggle show';

        // Position based on sidebar position
        if (this.options.position === 'right') {
            this._floatingToggle.classList.add('right');
        }

        // Set icon based on position
        const icon = this.options.position === 'right' ? 'chevron-left' : 'chevron-right';
        this._floatingToggle.innerHTML = `<span data-icon="${icon}" data-size="20"></span>`;

        // Add click handler to expand sidebar
        this._floatingToggle.addEventListener('click', () => {
            this.expand();
        });

        // Append to body
        document.body.appendChild(this._floatingToggle);

        // Scan icons
        if (typeof window.Domma !== 'undefined' && window.Domma.icons && window.Domma.icons.scan) {
            window.Domma.icons.scan(this._floatingToggle);
        }
    }

    _removeFloatingToggle() {
        if (this._floatingToggle) {
            this._floatingToggle.remove();
            this._floatingToggle = null;
        }
    }

    _updateToggleIcon(iconName) {
        if (!this._toggle) return;

        const iconElement = this._toggle.querySelector('.sidebar-toggle-icon');
        if (iconElement) {
            iconElement.setAttribute('data-icon', iconName);
            // Re-scan icons to update the SVG
            if (typeof window.Domma !== 'undefined' && window.Domma.icons && window.Domma.icons.scan) {
                window.Domma.icons.scan(this._toggle);
            }
        }
    }

    /**
     * @returns {this}
     */
    toggleCollapse() {
        return this._isCollapsed ? this.expand() : this.collapse();
    }

    /**
     * @returns {boolean}
     */
    isCollapsed() {
        return this._isCollapsed;
    }

    /**
     * Highlight the links of a section.
     * @param {string} section
     * @returns {this}
     */
    setActive(section) {
        this.options.activeSection = section;

        // Update active states
        this.element.querySelectorAll('.sidebar-link').forEach(link => {
            if (link.dataset.section === section) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
                if (this.options.revealActive) {
                    let group = link.closest('.has-children');
                    while (group) {
                        this._expandedItems.add(group.dataset.path);
                        group.classList.add('open');
                        group.querySelector(':scope > button').setAttribute('aria-expanded', 'true');
                        group.querySelector(':scope > .sidebar-submenu').style.display = 'block';
                        group = group.parentElement.closest('.has-children');
                    }
                }
            } else {
                link.classList.remove('active');
                link.removeAttribute('aria-current');
            }
        });

        return this;
    }

    /**
     * @param {SidebarItem[]} items
     * @returns {this}
     */
    setItems(items) {
        this.options.items = items;
        this._expandedItems.clear();
        this._refreshNavigation();
        return this;
    }

    /**
     * @param {SidebarItem} item
     * @param {number|null} [index=null] - Position; null appends
     * @returns {this}
     */
    addItem(item, index = null) {
        if (index === null || index >= this.options.items.length) {
            this.options.items.push(item);
        } else {
            this.options.items.splice(index, 0, item);
        }
        this._refreshNavigation();
        return this;
    }

    /**
     * @param {number} index
     * @returns {this}
     */
    removeItem(index) {
        if (index >= 0 && index < this.options.items.length) {
            this.options.items.splice(index, 1);
            this._refreshNavigation();
        }
        return this;
    }

    /**
     * Expand every group.
     * @returns {this}
     */
    expandAll() {
        this.element.querySelectorAll('.sidebar-item.has-children').forEach(item => {
            const path = item.dataset.path;
            const submenu = item.querySelector(':scope > .sidebar-submenu');
            if (submenu && !item.classList.contains('open')) {
                this._expandSubmenu(item, submenu);
                this._expandedItems.add(path);
            }
        });
        this._saveExpandedState();
        return this;
    }

    /**
     * Collapse every group.
     * @returns {this}
     */
    collapseAll() {
        this.element.querySelectorAll('.sidebar-item.has-children.open').forEach(item => {
            const path = item.dataset.path;
            const submenu = item.querySelector(':scope > .sidebar-submenu');
            if (submenu) {
                this._collapseSubmenu(item, submenu);
                this._expandedItems.delete(path);
            }
        });
        this._saveExpandedState();
        return this;
    }

    /**
     * @returns {void}
     */
    destroy() {
        clearTimeout(this._toggleTimer);
        this._removePush();
        // Disconnect scroll-spy observer
        if (this._scrollSpyObserver) {
            this._scrollSpyObserver.disconnect();
            this._scrollSpyObserver = null;
        }

        this._removeOverlay();
        // Clean up floating toggle (a second destroy() above this one used to do it,
        // and was shadowed by this one)
        this._removeFloatingToggle();
        super.destroy();
    }
}

// ============================================
// Footer Component
// ============================================

/**
 * @typedef {object} FooterLink
 * @property {string} [text]
 * @property {string} [url]
 * @property {string} [icon] - Domma icon name
 */
/**
 * @typedef {object} FooterBrand
 * @property {string} [text]
 * @property {string} [logo] - Logo image URL
 * @property {string} [url]
 * @property {string} [description]
 */
/**
 * @typedef {object} FooterColumn
 * @property {string} [title]
 * @property {FooterLink[]} [links]
 */
/**
 * @typedef {object} FooterSocial
 * @property {string} icon - Domma icon name
 * @property {string} [url]
 * @property {string} [label] - Accessible name (default: the icon name)
 */
/**
 * @typedef {object} FooterOptions
 * @property {'light'|'dark'|'transparent'|string} [variant='light']
 * @property {'simple'|'columns'|'minimal'} [layout='simple']
 * @property {FooterBrand|null} [brand=null]
 * @property {FooterColumn[]} [columns=[]] - For the 'columns' layout
 * @property {FooterLink[]} [links=[]] - Simple link list
 * @property {FooterSocial[]} [social=[]] - Social icons
 * @property {string|{text?: string, year?: number}|null} [copyright=null] - Text, or the year for '© <year> All rights reserved'
 * @property {string} [className=''] - Extra classes
 * @property {'static'|'fixed'|'sticky'} [position='static']
 */
/**
 * @typedef {Footer} FooterInstance
 */
/**
 * Site footer rendered into an element.
 */
class Footer extends Component {
    static componentName = 'footer';

    static defaults = {
        variant: 'light',           // 'light', 'dark', 'transparent'
        layout: 'simple',           // 'simple', 'columns', 'minimal'
        brand: null,                // { text, logo, url }
        columns: [],                // Multi-column layout [{ title, links: [{text, url}] }]
        links: [],                  // Simple link list [{ text, url }]
        social: [],                 // Social media icons [{ icon, url, label }]
        copyright: null,            // Copyright text or {text, year}
        className: '',              // Additional classes
        position: 'static'          // 'static', 'fixed', 'sticky'
    };

    /**
     * @param {string|HTMLElement} selector - The element to render into
     * @param {FooterOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._init();
    }

    _init() {
        if (!this.element) return;
        this._render();
        this._scanIcons();
    }

    _render() {
        const {variant, layout, brand, columns, links, social, copyright, className, position} = this.options;

        // Set up footer element
        this.element.className = 'footer';
        this.element.classList.add(`footer-${variant}`);
        this.element.classList.add(`footer-${layout}`);

        if (position !== 'static') {
            this.element.classList.add(`footer-${position}`);
        }

        if (className) {
            this.element.classList.add(className);
        }

        this.element.setAttribute('role', 'contentinfo');

        let html = '<div class="footer-container">';

        // Layout-specific rendering
        if (layout === 'columns' && columns && columns.length > 0) {
            html += this._renderColumnsLayout(brand, columns, social, copyright);
        } else if (layout === 'minimal') {
            html += this._renderMinimalLayout(copyright, social);
        } else {
            html += this._renderSimpleLayout(brand, links, social, copyright);
        }

        html += '</div>'; // .footer-container

        this.element.innerHTML = html;
    }

    _renderSimpleLayout(brand, links, social, copyright) {
        let html = '<div class="footer-simple-content">';

        // Brand section
        if (brand) {
            html += '<div class="footer-brand">';
            if (brand.url) {
                html += `<a href="${brand.url}" class="footer-brand-link">`;
            }
            if (brand.logo) {
                html += `<img src="${brand.logo}" alt="${brand.text || ''}" class="footer-logo">`;
            }
            if (brand.text) {
                html += `<span class="footer-brand-text">${brand.text}</span>`;
            }
            if (brand.url) {
                html += '</a>';
            }
            html += '</div>';
        }

        // Links section
        if (links && links.length > 0) {
            html += '<nav class="footer-nav">';
            links.forEach(link => {
                const iconHTML = link.icon ? `<span data-icon="${link.icon}" data-size="16" style="margin-right: 6px; vertical-align: middle;"></span>` : '';
                html += `<a href="${link.url || '#'}" class="footer-link">${iconHTML}${link.text}</a>`;
            });
            html += '</nav>';
        }

        // Social icons
        if (social && social.length > 0) {
            html += this._renderSocial(social);
        }

        html += '</div>'; // .footer-simple-content

        // Copyright
        if (copyright) {
            html += this._renderCopyright(copyright);
        }

        return html;
    }

    _renderColumnsLayout(brand, columns, social, copyright) {
        let html = '';

        // Top section with brand and columns
        html += '<div class="footer-columns-content">';

        // Brand column
        if (brand) {
            html += '<div class="footer-column footer-column-brand">';
            if (brand.logo) {
                html += `<img src="${brand.logo}" alt="${brand.text || ''}" class="footer-logo">`;
            }
            if (brand.text) {
                html += `<p class="footer-brand-text">${brand.text}</p>`;
            }
            if (brand.description) {
                html += `<p class="footer-brand-description">${brand.description}</p>`;
            }
            html += '</div>';
        }

        // Link columns
        columns.forEach(column => {
            html += '<div class="footer-column">';
            if (column.title) {
                html += `<h4 class="footer-column-title">${column.title}</h4>`;
            }
            if (column.links && column.links.length > 0) {
                html += '<ul class="footer-column-links">';
                column.links.forEach(link => {
                    const iconHTML = link.icon ? `<span data-icon="${link.icon}" data-size="16" style="margin-right: 6px; vertical-align: middle;"></span>` : '';
                    html += `<li><a href="${link.url || '#'}" class="footer-column-link">${iconHTML}${link.text}</a></li>`;
                });
                html += '</ul>';
            }
            html += '</div>';
        });

        html += '</div>'; // .footer-columns-content

        // Bottom section with social and copyright
        html += '<div class="footer-bottom">';

        if (social && social.length > 0) {
            html += this._renderSocial(social);
        }

        if (copyright) {
            html += this._renderCopyright(copyright);
        }

        html += '</div>'; // .footer-bottom

        return html;
    }

    _renderMinimalLayout(copyright, social) {
        let html = '<div class="footer-minimal-content">';

        if (copyright) {
            html += this._renderCopyright(copyright);
        }

        if (social && social.length > 0) {
            html += this._renderSocial(social);
        }

        html += '</div>';

        return html;
    }

    _renderSocial(social) {
        let html = '<div class="footer-social">';
        social.forEach(item => {
            html += `
                <a href="${item.url || '#'}" class="footer-social-link" aria-label="${item.label || item.icon}" target="_blank" rel="noopener noreferrer">
                    <span data-icon="${item.icon}" data-size="20"></span>
                </a>
            `;
        });
        html += '</div>';
        return html;
    }

    _renderCopyright(copyright) {
        const copyrightText = typeof copyright === 'string'
            ? copyright
            : copyright.text || `© ${copyright.year || new Date().getFullYear()} All rights reserved`;

        return `<div class="footer-copyright">${copyrightText}</div>`;
    }

    _scanIcons() {
        // Trigger Domma icon scanning if available
        if (typeof window.Domma !== 'undefined' && window.Domma.icons && window.Domma.icons.scan) {
            window.Domma.icons.scan(this.element);
        }
    }

    // Public API

    /**
     * @param {FooterBrand|null} brand
     * @returns {this}
     */
    setBrand(brand) {
        this.options.brand = brand;
        this._render();
        this._scanIcons();
        return this;
    }

    /**
     * @param {FooterLink[]} links
     * @returns {this}
     */
    setLinks(links) {
        this.options.links = links;
        this._render();
        this._scanIcons();
        return this;
    }

    /**
     * @param {FooterColumn[]} columns
     * @returns {this}
     */
    setColumns(columns) {
        this.options.columns = columns;
        this._render();
        this._scanIcons();
        return this;
    }

    /**
     * @param {FooterSocial[]} social
     * @returns {this}
     */
    setSocial(social) {
        this.options.social = social;
        this._render();
        this._scanIcons();
        return this;
    }

    /**
     * @param {string|{text?: string, year?: number}|null} copyright
     * @returns {this}
     */
    setCopyright(copyright) {
        this.options.copyright = copyright;
        this._render();
        return this;
    }
}
// ============================================
// Autocomplete Component
// ============================================

/**
 * A suggestion: a string, or an object shown by `label` and written as `value`.
 * @typedef {string|{label?: string, value?: string, [key: string]: any}} AutocompleteItem
 */
/**
 * @typedef {object} AutocompleteOptions
 * @property {AutocompleteItem[]} [data=[]] - Suggestions to filter
 * @property {((query: string) => AutocompleteItem[]|Promise<AutocompleteItem[]>)|null} [dataSource=null] - Fetch suggestions instead of filtering data
 * @property {number} [minChars=1] - Characters typed before suggesting
 * @property {number} [maxResults=10]
 * @property {number} [debounce=300] - ms
 * @property {((item: AutocompleteItem, query: string) => boolean)|null} [filterFn=null] - Replaces the default contains-match
 * @property {((item: AutocompleteItem, query: string) => string|Node)|null} [renderItem=null] - Suggestion HTML or a node
 * @property {boolean} [highlightMatches=true]
 * @property {'auto'|'above'|'below'} [position='auto'] - Where the list opens; 'auto' picks the side with room
 * @property {string} [placeholder='']
 * @property {string} [emptyMessage='No results found']
 * @property {string} [loadingMessage='Loading...']
 * @property {boolean} [caseSensitive=false]
 * @property {boolean} [selectOnEnter=true]
 * @property {boolean} [clearOnSelect=false] - Empty the input after a choice
 * @property {any} [model] - A Domma Model the typed value is written to (with modelKey)
 * @property {string} [modelKey]
 * @property {((item: AutocompleteItem, event: {target: HTMLElement}) => void)|null} [onSelect] - A suggestion was chosen
 * @property {((value: string, event: Event) => void)|null} [onChange] - The input's value changed
 * @property {(() => boolean|void)|null} [onBeforeOpen] - Return false to keep it closed
 * @property {(() => void)|null} [onOpen]
 * @property {(() => boolean|void)|null} [onBeforeClose] - Return false to keep it open
 * @property {(() => void)|null} [onClose]
 * @property {((results: AutocompleteItem[], query: string) => AutocompleteItem[]|void)|null} [onFilter] - May return a replacement result list
 */
/**
 * @typedef {Autocomplete} AutocompleteInstance
 */
/**
 * Suggestions under a text input.
 */
class Autocomplete extends Component {
    static componentName = 'autocomplete';

    static defaults = {
        data: [],
        dataSource: null,
        minChars: 1,
        maxResults: 10,
        debounce: 300,
        filterFn: null,
        renderItem: null,
        highlightMatches: true,
        position: 'auto',
        placeholder: '',
        emptyMessage: 'No results found',
        loadingMessage: 'Loading...',
        caseSensitive: false,
        selectOnEnter: true,
        clearOnSelect: false,
        onSelect: null,
        onChange: null,
        onBeforeOpen: null,
        onOpen: null,
        onBeforeClose: null,
        onClose: null,
        onFilter: null
    };

    /**
     * @param {string|HTMLElement} selector - The input
     * @param {AutocompleteOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this.model = options.model || null;
        this.modelKey = options.modelKey || null;
        this._isOpen = false;
        this._activeIndex = -1;
        this._filteredData = [];
        this._loading = false;
        this._debounceTimer = null;
        this._dropdown = null;
        this._list = null;
        this._loadingEl = null;
        this._emptyEl = null;
        this._init();

        // Subscribe to model changes.
        // onFieldChange fires only for modelKey and passes the value
        // positionally; onChange passes a single {field, newValue} object.
        const onFieldValue = (newVal) => {
            if (newVal !== this.getValue()) this.setValue(newVal);
        };

        if (this.model && typeof this.model.onFieldChange === 'function') {
            this._modelUnsubscribe = this.model.onFieldChange(this.modelKey, onFieldValue);
        } else if (this.model && typeof this.model.onChange === 'function') {
            this._modelUnsubscribe = this.model.onChange(({field, newValue}) => {
                if (field === this.modelKey) onFieldValue(newValue);
            });
        }
    }

    _init() {
        if (!this.element) return;

        // Ensure element is an input
        if (this.element.tagName !== 'INPUT') {
            console.error('Autocomplete requires an input element');
            return;
        }

        // Set placeholder
        if (this.options.placeholder) {
            this.element.setAttribute('placeholder', this.options.placeholder);
        }

        // Create dropdown structure
        this._createDropdown();

        // Set up event listeners
        this._bindEvents();

        // Set ARIA attributes
        this.element.setAttribute('role', 'combobox');
        this.element.setAttribute('aria-autocomplete', 'list');
        this.element.setAttribute('aria-expanded', 'false');
        this.element.setAttribute('aria-controls', this._dropdown.id);
    }

    _createDropdown() {
        // Create wrapper if input doesn't have one
        let wrapper = this.element.parentElement;
        if (!wrapper || !wrapper.classList.contains('dm-autocomplete')) {
            wrapper = document.createElement('div');
            wrapper.className = 'dm-autocomplete';
            this.element.parentNode.insertBefore(wrapper, this.element);
            wrapper.appendChild(this.element);
        }

        // Create dropdown
        this._dropdown = document.createElement('div');
        this._dropdown.className = 'dm-autocomplete-dropdown';
        this._dropdown.id = `autocomplete-${Math.random().toString(36).substr(2, 9)}`;
        this._dropdown.setAttribute('role', 'listbox');
        this._dropdown.style.display = 'none';

        // Create loading indicator
        this._loadingEl = document.createElement('div');
        this._loadingEl.className = 'dm-autocomplete-loading';
        this._loadingEl.textContent = this.options.loadingMessage;
        this._loadingEl.style.display = 'none';
        this._dropdown.appendChild(this._loadingEl);

        // Create empty message
        this._emptyEl = document.createElement('div');
        this._emptyEl.className = 'dm-autocomplete-empty';
        this._emptyEl.textContent = this.options.emptyMessage;
        this._emptyEl.style.display = 'none';
        this._dropdown.appendChild(this._emptyEl);

        // Create list
        this._list = document.createElement('ul');
        this._list.className = 'dm-autocomplete-list';
        this._dropdown.appendChild(this._list);

        wrapper.appendChild(this._dropdown);
    }

    _bindEvents() {
        const inputHandler = this._handleInput.bind(this);
        const keydownHandler = this._handleKeydown.bind(this);
        const focusHandler = () => {
            if (this.element.value.length >= this.options.minChars) {
                this._filterData(this.element.value);
            }
        };
        const blurHandler = (e) => {
            // Delay close to allow click events on dropdown items
            setTimeout(() => {
                if (!this._dropdown.contains(document.activeElement)) {
                    this.close();
                }
            }, 200);
        };

        this._addEventListener(this.element, 'input', inputHandler);
        this._addEventListener(this.element, 'keydown', keydownHandler);
        this._addEventListener(this.element, 'focus', focusHandler);
        this._addEventListener(this.element, 'blur', blurHandler);
    }

    _handleInput(e) {
        const value = e.target.value;

        // Clear debounce timer
        if (this._debounceTimer) {
            clearTimeout(this._debounceTimer);
        }

        // Sync to model
        if (this.model && this.modelKey) {
            this.model.set(this.modelKey, value);
        }

        // Trigger onChange callback
        this._fire('change', value, e);

        // Check minimum characters
        if (value.length < this.options.minChars) {
            this.close();
            return;
        }

        // Debounce filtering
        this._debounceTimer = setTimeout(() => {
            this._filterData(value);
        }, this.options.debounce);
    }

    _handleKeydown(e) {
        if (!this._isOpen) {
            // Open on arrow down if min chars met
            if (e.key === 'ArrowDown' && this.element.value.length >= this.options.minChars) {
                e.preventDefault();
                this._filterData(this.element.value);
            }
            return;
        }

        const items = this._list.querySelectorAll('.dm-autocomplete-item');

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                this._activeIndex = Math.min(this._activeIndex + 1, items.length - 1);
                this._updateActive();
                break;

            case 'ArrowUp':
                e.preventDefault();
                this._activeIndex = Math.max(this._activeIndex - 1, -1);
                this._updateActive();
                break;

            case 'Enter':
                e.preventDefault();
                if (this._activeIndex >= 0 && this.options.selectOnEnter) {
                    this._selectItem(this._activeIndex);
                }
                break;

            case 'Escape':
                e.preventDefault();
                this.close();
                break;

            case 'Tab':
                if (this._activeIndex >= 0) {
                    e.preventDefault();
                    this._selectItem(this._activeIndex);
                }
                this.close();
                break;
        }
    }

    async _filterData(query) {
        let results = [];

        // Show loading if using async data source
        if (this.options.dataSource) {
            this._setLoading(true);

            try {
                results = await this.options.dataSource(query);
            } catch (error) {
                console.error('Autocomplete dataSource error:', error);
                results = [];
            }

            this._setLoading(false);
        } else {
            // Filter static data
            const filterFn = this.options.filterFn || this._defaultFilter.bind(this);
            results = this.options.data.filter(item => filterFn(item, query));
        }

        // Limit results
        if (this.options.maxResults) {
            results = results.slice(0, this.options.maxResults);
        }

        // Trigger onFilter callback
        results = this._fire('filter', results, query) || results;

        this._filteredData = results;
        this._renderResults(query);
    }

    _defaultFilter(item, query) {
        const itemStr = typeof item === 'string' ? item : item.label || item.value || String(item);
        const queryStr = this.options.caseSensitive ? query : query.toLowerCase();
        const compareStr = this.options.caseSensitive ? itemStr : itemStr.toLowerCase();
        return compareStr.includes(queryStr);
    }

    _renderResults(query) {
        // Clear list
        this._list.innerHTML = '';
        this._activeIndex = -1;

        // Show/hide empty message
        if (this._filteredData.length === 0) {
            this._emptyEl.style.display = 'block';
            this._list.style.display = 'none';
            this.open();
            return;
        }

        this._emptyEl.style.display = 'none';
        this._list.style.display = 'block';

        // Render items
        this._filteredData.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = 'dm-autocomplete-item';
            li.setAttribute('role', 'option');
            li.setAttribute('data-index', index);

            // Use custom renderer if provided
            if (this.options.renderItem) {
                const rendered = this.options.renderItem(item, query);
                li.innerHTML = typeof rendered === 'string' ? rendered : '';
                if (typeof rendered !== 'string') {
                    li.appendChild(rendered);
                }
            } else {
                // Default rendering with highlighting
                const text = typeof item === 'string' ? item : item.label || item.value || String(item);
                if (this.options.highlightMatches) {
                    li.innerHTML = this._highlightMatch(text, query);
                } else {
                    li.textContent = text;
                }
            }

            // Click handler
            li.addEventListener('click', () => {
                this._selectItem(index);
            });

            // Hover handler
            li.addEventListener('mouseenter', () => {
                this._activeIndex = index;
                this._updateActive();
            });

            this._list.appendChild(li);
        });

        this.open();
    }

    _highlightMatch(text, query) {
        if (!query) return text;

        const regex = new RegExp(`(${this._escapeRegex(query)})`, this.options.caseSensitive ? 'g' : 'gi');
        return text.replace(regex, '<span class="dm-autocomplete-match">$1</span>');
    }

    _escapeRegex(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    _updateActive() {
        const items = this._list.querySelectorAll('.dm-autocomplete-item');
        items.forEach((item, index) => {
            if (index === this._activeIndex) {
                item.classList.add('active');
                item.setAttribute('aria-selected', 'true');
                // Scroll into view if needed
                item.scrollIntoView({block: 'nearest'});
            } else {
                item.classList.remove('active');
                item.setAttribute('aria-selected', 'false');
            }
        });

        // Update ARIA activedescendant
        if (this._activeIndex >= 0) {
            const activeItem = items[this._activeIndex];
            if (activeItem) {
                const id = activeItem.id || `autocomplete-item-${this._activeIndex}`;
                activeItem.id = id;
                this.element.setAttribute('aria-activedescendant', id);
            }
        } else {
            this.element.removeAttribute('aria-activedescendant');
        }
    }

    _selectItem(index) {
        const item = this._filteredData[index];
        if (!item) return;

        const value = typeof item === 'string' ? item : item.value || item.label || String(item);
        this.element.value = value;

        // Trigger onSelect callback
        this._fire('select', item, {target: this.element});

        // Clear on select if option enabled
        if (this.options.clearOnSelect) {
            setTimeout(() => {
                this.element.value = '';
            }, 100);
        }

        this.close();
        this.element.focus();
    }

    _setLoading(loading) {
        this._loading = loading;
        if (loading) {
            this._loadingEl.style.display = 'block';
            this._list.style.display = 'none';
            this._emptyEl.style.display = 'none';
            this.open();
        } else {
            this._loadingEl.style.display = 'none';
        }
    }

    _updatePosition() {
        if (!this._isOpen || !this._dropdown) return;

        const inputRect = this.element.getBoundingClientRect();
        const dropdownHeight = this._dropdown.offsetHeight;
        const viewportHeight = window.innerHeight;

        let position = this.options.position;

        // Auto-detect position if set to 'auto'
        if (position === 'auto') {
            const spaceBelow = viewportHeight - inputRect.bottom;
            const spaceAbove = inputRect.top;

            position = spaceBelow >= dropdownHeight || spaceBelow >= spaceAbove ? 'below' : 'above';
        }

        // Apply position
        if (position === 'above') {
            this._dropdown.style.top = 'auto';
            this._dropdown.style.bottom = '100%';
            this._dropdown.style.marginBottom = '4px';
            this._dropdown.style.marginTop = '0';
        } else {
            this._dropdown.style.top = '100%';
            this._dropdown.style.bottom = 'auto';
            this._dropdown.style.marginTop = '4px';
            this._dropdown.style.marginBottom = '0';
        }
    }

    // Public methods

    /**
     * @returns {this}
     */
    open() {
        if (this._isOpen) return this;
        if (this._fire('beforeopen') === false) return this;

        this._isOpen = true;
        this._dropdown.style.display = 'block';
        this.element.setAttribute('aria-expanded', 'true');
        this._updatePosition();

        this._fire('open');

        return this;
    }

    /**
     * @returns {this}
     */
    close() {
        if (!this._isOpen) return this;
        if (!this._mayClose()) return this;

        this._isOpen = false;
        this._dropdown.style.display = 'none';
        this.element.setAttribute('aria-expanded', 'false');
        this._activeIndex = -1;

        this._fire('close');

        return this;
    }

    /**
     * @returns {this}
     */
    toggle() {
        return this._isOpen ? this.close() : this.open();
    }

    /**
     * @returns {boolean}
     */
    isOpen() {
        return this._isOpen;
    }

    // Permanent aliases. They look open/close up by name at call time, so a guard
    // patched onto instance.close still runs.
    /**
     * Alias of open().
     * @param {...any} args
     * @returns {this}
     */
    show(...args) { return this.open(...args); }
    /**
     * Alias of close().
     * @param {...any} args
     * @returns {this}
     */
    hide(...args) { return this.close(...args); }
    /**
     * Alias of isOpen().
     * @returns {boolean}
     */
    isVisible() { return this.isOpen(); }

    /**
     * Set the input's value (no events).
     * @param {string} value
     * @returns {this}
     */
    setValue(value) {
        this.element.value = value;
        return this;
    }

    /**
     * @returns {string}
     */
    getValue() {
        return this.element.value;
    }

    /**
     * Replace the suggestions.
     * @param {AutocompleteItem[]} data
     * @returns {this}
     */
    setData(data) {
        this.options.data = data;
        return this;
    }

    /**
     * Filter again for the current value.
     * @returns {this}
     */
    refresh() {
        const value = this.element.value;
        if (value.length >= this.options.minChars) {
            this._filterData(value);
        }
        return this;
    }

    /**
     * @returns {this}
     */
    focus() {
        this.element.focus();
        return this;
    }

    /**
     * Empty the input and close the list.
     * @returns {this}
     */
    clearValue() {
        this.element.value = '';
        this.close();
        return this;
    }

    /**
     * @returns {void}
     */
    destroy() {
        this._forcedClose();
        if (this._dropdown && this._dropdown.parentNode) {
            this._dropdown.parentNode.removeChild(this._dropdown);
        }
        if (this._debounceTimer) {
            clearTimeout(this._debounceTimer);
        }
        // Unsubscribe from model
        if (this._modelUnsubscribe) {
            this._modelUnsubscribe();
        }
        super.destroy();
    }
}

// ============================================
// Pillbox Component
// ============================================

/**
 * An option: a string, or an object shown by `label` and stored as `value`.
 * @typedef {string|{value: string, label?: string, disabled?: boolean, [key: string]: any}} PillboxItem
 */
/**
 * @typedef {object} PillboxOptions
 * @property {PillboxItem[]} [data=[]] - Options to choose from
 * @property {string[]} [value=[]] - Initial values
 * @property {string} [placeholder='Add items...']
 * @property {boolean} [searchable=true] - Filter the options while typing
 * @property {boolean} [creatable=false] - Enter adds typed text that is not an option
 * @property {number|null} [maxItems=null]
 * @property {boolean} [duplicates=false]
 * @property {boolean} [clearable=true] - Clear-all button
 * @property {'small'|'medium'|'large'|string} [size='medium']
 * @property {((pill: {value: string, label: string}) => string|Node)|null} [renderPill=null] - Pill HTML or a node
 * @property {((item: PillboxItem) => string|Node)|null} [renderOption=null] - Option HTML or a node
 * @property {string} [pillTemplate='<span>{label}</span>'] - Pill HTML when there is no renderPill
 * @property {((value: string) => boolean|string|void)|null} [validatePill=null] - true/undefined accepts; a string is the error message
 * @property {string} [maxItemsMessage='Maximum {max} items allowed']
 * @property {string} [duplicateMessage='Item already exists']
 * @property {string} [noResultsMessage='No results found']
 * @property {any} [model] - A Domma Model the values are kept in (with modelKey)
 * @property {string} [modelKey]
 * @property {(() => boolean|void)|null} [onBeforeOpen] - Return false to keep it closed
 * @property {(() => void)|null} [onOpen]
 * @property {(() => boolean|void)|null} [onBeforeClose] - Return false to keep it open
 * @property {(() => void)|null} [onClose]
 * @property {((value: string, pill: HTMLElement) => void)|null} [onAdd]
 * @property {((value: string, pill: HTMLElement) => void)|null} [onRemove]
 * @property {((values: string[]) => void)|null} [onChange]
 * @property {((text: string) => void)|null} [onCreate] - Typed text was added (creatable)
 * @property {(() => void)|null} [onMaxReached]
 * @property {((error: string, value: string) => void)|null} [onValidationError]
 */
/**
 * @typedef {Pillbox} PillboxInstance
 */
/**
 * Multi-value input that shows each value as a removable pill.
 */
class Pillbox extends Component {
    static componentName = 'pillbox';

    static defaults = {
        data: [],
        value: [],
        placeholder: 'Add items...',
        searchable: true,
        creatable: false,
        maxItems: null,
        duplicates: false,
        clearable: true,
        size: 'medium',
        renderPill: null,
        renderOption: null,
        pillTemplate: '<span>{label}</span>',
        validatePill: null,
        maxItemsMessage: 'Maximum {max} items allowed',
        duplicateMessage: 'Item already exists',
        noResultsMessage: 'No results found',
        onBeforeOpen: null,
        onOpen: null,
        onBeforeClose: null,
        onClose: null,
        onAdd: null,
        onRemove: null,
        onChange: null,
        onCreate: null,
        onMaxReached: null,
        onValidationError: null
    };

    /**
     * @param {string|HTMLElement} selector - The input (or select) to enhance
     * @param {PillboxOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this.model = options.model || null;
        this.modelKey = options.modelKey || null;
        this._pills = [];
        this._isOpen = false;
        this._activeIndex = -1;
        this._container = null;
        this._input = null;
        this._clearBtn = null;
        this._dropdown = null;
        this._optionsList = null;
        this._filteredData = [];
        this._init();

        // Subscribe to model changes.
        // onFieldChange fires only for modelKey and passes the value
        // positionally; onChange passes a single {field, newValue} object.
        const onFieldValue = (newVal) => {
            if (!Array.isArray(newVal)) return;
            const currentVal = this.getValue();
            // Only update if values differ (avoid infinite loops)
            if (JSON.stringify(currentVal) !== JSON.stringify(newVal)) {
                this.setValue(newVal);
            }
        };

        // Only bind once the structure exists - _init() bails on a non-input
        // element, and a subscription firing into a half-built Pillbox throws.
        if (!this._container) {
            // no-op: initialisation failed, leave the model unbound
        } else if (this.model && typeof this.model.onFieldChange === 'function') {
            this._modelUnsubscribe = this.model.onFieldChange(this.modelKey, onFieldValue);
        } else if (this.model && typeof this.model.onChange === 'function') {
            this._modelUnsubscribe = this.model.onChange(({field, newValue}) => {
                if (field === this.modelKey) onFieldValue(newValue);
            });
        }
    }

    _init() {
        if (!this.element) return;

        // Ensure element is an input
        if (this.element.tagName !== 'INPUT') {
            console.error('Pillbox requires an input element');
            return;
        }

        // Hide original input (we'll create our own)
        this.element.style.display = 'none';

        // Create pillbox structure
        this._createStructure();

        // Initialize from value option
        if (this.options.value && this.options.value.length > 0) {
            this.options.value.forEach(val => {
                const item = this._findItemByValue(val);
                if (item) {
                    this._addPill(item.value, item.label);
                } else if (typeof val === 'string') {
                    this._addPill(val, val);
                }
            });
        }

        // Bind events
        this._bindEvents();

        // Set ARIA attributes
        this._input.setAttribute('role', 'combobox');
        this._input.setAttribute('aria-autocomplete', 'list');
        this._input.setAttribute('aria-expanded', 'false');
    }

    _createStructure() {
        // Create wrapper
        const wrapper = document.createElement('div');
        wrapper.className = `dm-pillbox dm-pillbox-${this.options.size}`;

        // Create container for pills + input
        this._container = document.createElement('div');
        this._container.className = 'dm-pillbox-container';

        // Create input
        this._input = document.createElement('input');
        this._input.type = 'text';
        this._input.className = 'dm-pillbox-input';
        this._input.placeholder = this.options.placeholder;
        this._container.appendChild(this._input);

        wrapper.appendChild(this._container);

        // Create clear button
        if (this.options.clearable) {
            this._clearBtn = document.createElement('button');
            this._clearBtn.type = 'button';
            this._clearBtn.className = 'dm-pillbox-clear';
            this._clearBtn.innerHTML = '&times;';
            this._clearBtn.title = 'Clear all';
            this._clearBtn.style.display = 'none';
            wrapper.appendChild(this._clearBtn);
        }

        // Create dropdown (if searchable)
        if (this.options.searchable) {
            this._dropdown = document.createElement('div');
            this._dropdown.className = 'dm-pillbox-dropdown';
            this._dropdown.style.display = 'none';

            this._optionsList = document.createElement('ul');
            this._optionsList.className = 'dm-pillbox-options';
            this._dropdown.appendChild(this._optionsList);

            const emptyEl = document.createElement('div');
            emptyEl.className = 'dm-pillbox-empty';
            emptyEl.textContent = this.options.noResultsMessage;
            emptyEl.style.display = 'none';
            this._dropdown.appendChild(emptyEl);

            wrapper.appendChild(this._dropdown);
        }

        // Insert after original input
        this.element.parentNode.insertBefore(wrapper, this.element.nextSibling);
        this._wrapper = wrapper;
    }

    _bindEvents() {
        // Input events
        const inputHandler = this._handleInput.bind(this);
        const keydownHandler = this._handleKeydown.bind(this);
        const focusHandler = () => {
            if (this.options.searchable && this._input.value) {
                this._filterOptions(this._input.value);
            }
        };
        const blurHandler = () => {
            setTimeout(() => {
                if (!this._dropdown?.contains(document.activeElement)) {
                    this.close();
                }
            }, 200);
        };

        this._addEventListener(this._input, 'input', inputHandler);
        this._addEventListener(this._input, 'keydown', keydownHandler);
        this._addEventListener(this._input, 'focus', focusHandler);
        this._addEventListener(this._input, 'blur', blurHandler);

        // Clear button
        if (this._clearBtn) {
            this._addEventListener(this._clearBtn, 'click', () => {
                this.clear();
                this._input.focus();
            });
        }

        // Container click - focus input
        this._addEventListener(this._container, 'click', (e) => {
            if (e.target === this._container) {
                this._input.focus();
            }
        });
    }

    _handleInput(e) {
        const value = e.target.value;

        if (this.options.searchable && value) {
            this._filterOptions(value);
        } else {
            this.close();
        }
    }

    _handleKeydown(e) {
        const value = this._input.value;

        // Backspace on empty input - remove last pill
        if (e.key === 'Backspace' && !value && this._pills.length > 0) {
            e.preventDefault();
            const lastPill = this._container.querySelectorAll('.dm-pill')[this._pills.length - 1];
            this._removePill(lastPill);
            return;
        }

        // Enter - create new pill if creatable
        if (e.key === 'Enter' && value) {
            e.preventDefault();

            if (this._isOpen && this._activeIndex >= 0) {
                // Select from dropdown
                this._selectOption(this._activeIndex);
            } else if (this.options.creatable) {
                // Create new pill
                this._createPill(value);
            }
            return;
        }

        // Arrow navigation in dropdown
        if (this._isOpen) {
            const options = this._optionsList.querySelectorAll('.dm-pillbox-option');

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();
                    this._activeIndex = Math.min(this._activeIndex + 1, options.length - 1);
                    this._updateActive();
                    break;

                case 'ArrowUp':
                    e.preventDefault();
                    this._activeIndex = Math.max(this._activeIndex - 1, -1);
                    this._updateActive();
                    break;

                case 'Escape':
                    e.preventDefault();
                    this.close();
                    break;

                case 'Tab':
                    this.close();
                    break;
            }
        }
    }

    _filterOptions(query) {
        const queryLower = query.toLowerCase();

        // Filter available options (excluding already selected)
        const selectedValues = this._pills.map(p => p.value);
        this._filteredData = this.options.data.filter(item => {
            const itemValue = typeof item === 'string' ? item : item.value;
            const itemLabel = typeof item === 'string' ? item : item.label || item.value;

            // Exclude selected
            if (selectedValues.includes(itemValue)) {
                return false;
            }

            // Check disabled
            if (item.disabled) {
                return false;
            }

            // Filter by query
            return itemLabel.toLowerCase().includes(queryLower);
        });

        this._renderOptions();
    }

    _renderOptions() {
        this._optionsList.innerHTML = '';
        this._activeIndex = -1;

        const emptyEl = this._dropdown.querySelector('.dm-pillbox-empty');

        if (this._filteredData.length === 0) {
            emptyEl.style.display = 'block';
            this._optionsList.style.display = 'none';
            this.open();
            return;
        }

        emptyEl.style.display = 'none';
        this._optionsList.style.display = 'block';

        this._filteredData.forEach((item, index) => {
            const li = document.createElement('li');
            li.className = 'dm-pillbox-option';
            li.setAttribute('data-index', index);

            if (this.options.renderOption) {
                const rendered = this.options.renderOption(item);
                li.innerHTML = typeof rendered === 'string' ? rendered : '';
                if (typeof rendered !== 'string') {
                    li.appendChild(rendered);
                }
            } else {
                const label = typeof item === 'string' ? item : item.label || item.value;
                li.textContent = label;
            }

            li.addEventListener('click', () => {
                this._selectOption(index);
            });

            li.addEventListener('mouseenter', () => {
                this._activeIndex = index;
                this._updateActive();
            });

            this._optionsList.appendChild(li);
        });

        this.open();
    }

    _updateActive() {
        const options = this._optionsList.querySelectorAll('.dm-pillbox-option');
        options.forEach((opt, index) => {
            if (index === this._activeIndex) {
                opt.classList.add('active');
                opt.scrollIntoView({block: 'nearest'});
            } else {
                opt.classList.remove('active');
            }
        });
    }

    _selectOption(index) {
        const item = this._filteredData[index];
        if (!item) return;

        const value = typeof item === 'string' ? item : item.value;
        const label = typeof item === 'string' ? item : item.label || item.value;

        this._addPill(value, label);
        this._input.value = '';
        this.close();
        this._input.focus();
    }

    _createPill(text) {
        if (!text.trim()) return;

        // Validate
        const error = this._validate(text);
        if (error) {
            this._fire('validationerror', error, text);
            return;
        }

        this._addPill(text, text);
        this._input.value = '';

        this._fire('create', text);
    }

    _addPill(value, label) {
        // Validate
        const error = this._validate(value);
        if (error) {
            this._fire('validationerror', error, value);
            return;
        }

        // Create pill element
        const pill = document.createElement('div');
        pill.className = 'dm-pill';
        pill.setAttribute('data-value', value);

        if (this.options.renderPill) {
            const rendered = this.options.renderPill({value, label});
            pill.innerHTML = typeof rendered === 'string' ? rendered : '';
            if (typeof rendered !== 'string') {
                pill.appendChild(rendered);
            }
        } else {
            const template = this.options.pillTemplate.replace('{label}', label);
            pill.innerHTML = template;
        }

        // Add remove button
        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'dm-pill-remove';
        removeBtn.innerHTML = '&times;';
        removeBtn.title = `Remove ${label}`;
        removeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this._removePill(pill);
        });
        pill.appendChild(removeBtn);

        // Insert before input
        this._container.insertBefore(pill, this._input);

        // Track internally
        this._pills.push({value, label, element: pill});

        // Update hidden input value
        this._updateHiddenInput();

        // Show clear button
        if (this._clearBtn) {
            this._clearBtn.style.display = 'block';
        }

        // Trigger onAdd
        this._fire('add', value, pill);

        // Trigger onChange
        this._triggerChange();
    }

    _removePill(pillElement) {
        const value = pillElement.getAttribute('data-value');
        const index = this._pills.findIndex(p => p.value === value);

        if (index === -1) return;

        const pill = this._pills[index];

        // Remove from DOM
        pillElement.remove();

        // Remove from array
        this._pills.splice(index, 1);

        // Update hidden input
        this._updateHiddenInput();

        // Hide clear button if empty
        if (this._pills.length === 0 && this._clearBtn) {
            this._clearBtn.style.display = 'none';
        }

        // Trigger onRemove
        this._fire('remove', value, pillElement);

        // Trigger onChange
        this._triggerChange();
    }

    _validate(value) {
        // Check max items
        if (this.options.maxItems && this._pills.length >= this.options.maxItems) {
            this._fire('maxreached');
            return this.options.maxItemsMessage.replace('{max}', this.options.maxItems);
        }

        // Check duplicates
        if (!this.options.duplicates && this._pills.some(p => p.value === value)) {
            return this.options.duplicateMessage;
        }

        // Custom validation
        if (this.options.validatePill) {
            const result = this.options.validatePill(value);
            if (result !== true && result !== undefined) {
                return typeof result === 'string' ? result : 'Invalid value';
            }
        }

        return null;
    }

    _findItemByValue(value) {
        return this.options.data.find(item => {
            const itemValue = typeof item === 'string' ? item : item.value;
            return itemValue === value;
        });
    }

    _updateHiddenInput() {
        const values = this._pills.map(p => p.value);
        this.element.value = JSON.stringify(values);
    }

    _triggerChange() {
        const values = this.getValue();

        // Sync to model
        if (this.model && this.modelKey) {
            this.model.set(this.modelKey, values);
        }

        // Trigger onChange callback
        this._fire('change', values);
    }

    // Public methods

    /**
     * @returns {this}
     */
    open() {
        if (!this._dropdown || this._isOpen) return this;
        if (this._fire('beforeopen') === false) return this;

        this._isOpen = true;
        this._dropdown.style.display = 'block';
        this._input.setAttribute('aria-expanded', 'true');

        this._fire('open');
        return this;
    }

    /**
     * @returns {this}
     */
    close() {
        if (!this._dropdown || !this._isOpen) return this;
        if (!this._mayClose()) return this;

        this._isOpen = false;
        this._dropdown.style.display = 'none';
        this._input.setAttribute('aria-expanded', 'false');
        this._activeIndex = -1;

        this._fire('close');
        return this;
    }

    /**
     * @returns {this}
     */
    toggle() {
        return this._isOpen ? this.close() : this.open();
    }

    /**
     * @returns {boolean}
     */
    isOpen() {
        return this._isOpen;
    }

    // Permanent aliases. They look open/close up by name at call time, so a guard
    // patched onto instance.close still runs.
    /**
     * Alias of open().
     * @param {...any} args
     * @returns {this}
     */
    show(...args) { return this.open(...args); }
    /**
     * Alias of close().
     * @param {...any} args
     * @returns {this}
     */
    hide(...args) { return this.close(...args); }
    /**
     * Alias of isOpen().
     * @returns {boolean}
     */
    isVisible() { return this.isOpen(); }

    /**
     * The pill values, in order.
     * @returns {string[]}
     */
    getValue() {
        return this._pills.map(p => p.value);
    }

    /**
     * Replace every pill.
     * @param {string[]} values
     * @returns {this}
     */
    setValue(values) {
        this.clear();

        if (Array.isArray(values)) {
            values.forEach(val => {
                const item = this._findItemByValue(val);
                if (item) {
                    const label = typeof item === 'string' ? item : item.label || item.value;
                    this._addPill(val, label);
                } else if (typeof val === 'string') {
                    this._addPill(val, val);
                }
            });
        }

        return this;
    }

    /**
     * @param {string} value
     * @param {string} [label] - Default: the value
     * @returns {this}
     */
    addPill(value, label) {
        label = label || value;
        this._addPill(value, label);
        return this;
    }

    /**
     * @param {string} value
     * @returns {this}
     */
    removePill(value) {
        const pill = this._container.querySelector(`.dm-pill[data-value="${value}"]`);
        if (pill) {
            this._removePill(pill);
        }
        return this;
    }

    /**
     * @param {number} index
     * @returns {this}
     */
    removePillAt(index) {
        if (index >= 0 && index < this._pills.length) {
            this._removePill(this._pills[index].element);
        }
        return this;
    }

    /**
     * Remove every pill.
     * @returns {this}
     */
    clear() {
        // Remove all pills
        [...this._pills].forEach(pill => {
            this._removePill(pill.element);
        });
        return this;
    }

    /**
     * @returns {number}
     */
    getCount() {
        return this._pills.length;
    }

    /**
     * Replace the options.
     * @param {PillboxItem[]} data
     * @returns {this}
     */
    setData(data) {
        this.options.data = data;
        return this;
    }

    /**
     * @returns {this}
     */
    focus() {
        this._input.focus();
        return this;
    }

    /**
     * @returns {this}
     */
    enable() {
        this._input.disabled = false;
        this._wrapper.classList.remove('disabled');
        return this;
    }

    /**
     * @returns {this}
     */
    disable() {
        this._input.disabled = true;
        this._wrapper.classList.add('disabled');
        this.close();
        return this;
    }

    /**
     * @returns {void}
     */
    destroy() {
        this._forcedClose();
        if (this._wrapper && this._wrapper.parentNode) {
            this._wrapper.parentNode.removeChild(this._wrapper);
        }
        this.element.style.display = '';
        // Unsubscribe from model
        if (this._modelUnsubscribe) {
            this._modelUnsubscribe();
        }
        super.destroy();
    }
}

// ============================================
// Slideover Component
// ============================================

/**
 * @typedef {'sm'|'md'|'lg'|'xl'|'full'} SlideoverSize
 */
/**
 * @typedef {object} SlideoverOptions
 * @property {'left'|'right'|'top'|'bottom'} [position='right'] - Edge it slides from
 * @property {SlideoverSize|string} [size='lg'] - A preset (sm 25%, md 50%, lg 75%, xl 90%, full), a customSizes key, or a CSS length ('400px', '60%', '30rem')
 * @property {boolean} [closeOnSave=false] - Await schema onSave and close on success
 * @property {string} [errorText] - Retry message after a rejected action
 * @property {(error: unknown, panel: SlideoverInstance) => void} [onActionError]
 * @property {boolean} [resizable=true] - Drag or keyboard-resize from the inner edge
 * @property {string} [resizeKey] - Stable storage key for a preferred width/height
 * @property {number} [minResizeSize] - Minimum pixels (280 width, 160 height), bounded by viewport
 * @property {number} [maxResizeSize] - Maximum pixels, bounded by viewport
 * @property {boolean} [backdrop=true]
 * @property {boolean} [backdropClose=true] - A backdrop click closes it
 * @property {boolean} [keyboard=true] - Esc closes it (with closeOnEscape)
 * @property {boolean} [animation=true]
 * @property {number} [animationDuration=300] - ms
 * @property {boolean} [closeOnEscape=true]
 * @property {string} [title=''] - Title (create(): the header text)
 * @property {string|Element} [content=''] - Body (create(): HTML or an element)
 * @property {boolean} [closable=true] - Close button in the header (create())
 * @property {string} [closeIcon='x'] - Domma icon name for it (create())
 * @property {string} [headerClass='']
 * @property {string} [bodyClass='']
 * @property {string} [footerClass='']
 * @property {Record<string, string>} [customSizes={}] - Named sizes, e.g. {wide: '640px'}
 * @property {boolean} [trapFocus=true] - Tab stays in the panel; default off when backdrop is false unless given
 * @property {boolean} [returnFocus=true] - Closing puts focus back where it was
 * @property {((slideover: SlideoverInstance) => boolean|void)|null} [onBeforeOpen] - Return false to keep it closed
 * @property {((slideover: SlideoverInstance) => void)|null} [onOpen]
 * @property {((slideover: SlideoverInstance) => boolean|void|Promise<boolean|void>)|null} [onBeforeClose] - Return false to keep it open
 * @property {((slideover: SlideoverInstance) => void)|null} [onClose] - Closing (before the animation)
 * @property {((slideover: SlideoverInstance) => void)|null} [onClosed] - After the close animation
 */
/**
 * Options for `E.slideover({...})` / `Slideover.create()`: a new panel at the end of `<body>`.
 * @typedef {SlideoverOptions & {schema?: object, data?: Record<string, any>, onSave?: (formData: Record<string, any>, form: any, slideover: SlideoverInstance) => any}} SlideoverCreateOptions
 */
/**
 * @typedef {Slideover} SlideoverInstance
 */
/**
 * Panel that slides in from an edge of the viewport.
 */
class Slideover extends Component {
    static componentName = 'slideover';

    // Keep the historical list for callers inspecting open slideovers.
    static _stack = [];

    static _top() {
        Slideover._prune();
        return Slideover._stack.at(-1) || null;
    }

    /** Drop slideovers that were closed or taken off the page without close(). */
    static _prune() {
        Slideover._stack = Slideover._stack.filter((so) => so._isOpen && so.element && so.element.isConnected);
    }

    static _removeFromStack(instance) {
        Slideover._prune();
        const i = Slideover._stack.lastIndexOf(instance);
        if (i !== -1) Slideover._stack.splice(i, 1);
    }

    static defaults = {
        position: 'right',
        size: 'lg',
        resizable: true,
        resizeKey: '',
        minResizeSize: null,
        maxResizeSize: null,
        backdrop: true,
        backdropClose: true,
        keyboard: true,
        animation: true,
        animationDuration: 300,
        closeOnEscape: true,
        title: '',
        content: '',
        closable: true,
        closeIcon: 'x',
        headerClass: '',
        bodyClass: '',
        footerClass: '',
        customSizes: {},
        trapFocus: true,        // Tab stays in the panel; default off when backdrop is false
        returnFocus: true,      // closing puts focus back where it was
        onBeforeOpen: null,     // return false to keep it closed
        onOpen: null,
        onBeforeClose: null,    // return false to keep it open
        onClose: null,
        onClosed: null
    };

    /**
     * @param {string|HTMLElement} selector - The panel element
     * @param {SlideoverOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._isOpen = false;
        this._backdrop = null;
        this._trap = null;
        // An explicit trapFocus traps even without a backdrop.
        this._trapAsked = !!options && Object.prototype.hasOwnProperty.call(options, 'trapFocus')
            && options.trapFocus !== false && options.trapFocus !== 'false';
        this._cycle = 0;
        this._addedAttrs = [];
        this._init();
    }

    _init() {
        if (!this.element) return;

        this._setupElement();
        this._bindEvents();
        this._resize = attachSlideoverResize(this.element,()=>this.options);
    }

    _setupElement() {
        const el = this.element;
        const opts = this.options;

        // Ensure the element has proper structure
        el.classList.add('dm-slideover');
        const attr = (name, value) => {
            if (el.hasAttribute(name)) return;
            el.setAttribute(name, value);
            this._addedAttrs.push(name);
        };
        attr('role','dialog');
        if (opts.backdrop) attr('aria-modal','true');
        const title = el.querySelector('.dm-slideover-title')?.textContent || opts.title;
        if (title && !el.hasAttribute('aria-labelledby')) attr('aria-label', title);
        el.style.position = 'fixed';
        el.style.top = '0';
        el.style.height = this._viewportHeight();
        el.style.backgroundColor = 'var(--dm-surface, #fff)';
        el.style.boxShadow = this._getBoxShadow();
        el.style.zIndex = '9999';
        el.style.display = 'none';
        el.style.flexDirection = 'column';
        el.style.overflow = 'hidden';

        this._applyPosition();
        this._applySize();
        this._applyAnimation();
    }

    _viewportHeight() {
        return globalThis.CSS?.supports?.('height','100dvh') ? '100dvh' : '100vh';
    }

    _duration() {
        return this.options.animation && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
            ? Math.max(0, Number(this.options.animationDuration) || 0) : 0;
    }

    _applyPosition() {
        const el = this.element;
        const position = this.options.position;

        el.classList.remove('dm-slideover-left', 'dm-slideover-right', 'dm-slideover-top', 'dm-slideover-bottom');
        el.classList.add(`dm-slideover-${position}`);

        switch (position) {
            case 'left':
                el.style.left = '-100%';
                el.style.right = 'auto';
                el.style.top = '0';
                el.style.bottom = '0';
                el.style.width = this._getSizeValue();
                el.style.height = this._viewportHeight();
                break;
            case 'right':
                el.style.right = '-100%';
                el.style.left = 'auto';
                el.style.top = '0';
                el.style.bottom = '0';
                el.style.width = this._getSizeValue();
                el.style.height = this._viewportHeight();
                break;
            case 'top':
                el.style.top = '-100%';
                el.style.bottom = 'auto';
                el.style.left = '0';
                el.style.right = '0';
                el.style.width = '100vw';
                el.style.height = this._getSizeValue();
                break;
            case 'bottom':
                el.style.bottom = '-100%';
                el.style.top = 'auto';
                el.style.left = '0';
                el.style.right = '0';
                el.style.width = '100vw';
                el.style.height = this._getSizeValue();
                break;
        }
    }

    _applySize() {
        const sizeValue = this._getSizeValue();
        const position = this.options.position;

        if (['left', 'right'].includes(position)) {
            this.element.style.width = sizeValue;
        } else {
            this.element.style.height = sizeValue;
        }
    }

    _getSizeValue() {
        const {size, customSizes} = this.options;

        // Check for custom size first
        if (customSizes && customSizes[size]) {
            return customSizes[size];
        }

        // Built-in sizes
        const sizes = {
            sm: '25%',
            md: '50%',
            lg: '75%',
            xl: '90%',
            full: '100%'
        };

        // If size is a direct value (e.g., '400px', '60%'), use it
        if (typeof size === 'string' && (size.includes('px') || size.includes('%') || size.includes('rem') || size.includes('em'))) {
            return size;
        }

        return sizes[size] || sizes.lg;
    }

    _applyAnimation() {
        if (this._duration()) {
            this.element.style.transition = `all ${this._duration()}ms ease`;
        } else {
            this.element.style.transition = 'none';
        }
    }

    _getBoxShadow() {
        const position = this.options.position;
        switch (position) {
            case 'left':
                return '2px 0 8px rgba(0,0,0,0.15)';
            case 'right':
                return '-2px 0 8px rgba(0,0,0,0.15)';
            case 'top':
                return '0 2px 8px rgba(0,0,0,0.15)';
            case 'bottom':
                return '0 -2px 8px rgba(0,0,0,0.15)';
            default:
                return '-2px 0 8px rgba(0,0,0,0.15)';
        }
    }

    _bindEvents() {
        if (this.options.closable) {
            // Close button
            const closeBtn = this.element.querySelector('[data-dismiss="slideover"], .dm-slideover-close');
            if (closeBtn) {
                this._addEventListener(closeBtn, 'click', () => this.close());
            }
        }

    }

    _createBackdrop() {
        if (!this.options.backdrop) return;

        this._backdrop = document.createElement('div');
        this._backdrop.className = 'dm-slideover-backdrop';
        this._backdrop.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: ${this._viewportHeight()};
            background-color: rgba(0, 0, 0, 0.5);
            z-index: 9998;
            display: none;
            transition: opacity ${this._duration()}ms ease;
            opacity: 0;
        `;

        if (this.options.backdropClose) {
            this._backdrop.addEventListener('click', () => this.close());
        }

        document.body.appendChild(this._backdrop);
    }

    _showBackdrop() {
        if (!this._backdrop) return;
        this._backdrop.style.display = 'block';
        const cycle = this._cycle;
        requestAnimationFrame(() => {
            if (cycle === this._cycle && this._backdrop) this._backdrop.style.opacity = '1';
        });
    }

    _hideBackdrop() {
        if (this._backdrop) this._backdrop.style.opacity = '0';
    }

    _getOpenPosition() {
        const position = this.options.position;
        switch (position) {
            case 'left':
                return {left: '0', right: 'auto'};
            case 'right':
                return {right: '0', left: 'auto'};
            case 'top':
                return {top: '0', bottom: 'auto'};
            case 'bottom':
                return {bottom: '0', top: 'auto'};
        }
    }

    /**
     * Open (onBeforeOpen may refuse).
     * @returns {this}
     */
    open() {
        if (this._isOpen || this._destroyed) return this;

        const el = this.element;
        if (!el) return this;
        if (this._fire('beforeopen', this) === false) return this;

        // Create backdrop if needed
        if (this.options.backdrop && !this._backdrop) {
            this._createBackdrop();
        }

        clearTimeout(this._closeTimer);
        this._closeTimer = null;
        const cycle = ++this._cycle;
        this._isOpen = true;
        enterPanel(this, true);

        // Show backdrop
        this._showBackdrop();

        // Show slideover
        el.style.display = 'flex';
        this._resize?.apply();

        // Apply open position with animation
        const openPos = this._getOpenPosition();
        if (this._duration()) {
            requestAnimationFrame(() => {
                if (cycle === this._cycle) Object.assign(el.style, openPos);
            });
        } else Object.assign(el.style, openPos);

        Slideover._removeFromStack(this);
        Slideover._stack.push(this);
        this._startTrap();

        // Call onOpen callback after animation
        this._openTimer = setTimeout(() => {
            if (cycle !== this._cycle) return;
            this._fire('open', this);
            // Create form if schema exists and form hasn't been created yet
            if (cycle === this._cycle) this._createForm();
        }, this._duration());

        return this;
    }

    /** Whether this open traps focus: on by default, except beside a page left usable (no backdrop). */
    _wantsTrap() {
        const o = this.options;
        if (o.trapFocus === false || o.trapFocus === 'false') return false;
        return !!o.backdrop || this._trapAsked === true;
    }

    /**
     * Keep Tab inside the panel while it is open. Focus moves to the panel itself (so
     * the first Tab reaches its first control) unless something inside already has it;
     * a caller focusing a field after open() is unaffected.
     */
    _startTrap() {
        if (!this._wantsTrap() || typeof document === 'undefined') return;
        const el = this.element;
        if (!el.hasAttribute('tabindex')) {
            el.setAttribute('tabindex', '-1');
            this._addedTabindex = true;
        }
        if (!this._trap) {
            this._trap = createFocusTrap(el, {
                initialFocus: () => {
                    const active = document.activeElement;
                    return active && active !== document.body && el.contains(active) ? active : el;
                },
                returnFocus: true,
                escapeDeactivates: false,       // Escape stays with the slideover (close() by name)
                allowOutsideClick: true,        // the backdrop, toasts, popovers
                allowOutsideFocus: 'layers',
                allowScriptFocus: true,
                register: false
            });
        }
        this._trap.activate();
    }

    _stopTrap() {
        if (!this._trap || !this._trap.isActive()) return;
        this._trap.deactivate({returnFocus: this.options.returnFocus !== false && this.options.returnFocus !== 'false'});
    }

    _createForm() {
        if (!this._schema || this._formaForm || !window.Domma || !window.Domma.forms || !window.Domma.forms.create) {
            return;
        }

        try {

            // Convert Forma schema format to Domma forms format
            let formSchema = this._schema;
            if (this._schema.fields && Array.isArray(this._schema.fields)) {
                // Convert from Forma format {fields: []} to Domma format {fieldName: fieldDef}
                formSchema = {};
                for (const fieldDef of this._schema.fields) {
                    if (fieldDef.name) {
                        formSchema[fieldDef.name] = {
                            type: fieldDef.type || 'string',
                            label: fieldDef.label,
                            required: fieldDef.required || false,
                            default: fieldDef.defaultValue,
                            min: fieldDef.min,
                            max: fieldDef.max,
                            minLength: fieldDef.validation?.minLength,
                            maxLength: fieldDef.validation?.maxLength,
                            pattern: fieldDef.validation?.pattern ? new RegExp(fieldDef.validation.pattern) : undefined,
                            options: fieldDef.options,
                            formConfig: {
                                placeholder: fieldDef.placeholder,
                                hint: fieldDef.help,
                                rows: fieldDef.rows,
                                accept: fieldDef.accept,
                                multiple: fieldDef.multiple,
                                ...fieldDef.formConfig
                            }
                        };
                    }
                }
            }

            // Enhanced form options for better styling
            const formOptions = {
                onSubmit: (formData, formInstance) => {
                    if (this._onSave) {
                        const save = () => this._onSave(formData, formInstance, this);
                        if (this.options.closeOnSave) this.runAction(save, true);
                        else save();
                    }
                    return false; // Prevent default form submission
                },
                onCancel: () => {
                    this.close();
                },
                // Better form styling
                layout: 'stacked',
                showLabels: true,
                showHelperText: true,
                showHints: true,
                cssFramework: 'domma',
                className: 'domma-form',
                fieldClassName: 'col-6 mb-3',
                labelClassName: 'form-label',
                inputClassName: 'form-input',
                errorClassName: 'form-error',
                helperClassName: 'form-helper-text',
                hintClassName: 'form-hint'
            };

            // Create FormBuilder instance with enhanced styling options
            this._formaForm = window.Domma.forms.create(formSchema, this._data || {}, formOptions);

            // Render form into the schema container
            this._formaForm.renderTo(this.element.querySelector('[data-schema-form]'));
        } catch (error) {
            console.error('📝 Failed to create Forma form:', error);
            // Fallback to basic content
            const bodyEl = this.element.querySelector('.dm-slideover-body');
            if (bodyEl) {
                bodyEl.innerHTML = '<p>Form creation failed. Please try again.</p>';
            }
        }
    }

    /**
     * Close (onBeforeClose may refuse).
     * @returns {this}
     */
    close() {
        if (!this._isOpen) return this;

        const el = this.element;
        if (!el) return this;
        requestClose(this, () => this._finishClose());
        return this;
    }

    /** @private */
    _finishClose() {
        const el = this.element;
        this._isOpen = false;
        ++this._cycle;
        clearTimeout(this._openTimer);
        leavePanel(this);
        Slideover._removeFromStack(this);

        // Let go of focus first, so focus an onClose handler places is not pulled back.
        this._stopTrap();
        this._resize?.cancel();

        // Preserve the closing callback's access to the mounted form.
        this._fire('close', this);
        if (this._isOpen) return;

        // Hide slideover with animation
        this._applyPosition(); // Reset to closed position

        // Hide backdrop
        this._hideBackdrop();

        // Clean up form if it exists
        if (this._formaForm) {
            try {
                if (this._formaForm.destroy) {
                    this._formaForm.destroy();
                }
                this._formaForm = null;
                // Clear form container
                const formContainer = el.querySelector('[data-schema-form]');
                if (formContainer) {
                    formContainer.innerHTML = '';
                }
            } catch (error) {
                console.warn('Error cleaning up form:', error);
            }
        }

        this._closeTimer = setTimeout(() => {
            this._closeTimer = null;
            el.style.display = 'none';
            if (this._backdrop) this._backdrop.style.display = 'none';
            this._fire('closed', this);
        }, this._duration());
    }

    /**
     * Run a guarded task, optionally closing on success.
     * @param {(panel:this) => any} task - Return false to stay open
     * @param {boolean} [close=false]
     * @returns {Promise<boolean>} whether the task succeeded
     */
    runAction(task, close = false) { return runAction(this, task, close); }

    /** Whether a guard or action is pending. */
    isBusy() { return !!this._pending; }

    /** Restore the configured size and clear the remembered dimension. */
    resetSize() {
        this._resize?.clear();
        this._applySize();
        if (this._isOpen) this._resize?.apply();
        return this;
    }

    /**
     * @returns {this}
     */
    toggle() {
        return this._isOpen ? this.close() : this.open();
    }

    /**
     * @returns {boolean}
     */
    isOpen() {
        return this._isOpen;
    }

    // Permanent aliases. They look open/close up by name at call time, so a guard
    // patched onto instance.close still runs.
    /**
     * Alias of open().
     * @param {...any} args
     * @returns {this}
     */
    show(...args) { return this.open(...args); }
    /**
     * Alias of close().
     * @param {...any} args
     * @returns {this}
     */
    hide(...args) { return this.close(...args); }
    /**
     * Alias of isOpen().
     * @returns {boolean}
     */
    isVisible() { return this.isOpen(); }

    /**
     * @param {string} title - Set as text
     * @returns {this}
     */
    setTitle(title) {
        this.options.title = title;
        if (this._addedAttrs.includes('aria-label')) this.element.setAttribute('aria-label', title || 'Panel');
        const titleEl = this.element.querySelector('.dm-slideover-header .dm-slideover-title');
        if (titleEl) {
            titleEl.textContent = title;
        }
        return this;
    }

    /**
     * Replace the body: an HTML string (sanitised) or an element.
     * @param {string|Element} content
     * @returns {this}
     */
    setContent(content) {
        const bodyEl = this.element.querySelector('.dm-slideover-body');
        if (bodyEl) {
            if (typeof content === 'string') {
                bodyEl.innerHTML = sanitizeModule.sanitise(String(content));
            } else if (content instanceof Element) {
                bodyEl.innerHTML = '';
                bodyEl.appendChild(content);
            }
        }
        return this;
    }

    /**
     * @param {SlideoverSize|string} size
     * @returns {this}
     */
    setSize(size) {
        this._resize?.clear();
        this.options.size = size;
        this._applySize();
        if(this._isOpen)this._resize?.apply();
        return this;
    }

    /**
     * @param {'left'|'right'|'top'|'bottom'} position
     * @returns {this}
     */
    setPosition(position) {
        this._resize?.destroy();
        this.options.position = position;
        this.element.style.boxShadow = this._getBoxShadow();
        this._applyPosition();
        this._resize=attachSlideoverResize(this.element,()=>this.options);
        if (this._isOpen) {
            Object.assign(this.element.style, this._getOpenPosition());
            this._resize?.apply();
        }
        return this;
    }

    /**
     * @returns {void}
     */
    destroy() {
        if (this._destroyed) return;
        this._destroyed = true;
        cancelAction(this);
        this._resize?.destroy();
        this._resize=null;
        this._forcedClose();
        if (this._isOpen) this._finishClose();
        ++this._cycle;
        clearTimeout(this._openTimer);
        if (this._closeTimer != null) {
            clearTimeout(this._closeTimer);
            this._closeTimer = null;
            this._fire('closed', this);
        }
        if (this.element) {
            this.element.style.display = 'none';
            for (const name of this._addedAttrs) this.element.removeAttribute(name);
        }
        leavePanel(this);

        // Remove backdrop
        if (this._backdrop) {
            this._backdrop.remove();
            this._backdrop = null;
        }

        Slideover._removeFromStack(this);
        if (this._trap) {
            this._trap.destroy();
            this._trap = null;
        }
        if (this._addedTabindex && this.element) {
            this.element.removeAttribute('tabindex');
            this._addedTabindex = false;
        }

        super.destroy();
        if (this._factoryMade) this.element.remove();
    }

    // Static factory method for creating slideover with content or schema
    /**
     * Build a slideover (header, close button, body) at the end of `<body>`. With `schema`, the body
     * is a Domma form built on open, and `onSave` gets its data.
     * @param {SlideoverCreateOptions} [options]
     * @returns {Slideover}
     */
    static create(options = {}) {
        const slideover = document.createElement('div');
        slideover.className = 'dm-slideover';

        const {title, content, schema, data = {}, closable = true, closeIcon = 'x', onSave} = options;

        // Build structure
        let html = '';

        // Header
        if (title || closable) {
            html += '<div class="dm-slideover-header">';
            if (title) {
                html += `<h5 class="dm-slideover-title">${title}</h5>`;
            }
            if (closable) {
                html += `<button type="button" class="btn btn-ghost-secondary dm-slideover-close" data-dismiss="slideover" aria-label="Close">`;
                if (window.Domma && window.Domma.icons) {
                    html += Domma.icons.render(closeIcon, {size: 20}).outerHTML;
                } else {
                    html += '&times;';
                }
                html += '</button>';
            }
            html += '</div>';
        }

        // Body
        html += '<div class="dm-slideover-body">';
        if (schema) {
            // Create form container for schema-driven form with proper layout
            html += '<div class="container-fluid p-4">';
            html += '<div class="card">';
            html += '<div class="card-body p-4">';
            html += '<div class="row g-3" data-schema-form></div>';
            html += '</div>';
            html += '</div>';
            html += '</div>';
        } else if (content) {
            html += typeof content === 'string' ? content : '';
        }
        html += '</div>';

        slideover.innerHTML = html;
        if (schema && !document.getElementById('schema-form-container')) {
            slideover.querySelector('[data-schema-form]').id = 'schema-form-container';
        }
        document.body.appendChild(slideover);

        // If content is an element, append it properly
        if (content instanceof Element && !schema) {
            const bodyEl = slideover.querySelector('.dm-slideover-body');
            bodyEl.innerHTML = '';
            bodyEl.appendChild(content);
        }

        const instance = new Slideover(slideover, options);
        instance._factoryMade = true;

        // Store schema and data for form creation on open
        instance._schema = schema;
        instance._data = data;
        instance._onSave = onSave;

        return instance;
    }
}

// ============================================
// Progression Component (Timeline + Roadmap)
// ============================================

/**
 * @typedef {'planned'|'in-progress'|'completed'|'blocked'|'cancelled'} ProgressionStatus
 */
/**
 * A timeline event or roadmap milestone.
 * @typedef {object} ProgressionItem
 * @property {string|number} [id] - Lets methods find it by id instead of index
 * @property {string} [title]
 * @property {string} [description] - Text (HTML when allowHtml, sanitised)
 * @property {string} [date]
 * @property {string|number} [year] - Timeline marker (default: date)
 * @property {ProgressionStatus|string} [status] - Roadmap status
 * @property {number} [progress] - 0-100, shown for 'in-progress'
 * @property {string} [priority]
 * @property {string[]} [tags]
 * @property {string} [assignee]
 */
/**
 * The loader settings `E.fullscreenLoader()` passes on (the rest are fixed for a full-screen loader).
 * @typedef {Pick<import('./components/loader.js').LoaderOptions, 'type' | 'size' | 'color'>} FullscreenLoaderOptions
 */

/**
 * @typedef {object} ProgressionOptions
 * @property {'timeline'|'roadmap'} [mode='timeline'] - 'timeline' (dated events) or 'roadmap' (items with a status)
 * @property {ProgressionItem[]} [items=[]]
 * @property {'vertical'|'horizontal'|'centered'} [layout='vertical'] - Items down one side, across, or alternating either side of a centre line
 * @property {boolean} [animation=true] - Items animate in
 * @property {number} [animationDelay=100] - ms between items
 * @property {boolean} [responsive=true]
 * @property {'default'|'minimal'|'corporate'|'modern'} [theme='default'] - Look of the markers, line and cards
 * @property {boolean} [clickable=false]
 * @property {((item: ProgressionItem, index: number, element: HTMLElement) => void)|null} [onItemClick]
 * @property {boolean} [allowHtml=false] - HTML in descriptions (sanitised)
 * @property {string} [yearWidth='80px'] - Timeline
 * @property {string} [contentMaxWidth='600px'] - Timeline
 * @property {string} [dateFormat='YYYY'] - Timeline
 * @property {boolean} [showConnector=true] - Timeline
 * @property {boolean} [showProgress=true] - Roadmap: overall progress bar
 * @property {'top'|'bottom'|'none'} [progressPosition='top'] - Roadmap
 * @property {boolean} [statusIcons=true] - Roadmap
 * @property {boolean} [allowStatusChange=false] - Roadmap: status can be changed from the UI
 * @property {((item: ProgressionItem, oldStatus: string|undefined, status: string) => void)|null} [onStatusChange]
 * @property {string|number|null} [currentItem=null] - Roadmap: the current item's id or index
 * @property {boolean} [completedAnimation=true]
 * @property {Partial<Record<ProgressionStatus, string>>} [icons] - Domma icon name per status
 * @property {Partial<Record<ProgressionStatus, string>>} [colors] - CSS colour per status
 */
/**
 * @typedef {Progression} ProgressionInstance
 */
/**
 * Progression Component - Unified timeline and roadmap component
 * Features: Timeline mode (chronological events), Roadmap mode (status-driven milestones)
 * Layouts: vertical, horizontal, centered
 * Backwards compatible with Timeline component
 */
class Progression extends Component {
    static componentName = 'progression';

    static defaults = {
        // Core options (shared)
        mode: 'timeline',           // 'timeline' | 'roadmap'
        items: [],
        layout: 'vertical',         // 'vertical' | 'horizontal' | 'centered'
        animation: true,
        animationDelay: 100,
        responsive: true,
        theme: 'default',           // 'default' | 'minimal' | 'corporate' | 'modern'
        clickable: false,
        onItemClick: null,
        allowHtml: false,           // Allow HTML in descriptions (sanitized with DOMPurify)

        // Timeline-specific options
        yearWidth: '80px',
        contentMaxWidth: '600px',
        dateFormat: 'YYYY',
        showConnector: true,

        // Roadmap-specific options
        showProgress: true,
        progressPosition: 'top',    // 'top' | 'bottom' | 'none'
        statusIcons: true,
        allowStatusChange: false,
        onStatusChange: null,
        currentItem: null,
        completedAnimation: true,
        icons: {
            planned: 'circle',
            'in-progress': 'clock',
            completed: 'check-circle',
            blocked: 'alert-circle',
            cancelled: 'x-circle'
        },
        colors: {
            planned: 'var(--dm-gray-400)',
            'in-progress': 'var(--dm-primary)',
            completed: 'var(--dm-success)',
            blocked: 'var(--dm-danger)',
            cancelled: 'var(--dm-gray-500)'
        }
    };

    /**
     * @param {string|HTMLElement} selector - The element to render into
     * @param {ProgressionOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        this._init();
    }

    _init() {
        if (!this.element) return;

        // Add base classes
        this.element.classList.add('dm-progression', `dm-progression-${this.options.mode}`, `dm-progression-${this.options.layout}`);

        // Add theme class
        if (this.options.theme !== 'default') {
            this.element.classList.add(`dm-progression-${this.options.theme}`);
        }

        // Backwards compatibility - also add dm-timeline classes
        if (this.options.mode === 'timeline') {
            this.element.classList.add('dm-timeline', `dm-timeline-${this.options.layout}`);
            if (this.options.theme !== 'default') {
                this.element.classList.add(`dm-timeline-${this.options.theme}`);
            }
        }

        this._renderItems();
        this._attachEvents();

        if (this.options.animation) {
            this._animateItems();
        }
    }

    _renderItems() {
        const items = this.options.items;
        if (!Array.isArray(items) || items.length === 0) return;

        this.element.innerHTML = '';

        // Render progress bar for roadmap mode
        if (this.options.mode === 'roadmap' && this.options.showProgress && this.options.progressPosition === 'top') {
            this._renderProgressBar();
        }

        // Render items based on mode
        items.forEach((item, index) => {
            const itemEl = this.options.mode === 'roadmap'
                ? this._renderRoadmapItem(item, index)
                : this._renderTimelineItem(item, index);

            this.element.appendChild(itemEl);
        });

        // Progress bar at bottom
        if (this.options.mode === 'roadmap' && this.options.showProgress && this.options.progressPosition === 'bottom') {
            this._renderProgressBar();
        }
    }

    _renderTimelineItem(item, index) {
        const itemEl = document.createElement('div');
        itemEl.className = 'dm-progression-item dm-timeline-item';
        itemEl.setAttribute('data-index', index);

        if (this.options.animation) {
            itemEl.style.opacity = '0';
            itemEl.style.transform = 'translateY(20px)';
            itemEl.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        }

        itemEl.innerHTML = `
            <div class="dm-progression-marker dm-timeline-year">${this._escapeHtml(item.year || item.date || '')}</div>
            <div class="dm-progression-content dm-timeline-content">
                <h4 class="dm-progression-title dm-timeline-title">${this._escapeHtml(item.title || '')}</h4>
                <p class="dm-progression-description dm-timeline-description">${this._renderContent(item.description || '')}</p>
            </div>
        `;

        return itemEl;
    }

    _renderRoadmapItem(item, index) {
        const itemEl = document.createElement('div');
        const status = item.status || 'planned';
        const isCurrent = this.options.currentItem === item.id || this.options.currentItem === index;

        itemEl.className = `dm-progression-item dm-progression-status-${status}${isCurrent ? ' dm-progression-current' : ''}`;
        itemEl.setAttribute('data-index', index);
        itemEl.setAttribute('data-id', item.id || index);
        itemEl.setAttribute('data-status', status);

        if (this.options.animation) {
            itemEl.style.opacity = '0';
            itemEl.style.transform = 'translateY(20px)';
            itemEl.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        }

        // Build marker HTML
        let markerHtml = `<div class="dm-progression-marker dm-progression-status-marker">`;
        if (this.options.statusIcons && this.options.icons[status]) {
            markerHtml += `<span class="dm-progression-status-icon" data-icon="${this.options.icons[status]}"></span>`;
        } else {
            markerHtml += `<span class="dm-progression-status-dot"></span>`;
        }
        markerHtml += `</div>`;

        // Build content HTML
        let contentHtml = `<div class="dm-progression-content">`;

        // Date/phase
        if (item.date) {
            contentHtml += `<div class="dm-progression-date">${this._escapeHtml(item.date)}</div>`;
        }

        // Title
        contentHtml += `<h4 class="dm-progression-title">${this._escapeHtml(item.title || '')}</h4>`;

        // Description
        if (item.description) {
            contentHtml += `<p class="dm-progression-description">${this._renderContent(item.description)}</p>`;
        }

        // Progress bar for in-progress items
        if (status === 'in-progress' && typeof item.progress === 'number') {
            contentHtml += `
                <div class="dm-progression-item-progress">
                    <div class="dm-progression-item-progress-bar" style="width: ${Math.min(100, Math.max(0, item.progress))}%"></div>
                </div>
                <div class="dm-progression-item-progress-text">${item.progress}%</div>
            `;
        }

        // Priority badge
        if (item.priority) {
            contentHtml += `<span class="dm-progression-priority dm-progression-priority-${this._escapeHtml(item.priority)}">${this._escapeHtml(item.priority)}</span>`;
        }

        // Tags
        if (item.tags && Array.isArray(item.tags) && item.tags.length > 0) {
            contentHtml += `<div class="dm-progression-tags">`;
            item.tags.forEach(tag => {
                contentHtml += `<span class="dm-progression-tag">${this._escapeHtml(tag)}</span>`;
            });
            contentHtml += `</div>`;
        }

        // Assignee
        if (item.assignee) {
            contentHtml += `<div class="dm-progression-assignee">${this._escapeHtml(item.assignee)}</div>`;
        }

        contentHtml += `</div>`;

        itemEl.innerHTML = markerHtml + contentHtml;

        return itemEl;
    }

    _renderProgressBar() {
        const progress = this.getProgress();
        const progressEl = document.createElement('div');
        progressEl.className = 'dm-progression-progress';
        progressEl.innerHTML = `
            <div class="dm-progression-progress-bar" style="width: ${progress}%"></div>
            <div class="dm-progression-progress-text">${Math.round(progress)}% Complete</div>
        `;
        this.element.appendChild(progressEl);
    }

    _attachEvents() {
        if (!this.options.clickable) return;

        this._addEventListener(this.element, 'click', (e) => {
            const itemEl = e.target.closest('.dm-progression-item');
            if (itemEl) {
                const index = parseInt(itemEl.getAttribute('data-index'), 10);
                const item = this.options.items[index];
                if (item) this._fire('itemclick', item, index, itemEl);
            }
        });

        // Handle interactive status change
        if (this.options.mode === 'roadmap' && this.options.allowStatusChange) {
            this._addEventListener(this.element, 'click', (e) => {
                const marker = e.target.closest('.dm-progression-marker');
                if (marker) {
                    const itemEl = marker.closest('.dm-progression-item');
                    const index = parseInt(itemEl.getAttribute('data-index'), 10);
                    const item = this.options.items[index];
                    if (item && item.status !== 'completed') {
                        this._cycleStatus(item, index);
                    }
                }
            });
        }
    }

    _cycleStatus(item, index) {
        const statusCycle = ['planned', 'in-progress', 'completed'];
        const currentIndex = statusCycle.indexOf(item.status || 'planned');
        const newStatus = statusCycle[(currentIndex + 1) % statusCycle.length];
        this.setStatus(index, newStatus);
    }

    _animateItems() {
        const items = this.element.querySelectorAll('.dm-progression-item');
        items.forEach((item, index) => {
            setTimeout(() => {
                item.style.opacity = '1';
                item.style.transform = 'translateY(0)';
            }, index * this.options.animationDelay);
        });
    }

    _escapeHtml(text) {

        return escapeHtml(text);
    }

    _sanitizeHtml(html) {
        // Use DOMPurify if available, otherwise escape HTML
        if (typeof DOMPurify !== 'undefined') {
            return DOMPurify.sanitize(html, {
                ALLOWED_TAGS: ['p', 'strong', 'em', 'u', 'br', 'ul', 'ol', 'li', 'code', 'pre', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'span', 'div'],
                ALLOWED_ATTR: ['href', 'target', 'class', 'id']
            });
        } else {
            console.warn('DOMPurify not available, falling back to HTML escaping');
            return this._escapeHtml(html);
        }
    }

    _renderContent(content) {
        // Return sanitized HTML if allowHtml is true, otherwise escape
        return this.options.allowHtml ? this._sanitizeHtml(content) : this._escapeHtml(content);
    }

    _findItemIndex(indexOrId) {
        if (typeof indexOrId === 'number') {
            return indexOrId;
        }
        return this.options.items.findIndex(item => item.id === indexOrId);
    }

    // Public API methods (Timeline mode + shared)
    /**
     * @param {ProgressionItem[]} items
     * @returns {this}
     */
    setItems(items) {
        this.options.items = items;
        this._renderItems();
        if (this.options.animation) {
            this._animateItems();
        }
        return this;
    }

    /**
     * @param {ProgressionItem} item
     * @returns {this}
     */
    addItem(item) {
        this.options.items.push(item);
        this._renderItems();
        if (this.options.animation) {
            this._animateItems();
        }
        return this;
    }

    /**
     * @returns {ProgressionItem[]}
     */
    getItems() {
        return [...this.options.items];
    }

    /**
     * A copy of an item, by index or id.
     * @param {number|string} indexOrId
     * @returns {ProgressionItem|null}
     */
    getItem(indexOrId) {
        const index = this._findItemIndex(indexOrId);
        return index >= 0 ? {...this.options.items[index]} : null;
    }

    /**
     * Merge data into an item.
     * @param {number|string} indexOrId
     * @param {Partial<ProgressionItem>} data
     * @returns {this}
     */
    updateItem(indexOrId, data) {
        const index = this._findItemIndex(indexOrId);
        if (index >= 0) {
            this.options.items[index] = {...this.options.items[index], ...data};
            this._renderItems();
            if (this.options.animation) {
                this._animateItems();
            }
        }
        return this;
    }

    /**
     * @param {number|string} indexOrId
     * @returns {this}
     */
    removeItem(indexOrId) {
        const index = this._findItemIndex(indexOrId);
        if (index >= 0) {
            this.options.items.splice(index, 1);
            this._renderItems();
            if (this.options.animation) {
                this._animateItems();
            }
        }
        return this;
    }

    /**
     * @param {'vertical'|'horizontal'|'centered'} layout
     * @returns {this}
     */
    setLayout(layout) {
        this.element.classList.remove(`dm-progression-${this.options.layout}`);
        if (this.options.mode === 'timeline') {
            this.element.classList.remove(`dm-timeline-${this.options.layout}`);
        }
        this.options.layout = layout;
        this.element.classList.add(`dm-progression-${layout}`);
        if (this.options.mode === 'timeline') {
            this.element.classList.add(`dm-timeline-${layout}`);
        }
        return this;
    }

    /**
     * @param {'default'|'minimal'|'corporate'|'modern'} theme
     * @returns {this}
     */
    setTheme(theme) {
        if (this.options.theme !== 'default') {
            this.element.classList.remove(`dm-progression-${this.options.theme}`);
            if (this.options.mode === 'timeline') {
                this.element.classList.remove(`dm-timeline-${this.options.theme}`);
            }
        }
        this.options.theme = theme;
        if (theme !== 'default') {
            this.element.classList.add(`dm-progression-${theme}`);
            if (this.options.mode === 'timeline') {
                this.element.classList.add(`dm-timeline-${theme}`);
            }
        }
        return this;
    }

    /**
     * @param {'timeline'|'roadmap'} mode
     * @returns {this}
     */
    setMode(mode) {
        // Remove current mode classes
        this.element.classList.remove(`dm-progression-${this.options.mode}`);
        if (this.options.mode === 'timeline') {
            this.element.classList.remove('dm-timeline', `dm-timeline-${this.options.layout}`);
            if (this.options.theme !== 'default') {
                this.element.classList.remove(`dm-timeline-${this.options.theme}`);
            }
        }

        // Set new mode
        this.options.mode = mode;
        this.element.classList.add(`dm-progression-${mode}`);

        // Add timeline compatibility classes if in timeline mode
        if (mode === 'timeline') {
            this.element.classList.add('dm-timeline', `dm-timeline-${this.options.layout}`);
            if (this.options.theme !== 'default') {
                this.element.classList.add(`dm-timeline-${this.options.theme}`);
            }
        }

        this._renderItems();
        if (this.options.animation) {
            this._animateItems();
        }
        return this;
    }

    /**
     * @returns {'timeline'|'roadmap'}
     */
    getMode() {
        return this.options.mode;
    }

    /**
     * Re-render the items.
     * @returns {this}
     */
    refresh() {
        this._renderItems();
        if (this.options.animation) {
            this._animateItems();
        }
        return this;
    }

    // Roadmap-specific methods
    /**
     * Roadmap: set an item's status (fires statuschange).
     * @param {number|string} indexOrId
     * @param {ProgressionStatus|string} status
     * @returns {this}
     */
    setStatus(indexOrId, status) {
        const index = this._findItemIndex(indexOrId);
        if (index >= 0) {
            const oldStatus = this.options.items[index].status;
            this.options.items[index].status = status;

            this._fire('statuschange', this.options.items[index], oldStatus, status);

            this._renderItems();
            if (this.options.animation) {
                this._animateItems();
            }
        }
        return this;
    }

    /**
     * @param {number|string} indexOrId
     * @returns {string|null}
     */
    getStatus(indexOrId) {
        const item = this.getItem(indexOrId);
        return item ? item.status : null;
    }

    /**
     * @param {ProgressionStatus|string} status
     * @returns {ProgressionItem[]}
     */
    getItemsByStatus(status) {
        return this.options.items.filter(item => item.status === status);
    }

    /**
     * Roadmap: mark the current item.
     * @param {number|string} indexOrId
     * @returns {this}
     */
    setCurrent(indexOrId) {
        const index = this._findItemIndex(indexOrId);
        if (index >= 0) {
            this.options.currentItem = this.options.items[index].id || index;
            this._renderItems();
            if (this.options.animation) {
                this._animateItems();
            }
        }
        return this;
    }

    /**
     * @returns {ProgressionItem|null}
     */
    getCurrent() {
        if (this.options.currentItem === null) return null;
        return this.getItem(this.options.currentItem);
    }

    /**
     * Roadmap: percentage of items completed (0 in timeline mode).
     * @returns {number}
     */
    getProgress() {
        if (this.options.mode !== 'roadmap' || this.options.items.length === 0) {
            return 0;
        }

        const completed = this.options.items.filter(item => item.status === 'completed').length;
        return Math.round((completed / this.options.items.length) * 100);
    }

    /**
     * @param {number|string} indexOrId
     * @returns {this}
     */
    markComplete(indexOrId) {
        return this.setStatus(indexOrId, 'completed');
    }

    /**
     * @param {number|string} indexOrId
     * @returns {this}
     */
    markInProgress(indexOrId) {
        return this.setStatus(indexOrId, 'in-progress');
    }

    /**
     * @param {number|string} indexOrId
     * @returns {this}
     */
    markBlocked(indexOrId) {
        return this.setStatus(indexOrId, 'blocked');
    }
}

// ============================================
// Signature Component
// ============================================

/**
 * A drawn stroke, as onBegin / onEnd receive it.
 * @typedef {object} SignatureStroke
 * @property {{x: number, y: number, pressure: number}[]} points
 * @property {string} colour
 * @property {number} width
 */
/**
 * @typedef {object} SignatureOptions
 * @property {number|null} [width=null] - Not read: the pad fills its container
 * @property {number} [height=180] - Canvas height in px
 * @property {string} [penColour='#000000'] - Default pen colour
 * @property {number} [penWidth=2] - Default pen width in px
 * @property {'png'|'svg'} [format='png'] - Export format
 * @property {string} [label='Signature'] - Toolbar label text
 * @property {boolean} [guideLine=true] - Dashed guide line
 * @property {string} [placeholder='Sign here']
 * @property {string[]} [colours] - Colour swatches in the toolbar
 * @property {number[]} [widths=[1, 2, 4]] - Pen widths in the toolbar
 * @property {boolean} [toolbar=true] - Show the toolbar
 * @property {string} [name='signature'] - Name of the hidden input
 * @property {boolean} [disabled=false]
 * @property {boolean} [typeFallback=false] - Draw / Type toggle
 * @property {number} [minStrokeLength=3] - Points needed to keep a stroke
 * @property {boolean} [respectMotionPreference=true] - Honour prefers-reduced-motion
 * @property {((base64: string) => void)|null} [onChange] - The signature changed - receives the data URL ('' when empty)
 * @property {(() => void)|null} [onClear]
 * @property {((stroke: SignatureStroke) => void)|null} [onBegin] - A stroke began
 * @property {((stroke: SignatureStroke) => void)|null} [onEnd] - A stroke ended
 */
/**
 * @typedef {Signature} SignatureInstance
 */
/**
 * Signature capture pad on a canvas, with an optional typed fallback.
 */
class Signature extends Component {
    static componentName = 'signature';

    static defaults = {
        width: null,
        height: 180,
        penColour: '#000000',
        penWidth: 2,
        format: 'png',
        label: 'Signature',
        guideLine: true,
        placeholder: 'Sign here',
        colours: ['#000000', '#1e40af', '#15803d', '#b91c1c'],
        widths: [1, 2, 4],
        toolbar: true,
        name: 'signature',
        disabled: false,
        typeFallback: false,
        minStrokeLength: 3,
        respectMotionPreference: true,
        onChange: null,
        onClear: null,
        onBegin: null,
        onEnd: null
    };

    /**
     * @param {string|HTMLElement} selector - The container
     * @param {SignatureOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        if (!this.element) return;

        this._strokes = [];
        this._undoneStrokes = [];
        this._currentStroke = null;
        this._mode = 'draw';
        this._isDrawing = false;
        this._currentColour = this.options.penColour;
        this._currentWidth = this.options.penWidth;
        this._resizeObserver = null;
        this._canvas = null;
        this._ctx = null;
        this._canvasW = 0;
        this._canvasH = 0;
        this._dpr = 1;

        this._render();
        this._initCanvas();
        this._initEvents();

        if (this.options.disabled) this.disable();
    }

    // Escape HTML attribute and content values to prevent XSS
    _esc(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    _render() {
        const opts = this.options;
        const esc = this._esc.bind(this);

        const colourSwatches = opts.colours.map((colour) => {
            const safeColour = esc(colour);
            const isActive = colour === this._currentColour;
            return `<button class="signature-colour-swatch${isActive ? ' active' : ''}" data-colour="${safeColour}" style="background:${safeColour}" aria-label="Pen colour ${safeColour}" aria-pressed="${isActive}" title="${safeColour}"></button>`;
        }).join('');

        const widthBtns = opts.widths.map((width) => {
            const w = parseFloat(width) || 2;
            const isActive = w === this._currentWidth;
            const dotSize = Math.max(2, Math.min(w * 2.5, 12));
            return `<button class="signature-width-btn${isActive ? ' active' : ''}" data-width="${w}" aria-label="Pen width ${w}px" aria-pressed="${isActive}">
                <span class="signature-width-dot" style="width:${dotSize}px;height:${dotSize}px;"></span>
            </button>`;
        }).join('');

        const modeToggle = opts.typeFallback ? `
            <div class="signature-mode-toggle" role="group" aria-label="Input mode">
                <button class="signature-mode-btn active" data-mode="draw" aria-pressed="true">Draw</button>
                <button class="signature-mode-btn" data-mode="type" aria-pressed="false">Type</button>
            </div>` : '';

        const toolbar = opts.toolbar ? `
            <div class="signature-toolbar">
                <span class="signature-label">${esc(opts.label)}</span>
                <div class="signature-colours" role="group" aria-label="Pen colour">${colourSwatches}</div>
                <div class="signature-widths" role="group" aria-label="Pen width">${widthBtns}</div>
                <div class="signature-actions">
                    <button class="signature-btn" data-action="undo" aria-label="Undo" disabled>
                        <span data-icon="undo" style="font-size:0.875rem;"></span>
                    </button>
                    <button class="signature-btn" data-action="redo" aria-label="Redo" disabled>
                        <span data-icon="redo" style="font-size:0.875rem;"></span>
                    </button>
                    <button class="signature-btn signature-btn-clear" data-action="clear" aria-label="Clear signature">Clear</button>
                </div>
                ${modeToggle}
            </div>` : '';

        const heightPx = parseInt(opts.height, 10) || 180;
        const formatLabel = esc(opts.format.toUpperCase());
        const safeName = esc(opts.name);
        const safePlaceholder = esc(opts.placeholder);

        const html = `
            ${toolbar}
            <div class="signature-canvas-wrapper" style="height:${heightPx}px;">
                <canvas class="signature-canvas" tabindex="0" aria-label="Draw your signature here"></canvas>
                ${opts.guideLine ? '<div class="signature-guide-line" aria-hidden="true"></div>' : ''}
                <div class="signature-placeholder" aria-hidden="true">${safePlaceholder}</div>
                <input class="signature-type-input" type="text" placeholder="${safePlaceholder}" style="display:none;" aria-label="Type your signature">
            </div>
            <div class="signature-footer">
                <span class="signature-status" aria-live="polite">Draw your signature above</span>
                <span class="signature-format-badge">${formatLabel}</span>
            </div>
            <input type="hidden" name="${safeName}" value="">
        `;

        this.element.classList.add('signature');
        this.element.setAttribute('role', 'application');
        this.element.setAttribute('aria-label', esc(opts.label));

        // All user values are HTML-escaped via _esc() before interpolation; the structure
        // is entirely framework-generated. Domma.sanitize cannot be used here because it
        // strips canvas, button, input tags and data-*/style attributes that the component
        // requires. Clear and repopulate using insertAdjacentHTML.
        this.element.textContent = '';
        this.element.insertAdjacentHTML('afterbegin', html);

        this._canvas = this.element.querySelector('.signature-canvas');
        this._wrapper = this.element.querySelector('.signature-canvas-wrapper');
        this._placeholder = this.element.querySelector('.signature-placeholder');
        this._statusEl = this.element.querySelector('.signature-status');
        this._hiddenInput = this.element.querySelector('input[type="hidden"]');
        this._typeInput = this.element.querySelector('.signature-type-input');

        if (typeof Domma !== 'undefined' && Domma.icons && typeof Domma.icons.scan === 'function') {
            Domma.icons.scan(this.element);
        }
    }

    _initCanvas() {
        if (!this._canvas) return;
        this._ctx = this._canvas.getContext('2d');
        this._scaleCanvas();

        if (typeof ResizeObserver !== 'undefined') {
            this._resizeObserver = new ResizeObserver(() => {
                this._scaleCanvas();
                this._redraw();
            });
            this._resizeObserver.observe(this._wrapper);
        }
    }

    _scaleCanvas() {
        const dpr = window.devicePixelRatio || 1;
        const w = this._wrapper.clientWidth;
        const h = this._wrapper.clientHeight;
        this._canvas.width = w * dpr;
        this._canvas.height = h * dpr;
        this._ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this._dpr = dpr;
        this._canvasW = w;
        this._canvasH = h;
    }

    _initEvents() {
        const canvas = this._canvas;
        if (!canvas) return;

        this._addEventListener(canvas, 'pointerdown', (e) => this._onPointerDown(e));
        this._addEventListener(canvas, 'pointermove', (e) => this._onPointerMove(e));
        this._addEventListener(canvas, 'pointerup', (e) => this._onPointerUp(e));
        this._addEventListener(canvas, 'pointercancel', (e) => this._onPointerUp(e));
        this._addEventListener(canvas, 'pointerleave', (e) => {
            if (this._isDrawing) this._onPointerUp(e);
        });

        this._addEventListener(this.element, 'click', (e) => {
            const actionBtn = e.target.closest('[data-action]');
            if (actionBtn) {
                const action = actionBtn.dataset.action;
                if (action === 'undo') this.undo();
                else if (action === 'redo') this.redo();
                else if (action === 'clear') this.clear();
                return;
            }
            const swatch = e.target.closest('.signature-colour-swatch');
            if (swatch) { this._setColour(swatch.dataset.colour); return; }
            const widthBtn = e.target.closest('.signature-width-btn');
            if (widthBtn) { this._setPenWidth(parseFloat(widthBtn.dataset.width)); return; }
            const modeBtn = e.target.closest('.signature-mode-btn');
            if (modeBtn) this._setMode(modeBtn.dataset.mode);
        });

        if (this._typeInput) {
            this._addEventListener(this._typeInput, 'input', () => this._renderTypeToCanvas());
        }
    }

    _onPointerDown(e) {
        if (this.options.disabled || this._mode !== 'draw') return;
        e.preventDefault();
        this._canvas.setPointerCapture(e.pointerId);
        this._isDrawing = true;
        this.element.classList.add('signature-signing');
        const {x, y} = this._getPoint(e);
        const pressure = e.pressure || 0.5;
        this._currentStroke = {
            points: [{x, y, pressure}],
            colour: this._currentColour,
            width: this._currentWidth
        };
        this._undoneStrokes = [];
        this._updateState();
        this._fire('begin', this._currentStroke);
    }

    _onPointerMove(e) {
        if (!this._isDrawing || !this._currentStroke) return;
        e.preventDefault();
        const {x, y} = this._getPoint(e);
        const pressure = e.pressure || 0.5;
        this._currentStroke.points.push({x, y, pressure});
        this._redrawCurrentStroke();
    }

    _onPointerUp(e) {
        if (!this._isDrawing) return;
        this._isDrawing = false;
        this.element.classList.remove('signature-signing');
        if (this._currentStroke && this._currentStroke.points.length >= this.options.minStrokeLength) {
            this._strokes.push(this._currentStroke);
        }
        const stroke = this._currentStroke;
        this._currentStroke = null;
        this._redraw();
        this._updateState();
        this._updateHiddenInput();
        if (stroke) this._fire('end', stroke);
        this._fire('change', this._hiddenInput.value);
    }

    _getPoint(e) {
        const rect = this._canvas.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) / this._canvasW,
            y: (e.clientY - rect.top) / this._canvasH
        };
    }

    _redraw() {
        if (!this._ctx) return;
        const w = this._canvasW;
        const h = this._canvasH;
        this._ctx.clearRect(0, 0, w, h);
        for (const stroke of this._strokes) {
            this._drawStroke(this._ctx, stroke, w, h);
        }
        if (this._placeholder) {
            this._placeholder.style.display = this._strokes.length > 0 ? 'none' : '';
        }
    }

    _redrawCurrentStroke() {
        this._redraw();
        if (this._currentStroke) {
            this._drawStroke(this._ctx, this._currentStroke, this._canvasW, this._canvasH);
        }
    }

    _drawStroke(ctx, stroke, w, h) {
        const pts = stroke.points;
        if (pts.length === 0) return;

        ctx.save();
        ctx.strokeStyle = stroke.colour;
        ctx.fillStyle = stroke.colour;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (pts.length === 1) {
            const lineWidth = stroke.width * (0.4 + 0.6 * pts[0].pressure);
            ctx.beginPath();
            ctx.arc(pts[0].x * w, pts[0].y * h, lineWidth / 2, 0, Math.PI * 2);
            ctx.fill();
        } else {
            ctx.beginPath();
            ctx.moveTo(pts[0].x * w, pts[0].y * h);
            for (let i = 1; i < pts.length - 1; i++) {
                const midX = (pts[i].x + pts[i + 1].x) / 2 * w;
                const midY = (pts[i].y + pts[i + 1].y) / 2 * h;
                ctx.lineWidth = stroke.width * (0.4 + 0.6 * pts[i].pressure);
                ctx.quadraticCurveTo(pts[i].x * w, pts[i].y * h, midX, midY);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(midX, midY);
            }
            const last = pts[pts.length - 1];
            ctx.lineWidth = stroke.width * (0.4 + 0.6 * last.pressure);
            ctx.lineTo(last.x * w, last.y * h);
            ctx.stroke();
        }
        ctx.restore();
    }

    _updateState() {
        const undoBtn = this.element.querySelector('[data-action="undo"]');
        const redoBtn = this.element.querySelector('[data-action="redo"]');
        if (undoBtn) undoBtn.disabled = this._strokes.length === 0;
        if (redoBtn) redoBtn.disabled = this._undoneStrokes.length === 0;
        if (this._statusEl) {
            if (this._isDrawing) {
                this._statusEl.textContent = 'Signing\u2026';
            } else if (this._strokes.length > 0) {
                this._statusEl.textContent = 'Signature captured';
            } else {
                this._statusEl.textContent = 'Draw your signature above';
            }
        }
    }

    _setColour(colour) {
        this._currentColour = colour;
        this.element.querySelectorAll('.signature-colour-swatch').forEach(s => {
            const active = s.dataset.colour === colour;
            s.classList.toggle('active', active);
            s.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    }

    _setPenWidth(width) {
        this._currentWidth = width;
        this.element.querySelectorAll('.signature-width-btn').forEach(b => {
            const active = parseFloat(b.dataset.width) === width;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
    }

    _setMode(mode) {
        if (this._mode === mode) return;
        this._mode = mode;

        this.element.querySelectorAll('.signature-mode-btn').forEach(b => {
            const active = b.dataset.mode === mode;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

        const toolbarControls = this.element.querySelectorAll(
            '.signature-colours, .signature-widths, [data-action="undo"], [data-action="redo"]'
        );
        toolbarControls.forEach(el => { el.style.display = mode === 'type' ? 'none' : ''; });

        if (mode === 'type') {
            this._canvas.style.display = 'none';
            if (this._typeInput) { this._typeInput.style.display = ''; this._typeInput.focus(); }
        } else {
            this._canvas.style.display = '';
            if (this._typeInput) this._typeInput.style.display = 'none';
        }

        this.clear(true);
    }

    _renderTypeToCanvas() {
        const text = this._typeInput ? this._typeInput.value.trim() : '';
        this._strokes = [];
        this._undoneStrokes = [];
        const ctx = this._ctx;
        const w = this._canvasW;
        const h = this._canvasH;
        ctx.clearRect(0, 0, w, h);
        if (text) {
            ctx.save();
            ctx.fillStyle = this._currentColour;
            ctx.font = `${Math.min(h * 0.55, 72)}px 'Brush Script MT', 'Segoe Script', cursive`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            // fillText renders to canvas - not HTML, safe from XSS
            ctx.fillText(text, w / 2, h / 2);
            ctx.restore();
        }
        this._updateHiddenInput();
        this._fire('change', this._hiddenInput.value);
    }

    _updateHiddenInput() {
        if (!this._hiddenInput) return;
        const isEmpty = this.isEmpty() && this._mode !== 'type';
        this._hiddenInput.value = isEmpty ? '' : this.toBase64();
    }

    /**
     * Export the signature as a base64 data URL.
     * @param {'png'|'svg'} [format] - Override the instance format: 'png' or 'svg'
     * @returns {string} Base64-encoded data URL
     */
    toBase64(format) {
        const fmt = format || this.options.format;
        return fmt === 'svg' ? this._toSVGBase64() : this._canvas.toDataURL('image/png');
    }

    _toSVGBase64() {
        const w = this._canvasW;
        const h = this._canvasH;
        let pathsHtml = '';
        for (const stroke of this._strokes) {
            const pts = stroke.points;
            if (pts.length === 0) continue;
            let d = `M ${(pts[0].x * w).toFixed(2)} ${(pts[0].y * h).toFixed(2)}`;
            for (let i = 1; i < pts.length - 1; i++) {
                const midX = ((pts[i].x + pts[i + 1].x) / 2 * w).toFixed(2);
                const midY = ((pts[i].y + pts[i + 1].y) / 2 * h).toFixed(2);
                d += ` Q ${(pts[i].x * w).toFixed(2)} ${(pts[i].y * h).toFixed(2)} ${midX} ${midY}`;
            }
            if (pts.length > 1) {
                const last = pts[pts.length - 1];
                d += ` L ${(last.x * w).toFixed(2)} ${(last.y * h).toFixed(2)}`;
            }
            const avgPressure = pts.reduce((sum, p) => sum + p.pressure, 0) / pts.length;
            const sw = (stroke.width * (0.4 + 0.6 * avgPressure)).toFixed(2);
            // Stroke colour comes from _setColour - validated against developer-supplied opts.colours array
            pathsHtml += `<path d="${d}" stroke="${stroke.colour}" stroke-width="${sw}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>\n`;
        }
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">\n${pathsHtml}</svg>`;
        return 'data:image/svg+xml;base64,' + btoa(svg);
    }

    /**
     * Check whether the pad contains any drawn content.
     * @returns {boolean}
     */
    isEmpty() {
        if (this._mode === 'type') {
            return !this._typeInput || this._typeInput.value.trim() === '';
        }
        return this._strokes.length === 0;
    }

    /**
     * Clear the signature. Undoable unless silent=true.
     * @param {boolean} [silent=false]
     */
    clear(silent = false) {
        if (!silent && this._strokes.length > 0) {
            this._undoneStrokes = [...this._strokes, ...this._undoneStrokes];
        }
        this._strokes = [];
        this._currentStroke = null;
        this._redraw();
        this._updateState();
        if (this._hiddenInput) this._hiddenInput.value = '';
        if (!silent) {
            if (this._statusEl) this._statusEl.textContent = 'Signature cleared';
            this._fire('clear');
            this._fire('change', '');
        }
    }

    /**
     * Undo the last stroke.
     */
    undo() {
        if (this._strokes.length === 0) return;
        this._undoneStrokes.unshift(this._strokes.pop());
        this._redraw();
        this._updateState();
        this._updateHiddenInput();
        this._fire('change', this._hiddenInput.value);
    }

    /**
     * Redo the last undone stroke.
     */
    redo() {
        if (this._undoneStrokes.length === 0) return;
        this._strokes.push(this._undoneStrokes.shift());
        this._redraw();
        this._updateState();
        this._updateHiddenInput();
        this._fire('change', this._hiddenInput.value);
    }

    /**
     * Disable the signature pad.
     */
    disable() {
        this.options.disabled = true;
        this.element.classList.add('signature-disabled');
        if (this._canvas) this._canvas.setAttribute('aria-disabled', 'true');
        if (this._typeInput) this._typeInput.disabled = true;
        this.element.querySelectorAll('[data-action]').forEach(b => { b.disabled = true; });
    }

    /**
     * Enable the signature pad.
     */
    enable() {
        this.options.disabled = false;
        this.element.classList.remove('signature-disabled');
        if (this._canvas) this._canvas.removeAttribute('aria-disabled');
        if (this._typeInput) this._typeInput.disabled = false;
        this._updateState();
        const clearBtn = this.element.querySelector('[data-action="clear"]');
        if (clearBtn) clearBtn.disabled = false;
    }

    /**
     * Full cleanup - disconnects ResizeObserver and removes all event listeners.
     */
    destroy() {
        if (this._resizeObserver) {
            this._resizeObserver.disconnect();
            this._resizeObserver = null;
        }
        super.destroy();
    }
}

// ============================================
// DatePicker Component
// ============================================

/** Month and weekday names, so the calendar does not depend on the dates module. */
const DP_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
const DP_WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/**
 * `YYYY-MM-DD` for a local Date.
 *
 * Never `toISOString().slice(0, 10)`: that converts to UTC first, so anywhere
 * east of Greenwich an evening date comes back as the day before. Every date
 * this component stores is a calendar date, not an instant.
 *
 * @param   {Date} date
 * @returns {string}
 */
function dpToIso(date) {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * A local Date at midnight from `YYYY-MM-DD`.
 *
 * `new Date('2026-09-21')` parses as UTC midnight, which is the previous day in
 * the Americas. Splitting the parts and using the local constructor is the only
 * form that means the same day everywhere.
 *
 * @param   {string|Date|number|null} value
 * @returns {Date|null}
 */
function dpFromIso(value) {
    if (value instanceof Date) {
        return Number.isNaN(value.getTime())
            ? null
            : new Date(value.getFullYear(), value.getMonth(), value.getDate());
    }
    if (typeof value === 'number') return dpFromIso(new Date(value));

    const text = String(value ?? '').trim();
    if (!text) return null;

    const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
    if (iso) {
        const date = new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
        // Rejects 2026-02-31, which the Date constructor would roll into March.
        return date.getMonth() === Number(iso[2]) - 1 ? date : null;
    }

    const loose = new Date(text);
    return Number.isNaN(loose.getTime())
        ? null
        : new Date(loose.getFullYear(), loose.getMonth(), loose.getDate());
}

/**
 * Format a date for display.
 *
 * Understands the tokens people actually write in a date format. Deliberately
 * small and local: the dates module is a sibling, not a dependency of this
 * bundle's element layer, and a calendar needs four tokens rather than forty.
 *
 * @param   {Date} date
 * @param   {string} format
 * @returns {string}
 */
function dpFormat(date, format) {
    if (!date) return '';
    const pad = n => String(n).padStart(2, '0');
    const map = {
        YYYY: String(date.getFullYear()),
        YY: String(date.getFullYear()).slice(-2),
        MMMM: DP_MONTHS[date.getMonth()],
        MMM: DP_MONTHS[date.getMonth()].slice(0, 3),
        MM: pad(date.getMonth() + 1),
        M: String(date.getMonth() + 1),
        DDDD: DP_WEEKDAYS[date.getDay()],
        DDD: DP_WEEKDAYS[date.getDay()].slice(0, 3),
        DD: pad(date.getDate()),
        D: String(date.getDate())
    };
    // Longest token first, or `DD` would eat the front of `DDDD`.
    return format.replace(/YYYY|YY|MMMM|MMM|MM|M|DDDD|DDD|DD|D/g, token => map[token]);
}

/** Same calendar day? */
function dpSameDay(a, b) {
    return Boolean(a) && Boolean(b)
        && a.getFullYear() === b.getFullYear()
        && a.getMonth() === b.getMonth()
        && a.getDate() === b.getDate();
}

/**
 * @typedef {object} DatePickerOptions
 * @property {boolean} [range=false] - Pick two dates in a read-only input
 * @property {string} [locale] - Language tag for calendar names and accessible date labels
 * @property {{label:string,start:string,end?:string}[]} [presets] - Date or range shortcuts
 * @property {{today?:string,clear?:string,month?:string,year?:string,previous?:string,next?:string,choose?:string}} [labels] - Translated controls
 * @property {string|Date|null} [value=null] - Initial date; null reads the input
 * @property {string} [format='YYYY-MM-DD'] - What the input shows (YYYY YY MMMM MMM MM M DDDD DDD DD D); the value stays ISO
 * @property {string|Date|null} [min=null] - Earliest selectable date
 * @property {string|Date|null} [max=null] - Latest selectable date
 * @property {number} [firstDay=1] - First day of the week: 0 Sunday, 1 Monday
 * @property {((date: Date) => boolean)|null} [disabledDates=null] - true means unavailable
 * @property {boolean} [openOnFocus=true]
 * @property {boolean} [closeOnSelect=true]
 * @property {boolean} [closeOnClickOutside=true]
 * @property {boolean} [closeOnEscape=true]
 * @property {boolean} [clearable=true] - Clear button
 * @property {boolean} [todayButton=true]
 * @property {boolean} [readonlyInput=false] - Stop typing; only the calendar sets it
 * @property {boolean} [inline=false] - Render in place instead of as a popup
 * @property {DropdownPosition} [position='bottom-start'] - Popup position
 * @property {[number, number]} [offset=[0, 4]] - Popup offset [x, y]
 * @property {boolean} [weekNumbers=false] - ISO week numbers
 * @property {string|null} [placeholder=null] - Default: the format
 * @property {((value: string, date: Date|null, picker: DatePickerInstance) => void)|null} [onChange] - ISO value ('' when cleared)
 * @property {((picker: DatePickerInstance) => boolean|void)|null} [onBeforeOpen] - Return false to keep it closed
 * @property {((picker: DatePickerInstance) => void)|null} [onOpen]
 * @property {((picker: DatePickerInstance) => boolean|void)|null} [onBeforeClose] - Return false to keep it open
 * @property {((picker: DatePickerInstance) => void)|null} [onClose]
 */
/**
 * @typedef {DatePicker} DatePickerInstance
 */
/**
 * A calendar, attached to an input.
 *
 * ## Why this exists
 *
 * `<input type="date">` is a different control in every engine, cannot be
 * themed at all, and writes a string that `M.types.date` then refuses - which
 * is why a Forma field declared `type: 'date'` could never be submitted. This
 * is one control everywhere, built from `--dm-*` tokens so it takes the host's
 * theme, and it writes the same ISO string a model expects.
 *
 * ## Contract with the input
 *
 * The INPUT keeps the value; the popup only edits it. So `data-model`,
 * `form.getData()`, a `name` in a real form and anything else reading the
 * element keep working, and every change dispatches `input` and `change`
 * exactly as typing would - without which a bound model would never hear about
 * a click on the calendar.
 *
 * The stored value is ISO `YYYY-MM-DD` and `getValue()` always returns that.
 * `format` changes what is DISPLAYED; when it differs from ISO the element
 * carries the real value in `data-date` as well, because the displayed text is
 * then no longer the value.
 */
class DatePicker extends Component {
    static componentName = 'date-picker';

    static defaults = {
        value: null,               // ISO string, Date, or null to read the input
        format: 'YYYY-MM-DD',      // what the input SHOWS
        min: null,
        max: null,
        firstDay: 1,               // 0 Sunday, 1 Monday
        disabledDates: null,       // (Date) => boolean, true means unavailable
        openOnFocus: true,
        closeOnSelect: true,
        closeOnClickOutside: true,
        closeOnEscape: true,
        clearable: true,
        todayButton: true,
        readonlyInput: false,      // true stops typing and leaves only the calendar
        inline: false,             // render in place instead of as a popup
        position: 'bottom-start',
        offset: [0, 4],
        weekNumbers: false,
        placeholder: null,
        onChange: null,
        onBeforeOpen: null,        // return false to keep it closed
        onOpen: null,
        onBeforeClose: null,       // return false to keep it open
        onClose: null
    };

    /** Only one popup is ever open, exactly as with a dropdown. */
    static _open = null;

    /**
     * @param {string|HTMLElement} selector - The input to attach to
     * @param {DatePickerOptions} [options]
     */
    constructor(selector, options = {}) {
        super(selector, options);
        if (!this.element) return;

        this._panel = null;
        this._isOpen = false;
        this._value = null;
        this._view = null;     // the month on screen
        this._focused = null;  // the day the keyboard is on

        this._init();
    }

    _init() {
        const input = this.element;
        const opts = this.options;

        // Never `type="date"`: the native picker would open on top of this one.
        if (input.tagName === 'INPUT' && input.type === 'date') input.type = 'text';
        input.setAttribute('autocomplete', 'off');
        input.setAttribute('aria-haspopup', 'dialog');
        input.setAttribute('aria-expanded', 'false');
        this._readOnly = input.readOnly;
        if (opts.readonlyInput || opts.range) input.readOnly = true;
        this._labels = opts.labels || {};
        if (opts.locale) {
            try {
                const format = config => new Intl.DateTimeFormat(opts.locale, config);
                this._month = format({month:'long'});
                this._weekday = format({weekday:'long'});
                this._fullDate = format({dateStyle:'full'});
            } catch { /* Keep the English defaults for an unknown language tag. */ }
        }
        if (opts.placeholder !== null) input.placeholder = opts.placeholder;
        else if (!input.placeholder) input.placeholder = opts.format;

        const initial = opts.value !== null && opts.value !== undefined && opts.value !== ''
            ? opts.value
            : input.value;
        this._value = this._clamp(dpFromIso(initial));
        if (opts.range && typeof initial === 'string' && initial.includes(' / ')) {
            this._value = null;
            const [start, end] = initial.split(' / ');
            this.setRange(start, end, {silent:true});
        }
        this._view = this._value ? new Date(this._value) : this._clamp(new Date()) || new Date();
        this._renderInput();

        if (opts.inline) {
            input.setAttribute('aria-expanded', 'true');
            this._buildPanel();
            input.insertAdjacentElement('afterend', this._panel);
            this._panel.classList.add('dm-datepicker--inline');
            this._paint();
            this._isOpen = true;
            return;
        }

        this._addEventListener(input, 'click', () => this.open());
        if (opts.openOnFocus) this._addEventListener(input, 'focus', () => { if (!this._returning) this.open(); });
        this._addEventListener(input, 'keydown', e => this._onInputKey(e));
        // Typing is a legitimate way to set a date, so what was typed is parsed
        // on the way out rather than being thrown away when the popup closes.
        this._addEventListener(input, 'change', () => {
            if (this._suppress) return;
            const parsed = dpFromIso(input.value);
            this.setValue(parsed ? dpToIso(parsed) : '', {silent: false, fromInput: true});
        });
    }

    // ---- value ----------------------------------------------------------

    /**
     * The ISO date currently held, or ''.
     * @returns {string}
     */
    getValue() {
        return this._value ? dpToIso(this._value) : '';
    }

    /**
     * The Date currently held, or null.
     * @returns {Date|null}
     */
    getDate() {
        return this._value ? new Date(this._value) : null;
    }

    /**
     * @param   {string|Date|null} value
     * @param   {{silent?: boolean, fromInput?: boolean}} [options]
     * @returns {this}
     */
    setValue(value, {silent = false, fromInput = false} = {}) {
        if (this.options.range) return this.setRange(value, null, {silent});
        const next = this._clamp(dpFromIso(value));
        const changed = !dpSameDay(next, this._value) || (!next !== !this._value);
        this._value = next;
        if (next) this._view = new Date(next);

        this._renderInput();
        if (this._panel) this._paint();

        if (changed && !silent) this._notifyChange(fromInput);
        return this;
    }

    _notifyChange(fromInput) {
        // The events a typed change would have fired. Without them nothing
        // bound to the input - a model, a form, a listener - ever hears
        // that the calendar was used.
        if (!fromInput) {
            this._suppress = true;
            this.element.dispatchEvent(new Event('input', {bubbles: true}));
            this.element.dispatchEvent(new Event('change', {bubbles: true}));
            this._suppress = false;
        }
        this._fire('change', this.getValue(), this.getDate(), this);
    }

    /** @returns {this} */
    clear() {
        return this.setValue('');
    }

    /** @returns {{start:string,end:string}} */
    getRange() {
        return {start:this.getValue(), end:this._end ? dpToIso(this._end) : ''};
    }

    /**
     * @param {string|Date|null} start
     * @param {string|Date|null} end
     * @param {{silent?:boolean}} [options]
     */
    setRange(start, end, {silent = false} = {}) {
        if (!this.options.range) return this.setValue(start, {silent});
        let first = dpFromIso(start);
        let last = dpFromIso(end);
        if ((start && !first) || (end && !last) || (!first && last) ||
            (first && this._disabled(first)) || (last && this._disabled(last))) return this;
        if (last && last < first) [first, last] = [last, first];
        const changed = Number(first) !== Number(this._value) || Number(last) !== Number(this._end ?? null)
            || !!first !== !!this._value || !!last !== !!this._end;
        this._value = first;
        this._end = last;
        if (first) this._view = new Date(first);
        this._renderInput();
        if (this._panel) this._paint();
        if (changed && !silent) this._notifyChange(false);
        return this;
    }

    _choose(date) {
        if (this.options.range && this._value && !this._end) this.setRange(this._value, date);
        else this.setValue(date);
        if (this.options.range && !this._end) {
            this._moveFocus(this._value);
            return;
        }
        if (this.options.closeOnSelect && !this.options.inline) this.close({focus:true});
    }

    _renderInput() {
        const iso = this.getValue();
        this._suppress = true;
        this.element.value = this._value ? dpFormat(this._value, this.options.format) : '';
        this._suppress = false;
        // When what is shown is not the value, the value still has to be
        // readable off the element by anything that did not ask this instance.
        if (this._end) this.element.value += ' / ' + dpFormat(this._end, this.options.format);
        if (this.options.format === 'YYYY-MM-DD') delete this.element.dataset.date;
        else this.element.dataset.date = iso;
    }

    // ---- limits ---------------------------------------------------------

    _min() { return dpFromIso(this.options.min); }
    _max() { return dpFromIso(this.options.max); }

    /** Pull a date inside min/max, or null if there is no date. */
    _clamp(date) {
        if (!date) return null;
        const min = this._min();
        const max = this._max();
        if (min && date < min) return new Date(min);
        if (max && date > max) return new Date(max);
        return date;
    }

    /** Is this day off limits? */
    _disabled(date) {
        const min = this._min();
        const max = this._max();
        if (min && date < min) return true;
        if (max && date > max) return true;
        if (typeof this.options.disabledDates === 'function') {
            try {
                return Boolean(this.options.disabledDates(new Date(date)));
            } catch {
                return false;
            }
        }
        return false;
    }

    // ---- the panel ------------------------------------------------------

    _buildPanel() {
        const panel = document.createElement('div');
        panel.className = 'dm-datepicker';
        // The grid gains a column when week numbers are on, and the stylesheet
        // keys on this rather than on a class so the two cannot drift.
        if (this.options.weekNumbers) panel.setAttribute('data-week-numbers', '');
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'false');
        panel.setAttribute('aria-label', this._labels.choose || 'Choose a date');

        const head = document.createElement('div');
        head.className = 'dm-datepicker-head';

        const prev = document.createElement('button');
        prev.type = 'button';
        prev.className = 'dm-datepicker-nav';
        prev.setAttribute('aria-label', this._labels.previous || 'Previous month');
        prev.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
        this._addEventListener(prev, 'click', () => this._shiftMonth(-1));

        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'dm-datepicker-nav';
        next.setAttribute('aria-label', this._labels.next || 'Next month');
        next.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
        this._addEventListener(next, 'click', () => this._shiftMonth(1));

        // Month and year as SELECTS rather than a label: jumping to a birth
        // year through 400 clicks on a chevron is the classic failure of a
        // hand-rolled calendar.
        const monthSelect = document.createElement('select');
        monthSelect.className = 'dm-datepicker-select';
        monthSelect.setAttribute('aria-label', this._labels.month || 'Month');
        DP_MONTHS.forEach((name, index) => {
            const option = document.createElement('option');
            option.value = String(index);
            option.textContent = this._month?.format(new Date(2024, index, 1)) || name;
            monthSelect.appendChild(option);
        });
        this._addEventListener(monthSelect, 'change', () => {
            this._view = new Date(this._view.getFullYear(), Number(monthSelect.value), 1);
            this._paint();
        });

        const yearSelect = document.createElement('select');
        yearSelect.className = 'dm-datepicker-select';
        yearSelect.setAttribute('aria-label', this._labels.year || 'Year');
        this._addEventListener(yearSelect, 'change', () => {
            this._view = new Date(Number(yearSelect.value), this._view.getMonth(), 1);
            this._paint();
        });

        head.appendChild(prev);
        const pickers = document.createElement('div');
        pickers.className = 'dm-datepicker-pickers';
        pickers.appendChild(monthSelect);
        pickers.appendChild(yearSelect);
        head.appendChild(pickers);
        head.appendChild(next);
        panel.appendChild(head);

        const grid = document.createElement('div');
        grid.className = 'dm-datepicker-grid';
        grid.setAttribute('role', 'grid');
        panel.appendChild(grid);

        const foot = document.createElement('div');
        foot.className = 'dm-datepicker-foot';
        panel.appendChild(foot);

        // One listener for every day, not one per cell: the grid is rebuilt on
        // every repaint and per-cell listeners would have to be unwound each
        // time or they would pile up.
        this._addEventListener(grid, 'click', e => {
            const cell = e.target.closest('[data-dm-date]');
            if (!cell || cell.hasAttribute('aria-disabled')) return;
            this._choose(cell.dataset.dmDate);
        });

        this._addEventListener(panel, 'keydown', e => this._onPanelKey(e));

        this._panel = panel;
        this._grid = grid;
        this._foot = foot;
        this._monthSelect = monthSelect;
        this._yearSelect = yearSelect;
    }

    _shiftMonth(delta) {
        this._view = new Date(this._view.getFullYear(), this._view.getMonth() + delta, 1);
        this._paint();
    }

    /** Redraw the month on screen. */
    _paint() {
        const opts = this.options;
        const view = this._view;
        const today = new Date();

        // The year list spans the limits where they exist, and a useful range
        // around today where they do not.
        const min = this._min();
        const max = this._max();
        const firstYear = min ? min.getFullYear() : today.getFullYear() - 100;
        const lastYear = max ? max.getFullYear() : today.getFullYear() + 10;
        if (this._yearSelect.dataset.from !== String(firstYear)
            || this._yearSelect.dataset.to !== String(lastYear)) {
            this._yearSelect.textContent = '';
            for (let year = lastYear; year >= firstYear; year--) {
                const option = document.createElement('option');
                option.value = String(year);
                option.textContent = String(year);
                this._yearSelect.appendChild(option);
            }
            this._yearSelect.dataset.from = String(firstYear);
            this._yearSelect.dataset.to = String(lastYear);
        }
        this._monthSelect.value = String(view.getMonth());
        this._yearSelect.value = String(view.getFullYear());

        const grid = this._grid;
        grid.textContent = '';

        const header = document.createElement('div');
        header.className = 'dm-datepicker-row dm-datepicker-weekdays';
        header.setAttribute('role', 'row');
        if (opts.weekNumbers) {
            const spacer = document.createElement('span');
            spacer.className = 'dm-datepicker-week';
            header.appendChild(spacer);
        }
        for (let i = 0; i < 7; i++) {
            const day = (opts.firstDay + i) % 7;
            const name = this._weekday?.format(new Date(2024, 0, 7 + day)) || DP_WEEKDAYS[day];
            const cell = document.createElement('span');
            cell.className = 'dm-datepicker-weekday';
            cell.setAttribute('role', 'columnheader');
            cell.setAttribute('aria-label', name);
            cell.textContent = name.slice(0, 2);
            header.appendChild(cell);
        }
        grid.appendChild(header);

        // Start on the first day of the week containing the 1st.
        const first = new Date(view.getFullYear(), view.getMonth(), 1);
        const lead = (first.getDay() - opts.firstDay + 7) % 7;
        const start = new Date(first.getFullYear(), first.getMonth(), 1 - lead);

        for (let week = 0; week < 6; week++) {
            const row = document.createElement('div');
            row.className = 'dm-datepicker-row';
            row.setAttribute('role', 'row');

            if (opts.weekNumbers) {
                const weekCell = document.createElement('span');
                weekCell.className = 'dm-datepicker-week';
                const monday = new Date(start);
                monday.setDate(start.getDate() + week * 7);
                weekCell.textContent = String(this._weekNumber(monday));
                row.appendChild(weekCell);
            }

            for (let day = 0; day < 7; day++) {
                const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + week * 7 + day);
                const cell = document.createElement('button');
                cell.type = 'button';
                cell.className = 'dm-datepicker-day';
                cell.dataset.dmDate = dpToIso(date);
                cell.setAttribute('role', 'gridcell');
                cell.textContent = String(date.getDate());
                cell.setAttribute('aria-label', this._fullDate?.format(date) || dpFormat(date, 'DDDD D MMMM YYYY'));

                if (date.getMonth() !== view.getMonth()) cell.classList.add('is-outside');
                if (dpSameDay(date, today)) cell.classList.add('is-today');
                if (this._end && date > this._value && date < this._end) cell.classList.add('in-range');
                if (dpSameDay(date, this._value) || dpSameDay(date, this._end)) {
                    cell.classList.add('is-selected');
                    cell.setAttribute('aria-selected', 'true');
                }
                if (this._disabled(date)) {
                    cell.classList.add('is-disabled');
                    cell.setAttribute('aria-disabled', 'true');
                    cell.disabled = true;
                }
                // Exactly one cell is tabbable, which is what makes a grid one
                // stop rather than forty-two.
                const focused = this._focused || this._value || today;
                cell.tabIndex = dpSameDay(date, focused) ? 0 : -1;

                row.appendChild(cell);
            }
            grid.appendChild(row);
        }

        const cursor = grid.querySelector('[tabindex="0"]');
        if (!cursor || cursor.disabled) {
            if (cursor) cursor.tabIndex = -1;
            const first = grid.querySelector('button:not(:disabled):not(.is-outside)') || grid.querySelector('button:not(:disabled)');
            if (first) first.tabIndex = 0;
        }
        this._paintFoot();
    }

    _paintFoot() {
        const foot = this._foot;
        foot.textContent = '';
        const opts = this.options;

        for (const preset of opts.presets || []) {
            const start = dpFromIso(preset.start);
            const end = opts.range ? dpFromIso(preset.end || preset.start) : start;
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'dm-datepicker-action';
            button.textContent = preset.label;
            button.disabled = !start || !end || this._disabled(start) || this._disabled(end);
            button.addEventListener('click', () => {
                if (opts.range) this.setRange(start, end);
                else this.setValue(start);
                if (opts.closeOnSelect && !opts.inline) this.close({focus:true});
            });
            foot.appendChild(button);
        }
        if (opts.todayButton) {
            const todayBtn = document.createElement('button');
            todayBtn.type = 'button';
            todayBtn.className = 'dm-datepicker-action';
            todayBtn.textContent = this._labels.today || 'Today';
            todayBtn.addEventListener('click', () => {
                const today = dpFromIso(new Date());
                if (this._disabled(today)) {
                    // Still useful as navigation even when today cannot be picked.
                    this._view = new Date(today.getFullYear(), today.getMonth(), 1);
                    this._paint();
                    return;
                }
                this._choose(dpToIso(today));
            });
            foot.appendChild(todayBtn);
        }

        if (opts.clearable) {
            const clearBtn = document.createElement('button');
            clearBtn.type = 'button';
            clearBtn.className = 'dm-datepicker-action';
            clearBtn.textContent = this._labels.clear || 'Clear';
            clearBtn.disabled = !this._value;
            clearBtn.addEventListener('click', () => {
                this.clear();
                if (!opts.inline) this.close({focus: true});
            });
            foot.appendChild(clearBtn);
        }

        if (!foot.childNodes.length) foot.remove();
        else if (!foot.parentNode) this._panel.appendChild(foot);
    }

    /** ISO week number, for `weekNumbers`. */
    _weekNumber(date) {
        const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        // Thursday decides the year, which is what makes week 1 the week with
        // the 4th of January in it.
        target.setDate(target.getDate() + 3 - ((target.getDay() + 6) % 7));
        const firstThursday = new Date(target.getFullYear(), 0, 4);
        firstThursday.setDate(firstThursday.getDate() + 3 - ((firstThursday.getDay() + 6) % 7));
        return 1 + Math.round((target - firstThursday) / (7 * 24 * 3600 * 1000));
    }

    // ---- open / close ---------------------------------------------------

    /** @returns {this} */
    open() {
        if (this._isOpen || this.options.inline || this.element.disabled) return this;
        if (this._fire('beforeopen', this) === false) return this;

        if (DatePicker._open && DatePicker._open !== this) {
            DatePicker._open.close();
            if (DatePicker._open) return this;
        }

        if (!this._panel) this._buildPanel();
        // On the body, not beside the input: a calendar inside a slideover or a
        // table cell would otherwise be clipped by the first ancestor with
        // `overflow: hidden`.
        document.body.appendChild(this._panel);

        this._focused = this._value ? new Date(this._value) : null;
        this._paint();
        this._position();

        this._isOpen = true;
        DatePicker._open = this;
        this.element.setAttribute('aria-expanded', 'true');

        this._onOutside = e => {
            if (this._panel.contains(e.target) || e.target === this.element) return;
            this.close();
        };
        this._onReposition = () => this._position();
        if (this.options.closeOnClickOutside) {
            // Capture, and on the NEXT frame: the click that opened this panel
            // is still propagating, and a listener added synchronously would
            // catch it and close again immediately.
            this._outsideTimer = setTimeout(() => document.addEventListener('mousedown', this._onOutside, true), 0);
        }
        window.addEventListener('resize', this._onReposition);
        window.addEventListener('scroll', this._onReposition, true);

        this._fire('open', this);
        return this;
    }

    /**
     * @param   {{focus?: boolean}} [options] - focus true returns the caret to the input
     * @returns {this}
     */
    close({focus = false} = {}) {
        if (!this._isOpen || this.options.inline) return this;
        if (!this._mayClose(this)) return this;

        clearTimeout(this._outsideTimer);
        document.removeEventListener('mousedown', this._onOutside, true);
        window.removeEventListener('resize', this._onReposition);
        window.removeEventListener('scroll', this._onReposition, true);

        this._panel?.remove();
        this._isOpen = false;
        if (DatePicker._open === this) DatePicker._open = null;
        this.element.setAttribute('aria-expanded', 'false');
        if (focus) {
            this._returning = true;
            try { this.element.focus(); } finally { this._returning = false; }
        }

        this._fire('close', this);
        return this;
    }

    /** @returns {this} */
    toggle() {
        return this._isOpen ? this.close() : this.open();
    }

    /** @returns {boolean} */
    isOpen() {
        return this._isOpen;
    }

    // Permanent aliases. They look open/close up by name at call time, so a guard
    // patched onto instance.close still runs.
    /**
     * Alias of open().
     * @param {...any} args
     * @returns {this}
     */
    show(...args) { return this.open(...args); }
    /**
     * Alias of close().
     * @param {...any} args
     * @returns {this}
     */
    hide(...args) { return this.close(...args); }
    /**
     * Alias of isOpen().
     * @returns {boolean}
     */
    isVisible() { return this.isOpen(); }

    _position() {
        const panel = this._panel;
        if (!panel) return;
        layerAbove(this.element, panel);
        const anchor = this.element.getBoundingClientRect();
        const [dx, dy] = this.options.offset;

        panel.style.position = 'absolute';
        panel.style.visibility = 'hidden';
        panel.style.top = '0';
        panel.style.left = '0';
        const size = panel.getBoundingClientRect();

        let top = anchor.bottom + dy;
        let left = anchor.left + dx;

        // Flip above when there is no room below but there is above.
        if (top + size.height > window.innerHeight && anchor.top - size.height - dy > 0) {
            top = anchor.top - size.height - dy;
        }
        if (this.options.position.endsWith('-end')) left = anchor.right - size.width;
        // Never off the right edge, and never off the left in the correcting.
        left = Math.max(8, Math.min(left, window.innerWidth - size.width - 8));

        top = Math.max(8, Math.min(top, window.innerHeight - size.height - 8));
        panel.style.top = `${top + window.scrollY}px`;
        panel.style.left = `${left + window.scrollX}px`;
        panel.style.visibility = '';
    }

    // ---- keyboard -------------------------------------------------------

    _onInputKey(e) {
        if (e.key === 'ArrowDown' || e.key === 'Enter') {
            if (!this._isOpen || e.key === 'ArrowDown') {
                e.preventDefault();
                this.open();
                if (this._isOpen) this._panel?.querySelector('[tabindex="0"]')?.focus();
            }
            return;
        }
        if (e.key === 'Escape' && this._isOpen) {
            e.preventDefault();
            this.close();
        }
    }

    _onPanelKey(e) {
        if (e.target.tagName === 'SELECT' && e.key !== 'Escape') return;
        const step = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7}[e.key];
        const focused = dpFromIso(e.target.dataset.dmDate) || this._focused || this._value || new Date();

        if (step !== undefined) {
            e.preventDefault();
            const target = new Date(focused);
            // Bound the search even if the caller has disabled the entire calendar.
            for (let i = 0; i < 42; i++) {
                target.setDate(target.getDate() + step);
                if (!this._disabled(target)) {
                    this._moveFocus(target);
                    break;
                }
            }
            return;
        }
        if (e.key === 'PageUp' || e.key === 'PageDown') {
            e.preventDefault();
            const delta = e.key === 'PageUp' ? -1 : 1;
            const target = new Date(focused.getFullYear(), focused.getMonth() + delta + 1, 0);
            target.setDate(Math.min(focused.getDate(), target.getDate()));
            this._moveFocus(target);
            return;
        }
        if (e.key === 'Home' || e.key === 'End') {
            e.preventDefault();
            const target = e.key === 'Home'
                ? new Date(focused.getFullYear(), focused.getMonth(), 1)
                : new Date(focused.getFullYear(), focused.getMonth() + 1, 0);
            this._moveFocus(target);
            return;
        }
        if (e.key === 'Escape' && this.options.closeOnEscape) {
            e.preventDefault();
            this.close({focus: true});
        }
    }

    /** Move the keyboard cursor, following it into the next month if need be. */
    _moveFocus(date) {
        date = this._clamp(date);
        if (!date) return;
        this._focused = date;
        if (date.getMonth() !== this._view.getMonth() || date.getFullYear() !== this._view.getFullYear()) {
            this._view = new Date(date.getFullYear(), date.getMonth(), 1);
        }
        this._paint();
        this._panel?.querySelector('[tabindex="0"]')?.focus();
    }

    // ---- lifecycle ------------------------------------------------------

    /**
     * @returns {void}
     */
    destroy() {
        this._forcedClose();
        if (this.element && this.options.range) this.element.readOnly = this._readOnly;
        if (this.element && this.options.inline) this.element.setAttribute('aria-expanded', 'false');
        this._panel?.remove();
        this._panel = null;
        super.destroy();
    }
}

// ============================================
// Time picker
/**
 * @typedef {object} TimePickerOptions
 * @property {string} [value] - Local HH:mm value
 * @property {string} [min] - Earliest allowed time
 * @property {string} [max] - Latest allowed time
 * @property {number} [step] - Seconds between choices
 * @property {string[]} [presets] - Suggested times
 * @property {(value:string,picker:TimePicker)=>void} [onChange]
 */
let timeListId = 0;
class TimePicker extends Component {
    static componentName = 'time-picker';

    /** @param {string|HTMLInputElement} selector @param {TimePickerOptions} [options] */
    constructor(selector, options = {}) {
        super(selector, options);
        const input = this.element;
        if (!input) return;
        this._original = new Map(['type','min','max','step','list'].map(key => [key, input.getAttribute(key)]));
        input.type = 'time';
        for (const key of ['min','max','step']) {
            if (options[key] != null) input.setAttribute(key, String(options[key]));
        }
        if (options.presets?.length) {
            const list = this._list = document.createElement('datalist');
            list.id = 'dm-times-' + (++timeListId);
            for (const value of options.presets) {
                const option = document.createElement('option');
                option.value = value;
                list.appendChild(option);
            }
            input.after(list);
            input.setAttribute('list', list.id);
        }
        if (options.value != null) this.setValue(options.value, {silent:true});
        this._addEventListener(input, 'change', () => this._fire('change', this.getValue(), this));
    }

    /** @returns {string} */
    getValue() { return this.element.value; }

    /** @param {string} value @param {{silent?:boolean}} [options] */
    setValue(value, {silent = false} = {}) {
        const input = this.element;
        const before = input.value;
        input.value = value;
        if (value && (!input.value || !input.validity.valid)) input.value = before;
        if (!silent && before !== input.value) {
            input.dispatchEvent(new Event('input', {bubbles:true}));
            input.dispatchEvent(new Event('change', {bubbles:true}));
        }
        return this;
    }

    clear() { return this.setValue(''); }

    destroy() {
        this._list?.remove();
        for (const [key, value] of this._original || []) {
            if (value == null) this.element.removeAttribute(key);
            else this.element.setAttribute(key, value);
        }
        super.destroy();
    }
}

// Elements Module Export
// ============================================

/**
 * @typedef {object} ChooserBadge
 * @property {string} text
 * @property {'success'|'info'|'warning'|'danger'|'primary'} [type='primary']
 */
/**
 * @typedef {object} ChooserOption
 * @property {string|number} value
 * @property {string} label
 * @property {string} [icon] - Domma icon name
 * @property {string} [description] - Card variant, comfortable density only
 * @property {string} [tooltip]
 * @property {ChooserBadge} [badge]
 * @property {boolean} [recommended]
 * @property {boolean} [disabled]
 */
/** @typedef {'primary'|'success'|'info'|'warning'|'danger'} ChooserSemanticColour */
/**
 * @typedef {object} ChooserOptions
 * @property {ChooserOption[]} options - The choices
 * @property {'card'|'chip'} [variant='card']
 * @property {boolean} [multiple=false] - Multi-select
 * @property {'comfortable'|'compact'} [density='comfortable']
 * @property {number} [columns=3] - Grid columns (card variant)
 * @property {string} [label] - Label rendered above
 * @property {boolean} [required=false] - Required indicator
 * @property {string} [name] - Hidden-input name for native form submission
 * @property {string|string[]|null} [value] - Initial selection
 * @property {ChooserSemanticColour|string} [accent='primary'] - Selected/recommended highlight colour - semantic name or any CSS colour string
 * @property {'border'|'solid'|'glow'|'overlay'|'underline'} [accentStyle='border'] - Visual style of the selected state
 * @property {boolean} [glow=false] - Soft outer glow on the selected option
 * @property {ChooserSemanticColour|string|null} [glowColour=null] - Glow colour override - semantic name or any CSS colour string. Defaults to the accent colour.
 * @property {'none'|'sm'|'md'|'lg'|'xl'} [shadow='none'] - Shadow weight applied to every option
 * @property {string|null} [shadowColour=null] - Optional shadow tint - any CSS colour string
 * @property {(value: string|string[]|null) => void} [onChange] - Called with the new value (user changes only, not setValue)
 */
/**
 * What `E.chooser()` returns. A missing host gets an inert one (`element` null, methods do nothing).
 * @typedef {{
 *   readonly element: HTMLElement|null,
 *   _root: HTMLElement|null,
 *   getValue(): string|string[]|null,
 *   setValue(value: string|string[]|null): void,
 *   disable(): void,
 *   enable(): void,
 *   destroy(): void
 * }} ChooserInstance
 */

/**
 * `Domma.elements` / `E` - every UI component factory.
 * @typedef {object} Elements
 * @property {(selector: import('./components/shared.js').ComponentTarget, options?: import('./components/card.js').CardOptions) => import('./components/card.js').CardInstance|null} card
 *   Create a Card component (null when nothing matches)
 * @property {{
 *   (selector: string|Element|ArrayLike<Element>, options?: import('./components/modal.js').ModalOptions): import('./components/modal.js').ModalInstance|null,
 *   (options: import('./components/modal.js').ModalOptions): import('./components/modal.js').ModalInstance
 * }} modal
 *   Create a Modal: on an element (null when nothing matches), or - given only an options object - a new
 *   modal in the shared dialog container
 * @property {(selector: string|HTMLElement, options?: TabsOptions) => TabsInstance} tabs - Create a Tabs component
 * @property {(selector: string|HTMLElement, options?: AccordionOptions) => AccordionInstance} accordion - Create an Accordion component
 * @property {{
 *   (selector: import('./components/shared.js').ComponentTarget, options?: import('./components/tooltip.js').TooltipOptions): (import('./components/tooltip.js').TooltipInstance & {all(): import('./components/tooltip.js').TooltipInstance[]})|null,
 *   all(selector: import('./components/shared.js').ComponentTarget, options?: import('./components/tooltip.js').TooltipOptions): import('./components/tooltip.js').TooltipInstance[]
 * }} tooltip
 *   A tooltip on every match; returns the first (with `all()` for the rest), or null.
 *   `E.tooltip.all()` returns them as an array.
 * @property {(selector: import('./components/shared.js').ComponentTarget, options?: import('./components/badge.js').BadgeOptions) => import('./components/badge.js').BadgeInstance|null} badge
 *   Create a Badge (null when nothing matches)
 * @property {(selector: import('./components/shared.js').ComponentTarget, options?: import('./components/badge.js').NumberBadgeOptions) => import('./components/badge.js').NumberBadgeInstance|null} numberBadge
 *   Create a NumberBadge notification counter on an element (null when nothing matches)
 * @property {(selector: string|HTMLElement, options?: DropdownOptions) => DropdownInstance} dropdown - Create a Dropdown component
 * @property {(selector: string|HTMLElement, options?: CarouselOptions) => CarouselInstance} carousel - Create a Carousel component
 * @property {(options?: CookieConsentOptions) => CookieConsentInstance} cookieConsent - The page's cookie consent banner (one per page)
 * @property {(selector?: string|HTMLElement|null, options?: import('./components/back-to-top.js').BackToTopOptions) => import('./components/back-to-top.js').BackToTopInstance} backToTop
 *   Create a BackToTop button: a button / link selector is used as the button, anything else adds one
 * @property {(selector: string|HTMLElement, options?: import('./components/button.js').ButtonOptions) => Button|null} button - Enhance a button with feedback, toggle or split actions
 * @property {{
 *   (selector: string|HTMLElement, options?: ButtonGroupOptions): ButtonGroupInstance|null,
 *   (selector: string|HTMLElement, options: NamedButtonGroupOptions): (ButtonGroup<string> & {all(): ButtonGroup<string>[]})|null,
 *   all(selector: string|HTMLElement, options: NamedButtonGroupOptions): ButtonGroup<string>[],
 *   all(selector: string|HTMLElement, options?: ButtonGroupOptions): ButtonGroup[]
 * }} buttonGroup
 *   A button group on every match; returns the first (with `all()` for the rest). `E.buttonGroup.all()`
 *   returns them as an array. A selector that matches nothing returns null.
 * @property {(selector: import('./components/shared.js').ComponentTarget, options?: import('./components/loader.js').LoaderOptions) => import('./components/loader.js').LoaderInstance|null} loader
 *   Create a Loader on an element (null when nothing matches)
 * @property {(selector: import('./components/shared.js').ComponentTarget, options?: import('./components/loader.js').LoaderOptions) => import('./components/loader.js').LoaderInstance|null} showLoader
 *   Show the element's loader, creating it if needed
 * @property {(selector: import('./components/shared.js').ComponentTarget) => import('./components/loader.js').LoaderInstance|undefined} hideLoader
 *   Hide the element's loader
 * @property {(text?: string, options?: FullscreenLoaderOptions) => import('./components/loader.js').LoaderInstance} fullscreenLoader
 *   A full-screen loader (`#dm-loader-fullscreen`), reused on later calls
 * @property {(selector: string|HTMLElement, options?: BreadcrumbsOptions) => BreadcrumbsInstance} breadcrumbs - Render breadcrumbs into an element
 * @property {(selector: string|HTMLElement, options?: NavbarOptions) => NavbarInstance} navbar - Render a navbar into an element
 * @property {(selector: string|HTMLElement, options?: SidebarOptions) => SidebarInstance} sidebar - Render a sidebar into an element
 * @property {(selector: string|HTMLElement, options?: FooterOptions) => FooterInstance} footer - Render a footer into an element
 * @property {(options?: DesktopNotificationOptions) => DesktopNotification} notification - A desktop notification (call show())
 * @property {(title: string|DesktopNotificationOptions, options?: DesktopNotificationOptions) => DesktopNotification} notify
 *   Show a desktop notification now: notify(title, options) or notify({title, ...})
 * @property {(selector?: string|HTMLElement|null, options?: TimerOptions) => TimerInstance} timer
 *   A countdown timer; with no selector it is headless
 * @property {(options?: AlarmOptions) => AlarmInstance} alarm - The page's alarm manager (a singleton)
 * @property {(selector: string|HTMLElement, options?: AutocompleteOptions) => AutocompleteInstance} autocomplete - Suggestions under a text input
 * @property {(selector: string|HTMLElement, options?: PillboxOptions) => PillboxInstance} pillbox - Multi-value pill input
 * @property {(selector: string|HTMLInputElement, options?: TimePickerOptions) => TimePicker} timePicker
 * @property {(selector: string|HTMLElement, options?: DatePickerOptions) => DatePickerInstance} datePicker
 *   A themed calendar attached to an input, writing ISO `YYYY-MM-DD`
 * @property {(selector: string|HTMLElement, options: ChooserOptions) => ChooserInstance} chooser
 *   Visual option-picker - card or chip variants, single or multi-select, with rich per-option metadata
 *   (icon, description, tooltip, badge, recommended, disabled)
 * @property {{
 *   (selector: string|HTMLElement, options?: import('./context-menu.js').ContextMenuOptions): import('./context-menu.js').ContextMenuInstance,
 *   closeAll(): void,
 *   active(): import('./context-menu.js').ContextMenuInstance|null,
 *   registry(forElement?: HTMLElement|null): import('./context-menu.js').ContextMenuInstance[]
 * }} contextMenu
 *   Bind a right-click menu to a container and, by delegation, its children. Menus nest: an inner menu
 *   shadows its parent for the region it covers, and by default appends the parent's items beneath its own.
 *   `closeAll()` closes the open one, `active()` returns it, `registry(el?)` lists bound menus (for an
 *   element, its resolution chain, innermost first).
 * @property {(selector: string|HTMLElement, options?: import('./sortable.js').SortableOptions) => import('./sortable.js').SortableInstance} sortable
 *   Drag-to-reorder for a container's children, by pointer, touch and keyboard
 * @property {import('./skeleton.js').SkeletonStatic} skeleton
 *   Shimmering placeholders shaped like the content on its way; `.while(target, promise, opts)`, `.get`,
 *   `.remove`, `.scan`, `.markup`
 * @property {import('./avatar.js').AvatarStatic} avatar - A picture, initials or icon; `.scan()` for data-avatar
 * @property {import('./avatar.js').AvatarGroupStatic} avatarGroup - Overlapping avatars with "+N"
 * @property {(selector: string|HTMLElement, options?: import('./input-group.js').InputGroupOptions) => import('./input-group.js').InputGroupInstance} inputGroup
 *   Join an icon or short text (and reveal / clear / stepper / counter extras) to an input already on the page
 * @property {{
 *   (trigger: string|HTMLElement|ArrayLike<HTMLElement>, options?: import('./popover.js').PopoverOptions): import('./popover.js').PopoverInstance,
 *   scan(root?: string|Element|Document): import('./popover.js').PopoverInstance[],
 *   closeAll(group?: string|null): void,
 *   getInstance(trigger: string|HTMLElement): import('./popover.js').PopoverInstance|null,
 *   open(): import('./popover.js').PopoverInstance[]
 * }} popover
 *   Anchor a rich panel (title, text/DOM content, close button) to a trigger, opened by click, hover, focus
 *   or code. `scan(root)` reads `data-popover` markup, `closeAll(group?)`, `getInstance(trigger)`, `open()`
 *   lists the open ones.
 * @property {(selector: string|HTMLElement, options?: import('./treeview.js').TreeViewOptions) => import('./treeview.js').TreeViewInstance} treeView
 *   A tree of expandable nodes
 * @property {{
 *   (options: SlideoverCreateOptions): SlideoverInstance,
 *   (selector: string|HTMLElement, options?: SlideoverOptions): SlideoverInstance
 * }} slideover
 *   A panel sliding in from an edge: on an element, or - given only an options object - a new one
 *   (`Slideover.create()`)
 * @property {(selector: string|HTMLElement, options?: ProgressionOptions) => ProgressionInstance} progression
 *   A timeline or roadmap
 * @property {{
 *   (selector: string|HTMLElement, options?: ListGroupOptions): (ListGroupInstance & {all(): ListGroup[]})|null,
 *   all(selector: string|HTMLElement, options?: ListGroupOptions): ListGroup[]
 * }} listGroup
 *   A list group on every match; returns the first (with `all()` for the rest). `E.listGroup.all()`
 *   returns them as an array. A selector that matches nothing returns null.
 * @property {import('./components/toast.js').ToastStatic} toast
 *   Toast notifications: `E.toast(message, options)` plus `.show/.success/.error/.warning/.info/.closeAll`
 * @property {{
 *   alert(message: string|DialogOptions, options?: DialogOptions): Promise<undefined|false>,
 *   confirm(message: string|DialogOptions, options?: DialogOptions): Promise<boolean>,
 *   prompt(message: string|DialogOptions, options?: DialogOptions): Promise<string|null>
 * }} dialog
 *   Promise-based alert, confirm and prompt dialogs
 * @property {(message: string|DialogOptions, options?: DialogOptions) => Promise<undefined|false>} alert
 *   An alert dialog; resolves undefined on OK, false when dismissed
 * @property {(message: string|DialogOptions, options?: DialogOptions) => Promise<boolean>} confirm
 *   A confirm dialog; true if confirmed
 * @property {(message: string|DialogOptions, options?: DialogOptions) => Promise<string|null>} prompt
 *   A prompt dialog; the input value, or null if cancelled
 * @property {(options?: import('./components/modal.js').ModalOptions) => import('./components/modal.js').ModalInstance} createModal
 *   A new modal in the shared dialog container
 * @property {(options?: import('./components/modal.js').ModalOptions) => Promise<string|null>} showModal
 *   Open a new modal and resolve with the button pressed (null when dismissed)
 * @property {(selector: string|HTMLElement, options?: SignatureOptions) => SignatureInstance} signature - Create a Signature capture pad
 * @property {import('./components/focus-trap.js').FocusTrapFactory} focusTrap
 *   Keep Tab and focus inside containers while active (null when nothing matched); `.tabbables()`, `.top()`
 * @property {(target: import('./components/shared.js').ComponentTarget, options?: import('./components/theme-picker.js').ThemePickerOptions) => import('./components/theme-picker.js').ThemePickerInstance|null} themePicker
 *   Palette preview dialog with paired light/dark themes
 * @property {import('./components/command-palette.js').CommandPaletteFactory} commandPalette
 *   A Cmd/Ctrl+K command palette (builds its own overlay); `.formatShortcut`, `.fuzzyMatch`, `.claims`
 * @property {(selector: import('./components/shared.js').ComponentTarget, options?: import('./components/split-pane.js').SplitPaneOptions) => import('./components/split-pane.js').SplitPaneInstance|null} splitPane
 *   Resizable panes from a container's children; null when nothing matches
 * @property {<T = any>(selector: import('./components/shared.js').ComponentTarget, options?: import('./components/virtual-list.js').VirtualListOptions<T>) => import('./components/virtual-list.js').VirtualListInstance<T>|null} virtualList
 *   A scrolling list that renders only the visible rows; null when nothing matches
 * @property {(target: import('./components/shared.js').ComponentTarget, options?: import('./components/dropzone.js').DropzoneOptions) => import('./components/dropzone.js').DropzoneInstance|null} dropzone
 *   A file drop / browse / paste area over a real file input; null when the target matches nothing
 * @property {(target: import('./components/shared.js').ComponentTarget, options?: import('./components/range-slider.js').RangeSliderOptions) => import('./components/range-slider.js').RangeSliderInstance|null} rangeSlider
 *   A one- or two-thumb slider over real range inputs; null when the target matches nothing
 * @property {(target: import('./components/shared.js').ComponentTarget, options?: import('./components/range-slider.js').RangeSliderOptions) => import('./components/range-slider.js').RangeSliderInstance|null} slider
 *   Alias of rangeSlider()
 * @property {<T = import('./component.js').ComponentInstance>(selector: string|Element|null|undefined, name?: string) => T|undefined} get
 *   The component on an element - including ones made by a factory (`E.slideover({...})`) or another
 *   component. `name` is the componentName ('slideover', 'popover', ...) when an element hosts several.
 * @property {(selector: string|Element|null|undefined, name?: string) => void} destroy - Destroy the component on an element
 * @property {() => void} destroyAll - Destroy every component made through this object
 * @property {(name: string, ComponentClass: new (selector: any, options?: any) => any) => void} register
 *   Register a custom component class for create()
 * @property {(name: string, selector: string|HTMLElement, options?: Record<string, any>) => import('./component.js').ComponentInstance} create
 *   Create a registered custom component (throws for an unknown name)
 */

/** @type {Elements} */
export const elements = {
    _instances: new Map(),

    card(selector, options = {}) {
        defineTags();
        const el = resolveElement(selector);
        if (!el) return null;
        const instance = reuse(el, 'card', options) || new Card(el, options);
        this._instances.set(el, instance);
        return instance;
    },

    modal(selectorOrOptions, options = {}) {
        defineTags();
        // Factory mode: a plain options object (not a selector, element or collection)
        if (selectorOrOptions && typeof selectorOrOptions === 'object' && !selectorOrOptions.nodeType
            && typeof selectorOrOptions.length !== 'number') {
            return createModal(selectorOrOptions);
        }
        const el = resolveElement(selectorOrOptions);
        if (!el) return null;
        const instance = reuse(el, 'modal', options) || new Modal(el, options);
        this._instances.set(el, instance);
        return instance;
    },

    tabs(selector, options = {}) {
        const instance = new Tabs(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    accordion(selector, options = {}) {
        const instance = new Accordion(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    tooltip(selector, options = {}) {
        defineTags();
        // Every match gets a tooltip; the first is returned, with all() for the rest
        const list = tooltipsFor(resolveAll(selector), options);
        for (const instance of list) this._instances.set(instance.element, instance);
        return firstOfMatches(list);
    },

    themePicker(target, options = {}) {
        const el = resolveElement(target);
        if (!el) return null;
        return reuse(el, 'theme-picker', options) || new ThemePicker(el, options);
    },

    badge(selector, options = {}) {
        defineTags();
        const el = resolveElement(selector);
        if (!el) return null;
        const instance = reuse(el, 'badge', options) || new Badge(el, options);
        this._instances.set(el, instance);
        return instance;
    },

    numberBadge(selector, options = {}) {
        defineTags();
        const el = resolveElement(selector);
        if (!el) return null;
        const instance = reuse(el, 'number-badge', options) || new NumberBadge(el, options);
        this._instances.set(el, instance);
        return instance;
    },

    dropdown(selector, options = {}) {
        const instance = new Dropdown(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    carousel(selector, options = {}) {
        const instance = new Carousel(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    cookieConsent(options = {}) {
        // Singleton pattern - only one cookie consent per page
        if (this._instances.has('cookieConsent')) {
            return this._instances.get('cookieConsent');
        }
        const instance = new CookieConsent(options);
        this._instances.set('cookieConsent', instance);
        return instance;
    },

    backToTop(selector, options = {}) {
        defineTags();
        // A button / link selector is used as the button; anything else adds one to the body
        const instance = new BackToTop(selector, options);
        this._instances.set(instance.element, instance);
        this._instances.set('backToTop', instance);
        return instance;
    },

    button(selector, options = {}) {
        const el = resolveElement(selector);
        if (!el) return null;
        instanceOf(el, 'button')?.destroy();
        const instance = new Button(el, options, (host, config) => new Navbar(host, config));
        this._instances.set(el, instance);
        instance._onDestroy = () => {
            if (this._instances.get(el) === instance) this._instances.delete(el);
        };
        return instance;
    },

    buttonGroup(selector, options = {}) {
        // Support multiple elements
        const selectorElements = typeof selector === 'string'
            ? document.querySelectorAll(selector)
            : [selector];

        const instances = [];

        for (const el of selectorElements) {
            instanceOf(el, 'button-group')?.destroy();
            const instance = new ButtonGroup(el, options);
            this._instances.set(el, instance);
            instance._onDestroy = () => {
                if (this._instances.get(el) === instance) this._instances.delete(el);
            };
            instances.push(instance);
        }

        return firstOfMatches(instances);
    },

    loader(selector, options = {}) {
        defineTags();
        const el = resolveElement(selector);
        if (!el) return null;
        const instance = new Loader(el, options);
        this._instances.set(el, instance);
        return instance;
    },

    // Static loader methods for convenience
    showLoader(selector, options = {}) {
        const el = resolveElement(selector);
        if (!el) return null;
        const existing = instanceOf(el, 'loader');
        if (existing) {
            if (Object.keys(options).length) existing.setOptions(options);
            return existing.show();
        }
        return this.loader(el, {...options, visible: true});
    },

    hideLoader(selector) {
        const el = resolveElement(selector);
        const instance = el && instanceOf(el, 'loader');
        if (instance) instance.hide();
        return instance || undefined;
    },

    fullscreenLoader(text = 'Loading...', options = {}) {
        let container = document.getElementById('dm-loader-fullscreen');
        if (!container) {
            container = document.createElement('div');
            container.id = 'dm-loader-fullscreen';
            container.className = 'dm-loader-fullscreen';
            document.body.appendChild(container);
        }
        const settings = {
            type: options.type || 'spinner',
            size: options.size || 'large',
            color: options.color || 'white',
            text,
            overlay: false,
            centered: false,
            fullscreen: true,
            visible: true
        };
        const existing = instanceOf(container, 'loader');
        if (existing) {
            existing.setOptions(settings);
            return existing.show();
        }
        const instance = new Loader(container, settings);
        this._instances.set(container, instance);
        return instance;
    },

    breadcrumbs(selector, options = {}) {
        const instance = new Breadcrumbs(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    navbar(selector, options = {}) {
        const instance = new Navbar(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    sidebar(selector, options = {}) {
        const instance = new Sidebar(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    footer(selector, options = {}) {
        const instance = new Footer(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    notification(options = {}) {
        return new DesktopNotification(options);
    },

    // Convenience method for quick notifications: notify(title, options) or notify({title, ...})
    notify(title, options = {}) {
        if (title && typeof title === 'object') return DesktopNotification.notify(title.title, {...title, ...options});
        return DesktopNotification.notify(title, options);
    },

    timer(selector, options = {}) {
        const instance = new Timer(selector, options);
        // Only track in instances if attached to element
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    alarm(options = {}) {
        // Singleton - always returns same instance
        return new Alarm(options);
    },

    autocomplete(selector, options = {}) {
        const instance = new Autocomplete(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    pillbox(selector, options = {}) {
        const instance = new Pillbox(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    /**
     * Create a chooser - visual option-picker (card or chip variants,
     * single or multi-select). All DOM is built via createElement +
     * appendChild; user-supplied strings flow through textContent /
     * setAttribute, never inner-HTML assignment.
     *
     * Visual options (accent, accentStyle, glow, shadow) accept either a
     * semantic colour name - 'primary' | 'success' | 'info' | 'warning' |
     * 'danger' - which maps to an existing Domma CSS variable and stays
     * theme-aware, or any literal CSS colour string (e.g. '#ec4899',
     * 'rgb(99,102,241)') which is applied as an inline CSS custom property
     * on the chooser root.
     *
     * @param {string|HTMLElement} selector  host element selector or node
     * @param {Object}    [options]
     * @param {'card'|'chip'}    [options.variant='card']        visual style
     * @param {boolean}          [options.multiple=false]        multi-select toggle
     * @param {'comfortable'|'compact'} [options.density='comfortable']  density
     * @param {number}           [options.columns=3]             grid columns (card variant)
     * @param {string}           [options.label]                 label rendered above
     * @param {boolean}          [options.required=false]        required indicator
     * @param {string}           [options.name]                  hidden-input name for native form submission
     * @param {string|string[]}  [options.value]                 initial selection
     * @param {string}           [options.accent='primary']      selected/recommended highlight colour (semantic name or CSS colour)
     * @param {'border'|'solid'|'glow'|'overlay'|'underline'} [options.accentStyle='border']  visual treatment of the selected state
     * @param {boolean}          [options.glow=false]            soft outer glow on the selected option
     * @param {string|null}      [options.glowColour=null]       glow colour override (semantic name or CSS colour); defaults to accent when null
     * @param {'none'|'sm'|'md'|'lg'|'xl'} [options.shadow='none']  shadow weight applied to every option
     * @param {string|null}      [options.shadowColour=null]     optional shadow tint (any CSS colour string)
     * @param {Array<Object>}     options.options                option definitions
     * @param {Function}         [options.onChange]              called with the new value
     * @returns {{getValue:Function,setValue:Function,disable:Function,enable:Function,destroy:Function,_root:HTMLElement}|null}
     */
    /**
     * A themed calendar attached to an input.
     *
     * `<input type="date">` is a different control in every engine, cannot be
     * themed, and writes a string a model then refuses. This is one control
     * everywhere, drawn from `--dm-*` tokens, writing ISO `YYYY-MM-DD` into
     * the input and firing the same events typing would.
     *
     * @param   {string|HTMLElement} selector - the input to attach to
     * @param   {object} [options]
     * @returns {DatePicker}
     */
    datePicker(selector, options = {}) {
        const instance = new DatePicker(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    timePicker(selector, options = {}) {
        return new TimePicker(selector, options);
    },

    chooser(selector, options = {}) {
        const host = typeof selector === 'string'
            ? document.querySelector(selector)
            : selector;
        if (!host) {
            console.warn('[Domma.elements.chooser] host not found:', selector);
            // An inert chooser, so a missing host does not become a TypeError further on
            // (it used to return null).
            const none = options.multiple ? [] : null;
            return {
                _root: null,
                element: null,
                getValue() { return none; },
                setValue() {},
                disable() {},
                enable() {},
                destroy() {}
            };
        }

        const cfg = {
            variant: 'card',
            multiple: false,
            density: 'comfortable',
            columns: 3,
            // Visual options - all theme-aware. Semantic colour names map
            // to existing Domma CSS vars; arbitrary hex/rgb values become
            // inline CSS variables so the picker still retints when the
            // wider theme changes.
            glow: false,
            glowColour: null,                  // 'primary' | 'success' | … | '#hex' | null
            shadow: 'none',                    // 'none' | 'sm' | 'md' | 'lg' | 'xl'
            shadowColour: null,                // optional tint, hex/rgb
            accent: 'primary',                 // semantic name OR '#hex' for the selected highlight
            accentStyle: 'border',             // 'border' | 'solid' | 'glow' | 'overlay' | 'underline'
            options: [],
            ...options
        };

        let value = cfg.value !== undefined
            ? cfg.value
            : (cfg.multiple ? [] : null);

        const root = document.createElement('div');
        root.className = 'domma-chooser';
        root.setAttribute('data-variant', cfg.variant);
        root.setAttribute('data-density', cfg.density);
        root.style.setProperty('--picker-cols', String(cfg.columns));
        // Narrow-viewport counts, so a 3-across card grid stops squeezing its
        // options into slivers on a phone. Derived rather than hard-coded so a
        // chooser configured with 1 or 2 columns is never widened.
        root.style.setProperty('--picker-cols-md', String(Math.min(cfg.columns, 2)));
        root.style.setProperty('--picker-cols-sm', '1');

        // Visual option attributes / inline CSS variables
        const SEMANTIC = { primary: 1, success: 1, info: 1, warning: 1, danger: 1 };
        const isSemantic = (v) => typeof v === 'string' && SEMANTIC[v];
        if (cfg.glow) root.setAttribute('data-glow', 'true');
        if (cfg.glowColour) {
            if (isSemantic(cfg.glowColour)) root.setAttribute('data-glow-colour', cfg.glowColour);
            else root.style.setProperty('--picker-glow-colour', cfg.glowColour);
        }
        if (cfg.shadow && cfg.shadow !== 'none') root.setAttribute('data-shadow', cfg.shadow);
        if (cfg.shadowColour) root.style.setProperty('--picker-shadow-colour', cfg.shadowColour);
        if (cfg.accent) {
            if (isSemantic(cfg.accent)) root.setAttribute('data-accent', cfg.accent);
            else root.style.setProperty('--picker-accent', cfg.accent);
        }
        if (cfg.accentStyle && cfg.accentStyle !== 'border') {
            root.setAttribute('data-accent-style', cfg.accentStyle);
        }

        if (cfg.label) {
            const labelEl = document.createElement('label');
            labelEl.className = 'picker-label';
            labelEl.textContent = cfg.label;
            if (cfg.required) {
                const req = document.createElement('span');
                req.className = 'picker-required';
                req.textContent = '*';
                labelEl.appendChild(req);
            }
            root.appendChild(labelEl);
        }

        const list = document.createElement('div');
        list.className = 'picker-options';
        list.setAttribute('role', cfg.multiple ? 'group' : 'radiogroup');
        root.appendChild(list);

        const isSelected = (optValue) => {
            const v = String(optValue);
            if (cfg.multiple) return Array.isArray(value) && value.map(String).includes(v);
            return value !== null && value !== undefined && String(value) === v;
        };

        const buildOption = (opt, idx) => {
            const el = document.createElement('div');
            el.className = 'picker-option';
            el.setAttribute('role', cfg.multiple ? 'checkbox' : 'radio');
            el.setAttribute('tabindex', cfg.multiple ? '0' : (idx === 0 ? '0' : '-1'));
            el.setAttribute('data-value', String(opt.value));
            el.setAttribute('aria-checked', isSelected(opt.value) ? 'true' : 'false');
            if (isSelected(opt.value)) el.classList.add('is-selected');
            if (opt.disabled) {
                el.classList.add('is-disabled');
                el.setAttribute('aria-disabled', 'true');
            }
            if (opt.recommended) el.classList.add('is-recommended');

            if (opt.icon) {
                const iconWrap = document.createElement('span');
                iconWrap.className = 'picker-option-icon';
                iconWrap.setAttribute('data-icon', opt.icon);
                el.appendChild(iconWrap);
            }

            const labelEl = document.createElement('span');
            labelEl.className = 'picker-option-label';
            labelEl.textContent = opt.label;
            el.appendChild(labelEl);

            if (opt.description && cfg.density !== 'compact' && cfg.variant === 'card') {
                const desc = document.createElement('span');
                desc.className = 'picker-option-desc';
                desc.textContent = opt.description;
                el.appendChild(desc);
            }

            if (cfg.variant === 'card') {
                const tick = document.createElement('span');
                tick.className = 'picker-option-tick';
                tick.setAttribute('aria-hidden', 'true');
                const tickIcon = document.createElement('span');
                tickIcon.setAttribute('data-icon', 'check');
                tickIcon.setAttribute('data-icon-size', '12');
                tick.appendChild(tickIcon);
                el.appendChild(tick);
            }

            if (opt.badge && opt.badge.text) {
                const badgeWrap = document.createElement('span');
                badgeWrap.className = 'picker-option-badge';
                const badge = document.createElement('span');
                badge.className = 'badge badge-' + (opt.badge.type || 'primary');
                badge.textContent = opt.badge.text;
                badgeWrap.appendChild(badge);
                el.appendChild(badgeWrap);
            }

            if (opt.tooltip) el.setAttribute('data-tooltip', opt.tooltip);

            if (cfg.name) {
                const nativeInput = document.createElement('input');
                nativeInput.className = 'picker-native-input';
                nativeInput.type = cfg.multiple ? 'checkbox' : 'radio';
                nativeInput.name = cfg.multiple ? cfg.name + '[]' : cfg.name;
                nativeInput.value = String(opt.value);
                nativeInput.checked = isSelected(opt.value);
                nativeInput.disabled = !!opt.disabled;
                nativeInput.tabIndex = -1;
                el.appendChild(nativeInput);
            }

            return el;
        };

        const rerender = () => {
            list.replaceChildren();
            cfg.options.forEach((opt, idx) => list.appendChild(buildOption(opt, idx)));
            if (typeof Domma !== 'undefined' && Domma.icons && typeof Domma.icons.scan === 'function') {
                Domma.icons.scan(list);
            }
        };

        const setValueInternal = (next, shouldNotify = true) => {
            value = next;
            rerender();
            if (shouldNotify && typeof cfg.onChange === 'function') cfg.onChange(value);
        };

        list.addEventListener('click', (e) => {
            const optEl = e.target.closest('.picker-option');
            if (!optEl || optEl.classList.contains('is-disabled')) return;
            const optValue = optEl.getAttribute('data-value');
            if (cfg.multiple) {
                const arr = Array.isArray(value) ? value.slice() : [];
                const i = arr.indexOf(optValue);
                if (i >= 0) arr.splice(i, 1);
                else arr.push(optValue);
                setValueInternal(arr);
            } else {
                setValueInternal(optValue);
            }
        });

        list.addEventListener('keydown', (e) => {
            const optEl = e.target.closest('.picker-option');
            if (!optEl) return;
            const all = Array.from(list.querySelectorAll('.picker-option'));
            const enabled = all.filter((o) => !o.classList.contains('is-disabled'));
            const idx = enabled.indexOf(optEl);

            if (cfg.multiple) {
                if (e.key === ' ' || e.key === 'Spacebar') {
                    e.preventDefault();
                    if (optEl.classList.contains('is-disabled')) return;
                    const optValue = optEl.getAttribute('data-value');
                    const arr = Array.isArray(value) ? value.slice() : [];
                    const i = arr.indexOf(optValue);
                    if (i >= 0) arr.splice(i, 1);
                    else arr.push(optValue);
                    setValueInternal(arr);
                }
                return;
            }

            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (optEl.classList.contains('is-disabled')) return;
                setValueInternal(optEl.getAttribute('data-value'));
                return;
            }

            let nextIdx = null;
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextIdx = idx + 1;
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') nextIdx = idx - 1;
            else return;

            e.preventDefault();
            if (nextIdx < 0) nextIdx = enabled.length - 1;
            if (nextIdx >= enabled.length) nextIdx = 0;
            const target = enabled[nextIdx];
            if (target) {
                const targetValue = target.getAttribute('data-value');
                setValueInternal(targetValue);
                const refreshed = list.querySelector(
                    '.picker-option[data-value="' + targetValue.replace(/"/g, '\\"') + '"]'
                );
                if (refreshed && typeof refreshed.focus === 'function') refreshed.focus();
            }
        });

        host.appendChild(root);
        rerender();

        const api = {
            _root: root,
            /** The chooser's root (`.domma-chooser`), the same node as `_root`. */
            get element() { return root; },
            getValue() { return value; },
            setValue(v) { setValueInternal(v, false); },
            disable() {
                root.querySelectorAll('.picker-option').forEach((el) => el.classList.add('is-disabled'));
            },
            enable() {
                root.querySelectorAll('.picker-option').forEach((el) => el.classList.remove('is-disabled'));
            },
            destroy() {
                root.remove();
                unregister(host, api);
                unregister(root, api);
            }
        };
        // So E.get(host) / E.get(host, 'chooser') finds it, like any component.
        Object.defineProperty(api, 'componentName', {value: 'chooser'});
        register(host, api);
        register(root, api);
        return api;
    },

    /**
     * Right-click menu bound to a container and delegated to its children.
     * Nested menus shadow their parent for the region they cover rather than
     * overriding it; by default the parent's items are appended beneath.
     */
    contextMenu(selector, options = {}) {
        const instance = new ContextMenu(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    /**
     * Drag-to-reorder for a container's children - live (siblings slide aside)
     * or indicator mode with an optional "into" zone for trees. `persist`
     * remembers the order.
     */
    sortable(selector, options = {}) {
        const instance = new Sortable(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    /**
     * Shimmering placeholders shaped like the content on its way (text, card,
     * list, table or custom). Marks the container aria-busy and returns
     * {remove(), replace(content)}; remove() restores the original children.
     * E.skeleton.while(target, promise, opts) shows one until a promise settles.
     */
    skeleton(target, options = {}) {
        return skeletonFactory(target, options);
    },

    /**
     * A person's picture, initials or an icon, sized, shaped, with an optional
     * status dot and ring. Initials and a stable tint come from the name; a
     * picture that fails to load falls back to them. Returns
     * {element, update(opts), destroy()}; E.avatar.scan() reads data-avatar.
     */
    avatar(target, options = {}) {
        return avatarFactory(target, options);
    },

    /**
     * A stack of overlapping avatars as a list, with a "+N" bubble for the rest
     * that opens a popover naming them (or calls onMore). Returns
     * {element, update(opts), setPeople(people), destroy()}.
     */
    avatarGroup(target, options = {}) {
        return avatarGroupFactory(target, options);
    },

    /**
     * Join an icon or short text to the start and/or end of an existing input
     * (Bootstrap-style input group) - the same markup Forma writes for
     * formConfig.prefix / formConfig.suffix.
     */
    inputGroup(selector, options = {}) {
        const instance = new InputGroup(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    /**
     * Floating panel anchored to a trigger - rich content, a title, an
     * optional close button; opened by click, hover, focus or code.
     * Portalled to document.body; flips and shifts to stay in the viewport.
     */
    popover(trigger, options = {}) {
        const instance = new Popover(trigger, options);
        if (instance.element) {
            const el = instance.element;
            this._instances.set(el, instance);
            // So E.get() never hands back a destroyed popover.
            instance._onDestroy = () => {
                if (this._instances.get(el) === instance) this._instances.delete(el);
            };
        }
        return instance;
    },

    treeView(selector, options = {}) {
        const instance = new TreeView(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    slideover(selectorOrOptions, options = {}) {
        // Support factory mode: first arg is plain object (for Slideover.create)
        if (typeof selectorOrOptions === 'object' &&
          !selectorOrOptions.nodeType &&
          typeof selectorOrOptions !== 'string') {

            // Check if it contains schema - if so, it's a schema-driven slideover
            if (selectorOrOptions.schema) {
                return Slideover.create(selectorOrOptions);
            }

            return Slideover.create(selectorOrOptions);
        }

        // Traditional selector mode
        const instance = new Slideover(selectorOrOptions, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    progression(selector, options = {}) {
        const instance = new Progression(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    listGroup(selector, options = {}) {
        // Support multiple elements
        const selectorElements = typeof selector === 'string'
            ? document.querySelectorAll(selector)
            : [selector];

        const instances = [];

        for (const el of selectorElements) {
            const instance = new ListGroup(el, options);
            if (instance.element) {
                this._instances.set(el, instance);
            }
            instances.push(instance);
        }

        return firstOfMatches(instances);
    },

    // E.toast(message, options) plus .show/.success/.error/.warning/.info/.closeAll
    toast: toastApi,

    dialog: Dialog,

    // Convenience shortcuts for dialog methods
    alert: Dialog.alert.bind(Dialog),
    confirm: Dialog.confirm.bind(Dialog),
    prompt: Dialog.prompt.bind(Dialog),

    // Modal factory methods: a new modal in the shared dialog container
    createModal: (options = {}) => { defineTags(); return createModal(options); },
    showModal: (options = {}) => { defineTags(); return showModal(options); },

    // Note: themeRoller() and pageRoller() are in domma-tools.min.js
    // Load that bundle to enable: Domma.elements.themeRoller(), Domma.elements.pageRoller()

    signature(selector, options = {}) {
        const instance = new Signature(selector, options);
        if (instance.element) {
            this._instances.set(instance.element, instance);
        }
        return instance;
    },

    /**
     * Keep Tab and focus inside one or more containers while active.
     * @param {string|Element|Element[]} containers
     * @param {Object} [options]
     * @returns {FocusTrap|null} null when nothing matched
     */
    focusTrap(containers, options = {}) {
        const instance = new FocusTrap(containers, options);
        return instance.element ? instance : null;
    },

    /**
     * A Cmd/Ctrl+K command palette. Builds its own overlay at the end of <body>.
     * @param {Object} [options]
     * @returns {CommandPalette}
     */
    commandPalette(options = {}) {
        // Found by E.get through the component registry, which forgets it on destroy().
        return new CommandPalette(options);
    },

    /**
     * Resizable panes: the container's element children become panes with draggable,
     * keyboard-operable gutters between them.
     * @param {string|Element} selector - the container
     * @param {Object} [options] - see src/components/split-pane.js
     * @returns {SplitPane|null} null when nothing matches
     */
    splitPane(selector, options = {}) {
        const el = resolveElement(selector);
        if (!el) return null;
        const instance = splitPaneFor(el, options);
        this._instances.set(el, instance);
        // So E.get() never hands back a destroyed instance.
        instance._onDestroy = () => {
            if (this._instances.get(el) === instance) this._instances.delete(el);
        };
        return instance;
    },

    /**
     * A scrolling list that renders only the rows in view, with optional infinite loading.
     * @param {string|Element} selector - the scroll container (give it a height in CSS)
     * @param {Object} [options] - see src/components/virtual-list.js
     * @returns {VirtualList|null} null when nothing matches
     */
    virtualList(selector, options = {}) {
        const el = resolveElement(selector);
        if (!el) return null;
        const instance = virtualListFor(el, options);
        this._instances.set(el, instance);
        // So E.get() never hands back a destroyed instance.
        instance._onDestroy = () => {
            if (this._instances.get(el) === instance) this._instances.delete(el);
        };
        return instance;
    },

    /**
     * A file drop / browse area on an element, backed by a real <input type="file">.
     * @param {string|Element} target - the area (wrapping or next to a file input), or the input
     * @param {Object} [options]
     * @returns {Dropzone|null} null when the target matches nothing
     */
    dropzone(target, options = {}) {
        const el = resolveElement(target);
        if (!el) return null;
        const instance = dropzoneFor(el, options);
        this._instances.set(el, instance);
        // So E.get() never hands back a destroyed instance.
        instance._onDestroy = () => {
            if (this._instances.get(el) === instance) this._instances.delete(el);
        };
        return instance;
    },

    /**
     * A one- or two-thumb slider over real <input type="range"> elements.
     * @param {string|Element} target - an <input type="range"> or a container
     * @param {Object} [options]
     * @returns {RangeSlider|null} null when the target matches nothing
     */
    rangeSlider(target, options = {}) {
        const el = resolveElement(target);
        if (!el) return null;
        const instance = rangeSliderFor(el, options);
        this._instances.set(el, instance);
        // So E.get() never hands back a destroyed instance.
        instance._onDestroy = () => {
            if (this._instances.get(el) === instance) this._instances.delete(el);
        };
        return instance;
    },

    /** Alias of rangeSlider(). */
    slider(target, options = {}) {
        return this.rangeSlider(target, options);
    },

    /**
     * The component on an element - including ones made by a factory (`E.slideover({...})`)
     * or another component, which never pass through this object.
     * @param {string|Element} selector
     * @param {string} [name] - componentName ('slideover', 'popover', ...) when an element hosts several
     * @returns {Object|undefined}
     */
    get(selector, name) {
        const el = typeof selector === 'string'
            ? document.querySelector(selector)
            : selector;
        if (!el) return undefined;
        const made = this._instances.get(el);
        if (made && (!name || made.constructor?.componentName === name)) return made;
        return instanceOf(el, name) || (name ? undefined : made);
    },

    destroy(selector, name) {
        const el = typeof selector === 'string'
            ? document.querySelector(selector)
            : selector;
        const instance = this.get(el, name);
        if (instance) {
            instance.destroy();
            if (this._instances.get(el) === instance) this._instances.delete(el);
        }
    },

    destroyAll() {
        for (const instance of this._instances.values()) {
            instance.destroy();
        }
        this._instances.clear();
    },

    // Component registry for custom components
    _registry: new Map(),

    register(name, ComponentClass) {
        this._registry.set(name, ComponentClass);
    },

    create(name, selector, options = {}) {
        const ComponentClass = this._registry.get(name);
        if (ComponentClass) {
            return new ComponentClass(selector, options);
        }
        throw new Error(`Unknown component: ${name}`);
    }
};

// Statics hang off the factory so callers reach them the same way they reach
// every other context-menu concern: E.contextMenu.closeAll().
elements.contextMenu.closeAll = ContextMenu.closeAll;
elements.contextMenu.active = ContextMenu.active;
elements.contextMenu.registry = ContextMenu.registry;

// Skeleton helpers: E.skeleton.while(target, promise, opts), .get, .remove, .scan, .markup
elements.skeleton.while = skeletonFactory.while;
elements.skeleton.get = skeletonFactory.get;
elements.skeleton.remove = skeletonFactory.remove;
elements.skeleton.scan = skeletonFactory.scan;
elements.skeleton.markup = skeletonFactory.markup;

// Avatar helpers: E.avatar.scan(root) (data-avatar), .get, .initials(name), .tone(name)
elements.avatar.scan = avatarFactory.scan;
elements.avatar.get = avatarFactory.get;
elements.avatar.initials = avatarFactory.initials;
elements.avatar.tone = avatarFactory.tone;
elements.avatarGroup.get = avatarGroupFactory.get;

// Popover statics: E.popover.scan(root) turns [data-popover] markup into
// popovers (registered like any other instance), E.popover.closeAll(group).
elements.popover.scan = (root) => Popover.scan(root, (el, opts) => elements.popover(el, opts));
elements.popover.closeAll = Popover.closeAll;
elements.popover.getInstance = Popover.getInstance;
elements.popover.open = Popover.openPopovers;

// Focus trap helpers: E.focusTrap.tabbables(containers) lists what Tab would reach.
elements.focusTrap.tabbables = tabbablesIn;
elements.focusTrap.top = () => FocusTrap.top();

// Command palette helpers: the shortcut labels and the matcher it uses.
elements.commandPalette.formatShortcut = formatShortcut;
elements.commandPalette.fuzzyMatch = fuzzyMatch;
elements.commandPalette.claims = claimsHotkey;

// Every match, as an array: E.buttonGroup.all('.btn-group', opts). The plain factory
// returns the first instance (with .all() on it).
elements.buttonGroup.all = (selector, options = {}) => {
    const result = elements.buttonGroup(selector, options);
    return result ? result.all() : [];
};
elements.tooltip.all = (selector, options = {}) => {
    const result = elements.tooltip(selector, options);
    return result ? result.all() : [];
};
elements.listGroup.all = (selector, options = {}) => {
    const result = elements.listGroup(selector, options);
    return result ? result.all() : [];
};

// Native resizing supersedes the legacy CMS factory wrapper.
elements.slideover.resizable = true;
elements.slideover.__dmResizable = true;

// Export component classes for direct access to static methods
export {DesktopNotification, TreeView, ContextMenu, Sortable, InputGroup};
export {Popover};
export {FocusTrap, CommandPalette};
export {SplitPane, VirtualList};
export {Dropzone, RangeSlider};
