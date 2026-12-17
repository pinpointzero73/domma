export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const table = Domma.tables.create(find('.tl-target'), {
        data:Array.from({length:10000}, (_,i) => ({id:i+1, name:'Asset ' + (i+1), region:['East','West'][i%2]})),
        columns:[{key:'id',title:'ID',pinned:true,width:100},'name','region'],
        columnToggle:true, reorderable:true, resizable:true, persistSettings:true, storageKey:'assets-example',
        virtual:true, height:320, rowHeight:44
    });

    return () => table.destroy();
}
