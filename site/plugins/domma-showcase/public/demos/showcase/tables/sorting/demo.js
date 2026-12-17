export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const data = ['Frontend developer', 'DevOps engineer', 'QA analyst', 'Data engineer', 'Java developer', 'Cloud architect'].map((role, i) => ({
        id: i + 1, role, location: ['Leeds', 'London', 'Remote'][i % 3],
        salary: [55000, 80000, 45000, 67000, 74000, 96000][i], active: i !== 3
    }));
    const table = Domma.tables.create(find('.tl-target'), {
        data, columns: ['role', 'location', 'salary'], multiSort: true,
        defaultSort: {column:'salary', direction:'desc'}, pagination:false, mobileCards:true
    });

    return () => table.destroy();
}
