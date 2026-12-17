export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const controls = find('.fl-options');
    const status = find('.fl-result');
    const code = find('code');
    const copy = find('.fl-copy');
    const field = name => find('.fl-options [name="' + name + '"]');
    let form;
    function build() {
        const choice = field('choice').value;
        const multiple = field('multi').checked;
        const clear = field('clear').checked;
        const schema = {
            name: {label:'Full name', required:true, formConfig:{clear}},
            email: {type:'email', label:'Email address', required:true, formConfig:{clear}},
            skills: {
                label:'Areas of interest',
                type:choice === 'cards' ? 'card-dropdown' : choice === 'chooser' ? 'chooser' : multiple ? 'multiselect' : 'select',
                multiple, required:true, columns:1,
                options:[
                    {value:'web', label:'Web development', icon:'code', description:'Frontend and backend'},
                    {value:'cloud', label:'Cloud infrastructure', icon:'cloud', description:'Platforms and automation'},
                    {value:'data', label:'Data engineering', icon:'database', description:'Analytics and pipelines'}
                ],
                formConfig:{placeholder:'Choose interests', tiles:'rainbow'}
            },
            phone: {type:'tel', label:'Phone (optional)', formConfig:{clear,
                ...(field('phone').checked ? {mask:'##### ### ###', helperText:'11 digits, e.g. 07700 900 123'} : {})}}
        };
        const options = {
            layout:field('layout').value, columns:2, labelPosition:field('labels').value,
            validationMode:field('mode').value, errorSummary:field('summary').checked,
            submitText:'Preview values', resetText:'Reset'
        };
        form?.destroy();
        status.textContent = '';
        form = Domma.forms.create(schema, {}, {...options,
            onSubmit:data => { status.textContent = JSON.stringify(data, null, 2); },
            onValidationError:() => { status.textContent = ''; }
        });
        form.renderTo(find('.fl-form'));
        code.textContent = [
            '// Add <div id="profile"></div> to your page.',
            'const schema = ' + JSON.stringify(schema, null, 2) + ';',
            'const options = ' + JSON.stringify(options, null, 2) + ';',
            'options.onSubmit = data => console.log(data);',
            "Domma.forms.render('#profile', schema, {}, options);"
        ].join('\n');
        copy.textContent = 'Copy code';
    }
    const copyCode = async () => {
        try {
            if (await Domma.utils.copyToClipboard(code.textContent)) {
                copy.textContent = 'Copied';
                return;
            }
        } catch { /* The example remains selectable. */ }
        copy.textContent = 'Select the code below to copy';
    };
    const reset = () => { status.textContent = ''; };
    $(controls).on('change', build);
    $(copy).on('click', copyCode);
    $(root).on('click', '[data-action="reset"]', reset);
    build();
    return () => {
        $(controls).off('change', build);
        $(copy).off('click', copyCode);
        $(root).off('click', reset);
        form.destroy();
    };
}
