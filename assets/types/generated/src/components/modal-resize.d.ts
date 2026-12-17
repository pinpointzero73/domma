/** Optional right-edge handle. A centred frame grows equally on both sides. */
export function modalResize(dialog: any, options: any): {
    apply: () => void;
    reset: () => void;
    finish: (event: any) => void;
    destroy(): void;
};
