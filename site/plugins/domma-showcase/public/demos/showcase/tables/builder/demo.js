export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const data = ['Frontend developer', 'DevOps engineer', 'QA analyst', 'Data engineer', 'Java developer', 'Cloud architect'].map((role, i) => ({
        id: i + 1, role, location: ['Leeds', 'London', 'Remote'][i % 3],
        salary: [55000, 80000, 45000, 67000, 74000, 96000][i], active: i !== 3
    }));
    const controls = find('.tl-controls');
    const code = find('code');
    const copy = find('.tl-copy');
    const field = key => find('[name="' + key + '"]');
    const enabled = key => field(key).checked;
    let table;
    function render() {
        const selection = field('selection').value;
        const size = Number(field('size').value);
        const editable = enabled('edit');
        const options = {
            data,
            columns: [
                {key: 'role', title: 'Role', pinned: enabled('pin'), editable},
                {key: 'location', title: 'Location', editor: 'select', filterOptions: ['Leeds', 'London', 'Remote'], editable},
                {key: 'salary', title: 'Salary (£)', editor: 'number', editable},
                {key: 'active', title: 'Active', editor: 'checkbox', editable}
            ].filter(col => col.key === 'role' || enabled(col.key)),
            density: field('density').value, striped: enabled('stripe'),
            selectable: selection !== 'off', selectionMode: selection === 'single' ? 'single' : 'multiple',
            pagination: !!size, pageSize: size || 10, pageSizeOptions: [5, 10],
            filterPanel: enabled('filters'), highlight: true, reorderable: true, resizable: true,
            editable, editMode: 'manual', mobileCards: enabled('cards'),
            exportPanel: enabled('export'), exportOptions: ['csv', 'json', 'xlsx'], exportScopes: true
        };
        table?.destroy();
        table = Domma.tables.create(find('.tl-target'), options);
        code.textContent = "// Add <div id=jobs></div> to your page." + String.fromCharCode(10) +
            "const table = Domma.tables.create('#jobs', " + JSON.stringify(options, null, 2) + ");";
        copy.textContent = 'Copy code';
    }
    const copyCode = async () => {
        try {
            if (!await Domma.utils.copyToClipboard(code.textContent)) throw new Error();
            copy.textContent = 'Copied';
        } catch { copy.textContent = 'Copy unavailable - select the code below'; }
    };
    $(controls).on('change', render);
    $(copy).on('click', copyCode);
    render();
    return () => {
        $(controls).off('change', render);
        $(copy).off('click', copyCode);
        table.destroy();
    };
}
