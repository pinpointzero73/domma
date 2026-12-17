export function mount(root) {
    const status = $(root).find('.fl-result')[0];
    const schema = {
        arrangement: {
            type:'select', label:'Working pattern', required:true,
            formConfig:{dropdown:'cards', placeholder:'Choose a pattern'},
            options:[
                {value:'remote', label:'Remote', icon:'home', description:'Work from home'},
                {value:'hybrid', label:'Hybrid', icon:'calendar', description:'Split your week'},
                {value:'office', label:'Office', icon:'map-pin', description:'Work on site'}
            ]
        },
        contract: {
            type:'card-dropdown', label:'Contract types', multiple:true, required:true,
            options:['permanent','contract','temporary'],
            formConfig:{placeholder:'Choose one or more'}
        },
        location: {
            label:'Office city', required:true,
            formConfig:{visibleWhen: values => ['office','hybrid'].includes(values.arrangement)}
        }
    };
    const form = Domma.forms.create(schema, {}, {
        layout:'grid', errorSummary:true, submitText:'Preview job alert',
        onSubmit: data => { status.textContent = JSON.stringify(data, null, 2); },
        onValidationError: () => { status.textContent = ''; }
    });
    form.renderTo($(root).find('.fl-form')[0]);
    return () => form.destroy();
}
