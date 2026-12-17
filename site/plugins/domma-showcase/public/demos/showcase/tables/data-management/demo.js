export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const table = Domma.tables.create(find('.tl-target'), {
        data: [{id:1, item:'Hosting', units:0}, {id:2, item:'Domains', units:4}],
        columns:[{key:'item',title:'Item',editable:true},
            {key:'units',title:'Units',editor:'number',editable:true,aggregate:'sum',
                validate:value => Number.isInteger(value) && value >= 0 || 'Enter a whole number of zero or more'}],
        pagination:false, searchable:false, editable:true, editMode:'manual', mobileCards:true
    });

    return () => table.destroy();
}
