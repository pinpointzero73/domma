function preferences(options, fail, report) {
    const body = document.createElement('div');
    body.className = 'p-4';
    const label = document.createElement('label');
    label.textContent = 'Email notifications';
    const frequency = document.createElement('select');
    frequency.className = 'form-select';
    for (const text of ['Daily','Weekly','Never']) frequency.add(new Option(text,text));
    label.append(frequency);
    const actions = document.createElement('div');
    actions.className = 'flex gap-2 mt-4 flex-wrap';
    const button = (text, style, click) => {
        const control = document.createElement('button');
        control.type = 'button';
        control.className = 'btn btn-' + style;
        control.textContent = text;
        control.onclick = click;
        actions.append(control);
        return control;
    };
    body.append(label,actions);
    let review;
    const panel = E.slideover({
        ...options, title:'Preferences', content:body,
        errorText:'The sample save failed. Try again.',
        onClosed: instance => { review?.destroy(); instance.destroy(); }
    });
    button('Review','outline', () => {
        review = E.modal({title:'Review preferences', content:'Email notifications - ' + frequency.value,
            onClosed: instance => instance.destroy()}).open();
    });
    if (options.resizable) button('Reset size','outline', () => panel.resetSize());
    const save = button('Save','primary', async () => {
        if (panel.isBusy()) return;
        save.textContent = 'Saving…';
        body.inert = true;
        await panel.runAction(async () => {
            await new Promise(resolve => setTimeout(resolve, 850));
            if (fail) { fail = false; throw Error('Simulated failure'); }
            report('Saved preference - ' + frequency.value);
        }, true);
        body.inert = false;
        save.textContent = 'Save';
    });
    return panel.open();
}

export function mount(root) {
    const find = selector => $(root).find(selector)[0];
    const control = key => find('[name="' + key + '"]');
    const report = text => { find('.fl-result').textContent = text; };
    let active;
    const code = find('code');
    function build() {
        const options = {position:control('edge').value, size:control('size').value,
            resizable:control('resize').checked, backdrop:control('backdrop').checked,
            closeOnEscape:control('escape').checked};
        const args = [options,control('fail').checked];
        code.textContent = preferences.toString() + '\n\npreferences(' + args.map(v => JSON.stringify(v,null,2)).join(', ') + ', console.log);';
        return args;
    }
    const controller = new AbortController();
    const {signal} = controller;
    root.addEventListener('change', build, {signal});
    find('.launch').addEventListener('click', () => {
        if (active?.isOpen()) return;
        report('');
        active = preferences(...build(),report);
    }, {signal});
    find('.copy').addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(code.textContent); report('Copied the example.'); }
        catch { report('Select the code below to copy it.'); }
    }, {signal});
    build();
    return () => { controller.abort(); active?.destroy(); };
}
