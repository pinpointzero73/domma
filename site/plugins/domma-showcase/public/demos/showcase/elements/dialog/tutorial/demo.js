export function mount(root) {
    const button = $(root).find('#tutorial-delete');
    const report = $(root).find('#tutorial-result p');
    const open = async () => {
        const confirmed = await E.confirm('Remove the sample item?', {
            title:'Delete item', confirmPhrase:'DELETE', danger:true, confirmText:'Delete'
        });
        report.text(confirmed ? 'Deletion confirmed. No data changed.' : 'Deletion cancelled.');
    };
    button.on('click', open);
    return () => button.off('click', open);
}
