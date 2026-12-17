export function unavailable(el: any): any;
/** Enhance a native button. Keep the original label nodes and listeners through every state. */
export default class Button extends Component {
    static defaults: {
        loadingText: string;
        successText: string;
        errorText: string;
        feedbackMs: number;
        preventDoubleClick: boolean;
    };
    /** @param {HTMLElement} el @param {ButtonOptions} options @param {Function} navbar */
    constructor(el: HTMLElement, options: ButtonOptions, navbar: Function);
    _restore: () => any;
    _generation: number;
    state: string;
    _added: string[];
    _removed: string[];
    _icon: HTMLSpanElement | undefined;
    _capture: (event: any) => void;
    _activate(event: any): void;
    _locked: boolean | undefined;
    _unlock: number | undefined;
    _split(navbar: any): void;
    _wrap: HTMLDivElement | undefined;
    _nav: any;
    _trigger: Element | null | undefined;
    _observer: MutationObserver | undefined;
    /** @param {string|number|null} value */
    badge(value: string | number | null): this;
    _badge: HTMLSpanElement | null | undefined;
    /** @param {boolean} [pressed] */
    toggle(pressed?: boolean): this;
    _show(state: any, text: any, busy: any, timeout?: number): this;
    _restoreState: (() => any) | undefined;
    _minWidth: string | undefined;
    _progress: string | undefined;
    _content: DocumentFragment | null | undefined;
    _status: HTMLSpanElement | undefined;
    _timer: number | undefined;
    loading(text?: any): this;
    success(text?: any): this;
    error(text?: any): this;
    /** @param {number} percent */
    progress(percent: number): this;
    /** @param {number} seconds @param {string} [label] */
    countdown(seconds: number, label?: string): this;
    _clear(): void;
    reset(): this;
    _destroyed: boolean | undefined;
}
export type ButtonOptions = {
    variant?: "success" | "primary" | "secondary" | "danger" | "warning" | "info" | undefined;
    appearance?: "link" | "solid" | "outline" | "soft" | "ghost" | "raised" | undefined;
    size?: "xs" | "sm" | "md" | "lg" | "xl" | undefined;
    icon?: string | undefined;
    iconPosition?: "start" | "end" | undefined;
    badge?: string | number | undefined;
    toggle?: boolean | undefined;
    pressed?: boolean | undefined;
    /**
     * - Label for the second click. Escape cancels.
     */
    confirm?: string | undefined;
    preventDoubleClick?: boolean | undefined;
    loadingText?: string | undefined;
    successText?: string | undefined;
    errorText?: string | undefined;
    feedbackMs?: number | undefined;
    onChange?: ((pressed: boolean) => void) | undefined;
    action?: ((event: MouseEvent, button: Button) => void | Promise<unknown>) | undefined;
    onError?: ((error: unknown) => void) | undefined;
    menu?: {
        text: string;
        value: string;
        description?: string;
        icon?: string;
    }[] | undefined;
    menuLabel?: string | undefined;
    onSelect?: ((value: string) => void) | undefined;
};
import Component from '../component.js';
