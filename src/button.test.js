import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import Domma from './index.js';

const E = Domma.elements;
let el, instance;

beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '<button type="button" class="btn"><strong>Save</strong></button>';
    el = document.body.firstChild;
});
afterEach(() => {
    instance?.destroy();
    instance = null;
    document.body.replaceChildren();
    vi.useRealTimers();
});

describe('Button', () => {
    it('preserves original nodes and accessibility attributes through timed feedback', () => {
        const label = el.firstChild;
        el.setAttribute('aria-label', 'Save document');
        instance = E.button(el, {badge: 0, successText: 'Saved'});
        expect(E.get(el, 'button')).toBe(instance);
        instance.loading();
        expect(el.disabled).toBe(true);
        expect(el.getAttribute('aria-busy')).toBe('true');
        instance.badge(2).progress(120);
        expect(el.textContent).toBe('100%');
        instance.success();
        expect(el.textContent).toBe('Saved');
        expect(el.disabled).toBe(false);
        vi.advanceTimersByTime(1800);
        expect(el.firstChild).toBe(label);
        expect(el.textContent).toBe('Save2');
        expect(el.getAttribute('aria-label')).toBe('Save document');
        expect(el.hasAttribute('aria-busy')).toBe(false);
    });

    it('blocks repeat activation until the promise settles and handles rejection', async () => {
        const onError = vi.fn();
        const action = vi.fn().mockRejectedValue(new Error('offline'));
        instance = E.button(el, {action, onError});
        el.click();
        el.click();
        expect(instance.state).toBe('loading');
        expect(action).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(0);
        expect(instance.state).toBe('error');
        expect(onError).toHaveBeenCalledOnce();
    });

    it('does not apply an old result after reset', async () => {
        instance = E.button(el, {action: async () => true});
        el.click();
        instance.reset();
        await vi.advanceTimersByTimeAsync(0);
        expect(instance.state).toBe('idle');
    });

    it('requires confirmation even with a pre-existing handler and cancels on Escape', () => {
        const handler = vi.fn();
        el.addEventListener('click', handler);
        instance = E.button(el, {confirm: 'Really?'});
        el.click();
        expect(el.textContent).toBe('Really?');
        el.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'}));
        el.click();
        expect(handler).not.toHaveBeenCalled();
        el.click();
        el.click();
        expect(handler).toHaveBeenCalledOnce();
    });

    it('restores a disabled button after countdown and cleans up on destroy', () => {
        el.disabled = true;
        instance = E.button(el, {icon: 'star', badge: 5});
        instance.countdown(2);
        vi.advanceTimersByTime(1000);
        expect(el.textContent).toMatch(/1s/);
        vi.advanceTimersByTime(1000);
        expect(el.disabled).toBe(true);
        instance.loading().destroy();
        instance = null;
        expect(el.outerHTML).toContain('<strong>Save</strong></button>');
        expect(E.get(el, 'button')).toBeUndefined();
    });

    it('allows immediate toggle changes and guards aria-disabled links', () => {
        instance = E.button(el, {toggle: true});
        el.click();
        expect(el.getAttribute('aria-pressed')).toBe('true');
        el.click();
        expect(el.getAttribute('aria-pressed')).toBe('false');
        el.setAttribute('aria-disabled', 'true');
        el.click();
        expect(el.getAttribute('aria-pressed')).toBe('false');
    });

    it('uses a separate navbar trigger, treats labels as plain text and tears it down', () => {
        const action = vi.fn(), onSelect = vi.fn();
        instance = E.button(el, {action, onSelect, menu: [{text: '<b>Copy</b>', value: 'copy'}]});
        const trigger = document.querySelector('.navbar-dropdown-toggle');
        trigger.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown'}));
        expect(document.activeElement.textContent).toBe('<b>Copy</b>');
        expect(document.querySelector('b')).toBeNull();
        document.activeElement.click();
        expect(action).not.toHaveBeenCalled();
        expect(onSelect).toHaveBeenCalledWith('copy');
        expect(document.activeElement).toBe(trigger);
        instance.destroy();
        instance = null;
        expect(document.body.firstChild).toBe(el);
        expect(document.querySelector('.navbar')).toBeNull();
    });
});

describe('ButtonGroup', () => {
    function mount(options = {}) {
        document.body.innerHTML = '<div class="btn-group"><button class="btn active" data-value="a">A</button><button class="btn" disabled data-value="b">B</button><button class="btn" data-value="c">C</button></div>';
        instance = E.buttonGroup('.btn-group', options);
        return instance.buttons;
    }
    it('emits once for real changes and never activates two options in single mode', () => {
        const onChange = vi.fn();
        const [a, b, c] = mount({onChange, notifyOnSet: true});
        instance.setValue([0, 2]);
        a.click();
        instance.toggle(1);
        expect(onChange).not.toHaveBeenCalled();
        instance.setValue(2);
        expect(onChange).toHaveBeenCalledWith(2, -1, null);
        expect(c.getAttribute('aria-pressed')).toBe('true');
        expect(b.getAttribute('aria-pressed')).toBe('false');
        expect(a.getAttribute('aria-pressed')).toBe('false');
    });
    it('keeps numeric setValue silent by default and still updates aria-pressed', () => {
        const onChange = vi.fn();
        const [, , c] = mount({onChange});
        instance.setValue(2);
        expect(instance.getValue()).toBe(2);
        expect(c.getAttribute('aria-pressed')).toBe('true');
        expect(onChange).not.toHaveBeenCalled();
    });
    it('moves focus past disabled controls and supports named values', () => {
        const [a, , c] = mount({named: true});
        a.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight'}));
        expect(document.activeElement).toBe(c);
        expect(instance.getValue()).toBe('c');
        instance.setValue('a');
        expect(instance.getActive()).toBe(a);
        c.setAttribute('aria-disabled', 'true');
        c.click();
        expect(instance.getValue()).toBe('a');
    });
    it('multiple mode moves focus independently and skips disabled options', () => {
        const [a, , c] = mount({mode: 'multiple', named: true});
        a.dispatchEvent(new KeyboardEvent('keydown', {key: 'End'}));
        expect(document.activeElement).toBe(c);
        expect(instance.getValue()).toEqual(['a']);
        instance.selectAll();
        expect(instance.getValue()).toEqual(['a', 'c']);
        instance.toggle('c');
        expect(instance.getValue()).toEqual(['a']);
    });
});

it('destroyAll unwires a split action and leaves independent host changes intact', () => {
    E.button(el, {menu: [{text: 'PDF', value: 'pdf'}]}).loading();
    el.classList.add('host-change');
    el.style.color = 'red';
    E.destroyAll();
    expect(E.get(el)).toBeUndefined();
    expect(el.classList.contains('host-change')).toBe(true);
    expect(el.style.color).toBe('red');
    expect(document.querySelector('.btn-split')).toBeNull();
    expect(el.textContent).toBe('Save');
});

it('keeps split actions independent of a surrounding multi-select toolbar', () => {
    el.insertAdjacentHTML('beforebegin', '<button class="btn" type="button">Bold</button>');
    const split = E.button(el, {menu: [{text: 'Print', value: 'print'}]});
    instance = E.buttonGroup(document.body, {mode: 'multiple'});
    expect(instance.buttons).toHaveLength(1);
    instance.selectAll();
    expect(instance.getValue()).toEqual([0]);
    expect(el.hasAttribute('aria-pressed')).toBe(false);
    split.destroy();
});
