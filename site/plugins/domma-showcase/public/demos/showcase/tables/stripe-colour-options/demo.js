export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const table = Domma.tables.create(find('.tl-target'), {
        data:[{team:'Design',cost:120},{team:'Support',cost:305},{team:'Design',cost:72},{team:'Support',cost:215}],
        columns:['team',{key:'cost',title:'Cost (£)',aggregate:'sum'}],
        groupBy:'team', evenRowColor:'light', oddRowColor:'info-tint', pagination:false, searchable:false
    });

    return () => table.destroy();
}
