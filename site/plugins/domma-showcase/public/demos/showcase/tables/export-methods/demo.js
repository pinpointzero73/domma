export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const data = ['Frontend developer', 'DevOps engineer', 'QA analyst', 'Data engineer', 'Java developer', 'Cloud architect'].map((role, i) => ({
        id: i + 1, role, location: ['Leeds', 'London', 'Remote'][i % 3],
        salary: [55000, 80000, 45000, 67000, 74000, 96000][i], active: i !== 3
    }));
    const table = Domma.tables.create(find('.tl-target'), {
        data, columns:['role','salary'], selectable:true, selectionMode:'multiple', pageSize:3,
        pageSizeOptions:[3,6], exportPanel:true, exportScopes:true, printable:true, mobileCards:true,
        exportOptions:['csv','json','excel','xlsx']
    });

    return () => table.destroy();
}
