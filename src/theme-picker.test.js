import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import Domma from './index.js';
import {storage} from './storage.js';

HTMLDialogElement.prototype.showModal ||= function () { this.open = true; };
HTMLDialogElement.prototype.close ||= function () { this.open = false; };
const E = Domma.elements;
const instances = [];
function make(options = {}) {
    const host = document.createElement('span');
    host.innerHTML = '<b>Original</b>';
    document.body.append(host);
    const picker = E.themePicker(host, options);
    instances.push(picker);
    return picker;
}
beforeEach(() => {
    Domma.theme.init({theme: 'forest-dark', persist: false});
    storage._available = null;
    // jsdom does not implement the native top-layer dialog API.
    vi.spyOn(HTMLDialogElement.prototype, 'showModal').mockImplementation(function () { this.open = true; });
    vi.spyOn(HTMLDialogElement.prototype, 'close').mockImplementation(function () { this.open = false; });
});
afterEach(() => { instances.splice(0).forEach(p => p.destroy()); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('E.themePicker', () => {
    it('uses the theme engine list and themed previews by default', () => {
        const p = make();
        expect(p.themes).toHaveLength(Domma.theme.listThemes().length);
        expect(p.dialog.querySelector('.dm-theme-forest-dark')).not.toBeNull();
        expect(p.status.textContent).toBe('Forest Dark applied');
        expect(p._saveNote.textContent).toBe('Applied to this page');
        expect(E.get(p.element, 'theme-picker')).toBe(p);
        expect(E.themePicker('#missing')).toBeNull();
    });
    it('deduplicates and validates subsets and treats labels as text', () => {
        const p = make({themes: ['forest-dark', 'forest-dark', 'invalid', {id: 'ocean-light', label: '<img src=x>'}]});
        expect(p.themes).toHaveLength(2);
        expect(p.dialog.querySelector('img')).toBeNull();
        expect(p.dialog.textContent).toContain('<img src=x>');
        p.select('royal-dark');
        expect(Domma.theme.get()).toBe('forest-dark');
    });
    it('pairs light and dark without losing the colour base', () => {
        const p = make();
        p._modes[0].click();
        expect(Domma.theme.get()).toBe('forest-light');
        expect(p._cards.filter(c => !c.hidden).every(c => c.dataset.theme.endsWith('-light'))).toBe(true);
        p._modes[2].click();
        expect(p._cards.every(c => !c.hidden)).toBe(true);
        expect(Domma.theme.get()).toBe('forest-light');
    });
    it('does not invent a paired theme outside the allowed subset', () => {
        const p = make({themes: ['forest-dark', 'ocean-light']});
        p._modes[0].click();
        expect(Domma.theme.get()).toBe('forest-dark');
        expect(p._cards.filter(c => !c.hidden).map(c => c.dataset.theme)).toEqual(['ocean-light']);
    });
    it('keeps standalone admin themes visible under All', () => {
        Domma.theme.set('admin-sharp-steel');
        const p = make(); p.open();
        expect(p._mode).toBe('all');
        expect(p._cards.find(c => c.dataset.theme === 'admin-sharp-steel').hidden).toBe(false);
    });
    it('opens a labelled dialog, focuses the selection and returns focus on close', () => {
        const p = make(); p.trigger.click();
        expect(p.isOpen()).toBe(true);
        expect(p.trigger.getAttribute('aria-expanded')).toBe('true');
        expect(document.activeElement.dataset.theme).toBe('forest-dark');
        expect(p.dialog.getAttribute('aria-labelledby')).toBe(p.dialog.querySelector('h2').id);
        p.dialog.dispatchEvent(new Event('cancel', {cancelable: true}));
        expect(p.isOpen()).toBe(false);
        expect(document.activeElement).toBe(p.trigger);
    });
    it('honours cancelable lifecycle and choice events', () => {
        const p = make({onBeforeOpen: () => false});
        p.open(); expect(p.isOpen()).toBe(false);
        p.setOptions({onBeforeOpen: null, onBeforeClose: () => false, onBeforeSelect: () => false});
        p.open(); p.close(); expect(p.isOpen()).toBe(true);
        p.select('ocean-light'); expect(Domma.theme.get()).toBe('forest-dark');
        p.destroy(); expect(p.dialog.isConnected).toBe(false);
    });
    it('emits select for an explicit choice even when the theme is already applied', () => {
        const onSelect = vi.fn();
        const p = make({onSelect});
        p.select('forest-dark');
        expect(onSelect).toHaveBeenCalledWith('forest-dark', p);
        p.on('beforeselect', () => false);
        onSelect.mockClear(); p.select('ocean-light');
        expect(onSelect).not.toHaveBeenCalled();
    });
    it('tracks external changes across instances and unsubscribes on destroy', () => {
        const a = make(), b = make(); const change = vi.fn();
        b.on('change', change); a.select('ocean-light');
        expect(b.status.textContent).toBe('Ocean Light applied');
        expect(change).toHaveBeenCalledWith('ocean-light', b);
        b.destroy(); change.mockClear(); a.select('royal-dark');
        expect(change).not.toHaveBeenCalled();
    });
    it('saves and restores an explicit storage key without changing engine settings', () => {
        const a = make({storageKey: 'test-picker'}); a.select('ocean-light');
        expect(storage.get('test-picker')).toBe('ocean-light');
        Domma.theme.set('forest-dark');
        const b = make({storageKey: 'test-picker'});
        expect(Domma.theme.get()).toBe('ocean-light');
        expect(b.engine.getConfig().persist).toBe(false);
    });
    it('shows truthful feedback when storage fails', () => {
        vi.spyOn(storage, 'set').mockReturnValue(false);
        const p = make({storageKey: 'test-picker'}); p.select('ocean-light');
        expect(p._saveNote.textContent).toBe('Applied to this page');
        expect(Domma.theme.get()).toBe('ocean-light');
    });
    it('updates one instance and restores original nodes on teardown', () => {
        const p = make(); const host = p.element;
        const same = E.themePicker(host, {themes: ['forest-dark']});
        expect(same).toBe(p);
        expect(document.querySelectorAll('.dm-appearance-panel')).toHaveLength(1);
        expect(p.themes).toHaveLength(1);
        p.destroy();
        expect(host.innerHTML).toBe('<b>Original</b>');
        expect(E.get(host, 'theme-picker')).toBeUndefined();
    });
    it('disables an empty allowed subset', () => {
        const p = make({themes: []}); p.open();
        expect(p.trigger.disabled).toBe(true);
        expect(p.isOpen()).toBe(false);
    });
});

describe('system appearance', () => {
    it('follows OS changes, persists System, and stops following after an explicit choice', () => {
        const media = new EventTarget(); media.matches = false;
        vi.stubGlobal('matchMedia', () => media);
        const p = make({storageKey: 'system-picker', system: {lightTheme: 'forest-light', darkTheme: 'forest-dark'}});
        p.select('system');
        expect(Domma.theme.get()).toBe('forest-light');
        expect(storage.get('system-picker')).toBe('system');
        media.matches = true; media.dispatchEvent(new Event('change'));
        expect(Domma.theme.get()).toBe('forest-dark');
        p.select('ocean-light');
        media.matches = false; media.dispatchEvent(new Event('change'));
        expect(Domma.theme.get()).toBe('ocean-light');
        expect(storage.get('system-picker')).toBe('ocean-light');
    });
    it('an explicit choice in another picker stops System even when its theme is already applied', () => {
        const media = new EventTarget(); media.matches = false;
        vi.stubGlobal('matchMedia', () => media);
        const options = {system: {lightTheme: 'forest-light', darkTheme: 'forest-dark'}};
        const a = make(options), b = make(options);
        a.select('system'); b.select('forest-light');
        media.matches = true; media.dispatchEvent(new Event('change'));
        expect(Domma.theme.get()).toBe('forest-light');
        expect(a._systemButton.getAttribute('aria-pressed')).toBe('false');
    });
    it('omits System when either mapping is outside the subset', () => {
        const p = make({themes: ['forest-dark'], system: {lightTheme: 'forest-light', darkTheme: 'forest-dark'}});
        expect(p._systemButton).toBeNull();
        p.select('system'); expect(Domma.theme.get()).toBe('forest-dark');
    });
    it('restores a saved System choice and removes its media listener on destroy', () => {
        const media = new EventTarget(); media.matches = false;
        vi.stubGlobal('matchMedia', () => media);
        storage.set('system-picker', 'system');
        const p = make({storageKey: 'system-picker', system: {lightTheme: 'forest-light', darkTheme: 'forest-dark'}});
        expect(p._preference).toBe('system');
        expect(Domma.theme.get()).toBe('forest-light');
        p.destroy();
        media.matches = true; media.dispatchEvent(new Event('change'));
        expect(Domma.theme.get()).toBe('forest-light');
    });
});
