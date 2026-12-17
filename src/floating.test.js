import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import Domma from './index.js';
import {registerComponents} from './web-components/index.js';

const E = Domma.elements;
const instances = [];
let button;
function make(type, options = {}, target = button) {
    const instance = E[type](target, {animation:false, ...options});
    instances.push(instance);
    return instance;
}
const escape = target => target.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true, cancelable:true}));
const tick = () => new Promise(resolve => setTimeout(resolve,0));

beforeEach(() => {
    button = document.createElement('button');
    document.body.append(button);
});
afterEach(() => {
    for (const component of instances.splice(0).reverse()) component.destroy();
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('Floating layer interactions', () => {
    it('exposes touch and flip on the tooltip element', () => {
        registerComponents();
        const tag = document.createElement('domma-tooltip');
        tag.setAttribute('touch','');
        tag.setAttribute('flip','false');
        tag.setAttribute('content','Hint');
        document.body.append(tag);
        expect(tag.dommaInstance.options.touch).toBe(true);
        expect(tag.dommaInstance.options.flip).toBe(false);
        expect(tag.show().reload()).toBe(tag);
        tag.destroy();
    });

    it('dismisses the tooltip before its parent popover even during a hide delay', () => {
        const child = document.createElement('button');
        const pop = make('popover',{content:child}).show();
        const tip = make('tooltip',{trigger:'manual',content:'Help',hideDelay:900},child).show();
        tip.hide();
        escape(child);
        expect(tip.isVisible()).toBe(false);
        expect(pop.isOpen()).toBe(true);
        escape(child);
        expect(pop.isOpen()).toBe(false);
    });

    it('dismisses hover with Escape without requiring a click first', () => {
        const tip = make('tooltip',{content:'Hint'});
        button.dispatchEvent(new MouseEvent('mouseenter'));
        escape(document.body);
        expect(tip.isOpen()).toBe(false);
    });

    it('cancels a delayed tooltip before it appears', () => {
        vi.useFakeTimers();
        const tip = make('tooltip',{delay:300,content:'Later'}).show();
        escape(button);
        vi.runAllTimers();
        expect(tip.isVisible()).toBe(false);
        tip.show().toggle();
        vi.runAllTimers();
        expect(tip.isVisible()).toBe(false);
    });

    it('dismisses touch hints outside without changing the existing title or description', () => {
        button.title = 'Hint';
        button.setAttribute('aria-describedby','other');
        const tip = make('tooltip',{touch:true});
        const down = new Event('pointerdown',{bubbles:true});
        Object.defineProperty(down,'pointerType',{value:'touch'});
        button.dispatchEvent(down);
        button.dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}));
        expect(tip.isOpen()).toBe(true);
        document.body.dispatchEvent(new Event('pointerdown',{bubbles:true}));
        expect(tip.isOpen()).toBe(false);
        expect(button.getAttribute('aria-describedby')).toBe('other');
        tip.destroy();
        expect(button.title).toBe('Hint');
    });

    it('keeps the popover open for its own portalled dropdown only', () => {
        const trigger = document.createElement('button');
        const pop = make('popover',{content:trigger}).show();
        const dropdown = make('dropdown',{items:['Blue'],searchable:true},trigger).open();
        const input = document.querySelector('.domma-dropdown-search');
        expect(document.activeElement).toBe(input);
        input.dispatchEvent(new Event('pointerdown',{bubbles:true}));
        expect(pop.isOpen()).toBe(true);
        escape(input);
        expect(dropdown.isOpen()).toBe(false);
        expect(pop.isOpen()).toBe(true);
        document.body.dispatchEvent(new Event('pointerdown',{bubbles:true}));
        expect(pop.isOpen()).toBe(false);
    });

    it('cancels a pending hover dismissal when a click pins the popover', () => {
        vi.useFakeTimers();
        const pop = make('popover',{trigger:'hover click', delay:{show:0,hide:300},content:'Hint'});
        button.dispatchEvent(new MouseEvent('mouseenter'));
        button.dispatchEvent(new MouseEvent('mouseleave'));
        button.click();
        vi.advanceTimersByTime(350);
        expect(pop.isOpen()).toBe(true);
    });

    it('clamps both layers inside an offset visual viewport', () => {
        vi.stubGlobal('visualViewport', Object.assign(new EventTarget(),{offsetLeft:100,offsetTop:200,width:320,height:210}));
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(120);
        vi.spyOn(button,'getBoundingClientRect').mockReturnValue({top:202,bottom:226,left:102,right:126,width:24,height:24});
        const pop = make('popover',{placement:'top',content:'X'}).show();
        expect(pop.panel.style.left).toBe('108px');
        expect(pop.panel.dataset.side).toBe('bottom');
        const tip = make('tooltip',{position:'left',content:'Help'}).show();
        const hint = document.querySelector('.domma-tooltip');
        expect(hint.dataset.position).toBe('right');
        expect(hint.style.top).toBe('214px');
        expect(tip.isOpen()).toBe(true);
    });
});

