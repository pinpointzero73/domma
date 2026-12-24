import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import Domma from './index.js';

describe('Navbar card dropdowns', () => {
    let root, nav;
    const find = path => root.querySelector(`[data-path="${path}"]`);
    beforeEach(() => {
        root = document.body.appendChild(document.createElement('nav'));
    });
    afterEach(() => {
        nav?.destroy();
        root.remove();
        vi.unstubAllGlobals();
    });

    it('keeps multiple choices open across clicks and restores them after redraw', () => {
        const onSelectionChange = vi.fn(), onItemClick = vi.fn();
        const items = [{text: 'Filter', multiSelect: true, items: [
            {text: 'First', chip: true}, {text: 'Second', selected: true}
        ]}, {text: 'Links', items: [{text: 'Home'}]}];
        nav = Domma.elements.navbar(root, {dropdown: 'cards', items, onSelectionChange, onItemClick, appearOnHover: true});
        find('0').click();
        find('0.0').click();
        document.body.click();
        find('1').dispatchEvent(new MouseEvent('mouseover', {bubbles: true}));
        expect(find('0').getAttribute('aria-expanded')).toBe('true');
        expect(find('0.0').getAttribute('aria-checked')).toBe('true');
        expect(onSelectionChange).toHaveBeenCalledWith(items[0].items, items[0].items[0], expect.any(Event));
        expect(onItemClick).not.toHaveBeenCalled();
        find('0.1').click();
        find('0').click();
        expect(find('0').getAttribute('aria-expanded')).toBe('false');
        nav.setActive(1);
        expect(nav.getSelectedItems()).toEqual([items[0].items[0]]);
        find('0').click();
        find('1').click();
        expect(find('0').getAttribute('aria-expanded')).toBe('false');
        expect(find('1.0').tagName).toBe('A');
        nav.setItems([{text: 'New', multiSelect: true, items: [{text: 'New choice'}]}]);
        expect(nav.getSelectedItems()).toEqual([]);
    });

    it('supports nested mobile choices, Escape and per-card overrides', () => {
        vi.stubGlobal('innerWidth', 390);
        const items = [{text: 'Filters', items: [{text: 'Group', items: [{text: 'First'}]}]},
            {text: 'Links', multiSelect: false, items: [{text: 'Home'}]}];
        nav = Domma.elements.navbar(root, {dropdown: 'cards', multiSelect: true, items});
        root.querySelector('.navbar-toggle').click();
        find('0').click();
        find('0.0').click();
        find('0.0.0').click();
        expect(nav.getSelectedItems()).toEqual(items[0].items[0].items);
        expect(find('0.0').getAttribute('aria-expanded')).toBe('true');
        find('0.0.0').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
        expect(document.activeElement).toBe(find('0'));
        expect(root.querySelector('.open')).toBeNull();
        expect(find('1.0').tagName).toBe('A');
    });

    it('preserves chip callbacks and renders panel text safely after host decoration', () => {
        const onItemClick = vi.fn();
        const items = [{text: 'Explore', panel: {heading: '<i>Heading</i>', link: {text: 'More', url: 'javascript:void(0)'}},
            items: [{divider: true}, {text: 'Quick', chip: true}, {text: 'Other', description: '<b>Text</b>'}]}];
        nav = Domma.elements.navbar(root, {items, onItemClick});
        expect(root.querySelector('.dm-nc-card')).toBeNull();
        find('0.2').append(document.createElement('small'));
        nav.useDropdownCards();
        expect(root.querySelector('.dm-nc-title small')).toBeTruthy();
        expect(root.querySelector('.dm-nc-more, i, b')).toBeNull();
        find('0').click();
        root.querySelector('.dm-nc-chip').click();
        expect(onItemClick).toHaveBeenCalledWith(items[0].items[1], 1, expect.any(Event), items[0]);
        expect(root.querySelector('.open')).toBeNull();
    });
});

// Light mode paints plain dropdown items dark on hover ([data-mode="light"] .navbar-dropdown-item:hover).
// Card entries keep dark text, so their own hover must outrank that rule at every width (REL-248, REL-264).
describe('Navbar card hover styles', () => {
    const css = readFileSync(join(process.cwd(), 'src/css/elements.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const at = css.indexOf('.navbar.dm-nav-cards .dm-nc-card .dm-nc-link:hover,');
    it('applies at every width, not only inside a media query', () => {
        expect(at).toBeGreaterThan(-1);
        const before = css.slice(0, at);
        expect(before.split('{').length - before.split('}').length).toBe(0);
    });
    it('sets a light background and theme text with !important', () => {
        const body = css.slice(css.indexOf('{', at), css.indexOf('}', at));
        expect(body).toContain('background: var(--dm-hover-bg) !important');
        expect(body).toContain('color: var(--dm-text) !important');
    });
});
