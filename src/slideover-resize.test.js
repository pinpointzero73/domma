import {afterEach,describe,expect,it,vi} from 'vitest';
import Domma from './index.js';
const E=Domma.elements,panels=[];let serial=0;
const make=options=>{const p=E.slideover({title:'Resize test '+serial++,size:'400px',animation:false,...options});panels.push(p);p.open();return p;};
const press=(el,key)=>el.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
afterEach(()=>{for(const p of panels.splice(0))p.destroy();vi.restoreAllMocks();});
describe('native slideover resizing',()=>{
 it.each(['left','right','top','bottom'])('offers an accessible resize edge for %s panels',position=>{
  const p=make({position}),h=p.element.querySelector('.dm-slideover-resize-handle');
  expect(h).not.toBeNull();expect(h.getAttribute('aria-orientation')).toBe(['left','right'].includes(position)?'vertical':'horizontal');
  const axis=['left','right'].includes(position)?'width':'height',before=parseFloat(p.element.style[axis]);
  press(h,['left','right'].includes(position)?(position==='right'?'ArrowLeft':'ArrowRight'):(position==='bottom'?'ArrowUp':'ArrowDown'));
  expect(parseFloat(p.element.style[axis])).toBe(before+32);
 });
 it('clamps to the viewport and restores preferred width after the viewport grows',()=>{
  const p=make(),h=p.element.querySelector('.dm-slideover-resize-handle');press(h,'End');const wanted=parseFloat(p.element.style.width);
  const original=window.innerWidth;vi.stubGlobal('innerWidth',320);window.dispatchEvent(new Event('resize'));expect(parseFloat(p.element.style.width)).toBe(320);
  vi.stubGlobal('innerWidth',original);window.dispatchEvent(new Event('resize'));expect(parseFloat(p.element.style.width)).toBe(wanted);vi.unstubAllGlobals();
 });
 it('overrides fixed host theme limits while resizing and releases owned bounds on destroy',()=>{
  const p=make(),h=p.element.querySelector('.dm-slideover-resize-handle');const theme=document.createElement('style');theme.textContent='.dm-slideover{min-width:576px!important;max-width:640px!important}';document.head.append(theme);
  press(h,'Home');expect(getComputedStyle(p.element).minWidth).toBe('280px');expect(p.element.style.width).toBe('280px');p.destroy();expect(p.element.style.minWidth).toBe('');expect(p.element.style.maxWidth).toBe('');theme.remove();
 });
 it('remembers sizes between instances and supports opt-out',()=>{
  const resizeKey='native-size-test-'+serial++,first=make({resizeKey});press(first.element.querySelector('.dm-slideover-resize-handle'),'ArrowLeft');const size=first.element.style.width;first.destroy();
  const next=make({resizeKey});expect(next.element.style.width).toBe(size);expect(make({resizable:false}).element.querySelector('.dm-slideover-resize-handle')).toBeNull();
 });
 it('handles pointer drag, explicit size changes, orientation changes and cleanup',()=>{
  const p=make(),h=p.element.querySelector('.dm-slideover-resize-handle');
  h.dispatchEvent(new MouseEvent('pointerdown',{button:0,clientX:600,bubbles:true}));h.dispatchEvent(new MouseEvent('pointermove',{clientX:500,bubbles:true}));h.dispatchEvent(new MouseEvent('pointerup',{clientX:500,bubbles:true}));expect(p.element.style.width).toBe('500px');
  p.setSize('600px');expect(p.element.style.width).toBe('600px');p.setPosition('bottom');expect(p.element.querySelector('.dm-slideover-resize-handle').getAttribute('aria-orientation')).toBe('horizontal');
  p.destroy();expect(p.element.querySelector('.dm-slideover-resize-handle')).toBeNull();
 });
});
