export function visibleRect(): {
    width: number;
    height: number;
    left: number;
    top: number;
    right: number;
    bottom: number;
};
export function stopLoad(owner: any): void;
export function loadContent(owner: any, body: any, update: any, retry: any): Promise<void>;
export const menuTriggers: WeakMap<object, any>;
