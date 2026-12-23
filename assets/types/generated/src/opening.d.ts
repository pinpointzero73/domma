/**
 * Play a title over one container, or in a modal for a full-page opening.
 * @param {string|HTMLElement|null} selector - A container, its selector or null for the viewport
 * @param {import('./effects.js').OpeningOptions} [options]
 * @returns {import('./effects.js').EffectControl|null}
 */
export function opening(selector: string | HTMLElement | null, options?: import("./effects.js").OpeningOptions): import("./effects.js").EffectControl | null;
