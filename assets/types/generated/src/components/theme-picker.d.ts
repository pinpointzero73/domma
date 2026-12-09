export class ThemePicker extends Component {
    static defaults: {
        themes: null;
        themeManager: null;
        label: string;
        title: string;
        description: string;
        storageKey: null;
        system: null;
    };
    /**
     * @param {import('./shared.js').ComponentTarget} target Host whose children are restored on destroy
     * @param {ThemePickerOptions} [options]
     */
    constructor(target: import("./shared.js").ComponentTarget, options?: ThemePickerOptions);
    _original: ChildNode[] | undefined;
    _mount(): void;
    /** @type {import('../theme.js').Theme} */
    engine: import("../theme.js").ThemeEngine | undefined;
    /** @type {ThemePickerTheme[]} */
    themes: ThemePickerTheme[] | undefined;
    _system: any;
    _preference: any;
    _media: MediaQueryList | undefined;
    _mode: string | undefined;
    trigger: HTMLButtonElement | undefined;
    dialog: HTMLDialogElement | undefined;
    _modes: HTMLButtonElement[] | undefined;
    _systemButton: HTMLButtonElement | null | undefined;
    grid: HTMLDivElement | undefined;
    _cards: HTMLButtonElement[] | undefined;
    status: HTMLSpanElement | undefined;
    _saveNote: HTMLSpanElement | undefined;
    _trap: FocusTrap | undefined;
    _unsubscribe: (() => void) | undefined;
    _update(): void;
    /** Apply an allowed theme. @param {string} id @returns {this} */
    select(id: string): this;
    _applySystem(): void;
    _position(): void;
    /** Open the picker. @returns {this} */
    open(): this;
    /** Close the picker. @returns {this} */
    close(): this;
    _didClose(): void;
    /** @returns {boolean} Whether the dialog is open. */
    isOpen(): boolean;
    /** @returns {this} */
    toggle(): this;
    /** @returns {this} */
    show(): this;
    /** @returns {this} */
    hide(): this;
    /** @returns {boolean} */
    isVisible(): boolean;
    _unmount(): void;
    _applyOptions(): void;
}
export default ThemePicker;
export type ThemePickerTheme = {
    /**
     * Registered theme name
     */
    id: string;
    /**
     * Human-readable name
     */
    label?: string | undefined;
    /**
     * Primary swatch colour (defaults to the theme's CSS tokens)
     */
    from?: string | undefined;
    /**
     * Secondary swatch colour
     */
    to?: string | undefined;
};
export type ThemePickerOptions = {
    /**
     * Allowed themes; defaults to the engine's list
     */
    themes?: (string | ThemePickerTheme)[] | undefined;
    /**
     * Defaults to Domma.theme
     */
    themeManager?: import("../theme.js").ThemeEngine | undefined;
    /**
     * Trigger label
     */
    label?: string | undefined;
    /**
     * Dialog title
     */
    title?: string | undefined;
    /**
     * Introduction
     */
    description?: string | undefined;
    /**
     * Optional allowed pair for Follow system
     */
    system?: {
        lightTheme: string;
        darkTheme: string;
    } | null | undefined;
    /**
     * Optional Domma Storage key when the engine has persistence disabled
     */
    storageKey?: string | null | undefined;
    /**
     * Chosen preference, including System
     */
    onSelect?: ((arg0: string, arg1: ThemePicker) => void) | undefined;
    /**
     * Applied theme and instance
     */
    onChange?: ((arg0: string, arg1: ThemePicker) => void) | undefined;
    /**
     * Return false to cancel a choice
     */
    onBeforeSelect?: ((arg0: string, arg1: ThemePicker) => (boolean | void)) | undefined;
    /**
     * Return false to cancel opening
     */
    onBeforeOpen?: ((arg0: ThemePicker) => (boolean | void)) | undefined;
    /**
     * After opening
     */
    onOpen?: ((arg0: ThemePicker) => void) | undefined;
    /**
     * Return false to cancel closing
     */
    onBeforeClose?: ((arg0: ThemePicker) => (boolean | void)) | undefined;
    /**
     * After closing
     */
    onClose?: ((arg0: ThemePicker) => void) | undefined;
};
export type ThemePickerInstance = ThemePicker;
import Component from '../component.js';
import FocusTrap from './focus-trap.js';
