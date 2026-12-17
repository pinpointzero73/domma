export function mount(root) {
    const status = $(root).find('[role="status"]')[0];
    const group = Domma.elements.buttonGroup($(root).find('.btn-group-segmented')[0], {
        named: true,
        onChange: value => { status.textContent = 'Current view - ' + value; }
    });
    const output = format => { status.textContent = 'Selected ' + format + ' for ' + group.getValue() + ' view'; };
    const action = Domma.elements.button($(root).find('.bl-export')[0], {
        icon: 'download',
        action: () => output('CSV'),
        menuLabel: 'Other export formats',
        menu: [
            {text: 'PDF', icon: 'file-text', value: 'PDF', description: 'For printing'},
            {text: 'JSON', icon: 'code', value: 'JSON', description: 'For applications'}
        ],
        onSelect: output
    });
    return () => { action.destroy(); group.destroy(); };
}
