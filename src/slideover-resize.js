// Shared by every native slideover, including panels created outside E.slideover.
export function attachSlideoverResize(panel,getOptions) {
    const options=getOptions();
    if(options.resizable===false||options.resizable==='false')return null;
    const abort=new AbortController(),handle=document.createElement('div');
    let preferred=null,drag=null;
    const axis=()=>['left','right'].includes(getOptions().position)?'width':'height';
    const dimension=axis(),original={value:panel.style.getPropertyValue(dimension),priority:panel.style.getPropertyPriority(dimension),minValue:panel.style.getPropertyValue('min-'+dimension),minPriority:panel.style.getPropertyPriority('min-'+dimension),maxValue:panel.style.getPropertyValue('max-'+dimension),maxPriority:panel.style.getPropertyPriority('max-'+dimension)};
    const key=options.resizeKey||`domma:slideover-size:${location.pathname}:${options.title||panel.id||'panel'}:${options.position}`;
    const storage=()=>globalThis.Domma?.storage||globalThis.S;
    const read=()=>{try{return storage()?.get?storage().get(key):JSON.parse(localStorage.getItem(key));}catch{return null;}};
    const saved=read();if(typeof saved==='number'&&Number.isFinite(saved)&&saved>0)preferred=saved;
    const save=()=>{try{if(storage()?.set)storage().set(key,preferred);else localStorage.setItem(key,JSON.stringify(preferred));}catch{}};
    const limits=()=>{const viewport=dimension==='width'?innerWidth:innerHeight,max=Math.max(1,Math.min(viewport,Number(getOptions().maxResizeSize)||viewport)),min=Math.min(max,Math.max(1,Number(getOptions().minResizeSize)||(dimension==='width'?280:160)));return {min,max};};
    const measure=()=>panel.getBoundingClientRect()[dimension]||parseFloat(getComputedStyle(panel)[dimension])||((dimension==='width'?innerWidth:innerHeight)*.75);
    const apply=()=>{const {min,max}=limits(),size=Math.round(Math.max(min,Math.min(max,preferred??measure())));panel.style.setProperty('min-'+dimension,min+'px','important');panel.style.setProperty('max-'+dimension,max+'px','important');panel.style.setProperty(dimension,size+'px','important');handle.setAttribute('aria-valuemin',String(min));handle.setAttribute('aria-valuemax',String(max));handle.setAttribute('aria-valuenow',String(size));handle.setAttribute('aria-valuetext',`${size} pixels ${dimension==='width'?'wide':'high'}`);};
    handle.className='dm-slideover-resize-handle';handle.tabIndex=0;handle.setAttribute('role','separator');handle.setAttribute('aria-orientation',dimension==='width'?'vertical':'horizontal');handle.setAttribute('aria-label',`Resize ${options.title||'panel'}`);if(panel.id)handle.setAttribute('aria-controls',panel.id);handle.title='Drag to resize. Use arrow keys, Home or End. Double-click to reset.';handle.dataset.edge=options.position;
    if(!document.getElementById('dm-slideover-resize-styles')){const style=document.createElement('style');style.id='dm-slideover-resize-styles';style.textContent='.dm-slideover-resize-handle{position:absolute;z-index:3;touch-action:none}.dm-slideover-resize-handle[data-edge=right],.dm-slideover-resize-handle[data-edge=left]{top:0;bottom:0;width:14px;cursor:ew-resize}.dm-slideover-resize-handle[data-edge=right]{left:0}.dm-slideover-resize-handle[data-edge=left]{right:0}.dm-slideover-resize-handle[data-edge=top],.dm-slideover-resize-handle[data-edge=bottom]{left:0;right:0;height:14px;cursor:ns-resize}.dm-slideover-resize-handle[data-edge=top]{bottom:0}.dm-slideover-resize-handle[data-edge=bottom]{top:0}.dm-slideover-resize-handle::after{content:"";position:absolute;border-radius:8px;background:var(--dm-text-muted,#64748b);opacity:.65}.dm-slideover-resize-handle[data-edge=left]::after,.dm-slideover-resize-handle[data-edge=right]::after{width:4px;height:48px;top:calc(50% - 24px);left:5px}.dm-slideover-resize-handle[data-edge=top]::after,.dm-slideover-resize-handle[data-edge=bottom]::after{height:4px;width:48px;left:calc(50% - 24px);top:5px}.dm-slideover-resize-handle:focus-visible{outline:3px solid var(--dm-primary,#2563eb);outline-offset:-3px}.dm-slideover.dm-slideover-resizing{transition:none!important;user-select:none}';document.head.append(style);}
    panel.append(handle);
    const on=(node,type,fn)=>node.addEventListener(type,fn,{signal:abort.signal});
    const finish=event=>{if(!drag||(event?.pointerId!==undefined&&event.pointerId!==drag.id))return;const id=drag.id;drag=null;panel.classList.remove('dm-slideover-resizing');if(handle.hasPointerCapture?.(id))handle.releasePointerCapture(id);save();};
    const clear=()=>{finish();preferred=null;panel.style.setProperty(dimension,original.value,original.priority);try{if(storage()?.remove)storage().remove(key);else localStorage.removeItem(key);}catch{}};
    const point=e=>dimension==='width'?e.clientX:e.clientY;
    const sign=()=>['right','bottom'].includes(getOptions().position)?-1:1;
    on(handle,'pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drag={id:e.pointerId,start:point(e),size:measure()};handle.setPointerCapture?.(e.pointerId);panel.classList.add('dm-slideover-resizing');});
    on(handle,'pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const {min,max}=limits();preferred=Math.max(min,Math.min(max,drag.size+(point(e)-drag.start)*sign()));apply();});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])on(handle,event,finish);
    on(handle,'keydown',e=>{const keys=dimension==='width'?['ArrowLeft','ArrowRight']:['ArrowUp','ArrowDown'];if(![...keys,'Home','End'].includes(e.key))return;e.preventDefault();e.stopPropagation();const {min,max}=limits(),step=(e.shiftKey?96:32)*sign()*(e.key===keys[0]?-1:1);preferred=e.key==='Home'?min:e.key==='End'?max:Math.max(min,Math.min(max,measure()+step));panel.classList.add('dm-slideover-resizing');apply();void panel.offsetWidth;panel.classList.remove('dm-slideover-resizing');save();});
    on(handle,'dblclick',()=>{clear();apply();});
    on(window,'resize',()=>{if(panel.style.display!=='none')apply();});
    return {apply,cancel:finish,clear,destroy(){finish();abort.abort();handle.remove();panel.style.setProperty(dimension,original.value,original.priority);panel.style.setProperty('min-'+dimension,original.minValue,original.minPriority);panel.style.setProperty('max-'+dimension,original.maxValue,original.maxPriority);}};
}
