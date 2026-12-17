export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const orders = Array.from({length:83}, (_, i) => ({order:i+101, status:i%2 ? 'Paid' : 'Pending'}));
    const table = Domma.tables.create(find('.tl-target'), {
        columns: ['order', 'status'], pageSize: 5, pageSizeOptions: [5, 10, 25],
        async dataSource({page, pageSize, search, sorts, signal}) {
            await new Promise(resolve => setTimeout(resolve, 220));
            signal.throwIfAborted();
            const rows = orders.filter(row => JSON.stringify(row).toLowerCase().includes(search.toLowerCase()));
            const sort = sorts[0];
            if (sort) rows.sort((a,b) => String(a[sort.column]).localeCompare(String(b[sort.column]), 'en', {numeric:true}) * (sort.direction === 'asc' ? 1 : -1));
            return {rows:rows.slice((page - 1) * pageSize, page * pageSize), total:rows.length};
        }
    });

    return () => table.destroy();
}
