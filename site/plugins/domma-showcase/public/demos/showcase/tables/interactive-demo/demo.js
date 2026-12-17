export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const table = Domma.tables.create(find('.tl-target'), {
        data: ['Amina Shah', 'Alex Reed', 'Sam Jones', 'Lara Wood', 'Lee King'].map((name, i) => ({
            id: i + 1, name, stage: ['Lead','Trial','Customer'][i % 3], joined: '2026-10-0' + (i + 1)
        })),
        columns: [{key:'name', title:'Contact'}, {key:'stage', title:'Stage', filterOptions:['Lead','Trial','Customer']},
            {key:'joined', title:'Joined', editor:'date'}],
        filterPanel: true, highlight: true, savedViews: true, storageKey: 'crm-example',
        mobileCards: true, pagination: false, contextMenu: true,
        detail: row => row.name + ' joined on ' + row.joined,
        rowActions: [{label:'Convert to customer', action: ([row], t) => t.updateRowById(row.id, {stage:'Customer'})}]
    });

    return () => table.destroy();
}
