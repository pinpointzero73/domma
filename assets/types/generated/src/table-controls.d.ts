export function tableTools(t: any, toolbar: any): void;
export function decorateHeader(t: any, th: any, col: any): void;
export function captureFocus(t: any): {
    cell: any;
    row: any;
    index: number;
    start: any;
    end: any;
    tag: string;
    type: any;
} | null;
export function restoreFocus(t: any, focus: any): void;
export function mountViewport(t: any, wrapper: any, table: any, tbody: any, columns: any, rows: any, header: any): void;
