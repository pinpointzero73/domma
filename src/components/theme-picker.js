/** Palette previews, light/dark pairing and an accessible appearance dialog. */
import Component from '../component.js';
import FocusTrap from './focus-trap.js';
import theme from '../theme.js';
import {storage} from '../storage.js';
import {resolveElement, scanIcons, uniqueId} from './shared.js';

/**
 * @typedef {object} ThemePickerTheme
 * @property {string} id Registered theme name
 * @property {string} [label] Human-readable name
 * @property {string} [from] Primary swatch colour (defaults to the theme's CSS tokens)
 * @property {string} [to] Secondary swatch colour
 */
/**
 * @typedef {object} ThemePickerOptions
 * @property {(string|ThemePickerTheme)[]} [themes] Allowed themes; defaults to the engine's list
 * @property {import('../theme.js').Theme} [themeManager] Defaults to Domma.theme
 * @property {string} [label='Theme'] Trigger label
 * @property {string} [title='Choose your look'] Dialog title
 * @property {string} [description='A fresh palette for every page. Pick one to try it.'] Introduction
 * @property {{lightTheme: string, darkTheme: string}|null} [system=null] Optional allowed pair for Follow system
 * @property {string|null} [storageKey=null] Optional Domma Storage key when the engine has persistence disabled
 * @property {function(string, ThemePicker): void} [onSelect] Chosen preference, including System
 * @property {function(string, ThemePicker): void} [onChange] Applied theme and instance
 * @property {function(string, ThemePicker): (boolean|void)} [onBeforeSelect] Return false to cancel a choice
 * @property {function(ThemePicker): (boolean|void)} [onBeforeOpen] Return false to cancel opening
 * @property {function(ThemePicker): void} [onOpen] After opening
 * @property {function(ThemePicker): (boolean|void)} [onBeforeClose] Return false to cancel closing
 * @property {function(ThemePicker): void} [onClose] After closing
 */
/** @typedef {ThemePicker} ThemePickerInstance */

const enginePickers = new WeakMap();
const modeOf = id => /-light$/.test(id) ? 'light' : /-dark$/.test(id) ? 'dark' : 'all';
const labelOf = id => id.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
/**
 * @template {keyof HTMLElementTagNameMap} T
 * @param {T} tag
 * @param {string} [cls]
 * @param {string} [text]
 * @returns {HTMLElementTagNameMap[T]}
 */
function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
}
function icon(name) {
    const el = node('span');
    el.dataset.icon = name;
    el.setAttribute('aria-hidden', 'true');
    return el;
}
function button(cls, text) {
    const el = node('button', cls, text);
    el.type = 'button';
    return el;
}

export class ThemePicker extends Component {
    static componentName = 'theme-picker';
    static defaults = {themes: null, themeManager: null, label: 'Theme', title: 'Choose your look',
        description: 'A fresh palette for every page. Pick one to try it.', storageKey: null, system: null};

    /**
     * @param {import('./shared.js').ComponentTarget} target Host whose children are restored on destroy
     * @param {ThemePickerOptions} [options]
     */
    constructor(target, options = {}) {
        super(resolveElement(target), options);
        if (!this.element) return;
        this._original = [...this.element.childNodes];
        this._mount();
    }

