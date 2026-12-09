export function attachSlideoverResize(panel: any, getOptions: any): {
    apply: () => void;
    cancel: (event: any) => void;
    clear: () => void;
    destroy(): void;
} | null;
