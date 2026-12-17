export function mount(root) {
    const result = $(root).find('.fl-result')[0];
    const form = Domma.forms.create({
        score: {type:'rating', label:'Rate the event', required:true},
        suggestions: {type:'repeater', label:'How could we improve the next event?'}
    }, {}, {
        errorSummary:true, submitText:'Preview feedback',
        onSubmit: data => { result.textContent = JSON.stringify(data, null, 2); }
    });
    form.renderTo($(root).find('.fl-form')[0]);
    return () => form.destroy();
}
