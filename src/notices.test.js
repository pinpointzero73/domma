import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import Domma from './index.js';

const E = Domma.elements;
const Desktop = E.notification().constructor;
const supported = Desktop.isSupported;
const permission = Desktop.permission;
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    Desktop.closeAll();
    E.toast.closeAll();
    vi.runAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Object.assign(Desktop, {isSupported: supported, permission});
    document.body.replaceChildren();
});

it('bounds invalid limits and promotes waiting messages in order', () => {
    const options = {maxToasts: 0, queue: true};
    const [a,b,c] = ['a','b','c'].map(m => E.toast(m, options));
    expect(b.isQueued()).toBe(true);
    a.close();
    expect(b.isVisible()).toBe(true);
    expect(c.isQueued()).toBe(true);
    E.toast.closeAll();
    expect(c.isQueued() || c.isVisible()).toBe(false);
});

it('coalesces waiting text without absorbing actions or HTML', () => {
    const a = E.toast('one');
    const config = {groupKey:'upload', maxToasts:1, queue:true};
    const b = E.toast('two',config);
    expect(E.toast('three', config)).toBe(b);
    expect(b.getCount()).toBe(2);
    expect(E.toast('action',{...config,action:{label:'undo'}})).not.toBe(b);
    expect(E.toast('html',{...config,html:true})).not.toBe(b);
    a.destroy();
    expect(b.element.textContent).toContain('three ×2');
});

it('keeps task progress independent of countdown and cancelled exits', () => {
    const t = E.toast('Upload',{duration:0}).setProgress(150).close().open();
    vi.advanceTimersByTime(600);
    expect(t.element.isConnected).toBe(true);
    expect(t.element.querySelector('[role=progressbar]').getAttribute('aria-valuenow')).toBe('100');
});

it('does not resume until hover and focus have both left', () => {
    const t = E.toast('Undo',{duration:100});
    t.element.dispatchEvent(new Event('mouseenter'));
    const button = t.element.querySelector('button');
    button.focus();
    t.element.dispatchEvent(new Event('mouseleave'));
    vi.advanceTimersByTime(500);
    expect(t.isVisible()).toBe(true);
    button.blur();
    vi.advanceTimersByTime(101);
    expect(t.isVisible()).toBe(false);
});

it('uses a plain text fallback without prompting', async () => {
    Desktop.isSupported = true;
    const requestPermission = vi.fn();
    vi.stubGlobal('Notification', {permission:'default', requestPermission});
    const note = await E.notification({fallback:true, requestPermission:false, body:'<b>hi</b>'}).show();
    expect(requestPermission).not.toHaveBeenCalled();
    expect(document.body.textContent).toContain('<b>hi</b>');
    Desktop.closeAll();
    expect(note.isShown()).toBe(false);
});

it('cancels a pending permission request on closeAll', async () => {
    Desktop.isSupported = true;
    const Native = vi.fn();
    vi.stubGlobal('Notification', Object.assign(Native, {permission:'default', requestPermission:async () => 'granted'}));
    const pending = E.notification().show();
    Desktop.closeAll();
    await pending;
    expect(Native).not.toHaveBeenCalled();
});

it('ignores a stale native close after reopening', async () => {
    Desktop.isSupported = true;
    vi.stubGlobal('Notification', class {static permission='granted'; close() {}});
    const note = await E.notification().show();
    const first = note.notification;
    await note.close().show();
    first.onclose(new Event('close'));
    expect(note.isShown()).toBe(true);
    note.notification.onerror(new Event('error'));
    expect(Desktop._instances).toHaveLength(0);
});
