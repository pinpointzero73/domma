function example(button, options, fail, failSave, report) {
    let saved = 'Leave with reception';
    let hint;
    const pop = E.popover(button, {
        ...options,
        title:'Delivery note', width:320, dismissible:true,
        loadingText:'Opening note…',
        actionErrorText:'Save failed. Your note is still here. Try again.',
        load: async ({signal}) => {
            await new Promise(resolve => setTimeout(resolve, 400));
            if (signal.aborted) return '';
            if (fail) { fail = false; throw Error('Sample failure'); }
            const form = document.createElement('form');
            const label = document.createElement('label');
            label.textContent = 'Instructions for the driver';
            const input = document.createElement('input');
            input.className = 'form-input mb-3';
            input.value = saved;
            input.required = true;
            input.maxLength = 100;
            label.append(input);
            const save = document.createElement('button');
            save.type = 'submit';
            save.className = 'btn btn-primary btn-sm';
            save.textContent = 'Save';
            const help = document.createElement('button');
            help.type = 'button';
            help.className = 'btn btn-outline btn-sm';
            help.textContent = 'Help';
            form.append(label, document.createElement('br'), save, ' ', help);
            hint?.destroy();
            hint = E.tooltip(help, {touch:true, content:'Use up to 100 characters. Leave out personal details.'});
            form.addEventListener('submit', event => {
                event.preventDefault();
                pop.runAction(async (_, signal) => {
                    input.readOnly = true;
                    save.disabled = true;
                    save.textContent = 'Saving…';
                    try {
                        await new Promise(resolve => setTimeout(resolve, 750));
                        if (signal.aborted) return false;
                        if (failSave) { failSave = false; throw Error('Sample failure'); }
                        saved = input.value;
                        report('Saved · ' + saved);
                    } finally {
                        input.readOnly = false;
                        save.disabled = false;
                        save.textContent = 'Save';
                    }
                }, true);
            });
            return form;
        },
        onHidden: () => hint?.destroy()
    });
    return () => { hint?.destroy(); pop.destroy(); };
}

function settings(fields) {
    return [{placement:fields.position.value, trigger:fields.trigger.value, trapFocus:fields.trap.checked,
        delay:Number(fields.delay.value)}, fields.fail.checked, fields.save.checked];
}

export function mount(root) {
    const find = selector => root.querySelector(selector);
    const fields = Object.fromEntries([...root.querySelectorAll('[name]')].map(el => [el.name,el]));
    const report = text => { find('.fl-result').textContent = text; };
    const controller = new AbortController();
    const {signal} = controller;
    let dispose;
    function build() {
        dispose?.();
        if (fields.touch) fields.touch.disabled = fields.trigger.value !== 'hover';
        const args = settings(fields);
        dispose = example(find('.launch'), ...args, report);
        report('Ready');
        find('code').textContent = example.toString() + '\n\nexample(document.querySelector(".launch"), '
            + args.map(v => JSON.stringify(v,null,2)).join(', ') + ', console.log);';
    }
    find('.fl-options').addEventListener('change', build, {signal});
    find('.copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(find('code').textContent); report('Copied the example.'); }
        catch { report('Select the code below to copy it.'); }
    }, {signal});
    build();
    return () => { controller.abort(); dispose(); };
}