    _mount() {
        /** @type {import('../theme.js').Theme} */
        this.engine = this.options.themeManager || theme;
        if (!enginePickers.has(this.engine)) enginePickers.set(this.engine, new Set());
        enginePickers.get(this.engine).add(this);
        const allowed = this.engine.listThemes();
        const seen = new Set();
        /** @type {ThemePickerTheme[]} */
        this.themes = (this.options.themes || allowed).map(t => typeof t === 'string' ? {id: t} : t)
            .filter(t => t && allowed.includes(t.id) && !seen.has(t.id) && seen.add(t.id))
            .map(t => ({...t, label: t.label || labelOf(t.id)}));
        this._system = this.options.system;
        if (this._system && ![this._system.lightTheme, this._system.darkTheme].every(id => this.themes.some(t => t.id === id))) this._system = null;
        this._preference = this.engine.get();
        this._media = window.matchMedia?.('(prefers-color-scheme: dark)');
        if (this._media && this._system) this._addEventListener(this._media, 'change', () => {
            if (this._preference === 'system') this._applySystem();
        });
        this._mode = modeOf(this.engine.get());
        this.trigger = button('dm-appearance-trigger', this.options.label);
        this.trigger.prepend(icon('palette'));
        this.trigger.setAttribute('aria-haspopup', 'dialog');
        this.trigger.setAttribute('aria-expanded', 'false');
        this.trigger.disabled = !this.themes.length;
        this.dialog = node('dialog', 'dm-appearance-panel');
        this.dialog.id = uniqueId('dm-appearance');
        this.trigger.setAttribute('aria-controls', this.dialog.id);
        const header = node('header', 'dm-appearance-header');
        const heading = node('div');
        heading.append(node('p', 'dm-appearance-eyebrow', 'A little more you'));
        const title = node('h2', '', this.options.title);
        title.id = this.dialog.id + '-title';
        heading.append(title);
        this.dialog.setAttribute('aria-labelledby', title.id);
        const close = button('dm-appearance-close');
        close.setAttribute('aria-label', 'Close theme picker');
        close.append(icon('x'));
        header.append(heading, close);
        const intro = node('p', 'dm-appearance-intro', this.options.description);
        intro.id = this.dialog.id + '-description';
        this.dialog.setAttribute('aria-describedby', intro.id);
        const modes = node('div', 'dm-appearance-modes');
        modes.setAttribute('role', 'group');
        modes.setAttribute('aria-label', 'Theme appearance');
        this._modes = ['light', 'dark', 'all'].map(mode => {
            const el = button('', labelOf(mode));
            el.dataset.mode = mode;
            if (mode !== 'all') el.prepend(icon(mode === 'light' ? 'sun' : 'moon'));
            this._addEventListener(el, 'click', () => {
                this._mode = mode;
                const paired = this.engine.get().replace(/-(light|dark)$/, '-' + mode);
                if (mode !== 'all' && this.themes.some(t => t.id === paired)) this.select(paired);
                this._update();
                this.grid.scrollTop = 0;
            });
            modes.append(el);
            return el;
        });
        if (this._system) {
            this._systemButton = button('', 'System');
            this._systemButton.setAttribute('aria-label', 'Follow system appearance');
            this._addEventListener(this._systemButton, 'click', () => { this.select('system'); this._mode = 'all'; this._update(); });
            modes.append(this._systemButton);
        } else this._systemButton = null;
        this.grid = node('div', 'dm-appearance-grid');
        this.grid.setAttribute('role', 'group');
        this.grid.setAttribute('aria-label', 'Colour palettes');
        this._cards = this.themes.map(t => {
            const el = button('dm-appearance-card');
            el.dataset.theme = t.id;
            el.dataset.tone = modeOf(t.id) === 'light' ? 'light' : 'dark';
            el.setAttribute('aria-label', t.label);
            const preview = node('span', 'dm-appearance-preview dm-theme-' + t.id);
            preview.setAttribute('aria-hidden', 'true');
            if (t.from) preview.style.setProperty('--dm-swatch-from', t.from);
            if (t.to || t.from) preview.style.setProperty('--dm-swatch-to', t.to || t.from);
            const content = node('span', 'dm-appearance-preview-content');
            content.append(node('i'), node('i'), node('i'));
            const check = node('span', 'dm-appearance-check');
            check.append(icon('check'));
            preview.append(node('span', 'dm-appearance-preview-nav'), content, check);
            el.append(preview, node('span', 'dm-appearance-name', t.label));
            this._addEventListener(el, 'click', () => this.select(t.id));
            this.grid.append(el);
            return el;
        });
        const footer = node('footer', 'dm-appearance-footer');
        this.status = node('span', 'dm-appearance-current');
        this.status.setAttribute('role', 'status');
        this.status.setAttribute('aria-live', 'polite');
        this._saveNote = node('span');
        footer.append(this.status, this._saveNote);
        this.dialog.append(header, intro, modes, this.grid, footer);
        this.element.replaceChildren(this.trigger);
        document.body.append(this.dialog);
        this._trap = new FocusTrap(this.dialog, {register: false, initialFocus: false, returnFocus: false, escapeDeactivates: false, allowOutsideClick: true});
        this._addEventListener(this.trigger, 'click', () => this.toggle());
        this._addEventListener(close, 'click', () => this.close());
        this._addEventListener(this.dialog, 'cancel', e => { e.preventDefault(); this.close(); });
        this._addEventListener(this.dialog, 'close', () => this._didClose());
        this._addEventListener(this.dialog, 'click', e => {
            const r = this.dialog.getBoundingClientRect();
            if (e.target === this.dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) this.close();
        });
        this._addEventListener(window, 'resize', () => this._position());
        this._unsubscribe = this.engine.onChange((old, id) => {
            const expected = this._system && (this._media?.matches ? this._system.darkTheme : this._system.lightTheme);
            if (this._preference !== 'system' || id !== expected) this._preference = id;
            this._update();
            this._fire('change', id, this);
        });
        const saved = this.options.storageKey && storage.get(this.options.storageKey);
        if (saved === 'system' && this._system) {
            this._preference = 'system';
            this._applySystem();
        } else if (this.themes.some(t => t.id === saved)) {
            this._preference = saved;
            this.engine.set(saved);
        }
        this._update();
        scanIcons(this.element);
        scanIcons(this.dialog);
    }