describe('Async floating content', () => {
    for (const type of ['tooltip','popover']) {
        it(type + ' aborts stale loads on reload and dismissal', async () => {
            const calls = [];
            const layer = make(type,{html:true,load:({signal})=>new Promise(resolve=>calls.push({resolve,signal}))});
            layer.show().reload();
            expect(calls[0].signal.aborted).toBe(true);
            calls[1].resolve('<b>text</b>');
            calls[0].resolve('stale');
            await tick();
            const body = document.querySelector('.domma-tooltip, .dm-popover-body');
            expect(body.textContent).toBe('<b>text</b>');
            expect(body.querySelector('b')).toBeNull();
            expect(body.hasAttribute('aria-busy')).toBe(false);
            layer.reload().close();
            expect(calls[2].signal.aborted).toBe(true);
            calls[2].resolve('late');
            await tick();
            expect(body.textContent).not.toBe('late');
        });
    }

    it('retries a rejected dialog load without exposing the exception', async () => {
        const load = vi.fn().mockRejectedValueOnce(Error('private')).mockResolvedValue('Loaded');
        const pop = make('popover',{load}).show();
        await tick();
        expect(pop.panel.innerText || pop.panel.textContent).not.toContain('private');
        pop.panel.querySelector('[role=alert] button').click();
        await tick();
        expect(pop.panel.textContent).toContain('Loaded');
        expect(pop.isBusy()).toBe(false);
    });

    it('keeps form data on failure, prevents double submission and closes on success', async () => {
        const input = document.createElement('input');
        input.value = 'Draft';
        const pop = make('popover',{content:input}).show();
        const task = vi.fn().mockRejectedValueOnce(Error('private')).mockResolvedValue(true);
        const first = pop.runAction(task,true);
        expect(pop.isBusy()).toBe(true);
        expect(await pop.runAction(task,true)).toBe(false);
        expect(await first).toBe(false);
        expect(task).toHaveBeenCalledTimes(1);
        expect(pop.panel.querySelector('input').value).toBe('Draft');
        expect(pop.panel.querySelector('[role=alert]').textContent).not.toContain('private');
        expect(await pop.runAction(()=>false,true)).toBe(false);
        expect(pop.isOpen()).toBe(true);
        expect(await pop.runAction(task,true)).toBe(true);
        expect(pop.isOpen()).toBe(false);
    });

    it('a stale action cannot close a reopened panel', async () => {
        const pop = make('popover',{content:'Example'}).show();
        let finish;
        const pending = pop.runAction(()=>new Promise(resolve=>{finish=resolve;}),true);
        pop.hide().show();
        finish(true);
        expect(await pending).toBe(false);
        expect(pop.isOpen()).toBe(true);
        expect(pop.isBusy()).toBe(false);
    });
});
