export function mount(root) {
    const status = $(root).find('.fl-result')[0];
    const steps = [
        {title:'Choose a plan', fields:{
            plan:{type:'card-dropdown', label:'Plan', options:['starter','team','business'], required:true},
            updates:{type:'checkbox', label:'Send release updates'}
        }},
        {title:'Create an account', fields:{
            password:{type:'password',label:'Sample password',required:true,minLength:8,
                formConfig:{strength:true,reveal:true,autocomplete:'new-password',helperText:'Use a made-up value for this demo.'}},
            repeat:{type:'password',label:'Repeat password',required:true,
                formConfig:{reveal:true,autocomplete:'new-password'},
                validate:(value, data) => value === data.password || 'Passwords must match'}
        }}
    ];
    const wizard = Domma.forms.wizard($(root).find('.fl-steps')[0], {
        schema:{steps}, errorSummary:true, finishText:'Check details',
        onStepChange:() => { status.textContent = ''; },
        onValidation:() => { status.textContent = ''; },
        onSubmit: data => { status.textContent = 'Details valid for the ' + data.plan + ' plan. No account was created.'; }
    });
    return () => wizard.destroy();
}