    _update() {
        const id = this.engine.get();
        const selected = this.themes.find(t => t.id === id);
        this.trigger.setAttribute('aria-label', `Choose theme. Current: ${selected?.label || labelOf(id)}`);
        this.status.textContent = `${selected?.label || labelOf(id)} applied`;
        this._systemButton?.setAttribute('aria-pressed', String(this._preference === 'system'));
        this._saveNote.textContent = (this.options.storageKey ? storage.get(this.options.storageKey) !== this._preference : !this.engine.getConfig().persist)
            ? 'Applied to this page' : 'Saved for your next visit';
        this._modes.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.mode === this._mode)));
        this._cards.forEach(el => {
            el.hidden = this._mode !== 'all' && modeOf(el.dataset.theme) !== this._mode;
            el.setAttribute('aria-pressed', String(el.dataset.theme === id));
        });
    }

    /** Apply an allowed theme. @param {string} id @returns {this} */
    select(id) {
        if (!(id === 'system' && this._system) && !this.themes.some(t => t.id === id)) return this;
        if (this._fire('beforeselect', id, this) === false) return this;
        for (const peer of enginePickers.get(this.engine) || []) {
            peer._preference = id === 'system' && !peer._system ? peer.engine.get() : id;
        }
        if (id === 'system') this._applySystem();
        else this.engine.set(id);
        if (this.options.storageKey) storage.set(this.options.storageKey, id);
        for (const peer of enginePickers.get(this.engine) || []) peer._update();
        this._fire('select', id, this);
        return this;
    }

    _applySystem() {
        this.engine.set(this._media?.matches ? this._system.darkTheme : this._system.lightTheme);
    }

    _position() {
        if (!this.isOpen()) return;
        const rect = this.trigger.getBoundingClientRect();
        const small = window.innerWidth <= 600;
        this.dialog.style.top = small ? 'auto' : `${Math.max(12, Math.min(rect.bottom + 12, window.innerHeight - this.dialog.offsetHeight - 12))}px`;
        this.dialog.style.left = small ? '12px' : `${Math.max(12, Math.min(rect.right - this.dialog.offsetWidth, window.innerWidth - this.dialog.offsetWidth - 12))}px`;
    }

    /** Open the picker. @returns {this} */
    open() {
        if (this.isOpen() || !this.themes.length || this._fire('beforeopen', this) === false) return this;
        this._mode = modeOf(this.engine.get());
        this._update();
        this.dialog.showModal();
        this._trap.activate();
        this.trigger.setAttribute('aria-expanded', 'true');
        this._position();
        const selected = this._cards.find(el => !el.hidden && el.getAttribute('aria-pressed') === 'true');
        (selected || this._modes[0]).focus({preventScroll: true});
        if (selected) this.grid.scrollTop = Math.max(0, selected.offsetTop - this.grid.offsetTop - 12);
        this._fire('open', this);
        return this;
    }

    /** Close the picker. @returns {this} */
    close() {
        if (!this.isOpen() || !this._mayClose(this)) return this;
        this.dialog.close();
        this._didClose();
        return this;
    }

    _didClose() {
        if (this.trigger.getAttribute('aria-expanded') !== 'true') return;
        this._trap.deactivate({returnFocus: false});
        this.trigger.setAttribute('aria-expanded', 'false');
        if (this.trigger.isConnected) this.trigger.focus({preventScroll: true});
        this._fire('close', this);
    }

    /** @returns {boolean} Whether the dialog is open. */
    isOpen() { return Boolean(this.dialog?.open); }
    /** @returns {this} */
    toggle() { return this.isOpen() ? this.close() : this.open(); }
    /** @returns {this} */
    show() { return this.open(); }
    /** @returns {this} */
    hide() { return this.close(); }
    /** @returns {boolean} */
    isVisible() { return this.isOpen(); }

    _unmount() {
        this._forcedClose();
        this._unsubscribe?.();
        enginePickers.get(this.engine)?.delete(this);
        this._trap?.destroy();
        for (const {element, event, handler} of this._eventHandlers) element.removeEventListener(event, handler);
        this._eventHandlers = [];
        this.dialog?.remove();
    }
    _applyOptions() { this._unmount(); this._mount(); }
    destroy() {
        this._unmount();
        this.element?.replaceChildren(...this._original);
        super.destroy();
    }
}
export default ThemePicker;
