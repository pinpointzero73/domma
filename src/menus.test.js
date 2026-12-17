import {afterEach, describe, expect, it, vi} from 'vitest';
import Domma from './index.js';

let menu, button;
const items = [
    {header:'Files'}, {label:'Unavailable', disabled:true}, 'Open',
    {label:'Export', submenu:['Print', {label:'Image', submenu:[{label:'PNG',value:42},'JPEG']}]},
    {divider:true}, 'Save'
];
function setup(options = {}, context = false) {
    button = document.createElement('button');
    document.body.append(button);
    menu = Domma.elements[context ? 'contextMenu' : 'dropdown'](button, {items, animation:false, ...options});
    button.focus();
    if (context) menu.open(12, 14, button);
    return menu;
}
function press(key, target = document.activeElement) {
    target.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles:true, cancelable:true}));
}
function search(value) {
    const input = document.querySelector('.domma-dropdown-search');
    input.value = value;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    return input;
}
const focused = () => document.activeElement.textContent;
afterEach(() => {
    menu.destroy();
    document.body.replaceChildren();
});

describe('Dropdown navigation', () => {
    it('skips disabled entries, wraps and supports typeahead', () => {
        setup();
        press('ArrowUp');
        expect(focused()).toBe('Save');
        press('ArrowDown');
        expect(focused()).toBe('Open');
        press('End');
        expect(focused()).toBe('Save');
        press('Home');
        press('e');
        expect(focused()).toBe('Export');
        press('Tab');
        expect(menu.isOpen()).toBe(false);
    });
    it('returns to the exact opener at each level', () => {
        setup();
        for (const key of ['ArrowDown','ArrowDown','ArrowRight','ArrowDown','Enter']) press(key);
        expect(focused()).toBe('PNG');
        press('Escape');
        expect(focused()).toBe('Image');
        press('ArrowLeft');
        expect(focused()).toBe('Export');
        press('Escape');
        expect(document.activeElement).toBe(button);
    });
    it('accepts a pointer click on a branch without mistaking it for an outside click', () => {
        setup().open();
        document.querySelector('.domma-dropdown-item[aria-haspopup]').click();
        expect(focused()).toBe('Print');
        expect(menu.isOpen()).toBe(true);
        document.querySelector('.domma-dropdown-back').click();
        expect(focused()).toBe('Export');
    });
    it('filters nested labels and preserves original indexes and string values', () => {
        const onSelect = vi.fn();
        setup({searchable:true,onSelect}).open();
        const field = search('none');
        expect(document.querySelector('[role=status]').textContent).toContain('No matching');
        press('Escape');
        expect(field.value).toBe('');
        search('pNg');
        press('Enter');
        expect(onSelect.mock.calls[0][0]).toMatchObject({index:0,path:[3,1,0],value:'42'});
        expect(menu.getSelected()).toBe('42');
        expect(document.activeElement).toBe(button);
    });
    it('keeps checked values through searches and writes snapshots to the model', () => {
        const model = {get:()=>items, set:vi.fn()};
        setup({searchable:true,multiple:true,selected:['Save'],model,modelKey:'files'}).open();
        search('PNG');
        press('Enter');
        expect(menu.isOpen()).toBe(true);
        expect(model.set).toHaveBeenCalledWith('files_selected',['Save','42']);
        menu.getSelected().pop();
        expect(menu.getSelected()).toEqual(['Save','42']);
        search('Save');
        expect(document.querySelector('[aria-checked=true]').textContent).toBe('Save');
        press('Enter');
        expect(menu.getSelected()).toEqual(['42']);
        expect(menu.clearSelection().getSelected()).toEqual([]);
        expect(model.set).toHaveBeenLastCalledWith('files_selected',[]);
    });
    it('honours explicit dismissal and a close veto', () => {
        setup({multiple:true,closeOnSelect:true,onBeforeClose:vi.fn().mockReturnValueOnce(false)});
        press('ArrowDown');
        press(' ');
        expect(menu.isOpen()).toBe(true);
        expect(focused()).toBe('Open');
        press(' ');
        expect(menu.isOpen()).toBe(false);
        expect(menu.getSelected()).toEqual([]);
    });
    it('drops stale navigation on replacement and restores trigger attributes on teardown', () => {
        setup().open();
        document.querySelector('.domma-dropdown-item[aria-haspopup]').click();
        menu.setItems(['New']);
        expect(document.querySelector('.domma-dropdown-item').textContent).toBe('New');
        menu.destroy();
        expect(button.hasAttribute('aria-expanded')).toBe(false);
        expect(button.hasAttribute('aria-haspopup')).toBe(false);
    });
});

describe('Context menu keyboard', () => {
    it('keeps the right parent expanded when nested indices coincide', () => {
        setup({items:[{label:'Other'},{label:'Export',submenu:[{label:'Other'},{label:'Image',submenu:[{label:'PNG'}]}]}]},true);
        press('ArrowUp');
        const root = document.activeElement;
        expect(focused()).toContain('Export');
        press('ArrowRight');
        press('End');
        const child = document.activeElement;
        press('Enter');
        expect(focused()).toContain('PNG');
        press('Escape');
        expect(document.activeElement).toBe(child);
        expect(child.getAttribute('aria-expanded')).toBe('false');
        expect(root.getAttribute('aria-expanded')).toBe('true');
        press('ArrowLeft');
        expect(document.activeElement).toBe(root);
        expect(root.getAttribute('aria-expanded')).toBe('false');
    });
});
