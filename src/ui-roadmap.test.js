import {afterEach, expect, it, vi} from 'vitest';
import Domma from './index.js';

const E = Domma.elements;
const instances = [];
function mount(name, options = {}, tag = 'div') {
    const host = document.createElement(tag);
    document.body.appendChild(host);
    const instance = E[name](host, options);
    instances.push(instance);
    return instance;
}
afterEach(() => {
    instances.splice(0).forEach(instance => instance.destroy());
    document.body.replaceChildren();
    localStorage.clear();
});

it('keeps moved card nodes and action focus intact', () => {
    const run = vi.fn();
    const settings = {title:'Report', content:'Sample', collapsible:true, reorderable:true,
        resizable:true, actions:[{label:'Refresh', onClick:run}]};
    const a = mount('card', settings);
    const b = mount('card', settings);
    const buttons = b.element.querySelectorAll('button');
    buttons[0].focus();
    buttons[0].click();
    expect(b.element.nextElementSibling).toBe(a.element);
    expect(document.activeElement).toBe(buttons[0]);
    buttons[2].click();
    expect(run).toHaveBeenCalledWith(b);
    expect(b.isCollapsed()).toBe(false);
    b.resize(230);
    expect(b.element.style.getPropertyValue('--dm-panel-height')).toBe('230px');
});

it('respects a stored expanded card despite the initial collapsed option', () => {
    const settings = {persistKey:'panel-test', collapsible:true, collapsed:true};
    mount('card', settings).expand();
    expect(mount('card', settings).isCollapsed()).toBe(false);
});

const items = [{text:'Work', items:[{text:'Inbox',section:'inbox'}]}, {text:'Home',section:'home'}];
it('updates sidebar items without duplicating handlers and reveals active links', () => {
    const click = vi.fn(e => e);
    const s = mount('sidebar', {items, activeSection:'inbox', revealActive:true});
    s.on('itemclick', click);
    s.setItems(items).setItems(items);
    expect(s.element.querySelector('button').getAttribute('aria-expanded')).toBe('true');
    s.element.querySelector('[aria-current]').click();
    expect(click).toHaveBeenCalledOnce();
});

it('filters and persists pinned links by section across reordering', () => {
    const config = {items, favourites:true, favouritesKey:'f-test'};
    const s = mount('sidebar',config);
    s.element.querySelector('.dm-favourite').click();
    s.setItems([...items].reverse());
    s.element.querySelector('.dm-favourite-filter').click();
    expect(s.element.querySelector('[data-section="home"]').parentNode.hidden).toBe(true);
    expect(mount('sidebar', config).getFavourites()).toEqual(['inbox']);
});

it('marks the active navbar item for assistive technology', () => {
    const nav = mount('navbar',{items:[{text:'Work',url:'#work'},{text:'News',url:'#news'}]});
    nav.setActive(1);
    expect(nav.element.querySelector('[aria-current=page]').textContent).toBe('News');
});

it('keeps progress through updates and hides after all tasks settle', async () => {
    const loader = mount('loader',{visible:false});
    let resolve;
    const pending = loader.track(new Promise(done => { resolve = done; }));
    loader.setProgress(56).setText('Report');
    await expect(loader.track(Promise.reject(Error('offline')))).rejects.toThrow('offline');
    expect(loader.isVisible()).toBe(true);
    expect(loader.element.querySelector('progress').value).toBe(56);
    resolve(42);
    expect(await pending).toBe(42);
    expect(loader.isVisible()).toBe(false);
    loader.setProgress(null);
    expect(loader.element.querySelector('progress')).toBeNull();
});

it('blocks late skeleton replacements after the current task has finished', () => {
    const old = E.skeleton(document.body);
    E.skeleton(document.body).replace('new');
    old.replace('old');
    expect(document.body.textContent).toBe('new');
});

it('orders range endpoints and rejects disabled endpoints', () => {
    const dp = mount('datePicker',{range:true, min:'2026-03-10', disabledDates:d => d.getDate() === 15},'input');
    dp.setRange('2026-03-13','2026-03-11');
    dp.setRange('2026-03-01','2026-03-21');
    dp.setRange('2026-03-11','2026-03-15');
    expect(dp.getRange()).toEqual({start:'2026-03-11',end:'2026-03-13'});
    expect(dp.element.value).toBe('2026-03-11 / 2026-03-13');
    dp.clear();
    expect(dp.getRange()).toEqual({start:'',end:''});
});

it('offers localised month labels and preset ranges without reopening after selection', () => {
    const dp = mount('datePicker',{range:true,locale:'fr-FR',
        presets:[{label:'Trip',start:'2026-01-19',end:'2026-01-23'}]},'input');
    dp.open();
    expect(document.querySelector('.dm-datepicker-select option').textContent).toBe('janvier');
    document.querySelector('.dm-datepicker-action').click();
    expect(dp.getRange().end).toBe('2026-01-23');
    expect(dp.isOpen()).toBe(false);
    expect(document.activeElement).toBe(dp.element);
});

it('keeps keyboard navigation inside the next month from January 31', () => {
    const dp = mount('datePicker',{value:'2026-01-31'},'input');
    dp.open();
    document.querySelector('.dm-datepicker-day[tabindex="0"]').dispatchEvent(new KeyboardEvent('keydown',{key:'PageDown',bubbles:true}));
    expect(document.activeElement.dataset.dmDate).toBe('2026-02-28');
});

it('keeps time constraints and restores the original field on teardown', () => {
    const change = vi.fn();
    const time = mount('timePicker',{min:'08:00',max:'16:00',step:900,presets:['09:00'],onChange:change},'input');
    time.setValue('09:30').setValue('09:31').setValue('17:00');
    expect(time.getValue()).toBe('09:30');
    expect(change).toHaveBeenCalledOnce();
    expect(time.element.list.options).toHaveLength(1);
    time.destroy();
    expect(time.element.type).toBe('text');
    expect(document.querySelector('datalist')).toBeNull();
});

it('enters an already open grid and skips disabled dates with the keyboard', () => {
    const dp = mount('datePicker',{value:'2026-03-06',disabledDates:d => [6,0].includes(d.getDay())},'input');
    const press = key => document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
    dp.element.focus();
    press('ArrowDown');
    expect(document.activeElement.dataset.dmDate).toBe('2026-03-06');
    press('ArrowRight');
    expect(document.activeElement.dataset.dmDate).toBe('2026-03-09');
    press('Escape');
    expect(document.activeElement).toBe(dp.element);
    expect(dp.isOpen()).toBe(false);
});
