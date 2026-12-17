export function topPanel(): any;
export function enterPanel(panel: any, slide?: boolean): void;
export function leavePanel(panel: any): void;
export function cancelAction(panel: any): void;
export function runAction(panel: any, task: any, close: boolean | undefined, button: any, label: any): Promise<boolean>;
export function requestClose(panel: any, finish: any): void;
