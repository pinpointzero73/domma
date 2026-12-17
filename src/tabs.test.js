import {afterEach, describe, expect, it, vi} from 'vitest';
import Domma from './index.js';

const E = Domma.elements;
const markup = `<div class="tab-list">
    <button class="tab-item" data-tab="files">Files</button>
    <button class="tab-item" disabled>Disabled</button>
    <a class="tab-item" href="#notes">Notes</a>
    <button class="tab-item" aria-disabled="true">Locked</button>
    <button class="tab-item" data-tab="team">Team</button>
</div><div class="tab-content">
    <div class="tab-panel" data-tab="files">Files</div>
    <div class="tab-panel">Disabled</div>
    <div class="tab-panel" hidden>Notes</div>
    <div class="tab-panel">Locked</div>
    <div class="tab-panel">Team</div>
</div>`;
const instances = [];
let root, tabs, panels;
function create(options = {}, html = markup) {
    root = document.createElement('section');
    root.innerHTML = html;
    document.body.append(root);
    tabs = root.querySelectorAll('.tab-item');
    panels = root.querySelectorAll('.tab-panel');
    const api = E.tabs(root, options);
    instances.push(api);
    return api;
}
function key(name) {
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:name,bubbles:true,cancelable:true}));
}
afterEach(() => {
    for (const instance of instances.splice(0)) instance.destroy();
    document.body.replaceChildren();
    vi.unstubAllGlobals();
    localStorage.removeItem('test-tabs');
    vi.restoreAllMocks();
});

describe('Tabs', () => {
    it('preserves string aliases, positional pairing and the event shape', () => {
        const onChange = vi.fn();
        const api = create({onChange,activeIndex:2});
        expect(api.getActive()).toBe(2);
        expect(panels[2].hidden).toBe(false);
        expect(api.show('files')).toBe(api);
        expect(onChange).toHaveBeenCalledWith({index:0,oldIndex:2,tab:tabs[0],panel:panels[0]});
        expect(api.activate('#notes').getActive()).toBe(2);
        expect(api.activate('4').getActive()).toBe(4);
        expect(api.activate('notes').getActive()).toBe(2);
        expect(panels[0].getAttribute('role')).toBe('tabpanel');
    });
    it('ignores unknown, invalid and unavailable choices', () => {
        const api = create({active:'team',activeIndex:0});
        for (const value of ['missing','',-1,2.1,NaN,null,1,3,200]) api.show(value);
        expect(api.getActive()).toBe(4);
        expect(panels[4].style.display).toBe('block');
        expect(api.next().getActive()).toBe(0);
        expect(api.prev().getActive()).toBe(4);
    });
    it('handles empty lists and all-disabled lists', () => {
        expect(create({},'').next().prev().getActive()).toBe(-1);
        expect(create({},'<button data-tab="off" disabled>Off</button>').next().getActive()).toBe(-1);
    });
    it('uses the correct direction and wraps with Home and End', () => {
        const api = create();
        tabs[0].focus();
        key('ArrowRight');
        expect(document.activeElement).toBe(tabs[2]);
        key('End');
        expect(api.getActive()).toBe(4);
        key('Home');
        root.firstElementChild.style.direction = 'rtl';
        key('ArrowRight');
        expect(api.getActive()).toBe(4);
    });
    it('moves focus independently for manual vertical activation', () => {
        const api = create({activation:'manual',orientation:'vertical'});
        tabs[0].focus();
        key('ArrowDown');
        expect(document.activeElement).toBe(tabs[2]);
        expect(api.getActive()).toBe(0);
        key('Enter');
        expect(api.getActive()).toBe(2);
        key('ArrowUp');
        key(' ');
        expect(api.getActive()).toBe(0);
        key('End');
        panels[0].focus();
        expect(tabs[0].tabIndex).toBe(0);
    });
    it('respects option and DOM vetoes before changing state or storage', () => {
        const api = create({storageKey:'test-tabs',onBeforeChange:vi.fn().mockReturnValueOnce(false)});
        api.next();
        expect(api.getActive()).toBe(0);
        root.addEventListener('dm:tabs:beforechange', e => e.preventDefault());
        api.next();
        expect(api.getActive()).toBe(0);
        expect(localStorage.getItem('test-tabs')).toBeNull();
    });
    it('restores by stable tab key after reordering and falls back when storage fails', () => {
        const opts = {storageKey:'test-tabs'};
        create(opts).show('team');
        const swapped = markup.replace('data-tab="team"','data-tab="other"').replace('data-tab="files"','data-tab="team"');
        expect(create({...opts,active:2},swapped).getActive()).toBe(0);
        vi.stubGlobal('localStorage', {getItem() { throw Error('denied'); }, setItem() { throw Error('denied'); }});
        expect(create({...opts,active:2}).next().getActive()).toBe(4);
    });
    it('keeps nested tabs independent and restores attributes on destroy', () => {
        const outer = create({overflow:'scroll'},markup.replace('>Files</div>', '><div id="nested">'+markup+'</div></div>'));
        const inner = E.tabs('#nested');
        instances.push(inner);
        inner.next();
        expect(outer.getActive()).toBe(0);
        outer.show('team');
        expect(inner.getActive()).toBe(2);
        outer.destroy();
        tabs[0].click();
        expect(outer.getActive()).toBe(4);
        expect(tabs[0].hasAttribute('role')).toBe(false);
        expect(root.firstElementChild.hasAttribute('data-dm-overflow')).toBe(false);
    });
    it('loads once, treats strings as text and retries a failed panel', async () => {
        const load = vi.fn().mockRejectedValueOnce(Error('private')).mockResolvedValue('<b>sample</b>');
        const api = create({load});
        await Promise.resolve();
        expect(panels[0].textContent).not.toContain('private');
        panels[0].querySelector('button').click();
        await Promise.resolve();
        expect(panels[0].textContent).toBe('<b>sample</b>');
        expect(panels[0].querySelector('b')).toBeNull();
        api.next().prev();
        expect(load).toHaveBeenCalledTimes(3);
    });
    it('aborts superseded and destroyed loads and ignores late responses', async () => {
        const requests = [];
        const api = create({load:({signal})=>new Promise(resolve=>requests.push({resolve,signal}))});
        expect(panels[0].getAttribute('aria-busy')).toBe('true');
        api.reload();
        expect(requests[0].signal.aborted).toBe(true);
        requests[1].resolve('new');
        requests[0].resolve('old');
        await Promise.resolve();
        expect(panels[0].textContent).toBe('new');
        api.next().destroy();
        expect(requests[2].signal.aborted).toBe(true);
        requests[2].resolve('late');
        await Promise.resolve();
        expect(panels[2].textContent).toBe('Notes');
        expect(panels[2].hasAttribute('aria-busy')).toBe(false);
    });
});
