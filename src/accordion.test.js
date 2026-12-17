import {afterEach, describe, expect, it, vi} from 'vitest';
import Domma from './index.js';

const E = Domma.elements;
const instances = [];
const item = (name, body = name) => `<div class="accordion-item">
    <h3 class="accordion-header" data-accordion-key="${name}">
        <button type="button" class="accordion-button">${name}<span class="accordion-icon"></span></button>
    </h3>
    <div class="accordion-body"><div class="accordion-content">${body}</div></div>
</div>`;
function setup(options = {}, markup = item('one') + item('two') + item('three')) {
    const root = document.createElement('div');
    root.className = 'accordion';
    root.innerHTML = markup;
    document.body.append(root);
    const api = E.accordion(root, options);
    instances.push(api);
    return {root, api, headers:root.querySelectorAll('.accordion-header'), buttons:root.querySelectorAll('.accordion-button'),
        bodies:root.querySelectorAll('.accordion-body')};
}
function key(button, key) {
    button.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles:true, cancelable:true}));
}
afterEach(() => {
    for (const api of instances.splice(0).reverse()) api.destroy();
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    localStorage.removeItem('test-accordion');
});

describe('Accordion compatibility', () => {
    it('retains the original toggle callback shape and silent programmatic methods', () => {
        const onChange = vi.fn();
        const {root,api,headers,bodies} = setup({onChange,activeIndex:0});
        expect(root.querySelector('.dm-accordion-controls')).toBeNull();
        expect(api.open(1).getOpen()).toEqual([0,1]);
        expect(api.close(1).openAll().getOpen()).toEqual([0,1,2]);
        expect(api.closeAll().toggle(2)).toBe(api);
        expect(onChange).toHaveBeenCalledExactlyOnceWith({index:2,isOpen:true,header:headers[2],content:bodies[2]});
        expect(api.toggle(-1).open(30).close(42).getOpen()).toEqual([2]);
    });
    it('keeps active markup, selector overrides and multiExpand precedence', () => {
        const {api} = setup({headerSelector:'.head',contentSelector:'.body',activeClass:'expanded',
            allowMultiple:false,multiExpand:true},'<section class="expanded"><div class="head">A</div><div class="body">1</div></section><section><div class="head">B</div><div class="body">2</div></section>');
        expect(api.toggle(1).getOpen()).toEqual([0,1]);
    });
    it('isolates nested headers and pairs the next CMS body correctly', () => {
        const {api,root,bodies} = setup({animation:false}, item('one','<div id="nested">'+item('inner')+'</div>')+item('two'));
        const inner = E.accordion('#nested',{animation:false});
        instances.push(inner);
        api.open(0);
        root.querySelector('#nested button').click();
        expect(inner.getOpen()).toEqual([0]);
        expect(api.getOpen()).toEqual([0]);
        root.querySelector('[data-accordion-key=two] button').click();
        expect(api.getOpen()).toEqual([1]);
        expect(bodies[2].hidden).toBe(false);
        expect(inner.getOpen()).toEqual([0]);
    });
    it('uses the CMS button for focus and skips disabled triggers', () => {
        const {headers,buttons,bodies,api} = setup();
        expect(headers[0].hasAttribute('tabindex')).toBe(false);
        expect(buttons[0].getAttribute('aria-controls')).toBe(bodies[0].id);
        buttons[1].disabled = true;
        key(buttons[0],'ArrowDown');
        expect(document.activeElement).toBe(buttons[2]);
        key(buttons[2],'Home');
        expect(document.activeElement).toBe(buttons[0]);
        key(buttons[0],'ArrowUp');
        expect(document.activeElement).toBe(buttons[2]);
        key(buttons[2],' ');
        expect(buttons[2].getAttribute('aria-expanded')).toBe('true');
        expect(api.getOpen()).toEqual([2]);
    });
    it('leaves other header controls alone and tolerates missing bodies', () => {
        const {root,api} = setup({},'<div><div class="accordion-header">One <a href="#target">Link</a></div><div class="accordion-body"></div></div><div class="accordion-header">Orphan</div>');
        root.querySelector('a').click();
        expect(api.toggle(1).getOpen()).toEqual([]);
    });
    it('never restores auto height after an interrupted close', () => {
        vi.useFakeTimers();
        const {api,bodies} = setup({animationDuration:100});
        api.open(0);
        vi.advanceTimersByTime(35);
        api.close(0);
        vi.advanceTimersByTime(250);
        expect(bodies[0].style.height).toBe('0px');
        expect(bodies[0].hidden).toBe(true);
        expect(bodies[0].hasAttribute('inert')).toBe(true);
        api.open(0).close(0).open(0);
        vi.advanceTimersByTime(210);
        expect(bodies[0].style.height).toBe('auto');
        expect(bodies[0].hidden).toBe(false);
    });
    it('respects reduced motion and returns focus before hiding a focused child', () => {
        vi.stubGlobal('matchMedia', () => ({matches:true}));
        const {api,buttons,bodies,root} = setup({activeIndex:0},item('one','<input>'));
        root.querySelector('input').focus();
        api.close(0);
        expect(document.activeElement).toBe(buttons[0]);
        expect(bodies[0].hidden).toBe(true);
        expect(api.open(0)).toBe(api);
        expect(bodies[0].style.height).toBe('auto');
    });
    it('removes controls, timers, handlers and generated attributes on destroy', () => {
        vi.useFakeTimers();
        const {root,api,buttons,bodies} = setup({controls:true});
        const [expand, collapse] = root.querySelectorAll('.dm-accordion-controls button');
        expand.click();
        expect(api.getOpen()).toEqual([0,1,2]);
        collapse.click();
        expect(api.getOpen()).toEqual([]);
        api.open(0).destroy();
        buttons[0].click();
        vi.runAllTimers();
        expect(root.querySelector('.dm-accordion-controls')).toBeNull();
        expect(buttons[0].hasAttribute('aria-expanded')).toBe(false);
        expect(bodies[0].style.height).toBe('');
        expect(bodies[0].hasAttribute('aria-hidden')).toBe(false);
    });
    it('persists stable keys and explicit empty selection across remounts', () => {
        const opts = {storageKey:'test-accordion',activeIndex:[0,1]};
        setup(opts).api.closeAll().open(2);
        const {api} = setup(opts,item('three')+item('one'));
        expect(api.getOpen()).toEqual([0]);
        api.closeAll();
        expect(setup(opts).api.getOpen()).toEqual([]);
    });
    it('still works if the browser blocks storage', () => {
        vi.stubGlobal('localStorage',{getItem(){throw Error();},setItem(){throw Error();}});
        expect(setup({storageKey:'private'}).api.toggle(1).getOpen()).toEqual([1]);
    });
    it('caches successful loads, renders text safely and offers a retry on failure', async () => {
        const load = vi.fn().mockRejectedValueOnce(Error('private')).mockResolvedValue('<b>text</b>');
        const {api,bodies} = setup({animation:false,load});
        api.open(0);
        await Promise.resolve();
        expect(bodies[0].textContent).not.toContain('private');
        bodies[0].querySelector('[role=alert] button').click();
        await Promise.resolve();
        api.close(0).open(0);
        expect(load).toHaveBeenCalledTimes(2);
        expect(bodies[0].querySelector('.accordion-content').textContent).toBe('<b>text</b>');
        expect(bodies[0].querySelector('b')).toBeNull();
    });
    it('ignores late responses after reload and teardown', async () => {
        const calls = [];
        const {api,bodies} = setup({load:({signal})=>new Promise(resolve=>calls.push({signal,resolve}))});
        api.open(1).reload(1);
        expect(calls[0].signal.aborted).toBe(true);
        calls[0].resolve('stale');
        calls[1].resolve('current');
        await Promise.resolve();
        expect(bodies[1].textContent).toBe('current');
        api.open(2).destroy();
        expect(calls[2].signal.aborted).toBe(true);
        calls[2].resolve('late');
        await Promise.resolve();
        expect(bodies[2].textContent).toBe('three');
        expect(bodies[2].hasAttribute('aria-busy')).toBe(false);
    });
});
