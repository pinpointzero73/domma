/**
 * E.tooltip: an instance per matched element (an existing one is updated, not doubled).
 * @param {Element[]} elements
 * @param {TooltipOptions} [options]
 * @returns {Tooltip[]}
 */
export function tooltipsFor(elements: Element[], options?: TooltipOptions): Tooltip[];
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
    static defaults: {
        content: string;
        position: string;
        trigger: string;
        delay: number;
        hideDelay: number;
        animation: boolean;
        offset: number;
        html: boolean;
        safe: boolean;
        visible: boolean;
        className: string;
        maxWidth: null;
        onShow: null;
        onHide: null;
    };
    /**
     * Option aliases the old wrapper accepted.
     * @param {TooltipOptions} [options]
     * @returns {TooltipOptions}
     */
    static normalise(options?: TooltipOptions): TooltipOptions;
    /**
     * @param {string|Element} element
     * @param {TooltipOptions} [options]
     */
    constructor(element: string | Element, options?: TooltipOptions);
    _visible: boolean | undefined;
    _bubble: HTMLDivElement | null;
    _timers: {} | undefined;
    /** Content falls back to data-tooltip / title; a title is held aside so the browser's own does not show too. */
    _takeTitle(): void;
    _title: string | null | undefined;
    _content(): any;
    _bindTrigger(): void;
    _touching: boolean | undefined;
    _hovered: boolean | undefined;
    _clear(name: any): void;
    _make(): void;
    _write(): void;
    _unmake(): void;
    /** Place the bubble beside the target, flipping to the other side when it would leave the viewport. */
    _place(): void;
    _outside: (event: any) => void;
    _unbindOpen(): void;
    _observer: ResizeObserver | null | undefined;
    _onScroll: () => void;
    /**
     * Show the tooltip (after `delay`).
     * @returns {this}
     */
    open(): this;
    /**
     * Hide the tooltip (after `hideDelay`, unless `immediate`).
     * @param {{immediate?: boolean}} [opts]
     * @returns {this}
     */
    close(opts?: {
        immediate?: boolean;
    }): this;
    /**
     * Permanent alias of open(), by name.
     * @returns {this}
     */
    show(...args: any[]): this;
    /**
     * Permanent alias of close(), by name.
     * @param {...{immediate?: boolean}} args
     * @returns {this}
     */
    hide(...args: {
        immediate?: boolean;
    }[]): this;
    /**
     * Toggle tooltip visibility.
     * @returns {this}
     */
    toggle(): this;
    /** @returns {boolean} */
    isVisible(): boolean;
    /** @returns {boolean} */
    isOpen(): boolean;
    /** Refresh a visible tooltip, cancelling an unfinished load. */
    reload(): this;
    /**
     * Update tooltip content.
     * @param {TooltipOptions['content']} content
     * @returns {this}
     */
    setContent(content: TooltipOptions["content"]): this;
    /**
     * @param {import('../elements.js').TooltipPosition} position
     * @returns {this}
     */
    setPosition(position: import("../elements.js").TooltipPosition): this;
    /**
     * @param {TooltipOptions} [newOptions]
     * @returns {this}
     */
    setOptions(newOptions?: TooltipOptions): this;
    _applyOptions(): void;
    _destroyed: boolean | undefined;
}
export default Tooltip;
/**
 * Show / hide delays in ms.
 */
export type TooltipDelay = {
    show?: number | undefined;
    hide?: number | undefined;
};
export type TooltipOptions = {
    /**
     * - Load fresh text or a node on open
     */
    load?: ((request: {
        target: HTMLElement;
        signal: AbortSignal;
    }) => string | Node | Promise<string | Node>) | undefined;
    /**
     * - Pending message
     */
    loadingText?: string | undefined;
    /**
     * - Message after a failed load
     */
    errorText?: string | undefined;
    /**
     * - Handle load errors
     */
    onLoadError?: ((error: unknown) => void) | undefined;
    /**
     * - Toggle a hover tooltip by tapping its trigger
     */
    touch?: boolean | undefined;
    /**
     * - Try other sides when the preferred side is full
     */
    flip?: boolean | undefined;
    /**
     * - Tooltip content (falls back to data-tooltip, then title)
     */
    content?: string | Node | ((target: HTMLElement) => string | Node) | undefined;
    /**
     * - Position relative to element (flips when there is no room)
     */
    position?: import("../elements.js").TooltipPosition | undefined;
    /**
     * - Alias of `position`
     */
    placement?: import("../elements.js").TooltipPosition | undefined;
    /**
     * - How to trigger; several separated by spaces ('hover focus')
     */
    trigger?: "click" | "focus" | (string & {}) | "manual" | "hover" | undefined;
    /**
     * - Show delay in ms, or {show, hide}
     */
    delay?: number | TooltipDelay | undefined;
    /**
     * - Hide delay in ms
     */
    hideDelay?: number | undefined;
    /**
     * - Fade in and out
     */
    animation?: boolean | undefined;
    /**
     * - Gap in px between target and bubble
     */
    offset?: number | undefined;
    /**
     * - String content is HTML (sanitised unless `safe: false`), not text
     */
    html?: boolean | undefined;
    /**
     * - Sanitise HTML content
     */
    safe?: boolean | undefined;
    /**
     * - Show at once
     */
    visible?: boolean | undefined;
    /**
     * - Extra classes on the bubble
     */
    className?: string | undefined;
    /**
     * - Any CSS width; numbers are px
     */
    maxWidth?: string | number | null | undefined;
    /**
     * - When the tooltip shows
     */
    onShow?: ((tooltip: TooltipInstance) => void) | null | undefined;
    /**
     * - When the tooltip hides
     */
    onHide?: ((tooltip: TooltipInstance) => void) | null | undefined;
};
export type TooltipInstance = Tooltip;
import Component from '../component.js';
