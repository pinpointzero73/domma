import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import Domma from './index.js';

const E = Domma.elements;
const panels = [];
function open(type, options = {}) {
    const panel = E[type]({title:'Profile', animation:false, ...options});
    panels.push(panel);
    return panel.open();
}
const press = (key = 'Escape', el = document) =>
    el.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles:true, cancelable:true}));
const flush = () => vi.advanceTimersByTimeAsync(500);
const deferred = () => {
    let finish;
    const promise = new Promise(resolve => { finish = resolve; });
    return {promise, finish};
};

beforeEach(() => {
    vi.useFakeTimers();
    window.Domma = Domma;
});
afterEach(() => {
    while (panels.length) panels.pop().destroy();
    document.body.replaceChildren();
    document.body.style.overflow = '';
    vi.useRealTimers();
});

describe.each(['modal','slideover'])('%s shared panel behaviour', type => {
    const other = type === 'modal' ? 'slideover' : 'modal';

    it('closes only the front panel across component types', async () => {
        const first = open(type);
        const second = open(other);
        expect(+second.element.style.zIndex).toBeGreaterThan(+first.element.style.zIndex);
        press();
        await flush();
        expect(first.isOpen()).toBe(true);
        expect(second.isOpen()).toBe(false);
        press();
        expect(first.isOpen()).toBe(false);
    });

    it('allows the front panel to withhold Escape', () => {
        const first = open(type);
        const second = open(other, {keyboard:false});
        press();
        expect(first.isOpen() && second.isOpen()).toBe(true);
    });

    it('waits for one unsaved changes decision and respects a veto', async () => {
        const gate = deferred();
        const guard = vi.fn().mockReturnValueOnce(gate.promise).mockResolvedValue(true);
        const closed = vi.fn();
        const panel = open(type, {onBeforeClose:guard, onClosed:closed});
        expect(panel.hide()).toBe(panel);
        press();
        expect(guard).toHaveBeenCalledOnce();
        expect(panel.isBusy()).toBe(true);
        gate.finish(false);
        await flush();
        expect(panel.isOpen()).toBe(true);
        expect(panel.isBusy()).toBe(false);
        panel.close();
        await flush();
        expect(closed).toHaveBeenCalledOnce();
        expect(panel.isOpen()).toBe(false);
    });

    it('a prevented DOM event still vetoes an async guard', async () => {
        const panel = open(type, {onBeforeClose:async () => true});
        panel.element.addEventListener('dm:' + type + ':beforeclose', e => e.preventDefault());
        panel.close();
        await flush();
        expect(panel.isOpen()).toBe(true);
    });

    it('recovers after a rejection and suppresses duplicate work', async () => {
        const error = vi.fn();
        const panel = open(type, {onActionError:error, errorText:'Try again'});
        const pending = panel.runAction(async () => { throw Error('internal'); }, true);
        const duplicate = vi.fn();
        expect(await panel.runAction(duplicate)).toBe(false);
        expect(await pending).toBe(false);
        expect(duplicate).not.toHaveBeenCalled();
        expect(error).toHaveBeenCalledOnce();
        const box = (panel.element.shadowRoot || panel.element).querySelector('[role=alert]');
        expect(box.textContent).toBe('Try again');
        expect(await panel.runAction(() => true, true)).toBe(true);
        expect(panel.isOpen()).toBe(false);
    });

    it('destroy invalidates pending work and cannot be vetoed', async () => {
        const gate = deferred();
        const panel = open(type, {onBeforeClose:() => false});
        const save = panel.runAction(() => gate.promise, true);
        panel.destroy();
        gate.finish(true);
        expect(await save).toBe(false);
        expect(panel.isOpen()).toBe(false);
        expect(panel.element.isConnected).toBe(false);
    });
});

it('retains the page lock until the last slideover closes, even out of order', () => {
    document.body.style.overflow = 'scroll';
    const a = open('slideover');
    const b = open('slideover');
    a.close();
    expect(document.body.style.overflow).toBe('hidden');
    b.close();
    expect(document.body.style.overflow).toBe('scroll');
});

it('reopening cancels old animation callbacks and repositioning keeps the panel visible', async () => {
    const shown = vi.fn(), closed = vi.fn();
    const p = open('slideover', {animation:true, animationDuration:100, onOpen:shown, onClosed:closed});
    p.close().open();
    await flush();
    expect(shown).toHaveBeenCalledOnce();
    expect(closed).not.toHaveBeenCalled();
    p.setPosition('bottom');
    expect(p.element.style.bottom).toBe('0px');
    expect(p.element.style.display).toBe('flex');
    expect(p._backdrop.style.opacity).toBe('1');
});

it('renders two schema forms in their own panels and awaits the selected save', async () => {
    const save = deferred();
    const a = open('slideover', {schema:{name:{type:'string'}}});
    const b = open('slideover', {schema:{email:{type:'email'}},closeOnSave:true,onSave:() => save.promise});
    await flush();
    expect(a.element.querySelector('[name=name]')).toBeTruthy();
    expect(b.element.querySelector('[name=email]')).toBeTruthy();
    b.element.querySelector('form').dispatchEvent(new Event('submit',{cancelable:true}));
    expect(b.isBusy()).toBe(true);
    save.finish(true);
    await flush();
    expect(b.isOpen()).toBe(false);
    expect(a.isOpen()).toBe(true);
});

it('resizes modals only when requested and clears the saved width', () => {
    expect(open('modal').element.shadowRoot.querySelector('[role=separator]')).toBeNull();
    const panel = open('modal',{resizable:true, resizeKey:'test-width', maxResizeSize:600});
    const handle = panel.element.shadowRoot.querySelector('[role=separator]');
    press('End',handle);
    expect(handle.getAttribute('aria-valuenow')).toBe('600');
    expect(localStorage.getItem('test-width')).toBe('600');
    panel.resetSize();
    expect(localStorage.getItem('test-width')).toBeNull();
});

it('showModal settles only after its async action and close guard have succeeded', async () => {
    const guard = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
    const action = vi.fn().mockResolvedValueOnce(false).mockResolvedValue(true);
    const result = vi.fn();
    const pending = E.showModal({animation:false,onBeforeClose:guard,buttons:[{id:'save',action,busyText:'Saving'}]}).then(result);
    const host = document.querySelector('.dm-modal');
    const button = host.shadowRoot.querySelector('[data-button-id]');
    button.click();
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe('Saving');
    await flush();
    expect(guard).not.toHaveBeenCalled();
    button.click();
    await flush();
    expect(result).not.toHaveBeenCalled();
    button.click();
    await pending;
    expect(result).toHaveBeenCalledWith('save');
    expect(host.isConnected).toBe(false);
});
