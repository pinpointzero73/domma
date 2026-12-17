export function cardField(select: any, def: any, elements: any): {
    getValue: () => any;
    setValue(v: any): void;
    destroy(): void;
};
export function enhanceInput(input: any, def: any, signal: any): void;
export function errorSummary(form: any): void;
export function repeatText(box: any, initial: any, signal: any): {
    getValue: () => any[];
    setValue: (value: any) => void;
};
